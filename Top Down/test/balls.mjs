// The pool balls: the break, the way through, the alley, and the black on the last lap.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place } from '../src/sim.js';
import { R } from '../src/balls.js';

const M = MAPS.find((m) => m.id === 'pool').data, T = buildTrack(M), dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false, turbo: false };
const far = (r) => r.cars.forEach((c, k) => place(T, c, (T.n * 0.72 + k * 20) | 0, 0)); // parked in the armchair, out of the way
{ // every break leaves a clear way across, with something to steer round, and nothing where cars land
  const shots = new Set(); let near = 0; const N = 12;
  for (let k = 0; k < N; k++) {
    const r = new Race(T), B = r.play.things.balls; B.strike(B.shot); for (let n = 0; n < 1100; n++) B.move(dt, true);
    shots.add(B.shot.v.toFixed(2)); near += B.list.filter((b) => b.id && b.state === 'on' && B.gapAt(b)).length;
    assert(B.wayThrough(), 'the way across is blocked');
    for (const b of B.list) if (b.id && b.state === 'on') {
      for (const [x, z, k2] of M.balls.keep) assert(Math.hypot(b.x - x, b.z - z) > k2 - 2, `ball ${b.id} is where cars land`);
      for (let i = 0; i < T.n; i += 3) if (!T.wild[i] && !T.gap[i] && T.y[i] > -1 && T.y[i] < 5) assert(Math.hypot(b.x - T.x[i], b.z - T.z[i]) > 12 + R - 1, `ball ${b.id} is on the road at ${T.u[i].toFixed(1)}`);
      for (const [x, z, k2] of B.posts) assert(Math.hypot(b.x - x, b.z - z) > R + k2 - 0.3, `ball ${b.id} is in the start flags`);
      for (const c of B.list) if (c.id > b.id && c.state === 'on') assert(Math.hypot(b.x - c.x, b.z - c.z) > R * 2 - 0.3, 'balls overlap');
    }
  }
  assert(shots.size > N - 3, 'every race should break differently'); console.log(`${N} breaks, ${(near / N).toFixed(1)} balls near the way across`);
}
{ // the next break is worked out while you race, so starting again is instant, and it is a different one
  const r = new Race(T), B = r.play.things.balls, a = B.shot; r.reset(); assert.equal(B.shot, a, 'an unseen break is kept'); far(r); r.count = 0; for (let n = 0; n < 120 * 60 && !B.planned; n++) r.update(dt, idle); assert(B.planned, 'the next break was never ready');
  const t0 = performance.now(); r.reset(); assert(performance.now() - t0 < 60, 'starting again should not wait for the break'); assert(B.shot !== a, 'the same break twice');
}
{ // it goes off with the lights, not before
  const r = new Race(T), B = r.play.things.balls, c = B.list[0], x0 = c.x; far(r); r.count = 2; for (let n = 0; n < 60; n++) r.update(dt, idle); assert.equal(c.x, x0, 'too early');
  let clack = 0; for (let n = 0; n < 720; n++) { r.update(dt, idle); clack += r.play.events.filter((e) => e.type === 'clack').length; r.play.events.length = 0; } assert(B.broke && clack > 5, 'no break'); const start = new Race(T).play.things.balls.list, gone = B.list.filter((b) => b.id && (b.state !== 'on' || Math.hypot(b.x - start[b.id].x, b.z - start[b.id].z) > 14)).length; assert(gone > 9, `only ${gone} balls left the rack`); assert.equal(c.state, 'alley');
}
{ // a car shoves a ball, and is slowed but not stopped dead
  const r = new Race(T); r.count = 0; far(r); const p = r.player, B = r.play.things.balls, b = B.list[5]; r.update(dt, idle); for (const q of B.list) if (q !== b) q.state = 'potted';
  const i = B.mid + 60; place(T, p, i, 0, 34); Object.assign(b, { state: 'on', x: T.x[i + 26], z: T.z[i + 26], vx: 0, vz: 0 }); const at = [b.x, b.z];
  for (let n = 0; n < 200; n++) r.update(dt, { ...idle, throttle: 1 }); assert(Math.hypot(b.x - at[0], b.z - at[1]) > 6, 'the ball should roll'); assert(p.speed > 8, `stuck behind it, ${p.speed}`);
}
{ // the cue ball stays in its alley and bowls you over it
  const r = new Race(T); r.count = 0; far(r); const B = r.play.things.balls, c = B.list[0], [a, e] = B.lane;
  for (let n = 0; n < 60 * 120; n++) { r.update(dt, idle); if (c.state === 'alley') { let d = 1e9; for (let i = a - 2; i <= e + 2; i++) d = Math.min(d, Math.hypot(c.x - T.x[i], c.z - T.z[i])); assert(d < 1, 'left the alley'); } }
  const p = r.player; place(T, p, c.i - 30, 0, 30); let up = 0, hit = false; for (let n = 0; n < 900 && !hit; n++) { r.update(dt, { ...idle, throttle: 1 }); hit = p.spin > 0; if (hit) up = p.vy; } assert(hit && up > 5, 'should be bowled over');
}
{ // last lap: the black drops in ahead of the leader, slower than the pack, with room to pass
  const r = new Race(T); r.count = 0; far(r); const p = r.player, B = r.play.things.balls, b = B.list[8]; r.update(dt, idle); place(T, p, 10, 0, 30); p.lap = r.laps - 1; let seen = false, off = 0, ran = 0;
  for (let n = 0; n < 40 * 120; n++) { r.update(dt, idle); if (b.state !== 'loose') continue; seen = true; ran += Math.hypot(b.vx, b.vz) * dt; if (B.lost.down && !T.gap[b.i]) off = Math.max(off, Math.hypot(b.x - T.x[b.i], b.z - T.z[b.i])); }
  assert(seen, 'the black never dropped'); assert(ran > 200, `it only rolled ${ran.toFixed(0)}`); assert(off < 5.2, `it swings out ${off}`); assert(9.4 + 4 - R > 5, 'no room to pass'); assert(b.state !== 'loose', 'it should end up on the cloth');
}
console.log('OK');
