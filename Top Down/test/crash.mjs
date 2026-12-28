// Cars hitting cars: weight, spin, rolling over, shields and going through barriers.
import assert from 'node:assert/strict';
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, place, respawn, step } = await import('../src/sim.js'), { HIT, MASS, collide } = await import('../src/crash.js'), { BIKES, FOOT } = await import('../src/shape.js');
const T = buildTrack(MAPS[0].data), dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
const pair = (styles = [0, 0]) => { const r = new Race(T); r.count = 0; const [a, b] = r.cars; r.cars.forEach((c, k) => place(T, c, 1500 + k * 60, 0)); place(T, a, 100, 0); place(T, b, 100, 0); a.style = styles[0]; b.style = styles[1]; for (const c of [a, b]) { c.h = 0; c.vx = c.vz = 0; c.y = 4; } return [a, b, r]; };
const put = (c, x, z, h, v) => { c.x = 1000 + x; c.z = 1000 + z; c.h = h; c.vx = Math.cos(h) * v; c.vz = Math.sin(h) * v; };

{ // from behind: the front car is shoved on, the back one slows, and nothing is gained from nowhere
  const [a, b] = pair(); put(a, 0, 0, 0, 40); put(b, 4.7, 0, 0, 25); collide([a, b]);
  assert(b.vx > 32 && a.vx < 33 && b.vx > a.vx); assert(Math.abs(a.vx + b.vx - 65) < 1e-6, 'momentum'); assert.equal(b.by, 0); assert(!b.flipT, 'a shunt does not roll anyone');
}
{ // cars end up apart, whatever angle they meet at
  for (let k = 0; k < 24; k++) { const [a, b] = pair(); put(a, 0, 0, k * 0.26, 0); put(b, Math.cos(k) * 1.5, Math.sin(k) * 1.5, k * 0.7, 0); for (let n = 0; n < 30; n++) collide([a, b]); assert([a.x, a.z, b.x, b.z].every(Number.isFinite)); assert(Math.hypot(a.x - b.x, a.z - b.z) > 2.2, `still overlapping at ${k}`); }
}
{ // the heavy one wins
  const heavy = MASS.indexOf(Math.max(...MASS)), light = MASS.indexOf(Math.min(...MASS)), [a, b] = pair([heavy, light]); put(a, 0, 0, 0, 20); put(b, FOOT[heavy][0] + FOOT[light][0] - 0.2, 0, Math.PI, 20); collide([a, b]); assert(Math.abs(20 - a.vx) < Math.abs(-20 - b.vx)); // nose to nose, however long each is
}
{ // a motorbike does not roll: a hard hit in the side puts it down on its side, where it stays on the ground and slows, and then it is picked up and rides on.
  // It goes down to a hit that a car would only feel
  const bike = [...BIKES][0], hit = (style, v) => { const [a, b, r] = pair([0, style]), i = 100; place(T, b, i, 0, 20); place(T, a, i, -FOOT[0][0] - FOOT[style][2] + 0.3); a.h = Math.atan2(T.nz[i], T.nx[i]); a.vx = T.nx[i] * v; a.vz = T.nz[i] * v; collide([a, b]); return [b, r]; };
  const [b, r] = hit(bike, 30); assert(b.flipT > 0 && !b.air, 'should go down, and not leave the ground'); const was = Math.hypot(b.vx, b.vz); let most = 0, up = 0; for (let k = 0; k < 3 * 120; k++) { step(T, b, { ...idle, throttle: 1 }, dt); most = Math.max(most, Math.abs(b.roll)); up = Math.max(up, b.y - T.y[b.i]); if (k === 100) assert(Math.hypot(b.vx, b.vz) < was, 'it scrapes along, slowing'); }
  assert(most > 1.2 && most <= HIT.lie + 1e-9, `lies on its side, and no further: ${most}`); assert(up < 1.5, `stays down: ${up}`); assert(b.roll === 0 && !b.flipT && b.speed > 5, 'picked up, and away again');
  const v = [...Array(30).keys()].map((k) => 8 + k).find((q) => hit(bike, q)[0].flipT > 0); assert(v && !hit(0, v)[0].flipT, `a hit of ${v} fells the motorbike and not a car`);
}
{ // clipping a back corner turns a car round
  const [a, b] = pair(); put(a, 0, 0, 0, 40); put(b, 5.2, 1.6, 0, 28); collide([a, b]); assert(Math.abs(b.twist) > 0.4, `twist ${b.twist}`); // its nose just reaches the other's tail, off to one side
}
const drive = (r, c, secs, cmd = idle) => { let rolled = 0, back = 0, out = 0; for (let k = 0; k < secs * 120; k++) { step(T, c, cmd, dt); rolled = Math.max(rolled, Math.abs(c.roll)); if (c.out > 0) out = 1; if (c.respawned) { back++; c.respawned = 0; } } return { rolled, back, out }; };
const side = (c, i, lat, v) => { place(T, c, i, lat); c.vx = T.nx[i] * v; c.vz = T.nz[i] * v; }; // sliding sideways
{ // a hard hit in the side rolls a car, which lands back on its wheels and carries on. A gentle one does not
  const run = (v) => { const [a, b, r] = pair(), i = 100; place(T, b, i, 0, 20); place(T, a, i, -3.6); a.h = Math.atan2(T.nz[i], T.nx[i]); a.vx = T.nx[i] * v; a.vz = T.nz[i] * v; a.boost = v > 20 ? 1 : 0; collide([a, b]); return [b, r]; };
  const [b, r] = run(30); assert(b.flipT > 0, 'should roll'); assert.equal(b.flipped.by, 0); const d = drive(r, b, 3); assert(d.rolled > 5.5); assert.equal(b.roll, 0); assert(!b.air && !b.flipT);
  assert(!run(9)[0].flipT);
  { const [a, c] = pair(); c.shield = 3; put(c, 0, 0, 0, 0); put(a, 0, -3.6, Math.PI / 2, 40); collide([a, c]); assert(!c.flipT && c.shield === 0 && c.popped, 'a shield takes it'); }
}
{ // knocked through a fence and put back; the same slide without a hit just bounces off
  const f = [...Array(T.n).keys()].find((i) => [...Array(40)].every((_, k) => T.edge[(i + k) % T.n] === 'fence' && !T.cut[(i + k) % T.n] && !T.gap[(i + k) % T.n])) + 20, w = 100;
  const go = (i, v, knock) => { const [a, , r] = pair(); side(a, i, 6, v); a.knock = knock; a.knockBy = 1; a.daze = 0.5; const d = drive(r, a, 4); assert(!a.out && Math.abs(a.lat) <= T.limit[a.i] + 0.5, 'should be back on the road'); return d; };
  assert(go(f, 24, 1).out, 'through the fence'); assert.equal(go(f, 24, 1).back, 1, 'put back once'); assert(!go(f, 24, 0).out, 'no hit, no hole'); assert(!go(w, 14, 1).out, 'walls hold'); assert(go(w, 44, 1).out, 'over the wall');
}
for (const m of MAPS.filter((q) => q.data)) { // missing the same bend on a short cut over and over must not trap anyone
  const M = buildTrack(m.data); for (const B of M.branches) { const c = new Race(M).player; c.lap = 0; let n = 0; do { place(M, c, B.start + (B.len >> 2), 0); c.lap = 0; respawn(M, c); n++; } while (c.i >= M.n && n < 9); assert(n <= 3, `${m.name}, ${B.name}: put back on it ${n} times`); }
}
for (const m of MAPS.filter((q) => q.data)) { // whole races: some wrecks, not a demolition derby, and everyone finishes
  const M = buildTrack(m.data); let flips = 0, holes = 0, resets = 0, worst = 0, N = 0; const most = m.data.bounce ? 20 : 14, wild = () => flips / N >= most || holes / N >= 8;
  while (N < 4 || (wild() && N < 12)) { // four races are a small sample, so one that looks too rough is judged on twelve
    N++; const r = new Race(M, { autopilot: true }); let n = 0; while (r.cars.some((c) => !c.finished) && n++ < 60000) { r.update(dt, {}); for (const e of r.play.events) { if (e.type === 'flip') flips++; if (e.type === 'breach') holes++; } r.play.events.length = 0; for (const c of r.cars) { if (c.respawned) { resets++; c.respawned = 0; } assert(Number.isFinite(c.x + c.y + c.z + c.vx + c.h)); } } assert(r.cars.every((c) => c.finished), `${m.name}: someone never finished`); worst = Math.max(worst, ...r.cars.map((c) => c.finished)); }
  console.log(`${m.name}: per race, rolled over ${flips / N}, through barriers ${holes / N}, put back ${resets / N}, slowest finish ${worst.toFixed(0)}s`); assert(!wild()); // rolling balls knock more cars over
}
console.log('OK');
