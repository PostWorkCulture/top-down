// The ways in to the short cuts are hidden, and nothing that hides them can be hit (see src/veil.js)
import assert from 'node:assert/strict';
const kept = {}; globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); } };
const THREE = await import('three'), { MAPS, listed } = await import('../src/maps/index.js'), { buildTrack, locate } = await import('../src/track.js'), { veilOf, hidden, foundOn, find, VEIL } = await import('../src/veil.js'), { VeilView } = await import('../src/veil-view.js');

const KINDS = ['grass', 'leaves', 'autumn', 'brush', 'snow', 'dust', 'crumbs', 'chalk', 'light'], dirt = MAPS.filter((m) => m.data?.dirt && (!listed || listed(m)));
assert(dirt.length >= 12, `only ${dirt.length} dirt tracks`);
for (const M of dirt) {
  const T = buildTrack(M.data), { n } = T; assert(hidden(M.data), `${M.data.name}: its short cuts are not hidden`);
  for (const B of T.branches) {
    const what = `${M.data.name}, ${B.name}`, V = veilOf(T, B), bit = B.side < 0 ? 1 : 2; if (!V) { assert(T.wild[B.from] && M.data.routes[B.id].veil.long, `${what}: nothing hides the way in`); continue; } assert(KINDS.includes(V.kind), `${what}: made of ${V.kind}?`); // on open ground there is no edge to close, and the first of it is plain ground
    // Where the bank of the road is open for it, the bank carries on across, so that it looks closed
    let open = 0, shut = 0; const there = new Set(V.rows.map((r) => r.i)); for (let k = -4; k < 80; k++) { const i = (B.from + k + n) % n; if (!(T.cut[i] & bit) || T.gap[i] || T.wild[i]) continue; open++; if (there.has(i)) shut++; }
    if (V.rows.length) assert.equal(shut, open, `${what}: ${open - shut} of ${open} open`); else assert(V.spots.length > 20, `${what}: open for all to see`);
    // Only at the way in: never on the main road, never in the way of a jump, never at the way out
    for (const s of V.spots) { const m = locate(T, s.x, s.z, (B.from + 30) % n, 60); if (m < n && !T.wild[m] && !T.gap[m]) { const lat = Math.abs((s.x - T.x[m]) * T.nx[m] + (s.z - T.z[m]) * T.nz[m]); assert(lat > T.limit[m], `${what}: it lies on the main road`); } assert(s.i - B.start < B.len * 0.5, `${what}: too far along`); }
    assert(V.spots.length < 900 && V.rows.length < 100, `${what}: too much of it`);
  }
}

{ // It bursts for a bike, tells the game once, closes again when everybody has gone, and nobody is slowed down by it
  const T = buildTrack(MAPS.find((m) => m.id === 'jungle').data), told = [], flew = [], one = new THREE.MeshBasicMaterial(); T.bank = { at: () => [[10, 0, 0, 0], [10.5, 0.5, 0, 0], [11, 1.2, 1, 0], [11.5, 1.5, 1, 0], [12, 1.4, 1, 0], [12.4, 0.8, 1, 0], [12.6, 0.2, 1, 0], [12.75, 0, 1, 0]], mat: one, light: new Float32Array(T.total).fill(0.5) };
  const play = { T, time: 0, emit: (type, at, e) => told.push([type, e]) }, view = new VeilView(play, { noise: null, fx: { emit: (kind) => flew.push(kind) } }), P = view.patches[1], B = T.branches[1], V = veilOf(T, B), all = () => P.sets.flatMap((s) => s.list), shut = () => all().every((s) => s.v === 0);
  assert.equal(view.patches.length, 2); assert(shut(), 'it should start closed');
  const bike = { id: 3, x: 0, y: 0, z: 0, vx: 0, vz: 0 }, go = (x, z, y, v, t) => { for (let k = 0; k < t * 60; k++) { play.time += 1 / 60; Object.assign(bike, { x, z, y, vx: v, vz: 0 }); view.update(1 / 60, [bike]); } };
  const s = V.spots[V.spots.length >> 1], far = [s.x + 400, s.z]; go(...far, s.y, 20, 1); assert(shut() && !told.length, 'it burst by itself');
  go(s.x, s.z, s.y + VEIL.tall + 2, 20, 0.2); assert(shut(), 'a bike flying over it should not touch it');
  go(s.x, s.z, s.y, 20, 0.3); assert(!shut(), 'it should burst'); assert(flew.length > 2 && flew.length < 200, `${flew.length} bits`); assert.deepEqual(told.map(([t, e]) => [t, e.kind, e.car]), [['veil', 'leaves', 3]], 'told once for each time through');
  go(s.x + 9, s.z, s.y, 0, 8); assert(!shut(), 'it should not close while somebody stands beside it'); go(...far, s.y, 0, 9); assert(shut(), 'it should close again'); go(s.x, s.z, s.y, 20, 0.3); assert.equal(told.length, 2, 'and burst again');
}
{ // Short cuts you have ridden are remembered, each one once
  assert.deepEqual(foundOn('jungle'), []); assert.equal(find('jungle', 1), true); assert.equal(find('jungle', 1), false); assert.deepEqual(foundOn('jungle'), [1]); assert.deepEqual(foundOn('island'), []);
  kept['drift-cuts'] = '{broken'; assert.deepEqual(foundOn('jungle'), [], 'nonsense in storage'); assert.equal(find('jungle', 0), true);
}
console.log('OK');
