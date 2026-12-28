// A race against a friend, played on two copies of the game at once with a poor connection between them: both must
// see the same race, and it must go on if one of them drops out. -v says how each race went, map=pool plays one track, all plays every one.
import { MAPS, listed } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, PACE, aiInput } from '../src/sim.js';
import { Duel } from '../src/duel.js';
import { setSeed } from '../src/luck.js';
import { collide, settle, tumble } from '../src/crash.js';

let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log(`FAIL ${what}`); } };
const twin = (id) => (id < 2 ? 1 - id : id); // the same car on the other screen
const TALK = process.argv.includes('-v');

// One side: a race, and a queue of what is on its way to it
function side(map, G, host, fps, net) {
  const race = new Race(buildTrack(map.data)), S = { race, fps, box: [], sent: { e: 0, f: 0 }, seen: {}, sure: 0 };
  const post = (kind, m, at) => { if (net.up) S.other.box.push({ at, kind, m }); }, late = () => net.t + net.lag + Math.random() * net.jitter;
  const duel = (S.duel = new Duel(race, { send: (m) => { S.sent.e++; S.sure = Math.max(S.sure, late()); post('e', JSON.parse(JSON.stringify(m)), S.sure); }, fast: (b) => { S.sent.f += b.byteLength; if (Math.random() > net.loss) post('f', b.buffer.slice(0), late()); } }));
  race.pick = G.cars[host ? 0 : 1]; duel.begin(G, host); race.duel = duel; race.crew(duel.size); race.rules(G.laps, {}); setSeed(G.seed); race.reset(); race.count = 0.6; return S;
}
// Counts what has happened on this screen, by the kind of thing and whose car
function note({ race, duel, seen }) { for (const e of race.play.events.splice(0)) { const k = `${e.type}${e.car >= 0 ? duel.out(e.car) : ''}`; seen[k] = (seen[k] || 0) + 1; } }
function frame(S, secs, net) {
  const { race, duel } = S, due = S.box.filter((q) => q.at <= net.t); S.box = S.box.filter((q) => q.at > net.t); for (const m of due) if (m.kind === 'e') duel.message(m.m); else duel.data(m.m);
  const p = race.player, A = aiInput(race.T, p, race.cars, race.time, race.progress(p), race.play.avoid, race.play.things.train, race.play.gear.goal(p)), n = Math.ceil(secs * PACE * 120); // a robot at the wheel, which uses what it picks up
  for (let k = 0; k < n; k++) race.update(secs / n, { ...A, use: Math.floor(race.time * 1.3) % 2 === 0 });
  note(S); for (const c of race.cars) { c.hit = 0; c.landed = 0; c.newLap = false; c.dunk = c.plunge = null; } duel.tick(secs);
}
const at = (list, q) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : 0; };
export function play(map, { bots = 0, lag = 0.05, jitter = 0.03, loss = 0.05, laps = 2, cut = 1e9, longest = 200, first = 0, gone = null } = {}) {
  const net = { t: 0, up: true, lag, jitter, loss }, G = { bots, cars: [1, 11], first, laps, seed: 12345 }, H = side(map, G, true, 60, net), F = side(map, G, false, 47, net); H.other = F; F.other = H;
  const next = [0, 0], errs = { H: [], F: [] }, moving = [], balls = [], alley = [], firm = new Map(), left = gone === 'host' ? [F] : gone === 'friend' ? [H] : [H, F]; let after = 0, wrong = 0;
  for (const t = 1 / 240; net.t < longest; net.t += t) {
    if (net.t > cut && net.up) net.up = false; if (gone && net.t > cut + 8 && !left[0].duel.alone) left[0].duel.left(); // it takes a while to be sure
    [H, F].forEach((S, k) => { if (net.t + 1e-9 < next[k] || (net.t > cut && !left.includes(S))) return; frame(S, 1 / S.fps, net); next[k] += 1 / S.fps; });
    if (net.up && net.t % 0.1 < t) for (const [A, B] of [[H, F], [F, H]]) for (const c of A.race.cars) { const o = B.race.cars[twin(c.id)], dt = A.race.time - B.race.time; if (!c.far && o.far) errs[A === H ? 'F' : 'H'].push(Math.hypot(c.x - c.vx * dt * PACE - o.x, c.z - c.vz * dt * PACE - o.z)); }
    for (const S of [H, F]) for (const c of S.race.cars) if (c.far) { if (c.flipT > 0 || c.out > 0 || !(c.firm > 6.2)) firm.delete(c); else if (!firm.has(c)) firm.set(c, net.t); else if (net.t - firm.get(c) > 2) wrong++; }
    if (net.up && net.t % 1 < t) {
      const ca = H.race.play.things.balls?.list[0], cb = F.race.play.things.balls?.list[0]; if (ca?.state === 'alley' && cb?.state === 'alley') alley.push(Math.hypot(ca.x - cb.x, ca.z - cb.z) - Math.abs(H.race.time - F.race.time) * 60);
      const list = (S) => (S.race.play.things.hazards?.list || []).filter((q) => q.kind === 'mover' && q.on), a = list(H), b = list(F), la = H.duel.loose(), lb = F.duel.loose(); if (a.length === b.length) a.forEach((q, i) => moving.push(Math.hypot(q.x - b[i].x, q.z - b[i].z)));
      la.forEach((q, i) => { if ((q.state || 'on') === 'on' && q.on !== false && (lb[i].state || 'on') === 'on') balls.push(Math.hypot(q.x - lb[i].x, q.z - lb[i].z)); });
    }
    if (left.every((S) => S.race.cars.every((c) => c.finished)) && ++after > 240) break;
  }
  if (!gone) for (const S of [H, F]) { for (const m of S.box) if (m.kind === 'e') S.duel.message(m.m); note(S); } // what was still on its way when we stopped
  const say = (S) => S.race.cars.map((c) => [S.duel.out(c.id), c.finished]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  return { H, F, net, mid: Math.max(at(errs.H, 0.5), at(errs.F, 0.5)), most: Math.max(at(errs.H, 0.95), at(errs.F, 0.95)), moving: at(moving, 0.95), balls: at(balls, 0.95), alley: at(alley, 0.95), wrong, order: [H, F].map((S) => S.race.order.map((c) => S.duel.out(c.id)).join('')), times: [say(H), say(F)] };
}

const only = process.argv.find((a) => a.startsWith('map='))?.slice(4), maps = MAPS.filter((m) => m.data && listed(m) && (only ? m.id === only : process.argv.includes('all') || ['picnic', 'sushi', 'pool'].includes(m.id))); // jumps, moving floors, balls
for (const m of maps) for (const bots of [0, 4]) {
  const R = play(m, { bots, first: bots ? 1 : 0 }), name = `${m.id}, ${bots ? 'with the computer' : 'just the two'}`, kb = (S) => (S.sent.f / S.race.time / 1024).toFixed(1);
  if (TALK) console.log(name, 'order', R.order.join(' '), 'times', R.times.map((l) => l.map((t) => t.toFixed(2)).join(' ')).join(' | '), `out by ${R.mid.toFixed(2)}, 95% under ${R.most.toFixed(2)}, hazards ${R.moving.toFixed(2)}, balls ${R.balls.toFixed(2)}, KB/s ${kb(R.H)} ${kb(R.F)}, news ${R.H.sent.e} ${R.F.sent.e}`);
  check(R.times.every((l) => l[0] > 0 && l[1] > 0), `${name}: both of them finish`); check(R.order[0] === R.order[1], `${name}: the same result on both screens (${R.order})`);
  check(R.times[0].every((t, k) => Math.abs(t - R.times[1][k]) < 0.01), `${name}: the same times`); check(R.mid < 1 && R.most < 4.5, `${name}: cars are shown where they are (${R.mid.toFixed(2)}, ${R.most.toFixed(2)})`); check(!R.wrong, `${name}: no landing counts as one from a roll that never was (${R.wrong})`); check(R.alley < 1, `${name}: the cue ball is in the same place in its alley (${R.alley.toFixed(2)})`); check(R.moving < 1.5, `${name}: hazards are in the same place (${R.moving.toFixed(2)})`);
}
// What is told apart from the reports: everybody's pickups, rockets and spins turn up on both screens
const NEWS = ['pickup', 'zoom', 'rocket', 'oil', 'shock', 'shield', 'pop-shield', 'spin', 'flip', 'breach'];
if (!only || only === 'picnic') {
  const map = MAPS.find((m) => m.id === 'picnic'), R = play(map, { bots: 4, loss: 0.15, lag: 0.12, jitter: 0.06 }), near = (k) => [...Array(6).keys()].reduce((n, id) => n + (R.H.seen[k + id] || 0), 0), far = (k) => [...Array(6).keys()].reduce((n, id) => n + (R.F.seen[k + id] || 0), 0);
  if (TALK) console.log('poor line:', `out by ${R.mid.toFixed(2)}, 95% under ${R.most.toFixed(2)}`, NEWS.map((k) => `${k} ${near(k)}/${far(k)}`).join(', '));
  const apart = NEWS.filter((k) => near(k) !== far(k)).map((k) => `${k} ${near(k)}/${far(k)}`); check(near('pickup') > 5 && !apart.length, `on a poor line: what happens on one screen happens on the other (${apart})`); check(R.order[0] === R.order[1] && R.mid < 2, 'on a poor line: still the same race');
  for (const gone of ['host', 'friend']) {
    const Q = play(map, { bots: 4, cut: 14, gone, longest: 120 }), S = gone === 'host' ? Q.F : Q.H; if (TALK) console.log(`the ${gone} drops out:`, S.race.cars.map((c) => c.finished.toFixed(1)).join(' '));
    check(S.duel.alone && S.race.cars.every((c) => !c.far && c.finished > 0), `the ${gone} drops out: the computer takes over and every car still finishes (${S.race.cars.map((c) => c.finished.toFixed(1))})`);
  }
  { // rubbish must not get in
    const R = play(map, { longest: 3 }), { duel, race } = R.H, was = JSON.stringify(duel.told[1]), S = duel.stamp, good = [...duel.report()], W = good.length - 4; good[4] = 1; for (const v of [[], [1], [1, NaN, 1, S], [1, 5, 1, S, 1], [9, 9, 9, S], [1, race.time, 1, S, 1, ...Array(W - 1).fill(NaN)], [1, race.time, 1, S, 1, ...Array(W - 1).fill(1e30)], [1, race.time, 1, S, 77, ...Array(W - 1).fill(0)], [1, race.time, 1, S, 0, ...Array(W - 1).fill(0)], [2, 1, 50, S], good.map((q, k) => (k === 3 ? S + 1 : q))]) duel.data(new Float32Array(v).buffer);
    duel.data(new ArrayBuffer(7)); for (const m of [{}, { e: 'flip' }, { e: 'flip', c: 0 }, { e: 'emit', c: 1 }, { e: 'pickup', c: 1, n: -4, kind: 'x' }, { e: 'oil', c: 1, x: 'a' }, { e: 'spin', c: 1, n: {} }, { e: 'rocket', c: 1, to: 99 }, { e: 'flip', c: 1, i: 1e9, side: 'x' }]) duel.message({ ...m, r: S });
    check(JSON.stringify(duel.told[1]) === was && !(race.cars[0].flipT > 0), 'rubbish is ignored'); race.update(0.02, { steer: 0, throttle: 1, brake: false, use: false }); check(race.cars.every((c) => Number.isFinite(c.x + c.z + c.h)), 'and nothing breaks');
    duel.data(new Float32Array(good).buffer); check(duel.told[1].t === good[1], 'a proper report gets in');
    // A hit off a lip that only this screen saw: its owner never rolled, so its next landing is an ordinary one. When the owner says it rolls, it is not
    const c = race.cars[1], go = () => { race.update(0.02, { steer: 0, throttle: 0, brake: false, use: false }); return c.firm; }; Object.assign(duel.told[1], { t: race.time, flipT: 0, out: 0 }); c.firm = 9.2; check(go() <= 6.2, `only its owner says it rolled (${c.firm})`);
    Object.assign(duel.told[1], { t: race.time, flipT: 1, flipL: 1 }); check(go() > 6.2, `and then it did (${c.firm})`); }
  { // "Race again": the last race's news is still on its way when the next one starts, stamped later than anything from the new one
    const R = play(map, { longest: 6 }), { H, F } = R, late = F.duel.report(), news = { e: 'flip', c: 1, r: F.duel.stamp, i: 5 }, G = { ...H.duel.G, seed: 777 };
    for (const [S, host] of [[H, true], [F, false]]) { S.duel.begin(G, host); S.race.reset(); S.race.count = 0; } for (const S of [H, F]) for (let k = 0; k < 60; k++) S.race.update(1 / 60, { steer: 0, throttle: 1 });
    H.duel.data(late.buffer.slice(0)); H.duel.message(news); check(!H.duel.told[1] && !(H.race.cars[1].flipT > 0), 'news of the race before is left out of the next one');
    H.duel.data(F.duel.report().buffer); check(Math.abs(H.duel.told[1]?.t - F.race.time) < 0.01, 'and news of this one is not'); for (const c of H.race.cars) if (c.far) H.duel.drive(c, 0.02); check(Math.hypot(H.race.cars[1].x - F.race.cars[0].x, H.race.cars[1].z - F.race.cars[0].z) < 3, 'so the friend is shown where they are');
    // A host whose page is hidden when the race starts draws nothing, so it never says a word
    for (const [S, host] of [[H, true], [F, false]]) { S.duel.begin({ ...G, bots: 4 }, host); S.race.crew(6); S.race.reset(); S.race.count = 0; } for (let k = 0; k < 600; k++) { F.race.update(1 / 60, { steer: 0, throttle: 1 }); F.duel.tick(1 / 60); F.race.play.events.length = 0; }
    check(F.race.cars.slice(2).every((c) => !c.far && F.race.progress(c) > 60), 'a host that never says a word: the computer\'s cars set off all the same'); check(F.race.cars[1].invuln > 0, 'and the host\'s own car, still on the grid, can be driven through');
    // One crash with a friend is one crash, though they stay where they were until they have heard of it. Here nobody ever tells them
    { const hit = (far) => { const { race } = F, [me, it] = race.cars; Object.assign(me, { x: 0, y: 0, z: 0, h: 0, vx: 45, vz: 0, yaw: 0, style: 3, invuln: 0, out: 0, size: 1 }); settle(me); Object.assign(it, { ...me, id: 1, x: 5, vx: 25, far }); let n = 0; for (let k = 0; k < 24; k++) { const was = me.vx; collide([me, it]); if (me.vx < was - 0.01) n++; tumble(me, 1 / 120); me.x += me.vx / 120; it.x += it.vx / 120; if (far) { it.vx = 25; it.vz = 0; } } it.far = true; return [n, me.vx]; }, [a, va] = hit(false), [b, vb] = hit(true); check(a >= 1 && b === 1 && Math.abs(va - vb) < 2, `one crash with a friend is one crash (${b}, ${vb.toFixed(1)} against ${va.toFixed(1)})`); }
    // Leaving for a race of your own, with your friend still there
    H.race.duel = null; H.race.crew(H.race.all.length); H.race.reset(); H.race.count = 0; for (let k = 0; k < 600; k++) H.race.update(1 / 60, { steer: 0, throttle: 1 });
    check(H.race.cars.every((c) => !c.far && !c.called) && H.race.cars.filter((c) => c.lap >= 0).length > 3, 'the race after a race against a friend is a normal one'); }
}
console.log(bad ? `${bad} failed` : 'a race against a friend: all good'); process.exit(bad ? 1 : 0);
