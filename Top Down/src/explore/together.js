// A friend on the island with you. Each of you rides on your own screen, so your bike answers at once, and says where it is 25 times a second. The
// other one is shown where it must have got to by now, the same way as in a race (duel.js), but nobody is in charge here: there is no start, no
// laps, and what happens to a bike is up to whoever rides it. Pure logic. The traffic is not shared: each of you has your own. The riders who go
// round the jumps (crew.js) are: whoever was here first looks after them and says where they are, and the one who came to join only shows them.
import { PACE, SURF, DOTS } from '../sim.js';
import { GARAGE, touch } from '../shape.js';
import { rolled } from '../crash.js';
import { later } from '../tricks.js';
import { RIDE } from './ride.js';
import { TREE } from './square.js';

const EVERY = 0.04, AHEAD = 0.35, QUIET = 0.7; // seconds: between reports, how far ahead a bike is guessed, and how long without news before it stands still
const JUMP = 14; // further out than this it was put somewhere else, so no sliding
const RIDER = 4, ROLL = 5, SLOW = 0.08, CALL = 1; // reports about the other riders: one that is really riding, and where they all are, for the map and for carrying on without you. And how often
const KIND = 3, AGE = 1e6; // what a report is, apart from those of a race. The time in it starts again every AGE milliseconds, as big numbers lose their last figures on the way
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GROUND = Object.keys(SURF);

// What is said about a bike. MOVE is worked out from there, EASE glides, DOWN are seconds counting down, KEEP is as it is
const MOVE = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'h', 'yaw', 'twist'], EASE = ['steer', 'drift', 'pitch', 'tilt', 'size'], DOWN = ['boost', 'daze', 'spin', 'flipT', 'padT'], KEEP = ['airT', 'spinT', 'turns', 'flipL', 'flipDir', 'flipN', 'spill', 'run', 'trick', 'trickT', 'heldT', 'trickL', 'loop', 'loopV'];
const ALL = [...MOVE, ...EASE, ...DOWN, ...KEEP], FLAGS = ['air', 'inWater'], SIZE = ALL.length + 5; // and what it is, when, which bike, what it rides on, and the flags
const most = (k) => ({ x: 5000, y: 2000, z: 5000, vx: 500, vy: 500, vz: 500 }[k] || 1e4); // anything beyond is nonsense, and would do harm

// A bike that somebody else says where it is
class Far {
  constructor(race, c) { this.race = race; this.c = c; this.told = this.at = null; }
  // What is said about it, checked. Gives back null if it is nonsense or came too late
  read(v, now) {
    if (!GARAGE.includes(v[2]) || !(v[1] >= 0 && v[1] <= AGE)) return null; const p = {}; for (let i = 0; i < ALL.length; i++) { if (!(Math.abs(v[5 + i]) <= most(ALL[i]))) return null; p[ALL[i]] = v[5 + i]; }
    let late = (now - v[1]) % AGE; if (late < 0) late += AGE; if (late > AGE / 2) late -= AGE; if (late > 3000 || late < -1000) late = 0; // the clocks do not agree yet
    p.when = now - Math.max(0, late); if (this.told && p.when < this.told.when && this.told.when - p.when < 1000) return null; // overtaken by a later one
    FLAGS.forEach((k, i) => { p[k] = !!(v[4] & (1 << i)); }); p.style = v[2]; p.surf = GROUND[v[3]] || 'lawn'; p.spinT ||= 1; p.flipL ||= 1; p.size = clamp(p.size || 1, 0.3, 3); this.told = p; return p;
  }
  // Where it must have got to by now. dt: seconds in the game, which runs faster (see PACE)
  show(dt, now) {
    const { c, told: p, race: { w } } = this, late = (now - p.when) / 1000, age = clamp(late, 0, AHEAD) * PACE, quiet = late > QUIET, spin = clamp(p.yaw + p.twist, -4, 4), turn = p.air || quiet ? 0 : spin * age, cs = Math.cos(turn / 2), sn = Math.sin(turn / 2);
    const x = p.x + (p.vx * cs - p.vz * sn) * age, z = p.z + (p.vz * cs + p.vx * sn) * age, h = p.h + spin * age, vx = quiet ? 0 : p.vx * Math.cos(turn) - p.vz * Math.sin(turn), vz = quiet ? 0 : p.vz * Math.cos(turn) + p.vx * Math.sin(turn); let y = p.y + p.vy * age - (p.air ? 12 * age * age : 0);
    const g = w.floor(x, z, y + 1.5); let air = p.air; if (air && y < g) { y = g; air = false; } else if (!air && Math.abs(g - y) < 2.5) y = g; // it keeps to the ground, also where that is not what it was a moment ago
    let q = this.at; const flew = q?.air; if (!q || Math.hypot(x - q.x, z - q.z) > JUMP || Math.abs(y - q.y) > JUMP) { q = this.at = { x, y, z, h }; for (const k of EASE) q[k] = p[k]; }
    else { const k = 1 - Math.exp(-9 * dt), e = 1 - Math.exp(-16 * dt); q.x += vx * dt; q.z += vz * dt; q.x += (x - q.x) * k; q.z += (z - q.z) * k; q.y += (y - q.y) * (1 - Math.exp(-22 * dt)); q.h = wrap(q.h + wrap(h - q.h) * e); for (const f of EASE) q[f] += (p[f] - q[f]) * e; }
    if (!air) q.y = Math.max(q.y, w.floor(q.x, q.z, q.y + 2.5) - 0.35); // up a steep bank it would lag behind, down inside it
    q.air = air; Object.assign(c, { x: q.x, y: q.y, z: q.z, h: q.h, vx, vz, vy: quiet ? 0 : p.vy, yaw: p.yaw, twist: p.twist, air, inWater: p.inWater, surf: p.surf, style: p.style, item: null, fell: 0, out: 0, invuln: 0 }); c.color = p.style === this.race.player.style ? 0xefb23a : DOTS[p.style]; // the same bike as yours: gold on the map
    for (const k of EASE) c[k] = q[k]; for (const k of DOWN) c[k] = Math.max(0, p[k] - age); for (const k of KEEP) c[k] = p[k]; c.zoom = 0; later(c, age); if (c.loopV) c.loop = clamp(c.loop + c.loopV * age, -60, 60);
    const a = Math.cos(c.h), b = Math.sin(c.h); c.speed = c.vx * a + c.vz * b; c.slip = air ? 0 : c.vz * a - c.vx * b; c.whirl = c.spin > 0 ? (c.spin / c.spinT) * c.turns * 6.283 : 0; c.roll = rolled(c); if (flew && !air) c.landed = Math.max(c.landed, Math.min(34, -p.vy));
  }
  // Two bikes are never in the same place. Yours gives way here, and theirs over there
  meet(me) {
    const { c } = this; if (c.gone || !this.at || Math.abs(me.y - c.y) > 1.6 || Math.abs(me.x - c.x) > 9 || Math.abs(me.z - c.z) > 9) return; const hit = touch(me, c); if (!hit) return; const [nx, nz, deep] = hit, d = Math.min(deep, 1); me.x -= nx * d; me.z -= nz * d;
    const into = (me.vx - c.vx) * nx + (me.vz - c.vz) * nz; if (into <= 0) return; me.vx -= nx * into * 0.7; me.vz -= nz * into * 0.7; if (into > 3) me.hit = Math.max(me.hit, Math.min(16, into * 0.6)); // a knock, and nobody comes off for it
  }
}

export class Together extends Far {
  constructor(race) { super(race, race.all[1]); this.stood = null; this.here = false; this.c.gone = true; this.others = (race.gang?.riders || []).map((r) => new Far(race, r.c)); this.slow = this.call = 0; this.t = 0; this.met = false; this.fetch = false; this.fast = this.send = () => {}; this.now = () => performance.now(); }
  // fast(numbers) may get lost, send(message) always arrives. now(): milliseconds, the same for both of you. guest: whether you came to join them, and so start beside them (boolean or function)
  connect({ fast, send, now, guest, change }) { Object.assign(this, { fast, send, now, guest, change }); }
  get isGuest() { return typeof this.guest === 'function' ? this.guest() : !!this.guest; }

  // Once a frame, for as long as there is a line. secs: real time
  tick(secs) {
    this.t += secs; if (this.t >= EVERY) { this.t = 0; this.fast(this.report()); } const G = this.race.gang;
    if (G && !this.isGuest && this.here) { this.slow += secs; this.call += secs; if (this.slow >= SLOW) { this.slow = 0; G.riders.forEach((r, k) => { if (r.live) this.fast(this.report(r.c, RIDER, k)); }); } if (this.call >= CALL) { this.call = 0; this.fast(new Float32Array([ROLL, ...G.roll()])); } }
    if (this.fetch) {
      const p = this.race.player;
      if (performance.now() - this.fetch.at > 6000 || Math.hypot(p.x - this.fetch.x, p.z - this.fetch.z) > 12) this.fetch = null;
      else if (this.stood) { this.fetch = null; this.race.beside(this.stood); }
    } }
  // n: which of the riders it is, if it is one of them
  report(c = this.race.player, kind = KIND, n = null) { const v = new Float32Array(n === null ? SIZE : SIZE + 1); if (n !== null) v[SIZE] = n; v[0] = kind; v[1] = this.now() % AGE; v[2] = c.style; v[3] = Math.max(0, GROUND.indexOf(c.surf)); FLAGS.forEach((k, i) => { if (c[k]) v[4] += 1 << i; }); ALL.forEach((k, i) => { v[5 + i] = c[k] || 0; }); return v; }
  data(buffer) {
    if (!(buffer.byteLength > 8) || buffer.byteLength % 4) return; const v = new Float32Array(buffer), G = this.race.gang;
    if (v[0] === ROLL) { if (this.isGuest && this.here && G?.read([...v.subarray(1)])) G.leave(true); return; }
    if (v[0] === RIDER) { const F = this.others[v[SIZE]]; if (v.length === SIZE + 1 && F && this.isGuest && this.here && G?.remote) F.read(v, this.now()); return; }
    if (v[0] !== KIND || v.length !== SIZE) return; const p = this.read(v, this.now()); if (!p) return; if (!p.air && p.y > RIDE.deep && !(p.flipT > 0)) this.stood = { x: p.x, y: p.y, z: p.z, h: p.h };
    if (!this.here) { this.at = null; Object.assign(this.c, { far: true, name: 'Your friend', called: 'your friend' }); this.here = true; this.c.gone = false; this.race.news.push({ type: 'friend', here: true, back: this.met }); if (this.isGuest && !this.met) this.fetch = { at: performance.now(), x: this.race.player.x, z: this.race.player.z }; this.met = true; this.change?.(); }
  }
  // left: for good. lost: the line went dead, and it is looking for them
  gone({ left = false, lost = false } = {}) { this.told = this.at = this.stood = null; this.fetch = null; if (!this.here) return; this.here = false; this.c.gone = true; for (const F of this.others) F.told = F.at = null; this.race.gang?.leave(false); this.race.news.push({ type: 'friend', left, lost }); if (left) this.met = false; this.change?.(); }
  // One of the big jumps came off, a challenge started/finished, or police gave chase: they hear of it, and you of theirs
  made(e) { if (this.here) this.send({ t: 'e', e: 'made', n: this.race.w.jumps.indexOf(e.J), d: Math.round(e.dist) }); }
  job(what, id) { if (this.here && typeof id === 'string') this.send({ t: 'e', e: what === 'won' ? 'wonJob' : 'job', id }); }
  fuzz() { if (this.here) this.send({ t: 'e', e: 'fuzz' }); }
  message(m) {
    if (!this.here || !m || typeof m !== 'object') return;
    if (m.e === 'made') { const J = Number.isInteger(m.n) ? this.race.w.jumps[m.n] : null; if (!J || !(m.d > 0 && m.d < 2000)) return; this.race.gang?.cheer(this.c); this.race.news.push({ type: 'friend', made: J, dist: Math.round(m.d) }); return; }
    if ((m.e === 'job' || m.e === 'wonJob') && typeof m.id === 'string') { const P = this.race.jobs?.pads?.find((p) => p.J.id === m.id); if (!P) return; this.race.news.push({ type: 'friend', [m.e]: P.J.name, jobId: P.J.id }); return; }
    if (m.e === 'fuzz') { this.race.news.push({ type: 'friend', fuzz: true }); }
  }

  // The riders, on the side that only sees them. Without news for a while they are somewhere else
  ride(dt) { const now = this.now(); for (const F of this.others) { const old = F.told ? now - F.told.when : 1e9; F.c.gone = old > 1200; if (F.c.gone) { F.at = null; if (F.told) { F.told = null; F.c.air = F.c.inWater = false; } continue; } F.show(dt, now); } }
  // Where they are by now. dt: seconds in the game, which runs faster (see PACE)
  drive(dt) { if (this.here && this.told) { this.show(dt, this.now()); this.fell(this.c); } }
  // The small trees they ride over go down here as well
  fell(c) {
    const { w } = this.race, l = w.trunks?.(c.x, c.z); if (!l) return; for (let k = 0; k < l.length; k += TREE) { if (!l[k + 4] || Math.hypot(l[k] - c.x, l[k + 1] - c.z) > l[k + 3] + 1.4 || c.y > l[k + 2] + 4.4 || c.y < l[k + 2] - 4) continue; const id = l[k] * 4096 + l[k + 1]; if (w.down.has(id)) continue; const v = Math.hypot(c.vx, c.vz) || 1, e = [c.vx / v, c.vz / v]; w.down.set(id, e); this.race.news.push({ type: 'felled', x: l[k], z: l[k + 1], y: l[k + 2], id: l[k + 5], nx: e[0], nz: e[1], v }); }
  }
}
