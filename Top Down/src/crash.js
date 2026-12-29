// Cars hitting cars: shoves, spins, rolling over, and going through or over the
// barriers. Pure logic, no drawing, so it can be tested on its own.
//
// Each car is as long and as wide as it is drawn (touch() in shape.js), so no two are drawn part-way inside each other.
// A hit pushes along the line of contact and turns both cars, depending on where it lands and what they weigh.

import { flatten, weight } from './size.js';
import { BIKES, touch } from './shape.js';
import { further } from './jump.js';
import { drop } from './tricks.js';

export const HIT = {
  apart: 1, // the most two cars are moved apart in one step: one that comes down on another slides off it, it does not jump. More than anything pulls them together (the narrowing of the road in step(), say)
  blink: 0.2, // a car that has just been put back goes on blinking while it is inside another, and others still pass through it
  bounce: 0.3, rub: 0.22, spinR2: 2.6, // how springy, how much sides drag, resistance to turning
  ram: 1.35, // a car on turbo hits as if it were this much heavier
  guarded: 2.2, // and one with a shield up, this much
  you: 1.15, // you are a little harder to roll than the others
  flip: 13, // how hard a side hit has to be to roll a car over
  bike: 0.7, down: 1.6, lie: 1.4, // a motorbike goes down this much more easily, lies on its side for this long, and this far over
  splat: 0.75, drop: 1.5, // how long a rider who did not make the jump sticks to what he hit, and falls when there is nothing below him
  stray: 5, // this far outside the barrier, past the side of the way back from open ground say, and you are put back on the road
  over: 1.7, // this high above the road and the barrier no longer stops you
  push: 7, fence: 9, tyres: 12, wall: 24, // speed into a barrier, just after a hit, that takes you through it (or over a wall)
};
// By car: Trax, Mustwang, Le Mental, Stag, Scorpion, Juggernaut, Bonecrusher, Stonx, Neon, The Cops, Vicious, Apex, and the motorbikes Triple, Roost, Holeshot, Scrub, Kicker, Berm, Pinned, Hush, Podium and Blackout
export const MASS = [1, 1.1, 0.95, 1, 0.82, 1.4, 1.38, 1, 0.92, 1.12, 0.96, 0.8, 0.62, 0.66, 0.7, 0.66, 0.64, 0.58, 0.68, 0.7, 0.7, 0.66];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

// How a rider comes off, by what went wrong: over a front or a back flip, in the middle of another trick, down far too hard, hit by somebody, into the far side of a gap, or down it.
// Each is a kind of fall in ragdoll.js, which only draws them: a fall takes as long and slides as far whichever it is. Never one of the last two again
export const FALLS = { front: ['bars', 'dart', 'ball', 'skip'], back: ['rocket', 'skip', 'towed', 'cartwheel'], trick: ['towed', 'runner', 'rocket', 'cartwheel', 'bars'], hard: ['dart', 'bars', 'skip', 'ball', 'runner'], hit: ['cartwheel', 'ball', 'runner', 'bars', 'towed', 'rocket'], splat: ['splat'], gap: ['flap'] };
export const SPILLS = ['bars', 'towed', 'cartwheel', 'dart', 'skip', 'runner', 'rocket', 'ball', 'flap', 'splat'];
function comeOff(c, why, dir, secs, dice = Math.random) {
  const all = FALLS[why], can = all.filter((k) => !(c.spilt || []).includes(k)), kind = (can.length ? can : all)[Math.floor(dice() * (can.length || all.length))]; c.spilt = [kind, ...(c.spilt || [])].slice(0, 2);
  c.spill = SPILLS.indexOf(kind); c.flipDir = dir; c.flipN = 1; c.flipT = c.flipL = secs; c.boost = 0; c.spin = c.whirl = 0; drop(c);
}
// Did not make the jump. Into the far side: he sticks to it for a moment, like a fly, and is then put back. True if he has only just hit it
export function smack(c) {
  if (!BIKES.has(c.style) || c.smack || c.far) return false; comeOff(c, 'splat', c.id % 2 ? 1 : -1, HIT.splat); c.smack = HIT.splat; c.landed = Math.max(c.landed, 16); c.hit = Math.max(c.hit, 8); c.vx *= -0.08; c.vz *= -0.08; c.vy = 1; c.air = true; return true;
}
// Down the gap, or off the edge: there is nothing under him
export function plummet(c) { if (BIKES.has(c.style) && !c.flipT && !c.far && !c.sunk) comeOff(c, 'gap', c.id % 2 ? 1 : -1, HIT.drop); }

export const fresh = () => ({ spill: 0, smack: 0, twist: 0, daze: 0, roll: 0, flipT: 0, flipL: 1, flipDir: 1, flipN: 1, firm: 0, knock: 0, knockBy: -1, out: 0, spared: 0, loose: -1, over: 0, airT: 0, flow: 0, sweet: 0, vault: 0, met: -1, metV: 0, metT: 0 });
// over: flying outside the barrier. airT: how long it has been in the air. flow: perfect landings in a row. sweet: the same number, just after one, for the sound and the picture.
// twist: extra turning from a hit. daze: seconds of poor grip. flipT: seconds of rolling left, of flipL.
// firm: seconds before it can roll again. spared: seconds before it can go through a barrier again. knock: seconds since-a-hit window. out: seconds spent beyond the barrier.
// loose: the last sample of open ground, until it is on the road again.
// vault: seconds left of going straight up, so a car knocked over a wall clears the top of it and does not pass through it.
export function settle(c) { c.smack = c.twist = c.daze = c.roll = c.flipT = c.knock = c.out = c.over = c.airT = c.flow = c.vault = c.metT = 0; drop(c); c.knockBy = c.loose = -1; }

// A shield takes the hit instead.
function blocked(c) { if (c.shield > 0) { c.shield = 0; c.guard = 0.7; c.popped = true; } return c.guard > 0; }

export { blocked as shielded };

export const firmFor = (c) => (BIKES.has(c.style) ? 5 : 7); // how long after a fall before it can fall again
// why: what went wrong, for a motorbike. See FALLS
export function rollOver(c, dir, power, by = -1, why = 'hit') {
  if (c.firm > 0 || c.flipT > 0 || c.out > 0 || blocked(c)) return false;
  if (BIKES.has(c.style)) { comeOff(c, why, dir, HIT.down); c.firm = c.flipL + firmFor(c); c.flipped = { by }; return true; } // a motorbike does not roll: it goes down on its side and slides, its rider comes off, and then he gets back on
  c.vy = Math.max(c.vy, 0) + clamp(4.6 + power * 0.22, 5, 9.5); c.air = true; c.flipDir = dir; c.flipN = power > 19 ? 2 : 1;
  c.flipT = c.flipL = (2 * c.vy) / 24 + 0.22; c.firm = c.flipL + firmFor(c); c.boost = 0; c.spin = c.whirl = 0; c.flipped = { by }; return true;
}

// Two cars that touch are moved apart. Returns where they touch and what they weigh, or null: they do not touch, one is off the course or well above
// the other, or one has just been put back and is driven through
function part(p, q, held) {
  if ((p.far && q.far) || p.out > 0 || q.out > 0) return null;
  const far = 4 * Math.max(2, p.size + q.size); if (Math.abs(p.x - q.x) > far || Math.abs(p.z - q.z) > far || Math.abs(p.y - q.y) > 1.7) return null;
  const ghost = p.invuln > 0 || q.invuln > 0, ending = (c) => c.invuln > 0 && c.invuln < HIT.blink; if (ghost && !ending(p) && !ending(q)) return null;
  const hit = touch(p, q); if (!hit) return null; if (ghost) { for (const c of [p, q]) if (ending(c)) c.invuln = HIT.blink; return null; }
  const [nx, nz, deep] = hit, mp = (MASS[p.style] || 1) * weight(p), mq = (MASS[q.style] || 1) * weight(q), d = Math.min(deep, HIT.apart);
  const fp = !!held && held.has(p), fq = !!held && held.has(q), sp = fp === fq ? mq / (mp + mq) : fp ? 0 : 1; // the lighter car gives way more, and one a wall is holding not at all
  p.x -= nx * d * sp; p.z -= nz * d * sp; q.x += nx * d * (1 - sp); q.z += nz * d * (1 - sp); return [hit, mp, mq];
}
// The same once more at the end of a step, when a conveyor, a ball or a wall has moved cars since: only moved apart. held: the cars a wall or something
// solid has just put back, which stay where they are, so the other one is what moves
export function apart(cars, held) { for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) part(cars[a], cars[b], held); }

// Every pair of cars that touch. Returns nothing: the cars are moved and marked.
export function collide(cars) {
  for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) {
    const p = cars[a], q = cars[b], met = part(p, q); if (!met) continue;
    const [[nx, nz, , cx, cz], mp, mq] = met;
    const px = cx - p.x, pz = cz - p.z, qx = cx - q.x, qz = cz - q.z, wp = p.yaw + p.twist, wq = q.yaw + q.twist;
    const rvx = p.vx - pz * wp - (q.vx - qz * wq), rvz = p.vz + px * wp - (q.vz + qx * wq), rel = rvx * nx + rvz * nz; if (rel <= 0) continue;
    if (p.far || q.far) { const [me, it] = p.far ? [q, p] : [p, q]; if (me.metT > 0 && me.met === it.id && rel < me.metV) continue; me.met = it.id; me.metV = rel; me.metT = 0.4; } // a friend's car carries on as before until they have heard of the crash, so it would be hit again at every step
    for (const [o, c] of [[p, q], [q, p]]) if (rel > 2 && o.size > c.size * 1.9 && !blocked(c)) flatten(c, o);
    const Mp = mp * (p.boost > 0 ? HIT.ram : 1) * (p.shield > 0 ? HIT.guarded : 1), Mq = mq * (q.boost > 0 ? HIT.ram : 1) * (q.shield > 0 ? HIT.guarded : 1), Ip = Mp * HIT.spinR2, Iq = Mq * HIT.spinR2, cp = px * nz - pz * nx, cq = qx * nz - qz * nx;
    const j = ((1 + HIT.bounce) * rel) / (1 / Mp + 1 / Mq + (cp * cp) / Ip + (cq * cq) / Iq);
    const tx = -nz, tz = nx, slide = rvx * tx + rvz * tz, f = clamp(slide / (1 / Mp + 1 / Mq), -j * HIT.rub, j * HIT.rub), jx = nx * j + tx * f, jz = nz * j + tz * f;
    p.vx -= jx / Mp; p.vz -= jz / Mp; q.vx += jx / Mq; q.vz += jz / Mq;
    p.twist = clamp(p.twist - (px * jz - pz * jx) / Ip, -4.2, 4.2); q.twist = clamp(q.twist + (qx * jz - qz * jx) / Iq, -4.2, 4.2);
    if (rel < 3) continue;
    for (const [c, o, m, s] of [[p, q, Mp, -1], [q, p, Mq, 1]]) {
      const push = j / m, across = (-nx * Math.sin(c.h) + nz * Math.cos(c.h)) * s; // which way it was pushed, seen from the car
      if (rel >= c.hit) { c.hit = rel; c.by = o.id; } // by: who hit you, for the callouts
      c.daze = Math.max(c.daze, Math.min(0.55, push * 0.035)); if (push > HIT.push) { c.knock = 0.8; c.knockBy = o.id; }
      if (push * (0.3 + 0.7 * Math.abs(across)) > HIT.flip * (c.id ? 1 : HIT.you) * (BIKES.has(c.style) ? HIT.bike : 1)) rollOver(c, Math.sign(across) || 1, push, o.id);
    }
  }
}

// Counts everything down. Returns true while the car is rolling, when nobody is driving it.
export function tumble(c, dt) {
  c.firm = Math.max(0, c.firm - dt); c.metT = Math.max(0, c.metT - dt); c.spared = Math.max(0, c.spared - dt); c.daze = Math.max(0, c.daze - dt); c.knock = Math.max(0, c.knock - dt); c.twist *= Math.exp(-(c.air ? 1.2 : 4.5) * dt); if (Math.abs(c.twist) < 0.01) c.twist = 0;
  if (c.flipT <= 0) return false;
  c.flipT = Math.max(0, c.flipT - dt); c.roll = rolled(c); return true;
}
// How far over it is, part-way through a roll
export function rolled(c) { const k = 1 - c.flipT / c.flipL; if (BIKES.has(c.style)) return c.flipT > 0 ? c.flipDir * HIT.lie * Math.min(1, k * 6, (1 - k) * 4) : 0; return c.flipT > 0 ? c.flipDir * c.flipN * TAU * (k * 0.8 + 0.2 * k * k * (3 - 2 * k)) : 0; }

// Open ground ends at a gateway. You have only missed it once you cross its line, so
// until then a car well off to one side still counts as being on the open ground.
export function gateway(T, c, i) {
  const { n } = T; if (i >= n) { c.loose = -1; return i; }
  if (T.wild[i]) { c.loose = i; return i; }
  if (c.loose < 0) return i;
  if ((i - c.loose + n) % n > 60) { c.loose = -1; return i; } // went back the way it came
  let e = c.loose; while (T.wild[e]) e = (e + 1) % n;
  const past = (c.x - T.x[e]) * T.tx[e] + (c.z - T.z[e]) * T.tz[e], lat = (c.x - T.x[i]) * T.nx[i] + (c.z - T.z[i]) * T.nz[i];
  if (Math.abs(lat) <= T.limit[i]) { if (past >= 0) c.loose = -1; return i; }
  return past < 0.5 ? (e - 1 + n) % n : i;
}
// Too far outside the road to find its own way back: past the side of the way in from open ground, say. Where to put it back, or -1 if it is not that far out
export function strayed(T, c, i, over) {
  if (over < HIT.stray) return -1;
  let e = i; if (c.loose >= 0) { e = c.loose; while (T.wild[e]) e = (e + 1) % T.n; }
  let back = T.next(e, 3), gap = -1; for (let k = 0; k < 40 && gap < 0; k++) if (T.gap[T.next(e, k)]) gap = T.next(e, k);
  if (gap >= 0) { // a ramp needs a run-up
    const J = T.jumpOf[gap], key = `${c.lap} jump ${J?.lip}`; c.tries = c.tried === key ? c.tries + 1 : 1; c.tried = key; // counted with falls into the gap, see respawn in sim.js
    if (J && c.tries > 3) back = T.next(J.land, 8); // three misses in a lap and you are let past
    else { back = T.next(e, -34); for (let k = 0; k < 60 && !T.clear[back]; k++) back = T.next(back, -1); }
  }
  return back;
}
// Where to put a car back that flew off the road: a little before the last safe place, with a run-up if a jump comes next. After three goes at the same place it is let past
export function rerun(T, c) {
  const { n } = T; let i = c.safe;
  if (i >= n) { // on a side road: the same run-up at its jump, and after three goes back to the main road where it began
    const B = T.branches[T.path[i]], key = `${c.lap} ${B.id}`; c.tries = c.tried === key ? c.tries + 1 : 1; c.tried = key; if (c.tries > 3) { if (c.route !== null) c.route = -1; return (B.from + 34) % n; }
    for (let k = 0; k < 44; k++) { const q = T.next(i, k); if (q < n) break; if (T.gap[q]) { i = T.next(T.jumpOf[q].lip, -40); break; } } for (let k = 0; k < 60 && i < n && !T.clear[i]; k++) i = T.next(i, -1); return i;
  }
  const key = `${c.lap} rerun ${Math.round(T.prog(i) / 60)}`; c.tries = c.tried === key ? c.tries + 1 : 1; c.tried = key;
  let gap = -1; for (let k = 0; k < 44 && gap < 0; k++) if (T.gap[T.next(i, k)]) gap = T.next(i, k);
  if (c.tries > 3) i = gap >= 0 ? T.next(T.jumpOf[gap].land, 10) : T.next(i, 45); else i = gap >= 0 ? T.next(T.jumpOf[gap].lip, -40 - further(T, T.jumpOf[gap])) : T.next(i, -12);
  for (let k = 0; k < 60 && !T.clear[i]; k++) i = T.next(i, c.tries > 3 ? 1 : -1); return T.gap[i] ? T.next(T.jumpOf[i].land, 10) : i; // only just over a jump: never back into it
}

// Going into a barrier at speed vn (outwards, on this side). True if it gives way.
export function breach(T, c, side, vn, ground) {
  const kind = T.edge[c.i], hurt = c.knock > 0 || c.flipT > 0, need = HIT[kind]; if (!need || !hurt || T.closed[c.i] || T.free[c.i] & (side < 0 ? 1 : 2) || T.map.bounce || c.guard > 0 || c.spared > 0) return false;
  if (vn < need && !(kind === 'wall' && c.flipT > 0 && c.y > ground + 1.4 && vn > 4)) return false;
  c.out = 0.001; c.spared = 9; c.air = true; drop(c); c.vy = Math.max(c.vy, kind === 'wall' ? 10 : 4); c.vault = kind === 'wall' ? 0.2 : 0; c.broke = { i: c.i, side, kind, v: vn, by: c.knockBy }; // a fence or a row of tyres breaks (see breaks.js), a wall has to be cleared
  if (c.flipT <= 0) { c.flipDir = side * (Math.cos(c.h) * T.tx[c.i] + Math.sin(c.h) * T.tz[c.i] < 0 ? -1 : 1); c.flipN = 1; c.flipT = c.flipL = 0.95; c.spill = SPILLS.indexOf('cartwheel'); }
  c.vx *= 0.8; c.vz *= 0.8; return true;
}

// Beyond the barrier: fly, bounce and slide. True when it is time to be put back.
export function thrown(T, c, dt) {
  c.out += dt; tumble(c, dt); c.h += c.twist * dt; c.vy -= 24 * dt; if (c.vault > 0) c.vault -= dt; else { c.x += c.vx * dt; c.z += c.vz * dt; } c.y += c.vy * dt; c.speed = c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h); c.slip = 0;
  const under = T.dry ? T.under(c.x, c.z, c.y) : null, ground = T.dry ? (under ? under.y : -Infinity) : T.groundAt ? T.groundAt(c.x, c.z) : T.y[c.i];
  if (under?.pool && c.y <= ground) { c.dunk = { x: c.x, y: under.y, z: c.z }; return true; }
  if (c.y < ground) {
    if (ground > c.y + 2) { c.vx *= -0.3; c.vz *= -0.3; } // a cliff
    c.y = ground; if (c.vy < -4) { c.landed = Math.max(c.landed, -c.vy); c.vy *= -0.32; c.vx *= 0.72; c.vz *= 0.72; } else { c.vy = 0; const k = Math.exp(-2.6 * dt); c.vx *= k; c.vz *= k; }
  }
  return c.out > 1.7 || c.y < (T.dry ? T.deep : -0.4);
}
