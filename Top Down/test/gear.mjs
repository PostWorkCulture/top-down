// Checks pickups, rockets, shields and the boost arrows without any graphics.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place, spinOut } from '../src/sim.js';
import { GEAR, ORDER } from '../src/gear.js';

const dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
for (const m of MAPS.filter((q) => q.data)) {
  const T = buildTrack(m.data), apart = (a, b) => (b - a + T.n) % T.n;
  const fresh = () => { const r = new Race(T); r.count = 0; r.cars.forEach((c, k) => place(T, c, (T.n * 0.3 + k * 40) | 0, 0)); return r; };
  { // pickups are occasional, and arrows only ever cover one side of the road
    const { gear } = fresh().play, main = gear.boxes.filter((b) => !b.side).sort((a, b) => a.i - b.i);
    main.forEach((b, k) => assert(apart(b.i, main[(k + 1) % main.length].i) > 200, `${m.id}: pickups too close together near ${T.u[b.i].toFixed(1)}`));
    if (!gear.pads.length) console.log(`${m.name} has no boost arrows yet`);
    for (const B of T.branches) { // short cuts pay: at least two rewards each, and only for those who took it
      const on = (q) => T.path[q.i] === B.id, good = [...gear.boxes.filter(on), ...gear.pads.filter(on)]; assert(good.length > 1, `${m.id}: ${B.name} needs better rewards`);
      for (const q of good) for (let j = 0; j < T.n; j++) assert(Math.abs(T.y[q.i] - T.y[j]) > 5 || Math.hypot(q.x - T.x[j], q.z - T.z[j]) > 9.8, `${m.id}: a reward on ${B.name} can be reached from the main road`);
    }
    for (const p of gear.pads) {
      assert(Math.abs(p.lat) - GEAR.pad.half > (p.i < T.n ? 1 : 0.2), `${m.id}: arrows reach the middle of the road`); assert(Math.abs(p.lat) + GEAR.pad.half < T.limit[p.i], `${m.id}: arrows run off the road`);
      for (let k = -8; k <= 70; k++) { assert(!T.gap[T.next(p.i, k)], `${m.id}: arrows lead into a jump at ${T.u[p.i].toFixed(1)}`); if (k < 30) assert(Math.abs(T.k[T.next(p.i, k)]) < 0.03, `${m.id}: arrows lead into a sharp bend at ${T.u[p.i].toFixed(1)}`); }
    }
  }
  if (m.data.boosts) { // you have to aim: the arrows work on their side and do nothing down the middle
    const go = (lat) => { const r = fresh(), p = r.player, a = r.play.gear.pads[0]; r.time = 9; /* long after a plunger has fired the grid */ place(T, p, T.next(a.i, -12), lat ?? a.lat, 30); for (let k = 0; k < 70; k++) r.update(dt, { ...idle, throttle: 1 }); return p; };
    const on = go(), off = go(0); assert(on.boost > 0 && on.speed > off.speed + 3, 'arrows should speed you up'); assert.equal(off.boost, 0);
  }
  { // a rocket follows the road and catches the car ahead; a shield stops it
    for (const guarded of [false, true]) {
      const r = fresh(), [p, a] = r.cars, i = sampleClear(T); r.cars.slice(2).forEach((c, k) => place(T, c, T.next(i, 600 + k * 30), 0)); place(T, p, i, 0, 20); place(T, a, T.next(i, 40), 3, 20); a.shield = guarded ? 9 : 0; p.fire = 'rocket'; let hit = 0, saved = 0;
      for (let k = 0; k < 120 * 3 && !hit; k++) { a.x += a.vx * dt; a.z += a.vz * dt; r.play.update(dt, r); for (const e of r.play.events.splice(0)) if (e.type === 'bang' && e.car === a.id) hit = k; }
      r.play.update(dt, r); for (const e of r.play.events) if (e.type === 'pop-shield') saved = 1;
      assert(hit, `${m.id}: rocket should hit`); assert.equal(a.boom > 0, !guarded, 'only an unshielded car blows up'); if (!guarded) assert.equal(a.lastBlown.by, p.id); assert.equal(saved, guarded ? 1 : 0); assert.equal(a.shield, 0); assert.equal(r.play.gear.rockets.length, 0);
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
