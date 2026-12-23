// Checks finishing times for the whole field, and course records.
import assert from 'node:assert/strict';
const saved = {}; globalThis.localStorage = { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = String(v); } };
const { loadRecords, beat, saveRecords, playOut } = await import('../src/records.js');
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, aiInput } = await import('../src/sim.js');

{ // an empty course, an old best lap, and unreadable data
  assert.deepEqual(loadRecords('x'), { lap: null, race: null, you: { lap: Infinity, race: Infinity } });
  assert.deepEqual(loadRecords('x', 80).lap, { t: 80, name: 'You' });
  saved['drift-records-y'] = '{oops'; assert.equal(loadRecords('y').lap, null); saved['drift-records-y'] = '{"lap":{"t":"fast"}}'; assert.equal(loadRecords('y').lap, null);
}
{ // rivals can hold a record, you can take it back, and slower runs change nothing
  let R = beat(loadRecords('x', 80), [{ id: 0, name: 'You', bestLap: 79, finished: 170 }, { id: 1, name: 'Tina', bestLap: 75, finished: 160 }]);
  assert.deepEqual(R, { lap: { t: 75, name: 'Tina' }, race: { t: 160, name: 'Tina' }, you: { lap: 79, race: 170 } });
  saveRecords('x', R); assert.deepEqual(loadRecords('x', 79), R);
  assert.deepEqual(beat(R, [{ id: 0, name: 'You', bestLap: 90, finished: 200 }, { id: 2, name: 'Bubbles', bestLap: Infinity, finished: 0 }]), R);
  R = beat(R, [{ id: 0, name: 'You', bestLap: 70, finished: 150 }]); assert.equal(R.lap.name, 'You'); assert.equal(R.race.name, 'You'); saveRecords('z', { lap: null, race: null, you: { lap: Infinity, race: Infinity } }); assert.equal(loadRecords('z').you.lap, Infinity);
}
for (const m of MAPS.filter((q) => q.data)) { // everyone gets a time, in finishing order, soon after you finish
  const race = new Race(buildTrack(m.data)), p = race.player; let n = 0;
  while (!race.over && n++ < 60000) race.update(1 / 120, { ...aiInput(race.T, p, [p], 0, 0), throttle: 1, use: false, turbo: false });
  assert(race.over); const mine = p.finished, t = performance.now(); let frames = 0; while (!playOut(race)) assert(frames++ < 2000);
  assert.equal(p.finished, mine, 'your time must not change'); assert(race.cars.every((c) => c.finished > 0 && Number.isFinite(c.bestLap) || c.finished > mine + 90)); race.order.forEach((c, i) => assert(!i || c.finished >= race.order[i - 1].finished));
  console.log(m.name, 'you', mine.toFixed(1), 'last', race.order.at(-1).finished.toFixed(1), 'worked out in', (performance.now() - t).toFixed(0), 'ms over', frames + 1, 'frames');
  race.reset(); assert(race.cars.every((c) => !c.done && !c.finished && c.bestLap === Infinity && c.paidT < 0), 'racing again must start every car from nothing');
  if (m === MAPS[0]) { n = 0; while (!race.over && n++ < 60000) race.update(1 / 120, { ...aiInput(race.T, p, [p], 0, 0), throttle: 1, use: false, turbo: false }); assert.equal(race.player.lap, race.laps, 'the second race must be as long as the first'); }
}
console.log('OK');
