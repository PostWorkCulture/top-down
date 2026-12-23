// Tuning aid: tries AI steering settings and reports lap time and wall hits.
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, AI } from '../src/sim.js';

const T = buildTrack(MAPS[0].data);
for (const look of [0.35, 0.5, 0.65, 0.8]) for (const mix of [0.35, 0.65, 1]) for (const gain of [0.9, 1.3]) {
  Object.assign(AI, { look, mix, gain });
  const race = new Race(T, { autopilot: true });
  race.cars = [race.cars[0]];
  const c = race.cars[0];
  let n = 0, hits = 0;
  while (!c.finished && n++ < 120 * 300) { race.update(1 / 120, {}); if (c.hit > 5) hits++; c.hit = 0; }
  console.log(look, mix, gain, 'lap', c.bestLap.toFixed(1), 'hits', hits);
}
