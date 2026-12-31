// Explore: every big jump does what its board says, the ground joins up, and robot riders let loose on the island never get into trouble.
import assert from 'node:assert/strict';
import { World } from '../src/explore/world.js';
import { Roam, CLASS, HOME, JUMP, SPOT, TIERS } from '../src/explore/ride.js';
import { Traffic } from '../src/explore/traffic.js';
import { makeSquare, PLANTS, TREE, RUNOUT } from '../src/explore/square.js';
import { Chart } from '../src/explore/chart.js';
import { dice, CELL, SIDE, SPAN, RIVER, SKI, PIPE, CRATER, PLACES, coast } from '../src/explore/land.js';
import { excuse, jibe, praise, stuntTitle, tierOf } from '../src/explore/words.js';
import { rollOver } from '../src/crash.js';
import { FELL } from '../src/ui/sayings.js';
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
  if (J.try <= 2) { for (const style of [quick, 5]) all(J, { style }, 'made'); if (J.try === 1) all(J, { cap: J.right }, 'made'); } // easy ones do not even need all your speed
  if (J.try === 3) { all(J, { cap: J.right }, 'made'); const fast = all(J, {}, 'missed'), slow = all(J, { cap: J.least - 3 }, 'missed'); assert(fast.news.much, `${J.name} should be too much flat out`); assert(slow.news.by > 0, `${J.name} should be short when slow`); assert(/Too fast/.test(excuse(fast.news)) && /short/.test(excuse(slow.news))); }
  if (J.try === 4) { for (const style of [quick, 5]) all(J, { style }, 'made'); all(J, { boost: false }, 'missed'); }
  if (J.try === 5) for (const style of GARAGE) assert.notEqual(ride(J, { style }).is, 'made', `${J.name} was not supposed to be possible`);
}

/* ---------- The jump button ---------- */
{ // press: how far past the lip it goes down
  const c = R.player, hop = (held, v = 0, more = () => false) => { R.pick = quick; R.dress(); R.put(...HOME, v); R.news.length = 0; let high = 0, ups = 0, t = 0; for (let k = 0; k < (v ? 200 : 400); k++) { /* before the first ramp */ const was = c.air; R.update(DT / 2, { steer: 0, throttle: v ? 1 : 0, use: (k > 1 && k < 2 + held * 120) || more(k, c), response: 14 }); if (c.air && !was) ups++; if (c.air) t += DT / 2; high = Math.max(high, c.y - w.floor(c.x, c.z, c.y)); } const said = R.news.splice(0); return { high, ups, t: t / ups, said }; };
  for (const v of [0, 25]) { const tap = hop(0.02, v), long = hop(0.5, v); assert(tap.high > 2 && tap.high < 3.5, `a tap jumps ${tap.high.toFixed(1)} m`); assert(long.high > 5 && long.high < 7.5, `held it jumps ${long.high.toFixed(1)} m`); assert(tap.ups === 1 && long.ups === 1, 'one press is one jump, however long'); assert(!long.said.some((e) => e.type === 'air'), 'a jump on the spot is nothing to shout about'); }
  assert.equal(hop(0.02, 0, (k) => k > 30 && k < 40).ups, 1, 'no second jump in the air'); assert(hop(0.02, 0, (k) => k > 40 && k % 4 < 2).high < 3.5); assert(hop(0.02, 0, (k, q) => k > 60 && q.air && q.vy < -10).ups > 1, 'pressed just before landing, it jumps again');
  R.put(...HOME, 0); for (let k = 0; k < 60; k++) R.update(DT, { steer: 0, throttle: 0, use: true, response: 14 }); assert(!c.air, 'still held from before: nothing'); c.flipT = 1; c.pressed = false; R.update(DT, { steer: 0, throttle: 0, use: true, response: 14 }); assert(!c.air && c.vy < 5, 'not while he is off his bike');
  const easy = w.jumps.filter((J) => J.try <= 2).slice(0, 8), far = (J, press) => ride(J, { press }).long; let better = 0; for (const J of easy) { const plain = far(J, 99); if (Math.max(far(J, -4), far(J, -1)) > plain + 3) better++; } assert(better >= easy.length - 1, 'at the top of a ramp it takes you further');
  for (const J of w.jumps.filter((q) => q.try === 5)) for (const style of [quick, 5]) for (const press of [-10, -6, -3, -1.5, -0.5, 1]) assert.notEqual(ride(J, { style, press }).is, 'made', `${J.name} can be made with the jump button`);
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
{ // Spins (360!, 720!, 1080! per direction) and flips (Front Flip!, Double Front Flip!, Backflip!, Double Backflip!, ...)
  const cases = [
    [{ spinsL: 1, spinsR: 0, did: 1 << 3 }, '360!'],
    [{ spinsL: 0, spinsR: 1, did: 1 << 6 }, '360!'],
    [{ spinsL: 2, spinsR: 0, did: 1 << 3 }, '720!'],
    [{ spinsL: 0, spinsR: 2, did: 1 << 6 }, '720!'],
    [{ spinsL: 3, spinsR: 0, did: 1 << 3 }, '1080!'],
    [{ spinsL: 0, spinsR: 4, did: 1 << 6 }, '1440!'],
    [{ spinsL: 1, spinsR: 1, did: (1 << 3) | (1 << 6) }, '360 + 360!'],
    [{ loops: 1, back: false, front: 1, backs: 0 }, 'Front Flip!'],
    [{ loops: 2, back: false, front: 2, backs: 0 }, 'Double Front Flip!'],
    [{ loops: 3, back: false, front: 3, backs: 0 }, 'Triple Front Flip!'],
    [{ loops: 1, back: true, front: 0, backs: 1 }, 'Backflip!'],
    [{ loops: 2, back: true, front: 0, backs: 2 }, 'Double Backflip!'],
    [{ loops: 3, back: true, front: 0, backs: 3 }, 'Triple Backflip!'],
    [{ loops: 2, back: true }, 'Double Backflip!'],
    [{ loops: 2, front: 1, backs: 1 }, 'Front Flip + Backflip!'],
    [{ loops: 1, front: 0, backs: 1, spinsL: 1, spinsR: 0, did: 1 << 3 }, 'Backflip + 360!'],
    [{ loops: 2, front: 2, backs: 0, spinsL: 0, spinsR: 2, did: 1 << 6 }, 'Double Front Flip + 720!'],
    [{ loops: 2, front: 0, backs: 2, did: 1 << 2 }, 'Double Backflip + No hands!'],
    [{ loops: 1, front: 1, backs: 0, spinsL: 1, did: (1 << 3) | (1 << 2) | (1 << 4) }, 'Front Flip + 360 + No hands + Whip!'],
    [{ did: 1 << 1 }, 'Superman!'],
  ];
  for (const [tricked, want] of cases) {
    assert.equal(stuntTitle(tricked), want);
    const q = praise({ type: 'air', dist: 35, time: 1.0, over: new Set(), count: 0, tricked }, 0, 43);
    assert(q && q.title === want, `got ${q?.title}, wanted ${want}`);
    assert.equal(q.tier, tierOf({ type: 'air', dist: 35, time: 1.0, over: new Set(), count: 0, tricked }));
    assert(!/With a trick/.test(q.more), 'spins and flips should not repeat as generic "With a trick"');
  }
  const bigSpin = praise({ type: 'air', dist: 70, time: 2.6, over: new Set(), count: 0, tricked: { spinsL: 2, spinsR: 0, did: 1 << 3 } }, 0, 43);
  assert.equal(bigSpin.title, '720!'); assert(bigSpin.also.length > 0, 'bigger jumps keep their hype subtitle underneath');
}

/* ---------- And when he comes off ---------- */
{
  const nice = /nice air|tidy|lovely|superb|aces|textbook|wicked|big air|bonkers|so close|great/i, heard = []; for (let k = 0; k < FELL.length * 6; k++) heard.push(jibe({ type: 'bail' }).title);
  assert.equal(new Set(heard).size, FELL.length, 'some are never heard'); for (let k = 1; k < heard.length; k++) assert.notEqual(heard[k], heard[k - 1], 'the same one twice running');
  for (const words of ['Bailed', 'Nice try', 'Ooops', 'What was that!?', 'Lame', 'Nearly, I guess', 'Ouch!', 'Lame.. just lame.']) assert(FELL.includes(words)); assert(!FELL.some((q) => /They/.test(q)), 'there is nobody else here'); assert.equal(jibe({ type: 'bail' }).line, '');
  for (const J of w.jumps) for (const more of [{ by: 5 }, { by: 30 }, { by: 0 }, { by: 0, much: true }, { by: 0, fell: true }]) { const q = jibe({ type: 'missed', J, ...more }); assert(!nice.test(q.title + q.line.slice(J.name.length)) && !/undefined|NaN/.test(q.line), q.line); }
  const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player, J = w.jumps.find((q) => q.id === 'rush');
  // One jump, coming off in the air for so many seconds: everything that is said about it
  const fly = (fall) => { Q.toJump(J, 30); Q.news.length = 0; c.firm = 0; const said = []; for (let k = 0, n = 0; k < 60 * 9 && !said.some((q) => q === 'made' || q === 'missed'); k++) { Q.update(DT, { steer: 0, throttle: 1, response: 14 }); if (c.leap && ++n === 20 && fall) { rollOver(c, 1, 0, -1, 'hit'); c.flipT = c.flipL = fall; } said.push(...Q.news.splice(0).map((e) => e.type)); } return said.filter((q) => q !== 'pad' && q !== 'leap').join(); };
  assert.equal(fly(0), 'made'); assert.equal(fly(9), 'bail,missed', 'off in the air: said at once, and no praise for landing without the bike'); assert.equal(fly(0.2), 'bail,missed', 'also when he is back on it before it comes down');
  Q.put(...HOME, 20); Q.news.length = 0; c.firm = 0; rollOver(c, 1, 0, -1, 'hit'); for (let k = 0; k < 60; k++) Q.update(DT, { steer: 0, throttle: 1, response: 14 }); assert.equal(Q.news.filter((e) => e.type === 'bail').length, 1, 'one fall, one remark'); assert(!Q.news.some((e) => e.type === 'air' || e.type === 'made'));
}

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
/* ---------- Water you can ride through ---------- */
{ const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player; let over = 0, tried = 0; const turn = (h) => Math.max(-1, Math.min(1, Math.atan2(Math.sin(h - c.h), Math.cos(h - c.h)) * 2));
  for (let k = 1; k < RIVER.path.length; k++) for (const f of [0.3, 0.7]) for (const s of [-1, 1]) for (const v of [14, 40]) {
    const [ax, az] = RIVER.path[k - 1], [bx, bz] = RIVER.path[k], l = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / l) * s, nz = ((bx - ax) / l) * s, x = ax + (bx - ax) * f, z = az + (bz - az) * f, h = Math.atan2(nz, nx); if (coast(x, z) < 40) continue;
    Q.pick = GARAGE[tried % GARAGE.length]; Q.dress(); Q.put(x - nx * 34, z - nz * 34, h, v); Q.news.length = 0; tried++; for (let t = 0; t < 14 && (c.x - x) * nx + (c.z - z) * nz < 38; t += DT) Q.update(DT, { steer: turn(h), throttle: 1, response: 14 });
    assert(!Q.news.some((e) => e.type === 'lost'), `put back in the river at ${x.toFixed(0)}, ${z.toFixed(0)}`); if ((c.x - x) * nx + (c.z - z) * nz >= 38) over++; }
  assert(tried > 60 && over >= tried - 3, `across the river ${over} times out of ${tried}`);
  let wide = 0; for (let a = 0; a < 40; a++) { const X = Math.cos(a * 0.157), Z = Math.sin(a * 0.157); let run = 0; for (let d = 700; d < 2200; d++) { const g = w.ground(X * d, Z * d); if (g > 0) run = 0; else if (g > -1.5) run++; else break; } if (run >= 15) wide++; } assert(wide >= 28, `only ${wide} places in 40 along the shore with water to ride in`); // and it still gets deep further out
  let deep = false; for (let x = 0; x < 2200 && !deep; x += 10) deep = w.ground(x, 0) < -5; assert(deep, 'the sea never gets deep'); }

/* ---------- Nothing in the way after a jump ---------- */
for (const J of w.jumps) { const end = J.gap + J.flat + 165; for (const B of w.blocks) { if (B.J || J.roof) continue; const dx = B.x - J.x, dz = B.z - J.z, d = dx * J.c + dz * J.sn, a = dz * J.c - dx * J.sn, ca = Math.abs(Math.cos(B.h - J.h)), sa = Math.abs(Math.sin(B.h - J.h)); assert(!(d - (B.l * ca + B.w * sa) / 2 < end && d > J.gap + 2 && Math.abs(a) - (B.l * sa + B.w * ca) / 2 < 12), `a ${B.k} in the way after ${J.name}, ${(d - J.gap).toFixed(0)} m on`); }
  for (let d = J.gap; d < end; d += 5) for (const a of [-10, -5, 0, 5, 10]) { const l = w.trunks(J.x + J.c * d - J.sn * a, J.z + J.sn * d + J.c * a); for (let k = 0; k < l.length; k += TREE) { const dx = l[k] - J.x, dz = l[k + 1] - J.z, e = dx * J.c + dz * J.sn; assert(!(e > J.gap && e < end && Math.abs(dz * J.c - dx * J.sn) < 12), `a tree in the way after ${J.name}`); } } }
for (const M of w.mounds) for (let d = M.M.len; d < M.M.len + RUNOUT.small - 5; d += 5) { const x = M.x + M.c * d, z = M.z + M.sn * d, l = w.trunks(x, z); for (const B of w.near48(x, z)) { const dx = x - B.x, dz = z - B.z; assert(!(Math.abs(dx * B.c + dz * B.sn) < B.l / 2 && Math.abs(dz * B.c - dx * B.sn) < B.w / 2), `a ${B.k} in the way after a small jump at ${M.x.toFixed(0)}, ${M.z.toFixed(0)}`); } for (let k = 0; k < l.length; k += TREE) assert(Math.hypot(l[k] - x, l[k + 1] - z) > 5, `a tree in the way after a small jump at ${M.x.toFixed(0)}, ${M.z.toFixed(0)}`); }

/* ---------- All trees fall over (never throw you off); rocks stay solid ---------- */
{ const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player, all = [[], [], []]; for (let a = -10; a < 8; a++) for (let b = -7; b < 6; b++) { const l = w.trunks((a + 0.5) * SPAN, (b + 0.5) * SPAN); for (let k = 0; k < l.length; k += TREE) all[l[k + 4]].push(l.slice(k, k + TREE)); }
  assert(all[1].length > 60 && all[2].length > 20 && all[0].length > 5, `${all[1].length} small, ${all[2].length} big, ${all[0].length} rocks`); let fellSmall = 0, fellBig = 0, held = 0, tried = 0;
  const flatList = [...all[0], ...all[1], ...all[2]], alone = (e) => flatList.filter((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 13).every((q) => q[0] === e[0] && q[1] === e[1]);
  for (const kind of [1, 2, 0]) for (const e of all[kind].filter(alone).slice(0, 60)) { const flat = [-9, -6, -3, 0, 3].map((d) => w.ground(e[0] + d, e[1])); if (Math.max(...flat) - Math.min(...flat) > 1.6 || w.near48(e[0], e[1]).length) continue; Q.put(e[0] - 8, e[1], 0, 24); w.down.clear(); Q.news.length = c.hit = 0; let least = 99; tried++;
    for (let t = 0; t < 0.45; t += DT / 2) { Q.update(DT / 2, { steer: 0, throttle: 1, response: 14 }); least = Math.min(least, Math.hypot(c.vx, c.vz)); } const hit = Q.news.some((q) => q.type === 'felled' && q.x === e[0] && q.z === e[1]);
    if (kind > 0) { if (hit) { if (kind === 1) fellSmall++; else fellBig++; assert(c.hit < 3 && !(c.flipT > 0), `a ${kind === 2 ? 'big' : 'small'} tree hurt or threw off the rider`); assert(least > 18, `a tree slowed him too much to ${least.toFixed(0)}`); } }
    else { assert(!hit, 'a rock fell over'); if (least < 18 || c.hit > 3) held++; } }
  assert(fellSmall > 8 && fellBig > 5 && held > 1, `${fellSmall} small & ${fellBig} big trees fell, ${held} rocks held, of ${tried}`); w.down.clear(); console.log(`trees: ${fellSmall} small + ${fellBig} big trees knocked down with no fall, ${held} rocks stood`); }

/* ---------- Red Canyon: floor jumps and gentle exit trails back up to the rim ---------- */
{
  assert(w.canyonMounds.length >= 10, `only ${w.canyonMounds.length} jumps in the canyon`);
  assert(w.canyonExits.length >= 3, `only ${w.canyonExits.length} exits out of the canyon`);
  const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player;
  // Ride over canyon floor jumps and confirm clean air without bailing
  let canyonAirs = 0;
  for (const M of w.canyonMounds.slice(0, 6)) {
    Q.pick = quick; Q.dress(); Q.put(M.x - M.c * 32, M.z - M.sn * 32, M.h, 24); Q.news.length = 0;
    let aired = false;
    for (let t = 0; t < 4.5; t += DT) {
      const off = Math.atan2(Math.sin(M.h - c.h), Math.cos(M.h - c.h));
      Q.update(DT, { steer: Math.max(-1, Math.min(1, off * 2)), throttle: 1, response: 14 });
      if (c.air && c.airT > 0.25) aired = true;
      assert(!(c.flipT > 0), `bailed on canyon jump at ${M.x.toFixed(0)}, ${M.z.toFixed(0)}`);
    }
    if (aired) canyonAirs++;
  }
  assert(canyonAirs >= 4, `only ${canyonAirs} canyon floor jumps gave clean air`);
  // Climb every canyon exit trail from the canyon floor up onto the desert rim
  for (const E of w.canyonExits) {
    const h = Math.atan2(E.sn, E.c);
    Q.pick = quick; Q.dress(); Q.put(E.from[0] - E.c * 14, E.from[1] - E.sn * 14, h, 14); Q.news.length = 0;
    const startY = c.y;
    for (let t = 0; t < 16; t += DT) {
      const gx = E.to[0] + E.c * 18, gz = E.to[1] + E.sn * 18, goal = Math.atan2(gz - c.z, gx - c.x), off = Math.atan2(Math.sin(goal - c.h), Math.cos(goal - c.h));
      Q.update(DT, { steer: Math.max(-1, Math.min(1, off * 2.5)), throttle: 1, response: 14 });
      assert(!(c.flipT > 0), `bailed climbing canyon exit ${E.id}`);
      if (Math.hypot(c.x - E.to[0], c.z - E.to[1]) < 16 && c.y > E.y1 - 4) break;
    }
    assert(c.y > startY + 12 && c.y >= E.y1 - 5, `canyon exit ${E.id} only reached y=${c.y.toFixed(1)} (target ${E.y1.toFixed(1)})`);
  }
  console.log(`canyon: ${w.canyonMounds.length} floor jumps (${canyonAirs} tested for air), ${w.canyonExits.length} rim exits climbed cleanly`);
}

/* ---------- Downhill ski slope, long half-pipe, and compact volcano ---------- */
{
  const vol = PLACES.find((p) => p.id === 'volcano'), hot = w.jumps.find((q) => q.id === 'hot'), vRoad = w.roads.all.find((r) => r.id === 'volcano');
  assert(vol && vol.a <= 200 && vol.b <= 200 && CRATER.r <= 180 && CRATER.hole <= 36, 'volcanic area should be compact');
  assert(vRoad && Math.hypot(vRoad.x[vRoad.n - 1] - (hot.x - hot.c * hot.run), vRoad.z[vRoad.n - 1] - (hot.z - hot.sn * hot.run)) < 16, 'volcano road leads straight to the Hot Stuff run-up');

  // Downhill ski slope: ride from summit start gate all the way to the valley base apron
  const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player;
  assert(w.ground(SKI.x, SKI.z0) - w.ground(SKI.x, SKI.z1) > 120, 'ski slope has a real mountain drop');
  Q.pick = quick; Q.dress(); Q.put(SKI.x, SKI.z0 - 6, Math.PI / 2, 10); Q.news.length = 0;
  let skiAirs = 0, wasAir = false;
  for (let t = 0; t < 20 && c.z < SKI.z1; t += DT) {
    const goalX = SKI.x + Math.sin(t * 1.2) * 7, turn = Math.atan2(18, goalX - c.x) - c.h;
    Q.update(DT, { steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(turn), Math.cos(turn)) * 2)), throttle: 1, response: 14 });
    if (c.air && !wasAir) skiAirs++;
    wasAir = c.air;
    assert(!(c.flipT > 0), 'bailed on the ski slope');
  }
  assert(c.z >= SKI.z1 && skiAirs >= 3, `ski slope reached z=${c.z.toFixed(0)} with ${skiAirs} jumps`);

  // Long half-pipe: carve from wall to wall doing air tricks, landing every single jump back inside the half-pipe
  assert(PIPE.len >= 380 && w.ground(PIPE.x + PIPE.edge, PIPE.z0 + 100) - w.ground(PIPE.x, PIPE.z0 + 100) > 6, 'half-pipe is long with tall curved walls');
  Q.put(PIPE.x, PIPE.z0 + 14, Math.PI / 2, 20); Q.news.length = 0;
  let pipeJumps = 0, inPipeLands = 0, outPipeLands = 0, tricked = 0, side = -1; wasAir = false;
  for (let t = 0; t < 40 && c.z < PIPE.z1 - 10; t += DT) {
    const goalH = Math.PI / 2 + side * 0.9, off = Math.atan2(Math.sin(goalH - c.h), Math.cos(goalH - c.h));
    Q.update(DT, { steer: c.air ? 0 : Math.max(-1, Math.min(1, off * 2.8)), throttle: 1, trick: c.air && c.airT > 0.08 && c.airT < 0.14 ? 3 : 0, response: 14 });
    if (c.air && !wasAir) pipeJumps++;
    if (!c.air && wasAir) {
      if (Math.abs(c.x - PIPE.x) < PIPE.edge) inPipeLands++; else outPipeLands++;
      side = c.x > PIPE.x ? -1 : 1;
    }
    wasAir = c.air;
    for (const e of Q.news.splice(0)) if (e.tricked) tricked++;
    assert(!(c.flipT > 0), 'bailed in the half-pipe');
  }
  assert(inPipeLands >= 4 && outPipeLands === 0 && tricked >= 3, `half-pipe: ${pipeJumps} jumps, ${inPipeLands} landed in pipe, ${outPipeLands} outside, ${tricked} tricked`);
}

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
