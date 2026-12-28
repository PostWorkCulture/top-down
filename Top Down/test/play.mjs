// Checks pickups, oil, shockwaves and the crowd without any graphics.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place, step } from '../src/sim.js';
import { KIND } from '../src/fx.js';
import { ORDER } from '../src/gear.js';

for (const m of MAPS.filter((q) => q.data)) {
console.log(m.name);
for (const [what, kind] of Object.entries(m.data.bits || {})) assert(KIND[kind] || what === 'hammer', `${m.name}: there is no effect called ${kind}`);
const T = buildTrack(m.data), dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
const fresh = () => { const r = new Race(T); r.count = 0; r.time = 2; /* after any plunger has fired */ r.cars.forEach((c, k) => place(T, c, T.n * 0.25 + k * 60 | 0, 0)); return r; };
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

{ // every pickup and person is somewhere sensible
  const { play } = fresh(), crowds = play.groups.filter((g) => !g.kind), people = crowds.flatMap((g) => g.people);
  console.log(play.boxes.length, 'pickups,', people.length, 'people in', crowds.length, 'groups,', people.filter((p) => !p.behind).length, 'on the track side');
  for (const b of play.boxes) for (let k = -20; k <= 20; k++) assert(!T.gap[T.next(b.i, k)], `pickup too close to a jump at ${T.u[b.i]}`);
  for (const g of crowds) assert(g.people.length > 3, 'group lost its people'); // small groups: see CROWD in play.js
  for (const p of people) assert(Math.abs((p.hx - T.x[p.i]) * T.nx[p.i] + (p.hz - T.z[p.i]) * T.nz[p.i]) > 6.9, 'someone is standing in the racing line');
}
{ // pickups go in the slot, whichever one it is, and they come back
  for (const b0 of [0, 2, -1]) {
    const r = fresh(), p = r.player, b = r.play.boxes.at(b0);
    place(T, p, b.i, b.lat); r.play.boxes.forEach((q) => { if (q !== b) q.t = 9; }); r.update(dt, idle);
    assert(ORDER.includes(p.item), `got ${p.item}`); assert.equal(p.boost, 0, 'nothing happens until you use it');
    assert(b.t > 0); place(T, p, (b.i + 200) % T.n, 0); for (let k = 0; k < 120 * 5; k++) r.play.update(dt, r); assert(b.t <= 0, 'pickup should return');
  }
}
{ // one press uses one thing, and a speed boost is one of them
  const r = fresh(), p = r.player; place(T, p, 100, 0, 20); p.item = 'oil';
  for (let k = 0; k < 40; k++) r.update(dt, { ...idle, throttle: 1, use: true });
  assert.equal(p.item, null); assert.equal(r.play.slicks.length, 1); p.item = 'turbo'; r.update(dt, { ...idle, use: true }); assert.equal(p.boost, 0, 'holding the button must not use the next one too');
  r.update(dt, idle); r.update(dt, { ...idle, use: true }); assert(p.boost > 1 && !p.item);
  assert.equal(p.spin, 0, 'you should not slip on your own oil as you drop it');
  // a following car spins on it, then recovers
  const o = r.cars[3], s = r.play.slicks[0]; let spun = 0; if (T.lump.slice(Math.max(0, s.i - 30), s.i + 90).some(Boolean)) { T.y.fill(s.y, s.i - 30, s.i + 90); for (const k of ['slope', 'bow', 'pop']) T[k].fill(0, s.i - 30, s.i + 90); } place(T, o, s.i - 12, s.lat, 25); // on the level
  for (let k = 0; k < 240; k++) { step(T, o, { steer: 0, throttle: 1, brake: false }, dt); r.play.update(dt, r); if (o.spin > 0) spun++; }
  assert(spun > 60 && o.spin === 0, 'oil should spin a car for a moment'); assert(Number.isFinite(o.x));
}
{ // shockwave shoves cars away, not the one who fired it
  const r = fresh(), [p, a] = r.cars; place(T, p, 100, 0, 20); place(T, a, 106, 2, 20); const d = near(p, a), v = p.vx;
  p.fire = 'shock'; r.play.update(dt, r); assert.equal(p.vx, v); for (let k = 0; k < 40; k++) for (const c of [p, a]) step(T, c, { steer: 0, throttle: 0, brake: false }, dt);
  assert(near(p, a) > d + 3, 'the other car should be pushed clear');
}
if (T.map.crowds.some((C) => C.brave)) { // driving through the crowd sends people flying, and they all walk back. Only the island has anybody on the track side
  const r = fresh(), p = r.player, g = r.play.groups.find((q) => !q.kind && q.people.some((w) => !w.behind)), who = g.people.find((q) => !q.behind); who.nerve = 1;
  const lat = (who.hx - T.x[who.i]) * T.nx[who.i] + (who.hz - T.z[who.i]) * T.nz[who.i]; place(T, p, who.i - 6, lat, 30);
  let top = 0; for (let k = 0; k < 60; k++) { step(T, p, { steer: 0, throttle: 1, brake: false }, dt); r.play.update(dt, r); top = Math.max(top, who.y - who.hy); }
  assert(p.bowled > 0 && top > 1, 'they should fly'); assert(p.speed > 20, 'and barely slow you down');
  place(T, p, (who.i + (T.n >> 1)) % T.n, 0); for (let k = 0; k < 120 * 14; k++) r.play.update(dt, r);
  assert(g.people.every((q) => q.state === 'cheer' && near(q, { x: q.hx, z: q.hz }) < 0.01), 'everyone should be back in place');
}
{ // whole races: everything gets used and nothing breaks. People behind the wall only have to jump when a car comes through it, which can take twenty races, so only animals and people on the track side are counted on. Some of it is luck (on some tracks nobody spins, or no animal is hit, in four races in ten), so it has up to eight races to turn up. With three, the test failed about one run in ten
  const seen = {}, all = ['pickup', 'oil', 'shock', 'spin', ...(T.map.herds.length || T.map.crowds.some((C) => C.brave) ? ['react'] : [])];
  for (let go = 0; go < 8 && (!go || all.some((k) => !seen[k])); go++) {
  const r = new Race(T, { autopilot: true }); let n = 0;
  while (r.cars.some((c) => !c.finished) && n++ < 120 * 420) {
    r.update(dt, idle); for (const e of r.play.events.splice(0)) { seen[e.type] = (seen[e.type] || 0) + 1; if (e.type === 'bowl' || e.type === 'dive') seen.react = (seen.react || 0) + 1; } // the animals keep to the edges, so in some races they all jump clear and nobody is hit
  }
  console.log('one race:', JSON.stringify(seen), 'bowled each', r.cars.map((c) => c.bowled).join(' '));
  assert(r.cars.every((c) => c.finished), 'everyone should finish');
  for (const q of r.play.groups.flatMap((g) => g.people)) assert(Number.isFinite(q.x + q.y + q.z));
  }
  for (const k of all) assert(seen[k] > 0, `no ${k} in eight races`);
}
}
console.log('OK');
