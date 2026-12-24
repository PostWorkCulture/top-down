import * as THREE from 'three';
import { lerp } from '../noise.js';
import { LITE } from './kit.js';

// Car bodies with real proportions, skinned from a handful of design curves.
// Each curve is a list of [x, value], nose to tail.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A curve through the points without overshoot. `hard` gives straight facets.
export function track(rows, hard = false) {
  const P = [...rows].sort((a, b) => a[0] - b[0]), n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x) => {
    if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0; while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h; if (hard) return lerp(P[i][1], P[i + 1][1], t);
    const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// Joins rows of points into a surface. `pick(i, j)` leaves cells out.
export const grid = (rows, flip = false, pick = null) => {
  const m = rows[0].length, p = rows.flat(2), idx = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m - 1; j++) { if (pick && !pick(i, j)) continue; const a = i * m + j, b = a + 1, c = a + m, d = b + m; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
};

// W half width, S sill, B shoulder height, D deck height, Cb / Cr cabin half width at its base and roof, R centre line.
// wheels: { x, r, ra (arch radius, none for open wheels), flare, haunch }.  lift raises the body on its springs.
// glass: windows cut right through the skin. screen, back and roof are [rear x, front x] across the top;
//        side is a list of them along the flanks. pillar, low and top are the widths of body left round them.
// dish: [x, depth] hollows the flank between the wheels, so the doors catch the light.
export function shell(o) {
  const f = {}; for (const k of ['W', 'S', 'B', 'D', 'Cb', 'Cr', 'R']) f[k] = track(o[k], o.hard);
  const lift = o.lift || 0, arches = o.wheels.filter((q) => q.ra), swell = (x, key, pow) => arches.reduce((s, q) => s + (q[key] || 0) * Math.exp(-((Math.abs(x - q.x) / (q.ra * 1.3)) ** pow)), 0);
  const S = (x) => f.S(x) + lift, B = (x) => f.B(x) + lift + swell(x, 'haunch', 2.4), D = (x) => f.D(x) + lift + swell(x, 'haunch', 2.4) * 0.5, R = (x) => f.R(x) + lift;
  const prof = track(o.profile || [[0, 0.92], [0.25, 0.975], [0.55, 1], [0.8, 0.985], [1, 0.945]], o.hard), dish = o.dish ? track(o.dish) : null, dishAt = o.dishAt ?? 0.42;
  const side = (x, y) => { const h = clamp((y - S(x)) / (B(x) - S(x)), 0, 1); return f.W(x) * prof(h) + swell(x, 'flare', 4) * (1 - 0.45 * h) - (dish ? dish(x) * Math.exp(-(((h - dishAt) / 0.24) ** 2)) : 0); };
  const x0 = o.W.at(-1)[0], x1 = o.W[0][0], edge = (x) => D(x) + (R(x) - D(x)) * 0.93, Cb = (x) => Math.min(f.Cb(x), side(x, B(x)) * 0.97), Cr = (x) => Math.min(f.Cr(x), Cb(x) * 0.98);
  const G = o.glass || {}, wins = G.side || [], tops = [G.screen, G.back, G.roof].filter(Boolean), pillar = G.pillar ?? 0.05;
  const up = (t) => (o.hard ? t : Math.sin((t * Math.PI) / 2));
  // Cross-section from the sill up and over to the centre line. `low` rows up the flank; with `cut`, the
  // window band and the top are split so glass can be let into them.
  const half = ([x, y], low, cut) => {
    const b = B(x), lo = Math.min(b - 0.03, y === null ? S(x) : Math.max(y, S(x))), d = D(x), c = Cb(x), r = Cr(x), e = edge(x), top = R(x), zb = side(x, b), out = [];
    for (let i = 0; i <= low; i++) { const h = lerp(lo, b, i / low); out.push([x, h, side(x, h)]); }
    for (let i = 1; i <= 4; i++) { const t = i / 4, a = (t * Math.PI) / 2; out.push(o.hard ? [x, lerp(b, d, t), lerp(zb, c, t)] : [x, b + (d - b) * Math.sin(a), zb + (c - zb) * (1 - Math.cos(a))]); }
    const m0 = cut ? Math.min(0.3, (G.low ?? 0.04) / Math.max(e - d, 0.001)) : 0, m1 = cut ? Math.min(0.3, (G.top ?? 0.035) / Math.max(e - d, 0.001)) : 0, p = cut ? Math.min(0.4, pillar / Math.max(r, 0.01)) : 0;
    for (const t of cut ? [m0, lerp(m0, 1 - m1, 0.25), lerp(m0, 1 - m1, 0.5), lerp(m0, 1 - m1, 0.75), 1 - m1, 1] : [0.25, 0.5, 0.75, 1]) out.push([x, lerp(d, e, o.hard ? t : Math.sin((t * Math.PI) / 2) * 0.35 + t * 0.65), lerp(c, r, t)]);
    for (const t of cut ? [p, lerp(p, 1, 0.25), lerp(p, 1, 0.5), lerp(p, 1, 0.75), 1] : [0.25, 0.5, 0.75, 1]) out.push([x, e + (top - e) * up(t), r * (1 - t)]);
    return out;
  };
  // Point on the body: t runs from the sill (0) to the centre line (1), `off` stands clear of the surface.
  const on = (x, t, off = 0) => {
    const P = half([x, null], o.hard ? 8 : 6, false), u = clamp(t, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), [, y0, z0] = P[i], [, y1, z1] = P[i + 1], k = u - i, l = Math.hypot(y1 - y0, z1 - z0) || 1;
    return [x, lerp(y0, y1, k) - ((z1 - z0) / l) * off, lerp(z0, z1, k) + ((y1 - y0) / l) * off];
  };
  const skin = () => {
    const low = o.hard ? 8 : 10, n = low + 16, N = LITE ? 44 : 64, arc = LITE ? 10 : 14, lim = [...new Set([...wins.flat(), ...tops.flat()])];
    const sill = (x) => { for (const q of arches) { const d = Math.abs(x - q.x); if (d < q.ra) return q.r + Math.sqrt(q.ra * q.ra - d * d); } return null; };
    const at = []; for (let i = 0; i <= N; i++) { const x = lerp(x1, x0, i / N); if (!lim.some((l) => Math.abs(l - x) < 0.03)) at.push([x, null]); }
    for (const q of arches) { // the sill is lifted into a round opening at each wheel
      for (let i = at.length - 1; i >= 0; i--) if (Math.abs(at[i][0] - q.x) <= q.ra + 0.012) at.splice(i, 1);
      for (let i = 0; i <= arc; i++) { const a = (i / arc) * Math.PI; at.push([q.x + q.ra * Math.cos(a), q.r + q.ra * Math.sin(a)]); }
      at.push([q.x + q.ra + 0.002, null], [q.x - q.ra - 0.002, null]);
    }
    for (const l of lim) at.push([l, sill(l)]); // a row exactly where each window starts and stops
    at.push([x1 - 0.03, null], [x0 + 0.03, null]); at.sort((a, b) => b[0] - a[0]);
    const halves = at.map((a) => half(a, low, true)), cap = (h, dir) => grid(h.map(([x, y, z]) => Array.from({ length: 7 }, (_, i) => { const u = 1 - i / 3; return [x + dir * (o.bulge ?? 0.05) * (1 - u * u), y, z * u]; })), dir < 0);
    const lip = (s) => { const L = halves.map(([p]) => [[p[0], p[1], p[2] * s], [p[0], p[1], Math.max(0.2, p[2] - 0.3) * s]]); return [grid(L), grid(L, true)]; };
    const rows = halves.map((h) => [...h, ...h.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])]);
    const open = (i, jj) => {
      const j = jj <= n - 2 ? jj : 2 * n - 3 - jj, x = (at[i][0] + at[i + 1][0]) / 2;
      if (j >= low + 5 && j <= low + 8) return wins.some(([a, b]) => x > a && x < b) && edge(x) - D(x) > (G.min ?? 0.08);
      return j >= low + 11 && tops.some(([a, b]) => x > a && x < b);
    };
    const any = lim.length > 0;
    return { skin: [grid(rows, false, any ? (i, j) => !open(i, j) : null), cap(halves[0], 1), cap(halves.at(-1), -1)], lips: [...lip(1), ...lip(-1)], glass: any ? [grid(rows, false, open)] : [] };
  };
  return { S, B, D, R, Cb, Cr, side, edge, on, skin, x0, x1, wheels: o.wheels, arches, lift, hard: o.hard, glass: { side: wins, tops, pillar, screen: G.screen, back: G.back, roof: G.roof } };
}
// Outline of a side window: between the belt and the roof edge, from x = a (rear) to b (front).
export function sideGlass(H, a, b, { low = 0.045, top = 0.045, min = 0.02 } = {}) {
  const up = [], down = [];
  for (let i = 0; i <= 40; i++) { const x = lerp(a, b, i / 40), l = H.D(x) + low, t = H.edge(x) - top; if (t - l > min) { up.push([x, t]); down.push([x, l]); } }
  return [...up, ...down.reverse()];
}
// Windscreen or back window, seen from above.
export function topGlass(H, a, b, pillar = 0.05) {
  const r = [], l = []; for (let i = 0; i <= 16; i++) { const x = lerp(a, b, i / 16), z = H.Cr(x) - pillar; r.push([x, z]); l.push([x, -z]); } return [...r, ...l.reverse()];
}
