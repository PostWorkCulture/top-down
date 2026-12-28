// Tricks in the air. Flick the trick stick while you fly and the rider does one; have it finished by the time you land and
// you get a short boost. Only motorbikes can. Pure logic, no drawing, so it can be tested on its own: car.js draws the poses
// (see poseOf), trick-pad.js and controls.js have the stick.
//   c.trick   which one is being done (its place in TRICKS), 0 for none. c.trickT: seconds into it. c.queued: what comes after it
//   c.did     the ones finished in this flight, one bit each: doing the same one twice in a flight pays once
//   c.bank    seconds of boost saved up. A row of jumps saves up and pays off the last of them, or you would fly past the next landing
//   c.styled  the boost just paid, for the sound and the picture. c.fluffed: came down in the middle of one
import { BIKES } from './shape.js';
import { rollOver } from './crash.js';

// way: which way to push the stick. time: how long it takes, in race seconds. worth: seconds of boost. Most flights last between 1 and 1.4
export const TRICKS = [null,
  { id: 'superman', name: 'Superman', way: 'up', time: 0.7, worth: 0.45 },
  { id: 'nohands', name: 'No hands', way: 'right', time: 0.55, worth: 0.35 },
  { id: 'backflip', name: 'Backflip', way: 'down', time: 0.85, worth: 0.6 },
  { id: 'whip', name: 'Whip', way: 'left', time: 0.5, worth: 0.3 },
];
export const WAYS = { up: 1, right: 2, down: 3, left: 4 };
export const TRICK = { done: 0.8, most: 1.1, push: 3, over: 0.25, wobble: 0.35, slow: 0.95 }; // done: this much of it counts as finished. most: the longest boost. push: extra speed on landing. over: a backflip this far round and not finished ends on the ground
const AGAIN = 60; // samples: another lip nearer than this and the boost waits for the landing after it

export const drop = (c) => { c.trick = c.trickT = c.queued = c.did = c.bank = 0; };
export const flying = (c) => c.air && BIKES.has(c.style) && !(c.fell || c.lost || c.out > 0 || c.flipT > 0 || c.spin > 0 || c.sunk);

const over = (T, i, lat) => (T.free[i] & (lat < 0 ? 1 : 2) && Math.abs(lat) > T.limit[i] ? T.beside(i, lat) : T.high(i, lat));
// How many race seconds until it comes down, looking no further than `most` ahead
export function airLeft(T, c, most = 2.4) {
  const v = Math.hypot(c.vx, c.vz), STEP = 0.04; let q = c.i, gone = 0;
  for (let t = STEP; t <= most; t += STEP) {
    const x = c.x + c.vx * t, z = c.z + c.vz * t, k = Math.round((v * t) / T.step) - gone; if (k) { q = T.next(q, k, c.route ?? -1); gone += k; }
    let best = q, d = 1e9; for (let e = -4; e <= 4; e++) { const i = T.next(q, e, c.route ?? -1), w = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (w < d) { d = w; best = i; } }
    const ground = T.wild[best] > 0 ? T.lay(x, z) : T.gap[best] ? -Infinity : over(T, best, (x - T.x[best]) * T.nx[best] + (z - T.z[best]) * T.nz[best]);
    if (c.y + c.vy * t - 12 * t * t <= ground && t > 0.08) return t;
  }
  return most;
}

// Every step in the air. want: the trick asked for, 0 for none
export function stunt(T, c, want, dt) {
  if (!flying(c)) { if (c.trick) drop(c); return; }
  if (want && TRICKS[want]) { if (!c.trick) start(T, c, want); else if (want !== c.trick) c.queued = want; }
  if (!c.trick) return; c.trickT += dt;
  if (c.trickT >= TRICKS[c.trick].time) { finish(c); if (c.queued) { const k = c.queued; c.queued = 0; start(T, c, k); } }
}
function start(T, c, k) {
  c.trick = k; c.trickT = 0; if (k !== WAYS.left) return;
  let bend = 0; for (let q = 6; q < 60; q += 6) bend += T.k[T.next(c.i, q)]; c.trickL = Math.abs(bend) > 0.02 ? Math.sign(bend) : c.steer < -0.2 ? -1 : 1; // the back end goes out the way a rider throws it for the bend to come
}
function finish(c) { const bit = 1 << c.trick; if (!(c.did & bit)) { c.did |= bit; c.bank = Math.min(TRICK.most, c.bank + TRICKS[c.trick].worth); } c.trick = c.trickT = 0; }

// Down again. own: a person, who gets the boost. The computer's riders only do it for show, so they are as quick as ever
export function touchdown(T, c, i, own, wild) {
  if (c.trick) {
    const k = c.trickT / TRICKS[c.trick].time; if (k >= TRICK.done) finish(c); else { // not finished
      const flip = c.trick === WAYS.down && k > TRICK.over; drop(c); c.fluffed = true; c.vx *= TRICK.slow; c.vz *= TRICK.slow; if (!(flip && rollOver(c, i % 2 ? 1 : -1, 0))) c.daze = Math.max(c.daze, TRICK.wobble); return;
    }
  }
  c.queued = c.did = 0; if (!c.bank) return; for (let k = 2; k < AGAIN && !wild; k++) if (T.pop[T.next(i, k)]) return;
  const pay = c.bank; c.bank = 0; c.styled = pay; if (!own) return;
  const v = Math.hypot(c.vx, c.vz) || 1; c.vx += (c.vx / v) * TRICK.push; c.vz += (c.vz / v) * TRICK.push; c.boost = Math.min(1.6, c.boost + pay);
}

// What a computer rider does with this flight: 0, or a trick there is easily time for
export function showOff(T, c, dice = Math.random) {
  if (dice() > 0.5) return 0; const left = airLeft(T, c) * 0.85, can = TRICKS.map((q, k) => (q && q.time < left ? k : 0)).filter(Boolean); return can.length ? can[Math.floor(dice() * can.length)] : 0;
}

// How the bike and its rider are held, part-way through: flip: how far round backwards. yaw, roll: how far the bike is thrown sideways and over.
// ride: how much of each of the rider's two poses, see POSES in cars/bikes.js
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, hold = (k) => ease(k / 0.28) * ease((1 - k) / 0.28);
const NONE = { flip: 0, yaw: 0, roll: 0, nose: 0, ride: [0, 0] };
export function poseOf(c) {
  if (!c.trick || !TRICKS[c.trick]) return NONE; const k = Math.min(1, c.trickT / TRICKS[c.trick].time), h = hold(k), L = Math.sign(c.trickL) || 1;
  if (c.trick === WAYS.up) return { ...NONE, nose: 0.1 * h, ride: [h, 0] };
  if (c.trick === WAYS.right) return { ...NONE, nose: 0.14 * h, ride: [0, h] };
  if (c.trick === WAYS.down) return { ...NONE, flip: Math.PI * 2 * ease(k) };
  return { ...NONE, yaw: L * h, roll: L * 0.85 * h };
}
