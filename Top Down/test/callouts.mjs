// Checks what gets called out, the gap timing, and that a whole race is not a shouting match.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, DRIVERS, place } from '../src/sim.js';
import { Caller, BIG } from '../src/callouts.js';
import lines from '../src/announcer/lines.js';
import { SOUNDS } from '../src/synth.js';

const T = buildTrack(MAPS[0].data), dt = 1 / 60, idle = { steer: 0, throttle: 0, brake: false, use: false, turbo: false }, near = () => true;
const listen = (race) => { const got = { big: [], feed: [], word: [], tune: [], voice: [] }, c = new Caller(race, Object.fromEntries(Object.keys(got).map((k) => [k, (v) => got[k].push(v)]))); return { got, c }; };
const setup = () => { const race = new Race(T, { autopilot: true }); race.count = 0; race.time = 10; race.cars.forEach((q, k) => { place(T, q, 900 - k * 30, 0); q.lap = 0; }); race.rank(); const L = listen(race); L.c.update(dt, [], near); return { race, p: race.player, ...L }; };
const quiet = (race) => race.cars.forEach((c) => { c.hit = 0; c.by = -1; });
const run = (S, secs, events = []) => { S.c.update(dt, events, near); quiet(S.race); for (let t = 0; t < secs; t += dt) S.c.update(dt, [], near); };

{ // your pickup hits someone, and theirs hits you
  const S = setup(); run(S, 1, [{ type: 'spin', car: 3, by: 0 }]); assert.equal(S.got.big[0].text, 'Got Bubbles!'); assert.equal(S.got.big[0].more, 'with your oil'); assert(S.got.voice.includes('got Bubbles')); assert.deepEqual(S.got.feed[0], { by: 0, how: 'oil', car: 3 }); assert.equal(S.got.word[0].text, 'Slip!');
  run(S, 3, [{ type: 'bang', car: 0, by: 5 }]); assert.equal(S.got.big[1].text, 'Marmalade got you'); assert.equal(S.got.big[1].more, 'with a rocket');
  run(S, 3, [{ type: 'bang', car: 5, by: 0 }]); assert.equal(S.got.big[2].text, 'Revenge on Marmalade!');
  run(S, 3, [{ type: 'bang', car: 5, by: 0 }]); assert.equal(S.got.big[3].text, 'Got Marmalade!', 'revenge is only had once');
}
{ // one blast, several cars: one callout. Other people's business only makes the feed.
  const S = setup(); run(S, 2, [1, 2, 3].map((car) => ({ type: 'blasted', car, by: 0 }))); assert.deepEqual(S.got.big.map((b) => b.text), ['Got 3 of them!']); assert.equal(S.got.feed.length, 3);
  const Q = setup(); run(Q, 2, [{ type: 'spin', car: 4, by: 6 }]); assert.equal(Q.got.big.length, 0); assert.equal(Q.got.feed.length, 1);
}
{ // a shield turns a rocket away, so nobody was got
  const S = setup(); run(S, 2, [{ type: 'bang', car: 2, by: 0 }, { type: 'pop-shield', car: 2 }]); assert(!S.got.big.some((b) => /^Got/.test(b.text)), 'the rocket was blocked'); assert(S.got.big.some((b) => b.text === 'Sidewind blocked it'));
  const Q = setup(); run(Q, 2, [{ type: 'bang', car: 0, by: 2 }, { type: 'pop-shield', car: 0 }]); assert.deepEqual(Q.got.big.map((b) => b.text), ['Blocked!']);
}
{ // crashes: knocks are ignored, big ones name the other car, three together are a pile-up
  const S = setup(), p = S.p; p.hit = 6; run(S, 1); assert.equal(S.got.word.length + S.got.big.length, 0); p.hit = BIG + 2; p.by = 4; run(S, 1); assert.equal(S.got.big[0].text, 'Big crash!'); assert.equal(S.got.big[0].more, 'with Citrus'); assert.equal(S.got.word.length, 1);
  const Q = setup(); for (const k of [0, 1, 2]) { place(T, Q.race.cars[k], 900 + k * 3, 0); Q.race.cars[k].hit = 14; } run(Q, 2); assert.equal(Q.got.big[0].text, 'Pile-up!'); assert.equal(Q.got.big[0].more, '3 cars');
  const O = setup(); O.p.hit = 22; run(O, 1, [{ type: 'train', car: 0 }]); assert.equal(O.got.big.length, 0, 'the train has its own words');
}
{ // rolling over and going through barriers: said once, by name when you are in it, and not again as a big crash
  const S = setup(); S.p.hit = BIG + 5; S.p.by = 4; run(S, 5, [{ type: 'flip', car: 4, by: 0 }]); assert.deepEqual(S.got.big.map((b) => b.text), ['Flipped Citrus!']); assert.deepEqual(S.got.voice, ['flip Citrus']);
  const Q = setup(); run(Q, 5, [{ type: 'flip', car: 0, by: 3 }]); assert.deepEqual(Q.got.voice, ['flipped by Bubbles']);
  for (const kind of ['fence', 'tyres', 'wall']) for (const by of [2, -1]) { const B = setup(); run(B, 5, [{ type: 'breach', car: 0, by, kind }]); assert.deepEqual(B.got.voice, [`through ${kind}`]); }
  const K = setup(); run(K, 5, [{ type: 'breach', car: 5, by: 0, kind: 'fence' }]); assert.deepEqual(K.got.voice, ['off Marmalade']);
  const M = setup(); run(M, 3, [{ type: 'boom', car: 0, by: -1 }, { type: 'boom', car: 3, by: -1 }]); assert.deepEqual(M.got.voice, ['pieces'], 'only your own car');
  const O = setup(); run(O, 3, [{ type: 'flip', car: 4, by: 6 }]); run(O, 3, [{ type: 'flip', car: 5, by: 6 }]); assert.equal(O.got.voice.length, 1, 'other people rolling is news now and then'); assert(/^roll-/.test(O.got.voice[0]));
}
{ // the gap is the time since the leader was where you are
  const race = new Race(T, { autopilot: true, play: false }), { c } = listen(race), [a, b] = race.cars, ease = 6.5; race.count = 0; race.time = 0; const pos = (t) => 400 + t * 30;
  for (let t = 0; t < 40; t += dt) { race.time = t; for (const [q, late] of [[b, 0], [a, ease]]) { place(T, q, Math.floor(pos(Math.max(0, t - late))), 0); q.lap = 0; } race.rank(); c.gaps.update(race); }
  const g = c.gaps.between(race, b, a); assert(Math.abs(g - ease) < 0.12, `gap should be ${ease}, got ${g}`); assert.equal(c.gaps.between(race, a, b), null, 'nobody is behind where they have not been');
}
{ // taking and losing the lead, but not flickering between the two
  const S = setup(), [p, q] = S.race.cars, go = (i, secs) => { place(T, p, i, 0); p.lap = 0; S.race.rank(); run(S, secs); }; go(700, 1); assert.equal(S.got.big.filter((b) => b.kind === 'lead').length, 1); assert.equal(S.got.big.at(-1).text, 'Lost the lead'); assert.equal(S.got.big.at(-1).more, `to ${q.name}`);
  for (let k = 0; k < 10; k++) go(k % 2 ? 700 : 950, 0.1); go(700, 1); assert.equal(S.got.big.filter((b) => b.kind === 'lead').length, 1, 'too quick to count'); go(950, 1); assert.equal(S.got.big.at(-1).text, 'Into the lead!');
}
{ // everything it can say or play exists
  const S = setup(), say = new Set(['final', 'best', 'close', 'win', 'second', 'third', 'finish', 'revenge', 'double', 'triple', 'blocked', 'edge', 'pileup', 'lead', 'lost', 'crash-1', 'crash-2', 'crash-3', 'gap-0', 'gap-1', 'gap-2', 'gap-3', 'gap-4', 'gap-5', 'gap-10', 'clear-0', 'clear-1', 'clear-2', 'clear-3', 'clear-5', 'through fence', 'through tyres', 'through wall', 'pieces', 'roll-1', 'roll-2', 'off']);
  for (const d of DRIVERS.slice(1)) for (const k of ['got', 'by', 'crash', 'lead', 'flip', 'flipped by', 'off']) say.add(`${k} ${d.name}`); for (const l of say) assert(lines[l], `the announcer has no line for "${l}". Run tools/announcer.ps1`); for (const t of ['count', 'go', 'lead', 'lost', 'got', 'ouch', 'crashed', 'final', 'lap', 'best', 'up', 'down', 'closer', 'further', 'win', 'finish', 'heave', 'slam', 'fence', 'tyres', 'vault', 'scrap']) assert(SOUNDS[t], `no tune ${t}`);
  assert(S);
}
const rate = (track) => { const race = new Race(track, { autopilot: true }), { got, c } = listen(race), close = (q) => Math.hypot(q.x - race.player.x, q.z - race.player.z) < 45; let n = 0; while (!race.over && n++ < 60 * 400) { race.update(dt / 2, idle); race.update(dt / 2, idle); c.update(dt, race.play.events.splice(0), close); quiet(race); } return got.big.length / (race.time / 60); }; // big callouts a minute in one race
for (const m of MAPS.filter((q) => q.data)) { // whole races: something to say, never two at once, and everything said exists
  const track = m === MAPS[0] ? T : buildTrack(m.data), race = new Race(track, { autopilot: true }), { got, c } = listen(race), at = []; let n = 0; const add = got.big.push.bind(got.big); got.big.push = (b) => { at.push(c.t); return add(b); };
  const close = (q) => Math.hypot(q.x - race.player.x, q.z - race.player.z) < 45; while (!race.over && n++ < 60 * 400) { race.update(dt / 2, idle); race.update(dt / 2, idle); c.update(dt, race.play.events.splice(0), close); quiet(race); }
  assert(race.over, 'the race should finish'); assert(lines[c.finish()]); for (const v of got.voice.filter(Boolean)) assert(lines[v], `no line "${v}"`); for (const t of got.tune) assert(SOUNDS[t], `no tune ${t}`);
  for (let k = 1; k < at.length; k++) assert(at[k] - at[k - 1] > 1.4, 'two callouts at once'); const per = got.big.length / (race.time / 60); assert(got.big.length > 2, 'something to say'); if (per >= 14) { const all = Array.from({ length: 10 }, () => rate(track)), mean = all.reduce((a, b) => a + b, 0) / all.length; assert(mean < 12 && Math.max(...all) < 18, `${m.id}: ${all.map((q) => q.toFixed(1)).join(' ')} callouts a minute`); } // one wild race is luck, ten more are not. The wild one is left out, or it would tip the average
  assert(got.big.some((b) => b.kind === 'gap'), 'the gap should be called'); console.log(`${m.name}: ${race.time.toFixed(0)}s, ${got.big.length} big, ${got.feed.length} feed, ${got.word.length} words, ${got.voice.filter(Boolean).length} spoken\n  ${got.big.map((b) => `${b.text}${b.more ? ` (${b.more})` : ''}`).join(' | ')}`);
}
console.log('OK');
