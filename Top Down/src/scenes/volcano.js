// Draws the Volcano: black rock and ash under a smoky evening sky, lava in the crater, in a river and in a lake, and the bones of something enormous
// lying across the road home. The land comes from country.js and the lava from lava.js.
import * as THREE from 'three';
import { country } from './country.js';
import { shape as S, ball, rbox, ring, tube, range, put, TAU } from '../shapes.js';
import { lava } from '../lava.js';
import { sampleOf } from '../track.js';
import { lastLap } from '../shapes.js';

export const look = { room: 'sky', background: 0x4a2c26, exposure: 1.44, mood: 'lamp', env: 0.24, sunDir: [-0.72, 0.7, -0.4], hemi: [0xb8bfe0, 0x9a4a28, 0.85], sun: [0xffcda0, 2.9] };
const BONE = { c: (x, y, z) => (Math.sin(x * 2.1 + z * 1.7) * Math.sin(y * 1.9) > 0.35 ? 0xd2c3a0 : 0xe6dabb), r: 0.75 }, OLD = { c: 0xc4b48f, r: 0.85 }, HOLE = { c: 0x1d1614, r: 1 }, ROCK = { c: 0x3a3230, r: 0.95, g: 'crumb' };

// A tube that is thicker in the middle than at its ends: ribs, horns, teeth
const bone = (P, r0, r1, seg = 26, look = BONE) => { const U = 11, g = tube(P, 1, seg, U - 1), A = g.attributes.position, C = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), c = new THREE.Vector3(); for (let k = 0; k < A.count; k++) { const t = Math.min(1, Math.floor(k / U) / seg), r = r0 + (r1 - r0) * t; C.getPointAt(t, c); A.setXYZ(k, c.x + (A.getX(k) - c.x) * r, c.y + (A.getY(k) - c.y) * r, c.z + (A.getZ(k) - c.z) * r); } g.computeVertexNormals(); return S(g, look); };
// The skull of a great meat eater, jaws open, about 2.4 long for every 1 of r. It looks along +x
const skull = (r) => { const f = (g, L, x, y, z, rx = 0, ry = 0, rz = 0) => S(g, L, x * r, y * r, z * r, rx, ry, rz), out = [
  f(ball(r, 28, 18).scale(0.86, 0.62, 0.74), BONE, -0.55, 0.86, 0), f(rbox(1.7 * r, 0.52 * r, 0.86 * r, 0.2 * r, 4), BONE, 0.55, 0.76, 0, 0, 0, -0.1), f(rbox(1.1 * r, 0.3 * r, 0.6 * r, 0.14 * r, 4), BONE, 0.86, 1, 0, 0, 0, -0.16), f(rbox(0.6 * r, 0.42 * r, 0.78 * r, 0.2 * r, 4), BONE, 1.32, 0.62, 0),
  f(rbox(2 * r, 0.24 * r, 0.7 * r, 0.1 * r, 3), OLD, 0.34, 0.1, 0, 0, 0, 0.06), f(ball(r * 0.42, 16, 10).scale(1, 0.9, 1.5), OLD, -0.68, 0.3, 0)];
  for (const s of [-1, 1]) { out.push(f(ball(r * 0.27, 18, 12).scale(1, 1, 0.5), HOLE, -0.26, 0.98, s * 0.6), f(ball(r * 0.22, 16, 10).scale(1.5, 0.9, 0.5), HOLE, 0.42, 0.84, s * 0.4), f(ball(r * 0.1, 12, 8), HOLE, 1.42, 0.84, s * 0.24), f(rbox(0.6 * r, 0.16 * r, 0.24 * r, 0.07 * r, 3), BONE, -0.22, 1.3, s * 0.48, 0, 0, -0.12)); for (let k = 0; k < 9; k++) { const big = [0.2, 0.26, 0.32, 0.36, 0.3, 0.34, 0.27, 0.22, 0.16][k]; out.push(f(new THREE.ConeGeometry(0.07 * r, big * r, 8).rotateX(Math.PI), { c: 0xf3ead2, r: 0.45 }, 1.5 - k * 0.19, 0.48 - big * 0.4, s * 0.38), f(new THREE.ConeGeometry(0.06 * r, big * 0.7 * r, 8), { c: 0xf3ead2, r: 0.45 }, 1.32 - k * 0.19, 0.2 + big * 0.2, s * 0.32)); } }
  return out; };

export const build = (ctx) => country(ctx, {
  look, lava: true, solids: { skull: (Q) => put(skull(Q.r * 0.86), 0, 0, 0, 2.5) },
  road: { kerb: [0xe6dabb, 0xd65a1e], cap: 0xe6dabb, wall: [0x4b4340, 0xb9aa8a], side: 0x5a504b, bar: 0x8a8077, line: 0xd9cba8, road: [[0.092, 0.085, 0.084], [0.15, 0.138, 0.135]], dust: [0.02, 0.016, 0.014] },
  nature: { woods: 0, under: 0, poles: false, flowers: false, grass: false, stones: [0x3b3432, 0x2c2726, 0x4d4441, 0x231f1f] },
  extra(stage) {
    const { T, group, height, noise, uniforms, r } = stage, out = [], C = T.map.country.craters[0];
    const pool = new THREE.Mesh(new THREE.CircleGeometry(C.r * 1.02, 56).rotateX(-Math.PI / 2), lava(noise, uniforms, { hot: 1.12 })); pool.position.set(C.x, C.floor + 3, C.z); group.add(pool);
    // Ribs over the road, and the back bone along the top of them. A car goes in at the neck and out at the tail
    const a = sampleOf(T, 34.55), len = 62, N = 8, spine = [];
    for (let k = 0; k < N; k++) { const i = T.next(a, Math.round((k / (N - 1)) * len)), f = Math.sin(((k + 1.4) / (N + 1.6)) * Math.PI), top = 11 + f * 7.5, w = 14.5 + f * 2.6, at = (o, y) => [T.x[i] + T.nx[i] * o, T.y[i] + y, T.z[i] + T.nz[i] * o]; spine.push(at(0, top)); for (const s of [-1, 1]) stage.add([bone([at(s * 0.6, top), at(s * w * 0.62, top * 0.96), at(s * w, top * 0.55), at(s * w * 0.98, 1), at(s * w * 0.84, -3)], 0.95, 0.42)]); for (const s of [-1, 1]) out.push([...[at(s * w, 0)].map((p) => [p[0], p[2]])[0], 4]); }
    const j0 = T.next(a, -13), j1 = T.next(a, len + 16), j2 = T.next(a, len + 34), P = [[T.x[j0], T.y[j0] + 9.5, T.z[j0]], ...spine, [T.x[j1], T.y[j1] + 9, T.z[j1] - 5], [T.x[j2], T.y[j2] + 3, T.z[j2] - 15]]; stage.add([bone(P, 1, 0.5, 70)]); const line = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), v = new THREE.Vector3(), t = new THREE.Vector3(); stage.add(range(30, (k) => { line.getPointAt(0.02 + k * 0.0325, v); line.getTangentAt(0.02 + k * 0.0325, t); const big = 1.65 - k * 0.026; return [S(rbox(1.2 * big, 1.5 * big, 1.9 * big, 0.4, 2), BONE, 0, 0, 0, 0, -Math.atan2(t.z, t.x)).translate(v.x, v.y, v.z), S(rbox(0.7 * big, 2.1 * big, 0.4 * big, 0.15, 1), OLD, 0, 1.3 * big, 0, 0, -Math.atan2(t.z, t.x)).translate(v.x, v.y, v.z)]; }).flat());
    // Sparks over the crater, and on the last lap it throws up lumps of fire. They are only for show
    let wait = 0, boil = 0; stage.ticks.push((dt, { focus, fx, race }) => { const far = Math.hypot(focus.x - C.x, focus.z - C.z), last = lastLap(race); boil += ((last ? 1 : 0) - boil) * Math.min(1, dt); if (far > 190) return; wait -= dt; if (wait > 0) return; wait = last ? 0.03 : 0.09; const q = r() * TAU, d = Math.sqrt(r()) * C.r * 0.62, x = C.x + Math.cos(q) * d, z = C.z + Math.sin(q) * d, y = C.floor + 4; if (last) fx.emit('ember', C.x + (x - C.x) * 0.4, y, C.z + (z - C.z) * 0.4, (r() - 0.5) * 78, 24 + r() * 14, (r() - 0.5) * 78, 0.7 + r() * 0.9); else fx.emit('spark', x, y, z, (r() - 0.5) * 12, 9 + r() * 9, (r() - 0.5) * 12, 1.2); });
    // Boulders thrown out long ago
    for (const [x, z, s] of [[110, 40, 4], [180, 70, 3], [560, 70, 4], [420, 100, 3.2], [250, 90, 3.6], [540, -330, 5], [90, -330, 5], [530, -60, 3.4]]) { stage.add([S(ball(s, 14, 10).scale(1.1, 0.8, 0.95), ROCK, 0, 0, 0, 0.2, x)]).position.set(x, height(x, z) + s * 0.3, z); out.push([x, z, s + 1]); }
    return out;
  },
});
