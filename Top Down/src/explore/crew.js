// The others out on the island: a few riders in small groups, never where you start, for you to come across and ride with. They race each other from
// jump to jump, go over without stopping, and in open places slide round in circles. If you ride along they wait for you at the run-ups. They ride by
// the same rules as you (step() in ride.js). Far from everybody they are only moved along their way, which costs nothing. The ways between the stops
// are worked out beforehand, see tools/tours.mjs. Pure logic.
import { DRIVERS, DOTS, OWNER, makeCar } from '../sim.js';
import { GARAGE, touch } from '../shape.js';
import { showOff, showing } from '../tricks.js';
import { CRATER, clamp } from './land.js';
import { RIDE, setDown, step } from './ride.js';
import { TOURS } from './tours.js';

// Who rides where. tour: the jumps they go round, and in between open places, [x, z], where they slide about. No tour comes near the place where you
// start. styles: what they are on, see STYLES
export const CREW = [
  { id: 'east', tour: ['boot', 'nine', [625, 275]], styles: [2, 3] },
  { id: 'farm', tour: ['barn', 'reaper', 'wind', [225, 0], 'church', 'hay'], styles: [4, 8] },
  { id: 'west', tour: ['dig', [-725, 275], 'contra', 'drop', [-1150, 400], 'split', 'tree'], styles: [6, 7] },
  { id: 'canyon', tour: ['gap', 'prick', [1075, 125], 'table', 'fuel'], styles: [9, 1] },
  { id: 'coast', tour: ['bags', [1050, 888], 'castle', [375, 1200], 'cone'], styles: [5] },
];
export const RING = { r: 6.2, v: 16.5, apart: 9, open: 18, long: 11, more: 9 }; // sliding round: how tight and how fast, how far from the middle each of them does it, and how much open ground that takes. For how many seconds, and how many more if you are there to see it
export const NEAR = 300, GONE = 360; // this close to somebody they really ride, and beyond this they no longer do
const KIN = 110, FAR = 85, MATE = 36, SEEK = 230, ALONE_T = 3.5; // riders spot you early, actively seek you out, and ride alongside you
const PACED = 35, COAST = 24; // how fast they go across country, and how fast they are moved along when nobody is near
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, SLOT = [[8, 4.6], [6, -4.8], [0, 6], [-2, -6]]; // where each waits: metres on from the start of the run-up, and to the side. The middle is left free for you
const WING = [[-8, 6.5], [-10, -6.5], [-16, 11], [-16, -11]]; // loose wingman formation when riding alongside you

// Two bikes are never in the same place. share: how much of it the first one gives way
export function nudge(p, q, share = 0.5) {
  if (Math.abs(p.y - q.y) > 1.6 || Math.abs(p.x - q.x) > 9 || Math.abs(p.z - q.z) > 9) return; const hit = touch(p, q); if (!hit) return; const [nx, nz, deep] = hit, d = Math.min(deep, 1), e = 1 - share; p.x -= nx * d * share; p.z -= nz * d * share; q.x += nx * d * e; q.z += nz * d * e;
  const into = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (into <= 0) return; p.vx -= nx * into * 0.7 * share * 1.4; p.vz -= nz * into * 0.7 * share * 1.4; q.vx += nx * into * 0.7 * e * 1.4; q.vz += nz * into * 0.7 * e * 1.4; if (into > 3) for (const c of [p, q]) c.hit = Math.max(c.hit, Math.min(16, into * 0.6)); // a knock, and nobody comes off for it
}

export class Crew {
  constructor(race, first) {
    this.race = race; this.w = race.w; this.riders = []; this.remote = false; this.t = 0; this.met = false; this.alone = 0; let id = first;
    this.packs = CREW.map((P) => {
      const tour = P.tour.map((j, k) => { const J = Array.isArray(j) ? null : this.w.jumps.find((q) => q.id === j), S = J ? null : { x: j[0], z: j[1] }, l = TOURS[P.id][k], n = l.length / 2, x = l.filter((_, i) => !(i % 2)), z = l.filter((_, i) => i % 2), s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + hyp(x[i] - x[i - 1], z[i] - z[i - 1])); return { J, S, x, z, s, n, long: s[n - 1] }; }), pack = { id: P.id, tour, kin: 0, buddy: 0, who: null, held: 0, slow: 0, off: 0, spun: 0, riders: [] };
      for (const home of P.styles) { const c = Object.assign(makeCar(OWNER[home]), { id, who: OWNER[home], name: DRIVERS[OWNER[home]].name, called: DRIVERS[OWNER[home]].name, style: home, color: DOTS[home], gone: true, far: false }); id++; const r = { c, home, pack, n: pack.riders.length, leg: 0, k: 0, mode: 'ride', s: 0, live: false, lane: 0, side: 0, mood: 0, next: 0, dir: 1, flip: 0, stuck: 0, hop: 0, t: 0 }; pack.riders.push(r); this.riders.push(r); } return pack;
    });
    for (const P of this.packs) { const k = Math.floor(Math.random() * P.tour.length), f = 0.15 + Math.random() * 0.5; for (const r of P.riders) { r.leg = r.k = k; r.s = Math.max(0, P.tour[k].long * f - r.n * 7); r.lane = r.side = r.n % 2 ? 1.6 : -1.6; this.lay(r); } } this.dress(); // each lot somewhere else on its way every time, and riding
  }
  get cars() { return this.riders.map((r) => r.c); }
  // Nobody is on the same bike as you or your friend. Only changed out of sight
  dress() {
    const mine = this.race.all.slice(0, 2).filter((c) => !c.gone).map((c) => c.style), taken = new Set(mine); for (const r of this.riders) if (r.live) taken.add(r.c.style);
    for (const r of this.riders) { if (r.live) continue; const want = [r.home, ...GARAGE].find((k) => !taken.has(k) && !this.riders.some((q) => q !== r && q.pack === r.pack && q.c.style === k)) ?? r.home; if (r.c.style !== want) { r.c.style = want; r.c.color = DOTS[want]; } if (want !== r.home) taken.add(want); }
  }

  /* ---------- Where they are going ---------- */
  spot(r) { const { J } = r.pack.tour[r.leg], [d, a] = SLOT[r.n], e = d - (J.run - 4); return [J.x + J.c * e - J.sn * a, J.z + J.sn * e + J.c * a, J.h]; }
  point(L, s) { let i = 1; while (i < L.n - 1 && L.s[i] < s) i++; const u = clamp((s - L.s[i - 1]) / (L.s[i] - L.s[i - 1] || 1), 0, 1); return [L.x[i - 1] + (L.x[i] - L.x[i - 1]) * u, L.z[i - 1] + (L.z[i] - L.z[i - 1]) * u, Math.atan2(L.z[i] - L.z[i - 1], L.x[i] - L.x[i - 1])]; }
  // A bit further on, and past the end of the way straight on up the run-up
  ahead(L, s) { const e = s - L.long; if (e <= 0 || !L.J) return this.point(L, s); const { J } = L, d = e - (J.run - 4); return [J.x + J.c * d, J.z + J.sn * d, J.h]; }
  // The middle of the circle each of them slides round, one on either side of the open place
  ring(r) { const { S } = r.pack.tour[r.leg], n = r.pack.riders.length, a = (r.n / n) * 6.283 + 0.6; return n > 1 ? [S.x + Math.cos(a) * RING.apart, S.z + Math.sin(a) * RING.apart] : [S.x, S.z]; }
  // Where it is when it is only moved along
  lay(r) { const L = r.pack.tour[r.leg], { J } = L, c = r.c; let x, z, h; if (r.mode === 'wait') [x, z, h] = this.spot(r); else if (r.mode === 'ride') [x, z, h] = this.point(L, r.s); else if (r.mode === 'skid') { const a = (r.s / RING.r) * r.dir, [mx, mz] = this.ring(r); x = mx + Math.cos(a) * RING.r; z = mz + Math.sin(a) * RING.r; h = wrap(a + r.dir * 1.571); } else { x = J.x + J.c * r.s; z = J.z + J.sn * r.s; h = J.h; } c.x = x; c.z = z; c.h = h; }
  on(r) { r.k++; r.leg = (r.leg + 1) % r.pack.tour.length; r.mode = 'ride'; r.s = 0; r.stuck = 0; r.joined = false; r.t = 0; }
  spin(r) { r.mode = 'skid'; r.t = 0; r.s = 0; r.mid = this.ring(r); r.flip = r.pack.riders.length > 1 ? 99 : 5 + Math.random() * 3; } // the other way round for a change, but not where two of them share the place
  // Is everybody else in this lot near enough to go on without them? Whoever is further round does not count
  close(r) { return r.pack.riders.every((q) => q === r || q.k > r.k || (q.k === r.k && (q.mode !== 'ride' || r.pack.tour[q.leg].long - q.s < 70))); }
  // Straight over the next jump at speed: nobody to wait for, and nothing coming
  flows(r, us) { if (!this.close(r) || this.crossing(r.pack.tour[r.leg].J)) return false; return !(r.pack.kin > 0) || us.some((c) => c.speed > 9 && hyp(c.x - r.c.x, c.z - r.c.z) < 60); }

  /* ---------- Everybody, once a frame. dt: seconds in the game ---------- */
  onLand(q) {
    if (!q || q.gone || Math.abs(q.x) > 1520 || Math.abs(q.z) > 1420) return false;
    const g = this.w.ground(q.x, q.z);
    return g > 0.4 && q.y - g < 20;
  }
  // If you are riding solo on the island with no crew nearby, bring the nearest sleeping pack in from just outside view to ride with you
  summon(us, dt) {
    const q = us.find((c) => this.onLand(c) && c.speed > 4);
    if (!q || this.t < 3) { this.alone = 0; return; }
    let nearest = 1e9;
    for (const r of this.riders) nearest = Math.min(nearest, hyp(q.x - r.c.x, q.z - r.c.z));
    if (nearest < 175) { this.alone = 0; return; }
    if ((this.alone += dt) < ALONE_T) return;
    const idle = this.packs.filter((P) => P.riders.every((r) => !r.live))
      .sort((a, b) => hyp(q.x - a.riders[0].c.x, q.z - a.riders[0].c.z) - hyp(q.x - b.riders[0].c.x, q.z - b.riders[0].c.z));
    const P = idle[0]; if (!P) { this.alone = 0; return; }
    const clear = (x, z) => {
      if (Math.abs(x) > 1480 || Math.abs(z) > 1380) return false;
      if (this.w.ground(x, z) < 1.2) return false;
      if (hyp(x - CRATER.x, z - CRATER.z) < CRATER.hole + 28) return false;
      for (const B of this.w.near48(x, z)) {
        if (Math.abs((x - B.x) * B.c + (z - B.z) * B.sn) < B.l / 2 + 5 && Math.abs((z - B.z) * B.c - (x - B.x) * B.sn) < B.w / 2 + 5) return false;
      }
      return true;
    };
    const angles = [0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 0, 1.7, -1.7, 2.3, -2.3, Math.PI];
    let spot = null;
    for (const off of angles) {
      const a = q.h + off, dist = 165 + (Math.abs(off) < 0.8 ? 20 : 0);
      const sx = q.x + Math.cos(a) * dist, sz = q.z + Math.sin(a) * dist;
      if (clear(sx, sz)) { spot = [sx, sz]; break; }
    }
    this.alone = 0;
    if (!spot) return;
    const [sx, sz] = spot, aim = Math.atan2(q.z - sz, q.x - sx);
    P.buddy = P.kin = MATE; P.who = q; P.held = P.off = P.spun = 0;
    for (const r of P.riders) {
      const side = (r.n - (P.riders.length - 1) * 0.5) * 6;
      r.mode = 'ride'; r.stuck = 0; r.t = 0;
      r.c.x = sx - Math.sin(aim) * side; r.c.z = sz + Math.cos(aim) * side; r.c.h = aim;
      this.wake(r);
    }
  }
  update(dt) {
    this.t += dt; const { race } = this; if (this.remote) { race.pal.ride(dt); for (const F of race.pal.others) F.meet(race.player); if (!this.met && this.riders.some((r) => !r.c.gone && hyp(r.c.x - race.player.x, r.c.z - race.player.z) < KIN)) { this.met = true; race.news.push({ type: 'crew' }); } return; }
    const us = race.all.slice(0, 2).filter((c) => !c.gone);
    this.us = us; this.summon(us, dt); for (const P of this.packs) this.lead(P, us, dt);
    for (const r of this.riders) {
      const c = r.c; let d = 1e9; for (const q of us) d = Math.min(d, hyp(q.x - c.x, q.z - c.z));
      if (!r.live) { this.coast(r, dt); if (d < NEAR && this.free(r)) this.wake(r); } else if (d > GONE && !c.air && r.mode !== 'jump') this.sleep(r); else { const n = Math.max(1, Math.ceil(dt * 62)); for (let k = 0; k < n; k++) this.ride(r, dt / n); }
    }
    const live = this.riders.filter((r) => r.live); for (let a = 0; a < live.length; a++) { nudge(race.player, live[a].c, 0.5); if (us.length > 1) nudge(us[1], live[a].c, 0); for (let b = a + 1; b < live.length; b++) nudge(live[a].c, live[b].c); }
    this.look = (this.look || 0) - dt; if (this.look < 0) { this.look = 0.5; this.dress(); }
  }
  // What the whole lot of them is doing, and how they look after you
  lead(P, us, dt) {
    let near = 1e9, who = null; for (const q of us) for (const r of P.riders) { const d = hyp(q.x - r.c.x, q.z - r.c.z); if (d < near) { near = d; who = q; } }
    const riding = who && this.onLand(who);
    if (near < KIN) {
      P.kin = MATE;
      if (!this.met && who === this.race.player && P.riders.some((r) => r.live)) { this.met = true; this.race.news.push({ type: 'crew' }); }
      if (riding && (who.speed > 4 || (P.buddy > 0 && near < 55))) { P.buddy = MATE; P.who = who; }
    } else {
      P.kin = Math.max(0, P.kin - dt);
    }
    if (P.buddy > 0) {
      if (!riding || near > SEEK + 30) P.buddy = Math.max(0, P.buddy - dt * 3);
      else if (who.speed > 4) { P.buddy = Math.max(P.buddy, MATE * 0.6); P.who = who; }
      else P.buddy = Math.max(0, P.buddy - dt);
      if (P.buddy <= 0) P.who = null;
    } else if (riding && who.speed > 6 && near < SEEK && P.riders.some((r) => r.live && r.mode === 'ride')) {
      // Spotting you riding nearby: peel off to seek you out and ride together!
      P.buddy = MATE; P.kin = MATE; P.who = who;
    }
    P.slow = P.kin > 0 && near > FAR && P.buddy <= 0 ? (near > 130 ? 2 : 1) : 0;
    // Sliding about: they go on together, or peel off right away to chase you if you ride past
    const skid = P.riders.filter((r) => r.mode === 'skid'); if (skid.length) {
      P.spun += dt; const most = RING.long + (P.kin > 0 ? RING.more : 0);
      const chase = P.buddy > 0 && riding && near > 32 && who.speed > 8;
      for (const r of skid) if (chase || (P.riders.some((q) => q.k > r.k) ? r.t > 3 : P.spun > most + r.n * 0.7 && this.close(r) || P.spun > most + 14)) this.on(r);
    } else P.spun = 0;
    // Standing at a run-up: the last of them first, and at once if somebody is over already
    const wait = P.riders.filter((r) => r.mode === 'wait').sort((a, b) => a.k - b.k || a.n - b.n); if (!wait.length) { P.held = P.off = 0; return; } P.held += dt; if (P.off > 0) { P.off -= dt; return; } // the next one goes when the one before is well on its way
    const r = wait[0], { J } = P.tour[r.leg]; if (!P.riders.some((q) => q !== r && (q.k > r.k || (q.k === r.k && q.mode === 'jump')))) {
      const ahead = who && (who.x - J.x) * J.c + (who.z - J.z) * J.sn > 20 - J.run && near < 90 && who.speed > 12; // you go first: they follow
      const ready = P.kin > 0 ? near < 40 ? P.held > 1.5 && (hyp(who.vx, who.vz) > 3 || P.held > 9) : P.held > 16 : P.held > 0.8; if (!ahead && !(wait.length === P.riders.length ? ready : P.held > 24)) return;
    }
    if (P.off > -6 && this.crossing(J)) { P.off -= dt; return; } this.go(r); P.off = 1.15 + Math.random() * 0.5; if (wait.length === 1) P.held = 0;
  }
  go(r) { const { J } = r.pack.tour[r.leg]; r.mode = 'jump'; r.stuck = 0; r.t = 0; r.s = -J.run; r.cap = J_CAP(J); r.lane = r.side = [0, 1.8, -1.8][(r.n + r.k) % 3]; }
  // Is a car about to cross the run-up?
  crossing(J) { const m = J.run / 2; for (const V of this.race.traffic?.near(J.x - J.c * m, J.z - J.sn * m, m + 30) || []) { const dx = V.x - J.x, dz = V.z - J.z, d = dx * J.c + dz * J.sn, a = dz * J.c - dx * J.sn, v = V.vz * J.c - V.vx * J.sn; if (d > 3 - J.run && d < 3 && (Math.abs(a) < 7 || (a * v < 0 && Math.abs(a / v) < 3.2))) return true; } return false; }
  // You made one while they were looking: up they go
  cheer(p = this.race.player) { let k = 0; for (const r of this.riders) if (r.live && r.mode !== 'jump' && hyp(r.c.x - p.x, r.c.z - p.z) < 130) r.hop = 0.25 + 0.22 * k++; }

  /* ---------- Nobody near ---------- */
  coast(r, dt) {
    const L = r.pack.tour[r.leg]; if (r.mode === 'wait') return this.lay(r); r.s += (r.mode === 'skid' ? RING.v : COAST) * dt; if (r.mode === 'ride' && r.s >= L.long) { if (L.S) this.spin(r); else if (this.close(r)) { this.go(r); r.s = 6 - L.J.run - r.n * 7; } else r.mode = 'wait'; } if (r.mode === 'skid') r.t += dt; if (r.mode === 'jump' && r.s > L.J.gap + L.J.flat + 40) this.on(r); this.lay(r);
  }
  // Can it start riding here: on the ground, and not on top of somebody
  free(r) { const { J } = r.pack.tour[r.leg]; if (r.mode === 'jump' && r.s > -J.len - 30) return false; const c = r.c; return !this.riders.some((q) => q !== r && q.live && hyp(q.c.x - c.x, q.c.z - c.z) < 4); }
  // On their way they go over a bridge, never under it
  down(r, x, z, h, v) { setDown(this.w, r.c, x, z, h, v); if (r.mode === 'ride') { const n = this.bridge(x, z); if (n) r.c.y = Math.max(r.c.y, n.y); } }
  bridge(x, z) { const n = this.w.roads.near(x, z, this.w.q); return n && n.bridge && n.d < n.R.half + 0.7 ? n : null; }
  wake(r) { const c = r.c; this.down(r, c.x, c.z, c.h, r.mode === 'wait' ? 0 : r.mode === 'skid' ? 14 : 24); c.gone = false; r.live = true; r.stuck = 0; r.lost = 0; r.x = c.x; r.z = c.z; }
  sleep(r) { r.live = false; r.c.gone = true; r.c.air = false; r.c.inWater = false; r.hop = 0; }

  /* ---------- One of them, really riding ---------- */
  ride(r, dt) {
    const c = r.c, { race, w } = this, P = r.pack, L = P.tour[r.leg], { J, S } = L, cmd = { steer: 0, throttle: 0, brake: false, response: 9, manual: true, use: false, trick: 0, turn: 0 };
    const buddy = r.mode === 'ride' && P.buddy > 0 && P.who && this.onLand(P.who);
    if (buddy) {
      // Actively seek out the player and ride alongside them in loose wingman formation
      const q = P.who, v = Math.max(0, c.speed), [back, lat] = WING[r.n % WING.length];
      const lead = q.speed > 8 ? 10 : 0, cs = Math.cos(q.h), sn = Math.sin(q.h);
      const tx = q.x + cs * (back + lead) - sn * lat, tz = q.z + sn * (back + lead) + cs * lat;
      const dist = hyp(tx - c.x, tz - c.z);
      let turn = wrap(Math.atan2(tz - c.z, tx - c.x) - c.h);
      // Smoothly steer around buildings, crater & water ahead
      let dodge = 0;
      const fx = Math.cos(c.h), fz = Math.sin(c.h);
      for (const B of w.near48(c.x + fx * 12, c.z + fz * 12)) {
        const bx = B.x - c.x, bz = B.z - c.z, on = bx * fx + bz * fz, side = bz * fx - bx * fz;
        const reach = Math.max(B.l, B.w) * 0.52 + 4.5;
        if (on > 0 && on < reach + 14 && Math.abs(side) < reach) dodge += side > 0 ? -0.9 : 0.9;
      }
      if (w.ground(c.x + fx * 16, c.z + fz * 16) < 0.3 || hyp(c.x + fx * 16 - CRATER.x, c.z + fz * 16 - CRATER.z) < CRATER.hole + 8) {
        const gL = w.ground(c.x + Math.cos(c.h - 0.8) * 18, c.z + Math.sin(c.h - 0.8) * 18);
        const gR = w.ground(c.x + Math.cos(c.h + 0.8) * 18, c.z + Math.sin(c.h + 0.8) * 18);
        dodge += gR > gL ? 1.1 : -1.1;
      }
      for (const V of race.traffic?.near(c.x, c.z, 36) || []) {
        const rx = V.x - c.x, rz = V.z - c.z, on = rx * fx + rz * fz;
        if (on > -2 && on < 28 && Math.abs(V.y - c.y) < 3.5 && Math.abs(rz * fx - rx * fz) < 5) dodge += rz * fx - rx * fz > 0 ? -0.8 : 0.8;
      }
      const pace = dist > 32 ? PACED + 8 : dist > 12 ? Math.max(16, q.speed + 6) : Math.max(q.speed * 0.95, dist > 5 ? 8 : 0);
      const most = clamp(pace * (1 - 0.45 * Math.min(1, Math.abs(turn))), 0, PACED + 8);
      cmd.steer = clamp(turn * 2.2 + dodge, -1, 1);
      cmd.throttle = dist < 6 && q.speed < 2 ? 0 : v < most ? 1 : 0.08;
      cmd.brake = (dist < 7 && q.speed < 2 && v > 2) || v > most + 5;
      cmd.response = 12;
    } else if (r.mode === 'ride') {
      // Along the way: the nearest place on it from here on, and a look at what comes after that
      let s = r.s, least = 1e9; for (let q = r.s; q <= Math.min(L.long, r.s + 10); q += 1) { const [x, z] = this.point(L, q), d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d < least) { least = d; s = q; } } r.s = s; const left = L.long - s, v = Math.max(0, c.speed), see = 7 + v * 0.42, flow = S || (left < 80 && this.flows(r, this.us)), last = !flow && left < see + 6, [px, pz, ph] = flow ? this.ahead(L, s + see) : this.point(L, s + see), [sx, sz] = S ? this.ring(r).map((v, i) => v + (i ? -Math.cos(ph) : Math.sin(ph)) * RING.r) : this.spot(r), near = hyp(sx - c.x, sz - c.z); // flow: over the jump, or into the circle, without stopping
      const wide = r.lane * clamp(left / 40, 0, 1), close = last || (S && left < 34), x = close ? sx : px - Math.sin(ph) * wide, z = close ? sz : pz + Math.cos(ph) * wide, turn = wrap(Math.atan2(z - c.z, x - c.x) - c.h), [, , h1] = this.ahead(L, s + 6), [, , h2] = this.ahead(L, s + 20 + v * 0.7), bend = Math.abs(wrap(h2 - h1)) + Math.abs(turn) * 0.6;
      // A race: whoever is behind has a little more in hand, the one in front looks round, and each has better and worse moments. Up close the one behind pulls out to go past
      if ((r.next -= dt) < 0) { r.next = 1.5 + Math.random() * 3; r.mood = Math.random() * 4 - 1.5; if (Math.random() < 0.5) r.side = (Math.random() - 0.5) * 5; } let push = r.mood, block = 99;
      for (const q of P.riders) if (q !== r && q.live) { const gap = q.k === r.k ? (q.mode === 'ride' ? q.s : L.long + 40) - s : q.k > r.k ? 60 : -60; push += clamp(gap / 14, -1, 1) * (gap > 0 ? 3.5 : 5); if (gap < -90 || q.k < r.k) push -= 6; if (gap > 0 && gap < 13 && q.mode === 'ride') { if (Math.abs(q.lane - r.lane) < 1.5) { r.side = q.lane > 0 ? q.lane - 2.6 : q.lane + 2.6; if (gap < 4.5) block = Math.max(5, q.c.speed - 1); } } if (q.k === r.k && q.mode === 'jump' && left < 30 && !S) { const d = (q.c.x - c.x) * J.c + (q.c.z - c.z) * J.sn; if (d > 0 && d < 10) block = Math.max(9, q.c.speed - 3); } } r.lane += clamp(r.side - r.lane, -3.2 * dt, 3.2 * dt);
      let most = Math.min(clamp((PACED + push) * (1 - 0.6 * bend), 8, PACED + 6), block); if (S) most = Math.min(most, Math.sqrt(RING.v ** 2 + 2 * 11 * Math.max(0, left - 12))); else if (!flow) most = Math.min(most, Math.sqrt(2 * 13 * Math.max(0, (last ? near : left) - 1)) + 1.5); if (P.slow) most = Math.min(most, P.slow > 1 ? 6 : 15);
      let aside = 0; for (const V of race.traffic?.near(c.x, c.z, 40) || []) { const rx = V.x - c.x, rz = V.z - c.z, cs = Math.cos(c.h), sn = Math.sin(c.h), on = rx * cs + rz * sn; if (on < -3 || Math.abs(V.y - c.y) > 3.5) continue; const ux = V.vx - c.vx, uz = V.vz - c.vz, t = clamp(-(rx * ux + rz * uz) / (ux * ux + uz * uz || 1), 0, 1.6); if (hyp(rx + ux * t, rz + uz * t) > 2.8 + V.D.l * 0.42) continue; if (Math.abs(Math.cos(V.h - c.h)) > 0.7) { aside = rz * cs - rx * sn > 0 ? -1 : 1; most = Math.min(most, 20); } else most = Math.min(most, 2.5); }
      cmd.steer = clamp(turn * 2.1 + aside, -1, 1); cmd.throttle = v < most ? 1 : 0.05; cmd.brake = v > most + 4; if (S ? near < 5 || left < 3 : last && (near < 2.5 || (near < 7 && (Math.abs(turn) > 1.2 || v < 1.5)))) { if (S) { this.spin(r); const [mx, mz] = r.mid; r.dir = (mz - c.z) * Math.cos(c.h) - (mx - c.x) * Math.sin(c.h) > 0 ? 1 : -1; } else r.mode = 'wait'; } else if (flow && !S && left < 4) { if (Math.abs(wrap(J.h - c.h)) < 1.1) this.go(r); else r.mode = 'wait'; }
    } else if (r.mode === 'wait') { // to a stand, and round to face the ramp
      cmd.brake = c.speed > 0.6; if (Math.abs(c.speed) < 4) { const turn = wrap(J.h - c.h); c.h = wrap(c.h + clamp(turn, -1, 1) * Math.min(1, dt * 2.4)); if (Math.abs(c.speed) < 0.7) { c.vx *= Math.exp(-6 * dt); c.vz *= Math.exp(-6 * dt); } }
    } else if (r.mode === 'skid') { // full lock and enough throttle to let the back go. The circle is steered to its place by opening it a little on one side, and now and then it goes the other way round
      const v = hyp(c.vx, c.vz), ux = v > 1 ? c.vx / v : Math.cos(c.h), uz = v > 1 ? c.vz / v : Math.sin(c.h), [mx, mz] = r.mid ||= this.ring(r); r.t += dt; if (r.t > r.flip) { r.dir = -r.dir; r.flip = r.t + 6 + Math.random() * 4; const x = c.x - uz * r.dir * RING.r - S.x, z = c.z + ux * r.dir * RING.r - S.z, k = Math.min(1, 8 / (hyp(x, z) || 1)); r.mid = [S.x + x * k, S.z + z * k]; }
      const dx = mx - (c.x - uz * r.dir * RING.r), dz = mz - (c.z + ux * r.dir * RING.r), out = hyp(mx - c.x, mz - c.z) > 22, turn = wrap(Math.atan2(mz - c.z, mx - c.x) - c.h); cmd.steer = out ? clamp(turn * 2.1, -1, 1) : r.dir * (1 - clamp((dx * ux + dz * uz) / 5, 0, 0.44)); /* never so far open that the back stops sliding */ cmd.throttle = v < RING.v ? 1 : 0.05; cmd.brake = v > RING.v + 7; cmd.response = 14;
    } else {
      const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn, a = (c.z - J.z) * J.c - (c.x - J.x) * J.sn - r.lane, off = wrap(J.h - Math.atan2(a, 16 + Math.max(0, c.speed) * 0.7) - c.h); cmd.steer = c.speed < 1 ? 0 : clamp(off * 2.2, -1, 1); cmd.throttle = c.speed < r.cap ? 1 : 0.12; cmd.brake = c.speed > r.cap + 3; cmd.response = 14; r.t += dt; if (!c.air && d < -2 && d > -90 && c.speed > 8 && c.speed < J.right) { const push = Math.min(11, (J.right ** 2 - c.speed ** 2) / (-2 * d)) * dt; c.vx += Math.cos(c.h) * push; c.vz += Math.sin(c.h) * push; }
      if (!c.air && !(c.flipT > 0) && d > J.gap + J.flat * 0.5 + 6) this.on(r);
    }
    if (r.hop > 0) { r.hop -= dt; cmd.use = r.hop < 0.1 && r.hop > 0; }
    if (!c.air) { c.acted = false; c.show = null; } else if (!c.acted && c.airT > 0.12 && r.mode === 'jump') { c.acted = true; cmd.trick = showOff(race.sky, c) || showOff(race.sky, c); } if (c.air) cmd.turn = showing(c);
    const was = c.air; step(w, race.sky, c, cmd, dt, race.traffic); c.tricked = null; c.flow = Math.min(c.flow, 1);
    if (!was && c.air && r.mode === 'jump') { const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn, v = hyp(c.vx, c.vz); if (d > -4 && d < 6 && (c.vx * J.c + c.vz * J.sn) / (v || 1) > 0.96) c.arc = { ...J, x: J.x - J.sn * r.lane, z: J.z + J.c * r.lane }; }
    if (c.felled) { race.news.push(...c.felled); c.felled = null; } c.leapt = false; c.inWater = !c.air && c.y < -0.25; if (c.inWater && !c.wasWet) c.entered = Math.max(c.entered, c.speed); c.wasWet = c.inWater;
    // Lost in the deep or the lava, or getting nowhere: back on the way, a little further along
    const deep = (c.y < RIDE.deep && c.under !== 'bridge') || (hyp(c.x - CRATER.x, c.z - CRATER.z) < CRATER.hole && c.y < CRATER.floor + 3), held = r.mode === 'wait' || c.air || c.flipT > 0 || (r.mode === 'ride' && P.slow > 1); if (hyp(c.x - r.x, c.z - r.z) > 3 || held) { r.x = c.x; r.z = c.z; r.stuck = 0; } else r.stuck += dt;
    if (deep || r.stuck > (buddy ? 3.4 : 2.6) || (r.mode === 'ride' && !buddy && this.astray(r)) || (r.mode === 'jump' && r.t > 16)) this.help(r);
  }
  astray(r) { const [x, z] = this.point(r.pack.tour[r.leg], r.s), d = hyp(r.c.x - x, r.c.z - z); if (d < 16) r.joined = true; if (d > (r.joined ? 75 : 190)) return true; const n = r.c.air ? null : this.bridge(x, z); return !!n && r.c.y < n.y - 8; } // or fallen off a bridge
  help(r) { this.helped = (this.helped || 0) + 1; if (r.mode === 'jump') this.on(r); else r.s = Math.min(r.pack.tour[r.leg].long, r.s + 9); const [x, z, h] = this.point(r.pack.tour[r.leg], r.s); this.down(r, x, z, h, 9); r.c.invuln = 1.2; r.x = x; r.z = z; r.stuck = 0; }

  /* ---------- With a friend: whoever was here first looks after them, the other one only sees them (together.js) ---------- */
  // Where everybody is, for the maps and for taking over. Six numbers each
  roll() { return this.riders.flatMap((r) => [Math.round(r.c.x), Math.round(r.c.z), r.c.h, r.leg, MODE.indexOf(r.mode), r.s]); }
  read(v) {
    if (v.length !== this.riders.length * 6 || !v.every(Number.isFinite)) return false; this.riders.forEach((r, k) => { const [x, z, h, leg, mode, s] = v.slice(k * 6, k * 6 + 6); const L = r.pack.tour[leg]; if (!L || !MODE[mode] || (mode > 0 && !L[mode === 3 ? 'S' : 'J']) || Math.abs(x) > 5000 || Math.abs(z) > 5000) return; r.leg = r.k = leg; r.mode = MODE[mode]; r.s = clamp(s, -400, 5000); if (r.c.gone) { r.c.x = x; r.c.z = z; r.c.h = h; } }); return true;
  }
  // The other one is looking after them from now on, or no longer
  leave(on) { if (on === this.remote) return; this.remote = on; for (const r of this.riders) { this.sleep(r); r.c.far = on; } if (!on) for (const P of this.packs) { P.held = P.off = P.spun = 0; const n = P.tour.length, most = Math.max(...P.riders.map((r) => r.k)); for (const r of P.riders) { if (most - r.k > n / 2) r.k += n; r.t = 0; r.flip = 99; r.mid = null; if (r.mode === 'jump') r.cap = J_CAP(P.tour[r.leg].J); } } }
}
const MODE = ['ride', 'wait', 'jump', 'skid']; // as a number, for a friend
// As fast as it takes and not much more, for a jump where that will do
const J_CAP = (J) => (J.try === 1 ? J.right + Math.random() * 7 : J.try === 3 ? J.right : 99);
