// Things that belong to big jumps and raised roads.
//   stack(stage, from, to, o)         a pile of things under a raised stretch of road, from the ground up
import * as THREE from 'three';
import { rng } from './noise.js';
import { shape as S, join, put, range, rbox, rod, ring, tube, ball, TAU, HALF } from './shapes.js';
import { frameAt } from './stage-kit.js';

// For scenes that are not built on Stage: the same helpers on a plain group. Call update every frame
export const lite = ({ T, group, kit, seed = 3 }) => {
  const stage = { T, group, kit, r: rng(seed), ticks: [], moves: [], add(shapes, { mat = kit, cast = true, parent = group } = {}) { const m = new THREE.Mesh(shapes.isBufferGeometry ? shapes : join(shapes), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }, show(...o) { group.add(...o); return o[0]; } };
  return Object.assign(stage, { attach(play, machines) { for (const H of play.things.hazards?.list || []) { const f = machines[H.look || H.kind]; if (f) stage.moves.push([H, f(H, stage)]); } }, update(dt, at) { for (const [H, f] of stage.moves) f?.(dt, H, at); for (const f of stage.ticks) f(dt, at); } });
};

export const jumpAt = (T, u) => { let b = null, d = 1e9; for (const J of T.jumps) { if (J.lip >= T.n) continue; const q = Math.abs(T.u[J.lip] - u); if (q < d) { d = q; b = J; } } return b; };

// A pile under the road, from the ground to the road's underside. looks: what the layers are made of. layer(w, h, d, look, k): one layer of one pile
export function stack(stage, from, to, { looks, high = 3.4, long = 17, wide = 27.4, slack = 1.1, layer = null, ground = null, foot = -900 } = {}) {
  const { T, r } = stage, { n } = T, at = (u) => { let b = 0, d = 1e9; for (let i = 0; i < n; i++) { const q = Math.abs(T.u[i] - u); if (q < d) { d = q; b = i; } } return b; }, a = at(from), N = (at(to) - a + n) % n, piles = Math.max(1, Math.round((N * T.step) / long)), out = [];
  for (let p = 0; p < piles; p++) {
    const i = (a + Math.round(((p + 0.5) / piles) * N)) % n, half = (N * T.step) / piles / 2, turn = -Math.atan2(T.tz[i], T.tx[i]) + HALF; let top = 1e9; for (let k = -Math.ceil(half); k <= half; k += 2) top = Math.min(top, T.y[T.next(i, k)]); if (T.gap[i]) continue;
    const low = Math.max(foot, ground ?? T.lay(T.x[i], T.z[i])), room = top - 0.55 - low; if (room < 0.8) continue; const m = Math.max(1, Math.round(room / high)), h = room / m; // bends need longer blocks, so the outside has no holes
    const bend = 1 + Math.min(0.9, Math.abs(T.k[i]) * 13); for (let k = 0; k < m; k++) { const last = k === m - 1, w = wide - (last ? 0 : r() * slack), d = half * 2 * bend + (last ? 0.5 : 0.5 - r() * 0.8), look = looks[(k + p * 2) % looks.length]; out.push(...put(layer ? layer(w, h, d, look, k + p) : [S(rbox(w, h - 0.05, d, Math.min(0.4, h * 0.2), 1), look)], T.x[i], low + (k + 0.5) * h, T.z[i], turn + (last ? 0 : (r() - 0.5) * 0.09))); }
  }
  if (out.length) stage.add(out); return out.length;
}
// Layers for a stack: a closed book, and a box with a stripe
export const book = (w, h, d, look) => [S(rbox(w, h * 0.16, d, 0.15, 1), look, 0, h * 0.42, 0), S(rbox(w, h * 0.16, d, 0.15, 1), look, 0, -h * 0.42, 0), S(rbox(1.2, h, d, 0.3, 1), look, -w / 2 + 0.6, 0, 0), S(rbox(w - 1.6, h * 0.7, d - 1.2, 0.1, 1), { c: 0xd8cfb4, r: 0.9 }, 0.3, 0, 0)];
export const crate = (stripe) => (w, h, d, look) => [S(rbox(w, h - 0.06, d, Math.min(0.4, h * 0.14), 1), look), S(rbox(w + 0.16, h * 0.3, d + 0.16, 0.08, 1), stripe)];

// A pool that bubbles: acid, lava, soup
export function bubbles(stage, x, y, z, rx, rz, look, n = 12) {
  const { r } = stage, m = new THREE.InstancedMesh(S(ball(1, 14, 9), look), stage.kit, n), M = new THREE.Matrix4(), list = range(n, () => ({ t: r() * 2, x: 0, z: 0, s: 1 })), move = (q) => { const a = r() * TAU, d = Math.sqrt(r()) * 0.86; q.x = x + Math.cos(a) * d * rx; q.z = z + Math.sin(a) * d * rz; q.s = 0.7 + r() * 1.5; q.t = 0; }; list.forEach((q) => { const t = q.t; move(q); q.t = t; }); m.frustumCulled = false; stage.group.add(m);
  (stage.ticks ||= []).push((dt) => { list.forEach((q, k) => { q.t += dt; if (q.t > 1.5) move(q); const f = q.t / 1.5, s = q.s * (f < 0.86 ? Math.sin(f * 1.8) : 0.001); M.makeScale(s, s * 0.8, s).setPosition(q.x, y, q.z); m.setMatrixAt(k, M); }); m.instanceMatrix.needsUpdate = true; });
}

// A hoop hanging over a jump, to fly through
export function hoop(stage, u, { r = 12.5, y = 7, tubeR = 0.9, look, extra = null, f = 0.5 }) { const { T } = stage, J = jumpAt(T, u), i = T.next(J.lip, Math.round(J.len * f)), g = frameAt(T, i); g.position.y = T.y[J.lip] + (T.y[J.land] - T.y[J.lip]) * f + y * 4 * f * (1 - f); stage.group.add(g); stage.add([S(ring(r, tubeR, 56, 10), look), ...(extra?.(r) || [])], { parent: g }); return g; }
