// Tuning aid: compares steering-assist strengths with a slow-reacting driver.
const base = new URL('.', import.meta.url).href.replace(/test\/$/, 'src/');
const { MAPS } = await import(base + 'maps/index.js');
const { buildTrack } = await import(base + 'track.js');
const { Race, aiInput, ASSIST } = await import(base + 'sim.js');
const T = buildTrack(MAPS[0].data);
for (const settle of [0.4, 0.7]) for (const trim of [0.5]) for (const hold of [0.45, 0.55]) {
  Object.assign(ASSIST, { settle, trim, hold });
  const out = [];
  for (const [delay, dead] of [[0.2, 0.35], [0.3, 0.4], [9999, 9]]) {
    const race = new Race(T), p = race.player, q = []; let hits = 0, n = 0;
    while (!race.over && n++ < 120 * 260) {
      const s = aiInput(T, p, [p], 0, 0).steer; q.push(Math.abs(s) > dead ? Math.sign(s) : 0);
      race.update(1 / 120, { steer: q.length > delay * 120 ? q.shift() : 0, throttle: 1, brake: false });
      if (p.hit > 6) hits++; p.hit = 0;
    }
    out.push(`${p.bestLap.toFixed(1)}s/${hits}`);
  }
  console.log(settle, trim, hold, '| average', out[0], '| slow', out[1], '| no steering', out[2]);
}