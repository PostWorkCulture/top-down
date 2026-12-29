// Explore: every big jump does what its board says, the ground joins up, and robot riders let loose on the island never get into trouble.
import assert from 'node:assert/strict';
import { World } from '../src/explore/world.js';
import { Roam, CLASS, HOME, JUMP, SPOT, TIERS } from '../src/explore/ride.js';
import { Traffic } from '../src/explore/traffic.js';
import { makeSquare, PLANTS } from '../src/explore/square.js';
import { Chart } from '../src/explore/chart.js';
import { dice, CELL, SIDE, SPAN } from '../src/explore/land.js';
import { excuse, praise, tierOf } from '../src/explore/words.js';
import { EXPLORE } from '../src/explore/index.js';
import { MAPS } from '../src/maps/index.js';
import { GARAGE } from '../src/shape.js';
import { buildTrack } from '../src/track.js';

const w = new World(), DT = 1 / 60;

/* ---------- The jumps ---------- */
assert(w.jumps.length >= 40, 'where have the jumps gone?'); assert.equal(new Set(w.jumps.map((J) => J.id)).size, w.jumps.length); assert.equal(new Set(w.jumps.map((J) => J.name)).size, w.jumps.length, 'two jumps with one name');
for (const k of [1, 2, 3, 4, 5]) assert(w.jumps.filter((J) => J.try === k).length >= 3, `hardly any jumps of the kind "${CLASS[k]}"`);
const R = new Roam({ n: 1 }, w, null, { store: null });
// Rides one from the start of its run-up. cap: no faster than this
function ride(J, { cap = 99, style = GARAGE[0], boost = true, press = 99 } = {}) {
  R.pick = style; R.dress(); const { pads } = w; if (!boost) w.pads = []; R.toJump(J, 0); const c = R.player; let out = null, news = null;
  for (let k = 0; k < 60 * 26 && !out; k++) {
    const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn, a = (c.z - J.z) * J.c - (c.x - J.x) * J.sn, off = J.h - Math.atan2(c.vz, c.vx || 1e-6), turn = Math.atan2(Math.sin(off), Math.cos(off)), steer = c.speed < 3 ? 0 : Math.max(-1, Math.min(1, turn * 2.2 - a * 0.12));
    for (let q = 0; q < 2; q++) R.update(DT / 2, { steer, throttle: c.speed < cap ? 1 : 0.12, brake: c.speed > cap + 3, use: d > press, response: 14 });
    for (const e of R.news.splice(0)) if (e.type === 'made' || e.type === 'missed') { out = e.type; news = e; } else if (e.type === 'lost') out = 'lost'; c.sweet = c.landed = c.hit = c.styled = 0; c.fluffed = false; if (d > J.gap + 200) out = 'rode past';
  }
  w.pads = pads; return { is: out || 'stuck', news, long: news ? Math.round(news.dist) : 0 };
}
const quick = GARAGE.at(0), all = (J, o, want) => { const r = ride(J, o); assert.equal(r.is, want, `${J.name}: ${JSON.stringify(o)} gives ${r.is}, ${r.long} m`); return r; };
for (const J of w.jumps) {
  if (J.try <= 2) { for (const style of [quick, 17]) all(J, { style }, 'made'); if (J.try === 1) all(J, { cap: J.right }, 'made'); } // easy ones do not even need all your speed
  if (J.try === 3) { all(J, { cap: J.right }, 'made'); const fast = all(J, {}, 'missed'), slow = all(J, { cap: J.least - 3 }, 'missed'); assert(fast.news.much, `${J.name} should be too much flat out`); assert(slow.news.by > 0, `${J.name} should be short when slow`); assert(/Too fast/.test(excuse(fast.news)) && /short/.test(excuse(slow.news))); }
  if (J.try === 4) { for (const style of [quick, 17]) all(J, { style }, 'made'); all(J, { boost: false }, 'missed'); }
  if (J.try === 5) for (const style of GARAGE) assert.notEqual(ride(J, { style }).is, 'made', `${J.name} was not supposed to be possible`);
}

/* ---------- The jump button ---------- */
{ // press: how far past the lip it goes down
  const c = R.player, hop = (held, v = 0, more = () => false) => { R.pick = quick; R.dress(); R.put(...HOME, v); R.news.length = 0; let high = 0, ups = 0, t = 0; for (let k = 0; k < (v ? 200 : 400); k++) { /* before the first ramp */ const was = c.air; R.update(DT / 2, { steer: 0, throttle: v ? 1 : 0, use: (k > 1 && k < 2 + held * 120) || more(k, c), response: 14 }); if (c.air && !was) ups++; if (c.air) t += DT / 2; high = Math.max(high, c.y - w.floor(c.x, c.z, c.y)); } const said = R.news.splice(0); return { high, ups, t: t / ups, said }; };
  for (const v of [0, 25]) { const tap = hop(0.02, v), long = hop(0.5, v); assert(tap.high > 2 && tap.high < 3.5, `a tap jumps ${tap.high.toFixed(1)} m`); assert(long.high > 5 && long.high < 7.5, `held it jumps ${long.high.toFixed(1)} m`); assert(tap.ups === 1 && long.ups === 1, 'one press is one jump, however long'); assert(!long.said.some((e) => e.type === 'air'), 'a jump on the spot is nothing to shout about'); }
  assert.equal(hop(0.02, 0, (k) => k > 30 && k < 40).ups, 1, 'no second jump in the air'); assert(hop(0.02, 0, (k) => k > 40 && k % 4 < 2).high < 3.5); assert(hop(0.02, 0, (k, q) => k > 60 && q.air && q.vy < -10).ups > 1, 'pressed just before landing, it jumps again');
  R.put(...HOME, 0); for (let k = 0; k < 60; k++) R.update(DT, { steer: 0, throttle: 0, use: true, response: 14 }); assert(!c.air, 'still held from before: nothing'); c.flipT = 1; c.pressed = false; R.update(DT, { steer: 0, throttle: 0, use: true, response: 14 }); assert(!c.air && c.vy < 5, 'not while he is off his bike');
  const easy = w.jumps.filter((J) => J.try <= 2).slice(0, 8), far = (J, press) => ride(J, { press }).long; let better = 0; for (const J of easy) { const plain = far(J, 99); if (Math.max(far(J, -4), far(J, -1)) > plain + 3) better++; } assert(better >= easy.length - 1, 'at the top of a ramp it takes you further');
  for (const J of w.jumps.filter((q) => q.try === 5)) for (const style of [quick, 17]) for (const press of [-10, -6, -3, -1.5, -0.5, 1]) assert.notEqual(ride(J, { style, press }).is, 'made', `${J.name} can be made with the jump button`);
}

/* ---------- The spawn point ---------- */
{
  const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player, go = (secs, more = {}) => { for (let k = 0; k < secs * 60; k++) Q.update(DT, { steer: 0, throttle: 1, response: 14, ...more }); }, at = () => [c.x, c.z, c.h, c.speed].map((v) => +v.toFixed(3));
  const J = w.jumps.find((q) => q.id === 'rush'); Q.toJump(J, 0); assert.equal(Q.again(), J, 'without one: back to the last ramp'); go(1.2); const was = at(); assert(c.speed > 15); assert(Q.plant()); assert(Q.spot); go(4); assert(Math.hypot(c.x - was[0], c.z - was[1]) > 60); Q.again(); assert.deepEqual(at(), was, 'the same place, way and speed'); assert(Math.abs(c.y - w.ground(c.x, c.z)) < 0.3); assert(!c.air && Q.moved);
  const tries = [0, 1].map(() => { Q.again(); Q.news.length = 0; go(7); return Q.news.find((e) => e.type === 'made')?.dist; }); assert(tries[0] > J.gap - 4); assert.equal(tries[0], tries[1], 'every try is the same run-up');
  Q.again(); assert(Q.plant()); assert.equal(Q.spot, null, 'the button on top of it picks it up'); Q.toJump(J, 30); go(0.5); Q.plant(); const one = Q.spot; go(1.5); Q.plant(); assert(Q.spot && Q.spot !== one, 'and further on it moves'); Q.travel(J); assert.equal(Q.spot, null, 'the map takes it up'); assert.equal(Q.want, J);
  Q.toJump(J, 40); while (!c.leap) go(DT); go(0.4); assert(c.air && Q.plant()); assert.equal(Q.spot.v, 0); assert(Math.abs(Q.spot.y - w.ground(Q.spot.x, Q.spot.z)) < 6, 'in the air it goes to the ground'); Q.spot = null;
  let wet = null; for (let x = -1600; x < 1600 && !wet; x += 20) for (let z = -1400; z < 1400; z += 20) if (w.ground(x, z) < -3) { wet = [x, z]; break; } Q.put(...wet, 0, 0); Q.news.length = 0; assert(!Q.plant() && !Q.spot, 'not in the sea'); assert(Q.news.pop().no);
  Q.put(...HOME, 0); Q.plant(); const S = Q.spot; Q.put(HOME[0] + SPOT.far / 2, HOME[1], 0, 0); Q.lost('water'); assert.equal(c.x, S.x, 'out of the water near by: back to it'); Q.put(-900, -300, 0, 0); Q.trail.push([-950, -300, 0]); Q.lost('water'); assert.equal(c.x, -950, 'a long way off: back where you were');
  for (const J2 of w.jumps) if (J2.pier) { Q.toJump(J2, 10); Q.spot = null; Q.plant(); const y = c.y; go(1); Q.again(); assert(Math.abs(c.y - y) < 0.6, 'on the pier, not under it'); }
}

/* ---------- What is said about them ---------- */
for (const J of w.jumps) for (const time of [1.4, 2, 2.6, 3.4, 4.6]) { const e = { type: 'made', J, first: true, dist: J.gap + 20, time, high: 9, over: new Set(['road', 'water', 'bus', 'tower', 'church']), count: 3, perfect: true, tricked: { loops: 2, back: true }, record: true }, q = praise(e, 4, 43); assert(q && q.title && q.tier === tierOf(e)); assert(!/undefined|NaN/.test(Object.values(q).join(' ')), `odd words for ${J.name}: ${JSON.stringify(q)}`); assert(!/undefined|NaN/.test(excuse({ type: 'missed', J, by: 12, over: new Set() }) + excuse({ type: 'missed', J, by: 0, over: new Set() }))); }
{ const said = new Set(); for (let k = 0; k < 40; k++) for (const [t] of TIERS) { const q = praise({ type: 'air', dist: 60, time: t + 0.01, over: new Set(), count: 0 }, 0, 43); said.add(q.title).add(q.also); } for (const words of ['Wicked jump', 'Big air', 'That was aces', 'Ridiculous effort', 'WTF!']) assert(said.has(words), `nobody ever says "${words}"`); assert.equal(praise({ type: 'air', dist: 9, time: 0.9, over: new Set(), count: 0 }, 0, 43), null, 'a hop is nothing to shout about'); }

/* ---------- The ground ---------- */
const N = SIDE + 1, M = N + 2; for (const [a, b] of [[0, 4], [-2, 3], [5, -3], [9, 0], [11, -9], [-1, -9], [-11, -4], [1, 11], [8, 9], [-5, 2], [-10, 3], [15, 10]]) {
  w.nets.clear(); w.last = null; const p = makeSquare(w, a, b), q = makeSquare(w, a + 1, b), r = makeSquare(w, a, b + 1);
  for (const S of [p.pos, p.net, ...p.plants, ...(p.roads ? [p.roads.pos, p.roads.info] : [])]) assert(S.every(Number.isFinite), `square ${a}, ${b} has numbers that are not numbers`); assert.equal(p.plants.length, PLANTS.length);
  for (let k = 0; k < N; k++) { assert(Math.abs(p.net[(k + 1) * M + N] - q.net[(k + 1) * M + 1]) < 1e-3, `a crack between squares at ${a}, ${b}`); assert(Math.abs(p.net[N * M + k + 1] - r.net[M + k + 1]) < 1e-3, `a crack below square ${a}, ${b}`); }
  for (const l of p.plants) for (let k = 0; k < l.length; k += 16) { const x = l[k + 12], z = l[k + 14]; for (const B of w.near48(x, z)) { const dx = x - B.x, dz = z - B.z; assert(!(Math.abs(dx * B.c + dz * B.sn) < B.l / 2 && Math.abs(dz * B.c - dx * B.sn) < B.w / 2), `something grows through a ${B.k} at ${x.toFixed(0)}, ${z.toFixed(0)}`); } }
}
{ const c = new Chart(w, 60); while (!c.rows(9)); assert(c.tall.every(Number.isFinite)); assert(c.tall.some((y) => y > 90), 'no mountains on the map'); assert(c.tall[0] < 0 && c.tall.at(-1) < 0, 'the island goes on beyond the map'); }

/* ---------- The road the rest of the game is given, and which nobody sees ---------- */
assert(!MAPS.some((m) => m.id === EXPLORE.id), 'the island is not a track'); { const T = buildTrack(EXPLORE.data); assert([...T.x, ...T.y, ...T.z].every(Number.isFinite), 'the stand-in road has no heights'); assert(Math.abs(T.x[0]) > 4000); }

/* ---------- Robot riders, let loose ---------- */
const trunks = new Map(); w.trunks = (x, z) => { const a = Math.floor(x / SPAN), b = Math.floor(z / SPAN), k = a * 1000 + b; let q = trunks.get(k); if (!q) trunks.set(k, (q = makeSquare(w, a, b).trunks)); return q[Math.min(3, Math.floor((z - b * SPAN) / (SPAN / 4))) * 4 + Math.min(3, Math.floor((x - a * SPAN) / (SPAN / 4)))]; };
let stuck = 0, metres = 0, flown = 0; const MINS = 2.5; for (let s = 1; s <= 8; s++) {
  const r = dice(s * 991), T = new Traffic(w.roads, 1), Q = new Roam({ n: 1 }, w, T, { store: null }), c = Q.player; Q.pick = GARAGE[s % GARAGE.length]; Q.dress(); Q.put(...(s === 1 ? HOME : [(r() - 0.5) * 1800, (r() - 0.5) * 1500, r() * 6.28]), 15); let steer = 0, hold = 0, use = false, x = c.x, z = c.z; Q.moved = false;
  for (let t = 0; t < MINS * 60; t += DT) {
    hold -= DT; if (hold < 0) { hold = 0.3 + r() * 2.2; steer = r() < 0.5 ? 0 : (r() - 0.5) * 2; use = s % 2 === 0 && r() < 0.6; /* half of them jump about as well */ if (Math.hypot(c.x, c.z) > 1100) steer = Math.sign(Math.sin(Math.atan2(-c.z, -c.x) - c.h)); } T.update(DT, c); Q.update(DT, { steer, throttle: 1, brake: false, use: use && hold > 0.2 });
    if (Q.moved) { Q.moved = false; if (!Q.news.some((e) => e.type === 'lost' || e.type === 'missed')) stuck++; } else metres += Math.hypot(c.x - x, c.z - z); for (const e of Q.news.splice(0)) if (e.type === 'air' || e.type === 'made') flown++; x = c.x; z = c.z; const at = `rider ${s} after ${t.toFixed(1)} s at ${x.toFixed(0)}, ${z.toFixed(0)}`;
    assert([c.x, c.y, c.z, c.vx, c.vy, c.vz, c.h].every(Number.isFinite), `${at}: not a number`); const g = w.ground(x, z); assert(c.y > g - 0.5, `${at}: ${(g - c.y).toFixed(1)} m under the ground`); assert(c.y < g + 190, `${at}: ${(c.y - g).toFixed(0)} m up in the air`);
    for (const B of w.near48(x, z)) { const dx = x - B.x, dz = z - B.z, d = dx * B.c + dz * B.sn, a = dz * B.c - dx * B.sn; assert(!(Math.abs(d) < B.l / 2 - 0.6 && Math.abs(a) < B.w / 2 - 0.6 && c.y > B.y0 + 0.3 && c.y < B.top(d, a) - 1.3), `${at}: inside a ${B.k}`); }
  }
}
assert(stuck <= 8, `put back ${stuck} times for being stuck`); assert(metres > 25000, `only ${Math.round(metres)} m in all: something holds them up`); assert(flown > 25, 'hardly any jumps worth a word on the way');
console.log(`explore: ${w.jumps.length} jumps ridden, ${w.mounds.length} mounds, ${Math.round(metres / 1000)} km of wandering, ${flown} big jumps on the way, stuck ${stuck} times (cells of ${CELL} m)`);
