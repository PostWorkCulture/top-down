// The track menu: every map belongs to one group, has a picture and its own colours, and Island circuit comes first.
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { MAPS, GROUPS, groupOf, inOrder } from '../src/maps/index.js';
import { MAPS as THEMES } from '../src/ui/theme.js';
import { ON, CUPS } from '../src/tournament.js';

const playable = MAPS.filter((m) => m.data), listed = GROUPS.flatMap((L) => L.maps);
assert.deepEqual(GROUPS.map((L) => L.name), ['Circuits', 'Adventures', 'Dining', 'Games']);
assert.equal(new Set(listed).size, listed.length, 'a map is in two groups');
for (const m of playable) assert.ok(listed.includes(m.id), `${m.id} has no group: add it to GROUPS in src/maps/index.js`);
for (const id of listed) assert.ok(playable.some((m) => m.id === id), `${id} is listed but is not a map`);
for (const L of GROUPS) assert.ok(L.maps.length >= 1 && L.maps.length <= 6, `${L.name} has ${L.maps.length} maps: the menu fits six in a group`);
assert.equal(listed[0], 'island', 'Island circuit comes first');
const order = inOrder(playable); assert.deepEqual(order.map((m) => m.id), listed); assert.equal(groupOf(order[0]).id, 'circuits'); assert.equal(groupOf(order.at(-1)).id, 'games'); assert.equal(playable.length, order.length);
for (const m of playable) {
  const f = new URL(`../src/ui/tracks/${m.id}.webp`, import.meta.url); assert.ok(existsSync(f), `${m.id} has no picture for the menu: src/ui/tracks/${m.id}.webp, 600 by 375`); assert.ok(statSync(f).size < 90e3, `${m.id}'s picture is too big`);
  assert.ok(THEMES[m.id]?.line, `${m.id} has no colours or caption in src/ui/theme.js`);
}
assert.equal(ON, false, 'the tournament is off for now');
if (ON) { for (const c of CUPS) for (const r of c.races) assert.ok(listed.includes(r.map), `${c.name} uses ${r.map}, which is off the menu`); }
console.log(GROUPS.map((L) => `${L.name}: ${L.maps.join(', ')}`).join('\n')); console.log('groups ok');
