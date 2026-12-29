// Every map needs at least two side roads that are well worth finding: clearly quicker
// when driven well, and no quicker when you slip up. Also checks each hazard does its job.
import assert from 'node:assert/strict';
import { MAPS, listed } from '../src/maps/index.js';
import { buildTrack } from '../src/track.js';
import { Race, place, step, aiInput } from '../src/sim.js';
import { press } from '../src/wild.js';

const dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false };
for (const m of MAPS.filter((q) => q.data)) {
  const T = buildTrack(m.data); assert(T.branches.length >= 2, `${m.name} needs at least two side roads`);
  for (const B of T.branches) {
    assert([...Array(70)].some((_, k) => T.cut[(B.from + k) % T.n] || T.wild[(B.from + k) % T.n]), 'the wall should open at the fork'); // on open ground there is no wall
    for (let i = B.start; i < B.start + B.len; i++) for (let j = 0; j < T.n; j += 2) {
      const d = Math.hypot(T.x[i] - T.x[j], T.z[i] - T.z[j]), near = Math.min((j - B.from + T.n) % T.n, (B.from - j + T.n) % T.n) < 80 || Math.min((B.to - j + T.n) % T.n, (j - B.to + T.n) % T.n) < 80;
      assert(near || d > 17 || Math.abs(T.y[i] - T.y[j]) > 5, `${B.name} runs into the road at ${T.u[j].toFixed(1)}`);
    }
    const ways = T.ways.map((Y) => [Y.lat, Y.own]); for (const Y of T.ways) { Y.lat = [Y.lat[0], Y.lat[0], Y.lat[0]]; Y.own = null; } // straight across any open ground on the way in, so that only the side road is timed
    const time = (route, slip) => {
      const race = new Race(T, { play: false }), c = race.cars[2]; race.cars = [c]; c.style = 0; /* the car with no strong or weak points */ place(T, c, (B.from - 90 + T.n) % T.n, 0, 34); c.route = route; c.picked = B.id; c.skill = 1; c.wander = 0.2;
      let t = 0, resets = 0, onRoute = false, gone = 0, last = T.prog(c.i); // distance covered, so forks near the start line work too
      while (gone < 130 + B.span && t < 40) {
        const cmd = aiInput(T, c, [c], 0, c.lap * T.n + T.prog(c.i)); if (slip && !resets && c.i >= B.start + B.len * 0.3) cmd.steer = 1; if (slip === 'slow' && onRoute && !resets) cmd.throttle = 0.12;
        step(T, c, cmd, dt); t += dt; const p = T.prog(c.i), d = p - last; gone += d < -T.n / 2 ? d + T.n : d > T.n / 2 ? d - T.n : d; last = p; if (c.i >= T.n) onRoute = true; if (c.respawned) { resets++; c.respawned = 0; }
      }
      assert.equal(onRoute, route >= 0, 'took the wrong road'); return [t, resets];
    };
    const pick = (all) => all.sort((a, b) => a[1] - b[1] || a[0] - b[0])[0], best = (route) => pick([time(route), time(route), time(route)]); // the best of three, so that one clumsy landing on the way does not count
    let A = best(-1), C = best(B.id); const most = B.retry ? 4.2 : 3.8, least = listed(m) ? 0.9 : 0.6; for (let k = 0; k < 6 && (C[1] || C[0] >= A[0] - least || C[0] <= A[0] - most); k++) { A = pick([A, time(-1)]); C = pick([C, time(B.id)]); } // and up to six more goes where something on the road moves and all three met it at a bad moment
    const [main] = A, [good, r] = C, [bad] = time(B.id, 'slow');
    T.ways.forEach((Y, k) => { [Y.lat, Y.own] = ways[k]; }); console.log(`${m.name}, ${B.name}: ${B.len} units instead of ${B.span}. Main ${main.toFixed(1)}s, clean ${good.toFixed(1)}s, fluffed ${bad.toFixed(1)}s`);
    assert.equal(r, 0, 'a clean run should not need a reset'); assert(good < main - least, 'the reward is too small'); /* and the pickups waiting there come on top */ assert(good > main - most, 'the reward is too big'); assert(bad > main + (B.retry ? 0.8 : -0.8), 'the risk is too small'); // one slip costs about what the short cut saves
  }
}
for (const m of MAPS.filter((q) => q.data)) {
const T = buildTrack(m.data), M = m.data, far = T.n * 0.55 | 0, fresh = () => { const r = new Race(T); r.count = 0; r.cars.forEach((c, k) => place(T, c, far + k * 30, 0)); return r; };
console.log(m.name); const th0 = new Race(T).play.things;
{ // falling off a side road with no rails puts you back on it
  const r = fresh(), p = r.player, at = T.branches.map((b) => { for (let k = 45; k < b.len - 30; k++) if (T.drop[b.start + k] && T.drop[b.start + k - 10]) return b.start + k; return 0; }).find(Boolean); if (!at) assert(T.jumps.some((J) => J.lip >= T.n), 'one side road should have an open edge, or a jump of its own'); else { place(T, p, at, 0, 10); const s = T.drop[p.i] & 2 ? 6 : -6; p.x += T.nx[p.i] * s; p.z += T.nz[p.i] * s; let back = false;
  for (let k = 0; k < 360 && !back; k++) { step(T, p, idle, dt); back = !!p.respawned; } assert(back && p.i >= T.n, 'should fall and return to the pier'); }
}
for (const B of T.branches) for (let go = 0; go < 10; go++) { // a person who steers for a side road gets on to that one and out again, every time. He goes by what he sees, not by which road the game thinks he is on
  const r = fresh(), p = r.player; place(T, p, B.from - 50, 0, 30); p.route = null; let on = false, n = 0;
  while (n++ < 1900 && !(on && p.i < T.n && T.prog(p.i) > B.to)) { p.route = p.i < T.n ? B.id : p.route; const cmd = aiInput(T, p, [p], 0, 0); p.route = null;
    const past = (p.i - B.from + T.n * 1.5) % T.n - T.n / 2; if (listed(m) && !on && p.i < T.n && past > -45 && past < 80) { const k = past + Math.round(8 + p.speed * 0.25), i = k < 0 ? (B.from + k + T.n) % T.n : B.start + Math.min(B.len - 1, k), e = Math.atan2(T.z[i] - p.z, T.x[i] - p.x) - p.h; cmd.steer = Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 3)); }
    step(T, p, { ...cmd, manual: true }, dt); if (p.i >= B.start && p.i < B.start + B.len || (p.i >= T.n && !listed(m))) on = true; } // on a track that is put away any side road will do
  assert(on, `${M.name}: missed the way into ${M.routes[B.id]?.name ?? B.id}`); assert(p.i < T.n, `${M.name}: got stuck on ${M.routes[B.id]?.name ?? B.id}`);
}
if (M.smash.length) { // breakables break, reward the player, and come back
  const r = fresh(), p = r.player, q = r.play.things.props[0]; r.cars.forEach((c, k) => place(T, c, (q.i + 300 + k * 30) % T.n, 0)); place(T, p, q.i, q.lat, 20); r.play.things.update(dt, r); assert(q.t > 0 && p.smashed === 1);
  place(T, p, (q.i + (T.n >> 1)) % T.n, 0); for (let k = 0; k < 120 * 17; k++) r.play.things.update(dt, r); assert(q.t <= 0, 'should return');
}
if (M.cow) { // the cow wins
  const r = fresh(), p = r.player, th = r.play.things, C = th.cow; th.update(dt, r); place(T, p, C.i - 8, C.lat, 30); let hit = 0;
  for (let k = 0; k < 60; k++) { step(T, p, { ...idle, throttle: 1 }, dt); th.update(dt, r); hit = Math.max(hit, p.hit); } assert(hit > 10, 'cow should stop you');
}
{ // everything that crosses the road hits what is in its way
  const r = fresh(), p = r.player, th = r.play.things, seen = new Set(), hold = (i, secs) => { for (let k = 0; k < secs * 120; k++) { if (!p.air && !p.spin) place(T, p, i, 0); th.update(dt, r); step(T, p, idle, dt); for (const e of r.play.events.splice(0)) if (e.car === 0) seen.add(e.type); } };
  if (th.train) { hold(th.train.i, 18); assert(seen.has('train'), 'train should hit a parked car'); } if (th.boulder) { hold(th.boulder.i, 13); assert(seen.has('rock'), 'boulder should hit a parked car'); }
  if (th.tree) { th.tree.state = 'down'; th.tree.fall = 1; place(T, p, th.tree.i - 12 - Math.round(th.tree.half), th.tree.D.side * 5, 30); let past = false; for (let k = 0; k < 90; k++) { step(T, p, { ...idle, throttle: 1 }, dt); th.update(dt, r); if (p.i > th.tree.i + 3) past = true; } assert(!past, 'tree should block half the road'); }
}
if (M.tree?.half) { // the clear side stays open, and anyone underneath is knocked out to it
  const r = fresh(), p = r.player, th = r.play.things; p.crossed = false; place(T, p, th.tree.i, th.tree.D.side * 4, 0); r.rank(); th.tree.state = 'falling'; th.tree.fall = 0.95; th.tree.v = 1; for (let k = 0; k < 40; k++) { th.update(dt, r); step(T, p, idle, dt); }
  assert(r.play.events.some((e) => e.type === 'squash' && e.car === 0), 'should land on a parked car'); let through = false; place(T, p, th.tree.i - 40, -th.tree.D.side * 5, 30); for (let k = 0; k < 400 && !through; k++) { step(T, p, { ...idle, throttle: 1 }, dt); th.update(dt, r); through = p.i > th.tree.i + 30; } assert(through, 'the clear side should stay open');
}
if (th0.toaster) { // toast lands on the road and can be driven through
  const r = fresh(), p = r.player, th = r.play.things, s = th.toaster.slices[0]; r.cars.forEach((c, k) => place(T, c, (s.i + 400 + k * 30) % T.n, 0)); let n = 0; while (s.state !== 'lie' && n++ < 120 * 30) th.update(dt, r); assert.equal(s.state, 'lie'); place(T, p, s.i - 8, s.lat, 25); for (let k = 0; k < 90; k++) { step(T, p, { ...idle, throttle: 1 }, dt); th.update(dt, r); } assert(p.smashed > 0 && s.state === 'in', 'toast should break');
}
if (M.things) { // furniture stays off the road and never hides it (the camera looks north, about 45 degrees down)
  const all = [...M.things, ...(M.tree?.half ? [{ kind: 'topple', x: T.x[th0.tree.i] + T.nx[th0.tree.i] * M.tree.side * (M.tree.root + 7), z: T.z[th0.tree.i] + T.nz[th0.tree.i] * M.tree.side * (M.tree.root + 7), ...(Math.abs(T.nx[th0.tree.i]) > 0.7 ? { w: 14, d: M.tree.half * 2 } : { w: M.tree.half * 2, d: 14 }), h: M.tree.len }] : [])], half = (q) => (q.r ? [q.r, q.r] : [q.w / 2, q.d / 2]);
  // something that narrows as it goes up, such as a fir tree, lists its upper slices as [half width, height]: each one has to keep the road in view too
  for (const q of all.flatMap((o) => [o, ...(o.slices ?? []).map(([r, h]) => ({ ...o, r, h, of: o }))])) { const [w, d] = half(q); for (let i = 0; i < T.total; i += 2) {
    const room = i < T.n ? 12.5 : 7, dx = Math.max(0, Math.abs(T.x[i] - q.x) - w), dz = T.z[i] - q.z; assert(Math.hypot(dx, Math.max(0, Math.abs(dz) - d)) > room, `${q.kind} is on the road at ${T.u[i].toFixed(1)}`);
    if (dx < room * 0.7 && dz < 0) assert(-dz - d + T.y[i] > q.h * 1.04 - 9, `${q.kind} hides the road at ${T.u[i].toFixed(1)}`);
  }
  for (const o of all) if (o !== q && o !== q.of) { const [a, b] = half(o); assert(Math.abs(o.x - q.x) > a + w || Math.abs(o.z - q.z) > b + d || (o.r && q.r && Math.hypot(o.x - q.x, o.z - q.z) > o.r + q.r), `${q.kind} and ${o.kind} overlap`); } }
}
if (M.ground) { // open ground: rivals' lines are clear, solids are solid, and you can be put back safely
  assert(T.ways.length, 'this map needs an open stretch');
  for (const Y of T.ways) for (const q of Y.lat) q.forEach((l, k) => { const i = (Y.from + k) % T.n, x = T.x[i] + T.nx[i] * l, z = T.z[i] + T.nz[i] * l; assert(T.lay(x, z) > -Infinity, `a line leaves the ground at ${T.u[i].toFixed(1)}`); for (const S of T.solids) assert(!press(S, x, z, 2.2), `a line runs into the ${S.kind} at ${T.u[i].toFixed(1)}`); });
  const hold = T.hold; for (const S of T.solids) { T.hold = hold.map((h) => (h && h.includes(S) ? [S] : null)); // drive straight at each one, with nothing else in the way
    const r = new Race(T, { play: false }), c = r.cars[0]; let i = 0, d = 1e9; for (let k = 0; k < T.n; k++) if (T.wild[k]) { const q = Math.hypot(T.x[k] - S.x, T.z[k] - S.z); if (q < d) { d = q; i = k; } }
    place(T, c, i, 0, 0); const [ox, oz, deep] = press(S, c.x, c.z, 200), back = 200 - deep - 6; c.x -= ox * back; c.z -= oz * back; c.y = Math.max(S.y, T.lay(c.x, c.z)); c.h = Math.atan2(-oz, -ox); c.vx = -ox * 24; c.vz = -oz * 24;
    if (S.soft) { S.flatT = 0; const v = Math.hypot(c.vx, c.vz); let least = v; for (let k = 0; k < 170 && !S.flatT; k++) { step(T, c, idle, dt); least = Math.hypot(c.vx, c.vz); } assert(S.flatT > 0 && !(c.hit > 0) && !(c.flipT > 0), `the ${S.kind} should fall over and hurt nobody`); for (let k = 0; k < 12; k++) step(T, c, idle, dt); assert(Math.hypot(c.vx, c.vz) > least - 6, `the ${S.kind} slowed him down`); S.flatT = 0; continue; } // a small tree
    let hit = 0; for (let k = 0; k < 170 && hit <= 3; k++) { step(T, c, idle, dt); hit = Math.max(hit, c.hit); if (c.respawned) { hit = 9; break; } /* past the way back onto the road, so it is put back first: see missed.mjs */ if (c.bumped) { const away = (c.vx * (c.x - S.x) + c.vz * (c.z - S.z)) / Math.hypot(c.x - S.x, c.z - S.z); assert(S.kick && away >= S.kick * 0.9, `the ${S.kind} should throw the car back`); hit = 9; } assert(!press(S, c.x, c.z, 0.4) || c.y > S.y + S.h, `drove into the ${S.kind}`); } assert(hit > 3, `the ${S.kind} did not stop the car`);
  } T.hold = hold;
  const brink = ({ box: [a, b, c, d] }, i, z, x) => [[x, d], [a, z], [c, z], [x, b]].some(([px, pz]) => Math.hypot(px - T.x[i], pz - T.z[i]) < T.limit[i]), level = (top) => T.wild.findIndex((w, k) => w && T.clear[k] && T.clear[k + 60] && Math.abs(T.y[k] - top.y) < 0.1), top = M.ground.find((q) => q.box && level(q) >= 0 && (M.table || (!q.tide && brink(q, level(q) + 60, T.z[level(q) + 60], T.x[level(q) + 60])))); if (top) { const r = fresh(), p = r.player, i = level(top); place(T, p, i + 60, 0, 0); const [a, b, c, d] = top.box, edge = [[p.x, d - 0.5, 0, 14], [a + 0.5, p.z, -14, 0], [c - 0.5, p.z, 14, 0], [p.x, b + 0.5, 0, -14]].find(([x, z, vx, vz]) => !T.solids.some((S) => press(S, x + vx, z + vz, 4))); assert(edge, 'one side should be open'); [p.x, p.z, p.vx, p.vz] = edge; let back = false; for (let k = 0; k < 600 && !back; k++) { step(T, p, idle, dt); back = !!p.respawned; } assert(back && Math.abs(p.y - T.y[p.i]) < 1, 'falling off open ground should put you back'); }
}
if (T.spills.length) { // milk slides, syrup sticks
  const run = (S) => { const c = fresh().player; let i = 0, d = 1e9; for (let k = 0; k < T.total; k++) { const q = Math.hypot(T.x[k] - S.x, T.z[k] - S.z); if (q < d) { d = q; i = k; } } place(T, c, i, (S.x - T.x[i]) * T.nx[i] + (S.z - T.z[i]) * T.nz[i], 30); if (T.wild[i]) c.y = T.lay(c.x, c.z); step(T, c, idle, dt); return c.surf; };
  for (const S of T.spills) assert.equal(run(S), S.surf);
}
if (M.toys) { // a beach ball can be knocked into someone else
  const r = fresh(), p = r.player, th = r.play.things, b = th.toys[0], o = r.cars[4], across = (b.hx - T.x[b.hi]) * T.nx[b.hi] + (b.hz - T.z[b.hi]) * T.nz[b.hi], far = Math.abs(across) > 9, at = (c, k, v) => { if (!far) return place(T, c, b.hi + k, 4, v); place(T, c, b.hi, across, v); const w = k + Math.sign(k) * b.r * 0.6; c.x += T.tx[b.hi] * w; c.z += T.tz[b.hi] * w; c.y = Math.max(T.lay(c.x, c.z), -999); }; at(p, -6, 34); at(o, 9, 4); let got = false;
  for (let k = 0; k < 120 && !got; k++) { step(T, p, { ...idle, throttle: 1 }, dt); th.update(dt, r); got = r.play.events.some((e) => e.type === 'boing' && e.car === 4 && e.by === 0); } assert(got, 'ball should reach the rival');
}
{ // full races: everything happens, everyone finishes
  const seen = {}, taken = {}; let worst = 0;
  for (let g = 0; g < 3; g++) { const r = new Race(T, { autopilot: true }); let n = 0; const on = r.cars.map(() => -1), hurt = r.cars.map(() => -999); // resets soon after being hit are not driving mistakes
    while (r.cars.some((c) => !c.finished) && n++ < 120 * 300) { r.update(dt, idle); for (const e of r.play.events.splice(0)) seen[e.type] = (seen[e.type] || 0) + 1; r.cars.forEach((c, k) => { if (T.path[c.i] !== on[k]) { on[k] = T.path[c.i]; if (on[k] >= 0) taken[on[k]] = (taken[on[k]] || 0) + 1; } if (c.daze > 0 || c.out > 0) hurt[k] = n; if (c.respawned) { if (n - hurt[k] > 360) seen.reset = (seen.reset || 0) + 1; c.respawned = 0; } assert(Number.isFinite(c.x + c.y)); }); }
    assert(r.cars.every((c) => c.finished), `someone got stuck: ${r.cars.filter((c) => !c.finished).map((c) => c.name + ' at ' + T.u[c.i].toFixed(1))}`); worst = Math.max(worst, ...r.cars.map((c) => c.finished)); }
  console.log('three races:', JSON.stringify(seen), 'side roads taken', JSON.stringify(taken), 'slowest finish', worst.toFixed(0)); for (const k of [...(M.smash.length ? ['smash'] : []), ...(M.tree ? ['timber'] : []), ...(M.balls ? ['clack', 'loose'] : []), ...(M.toys ? ['boing'] : []), ...(M.train ? ['horn'] : []), ...(M.toaster ? ['pop', 'toast'] : [])]) assert(seen[k], `no ${k}`); assert((seen.reset || 0) < 14, 'rivals should not keep falling off'); assert(taken[0] && taken[1], 'rivals should use both side roads');
}
}
console.log('OK');
