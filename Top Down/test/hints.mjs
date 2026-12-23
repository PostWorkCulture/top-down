// The faint arrows across open ground: every stretch has a trail, it keeps clear of things, and only the gentler races show it.
import assert from 'node:assert/strict';
import { MAPS } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { press } from '../src/wild.js';
import { CUPS, event } from '../src/tournament.js';
import { layout } from '../src/layouts.js';
import { trail, hinted } from '../src/hints.js';

function check(name, T) {
  const list = trail(T);
  for (const Y of T.ways) {
    const mine = list.filter((q) => (q.i - Y.from + T.n) % T.n < Y.len), long = Y.len * T.step;
    assert(mine.length >= long / 14, `${name}: only ${mine.length} arrows on ${long.toFixed(0)} of open ground at u${T.u[Y.from].toFixed(1)}`);
    for (const q of mine) {
      assert(Number.isFinite(T.lay(q.x, q.z)), `${name}: an arrow hangs over nothing at u${T.u[q.i].toFixed(1)}`);
      assert(!(T.hold[q.i] || []).some((S) => press(S, q.x, q.z, 1.5)), `${name}: an arrow points into something at u${T.u[q.i].toFixed(1)}`);
      assert(q.fx * T.tx[q.i] + q.fz * T.tz[q.i] > 0.2, `${name}: an arrow points the wrong way at u${T.u[q.i].toFixed(1)}`);
    }
  }
  return list.length;
}

let total = 0; const maps = MAPS.filter((m) => m.data), built = new Map(maps.map((m) => [m.id, buildTrack(m.data)]));
for (const m of maps) total += check(m.id, built.get(m.id));
assert(hinted(null), 'single races should show the way');
for (const cup of CUPS) cup.races.forEach((_, n) => {
  const E = event(cup.id, n), easy = ['Easy', 'Medium'].includes(cup.grade); assert.equal(hinted(E), easy, `${cup.name} should ${easy ? '' : 'not '}show the way`);
  if (easy) check(`${cup.name}, ${E.map}`, layout(built.get(E.map), E.spec));
});
console.log(`${total} arrows on ${maps.length} maps, shown in single races and the Easy and Medium cups. Hints OK`);
