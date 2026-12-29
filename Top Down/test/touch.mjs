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
// The trick stick (src/trick-pad.js): four ways, one trick for one push however unsteady the thumb, and the hand that is not driving on a keyboard
{ const { pushed, trickKey, handOf } = await import('../src/trick-pad.js'), { chosen } = await import('../src/keys.js');
  assert.deepEqual([[0, -30], [30, 0], [0, 30], [-30, 0], [5, -8]].map(([x, y]) => pushed(x, y)), [1, 2, 3, 4, 0]); assert.equal(pushed(22, -24, 1), 1, 'a wobble is not another trick'); assert.equal(pushed(26, -20, 1), 1); assert.equal(pushed(30, 2, 1), 2, 'right round is'); assert.equal(pushed(-24, 22, 3), 3); assert.equal(pushed(0, -14, 1), 1); assert.equal(pushed(0, -8, 1), 0); assert.equal(pushed(0.1, -0.9, 0, 0.55), 1);
  for (let a = 0; a < 6.28; a += 0.05) for (let was = 0; was <= 4; was++) { const k = pushed(Math.sin(a) * 40, -Math.cos(a) * 40, was); assert.ok(k >= 1 && k <= 4 && Number.isInteger(k)); }
  assert.deepEqual(['w', 'd', 's', 'a', 'ArrowUp', ' ', 'q'].map((k) => trickKey(k, 'arrows')), [1, 2, 3, 4, 0, 0, 0]); assert.deepEqual(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'w'].map((k) => trickKey(k, 'letters')), [1, 2, 3, 4, 0]);
  assert.equal(trickKey('d', 'arrows', { ...chosen, use: 'd' }), 0, 'a key you gave a job keeps it'); assert.equal(handOf('ArrowUp'), 'arrows'); assert.equal(handOf('a'), 'letters'); assert.equal(handOf('x'), null); }
// Looking around (src/gaze.js): it follows the finger, stays a moment, and comes back the short way round
{ const { Gaze, LOOK, BASE, over, past } = await import('../src/gaze.js'), dt = 1 / 60, G = new Gaze(), go = (secs, speed = 30, riding = true) => { for (let k = 0; k < secs * 60; k++) { G.update(dt, riding, speed); assert.ok(Number.isFinite(G.yaw + G.tip)); } };
  assert.ok(G.down(7, 400, 200) && !G.down(8, 100, 100), 'one finger at a time'); G.move(7, 404, 203); go(0.2); assert.ok(!G.away && !G.held, 'a finger that only rests turns nothing'); G.move(8, 0, 0); assert.ok(!G.held, "nor does somebody else's");
  G.move(7, 600, 200); go(0.5); assert.ok(G.yaw < -0.9 && G.yaw > -1.3 && G.mid === 1, `swiped right: ${G.yaw}`); const at = G.yaw; go(3); assert.equal(G.yaw.toFixed(3), at.toFixed(3), 'it stays for as long as the finger does'); G.up(8); assert.ok(G.held); G.up(7); go(LOOK.wait * 0.8); assert.equal(G.yaw.toFixed(3), at.toFixed(3), 'and a moment longer'); go(4); assert.ok(!G.away && G.mid === 0, 'then it is back exactly where it was');
  G.down(1, 0, 0); for (let x = 0; x <= 1300; x += 20) { G.move(1, x, 0); go(0.02); } go(0.5); assert.ok(Math.abs(G.yaw) > 6.5); G.up(1); let far = 0; go(LOOK.wait + 0.05); for (let k = 0; k < 300; k++) { G.update(dt, true, 30); far = Math.max(far, Math.abs(G.yaw)); } assert.ok(far <= Math.PI + 0.01 && !G.away, `right round once and a bit: it does not unwind, ${far}`);
  G.down(1, 0, 0); G.move(1, 200, 0); G.up(1); go(9, 0); assert.ok(G.yaw < -0.9, 'standing still it stays as you left it'); go(6, 20); assert.ok(!G.away, 'until you ride off');
  G.down(1, 0, 0); G.move(1, 0, -58); go(0.4); assert.ok(BASE - G.steep(BASE) > 0.2, 'a short swipe up is easily seen'); G.move(1, 0, -160); go(0.4); assert.ok(G.steep(BASE) < 0.2, 'and a thumb\'s length brings it right down to the horizon'); assert.ok(G.far(G.steep(BASE)) < 0.65 && G.far(BASE) === 1, 'closer to the bike as it comes down'); G.move(1, 0, -900); go(1); assert.equal(G.steep(BASE).toFixed(3), LOOK.low.toFixed(3), 'never flatter than this'); assert.ok(G.steep(BASE, 0.7) >= 0.7, 'and never through a hill'); G.move(1, 0, 900); go(1); assert.equal(G.steep(BASE).toFixed(3), LOOK.high.toFixed(3)); go(5, 30, false); assert.ok(!G.away && !G.held, 'in the menus nobody looks around');
  const cliff = (x) => (x > 5 ? 20 : 0); assert.ok(over(cliff, 0, 0, 0, Math.PI / 2) > 1.1 && over(cliff, 0, 0, 0, -Math.PI / 2) < 0.5, 'a cliff to the east is in the way from the east only'); }
// A phone that has lost its graphics loads the page again, but not for ever.
{ const m = new Map(), s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; assert.ok(again(s, 1e6)); assert.ok(again(s, 1e6 + 9000)); assert.ok(!again(s, 1e6 + 20000)); assert.ok(again(s, 1e6 + 200000)); }
// The screen is kept on in a race only, and asked for once, not every frame.
{ let asked = 0, freed = 0, race = false; const lock = { released: false, release: async () => { freed++; lock.released = true; } }; globalThis.document ??= { hidden: false }; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { wakeLock: { request: async () => { asked++; lock.released = false; return lock; } } } });
  const a = new Awake(() => race), tick = () => new Promise((r) => setTimeout(r)); a.update(0); await tick(); assert.equal(asked, 0); race = true; for (let t = 0; t < 5; t++) { a.update(100 + t); await tick(); } assert.equal(asked, 1); race = false; a.update(9000); await tick(); a.update(9001); await tick(); assert.equal(freed, 1); }
{ // the second half of a double-click does not press a button that has only just turned up there
  const { stray } = await import('../src/ui/taps.js'), a = { b: 'settings', x: 100, y: 100, t: 1000 }; assert(!stray(null, a)); assert(stray(a, { b: 'layout', x: 101, y: 100, t: 1150 }), 'another button, at once, in the same place'); assert(!stray(a, { ...a, t: 1100 }), 'the same button again, quickly, is meant');
  assert(!stray(a, { b: 'layout', x: 101, y: 100, t: 1600 }), 'and so is another one later'); assert(stray(a, { b: 'layout', x: 101, y: 100, t: 1600, n: 2 }), 'unless the browser says it is one double-click, on a slow computer'); assert(!stray(a, { b: 'layout', x: 160, y: 100, t: 1150 }), 'or somewhere else');
}
console.log('touch ok');
