// No car may be drawn part-way inside a wall, a barrier, anything solid or another car: they stop its bodywork, not just its middle.
// Checks the sizes in shape.js against the cars as they are built, then races on every track and watches every car.
import assert from 'node:assert/strict';
const { STYLES } = await import('../src/cars/models.js'), { Kit } = await import('../src/cars/kit.js'), { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js');
const { Race, place } = await import('../src/sim.js'), { FOOT, body, faces, lean, near, reach, sink, touch } = await import('../src/shape.js'), { HIT } = await import('../src/crash.js');
const SIZE = 1.1; // how much bigger than its model a car is drawn, see car.js

// Each car fits inside the room it is given, with nothing much to spare
assert.equal(FOOT.length, STYLES.length, 'one size for every car');
STYLES.forEach((S, k) => {
  const K = new Kit(), G = new Kit(); if (S.H) { const { skin, lips, glass } = S.H.skin(); K.paint(skin, {}).dark(lips); G.pane(glass, ...(S.tint || [])); } S.build(K, S.H, G); // a motorbike has no bodyshell
  const g = K.done(), P = g.attributes.position, M = g.attributes.aMove; let f = 0, b = 0, w = 0;
  const SIZE = 1.1 * (S.big || 1); for (let i = 0; i < P.count; i++) { const kind = Math.floor(M.getW(i) + 0.01); if (kind === 4 || kind === 5 || P.getY(i) > 1.6) continue; f = Math.max(f, P.getX(i) * SIZE); b = Math.max(b, -P.getX(i) * SIZE); w = Math.max(w, Math.abs(P.getZ(i)) * SIZE); } // a wing higher than a wall may hang over it
  for (const q of S.wheels) { w = Math.max(w, (q.z + q.w * 0.17) * SIZE); f = Math.max(f, (q.x + q.r) * SIZE); b = Math.max(b, (q.r - q.x) * SIZE); }
  for (const [what, drawn, given] of [['front', f, FOOT[k][0]], ['back', b, FOOT[k][1]], ['side', w, FOOT[k][2]]]) { assert(drawn <= given + 0.02, `${S.name}: its ${what} is drawn ${drawn.toFixed(2)} from its middle, and shape.js allows ${given}`); assert(drawn > given - 0.5, `${S.name}: shape.js allows ${given} for its ${what}, which is drawn only ${drawn.toFixed(2)} out`); }
});

// The sums themselves: a car pointing along a wall reaches its half width towards it, and its nose when it faces it
{ const c = { x: 0, z: 0, h: 0, style: 0, size: 1 }, B = body(c), [F, , W] = FOOT[0]; assert(Math.abs(reach(B, 0, 1) - W) < 1e-9 && Math.abs(reach(B, 1, 0) - F) < 1e-9 && reach(B, Math.SQRT1_2, Math.SQRT1_2) < (F + W) * Math.SQRT1_2);
  const [x, z, w] = near(c, 10, 0); assert(Math.abs(x + w - F) < 1e-9 && z === 0, 'the nose is as round as the car is wide');
  const p = sink({ x: F + 2, z: 0, r: 2.2 }, c); assert(p && Math.abs(p[2] - 0.2) < 1e-9 && p[0] < -0.99, 'a post just ahead pushes the nose back');
  assert.equal(sink({ x: 0, z: W + 2.3, r: 2.2 }, c), null, 'and one clear of its side does not touch it'); }

// Car against car: in line they meet when the nose of one reaches the tail of the other, side by side when their flanks do, and then all along and not at one corner
{ const car = (x, z, h = 0, style = 0) => ({ x, z, h, style, size: 1 }), [F, K, W] = FOOT[0], a = car(0, 0);
  assert.equal(touch(a, car(F + K + 0.01, 0)), null, 'nose to tail with a gap'); let t = touch(a, car(F + K - 0.2, 0)); assert(t && Math.abs(t[2] - 0.2) < 1e-9 && t[0] > 0.999 && Math.abs(t[4]) < 1e-9, 'nose to tail');
  assert.equal(touch(a, car(0, 2 * W + 0.01)), null, 'side by side with a gap'); t = touch(a, car(0, 2 * W - 0.1)); assert(t && Math.abs(t[2] - 0.1) < 1e-9 && t[1] > 0.999 && Math.abs(t[3] - (F - K) / 2) < 1e-6, 'side by side');
  t = touch(a, car(F + W - 0.1, 0, Math.PI / 2)); assert(t && Math.abs(t[2] - 0.1) < 1e-9 && t[0] > 0.999, 'nose into a flank');
  // Every pair of cars at every angle: pushed apart by what touch() says, they no longer touch
  for (let p = 0; p < FOOT.length; p++) for (let q = 0; q < FOOT.length; q++) for (let k = 0; k < 40; k++) {
    const A = car(0, 0, k * 0.37, p), B = car(Math.cos(k * 1.3) * (1 + (k % 7)), Math.sin(k * 1.3) * (1 + (k % 7)), k * 0.91, q); let n = 0, h;
    while ((h = touch(A, B)) && n++ < 20) { B.x += h[0] * (h[2] + 1e-6); B.z += h[1] * (h[2] + 1e-6); } assert(n < 20 && [B.x, B.z].every(Number.isFinite), `cars ${p} and ${q} never come apart (${k})`);
  } }

// Something that falls across half the road (a tree, a cereal box): a car put back in the middle of the road just short of it is shouldered round
// the end. It used to be stopped by its own door, and put back again before it had slid clear, over and over
for (const M of MAPS.filter((m) => m.data && m.data.tree)) {
  const T = buildTrack(M.data); faces(T);
  for (let style = 0; style < FOOT.length; style++) for (const short of [3, 5, 8]) {
    const race = new Race(T, { autopilot: true, field: 1 }), R = race.play.things.tree, c = race.cars[0]; race.count = 0; R.state = 'down'; R.fall = 1; c.style = style;
    place(T, c, T.next(R.i, -short), 0, 12); c.safe = c.i; c.respawned = 0; let again = 0, held = 0;
    for (let k = 0; k < 120 * 4; k++) { race.update(1 / 120, { steer: 0, throttle: 1, brake: false, use: false }); if (c.respawned) again++; c.respawned = 0; if (k < 120 && Math.hypot(c.vx, c.vz) < 6) held++; }
    assert(!again && held < 12 && T.ahead(R.i, c.i) > 8, `${M.data.name}: ${STYLES[style].name}, put back ${short} short of what has fallen across the road, ${again ? `was put back ${again} more times` : held ? `was held there for ${held} steps` : `is still at ${c.i}, and it fell at ${R.i}`}`);
  }
}

const weave = (t) => ({ steer: Math.sin(t * 0.9) > 0 ? 0.75 : -0.75, throttle: 1, brake: false, use: false });
let worstWall = 0, worstSolid = 0, worstCar = 0, tracks = 0, whereWall = '';
for (const M of MAPS.filter((m) => m.data && (!process.env.ONLY || m.data.id === process.env.ONLY))) {
  const T = buildTrack(M.data), id = M.data.id; faces(T); tracks++;
  for (let i = 0; i < T.total; i++) if (T.face[i] < 1e9) assert(T.face[i] > T.limit[i] - 2.5 || T.funnel[i] || T.jumpOf[i] || T.jumps.some((J) => Math.min(Math.abs(T.prog(i) - T.prog(J.lip)), Math.abs(T.prog(i) - T.prog(J.land))) < 12), `${M.data.name}: the barrier at ${i} is ${T.face[i].toFixed(1)} out, well inside the room cars have`);
  for (const auto of [true, false]) {
    const race = new Race(T, { autopilot: auto }), stuck = new Map(), pairs = new Map(); race.pick = auto ? 6 : 3; race.dress(); race.count = 0;
    for (let k = 0; k < 120 * 15; k++) {
      race.update(1 / 120, auto ? { steer: 0, throttle: 1, brake: false, use: false } : weave(k / 120)); if (race.over) { race.reset(); race.count = 0; stuck.clear(); pairs.clear(); }
      // Each other. A car that has just been put back blinks and is driven through, one thrown off the course or rolling over is in the air, and one well above another is coming down on it
      for (let a = 0; a < race.cars.length; a++) for (let b = a + 1; b < race.cars.length; b++) {
        const p = race.cars[a], q = race.cars[b], key = a * 99 + b, h = p.out > 0 || q.out > 0 || p.invuln > 0 || q.invuln > 0 || p.flipT > 0 || q.flipT > 0 || Math.abs(p.y - q.y) > 1.7 || Math.abs(p.x - q.x) > 9 || Math.abs(p.z - q.z) > 9 ? null : touch(p, q), deep = h ? h[2] : 0;
        if (deep > worstCar && Math.abs(p.y - q.y) < 0.8) worstCar = deep; const n = deep > 0.3 ? (pairs.get(key) || 0) + 1 : 0; pairs.set(key, n);
        assert(n < 30, `${M.data.name}: ${STYLES[p.style].name} and ${STYLES[q.style].name} have been ${deep.toFixed(2)} inside each other for a quarter of a second (${auto ? 'computer drivers' : 'weaving'}, step ${k}, at ${p.i}, heights ${p.y.toFixed(1)} and ${q.y.toFixed(1)})`);
      }
      for (const c of race.cars) {
        c.hit = c.landed = 0; let deep = 0, what = ''; const i = c.i, side = c.lat < 0 ? -1 : 1, bit = side < 0 ? 1 : 2, B = body(c);
        if (!(c.out > 0 || c.boom > 0 || c.over || T.gap[i] || (i < T.n && (T.wild[i] || T.apron[i] >= 0)) || (T.cut[i] | T.drop[i]) & bit || (c.air && c.y > T.high(i, c.lat) + HIT.over)) && T.face[i] < 1e9 && T.face[i] - lean(T, i, B, side) >= 1) { deep = Math.abs(c.lat) + lean(T, i, B, side) - T.face[i]; what = `the ${T.edge[i]} at ${i}`; if (deep > worstWall) { worstWall = deep; whereWall = `${M.data.name}, ${what}, ${c.air ? 'in the air' : 'on the ground'}${c.flipT > 0 ? ', rolling' : ''}`; } }
        if (!(c.out > 0 || c.boom > 0)) for (const S of [...(T.hold[i] || []), ...(T.ends[i] || [])]) { if (S.crush || c.y > S.y + S.h || c.y < S.y - 3) continue; const p = sink(S, c, B); if (p && p[2] > deep) { deep = p[2]; what = `the ${S.kind} at ${Math.round(S.x)}, ${Math.round(S.z)}`; worstSolid = Math.max(worstSolid, p[2]); } }
        const n = deep > 0.3 ? (stuck.get(c.id) || 0) + 1 : 0; stuck.set(c.id, n); // pushed back over a few steps, never left there
        assert(n < 30, `${M.data.name}: ${STYLES[c.style].name} has been ${deep.toFixed(2)} inside ${what} for a quarter of a second (${auto ? 'computer drivers' : 'weaving'}, step ${k}, ${c.lat.toFixed(2)} across of ${T.limit[i].toFixed(2)}, barrier at ${T.face[i].toFixed(2)}, speed ${Math.hypot(c.vx, c.vz).toFixed(1)}${c.air ? ', in the air' : ''}${Object.keys(c).filter((q) => typeof c[q] === 'number' && c[q] > 0 && ['daze', 'roll', 'flipT', 'knock', 'whirl', 'spin', 'frozen', 'held', 'stun', 'invuln', 'size', 'fell', 'loose'].includes(q)).map((q) => `, ${q} ${+c[q].toFixed(2)}`).join('')})`);
      }
    }
  }
}
console.log(`walls, barriers, solid things and other cars stop the bodywork on ${tracks} tracks (deepest for a moment: ${worstWall.toFixed(2)} into a barrier (${whereWall}), ${worstSolid.toFixed(2)} into something solid, ${worstCar.toFixed(2)} into another car)\nOK`);
