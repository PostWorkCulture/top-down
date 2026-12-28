// The ground beside the road (src/verge.js): you can ride off it and back on, it only slows you, and the country is drawn where the wheels are.
import assert from 'node:assert/strict';
import { MAPS, listed } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, assist, makeCar, place, step } from '../src/sim.js';
import { layout } from '../src/layouts.js';
import { verges, sidesOf, VERGE } from '../src/verge.js';
import { Terrain } from '../src/terrain.js';
import { shelf } from '../src/kept.js';

const dt = 1 / 120, SPEED = 36;
assert.deepEqual([sidesOf(true), sidesOf('left'), sidesOf('right'), sidesOf(false), sidesOf(undefined)], [3, 1, 2, 0, 0]);
const only = process.argv[2]?.split(','); // node test/verge.mjs island,moon tries just those
for (const m of MAPS.filter((q) => q.data && (!only || only.includes(q.id)))) {
  const D = m.data, T = buildTrack(D), n = T.n, name = m.name, outdoors = !D.dry; let road = 0, open = 0;
  for (let i = 0; i < T.total; i++) for (const s of [0, 1]) {
    const v = T.verge[i * 2 + s], free = T.free[i] & (s + 1); assert(free || v === 0, `${name}: room beside a barrier at ${T.u[i].toFixed(1)}`); if (i < n && !T.wild[i] && !T.gap[i] && !T.bridge[i]) { road++; if (free || T.cut[i] & (s + 1)) open++; } if (!free) continue;
    assert(i < n && !T.gap[i] && !T.wild[i] && !T.bridge[i] && !T.closed[i] && !((T.cut[i] | T.drop[i]) & (s + 1)), `${name}: open where it should not be at ${T.u[i].toFixed(1)}`);
    const next = T.verge[((i + 1) % n) * 2 + s]; if (!T.wild[(i + 1) % n]) assert(Math.abs(next - v) < 0.4, `${name}: the room jumps from ${v.toFixed(1)} to ${next.toFixed(1)} at ${T.u[i].toFixed(1)}`);
  }
  if (outdoors && listed(m)) assert(open / road > 0.41, `${name}: only ${Math.round((100 * open) / road)}% of the road on the ground is open`);

  // Off to one side at speed, everywhere: slower, no jolts, never put back, and home again as soon as you steer for it
  let runs = 0, worst = 0, back = 0, slowest = 99; const aim = (c, lat) => { const j = T.next(c.i, 6), d = Math.atan2(T.tz[j], T.tx[j]) + Math.max(-0.5, Math.min(0.5, (lat - c.lat) * 0.06)) - c.h; return Math.max(-1, Math.min(1, Math.atan2(Math.sin(d), Math.cos(d)) * 3)); }, solo = (i, side) => { const c = Object.assign(makeCar(0), { style: 13 }); place(T, c, i, side * 5, SPEED); c.invuln = 0; return c; };
  for (let i = 0; i < n; i += 23) for (const side of [-1, 1]) {
    const bit = side < 0 ? 1 : 2; let ok = true; for (let k = 0; k < 100; k++) { const q = (i + k) % n; if (!(T.free[q] & bit) || T.verge[q * 2 + bit - 1] < 5 || T.hump[q] > 0.3) ok = false; } if (!ok) continue; runs++;
    const c = solo(i, side); let top = 0, y = c.y, off = 0, far = 0; const at = `${name} at ${T.u[i].toFixed(1)}, ${side < 0 ? 'left' : 'right'}`;
    for (let k = 0; k < 270; k++) { // steer off, then along
      step(T, c, { steer: aim(c, (T.limit[c.i] + 3) * side), throttle: 1, brake: false, use: false, manual: true }, dt);
      assert(!c.respawned, `${at}: put back`); assert(Number.isFinite(c.x + c.y + c.z)); const jolt = k ? Math.abs(c.y - y) / dt : 0; if (!c.air) worst = Math.max(worst, jolt); assert(jolt < 40, `${at}: thrown up or down at ${jolt.toFixed(0)}`); y = c.y; if (c.off && !c.air) { off++; top = Math.max(top, off > 120 && !c.boost ? c.speed + 70 * Math.min(0, T.slope[c.i]) : 0); } else off = 0; far = Math.max(far, Math.abs(c.lat));
    }
    slowest = Math.min(slowest, top || 99); assert(top < 38, `${at}: still doing ${top.toFixed(1)} beside the road`); assert(c.hit < 1, `${at}: hit something`);
    for (let k = 0; k < 260 && Math.abs(c.lat) > T.limit[c.i] - 1; k++) { step(T, c, assist(T, c, { steer: -side * 0.6, throttle: 1, brake: false, use: false }), dt); assert(!c.respawned, `${at}: put back on the way home`); } if (Math.abs(c.lat) <= T.limit[c.i]) back++; else assert.fail(`${at}: cannot get back on the road, ${c.lat.toFixed(1)} from the middle`);
  }
  // Straight out: turned back softly at the edge of it, not stopped dead and not let through
  let held = 0; for (let i = 11; i < n; i += 61) for (const side of [-1, 1]) {
    const bit = side < 0 ? 1 : 2; let ok = true; for (let k = 0; k < 60; k++) { const q = (i + k) % n; if (!(T.free[q] & bit) || T.verge[q * 2 + bit - 1] < 5) ok = false; } if (!ok) continue;
    const c = solo(i, side); c.h += side * 0.9; c.vx = Math.cos(c.h) * SPEED; c.vz = Math.sin(c.h) * SPEED; held++;
    for (let k = 0; k < 110; k++) { step(T, c, { steer: 0, throttle: 1, brake: false, use: false, manual: true }, dt); const over = Math.abs(c.lat) - T.limit[c.i] - (T.free[c.i] & bit ? T.verge[c.i * 2 + bit - 1] : 0); if (T.free[c.i] & bit) assert(over < 6, `${name} at ${T.u[i].toFixed(1)}: ${over.toFixed(1)} past the edge of the open ground`); assert(c.hit < 25, `${name}: stopped dead`); if (c.respawned) break; }
  }
  // Backwards the sides swap, and side roads taken as the main road keep their barriers
  const R = layout(T, { reverse: true }); for (let i = 0; i < R.n; i += 7) { const v = [R.verge[i * 2], R.verge[i * 2 + 1]]; for (const s of [0, 1]) assert(v[s] === 0 || R.free[i] & (s + 1), `${name}: backwards, the open sides are mixed up`); }
  assert.equal(R.free.reduce((a, b) => a + (b ? 1 : 0), 0), T.free.reduce((a, b) => a + (b ? 1 : 0), 0)); { const i = [...R.free.keys()].find((q) => R.verge[q * 2] > 3 && R.verge[q * 2 + 1] === 0); if (i !== undefined) { const x = R.x[i] - R.nx[i] * 11, z = R.z[i] - R.nz[i] * 11; let bi = 0, bd = 1e9; for (let q = 0; q < n; q++) { const d = (T.x[q] - x) ** 2 + (T.z[q] - z) ** 2; if (d < bd) { bd = d; bi = q; } } const lat = (x - T.x[bi]) * T.nx[bi] + (z - T.z[bi]) * T.nz[bi]; assert(T.free[bi] & (lat < 0 ? 1 : 2), `${name}: backwards, the open side is on the other side`); } }

  // The country is where the wheels are
  let gap = 0, where = ''; if (outdoors && listed(m)) {
    shelf.ground = null; const L = new Terrain(T, D); let sum = 0, k = 0, high = 0, stone = 0;
    for (let i = 0; i < n; i += 3) for (const s of [0, 1]) { const v = T.verge[i * 2 + s]; for (let a = T.limit[i] + 3; a < T.limit[i] + v - 1; a += 2.5) { const lat = a * (s ? 1 : -1), e = L.height(T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat) - T.beside(i, lat); sum += Math.abs(e); k++; if (e > high) { high = e; where = `${T.u[i].toFixed(1)}, ${lat.toFixed(0)} out`; } gap = Math.max(gap, Math.abs(e)); assert(L.at(L.road, T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat) < 14.4, `${name}: a tree could stand where you ride, at ${T.u[i].toFixed(1)}, ${lat.toFixed(0)} out`); if (T.land[i] !== 'sand') stone = Math.max(stone, a > T.limit[i] + 4 ? L.at(L.rock, T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat) : 0); } } assert(stone < 0.75, `${name}: bare rock (${stone.toFixed(2)}) where you ride`);
    console.log(`   the ground is drawn ${(sum / (k || 1)).toFixed(2)} from the wheels on average, ${high.toFixed(2)} too high at worst (${where}), ${gap.toFixed(2)} out at worst`); assert(sum / k < 0.2 && high < 1.3, `${name}: the wheels sink into the ground at ${where}`);
  }
  console.log(`${name}: ${Math.round((100 * open) / road)}% open, ridden beside in ${runs} places (${back} back on), ${held} straight out, worst jolt ${worst.toFixed(1)}, ${slowest < 99 ? slowest.toFixed(0) : '-'} at most out there`);
}
{ // A point in a map file keeps its barriers with rigid, and gives them up again
  const D = MAPS.find((q) => q.id === 'canyon').data, P = D.points.map((p, i) => (i === 4 ? [p[0], p[1], p[2], { ...(p[3] || {}), rigid: true }] : i === 9 ? [p[0], p[1], p[2], { ...(p[3] || {}), rigid: false }] : p)), T = buildTrack({ ...D, points: P }); let shut = 0, all = 0;
  for (let i = 0; i < T.n; i++) if (T.u[i] >= 4 && T.u[i] < 9) { all++; if (!T.free[i]) shut++; } assert.equal(shut, all); assert(T.free.some((q) => q)); assert(VERGE.slow < 0.85); const none = buildTrack({ ...D, verge: 0 }); assert(none.free.every((q) => !q)); void verges;
}
{ // The computer's riders hardly ever go out there
  const T = buildTrack(MAPS.find((q) => q.id === 'jungle').data), r = new Race(T, { autopilot: true, laps: 1 }); r.count = 0; let off = 0, all = 0; for (let k = 0; k < 120 * 60; k++) { r.update(dt, {}); for (const c of r.cars) { all++; if (c.off) off++; } } assert(off / all < 0.08, `the computer's riders are beside the road ${((100 * off) / all).toFixed(1)}% of the time`); console.log(`computer riders beside the road ${((100 * off) / all).toFixed(1)}% of the time`);
}
console.log('OK');
