// A friend on the island with you. Each of you rides on your own screen, so your bike answers at once, and says where it is 25 times a second. The
// other one is shown where it must have got to by now, the same way as in a race (duel.js), but nobody is in charge here: there is no start, no
// laps, and what happens to a bike is up to whoever rides it. Pure logic. The traffic is not shared: each of you has your own.
import { PACE, SURF, DOTS } from '../sim.js';
import { GARAGE, touch } from '../shape.js';
import { rolled } from '../crash.js';
import { TRICKS } from '../tricks.js';
import { RIDE } from './ride.js';
import { TREE } from './square.js';

const EVERY = 0.04, AHEAD = 0.35, QUIET = 0.7; // seconds: between reports, how far ahead a bike is guessed, and how long without news before it stands still
const JUMP = 14; // further out than this it was put somewhere else, so no sliding
const KIND = 3, AGE = 1e6; // what a report is, apart from those of a race. The time in it starts again every AGE milliseconds, as big numbers lose their last figures on the way
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GROUND = Object.keys(SURF);

// What is said about a bike. MOVE is worked out from there, EASE glides, DOWN are seconds counting down, KEEP is as it is
const MOVE = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'h', 'yaw', 'twist'], EASE = ['steer', 'drift', 'pitch', 'tilt', 'size'], DOWN = ['boost', 'daze', 'spin', 'flipT', 'padT'], KEEP = ['airT', 'spinT', 'turns', 'flipL', 'flipDir', 'flipN', 'spill', 'run', 'trick', 'trickT', 'trickL', 'loop', 'loopV'];
const ALL = [...MOVE, ...EASE, ...DOWN, ...KEEP], FLAGS = ['air', 'inWater'], SIZE = ALL.length + 5; // and what it is, when, which bike, what it rides on, and the flags
const most = (k) => ({ x: 5000, y: 2000, z: 5000, vx: 500, vy: 500, vz: 500 }[k] || 1e4); // anything beyond is nonsense, and would do harm

export class Together {
  constructor(race) { this.race = race; this.c = race.all[1]; this.told = this.at = this.stood = null; this.t = 0; this.met = false; this.fetch = false; this.fast = this.send = () => {}; this.now = () => performance.now(); }
  // fast(numbers) may get lost, send(message) always arrives. now(): milliseconds, the same for both of you. guest: whether you came to join them, and so start beside them
  connect({ fast, send, now, guest }) { Object.assign(this, { fast, send, now, guest }); }
  get here() { return this.race.cars.length > 1; }

  // Once a frame, for as long as there is a line. secs: real time
  tick(secs) { this.t += secs; if (this.t >= EVERY) { this.t = 0; this.fast(this.report()); } if (this.fetch && this.stood) { this.fetch = false; this.race.beside(this.stood); } }
  report() { const c = this.race.player, v = new Float32Array(SIZE); v[0] = KIND; v[1] = this.now() % AGE; v[2] = c.style; v[3] = Math.max(0, GROUND.indexOf(c.surf)); FLAGS.forEach((k, i) => { if (c[k]) v[4] += 1 << i; }); ALL.forEach((k, i) => { v[5 + i] = c[k] || 0; }); return v; }
  data(buffer) {
    if (buffer.byteLength !== SIZE * 4) return; const v = new Float32Array(buffer); if (v[0] !== KIND || !GARAGE.includes(v[2]) || !(v[1] >= 0 && v[1] <= AGE)) return; const p = {}; for (let i = 0; i < ALL.length; i++) { if (!(Math.abs(v[5 + i]) <= most(ALL[i]))) return; p[ALL[i]] = v[5 + i]; }
    const now = this.now(); let late = (now - v[1]) % AGE; if (late < 0) late += AGE; if (late > AGE / 2) late -= AGE; if (late > 3000 || late < -1000) late = 0; // the clocks do not agree yet
    p.when = now - Math.max(0, late); if (this.told && p.when < this.told.when && this.told.when - p.when < 1000) return; // overtaken by a later one
    FLAGS.forEach((k, i) => { p[k] = !!(v[4] & (1 << i)); }); p.style = v[2]; p.surf = GROUND[v[3]] || 'lawn'; p.spinT ||= 1; p.flipL ||= 1; p.size = clamp(p.size || 1, 0.3, 3); this.told = p; if (!p.air && p.y > RIDE.deep && !(p.flipT > 0)) this.stood = { x: p.x, y: p.y, z: p.z, h: p.h };
    if (!this.here) { this.at = null; Object.assign(this.c, { far: true, name: 'Your friend', called: 'your friend' }); this.race.cars = this.race.all; this.race.news.push({ type: 'friend', here: true, back: this.met }); if (this.guest && !this.met) this.fetch = true; this.met = true; }
  }
  // left: for good. lost: the line went dead, and it is looking for them
  gone({ left = false, lost = false } = {}) { this.told = this.at = this.stood = null; this.fetch = false; if (!this.here) return; this.race.cars = [this.race.player]; this.race.news.push({ type: 'friend', left, lost }); if (left) this.met = false; }
  // One of the big jumps came off: they hear of it, and you of theirs
  made(e) { if (this.here) this.send({ t: 'e', e: 'made', n: this.race.w.jumps.indexOf(e.J), d: Math.round(e.dist) }); }
  message(m) { const J = m.e === 'made' && Number.isInteger(m.n) ? this.race.w.jumps[m.n] : null; if (this.here && J && m.d > 0 && m.d < 2000) this.race.news.push({ type: 'friend', made: J, dist: Math.round(m.d) }); }

  // Where they are by now. dt: seconds in the game, which runs faster (see PACE)
  drive(dt) {
    const { c, told: p, race: { w } } = this; if (!this.here || !p) return; const late = (this.now() - p.when) / 1000, age = clamp(late, 0, AHEAD) * PACE, quiet = late > QUIET, spin = clamp(p.yaw + p.twist, -4, 4), turn = p.air || quiet ? 0 : spin * age, cs = Math.cos(turn / 2), sn = Math.sin(turn / 2);
    const x = p.x + (p.vx * cs - p.vz * sn) * age, z = p.z + (p.vz * cs + p.vx * sn) * age, h = p.h + spin * age, vx = quiet ? 0 : p.vx * Math.cos(turn) - p.vz * Math.sin(turn), vz = quiet ? 0 : p.vz * Math.cos(turn) + p.vx * Math.sin(turn); let y = p.y + p.vy * age - (p.air ? 12 * age * age : 0);
    const g = w.floor(x, z, y + 1.5); let air = p.air; if (air && y < g) { y = g; air = false; } else if (!air && Math.abs(g - y) < 2.5) y = g; // it keeps to the ground, also where that is not what it was a moment ago
    let q = this.at; const flew = q?.air; if (!q || Math.hypot(x - q.x, z - q.z) > JUMP || Math.abs(y - q.y) > JUMP) { q = this.at = { x, y, z, h }; for (const k of EASE) q[k] = p[k]; }
    else { const k = 1 - Math.exp(-9 * dt), e = 1 - Math.exp(-16 * dt); q.x += vx * dt; q.z += vz * dt; q.x += (x - q.x) * k; q.z += (z - q.z) * k; q.y += (y - q.y) * (1 - Math.exp(-22 * dt)); q.h = wrap(q.h + wrap(h - q.h) * e); for (const f of EASE) q[f] += (p[f] - q[f]) * e; }
    q.air = air; Object.assign(c, { x: q.x, y: q.y, z: q.z, h: q.h, vx, vz, vy: quiet ? 0 : p.vy, yaw: p.yaw, twist: p.twist, air, inWater: p.inWater, surf: p.surf, style: p.style, item: null, fell: 0, out: 0, invuln: 0 }); c.color = p.style === this.race.player.style ? 0xefb23a : DOTS[p.style]; // the same bike as yours: gold on the map
    for (const k of EASE) c[k] = q[k]; for (const k of DOWN) c[k] = Math.max(0, p[k] - age); for (const k of KEEP) c[k] = p[k]; c.zoom = 0; if (!TRICKS[c.trick]) c.trick = 0; else c.trickT = clamp(c.trickT + age, 0, TRICKS[c.trick].time); if (c.loopV) c.loop = clamp(c.loop + c.loopV * age, -60, 60);
    const a = Math.cos(c.h), b = Math.sin(c.h); c.speed = c.vx * a + c.vz * b; c.slip = air ? 0 : c.vz * a - c.vx * b; c.whirl = c.spin > 0 ? (c.spin / c.spinT) * c.turns * 6.283 : 0; c.roll = rolled(c); if (flew && !air) c.landed = Math.max(c.landed, Math.min(34, -p.vy)); this.fell(c);
  }
  // The small trees they ride over go down here as well
  fell(c) {
    const { w } = this.race, l = w.trunks?.(c.x, c.z); if (!l) return; for (let k = 0; k < l.length; k += TREE) { if (!l[k + 4] || Math.hypot(l[k] - c.x, l[k + 1] - c.z) > l[k + 3] + 1.4 || c.y > l[k + 2] + 4.4 || c.y < l[k + 2] - 4) continue; const id = l[k] * 4096 + l[k + 1]; if (w.down.has(id)) continue; const v = Math.hypot(c.vx, c.vz) || 1, e = [c.vx / v, c.vz / v]; w.down.set(id, e); this.race.news.push({ type: 'felled', x: l[k], z: l[k + 1], y: l[k + 2], id: l[k + 5], nx: e[0], nz: e[1], v }); }
  }
  // Two bikes are never in the same place. Yours gives way here, and theirs over there
  meet(me) {
    const { c } = this; if (!this.here || !this.at || Math.abs(me.y - c.y) > 1.6 || Math.abs(me.x - c.x) > 9 || Math.abs(me.z - c.z) > 9) return; const hit = touch(me, c); if (!hit) return; const [nx, nz, deep] = hit, d = Math.min(deep, 1); me.x -= nx * d; me.z -= nz * d;
    const into = (me.vx - c.vx) * nx + (me.vz - c.vz) * nz; if (into <= 0) return; me.vx -= nx * into * 0.7; me.vz -= nz * into * 0.7; if (into > 3) me.hit = Math.max(me.hit, Math.min(16, into * 0.6)); // a knock, and nobody comes off for it
  }
}
