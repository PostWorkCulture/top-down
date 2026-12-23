// No machine may pass so close to something solid that a car gets squeezed between the two and flicked back and forth.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place } from '../src/sim.js';

const dt = 1 / 120, CAR = 2.6; // the width of a car
const gap = (S, x, z) => { if (S.r) return Math.hypot(x - S.x, z - S.z) - S.r; const a = S.turn || 0, dx = x - S.x, dz = z - S.z, ex = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - S.w / 2, ez = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - S.d / 2; return Math.hypot(Math.max(ex, 0), Math.max(ez, 0)) + Math.min(Math.max(ex, ez), 0); };
for (const m of MAPS.filter((q) => q.data && (!process.env.MAP || q.id === process.env.MAP))) {
  const T = buildTrack(m.data), r = new Race(T, { autopilot: true }), hz = r.play.things?.hazards; if (!hz) continue; let least = 99; const quiet = { cars: [], order: r.order, laps: r.laps, count: 0, time: 9 };
  for (let k = 0; k < 120 * 60; k++) { hz.clock += dt; for (const H of hz.list) if (H.kind === 'mover' && H.way !== 'chase') { H.update(dt, quiet, hz.clock); if (!H.on) continue; for (const S of T.solids) if (Math.abs((S.y ?? 0) - H.y) < 9) { const d = gap(S, H.x, H.z) - H.r; least = Math.min(least, d); assert(d > CAR, `${m.name}: the ${H.look} squeezes cars against the ${S.kind} at ${S.x}, ${S.z}`); } } }
  console.log(`${m.name}: machines keep ${least > 90 ? 'well' : least.toFixed(1)} clear of anything solid`);
}
{ // and even if something does get on top of a car, it is pushed out bit by bit, not thrown across the road
  const m = MAPS.find((q) => q.data?.hazards?.some((h) => h.kind === 'mover' && h.way === 'loop' && !h.last)), T = buildTrack(m.data), r = new Race(T, { autopilot: true }), H = r.play.things.hazards.list.find((h) => h.way === 'loop' && !h.D.last), c = r.cars[0]; r.count = 0; H.update(dt, { cars: [], order: r.order, laps: r.laps, count: 0 }, 0); place(T, c, H.i, 0, 0);
  c.x = H.x + 0.3; c.z = H.z; c.y = H.y; c.invuln = 0; c.out = 0; const x = c.x, z = c.z; H.update(dt, { cars: [c], order: r.order, laps: r.laps, count: 0 }, 0); const d = Math.hypot(c.x - x, c.z - z); assert(d > 0.1 && d < 1.5, `pushed ${d.toFixed(1)} in one step`);
}
console.log('OK');
