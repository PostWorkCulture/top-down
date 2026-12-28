// What a side road on an outdoor circuit is made of, so that no two look the same. In a map file: routes: [{ look: 'rope', ... }].
// With no look it is planks on posts, or plain ground between fences (buildPier in things-view.js, and nature.js).
//   rope     worn planks hung between two ropes        log      a fallen trunk, cut flat along the top
//   rock     a bridge of red rock                      path     earth with a row of stones down each side
//   stream   a frozen stream between banks of snow. The ice itself is drawn by the circuit's own scene (ribbon below says where)
//   snow     a run of snow between the same banks, which you hardly see until you are in it
//   steel    a metal walkway with thin handrails
// tones: [colours] in the route changes what it is made of: three for rock and stones, two of rock for the way along the top (`top`), two for steel. A log of white tones is a pipe.
// Where a road has a rail the edge is raised, and where it has none (edge: 'drop') there is nothing there, so you can see which is which.
import * as THREE from 'three';
import { fbm } from './noise.js';
import { grid } from './shapes.js';
import { part, join, box, rod } from './things-view.js';
import { mainAt } from './table.js';

export const OWN = new Set(['rope', 'log', 'rock', 'path', 'stream', 'snow', 'steel']); // these draw their own edges, so they have no wooden fence
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, pick = (l, a, b) => l[Math.floor(hash(a, b) * l.length)];

// The stretches of a side road with no jump in them: [first sample, how many]
function pieces(T, B) { const out = []; let from = -1; for (let k = 0; k <= B.len; k++) { const on = k < B.len && !T.gap[B.start + k]; if (on && from < 0) from = k; if (!on && from >= 0) { out.push([B.start + from, k - from]); from = -1; } } return out; }
// Everything below is written for a road 4.9 wide each side of its middle. Where it is wider (T.wide, at both ends) the whole of it is stretched by that much
const out = (T, i, lat) => lat + Math.sign(lat) * (T.wide[i] || 0) * Math.min(1, Math.abs(lat) / 4.9), broad = (T, i) => 1 + (T.wide[i] || 0) / 4.9;
const spot = (T, i, lat, up) => { const l = out(T, i, lat), m = 4.9 + (T.wide[i] || 0); return [T.x[i] + T.nx[i] * l, T.high(i, Math.max(-m, Math.min(m, l))) + up, T.z[i] + T.nz[i] * l]; };

// How far into the main road a point is, where a side road leaves or joins it: 0 outside it, 1 on it. The main road is what you see there, so whatever a side road is made of stays off it
export function onMain(T, B) {
  const near = [], over = (i, x, z) => (x - T.x[i]) * T.nx[i] + (z - T.z[i]) * T.nz[i]; for (const [at, dir] of [[B.from, 1], [B.to, -1]]) { let j = dir > 0 ? B.start + 50 : B.start + B.len - 51, m = at, d = 1e9; for (let k = 0; k < 90; k += 2) { const i = (at + dir * k + T.n) % T.n, q = Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]); if (q < d) { d = q; m = i; } } const side = Math.sign(over(m, T.x[j], T.z[j])); for (let k = -14; k < 90; k += 2) { const i = (at + dir * k + T.n) % T.n; if (!T.gap[i] && !T.wild[i]) near.push([i, side]); } }
  const on = (x, z, y, room = 0) => { let d = 99, far = false; for (const [i, side] of near) { if (Math.abs(T.y[i] - y) > 6) continue; const q = Math.hypot(T.x[i] - x, T.z[i] - z) - (T.wide[i] || 0) - room; if (q < d) { d = q; far = d < 16 && over(i, x, z) * side < 0; } } return far ? 4 : Math.max(0, Math.min(1, (10.9 - d) / 0.9)); }; // 4: it would come out on the far side of the main road
  // The same point, moved sideways to the edge of the main road, so that what a side road is made of stops there instead of going on underneath
  on.edge = (x, z, y) => { let d = 1e9, at = -1, s = 1; for (const [i, side] of near) { if (Math.abs(T.y[i] - y) > 6) continue; const q = Math.hypot(T.x[i] - x, T.z[i] - z); if (q < d) { d = q; at = i; s = side; } } if (at < 0) return [x, z]; const go = s * (11.2 + (T.wide[at] || 0)) - over(at, x, z); return [x + T.nx[at] * go, z + T.nz[at] * go]; };
  return on;
}
// The part of a plank across the side road that is off the main road: [from, to] to the right of the middle, or null
export function offMain(T, i, w, main) { let a = null, b = null; for (let l = -w; l <= w + 0.01; l += 0.5) if (main(...at2(T, i, l)) < 0.5) { a ??= l; b = l; } return a === null || b - a < 0.6 ? null : [a, b]; }
const at2 = (T, i, lat0) => { const lat = out(T, i, lat0); return [T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat, T.y[i]]; };
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));

// A skin over a list of cross-sections. line(i, k) gives them as [how far right, how far up] from left to right over the top, color(k, c, y) each corner
function skin(T, B, main, from, len, step, line, color, flat = false) {
  const rows = Math.floor((len - 1) / step) + 1, at = Array.from({ length: rows }, (_, r) => from + (r === rows - 1 ? len - 1 : r * step)), L = at.map((i, r) => line(i, r)), cols = L[0].length;
  const base = grid(rows, cols, (r, c) => { const p = spot(T, at[r], ...L[r][c]), y = T.y[at[r]], m = main(p[0], p[2], y); if (m > 0) { const [x, z] = main.edge(p[0], p[2], y), a = mainAt(T, B, x, z); p[0] = x; p[2] = z; p[1] = Math.min(p[1] - Math.max(0, L[r][c][1] + 0.4), a === null ? 1e9 : a + Math.min(-0.4, L[r][c][1])); } return p; }), n0 = rows * cols, a0 = new Float32Array(n0 * 3); for (let q = 0; q < n0; q++) new THREE.Color(color(Math.floor(q / cols), q % cols, base.attributes.position.getY(q))).toArray(a0, q * 3);
  base.setAttribute('color', new THREE.BufferAttribute(a0, 3)); const g = base.toNonIndexed(); if (flat) g.computeVertexNormals();
  return g;
}
// How high the raised edge stands: down to nothing where there is no rail, and where the two roads meet
const rim = (T, i, side, high, low) => { let s = 0; for (let k = -5; k <= 5; k++) { const j = i + k; s += j < T.n || j >= T.total || T.path[j] !== T.path[i] || (T.cut[j] | T.drop[j]) & (side < 0 ? 1 : 2) ? 0 : 1; } return low + (high - low) * (s / 11); };

const LOOKS = {
  log(T, B, main, tones, [cut1, cut2] = [0x9c7446, 0xc79c6a]) {
    return pieces(T, B).filter(([, n]) => n > 3).map(([s, n]) => skin(T, B, main, s, n, 2, (i, r) => {
      const h = (d) => { const e = rim(T, i, d, 1.15, 0.12); return e * (0.75 + 0.5 * fbm(r * 0.35, d * 7, 2, 0, 5)); }, w = (d, q) => 0.7 * (fbm(r * 0.12 + q, d * 3 + q, 2, 0, 9) - 0.5), R = h(1), L = h(-1);
      return [[0, -6.2], [-2.4, -5.9], [-4.7 - w(-1, 1), -4.9], [-6.2 - w(-1, 2), -3.2], [-6.6 - w(-1, 3), -1.4], [-6.1, L - 0.35], [-5.5, L], [-4.95, L * 0.8], [-4.75, -0.08], [-3.9, -0.08], [-3, -0.08], [-2, -0.08], [-1, -0.08], [0, -0.08], [1, -0.08], [2, -0.08], [3, -0.08], [3.9, -0.08], [4.75, -0.08], [4.95, R * 0.8], [5.5, R], [6.1, R - 0.35], [6.6 + w(1, 3), -1.4], [6.2 + w(1, 2), -3.2], [4.7 + w(1, 1), -4.9], [2.4, -5.9], [0, -6.2]];
    }, (r, c) => {
      if (c >= 8 && c <= 18) return mix(cut1, cut2, fbm(r * 0.05, c * 1.9, 3, 0, 12) * 1.5 - 0.25 + (c % 2 ? 0.12 : 0)).lerp(new THREE.Color(tones ? tones[0] : 0x6f5233), c === 8 || c === 18 ? 0.45 : 0); // the cut wood, with the grain running along it
      if (tones) return mix(tones[0], tones[1], r % 9 === 4 ? 0 : 1); // a pipe, with a darker ring where each length joins the next
      return mix(0x35271b, 0x6b5139, fbm(r * 0.07, c * 2.7, 3, 0, 7) * 1.7 - 0.35).lerp(new THREE.Color(0x5b7434), (c === 5 || c === 6 || c === 20 || c === 21) ? Math.max(0, Math.min(1, (fbm(r * 0.09, c, 2, 0, 3) - 0.44) * 6)) : 0);
    }));
  },
  rock(T, B, main, ROCK = [0xb4552a, 0xa14821, 0xc56a38], [top1, top2] = [0x9c5630, 0xc88352]) {
    const band = (y) => ROCK[Math.abs(Math.floor(y / 1.5 + Math.sin(y * 1.7) * 0.6)) % 3];
    return pieces(T, B).filter(([, n]) => n > 3).map(([s, n]) => skin(T, B, main, s, n, 2, (i, r) => {
      const j = (d, q, k = 1) => k * (hash(r * 1.3 + q, d * 5 + q) - 0.5), h = (d) => { const e = rim(T, i, d, 1.2, 0); return e * (0.7 + 0.6 * hash(r, d)) - (e < 0.1 ? 0.1 : 0); }, R = h(1), L = h(-1);
      return [[0, -9.4 + j(0, 9, 2)], [-2.6, -8.6 + j(-1, 1, 2)], [-5 - j(-1, 2, 1.6), -6.4], [-7 - j(-1, 3, 1.4), -4.2], [-6 - j(-1, 4), -2.6], [-6.9 - j(-1, 5, 1.2), -1], [-6 - j(-1, 6, 0.6), L], [-4.95, L * 0.9], [-4.8, -0.08], [-1.7, -0.08], [1.5, -0.08], [4.8, -0.08], [4.95, R * 0.9], [6 + j(1, 6, 0.6), R], [6.9 + j(1, 5, 1.2), -1], [6 + j(1, 4), -2.6], [7 + j(1, 3, 1.4), -4.2], [5 + j(1, 2, 1.6), -6.4], [2.6, -8.6 + j(1, 1, 2)], [0, -9.4 + j(0, 9, 2)]];
    }, (r, c, y) => (c >= 8 && c <= 11 ? mix(top1, top2, fbm(r * 0.11, c * 0.8, 3, 0, 6) * 1.6 - 0.3) : band(y)), true));
  },
  rope(T, B, main) {
    const P = [], PLANK = [0x9a7a52, 0x866844, 0xa98a60, 0x7a5e3e], ROPE = 0xc9b083, POST = 0x5f4630, on = (i, lat, up, g) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...spot(T, i, lat, up)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.atan2(T.tz[i], T.tx[i]), Math.atan(T.slope[i]), 'YZX')), new THREE.Vector3(1, 1, 1)); P.push(g.applyMatrix4(m)); };
    for (const [s, n] of pieces(T, B)) {
      for (let k = 0; k < n; k++) { const q = hash(s + k), W = offMain(T, s + k, 4.75 - q * 0.25, main); if (!W) continue; const wide = W[1] - W[0]; on(s + k, (W[0] + W[1]) / 2, -0.19, part(box(0.8, 0.2, wide * broad(T, s + k)), pick(PLANK, s + k, 3), 0, 0, (hash(s + k, 2) - 0.5) * 0.3, 0, (q - 0.5) * 0.05)); }
      for (const d of [-1, 1]) {
        const open = (i, lat = d * 5.15) => (T.cut[i] | T.drop[i]) & (d < 0 ? 1 : 2) || main(...at2(T, i, lat), 0.6) > 0, line = (lat, up, r, skip) => { let run = []; const end = () => { if (run.length > 2) P.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), run.length * 2, r, 6), ROPE)); run = []; }; for (let k = 0; k < n; k += 2) { const i = s + k; if (skip ? open(i) : main(...at2(T, i, lat)) > 0) { end(); continue; } run.push(new THREE.Vector3(...spot(T, i, lat, up(k)))); } end(); };
        const sag = (k) => 1.75 - 0.55 * Math.sin(((k % 18) / 18) * Math.PI); line(d * 5.15, sag, 0.13, true); line(d * 4.6, () => -0.5, 0.17, false);
        for (let k = 0; k < n; k += 3) { const i = s + k; if (open(i)) continue; const tall = k % 18 === 0, h = tall ? 2.9 : sag(k) + 0.45; on(i, d * 5.15, 0, part(rod(tall ? 0.26 : 0.06, h, tall ? 0.22 : 0.06, tall ? 9 : 5), tall ? POST : ROPE, 0, h / 2 - 0.45, 0)); }
      }
    }
    return P;
  },
  path(T, B, main, tones = [0xa14821, 0xb4552a, 0x8e401e]) {
    const P = [], bare = (T.map.routes[B.id].veil?.long || -9) + 26; /* no stones to give away a hidden way in */ for (const [s, n] of pieces(T, B)) for (const d of [-1, 1]) for (let k = 1; k < n - 1; k += 2) {
      const i = s + k; if (i - B.start < bare || (T.cut[i] | T.drop[i]) & (d < 0 ? 1 : 2) || main(...at2(T, i, d * 6.4), 1.6) > 0) continue; const q = hash(i, d), r = 0.85 + q * 0.6, g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const w = 0.86 + 0.3 * hash(Math.round(p.getX(v) * 9) + i, Math.round(p.getY(v) * 9) * 3 + Math.round(p.getZ(v) * 9)); p.setXYZ(v, p.getX(v) * r * w * 1.15, p.getY(v) * r * w * 0.8, p.getZ(v) * r * w); }
      g.computeVertexNormals(); P.push(part(g, pick(tones, i, d), ...spot(T, i, d * (5.55 + r * 0.95), r * 0.28), 0, q * 6));
    } return P;
  },
  steel(T, B, main, [plate, rail] = [0x8f979c, 0xe9b44c]) {
    const P = [], on = (i, lat, up, g) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(...spot(T, i, lat, up)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.atan2(T.tz[i], T.tx[i]), Math.atan(T.slope[i]), 'YZX')), new THREE.Vector3(1, 1, 1)); P.push(g.applyMatrix4(m)); };
    for (const [s, n] of pieces(T, B)) {
      for (let k = 0; k < n; k++) { const W = offMain(T, s + k, 4.8, main); if (!W) continue; const wide = W[1] - W[0], mid = (W[0] + W[1]) / 2; on(s + k, mid, -0.2, part(box(1.02, 0.18, wide * broad(T, s + k)), new THREE.Color(plate).multiplyScalar(k % 6 === 0 ? 0.62 : 0.9 + 0.16 * hash(Math.floor((s + k) / 6))), 0, 0, 0)); for (const z of [-4.1, 4.1]) if (z > W[0] && z < W[1]) on(s + k, z, -0.65, part(box(1.04, 0.8, 0.5), rail, 0, 0, 0)); }
      for (const d of [-1, 1]) { const open = (i) => (T.cut[i] | T.drop[i]) & (d < 0 ? 1 : 2) || main(...at2(T, i, d * 5.1), 0.6) > 0; for (const up of [1, 1.9]) { let run = []; const end = () => { if (run.length > 2) P.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(run), run.length * 2, up > 1.5 ? 0.17 : 0.11, 6), rail)); run = []; }; for (let k = 0; k < n; k += 2) { if (open(s + k)) { end(); continue; } run.push(new THREE.Vector3(...spot(T, s + k, d * 5.1, up))); } end(); } for (let k = 0; k < n; k += 5) if (!open(s + k)) on(s + k, d * 5.1, 0, part(rod(0.13, 2.4, 0.13, 6), rail, 0, 0.75, 0)); }
    }
    return P;
  },
  stream(T, B, main) {
    const SNOW = [0xf2f6fd, 0xe9f0fb, 0xf6f9ff]; return pieces(T, B).filter(([, n]) => n > 3).flatMap(([s, n]) => [-1, 1].map((d) => skin(T, B, main, s, n, 2, (i, r) => {
      const h = rim(T, i, d, 1.5, -0.4) * (0.8 + 0.45 * fbm(r * 0.22, d * 4, 2, 0, 5)), L = [[5.1, -0.35], [5.35, h * 0.55], [5.9, h * 0.95], [6.7, h], [7.7, h * 0.7], [9.2, -0.7]]; return d > 0 ? L : L.map(([a, b]) => [-a, b]).reverse();
    }, (r, c) => pick(SNOW, r, c))));
  },
};
LOOKS.snow = LOOKS.stream;
export function sideLook(T, B, look) { const R = T.map.routes?.[B.id], P = LOOKS[look]?.(T, B, onMain(T, B), R?.tones, R?.top); return P?.length ? join(P) : null; }

// The ice of a frozen stream: a flat ribbon down the side road, with aRim 0 in the middle and 1 at its edges, as the ponds have
export function ribbon(T, B) {
  const out = [], main = onMain(T, B); for (const [s, n] of pieces(T, B)) { const C = 15, lat = (c) => (c / (C - 1) - 0.5) * 11, g = grid(n, C, (r, c) => { const p = spot(T, s + r, lat(c), 0.06); p[1] -= Math.min(1, main(p[0], p[2], T.y[s + r], 1.2)) * 1.6; return p; }), rim_ = new Float32Array(n * C); for (let r = 0; r < n; r++) for (let c = 0; c < C; c++) rim_[r * C + c] = Math.max(Math.abs(c / (C - 1) - 0.5) * 2, Math.min(1, main(...at2(T, s + r, lat(c)), 1.2))); g.setAttribute('aRim', new THREE.BufferAttribute(rim_, 1)); out.push(g); } return out;
}
