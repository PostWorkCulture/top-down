// The lists that describe the cars must agree, and no grid may hold the same car or colour twice.
import assert from 'node:assert/strict';
const { STYLES } = await import('../src/cars/models.js'), { DRIVERS, FIELD, OWNER, DOTS, Race } = await import('../src/sim.js'), { MASS } = await import('../src/crash.js'), { ENGINES } = await import('../src/synth.js'), { CARS } = await import('../src/ui/theme.js'), { RATINGS } = await import('../src/stats.js'), { BACKDROPS } = await import('../src/ui/backdrops.js');
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { BIKES } = await import('../src/shape.js');
STYLES.forEach((S, k) => assert.equal(!!S.bike, BIKES.has(k), `${S.name}: drawn as a motorbike, or ridden as one, but not both`));
{ // the scrambler is at home on loose ground: flat out it loses much less of its speed on dirt than the road bike does, which is the faster of the two on tarmac
  const { place, step } = await import('../src/sim.js'), { handling } = await import('../src/stats.js'), T = buildTrack(MAPS[0].data), [road, loose] = [...BIKES].sort((a, b) => handling(a).rough - handling(b).rough);
  const stretch = (kind) => { let best = [0, 0]; for (let i = 0, from = 0; i <= T.n; i++) if (i === T.n || T.surf[i] !== T.surf[from]) { if (T.surf[from] === kind && i - from > best[1]) best = [from, i - from]; from = i; } assert(best[1] > 100, `no long run of ${kind} on ${MAPS[0].name}`); return best[0] + 4; };
  const run = (style, kind) => { const i = stretch(kind), c = new Race(T).cars[0]; c.style = style; place(T, c, i, 0); c.vx = T.tx[i] * 40; c.vz = T.tz[i] * 40; for (let k = 0; k < 1.5 * 120; k++) { step(T, c, { steer: 0, throttle: 1, brake: false, use: false, manual: true }, 1 / 120); assert.equal(c.surf, kind); } return c.speed; };
  const lost = (style) => run(style, 'tarmac') - run(style, 'dirt');
  assert(handling(loose).rough > 0 && !handling(road).rough); assert(lost(road) > 1 && lost(loose) < lost(road) * 0.6, `dirt costs the scrambler ${lost(loose).toFixed(1)} and the road bike ${lost(road).toFixed(1)}`); assert(run(road, 'tarmac') > run(loose, 'tarmac'), 'on the road the road bike is the quicker');
}

for (const [what, list] of Object.entries({ OWNER, DOTS, MASS, ENGINES, RATINGS })) assert.equal(list.length, STYLES.length, `${what} has ${list.length} entries for ${STYLES.length} cars`);
for (const S of STYLES) { assert(CARS[S.name]?.flood, `${S.name} has no colours in the menus`); assert(BACKDROPS[CARS[S.name].art], `${S.name} has no picture behind it in the menus`); assert(S.wheels.length >= 2 && S.wheels[0].x > 0 && S.wheels[1].x < 0 && S.wheels.every((w) => w.x >= S.wheels[1].x), `${S.name}: axles go front, back, then any in between`); }
RATINGS.forEach((R, k) => { const v = Object.values(R); assert(v.every((n) => Number.isInteger(n) && n >= 1 && n <= 5), `${STYLES[k].name}: ratings run from 1 to 5`); assert.equal(v.reduce((a, b) => a + b), 15, `${STYLES[k].name}: every car's ratings add up to 15`); });

const race = new Race(buildTrack(MAPS.find((m) => m.data).data), { play: false }), seen = new Set(), who = new Set();
for (let pick = 0; pick < STYLES.length; pick++) for (let turn = 0; turn < 512; turn += 5) {
  Object.assign(race, { pick, turn }); race.dress(); const styles = race.cars.map((c) => c.style), at = `car ${pick}, turn ${turn}: ${styles}`; assert.equal(styles[0], pick);
  assert.equal(new Set(styles).size, FIELD, at); assert.equal(new Set(race.cars.map((c) => c.color)).size, FIELD, at); assert.equal(new Set(race.cars.map((c) => c.name)).size, FIELD, at); assert.equal(race.player.name, 'You'); race.cars.forEach((c) => who.add(c.who)); assert(styles.every((k) => STYLES[k]), at); styles.slice(1).forEach((k) => seen.add(k));
}
assert.equal(seen.size, STYLES.length, 'every car turns up among the others'); assert.equal(who.size, DRIVERS.length, 'every driver gets a turn');
for (let pick = 0; pick < STYLES.length; pick++) { // and a race runs with each one picked
  const r = new Race(race.T || buildTrack(MAPS.find((m) => m.data).data)); Object.assign(r, { pick, turn: pick % 8 }); r.dress(); r.count = 0; const from = r.player.i; for (let k = 0; k < 120 * 8; k++) r.update(1 / 120, { steer: 0, throttle: 1, brake: false, use: k > 480 && !!r.player.item });
  assert(r.cars.every((c) => Number.isFinite(c.x + c.y + c.z + c.vx)), `${STYLES[pick].name}: the race went wrong`); assert(r.player.i !== from, `${STYLES[pick].name} did not move`);
}
console.log(`${STYLES.length} cars OK`);
