// The steps in the ground beside Ultra's road: always clear of it, never between it and the camera, and made in one piece.
import assert from 'node:assert/strict';
import data from '../src/maps/ultra.js';
import { buildTrack } from '../src/track.js';
import { steps, stepShape, RISE } from '../src/scenes/ultra-steps.js';

const T = buildTrack(data), all = steps(T); assert(all.length >= 3 && all.every((s) => s.loops.length), 'every step should be there');
let near = 99, view = 99; for (const { y, loops } of all) for (const L of loops) for (const [x, z] of L) for (let i = 0; i < T.total; i += 3) {
  const side = Math.hypot(T.x[i] - x, T.z[i] - z) - (i < T.n ? (T.wild[i] ? 30 : 12 + T.wide[i]) : 7); near = Math.min(near, side); assert(side > 3.5, `a step is on the road at ${T.u[i].toFixed(1)}`);
  if (Math.abs(T.x[i] - x) < 9 && T.z[i] < z) { const room = z - T.z[i] + T.y[i] - y * 1.04 + 9; view = Math.min(view, room); assert(room > 0, `a step hides the road at ${T.u[i].toFixed(1)}`); } // the camera looks north, about 45 degrees down
}
all.forEach(({ y }, k) => assert.equal(y, (k + 1) * RISE));
const g = stepShape(T, -0.4), P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array; assert(P.every(Number.isFinite) && N.every(Number.isFinite)); assert(I.length / 3 < 70e3, 'too many triangles');
for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3], u = [0, 1, 2].map((q) => P[b + q] - P[a + q]), v = [0, 1, 2].map((q) => P[c + q] - P[a + q]); assert((u[1] * v[2] - u[2] * v[1]) * N[a] + (u[2] * v[0] - u[0] * v[2]) * N[a + 1] + (u[0] * v[1] - u[1] * v[0]) * N[a + 2] > -1e-3, 'a face is inside out'); }
console.log(`${all.length} steps, ${near.toFixed(1)} clear of the road, ${view.toFixed(0)} to spare below the camera's view, ${(I.length / 3000).toFixed(0)}k triangles. Steps OK`);
