// Missing the way back onto the road: the car blows up, waits a moment and is put back at the entrance.
import assert from 'node:assert/strict';
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, place, step } = await import('../src/sim.js'), { HIT } = await import('../src/crash.js');
const dt = 1 / 120, go = { steer: 0, throttle: 1, brake: false, use: false, manual: true };
const only = process.argv.slice(2); // node test/missed.mjs golf pool: just these, and `cups` for just the tournament part
for (const m of MAPS.filter((q) => q.data && (!only.length || only.includes(q.id)))) {
  const T = buildTrack(m.data), { n } = T; assert(T.ways.length, `${m.name} has no open ground`);
  for (const Y of T.ways) {
    const e = (Y.from + Y.len) % n, name = `${m.name} at ${T.u[e].toFixed(0)}`;
    // Drive straight at the line of the entrance, this far to one side of its middle
    const run = (lat) => {
      const r = new Race(T), c = r.player; r.count = 0; const from = (e - 8 + n) % n; place(T, c, from, 0, 0); c.lap = 1; c.h = Math.atan2(T.tz[e], T.tx[e]);
      c.x = T.x[e] + T.nx[e] * lat - T.tx[e] * 9; c.z = T.z[e] + T.nz[e] * lat - T.tz[e] * 9; const y = T.lay(c.x, c.z); if (y === -Infinity) return null; c.y = y; c.vx = T.tx[e] * 30; c.vz = T.tz[e] * 30; c.i = c.safe = from;
      let boom = 0, gone = 0, jump = 0, back = -1; for (let k = 0; k < (Math.abs(lat) < 9 ? 60 : 230); k++) { const x = c.x, z = c.z; step(T, c, go, dt); if (c.blown) { if (c.blown.why !== 'missed') return null; /* it got in and then met a wall head on */ boom++; c.blown = null; } if (c.boom > 0) gone += dt; if (c.respawned) { back = c.i; c.respawned = 0; assert(Math.abs(c.lat) < 1, `${name}: put back off the road`); } else jump = Math.max(jump, Math.hypot(c.x - x, c.z - z)); }
      return { boom, gone, jump, back, lap: c.lap, on: T.wild[c.i] || Math.abs(c.lat) <= T.limit[c.i] + 0.5 };
    };
    for (const lat of [0, 5, -5]) { const q = run(lat); if (q) assert(!q.boom, `${name}: blew up at ${lat} from the middle`); }
    let tried = 0; for (const lat of [15, -15, 20, -20]) { const q = run(lat); if (!q || q.back < 0 && !q.boom) continue; if (!q.boom) continue; tried++; // or it fell off the edge first
      assert.equal(q.boom, 1, `${name}: blew up ${q.boom} times`); assert(q.gone > HIT.wait - 0.05 && q.gone < HIT.wait + 0.05); const ramp = [...Array(40)].some((_, k) => T.gap[(e + k) % n]), past = (q.back - e + n + n / 2) % n - n / 2; assert(ramp ? past < 0 && past > -50 : past >= 0 && past < 12, `${name}: put back ${past} past the entrance`); /* a ramp needs a run-up */ assert(q.on && q.lap === 1); assert(q.jump < 1.6, `${name}: yanked ${q.jump.toFixed(1)}`); }
    console.log(`${name}: ${tried} of 4 misses blew up`); assert(tried || m.data.table === undefined, `${name}: nothing happens when you miss`);
  }
  // Turning round on open ground and driving back past where you came down: the ground is flat there, and nothing should blow you up
  for (const J of T.jumps) if (J.lip < T.n && T.wild[J.land]) for (let lat = -64; lat <= 64; lat += 8) {
    const c = new Race(T, { play: false }).player, i = T.next(J.land, 4); place(T, c, i, lat, 0); const flat = T.lay(c.x, c.z); if (!(Math.abs(flat - T.y[J.land]) < 1)) continue; c.y = flat; c.h = Math.atan2(-T.tz[i], -T.tx[i]); c.vx = Math.cos(c.h) * 22; c.vz = Math.sin(c.h) * 22;
    for (let k = 0; k < 150; k++) { step(T, c, { ...go, throttle: 0.5 }, dt); if (T.lay(c.x, c.z) !== flat || T.solids.some((S) => Math.hypot(S.x - c.x, S.z - c.z) < 26)) break; assert(!(c.boom > 0), `${m.name} at ${T.u[J.land].toFixed(0)}: blew up driving back past the landing, ${lat} from the middle`); }
  }
  let booms = 0, yanks = 0, N = 3; for (let g = 0; g < N; g++) { const r = new Race(T, { autopilot: true }); let k = 0; while (r.cars.some((c) => !c.finished) && k++ < 60000) { const was = r.cars.map((c) => [c.x, c.z, c.i, c.lat]); r.update(dt, {}); for (const e of r.play.events) if (e.type === 'boom' && e.why !== 'rocket') booms++; r.play.events.length = 0; r.cars.forEach((c, j) => { if (c.respawned) c.respawned = 0; else if (Math.hypot(c.x - was[j][0], c.z - was[j][1]) > HIT.far + 1 && Math.abs(c.lat - was[j][3]) > HIT.far) yanks++; }); } assert(r.cars.every((c) => c.finished), `${m.name}: someone never finished`); if (g === 2 && N === 3 && booms / N >= 6) { console.log(`${m.name}: ${(booms / N).toFixed(1)} blew up in three races, so racing nine more to see whether that is luck`); N = 12; } }
  console.log(`${m.name}: computer drivers blew up ${(booms / N).toFixed(1)} times a race, ${yanks} sudden jumps`); assert(booms / N < 6 && yanks === 0);
}
if (only.length && !only.includes('cups')) { console.log('OK'); process.exit(); }
// The tournament's layouts: turned round, an entrance can be a ramp
const { layout } = await import('../src/layouts.js'), { CUPS, event } = await import('../src/tournament.js'), base = Object.fromEntries(MAPS.filter((m) => m.data).map((m) => [m.id, buildTrack(m.data)])); let gates = 0;
for (const cup of CUPS) for (let q = 0; q < cup.races.length; q++) {
  const E = event(cup.id, q), T = layout(base[E.map], E.spec), { n } = T;
  for (const Y of T.ways) for (const lat of [0, 5, -5, 16, -16]) {
    const e = (Y.from + Y.len) % n, f = (e - 8 + n) % n, c = new Race(T, { play: false }).player, name = `${cup.name}, ${E.map} at ${T.u[e].toFixed(0)}, ${lat} from the middle`; place(T, c, f, 0, 0); c.h = Math.atan2(T.tz[e], T.tx[e]);
    c.x = T.x[e] + T.nx[e] * lat - T.tx[e] * 9; c.z = T.z[e] + T.nz[e] * lat - T.tz[e] * 9; const y = T.lay(c.x, c.z); if (y === -Infinity) continue; c.y = y; c.vx = T.tx[e] * 30; c.vz = T.tz[e] * 30; c.i = c.safe = f; gates++;
    let boom = 0, back = 0; for (let k = 0; k < 60 || (c.boom > 0 && k < 400); k++) { step(T, c, go, dt); if (c.blown) { boom++; c.blown = null; } if (c.respawned) back++; }
    if (Math.abs(lat) < 9) assert(!boom, `${name}: blew up on the road`); else assert(boom || back || Math.abs(c.lat) <= T.limit[c.i] + 0.5, `${name}: carried on beside the road`);
    if (boom) assert(!T.gap[c.i] && T.clear[c.i] && Math.abs(c.lat) < 1 && !c.air, `${name}: put back somewhere bad`);
  }
}
console.log(`tournament entrances tried: ${gates}`);

// Someone who misses the same ramp every time is let past it, not kept there for ever
let ramps = 0;
for (const cup of CUPS) for (let q = 0; q < cup.races.length; q++) {
  const E = event(cup.id, q), T = layout(base[E.map], E.spec), { n } = T;
  for (const Y of T.ways) {
    const e = (Y.from + Y.len) % n, gap = [...Array(40)].map((_, k) => T.next(e, k)).find((i) => T.gap[i]); if (gap === undefined) continue;
    const c = new Race(T, { play: false }).player, J = T.jumpOf[gap], name = `${cup.name}, ${E.map} at ${T.u[e].toFixed(0)}`; c.lap = 1; let misses = 0, past = false; ramps++;
    for (let go4 = 0; go4 < 6 && !past; go4++) {
      const f = (e - 8 + n) % n, lat = 16; c.x = T.x[e] + T.nx[e] * lat - T.tx[e] * 9; c.z = T.z[e] + T.nz[e] * lat - T.tz[e] * 9; const y = T.lay(c.x, c.z); if (y === -Infinity) break;
      c.h = Math.atan2(T.tz[e], T.tx[e]); c.y = y; c.vx = T.tx[e] * 30; c.vz = T.tz[e] * 30; c.i = c.safe = c.loose = f; c.air = false; c.fell = 0; c.respawned = 0;
      for (let k = 0; k < 600 && !c.respawned; k++) step(T, c, go, dt); if (!c.respawned) break; misses++; past = T.path[c.i] === T.path[J.land] && (c.i - J.land + n) % n < 60;
    }
    if (misses) assert(past && misses <= 4, `${name}: missed the ramp ${misses} times and still not let past`);
  }
}
console.log(`ramps missed on purpose: ${ramps}`); if (!ramps) console.log('no track has a ramp straight after open ground just now');
// Thrown straight backwards, faster than its top speed, a car slows down and drives off forwards again
{ const T = buildTrack(MAPS.find((m) => m.id === 'music').data), i = T.wild.findIndex((w) => w), c = new Race(T, { play: false }).player; place(T, c, i + 6, 0, 0); const h = c.h; c.vx = -75 * Math.cos(h); c.vz = -75 * Math.sin(h); let top = 0; for (let k = 0; k < 360; k++) { step(T, c, go, dt); top = Math.max(top, Math.hypot(c.vx, c.vz)); } assert(top < 80, `thrown backwards, a car reached ${top.toFixed(0)}`); }
console.log('OK');
