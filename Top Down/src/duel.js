// A race shared by two browsers. Pure logic: link.js carries the messages, friend.js agrees when to start.
// Everybody drives their own car on their own screen, so it answers at once, and says where it is 25 times a second.
// The host drives the computer's cars too. The rest are `far` cars: shown where they must have got to by now, never
// steered here, and nothing that happens to them on this screen counts. What happens to a car is up to whoever drives it.
// You are car 0 on your own screen and your friend is car 1, so on the friend's side those two swap round.
import { PACE, SURF, DOTS, OWNER } from './sim.js';
import { BIKES_ONLY } from './shape.js';
import { locate } from './track.js';
import { ORDER, GEAR } from './gear.js';
import { rolled, firmFor } from './crash.js';
import { TRICKS } from './tricks.js';

const EVERY = 0.04, LOOSE = 0.4; // seconds between reports of the cars, and of the balls and marbles
const AHEAD = 0.35, GONE = 1.5; // how far ahead a car is guessed, and how long without news before the computer's cars are driven here instead
const JUMP = 9; // further out than this it was put back on the road, so no sliding
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// What is said about each car. MOVE is worked out from there, EASE glides, DOWN are seconds counting down, KEEP is as it is.
const MOVE = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'h', 'yaw', 'twist'], EASE = ['steer', 'drift', 'pitch', 'tilt', 'tip', 'size'], DOWN = ['boost', 'shield', 'guard', 'daze', 'flat', 'sizeT', 'invuln', 'spin', 'flipT'];
const KEEP = ['out', 'airT', 'spinT', 'turns', 'flipL', 'flipDir', 'flipN', 'spill', 'run', 'grown', 'lapTime', 'lastLap', 'bestLap', 'finished', 'done', 'lap', 'i', 'trick', 'trickT', 'trickL', 'loop', 'loopV'], ALL = [...MOVE, ...EASE, ...DOWN, ...KEEP], W = ALL.length + 3; // and which car, some flags, and what it holds and drives on
const FLAGS = ['air', 'fell', 'over', 'lost'], GROUND = Object.keys(SURF);
// Things that happen to a car and are passed on by whoever drives it
const TOLD = new Set(['pickup', 'spin', 'shield', 'pop-shield', 'flip', 'breach', 'rocket', 'oil', 'shock', 'zoom']), WRECK = { flip: 'flipped', breach: 'broke' };
// The most each of them can honestly be, either way. Anything beyond is nonsense, and would do harm
const MOST = Object.fromEntries(ALL.map((k) => [k, { x: 5000, y: 5000, z: 5000, vx: 500, vy: 500, vz: 500 }[k] || (EASE.includes(k) || k === 'h' || k === 'yaw' || k === 'twist' ? 100 : 1e6)]));
const HEAD = 4; // numbers at the front of a report: what it is, when, how many, and which race it is about
const num = (v, a, b, or = null) => (Number.isFinite(v) && v >= a && v <= b ? v : or), whole = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null);

export class Duel {
  // send(message) always arrives, fast(numbers) may not
  constructor(race, { send, fast }) { this.race = race; this.send = send; this.fast = fast; }

  // G: { bots, cars: [the host's, the friend's], first: which of them starts ahead, laps, seed, ... }, see friend.js
  begin(G, host) { this.G = G; this.host = host; this.alone = false; this.size = 2 + G.bots; }
  // Which race the news is about. The last one may still have some on its way when the next begins, and it would pass for something from the future
  get stamp() { return (this.G?.seed || 0) % 65521; }
  // Messages number the cars the host's way: 0 is the host, 1 the friend. So only the friend has to swap them, both sending and reading.
  out(id) { return this.host || id > 1 || id < 0 ? id : 1 - id; }
  car(v) { return Number.isInteger(v) && v >= 0 ? this.race.cars[this.out(v)] : undefined; }
  mine(id) { return id === 0 || this.alone || (this.host && id > 1); }
  // The two of you share a row, with the computer's cars in front and behind
  get grid() { const a = this.out(this.G.first), us = [a, 1 - a]; return this.G.bots ? [2, 3, ...us, 4, 5] : us; }
  dress() {
    const { cars } = this.race, us = this.host ? this.G.cars : [this.G.cars[1], this.G.cars[0]], free = (BIKES_ONLY ? [14, 15, 16, 17, 18, 19, 12, 13, 20, 21] : [2, 3, 4, 5, 6, 7, 8, 1, 0, 9, 10, 11]).filter((s) => !us.includes(s) && !(BIKES_ONLY && us.some((u) => OWNER[u] === OWNER[s]))); // what the computer's drivers bring: motorbikes while the cars are put away
    us[0] = this.race.pick; cars.forEach((c, k) => { c.style = k < 2 ? us[k] : free[k - 2]; c.color = DOTS[c.style]; }); if (us[0] === us[1]) cars[1].color = 0xefb23a; // the same car: gold on the map
    Object.assign(cars[1], { name: 'Your friend', called: 'your friend' });
  }
  reset() { this.last = false; this.told = {}; this.at = {}; this.lastHit = {}; this.rolls = {}; this.t = this.looseT = -1; this.clock = 0; this.race.play.ids = this.host ? 0 : 1; for (const c of this.race.cars) c.far = !this.mine(c.id); }
  // The friend has gone for good: the computer takes over their car, and any it was driving for you
  left() { this.alone = true; for (const c of this.race.cars) if (c.far) this.take(c); }
  take(c) { c.far = false; c.route = null; c.fire = null; c.stuck = c.held = c.out = 0; }
  // The last lap, when some hazards change, starts a moment after the leader crosses the line, so the news has reached both of you by then
  ending() { const { race } = this; return (this.last ||= race.cars.some((c) => !c.finished && c.lap >= race.laps - 1 && c.lapTime >= 0.4)); }
  // How far round the computer's cars think the player is: between the two of you, so they stay with you both
  pace() { const [a, b] = this.race.cars; return (this.race.progress(a) + this.race.progress(b)) / 2; }

  /* ---------- Where the far cars are ---------- */
  drive(c, dt) {
    const { race } = this, { T } = race, p = this.told[c.id]; c.zoomT = Math.max(0, (c.zoomT || 0) - dt); for (const k of ['firm', 'knock', 'spare', 'spared']) c[k] = Math.max(0, (c[k] || 0) - dt); // from hits on this screen: nothing else counts them down
    if (!p) { if (race.time > AHEAD * 2) c.invuln = Math.max(c.invuln, 0.5); return; } let q = this.at[c.id]; // not a word yet: still on the grid, and you can drive through it
    // Whether it has just rolled is for its owner to say. A hit seen only here must not make its next landing look like the end of a roll
    if (p.flipT > race.time - p.t) { this.rolls[c.id] = race.time; c.firm = Math.max(c.firm, p.flipT - (race.time - p.t) + firmFor(c)); } else if (c.firm > 6.2 && !(race.time - this.rolls[c.id] < 0.8)) c.firm = 6.2;
    const late = race.time - p.t, age = clamp(late, 0, AHEAD) * PACE, lost = late > AHEAD * 2, w = clamp(p.yaw + p.twist, -4, 4), out = p.out > 0;
    const turn = p.air || lost ? 0 : w * age, cs = Math.cos(turn / 2), sn = Math.sin(turn / 2), belt = c.riding || 0, bx = T.tx[c.i] * belt, bz = T.tz[c.i] * belt, x = p.x + (p.vx * cs - p.vz * sn + bx) * age, z = p.z + (p.vz * cs + p.vx * sn + bz) * age, y = p.y + p.vy * age - (p.air || out ? 12 * age * age : 0), h = p.h + w * age, vx = lost ? 0 : p.vx * Math.cos(turn) - p.vz * Math.sin(turn), vz = lost ? 0 : p.vz * Math.cos(turn) + p.vx * Math.sin(turn);
    if (!q || Math.hypot(x - q.x, z - q.z) > JUMP || Math.abs(y - q.y) > JUMP) { q = this.at[c.id] = { x, y, z, h, i: p.i }; for (const k of EASE) q[k] = p[k]; }
    else { // carries on the way it was going, and drifts over to where it ought to be
      const k = 1 - Math.exp(-9 * dt), e = 1 - Math.exp(-16 * dt); q.x += (vx + bx) * dt; q.z += (vz + bz) * dt; q.x += (x - q.x) * k; q.z += (z - q.z) * k; q.y += (y - q.y) * (1 - Math.exp(-22 * dt)); q.h = wrap(q.h + wrap(h - q.h) * e); for (const f of EASE) q[f] += (p[f] - q[f]) * e;
    }
    q.vx = vx; q.vz = vz; q.vy = p.vy; q.age = age; q.late = late; q.p = p; q.i = p.air && p.out ? p.i : locate(T, q.x, q.z, p.i); this.write(c);
  }
  write(c) {
    const { T } = this.race, q = this.at[c.id], p = q?.p; if (!p) return; const flew = q.up;
    c.x = q.x; c.y = q.y; c.z = q.z; c.h = q.h; c.vx = q.vx; c.vy = q.vy; c.vz = q.vz; c.yaw = p.yaw; c.twist = p.twist; for (const k of EASE) c[k] = q[k]; for (const k of DOWN) c[k] = Math.max(0, p[k] - q.age); for (const k of KEEP) c[k] = p[k]; for (const k of FLAGS) c[k] = p[k];
    c.i = q.i; c.lat = (c.x - T.x[c.i]) * T.nx[c.i] + (c.z - T.z[c.i]) * T.nz[c.i]; c.lapTime += q.late > 0 ? q.late : 0; c.surf = p.surf; c.item = p.item; if (c.trick) { if (TRICKS[c.trick]) c.trickT = clamp(c.trickT + q.age, 0, TRICKS[c.trick].time); else c.trick = 0; } if (c.loopV) c.loop = clamp(c.loop + c.loopV * q.age, -60, 60); c.sunk = null; c.fire = null; if (!(c.boost > 0) && !(c.zoomT > 0)) c.zoom = 0;
    const a = Math.cos(c.h), b = Math.sin(c.h); c.speed = c.vx * a + c.vz * b; c.slip = c.air ? 0 : c.vz * a - c.vx * b; c.whirl = c.spin > 0 ? (c.spin / c.spinT) * c.turns * TAU : 0; c.roll = rolled(c); if (q.late > AHEAD * 2) c.invuln = Math.max(c.invuln, 0.5); // no news: you can drive through it
    q.up = c.air; if (flew && !c.air) c.landed = Math.max(c.landed, -c.vy); if (!c.air && !c.out && c.i < T.n && T.clear[c.i]) c.safe = c.i;
  }
  // After everything on this screen has had its go at them, they go back to where they really are
  settle() { for (const c of this.race.cars) if (c.far) this.write(c); }

  /* ---------- News, both ways ---------- */
  // Once a frame. secs: real time gone by
  tick(secs) {
    this.clock += secs; const { race } = this; if (this.alone) return;
    for (const c of race.cars) if (c.id > 1 && !this.host && !c.far !== this.stale(c)) { if (c.far) this.take(c); else c.far = true; } // the host has gone quiet, or is back
    if (this.clock - this.t >= EVERY) { this.t = this.clock; this.fast(this.report()); }
    if (this.host && this.clock - this.looseT >= LOOSE) { this.looseT = this.clock; const L = this.loose(); if (L.length) this.fast(this.roll(L)); }
  }
  stale(c) { return this.race.time - (this.told[c.id]?.t || 0) > GONE; } // a host whose page is hidden when the race starts never says a word
  report() {
    const own = this.race.cars.filter((c) => !c.far && this.mine(c.id)), out = new Float32Array(HEAD + own.length * W); out.set([1, this.race.time, own.length, this.stamp]); let n = HEAD;
    for (const c of own) { out[n++] = this.out(c.id); for (const k of ALL) out[n++] = c[k]; let f = 0; FLAGS.forEach((k, i) => { if (c[k]) f |= 1 << i; }); if (c.sunk) f |= 2; out[n++] = f; out[n++] = (ORDER.indexOf(c.item) + 1) * 100 + Math.max(0, GROUND.indexOf(c.surf)); } return out;
  }
  data(buffer) {
    const { race } = this; if (!race.duel || this.alone || buffer.byteLength % 4 || buffer.byteLength > 8000) return; const v = new Float32Array(buffer); if (v[3] !== this.stamp) return; if (v[0] === 2) return this.nudge(v); if (v[0] !== 1 || !(v[1] >= 0) || v.length !== HEAD + v[2] * W) return;
    for (let n = HEAD; n < v.length; n += W) {
      const c = this.car(v[n]), id = c?.id; if (!c || this.mine(id) || this.told[id]?.t > v[1]) continue; const p = { t: v[1] }; ALL.forEach((k, i) => { p[k] = v[n + 1 + i]; });
      if (ALL.some((k) => !(Math.abs(p[k]) <= MOST[k]) && !(k === 'bestLap' && p[k] === Infinity)) || !whole(p.i + 1, 1, race.T.total) || !Number.isInteger(p.lap)) continue; // nonsense
      const f = v[n + W - 2], g = v[n + W - 1]; FLAGS.forEach((k, i) => { p[k] = !!(f & (1 << i)); }); p.fell = +p.fell; p.over = +p.over; p.lost = +p.lost; p.item = ORDER[Math.floor(g / 100) - 1] || null; p.surf = GROUND[g % 100] || 'tarmac'; p.spinT ||= 1; p.flipL ||= 1; this.told[id] = p; if (id > 1) c.far = true;
    }
  }
  // Balls and marbles bounce differently in each browser, so the host says now and then where they have got to
  loose() { const { things } = this.race.play; return [...(things.balls?.list || []), ...(things.hazards?.list || []).flatMap((H) => H.marbles || []), ...things.toys]; }
  roll(L) { const out = new Float32Array(HEAD + L.length * 5); out.set([2, this.race.time, L.length, this.stamp]); L.forEach((b, k) => out.set([b.state && b.state !== 'on' ? 1 : 0, b.x, b.z, b.vx, b.vz], HEAD + k * 5)); return out; }
  nudge(v) {
    const L = this.loose(); if (this.host || v[2] !== L.length || v.length !== HEAD + L.length * 5) return; const age = clamp(this.race.time - v[1], 0, AHEAD) * PACE;
    L.forEach((b, k) => { const [off, x, z, vx, vz] = v.subarray(HEAD + k * 5, HEAD + 5 + k * 5); if (off || ![x, z, vx, vz].every((q) => Math.abs(q) < 5000) || (b.state && b.state !== 'on') || b.on === false) return; const X = x + vx * age, Z = z + vz * age, d = Math.hypot(X - b.x, Z - b.z); if (d < 0.4) return; const f = d > 12 ? 1 : 0.5; b.x += (X - b.x) * f; b.z += (Z - b.z) * f; b.vx = vx; b.vz = vz; });
  }

  // Asked before anything is reported (Play.emit). False: leave it out
  hears(type, at, extra) {
    if (this.inbound || !extra || extra.car === undefined || extra.car < 0) return true; const c = this.race.cars[extra.car]; if (!c || this.alone) return true;
    if (c.far) { if (TOLD.has(type)) return false; const k = `${type}${c.id}`, was = this.lastHit[k] ?? -9; if (this.race.time - was < 0.5) return false; this.lastHit[k] = this.race.time; return true; } // they will tell us themselves; and one bump is reported once
    if (TOLD.has(type)) this.pass(type, at, extra, c); return true;
  }
  pass(type, at, e, c) {
    const { play } = this.race, m = { t: 'e', e: type, c: this.out(c.id), r: this.stamp }; if (e.by !== undefined) m.by = this.out(e.by);
    if (type === 'pickup') Object.assign(m, { n: play.gear.boxes.indexOf(at), kind: e.kind }); if (type === 'spin' && e.slick !== undefined) m.n = e.slick;
    if (type === 'oil') Object.assign(m, { n: at.id, x: at.x, y: at.y, z: at.z, i: at.i, lat: at.lat }); if (type === 'rocket') m.to = this.out(play.gear.rockets.at(-1)?.target?.id ?? -1);
    if (WRECK[type]) Object.assign(m, { i: e.i, side: e.side, kind: e.kind, v: e.v, vx: e.vx, vz: e.vz }); this.send(m);
  }
  // Something happened to a car the other side drives
  message(m) {
    const { race } = this, { play, T } = race, c = this.car(m.c); if (!race.duel || !c || this.mine(c.id) || !TOLD.has(m.e) || m.r !== this.stamp) return; const by = this.car(m.by)?.id ?? -1; this.inbound = true;
    try {
      if (m.e === 'pickup') { const b = play.gear.boxes[whole(m.n, 0, 999) ?? -1]; if (b && ORDER.includes(m.kind)) { b.t = GEAR.back; play.emit('pickup', b, { kind: m.kind, car: c.id }); } }
      else if (m.e === 'spin') { const s = play.slicks.find((q) => q.id === m.n); if (s) s.hits++; play.emit('spin', c, { car: c.id, by }); }
      else if (m.e === 'oil') { const i = whole(m.i, 0, T.total - 1); if (i !== null && [m.x, m.y, m.z, m.lat, m.n].every((v) => num(v, -5000, 5000) !== null)) { const s = { id: m.n, owner: c.id, x: m.x, y: m.y, z: m.z, i, lat: m.lat, age: 0, hits: 0 }; play.slicks.push(s); play.emit('oil', s, { car: c.id }); } }
      else if (m.e === 'shock') play.blast(c, race.cars); else if (m.e === 'rocket') play.gear.launch(c, race.cars, this.car(m.to) || null);
      else if (WRECK[m.e]) race.wreck(c, m.e, { by, i: whole(m.i, 0, T.total - 1) ?? c.i, side: Math.sign(num(m.side, -1, 1, 1)) || 1, kind: ['wall', 'fence', 'tyres'].includes(m.kind) ? m.kind : undefined, v: num(m.v, 0, 200, 0), vx: num(m.vx, -200, 200, 0), vz: num(m.vz, -200, 200, 0) });
      else { if (m.e === 'zoom') { c.zoom = 1; c.zoomT = 0.5; } /* until the report with the boost in it is here */ play.emit(m.e, c, { car: c.id }); }
    } finally { this.inbound = false; }
  }
}
