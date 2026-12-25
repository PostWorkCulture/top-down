// Six cars a race, and a little help for whoever is a long way behind: none when it is close, and never too fast for a jump.
import assert from 'node:assert/strict';
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, FIELD, DRIVERS, CATCH, aiInput, place } = await import('../src/sim.js'), { RIVALS } = await import('../src/rules.js');
const T = buildTrack(MAPS.find((m) => m.id === 'island').data), dt = 1 / 120;

assert.equal(FIELD, 6);
for (const { name, level } of RIVALS) {
  const r = new Race(T, { play: false, level }), at = r.order.indexOf(r.player); assert.equal(r.cars.length, FIELD); assert.equal(new Set(r.order).size, FIELD);
  assert(r.cars.every((c) => c.skill > 0.7 && c.skill < 1.1), `${name}: ${r.cars.map((c) => c.skill)}`); assert(at >= 0); if (level.slot !== undefined) assert.equal(at, level.slot, name);
}
{ // the same turn brings the same drivers, and another brings others
  const r = new Race(T, { play: false }), who = (turn) => { r.turn = turn; r.dress(); return r.cars.map((c) => c.who).join(); };
  assert.equal(who(77), who(77)); assert(new Set(Array.from({ length: 40 }, (_, k) => who(k * 8))).size > 20); assert.equal(new Race(T, { play: false, field: DRIVERS.length }).cars.length, DRIVERS.length);
}
{ // computer drivers
  const r = new Race(T, { play: false }), c = r.cars[2]; c.lap = 1; c.lag = c.chase = 0; const usual = c.skill * (T.map.pace || 1), pace = (gap) => aiInput(T, c, [c], 0, r.progress(c) + gap).pace / usual, same = (a, b) => assert(Math.abs(a - b) < 1e-9, `${a}, not ${b}`);
  for (const gap of [0, 50, -50]) same(pace(gap), 1); same(pace(2000), 1 + CATCH.rivals); same(pace(-2000), 1 - CATCH.wait); assert(pace(200) > 1 && pace(200) < pace(350)); assert(CATCH.rivals <= 0.12 && CATCH.you <= 0.08, 'only a little help');
}
{ // you: the same stretch of road, with the next car just ahead and then far ahead
  const top = (gap) => {
    const r = new Race(T, { play: false }), p = r.player; r.count = 0; place(T, p, 60, 0, 40); p.lap = 0; let best = 0;
    for (let k = 0; k < 200; k++) { for (const c of r.cars) if (c !== p) { place(T, c, T.next(p.i, gap + c.id * 5), 0, 0); c.lap = 0; } r.rank(); r.update(dt, { steer: 0, throttle: 1, brake: false, use: false }); best = Math.max(best, p.speed); }
    return best;
  };
  const near = top(30), away = top(600); assert(away > near * 1.02 && away < near * (1.02 + CATCH.you), `${near.toFixed(1)} and ${away.toFixed(1)}`);
}
console.log('field OK');
