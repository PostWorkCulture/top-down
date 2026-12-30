// The lists that describe the bikes must agree, and no grid may hold the same bike or colour twice.
import assert from 'node:assert/strict';
const { STYLES } = await import('../src/cars/models.js'), { DRIVERS, FIELD, OWNER, DOTS, Race } = await import('../src/sim.js'), { MASS } = await import('../src/crash.js'), { ENGINES } = await import('../src/synth.js'), { CARS } = await import('../src/ui/theme.js'), { RATINGS } = await import('../src/stats.js'), { BACKDROPS } = await import('../src/ui/backdrops.js');
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { BIKES, GARAGE, LINEUP } = await import('../src/shape.js');
STYLES.forEach((S, k) => assert.equal(!!S.bike, BIKES.has(k), `${S.name}: drawn as a motorbike, or ridden as one, but not both`));
assert.equal(BIKES.size, STYLES.length, 'every selectable vehicle is a motorbike');
{ // a bike leans into a bend, and is level in the air however it was turning as it left the ground: only a trick you ask for lays it over
  const { bankOf } = await import('../src/car.js'), { place, step } = await import('../src/sim.js'); let flown = 0; assert(bankOf({ yaw: 1.2, speed: 30, air: false }) > 0.5 && bankOf({ yaw: -1.2, speed: 30, air: false }) < -0.5);
  for (const m of MAPS.filter((q) => q.data).slice(0, 4)) { const T = buildTrack(m.data); for (const J of T.jumps) for (const steer of [-1, 1]) { const c = new Race(T, { play: false }).player, from = (J.lip - 12 + T.n) % T.n; c.style = 2; place(T, c, from, 0); c.vx = T.tx[from] * 40; c.vz = T.tz[from] * 40; for (let k = 0; k < 240; k++) { step(T, c, { steer, throttle: 1, brake: false, use: false, manual: true }, 1 / 120); if (!c.air || c.airT < 0.25) continue; flown++; assert(Math.abs(bankOf(c)) === 0, `${m.name}: leans in the air`); } } }
  assert(flown > 1000, `hardly anybody flew: ${flown}`);
}
{ // every bike is at home on loose ground and sprung for jumps
  const { place, step } = await import('../src/sim.js'), { handling } = await import('../src/stats.js'), T = buildTrack({ ...MAPS[0].data, dirt: null, bmx: [], heights: [], camber: [] });
  const stretch = (kind) => { let best = [0, 0]; for (let i = 0, from = 0; i <= T.n; i++) if (i === T.n || T.surf[i] !== T.surf[from]) { if (T.surf[from] === kind && i - from > best[1]) best = [from, i - from]; from = i; } assert(best[1] > 100, `no long run of ${kind} on ${MAPS[0].name}`); return best[0] + 4; };
  const run = (style, kind) => { const i = stretch(kind), c = new Race(T).cars[0]; c.style = style; place(T, c, i, 0); c.vx = T.tx[i] * 40; c.vz = T.tz[i] * 40; for (let k = 0; k < 1.5 * 120; k++) { step(T, c, { steer: 0, throttle: 1, brake: false, use: false, manual: true }, 1 / 120); assert.equal(c.surf, kind); } return c.speed; };
  const lost = (style) => run(style, 'tarmac') - run(style, 'dirt');
  for (const k of BIKES) assert(lost(k) < 1.6, `dirt costs ${STYLES[k].name} ${lost(k).toFixed(1)}`);
  STYLES.forEach((S, k) => { assert(S.pivot && handling(k).soak > 0, `${S.name}: sprung for jumps and drawn as a motocross bike`); assert(S.tyre === 'dirt' && handling(k).rough >= 0.6, `${S.name}: a motocross bike on the wrong tyres`); });
}

for (const [what, list] of Object.entries({ OWNER, DOTS, MASS, ENGINES, RATINGS })) assert.equal(list.length, STYLES.length, `${what} has ${list.length} entries for ${STYLES.length} bikes`);
for (const S of STYLES) { assert(CARS[S.name]?.flood, `${S.name} has no colours in the menus`); assert(BACKDROPS[CARS[S.name].art], `${S.name} has no picture behind it in the menus`); assert(S.wheels.length >= 2 && S.wheels[0].x > 0 && S.wheels[1].x < 0 && S.wheels.every((w) => w.x >= S.wheels[1].x), `${S.name}: axles go front, back, then any in between`); }
RATINGS.forEach((R, k) => { const v = Object.values(R); assert(v.every((n) => Number.isInteger(n) && n >= 1 && n <= 5), `${STYLES[k].name}: ratings run from 1 to 5`); assert.equal(v.reduce((a, b) => a + b), 15, `${STYLES[k].name}: every bike's ratings add up to 15`); });

const race = new Race(buildTrack(MAPS.find((m) => m.data).data), { play: false }), seen = new Set(), who = new Set();
for (let pick = 0; pick < STYLES.length; pick++) for (let turn = 0; turn < 4096; turn += 7) {
  Object.assign(race, { pick, turn }); race.dress(); const styles = race.cars.map((c) => c.style), at = `bike ${pick}, turn ${turn}: ${styles}`; assert.equal(styles[0], pick);
  assert.equal(new Set(styles).size, FIELD, at); assert.equal(new Set(race.cars.map((c) => c.color)).size, FIELD, at); assert.equal(new Set(race.cars.map((c) => c.name)).size, FIELD, at); assert.equal(race.player.name, 'You'); race.cars.forEach((c) => who.add(c.who)); assert(styles.every((k) => STYLES[k]), at); styles.slice(1).forEach((k) => seen.add(k));
}
assert.equal(seen.size, STYLES.length, 'every bike turns up among the others'); assert.equal(who.size, DRIVERS.length, 'every driver gets a turn');
assert(GARAGE.length === STYLES.length && GARAGE.every((k) => STYLES[k] && BIKES.has(k)) && new Set(GARAGE).size === GARAGE.length, 'the menu offers every bike once');
assert.deepEqual(LINEUP.map((k) => STYLES[k].name), ['Goldie', 'Xero', 'Blackout', 'Klix', 'Trixy', 'Scrub', 'Bermo', 'Pinned', 'Helix', 'Roosta'], 'menu bike picker order');
for (let pick = 0; pick < STYLES.length; pick++) { // and a race runs with each one picked
  const r = new Race(race.T || buildTrack(MAPS.find((m) => m.data).data)); Object.assign(r, { pick, turn: pick % 8 }); r.dress(); r.count = 0; const from = r.player.i; for (let k = 0; k < 120 * 8; k++) r.update(1 / 120, { steer: 0, throttle: 1, brake: false, use: k > 480 && !!r.player.item });
  assert(r.cars.every((c) => Number.isFinite(c.x + c.y + c.z + c.vx)), `${STYLES[pick].name}: the race went wrong`); assert(r.player.i !== from, `${STYLES[pick].name} did not move`);
}
console.log(`${STYLES.length} bikes OK`);
