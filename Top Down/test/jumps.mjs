// Every jump on every track, taken slowly, normally and flat out, from the left, the middle and the right (see src/jump.js).
// node test/jumps.mjs, or add the names of maps to try just those
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place } from '../src/sim.js';
import { GRAVITY, flight, plan } from '../src/jump.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), deg = (a) => a * 57.296, only = process.argv.slice(2), bad = [], out = [];
for (const [rise, dist] of [[0, 60], [-30, 60], [14, 70], [35, 95]]) { const F = flight(rise, dist); assert(Math.abs(F.up * F.time - (GRAVITY / 2) * F.time ** 2 - rise) < 1e-9, 'comes down at the right height'); assert(F.along >= 30 && F.along <= 44.01); }

for (const m of MAPS.filter((q) => q.data && (!only.length || only.includes(q.id)))) {
  const T = buildTrack(m.data); let most = 0, long = 0;
  for (const J of T.jumps) {
    const main = J.lip < T.n, name = `${m.id} ${T.u[J.lip].toFixed(1)}${main ? '' : ` (${T.branches[T.path[J.lip]].name})`}`, P = plan(T, J), way = Math.atan2(P.dz, P.dx), head = (i) => Math.abs(deg(wrap(Math.atan2(T.tz[i], T.tx[i]) - way))), say = (q) => bad.push(`${name}: ${q}`);
    // The road
    if (head(J.lip) > 5 || head(J.land) > 6) say(`bends in mid-air, ${head(J.lip).toFixed(0)} and ${head(J.land).toFixed(0)} degrees`); if (main && P.room < 3) say(`the road turns away ${P.room} after the landing`); if (P.time > 2.9) say(`${P.time.toFixed(2)}s is too long in the air`);
    // The flight
    for (const v of main || J.spring ? [30, 40, 46, 54] : [44, 52]) for (const lat of main ? [-4.5, 0, 4.5] : [-1.5, 1.5]) {
      const r = new Race(T, { laps: 3, play: false }), c = r.player; r.cars.length = 1; r.count = 0; place(T, c, T.next(J.lip, -3), lat, v); const go = { steer: 0, throttle: 1, brake: false, use: false, turbo: false, manual: true }, at = `at ${v} from ${lat}`;
      let took = null, t = 0, was = v; for (; t < 4 && !(took && (!c.air || c.landed > 0)); t += 1 / 120) { const s = Math.hypot(c.vx, c.vz); c.landed = 0; r.update(1 / 120, go); if (c.respawned || c.boom || c.out) break; if (!took && c.arc) { took = { t, y: c.y, v: Math.hypot(c.vx, c.vz), up: c.vy, was: s, top: c.y }; was = s; } if (took) took.top = Math.max(took.top, c.y); }
      if (!took) { say(`${at}: never took off`); continue; } if (c.respawned || c.boom || c.out) { say(`${at}: did not make it`); continue; }
      const air = t - took.t, beyond = (c.x - T.x[J.land]) * P.dx + (c.z - T.z[J.land]) * P.dz, off = deg(Math.atan2(took.up, took.v)) - deg(Math.atan(T.slope[J.lip]));
      if (beyond < -2) say(`${at}: came down ${(-beyond).toFixed(0)} short, at height ${c.y.toFixed(1)}`); if (air > P.time + 0.3) say(`${at}: in the air for ${air.toFixed(2)}s, should be ${P.time.toFixed(2)}`);
      if (took.v < was * (J.spring ? 0.75 : 0.8)) say(`${at}: lost speed taking off, ${was.toFixed(0)} to ${took.v.toFixed(0)}`); if (main && v === 46 && Math.abs(off) > (J.spring ? 22 : 7)) say(`${at}: leaves ${off.toFixed(0)} degrees off the ramp`);
      most = Math.max(most, took.top - took.y); long = Math.max(long, air);
    }
  }
  out.push(`${m.id.padEnd(10)} ${T.jumps.length} jumps, up to ${most.toFixed(0)} high and ${long.toFixed(1)}s`);
}
console.log(out.join('\n')); if (bad.length) console.log(`\n${bad.join('\n')}`); assert.equal(bad.length, 0, `${bad.length} things wrong with the jumps`); console.log('jumps ok');
