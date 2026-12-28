// Checks pickups, rockets, shields and the boost arrows without any graphics.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place, spinOut } from '../src/sim.js';
import { GEAR, ORDER } from '../src/gear.js';
import { press } from '../src/wild.js';

const dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
for (const m of MAPS.filter((q) => q.data)) {
  const T = buildTrack(m.data), apart = (a, b) => (b - a + T.n) % T.n;
  const fresh = () => { const r = new Race(T); r.count = 0; r.cars.forEach((c, k) => place(T, c, (T.n * 0.3 + k * 40) | 0, 0)); return r; };
  { // pickups are occasional, and fast ground goes right across the road
    const { gear } = fresh().play, main = gear.boxes.filter((b, k) => !b.side && gear.boxes[k - 1]?.pair !== b.pair).sort((a, b) => a.i - b.i);
    main.forEach((b, k) => assert(apart(b.i, main[(k + 1) % main.length].i) > 200, `${m.id}: pickups too close together near ${T.u[b.i].toFixed(1)}`));
    if (!gear.pads.length) console.log(`${m.name} has no fast ground yet`);
    for (const B of T.branches) { // short cuts pay: at least two rewards each, and only for those who took it
      const on = (q) => T.path[q.i] === B.id, good = [...gear.boxes.filter(on), ...gear.pads.filter(on)]; assert(good.length > 1, `${m.id}: ${B.name} needs better rewards`);
      for (const q of good) for (let j = 0; j < T.n; j++) assert(Math.abs(T.y[q.i] - T.y[j]) > 5 || Math.hypot(q.x - T.x[j], q.z - T.z[j]) > 9.8, `${m.id}: a reward on ${B.name} can be reached from the main road`);
    }
    for (const p of gear.pads) {
      const L = GEAR.pad.long, at = `${m.id}: the fast ground at ${p.i < T.n ? T.u[p.i].toFixed(1) : T.branches[T.path[p.i]].name}`; if (T.wild[p.i]) assert(Math.abs(p.lat) + p.wide(p.i) < T.limit[p.i], `${at} runs off the open ground`); else assert(p.lat === 0 && p.wide(p.i) >= T.limit[p.i], `${at} does not reach across the road`);
      if (m.data.dirt && p.i < T.n) for (let k = -L; k <= L; k++) assert(!T.lump[T.next(p.i, k)] && !T.closed[T.next(p.i, k)], `${at} lies on a jump or in a tunnel`);
      for (let k = -L; k <= 70; k++) { assert(!T.gap[T.next(p.i, k)], `${at} leads into a jump`); if (k < 30) assert(Math.abs(T.k[T.next(p.i, k)]) < 0.03, `${at} leads into a sharp bend`); }
    }
  }
  { // always two together, one on either side, and nothing in the way of either
    const { gear, things } = fresh().play; assert.equal(gear.boxes.length, 2 * m.data.pickups.length);
    for (let k = 0; k < gear.boxes.length; k += 2) {
      const two = gear.boxes.slice(k, k + 2), [a, b] = two, where = `${m.id}: the pickups at ${a.i < T.n ? T.u[a.i].toFixed(1) : T.branches[T.path[a.i]].name}`; assert(a.pair === b.pair && a.i === b.i && (a.lat * b.lat < 0 || (T.wild[a.i] && b.lat - a.lat < 12)) && b.lat - a.lat > 3.5, `${where} are not on either side`);
      for (const q of two) {
        assert(Math.abs(q.lat) < T.limit[q.i] - 1.8 && !(T.wild[q.i] && T.lay(q.x, q.z) === -Infinity), `${where}: one is off the edge`); assert(!T.solids.some((S) => q.y < S.y + S.h && q.y > S.y - 3 && press(S, q.x, q.z, 1.8)), `${where}: one is inside something`); assert(!things.props.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 3 && Math.abs(p.y - q.y) < 3), `${where}: one stands in something to smash`);
        assert(!gear.pads.some((p) => Math.abs(p.y - q.y) < 3 && Math.hypot(p.x - q.x, p.z - q.z) < (T.wild[p.i] ? 8 : GEAR.pad.long)), `${where}: one is on the fast ground`); assert(!gear.boxes.some((o) => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < 3.8 && Math.abs(o.y - q.y) < 3), `${where}: one is on top of another`);
      }
      if (!k) { // two cars side by side get one each, and a driver after one goes for the nearer, or for the one that is left
        const r = fresh(), G = r.play.gear, [p, o] = r.cars; r.cars.slice(2).forEach((c, j) => place(T, c, T.next(a.i, 600 + j * 30), 0)); place(T, p, a.i, a.lat); place(T, o, a.i, b.lat); G.update(dt, r); assert(p.item && o.item && G.boxes[0].t > 0 && G.boxes[1].t > 0, `${where}: one each`);
        G.reset(); const c = r.cars[2]; for (let j = 0; j < 9; j++) { c.id = j; for (const s of [-3, 3]) { place(T, c, T.next(a.i, -20), s); if (G.goal(c) === null) continue; assert.equal(Math.sign(G.goal(c)), Math.sign(s)); const near = G.boxes.findIndex((q) => q.pair === a.pair && q.lat === G.goal(c)); if (near < 0) continue; G.boxes[near].t = 1; assert.equal(Math.sign(G.goal(c)), -Math.sign(s)); G.reset(); } }
      }
    }
  }
  if (m.data.boosts) { // it works wherever you cross it, and not without it
    const go = (lat, none) => { const r = fresh(), p = r.player, a = r.play.gear.pads[0]; if (none) r.play.gear.pads = []; r.time = 9; /* long after a plunger has fired the grid */ place(T, p, T.next(a.i, -GEAR.pad.long - 6), a.lat + lat, 30); for (let k = 0; k < 70; k++) r.update(dt, { ...idle, throttle: 1 }); return p; };
    const off = go(0, true); assert.equal(off.boost, 0); for (const lat of [-4, 0, 4]) { const on = go(lat); assert(on.boost > 0 && on.speed > off.speed + 3, `${m.id}: fast ground should speed you up, ${on.speed.toFixed(1)} against ${off.speed.toFixed(1)}`); }
  }
  { // a rocket follows the road and catches the car ahead; a shield stops it
    for (const guarded of [false, true]) {
      const r = fresh(), [p, a] = r.cars, i = sampleClear(T); r.cars.slice(2).forEach((c, k) => place(T, c, T.next(i, 600 + k * 30), 0)); place(T, p, i, 0, 20); place(T, a, T.next(i, 40), 3, 20); a.shield = guarded ? 9 : 0; p.fire = 'rocket'; let hit = 0, saved = 0;
      for (let k = 0; k < 120 * 3 && !hit; k++) { a.x += a.vx * dt; a.z += a.vz * dt; r.play.update(dt, r); for (const e of r.play.events.splice(0)) if (e.type === 'bang' && e.car === a.id) hit = k; }
      r.play.update(dt, r); for (const e of r.play.events) if (e.type === 'pop-shield') saved = 1;
      assert(hit, `${m.id}: rocket should hit`); assert.equal(a.flipT > 0 || a.spin > 0, !guarded, 'only an unshielded one is knocked over'); assert.equal(saved, guarded ? 1 : 0); assert.equal(a.shield, 0); assert.equal(r.play.gear.rockets.length, 0);
    }
  }
  { // a shield takes one hit, then you are open again
    const c = fresh().player; c.shield = 5; assert.equal(spinOut(c, 1, 1), false); assert.equal(c.spin, 0); c.guard = 0; assert.equal(spinOut(c, 1, 1), true); assert(c.spin > 0);
  }
  { // over a few races every kind turns up and gets used, and a rocket nobody meets burns out
    const seen = {}, kinds = {};
    for (let q = 0; q < 3; q++) {
      const r = new Race(T, { autopilot: true }); let n = 0;
      while (r.cars.some((c) => !c.finished) && n++ < 120 * 420) { r.update(dt, idle); for (const e of r.play.events.splice(0)) { seen[e.type] = (seen[e.type] || 0) + 1; if (e.type === 'pickup') kinds[e.kind] = (kinds[e.kind] || 0) + 1; } }
      assert(r.play.gear.rockets.length < 9); for (const c of r.cars) assert(c.finished && Number.isFinite(c.x), `${m.id}: ${c.name} did not finish`);
    }
    delete seen.trail; console.log(m.name, 'three races:', JSON.stringify(kinds), JSON.stringify(seen));
    for (const k of ORDER) assert(kinds[k] > 0, `${m.id}: nobody collected a ${k}`); for (const k of ['rocket', 'bang', 'shield', ...(m.data.boosts ? ['pad'] : [])]) assert(seen[k] > 0, `${m.id}: no ${k} in three races`);
  }
}
// the straightest stretch without a jump: the other car in these tests drives straight on
function sampleClear(T) { let best = 100, least = 1e9; for (let i = 100; i < T.n; i += 10) { let ok = true, bend = 0; for (let k = -20; k < 160; k++) { const j = T.next(i, k); if (T.gap[j]) ok = false; if (k > 0 && k < 120) bend += Math.abs(T.k[j]); } if (ok && bend < least - 0.05) { least = bend; best = i; } } return best; }
console.log('OK');
