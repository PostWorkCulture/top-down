// Tricks in the air (src/tricks.js): hold to flip and let go in time to land on your wheels, tap for the others. One done in time pays a short boost on landing, one cut short costs a wobble, and nothing else changes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { MAPS, listed } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, makeCar, place, step } = await import('../src/sim.js');
const { TRICKS, TRICK, FLIP, SIDE, WAYS, coast, flipPay, poseOf, airLeft, showOff, stunt, touchdown, flying, drop } = await import('../src/tricks.js'), { BIKES } = await import('../src/shape.js');
const dt = 1 / 120, bike = [...BIKES][0], car = 0; assert(!BIKES.has(car));
const go = (ask = 0) => ({ steer: 0, throttle: 1, brake: false, use: false, manual: true, ...(typeof ask === 'object' ? ask : { trick: ask }) }), TAU = Math.PI * 2;
const pit = MAPS.find((m) => m.id === 'canyon').data, T = buildTrack({ ...pit, dirt: null, bmx: [[7.1, ['table'], 1.2]], heights: [], routes: [] }), J = T.bmx[0].jumps[0];
// One flight off the same lip. ask(t, c): the trick asked for, or { turn } to flip, t seconds after take-off
const fly = (ask, { style = bike, track = T, lip = J.lip, v = 44, after = 0.6 } = {}) => {
  const c = Object.assign(makeCar(0), { style }); place(track, c, track.next(lip, -14), 0, v); c.invuln = 0; let air = 0, t = 0, down = 0, styled = 0, fluffed = false, boosted = 0, flew = 0, top = 0, spill = 0; const seen = new Set();
  for (let k = 0; k < 120 * 4; k++) {
    const was = c.air; step(track, c, go(c.air ? ask(t, c) : 0), dt); if (c.air) { t += dt; air += dt; } if (c.trick) seen.add(c.trick); if (c.styled) { styled = c.styled; c.styled = 0; } if (c.fluffed) { fluffed = true; c.fluffed = false; } if (c.boost > 0) boosted += dt; if (c.flipT > 0) spill = 1;
    if (was && !c.air && air > 0.3) { flew = air; down ||= k; } if (!c.air) { air = 0; if (!down) t = 0; } if (down) top = Math.max(top, c.speed); if (down && (k - down) * dt > after) break;
  }
  return { c, flew, styled, fluffed, boosted, top, spill, seen: [...seen] };
};
const plain = fly(() => 0); assert(plain.flew > 0.9 && !plain.styled && !plain.fluffed && !plain.boosted, `a flight without a trick: ${JSON.stringify({ ...plain, c: 0 })}`);
for (let k = 1; k < TRICKS.length; k++) { // each of them, started at once, is done in time and pays
  const q = TRICKS[k], r = fly((t) => (t < 0.05 ? k : 0)); assert.deepEqual(r.seen, [k]); assert(Math.abs(r.styled - q.worth) < 1e-6, `${q.name} paid ${r.styled}`); assert(!r.fluffed && !r.spill); assert(r.boosted > q.worth * 0.8 && r.boosted < q.worth + 0.2, `${q.name}: boost for ${r.boosted.toFixed(2)}`);
  assert(r.top > plain.top + 1 && r.top < plain.top + 14, `${q.name}: ${r.top.toFixed(1)} against ${plain.top.toFixed(1)}: a small boost`); assert(Math.abs(r.flew - plain.flew) < 0.03, 'the flight itself is the same'); assert.equal(r.c.trick, 0); assert.equal(r.c.bank, 0);
}
for (const k of [1, 2, 3, 4]) { const r = fly((t) => (t > plain.flew - 0.2 ? k : 0)); assert(r.fluffed && !r.styled && !r.boosted && !r.spill, `${TRICKS[k].name} started too late: a wobble`); assert(r.top < plain.top + 0.5); }
{ // flips: round for as long as you hold, and it is all in when you let go
  const big0 = T;
  const hold = (turn, until, o) => { let far = 0; return { ...fly((t, c) => { far = Math.max(far, Math.abs(c.loop) + c.loops * TAU); return { turn: !c.done1 && far < until ? turn : ((c.done1 = true), 0) }; }, o), far: () => far }; }, once = TAU - coast;
  for (const turn of [1, -1]) { const r = hold(turn, once); assert(Math.abs(r.styled - flipPay(1, true)) < 1e-6, `a clean flip paid ${r.styled}`); assert(!r.fluffed && !r.spill && Math.abs(r.flew - plain.flew) < 0.03); assert(r.boosted > 0.5 && r.top > plain.top + 1); }
  assert(flipPay(1, false) > Math.max(...TRICKS.slice(1).map((q) => q.worth)), 'the plainest flip beats every other trick'); assert(flipPay(1, true) > flipPay(1, false) && flipPay(2, false) > flipPay(1, true) && flipPay(3, false) > flipPay(2, true) && flipPay(3, true) <= TRICK.most + 0.1, 'more flips pay more than cleaner ones');
  const early = hold(1, once - FLIP.near - 0.15), late = hold(1, once + FLIP.near + 0.15), half = hold(1, Math.PI - coast); assert(half.spill && half.fluffed && !half.styled, 'half way round is a fall'); assert(!early.spill && !late.spill, 'a little out is not a fall'); assert(early.styled <= flipPay(1, false) + 1e-6 && late.styled <= flipPay(1, false) + 1e-6, 'and not a clean one either');
  const all = hold(1, 99); assert(all.far() > 5, 'holding on goes on round'); const tap = hold(1, 0.05); assert(!tap.fluffed && !tap.styled && !tap.spill, 'a touch of the stick finds level again and costs nothing'); assert(!hold(1, 1.2).spill, 'nor does a longer one throw you off');
  const none = fly((t) => ({ turn: t > plain.flew - 0.5 ? 1 : 0 })); assert(!none.fluffed && !none.spill && !none.styled, 'with no time for a flip it does not begin'); assert.equal(fly(() => ({ turn: 1 }), { style: car }).spill, 0);
  { const c = Object.assign(makeCar(0), { style: bike }); place(big0, c, 100, 0, 30); c.air = true; c.vy = 40; stunt(big0, c, 0, dt, 1); assert(c.loopV > 0); stunt(big0, c, 4, dt, 1); assert(!c.trick && !c.queued && c.loop > 0, 'a push to the side during a flip does nothing, then or later'); }
  // Let go at every moment there is: there is one good stretch, wide enough for a thumb, and the clean part lies in the middle of it
  const line = []; for (let a = 0.4; a < TAU + 1.2; a += 0.1) { const r = hold(1, a); line.push(r.spill ? 'f' : r.fluffed ? 'w' : r.styled > 0.6 ? 'C' : r.styled ? 'o' : '.'); } const s = line.join(''), ms = (n) => (n * 100) / FLIP.rate; console.log(`let go of a flip: ${s}`); const good = /[oC]+/.exec(s)[0].length, clean = /C+/.exec(s)[0].length; assert(ms(good) > 160 && ms(good) < 320, `${ms(good)} ms to let go in`); assert(ms(clean) > 110 && /oC+o/.test(s));
}
{ // two or three on a big jump, and stopping part-way to go on again
  const big = buildTrack({ ...pit, dirt: null, bmx: [], heights: [], routes: [] }), lip = big.jumps.filter((q) => q.lip < big.n && !big.wild[q.lip]).sort((a, b) => b.gap - a.gap)[0]?.lip ?? big.jumps[0].lip, long = fly(() => 0, { track: big, lip }); console.log(`the biggest jump there lasts ${long.flew.toFixed(2)} s`);
  if (long.flew > 1.75) { let far = 0, r = fly((t, c) => { far = Math.max(far, Math.abs(c.loop)); return { turn: far < TAU * 2 - coast ? 1 : 0 }; }, { track: big, lip }); assert(Math.abs(r.styled - flipPay(2, true)) < 1e-6, `two flips paid ${r.styled}`); far = 0; r = fly((t, c) => { far = Math.max(far, Math.abs(c.loop)); return { turn: (far > 3 && t < 0.75) || far > TAU - coast ? 0 : 1 }; }, { track: big, lip }); assert(Math.abs(r.styled - flipPay(1, true)) < 1e-6, `stopped and went on: ${r.styled}`); }
}
{ // the second push turns a whip into a 360, and no hands into a superman, and pays for that one alone
  for (const [one, two] of Object.values(SIDE)) { const r = fly((t) => (t < 0.03 ? one : t > 0.15 && t < 0.17 ? two : 0)); assert.deepEqual(r.seen, [one, two]); assert(Math.abs(r.styled - TRICKS[two].worth) < 1e-6, `${TRICKS[two].name} paid ${r.styled}`); }
}
{ // the same one twice in a flight pays once, two different ones pay together, and there is a most
  const twice = fly((t) => (t < 0.05 || (t > 0.52 && t < 0.56) ? 4 : 0), { v: 48 }), both = fly((t) => (t < 0.03 ? 4 : t < 0.1 ? 2 : 0), { v: 48 }); assert(Math.abs(twice.styled - TRICKS[4].worth) < 1e-6); assert(both.fluffed || Math.abs(both.styled - TRICKS[4].worth - TRICKS[2].worth) < 1e-6, `both paid ${both.styled}`);
  const c = Object.assign(makeCar(0), { style: bike, air: true }); place(T, c, 100, 0, 30); c.air = true; for (let round = 0; round < 3; round++) { c.did = 0; for (let k = 1; k <= 4; k++) { stunt(T, c, k, dt); c.trickT = 9; stunt(T, c, 0, dt); } } assert.equal(c.bank, TRICK.most);
}
{ // a turbo that is still running when you land goes on for as long as it would have
  const c = Object.assign(makeCar(0), { style: bike }); for (const [had, bank, want] of [[2.4, 0.5, 2.4], [0, 0.5, 0.5], [0.4, 0.5, 0.9], [1.4, 0.9, 1.6]]) { place(T, c, 100, 0, 30); Object.assign(c, { boost: had, bank }); touchdown(T, c, 100, true, true); assert(Math.abs(c.boost - want) < 1e-6, `a boost of ${had} and a trick worth ${bank} make ${c.boost}, not ${want}`); }
}
{ // a car cannot, nothing happens on the ground, and an unknown trick is no trick
  const r = fly((t) => (t < 0.1 ? 1 : 0), { style: car }); assert(!r.seen.length && !r.styled); const c = Object.assign(makeCar(0), { style: bike }); place(T, c, 100, 0, 30); step(T, c, go(1), dt); assert.equal(c.trick, 0); c.air = true; stunt(T, c, 9, dt); stunt(T, c, -1, dt); assert.equal(c.trick, 0); assert(flying(c)); c.spin = 1; assert(!flying(c));
}
{ // a row of jumps saves it up and pays after the last
  const R = buildTrack({ ...pit, dirt: null, bmx: [[7.1, ['table', 'table', 'table'], 1]], heights: [], routes: [] }), lips = R.bmx[0].jumps.map((q) => q.lip), c = Object.assign(makeCar(0), { style: bike }); place(R, c, R.next(lips[0], -14), 0, 40); let paid = [], did = 0, was = false;
  for (let k = 0; k < 120 * 9; k++) { const up = c.air && !was; was = c.air; step(R, c, go(up ? (did++ % 2 ? 4 : 2) : 0), dt); if (c.styled) { paid.push([c.i, c.styled]); c.styled = 0; } if (!c.air && !R.pop[c.i] && c.i > lips[2] + 60) break; } // time to come down off the last: a motocross bike keeps its speed through the row and flies furthest off the third
  assert(did >= 2, 'it flies more than once'); assert(paid.length >= 1 && paid[0][0] > lips[1], `paid at ${paid.map((p) => p[0])}, lips at ${lips}`); assert(paid.reduce((a, p) => a + p[1], 0) > 0.29);
}
{ // knocked about in the air, or put back: gone, and nothing owed
  const c = Object.assign(makeCar(0), { style: bike }); place(T, c, 100, 0, 30); c.air = true; stunt(T, c, 1, dt); assert.equal(c.trick, 1); c.bank = 0.5; c.spin = 1; stunt(T, c, 0, dt); assert(!c.trick && !c.bank); drop(c); touchdown(T, c, 100, true, false); assert(!c.styled && !c.fluffed);
}
{ // how it is held: starts and ends level, all the way round once for a 360, and nothing odd from a friend's screen can break it
  for (let k = 1; k < TRICKS.length; k++) { const at = (f) => poseOf({ trick: k, trickT: f * TRICKS[k].time, trickL: -1 }), a = at(0), b = at(1), m = at(0.5); for (const q of [a, b]) assert(Math.abs(q.yaw) + Math.abs(q.roll) + Math.abs(q.nose) + q.ride[0] + q.ride[1] < 1e-6); assert(Math.abs(b.spin) < 1e-6 || Math.abs(Math.abs(b.spin) - TAU) < 1e-6); assert(Math.abs(m.yaw) + Math.abs(m.roll) + m.ride[0] + m.ride[1] + Math.abs(m.spin) > 0.9); }
  for (const c of [{}, { trick: 77 }, { trick: 4, trickT: 1e9, trickL: 1e9 }, { trick: 4, trickT: 0.2, trickL: 0 }, { loop: NaN }, { loop: 1e9 }, { loop: -3, trick: 77 }]) { const p = poseOf(c); assert([p.flip, p.spin, p.yaw, p.roll, p.nose, ...p.ride].every((q) => Number.isFinite(q) && Math.abs(q) < 7)); } assert.deepEqual(Object.values(WAYS).sort(), [1, 2, 3, 4]);
}
// On every track there are jumps with time for a trick, and the guess at how long is left is about right
for (const m of MAPS.filter((q) => q.data && listed(q))) {
  const R = buildTrack(m.data), c = Object.assign(makeCar(0), { style: bike }), r = new Race(R, { play: false }), { aiInput } = await import('../src/sim.js'); r.cars.length = 1; const me = r.player; me.style = bike; r.count = 0; let t = 0, guess = 0, off = [], n = 0; void c;
  for (let k = 0; k < 120 * 100 && me.lap < 1; k++) { r.update(dt, { ...aiInput(R, me, [me], 0, 0), manual: true }); if (me.air && flying(me)) { t += dt; if (!guess && t > 0.12) guess = airLeft(R, me); } else { if (t > 0.5 && guess < 2.35 && !me.respawned) { n++; off.push(Math.abs(guess - (t - 0.12))); } t = guess = 0; } me.respawned = 0; }
  off.sort((a, b) => a - b); const mid = off[off.length >> 1] ?? 9; console.log(`${m.name}: ${n} flights long enough for a trick in a lap, landing guessed to within ${mid.toFixed(2)} s`); assert(n >= 2, `${m.name}: too few jumps for tricks`); assert(mid < 0.2, `${m.name}: the guess is out by ${mid.toFixed(2)}`);
}
{ // the computer's riders only do ones there is time for, and are paid nothing
  const r = new Race(buildTrack(MAPS.find((m) => m.id === 'jungle').data), { autopilot: true, laps: 1 }); r.count = 0; r.cars.forEach((c) => { c.style = bike; }); let did = 0, bad = 0, flips = 0, was = r.cars.map(() => 0); for (let k = 0; k < 120 * 60; k++) { r.update(dt, {}); r.cars.forEach((c, j) => { const busy = c.trick || c.loop; if (busy && !was[j]) did++; if (c.loop && !was[j]) flips++; was[j] = busy; if (c.fluffed) { bad++; c.fluffed = false; } c.styled = 0; }); } console.log(`computer riders: ${did} tricks in a minute, ${flips} of them flips, ${bad} cut short`); assert(did > 8 && flips > 1 && bad < did * 0.25); assert.equal(showOff(T, r.cars[0], () => 0.9), 0);
}
{ // Your ghost goes round as you did, also from a saved lap, and a friend sees the flip where it really is
  const { Trial } = await import('../src/trial.js'), { Duel } = await import('../src/duel.js'), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); const R = buildTrack(MAPS.find((m) => m.id === 'jungle').data);
  const race = new Race(R, { play: false }), trial = new Trial(R, 'flips'), c = race.player, turn = (t) => (t > 1 && t < 2.4 ? (t - 1) * 8.7 : t > 4 && t < 4.7 ? (4 - t) * 8.7 : 0); race.alone(true); c.style = bike; c.lap = 0; c.pitch = 0.1;
  for (let t = 0; t < 6; t += dt) { c.lapTime = t; c.loop = turn(t); c.air = !!c.loop; trial.step(race); } c.done = 1; c.lastLap = 6; trial.step(race); assert(trial.best); let worst = 0, most = 0; for (let t = 0.1; t < 5.8; t += 0.013) { const g = {}; assert(trial.pose(t, g)); const p = poseOf(g); most = Math.max(most, Math.abs(p.flip)); if (Math.min(...[1, 2.4, 4, 4.7].map((q) => Math.abs(t - q))) > 0.06) worst = Math.max(worst, Math.abs(wrap(g.pitch + p.flip - 0.1 - turn(t)))); } assert(most > 3 && worst < 0.05, `the ghost is ${worst.toFixed(2)} out`); { const g = {}; trial.pose(3, g); assert(Math.abs(g.pitch - 0.1) < 0.01 && !g.loop); trial.pose(1.5, g); assert.equal(g.pitch, 0); }
  const G = { bots: 0, cars: [bike, bike], first: 0, laps: 3, seed: 5 }, side = (host) => { const r = new Race(R, {}), S = { r, out: [] }; S.d = new Duel(r, { send() {}, fast: (b) => S.out.push(b.buffer.slice(0)) }); r.pick = bike; S.d.begin(G, host); r.duel = S.d; r.crew(S.d.size); r.rules(3, {}); r.reset(); r.count = 0; return S; }, A = side(true), B = side(false), me = A.r.player;
  A.r.time = B.r.time = 5; Object.assign(me, { air: true, loop: 2, loopV: 8.7 }); A.d.tick(1); A.d.tick(1); assert(A.out.length); A.out.forEach((b) => B.d.data(b)); const far = B.r.cars[1]; B.d.drive(far, dt); assert(Math.abs(far.loop - 2) < 0.2, `sent 2, seen ${far.loop}`); B.r.time = 5.1; B.d.drive(far, dt); assert(far.loop > 2.5 && far.loop < 3.2, `it goes on round between reports: ${far.loop}`);
}
{ // The rider's poses: every bike has them, they move the rider and nothing else, and they are big enough to see from high above
  const { STYLES } = await import('../src/cars/models.js'), { Kit } = await import('../src/cars/kit.js');
  for (const k of BIKES) {
    const K = new Kit(); STYLES[k].build(K, null, new Kit()); const g = K.done(), A = g.attributes, n = A.position.count; assert(A.aRide0 && A.aRide1 && A.aRide2 && A.aRide3 && A.aTurn0 && A.aTurn1 && A.aTurn2 && A.aTurn3, `${STYLES[k].name}: no poses for the rider`);
    for (const [p, least] of [[0, 1], [1, 0.4]]) { let far = 0, moved = 0; const q = A[`aRide${p}`].array; for (let i = 0; i < n; i++) { const m = Math.hypot(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]); far = Math.max(far, m); if (m > 0.001) moved++; } assert(far > least && far < 3, `${STYLES[k].name}: pose ${p} moves ${far.toFixed(2)}`); assert(moved > n * 0.05 && moved < n * 0.8, `${STYLES[k].name}: pose ${p} moves ${moved} of ${n} points`); }
  }
  // A graphics card takes 16 sets of numbers for each point. One more and the thing is not drawn at all, without a word: that is how all the wheels once went missing
  const code = readFileSync(new URL('../src/car.js', import.meta.url), 'utf8'), head = code.match(/attribute vec4 aFx[\s\S]*?varying float vHot/)[0], count = (s) => [...s.matchAll(/attribute \w+ ([^;]+);/g)].reduce((a, m) => a + m[1].split(',').length, 0), plain = head.replace(/#ifdef RIDER[\s\S]*?#endif/, '');
  const body = 3 + count(head), wheel = 3 + count(plain) + 4 + 1; assert(body <= 16 && wheel <= 16, `too much for each point: body ${body}, wheels ${wheel}`); assert(count(head) - count(plain) === 8, 'the wheels should do without the poses'); console.log(`poses: ${BIKES.size} bikes, ${body} sets of numbers for a body, ${wheel} for a wheel`);
}
{ // The real keys: a trick with one hand never disturbs the driving of the other, before, during or after
  const on = {}, el = () => ({ addEventListener() {}, append() {}, setAttribute() {}, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }), get lastChild() { return el(); } });
  globalThis.addEventListener = (type, f2) => { (on[type] ||= []).push(f2); }; globalThis.document = { hidden: false, body: el(), getElementById: el, createElement: el, querySelector: el, querySelectorAll: () => [], addEventListener() {} }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [] } });
  const { Controls } = await import('../src/controls.js'), C = new Controls({ touch: false, press() {}, wake() {} }), key = (type, k, repeat = false) => on[type].forEach((f2) => f2({ key: k, repeat, target: {}, preventDefault() {} })), now = () => { const r = C.read(); return [r.throttle, +r.brake, r.steer, r.trick || r.turn * 10]; };
  key('keydown', 'ArrowUp'); now(); assert.deepEqual(now(), [1, 0, 0, 0], 'driving with the arrows');
  for (const [k, n, m] of [['w', -10], ['d', 2, 1], ['s', 10], ['a', 4, 3]]) {
    C.tricks.on = true; C.tricks.side = 0; key('keydown', k); assert.deepEqual(now(), [1, 0, 0, n], `${k} does its trick and nothing else`); for (let q = 0; q < 5; q++) key('keydown', k, true); assert.deepEqual(now(), [1, 0, 0, m ? 0 : n], m ? 'holding it down does not ask again' : 'holding it down goes on flipping');
    if (m) { key('keyup', k); key('keydown', k); assert.deepEqual(now(), [1, 0, 0, m], `${k} twice does the other one`); } else { key('keyup', k); assert.deepEqual(now(), [1, 0, 0, 0], 'and letting go stops it'); key('keydown', k); }
    C.tricks.hide(); for (let q = 0; q < 5; q++) key('keydown', k, true); assert.deepEqual(now(), [1, 0, 0, 0], `${k} still held as you land: no braking, no steering`); key('keyup', k); assert.deepEqual(now(), [1, 0, 0, 0], `after letting go of ${k} it still drives on`);
  }
  // pressed just before the stick is there: it counts, and it is not the brake any more
  C.tricks.gone = -1e9; key('keydown', 's'); assert.equal(now()[1], 1); C.tricks.show(); now(); assert.deepEqual(now(), [1, 0, 0, 10]); key('keyup', 's'); assert.deepEqual(now(), [1, 0, 0, 0]); C.tricks.hide(); C.tricks.gone = -1e9;
  { // a thumb: ease back a little to let go, without ever finding the middle, and it is not a push the other way
    const P = C.tricks, at = (x, y) => { P.move(7, x, y); return P.turn; }; P.on = true; P.down(7, 200, 200); assert.equal(at(200, 190), 0); assert.equal(at(200, 165), -1); assert.equal(at(202, 150), -1); assert.equal(at(202, 158), -1, 'a wobble is not letting go'); assert.equal(at(202, 172), 0, 'easing back is'); for (let y = 172; y <= 212; y += 4) assert.equal(at(202, y), 0, `on the way back, at ${y}`); assert.equal(at(202, 240), 1, 'right across is the other flip'); P.up(7); assert.equal(P.turn, 0, 'and so is lifting it');
    P.down(8, 200, 200); P.side = 0; P.move(8, 240, 200); assert.equal(now()[3], 2); P.move(8, 222, 200); P.move(8, 240, 200); assert.equal(now()[3], 1, 'out, a little back, and out again is twice'); P.up(8); P.hide(); C.tricks.gone = -1e9;
  }
  C.tricks.gone = performance.now(); key('keydown', 's'); now(); assert.deepEqual(now(), [1, 0, 0, 0], 'S just after landing was meant for a trick: it does not brake'); key('keyup', 's'); C.tricks.gone = -1e9;
  key('keydown', 'd'); key('keyup', 'd'); now(); assert.equal(C.tricks.hand, 'arrows', 'one letter does not change the hand you drive with while you hold an arrow');
  key('keydown', 's'); now(); assert.equal(now()[1], 1, 'on the ground S brakes as always'); key('keyup', 's'); key('keyup', 'ArrowUp'); assert.deepEqual(now(), [0, 0, 0, 0], 'and all let go is all let go'); key('keydown', 'w'); assert.equal(C.tricks.hand, 'letters', 'driving with the letters: the arrows do the tricks'); C.tricks.on = true; key('keydown', 'ArrowDown'); assert.deepEqual(now(), [1, 0, 0, 10]); key('keyup', 'ArrowDown'); key('keyup', 'w');
}
console.log('OK');
