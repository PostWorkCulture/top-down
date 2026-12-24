// Draws the BMX jumps (see bmx.js), on the road and on open ground: packed smooth, light on the way up and dark on the way
// down so their shape shows from above, with an orange bar at the lip.
// In a map file, moundLook: { c: [up, down], g: texture, r: how rough }
import * as THREE from 'three';
import { FLAT, FALL } from './bmx.js';
import { shape, grid } from './shapes.js';

const LIP = new THREE.Color(0xff8a14), K = new THREE.Color();

export function moundMesh(L, mat) {
  const T = L.base || L, { c = [0xc8a878, 0xa88858], g = 'none', r = 0.85 } = T.map.moundLook || {}, group = new THREE.Group(), [up, down] = c.map((q) => new THREE.Color(q));
  if (!T.bmx.length && !T.mounds.length) return null;
  mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, envMapIntensity: 0.3 });
  const onDirt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -1800 }); // real dirt is already the shape of the jump, so it only needs its lip painted
  const tone = (slope) => K.copy(up).lerp(down, Math.max(0, Math.min(1, 0.45 - slope * 2.6))).multiplyScalar(0.92 + slope * 0.7), put = (geo, colour, cast, on = mat) => { const s = shape(geo, { c: 0xffffff, g, r }), P = s.attributes.color; for (let i = 0; i < P.count; i++) colour(i).toArray(P.array, i * 3); const m = new THREE.Mesh(s, on); m.receiveShadow = true; m.castShadow = cast; group.add(m); };
  // On the road: a skin over the bump itself, between the white lines
  for (const R of T.bmx) for (const J of R.jumps) {
    const dirt = T.surf[J.lip] !== 'tarmac', first = dirt ? (J.lip - J.start + T.n) % T.n - 2 : 0, rows = dirt ? 3 : ((J.end - J.start + T.n) % T.n) + 1, lats = [-1, -0.5, 0, 0.5, 1], at = (k) => (J.start + first + k) % T.n, lip = (J.lip - J.start + T.n) % T.n - first;
    put(grid(rows, lats.length, (k, q) => { const i = at(k), o = lats[q] * (7.15 + T.wide[i]); return [T.x[i] + T.nx[i] * o, T.y[i] + (dirt ? 0.12 : 0.05), T.z[i] + T.nz[i] * o]; }), (v) => { const k = Math.floor(v / lats.length); return k <= lip && k > lip - 3 ? LIP : tone(T.slope[at(k)]); }, false, dirt ? onDirt : mat);
  }
  // On open ground: the whole mound, with its sloping sides
  for (const Q of T.mounds) {
    const len = Q.M.len, W = FLAT + FALL, rows = Math.ceil(len / 1.1) + 1, cols = 33, R = 7, dOf = (row) => (len * row) / (rows - 1), wide = (d) => { const e = Math.min(R, d, len - d); return W - R + Math.sqrt(Math.max(0, R * R - (R - e) ** 2)); }, lOf = (col, d) => wide(d) * ((2 * col) / (cols - 1) - 1); // R: how round its corners are
    put(grid(rows, cols, (row, col) => { const d = dOf(row), l = lOf(col, d), x = Q.x + Q.c * d - Q.s * l, z = Q.z + Q.s * d + Q.c * l, y = T.lay(x, z); return [x, (y > -900 ? y : 0) + (row % (rows - 1) && col % (cols - 1) ? 0.05 : -0.1), z]; }),
      (v) => { const d = dOf(Math.floor(v / cols)), l = Math.abs(lOf(v % cols, d)); return l < FLAT - 0.4 && d > Q.M.up - 2.6 && d < Q.M.up + 0.2 ? LIP : l > FLAT + 1 ? K.copy(down).multiplyScalar(0.92) : tone((Q.M.y(d + 0.5) - Q.M.y(d - 0.5))); }, true);
  }
  return group;
}
