// Ground that leans, with holes in the road and marbles rolling about (Pit and Tilt in hazards.js): a hole swallows a car and
// gives it back, there is always room to pass one, a lean pushes everybody to the low side without throwing them off, and the
// marbles stay where they belong. The last-lap marbles come out on the last lap only.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { layout } from '../src/layouts.js';
import { Race, place, step } from '../src/sim.js';

const dt = 1 / 120, go = { steer: 0, throttle: 1, brake: false, use: false, manual: true };
for (const m of MAPS.filter((q) => q.data?.hazards?.some((H) => H.kind === 'tilt'))) for (const spec of [null, { reverse: true }, { via: [0, 1] }]) {
  const base = buildTrack(m.data), T = spec ? layout(base, spec) : base, name = `${m.name}${spec ? ' ' + JSON.stringify(spec) : ''}`, r = new Race(T, { laps: 3 }), all = r.play.things.hazards.list, pits = all.filter((H) => H.kind === 'pit' && H.i < T.n), tilt = all.find((H) => H.kind === 'tilt'), c = r.player; r.count = 0;
  if (tilt.D.rolling) assert(pits.length > 1, `${name}: no holes in the road`);
  for (const H of pits) {
    for (const v of [18, 38, 52]) { // straight at it, at any speed: down, once, and back on the road
      place(T, c, T.next(H.i, -9), H.lat, v); c.respawned = 0; H.reset(); r.play.events.length = 0; let k = 0, down = 0; while (!c.respawned && k++ < 480) { step(T, c, go, dt); H.update(dt, { cars: [c] }); if (c.sunk) down++; }
      assert(down, `${name}: drove over the hole at ${H.D.u} at ${v}`); assert(c.respawned && !c.sunk && !c.blown, `${name}: the hole at ${H.D.u} kept the car`); assert(k < 300, `${name}: ${(k * dt).toFixed(1)}s to come back from the hole at ${H.D.u}`);
      assert.equal(r.play.events.filter((e) => e.type === 'sink').length, 1, `${name}: a fall should be told once`); assert(Math.abs(c.lat) < T.limit[c.i] && !T.gap[c.i], `${name}: put back off the road`);
      for (let q = 0; q < 200; q++) step(T, c, { ...go, throttle: 0 }, dt); assert(!c.sunk, `${name}: put back beside the hole at ${H.D.u} and fell straight in again`);
    }
    place(T, c, T.next(H.i, -9), -Math.sign(H.lat) * 3, 40); for (let q = 0; q < 60; q++) { step(T, c, go, dt); assert(!c.sunk, `${name}: no way past the hole at ${H.D.u}`); }
  }
  { // Every way it can lean pushes towards the low side, and it is level again afterwards
    const marbles = tilt.marbles; tilt.marbles = []; const seen = [];
    for (let go2 = 0; go2 < 24; go2++) { tilt.t = tilt.D.period - tilt.D.lean - dt / 2; tilt.way = -1; let way = -1, vx = 0, vz = 0; const o = { ...c, x: c.x, y: 0, z: c.z, vx: 0, vz: 0, lat: 0, air: false, out: 0, boom: 0 }, quiet = { cars: [o], order: r.order, laps: r.laps, count: 0, player: c, human: () => false }; for (let q = 0; q < 120 * (tilt.D.lean + 0.2); q++) { tilt.update(dt, quiet); if (tilt.way >= 0) way = tilt.way; vx = o.vx; vz = o.vz; }
      const W = [[1, 0], [-1, 0], [0, 1], [0, -1]][way]; assert(W && vx * W[0] + vz * W[1] > 8, `${name}: leaning did nothing`); assert.equal(tilt.tilt.ax + tilt.tilt.az, 0, `${name}: still leaning when it should be level`); assert(way !== seen.at(-1), `${name}: leaned the same way twice running`); seen.push(way); }
    assert(new Set(seen).size > 2, `${name}: always leans the same way`); tilt.marbles = marbles;
  }
  { // The same every time in a time trial
    const order = () => { const S = new Race(T, { laps: 3 }), Q = S.play.things.hazards.list.find((H) => H.kind === 'tilt'), out = []; S.solo = true; S.count = 0; Q.marbles = []; let was = -1; for (let q = 0; q < 60 * tilt.D.period * 5; q++) { Q.update(1 / 60, S); if (Q.way >= 0 && was < 0) out.push(Q.way); was = Q.way; } return out.join(); }; const a = order(); assert(a.length > 5 && a === order(), `${name}: tilts differently in a time trial`);
  }
  if (!tilt.D.rolling) { console.log(`${name}: tilts`); continue; }
  // Whole races
  let sinks = 0, passes = 0, wide = 0, far = 0, hop = 0; const was = new Map(); for (let go3 = 0; go3 < 2; go3++) {
    const R = new Race(T, { laps: 3, autopilot: true }), Q = R.play.things.hazards.list.find((H) => H.kind === 'tilt'), last = Q.marbles.filter((q) => q.last); assert(last.length && last.every((q) => !q.on), `${name}: the last-lap marbles are out already`); let t = 0, out = -1;
    while (t < 260 && R.cars.some((q) => !q.finished)) {
      R.update(1 / 60, {}); t += 1 / 60; for (const e of R.play.events.splice(0)) if (e.type === 'sink') sinks++;
      if (Q.spilt && out < 0) { out = t; assert(R.order[0].lap >= 2, `${name}: the last-lap marbles came out on lap ${R.order[0].lap + 1}`); }
      for (const q of Q.marbles) { if (!q.on) continue; const p = was.get(q); if (p && t > 1 && p[2] > 0) hop = Math.max(hop, Math.hypot(q.x - p[0], q.z - p[1])); was.set(q, [q.x, q.z, t]); assert(Number.isFinite(q.x + q.y + q.z), `${name}: a marble went nowhere`); if (q.L) { const [x0, z0, x1, z1] = q.L.box; assert(q.x > x0 - 4 && q.x < x1 + 4 && q.z > z0 - 4 && q.z < z1 + 4, `${name}: a loose marble got away`); } else if (q.inside && !T.wild[q.i]) { wide = Math.max(wide, Math.abs(q.lat) + q.r - T.limit[q.i]); far = Math.max(far, Math.abs(((q.i - q.home + T.n * 1.5) % T.n) - T.n / 2) - q.R.back); } }
    }
    assert(R.cars.every((q) => q.finished), `${name}: a car never finished`); assert(out > 0, `${name}: nothing happened on the last lap`); passes += pits.length * 27; R.reset(); assert(Q.marbles.every((q) => q.on === !q.last) && !Q.spilt, `${name}: a new race should start with the marbles put away`);
  }
  assert(sinks / passes < 0.06, `${name}: the other drivers fell down ${sinks} holes in ${passes} goes`); assert(wide < 5, `${name}: a marble got ${wide.toFixed(1)} past the edge`); assert(hop < 4, `${name}: a marble jumped ${hop.toFixed(1)} in one go`); assert(far < 50, `${name}: a marble got ${far.toFixed(0)} steps from home`);
  console.log(`${name}: ${pits.length} holes, ${sinks} falls in ${passes} passes, marbles at most ${wide.toFixed(1)} over the edge and ${far.toFixed(0)} past their stretch`);
}
console.log('OK');
