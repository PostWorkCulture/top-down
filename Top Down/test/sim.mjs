// Checks the circuit geometry and runs a full race with no graphics.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race } from '../src/sim.js';

for (const m of MAPS.filter((q) => q.data)) {
  const T = buildTrack(m.data);
  let minR = Infinity, at = 0;
  for (let i = 0; i < T.n; i++) { const r = 1 / Math.max(1e-6, Math.abs(T.k[i])); if (r < minR) { minR = r; at = i; } }
  console.log(`${m.name}: ${T.n} units, tightest radius ${minR.toFixed(1)} at point ${T.u[at].toFixed(1)}`);
  console.log('jumps', T.jumps.map((j) => j.len).join(', '), ' max slope', Math.max(...T.slope).toFixed(2), Math.min(...T.slope).toFixed(2));
  const clash = [];
  for (let i = 0; i < T.n; i += 3) for (let j = i + 50; j < T.n; j += 3) {
    if (T.n - j + i < 50) continue;
    const d = Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]);
    if (d < 25 && !T.gap[i] && !T.gap[j] && Math.abs(T.y[i] - T.y[j]) < 5) clash.push(`${T.u[i].toFixed(1)}~${T.u[j].toFixed(1)}:${d.toFixed(0)}`);
  }
  console.log('road overlaps:', clash.length, clash.slice(0, 12).join(' '));

  const race = new Race(T, { autopilot: true });
  const dt = 1 / 120, falls = {}, hits = {};
  let steps = 0;
  while (race.cars.some((c) => !c.finished) && steps++ < 120 * 420) {
    race.update(dt, { steer: 0, throttle: 1, brake: false });
    for (const c of race.cars) {
      assert(Number.isFinite(c.x + c.y + c.z + c.h), `${c.name} went non-finite`);
      if (c.respawned) { falls[c.name] = (falls[c.name] || []).concat(T.u[c.i].toFixed(0)); c.respawned = 0; }
      if (c.hit > 8) { const k = Math.floor(T.u[c.i]); hits[k] = (hits[k] || 0) + 1; }
      c.hit = 0;
    }
  }
  for (const c of race.order) console.log(c.name.padEnd(11), 'finish', c.finished.toFixed(1), 'best lap', c.bestLap.toFixed(1));
  console.log('resets', JSON.stringify(falls), '\nhard hits by point', JSON.stringify(hits));
  assert(minR > 13, 'corner too tight for the kerbs');
  assert.equal(clash.length, 0, 'two parts of the road overlap');
  assert(race.cars.every((c) => c.finished), 'every car should finish');
}
console.log('OK');
