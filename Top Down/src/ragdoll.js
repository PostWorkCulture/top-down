// A rider who has come off: the joints of bones.js held together by sticks, thrown about by the ground and by whatever he is trying to do about it.
// Only for show. Where the bike goes is up to the race (crash.js), and he is never far from it. car.js draws him from `bones`.
//   SPILLS says how he goes in each kind of fall, and c.spill which one it is (see `spill` in crash.js). To add one: a line here, and its name in FALLS there
import * as THREE from 'three';
import { J, Skeleton, sticksOf, trunk } from './bones.js';

const TAU = Math.PI * 2, G = 24, H = 1 / 120, BACK = 0.74, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const FAT = [0.15, 0.14, 0.18, 0.1, 0.1, 0.07, 0.07, 0.07, 0.07, 0.12, 0.12, 0.09, 0.09, 0.1, 0.1]; // how thick he is at each joint

// How he holds himself, seen from his own body: up his back is 1 up, his own front is 1 forward. [elbows, hands, knees, feet], each [forward, up, out], measured from the shoulders and the hips
const SHAPES = {
  star: [[0, 0.16, 0.3], [0, 0.34, 0.56], [0, -0.36, 0.28], [0, -0.74, 0.52]], // arms and legs flung out
  ball: [[0.22, -0.2, 0.1], [0.4, -0.34, 0.02], [0.4, 0.12, 0.06], [0.3, -0.26, 0.05]], // knees to his chest
  dive: [[0.1, 0.32, 0.06], [0.14, 0.64, 0.02], [0, -0.44, 0.03], [-0.04, -0.88, 0.04]], // arms out in front, legs together
  sit: [[0.06, 0.26, 0.2], [0.1, 0.56, 0.32], [0.43, -0.02, 0.1], [0.86, -0.04, 0.16]], // on his backside, legs out, hands in the air
  hang: [[-0.1, -0.2, 0.18], [-0.05, -0.42, 0.26], [0.1, -0.4, 0.06], [-0.1, -0.78, 0.08]],
};
const beat = (t, rate, side) => Math.sin(t * rate + (side > 0 ? Math.PI : 0));
const run = (t, side, rate = 26) => { const a = t * rate + (side > 0 ? Math.PI : 0), s = Math.sin(a), c = Math.cos(a); return [[-0.2 * s, -0.22, 0.14], [0.16 - 0.3 * s, -0.24 - 0.1 * s, 0.12], [0.32 * s + 0.12, -0.36 + 0.1 * Math.max(0, s), 0.02], [0.42 * s - 0.16 * (1 - c), -0.72 + 0.26 * Math.max(0, c), 0.02]]; };
const wheel = (t, side, rate = 17) => { const a = t * rate + (side > 0 ? 1.6 : 0); return [[0.26 * Math.sin(a), 0.26 * Math.cos(a), 0.2], [0.5 * Math.sin(a), 0.5 * Math.cos(a), 0.3]]; }; // arms going round like a windmill
const mix = (A, B) => [A[0], A[1], B[2], B[3]];

// throw: how he leaves the bike, [forward, up, to the side] on top of the bike's own speed. turn: how fast he goes round, [about the way he is going, about up, head over heels].
// hold(t, side, D): the shape he is trying to make, and pull: how hard. up: how hard he tries to stay upright, or upside down below nothing, and stand: how high his hips are when he is on his feet. spring: how he bounces. also(D, t): anything else. lost: he does not get back on, as he is about to be put back
export const SPILLS = {
  // Over the bars, arms out like a swimmer off the blocks, and a long slide on his belly
  bars: { throw: [4.2, 4.4, 0.3], turn: [0, 0, -3.2], hold: () => SHAPES.dive, pull: 0.22, spring: 0.25, slide: 0.96 },
  // Will not let go: towed along behind by one hand, legs flapping
  towed: { throw: [-1.5, 3, 0.6], turn: [0, 1, 0], hold: (t, s) => [SHAPES.dive[0], SHAPES.dive[1], [0.1 + 0.16 * beat(t, 30, s), -0.42, 0.12], [0.3 * beat(t, 30, s), -0.8, 0.22]], pull: 0.12, spring: 0.45, slide: 0.98, also: (D) => D.grip() },
  // Hands and feet, hands and feet
  cartwheel: { throw: [1.6, 5, 2.4], turn: [-11, 0, 0], hold: () => SHAPES.star, pull: 0.4, spring: 0.62, slide: 0.99, keep: 1 },
  // Head first into the dirt, where he stays, legs kicking
  dart: { throw: [2.4, 6, 0.4], turn: [0, 0, -6], hold: (t, s, D) => (D.stuck ? [[0.05, 0.1, 0.32], [0.12, 0.34, 0.5], [0.24 * beat(t, 24, s), -0.4, 0.1], [0.3 * beat(t, 24, s) - 0.12, -0.72, 0.18]] : SHAPES.dive), pull: 0.25, up: -1, spring: 0, also: (D, t, ground) => D.plant(ground) },
  // Sat upright with his hands in the air, skipping along like a flat stone on a pond
  skip: { throw: [1.2, 5.4, 0.5], turn: [0, 3.4, 0], hold: () => SHAPES.sit, pull: 0.35, up: 1.6, spring: 0.86, slide: 1 },
  // Lands on his feet and has to run a great deal faster than he can, until he cannot
  runner: { throw: [0.4, 3.4, 1.7], turn: [0, 0, 0], hold: (t, s, D) => (D.k < 0.72 ? run(t, s) : SHAPES.dive), pull: 0.5, upTo: 0.72, up: 0.6, lean: 0.4, stand: 0.78, spring: 0, slide: 1, legs: 0.8 },
  // Straight up, arms going like windmills, and straight down again
  rocket: { throw: [0, 11.5, 0], turn: [0, 2.6, 0], hold: (t, s) => mix([...wheel(t, s), 0, 0], [0, 0, [0.12 + 0.2 * beat(t, 22, s), -0.38, 0.1], [0.24 * beat(t, 22, s), -0.76, 0.14]]), pull: 0.3, up: 0.35, spring: 0.3 },
  // Rolled up like a hedgehog, bowling along
  ball: { throw: [2.4, 3.6, 0.8], turn: [0, 0, -15], hold: () => SHAPES.ball, pull: 0.5, spring: 0.6, slide: 1, keep: 1 },
  // Nothing under him but air: running on it, then flapping
  flap: { throw: [0.6, 3.6, 0.3], turn: [0, 0, -0.5], hold: (t, s) => (t < 0.45 ? run(t, s, 34) : [[0, 0.2 * Math.sin(t * 30), 0.3], [0, 0.42 * Math.sin(t * 30 - 0.5), 0.54], [0.1, -0.4, 0.14], [-0.1, -0.76, 0.2]]), pull: 0.4, up: 0.4, spring: 0.3, lost: true },
  // Flat against whatever he met, spread out like a starfish, and then slowly down it
  splat: { throw: [0.3, 1.5, 0], turn: [0, 0, 0], hold: () => SHAPES.star, pull: 0.6, up: 0.7, spring: 0, lost: true, also: (D, t) => { if (t < 0.32) D.stay(); } },
};
export const KINDS = Object.keys(SPILLS);

const A = V(), B = V(), C = V(), X = V(), Y = V(), Z = V(), M = new THREE.Matrix4();

export class Doll {
  constructor(rest) {
    this.rest = rest; for (const k of ['p', 'was', 'home', 'from', 'local']) this[k] = rest.map((q) => q.clone()); this.go = V(); this.bones = new Skeleton(rest); this.on = false;
    const far = (a, b) => rest[a].distanceTo(rest[b]); this.sticks = sticksOf(rest).map((q) => [...q, 0]);
    // the least there may be between two joints, so that nothing folds flat: chin and chest, shoulder and hand, hip and foot
    this.sticks.push([J.P, J.H, far(J.P, J.N) + far(J.N, J.H) * 0.55, 1], [J.SL, J.WL, 0.2, 1], [J.SR, J.WR, 0.2, 1], [J.QL, J.FL, 0.36, 1], [J.QR, J.FR, 0.36, 1], [J.KL, J.KR, 0.14, 1]);
  }
  // world: where the bike is just now, a matrix. vx, vy, vz: how fast it is going. side: which way it went over, 1 or -1. from: his joints, if he was not simply sitting there
  start(kind, world, vx, vy, vz, side, from = null, dice = Math.random) {
    this.S = SPILLS[kind] || SPILLS.bars; this.kind = kind; this.on = true; this.t = this.k = this.owed = 0; this.side = side; this.stuck = false; this.landed = false; this.thud = 0; this.held = null; this.size = X.setFromMatrixColumn(world, 0).length(); this.bikeV = V(vx, vy, vz); this.luck = 0.88 + dice() * 0.26; this.phase = dice() * 0.3;
    this.f = X.setFromMatrixColumn(world, 0).setY(0).normalize().clone(); if (Math.hypot(vx, vz) > 3) this.f.set(vx, 0, vz).normalize(); this.s = V(-this.f.z, 0, this.f.x).multiplyScalar(side);
    const { p, was, S, size } = this, [a, u, b] = S.throw, m = (this.luck *= clamp(Math.sqrt(size / 1.65), 0.6, 1.4)); /* a shrunken rider is not thrown as far */ p.forEach((q, j) => q.copy((from || this.rest)[j]).applyMatrix4(world)); C.copy(p[J.P]).lerp(p[J.N], 0.5);
    const go = V(vx, Math.max(vy, 0), vz).addScaledVector(this.f, a * m).addScaledVector(this.s, b * m); go.y += u * this.luck;
    const w = V().addScaledVector(this.f, -S.turn[0] * side).addScaledVector(this.s, S.turn[2] * side); w.y += S.turn[1] * side; this.w = w;
    p.forEach((q, j) => { A.crossVectors(w, B.subVectors(q, C)).add(go); was[j].copy(q).addScaledVector(A, -H); });
  }
  // ground(x, z): how high it is there. world: where the bike is now. k: how far through the fall it is, 0 to 1. bx, bz: how fast the bike is going
  // For the first BACK of it he is on his own, and in the rest he gets back on. out: a matrix for each bone
  update(dt, k, world, ground, vx, vz, out) {
    if (!this.on) return; const back = this.S.lost ? 1.01 : BACK; this.k = Math.min(1, k / back); this.world = world; this.bikeV.set(vx, 0, vz); this.home.forEach((q, j) => q.copy(this.rest[j]).applyMatrix4(world));
    if (k < back) { this.owed = Math.min(0.1, this.owed + dt); while (this.owed >= H) { this.owed -= H; this.step(ground); } this.p.forEach((q, j) => this.from[j].copy(q)); this.returning = 0; } else {
      // Back on: a scramble and a leap for the saddle, wherever it has got to
      const t = (this.returning = clamp((k - back) / (1 - back), 0, 1)), e = ease(t), hop = Math.sin(Math.PI * Math.min(1, t * 1.02)) * this.size * 0.9;
      this.p.forEach((q, j) => { const late = ease((t - (j === J.FL || j === J.FR ? 0.12 : 0)) / 0.88); q.lerpVectors(this.from[j], this.home[j], j === J.FL || j === J.FR ? late : e); q.y += Math.max(0, hop) * (1 - e * 0.4); }); this.from.forEach((q) => { q.x += vx * dt; q.z += vz * dt; }); for (let n = 0; n < 5 && t < 0.9; n++) this.pull();
    }
    this.pose(world, out);
  }
  step(ground) {
    const { p, was, S, size } = this, t = (this.t += H) + this.phase, drag = this.landed ? 0.996 : 0.9995;
    p.forEach((q, j) => { A.subVectors(q, was[j]).multiplyScalar(drag); const most = 0.55 * size; if (A.length() > most) A.setLength(most); was[j].copy(q); q.add(A); q.y -= G * H * H; });
    // what he is trying to do about it. However he struggles, he cannot push himself along in the air: what it adds to all of him together is taken off again
    const sum = (v, k) => { for (const q of p) v.addScaledVector(q, k); for (const q of was) v.addScaledVector(q, -k); return v; }, share = 1 / p.length; sum(this.go.set(0, 0, 0), -share);
    trunk(p, X, Y, Z); const pull = S.pull * (this.k > 0.9 && !this.stuck ? 0.4 : 1);
    for (const s of [-1, 1]) {
      const L = S.hold(t, s, this), r = s < 0 ? 0 : 1; [[J.EL, J.SL, 0], [J.WL, J.SL, 1], [J.KL, J.QL, 2], [J.FL, J.QL, 3]].forEach(([j, root, n]) => { const [a, u, o] = L[n]; A.copy(p[root + r]).addScaledVector(X, a * size).addScaledVector(Y, u * size).addScaledVector(Z, o * s * size).sub(p[j + r]).multiplyScalar(pull * (n > 1 && S.legs ? S.legs : 0.6)); p[j + r].add(A); was[j + r].addScaledVector(A, 0.82); });
    }
    if (S.up && this.k < (S.upTo || 0.97)) { // balancing: his neck is drawn to where it should be, over his hips or under them
      A.copy(p[J.P]).addScaledVector(this.f, (S.lean || 0) * size * 0.4 * this.k); A.y += Math.sign(S.up) * size * 0.45; A.sub(p[J.N]).multiplyScalar(Math.abs(S.up) * 0.09); p[J.N].add(A); was[J.N].addScaledVector(A, 0.8); p[J.P].addScaledVector(A, -0.5); was[J.P].addScaledVector(A, -0.4);
    }
    if (S.keep && this.landed && this.k < 0.85) { C.copy(p[J.P]).lerp(p[J.N], 0.5); p.forEach((q, j) => { A.crossVectors(this.w, B.subVectors(q, C)).multiplyScalar(H * 0.02); was[j].sub(A); }); } // keeps rolling
    sum(this.go, share); for (const q of was) q.add(this.go);
    if (S.stand && this.k < S.upTo) { const y = ground(p[J.P].x, p[J.P].z) + S.stand * size - p[J.P].y; if (y > 0 && y < size) { this.landed = true; p.forEach((q, j) => { const v = q.y - was[j].y; q.y += y * 0.25; was[j].y = q.y - Math.max(0, v) * 0.5; }); } } // on his feet
    S.also?.(this, this.t, ground); for (let n = 0; n < 7; n++) this.pull();
    // the ground
    let hit = 0; const rub = S.slide ?? 0.97; p.forEach((q, j) => {
      if (this.stuck && j === J.H) return; const y = ground(q.x, q.z) + FAT[j] * size * 0.9; if (!(q.y < y) || q.y < y - 3 * size) return; // far below it: he went down a hole, and is not hauled up again
      const vy = (q.y - was[j].y) / H; if (vy < -5) hit = Math.max(hit, -vy); q.y = y; was[j].y = y + Math.min(0, vy) * S.spring * H; // bounces
      const share = 0.55; for (const a of ['x', 'z']) { const own = (a === 'x' ? this.bikeV.x : this.bikeV.z) * share * H, v = q[a] - was[j][a]; was[j][a] = q[a] - (own + (v - own) * rub); }
    });
    if (hit) { if (hit > 7 && this.t - (this.lastThud ?? -9) > 0.12) { this.thud = Math.max(this.thud, hit); this.lastThud = this.t; } this.landed = true; }
    if (hit) for (let n = 0; n < 9; n++) this.pull(); // and does not come apart on it
    // never far from the bike
    const most = 3.1 * size; A.subVectors(p[J.P], B.setFromMatrixPosition(this.world)).setY(0); const d = A.length(); if (d > most) { A.multiplyScalar(((d - most) / d) * 0.12); for (const j of p.keys()) { p[j].x -= A.x; p[j].z -= A.z; was[j].x -= A.x * 0.9; was[j].z -= A.z * 0.9; } }
  }
  pull() { for (const [a, b, len, least] of this.sticks) { const p = this.p[a], q = this.p[b], L = len * this.size, d = p.distanceTo(q) || 1e-6; if (least && d >= L) continue; A.subVectors(q, p).multiplyScalar(((d - L) / d) * 0.5); p.add(A); q.sub(A); } }
  // One hand stays on the bars
  grip() { const j = this.side > 0 ? J.WL : J.WR; if (this.k > 0.93) return; A.subVectors(this.home[j], this.p[j]).multiplyScalar(0.5); this.p.forEach((q, i) => { const k = i === j ? 1 : 0.3; q.addScaledVector(A, k); this.was[i].addScaledVector(A, k * 0.9); }); } // the arm pulls the rest of him along
  // His head goes into the ground and stays there, moving with the bike's own slide
  plant(ground) {
    const h = this.p[J.H]; if (!this.stuck && this.landed && this.k < 0.8 && this.p[J.P].y > h.y) { this.stuck = true; this.thud = Math.max(this.thud, 14); this.held = h.clone(); } if (!this.stuck) return; if (this.k > 0.93) { this.stuck = false; return; }
    const far = B.setFromMatrixPosition(this.world).sub(h).setY(0).length() > 2.6 * this.size ? 1.02 : 0.55, x = this.bikeV.x * far * H, z = this.bikeV.z * far * H; this.p.forEach((q, j) => { q.x += x; q.z += z; this.was[j].x += x; this.was[j].z += z; }); this.held.x += x; this.held.z += z; const g = ground(this.held.x, this.held.z); if (!Number.isFinite(g)) { this.stuck = false; return; } const y = g + FAT[J.H] * this.size * 0.55; this.p.forEach((q, j) => { q.y += y - this.held.y; this.was[j].y += y - this.held.y; }); this.held.y = y; h.copy(this.held); this.was[J.H].copy(this.held);
  }
  stay() { this.p.forEach((q, j) => this.was[j].lerp(q, 0.6)); this.p.forEach((q) => { q.y += G * H * H; }); }
  // Where each of his bones is, seen from the bike
  pose(world, out) { M.copy(world).invert(); this.p.forEach((q, j) => this.local[j].copy(q).applyMatrix4(M)); this.bones.pose(this.local, out); }
}

// What the bike does by itself meanwhile, k from 0 to 1. roll: in place of lying down as it would. More: spin flat, go end over end, hop
export const LOOSE = {
  lie: (k, d, roll) => ({ roll, yaw: d * 0.7 * Math.sin(Math.PI * k) }),
  ghost: (k, d, roll) => { const u = 1 - ease((k - 0.5) / 0.12); return { roll: roll * (1 - u) + u * d * 0.34 * Math.sin(k * 26) * Math.min(1, k * 3), yaw: 0.16 * Math.sin(k * 17) * u }; }, // rides on without him, wobbling, and only then falls over
  whirl: (k, d, roll) => ({ roll, yaw: d * TAU * 2 * (1 - (1 - Math.min(1, k / 0.85)) ** 2) }), // round and round on its side
  over: (k, d, roll) => { const t = Math.min(1, k / 0.42), up = ease((k - 0.4) / 0.1); return { roll: roll * up, nose: -TAU * (t < 1 ? t * (0.75 + 0.25 * t) : 0), hop: 4 * t * (1 - t) * 1.5 }; }, // end over end
};
export const GOES = { bars: 'over', towed: 'ghost', cartwheel: 'lie', dart: 'whirl', skip: 'ghost', runner: 'ghost', rocket: 'ghost', ball: 'whirl', flap: 'lie', splat: 'lie' };
