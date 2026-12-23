// What a layout adds to a track (see layouts.js): barriers across roads that are closed,
// pads that throw cars up jumps, and arrows and grid slots for driving the other way.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { decal, arrowTexture } from './road.js';
import { strip } from './gear-view.js';

const COLORS = { picnic: [0xd8382e, 0xf2e8d0], chess: [0x1f5a3c, 0xf0e2c0], bed: [0x27407e, 0xffffff], sandpit: [0xf07a1c, 0xfff4e0], breakfast: [0xf07a1c, 0xf3e6c8], pool: [0x2f7fd6, 0xf1ead8], bath: [0xff8fb4, 0xfff4ee], workbench: [0xd9a566, 0x3a3a3e], desk: [0x1f4a3a, 0xffc21e], golf: [0xff7fae, 0x2fc4b8], sushi: [0xb3202c, 0xffd76a], music: [0xb026c9, 0x7af2ff], garden: [0x4b3bd6, 0xffe06a], pinball: [0xff3a9a, 0x20c8ff], xmas: [0xc4182a, 0xf6e6c4], cake: [0xff7fb0, 0xfff0dc], maze: [0xd23b2f, 0xf0d9a8], lab: [0x7a4ae0, 0x9af0c0] }, PLAIN = [0xdf2b2b, 0xf2efe8]; // two for each map
const BLOCK = 2.5, SPACE = 2.72;

export function layoutView(T, uniforms) {
  const root = new THREE.Group(); if (!T.base) return { root };
  barriers(T, root);
  for (const J of T.jumps) if (J.spring) { const half = Math.min(8, T.limit[J.lip] - 1), long = 6.5; root.add(strip(T, T.next(J.lip, -7), 0, long, half, { uTime: uniforms.uTime, uHit: { value: 0 } }, 'vec3(1.5,.06,.42)')); }
  if (T.spec.reverse) {
    const tex = arrowTexture(), plain = (i) => { for (let k = -4; k < 14; k++) { const j = T.next(i, k); if (T.surf[j] !== 'tarmac' || T.gap[j] || T.wild[j] || T.closed[j] || T.limit[j] < 9) return false; } return true; };
    for (const at of [14, ...T.marks.map((m) => m.at)]) if (plain(at)) root.add(decal(T, at, 9, 6, tex));
    const at = [], put = (i, lat) => { for (const [k, o] of [[0, -1.7], [0, 1.7], [1, -1.7], [1, 1.7], [1, -1.7], [0, 1.7]]) { const j = (i + k + T.n) % T.n; at.push(T.x[j] + T.nx[j] * (lat + o), T.y[j] + 0.05, T.z[j] + T.nz[j] * (lat + o)); } };
    for (let slot = 0; slot < 9; slot++) put(-5 - Math.floor(slot / 2) * 7 - (slot % 2) * 3 + 3, slot % 2 ? 3.6 : -3.6);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.receiveShadow = true; root.add(m);
  }
  return { root };
}

// Plastic blocks laid end to end, in two colours.
function barriers(T, root) {
  const has = new Set(T.barriers.map(([i, s]) => i * 2 + (s > 0 ? 1 : 0))), spots = [];
  for (const [i, s] of T.barriers) {
    const bit = s > 0 ? 1 : 0, before = i < T.n ? (i - 1 + T.n) % T.n : i - 1; if (has.has(before * 2 + bit) && T.path[before] === T.path[i]) continue; // start of a run
    let j = i, x = 1e9, z = 1e9;
    for (let k = 0; k < T.n && has.has(j * 2 + bit); k++) {
      const o = s * (T.limit[j] + 0.75), px = T.x[j] + T.nx[j] * o, pz = T.z[j] + T.nz[j] * o;
      if (Math.hypot(px - x, pz - z) >= SPACE - 0.45) { spots.push([px, T.y[j], pz, Math.atan2(T.tz[j], T.tx[j]), Math.atan(T.slope[j])]); x = px; z = pz; }
      const q = j < T.n ? (j + 1) % T.n : j + 1; if (T.path[q] !== T.path[j]) break; j = q;
    }
  }
  if (!spots.length) return;
  const box = (w, h, d, y, r) => new RoundedBoxGeometry(w, h, d, 3, r).translate(0, y, 0), geo = mergeGeometries([box(BLOCK, 0.42, 1.05, 0.17, 0.16), box(BLOCK - 0.12, 1.05, 0.56, 0.66, 0.2)]);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX'), P = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1), colors = COLORS[T.map.id] || PLAIN;
  for (const odd of [0, 1]) {
    const list = spots.filter((_, k) => k % 2 === odd), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: colors[odd], roughness: 0.45, envMapIntensity: 0.5 }), list.length);
    list.forEach(([x, y, z, h, a], k) => m.setMatrixAt(k, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, -h, a)), O))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m);
  }
}
