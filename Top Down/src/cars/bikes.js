import * as THREE from 'three';
import { MOVE, TAU, ball, both, box, coil, cone, cyl, fewer, loft, range, sweep, tube } from './kit.js';

// The two motorbikes, each with its rider aboard: from above, the rider is most of what you see.
// A motorbike has no bodyshell (see body.js), so everything is bolted on in build(), and its two wheels
// stand in the middle, one behind the other.
//   bike: true      tells car.js to lean it into bends and draw one wheel for each entry in `wheels`
//   big             how many times its model's size it is drawn. A motorbike at its true size against the cars
//                   is a speck from the race camera, so both are drawn half as big again
// Riders lean with MOVE.sway: a road racer hangs into the bend, a scrambler's rider stays upright over the bike.
export const BIG = 1.5;
export const CREAM = 0xf0e8d2, INK = 0x101116, ALLOY = { c: 0xdfe2e6, rough: 0.2, metal: 0.82 }, BLACK = { c: 0x0d0d10, rough: 0.35, metal: 0.3 }, SOFT = 1.3; // SOFT: shaded as one rounded surface
export const bike = (o) => ({ mix: [0.12, 0, 1.25, 0.9], bike: true, big: BIG, ...o });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A solid drawn as slices along its length, each [x, top, bottom, half width]. e: 2 is round, more is squarer
export const hull = (rows, e = 2.6, m = fewer(14, 8)) => loft(rows.map(([x, t, b, w]) => range(m, (j) => { const a = (j / m) * TAU, c = Math.cos(a), s = Math.sin(a), p = 2 / e; return [x, (t + b) / 2 + ((t - b) / 2) * Math.sign(s) * Math.abs(s) ** p, w * Math.sign(c) * Math.abs(c) ** p]; })));
// A strip bent round a wheel at (x, y): from angle a to b (0 points straight ahead, a quarter turn straight up), w to each side
const guard = (x, y, r, a, b, w, t = 0.014, n = fewer(10, 6)) => loft(range(n + 1, (i) => { const q = a + ((b - a) * i) / n, c = Math.cos(q), s = Math.sin(q); return [[r - t, -w], [r + t * 0.5, -w * 0.62], [r + t, 0], [r + t * 0.5, w * 0.62], [r - t, w], [r - t - 0.006, 0]].map(([d, z]) => [x + c * d, y + s * d, z]); }));
// A strip that follows a line down the middle of the bike: pts are [x, y], w to each side
const strip = (pts, w, t = 0.016) => sweep(pts.map(([x, y]) => [x, y, 0]), t, 10, 6).scale(1, 1, w / t);

// The rider. B: where the joints are. hip, mid, sh (shoulders) and head are [x, y] down the middle; elbow, hand, knee, foot and toe are
// [x, y, z] for the right-hand side. face: which way the helmet looks. hang: how far the body moves into a bend (less than none: out of it).
// shin: which way the shins point, from the foot up. posed: true while it is being built a second time, to see where every part goes in a trick
export function rider(K, B, L, posed = false) {
  const first = K.list.length, [ux, uy] = B.shin || [0, 1], boot = (F, d, back) => [F[0] + ux * d - uy * back, F[1] + uy * d + ux * back, F[2]];
  const { hip, mid, sh, head, face: [fx, fy] } = B, top = head[1] - B.seat, loose = MOVE.sway((v) => B.hang * clamp((v.y - B.seat) / top, 0, 1) ** 1.4 * clamp((B.bar - v.x) / 0.3, 0, 1), 1.7);
  const add = (g, c, o) => K.add(g, { c, rough: 0.5, crease: SOFT, move: loose, ...o });
  add([sweep([hip, mid, sh].map(([x, y]) => [x, y, 0]), (t) => 0.125 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.2)), 8, 10).scale(1, 1, 1.3), ball(0.15, sh[0] - 0.03, sh[1] - 0.03, 0, 1, 0.88, 1.5, 12), ball(0.135, hip[0], hip[1], 0, 1.05, 0.92, 1.16, 12)], L.suit); // body, rounded off at the shoulders and hips
  if (L.spine) { const up = Math.atan2(sh[1] - hip[1], sh[0] - hip[0]) + Math.PI / 2, o = (p, d) => [p[0] + Math.cos(up) * d, p[1] + Math.sin(up) * d, 0]; add(sweep([o(hip, 0.12), o(mid, 0.165), o(sh, 0.125)], 0.02, 8, 6).scale(1, 1, 3.2), L.spine, { rough: 0.4 }); } // a stripe down the back, to pick the rider out from above
  add(tube([sh[0], sh[1], 0], [head[0] - fx * 0.05, head[1] - 0.1, 0], 0.07, 0.065, 8), L.suit);
  if (L.armour) { const ax = (mid[0] + sh[0]) / 2, ay = (mid[1] + sh[1]) / 2, lean = Math.atan2(sh[1] - mid[1], sh[0] - mid[0]); add(box(0.24, 0.06, 0.3, 0.03, ax + 0.07, ay - 0.13, 0, lean), L.armour, { rough: 0.6 }); add(box(0.26, 0.09, 0.24, 0.04, ax - 0.1, ay + 0.1, 0, lean), 0x1c1e24, { rough: 0.7 }); } // a chest plate, and a pack on the back
  for (const s of [1, -1]) {
    const S = [sh[0] - 0.02, sh[1] - 0.03, s * 0.19], E = [B.elbow[0], B.elbow[1], s * B.elbow[2]], H = [B.hand[0], B.hand[1], s * B.hand[2]], Q = [hip[0] + 0.03, hip[1] - 0.03, s * 0.12], N = [B.knee[0], B.knee[1], s * B.knee[2]], F = [B.foot[0], B.foot[1], s * B.foot[2]], T = [B.toe[0], B.toe[1], s * B.toe[2]];
    add(sweep([S, E, H], [0.075, 0.048], 8, 7), L.arm || L.suit); add(ball(0.062, ...H, 1.25, 0.95, 1, 9), L.glove, { rough: 0.6 });
    add(sweep([Q, N, boot(F, 0.14, 0.02)], [0.115, 0.07], 8, 8), L.leg || L.suit); add(ball(0.072, ...N, 1, 1, 1, 9), L.pad || L.leg || L.suit, { rough: 0.6 });
    add([sweep([boot(F, 0.24, 0.03), boot(F, 0.03, 0.02)], [0.075, 0.07], 3, 7), sweep([boot(F, 0.01, 0.05), T], [0.07, 0.055], 3, 7)], L.boot, { rough: 0.55 });
  }
  // Helmet, a dark visor or goggles, a stripe over the top, and a peak for off-road
  const [hx, hy] = head, tilt = Math.atan2(fy, fx);
  add(ball(0.168, hx, hy, 0, 1.1, 1, 0.96, 16), L.helmet, { rough: 0.2 }); add(ball(0.125, hx + fx * 0.1, hy + fy * 0.1 + 0.012, 0, 0.9, 0.52, 1.12, 12), L.visor ?? 0x08090c, { rough: 0.12, metal: 0.4 });
  if (L.stripe) add(new THREE.TorusGeometry(0.172, 0.011, 4, fewer(14, 8), Math.PI * 0.9).rotateZ(0.16 + tilt).scale(1.1, 1, 3.4).translate(hx, hy, 0), L.stripe, { rough: 0.25 });
  if (L.peak) { add(box(0.2, 0.022, 0.2, 0.008, hx + fx * 0.2, hy + fy * 0.2 + 0.13, 0, tilt - 0.1), L.peak, { rough: 0.3 }); add(box(0.12, 0.1, 0.2, 0.035, hx + fx * 0.14, hy + fy * 0.14 - 0.09, 0, tilt), L.chin ?? L.helmet, { rough: 0.2 }); } // and a chin bar, part of the helmet
  if (!posed) ride(K, first, POSES.map((P) => { const Q = new K.constructor(); rider(Q, { ...B, ...P(B) }, L, true); return Q.list; }));
}

// How the rider is held in a trick (see poseOf in tricks.js), as other places for some of the joints.
const POSES = [
  // Superman: flat out behind the bike, holding on by the bars alone
  ({ seat: y }) => ({ hip: [-0.95, y + 0.46], mid: [-0.62, y + 0.52], sh: [-0.2, y + 0.5], head: [0.02, y + 0.62], face: [0.98, 0.05], elbow: [0.14, y + 0.4, 0.34], knee: [-1.4, y + 0.5, 0.17], foot: [-1.84, y + 0.52, 0.19], toe: [-2, y + 0.46, 0.2], shin: [1, 0] }),
  // No hands: sat up, arms out wide
  ({ hip: [x, y] }) => ({ mid: [x + 0.08, y + 0.24], sh: [x + 0.16, y + 0.5], head: [x + 0.26, y + 0.7], face: [1, 0.05], elbow: [x + 0.12, y + 0.52, 0.56], hand: [x + 0.04, y + 0.62, 0.98] }),
];
// Tells every point of the rider how far each pose moves it, and turns the way it faces. car.js blends between them on the graphics card
function ride(K, first, poses) {
  for (let k = first; k < K.list.length; k++) poses.forEach((list, p) => {
    const g = K.list[k], q = list[k - first], n = g.attributes.position.count, by = new Float32Array(n * 3), turn = new Int8Array(n * 4); if (q.attributes.position.count !== n) return; // never: it is the same parts again
    for (let i = 0; i < n * 3; i++) by[i] = q.attributes.position.array[i] - g.attributes.position.array[i];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) turn[i * 4 + a] = Math.round((q.attributes.normal.array[i * 3 + a] - g.attributes.normal.array[i * 3 + a]) * 63);
    g.setAttribute(`aRide${p}`, new THREE.BufferAttribute(by, 3)); g.setAttribute(`aTurn${p}`, new THREE.BufferAttribute(turn, 4, true));
  });
}

// Tubes of the frame, mirrored: each is [from, to] as [x, y, z]
export const frame = (K, pairs, r = 0.022, look = BLACK) => K.add(both((s) => pairs.map(([a, b]) => tube([a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], r, r, 6))), look);
// Front forks from the axle up to the yokes, a leg each side: lower legs of `low` look, upper of `high`. up: how thick the upper legs are against the lower: more than 1 is upside-down forks
export function forks(K, [ax, ay], [tx, ty], z, low, high, r = 0.034, split = 0.42, up = 0.78) {
  const mx = ax + (tx - ax) * split, my = ay + (ty - ay) * split;
  K.add(both((s) => tube([ax, ay, s * z], [mx, my, s * z], r, r, 8)), low).add(both((s) => tube([mx, my, s * z], [tx, ty, s * z], r * up, r * up, 8)), high);
  K.add([box(0.1, 0.035, z * 2 + 0.09, 0.012, tx, ty, 0, Math.atan2(ty - ay, tx - ax) - Math.PI / 2), box(0.09, 0.03, z * 2 + 0.08, 0.012, ax + (tx - ax) * 0.74, ay + (ty - ay) * 0.74, 0, Math.atan2(ty - ay, tx - ax) - Math.PI / 2), cyl(0.03, z * 2 + 0.05, ax, ay, 0, 'z', 8)], BLACK);
}

export const BIKE_STYLES = [
  bike({ // a 1960s road racer: bare aluminium tank, a green nose and tail, a twin with two megaphones
    name: 'Ton Up', color: 0x0c3b24, finish: [0.24, 0.35, 0], flake: 0.04, flop: 0x2f9a60, tyre: 'spoked', rim: 0xd9dce0, wheelie: 0.34, shake: 1.3,
    wheels: [{ x: 0.84, r: 0.4, w: 0.56, z: 0 }, { x: -0.82, r: 0.4, w: 0.64, z: 0 }],
    art(A) {
      const gold = 0xc9a23a;
      A.side((g) => g.line([[0.38, 0.84], [0.62, 0.8], [0.9, 0.9]], 0.014, gold).line([[-1.12, 0.84], [-0.66, 0.84]], 0.012, gold).number('13', -0.9, 0.97, 0.115, CREAM, INK));
      A.front((g) => g.number('13', 0, 1.0, 0.17, CREAM, INK)).top((g) => g.line([[0.4, 0], [0.98, 0]], 0.03, gold).line([[-1.1, 0], [-0.7, 0]], 0.03, gold));
    },
    build(K, H, G) {
      const tan = 0xa8733a, fy = 0.4, [f, r] = [0.84, -0.82];
      // Frame: two loops round the engine, seat rails, and the swinging arm
      frame(K, [[[0.5, 1.0, 0.03], [-0.24, 0.84, 0.11]], [[0.52, 0.9, 0.05], [0.3, 0.3, 0.13]], [[0.3, 0.3, 0.13], [-0.36, 0.3, 0.13]], [[-0.36, 0.3, 0.13], [-0.3, 0.84, 0.11]], [[-0.24, 0.84, 0.11], [-1.0, 0.86, 0.1]], [[-0.34, 0.5, 0.12], [-0.92, 0.84, 0.1]]]);
      frame(K, [[[-0.32, 0.42, 0.13], [r, fy, 0.13]]], 0.028);
      forks(K, [f, fy], [0.5, 1.03], 0.115, ALLOY, { c: 0xb4b8c0, rough: 0.2, metal: 0.95 });
      // Clip-on bars below the top yoke, grips and levers
      K.chrome(both((s) => [tube([0.5, 0.97, s * 0.115], [0.43, 0.93, s * 0.4], 0.016, 0.016, 6), tube([0.5, 0.96, s * 0.3], [0.56, 0.93, s * 0.44], 0.008, 0.006, 4)])).dark(both((s) => tube([0.445, 0.938, s * 0.28], [0.428, 0.928, s * 0.41], 0.026, 0.026, 8)));
      // The nose: a round green fairing with the number where a lamp would be, and a clear screen
      K.paint(ball(0.3, 0.7, 1.0, 0, 0.95, 0.74, 0.86, 18), { crease: SOFT }).dark(ball(0.27, 0.62, 0.99, 0, 0.9, 0.7, 0.86, 12), { c: 0x050506 });
      G.pane(ball(0.22, 0.6, 1.17, 0, 1.05, 0.62, 0.9, 14), 0x0a1016, 0.14);
      K.paint([guard(f, fy, 0.43, 0.5, 2.3, 0.085), guard(r, fy, 0.435, 1.25, 2.75, 0.095)], { crease: SOFT }).chrome(both((s) => [tube([f, fy, s * 0.105], [f + 0.16, fy + 0.4, s * 0.09], 0.008, 0.008, 4), tube([f, fy, s * 0.105], [f - 0.3, fy + 0.3, s * 0.09], 0.008, 0.008, 4)]));
      // Hand-beaten tank with hollows for the knees, a filler cap, a tan seat and the green hump behind it
      K.add(hull([[0.42, 0.98, 0.8, 0.1], [0.3, 1.04, 0.76, 0.2], [0.1, 1.05, 0.74, 0.22], [-0.1, 1.02, 0.76, 0.17], [-0.28, 0.95, 0.8, 0.13]], 2.3), { ...ALLOY, crease: SOFT }).chrome([cyl(0.045, 0.03, 0.22, 1.06, 0, 'y', 12), box(0.3, 0.012, 0.03, 0.004, 0.08, 1.052, 0)]);
      K.tint(hull([[-0.26, 0.93, 0.82, 0.14], [-0.5, 0.92, 0.82, 0.16], [-0.72, 0.94, 0.84, 0.15]], 3.2), tan, { rough: 0.72, crease: SOFT }).paint(ball(0.21, -0.88, 0.96, 0, 1.3, 0.72, 0.84, 16), { crease: SOFT }).tail(box(0.03, 0.05, 0.12, 0.012, -1.16, 0.93, 0));
      // The engine: an air-cooled twin with deep fins, polished cases, two carburettors with open trumpets
      K.add([box(0.52, 0.26, 0.3, 0.08, -0.02, 0.44, 0), both((s) => [ball(0.15, 0.08, 0.44, s * 0.15, 1, 1, 0.4, 16), ball(0.115, -0.2, 0.47, s * 0.15, 1, 1, 0.4, 14)]), box(0.3, 0.09, 0.34, 0.03, 0.14, 0.82, 0, 0.12)], { ...ALLOY, rough: 0.2 });
      K.steel(range(7, (i) => box(0.3 + (i % 2) * 0.01, 0.014, 0.37, 0.004, 0.1 + i * 0.006, 0.585 + i * 0.03, 0, 0.12)), { rough: 0.5 }).iron(box(0.24, 0.2, 0.3, 0.02, 0.11, 0.67, 0, 0.12)).chrome(both((s) => [cyl(0.03, 0.1, -0.1, 0.78, s * 0.09), cone(0.045, 0.028, 0.07, -0.19, 0.78, s * 0.09)]));
      // Exhausts: down in front of the engine, back along each side, and out through a megaphone
      for (const s of [1, -1]) { K.chrome([sweep([[0.26, 0.76, s * 0.1], [0.42, 0.62, s * 0.15], [0.36, 0.34, s * 0.2], [0.0, 0.25, s * 0.22], [-0.5, 0.27, s * 0.23]], 0.032, 16, 8), cone(0.078, 0.032, 0.62, -0.8, 0.29, s * 0.23, 'x', 14).rotateZ(-0.04)]).dark(cyl(0.07, 0.01, -1.1, 0.302, s * 0.23, 'x', 12), { c: 0x030303 }); K.flame([-1.12, 0.3, s * 0.23], [-1, 0.06, 0], 0.07, 0.6); }
      // Twin shock absorbers with chrome springs, rear-set footrests, an oil tank
      K.chrome(both((s) => [tube([-0.74, 0.44, s * 0.15], [-0.56, 0.85, s * 0.13], 0.018, 0.018, 6), coil([-0.72, 0.5, s * 0.15], [-0.58, 0.8, s * 0.13], 0.042, 6, 0.012), tube([-0.4, 0.43, s * 0.13], [-0.4, 0.43, s * 0.24], 0.016, 0.016, 5)])).iron(box(0.2, 0.2, 0.2, 0.05, -0.36, 0.66, 0));
      rider(K, { hip: [-0.5, 1.03], mid: [-0.22, 1.19], sh: [0.1, 1.25], head: [0.33, 1.34], face: [0.9, -0.42], seat: 0.95, bar: 0.5, hang: -0.18, elbow: [0.14, 1.04, 0.38], hand: [0.435, 0.95, 0.35], knee: [-0.02, 0.84, 0.25], foot: [-0.42, 0.45, 0.2], toe: [-0.27, 0.4, 0.2] },
        { suit: 0x17171a, glove: tan, boot: tan, helmet: CREAM, stripe: 0x0c3b24, spine: CREAM });
    },
  }),
  bike({ // a rally scrambler: tall, long forks, knobbly tyres, a high mudguard and twin pipes under the tail
    name: 'Roost', color: 0x4aa8e6, finish: [0.3, 0.1, 0], flop: 0x9ad8ff, tyre: 'knobbly', rim: 0x15161a, wheelie: 0.4, shake: 1.6,
    wheels: [{ x: 0.92, r: 0.44, w: 0.5, z: 0 }, { x: -0.84, r: 0.41, w: 0.68, z: 0 }],
    art(A) {
      const orange = 0xf07a1c;
      A.side((g) => g.poly([[0.42, 1.2], [0.3, 1.2], [-0.04, 0.82], [0.08, 0.82]], orange).poly([[-0.84, 1.1], [-1.4, 1.14], [-1.4, 1.08], [-0.84, 1.04]], orange).line([[0.4, 1.02], [1.36, 1.0]], 0.03, orange));
      A.top((g) => g.line([[0.44, 0], [1.4, 0]], 0.07, orange).line([[-0.8, 0], [-1.5, 0]], 0.06, orange));
      A.front((g) => g.rect(-0.13, 1.3, 0.13, 1.55, CREAM).text('13', 0, 1.425, 0.2, INK, { wide: 1.05 })).side((g) => g.rect(-0.96, 0.74, -0.32, 1.035, CREAM).text('13', -0.63, 0.89, 0.2, INK, { wide: 1.05 }));
    },
    build(K, H, G) {
      const orange = 0xf07a1c, f = [0.92, 0.44], r = [-0.84, 0.41], ti = { c: 0x8f8a84, rough: 0.3, metal: 0.9 };
      frame(K, [[[0.48, 1.16, 0.03], [-0.22, 0.96, 0.1]], [[0.5, 1.06, 0.05], [0.3, 0.4, 0.12]], [[0.3, 0.4, 0.12], [-0.34, 0.4, 0.12]], [[-0.34, 0.4, 0.12], [-0.28, 0.96, 0.1]], [[-0.22, 0.98, 0.1], [-1.0, 1.02, 0.09]], [[-0.34, 0.62, 0.11], [-0.96, 1.0, 0.09]]]);
      K.add(both((s) => tube([-0.3, 0.5, s * 0.13], [r[0], r[1], s * 0.13], 0.034, 0.03, 6)), { ...ALLOY, rough: 0.3 });
      // Long gold forks with black guards over the lower legs, wide bars with a brace and hand guards
      forks(K, f, [0.5, 1.24], 0.125, { c: 0xb4b8c0, rough: 0.22, metal: 0.95 }, { c: 0xd6a53c, rough: 0.22, metal: 0.95 }, 0.036, 0.36);
      K.dark(both((s) => box(0.04, 0.34, 0.085, 0.015, 0.83, 0.62, s * 0.125, 0.5)), { rough: 0.5 });
      K.add([tube([0.44, 1.38, -0.44], [0.44, 1.38, 0.44], 0.017, 0.017, 6), tube([0.45, 1.33, -0.14], [0.45, 1.33, 0.14], 0.012, 0.012, 5), both((s) => tube([0.5, 1.26, s * 0.08], [0.44, 1.38, s * 0.1], 0.02, 0.02, 5))], BLACK);
      K.dark(both((s) => [tube([0.44, 1.38, s * 0.3], [0.44, 1.38, s * 0.44], 0.027, 0.027, 8), box(0.035, 0.09, 0.17, 0.014, 0.53, 1.38, s * 0.37)]), { rough: 0.55 });
      // The nose: a number board over two round lamps, a short clear screen, and a mudguard held high above the wheel
      K.paint([hull([[0.56, 1.56, 0.92, 0.13], [0.66, 1.56, 0.9, 0.15], [0.7, 1.5, 0.94, 0.12]], 4), strip([[0.4, 1.0], [0.9, 1.07], [1.36, 0.97]], 0.125), strip([[-0.8, 1.06], [-1.1, 1.12], [-1.35, 1.1]], 0.12)], { crease: SOFT });
      K.dark(box(0.03, 0.3, 0.2, 0.03, 0.7, 1.1, 0), { c: 0x08080a }).lamp([cyl(0.068, 0.03, 0.716, 1.18, 0, 'x', 14), cyl(0.068, 0.03, 0.716, 1.03, 0, 'x', 14)]); G.pane(box(0.02, 0.2, 0.24, 0.008, 0.63, 1.64, 0, 0.3), 0x0a1016, 0.14);
      // Tank and shrouds in one piece, a flat black seat, cream number panels under it
      K.paint(hull([[0.46, 1.16, 0.9, 0.1], [0.3, 1.24, 0.8, 0.24], [0.08, 1.2, 0.82, 0.22], [-0.12, 1.12, 0.88, 0.15], [-0.26, 1.06, 0.92, 0.12]], 3), { crease: SOFT }).dark(cyl(0.05, 0.03, 0.2, 1.25, 0, 'y', 10), { rough: 0.4 });
      K.dark(hull([[-0.2, 1.1, 0.98, 0.12], [-0.5, 1.07, 0.96, 0.14], [-0.98, 1.1, 0.99, 0.11]], 3.4), { c: 0x101013, rough: 0.8, crease: SOFT }).paint(both((s) => hull([[-0.36, 0.98, 0.8, 0.025], [-0.6, 0.99, 0.76, 0.03], [-0.92, 1.01, 0.86, 0.02]], 3).translate(0, 0, s * 0.15))).tail(box(0.03, 0.04, 0.14, 0.01, -1.365, 1.08, 0));
      // A black single-cylinder engine, radiators behind the shrouds, and a plate under it all for the rocks
      K.iron([box(0.44, 0.28, 0.28, 0.07, 0.0, 0.54, 0), both((s) => cyl(0.125, 0.05, 0.04, 0.55, s * 0.16, 'z', 16)), box(0.2, 0.28, 0.22, 0.03, 0.14, 0.82, 0, 0.16)]).dark(both((s) => box(0.05, 0.26, 0.1, 0.01, 0.36, 0.92, s * 0.14, 0.16)), { rough: 0.6 });
      K.add([box(0.56, 0.03, 0.32, 0.01, 0.04, 0.37, 0), box(0.03, 0.24, 0.32, 0.01, 0.36, 0.47, 0, -0.5)], { ...ALLOY, rough: 0.34 });
      // The pipe: out of the front, round the right-hand side and up into two silencers stacked under the tail
      K.bronze(sweep([[0.22, 0.86, 0.06], [0.38, 0.7, 0.14], [0.2, 0.52, 0.2], [-0.3, 0.6, 0.2], [-0.62, 0.84, 0.19]], 0.03, 16, 7));
      for (const y of [0.93, 0.8]) { K.add([cyl(0.058, 0.56, -1.0, y, 0.2, 'x', 12).rotateZ(-0.05), cone(0.058, 0.03, 0.1, -0.67, y - 0.017, 0.2, 'x', 12)], ti).dark(cyl(0.045, 0.012, -1.283, y + 0.014, 0.2, 'x', 10), { c: 0x030303 }); K.flame([-1.29, y + 0.014, 0.2], [-1, 0.08, 0], 0.055, 0.5); }
      K.add(both((s) => tube([-0.3, 0.5, s * 0.13], [-0.3, 0.5, s * 0.25], 0.018, 0.018, 5)), BLACK);
      // Standing on the pegs, elbows up
      rider(K, { hip: [-0.46, 1.36], mid: [-0.22, 1.56], sh: [0.06, 1.72], head: [0.25, 1.86], face: [0.95, -0.3], seat: 1.2, bar: 0.5, hang: 0.1, elbow: [0.2, 1.56, 0.45], hand: [0.44, 1.4, 0.38], knee: [-0.1, 1.0, 0.22], foot: [-0.3, 0.52, 0.21], toe: [-0.14, 0.5, 0.21] },
        { suit: 0x4aa8e6, arm: 0x4aa8e6, leg: 0x3f97d4, pad: orange, glove: 0x16171a, boot: CREAM, helmet: 0x4aa8e6, stripe: orange, peak: CREAM, chin: CREAM, armour: CREAM, visor: 0x0b1c3a });
    },
  }),
];
