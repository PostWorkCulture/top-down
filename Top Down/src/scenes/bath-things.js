// Things round the bath: ducks, soap, slippers, and whatever was left on the side. Models face +x unless it says otherwise.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, pill, lathe, curvy, tube, grid, slab, TAU, HALF } from '../shapes.js';
import { people, face } from '../stage-kit.js';
import { GLOW } from '../light.js';

export const CHROME = { c: 0xdfe6ea, m: 0.96, r: 0.12 }, WHITE = { c: 0xf6f3ee, r: 0.12 }, PINK = 0xff7ea8, TEAL = 0x18a7a4, WOOD = { c: 0xc88f55, r: 0.45, g: 'wood' };
const jit = (k) => ((Math.sin(k * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;
export const RUBBER = { yellow: 0xffc928, orange: 0xff7a1a };

// A rubber duck, s across. Sits on its waterline at y = 0
export function duck(s = 4.2, body = RUBBER.yellow) {
  const B = { c: body, r: 0.28 }, k = s / 4.2; return [S(ball(1, 40, 28).scale(4.3 * k, 2.8 * k, 3.3 * k), B, 0, 1.2 * k, 0), S(ball(1, 24, 16).scale(1.9 * k, 1.2 * k, 1.5 * k), B, -3.7 * k, 2.7 * k, 0, 0, 0, -0.7), S(ball(2.15 * k, 32, 22), B, 2.3 * k, 5 * k, 0),
    ...[-1, 1].flatMap((d) => [S(ball(1, 20, 14).scale(2.1 * k, 1.15 * k, 0.6 * k), { c: body, r: 0.3 }, -0.7 * k, 2 * k, d * 2.95 * k, 0, d * 0.16, 0.2), S(ball(0.42 * k, 14, 10), { c: 0xffffff, r: 0.1 }, 3.75 * k, 5.6 * k, d * 1.05 * k), S(ball(0.26 * k, 12, 9), { c: 0x14141a, r: 0.05 }, 4.05 * k, 5.65 * k, d * 1.12 * k)]),
    S(ball(1, 20, 12).scale(1.25 * k, 0.3 * k, 1.05 * k), { c: RUBBER.orange, r: 0.3 }, 4.6 * k, 4.85 * k, 0, 0, 0, 0.16), S(ball(1, 20, 12).scale(1 * k, 0.26 * k, 0.85 * k), { c: 0xe85f10, r: 0.3 }, 4.4 * k, 4.5 * k, 0, 0, 0, -0.1)];
}
export const crowd = () => people({
  shirt: [[ball(0.62, 20, 14).scale(1, 0.85, 1.2), 0, 0.6, 0], [ball(0.44, 18, 12), 0, 1.42, 0.24], [ball(0.24, 10, 8).scale(0.8, 0.8, 1.2), 0, 0.95, -0.72], ...[-1, 1].map((s) => [ball(0.32, 10, 8).scale(0.5, 0.5, 1).rotateZ(-s * 0.5), s * 0.66, 0.9, 0, 1])],
  skin: [[ball(0.24, 12, 8).scale(1, 0.35, 1.1), 0, 1.36, 0.68]], dark: face(1.58, 0.6, 0.8).slice(0, 2),
});
export const crowdColors = { shirt: [0xffc928, 0xffd95a, 0xff7ea8, 0x5cc4ee, 0xffffff, 0x9fe07a], skin: [0xff7a1a], dark: [0x16161a] };
export function frog() {
  const G = { c: 0x3fb54a, r: 0.25 }, D = { c: 0x2a8a36, r: 0.3 }; return join(S(ball(0.72, 20, 14).scale(1, 0.8, 1.15), G, 0, 0.7, 0), S(ball(0.55, 18, 12).scale(1.1, 0.7, 0.9), { c: 0xe9f4b8, r: 0.3 }, 0, 0.52, 0.24), ...[-1, 1].flatMap((s) => [S(ball(0.24, 12, 9), G, s * 0.36, 1.32, 0.5), S(ball(0.18, 12, 9), { c: 0xffffff, r: 0.1 }, s * 0.38, 1.38, 0.62), S(ball(0.09, 9, 7), { c: 0x101014, r: 0.1 }, s * 0.38, 1.4, 0.78), S(pill(0.17, 0.5, 8), D, s * 0.72, 0.34, -0.42, 0.9, s * 0.3, 0), S(ball(0.2, 9, 7).scale(1.1, 0.4, 1.6), D, s * 0.76, 0.1, 0.1)]), S(rod(0.05, 0.4, 0.05, 6), CHROME, 0, 1.05, -0.9, 0.9), S(rbox(0.5, 0.26, 0.06, 0.03, 2), CHROME, 0, 1.2, -1.05));
}

const bar = (w, h, d, c, x, y, z, t = 0) => [S(rbox(w, h, d, Math.min(h, d) * 0.42, 5), { c, r: 0.22, g: 'glaze' }, x, y, z, 0, t)];
const fluff = (r, k) => { const g = new THREE.IcosahedronGeometry(r, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = 1 + 0.13 * Math.sin(P.getX(i) * 5 / r + k) * Math.sin(P.getZ(i) * 4 / r + k * 2) + 0.08 * Math.sin(P.getY(i) * 7 / r); P.setXYZ(i, P.getX(i) * q, P.getY(i) * q, P.getZ(i) * q); } g.computeVertexNormals(); return g; };
export const puff = () => join(...[[0, 0.9, 0, 1.25], [1, 0.7, 0.5, 0.95], [-0.95, 0.7, 0.35, 0.9], [0.15, 0.7, -0.95, 0.9], [-0.35, 1.7, 0.1, 0.8]].map(([x, y, z, r], k) => S(fluff(r, k), { c: k % 2 ? 0xfff0f6 : 0xffffff, r: 0.5, e: GLOW.inner }, x, y, z)));
export const props = {
  soaps: () => join(bar(2.7, 0.9, 1.7, 0xff8fb4, 0, 0.46, -0.9, 0.1), bar(2.7, 0.9, 1.7, 0x8fdcc8, 0.1, 0.46, 0.95, -0.1), bar(2.7, 0.9, 1.7, 0xfff0c8, 0, 1.36, 0, 0.35), bar(2.5, 0.85, 1.6, 0xb79af0, 0, 2.2, 0, -0.2)),
  suds: puff,
  pearls: () => join(range(9, (k) => S(ball(0.62, 18, 12), { c: [0xff7ea8, 0x5cc4ee, 0xffd25a, 0x9fe07a][k % 4], r: 0.08, e: GLOW.inner }, Math.cos(k * 2.4) * (k < 6 ? 0.95 : 0.4), k < 6 ? 0.6 : 1.45, Math.sin(k * 2.4) * (k < 6 ? 0.95 : 0.4)))),
};
export const breaks = { soaps: [14, [0xff8fb4, 0x8fdcc8, 0xfff0c8, 0xb79af0], [1.3, 0.5, 0.8]], suds: [16, [0xffffff, 0xfff0f6, 0xffd6e6], [1.2, 1.2, 1.2], 'blob'], pearls: [10, [0xff7ea8, 0x5cc4ee, 0xffd25a, 0x9fe07a], [1, 1, 1], 'bead'] };
export const bits = { blob: () => S(fluff(0.6, 1), { c: 0xffffff, r: 0.5, e: GLOW.inner }), bead: () => S(ball(0.6, 12, 9), { c: 0xffffff, r: 0.1 }) };

/* ---------- In the way ---------- */
const bunnySlipper = (Q) => {
  const F = { c: PINK, r: 1, g: 'fur' }, W = { c: 0xfff4f0, r: 1, g: 'fur' }, L = Q.w / 2, out = [S(rbox(Q.w - 2, 3, Q.d - 1, 1.4, 4), { c: 0xf4ead8, r: 0.9 }, 0, 1.5, 0), S(ball(1, 40, 26).scale(L * 0.6, 10.5, Q.d * 0.58), F, L * 0.36, 3, 0), S(tube(range(17, (k) => { const a = HALF + (k / 16) * Math.PI; return [Math.cos(a) * L * 0.8 - 1, 4.2, Math.sin(a) * Q.d * 0.44]; }), 2.6, 40, 12), F), S(ball(1, 30, 16).scale(L * 0.62, 1.6, Q.d * 0.36), { c: 0xffd9e4, r: 1, g: 'fur' }, -L * 0.38, 2.8, 0)];
  for (const s of [-1, 1]) out.push(S(pill(2.1, 9, 12).scale(1, 1, 0.6), F, L * 0.12, 12.6, s * 5, s * 0.5, 0, 0.9), S(pill(1.1, 7, 10).scale(1, 1, 0.5), { c: 0xffd9e4, r: 1 }, L * 0.12 + 0.7, 13.4, s * 5.1, s * 0.5, 0, 0.9), S(ball(1.3, 16, 12), { c: 0x1a1518, r: 0.08 }, L * 0.72, 9, s * 4.4), S(ball(0.42, 9, 7), { c: 0xffffff, r: 0.05, e: GLOW.indicator }, L * 0.72 + 0.9, 9.8, s * 4.1));
  out.push(S(ball(1.5, 16, 12).scale(0.8, 0.7, 1), { c: 0xe0446e, r: 0.3 }, L * 0.94, 6.6, 0), S(ball(3, 20, 14), W, -L * 0.98, 5, 0)); return out;
};
export const SOLIDS = {
  soap: (Q) => [S(rbox(Q.w, Q.h, Q.d, 3.4, 6), { c: 0xffa9c6, r: 0.16, g: 'glaze' }, 0, Q.h / 2, 0), S(rbox(Q.w * 0.66, 0.5, Q.d * 0.5, 0.25, 3), { c: 0xff8fb4, r: 0.2 }, 0, Q.h, 0), ...range(9, (k) => S(ball(0.8 + (k % 3) * 0.4, 14, 10), { c: 0xffffff, r: 0.05 }, jit(k) * Q.w, 0.6 + (k % 2), (k % 2 ? 1 : -1) * Q.d * 0.5))],
  submarine: (Q) => { const Y = { c: 0xffc21e, r: 0.25 }, R = { c: 0xe0302a, r: 0.3 }, L = Q.w / 2; return [S(pill(6.2, Q.w - 13, 24).rotateZ(HALF), Y, 0, 6, 0), S(rbox(10, 6, 6, 2, 4), Y, 2, 12.6, 0), S(rod(0.8, 5, 0.8, 12), R, 3.5, 17, 0), S(rod(0.8, 2.6, 0.8, 12).rotateZ(HALF), R, 4.7, 19.2, 0), S(ring(6.3, 0.5, 40, 8).rotateY(HALF), R, L * 0.42, 6, 0), S(ring(6.3, 0.5, 40, 8).rotateY(HALF), R, -L * 0.42, 6, 0), ...[-9, 0, 9].flatMap((x) => [-1, 1].flatMap((s) => [S(ring(1.7, 0.45, 24, 8), CHROME, x, 7.4, s * 6), S(rod(1.5, 0.4, 1.5, 20).rotateX(HALF), { c: 0x7fdcf0, r: 0.06 }, x, 7.4, s * 5.95)])), ...range(3, (k) => S(rbox(0.8, 6, 2.2, 0.3, 2), R, -L - 0.5, 6, 0, 0.7 + (k * TAU) / 3)), S(rbox(5, 0.8, 16, 0.4, 2), R, -L * 0.72, 6, 0)]; },
  slipper: bunnySlipper,
  brush: (Q) => [S(rbox(Q.w, 2.6, Q.d, 1.2, 4), { ...WOOD, c: 0xe0a868 }, 0, 5, 0), ...range(44, (k) => S(rod(0.5, 4.2, 0.42, 6), { c: 0xfff6e4, r: 0.9 }, -Q.w * 0.44 + (k % 11) * Q.w * 0.088, 2.1, -3 + Math.floor(k / 11) * 2))],
};

/* ---------- Left on the side, and on the floor ---------- */
const weave = () => lathe(range(33, (k) => [36 + Math.sin((k / 32) * 2.2) * 8, k * 1.94]), 88);
export const KINDS = {
  shampoo: () => [S(curvy([[0, 0], [7.4, 0], [8, 2], [8, 20], [6.8, 24], [3, 26]], 40, 40), { c: 0x7a4fe0, r: 0.14 }), S(rod(3.2, 5, 3.2, 28), WHITE, 0, 27.5, 0), S(rod(2.2, 1, 3.2, 28), WHITE, 0, 30.4, 0), S(new THREE.CylinderGeometry(8.1, 8.1, 11, 48, 1, true), { c: (x, y) => (Math.abs(y) > 4.6 ? 0xffd25a : 0xfff6ee), r: 0.5 }, 0, 11, 0)],
  candle: () => [S(lathe([[0, 0], [9, 0], [9.4, 1], [8, 1.6], [0, 1.2]], 40), { c: 0xe8c07a, m: 0.7, r: 0.3 }), S(curvy([[0, 1.4], [6.4, 1.4], [6.6, 3], [6.5, 13], [6, 14], [4, 13], [0, 12.6]], 30, 40), { c: 0xffeed8, r: 0.35, e: GLOW.inner }), S(rod(0.25, 2, 0.2, 6), { c: 0x2a201c, r: 0.9 }, 0, 13.6, 0), S(ball(1, 16, 14).scale(0.75, 1.7, 0.75), { c: 0xffb040, e: GLOW.flame }, 0, 16, 0)],
  dish: () => [S(lathe([[0, 0.4], [6, 0.4], [9, 2], [10, 3.8], [9.4, 4], [8, 2.6], [0, 1.6]], 44), { c: 0x8fdcc8, r: 0.1 }), ...bar(11, 4, 7, 0xffa9c6, 0, 4, 0, 0.3)],
  cup: () => [S(lathe([[0, 0], [6, 0], [6.6, 1], [7.4, 14], [7, 14], [6.2, 2], [0, 2]], 44), { c: 0x5cc4ee, r: 0.12 }), ...[[-2, 0, 0.18, PINK], [2.4, 1, -0.2, 0x3fb54a]].flatMap(([x, z, l, c]) => put([S(rod(0.7, 24, 0.6, 12), { c, r: 0.25 }, 0, 12, 0), S(rbox(1.6, 6, 1.4, 0.5, 3), { c, r: 0.25 }, 0, 25, 0), S(rbox(1.2, 5.2, 1.6, 0.2, 2), { c: 0xffffff, r: 0.9 }, 0, 25, 1.4)].map((g) => g.rotateZ(l)), x, 1, z)), S(pill(1.9, 9, 14).scale(1, 1, 0.55), { c: (x, y) => (Math.floor((y + x) / 2) % 2 ? 0xffffff : 0xe0302a), r: 0.3 }, 0, 15, 3, 0.2, 0, 0.1)],
  basket: () => [S(weave(), { c: (x, y, z) => ((Math.floor(y / 4) + Math.floor((Math.atan2(z, x) / TAU) * 44)) % 2 ? 0xd9a866 : 0xb98244), r: 0.85 }), S(ring(44, 2.6, 60, 10).rotateX(HALF), { c: 0xc48f50, r: 0.7, g: 'wood' }, 0, 62, 0), ...range(9, (k) => S(fluff(17 + (k % 3) * 3, k), { c: [0xf6f3ee, 0x5cc4ee, 0xff8fb4, 0xffd25a, 0x3a5a9a][k % 5], r: 0.95, g: 'fur' }, Math.cos(k * 2.4) * 22, 58 + (k % 3) * 4, Math.sin(k * 2.4) * 22))],
  plant: () => [S(lathe([[0, 0], [19, 0], [24, 28], [26, 30], [26, 34], [22, 34], [20, 30], [0, 30]], 44), { c: 0xf4ede0, r: 0.3 }), S(rod(21, 1, 21, 40), { c: 0x3a2418, r: 1, g: 'crumb' }, 0, 30.4, 0), ...range(22, (k) => { const a = k * 2.399, l = 30 + (k % 4) * 7, u = 0.5 + (k % 5) * 0.14; return S(grid(9, 5, (r, c) => { const t = r / 8, w = Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7 * 6.4 * (c / 2 - 1), out = 6 + l * t * u * 1.5, y = 32 + l * 1.25 * t * (1.3 - u) + 22 * t - 34 * t * t * u - Math.abs(c - 2) * 0.7; return [Math.cos(a) * out - Math.sin(a) * w, y, Math.sin(a) * out + Math.cos(a) * w]; }), { c: k % 3 ? 0x2f8f4a : 0x4aac58, r: 0.4, g: 'leaf' }); })],
  scales: (Q) => [S(rbox(Q.w, 7, Q.d, 6, 6), { c: 0xffffff, r: 0.18 }, 0, 4.5, 0), S(rbox(Q.w * 0.8, 1, Q.d * 0.56, 0.5, 3), { c: TEAL, r: 0.9 }, 0, 8, 12), S(rod(13, 1.2, 13, 44), CHROME, 0, 8.2, -24), S(rod(11.6, 1.4, 11.6, 44), { c: 0xfffdf4, r: 0.3 }, 0, 8.4, -24), ...range(24, (k) => S(rbox(k % 4 ? 0.4 : 0.8, 0.3, k % 4 ? 1.6 : 2.6, 0.1, 1), { c: 0x1a1a20, r: 0.6 }, Math.sin((k / 24) * TAU) * 9.6, 9.2, -24 + Math.cos((k / 24) * TAU) * 9.6, 0, (k / 24) * TAU)), S(rbox(0.7, 0.4, 9, 0.15, 1), { c: 0xe0302a, r: 0.4 }, 1.6, 9.4, -27, 0, -0.4)],
  boat: () => { const H = (k) => slab([[-22, 9], [22, 9], [30, 13], [18, 0], [-18, 0]], k, 1.4, 3); return [S(H(16), { c: 0xe0302a, r: 0.3 }), S(rbox(40, 1.4, 15, 0.5, 2), { c: 0xf6f3ee, r: 0.4 }, -1, 9.6, 0), S(rbox(18, 9, 11, 2, 4), { c: 0xf6f3ee, r: 0.3 }, -5, 14, 0), S(rod(3, 11, 3, 24), { c: (x, y) => (y > 2 ? 0x1f3f8f : 0xffc21e), r: 0.3 }, -7, 23, 0), ...[-10, -4, 2].flatMap((x) => [-1, 1].map((s) => S(ring(1.5, 0.4, 18, 7), CHROME, x, 14.6, s * 5.6)))]; },
  loorolls: () => [[-14, 0, 0], [14, 4, 0], [0, 0, 1]].flatMap(([x, z, u]) => put([S(lathe([[5, 0], [13.6, 0], [14, 1], [14, 21], [13.6, 22], [5, 22], [5, 0]], 48), { c: (a, b, c) => (Math.hypot(a, c) < 5.4 ? 0xb08a5a : 0xfcfaf4), r: 0.95, g: 'paper' })], x, u * 22, z, x)),
  stool: () => [S(lathe([[0, 34], [36, 34], [40, 36], [40, 40], [36, 42], [0, 42]], 54), WOOD), ...range(4, (k) => S(rod(3.4, 38, 2.6, 16), WOOD, Math.cos(k * HALF + 0.78) * 24, 17, Math.sin(k * HALF + 0.78) * 24, Math.sin(k * HALF + 0.78) * 0.16, 0, -Math.cos(k * HALF + 0.78) * 0.16)), S(rbox(52, 5, 40, 2.4, 4), { c: 0xff8fb4, r: 1, g: 'fur' }, 0, 44, 0, 0, 0.4), S(rbox(50, 5, 38, 2.4, 4), { c: 0xffd25a, r: 1, g: 'fur' }, 1, 49, 1, 0, 0.3)],
};

// Two taps, and a spout that reaches over the road
export function taps(DECK) {
  const out = []; for (const [x, c] of [[-46, 0xe0302a], [46, 0x2a6fe0]]) out.push(put([S(lathe([[0, 0], [10, 0], [10.4, 1.4], [6, 3], [4.6, 12], [5.6, 16], [0, 18]], 40), CHROME), ...range(4, (k) => S(pill(2.6, 9, 14).rotateZ(HALF), CHROME, Math.cos(k * HALF + 0.4) * 9, 17, Math.sin(k * HALF + 0.4) * 9, 0, -(k * HALF + 0.4))), S(rod(3, 1.2, 3, 26), { c, r: 0.2 }, 0, 20, 0)], x, DECK, -338));
  out.push(S(lathe([[0, 0], [13, 0], [13.4, 1.6], [9, 3.4], [8, 8], [0, 8]], 44), CHROME, 0, DECK, -338), S(tube([[0, 2, -338], [0, 24, -338], [0, 38, -322], [0, 41, -296], [0, 38, -262], [0, 28, -238], [0, 17, -230]], 6.4, 80, 26), CHROME), S(ring(6.6, 1, 34, 10).rotateX(HALF), CHROME, 0, 17, -229.6), S(rod(5.6, 0.4, 5.6, 24), { c: 0x15181a, r: 0.8 }, 0, 16.9, -229.6)); return out;
}
