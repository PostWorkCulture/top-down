// Draws the Big dipper: an old wooden rollercoaster painted white, standing on its lattice of legs in the sea at the end of the day, with warm
// bulbs along both edges, a big wheel turning behind it, a helter-skelter on the beach and a row of beach huts. The land and the sea come from country.js.
import * as THREE from 'three';
import { country } from './country.js';
import { shape as S, ball, rbox, rod, ring, tube, range, put, lathe, lastLap, TAU } from '../shapes.js';
import { trestle } from '../trestle.js';
import { GLOW, lit } from '../light.js';

export const look = { room: 'sky', background: 0xd9a27c, exposure: 1.08, env: 0.26, sunDir: [-0.8, 0.62, -0.28], hemi: [0xb9c4ee, 0xc48e72, 0.85], sun: [0xffc48c, 3.1] };
const WHITE = { c: 0xf1ece0, r: 0.7 }, CREAM = { c: 0xe9dcc0, r: 0.8 }, RED = { c: 0xb8332c, r: 0.55 }, NAVY = { c: 0x27405e, r: 0.6 }, WOOD = { c: 0x8a6242, r: 0.9, g: 'wood' }, DARK = { c: 0x33302f, r: 0.8 };

// The helter-skelter: a striped tower that gets narrower, with a slide winding down round it
const slide = (Q) => { const H = Q.h, R = Q.r * 0.62, at = (y) => R * (1 - 0.34 * (y / H)), turns = 2.6, P = range(90, (k) => { const f = k / 89, y = H * 0.8 * (1 - f) + 1, a = f * turns * TAU + 0.6, r = at(y) + 1.7; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const tower = lathe(range(31, (k) => [at((k / 30) * H * 0.86), (k / 30) * H * 0.86]), 32);
  return [S(tower, { c: (x, y, z) => ((Math.floor(((Math.atan2(z, x) / TAU) * 12 + 12 + y * 0.13) % 12) % 2) ? 0xb8332c : 0xf1ece0), r: 0.6 }), S(tube(P, 0.95, 150, 8), { c: 0xe9b44c, r: 0.4 }), S(tube(P.map(([x, y, z]) => { const l = Math.hypot(x, z), q = (l + 1) / l; return [x * q, y + 0.8, z * q]; }), 0.24, 150, 6), WHITE), S(rod(at(H * 0.86) + 1.2, 0.8, at(H * 0.86) + 1.2, 28), WHITE, 0, H * 0.87, 0), ...range(10, (k) => S(rod(0.16, 3.2, 0.16, 6), WHITE, Math.cos((k / 10) * TAU) * at(H * 0.86), H * 0.92, Math.sin((k / 10) * TAU) * at(H * 0.86))), S(rod(at(H) + 1.5, 4.4, 0.1, 28), { c: (x, y, z) => ((Math.floor((Math.atan2(z, x) / TAU) * 12 + 12) % 2) ? 0xb8332c : 0xf1ece0), r: 0.6 }, 0, H * 1.02 + 0.7, 0), S(ball(0.6, 12, 10), { c: 0xe9b44c, r: 0.3, m: 0.4 }, 0, H * 1.1 + 0.8, 0), S(rod(Q.r, 1, Q.r * 0.94, 36), CREAM, 0, 0.3, 0)]; };
const hut = (c) => [S(rbox(6.4, 5.6, 6, 0.1, 1), { c, r: 0.8, g: 'wood' }, 0, 3.4, 0), ...range(3, (k) => S(rbox(0.9, 5.4, 6.1, 0.05, 1), WHITE, -2.2 + k * 2.2, 3.4, 0.02)), ...[-1, 1].map((s) => S(rbox(4.6, 0.5, 7.4, 0.1, 1), WHITE, s * 1.75, 7.3, 0, 0, 0, -s * 0.62)), S(rbox(2.3, 4, 0.2, 0.05, 1), WHITE, 0, 2.8, 3.1)];
// The big wheel, built round its own middle: two rims, spokes, and cabins that stay upright
const wheel = (R) => { const out = []; for (const z of [-1.7, 1.7]) { out.push(S(ring(R, 0.34, 72, 8), WHITE, 0, 0, z), S(ring(R * 0.62, 0.2, 60, 6), WHITE, 0, 0, z)); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI; out.push(S(rbox(R * 2, 0.34, 0.34, 0.05, 1), WHITE, 0, 0, z, 0, 0, a)); } } out.push(S(rod(1.5, 6.4, 1.5, 20), RED, 0, 0, 0, Math.PI / 2)); return out; };
const car = (c) => [S(rbox(3.4, 1.7, 3, 0.5, 3), { c, r: 0.45 }, 0, -2.6, 0), S(rod(2.3, 1, 0.3, 14), WHITE, 0, -0.3, 0), S(rod(0.1, 2.2, 0.1, 6), DARK, 0, -1.4, 0)];

export const build = (ctx) => country(ctx, {
  look, solids: { slide }, models: { legs: true }, // the side roads stand on the same legs
  road: { kerb: [0xb8332c, 0xb8332c], solid: true, cap: 0xf4efe4, wall: [0xb9b2a4, 0xf1ece0], side: 0xe9e2d3, bar: 0x6b4a30, line: 0xe9dcc0, planks: { size: 1.7, c: [[0.2, 0.118, 0.062], [0.37, 0.235, 0.135]] }, road: [[0.05, 0.04, 0.032], [0.09, 0.07, 0.055]], dust: [0.02, 0.016, 0.01] },
  nature: { woods: 0, under: 0, poles: false, flowers: false, grass: false, piers: false, stones: [0xc9b79c, 0xb09c82, 0xd8c8ae, 0x9a8a76] },
  extra(stage) {
    const { T, group, height } = stage, out = []; trestle(stage, { every: 10, level: 14, c: [0xefe9dc, 0x7f9aa6], sides: true });
    { // the big wheel, on a platform of its own out in the sea
      const x = 392, z = -232, R = 27, y = 8, g = new THREE.Group(); g.position.set(x, y + R + 5, z); group.add(g); stage.add([S(rod(20, 1.6, 20, 40), { c: 0xc7a47c, r: 0.9, g: 'wood' }, 0, y, 0), S(rod(20.4, 0.7, 20.4, 40), WHITE, 0, y - 0.9, 0), ...range(14, (k) => S(rod(0.7, 18, 0.7, 8), { c: 0xa9b3b4, r: 0.8 }, Math.cos((k / 14) * TAU) * 17, y - 9, Math.sin((k / 14) * TAU) * 17)), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => { const a = [q * 13, y + 0.6, s * 4.6], b = [0, y + R + 5, s * 3.2]; return S(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], 0.75, 8, 8), WHITE); }))]).position.set(x, 0, z);
      const spin = new THREE.Group(); g.add(spin); stage.add(wheel(R), { parent: spin }); const cabs = range(12, (k) => { const m = stage.add(car([0xb8332c, 0xe9b44c, 0x27405e][k % 3]), { parent: g }); return [m, (k / 12) * TAU]; }), n = 48, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: lit(0xffc27a, GLOW.lamp) }), n), M = new THREE.Matrix4(); for (let k = 0; k < n; k++) bulbs.setMatrixAt(k, M.makeTranslation(Math.cos((k / n) * TAU) * R, Math.sin((k / n) * TAU) * R, 2.2)); spin.add(bulbs); let a = 0;
      stage.ticks.push((dt) => { a += dt * 0.12; spin.rotation.z = a; for (const [m, q] of cabs) m.position.set(Math.cos(q + a) * R, Math.sin(q + a) * R, 0); });
    }
    [0xb8332c, 0x3c6e8f, 0xe9b44c, 0x5f8f7a, 0xc96f4a, 0x27405e].forEach((c, k) => { const x = 452 - k * 9.4, z = 196; stage.add(put(hut(c), x, height(x, z) - 0.4, z, 0)); out.push([x, z, 6]); }); // beach huts beside the promenade
    // Bulbs along both edges of the coaster. On the last lap they run
    const spots = []; let from = 0; for (let i = 0; i < T.n; i++) if (T.bridge[i] && !T.gap[i] && !T.gap[T.next(i, 3)] && !T.gap[T.next(i, -3)] && (i - from >= 11 || !spots.length)) { from = i; for (const s of [-1, 1]) if (!(T.cut[i] & (s > 0 ? 2 : 1))) { const o = s * (10.7 + T.wide[i]); spots.push([T.x[i] + T.nx[i] * o, T.high(i, o) + 2, T.z[i] + T.nz[i] * o]); } }
    const time = { value: 0 }, fast = { value: 0 }, mat = new THREE.MeshBasicMaterial({ color: lit(0xffbe74, GLOW.lamp) }), L = new THREE.InstancedMesh(new THREE.SphereGeometry(0.44, 10, 8), mat, spots.length), M = new THREE.Matrix4();
    mat.onBeforeCompile = (s) => { s.uniforms.uT = time; s.uniforms.uFast = fast; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = float(gl_InstanceID / 2);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK; uniform float uT, uFast;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1., .35 + 1.15 * step(.5, fract(vK * .25 - uT * 1.6)), uFast);'); };
    spots.forEach((p, k) => L.setMatrixAt(k, M.makeTranslation(...p))); L.computeBoundingSphere(); group.add(L); stage.ticks.push((dt, at) => { time.value += dt; fast.value = lastLap(at.race) ? 1 : 0; });
    // Small boats out on the water: far below, they show how high up you are
    const boat = (c) => [S(ball(1, 16, 10).scale(1.1, 0.8, 2.9), { c: 0xf4efe4, r: 0.5 }, 0, 0.1, 0), S(rbox(1.2, 0.3, 3.4, 0.1, 1), WOOD, 0, 0.75, 0), S(rod(0.1, 7, 0.07, 6), WOOD, 0, 3.8, 0.2), S(new THREE.ConeGeometry(2.1, 6, 3).scale(0.12, 1, 1), { c, r: 0.8 }, 0, 4.1, -1.1)];
    for (const [k, [x, z]] of [[150, -180], [214, -262], [300, -150], [470, -236], [560, -210], [300, -470], [600, -420], [760, -330], [-30, -250], [170, 110], [140, 40], [700, 20], [330, 330]].entries()) { const m = stage.add(boat([0xf4efe4, 0xc96f4a, 0xf4efe4, 0xe9b44c][k % 4])); m.position.set(x, 0.1, z); m.rotation.y = k * 1.7; m.scale.setScalar(1.25); let t = k * 2; stage.ticks.push((dt) => { t += dt; m.position.y = 0.1 + Math.sin(t * 0.9) * 0.16; m.rotation.z = Math.sin(t * 0.7) * 0.07; m.position.x = x + Math.sin(t * 0.05) * 9; }); }
    return out;
  },
});
