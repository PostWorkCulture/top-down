// Nothing left over from the last race, no free laps, and a car in pieces is out of the fight.
import assert from 'node:assert';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, step, place, respawn } from '../src/sim.js';
import { clock } from '../src/ui/theme.js';

const dt = 1 / 120, tracks = MAPS.filter((m) => m.data).map((m) => [m.name, buildTrack(m.data)]), T1 = tracks[1][1];

// Everything that marks "this just happened" is cleared when a race restarts
{
  const race = new Race(T1), flags = ['newLap', 'ballT', 'trainT', 'rockT', 'padT', 'dunk', 'plunge', 'entered', 'scrape', 'bounced', 'flipped', 'broke', 'styled', 'fluffed', 'trick', 'trickT', 'heldT', 'queued', 'did', 'bank', 'loop', 'loopV', 'loops', 'carry', 'smack', 'off', 'low'];
  for (const c of race.cars) for (const k of flags) c[k] = 1;
  race.reset(); for (const c of race.cars) for (const k of flags) assert(!c[k], `${k} was left over from the last race`);
}

// Being put back behind the line must not count as another lap
for (const [name, T] of tracks) {
  const race = new Race(T, { play: false }), c = race.player; race.count = 0; place(T, c, 4, 0, 0); c.lap = 0; c.safe = T.n - 3; respawn(T, c);
  for (let k = 0; k < 400; k++) step(T, c, { steer: 0, throttle: 1, manual: true }, dt);
  assert(c.lap <= 0, `${name}: a free lap for being put back behind the line`);
}

// A car off the course keeps its pickup, and nobody can hit it
{
  const race = new Race(T1), [a, b] = race.cars; race.count = 0; place(T1, a, 60, 0, 0); place(T1, b, 66, 0, 0);
  b.out = 1; race.play.events.length = 0; race.play.blast(a, race.cars);
  assert(!race.play.events.some((e) => e.type === 'blasted' && e.car === b.id), 'the blast hit a car off the course'); assert(race.play.gear.prey(a, [a, b]) !== b, 'a rocket aimed at a car off the course');
  a.item = 'shield'; a.out = 0.5; a.back = 60; step(T1, a, { steer: 0, throttle: 1, use: true, manual: true }, dt);
  assert(a.item, 'a pickup was wasted while off the course');
}

assert.equal(clock(59.997), '1:00.00'); assert.equal(clock(119.996), '2:00.00'); assert.equal(clock(59.99), '0:59.99');
console.log('restart ok');
