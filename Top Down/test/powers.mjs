// What each pickup does to other cars, when the sign says FINISH, and what the results screen says. Rockets are in gear.mjs too.
import assert from 'node:assert/strict';
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, place, step } = await import('../src/sim.js'), { PLAY } = await import('../src/play.js'), { GEAR } = await import('../src/gear.js'), { collide } = await import('../src/crash.js'), { lastLap } = await import('../src/shapes.js'), { SECOND, LOST, verdict, missedIt } = await import('../src/ui/sayings.js');
const T = buildTrack(MAPS.find((m) => m.id === 'island').data), dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
// A level, straight stretch with nothing on it
let flat = -1; for (let i = 60; i < T.n && flat < 0; i++) { let ok = true; for (let k = -20; k < 90; k++) { const q = T.next(i, k); if (T.gap[q] || T.wild[q] || T.lump[q] || T.lean[q] || Math.abs(T.k[q]) > 0.01 || Math.abs(T.slope[q]) > 0.05) ok = false; } if (ok) flat = i; } assert(flat > 0, 'no straight to test on');
const fresh = () => { const r = new Race(T); r.count = 0; r.cars.forEach((c, k) => { place(T, c, T.next(flat, 700 + k * 40), 0); c.lap = 0; }); return r; };

{ // a rocket: knocked over and slowed, never off the road or in pieces, and going again soon after
  const r = fresh(), [p, a] = r.cars; place(T, p, flat, 0, 30); place(T, a, T.next(flat, 30), 0, 30); r.play.gear.launch(p, r.cars); let bang = null, down = 0, slow = 99;
  for (let k = 0; k < 120 * 6; k++) { r.update(dt, idle); for (const e of r.play.events.splice(0)) if (e.type === 'bang' && e.car === a.id) bang = { ...e, v: Math.hypot(a.vx, a.vz) }; if (a.flipT > 0 || a.spin > 0) down += dt; if (bang) slow = Math.min(slow, bang.v); assert(!a.respawned && !(a.out > 0), 'it stays on the road'); }
  assert(bang, 'the one ahead should be hit'); assert.equal(bang.by, p.id); assert(down > 0.5 && down < 2.5, `down for ${down.toFixed(2)}`); assert(slow < 24, `still doing ${slow.toFixed(0)}`); assert(!a.flipT && !a.spin && Math.abs(a.lat) < T.limit[a.i] + T.verge[a.i * 2 + (a.lat < 0 ? 0 : 1)] + 1, `should be up again, ${a.lat.toFixed(1)} from the middle, ${a.flipT} ${a.spin}`);
}
{ // a shockwave: close cars roll over, further ones spin, and it stops somewhere
  const r = fresh(), [p, near, far, out] = r.cars; place(T, p, flat, 0, 20); place(T, near, T.next(flat, 6), 0, 20); place(T, far, T.next(flat, 19), 0, 20); place(T, out, T.next(flat, PLAY.blast + 6), 0, 20); r.play.blast(p, r.cars);
  assert(near.flipT > 0, 'the near one should roll'); assert(far.spin > 0 && !(far.flipT > 0), 'the far one should spin'); assert(!out.spin && !out.flipT);
}
{ // oil: a big puddle that catches several cars
  const r = fresh(), [p, a] = r.cars; place(T, p, flat, 0, 20); r.play.spill(p); const s = r.play.slicks[0]; for (const lat of [3, -3]) { a.spin = 0; place(T, a, s.i, s.lat + lat, 25); a.speed = 25; r.play.update(dt, r); assert(a.spin > 1.3, `missed it from ${lat} away`); a.spin = 0; place(T, a, T.next(flat, 900), 0); } assert.equal(r.play.slicks.length, 1);
}
{ // a shield makes you the heavy one (your nose just into the tail of the car ahead)
  const push = (shield) => { const r = fresh(), [p, a] = r.cars; place(T, p, flat, 0, 34); place(T, a, T.next(flat, 5), 0, 24); p.shield = shield; const v = a.speed = 24; collide([p, a]); return Math.hypot(a.vx, a.vz) - v; }; assert(push(5) > push(0) * 1.2, `${push(5).toFixed(1)} against ${push(0).toFixed(1)}`);
}
{ // a boost from a pickup beats the arrows
  const top = (zoom) => { const r = fresh(), p = r.player; place(T, p, flat, 0, 40); p.boost = 1.3; p.zoom = zoom; for (let k = 0; k < 130; k++) step(T, p, { ...idle, throttle: 1, manual: true }, dt); return p.speed; }; assert(top(GEAR.turbo) > top(0) + 1.5, `${top(GEAR.turbo).toFixed(1)} against ${top(0).toFixed(1)}`);
}
{ // the sign
  const race = (o) => ({ autopilot: false, count: 0, over: false, laps: 3, player: { lap: 0 }, ...o });
  assert(!lastLap(race())); assert(!lastLap(race({ player: { lap: 1 } }))); assert(lastLap(race({ player: { lap: 2 } }))); assert(lastLap(race({ over: true, player: { lap: 3 } }))); assert(!lastLap(race({ autopilot: true, player: { lap: 2 } }))); assert(!lastLap(race({ laps: 1, player: { lap: -1 } })), 'START until you cross it'); assert(lastLap(race({ laps: 1 }))); assert(!lastLap(race({ laps: Infinity, player: { lap: 9 } })));
}
{ // the sayings
  assert.equal(verdict(0), 'Winner'); assert.equal(verdict(1), SECOND); const seen = new Set(); let was = ''; for (let k = 0; k < 900; k++) { const s = verdict(2 + (k % 4)); assert(LOST.includes(s)); assert.notEqual(s, was); seen.add(was = s); } assert.equal(seen.size, LOST.length); for (let k = 0; k < 200; k++) { const s = missedIt(); assert(LOST.includes(s) && !s.startsWith('They')); }
}
console.log('powers OK');
