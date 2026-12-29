// The lists that describe the cars must agree, and no grid may hold the same car or colour twice.
import assert from 'node:assert/strict';
const { STYLES } = await import('../src/cars/models.js'), { DRIVERS, FIELD, OWNER, DOTS, Race } = await import('../src/sim.js'), { MASS } = await import('../src/crash.js'), { ENGINES } = await import('../src/synth.js'), { CARS } = await import('../src/ui/theme.js'), { RATINGS } = await import('../src/stats.js'), { BACKDROPS } = await import('../src/ui/backdrops.js');
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { BIKES, BIKES_ONLY, GARAGE } = await import('../src/shape.js');
STYLES.forEach((S, k) => assert.equal(!!S.bike, BIKES.has(k), `${S.name}: drawn as a motorbike, or ridden as one, but not both`));
{ // a bike leans into a bend, and is level in the air however it was turning as it left the ground: only a trick you ask for lays it over
  const { bankOf } = await import('../src/car.js'), { place, step } = await import('../src/sim.js'); let flown = 0; assert(bankOf({ yaw: 1.2, speed: 30, air: false }) > 0.5 && bankOf({ yaw: -1.2, speed: 30, air: false }) < -0.5);
  for (const m of MAPS.filter((q) => q.data).slice(0, 4)) { const T = buildTrack(m.data); for (const J of T.jumps) for (const steer of [-1, 1]) { const c = new Race(T, { play: false }).player, from = (J.lip - 12 + T.n) % T.n; c.style = 14; place(T, c, from, 0); c.vx = T.tx[from] * 40; c.vz = T.tz[from] * 40; for (let k = 0; k < 240; k++) { step(T, c, { steer, throttle: 1, brake: false, use: false, manual: true }, 1 / 120); if (!c.air || c.airT < 0.25) continue; flown++; assert(Math.abs(bankOf(c)) === 0, `${m.name}: leans in the air`); } } }
  assert(flown > 1000, `hardly anybody flew: ${flown}`);
}
{ // the motorbikes are at home on loose ground: flat out, each loses much less of its speed on dirt than a car does
  const { place, step } = await import('../src/sim.js'), { handling } = await import('../src/stats.js'), T = buildTrack({ ...MAPS[0].data, dirt: null, bmx: [], heights: [], camber: [] }) /* level tarmac and level dirt, as only the surface is being compared */, road = 0, dirt = [...BIKES].filter((k) => handling(k).rough); // road: a car
  const stretch = (kind) => { let best = [0, 0]; for (let i = 0, from = 0; i <= T.n; i++) if (i === T.n || T.surf[i] !== T.surf[from]) { if (T.surf[from] === kind && i - from > best[1]) best = [from, i - from]; from = i; } assert(best[1] > 100, `no long run of ${kind} on ${MAPS[0].name}`); return best[0] + 4; };
  const run = (style, kind) => { const i = stretch(kind), c = new Race(T).cars[0]; c.style = style; place(T, c, i, 0); c.vx = T.tx[i] * 40; c.vz = T.tz[i] * 40; for (let k = 0; k < 1.5 * 120; k++) { step(T, c, { steer: 0, throttle: 1, brake: false, use: false, manual: true }, 1 / 120); assert.equal(c.surf, kind); } return c.speed; };
  const lost = (style) => run(style, 'tarmac') - run(style, 'dirt');
  assert(!handling(road).rough && dirt.length === BIKES.size && lost(road) > 1); for (const k of dirt) assert(lost(k) < lost(road) * 0.6, `dirt costs ${STYLES[k].name} ${lost(k).toFixed(1)} and a car ${lost(road).toFixed(1)}`);
  // and every motocross bike, which is the ones with a back wheel that swings on a pivot, is sprung to come down hard off a jump and loses little on loose ground
  STYLES.forEach((S, k) => { assert.equal(!!S.pivot, handling(k).soak > 0, `${S.name}: sprung for jumps, or drawn as a motocross bike, but not both`); if (S.pivot) assert(S.tyre === 'dirt' && handling(k).rough >= 0.6, `${S.name}: a motocross bike on the wrong tyres`); });
}

for (const [what, list] of Object.entries({ OWNER, DOTS, MASS, ENGINES, RATINGS })) assert.equal(list.length, STYLES.length, `${what} has ${list.length} entries for ${STYLES.length} cars`);
for (const S of STYLES) { assert(CARS[S.name]?.flood, `${S.name} has no colours in the menus`); assert(BACKDROPS[CARS[S.name].art], `${S.name} has no picture behind it in the menus`); assert(S.wheels.length >= 2 && S.wheels[0].x > 0 && S.wheels[1].x < 0 && S.wheels.every((w) => w.x >= S.wheels[1].x), `${S.name}: axles go front, back, then any in between`); }
RATINGS.forEach((R, k) => { const v = Object.values(R); assert(v.every((n) => Number.isInteger(n) && n >= 1 && n <= 5), `${STYLES[k].name}: ratings run from 1 to 5`); assert.equal(v.reduce((a, b) => a + b), 15, `${STYLES[k].name}: every car's ratings add up to 15`); });

const race = new Race(buildTrack(MAPS.find((m) => m.data).data), { play: false }), seen = new Set(), who = new Set();
for (let pick = 0; pick < STYLES.length; pick++) for (let turn = 0; turn < 4096; turn += 7) {
  Object.assign(race, { pick, turn }); race.dress(); const styles = race.cars.map((c) => c.style), at = `car ${pick}, turn ${turn}: ${styles}`; assert.equal(styles[0], pick);
  assert.equal(new Set(styles).size, FIELD, at); assert.equal(new Set(race.cars.map((c) => c.color)).size, FIELD, at); assert.equal(new Set(race.cars.map((c) => c.name)).size, FIELD, at); assert.equal(race.player.name, 'You'); race.cars.forEach((c) => who.add(c.who)); assert(styles.every((k) => STYLES[k]), at); styles.slice(1).forEach((k) => seen.add(k));
}
assert.equal(seen.size, STYLES.length, 'every car turns up among the others'); assert.equal(who.size, DRIVERS.length, 'every driver gets a turn');
{ // ride a motorbike and the others come on theirs, all of them while the cars are put away; drive a car and few do, and none in a cup, whose races are numbered below 8
  const bikes = (pick, turns) => { let n = 0; for (const turn of turns) { Object.assign(race, { pick, turn }); race.dress(); n += race.cars.slice(1).filter((c) => BIKES.has(c.style)).length; } return n / turns.length; }, all = [...Array(4096).keys()], riding = bikes(14, all), driving = bikes(0, all);
  assert((BIKES_ONLY ? riding === FIELD - 1 : riding > 3) && driving > 0.3 && driving < 1.5, `motorbikes among the other five: ${riding.toFixed(2)} when you ride one, ${driving.toFixed(2)} when you drive`); assert.equal(bikes(0, all.slice(0, 8)), 0, 'no motorbikes against a car in a cup'); assert(bikes(14, all.slice(0, 8)) > 3, 'and motorbikes against one');
  assert(GARAGE.length > 1 && GARAGE.every((k) => STYLES[k] && (!BIKES_ONLY || BIKES.has(k))) && new Set(GARAGE).size === GARAGE.length, 'the menu offers what is not put away, each once');
}
for (let pick = 0; pick < STYLES.length; pick++) { // and a race runs with each one picked
  const r = new Race(race.T || buildTrack(MAPS.find((m) => m.data).data)); Object.assign(r, { pick, turn: pick % 8 }); r.dress(); r.count = 0; const from = r.player.i; for (let k = 0; k < 120 * 8; k++) r.update(1 / 120, { steer: 0, throttle: 1, brake: false, use: k > 480 && !!r.player.item });
  assert(r.cars.every((c) => Number.isFinite(c.x + c.y + c.z + c.vx)), `${STYLES[pick].name}: the race went wrong`); assert(r.player.i !== from, `${STYLES[pick].name} did not move`);
}
console.log(`${STYLES.length} cars OK`);
