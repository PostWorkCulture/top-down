// Time trials: alone on every track, two goes at the time, and a ghost that drives the lap you drove.
import assert from 'node:assert';
const saved = new Map(); globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)), removeItem: (k) => saved.delete(k) };
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race } = await import('../src/sim.js'), { Trial, loadTrial, GOES } = await import('../src/trial.js');
const dt = 1 / 120;

{ // The rules, with laps of a chosen length
  const T = buildTrack(MAPS.find((q) => q.data).data), race = new Race(T, { autopilot: true }), trial = new Trial(T, 'rules'), c = race.player; race.alone(true);
  const start = () => { trial.reset(); race.reset(); c.lap = 0; }, lap = (t) => { c.lap++; c.done = c.lap; c.lastLap = t; c.lapTime = 0; race.time += t; trial.step(race); return race.over; };
  start(); assert.equal(trial.target, null); assert(!lap(50), 'setting a time is not a go'); assert.equal(trial.target, 50); assert.equal(trial.set, 50); assert.equal(trial.go, 1);
  assert(!lap(51)); assert.equal(trial.go, 2); assert(lap(50.5), 'two goes and it is over'); assert(!trial.won && c.finished > 0); assert.equal(trial.best.t, 50, 'the ghost stays'); assert.deepEqual(trial.goes.map((g) => g.t), [51, 50.5]);
  start(); assert(!trial.over && !race.over && !c.finished && trial.goes.length === 0, 'a fresh start'); assert.equal(trial.set, null); assert(lap(49), 'beating it first time ends it there and then'); assert(trial.won); assert.equal(trial.best.t, 49); assert.equal(trial.goes.length, 1); assert.equal(trial.goes[0].by, -1);
  start(); assert.equal(trial.target, 49, 'the new time is the one to beat'); assert(!lap(49), 'level is not beating it'); assert(lap(48)); assert(trial.won); assert.equal(trial.label(race).show, 1, 'the last lap stays up'); race.time += 60; assert(trial.justDone(race));
  assert.equal(GOES, 2);
}

for (const m of MAPS.filter((q) => q.data)) {
  const T = buildTrack(m.data), race = new Race(T, { autopilot: true }), laps = race.laps, c = race.player;
  race.alone(true); race.reset(); assert.equal(race.cars.length, 1); assert.equal(race.order.length, 1);
  assert(race.play.gear.boxes.every((b) => b.only === 'turbo' || b.t > 1e6), 'only turbo pickups in a time trial');
  const trial = new Trial(T, m.id); assert.equal(trial.best, null); assert.equal(trial.label(race), null);
  const seen = [], times = []; let first = null, steps = 0, worst = 0, loose = 0;
  const step = () => { race.update(dt, {}); trial.step(race); race.play.events.length = 0; };
  while (!race.over && steps++ < 120 * 600) {
    const was = c.done; step();
    if (c.done > was) { times.push(c.lastLap); if (c.done === 1) { first = seen.splice(0); // the ghost goes where the car went
      assert.equal(trial.best.t, c.lastLap); const g = {}; first.forEach(([t, x, y, z], i) => { assert(trial.pose(t, g)); if (Math.hypot(g.x - x, g.y - y, g.z - z) > 0.6) loose++; worst = Math.max(worst, Math.min(...first.slice(Math.max(0, i - 7), i + 8).map((p) => Math.hypot(g.x - p[1], g.y - p[2], g.z - p[3])))); }); loose /= first.length; } } // put back on the road, a car jumps, and the ghost may do so a moment before or after
    if (c.lap >= 0 && c.done === 0 && c.lapTime > 0) seen.push([c.lapTime, c.x, c.y, c.z]);
  }
  assert(race.over && trial.over && c.finished, `${m.id}: it should end`); const won = times.findIndex((t, i) => i && t < times[0]); assert.equal(times.length, won > 0 ? won + 1 : 1 + GOES, `${m.id}: ${times}`); assert.equal(trial.won, won > 0);
  assert(loose < 0.01 && worst < 3, `${m.id}: the ghost strays ${worst.toFixed(2)} from the lap it copies`);
  assert.equal(trial.best.t, Math.min(...times), 'the ghost is the fastest lap, never a slower one');
  // Once more, now with a time to beat from the start
  const old = trial.best.t, more = []; trial.reset(); race.reset(); steps = 0; while (!race.over && steps++ < 120 * 600) { const was = c.done; step(); if (c.done > was) more.push(c.lastLap); }
  assert(race.over && more.length <= GOES && trial.won === more.at(-1) < old && (trial.won || more.length === GOES), `${m.id}: ${old} then ${more}`);
  // Saved, and the same after loading
  const S = loadTrial(m.id), again = new Trial(T, m.id), a = {}, b = {}; assert.equal(S.t, trial.best.t); assert.equal(again.target, S.t); assert.equal(again.best.tape.length, trial.best.tape.length);
  for (let t = 0; t < S.t; t += 0.37) { trial.pose(t, a); again.pose(t, b); assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.05, `${m.id}: the ghost moved when it was saved`); }
  assert(S.data.length < 120000, `${m.id}: a ghost takes ${S.data.length} characters`);
  // Level with itself all the way round
  let off = 0; again.best.tape.forEach((p, i) => { const t = again.best.when[p[8]]; if (i / 20 < S.t && p[8] > 4) off = Math.max(off, Math.abs(i / 20 - t)); });
  assert(again.pose(S.t + 5, b) === false && again.pose(-1, b) === false);
  // Another road, another ghost
  T.x[8] += 40; assert.equal(new Trial(T, m.id).best, null, 'a ghost from a road that has changed'); assert.equal(loadTrial(m.id), null);
  race.alone(false); race.reset(); assert.equal(race.cars.length, 9); assert.equal(race.laps, laps); assert(race.play.gear.boxes.every((b) => b.t <= 0)); assert.equal(new Set(race.cars.map((q) => q.id)).size, 9);
  console.log(m.id.padEnd(10), `${times.map((t) => t.toFixed(2)).join(' ')}, then ${more.map((t) => t.toFixed(2)).join(' ')}`, `ghost within ${worst.toFixed(2)}, ${(S.data.length / 1000).toFixed(0)}k saved, furthest from level ${off.toFixed(1)}s`);
}
console.log('OK');
