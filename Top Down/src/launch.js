// Big jumps: the things that throw you up in the air, and the things you land on.
// A jump with `spring` in the map file (seconds in the air) throws every car up and over. A scene gives it a launcher:
//   launcher(stage, u, make, heard)   make(f, J) fills the group f, which sits on the lip looking along the road (x right,
//                                     y up, -z the way you are going), and returns draw(k, t, dt): k is 0 at rest, 1 when it has just gone off
//                                     and swings back past 0. heard(e, { sound, near, pan, burst, mine, fx }) is what it sounds and looks like
//   pad, flap, jet                    three ways of making one
//   stack(stage, from, to, o)         a pile of things under a raised stretch of road, from the ground up
import * as THREE from 'three';
import { rng } from './noise.js';
import { shape as S, join, put, range, rbox, rod, ring, tube, ball, TAU, HALF } from './shapes.js';
import { frameAt } from './stage-kit.js';
import { GLOW } from './light.js';

// For scenes that are not built on Stage: the same helpers on a plain group. Call update every frame, and pass on flings and happen
export const lite = ({ T, group, kit, seed = 3 }) => {
  const stage = { T, group, kit, r: rng(seed), launchers: [], ticks: [], moves: [], add(shapes, { mat = kit, cast = true, parent = group } = {}) { const m = new THREE.Mesh(shapes.isBufferGeometry ? shapes : join(shapes), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }, show(...o) { group.add(...o); return o[0]; } };
  const near = (e) => (e.type === 'boing' && e.kind === 'spring' ? stage.launchers.filter((L) => Math.hypot(L.x - e.x, L.z - e.z) < 30) : []);
  return Object.assign(stage, { attach(play, machines) { for (const H of play.things.hazards?.list || []) { const f = machines[H.look || H.kind]; if (f) stage.moves.push([H, f(H, stage)]); } }, update(dt, at) { for (const [H, f] of stage.moves) f?.(dt, H, at); for (const L of stage.launchers) L.update(dt); for (const f of stage.ticks) f(dt, at); }, flings: (e) => near(e).length > 0, happen: (e, o) => { for (const L of near(e)) L.fire(e, { ...o, near: Math.max(0.12, o.k) * (o.mine ? 1 : 0.45) }); } });
};

const swing = (t) => (t < 0.06 ? t / 0.06 : Math.exp(-(t - 0.06) * 4.2) * Math.cos((t - 0.06) * 15));
export const jumpAt = (T, u) => { let b = null, d = 1e9; for (const J of T.jumps) { if (J.lip >= T.n) continue; const q = Math.abs(T.u[J.lip] - u); if (q < d) { d = q; b = J; } } return b; };

// A voice for a jump that throws you but has nothing of its own to draw here. J is one of T.jumps
export const voice = (stage, J, say) => { if (!J) return; const { T } = stage; (stage.launchers ||= []).push({ J, x: T.x[J.lip], y: T.y[J.lip], z: T.z[J.lip], update() {}, fire(e, o) { if (!o.race) return; say(o.sound, o.near, o.pan); if (o.mine) o.shake(0.6); } }); };
export function launcher(stage, u, make, heard = null) {
  const { T } = stage, J = jumpAt(T, u), f = frameAt(T, J.lip); stage.group.add(f); const L = { J, x: T.x[J.lip], y: T.y[J.lip], z: T.z[J.lip], t: 9, all: 0, still: false, draw: make(f, J), heard };
  L.fire = (e, o) => { L.t = 0; L.still = false; heard?.(e, o); }; L.update = (dt) => { L.t += dt; L.all += dt; if (L.still) return; L.still = L.t > 2 && !L.draw?.always; L.draw?.(L.t > 2 ? 0 : swing(L.t), L.all, dt); };
  (stage.launchers ||= []).push(L); L.draw?.(0, 0, 0); return L;
}

// A sprung pad right across the road: it jumps up on its coils. top(w, d) gives other shapes for what is on it
export function pad(stage, { w = 19, d = 9, top = null, look = { c: 0xe8423a, r: 0.35 }, coil = { c: 0xc4ccd2, r: 0.25, m: 1 }, rise = 5.5, tilt = 0.35, at = 5.2, coils = 3 } = {}) {
  return (f) => {
    const g = new THREE.Group(), springs = new THREE.Group(); f.add(g, springs); g.position.set(0, 0.12, at); springs.position.set(0, 0, at);
    stage.add(top ? top(w, d) : [S(rbox(w, 0.7, d, 0.3, 2), look, 0, 0.1, 0)], { parent: g });
    stage.add(range(coils, (k) => S(tube(range(41, (q) => { const a = (q / 40) * TAU * 4; return [Math.cos(a) * 1.3, q / 40, Math.sin(a) * 1.3]; }), 0.24, 90, 6), coil, (k - (coils - 1) / 2) * (w / coils), 0, 0)), { parent: springs });
    return (k) => { const up = Math.max(-0.02, k) * rise; g.position.y = 0.12 + up; g.rotation.x = Math.max(0, k) * tilt; springs.scale.y = Math.max(0.05, up); springs.visible = up > 0.25; };
  };
}

// A board hinged at its far edge, flicked up from behind. shapes(w, d): the board itself, lying flat with its hinge at z = 0 and running back to z = d
export function flap(stage, { w = 19, d = 13, shapes, turn = 0.85, y = 0.1, at = 0.4, base = null } = {}) {
  return (f) => { const g = new THREE.Group(); f.add(g); g.position.set(0, y, at); stage.add(shapes(w, d), { parent: g }); if (base) stage.add(base(w, d), { parent: f }); return (k) => { g.rotation.x = k > 0 ? k * turn : k * turn * 0.12; }; };
}

// Columns of water, lava or foam that shoot up each side of the road and out of a grating across it
export function jet(stage, { look = { c: 0x9fe4ff, r: 0.1, e: GLOW.indicator }, base = { c: 0x59636b, r: 0.4, m: 1 }, high = 24, sides = [-14.6, 14.6], r = 1.6, idle = 0.1, grate = true, at = 5 } = {}) {
  return (f) => {
    const cols = []; if (grate) stage.add([S(rbox(18.4, 0.5, 7.4, 0.2, 1), base, 0, 0.02, at), ...range(8, (k) => S(rbox(1.2, 0.12, 6, 0.05, 1), { c: 0x14181b, r: 0.8 }, -7.7 + k * 2.2, 0.32, at))], { parent: f });
    for (const s of sides) { stage.add([S(rod(r * 1.5, 2.6, r * 1.9, 24), base, s, 0.9, at), S(ring(r * 1.45, 0.3, 24, 7).rotateX(HALF), base, s, 2.2, at)], { parent: f }); }
    for (const [x, w] of [...sides.map((s) => [s, 1]), ...(grate ? [-6.6, -2.2, 2.2, 6.6].map((x) => [x, 0.62]) : [])]) { const g = new THREE.Group(); f.add(g); g.position.set(x, w === 1 ? 2 : 0.3, at); stage.add([S(rod(r * 0.42 * w, 1, r * 0.86 * w, 12), look, 0, 0.5, 0), ...range(5, (k) => S(ball(r * (0.42 + (k % 3) * 0.14) * w, 9, 7).scale(1, 0.06, 1), look, Math.cos(k * 2.4) * r * 0.6 * w, 1, Math.sin(k * 2.4) * r * 0.6 * w))], { parent: g, cast: false }); cols.push([g, w]); }
    const draw = (k, t) => { cols.forEach(([g, w], q) => { const h = Math.max(w === 1 ? idle * (1 + 0.3 * Math.sin(t * 5 + q * 2)) : 0, Math.abs(k) ** 0.7) * high * (w === 1 ? 1 : 0.42); g.visible = h > 0.15; g.scale.set(1, Math.max(0.01, h), 1); }); }; draw.always = idle > 0; return draw;
  };
}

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
