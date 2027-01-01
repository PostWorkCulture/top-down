// Machines and other moving dangers, for any map. Pure logic, no drawing, so it can be tested on its own.
// In a map file:
//   hazards: [
//     { kind: 'press', look, u, lat, w, l, period, phase }      slams down on the beat: a hammer, a saw, jaws. w and l: half its size across
//                                                            and along the road. full: covers the whole road, so it flips you on instead of blocking you
//     { kind: 'mover', look, way, r, ... }                   something solid on the move. soft: bumps you instead of spinning you. way is one of
//         cross: { u, side, from, to, period, speed }        rolls over the road every so often
//         swing: { u, lat, reach, period }                   back and forth
//         sweep: { u, from, to, secs, period, lift }         a blade that comes past low and goes up again
//         ride:  { span: [from, to], lat, speed, at }        along the road, round and round the same stretch. speed can be backwards
//         loop:  { path: [[x, z], ...], speed, at }          its own circuit
//         chase: { from, speed, sway }                       the last lap only: along the whole road
//         wag:   { x, z, dist, mid, swing, period }          a point on something that swings to and fro about x, z: a tail
//       last: true                                           only on the last lap
//       push: 0.5                                            half as strong a shove
//     { kind: 'belt', span: [from, to], lat: [from, to], v } moving floor, v forwards along the road
//     { kind: 'pull', x, z, r, pull, swirl }                 whirlpool
//     { kind: 'ripple', x, z, r, speed, period, up, push, floor }  a wave spreading out over the water
//     { kind: 'disc', x, z, r, rate, fast }                  turning floor, radians a second. fast: on the last lap
//     { kind: 'keys', span: [from, to], size }               something that plays as you drive over it, size samples to a key
//     { kind: 'drum', x, z, r, up, note }                    throws you in the air
//     { kind: 'shove', u, push, start }                      fires cars along the road. start: when the lights go green as well
//     { kind: 'lost', span: [from, to], side, keep, name }   the last lap: half the road falls away, all but `keep` from its middle
//     { kind: 'slice', u, len, left }                       a piece of the main road is lifted out just ahead of the leader and leaves a hole to jump, with a
//                                                            ramp each side. left: how many laps are left to race when it goes, counting that one
//     { kind: 'flood', levels: [...], floor, box }           water that changes each lap
//     { kind: 'gift', u, lap, room, back, what, l }          a wrapped present right across the road. The first car bursts it and what is inside is
//                                                            thrown out ahead: balls, a jack-in-the-box, robots or sweets, new every time. lap: the
//                                                            first lap it stands there. room: how far ahead is clear for things to land.
//                                                            back: where it goes when the track runs backwards. what: always this inside, or nothing at all
//     { kind: 'pit', u, lat, r }                            a round hole in the road that you can fall down
//     { kind: 'tilt', push, period, lean, floor, rolling, loose }  the ground leans one way and then another, and everything above `floor` slides
//                                                            to the low side: cars at `push`, and marbles a moment before them. lean: seconds of each period spent
//                                                            leaning. rolling: marbles on the road, [{ u, r, back, n, last }], back: how far along it they may go.
//                                                            loose: marbles on open ground, [{ box, n, r, board }], board: that ground leans too
//     { kind: 'ray', to, u, lat, r, reach, period, full }     light on the road that changes your size for a few seconds: to 'tiny' or 'huge'.
//                                                            reach: it wanders this far each side. full: right across the road
//     { kind: 'ooze', u, name, secs, surf, at }              the last lap: patches of something spread over the road, at: [{ u, lat, rx, rz }]
//     { kind: 'last', name, u }                              only says when the last lap has begun, for the scene to use
//   ]
// Solids with a `kick` (see wild.js) are bumpers.
import { spot, locate, sampleOf } from './track.js';
import { spinOut } from './sim.js';
import { resize } from './size.js';
import { body, near, reach, room } from './shape.js';
import { dice, seeded } from './luck.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), TAU = Math.PI * 2, wrap = (v, n) => ((v % n) + n) % n;
// The leader is on the last lap, and has reached the point u if there is one
const finale = (T, race, i = -1) => { const L = race.order?.[0]; if (race.solo || (race.duel && !race.duel.ending())) return false; /* a time trial has no last lap */ if (!L || L.finished || L.lap !== race.laps - 1) return !!(L && (L.finished || L.lap >= race.laps)); if (i < 0) return true; const d = i - T.prog(L.i); return d < 95; };
// Where a stretch of the normal road ended up in this layout: [sample, 1 or -1 for which way it runs]
const stretch = (T, [a, b]) => { const B = T.base || T, from = sampleOf(B, a), to = sampleOf(B, b), way = T.spec?.reverse ? -1 : 1, out = []; for (let k = 0, n = (to - from + B.n) % B.n; k <= n; k++) { const q = (from + k) % B.n, i = T.base ? T.of[q] : q; if (i >= 0) out.push([i, way, k]); } return out; };

class Press {
  constructor(T, D, play) { this.T = T; this.play = play; this.D = D = { fall: 0.13, down: 0.5, lift: 0.6, warn: 1, ...D }; const i = (this.i = spot(T, D)); this.lat = D.lat || 0; this.x = T.x[i] + T.nx[i] * this.lat; this.y = T.y[i]; this.z = T.z[i] + T.nz[i] * this.lat; this.reset(); }
  reset() { this.k = 0; this.warn = false; this.beats = 0; }
  update(dt, race, clock) {
    const { T, D, i, play } = this, t = wrap(clock + (D.phase ?? 0), D.period), was = this.k, up = t - D.fall - D.down;
    this.k = t < D.fall ? (t / D.fall) ** 2 : up < 0 ? 1 : up < D.lift ? 1 - ease(up / D.lift) : 0; this.warn = t > D.period - D.warn;
    const down = was < 1 && this.k === 1 && up < 0; if (down) { this.beats++; play.emit('strike', this, { look: D.look, w: D.w }); } if (this.k < 0.5) return;
    for (const c of race.cars) {
      const dx = c.x - this.x, dz = c.z - this.z; if (Math.abs(dx) > 30 || Math.abs(dz) > 30 || Math.abs(c.y - this.y) > 2.6 || c.out || c.invuln) continue;
      const a = dx * T.tx[i] + dz * T.tz[i], l = dx * T.nx[i] + dz * T.nz[i], B = body(c), sa = a < 0 ? 1 : -1, sl = l < 0 ? 1 : -1, pad = reach(B, T.nx[i] * sl, T.nz[i] * sl), ea = D.l + reach(B, T.tx[i] * sa, T.tz[i] * sa) - Math.abs(a), el = D.w + pad - Math.abs(l); if (ea <= 0 || el <= 0) continue; // as far as its bodywork reaches towards it
      if (down || (D.full && !c.machT)) { c.machT = 1; c.vx *= 0.5; c.vz *= 0.5; c.hit = 16; spinOut(c, 0.9, 1); if (D.full) { c.vx += T.tx[i] * 14; c.vz += T.tz[i] * 14; c.air = true; c.vy = 5; c.y += 0.1; } play.emit('rock', c, { car: c.id }); }
      if (D.full) continue;
      if (el < ea || down) { const s = this.lat ? -Math.sign(this.lat) : Math.sign(l) || 1, e = Math.sign(l) === s || !down ? Math.sign(l) || s : s, out = Math.min(D.w + pad - l * e, 3, Math.max(0, room(T, c.i, c, e) - c.lat * e)); c.x += T.nx[i] * e * out; c.z += T.nz[i] * e * out; c.lat += e * out; /* never into the wall beside it */ const v = (c.vx * T.nx[i] + c.vz * T.nz[i]) * e; if (v < 0) { c.vx -= T.nx[i] * e * v * 1.3; c.vz -= T.nz[i] * e * v * 1.3; } }
      else { const s = Math.sign(a) || -1, v = (c.vx * T.tx[i] + c.vz * T.tz[i]) * s; c.x += T.tx[i] * s * ea; c.z += T.tz[i] * s * ea; if (v < 0) { c.vx -= T.tx[i] * s * v * 1.35; c.vz -= T.tz[i] * s * v * 1.35; c.hit = Math.max(c.hit, -v); } const o = this.lat ? -Math.sign(this.lat) : Math.sign(l) || 1; c.vx += T.nx[i] * o * 30 * dt; c.vz += T.nz[i] * o * 30 * dt; }
    }
  }
  solid(S) { if (!this.D.full && (this.warn || this.k > 0.2)) S.push({ i: this.i, lat: this.lat, w: this.D.w }); }
}

// A car touching something round that moves. Returns how hard they met
function meet(o, c, play, { soft, tall, look, push = 1 }) {
  const far = o.r + 7; if (Math.abs(c.x - o.x) > far || Math.abs(c.z - o.z) > far || Math.abs(c.y - o.y) > tall || c.invuln || c.out) return 0;
  const [px, pz, w] = near(c, o.x, o.z), R = o.r + w, dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz); if (d >= R) return 0; // from the nearest part of the car, not its middle
  const ux = d > 0.01 ? dx / d : 1, uz = d > 0.01 ? dz / d : 0, rel = (o.vx - c.vx) * ux + (o.vz - c.vz) * uz, out = Math.min(R - d, 1); c.x += ux * out; c.z += uz * out; /* never far in one step, or a car caught against something flickers */ if (rel <= 0) return 0; const k = (soft ? 1.25 : 1.1) * push;
  c.vx += ux * rel * k; c.vz += uz * rel * k; c.hit = Math.max(c.hit, Math.min(16, rel * push)); if (c.machT || rel < 5) return rel; c.machT = 0.8;
  if (soft) play.emit('nudge', o, { car: c.id, v: rel * push, look }); else { if (!c.air) { c.air = true; c.vy = 4.2; c.y += 0.1; } spinOut(c, 0.9, 2); play.emit('rock', c, { car: c.id, look }); }
  return rel;
}

class Mover {
  constructor(T, D, play) {
    this.T = T; this.play = play; this.D = D; this.r = D.r; this.way = D.way;
    if (D.way === 'ride') { this.line = stretch(T, D.span); if (this.line[0]?.[1] < 0) this.line = this.line.slice(); } // still travels the way it always did, so against you when the track runs backwards
    else if (D.way === 'loop') { const P = D.path; this.cum = [0]; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; this.cum.push(this.cum[k] + Math.hypot(b[0] - a[0], b[1] - a[1])); } }
    else if (D.way === 'chase') this.start = Math.round(D.from * T.n); else if (D.way === 'wag') { this.y0 = Math.max(-999, T.lay(D.x, D.z)); let b = 1e9; for (let i = 0; i < T.n; i++) { const q = Math.hypot(T.x[i] - D.x, T.z[i] - D.z); if (q < b) { b = q; this.i = i; } } } else this.i = spot(T, D);
    this.reset();
  }
  reset() { this.t = this.D.at || 0; this.on = this.way !== 'chase' && this.way !== 'cross'; this.size = 1; this.roll = 0; this.x = this.z = 0; this.y = -999; this.h = 0; this.vx = this.vz = 0; this.fresh = true; this.go = 0; this.wait = 0; this.i ??= 0; }
  // Works out where it is now
  where(dt, race) {
    const { T, D } = this, at = (i, lat) => { this.i = i; this.lat = lat; this.x = T.x[i] + T.nx[i] * lat; this.z = T.z[i] + T.nz[i] * lat; this.y = T.wild[i] ? T.lay(this.x, this.z) : T.y[i]; };
    if (D.last) { if (!finale(T, race)) { this.on = this.out = false; this.fresh = true; this.t = D.at || 0; return; } if (!this.out) this.play.emit('loose', { x: D.path?.[0][0] ?? T.x[this.i], y: 0, z: D.path?.[0][1] ?? T.z[this.i] }, {}); this.on = this.out = true; }
    if (this.way === 'cross') { const d = (this.t % D.period) * D.speed, total = D.from + D.to; this.on = d < total; if (!this.on) { this.fresh = true; return; } at(this.i, D.side * (D.from - d)); this.size = Math.min(1, d / 5, (total - d) / 5); if (Math.abs(this.lat) > T.limit[this.i] + 1) this.y = Math.max(-999, T.lay(this.x, this.z)); }
    else if (this.way === 'swing') { const a = (this.t / D.period) * TAU; at(this.i, (D.lat || 0) + Math.sin(a) * D.reach); this.arm = Math.sin(a); }
    else if (this.way === 'wag') { const a = D.mid + Math.sin((this.t / D.period) * TAU) * D.swing; this.arm = a; this.x = D.x + Math.cos(a) * D.dist; this.z = D.z + Math.sin(a) * D.dist; this.y = this.y0; this.i = locate(T, this.x, this.z, this.i, 30); this.lat = (this.x - T.x[this.i]) * T.nx[this.i] + (this.z - T.z[this.i]) * T.nz[this.i]; }
    else if (this.way === 'sweep') { const f = (this.t % D.period) / D.secs; this.f = f; this.on = f < 1; at(this.i, D.from + (D.to - D.from) * Math.min(1, f)); this.y += (D.lift ?? 8) * (2 * Math.min(1, f) - 1) ** 2; if (!this.on) this.fresh = true; }
    else if (this.way === 'ride') { const L = this.line; if (!L.length) { this.on = false; return; } const d = wrap(this.t * D.speed, L.length), k = Math.floor(d), i = L[k][0]; if (D.speed < 0 ? k > (this.k ?? 0) : k < (this.k ?? 0)) this.fresh = true; this.k = k; at(i, D.lat * L[k][1]); const f = (d - k) * L[k][1]; this.x += T.tx[i] * f; this.z += T.tz[i] * f; this.h = Math.atan2(T.tz[i] * L[k][1], T.tx[i] * L[k][1]); this.size = Math.min(1, k / 8, (L.length - k) / 8); }
    else if (this.way === 'loop') { const P = D.path, n = P.length, d = wrap(this.t * D.speed, this.cum[n]); let k = 0; while (this.cum[k + 1] < d) k++; const a = P[k], b = P[(k + 1) % n], f = (d - this.cum[k]) / (this.cum[k + 1] - this.cum[k]); this.x = a[0] + (b[0] - a[0]) * f; this.z = a[1] + (b[1] - a[1]) * f; const w = Math.atan2(b[1] - a[1], b[0] - a[0]), dh = Math.atan2(Math.sin(w - this.h), Math.cos(w - this.h)); this.h += dh * Math.min(1, dt * 5);
      if (this.i === undefined || this.fresh) { let bd = 1e9; for (let i = 0; i < T.n; i += 2) { const q = Math.hypot(T.x[i] - this.x, T.z[i] - this.z); if (q < bd) { bd = q; this.i = i; } } } else this.i = locate(T, this.x, this.z, Math.min(this.i, T.n - 1), 30); this.lat = (this.x - T.x[this.i]) * T.nx[this.i] + (this.z - T.z[this.i]) * T.nz[this.i]; const g = T.lay(this.x, this.z); this.y = Math.abs(this.lat) < T.limit[this.i] && !T.wild[this.i] ? T.y[this.i] : g > -Infinity ? g : T.y[this.i]; }
    else { // chase
      if (!this.go) { this.on = false; if (!finale(T, race) || race.order[0].finished) return; const L = race.order[0]; if (D.ahead) { this.go = T.prog(L.i) + D.ahead; } else { const Z = race.order.filter((c) => !c.finished).at(-1); this.go = T.prog(Z.i) + (Z.lap - race.laps + 1) * T.n - 55; } this.go += D.at || 0; this.fresh = true; this.play.emit('loose', { x: T.x[wrap(Math.round(this.go), T.n)], y: 0, z: T.z[wrap(Math.round(this.go), T.n)] }, {}); }
      this.go += D.speed * dt; const p = wrap(this.go, T.n), k = Math.floor(p), i = k % T.n, j = (k + 1) % T.n, f = p - k; this.on = true; at(i, Math.sin(this.go * 0.022 + (D.at || 0)) * Math.min(D.sway, T.wild[i] ? 9 : T.limit[i] - this.r - 0.5)); this.x += (T.x[j] - T.x[i]) * f; this.z += (T.z[j] - T.z[i]) * f; this.y = T.gap[i] ? T.y[i] + 2 : this.y + ((T.y[j] || 0) - T.y[i]) * f; this.h = Math.atan2(T.tz[i], T.tx[i]);
    }
  }
  update(dt, race, clock) {
    const { T, D, play } = this, ox = this.x, oz = this.z; this.t += dt * (race.count > 0.6 ? 0 : 1) * (D.fast && finale(T, race) ? D.fast : 1); this.where(dt, race); if (!this.on) return;
    if (this.fresh || dt <= 0) { this.fresh = false; this.vx = this.vz = 0; } else { this.vx = (this.x - ox) / dt; this.vz = (this.z - oz) / dt; const v = Math.hypot(this.vx, this.vz); if (v > 60) this.vx = this.vz = 0; else this.roll += (v * dt) / this.r; }
    if (this.size < 0.5) return; for (const c of race.cars) meet(this, c, play, { soft: D.soft, tall: D.tall ?? this.r + 1.4, look: D.look, push: D.push });
  }
  solid(S) { if (this.on && this.lat !== undefined && Math.abs(this.lat) < (this.T.wild[this.i] ? 40 : 10.5) && this.y - this.T.y[this.i] < 4) S.push({ i: this.i, lat: this.lat, w: this.r * 0.75 }); else if (this.way === 'sweep' && (this.t % this.D.period) > this.D.period - 0.9) S.push({ i: this.i, lat: this.D.aim ?? 0, w: this.r * 0.8 }); }
}

class Belt {
  constructor(T, D) { this.T = T; this.D = D; this.v = D.v; this.at = new Map(stretch(T, D.span).map(([i, way]) => [i, way])); this.reset(); if (D.keep !== undefined) { T.line0 ??= T.line.slice(); const L = [...this.at]; L.forEach(([i, way], k) => { const f = ease(Math.min(1, k / 30, (L.length - k) / 30)); T.line[i] = T.line0[i] + (D.keep * way - T.line0[i]) * f; }); } }
  reset() { this.rate = 1; this.run = 0; }
  update(dt, race) {
    const { T, D } = this, fast = D.fast && finale(T, race) ? D.fast : 1; this.rate += (fast - this.rate) * Math.min(1, dt * 1.5); const v = this.v * this.rate; this.run += v * dt;
    for (const c of race.cars) { const way = this.at.get(c.i); if (!way || c.air || c.out) continue; const l = c.lat * way; if (l < D.lat[0] || l > D.lat[1]) continue; c.x += T.tx[c.i] * way * v * dt; c.z += T.tz[c.i] * way * v * dt; c.riding = v * way; }
  }
}

class Pull {
  constructor(T, D) { Object.assign(this, D); this.D = D; this.reset(); }
  reset() { this.power = this.D.last ? 0 : 1; }
  update(dt, race) {
    if (this.D.last) this.power += ((finale(race.T, race) ? 1 : 0) - this.power) * Math.min(1, dt * 0.8);
    for (const c of race.cars) { const dx = this.x - c.x, dz = this.z - c.z, d = Math.hypot(dx, dz); if (d > this.r || d < 1 || c.air || c.out || Math.abs(c.y - (this.y ?? c.y)) > 12) continue; const k = (1 - d / this.r) * this.power * dt; c.vx += (dx * this.pull - dz * this.swirl) / d * k; c.vz += (dz * this.pull + dx * this.swirl) / d * k; }
  }
}

class Ripple { // a wave spreading out from where the tap drips
  constructor(T, D, play) { this.T = T; this.D = D; this.play = play; this.x = D.x; this.z = D.z; this.reset(); }
  reset() { this.t = 0; this.r = 0; this.on = false; }
  update(dt, race) {
    const { D, T } = this, was = this.on; this.t = (this.t + dt) % D.period; this.r = this.t * D.speed; this.y = T.sea.y; this.on = this.r < D.r && this.y > D.floor; if (this.on && !was) this.play.emit('drip', this, {}); if (!this.on) return;
    for (const c of race.cars) { const dx = c.x - D.x, dz = c.z - D.z, d = Math.hypot(dx, dz); if (c.air || c.out || c.drumT > 0 || Math.abs(d - this.r) > 2.4 || Math.abs(c.y - this.y) > 2.5) continue; const k = 1 - this.r / D.r, ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0; c.drumT = 0.8; c.air = true; c.vy = 2.5 + D.up * k; c.y += 0.1; c.vx += ux * D.push * k; c.vz += uz * D.push * k; }
  }
}

class Disc {
  constructor(T, D) { this.T = T; this.D = D; this.reset(); }
  reset() { this.a = 0; this.rate = this.D.rate; }
  update(dt, race) {
    const { D } = this, want = D.fast && finale(this.T, race) ? D.fast : D.rate; this.rate += (want - this.rate) * Math.min(1, dt); const a = this.rate * dt, cs = Math.cos(a), sn = Math.sin(a); this.a += a;
    for (const c of race.cars) { const dx = c.x - D.x, dz = c.z - D.z; if (c.air || c.out || dx * dx + dz * dz > D.r * D.r || Math.abs(c.y - (D.y || 0)) > 2) continue; c.x = D.x + dx * cs - dz * sn; c.z = D.z + dx * sn + dz * cs; c.h += a; const vx = c.vx; c.vx = vx * cs - c.vz * sn; c.vz = vx * sn + c.vz * cs; }
  }
}

class Keys {
  constructor(T, D, play) { this.T = T; this.play = play; this.D = D; this.at = new Map(stretch(T, D.span).map(([i, , k]) => [i, Math.floor(k / D.size)])); this.count = Math.max(1, ...this.at.values()) + 1; this.glow = new Float32Array(this.count); this.who = new Int8Array(this.count); this.reset(); }
  reset() { this.last = []; this.glow.fill(0); }
  update(dt, race) {
    for (let k = 0; k < this.count; k++) this.glow[k] = Math.max(0, this.glow[k] - dt * 1.8);
    for (const c of race.cars) { const k = c.air ? undefined : this.at.get(c.i); if (k === this.last[c.id]) continue; this.last[c.id] = k; if (k === undefined || c.speed < 4) continue; this.glow[k] = 1; this.who[k] = c.id; this.play.emit('key', c, { car: c.id, n: k, look: this.D.look }); }
  }
}

class Drum {
  constructor(T, D, play) { Object.assign(this, D); this.T = T; this.D = D; this.play = play; this.y ??= Math.max(-999, T.lay(D.x, D.z)); this.reset(); }
  reset() { this.hit = 0; }
  update(dt, race) {
    this.hit = Math.max(0, this.hit - dt * 3);
    for (const c of race.cars) { const dx = c.x - this.x, dz = c.z - this.z; if (c.air || c.out || c.drumT > 0 || dx * dx + dz * dz > this.r * this.r || Math.abs(c.y - this.y) > 2) continue; c.air = true; c.vy = this.up; c.y += 0.1; c.drumT = 0.35; this.hit = 1; this.play.emit('drum', this, { car: c.id, note: this.note, look: this.D.look }); }
  }
}

class Shove {
  constructor(T, D, play) { this.T = T; this.D = D; this.play = play; this.i = spot(T, D); this.reset(); }
  reset() { this.fired = false; this.pull = 0; this.gone = 9; }
  fire(c) { const { T, D } = this; c.vx += T.tx[c.i] * D.push; c.vz += T.tz[c.i] * D.push; c.boost = Math.max(c.boost, D.boost || 0.8); c.shoveT = 1.5; }
  update(dt, race) {
    const { T, D, play } = this, grid = race.count > 0.6; this.gone += dt; this.pull = grid ? clamp((3.6 - race.count) / 2.8, 0, 1) : Math.max(0, this.pull - dt * 12);
    if (D.start && !grid && !this.fired) { this.fired = true; if (race.time < 1) { this.gone = 0; for (const c of race.cars) this.fire(c); play.emit('shove', { x: T.x[0], y: T.y[0], z: T.z[0] }, {}); } }
    for (const c of race.cars) { if (c.shoveT > 0 || c.air || c.out || c.i >= T.n || T.spec?.reverse) continue; const d = wrap(c.i - this.i, T.n); if (d > 5) continue; this.fire(c); this.gone = 0; play.emit('shove', c, { car: c.id }); }
  }
}

class Lost {
  constructor(T, D, play) { this.T = T; T.lostAt = this.keep = D.keep ?? 0.7; this.D = D; this.play = play; this.at = stretch(T, D.span).filter(([i]) => !T.gap[i]); this.side = D.side * (T.spec?.reverse ? -1 : 1); this.mid = this.at[this.at.length >> 1]?.[0] ?? -1; this.was = this.at.map(([i]) => (i < T.n ? T.clear[i] : 1)); this.reset(); }
  reset() { this.state = 'up'; this.f = 0; this.T.lost = null; this.at.forEach(([i], k) => { if (i < this.T.n) this.T.clear[i] = this.was[k]; }); if (this.line) { this.T.line.set(this.line); this.line = null; } }
  // Everybody's best line moves on to the half that is left
  swerve() { const { T } = this, a = this.at[0][0], b = this.at.at(-1)[0]; if (a >= T.n || this.line) return; this.line = T.line.slice(); const n = T.n, from = this.at.length > 1 && this.at[0][1] < 0 ? b : a, len = this.at.length; for (let k = -34; k < len + 20; k++) { const i = (from + k + n) % n, f = ease(clamp(k < 0 ? (k + 34) / 34 : k > len ? 1 - (k - len) / 20 : 1, 0, 1)); T.line[i] += (-this.side * 3.8 - T.line[i]) * f; } }
  update(dt, race) {
    const { T, play } = this; if (this.mid < 0) return; const at = { x: T.x[this.mid], y: T.y[this.mid], z: T.z[this.mid] };
    if (this.state === 'up') { if (this.mid < T.n && finale(T, race, this.mid) && T.prog(race.order[0].i) < this.mid && !race.order[0].finished) { this.state = 'going'; this.swerve(); play.emit('timber', at, { look: this.D.name }); } return; }
    if (this.f >= 1) return; this.f = Math.min(1, this.f + dt / 0.9); if (this.f < 1) return;
    this.state = 'down'; play.emit('treedown', at, { look: this.D.name }); T.lost = new Int8Array(T.total); for (const [i] of this.at) { T.lost[i] = this.side; if (i < T.n) T.clear[i] = 0; }
  }
  solid(S) { if (this.state !== 'up') for (let k = 0; k < this.at.length; k += 5) S.push({ i: this.at[k][0], lat: this.side * (5.2 + this.keep / 2), w: 4 - this.keep / 2 }); }
}

// The hole is made by changing the track itself, so everybody jumps it the way they jump any other gap. T.cuts remembers
// which pieces are out, because the same track is used again for the next race.
class Slice {
  constructor(T, D, play) {
    this.T = T; this.play = play; this.D = D = { len: 12, left: 1, warn: 100, ramp: 14, up: 1, ...D }; const n = T.n, i = (this.i = spot(T, D)), half = D.len >> 1; this.off = i >= n; if (this.off) return;
    if (!Object.hasOwn(T, 'cuts')) T.cuts = new Map(); T.cuts.get(i)?.reset(); T.cuts.set(i, this);
    this.J = { lip: (i - half + n) % n, land: (i + half) % n, len: half * 2, help: true }; this.x = T.x[i]; this.y = T.y[i]; this.z = T.z[i]; this.at = Array.from({ length: half * 2 - 1 }, (_, k) => (this.J.lip + 1 + k) % n);
    // A ramp up to each side of the hole: [sample, how high at the end of it]
    this.kick = []; for (let k = 0; k < D.ramp; k++) { const f = (1 - k / D.ramp) ** 2 * D.up; this.kick.push([(this.J.lip - k + n) % n, f], [(this.J.land + k) % n, f * 0.7]); } this.y0 = this.kick.map(([q]) => T.y[q]); this.s0 = this.kick.map(([q]) => T.slope[q]); this.pit = [this.x, this.z, half + 3]; this.reset();
  }
  reset() { if (this.off) return; const { T, J } = this; this.state = 'in'; this.f = this.t = 0; for (const i of this.at) if (T.jumpOf[i] === J) { T.gap[i] = 0; T.jumpOf[i] = null; } T.jumpOf[J.lip] = T.jumpOf[J.land] = null; T.jumps = T.jumps.filter((q) => q !== J); for (const G of T.map.ground || []) if (G.round) G.holes = (G.holes || []).filter((q) => q !== this.pit); this.kick.forEach(([q], k) => { T.y[q] = this.y0[k]; T.slope[q] = this.s0[k]; }); }
  open() { const { T, J } = this; this.state = 'out'; for (const i of this.at) { T.gap[i] = 1; T.jumpOf[i] = J; } T.jumpOf[J.lip] = T.jumpOf[J.land] = J; T.jumps.push(J); for (const G of T.map.ground || []) if (G.round) (G.holes ||= []).push(this.pit); this.play.emit('slice', this, { look: this.D.look }); }
  update(dt, race) {
    if (this.off) return; const { T, D } = this, n = T.n;
    if (this.state === 'in') { const L = race.order?.[0], lap = race.laps - D.left; if (!L || L.lap < lap) return; const d = this.i - T.prog(L.i); if (!(L.lap > lap || L.finished || (d > 0 && d < D.warn))) return; this.open(); }
    this.t += dt; if (this.f >= 1) return; this.f = Math.min(1, this.t / 0.5); const g = ease(this.f); this.kick.forEach(([q, up], k) => { T.y[q] = this.y0[k] + up * g; });
    this.kick.forEach(([q]) => { const a = (q - 1 + n) % n, b = (q + 1) % n; T.slope[q] = T.gap[b] ? (T.y[q] - T.y[a]) / T.step : T.gap[a] ? (T.y[b] - T.y[q]) / T.step : (T.y[b] - T.y[a]) / (2 * T.step); });
  }
}

class Flood {
  constructor(T, D, play) { this.T = T; this.D = D; this.play = play; this.reset(); const inside = (c) => c.x > D.box[0] && c.z > D.box[1] && c.x < D.box[2] && c.z < D.box[3]; T.skin = (c, i) => (i < T.n && (T.wild[i] || T.apron[i] >= 0 || T.y[i] < T.sea.y - 1) && c.y < T.sea.y && inside(c) && T.sea.y > D.floor + 0.1 ? D.surf[this.lap] : null); }
  reset() { this.lap = 0; this.y = this.D.levels[0]; this.T.sea.y = this.y; }
  update(dt, race) {
    const { D } = this, L = race.order?.[0], lap = clamp(L && !race.solo ? Math.max(0, L.lap) : 0, 0, D.levels.length - 1), k = race.laps > D.levels.length ? lap : clamp(lap + D.levels.length - race.laps, 0, D.levels.length - 1); // fewer laps: still ends with the last one
    if (k !== this.lap) { this.lap = k; if (L) this.play.emit('tide', { x: L.x, y: this.y, z: L.z }, { lap: k }); } this.y += clamp(D.levels[k] - this.y, -dt * 1.3, dt * 1.3); this.T.sea.y = this.y;
  }
}

class Last {
  constructor(T, D, play) { this.T = T; this.D = D; this.play = play; this.i = D.u === undefined ? -1 : spot(T, D); if (D.skin) T.skin = (c, i) => (this.on && D.skin[T.surf[i]]) || null; this.reset(); }
  reset() { this.on = false; this.f = 0; }
  update(dt, race) { const now = finale(this.T, race, this.i); if (now && !this.on) { this.on = true; this.play.emit('lastlap', race.order[0], { look: this.D.name }); } this.f = clamp(this.f + (this.on ? dt : -dt) / (this.D.secs || 1.5), 0, 1); }
}

// What can be in a present. n: how many, r: size, kick: throws cars back, keep: how long it lies about
export const INSIDE = { balls: { n: 5, r: 1.7, keep: 8 }, jack: { n: 1, r: 2.7, keep: 8, kick: 15 }, robots: { n: 3, r: 1.7, keep: 9 }, sweets: { n: 9, r: 1.5, keep: 9 } };
const SORTS = Object.keys(INSIDE), WIDE = 11.6;
class Gift {
  constructor(T, D, play) { this.T = T; this.play = play; this.D = { l: 4.2, lap: 0, room: 90, ...D }; this.i = spot(T, D); this.off = this.i >= T.n; this.x = T.x[this.i]; this.y = T.y[this.i]; this.z = T.z[this.i]; this.h = Math.atan2(T.tz[this.i], T.tx[this.i]); this.first = Math.floor(Math.random() * SORTS.length); this.reset(); }
  reset() { this.luck = dice(this.i); if (seeded()) this.first = Math.floor(this.luck() * SORTS.length); this.items = []; this.done = -1; this.gone = 9; this.count = 0; this.state = 'off'; this.f = 1; if (!this.off && this.D.lap === 0) this.wrap(); }
  // Never the same thing twice running, and it starts somewhere new every race
  wrap() { this.first = (this.first + 1 + Math.floor(this.luck() * (SORTS.length - 1))) % SORTS.length; this.inside = this.D.what || SORTS[this.first]; this.state = 'up'; this.next = Math.max(this.D.lap, this.done + 1); }
  update(dt, race) {
    if (this.off) return; if (race.solo && !this.D.what) { this.state = 'off'; return; } /* no surprises in a time trial */ const { T, D } = this, L = race.order?.[0]; this.gone += dt; this.f = Math.min(1, this.f + dt * 2.2);
    if (this.state === 'up') { for (const c of race.cars) { const dx = c.x - this.x, dz = c.z - this.z; if (Math.abs(dx) > 20 || Math.abs(dz) > 20 || Math.abs(c.y - this.y) > 5 || c.out || this.f < 0.6) continue; const a = dx * T.tx[this.i] + dz * T.tz[this.i], s = a < 0 ? 1 : -1; if (Math.abs(a) < D.l + reach(body(c), T.tx[this.i] * s, T.tz[this.i] * s) && Math.abs(dx * T.nx[this.i] + dz * T.nz[this.i]) < WIDE) { this.burst(c, race); break; } } }
    // Wrapped again for the next lap, once the leader is half a lap away and nobody is about
    else if (L && !L.finished) { const next = Math.max(D.lap, this.done + 1), to = next * T.n + this.i - (L.lap * T.n + T.prog(L.i)); if (next < race.laps && to < T.n * 0.55 && to > 45 && !race.cars.some((c) => Math.abs(c.x - this.x) < 80 && Math.abs(c.z - this.z) < 80)) { this.wrap(); this.f = 0; this.items = []; } }
    for (const q of this.items) this.move(q, dt, race);
  }
  burst(c, race) {
    const { T, D, play } = this; this.state = 'open'; this.done = this.next; this.gone = 0; this.count++; c.vx *= 0.98; c.vz *= 0.98; c.smashed++;
    play.emit('smash', this, { kind: 'gift', h: this.h, i: this.i, vx: c.vx, vz: c.vz, car: c.id }); play.emit('unwrap', this, { look: this.inside, car: c.id });
    const K = INSIDE[this.inside]; if (!K) return; const lanes = [-5.4, 0.4, 5, -2.6, 2.8, -7, 7, -0.6, 4.2], turn = Math.floor(this.luck() * 9), far = D.room - 38;
    for (let k = 0; k < K.n; k++) this.items.push({ kind: this.inside, k, r: K.r, t: -k * 0.03, s: 38 + (K.n > 1 ? (k / (K.n - 1)) * (far - 14) : far * 0.5) + this.luck() * 5, lat: this.inside === 'jack' ? [-4, 4][turn % 2] : lanes[(k + turn) % (this.inside === 'sweets' ? 9 : 5)], v: this.inside === 'balls' ? 13 : this.inside === 'robots' ? 2.4 : 0, side: 0, hit: 0, size: 1, on: true, spin: Math.random() * 6, x: this.x, y: this.y + 3, z: this.z, vx: 0, vz: 0, i: this.i });
  }
  move(q, dt, race) {
    if (!q.on) return; const { T, D, play } = this, K = INSIDE[q.kind], FLY = 0.7 + q.s * 0.004; q.t += dt; q.hit = Math.max(0, q.hit - dt * 2.4); if (q.t < 0) return;
    if (q.t > FLY) { q.s = Math.min(D.room, q.s + q.v * dt); q.lat += q.side * dt; q.side *= Math.exp(-2 * dt); if (q.kind === 'balls') q.v *= Math.exp(-0.7 * dt); if (q.kind === 'robots') q.lat += Math.sin(q.t * 1.7 + q.k * 2) * 1.6 * dt; const e = 9.4 - q.r - 3.1; if (Math.abs(q.lat) > e && K.n < 9) { q.lat = Math.sign(q.lat) * e; q.side *= -0.5; } }
    const f = Math.min(1, q.t / FLY), s = f < 1 ? q.s * f : q.s, k = Math.floor(s / T.step), i = T.next(this.i, k), r = s - k * T.step, lat = q.lat * f, ox = q.x, oz = q.z; q.i = i; q.flat = lat; q.x = T.x[i] + T.nx[i] * lat + T.tx[i] * r; q.z = T.z[i] + T.nz[i] * lat + T.tz[i] * r; q.h = Math.atan2(T.tz[i], T.tx[i]);
    q.y = T.y[i] + 44 * f * (1 - f) + (1 - f) * 3; if (f >= 1 && !q.down) { q.down = true; play.emit('landed', q, { look: q.kind }); } if (q.kind === 'balls' && f >= 1) q.y += Math.abs(Math.sin((q.t - FLY) * 4.4)) * 3.4 * Math.exp(-(q.t - FLY) * 0.4); q.vx = dt > 0 && f >= 1 ? (q.x - ox) / dt : 0; q.vz = dt > 0 && f >= 1 ? (q.z - oz) / dt : 0; q.spin += (q.v * dt) / q.r;
    const left = FLY + K.keep - q.t; q.size = Math.max(0, Math.min(1, left * 2.5)); if (left <= 0) { q.on = false; return; } if (f < 0.92 || q.size < 0.6) return;
    for (const c of race.cars) {
      if (q.kind === 'sweets') { if (c.air || c.out || Math.abs(c.x - q.x) > 2.6 || Math.abs(c.z - q.z) > 2.6) continue; q.on = false; c.boost = Math.max(c.boost, 0.3); play.emit('sweet', q, { car: c.id, n: q.k }); return; }
      const rel = meet(q, c, play, { soft: true, tall: q.r + 1.6, look: q.kind, push: q.kind === 'balls' ? 0.25 : K.kick ? 0.4 : 0.8 }); if (!rel) continue; q.hit = 1;
      if (q.kind === 'balls') { q.v = Math.min(44, Math.max(q.v, rel * 1.1)); q.side = Math.sign(q.lat - c.lat || 1) * Math.min(14, 4 + rel * 0.25); }
      if (K.kick) { const dx = c.x - q.x, dz = c.z - q.z, d = Math.hypot(dx, dz) || 1, v = (c.vx * dx + c.vz * dz) / d; if (v < K.kick) { c.vx += (dx / d) * (K.kick - v); c.vz += (dz / d) * (K.kick - v); } play.emit('boing', q, { car: c.id, v: 26, kind: 'jack' }); }
    }
  }
  solid(S) { for (const q of this.items) if (q.on && q.t > 0.35 && q.size > 0.6 && q.kind !== 'sweets') { const k = q.t > 1.1 ? q.i : this.T.next(this.i, Math.round(q.s / this.T.step)); S.push({ i: k, lat: q.lat, w: q.r * 0.75 }); } }
}

class Pit {
  constructor(T, D, play) {
    this.T = T; this.play = play; this.D = D; this.r = D.r; const i = (this.i = spot(T, D)); this.lat = D.lat; this.x = T.x[i] + T.nx[i] * D.lat; this.y = T.y[i]; this.z = T.z[i] + T.nz[i] * D.lat;
    if (!Object.hasOwn(T, 'pits')) T.pits = []; for (let k = -10; k <= 10; k++) T.pits[T.next(i, k)] = this; // which samples are near enough to matter
    for (const G of T.map.ground || []) if (G.box && Math.abs(G.y - this.y) < 2 && !G.holes?.some((H) => Math.hypot(H[0] - this.x, H[1] - this.z) < 1)) (G.holes ||= []).push([this.x, this.z, D.r + 1]); // so nothing catches you just underneath
    this.reset();
  }
  reset() { this.got = new Set(); this.gone = 9; }
  update(dt, race) { this.gone += dt; for (const c of race.cars) { if (c.sunk !== this) { this.got.delete(c.id); continue; } const k = Math.exp(-9 * dt), q = 1 - Math.exp(-7 * dt); c.vx *= k; c.vz *= k; c.x += (this.x - c.x) * q; c.z += (this.z - c.z) * q; if (!this.got.has(c.id)) { this.got.add(c.id); this.gone = 0; this.play.emit('sink', this, { car: c.id }); } } }
  solid(S) { S.push({ i: this.i, lat: this.lat, w: this.r - 0.5 }); }
}

// The leaning ground. T.tilt is how it leans now, for cars and for the picture: x to the right and z towards the camera, 1 is all the way
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
class Tilt {
  constructor(T, D, play) {
    this.T = T; this.play = play; this.D = D; this.tilt = T.tilt = { x: 0, z: 0, ax: 0, az: 0, floor: D.floor ?? -1e9 }; this.marbles = []; this.turn = 0;
    for (const R of D.rolling || []) { const home = spot(T, R); if (home >= T.n) continue; for (let k = 0; k < (R.n || 1); k++) this.marbles.push({ R, r: R.r, home, last: !!R.last, k, id: this.marbles.length }); }
    for (const L of D.loose || []) for (let k = 0; k < L.n; k++) this.marbles.push({ L, r: L.r, home: -1, last: false, k, id: this.marbles.length });
    this.reset();
  }
  // Mostly from side to side, and never the same way twice running
  choose() { const { luck } = this; let k; do k = luck() < 0.72 ? (luck() * 2) | 0 : 2 + ((luck() * 2) | 0); while (k === this.way); return k; }
  reset() { this.luck = dice(7); this.t = this.D.period - this.D.lean - (this.D.rolling ? 0.8 : 5); this.turn = 0; this.way = -1; this.next = this.choose(); this.lead = 0; this.f = 0; this.spilt = false; Object.assign(this.tilt, { x: 0, z: 0, ax: 0, az: 0 }); for (const q of this.marbles) this.home(q); }
  home(q) {
    const { T } = this; Object.assign(q, { vx: 0, vz: 0, i: Math.max(0, q.home), hit: 0, on: !q.last, drop: 0, inside: !q.last, look: 'marble' });
    if (q.L) { const [x0, z0, x1, z1] = q.L.box, f = ((q.k + 0.5) / q.L.n), a = q.k * 2.4; q.x = (x0 + x1) / 2 + Math.cos(a) * Math.sqrt(f) * (x1 - x0) * 0.42; q.z = (z0 + z1) / 2 + Math.sin(a) * Math.sqrt(f) * (z1 - z0) * 0.42; if (this.clear(q)) this.clear(q); q.y = T.lay(q.x, q.z); if (q.y < -900) q.y = q.L.board ? -0.4 : -15; return; }
    const i = T.next(q.home, ((q.k % 3) - 1) * 5), lat = ((q.k * 5.1) % 11) - 5; q.i = i; q.lat = lat; q.x = T.x[i] + T.nx[i] * lat; q.z = T.z[i] + T.nz[i] * lat; q.y = T.y[i];
  }
  // Keeps a loose marble out of solid things and off the edge of holes
  clear(q) { let hit = false; for (const S of this.T.solids) { if (!S.r) continue; const dx = q.x - S.x, dz = q.z - S.z, d = Math.hypot(dx, dz) || 1, m = S.r + q.r; if (d < m) { q.x = S.x + (dx / d) * m; q.z = S.z + (dz / d) * m; const v = (q.vx * dx + q.vz * dz) / d; if (v < 0) { q.vx -= (dx / d) * v * 1.7; q.vz -= (dz / d) * v * 1.7; } hit = true; } } if (q.L?.board) for (const G of this.T.map.ground) for (const H of G.holes || []) { const dx = q.x - H[0], dz = q.z - H[1], d = Math.hypot(dx, dz) || 1, m = H[2] + 0.6; if (d < m) { q.x = H[0] + (dx / d) * m; q.z = H[1] + (dz / d) * m; const v = (q.vx * dx + q.vz * dz) / d; if (v < 0) { q.vx -= (dx / d) * v * 1.6; q.vz -= (dz / d) * v * 1.6; } } } return hit; }
  update(dt, race) {
    const { T, D, play, tilt } = this, go = !(race.count > 0.6); if (go) this.t += dt; const rest = D.period - D.lean;
    if (this.t >= D.period) { this.t -= D.period; this.way = -1; } if (this.way < 0 && this.t >= rest && this.t < D.period) { this.way = race.solo ? [0, 1, 2, 1, 0, 3][this.turn++ % 6] : this.next; this.next = this.choose(); play.emit('lean', { x: race.player.x, y: race.player.y, z: race.player.z }, { way: this.way }); }
    const on = this.way >= 0, s = this.t - rest, W = WAYS[Math.max(0, this.way)], ramp = (a, b) => (on ? ease(clamp((s - a) / 0.8, 0, 1)) * ease(clamp((D.lean + b - s) / 0.7, 0, 1)) : 0);
    // Marbles go first, then what you see, then the cars
    const early = ramp(0, 0), seen = ramp(0.25, 0), late = ramp(0.75, 0); tilt.x = W[0] * seen; tilt.z = W[1] * seen; tilt.ax = W[0] * late * D.push; tilt.az = W[1] * late * D.push; const mx = W[0] * early * 26, mz = W[1] * early * 26;
    if (late > 0) for (const c of race.cars) { if (c.air || c.out || c.y < D.floor) continue; const s = c.lat * (tilt.ax * T.nx[c.i] + tilt.az * T.nz[c.i]) > 0, k = s && !T.wild[c.i] ? clamp((room(T, c.i, c, Math.sign(c.lat) || 1) - Math.abs(c.lat)) / 3, 0.15, 1) : 1; c.vx += tilt.ax * k * dt; c.vz += tilt.az * k * dt; } // gentler once you are against the low side
    if (!this.spilt && this.marbles.some((q) => q.last)) { const L = this.marbles.find((q) => q.last); if (finale(T, race, L.home) && race.order[0] && T.prog(race.order[0].i) < L.home + 30) { this.spilt = true; play.emit('loose', { x: T.x[L.home], y: T.y[L.home], z: T.z[L.home] }, { look: 'marbles' }); } }
    for (const q of this.marbles) {
      if (q.last && !q.on) { if (!this.spilt) continue; q.on = true; q.drop = 1 + q.k * 0.16; const e = (T.limit[q.home] + 7) * (q.k % 2 ? 1 : 1); q.x = T.x[q.home] + T.nx[q.home] * e; q.z = T.z[q.home] + T.nz[q.home] * e; q.i = q.home; q.vx = -T.nx[q.home] * (18 + q.k * 3) + T.tx[q.home] * (q.k - 2) * 6; q.vz = -T.nz[q.home] * (18 + q.k * 3) + T.tz[q.home] * (q.k - 2) * 6; }
      this.roll(q, dt, race, !q.L || q.L.board ? mx : 0, !q.L || q.L.board ? mz : 0);
    }
  }
  roll(q, dt, race, ax, az) {
    const { T, play } = this; q.hit = Math.max(0, q.hit - dt * 2.4); q.drop = Math.max(0, q.drop - dt); const drag = Math.exp(-(q.L && !q.L.board ? 1.1 : 0.6) * dt);
    q.vx = (q.vx + ax * dt) * drag; q.vz = (q.vz + az * dt) * drag; const v = Math.hypot(q.vx, q.vz); if (v > 46) { q.vx *= 46 / v; q.vz *= 46 / v; } if (v < 0.4 && !ax && !az) q.vx = q.vz = 0; q.x += q.vx * dt; q.z += q.vz * dt;
    if (q.L) { const [x0, z0, x1, z1] = q.L.box; if (q.x < x0 + q.r) { q.x = x0 + q.r; q.vx = Math.abs(q.vx) * 0.6; } if (q.x > x1 - q.r) { q.x = x1 - q.r; q.vx = -Math.abs(q.vx) * 0.6; } if (q.z < z0 + q.r) { q.z = z0 + q.r; q.vz = Math.abs(q.vz) * 0.6; } if (q.z > z1 - q.r) { q.z = z1 - q.r; q.vz = -Math.abs(q.vz) * 0.6; } if (v > 0.5) this.clear(q); }
    else {
      let i = q.i; for (let k = 0; k < 6; k++) { const a = (q.x - T.x[i]) * T.tx[i] + (q.z - T.z[i]) * T.tz[i]; if (a > T.step * 0.6) i = T.next(i, 1); else if (a < -T.step * 0.6) i = T.next(i, -1); else break; }
      const e = T.limit[i] + 0.9 - q.r; let lat = (q.x - T.x[i]) * T.nx[i] + (q.z - T.z[i]) * T.nz[i];
      if (T.wild[q.i] && !T.wild[i] && Math.abs(lat) > e) { i = q.i; q.x -= q.vx * dt; q.z -= q.vz * dt; const a = (q.vx * T.tx[i] + q.vz * T.tz[i]) * 1.4; q.vx -= T.tx[i] * a; q.vz -= T.tz[i] * a; lat = (q.x - T.x[i]) * T.nx[i] + (q.z - T.z[i]) * T.nz[i]; } // the walls start again here, so it bounces off the end of them
      q.i = i; q.y = T.y[i]; q.lat = lat;
      if (Math.abs(lat) < e) q.inside = true; if (T.wild[i] && Math.abs(lat) > 6) { const s = Math.sign(lat), k = (24 + (Math.abs(lat) - 6) * 9) * dt; q.vx -= T.nx[i] * s * k; q.vz -= T.nz[i] * s * k; } // out in the open they drift back towards the way through
      if (Math.abs(lat) > e && (q.inside || !q.drop)) { const s = Math.sign(lat), over = Math.min(Math.abs(lat) - e, 50 * dt); q.x -= T.nx[i] * s * over; q.z -= T.nz[i] * s * over; const n = (q.vx * T.nx[i] + q.vz * T.nz[i]) * s; if (n > 0) { q.vx -= T.nx[i] * s * n * 1.5; q.vz -= T.nz[i] * s * n * 1.5; if (n > 7) play.emit('clack', q, { v: n }); } }
      const far = ((i - q.home + T.n * 1.5) % T.n) - T.n / 2, over = Math.abs(far) - q.R.back; if (over > 0) { const s = Math.sign(far), out = (q.vx * T.tx[i] + q.vz * T.tz[i]) * s; if (over > 40 && out > 0) { q.vx -= T.tx[i] * s * out * 1.3; q.vz -= T.tz[i] * s * out * 1.3; } q.vx -= T.tx[i] * s * (14 + over * 3) * dt; q.vz -= T.tz[i] * s * (14 + over * 3) * dt; }
      const P = T.pits?.[i]; if (P) { const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz) || 1, m = P.r + 0.8; if (d < m) { q.x = P.x + (dx / d) * m; q.z = P.z + (dz / d) * m; const n = (q.vx * dx + q.vz * dz) / d; if (n < 0) { q.vx -= (dx / d) * n * 1.6; q.vz -= (dz / d) * n * 1.6; } } }
    }
    for (const o of this.marbles) { if (o.id <= q.id || !o.on || o.L !== q.L || q.drop > 0.5 || o.drop > 0.5) continue; const dx = o.x - q.x, dz = o.z - q.z, m = o.r + q.r; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz) || 0.01; if (d >= m) continue; const ux = dx / d, uz = dz / d, p = (m - d) / 2; q.x -= ux * p; q.z -= uz * p; o.x += ux * p; o.z += uz * p; const n = (q.vx - o.vx) * ux + (q.vz - o.vz) * uz; if (n > 0) { q.vx -= ux * n * 0.95; q.vz -= uz * n * 0.95; o.vx += ux * n * 0.95; o.vz += uz * n * 0.95; if (n > 6) play.emit('clack', q, { v: n }); } }
    if (q.drop > 0.6) return;
    for (const c of race.cars) { if (c.sunk) continue; const rel = meet(q, c, play, { soft: true, tall: q.r + 1.4, look: 'marble', push: 0.3 }); if (!rel) continue; q.hit = 1; const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1; q.vx += (dx / d) * rel * 1.25; q.vz += (dz / d) * rel * 1.25; }
  }
  solid(S) { for (const q of this.marbles) if (q.on && !q.L) S.push({ i: q.i, lat: q.lat || 0, w: q.r * 0.6 }); }
}

class Ray {
  constructor(T, D, play) { this.T = T; this.play = play; this.D = D; this.to = D.to; this.r = D.r || 4; this.i = spot(T, D); this.reset(); }
  reset() { this.t = this.D.phase || 0; this.lit = 0; this.where(); }
  where() { const { T, D, i } = this; this.lat = (D.lat || 0) + (D.reach ? Math.sin((this.t / D.period) * TAU) * D.reach : 0); this.x = T.x[i] + T.nx[i] * this.lat; this.z = T.z[i] + T.nz[i] * this.lat; this.y = T.wild[i] ? T.lay(this.x, this.z) : T.y[i]; if (this.y < -900) this.y = T.y[i]; }
  update(dt, race) {
    const { T, D, i } = this; this.t += dt; this.lit = Math.max(0, this.lit - dt * 1.6); if (D.reach) this.where();
    for (const c of race.cars) {
      const dx = c.x - this.x, dz = c.z - this.z; if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || Math.abs(c.y - this.y) > 4 || c.out) continue;
      if (D.full ? Math.abs(dx * T.tx[i] + dz * T.tz[i]) > 2 : Math.hypot(dx, dz) > this.r) continue;
      if (resize(c, this.to)) { this.lit = 1; this.play.emit('size', c, { car: c.id, to: this.to }); }
    }
  }
}

// Something that spreads over the road on the last lap
class Ooze {
  constructor(T, D, play) {
    this.T = T; this.play = play; this.D = D; this.i = spot(T, D); this.patches = D.at.map((P) => { const i = spot(T, P); return { ...P, i, x: T.x[i] + T.nx[i] * P.lat, y: T.y[i], z: T.z[i] + T.nz[i] * P.lat, on: i < T.n }; }).filter((P) => P.on);
    T.skin = (c, i) => (this.f > 0 && !T.wild[i] && this.patches.some((P) => { const dx = c.x - P.x, dz = c.z - P.z; if (Math.abs(c.y - P.y) > 3) return false; const a = dx * T.tx[P.i] + dz * T.tz[P.i], b = dx * T.nx[P.i] + dz * T.nz[P.i]; return (a / P.rx) ** 2 + (b / P.rz) ** 2 < this.f * this.f; }) ? D.surf : null); this.reset();
  }
  reset() { this.on = false; this.f = 0; }
  update(dt, race) { if (!this.on && finale(this.T, race, this.i)) { this.on = true; this.play.emit('lastlap', this.patches[0] || race.order[0], { look: this.D.name }); } this.f = clamp(this.f + (this.on ? dt : 0) / (this.D.secs || 2.5), 0, 1); }
}

const KINDS = { ray: Ray, ooze: Ooze, pit: Pit, tilt: Tilt, gift: Gift, press: Press, mover: Mover, belt: Belt, pull: Pull, ripple: Ripple, disc: Disc, keys: Keys, drum: Drum, shove: Shove, lost: Lost, slice: Slice, flood: Flood, last: Last };
export class Hazards {
  constructor(T, list, play) { this.T = T; this.play = play; this.list = list.map((D) => Object.assign(new KINDS[D.kind](T, D, play), { kind: D.kind, look: D.look || D.name })); this.clock = 0; }
  of(look) { return this.list.filter((H) => H.look === look); }
  reset() { this.clock = 0; for (const H of this.list) H.reset(); for (const S of this.T.solids) { if (S.kick) S.lit = 0; if (S.crush) S.flatT = 0; } }
  update(dt, race) {
    if (!(race.count > 0.6)) this.clock += dt; const { play } = this;
    for (const c of race.cars) {
      c.machT = Math.max(0, c.machT - dt); c.drumT = Math.max(0, c.drumT - dt); c.shoveT = Math.max(0, c.shoveT - dt); c.riding = 0;
      if (c.bumped) { const S = c.bumped; c.bumped = null; S.lit = 1; play.emit('bumper', S, { car: c.id, look: S.kind }); }
    }
    for (const S of this.T.solids) if (S.flatT > 0) S.flatT = Math.max(0, S.flatT - dt);
    for (const H of this.list) H.update(dt, race, this.clock);
  }
  solid(S) { for (const H of this.list) H.solid?.(S); }
}
