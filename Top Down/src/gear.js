// Pickups, rockets, shields and the fast ground raked across the road. Pure logic, no drawing.
//   Map data:  pickups: [{ u, lat }, { route, at }]        each is a pair, one on either side of the road; lat is how far from the middle
//              boosts:  [{ u }, { route, at }]             fast ground: arrow shaped grooves right across the road, which push you on for as long as you are on them. lat is only for one on open ground
import { rollOver, shielded } from './crash.js';
import { spinOut } from './sim.js';
import { spot } from './things.js';

// Every pickup looks the same, and which of these you get is only decided as you take it.
export const ORDER = ['shock', 'rocket', 'oil', 'shield', 'turbo'];
const BEST = ['turbo', 'turbo', 'rocket', 'shield']; // side roads are worth the risk, so what waits there is always a good one
export const GEAR = {
  back: 4.5, reach: 2.9, // seconds until a pickup returns, and how close counts
  pad: { long: 10, side: 1.2, open: 7, boost: 1.1, push: 15 }, // long: half its length. side: how far past where a car can be it goes, so it reaches the sides of the road. open: half its width where there is no road. push: how hard, for as long as you are on it, and then the boost runs on
  rocket: { speed: 68, life: 3.2, reach: 2.7, see: 130 },
  shield: 10, turbo: 2.6, // seconds
};

// Where the two of a pair are: one each side of the middle, with room for a car to go between them, so you have to choose. A side road is only wide enough to have them
// just off the middle. A pickup far out on open ground is for whoever goes that way round the big thing in the middle, and there they are one each side of that way
const APART = 5;
function pairOf(T, i, lat = 0) {
  if (i >= T.n) { const l = Math.min(2, T.limit[i] - 2.2); return [-l, l]; }
  if (T.wild[i] && Math.abs(lat) > 14) return [lat - APART, lat + APART];
  const l = Math.min(Math.max(APART, Math.abs(lat)), T.limit[i] - 1.9); return [-l, l];
}
export class Gear {
  constructor(play) {
    const T = play.T, at = (S) => { const i = spot(T, S), lat = S.lat || 0; return { i, lat, x: T.x[i] + T.nx[i] * lat, y: T.wild[i] ? T.lay(T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat) : T.high(i, lat), z: T.z[i] + T.nz[i] * lat }; };
    this.play = play; this.T = T; this.rockets = []; this.shots = 0;
    this.boxes = (T.map.pickups || []).flatMap((S, pair) => pairOf(T, spot(T, S), S.lat).map((lat) => ({ ...at({ ...S, lat }), side: S.route !== undefined, pair, t: 0 })));
    this.pads = (T.map.boosts || []).map((S) => { const i = spot(T, S), wild = T.wild[i] > 0; return { ...at({ ...S, lat: wild ? S.lat : 0 }), wide: (j) => (wild ? GEAR.pad.open : T.limit[j] + (i < T.n ? GEAR.pad.side : 0)), hit: 0 }; });
  }
  reset() { this.rockets.length = 0; for (const b of this.boxes) b.t = 0; }

  // Never the same thing twice running. Alone against the clock there is nobody to fight, so it is always a boost, and every lap can be the same.
  draw(b, c, race) { if (race.solo) return 'turbo'; const from = (b.side ? BEST : ORDER).filter((k) => k !== c.lastItem); return from[Math.floor(Math.random() * from.length)]; }

  update(dt, race) {
    const { cars } = race, { play } = this; this.cars = cars;
    for (const b of this.boxes) {
      if (b.t > 0) { b.t -= dt; continue; }
      for (const c of cars) if (!c.out && !c.far && Math.abs(c.x - b.x) < GEAR.reach && Math.abs(c.z - b.z) < GEAR.reach && Math.abs(c.y - b.y) < 2.2 && !c.item) { // one pickup at a time
        b.t = GEAR.back; c.item = c.lastItem = this.draw(b, c, race); c.itemT = 0; play.emit('pickup', b, { kind: c.item, car: c.id });
        break;
      }
    }
    for (const c of cars) {
      c.guard = Math.max(0, c.guard - dt); c.shield = Math.max(0, c.shield - dt); c.padT = Math.max(0, (c.padT || 0) - dt);
      if (c.fire === 'turbo') { c.fire = null; c.boost = Math.max(c.boost, GEAR.turbo); c.zoom = GEAR.turbo; play.emit('zoom', c, { car: c.id }); }
      if (c.fire === 'rocket') { c.fire = null; this.launch(c, cars); }
      if (c.fire === 'shield') { c.fire = null; c.shield = GEAR.shield; play.emit('shield', c, { car: c.id }); }
      if (c.popped) { c.popped = false; play.emit('pop-shield', c, { car: c.id }); }
    }
    this.fast(dt, cars); this.fly(dt, cars);
  }

  fast(dt, cars) {
    const { T } = this, P = GEAR.pad;
    for (const p of this.pads) for (const c of cars) {
      if (c.air || Math.abs(c.y - p.y) > 4) continue;
      const dx = c.x - p.x, dz = c.z - p.z; if (Math.abs(dx * T.tx[p.i] + dz * T.tz[p.i]) > P.long || Math.abs(dx * T.nx[p.i] + dz * T.nz[p.i]) > p.wide(c.i) + 0.5) continue;
      c.vx += T.tx[c.i] * P.push * dt; c.vz += T.tz[c.i] * P.push * dt; c.boost = Math.max(c.boost, P.boost); if (!c.padT) { p.hit++; this.play.emit('pad', c, { car: c.id }); } c.padT = 0.6;
    }
  }

  // The nearest car up the road that a rocket could chase.
  prey(c, cars, reach = GEAR.rocket.see) {
    let best = null, near = reach;
    for (const o of cars) if (o !== c && !o.out) { const d = this.T.ahead(c.i, o.i); if (d > 3 && d < near) { near = d; best = o; } }
    return best;
  }
  launch(c, cars, p = this.prey(c, cars)) {
    this.shots++;
    this.rockets.push({ id: this.shots, owner: c.id, target: p, i: c.i, over: 3, lat: c.lat, x: c.x, y: c.y + 1, z: c.z, h: c.h, t: 0, puff: 0 }); this.play.emit('rocket', c, { car: c.id });
  }
  // Rockets follow the road, so they take corners, and drift over to their target's side of it.
  fly(dt, cars) {
    const { T, play } = this, R = GEAR.rocket;
    for (const r of this.rockets) {
      r.t += dt; const p = r.target, road = p ? T.path[p.i] : -1;
      if (T.path[r.i] >= 0 && road !== T.path[r.i] && r.i === T.branches[T.path[r.i]].start) r.target = null;
      r.over += (R.speed * dt) / T.step; const n = Math.floor(r.over); r.over -= n; if (n) r.i = T.next(r.i, n, road);
      const close = p ? T.ahead(r.i, p.i) : 1e9, lim = T.limit[r.i] - 1; r.lat += ((p && close < 60 ? p.lat : r.lat * 0.98) - r.lat) * Math.min(1, dt * 7); r.lat = Math.max(-lim, Math.min(lim, r.lat));
      const x = T.x[r.i] + T.tx[r.i] * r.over + T.nx[r.i] * r.lat, z = T.z[r.i] + T.tz[r.i] * r.over + T.nz[r.i] * r.lat, y = (p && close < 14 ? p.y : T.high(r.i, r.lat)) + 1;
      if (Math.hypot(x - r.x, z - r.z) > 0.01) r.h = Math.atan2(z - r.z, x - r.x); r.x = x; r.z = z; r.y += (y - r.y) * Math.min(1, dt * 12);
      if ((r.puff -= dt) < 0) { r.puff = 0.022; play.emit('trail', r, { h: r.h }); }
      for (const c of cars) if (c.id !== r.owner && !c.invuln && !c.out && Math.hypot(c.x - r.x, c.z - r.z) < R.reach && Math.abs(c.y + 1 - r.y) < 3) { this.bang(r, c); break; }
      if (r.t > R.life && !r.done) { r.done = true; play.emit('bang', r, { car: -1, by: r.owner }); }
    }
    this.rockets = this.rockets.filter((r) => !r.done);
  }
  bang(r, c) {
    r.done = true; this.play.emit('bang', c, { car: c.id, by: r.owner }); if (shielded(c)) return;
    c.vx *= 0.55; c.vz *= 0.55; if (!rollOver(c, Math.sin(c.h - r.h) < 0 ? -1 : 1, 18, r.owner)) spinOut(c, 1.2, 2); // knocked over, or sent spinning if it has only just been knocked over
  }

  // Some computer drivers leave the racing line for a pickup. Returns where to aim, or null.
  goal(c) {
    const { T } = this, lap = Math.max(0, c.lap), keen = (S, k, n) => { const d = T.ahead(c.i, S.i); return d > 3 && d < 58 && T.path[S.i] === T.path[c.i] && (c.id * 5 + k * 4 + lap * 2) % 9 < n; };
    if (!c.item) { let to = null; for (const b of this.boxes) if (b.t <= 0 && (!to || (b.pair === to.pair && Math.abs(b.lat - c.lat) < Math.abs(to.lat - c.lat))) && keen(b, b.pair, 4)) to = b; if (to) return to.lat; } // whichever of the two is nearer
    return null;
  }

  // When a computer driver should use a boost, rocket or shield.
  wise(c, cars) {
    if (c.item === 'turbo') { const { T } = this; for (let k = 0; k < 176; k += 8) { const i = T.next(c.i, k, c.route); if (T.gap[i] || (k < 88 && T.speed[i] < 38)) return false; } return Math.abs(c.steer) < 0.4; } // a clear straight, and no jump before the boost is spent: too fast for one, they fly past the landing
    if (c.item === 'rocket') { const p = this.prey(c, cars, 85); return !!p && this.T.ahead(c.i, p.i) > 9 && !p.shield; }
    return this.rockets.some((r) => r.target === c) || c.itemT > 3 + (c.id % 4);
  }
  hunting(c) { return this.rockets.some((r) => r.target === c && r.owner !== c.id); }
}
