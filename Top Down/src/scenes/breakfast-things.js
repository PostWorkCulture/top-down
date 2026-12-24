// Everything on the breakfast table, modelled in code. Each function returns shapes
// standing on y = 0, facing the camera (+z).
import * as THREE from 'three';
import { shape, join, put, picture, rbox, ball, rod, ring, pill, lathe, curvy, dense, tube, slab, TAU, HALF } from '../shapes.js';
import { GLOW } from '../light.js';

const K = new THREE.Color(), K2 = new THREE.Color(), soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, blend = (a, b, t) => K.set(a).lerp(K2.set(b), t);
const S = shape, range = (n, f) => Array.from({ length: n }, (_, k) => f(k));
const CHINA = { c: 0xf5f1e6, r: 0.2, g: 'glaze' }, COBALT = 0x2450a8, STEEL = { c: 0xcfd3da, m: 0.9, r: 0.26, g: 'steel' }, WOOD = { c: 0xc08a52, r: 0.62, g: 'wood' };
const banded = (base, bands) => (x, y) => { for (const [a, b, c] of bands) if (y >= a && y <= b) return c; return base; };

export const hoop = (c = 0xe2a24a, s = 1) => S(ring(0.92 * s, 0.4 * s, 18, 8).rotateX(HALF), { c, r: 0.9, g: 'crumb' });

function fork() {
  const o = [[-1, -23], [1, -23], [1.35, -8], [0.75, 4], [1, 7], [2.8, 9.5], [2.9, 22], [2.2, 23], [1.7, 22], [1.65, 12.5], [1.05, 12.5], [0.95, 22.5], [0, 23.4], [-0.95, 22.5], [-1.05, 12.5], [-1.65, 12.5], [-1.7, 22], [-2.2, 23], [-2.9, 22], [-2.8, 9.5], [-1, 7], [-0.75, 4], [-1.35, -8]];
  return [S(slab(o, 0.3, 0.2, 2).rotateX(-HALF), STEEL, 0, 0.5, 0)];
}
function knife() {
  const o = [[-1, -23], [1, -23], [1.3, -4], [0.9, 0], [1.5, 2], [1.9, 14], [1.4, 20], [0, 23.4], [-1, 22], [-1.1, 2], [-0.9, 0], [-1.3, -4]];
  return [S(slab(o, 0.3, 0.2, 2).rotateX(-HALF), STEEL, 0, 0.5, 0)];
}

export function toasterBody() {
  const MINT = { c: 0x86cdb8, r: 0.24, g: 'glaze' }, CHROME = { c: 0xe4e8ee, m: 1, r: 0.12 }, BLACK = { c: 0x1a1b20, r: 0.5 };
  const out = [S(rbox(60, 26, 33, 7.5, 6), MINT, 0, 16.4, 0), S(rbox(61.4, 2.6, 34.4, 1.2, 3), CHROME, 0, 9.6, 0), S(rbox(58, 5, 31, 2, 3), BLACK, 0, 2.8, 0), S(rbox(51, 1.2, 23, 0.5, 2), CHROME, 0, 29.5, 0)];
  for (const z of [-5.6, 5.6]) out.push(S(rbox(45, 0.9, 6.2, 0.4, 2), { c: 0x0a0a0c, r: 0.9 }, 0, 29.95, z), ...[-1, 1].map((s) => S(rbox(45.6, 1, 0.7, 0.3, 2), CHROME, 0, 30.3, z + s * 3.3)));
  // Lever, dial and a speedy badge
  out.push(S(rbox(0.8, 15, 3.4, 0.4, 2), BLACK, 30, 17, 0), S(rbox(5.4, 2.6, 8, 1.2, 3), BLACK, 32.4, 22, 0), S(rod(3.7, 1.8, 3.4, 30).rotateX(HALF), CHROME, 19, 17, 17), S(rod(2.7, 2.4, 2.4, 26).rotateX(HALF), BLACK, 19, 17, 17.4), S(rbox(0.6, 2.6, 0.5, 0.2, 2), { c: 0xff8a14, r: 0.4, e: GLOW.indicator }, 19, 18, 18.7));
  for (let k = 0; k < 3; k++) out.push(S(rbox(22 - k * 6, 1.1, 0.8, 0.4, 2), CHROME, -9 - k * 3, 21 - k * 3.2, 16.6));
  return out;
}
export const toasterGlow = () => join([-5.6, 5.6].map((z) => S(new THREE.BoxGeometry(44, 0.1, 5.2), { c: 0xffffff }, 0, 30.5, z)));

const SLICE = [[-3.7, -3.9], [3.7, -3.9], [4, -3.4], [3.9, 1], [4.7, 2.1], [4.5, 3.7], [3, 4.6], [0, 4.9], [-3, 4.6], [-4.5, 3.7], [-4.7, 2.1], [-3.9, 1], [-4, -3.4]];
export function toast() {
  const g = slab(SLICE, 0.9, 0.35, 3);
  // Golden middle, darker towards the crust
  return S(g, { c: (x, y, z) => { const e = Math.max(Math.abs(x) / 4.2, Math.abs(y - 0.4) / 4.6); return Math.abs(z) < 0.5 || e > 1.02 ? 0x8a4a1c : e > 0.86 ? 0xb87432 : 0xe6b264; }, r: 0.92, g: 'crumb' });
}

function mug() {
  const stripes = banded(0xf5f1e6, [[2.5, 5, 0xd8362a], [7, 8, 0xd8362a]]);
  return [S(lathe([[0, 0], [10, 0], [11, 0.8], [11.6, 3], [11.6, 5], [11.6, 5.05], [11.6, 7], [11.6, 7.02], [11.6, 8], [11.6, 8.02], [11.6, 17.4], [11.1, 18.2], [10.5, 17.6], [10.4, 3], [0, 2]], 64), { ...CHINA, c: stripes }), S(ring(5.2, 1.5, 34, 14, Math.PI * 1.15).scale(1, 1, 1.2), CHINA, 11.2, 9.4, 0, 0, 0, -HALF * 1.15),
    S(lathe([[0, 15.4], [8.6, 15.4], [10.5, 15.5]].reverse(), 60), { c: (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x) + r * 0.5; return r > 9.2 ? 0xc99a66 : r < 6.5 && Math.sin(a * 3) > 0.3 ? 0xeed9b4 : 0x5e3115; }, r: 0.2 })];
}
function butter() {
  const Y = { c: 0xffdc6a, r: 0.36 };
  return [S(rbox(32, 1.8, 21, 0.9, 4), CHINA, 0, 1.2, 0), S(rbox(29, 0.8, 18, 0.4, 3), { ...CHINA, c: 0x86b4dc }, 0, 1.95, 0), S(rbox(18, 6.6, 10, 0.8, 4), Y, -2.4, 5.4, 0), S(rbox(1.5, 6.2, 9.6, 0.5, 3), Y, 9.4, 5.1, 0.3, 0, 0, -0.34), S(rbox(1.5, 6, 9.4, 0.5, 3), Y, 13, 3.5, 0.5, 0, 0.1, -1.2), S(tube([[-4, 9, 2], [-2, 10.6, 1.2], [0, 9.6, 0], [2, 9.1, -1]], 0.7, 20, 8), Y)];
}
function teapot() {
  const dots = (x, y, z) => { const n = 14, b = (y - 13) / 6.2, r = Math.round(b), u = (Math.atan2(z, x) / TAU) * n + (Math.abs(r) % 2 ? 0.5 : 0); return blend(0xf8f3e6, 0xd6392c, y > 22 ? 1 : soft(1.35, 2.15, Math.hypot((u - Math.round(u)) * (TAU / n) * Math.hypot(x, z), (b - r) * 6.2))); }, RED = { c: 0xd6392c, r: 0.2, g: 'glaze' };
  return [S(curvy([[0, 0], [10, 0], [10.6, 1.4], [15, 5], [17.6, 11], [17.4, 17], [14.4, 23], [10, 26], [8.4, 26.6]], 110, 170), { ...RED, c: dots }), S(lathe([[9.2, 25.8], [9.4, 26.6], [7, 28.4], [2, 29.8], [1.4, 30.4]], 60), RED), S(ball(2, 24, 16), CHINA, 0, 32, 0),
    S(tube([[14, 10, 0], [20, 12, 0], [22.5, 18, 0], [26.4, 23.6, 0]], 2.5, 30, 16), RED), S(ring(2.4, 0.5, 24, 8).rotateY(HALF), CHINA, 26.3, 23.5, 0, 0, 0, -0.7), S(ring(7.6, 1.5, 36, 14, Math.PI * 1.1), RED, -15, 14.4, 0, 0, 0, HALF * 0.9)];
}
function honey() {
  const glass = { c: (x, y) => (y > 12.6 ? 0xf6d18a : y > 11 ? 0xe89a20 : 0xd27a0c), r: 0.08, e: GLOW.inner };
  return [S(lathe([[0, 0], [7.4, 0], [8.8, 1.4], [9.2, 6], [8.6, 11], [6.6, 13.6], [6.4, 15], [6.8, 15.4]], 6 * 10), glass), S(lathe([[0, 18.3], [6.6, 18.3], [7.2, 17.7], [7.2, 14.8], [6.6, 14.6]].reverse(), 48), { c: 0xe9b23a, m: 0.8, r: 0.3 }), S(new THREE.CylinderGeometry(9.25, 9.35, 5.4, 48, 1, true, -1, 2), { c: 0xfbf3df, r: 0.7, g: 'paper' }, 0, 6, 0), S(ball(1.6, 16, 10).scale(1.3, 1, 0.35), { c: 0xffb81c, r: 0.5 }, 0.6, 6.4, 9.4), ...[-0.5, 0.5].map((q) => S(new THREE.BoxGeometry(0.5, 2, 0.7), { c: 0x2a1a0c }, 0.6 + q * 1.4, 6.4, 9.6)), ...[-1, 1].map((q) => S(ball(1, 12, 8).scale(0.8, 1.1, 0.2), { c: 0xcfe6ee, r: 0.3 }, 0.6 + q * 0.9, 8.3, 9.2, 0, 0, -q * 0.5))];
}
function jam(red = 0xb0122a) {
  const chk = (x, y, z) => { const a = Math.floor((x + 40) / 1.5) % 2, b = Math.floor((z + 40) / 1.5) % 2; return a && b ? 0xf5f1e6 : a || b ? 0xe58a84 : 0xc8201c; };
  const frill = ball(1, 64, 20), p = frill.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), low = y < 0.25 ? 1.08 + Math.sin(a * 14) * 0.07 : 1; p.setXYZ(i, p.getX(i) * 8 * low, Math.max(-0.28, y) * 3.4, p.getZ(i) * 8 * low); } frill.computeVertexNormals();
  return [S(lathe([[0, 0], [7, 0], [8, 1], [8.2, 9.6], [7, 11.6], [6.6, 13]], 48), { c: red, r: 0.08, e: GLOW.inner }), S(frill, { c: chk, r: 0.95 }, 0, 12.7, 0), S(ring(7, 0.45, 40, 8).rotateX(HALF), { c: 0xe9d9a8, r: 0.9 }, 0, 11.7, 0), S(new THREE.CylinderGeometry(8.35, 8.35, 5, 40, 1, true, -0.9, 1.8), { c: 0xfbf3df, r: 0.8, g: 'paper' }, 0, 5.4, 0), S(ball(1.5, 16, 10).scale(1, 1.1, 0.3), { c: 0xd8202a, r: 0.5 }, 0, 5.2, 8.4)];
}
function vase() {
  const out = [S(curvy([[0, 0], [7, 0], [8, 1], [11, 7], [11.4, 13], [8, 20], [5.4, 24], [5.6, 27], [7, 28.6], [6.4, 28.6], [4.8, 26.8], [0, 22]], 90, 110), { ...CHINA, c: (x, y, z) => { const a = Math.atan2(z, x); return y > 26.6 || y < 1.2 ? COBALT : blend(0xf5f1e6, COBALT, Math.max(soft(0.78, 0.97, Math.abs(Math.sin(a * 5 + Math.sin(y * 0.42) * 0.7))) * soft(3.6, 6, y) * soft(18.5, 15.5, y), soft(0.9, 0.3, Math.abs(y - 20.4)))); } })];
  const TULIP = [0xf2c21c, 0xe8412c, 0xf07aa8, 0xf6f0e4, 0xe8412c, 0xf2c21c, 0xf07aa8];
  TULIP.forEach((c, k) => {
    const a = k * 0.9 + 0.3, r = k ? 9 + (k % 3) * 4 : 1, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 52 - (k % 3) * 5;
    out.push(S(tube([[0, 22, 0], [x * 0.35, 36, z * 0.35], [x, y, z]], 0.55, 20, 6), { c: 0x4f8f34, r: 0.6 }));
    const cup = ball(1, 30, 18), p = cup.attributes.position; for (let i = 0; i < p.count; i++) { const b = Math.atan2(p.getZ(i), p.getX(i)), h = p.getY(i), t = 1 + 0.1 * Math.cos(b * 3); p.setXYZ(i, p.getX(i) * 3.5 * t * (h > 0.4 ? 1.1 : 1), h * 4.6 + (h > 0.5 ? Math.cos(b * 3) * 0.9 : 0), p.getZ(i) * 3.5 * t * (h > 0.4 ? 1.1 : 1)); } cup.computeVertexNormals();
    out.push(S(cup, { c, r: 0.5 }).rotateZ(-x * 0.02).rotateX(z * 0.02).translate(x, y + 3.4, z));
    if (k % 2) out.push(S(ball(1, 20, 14).scale(1.9, 11, 0.4), { c: 0x5a9a3a, r: 0.55, g: 'leaf' }).rotateZ(-Math.cos(a) * 0.55).rotateX(Math.sin(a) * 0.55).translate(x * 0.75, 33, z * 0.75));
  });
  return out;
}
const shaker = (c, top) => [S(lathe([[0, 0], [5.6, 0], [6, 0.8], [4.6, 7], [4.2, 12], [5, 13.4]], 40), { c, r: 0.2, g: 'glaze' }), S(ball(5, 32, 18).scale(1, 0.92, 1), { c, r: 0.2, g: 'glaze' }, 0, 14, 0), ...range(7, (k) => S(ball(0.42, 8, 6), { c: top, r: 0.6 }, k ? Math.cos((k / 6) * TAU) * 1.7 : 0, k ? 18.28 : 18.62, k ? Math.sin((k / 6) * TAU) * 1.7 : 0))];
export const cube = (x, y, z, t = 0, s = 2) => S(rbox(s, s, s, 0.22, 2), { c: 0xfffdf8, r: 0.6, g: 'sugar' }, x, y, z, 0, t);
const sugarbowl = () => [S(dense([[0, 0], [7, 0], [7.6, 1], [11.4, 5], [12, 10], [12.6, 11.4], [11.6, 11.2], [10.8, 5.6], [0, 3]], 0.5, 60), { ...CHINA, c: banded(0xf5f1e6, [[6.5, 8.4, COBALT]]) }), range(16, (k) => cube(Math.cos(k * 2.4) * (k < 10 ? 6.5 : 2.6), k < 10 ? 9.6 : 11.8, Math.sin(k * 2.4) * (k < 10 ? 6.5 : 2.6), k, 3.4))];
const bottle = () => [S(lathe([[0, 0], [11, 0], [12, 1.4], [12, 26], [10.6, 32], [6.4, 39], [6, 44], [6.6, 45], [6.6, 46.4], [5.6, 46.4]], 56), { c: (x, y) => (y > 36 ? 0xd4e6e6 : 0xf8f4ea), r: 0.1 }), S(rod(6.7, 2.4, 6.4, 40), { c: 0xd8362a, m: 0.4, r: 0.35 }, 0, 46.8, 0)];

export const KINDS = { fork, knife, toaster: toasterBody, mug, butter, teapot, honey, jam, vase, salt: () => shaker(0xf5f1e6, 0x33343a), pepper: () => shaker(0x2f3440, 0xf5f1e6), sugarbowl, bottle };

/* ---------- Things you can hit ---------- */
export const props = {
  sugar: () => join(cube(0, 1, -1.15, 0.1), cube(0.1, 1, 1.15, -0.12), cube(0, 3, 0, 0.35)),
  berries: () => join([[0, 0, 0], [1.2, 0, 0.7], [-0.6, 0, 1.3], [0.4, 0, -1.3], [0.3, 1.15, 0.2]].map(([x, y, z], k) => [S(ball(0.82, 16, 12), { c: 0x3b4a9c, r: 0.55 }, x, 0.8 + y, z), S(ring(0.26, 0.09, 8, 5).rotateX(HALF), { c: 0x232a5c, r: 0.8 }, x, 1.58 + y, z)])),
  biscuits: () => join(range(4, (k) => [S(rod(1.75, 0.62, 1.75, 26), { c: (x, y, z) => (Math.hypot(x, z) > 1.5 ? 0xb87432 : 0xe2ab62), r: 0.88, g: 'crumb' }, Math.sin(k * 2) * 0.16, 0.36 + k * 0.8, Math.cos(k * 3) * 0.16), k < 3 && S(rod(1.5, 0.22, 1.5, 22), { c: 0xfff1dc, r: 0.6 }, 0, 0.76 + k * 0.8, 0)].filter(Boolean))),
  blocks: () => join([[0, 1, -1.15, 0.1, 0xe0202a], [0.1, 1, 1.15, -0.12, 0x2c6fb0], [0, 3, 0, 0.35, 0xffc21e]].map(([x, y, z, t, c]) => S(rbox(2, 2, 2, 0.26, 3), { c, r: 0.45 }, x, y, z, 0, t))),
  hoops: () => S(ring(0.9, 0.42, 20, 10).rotateY(HALF), { c: 0xe2a24a, r: 0.9, g: 'crumb' }, 0, 1.3, 0),
};
export const breaks = {
  blocks: [9, [0xe0202a, 0x2c6fb0, 0xffc21e, 0x2c8f5a], [1.5, 1.5, 1.5]], sugar: [16, [0xffffff, 0xf4efe4, 0xe9e2d2], [0.85, 0.85, 0.85]], berries: [10, [0x3b4a9c, 0x4c3a86, 0x2c3a80], [0.75, 0.75, 0.75], 'ball'], biscuits: [16, [0xe2ab62, 0xb87432, 0xfff1dc], [1.1, 0.32, 0.8]],
  hoops: [3, [0xe2a24a, 0xecb765], [0.9, 0.9, 0.9], 'hoop'], toast: [20, [0xe6b264, 0xb87432, 0x8a4a1c, 0xf0cd8e], [1.7, 0.45, 1.3]],
};
export const bits = { hoop: () => S(ring(0.62, 0.3, 14, 8).rotateX(HALF), { c: 0xffffff, r: 0.9, g: 'crumb' }), ball: () => S(ball(0.5, 10, 8), { c: 0xffffff, r: 0.5 }) };

// An ant hurrying off with a crumb
export function ant() {
  const B = { c: 0x3a1a10, r: 0.25 }, leg = (s, z, t) => S(tube([[s * 0.25, 0.62, z], [s * 0.85, 0.95, z + t * 0.3], [s * 1.25, 0.05, z + t * 0.7]], 0.06, 6, 4), B);
  return join(S(ball(0.58, 14, 10).scale(0.85, 0.8, 1.2), B, 0, 0.68, -0.95), S(ball(0.36, 12, 8).scale(0.85, 0.9, 1.25), B, 0, 0.66, 0), S(ball(0.44, 12, 9), B, 0, 0.78, 0.78), ...[-1, 1].flatMap((s) => [leg(s, 0.25, 0.9), leg(s, 0, 0), leg(s, -0.25, -0.9), S(tube([[s * 0.15, 1.05, 0.95], [s * 0.4, 1.5, 1.3], [s * 0.6, 1.35, 1.75]], 0.05, 6, 4), B), S(ball(0.12, 8, 6), { c: 0xffffff, r: 0.2 }, s * 0.24, 0.98, 1.1)]), S(new THREE.DodecahedronGeometry(0.62, 0), { c: 0xecc27c, r: 0.95 }, 0, 1.72, -0.35, 0.4, 0.8));
}

export const orange = () => join(S(ball(1, 48, 32), { c: 0xff8410, r: 0.48, g: 'peel' }), S(rod(0.09, 0.05, 0.07, 10), { c: 0x3c5a24, r: 0.8 }, 0, 0.99, 0), S(ball(1, 14, 10).scale(0.34, 0.03, 0.16), { c: 0x4f8f34, r: 0.5 }, 0.26, 1.04, 0, 0, 0.4, 0.12));

// The crowd: boiled eggs in egg cups with knitted hats
export function eggPeople() {
  const arm = (g, a) => { g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(a), 1)); return g; }, P = (g, x, y, z, a = 0) => { g.translate(x, y, z); for (const k of ['uv']) g.deleteAttribute(k); return arm(g, a); };
  const J = (...l) => join(...l), egg = lathe([[0, 0], [0.42, 0.06], [0.64, 0.36], [0.68, 0.7], [0.58, 1.12], [0.36, 1.42], [0, 1.56]], 18);
  return {
    shirt: J(P(lathe([[0, 0], [0.5, 0], [0.42, 0.14], [0.2, 0.3], [0.24, 0.42], [0.62, 0.62], [0.74, 0.98], [0.66, 0.98], [0.4, 0.7]], 16), 0, 0, 0), P(ball(0.56, 16, 8).scale(1, 0.95, 1), 0, 1.76, 0), P(ring(0.52, 0.12, 16, 6).rotateX(HALF), 0, 1.68, 0), P(ball(0.2, 10, 8), 0, 2.4, 0)),
    skin: J(P(egg, 0, 0.58, 0), ...[-1, 1].flatMap((s) => [P(pill(0.1, 0.44, 7).rotateZ(-s * 0.7), s * 0.82, 1.5, 0, 1), P(ball(0.16, 8, 6), s * 1.02, 1.76, 0, 1)])),
    dark: J(...[-1, 1].map((s) => P(ball(0.09, 8, 6).scale(1, 1.4, 0.6), s * 0.2, 1.42, 0.58)), P(ring(0.16, 0.035, 10, 5, Math.PI).rotateZ(Math.PI), 0, 1.24, 0.65)),
  };
}
export const crowdColors = { skin: [0xf6e6cf, 0xe8c39a, 0xd9a678, 0xfaf3e6, 0xc98f62], dark: [0x2a1a14] };

/* ---------- Printed things ---------- */
const font = (g, size, style = 'italic 700') => { g.font = `${style} ${size}px "Barlow Condensed", sans-serif`; };
function burst(g, x, y, r1, r2, n, fill) { g.fillStyle = fill; g.beginPath(); for (let k = 0; k < n * 2; k++) { const a = (k / n) * Math.PI, r = k % 2 ? r1 : r2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
const hoopArt = (g, x, y, r, c = '#e2a24a') => { g.lineWidth = r * 0.72; g.strokeStyle = '#8a4a1c'; g.beginPath(); g.arc(x, y + r * 0.1, r, 0, 7); g.stroke(); g.lineWidth = r * 0.6; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = r * 0.12; g.strokeStyle = 'rgba(255,240,205,.75)'; g.beginPath(); g.arc(x - r * 0.08, y - r * 0.1, r * 1.05, 3.4, 4.9); g.stroke(); };

export function cerealBox(W = 34, H = 57, D = 14) {
  const face = (front) => picture(720, 1207, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#ffcf1e'); sky.addColorStop(1, '#ff8a14'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    if (front) {
      burst(g, w / 2, 720, 330, 900, 22, 'rgba(255,255,255,.2)');
      g.save(); g.translate(w / 2, 190); g.rotate(-0.07); g.textAlign = 'center'; font(g, 236); g.lineJoin = 'round'; g.lineWidth = 46; g.strokeStyle = '#17171a'; g.strokeText('TURBO', 0, 60); g.strokeText('HOOPS', 8, 250); g.fillStyle = '#e0202a'; g.fillText('TURBO', 0, 60); g.fillStyle = '#f6f4ee'; g.fillText('HOOPS', 8, 250); g.restore();
      // A bowl with a splash of milk
      g.fillStyle = '#fffaf0'; g.beginPath(); for (let k = 0; k <= 40; k++) { const a = Math.PI + (k / 40) * Math.PI; g.lineTo(w / 2 + Math.cos(a) * 300, 820 + Math.sin(a) * (90 + (k % 4 === 2 ? 95 : k % 2 ? 30 : 0))); } g.fill();
      g.fillStyle = '#1f9a94'; g.beginPath(); g.ellipse(w / 2, 820, 300, 60, 0, 0, Math.PI); g.bezierCurveTo(80, 1090, 640, 1090, 660, 820); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(w / 2, 820, 286, 56, 0, 0, 7); g.fill();
      for (let k = 0; k < 24; k++) { const a = k * 2.4, r = 52 * Math.sqrt(k); hoopArt(g, w / 2 + Math.cos(a) * r, 812 + Math.sin(a) * r * 0.2, 27, k % 3 ? '#e2a24a' : '#d9622f'); }
      for (const [x, y, r] of [[120, 640, 40], [600, 600, 46], [640, 720, 30], [90, 760, 28], [360, 560, 36]]) hoopArt(g, x, y, r);
      burst(g, 585, 1080, 84, 112, 14, '#e0202a'); g.fillStyle = '#fff'; g.textAlign = 'center'; font(g, 52); g.save(); g.translate(585, 1078); g.rotate(-0.15); g.fillText('ZERO', 0, -4); g.fillText('BRAKES', 0, 40); g.restore();
      g.fillStyle = '#17171a'; font(g, 54); g.textAlign = 'left'; g.fillText('Part of a complete', 44, 1100); g.fillText('racing start', 44, 1156);
    } else {
      g.fillStyle = '#e3d7bb'; g.fillRect(40, 40, w - 80, h - 80); g.fillStyle = '#17171a'; g.textAlign = 'center'; font(g, 104); g.fillText('Find the way', w / 2, 150); g.fillText('to the finish', w / 2, 244);
      g.lineWidth = 60; g.strokeStyle = '#17171a'; g.lineJoin = 'round'; g.lineCap = 'round'; const p = [[130, 360], [560, 360], [560, 520], [180, 520], [180, 700], [420, 700], [420, 840], [150, 840], [150, 980], [580, 980], [580, 680]]; const go = () => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }; go(); g.lineWidth = 6; g.strokeStyle = '#ffce3a'; g.setLineDash([22, 20]); go(); g.setLineDash([]);
      for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) { g.fillStyle = (a + b) % 2 ? '#17171a' : '#f6f4ee'; g.fillRect(530 + a * 20, 620 + b * 20, 20, 20); } hoopArt(g, 130, 360, 34); g.fillStyle = '#e0202a'; font(g, 66); g.fillText('Do not read while driving', w / 2, 1110);
    }
  });
  const edge = (a, b, draw) => picture(a, b, (g, w, h) => { g.fillStyle = '#e0202a'; g.fillRect(0, 0, w, h); draw?.(g, w, h); });
  const side = edge(296, 1207, (g, w, h) => { g.fillStyle = '#fff6e0'; g.fillRect(28, 420, w - 56, 560); g.fillStyle = '#17171a'; font(g, 58); g.fillText('Each bowl', 48, 490); font(g, 40, '500'); ['Speed', 'Grip', 'Drift', 'Crunch', 'Patience'].forEach((t, k) => { g.fillText(t, 48, 566 + k * 70); g.textAlign = 'right'; g.fillText(['110%', '90%', '200%', 'Lots', '0%'][k], w - 48, 566 + k * 70); g.textAlign = 'left'; g.fillRect(48, 584 + k * 70, w - 96, 3); }); g.save(); g.translate(w / 2 + 40, 380); g.rotate(-HALF); g.fillStyle = '#fff'; font(g, 128); g.fillText('TURBO', 0, 0); g.restore(); });
  const top = edge(720, 296, (g, w, h) => { g.fillStyle = '#c0151e'; g.fillRect(0, h / 2 - 3, w, 6); g.fillStyle = '#fff'; font(g, 60); g.textAlign = 'center'; g.fillText('Open at speed', w / 2, h / 2 - 40); });
  const M = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.5, envMapIntensity: 0.4 }), m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [M(side), M(side), M(top), M(top), M(face(true)), M(face(false))]);
  m.castShadow = m.receiveShadow = true; return m;
}

/* ---------- The cat ---------- */
export function catParts() {
  const stripe = (x, y, z) => { const s = Math.sin(Math.abs(x) * 0.9 + z * 0.12 + y * 0.32) + Math.sin(y * 0.8 + z * 0.35); return y < -4 && z > 6 ? 0xfaeedd : s > 0.95 ? 0xb4581a : 0xe8923c; }, F = (c) => ({ c, r: 0.95, g: 'fur' }), PINK = { c: 0xe88a86, r: 0.6 };
  const head = [S(ball(14.5, 56, 40).scale(1.08, 0.92, 0.95), F(stripe)), S(ball(5.4, 30, 20).scale(1.05, 0.8, 0.75), F(0xfdf3e4), -4, -4.6, 11.6), S(ball(5.4, 30, 20).scale(1.05, 0.8, 0.75), F(0xfdf3e4), 4, -4.6, 11.6), S(ball(1.7, 18, 12).scale(1.25, 0.8, 0.8), PINK, 0, -1.6, 15.6)];
  for (const s of [-1, 1]) { const ear = new THREE.ConeGeometry(5.6, 11, 24).scale(1, 1, 0.55), inn = new THREE.ConeGeometry(3.7, 7.6, 20).scale(1, 1, 0.4); head.push(S(ear, F(0xdb8330), s * 9, 14.6, -1, 0, 0, -s * 0.34), S(inn, PINK, s * 8.9, 13.4, 1.4, 0, 0, -s * 0.34)); for (let k = 0; k < 3; k++) head.push(S(tube([[s * 7, -4 + k * 1.3, 13], [s * 15, -4.5 + k * 2.4, 14], [s * 24, -7 + k * 3.8, 11]], 0.13, 10, 4), { c: 0xffffff, r: 0.4 })); }
  const eye = [S(ball(4.1, 28, 20).scale(1, 1.02, 0.6), { c: 0xb9d84a, r: 0.08, e: GLOW.inner })], pupil = [S(ball(2.1, 20, 14).scale(0.8, 1.35, 0.4), { c: 0x0a0a0c, r: 0.05 }), S(ball(0.62, 10, 8), { c: 0xffffff, r: 0.2, e: GLOW.inner }, 0.9, 1.5, 0.75)];
  const body = [S(ball(20, 40, 30).scale(0.92, 1.35, 1), F(stripe), 0, -34, -13)], paw = [S(ball(4.6, 26, 18).scale(1, 0.72, 1.35), F(0xfdf3e4)), S(pill(4, 14, 18).rotateX(HALF), F(0xe8923c), 0, -0.6, -8), ...[-1.6, 1.6].map((x) => S(rbox(0.3, 1.4, 2.4, 0.12, 2), { c: 0xb98a5a, r: 0.9 }, x, 0.9, 5))];
  const tail = [S(tube([[0, -44, -26], [12, -40, -36], [20, -20, -38], [18, 2, -34], [24, 12, -32]], 3.3, 40, 14), F((x, y) => (y > 8 ? 0xfdf3e4 : Math.sin(y * 0.6) > 0.4 ? 0xb4581a : 0xe8923c)))];
  return { head: join(head), eye: join(eye), pupil: join(pupil), body: join(body), paw: join(paw), tail: join(tail) };
}

export function chair() {
  const W = { c: 0xb57b45, r: 0.5, g: 'wood' }, out = [S(rbox(92, 6, 88, 2.6, 4), W, 0, 0, 0), ...range(7, (k) => S(rbox(12.2, 7, 80, 2.6, 4), { c: k % 2 ? 0xe9e1cd : 0x3f6fa8, r: 0.95, g: 'fur' }, (k - 3) * 11.9, 6, 0))];
  for (const x of [-40, 40]) for (const z of [-38, 38]) out.push(S(rod(3, 62, 3.6, 16), W, x, -32, z)); for (const z of [-38, 38]) out.push(S(rod(3.2, 92, 2.6, 18), W, 46, 44, z, 0, 0, -0.1)); for (const y of [36, 56, 78]) out.push(S(rbox(3, 11, 78, 1.3, 3), W, 46 + (y - 44) * 0.1, y, 0, 0, 0, -0.1)); return out;
}
