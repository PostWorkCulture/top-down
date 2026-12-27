// Plants for places Island circuit does not have. Each gives { leaves, wood, mat, bark }, like the trees in foliage.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './noise.js';
import { leafTexture } from './paint.js';
import { Mesh3, leafMaterial, treeKinds } from './foliage.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Palms: a leaning trunk with a crown of long fronds
function palm(seed, tall) {
  const L = new Mesh3(), W = new Mesh3(), r = rng(seed), lean = 0.5 + r() * 0.9, top = V(lean, tall, r() * 0.6); W.limb([V(0, -0.7, 0), V(lean * 0.18, tall * 0.35, 0), V(lean * 0.55, tall * 0.72, top.z * 0.5), top], 0.36, 0.2);
  for (let k = 0; k < 13; k++) { const a = (k / 13) * 6.283 + r() * 0.3, up = k % 3 ? 0.28 : 0.8; L.card(top, V(Math.cos(a), up, Math.sin(a)).normalize(), 4.1 + r() * 0.9, 2.1, 0.62 + r() * 0.25, V(top.x, top.y - 2.4, top.z), 0.85 + r() * 0.35); }
  return [L.geometry(), W.geometry()];
}
// A low clump of big arching leaves
function fern(seed) {
  const L = new Mesh3(), r = rng(seed); for (let k = 0; k < 11; k++) { const a = (k / 11) * 6.283 + r() * 0.5; L.card(V(0, 0, 0), V(Math.cos(a), 0.9 + r() * 0.5, Math.sin(a)).normalize(), 2.3 + r() * 0.7, 1.2, 0.75, V(0, -0.8, 0), 0.8 + r() * 0.4); }
  return [L.geometry(), null];
}
export function palms(uniforms) {
  const mat = leafMaterial(leafTexture({ dark: [12, 70, 18], mid: [58, 140, 38], light: [168, 212, 84], seed: 21, needle: true }), uniforms), bark = new THREE.MeshLambertMaterial({ color: 0xa98a62, vertexColors: true }), K = (g) => ({ leaves: g[0], wood: g[1], mat, bark });
  return { palmA: K(palm(31, 7.4)), palmB: K(palm(57, 6.2)), fern: K(fern(9)) };
}

// Island's own trees in autumn: gold, rust and red
let turned = null;
export function autumn(uniforms) {
  if (turned) return turned; const K = treeKinds(uniforms), M = (dark, mid, light, seed) => leafMaterial(leafTexture({ dark, mid, light, seed }), uniforms), gold = M([122, 74, 10], [206, 142, 28], [250, 206, 92], 3), rust = M([104, 40, 10], [188, 86, 22], [240, 150, 58], 8), red = M([92, 18, 12], [168, 44, 26], [228, 98, 52], 5);
  return (turned = { goldA: { ...K.greenA, mat: gold }, goldB: { ...K.tealB, mat: gold }, rustA: { ...K.greenB, mat: rust }, rustB: { ...K.tealA, mat: rust }, redA: { ...K.greenA, mat: red }, bush: { ...K.bush, mat: rust }, bushT: { ...K.bushT, mat: gold } });
}

// Cacti: a ribbed column, with arms or without
function column(r, h, x, y, z, ribs = 10) {
  const g = new THREE.CapsuleGeometry(r, h, 6, ribs * 4), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = Math.cos(a * ribs), q = 1 + k * 0.09; P.setXYZ(i, P.getX(i) * q, P.getY(i), P.getZ(i) * q); const v = 0.72 + k * 0.28; c.push(v, v, v); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g.translate(x, y, z);
}
export function cacti() {
  const mat = new THREE.MeshLambertMaterial({ color: 0x5f8a4c, vertexColors: true }), arm = (s, y, h) => [column(0.36, 0.9, 0, 0, 0, 7).rotateZ(Math.PI / 2).translate(s * 0.85, y, 0), column(0.38, h, s * 1.5, y + h * 0.5 + 0.2, 0, 7)], K = (...l) => ({ leaves: mergeGeometries(l.flat()), wood: null, mat });
  return { cactusA: K(column(0.62, 4.6, 0, 2.4, 0), arm(1, 2.3, 1.7), arm(-1, 3, 1.2)), cactusB: K(column(0.55, 3.2, 0, 1.7, 0)), cactusC: K(column(0.7, 0.4, 0, 0.55, 0, 12), column(0.5, 0.2, 0.9, 0.4, 0.5, 11)) };
}
