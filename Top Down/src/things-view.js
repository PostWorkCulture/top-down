// Draws everything in things.js: breakables and their debris, animals, the
// train, boulder, falling tree and beach toys, plus the barn, pier and signs.
import { Near } from './near.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { spot } from './things.js';
import { sampleOf } from './track.js';
import { GLOW } from './light.js';
import { OWN, sideLook, onMain, offMain } from './side-looks.js';

export const HALF = Math.PI / 2;
const rand = (a, b) => a + Math.random() * (b - a), any = (l) => l[(Math.random() * l.length) | 0];
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, d = 2) => new THREE.IcosahedronGeometry(r, d), rod = (r, l, r2 = r, s = 14) => new THREE.CylinderGeometry(r2, r, l, s);

// Moves, turns and colours a shape so many can be merged into one mesh.
export function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, n = P.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  for (let i = 0; i < n; i += 3) { c.set(typeof color === 'function' ? color((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3) : color); for (let k = 0; k < 3; k++) c.toArray(a, (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return g.translate(x, y, z);
}
export const join = (...l) => mergeGeometries(l.flat());

const WOOD = 0xc08a50, DARKWOOD = 0x8a5a34, RED = 0xd3222a, CREAM = 0xf4efe2, STEEL = 0x5c6068;
const crate = (x, y, z, s) => [part(box(s * 0.92, s * 0.92, s * 0.92), WOOD, x, y, z), ...[-1, 1].flatMap((a) => [part(box(s, 0.2, s), DARKWOOD, x, y + a * (s / 2 - 0.1), z), ...[-1, 1].map((b) => part(box(0.2, s, 0.2), DARKWOOD, x + a * (s / 2 - 0.1), y, z + b * (s / 2 - 0.1)))])];
// Every model faces along the road (+x), standing on y = 0.
const PROPS = {
  crates: () => join(crate(0, 0.75, -0.82, 1.5), crate(0.12, 0.75, 0.82, 1.5), crate(0, 2.2, 0, 1.4)),
  barrel: () => join(part(rod(0.62, 1.6), RED, 0, 0.8), part(rod(0.65, 0.36), CREAM, 0, 0.8), part(rod(0.5, 0.06), 0x7d1218, 0, 1.62)),
  hay: () => join(part(rod(1.3, 1.8, 1.3, 20), 0xd9ab45, 0, 1.28, 0, HALF), part(rod(1.05, 1.84, 1.05, 20), 0xeac66e, 0, 1.28, 0, HALF), part(rod(0.5, 1.88, 0.5, 14), 0xc9983a, 0, 1.28, 0, HALF)),
  cone: () => join(part(box(1, 0.12, 1), 0x25262b, 0, 0.06), part(new THREE.ConeGeometry(0.42, 1.35, 14), (x, y) => (y > -0.12 && y < 0.26 ? CREAM : 0xff6a1a), 0, 0.78)),
  stall: () => join(
    ...[-1.7, 1.7].flatMap((x) => [-1.1, 1.1].map((z) => part(box(0.16, 2.9, 0.16), CREAM, x, 1.45, z))), part(box(3.6, 1, 1.1), WOOD, 0, 0.5, -0.5), part(box(3.8, 0.12, 1.4), DARKWOOD, 0, 1.06, -0.5),
    ...Array.from({ length: 6 }, (_, k) => part(box(0.68, 0.1, 3), k % 2 ? CREAM : RED, -1.7 + k * 0.68, 3, -0.15, -0.28)),
    ...Array.from({ length: 14 }, (_, k) => part(ball(0.2, 1), [0xff8a1e, 0xe03038, 0x7fc43a][Math.floor(k / 5)], -1.5 + (k % 7) * 0.5, 1.28, -0.7 + Math.floor(k / 7) * 0.42))),
  doors: () => join(...[-1, 1].flatMap((s) => [part(box(0.2, 4.8, 4.9), 0xa92a22, 0, 2.4, s * 2.5), ...[0.3, 4.5].map((y) => part(box(0.3, 0.34, 4.9), CREAM, 0, y, s * 2.5)), part(box(0.3, 0.3, 6), CREAM, 0, 2.4, s * 2.5, 0.75), part(box(0.3, 0.3, 6), CREAM, 0, 2.4, s * 2.5, -0.75)])),
};
const BREAK = {
  crates: [15, [WOOD, DARKWOOD, 0xd8a868], [1.3, 0.14, 0.36]], barrel: [9, [RED, CREAM, RED], [0.9, 0.1, 0.42]], hay: [30, [0xd9ab45, 0xeac66e, 0xc9983a], [0.8, 0.08, 0.1]],
  stall: [22, [RED, CREAM, WOOD, 0xff8a1e], [1.0, 0.12, 0.36]], doors: [20, [0xa92a22, 0xa92a22, CREAM], [1.9, 0.16, 0.5]], fence: [5, [0x8a5838, 0x7a4c30], [1.9, 0.22, 0.16]],
};

const sheep = () => join(
  ...[[0, 1.1, 0, 0.72], [0, 1.15, 0.6, 0.6], [0, 1.12, -0.6, 0.62], [0.36, 1.05, 0.25, 0.55], [-0.36, 1.05, 0.25, 0.55], [0.34, 1.05, -0.32, 0.55], [-0.34, 1.05, -0.32, 0.55], [0, 1.5, 0.95, 0.34]].map(([x, y, z, r]) => part(ball(r), 0xf3f0e6, x, y, z)),
  part(ball(0.34).scale(0.85, 1, 1.35), 0x2b2a2e, 0, 1.36, 1.25), ...[-1, 1].flatMap((s) => [part(box(0.4, 0.12, 0.2), 0x2b2a2e, s * 0.4, 1.5, 1.08, 0, 0, -s * 0.3), part(rod(0.1, 0.8, 0.1, 7), 0x2b2a2e, s * 0.34, 0.4, 0.5), part(rod(0.1, 0.8, 0.1, 7), 0x2b2a2e, s * 0.34, 0.4, -0.5)]));
const chicken = () => join(
  part(ball(0.5).scale(0.85, 0.9, 1.15), 0xfbf6ea, 0, 0.78, 0), part(ball(0.28), 0xfbf6ea, 0, 1.36, 0.42), part(rod(0.3, 0.5, 0.2, 10), 0xfbf6ea, 0, 1.08, 0.32, 0.4), part(new THREE.ConeGeometry(0.3, 0.7, 8), 0xe8dcc4, 0, 1.1, -0.62, -0.9),
  part(new THREE.ConeGeometry(0.11, 0.28, 7), 0xff9a1e, 0, 1.34, 0.78, HALF), ...[0, 1, 2].map((k) => part(ball(0.11, 1), 0xe0202a, 0, 1.64 - k * 0.03, 0.54 - k * 0.14)), ...[-1, 1].map((s) => part(rod(0.05, 0.45, 0.05, 5), 0xff9a1e, s * 0.18, 0.2, 0)));
const cow = () => { const patch = (x, y, z) => (Math.sin(x * 2.7 + 1) + Math.sin(z * 2.3 + x * 1.3) + Math.sin(y * 2.9 + 0.6) > 0.55 ? 0x1f1d20 : 0xf6f2ea); return join(
  part(ball(1, 4).scale(1.85, 0.98, 0.95), patch, 0, 1.95, 0), part(ball(0.6, 3).scale(1.15, 0.85, 0.8), patch, 2, 2.35, 0), part(ball(0.36, 2).scale(0.9, 0.8, 1.1), 0xf0a8a0, 2.62, 2.18, 0), part(ball(0.4, 2), 0xf0a8a0, -0.75, 1.1, 0),
  ...[-1, 1].flatMap((s) => [part(new THREE.ConeGeometry(0.11, 0.5, 7), 0xe9dcb8, 1.85, 2.95, s * 0.36, s * 0.4), part(box(0.16, 0.24, 0.5), 0x1f1d20, 1.7, 2.6, s * 0.7, s * 0.4), ...[-1.15, 1.1].map((x) => part(rod(0.2, 1.3, 0.24, 9), (_, y) => (y < -0.4 ? 0x3a3230 : 0xf6f2ea), x, 0.65, s * 0.5))]), part(rod(0.06, 1.3, 0.05, 6), 0x1f1d20, -1.95, 1.8, 0, 0, 0, -0.25)); };

const wheels = (xs, r) => xs.flatMap((x) => [-1, 1].flatMap((s) => [part(rod(r, 0.22, r, 16), 0x24252a, x, r + 0.1, s * 1.02, HALF), part(rod(r * 0.45, 0.28, r * 0.45, 10), 0xd8a838, x, r + 0.1, s * 1.04, HALF)]));
const CARS = [
  () => join(part(box(8, 0.5, 2), 0x2a2b31, 0, 1.15), part(rod(1.05, 5, 1.05, 20), 0xc9252b, 1.1, 2.35, 0, 0, 0, HALF), part(rod(1.1, 1, 1.1, 20), 0x26272c, 3.7, 2.35, 0, 0, 0, HALF), ...[-0.6, 1.2, 2.8].map((x) => part(rod(1.09, 0.16, 1.09, 20), 0xe0b040, x, 2.35, 0, 0, 0, HALF)),
    part(rod(0.32, 1.3, 0.5), 0x26272c, 3.3, 3.8), part(ball(0.5), 0xe0b040, 1.1, 3.35), part(box(2.3, 2.6, 2.4), 0xc9252b, -2.7, 2.65), part(box(1.2, 0.9, 2.46), 0x9fd2dc, -2.6, 3.2), part(box(2.9, 0.22, 2.9), 0x26272c, -2.7, 4.05), part(box(1.4, 0.9, 2.2), 0xe0b040, 4.3, 0.75, 0, 0, 0, 0.5), part(ball(0.3), 0xfff2c0, 4.25, 3.2), wheels([-2.6, -0.4, 1.5, 3.2], 0.72)),
  () => join(part(box(8, 0.4, 2), 0x2a2b31, 0, 1.1), part(box(7.9, 2.3, 2.3), 0x2458a8, 0, 2.45), part(box(8, 0.3, 2.36), CREAM, 0, 1.85), ...[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => part(box(0.8, 0.85, 2.38), 0xbfe6ec, x, 2.85)), part(box(8.3, 0.24, 2.7), CREAM, 0, 3.7), wheels([-2.9, -1.9, 1.9, 2.9], 0.5)),
  () => join(part(box(8, 0.5, 2.3), 0x3a3b42, 0, 1.2), ...[[-0.7, 1.8], [0, 1.8], [0.7, 1.8], [-0.35, 2.4], [0.35, 2.4], [0, 3]].map(([z, y]) => part(rod(0.36, 7.4, 0.36, 12), (x, q) => (Math.abs(q) > 3.6 ? 0xe2bd84 : 0x7a4a2c), 0, y, z, 0, 0, HALF)), ...[-3, 3].flatMap((x) => [-1, 1].map((s) => part(box(0.18, 2, 0.18), STEEL, x, 2.3, s * 1.15))), wheels([-2.9, -1.9, 1.9, 2.9], 0.5)),
];

export const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function panel(g, w, h, fill) { g.fillStyle = '#17171a'; g.fillRect(0, 0, w, h); g.fillStyle = fill; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = g.strokeStyle = '#17171a'; }

// Places trees and tall grass must leave empty.
export function keepClear(T) {
  const M = T.map, out = [], add = (i, lat) => out.push({ hx: T.x[i] + T.nx[i] * lat, hz: T.z[i] + T.nz[i] * lat });
  if (M.tree) { const i = sampleOf(T, M.tree.u); for (let d = 11; d < 17; d += 2) add(i, M.tree.side * d); }
  if (M.boulder) { const i = sampleOf(T, M.boulder.u); for (let l = -M.boulder.to; l <= M.boulder.from; l += 2) for (const k of [-2, 0, 2]) if (Math.abs(l) > 11) add(T.next(i, k), l); }
  for (const G of T.gores) for (const a of [-1.5, 0, 1.5]) out.push({ hx: G.x + a, hz: G.z });
  return out;
}

class Bits {
  constructor(root, geo, mat, max) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max); this.max = max; this.i = 0; this.live = 0; this.list = Array.from({ length: max }, () => ({ t: 0 }));
    const zero = new THREE.Matrix4().makeScale(0, 0, 0), white = new THREE.Color(1, 1, 1); for (let k = 0; k < max; k++) { this.mesh.setMatrixAt(k, zero); this.mesh.setColorAt(k, white); }
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; root.add(this.mesh); // drawn only while some are about
  }
  add(o, color) { Object.assign(this.list[this.i], { t: rand(4, 6), still: false, rx: rand(0, 6), ry: rand(0, 6), rz: rand(0, 6), wx: rand(-12, 12), wz: rand(-12, 12), sx: 1, sy: 1, sz: 1, h: 0.12, ...o }); if (color !== undefined) { this.mesh.setColorAt(this.i, COL.set(color)); this.mesh.instanceColor.needsUpdate = true; } this.i = (this.i + 1) % this.max; this.live = 1; this.mesh.visible = true; }
  update(dt, floor) {
    if (!this.live) { this.mesh.visible = false; return; } this.live = 0;
    this.list.forEach((b, k) => {
      if (b.t <= 0) return; b.t -= dt; this.live++;
      if (!b.still) {
        b.vy -= 27 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.rz += b.wz * dt; const g = floor(b.x, b.z, b) + b.h;
        if (b.y < g) { b.y = g; if (b.vy < -5) { b.vy *= -0.38; b.vx *= 0.6; b.vz *= 0.6; b.wx *= 0.5; b.wz *= 0.5; } else { b.still = true; b.rx = b.flat || 0; b.rz = 0; } }
      }
      const s = b.t <= 0 ? 0 : Math.min(1, b.t * 2); this.mesh.setMatrixAt(k, MAT.compose(POS.set(b.x, b.y, b.z), QUAT.setFromEuler(EUL.set(b.rx, b.ry, b.rz, 'YXZ')), SCL.set(b.sx * s, b.sy * s, b.sz * s)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const MAT = new THREE.Matrix4(), POS = new THREE.Vector3(), QUAT = new THREE.Quaternion(), EUL = new THREE.Euler(), SCL = new THREE.Vector3(), COL = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(), Q2 = new THREE.Quaternion();

export class ThingsView {
  constructor(play, uniforms, terrain, models, fx) {
    this.play = play; this.th = play.things; this.fx = fx; this.terrain = terrain; this.root = new THREE.Group(); this.t = 0; this.near = { train: 0, bell: 0, rock: 0 };
    const T = (this.T = play.T), M = T.map;
    this.models = models; this.breaks = { ...BREAK, ...models.breaks }; const props = { ...PROPS, ...models.props };
    this.mat = models.mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.35 });
    // Bits get their colour per instance, so their shapes are plain white.
    this.bits = { box: new Bits(this.root, part(box(1, 1, 1), 0xffffff), this.mat, 240), cone: new Bits(this.root, PROPS.cone().translate(0, -0.6, 0), this.mat, 16), tyre: new Bits(this.root, part(new THREE.TorusGeometry(0.62, 0.32, 8, 14), 0x1b1b1f), this.mat, 24) };
    for (const k in models.bits) this.bits[k] = new Bits(this.root, models.bits[k](), this.mat, 160);

    // Breakables, one instanced mesh per kind
    this.sets = Object.keys(props).map((kind) => { const list = this.th.props.filter((p) => p.kind === kind); if (!list.length) return null; const mesh = this.inst(props[kind](), list.length); return { mesh, near: new Near([mesh]), list: list.map((p) => ({ p, y: play.floor(p.x, p.z, { i: p.i }), s: -1 })) }; }).filter(Boolean);

    // Animals
    this.herds = Object.entries({ sheep: [sheep, 0.95], chicken: [chicken, 0.7], ...models.herds }).map(([kind, [make, mid]]) => {
      const list = play.groups.filter((G) => G.kind === kind).flatMap((G) => G.people.map((p) => ({ p, ph: Math.random() * 6.28, s: rand(0.92, 1.15) }))); return list.length ? { kind, mid, list, near: new Near([this.inst(make().translate(0, -mid, 0), list.length)]) } : null;
    }).filter(Boolean);
    if (this.th.cow) { this.cow = this.solid(cow()); this.cow.scale.setScalar(1.12); }

    if (this.th.train) this.buildRailway(M.train);
    if (this.th.boulder) this.buildBoulder(M.boulder);
    if (this.th.tree) {
      const g = (this.tree = new THREE.Group()), K = models.kinds?.pineA, R = this.th.tree; this.root.add(g); this.lean = models.topple ? [0, HALF] : [0.05, 1.5];
      if (models.topple) g.add(models.topple(R, T)); else for (const [geo, mat] of [[K.leaves, K.mat], [K.wood, K.bark]]) { const m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, MAT.makeScale(1.45, 1.45, 1.45)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
      g.position.set(T.x[R.i] + T.nx[R.i] * R.root, T.y[R.i], T.z[R.i] + T.nz[R.i] * R.root); this.treeAxis = new THREE.Vector3().crossVectors(UP, AX.set(-T.nx[R.i] * R.D.side, 0, -T.nz[R.i] * R.D.side));
    }
    this.toys = this.th.toys.map((b, k) => {
      const C = [0xe8283a, 0xfff6e0, 0x2a7de0, 0xfff6e0, 0xffc21e, 0xfff6e0], stripe = (x, y, z) => C[Math.floor(((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * 6)];
      if (models.toys?.[b.kind]) return { b, m: this.solid(models.toys[b.kind](k)), own: true };
      const m = this.solid(b.kind === 'ball' ? part(new THREE.SphereGeometry(b.r, 30, 18), (x, y, z) => (Math.abs(y) > b.r * 0.95 ? 0xe8283a : stripe(x, y, z))) : part(new THREE.TorusGeometry(1.45, 0.62, 14, 30).rotateX(HALF), (x, y, z) => (Math.floor(((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * 8) % 2 ? 0xfff6e0 : k % 2 ? 0xff6a2a : 0xe8283a))); return { b, m };
    });
    if (M.barn) this.buildBarn(M.barn, T.base || T);
    const W = (this.W = T.base || T); // every road that exists, though a layout may not use them all
    if (!models.ownRoads) for (const B of W.branches) { const look = W.map.routes?.[B.id]?.look, g = OWN.has(look) ? sideLook(W, B, look) : null; if (g) this.solid(g); if (!g || (!W.bridge[B.start + 20] && look !== 'stream' && look !== 'snow')) this.buildPier(B, W.bridge[B.start + 20] ? 999 : 9); }
    this.buildSigns();
  }
  solid(geo, mat = this.mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; this.root.add(m); return m; }
  inst(geo, n) { const m = new THREE.InstancedMesh(geo, this.mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(m); return m; }
  // Matrix for something standing on the road, following its slope
  on(i, lat = 0, up = 0, T = this.T) { return new THREE.Matrix4().compose(new THREE.Vector3(T.x[i] + T.nx[i] * lat, T.high(i, lat) + up, T.z[i] + T.nz[i] * lat), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(T.lean[i]), -Math.atan2(T.tz[i], T.tx[i]), Math.atan(T.slope[i]), 'YZX')), new THREE.Vector3(1, 1, 1)); }

  buildRailway(D) {
    const R = this.th.train, L = D.reach + 9, P = [], S = 0.85; this.rail = new THREE.Group(); this.rail.position.set(R.x, R.y, R.z); this.rail.rotation.y = -Math.atan2(R.az, R.ax); this.root.add(this.rail);
    for (const s of [-1, 1]) { P.push(part(box(L * 2, 0.2, 0.16), 0x9a9da4, 0, 0.1, s * S), part(box(L - 11.5, 0.5, 4.4), 0x8a7f72, s * (11.5 + (L - 11.5) / 2), -0.24, 0)); }
    for (let x = -L; x < L; x += 1.5) P.push(part(box(0.55, 0.16, 3), DARKWOOD, x, Math.abs(x) < 11.5 ? -0.03 : 0.04, 0));
    P.push(part(box(23, 0.1, 1.4), 0x9b7a52, 0, 0.02, 0)); // boards between the rails where the road crosses
    const face = new THREE.Shape([[-5.8, -4], [5.8, -4], [5.8, 6.6], [4.4, 8.4], [-4.4, 8.4], [-5.8, 6.6]].map(([x, y]) => new THREE.Vector2(x, y))), hole = new THREE.Path(); hole.moveTo(-2.3, -0.4); hole.lineTo(2.3, -0.4); hole.lineTo(2.3, 3.2); hole.absarc(0, 3.2, 2.3, 0, Math.PI, false); hole.lineTo(-2.3, -0.4); face.holes.push(hole);
    for (const s of [-1, 1]) {
      const x = s * (D.reach + 2.4); P.push(part(new THREE.ExtrudeGeometry(face, { depth: 1.4, bevelEnabled: false }).translate(0, 0, -0.7), 0x9a9088, x, 0, 0, 0, HALF), part(box(0.3, 6, 5), 0x08080a, x + s * 0.9, 2.6, 0));
      for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; P.push(part(box(1.8, 0.95, 0.62), k === 4 ? 0xc9bfae : 0xb5aa9c, x, 3.2 + Math.sin(a) * 2.65, Math.cos(a) * 2.65, HALF - a)); }
    }
    // Crossing signals on both sides of the road
    this.lamps = [];
    for (const [x, z] of [[-14.2, -4.4], [14.2, 4.4]]) {
      P.push(part(rod(0.13, 4.6, 0.13, 8), CREAM, x, 2.3, z), part(box(2.6, 0.42, 0.12), CREAM, x, 4.6, z + 0.1, -0.5, 0, 0.6), part(box(2.6, 0.42, 0.12), RED, x, 4.6, z + 0.16, -0.5, 0, -0.6), part(box(1.9, 0.6, 0.2), 0x1d1e22, x, 3.4, z + 0.1));
      for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: 0x401010 })); m.position.set(x + s * 0.55, 3.4, z + 0.28); this.rail.add(m); this.lamps.push([m, s]); }
    }
    const still = this.solid(join(P)); this.rail.add(still);
    this.carsOf = CARS.map((make) => { const m = this.solid(make()); this.rail.add(m); return m; });
  }

  buildBoulder(D) {
    const T = this.T, i = this.th.boulder.i; this.rockAxis = new THREE.Vector3().crossVectors(UP, AX.set(-D.side * T.nx[i], 0, -D.side * T.nz[i]));
    if (this.models.boulder) { this.rock = this.solid(this.models.boulder()); return; }
    const g = ball(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.94 + 0.1 * Math.sin(x * 3.1 + y * 2.3) * Math.sin(z * 2.9 + 1) + 0.05 * Math.sin(y * 7 + z * 5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals();
    this.rock = this.solid(part(g, (x, y, z) => (Math.sin(x * 5 + z * 3) + Math.sin(y * 6) > 0.7 ? 0x8d7f70 : 0xa89886)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, envMapIntensity: 0.3 }));
  }

  buildBarn(D, T) {
    const i = spot(T, D), g = new THREE.Group(), L = D.length, W = 6.3, H = 5.2, top = 9; this.on(i, 0, 0, T).decompose(g.position, g.quaternion, g.scale); g.rotation.set(0, -Math.atan2(T.tz[i], T.tx[i]), 0); this.root.add(g); this.barn = g;
    const P = []; for (const s of [-1, 1]) { for (let x = -L / 2 + 0.5; x < L / 2; x += 1) P.push(part(box(0.94, H + 1, 0.26), Math.round(x) % 2 ? 0xb3302a : 0xa52a25, x, H / 2 - 0.5, s * W)); P.push(part(box(L + 0.3, 0.3, 0.36), CREAM, 0, H, s * W), ...[-L / 2, L / 2].map((x) => part(box(0.4, H + 1, 0.46), CREAM, x, H / 2 - 0.5, s * W))); }
    P.push(...[-L / 2, L / 2].map((x) => part(box(0.4, 0.4, W * 2), CREAM, x, H, 0))); g.add(this.solid(join(P)));
    const tri = new THREE.Shape([[-W, H], [W, H], [0, top]].map(([x, y]) => new THREE.Vector2(x, y))), len = Math.hypot(W + 0.7, top - H + 0.4), a = Math.atan2(top - H + 0.4, W + 0.7);
    this.roof = this.solid(join(...[-1, 1].flatMap((s) => [part(new THREE.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15), 0xa52a25, s * L / 2, 0, 0, 0, HALF), part(box(L + 1.4, 0.26, len), 0x54565e, 0, (H + top) / 2, s * (W + 0.7) / 2, s * a)]), part(box(L + 1.5, 0.34, 0.7), CREAM, 0, top + 0.15)), this.mat.clone()); g.add(this.roof);
  }

  // Planks on posts: a whole pier, or just the ramps either side of a jump. A pier
  // sits a touch low so the tarmac covers it where the roads meet.
  buildPier(B, reach) {
    const all = reach > 99, lift = all ? 0 : 0.17, main = onMain(this.W, B);
    const T = this.W, P = [], put = (i, up, ...l) => { const m = this.on(i, 0, up, T); for (const g of l) P.push(g.applyMatrix4(m)); }, wood = [0xb98a58, 0xa97c4c, 0xc79a68, 0x9d7044];
    for (let k = 0; k < B.len; k++) {
      const i = B.start + k; if (T.gap[i]) continue; let e = 99; for (let q = 0; q < 10; q++) if (T.gap[T.next(i, q)] || T.gap[T.next(i, -q)]) { e = q; break; }
      if (e >= reach && !all) continue;
      const L = offMain(T, i, 4.85, main); if (!L) continue; const big = 1 + (T.wide[i] || 0) / 4.9, mid = ((L[0] + L[1]) / 2) * big, w = (L[1] - L[0]) * big - (e < 3 ? rand(0, 1.4) : 0); put(i, -0.19 + lift, part(box(0.92, 0.22, w), e < 3 ? 0xd8bd92 : wood[(k * 7) % 4], 0, 0, mid + (e < 3 ? rand(-0.5, 0.5) : rand(-0.08, 0.08)), 0, e < 2 ? rand(-0.06, 0.06) : 0));
      put(i, -0.5, ...[-3.9, 3.9].filter((z) => z > L[0] && z < L[1]).map((z) => part(box(1.04, 0.4, 0.4), DARKWOOD, 0, 0, z)));
      if (all ? k % 7 === 3 && !this.models.legs : e === 1 || e === 7) for (const [bit, s] of [[1, -1], [2, 1]]) if (!(T.cut[i] & bit)) put(i, 0, part(rod(0.34, 9.6, 0.3, 9), 0x7c5838, 0, -3.8, s * 4.95 * big), part(rod(0.37, 0.16, 0.37, 9), CREAM, 0, 0.94, s * 4.95 * big));
    }
    if (P.length) this.solid(join(P));
  }

  board(tex, x, y, z, w, h, legs = [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, envMapIntensity: 0.3 })); m.position.set(x, y + 4.2, z); m.rotation.x = -0.62; m.castShadow = true; this.root.add(m);
    this.solid(join(...legs.map((s) => part(rod(0.12, 5.6, 0.12, 7), this.models.post ?? STEEL, x + s * w * 0.32, y + 1.3, z - 0.25)), part(box(w + 0.2, h + 0.2, 0.12), 0x2a2b30, 0, 0, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y + 4.12, z - 0.07), m.quaternion, new THREE.Vector3(1, 1, 1)))));
  }
  buildSigns() {
    const T = this.T, up = (x, z, y) => Math.max(this.terrain.height(x, z), T.y[0] * 0 + y - 1.2);
    for (const G of T.gores) if (G.fork) {
      const B = T.branches.find((b) => (G.i - b.from + T.n) % T.n < 90); if (!B || T.map.routes?.[B.was ?? B.id]?.veil) continue; /* a hidden way in has no sign */ const q = B.start + 30, a = Math.atan2(T.tz[q], T.tx[q]);
      this.board(picture(512, 288, (g, w, h) => { panel(g, w, h, this.models.board || '#ffc21e'); g.save(); g.translate(w / 2, 104); g.rotate(a); g.beginPath(); for (const [x, y] of [[78, 0], [8, -66], [8, -26], [-78, -26], [-78, 26], [8, 26], [8, 66]]) g.lineTo(x, y); g.fill(); g.restore(); g.font = 'italic 700 78px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText(B.name, w / 2, 254); }), G.x, Math.max(this.terrain.height(G.x, G.z), G.y), G.z, 6.4, 3.6, [0]); // one post, in the point between the two roads, and high enough to drive under: two would stand in the lanes
    }
    for (const G of T.signs || []) this.board(picture(512, 288, (g, w, h) => { panel(g, w, h, '#ffc21e'); g.translate(w / 2, h / 2); g.rotate(G.a); g.scale(1.45, 1.45); g.beginPath(); for (const [x, y] of [[78, 0], [8, -66], [8, -26], [-78, -26], [-78, 26], [8, 26], [8, 66]]) g.lineTo(x, y); g.fill(); }), G.x, up(G.x, G.z, G.y), G.z, 6.4, 3.6);
    if (this.th.boulder) {
      const i = this.th.boulder.i, side = T.nz[i] < 0 ? 1 : -1, tex = picture(320, 320, (g, w, h) => { panel(g, w, h, '#ffc21e'); if (this.models.warning) return this.models.warning(g, w, h); g.beginPath(); g.moveTo(40, 280); g.lineTo(40, 60); g.lineTo(110, 130); g.lineTo(130, 200); g.lineTo(200, 280); g.fill(); for (const [x, y, r] of [[176, 104, 34], [244, 176, 40], [250, 262, 20]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
      for (const k of [-46]) { const q = T.next(i, k), o = side * (T.limit[q] + 3.2), x = T.x[q] + T.nx[q] * o, z = T.z[q] + T.nz[q] * o; this.board(tex, x, up(x, z, T.y[q]), z, 3.4, 3.4); }
    }
  }

  // Throws bits about when something breaks.
  smash(e) {
    const go = () => ({ x: e.x + rand(-0.8, 0.8), y: e.y + rand(0.5, 2.2), z: e.z + rand(-0.8, 0.8), vx: e.vx * rand(0.35, 0.95) + rand(-5, 5), vy: rand(4, 11), vz: e.vz * rand(0.35, 0.95) + rand(-5, 5), i: this.play.T.path[e.i ?? 0] >= 0 ? e.i : e.i ?? this.hint(e) });
    if (e.kind === 'cone') this.bits.cone.add({ ...go(), h: 0.4, flat: HALF });
    else if (e.kind === 'tyres') for (let k = 0; k < 3; k++) this.bits.tyre.add({ ...go(), h: 0.32, flat: HALF });
    else { const [n, colors, s, kind = 'box'] = this.breaks[e.kind]; for (let k = 0; k < n; k++) this.bits[kind].add({ ...go(), sx: s[0] * rand(0.55, 1.1), sy: s[1], sz: s[2] * rand(0.7, 1.2) }, any(colors)); }
  }
  hint(e) { let b = 0, d = 1e9; const { T } = this; for (let i = 0; i < T.total; i += 3) { const q = (T.x[i] - e.x) ** 2 + (T.z[i] - e.z) ** 2 + (T.y[i] - e.y) ** 2 * 4; if (q < d) { d = q; b = i; } } return b; }

  update(dt, race, focus) {
    this.t += dt; const { t, T, th, fx } = this, far = (o, r) => Math.abs(o.x - focus.x) > r || Math.abs(o.z - focus.z) > r, floor = (x, z, b) => this.play.floor(x, z, b);
    for (const k in this.bits) this.bits[k].update(dt, floor);
    for (const { near, list } of this.sets) {
      list.forEach((q, k) => { const want = q.p.t > 0 ? 0 : 1; if (q.s === want) return; q.s = want === 0 ? 0 : q.s < 0 ? 1 : Math.min(1, q.s + dt * 4); near.set(k, MAT.compose(POS.set(q.p.x, q.y, q.p.z), QUAT.setFromAxisAngle(UP, -q.p.h + (q.p.kind === 'stall' && q.p.side < 0 ? Math.PI : 0)), SCL.setScalar(q.s))); });
      near.update(focus);
    }
    for (const H of this.herds) {
      H.list.forEach(({ p, ph, s }, k) => {
        if (H.ready && p.state === 'cheer' && far(p, 100)) return;
        let y = p.y, mid = H.mid * s; const yaw = HALF - p.h, hen = H.kind === 'chicken';
        if (p.state === 'cheer') EUL.set(Math.max(0, Math.sin(t * (hen ? 3 : 0.9) + ph)) * (hen ? 0.5 : 0.16), yaw + Math.sin(t * 0.4 + ph) * 0.6, 0, 'YXZ');
        else if (p.state === 'fly') EUL.set(p.rx, yaw, p.rz, 'YXZ');
        else if (p.state === 'down') { mid *= 0.7; EUL.set(0, yaw, HALF, 'YXZ'); }
        else { const v = p.state === 'run' ? 17 : 10, a = p.state === 'run' || p.t > 0.45 ? 1 : 0; y += Math.abs(Math.sin(t * v + ph)) * 0.32 * a; EUL.set(Math.cos(t * v + ph) * 0.2 * a, yaw, 0, 'YXZ'); }
        H.near.set(k, MAT.compose(POS.set(p.x, y + mid, p.z), QUAT.setFromEuler(EUL), SCL.setScalar(s)));
      });
      H.ready = true; H.near.update(focus);
    }
    if (this.cow) { const C = th.cow; this.cow.position.set(C.x, C.y + Math.abs(Math.sin(t * 2.4)) * 0.05, C.z); this.turn = this.turn === undefined ? -C.h : this.turn + Math.atan2(Math.sin(-C.h - this.turn), Math.cos(-C.h - this.turn)) * Math.min(1, dt * 1.6); this.cow.rotation.set(Math.sin(t * 2.4) * 0.025, this.turn, C.moo > 0 ? Math.sin(C.moo * 16) * 0.05 : 0); }

    const N = this.near; N.train = N.bell = N.rock = 0;
    if (th.train) {
      const R = th.train, f = R.front(), warn = R.warning, d = Math.hypot(R.x - focus.x, R.z - focus.z);
      this.carsOf.forEach((m, k) => { const x = f - 4.4 - k * 8.7; m.position.x = x; m.position.y = Math.sin(t * 19 + k) * 0.03; m.visible = R.running && Math.abs(x) < R.D.reach + 6.4; });
      for (const [m, s] of this.lamps) m.material.color.setHex(warn && Math.sin(t * 9) * s > 0 ? 0xffffff : 0x401010).multiply(COL.setRGB(GLOW.flame, 0.16, 0.1));
      if (d < 85) { N.bell = warn ? 1 - d / 85 : 0; if (R.running) { const x = Math.max(-R.D.reach, Math.min(R.D.reach, f)); N.train = Math.max(0, 1 - Math.hypot(R.x + R.ax * x - focus.x, R.z + R.az * x - focus.z) / 80); if (Math.abs(f - 1.1) < R.D.reach && Math.random() < dt * 22) fx.emit('smoke', R.x + R.ax * (f - 1.1), R.y + 4.8, R.z + R.az * (f - 1.1), R.ax * 6, 3, R.az * 6); } }
    }
    if (th.boulder) {
      const R = th.boulder; this.rock.visible = R.on && R.size > 0.02;
      if (R.on) { this.rock.position.set(R.x, R.y, R.z); this.rock.scale.setScalar(Math.max(0.01, R.r * R.size)); this.rock.quaternion.setFromAxisAngle(this.rockAxis, R.roll); const d = Math.hypot(R.x - focus.x, R.z - focus.z); N.rock = Math.max(0, 1 - d / 60); if (d < 70 && R.y - R.r < R.g + 0.5 && Math.random() < dt * 40) if (T.dry) { if (Math.random() < 0.15) fx.emit('crumb', R.x, R.g + 0.3, R.z); } else fx.emit(Math.abs(R.lat) < 9 ? 'smoke' : 'snow', R.x, R.g + 0.3, R.z, rand(-3, 3), 1, rand(-3, 3)); }
    }
    if (this.tree) this.tree.quaternion.setFromAxisAngle(this.treeAxis, this.lean[0] + th.tree.fall * (this.lean[1] - this.lean[0]));
    for (const { b, m, own } of this.toys) {
      if (own) { m.position.set(b.x, b.y + Math.sin(t * 1.9 + b.hx) * 0.22, b.z); m.rotation.set(Math.sin(t * 1.4 + b.hx) * 0.06, b.hx + b.spin * 0.35 + Math.sin(t * 0.3 + b.hz) * 0.5, Math.cos(t * 1.7 + b.hz) * 0.06); continue; }
      const v = Math.hypot(b.vx, b.vz); if (b.kind === 'ball') { if (v > 0.05) m.quaternion.premultiply(Q2.setFromAxisAngle(AX.set(b.vz / v, 0, -b.vx / v), (v * dt) / b.r)); m.position.set(b.x, b.y + b.r, b.z); } else { m.rotation.set(Math.sin(t * 1.4 + b.hx) * 0.05, b.spin * 0.6, Math.cos(t * 1.1 + b.hz) * 0.05); m.position.set(b.x, b.y + 0.5 + (b.y < 0 ? Math.sin(t * 1.7 + b.hx) * 0.1 : 0), b.z); }
    }
  }
}
