// Things on the school desks: stationery, lunch, and the doodles who watch. Models face +x unless it says otherwise.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, pill, lathe, curvy, tube, slab, TAU, HALF } from '../shapes.js';
import { people } from '../stage-kit.js';

export const STEEL = { c: 0xc8ced4, m: 0.92, r: 0.25, g: 'steel' }, YEL = { c: 0xffc21e, r: 0.35 }, RED = { c: 0xe23a34, r: 0.35 }, BLUE = { c: 0x2f6fe0, r: 0.35 }, PINE = { c: 0xe0b27a, r: 0.6, g: 'wood' }, INK = 0x1c2a6a, WAX = [0xe5322c, 0x2f7fe0, 0xffc21e, 0x2fa85a, 0xff7ab0, 0x8a4fd8, 0xff8a2a];
export const hexRod = (r, l) => new THREE.CylinderGeometry(r, r, l, 6);
const star = (r, k = 0.45) => range(10, (i) => { const a = (i / 10) * TAU + HALF, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

/* ---------- Doodles: stick people drawn in felt pen ---------- */
const line = (r, l) => pill(r, l, 7);
export const crowd = () => people({
  shirt: [[line(0.12, 0.8), 0, 1.05, 0], ...[-1, 1].flatMap((s) => [[line(0.11, 0.62).rotateZ(s * 0.42), s * 0.18, 0.36, 0], [line(0.1, 0.62).rotateZ(-s * 0.9), s * 0.34, 1.45, 0, 1]]), [ring(0.48, 0.1, 22, 8), 0, 2.12, 0]],
  skin: [[rod(0.46, 0.06, 0.46, 22).rotateX(HALF), 0, 2.12, 0]],
  dark: [...[-1, 1].map((s) => [ball(0.075, 8, 6), s * 0.17, 2.22, 0.06]), [ring(0.2, 0.045, 12, 5, Math.PI).rotateZ(Math.PI), 0, 2.1, 0.06], ...[-0.3, 0, 0.3].map((x) => [line(0.045, 0.22).rotateZ(-x), x, 2.72, 0])],
});
export const crowdColors = { shirt: [0x2244cc, 0xe5322c, 0x16161c, 0x1f9a4a, 0x8a3fd0, 0xff7a1e], skin: [0xfffdf4], dark: [0x16161c] };
// A folded paper frog
export function frog() { const G = { c: 0x7ed36a, r: 0.95, g: 'paper' }, tri = (p, look = G) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return S(g, look); }, both = (p, l) => [tri(p, l), tri([...p.slice(0, 3), ...p.slice(6, 9), ...p.slice(3, 6)], l)]; return join(...both([0, 1.1, 1.2, -0.9, 0.35, -0.6, 0, 1.2, -0.5]), ...both([0, 1.1, 1.2, 0, 1.2, -0.5, 0.9, 0.35, -0.6]), ...both([0, 1.2, -0.5, -0.9, 0.35, -0.6, 0, 0.2, -1.4], { c: 0x5cb84a, r: 0.95 }), ...both([0, 1.2, -0.5, 0, 0.2, -1.4, 0.9, 0.35, -0.6], { c: 0x5cb84a, r: 0.95 }), ...[-1, 1].flatMap((s) => [...both([s * 0.4, 0.7, 0.6, s * 1.1, 0.02, 1, s * 0.6, 0.5, 0], { c: 0x9be486, r: 0.95 }), ...both([s * 0.5, 0.5, -0.6, s * 1.4, 0.02, -1.1, s * 0.4, 0.3, -1.1], { c: 0x9be486, r: 0.95 }), S(ball(0.16, 10, 8), { c: 0x16161c, r: 0.2 }, s * 0.24, 1.12, 0.75)])); }

/* ---------- To knock over ---------- */
const wax = (l, c) => [S(rod(0.42, l, 0.42, 14), { c, r: 0.6 }, 0, 0, 0), S(rod(0.42, 0.7, 0.14, 14), { c, r: 0.5 }, 0, l / 2 + 0.35, 0), S(rod(0.44, l * 0.72, 0.44, 14), { c: 0xf4ecd8, r: 0.9, g: 'paper' }, 0, -0.1, 0), S(rod(0.45, l * 0.6, 0.45, 14), { c, r: 0.9 }, 0, -0.1, 0)];
export const props = {
  rubbers: () => join(...[[-0.5, 0.45, -0.6, 0.2], [0.4, 0.45, 0.8, -0.3], [0, 1.35, 0, 0.7]].flatMap(([x, y, z, t]) => put([S(rbox(1.5, 0.86, 1.2, 0.18, 2), { c: 0xff8fae, r: 0.85 }, -0.5, 0, 0), S(rbox(1, 0.86, 1.2, 0.18, 2), { c: 0x3f7fe0, r: 0.85 }, 0.75, 0, 0)], x, y, z, t))),
  crayons: () => join(...range(6, (k) => put(wax(2.4, WAX[k]).map((g) => g.rotateZ(0.18 * Math.cos(k * 1.05)).rotateX(0.18 * Math.sin(k * 1.05))), Math.cos(k * 1.05) * 0.8, 1.25, Math.sin(k * 1.05) * 0.8)), S(rod(1.3, 1.2, 1.35, 24), YEL, 0, 0.6, 0)),
  shavings: () => join(...range(5, (k) => S(new THREE.ConeGeometry(1.1 - k * 0.08, 0.6, 18, 1, true, 0, TAU * 0.8), { c: k % 2 ? 0xf0c890 : 0xe23a34, r: 0.85, g: 'wood' }, Math.cos(k * 2.4) * 0.8, 0.35 + (k % 3) * 0.4, Math.sin(k * 2.4) * 0.8, k * 0.9, k, 0.4)), ...range(5, (k) => S(new THREE.ConeGeometry(1.1 - k * 0.08, 0.6, 18, 1, true, 0, TAU * 0.8).scale(-1, 1, 1), { c: 0xf4d6a4, r: 0.85 }, Math.cos(k * 2.4) * 0.8, 0.38 + (k % 3) * 0.4, Math.sin(k * 2.4) * 0.8, k * 0.9, k, 0.4))),
};
export const breaks = { rubbers: [7, [0xff8fae, 0x3f7fe0, 0xff8fae], [1.5, 0.86, 1.2]], crayons: [9, WAX, [1, 1, 1], 'wax'], shavings: [13, [0xf0c890, 0xe23a34, 0xf4d6a4], [1.1, 0.14, 0.8]] };
export const bits = { wax: () => S(rod(0.36, 1.9, 0.2, 12), { c: 0xffffff, r: 0.6 }) };

/* ---------- In the way ---------- */
export const crayon = (l, r, c) => [S(rod(r, l * 0.8, r, 30).rotateZ(-HALF), { c: 0xf4ecd8, r: 0.9, g: 'paper' }, -l * 0.04, r, 0), S(rod(r * 1.02, l * 0.62, r * 1.02, 30).rotateZ(-HALF), { c, r: 0.85 }, -l * 0.04, r, 0), S(rod(r * 0.96, l * 0.12, r * 0.4, 30).rotateZ(-HALF), { c, r: 0.5 }, l * 0.42, r, 0), S(rod(r * 0.96, l * 0.06, r * 0.96, 30).rotateZ(-HALF), { c, r: 0.5 }, -l * 0.46, r, 0), ...[-0.3, 0.2].map((k) => S(ring(r * 1.02, 0.16, 34, 6).rotateY(HALF), { c: 0x16161c, r: 0.7 }, l * k, r, 0))];
export const SOLIDS = {
  rubber: (Q) => [S(rbox(Q.w * 0.6, Q.h, Q.d, 1.8, 4), { c: 0xff8fae, r: 0.9 }, -Q.w * 0.2, Q.h / 2, 0), S(rbox(Q.w * 0.42, Q.h, Q.d, 1.8, 4), { c: 0x3f7fe0, r: 0.9 }, Q.w * 0.29, Q.h / 2, 0), S(rbox(Q.w * 0.42, Q.h + 0.3, Q.d + 0.3, 1, 2), { c: 0xfaf6ea, r: 0.8, g: 'paper' }, 0, Q.h / 2, 0)],
  sharpener: (Q) => [S(rbox(Q.w, Q.h, Q.d, 1.4, 3), { c: 0xb7bdc4, r: 0.35, m: 0.8, g: 'steel' }, 0, Q.h / 2, 0), S(rbox(Q.w * 0.8, 0.5, Q.d * 0.5, 0.2, 1), STEEL, 0, Q.h + 0.2, 1, 0.06), S(rod(1, 0.6, 1, 14), { c: 0x8a9096, r: 0.4, m: 0.6 }, 1, Q.h + 0.6, 1), S(rod(3.4, 0.5, 3.4, 26).rotateZ(HALF), { c: 0x16161c, r: 0.9 }, Q.w / 2, Q.h / 2, 0), ...range(6, (k) => S(rbox(0.5, Q.h * 0.8, 0.7, 0.2, 1), { c: 0x7a828a, r: 0.5, m: 0.6 }, -Q.w * 0.35 + k * 1.4, Q.h / 2, Q.d / 2))],
  crayon: (Q) => crayon(Q.w, Q.d / 2, 0xff8a2a),
  tack: (Q) => [S(rod(Q.r, 1.4, Q.r, 34), RED, 0, 0.7, 0), S(rod(2.4, 6, 2, 26), RED, 0, 4, 0), S(rod(4.6, 1.6, 4.2, 30), RED, 0, 7.8, 0)],
  lunchbox: (Q) => [S(rbox(Q.w, Q.h * 0.62, Q.d, 3.4, 5), { c: 0x2fae8a, r: 0.35 }, 0, Q.h * 0.31, 0), S(rbox(Q.w + 0.8, Q.h * 0.42, Q.d + 0.8, 3.4, 5), { c: 0xffc21e, r: 0.35 }, 0, Q.h * 0.79, 0), S(tube([[-9, Q.h, 0], [-8, Q.h + 5, 0], [8, Q.h + 5, 0], [9, Q.h, 0]], 1.3, 30, 12), RED), S(slab(star(6), 0.8, 0.3, 2).rotateX(-HALF), RED, -13, Q.h + 0.1, 0), ...[-1, 1].map((s) => S(rbox(5, 5, 1.6, 0.7, 2), RED, s * 12, Q.h * 0.62, Q.d / 2 + 0.4))],
  bag: (Q) => [S(rbox(52, 26, 44, 9, 6), { c: 0xd8402f, r: 0.9, g: 'fur' }, 0, 13, 0), S(rbox(40, 16, 10, 5, 5), { c: 0x2a4fa8, r: 0.9 }, 0, 9, 25), S(rbox(48, 4, 46, 2, 3), { c: 0x2a4fa8, r: 0.9 }, 0, 27, -1), S(tube(range(41, (k) => [-22 + k * 1.1, 28.6 + Math.sin(k) * 0.1, 10]), 0.8, 60, 6), YEL), ...[-1, 1].map((s) => S(tube([[s * 12, 28, -14], [s * 14, 38, -10], [s * 13, 34, 6], [s * 12, 26, 20]], 2.2, 30, 10), { c: 0x16161c, r: 0.9 })), S(rbox(8, 3, 1.4, 0.5, 2), YEL, 0, 15, 30.6)],
  juice: (Q) => [S(rbox(Q.w, Q.h - 4, Q.d, 0.7, 2), { c: (x, y) => (y > -4 && y < 5 ? 0xffffff : 0xff8a2a), r: 0.5 }, 0, Q.h / 2 - 2, 0), S(slab([[-Q.d / 2, 0], [Q.d / 2, 0], [0, 4]], Q.w - 1, 0.2, 1).rotateY(HALF), { c: 0xff8a2a, r: 0.5 }, -Q.w / 2 + 0.5, Q.h - 4, 0), S(rod(0.7, 12, 0.7, 12), { c: (x, y) => (Math.floor(y * 0.8) % 2 ? 0xffffff : 0xe23a34), r: 0.4 }, 2, Q.h + 3, 0, 0, 0, -0.3)],
};

/* ---------- Left on the desks ---------- */
const pencil = (l, r, c) => [S(hexRod(r, l), { c, r: 0.4 }, 0, l / 2, 0), S(rod(r, r * 3, 0.24, 18), PINE, 0, l + r * 1.5, 0), S(rod(r * 0.34, r, 0.05, 10), { c: 0x26282c, r: 0.5 }, 0, l + r * 2.6, 0)];
export const KINDS = {
  penpot: (Q) => [S(lathe([[0, 0], [Q.r - 1, 0], [Q.r, 1], [Q.r, 21], [Q.r - 1.4, 21], [Q.r - 1.4, 3], [0, 3]], 48), { c: 0x2fae8a, r: 0.3 }), S(ring(Q.r - 0.6, 0.8, 48, 8).rotateX(HALF), { c: 0xffffff, r: 0.4 }, 0, 12, 0), ...range(7, (k) => put(pencil(30 + (k % 3) * 3, 1.5, WAX[k]).map((g) => g.rotateZ(0.2 * Math.cos(k * 0.9)).rotateX(0.2 * Math.sin(k * 0.9))), Math.cos(k * 0.9) * -5, 3, Math.sin(k * 0.9) * 5)).flat()],
  stand: (Q) => [S(lathe([[0, 0], [Q.r - 4, 0], [Q.r - 3, 1.6], [4, 4], [2.4, 8], [0, 8]], 44), PINE), S(tube(range(17, (k) => { const a = -HALF + (k / 16) * Math.PI; return [Math.cos(a) * 16.5, 25 + Math.sin(a) * 17, 0]; }), 1.1, 50, 12), { c: 0xe0a93c, m: 0.9, r: 0.2 }), S(rod(1.6, 3, 1.6, 16), { c: 0xe0a93c, m: 0.9, r: 0.2 }, 0, 43, 0)],
  books: (Q) => [[0x2f6fe0, 0, 0, 0.06], [0xe23a34, 1, 8, -0.08], [0x2fa85a, -2, 16, 0.12]].flatMap(([c, x, y, t]) => put([S(rbox(Q.w - 4, 7.8, Q.d - 4, 0.5, 2), { c, r: 0.55 }, 0, 3.9, 0), S(rbox(Q.w - 5, 6, Q.d - 3.4, 0.3, 1), { c: 0xf6f0e0, r: 0.95, g: 'paper' }, 1.2, 3.9, 0), S(rbox(Q.w * 0.5, 0.3, 10, 0.1, 1), { c: 0xffd86a, r: 0.4 }, 0, 7.9, -6)], x, y, 0, t)),
  calculator: (Q) => [S(rbox(Q.w, 5, Q.d, 2.4, 4), { c: 0x3a3f4a, r: 0.5 }, 0, 2.5, 0), S(rbox(Q.w - 6, 0.6, 12, 0.3, 2), { c: 0xa8c4a0, r: 0.2 }, 0, 5, -20), ...range(20, (k) => S(rbox(6, 1.8, 5.6, 0.9, 3), k % 4 === 3 ? { c: 0xff8a2a, r: 0.5 } : { c: 0xe8eaee, r: 0.5 }, -12 + (k % 4) * 8, 5.4, -8 + Math.floor(k / 4) * 7.6))],
  apple: () => [S(curvy([[0.4, 3], [6, 0.8], [11, 7], [11.4, 14], [7.4, 20], [2.4, 19.4], [0.2, 17]], 34, 40), { c: (x, y) => (y > 16 ? 0xc8d84a : 0xe0302a), r: 0.18, g: 'glaze' }), S(rod(0.6, 7, 0.8, 8), { c: 0x5a3a1e, r: 0.8 }, 0.4, 21, 0, 0, 0, -0.2), S(ball(1, 16, 10).scale(5, 0.5, 2.4), { c: 0x4aac3a, r: 0.4, g: 'leaf' }, 5, 23.4, 0, 0, 0.3, 0.3)],
  // A glue bottle on its side, and what came out of it
  glue: () => [S(slab(range(26, (k) => { const a = (k / 26) * TAU, r = 1 + Math.sin(a * 3 + 1) * 0.16 + Math.sin(a * 5) * 0.08; return [Math.cos(a) * 12 * r, Math.sin(a) * 9 * r]; }), 0.7, 0.3, 3).rotateX(-HALF), { c: 0xc6cacc, r: 0.12 }, -2, 0.1, -22), S(lathe([[0, 0], [6, 0], [6.4, 1.4], [6.4, 6.9], [6.4, 7], [6.4, 20.9], [6.4, 21], [6, 25], [2.6, 29], [2.4, 30], [0, 30]], 40).rotateX(-HALF), { c: (x, y, z) => (z < -6.95 && z > -20.95 ? 0x2f7fe0 : 0xd8d8d4), r: 0.3 }, 0, 6.3, 20), S(rod(2.5, 7, 0.7, 24).rotateX(-HALF), { c: 0xff8a2a, r: 0.4 }, 0, 6.3, -13.4), S(rbox(8, 0.3, 6, 0.1, 1), { c: 0xffffff, r: 0.4 }, 0, 12.7, 6)],
  penknife: (Q) => [S(rbox(Q.w, 5, Q.d, 2.4, 4), RED, 0, 2.5, 0), S(rbox(Q.w - 6, 0.6, Q.d - 14, 0.2, 1), { c: 0xffffff, r: 0.4 }, 0, 5.1, 0)],
  paints: (Q) => [S(rbox(Q.w, 3, Q.d, 1.2, 3), { c: 0x26282c, r: 0.4 }, 0, 1.5, 0), ...range(12, (k) => S(rod(4.6, 1, 4.6, 26), { c: [0xe5322c, 0xff8a2a, 0xffd21e, 0x7ac84a, 0x1f8a4a, 0x2fb8c8, 0x2f6fe0, 0x5a3fd0, 0xc84fc8, 0x8a4a22, 0xffffff, 0x1c1c20][k], r: 0.35 }, -28 + (k % 6) * 11, 3.2, k < 6 ? -6.4 : 6.4)), S(rod(0.9, 46, 0.7, 10).rotateZ(HALF), PINE, 0, 4.4, 14.4), S(rod(1.3, 5, 0.4, 12).rotateZ(-HALF), { c: 0x2f6fe0, r: 0.8 }, 26, 4.4, 14.4)],
  scissors: (Q) => [...[-1, 1].flatMap((s) => put([S(slab([[-1.6, 0], [1.6, 0], [0.8, 34], [-0.8, 34]], 0.7, 0.15, 1).rotateX(-HALF), STEEL, 0, 1.4, 0), S(ring(6.4, 1.7, 34, 10).rotateX(HALF).scale(0.8, 1, 1.2), { c: 0xff6a1e, r: 0.4 }, s * -4, 1.8, 13), S(rbox(3, 2.4, 12, 1, 3), { c: 0xff6a1e, r: 0.4 }, 0, 1.6, 4)], 0, 0, 0, s * 0.24)), S(rod(1.5, 3.4, 1.5, 18), STEEL, 0, 1.7, -1)],
  waterpot: (Q) => [S(lathe([[0, 0], [Q.r - 1, 0], [Q.r, 14], [Q.r - 0.8, 14], [Q.r - 1.8, 1], [0, 1]], 40), { c: 0xb8dcea, r: 0.08 }), S(rod(Q.r - 1.2, 0.3, Q.r - 1.2, 36), { c: 0x7a4fd0, r: 0.05 }, 0, 9, 0), S(rod(0.6, 26, 0.5, 8), PINE, 3, 14, 0, 0, 0, -0.3)],
  compass: (Q) => [...[-1, 1].map((s) => S(rbox(2.2, 1.6, 44, 0.5, 2), STEEL, s * 5, 3, 0, 0, s * 0.22)), S(rod(3, 5, 3, 22), STEEL, 0, 4, -23), S(rod(1.4, 7, 1.4, 14), STEEL, 0, 8, -23)],
  bookend: (Q) => range(5, (k) => S(rbox(8.6, 26 + (k % 3) * 2, 38, 0.6, 2), { c: [0xff7ab0, 0x2fa85a, 0xffc21e, 0x3aa5f2, 0x8a4fd8][k], r: 0.55 }, -22 + k * 9.6, 13 + (k % 3), 0, 0, 0, k === 4 ? 0.22 : 0)).concat(S(rbox(8, 24, 36, 0.4, 1), { c: 0xf6f0e0, r: 0.95 }, -2.8, 13, 1.4)),
};

/* ---------- On the move ---------- */
export const stub = (c) => [S(hexRod(2.6, 7), { c, r: 0.4 }, 0, 0, 0), S(rod(2.6, 3.4, 0.7, 20), PINE, 0, 5.2, 0), S(rod(0.8, 1, 0.1, 10), { c: 0x26282c, r: 0.5 }, 0, 7.2, 0), S(rod(2.7, 1.4, 2.7, 22), STEEL, 0, -4, 0), S(rod(2.5, 1.8, 2.3, 22), { c: 0xff8fae, r: 0.9 }, 0, -5.4, 0)];
// +x points from the hinge out over the road
export const stapler = () => ({ base: [S(rbox(28, 2.4, 9, 1, 3), { c: 0x26282c, r: 0.5 }, 0, 0.4, 0), S(rbox(5, 7, 9.4, 1.4, 3), { c: 0x26282c, r: 0.5 }, 13, 4, 0)], arm: [S(rbox(27, 5, 8.6, 2.2, 5), { c: 0xe23a34, r: 0.25 }, -13.5, 3, 0), S(rbox(27, 2, 7, 0.5, 2), STEEL, -13.5, -0.2, 0), S(rbox(2, 1.6, 6.4, 0.3, 1), { c: 0x8a9096, r: 0.3, m: 0.8 }, -26, -1.6, 0), S(rbox(14, 0.6, 3, 0.25, 2), { c: 0xffffff, r: 0.4 }, -14, 5.6, 0)] });
