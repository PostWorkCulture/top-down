// Full screen: F switches it, and a change of track goes back to it on the first press afterwards.
import assert from 'node:assert/strict';

const store = new Map(); let page;
globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
// A page just loaded: never in full screen, whatever it was before
async function load() {
  const on = []; page = { asked: 0 };
  globalThis.addEventListener = (type, f) => on.push([type, f]); globalThis.removeEventListener = (type, f) => { const k = on.findIndex(([t, g]) => t === type && g === f); if (k >= 0) on.splice(k, 1); };
  globalThis.document = { fullscreenEnabled: true, fullscreenElement: null, exitFullscreen() { this.fullscreenElement = null; }, documentElement: { requestFullscreen: async () => { page.asked++; document.fullscreenElement = {}; } } };
  page.fire = (type, e = {}) => { let stop = false; for (const [t, f] of [...on]) if (t === type && !stop) f({ key: undefined, preventDefault() {}, stopImmediatePropagation() { stop = true; }, ...e }); };
  const M = await import(`../src/fullscreen.js?${Math.random()}`); M.startFull(); return M;
}
const full = () => !!document.fullscreenElement;

let M = await load();
page.fire('keydown', { key: 'ArrowUp' }); assert(!full(), 'driving should not start full screen by itself');
page.fire('keydown', { key: 'f', ctrlKey: true }); assert(!full(), 'Ctrl+F belongs to the browser');
page.fire('keydown', { key: 'f' }); assert(full(), 'F should go full screen');
page.fire('keydown', { key: 'F' }); assert(!full(), 'F again should leave it');
page.fire('keydown', { key: 'f', target: { matches: (q) => q.includes('#key-rows .waiting') } }); assert(!full(), 'not while you are choosing a key');
page.fire('keydown', { key: 'f' }); M.keepFull();

M = await load(); assert(!full()); page.fire('keydown', { key: 'Escape' }); assert(!full(), 'Escape should never start it');
page.fire('keydown', { key: 'ArrowUp' }); assert(full(), 'the first key after a change of track should go back to full screen');
document.exitFullscreen(); page.fire('keydown', { key: 'ArrowUp' }); assert(!full(), 'once left, it should stay left');
M.keepFull(); M = await load(); page.fire('pointerup'); assert(!full(), 'leaving it should be remembered');

page.fire('keydown', { key: 'f' }); M.keepFull(); M = await load(); page.fire('pointerup'); assert(full(), 'a tap should do it too');
M.keepFull(); M = await load(); page.fire('keydown', { key: 'f' }); assert(full() && page.asked === 1, 'F as the first key should ask once'); page.fire('pointerup'); assert.equal(page.asked, 1);
M.keepFull(); M = await load(); M.keepFull(); M = await load(); page.fire('keydown', { key: 'a' }); assert(full(), 'two changes of track in a row should still remember');

// Phones: the first tap goes full screen, unless it was switched off or swiped away
const local = new Map(); globalThis.localStorage = { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => local.set(k, String(v)), removeItem: (k) => local.delete(k) };
const tap = () => page.fire('pointerup', { type: 'pointerup', pointerType: 'touch' }), away = () => { document.fullscreenElement = null; page.fire('fullscreenchange'); };
store.clear(); M = await load(); page.fire('pointerup', { type: 'pointerup', pointerType: 'mouse' }); assert(!full(), 'a mouse should not start it'); tap(); assert(full(), 'the first tap should'); page.fire('fullscreenchange');
M.keepFull(); away(); M = await load(); tap(); assert(full(), 'changing track is not leaving'); page.fire('fullscreenchange');
away(); tap(); assert(!full(), 'swiped away, it stays away'); M = await load(); tap(); assert(!full(), 'for the whole visit');
store.clear(); M = await load(); tap(); assert(full()); page.fire('fullscreenchange'); M.toggleFull(); page.fire('fullscreenchange'); tap(); assert(!full(), 'switched off'); store.clear(); M = await load(); tap(); assert(!full(), 'and still off next time');
M.toggleFull(); assert(full()); store.clear(); M = await load(); tap(); assert(full(), 'switched on again, it is automatic again');
// The button for it: one tap goes in, even after swiping out or a change of track, and never straight back out
const button = { closest: (q) => (q.includes('#full') ? {} : null) }, press = () => { page.fire('pointerup', { type: 'pointerup', pointerType: 'touch', target: button }); M.toggleFull(); page.fire('fullscreenchange'); page.fire('click', { type: 'click', target: button }); };
store.clear(); M = await load(); tap(); page.fire('fullscreenchange'); away(); tap(); assert(!full(), 'swiped out, so a tap leaves it alone'); press(); assert(full(), 'the button should go back'); assert.equal(page.asked, 2, 'and ask once');
M.keepFull(); M = await load(); press(); assert(full(), 'also just after a change of track'); assert.equal(page.asked, 1);

console.log('Full screen OK');
