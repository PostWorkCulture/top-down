// Draws only the scenery that can be seen. three.js leaves a thing out when all of it is off the screen, but much of a
// track is one big thing: a hillside that runs the whole way round, or every tree of a kind. Those were sent to the
// graphics card in full every frame, twice (once for the shadows), and on a phone that was most of the work.
//
// Here such a thing is cut into neighbourhoods that are looked at one by one. The picture is exactly the same. A cut
// mesh keeps sharing its corners with the whole, so it costs little memory, and it still follows the whole: moved,
// hidden or given another material, the pieces go with it. Where a copy is moved or taken away, such as a fence a car
// goes through, its piece follows. If the shape itself is swapped, or the copies never stop moving, the pieces are put
// away and the thing is drawn in one again. So scenery code need not know about any of this.
import * as THREE from 'three';

export const SPLIT = { least: 2400, wide: 46, worth: 80 }; // no piece is made of fewer triangles than half of `least`, or cut further once it is `wide` units across; a thing narrower than `worth` is left whole
// A phone's graphics card minds how many triangles it gets; a computer's hardly does, but there every piece costs the processor, which has to hand them
// over one by one, twice (once for the shadows). So on a computer the pieces are bigger, and so are the tiles that scatter() in nature.js makes (tiles: how many times as wide).
export const TILES = { by: 1 };
export const coarse = () => { Object.assign(SPLIT, { least: 24000, wide: 120 }); TILES.by = 1.8; };
const HIDDEN = 31; // a layer no camera looks at: the whole goes there while its pieces stand in for it

// Sorts `ids` (triangles or copies) into neighbourhoods by where each one is, halving the longer side each time.
// x, z: where each is. each: triangles in one of them.
export function groups(ids, x, z, each, { least, wide } = SPLIT) {
  const out = [], cut = (list) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const i of list) { if (x[i] < x0) x0 = x[i]; if (x[i] > x1) x1 = x[i]; if (z[i] < z0) z0 = z[i]; if (z[i] > z1) z1 = z[i]; }
    const w = x1 - x0, d = z1 - z0; if (list.length * each < least || list.length < 2 || Math.max(w, d) < wide) { out.push(list); return; }
    const [p, m] = w > d ? [x, (x0 + x1) / 2] : [z, (z0 + z1) / 2], a = list.filter((i) => p[i] < m), b = list.filter((i) => p[i] >= m);
    if (!a.length || !b.length) { out.push(list); return; } cut(a); cut(b);
  };
  cut(ids); return out;
}

const plain = (m) => m && !Array.isArray(m) && !m.transparent; // see-through things are drawn far to near, so cutting one could change the picture
const wear = (piece, whole) => { for (const k of ['castShadow', 'receiveShadow', 'renderOrder', 'customDepthMaterial', 'onBeforeRender', 'onBeforeShadow']) piece[k] = whole[k]; piece.matrixAutoUpdate = false; piece.name = whole.name; };

function cutMesh(o) {
  const g = o.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, T = n / 3;
  if (T < SPLIT.least || g.drawRange.count !== Infinity || g.groups.length > 1 || Object.keys(g.morphAttributes).length) return null;
  const at = (k) => (I ? I.getX(k) : k), x = new Float32Array(T), z = new Float32Array(T), v = new THREE.Vector3(); let r = 0;
  for (let t = 0; t < T; t++) { v.set(0, 0, 0); let a = 0, b = 0, c = 0; for (let j = 0; j < 3; j++) { const i = at(t * 3 + j); a += P.getX(i); b += P.getY(i); c += P.getZ(i); } v.set(a / 3, b / 3, c / 3).applyMatrix4(o.matrixWorld); x[t] = v.x; z[t] = v.z; r += 1; }
  const list = groups(Uint32Array.from({ length: r }, (_, i) => i), x, z, 1); if (list.length < 2) return null;
  const big = P.count > 65535, lo = new THREE.Vector3();
  return list.map((ids) => {
    const idx = new (big ? Uint32Array : Uint16Array)(ids.length * 3), box = new THREE.Box3(); ids.forEach((t, k) => { for (let j = 0; j < 3; j++) { const i = (idx[k * 3 + j] = at(t * 3 + j)); box.expandByPoint(lo.fromBufferAttribute(P, i)); } });
    const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(idx, 1)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    return new THREE.Mesh(q, o.material);
  });
}

function cutCopies(o) {
  const g = o.geometry, n = o.count, each = (g.index ? g.index.count : g.attributes.position.count) / 3;
  if (n < 2 || n * each < SPLIT.least || o.morphTexture || n !== o.instanceMatrix.count && o.instanceMatrix.usage !== THREE.StaticDrawUsage) return null;
  const M = o.instanceMatrix.array, x = new Float32Array(n), z = new Float32Array(n), v = new THREE.Vector3(), mid = (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)).center, one = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { v.copy(mid).applyMatrix4(one.fromArray(M, i * 16)).applyMatrix4(o.matrixWorld); x[i] = v.x; z[i] = v.z; }
  const list = groups(Uint32Array.from({ length: n }, (_, i) => i), x, z, each); if (list.length < 2) return null;
  const own = Object.entries(g.attributes).filter(([, a]) => a.isInstancedBufferAttribute); // numbers each copy brings along
  const take = (a, ids) => { const s = a.itemSize, out = new a.array.constructor(ids.length * s); ids.forEach((i, k) => { for (let j = 0; j < s; j++) out[k * s + j] = a.array[i * s + j]; }); return new THREE.InstancedBufferAttribute(out, s, a.normalized, a.meshPerAttribute); };
  if (own.some(([, a]) => a.usage !== THREE.StaticDrawUsage || a.isInterleavedBufferAttribute || a.meshPerAttribute !== 1)) return null;
  return list.map((ids) => {
    let q = g, ownAttrs = null; if (own.length) { q = new THREE.BufferGeometry(); ownAttrs = []; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); for (const [k, a] of own) { const t = take(a, ids); q.setAttribute(k, t); ownAttrs.push(k); } q.setIndex(g.index); q.boundingSphere = g.boundingSphere; }
    const p = new THREE.InstancedMesh(q, o.material, 0); p.instanceMatrix = take(o.instanceMatrix, ids); p.count = ids.length; if (o.instanceColor) p.instanceColor = take(o.instanceColor, ids); p.computeBoundingSphere(); p.userData.ids = ids; if (ownAttrs) p.userData.ownAttrs = ownAttrs; return p;
  });
}

export class Split {
  constructor() { this.cuts = []; }
  // Cuts up what is worth it below `root`. skip(o): true leaves a thing, and all that hangs from it, alone.
  take(root, skip = () => false) {
    root.updateMatrixWorld(true); const todo = [], size = new THREE.Vector3(), box = new THREE.Box3();
    const walk = (o) => { if (skip(o)) return; if (o.isMesh && !o.isSkinnedMesh && !o.isBatchedMesh && !o.userData.grass && o.frustumCulled && plain(o.material) && o.geometry?.attributes.position && !(o.isInstancedMesh && o.instanceMatrix.usage !== THREE.StaticDrawUsage)) todo.push(o); o.children.forEach(walk); };
    walk(root);
    for (const o of todo) {
      if (o.isInstancedMesh) { if (!o.count) continue; o.computeBoundingBox(); box.copy(o.boundingBox); o.boundingBox = null; } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox); }
      box.applyMatrix4(o.matrixWorld).getSize(size); if (Math.max(size.x, size.z) < SPLIT.worth) continue;
      const pieces = o.isInstancedMesh ? cutCopies(o) : cutMesh(o); if (!pieces) continue;
      for (const p of pieces) { wear(p, o); o.add(p); }
      this.cuts.push({ o, pieces, layers: o.layers.mask, geometry: o.geometry, material: o.material, shape: this.shape(o), stamp: this.stamp(o), cast: o.castShadow, moved: 0 }); o.layers.set(HIDDEN);
    }
    return this;
  }
  // Changes when the whole itself has been rewritten. (Its corners may move: the pieces share them.)
  shape(o) { return (o.geometry.index?.version ?? 0) * 1e6 + (o.isInstancedMesh ? o.count : 0); }
  stamp(o) { return o.isInstancedMesh ? o.instanceMatrix.version + (o.instanceColor?.version ?? 0) * 1e6 : o.geometry.drawRange.count; }
  // Once a frame, before drawing.
  update() {
    for (let i = this.cuts.length - 1; i >= 0; i--) {
      const c = this.cuts[i], { o } = c;
      const stamp = this.stamp(o), moved = stamp !== c.stamp; if (!moved) c.moved = 0;
      if (o.geometry !== c.geometry || this.shape(o) !== c.shape || (moved && (!o.isInstancedMesh || ++c.moved > 20))) { this.undo(c); this.cuts.splice(i, 1); continue; }
      if (moved) { c.stamp = stamp; this.follow(c); }
      if (o.material !== c.material) { if (!plain(o.material)) { this.undo(c); this.cuts.splice(i, 1); continue; } c.material = o.material; for (const p of c.pieces) p.material = o.material; }
      if (o.castShadow !== c.cast) { c.cast = o.castShadow; for (const p of c.pieces) p.castShadow = c.cast; }
    }
  }
  // Copies the whole's copies to the pieces they are in.
  follow({ o, pieces }) {
    for (const p of pieces) { for (const k of ['instanceMatrix', 'instanceColor']) if (o[k]) { const s = o[k].itemSize, from = o[k].array, to = p[k].array; p.userData.ids.forEach((i, n) => { for (let j = 0; j < s; j++) to[n * s + j] = from[i * s + j]; }); p[k].needsUpdate = true; } p.computeBoundingSphere(); }
  }
  undo(c) { c.o.layers.mask = c.layers; for (const p of c.pieces) { c.o.remove(p); if (p.isInstancedMesh) p.dispose(); if (p.geometry !== c.geometry) { const keep = {}; if (p.userData.ownAttrs) for (const k of p.userData.ownAttrs) keep[k] = p.geometry.attributes[k]; p.geometry.attributes = keep; if (p.geometry.index === c.geometry.index) p.geometry.index = null; p.geometry.dispose(); } } }
}

// three.js looks up a surface's shader again each time it goes from a single thing to a set of copies made of the same
// stuff, and in the usual order that was hundreds of times a frame. Drawn single things first and then copies, and
// with a shadow surface for each, it is once or twice. What is drawn is the same.
export function orderly(renderer, scene) {
  const kind = (o) => (o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0);
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || kind(a.object) - kind(b.object) || a.z - b.z || a.id - b.id);
  const flat = [0, 1, 2].map(() => new THREE.MeshDepthMaterial());
  scene.traverse((o) => { const m = o.material; if (o.isMesh && o.castShadow && !o.customDepthMaterial && m && !Array.isArray(m) && !m.alphaTest && !m.alphaMap && !m.map && !m.displacementMap && !m.alphaToCoverage && !o.morphTargetInfluences) o.customDepthMaterial = flat[kind(o)]; });
}
