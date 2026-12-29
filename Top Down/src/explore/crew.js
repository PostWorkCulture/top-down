// The others out on the island: a few riders who go round from jump to jump in small groups, for you to ride with. They meet at the start of a run-up,
// wait for you if you are about, go over one after another and ride on to the next. They ride by the same rules as you (step() in ride.js). Far from
// everybody they are only moved along their way, which costs nothing. The ways between the jumps are worked out beforehand, see tools/tours.mjs. Pure logic.
import { DRIVERS, DOTS, OWNER, makeCar } from '../sim.js';
import { GARAGE, touch } from '../shape.js';
import { showOff, showing } from '../tricks.js';
import { CRATER, clamp } from './land.js';
import { RIDE, setDown, step } from './ride.js';
import { TOURS } from './tours.js';

// Who rides where. styles: what they are on, see STYLES. The first lot waits beside you when you start
export const CREW = [
  { id: 'town', tour: ['rush', 'boot', 'nine', 'bus', 'sweep'], styles: [14, 15, 17] },
  { id: 'farm', tour: ['barn', 'reaper', 'wind', 'church', 'hay'], styles: [16, 20] },
  { id: 'west', tour: ['dig', 'contra', 'drop', 'split', 'tree'], styles: [18, 19] },
  { id: 'canyon', tour: ['gap', 'prick', 'table', 'fuel'], styles: [21, 13] },
];
export const NEAR = 300, GONE = 360; // this close to somebody they really ride, and beyond this they no longer do
const KIN = 45, FAR = 60, MATE = 12; // you ride with them from this close. This far behind, they slow down for you. And for how many seconds they remember you
const PACED = 33, COAST = 22; // how fast they go across country, and how fast they are moved along when nobody is near
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, SLOT = [[8, 4.6], [6, -4.8], [0, 6], [-2, -6]]; // where each waits: metres on from the start of the run-up, and to the side. The middle is left free for you

// Two bikes are never in the same place. share: how much of it the first one gives way
export function nudge(p, q, share = 0.5) {
  if (Math.abs(p.y - q.y) > 1.6 || Math.abs(p.x - q.x) > 9 || Math.abs(p.z - q.z) > 9) return; const hit = touch(p, q); if (!hit) return; const [nx, nz, deep] = hit, d = Math.min(deep, 1), e = 1 - share; p.x -= nx * d * share; p.z -= nz * d * share; q.x += nx * d * e; q.z += nz * d * e;
  const into = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (into <= 0) return; p.vx -= nx * into * 0.7 * share * 1.4; p.vz -= nz * into * 0.7 * share * 1.4; q.vx += nx * into * 0.7 * e * 1.4; q.vz += nz * into * 0.7 * e * 1.4; if (into > 3) for (const c of [p, q]) c.hit = Math.max(c.hit, Math.min(16, into * 0.6)); // a knock, and nobody comes off for it
}

export class Crew {
  constructor(race, first) {
    this.race = race; this.w = race.w; this.riders = []; this.remote = false; this.t = 0; this.met = false; let id = first;
    this.packs = CREW.map((P) => {
      const tour = P.tour.map((j, k) => { const J = this.w.jumps.find((q) => q.id === j), l = TOURS[P.id][k], n = l.length / 2, x = l.filter((_, i) => !(i % 2)), z = l.filter((_, i) => i % 2), s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + hyp(x[i] - x[i - 1], z[i] - z[i - 1])); return { J, x, z, s, n, long: s[n - 1] }; }), pack = { id: P.id, tour, at: 0, kin: 0, held: 0, slow: 0, off: 0, riders: [] };
      for (const home of P.styles) { const c = Object.assign(makeCar(OWNER[home]), { id, who: OWNER[home], name: DRIVERS[OWNER[home]].name, called: DRIVERS[OWNER[home]].name, style: home, color: DOTS[home], gone: true, far: false }); id++; const r = { c, home, pack, n: pack.riders.length, leg: 0, mode: 'wait', s: 0, live: false, lane: 0, stuck: 0, hop: 0, t: 0 }; pack.riders.push(r); this.riders.push(r); } return pack;
    });
    this.packs.forEach((P, k) => { P.at = k ? 1 : 0; for (const r of P.riders) { r.leg = P.at; r.mode = 'wait'; this.lay(r); } }); this.dress();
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
  // Where it is when it is only moved along
  lay(r) { const { J } = r.pack.tour[r.leg], c = r.c, [x, z, h] = r.mode === 'wait' ? this.spot(r) : r.mode === 'ride' ? this.point(r.pack.tour[r.leg], r.s) : [J.x + J.c * r.s, J.z + J.sn * r.s, J.h]; c.x = x; c.z = z; c.h = h; }
  on(r) { r.leg = (r.leg + 1) % r.pack.tour.length; r.mode = 'ride'; r.s = 0; r.stuck = 0; r.joined = false; r.lane = (Math.random() - 0.5) * 5; }

  /* ---------- Everybody, once a frame. dt: seconds in the game ---------- */
  update(dt) {
    this.t += dt; const { race } = this; if (this.remote) { race.pal.ride(dt); for (const F of race.pal.others) F.meet(race.player); if (!this.met && this.riders.some((r) => !r.c.gone && hyp(r.c.x - race.player.x, r.c.z - race.player.z) < KIN)) { this.met = true; race.news.push({ type: 'crew' }); } return; }
    const us = race.all.slice(0, 2).filter((c) => !c.gone);
    for (const P of this.packs) this.lead(P, us, dt);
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
    if (near < KIN) { P.kin = MATE; if (!this.met && who === this.race.player && P.riders.some((r) => r.live)) { this.met = true; this.race.news.push({ type: 'crew' }); } } else P.kin = Math.max(0, P.kin - dt); P.slow = P.kin > 0 && near > FAR ? (near > 130 ? 2 : 1) : 0;
    const wait = P.riders.filter((r) => r.mode === 'wait' && r.leg === P.at); if (!wait.length) { P.held = 0; if (!P.riders.some((r) => r.leg === P.at)) P.at = (P.at + 1) % P.tour.length; return; }
    if (P.off > 0) { P.off -= dt; return; } // the next one goes when the one before is well on its way
    if (!P.going) { P.held += dt; const all = wait.length === P.riders.length, { J } = P.tour[P.at], ahead = who && (who.x - J.x) * J.c + (who.z - J.z) * J.sn > 20 - J.run && near < 90 && who.speed > 12; // you go first: they follow
      const ready = P.kin > 0 ? near < 40 ? P.held > 1.5 && (hyp(who.vx, who.vz) > 3 || P.held > 9) : P.held > 16 : P.held > 2.5; if (!ahead && !(all ? ready : P.held > 24)) return; P.going = true; }
    if (P.off > -6 && this.crossing(P.tour[P.at].J)) { P.off -= dt; return; } const r = wait[0]; r.mode = 'jump'; r.stuck = 0; r.t = 0; r.cap = J_CAP(P.tour[P.at].J); r.lane = [0, 1.8, -1.8][r.n % 3]; P.off = 1.15 + Math.random() * 0.5; if (wait.length === 1) { P.going = false; P.held = 0; }
  }
  // Is a car about to cross the run-up?
  crossing(J) { const m = J.run / 2; for (const V of this.race.traffic?.near(J.x - J.c * m, J.z - J.sn * m, m + 30) || []) { const dx = V.x - J.x, dz = V.z - J.z, d = dx * J.c + dz * J.sn, a = dz * J.c - dx * J.sn, v = V.vz * J.c - V.vx * J.sn; if (d > 3 - J.run && d < 3 && (Math.abs(a) < 7 || (a * v < 0 && Math.abs(a / v) < 3.2))) return true; } return false; }
  // You made one while they were looking: up they go
  cheer(p = this.race.player) { let k = 0; for (const r of this.riders) if (r.live && r.mode !== 'jump' && hyp(r.c.x - p.x, r.c.z - p.z) < 130) r.hop = 0.25 + 0.22 * k++; }

  /* ---------- Nobody near ---------- */
  coast(r, dt) {
    const L = r.pack.tour[r.leg]; if (r.mode === 'wait') return this.lay(r); r.s += COAST * dt; if (r.mode === 'ride' && r.s >= L.long) r.mode = 'wait'; if (r.mode === 'jump') { if (r.t === 0) { r.s = 6 - L.J.run; r.t = 1; } if (r.s > L.J.gap + L.J.flat + 40) this.on(r); } this.lay(r);
  }
  // Can it start riding here: on the ground, and not on top of somebody
  free(r) { const { J } = r.pack.tour[r.leg]; if (r.mode === 'jump' && r.s > -J.len - 30) return false; const c = r.c; return !this.riders.some((q) => q !== r && q.live && hyp(q.c.x - c.x, q.c.z - c.z) < 4); }
  wake(r) { const c = r.c; if (r.mode === 'jump' && r.t === 0) r.s = -r.pack.tour[r.leg].J.run; setDown(this.w, c, c.x, c.z, c.h, r.mode === 'wait' ? 0 : 18); c.gone = false; r.live = true; r.stuck = 0; r.lost = 0; r.x = c.x; r.z = c.z; }
  sleep(r) { r.live = false; r.c.gone = true; r.c.air = false; r.c.inWater = false; r.hop = 0; }

  /* ---------- One of them, really riding ---------- */
  ride(r, dt) {
    const c = r.c, { race, w } = this, P = r.pack, L = P.tour[r.leg], { J } = L, cmd = { steer: 0, throttle: 0, brake: false, response: 9, manual: true, use: false, trick: 0, turn: 0 };
    if (r.mode === 'ride') {
      // Along the way: the nearest place on it from here on, and a look at what comes after that
      let s = r.s, least = 1e9; for (let q = r.s; q <= Math.min(L.long, r.s + 10); q += 1) { const [x, z] = this.point(L, q), d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d < least) { least = d; s = q; } } r.s = s; const left = L.long - s, v = Math.max(0, c.speed), see = 7 + v * 0.42, last = left < see + 6, [px, pz, ph] = this.point(L, s + see), [sx, sz] = this.spot(r), near = hyp(sx - c.x, sz - c.z);
      const wide = r.lane * clamp(left / 40, 0, 1), x = last ? sx : px - Math.sin(ph) * wide, z = last ? sz : pz + Math.cos(ph) * wide, turn = wrap(Math.atan2(z - c.z, x - c.x) - c.h), [, , h1] = this.point(L, s + 6), [, , h2] = this.point(L, s + 20 + v * 0.7), bend = Math.abs(wrap(h2 - h1)) + Math.abs(turn) * 0.6;
      let most = clamp(PACED - 21 * bend, 8, PACED); most = Math.min(most, Math.sqrt(2 * 13 * Math.max(0, (last ? near : left) - 1)) + 1.5); if (P.slow) most = Math.min(most, P.slow > 1 ? 6 : 15); for (const q of P.riders) if (q !== r && q.live && q.mode === 'ride' && q.leg === r.leg) { const gap = q.s - r.s; if (gap > 0 && gap < 11) most = Math.min(most, Math.max(5, q.c.speed - 1)); }
      let aside = 0; for (const V of race.traffic?.near(c.x, c.z, 40) || []) { const rx = V.x - c.x, rz = V.z - c.z, cs = Math.cos(c.h), sn = Math.sin(c.h), on = rx * cs + rz * sn; if (on < -3 || Math.abs(V.y - c.y) > 3.5) continue; const ux = V.vx - c.vx, uz = V.vz - c.vz, t = clamp(-(rx * ux + rz * uz) / (ux * ux + uz * uz || 1), 0, 1.6); if (hyp(rx + ux * t, rz + uz * t) > 2.8 + V.D.l * 0.42) continue; if (Math.abs(Math.cos(V.h - c.h)) > 0.7) { aside = rz * cs - rx * sn > 0 ? -1 : 1; most = Math.min(most, 20); } else most = Math.min(most, 2.5); }
      cmd.steer = clamp(turn * 2.1 + aside, -1, 1); cmd.throttle = v < most ? 1 : 0.05; cmd.brake = v > most + 4; if (last && (near < 2.5 || (near < 7 && (Math.abs(turn) > 1.2 || v < 1.5)))) r.mode = 'wait';
    } else if (r.mode === 'wait') { // to a stand, and round to face the ramp
      cmd.brake = c.speed > 0.6; if (Math.abs(c.speed) < 4) { const turn = wrap(J.h - c.h); c.h = wrap(c.h + clamp(turn, -1, 1) * Math.min(1, dt * 2.4)); if (Math.abs(c.speed) < 0.7) { c.vx *= Math.exp(-6 * dt); c.vz *= Math.exp(-6 * dt); } }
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
    if (deep || r.stuck > 2.6 || (r.mode === 'ride' && this.astray(r)) || (r.mode === 'jump' && r.t > 16)) this.help(r);
  }
  astray(r) { const [x, z] = this.point(r.pack.tour[r.leg], r.s), d = hyp(r.c.x - x, r.c.z - z); if (d < 16) r.joined = true; return d > (r.joined ? 75 : 190); }
  help(r) { this.helped = (this.helped || 0) + 1; if (r.mode === 'jump') this.on(r); else r.s = Math.min(r.pack.tour[r.leg].long, r.s + 9); const [x, z, h] = this.point(r.pack.tour[r.leg], r.s); setDown(this.w, r.c, x, z, h, 9); r.c.invuln = 1.2; r.x = x; r.z = z; r.stuck = 0; }

  /* ---------- With a friend: whoever was here first looks after them, the other one only sees them (together.js) ---------- */
  // Where everybody is, for the maps and for taking over. Six numbers each
  roll() { const MODE = ['ride', 'wait', 'jump']; return this.riders.flatMap((r) => [Math.round(r.c.x), Math.round(r.c.z), r.c.h, r.leg, MODE.indexOf(r.mode), r.s]); }
  read(v) {
    const MODE = ['ride', 'wait', 'jump']; if (v.length !== this.riders.length * 6 || !v.every(Number.isFinite)) return false; this.riders.forEach((r, k) => { const [x, z, h, leg, mode, s] = v.slice(k * 6, k * 6 + 6); if (!r.pack.tour[leg] || !MODE[mode] || Math.abs(x) > 5000 || Math.abs(z) > 5000) return; r.leg = leg; r.mode = MODE[mode]; r.s = clamp(s, -400, 5000); if (r.c.gone) { r.c.x = x; r.c.z = z; r.c.h = h; } }); return true;
  }
  // The other one is looking after them from now on, or no longer
  leave(on) { if (on === this.remote) return; this.remote = on; for (const r of this.riders) { this.sleep(r); r.c.far = on; } if (!on) for (const P of this.packs) { P.at = P.riders[0].leg; P.going = false; P.held = P.off = 0; } }
}
// As fast as it takes and not much more, for a jump where that will do
const J_CAP = (J) => (J.try === 1 ? J.right + Math.random() * 7 : J.try === 3 ? J.right : 99);
