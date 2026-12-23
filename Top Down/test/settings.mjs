// Checks the saved options, and that turbo and pickups have separate buttons.
import assert from 'node:assert/strict';
const saved = { 'drift-settings': JSON.stringify({ volume: 35, sensitivity: 9999, graphics: 'silly', fps: 'yes', help: null }) };
globalThis.localStorage = { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = String(v); } };
const { settings, change, reset, onChange, OPTIONS } = await import('../src/settings.js');
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, place, setHelp, ASSIST, step } = await import('../src/sim.js'), { bend } = await import('../src/controls.js');

{ // saved values load, bad ones are repaired, changes are saved and announced
  assert.equal(settings.volume, 35); assert.equal(settings.sensitivity, 200); assert.equal(settings.graphics, 'auto'); assert.equal(settings.fps, false); assert.equal(settings.help, 100);
  const heard = []; const stop = onChange((k, v) => heard.push([k, v])); change('shake', 44); assert.equal(settings.shake, 40); assert.deepEqual(heard, [['shake', 40]]); assert.equal(JSON.parse(saved['drift-settings']).shake, 40);
  assert.throws(() => change('nonsense', 1)); reset(); for (const o of OPTIONS) assert.equal(settings[o.key], o.start); stop();
}
{ // full lock is always full lock; sensitivity only changes how quickly you get there
  for (const s of [50, 100, 200]) { assert.equal(bend(1, s), 1); assert.equal(bend(-1, s), -1); assert.equal(bend(0, s), 0); }
  assert.equal(bend(0.4, 100), 0.4); assert(bend(0.4, 50) < 0.4 && bend(0.4, 200) > 0.4);
}
const T = buildTrack(MAPS[0].data), dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false, turbo: false };
const fresh = () => { const r = new Race(T); r.count = 0; r.cars.forEach((c, k) => place(T, c, 900 + k * 60, 0)); return r; };
{ // the default help matches the tuned handling
  setHelp(1); assert.deepEqual({ ...ASSIST }, { settle: 0.4, trim: 0.5, hold: 0.5 }); setHelp(0); assert.deepEqual({ ...ASSIST }, { settle: 0, trim: 0, hold: 1 }); setHelp(1);
}
{ // a quicker response turns in sooner
  const turn = (response) => { const r = fresh(), p = r.player; place(T, p, 100, 0, 25); for (let k = 0; k < 12; k++) step(T, p, { ...idle, steer: 1, throttle: 1, manual: true, response }, dt); return p.steer; }; assert(turn(28) > turn(14) && turn(14) > turn(7));
}
{ // each button does its own job
  const r = fresh(), p = r.player; place(T, p, 100, 0, 20); p.item = 'oil'; p.turbo = 1;
  r.update(dt, { ...idle, turbo: true }); assert(p.boost > 0 && p.turbo === 0, 'turbo fires turbo'); assert.equal(p.item, 'oil', 'and leaves the pickup alone');
  p.boost = 0; p.turbo = 1; r.update(dt, idle); r.update(dt, { ...idle, use: true }); assert.equal(p.item, null, 'use fires the pickup'); assert.equal(p.turbo, 1, 'and leaves turbo alone');
  // holding Use does not fire the next pickup the moment you collect it
  p.item = 'shock'; r.update(dt, { ...idle, use: true }); assert.equal(p.item, 'shock'); r.update(dt, idle); r.update(dt, { ...idle, use: true }); assert.equal(p.item, null);
}
{ // one pickup at a time: a second is left on the track, turbo is still collected
  const r = fresh(), p = r.player, b = r.play.boxes.find((q) => q.kind === 'shock'), t = r.play.boxes.find((q) => q.kind === 'turbo');
  p.item = 'oil'; place(T, p, b.i, b.lat); r.play.update(dt, r); assert.equal(p.item, 'oil'); assert(b.t <= 0, 'the second pickup should stay on the track');
  p.item = null; r.play.update(dt, r); assert.equal(p.item, 'shock'); assert(b.t > 0);
  p.turbo = 0; place(T, p, t.i, t.lat); r.play.update(dt, r); assert.equal(p.turbo, 1); assert.equal(p.item, 'shock');
}
console.log('OK');
