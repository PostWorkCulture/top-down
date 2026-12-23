import { MOVE, ball, both, box, cone, cyl, fin, lerp, mirror, plate, range, ring, sweep, tube } from './kit.js';
import { grid } from './body.js';

// Bolt-on hardware shared by the cars. H is the body it is fitted to (see body.js).

// Flat blade hugging the body's shape seen from above: splitters and undertrays.
export const apron = (H, a, b, out, y, t = 0.035) => { const r = range(13, (i) => { const x = lerp(a, b, i / 12); return [x, H.side(Math.min(H.x1 - 0.02, Math.max(H.x0 + 0.02, x)), 0.32 + H.lift) + out]; }); return plate([...r, ...mirror(r, -1).reverse()], t, y); };
export const skirt = (H, a, b, out, y, t = 0.05) => both((s) => { const r = range(9, (i) => lerp(a, b, i / 8)); return plate([...r.map((x) => [x, s * (H.side(x, 0.3 + H.lift) + out)]), ...r.reverse().map((x) => [x, s * (H.side(x, 0.3 + H.lift) - 0.12)])], t, y); });
// Line along the flank at height y(x), standing `off` proud.
export const along = (H, a, b, y, off, s, n = 10) => range(n, (i) => { const x = lerp(a, b, i / (n - 1)), h = typeof y === 'function' ? y(x) : y; return [x, h, s * (H.side(x, h) + off)]; });

// Wheel arch trim.
export const arch = (H, q, out = 0.07, tall = 0.12) => both((s) => grid(range(17, (i) => {
  const a = -0.1 + (i / 16) * (Math.PI + 0.2), c = Math.cos(a), n = Math.sin(a);
  return [[q.ra - 0.03, -0.12], [q.ra - 0.01, out], [q.ra + tall * 0.6, out], [q.ra + tall, -0.03]].map(([R, o]) => [q.x + R * c, q.r + R * n, s * (H.side(q.x + R * c, q.r + q.ra * n) + o)]);
}), s < 0));
export function arches(K, H, out = 0.07, tall = 0.12, c = 0x1a1b1f) { for (const q of H.arches) K.tint(arch(H, q, out, tall), c, { rough: 0.42, crease: 0.9 }); return K; }

// A shell that follows the body from x = a to b, and t0 to t1 up its section (0 sill, 1 centre line).
export const armour = (H, a, b, t0, t1, off = 0.045, nx = 6, nt = 5) => both((s) => {
  const U = [-1, ...range(nx + 1, (i) => i), nx + 1], T = [-1, ...range(nt + 1, (i) => i), nt + 1], hem = (i, n) => i < 0 || i > n, at = (i, n) => Math.max(0, Math.min(1, i / n));
  return grid(U.map((i) => T.map((j) => { const [x, y, z] = H.on(lerp(b, a, at(i, nx)), lerp(t0, t1, at(j, nt)), hem(i, nx) || hem(j, nt) ? -0.03 : off); return [x, y, z * s]; })), s < 0);
});
export const mirrors = (H, x) => both((s) => [box(0.1, 0.1, 0.17, 0.03, x - 0.05, H.D(x) + 0.11, s * (H.Cb(x) + 0.18)), tube([x + 0.02, H.D(x) - 0.01, s * (H.Cb(x) - 0.02)], [x - 0.03, H.D(x) + 0.09, s * (H.Cb(x) + 0.12)], 0.018, 0.018, 5)]);
// One smooth bar round the front (end 1) or back (-1), at height y.
export const bumper = (H, end, y, out = 0.1, r = 0.07, wrap = 0.42) => {
  const x = end > 0 ? H.x1 : H.x0, z = (d) => H.side(x - end * d, y), P = [[wrap, z(wrap) + 0.05], [0.12, z(0.12) + 0.05], [-out, z(0.04) * 0.62]].map(([d, w]) => [x - end * d, y, w]);
  return sweep([...P, ...P.slice().reverse().map(([a, b, c]) => [a, b, -c])], r, 26, 12);
};

// Round lamps: housing and face, looking along x.
export function lamps(K, pts, r = 0.085, deep = 0.09, dir = 1) { for (const [x, y, z] of pts) K.dark(cone(r * 0.75, r * 1.14, deep, x, y, z, 'x', 20), { rough: 0.35 }).lamp(cyl(r * 0.94, 0.02, x + dir * deep * 0.5, y, z, 'x', 20)); return K; }
// Wing on struts, with end plates.
export function wing(K, { x, y, w, chord = 0.42, tilt = -0.14, foot, zs = 0.46, c, end = c, second = true }) {
  const blade = (k, dx, dy, t) => plate([[0, -w], [-chord * k, -w], [-chord * k, w], [0, w]], 0.035).rotateZ(t).translate(x + dx, y + dy, 0);
  K.tint([blade(1, 0, 0, tilt), second ? blade(0.42, -chord * 0.92, 0.12, tilt * 3) : []], c, { rough: 0.34 });
  K.tint(both((s) => fin([[x + 0.08, y - 0.12], [x + 0.03, y + 0.2], [x - chord * 1.55, y + 0.26], [x - chord * 1.5, y - 0.12]], 0.03, s * (w + 0.015))), end, { rough: 0.34 });
  K.iron(both((s) => fin([[x + 0.2, foot], [x - chord * 0.25, y], [x - chord * 0.6, y], [x - 0.08, foot]], 0.035, s * zs)));
}
// A supercharged V8 seen from above: block, ribbed blower, spinning pulleys and a scoop.
export function blower(K, x, y, { scoop = 0xff3b1f, size: S = 1, pipes = 4, reach = 1.1, rise = 0.42, back = 0.16, from = 0.3 } = {}) {
  K.iron([box(1.0 * S, 0.3 * S, 0.5 * S, 0.05, x, y + 0.08, 0), box(0.09 * S, 0.62 * S, 0.17 * S, 0.03, x + 0.5 * S, y + 0.25 * S, 0)]).steel([...both((z) => box(0.86 * S, 0.13 * S, 0.22 * S, 0.05, x, y + 0.24 * S, z * 0.3 * S, 0, 0, z * 0.5)), box(0.7 * S, 0.3 * S, 0.4 * S, 0.1, x, y + 0.42 * S, 0), ...range(5, (k) => box(0.045 * S, 0.33 * S, 0.45 * S, 0.02, x + (k - 2) * 0.14 * S, y + 0.42 * S, 0))]);
  for (const [r, h] of [[0.17, 0.46], [0.15, 0.06]]) K.brass([cyl(r * S, 0.13 * S, x + 0.52 * S, y + h * S, 0, 'x', 8), ...range(3, (k) => box(0.03, r * 1.7 * S, 0.05, 0.01, x + 0.6 * S, y + h * S, 0, 0, 0, (k / 3) * Math.PI))], { move: MOVE.spinX(x + 0.52 * S, y + h * S, 0) });
  // Three-hole scoop with angular shoulders
  K.tint(grid(range(5, (i) => { const u = i / 4, X = x + lerp(0.42, -0.44, u) * S, b = y + 0.58 * S, t = y + lerp(0.98, 0.68, u ** 1.6) * S, w = lerp(0.36, 0.2, u) * S; return [[X, b, w * 0.8], [X, lerp(b, t, 0.45), w], [X - 0.02, t - 0.03, w * 0.82], [X - 0.03, t, w * 0.5], [X - 0.03, t, -w * 0.5], [X - 0.02, t - 0.03, -w * 0.82], [X, lerp(b, t, 0.45), -w], [X, b, -w * 0.8]]; })), scoop, { rough: 0.32, crease: 0.4 });
  K.dark(box(0.05, 0.3 * S, 0.6 * S, 0.02, x + 0.4 * S, y + 0.78 * S, 0)).chrome([-0.19, 0, 0.19].map((z) => ring(0.08 * S, 0.016 * S, x + 0.435 * S, y + 0.79 * S, z * S, 'x', 12, 5)));
  for (const z of [1, -1]) for (let k = 0; k < pipes; k++) { // open pipes, four a side
    const a = x + (0.36 - k * 0.24) * S, tip = [a - back * 1.6, y + rise, z * reach];
    K.steel(sweep([[a, y + 0.16, z * from], [a - back * 0.3, y + 0.12, z * lerp(from, reach, 0.45)], [a - back, y + rise * 0.55, z * lerp(from, reach, 0.85)], tip], [0.05 * S, 0.068 * S], 7, 7)).dark(ball(0.05 * S, tip[0], tip[1], tip[2], 1, 1, 1, 6));
    K.flame(tip, [-0.55, 0.75, z * 0.42], 0.09, 0.6);
  }
}
// Mudguard round an open wheel, from angle a to b.
export const guard = (x, y, r, a, b, w, z, t = 0.06) => { const arc = (R) => range(11, (k) => { const q = lerp(a, b, k / 10); return [x + R * Math.cos(q), y + R * Math.sin(q)]; }); return fin([...arc(r + t), ...arc(r).reverse()], w, z, 0.012); };
// Exhausts out of the back, each with its flame.
export function pipes(K, pts, r = 0.07, len = 0.24, fire = 1.1) { for (const [x, y, z] of pts) { K.steel(cyl(r, len, x, y, z, 'x', 12)).dark(cyl(r * 0.8, 0.02, x - len / 2 - 0.001, y, z, 'x', 12)); K.flame([x - len / 2, y, z], [-1, 0.1, 0], r * 1.5, fire); } return K; }
