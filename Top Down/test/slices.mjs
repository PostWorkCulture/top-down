// Road that is taken away part-way through the race: the holes open on the right laps, everybody can jump them, a car that
// stops falls in and is put back, and the road is whole again for the next race.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { layout } from '../src/layouts.js';
import { Race, assist, place, step } from '../src/sim.js';

const dt = 1 / 120, go = { steer: 0, throttle: 1, brake: false, use: false, manual: true }; let tried = 0;
for (const m of MAPS.filter((q) => q.data?.hazards?.some((H) => H.kind === 'slice'))) for (const spec of [null, { reverse: true }, { via: [0, 1] }]) {
  const base = buildTrack(m.data), T = spec ? layout(base, spec) : base, name = `${m.name}${spec ? ' ' + JSON.stringify(spec) : ''}`, before = [T.y.slice(), T.gap.slice(), T.jumps.length].map(String);
  const r = new Race(T, { laps: 3 }), all = r.play.things.hazards.list.filter((H) => H.kind === 'slice'), S = all.filter((H) => !H.off); assert(S.length, `${name}: every slice is bypassed`); r.count = 0;
  const lead = (lap, i) => { r.cars.forEach((c, k) => { place(T, c, (i - k * 6 + T.n) % T.n, 0, 0); c.lap = lap; }); r.rank(); r.play.things.update(dt, r); };
  for (const H of S) { // whole until its lap, then out just before the leader gets there
    const lap = 3 - H.D.left; if (lap > 0) { lead(lap - 1, H.i - 20); assert.equal(H.state, 'in', `${name}: gone too early`); } lead(lap, (H.i - 200 + T.n) % T.n); if (H.i > 200) assert.equal(H.state, 'in', `${name}: gone before anybody could see it`); lead(lap, H.i - 70); assert.equal(H.state, 'out', `${name}: still there`); for (let k = 0; k < 100; k++) r.play.things.update(dt, r); assert(H.at.every((i) => T.gap[i]) && T.jumps.includes(H.J));
  }
  for (const H of S) for (const [v, lat] of [[24, 0], [34, 5], [44, -6], [52, 0]]) { // every speed worth driving clears it
    const c = r.player; place(T, c, (H.J.lip - 30 + T.n) % T.n, lat, v); c.lap = 2; c.respawned = 0; let up = 0; for (let k = 0; k < 260; k++) { step(T, c, assist(T, c, go), dt); if (c.air) up = Math.max(up, c.y - T.y[H.J.lip]); assert(!c.respawned && !c.blown, `${name}: fell in at ${v}`); } assert((c.i - H.J.land + T.n) % T.n < 200 && up > 0.3, `${name}: did not get across at ${v}`); tried++;
  }
  { const H = S[0], c = r.player; place(T, c, (H.J.lip + 8) % T.n, 0, 0); c.lap = 2; c.respawned = 0; let k = 0; while (!c.respawned && k++ < 600) step(T, c, { ...go, throttle: 0 }, dt); assert(c.respawned && !T.gap[c.i] && k > 20, `${name}: a car in the hole should be put back on the road`); }
  r.reset(); assert.deepEqual([T.y.slice(), T.gap.slice(), T.jumps.length].map(String), before, `${name}: the road should be whole again`); assert((T.map.ground || []).every((G) => !G.holes?.length));
  lead(2, S[0].i - 70); assert.equal(S[0].state, 'out'); new Race(T, { laps: 3 }); assert.deepEqual([T.y.slice(), T.gap.slice(), T.jumps.length].map(String), before, `${name}: a new race should start with all of the road`);
}
assert(tried > 20); console.log(`holes jumped: ${tried}`); console.log('OK');
