// Draws what hides the ways in to the short cuts (see veil.js), and bursts it when somebody rides through.
import * as THREE from 'three';
import { VEIL, veilOf } from './veil.js';
import { earthMaterial } from './dirt.js';

const M4 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), AX = new THREE.Vector3(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);
// What flies up, the sound it makes, and for plants the colours: at the root, at the tip, and how far from each other the plants may be
const KINDS = {
  grass: { bit: 'leaf', plant: 'grass', c: [0x1c3512, 0x5d7f2c] }, leaves: { bit: 'leaf', plant: 'fern', c: [0x1f4a22, 0x5c9c40] }, autumn: { bit: 'autumn', sound: 'leaves', plant: 'leaf', c: [0x7a3a12, 0xc98a2c] },
  brush: { bit: 'sand', plant: 'brush', c: [0x5a4427, 0xb39a62] }, snow: { bit: 'snow' }, dust: { bit: 'dirt' }, crumbs: { bit: 'dirt' }, chalk: { bit: 'dirt' }, light: { bit: 'smoke' },
};

// A low heap, a little uneven, in the same colours as the banks of the track: red is how light the slope is, green the bank, blue the dark
function heap(wide, tall, bank) {
  const g = new THREE.SphereGeometry(1, 11, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), p = g.attributes.position, c = new Float32Array(p.count * 3), uv = g.attributes.uv;
  for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getZ(k), p.getX(k)), w = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); p.setXYZ(k, p.getX(k) * wide * w, p.getY(k) * tall, p.getZ(k) * wide * w); c.set([0.5, bank, 0], k * 3); uv.setXY(k, 0, 0); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// Plants, from flat blades: [how many, how long, how wide, how far they lean out, how many leaves up each]
function plant(kind) {
  const pos = [], col = [], nor = [], h = (k, q) => { const s = Math.sin(k * 91.7 + q * 47.3) * 9871.3; return s - Math.floor(s); };
  const tri = (...v) => { for (const [x, y, z, t] of v) { pos.push(x, y, z); col.push(t, t, t); const l = Math.hypot(x * 0.5, 1, z * 0.5); nor.push((x * 0.5) / l, 1 / l, (z * 0.5) / l); } };
  const blade = (a, len, wide, lean, x0, z0, bend = 0.6) => { const dx = Math.cos(a), dz = Math.sin(a), px = -dz * wide, pz = dx * wide, m = [x0 + dx * lean * 0.35, len * 0.62, z0 + dz * lean * 0.35], t = [x0 + dx * lean, len * (1 - bend * 0.12), z0 + dz * lean]; tri([x0 - px, 0, z0 - pz, 0], [x0 + px, 0, z0 + pz, 0], [m[0] + px * 0.8, m[1], m[2] + pz * 0.8, 0.6]); tri([x0 - px, 0, z0 - pz, 0], [m[0] + px * 0.8, m[1], m[2] + pz * 0.8, 0.6], [m[0] - px * 0.8, m[1], m[2] - pz * 0.8, 0.6]); tri([m[0] - px * 0.8, m[1], m[2] - pz * 0.8, 0.6], [m[0] + px * 0.8, m[1], m[2] + pz * 0.8, 0.6], [t[0], t[1], t[2], 1]); };
  if (kind === 'grass') for (let k = 0; k < 13; k++) { const a = (k / 13) * 6.28 + h(k, 1), r = h(k, 2) * 0.55; blade(a, 0.95 + h(k, 3) * 0.95, 0.07 + h(k, 5) * 0.04, 0.35 + h(k, 4) * 0.65, Math.cos(a) * r, Math.sin(a) * r); }
  if (kind === 'brush') for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.28 + h(k, 1); blade(a, 0.35 + h(k, 3) * 0.95, 0.05, 0.6 + h(k, 4) * 0.7, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.2); }
  if (kind === 'fern') for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28 + h(k, 1) * 0.5, L = 1.35 + h(k, 2) * 0.7, up = 0.75 + h(k, 3) * 0.7, dx = Math.cos(a), dz = Math.sin(a); for (let q = 0; q < 6; q++) { const at = (f) => [dx * L * f, up * Math.sin(Math.min(1, f * 1.25) * 1.9), dz * L * f], A = at(q / 6), B = at((q + 1.15) / 6), w = 0.42 * Math.sin(((q + 0.8) / 6.6) * 3.1), t = 0.25 + (q / 6) * 0.75; for (const s of [-1, 1]) tri([A[0], A[1], A[2], t * 0.6], [B[0], B[1], B[2], t], [(A[0] + B[0]) / 2 - dz * w * s + dx * 0.16, (A[1] + B[1]) / 2 - 0.1, (A[2] + B[2]) / 2 + dx * w * s + dz * 0.16, t]); } }
  if (kind === 'leaf') for (let k = 0; k < 15; k++) { const a = h(k, 1) * 6.28, r = Math.sqrt(h(k, 2)) * 1.15, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.12 + (1 - r / 1.3) * 0.55 * h(k, 3) + 0.05, d = h(k, 4) * 6.28, l = 0.3 + h(k, 5) * 0.16, w = l * 0.62, t = h(k, 6), up = (h(k, 7) - 0.3) * 0.3, X = Math.cos(d), Z = Math.sin(d); tri([x - X * l, y, z - Z * l, t * 0.8], [x - Z * w, y + up, z + X * w, t], [x + X * l, y + 0.05, z + Z * l, t]); tri([x - X * l, y, z - Z * l, t * 0.8], [x + X * l, y + 0.05, z + Z * l, t], [x + Z * w, y + up * 0.5, z - X * w, t]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const leafy = ([low, high]) => { // vertex red says how far up the plant: from the first colour to the second, tinted per plant
  const a = new THREE.Color(low), b = new THREE.Color(high), m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `{ diffuseColor.rgb *= mix(vec3(${a.r.toFixed(4)},${a.g.toFixed(4)},${a.b.toFixed(4)}), vec3(${b.r.toFixed(4)},${b.g.toFixed(4)},${b.b.toFixed(4)}), clamp(vColor.g, 0., 1.)); }`); };
  m.customProgramCacheKey = () => `veil${low}${high}`; return m;
};

// The bank of the road, carried on across an opening: the same shape and the same earth, so there is no seam to see. Each step along it can fall flat by itself
function bankOf(T, { rows, side }) {
  const { at, mat, light } = T.bank, cols = 8, n = rows.length, pos = new Float32Array(n * cols * 3), col = new Float32Array(n * cols * 3), uv = new Float32Array(n * cols * 2), idx = [], line = rows.map(({ i }) => { const l = at(i, side).map((q) => [q[0] * side, ...q.slice(1)]); return side < 0 ? l.reverse() : l; });
  const lay = (r, v) => { const { i } = rows[r]; line[r].forEach(([o, h, bank, dark], c) => { const q = (r * cols + c) * 3; pos[q] = T.x[i] + T.nx[i] * o; pos[q + 1] = T.y[i] + (T.lean[i] || 0) * o + 0.015 + h * (1 - v) - 0.5 * v; pos[q + 2] = T.z[i] + T.nz[i] * o; col[q] = light[i]; col[q + 1] = bank * (1 - v); col[q + 2] = dark; uv[(r * cols + c) * 2] = r; uv[(r * cols + c) * 2 + 1] = Math.sign(o) * Math.max(0, Math.abs(o) - (T.wide[i] || 0)); }); };
  for (let r = 0; r < n; r++) { lay(r, 0); if (r < n - 1) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c, d = a + cols; idx.push(a, a + 1, d, a + 1, d + 1, d); } }
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), K = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage), U = new THREE.BufferAttribute(uv, 2); g.setAttribute('position', P); g.setAttribute('color', K); g.setAttribute('uv', U); g.setAttribute('aAt', U); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; return { mesh, make: 'bank', lay, done: () => { P.needsUpdate = K.needsUpdate = true; } };
}

export class VeilView {
  constructor(play, { noise, fx, height }) {
    const T = (this.T = play.T); this.play = play; this.fx = fx; this.root = new THREE.Group(); this.patches = []; const D = T.map.dirt; if (!D || T.base) return;
    const mats = {}, mat = (key, make) => (mats[key] ||= make()), earth = (c) => earthMaterial(noise, { c }), start = (s) => ({ ...s, turn: rand(0, 6.28), t: 99, v: 0, dx: 1, dz: 0 });
    for (const B of T.branches) {
      const V = veilOf(T, B); if (!V) continue; const K = KINDS[V.kind], sets = []; if (height) V.spots = V.spots.filter((s) => { if (!s.off) return true; const h = height(s.x, s.z); if (h < s.y - 1.6) return false; s.y = Math.min(s.y + 0.4, h); return true; }); // beside the short cut only where there is ground
      const add = (list, geo, m, make) => { if (!list.length) return; const mesh = new THREE.InstancedMesh(geo, m, list.length); mesh.castShadow = mesh.receiveShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const set = { mesh, make, list: list.map(start), done: () => { mesh.instanceMatrix.needsUpdate = true; } }; set.list.forEach((s, k) => this.put(set, k)); mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 3; this.root.add(mesh); sets.push(set); };
      if (V.rows.length > 4 && T.bank) { const set = bankOf(T, V); set.list = V.rows.map(start); this.root.add(set.mesh); sets.push(set); }
      if (!V.spots.length) { /* only the bank */ } else if (V.kind === 'grass' && T.turf) add(V.spots.map((s) => ({ ...s, s: s.s * 1.25 * T.turf.s })), T.turf.geo, T.turf.mat, 'plant'); // the same grass as grows all round it
      else if (K.plant) add(V.spots, mat(`plant${K.plant}`, () => plant(K.plant)), mat(`leafy${V.kind}`, () => leafy(K.c)), 'plant'); else add(V.spots, mat('drift', () => heap(2.7, 0.42, 0.3)), mat(`drift${V.c}`, () => earth(V.c || D.c)), 'heap');
      const all = [...V.rows, ...V.spots]; let x = 0, z = 0; for (const s of all) { x += s.x; z += s.z; } x /= all.length; z /= all.length;
      this.patches.push({ sets, bit: K.bit, sound: K.sound || V.kind, x, z, r: Math.max(...all.map((s) => Math.hypot(s.x - x, s.z - z))), told: new Map(), live: 0 });
    }
  }
  put({ mesh, make, list, lay }, k) {
    const s = list[k], v = s.v; if (make === 'bank') { lay(k, v); return; } Q.setFromAxisAngle(UP, s.turn); let sy = s.s, sx = s.s, y = s.y - 0.06;
    if (make === 'plant') { if (v > 0) Q.premultiply(Q2.setFromAxisAngle(AX.set(s.dz, 0, -s.dx).normalize(), v * 1.25)); sy *= 1 - v * 0.35; } // laid over the way you went
    else { sy *= 1 - v; sx *= 1 - v * 0.35; y -= v * 0.25; }
    mesh.setMatrixAt(k, M4.compose(P.set(s.x, y, s.z), Q, S.set(sx, Math.max(0.001, sy), sx)));
  }
  update(dt, cars) {
    for (const p of this.patches) {
      const by = cars.filter((c) => !c.out && Math.abs(c.x - p.x) < p.r + VEIL.clear && Math.abs(c.z - p.z) < p.r + VEIL.clear); if (!by.length && !p.live) continue; p.live = 0;
      for (const set of p.sets) {
        let moved = false; set.list.forEach((s, k) => {
          for (const c of by) { const dx = s.x - c.x, dz = s.z - c.z; if (dx * dx + dz * dz > VEIL.reach ** 2 || c.y - s.y > VEIL.tall) continue; if (s.t > 0.4 || s.v < 0.5) this.burst(p, set, s, c); s.t = 0; break; }
          if (s.t > 90) return; s.t += dt; p.live++; const was = s.v, shut = s.t > VEIL.back && (s.shut ||= !by.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < VEIL.clear)); if (s.t < VEIL.back) s.shut = false;
          s.v = shut ? Math.max(0, s.v - dt * 0.9) : Math.min(1, s.v + dt * 11); if (shut && s.v === 0) s.t = 99; if (s.v !== was) { this.put(set, k); moved = true; }
        }); if (moved) set.done();
      }
    }
  }
  burst(p, { make }, s, c) {
    const v = Math.hypot(c.vx, c.vz) || 1, n = make === 'bank' ? 5 : make === 'heap' ? 2 : 1; s.dx = c.vx / v; s.dz = c.vz / v;
    for (let k = 0; k < n; k++) this.fx.emit(make === 'bank' && p.bit !== 'smoke' ? 'dirt' : p.bit, s.x + rand(-0.6, 0.6), s.y + 0.6, s.z + rand(-0.6, 0.6), c.vx * rand(0.2, 0.55) + rand(-4, 4), rand(1, 5), c.vz * rand(0.2, 0.55) + rand(-4, 4), rand(0.7, 1.3));
    if (v < 6) return; const T = this.play.time ?? performance.now() / 1000, last = p.told.get(c.id) ?? -9; if (T - last > 2.5) this.play.emit('veil', c, { kind: p.sound, car: c.id }); p.told.set(c.id, T); // once for each time through
  }
}
