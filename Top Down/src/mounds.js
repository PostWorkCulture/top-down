// Draws the BMX jumps (see bmx.js). On the road they are made of the road itself, which is lighter and darker on their slopes
// (hillLight in road.js), so all that goes on top is a faint line at the lip and a faint arrow on the way up to it. On open
// ground they are mounds, light on the way up and dark on the way down.
// In a map file, moundLook: { c: [up, down], g: texture, r: how rough } for the ones on open ground
import * as THREE from 'three';
import { FLAT, FALL } from './bmx.js';
import { shape, grid } from './shapes.js';

const PALE = new THREE.Color(0xffffff), K = new THREE.Color();

export function moundMesh(L, mat) {
  const T = L.base || L, { c = [0xc8a878, 0xa88858], g = 'none', r = 0.85 } = T.map.moundLook || {}, group = new THREE.Group(), [up, down] = c.map((q) => new THREE.Color(q));
  if (!T.bmx.length && !T.mounds.length) return null;
  mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, envMapIntensity: 0.3 });
  const tone = (slope) => K.copy(up).lerp(down, Math.max(0, Math.min(1, 0.45 - slope * 2.6))).multiplyScalar(0.92 + slope * 0.7), put = (geo, colour, cast) => { const s = shape(geo, { c: 0xffffff, g, r }), P = s.attributes.color; for (let i = 0; i < P.count; i++) colour(i).toArray(P.array, i * 3); const m = new THREE.Mesh(s, mat); m.receiveShadow = true; m.castShadow = cast; group.add(m); };
  // On the road: worn paint. Each piece is a strip across the road, [how far before the lip, how long, how far out, how much its ends trail behind]
  const pos = [], nor = [], idx = [], strip = (J, back, long, wide, trail) => {
    const lats = [-1, -0.5, 0, 0.5, 1], b = pos.length / 3; for (const e of [0, 1]) for (const l of lats) {
      const o = l * wide, d = -back - (e ? 0 : long) - Math.abs(l) * trail, f = Math.floor(d), i = T.next(J.lip, f), j = T.next(i, 1), t = d - f, dirt = T.surf[i] !== 'tarmac', at = (A) => A[i] + (A[j] - A[i]) * t; pos.push(at(T.x) + at(T.nx) * o, at(T.y) + T.lean[i] * o + (dirt ? 0.13 : 0.06), at(T.z) + at(T.nz) * o); nor.push(-T.tx[i] * T.slope[i], 1, -T.tz[i] * T.slope[i]);
    } for (let q = 0; q < 4; q++) idx.push(b + q, b + q + 1, b + q + 5, b + q + 5, b + q + 1, b + q + 6); };
  for (const R of T.bmx) for (const J of R.jumps) { strip(J, 0.1, 0.8, 6.9 + T.wide[J.lip], 0); strip(J, 5.2, 0.9, 2.6, 2.2); }
  if (pos.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.9, envMapIntensity: 0.3, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); m.receiveShadow = true; group.add(m);
  }
  // On open ground: the whole mound, with its sloping sides
  for (const Q of T.mounds) {
    const len = Q.M.len, W = FLAT + FALL, rows = Math.ceil(len / 1.1) + 1, cols = 33, R = 7, dOf = (row) => (len * row) / (rows - 1), wide = (d) => { const e = Math.min(R, d, len - d); return W - R + Math.sqrt(Math.max(0, R * R - (R - e) ** 2)); }, lOf = (col, d) => wide(d) * ((2 * col) / (cols - 1) - 1); // R: how round its corners are
    put(grid(rows, cols, (row, col) => { const d = dOf(row), l = lOf(col, d), x = Q.x + Q.c * d - Q.s * l, z = Q.z + Q.s * d + Q.c * l, y = T.lay(x, z); return [x, (y > -900 ? y : 0) + (row % (rows - 1) && col % (cols - 1) ? 0.05 : -0.1), z]; }),
      (v) => { const d = dOf(Math.floor(v / cols)), l = Math.abs(lOf(v % cols, d)); return l < FLAT - 0.4 && d > Q.M.up - 2.6 && d < Q.M.up + 0.2 ? K.copy(up).lerp(PALE, 0.3) : l > FLAT + 1 ? K.copy(down).multiplyScalar(0.92) : tone((Q.M.y(d + 0.5) - Q.M.y(d - 0.5))); }, true);
  }
  return group;
}
