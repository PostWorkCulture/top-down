// Where things are kept: the game goes on without it, and times from before a track was changed are forgotten.
import assert from 'node:assert/strict';
const shelf = (from = {}) => { const m = new Map(Object.entries(from)); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, all: () => [...m.keys()].sort() }; };
globalThis.localStorage = shelf(); globalThis.sessionStorage = shelf();
const { sturdy, LASTS } = await import('../src/store.js'), { forget, laid, loadPlaces, restretch } = await import('../src/progress.js'), { loadRecords, saveRecords } = await import('../src/records.js'), { MAPS } = await import('../src/maps/index.js');

assert.equal(LASTS, true, 'a browser that keeps things is left alone');
{ // cookies blocked: even looking at it is refused
  const w = {}; for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(w, n, { configurable: true, get() { throw new Error('refused'); } });
  assert.equal(sturdy(w), false);
  for (const n of ['localStorage', 'sessionStorage']) { const S = w[n]; assert.equal(S.getItem('a'), null); S.setItem('a', 5); assert.equal(S.getItem('a'), '5'); assert.equal(S.length, 1); assert.equal(S.key(0), 'a'); S.removeItem('a'); assert.equal(S.getItem('a'), null); }
  assert.equal(sturdy({ localStorage: null, sessionStorage: null }), false, 'or there is none at all');
}
{ // no room left
  class Storage { getItem() { return null; } setItem() { throw new Error('full'); } }
  const w = { Storage, localStorage: new Storage(), sessionStorage: new Storage() };
  assert.equal(sturdy(w), true); w.localStorage.setItem('a', 1); assert.equal(sturdy(w), true, 'twice does no harm'); w.sessionStorage.setItem('a', 1);
}
{ // a track that has changed starts afresh, and the others keep their times
  const maps = [{ id: 'one', best: 'one-2', data: { points: [[0, 0]], heights: [], routes: [] } }, { id: 'two', data: { points: [[1, 1]] } }];
  const mine = () => ({ 'drift-best-one-2': '61', 'drift-records-one-2': '{}', 'drift-records-one-2~5': '{}', 'drift-trial-one-2': '{}', 'drift-records-one-20': '{}', 'drift-best-two': '50', 'drift-records-two': '{}', 'drift-trial-two': '{}', 'drift-car': '3', 'drift-places': '{}' });
  const S = shelf(mine()), n = S.all().length; forget(maps, S); assert.equal(S.all().length, n + 1, 'the first time, nothing is known to have changed'); forget(maps, S); assert.equal(S.all().length, n + 1, 'nor when nothing has');
  maps[0].data = { ...maps[0].data, points: [[0, 9]] }; forget(maps, S);
  assert.deepEqual(S.all().filter((k) => k.includes('one')), ['drift-records-one-20'], 'every time on the old road is gone'); assert.equal(S.all().filter((k) => k.includes('two')).length, 3); assert.equal(S.getItem('drift-car'), '3');
  S.setItem('drift-best-one-2', '58'); forget(maps, S); assert.equal(S.getItem('drift-best-one-2'), '58', 'and new times stay');
  S.setItem('drift-laid', '{oops'); forget(maps, S); assert.equal(S.getItem('drift-best-one-2'), '58', 'unreadable: nothing is thrown away');
  forget(maps, { ...shelf(mine()), setItem() { throw new Error('full'); } });
}
{ // the seven tracks that changed just before this was first kept
  const maps = MAPS.filter((m) => m.data), S = shelf(), key = (id) => { const m = maps.find((q) => q.id === id); return `drift-best-${m.best || m.id}`; }, four = ['pool', 'garden', 'breakfast', 'sushi'];
  const ghost = (id) => `drift-trial-${maps.find((m) => m.id === id).best || id}`; S.setItem(ghost('ultra'), '{"t":41,"data":"","mark":"2736/51970"}'); S.setItem(ghost('jungle'), '{"t":42,"data":"","mark":"1/2"}'); S.setItem(ghost('breakfast'), '{"t":43,"data":"","mark":"1/2"}');
  for (const id of four) S.setItem(key(id), '40'); forget(maps, S); assert.ok(S.getItem(ghost('ultra')) && !S.getItem(ghost('jungle')) && S.getItem(ghost('breakfast')), 'a ghost stays only if it drove the road as it is now'); assert.deepEqual(four.map((id) => S.getItem(key(id))), [null, null, '40', '40']);
  { const V = shelf({ [key('volcano')]: '50', [ghost('volcano')]: S.getItem(ghost('ultra')) }); forget(maps, V); assert.equal(V.getItem(key('volcano')) || V.getItem(ghost('volcano')), null); V.setItem(key('volcano'), '51'); forget(maps, V); assert.equal(V.getItem(key('volcano')), '51', 'only once'); }
  S.setItem(key('pool'), '70'); forget(maps, S); assert.equal(S.getItem(key('pool')), '70'); assert.equal(new Set(maps.map((m) => laid(m.data))).size, maps.length);
}
{ // the game made slower: the times already set take as much longer, once, and the ghosts keep their lines
  const ghost = { t: 30, style: 4, mark: 'm', mid: [0, 0], data: 'AAAA' }, rec = { lap: { t: 30, name: 'You' }, race: null, you: { lap: 30, race: null } }, near = (a, b) => assert(Math.abs(a - b) < 1e-9, `${a}, not ${b}`), at = (S, k) => JSON.parse(S.getItem(k));
  const S = shelf({ 'drift-best-a': '30', 'drift-records-a': JSON.stringify(rec), 'drift-records-a~5': '{oops', 'drift-trial-a': JSON.stringify(ghost), 'drift-places': '{"best":{}}', 'drift-car': '3' });
  for (let k = 0; k < 2; k++) { restretch(S, 0.975); near(+S.getItem('drift-best-a'), 40); near(at(S, 'drift-records-a').lap.t, 40); near(at(S, 'drift-records-a').you.lap, 40); assert.equal(at(S, 'drift-records-a').you.race, null); near(at(S, 'drift-trial-a').t, 40); near(at(S, 'drift-trial-a').rate, 15); }
  assert.equal(S.getItem('drift-records-a~5'), null, 'unreadable: gone'); assert.equal(S.getItem('drift-places'), '{"best":{}}'); assert.equal(S.getItem('drift-car'), '3');
  restretch(S, 1.3); near(+S.getItem('drift-best-a'), 30); near(at(S, 'drift-trial-a').rate, 20); // and back again
  const N = shelf(); restretch(N, 0.975); N.setItem('drift-best-a', '50'); restretch(N, 0.975); assert.equal(N.getItem('drift-best-a'), '50', 'times set at this pace stay');
  const F = { ...shelf({ 'drift-best-a': '30' }), setItem() { throw new Error('full'); } }; restretch(F, 0.975); assert.equal(F.getItem('drift-best-a'), '30');
}
saveRecords('x', { lap: { t: 9, name: 'You' }, race: null, you: { lap: 9, race: Infinity } }); assert.equal(loadRecords('x').you.lap, 9); assert.deepEqual(loadPlaces(), { best: {}, beaten: {} });
console.log('store ok');
