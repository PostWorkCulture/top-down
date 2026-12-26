// Draws the snow pass: deep snow, dark firs with white on them, a few wooden houses, and a cable car that goes up and down beside the road, never over it.
// The land itself comes from country.js.
import * as THREE from 'three';
import { country } from './country.js';
import { shape as S, ball, rbox, rod, range, join, put } from '../shapes.js';
import { pond, iceMaterial } from './island-course.js';
import { ribbon } from '../side-looks.js';
import { treeKinds, leafMaterial } from '../foliage.js';
import { leafTexture } from '../paint.js';
import { GLOW } from '../light.js';

export const look = { room: 'sky', background: 0xa9c3de, exposure: 0.92, env: 0.24, sunDir: [-0.66, 0.74, -0.46], hemi: [0xc9deff, 0x9db4d6, 0.8], sun: [0xffe9cf, 2.7] };
const SNOW = { c: 0xf2f6fd, r: 0.75 }, WOOD = { c: 0x7a4a2c, r: 0.85, g: 'wood' }, DARK = { c: 0x4c2f1f, r: 0.85, g: 'wood' }, STEEL = { c: 0x565e6b, r: 0.5, m: 0.4 }, RED = { c: 0xc8262c, r: 0.35 }, GLASS = { c: 0x1d2a3a, r: 0.12 }, LIT = { c: 0xffc978, e: GLOW.sign };

const firs = (uniforms) => { const K = treeKinds(uniforms), mat = leafMaterial(leafTexture({ dark: [14, 52, 58], mid: [70, 122, 124], light: [240, 247, 255], seed: 14, needle: true }), uniforms); return { firA: { ...K.pineA, mat }, firB: { ...K.pineB, mat } }; };
// A wooden house under a thick roof of snow, front towards the camera
const house = (w = 13, d = 11) => { const roof = (s) => S(rbox(w * 0.68, 1.5, d + 4, 0.6, 3), SNOW, s * w * 0.27, 9.4, 0, 0, 0, -s * 0.62), eave = (s) => S(rbox(w * 0.7, 0.5, d + 3, 0.15, 1), DARK, s * w * 0.27, 8.6, 0, 0, 0, -s * 0.62); return [
  S(rbox(w, 3.2, d, 0.2, 1), { c: 0xb9bcc4, r: 0.95, g: 'crumb' }, 0, 1, 0), S(rbox(w * 0.96, 5.4, d * 0.96, 0.2, 1), WOOD, 0, 5, 0), S(rbox(w * 0.5, 4, d * 0.95, 0.2, 1), WOOD, 0, 8, 0), eave(1), eave(-1), roof(1), roof(-1), S(rbox(1.7, 4.4, 1.7, 0.2, 1), { c: 0x9a9da6, r: 0.95, g: 'crumb' }, w * 0.24, 11.6, -d * 0.2), S(rbox(2.1, 0.7, 2.1, 0.3, 2), SNOW, w * 0.24, 14, -d * 0.2),
  ...[-1, 1].flatMap((s) => [S(rbox(2.1, 2, 0.3, 0.1, 1), LIT, s * w * 0.28, 5.2, d * 0.49), S(rbox(2.7, 0.4, 0.8, 0.1, 1), SNOW, s * w * 0.28, 4, d * 0.51)]), S(rbox(2, 3.2, 0.3, 0.1, 1), DARK, 0, 4.2, d * 0.49), S(rbox(1.8, 1.6, 0.3, 0.1, 1), LIT, 0, 8.4, d * 0.485)]; };
const cabin = () => join(S(rbox(4, 3, 3, 0.7, 3), RED, 0, -4.4, 0), S(rbox(4.06, 1.2, 3.06, 0.3, 2), GLASS, 0, -4, 0), S(rbox(3.5, 0.5, 2.6, 0.25, 2), SNOW, 0, -2.8, 0), S(rod(0.13, 2.6, 0.13, 8), STEEL, 0, -1.4, 0), S(rbox(1.1, 0.35, 0.35, 0.1, 1), STEEL, 0, 0, 0));

// A red hut on a rock in the frozen lake, with its lamp on
const hut = (Q) => [S(ball(Q.r * 1.05, 24, 14).scale(1, 0.34, 1), { c: 0x4e5663, r: 0.95, g: 'crumb' }, 0, 0.2, 0), S(ball(Q.r * 0.96, 24, 14).scale(1, 0.3, 1), SNOW, 0, 1, 0), S(rbox(6.6, 4.6, 5.6, 0.15, 1), { c: 0xa8262a, r: 0.75, g: 'wood' }, 0, 5, -0.6),
  ...[-1, 1].flatMap((s) => [S(rbox(0.5, 4.8, 0.5, 0.1, 1), { c: 0xf0eee8, r: 0.7 }, s * 3.2, 5, 2.2), S(rbox(4.9, 0.9, 7.6, 0.4, 3), SNOW, s * 1.9, 8.3, -0.6, 0, 0, -s * 0.62)]), S(rbox(1.7, 1.6, 0.2, 0.06, 1), LIT, -1.5, 5.4, 2.24), S(rbox(1.5, 2.8, 0.2, 0.06, 1), DARK, 1.4, 4.4, 2.24), S(rbox(1, 2.6, 1, 0.1, 1), { c: 0x9a9da6, r: 0.95, g: 'crumb' }, 1.9, 9.8, -1.8), S(rbox(1.3, 0.5, 1.3, 0.2, 2), SNOW, 1.9, 11.2, -1.8)];

export const build = (ctx) => country(ctx, {
  look, solids: { hut, stone: (Q) => [S(ball(Q.r * 1.12, 18, 12).scale(1, (Q.h / Q.r) * 0.62, 0.94), { c: 0x4e5663, r: 0.95, g: 'crumb' }, 0, Q.h * 0.22, 0), S(ball(Q.r * 0.66, 18, 12).scale(1, 0.4, 0.94), SNOW, 0, Q.h * 0.86, 0)] },
  road: { kerb: [0x1f5fae, 0xe8edf5], cap: 0xdfe6f0, wall: [0x3b4654, 0x8a95a6], side: 0x8d98aa, bar: 0x767f8d, line: 0xc4ccd8, road: [[0.028, 0.031, 0.039], [0.062, 0.068, 0.082]], dust: [0.06, 0.068, 0.08] },
  nature: { kinds: firs, woods: 1.5, under: 0, poles: false, flowers: false, grass: false, stones: [0x8b93a0, 0x6d7583, 0xa7afbc, 0x5d6470], pick: (r) => [r() < 0.5 ? 'firA' : 'firB', (r() < 0.25 ? 0.6 : 1) * (0.95 + r() * 0.5), 10] },
  extra(stage) {
    const { T, height, group } = stage, out = [], at = (shapes, x, z, turn = 0, drop = 0.8) => { stage.add(put(shapes, x, height(x, z) - drop, z, turn)); out.push([x, z, 10]); };
    at(house(), 262, 246, 0.2); at(house(11, 9), 236, 254, -0.15); at(house(15, 12), 254, -366, 0.05); at(house(11, 9), 392, 190, 0.1); for (const Q of T.spills) group.add(pond(T, Q, stage.noise));
    const ice = iceMaterial(stage.noise); for (const B of T.branches) if (T.map.routes[B.id].look === 'stream') for (const g of ribbon(T, B)) { const m = new THREE.Mesh(g, ice); m.receiveShadow = true; m.renderOrder = 1; group.add(m); }
    // The cable car: two ropes over tall posts, and four red cabins going round
    const A = [476, 84], B = [318, -66], P = [0, 0.3, 0.66, 1].map((f) => { const x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f; return new THREE.Vector3(x, height(x, z) + (f % 1 ? 25 : 12), z); }), line = new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0.2), side = new THREE.Vector3(B[1] - A[1], 0, A[0] - B[0]).normalize().multiplyScalar(3.4), posts = [];
    for (const [k, p] of P.entries()) { const g = height(p.x, p.z), h = p.y - g; out.push([p.x, p.z, 5]); if (k && k < P.length - 1) posts.push(...put([S(rod(1, h + 1, 0.6, 12), STEEL, 0, h / 2 - 0.5, 0), S(rbox(8.4, 0.7, 1, 0.2, 1), STEEL, 0, h, 0)], p.x, g, p.z, -Math.atan2(side.z, side.x))); else posts.push(...put([S(rbox(13, 9, 10, 0.4, 2), WOOD, 0, 3.6, 0), S(rbox(15, 1.4, 12, 0.6, 3), SNOW, 0, 8.6, 0), S(rbox(8, 4, 0.4, 0.1, 1), GLASS, 0, 4.4, 5)], p.x, g - 0.8, p.z, 0)); }
    stage.add(posts); const pts = line.getPoints(60), wire = (s) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => p.clone().addScaledVector(side, s))), new THREE.LineBasicMaterial({ color: 0x2b323d })); group.add(wire(1), wire(-1));
    const shape = cabin(), cabins = range(4, () => stage.add(shape)), v = new THREE.Vector3(); let t = 0; stage.ticks.push((dt) => { t += dt * 0.018; cabins.forEach((c, k) => { const f = (t + k / 4) % 1, up = f < 0.5, q = up ? f * 2 : 2 - f * 2; line.getPoint(0.03 + q * 0.94, v); c.position.copy(v).addScaledVector(side, up ? 1 : -1); c.rotation.z = Math.sin(t * 90 + k * 2) * 0.03; }); });
    return out;
  },
});
