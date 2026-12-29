// The start and finish line. Quiet at the start: an arch with three lights that go
// red one by one, then green. It comes alive when you finish: flags, bottles popped
// on the podium, confetti and fireworks.
// Places are given as k (steps past the line, negative is before it) and lat
// (distance right of the middle of the road, so the stand is at negative lat).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './noise.js';
import { shape, join, rbox, ball, rod, pill, picture, kitMaterial, sign as twoFaced, lastLap } from './shapes.js';

const STAND = { from: -22, to: 30, front: 18.5, tiers: 5, deep: 1.9, rise: 1.1, base: 1.4 };
const BACK = STAND.front + STAND.tiers * STAND.deep, LINE = 3;
const RED = 0xe0202a, WHITE = 0xe9e6de, STONE = 0x9a9b9c, GOLD = 0xc9a24a, SLATE = 0x4a505a;
const FLAGS = [ // people with chequered flags
  { k: -2, lat: -13.6, hair: 0x5a2c14, skin: 0xe8b48c }, { k: 8, lat: -13.6, hair: 0xb98a3c, skin: 0xf0c4a0 },
  { k: -2, lat: 13.8, hair: 0x1c1613, skin: 0xbd7c50 }, { k: 8, lat: 13.8, hair: 0x15131a, skin: 0x8a5433 },
];
const PODIUM = [{ k: 20, up: 1.9, txt: '1' }, { k: 17, up: 1.3, txt: '2' }, { k: 23, up: 0.8, txt: '3' }], SIDE = -14.4; // each holds someone with a bottle
const beside = (T, k) => SIDE - Math.min(2.4, T.wide[(k + T.n) % T.n]); // clear of the barrier where the road widens just after the line

const at = (T, k, lat) => { const i = (Math.round(k) + T.n) % T.n; return { i, x: T.x[i] + T.nx[i] * lat, z: T.z[i] + T.nz[i] * lat, y: T.y[i] }; };

// Spots that trees, grass and flowers should leave empty.
export function finishClear(T) {
  const out = [], add = (k, lat) => { const p = at(T, k, lat); out.push({ hx: p.x, hz: p.z }); };
  for (let k = STAND.from - 3; k <= STAND.to + 3; k += 2) for (let o = 12; o <= BACK + 4; o += 2) add(k, -o);
  for (const p of [...FLAGS, ...PODIUM.map((q) => ({ k: q.k, lat: beside(T, q.k) }))]) for (const a of [-2, 0, 2]) for (const b of [-1.6, 0, 1.6]) add(p.k + a, p.lat + b);
  return out;
}

const glossy = (c) => ({ c, r: 0.42 });
// A toy person in a race suit, one arm down and the other added separately.
function racer({ suit = WHITE, trim = SLATE, skin, hair, long = false }) {
  const s = [
    shape(pill(0.17, 0.62), glossy(suit), -0.19, 0.62, 0), shape(pill(0.17, 0.62), glossy(suit), 0.19, 0.62, 0),
    shape(rbox(0.36, 0.3, 0.52, 0.1), glossy(trim), -0.19, 0.15, 0.07), shape(rbox(0.36, 0.3, 0.52, 0.1), glossy(trim), 0.19, 0.15, 0.07),
    shape(pill(0.32, 0.5), glossy(suit), 0, 1.5, 0), shape(rod(0.335, 0.13), glossy(trim), 0, 1.24, 0), shape(rbox(0.13, 0.62, 0.05, 0.02), glossy(trim), 0, 1.6, 0.31),
    shape(pill(0.11, 0.55), glossy(suit), 0.44, 1.5, 0, 0, 0, 0.32), shape(ball(0.14, 10, 8), glossy(trim), 0.56, 1.14, 0),
    shape(ball(0.36, 18, 14), { c: skin, r: 0.6 }, 0, 2.3, 0), shape(new THREE.SphereGeometry(0.395, 18, 12, 0, 6.2832, 0, 1.6), { c: hair, r: 0.5 }, 0, 2.34, -0.05, -0.35),
    shape(new THREE.SphereGeometry(0.41, 18, 8, 0, 6.2832, 0, 1.15), glossy(trim), 0, 2.4, 0), shape(rbox(0.5, 0.06, 0.36, 0.03), glossy(trim), 0, 2.53, 0.42),
  ];
  if (long) s.push(shape(pill(0.13, 0.55), { c: hair, r: 0.5 }, 0, 2.05, -0.48, 0.35), shape(ball(0.12, 8, 6), glossy(trim), 0, 2.4, -0.4));
  return s;
}
const armUp = (suit, trim) => [shape(pill(0.11, 0.6), glossy(suit), 0, 0.36, 0), shape(ball(0.15, 10, 8), glossy(trim), 0, 0.78, 0)];

export class Finish {
  constructor(T, { noise, uniforms, quality }) {
    this.T = T; this.root = new THREE.Group(); this.party = 0; this.sky = 0; this.up = 0; this.was = []; this.hype = { value: 0 }; this.Y = T.y[LINE];
    this.kit = kitMaterial(noise); this.time = uniforms.uTime;
    // No crowd, no stand
    if (quality.crowd) this.stand(); this.crowd(quality.crowd); this.arch(); this.people();
  }
  mesh(geo, mat = this.kit, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }

  stand() {
    const { T, Y } = this, S = STAND, p = [], c = [], col = new THREE.Color();
    const P = (k, o, h) => { const q = at(T, k, -o); return [q.x, Y + h, q.z]; };
    const quad = (a, b, d, e, hex) => { p.push(...a, ...b, ...d, ...b, ...e, ...d); col.set(hex); for (let i = 0; i < 6; i++) c.push(col.r, col.g, col.b); };
    for (let k = S.from; k < S.to; k += 2) {
      const n = k + 2, aisle = (k - S.from) % 18 === 8;
      quad(P(k, S.front, -7), P(n, S.front, -7), P(k, S.front, S.base + 0.8), P(n, S.front, S.base + 0.8), 0xa7a6a2);
      quad(P(k, S.front, S.base + 0.8), P(n, S.front, S.base + 0.8), P(k, S.front + 0.3, S.base + 0.8), P(n, S.front + 0.3, S.base + 0.8), 0xc4c2bc);
      for (let r = 0; r < S.tiers; r++) {
        const o = S.front + r * S.deep + (r ? 0 : 0.3), e = S.front + (r + 1) * S.deep, h = S.base + r * S.rise;
        quad(P(k, o, h), P(n, o, h), P(k, e, h), P(n, e, h), aisle ? 0xb5b3ad : 0x8b8c8d);
        if (r < S.tiers - 1) quad(P(k, e, h), P(n, e, h), P(k, e, h + S.rise), P(n, e, h + S.rise), 0x727375);
        if (!aisle) { quad(P(k, e - 0.75, h + 0.5), P(n, e - 0.75, h + 0.5), P(k, e - 0.1, h + 0.5), P(n, e - 0.1, h + 0.5), 0x5c626b); quad(P(k, e - 0.75, h), P(n, e - 0.75, h), P(k, e - 0.75, h + 0.5), P(n, e - 0.75, h + 0.5), 0x4d525a); }
      }
      const top = S.base + S.tiers * S.rise + 0.9; quad(P(k, BACK, -7), P(n, BACK, -7), P(k, BACK, top), P(n, BACK, top), 0x86878a); quad(P(k, BACK, top), P(n, BACK, top), P(k, BACK + 0.4, top), P(n, BACK + 0.4, top), 0xc4c2bc);
    }
    for (const k of [S.from, S.to]) for (let r = 0; r < S.tiers; r++) { const a = S.front + r * S.deep, h = S.base + r * S.rise; quad(P(k, a, -7), P(k, a + S.deep, -7), P(k, a, h + 0.9), P(k, a + S.deep, h + 0.9), 0x97979a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    this.root.add(this.mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.3, side: THREE.DoubleSide })));
  }

  // Cloth that ripples more the further it is from the pole. No colour means chequered.
  flag(w, h, color) {
    this.check ||= picture(192, 128, (x) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#141416' : '#f6f4ee'; x.fillRect(a * 32, b * 32, 32, 32); } });
    const m = new THREE.MeshStandardMaterial({ map: color ? null : this.check, color: color || 0xffffff, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.4 });
    m.onBeforeCompile = (s) => { s.uniforms.uTime = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = position.x * .16; transformed.z += sin(position.x * 1.7 - uTime * 9. + position.y * .5) * fl; transformed.y += sin(position.x * 1.1 - uTime * 7.) * fl * .35;'); };
    m.customProgramCacheKey = () => 'flag';
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 12, 3).translate(w / 2, 0, 0), m); mesh.castShadow = true; return mesh;
  }

  crowd(amount) {
    const S = STAND, r = rng(91), spots = [];
    for (let row = 0; row < S.tiers; row++) for (let k = S.from + 1; k < S.to - 1; k += 1.45) {
      const w = (Math.floor(k) - S.from) % 18; if (w >= 7 && w <= 10) continue; // aisles
      if (r() > 0.5 * amount) continue;
      const a = Math.floor(k), f = k - a, o = -(S.front + row * S.deep + 0.85), p = at(this.T, a, o), q = at(this.T, a + 1, o);
      spots.push({ x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, y: this.Y + S.base + row * S.rise, h: Math.atan2(this.T.nx[p.i], this.T.nz[p.i]) + (r() - 0.5) * 0.5, s: 0.86 + r() * 0.2 });
    }
    const arm = (g, v) => { g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
    const limb = (s) => arm(new THREE.CapsuleGeometry(0.12, 0.5, 1, 5).rotateZ(-s * 0.4).translate(s * 0.5, 1.66, 0), 1), hand = (s) => arm(new THREE.SphereGeometry(0.16, 5, 4).translate(s * 0.66, 2.05, 0), 1);
    const parts = [
      [mergeGeometries([arm(new THREE.CapsuleGeometry(0.37, 0.75, 2, 8).translate(0, 0.95, 0), 0), limb(-1), limb(1)]), [0x8d8678, 0x5d6673, 0x3c4656, 0xa9a294, 0x6d7565, 0x77695c, 0x4b4d52, 0xb4aea2]],
      [mergeGeometries([arm(new THREE.SphereGeometry(0.36, 9, 7).translate(0, 1.84, 0), 0), hand(-1), hand(1)]), [0xf2c6a0, 0xe0a578, 0xbd7c50, 0x8a5433, 0x5c3822]],
      [arm(new THREE.SphereGeometry(0.4, 9, 5, 0, 6.2832, 0, 1.5).rotateX(-0.35).translate(0, 1.9, -0.03), 0), [0x23242c, 0x4a3020, 0x7a5a34, 0x33363d, 0x8a7350]],
    ];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(); let first = null;
    for (const [geo, colors] of parts) {
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.35 });
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = this.time; sh.uniforms.uHype = this.hype;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aArm; uniform float uTime, uHype;').replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 me = instanceMatrix[3].xyz; float ph = fract(sin(dot(me.xz, vec2(12.99, 78.23))) * 43758.5) * 6.283;
          // Sitting still until something happens
          transformed.y += max(0., sin(uTime * (5. + ph * .5) + ph)) * .34 * uHype - aArm * .75 * max(0., 1. - uHype);
          transformed.x += aArm * sin(uTime * 10. + ph) * .16 * uHype;`);
      };
      mat.customProgramCacheKey = () => 'standcrowd';
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
      if (first) mesh.instanceMatrix = first.instanceMatrix; else spots.forEach((p, i) => mesh.setMatrixAt(i, m4.compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.h), s.setScalar(p.s))));
      first ||= mesh; for (let i = 0; i < spots.length; i++) mesh.setColorAt(i, col.set(colors[(r() * colors.length) | 0]));
      mesh.receiveShadow = true; mesh.computeBoundingSphere(); this.root.add(mesh);
    }
    this.fans = spots.length;
  }

  // Everything here is built square on and then turned: +x is the right of the road, +z faces the cars coming.
  arch() {
    const { T } = this, p = at(T, LINE, 0), g = this.gate = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(-T.nz[p.i], T.nx[p.i]);
    const steel = { c: 0x2a2c34, r: 0.35, m: 0.5 }, s = [];
    for (const d of [-1, 1]) s.push(shape(rbox(1.7, 16, 1.7, 0.15), { c: 0x26282f, r: 0.5 }, d * 12.4, 2.4, 0), shape(rbox(2.1, 0.4, 2.1, 0.12), { c: WHITE, r: 0.5 }, d * 12.4, 10.5, 0), shape(rbox(2.1, 0.9, 2.1, 0.12), { c: STONE, r: 0.7 }, d * 12.4, 0.3, 0));
    for (const y of [8.7, 10.1]) for (const z of [-1, -0.3]) s.push(shape(rod(0.12, 23.4), steel, 0, y, z, 0, 0, Math.PI / 2));
    g.add(this.mesh(join(s)));
    const board = this.words = twoFaced(2048, 224, 'START', (x, w, h, words) => {
      x.fillStyle = '#1b1c20'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9e6de';
      for (let a = 0; a < 37; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2 && (a < 2 || a > 34)) x.fillRect(a * 56, b * 56, 56, 56);
      x.font = 'italic 700 176px "Roboto Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(words, 380, h / 2 + 9); x.fillText(words, 1668, h / 2 + 9);
    });
    // The sign and lights lean back so they read from above
    const face = new THREE.MeshStandardMaterial({ map: board, roughness: 0.6, envMapIntensity: 0.3 }), dark = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.5 }), head = new THREE.Group(); head.position.set(0, 9.6, 0.7); head.rotation.x = -0.6; g.add(head);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(22.8, 2.5, 0.35), [dark, dark, dark, dark, face, dark]); sign.castShadow = true; head.add(sign);
    head.add(this.mesh(join(shape(rbox(8.6, 3.3, 0.7, 0.3), { c: 0x101013, r: 0.4 }, 0, 0, 0.25), [-1, 0, 1].map((i) => shape(new THREE.TorusGeometry(1.12, 0.13, 10, 32), { c: 0x3a3c44, r: 0.4, m: 0.5 }, i * 2.65, 0, 0.62)))));
    this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1.05, 24, 16).scale(1, 1, 0.45), new THREE.MeshBasicMaterial(), 3); const m = new THREE.Matrix4();
    for (let i = 0; i < 3; i++) { this.lamps.setMatrixAt(i, m.makeTranslation((i - 1) * 2.65, 0, 0.55)); this.lamps.setColorAt(i, new THREE.Color(0x1d0a0b)); }
    head.add(this.lamps); this.root.add(g);
  }
  // Red, red, red, then all green, in time with 3, 2, 1, Go.
  light(race) {
    const n = Math.ceil(race.count - 0.6), key = race.count > 0.6 ? 4 - Math.max(1, Math.min(3, n)) : race.time < 3 && !race.autopilot ? 'go' : 'off'; if (key === this.lit) return; this.lit = key;
    const q = new THREE.Color(); for (let i = 0; i < 3; i++) this.lamps.setColorAt(i, key === 'go' ? q.setRGB(0.05, 2.6, 0.3) : typeof key === 'number' && i < key ? q.setRGB(0.95, 0, 0.004) : q.set(0x1d0a0b)); this.lamps.instanceColor.needsUpdate = true;
  }

  people() {
    const { T } = this, fixed = [], yawOf = (p, i) => (p.lat < 0 ? 0.25 : Math.atan2(-T.tx[i], -T.tz[i])), big = 1.35;
    const place = (geos, x, y, z, yaw) => { const g = join(geos); g.scale(big, big, big); g.rotateY(yaw); g.translate(x, y, z); fixed.push(g); };
    const plinth = (q, y, trim) => fixed.push(shape(rod(1.25, 5, 1.15, 28), { c: WHITE, r: 0.5 }, q.x, y - 2.5, q.z), shape(rod(1.3, 0.28, 1.3, 28), glossy(trim), q.x, y - 0.2, q.z));
    const hold = (q, y, yaw, parts) => { // the raised arm, which moves
      const arm = new THREE.Group(), o = new THREE.Vector3(-0.38, 1.72, 0).multiplyScalar(big).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); arm.add(this.mesh(join(parts))); arm.scale.setScalar(big);
      arm.position.set(q.x + o.x, y + o.y, q.z + o.z); arm.rotation.order = 'YXZ'; arm.rotation.y = yaw; this.root.add(arm); return arm;
    };
    this.wavers = FLAGS.map((F, n) => {
      const q = at(T, F.k, F.lat), y = q.y + 1, yaw = yawOf(F, q.i); plinth(q, y, SLATE); place(racer({ skin: F.skin, hair: F.hair, long: true }), q.x, y, q.z, yaw);
      const arm = hold(q, y, yaw, [armUp(WHITE, SLATE), shape(rod(0.055, 4.4), { c: 0xb8b8bc, r: 0.3, m: 0.4 }, 0, 2.3, 0)]), cloth = this.flag(3.6, 2.4); cloth.position.set(0.05, 3.3, 0); arm.add(cloth); return { arm, cloth, ph: n * 1.7, yaw };
    });
    this.poppers = PODIUM.map((F, n) => {
      const q = at(T, F.k, beside(T, F.k)), y = q.y + F.up, yaw = yawOf({ lat: SIDE }, q.i), turn = Math.atan2(-T.nz[q.i], T.nx[q.i]) + Math.PI / 2;
      fixed.push(shape(rbox(2.9, F.up + 6, 2.8, 0.12), { c: WHITE, r: 0.6 }, q.x, q.y + (F.up - 6) / 2, q.z, 0, turn), shape(rbox(3, 0.18, 2.9, 0.08), glossy(SLATE), q.x, q.y + F.up - 0.07, q.z, 0, turn));
      const num = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ map: picture(128, 128, (x) => { x.fillStyle = '#e9e6de'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#33363d'; x.font = 'italic 700 124px "Roboto Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(F.txt, 60, 72); }), roughness: 0.6 }));
      num.position.set(q.x + T.nx[q.i] * 1.43, q.y + F.up - 0.62, q.z + T.nz[q.i] * 1.43); num.rotation.y = turn; this.root.add(num);
      const suit = [0xd8d4ca, 0x6f7885, 0x8a7f70][n]; place(racer({ suit, skin: [0xf2c6a0, 0x8a5433, 0xe0a578][n], hair: [0x2b2018, 0x15131a, 0x7a4a22][n], long: n === 1 }), q.x, y, q.z, yaw);
      const glass = { c: 0x0f6b35, r: 0.15 }, arm = hold(q, y, yaw, [armUp(suit, SLATE), shape(rod(0.17, 0.62), glass, 0, 1.12, 0), shape(rod(0.17, 0.3, 0.07), glass, 0, 1.57, 0), shape(rod(0.085, 0.3), { c: GOLD, r: 0.3, m: 0.5 }, 0, 1.8, 0), shape(rod(0.178, 0.26), { c: 0xf4e6b8, r: 0.6 }, 0, 1.1, 0)]);
      return { arm, yaw, ph: n * 1.3, wait: 0, pour: 0, tip: new THREE.Vector3() };
    });
    this.root.add(this.mesh(join(fixed)));
  }

  update(dt, { race, focus, fx }) {
    const { T } = this, home = at(T, LINE, 0), near = Math.hypot(focus.x - home.x, focus.z - home.z) < 105, p = race.player; this.light(race); this.words.last(lastLap(race));
    if (race.over && !this.over) { this.party = 5; this.sky = 8; this.poppers.forEach((P, n) => { P.wait = 0.15 + n * 0.25; P.pour = 0; }); }
    if (!race.over) this.party = this.sky = 0; this.over = race.over;
    this.party = Math.max(0, this.party - dt); this.sky = Math.max(0, this.sky - dt);
    // Calm until your last run to the line, then it builds
    const left = (race.laps - p.lap) * race.T.n - race.T.prog(p.i), want = race.over ? 1 : race.time > 5 && left < 260 ? 0.75 * (1 - left / 320) : 0;
    this.up += (want - this.up) * Math.min(1, dt * (race.over ? 6 : 3)); this.hype.value = this.up * (this.party > 0 ? 1.7 : 1);
    if (!near) return;
    const u = this.up;
    for (const W of this.wavers) { // flags stay furled and still at the start
      W.ph += dt * (3 + 4 * u); W.arm.rotation.z = Math.sin(W.ph) * 0.8 * u; W.arm.rotation.x = 0.12 + (0.25 + Math.cos(W.ph * 2) * 0.22) * u; W.arm.rotation.y = W.yaw + Math.cos(W.ph) * 0.45 * u; W.cloth.scale.x = 0.1 + 0.9 * Math.min(1, u * 1.6);
    }
    for (const P of this.poppers) { // bottles hang at their sides, then get shaken and popped
      P.ph += dt * (P.pour > 0 ? 6 : 17); const live = race.over ? 1 : u * 0.6;
      P.arm.rotation.z = 2.75 * (1 - Math.min(1, u * 1.3)) + (Math.sin(P.ph) * (P.pour > 0 ? 0.42 : 0.16) + 0.1) * live; P.arm.rotation.x = (0.3 + (P.pour > 0 ? Math.cos(P.ph * 0.7) * 0.25 : 0)) * live;
      if (!race.over) continue;
      if (P.pour > 0) {
        P.pour -= dt; P.arm.updateMatrixWorld(); const a = P.tip.set(0, 1.98, 0).applyMatrix4(P.arm.matrixWorld), d = P.arm.localToWorld(new THREE.Vector3(0, 3, 0)).sub(a).normalize(), v = 7 + P.pour * 4;
        for (let n = dt * 130 * Math.min(1, P.pour * 2 + 0.2); n > 0; n--) if (Math.random() < n) fx.emit('foam', a.x, a.y, a.z, d.x * v, d.y * v, d.z * v);
      } else if ((P.wait -= dt) <= 0) { this.heard?.('cork', home); P.pour = 1.8 + Math.random() * 0.6; P.wait = 0.7 + Math.random() * 1.2 + (this.sky > 0 ? 0 : 3); for (let n = 0; n < 12; n++) fx.emit('foam', ...P.arm.localToWorld(P.tip.set(0, 1.98, 0)).toArray(), (Math.random() - 0.5) * 7, 7, (Math.random() - 0.5) * 7); }
    }
    // Confetti from the top of both towers
    if (this.party > 0) for (const side of [-12.4, 12.4]) for (let n = dt * 95 * Math.min(1, this.party); n > 0; n--) if (Math.random() < n) {
      const p = at(T, LINE, side), v = 5 + Math.random() * 11, a = (Math.random() - 0.5) * 16; fx.emit(`paper${(Math.random() * 5) | 0}`, p.x, p.y + 11.2, p.z, -Math.sign(side) * T.nx[p.i] * v + T.tx[p.i] * a, 4 + Math.random() * 6, -Math.sign(side) * T.nz[p.i] * v + T.tz[p.i] * a);
    }
    // Fireworks over the stand when you finish
    if (this.sky > 0 && Math.random() < dt * 4.5) {
      const p = at(T, -20 + Math.random() * 50, -12 - Math.random() * 20), y = p.y + 17 + Math.random() * 8, kind = `star${(Math.random() * 4) | 0}`; this.heard?.('firework', p);
      for (let n = 0; n < 34; n++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = 15; fx.emit(kind, p.x, y, p.z, Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v); }
    }
  }
}
