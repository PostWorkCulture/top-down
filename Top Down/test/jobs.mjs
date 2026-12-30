// Challenges on the island: every hexagon lies on clear, dry, level ground and out of the way of the jumps, a robot gets every pizza there in
// time, jumps and tricks are counted as the card says, the cash is paid and kept, and failing costs a quarter of it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { World } from '../src/explore/world.js';
import { Roam } from '../src/explore/ride.js';
import { Jobs, JOBS, KINDS, HEX, brief, money } from '../src/explore/jobs.js';
import { TRICKS } from '../src/tricks.js';

const DT = 1 / 60, hyp = Math.hypot, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), still = { steer: 0, throttle: 0, response: 14 };
const shelf = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const w = new World(), store = shelf(), R = new Roam({ n: 1 }, w, null, { store: null }), jobs = (R.jobs = new Jobs(R, { store })), c = R.player;
const news = () => R.news.splice(0).filter((e) => e.type === 'job'), pad = (id) => jobs.pads.find((P) => P.J.id === id);
// Ride into a hexagon and take what it offers
const take = (id, h = 0) => { const P = pad(id); if (jobs.job) jobs.quit(); jobs.pass(); R.put(P.x + 40, P.z, h, 0); R.update(DT, still); R.put(P.x, P.z, h, 0); R.update(DT, still); assert.equal(jobs.offer?.P, P, `${id}: riding into its hexagon offers nothing`); assert(jobs.start(), `${id}: would not start`); news(); return P; };
const land = (more = {}) => jobs.landed(c, { dist: 20, time: 1, high: 3, over: 0, count: 1, off: 0, perfect: false, fell: false, tricked: null, ...more });
const bit = (id) => 1 << TRICKS.findIndex((t) => t && t.id === id);

// Where they lie
assert.equal(jobs.pads.length, JOBS.length, `only ${jobs.pads.length} of ${JOBS.length} hexagons found a place`);
for (const k of Object.keys(KINDS)) assert(jobs.pads.filter((P) => P.J.kind === k).length >= 4, `fewer than four of the kind ${k}`);
assert.equal(new Set(JOBS.map((J) => J.id)).size, JOBS.length, 'two challenges with one id'); assert.equal(new Set(JOBS.map((J) => J.name)).size, JOBS.length, 'two challenges with one name');
const spots = jobs.pads.flatMap((P) => [{ n: P.J.id, r: 4, ...P }, ...(P.to ? [{ n: `${P.J.id}, where it goes`, r: 6, ...P.to }] : [])]);
for (const S of spots) {
  assert(S.y >= 1, `${S.n}: in the water`); assert(w.clear(S.x, S.z, S.r, 3), `${S.n}: on a road, a building, a run-up or a landing`); assert(!w.ahead(S.x, S.z, S.r, 200), `${S.n}: where a big jump comes down`);
  for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) assert(Math.abs(w.ground(S.x + a, S.z + b) - S.y) <= 0.4, `${S.n}: on a slope`);
  for (const O of spots) if (O !== S) assert(hyp(O.x - S.x, O.z - S.z) >= HEX.apart, `${S.n} is ${hyp(O.x - S.x, O.z - S.z).toFixed(0)} m from ${O.n}`);
  for (const G of w.garages || []) assert(hyp(G.px - S.x, G.pz - S.z) >= HEX.yard, `${S.n}: in the yard of ${G.name}`);
}
for (const P of jobs.pads) {
  assert(hyp(P.x - P.J.at[0], P.z - P.J.at[1]) < 60, `${P.J.id}: ${hyp(P.x - P.J.at[0], P.z - P.J.at[1]).toFixed(0)} m from where it was meant to be`);
  const q = brief(P); for (const t of [q.kind, q.title, q.line, q.meta]) assert(t && !/undefined|NaN/.test(t), `${P.J.id}: the card says "${t}"`);
  if (P.J.kind !== 'pizza') continue; assert(P.to, `${P.J.id}: nobody to deliver to`); assert(P.far > 120, `${P.J.id}: only ${P.far.toFixed(0)} m to ride`);
  const man = P.to.man; assert(P.J.who && man, `${P.J.id}: nobody waiting where it goes`); assert(hyp(man.x - P.to.x, man.z - P.to.z) < HEX.there && hyp(man.x - P.to.x, man.z - P.to.z) > HEX.mark, `${P.J.id}: the customer is not at the edge of the hexagon`); assert(man.y >= 1 && Math.abs(man.y - P.to.y) < 0.8 && w.clear(man.x, man.z, 1, 3), `${P.J.id}: the customer stands in the water, on a slope, in a road or in a wall`);
  const [k, x, z] = P.J.to, near = k ? Math.min(...w.blocks.filter((b) => b.k === k).map((b) => hyp(b.x - P.to.x, b.z - P.to.z))) : hyp(x - P.to.x, z - P.to.z); assert(near < 130, `${P.J.id}: the customer is ${near.toFixed(0)} m from ${P.J.where}`);
}

// The card: comes up in the hexagon, stays while you are in it, goes when you ride off, and nothing is offered in the middle of a challenge
{
  const P = pad('five'); R.put(P.x + 40, P.z, 0, 0); R.update(DT, still); news(); assert(!jobs.offer, 'offered from 40 m away'); R.put(P.x + 1, P.z, 0, 0); R.update(DT, still);
  let n = news(); assert(n.length === 1 && n[0].what === 'offer' && n[0].P === P, 'no offer on riding in'); for (let k = 0; k < 60 * (HEX.offer + 4); k++) { if (hyp(c.x - P.x, c.z - P.z) > 2) R.put(P.x + 1, P.z, 0, 0); R.update(DT, still); } assert.equal(jobs.offer?.P, P, 'the card went while still in the hexagon'); assert.equal(news().length, 0, 'offered again and again while standing in it');
  R.put(P.x + 30, P.z, 0, 0); for (let k = 0; k < 60 * (HEX.offer - 1); k++) R.update(DT, still); assert(jobs.offer, 'the card went too soon'); for (let k = 0; k < 150; k++) R.update(DT, still); assert(!jobs.offer, 'the card never goes'); n = news(); assert(n.length === 1 && n[0].what === 'gone', 'not told that the card went');
  take('five'); const O = pad('flips'); R.put(O.x, O.z, 0, 0); R.update(DT, still); assert(!jobs.offer, 'another challenge offered in the middle of one'); assert(jobs.job, 'the map ended a jump challenge'); jobs.quit(); assert(news().some((e) => e.what === 'lost' && e.why === 'quit'), 'giving up says nothing');
}

// Pizzas: a robot that only points at the customer and holds the throttle gets every one there in time
for (const P of jobs.pads.filter((p) => p.to)) {
  const T = P.to; R.pick = 5; R.dress(); take(P.J.id, Math.atan2(T.z - P.z, T.x - P.x)); let t = 0, out = null;
  while (t < P.J.time + 5 && !out) { R.update(DT, { steer: Math.max(-1, Math.min(1, wrap(Math.atan2(T.z - c.z, T.x - c.x) - c.h) * 2)), throttle: 1, response: 14 }); t += DT; out = news().find((e) => e.what === 'won' || e.what === 'lost') || null; }
  assert(out && out.what === 'won', `${P.J.id}: the robot ${out ? `lost it (${out.why})` : 'never got there'} after ${t.toFixed(0)} s of ${P.J.time}, ${hyp(c.x - T.x, c.z - T.z).toFixed(0)} m short`); assert(out.took < P.J.time * 0.8, `${P.J.id}: ${out.took} s of ${P.J.time} leaves a person no room`);
}
// Sprints: a robot riding gate-to-gate finishes every sprint run in time
for (const P of jobs.pads.filter((p) => p.gates)) {
  R.pick = 5; R.dress(); take(P.J.id, Math.atan2(P.gates[0].z - P.z, P.gates[0].x - P.x)); let t = 0, out = null;
  while (t < P.J.time + 5 && !out) { const G = P.gates[jobs.job?.n || 0] || P.gates.at(-1); R.update(DT, { steer: Math.max(-1, Math.min(1, wrap(Math.atan2(G.z - c.z, G.x - c.x) - c.h) * 2)), throttle: 1, response: 14 }); t += DT; out = news().find((e) => e.what === 'won' || e.what === 'lost') || null; }
  assert(out && out.what === 'won', `${P.J.id}: sprint robot ${out ? `lost it (${out.why})` : 'never finished'} after ${t.toFixed(0)} s of ${P.J.time}`);
}
// No lifts, and no dawdling
{ const P = take('barn'); R.put(P.to.x + 12, P.to.z, 0, 0); R.update(DT, still); const n = news(); assert(n.some((e) => e.what === 'lost' && e.why === 'lift') && !jobs.job, 'a pizza can be carried there by the map'); }
{ const P = take('barn'); let t = 0; while (jobs.job && t < P.J.time + 2) { R.update(DT, still); t += DT; } const n = news(); assert(n.some((e) => e.what === 'lost' && e.why === 'late'), 'the clock never runs out'); assert(Math.abs(t - P.J.time) < 0.5, `ran out after ${t.toFixed(1)} s of ${P.J.time}`); }

// Jumps: long enough, landed, and with a name each one once
{
  const before = jobs.cash; take('five'); land({ dist: 14.9 }); land({ dist: 40, fell: true }); assert.equal(jobs.job.n, 0, 'a short jump or a fall counted'); for (let k = 0; k < 4; k++) land({ dist: 15 }); assert.equal(jobs.job.n, 4);
  assert.deepEqual(news().map((e) => `${e.what} ${e.n}`), ['count 1', 'count 2', 'count 3', 'count 4']); land(); assert(!jobs.job, 'five jumps and still going'); const won = news().find((e) => e.what === 'won'); assert(won && won.first && won.pay === pad('five').J.pay && jobs.cash === before + won.pay, 'five jumps not paid');
  take('long'); land({ dist: 79 }); assert(jobs.job, 'a 79 m jump counted as 80'); land({ dist: 80 }); assert(!jobs.job, 'an 80 m jump not counted'); news();
  take('three'); land({ dist: 60 }); assert.equal(jobs.job.n, 0, 'a jump without a name counted as a big one'); jobs.made(w.jumps[0]); jobs.made(w.jumps[0]); assert.equal(jobs.job.n, 1, 'one big jump counted twice'); jobs.made(w.jumps[1]); jobs.made(w.jumps[2]); assert(!jobs.job, 'three big jumps and still going'); news();
}
// Tricks: the one asked for, flips each, two at once, and different ones
{
  take('flips'); land({ tricked: { loops: 1, did: 0, back: false } }); land({ tricked: { loops: 0, did: bit('superman'), back: false } }); land({ tricked: null }); assert.equal(jobs.job.n, 0, 'a front flip or a Superman counted as a backflip');
  land({ tricked: { loops: 2, did: 0, back: true } }); assert.equal(jobs.job.n, 2, 'a double backflip is two'); land({ tricked: { loops: 1, did: 0, back: true }, fell: true }); assert.equal(jobs.job.n, 2, 'a backflip that ended in a fall counted'); land({ tricked: { loops: 1, did: 0, back: true } }); assert(!jobs.job); news();
  take('super'); land({ tricked: { loops: 1, did: bit('whip'), back: true } }); assert.equal(jobs.job.n, 0); for (let k = 0; k < 3; k++) land({ tricked: { loops: 0, did: bit('superman') | bit('spin'), back: false } }); assert(!jobs.job, 'three Supermans and still going'); news();
  take('combo'); land({ tricked: { loops: 0, did: bit('whip'), back: false } }); land({ tricked: { loops: 3, did: 0, back: true } }); assert.equal(jobs.job.n, 0, 'one trick counted as two'); land({ tricked: { loops: 1, did: bit('whip'), back: true } }); land({ tricked: { loops: 0, did: bit('whip') | bit('nohands'), back: false } }); assert.equal(jobs.job.n, 2); land({ tricked: { loops: 0, did: bit('volt') | bit('clicker') | bit('spin'), back: false } }); assert(!jobs.job); news();
  take('set'); for (let k = 0; k < 3; k++) land({ tricked: { loops: 0, did: bit('whip'), back: false } }); assert.equal(jobs.job.n, 1, 'the same trick counted again'); land({ tricked: { loops: 1, did: bit('whip') | bit('superman'), back: true } }); assert.equal(jobs.job.n, 3); land({ tricked: { loops: 1, did: 0, back: false } }); assert.equal(jobs.job.n, 4, 'a front flip is not a backflip'); land({ tricked: { loops: 0, did: bit('lazyboy'), back: false } }); assert(!jobs.job); news();
}

// Cash: all of it the first time, a quarter after that, and it is still there the next day
{
  const J = pad('five').J, had = jobs.cash; assert.equal(jobs.pay(J), Math.max(5, Math.round((J.pay * HEX.again) / 5) * 5)); assert(jobs.pay(J) < J.pay && jobs.pay(J) >= 5 && jobs.pay(J) % 5 === 0); take('five'); for (let k = 0; k < 5; k++) land(); const won = news().find((e) => e.what === 'won');
  assert(won && !won.first && won.pay === jobs.pay(J) && jobs.cash === had + won.pay, 'the second time pays wrongly'); assert.equal(jobs.kept.done.five, 2); assert.equal(jobs.pay(pad('dunes').J), pad('dunes').J.pay, 'one not done yet pays less');
  // Failing, or giving up, costs a quarter of what it would have paid, and never more than there is
  for (const [id, how] of [['dunes', 'late'], ['five', 'quit'], ['barn', 'lift']]) { const P = pad(id), was = jobs.cash, risk = Math.round(jobs.pay(P.J) * 0.25); assert(was > risk && risk > 0); take(id); if (how === 'quit') jobs.quit(); else if (how === 'lift') { R.put(P.to.x + 12, P.to.z, 0, 0); R.update(DT, still); } else { jobs.job.left = 0.01; R.update(DT, still); } const n = news().find((e) => e.what === 'lost'); assert(n && n.why === how && n.paid === risk && jobs.cash === was - risk, `${id}, ${how}: lost ${n?.paid} and not ${risk}`); }
  { const was = jobs.cash; assert.equal(jobs.fine(was + 50), was, 'more was taken than there is'); assert.equal(jobs.cash, 0); assert.equal(jobs.fine(10), 0); jobs.earn(was); }
  const later = new Jobs(R, { store }); assert.equal(later.cash, jobs.cash, 'the cash was not kept'); assert.deepEqual(later.kept.done, jobs.kept.done); assert.deepEqual(later.pads.map((P) => [P.x, P.z]), jobs.pads.map((P) => [P.x, P.z]), 'the hexagons move about');
  assert.equal(new Jobs(R, { store: { getItem: () => '{"cash":"lots","done":7}', setItem() {} } }).cash, 0, 'rubbish in the store breaks it'); assert.equal(new Jobs(R, { store: null }).cash, 0); assert.equal(money(1234.4), '£1234');
}
// Starting the ride again drops whatever was running
{ const P = take('dunes'); R.put(P.x + 50, P.z, 0, 0); R.update(DT, still); assert(jobs.job, 'riding off ended it'); R.time = 0; R.update(DT, still); assert(!jobs.job && !jobs.offer, 'a challenge outlives the ride it was started on'); news(); }
// The island tells the challenges of every step, every landing and every big jump made
{ const ride = readFileSync(new URL('../src/explore/ride.js', import.meta.url), 'utf8'); for (const call of ['this.jobs?.update(secs, c)', 'this.jobs?.landed(c, base)', 'this.jobs?.made(J)']) assert(ride.includes(call), `ride.js no longer calls ${call}`); }

console.log(`jobs: ${jobs.pads.length} hexagons (${Object.keys(KINDS).map((k) => `${jobs.pads.filter((P) => P.J.kind === k).length} ${k}`).join(', ')}), every pizza delivered by a robot in time, ${money(JOBS.reduce((n, J) => n + J.pay, 0))} to earn the first time round`);
