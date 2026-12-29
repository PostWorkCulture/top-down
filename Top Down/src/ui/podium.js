// The prize giving, in the showroom: the first three drop onto a podium, the cup lands on the winner's
// roof, and fireworks go up behind them. stage.js draws it. Whoever won the cup gets it, you or not.
import * as THREE from 'three';
import { Fleet, SIZE, STYLES } from '../car.js';
import { GARAGE } from '../shape.js';
import { cupModel } from './cups.js';

const GRAVITY = 42, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), ease = (t) => 1 - (1 - t) ** 3;
// Where each of them stands: across, how far back, how high, which way they face, and when they drop in
const SPOTS = [{ x: 0, z: 0, y: 3.5, h: -0.62, at: 1.75, w: 6.2 }, { x: -6.15, z: 0.35, y: 2.15, h: -0.42, at: 1.05, w: 6 }, { x: 6.15, z: 0.35, y: 1.25, h: -2.72, at: 0.4, w: 6 }];
const TROPHY = 2.75; // seconds until the cup lands
const SPARKS = 13000, PAPER = 420, TAIL = 13, // copies of each spark that trail behind it
  NIGHT = ['#ffcf56', '#fff1d2', '#ff7a48', '#8fd4ea', '#e8627f', '#ffcf56', '#b9d98a'];

// Sparks and paper are worked out by the graphics card: each has a start, a push and a birth time.
function cloud(n, paper) {
  const g = new THREE.BufferGeometry(), a = (name, size) => { const q = new THREE.BufferAttribute(new Float32Array(n * size), size); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, q); return q; };
  const at = { position: a('position', 3), push: a('push', 3), life: a('life', 4), tint: a('tint', 3) }; at.life.array.fill(-99);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: paper, uniforms: { t: { value: 0 }, px: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 push, tint; attribute vec4 life; uniform float t, px; varying vec4 c; varying vec2 turn;
      void main(){ float a = t - life.x, k = a / life.y; vec3 p = position; ${paper
        ? 'float s = life.w; p += push * (1. - exp(-1.9 * a)) / 1.9; p.y -= 2.7 * max(0., a - .35) + .5 * sin(a * 3. + s); p.x += sin(a * 2.3 + s * 7.) * .5; turn = vec2(a * (2. + fract(s * 3.7) * 4.) + s, cos(a * (5. + fract(s * 9.1) * 5.) + s)); c = vec4(tint, 1.);'
        : 'p += push * (1. - exp(-2.1 * a)) / 2.1; p.y -= 1.5 * a * a; float f = 1. - k; turn = vec2(0.); c = vec4(mix(tint * tint, vec3(1.), .45 * smoothstep(.8, 1., f)) * (1.05 + .9 * f * f), f * sqrt(f) * life.w * (k > .55 ? .55 + .45 * sin(a * 60. + position.x * 9. + push.y * 5.) : 1.)); c.a *= life.w > .9 ? 1. : smoothstep(.02, .3, a);'}
        vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = a < 0. || k > 1. ? vec4(2., 2., 2., 1.) : projectionMatrix * q; gl_PointSize = life.z * px / -q.z; }`,
    fragmentShader: `varying vec4 c; varying vec2 turn; void main(){ vec2 p = gl_PointCoord * 2. - 1.; ${paper
      ? 'float s = sin(turn.x), o = cos(turn.x); p = mat2(o, -s, s, o) * p; if (abs(p.x) > .8 || abs(p.y) > .55 * abs(turn.y) + .05) discard; gl_FragColor = vec4(c.rgb * (.55 + .45 * abs(turn.y)), 1.);'
      : 'float d = dot(p, p); if (d > 1.) discard; float a = min(1., c.a * (pow(1. - d, 3.) + .8 * smoothstep(.3, .05, d))); gl_FragColor = vec4(c.rgb * a, a);'} }`,
  });
  const P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = paper ? 3 : -1; return Object.assign(P, { at, n, next: 0 });
}

export class Podium {
  constructor(env, noise) {
    this.noise = noise; this.group = new THREE.Group(); this.t = 0; this.on = false;
    this.cars = SPOTS.map((_, k) => ({ id: k + 1, style: GARAGE[0], x: 0, y: 0, z: 0, h: 0, pitch: 0, yaw: 0, speed: 0, landed: 0, hit: 0, steer: 0, surf: 'tarmac', invuln: 0, boost: 0, air: true, whirl: 0 })); // ids from 1, so none of them glows like your own car in a race
    this.fleet = new Fleet(this.cars, env); this.group.add(this.fleet.root);
    this.steps = SPOTS.map((S, k) => { const cv = document.createElement('canvas'); cv.width = 768; cv.height = Math.round((768 * S.y) / S.w); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      const side = new THREE.MeshStandardMaterial({ roughness: 0.42 }), top = new THREE.MeshStandardMaterial({ roughness: 0.5 }), face = new THREE.MeshStandardMaterial({ map, roughness: 0.42 }), m = new THREE.Mesh(new THREE.BoxGeometry(S.w, S.y, 6.4), [side, side, top, side, face, side]);
      m.position.set(S.x, S.y / 2, S.z); m.castShadow = m.receiveShadow = true; this.group.add(m); return { m, cv, map, side, top, k }; });
    this.sparks = cloud(SPARKS, false); this.paper = cloud(PAPER, true); this.group.add(this.sparks, this.paper); this.rockets = [];
  }
  // first: the first three, best first, as { style, name, points }. id: the cup. theme: its colours. quiet: no flashes
  start({ first, id, theme, quiet = false, heard = () => {} }) {
    Object.assign(this, { on: true, t: 0, first, quiet, heard, landed: 0, crowned: false, next: TROPHY, flash: 0 }); this.rockets.length = 0; for (const P of [this.sparks, this.paper]) { P.at.life.array.fill(-99); P.at.life.needsUpdate = true; }
    const flood = new THREE.Color(theme.cup), dark = flood.clone().multiplyScalar(0.62);
    for (const S of this.steps) { const q = first[S.k], g = S.cv.getContext('2d'), W = S.cv.width, H = S.cv.height; S.side.color.copy(dark); S.top.color.copy(flood); const band = 13, room = H - band * 3; g.fillStyle = theme.cup; g.fillRect(0, 0, W, H); [theme.s1, theme.s2, theme.s3].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, room + i * band, W, band + 1); }); g.fillStyle = theme.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      const num = Math.min(230, room * 0.6), small = H < 200; g.font = `${num}px "Rubik Solid"`; let size = 88; const fit = (s) => { g.font = `${s}px "Rubik Dirt", "Rubik Solid"`; return g.measureText(q.name.toUpperCase()).width; }; while (fit(size) > W * (small ? 0.62 : 0.86) && size > 30) size -= 4;
      if (small) { g.font = `${num}px "Rubik Solid"`; const n = g.measureText(String(S.k + 1)).width; fit(size); const w = g.measureText(q.name.toUpperCase()).width, x0 = (W - n - w - 34) / 2; g.textAlign = 'left'; g.fillText(q.name.toUpperCase(), x0 + n + 34, room * 0.54); g.font = `${num}px "Rubik Solid"`; g.fillText(String(S.k + 1), x0, room * 0.54); }
      else { g.fillText(q.name.toUpperCase(), W / 2, room * 0.82); g.font = `${num}px "Rubik Solid"`; g.fillText(String(S.k + 1), W / 2, room * 0.4); }
      S.map.needsUpdate = true; }
    this.cars.forEach((c, k) => { const S = SPOTS[k], q = first[k]; Object.assign(c, { style: q.style, x: S.x, z: S.z, y: S.y + 26, h: S.h, speed: 0, air: true, landed: 0, hit: 0 }); this.fleet.update(k, c, 0.001); });
    if (this.cup) this.group.remove(this.cup); this.cup = cupModel(id, this.noise, false); this.group.add(this.cup); this.cup.rotation.set(0, 0, 0); this.roof = roofOf(this.fleet.models[0].body.geometry) * (STYLES[this.fleet.models[0].style]?.big || 1); this.cup.position.set(0, 60, 0);
  }
  stop() { this.on = false; if (this.cup) { this.group.remove(this.cup); this.cup.scale.setScalar(1); this.cup = null; } }

  // A rocket goes up, and bursts where it stops.
  launch(x = rnd(-14, 14), y = rnd(5, 10.5), delay = 0) { this.rockets.push({ x, y, z: rnd(-13, -8), t: this.t + delay, up: rnd(0.55, 0.75), tint: NIGHT[Math.floor(Math.random() * NIGHT.length)], went: false }); }
  put(P, x, y, z, vx, vy, vz, born, life, size, w, tint) { const i = P.next; P.next = (i + 1) % P.n; P.at.position.setXYZ(i, x, y, z); P.at.push.setXYZ(i, vx, vy, vz); P.at.life.setXYZW(i, born, life, size, w); P.at.tint.setXYZ(i, tint.r, tint.g, tint.b); P.dirty = true; }
  burst(r) {
    const c = new THREE.Color(r.tint), d = new THREE.Color(NIGHT[Math.floor(Math.random() * NIGHT.length)]), kind = Math.random(), n = this.quiet ? 40 : 104, big = rnd(9, 14);
    for (let k = 0; k < n; k++) { // even all round, then a tail of fading copies behind each spark
      const u = 1 - (2 * (k + 0.5)) / n, a = k * 2.39996, s = Math.sqrt(1 - u * u), ring = kind > 0.72, v = big * (ring ? 1.1 : kind > 0.4 && k % 3 === 0 ? 0.5 : rnd(0.86, 1)), x = ring ? Math.cos(a) : s * Math.cos(a), y = ring ? Math.sin(a) * 0.9 : u, z = ring ? Math.sin(a) * 0.35 : s * Math.sin(a) * 0.6, tint = kind > 0.4 && k % 3 === 0 ? d : c, life = rnd(1.15, 1.75);
      for (let j = 0; j < (this.quiet ? 4 : TAIL); j++) { const f = 1 - j / TAIL; this.put(this.sparks, r.x, r.y, r.z, x * v, y * v, z * v, this.t + j * 0.017, life, j ? 0.15 + 0.2 * f : 0.46, j ? 0.8 * f * f : 1, tint); }
    }
    this.flash = this.quiet ? 0 : 1; this.glow = c; this.heard('firework', r.x / 16);
  }
  shower() { for (let k = 0; k < PAPER; k++) { const s = k & 1 ? 1 : -1, a = rnd(0.7, 1.35); this.put(this.paper, s * 12.5, 0.5, rnd(1, 5), -s * Math.cos(a) * rnd(6, 26), Math.sin(a) * rnd(15, 33), rnd(-6, 3), this.t + rnd(0, 0.35), rnd(5, 8.5), rnd(0.42, 0.62), Math.random() * TAU, new THREE.Color(NIGHT[k % NIGHT.length])); } }

  update(dt) {
    if (!this.on) return; const was = this.t; this.t += dt; const { t, cars } = this;
    cars.forEach((c, k) => {
      const S = SPOTS[k], fall = Math.sqrt(52 / GRAVITY), a = t - S.at + fall; c.y = a < fall ? S.y + 26 - (GRAVITY / 2) * Math.max(0, a) ** 2 : S.y; c.air = a < fall; c.landed = 0;
      if (a >= fall && was - S.at < 0) { c.landed = 13; c.y = S.y; this.heard('land', S.x / 12, k); }
      if (!k && this.crowned && !this.quiet) c.h = S.h + (t - TROPHY) * 0.42; this.fleet.update(k, c, dt);
    });
    // The cup falls out of the sky onto the winner's roof, squashes, and turns with the car
    const q = this.cup, W = SPOTS[0], a = t - TROPHY, size = 0.62, base = W.y + this.roof; if (q) { const y = a < 0 ? (GRAVITY / 2) * a * a : 0, s = a > 0 ? Math.exp(-5 * a) * Math.cos(a * 21) * 0.3 : -0.06; q.visible = a > -1.15; q.position.set(W.x, base + y, W.z); q.scale.set(size * (1 + s * 0.6), size * (1 - s), size * (1 + s * 0.6)); q.rotation.y = -cars[0].h - 0.4 + Math.min(0, a) * 3; }
    if (a >= 0 && !this.crowned) { this.crowned = true; cars[0].landed = 7; this.shower(); this.heard('cup', 0); for (const [x, y, d] of this.quiet ? [[-8, 11, 0]] : [[-10, 8, 0], [10, 9, 0.12], [-2, 11, 0.3], [-6, 10, 0.55], [6, 7.5, 0.7]]) this.launch(x, y, d); this.next = t + 2.1; }
    if (this.crowned && t > this.next) { const late = t > TROPHY + 14; this.launch(); if (!late && !this.quiet && Math.random() < 0.45) this.launch(undefined, undefined, rnd(0.1, 0.3)); this.next = t + (this.quiet ? 3.5 : late ? rnd(1.4, 2.6) : rnd(0.45, 1.05)); }
    for (const r of [...this.rockets]) { // the climb leaves a short trail
      const k = (t - r.t) / r.up; if (k < 0) continue; if (!r.went) { r.went = true; const warm = new THREE.Color('#ffd9a0'); for (let j = 0; j < 60; j++) { const e = ease(j / 60); this.put(this.sparks, r.x + (1 - e) * 1.2 * Math.sign(-r.x || 1) + rnd(-0.05, 0.05), 1 + (r.y - 1) * e, r.z, rnd(-0.3, 0.3), -0.6, 0, r.t + (j / 60) * r.up, rnd(0.2, 0.5), 0.26, 0.95, warm); } }
      if (k >= 1) { this.rockets.splice(this.rockets.indexOf(r), 1); this.burst(r); }
    }
    this.flash *= Math.exp(-5.5 * dt); for (const P of [this.sparks, this.paper]) { P.material.uniforms.t.value = t; if (P.dirty) { for (const k in P.at) P.at[k].needsUpdate = true; P.dirty = false; } }
  }
  size(px) { this.sparks.material.uniforms.px.value = this.paper.material.uniforms.px.value = px; }
}

// How high the middle of a car's roof is, wherever its scoops and wings are.
function roofOf(g) { const p = g.attributes.position; let top = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.75 && Math.abs(p.getZ(i)) < 0.6) top = Math.max(top, p.getY(i)); return top * SIZE - 0.04; }
