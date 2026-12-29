// How much is drawn (src/detail.js), run on made-up machines: pixels give way before effects and come back, a screen
// gets all of its own pixels, Ultra draws as much bigger as still arrives on time and no smaller than the screen, and
// everything settles.
import assert from 'node:assert/strict';
import { Detail, TIERS, PHONE, DOTS, FIXED, MOST, ROOM, bigger } from '../src/detail.js';

const HD = 1920 * 1080, K4 = 3840 * 2160, EFFECT = [1, 0.95, 0.8, 0.7, 0.6], FILL = [1, 1, 0.7, 0.55, 0.45];
// A machine: `base` milliseconds a frame however small, `mp` more for each million pixels, on a screen of `hz`.
const cost = (m, d) => m.base * EFFECT[d.tier] + m.mp * FILL[d.tier] * d.pixels / 1e6;
// Runs it for `secs`. Frames wait for the screen's next beat, and each takes a little more or less than the last.
// load(t): how much harder the machine is working at that second. busy(t): milliseconds the processor loses to something else. hitch: a second at which one frame takes 120 ms.
function run(d, m, secs, { load = () => 1, busy = () => 0, hitch = -1 } = {}) {
  const beat = 1000 / m.hz, out = { changes: [], fps: [], pixels: [], tiers: new Set() };
  for (let k = 0, i = 0; k < secs * 2; k++) {
    const ms = cost(m, d) * load(k / 2) + busy(k / 2), gaps = [];
    for (let sum = 0; sum < 500; i++) { const g = Math.max(1, Math.ceil(ms * (1 + 0.05 * Math.sin(i * 1.7)) / beat - 1e-6)) * beat; gaps.push(g); sum += g; }
    if (k === hitch * 2) gaps[3] = 120;
    if (d.judge(gaps)) out.changes.push(k / 2);
    out.fps.push(d.fps); out.pixels.push(d.pixels); out.tiers.add(d.tier);
  }
  const tail = out.fps.slice(-40); out.end = tail.reduce((a, b) => a + b, 0) / tail.length; out.after = (t) => out.changes.filter((c) => c >= t).length;
  return out;
}
// known: what the game saw of the screen's pace while loading. A made-up machine sees it right unless told otherwise.
const make = (m, o = {}) => { const d = new Detail({ touch: !!m.touch, ...o }); d.known = m.known ?? m.hz; return d.screen(m.own); };
const start = (m) => { const d = make(m); d.bench(() => cost(m, d), m.touch ? 20 : 7.8); return d; };

// Auto, on computers that manage the best with a little to spare: the screen's own size. With a lot to spare: bigger, and shrunk to fit. It never moves.
for (const [m, by] of [[{ own: HD, hz: 131, base: 3, mp: 1.9 }, 1], [{ own: HD, hz: 131, base: 2.6, mp: 1.3 }, 1.5], [{ own: HD, hz: 144, base: 1.2, mp: 0.6 }, ROOM], [{ own: HD, hz: 144, base: 1.2, mp: 0.6, known: 0 }, ROOM]]) { const d = start(m), r = run(d, m, 90);
  assert.equal(d.tier, 0); assert.equal(d.pixels, by * HD); assert.equal(r.changes.length, 0, 'it moved'); assert.ok(r.end > m.hz * 0.95, `${r.end} fps`); assert.equal(d.effects.samples, 4); assert.ok(!d.effects.fine); }

// Bigger than the screen, and then something else wants the machine: it comes down to the screen's size with every effect, and does not go up again in that race.
{ const m = { own: HD, hz: 144, base: 1.2, mp: 0.6 }, d = start(m), r = run(d, m, 90, { load: (t) => (t >= 20 && t < 30 ? 2.2 : 1) }); assert.equal(d.tier, 0); assert.ok(d.pixels >= HD && d.pixels < ROOM * HD); assert.ok(Math.min(...r.pixels) >= HD); assert.equal(r.after(40), 0); assert.ok(r.end > 144 * 0.95); }
// The processor is what is busy, so drawing less gains nothing: the picture stays whole. From the start...
{ const m = { own: HD, hz: 130, base: 16, mp: 0.05 }, d = make(m); d.bench(() => cost(m, d), 9.5); assert.equal(d.tier, 0); assert.equal(d.pixels, HD, 'blurry for nothing'); const r = run(d, m, 300); assert.equal(d.tier, 0); assert.ok(r.pixels.filter((p) => p === HD).length > r.pixels.length * 0.9, 'blurry too often'); }
// ...and in the middle of a race: it tries for a few seconds, sees that it does not help, puts it back, and is not at it again for a while.
{ const m = { own: HD, hz: 130, base: 3, mp: 1.4 }, d = make(m), r = run(d, m, 90, { busy: (t) => (t >= 20 && t < 60 ? 12 : 0) }); assert.ok(Math.min(...r.pixels) < HD, 'it did not try'); assert.ok(r.pixels[2 * 30] === HD, 'not back after ten seconds'); assert.equal(d.tier, 0, 'an effect was given up'); assert.equal(d.pixels, HD); assert.ok(r.pixels.filter((p) => p < HD).length < 24, 'blurry for too long'); assert.ok(r.end > 124, `${r.end} fps`); }

// A low start in the menu, quick enough but off the beat, does not last: this is what made the game blurry on a busy laptop.
{ const m = { own: HD, hz: 130, base: 16, mp: 0.05 }, d = make(m); d.tier = 4; d.pixels = d.low(4); d.doubt = true; const r = run(d, m, 60); assert.equal(d.tier, 0); assert.equal(d.pixels, HD); assert.ok(r.pixels.slice(30).filter((p) => p < HD).length < 12); }

// The same when frame times wander, as they do when other programs come and go: over many races it is hardly ever less than the whole picture.
{ let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; let less = 0, n = 0; for (let race = 0; race < 40; race++) { let slow = 0; const m = { own: HD, hz: 125, base: 7.3, mp: 0.15 }, d = make(m), r = run(d, m, 100, { busy: () => { slow = slow * 0.75 + (chance() - 0.5) * 4; return Math.max(0, 0.8 + slow); } }); less += r.pixels.filter((p) => p < HD).length; n += r.pixels.length; assert.equal(d.tier, 0, 'gave up an effect'); } assert.ok(less < n * 0.2, `blurry ${((100 * less) / n).toFixed(0)}% of the time`); }

// Ultra on a strong computer: four times the screen's pixels, on the screen's beat, and it never moves.
{ const m = { own: HD, hz: 144, base: 1.2, mp: 0.6 }, d = make(m, { mode: 'ultra' }), r = run(d, m, 60);
  assert.equal(d.pixels, 4 * HD); assert.ok(d.pixels <= MOST); assert.equal(r.changes.length, 0); assert.ok(r.end > 144 * 0.95, `${r.end} fps`);
  assert.equal(d.effects.samples, 2); assert.ok(d.effects.fine && d.effects.ao && d.effects.bloom && d.effects.lens); assert.equal(d.holding, 4); }
// On one with some to spare it steps down from the top to a size it holds, quickly, and stays. That size is what it remembers.
{ const m = { own: HD, hz: 120, base: 2, mp: 1.3 }, d = make(m, { mode: 'ultra' }), r = run(d, m, 120);
  assert.ok(d.pixels > HD * 1.2 && d.pixels < 4 * HD, `drew ${d.pixels}`); assert.ok(r.end > 114, `${r.end} fps`); assert.equal(r.after(15), 0, 'still finding its size after 15 seconds'); assert.equal(d.tier, 0);
  const kept = d.holding; assert.ok(kept > 1.2 && kept < 4); const e = make(m, { mode: 'ultra', kept }), q = run(e, m, 60); assert.ok(Math.abs(q.pixels[0] - d.pixels) < HD * 0.01, 'the next race should start where this one ended'); assert.ok(e.pixels >= q.pixels[0], 'and only try bigger from there'); assert.ok(q.changes.length <= 2); assert.ok(q.end > 114); }
// On one that cannot spare anything it ends at the screen's own size with every effect on, and goes no lower however slow.
{ const m = { own: HD, hz: 60, base: 9, mp: 5 }, d = make(m, { mode: 'ultra' }), r = run(d, m, 60); assert.equal(d.pixels, HD); assert.equal(d.tier, 0); assert.equal(r.after(15), 0); assert.equal(d.holding, 1); }
// A 4K screen gets all of its pixels (there used to be a limit of 3.6 million), and Ultra does not enlarge it by a sliver. No Ultra on a phone.
{ const m = { own: K4, hz: 60, base: 2, mp: 0.5 }, d = start(m), r = run(d, m, 30); assert.equal(d.pixels, K4); assert.equal(d.tier, 0); assert.equal(r.changes.length, 0); assert.ok(d.effects.fine);
  assert.equal(bigger(K4), K4); assert.equal(bigger(HD), 4 * HD); assert.equal(bigger(2560 * 1440), MOST); assert.equal(make(m, { mode: 'ultra' }).pixels, K4); assert.equal(make(m, { mode: 'high' }).pixels, K4);
  const phone = make({ own: 1e6, hz: 60, touch: true }, { mode: 'ultra' }); assert.equal(phone.mode, 'high'); assert.ok(phone.pixels <= 1e6); }

// A middling laptop: a little too slow at full size. Pixels ease down and every effect stays.
{ const m = { own: HD, hz: 60, base: 6, mp: 5.4 }, d = make(m), r = run(d, m, 240);
  assert.equal(d.tier, 0); assert.deepEqual([...r.tiers], [0], 'an effect was given up'); assert.ok(d.pixels < HD && d.pixels >= 0.72 * HD - 1, `drew ${d.pixels}`); assert.ok(r.end > 57, `${r.end} fps`); assert.ok(r.after(120) <= 4, 'it keeps trying too often'); }

// A weak one starts low after timing itself, climbs as far as it can hold 60, and effects go only once pixels have.
{ const m = { own: HD, hz: 60, base: 10, mp: 8 }, d = start(m); assert.equal(d.tier, 4);
  const r = run(d, m, 240); assert.equal(d.tier, 2, `tier ${d.tier}`); assert.ok(r.end > 56, `${r.end} fps`); assert.ok(d.pixels >= d.low() && d.pixels <= d.high()); }

// A good computer whose graphics card has only just woken times itself three times too slow and starts low. It is at
// the best within a few seconds. A weak one that tries the best the same way is back where it started as quickly.
{ const m = { own: HD, hz: 131, base: 3, mp: 1.9 }, d = make(m); d.bench(() => cost(m, d) * 3, 9.5); assert.ok(d.tier > 0, 'the made-up timing should have started it low');
  const r = run(d, m, 30); assert.equal(d.tier, 0); assert.equal(d.pixels, HD); assert.ok(r.pixels[2 * 4] === HD, 'not at the best within four seconds'); assert.equal(r.after(4), 0);
  const w = { own: HD, hz: 60, base: 10, mp: 8 }, e = start(w), was = [e.tier, e.pixels], q = run(e, w, 6); assert.ok(q.tiers.has(0), 'it never tried the best'); assert.deepEqual([e.tier, e.pixels], was, 'it did not come back'); assert.ok(q.changes.length <= 2); }

// One bad moment (a hitch) changes nothing. Slow for a while (something else busy): smaller, with every effect on, then back.
{ const m = { own: HD, hz: 60, base: 5, mp: 4 }, d = make(m), q = run(d, m, 20, { hitch: 10 }); assert.equal(q.changes.length, 0, 'a hitch moved it');
  const r = run(d, m, 90, { load: (t) => (t >= 20 && t < 32 ? 1.3 : 1) });
  assert.deepEqual([...r.tiers], [0]); assert.ok(Math.min(...r.pixels.slice(44, 64)) < HD * 0.95, 'did not ease down'); assert.equal(d.pixels, HD, 'did not come back'); assert.ok(r.pixels[2 * 62] === HD, 'not back within half a minute'); }

// A fast screen: 60 would look slow, so pixels and one tier are given up for it, and no more than that.
{ const m = { own: HD, hz: 165, base: 3.5, mp: 1.7 }, d = make(m), r = run(d, m, 90);
  assert.ok(d.pixels < HD, 'did not ease down'); assert.ok(d.tier <= 1, `tier ${d.tier}`); assert.ok(d.pixels >= d.low() - 1); assert.ok(TIERS[d.tier].ao && TIERS[d.tier].bloom); assert.equal(Math.round(d.rate), 165); }
// A slow screen is not a slow machine: at 50 a second, seen while loading, nothing is given up.
{ const m = { own: HD, hz: 50, base: 2, mp: 6 }, d = make(m), r = run(d, m, 30); assert.equal(d.tier, 0); assert.equal(d.pixels, HD); assert.equal(r.changes.length, 0); }

// Phones. A strong one draws everything, as sharp as its screen shows. One that is not quite up to it draws a little smaller, with every
// effect, before any goes. A weak one holds 60, and never goes below what its ladder allows.
{ const points = 390 * 844, own = points * DOTS ** 2, phone = (m, o) => { const d = new Detail({ touch: true, ...o }); d.known = m.hz; return d.screen(own, points); }, off = (m, o) => { const d = phone(m, o); d.bench(() => cost(m, d), 20); return d; };
  { const m = { hz: 60, base: 3, mp: 2.5 }, d = off(m), r = run(d, m, 30); assert.equal(d.tier, 0); assert.equal(d.pixels, own); assert.equal(r.changes.length, 0); assert.equal(d.every, 1); assert.equal(d.holding, '0 1.000 1'); }
  { const m = { hz: 60, base: 5, mp: 6 }, d = off(m), r = run(d, m, 60); assert.equal(d.tier, 0); assert.ok(d.pixels < own && d.pixels >= d.low() - 1); assert.ok(r.end > 57, `${r.end} fps`); }
  { const m = { hz: 60, base: 10, mp: 9 }, d = off(m), r = run(d, m, 90); assert.ok(d.tier >= 2); assert.ok(d.pixels >= d.low() - 1 && d.pixels <= d.high() + 1); assert.ok(r.end > 55, `${r.end} fps`);
    const e = phone(m, { kept: d.holding || '3 0.300 1' }); assert.ok(e.resumed); assert.equal(e.tier, d.holding ? d.tier : 3, 'the next race should start where this one ended'); assert.deepEqual(e.bench(() => assert.fail('it need not be timed'), 20), []); }
  // One that was timed while it was still waking up is at the best picture within seconds, and one that cannot hold it comes straight back.
  { const m = { hz: 60, base: 4, mp: 3 }, d = phone(m); d.bench(() => cost(m, d) * 4, 20); assert.ok(d.tier > 0); run(d, m, 8); assert.equal(d.tier, 0); assert.equal(d.pixels, own);
    const w = { hz: 60, base: 9, mp: 12 }, e = phone(w); e.bench(() => cost(w, e) * 4, 20); const r = run(e, w, 60); assert.ok(r.end > 55, `${r.end} fps`); assert.ok(r.after(30) <= 4, 'still finding its level after half a minute'); }
  // Left while it was still climbing, it remembers nothing, or the next race would start too low. One hitch does not end the climb.
  { const m = { hz: 60, base: 4, mp: 3 }, d = phone(m); d.tier = 4; d.pixels = d.low(4); let kept = 0; for (let k = 0; k < 14; k++) { run(d, m, 0.5, { hitch: k === 3 ? 0 : -1 }); if (d.tier > 0 || d.pixels < own) kept ||= d.holding; } assert.equal(kept, 0); run(d, m, 30); assert.equal(d.pixels, own, 'did not reach the top'); assert.equal(d.holding, '0 1.000 1'); }
  // It gets hot, and slows down: smaller first, and back again once it has cooled.
  { const m = { hz: 60, base: 4, mp: 4.2 }, d = off(m), r = run(d, m, 150, { load: (s) => (s > 20 && s < 60 ? 1.35 : 1) }); assert.ok(Math.min(...r.pixels.slice(60, 116)) < r.pixels[30] * 0.95); assert.equal(d.tier, 0); assert.ok(r.end > 57); }
  // A fast screen: every beat for a phone that manages a good picture in one, and an even 60 for one that does not.
  { const m = { hz: 120, base: 2, mp: 1.6 }, d = off(m), r = run(d, m, 40); assert.equal(d.every, 1); assert.ok(d.tier <= 1); assert.ok(r.end > 114, `${r.end} fps`); }
  { const m = { hz: 120, base: 9, mp: 3.5 }, d = off(m); assert.equal(d.every, 2); assert.equal(d.tier, 0); const beat = { ...m, hz: 60 }, r = run(d, beat, 40); assert.equal(Math.round(d.rate), 60); assert.ok(r.end > 57); assert.ok(d.tier <= 1); }
  { const m = { hz: 120, base: 3.5, mp: 1.5 }, d = off(m); d.every = 1; d.tier = 1; d.pixels = d.low(1); run(d, m, 4, { load: () => 2 }); assert.equal(d.every, 2, 'too slow for every beat'); assert.equal(d.tier, 0); }
  { const m = { hz: 90, base: 5, mp: 5 }, d = off(m); run(d, m, 60); assert.equal(d.every, 1, '45 a second would be too few'); }
  for (const kept of ['9 1 1', '0 7 1', 'x', '1 0.5 3', 1.4]) assert.ok(!new Detail({ touch: true, kept }).resumed, 'nonsense is not followed');
  { const pad = new Detail({ touch: true, mode: 'high' }).screen(1180 * 820 * 4, 1180 * 820); assert.ok(pad.pixels <= 3.6e6); }
  PHONE.forEach((p, i) => { assert.ok(p.low < p.high); if (i) assert.ok(p.high < PHONE[i - 1].high && p.low < PHONE[i - 1].low && p.high > PHONE[i - 1].low, 'each step meets the next'); }); }

// The settings that hold still do.
{ const m = { own: HD, hz: 60, base: 30, mp: 30 };
  for (const [mode, tier] of Object.entries(FIXED)) { const d = make(m, { mode }), was = d.pixels; run(d, m, 20); assert.equal(d.tier, tier); assert.equal(d.pixels, was); assert.ok(was <= HD, mode); assert.equal(d.holding, 0); }
  assert.equal(make(m, { mode: 'high' }).pixels, HD); assert.equal(make(m, { mode: 'medium' }).pixels, 1.5e6); assert.equal(make(m, { mode: 'low' }).pixels, 0.6e6);
  const d = make(m, { mode: 2 }); assert.equal(d.tier, 2); d.set('auto'); assert.equal(d.tier, 0); assert.equal(d.pixels, HD); d.set('low'); d.set('auto'); assert.equal(d.tier, 0); assert.equal(d.pixels, HD, 'Low then Auto stayed low');
  { const e = make({ own: HD, hz: 60, base: 10, mp: 8 }); run(e, { own: HD, hz: 60, base: 10, mp: 8 }, 60); const [t, p] = [e.tier, e.pixels]; assert.ok(t > 0); e.set('high'); e.set('auto'); assert.equal(e.tier, t); assert.ok(Math.abs(e.pixels - p) < 1, 'Auto should pick up where it left off'); } d.set('ultra'); assert.equal(d.pixels, 4 * HD); d.set('auto'); assert.equal(d.pixels, HD); }
{ // a fast phone that loaded out of sight, so nobody could tell its pace: main.js leaves out every second beat only if it knows how fast they come
  const d = new Detail({ touch: true }); d.screen(3e6, 4.5e5); assert.equal(d.known, 0); d.tier = 2; const slow = Array.from({ length: 48 }, (_, k) => (k % 3 ? 16.7 : 8.3)); for (let k = 0; k < 8 && d.every === 1; k++) d.judge(slow);
  assert.equal(d.every, 2, 'every second beat'); assert.ok(d.known > 110 && d.known < 130, `and how fast they come: ${d.known}`); }
console.log('detail ok');
