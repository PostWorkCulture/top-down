// Checks which moments of a cup are kept for the highlights, and what the leaderboard says about you.
import assert from 'node:assert/strict';
import { Moments, Spotter, choose, speed, BEFORE, AFTER, EACH, MOST } from '../src/moments.js';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race } from '../src/sim.js';
import { standings, story, overall, finish, load, CUPS } from '../src/tournament.js';

const T = buildTrack(MAPS.find((m) => m.id === 'breakfast').data), dt = 1 / 60;
{ // what the spotter notices, one thing at a time
  const watch = () => { const race = new Race(T, { autopilot: true, field: 9 }), saw = [], S = new Spotter(race, (m) => saw.push(m)); race.count = 0; race.time = 20; race.cars.forEach((c, k) => { c.x = k * 2; c.z = 0; c.hit = 0; c.by = -1; }); race.order = [...race.cars.slice(1), race.cars[0]]; const go = (events = [], secs = 0) => { S.update(dt, events); for (const c of race.cars) c.hit = 0; for (let t = 0; t < secs; t += dt) S.update(dt, []); }; go(); return { race, saw, go }; };
  let { race, saw, go } = watch(); const n = (id) => race.cars[id].name;
  go([{ type: 'spin', car: 3, by: 0 }], 0.5); assert.equal(saw.at(-1).text, `Got ${n(3)}`); assert(saw.at(-1).ago > 0.2, 'it happened a moment ago'); go([{ type: 'blasted', car: 2, by: 0 }, { type: 'blasted', car: 4, by: 0 }, { type: 'blasted', car: 5, by: 0 }], 0.5); assert.equal(saw.at(-1).text, 'Got 3 of them'); const three = saw.at(-1).score, one = saw.at(-2).score; assert(three > one);
  go([{ type: 'bang', car: 0, by: 6 }], 2); assert.equal(saw.at(-1).text, `${n(6)} got you`); go([{ type: 'bang', car: 6, by: 0 }], 0.5); assert.equal(saw.at(-1).text, `Revenge on ${n(6)}`); assert(saw.at(-1).score > one);
  let had = saw.length; go([{ type: 'bang', car: 5, by: 0 }, { type: 'pop-shield', car: 5 }], 0.5); go([{ type: 'spin', car: 4, by: 3 }, { type: 'pickup', car: 0 }], 0.5); assert.equal(saw.length, had, 'a blocked rocket, and other people\'s business, are not highlights');
  go([{ type: 'flip', car: 7, by: 0 }], 2); assert.equal(saw.at(-1).text, `Flipped ${n(7)}`); go([{ type: 'breach', car: 0, by: 2, kind: 'fence' }], 2); assert.equal(saw.at(-1).more, 'through the fence'); go([{ type: 'spin', car: 0, by: 0 }], 2); assert.equal(saw.at(-1).text, 'Your own oil');
  race.cars[0].hit = 24; race.cars[0].by = 2; go([], 4); assert.equal(saw.at(-1).text, 'Big crash'); assert.equal(saw.at(-1).more, `with ${n(2)}`); for (const k of [0, 1, 2, 3]) race.cars[k].hit = 12; go([], 2); assert.equal(saw.at(-1).text, 'Pile-up'); had = saw.length;
  race.order = [...race.cars]; go([], 0.3); race.order = [race.cars[1], race.cars[0], ...race.cars.slice(2)]; go([], 1); assert.equal(saw.length, had, 'a lead that does not last is nothing'); race.order = [...race.cars]; go([], 1); assert.equal(saw.at(-1).text, 'Into the lead'); assert.equal(saw.at(-1).more, `past ${n(1)}`); race.cars[0].finished = 60; had = saw.length; go([{ type: 'spin', car: 3, by: 0 }], 1); assert.equal(saw.length, had, 'nothing after you have finished');
}
{ // whole races on three tracks: something to show, and every caption makes sense
  let total = 0; for (const id of ['breakfast', 'island', 'pool']) { const race = new Race(buildTrack(MAPS.find((m) => m.id === id).data), { autopilot: true }), M = new Moments(); let t = 0; const S = new Spotter(race, (m) => { total++; assert(m.score > 0 && m.score < 20 && m.ago >= 0 && m.ago < 1); assert(!/undefined|NaN/.test(m.text + m.more) && m.text.length > 4 && m.text.length < 36, m.text); M.offer({ ...m, t: t - m.ago }); });
    while (!race.over && t < 400) { race.update(dt / 2, {}); race.update(dt / 2, {}); t += dt; S.update(dt, race.play.events.splice(0)); for (const c of race.cars) { c.hit = 0; c.by = -1; c.landed = 0; c.respawned = 0; c.newLap = false; } } assert(M.kept.length <= EACH); }
  assert(total >= 3, `only ${total} moments in three races`);
}
{ // the best few of a race, never two of the same thing at once
  const M = new Moments(2), m = (t, kind, score) => ({ t, kind, score }), a = m(10, 'crash', 5), b = m(10.8, 'got', 9), c = m(30, 'lead', 6), d = m(50, 'got', 9.5), e = m(70, 'ouch', 2);
  assert.deepEqual(M.offer(a), []); assert.deepEqual(M.offer(b), [a], 'the better of two that overlap stays'); assert.deepEqual(M.offer(m(11, 'crash', 3)).length, 1); assert.deepEqual(M.offer(c), []);
  assert.deepEqual(M.offer(d), [b], 'two of a kind: the lesser one counts for less'); assert.deepEqual(M.offer(e), [e]); assert.deepEqual(M.kept, [c, d]);
  const R = new Moments(); for (let k = 0; k < 200; k++) R.offer(m(k * 1.7, ['got', 'crash', 'lead', 'ouch'][k % 4], (k * 7.3) % 11)); assert.equal(R.kept.length, EACH); for (const x of R.kept) for (const y of R.kept) assert(x === y || Math.abs(x.t - y.t) >= BEFORE + AFTER);
}
{ // the film: something from every race, in order, ending on the line
  const m = (t, score, kind = 'got') => ({ t, score, kind }), races = [[m(5, 9), m(50, 8)], [m(8, 1)], [], [m(20, 9), m(90, 6, 'finish')]], F = choose(races);
  assert.deepEqual(F.map((q) => q.race), [0, 0, 1, 3, 3]); assert.equal(F.at(-1).clip.kind, 'finish'); const many = choose(Array.from({ length: 4 }, (_, r) => [m(r, 5 + r), m(r + 40, 4)])); assert.equal(many.length, MOST); assert.equal(new Set(many.map((q) => q.race)).size, 4);
  const few = choose([[m(1, 9)], [m(1, 9)], [m(1, 9)], [m(1, 2), m(9, 7, 'finish')]], 3); assert.equal(few.length, 3); assert.equal(few.at(-1).clip.kind, 'finish'); assert.deepEqual(choose([[], [], [], []]), []);
}
{ // slow motion just at the moment, with no jumps in speed
  assert.equal(speed(-2), 1); assert.equal(speed(1), 1); assert(speed(0.1) < 0.5); for (let t = -2; t < 2; t += 0.01) { const v = speed(t); assert(v > 0.3 && v <= 1.0001); assert(Math.abs(v - speed(t + 0.01)) < 0.06, `jumps at ${t.toFixed(2)}`); }
}
{ // the leaderboard, and the sentence about you. 0 is you
  const name = (id) => ['You', 'Tina', 'Bub', 'Cit', 'Gra', 'Min', 'Ski', 'Mar', 'Sid'][id], first = [0, 1, 2, 3, 4, 5, 6, 7, 8], last = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let T = standings([first]); assert.equal(story(T, name), '2 points clear of Tina.'); assert.deepEqual(T.find((p) => p.id === 0).at, [0]);
  T = standings([first, last]); assert.deepEqual(T.find((p) => p.id === 0).at, [0, 8]); assert.equal(T.find((p) => p.id === 0).was, 0); const k = T.findIndex((p) => p.id === 0); assert.equal(k, 3); assert.match(story(T, name), /^8 points behind Tina, and \d+ points? off the top three\.$/); assert.equal(overall([first, last]), ' You are 4th overall.'); assert.equal(overall([]), ''); assert.equal(overall(undefined), '');
  T = standings([first, [1, 0, 2, 3, 4, 5, 6, 7, 8]]); assert.equal(story(T, name), 'Level on points with Tina.'); assert.equal(story(T, name, false), 'level on points with Tina.'); assert.match(story(standings([[1, 0, 2, 3, 4, 5, 6, 7, 8]]), name), /^2 points behind Tina\.$/); assert.match(story(standings([[1, 2, 3, 0, 4, 5, 6, 7, 8]]), name), /1 point off the top three/);
  // the table shown at the end is the one the cup was decided on
  const S = load({ getItem: () => null }), run = []; let r; for (let n = 0; n < CUPS[0].races.length; n++) { const o = n % 2 ? last : first; run.push(o); r = finish(S, 'paper', o); } assert(r.over); assert.deepEqual(r.table, standings(run)); assert.equal(r.place, r.table.findIndex((p) => p.id === 0) + 1);
}
console.log('OK');
