// Every jump on every track, taken slowly, normally and fast, from the left, the middle and the right (see src/jump.js).
// A jump is only a ramp and gravity: nothing may speed a car up, slow it down or throw it.
// node test/jumps.mjs, or add the names of maps to try just those
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { PACE, Race, place } from '../src/sim.js';
import { GRAVITY, airtime, plan, reach, strip } from '../src/jump.js';

const deg = (a) => a * 57.296, only = process.argv.slice(2), bad = [], out = [];
{ const t = airtime(40, 0.3, 2); assert(Math.abs(40 * 0.3 * t - (GRAVITY / 2) * t * t + 2) < 1e-9, 'comes down at the right height'); assert(reach(50, 0.3, 0) > reach(40, 0.3, 0), 'faster goes further'); }

for (const m of MAPS.filter((q) => q.data && (!only.length || only.includes(q.id)))) {
  const T = buildTrack(m.data); let most = 0, long = 0;
  for (const J of T.jumps) {
    const main = J.lip < T.n, name = `${m.id} ${main ? 'u' + T.u[J.lip].toFixed(1) : T.branches[T.path[J.lip]].name}`, P = plan(T, J), say = (q) => bad.push(`${name}: ${q}`), ramp = deg(Math.atan(P.slope));
    if (ramp > 24.5) say(`the ramp is ${ramp.toFixed(0)} degrees`); if (main && J.most < 44) say(`a car at ${J.most} already misses the road`);
    let steep = 0; for (let k = 0; k < 160; k++) { const i = T.next(J.lip, -k); if (T.gap[i] || T.wild[i]) break; steep = Math.max(steep, T.slope[i]); } if (deg(Math.atan(steep)) > 28.6) say(`the climb is ${deg(Math.atan(steep)).toFixed(0)} degrees`);
    for (const v of main ? [37, 42, 47, 52] : [36, 40, 44]) for (const lat of main ? [-4, 0, 4] : [-1.2, 1.2]) {
      if (main && v > J.most * 0.97) continue;
      const r = new Race(T, { laps: 3, play: false }), c = r.player, at = `at ${v} from ${lat}`; r.cars.length = 1; r.count = 0; place(T, c, T.next(J.lip, -2), lat, v); const go = { steer: 0, throttle: 0.5, brake: false, use: false, manual: true };
      let took = null, t = 0, was = v, end = '';
      for (; t < 5; t += 1 / 120) {
        const s = Math.hypot(c.vx, c.vz); r.update(1 / 120, go); if (c.respawned || c.boom || c.out) { end = c.boom ? 'blew up' : 'fell'; break; }
        if (!took && c.arc) { took = { t, y: c.y, up: Math.atan2(c.vy, Math.hypot(c.vx, c.vz)), v: Math.hypot(c.vx, c.vz), top: c.y }; was = s; }
        if (took) { took.top = Math.max(took.top, c.y); if (!c.air) break; }
      }
      if (!took) { say(`${at}: never took off ${end}`); continue; }
      if (Math.abs(took.v - was) > 1.6) say(`${at}: speed changed from ${was.toFixed(0)} to ${took.v.toFixed(0)}`); if (Math.abs(deg(took.up) - ramp) > 3) say(`${at}: leaves at ${deg(took.up).toFixed(0)} degrees, the ramp is ${ramp.toFixed(0)}`);
      if (end) { say(`${at}: ${end}`); continue; }
      const air = t - took.t; if (took.top - took.y > 12) say(`${at}: goes ${(took.top - took.y).toFixed(0)} up`); if (air * PACE > 3.5) say(`${at}: in the air for ${air.toFixed(1)}s`); most = Math.max(most, took.top - took.y); long = Math.max(long, air);
    }
  }
  // The landing strip: at the right speed, up the middle, you come down in it and it is a perfect landing. It lies on the road, clear of the next jump
  for (const J of T.jumps.filter((q) => q.lip < T.n && !q.help)) {
    const Z = strip(T, J), name = `${m.id} u${T.u[J.lip].toFixed(1)}`; if (Z.spot) continue; for (let k = 0; k <= Z.to; k++) if (T.gap[T.next(J.land, k)]) { bad.push(`${name}: the landing strip runs over a gap`); break; }
    const r = new Race(T, { laps: 3, play: false }), c = r.player; r.cars.length = 1; r.count = 0; place(T, c, T.next(J.lip, -2), 0, Z.pace); let flew = false; for (let k = 0; k < 600 && !(flew && !c.air) && !c.out; k++) { r.update(1 / 120, { steer: 0, throttle: 0.5, brake: false, use: false, manual: true }); if (c.arc) flew = true; }
    if (!c.flow) bad.push(`${name}: at ${Z.pace.toFixed(0)} it is not a perfect landing (${T.ahead(J.land, c.i)} past the edge, the strip is ${Z.from} to ${Z.to}, ${c.lat.toFixed(1)} from the middle)`);
  }
  out.push(`${m.id.padEnd(10)} ${T.jumps.length} jumps, up to ${most.toFixed(0)} high and ${long.toFixed(1)}s`);
}
console.log(out.join('\n')); if (bad.length) console.log(`\n${bad.join('\n')}`); assert.equal(bad.length, 0, `${bad.length} things wrong with the jumps`); console.log('jumps ok');
