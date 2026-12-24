import { MOVE, ball, both, box, coil, cone, cyl, fin, lerp, mirror, plate, range, ring, sweep, tube } from './kit.js';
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
export function arches(K, H, out = 0.07, tall = 0.12, c = 0x1a1b1f, o) { for (const q of H.arches) K.tint(arch(H, q, out, tall), c, { rough: 0.42, crease: 0.9, ...o }); return K; }

// A shell that follows the body from x = a to b, and t0 to t1 up its section (0 sill, 1 centre line).
export const armour = (H, a, b, t0, t1, off = 0.045, nx = 6, nt = 5) => both((s) => {
  const U = [-1, ...range(nx + 1, (i) => i), nx + 1], T = [-1, ...range(nt + 1, (i) => i), nt + 1], hem = (i, n) => i < 0 || i > n, at = (i, n) => Math.max(0, Math.min(1, i / n));
  return grid(U.map((i) => T.map((j) => { const [x, y, z] = H.on(lerp(b, a, at(i, nx)), lerp(t0, t1, at(j, nt)), hem(i, nx) || hem(j, nt) ? -0.03 : off); return [x, y, z * s]; })), s < 0);
});
export const mirrors = (H, x, out = 0.18) => both((s) => [box(0.1, 0.1, 0.17, 0.03, x - 0.05, H.D(x) + 0.11, s * (H.Cb(x) + out)), tube([x + 0.02, H.D(x) - 0.01, s * (H.Cb(x) - 0.02)], [x - 0.03, H.D(x) + 0.09, s * (H.Cb(x) + out - 0.06)], 0.018, 0.018, 5)]);
// One smooth bar round the front (end 1) or back (-1), at height y.
export const bumper = (H, end, y, out = 0.1, r = 0.07, wrap = 0.42) => {
  const x = end > 0 ? H.x1 : H.x0, z = (d) => H.side(x - end * d, y), P = [[wrap, z(wrap) + 0.05], [0.12, z(0.12) + 0.05], [-out, z(0.04) * 0.62]].map(([d, w]) => [x - end * d, y, w]);
  return sweep([...P, ...P.slice().reverse().map(([a, b, c]) => [a, b, -c])], r, 26, 12);
};

// Round lamps: housing and face, looking along x.
export function lamps(K, pts, r = 0.085, deep = 0.09, dir = 1) { for (const [x, y, z] of pts) K.dark(cone(r * 0.75, r * 1.14, deep, x, y, z, 'x', 20), { rough: 0.35 }).lamp(cyl(r * 0.94, 0.02, x + dir * deep * 0.5, y, z, 'x', 20)); return K; }
// A bar of small lights across the car, looking forward.
export function lightbar(K, x, y, w, { n = 8, deep = 0.13, tall = 0.085, c = 0xdcecff } = {}) {
  K.dark(box(deep, tall, w, 0.028, x, y, 0), { rough: 0.4 }).glow(range(n, (k) => box(0.02, tall * 0.6, (w / n) * 0.74, 0.006, x + deep / 2, y, (k - (n - 1) / 2) * ((w - 0.06) / n))), c); return K;
}
// Wing on struts. plates: end plates. strut: what the struts are made of.
export function wing(K, { x, y, w, chord = 0.42, tilt = -0.14, foot, zs = 0.46, c, end = c, second = true, plates = true, strut = { c: 0x24252a, rough: 0.5, metal: 0.7 }, lean = 0.2 }) {
  const blade = (k, dx, dy, t) => plate([[0, -w], [-chord * k, -w], [-chord * k, w], [0, w]], 0.035).rotateZ(t).translate(x + dx, y + dy, 0);
  K.tint([blade(1, 0, 0, tilt), second ? blade(0.42, -chord * 0.92, 0.12, tilt * 3) : []], c, { rough: 0.3 });
  if (plates) K.tint(both((s) => fin([[x + 0.08, y - 0.14], [x + 0.03, y + 0.2], [x - chord * 1.55, y + 0.26], [x - chord * 1.5, y - 0.14]], 0.03, s * (w + 0.015))), end, { rough: 0.3 });
  K.add(both((s) => fin([[x + lean, foot], [x - chord * 0.25, y], [x - chord * 0.6, y], [x + lean - 0.28, foot]], 0.035, s * zs)), strut);
}
// Splitter under the nose: a blade with fences at its ends, stays up to the bumper, and canards on the corners.
export function splitter(K, H, { reach = 0.16, back = 0.6, y, out = 0.06, stays = 0.45, fence = 0.16, canards = 0 } = {}) {
  const x = H.x1, z = (d) => H.side(x - d, 0.32 + H.lift) + out;
  K.carbon(apron(H, x + reach, x - back, out, y, 0.035));
  if (fence) K.carbon(both((s) => fin([[x - back, y], [x - 0.06, y], [x - 0.02, y + fence * 0.6], [x - back, y + fence]], 0.025, s * z(0.3))));
  if (stays) K.steel(both((s) => tube([x + reach - 0.04, y + 0.02, s * stays], [x - 0.02, y + 0.3, s * stays * 0.96], 0.011, 0.011, 5)));
  for (let k = 0; k < canards; k++) K.carbon(both((s) => box(0.36, 0.02, 0.17, 0.006, x - 0.3, y + 0.26 + k * 0.15, s * (z(0.3) + 0.04), -0.28)));
}
// Diffuser under the tail: a ramp with strakes.
export function diffuser(K, H, { y, w = 0.7, len = 0.5, rise = 0.14, n = 4 } = {}) {
  const x = H.x0; K.carbon([box(len, 0.025, w * 2, 0.008, x + len / 2 - 0.1, y + rise / 2, 0, -Math.atan2(rise, len)), ...range(n, (k) => fin([[x + len - 0.1, y - 0.03], [x - 0.12, y - 0.03], [x - 0.12, y + rise + 0.02], [x + len - 0.1, y + 0.02]], 0.022, ((k + 0.5) / n - 0.5) * 2 * w))]);
}
// Slats let into the top of a wing, over the wheel at x.
export const louvres = (H, x, n = 4, w = 0.3, gap = 0.1, t = 0.42) => both((s) => range(n, (k) => { const p = H.on(x + (k - (n - 1) / 2) * gap, t, 0.014); return box(0.065, 0.025, w, 0.008, p[0], p[1], s * p[2], 0.35); }));
// A towing eye.
export const hook = (x, y, z, r = 0.07) => ring(r, 0.024, x, y, z, 'z', 16, 6);
// A supercharged V8 seen from above: block, ribbed blower, spinning pulleys and a scoop.
export function blower(K, x, y, { scoop = 0xff3b1f, size: S = 1, pipes = 4, reach = 1.1, rise = 0.42, back = 0.16, from = 0.3, hot = false } = {}) {
  K.iron([box(1.0 * S, 0.3 * S, 0.5 * S, 0.05, x, y + 0.08, 0), box(0.09 * S, 0.62 * S, 0.17 * S, 0.03, x + 0.5 * S, y + 0.25 * S, 0)]).chrome([...both((z) => box(0.86 * S, 0.13 * S, 0.22 * S, 0.05, x, y + 0.24 * S, z * 0.3 * S, 0, 0, z * 0.5)), box(0.7 * S, 0.3 * S, 0.4 * S, 0.1, x, y + 0.42 * S, 0), ...range(5, (k) => box(0.045 * S, 0.33 * S, 0.45 * S, 0.02, x + (k - 2) * 0.14 * S, y + 0.42 * S, 0))]);
  for (const [r, h] of [[0.17, 0.46], [0.15, 0.06]]) K.brass([cyl(r * S, 0.13 * S, x + 0.52 * S, y + h * S, 0, 'x', 8), ...range(3, (k) => box(0.03, r * 1.7 * S, 0.05, 0.01, x + 0.6 * S, y + h * S, 0, 0, 0, (k / 3) * Math.PI))], { move: MOVE.spinX(x + 0.52 * S, y + h * S, 0) });
  // Three-hole scoop with angular shoulders
  K.tint(grid(range(5, (i) => { const u = i / 4, X = x + lerp(0.42, -0.44, u) * S, b = y + 0.58 * S, t = y + lerp(0.98, 0.68, u ** 1.6) * S, w = lerp(0.36, 0.2, u) * S; return [[X, b, w * 0.8], [X, lerp(b, t, 0.45), w], [X - 0.02, t - 0.03, w * 0.82], [X - 0.03, t, w * 0.5], [X - 0.03, t, -w * 0.5], [X - 0.02, t - 0.03, -w * 0.82], [X, lerp(b, t, 0.45), -w], [X, b, -w * 0.8]]; })), scoop, { rough: 0.25, crease: 0.4 });
  K.dark(box(0.05, 0.3 * S, 0.6 * S, 0.02, x + 0.4 * S, y + 0.78 * S, 0)).chrome([-0.19, 0, 0.19].map((z) => ring(0.08 * S, 0.016 * S, x + 0.435 * S, y + 0.79 * S, z * S, 'x', 12, 5)));
  for (const z of [1, -1]) for (let k = 0; k < pipes; k++) { // open pipes, four a side: heat-coloured if `hot`
    const a = x + (0.36 - k * 0.24) * S, tip = [a - back * 1.6, y + rise, z * reach], P = [[a, y + 0.16, z * from], [a - back * 0.3, y + 0.12, z * lerp(from, reach, 0.45)], [a - back, y + rise * 0.55, z * lerp(from, reach, 0.85)], tip];
    hot ? K.add(sweep(P, [0.05 * S, 0.068 * S], 7, 7), { c: [0xc8a040, 0x9a50c8, 0x4a6ae0, 0x40b0c0][k % 4], rough: 0.24, metal: 0.95 }) : K.steel(sweep(P, [0.05 * S, 0.068 * S], 7, 7)); K.dark(ball(0.05 * S, tip[0], tip[1], tip[2], 1, 1, 1, 6));
    K.flame(tip, [-0.55, 0.75, z * 0.42], 0.09, 0.6);
  }
}
// Mudguard round an open wheel, from angle a to b.
export const guard = (x, y, r, a, b, w, z, t = 0.06) => { const arc = (R) => range(11, (k) => { const q = lerp(a, b, k / 10); return [x + R * Math.cos(q), y + R * Math.sin(q)]; }); return fin([...arc(r + t), ...arc(r).reverse()], w, z, 0.012); };
// Exhausts out of the back, each with its flame.
export function pipes(K, pts, r = 0.07, len = 0.24, fire = 1.1) { for (const [x, y, z] of pts) { K.steel(cyl(r, len, x, y, z, 'x', 12)).dark(cyl(r * 0.8, 0.02, x - len / 2 - 0.001, y, z, 'x', 12)); K.flame([x - len / 2, y, z], [-1, 0.1, 0], r * 1.5, fire); } return K; }
// A monster truck's running gear, under a body lifted clear of its tyres: tube frame,
// solid axles on four links, and two coil-over shocks a corner. c: frame colour.
export function rig(K, H, { c, shock = 0x2468e0, spring = 0xe8e8e8, z = 0.42 } = {}) {
  const top = H.S(0) + 0.05, low = top - 0.46, T = [], dark = [], S = [], C = [];
  for (const s of [1, -1]) {
    const a = H.wheels[0].x + 0.55, b = H.wheels[1].x - 0.55;
    T.push(tube([a, top, s * z], [b, top, s * z], 0.07), tube([a - 0.5, low, s * z * 0.8], [b + 0.5, low, s * z * 0.8], 0.06), tube([a, top, s * z], [a - 0.5, low, s * z * 0.8], 0.06), tube([b, top, s * z], [b + 0.5, low, s * z * 0.8], 0.06));
    for (let k = 0; k < 6; k++) { const x0 = lerp(a - 0.5, b + 0.5, k / 6), x1 = lerp(a - 0.5, b + 0.5, (k + 1) / 6); T.push(k % 2 ? tube([x0, top, s * z], [x1, low, s * z * 0.8], 0.04) : tube([x0, low, s * z * 0.8], [x1, top, s * z], 0.04)); }
    for (const q of H.wheels) {
      const d = Math.sign(q.x);
      T.push(tube([q.x - d * 1.05, low, s * z * 0.8], [q.x, q.r - 0.06, s * 0.52], 0.045), tube([q.x - d * 0.95, top - 0.12, s * z * 0.6], [q.x, q.r + 0.2, s * 0.3], 0.04));
      for (const e of [0.2, -0.16]) { const A = [q.x + e, q.r + 0.12, s * 0.56], B = [q.x + e * 1.6 - d * 0.1, top + 0.16, s * (z + 0.04)]; S.push(tube(A, B, 0.045)); C.push(coil(A, [lerp(A[0], B[0], 0.72), lerp(A[1], B[1], 0.72), lerp(A[2], B[2], 0.72)], 0.085, 5, 0.02)); }
    }
  }
  for (const q of H.wheels) { T.push(tube([q.x, top, -z], [q.x, top, z], 0.06)); dark.push(cyl(0.11, q.z * 2 - 0.3, q.x, q.r, 0, 'z', 12), ball(0.27, q.x, q.r, 0, 1.1, 1, 1, 14), tube([q.x - Math.sign(q.x) * 0.24, q.r + 0.04, 0], [0, low + 0.02, 0], 0.045)); }
  K.tint(T, c, { rough: 0.32, metal: 0.2 }).iron(dark).tint(S, shock, { rough: 0.3, metal: 0.7 }).tint(C, spring, { rough: 0.35, metal: 0.5 });
}
