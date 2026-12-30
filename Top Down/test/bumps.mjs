// BMX jumps: well apart, on clear road, and quickest at the right pace. Hills: every track climbs and drops, and none of it throws a car. What blows a car up: coming down
// off the road, but not hitting something solid or a wall, however fast. And a race starts on a track with no marks on it
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place, step, aiInput } from '../src/sim.js';
import { mound } from '../src/bmx.js';
import { press } from '../src/wild.js';
import { BIKES } from '../src/shape.js';
import { handling } from '../src/stats.js';
import { Skids } from '../src/fx.js';
const dt = 1 / 120, tracks = MAPS.filter((m) => m.data), pit = tracks.find((m) => m.id === 'island'), alone = (T) => { const r = new Race(T, { laps: 3, play: false }), c = r.player; r.cars.length = 1; r.count = 0; return [r, c]; }, bad = []; let lows = 0;

// The shape: a long face, a landing ramp, no steps, and as high as it says
for (const kind of ['table', 'double', 'triple']) for (const size of [0.8, 1, 1.2, 1.3]) { const M = mound(kind, size); let top = 0; for (let d = 0; d < M.len; d += 0.1) { top = Math.max(top, M.y(d)); assert(Math.abs(M.y(d + 0.1) - M.y(d)) < 0.1 * 0.45, `a step in a ${kind} at ${d.toFixed(1)}`); } assert(Math.abs(top - M.high) < 0.1 && M.up > 14 && M.len > 45, 'a BMX jump is big and smooth'); assert.equal(M.y(0), 0); assert.equal(M.y(M.len), 0); }
// Whoops and rolls: low, with no lip, smooth, and flat at both ends
for (const [kind, least, most, long] of [['whoops', 0.7, 1.5, 40], ['roll', 1.1, 2.1, 15]]) for (const size of [0.7, 1, 1.2]) { const M = mound(kind, size); let top = 0; for (let d = 0; d < M.len; d += 0.1) { top = Math.max(top, M.y(d)); assert(Math.abs(M.y(d + 0.1) - M.y(d)) < 0.1 * 0.35, `a step in the ${kind} at ${d.toFixed(1)}`); } assert(Math.abs(top - M.high) < 0.05 && top > least && top < most && M.len > long, `a ${kind} is low and round`); assert.equal(M.y(0), 0); assert.equal(M.y(M.len), 0); }

// Every track has some, nothing else is on them, none lead into a big jump, and they are well apart. And every track goes up and down
for (const m of tracks) {
  const T = buildTrack(m.data), n = T.n, W = (i) => ((i % n) + n) % n; if (T.bmx.length + T.mounds.length < 1) bad.push(`${m.name} has no BMX jumps`);
  for (const R of T.bmx) for (const J of R.jumps) if (J.kind === 'low') for (const lat of [-3, 3]) { // a low table top is a short hop, wherever it is: on a bend, on a hill, on road that leans
    const [r, c] = alone(T), from = T.next(J.lip, -9), at = T.u[J.lip].toFixed(1); place(T, c, from, lat, 45); c.y = T.high(from, lat); let air = 0; for (let k = 0; k < 200 && !(air > 0.1 && !c.air); k++) { if (!c.air) air = 0; r.update(1 / 120, { steer: aiInput(T, c, [c], 0, 0).steer, throttle: 1, brake: false, use: false, manual: true }); if (c.air) air += 1 / 120; }
    if (!(air > 0.25 && air < 1)) bad.push(`${m.name}: ${air.toFixed(2)}s in the air off the low jump at ${at}`); if (c.landed > 10) bad.push(`${m.name}: a hard landing (${c.landed.toFixed(0)}) off the low jump at ${at}`); lows++; }
  for (const R of T.bmx) { const last = R.jumps.at(-1), clear = Math.max(R.len + 4, last ? W(last.end - R.from) + 24 : 0); /* room to come down after a jump; after rolls none is needed */ for (let k = 0; k <= clear; k++) { const i = W(R.from + k); if (T.gap[i] || T.wild[i]) { bad.push(`${m.name}: jumps at ${T.u[R.from].toFixed(1)} run into something`); break; } } R.jumps.forEach((J, q) => { if (q && W(J.start - R.jumps[q - 1].end) * T.step < 11) bad.push(`${m.name}: jumps at ${T.u[R.from].toFixed(1)} too close together`); }); }
  const r = new Race(T, {}); for (const H of r.play.things.hazards?.list || []) if (H.D?.kind === 'belt' || H.D?.look === 'piano') for (const R of T.bmx) { const a = T.u[R.from], b = T.u[W(R.from + R.len)]; if (!(b < H.D.span[0] || a > H.D.span[1])) bad.push(`${m.name}: jumps hidden under a ${H.D.look}`); }
  for (const Q of T.mounds) for (const S of T.solids) if (!S.kick) { const d = (S.x - Q.x) * Q.c + (S.z - Q.z) * Q.s, l = Math.abs((S.z - Q.z) * Q.c - (S.x - Q.x) * Q.s); if (d > 0 && d < Q.M.len && l < 8) bad.push(`${m.name}: ${S.kind || 'something'} stands on an open-ground jump`); }
  let up = 0, hills = 0, low = 0, high = 0, rising = false; for (let i = 0; i < n; i++) { if (T.gap[i]) continue; const y = T.y[i], e = T.y[W(i + 1)] - y; if (!T.gap[W(i + 1)] && e > 0) up += e; if (!rising && y > low + 2) { rising = true; hills++; high = y; } if (rising) { high = Math.max(high, y); if (y < high - 2) { rising = false; low = y; } } else low = Math.min(low, y); if (T.lift[i] > 0.01 && T.wild[i]) bad.push(`${m.name}: open ground lifted at ${T.u[i].toFixed(1)}`); }
  if (up < 40) bad.push(`${m.name} only climbs ${up.toFixed(0)} a lap`); if (hills < 3) bad.push(`${m.name} has only ${hills} climbs`); console.log(`${m.name.padEnd(26)} climbs ${up.toFixed(0)} a lap in ${hills}, ${T.bmx.reduce((a, R) => a + R.jumps.length, 0)} jumps on the road, ${T.bmx.reduce((a, R) => a + R.rolls.length, 0)} rows of whoops,${T.mounds.length} on open ground`);
  // Driven flat out, the wheels stay on the ground over the top of every hill
  const [, c] = alone(T); place(T, c, 4, 0, 30); c.skill = 1.08; let from = -1, t = 0; for (let k = 0; k < 120 * 60 && c.lap < 1; k++) { step(T, c, aiInput(T, c, [c], 0, c.lap * n + T.prog(c.i)), dt); const i = c.i; if (c.air && !c.arc && i < n && !T.gap[i] && !T.wild[i] && T.lift[i] > 0.5 && !T.lump[i] && !c.out) { if (from < 0) { from = i; t = 0; } t += dt; if (t > 0.45) { bad.push(`${m.name}: a hill throws the car at ${T.u[from].toFixed(1)}`); break; } } else if (!c.air) from = -1; }
}
assert.equal(bad.length, 0, `\n${bad.join('\n')}`);

// The right pace wins, and it lands smoothly, on average over a few runs, as no two are quite alike. Everyone arrives at full speed and is timed to a point well past the row
for (const [kinds, size] of [[['table'], 1], [['double', 'table'], 1], [['table', 'double', 'table'], 1]]) {
  const T = buildTrack({ ...pit.data, bmx: [[7.1, kinds, size]], heights: [], routes: [] }), R = T.bmx[0];
  const time = (pace) => { let sum = 0; for (let q = 0; q < 40; q++) sum += once(pace); return sum / 40; }, once = (pace) => { const [r, c] = alone(T); place(T, c, T.next(R.from, -50), 0, 51); c.run = 1; for (let k = 0; k < 120 * 14; k++) { const v = Math.hypot(c.vx, c.vz), J = R.jumps.find((j) => (j.lip - c.i + T.n) % T.n < 40), d = J ? (J.lip - c.i + T.n) % T.n : 0, slow = J && v > Math.sqrt(pace ** 2 + 2 * 26 * d); r.update(dt, { steer: aiInput(T, c, [c], 0, 0).steer, throttle: slow ? 0 : 1, brake: slow, use: false, manual: true }); if (c.respawned) return 99; const p = (c.i - R.from + T.n) % T.n; if (p > R.len + 110 && p < 600) return k * dt; } return 99; };
  const best = Math.min(...[0, 1, 2, 3].map((d) => time(R.pace + d))), flat = time(200), slow = time(R.pace - 16); console.log(`${kinds.length} in a row: ${best.toFixed(2)}s at the right pace, ${flat.toFixed(2)}s flat out, ${slow.toFixed(2)}s too slow`); assert(best < flat, 'the right pace should beat flat out'); assert(best < slow, 'too slow should not win either');
}

// A low table top is forgotten once you are down, however badly you landed, or the next big jump would pay as little as a low one
{
  const T = buildTrack({ ...pit.data, bmx: [], heights: [], routes: [] }), [, c] = alone(T); place(T, c, T.u.findIndex((u) => u >= 7.1), 0, 30); Object.assign(c, { air: true, low: true, y: c.y + 2, vy: -14 }); for (let k = 0; k < 60; k++) step(T, c, { steer: 0, throttle: 0, brake: false, use: false, manual: true }, dt); assert(!c.air && !c.low, 'down again: not off a low one any more');
}

// Side roads made of the same earth as the main road ride like it. The rest are what their scene draws them as: planks, rock, rope
{
  let earth = 0, other = 0; for (const m of tracks.filter((q) => q.data.dirt)) { const T = buildTrack(m.data); for (const B of T.branches) { const D = m.data.routes[B.id], at = B.start + Math.floor(B.len / 2), i = Array.from({ length: B.len }, (_, k) => B.start + ((at - B.start + k) % B.len)).find((k) => T.surf[k] === 'tarmac' && !T.gap[k]); if (i === undefined) continue; const [, c] = alone(T); place(T, c, i, 0, 5); step(T, c, { steer: 0, throttle: 0, brake: false, use: false, manual: true }, dt); const same = D.look === 'beam' || (T.dry && (!D.look || D.look === 'ribbon')); assert.equal(c.surf === 'loam', same, `${m.name}: ${B.name} is ${c.surf}`); if (same) earth++; else other++; } }
  console.log(`side roads of earth: ${earth}, of something else: ${other}`); assert(earth >= 5);
}

// Whoops: nobody leaves the ground on them, a stiffer bike loses a little speed, and a soft-sprung motocross bike skims over. Broad rolls cost next to nothing
{
  const at = buildTrack({ ...pit.data, bmx: [[7.1, ['whoops'], 1]], heights: [], routes: [] }).bmx[0].from;
  const run = (style, bmx) => { const T = buildTrack({ ...pit.data, bmx, heights: [], routes: [] }), [r, c] = alone(T); r.pick = c.style = style; place(T, c, T.next(at, -50), 0, 51); c.run = 1; for (let k = 0; k < 120 * 8; k++) { r.update(dt, { steer: aiInput(T, c, [c], 0, 0).steer, throttle: 1, brake: false, use: false, manual: true }); const p = (c.i - at + T.n) % T.n; if (bmx.length && p < 60) { assert(!c.air, 'off the ground on the whoops'); assert(T.rolls[c.i] || p < 2, 'the whoops are where they should be'); } if (p >= 62 && p < 600) return Math.hypot(c.vx, c.vz); } return 0; };
  const lost = (style) => run(style, []) - run(style, [[7.1, ['whoops'], 1]]), stiff = lost([...BIKES].find((k) => handling(k).soak < 2)), bike = lost([...BIKES].find((k) => handling(k).soak >= 3));
  const four = [[7.1, ['roll', 'roll', 'roll', 'roll'], 1]], broad = [[...BIKES].find((k) => handling(k).soak < 2), [...BIKES].find((k) => handling(k).soak >= 3)].map((k) => run(k, []) - run(k, four)); assert(broad.every((q) => Math.abs(q) < 1.5), `broad rolls should cost next to nothing, not ${broad.map((q) => q.toFixed(1))}`);
  console.log(`whoops cost a stiffer bike ${stiff.toFixed(1)} of its speed and a soft-sprung bike ${bike.toFixed(1)}`); assert(stiff > 0.5 && stiff < 9, 'whoops should slow a stiffer bike a little'); assert(bike < stiff * 0.5, 'and a soft-sprung bike much less');
}

// Flat out into something solid, and head on into a wall: it stops you, and you are still in one piece and outside it
{
  const go = { steer: 0, throttle: 1, brake: false, use: false, manual: true }; let things = 0, walls = 0;
  for (const m of tracks) {
    const T = buildTrack({ ...m.data, mounds: [] }), ram = (c, what, inside) => { let most = 0; for (let k = 0; k < 90; k++) { step(T, c, go, dt); if (c.respawned || c.out) return most; /* it bounced off, and then missed the road or fell off the edge */ most = Math.max(most, c.hit); if (inside(c)) assert.fail(`${m.name}: went into ${what}`); } return most; };
    for (const S of T.solids) {
      if (S.kick || S.crush || S.soft) continue; const R = S.r || Math.hypot(S.w, S.d) / 2;
      for (const h of [0, 1.57, 3.14, 4.71]) {
        const at = (d) => [S.x + Math.cos(h) * d, S.z + Math.sin(h) * d], [x, z] = at(R + 14), y = T.lay(x, z), i = T.wild.reduce((b, w, k) => { if (!w) return b; const d = Math.hypot(T.x[k] - x, T.z[k] - z); return d < b[1] ? [k, d] : b; }, [-1, 30])[0];
        if (i < 0 || !(Math.abs(y - T.lay(S.x, S.z)) < 0.5) || Math.abs((x - T.x[i]) * T.nx[i] + (z - T.z[i]) * T.nz[i]) > T.limit[i] - 4 || T.solids.some((q) => q !== S && [4, 8, 14].some((d) => Math.hypot(q.x - at(R + d)[0], q.z - at(R + d)[1]) < (q.r || Math.hypot(q.w, q.d) / 2) + 5))) continue;
        const [, c] = alone(T); place(T, c, i, 0, 0); Object.assign(c, { x, z, y, h: h + Math.PI, vx: -Math.cos(h) * 60, vz: -Math.sin(h) * 60 });
        if (ram(c, `the ${S.kind || 'something'} at ${S.x}, ${S.z}`, (q) => press(S, q.x, q.z, 0.3)) > 28) things++;
      }
    }
    for (let i = 0; i < T.n; i += 12) for (const side of [1, -1]) {
      if (T.edge[i] !== 'wall' || T.wild[i] || T.gap[i] || (T.cut[i] | T.drop[i] | T.free[i])) continue; const [, c] = alone(T); place(T, c, i, 0, 0); const h = Math.atan2(T.nz[i] * side, T.nx[i] * side); Object.assign(c, { h, vx: Math.cos(h) * 60, vz: Math.sin(h) * 60 });
      if (ram(c, `the wall at ${T.u[i].toFixed(1)}`, (q) => T.edge[q.i] === 'wall' && !T.wild[q.i] && !T.gap[q.i] && !(T.cut[q.i] | T.drop[q.i] | T.free[q.i]) && Math.abs(q.lat) > T.limit[q.i] + 0.5) > 36) walls++;
    }
  }
  console.log(`hit flat out and still in one piece: ${things} solid things, ${walls} walls`); assert(things > 20 && walls > 100, 'too few tried');
}

// Over the side: flat out off a lip while steering at the edge. Where there is a barrier you are drawn back over it and come down on the road. Where there is none you come down beside it, and ride on
{
  for (const verge of [0, 14]) { const T = buildTrack({ ...pit.data, bmx: [[7.1, ['table'], 1.2]], heights: [], verge }), R = T.bmx[0], go = (v, turn) => { const [, c] = alone(T); place(T, c, T.next(R.jumps[0].lip, -5), 4, v); c.h += turn; c.vx = Math.cos(c.h) * v; c.vz = Math.sin(c.h) * v; for (let k = 0; k < 260; k++) { step(T, c, { steer: 0, throttle: v > 40 ? 1 : 0, brake: false, use: false, manual: true }, dt); if (c.respawned) return 'put back'; if (!c.air && k > 60) return Math.abs(c.lat) - T.limit[c.i]; } return 0; };
  for (const v of [56, 20]) { const at = [0.3, 0.4, 0.5, 0.6].map((a) => go(v, a)); console.log(`${v} off a jump and to one side, ${verge ? 'open' : 'closed in'}: comes down ${at.map((q) => (q.toFixed ? q.toFixed(1) : q))} past the edge`); assert(at.every((q) => q !== 'put back' && q < verge + 4), `off a jump to one side: ${at}`); } }
}

// Tyre marks: none to begin with, some once a car has slid, and none again after the track is cleared
{
  const S = new Skids(50), marks = () => S.c.reduce((a, q) => a + (q > 0 ? 1 : 0), 0); assert.equal(marks(), 0); for (let k = 0; k < 70; k++) S.mark('a', k, 0, 0, [0.1, 0.1, 0.1], 0.5); assert(marks() > 0); S.clear(); assert.equal(marks(), 0); assert.equal(S.last.size, 0); assert(S.p.every((q) => q === 0), 'no mark left lying about');
}
console.log('bumps ok');
