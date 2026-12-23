// Rays that shrink and grow cars (size.js, Ray and Ooze in hazards.js): each works once and wears off, tiny cars are nimble, huge cars
// squash tiny ones and soft things, a shield saves you, the foam comes on the last lap only, and nothing carries over to a new race.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { layout } from '../src/layouts.js';
import { Race, place, step } from '../src/sim.js';
import { collide } from '../src/crash.js';
import { BIG, resize, plain } from '../src/size.js';

const dt = 1 / 120, go = { steer: 0, throttle: 1, brake: false, use: false, manual: true }, normal = (c) => Object.assign(c, plain());
for (const m of MAPS.filter((q) => q.data?.hazards?.some((H) => H.kind === 'ray'))) for (const spec of [null, { reverse: true }, { via: [0, 1] }, { reverse: true, via: [0, 1] }]) {
  const base = buildTrack(m.data), T = spec ? layout(base, spec) : base, name = `${m.name}${spec ? ' ' + JSON.stringify(spec) : ''}`, r = new Race(T, { laps: 3 }), all = r.play.things.hazards.list, rays = all.filter((H) => H.kind === 'ray' && H.i < T.n), ooze = all.find((H) => H.kind === 'ooze'), [c, o] = r.cars; r.count = 0;
  assert(rays.some((H) => H.to === 'tiny') && rays.some((H) => H.to === 'huge'), `${name}: needs a ray of each kind on the road`);
  for (const H of rays) {
    const want = H.to === 'huge' ? 1 : -1; normal(c); H.reset(); r.play.events.length = 0; Object.assign(c, { x: H.x, y: H.y, z: H.z, i: H.i, out: 0, boom: 0 }); for (let k = 0; k < 20; k++) H.update(dt, { cars: [c] });
    assert.equal(c.grown, want, `${name}: the ray at ${H.D.u} did nothing`); assert.equal(r.play.events.filter((e) => e.type === 'size').length, 1, `${name}: a ray should be told once`);
    assert(Math.abs(H.lat) + H.r < T.limit[H.i] + 6 || T.wild[H.i], `${name}: the ray at ${H.D.u} is out of reach`); if (!H.D.full && !T.wild[H.i]) assert(T.limit[H.i] + H.lat > H.r + 1.5 || T.limit[H.i] - H.lat > H.r + 1.5, `${name}: no way past the ray at ${H.D.u}`);
    normal(c); Object.assign(c, { x: H.x, y: H.y + 9, z: H.z }); H.update(dt, { cars: [c] }); assert.equal(c.grown, 0, `${name}: the ray caught a car on another level`);
  }
  // Drives on a straight piece for t seconds
  const flat = (() => { for (let i = 0; i < T.n; i++) { let ok = true; for (let k = -20; k < 90 && ok; k += 5) { const j = T.next(i, k); ok = !T.wild[j] && !T.gap[j] && T.surf[j] === 'tarmac' && Math.abs(T.y[j] - T.y[i]) < 0.1 && T.tx[j] * T.tx[i] + T.tz[j] * T.tz[i] > 0.985; } if (ok) return i; } return -1; })(); assert(flat >= 0, `${name}: no straight to try things on`);
  { // it wears off by itself, back to exactly normal
    for (const to of ['tiny', 'huge']) { place(T, c, flat, 0, 0); normal(c); resize(c, to); let t = 0, seen = 1; while (c.size !== 1 || c.grown) { step(T, c, { ...go, throttle: 0 }, dt); seen = to === 'huge' ? Math.max(seen, c.size) : Math.min(seen, c.size); t += dt; assert(t < 12, `${name}: stayed ${to}`); } assert(Math.abs(seen - BIG[to]) < 0.01, `${name}: only got to ${seen.toFixed(2)}`); assert(t > BIG.secs && t < BIG.secs + 1.5, `${name}: ${to} for ${t.toFixed(1)}s`); }
  }
  { // tiny cars pull away and turn quicker than huge ones
    const run = (to, steer) => { place(T, c, flat, 0, steer ? 30 : 5); normal(c); if (to) { resize(c, to); c.size = BIG[to]; } const h = c.h; for (let k = 0; k < 60; k++) step(T, c, { ...go, steer }, dt); return steer ? Math.abs(c.h - h) : c.speed; }, turn = ['tiny', null, 'huge'].map((q) => run(q, 1)), pull = ['tiny', null].map((q) => run(q, 0));
    assert(turn[0] > turn[1] && turn[1] > turn[2], `${name}: turning ${turn.map((q) => q.toFixed(2))}`); assert(pull[0] > pull[1], `${name}: tiny should pull away faster`);
  }
  { // huge squashes tiny, once, and it pops back up. Normal squashes nobody, and a shield takes it instead
    const bump = (a, b, shield = 0) => { place(T, o, flat, 0, 40); place(T, c, T.next(flat, 5), 0, 8); normal(o); normal(c); for (const [q, to] of [[o, a], [c, b]]) if (to) { resize(q, to); q.size = BIG[to]; } c.shield = shield; c.guard = 0; c.invuln = o.invuln = 0; let flats = 0; for (let k = 0; k < 90; k++) { step(T, o, go, dt); step(T, c, { ...go, throttle: 0.2 }, dt); collide([o, c]); if (c.flattened) { flats++; c.flattened = null; } } return flats; };
    assert.equal(bump('huge', 'tiny'), 1, `${name}: huge should squash tiny once`); assert(c.flat > 0 && c.spare > 0, `${name}: not flat`); for (let k = 0; k < 120 * (BIG.squash + 0.2); k++) step(T, c, go, dt); assert.equal(c.flat, 0, `${name}: stayed flat`);
    assert.equal(bump('huge', null), 0, `${name}: huge should not squash a normal car`); assert.equal(bump(null, 'tiny'), 0, `${name}: a normal car should not squash a tiny one`); assert.equal(bump('huge', 'tiny', 5), 0, `${name}: the shield should take it`); assert.equal(c.shield, 0, `${name}: the shield should be used up`); c.guard = 0;
  }
  for (const S of T.solids.filter((q) => q.crush)) { // soft things stop a normal car and flatten under a huge one, then come back
    const at = (to) => { normal(c); if (to) { resize(c, to); c.size = BIG[to]; } const i = T.near ? T.near(S.x, S.z) : (() => { let b = 0, d = 1e9; for (let k = 0; k < T.n; k++) { const q = Math.hypot(T.x[k] - S.x, T.z[k] - S.z); if (q < d) { d = q; b = k; } } return b; })(); place(T, c, i, 0, 0); const a = Math.atan2(T.tz[i], T.tx[i]), R = (S.r || Math.hypot(S.w, S.d) / 2) + 6; Object.assign(c, { x: S.x - Math.cos(a) * R, z: S.z - Math.sin(a) * R, y: S.y, vx: Math.cos(a) * 34, vz: Math.sin(a) * 34, h: a }); let near = 99; for (let k = 0; k < 80; k++) { step(T, c, go, dt); near = Math.min(near, Math.hypot(c.x - S.x, c.z - S.z)); } return near; };
    S.flatT = 0; const stop = at(null); assert(!(S.flatT > 0) && stop > (S.r || Math.min(S.w, S.d) / 2) * 0.8, `${name}: a normal car went through the ${S.kind}`); at('huge'); assert(S.flatT > 0 && c.crushed === S, `${name}: a huge car should flatten the ${S.kind}`); c.crushed = null; for (let k = 0; k < 60 * 10; k++) r.play.things.hazards.update(1 / 60, { cars: [], order: r.order, laps: 3, count: 0 }); assert(!(S.flatT > 0), `${name}: the ${S.kind} never popped back up`);
  }
  // Whole races
  let sizes = 0, flats = 0, crush = 0; const R = new Race(T, { laps: 3, autopilot: true }), Q = R.play.things.hazards.list.find((H) => H.kind === 'ooze'); let t = 0, out = -1;
  while (t < 260 && R.cars.some((q) => !q.finished)) { R.update(1 / 60, {}); t += 1 / 60; for (const e of R.play.events.splice(0)) { if (e.type === 'size' && e.to !== 'normal') sizes++; if (e.type === 'flatten') flats++; if (e.type === 'crush') crush++; } if (Q.on && out < 0) { out = t; assert(R.order[0].lap >= 2, `${name}: the foam came on lap ${R.order[0].lap + 1}`); } for (const q of R.cars) assert(q.size >= BIG.tiny - 0.01 && q.size <= BIG.huge + 0.01, `${name}: a car got to size ${q.size}`); }
  assert(R.cars.every((q) => q.finished), `${name}: a car never finished`); assert(out > 0 && Q.f === 1, `${name}: nothing happened on the last lap`); assert(sizes > 12, `${name}: only ${sizes} rays taken`);
  for (const P of Q.patches) assert(T.limit[P.i] + P.lat > P.rz + 1.5 || T.limit[P.i] - P.lat > P.rz + 1.5, `${name}: no way round the foam at ${P.u}`);
  resize(R.cars[2], 'huge'); R.cars[2].size = 1.7; for (const S of T.solids) if (S.crush) S.flatT = 5; R.reset(); assert(!Q.on && Q.f === 0 && R.cars.every((q) => q.size === 1 && !q.grown && !q.flat) && T.solids.every((S) => !(S.flatT > 0)), `${name}: a new race should start fresh`);
  console.log(`${name}: ${rays.length} rays, ${sizes} taken, ${flats} squashed, ${crush} things flattened`); assert(ooze);
}
console.log('OK');
