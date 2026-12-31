// Customise HUD: whatever is saved, and whatever the screen, everything stays on it and stays visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { tidy, place, share, sideOf, ITEMS, SIZE, CLEAR, DEFAULT_CLEAR } = await import('../src/ui/layout.js');

for (const bad of [null, undefined, 7, 'x', [], { wide: 3 }, { wide: { gap: null, stick: 4 } }]) assert.deepEqual(Object.keys(tidy(bad)), ['wide', 'tall']);
const odd = tidy({ wide: { minimap: { x: 9, y: -4, size: 99, clear: 5 }, 'pedal-go': { x: 'left', size: null }, nonsense: { x: 0 } }, tall: { gap: { x: 0.25, y: 0.5, size: 1.5, clear: 0.3 } } });
assert.deepEqual(odd.wide.minimap, { x: 1, y: 0, size: SIZE[1], clear: CLEAR[1] }); assert.deepEqual(odd.wide['pedal-go'], { x: null, y: null, size: 1, clear: DEFAULT_CLEAR }); assert(!('nonsense' in odd.wide)); assert.deepEqual(odd.tall.gap, { x: 0.25, y: 0.5, size: 1.5, clear: 0.3 });
assert(CLEAR[1] < 1, 'nothing can be made invisible'); assert.equal(new Set(ITEMS.map((q) => q.id)).size, ITEMS.length);

for (const room of [320, 375, 812, 1920]) for (const size of [40, 108, 216]) for (const edge of [-50, 0, 33, 150, 900, 5000]) { // dropped anywhere, on any screen
  const s = share(edge, size, room), at = place(s, size, room); assert(s >= 0 && s <= 1); assert(at >= 0 && at + size <= Math.max(room, size) + 1e-9, `${size} wide at ${edge} on ${room} went to ${at}`);
  if (edge >= 0 && edge + size <= room) assert(Math.abs(at - edge) < 1e-6, 'stays where it was dropped');
  for (const other of [280, 568, 1280]) { const b = place(s, size, other); assert(b >= 0 && b + size <= Math.max(other, size) + 1e-9, 'still on the screen when the screen changes'); }
}
{ // the pop-ups are in there too, and words at a side line up with that side
  for (const id of ['wow', 'leap', 'shout', 'note', 'tricks', 'keys']) assert(ITEMS.find((q) => q.id === id)?.pop, `${id} cannot be moved`); const q = tidy({ wide: { wow: { x: 0.02, y: 0.4, size: 0.7, clear: 0.2 } } }); assert.deepEqual(q.wide.wow, { x: 0.02, y: 0.4, size: 0.7, clear: 0.2 });
  assert.equal(sideOf(null), ''); assert.equal(sideOf(0), 'left'); assert.equal(sideOf(0.5), 'mid'); assert.equal(sideOf(1), 'right');
  const css = ['style.css', 'explore/explore.css'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n'); for (const { id, pop } of ITEMS) if (pop) assert(new RegExp(`#${id}\\b[^{}]*\\{[^}]*--hx`).test(css), `nothing moves #${id}`);
}
console.log('OK');
