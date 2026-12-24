// Rows of bumps: holding the right pace is quicker than flat out. And what blows a car up: coming down off the road, and hitting something solid or a wall too fast.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place, step } from '../src/sim.js';
const dt = 1 / 120, tracks = MAPS.filter((m) => m.data), pit = tracks.find((m) => m.id === 'sandpit'), alone = (T) => { const r = new Race(T, { laps: 3, play: false }), c = r.player; r.cars.length = 1; r.count = 0; return [r, c]; };

// Every track has some, nothing else is on them, and none of them lead into a jump
for (const m of tracks) {
  const T = buildTrack(m.data); assert(T.lumps.length >= 2, `${m.name} has ${T.lumps.length} rows of bumps`);
  for (const L of T.lumps) { assert(L.pace > 30 && L.pace < 50, `${m.name}: a pace of ${L.pace.toFixed(0)}`); for (let k = 0; k <= L.len + 24; k++) { const i = (L.from + k) % T.n; assert(!T.gap[i] && !T.wild[i], `${m.name}: bumps at ${T.u[L.from].toFixed(1)} run into something`); } for (const [a, b] of m.data.rises || []) assert(T.u[L.from] > b || T.u[(L.from + L.len) % T.n] < a || T.u[(L.from + L.len) % T.n] < T.u[L.from], `${m.name}: bumps at ${T.u[L.from].toFixed(1)} on a hill`); }
  const r = new Race(T, {}); for (const H of r.play.things.hazards?.list || []) if (H.D?.kind === 'belt' || H.D?.look === 'piano') for (const L of T.lumps) { const a = T.u[L.from], b = T.u[(L.from + L.len) % T.n]; assert(b < H.D.span[0] || a > H.D.span[1], `${m.name}: bumps hidden under a ${H.D.look}`); }
}

// The right pace wins
for (const row of [[3.53, 5, 20, 1.6], [3.53, 5, 22, 1.6], [3.53, 6, 16, 1]]) {
  const T = buildTrack({ ...pit.data, lumps: [row], rises: [] }), L = T.lumps[0], time = (v) => { const [r, c] = alone(T); place(T, c, T.next(L.from, -24), 0, v); let t = 0, from = null; for (let k = 0; k < 1100; k++) { r.update(dt, { steer: 0, throttle: Math.hypot(c.vx, c.vz) < v ? 1 : 0, brake: false, use: false, manual: true }); t += dt; if (c.boom) return 99; const p = (c.i - L.from + T.n) % T.n; if (from === null && p < 40) from = t; if (from !== null && p > L.len + 4 && p < 400) return t - from; } return 99; };
  const best = Math.min(...[-2, 0, 2].map((d) => time(L.pace + d))), flat = time(54), slow = time(L.pace - 12); assert(best < flat - 0.05, `bumps ${row[2]} apart: ${best.toFixed(2)}s at their pace and ${flat.toFixed(2)}s flat out`); assert(best < slow, 'too slow should not win either');
}

// Something solid
{
  let tried = 0; for (const m of tracks) { const T = buildTrack(m.data), S = T.solids.find((s) => { if (s.kick || s.crush || s.soft || !(s.r > 1)) return false; for (let k = 4; k < 40; k += 3) { const y = T.lay(s.x + s.r + k, s.z); if (!(Math.abs(y - T.lay(s.x + s.r + 4, s.z)) < 0.2) || T.solids.some((q) => q !== s && Math.hypot(q.x - s.x - s.r - k, q.z - s.z) < (q.r || 3) + 4)) return false; } return true; }); if (!S) continue;
    const hit = (v, shield = 0) => { const [, c] = alone(T); let i = 0, d = 1e9; for (let k = 0; k < T.n; k++) { const q = Math.hypot(T.x[k] - S.x, T.z[k] - S.z); if (q < d && T.wild[k]) { d = q; i = k; } } if (d === 1e9) return null; place(T, c, i, 0, 0); c.x = S.x + S.r + 12; c.z = S.z; c.y = T.lay(c.x, c.z); c.h = Math.PI; c.vx = -v; c.vz = 0; c.shield = shield; for (let k = 0; k < 80; k++) { step(T, c, { steer: 0, throttle: v > 25 ? 1 : 0, brake: false, use: false, manual: true }, dt); if (c.boom) return c.lastBlown.why; if (v < 25 && Math.hypot(c.vx, c.vz) > v + 4) return 'pushed'; /* outside the open ground, where you are steered back in */ } return ''; };
    const fast = hit(46); if (fast === null || (fast && fast !== 'solid')) continue; if (fast === '') continue; tried++; assert.notEqual(hit(18), 'solid', `${m.name}: a gentle knock on ${S.kind || 'something'} should not blow you up`);
  } assert(tried >= 3, `only ${tried} solid things tried`); console.log(`solid things hit: ${tried}`);
}

// Over the barrier: flat out over a row and steering off it. The same line taken slowly stays on the road
{
  const T = buildTrack({ ...pit.data, lumps: [[3.53, 5, 22, 1.8]], rises: [] }), L = T.lumps[0], go = (v, turn) => { const [, c] = alone(T); place(T, c, T.next(L.from, 2), 5, v); c.h += turn; c.vx = Math.cos(c.h) * v; c.vz = Math.sin(c.h) * v; for (let k = 0; k < 260; k++) { step(T, c, { steer: 0, throttle: v > 40 ? 1 : 0, brake: false, use: false, manual: true }, dt); if (c.boom) return c.lastBlown.why; } return ''; };
  const wide = [0.3, 0.4, 0.5, 0.6].map((a) => go(56, a)); assert(wide.includes('over'), `flat out off a bump: ${wide}`); for (const a of [0.3, 0.4, 0.5, 0.6]) assert.equal(go(20, a), '', 'slowly over a bump should be safe');
}
console.log('bumps ok');
