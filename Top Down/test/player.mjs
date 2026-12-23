// Drives like a person: always full throttle, left / right / nothing, with
// reaction delay. Proves the track is comfortable on the real controls.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, aiInput } from '../src/sim.js';

for (const m of MAPS.filter((q) => q.data)) { const T = buildTrack(m.data); console.log(m.name);
for (const [label, delay, dead] of [['quick', 0.1, 0.3], ['average', 0.2, 0.35], ['slow', 0.3, 0.4]]) {
  const limit = label === 'slow' ? 4 : 2, drive = () => {
  const race = new Race(T), p = race.player, queue = [], dt = 1 / 120;
  let hits = 0, resets = 0, boosts = 0, was = false, hurt = -999, n = 0;
  while (!race.over && n++ < 120 * 400) {
    const s = aiInput(T, p, [p], 0, 0).steer;
    queue.push(Math.abs(s) > dead ? Math.sign(s) : 0);
    const steer = queue.length > delay * 120 ? queue.shift() : 0;
    race.update(dt, { steer, throttle: 1, brake: false, use: false, turbo: p.turbo > 0.6 });
    if (p.hit > 6) hits++;
    if (p.daze > 0 || p.out > 0) hurt = n; if (p.respawned && n - hurt > 360) resets++; // being knocked off by a rival in the last 3 seconds is not the driver's fault
    if (p.boost > 0 && !was) boosts++;
    was = p.boost > 0; p.hit = p.respawned = 0;
  }
  console.log(label.padEnd(8), 'best lap', p.bestLap.toFixed(1), 'place', race.order.indexOf(p) + 1, 'wall/car hits', hits, 'resets', resets, 'boosts', boosts);
  assert(race.over, 'player should finish'); return resets; };
  // One unlucky race in fifty is not a bad track, so a bad one has to happen again to count.
  if (drive() > limit) assert(drive() <= limit && drive() <= limit, 'a person should not keep falling off');
}}
