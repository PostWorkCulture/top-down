// Only what can be seen goes to the graphics card (src/split.js, src/near.js): nothing may go missing, move or change on the way.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Split, SPLIT, groups, orderly } from '../src/split.js';
import { Near, REACH } from '../src/near.js';

// Neighbourhoods: everything is in one, once, and near its neighbours.
{ const n = 5000, x = Float32Array.from({ length: n }, (_, i) => (i * 97) % 500), z = Float32Array.from({ length: n }, (_, i) => (i * 61) % 300), g = groups(Uint32Array.from({ length: n }, (_, i) => i), x, z, 10);
  assert.ok(g.length > 5); assert.equal(new Set(g.flatMap((q) => [...q])).size, n); assert.equal(g.reduce((s, q) => s + q.length, 0), n); }

const scene = new THREE.Scene(), stuff = new THREE.MeshStandardMaterial(), places = (o, out = []) => { const v = new THREE.Vector3(), I = o.geometry.index, P = o.geometry.attributes.position; for (let k = 0; k < I.count; k++) out.push(v.fromBufferAttribute(P, I.getX(k)).applyMatrix4(o.matrixWorld).toArray().map((q) => q.toFixed(3)).join()); return out; };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 60, 60).rotateX(-Math.PI / 2), stuff), small = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), stuff), glass = new THREE.Mesh(ground.geometry.clone(), new THREE.MeshStandardMaterial({ transparent: true })); ground.position.set(30, 0, -20); ground.castShadow = ground.receiveShadow = true;
const trees = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), stuff, 200), M = new THREE.Matrix4(); for (let i = 0; i < 200; i++) trees.setMatrixAt(i, M.makeTranslation((i % 20) * 20, 0, Math.floor(i / 20) * 30));
scene.add(ground, small, glass, trees); const before = places((scene.updateMatrixWorld(true), ground)).sort(), split = new Split().take(scene), eye = new THREE.PerspectiveCamera(), seen = (o) => o.layers.test(eye.layers);
assert.equal(split.cuts.length, 2, 'the ground and the trees, but not the small box or the glass'); assert.ok(!seen(ground) && !seen(trees) && seen(small) && seen(glass));
scene.updateMatrixWorld(true); assert.ok(ground.children.length >= 4); assert.deepEqual(ground.children.flatMap((p) => places(p)).sort(), before, 'the same triangles in the same places'); assert.ok(ground.children.every((p) => p.castShadow && p.receiveShadow && p.material === stuff && p.geometry.attributes.position === ground.geometry.attributes.position));
for (const p of ground.children) { const s = p.geometry.boundingSphere; for (let k = 0; k < p.geometry.index.count; k += 7) assert.ok(s.containsPoint(new THREE.Vector3().fromBufferAttribute(p.geometry.attributes.position, p.geometry.index.getX(k)).lerp(s.center, 1e-4)), 'a piece reaches past its bounds, so it would vanish at the edge of the screen'); }
const spots = (o) => { const out = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); out.push([M.elements[12], M.elements[13], M.elements[14]].join()); } return out; }; assert.deepEqual(trees.children.flatMap(spots).sort(), spots(trees).sort());
// A tree knocked away takes its copy along. A new colour of paint does too. A thing that never stops moving is drawn whole again.
trees.setMatrixAt(7, M.makeTranslation(5, 50, 5)); trees.instanceMatrix.needsUpdate = true; split.update(); assert.ok(trees.children.flatMap(spots).includes('5,50,5'));
const other = new THREE.MeshStandardMaterial(); ground.material = other; split.update(); assert.ok(ground.children.every((p) => p.material === other));
for (let k = 0; k < 30; k++) { trees.instanceMatrix.needsUpdate = true; split.update(); } assert.ok(seen(trees)); assert.equal(trees.children.length, 0); assert.equal(split.cuts.length, 1);
ground.geometry = new THREE.PlaneGeometry(10, 10); split.update(); assert.ok(seen(ground)); assert.equal(ground.children.length, 0); assert.ok(SPLIT.least > 1000);
// Shadow surfaces are shared, except by things with holes in them.
{ const s = new THREE.Scene(), a = new THREE.Mesh(small.geometry, stuff), b = new THREE.Mesh(small.geometry, new THREE.MeshStandardMaterial()), leaf = new THREE.Mesh(small.geometry, new THREE.MeshStandardMaterial({ alphaTest: 0.5 })); for (const o of [a, b, leaf]) { o.castShadow = true; s.add(o); } let sort = null; orderly({ setOpaqueSort: (f) => { sort = f; } }, s); assert.ok(a.customDepthMaterial && a.customDepthMaterial === b.customDepthMaterial); assert.ok(!leaf.customDepthMaterial); assert.equal(typeof sort, 'function'); }

// Near: exactly the copies within reach, each with its own colour, wherever the camera goes.
{ const n = 300, crowd = new THREE.InstancedMesh(small.geometry, stuff, n), tint = new THREE.Color(); for (let i = 0; i < n; i++) { crowd.setMatrixAt(i, M.makeTranslation(i * 3, 0, 0)); crowd.setColorAt(i, tint.setRGB(i / n, 0, 0)); }
  const near = new Near([crowd]); for (const x of [0, 300, 450, 2000, 301]) { near.update({ x, z: 0 }); const got = new Map(); for (let k = 0; k < crowd.count; k++) { crowd.getMatrixAt(k, M); got.set(Math.round(M.elements[12] / 3), crowd.instanceColor.getX(k)); }
    for (let i = 0; i < n; i++) if (Math.abs(i * 3 - x) <= REACH) { assert.ok(got.has(i), `copy ${i} is missing at ${x}`); assert.ok(Math.abs(got.get(i) - i / n) < 1e-6, 'wearing somebody else\'s shirt'); } assert.equal(crowd.visible, got.size > 0); }
  near.set(101, M.makeTranslation(303, 9, 0)); near.update({ x: 301, z: 0 }); let up = 0; for (let k = 0; k < crowd.count; k++) { crowd.getMatrixAt(k, M); if (M.elements[13] === 9) up++; } assert.equal(up, 1); }
console.log('drawn ok');
