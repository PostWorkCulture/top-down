// Time trials: alone on every track, laps timed for ever, and a ghost that drives the lap you drove.
import assert from 'node:assert';
const saved = new Map(); globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)), removeItem: (k) => saved.delete(k) };
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race } = await import('../src/sim.js'), { Trial, loadTrial } = await import('../src/trial.js');

for (const m of MAPS.filter((q) => q.data)) {
  const T = buildTrack(m.data), race = new Race(T, { autopilot: true }), laps = race.laps, c = race.player, dt = 1 / 120;
  race.alone(true); race.reset(); assert.equal(race.cars.length, 1); assert.equal(race.order.length, 1);
  assert(race.play.gear.boxes.every((b) => b.only === 'turbo' || b.t > 1e6), 'only turbo pickups in a time trial');
  const trial = new Trial(T, m.id); assert.equal(trial.best, null); assert.equal(trial.label(race), null);
  const seen = [], times = []; let first = null, steps = 0, worst = 0, loose = 0;
  while (c.done < 4 && steps++ < 120 * 600) {
    const was = c.done; race.update(dt, {}); trial.step(race); race.play.events.length = 0;
    if (c.done > was) { times.push(c.lastLap); if (c.done === 1) { first = seen.splice(0); // the ghost goes where the car went
      assert.equal(trial.best.t, c.lastLap); const g = {}; for (const [t, x, y, z] of first) { assert(trial.pose(t, g)); const d = Math.hypot(g.x - x, g.y - y, g.z - z); worst = Math.max(worst, d); if (d > 0.6) loose++; } loose /= first.length; } }
    if (c.lap >= 0 && c.done === 0 && c.lapTime > 0) seen.push([c.lapTime, c.x, c.y, c.z]);
  }
  assert.equal(c.done, 4, `${m.id}: four laps`); assert(!race.over && !c.finished, 'a time trial never finishes by itself');
  assert(loose < 0.01 && worst < 13, `${m.id}: the ghost strays ${worst.toFixed(2)} from the lap it copies`);
  assert.equal(trial.best.t, Math.min(...times), 'the ghost is the fastest lap, never a slower one');
  // Saved, and the same after loading
  const S = loadTrial(m.id), again = new Trial(T, m.id), a = {}, b = {}; assert.equal(S.t, trial.best.t); assert.equal(again.best.tape.length, trial.best.tape.length);
  for (let t = 0; t < S.t; t += 0.37) { trial.pose(t, a); again.pose(t, b); assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.05, `${m.id}: the ghost moved when it was saved`); }
  assert(S.data.length < 120000, `${m.id}: a ghost takes ${S.data.length} characters`);
  // Level with itself all the way round
  let off = 0; again.best.tape.forEach((p, i) => { const t = again.best.when[p[8]]; if (i / 20 < S.t && p[8] > 4) off = Math.max(off, Math.abs(i / 20 - t)); });
  assert(again.pose(S.t + 5, b) === false && again.pose(-1, b) === false);
  // Another road, another ghost
  T.x[8] += 40; assert.equal(new Trial(T, m.id).best, null, 'a ghost from a road that has changed'); assert.equal(loadTrial(m.id), null);
  race.alone(false); race.reset(); assert.equal(race.cars.length, 9); assert.equal(race.laps, laps); assert(race.play.gear.boxes.every((b) => b.t <= 0)); assert.equal(new Set(race.cars.map((q) => q.id)).size, 9);
  console.log(m.id.padEnd(10), times.map((t) => t.toFixed(2)).join(' '), `ghost within ${worst.toFixed(2)}, ${(S.data.length / 1000).toFixed(0)}k saved, furthest from level ${off.toFixed(1)}s`);
}
console.log('OK');
