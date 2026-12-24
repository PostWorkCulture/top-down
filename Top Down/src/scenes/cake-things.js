// Things at the birthday party. Models face +z unless it says otherwise.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, pill, lathe, curvy, tube, slab, grid, TAU, HALF } from '../shapes.js';
import { people, arms, face } from '../stage-kit.js';
import { GLOW } from '../light.js';

export const PINK = { c: 0xff8fb8, r: 0.38 }, CREAM = { c: 0xf2e6d0, r: 0.5 }, WHITE = { c: 0xe2ded8, r: 0.4 }, CHOC = { c: 0x4a2416, r: 0.34 }, SPONGE = { c: 0xe8b765, r: 0.95, g: 'crumb' }, JAM = { c: 0xc4142c, r: 0.16 }, WAFER = { c: 0xf0a9b8, r: 0.8, g: 'crumb' }, MINT = { c: 0x6fd6bc, r: 0.4 }, GOLD = { c: 0xf2b63a, m: 0.9, r: 0.26 }, SILVER = { c: 0xd4dae2, m: 0.92, r: 0.2 }, INKY = { c: 0x1b1620, r: 0.3 }, BLUE = { c: 0x4a9ae8, r: 0.4 }, LEMON = { c: 0xffd95a, r: 0.4 }, PAPERY = { c: 0xe8e4dc, r: 0.8, g: 'paper' };
export const HUES = [0xff5d8f, 0xffc93a, 0x3fc8b4, 0x5a9cff, 0xb07aff, 0xff8a4a];
export const glow = (c, e = GLOW.lamp) => ({ c, r: 0.5, e });
// Two colours twisted round anything standing up
export const barber = (a, b, k = 0.8, r = 0.3) => ({ c: (x, y, z) => (Math.sin(y * k + Math.atan2(z, x)) > 0 ? a : b), r });
export const starShape = (R, r, n = 5) => range(n * 2, (k) => { const a = (k / (n * 2)) * TAU + HALF, q = k % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });

// A piped kiss of cream: a ridged swirl that comes to a point
export function kiss(r, h, look, ridges = 7, rows = 7, twist = 0.9) {
  const cols = ridges * 2, P = [[1, 0], [1.08, 0.16], [0.95, 0.36], [0.74, 0.55], [0.46, 0.74], [0.2, 0.9], [0.02, 1]]; return S(grid(rows, cols, (q, c) => { const [a, y] = P[Math.round((q / (rows - 1)) * (P.length - 1))], t = (c / cols) * TAU + y * twist * 2, w = r * a * (c % 2 ? 0.86 : 1.06); return [Math.cos(t) * w, y * h, Math.sin(t) * w]; }, { closed: true, flip: true }), look);
}
export const drops = (n, r, look) => range(n, (k) => S(ball(r, 7, 5), look, Math.cos(k * 2.4) * 0.7, 0, Math.sin(k * 2.4) * 0.7));

/* ---------- The guests: party-ring biscuits in paper hats ---------- */
export const crowd = () => people({
  body: [[ring(0.62, 0.34, 18, 8), 0, 1.5, 0], ...arms(1.45, 0.98)],
  icing: [[ring(0.62, 0.27, 18, 7).scale(1, 1, 0.5), 0, 1.5, 0.25]],
  dark: [...[-1, 1].map((s) => [rod(0.12, 0.75, 0.1, 7), s * 0.28, 0.36, 0]), ...[-1, 1].map((s) => [ball(0.17, 8, 6).scale(1, 0.7, 1.5), s * 0.28, 0.1, 0.1]), ...face(1.98, 0.5, 1.15).map(([g, x, y, z]) => [g, x, y, z])],
  hat: [[new THREE.ConeGeometry(0.4, 0.95, 12), 0, 2.84, 0], [ball(0.13, 8, 6), 0, 3.34, 0]],
});
export const crowdColors = { body: [0xd9a05c, 0xcf9450, 0xe0ac6a], icing: [0xff8fb8, 0xfff0dc, 0x9fe0d0, 0xffd76a, 0xc5a4ff, 0x8fc4ff], dark: [0x2a1a1c], hat: HUES };

// An ant carrying a crumb
export const ant = () => join(S(ball(0.46, 14, 10).scale(1, 0.85, 1.35), { c: 0x2a1418, r: 0.18 }, 0, 0.62, -0.72), S(ball(0.3, 12, 8).scale(1, 0.9, 1.2), { c: 0x2a1418, r: 0.18 }, 0, 0.6, 0), S(ball(0.36, 12, 9), { c: 0x2a1418, r: 0.18 }, 0, 0.7, 0.62), ...[-1, 1].flatMap((s) => [S(ball(0.09, 7, 5), WHITE, s * 0.17, 0.86, 0.88), ...[-0.32, 0, 0.32].map((z) => S(tube([[s * 0.2, 0.6, z], [s * 0.62, 0.86, z * 1.7], [s * 0.92, 0.04, z * 2.3]], 0.06, 7, 4), { c: 0x2a1418, r: 0.3 })), S(tube([[s * 0.12, 0.98, 0.78], [s * 0.3, 1.32, 1.05]], 0.04, 5, 4), { c: 0x2a1418, r: 0.3 })]), S(new THREE.IcosahedronGeometry(0.42, 0), SPONGE, 0, 1.3, 0.28));

/* ---------- To knock over ---------- */
export const cupcake = (s = 1, ice = PINK, wrap = 0x5ac8e0) => [S(new THREE.CylinderGeometry(1.05 * s, 0.76 * s, 1.15 * s, 18, 1), { c: (x, y, z) => (Math.sin(Math.atan2(z, x) * 9) > 0 ? wrap : 0xf0ece4), r: 0.7 }, 0, 0.58 * s, 0), ...[0, 1, 2].map((k) => S(new THREE.TorusGeometry((0.78 - k * 0.26) * s, 0.36 * s, 8, 18).rotateX(HALF), ice, 0, (1.24 + k * 0.42) * s, 0)), S(ball(0.3 * s, 12, 9), { c: 0xd8142c, r: 0.12 }, 0, 2.42 * s, 0), ...range(7, (k) => S(pill(0.06 * s, 0.2 * s, 4).rotateZ(k), { c: HUES[k % 6], r: 0.4 }, Math.cos(k * 0.9) * 0.86 * s, 1.52 * s, Math.sin(k * 0.9) * 0.86 * s))];
const allsort = (k, s = 1) => (k % 4 === 0 ? range(5, (q) => S(rbox(1.3 * s, 0.26 * s, 1.3 * s, 0.05, 1), { c: q % 2 ? 0x201820 : [0xff9ab8, 0xffd23a, 0xf0ece4][(k >> 2) % 3], r: 0.6, g: 'sugar' }, 0, (0.13 + q * 0.26) * s, 0)) : k % 4 === 1 ? [S(rod(0.7 * s, 1.1 * s, 0.7 * s, 16).rotateZ(HALF), { c: [0xff8fb8, 0x6ac4ff][(k >> 2) % 2], r: 0.8, g: 'sugar' }, 0, 0.7 * s, 0), S(rod(0.3 * s, 1.14 * s, 0.3 * s, 12).rotateZ(HALF), INKY, 0, 0.7 * s, 0)] : k % 4 === 2 ? [S(ball(0.74 * s, 14, 10), { c: 0xffc93a, r: 0.7, g: 'sugar' }, 0, 0.7 * s, 0)] : [S(rbox(1.2 * s, 1.1 * s, 1.2 * s, 0.25 * s, 2), { c: [0x7adfb0, 0xb79aff][(k >> 2) % 2], r: 0.8, g: 'sugar' }, 0, 0.56 * s, 0)]);
export const paperCup = (r, h, a = 0xff5d8f, b = 0xf0ece4) => [S(lathe([[r * 0.72, 0.1], [r, h], [r * 1.06, h + r * 0.06], [r * 0.95, h], [r * 0.68, 0.3], [0, 0.3]], 22), { c: (x, y, z) => (Math.sin(Math.atan2(z, x) * 6) > 0 ? a : b), r: 0.6 }), S(rod(r * 0.92, 0.12, r * 0.92, 20), { c: 0xff9a3a, r: 0.12 }, 0, h * 0.86, 0)];
export const props = {
  cupcakes: () => join(...put(cupcake(1, PINK, 0x5ac8e0), -0.95, 0, 0.2), ...put(cupcake(0.9, CREAM, 0xff8f5a), 1.05, 0, 0.45, 1), ...put(cupcake(0.95, MINT, 0xffd23a), 0.1, 0, -1.1, 2)),
  dolly: () => join(...range(8, (k) => put(allsort(k, 0.86), k === 7 ? 0 : Math.cos(k * 0.9) * (k % 2 ? 1.15 : 0.75), k > 5 ? 1 : 0, k === 7 ? 0.2 : Math.sin(k * 0.9) * 1.05, k * 1.3))),
  partycups: () => join(...[[-0.95, 0, 0.3], [0.95, 0, 0.3], [0, 0, -0.9], [0, 2.1, -0.1]].flatMap(([x, y, z], k) => put(paperCup(0.86, 2, [0xff5d8f, 0x3fc8b4, 0xffb52e, 0x5a9cff][k]), x, y, z, k))),
};
export const breaks = { cupcakes: [12, [0xff8fb8, 0xe8b765, 0xf2e6d0, 0x7ae0c4], [0.6, 0.4, 0.6]], dolly: [14, [0xff8fb8, 0x201820, 0xffc93a, 0x7adfb0, 0x6ac4ff], [0.55, 0.45, 0.55]], partycups: [10, [0xff5d8f, 0x3fc8b4, 0xffb52e, 0xf0ece4], [0.9, 0.08, 0.7]] };

/* ---------- Candles, hats, jelly ---------- */
const TWIST = [[0xff5d8f, 0xfff0e4], [0x3f9ef0, 0xfff0e4], [0xffb52e, 0xfff0e4], [0x35c4a4, 0xfff0e4], [0xa06ff0, 0xfff0e4]];
export const wax = (r, h, k = 0) => { const [a, b] = TWIST[k % 5]; return [S(new THREE.CylinderGeometry(r * 0.94, r, h, 22, 26), barber(a, b, 1.1, 0.32), 0, h / 2, 0), S(ball(r * 0.95, 20, 8).scale(1, 0.24, 1), { c: a, r: 0.25, e: GLOW.indicator }, 0, h, 0), ...range(5, (q) => S(pill(r * 0.17, r * (0.5 + ((q * 7 + k) % 4) * 0.4), 8), { c: a, r: 0.25, e: GLOW.inner }, Math.cos(q * 1.3 + k) * r * 0.93, h - r * (0.45 + ((q * 7 + k) % 4) * 0.2), Math.sin(q * 1.3 + k) * r * 0.93)), S(rod(r * 0.09, r * 0.8, r * 0.07, 6), INKY, 0, h + r * 0.45, 0)]; };
export const holder = (r) => [S(lathe([[0, 0], [r * 1.7, 0], [r * 1.75, 0.4], [r * 1.25, 1.1], [r * 1.12, 2.4], [0, 2.4]], 24), { c: 0xfff0e4, r: 0.4, g: 'sugar' }), ...range(8, (k) => put([kiss(r * 0.5, r * 0.62, k % 2 ? PINK : { c: 0xf6ecdc, r: 0.4 }, 5, 6)], Math.cos((k / 8) * TAU) * r * 1.65, 0, Math.sin((k / 8) * TAU) * r * 1.65)).flat()];
export const partyHat = (r, h, k = 0) => { const [a, b] = [[0xff5d8f, 0xffd95a], [0x3f8ef0, 0xffffff], [0x35c4a4, 0xff8f5a]][k % 3]; return [S(new THREE.CylinderGeometry(0.2, r, h, 34, 18), { c: (x, y, z) => { const t = Math.atan2(z, x) / TAU + y / h * 0.4; return ((t * 10) % 1 + 1) % 1 < 0.5 ? a : b; }, r: 0.35 }, 0, h / 2, 0), ...range(12, (q) => S(new THREE.IcosahedronGeometry(r * 0.17, 1), { c: b, r: 1, g: 'fur' }, Math.cos((q / 12) * TAU) * r, r * 0.12, Math.sin((q / 12) * TAU) * r)), S(new THREE.IcosahedronGeometry(r * 0.3, 2), { c: a, r: 1, g: 'fur' }, 0, h, 0)]; };
// A jelly turned out of a fluted mould, about 1 across the bottom and 1 high
export const jellyShape = () => { const P = [[1, 0], [1.02, 0.06], [0.97, 0.3], [0.9, 0.42], [0.8, 0.44], [0.76, 0.62], [0.66, 0.74], [0.54, 0.76], [0.5, 0.88], [0.38, 0.98], [0.2, 0.96], [0.001, 0.94]]; return grid(P.length * 2 - 1, 48, (q, c) => { const f = q / 2, a = P[Math.floor(f)], b = P[Math.min(P.length - 1, Math.ceil(f))], r = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, t = (c / 48) * TAU; return [Math.cos(t) * r * (1 + 0.045 * Math.cos(t * 12)), y, Math.sin(t) * r * (1 + 0.045 * Math.cos(t * 12))]; }, { closed: true, flip: true }); };
export const saucer = (r, look = WHITE) => S(lathe([[0, 0], [r * 0.7, 0], [r, r * 0.1], [r * 1.02, r * 0.13], [r * 0.7, r * 0.05], [0, r * 0.05]], 44), look);

export const SOLIDS = {
  candle: (Q) => [...holder(Q.r), ...wax(Q.r, Q.h, Q.k)],
  cup: (Q) => [...paperCup(Q.r, Q.h - 1, Q.k ? 0x3f8ef0 : 0xff5d8f), S(tube([[1, 2, 0], [2.2, Q.h + 1, 0.6], [3, Q.h + 5, 1], [5.6, Q.h + 6.6, 1.6]], 0.62, 22, 9), barber(0xff5d8f, 0xffffff, 1.6))],
  hat: (Q) => partyHat(Q.r, Q.h, Q.k),
};

/* ---------- Round the table ---------- */
const BALL = (r, look, x, y, z) => S(ball(r, 22, 15), look, x, y, z), SCOOP = [0xffb3c8, 0xf6ecd4, 0x7a4426, 0xa8e0c0];
export const KINDS = {
  jug: (Q) => { const r = Q.r, h = Q.h; return [S(curvy([[0, 0.2], [r * 0.8, 0.2], [r * 0.98, h * 0.2], [r * 0.95, h * 0.5], [r * 0.72, h * 0.78], [r * 0.8, h * 0.98], [r * 0.86, h]], 22, 40), { c: (x, y) => (y < h * 0.8 ? 0xff7a94 : 0xe8f2f4), r: 0.07, m: 0.05 }), S(rod(r * 0.7, 0.5, r * 0.7, 30), { c: 0xff93a6, r: 0.08 }, 0, h * 0.8, 0), S(tube([[r * 0.8, h * 0.84, 0], [r * 1.35, h * 0.8, 0], [r * 1.45, h * 0.5, 0], [r * 0.94, h * 0.3, 0]], 1.3, 30, 10), { c: 0xe8f2f4, r: 0.08 }), ...range(3, (k) => S(rod(3, 0.7, 3, 22), { c: (x, y, z) => (Math.hypot(x, z) > 2.5 ? 0xffd23a : Math.sin(Math.atan2(z, x) * 8) > 0.7 ? 0xfff6d0 : 0xffe46a), r: 0.3 }, Math.cos(k * 2.1) * r * 0.34, h * 0.82 + k * 0.4, Math.sin(k * 2.1) * r * 0.34, 0.5 + k * 0.4, k)), ...range(4, (k) => S(rbox(2.6, 2.6, 2.6, 0.5, 2), { c: 0xffd6de, r: 0.05 }, Math.cos(k * 1.7 + 0.6) * r * 0.4, h * 0.81, Math.sin(k * 1.7 + 0.6) * r * 0.4, k, k * 1.4))]; },
  plates: (Q) => [...range(6, (k) => put(saucer(Q.r * (1 - k * 0.004), { c: [0xffb3c8, 0xe6e0d4, 0x9fdccc][k % 3], r: 0.45 }), Math.sin(k * 2) * 0.5, k * 1.5, Math.cos(k * 3) * 0.5)).flat(), ...put(cupcake(3.4, PINK, 0x5ac8e0), -5, 8.4, 3), ...put(cupcake(3.2, { c: 0xffe08a, r: 0.4 }, 0xff8fb8), 6, 8.4, -1, 1), ...put(cupcake(3, MINT, 0xffb52e), -1, 8.4, -7, 2)],
  icecream: (Q) => { const r = Q.r; return [S(lathe([[0, 0], [r * 0.45, 0], [r * 0.5, 0.8], [r * 0.95, 9], [r, 9.6], [r * 0.9, 9.4], [r * 0.4, 1.4], [0, 1.2]], 40), { c: 0x9fdccc, r: 0.2 }), ...[[-0.36, 0.1, 0], [0.36, 0.16, 1], [0, -0.34, 2], [0.02, 0.4, 3]].map(([x, z, c], k) => BALL(r * 0.42, { c: SCOOP[c], r: 0.7, g: 'sugar' }, x * r, 10 + (k === 3 ? 1 : 0), z * r)), BALL(r * 0.1, { c: 0xd8142c, r: 0.1 }, 0.36 * r, 16.4, 0.16 * r), S(slab([[-3, 0], [3, 0], [0, 11]], 0.8, 0.2, 1), WAFER, -r * 0.3, 12, -r * 0.2, -0.3, 0.4, 0.2), ...range(16, (k) => S(pill(0.22, 0.9, 5).rotateZ(k * 1.3), { c: HUES[k % 6], r: 0.4 }, Math.cos(k * 2.4) * r * 0.42, 15.4 - (k % 4) * 0.7, Math.sin(k * 2.4) * r * 0.42)), S(rod(0.7, 22, 0.7, 10), SILVER, r * 0.7, 13, -r * 0.2, 0, 0, -0.6)]; },
  bottle: (Q) => { const r = Q.r, h = Q.h; return [S(curvy([[0, 0], [r * 0.9, 0.2], [r, 2], [r, h * 0.5], [r * 0.9, h * 0.62], [r * 0.38, h * 0.84], [r * 0.34, h * 0.94]], 24, 32), { c: 0xff8a2a, r: 0.06, m: 0.05 }), S(rod(r * 1.02, h * 0.24, r * 1.02, 32), { c: (x, y, z) => (Math.sin(Math.atan2(z, x) * 5 + y * 0.6) > 0 ? 0xffe05a : 0xe8283a), r: 0.4 }, 0, h * 0.3, 0), S(rod(r * 0.42, h * 0.07, r * 0.42, 22), { c: 0xe8283a, r: 0.35 }, 0, h * 0.95, 0)]; },
  partyhat: (Q) => partyHat(Q.r, Q.h, Q.x > 120 ? 1 : 2),
  card: (Q) => { const w = Q.w, h = Q.h; return [S(rbox(w, h, 0.6, 0.2, 1), { c: 0xffc8d8, r: 0.7, g: 'paper' }, 0, h / 2, 1, -0.12), S(rbox(w, h, 0.6, 0.2, 1), { c: 0xe8e4dc, r: 0.7, g: 'paper' }, 0, h / 2, -1.4, 0.12), ...range(3, (k) => [S(ball(3.4, 20, 14).scale(1, 1.2, 0.3), { c: HUES[k * 2], r: 0.15 }, (k - 1) * 9, h * 0.62 + (k % 2) * 3.4, 1.2 - h * 0.012), S(rod(0.12, h * 0.5, 0.12, 5), INKY, (k - 1) * 9, h * 0.3, 1.7)]).flat()]; },
  cups: (Q) => range(5, (k) => put(paperCup(Q.r * 0.8, 9, [0xff5d8f, 0x3fc8b4, 0xffb52e, 0x5a9cff, 0xb07aff][k]), Math.sin(k) * 0.4, k * 2.3, 0)).flat(),
  crisps: (Q) => { const r = Q.r; return [S(lathe([[0, 0], [r * 0.5, 0], [r * 0.94, 7], [r, 9], [r * 1.02, 9.4], [r * 0.9, 8], [r * 0.46, 1], [0, 1]], 44), { c: 0x4a9ae8, r: 0.35 }), ...range(70, (k) => { const a = k * 2.4, q = Math.sqrt(k / 70) * r * 0.86; return S(new THREE.SphereGeometry(3.2, 9, 5, 0, TAU, 0, 0.75).scale(1.3, 0.8, 1), { c: k % 3 ? 0xf4c24a : 0xe8a93a, r: 0.8, g: 'crumb' }, Math.cos(a) * q, 6 + (1 - q / r) * 7 + (k % 5) * 0.5, Math.sin(a) * q, k * 1.7, k, k * 0.9); })]; },
  bigjelly: (Q) => [saucer(Q.r, { c: 0xe6e0d4, r: 0.2 })],
  sandwiches: (Q) => [saucer(Q.r, { c: 0x9fdccc, r: 0.3 }), ...range(8, (k) => { const a = (k / 8) * TAU, tri = [[-5, -4], [5, -4], [0, 5]]; return put([S(slab(tri, 1.6, 0.3, 1).rotateX(-HALF), { c: 0xf0dcb4, r: 0.95, g: 'crumb' }, 0, 0.8, 0), S(slab(tri.map(([x, y]) => [x * 1.04, y * 1.04]), 0.7, 0.2, 1).rotateX(-HALF), k % 2 ? { c: 0xff9aa4, r: 0.6 } : { c: 0xffd23a, r: 0.6 }, 0, 2.1, 0), S(slab(tri, 1.6, 0.3, 1).rotateX(-HALF), { c: 0xf0dcb4, r: 0.95, g: 'crumb' }, 0, 3.4, 0)], Math.cos(a) * Q.r * 0.56, 2, Math.sin(a) * Q.r * 0.56, -a + HALF); }).flat(), S(rod(0.24, 10, 0.24, 7), { c: 0xe0b87a, r: 0.8 }, 0, 9, 0), S(slab([[0, 0], [7, 2], [0, 4]], 0.1, 0.05, 1), PINK, 0, 10, 0)],
};

/* ---------- What lifts the slices out ---------- */
// A silver cake slice in somebody's hand. The blade lies along +x, its middle at 0, and the handle goes out past `far`
export const server = (long, wide, far) => [S(slab([[-long / 2, 0], [long / 2, -wide / 2], [long / 2, wide / 2]], 0.7, 0.3, 2).rotateX(-HALF), SILVER), ...range(3, (k) => S(slab([[-3, -0.6], [3, -0.6], [3, 0.6], [-3, 0.6]], 0.74, 0.05, 1).rotateX(-HALF), INKY, long * 0.18 + 3, 0, (k - 1) * wide * 0.2)), S(tube([[long / 2 - 1, 0, 0], [long / 2 + 6, 1.5, 0], [long / 2 + 10, 7, 0], [far, 11, 0]], 1.6, 24, 12), SILVER), S(pill(2.6, 26, 16).rotateZ(HALF), { c: 0x3fc8b4, r: 0.35 }, far + 14, 11.5, 0, 0, 0, 0.06),
  ...range(4, (k) => S(new THREE.TorusGeometry(4.2, 2.1, 10, 18, Math.PI * 1.45).rotateY(HALF).rotateX(-0.5), { c: 0xf2b48e, r: 0.65 }, far + 7 + k * 4, 11.8, 0)), S(pill(2.2, 8, 12).rotateZ(HALF), { c: 0xf2b48e, r: 0.65 }, far + 6, 16.6, 2.4, 0, 0.3), S(ball(7.4, 24, 16).scale(1.5, 0.9, 1), { c: 0xf2b48e, r: 0.65 }, far + 20, 15, -1), S(new THREE.CylinderGeometry(7.4, 8.6, 34, 26, 8).rotateZ(-HALF), { c: (x) => (Math.floor((x + 200) / 5) % 2 ? 0xffd95a : 0xff6a5a), r: 0.9, g: 'fur' }, far + 44, 16.6, -1, 0, 0, 0.05), S(ring(7.8, 1.3, 26, 9).rotateY(HALF), { c: 0xfff0e4, r: 0.9, g: 'fur' }, far + 28, 15.8, -1)];
