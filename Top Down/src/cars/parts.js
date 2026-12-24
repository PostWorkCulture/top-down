import * as THREE from 'three';
import { MOVE, TAU, ball, both, box, coil, cone, cyl, fin, flipped, lathe, lerp, mirror, plate, range, ring, sweep, tube } from './kit.js';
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

// Round lamps looking along x: a housing, a bright bulb in a mirrored bowl, a chrome rim and, given
// the car's glass kit G, a lens over the front.
export function lamps(K, pts, r = 0.085, deep = 0.09, dir = 1, G = null) {
  for (const [x, y, z] of pts) {
    const f = x + dir * deep * 0.5, bowl = flipped(lathe([[-deep * 0.45, r * 0.2], [-deep * 0.3, r * 0.55], [0, r * 0.82], [deep * 0.42, r * 0.95]], 0, 0, 0, 20)); if (dir < 0) bowl.rotateY(Math.PI);
    K.dark(cone(dir > 0 ? r * 0.75 : r * 1.14, dir > 0 ? r * 1.14 : r * 0.75, deep, x, y, z, 'x', 20, true), { rough: 0.35 }).dark(cyl(r * 0.5, 0.01, x - dir * deep * 0.46, y, z, 'x', 10)).add(bowl.translate(x, y, z), { c: 0xe6dcc0, light: 1, rough: 0.1, metal: 0.9 }).chrome(ring(r * 1.06, r * 0.11, f, y, z, 'x', 22, 6)).lamp(ball(r * 0.44, x - dir * deep * 0.1, y, z, 0.7, 1, 1, 10));
    if (G) G.pane(ball(r * 0.97, f - dir * 0.004, y, z, 0.28, 1, 1, 16), 0x1c2026, 0.06);
  }
  return K;
}// A bar of small lights across the car, looking forward.
export function lightbar(K, x, y, w, { n = 8, deep = 0.13, tall = 0.085, c = 0xdcecff } = {}) {
  K.dark(box(deep, tall, w, 0.028, x, y, 0), { rough: 0.4 }).glow(range(n, (k) => box(0.02, tall * 0.6, (w / n) * 0.74, 0.006, x + deep / 2, y, (k - (n - 1) / 2) * ((w - 0.06) / n))), c); return K;
}
// A wing with a true aerofoil section, upside down for grip. `at` lists stations across the span, each
// { z, x, y, chord, tilt }: x and y place the leading edge, and a negative tilt lifts the trailing edge.
export function foil(at, { thick = 0.12, camber = 0.08, n = 8 } = {}) {
  const loop = (q) => {
    const P = [], c = Math.cos(q.tilt || 0), s = Math.sin(q.tilt || 0), at2 = (u, k) => { const t = 5 * thick * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4), x = -u * q.chord, y = (-camber * 4 * u * (1 - u) + k * t) * q.chord; return [q.x + x * c - y * s, q.y + x * s + y * c]; };
    for (let i = n; i >= 0; i--) P.push(at2((1 - Math.cos((i / n) * Math.PI)) / 2, 1)); for (let i = 1; i <= n; i++) P.push(at2((1 - Math.cos((i / n) * Math.PI)) / 2, -1)); return P;
  };
  const L = at.map(loop), cap = (k) => new THREE.ShapeGeometry(new THREE.Shape(L[k].slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, at[k].z);
  const up = at[0].z < at.at(-1).z; return [grid(L.map((P, k) => P.map(([x, y]) => [x, y, at[k].z])), up), up ? flipped(cap(0)) : cap(0), up ? cap(at.length - 1) : flipped(cap(at.length - 1))];
}
// Wing on struts: a main plane and a flap behind it, between shaped end plates.
//   sweep  how far the tips sit behind the middle     droop  how far they hang below it
//   swan   hung from above on swan necks              strut  what the struts are made of
export function wing(K, { x, y, w, chord = 0.42, tilt = -0.14, foot, zs = 0.46, c, end = c, second = true, plates = true, strut = { c: 0x24252a, rough: 0.5, metal: 0.7 }, lean = 0.2, sweep = 0, droop = 0, swan = false, look = { rough: 0.3 } }) {
  const span = (dx, dy, k, t, n = 7) => range(n, (i) => { const u = (i / (n - 1)) * 2 - 1, e = u * u; return { z: u * w, x: x + dx - sweep * e, y: y + dy - droop * e, chord: chord * k * (1 - 0.12 * e), tilt: t }; });
  K.tint(foil(span(0, 0, 1, tilt)), c, { crease: 0.7, ...look });
  if (second) K.tint(foil(span(-chord * 0.9, 0.1, 0.42, tilt * 2.6 - 0.12), { thick: 0.1 }), c, { crease: 0.7, ...look });
  else K.dark(box(0.012, 0.035, w * 2 - 0.04, 0.003, x - chord * Math.cos(tilt) - sweep * 0.3, y - chord * Math.sin(tilt) + 0.012, 0)); // a lip along the trailing edge
  const X = x - sweep, Y = y - droop;
  if (plates) K.tint(both((s) => fin([[X + 0.1, Y - 0.15], [X + 0.07, Y + 0.08], [X - chord * 0.45, Y + 0.22], [X - chord * 1.5, Y + 0.28], [X - chord * 1.56, Y + 0.03], [X - chord * 1.12, Y - 0.15]], 0.028, s * (w + 0.012), 0.008)), end, { crease: 0.4, ...look });
  const zy = (z) => y - droop * (z / w) ** 2, zx = (z) => x - sweep * (z / w) ** 2;
  if (swan) K.add(both((s) => fin([[zx(zs) + lean, foot], [zx(zs) + lean * 0.5 + 0.05, zy(zs) + 0.2], [zx(zs) - chord * 0.2, zy(zs) + 0.22], [zx(zs) - chord * 0.5, zy(zs) + 0.03], [zx(zs) - chord * 0.3, zy(zs) + 0.03], [zx(zs) - chord * 0.12, zy(zs) + 0.13], [zx(zs) + lean * 0.5 - 0.06, zy(zs) + 0.1], [zx(zs) + lean - 0.2, foot]], 0.03, s * zs, 0.008)), strut);
  else K.add(both((s) => fin([[zx(zs) + lean, foot], [zx(zs) - chord * 0.22, zy(zs) - 0.01], [zx(zs) - chord * 0.6, zy(zs) - 0.01], [zx(zs) + lean - 0.26, foot]], 0.032, s * zs, 0.008)), strut);
}
// What shows through the windows: floor, dash and wheel, seats, a cage and the driver.
//   a  where the seat backs stand     b  the foot of the windscreen     drive  1 right-hand drive, -1 left, 0 a single middle seat
//   cage  its colour, or none         helmet, suit, seat, belt  colours     z  how far out the seats sit
export function cabin(K, H, { a, b, drive = 1, cage = 0, helmet = 0xf2f0ea, suit = 0x1c2028, seat = 0x17181c, belt = 0xc81e14, trim = 0x0d0d0f, lean = 0.2, z = 0.34, stay = 0.8, wheel = true } = {}) {
  const [fw, rw] = H.wheels, xf = fw.x - (fw.ra || fw.r) - 0.03, xr = rw.x + (rw.ra || rw.r) + 0.03, y0 = H.S((a + b) / 2) + 0.05, xs = a + 0.1, zd = drive * z, top = Math.min(y0 + 0.86, H.R(xs) - 0.22), tall = top - y0, db = H.D(b);
  const rim = (x, off) => H.side(Math.max(H.x0 + 0.05, Math.min(H.x1 - 0.05, x)), 0.34 + H.lift) - off;
  // Floor between the wheels, a shelf behind the seats, the dash and its cowl
  K.add([plate([...range(9, (i) => { const x = lerp(xf, xr, i / 8); return [x, rim(x, 0.03)]; }), ...range(9, (i) => { const x = lerp(xr, xf, i / 8); return [x, -rim(x, 0.03)]; })], 0.03, y0 - 0.02, 0.004),
    box(0.04, H.D(a) - y0, 2 * H.Cb(a - 0.3) - 0.06, 0.01, a - 0.3, (H.D(a) + y0) / 2, 0), box(Math.max(0.1, a - 0.3 - H.x0 - 0.5), 0.03, 2 * H.Cb(a - 0.6) - 0.08, 0.008, (a - 0.3 + H.x0 + 0.5) / 2, H.D(a - 0.6) - 0.05, 0),
    box(0.42, 0.2, 2 * H.Cb(b - 0.1) - 0.08, 0.07, b - 0.12, db - 0.12, 0), box(0.5, 0.2, 0.22, 0.05, (a + b) / 2 + 0.1, y0 + 0.08, 0)], { c: trim, rough: 0.8 });
  K.add(box(0.14, 0.09, 0.3, 0.035, b - 0.24, db + 0.0, zd), { c: 0x08080a, rough: 0.5 }).add(box(0.02, 0.1, 0.2, 0.006, b - 0.3, db - 0.07, 0, 0.3), { c: 0x30c8ff, light: 3 });
  if (wheel) K.add([ring(0.125, 0.017, 0, 0, 0, 'x', 18, 6).rotateZ(0.3).translate(b - 0.38, db - 0.05, zd), ...range(3, (k) => box(0.012, 0.13, 0.03, 0.004, 0, 0.065, 0).rotateX((k / 3) * Math.PI * 2 + 0.5).rotateZ(0.3).translate(b - 0.38, db - 0.05, zd)), tube([b - 0.38, db - 0.05, zd], [b - 0.14, db - 0.12, zd], 0.022, 0.022, 6)], { c: 0x121316, rough: 0.6 });
  // Bucket seats, with shoulder wings and belts
  for (const s of drive ? [1, -1] : [0]) {
    const zz = s * z, back = (h, d = 0) => [xs + 0.02 - Math.sin(lean) * h + d * Math.cos(lean), y0 + 0.14 + Math.cos(lean) * h + d * Math.sin(lean), zz];
    K.add([box(0.46, 0.11, 0.42, 0.045, xs + 0.24, y0 + 0.1, zz), box(0.1, tall - 0.2, 0.42, 0.045, ...back((tall - 0.2) / 2), lean), box(0.13, 0.2, 0.36, 0.05, ...back(tall - 0.16), lean), ...[1, -1].flatMap((e) => [box(0.2, 0.18, 0.05, 0.02, ...back(tall - 0.3, 0.1).slice(0, 2), zz + e * 0.2, lean), box(0.3, 0.1, 0.045, 0.02, xs + 0.26, y0 + 0.17, zz + e * 0.21)])], { c: seat, rough: 0.7 });
    if (s !== drive || !drive && false) K.add([1, -1].map((e) => box(0.012, tall - 0.3, 0.05, 0.003, ...back((tall - 0.3) / 2, 0.056).slice(0, 2), zz + e * 0.08, lean)), { c: belt, rough: 0.6 });
  }
  // The driver: helmet, visor, shoulders, arms out to the wheel
  const hx = xs + 0.1 - Math.sin(lean) * (tall - 0.2);
  K.add(ball(0.15, hx, top, zd, 1.06, 1, 0.96, 16), { c: helmet, rough: 0.2, crease: 1 }).add(ball(0.146, hx + 0.03, top + 0.012, zd, 1.0, 0.42, 1.0, 14), { c: 0x101318, rough: 0.06, metal: 0.5, crease: 1 })
    .add([box(0.2, tall - 0.34, 0.38, 0.08, xs + 0.12 - Math.sin(lean) * (tall - 0.34) / 2, y0 + 0.16 + (tall - 0.34) / 2, zd, lean), ...(wheel ? [1, -1].map((e) => tube([hx + 0.02, top - 0.24, zd + e * 0.19], [b - 0.4, db - 0.05, zd + e * 0.115], 0.05, 0.04, 7)) : [])], { c: suit, rough: 0.75 });
  if (cage) {
    const r = 0.024, xh = xs - 0.12, hy = H.edge(xh) - 0.07, hz = H.Cr(xh) - 0.07, T = [];
    for (const s of [1, -1]) {
      T.push(tube([xh, y0, s * (H.Cb(xh) - 0.09)], [xh, hy, s * hz], r), sweep(range(9, (i) => { const x = lerp(xh, b - 0.03, i / 8); return [x, H.edge(x) - 0.07, s * (H.Cr(x) - 0.07)]; }), r, 16, 6),
        tube([xh, y0 + 0.42, s * (H.Cb(xh) - 0.08)], [b - 0.2, y0 + 0.12, s * (H.Cb(b - 0.2) - 0.1)], r), tube([xh, y0 + 0.1, s * (H.Cb(xh) - 0.08)], [b - 0.2, db - 0.16, s * (H.Cb(b - 0.2) - 0.1)], r));
      if (stay) T.push(tube([xh, hy, s * hz], [xh - stay, H.D(xh - stay) - 0.06, s * Math.min(hz, H.Cb(xh - stay) - 0.12)], r));
    }
    T.push(tube([xh, hy, -hz], [xh, hy, hz], r), tube([xh, y0 + 0.05, -(H.Cb(xh) - 0.1)], [xh, hy, hz], r));
    K.add(T, { c: cage, rough: 0.35, metal: 0.3 });
  }
}
// A clear cover that follows the body, for a lamp drawn on it: from x = a to b, t0 to t1 up the section.
export const lens = (H, a, b, t0, t1, off = 0.012) => armour(H, a, b, t0, t1, off, 5, 4);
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
  // Two toothed pulleys that turn, and the belt that runs round them to drive the blower
  const px = x + 0.52 * S;
  for (const [r, h] of [[0.17, 0.46], [0.13, 0.06]]) K.brass([cyl(r * S, 0.11 * S, px, y + h * S, 0, 'x', 20), cyl(r * 0.5 * S, 0.15 * S, px, y + h * S, 0, 'x', 12), ...range(10, (k) => box(0.115 * S, 0.03 * S, 0.035 * S, 0.006, px, r * S, 0).rotateX((k / 10) * TAU).translate(0, y + h * S, 0))], { move: MOVE.spinX(px, y + h * S, 0) }).chrome(cyl(0.035 * S, 0.17 * S, px, y + h * S, 0, 'x', 8));
  K.add(both((z) => box(0.1 * S, 0.42 * S, 0.02 * S, 0.006, px, y + 0.26 * S, z * 0.172 * S, 0, 0, z * 0.1)), { c: 0x0b0b0d, rough: 0.8 });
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
