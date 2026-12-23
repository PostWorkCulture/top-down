// Presents standing in the road (Gift in hazards.js): one more each lap, burst once a lap by the first car there,
// something different inside each time, and whatever falls out always leaves room for a car to get past.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place } from '../src/sim.js';
import { INSIDE } from '../src/hazards.js';

const dt = 1 / 120, CAR = 2.7;
for (const m of MAPS.filter((q) => q.data?.hazards?.some((h) => h.kind === 'gift'))) {
  const T = buildTrack(m.data), gifts = (r) => r.play.things.hazards.list.filter((H) => H.kind === 'gift' && !H.D.what), due = (H, laps) => Math.max(0, laps - H.D.lap);
  { // A whole race
    const r = new Race(T, { laps: m.data.laps, autopilot: true }), G = gifts(r), inside = new Map(G.map((H) => [H, []])); let t = 0;
    while (t < 260 && r.cars.some((c) => !c.finished)) { r.update(1 / 60, {}); t += 1 / 60; for (const e of r.play.events) if (e.type === 'unwrap') for (const H of G) if (H.gone === 0 || (H.state === 'open' && inside.get(H).length < H.count)) inside.get(H).push(H.inside); r.play.events.length = 0; for (const H of G) assert(H.items.every((q) => Number.isFinite(q.x + q.y + q.z)), 'something from a present went nowhere'); }
    assert(r.cars.every((c) => c.finished), `${m.name}: a car never finished`);
    for (const [H, list] of inside) { assert.equal(H.count, due(H, m.data.laps), `${m.name}: the present at ${H.D.u} was opened ${H.count} times`); list.forEach((q, k) => assert(!k || q !== list[k - 1], `${m.name}: two lots of ${q} running at ${H.D.u}`)); }
    console.log(`${m.name}: ${G.map((H) => `${H.D.u}: ${inside.get(H).join(', ')}`).join(' | ')}`);
  }
  let least = 99; // Everything it can hold, at every place: is there always a way past?
  for (const what of Object.keys(INSIDE)) for (let go = 0; go < 14; go++) {
    const r = new Race(T, { autopilot: true }), quiet = { cars: [], order: r.order, laps: r.laps, count: 0, time: 9, human: () => false }; r.count = 0;
    for (const H of gifts(r)) {
      const c = r.cars[0]; H.wrap(); H.inside = what; place(T, c, (H.i - 3 + T.n) % T.n, 0, 50); H.f = 1; H.update(dt, { ...quiet, cars: [c] }); assert.equal(H.state, 'open', `${m.name}: a car drove into the present at ${H.D.u} and nothing happened`); assert(c.speed > 40 || Math.hypot(c.vx, c.vz) > 40, 'a present should not stop you');
      for (let k = 0; k < 120 * 9; k++) { H.update(dt, quiet); if (what === 'sweets' || k % 6) continue; const L = H.items.filter((q) => q.on && q.down); for (const q of L) { const near = L.filter((o) => Math.abs(o.s - q.s) < 4).map((o) => [o.lat - o.r - CAR / 2, o.lat + o.r + CAR / 2]).sort((a, b) => a[0] - b[0]); let from = -9.6, best = 0; for (const [a, b] of near) { best = Math.max(best, a - from); from = Math.max(from, b); } best = Math.max(best, 9.6 - from); least = Math.min(least, best); assert(best > 0.2, `${m.name}: ${what} from the present at ${H.D.u} block the whole road`); assert(Math.abs(q.lat) < 9.6 && q.s < H.D.room + 1, `${m.name}: ${what} rolled away`); } }
    }
  }
  console.log(`${m.name}: at the tightest there is still ${(least + CAR).toFixed(1)} of clear road past what falls out`);
}
console.log('OK');
