// The police on the island. A few of their cars drive about with the traffic and a few are parked beside the road. Ride into one and it comes after
// you, with two more on their way. One star for each car that is on you and one more for each that is close, six at most. Lose them all and
// there is cash in it. Let them pen you in and you are busted, and pay the same. They are quick on tarmac and slow off it, so a hill, a wood or a big jump is the way out. Pure logic, no drawing:
// police-view.js has the lights and police-board.js the stars.
import { VEHICLES, KIND } from './traffic.js';
import { STEP as GAP, CRATER, clamp } from './land.js';
import { STEP } from './world.js';
import { TREE } from './square.js';
import { surfaceAt } from './ride.js';
import { SURF } from '../sim.js';

// cars: how many come after you. close: this near counts as a second star, and until `loose` it stays one. far: further away than this they are losing you.
// blind: or this far with something in between, which takes twice as long. lose: for how many seconds. again: one that lost you picks you up again this near.
// top: as fast as they go on tarmac, and rough: how much of that is left off it. tired: from and until when they slow down a little, and by how much in the end.
// keen: until when they are quicker the further they are behind, and by how much at most, so that it does not end before it has begun.
// dazed: seconds the one you hit needs to get going. come: when the other two turn up, and from how far. nick: penned in for this many seconds and you are busted, which costs
// what losing them would have paid. pen: how many of them it takes, all this near to you, or only one if you go slower than `slow`. Never in the first `grace` seconds. rest: afterwards they leave you alone for a moment. lift: put down further away than this in one go (the map, a spawn point) and it does not count
export const FUZZ = { cars: 3, close: 26, loose: 33, far: 120, blind: 60, lose: 4, again: 45, top: 50, rough: 0.84, tired: [30, 80, 0.2], keen: [30, 0.2], dazed: 0.6, come: [1.2, 2.6], from: [70, 140], nick: 3, pen: 2, near: 15, slow: 4.5, grace: 8, rest: 4, lift: 80, pay: 80, starPay: 25, jumpBonus: 40 };
export const payout = (most, jumped = 0) => FUZZ.pay + Math.max(0, (most || 0) - 2) * FUZZ.starPay + (jumped || 0) * FUZZ.jumpBonus;
// Parked: [which road, how far along it, which way it faces]. And driving about: which lane of the traffic
const POSTS = [['ns70', 0.72, 1], ['ew290', 0.2, -1], ['east', 0.55, 1], ['air', 0.5, -1], ['shore', 0.45, 1], ['desert', 0.3, -1], ['north', 0.4, 1], ['west', 0.5, -1]], BEATS = ['ring0', 'ring2', 'north', 'desert', 'block11'];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, D = VEHICLES.police, CRUMB = 5, KEEP = 160;

export class Police {
  constructor(roam, traffic, { keep = (roam.jobs?.pads || []).map((P) => ({ x: P.x, z: P.z, r: 14 })) } = {}) {
    this.roam = roam; this.w = roam.w; this.traffic = traffic; this.cars = []; this.hunt = null; this.cool = 0; this.clock = 0; this.path = []; this.first = 0; traffic.law = this;
    for (const [id, f, way] of POSTS) { const post = this.park(id, f, way, keep); if (post) this.add({ post }); }
    for (const id of BEATS) { const L = traffic.lanes.find((q) => q.id === id); if (L) this.add({ beat: L }); }
    for (let k = 0; k < FUZZ.cars - 1; k++) this.add({}); // these two only turn up for a chase
    for (const V of this.cars) this.station(V, true);
  }
  add(more) { this.cars.push({ k: KIND.indexOf('police'), D, cop: true, n: this.cars.length, c: 0, x: 0, y: -99, z: 0, h: 0, m: 0, v: 0, vx: 0, vz: 0, vy: 0, slope: 0, roll: 0, hold: 0, seen: false, gone: true, mode: 'gone', S: { x: 0, z: 0, w: D.l, d: D.w, c: 1, s: 0 }, post: null, beat: null, ...more }); }
  // A place at the edge of the road, on the left and out of the way of jumps, bridges and hexagons
  park(id, f, way, keep) {
    const { w } = this, R = w.roads.all.find((q) => q.id === id); if (!R) return null; const i0 = Math.round(f * (R.n - 1)), lat = -way * (R.half - 0.9);
    for (let q = 0; q < R.n; q++) { const i = i0 + (q % 2 ? 1 : -1) * Math.ceil(q / 2); if (i < 5 || i > R.n - 6 || R.bridge[i]) continue; const x = R.x[i] - R.tz[i] * lat, z = R.z[i] + R.tx[i] * lat, y = w.ground(x, z); if (y < 1 || !w.free(x, z, 3, 3) || !this.roam.clear(x, z, y) || w.roads.near(x, z).R !== R || keep.some((p) => hyp(p.x - x, p.z - z) < p.r)) continue; return { x, z, y, h: Math.atan2(R.tz[i] * way, R.tx[i] * way) }; }
    return null;
  }
  // Back to what it does when nothing is going on. start: everybody at once, before you are there to see it. Gives back whether there was a place out of your sight
  station(V, start) {
    const c = this.roam.player, away = (x, z) => start || hyp(x - c.x, z - c.z) > 170; if (V.post) { const P = V.post; if (!away(P.x, P.z)) return false; this.loose(V); Object.assign(V, { x: P.x, z: P.z, y: P.y, h: P.h, m: P.h, v: 0, vx: 0, vz: 0, vy: 0, roll: 0, slope: 0, gone: false, mode: 'post' }); this.settle(V); return true; }
    if (V.beat) { if (!this.traffic.join(V, V.beat, away)) return false; this.traffic.loose = this.traffic.loose.filter((q) => q !== V); Object.assign(V, { gone: false, mode: 'beat', roll: 0, hold: 0 }); return true; }
    this.loose(V); V.gone = true; V.mode = 'gone'; V.y = -99; return true;
  }
  loose(V) { if (!this.traffic.loose.includes(V)) this.traffic.loose.push(V); }

  get on() { return this.cars.filter((V) => V.mode === 'chase'); }
  // { lit, fading }: how many stars, and how many of them are about to go out
  get stars() { let lit = 0, fading = 0; for (const V of this.on) { if (V.away > 0.5) fading++; else lit++; if (V.close) lit++; } return { lit, fading }; }
  // How nearly you are busted, 0 to 1
  get held() { return this.hunt ? Math.min(1, this.hunt.held / FUZZ.nick) : 0; }
  tell(what, more = {}) { this.roam.news.push({ type: 'fuzz', what, ...more }); }

  // Somebody rode into one of them, or came down on top of it (traffic.js)
  hit(V, c) {
    if (c !== this.roam.player || V.mode === 'chase' || V.gone || (!this.hunt && this.cool > 0)) return;
    if (!this.hunt) { this.hunt = { t: 0, due: 0, most: 0, held: 0, jumped: 0 }; this.path.length = 0; this.first = 0; this.crumb(c); this.tell('start'); } if (this.on.length < FUZZ.cars) this.take(V, FUZZ.dazed);
  }
  // Trigger a chase directly (e.g. a Hot Pursuit pizza challenge)
  trigger() {
    if (this.hunt) return;
    const c = this.roam.player;
    this.hunt = { t: 0, due: 0, most: 0, held: 0, jumped: 0 }; this.path.length = 0; this.first = 0; this.crumb(c);
    const V = this.cars.find((q) => q.mode === 'gone') || this.cars.find((q) => q.mode === 'post');
    if (V) { if (V.mode === 'gone') this.send(V); else this.take(V, 0.3); }
    this.tell('start');
  }
  // Clearing a named jump while chased shakes nearby pursuing cars and earns a bonus
  jumped(J) {
    if (!this.hunt || !this.on.length) return;
    const c = this.roam.player; let shook = 0;
    for (const V of this.on) if (hyp(V.x - c.x, V.z - c.z) < 145) { V.dazed = Math.max(V.dazed || 0, 2.5); V.away += 1.8; shook++; }
    if (shook) { this.hunt.jumped++; this.tell('shook', { J, bonus: FUZZ.jumpBonus }); }
  }
  take(V, dazed = 0) {
    if (V.mode === 'beat') { this.traffic.leave(V); V.m = V.h; } this.loose(V); const slot = [0, 1, -1].find((s) => !this.on.some((q) => q.slot === s)) ?? 0; Object.assign(V, { mode: 'chase', gone: false, slot, away: 0, close: false, sees: true, eye: 0, at: 0, dazed, back: 0, jam: 0, look: 0, quick: 1, vy: 0, air: false }); V.v = Math.min(V.v, 6);
  }
  // Another one arrives by road from out of sight, if it can from where it has a clear run at you
  send(V) {
    const { w } = this, c = this.roam.player, [a, b] = FUZZ.from; let best = null, least = 1e9; const n = {};
    const offer = (x, z, h, cost) => { const d = hyp(x - c.x, z - c.z); if (d < a || d > b || cost + d >= least) return; const y = w.ground(x, z); if (y < 0.5 || !this.roam.clear(x, z, y) || this.cars.some((q) => !q.gone && hyp(q.x - x, q.z - z) < 12) || this.traffic.near(x, z, 12).length) return; const all = cost + d + (this.open({ x, z, y }, c.x, c.z) ? 0 : 90); if (all < least) { least = all; best = { x, z, y, h }; } };
    for (const R of w.roads.all) for (let i = 2; i < R.n - 2; i += 5) if (!R.bridge[i] && Math.abs(R.x[i] - c.x) < b && Math.abs(R.z[i] - c.z) < b) { const h = Math.atan2(R.tz[i], R.tx[i]), to = Math.atan2(c.z - R.z[i], c.x - R.x[i]), way = Math.cos(h - to) > 0 ? 1 : -1, behind = Math.cos(to - Math.atan2(c.vz, c.vx)) > 0; offer(R.x[i], R.z[i], way > 0 ? h : wrap(h + Math.PI), behind ? 0 : 40); }
    if (!best) for (let k = 0; k < 90; k++) { const q = k * 2.39996, d = a + 8 + ((k * 7) % 50), x = c.x + Math.cos(q) * d, z = c.z + Math.sin(q) * d; if (w.roads.near(x, z, n)?.bridge) continue; offer(x, z, wrap(q + Math.PI), 60); }
    if (!best) return false; Object.assign(V, best, { m: best.h, v: 40, vy: 0, roll: 0, slope: 0 }); this.take(V); V.v = 40; V.at = this.first + this.path.length - 1; return true;
  }

  /* ---------- Once a frame. dt: seconds in the game ---------- */
  update(dt) {
    const { roam } = this, c = roam.player; if (roam.time < this.clock) { this.stop(); this.cool = 0; this.px = undefined; } this.clock = roam.time; this.cool = Math.max(0, this.cool - dt);
    const moved = this.px === undefined ? 0 : hyp(c.x - this.px, c.z - this.pz); this.px = c.x; this.pz = c.z; if (this.hunt && moved > FUZZ.lift) { this.stop(); this.tell('lift'); }
    const n = Math.max(1, Math.ceil(dt * 62)); for (const V of this.cars) { if (V.mode === 'chase' || V.mode === 'lost' || V.mode === 'home') for (let k = 0; k < n; k++) this.drive(V, c, dt / n); if (V.mode === 'home' && (V.idle += dt) > 3 && hyp(V.x - c.x, V.z - c.z) > 170) this.station(V); }
    this.apart(); if (this.hunt) this.follow(c, dt);
  }
  follow(c, dt) {
    const Q = this.hunt; Q.t += dt; this.crumb(c); while (Q.due < FUZZ.come.length && Q.t > FUZZ.come[Q.due]) { Q.due++; if (this.on.length >= FUZZ.cars) continue; const V = this.cars.find((q) => q.mode === 'gone') || this.cars.find((q) => !q.post && !q.beat && q.mode === 'home') || this.cars.find((q) => q.mode === 'home'); if (!V) continue; if (V.mode === 'home' && hyp(V.x - c.x, V.z - c.z) <= FUZZ.from[1]) { this.take(V); continue; } if (!this.send(V) && Q.t < 12) { Q.due--; break; } }
    for (const V of this.cars) {
      if (V.mode !== 'chase' && V.mode !== 'lost') continue; const d = hyp(V.x - c.x, V.z - c.z); if (V.mode === 'lost') { if (d < FUZZ.again && V.sees && this.on.length < FUZZ.cars) this.take(V); continue; }
      V.close = d < (V.close ? FUZZ.loose : FUZZ.close); V.away = d > FUZZ.far ? V.away + dt : d > FUZZ.blind && !V.sees ? V.away + dt / 2 : Math.max(0, V.away - 3 * dt); if (V.away > FUZZ.lose) { V.mode = 'lost'; V.close = false; }
    }
    const S = this.stars; Q.most = Math.max(Q.most, S.lit + S.fading); if (Q.due >= FUZZ.come.length && !this.on.length) { const pay = payout(Q.most, Q.jumped); this.stop(); roamPay(this.roam, pay); this.tell('won', { pay, most: Q.most, jumped: Q.jumped, took: Q.t }); return; }
    const near = this.on.filter((V) => hyp(V.x - c.x, V.z - c.z) < FUZZ.near && Math.abs(V.y - c.y) < 5).length, shut = Q.t > FUZZ.grace && !(c.flipT > 0) && !c.air && near >= (hyp(c.vx, c.vz) < FUZZ.slow ? 1 : FUZZ.pen); // not while you are in the air or off the bike
    Q.held = shut ? Q.held + dt : Math.max(0, Q.held - 2 * dt); if (Q.held > FUZZ.nick) { const paid = this.roam.jobs?.fine(FUZZ.pay) || 0; this.stop(); this.tell('busted', { paid }); }
  }
  // It is over: they pull up where they are, and go back to work once you are gone
  stop() { this.hunt = null; this.cool = FUZZ.rest; for (const V of this.cars) if (V.mode === 'chase' || V.mode === 'lost') { V.mode = 'home'; V.idle = 0; V.close = false; } }
  // Where you have been, for them to follow when they cannot see you
  crumb(c) { const l = this.path, p = l.at(-1); if (c.air || (p && hyp(p[0] - c.x, p[1] - c.z) < CRUMB)) return; l.push([c.x, c.z]); if (l.length > KEEP) { l.shift(); this.first++; } }

  /* ---------- One of them, driving ---------- */
  // Can it go straight from where it is to there: nothing in the way, no cliff up, no deep water, no lava. Down is fine
  open(V, x, z) {
    const { w } = this, dx = x - V.x, dz = z - V.z, d = hyp(dx, dz), n = Math.ceil(d / 4); let y = V.y;
    for (let k = 1; k <= n; k++) {
      const X = V.x + (dx * k) / n, Z = V.z + (dz * k) / n, g = w.floor(X, Z, y + 0.6); if (g - y > (d / n) * 0.85 || g < -2.2 || (hyp(X - CRATER.x, Z - CRATER.z) < CRATER.hole && g < CRATER.floor + 5)) return false; y = g;
      for (const B of w.near48(X, Z)) if (this.into(B, X, Z, y, 1.5)) return false;
      const t = w.trunks?.(X, Z); if (t) for (let q = 0; q < t.length; q += TREE) if (!t[q + 4] && hyp(t[q] - X, t[q + 1] - Z) < t[q + 3] + 2) return false;
    }
    return true;
  }
  // How it is inside something solid that it cannot drive up on: [nx, nz, how deep], or null
  into(B, x, z, y, r) {
    const dx = x - B.x, dz = z - B.z, d = dx * B.c + dz * B.sn, a = dz * B.c - dx * B.sn, p = B.l / 2 + r - Math.abs(d), q = B.w / 2 + r - Math.abs(a); if (p <= 0 || q <= 0 || y + 1.5 < B.y0) return null;
    if (y > B.top(clamp(d, 0.05 - B.l / 2, B.l / 2 - 0.05), clamp(a, 0.05 - B.w / 2, B.w / 2 - 0.05)) - STEP) return null; const s = Math.sign(p < q ? d : a) || 1; return p < q ? [B.c * s, B.sn * s, p] : [-B.sn * s, B.c * s, q];
  }
  // Which way now: at you if the way is clear, or else along the way you went
  think(V, c) {
    const d = hyp(c.x - V.x, c.z - V.z); V.sees = d < FUZZ.far + 15 && this.open(V, c.x, c.z); const l = this.path, end = this.first + l.length - 1; if (V.sees) { V.at = end; V.to = null; return; } if (!l.length) { V.to = [c.x, c.z]; return; }
    V.at = clamp(V.at, this.first, end); while (V.at < end && hyp(l[V.at - this.first][0] - V.x, l[V.at - this.first][1] - V.z) < 9) V.at++; V.to = l[V.at - this.first]; for (const q of [14, 9, 5, 2]) { const p = l[V.at + q - this.first]; if (p && this.open(V, p[0], p[1])) { V.at += q; V.to = p; break; } }
  }
  drive(V, c, dt) {
    const { w } = this, chase = V.mode === 'chase', dx = c.x - V.x, dz = c.z - V.z, d = hyp(dx, dz); V.dazed = Math.max(0, (V.dazed || 0) - dt); V.eye -= dt; if (V.eye <= 0 && V.mode !== 'home') { V.eye = 0.13 + V.n * 0.004; this.think(V, c); }
    V.look -= dt; if (V.look <= 0) { V.look = 0.2; w.floor(V.x, V.z, V.y + 0.6); const s = surfaceAt(w, V.x, V.z, V.y); V.road = s === 'tarmac'; V.quick = V.road ? 1 : FUZZ.rough * (SURF[s]?.speed ?? 0.9); }
    let want = 0;
    if (chase && !V.dazed) {
      const down = c.flipT > 0, v = hyp(c.vx, c.vz), lead = V.sees ? Math.min(0.7, d / 70) : 0, cs = Math.cos(c.h), sn = Math.sin(c.h), back = down ? 0 : 3.5, side = V.slot * (down ? 7 : 4.6), x = V.to ? V.to[0] : c.x + c.vx * lead - cs * back - sn * side, z = V.to ? V.to[1] : c.z + c.vz * lead - sn * back + cs * side, turn = wrap(Math.atan2(z - V.z, x - V.x) - V.h);
      const [t0, t1, less] = FUZZ.tired, T = this.hunt?.t || 0, heat = (this.hunt?.most || 0) >= 5 && V.road ? 1.06 : 1; want = FUZZ.top * heat * V.quick * (1 - less * clamp((T - t0) / (t1 - t0), 0, 1)) * (1 + FUZZ.keen[1] * clamp((d - 20) / 40, 0, 1) * clamp((FUZZ.keen[0] - T) / 8, 0, 1)); if (V.sees && d < 42) want = Math.min(want, Math.max(0, v + (d - (down || v < 5 ? 10 : 6)) * 0.5)); want *= 1 - 0.62 * clamp((Math.abs(turn) - 0.2) / 1.2, 0, 1); if (d > 14 || v > 8) want = Math.max(want, 7); // beside you rather than through you
      if (V.back > 0) { V.back -= dt; want = -8; } if (!V.air) V.h = wrap(V.h + clamp(turn * 4, -2.5, 2.5) * clamp(Math.abs(V.v) / 8, 0, 1) * (V.back > 0 ? -1 : 1) * dt);
    }
    if (!V.air) V.v += clamp(want - V.v, -(chase ? 34 : 15) * dt, 21 * dt * (V.road ? 1 : 0.85)); V.m = wrap(V.m + wrap(V.h - V.m) * (V.air ? 0 : Math.min(1, dt * (V.road ? 6 : 3.6)))); // it slides a little, more off the road
    V.v -= V.air ? 0 : clamp(V.slope, -1, 1) * 9 * dt; if (!chase && Math.abs(V.v) < 1) V.v = 0;
    const x0 = V.x, z0 = V.z, was = V.y; V.vx = Math.cos(V.m) * V.v; V.vz = Math.sin(V.m) * V.v; V.x += V.vx * dt; V.z += V.vz * dt; let hit = false;
    { const g = w.ground(V.x, V.z); if (g > was + Math.max(0.5, Math.abs(V.v) * dt * 1.7) && !(w.floor(x0, z0, was + 0.5) > w.ground(x0, z0) + 0.5)) { V.x = x0; V.z = z0; V.v *= 0.3; hit = true; } }
    hit = this.solid(V) || hit; const g = w.floor(V.x, V.z, Math.max(was, V.y) + (V.air ? 0 : 0.5)), v = Math.abs(V.v); let vy = V.vy - 24 * dt, y = V.y + vy * dt; // up and down as in ride.js
    if (y <= g) { const e = 0.03, up = v > 1 ? clamp((g - w.floor(V.x - V.vx * e, V.z - V.vz * e, g + 0.6)) / e, -30, 18) : 0; vy = up; y = g; V.air = false; } else if (y - g > 0.35 && v > 8) V.air = true; else if (!V.air) { y = g; vy = 0; } V.y = y; V.vy = vy; if (V.air && y - g < 0.02) V.air = false;
    if (V.y < -1.4 && chase) V.v *= Math.exp(-2.2 * dt); this.settle(V, dt);
    // Getting nowhere: back a little and try another way
    if (chase && !V.dazed && !V.air && V.back <= 0) { if (hit || (v < 3 && d > 16)) V.jam += dt; else V.jam = Math.max(0, V.jam - dt); if (V.jam > 0.8) { V.jam = 0; V.back = 0.9; } }
  }
  // How it leans, from the ground under it
  settle(V, dt = 1) {
    const { w } = this, cs = Math.cos(V.h), sn = Math.sin(V.h), y = V.y + 0.7, a = 1.7, b = 0.9; let slope, roll; if (V.air) { slope = clamp(V.vy / Math.max(14, Math.abs(V.v)), -0.6, 0.6); roll = 0; } else { slope = clamp((w.floor(V.x + cs * a, V.z + sn * a, y) - w.floor(V.x - cs * a, V.z - sn * a, y)) / (2 * a), -1.2, 1.2); roll = clamp((w.floor(V.x + sn * b, V.z - cs * b, y) - w.floor(V.x - sn * b, V.z + cs * b, y)) / (2 * b), -0.8, 0.8); }
    const k = Math.min(1, dt * 11); V.slope += (slope - V.slope) * k; V.roll += (Math.atan(roll) - V.roll) * k;
  }
  // Houses, trees and the traffic
  solid(V) {
    const { w } = this; let hit = false; const out = ([nx, nz, deep], keep) => { V.x += nx * deep; V.z += nz * deep; const vn = V.vx * nx + V.vz * nz; if (vn < -3) { V.v *= keep; hit = true; } };
    for (const B of w.near48(V.x, V.z)) { const p = this.into(B, V.x, V.z, V.y, 1.2); if (p) { if (B.k === 'ramp' && (V.x - B.x) * B.c + (V.z - B.z) * B.sn < 0.5 - B.l / 2) continue; out(p, 0.9); } }
    const t = w.trunks?.(V.x, V.z); if (t) for (let k = 0; k < t.length; k += TREE) { const dx = V.x - t[k], dz = V.z - t[k + 1], d = hyp(dx, dz), r = t[k + 3] + 1.2; if (d > r || Math.abs(V.y - t[k + 2]) > 4) continue; const id = t[k] * 4096 + t[k + 1]; if (w.down.has(id)) continue; if (t[k + 4]) { const v = hyp(V.vx, V.vz) || 1, e = [V.vx / v, V.vz / v]; w.down.set(id, e); this.roam.news.push({ type: 'felled', x: t[k], z: t[k + 1], y: t[k + 2], id: t[k + 5], nx: e[0], nz: e[1], v }); V.v *= 0.93; } else out([dx / (d || 1), dz / (d || 1), r - d], 0.9); }
    for (const q of this.traffic.near(V.x, V.z, 12)) { if (q.cop || Math.abs(q.y - V.y) > 3) continue; const p = this.into({ x: q.x, z: q.z, c: Math.cos(q.h), sn: Math.sin(q.h), l: q.D.l, w: q.D.w, y0: q.y, top: () => q.y + q.D.h }, V.x, V.z, V.y, 1.2); if (p) { out(p, 0.94); q.hold = Math.max(q.hold, 0.8); } }
    return hit;
  }
  // No two of them in the same place
  apart() { const l = this.cars.filter((V) => !V.gone && V.mode !== 'beat'); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const p = l[a], q = l[b], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d > 4.4 || Math.abs(p.y - q.y) > 2.5) continue; const e = (4.4 - d) / 2, nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0, i = p.mode === 'post' ? 0 : q.mode === 'post' ? 2 : 1; p.x -= nx * e * i; p.z -= nz * e * i; q.x += nx * e * (2 - i); q.z += nz * e * (2 - i); for (const o of [p, q]) o.y = Math.max(o.y, this.w.floor(o.x, o.z, o.y + 0.6)); } }
}
const roamPay = (roam, n) => roam.jobs?.earn(n);
