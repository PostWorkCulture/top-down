// Riding round the island: no road to keep to, no laps, nobody to beat. The same bikes and cars, handling and tricks as in a race, on ground
// that can go any way. Pure logic, no drawing. Roam stands in for Race (sim.js), so the camera, the sounds and the display need not know.
import { PACE, SURF, TUNE, DRIVERS, DOTS, makeCar } from '../sim.js';
import { sink } from '../shape.js';
import { feel, sized, big } from '../size.js';
import { handling } from '../stats.js';
import { rollOver, settle, tumble } from '../crash.js';
import { drop, stunt, touchdown } from '../tricks.js';
import { CRATER, PIPE, W, raw, clamp } from './land.js';
import { RAMP, STEP } from './world.js';
import { TREE } from './square.js';
import { YARD } from './jumps.js';
import { Crew } from './crew.js';

export const RIDE = {
  climb: 0.6, // how much of gravity you feel on a hill: more than on a track, so a mountain is worth riding down
  over: 0.32, flatOver: 1.1, // how quickly speed above your best fades away: slowly down a hill, faster on the flat
  travel: 0.3, // how far the wheels can drop before you count as flying
  smooth: 11, hard: 15, // how hard you can come down for a perfect landing, and before it costs you speed
  fall: 66, // and before you fall off
  deep: -1.5, // water you cannot ride through
};
// The jump button. up: how fast a tap throws you up, and more: what each second of holding it adds, for at most `hold` seconds. late: you can still press it this long after
// leaving a lip, and early: this long before you land. slope: how much less of it you get when the ground is already throwing you up, or the big gaps would all be easy, and from `full` on that much less
export const JUMP = { up: 11, more: 34, hold: 0.22, late: 0.1, early: 0.14, slope: 0.6, full: 20 };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;

// What tricks.js needs to know about a track, for a place without one
export const skyOf = (w) => ({ n: 1, step: 1, x: [0], z: [0], y: [0], k: [0], gap: [0], wild: [1], apron: [0], free: [0], limit: [99], pop: [0], next: () => 0, lay: (x, z) => w.floor(x, z, 1e6), high: () => 0, under: (x, z, y) => ({ y: w.floor(x, z, y) }) });

// How a surface is called, for its grip, the dust and the tracks behind the wheels
export function surfaceAt(w, x, z, y) {
  if (w.on === 'bridge') return 'tarmac'; const B = w.on; if (B) return B.k === 'ramp' || B.k === 'pier' ? 'loam' : 'tarmac';
  if (y < -0.25) return 'water'; w.height(x, z); if (w.road === 'track') return 'loam'; if (w.road) return 'tarmac'; if (w.firm > 0.5) return 'sand'; /* a sand jump, however high it is */ if (w.worn > 0.5) return W.snow > 0.5 ? 'snow' : 'loam';
  if (W.snow > 0.5) return 'snow'; if (W.beach > 0.5 && y < 8) return 'sand'; if (W.desert > 0.5) return W.dune > 0.2 ? 'sand' : 'dirt'; if (W.volcano > 0.5 || W.quarry > 0.5) return 'dirt'; return 'lawn';
}

export function step(w, sky, c, input, dt, traffic, mods = null) {
  if (c.size !== 1 || c.sizeT > 0 || c.spare > 0) sized(c, dt); if (tumble(c, dt)) input = { ...input, steer: 0, throttle: 0, brake: false };
  const cs = Math.cos(c.h), sn = Math.sin(c.h); let vf = c.vx * cs + c.vz * sn, vl = -c.vx * sn + c.vz * cs;
  const surf = SURF[c.surf], H = handling(c.style, true), [quick, hold, pull, fast] = feel(c), rough = Math.min(1, H.rough + (mods?.rough || 0));
  const top = TUNE.maxSpeed * H.top * fast * (surf.speed < 1 ? surf.speed + (1 - surf.speed) * Math.max(big(c), rough) : surf.speed) + (c.boost > 0 ? TUNE.boostSpeed * H.boost * (c.zoom > 0 ? TUNE.zoom : 1) : 0) + TUNE.straight * c.run;
  const resp = input.response || 14, back = Math.abs(input.steer) < Math.abs(c.steer) || input.steer * c.steer < 0;
  c.steer += (input.steer - c.steer) * Math.min(1, dt * (back ? Math.max(resp, 10) : resp)); c.invuln = Math.max(0, c.invuln - dt);
  if (!c.air) {
    c.aim = null; const turning = Math.abs(input.steer) > 0.5 && vf > 13;
    c.run = clamp(c.run + (Math.abs(c.yaw) < 0.4 && input.throttle > 0.5 && !input.brake && vf > 24 ? 0.75 : -1.8) * dt, 0, 1);
    c.drift = clamp(c.drift + (turning ? 2.1 : -3.2) * dt, 0, 1);
    const target = (c.daze > 0 ? 0.55 : 1) * c.steer * quick * (TUNE.turn + TUNE.driftTurn * c.drift) * clamp(vf / 9, -0.6, 1); c.yaw += (target - c.yaw) * Math.min(1, dt * 11);
    const grip = (c.daze > 0 ? 0.38 : 1) * (surf.grip < 1 ? surf.grip + (1 - surf.grip) * rough : surf.grip) * H.grip * hold * (TUNE.grip + (TUNE.driftGrip - TUNE.grip) * c.drift), before = Math.abs(vl);
    vl *= Math.exp(-grip * dt); vf += (before - Math.abs(vl)) * 0.42; const e = 1.4, gf = clamp((w.floor(c.x + cs * e, c.z + sn * e, c.y + 1) - w.floor(c.x - cs * e, c.z - sn * e, c.y + 1)) / (2 * e), -1.6, 1.6), gs = clamp((w.floor(c.x - sn * e, c.z + cs * e, c.y + 0.6) - w.floor(c.x + sn * e, c.z - cs * e, c.y + 0.6)) / (2 * e), -1.6, 1.6); c.rise = gf; c.side = gs;
    if (input.throttle < 0.1 && !input.brake) vf -= vf * 0.55 * dt;
    if (input.brake) vf -= (vf > 0 ? 34 : vf > -7 ? 16 : 0) * dt; else if (vf < top) vf += (TUNE.engine * H.engine * pull * (1 - (Math.max(0, vf) / top) ** 2) + (c.boost > 0 ? TUNE.boostPush * H.boost : 0) + 6 * c.run) * input.throttle * dt;
    if (vf > top) vf -= (vf - top) * (gf < -0.06 ? RIDE.over : RIDE.flatOver) * dt; if (c.flipT > 0) vf -= vf * 1.2 * dt;
    const pull2 = TUNE.gravity * RIDE.climb; vf -= pull2 * gf * dt; if (Math.abs(gs) > 0.12) vl -= pull2 * 0.8 * (gs - Math.sign(gs) * 0.12) * dt; // a gentle side slope does not pull you down it
  } else { c.yaw += (c.steer * 0.7 - c.yaw) * Math.min(1, dt * 3); if (c.aim !== null) c.h = wrap(c.h + wrap(c.aim - c.h) * Math.min(1, dt * 4.5)); }
  c.boost = Math.max(0, c.boost - dt); c.zoom = c.boost > 0 ? Math.max(0, c.zoom - dt) : 0; c.h = wrap(c.h + (c.yaw + c.twist) * dt); c.slip = c.air ? 0 : vl;
  const c2 = Math.cos(c.h), s2 = Math.sin(c.h), was = c.y, x0 = c.x, z0 = c.z;
  if (c.air) {
    c.airT += dt; stunt(sky, c, input.trick || 0, dt, input.turn || 0, input.keep || 0);
    if (c.arc) { const k = Math.min(1, dt * 2.5), J = c.arc, off = (c.z - J.z) * J.c - (c.x - J.x) * J.sn, side = -c.vx * J.sn + c.vz * J.c, want = clamp(-off * 0.7, -4.5, 4.5), fix = (want - side) * k; c.vx -= J.sn * fix; c.vz += J.c * fix; } // off a big ramp: eased back over the line of the jump, so that a clean take-off comes down on the landing
    if (c.pipe && c.z > PIPE.z0 + 4 && c.z < PIPE.z1 - 4) {
      const a = c.x - PIPE.x, s = Math.sign(a) || c.pipe;
      if (Math.abs(a) > PIPE.flat + 4.5 && c.vx * s > -2.4) c.vx += (-s * 3.4 - c.vx) * Math.min(1, dt * 6); // launched off a half-pipe wall: arcs back down onto the transition inside the pipe
    }
  } else { c.vx = vf * cs - vl * sn; c.vz = vf * sn + vl * cs; }
  const inPipe = c.z > PIPE.z0 - 8 && c.z < PIPE.z1 + 8 && Math.abs(c.x - PIPE.x) < PIPE.edge + 2.4;
  leap(c, !!input.use, dt, mods?.hop || 1, inPipe);
  // Half-pipe vert coping: riding up either wall to the lip pops you vertically into the air and arcs you back onto the transition inside the pipe
  if (!c.air && c.z > PIPE.z0 + 8 && c.z < PIPE.z1 - 12 && !(c.flipT > 0)) {
    const a = c.x - PIPE.x, s = Math.sign(a), vOut = c.vx * s, sp = hyp(c.vx, c.vz);
    if (Math.abs(a) >= PIPE.lip && Math.abs(a) <= PIPE.edge + 0.4 && vOut > 2.2 && sp > 11) {
      const upV = clamp(14.2 + vOut * 0.48 + Math.max(0, c.vy) * 0.25 + (c.boost > 0 ? 2.2 : 0), 15.2, 24);
      c.vx = -s * clamp(3.4 + vOut * 0.16, 3.4, 5.6);
      if (Math.abs(c.vz) > 21) c.vz *= 0.78;
      c.vy = upV; c.air = true; c.airT = 0; c.pipe = s;
      c.aim = Math.atan2(c.vz, c.vx); c.from = { x: c.x, z: c.z, y: c.y };
    }
  }
  c.x += c.vx * dt; c.z += c.vz * dt;

  // A cliff is a wall: a slope steeper than about 60 degrees stops you, on the ground and in the air
  { const g = w.ground(c.x, c.z), lip = Math.max(was, c.y), up = Math.max(0.45, hyp(c.x - x0, c.z - z0) * (inPipe ? 2.5 : 1.75)); if (g > lip + up && !(w.floor(x0, z0, was + 0.5) > w.ground(x0, z0) + 0.5)) { const e = 1.3, gx = w.ground(x0 + e, z0) - w.ground(x0 - e, z0), gz = w.ground(x0, z0 + e) - w.ground(x0, z0 - e); let l = hyp(gx, gz), nx = -gx / (l || 1), nz = -gz / (l || 1); if (l < 0.4) { l = hyp(c.vx, c.vz) || 1; nx = -c.vx / l; nz = -c.vz / l; } c.x = x0; c.z = z0; push(c, [nx, nz, 0.02], dt, 0, 0); } }
  // Buildings, ramps from the side, trees, parked and moving traffic
  bump(w, c, traffic, dt);
  c.speed = c.vx * c2 + c.vz * s2; const v = hyp(c.vx, c.vz);

  // Up and down. A weight that falls freely, held up by whatever is under it: on the ground for as long as the wheels can reach it
  const ground = w.floor(c.x, c.z, Math.max(was, c.y) + (c.air ? 0 : 0.4)), on = w.on; c.under = on; let vy = c.vy - TUNE.gravity * dt, y = c.y + vy * dt;
  if (y <= ground) {
    const going = (ground - w.floor(c.x - c.vx * 0.012, c.z - c.vz * 0.012, ground + 0.5)) / 0.012 * (w.on === on || (on !== 'bridge' && Math.abs(ground - was) < 0.5) ? 1 : 0), slope = v > 1 ? clamp(going / v, -3, 3) : 0; let rise = slope * v; // how fast the ground itself goes up or down the way you are going. The edge of a bridge is a kerb, not a ramp: you are up on it, and not thrown into the sky
    if (!inPipe && (c.air ? slope > 0.95 : slope > 1.4 && v > 14)) { rise = Math.min(rise, 7); c.vx *= 0.35; c.vz *= 0.35; c.hit = Math.max(c.hit, v * 0.5); } // flown into the side of a hill, or ridden into the side of a ramp: that is a wall, and it does not throw you into the sky
    if (c.air) land(w, sky, c, rise, vy, v, mods, inPipe);
    vy = rise; y = ground; c.gap = 0;
  } else c.gap = y - ground;
  if (!c.air && c.gap > RIDE.travel && v > 6) { c.air = true; c.airT = 0; c.aim = Math.atan2(c.vz, c.vx); c.from = { x: c.x, z: c.z, y: c.y }; }
  else if (!c.air && c.gap > 0 && v <= 6) { if (c.gap > 1) c.air = true; else y = ground; }
  c.y = y; c.vy = vy;
  // Which way up it is
  if (!c.air) {
    const steep = Math.abs(c.rise) < 2.2 ? Math.atan(c.rise) : 0; c.pitch += (steep - c.pitch) * Math.min(1, dt * 14); c.tilt += (Math.atan(clamp(c.side, -1, 1)) - c.tilt) * Math.min(1, dt * 12);
    c.look = (c.look || 0) - dt; if (c.look <= 0 || !c.surf) { c.look = 0.06; w.on = on; c.surf = surfaceAt(w, c.x, c.z, c.y); }
  } else { c.pitch += (clamp(Math.atan2(c.vy, Math.max(20, v)) * 0.85, -0.55, 0.65) - c.pitch) * Math.min(1, dt * 5); c.tilt += -c.tilt * Math.min(1, dt * 7); }
  c.moved = hyp(c.x - x0, c.z - z0);
}

// The jump button. It counts when it goes down, once, and holding it goes higher
function leap(c, held, dt, mult = 1, inPipe = false) {
  c.asked = held && !c.pressed ? JUMP.early : Math.max(0, (c.asked || 0) - dt); c.pressed = held; if (c.flipT > 0) { c.asked = c.lift = 0; return; }
  if (c.asked > 0 && !c.sprung && (!c.air || c.airT < JUMP.late)) {
    c.weak = (1 - JUMP.slope * clamp(c.vy / JUMP.full, 0, 1)) * mult; c.vy = Math.max(c.vy, c.vy * 0.3) + JUMP.up * c.weak; c.asked = 0; c.lift = JUMP.hold; c.sprung = true; c.leapt = true; c.pitch += 0.14;
    if (inPipe) { const a = c.x - PIPE.x, s = Math.sign(a); if (Math.abs(a) > PIPE.flat && c.vx * s > 1.5) { c.vx = -s * clamp(c.vx * s * 0.25, 2, 4.8); c.pipe = s; } }
    if (!c.air) { c.air = true; c.airT = 0; c.aim = Math.atan2(c.vz, c.vx); if (Math.hypot(c.vx, c.vz) < 3) c.aim = null; c.from = { x: c.x, z: c.z, y: c.y }; }
  } else if (c.lift > 0) { if (c.air && held) { const t = Math.min(dt, c.lift); c.vy += JUMP.more * c.weak * t; c.lift -= t; } else c.lift = 0; }
}

function land(w, sky, c, rise, vy, v, mods = null, inPipe = false) {
  const a = inPipe ? c.x - PIPE.x : 0, onWall = inPipe && Math.abs(a) > PIPE.flat * 0.7 && Math.abs(a) < PIPE.edge + 1;
  const hard = Math.max(0, rise - vy) * (onWall ? 0.42 : 1), H = handling(c.style, true), soak = H.soak + (mods?.soak || 0), bMult = mods?.boost || 1, down = onWall || rise < -v * 0.12; c.landed = Math.max(c.landed, Math.min(hard, 34)); const long = c.airT; c.air = c.sprung = false; c.lift = 0; c.crash = false; c.fluffed = false; c.sweet = 0; c.pipe = 0;
  c.hardness = hard; c.wasLong = long; if (c.trick || c.did || c.bank || c.loop || c.loopV || c.loops) c.tricked = touchdown(sky, c, 0, true, true);
  if (c.fluffed) c.flow = 0;
  else if (long > 0.45 && hard < RIDE.smooth + soak && down && !(c.flipT > 0)) { // down a slope at its own angle: a push, and a boost that grows with each one in a row
    c.flow++; c.sweet = c.flow; const k = Math.min(1, long / 1.6); if (!onWall) { c.vx += (c.vx / (v || 1)) * 5 * k; c.vz += (c.vz / (v || 1)) * 5 * k; } c.boost = Math.max(c.boost, (0.35 + 0.55 * k + 0.2 * Math.min(2, c.flow - 1)) * bMult);
  } else if (hard > RIDE.hard + soak) { const k = 1 - clamp((hard - RIDE.hard - soak) * 0.011, 0, 0.35); c.vx *= k; c.vz *= k; c.flow = 0; if (hard > RIDE.fall + soak && rollOver(c, c.steer < 0 ? -1 : 1, 8, -1, 'hard')) { c.crash = true; c.vx *= 0.6; c.vz *= 0.6; } }
  c.airT = 0; c.arc = null;
  if (onWall && !(c.flipT > 0)) {
    const s = Math.sign(a), u = clamp((Math.abs(a) - PIPE.flat) / (PIPE.edge - PIPE.flat), 0, 1);
    const pump = clamp(Math.abs(vy) * (0.58 + 0.36 * u) + (c.boost > 0 ? 3.5 : 0), 10, 21.5);
    if (-c.vx * s < pump) c.vx = -s * pump; // landing on the curved pipe transition channels your landing boost across to the opposite wall
    if (Math.abs(c.vz) > 22) c.vz *= 0.82;
    c.h = Math.atan2(c.vz, c.vx);
  }
}

const T2 = { r: 0, x: 0, z: 0 }, spot = (l, k) => l[k] * 4096 + l[k + 1]; // a trunk, and where it stands as one number
function bump(w, c, traffic, dt) {
  const l = w.near48(c.x, c.z);
  for (let k = 0; k < l.length; k++) {
    const Q = l[k]; if (c.y > Q.y1 - 0.05 || c.y + 1.7 < Q.y0) continue; const reach = 4, dx = c.x - Q.x, dz = c.z - Q.z, d = dx * Q.c + dz * Q.sn, a = dz * Q.c - dx * Q.sn; if (Math.abs(d) > Q.l / 2 + reach || Math.abs(a) > Q.w / 2 + reach) continue;
    const t = Q.top(clamp(d, -Q.l / 2 + 0.05, Q.l / 2 - 0.05), clamp(a, -Q.w / 2 + 0.05, Q.w / 2 - 0.05)); if (c.y > t - STEP) continue; // up on it, or low enough here to ride on to
    if (Q.k === 'ramp') { const hw = Q.w / 2; if (d < 0.5 - Q.l / 2 && Math.abs(a) < hw + 0.6) continue; /* its foot is where the ground ends, however steep the hill */ const nose = c.x + Math.cos(c.h) * 2.4, tail = c.z + Math.sin(c.h) * 2.4, d2 = (nose - Q.x) * Q.c + (tail - Q.z) * Q.sn; if (Q.top(clamp(d2, -Q.l / 2, Q.l / 2), 0) < c.y + STEP && Math.abs(a) < hw) continue; }
    const p = sink(Q.S, c); if (p) push(c, p, dt, 0, 0);
  }
  const trees = w.trunks?.(c.x, c.z); if (trees) for (let k = 0; k < trees.length; k += TREE) { const dx = trees[k] - c.x, dz = trees[k + 1] - c.z; if (dx * dx + dz * dz > 20 || c.y > trees[k + 2] + 4.4 || c.y < trees[k + 2] - 4) continue; T2.x = trees[k]; T2.z = trees[k + 1]; T2.r = trees[k + 3]; const p = sink(T2, c); if (!p || w.down.has(spot(trees, k))) continue; if (trees[k + 4]) { const v = hyp(c.vx, c.vz) || 1, e = v > 3 ? [c.vx / v, c.vz / v] : [-p[0], -p[1]], big = trees[k + 4] === 2; w.down.set(spot(trees, k), e); if (big) { c.vx *= 0.94; c.vz *= 0.94; } (c.felled ||= []).push({ type: 'felled', x: trees[k], z: trees[k + 1], y: trees[k + 2], id: trees[k + 5], nx: e[0], nz: e[1], v, big }); continue; } /* all trees knock over without throwing you off; only rocks stay solid */ push(c, p, dt, 0, 0); }
  if (traffic) for (const V of traffic.near(c.x, c.z, 16)) { if (c.y > V.y + V.D.h - 0.3 || c.y < V.y - 2.5) continue; V.S.x = V.x; V.S.z = V.z; V.S.c = Math.cos(V.h); V.S.s = -Math.sin(V.h); const p = sink(V.S, c); if (p && c.air && c.vy < -3 && c.y > V.y + V.D.h - 1.7) { c.y = V.y + V.D.h; c.vy = Math.max(8, -c.vy * 0.35); c.landed = Math.max(c.landed, 12); if (c.hop) c.hop.off = V.k; traffic.struck(V, c); } else if (p) { push(c, p, dt, V.vx, V.vz); traffic.struck(V, c); } }
  // The side of a bridge
  const n = w.roads.near(c.x, c.z, w.q); if (n && n.bridge && Math.abs(c.y - n.y) < 1.4 && !c.air) { const over = n.d - (n.R.half - 0.7); if (over > 0 && over < 2.5) { const s = Math.sign(n.lat), nx = -n.R.tz[n.i] * s, nz = n.R.tx[n.i] * s; push(c, [-nx, -nz, over], dt, 0, 0); } }
}
// Out of something solid, and off along its side. mx, mz: how fast it is moving itself
function push(c, [nx, nz, deep], dt, mx, mz) {
  c.x += nx * deep; c.z += nz * deep; const vn = (c.vx - mx) * nx + (c.vz - mz) * nz; if (vn >= 0) return; const tx = -nz, tz = nx, e = Math.sign(Math.cos(c.h) * tx + Math.sin(c.h) * tz) || 1; if (vn > -8) { c.vx += tx * e * 26 * dt; c.vz += tz * e * 26 * dt; }
  const back = 1.04 + 0.26 * clamp((-vn - 4) / 14, 0, 1);
  c.vx -= nx * vn * back; c.vz -= nz * vn * back; if (vn < -3) c.hit = Math.max(c.hit, -vn); if (vn < -29 && !(c.invuln > 0) && rollOver(c, e, 0, -1, 'hit')) { c.vx *= 0.5; c.vz *= 0.5; } /* straight into something at speed: off he comes */
  const turn = wrap(Math.atan2(nx, -nz) - c.h), way = Math.abs(turn) < Math.PI / 2 ? turn : wrap(turn + Math.PI); if (!c.air) c.h = wrap(c.h + way * clamp(-vn * 0.03, 0.03, 0.35));
}

// Sets a rider down on the ground: everything it was doing is over
export function setDown(w, c, x, z, h, speed) {
  settle(c); drop(c); Object.assign(c, { x, z, h, y: w.ground(x, z), vx: Math.cos(h) * speed, vz: Math.sin(h) * speed, vy: 0, yaw: 0, steer: 0, drift: 0, boost: 0, spin: 0, whirl: 0, run: speed > 24 ? 0.5 : 0, air: false, airT: 0, gap: 0, arc: null, pipe: 0, leap: null, hop: null, fell: 0, lost: 0, pitch: 0, tilt: 0, invuln: 0, stuck: 0, rise: 0, side: 0, speed, respawned: 1, look: 0, asked: 0, lift: 0, pressed: true, sprung: false, leapt: false, inWater: false, hx: x, hz: z, held: 0 }); c.surf = surfaceAt(w, x, z, c.y);
}

/* ---------- One rider, the whole island ---------- */
export const TIERS = [[1.35, 'Nice air'], [1.85, 'Wicked jump'], [2.45, 'Big air', 'That was aces'], [3.15, 'Ridiculous effort'], [4.1, 'WTF!']];
export const CLASS = ['', 'Easy', 'Flat out', 'Exact speed', 'Needs a boost', 'Never made'];

const UP = -Math.PI / 2; // you always start facing up the screen
export const SPOT = { near: 6, far: 450 }; // a spawn point: this close to it the button picks it up again, and lost in the water no further away than that, you come back to it

export class Roam {
  constructor(T, w, traffic, { store = globalThis.localStorage, gang = false } = {}) {
    Object.assign(this, { T, w, traffic, sky: skyOf(w), store, laps: 1, solo: true, level: {}, routes: false, turn: 0, duel: null, trial: null, play: null, over: false, time: 0, count: 0, autopilot: false, pick: 0 });
    this.all = this.cars = [makeCar(0), makeCar(1)]; this.all[1].style = this.pick; this.all[1].gone = true; this.pal = this.gang = null; /* the second one is a friend, see together.js. After that come the others, see crew.js. gone: not here just now */ this.news = []; this.trail = []; this.want = null; this.near = null; this.spot = null; this.done = this.load(); this.dress(); this.reset();
    if (gang) { this.gang = new Crew(this, 2); this.all = this.cars = [...this.all, ...this.gang.cars]; }
  }
  /* What the rest of the game asks of a race */
  get player() { return this.cars[0]; } get order() { return this.cars; }
  human(c) { return c.id === 0; } rules() {} alone() {} crew() {} rank() {} progress() { return 0; }
  dress() { const c = this.cars[0]; c.style = this.pick; c.who = 0; c.name = DRIVERS[0].name; c.color = DOTS[c.style]; }
  reset() { const c = this.cars[0], keep = c.x || c.z ? { x: c.x, z: c.z } : null; this.time = 0; this.count = 0; this.over = false; Object.assign(c, makeCar(0)); this.dress(); this.news.length = 0; this.trail.length = 0; this.put(...(keep ? [keep.x, keep.z] : HOME.slice(0, 2)), UP, 0); }

  load() { try { const s = JSON.parse(this.store?.getItem('drift-explore')) || {}; return { jumps: s.jumps && typeof s.jumps === 'object' ? s.jumps : {}, meta: s.meta && typeof s.meta === 'object' ? s.meta : {}, far: +s.far || 0, air: +s.air || 0, tries: +s.tries || 0 }; } catch { return { jumps: {}, meta: {}, far: 0, air: 0, tries: 0 }; } }
  save() { try { this.store?.setItem('drift-explore', JSON.stringify(this.done)); } catch { /* private browsing: lasts until the page closes */ } }
  get made() { return this.w.jumps.filter((J) => this.done.jumps[J.id]).length; }

  // Set down somewhere, on the ground
  put(x, z, h, speed) {
    setDown(this.w, this.player, x, z, h, speed); this.trail.length = 0; this.moved = true;
  }
  // The start of the run-up to a jump, already rolling
  toJump(J, speed = 26) { const run = J.pier ? J.pier - 12 : J.run - 4, x = J.x - J.c * run, z = J.z - J.sn * run; this.put(x, z, J.h, speed); if (J.pier) this.player.y = this.w.floor(x, z, 99); this.want = J; }
  // A spawn point of your own: put down where you are, or picked up if you are on top of it. Down in the air it goes to whatever is below. Gives back whether there was room for one
  plant() {
    const c = this.player, y = this.w.floor(c.x, c.z, c.y + 0.5), S = this.spot; if (S && hyp(c.x - S.x, c.z - S.z) < SPOT.near) { this.spot = null; this.news.push({ type: 'spot' }); return true; }
    const hot = hyp(c.x - CRATER.x, c.z - CRATER.z) < CRATER.hole && y < CRATER.floor + 4; if (y < RIDE.deep || hot) { this.news.push({ type: 'spot', no: true }); return false; }
    this.spot = { x: c.x, z: c.z, y, h: c.h, v: c.air || c.flipT > 0 ? 0 : Math.max(0, c.speed) }; this.news.push({ type: 'spot', first: !this.taught }); this.taught = true; return true;
  }
  // Back to it, facing the same way and as fast as you were going
  toSpot() { const S = this.spot; this.put(S.x, S.z, S.h, S.v); this.player.y = S.y; }
  // By the map to another jump, garage, challenge, or custom drop point. That takes the spawn point up, or the next try would bring you all the way back
  travel(J) {
    this.spot = null;
    if (J.garage) this.put(J.px, J.pz + 14, -Math.PI / 2, 0);
    else if (J.drop || J.pad) {
      let x = J.x, z = J.z, y = this.w.ground(x, z);
      const hot = (a, b) => hyp(a - CRATER.x, b - CRATER.z) < CRATER.hole + 4;
      if (J.drop && (!this.clear(x, z, y) || hot(x, z))) {
        outer: for (let r = 6; r <= 48; r += 6) for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12, tx = J.x + Math.cos(a) * r, tz = J.z + Math.sin(a) * r, ty = this.w.ground(tx, tz);
          if (ty > 0.4 && !hot(tx, tz) && this.clear(tx, tz, ty)) { x = tx; z = tz; y = ty; break outer; }
        }
      }
      this.put(x, z, this.player.h, 0); if (y > RIDE.deep) this.player.y = y;
    } else this.toJump(J);
  }
  // Everybody but you, once a frame. dt: seconds in the game
  others(dt) { this.gang?.update(dt); }
  // Into the painted box in front of a garage, slowly enough to mean it: time for another bike. Too fast, and you are told what it is for
  yard(c) {
    let G = null; for (const q of this.w.garages) if (Math.abs(c.x - q.px) < YARD.half + 5 && Math.abs(c.z - q.pz) < YARD.half + 5) G = q; if (!G) { this.shop = null; return; } if (this.shop === G || c.air || c.flipT > 0) return; const v = hyp(c.vx, c.vz);
    if (Math.abs(c.x - G.px) < YARD.half && Math.abs(c.z - G.pz) < YARD.half && v < YARD.slow) { this.shop = G; c.vx = c.vz = c.yaw = 0; this.news.push({ type: 'garage', G }); } else if (v >= YARD.slow && this.told !== G) { this.told = G; this.news.push({ type: 'garage', G, fast: true }); }
  }
  // Beside somebody (x, y, z, h), on the nearest clear place at the same height
  beside(S) {
    const { w } = this, cs = Math.cos(S.h), sn = Math.sin(S.h); for (const [d, a] of [[0, 4], [0, -4], [-7, 0], [-5, 5], [-5, -5], [7, 0], [0, 9], [0, -9], [-14, 0]]) { const x = S.x + cs * d - sn * a, z = S.z + sn * d + cs * a, y = w.floor(x, z, S.y + 1.2); if (Math.abs(y - S.y) < 1.6 && this.clear(x, z, y)) { this.put(x, z, S.h, 0); this.player.y = y; return true; } }
    this.put(S.x, S.z, S.h, 0); this.player.y = S.y; return false;
  }
  clear(x, z, y) {
    if (y < RIDE.deep) return false; for (const B of this.w.near48(x, z)) { const dx = x - B.x, dz = z - B.z, d = dx * B.c + dz * B.sn, a = dz * B.c - dx * B.sn; if (Math.abs(d) < B.l / 2 + 1.5 && Math.abs(a) < B.w / 2 + 1.5 && y + 1.7 > B.y0 && y < B.top(clamp(d, 0.05 - B.l / 2, B.l / 2 - 0.05), clamp(a, 0.05 - B.w / 2, B.w / 2 - 0.05)) - STEP) return false; }
    const n = this.w.trunks?.(x, z); if (n) for (let k = 0; k < n.length; k += TREE) if (hyp(n[k] - x, n[k + 1] - z) < n[k + 3] + 2) return false; return true;
  }
  again() { if (this.spot) { this.toSpot(); return null; } const J = this.want || this.near; if (J) this.toJump(J); else this.back(); return J; }
  back() { const n = this.trail, p = n.length ? n[Math.max(0, n.length - 5)] : null; if (p) this.put(p[0], p[1], p[2], 12); else this.put(...HOME, 0); }

  update(secs, input) {
    const dt = secs * PACE, c = this.player, w = this.w; this.time += secs; this.jobs?.update(secs, c); this.pal?.drive(dt);
    const mods = this.kit?.mods || null, was = c.air; step(w, this.sky, c, { ...input, manual: true }, dt, this.traffic, mods); this.pal?.meet(c);
    if (c.felled) { this.news.push(...c.felled); c.felled = null; } if (c.leapt) { c.leapt = false; this.news.push({ type: 'leapt' }); if (c.hop) c.hop.sprung = true; } if (!was && c.air) this.off(c); if (c.air) this.fly(c, dt); if (was && !c.air) this.down(c); this.tumbled(c);
    this.yard(c);
    // Speed arrows
    if (!c.air) for (const P of w.pads) { const dx = c.x - P.x, dz = c.z - P.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const d = dx * P.J.c + dz * P.J.sn, a = dz * P.J.c - dx * P.J.sn; if (Math.abs(d) < 5 && Math.abs(a) < 4.6 && c.vx * P.J.c + c.vz * P.J.sn > 5) { if (!(c.boost > 1.2)) this.news.push({ type: 'pad' }); c.boost = Math.max(c.boost, 1.7 * (mods?.boost || 1)); c.padT = 0.6; } }
    c.padT = Math.max(0, (c.padT || 0) - dt);
    // Danger edge cue: warn once when charging straight at lava or deep water (not on a jump run-up)
    this.warnCool = Math.max(0, (this.warnCool || 0) - secs);
    if (!c.air && !this.near && c.speed > 14 && this.warnCool <= 0) {
      const ax = c.x + Math.cos(c.h) * 20, az = c.z + Math.sin(c.h) * 20, ag = w.ground(ax, az);
      const nearLava = hyp(ax - CRATER.x, az - CRATER.z) < CRATER.hole - 6 && ag < CRATER.floor + 5 && c.y > CRATER.floor + 4;
      const nearDeep = ag < RIDE.deep - 0.3 && c.y > -0.6 && c.under !== 'bridge';
      if (nearLava || nearDeep) { this.warnCool = 7; this.news.push({ type: 'warn', what: nearLava ? 'lava' : 'water' }); }
    }
    // In deep, in the lava, or lost at sea
    const sea = c.y < RIDE.deep && c.under !== 'bridge', hot = hyp(c.x - CRATER.x, c.z - CRATER.z) < CRATER.hole - 6 && c.y < CRATER.floor + 2.6; c.inWater = !c.air && c.y < -0.25; if (c.inWater && !c.wasWet) c.entered = Math.max(c.entered, c.speed); c.wasWet = c.inWater;
    if ((sea && !c.under) || hot || c.y < -12) { if (!hot) c.plunge = { x: c.x, z: c.z }; this.lost(hot ? 'lava' : 'water'); return; }
    // Now and then it notes where you are, for when you have to be put back
    this.noteT = (this.noteT || 0) + dt; if (!c.air && this.noteT > 0.3 && c.speed > 4 && Math.abs(c.rise) < 0.7 && c.y > 0.3 && !c.under && !(c.flipT > 0)) { this.noteT = 0; this.trail.push([c.x, c.z, c.h]); if (this.trail.length > 14) this.trail.shift(); }
    // Wedged somewhere
    if (input.throttle > 0.5 && !input.brake && !c.air && !(c.flipT > 0)) { if (hyp(c.x - c.hx, c.z - c.hz) > 3) { c.hx = c.x; c.hz = c.z; c.held = 0; } else if ((c.held += dt) > 2.4) this.back(); } else c.held = 0;
    // The big jump you are heading for
    this.eye = (this.eye || 0) - dt; if (this.eye <= 0) { this.eye = 0.12; this.near = this.ahead(c); if (this.near) this.want = this.near; }
  }
  // The jump whose run-up you are on, going the right way
  ahead(c) {
    let best = null, least = 1e9; for (const J of this.w.jumps) { const dx = c.x - J.x, dz = c.z - J.z, d = dx * J.c + dz * J.sn, a = Math.abs(dz * J.c - dx * J.sn), far = J.pier || J.run; if (d < 1 && d > -far - 90 && a < 20 + Math.max(0, -d - far * 0.6) * 0.35 && Math.cos(c.h) * J.c + Math.sin(c.h) * J.sn > 0.6 && -d + a * 3 < least) { least = -d + a * 3; best = J; } }
    if (best) this.dist = -((c.x - best.x) * best.c + (c.z - best.z) * best.sn); return best;
  }
  // Left the ground
  off(c) {
    const v = hyp(c.vx, c.vz); c.hop = { x: c.x, z: c.z, y: c.y, v, sprung: !!c.sprung, t: 0, high: 0, over: new Set(), count: 0, seen: new Set() }; c.leap = c.arc = null; if (v < 12) return;
    for (const J of this.w.jumps) { const dx = c.x - J.x, dz = c.z - J.z, d = dx * J.c + dz * J.sn, a = Math.abs(dz * J.c - dx * J.sn); if (d > (c.sprung ? -13 : -3.5) && d < 6 && a < RAMP + 1 && c.y > J.lipY - (c.sprung ? 10 : 3) && /* the jump button may be a little early */ (c.vx * J.c + c.vz * J.sn) / v > 0.86) { c.leap = J; c.arc = (c.vx * J.c + c.vz * J.sn) / v > 0.96 ? J : null; this.want = J; this.news.push({ type: 'leap', J, v }); break; } }
  }
  fly(c, dt) {
    const Q = c.hop; if (!Q) return; Q.t += dt; Q.peek = (Q.peek || 0) - dt; if (Q.peek > 0) return; Q.peek = 0.05; const g = this.w.top(c.x, c.z), on = this.w.on; Q.high = Math.max(Q.high, c.y - g); if (c.y - g < 1.5) return;
    if (on && on !== 'bridge' && !Q.seen.has(on)) { Q.seen.add(on); if (on.k !== 'ramp' && on.k !== 'pier') Q.over.add(on.k); }
    const n = this.w.roads.near(c.x, c.z, this.w.q); if (n && n.d < n.R.half && n.R.kind !== 'track') Q.over.add(n.R.kind === 'motorway' ? 'motorway' : n.R.kind === 'runway' ? 'runway' : 'road');
    if (g < -0.6) Q.over.add('water'); raw(c.x, c.z); if (W.canyon > 0.6) Q.over.add('canyon'); if (W.lava > 0.4) Q.over.add('lava');
    if (this.traffic) for (const V of this.traffic.near(c.x, c.z, 9)) if (!Q.seen.has(V) && c.y > V.y + V.D.h) { Q.seen.add(V); Q.count++; }
  }
  // Off the bike. Said at once, also in the air, and what he comes down from after that is no jump
  tumbled(c) { const down = c.flipT > 0; if (down && c.hop) c.hop.fell = true; if (down && !this.fallen && !this.news.some((e) => e.type === 'missed' && e.fell)) this.news.push({ type: 'bail' }); this.fallen = down; }
  // Back on it
  down(c) {
    const Q = c.hop, J = c.leap; c.hop = c.leap = null; if (!Q) return; const dist = hyp(c.x - Q.x, c.z - Q.z), time = Q.t / PACE, tricked = c.tricked; c.tricked = null; // time: real seconds
    const base = { dist, time, high: Q.high, over: Q.over, count: Q.count, off: Q.off, perfect: c.sweet > 0, fell: c.crash || c.flipT > 0 || !!Q.fell, tricked: tricked && !c.fluffed ? tricked : null };
    if (J && (c.x - J.x) * J.c + (c.z - J.z) * J.sn < 0) return; // a hop on the ramp itself
    this.jobs?.landed(c, base);
    if (J) {
      this.done.tries++; const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn, a = Math.abs((c.z - J.z) * J.c - (c.x - J.x) * J.sn), G = J.gap, on = c.under, sheer = J.try === 3, ok = a < 26 && !base.fell && (sheer ? (J.roof ? on && on !== 'bridge' && (on.k === 'store' || on.k === 'ferry') : d > G - 4 && d < G + J.flat + 6 && c.y > J.kneeY - 9) : d > G - 4) && (J.hk || J.roof || sheer || d > G - 4);
      const M = (this.done.meta[J.id] ||= { best: this.done.jumps[J.id] || 0, tricks: 0, bikes: [], tries: 0 }); M.tries++;
      if (ok) {
        const first = !this.done.jumps[J.id], far = !first && dist > this.done.jumps[J.id] + 1;
        this.done.jumps[J.id] = Math.max(this.done.jumps[J.id] || 0, Math.round(dist));
        M.best = this.done.jumps[J.id];
        if (!M.bikes.includes(c.style)) M.bikes.push(c.style);
        const tc = base.tricked ? (base.tricked.loops || 0) + (base.tricked.did ? base.tricked.did.toString(2).replace(/0/g, '').length : 0) : 0;
        if (tc > M.tricks) M.tricks = tc;
        this.best(base); this.save(); this.news.push({ type: 'made', J, first, far, ...base }); this.jobs?.made(J); this.police?.jumped(J);
      }
      else { this.best(base); this.save(); this.news.push({ type: 'missed', J, by: d < G ? Math.max(1, Math.round(G - d)) : 0, much: d >= G, ...base }); } return;
    }
    const stunt = base.tricked && (base.tricked.loops || base.tricked.spinsL || base.tricked.spinsR);
    if ((time > (Q.sprung ? TIERS[1][0] : TIERS[0][0]) || stunt) && !base.fell) { this.best(base); this.news.push({ type: 'air', ...base }); } else if (c.sweet > 0 && time > 0.8) this.news.push({ type: 'sweet', ...base });
  }
  best(b) { const D = this.done; if (b.dist > D.far + 0.5) { b.record = D.far > 60; D.far = Math.round(b.dist * 10) / 10; } if (b.time > D.air) D.air = Math.round(b.time * 100) / 100; this.save(); }
  lost(where) {
    const c = this.player, J = c.leap, S = this.spot, home = S && hyp(c.x - S.x, c.z - S.z) < SPOT.far; if (J) { this.done.tries++; this.save(); const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn; this.news.push({ type: 'missed', J, by: d < J.gap ? Math.max(1, Math.round(J.gap - d)) : 0, much: d >= J.gap, where, dist: d, time: 0, over: new Set() }); const p = c.plunge; if (home) this.toSpot(); else this.toJump(J); c.plunge = p; } else { this.news.push({ type: 'lost', where }); const p = c.plunge; if (home) this.toSpot(); else this.back(); c.plunge = p; }
  }
}
export const HOME = [70, 505, -Math.PI / 2]; // where you start: on a street that runs straight up the screen through the town, facing up it, with nobody about
