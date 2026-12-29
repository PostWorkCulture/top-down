import * as THREE from 'three';
import { boneAt, jointsOf } from '../bones.js';
import { LITE, MOVE, TAU, ball, both, box, cyl, fewer, loft, range, ring, sweep, tube } from './kit.js';

// What every motorbike is made from, and its rider: from above, the rider is most of what you see. The bikes themselves are in mx.js.
// A motorbike has no bodyshell (see body.js), so everything is bolted on in build(), and its two wheels
// stand in the middle, one behind the other.
//   bike: true      tells car.js to lean it into bends and draw one wheel for each entry in `wheels`
//   big             how many times its model's size it is drawn. A motorbike at its true size against the cars
//                   is a speck from the race camera, so all are drawn half as big again
//   head, pivot     [x, y] of the top of the forks and of the hinge of the swinging arm: with these the wheels ride on their springs (see `sus` in car.js)
// Riders lean with MOVE.sway, a little way into the bend.
export const BIG = 1.5;
export const INK = 0x101116, ALLOY = { c: 0xdfe2e6, rough: 0.2, metal: 0.82 }, BLACK = { c: 0x0d0d10, rough: 0.35, metal: 0.3 }, SOFT = 1.3; // SOFT: shaded as one rounded surface
export const CHROME = { c: 0xb4b8c0, rough: 0.2, metal: 0.95 };
export const bike = (o) => { const S = { mix: [0.12, 0, 1.25, 0.9], bike: true, big: BIG, ...o }; if (S.head) { const d = [S.head[0] - S.wheels[0].x, S.head[1] - S.wheels[0].r], l = Math.hypot(d[0], d[1]); S.axis = [d[0] / l, d[1] / l]; } return S; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A solid drawn as slices along its length, each [x, top, bottom, half width]. e: 2 is round, more is squarer
export const hull = (rows, e = 2.6, m = fewer(14, 8)) => loft(rows.map(([x, t, b, w]) => range(m, (j) => { const a = (j / m) * TAU, c = Math.cos(a), s = Math.sin(a), p = 2 / e; return [x, (t + b) / 2 + ((t - b) / 2) * Math.sign(s) * Math.abs(s) ** p, w * Math.sign(c) * Math.abs(c) ** p]; })));

// A curved panel, such as the plastic over a radiator: slices along its length, each [x, top, bottom, then how far out it is at the top, half way down and at the bottom]. s: which side
export const shell = (rows, s = 1, t = 0.014, n = fewer(10, 6)) => {
  const a = new THREE.CatmullRomCurve3(rows.map(([x, y1, y0]) => new THREE.Vector3(x, y1, y0))), b = new THREE.CatmullRomCurve3(rows.map((r) => new THREE.Vector3(r[3], r[4], r[5]))), m = 5;
  return loft(range(n + 1, (i) => { const p = a.getPoint(i / n), q = b.getPoint(i / n), at = (k, o) => [p.x, p.y + (p.z - p.y) * k, s * (q.x * (1 - k) * (1 - 2 * k) + 4 * q.y * k * (1 - k) + q.z * k * (2 * k - 1) - o)]; return [...range(m, (j) => at(j / (m - 1), 0)), ...range(m, (j) => at(1 - j / (m - 1), t))]; }));
};
// A beam of square section through [x, y, z] points: h deep and w wide, each a number or [at the start, at the end]
export const beam = (pts, h, w, n = fewer(8, 4)) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), at = (v, k) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * k : v);
  return loft(range(n + 1, (i) => { const k = i / n, p = c.getPoint(k), d = c.getTangent(k), l = Math.hypot(d.x, d.y) || 1, a = at(h, k) / 2, b = at(w, k) / 2; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [p.x - (d.y / l) * a * u, p.y + (d.x / l) * a * u, p.z + b * v]); }));
};
// The middle of a wheel. It belongs to the bike and not to the wheel (see wheels.js), so that it can be any colour: a spool with a flange each side for the spokes, on its axle
export const hub = (K, w, look, move) => { const s = w.r * 2, z = 0.105 * w.w; return K.add([cyl(0.052 * s, z * 2, w.x, w.r, 0, 'z', 12), both((o) => cyl(0.094 * s, 0.016, w.x, w.r, o * z, 'z', 16))], { ...look, move }).iron(cyl(0.022, 0.33, w.x, w.r, 0, 'z', 8), { move }).chrome(both((o) => cyl(0.036, 0.022, w.x, w.r, o * 0.166, 'z', 6)), { move }); };

// The rider. B: where the joints are. hip, mid, sh (shoulders) and head are [x, y] down the middle; elbow, hand, knee, foot and toe are
// [x, y, z] for the right-hand side. face: which way the helmet looks. hang: how far the body moves into a bend (less than none: out of it).
// shin: which way the shins point, from the foot up. sit, out: the joints that move when the rider sits down for a bend, and when a foot comes off its rest (see POSES).
// posed: true while it is being built again, to see where every part goes in a pose.
// L: what the rider wears. peak: the colour of the helmet's peak. weave, shell: [roughness, metal] of the jersey and of the helmet. gleam: how much metal is in the hard parts. wear: true where the jersey and the helmet are painted with the bike (see `outfit`)
export function rider(K, B, L, posed = false) {
  const first = K.list.length, [ux, uy] = B.shin || [0, 1], up = (F, d, back = 0) => [F[0] + ux * d - uy * back, F[1] + uy * d + ux * back, F[2]], lean = Math.atan2(-ux, uy);
  const { hip, mid, sh, head, face: [fx, fy] } = B, top = head[1] - B.seat, loose = MOVE.sway((v) => B.hang * clamp((v.y - B.seat) / top, 0, 1) ** 1.4 * clamp((B.bar - v.x) / 0.3, 0, 1), 1.7);
  const add = (g, c, o) => K.add(g, { c, rough: 0.5, crease: SOFT, move: loose, ...o }), wear = (g) => K.add(g, { paint: 1, crease: SOFT, move: loose }), cloth = { rough: L.weave?.[0] ?? 0.82, metal: L.weave?.[1] ?? 0 }, hard = (rough) => ({ rough: L.gleam ? 0.3 : rough, metal: L.gleam || 0 }), P3 = ([x, y]) => [x, y, 0], along = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  // Body: a jersey from the waist to the shoulders over the seat of the trousers, and the neck
  const body = sweep([along(hip, mid, 0.3), mid, along(mid, sh, 0.94)].map(P3), (t) => 0.114 + 0.04 * Math.sin(Math.PI * Math.min(1, t * 1.15)), 10, 12).scale(1, 1, 1.42);
  if (L.wear) wear(body); else add(body, L.suit, cloth);
  add(ball(0.142, hip[0] + 0.01, hip[1], 0, 1.08, 0.9, 1.2, 12), L.leg || L.suit, cloth); add(both((s) => ball(0.1, sh[0] - 0.035, sh[1] - 0.045, s * 0.185, 1.15, 0.95, 1, 10)), L.arm || L.suit, cloth);
  add(tube(P3(along(mid, sh, 0.9)), [head[0] - fx * 0.06, head[1] - 0.11, 0], 0.076, 0.062, 8), L.neck ?? L.suit, cloth);
  for (const s of [1, -1]) {
    const S = [sh[0] - 0.03, sh[1] - 0.05, s * 0.2], E = [B.elbow[0], B.elbow[1], s * B.elbow[2]], H = [B.hand[0], B.hand[1], s * B.hand[2]], Q = [hip[0] + 0.03, hip[1] - 0.03, s * 0.125], N = [B.knee[0], B.knee[1], s * B.knee[2]], F = [B.foot[0], B.foot[1], s * B.foot[2]], T = [B.toe[0], B.toe[1], s * B.toe[2]];
    // An arm: the sleeve to the wrist, a cuff, and a gloved fist round the grip
    const W = along(H, E, 0.22); add(sweep([S, E, W], (t) => 0.083 - 0.031 * t, 9, 8), L.arm || L.suit, cloth); add(tube(W, along(H, E, 0.06), 0.05, 0.047, 8), L.glove, { rough: 0.7 }); add(box(0.086, 0.074, 0.1, 0.03, H[0] - 0.004, H[1] + 0.008, H[2]), L.glove, { rough: 0.7 });
    // A leg: trousers down into the boot, piping down the thigh, and a guard over the knee
    const cuff = up(F, 0.34, 0.012), bend = [N[0] - (Q[0] + cuff[0]) / 2, N[1] - (Q[1] + cuff[1]) / 2], bl = Math.hypot(bend[0], bend[1]) || 1;
    add(sweep([Q, N, cuff], (t) => 0.124 - 0.05 * t, 10, 9), L.leg || L.suit, cloth);
    if (L.pad && !LITE) add(sweep([[Q[0], Q[1], Q[2] + s * 0.112], along([Q[0], Q[1], Q[2] + s * 0.094], [N[0], N[1], N[2] + s * 0.094], 0.5), [N[0], N[1], N[2] + s * 0.07]], 0.019, 6, 5), L.pad, cloth);
    add(ball(0.08, 0, 0, 0, 0.86, 1.18, 0.98, 9).rotateZ(Math.atan2(cuff[1] - Q[1], cuff[0] - Q[0]) + Math.PI / 2).translate(N[0] + (bend[0] / bl) * 0.03, N[1] + (bend[1] / bl) * 0.03, N[2]), L.pad || L.leg || L.suit, hard(0.5));
    // A boot: tall, with a plate up the shin, three buckles down the outside, a toe cap and a thick sole
    const fd = [T[0] - F[0], T[1] - F[1]], fl = Math.hypot(fd[0], fd[1]) || 1, f = [fd[0] / fl, fd[1] / fl], heel = [F[0] - f[0] * 0.075, F[1] - f[1] * 0.075], turn = Math.atan2(f[1], f[0]);
    add([sweep([up(F, 0.37, 0.012), up(F, 0.17, 0.015), up(F, 0.02, 0.02)], (t) => 0.09 - 0.012 * t, 6, 9), sweep([[...heel, F[2]], [F[0] + fd[0] * 0.5, F[1] + fd[1] * 0.5 - 0.004, F[2]], T], (t) => 0.078 - 0.018 * t, 6, 8)], L.boot, { rough: 0.5 });
    add([box(0.05, 0.21, 0.1, 0.02, ...up(F, 0.23, -0.062).slice(0, 2), F[2], lean), ball(0.062, T[0] + f[0] * 0.012, T[1] + f[1] * 0.012, T[2], 1.1, 0.8, 1.05, 8)], L.shin ?? 0x16171a, hard(0.45));
    add(box(fl + 0.15, 0.034, 0.14, 0.012, (heel[0] + T[0]) / 2 + f[0] * 0.02 + f[1] * 0.07, (heel[1] + T[1]) / 2 + f[1] * 0.02 - f[0] * 0.07, F[2], turn), 0x08080a, { rough: 0.9 });
    if (!LITE) add(range(3, (k) => box(0.06, 0.024, 0.02, 0.006, ...up(F, 0.1 + k * 0.09, 0.0).slice(0, 2), F[2] + s * (0.086 - k * 0.002), lean)), 0xc8ccd2, { rough: 0.35, metal: 0.8, crease: 0.6 });
  }
  // The helmet, built looking along +X and then turned to face the way the rider looks
  const [hx, hy] = head, tilt = Math.atan2(fy, fx), put = (g) => g.rotateZ(tilt).translate(hx, hy, 0);
  { // off-road: a chin bar that reaches forward, goggles on a strap, and a long peak
    const dome = put(ball(0.172, -0.012, 0.012, 0, 1.14, 1.02, 0.97, 18)), chin = put(hull([[0.0, -0.015, -0.158, 0.156], [0.11, -0.04, -0.162, 0.136], [0.2, -0.07, -0.16, 0.092], [0.248, -0.09, -0.152, 0.046]], 2.8, fewer(12, 8)));
    if (L.wear) wear(L.chin ? dome : [dome, chin]); else add(L.chin ? dome : [dome, chin], L.helmet, { rough: 0.2 }); if (L.chin) add(chin, L.chin, { rough: 0.2 });
    add(put(ring(0.17, 0.012, 0, 0, 0, 'y', 20, 4).scale(1.14, 2.3, 0.985).translate(-0.012, 0.036, 0)), L.strap ?? 0x15161a, { rough: 0.7 });
    add(put(ball(0.128, 0.078, 0.03, 0, 0.92, 0.6, 1.2, 12)), 0x101114, { rough: 0.6 }); add(put(ball(0.122, 0.094, 0.032, 0, 0.9, 0.5, 1.14, 12)), L.visor ?? 0x08090c, { rough: 0.08, metal: 0.6 });
    add(put(hull([[0.02, 0.156, 0.128, 0.15], [0.17, 0.184, 0.164, 0.136], [0.315, 0.192, 0.178, 0.086]], 4, fewer(10, 8))), L.peak, hard(0.3)); add(put(box(0.03, 0.05, 0.075, 0.01, 0.226, -0.12, 0)), 0x050506, { rough: 0.8 });
  }
  if (!posed) ride(K, first, jointsOf(B), POSES.map((P) => { const Q = new K.constructor(); rider(Q, { ...B, ...P(B) }, L, true); return Q.list; }));
}

// The jersey and the helmet of a rider with `wear` are painted along with the bike's plastics: the number across the back, to be read from above, under a band at the shoulders,
// and the helmet in two colours with a stripe over the top. no: the number. All of it is drawn where none of the bike's own paint is
export function outfit(A, B, L, no) {
  const { hip, sh, head: [hx, hy], face: [fx, fy] } = B, CLOTH = [L.weave?.[0] ?? 0.85, L.weave?.[1] ?? 0, 0], GLOSS = [L.shell?.[0] ?? 0.3, L.shell?.[1] ?? 0, 0], ink = L.ink ?? 0xf2efe6, band = L.band ?? ink, two = no.length > 1, size = two ? 0.2 : 0.25;
  const x0 = hip[0] - 0.3, x1 = sh[0] + 0.02, cx = hip[0] + (sh[0] - hip[0]) * 0.52, at = (a, b) => [hx + fx * a - fy * b, hy + fy * a + fx * b];
  A.top((g) => g.rect(x0, -0.34, x1, 0.34, L.suit, CLOTH).rect(sh[0] - 0.17, -0.34, sh[0] - 0.12, 0.34, band, CLOTH).text(no, cx, 0, size, ink, { rot: Math.PI / 2, wide: 1.05 }).disc(hx, 0, 0.215, L.helmet, GLOSS).line([[hx - 0.22, 0], [hx + 0.2, 0]], 0.08, L.stripe ?? L.helmet, GLOSS));
  A.rear((g) => g.rect(-0.2, hy - 0.2, 0.2, hy + 0.22, L.helmet, GLOSS).rect(-0.03, hy - 0.2, 0.03, hy + 0.22, L.stripe ?? L.helmet, GLOSS).rect(-0.34, hip[1] - 0.14, 0.34, sh[1] + 0.06, L.suit, CLOTH));
  A.front((g) => g.rect(-0.22, hy - 0.2, 0.22, hy + 0.22, L.helmet, GLOSS).rect(-0.03, hy - 0.05, 0.03, hy + 0.22, L.stripe ?? L.helmet, GLOSS));
  A.side((g) => g.rect(x0, hip[1] - 0.12, sh[0] + 0.12, sh[1] + 0.14, L.suit, CLOTH).disc(hx, hy, 0.215, L.helmet, GLOSS).poly([at(0, -0.02), at(0.27, -0.07), at(0.27, -0.18), at(0, -0.18)], L.helmet, GLOSS)
    .poly([at(-0.24, 0.05), at(-0.03, -0.01), at(0.06, -0.19), at(-0.24, -0.22)], L.stripe ?? L.helmet, GLOSS).line([at(-0.24, 0.1), at(0.0, 0.035), at(0.1, -0.19)], 0.016, L.peak ?? L.helmet, GLOSS));
}

// How the rider is held, as other places for some of the joints. The first two are tricks (see poseOf in tricks.js). The others car.js blends in by itself:
// sat forward on the seat for a bend, a landing or the start line, and then with the feet off their rests, of which only the one on the inside of the bend is used.
const POSES = [
  // Superman: flat out behind the bike, holding on by the bars alone
  ({ seat: y }) => ({ hip: [-0.95, y + 0.46], mid: [-0.62, y + 0.52], sh: [-0.2, y + 0.5], head: [0.02, y + 0.62], face: [0.98, 0.05], elbow: [0.14, y + 0.4, 0.34], knee: [-1.4, y + 0.5, 0.17], foot: [-1.84, y + 0.52, 0.19], toe: [-2, y + 0.46, 0.2], shin: [1, 0] }),
  // No hands: sat up, arms out wide
  ({ hip: [x, y] }) => ({ mid: [x + 0.08, y + 0.24], sh: [x + 0.16, y + 0.5], head: [x + 0.26, y + 0.7], face: [1, 0.05], elbow: [x + 0.12, y + 0.52, 0.56], hand: [x + 0.04, y + 0.62, 0.98] }),
  (B) => B.sit || {}, (B) => ({ ...B.sit, ...B.out }),
];
// And the big tricks. He moves so far in these that he is bent at the joints (see bones.js)
export const BIG_TRICKS = [
  // Tailwhip: flying above the bars with his knees up and his feet out behind, so the bike can go round below
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.62, y + 0.74], sh: [0.02, y + 0.78], head: [0.22, y + 0.9], elbow: [0.22, y + 0.46, 0.46], knee: [-0.56, y + 0.42, 0.26], foot: [-1.02, y + 0.62, 0.22] }),
  // Volt: stretched out behind, reaching for the seat
  ({ seat: y, ...B }) => ({ ...B, hip: [-1.72, y + 0.34], sh: [-1.06, y + 0.38], head: [-0.88, y + 0.52], elbow: [-0.82, y + 0.26, 0.27], hand: [-0.52, y + 0.1, 0.15], knee: [-2.08, y + 0.42, 0.24], foot: [-2.5, y + 0.5, 0.34] }),
  // Heel clicker: hanging back off the bars with his legs up over them, heels together in front
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.36, y + 0.3], sh: [-0.24, y + 0.8], head: [-0.06, y + 0.96], elbow: [0.06, y + 0.5, 0.5], knee: [0.1, y + 0.6, 0.44], foot: [0.6, y + 0.72, 0.09] }),
  // Rider flip: rolled up small, holding his shins
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.34, y + 0.34], sh: [-0.02, y + 0.72], head: [0.16, y + 0.74], elbow: [0.16, y + 0.46, 0.34], hand: [0.14, y + 0.2, 0.22], knee: [0.12, y + 0.44, 0.16], foot: [-0.18, y + 0.02, 0.14] }),
  // Lazy boy: flat on his back, hands behind his head, feet up on the bars
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.42, y + 0.2], sh: [-0.94, y + 0.24], head: [-1.13, y + 0.36], elbow: [-1.02, y + 0.3, 0.52], hand: [-1.24, y + 0.3, 0.16], knee: [0.0, y + 0.52, 0.17], foot: [0.44, y + 0.36, 0.13] }),
  // Bike flip: hanging in the air like a star, arms up
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.3, y + 0.42], sh: [-0.16, y + 0.92], head: [-0.06, y + 1.12], elbow: [-0.14, y + 1.08, 0.5], hand: [-0.12, y + 1.3, 0.78], knee: [-0.14, y + 0.08, 0.38], foot: [-0.32, y - 0.28, 0.58] }),
];
export const HOLDS = [true, false, true, false, false, false]; // in which of them his hands stay on the bars
// Marks what fn adds as part of the front end: it turns with the bars, so it stays with the rider when the rest of the bike goes round
export function front(K, fn) { const n = K.list.length; fn(); for (const g of K.list.slice(n)) { const t = new Int8Array(g.attributes.position.count * 4); for (let i = 3; i < t.length; i += 4) t[i] = 64; g.setAttribute('aTurn0', new THREE.BufferAttribute(t, 4, true)); } return K; }
// Tells every point of the rider how far each pose moves it, and turns the way it faces. car.js blends between them on the graphics card.
// The last is kept as what it adds to the one before, so that either leg can be moved without the other.
// The last number of aTurn0 says what a point belongs to: 0 the bike, a half its front end, 1 the rider, and that of aTurn1 which of his bones it follows
function ride(K, first, rest, poses) {
  for (let k = first; k < K.list.length; k++) poses.forEach((list, p) => {
    const g = K.list[k], q = list[k - first], from = p === 3 ? poses[2][k - first] : g, n = g.attributes.position.count, by = new Float32Array(n * 3), turn = new Int8Array(n * 4); if (q.attributes.position.count !== n) return; // never: it is the same parts again
    for (let i = 0; i < n * 3; i++) by[i] = q.attributes.position.array[i] - from.attributes.position.array[i];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) turn[i * 4 + a] = Math.round((q.attributes.normal.array[i * 3 + a] - from.attributes.normal.array[i * 3 + a]) * 63);
    if (p < 2) for (let i = 0, P = g.attributes.position; i < n; i++) turn[i * 4 + 3] = p ? boneAt(rest, P.getX(i), P.getY(i), P.getZ(i)) : 127;
    g.setAttribute(`aRide${p}`, new THREE.BufferAttribute(by, 3)); g.setAttribute(`aTurn${p}`, new THREE.BufferAttribute(turn, 4, true));
  });
}

// Tubes of the frame, mirrored: each is [from, to] as [x, y, z]
export const frame = (K, pairs, r = 0.022, look = BLACK, move = null) => K.add(both((s) => pairs.map(([a, b]) => tube([a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], r, r, 6))), { ...look, move });
// Front forks: a leg each side, from the axle up to the top yoke. What is fixed to the wheel slides in and out of what is fixed to the bike (see MOVE.front).
// They are upside-down: the fat tubes on top, and thin chrome ones at the axle.      z: how far apart      low, high: the look of each half      split: how far up they meet
//   guard: the colour of a plastic guard in front of each lower leg      brake: the look of a brake caliper, on the left
// Gives back what places things along them: at(how far up, how far in front) and their tilt
export function forks(K, S, { z = 0.125, low = CHROME, high = ALLOY, r = 0.034, split = 0.42, guard = null, brake = null, yoke = BLACK } = {}) {
  const ax = S.wheels[0].x, ay = S.wheels[0].r, [ux, uy] = S.axis, L = Math.hypot(S.head[0] - ax, S.head[1] - ay), at = (k, o = 0) => [ax + ux * L * k + uy * o, ay + uy * L * k - ux * o], tilt = Math.atan2(-ux, uy), go = MOVE.front(ux, uy);
  const leg = (a, b, ra, rb = ra) => both((s) => tube([...at(a), s * z], [...at(b), s * z], ra, rb, 10));
  K.add(leg(0.05, split + 0.2, r * 0.74), { ...low, move: go }).add([leg(split, 1.04, r * 1.12), leg(split - 0.014, split + 0.02, r * 1.26)], high).add(both((s) => box(0.07, 0.14, 0.062, 0.02, ...at(0.035), s * z, tilt)), { ...yoke, move: go });
  if (guard !== null) K.tint(both((s) => new THREE.CylinderGeometry(r * 1.55, r * 1.4, L * (split - 0.03), fewer(10, 6), 1, true, 0, Math.PI).rotateZ(tilt).translate(...at(split / 2 + 0.03, 0.012), s * z)), guard, { rough: 0.45, crease: SOFT, move: go });
  if (brake) K.add(box(0.062, 0.12, 0.046, 0.015, ...at(0.14, -0.062), -(z - 0.046), tilt), { ...brake, move: go }).dark(sweep([[...at(0.2, -0.075), -(z - 0.03)], [...at(0.45, -0.07), -(z + 0.012)], [...at(0.73, -0.045), -(z - 0.02)]], 0.008, 8, 5), { rough: 0.6, move: MOVE.stretch(go, at(0.2), at(0.73)) });
  K.add([box(0.1, 0.04, z * 2 + 0.1, 0.014, ...at(1), 0, tilt), box(0.1, 0.046, z * 2 + 0.1, 0.014, ...at(0.74), 0, tilt), tube([...at(0.7), 0], [...at(1.03), 0], 0.034, 0.034, 8)], yoke);
  return { at, tilt, L, go };
}
