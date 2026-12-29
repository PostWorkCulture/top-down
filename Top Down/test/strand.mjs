// Explore: the strand, the wide flat sand all the way round the island, and the sand jumps on it.
import assert from 'node:assert/strict';
import { World, SAND } from '../src/explore/world.js';
import { Roam, surfaceAt } from '../src/explore/ride.js';
import { coast, raw, STRAND, DUNES, HALF } from '../src/explore/land.js';
import { GARAGE } from '../src/shape.js';

const w = new World(), DT = 1 / 60;

/* ---------- The sand is wide ---------- */
// Walking out from the middle in 72 directions: how many metres of dry, flat sand are crossed on the way to the sea
let wide = 0, sum = 0; for (let k = 0; k < 72; k++) {
  const X = Math.cos((k * Math.PI) / 36), Z = Math.sin((k * Math.PI) / 36); let flat = 0;
  for (let d = 300; d < 2400 && Math.abs(X * d) < HALF[0] && Math.abs(Z * d) < HALF[1]; d += 2) { const s = coast(X * d, Z * d); if (s > DUNES || s < DUNES - STRAND) continue; const y = raw(X * d, Z * d); if (y > 1.8 && y < 3.3) flat += 2; }
  sum += flat; if (flat >= 40) wide++; // the shore is not a ruler: where the coast bends sharply the strand is narrower than STRAND, and there is none at the airport or under the volcano
}
assert(STRAND >= 100, 'the strand has been narrowed'); assert(wide >= 55, `flat sand in only ${wide} of 72 directions`); assert(sum / 72 >= 70, `the flat sand is only ${Math.round(sum / 72)} m wide on average`);
for (const [x, z] of [[HALF[0] - 4, 0], [-HALF[0] + 4, 0], [0, HALF[1] - 4], [0, -HALF[1] + 4]]) assert(w.ground(x, z) < -5, `the edge of the map at ${x}, ${z} is not deep sea`);

/* ---------- The sand jumps ---------- */
const sand = w.mounds.filter((Q) => Q.sand), named = w.jumps.filter((J) => J.strand), kinds = new Set(sand.map((Q) => Q.kind));
assert(sand.length >= 60, `only ${sand.length} sand jumps`); assert(kinds.size >= 5, 'the sand jumps are all alike'); assert(w.mounds.length - sand.length >= 200, 'the jumps inland have gone');
assert(named.length >= 4, 'the named jumps on the strand have gone'); assert(w.jumps.slice(-named.length).every((J) => J.strand), 'the jumps on the strand come last, so that nothing inland has to make room for them'); w.jumps.forEach((J, k) => assert.equal(J.n, k));
for (const Q of sand) {
  let top = 0; for (let d = 0; d <= Q.M.len; d += 1) if (Q.M.y(d) > Q.M.y(top)) top = d;
  for (const d of [0, top, Q.M.len]) { const x = Q.x + Q.c * d, z = Q.z + Q.sn * d, s = coast(x, z), at = `the sand ${Q.kind} at ${Q.x.toFixed(0)}, ${Q.z.toFixed(0)}`;
    assert(s > DUNES - STRAND - 16 && s < DUNES + 4, `${at} is not on the strand: ${s.toFixed(0)} m inland`); assert(w.ground(x, z) > 1.2, `${at} stands in the water`);
    for (const J of w.jumps) { const dx = x - J.x, dz = z - J.z, e = dx * J.c + dz * J.sn; assert(!(e > -J.run - 30 && e < J.gap + J.flat + 165 && Math.abs(dz * J.c - dx * J.sn) < 20), `${at} lies in the way of ${J.name}`); }
    for (const P of w.mounds) if (P !== Q) { const px = x - P.x, pz = z - P.z, e = px * P.c + pz * P.sn; assert(!(e > 3 && e < P.M.len - 3 && Math.abs(pz * P.c - px * P.sn) < 10), `${at} lies on top of another one`); } }
  const x = Q.x + Q.c * top, z = Q.z + Q.sn * top; w.on = null; const on = surfaceAt(w, x, z, w.ground(x, z)); assert(on !== 'loam' && on !== 'lawn' && on !== 'tarmac', `the sand ${Q.kind} at ${Q.x.toFixed(0)}, ${Q.z.toFixed(0)} is of ${on}`); assert(w.firm > 0.5 && w.worn < 0.5, 'a sand jump is of packed sand, not of earth');
}
for (const J of named) { w.height(J.x - J.c * 30, J.z - J.sn * 30); assert(w.firm > 0.5, `the run-up of ${J.name} is not of packed sand`); for (const d of [-J.run, 0, J.gap]) { const s = coast(J.x + J.c * d, J.z + J.sn * d); assert(s > DUNES - STRAND - 10 && s < DUNES, `${J.name} has left the strand`); } }

/* ---------- Robots ride every set of them, one way or the other, on the quickest bike or the slowest ---------- */
const sets = []; for (const Q of sand) { const S = sets.at(-1), P = S?.at(-1); if (P && Math.abs(P.h - Q.h) < 1e-9 && Math.hypot(Q.x - P.x - P.c * P.M.len, Q.z - P.z - P.sn * P.M.len) < 40) S.push(Q); else sets.push([Q]); }
assert(sets.length >= 25 && SAND.sets.length >= 8, 'hardly any sets of sand jumps');
const R = new Roam({ n: 1 }, w, null, { store: null }), c = R.player; let flights = 0;
sets.forEach((S, n) => {
  const back = n % 2, A = S[0], B = S.at(-1), long = Math.hypot(B.x + B.c * B.M.len - A.x, B.z + B.sn * B.M.len - A.z), h = back ? A.h + Math.PI : A.h, cs = Math.cos(h), sn = Math.sin(h), ox = back ? B.x + B.c * B.M.len : A.x, oz = back ? B.z + B.sn * B.M.len : A.z, y0 = w.ground(ox, oz);
  // The beach bends, so a long straight run-up may start in the sea or on a cliff: the longest one over fair ground
  const fair = (r) => { for (let e = 10; e <= r; e += 10) { const x = ox - cs * e, z = oz - sn * e; if (Math.abs(w.ground(x, z) - y0) > 1.6) return false; for (const K of w.near48(x, z)) { const dx = x - K.x, dz = z - K.z; if (Math.abs(dx * K.c + dz * K.sn) < K.l / 2 + 4 && Math.abs(dz * K.c - dx * K.sn) < K.w / 2 + 4) return false; } } return true; }, run = [90, 70, 50, 35, 20].find(fair) || 10;
  R.pick = n % 4 < 2 ? GARAGE[0] : 17; R.dress(); R.put(ox - cs * run, oz - sn * run, h, 30); R.news.length = 0; let was = false, x0 = 0, z0 = 0; const at = `the sand jumps from ${A.x.toFixed(0)}, ${A.z.toFixed(0)}${back ? ', ridden the other way' : ''}`;
  for (let t = 0; t < 30 && (c.x - ox) * cs + (c.z - oz) * sn < long + 50; t += DT) {
    const a = (c.z - oz) * cs - (c.x - ox) * sn, off = h - Math.atan2(c.vz, c.vx || 1e-6), turn = Math.atan2(Math.sin(off), Math.cos(off)); R.update(DT, { steer: Math.max(-1, Math.min(1, turn * 2.2 - a * 0.12)), throttle: 1, response: 14 });
    if (c.air && !was) { x0 = c.x; z0 = c.z; } if (!c.air && was && Math.hypot(c.x - x0, c.z - z0) > 4) flights++; was = c.air;
    for (const e of R.news.splice(0)) { assert.notEqual(e.type, 'bail', `fell off on ${at}`); assert.notEqual(e.type, 'lost', `put back on ${at}`); }
  }
  assert((c.x - ox) * cs + (c.z - oz) * sn >= long + 50, `never got to the end of ${at}`);
});
assert(flights >= sets.length * 1.5, `only ${flights} flights over ${sets.length} sets of sand jumps`);
console.log(`strand: flat sand ${Math.round(sum / 72)} m wide on average, ${sand.length} sand jumps in ${sets.length} sets, ${flights} flights, ${named.length} named jumps on it`);
