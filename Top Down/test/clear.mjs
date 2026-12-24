// Nothing much in the way: a clear lane across open ground, few things on the road, nobody standing on it, and at least one
// wider stretch a lap for overtaking, with room for it.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race } from '../src/sim.js';

// How far a point is outside a thing, less than nothing inside it
const outside = (q, x, z) => { const dx = x - q.x, dz = z - q.z; if (q.w === undefined) return Math.hypot(dx, dz) - q.r; const c = Math.cos(q.turn || 0), s = Math.sin(q.turn || 0), a = Math.abs(dx * c - dz * s) - q.w / 2, b = Math.abs(dx * s + dz * c) - q.d / 2; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)); };
const LANE = 5.5; // clear each side of the middle of the way across, even inside the island's shipwreck. Everywhere else has far more

for (const m of MAPS.filter((q) => q.data)) {
  const D = m.data, T = buildTrack(D), n = T.n, big = m.id === 'island', main = (q) => q.route === undefined, name = m.name;

  // Open ground
  let least = 99, what = ''; for (let i = 0; i < n; i += 2) if (T.wild[i]) for (const S of T.solids) { if (S.wall || (S.y !== undefined && S.y > T.y[i] + 6)) continue; const d = outside(S, T.x[i], T.z[i]); if (d < least) { least = d; what = `${S.kind} at ${T.u[i].toFixed(1)}`; } }
  assert(least > LANE, `${name}: the ${what} leaves only ${least.toFixed(1)} beside the middle of the way across`);

  // On the road
  const smash = D.smash.filter((q) => main(q) && q.kind !== 'barndoors'), herds = D.herds.filter(main); assert(smash.length <= (big ? 9 : 5), `${name}: ${smash.length} groups of things to knock over on the main road`);
  for (const q of smash) assert((q.n || 1) <= 2 && Math.abs(q.lat) >= 8, `${name}: the ${q.kind} at ${q.u} should be a pair at the edge`);
  assert(herds.length <= (big ? 2 : 1) && herds.every((q) => q.n <= 6), `${name}: too many animals on the road`);
  const play = new Race(T).play; for (const G of play.groups) for (const p of G.people) { const lat = Math.abs((p.hx - T.x[p.i]) * T.nx[p.i] + (p.hz - T.z[p.i]) * T.nz[p.i]); if (p.i < n && !T.wild[p.i]) assert(lat > 5.5, `${name}: somebody stands in the middle of the road at ${T.u[p.i].toFixed(1)}`); }
  if (!big) assert(play.groups.every((G) => G.kind || G.people.every((p) => p.behind)), `${name}: the crowd belongs behind the wall`);

  // Wider stretches
  assert(D.wide?.length, `${name}: nowhere wide to overtake`); let secs = 0;
  for (let i = 0; i < n; i++) {
    const w = T.wide[i]; if (!w) continue; const at = `${name}: the wide stretch at ${T.u[i].toFixed(1)}`; if (w > 2) secs += T.step / 48; assert(w <= 5 && T.limit[i] > 9.4 + w - 0.7, `${at} is the wrong width`);
    assert(!T.gap[i] && !T.wild[i] && !T.closed[i], `${at} runs into something`); if (w > 1) assert(!T.cut[i], `${at} is where a side road joins`);
    for (const q of [...(D.things || []), ...T.solids]) assert(outside(q, T.x[i], T.z[i]) > 11.6 + w, `${at} runs into the ${q.kind}`);
    for (let j = 0; j < T.total; j += 2) { if (T.gap[j] || (j < n && Math.min((j - i + n) % n, (i - j + n) % n) < 60) || Math.abs(T.y[i] - T.y[j]) > 8) continue; assert(Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]) > (j < n ? 24.5 + T.wide[j] : 18.8) + w, `${at} runs into the road at ${T.u[j].toFixed(1)}`); }
  }
  assert(secs > 0.6, `${name}: only ${secs.toFixed(1)}s of wide road a lap`);
  console.log(`${name}: ${least > 90 ? 'no' : least.toFixed(0)} beside the way across${what ? ` (${what})` : ''}, ${smash.length} to knock over, ${secs.toFixed(1)}s of wide road`);
}
console.log('OK');
