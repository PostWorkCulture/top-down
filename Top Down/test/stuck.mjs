// Nobody stays stuck: ways of getting wedged, put back in a bad place or into trouble that have happened once.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, PACE, place, step } from '../src/sim.js';
import { rerun } from '../src/crash.js';

let s = 1; const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }, dice = Math.random; Math.random = rnd;
const maps = MAPS.filter((m) => m.data), track = (id) => buildTrack(MAPS.find((m) => m.id === id).data);

{ // Holding right where the Knife bridge comes back to the road: a car could be wedged there for good, slipping off the edge for a moment and back on
  const T = track('breakfast'), B = T.branches[1]; let worst = 0;
  for (const fps of [30, 60, 144]) for (let n = 1; n <= 30; n++) {
    s = n * 7919; const race = new Race(T, { play: false }); race.alone(true); race.pick = n % 10; race.reset(); race.count = 0; const c = race.player, secs = 1 / fps / Math.ceil((PACE * 120) / fps); place(T, c, B.to - 119 + Math.floor(rnd() * 40), 3 + rnd() * 5.8, 28 + rnd() * 20); c.h += (rnd() - 0.2) * 0.3; c.lap = 0;
    let x = c.x, z = c.z, still = 0; for (let t = 0; t < 8; t += secs) { race.update(secs, { steer: 1, throttle: 1, brake: false, use: false }); if (c.respawned || c.out || Math.hypot(c.x - x, c.z - z) > 5) { c.respawned = 0; x = c.x; z = c.z; still = 0; } else still += secs; worst = Math.max(worst, still); }
  }
  assert.ok(worst < 4, `Knife bridge: ${worst.toFixed(1)} s in one place`);
}
{ // Falling beside the road, past the start of a fence: put back, not hauled up on to the road from outside
  const T = track('jungle'); let n = 0;
  for (let i = T.n; i < T.total; i++) { if (T.edge[i] !== 'fence' || T.gap[i] || T.drop[i] || T.cut[i]) continue; n++; const race = new Race(T, { play: false }), c = race.player; place(T, c, i, T.limit[i] + 3, 20); Object.assign(c, { fell: 1, air: true, vy: -8, safe: i, lap: 0 }); c.y -= 0.8; for (let k = 0; k < 120 && !c.respawned; k++) step(T, c, { steer: 0, throttle: 1, manual: true }, 1 / 120); assert.ok(c.respawned, `sample ${i}: hauled up by the fence`); }
  assert.ok(n > 5, `only ${n} places to try`);
}
for (const m of maps) {
  const T = buildTrack(m.data), race = new Race(T), c = race.player, { gear } = race.play; let go = 0;
  for (const tries of [0, 5]) for (let i = 0; i < T.n; i++) { if (T.gap[i] || !T.clear[i]) continue; Object.assign(c, { i, safe: i, lap: 1, tries: 0, tried: '' }); for (let k = 0; k < tries; k++) rerun(T, c); assert.ok(!T.gap[rerun(T, c)], `${m.id}: a crash at ${i} puts you back in mid-air`); }
  // Computer drivers keep a boost for a straight without a jump: too fast for one, they fly past the landing
  for (let i = 0; i < T.n; i++) if (gear.wise({ item: 'turbo', i, route: -1, steer: 0 }, race.cars)) { go++; for (let k = 0; k <= 168; k++) assert.ok(!T.gap[T.next(i, k, -1)], `${m.id}: a boost at ${i} ends in a jump`); }
  assert.ok(go > 20, `${m.id}: nowhere left for them to use a boost (${go})`);
  // The end of a time trial is not a last lap, so nothing breaks loose or lights up for it
  race.alone(true); race.reset(); race.count = 0; race.player.lap = 3; race.player.finished = 60; const seen = []; for (let k = 0; k < 240; k++) { race.update(1 / 60, {}); for (const e of race.play.events.splice(0)) if (['lastlap', 'loose', 'timber'].includes(e.type)) seen.push(e.type); }
  assert.deepEqual(seen, [], `${m.id}: the last lap's show, in a time trial`);
}
Math.random = dice; console.log('stuck ok');
