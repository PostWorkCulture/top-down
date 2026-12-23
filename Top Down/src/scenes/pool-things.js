// Small things around the pool table: what you can hit, who is watching, and what was left on the rails.
import * as THREE from 'three';
import { shape as S, join, range, rbox, ball, rod, ring, pill, lathe, tube, HALF } from '../shapes.js';
import { BRASS, MAHOGANY } from './pool-table.js';

const BLUE = 0x2f7fd0, PAPER = 0xf1ead8, GOLD = { c: 0xe8b23c, m: 0.9, r: 0.26 }, SILVER = { c: 0xd2d6dc, m: 0.9, r: 0.24 }, NUT = { c: 0xd8a25a, r: 0.75, g: 'peel' };
const jit = (k) => ((Math.sin(k * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;

/* ---------- Chalk ---------- */
// A cube of cue chalk: worn hollow on top, with a paper label round the sides
export function chalk(s = 11) {
  const top = rbox(s, s, s, s * 0.05, 3), P = top.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > s * 0.49) { const d = Math.hypot(P.getX(i), P.getZ(i)) / s; if (d < 0.4) P.setY(i, P.getY(i) - s * 0.12 * (1 - (d / 0.4) ** 2)); } top.computeVertexNormals();
  const dip = new THREE.CircleGeometry(s * 0.33, 28).rotateX(-HALF), D = dip.attributes.position; for (let i = 0; i < D.count; i++) D.setY(i, i ? 0.02 : -s * 0.012); dip.computeVertexNormals();
  return [S(top, { c: BLUE, r: 0.95, g: 'sugar' }, 0, s / 2, 0), S(dip, { c: 0x1b57a0, r: 1, g: 'sugar' }, 0, s + 0.02, 0), S(rbox(s * 1.02, s * 0.62, s * 1.02, s * 0.04, 2), { c: PAPER, r: 0.7, g: 'paper' }, 0, s * 0.36, 0), S(rbox(s * 1.03, s * 0.12, s * 1.03, s * 0.03, 2), { c: 0x1d3f7a, r: 0.7 }, 0, s * 0.52, 0), S(rbox(s * 1.03, s * 0.06, s * 1.03, s * 0.02, 2), { c: 0xc4202c, r: 0.7 }, 0, s * 0.16, 0),
    ...[0, 1, 2, 3].map((k) => S(new THREE.CircleGeometry(s * 0.13, 22), { c: 0xc4202c, r: 0.6 }, Math.sin(k * HALF) * s * 0.518, s * 0.34, Math.cos(k * HALF) * s * 0.518, 0, k * HALF))];
}
const peanut = (x, y, z, t, s = 1) => S(lathe(range(15, (k) => { const u = k / 14, a = u * Math.PI; return [Math.sin(a) * 0.5 + (0.1 * Math.cos(a * 4) - 0.1) * Math.sin(a) * 1.6 * -1, (u - 0.5) * 2.1]; }), 14).scale(s, s, s), NUT, x, y, z, HALF, t);

export const props = {
  cubes: () => join(...[[0, 0, -1.15, 0.1], [0.1, 0, 1.15, -0.14], [0, 2.05, 0, 0.4]].map(([x, y, z, t]) => chalk(2.1).map((g) => g.rotateY(t).translate(x, y, z)))),
  coins: () => join(range(9, (k) => [S(rod(1.35, 0.3, 1.35, 26), k % 3 === 2 ? SILVER : GOLD, jit(k) * 0.35, 0.2 + k * 0.34, jit(k + 9) * 0.35), S(ring(1.28, 0.07, 26, 5).rotateX(HALF), k % 3 === 2 ? SILVER : GOLD, jit(k) * 0.35, 0.36 + k * 0.34, jit(k + 9) * 0.35)])),
  nuts: () => join(peanut(0, 0.5, -0.9, 0.3), peanut(0.3, 0.5, 0.9, 1.4), peanut(-0.7, 0.5, 0.2, 2.2), peanut(0.1, 1.2, 0.1, 0.9)),
};
export const breaks = {
  cubes: [16, [BLUE, 0x5f9fe0, PAPER, 0x1b57a0], [0.8, 0.8, 0.8]], coins: [11, [0xe8b23c, 0xe8b23c, 0xd2d6dc], [1, 1, 1], 'coin'], nuts: [7, [0xd8a25a, 0xb87a3a, 0xf0d2a0], [0.8, 0.8, 0.8], 'ball'],
};
export const bits = { coin: () => S(rod(1.1, 0.26, 1.1, 18), { c: 0xffffff, m: 0.85, r: 0.3 }), ball: () => S(ball(0.5, 10, 8), { c: 0xffffff, r: 0.6 }) };

/* ---------- Dust bunnies ---------- */
export function bunny() {
  const F = (c) => ({ c, r: 1, g: 'fur' }), fluff = (x, y, z, r, c = 0xa9a6b8) => { const g = new THREE.IcosahedronGeometry(r, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const n = 1 + 0.16 * Math.sin(P.getX(i) * 9 + P.getY(i) * 7) * Math.sin(P.getZ(i) * 8 + 1); P.setXYZ(i, P.getX(i) * n, P.getY(i) * n, P.getZ(i) * n); } g.computeVertexNormals(); return S(g, F(c), x, y, z); };
  return join(fluff(0, 0.85, -0.25, 0.82), fluff(0, 1.45, 0.62, 0.6, 0xb8b5c6), fluff(0, 0.95, -1.1, 0.34, 0xd6d3e0), ...[-1, 1].flatMap((s) => [S(pill(0.17, 0.75, 9), F(0xb0adc0), s * 0.24, 2.25, 0.35, -0.25, 0, -s * 0.2), S(pill(0.08, 0.6, 7), { c: 0xe8a0a8, r: 0.9 }, s * 0.26, 2.26, 0.47, -0.25, 0, -s * 0.2), S(ball(0.16, 12, 9), { c: 0xffffff, r: 0.2 }, s * 0.26, 1.6, 1.08), S(ball(0.09, 9, 7), { c: 0x14141a, r: 0.1 }, s * 0.27, 1.6, 1.2), S(ball(0.24, 10, 8).scale(1, 0.6, 1.5), F(0xc6c3d2), s * 0.42, 0.15, 0.3)]), S(ball(0.09, 8, 6), { c: 0xe8808c, r: 0.4 }, 0, 1.42, 1.22));
}

/* ---------- The crowd: board-game pawns ---------- */
export function pawns() {
  const arm = (g, a) => { g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(a), 1)); return g; }, P = (g, x, y, z, a = 0) => { g.translate(x, y, z); g.deleteAttribute('uv'); return arm(g, a); };
  return {
    shirt: join(P(lathe([[0, 0], [0.74, 0], [0.78, 0.12], [0.72, 0.26], [0.52, 0.4], [0.36, 0.8], [0.27, 1.18], [0.42, 1.24], [0.42, 1.34], [0.2, 1.42], [0, 1.44]], 20), 0, 0, 0), P(ball(0.52, 20, 14), 0, 1.86, 0)),
    skin: join(...[-1, 1].flatMap((s) => [P(pill(0.08, 0.42, 7).rotateZ(-s * 0.7), s * 0.62, 1.3, 0, 1), P(ball(0.17, 10, 7), s * 0.82, 1.54, 0, 1)])),
    dark: join(...[-1, 1].map((s) => P(ball(0.09, 8, 6).scale(1, 1.5, 0.6), s * 0.18, 1.92, 0.46)), P(ring(0.17, 0.035, 10, 5, Math.PI).rotateZ(Math.PI), 0, 1.74, 0.47)),
  };
}
export const crowdColors = { shirt: [0xe0242c, 0x2a6fe0, 0xffc21e, 0x1fae5a, 0xf0ece0], skin: [0xffffff], dark: [0x16161a] };

/* ---------- On the rails ---------- */
export const KINDS = {
  chalk: () => chalk(10),
  // Cola over ice, on a beer mat
  glass: () => [S(rod(8, 0.5, 8, 40), { c: (x, y, z) => (Math.hypot(x, z) > 6.6 ? 0xc4202c : PAPER), r: 0.9, g: 'paper' }, 0, 0.25, 0), S(lathe([[0, 0.6], [4.6, 0.6], [5, 1.4], [6.3, 20], [6.5, 20.4], [6.1, 20.2], [5.6, 17], [0, 17]], 44), { c: (x, y, z) => (Math.hypot(x, z) < 5.7 && y > 16 ? 0x4a1e10 : y > 17.2 ? 0xe8eef0 : y < 1.2 ? 0xc8d4d8 : 0x33130a), r: 0.05 }),
    ...[[-2, 17.4, 1, 0.4], [2, 17.2, -1.4, 1.1], [0.6, 17.6, 2.6, 2]].map(([x, y, z, t]) => S(rbox(3, 3, 3, 0.5, 3), { c: 0xe6f2f8, r: 0.04 }, x, y, z, 0.3, t, 0.2)), S(rod(0.42, 24, 0.42, 12), { c: (x, y) => (Math.floor((y + 40) / 1.6) % 2 ? 0xe0242c : 0xffffff), r: 0.4 }, 2.4, 15.5, -1, 0.1, 0, -0.18), S(rod(3.4, 0.6, 3.4, 24).rotateX(HALF), { c: (x, y) => (Math.hypot(x, y) > 2.8 ? 0x5f9e2c : 0xe4efae), r: 0.5 }, -5.6, 20.4, 0, 0, 0.4)],
  nutbowl: () => [S(lathe([[0, 0], [6, 0], [6.4, 0.5], [9.6, 3.6], [11, 6.8], [10.5, 7], [9, 4.4], [0, 3.6]], 44), { ...MAHOGANY, c: 0x9a5a2c }), ...range(46, (k) => { const a = k * 2.4, q = Math.sqrt(k / 46) * 8.4; return peanut(Math.cos(a) * q, 5.6 + (1 - q / 9) * 2.6 + jit(k) * 0.5, Math.sin(a) * q, k * 1.7, 1.25); })],
  // A stake: two piles of coins and a note
  money: () => [...range(9, (k) => S(rod(3.3, 0.6, 3.3, 32), k % 4 === 3 ? SILVER : GOLD, -2 + jit(k) * 0.5, 0.3 + k * 0.62, -3 + jit(k + 5) * 0.5)), ...range(5, (k) => S(rod(2.7, 0.55, 2.7, 30), SILVER, 3.6 + jit(k) * 0.4, 0.3 + k * 0.57, 2.4 + jit(k + 3) * 0.4)), S(rbox(15, 0.2, 7.4, 0.08, 2), { c: (x, y, z) => (Math.abs(x) > 6.6 || Math.abs(z) > 2.9 ? 0xf3ead2 : Math.hypot(x - 3, z) < 2 ? 0x4b2c7a : 0x8a6ac0), r: 0.8, g: 'paper' }, 0, 0.12, 4.2, 0, 0.25)],
};
export const cueRest = (h) => [S(rod(0.42, h, 0.42, 12), { c: 0xd9a86a, r: 0.3, g: 'wood' }, 0, h / 2, 0), S(rod(1.7, 0.5, 2.1, 20), BRASS, 0, 0.25, 0), S(tube([[-2, 1.4, 0], [-1.2, 0.2, 0], [0, 0, 0], [1.2, 0.2, 0], [2, 1.4, 0]], 0.36, 18, 8), BRASS, 0, h, 0)];
