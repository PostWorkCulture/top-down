// Big Air physics & run manager. Pure logic, no Three.js, mirrors Roam (explore/ride.js) so
// main.js, audio.js, car.js, controls.js, and view.js drive it seamlessly.
import { PACE, SURF, TUNE, DRIVERS, DOTS, makeCar } from '../sim.js';
import { handling } from '../stats.js';
import { feel, sized, big } from '../size.js';
import { rollOver, settle, tumble } from '../crash.js';
import { TRICKS, drop, stunt, touchdown } from '../tricks.js';
import { JUMP } from '../explore/ride.js';
import { COURSE, HALF, WALL, START_S, groundAt, profileY, surfaceAt, segAt, jumpIndexAt } from './course.js';
import { judgeRun, scoreJump, trickNames, describeJump, loadBigAir, saveBigAir } from './score.js';

const UP = -Math.PI / 2; // straight north (-Z)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const RIDE = { climb: 0.65, over: 0.28, flatOver: 0.9, travel: 0.28, smooth: 35, hard: 40, fall: 68 }; // calibrated for Big Air's 35 m mega-jump landings (downslope check & c.fluffed still gate perfect landings)

// Track-like adapter for tricks.js airLeft() so flip timing & red warnings match the exact landing slope below
export const skyOf = () => ({
  n: 1, step: 1, x: [0], z: [0], y: [0], k: [0], gap: [0], wild: [1], apron: [0], free: [0], limit: [HALF], pop: [0],
  next: () => 0,
  lay: (x, z) => groundAt(x, z),
  high: () => 0,
  under: (x, z) => ({ y: groundAt(x, z) }),
});

function leap(c, held, dt) {
  c.asked = held && !c.pressed ? JUMP.early : Math.max(0, (c.asked || 0) - dt);
  c.pressed = held;
  if (c.flipT > 0) { c.asked = c.lift = 0; return; }
  if (c.asked > 0 && !c.sprung && (!c.air || c.airT < JUMP.late)) {
    c.weak = 1 - JUMP.slope * clamp(c.vy / JUMP.full, 0, 1);
    c.vy = Math.max(c.vy, c.vy * 0.35) + JUMP.up * c.weak;
    c.asked = 0; c.lift = JUMP.hold; c.sprung = true; c.leapt = true; c.pitch += 0.14;
    if (!c.air) { c.air = true; c.airT = 0; c.aim = Math.atan2(c.vz, c.vx); if (Math.hypot(c.vx, c.vz) < 3) c.aim = null; }
  } else if (c.lift > 0) {
    if (c.air && held) { const t = Math.min(dt, c.lift); c.vy += JUMP.more * c.weak * t; c.lift -= t; }
    else c.lift = 0;
  }
}

export class BigAir {
  constructor(T, { store = globalThis.localStorage } = {}) {
    Object.assign(this, {
      T, sky: skyOf(), store, laps: 1, solo: true, bigair: true, level: {}, routes: false,
      turn: 0, duel: null, trial: null, play: null, over: false, time: 0, count: 0, autopilot: false, pick: 0,
    });
    this.all = this.cars = this.order = [makeCar(0)];
    this.news = [];
    this.results = [];
    this.verdict = null;
    this.saved = null;
    this.best = loadBigAir(store);
    this.dress();
    this.reset();
  }

  get player() { return this.cars[0]; }
  human(c) { return c.id === 0; }
  rules() {}
  alone() {}
  crew() {}
  rank() {}
  progress(c) { return Math.max(0, -c.z); }

  dress() {
    const c = this.cars[0];
    c.style = this.pick; c.who = 0; c.name = DRIVERS[0].name; c.color = DOTS[c.style];
  }

  reset() {
    const c = this.cars[0];
    this.time = 0; this.count = 3.6; this.over = false;
    this.news.length = 0; this.results = Array(COURSE.jumps.length).fill(null);
    this.verdict = null; this.saved = null; this.jumpAt = 0; this.fallen = false; this.bailBack = 0;
    this.best = loadBigAir(this.store);
    Object.assign(c, makeCar(0));
    this.dress();
    settle(c); drop(c);
    Object.assign(c, {
      x: 0, z: -START_S, y: profileY(START_S), h: UP, vx: 0, vy: 0, vz: 0,
      air: false, airT: 0, gap: 0, aim: null, hop: null, leap: null,
      asked: 0, lift: 0, pressed: true, sprung: false, leapt: false,
      surf: 'loam', rise: 0, side: 0, flow: 0, heldRun: 0,
    });
  }

  // Place rider smoothly back onto the centerline if they stalled or went way off line
  recover(s) {
    const c = this.player, clamped = clamp(s, START_S, COURSE.finishS - 8);
    settle(c); drop(c);
    Object.assign(c, {
      x: 0, z: -clamped, y: profileY(clamped), h: UP, vx: 0, vz: -18, vy: 0,
      yaw: 0, steer: 0, drift: 0, air: false, airT: 0, gap: 0, aim: null, hop: null, leap: null,
      speed: 18, pitch: 0, tilt: 0, invuln: 1.0, respawned: 1, surf: 'loam',
    });
  }

  update(secs, input) {
    const dt = secs * PACE, c = this.player;
    if (this.count > 0) {
      this.count -= secs;
      if (this.count > 0.6) return;
    }
    this.time += secs;
    // After crossing finish, coast gently to a halt inside the finish stadium
    const liveInput = this.over
      ? { steer: clamp(-c.x * 0.08, -0.5, 0.5), throttle: 0, brake: c.speed > 6, use: false, trick: 0, turn: 0, keep: 0 }
      : this.autopilot
        ? this.autoInput(c)
        : input;

    const wasAir = c.air;
    this.stepBike(c, { ...liveInput, manual: true }, dt);

    if (c.leapt) { c.leapt = false; this.news.push({ type: 'leapt' }); }
    if (!wasAir && c.air) this.onTakeoff(c);
    if (c.air) this.onFly(c, dt);
    if (wasAir && !c.air) this.onLand(c);
    this.checkBail(c, dt);

    // Raked boost strips before the 3 Huge ramps
    const s = -c.z;
    if (!c.air && !this.over) {
      for (const P of COURSE.pads) {
        if (Math.abs(s - P.s) < P.len * 0.55 && Math.abs(c.x) < HALF && -c.vz > 6) {
          if (!(c.boost > 1.2)) this.news.push({ type: 'pad' });
          c.boost = Math.max(c.boost, 1.85);
          c.padT = 0.65;
        }
      }
    }
    c.padT = Math.max(0, (c.padT || 0) - dt);
    this.jumpAt = jumpIndexAt(s);

    // Detect finish line crossing
    if (!this.over && s >= COURSE.finishS && !c.air) {
      this.finish();
    } else if (!this.over && s >= COURSE.finishS + 80) {
      if (c.air && c.hop) { this.landBike(c, 0, c.vy, Math.hypot(c.vx, c.vz)); c.gap = 0; this.onLand(c); }
      this.finish();
    }

    // If a rider somehow stops or gets turned around on a steep face, gently nudge them forward
    if (!this.over && !c.air && !(c.flipT > 0) && liveInput.throttle > 0.5 && !liveInput.brake) {
      if (Math.hypot(c.vx, c.vz) < 2.5) {
        c.heldRun = (c.heldRun || 0) + dt;
        if (c.heldRun > 2.2) { c.heldRun = 0; this.recover(s + 6); }
      } else c.heldRun = 0;
    } else c.heldRun = 0;
  }

  // Simple autopilot for menu/test verification: steers down the centerline and throws varied tricks on jumps
  autoInput(c) {
    const steer = clamp((-c.x * 0.08 + wrap(UP - c.h) * 2.4), -1, 1);
    const out = { steer, throttle: 1, brake: false, use: false, trick: 0, turn: 0, keep: 0 };
    if (c.air && c.airT > 0.14 && !c.acted) {
      c.acted = true;
      const J = c.leap;
      if (J) out.trick = [4, 2, 1, 7, 5, 10][J.index % 6];
    }
    if (!c.air) c.acted = false;
    return out;
  }

  stepBike(c, input, dt) {
    if (c.size !== 1 || c.sizeT > 0 || c.spare > 0) sized(c, dt);
    if (tumble(c, dt)) input = { ...input, steer: 0, throttle: 0, brake: false };
    const cs = Math.cos(c.h), sn = Math.sin(c.h);
    let vf = c.vx * cs + c.vz * sn, vl = -c.vx * sn + c.vz * cs;
    const surf = SURF[c.surf] || SURF.loam, H = handling(c.style, true), [quick, hold, pull, fast] = feel(c);
    const top = TUNE.maxSpeed * H.top * fast * (surf.speed < 1 ? surf.speed + (1 - surf.speed) * Math.max(big(c), H.rough) : surf.speed)
      + (c.boost > 0 ? TUNE.boostSpeed * H.boost * (c.zoom > 0 ? TUNE.zoom : 1) : 0)
      + TUNE.straight * c.run;

    const resp = input.response || 14, back = Math.abs(input.steer) < Math.abs(c.steer) || input.steer * c.steer < 0;
    c.steer += (input.steer - c.steer) * Math.min(1, dt * (back ? Math.max(resp, 10) : resp));
    c.invuln = Math.max(0, c.invuln - dt);

    if (!c.air) {
      c.aim = null;
      const turning = Math.abs(input.steer) > 0.5 && vf > 13;
      c.run = clamp(c.run + (Math.abs(c.yaw) < 0.4 && input.throttle > 0.5 && !input.brake && vf > 22 ? 0.85 : -1.8) * dt, 0, 1);
      c.drift = clamp(c.drift + (turning ? 2.1 : -3.2) * dt, 0, 1);
      const target = (c.daze > 0 ? 0.55 : 1) * c.steer * quick * (TUNE.turn + TUNE.driftTurn * c.drift) * clamp(vf / 9, -0.6, 1);
      c.yaw += (target - c.yaw) * Math.min(1, dt * 11);
      const grip = (c.daze > 0 ? 0.38 : 1) * (surf.grip < 1 ? surf.grip + (1 - surf.grip) * H.rough : surf.grip) * H.grip * hold * (TUNE.grip + (TUNE.driftGrip - TUNE.grip) * c.drift);
      const before = Math.abs(vl);
      vl *= Math.exp(-grip * dt);
      vf += (before - Math.abs(vl)) * 0.42;

      const e = 1.3;
      const gf = clamp((groundAt(c.x + cs * e, c.z + sn * e) - groundAt(c.x - cs * e, c.z - sn * e)) / (2 * e), -1.5, 1.5);
      const gs = clamp((groundAt(c.x - sn * e, c.z + cs * e) - groundAt(c.x + sn * e, c.z - cs * e)) / (2 * e), -1.5, 1.5);
      c.rise = gf; c.side = gs;

      if (input.throttle < 0.1 && !input.brake) vf -= vf * 0.55 * dt;
      if (input.brake) vf -= (vf > 0 ? 34 : vf > -7 ? 16 : 0) * dt;
      else if (vf < top) vf += (TUNE.engine * H.engine * pull * (1 - (Math.max(0, vf) / top) ** 2) + (c.boost > 0 ? TUNE.boostPush * H.boost : 0) + 6 * c.run) * input.throttle * dt;
      if (vf > top) vf -= (vf - top) * (gf < -0.05 ? RIDE.over : RIDE.flatOver) * dt;
      if (c.flipT > 0) vf -= vf * 1.2 * dt;

      const pull2 = TUNE.gravity * RIDE.climb;
      vf -= pull2 * gf * dt;
      if (Math.abs(gs) > 0.1) vl -= pull2 * 0.7 * (gs - Math.sign(gs) * 0.1) * dt;
    } else {
      c.yaw += (c.steer * 0.65 - c.yaw) * Math.min(1, dt * 3);
      if (c.aim !== null) c.h = wrap(c.h + wrap(c.aim - c.h) * Math.min(1, dt * 4.5));
    }

    c.boost = Math.max(0, c.boost - dt);
    c.zoom = c.boost > 0 ? Math.max(0, c.zoom - dt) : 0;
    c.h = wrap(c.h + (c.yaw + c.twist) * dt);
    c.slip = c.air ? 0 : vl;

    const c2 = Math.cos(c.h), s2 = Math.sin(c.h), wasY = c.y;
    if (c.air) {
      c.airT += dt;
      stunt(this.sky, c, input.trick || 0, dt, input.turn || 0, input.keep || 0);
      // Gentle centering back toward the wide landing lane when launched straight off a jump
      if (c.leap) {
        const wantX = clamp(-c.x * 0.55, -4, 4);
        c.vx += (wantX - c.vx) * Math.min(1, dt * 1.8);
      }
    } else {
      c.vx = vf * cs - vl * sn;
      c.vz = vf * sn + vl * cs;
    }

    leap(c, !!input.use, dt);
    c.x += c.vx * dt;
    c.z += c.vz * dt;

    // Soft outer berm keeps riders inside the Big Air corridor without harsh wall stops
    if (Math.abs(c.x) > WALL) {
      const side = Math.sign(c.x);
      c.x = side * WALL;
      if (c.vx * side > 0) c.vx = -c.vx * 0.35;
    }
    if (c.z > -4) { c.z = -4; if (c.vz > 0) c.vz = 0; }
    if (c.z < -(COURSE.endS - 10)) { c.z = -(COURSE.endS - 10); if (c.vz < 0) c.vz *= 0.2; }

    c.speed = c.vx * c2 + c.vz * s2;
    const v = Math.hypot(c.vx, c.vz);

    // Vertical physics against continuous terrain profile
    const ground = groundAt(c.x, c.z);
    let vy = c.vy - TUNE.gravity * dt, y = c.y + vy * dt;
    if (y <= ground) {
      const going = (ground - groundAt(c.x - c.vx * 0.012, c.z - c.vz * 0.012)) / 0.012;
      const slope = v > 1 ? clamp(going / v, -2.5, 2.5) : 0;
      let rise = slope * v;
      if (c.air ? slope > 0.95 : slope > 1.4 && v > 14) { rise = Math.min(rise, 7); c.vx *= 0.35; c.vz *= 0.35; c.hit = Math.max(c.hit, v * 0.5); }
      if (c.air) {
        this.landBike(c, rise, vy, v);
        if (c.crash || c.flipT > 0) rise = Math.min(rise, 4);
      }
      vy = rise; y = ground; c.gap = 0;
    } else {
      c.gap = y - ground;
    }

    if (!c.air && c.gap > RIDE.travel && v > 8) {
      c.air = true; c.airT = 0; c.aim = Math.atan2(c.vz, c.vx);
    } else if (!c.air && c.gap > 0 && v <= 8) {
      y = ground;
    }

    c.y = y; c.vy = vy;
    if (!c.air) {
      const steep = Math.abs(c.rise) < 2.2 ? Math.atan(c.rise) : 0;
      c.pitch += (steep - c.pitch) * Math.min(1, dt * 14);
      c.tilt += (Math.atan(clamp(c.side, -1, 1)) - c.tilt) * Math.min(1, dt * 12);
      c.surf = surfaceAt(c.x, c.z);
    } else {
      c.pitch += (clamp(Math.atan2(c.vy, Math.max(20, v)) * 0.85, -0.55, 0.65) - c.pitch) * Math.min(1, dt * 5);
      c.tilt += -c.tilt * Math.min(1, dt * 7);
    }
  }

  landBike(c, rise, vy, v) {
    const hard = Math.max(0, rise - vy), H = handling(c.style, true), soak = H.soak;
    const down = rise < -v * 0.12, long = c.airT;
    c.landed = Math.max(c.landed, Math.min(hard, 34));
    c.air = c.sprung = false; c.lift = 0; c.crash = false; c.fluffed = false; c.sweet = 0;
    const heldBefore = c.heldT || 0;
    if (c.trick || c.did || c.bank || c.loop || c.loopV || c.loops) {
      c.tricked = touchdown(this.sky, c, 0, true, true);
      if (c.tricked) c.tricked.held = heldBefore;
    }
    if (c.fluffed) {
      c.flow = 0;
    } else if (long > 0.45 && hard < RIDE.smooth + soak && down && !(c.flipT > 0)) {
      c.flow++; c.sweet = c.flow;
      const k = Math.min(1, long / 1.5);
      c.vx += (c.vx / (v || 1)) * 4.5 * k;
      c.vz += (c.vz / (v || 1)) * 4.5 * k;
      c.boost = Math.max(c.boost, 0.4 + 0.45 * k);
    } else if (hard > RIDE.hard + soak) {
      const k = 1 - clamp((hard - RIDE.hard - soak) * 0.012, 0, 0.35);
      c.vx *= k; c.vz *= k; c.flow = 0;
      if (hard > RIDE.fall + soak && rollOver(c, c.steer < 0 ? -1 : 1, 8, -1, 'hard')) {
        c.crash = true; c.vx *= 0.6; c.vz *= 0.6;
      }
    }
    c.airT = 0;
  }

  onTakeoff(c) {
    const s = -c.z, v = Math.hypot(c.vx, c.vz);
    let J = null;
    for (const q of COURSE.jumps) {
      if (s >= q.kickStart - 4 && s <= q.lipS + 10) { J = q; break; }
    }
    c.leap = J;
    c.hop = { s0: s, x0: c.x, z0: c.z, y0: c.y, v, t: 0, high: 0, held: 0, fell: false, J };
    if (J) this.news.push({ type: 'leap', J, v });
  }

  onFly(c, dt) {
    const Q = c.hop; if (!Q) return;
    Q.t += dt;
    if (c.heldT > 0) Q.held = Math.max(Q.held, c.heldT);
    const above = c.y - groundAt(c.x, c.z);
    if (above > Q.high) Q.high = above;
  }

  checkBail(c, dt) {
    const down = c.flipT > 0;
    if (down && c.hop) c.hop.fell = true;
    if (down && !this.fallen) this.news.push({ type: 'bail' });
    this.fallen = down;
    // If the rider crashed inside an open gap pit, lift them gently back onto the start of the landing outrun once upright
    if (!down && !c.air && !this.over) {
      const seg = segAt(-c.z);
      if (seg.kind === 'gap' && c.speed < 8) {
        this.bailBack += dt;
        if (this.bailBack > 0.6) { this.bailBack = 0; this.recover(COURSE.jumps[seg.jump].landEnd + 4); }
      } else this.bailBack = 0;
    }
  }

  onLand(c) {
    const Q = c.hop; c.hop = null;
    const J = Q?.J || c.leap; c.leap = null;
    const tricked = c.tricked; c.tricked = null;
    if (!Q) return;
    const s = -c.z, dist = Math.hypot(c.x - Q.x0, c.z - Q.z0), air = Q.t / PACE;
    const fell = !!(c.crash || c.flipT > 0 || Q.fell || c.fluffed);
    const did = !fell && tricked ? tricked.did || 0 : 0;
    const flips = !fell && tricked ? tricked.loops || 0 : 0;
    const back = !fell && tricked ? !!tricked.back : false;
    const front = !fell && tricked ? (tricked.front ?? (!back ? flips : 0)) : 0;
    const backs = !fell && tricked ? (tricked.backs ?? (back ? flips : 0)) : 0;
    const spinsL = !fell && tricked ? (tricked.spinsL ?? (did & (1 << 3) ? 1 : 0)) : 0;
    const spinsR = !fell && tricked ? (tricked.spinsR ?? (did & (1 << 6) ? 1 : 0)) : 0;
    const rollsL = !fell && tricked ? (tricked.rollsL ?? (did & (1 << 11) ? 1 : 0)) : 0;
    const rollsR = !fell && tricked ? (tricked.rollsR ?? (did & (1 << 14) ? 1 : 0)) : 0;
    const tricks = trickNames(did);
    const trickIds = [];
    for (let k = 1; k < TRICKS.length; k++) if (did & (1 << k)) trickIds.push(TRICKS[k].id);

    if (J && s > J.lipS + 4) {
      const cleared = !fell && s >= J.landStart - 4 && Math.abs(c.x) <= HALF + 2;
      const entry = {
        index: J.index, name: J.name, size: J.size, huge: J.huge,
        cleared, dist: Math.round(dist), air: Math.round(air * 100) / 100, height: Math.round(Q.high * 10) / 10,
        perfect: !fell && c.sweet > 0, fell, flips, back, front, backs, spinsL, spinsR, rollsL, rollsR, did, tricks, trickIds, held: Math.round((Q.held || 0) * 100) / 100,
      };
      entry.label = describeJump(entry);
      entry.points = scoreJump(entry, J);
      // Keep the main jump attempt for this ramp (if they hopped again on the approach, don't overwrite a real jump)
      const prev = this.results[J.index];
      if (!prev || entry.dist >= prev.dist) this.results[J.index] = entry;
      this.news.push({ type: fell ? 'bail-jump' : 'landed', J, entry });
    }
  }

  finish() {
    if (this.over) return;
    this.over = true;
    const c = this.player;
    c.finished = this.time;
    this.verdict = judgeRun(this.results);
    this.saved = this.autopilot
      ? { beat: false, prev: this.best?.best ?? null, best: this.best?.best ?? this.verdict.total }
      : saveBigAir(this.verdict, c.style, this.store);
    this.best = loadBigAir(this.store);
    this.news.push({ type: 'finish', verdict: this.verdict, saved: this.saved });
  }
}
