// Riders who come off: when, how, and that the ragdoll always holds together and is back in the saddle by the end.
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
const { MAPS } = await import('../src/maps/index.js'), { buildTrack } = await import('../src/track.js'), { Race, makeCar, place, respawn, step } = await import('../src/sim.js'), { FALLS, HIT, SPILLS, plummet, rollOver, smack } = await import('../src/crash.js'), { BIKES } = await import('../src/shape.js');
const { BONES, J, jointsOf, sticksOf } = await import('../src/bones.js'), { Doll, GOES, KINDS, LOOSE } = await import('../src/ragdoll.js'), { STYLES } = await import('../src/cars/models.js'), { floorAt } = await import('../src/tricks.js');
const T = buildTrack(MAPS.find((m) => m.id === 'canyon').data), bike = [...BIKES][0], dt = 1 / 120, idle = { steer: 0, throttle: 0, brake: false, use: false, manual: true };

{ // every kind is in both lists, every reason has some, and nobody falls the same way twice running
  assert.deepEqual([...SPILLS].sort(), [...KINDS].sort()); for (const [why, all] of Object.entries(FALLS)) assert(all.length && all.every((k) => SPILLS.includes(k)), why); for (const k of KINDS) assert(LOOSE[GOES[k]], k); assert(new Set(Object.values(FALLS).flat()).size === SPILLS.length, 'one that never happens');
  const c = Object.assign(makeCar(0), { style: bike }); let last = -1; const seen = new Set(); for (let n = 0; n < 200; n++) { c.flipT = c.firm = 0; assert(rollOver(c, 1, 0)); assert(c.spill !== last, 'the same fall again'); last = c.spill; seen.add(last); } assert(seen.size === FALLS.hit.length);
}
{ // down, along the ground, and riding again. A car never comes off anything
  const c = Object.assign(makeCar(0), { style: bike }); place(T, c, 100, 0, 30); c.invuln = 0; rollOver(c, 1, 0, -1, 'front'); let t = 0; while (c.flipT > 0 && t < 5) { step(T, c, { ...idle, throttle: 1 }, dt); t += dt; } assert(Math.abs(t - HIT.down) < 0.05, `down for ${t}`); assert(c.speed > 3 && c.speed < 20 && c.firm > 3, `${c.speed}`); assert(!rollOver(c, 1, 0), 'not again straight away');
  const d = makeCar(1); d.style = 0; assert(!smack(d)); plummet(d); assert(!d.flipT);
}
{ // coming down hard off a jump costs speed, and never the rider: the longest drop there is, flat out
  const H = buildTrack(MAPS.find((m) => m.id === 'treehouse').data), jump = H.jumps.filter((q) => q.lip < H.n).sort((a, b) => H.y[b.lip] - H.y[b.land] - H.y[a.lip] + H.y[a.land])[0], c = Object.assign(makeCar(0), { style: bike }); place(H, c, jump.lip - 100, 0, 50); c.invuln = 0; let hard = 0, t = 0;
  while (c.i < jump.lip + 170 && t < 8) { step(H, c, { ...idle, throttle: c.i < jump.lip ? 1 : 0 }, dt); t += dt; if (c.i > jump.lip) hard = Math.max(hard, c.landed); assert(!c.flipT, `off the bike ${c.i - jump.lip} after the lip`); } assert(hard > 32, `only came down at ${hard.toFixed(0)}`);
}
{ // a jump not made: he sticks to the far side for a moment, or falls with nothing under him, and either way is soon back on the road
  const c = Object.assign(makeCar(0), { style: bike }); place(T, c, 100, 0, 30); c.invuln = 0; assert(smack(c) && SPILLS[c.spill] === 'splat' && !smack(c)); let t = 0; while (!c.respawned && t < 5) { step(T, c, idle, dt); t += dt; } assert(t < HIT.splat + 0.1, `put back after ${t}`); assert(!c.flipT && !c.smack && !c.roll && c.invuln > 0);
  const gap = [...Array(T.n).keys()].find((i) => T.gap[i] && T.gap[(i + 3) % T.n]); assert(gap >= 0); const e = Object.assign(makeCar(0), { style: bike }); place(T, e, gap, 0, 0); e.air = true; e.vy = -1; e.vx = e.vz = 0; let fell = false; t = 0; while (!e.respawned && t < 5) { step(T, e, idle, dt); t += dt; fell ||= e.flipT > 0; } assert(fell && e.respawned && t < 2.5 && !e.flipT, `fell: ${fell}, put back after ${t.toFixed(2)}`);
}
{ // the ragdoll, on the flat, up and down hill, over a drop, at any frame rate, big and small
  const B = STYLES[bike].rider, rest = jointsOf(B), sticks = sticksOf(rest), out = BONES.map(() => new Matrix4()), one = new Vector3(); let n = 0;
  for (const kind of KINDS) for (const [slope, fps, size, ride] of [[0, 60, 1.65, 26], [0.3, 60, 1.65, 40], [-0.3, 30, 1.65, 12], [0, 120, 0.8, 30], [0.1, 20, 3, 26], [NaN, 60, 1.65, 20]]) for (const [side, dice] of [[1, 0], [-1, 0.5], [1, 0.999]]) {
    const D = new Doll(rest), L = kind === 'splat' ? HIT.splat : kind === 'flap' ? HIT.drop : HIT.down, fdt = 1 / fps, W = new Matrix4(), v = kind === 'splat' ? -2 : ride, ground = (x) => (Number.isNaN(slope) ? -1e4 : x * slope); let x = 0, away = 0, low = 0, top = 0, stretch = 0, last;
    for (let t = 0; t < L; t += fdt) {
      const y = Number.isNaN(slope) ? -12 * t * t : x * slope; W.makeRotationX(side * 1.2 * Math.sin(Math.PI * t / L)).scale(one.set(size, size, size)).setPosition(x, y, 0); if (!t) D.start(kind, W, v, v * slope || 0, 0, side, null, () => dice); D.update(fdt, t / L, W, ground, v, 0, out); x += v * fdt; n++;
      for (const q of D.p) assert(Number.isFinite(q.x + q.y + q.z), `${kind}: lost`); for (const m of out) assert(m.elements.every(Number.isFinite), `${kind}: a bone is lost`);
      if (!D.returning) { for (const [a, b, len] of sticks) stretch = Math.max(stretch, Math.abs(D.p[a].distanceTo(D.p[b]) / (len * size) - 1)); if (!Number.isNaN(slope)) for (const q of D.p) low = Math.min(low, (q.y - q.x * slope) / size); }
      away = Math.max(away, Math.hypot(D.p[J.P].x - x, D.p[J.P].z) / size); top = Math.max(top, (D.p[J.P].y - y) / size); last = Math.max(...D.p.map((q, j) => q.distanceTo(rest[j].clone().applyMatrix4(W)) / size));
    }
    assert(stretch < 0.45, `${kind}: stretched by ${stretch.toFixed(2)} (${slope}, ${fps}, ${size})`); assert(low > -0.35, `${kind}: ${low.toFixed(2)} into the ground (${slope}, ${fps}, ${size})`); assert(away < 5.5, `${kind}: ${away.toFixed(1)} from the bike`); if (!Number.isNaN(slope)) assert(top < 6 && top > 0.5, `${kind}: ${top.toFixed(1)} up`); if (!D.S.lost) assert(last < 0.7, `${kind}: ${last.toFixed(2)} from the saddle at the end`);
  } console.log(`${KINDS.length} ways to fall, ${n} pictures of them`);
}
{ // where the ground is for somebody who has come off: under the road's own surface by the bike, and far below in a gap
  const c = Object.assign(makeCar(0), { style: bike }); place(T, c, 100, 0, 20); assert(Math.abs(floorAt(T, c, c.x, c.z) - c.y) < 0.6); const i = [...Array(T.n).keys()].find((q) => T.gap[q] && T.gap[(q + 3) % T.n]); place(T, c, i, 0, 0); assert(!(floorAt(T, c, T.x[i], T.z[i]) > T.y[i] - 2));
}
console.log('OK');
