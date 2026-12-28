// Cambers: road that leans to one side. They keep clear of everything that needs level road, the low edge
// never sinks into the ground, cars stay down on them and are pulled gently to the low side.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack, sampleOf, inSpill } from '../src/track.js';
import { layout } from '../src/layouts.js';
import { makeCar, place, step } from '../src/sim.js';

const maps = MAPS.filter((m) => m.data), without = []; let count = 0;
// A car pointed down the road for a moment, with nobody steering
function roll(T, i) {
  const c = makeCar(0); let off = 0, air = 0; place(T, c, i, 0, 30);
  for (let k = 0; k < 45; k++) { c.h = Math.atan2(T.tz[c.i], T.tx[c.i]); step(T, c, { steer: 0, throttle: 0.8, brake: false, manual: false }, 1 / 60); off = Math.max(off, Math.abs(c.y - T.high(c.i, c.lat))); if (c.air) air++; }
  return { c, off, air };
}
for (const { id, data: map } of maps) {
  if (!map.camber?.length) { without.push(id); continue; }
  const T = buildTrack(map), flat = { ...map, bmx: (map.bmx || []).filter((R) => !R[1].includes('low')) }, A = buildTrack(flat), L = buildTrack({ ...flat, camber: [] }), { n } = T; // A: without the low table tops that lie on some of them, which are meant to lift a car. test/bumps.mjs rides those
  for (const [u0, u1, much] of map.camber) {
    const a = sampleOf(T, u0), len = (sampleOf(T, u1) - a + n) % n, name = `${id} ${u0}`; count++;
    assert(Math.abs(much) >= 0.2 && Math.abs(much) <= 0.45, `${name}: ${much} is too gentle to see, or too steep`); assert(len * T.step >= 78 && len * T.step < 260, `${name}: ${Math.round(len * T.step)} long`);
    for (let k = -4; k <= len + 4; k++) { const i = (a + k + n) % n; assert(!T.gap[i] && !T.wild[i] && !T.cut[i] && !(T.lump?.[i] > 1) && !T.closed[i], `${name}: runs into a jump, open ground, a side road, a BMX jump or a tunnel at ${T.u[i].toFixed(2)}`); }
    for (const S of T.spills) for (let k = 0; k <= len; k += 3) { const i = (a + k) % n; assert(!inSpill({ ...S, rx: S.rx + 12, rz: S.rz + 12 }, T.x[i], T.z[i]), `${name}: a spill lies on it`); }
    { const p = (a + (len >> 1) - 24 + n) % n, q = (a + (len >> 1) + 24) % n, turn = T.tx[p] * T.tz[q] - T.tz[p] * T.tx[q]; if (Math.abs(turn) > 0.2) assert(Math.sign(much) === -Math.sign(turn), `${name}: leans out of the bend, not into it`); } // the outside of a bend is the high side
    // The low edge stays above the ground, and the other side stands well clear of it
    const mid = (a + (len >> 1)) % n, side = Math.sign(much); assert(T.high(mid, -side * 12.6) > L.y[mid] - L.lift[mid] - 0.1, `${name}: the low edge sinks into the ground`); assert(T.high(mid, side * 12.6) - T.high(mid, -side * 12.6) > 7, `${name}: the high side should stand out`);
    const at = (a + Math.round(len * 0.4)) % n, on = roll(A, at), level = roll(L, at), pull = (level.c.lat - on.c.lat) * side;
    assert(pull > 0.3 && pull < 5, `${name}: pulled ${pull.toFixed(1)} to the low side`); assert(on.off < 0.4 && !on.air, `${name}: a car left the road`); assert.equal(Math.sign(on.c.tilt), side, `${name}: the car should lean with it`);
  }
  // Backwards it is the same piece of ground
  const D = layout(T, { reverse: true }); for (let b = 0; b < n; b += 7) if (T.lean[b] && D.of[b] >= 0) assert(Math.abs(D.high(D.of[b], 5) - T.high(b, -5)) < 0.02, `${id}: leans the wrong way backwards`);
}
assert(!without.length, `no camber on ${without.join(', ')}`);
console.log(`Cambers OK: ${count} on ${maps.length - without.length} tracks`);
