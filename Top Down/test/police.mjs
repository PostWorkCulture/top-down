// The police on the island: they stand and drive about without being in the way, only you can set them off, three of them come and no more, the
// stars are what they should be, robots riding away on and off the road lose them in good time, and one that is penned in is busted and pays for it.
import assert from 'node:assert/strict';
import { World } from '../src/explore/world.js';
import { Roam, HOME } from '../src/explore/ride.js';
import { Traffic } from '../src/explore/traffic.js';
import { Jobs } from '../src/explore/jobs.js';
import { Police, FUZZ, payout } from '../src/explore/police.js';

const DT = 1 / 60, hyp = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), still = { steer: 0, throttle: 0, response: 14 };
const shelf = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; }, w = new World();
const make = () => { const T = new Traffic(w.roads, 1), store = shelf(), R = new Roam({ n: 1 }, w, T, { store: null }); R.jobs = new Jobs(R, { store }); R.police = new Police(R, T); return { T, R, P: R.police, c: R.player, store, said: [], worst: 0 }; };
const count = (P, m) => P.cars.filter((V) => V.mode === m).length;
// One frame, as scene.js does it
function frame(G, input = still) {
  const { T, R, P, c } = G; for (let k = 0; k < 2; k++) R.update(DT / 2, input); T.update(DT, c, P.cars.filter((V) => ['chase', 'lost', 'home'].includes(V.mode))); P.update(DT); R.moved = false; for (const e of R.news.splice(0)) if (e.type === 'fuzz') G.said.push(e);
  for (const V of P.cars) { if (V.gone) continue; assert(Number.isFinite(V.x + V.y + V.z + V.h + V.v + V.slope + V.roll), 'a police car is nowhere'); if (V.mode === 'chase') { G.worst = Math.max(G.worst, hyp(V.vx, V.vz)); assert(V.y > w.ground(V.x, V.z) - 0.6, `a police car is ${(w.ground(V.x, V.z) - V.y).toFixed(1)} m into the ground`); for (const B of w.near48(V.x, V.z)) { const q = P.into(B, V.x, V.z, V.y, 0); assert(!q || q[2] < 1.6 || B.k === 'ramp', `a police car is inside a ${B.k}`); } } }
  const S = P.stars, on = P.on; assert(on.length <= FUZZ.cars); assert.equal(S.lit + S.fading, on.length + on.filter((V) => V.close).length, 'a star for each car, and one for each that is close');
}
// Into the back of one that is parked
const ram = (G, V) => { const { R } = G, a = 14; R.put(V.x - Math.cos(V.h) * a, V.z - Math.sin(V.h) * a, V.h, 16); for (let k = 0; k < 120 && !G.P.hunt; k++) frame(G, { ...still, throttle: 0.6 }); assert(G.P.hunt, 'riding into a police car sets nothing off'); assert.equal(G.said.at(-1).what, 'start'); };

{ // how they are about
  const G = make(), { T, P, c } = G; assert(count(P, 'post') >= 7 && count(P, 'beat') === 5 && count(P, 'gone') === 2, `${count(P, 'post')} parked, ${count(P, 'beat')} on the road, ${count(P, 'gone')} out of sight`);
  for (const V of P.cars) if (V.mode === 'post') { const n = w.roads.near(V.x, V.z, {}); assert(n.d < n.R.half + 0.3 && n.d > n.R.half - 1.3 && !n.bridge, 'parked at the edge of the road'); assert(hyp(V.x - HOME[0], V.z - HOME[1]) > 25); for (const Q of G.R.jobs.pads) assert(hyp(Q.x - V.x, Q.z - V.z) > 10); }
  for (const L of T.lanes) { const l = L.cars; let turns = 0; for (let k = 0; k < l.length; k++) if (l[(k + 1) % l.length].s < l[k].s) turns++; assert(l.length < 2 || turns === 1, 'the cars in a lane are in order'); }
  for (let k = 0; k < 60 * 20; k++) frame(G); assert(!P.hunt && !G.said.length); const V = P.cars.find((q) => q.mode === 'post'); T.struck(V, { x: V.x, z: V.z }); assert(!P.hunt, 'only you set them off, not the other riders');
}
{ // riding into one that drives about: it leaves the traffic and comes after you
  const G = make(), { T, P, c } = G, V = P.cars.find((q) => q.mode === 'beat'), all = T.all.length; T.struck(V, c); assert.equal(V.mode, 'chase'); assert(!T.all.includes(V) && T.all.length === all - 1 && T.loose.includes(V)); assert.deepEqual(P.stars, { lit: 1, fading: 0 });
  P.stop(); P.cool = 0; G.R.put(V.x + 400, V.z, 0, 0); G.R.put(HOME[0], HOME[1], 0, 0); if (hyp(V.x - c.x, V.z - c.z) > 180) { for (let k = 0; k < 60 * 5; k++) frame(G); assert.equal(V.mode, 'beat', 'and goes back to work when it is over'); assert.equal(T.all.length, all); }
}
{ // standing still: busted, and it costs what losing them would have paid, but never more than you have
 for (const had of [200, 30, 0]) {
  const G = make(), { P, c } = G; G.R.jobs.earn(had); ram(G, P.cars[0]); let most = 0, t = 0; for (; t < 40 && P.hunt; t += DT) { frame(G, { ...still, brake: c.speed > 1 }); most = Math.max(most, P.stars.lit); } const lost = Math.min(had, FUZZ.pay); assert.equal(G.said.at(-1).what, 'busted'); assert.equal(G.said.at(-1).paid, lost); assert(t > FUZZ.grace, `caught after ${t.toFixed(1)} s`); assert(most >= 5, `only ${most} stars with everybody round you`); assert.equal(G.R.jobs.cash, had - lost); if (had) assert.equal(JSON.parse(G.store.getItem('drift-jobs')).cash, had - lost, 'the fine is kept as well'); assert(!(c.flipT > 0));
  G.T.struck(P.cars[0], c); assert(!P.hunt, 'and you can get away from there'); console.log(`standing still with £${had}: ${most} stars, busted after ${t.toFixed(1)} s, £${G.R.jobs.cash} left`);
 } }
{ // on the move: it takes two of them, both near, for three seconds, and it does not count in the air or off the bike
  const G = make(), { P, c } = G; ram(G, P.cars[0]); P.hunt.t = FUZZ.grace + 1; for (const V of P.cars.filter((q) => q.mode === 'gone')) P.take(V); const l = P.on; assert.equal(l.length, 3); G.R.jobs.earn(500);
  const hold = (secs, at, more = {}) => { P.hunt.held = 0; for (let t = 0; t < secs && P.hunt; t += DT) { Object.assign(c, { vx: 20, vz: 0, speed: 20, air: false, flipT: 0, ...more }); l.forEach((V, k) => { V.x = c.x + at[k]; V.z = c.z; V.y = c.y; }); P.follow(c, DT); } return P.held; };
  assert.equal(hold(4, [6, 60, 60]), 0, 'one of them cannot pen you in'); assert.equal(hold(4, [FUZZ.near + 2, 60, FUZZ.near + 2]), 0, 'too far away'); assert.equal(hold(4, [6, -6, 60], { air: true }), 0, 'in the air'); assert.equal(hold(4, [6, -6, 60], { flipT: 1 }), 0, 'off the bike');
  const most = hold(FUZZ.nick - 0.3, [6, -6, 60]); assert(P.hunt && most > 0.8 && most < 1, 'nearly'); for (let t = 0; t < 2; t += DT) { Object.assign(c, { vx: 20, speed: 20, air: false, flipT: 0 }); l.forEach((V) => { V.x = c.x + 40; }); P.follow(c, DT); } assert.equal(P.held, 0, 'break out and it starts again'); hold(FUZZ.nick + 0.2, [6, -6, 60]); assert(!P.hunt && G.R.news.some((e) => e.what === 'busted' && e.paid === FUZZ.pay) && G.R.jobs.cash === 500 - FUZZ.pay, 'busted on the move');
}
{ // by the map it does not count
  const G = make(), { P, R } = G; ram(G, P.cars[0]); for (let k = 0; k < 300; k++) frame(G, { ...still, throttle: 1 }); assert.equal(P.on.length, 3); assert(P.cars.every((V) => V.mode !== 'gone')); R.put(-600, -300, 0, 0); frame(G); assert.equal(G.said.at(-1).what, 'lift'); assert(!P.hunt && !R.jobs.cash); for (let k = 0; k < 60 * 8; k++) frame(G); assert(!P.on.length && count(P, 'gone') === 2, 'they go back to work'); R.reset(); frame(G); assert(!P.hunt);
}
// Robots. Along the roads, turning off at random, or across country towards somewhere far away
const roads = w.roads.all.filter((R) => ['motorway', 'road', 'street'].includes(R.kind));
function flee(G, how, seed) {
  const { c, P } = G; let R = null, i = 0, way = 1, t = 0, falls = 0, was = false, fell = 0, hold = 0, a = seed * 2.4, goal = null, on6 = 0, sum = 0; const most = () => P.stars.lit + P.stars.fading; let top = 0;
  for (; t < 200 && P.hunt; t += DT) {
    let x, z; if (how === 'road') { const n = w.roads.near(c.x, c.z, {}); if (!R) { R = n && roads.includes(n.R) ? n.R : roads[0]; i = 0; let d = 1e9; for (let k = 0; k < R.n; k++) { const e = hyp(R.x[k] - c.x, R.z[k] - c.z); if (e < d) { d = e; i = k; } } way = Math.cos(c.h) * R.tx[i] + Math.sin(c.h) * R.tz[i] > 0 ? 1 : -1; }
      while (hyp(R.x[i] - c.x, R.z[i] - c.z) < 14 + c.speed * 0.35) { i += way; if (R.loop) i = (i + R.n) % R.n; else if (i < 0 || i >= R.n) { const ex = R.x[clamp(i, 0, R.n - 1)], ez = R.z[clamp(i, 0, R.n - 1)]; let d = 1e9, N = null, at = 0; for (const Q of roads) if (Q !== R) for (let k = 0; k < Q.n; k++) { const e = hyp(Q.x[k] - ex, Q.z[k] - ez); if (e < d) { d = e; N = Q; at = k; } } R = N; i = at; way = (seed + Math.floor(t)) % 2 ? 1 : -1; if (!R.loop) { if (i < 4) way = 1; if (i > R.n - 5) way = -1; } break; } } x = R.x[i]; z = R.z[i]; }
    else { if (!goal || hyp(goal[0] - c.x, goal[1] - c.z) < 40) { a += 1.9; goal = [Math.cos(a) * 700, Math.sin(a) * 520 - 60]; } [x, z] = goal; }
    const turn = wrap(Math.atan2(z - c.z, x - c.x) - c.h), v = Math.max(0, c.speed); let brake = Math.abs(turn) > 0.9 && v > 22; if (hyp(c.vx, c.vz) < 4 && !(c.flipT > 0)) hold += DT; else hold = Math.max(0, hold - DT * 0.5); const stuck = hold > 1.2; if (hold > 2.6) hold = 0; frame(G, { ...still, steer: clamp(turn * 2, -1, 1) * (stuck ? -1 : 1), throttle: stuck ? 0 : 1, brake: brake || stuck });
    if (c.flipT > 0 && !was) falls++; was = c.flipT > 0; top = Math.max(top, most()); sum += most();
  }
  return { t, top, falls, mean: sum * DT / t, end: G.said.at(-1).what };
}
{ // trigger() starts a chase, and clearing a named jump shakes nearby cars for a bonus
  const G = make(), { P, c } = G; P.trigger(); assert(P.hunt && P.on.length >= 1, 'trigger starts a chase');
  const V = P.on[0]; V.x = c.x + 25; V.z = c.z; V.y = c.y;
  P.jumped(w.jumps[0]); assert(V.dazed >= 2 && P.hunt.jumped === 1, 'jump shakes nearby police');
  assert(G.R.news.some((e) => e.type === 'fuzz' && e.what === 'shook' && e.bonus === FUZZ.jumpBonus), 'shook event emitted');
  assert.equal(payout(6, 1), FUZZ.pay + 4 * FUZZ.starPay + FUZZ.jumpBonus, 'payout scales with stars and jump bonus');
}
for (const [how, n] of [['road', 7], ['country', 7]]) {
  const got = []; for (let s = 0; s < n; s++) { const G = make(); ram(G, G.P.cars[s]); const r = flee(G, how, s + 1); got.push(r); if (r.end === 'won') { const want = G.said.at(-1).pay; assert(want >= FUZZ.pay && want === payout(G.said.at(-1).most, G.said.at(-1).jumped)); assert.equal(G.R.jobs.cash, want); assert.equal(JSON.parse(G.store.getItem('drift-jobs')).cash, want); } assert(G.worst < 68, `a police car at ${G.worst.toFixed(0)} m a second`); }
  console.log(`${how}: ${got.map((r) => `${r.end} ${r.t.toFixed(0)} s (top ${r.top}, mean ${r.mean.toFixed(1)}, ${r.falls} falls)`).join('; ')}`); G_CHECK(how, got);
}
function G_CHECK(how, got) { const won = got.filter((r) => r.end === 'won'); assert(won.length >= got.length - 2, `${how}: only ${won.length} of ${got.length} got away`); assert(got.some((r) => r.top >= 5)); for (const r of won) assert(r.t > 8 && r.t < 130, `${how}: lost them in ${r.t.toFixed(0)} s`); }
console.log('OK');
