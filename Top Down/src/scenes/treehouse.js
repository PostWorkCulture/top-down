// Draws the Treehouse: an autumn wood in low sun, a plank road on tall posts that winds up round one enormous old oak, and at the top a treehouse
// with its lamps on, looking straight down at the forest floor. The land itself comes from country.js.
import * as THREE from 'three';
import { country } from './country.js';
import { shape as S, ball, rbox, rod, ring, tube, range, put, curvy, TAU } from '../shapes.js';
import { autumn } from '../plants.js';
import { trestle } from '../trestle.js';
import { GLOW } from '../light.js';

export const look = { room: 'sky', background: 0xb98a55, exposure: 1.32, env: 0.24, sunDir: [-0.7, 0.8, -0.42], hemi: [0xd6e2ff, 0x9a6b3a, 0.78], sun: [0xffd9a0, 3.1] };
const PLANK = { c: 0x9a6c44, r: 0.88, g: 'wood' }, DARK = { c: 0x5f4129, r: 0.9, g: 'wood' }, PALE = { c: 0xc39a68, r: 0.85, g: 'wood' }, ROOF = { c: 0x6a4630, r: 0.95, g: 'wood' }, LIT = { c: 0xffc270, e: GLOW.sign }, LAMP = { c: 0xffc878, e: GLOW.lamp }, ROPE = { c: 0xc9b083, r: 1 }, RED = { c: 0xb23a2c, r: 0.6 };
const OAK = { x: 386, z: -90, r: 19, h: 68 };

const bark = (x, y, z) => { const a = Math.atan2(z, x), q = Math.sin(a * 17 + Math.sin(y * 0.16) * 2.4) * 0.5 + Math.sin(a * 31 + y * 0.09) * 0.3; return q > 0.15 ? 0x7d5f45 : q > -0.35 ? 0x674c37 : 0x4b3627; };
// The trunk: wide at the foot, where it spreads into roots, ridged all the way up, and broken off level at the top long ago
function trunk() {
  const { r, h } = OAK, g = curvy([[r * 1.7, -5], [r * 1.42, 1], [r * 1.12, 8], [r * 0.98, 18], [r * 0.92, 34], [r * 0.95, 52], [r * 1.08, 66], [r * 1.12, h], [r * 1.02, h + 1.4], [0.05, h + 1.6]], 60, 96), A = g.attributes.position;
  for (let k = 0; k < A.count; k++) { const x = A.getX(k), y = A.getY(k), z = A.getZ(k), a = Math.atan2(z, x), low = Math.max(0, 1 - y / 13), q = 1 + (0.05 * Math.sin(a * 17 + Math.sin(y * 0.16) * 2.4) + 0.03 * Math.sin(a * 31 + y * 0.09)) * (y > h + 0.5 ? 0 : 1) + low * low * 0.34 * Math.max(0, Math.sin(a * 6 + 0.7)) ** 1.5; A.setXYZ(k, x * q, y, z * q); }
  g.computeVertexNormals(); return [S(g, { c: bark, r: 0.95 })];
}
const limb = (P, r0, r1) => { const g = tube(P, 1, 26, 12), A = g.attributes.position, C = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), c = new THREE.Vector3(), U = 13; for (let k = 0; k < A.count; k++) { const t = Math.floor(k / U) / 26, r = r0 + (r1 - r0) * t; C.getPointAt(Math.min(1, t), c); A.setXYZ(k, c.x + (A.getX(k) - c.x) * r, c.y + (A.getY(k) - c.y) * r, c.z + (A.getZ(k) - c.z) * r); } g.computeVertexNormals(); return S(g, { c: (x, y, z) => (Math.sin(x * 1.9 + z * 1.4 + y * 0.6) > 0.1 ? 0x7d5f45 : 0x5d4431), r: 0.95 }); };
// The house: a deck on the broken top, one big room with a steep roof, a smaller one leaning on it, a look-out with a flag, and lamps
const house = () => { const roof = (w, d, x, y, z, tall = 0.72) => [-1, 1].map((s) => S(rbox(w * 0.66, 0.9, d + 3, 0.2, 1), ROOF, x + s * w * 0.27, y, z, 0, 0, -s * tall)); const deck = [
  S(rod(27, 1.4, 27, 40), PLANK, 0, 0.4, 2), S(rod(27.5, 0.6, 27.5, 40), DARK, 0, -0.5, 2), ...range(26, (k) => { const a = (k / 26) * TAU; return S(rod(0.28, 4, 0.28, 7), DARK, Math.cos(a) * 26.2, 2.8, 2 + Math.sin(a) * 26.2); }), S(ring(26.2, 0.24, 80, 6), ROPE, 0, 4.2, 2, Math.PI / 2), S(ring(26.2, 0.18, 80, 6), ROPE, 0, 2.7, 2, Math.PI / 2),
  S(rbox(20, 11, 15, 0.3, 1), PLANK, -3, 6.4, -3), ...range(6, (k) => S(rbox(0.5, 11.2, 15.3, 0.1, 1), DARK, -12.6 + k * 3.85, 6.4, -3)), S(rbox(10.5, 7, 14.6, 0.2, 1), PALE, -3, 13.6, -3, 0, 0, 0), ...roof(22, 16, -3, 15.6, -3), S(rbox(1.4, 1, 20, 0.3, 1), DARK, -3, 20.6, -3),
  S(rbox(10, 8, 10, 0.3, 1), PALE, 12.4, 5, -4), ...roof(12.6, 11, 12.4, 11.4, -4, 0.6), S(rbox(2.4, 9, 2.4, 0.2, 1), { c: 0x8d8378, r: 0.95, g: 'crumb' }, -8, 19, -7), // chimney
  ...[-8, 2].map((x) => S(rbox(3.6, 3.6, 0.4, 0.1, 1), LIT, x, 7.4, 4.7)), ...[-8, 2].flatMap((x) => [S(rbox(4.4, 0.5, 0.7, 0.1, 1), DARK, x, 9.5, 4.8), S(rbox(4.4, 0.5, 0.7, 0.1, 1), DARK, x, 5.3, 4.8), S(rbox(0.35, 3.8, 0.6, 0.05, 1), DARK, x, 7.4, 4.8), S(rbox(3.8, 0.35, 0.6, 0.05, 1), DARK, x, 7.4, 4.8)]), S(rbox(3.6, 7, 0.4, 0.1, 1), DARK, -3, 4.6, 4.7), S(ball(0.25, 8, 6), { c: 0xd9a94c, r: 0.3, m: 0.6 }, -1.8, 4.6, 5), S(rod(1.7, 0.4, 1.7, 24), LIT, -3, 14, 4.5, Math.PI / 2), S(ring(1.8, 0.3, 24, 6), DARK, -3, 14, 4.7), S(rbox(3, 2.8, 0.4, 0.1, 1), LIT, 12.4, 5.6, 1.1),
  ...range(9, (k) => { const a = 0.25 + (k / 8) * (Math.PI - 0.5); return S(ball(0.55, 10, 8), LAMP, Math.cos(a) * 26.2, 4.9, 2 + Math.sin(a) * 26.2); })]; return deck; };
const toadstool = (Q) => { const R = Q.r; return [S(curvy([[R * 0.62, -1], [R * 0.5, 2], [R * 0.44, Q.h * 0.5], [R * 0.5, Q.h * 0.72]], 16, 28), { c: 0xe8dcc4, r: 0.85 }), S(curvy([[R * 1.24, Q.h * 0.62], [R * 1.3, Q.h * 0.72], [R * 1.08, Q.h * 0.95], [R * 0.6, Q.h * 1.12], [0.05, Q.h * 1.18]], 24, 40), { c: 0xb5301f, r: 0.5 }), S(rod(R * 1.22, 0.4, R * 1.24, 40), { c: 0xd9c8a4, r: 0.95 }, 0, Q.h * 0.62, 0), ...range(13, (k) => { const a = k * 2.4, d = R * (0.25 + 0.75 * Math.sqrt((k + 0.5) / 13)), y = Q.h * (1.17 - 0.38 * (d / (R * 1.25)) ** 2.4); return S(ball(R * (0.1 + (k % 3) * 0.035), 12, 8).scale(1, 0.4, 1), { c: 0xf0e6d2, r: 0.8 }, Math.cos(a) * d, y, Math.sin(a) * d); })]; };

export const build = (ctx) => country(ctx, {
  look, solids: { toadstool },
  road: { kerb: [0x6e5138, 0x6e5138], solid: true, cap: 0xb48a5c, wall: [0x54392a, 0x916640], side: 0x7d5a3c, bar: 0x6a4d34, line: 0x8d7455, planks: { size: 1.7, on: 'bridge', c: [[0.2, 0.118, 0.055], [0.42, 0.27, 0.145]] }, road: [[0.12, 0.083, 0.052], [0.165, 0.116, 0.074]], dust: [0.05, 0.03, 0.012] },
  nature: { kinds: autumn, woods: 0.6, under: 0.25, near: 76, view: 1.05, poles: false, flowers: false, piers: false, stones: [0x8d8272, 0x756b5e, 0xa2978a, 0x66604f],
    grass: [[0.05, 0.036, 0.008], [0.16, 0.12, 0.018], [0.25, 0.17, 0.03], [0.42, 0.29, 0.06], [0.55, 0.36, 0.08], [0.34, 0.26, 0.06]],
    pick: (r, snowy, warm) => { const p = r(), s = 1 + r() * 0.65; void warm; return p < 0.55 ? [r() < 0.5 ? 'goldA' : 'goldB', s, 9] : p < 0.93 ? [r() < 0.5 ? 'rustA' : 'rustB', s, 9] : ['redA', s, 9]; } },
  extra(stage, terrain) {
    const { T, group, height, uniforms } = stage, out = [], y0 = height(OAK.x, OAK.z); trestle(stage, { every: 15, level: 17, thick: 1.5, splay: 0.09, brace: 1, sides: true, c: [0xa87c52, 0x5a4636], deep: 60 });
    const tree = stage.add([...trunk(), ...[[0.3, 40, 30, 50], [1.35, 34, 30, 46], [2.5, 44, 34, 54], [3.6, 36, 32, 48], [4.7, 50, 28, 56], [5.6, 30, 32, 42]].map(([a, y, len, top]) => { const c = Math.cos(a), s = Math.sin(a); return limb([[c * 12, y, s * 12], [c * 26, y + 5, s * 26], [c * (18 + len * 0.6), y + 6, s * (18 + len * 0.6)], [c * (18 + len), top, s * (18 + len)]], 4.4, 1.3); })]); tree.position.set(OAK.x, y0, OAK.z); out.push([OAK.x, OAK.z, 34]);
    const home = stage.add(house()); home.position.set(OAK.x, y0 + OAK.h + 1.2, OAK.z + 8);
    { // leaves on its branches, all of them lower than the road that passes above
      const K = autumn(uniforms), kinds = [K.goldA, K.rustA, K.goldB, K.redA], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Z = new THREE.Vector3(), list = [[], [], [], []], r = stage.r, fits = (x, y, z, s) => { for (let i = 0; i < T.n; i += 3) if (Math.abs(T.x[i] - x) < 28 && Math.abs(T.z[i] - z) < 34 && T.y[i] < y + s * 7 + 5) return false; return true; }, leaf = (k, x, y, z, s) => { if (fits(x, y, z, s)) list[k].push([x, y, z, s, r() * 6]); };
      for (const [q, [a, y, len, top]] of [[0.3, 40, 30, 50], [1.35, 34, 30, 46], [2.5, 44, 34, 54], [3.6, 36, 32, 48], [4.7, 50, 28, 56], [5.6, 30, 32, 42]].entries()) for (let k = 0; k < 7; k++) { const f = 0.55 + k * 0.075, d = 18 + len * f, b = a + (r() - 0.5) * 0.8; leaf((q + k) % 4, OAK.x + Math.cos(b) * d, y0 + y + (top - y) * f - 10 + (r() - 0.5) * 6, OAK.z + Math.sin(b) * d, 1.7 + r() * 0.9); }
      for (let k = 0; k < 34; k++) { const a = r() * TAU, d = 24 + r() * 30; leaf(k % 4, OAK.x + Math.cos(a) * d, y0 + 14 + r() * 16, OAK.z + Math.sin(a) * d, 1.8 + r() * 0.9); }
      list.forEach((l, k) => { const m = new THREE.InstancedMesh(kinds[k].leaves, kinds[k].mat, l.length); l.forEach(([x, y, z, s, t], j) => m.setMatrixAt(j, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, t, 0)), Z.setScalar(s)))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); });
    }
    return out;
  },
});
