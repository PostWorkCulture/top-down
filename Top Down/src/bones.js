// The rider's skeleton: fifteen joints with ten stiff bones between them. The big tricks move him by it (see car.js). On the graphics card each point of him follows one bone.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Joints: pelvis, neck, head, then a left and a right one of each: shoulder, elbow, wrist, hip, knee, foot
export const J = { P: 0, N: 1, H: 2, SL: 3, SR: 4, EL: 5, ER: 6, WL: 7, WR: 8, QL: 9, QR: 10, KL: 11, KR: 12, FL: 13, FR: 14 };
// Bones: from which joint to which, and the bone it hangs from. The first is the body, which has a front and sides as well
export const BONES = [[J.P, J.N, -1], [J.N, J.H, 0], [J.SL, J.EL, 0], [J.SR, J.ER, 0], [J.EL, J.WL, 2], [J.ER, J.WR, 3], [J.QL, J.KL, 0], [J.QR, J.KR, 0], [J.KL, J.FL, 6], [J.KR, J.FR, 7]];
const TRUNK = [J.P, J.N, J.SL, J.SR, J.QL, J.QR];

// The joints of a rider held in the way B says (see rider in cars/bikes.js)
export function jointsOf({ hip, sh, head, elbow, hand, knee, foot, elbowL, elbowR, handL, handR, kneeL, kneeR, footL, footR }) {
  const two = (f) => [f(-1), f(1)], at = ([x, y, z]) => two((s) => V(x, y, s * z));
  const pair = (both, l, r) => [l ? V(...l) : V(both[0], both[1], -both[2]), r ? V(...r) : V(both[0], both[1], both[2])];
  return [V(...hip), V(...sh), V(...head), ...at([sh[0] - 0.03, sh[1] - 0.05, 0.2]), ...pair(elbow, elbowL, elbowR), ...pair(hand, handL, handR), ...at([hip[0] + 0.03, hip[1] - 0.03, 0.125]), ...pair(knee, kneeL, kneeR), ...pair(foot, footL, footR)];
}
// How far apart joints have to stay: the body is one stiff piece, and each limb keeps its length
export function sticksOf(rest) {
  const S = [], add = (a, b) => S.push([a, b, rest[a].distanceTo(rest[b])]); TRUNK.forEach((a, i) => TRUNK.slice(i + 1).forEach((b) => add(a, b))); for (const [a, b] of BONES.slice(1)) add(a, b); return S;
}
const A = V(), B = V(), X = V(), Y = V(), Z = V(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
// The same rider in another pose, with his limbs as long as they were. pin: joints that have to be exactly where they are
export function bent(rest, B2, pin = []) {
  const p = jointsOf(B2), S = sticksOf(rest); for (let n = 0; n < 60; n++) for (const [a, b, len] of S) { const d = p[a].distanceTo(p[b]) || 1e-6, u = pin.includes(a) ? 0 : pin.includes(b) ? 1 : 0.5; A.subVectors(p[b], p[a]).multiplyScalar((d - len) / d); p[a].addScaledVector(A, u); p[b].addScaledVector(A, pin.includes(b) ? 0 : u === 0 ? -1 : u - 1); }
  return p;
}
// Which bone a point of the sitting rider belongs to: the nearest one, but nothing on the left belongs to the right
const THICK = [0.15, 0.14, 0.05, 0.05, 0.05, 0.05, 0.08, 0.08, 0.08, 0.08];
export function boneAt(rest, x, y, z) {
  let best = 0, d = 1e9;
  for (let k = 0; k < BONES.length; k++) {
    const [from, to] = BONES[k]; if (k > 1 && (rest[to].z < 0) !== (z < 0)) continue; const a = rest[from], b = rest[to], bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z;
    const t = clamp(((x - a.x) * bx + (y - a.y) * by + (z - a.z) * bz) / (bx * bx + by * by + bz * bz), k === 1 ? 0.5 : 0, 1.5), w = Math.hypot(a.x + bx * t - x, a.y + by * t - y, a.z + bz * t - z) - THICK[k]; if (w < d) { d = w; best = k; }
  } return best;
}

// The body's own directions: Y up his back, Z to his right, X ahead
export function trunk(p, X, Y, Z) { Y.subVectors(p[J.N], p[J.P]).normalize(); Z.subVectors(p[J.SR], p[J.SL]).add(A.subVectors(p[J.QR], p[J.QL])); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z).normalize(); }

// Turns joints into a matrix for each bone, out: from where each point is as he sits to where it goes
export class Skeleton {
  constructor(rest) { this.rest = rest; this.turned = BONES.map(() => new THREE.Quaternion()); trunk(rest, X, Y, Z); this.back = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)).invert(); }
  pose(p, out) {
    const { rest, turned } = this; trunk(p, X, Y, Z); turned[0].setFromRotationMatrix(M.makeBasis(X, Y, Z)).multiply(this.back);
    BONES.forEach(([a, b, up], k) => {
      if (k) { const T = turned[k].copy(turned[up]); A.subVectors(rest[b], rest[a]).normalize().applyQuaternion(T); B.subVectors(p[b], p[a]).normalize(); T.premultiply(Q.setFromUnitVectors(A, B)); }
      out[k].makeRotationFromQuaternion(turned[k]); A.copy(rest[a]).applyQuaternion(turned[k]); out[k].setPosition(p[a].x - A.x, p[a].y - A.y, p[a].z - A.z);
    });
  }
}
