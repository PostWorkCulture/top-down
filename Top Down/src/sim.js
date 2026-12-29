// Driving, AI and race rules. Pure logic so it can be tested without a browser.
import { locate, inSpill } from './track.js';
import { BIKES, BIKES_ONLY, FOOT, body, faces, lean, room, sink } from './shape.js';
import { earthen, follow } from './routes.js';
import { Play } from './play.js';
import { handling } from './stats.js';
import { HIT, apart, breach, plummet, rerun, collide, fresh, gateway, rollOver, settle, smack, strayed, thrown, tumble } from './crash.js';
import { big, feel, plain, sized } from './size.js';
import { GRAVITY, further, landed, takeOff } from './jump.js';
import { hop, sweet, tight, SMOOTH, HARD, TOLL } from './bmx.js';
import { flying, showOff, showing, stunt, touchdown } from './tricks.js';
import { VERGE, level } from './verge.js';
const CRASH = 32; // come down this hard off a jump, and more on a bike with good springs, and you are off

// How fast the whole race runs. Everything that moves speeds up together, so jumps, corners and
// hazards still line up. Lap times and the countdown stay in real seconds. Raise it for a faster game.
// It was 1.3 until 28 December 2026, and everything is a quarter slower since. Times and ghosts set before a change are stretched to match, see restretch in progress.js
export const PACE = 0.975;
export const TUNE = {
  maxSpeed: 42, engine: 36, straight: 9, rival: 0.8, // rival: how much of it computer drivers get. straight: extra top speed that builds up while you are not turning
  gravity: GRAVITY, climb: 0.45, camber: 2.2, // climb: how much of it you feel on a hill. camber: and on road that leans to one side
  turn: 1.85, driftTurn: 0.8, grip: 8, driftGrip: 4.6,
  boostSpeed: 8, boostPush: 26, zoom: 1.35, // zoom: how much stronger a boost from a pickup is
};
export const AI = { base: 8, look: 0.5, mix: 0.35, gain: 1.3, ease: 0.98, open: 40, care: 0.95 }; // ease: how far the rivals hold back. Raise it for a harder game. open and care: as fast as they dare on open ground, where there are things to hit, and how much they ease off there
// A little help for whoever is a long way behind. Distances are along the road, and a car covers about 50 a second.
// It starts at `from` and is all there at `full`, so it is gone again before anybody has caught up and never wins a race.
export const CATCH = { from: 90, full: 420, rivals: 0.09, wait: 0.05, you: 0.05 }; // rivals: how much faster they go when you are far ahead. wait: slower when you are far behind. you: your extra top speed on a straight when the next car is far ahead
export const SURF = {
  tarmac: { grip: 1, speed: 1 },
  dirt: { grip: 0.8, speed: 0.94 },
  snow: { grip: 0.66, speed: 0.95 },
  sand: { grip: 0.74, speed: 0.88 },
  deep: { grip: 0.72, speed: 0.87 }, // deep snow: slow, but it holds
  water: { grip: 0.8, speed: 0.78 },
  milk: { grip: 0.4, speed: 0.95 }, // slides like ice
  ice: { grip: 0.34, speed: 1.02 },
  syrup: { grip: 1.2, speed: 0.6 }, // sticks
  chalk: { grip: 0.42, speed: 0.97 }, // loose dust
  butter: { grip: 0.62, speed: 0.78 }, // slithery
  enamel: { grip: 0.72, speed: 1 }, // wet bath
  foam: { grip: 0.62, speed: 0.86 },
  sawdust: { grip: 0.7, speed: 0.92 },
  paper: { grip: 1.15, speed: 1 },
  ink: { grip: 0.42, speed: 0.98 },
  wasabi: { grip: 0.8, speed: 0.87 }, // slithery paste
  crushed: { grip: 0.88, speed: 1 }, // crushed ice
  vinyl: { grip: 0.95, speed: 1 },
  rug: { grip: 1, speed: 0.94 },
  lawn: { grip: 0.84, speed: 0.93 },
  mud: { grip: 0.66, speed: 0.86 },
  wet: { grip: 0.8, speed: 1 },
  icing: { grip: 0.6, speed: 0.98 }, // smooth and slippery
  felt: { grip: 1.18, speed: 0.98 }, // holds on well
  slime: { grip: 1.12, speed: 0.78 }, // sticky
  frost: { grip: 0.44, speed: 1 },
  loam: { grip: 0.92, speed: 1 }, // packed earth: every track with `dirt` in its map file has it in place of tarmac (dirt.js), side roads as well where they are drawn as earth (earthen)
};
export const DRIVERS = [
  { name: 'You', color: 0xd4d4d0 },
  { name: 'Turbo Tina', color: 0xee4a35 },
  { name: 'Sidewind', color: 0x5b8def },
  { name: 'Bubbles', color: 0xf0569f },
  { name: 'Citrus', color: 0xc9d945 },
  { name: 'Marmalade', color: 0xf4a940 },
  { name: 'Minty', color: 0x58cf96 },
  { name: 'Grapes', color: 0x9468e8 },
  { name: 'Skipper', color: 0x4fc6d6 },
];
// Whose car each one is, in the order of STYLES. Every driver but you has more than one, in colours near their own, and brings one of them:
// each has a motorbike and three have a second car. Two have a second motorbike, which from above looks much like their first (white and
// silver, yellow and gold): one owner brings one bike, so those never meet.
export const OWNER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 2, 5, 7, 6, 8, 1, 2, 3, 4, 8, 7, 4, 5];
// Each car's dot on the map, close to its paint. Cars with the same owner never meet, so theirs may look alike.
export const DOTS = [0xd4d4d0, 0xee4a35, 0x4f86f0, 0xc2185b, 0xf5cf1f, 0xf58a2e, 0x35b36e, 0x8f5cf0, 0x45d8f0, 0x3f63e0, 0x9be22a, 0xff86bd, 0x1f8f5a, 0xf2f0ea, 0xe8392c, 0x2f6fe8, 0xd81b7a, 0xf2c81a, 0xaab0b9, 0x8a50e8, 0xc9a23a, 0x565b66];
export const FIELD = 6; // cars in a race, yours included
const skillOf = (k) => (k ? (1 - 0.015 * k) * AI.ease : 1); // the quickest rival is 1
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), far = (gap) => clamp((gap - CATCH.from) / (CATCH.full - CATCH.from), 0, 1);
// Which drivers turn up, yours first. Everybody, if there is room for them.
function lineUp(seed, cars) {
  const all = DRIVERS.map((_, k) => k); if (cars >= all.length) return all; let r = seed * 7919 + 13;
  for (let k = all.length - 1; k > 1; k--) { r = (r * 1103515245 + 12345) % 2147483648; const j = 1 + Math.floor((r / 2147483648) * k); [all[k], all[j]] = [all[j], all[k]]; } return all.slice(0, cars);
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function makeCar(id) {
  return {
    id, who: id, style: id, ...DRIVERS[id], skill: skillOf(id), // id: its place in race.cars. who: its driver, see DRIVERS
    far: false, called: '', // far: driven on a friend's screen, see duel.js. called: its name in the middle of a sentence
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, yaw: 0,
    i: 0, lat: 0, lap: 0, air: false, steer: 0, drift: 0, boost: 0,
    slip: 0, speed: 0, run: 0, surf: 'tarmac', pitch: 0, tilt: 0, tip: 0, wobble: Math.random() * 100, bias: 0,
    lag: 0.07, chase: 0.06, eager: 1, // computer drivers: how much they ease off ahead of you and hurry behind you, and seconds before they will use a pickup
    held: 0, heldX: 0, heldZ: 0, // how long it has been driving without getting anywhere, and where
    rub: 0, near: 0, nearX: 0, nearZ: 0, // the same for shuffling to and fro on the end of a barrier. rub: seconds since it last ran into one
    safe: 0, stuck: 0, invuln: 0, aim: null, arc: null, hit: 0, by: -1, landed: 0, respawned: 0, splash: 0,
    zoom: 0, item: null, itemT: 0, lastItem: '', fire: null, armed: true, // zoom: seconds left of a boost from a pickup, which is stronger than the arrows. item: null or one of ORDER in gear.js
    shield: 0, guard: 0, popped: false, // shield: seconds left. guard: safe for a moment after it pops
    route: null, mid: false, picked: -1, waiting: false, tried: '', tries: 0, // route: side road a computer driver has chosen, null for people. mid: put back on open ground, so it takes the middle line for the rest of it
    spin: 0, spinT: 1, turns: 0, whirl: 0, machT: 0, drumT: 0, shoveT: 0, riding: 0, bumped: null, bowled: 0, animals: 0, smashed: 0, wrecked: 0, ...fresh(), ...plain(), // wrecked: cars it has rolled over or put through a barrier
    lapTime: 0, lastLap: 0, bestLap: Infinity, finished: 0, done: 0, paidT: -9, // done: laps already timed. paidT: when wrecking it last counted for somebody
    // Things noted for the next frame, and short waits. Listed here so none of them carries over into the next race.
    newLap: false, crossed: false, entered: 0, bounced: 0, scrape: null, dunk: null, plunge: null, flipped: null, broke: null, ballT: 0, trainT: 0, rockT: 0, padT: 0, wetT: 0, milky: 0, trick: 0, trickT: 0, heldT: 0, trickL: 1, queued: 0, did: 0, bank: 0, styled: 0, fluffed: false, acted: false, loop: 0, loopV: 0, loops: 0, loopNo: false, carry: false, show: null, // from trick on: see tricks.js
    off: false, // riding beside the road, see verge.js
    low: false, // in the air off a low table top, see bmx.js
  };
}

export function place(T, c, i, lat, speed = 0) {
  if (i < 0) i += T.n;
  c.i = c.safe = i; c.lat = lat;
  c.x = T.x[i] + T.nx[i] * lat; c.z = T.z[i] + T.nz[i] * lat; c.y = T.y[i];
  c.h = Math.atan2(T.tz[i], T.tx[i]);
  c.vx = T.tx[i] * speed; c.vz = T.tz[i] * speed; c.vy = 0;
  c.yaw = c.steer = c.drift = c.boost = c.stuck = c.held = c.near = c.spin = c.whirl = c.fell = c.lost = c.run = 0; c.sunk = null; c.air = c.low = false; settle(c);
}

// Each use needs a fresh press.
function useItem(c) { c.armed = false; if (c.item) { c.fire = c.item; c.item = null; } }

// Lose control for a moment. The body whirls but the car keeps its heading, so
// nobody ends up facing the wrong way.
// A shield takes the hit instead. Returns whether the car spun.
export function spinOut(c, secs, turns) {
  if (c.shield > 0) { c.shield = 0; c.guard = 0.7; c.popped = true; } if (c.guard > 0) return false;
  c.spin = c.spinT = secs; c.turns = turns; c.boost = 0; return true;
}

// The last word each step goes to whatever cannot move. Another car, a press or something rolling may have shoved this car since step() looked,
// and it is better drawn overlapping one of those for a moment than part-way inside a wall or a rock. Only its place changes, and only by a little:
// a car well past a barrier is on its way through or over it, which is step()'s business.
// Returns whether it moved the car.
function pen(T, c) {
  if (c.out > 0 || c.over || c.fell || c.far || c.waiting) return false; const i = c.i; if (!T.face) faces(T); let moved = false;
  const S = T.hold[i], E = T.ends[i]; if (S || E) for (const Q of S && E ? S.concat(E) : S || E) { if (Q.crush || Q.soft || Q.kick || c.y > Q.y + Q.h || c.y < Q.y - 3) continue; const p = sink(Q, c); if (p && p[2] < 1.5) { c.x += p[0] * p[2]; c.z += p[1] * p[2]; moved = true; } }
  if (T.wild[i] > 0 || (i < T.n && T.apron[i] >= 0) || T.gap[i] || T.edge[i] === 'open' || T.edge[i] === 'verge') return moved;
  const lat = (c.x - T.x[i]) * T.nx[i] + (c.z - T.z[i]) * T.nz[i], side = lat < 0 ? -1 : 1, bit = side < 0 ? 1 : 2; if ((T.cut[i] | T.drop[i] | T.free[i]) & bit || (c.air && c.y > T.high(i, lat) + HIT.over)) return moved;
  const over = Math.abs(lat) - room(T, i, c, side, T.limit[i] - (c.size > 1 ? (c.size - 1) * 1.1 : 0)); if (over > 0 && over < 1.5) { c.x -= T.nx[i] * side * over; c.z -= T.nz[i] * side * over; moved = true; }
  return moved;
}

export function step(T, c, input, dt) {
  if (c.size !== 1 || c.sizeT > 0 || c.spare > 0) sized(c, dt); if (c.flat > 0) input = { ...input, throttle: input.throttle * 0.3 };
  if (input.manual && !c.out) { if (!input.use) c.armed = true; else if (c.armed) useItem(c); } // nothing to press while the car is off the course
  if (c.out > 0) { if (thrown(T, c, dt)) respawn(T, c); return; } // knocked off the course (see crash.js)
  if (c.smack > 0) { c.smack -= dt; tumble(c, dt); if (c.smack < HIT.splat * 0.55) c.vy -= TUNE.gravity * 0.6 * dt; else c.vy = 0; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.speed = 0; if (c.smack <= 0) respawn(T, c); return; } // flat against the far side of a gap (see crash.js)
  if (tumble(c, dt)) input = { ...input, steer: 0, throttle: 0, brake: false };
  if (c.spin > 0) {
    c.spin = Math.max(0, c.spin - dt); c.whirl = (c.spin / c.spinT) * c.turns * Math.PI * 2;
    input = { ...input, steer: 0, throttle: input.throttle * 0.15 };
  }
  const cs = Math.cos(c.h), sn = Math.sin(c.h);
  let vf = c.vx * cs + c.vz * sn, vl = -c.vx * sn + c.vz * cs;
  const surf = SURF[c.surf], H = handling(c.style, input.manual), bike = BIKES.has(c.style), [quick, hold, pull, fast] = feel(c); // H: what this car is good at, see stats.js. The rest: how big it is, see size.js
  const top = (TUNE.maxSpeed * H.top * fast * (surf.speed < 1 ? surf.speed + (1 - surf.speed) * Math.max(big(c), H.rough) : surf.speed) + (c.boost > 0 ? TUNE.boostSpeed * H.boost * (c.zoom > 0 ? TUNE.zoom : 1) : 0) + TUNE.straight * c.run * (input.manual ? 1 : TUNE.rival)) * (input.pace || 1) * (c.off ? VERGE.slow : 1);
  c.steer += (input.steer - c.steer) * Math.min(1, dt * (input.response || 14));
  c.invuln = Math.max(0, c.invuln - dt);

  if (!c.air) {
    c.aim = c.arc = c.leap = null; const turning = Math.abs(input.steer) > 0.5 && vf > 13;
    c.run = clamp(c.run + (Math.abs(c.yaw) < 0.4 && input.throttle > 0.5 && !input.brake && vf > 24 ? 0.75 : -1.8) * dt, 0, 1);
    c.drift = clamp(c.drift + (turning ? 2.1 : -3.2) * dt, 0, 1);
    const target = (c.daze > 0 ? 0.55 : 1) * c.steer * quick * (TUNE.turn + TUNE.driftTurn * c.drift) * clamp(vf / 9, -0.6, 1);
    c.yaw += (target - c.yaw) * Math.min(1, dt * (bike ? 11 : 12)); // a motorbike has to lean over before it turns
    const grip = (c.spin > 0 ? 0.25 : c.daze > 0 ? 0.38 : c.off ? VERGE.grip : 1) * (surf.grip < 1 ? surf.grip + (1 - surf.grip) * H.rough : surf.grip) * H.grip * hold * (TUNE.grip + (TUNE.driftGrip - TUNE.grip) * c.drift);
    const before = Math.abs(vl);
    vl *= Math.exp(-grip * dt);
    vf += (before - Math.abs(vl)) * 0.42; // sliding keeps most of its speed
    if (input.throttle < 0.1 && !input.brake) vf -= vf * 0.55 * dt;
    if (input.brake) vf -= (vf > 0 ? 34 : vf > -7 ? 16 : 0) * dt;
    else if (vf < top) vf += (TUNE.engine * H.engine * pull * (1 - (Math.max(0, vf) / top) ** 2) + (c.boost > 0 ? TUNE.boostPush * H.boost : 0) + 6 * c.run) * input.throttle * dt;
    if (vf > top) vf -= (vf - top) * 2.2 * dt;
    if (bike && c.flipT > 0) vf -= vf * 0.35 * dt; // down on its side, it scrapes to a crawl
    if (tight(T.rolls[c.i]) && vf > 0) vf -= vf * TOLL * Math.max(0, 1 - H.soak / 3) * dt; // whoops shake the speed out of anything not sprung for them
    if (T.lean[c.i]) { const a = TUNE.gravity * TUNE.camber * T.lean[c.i] * dt; vl -= a * (cs * T.nz[c.i] - sn * T.nx[c.i]); vf -= a * 0.4 * (cs * T.nx[c.i] + sn * T.nz[c.i]); } // pulled towards the low side
    if (!T.wild[c.i]) vf -= TUNE.gravity * TUNE.climb * T.slope[c.i] * (cs * T.tx[c.i] + sn * T.tz[c.i]) * dt; // slower uphill, faster down
  } else { c.yaw += (c.steer * 0.7 - c.yaw) * Math.min(1, dt * 3); if (c.aim !== null) c.h = wrap(c.h + wrap(c.aim - c.h) * Math.min(1, dt * 4.5)); } // in the air the nose settles the way you are going, so you land facing down the road
  c.boost = Math.max(0, c.boost - dt); c.zoom = c.boost > 0 ? Math.max(0, c.zoom - dt) : 0;
  c.h = wrap(c.h + (c.yaw + c.twist) * dt);
  c.slip = c.air ? 0 : vl;

  const c2 = Math.cos(c.h), s2 = Math.sin(c.h);
  if (c.air) {
    c.vy -= TUNE.gravity * dt; c.airT += dt; stunt(T, c, input.trick || 0, dt, input.turn || 0, input.keep || 0);
    if (c.arc && !(c.flipT > 0 || c.spin > 0 || c.whirl > 0)) { const k = Math.min(1, dt * 3.5); c.vx += (c.arc[0] - c.vx) * k; c.vz += (c.arc[1] - c.vz) * k; } // bumped in mid-air: back to the line it took off on. Take off crooked, or get hit by something worse, and it is no help
  }
  else { // velocity is held in the car's old frame, so turning creates slide
    c.vx = vf * cs - vl * sn; c.vz = vf * sn + vl * cs;
  }
  c.x += c.vx * dt; c.z += c.vz * dt;
  c.speed = c.vx * c2 + c.vz * s2;

  const prev = T.prog(c.i), i = (c.i = gateway(T, c, follow(T, c, locate))), now = T.prog(i);
  if (prev > T.n * 0.75 && now < T.n * 0.25) { c.lap++; c.crossed = true; }
  else if (prev < T.n * 0.25 && now > T.n * 0.75) c.lap--;
  const dx = c.x - T.x[i], dz = c.z - T.z[i];
  c.lat = dx * T.nx[i] + dz * T.nz[i];
  const along = dx * T.tx[i] + dz * T.tz[i];
  const short = i < T.n ? T.apron[i] : -1, wild = T.wild[i] > 0 || short >= 0, lay = wild ? T.lay(c.x, c.z) : 0; // open ground has its own height, or none past its edges
  const bit = c.lat < 0 ? 1 : 2, open = T.cut[i] & bit, off = pitted(T, c, i) || (T.lost && T.lost[i] * c.lat > T.lostAt) || (wild ? lay === -Infinity : !!(T.drop[i] & bit) && !open && Math.abs(c.lat) > T.limit[i] + 0.3); // lost: half the road has fallen away
  const gap = (T.gap[i] === 1 && short < 0) || off; // off the side of a pier counts as a gap
  const free = !wild && !gap && (T.free[i] & bit) > 0, out = free && Math.abs(c.lat) > T.limit[i], flat = out ? level(T, i, c.lat) : 0, slope = flat ? T.slope[i] - flat * ((T.hump[T.next(i, 1)] - T.hump[T.next(i, -1)]) / (2 * T.step)) : T.slope[i]; // beside the road, where nothing stands: see verge.js. The jumps are only as wide as the road
  const ground = gap ? -Infinity : wild ? lay : out ? T.beside(i, c.lat) + slope * along : Math.max(T.y[i] + T.slope[i] * along + T.lean[i] * c.lat, T.sea.y > -900 ? T.afloat(c.x, c.z) : -Infinity);
  const lim = T.limit[short >= 0 ? short : i] - (c.size > 1 && !wild ? (c.size - 1) * 1.1 : 0); // a huge car needs more room
  // A barrier stops the bodywork, so the middle of the car stops short of it by as far as the car reaches that way (see shape.js). High in the air it is above the barrier
  if (!T.face) faces(T); const most = wild || open || (c.air && c.y > T.high(i, c.lat) + HIT.over) ? lim : room(T, i, c, c.lat < 0 ? -1 : 1, lim);
  if (T.funnel[i] && short < 0 && !gap && !c.over) { // the last of the open ground narrows to the mouth of the road (see shape.js): eased in, not stopped
    const side = c.lat < 0 ? -1 : 1, wide = Math.abs(c.lat) - room(T, i, c, side, lim), ox = T.nx[i] * side, oz = T.nz[i] * side, vn = c.vx * ox + c.vz * oz;
    // Only a car on its way to the mouth and near enough to be let in: one further out has missed it, and one heading out across the ground is going somewhere else
    if (wide > 0 && Math.abs(c.lat) < T.funnel[i] + HIT.stray && c.vx * T.tx[i] + c.vz * T.tz[i] > Math.abs(vn)) { const fix = wide * Math.min(1, 8 * dt), slow = Math.min(1, 10 * dt); c.x -= ox * fix; c.z -= oz * fix; c.lat -= side * fix; if (vn > 0) { c.vx -= ox * vn * slow; c.vz -= oz * vn * slow; } }
  }
  const flare = !wild && !gap && !c.over && !(T.drop[i] & bit && !open) ? T.taper[i * 2 + (c.lat < 0 ? 0 : 1)] : Infinity;
  // The road narrows to the end of a barrier (see shape.js), so at a fork a computer driver is steered on to one road or the other and not into the point between them:
  // it does not see the end coming. A person does, and meets the end itself: steered by something that is not there, on a narrow road, they are thrown off their line
  if (!input.manual && flare < (open ? Infinity : T.face[i] - 0.05) && !(c.air && c.y > T.high(i, c.lat) + HIT.over)) {
    const side = c.lat < 0 ? -1 : 1, wide = Math.abs(c.lat) - Math.max(Math.min(lim, 1), flare - lean(T, i, body(c), side)), ox = T.nx[i] * side, oz = T.nz[i] * side, vn = c.vx * ox + c.vz * oz;
    // Only a car going along this road and near that line: one crossing it, or well outside, is on the other road where two meet
    if (wide > 0 && wide < 2.5 && Math.abs(c.vx * T.tx[i] + c.vz * T.tz[i]) > Math.abs(vn)) { const fix = Math.min(wide, 0.6); c.x -= ox * fix; c.z -= oz * fix; c.lat -= side * fix; if (vn > 0) { c.vx -= ox * vn; c.vz -= oz * vn; } }
  }

  // Edges
  if (gap && !off && !wild && c.loose >= 0) { const to = strayed(T, c, i, Math.abs(c.lat) - lim); if (to >= 0) return putBack(T, c, to, 8); } // open ground that ends in a ramp, and you went past the side of it
  if (c.over && free) c.over = 0; // over open ground after all
  if (c.over && (!c.air || c.y < (gap ? T.y[i] - 1.5 : ground + 0.4))) { if (Math.abs(c.lat) > lim + 4) return putBack(T, c, rerun(T, c), 8); c.over = 0; } // flew over the barrier and came down off the road
  if (c.air && !c.fell && !gap && !wild && !free && T.edge[i] !== 'open' && !T.closed[i] && Math.abs(c.lat) > lim && c.y > T.high(i, c.lat) + HIT.over) c.over = 1;
  if (c.over && c.air && !(T.drop[i] & bit) && Math.abs(c.lat) > lim - 1.5) { // high over a barrier: drawn back towards the road, so that you come down on it
    const side = Math.sign(c.lat), over = Math.abs(c.lat) - lim + 1.5, ox = T.nx[i] * side, oz = T.nz[i] * side, vn = c.vx * ox + c.vz * oz, fix = Math.min(over * 5, 16) * dt, slow = Math.min(1, 9 * dt); c.x -= ox * fix; c.z -= oz * fix; c.lat -= side * fix;
    if (vn > 0) { c.vx -= ox * vn * slow; c.vz -= oz * vn * slow; if (c.arc) { c.arc[0] -= ox * vn * slow; c.arc[1] -= oz * vn * slow; } }
  }
  if (free && Math.abs(c.lat) > most) { // as far out as you can go: eased back in, not stopped
    const side = Math.sign(c.lat), over = Math.abs(c.lat) - most, ox = T.nx[i] * side, oz = T.nz[i] * side, vn = c.vx * ox + c.vz * oz, fix = Math.min(over * 8, 24) * dt, slow = Math.min(1, 9 * dt); if (over > 22 && !c.air) return putBack(T, c, rerun(T, c), 8);
    c.x -= ox * fix; c.z -= oz * fix; c.lat -= side * fix; if (vn > 0) { c.vx -= ox * vn * slow; c.vz -= oz * vn * slow; if (c.arc) { c.arc[0] -= ox * vn * slow; c.arc[1] -= oz * vn * slow; } }
  } else if (!c.over && !gap && !(open && Math.abs(c.lat) < lim + 3) && !(T.drop[i] & bit && !open) && Math.abs(c.lat) > most) {
    const side = Math.sign(c.lat), ox = T.nx[i] * side, oz = T.nz[i] * side;
    if (c.air && c.y < ground - (c.fell && T.path[i] === T.path[c.safe] ? 0.3 : 1.5)) return smack(c) || respawn(T, c); // fell: it went off the side of this road further back, and the barrier here must not haul it up again. Another road below is a place to land
    const vn = c.vx * ox + c.vz * oz, edge = T.edge[short >= 0 ? short : i]; // short of the landing it is the open ground's own edge, not that of a road that is not there: turn round, drive back past where you came down, and nothing should stop you
    if (edge === 'open') { // soft edge: deep water and dunes drag you back
      const over = Math.abs(c.lat) - lim;
      c.vx -= ox * (over * 9 + Math.max(0, vn) * 3) * dt; c.vz -= oz * (over * 9 + Math.max(0, vn) * 3) * dt;
      c.vx *= 1 - 0.9 * dt; c.vz *= 1 - 0.9 * dt;
    } else {
      const push = Math.abs(c.lat) - most;
      const to = strayed(T, c, i, Math.abs(c.lat) - lim); if (to >= 0) return putBack(T, c, to, 8); if (breach(T, c, side, vn, ground)) return; // otherwise it only stops you, however fast you hit it
      const fix = push > 1 ? Math.max(0.6, push * 0.15) : push; // from well outside you slide back on over a few steps, not all at once
      c.x -= ox * fix; c.z -= oz * fix; c.lat = side * (most + push - fix);
      if (vn > 0) {
        const back = 1.35 + (T.map.bounce ? T.map.bounce - 0.35 : 0); c.vx -= ox * vn * back; c.vz -= oz * vn * back; if (T.map.bounce && vn > 7) c.bounced = vn;
        const keep = 1 - clamp(vn * (T.map.bounce ? 0.004 : 0.008), 0, 0.3); // (a third less than when the middle of the car was what touched: bodywork touches sooner, so faster into the wall, and the same mistake should cost the same)
        c.vx *= keep; c.vz *= keep;
        if (vn > 3) { c.hit = Math.max(c.hit, vn); c.scrape = { i, side, v: vn }; }
        // Nudge the nose along the wall so you never get wedged.
        const th = Math.atan2(T.tz[i], T.tx[i]);
        const diff = wrap(th - c.h);
        if (Math.abs(diff) < 2) {
          c.h = wrap(c.h + diff * clamp(vn * 0.03, 0.03, 0.4));
          // It turns about the corner that touches, not about its middle: as it straightens it has more room, and it takes that at once.
          // Left to creep out to the wall again before the next nudge, a car nose-in at no speed would sit there
          const more = push <= 1 ? room(T, i, c, side, lim) - most : 0; if (more > 0) { c.x += ox * more; c.z += oz * more; c.lat += side * more; }
        }
      }
    }
  }

  // Solid things on open ground
  const held = T.hold[i], ends = T.ends[i]; // ends: where a wall or fence stops, see shape.js
  if (held || ends) for (const S of held && ends ? held.concat(ends) : held || ends) {
    if (c.y > S.y + S.h || c.y < S.y - 3) continue; const p = sink(S, c); if (!p) continue; if (S.soft) { if (!(S.flatT > 0)) { S.flatT = 8; S.way = Math.atan2(c.vz, c.vx); } continue; } /* a small tree: over it goes, and nothing happens to you */ if (S.crush && (S.flatT > 0 || c.size > 1.35)) { if (!(S.flatT > 0)) c.crushed = S; S.flatT = 9; continue; } // squashed flat, and anybody can drive over it for a while
    c.x += p[0] * p[2]; c.z += p[1] * p[2]; const vn = c.vx * p[0] + c.vz * p[1]; if (vn >= 0) continue;
    if (S.kick) { const k = Math.max(S.kick, -vn * 1.1); c.vx += p[0] * (k - vn); c.vz += p[1] * (k - vn); c.bumped = S; continue; }
    const tx = -p[1], tz = p[0];
    if (S.end) { c.rub = 1; // The end of a barrier shoulders you aside more than it stops you: across the road it is as solid as the barrier, along the road a third as much, and it does not throw you back
      const mid = c.lat < 0 ? 2 : -2, e = Math.sign((T.tx[i] + T.nx[i] * mid) * tx + (T.tz[i] + T.nz[i] * mid) * tz) || 1; if (vn > -8) { c.vx += tx * e * 26 * dt; c.vz += tz * e * 26 * dt; } // off it towards the middle of the road you are on
      const a = (p[0] * T.tx[i] + p[1] * T.tz[i]) * 0.3, l = p[0] * T.nx[i] + p[1] * T.nz[i], m = Math.hypot(a, l), qx = m > 0.05 ? (T.tx[i] * a + T.nx[i] * l) / m : p[0], qz = m > 0.05 ? (T.tz[i] * a + T.nz[i] * l) / m : p[1], vq = c.vx * qx + c.vz * qz;
      if (vq < 0) { c.vx -= qx * vq; c.vz -= qz * vq; if (vq < -3) c.hit = Math.max(c.hit, -vq); }
      c.h = wrap(c.h + wrap(Math.atan2(tz * e + T.tz[i], tx * e + T.tx[i]) - c.h) * clamp(-vn * 0.03, 0.06, 0.35)); continue; // and the nose comes round to the road, not across it
    }
    // Slide off round the nearest end, so nobody is left pushing against it.
    const e = Math.sign(S.wall ? T.tx[i] * tx + T.tz[i] * tz : S.r ? cs * tx + sn * tz : (c.x - S.x) * tx + (c.z - S.z) * tz) || 1; if (vn > -8) { c.vx += tx * e * 26 * dt; c.vz += tz * e * 26 * dt; }
    c.vx -= p[0] * vn * 1.35; c.vz -= p[1] * vn * 1.35; if (vn < -3) c.hit = Math.max(c.hit, -vn);
    const turn = wrap(Math.atan2(p[0], -p[1]) - c.h), way = S.wall ? wrap(Math.atan2(tz * e, tx * e) - c.h) : Math.abs(turn) < Math.PI / 2 ? turn : wrap(turn + Math.PI); c.h = wrap(c.h + way * clamp(-vn * 0.03, S.wall ? 0.06 : 0.03, 0.35)); // glance off along its side
  }

  // Height
  if (c.air && !c.arc && !c.fell && gap && !off) { const J = T.jumpOf[i], along2 = c.vx * T.tx[i] + c.vz * T.tz[i]; if (J && i !== J.lip && T.next(J.lip, i > J.lip ? Math.min(8, i - J.lip) : 8) === i && Math.abs(c.y - T.y[J.lip]) < 0.8 && along2 > 13) takeOff(T, c, J, along2, input.manual); } // off a bump just before the ramp: it is still a jump
  if (c.air) {
    if (c.sunk && c.y < T.y[i] - 11) return respawn(T, c);
    if (wild && off && c.y < T.y[i] - 1 && !c.fell) c.fell = 1;
    if (bike && !c.flipT && c.vy < 0 && (gap && !off ? shortfall(T, c, i) : c.fell && c.y < T.y[i] - 1.6)) plummet(c); // is not going to make it
    c.y += c.vy * dt; const under = T.under(c.x, c.z, c.y);
    if (c.y <= ground && !wild && c.airT < 0.12 && c.vy > 0 && c.vy > slope * (c.vx * T.tx[i] + c.vz * T.tz[i]) - 1) c.y = ground + 0.02; // still leaving
    else if (c.y <= ground) {
      if (c.y < ground - 2.2) return smack(c) || respawn(T, c);
      const clean = c.leap && !c.leap.help && !(c.flipT > 0) && landed(T, c.leap, c); c.leap = null; // a big jump, down in its landing strip
      if (wild && !clean && c.vy < -8 && T.springy(c.x, c.z)) { c.landed = Math.max(c.landed, -c.vy * 0.4); c.y = ground + 0.02; c.vy = Math.min(8, -c.vy * 0.4); return; } // sofa springs
      let hard = -c.vy; const hump = wild ? T.moundAt(c.x, c.z) > 0.1 : !flat && T.lump[i];
      if (clean) { hard = Math.min(hard, 6); sweet(T, c, i, input.manual, wild); }
      else if (c.airT > 0.28 && (hump || (!wild && !flat && T.ramp[i] > 0.15))) { // any jump: smoothly down the far ramp gives you a boost. On a BMX jump, flat beyond it costs you
        const go = wild ? (T.lay(c.x + c.vx * 0.02, c.z + c.vz * 0.02) - T.lay(c.x - c.vx * 0.02, c.z - c.vz * 0.02)) * 25 : T.slope[i] * (c.vx * T.tx[i] + c.vz * T.tz[i]); hard = Math.max(0, go - c.vy); if (hard < SMOOTH + H.soak && go < -3) sweet(T, c, i, input.manual, wild); else if (hard > HARD + H.soak) { const k = hump ? 1 - clamp((hard - HARD - H.soak + 1) * 0.04, 0, 0.18) : 1; c.vx *= k; c.vz *= k; c.flow = 0; }
      }
      c.airT = 0; c.landed = Math.max(c.landed, hard); c.air = c.low = false; c.y = ground; c.fell = c.lost = 0; if (bike && input.manual && hard > CRASH + H.soak && !clean) rollOver(c, i % 2 ? 1 : -1, 0, -1, 'hard'); c.vy = wild ? 0 : clamp(slope * (c.vx * T.tx[i] + c.vz * T.tz[i]), -12, 12); // follow the slope, or a downhill landing bounces
      if (c.trick || c.did || c.bank || c.loop || c.loopV || c.loops) touchdown(T, c, i, input.manual, wild);
    } else if (under && c.vy <= 0 && c.y <= under.y && !(!wild && Math.abs(c.lat) <= lim && ground > under.y - 1.6)) { // on the way up you come past from below. A road that dips just under the table still catches you
      if (under.pool) { c.dunk = { x: c.x, y: under.y, z: c.z }; return respawn(T, c); }
      // Landed on the table: skid, perhaps off the edge, then get put back.
      if (c.vy < -4) { c.landed = Math.max(c.landed, -c.vy); if (under.wet) c.plunge = { x: c.x, z: c.z }; }
      const k = Math.exp(-2.2 * dt); c.vx *= k; c.vz *= k; c.y = under.y; c.vy = 0; c.lost += dt; if (c.lost > 0.9) return respawn(T, c);
    } else if (c.y < T.deep || (gap && !off && c.y < Math.min(T.y[i], jumpEnd(T, i)) - 5)) return respawn(T, c);
  } else {
    const along2 = c.vx * T.tx[i] + c.vz * T.tz[i];
    const J = !off && gap && T.jumpOf[i]; if (J && along2 > 13) takeOff(T, c, J, along2, input.manual); else if (off) { c.air = true; c.vy = 0; c.fell = 1; } else if (gap) c.air = true;
    else if (T.pop[i] && !wild && !out && along2 > 16) { c.y = Math.max(c.y, ground); hop(T, c, i, along2, input.manual); }
    else {
      const free = c.y + (c.vy - TUNE.gravity * dt) * dt, held = wild ? c.vy < 2 && T.moundAt(c.x, c.z) > 0 : (!out && T.lump[i]) || (T.lift[i] && along2 * along2 * T.bow[i] < TUNE.gravity * 2.4); // held: a BMX jump only lets go of you at its lip, not as you roll over its far edge, and the springs keep the wheels down over the top of a hill
      if (T.lean[i] && !out) { c.vy = clamp(T.slope[i] * along2 + T.lean[i] * (c.vx * T.nx[i] + c.vz * T.nz[i]), -12, 12); c.y = ground; } // on road that leans, the wheels stay down
      else if (free > ground + 0.05 && along2 > 16 && !held) c.air = true;
      else if (!wild && !held && !out && along2 > 16 && along2 * along2 * T.bow[i] > TUNE.gravity * 1.1) { c.air = true; c.y = Math.max(c.y, ground); c.vy = clamp(T.slope[i] * along2, -14, 14); c.aim = Math.atan2(c.vz, c.vx); } // over a crest, the way the road was pointing
      else {
        c.vy = wild ? clamp((ground - c.y) / dt, -12, 12) : clamp(slope * along2, -12, 12); c.y = ground; if (tight(T.rolls[i])) c.y += (T.skim[i] + T.lean[i] * c.lat - ground) * clamp((along2 - 16) / 24, 0, 0.8); // fast over whoops, the wheels only touch the tops
        if (wild) { const gx = T.lay(c.x + 1, c.z) - T.lay(c.x - 1, c.z), gz = T.lay(c.x, c.z + 1) - T.lay(c.x, c.z - 1); if (Math.abs(gx) < 4 && Math.abs(gz) < 4) { c.vx -= gx * 7 * dt; c.vz -= gz * 7 * dt; } } // the sides of a bowl roll you back in
      }
    }
  }
  { // leaning with the road: side to side, and nose up or down when you point across it
    const over = c.air || gap || wild || (out && Math.abs(c.lat) > 12.6) ? 0 : T.lean[i]; c.tilt += (Math.atan(over * (c2 * T.nz[i] - s2 * T.nx[i])) - c.tilt) * Math.min(1, dt * (c.air ? 4 : 16)); c.tip = Math.atan(over * (c2 * T.nx[i] + s2 * T.nz[i]));
  }
  c.off = c.air ? c.off : out && Math.abs(c.lat) > T.limit[i] + 0.4;
  if (!c.air && !gap) {
    c.surf = T.skin?.(c, i) || (wild && lay < -0.3 && T.surf[i] === 'sand' && !T.dry ? 'water' : T.surf[short >= 0 ? short : i]); if (T.map.dirt && c.surf === 'tarmac' && earthen(T, i)) c.surf = 'loam'; for (const S of T.spills) if (inSpill(S, c.x, c.z)) c.surf = S.surf; if (c.off) c.surf = T.map.rough || (T.dry ? 'rug' : { snow: 'snow', sand: 'sand' }[T.land[i]] || 'lawn');
    if (Math.abs(c.lat) < lim * 0.8 && (i >= T.n || T.clear[i])) c.safe = i;
    const rise = wild ? (T.lay(c.x + c2 * 1.5, c.z + s2 * 1.5) - T.lay(c.x - c2 * 1.5, c.z - s2 * 1.5)) / 3 : 0;
    if (wild) c.pitch += ((Math.abs(rise) < 2 ? Math.atan(rise) : 0) - c.pitch) * Math.min(1, dt * 16);
    else c.pitch += (Math.atan(slope * (tight(T.rolls[i]) ? 1 - clamp((c.speed - 16) / 24, 0, 0.8) : 1)) * Math.sign(Math.cos(c.h - Math.atan2(T.tz[i], T.tx[i])) || 1) + c.tip - c.pitch) * Math.min(1, dt * 16);
  } else c.pitch += ((c.fell && !c.lost ? -1.25 : clamp(Math.atan2(c.vy, Math.max(20, Math.hypot(c.vx, c.vz))) * 0.85, -0.42, 0.6)) - c.pitch) * Math.min(1, dt * (c.fell ? 2.6 : 5)); // follows the flight, and goes nose first over an edge
}

// Over a gap and on the way down: whether it will be too low by the time it gets to the other side
function shortfall(T, c, i) {
  const J = T.jumpOf[i]; if (!J) return false; const v = c.vx * T.tx[i] + c.vz * T.tz[i], left = (i < T.n ? (J.land - i + T.n) % T.n : J.land - i) * T.step; if (left < 0) return false; if (v < 1) return c.y < T.y[i] - 1.6;
  const t = left / v; return c.y + c.vy * t - (TUNE.gravity / 2) * t * t < T.y[J.land] - 3.5;
}
function jumpEnd(T, i) { const J = T.jumpOf[i]; return J ? T.y[J.land] : 0; }

// Holes in the road (see Pit in hazards.js): once most of the car is over one it tips in, and there is no climbing out
function pitted(T, c, i) {
  if (c.sunk) return true; const P = T.pits?.[i]; if (!P || c.invuln > 0.6 || c.y > T.y[i] + 0.3 || Math.hypot(c.x - P.x, c.z - P.z) > P.r - 0.9) return false;
  c.sunk = P; c.fell = 1; c.air = true; c.vy = -2; c.boost = 0; return true;
}

export function respawn(T, c) {
  if (!T.dry && c.y < 0.5) c.plunge = { x: c.x, z: c.z };
  let i = c.safe;
  for (let k = 0; k < 40; k++) {
    const J = T.jumpOf[T.next(i, k)] || T.jumpOf[T.next(i, -k)];
    if (J && T.path[J.lip] === T.path[i]) {
      let again = c.fell || J.lip >= T.n || Math.abs(c.lat) > T.limit[c.i] + 0.8; if (again && J.lip < T.n) { const key = `${c.lap} jump ${J.lip}`; c.tries = c.tried === key ? c.tries + 1 : 1; c.tried = key; again = c.tries < 4; } // and nobody is made to try a fourth time
      i = again ? T.next(J.lip, -34 - (J.lip < T.n ? further(T, J) : 0)) : T.next(J.land, 8); break;
    } // a short jump on the main road restarts just past the gap; on a side road, or off the side, you do it again
  }
  const B = i >= T.n ? T.branches[T.path[i]] : null; if (B) { const key = `${c.lap} ${B.id}`; c.tries = c.tried === key ? c.tries + 1 : 1; c.tried = key; } // three misses in a lap and you are let off
  if (B && (B.retry || c.tries > 2)) { i = (B.from + 34) % T.n; if (c.route !== null) c.route = -1; } // the riskiest roads cost you the whole short cut: back to the main road where they began
  for (let k = 0; k < 60 && i < T.n && !T.clear[i]; k++) i = T.next(i, -1);
  putBack(T, c, i, 12);
}
function putBack(T, c, i, speed) {
  const wasLate = T.prog(c.i) > T.n * 0.75 && T.prog(i) < T.n * 0.25;
  if (wasLate) { c.lap++; c.crossed = true; } else if (T.prog(c.i) < T.n * 0.25 && T.prog(i) > T.n * 0.75) c.lap--; // back behind the line: crossing it again is not another lap
  const lap = c.lap;
  place(T, c, i, T.lost?.[i] ? -T.lost[i] * 3.6 : 0, speed); // on the half that is left, if some of the road has gone
  c.lap = lap; c.respawned = 1; c.invuln = 1.5; c.mid = i < T.n && T.wild[i] > 0; // it is in the middle: heading across for a line on the far side of something would take it into the thing it was put back from
}

export function aiInput(T, c, cars, time, playerProgress, avoid = [], train = null, goal = null) { // goal: where across the road to aim, for a pickup or boost
  const open = c.i < T.n && T.wild[c.i], look = Math.round((AI.base + c.speed * AI.look) * (open ? 0.62 : 1));
  const t = T.next(c.i, look, c.route);
  // Ease around slower cars ahead.
  let dodge = 0; const wide = T.wide[t]; // a wider stretch is for overtaking: pull out sooner and further, and spread over three lanes
  for (const o of cars) if (o !== c) {
    const ahead = T.ahead(c.i, o.i);
    const see = 15.5 + wide * 3, both = ((FOOT[c.style] || FOOT[0])[2] * c.size + (FOOT[o.style] || FOOT[0])[2] * o.size) + 0.8; // room for the two of them side by side, and a little over
    if (ahead > 0 && ahead < see && Math.abs(o.lat - c.lat) < Math.max(3.4, both)) dodge += (c.lat >= o.lat ? 1 : -1) * (1 - ahead / see) * (4 + wide);
  }
  // A few like to lean on whoever is alongside, where the road has sides.
  if (c.id % 3 === 1 && c.i < T.n && !T.wild[c.i] && !T.drop[c.i] && !c.daze && Math.sin(time * 1.1 + c.wobble) > 0.2) for (const o of cars) if (o !== c && !o.out) {
    const dx = o.x - c.x, dz = o.z - c.z, f = dx * Math.cos(c.h) + dz * Math.sin(c.h), s = dz * Math.cos(c.h) - dx * Math.sin(c.h);
    if (Math.abs(f) < 3.6 && Math.abs(s) < 6.5 && Math.abs(o.y - c.y) < 1.5) { dodge += Math.sign(s) * 7; break; }
  }
  // Some drivers spot oil in time.
  for (const s of avoid) if (!s.w) {
    const ahead = T.ahead(c.i, s.i);
    if (ahead > 0 && ahead < 32 && Math.abs(s.lat - c.lat) < 4.7 && (s.id * 7 + c.id * 3) % 10 < 5) dodge += (c.lat >= s.lat ? 1 : -1) * (1 - ahead / 40) * 6;
  }
  c.bias += (dodge + Math.sin(time * 0.35 + c.wobble) * 1.3 * (c.wander || 1) - c.bias) * 0.03;
  const room = Math.min(7 + wide, T.limit[t] - 1.7); let off = clamp(goal === null ? T.line[t] + ((c.id % 3) - 1) * wide * 1.3 + c.bias : goal + dodge * 0.5, -room, room);
  // Line up early for a side road.
  const J = c.route >= 0 && c.i < T.n && t < T.n ? T.branches[c.route] : null, soon = J && (J.from - c.i + T.n) % T.n < 80; if (soon) off = clamp(off * 0.4 + J.side * 3.5, -room, room);
  // Open ground: each driver takes one of the planned lines, a different one each lap.
  const W = t < T.n ? T.wayOf[t] : -1, way = c.mid ? 0 : (c.id * 5 + Math.max(0, c.lap) + W) % 3; if (W < 0) c.mid = false; if (W >= 0 && !soon) { const Y = T.ways[W]; off = Y.lat[way][(t - Y.from + T.n) % T.n] + c.bias * 0.25; }
  // Coming off open ground: line up with the way back onto the road.
  const G = c.i < T.n && (T.wild[c.i] || !(J && (J.from - c.i + T.n) % T.n < 110)) ? T.gateIn[c.i] : 0; if (G) off *= G > 50 ? 1 : 0.55;
  // Solid things in the road: aim for whichever side has space.
  for (const s of avoid) if (s.w) {
    const ahead = T.ahead(c.i, s.i), need = s.w + 1.9;
    if (ahead < 48 && T.path[s.i] === T.path[c.i] && Math.abs(off - s.lat) < need) { const l = s.lat - need, r = s.lat + need, R = T.limit[s.i] - 1.3; off = r > R ? Math.max(-R, l) : l < -R ? Math.min(R, r) : Math.abs(off - l) < Math.abs(off - r) ? l : r; }
  }
  const px = T.x[t] + T.nx[t] * off, pz = T.z[t] + T.nz[t] * off;
  const vh = Math.atan2(c.vz, c.vx);
  const mixed = c.speed > 6 ? wrap(vh + wrap(c.h - vh) * AI.mix) : c.h;
  // Pure pursuit: the turn rate whose arc passes through the target point.
  const err = wrap(Math.atan2(pz - c.z, px - c.x) - mixed);
  const rate = (2 * Math.sin(clamp(err, -1.5, 1.5)) * Math.max(8, c.speed)) / Math.hypot(px - c.x, pz - c.z);
  const steer = clamp((rate * AI.gain) / (TUNE.turn + TUNE.driftTurn * c.drift), -1, 1);
  const gap = playerProgress - (c.lap * T.n + T.prog(c.i));
  const pace = c.skill * (T.map.pace || 1) * (1 + clamp(gap / (T.n * 0.5), -c.lag, c.chase) + CATCH.rivals * far(gap) - CATCH.wait * far(-gap)), at = T.next(c.i, Math.round(c.speed * 0.3), c.route);
  let want = Math.min(T.speed[at] * pace, Math.max(T.speed[at], T.cap?.[at] || 56)); // in a hurry, but never too fast for a jump
  const own = way === 2 && at < T.n && T.wayOf[at] === W ? T.ways[W]?.own?.[(at - T.ways[W].from + T.n) % T.n] : 0; if (own) want = Math.min(want, own);
  if (T.wild[c.i] || T.wild[T.next(c.i, 25, c.route)] || T.wild[T.next(c.i, 50, c.route)]) want = Math.min(want * AI.care, AI.open);
  // Level crossing: most drivers stop for the train, a few chance it.
  c.waiting = false;
  if (train) {
    const d = T.ahead(c.i, train.i) - 7;
    if (d > -1 && d < 50 && T.path[c.i] < 0 && train.blocked(d / Math.max(9, c.speed)) && (train.count + c.id * 3) % 7) { want = Math.min(want, Math.sqrt(36 * Math.max(0, d - 1))); c.waiting = c.speed < 5; }
  }
  return { steer, throttle: c.speed < want ? 1 : 0, brake: c.speed > want + 5, pace };
}

// Gentle help for the player: letting go settles the car along the road, and
// holding a turn is trimmed towards what the corner needs. Set to 0 for none.
export const ASSIST = { settle: 0.4, trim: 0.5, hold: 0.5 };
export function setHelp(k) { ASSIST.settle = 0.4 * k; ASSIST.trim = 0.5 * k; ASSIST.hold = 1 - 0.5 * k; } // 1 is the tuned amount, 0 is none
export function assist(T, c, input) {
  const t = T.next(c.i, Math.round(8 + c.speed * 0.4)), free = T.wild[c.i] > 0, room = Math.min(free ? 60 : 6 + T.wide[t], T.limit[t] - 1.6);
  const off = clamp(c.lat, -room, room);
  const px = T.x[t] + T.nx[t] * off, pz = T.z[t] + T.nz[t] * off;
  const vh = c.speed > 6 ? Math.atan2(c.vz, c.vx) : c.h, dir = wrap(vh + wrap(c.h - vh) * 0.5);
  const err = clamp(wrap(Math.atan2(pz - c.z, px - c.x) - dir), -1.5, 1.5);
  const need = clamp((2 * Math.sin(err) * Math.max(8, c.speed)) / Math.hypot(px - c.x, pz - c.z) / (TUNE.turn + TUNE.driftTurn * c.drift), -1, 1);
  const s = input.steer, gate = free ? T.gateIn[c.i] || 0 : 0, near = gate ? Math.min(1, (75 - gate) / 45) : 0; // near the way back on to the road, the same help as on the road lines you up with it
  if (Math.abs(s) < 0.1) return { ...input, manual: true, steer: need * ASSIST.settle * (free ? 0.3 + 0.7 * near : 1) };
  if (free && near < 0.3) return { ...input, manual: true, steer: s * (0.5 + ASSIST.hold * 0.4) }; // you choose the way on open ground
  // The car always answers the way you press, even against the bend.
  const side = Math.sign(s), pull = Math.max(0.4 * Math.abs(s), side * (s * ASSIST.hold + need * ASSIST.trim));
  return { ...input, manual: true, steer: side * Math.min(1, pull) };
}

export class Race {
  constructor(T, { laps, autopilot = false, play = true, crowd = 1, routes = true, level = {}, field = FIELD } = {}) {
    this.level = level; // how good the others are and where you start: see tournament.js
    this.T = T; this.laps = laps || T.map.laps; this.autopilot = autopilot;
    this.cars = Array.from({ length: field }, (_, id) => makeCar(id));
    this.routes = routes; this.all = this.cars; this.solo = false;
    this.pick = 0; // which car the player drives
    this.turn = 0; // which of their cars the drivers bring, a bit or two each, and above the first three who turns up
    this.duel = null; // set for a race against a friend, see duel.js
    this.play = play ? new Play(T, { crowd }) : null;
    this.reset();
  }
  human(c) { return c.id === 0 && !this.autopilot && !c.finished; }
  // Other laps or rivals from the next reset on, see rules.js
  rules(laps, level) { this.level = level; if (this.solo) this.full = laps; else this.laps = laps; }
  // A time trial: nobody else on the track, and laps for as long as you like. Reset afterwards.
  alone(on) { if (on === this.solo) return; this.solo = on; this.cars = on ? [this.all[0]] : this.all; if (on) { this.full = this.laps; this.laps = Infinity; } else this.laps = this.full; }
  // Only the first few of the cars, for a race against a friend
  crew(n) { this.cars = this.all.slice(0, n); }
  reset() {
    if (this.play) this.play.duel = this.duel; this.play?.reset();
    // The player starts mid-pack, unless the level says otherwise.
    const L = this.level, R = this.all.length - 1, grid = this.duel ? this.duel.grid : this.solo ? [] : Array.from({ length: R }, (_, k) => k + 1); if (!this.duel) grid.splice(L.slot ?? Math.ceil(R / 2), 0, 0);
    this.time = 0; this.count = 3.6; this.over = false;
    grid.forEach((id, slot) => {
      const c = this.cars[id] = Object.assign(this.cars[id], makeCar(id), id ? L.rivals : null); if (id && L.pace) c.skill = skillOf(((id - L.lead + R) % R) + 1) * L.pace;
      place(this.T, c, -5 - Math.floor(slot / 2) * 7 - (slot % 2) * 3, this.solo ? 0 : slot % 2 ? 3.6 : -3.6);
      c.lap = -1; c.crossed = false; // crossing the line starts lap 0
    });
    this.dress(); this.duel?.reset();
    this.rank();
  }
  // Whoever owns the car you picked drives your old one instead, so no two cars share a colour. Each of the others brings one of their own. Ride a motorbike
  // and all of them come on theirs while the cars are put away (BIKES_ONLY in shape.js; three in four otherwise): whoever has two brings the first or, on a bit of `turn`,
  // the second, and whoever owns yours takes one that nobody here has or owns.
  // Drive a car and now and then one rides (one in four). The number in `turn` decides, a bit for each car past the first nine.
  dress() {
    if (this.duel) return this.duel.dress();
    const who = lineUp(this.turn >> 3, this.all.length), first = DRIVERS.length, riding = BIKES.has(this.pick), all = riding && BIKES_ONLY, bit = (k) => (this.turn >> (k - first)) & 1, home = (w) => [...BIKES].find((k) => OWNER[k] === w);
    for (const c of this.cars) {
      c.who = who[c.id]; c.name = DRIVERS[c.who].name; let spare = 0; for (let k = first; k < OWNER.length; k++) if (OWNER[k] === c.who && (!BIKES.has(k) ? bit(k) && !all : riding ? (all ? k === home(c.who) || bit(k) : !(bit(k) && bit(k + 1))) : bit(k) && bit(k + 1))) spare = k;
      c.style = c.id === 0 ? this.pick : c.who === OWNER[this.pick] ? 0 : spare || c.who; c.color = DOTS[c.style];
    }
    if (all) { const spare = [...BIKES].filter((k) => !this.cars.some((c) => c.style === k)), apart = spare.filter((k) => !this.cars.some((c) => c.id && c.who === OWNER[k])), free = apart.length ? apart : spare; for (const c of this.cars) if (c.id && !BIKES.has(c.style) && free.length) { c.style = free.splice((this.turn >> 3) % free.length, 1)[0]; c.color = DOTS[c.style]; } }
  }
  get player() { return this.cars[0]; }
  progress(c) { return c.lap * this.T.n + this.T.prog(c.i); }
  // Computer drivers decide on each side road shortly before they reach it.
  choose(c) {
    for (const B of this.T.branches) {
      const d = (B.from - c.i + this.T.n) % this.T.n;
      if (c.i < this.T.n && d < 90 && d > 40 && c.picked !== B.id) { c.picked = B.id; c.route = this.routes && Math.random() < B.ai ? B.id : -1; }
    }
    if (c.route === null) c.route = -1;
  }
  rank() {
    this.order = [...this.cars].sort((a, b) =>
      (a.finished && b.finished) ? a.finished - b.finished :
      a.finished ? -1 : b.finished ? 1 : this.progress(b) - this.progress(a));
  }
  update(secs, input) { // secs: real time gone by
    const dt = secs * PACE;
    if (this.count > 0) {
      this.count -= secs;
      if (this.count > 0.6) return;
    }
    this.time += secs;
    const pp = this.duel ? this.duel.pace() : this.progress(this.player);
    for (const c of this.cars) {
      if (c.far) { this.duel.drive(c, dt); continue; } // driven on the other screen
      const human = this.human(c);
      if (human) c.route = null; else this.choose(c);
      const cmd = human ? assist(this.T, c, input) : aiInput(this.T, c, this.cars, this.time, pp, this.play?.avoid, this.play?.things.train, this.play?.gear.goal(c));
      if (human && this.cars.length > 1 && !(this.duel && !this.duel.alone)) { const next = this.order[this.order.indexOf(c) - 1]; if (next && this.T.speed[this.T.next(c.i, 40)] > 44) cmd.pace = (cmd.pace || 1) * (1 + CATCH.you * far(this.progress(next) - this.progress(c))); }
      if (!human) { if (!c.air) { c.acted = false; c.show = null; } else if (!c.acted && c.airT > 0.1 && flying(c)) { c.acted = true; cmd.trick = showOff(this.T, c); } cmd.turn = c.air ? showing(c) : 0; } // the computer's riders do one now and then
      step(this.T, c, cmd, dt);
      // Anything stationary or facing backwards for too long gets put back.
      const facing = Math.cos(c.h) * this.T.tx[c.i] + Math.sin(c.h) * this.T.tz[c.i];
      c.stuck = !c.waiting && !c.out && !c.flipT && ((!human && (c.speed < 3 || facing < -0.2)) || (human && Math.abs(c.speed) < 1.5 && input.throttle > 0.5 && !input.brake)) ? c.stuck + dt : 0;
      // So does anything that keeps moving but gets nowhere, such as bouncing off the same cushion.
      const idle = c.waiting || c.out || c.flipT || (human && !(input.throttle > 0.5 && !input.brake)); // slipping off an edge for a moment does not count: it can be part of being wedged
      if (idle || Math.hypot(c.x - c.heldX, c.z - c.heldZ) > 3) { c.held = 0; c.heldX = c.x; c.heldZ = c.z; } else c.held += dt;
      c.rub = Math.max(0, c.rub - dt); if (idle || !c.rub || Math.hypot(c.x - c.nearX, c.z - c.nearZ) > 8) { c.near = 0; c.nearX = c.x; c.nearZ = c.z; } else c.near += dt;
      if (c.stuck > 1.8 || c.held > 2.5 || c.near > 4) respawn(this.T, c);
      c.lapTime += secs;
      if (c.crossed) {
        c.crossed = false;
        if (c.lap > (c.done || 0)) {
          c.done = c.lap;
          if (!c.finished) { c.lastLap = c.lapTime; c.bestLap = Math.min(c.bestLap, c.lapTime); c.newLap = true; if (c.lap >= this.laps) c.finished = this.time; } // laps after the finish are only for show
        }
        if (c.lap >= (c.done || 0)) c.lapTime = 0;
      }
    }
    collide(this.cars); this.wrecks();
    for (const c of this.cars) if (c.bounced) { this.play?.emit('boing', c, { car: c.id, v: c.bounced, kind: 'cushion' }); c.bounced = 0; }
    for (const c of this.cars) {
      if (c.sizeOver) { c.sizeOver = false; this.play?.emit('size', c, { car: c.id, to: 'normal' }); }
      if (c.flattened) { this.play?.emit('flatten', c, { car: c.id, by: c.flattened.by }); c.flattened = null; }
      if (c.crushed) { const S = c.crushed; c.crushed = null; this.play?.emit('crush', S, { car: c.id, look: S.kind }); }
    }
    this.play?.update(dt, this);
    // Walls and solid things have the last word, and then the cars once more: a conveyor or a ball may have carried one into another, and a wall may have
    // put one back into the car that was pushing it there. That one stays, and the other makes room
    const held = new Set(this.cars.filter((c) => pen(this.T, c))); apart(this.cars, held); for (const c of this.cars) if (!held.has(c)) pen(this.T, c);
    this.duel?.settle();
    this.rank();
    if (this.player.finished && !(this.duel && this.time < this.player.finished + 0.35)) this.over = true; // against a friend, a moment for a close finish to reach us
  }
  // Tells the rest of the game who was rolled over or knocked off the course, and by whom.
  wrecks() {
    for (const c of this.cars) for (const [key, type] of [['flipped', 'flip'], ['broke', 'breach']]) { const w = c[key]; if (!w) continue; c[key] = null; if (!c.far) this.wreck(c, type, w); }
  }
  wreck(c, type, w) {
    const o = w.by >= 0 && w.by !== c.id ? this.cars[w.by] : null;
    if (o && !(c.paidT > this.time - 2.5)) { c.paidT = this.time; o.wrecked++; }
    this.play?.emit(type, c, { car: c.id, ...w });
    if (w.kind === 'fence' || w.kind === 'tyres') this.play?.emit('smash', c, { kind: w.kind, i: w.i, side: w.side, vx: c.vx, vz: c.vz, car: c.id });
  }
}
