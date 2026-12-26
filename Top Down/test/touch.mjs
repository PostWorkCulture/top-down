// Thumbs on the screen (src/controls.js): sliding between the pedals, and a stick that follows the thumb.
import assert from 'node:assert/strict';
import { under, drag } from '../src/controls.js';
import { Awake, again } from '../src/phone.js';

const pads = [{ name: 'go', x: 780, y: 330, r: 48 }, { name: 'brake', x: 690, y: 345, r: 35 }, { name: 'use', x: 710, y: 250, r: 40 }];
assert.deepEqual(under(pads, 780, 330), ['go']); assert.deepEqual(under(pads, 690, 340), ['brake']);
assert.deepEqual(under(pads, 780, 395), ['go'], 'just beside it still counts'); assert.deepEqual(under(pads, 400, 100), [], 'nowhere near');
assert.deepEqual(under(pads, 690, 340, ['go']), ['brake'], 'go to brake without lifting'); assert.deepEqual(under(pads, 780, 330, ['brake']), ['go'], 'and back');
assert.deepEqual(under(pads, 710, 250, ['go']), ['go', 'use'], 'using a pickup does not let go of the throttle'); assert.deepEqual(under(pads, 710, 250, ['go', 'use']), ['go', 'use']); assert.deepEqual(under(pads, 780, 330, ['go', 'use']), ['go']);
assert.deepEqual(under(pads, 710, 250), ['use']); assert.deepEqual(under(pads, 780, 330, ['use']), ['go']);
assert.deepEqual(under(pads, 840, 120, ['go']), ['go'], 'a thumb that slips off keeps going'); assert.deepEqual(under(pads.slice(0, 2), 710, 250, ['go']), ['go'], 'nothing to use: no button there');
for (let x = 640; x < 840; x += 3) for (let y = 220; y < 380; y += 3) assert.ok(under(pads, x, y, ['go']).length > 0, 'no gaps between them');

// The stick: 52 to either side is full lock. Pushed 200 to the right, it answers as soon as the thumb comes back.
let x0 = 100; for (let x = 100; x <= 300; x += 10) x0 = drag(x0, x, 52); assert.equal(x0, 248);
assert.equal(drag(x0, 290, 52), 248, 'it only moves when pushed'); assert.equal((248 - 52 - x0) / 52, -1); assert.equal(drag(248, 190, 52), 242);
// A phone that has lost its graphics loads the page again, but not for ever.
{ const m = new Map(), s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; assert.ok(again(s, 1e6)); assert.ok(again(s, 1e6 + 9000)); assert.ok(!again(s, 1e6 + 20000)); assert.ok(again(s, 1e6 + 200000)); }
// The screen is kept on in a race only, and asked for once, not every frame.
{ let asked = 0, freed = 0, race = false; const lock = { released: false, release: async () => { freed++; lock.released = true; } }; globalThis.document ??= { hidden: false }; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { wakeLock: { request: async () => { asked++; lock.released = false; return lock; } } } });
  const a = new Awake(() => race), tick = () => new Promise((r) => setTimeout(r)); a.update(0); await tick(); assert.equal(asked, 0); race = true; for (let t = 0; t < 5; t++) { a.update(100 + t); await tick(); } assert.equal(asked, 1); race = false; a.update(9000); await tick(); a.update(9001); await tick(); assert.equal(freed, 1); }
console.log('touch ok');
