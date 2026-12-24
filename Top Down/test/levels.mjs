// The track menu: every map belongs to one difficulty, has a picture and its own colours, and the easy ones come first, Island circuit at the head of them.
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { MAPS, LEVELS, RESTING, listed as onMenu, levelOf, byLevel } from '../src/maps/index.js';
import { MAPS as THEMES } from '../src/ui/theme.js';
import { ON, CUPS } from '../src/tournament.js';

const every = MAPS.filter((m) => m.data), playable = every.filter(onMenu), listed = LEVELS.flatMap((L) => L.maps);
assert.deepEqual(LEVELS.map((L) => L.name), ['Easy', 'Medium', 'Hard']);
assert.equal(new Set(listed).size, listed.length, 'a map is in two difficulties');
for (const m of playable) assert.ok(listed.includes(m.id), `${m.id} has no difficulty: add it to LEVELS in src/maps/index.js`);
for (const id of RESTING) assert.ok(every.some((m) => m.id === id) && !listed.includes(id), `${id} is resting, so it must be a map and not be in LEVELS`);
for (const id of listed) assert.ok(playable.some((m) => m.id === id), `${id} is listed but is not a map`);
for (const L of LEVELS) assert.ok(L.maps.length >= 1 && L.maps.length <= 5, `${L.name} has ${L.maps.length} maps: the menu fits five in a row`);
assert.equal(listed[0], 'island', 'Island circuit comes first');
const order = byLevel(playable); assert.deepEqual(order.map((m) => m.id), listed); assert.equal(levelOf(order[0]).id, 'easy'); assert.equal(levelOf(order.at(-1)).id, 'hard'); assert.equal(every.length, order.length + RESTING.length);
for (const m of playable) {
  const f = new URL(`../src/ui/tracks/${m.id}.webp`, import.meta.url); assert.ok(existsSync(f), `${m.id} has no picture for the menu: src/ui/tracks/${m.id}.webp, 600 by 375`); assert.ok(statSync(f).size < 90e3, `${m.id}'s picture is too big`);
  assert.ok(THEMES[m.id]?.line, `${m.id} has no colours or caption in src/ui/theme.js`);
}
assert.equal(ON, false, 'the tournament is off for now');
if (ON) { for (const c of CUPS) for (const r of c.races) assert.ok(listed.includes(r.map), `${c.name} uses ${r.map}, which is off the menu`); assert.ok(CUPS[0].races.every((r) => levelOf({ id: r.map }).id !== 'hard'), 'nothing hard in the first cup'); }
console.log(LEVELS.map((L) => `${L.name}: ${L.maps.join(', ')}`).join('\n')); console.log('levels ok');
