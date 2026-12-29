// Breakable scenery and track hazards: crates and stalls, the cow, the train,
// the rolling boulder, the falling tree and the beach toys. Pure logic.
import { locate, spot } from './track.js';
import { spinOut } from './sim.js';
import { body, near, reach } from './shape.js';
import { Balls } from './balls.js';
import { Hazards } from './hazards.js';

export { spot };
const TAU = Math.PI * 2;

// r: size, keep: speed kept after hitting it
export const SMASH = {
  crates: { r: 1.5, keep: 0.95 }, barrel: { r: 0.8, keep: 0.97 }, hay: { r: 1.4, keep: 0.88 },
  stall: { r: 2.1, keep: 0.9 }, cone: { r: 0.5, keep: 1 }, doors: { r: 0, keep: 0.96, wide: 6 }, barndoors: { r: 0, keep: 0.97, wide: 11 },
  snowman: { r: 1.5, keep: 0.94 }, castle: { r: 2.2, keep: 0.92 }, parasol: { r: 0.9, keep: 0.98 },
  sugar: { r: 1.6, keep: 0.94 }, blocks: { r: 1.7, keep: 0.94 }, berries: { r: 1.5, keep: 0.98 }, biscuits: { r: 1.5, keep: 0.94 }, hoops: { r: 1.1, keep: 0.99 }, toast: { r: 3, keep: 0.86 },
  soaps: { r: 1.6, keep: 0.94 }, suds: { r: 2, keep: 1 }, pearls: { r: 1.4, keep: 0.98 },
  tins: { r: 1.6, keep: 0.94 }, screws: { r: 1.3, keep: 0.98 }, corks: { r: 1.3, keep: 0.98 },
  rubbers: { r: 1.6, keep: 0.94 }, crayons: { r: 1.5, keep: 0.96 }, shavings: { r: 1.4, keep: 0.99 },
  gnome: { r: 1.4, keep: 0.94 }, golfballs: { r: 1.4, keep: 0.97 }, icecream: { r: 1.2, keep: 0.98 },
  maki: { r: 1.6, keep: 0.94 }, soy: { r: 1.2, keep: 0.96 }, ricepile: { r: 1.4, keep: 0.98 },
  picks: { r: 1.2, keep: 0.99 }, cups: { r: 1.5, keep: 0.96 }, records: { r: 1.6, keep: 0.95 },
  toadstool: { r: 1.4, keep: 0.96 }, plantpots: { r: 1.5, keep: 0.94 }, daisies: { r: 1.4, keep: 0.99 },
  targets: { r: 1.5, keep: 0.98 }, bulbs: { r: 1.3, keep: 0.98 }, tokens: { r: 1.5, keep: 0.96 },
  baubles: { r: 1.5, keep: 0.97 }, candy: { r: 1.4, keep: 0.96 }, chocs: { r: 1.5, keep: 0.95 },
  cubes: { r: 1.6, keep: 0.94 }, coins: { r: 1.5, keep: 0.96 }, nuts: { r: 1.2, keep: 0.99 },
  cupcakes: { r: 1.6, keep: 0.94 }, dolly: { r: 1.5, keep: 0.98 }, partycups: { r: 1.5, keep: 0.97 }, dominoes: { r: 1.2, keep: 0.98 }, dice: { r: 1.7, keep: 0.94 }, pegpeople: { r: 1.5, keep: 0.98 },
  cherries: { r: 1.4, keep: 0.98 }, crisps: { r: 1.5, keep: 0.98 }, draughts: { r: 1.6, keep: 0.95 }, socks: { r: 1.5, keep: 0.98 }, slippers: { r: 1.8, keep: 0.95 }, pies: { r: 1.6, keep: 0.97 }, shells: { r: 1.4, keep: 0.98 }, flags: { r: 1.3, keep: 0.98 },
  beakers: { r: 1.6, keep: 0.95 }, papers: { r: 1.9, keep: 0.96 }, dishes: { r: 1.5, keep: 0.98 },
};
const K0 = (kind) => SMASH[kind].wide; // doors stand square across the road
const BACK = 16; // seconds before broken things return, once nobody is near

class Train {
  constructor(T, D) {
    this.T = T; this.i = spot(T, D); this.D = D; this.len = 26; this.x = T.x[this.i]; this.y = T.y[this.i]; this.z = T.z[this.i];
    this.ax = T.nx[this.i]; this.az = T.nz[this.i]; this.reset();
  }
  reset() { this.t = this.D.period * 0.35; this.count = 0; }
  // Front of the train, measured from the middle of the road, t seconds from now
  front(t = 0) { return -this.D.reach - 4 + this.D.speed * ((this.t + t) % this.D.period); }
  blocked(t) { for (const q of [t - 0.5, t, t + 0.6]) { const f = this.front(Math.max(0, q)); if (f > -11 && f - this.len < 11) return true; } return false; }
  get running() { return this.front() - this.len < this.D.reach + 4; }
  get warning() { return this.blocked(0) || this.blocked(1.2) || this.blocked(2.6); }
  update(dt, cars, play) {
    this.t += dt; if (this.t >= this.D.period) { this.t -= this.D.period; this.count++; play.emit('horn', this, {}); }
    if (!this.running) return;
    const f = this.front();
    for (const c of cars) {
      c.trainT = Math.max(0, (c.trainT || 0) - dt);
      const dx = c.x - this.x, dz = c.z - this.z; if (Math.abs(dx) > 60 || Math.abs(dz) > 60 || Math.abs(c.y - this.y) > 3 || c.trainT || c.out) continue;
      const a = dx * this.ax + dz * this.az, p = dx * -this.az + dz * this.ax;
      const B = body(c), sp = p < 0 ? 1 : -1; if (Math.abs(p) > 1.7 + reach(B, -this.az * sp, this.ax * sp) || a > f + reach(B, -this.ax, -this.az) || a < f - this.len - reach(B, this.ax, this.az)) continue; // as soon as its bodywork touches
      const s = Math.sign(p) || 1; c.trainT = 1; c.air = true; c.y += 0.2; c.vy = 8;
      c.vx = this.ax * 17 + -this.az * s * 13; c.vz = this.az * 17 + this.ax * s * 13; c.hit = 22; spinOut(c, 1.4, 3); play.emit('train', c, { car: c.id });
    }
  }
}

// Something round that rolls across the road: a rock, an orange.
class Boulder {
  constructor(T, D, play) { this.T = T; this.D = D; this.play = play; this.i = spot(T, D); this.r = D.r || 2.4; this.speed = D.speed || 17; this.drop = 0; this.hint = { i: this.i }; this.reset(); }
  reset() { this.t = this.D.period * 0.4; this.on = false; this.hint.i = this.i; }
  update(dt, cars) {
    const { T, D, i, r } = this, total = D.from + D.to; this.t = (this.t + dt) % D.period; const d = this.t * this.speed;
    this.on = d < total; if (!this.on) return;
    const lat = D.side * (D.from - d), T_ = this.play; this.lat = lat; this.x = T.x[i] + T.nx[i] * lat; this.z = T.z[i] + T.nz[i] * lat;
    const base = T_.ground && Math.abs(lat) > 9.8 ? Math.max(T_.ground(this.x, this.z), Math.abs(lat) < 13 ? T.y[i] + 1.5 : T.dry ? -70 : -9) : T.wild[i] ? T.lay(this.x, this.z) : T.y[i];
    if (d < 1) this.drop = 0;
    if (T.dry && base < this.g - 4) { this.drop += 30 * dt; this.g -= this.drop * dt; } // off the edge of the table
    else this.g = this.g === undefined || d < 1 ? base : this.g + (base - this.g) * Math.min(1, dt * 9);
    this.size = Math.min(1, d / 5, (total - d) / 5); this.y = this.g + r * this.size + Math.abs(Math.sin((d / 11) * Math.PI)) * 1.5; this.roll = d / r;
    for (const c of cars) {
      const [px, pz, w] = near(c, this.x, this.z), dx = px - this.x, dz = pz - this.z, q = Math.hypot(dx, dz); if (q > r + w || Math.abs(this.y - c.y) > r + 1.2 || c.invuln || c.out || c.rockT > 0) { c.rockT = Math.max(0, (c.rockT || 0) - dt); continue; }
      c.rockT = 0.8; c.vx += -D.side * T.nx[i] * 13 + (dx / (q || 1)) * 7; c.vz += -D.side * T.nz[i] * 13 + (dz / (q || 1)) * 7; c.vx *= 0.7; c.vz *= 0.7; c.hit = 16; if (!c.air) { c.air = true; c.vy = 4.5; c.y += 0.1; } spinOut(c, 0.9, 2); T_.emit('rock', c, { car: c.id });
    }
  }
}

// Something tall that topples across half the road on the last lap: a tree, a cereal box.
// half: half its width along the road.
class Tree {
  constructor(T, D) { this.T = T; this.D = D; this.i = spot(T, D); this.len = D.len || 14.5; this.root = D.side * (D.root || 13); this.half = D.half || 1.6; this.reset(); }
  reset() { this.fall = 0; this.v = 0; this.state = 'up'; }
  update(dt, race, play) {
    const T = this.T, at = { x: T.x[this.i], y: T.y[this.i], z: T.z[this.i] };
    if (this.state === 'up') { const L = race.order?.[0]; if (L && !L.finished && L.lap === race.laps - 1) { const d = this.i - T.prog(L.i); if (d > 0 && d < 95) { this.state = 'falling'; play.emit('timber', at, {}); } } return; }
    if (this.state === 'falling') { this.v += (0.35 + this.fall * 2.6) * dt; this.fall += this.v * dt; const land = this.fall >= 1; if (land) { this.fall = 1; this.state = 'down'; play.emit('treedown', at, {}); } if (this.fall < (this.half > 5 ? 1 : 0.8)) return; if (land) this.squash(race, play); } // a big box flattens whoever is under it, so it only starts pushing cars once it is down
    const tip = this.root - this.D.side * this.len, R = this.half + 16;
    for (const c of race.cars) {
      const dx = c.x - T.x[this.i], dz = c.z - T.z[this.i]; if (Math.abs(dx) > R || Math.abs(dz) > R || Math.abs(c.y - at.y) > 2) continue;
      const a = dx * T.tx[this.i] + dz * T.tz[this.i], l = dx * T.nx[this.i] + dz * T.nz[this.i], B = body(c), sa = a < 0 ? 1 : -1, H = this.half + reach(B, T.tx[this.i] * sa, T.tz[this.i] * sa), wl = reach(B, T.nx[this.i], T.nz[this.i]), wh = reach(B, -T.nx[this.i], -T.nz[this.i]), lo = Math.min(this.root, tip) - wl, hi = Math.max(this.root, tip) + wh; if (Math.abs(a) > H || l < lo || l > hi) continue; // as far as its bodywork reaches
      const inn = this.D.side > 0 ? l - lo : hi - l, wide = this.D.side > 0 ? wl : wh; // how far in from the tip, and half the car's width that way
      // Clipping the end: pushed into the clear lane. So is a car with less than half of itself on the end, however it arrives, or one put back in the
      // middle of the road just short of it would be stopped by its own door and put back again before it had slid clear
      if (inn < Math.max(4, this.half * 0.4) && (inn < wide || inn < H - Math.abs(a) + (this.half > 5 ? 5 : 0))) {
        const o = -this.D.side, vl = (c.vx * T.nx[this.i] + c.vz * T.nz[this.i]) * o, out = Math.min(inn, 0.25 + inn * 12 * dt); c.x += T.nx[this.i] * o * out; c.z += T.nz[this.i] * o * out;
        if (vl < 0) { c.vx -= T.nx[this.i] * o * vl * 1.2; c.vz -= T.nz[this.i] * o * vl * 1.2; c.hit = Math.max(c.hit, -vl); } continue;
      }
      const s = Math.sign(a) || -1, v = c.vx * T.tx[this.i] + c.vz * T.tz[this.i], push = Math.min(H - Math.abs(a), 2.7); c.x += T.tx[this.i] * s * push; c.z += T.tz[this.i] * s * push;
      if (v * s < 0) { c.vx -= T.tx[this.i] * v * 1.35; c.vz -= T.tz[this.i] * v * 1.35; c.hit = Math.max(c.hit, Math.abs(v)); }
      // Slide towards the clear side so nobody is stuck behind it.
      c.vx -= T.nx[this.i] * this.D.side * 14 * dt; c.vz -= T.nz[this.i] * this.D.side * 14 * dt;
    }
  }
  // Anyone underneath when it lands is knocked out to the clear side.
  squash(race, play) {
    const { T, i, D } = this, tip = this.root - D.side * this.len;
    for (const c of race.cars) {
      const dx = c.x - T.x[i], dz = c.z - T.z[i], a = dx * T.tx[i] + dz * T.tz[i], l = dx * T.nx[i] + dz * T.nz[i];
      if (Math.abs(a) > this.half + 1 || (l - tip) * D.side < -1 || (l - this.root) * D.side > 0 || Math.abs(c.y - T.y[i]) > 3 || c.out) continue;
      c.x += T.nx[i] * (tip - D.side * 2.4 - l); c.z += T.nz[i] * (tip - D.side * 2.4 - l); c.vx *= 0.7; c.vz *= 0.7; c.hit = 14; spinOut(c, 0.8, 1); play.emit('squash', c, { car: c.id });
    }
  }
}

// A toaster: every so often it throws slices at the road, where they lie until
// somebody drives through them or they go stale.
class Toaster {
  constructor(T, D) {
    this.T = T; this.D = D; this.slices = D.spots.map((S) => { const i = spot(T, S); return { kind: 'toast', i, lat: S.lat, tx: T.x[i] + T.nx[i] * S.lat, ty: T.y[i], tz: T.z[i] + T.nz[i] * S.lat, late: S.late || 0, h: S.lat * 0.7 + i }; });
    this.reset();
  }
  reset() { this.t = this.D.period * 0.55; this.glow = 0; this.shots = 0; for (const s of this.slices) Object.assign(s, { state: 'in', f: 0, age: 0, x: this.D.x, y: this.D.y, z: this.D.z }); }
  update(dt, cars, race, play) {
    const { D } = this, FLY = 1.55, before = this.t; this.t = (this.t + dt) % D.period; this.glow = Math.min(1, this.t / (D.period - 2));
    if (this.t < before) { this.shots++; play.emit('pop', { x: D.x, y: D.y, z: D.z }, {}); for (const s of this.slices) Object.assign(s, { state: 'fly', f: -s.late / FLY, age: 0 }); }
    for (const s of this.slices) {
      if (s.state === 'fly') {
        s.f += dt / FLY; const f = Math.max(0, s.f); s.x = D.x + (s.tx - D.x) * f; s.z = D.z + (s.tz - D.z) * f; s.y = D.y + (s.ty - D.y) * f + 4 * 26 * f * (1 - f);
        if (s.f < 1) continue;
        s.state = 'lie'; s.x = s.tx; s.y = s.ty; s.z = s.tz; play.emit('toast', s, {});
        for (const c of cars) if (Math.hypot(c.x - s.x, c.z - s.z) < 3.2 && !c.air) { spinOut(c, 0.7, 1); c.hit = 10; this.eat(s, c, race, play); break; }
      } else if (s.state === 'lie') {
        s.age += dt; if (s.age > D.period - 4) { s.state = 'in'; continue; }
        for (const c of cars) if (!c.air && Math.hypot(c.x - s.x, c.z - s.z) < SMASH.toast.r && Math.hypot(c.vx, c.vz) > 4) { this.eat(s, c, race, play); break; }
      }
    }
  }
  eat(s, c, race, play) {
    s.state = 'in'; c.vx *= SMASH.toast.keep; c.vz *= SMASH.toast.keep; c.smashed++;
    play.emit('smash', s, { kind: 'toast', h: s.h, i: s.i, vx: c.vx, vz: c.vz, car: c.id });
  }
}

export class Things {
  constructor(play) {
    const T = (this.T = play.T), M = T.map; this.play = play; this.solid = [];
    this.props = (M.smash || []).flatMap((S) => Array.from({ length: S.n || 1 }, (_, k) => {
      const i = T.next(spot(T, S), Math.round(k * (S.gap || 3))), lat = S.lat;
      return { kind: S.kind, i, lat, x: T.x[i] + T.nx[i] * lat, y: T.wild[i] ? T.lay(T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat) : T.high(i, lat), z: T.z[i] + T.nz[i] * lat, h: Math.atan2(T.tz[i], T.tx[i]) + (K0(S.kind) || S.kind === 'stall' ? 0 : (k * 1.7) % 0.7 - 0.35), side: Math.sign(lat) || 1, t: 0 };
    }));
    this.cow = M.cow ? { i: spot(T, M.cow), t: 0, lat: 0, x: 0, y: 0, z: 0, h: 0, moo: 0 } : null;
    this.train = M.train ? new Train(T, M.train) : null; this.boulder = M.boulder ? new Boulder(T, M.boulder, play) : null; this.tree = M.tree ? new Tree(T, M.tree) : null; this.toaster = M.toaster ? new Toaster(T, M.toaster) : null;
    this.sticky = T.spills.filter((S) => S.surf === 'syrup').map((S) => { let i = 0, d = 1e9; for (let k = 0; k < T.n; k++) { const q = Math.hypot(T.x[k] - S.x, T.z[k] - S.z); if (q < d) { d = q; i = k; } } return { i, lat: (S.x - T.x[i]) * T.nx[i] + (S.z - T.z[i]) * T.nz[i], w: Math.min(S.rx, S.rz) * 0.9 }; });
    this.toys = (M.toys || []).map((S) => { const i = spot(T, S); return { kind: S.kind, r: S.r || (S.kind === 'ball' ? 2 : 2.1), hi: i, hx: T.x[i] + T.nx[i] * S.lat, hz: T.z[i] + T.nz[i] * S.lat }; });
    this.soft = T.solids.filter((S) => S.soft); this.balls = M.balls ? new Balls(T, M.balls, play) : null; this.hazards = M.hazards ? new Hazards(T, M.hazards, play) : null;
    for (const H of M.herds || []) play.herd(H);
    this.reset();
  }
  reset() {
    for (const p of this.props) p.t = 0;
    for (const b of this.toys) Object.assign(b, { x: b.hx, z: b.hz, y: this.T.y[b.hi], vx: 0, vy: 0, vz: 0, i: b.hi, idle: 0, spin: 0, by: -1 });
    for (const S of this.soft) S.flatT = 0; this.train?.reset(); this.boulder?.reset(); this.tree?.reset(); this.toaster?.reset(); this.balls?.reset(); this.hazards?.reset(); if (this.cow) { this.cow.t = 0; this.cow.moo = 0; }
  }
  update(dt, race) {
    const { T, play } = this, cars = race.cars;
    // Breakables. A car breaks one a step: its bodywork can reach two in a row at once, and each is a hit of its own
    let busy = 0;
    for (const p of this.props) {
      if (p.t > 0) { p.t -= dt; if (p.t <= 0 && cars.some((c) => Math.abs(c.x - p.x) < 60 && Math.abs(c.z - p.z) < 60)) p.t = 1; continue; }
      const K = SMASH[p.kind];
      for (let k = 0; k < cars.length; k++) {
        const c = cars[k]; if ((busy >> k) & 1 || Math.abs(c.x - p.x) > 12 || Math.abs(c.z - p.z) > 12 || c.y - p.y > 2.4 || p.y - c.y > 1.5) continue; const [qx, qz, w] = near(c, p.x, p.z), dx = qx - p.x, dz = qz - p.z; // it goes as the bodywork reaches it, not when the middle of the car does
        const v = Math.hypot(c.vx, c.vz), hit = K.wide ? Math.abs(dx * T.tx[p.i] + dz * T.tz[p.i]) < 1.1 + w && Math.abs(dx * T.nx[p.i] + dz * T.nz[p.i]) < K.wide : dx * dx + dz * dz < (K.r + w) ** 2;
        if (!hit || v < 2) continue;
        p.t = BACK; busy |= 1 << k; if (c.size < 1.35) { c.vx *= K.keep; c.vz *= K.keep; } c.smashed++;
        play.emit('smash', p, { kind: p.kind, h: p.h, vx: c.vx, vz: c.vz, car: c.id }); break;
      }
    }
    // Hitting a fence or tyre wall hard knocks bits off it.
    for (const c of cars) if (c.scrape) { const { i, side, v } = c.scrape; c.scrape = null; if (v > 5 && (T.edge[i] === 'fence' || T.edge[i] === 'tyres')) { const o = side * (T.limit[i] + 1); play.emit('smash', { x: T.x[i] + T.nx[i] * o, y: T.y[i], z: T.z[i] + T.nz[i] * o }, { kind: T.edge[i], i, side, vx: c.vx * 0.5 + T.nx[i] * side * v, vz: c.vz * 0.5 + T.nz[i] * side * v, car: c.id }); } }
    // The cow does not move for anyone.
    if (this.cow) {
      const C = this.cow, i = C.i; C.t += dt; C.moo = Math.max(0, C.moo - dt); const a = C.t * 0.16; C.lat = Math.sin(a) * 4.6; C.x = T.x[i] + T.nx[i] * C.lat; C.z = T.z[i] + T.nz[i] * C.lat; C.y = T.y[i]; C.h = Math.atan2(T.nz[i], T.nx[i]) + (Math.cos(a) < 0 ? Math.PI : 0);
      for (const c of cars) {
        if (Math.abs(c.x - C.x) > 9 || Math.abs(c.z - C.z) > 9 || Math.abs(c.y - C.y) > 2) continue; const [px, pz, w] = near(c, C.x, C.z), dx = px - C.x, dz = pz - C.z, d = Math.hypot(dx, dz), R = 1.8 + w; if (d > R) continue; // the cow is 1.8 round
        const ux = dx / (d || 1), uz = dz / (d || 1), vn = c.vx * ux + c.vz * uz; c.x += ux * (R - d); c.z += uz * (R - d);
        if (vn < 0) { c.vx -= ux * vn * 1.5; c.vz -= uz * vn * 1.5; c.hit = Math.max(c.hit, -vn); if (vn < -4 && !C.moo) { C.moo = 1.6; play.emit('moo', C, { car: c.id }); } }
        c.vx += -uz * 5 * dt * (c.lat < C.lat ? 1 : -1); c.vz += ux * 5 * dt * (c.lat < C.lat ? 1 : -1);
      }
    }
    for (const S of this.soft) if (S.flatT > 0) S.flatT = Math.max(0, S.flatT - dt); this.train?.update(dt, cars, play); this.boulder?.update(dt, cars); this.tree?.update(dt, race, play); this.toaster?.update(dt, cars, race, play); this.balls?.update(dt, race); this.hazards?.update(dt, race);
    for (const b of this.toys) this.toy(b, cars, dt);
    // What computer drivers should steer round
    this.solid.length = 0; const S = this.solid;
    if (this.cow) S.push({ i: this.cow.i, lat: this.cow.lat, w: 1.9 });
    if (this.boulder?.on && Math.abs(this.boulder.lat) < 11) S.push({ i: this.boulder.i, lat: this.boulder.lat, w: this.boulder.r * 0.67 });
    if (this.tree && this.tree.state !== 'up') { const R = this.tree, n = Math.ceil(R.half / 5) - 1; for (let k = -n; k <= n; k++) S.push({ i: T.next(R.i, k * 5), lat: R.root - R.D.side * R.len / 2, w: R.len / 2 + (R.half > 5 ? 2.4 : 0) }); }
    S.push(...this.sticky); this.balls?.solid(S); this.hazards?.solid(S);
  }
  toy(b, cars, dt) {
    const { T, play } = this, ball = b.kind === 'ball', far = Math.hypot(b.x - b.hx, b.z - b.hz);
    for (const c of cars) {
      if (Math.abs(b.x - c.x) > b.r + 7 || Math.abs(b.z - c.z) > b.r + 7 || Math.abs(b.y - c.y) > 3 || c.invuln) continue; const [px, pz, w] = near(c, b.x, b.z), dx = b.x - px, dz = b.z - pz, d = Math.hypot(dx, dz), R = b.r + w; if (d > R) continue;
      const ux = dx / (d || 1), uz = dz / (d || 1), rel = (c.vx - b.vx) * ux + (c.vz - b.vz) * uz; b.x += ux * (R - d); b.z += uz * (R - d);
      if (rel <= 0) continue;
      const own = -(b.vx * ux + b.vz * uz); // how fast the toy itself was coming in
      if (own > 9 && b.by !== c.id) { c.vx += -ux * own * 0.45; c.vz += -uz * own * 0.45; if (own > 15) spinOut(c, 0.6, 1); play.emit('boing', b, { car: c.id, by: b.by, v: own }); } else play.emit('boing', b, { car: c.id, v: rel });
      b.vx += ux * rel * 1.65; b.vz += uz * rel * 1.65; if (ball) b.vy = Math.max(b.vy, Math.min(9, rel * 0.3)); b.by = c.id; b.idle = 0; c.vx *= 0.975; c.vz *= 0.975;
    }
    const v = Math.hypot(b.vx, b.vz); if (v < 0.05 && !b.vy && far < 1 && T.sea.y < -900) return; // afloat, it goes up and down with the water
    const k = Math.exp(-(ball ? 0.55 : 1.1) * dt); b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.spin += (v / b.r) * dt; b.i = locate(T, b.x, b.z, b.i);
    const lat = (b.x - T.x[b.i]) * T.nx[b.i] + (b.z - T.z[b.i]) * T.nz[b.i], over = Math.abs(lat) - 13, g = Math.max(T.dry ? -999 : -0.25, play.ground ? play.ground(b.x, b.z) : T.y[b.i]);
    if (over > 0) { b.vx -= T.nx[b.i] * Math.sign(lat) * over * 6 * dt; b.vz -= T.nz[b.i] * Math.sign(lat) * over * 6 * dt; }
    b.vy -= (ball ? 13 : 24) * dt; b.y += b.vy * dt; if (b.y < g) { b.y = g; b.vy = b.vy < -2 && ball ? -b.vy * 0.62 : 0; }
    if (v < 1.5 || far > 70) b.idle += dt; // drift back to where they started once everyone has gone
    if (b.idle > 9 && !cars.some((c) => Math.abs(c.x - b.x) < 55 && Math.abs(c.z - b.z) < 55)) Object.assign(b, { x: b.hx, z: b.hz, y: T.y[b.hi], vx: 0, vy: 0, vz: 0, i: b.hi, idle: 0, by: -1 });
  }
}
export { TAU };
