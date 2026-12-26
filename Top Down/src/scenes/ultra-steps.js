// The ground beside Ultra's road: wide steps that follow the road's own curves, like the contours on an architect's model.
// They are worked out from the road, so if the road moves they move with it. Nothing here is solid: they start well past the rails.
import * as THREE from 'three';

export const RISE = 4.2, LEVELS = [10, 27, 50, 80, 118]; // how high each step is, and how far past the edge of the road it starts
const G = 10, OPEN = 58; // how fine the grid is, and how far the open plaza reaches each side of its middle

// How far every place on a grid is from the nearest edge of any road, softened so that no contour has a corner
function field(T) {
  const [x0, z0, x1, z1] = T.map.table, X = x0 - 90, Z = z0 - 90, W = Math.ceil((x1 - x0 + 180) / G) + 1, D = Math.ceil((z1 - z0 + 180) / G) + 1, at = [];
  for (let i = 0; i < T.total; i += 6) at.push([T.x[i], T.z[i], i < T.n ? (T.wild[i] ? OPEN : 12 + T.wide[i]) : 7]);
  let f = new Float32Array(W * D); for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) { const x = X + c * G, z = Z + r * G; let d = 1e9; for (const [a, b, w] of at) { const dx = a - x, dz = b - z, m = d + w; if (dx * dx + dz * dz < m * m) d = Math.sqrt(dx * dx + dz * dz) - w; } f[r * W + c] = d; }
  for (let k = 0; k < 3; k++) for (const [s, n, o, m] of [[1, W, W, D], [W, D, 1, W]]) { const g = f.slice(); for (let b = 0; b < m; b++) for (let a = 1; a < n - 1; a++) { const i = b * o + a * s; f[i] = (g[i - s] + g[i] * 2 + g[i + s]) / 4; } }
  // Broader here and narrower there, so they never look like a ripple
  for (let r = 0; r < D; r++) for (let c = 0; c < W; c++) { const x = X + c * G, z = Z + r * G, i = r * W + c; if (f[i] > 0) f[i] *= 1 + 0.2 * Math.sin(x * 0.0125 + z * 0.006 + 1) + 0.16 * Math.sin(z * 0.0145 - x * 0.004 + 2.2); if (!r || !c || r === D - 1 || c === W - 1) f[i] = -1; }
  return { f, W, D, X, Z };
}

// The lines where the field passes a level: closed loops, higher ground always on the same side
function loops({ f, W, D, X, Z }, level) {
  const next = new Map(), pt = new Map(), key = (c, r, up) => (r * W + c) * 2 + up;
  const cross = (c, r, up) => { const k = key(c, r, up); if (!pt.has(k)) { const a = f[r * W + c], b = f[(r + up) * W + c + 1 - up], t = (level - a) / (b - a); pt.set(k, [X + (c + (up ? 0 : t)) * G, Z + (r + (up ? t : 0)) * G]); } return k; };
  for (let r = 0; r < D - 1; r++) for (let c = 0; c < W - 1; c++) {
    const v = [f[r * W + c], f[r * W + c + 1], f[(r + 1) * W + c + 1], f[(r + 1) * W + c]].map((q) => q > level), e = [() => cross(c, r, 0), () => cross(c + 1, r, 1), () => cross(c, r + 1, 0), () => cross(c, r, 1)];
    const ins = [], outs = []; for (let k = 0; k < 4; k++) { if (v[k] && !v[(k + 1) % 4]) outs.push(k); if (!v[k] && v[(k + 1) % 4]) ins.push(k); }
    for (const o of outs) { const i = ins.length > 1 ? ins.find((q) => q === (o + 3) % 4) : ins[0]; next.set(e[o](), e[i]()); }
  }
  const out = []; while (next.size) { const [first] = next.keys(), L = []; let k = first; while (next.has(k)) { L.push(pt.get(k)); const n = next.get(k); next.delete(k); k = n; } if (L.length > 7) out.push(L); }
  return out;
}

const area = (L) => L.reduce((a, [x, z], i) => { const [p, q] = L[(i + 1) % L.length]; return a + x * q - p * z; }, 0) / 2;
// Evenly spaced points, eased three times, then a smooth curve through them
function smooth(L) {
  const len = [0]; for (let i = 0; i < L.length; i++) { const [a, b] = L[i], [c, d] = L[(i + 1) % L.length]; len.push(len[i] + Math.hypot(c - a, d - b)); }
  const total = len.at(-1), n = Math.max(12, Math.round(total / 9)); let P = [], j = 0; for (let k = 0; k < n; k++) { const s = (k / n) * total; while (len[j + 1] < s) j++; const t = (s - len[j]) / (len[j + 1] - len[j] || 1), [a, b] = L[j], [c, d] = L[(j + 1) % L.length]; P.push([a + (c - a) * t, b + (d - b) * t]); }
  const g = (i) => P[(i + n) % n]; for (let k = 0; k < 4; k++) P = P.map((p, i) => [0, 1].map((q) => (g(i - 1)[q] + p[q] * 2 + g(i + 1)[q]) / 4));
  return P.flatMap((p, i) => { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n], d = P[(i + 2) % n]; return [p, [0, 1].map((q) => (-a[q] + 9 * p[q] + 9 * c[q] - d[q]) / 16)]; });
}

// For each step: { y, loops }, each loop [x, z] points. Small islands are left out
export function steps(T) {
  const F = field(T); return LEVELS.map((level, k) => ({ y: (k + 1) * RISE, loops: loops(F, level).map(smooth).filter((L) => Math.abs(area(L)) > 1600) }));
}

const inside = ([x, z], L) => { let r = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [a, b] = L[i], [c, d] = L[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) r = !r; } return r; };

// One shape for all of them. The colour of each corner: r how light a shade, b how much it is an edge that catches the light
export function stepShape(T, base) {
  const p = [], n = [], c = [], idx = [], V = (x, y, z) => new THREE.Vector2(x, z), BEVEL = 0.4;
  steps(T).forEach(({ y, loops: all }, k) => {
    const low = k ? y - RISE : base, big = Math.sign(area(all.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a), all[0] || [[0, 0]]))), tops = [];
    for (const L of all) {
      const m = L.length, N = L.map((_, i) => { const [a, b] = L[(i - 1 + m) % m], [d, e] = L[(i + 1) % m], l = Math.hypot(d - a, e - b) || 1; return [(e - b) / l, -(d - a) / l]; }), b0 = p.length / 3;
      const rows = [[0, low, 1, 0, 0.93, 0], [0, y - BEVEL, 1, 0, 0.98, 0], [0, y - BEVEL, 0.8, 0.6, 1.04, 1], [BEVEL, y, 0.5, 0.87, 1.04, 1]];
      for (let i = 0; i < m; i++) for (const [back, h, side, up, v, e] of rows) { p.push(L[i][0] - N[i][0] * back, h, L[i][1] - N[i][1] * back); n.push(N[i][0] * side, up, N[i][1] * side); c.push(v, 0, e); }
      for (let i = 0; i < m; i++) for (const a of [0, 2]) { const q = b0 + i * 4 + a, w = b0 + ((i + 1) % m) * 4 + a; idx.push(q, q + 1, w, w, q + 1, w + 1); }
      tops.push(L.map((q, i) => [q[0] - N[i][0] * BEVEL, q[1] - N[i][1] * BEVEL]));
    }
    // The flat tops: the outlines, each with the holes that lie in it
    const outer = tops.filter((L) => Math.sign(area(L)) === big), holes = tops.filter((L) => Math.sign(area(L)) !== big);
    for (const L of outer) { const mine = holes.filter((H) => inside(H[0], L) && !outer.some((o) => o !== L && inside(o[0], L) && inside(H[0], o))), pts = [L, ...mine].flat(), b0 = p.length / 3; for (const [x, z] of pts) { p.push(x, y, z); n.push(0, 1, 0); c.push(1 + k * 0.012, 0, 0); }
      for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(L.map(([x, z]) => V(x, 0, z)), mine.map((H) => H.map(([x, z]) => V(x, 0, z))))) { const [A, B, C] = [pts[a], pts[b], pts[d]], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]); idx.push(b0 + a, ...(up > 0 ? [b0 + b, b0 + d] : [b0 + d, b0 + b])); } }
  });
  const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(idx); return g;
}
