// Tuning aid: lists tight corners and where one AI car alone hits the walls.
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race } from '../src/sim.js';

const T = buildTrack(MAPS[0].data);
let run = null;
const show = () => run && console.log('tight', run.u.toFixed(1), 'radius', run.r.toFixed(1));
for (let i = 0; i < T.n; i++) {
  const r = 1 / Math.max(1e-6, Math.abs(T.k[i]));
  if (r >= 17) continue;
  if (!run || i - run.e > 4) { show(); run = { u: T.u[i], r, e: i }; }
  run.e = i;
  if (r < run.r) { run.r = r; run.u = T.u[i]; }
}
show();

const race = new Race(T, { autopilot: true });
race.cars = [race.cars[0]];
const c = race.cars[0], hits = {};
let steps = 0, slip = 0;
while (!c.finished && steps++ < 120 * 300) {
  race.update(1 / 120, {});
  if (c.hit > 3) { const k = T.u[c.i].toFixed(0); hits[k] = Math.max(hits[k] || 0, +c.hit.toFixed(1)); }
  c.hit = 0; slip = Math.max(slip, Math.abs(c.slip));
}
console.log('solo best lap', c.bestLap.toFixed(1), 'max slip', slip.toFixed(1), 'wall hits', JSON.stringify(hits));
