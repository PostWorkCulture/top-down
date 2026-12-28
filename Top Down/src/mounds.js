// Draws the BMX jumps (see bmx.js). On the road they are made of the road itself, which is lighter and darker on their slopes
// (hillLight in road.js), so all that goes on top is a faint line at the lip and a faint arrow on the way up to it. On open
// ground they are mounds, light on the way up and dark on the way down.
// In a map file, moundLook: { c: [up, down], g: texture, r: how rough } for the ones on open ground.
// each: [[up, down], [up, down]] gives every one its own colours, where one is on grass and another on earth
import * as THREE from 'three';
import { FLAT, FALL } from './bmx.js';
import { MIDDLE, strip as landing } from './jump.js';
import { shape, grid } from './shapes.js';
import { earthMaterial } from './dirt.js';
import { fbm } from './noise.js';

const PALE = new THREE.Color(0xffffff), K = new THREE.Color();

export function moundMesh(L, mat, noise) {
  const T = L.base || L, { c = [0xc8a878, 0xa88858], g = 'none', r = 0.85 } = T.map.moundLook || {}, group = new THREE.Group(), [up, down] = c.map((q) => new THREE.Color(q)), earth = noise && T.map.dirt?.c && T.mounds.length ? earthMaterial(noise, T.map.dirt) : null; // earth: on a dirt track they are heaps of the same earth as the track (dirt.js)
  if (!T.bmx.length && !T.mounds.length && !T.jumps.length) return null;
  mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, envMapIntensity: 0.3 });
  const tone = (slope) => K.copy(up).lerp(down, Math.max(0, Math.min(1, 0.45 - slope * 2.6))).multiplyScalar(0.92 + slope * 0.7), put = (geo, colour, cast) => { const s = shape(geo, { c: 0xffffff, g, r }), P = s.attributes.color; for (let i = 0; i < P.count; i++) colour(i).toArray(P.array, i * 3); const m = new THREE.Mesh(s, mat); m.receiveShadow = true; m.castShadow = cast; group.add(m); };
  // On the road: worn paint. Each piece is a strip across the road, [how far before the lip, how long, how far out, how much its ends trail behind]
  const pos = [], nor = [], idx = [], strip = (J, back, long, wide, trail) => {
    const lats = [-1, -0.5, 0, 0.5, 1], b = pos.length / 3; for (const e of [0, 1]) for (const l of lats) {
      const o = l * wide, d = -back - (e ? 0 : long) - Math.abs(l) * trail, f = Math.floor(d), i = T.next(J.lip, f), j = T.next(i, 1), t = d - f, dirt = T.surf[i] !== 'tarmac', at = (A) => A[i] + (A[j] - A[i]) * t; pos.push(at(T.x) + at(T.nx) * o, at(T.y) + T.lean[i] * o + (dirt ? 0.13 : 0.06), at(T.z) + at(T.nz) * o); nor.push(-T.tx[i] * T.slope[i], 1, -T.tz[i] * T.slope[i]);
    } for (let q = 0; q < 4; q++) idx.push(b + q, b + q + 1, b + q + 5, b + q + 5, b + q + 1, b + q + 6); };
  for (const R of T.bmx) for (const J of R.jumps) { strip(J, 0.1, 0.8, 6.9 + T.wide[J.lip], 0); strip(J, 5.2, 0.9, 2.6, 2.2); }
  if (earth) for (const Q of T.mounds) for (const [back, long, wide, trail] of [[0.1, 0.8, 6.9, 0]]) { // and the same faint line on them. The way across has arrows of its own
    const b = pos.length / 3; for (const e of [0, 1]) for (const l of [-1, -0.5, 0, 0.5, 1]) { const d = Q.M.up - back - (e ? 0 : long) - Math.abs(l) * trail, o = l * wide, x = Q.x + Q.c * d - Q.s * o, z = Q.z + Q.s * d + Q.c * o; pos.push(x, T.lay(x, z) + 0.13, z); nor.push(-Q.c * 0.25, 1, -Q.s * 0.25); } for (let q = 0; q < 4; q++) idx.push(b + q, b + q + 1, b + q + 5, b + q + 5, b + q + 1, b + q + 6);
  }
  if (pos.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.9, envMapIntensity: 0.3, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); m.receiveShadow = true; group.add(m);
  }
  { // Where to come down after a big jump: a paler patch of road between two faint lines. In a map file, moundLook.paint for another colour and moundLook.strong to show it more
    const P = [], N = [], C = [], I = [], ink = new THREE.Color(T.map.moundLook?.paint ?? 0xe8e4d8), strong = T.map.moundLook?.strong || 1, LAT = [-1, -0.97, -0.5, 0, 0.5, 0.97, 1], A = [0, 1, 1, 1, 1, 1, 0];
    for (const J of T.jumps) {
      if (J.help) continue; const Z = landing(T, J); if (Z.spot) continue; const side = J.lip >= T.n, rows = [], L = Z.to - Z.from, at = (k, a) => rows.push([Z.from + k, a]); at(0, 0); at(0.05, 0.27); at(0.8, 0.27); at(0.9, 0.12); for (let k = 3; k < L - 2; k += 2) at(k, 0.1); at(L - 0.9, 0.12); at(L - 0.8, 0.27); at(L - 0.05, 0.27); at(L, 0);
      const b = P.length / 3, w = LAT.length; rows.forEach(([k, a], r) => {
        const f = Math.floor(k), i = T.next(J.land, f), j = T.next(i, 1), t = k - f, on = (Q) => Q[i] + (Q[j] - Q[i]) * t, flat = T.wild[i] || T.apron?.[i] >= 0, half = side ? 3.9 : flat ? 7.4 : MIDDLE, s = Z.len + k * T.step;
        LAT.forEach((l, q) => { const o = l * half; let x = on(T.x) + on(T.nx) * o, z = on(T.z) + on(T.nz) * o, y = on(T.y) + (T.lean[i] || 0) * o + (T.surf[i] !== 'tarmac' ? 0.13 : 0.055); if (flat) { x = T.x[J.lip] + Z.dx * s - Z.dz * o; z = T.z[J.lip] + Z.dz * s + Z.dx * o; const g = T.lay(x, z); y = (g > -900 ? g : on(T.y)) + 0.16; } P.push(x, y, z); N.push(0, 1, 0); C.push(ink.r, ink.g, ink.b, a * A[q] * strong); });
        if (r) for (let q = 0; q < w - 1; q++) { const u = b + (r - 1) * w + q, v = b + r * w + q; I.push(u, u + 1, v, v, u + 1, v + 1); } }); }
    if (P.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.3, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })); m.receiveShadow = true; group.add(m);
    }
  }
  // On open ground: the whole mound, with its sloping sides
  T.mounds.forEach((Q, n) => { const own = T.map.moundLook?.each?.[n]; if (own) { up.set(own[0]); down.set(own[1]); }
    const len = Q.M.len, W = FLAT + FALL, rows = Math.ceil(len / 1.1) + 1, cols = 33, R = 7, dOf = (row) => (len * row) / (rows - 1), wide = (d, s = 0) => { const e = Math.min(R, d, len - d); return W - R + Math.sqrt(Math.max(0, R * R - (R - e) ** 2)) + (earth ? (fbm(d * 0.13, n * 7 + s * 3, 2, 0, 8) - 0.5) * 2.4 * Math.min(1, e / 4) : 0); }, lOf = (col, d) => { const q = (2 * col) / (cols - 1) - 1; return wide(d, Math.sign(q)) * q; }; // R: how round its corners are
    const slopeAt = (d) => Q.M.y(d + 0.5) - Q.M.y(d - 0.5), heap = grid(rows, cols, (row, col) => { const d = dOf(row), l = lOf(col, d), x = Q.x + Q.c * d - Q.s * l, z = Q.z + Q.s * d + Q.c * l, y = T.lay(x, z); return [x, (y > -900 ? y : 0) + (row % (rows - 1) && col % (cols - 1) ? 0.05 : -0.1), z]; });
    if (earth) { const C = [], U = [], mid = 0.5; for (let v = 0; v < rows * cols; v++) { const d = dOf(Math.floor(v / cols)), l = lOf(v % cols, d), side = Math.max(0, Math.min(1, (Math.abs(l) - FLAT) / 5)); C.push(Math.max(0.12, Math.min(0.88, mid + slopeAt(d) * 1.1 * (1 - side))), side * 0.8, 0); U.push(d, l * 0.75); } heap.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); heap.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const m = new THREE.Mesh(heap, earth); m.castShadow = m.receiveShadow = true; group.add(m); return; }
    put(heap,
      (v) => { const d = dOf(Math.floor(v / cols)), l = Math.abs(lOf(v % cols, d)); return l < FLAT - 0.4 && d > Q.M.up - 2.6 && d < Q.M.up + 0.2 ? K.copy(up).lerp(PALE, 0.3) : l > FLAT + 1 ? K.copy(down).multiplyScalar(0.92) : tone(slopeAt(d)); }, true);
  });
  return group;
}
