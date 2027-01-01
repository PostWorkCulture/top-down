import * as THREE from 'three';

export const KIND = { //        r    g    b   alpha size grow life rise drag
  smoke: { c: [0.86, 0.87, 0.9], a: 0.34, s: 1.5, g: 4.4, l: 1.3, up: 1.5, drag: 1.8 },
  dirt: { c: [0.3, 0.19, 0.11], a: 0.5, s: 1.0, g: 3.4, l: 0.9, up: 2.2, drag: 2 },
  snow: { c: [0.97, 0.98, 1], a: 0.55, s: 1.0, g: 3.2, l: 1.0, up: 2.4, drag: 2 },
  ice: { c: [0.86, 0.95, 1.05], a: 0.4, s: 0.5, g: 1.6, l: 0.7, up: 2, drag: 1.6, fall: 6 },
  sand: { c: [0.8, 0.63, 0.4], a: 0.5, s: 1.1, g: 3.8, l: 1.0, up: 1.9, drag: 2 },
  water: { c: [0.9, 1, 0.98], a: 0.75, s: 0.8, g: 1.8, l: 0.7, up: 6, drag: 1, fall: 15 },
  drop: { c: [1.15, 1.35, 1.38], a: 0.95, s: 0.34, g: -0.12, l: 0.85, up: 5, drag: 0.35, fall: 24 },
  spray: { c: [0.93, 1, 1], a: 0.2, s: 1.0, g: 2.8, l: 0.75, up: 2.6, drag: 2.2, fall: 3 },
  spark: { c: [6, 2.6, 0.5], a: 1, s: 0.3, g: -0.3, l: 0.45, up: 5, drag: 0.6, fall: 18 },
  flame: { c: [5, 1.7, 0.35], a: 0.85, s: 0.95, g: -1.8, l: 0.2, up: 0.2, drag: 3 },
  ember: { c: [4.6, 1.35, 0.14], a: 1, s: 1.5, g: -0.55, l: 1.7, up: 6, drag: 0.15, fall: 26 }, // lumps of fire a volcano throws up
  shard: { c: [1.6, 1.5, 1.2], a: 0.9, s: 0.4, g: -0.3, l: 0.5, up: 5, drag: 2, fall: 9 },
  turbo: { c: [3.4, 1.35, 0.2], a: 1, s: 0.5, g: -0.4, l: 0.55, up: 6, drag: 2, fall: 12 }, // one burst colour per pickup
  oil: { c: [2.1, 0.7, 3.6], a: 1, s: 0.5, g: -0.4, l: 0.55, up: 6, drag: 2, fall: 12 },
  shock: { c: [1.6, 2.4, 3.8], a: 1, s: 0.5, g: -0.4, l: 0.55, up: 6, drag: 2, fall: 12 },
  rocket: { c: [3.8, 0.6, 0.7], a: 1, s: 0.5, g: -0.4, l: 0.55, up: 6, drag: 2, fall: 12 },
  shield: { c: [1.55, 3.2, 1.2], a: 1, s: 0.5, g: -0.4, l: 0.55, up: 6, drag: 2, fall: 12 },
  milk: { c: [1.05, 1.03, 0.98], a: 0.95, s: 0.42, g: -0.12, l: 0.7, up: 4.5, drag: 0.4, fall: 24 },
  syrup: { c: [0.62, 0.3, 0.05], a: 0.85, s: 0.34, g: -0.1, l: 0.5, up: 3, drag: 0.6, fall: 20 },
  butter: { c: [1.2, 0.9, 0.3], a: 0.9, s: 0.3, g: -0.1, l: 0.5, up: 3, drag: 0.6, fall: 20 },
  chalk: { c: [0.3, 0.6, 1.05], a: 0.5, s: 1.0, g: 3.4, l: 1.0, up: 2, drag: 2 },
  fluff: { c: [0.78, 0.77, 0.86], a: 0.75, s: 0.7, g: 0.9, l: 1.3, up: 2.4, drag: 2.2, fall: 2 },
  crumb: { c: [0.85, 0.6, 0.32], a: 1, s: 0.42, g: -0.16, l: 0.75, up: 5, drag: 0.9, fall: 24 },
  shell: { c: [1.05, 0.98, 0.88], a: 1, s: 0.46, g: -0.16, l: 0.8, up: 5, drag: 0.9, fall: 22 },
  steam: { c: [1, 0.98, 0.95], a: 0.13, s: 4, g: 7, l: 3.4, up: 4.4, drag: 0.35 },
  mist: { c: [1, 1, 1], a: 0.3, s: 3, g: 4, l: 2.2, up: 2.4, drag: 1 },
  foam: { c: [1.3, 1.24, 1.05], a: 0.95, s: 0.42, g: 0.35, l: 0.85, up: 1.5, drag: 0.5, fall: 15 },
  suds: { c: [1.05, 0.97, 1.04], a: 0.8, s: 0.9, g: 0.9, l: 1.1, up: 3.4, drag: 1.6, fall: 5 },
  sawdust: { c: [0.86, 0.6, 0.3], a: 0.5, s: 1.0, g: 3.4, l: 1.0, up: 2.2, drag: 2 },
  paper: { c: [1, 0.98, 0.92], a: 0.18, s: 0.8, g: 2.2, l: 0.6, up: 1.2, drag: 2 },
  ink: { c: [0.05, 0.12, 0.62], a: 0.92, s: 0.36, g: -0.1, l: 0.6, up: 3.6, drag: 0.5, fall: 22 },
  wasabi: { c: [0.5, 0.95, 0.24], a: 0.9, s: 0.42, g: -0.1, l: 0.7, up: 4, drag: 0.6, fall: 20 },
  crushed: { c: [0.9, 1.05, 1.2], a: 0.85, s: 0.36, g: -0.08, l: 0.7, up: 3.6, drag: 0.8, fall: 18 },
  paint: { c: [1.1, 0.2, 0.16], a: 1, s: 0.5, g: -0.1, l: 0.75, up: 5, drag: 0.6, fall: 22 },
  rice: { c: [1.15, 1.12, 1.02], a: 1, s: 0.34, g: -0.08, l: 0.85, up: 5, drag: 0.8, fall: 24 },
  leaf: { c: [0.2, 0.52, 0.14], a: 1, s: 0.44, g: -0.1, l: 1.0, up: 4, drag: 1.4, fall: 11 },
  autumn: { c: [0.72, 0.3, 0.06], a: 1, s: 0.44, g: -0.1, l: 1.2, up: 4, drag: 1.4, fall: 10 },
  mud: { c: [0.14, 0.085, 0.045], a: 0.95, s: 0.42, g: -0.08, l: 0.75, up: 4, drag: 0.7, fall: 22 },
  petal: { c: [1.3, 0.7, 0.95], a: 1, s: 0.42, g: -0.1, l: 1.3, up: 3.4, drag: 1.5, fall: 7 },
  neon: { c: [0.6, 3.2, 5], a: 1, s: 0.4, g: -0.35, l: 0.5, up: 5, drag: 1.2, fall: 14 },
  note: { c: [3.2, 0.9, 4.2], a: 1, s: 0.45, g: -0.3, l: 0.8, up: 6, drag: 1.4, fall: 3 },
};
// Confetti and firework colours
[[1.2, 0.12, 0.16], [1.3, 0.75, 0.1], [0.12, 0.42, 1.2], [1.25, 1.2, 1.1], [0.15, 0.8, 0.35]].forEach((c, i) => { KIND[`paper${i}`] = { c, a: 1, s: 0.55, g: -0.05, l: 2.4, up: 1, drag: 1.3, fall: 6.5 }; });
[[6, 1.1, 0.8], [6, 3.4, 0.6], [0.7, 2.6, 6], [1.2, 5, 1.8]].forEach((c, i) => { KIND[`star${i}`] = { c, a: 1, s: 0.75, g: -0.45, l: 1.1, up: 0, drag: 1.6, fall: 4 }; });

// What the wheels throw up, where it is not named after the surface itself
const KICKS = { enamel: 'drop', foam: 'suds', lawn: 'leaf', vinyl: null, rug: 'fluff', wet: 'drop', paper: null, slime: 'wasabi', frost: 'crushed', deep: 'snow', loam: 'dirt' };

export class Particles {
  constructor(max, noise) {
    this.max = max; this.i = 0; this.live = [];
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 4); this.s = new Float32Array(max * 2);
    for (let i = 0; i < max; i++) this.live.push({ t: 1, l: 0 });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aS', new THREE.BufferAttribute(this.s, 2).setUsage(THREE.DynamicDrawUsage));
    this.uScale = { value: 500 };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uNoise: { value: noise }, uScale: this.uScale },
      vertexShader: `attribute vec4 aC; attribute vec2 aS; varying vec4 vC; varying float vR; uniform float uScale;
        void main(){ vC = aC; vR = aS.y; vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * m; gl_PointSize = m.z < -.1 ? aS.x * uScale / -m.z : 0.;
          // Draw puffs slightly nearer the camera so the road does not slice them.
          vec4 b = projectionMatrix * vec4(m.xy, min(m.z + aS.x * .8, -.1), 1.); gl_Position.z = b.z / max(b.w, 1e-4) * gl_Position.w; }`,
      fragmentShader: `uniform sampler2D uNoise; varying vec4 vC; varying float vR;
        void main(){ vec2 q = gl_PointCoord - .5; float d = length(q)*2.; float n = texture2D(uNoise, gl_PointCoord*.32 + vR).r;
          float a = smoothstep(1., .25, d + (n-.5)*.9) * smoothstep(1., .7, d) * vC.a; if (a < .01) discard;
          gl_FragColor = vec4(vC.rgb * (vC.r > 1.5 ? 1. : .78 + .34*(.5 - q.y)), a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  emit(kind, x, y, z, vx = 0, vy = 0, vz = 0, k = 1) {
    const K = KIND[kind], q = this.live[this.i]; if (!K) return; // a missing effect must never stop the game
    const j = () => Math.random() - 0.5;
    Object.assign(q, { K, x: x + j() * 0.5, y, z: z + j() * 0.5, vx: vx + j() * 2.4, vy: vy + K.up * (0.5 + Math.random() * 0.7), vz: vz + j() * 2.4, t: 0, l: K.l * (0.7 + Math.random() * 0.6), k, r: Math.random() });
    this.i = (this.i + 1) % this.max;
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const q = this.live[i];
      if (q.t >= q.l) { this.s[i * 2] = 0; this.c[i * 4 + 3] = 0; continue; }
      q.t += dt;
      const K = q.K, f = Math.min(1, q.t / q.l), d = Math.exp(-K.drag * dt);
      q.vx *= d; q.vz *= d; q.vy = q.vy * d - (K.fall || 0) * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z;
      this.c[i * 4] = K.c[0]; this.c[i * 4 + 1] = K.c[1]; this.c[i * 4 + 2] = K.c[2];
      this.c[i * 4 + 3] = K.a * q.k * (1 - f) * Math.min(1, f * 9);
      this.s[i * 2] = Math.max(0.05, K.s + K.g * Math.sqrt(f)); this.s[i * 2 + 1] = q.r;
    }
    for (const k of ['position', 'aC', 'aS']) this.mesh.geometry.attributes[k].needsUpdate = true;
  }
}

// Tyre marks: a ring buffer of quads, oldest overwritten first. A track has none until somebody makes them.
export class Skids {
  constructor(max = 5000) {
    this.max = max; this.i = 0; this.last = new Map();
    this.p = new Float32Array(max * 12); this.c = new Float32Array(max * 16);
    const idx = new Uint32Array(max * 6);
    for (let i = 0; i < max; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  // A clean track, for the start of a race
  clear() {
    this.last.clear(); this.i = 0; this.p.fill(0); this.c.fill(0); for (const k of ['position', 'color']) { const A = this.g.attributes[k]; A.clearUpdateRanges(); A.needsUpdate = true; }
  }
  mark(key, x, y, z, rgb, alpha) {
    const L = this.last.get(key);
    if (alpha <= 0) { this.last.delete(key); return; }
    if (!L) { this.last.set(key, { x, y, z, a: alpha, e: null }); return; }
    const dx = x - L.x, dz = z - L.z, d = Math.hypot(dx, dz);
    if (d < 0.7) return;
    if (d > 6) { this.last.delete(key); return; }
    const ox = (-dz / d) * 0.2, oz = (dx / d) * 0.2, i = this.i, e = L.e || [L.x + ox, L.y, L.z + oz, L.x - ox, L.y, L.z - oz], n = [x + ox, y, z + oz, x - ox, y, z - oz];
    this.p.set(e, i * 12); this.p.set(n, i * 12 + 6);
    for (let k = 0; k < 4; k++) this.c.set([...rgb, k < 2 ? L.a : alpha], i * 16 + k * 4);
    this.g.attributes.position.addUpdateRange(i * 12, 12); this.g.attributes.color.addUpdateRange(i * 16, 16);
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true;
    this.i = (i + 1) % this.max;
    this.last.set(key, { x, y, z, a: alpha, e: n });
  }
}

const MARK = { ink: [[0.012, 0.03, 0.26], 0.75], sawdust: [[0.3, 0.17, 0.07], 0.45], lawn: [[0.02, 0.06, 0.01], 0.35], mud: [[0.03, 0.017, 0.008], 0.6], wasabi: [[0.1, 0.24, 0.03], 0.5], chalk: [[0.03, 0.09, 0.22], 0.3], tarmac: [[0, 0, 0], 0.55], dirt: [[0.05, 0.025, 0.01], 0.5], snow: [[0.36, 0.44, 0.56], 0.55], sand: [[0.36, 0.24, 0.12], 0.4] }; MARK.deep = MARK.snow; MARK.loam = MARK.dirt;
// Earth is not brown everywhere: a track can say what colour its dust and the wheel marks in it are, with earth: { dust: [r, g, b], mark: [r, g, b] }
const EARTH = { dust: KIND.dirt.c, mark: MARK.dirt[0] };
export const earth = (own) => { KIND.dirt.c = own?.dust || EARTH.dust; MARK.dirt[0] = own?.mark || EARTH.mark; };
// Linear RGB [wet clod, dry dust] for progressive mud and roost on bikes and tyres (see car.js)
export function soilOf(surf) {
  if (surf === 'snow' || surf === 'deep' || surf === 'frost') return [[0.58, 0.64, 0.72], [0.82, 0.86, 0.92]];
  if (surf === 'sand') return [[0.18, 0.12, 0.06], [0.42, 0.30, 0.17]];
  if (surf === 'sawdust' || surf === 'crumb') return [[0.20, 0.11, 0.045], [0.42, 0.26, 0.12]];
  if (surf === 'mud') return [[0.022, 0.013, 0.007], [0.075, 0.046, 0.025]];
  const m = MARK.dirt[0], d = KIND.dirt.c;
  return [[Math.min(0.45, m[0] * 1.1 + 0.008), Math.min(0.45, m[1] * 1.1 + 0.005), Math.min(0.45, m[2] * 1.1 + 0.003)], [Math.min(0.65, d[0] * 0.42), Math.min(0.65, d[1] * 0.42), Math.min(0.65, d[2] * 0.42)]];
}

// Decides what each car kicks up this frame.
export function carEffects(c, fx, skids, dt) {
  const cs = Math.cos(c.h), sn = Math.sin(c.h), bx = c.x - cs * 1.4, bz = c.z - sn * 1.4, lane = 0.08; // lane: a motorbike leaves one track down its middle, not two
  const slide = Math.max(Math.abs(c.slip), c.spin > 0 ? 12 : 0), chance = (rate) => Math.random() < rate * dt;
  if (!c.air) {
    if (c.surf === 'tarmac') { if (slide > 5) for (const s of [-0.9 * lane, 0.9 * lane]) if (chance(18 + slide)) fx.emit('smoke', bx - sn * s, c.y + 0.3, bz + cs * s, c.vx * 0.22, 0, c.vz * 0.22, Math.min(1, slide / 14)); }
    else if (c.surf === 'milk' || c.surf === 'syrup') {
      if (c.speed > 5) for (const s of [-1, 1]) if (chance(c.surf === 'milk' ? 55 : 22)) fx.emit(c.surf, bx - sn * s, c.y + 0.25, bz + cs * s, c.vx * 0.35 - sn * s * 4, 1, c.vz * 0.35 + cs * s * 4);
      if (c.surf === 'milk' && !(c.milky > 1.9) && c.speed > 8) { for (let k = 0; k < 16; k++) fx.emit('milk', c.x, c.y + 0.3, c.z, c.vx * 0.3 + Math.cos(k * 0.39) * 9, 2.5, c.vz * 0.3 + Math.sin(k * 0.39) * 9); c.entered = c.speed * 0.6; }
      if (c.surf === 'milk') c.milky = 2;
    } else if (c.surf !== 'water' && !c.inWater && c.speed > 8) for (const s of KICKS[c.surf] === null ? [] : [-0.9, 0.9]) if (chance(20 + slide * 1.5)) fx.emit(KICKS[c.surf] || c.surf, bx - sn * s, c.y + 0.2, bz + cs * s, c.vx * 0.2, 0, c.vz * 0.2, Math.min(1, 0.5 + slide / 14));
  }
  // Water: droplets off the crest of each sheet, a crown on the way in, wet tracks on the way out.
  if (c.inWater) {
    const v = Math.min(1.3, c.speed / 26), W = c.level || 0; if (c.surf === 'foam') for (const s of [-1, 1]) if (chance(60 * v)) fx.emit('suds', bx - sn * s, W + 0.6, bz + cs * s, c.vx * 0.4 - sn * s * 6, 2, c.vz * 0.4 + cs * s * 6);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) if (chance(75 * v)) { const u = Math.random(), f = 1.4 - u * 4.6, o = s * (1.2 + u * 2.6); fx.emit('drop', c.x + cs * f - sn * o, W + 0.5 + Math.sin(u * 2.6) * 1.3 * v, c.z + sn * f + cs * o, c.vx * 0.42 - sn * s * (3 + 6 * v), 3 * v, c.vz * 0.42 + cs * s * (3 + 6 * v)); }
      if (chance(9 * v)) fx.emit('spray', bx - sn * s * 1.6, W + 0.4, bz + cs * s * 1.6, c.vx * 0.35 - sn * s * 3, 0, c.vz * 0.35 + cs * s * 3, 0.5 + v * 0.5);
    }
    if (!c.wetT && c.speed > 7) {
      const n = Math.min(44, 12 + c.speed);
      for (let k = 0; k < n; k++) { const a = (k / n) * 6.283, w = 5 + Math.random() * 7; fx.emit('drop', c.x + Math.cos(a) * 1.6, W + 0.3, c.z + Math.sin(a) * 1.6, c.vx * 0.35 + Math.cos(a) * w, 3 + c.speed * 0.13, c.vz * 0.35 + Math.sin(a) * w); }
      for (let k = 0; k < 10; k++) fx.emit('spray', c.x, W + 0.4, c.z, c.vx * 0.3 + Math.cos(k * 0.63) * 7, 1.5, c.vz * 0.3 + Math.sin(k * 0.63) * 7);
      c.entered = c.speed;
    }
    c.wetT = 2;
  } else if (c.wetT) { c.wetT = Math.max(0, c.wetT - dt); if (chance(26 * c.wetT)) fx.emit('drop', bx, c.y + 0.5, bz, c.vx * 0.6, -3, c.vz * 0.6, 0.8); }
  if (c.milky && c.surf !== 'milk') c.milky = Math.max(0, c.milky - dt * 0.9); // white tracks on the way out
  const milk = c.milky > 0 && !c.air ? c.milky / 2 : 0;
  if (c.plunge) { // missed a jump and went in
    for (let k = 0; k < 46; k++) { const a = k * 0.55, w = 2 + Math.random() * 8; fx.emit('drop', c.plunge.x, (c.level || 0) + 0.2, c.plunge.z, Math.cos(a) * w, 6 + Math.random() * 6, Math.sin(a) * w, 1); if (k % 4 === 0) fx.emit('spray', c.plunge.x, (c.level || 0) + 0.5, c.plunge.z, Math.cos(a) * 5, 4, Math.sin(a) * 5); }
  }
  const M = MARK[c.surf], wet = !c.inWater && c.wetT > 0 && !c.air ? c.wetT / 2 : 0, draw = !c.air && M && (c.surf !== 'tarmac' || slide > 5);
  for (const s of [-0.86 * lane, 0.86 * lane]) skids.mark(`${c.id}${s}`, bx - sn * s, c.y + 0.06 + s * Math.tan(c.tilt || 0) + Math.abs(c.tilt || 0) * 0.12, bz + cs * s, milk ? [0.85, 0.83, 0.78] : wet ? [0.09, 0.055, 0.03] : M ? M[0] : [0, 0, 0], c.inWater || (milk && c.surf === 'milk') ? 0 : milk ? 0.12 + milk * 0.6 : wet ? 0.35 + wet * 0.4 : draw ? M[1] * (c.surf === 'tarmac' ? Math.min(1, slide / 13) : 1) : 0);
  if (c.boost > 0) for (const s of lane < 1 ? [-0.14, 0.14] : [-0.5, 0.5]) if (chance(70)) fx.emit('flame', c.x - cs * 2.5 - sn * s, c.y + 0.5, c.z - sn * 2.5 + cs * s, c.vx * 0.75, 0, c.vz * 0.75);
  if (c.hit > 4) for (let k = 0; k < Math.min(12, c.hit); k++) fx.emit('spark', c.x, c.y + 0.7, c.z, c.vx * 0.5 + (Math.random() - 0.5) * 9, 0, c.vz * 0.5 + (Math.random() - 0.5) * 9);
  if (c.landed > 5) for (let k = 0; k < 12; k++) fx.emit(c.surf === 'loam' ? 'dirt' : c.surf === 'tarmac' ? 'smoke' : c.surf in KIND ? c.surf : 'smoke', c.x, c.y + 0.2, c.z, Math.cos(k) * 7, 0, Math.sin(k) * 7);
}
