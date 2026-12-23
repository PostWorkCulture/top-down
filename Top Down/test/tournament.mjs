// The tournament: points, saving, which cups are open, and that every race in it can be driven.
// node test/tournament.mjs, or add a cup's name to drive just that one
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { layout, order, plain } from '../src/layouts.js';
import { Race, place } from '../src/sim.js';
import { GRAVITY, takeOff } from '../src/jump.js';
import { CUPS, POINTS, PASS, event, load, save, isOpen, current, standings, finish, nextCup, go, taking, waiting, arrived } from '../src/tournament.js';

const store = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m }; };
const first = [0, 1, 2, 3, 4, 5, 6, 7, 8], last = [1, 2, 3, 4, 5, 6, 7, 8, 0];

/* ---------- Rules ---------- */
{
  const S = load(store()); assert.deepEqual(S, { best: {}, runs: {} }); assert.equal(current(S).id, 'paper');
  assert.deepEqual(CUPS.map((c) => isOpen(S, c.id)), [true, false, false, false, false], 'only the first cup is open to start with');
  let r = finish(S, 'paper', first); assert.equal(r.over, false); assert.equal(r.table[0].id, 0); assert.equal(r.table[0].points, POINTS[0]); assert.equal(S.runs.paper.length, 1); assert.equal(event('paper', 1).map, CUPS[0].races[1].map);
  const N = CUPS[0].races.length, B = Math.max(1, Math.round(N / 4)); for (let k = 1; k < N - B; k++) finish(S, 'paper', first); for (let k = 0; k < B; k++) r = finish(S, 'paper', last); assert.equal(r.over, true); assert.equal(r.place, 2, 'mostly first and sometimes last loses to somebody who is always near the front'); assert.equal(r.passed, true); assert.equal(r.opened?.id, 'sippy'); assert.equal(S.runs.paper, undefined); assert.equal(current(S).id, 'sippy');
  for (let k = 0; k < N; k++) r = finish(S, 'sippy', last); assert.equal(r.place, 9); assert.equal(r.passed, false); assert.equal(r.opened, null); assert.equal(isOpen(S, 'egg'), false); assert.equal(isOpen(S, 'sippy'), true, 'a cup you failed stays open');
  for (let k = 0; k < N; k++) r = finish(S, 'paper', last); assert.equal(S.best.paper, 2, 'a worse finish does not replace a better one'); assert.equal(isOpen(S, 'sippy'), true); assert.equal(nextCup('gold'), null);
  finish(S, 'sippy', first); const mid = JSON.stringify(S.runs.sippy); finish(S, 'paper', first); assert.equal(JSON.stringify(S.runs.sippy), mid, 'starting one cup leaves another alone');
}
{ // Half-way through a cup when a new one was put in before it: it stays open
  const S = load(store()); S.runs.egg = [first]; assert.equal(isOpen(S, 'egg'), true); assert.equal(current(S).id, 'egg'); assert.equal(isOpen(S, 'tea'), false);
}
{ // Level on points: the better best finish wins, and everyone keeps their own points
  const a = [1, 0, 2, 3, 4, 5, 6, 7, 8], T = standings([first, a]); assert.equal(T[0].points, T[1].points); assert.equal(T[0].id, 1, 'level all round, so the latest race decides');
  assert.equal(T.reduce((s, p) => s + p.points, 0), 2 * POINTS.reduce((x, y) => x + y, 0)); assert.equal(T.find((p) => p.id === 0).was, 0); assert.equal(T.find((p) => p.id === 0).gain, POINTS[1]);
}
{ // Saving, and rubbish in the save
  const s = store(), S = load(s); finish(S, 'paper', first); save(S, s); assert.deepEqual(load(s), S);
  for (const bad of ['nonsense', '[]', 'null', '{"runs":{"paper":[[0,1]]}}', '{"runs":{"paper":[[0,0,1,2,3,4,5,6,7]]},"best":{"sippy":44}}', '{"runs":{"gold":3}}']) { s.setItem('drift-cups', bad); assert.deepEqual(load(s), { best: {}, runs: {} }, bad); }
  s.setItem('drift-cups', JSON.stringify({ best: {}, runs: { paper: Array(9).fill(first) } })); assert.equal(load(s).runs.paper.length, CUPS[0].races.length - 1, 'saved when cups were longer: one race left');
  const q = store(); assert.equal(taking(S, q), null); go('paper', q); assert.equal(taking(S, q).n, 1); assert.equal(waiting(q), true); assert.equal(arrived(q), true); assert.equal(arrived(q), false); go('gold', q); assert.equal(taking(S, q), null, 'a locked cup cannot be loaded');
}

/* ---------- The races ---------- */
const playable = MAPS.filter((m) => m.data), tracks = Object.fromEntries(playable.map((m) => [m.id, buildTrack(m.data)])), seen = new Set(), only = process.argv[2];
for (const cup of CUPS) {
  assert.equal(cup.races.length, 4, `${cup.name} should have four races`); assert.equal(new Set(cup.races.map((r) => r.map)).size, 4, `${cup.name} has a map twice`);
  for (let n = 0; n < cup.races.length; n++) { const E = event(cup.id, n), key = E.map + E.record; assert.ok(!seen.has(key), `${key} is in two cups`); seen.add(key); assert.ok(!plain(E.spec)); }
}
for (const m of playable) assert.ok(CUPS.some((c) => c.races.some((r) => r.map === m.id)), `${m.id} is not in any cup: add it to CUPS in src/tournament.js`);
for (const [k, c] of CUPS.entries()) if (k) assert.ok(c.level.pace > CUPS[k - 1].level.pace && c.level.slot > CUPS[k - 1].level.slot, `${c.name} should be harder than the one before`);

const out = [];
for (const cup of CUPS) for (let n = 0; n < cup.races.length; n++) {
  if (only && cup.id !== only) continue; const E = event(cup.id, n), B = tracks[E.map], before = JSON.stringify([B.n, B.jumps.length, Array.from(B.x.slice(0, 50))]), T = layout(B, E.spec), name = `${cup.name} ${n + 1}, ${E.map}`;
  assert.equal(JSON.stringify([B.n, B.jumps.length, Array.from(B.x.slice(0, 50))]), before, `${name}: the normal track must not change`);
  for (const k of ['x', 'y', 'z', 'tx', 'tz', 'nx', 'nz', 'k', 'slope', 'limit', 'line', 'speed']) for (let i = 0; i < (T[k].length < T.total ? T.n : T.total); i++) assert.ok(Number.isFinite(T[k][i]), `${name}: ${k}[${i}] is ${T[k][i]}`);
  for (let i = 0; i < T.n; i++) { const j = (i + 1) % T.n, d = Math.hypot(T.x[j] - T.x[i], T.z[j] - T.z[i]); assert.ok(T.gap[i] || T.gap[j] || d < 4.5, `${name}: the road breaks at ${i}, ${d.toFixed(1)}`); assert.ok(T.tx[i] * T.tx[j] + T.tz[i] * T.tz[j] > 0.8, `${name}: the road turns sharply at ${i}`); }
  for (const id of E.spec.shut || []) assert.equal(T.of[B.branches[id].start], -1, `${name}: route ${id} should be closed`);
  for (const id of E.spec.via || []) assert.ok(T.of[B.branches[id].start] < T.n, `${name}: route ${id} should be the main road`);
  assert.equal(order(B, E.spec).main.length, T.n); assert.ok(T.barriers.every(([i, s]) => i >= 0 && i < T.total && Math.abs(s) === 1));
  // Uphill jumps, which most tracks only have backwards: at any speed you pass over the far edge, not into it
  for (const J of T.jumps) if (J.spring) for (const v of [20, 34, 44, 54]) {
    const L = J.lip, F = J.land, c = { x: T.x[L], y: T.y[L], z: T.z[L], vx: T.tx[L] * v, vz: T.tz[L] * v }; takeOff(T, c, J, v, false);
    const { dx, dz } = J.plan, t = ((T.x[F] - T.x[L]) * dx + (T.z[F] - T.z[L]) * dz) / (c.vx * dx + c.vz * dz), y = T.y[L] + c.vy * t - (GRAVITY / 2) * t * t; assert.ok(y > T.y[F], `${name}: the jump at ${T.u[L].toFixed(0)} is ${(T.y[F] - y).toFixed(1)} below its far edge at ${v}`);
  }

  // One lap with everybody in it, and the computer driving your car too
  const race = new Race(T, { laps: 1, autopilot: true, level: E.level }), slot = race.order.indexOf(race.player); assert.equal(slot, Math.min(8, E.level.slot), `${name}: starts in the wrong place`);
  let t = 0; const falls = new Map(); while (t < 200 && race.cars.some((c) => !c.finished)) { race.update(1 / 60, {}); t += 1 / 60; for (const c of race.cars) { assert.ok(Number.isFinite(c.x + c.y + c.z + c.h), `${name}: ${c.name} is nowhere`); if (c.respawned) falls.set(c, (falls.get(c) || 0) + 1); c.respawned = c.hit = 0; } race.play.events.length = 0; }
  const stuck = race.cars.filter((c) => !c.finished); assert.equal(stuck.length, 0, `${name}: ${stuck.map((c) => `${c.name} is at ${(T.u[c.i] ?? -1).toFixed(1)}`).join(', ')} after ${t.toFixed(0)}s`);
  const worst = Math.max(0, ...falls.values()); assert.ok(worst < 9, `${name}: someone came off ${worst} times in a lap`); out.push(`${name}: lap ${Math.min(...race.cars.map((c) => c.finished)).toFixed(1)}s, most falls ${worst}`);
}
// Down the High rail backwards: its ramp dips just under the felt, and landing there used to count as landing on the table
if (!only) {
  const T = layout(tracks.pool, { reverse: true, via: [1] }), R = tracks.pool.branches[1], dip = Math.min(...Array.from({ length: R.len }, (_, k) => T.of[R.start + k]).filter((i) => T.y[i] < -0.8)); assert.ok(dip < T.n, 'the ramp no longer dips, so this check can go');
  for (const speed of [30, 36, 42]) for (const lat of [-2.5, 0, 2.5]) { const r = new Race(T, { laps: 9, autopilot: true }), c = r.player; r.cars.length = 1; r.count = 0; place(T, c, dip - 40, lat, speed); for (let k = 0; k < 500; k++) { r.update(1 / 120, {}); assert.ok(!c.respawned, `put back on the ramp at ${speed} from ${lat}`); } }
}
console.log(out.join('\n')); console.log('tournament ok');
