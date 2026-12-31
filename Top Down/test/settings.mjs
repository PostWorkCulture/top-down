// Checks the saved options, camera defaults, mobile curve, and the button that uses your pickup.
import assert from 'node:assert/strict';
const saved = { 'drift-settings': JSON.stringify({ volume: 4, sensitivity: 9999, graphics: 'silly', fps: 'yes', help: null, futureKey: 'keep-me' }) };
globalThis.localStorage = { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = String(v); }, removeItem: (k) => { delete saved[k]; }, get length() { return Object.keys(saved).length; }, key: (i) => Object.keys(saved)[i] ?? null };
const { settings, change, reset, onChange, OPTIONS, scale, unscale, persist } = await import('../src/settings.js');
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, place, setHelp, ASSIST, step } = await import('../src/sim.js'), { bend, touchCurve } = await import('../src/controls.js'), { ORDER } = await import('../src/gear.js');

{ // saved values load, bad ones are repaired, changes are saved and announced, and unknown keys survive updates
  assert.equal(settings.volume, 4); assert.equal(settings.sensitivity, 10); assert.equal(settings.graphics, 'ultra'); assert.equal(settings.fps, true); assert.equal(settings.help, 10); assert.equal(settings.shake, 2);
  for (const o of OPTIONS) if (o.type === 'range') { assert.equal(o.max, 10); assert.equal(o.step, 1); assert(o.min === 0 || o.min === 1); }
  for (let n = 1; n <= 10; n++) assert.equal(unscale(scale(n)), n);
  assert.equal(scale(1), 0.05); assert.equal(scale(5), 0.38); assert.equal(scale(8), 1); assert.equal(scale(10), 1.75);
  const heard = []; const stop = onChange((k, v) => heard.push([k, v])); change('shake', 4.4); assert.equal(settings.shake, 4); assert.deepEqual(heard, [['shake', 4]]); assert.equal(JSON.parse(saved['drift-settings']).shake, 4);
  assert.equal(JSON.parse(saved['drift-settings']).futureKey, 'keep-me', 'unknown keys from other game versions are preserved');
  // Quota-full storage frees disposable cache/ghosts so settings still save cleanly
  const bag = new Map([['drift-sharp', 'x'], ['drift-trial-island', 'big']]);
  const tight = { get length() { return bag.size; }, key: (i) => [...bag.keys()][i] ?? null, getItem: (k) => bag.get(k) ?? null, removeItem: (k) => bag.delete(k), setItem: (k, v) => { if (bag.size >= 2 && !bag.has(k)) throw new Error('full'); bag.set(k, String(v)); } };
  persist(settings, tight); assert(tight.getItem('drift-settings'), 'settings saved after trimming disposable cache'); assert(!bag.has('drift-sharp'));
  assert.throws(() => change('nonsense', 1)); reset(); for (const o of OPTIONS) assert.equal(settings[o.key], o.start); stop();
}
{ // old percentage saves convert cleanly to 0..10 and 1..10 notches on first load
  saved['drift-settings'] = JSON.stringify({ volume: 80, music: 60, engines: 100, effects: 25, callouts: 0, sensitivity: 100, help: 70, shake: 40, blur: 90 });
  const old = await import('../src/settings.js?legacy');
  assert.equal(old.settings.volume, 8); assert.equal(old.settings.music, 6); assert.equal(old.settings.engines, 10); assert.equal(old.settings.effects, 3); assert.equal(old.settings.callouts, 0); assert.equal(old.settings.sensitivity, 8); assert.equal(old.settings.help, 7); assert.equal(old.settings.shake, 4); assert.equal(old.settings.blur, 9);
  assert.equal(JSON.parse(saved['drift-settings']).v, 2);
}
{ // camera defaults: Behind for races & time trials, Wide for Explore open world; cycling updates only the active mode
  const { VIEWS, nextView, viewName, wanted, isBehind, setViewMode } = await import('../src/view.js');
  setViewMode(false); assert.equal(settings.view, 'behind'); assert.equal(viewName(), 'Behind'); assert.equal(wanted(true, 0), 1); assert.equal(isBehind(true, 0), true); assert.equal(isBehind(true, 3), false); assert.equal(isBehind(false, 0), false);
  assert.equal(wanted(true, 3), 1); assert.equal(wanted(false, 0), 1);
  assert.equal(nextView(), 'Wide'); assert.equal(wanted(true, 0), 1); assert.equal(isBehind(true, 0), false); assert.equal(JSON.parse(saved['drift-settings']).view, 'wide');
  assert.equal(nextView(), 'Close'); assert.equal(wanted(true, 0), VIEWS.close);
  assert.equal(nextView(), 'Rider'); assert.equal(wanted(true, 0), VIEWS.rider);
  assert.equal(nextView(), 'Behind');
  // Explore mode defaults to Wide independently of race camera
  setViewMode(true); assert.equal(settings.exploreView, 'wide'); assert.equal(viewName(), 'Wide'); assert.equal(isBehind(true, 0), false);
  assert.equal(nextView(), 'Close'); assert.equal(settings.view, 'behind', 'changing Explore camera does not change Race camera');
  change('exploreView', 'wide'); setViewMode(false);
  const { lead, tug, safe } = await import('../src/view.js'); for (const down of [true, false, null]) assert.equal(lead(1, down, 1.8), 1, 'nothing changes in the usual view'); assert(lead(0.5, null, 1.8) > 0.5 && lead(0.5, null, 0.46) === 0.5);
  // the bike runs off to every side: the camera goes after it until it is well inside the picture, and leaves it alone there
  for (const share of Object.values(VIEWS)) for (const aspect of [0.46, 1.78]) for (const [x, y, z] of [[60, 0, 0], [-60, 0, 0], [0, 0, 60], [0, 0, -60], [0, 25, 0], [0, -25, 0], [30, 10, -30]]) { let a = x, b = z; for (let k = 0; k < 240; k++) { const [p, q] = tug(a, y, b, 45, aspect, share, 1 / 60); a -= p; b -= q; } const half = (45 - y * 0.722 - b * 0.692) * Math.tan((17.5 * Math.PI) / 180), at = [a / (half * aspect), (y * 0.692 - b * 0.722) / half]; assert(at.every((v) => Math.abs(v) < safe(share) + 0.03 && safe(share) < 0.9), `from ${[x, y, z]}: left at ${at.map((v) => v.toFixed(2))}`); }
  assert.deepEqual(tug(1, 0, 1, 45, 1.78, 1, 1 / 60).map(Math.abs), [0, 0]);
}
{ // full lock is always full lock; sensitivity only changes how quickly you get there; touchCurve softens the center
  for (const s of [1, 5, 10]) { assert.equal(bend(1, s), 1); assert.equal(bend(-1, s), -1); assert.equal(bend(0, s), 0); }
  assert(bend(0.4, 1) < bend(0.4, 5) && bend(0.4, 5) < 0.4 && bend(0.4, 8) === 0.4 && bend(0.4, 10) > 0.4);
  assert.equal(touchCurve(0), 0); assert.equal(touchCurve(1), 1); assert.equal(touchCurve(-1), -1);
  assert(touchCurve(0.4) > 0 && touchCurve(0.4) < 0.35 && touchCurve(-0.4) === -touchCurve(0.4), 'touch stick is softer near center');
}
const T = buildTrack(MAPS[0].data), dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
const fresh = () => { const r = new Race(T); r.count = 0; r.cars.forEach((c, k) => place(T, c, 900 + k * 60, 0)); return r; };
{ // the default help matches the tuned handling
  setHelp(1); assert.deepEqual({ ...ASSIST }, { settle: 0.4, trim: 0.5, hold: 0.5 }); setHelp(0); assert.deepEqual({ ...ASSIST }, { settle: 0, trim: 0, hold: 1 }); setHelp(1);
}
{ // a quicker response turns in sooner
  const turn = (response) => { const r = fresh(), p = r.player; place(T, p, 100, 0, 25); for (let k = 0; k < 12; k++) step(T, p, { ...idle, steer: 1, throttle: 1, manual: true, response }, dt); return p.steer; }; assert(turn(28) > turn(14) && turn(14) > turn(7));
}
{ // no boost without a pickup, however you drive
  const r = fresh(), p = r.player; place(T, p, 100, 0, 20); for (let k = 0; k < 240; k++) { r.update(dt, { ...idle, throttle: 1, steer: k % 80 < 40 ? 1 : -1, use: k % 2 === 0 }); if (p.item || p.padT) break; assert.equal(p.boost, 0, 'a boost out of nowhere'); }
}
{ // one button uses it
  const r = fresh(), p = r.player; place(T, p, 100, 0, 20); p.item = 'oil'; r.update(dt, { ...idle, use: true }); assert.equal(p.item, null, 'use fires the pickup');
  // holding Use does not fire the next pickup the moment you collect it
  p.item = 'shock'; r.update(dt, { ...idle, use: true }); assert.equal(p.item, 'shock'); r.update(dt, idle); r.update(dt, { ...idle, use: true }); assert.equal(p.item, null);
}
{ // one pickup at a time: a second is left on the track
  const r = fresh(), p = r.player, b = r.play.boxes[0];
  p.item = 'oil'; place(T, p, b.i, b.lat); r.play.update(dt, r); assert.equal(p.item, 'oil'); assert(b.t <= 0, 'the second pickup should stay on the track');
  p.item = null; r.play.update(dt, r); assert(ORDER.includes(p.item)); assert(b.t > 0);
}
{ // what you get is random: everything turns up on the road, only the good ones on side roads, never the same twice running, and always a boost in a time trial
  const r = fresh(), { gear } = r.play, tally = (b) => { const n = {}, c = { lastItem: '' }; for (let k = 0; k < 4000; k++) { const got = gear.draw(b, c, r); assert.notEqual(got, c.lastItem); c.lastItem = got; n[got] = (n[got] || 0) + 1; } return n; };
  const road = tally({ side: false }), side = tally({ side: true }); for (const k of ORDER) assert(road[k] > 600 && road[k] < 1000, `${k}: ${road[k]} of 4000`); assert.deepEqual(Object.keys(side).sort(), ['rocket', 'shield', 'turbo']);
  r.solo = true; for (let k = 0; k < 50; k++) assert.equal(gear.draw({ side: false }, { lastItem: 'turbo' }, r), 'turbo');
}
console.log('OK');
