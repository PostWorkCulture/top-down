// Big Air: 6 medium & huge jumps in a row, all 10 bikes clear them cleanly, tricks lift judge scores out of 10,
// bails cost execution marks, and best scores persist and clear properly.
import assert from 'node:assert/strict';
import { COURSE, groundAt, profileY, surfaceAt } from '../src/bigair/course.js';
import { BigAir } from '../src/bigair/run.js';
import { JUDGES, judgeRun, loadBigAir, saveBigAir, describeJump } from '../src/bigair/score.js';
import { stuntTitle } from '../src/explore/words.js';
import { STYLES } from '../src/cars/models.js';
import '../src/synth.js';
import { PLACES } from '../src/synth-moto.js';
import { SKIES } from '../src/sky.js';
import { raceSong } from '../src/playlist.js';
import { mapTheme } from '../src/ui/theme.js';
import { clearAll, anything } from '../src/progress.js';

const shelf = () => {
  const m = new Map();
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } };
};

// 1. Course shape & integration hooks
assert.equal(COURSE.jumps.length, 6, 'Big Air has 6 jumps in a row');
assert.equal(COURSE.jumps.filter((j) => j.huge).length, 3, '3 huge jumps');
assert.equal(COURSE.jumps.filter((j) => !j.huge).length, 3, '3 medium jumps');
assert.equal(COURSE.pads.length, 3, 'boost strips before the 3 huge jumps');
assert(COURSE.finishY > 10, 'course stays well above y = 0');
for (let s = 0; s <= COURSE.endS; s += 2) {
  const y = profileY(s);
  assert(Number.isFinite(y), `profileY(${s}) must be finite`);
  assert(Number.isFinite(groundAt(0, -s)) && Number.isFinite(groundAt(30, -s)), `groundAt finite at s=${s}`);
}
assert.equal(surfaceAt(0, -50), 'loam');
assert.equal(surfaceAt(40, -50), 'lawn');
assert(PLACES.bigair, 'bigair has ambient sound');
assert(SKIES.bigair, 'bigair has sky');
assert(raceSong('mix', 'bigair'), 'bigair has music');
assert(mapTheme({ id: 'bigair' }).line.length > 5, 'bigair has menu theme');

// 2. Every one of the 10 bikes clears all 6 jumps cleanly at full throttle
const dt = 1 / 120;
const go = { steer: 0, throttle: 1, brake: false, use: false, trick: 0, turn: 0, keep: 0 };
for (let bike = 0; bike < STYLES.length; bike++) {
  const S = shelf(), ba = new BigAir(null, { store: S });
  ba.pick = bike; ba.reset(); ba.count = 0;
  for (let k = 0; k < 120 * 55 && !ba.over; k++) ba.update(dt, go);
  assert(ba.over && ba.verdict, `${STYLES[bike].name} should finish the run`);
  assert.equal(ba.verdict.cards.length, 3, '3 judges score the run');
  assert(ba.verdict.jumps.every((j) => j.cleared && !j.fell), `${STYLES[bike].name} should clear all 6 jumps without bailing`);
  assert(ba.verdict.jumps.every((j) => j.perfect), `${STYLES[bike].name} should land smoothly on all 6 landing slopes`);
  assert(ba.verdict.total >= 3.5 && ba.verdict.total <= 5.5, `${STYLES[bike].name} no-trick score should leave room for tricks: ${ba.verdict.total}`);
}

// 3. Tricks & flips boost the judges' scores well above a trick-free run
{
  const S = shelf(), ba = new BigAir(null, { store: S });
  ba.autopilot = true; ba.reset(); ba.count = 0;
  for (let k = 0; k < 120 * 55 && !ba.over; k++) ba.update(dt, {});
  assert(ba.over && ba.verdict);
  assert(ba.verdict.total >= 7.5 && ba.verdict.total <= 10, `tricked run should score high: ${ba.verdict.total}`);
  for (const card of ba.verdict.cards) {
    assert(card.score >= 0 && card.score <= 10 && card.note.length > 4, `judge ${card.role} invalid`);
  }
  // Autopilot should not overwrite saved human records
  assert.equal(loadBigAir(S), null);
}

// 4. Judges reward combos/variety/flips and penalize bails clearly
{
  const great = judgeRun(COURSE.jumps.map((J, i) => ({
    index: i, name: J.name, size: J.size, huge: J.huge, cleared: true, dist: J.huge ? 195 : 115,
    air: J.huge ? 3.5 : 2.3, height: J.huge ? 36 : 14, perfect: true, fell: false,
    flips: J.huge ? 2 : 1, back: i % 2 === 0,
    tricks: [['Whip'], ['360'], ['Superman'], ['Heel clicker'], ['Tailwhip'], ['Bike flip']][i],
    trickIds: [['whip'], ['spin'], ['superman'], ['clicker'], ['tailwhip'], ['bikeflip']][i],
    held: 0.4,
  })));
  const rough = judgeRun(COURSE.jumps.map((J, i) => ({
    index: i, name: J.name, size: J.size, huge: J.huge, cleared: i % 2 === 0, dist: 60,
    air: 1.5, height: 10, perfect: false, fell: i % 2 === 1,
    flips: 0, back: false, tricks: [], trickIds: [], held: 0,
  })));
  assert(great.total >= 9.3 && great.total <= 10, `elite combo run should approach 10: ${great.total}`);
  assert(rough.total < 4.5, `run with 3 bails should score low: ${rough.total}`);
  assert(great.cards[2].score > rough.cards[2].score + 4, 'Execution judge should strongly prefer clean runs');
}

// 5. Persistence & Clear all progress
{
  const S = shelf();
  assert.equal(loadBigAir(S), null);
  const v1 = { total: 7.4, cards: JUDGES.map((j) => ({ ...j, score: 7.4 })) };
  const r1 = saveBigAir(v1, 2, S);
  assert.equal(r1.beat, true); assert.equal(r1.best, 7.4);
  const v2 = { total: 6.2, cards: JUDGES.map((j) => ({ ...j, score: 6.2 })) };
  const r2 = saveBigAir(v2, 3, S);
  assert.equal(r2.beat, false); assert.equal(r2.best, 7.4); assert.equal(loadBigAir(S).runs, 2);
  const v3 = { total: 8.9, cards: JUDGES.map((j) => ({ ...j, score: 8.9 })) };
  const r3 = saveBigAir(v3, 5, S);
  assert.equal(r3.beat, true); assert.equal(r3.best, 8.9); assert.equal(loadBigAir(S).style, 5);
  assert.equal(anything(S), true);
  clearAll(S);
  assert.equal(loadBigAir(S), null, 'clearAll removes Big Air score');
}

// 6. Combo pop-ups always list ALL landed flips, spins, and tricks
assert.equal(stuntTitle({ loops: 2, front: 0, backs: 2, did: 1 << 2 }), 'Double Backflip + No hands!');
assert.equal(stuntTitle({ loops: 1, front: 1, backs: 0, spinsL: 1, did: (1 << 3) | (1 << 2) | (1 << 4) }), 'Front Flip + 360 + No hands + Whip!');
assert.equal(stuntTitle({ did: 1 << 1 }), 'Superman!');
assert.equal(describeJump({ flips: 2, back: true, backs: 2, spinsL: 2, did: (1 << 3) | (1 << 2), cleared: true }), 'Double Backflip + 720 + No hands');

console.log('bigair ok');
