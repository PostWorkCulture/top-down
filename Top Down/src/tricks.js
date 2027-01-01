// Tricks in the air. Only motorbikes can. Pure logic, no drawing, so it can be tested on its own: car.js draws the poses (see poseOf),
// trick-pad.js and controls.js have the stick.
//   Flips: hold up and it goes over forwards, hold down and it goes over backwards, for as long as you hold. Let go and it stops. Come
//   down on your wheels and you get a boost, a better one the closer you were to level and the more times you went round.
//   The others: push left or right, once, twice or three times, or up or down, twice or three times. Have it finished by the time you land and you get a short boost. Nowhere near finished, and the rider comes off (see FALLS in crash.js).
//   Held: keep the last push held and the trick goes on for as long as you do, and pays more. A pose is kept up, and whatever goes round goes round again, and comes to the end of its turn once you let go. Let go in time to finish it before you land.
//   c.heldT   how many seconds longer than usual it has been going on
//   c.trick   which of the others is being done (its place in TRICKS), 0 for none. c.trickT: seconds into it. c.queued: what comes after it
//   c.did     the ones finished in this flight, one bit each: doing the same one twice in a flight pays once
//   c.loop    how far round it is, backwards is more than 0. c.loopV: how fast. c.loops: whole turns done in this flight. c.loopNo: there was no time for one
//   Linked: one can follow another, taking over as soon as the first is as good as done, and any of them can be done in the middle of a flip. Each one after the first pays more.
//   c.carry   a push to the side came in the middle of a flip: it goes on round to level by itself, as the thumb that held it is busy
//   c.bank    seconds of boost saved up. A row of jumps saves up and pays off the last of them, or you would fly past the next landing
//   c.styled  the boost just paid, for the sound and the picture. c.fluffed: came down in the middle of one
import { rollOver } from './crash.js';

// way: which way to push the stick, and how many times. time: how long it takes, in race seconds. at: how far into it it waits for as long as it is held, and round: how long each further turn takes, for one that goes round. worth: seconds of boost. Most flights last between 1 and 1.4
export const TRICKS = [null,
  { id: 'superman', name: 'Superman', way: 'right', taps: 3, time: 0.9, at: 0.6, worth: 0.7 },
  { id: 'nohands', name: 'No hands', way: 'right', taps: 2, time: 0.55, at: 0.6, worth: 0.35 },
  { id: 'spin', name: '360', way: 'left', taps: 1, time: 0.7, at: 0.5, round: 0.467, worth: 0.45 },
  { id: 'whip', name: 'Whip', way: 'left', taps: 2, time: 0.5, at: 0.6, worth: 0.3 },
  // The big ones: they take most of a flight, and pay more than one flip but less than two
  { id: 'tailwhip', name: 'Triple tailwhip', short: 'Tailwhip', way: 'left', taps: 3, time: 0.9, at: 0.5, round: 0.197, worth: 0.7 }, // the frame and the back wheel go three times round the steering, while the rider holds the bars still and flies above
  { id: 'spin', name: '360', way: 'right', taps: 1, time: 0.7, at: 0.5, round: 0.467, worth: 0.45 }, // the same as to the left, but it goes round to the right
  // Up and down. Holding does a flip; a quick single tap does Lazy boy (up) or Heel clicker (down), twice does Kiss of death / Seat grab, three times does the big one
  { id: 'clicker', name: 'Heel clicker', way: 'down', taps: 1, time: 0.66, at: 0.6, worth: 0.45 }, // feet up over the bars, to click his heels in front of them
  { id: 'riderflip', name: 'Rider flip', way: 'up', taps: 3, time: 0.9, at: 0.5, round: 0.548, worth: 0.7 }, // lets go and turns a somersault of his own above the bike
  { id: 'lazyboy', name: 'Lazy boy', way: 'up', taps: 1, time: 0.66, at: 0.6, worth: 0.45 }, // flat on his back along the seat, hands behind his head, feet up on the bars
  { id: 'bikeflip', name: 'Bike flip', way: 'down', taps: 3, time: 0.9, at: 0.5, round: 0.548, worth: 0.7 }, // hangs in the air while the bike goes once round without him
  // Pro / extra tricks: hold Space (or the mobile PRO button) + push the trick stick
  { id: 'barrel', name: 'Barrel roll', way: 'left', taps: 1, alt: true, time: 0.72, at: 0.5, round: 0.48, worth: 0.48 }, // full 360° roll to the left
  { id: 'nacnac', name: 'Nac-nac', way: 'left', taps: 2, alt: true, time: 0.62, at: 0.6, worth: 0.44 }, // left leg whipped across behind the right leg
  { id: 'indian', name: 'Indian air', way: 'left', taps: 3, alt: true, time: 0.88, at: 0.5, worth: 0.74 }, // flying Superman with legs scissoring in mid-air
  { id: 'barrel', name: 'Barrel roll', way: 'right', taps: 1, alt: true, time: 0.72, at: 0.5, round: 0.48, worth: 0.48 }, // full 360° roll to the right
  { id: 'cancan', name: 'Can-can', way: 'right', taps: 2, alt: true, time: 0.62, at: 0.6, worth: 0.44 }, // both legs kicked straight out to the side of the bike
  { id: 'hart', name: 'Hart attack', way: 'right', taps: 3, alt: true, time: 0.88, at: 0.55, worth: 0.75 }, // one hand on the seat, legs kicked sky-high, free arm reaching up
  { id: 'kiss', name: 'Kiss of death', way: 'up', taps: 2, time: 0.64, at: 0.6, worth: 0.46 }, // steep nose-down vertical stretch over the handlebars
  { id: 'tsunami', name: 'Tsunami', way: 'up', taps: 2, alt: true, time: 0.74, at: 0.6, worth: 0.49 }, // full vertical handstand arched high over the front wheel
  { id: 'varial', name: 'Body varial', way: 'up', taps: 3, alt: true, time: 0.9, at: 0.5, round: 0.54, worth: 0.76 }, // leaps above the seat and spins 360° horizontally in mid-air
  { id: 'seatgrab', name: 'Seat grab', way: 'down', taps: 2, time: 0.62, at: 0.6, worth: 0.44 }, // one hand on bars, one hand gripping the seat, legs trailing
  { id: 'cliffhanger', name: 'Cliffhanger', way: 'down', taps: 2, alt: true, time: 0.74, at: 0.6, worth: 0.49 }, // boots hooked under the bars, arms flung wide to the sky
  { id: 'surf', name: 'Bike surf', way: 'down', taps: 3, alt: true, time: 0.86, at: 0.55, worth: 0.74 }, // standing tall right on top of the seat surfing the bike
  { id: 'cordova', name: 'Cordova', way: 'up', taps: 1, alt: true, time: 0.66, at: 0.6, worth: 0.47 }, // hands on bars, boots hooked under bars, arched upside-down facing the sky
  { id: 'rocksolid', name: 'Rock solid', way: 'down', taps: 1, alt: true, time: 0.68, at: 0.6, worth: 0.48 }, // full no-handed horizontal flight hovering above the bike
];
export const WAYS = { up: 1, right: 2, down: 3, left: 4 };
export const SIDE = { 1: [9, 17, 8], 2: [6, 2, 1], 3: [7, 20, 10], 4: [3, 4, 5] }; // up: quick-tap Lazy boy (hold = Front flip), 2x Kiss of death, 3x Rider flip. down: quick-tap Heel clicker (hold = Backflip), 2x Seat grab, 3x Bike flip. left/right: 360, Whip/No hands, big trick
export const ALT_SIDE = { 1: [23, 18, 19], 2: [14, 15, 16], 3: [24, 21, 22], 4: [11, 12, 13] }; // while holding Space / PRO button: 1, 2 or 3 pushes in any direction
export const bankOf = (alt) => (alt ? ALT_SIDE : SIDE);
// Whether k is what one more push makes of the trick being done, soon enough after the last push
export const grows = (c, k) => { const S = c.trick && c.trickT + c.heldT < TRICK.twice && bankOf(TRICKS[k].alt)[WAYS[TRICKS[k].way]], at = S ? S.indexOf(c.trick) : -1; return at >= 0 && S[at + 1] === k; };
// Three pushes take a while, so a big one counts from the push before: how far into it you are as it starts
export const ahead = (c, k) => (TRICKS[k].taps > 2 && grows(c, k) ? Math.min(0.15, c.trickT) : 0);
export const TRICK = { done: 0.8, near: 0.62, most: 1.5, link: 1.25, hold: 0.45, push: 3, wobble: 0.35, slow: 0.95, twice: 0.4 }; // done: this much of it counts as finished. near: with this much done you get away with a wobble, and with less you come off. most: the longest boost. link: how much better one pays with another before it. hold: seconds of boost for each second longer it is held. push: extra speed on landing. twice: how long after one push the next turns it into another trick
const TAU = Math.PI * 2;
// rate: how fast it goes round. up, stop: how quickly it gets going and stops. near: let go this close to level and it finds level by itself, at the speed `level`. back: the same before the first turn, as a short touch of the stick is no reason to fall.
// clean, fine, fall: how far from level you can land for the best boost, for a boost, and without falling off. worth, more: seconds of boost for one flip, and for each one after it. best: that much more for a clean one. least: no flip is begun with less time than this. meant: further round than this and it was no slip of the thumb
export const FLIP = { rate: 8.7, up: 70, stop: 150, near: 0.7, back: 1.7, level: 3.5, clean: 0.35, fine: 0.95, fall: 1.2, worth: 0.5, more: 0.35, best: 1.3, least: 0.72, meant: 0.3 };
export const coast = FLIP.rate ** 2 / (2 * FLIP.stop); // how much further it goes round after you let go
const AGAIN = 60; // samples: another lip nearer than this and the boost waits for the landing after it

export const drop = (c) => { c.trick = c.trickT = c.heldT = c.queued = c.did = c.bank = c.loop = c.loopV = c.loops = c.loopWay = c.frontLoops = c.backLoops = c.spinsL = c.spinsR = c.rollsL = c.rollsR = 0; c.loopNo = c.carry = false; };
export const flying = (c) => c.air && !(c.fell || c.lost || c.out > 0 || c.flipT > 0 || c.spin > 0 || c.sunk);

const over = (T, i, lat) => (T.free[i] & (lat < 0 ? 1 : 2) && Math.abs(lat) > T.limit[i] ? T.beside(i, lat) : T.high(i, lat));
// How high the ground is at a point near sample q, and which sample that is
const beneath = (T, q, x, z, route) => {
  let best = q, d = 1e9; for (let e = -4; e <= 4; e++) { const i = T.next(q, e, route), w = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (w < d) { d = w; best = i; } }
  return T.wild[best] > 0 || (best < T.n && T.apron[best] >= 0) ? T.lay(x, z) : T.gap[best] ? -Infinity : over(T, best, (x - T.x[best]) * T.nx[best] + (z - T.z[best]) * T.nz[best]);
};
// The same for somebody who has come off near c: down a gap he lands on whatever is below, if anything is
export function floorAt(T, c, x, z) { const y = beneath(T, c.i, x, z, c.route ?? -1); return y > c.y + 4 || !(y > -900) ? T.under(x, z, c.y)?.y ?? -Infinity : y; }
// How many race seconds until it comes down, looking no further than `most` ahead
export function airLeft(T, c, most = 2.4) {
  const v = Math.hypot(c.vx, c.vz), STEP = 0.04; let q = c.i, gone = 0, was = Infinity;
  for (let t = STEP; t <= most; t += STEP) {
    const x = c.x + c.vx * t, z = c.z + c.vz * t, k = Math.round((v * t) / T.step) - gone; if (k) { q = T.next(q, k, c.route ?? -1); gone += k; }
    const ground = beneath(T, q, x, z, c.route ?? -1);
    const up = c.y + c.vy * t - 12 * t * t - ground; if (up <= 0 && t > 0.08) return was < 9 && up > -9 ? t - (STEP * -up) / (was - up) : t - STEP / 2; was = Math.max(0, up); // somewhere between the last step and this one
  }
  return most;
}

// How long the trick being done still takes to be as good as done, if you let go of it now
export function toGo(c) { const q = TRICKS[c.trick]; return q ? Math.max(0, q.time * TRICK.done - c.trickT) + (q.round ? turns(c.heldT, q.round) * q.round - c.heldT : 0) : 0; }
const turns = (t, round) => Math.ceil(t / round - 1e-6);
// Goes on with it. held: whether it is being held on to
function goOn(c, held, dt) {
  const q = TRICKS[c.trick], at = q.time * q.at; if (c.trickT > at) { c.trickT += dt; return; }
  if (c.trickT < at) { c.trickT = held ? Math.min(at, c.trickT + dt) : c.trickT + dt; return; }
  const end = q.round ? turns(c.heldT, q.round) * q.round : c.heldT; c.heldT += dt; if (!held && c.heldT >= end) { c.heldT = end; c.trickT += dt; } // let go: on to the end of this turn first
}
// Somebody else's, this much later than they said
export function later(c, age) { const q = TRICKS[c.trick]; if (!q) { c.trick = 0; return; } if (c.heldT > 0 && Math.abs(c.trickT - q.time * q.at) < 1e-3) c.heldT += age; else c.trickT = Math.max(0, Math.min(q.time, c.trickT + age)); }
// Every step in the air. want: the trick asked for, 0 for none. turn: -1 while up is held, 1 while down is. keep: the trick whose push is still being held
export function stunt(T, c, want, dt, turn = 0, keep = 0) {
  if (!flying(c)) { if (c.trick || c.did || c.bank || c.loop || c.loopV || c.loops || c.spinsL || c.spinsR || c.rollsL || c.rollsR) drop(c); return; }
  if (want && TRICKS[want]) { if (grows(c, want)) { const t = ahead(c, want); start(T, c, want); c.trickT = t; } else if (want !== c.trick) c.queued = want; const verticalBase = !TRICKS[want].alt && (TRICKS[want].way === 'up' || TRICKS[want].way === 'down'); if (Math.abs(c.loop) + c.loopV ** 2 / (2 * FLIP.stop) > (verticalBase ? FLIP.back : FLIP.meant) /* a quick tap up or down starts a tiny tilt that levels back out, not a flip */ && toLevel(c) / FLIP.rate + 0.05 < airLeft(T, c)) c.carry = true; }
  goRound(T, c, turn, dt); if (!c.trick && c.queued) { const k = c.queued; c.queued = 0; start(T, c, k); }
  if (!c.trick) return; goOn(c, keep === c.trick && !c.queued, dt);
  if (c.trickT >= TRICKS[c.trick].time * (c.queued ? TRICK.done : 1)) { finish(c); if (c.queued) { const k = c.queued; c.queued = 0; start(T, c, k); } }
}
// How far it still has to go round to be level, the way it is going
function toLevel(c) { const a = c.loop * Math.sign(c.loopV || c.loop); return Math.max(1, Math.ceil((a + coast - FLIP.clean) / TAU)) * TAU - a; }
function goRound(T, c, turn, dt) {
  if (c.carry) { const way = Math.sign(c.loopV || c.loop); if (!way || (turn && turn !== way)) c.carry = false; else if (!turn) { if (toLevel(c) > coast) turn = way; else c.carry = false; } }
  if (!turn) c.loopNo = false; const push = (v, most) => Math.max(-most, Math.min(most, v));
  if (!c.loop && !c.loopV) { if (!turn || c.loopNo) return; if (airLeft(T, c) < FLIP.least) { c.loopNo = true; return; } }
  c.loopV += turn ? push(turn * FLIP.rate - c.loopV, FLIP.up * dt) : push(-c.loopV, FLIP.stop * dt); c.loop += c.loopV * dt; if (turn || c.loopV) return;
  const n = Math.round(c.loop / TAU), off = c.loop - n * TAU; if (Math.abs(off) > (n ? FLIP.near : FLIP.back)) return; // stopped part-way round: hold again to go on, or fall
  c.loop -= push(off, FLIP.level * dt); if (Math.abs(off) <= FLIP.level * dt) { if (n) { c.loopWay = Math.sign(n); if (n > 0) c.backLoops = (c.backLoops || 0) + n; else c.frontLoops = (c.frontLoops || 0) - n; } c.loops += Math.abs(n); c.loop = 0; }
}
export const flipPay = (n, clean) => (FLIP.worth + FLIP.more * (n - 1)) * (clean ? FLIP.best : 1);
function start(T, c, k) {
  const side = c.trick && TRICKS[c.trick].way === 'left' && TRICKS[k].taps > 1 ? c.trickL : 0; c.trick = k; c.trickT = c.heldT = 0; if (TRICKS[k].id === 'spin' || TRICKS[k].id === 'barrel') { c.trickL = TRICKS[k].way === 'left' ? 1 : -1; return; } if (side) { c.trickL = side; return; } if (TRICKS[k].way !== 'left') return;
  let bend = 0; for (let q = 6; q < 60; q += 6) bend += T.k[T.next(c.i, q)]; c.trickL = Math.abs(bend) > 0.02 ? Math.sign(bend) : c.steer < -0.2 ? -1 : 1; // the back end goes out the way a rider throws it for the bend to come
}
const linked = (c) => (c.bank > 0 ? TRICK.link : 1);
function finish(c) {
  const q = TRICKS[c.trick], bit = 1 << c.trick;
  if (q.id === 'spin') {
    const n = 1 + (q.round ? Math.round((c.heldT || 0) / q.round) : 0);
    if (q.way === 'left') c.spinsL = (c.spinsL || 0) + n; else c.spinsR = (c.spinsR || 0) + n;
  } else if (q.id === 'barrel') {
    const n = 1 + (q.round ? Math.round((c.heldT || 0) / q.round) : 0);
    if (q.way === 'left') c.rollsL = (c.rollsL || 0) + n; else c.rollsR = (c.rollsR || 0) + n;
  }
  if (!(c.did & bit)) { c.did |= bit; c.bank = Math.min(TRICK.most, c.bank + (q.worth + TRICK.hold * c.heldT) * linked(c)); }
  c.trick = c.trickT = c.heldT = 0;
}

// Down again. own: a person, who gets the boost. The computer's riders only do it for show, so they are as quick as ever
export function touchdown(T, c, i, own, wild) {
  let loops = 0, way = 0, front = c.frontLoops || 0, backs = c.backLoops || 0;
  if (c.loop || c.loopV || c.loops) {
    const cur = c.loop, n = Math.round(Math.abs(cur) / TAU), off = Math.abs(Math.abs(cur) - n * TAU), all = c.loops + n; way = cur || c.loopV || c.loopWay || 0; c.loop = c.loopV = c.loops = c.loopWay = c.frontLoops = c.backLoops = 0; c.loopNo = c.carry = false;
    if (off > FLIP.fine) return botch(c, off > FLIP.fall && (way < 0 ? 'front' : 'back'), i);
    if (all) { loops = all; if (n) { if (cur > 0) backs += n; else front += n; } if (!front && !backs) { if (way > 0) backs = all; else front = all; } c.bank = Math.min(TRICK.most, c.bank + flipPay(all, off <= FLIP.clean) * linked(c)); }
  } else { c.frontLoops = c.backLoops = 0; }
  if (c.trick) { if (c.trickT / TRICKS[c.trick].time >= TRICK.done) finish(c); else return botch(c, c.trickT / TRICKS[c.trick].time < TRICK.near && 'trick', i); } // not finished
  const did = c.did, spinsL = c.spinsL || 0, spinsR = c.spinsR || 0, rollsL = c.rollsL || 0, rollsR = c.rollsR || 0; c.queued = c.did = c.spinsL = c.spinsR = c.rollsL = c.rollsR = 0;
  const done = loops || did ? { loops, did, back: way > 0, front, backs, spinsL, spinsR, rollsL, rollsR } : null;
  if (!c.bank) return done; for (let k = 2; k < AGAIN && !wild; k++) if (T.pop[T.next(i, k)]) return done;
  const pay = c.bank; c.bank = 0; c.styled = pay; if (!own) return done;
  const v = Math.hypot(c.vx, c.vz) || 1; c.vx += (c.vx / v) * TRICK.push; c.vz += (c.vz / v) * TRICK.push; c.boost = Math.max(c.boost, Math.min(1.6, c.boost + pay)); // never less than what is left of a turbo
  return done;
}

// Came down in the middle of one: a wobble, or a fall if it was nowhere near done. fall: what went wrong
function botch(c, fall, i) { drop(c); c.fluffed = true; c.vx *= TRICK.slow; c.vz *= TRICK.slow; if (!(fall && rollOver(c, i % 2 ? 1 : -1, 0, -1, fall))) c.daze = Math.max(c.daze, TRICK.wobble); }

// What a computer rider does with this flight: 0, or a trick there is easily time for. For flips it is c.show: which way, and how far round to hold on
export function showOff(T, c, dice = Math.random) {
  c.show = null; if (dice() > 0.5) return 0; const left = airLeft(T, c) * 0.8, can = TRICKS.map((q, k) => (q && q.time < left ? k : 0)).filter(Boolean), one = () => (can.length ? can[Math.floor(dice() * can.length)] : 0), n = Math.min(3, Math.floor((left - 0.15) / (TAU / FLIP.rate))); if (n > 0 && dice() < 0.5) { c.show = [dice() < 0.5 ? -1 : 1, n * TAU - coast]; return dice() < 0.35 ? one() : 0; } // now and then one in the middle of a flip
  return one();
}
export function showing(c) { if (!c.show) return 0; if (Math.abs(c.loop) >= c.show[1]) { c.show = null; return 0; } return c.show[0]; }

// How the bike and its rider are held, part-way through: flip: how far round backwards. spin: how far round to the side. yaw, roll: how far the bike is
// thrown sideways and over. ride: how much of each way of holding himself: the first two of POSES in cars/bikes.js, then those of BIG_TRICKS there. tail: how far round the steering the frame and the
// back wheel are. lift: how far above the seat the rider is. tumble: how far the rider has gone round by himself, backwards is more than 0, and under: the bike by itself, below him
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, hold = (k) => ease(k / 0.28) * ease((1 - k) / 0.28);
const glide = (t) => { const r = 0.22, v = 1 / (1 - r); t = Math.max(0, Math.min(1, t)); return t < r ? (v * t * t) / (2 * r) : t > 1 - r ? 1 - (v * (1 - t) ** 2) / (2 * r) : v * (t - r / 2); }; // even speed, with a soft start and end
const NONE = { flip: 0, spin: 0, barrel: 0, yaw: 0, roll: 0, nose: 0, ride: new Array(19).fill(0), tail: 0, lift: 0, tumble: 0, twist: 0, under: 0 };
const held = (n, v) => NONE.ride.map((_, k) => (k === n ? v : 0));
export function poseOf(c) {
  const flip = Number.isFinite(c.loop) ? c.loop % TAU : 0, P = flip ? { ...NONE, flip } : NONE;
  if (!c.trick || !TRICKS[c.trick]) return P; const k = Math.min(1, c.trickT / TRICKS[c.trick].time), h = hold(k), L = Math.sign(c.trickL) || 1, { id, round } = TRICKS[c.trick], long = Math.max(0, Math.min(60, c.heldT || 0)), more = round ? long / round : 0, sway = Math.sin(long * 7) * h; // more: the turns it did because it was held. sway: a pose that is kept up is never quite still
  if (id === 'superman') return { ...P, nose: 0.1 * h, roll: 0.07 * sway, ride: held(0, h) };
  if (id === 'nohands') return { ...P, nose: 0.14 * h, roll: 0.09 * sway, ride: held(1, h) };
  if (id === 'spin') return { ...P, spin: L * TAU * (ease(k) + more), roll: L * 0.4 * h };
  if (id === 'tailwhip') { const up = ease(k / 0.16) * ease((1 - k) / 0.16); return { ...P, roll: L * 0.2 * h, nose: 0.12 * h, tail: L * TAU * (3 * glide((k - 0.07) / 0.84) + more), ride: held(2, up) }; }
  if (id === 'clicker') return { ...P, nose: 0.42 * h, roll: 0.07 * sway, ride: held(3, h) };
  if (id === 'lazyboy') return { ...P, nose: 0.12 * h, roll: 0.22 * Math.sin(k * TAU) * h + 0.1 * sway, ride: held(5, h) };
  if (id === 'riderflip' || id === 'bikeflip') { // one of the two goes once round while they are apart, and they meet again
    const own = id === 'riderflip', gone = ease(k / 0.24) * ease((1 - k) / 0.24), a = TAU * (glide((k - 0.1) / 0.78) + more); return { ...P, lift: (own ? 1 : 1.65) * gone, tumble: own ? -a : 0, under: own ? 0 : a, ride: held(own ? 4 : 6, ease(k / 0.18) * ease((1 - k) / 0.18)) };
  }
  if (id === 'barrel') return { ...P, barrel: -L * TAU * (ease(k) + more), nose: 0.08 * h };
  if (id === 'nacnac') return { ...P, yaw: -0.68 * h, roll: -0.45 * h + 0.07 * sway, nose: 0.08 * h, ride: held(7, h) };
  if (id === 'indian') return { ...P, nose: 0.14 * h, roll: 0.14 * Math.sin((k + long * 1.4) * TAU) * h, ride: held(8, h) };
  if (id === 'cancan') return { ...P, yaw: 0.36 * h, roll: -0.32 * h + 0.07 * sway, nose: 0.1 * h, ride: held(9, h) };
  if (id === 'hart') return { ...P, nose: -0.18 * h, roll: 0.12 * sway, ride: held(10, h) };
  if (id === 'kiss') return { ...P, nose: -0.52 * h, roll: 0.06 * sway, ride: held(11, h) };
  if (id === 'tsunami') return { ...P, nose: -0.26 * h, roll: 0.08 * sway, ride: held(12, h) };
  if (id === 'varial') {
    const gone = ease(k / 0.24) * ease((1 - k) / 0.24), a = TAU * (glide((k - 0.1) / 0.78) + more);
    return { ...P, lift: 1.4 * gone, twist: a, ride: held(13, ease(k / 0.18) * ease((1 - k) / 0.18)) };
  }
  if (id === 'seatgrab') return { ...P, yaw: -0.28 * h, roll: -0.24 * h + 0.08 * sway, nose: 0.12 * h, ride: held(14, h) };
  if (id === 'cliffhanger') return { ...P, nose: 0.38 * h, roll: 0.08 * sway, ride: held(15, h) };
  if (id === 'surf') return { ...P, nose: 0.06 * h, roll: 0.16 * Math.sin((k + long * 1.2) * TAU) * h, ride: held(16, h) };
  if (id === 'cordova') return { ...P, nose: 0.34 * h, roll: 0.07 * sway, ride: held(17, h) };
  if (id === 'rocksolid') return { ...P, lift: 0.55 * h, nose: 0.12 * h, roll: 0.08 * sway, ride: held(18, h) };
  return { ...P, yaw: L * h, roll: L * 0.85 * h + 0.08 * sway };
}
