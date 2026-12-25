// Start lights and the celebration at the line, for any map on a table. A scene
// extends this and fills in its own props: lamps, flags, bottles, poppers, spark.
import * as THREE from 'three';
import { lastLap } from './shapes.js';

export class TableParty {
  constructor(T, uniforms, line = 3) {
    this.T = T; this.root = new THREE.Group(); this.home = { x: T.x[line], y: T.y[line], z: T.z[line] }; this.up = this.party = this.sky = 0; this.time = uniforms.uTime; this.spots = [];
    this.flags = []; this.bottles = []; this.poppers = []; this.idle = [0.72, 0.27, 0.01]; this.dark = [0.16, 0.04, 0.01];
    this.look = new THREE.Vector3(3, 0, -13); // where the camera rests, measured from the line
  }
  // Red, red, red, then all green, in time with 3, 2, 1, Go.
  light(race) {
    const n = Math.ceil(race.count - 0.6), key = race.count > 0.6 ? 4 - Math.max(1, Math.min(3, n)) : race.time < 3 && !race.autopilot ? 'go' : 'off'; if (key === this.lit) return; this.lit = key;
    const q = new THREE.Color(); for (let i = 0; i < 3; i++) this.lamps.setColorAt(i, key === 'go' ? q.setRGB(0, 0.8, 0.06) : typeof key === 'number' && i < key ? q.setRGB(1.5, 0.01, 0.01) : key === 'off' ? q.setRGB(...this.idle) : q.setRGB(...this.dark)); this.lamps.instanceColor.needsUpdate = true;
  }
  update(dt, { race, focus, fx }) {
    const { home } = this, { T } = race, p = race.player, R = (a, b) => a + Math.random() * (b - a); this.light(race); this.words?.last(lastLap(race)); // words: the sign, see sign() in shapes.js
    if (race.over && !this.over) { this.party = 5; this.sky = 8; this.bottles.forEach((B, n) => { B.wait = 0.2 + n * 0.4; B.pour = 0; }); } if (!race.over) this.party = this.sky = 0; this.over = race.over;
    this.party = Math.max(0, this.party - dt); this.sky = Math.max(0, this.sky - dt);
    // Calm until your last run to the line, then it builds
    const left = (race.laps - p.lap) * T.n - T.prog(p.i), want = race.over ? 1 : race.time > 5 && left < 260 ? 0.75 * (1 - left / 320) : 0; this.up += (want - this.up) * Math.min(1, dt * (race.over ? 6 : 3));
    if (Math.hypot(focus.x - home.x, focus.z - home.z) > 105) return; const u = this.up;
    for (const F of this.flags) { F.ph += dt * (3 + 4 * u); F.g.rotation.set(Math.sin(F.ph) * 0.22 * u, Math.cos(F.ph) * 0.4 * u, Math.sin(F.ph * 0.9) * 0.3 * u); F.f.scale.x = 0.12 + 0.88 * Math.min(1, u * 1.6); }
    for (const B of this.bottles) {
      B.ph += dt * 22; const shake = race.over && B.pour <= 0 ? 1 : 0; B.g.rotation.set(Math.sin(B.ph) * 0.07 * shake, 0, Math.sin(B.ph * 0.8) * 0.1 * shake); if (!race.over) { B.pour = 0; continue; }
      if (B.pour > 0) { B.pour -= dt; const v = 12 + B.pour * 5; for (let n = dt * 150 * Math.min(1, B.pour * 2 + 0.2); n > 0; n--) if (Math.random() < n) fx.emit('foam', B.x, B.top ?? 14, B.z, R(-3, 3), v, R(-1, 4)); }
      else if ((B.wait -= dt) <= 0) { this.heard?.('cork', home); B.pour = R(1.8, 2.4); B.wait = R(0.7, 1.9) + (this.sky > 0 ? 0 : 3); }
    }
    if (this.party > 0) for (const P of this.poppers) for (let n = dt * 190 * Math.min(1, this.party); n > 0; n--) if (Math.random() < n) { const v = -P.side * R(3, 26); fx.emit(`paper${(Math.random() * 5) | 0}`, P.x, P.y, P.z, P.n[0] * v + R(-24, 12), R(9, 19), P.n[1] * v + R(-4, 4), 1.25); }
    if (this.sky > 0 || u > 0.4) { const S0 = this.spark; for (let n = dt * (this.sky > 0 ? 90 : 25); n > 0; n--) if (Math.random() < n) { const a = R(0, 6.283), v = R(4, 11); fx.emit(`star${(Math.random() * 2) | 0}`, S0.x, S0.y, S0.z, Math.cos(a) * v, R(1, 9), Math.sin(a) * v, 0.6); } }
    if (this.sky > 0 && Math.random() < dt * 3.6) { const x = home.x + R(-26, 34), y = R(16, 25), z = home.z - R(10, 34), kind = `star${(Math.random() * 4) | 0}`; this.heard?.('firework', { x, z }); for (let n = 0; n < 34; n++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = 15; fx.emit(kind, x, y, z, Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v); } }
  }
}
