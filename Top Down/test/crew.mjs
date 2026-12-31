// The riders on the island, and the garages: are they well away from where you start, do they race, slide about and make every jump they go round, do they wait for you, does a friend see the same ones, and can you get in and out of every garage?
import assert from 'node:assert/strict';
import { World } from '../src/explore/world.js';
import { HOME, Roam, RIDE } from '../src/explore/ride.js';
import { Traffic } from '../src/explore/traffic.js';
import { CREW, NEAR, RING } from '../src/explore/crew.js';
import { TOURS } from '../src/explore/tours.js';
import { Together } from '../src/explore/together.js';
import { GARAGES, YARD } from '../src/explore/jumps.js';
import { makeSquare, TREE } from '../src/explore/square.js';
import { SPAN } from '../src/explore/land.js';
import { GARAGE } from '../src/shape.js';

// The same dice every time, so that a release never stops by bad luck. After changing the riders, try others as well: SEED=2, 3 and so on
let seed = (+process.env.SEED || 1) * 7919; Math.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const w = new World(), DT = 1 / 60, hyp = Math.hypot, squares = new Map(); w.trunks = (x, z) => { const a = Math.floor(x / SPAN), b = Math.floor(z / SPAN), k = a * 1000 + b; if (!squares.has(k)) squares.set(k, makeSquare(w, a, b).trunks.flatMap((q) => [...q])); return squares.get(k); };
const idle = { steer: 0, throttle: 0, brake: false, response: 14, trick: 0, turn: 0 }, make = (traffic = null) => new Roam({ n: 1 }, w, traffic, { store: null, gang: true });
const hang = (c, r) => Object.assign(c, { x: r.c.x - Math.cos(r.c.h) * 16, z: r.c.z - Math.sin(r.c.h) * 16, y: r.c.y + 40, vx: 6, vz: 0, speed: 6, gone: false }); // up above and behind one of them, in nobody's way
const meet = (Q, k = 0, mode = 'wait') => { const P = Q.gang.packs[k], leg = P.tour.findIndex((L) => L.J); for (const r of P.riders) { r.leg = r.k = leg; r.mode = mode; r.s = 0; } const [x, z] = Q.gang.spot(P.riders[0]); Q.put(x + 9, z, 0, 0); return P; }; // you come across one lot, standing at a run-up

/* ---------- Who they are ---------- */
{ const Q = make(), G = Q.gang; assert.equal(G.riders.length, CREW.reduce((n, P) => n + P.styles.length, 0)); assert.equal(Q.cars.length, G.riders.length + 2); assert.equal(Q.cars[0], Q.player); Q.cars.forEach((c, k) => assert.equal(c.id, k, 'its number is its place on the list, which is also its model'));
  assert.equal(new Set(G.riders.map((r) => r.c.style)).size, G.riders.length, 'no two on the same bike'); assert(G.riders.every((r) => GARAGE.includes(r.c.style) && r.c.name)); Q.pick = G.riders[0].home; Q.dress(); G.dress(); assert(G.riders.every((r) => r.c.style !== Q.pick), 'nor on yours');
  for (const P of CREW) for (const id of P.tour) { if (Array.isArray(id)) { const [x, z] = id, y = w.ground(x, z); for (let a = 0; a < 6.28; a += 0.4) for (const d of [6, 12, RING.open]) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; assert(Math.abs(w.ground(X, Z) - y) < 0.09 * d + 0.2 && w.ground(X, Z) > 0.3, `${id} is not level`); for (const B of w.near48(X, Z)) assert(Math.abs((X - B.x) * B.c + (Z - B.z) * B.sn) > B.l / 2 + 1 || Math.abs((Z - B.z) * B.c - (X - B.x) * B.sn) > B.w / 2 + 1, `a ${B.k} at ${id}`); } continue; } const J = w.jumps.find((q) => q.id === id); assert(J && J.try <= 2, `${id} is not for them`); }
  for (const [id, legs] of Object.entries(TOURS)) for (const l of legs) for (let i = 0; i < l.length; i += 2) assert(hyp(l[i] - HOME[0], l[i + 1] - HOME[1]) > NEAR + 20, `${id} comes past the place where you start`);
  for (let k = 0; k < 40; k++) { const q = make(); assert(Math.abs(q.player.h + Math.PI / 2) < 1e-9 && q.player.x === HOME[0], 'you start facing up the screen'); q.others(DT); assert(q.gang.riders.every((r) => !r.live && r.c.gone && r.mode === 'ride' && hyp(r.c.x - q.player.x, r.c.z - q.player.z) > NEAR), 'nobody is about where you start, and all of them are on their way somewhere'); }
  Q.put(300, 100, 1.2, 0); Q.reset(); assert(Q.player.x === 300 && Math.abs(Q.player.h + Math.PI / 2) < 1e-9, 'and up the screen again when you come back to it'); }

/* ---------- Once round for everybody: two lots at a time, you with one and a friend with the other ---------- */
let shows = 0; for (const [a, b] of [[0, 1], [2, 3], [4, 4]]) {
  const T = new Traffic(w.roads, 1), Q = make(T), G = Q.gang, made = {}, was = new Map(); let fell = 0, tricks = 0, near = 0, both = 0, out = 0, off = 0; const lots = a === b ? [G.packs[a]] : [G.packs[a], G.packs[b]], did = { ride: 0, wait: 0, jump: 0, skid: 0 }; let all = 0;
  for (let t = 0; t < 270; t += DT) {
    hang(Q.all[0], lots[0].riders.at(-1)); if (lots[1]) hang(Q.all[1], lots[1].riders.at(-1)); Q.others(DT); T.update(DT, Q.player, G.cars); Q.news.length = 0;
    for (const P of lots) for (const r of P.riders) {
      const c = r.c, q = was.get(r) || {}, J = P.tour[r.leg].J, d = J ? (c.x - J.x) * J.c + (c.z - J.z) * J.sn : 99; did[r.mode]++; all++; if (r.mode === 'skid' && r.t > 2 && Math.abs(c.slip) > 5) out++; assert([c.x, c.y, c.z, c.vx, c.vy, c.vz, c.h].every(Number.isFinite), 'not a number'); assert(c.y > w.ground(c.x, c.z) - 0.5 || c.under, `${c.name} under the ground`);
      if (!q.air && c.air && r.mode === 'jump' && Math.abs(d) < 8) q.J = J; else if (q.air && !c.air && q.J) { const e = (c.x - q.J.x) * q.J.c + (c.z - q.J.z) * q.J.sn, l = (made[q.J.id] ||= [0, 0]); l[e > q.J.gap - 1 ? 0 : 1]++; q.J = null; } if (c.flipT > 0 && !q.flip) fell++; if (c.trick && !q.trick) tricks++; const D = r.mode === 'ride' ? w.roads.near(c.x, c.z, {}) : null, low = !!D && D.bridge && D.d < D.R.half + 6 && c.y < D.y - 8; if (low && !q.low) off++; q.air = c.air; q.flip = c.flipT > 0; q.trick = c.trick; q.low = low; was.set(r, q);
    }
    for (let i = 0; i < lots.length; i++) for (const r of lots[i].riders) for (const o of lots[i].riders) if (r.n < o.n && Math.abs(r.c.y - o.c.y) < 1) assert(hyp(r.c.x - o.c.x, r.c.z - o.c.z) > 0.5, 'one inside the other');
    for (const P of lots) if (P.riders.length > 1 && P.riders.every((r) => r.mode === 'ride' && r.k === P.riders[0].k)) { both++; if (Math.abs(P.riders[0].s - P.riders[1].s) < 40) near++; }
  }
  for (const P of lots) for (const { J } of P.tour) if (J) assert(made[J.id]?.[0] > 0, `nobody made ${J.name}`); const sum = (k) => Object.values(made).reduce((n, l) => n + l[k], 0); assert(sum(1) <= 2, `${sum(1)} fell short, of ${sum(0) + sum(1)}`); assert(fell <= 6, `${fell} falls`); assert((G.helped || 0) <= 5, `put back ${G.helped} times`); assert(off <= 1, `${off} times off a bridge`); shows += tricks; assert(did.ride / all > 0.35 && did.skid / all > 0.08 && did.wait / all < 0.25, `what they do all day: ${JSON.stringify(did)}`); assert(out / did.skid > 0.6, 'with the back wheel out'); if (both) assert(near / both > 0.7, `they race each other: close together ${Math.round((100 * near) / both)}% of the way`);
  console.log(`${lots.map((P) => P.id).join(' and ')}: ${sum(0)} jumps made, ${sum(1)} not, ${fell} falls, put back ${G.helped || 0} times, ${tricks} tricks; sliding round ${Math.round((100 * did.skid) / all)}% of the time`);
}
assert(shows > 25, `they show off: ${shows} tricks`);
{ const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player; for (const v of [16, 24, 32, 40]) for (const h of [2.2, 2.5, 2.75]) { Q.put(1004, 188, h, v); let high = 0, met = false; for (let t = 0; t < 1.8; t += DT) { Q.update(DT, { ...idle, throttle: 1 }); if (c.under === 'bridge') met = true; if (met) high = Math.max(high, c.y - w.top(c.x, c.z)); } assert(met && high < 2, `thrown ${high.toFixed(1)} m up by the edge of a bridge, at ${v}`); } }

/* ---------- They wait for you, but not for ever, and go on by themselves when you are not there ---------- */
{ const Q = make(), P = meet(Q), c = Q.player; for (let t = 0; t < 1; t += DT) Q.others(DT); assert(Q.news.some((e) => e.type === 'crew'), 'you are told'); Object.assign(c, { x: c.x - 110, vx: 0, vz: 0, speed: 0 }); let left = 0; for (let t = 0; t < 40 && !left; t += DT) { Q.others(DT); if (P.riders.some((r) => r.mode === 'jump')) left = t; } assert(left > 6 && left < 24, `they left after ${left.toFixed(1)} s`); assert.equal(Q.news.filter((e) => e.type === 'crew').length, 1, 'told once'); }
{ const Q = make(), G = Q.gang, c = Q.player; Object.assign(c, { x: 5000, z: 5000 }); const at = G.riders.map((r) => [r.c.x, r.c.z]), t0 = performance.now(); let far = 0; for (let t = 0; t < 240; t += 0.05) { Q.others(0.05); assert(G.riders.every((r) => !r.live && r.c.gone)); G.riders.forEach((r, k) => { far = Math.max(far, hyp(r.c.x - at[k][0], r.c.z - at[k][1])); }); } assert(far > 300, 'they get about when nobody is looking'); assert((performance.now() - t0) / 4800 < 2, 'at no cost');
  const r = G.riders.find((q) => q.mode === 'ride'); Object.assign(c, { x: r.c.x + NEAR - 60, z: r.c.z }); Q.others(DT); assert(r.live && !r.c.gone, 'and are really there when you come near'); Q.others(DT); assert(r.c.y > w.ground(r.c.x, r.c.z) - 0.3); }

/* ---------- Riding out solo on the island: independent riders visit your area, do their own jumps/donuts, and leave after a few actions ---------- */
{ const Q = make(), G = Q.gang, c = Q.player; Q.put(HOME[0], HOME[1], -Math.PI / 2, 18);
  let visitors = new Set(), jobs = new Set(), leftCount = 0, followersAtOnce = 0;
  for (let t = 0; t < 65; t += DT) {
    Q.update(DT, { ...idle, throttle: t < 20 ? 0.35 : 0.12 });
    Q.others(DT);
    let fol = 0;
    for (const r of G.riders) {
      if (r.live && r.job) { visitors.add(r.c.id); jobs.add(r.job); if (r.job === 'follow') fol++; if (r.job === 'leave') leftCount++; }
    }
    followersAtOnce = Math.max(followersAtOnce, fol);
  }
  assert(visitors.size >= 1, `riders should come visit your area (got ${visitors.size})`);
  assert(jobs.has('toJump') || jobs.has('toSkid') || jobs.has('roam'), `visiting riders should do independent nearby activities (saw ${[...jobs]})`);
  assert(followersAtOnce <= 1, `at most one rider should follow you at a time (got ${followersAtOnce})`);
  assert(leftCount > 0, 'visiting riders should leave after a few actions to return later'); }

/* ---------- Garages ---------- */
assert.equal(w.garages.length, GARAGES.length); for (const G of w.garages) {
  for (let x = -YARD.half; x <= YARD.half; x += 2) for (let z = -YARD.half; z <= YARD.half + 8; z += 2) { const l = w.trunks(G.px + x, G.pz + z); for (let k = 0; k < l.length; k += TREE) assert(hyp(l[k] - G.px - x, l[k + 1] - G.pz - z) > l[k + 3] + 1, `a tree in front of ${G.name}`); assert(Math.abs(w.ground(G.px + x, G.pz + Math.min(z, 6)) - G.y) < 0.6, `${G.name} is not level`); }
  const Q = new Roam({ n: 1 }, w, null, { store: null }), c = Q.player, go = (secs, cmd) => { for (let t = 0; t < secs; t += DT) Q.update(DT, { ...idle, ...cmd }); }; Q.put(G.px, G.pz + 12, -Math.PI / 2, 9); go(2, { throttle: 0.3 }); assert.equal(Q.news.filter((e) => e.type === 'garage' && !e.fast && e.G === G).length, 1, `${G.name} opens, once`);
  Q.put(G.px, G.pz, Math.PI / 2, 0); Q.news.length = 0; go(1.9, { throttle: 1 }); assert(c.z > G.pz + 13 && c.speed > 10 && !(c.flipT > 0), `out of ${G.name} again: ${(c.z - G.pz).toFixed(0)} m, at ${c.speed.toFixed(0)}`); assert(!Q.news.some((e) => e.type === 'garage'), 'and it does not open again on the way out'); assert(c.y > RIDE.deep);
  Q.put(G.px, G.pz + 12, -Math.PI / 2, 9); Q.news.length = 0; go(2, { throttle: 0.3 }); assert(Q.news.some((e) => e.type === 'garage' && !e.fast), 'but it does the next time'); Q.put(G.px - 30, G.pz, 0, 38); Q.news.length = 0; go(1, { throttle: 1 }); assert(!Q.news.some((e) => e.type === 'garage' && !e.fast), 'not when you race past');
  Q.travel(G); assert(hyp(c.x - G.px, c.z - G.pz) < 20 && Q.clear(c.x, c.z, c.y), 'by the map you come to a clear place in front');
}

/* ---------- A friend sees the same riders ---------- */
{ const box = []; let now = 5000; const side = (guest) => { const Q = make(); Q.pick = GARAGE[guest ? 1 : 0]; Q.dress(); const S = { Q, guest, G: Q.gang }; S.pal = Q.pal = new Together(Q); S.pal.connect({ guest, now: () => now, fast: (v) => box.push([S.other, 'data', v.buffer.slice(0), now + 70]), send: (m) => box.push([S.other, 'message', m, now + 70]) }); return S; }, A = side(false), B = side(true); A.other = B; B.other = A; meet(A.Q); B.Q.put(A.Q.player.x + 6, A.Q.player.z, 0, 0);
  const run = (secs, see) => { for (let t = 0; t < secs; t += DT) { now += DT * 1000; for (let k = box.length - 1; k >= 0; k--) if (box[k][3] <= now) { const [S, kind, m] = box.splice(k, 1)[0]; S.pal[kind](m); } for (const S of [A, B]) { S.Q.update(DT, idle); S.Q.others(DT); S.pal.tick(DT); S.Q.news.length = 0; } see?.(t); } };
  run(2.5); assert(!A.G.remote && B.G.remote, 'one of them looks after the riders'); const off = []; run(25, () => A.G.riders.forEach((r, k) => { const q = B.G.riders[k].c; if (!r.live || q.gone) return; assert.equal(q.style, r.c.style); off.push(hyp(q.x - r.c.x, q.z - r.c.z)); })); off.sort((x, y) => x - y); assert(off.length > 2000 && off[Math.floor(off.length * 0.95)] < 3.5, `${off.length} looks, ${off[Math.floor(off.length * 0.95)]?.toFixed(1)} m apart`);
  const G = B.G; for (const spoil of [[5, 1, 2], [4, NaN], [5, ...Array(G.riders.length * 6).fill(NaN)]]) B.pal.data(new Float32Array(spoil).buffer); B.pal.data(A.pal.report(A.G.riders[0].c, 4, 99).buffer); assert(G.riders.every((r) => Number.isFinite(r.c.x)), 'nonsense is left out');
  B.pal.gone({ left: true }); assert(!B.G.remote); B.pal.fast = B.pal.send = A.pal.fast = A.pal.send = () => {}; box.length = 0; { const r = B.G.riders[0], [x, z] = B.G.point(r.pack.tour[1], 20); r.leg = r.k = 1; r.mode = 'ride'; r.s = 20; B.Q.put(x + 9, z, 0, 0); } run(1.5); assert(B.G.riders.some((r) => r.live), 'alone again, they are yours'); console.log(`a friend sees them within ${off[Math.floor(off.length * 0.95)].toFixed(1)} m`); }
console.log(`crew: ${CREW.length} lots of riders, ${w.garages.length} garages, ${new Traffic(w.roads, 1).all.length} cars left`);
