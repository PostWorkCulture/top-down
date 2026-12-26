// Draws the red canyon: sand and red rock, cacti, a natural stone arch over the road, and tumbleweeds blowing across the dry lake.
// The land itself comes from country.js.
import * as THREE from 'three';
import { country } from './country.js';
import { shape as S, ball, tube, range, ring, curvy, grid, TAU } from '../shapes.js';
import { cacti } from '../plants.js';
import { sampleOf, spillEdge } from '../track.js';

export const look = { room: 'sky', background: 0xc77a45, exposure: 0.98, env: 0.22, sunDir: [-0.7, 0.72, -0.4], hemi: [0xbfd8f2, 0xb0673a, 0.72], sun: [0xffdcae, 3] };
const ROCK = [0xb4552a, 0xa14821, 0xc56a38], band = (y) => ROCK[Math.abs(Math.floor(y / 2.1 + Math.sin(y * 1.7) * 0.6)) % 3];

// The tall rock in the dry lake: narrow in the middle where the wind has worn it, with a wide cap balanced on top
const needle = (Q) => { const P = [[1.06, -1], [1.02, 0.6], [0.9, 2], [0.62, 4.2], [0.5, 6.4], [0.54, 8.2], [0.86, 9.6], [1, 11], [0.96, 12.4], [0.7, 13.6], [0.02, 14.2]], g = curvy(P.map(([r, y]) => [r * Q.r, y]), 40, 40), A = g.attributes.position; for (let k = 0; k < A.count; k++) { const x = A.getX(k), y = A.getY(k), z = A.getZ(k), q = 1 + 0.05 * Math.sin(y * 2.9) + 0.05 * Math.sin(Math.atan2(z, x) * 5 + y * 0.6) + 0.03 * Math.sin(Math.atan2(z, x) * 9 + y); A.setXYZ(k, x * q, y, z * q); } g.computeVertexNormals(); return [S(g, { c: (x, y) => band(y), r: 0.95, g: 'crumb' })]; };

// Soft sand, paler than the baked ground and in ripples, following the ground it lies on
function drift(T, Q, noise) {
  const C = Math.cos(Q.turn), D = Math.sin(Q.turn), N = 120, R = 16, rim = new Float32Array((R + 1) * N), g = grid(R + 1, N, (r, c) => { const a = (c / N) * TAU, k = (r / R) * spillEdge(Q, a) * 1.04, p = Math.cos(a) * k * Q.rx, q = Math.sin(a) * k * Q.rz, x = Q.x + p * C - q * D, z = Q.z + p * D + q * C; rim[r * N + c] = r / R; return [x, T.lay(x, z) + 0.07, z]; }, { closed: true }); g.setAttribute('aRim', new THREE.BufferAttribute(rim, 1));
  const m = new THREE.MeshStandardMaterial({ color: 0xe9b778, roughness: 1, envMapIntensity: 0.4, transparent: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  m.onBeforeCompile = (s) => { s.uniforms.uNoise = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRim; varying float vRim; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRim = aRim; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying float vRim; varying vec3 vP;').replace('#include <color_fragment>', `#include <color_fragment>
      vec4 a = texture2D(uNoise, vP.xz * .021), b = texture2D(uNoise, vP.xz * .09); float d = dot(vP.xz, vec2(${Math.cos(Q.turn).toFixed(3)}, ${Math.sin(Q.turn).toFixed(3)})), w = sin(d * 1.5 + a.r * 14. + b.g * 2.5);
      diffuseColor.rgb *= .9 + .13 * w + (b.r - .5) * .16; diffuseColor.a = smoothstep(1., .78, vRim + (b.g - .5) * .3) * .96;`); };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; return mesh;
}

export const build = (ctx) => country(ctx, {
  look, solids: { needle, rock: (Q) => [S(ball(Q.r * 1.15, 20, 16).scale(1, (Q.h / Q.r) * 0.7, 0.92), { c: (x, y) => band(y), r: 0.95, g: 'crumb' }, 0, Q.h * 0.3, 0), S(ball(Q.r * 0.72, 14, 10), { c: 0xa14821, r: 0.95, g: 'crumb' }, Q.r * 0.9, Q.r * 0.1, Q.r * 0.5)] },
  road: { kerb: [0xe4752c, 0xf0e6d4], cap: 0xd9c4a6, wall: [0x6b4128, 0xb68863], side: 0xa9704a, bar: 0x9d9186, line: 0xe2d6c2, road: [[0.07, 0.062, 0.056], [0.125, 0.112, 0.1]], dust: [0.1, 0.05, 0.022] },
  nature: { kinds: cacti, woods: 0.55, under: 0, poles: false, flowers: false, grass: false, stones: [0xb4552a, 0x97431f, 0xc97443, 0x86401f], pick: (r) => { const p = r(); return p < 0.4 ? ['cactusA', 0.9 + r() * 0.6, 6] : p < 0.7 ? ['cactusB', 0.8 + r() * 0.6, 4] : ['cactusC', 0.8 + r() * 0.7, 1.6]; } },
  extra(stage) {
    const { T, height, group } = stage, out = [];
    // The arch stands across the road where it climbs through the gorge
    const i = sampleOf(T, 3.6), y = T.y[i], P = [-23, -19, -11, 0, 11, 19, 23].map((l, k) => [T.x[i] + T.nx[i] * l, y + [-6, 5, 15.5, 19.5, 16.5, 6, -6][k], T.z[i] + T.nz[i] * l]), g = tube(P, 4.2, 60, 18), A = g.attributes.position, mid = new THREE.Vector3(T.x[i], y + 4, T.z[i]), v = new THREE.Vector3();
    for (let k = 0; k < A.count; k++) { v.fromBufferAttribute(A, k); const q = 1 + 0.05 * Math.sin(v.y * 1.9) + 0.05 * Math.sin(v.x * 0.9 + v.z * 0.7) + 0.03 * Math.sin(v.y * 4.1 + v.z); A.setXYZ(k, mid.x + (v.x - mid.x) * q, v.y, mid.z + (v.z - mid.z) * q); } g.computeVertexNormals(); stage.add([S(g, { c: (x, h) => band(h), r: 0.95, g: 'crumb' })]); for (const s of [-1, 1]) out.push([T.x[i] + T.nx[i] * 22 * s, T.z[i] + T.nz[i] * 22 * s, 8]);
    for (const Q of T.spills) group.add(drift(T, Q, stage.noise));
    // Tumbleweeds: light, and only to look at. They bowl along the ground downwind, and start again out of sight
    const twig = { c: 0xb08a4e, r: 1 }, ballOf = range(9, (k) => S(ring(1.15 - (k % 3) * 0.12, 0.06, 22, 5), twig, 0, 0, 0, k * 0.7, k * 1.3, k)), W = range(5, (k) => ({ m: stage.add(ballOf.map((q) => q.clone())), x: 0, z: 0, s: 0.8 + k * 0.12, v: 9 + k * 1.4, h: k * 1.3, far: 1e9 })), from = (w) => { w.x = 470 + ((w.h * 977) % 90); w.z = -230 + ((w.h * 1731) % 190); w.h += 1.71; w.far = 170; };
    stage.ticks.push((dt) => { for (const w of W) { if ((w.far -= w.v * dt) < 0 || w.far > 1e8) from(w); w.x += w.v * dt; w.z += w.v * 0.22 * dt; w.h += dt * 0.0001; const hop = Math.abs(Math.sin(w.x * 0.16 + w.s * 9)) * 1.6, g0 = height(w.x, w.z), off = height(w.x + 3, w.z) - g0; if (off > 2.5) w.far = 0; w.m.visible = w.far > 3; w.m.position.set(w.x, g0 + w.s + hop, w.z); w.m.scale.setScalar(w.s); w.m.rotation.z = -w.x * 0.7; w.m.rotation.x = w.z * 0.3; } });
    return out;
  },
});
