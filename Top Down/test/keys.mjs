// Checks choosing your own keys, what you choose for a race, your places on each track, and clearing them.
import assert from 'node:assert/strict';
const saved = new Map([['drift-keys', '{"go":"f","left":7}'], ['drift-race', '{"rivals":"psychic","laps":99}'], ['drift-places', '{"best":{"pool":{"normal":0,"ruthless":2}},"beaten":{"pool":"yes"}}']]);
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)), removeItem: (k) => saved.delete(k), key: (i) => [...saved.keys()][i], get length() { return saved.size; } };
const { JOBS, chosen, jobOf, bind, resetKeys, changed, keyName } = await import('../src/keys.js'), { rules, rivals, RIVALS, lapsOn, oddLaps, nextRivals, nextLaps } = await import('../src/rules.js');
const { loadPlaces, placed, beaten, finishOf, topOf, clearAll, anything } = await import('../src/progress.js'), { loadRecords, loadFor, saveFor } = await import('../src/records.js');

{ // bad saved keys are ignored, and the usual ones work
  assert(!changed()); assert.equal(jobOf('ArrowUp'), 'go'); assert.equal(jobOf('w'), 'go'); assert.equal(jobOf('toString'), undefined); assert.equal(new Set(JOBS.map((j) => j.id)).size, JOBS.length);
  // a new key works, and so does the old one
  assert.equal(bind('go', 'x'), null); assert.equal(jobOf('x'), 'go'); assert.equal(jobOf('ArrowUp'), 'go'); assert(changed()); assert.equal(JSON.parse(saved.get('drift-keys')).go, 'x');
  // taking a key from another job swaps them, so every job always has one
  assert.equal(bind('left', 'x'), null); assert.equal(chosen.go, 'ArrowLeft'); assert.equal(jobOf('ArrowLeft'), 'go'); assert.equal(jobOf('x'), 'left'); assert.equal(new Set(Object.values(chosen)).size, JOBS.length);
  // a spare key can be given to another job
  bind('brake', 'w'); assert.equal(jobOf('w'), 'brake');
  for (const k of ['p', 'r', 'm', 'f', 'Escape', 'F5', 'Control', 'Tab', 'Meta']) assert.match(bind('go', k), /Try another/); assert.equal(chosen.go, 'ArrowLeft');
  assert.equal(jobOf('c'), 'view', 'keys saved before there was a camera key'); assert.equal(bind('use', 'c'), null); assert.equal(chosen.view, ' ', 'and it swaps like the rest'); bind('view', 'v'); assert.equal(jobOf('v'), 'view');
  assert.equal(jobOf('q'), 'spawn', 'and before there was one for a spawn point');
  resetKeys(); assert(!changed()); assert.equal(jobOf('x'), undefined); assert.equal(keyName(' '), 'Space'); assert.equal(keyName('q'), 'Q');
}
{ // rivals and laps
  assert.equal(rules.rivals, 'normal'); assert.equal(rules.laps, 0); assert.deepEqual(rivals().level, {}, 'Normal has to stay exactly as the game was tuned'); assert.equal(lapsOn(3), 3); assert.equal(oddLaps(3), 0);
  nextLaps(3); assert.equal(lapsOn(3), 4); assert.equal(oddLaps(3), 4); assert.equal(oddLaps(4), 0); nextLaps(3, -1); assert.equal(rules.laps, 0, 'back at the usual number, it follows each track again'); assert.equal(lapsOn(2), 2);
  const seen = new Set(); for (let k = 0; k < 7; k++) { seen.add(lapsOn(3)); nextLaps(3); } assert.equal(seen.size, 7); assert.equal(lapsOn(3), 3); for (const r of RIVALS) { nextRivals(); assert(RIVALS.includes(rivals()) && r); } assert.equal(rules.rivals, 'normal');
  const pace = (id) => RIVALS.find((r) => r.id === id).level.pace ?? 1; assert(pace('relaxed') < pace('normal') && pace('normal') < pace('ruthless'));
}
{ // places: only the good parts of what was saved, and only better ones count
  let S = loadPlaces(); assert.deepEqual(S, { best: { pool: { ruthless: 2 } }, beaten: {} });
  assert(placed('desk', 'normal', 4)); assert(!placed('desk', 'normal', 5)); assert(placed('desk', 'normal', 1)); assert(!placed('desk', 'normal', 0)); assert(placed('desk', 'ruthless', 3)); assert(beaten('desk')); assert(!beaten('desk')); S = loadPlaces();
  assert.equal(finishOf(S, 'desk', 'relaxed'), 1); assert.equal(finishOf(S, 'desk', 'normal'), 1); assert.equal(finishOf(S, 'desk', 'ruthless'), 3); assert.equal(finishOf(S, 'pool', 'normal'), 2, 'doing it against tougher rivals counts'); assert.equal(finishOf(S, 'bath', 'normal'), 0);
  assert.equal(topOf(S, 'desk').who.id, 'normal'); placed('desk', 'ruthless', 1); assert.equal(topOf(loadPlaces(), 'desk').who.id, 'ruthless'); assert.equal(topOf(S, 'bath'), null);
}
{ // a race of another length shares lap times but not race times
  const R = (lap, race) => ({ lap: { t: lap, name: 'You' }, race: { t: race, name: 'You' }, you: { lap, race } }); saveFor('pool-2', 0, R(40, 125)); let L = loadFor('pool-2', 5); assert.equal(L.lap.t, 40); assert.equal(L.race, null); assert.equal(L.you.race, Infinity);
  saveFor('pool-2', 5, R(39, 205)); assert.equal(loadFor('pool-2', 5).race.t, 205); L = loadRecords('pool-2'); assert.equal(L.race.t, 125); assert.equal(L.you.race, 125); assert.equal(L.lap.t, 39); assert.equal(loadFor('pool-2', 7).race, null);
}
{ // clearing takes progress and leaves everything else
  for (const k of ['drift-settings', 'drift-car', 'drift-hud', 'drift-full-off', 'drift-map', 'someone-else']) saved.set(k, '1'); for (const k of ['drift-cups', 'drift-trial-pool-2', 'drift-best-bath']) saved.set(k, '1');
  assert(anything()); clearAll(); assert(!anything()); assert.deepEqual([...saved.keys()].sort(), ['drift-car', 'drift-full-off', 'drift-hud', 'drift-keys', 'drift-map', 'drift-race', 'drift-settings', 'someone-else']);
}
console.log('OK');
