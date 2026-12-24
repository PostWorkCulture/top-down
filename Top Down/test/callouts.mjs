// Checks which race moments get a sound, that they stay few, and the gap timing.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place } from '../src/sim.js';
import { Caller } from '../src/callouts.js';
import { SOUNDS } from '../src/synth.js';

const T = buildTrack(MAPS[0].data), dt = 1 / 60, idle = { steer: 0, throttle: 0, brake: false, use: false };
const listen = (race) => { const got = [], c = new Caller(race, (name) => got.push(name)); return { got, c }; };
const setup = () => { const race = new Race(T, { autopilot: true }); race.count = 0; race.time = 10; race.cars.forEach((q, k) => { place(T, q, 900 - k * 30, 0); q.lap = 0; }); race.rank(); const L = listen(race); L.c.update(dt, []); return { race, p: race.player, ...L }; };
const run = (S, secs, events = []) => { S.c.update(dt, events); for (let t = 0; t < secs; t += dt) S.c.update(dt, []); };
const after = (...events) => { const S = setup(); run(S, 2, events); return S.got; };

{ // you catch someone, or they catch you
  for (const type of ['spin', 'blasted', 'bang', 'flip', 'breach']) { assert.deepEqual(after({ type, car: 3, by: 0 }), ['got'], type); assert.deepEqual(after({ type, car: 0, by: 5 }), ['ouch'], type); assert.deepEqual(after({ type, car: 4, by: 6 }), [], `${type}: other people's business`); assert.deepEqual(after({ type, car: 0, by: -1 }), [], `${type}: nobody's doing`); assert.deepEqual(after({ type, car: 0, by: 0 }), [], `${type}: your own`); }
  assert.deepEqual(after(...[1, 2, 3].map((car) => ({ type: 'blasted', car, by: 0 }))), ['got'], 'one blast is one sound');
  assert.deepEqual(after({ type: 'boing', car: 2, by: 0, v: 20 }), ['got']); assert.deepEqual(after({ type: 'boing', car: 2, by: 0, v: 9 }), [], 'only a nudge');
  const S = setup(); run(S, 1, [{ type: 'spin', car: 0, by: 2 }]); run(S, 1, [{ type: 'flip', car: 0, by: 2 }]); assert.deepEqual(S.got, ['ouch'], 'spun and rolled is one hit'); run(S, 1, [{ type: 'spin', car: 0, by: 2 }]); assert.equal(S.got.length, 2, 'but the next one counts');
}
{ // a shield turns a rocket away, so nobody was caught
  assert.deepEqual(after({ type: 'bang', car: 2, by: 0 }, { type: 'pop-shield', car: 2 }), []); assert.deepEqual(after({ type: 'bang', car: 0, by: 2 }, { type: 'pop-shield', car: 0 }), []);
}
{ // the gap is the time since the leader was where you are
  const race = new Race(T, { autopilot: true, play: false }), { c } = listen(race), [a, b] = race.cars, ease = 6.5; race.count = 0; race.time = 0; const pos = (t) => 400 + t * 30;
  for (let t = 0; t < 40; t += dt) { race.time = t; for (const [q, late] of [[b, 0], [a, ease]]) { place(T, q, Math.floor(pos(Math.max(0, t - late))), 0); q.lap = 0; } race.rank(); c.gaps.update(race); }
  const g = c.gaps.between(race, b, a); assert(Math.abs(g - ease) < 0.12, `gap should be ${ease}, got ${g}`); assert.equal(c.gaps.between(race, a, b), null, 'nobody is behind where they have not been');
}
{ // pass the leader and they are second: the label has to turn round, though it names the same car
  const race = new Race(T, { autopilot: true, play: false }), { c } = listen(race), p = race.player, q = race.cars[1]; race.count = 0; race.cars.forEach((o, k) => { if (o !== p && o !== q) { place(T, o, 100 + k * 8, 0); o.lap = 0; } });
  for (let t = 0; t < 30; t += dt) { race.time = t; for (const [o, i] of [[q, 400 + t * 30], [p, 340 + t * 36]]) { place(T, o, Math.floor(i), 0); o.lap = 0; } race.rank(); c.update(dt, []); if (t > 5 && t < 9) assert(c.gap.other === q && !c.gap.leading, 'behind at first'); }
  assert(c.gap.other === q && c.gap.leading, 'and then ahead');
}
{ // taking and losing the lead, but not flickering between the two, and no sound for any other place
  const S = setup(), p = S.p, go = (i, secs) => { place(T, p, i, 0); p.lap = 0; S.race.rank(); run(S, secs); };
  go(700, 1); assert.deepEqual(S.got, ['lost']); go(850, 7); go(780, 7); assert.equal(S.got.length, 1, 'other places are silent');
  for (let k = 0; k < 10; k++) go(k % 2 ? 700 : 950, 0.1); go(700, 1); assert.equal(S.got.length, 1, 'too quick to count'); go(950, 1); assert.deepEqual(S.got, ['lost', 'lead']);
  go(700, 1); go(950, 1); assert.equal(S.got.length, 2, 'the crowd takes a breath'); S.c.finish(); go(700, 9); assert.equal(S.got.length, 2, 'nothing after the finish'); assert.equal(S.c.gap, null);
}
let total = 0, mins = 0;
for (const m of MAPS.filter((q) => q.data)) { // whole races: every sound exists, none crowds the last, and the gap is shown
  const race = new Race(m === MAPS[0] ? T : buildTrack(m.data), { autopilot: true }), at = {}, c = new Caller(race, (name) => { assert(SOUNDS[name], `no sound ${name}`); assert(c.t - (at[name] ?? -99) > 1.4, `${m.id}: ${name} twice at once`); at[name] = c.t; n++; }); let n = 0, shown = 0, k = 0;
  while (!race.over && k++ < 60 * 400) { race.update(dt / 2, idle); race.update(dt / 2, idle); c.update(dt, race.play.events.splice(0)); if (c.gap) { shown++; if (!race.player.finished) assert.equal(c.gap.leading, race.order[0] === race.player, `${m.id}: the label says the wrong thing`); } for (const q of race.cars) { q.hit = 0; q.by = -1; } }
  assert(race.over, 'the race should finish'); assert(shown > 600, `${m.id}: the gap should be up`); total += n; mins += race.time / 60; console.log(`${m.name}: ${race.time.toFixed(0)}s, ${n} sounds`);
}
console.log(`${(total / mins).toFixed(1)} a minute`); assert(total / mins < 9, 'too many sounds'); // over every track, so one wild race does not matter
console.log('OK');
