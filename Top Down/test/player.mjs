// Drives like a person: always full throttle, left / right / nothing, with
// reaction delay. Proves the track is comfortable on the real controls. Name some tracks to drive only those: node test/player.mjs desk,pool
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, aiInput } from '../src/sim.js';

const only = process.argv[2]?.split(',');
for (const m of MAPS.filter((q) => q.data && (!only || only.includes(q.id)))) { const T = buildTrack(m.data); console.log(m.name);
for (const [label, delay, dead] of [['quick', 0.1, 0.3], ['average', 0.2, 0.35], ['slow', 0.3, 0.4]]) {
  const limit = label === 'slow' ? 6 : 4, drive = () => {
  const race = new Race(T), p = race.player, queue = [], dt = 1 / 120;
  let hits = 0, resets = 0, boosts = 0, was = false, hurt = -999, n = 0;
  while (!race.over && n++ < 120 * 400) {
    const s = aiInput(T, p, [p], 0, 0).steer;
    queue.push(Math.abs(s) > dead ? Math.sign(s) : 0);
    const steer = queue.length > delay * 120 ? queue.shift() : 0;
    race.update(dt, { steer, throttle: 1, brake: false, use: !!p.item });
    if (p.hit > 6) hits++;
    if (p.daze > 0 || p.out > 0) hurt = n; if (p.respawned && n - hurt > 360) resets++; // being knocked off by a rival in the last 3 seconds is not the driver's fault
    if (p.boost > 0 && !was) boosts++;
    was = p.boost > 0; p.hit = p.respawned = 0;
  }
  console.log(label.padEnd(8), 'best lap', p.bestLap.toFixed(1), 'place', race.order.indexOf(p) + 1, 'wall/car hits', hits, 'resets', resets, 'boosts', boosts);
  assert(race.over, 'player should finish'); return resets; };
  // Every time you are put back counts, missing the way back on to the road too: that used to be an explosion, and was not counted. (School desk, slow: about 8 a race then, about 2 now)
  // One unlucky race in fifty is not a bad track, so a bad one has to happen again to count.
  if (drive() > limit) assert(drive() <= limit && drive() <= limit, 'a person should not keep falling off');
}}
