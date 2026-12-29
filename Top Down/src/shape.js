// The room each car takes up on the ground. Walls, barriers and solid things stop its bodywork and not just its
// middle, so a car is never drawn part-way inside one. Pure logic, no drawing.
import { press } from './wild.js';

// By car, in the order of STYLES: how far it reaches in front of its middle, behind it, and to each side.
// test/shape.mjs builds every car and checks that it fits inside these.
export const FOOT = [[2.7, 2.6, 1.3], [3.05, 2.98, 1.37], [3.12, 3.22, 1.27], [3.73, 2.82, 1.46], [3.6, 2.55, 1.65], [2.88, 2.97, 1.59], [3.1, 2.7, 1.83], [2.88, 2.84, 1.29], [2.8, 2.93, 1.3], [3.08, 3.14, 1.34], [3.05, 3.15, 1.31], [3.15, 3.08, 1.47], [2.47, 2.3, 1], [2.47, 2.3, 1], [2.47, 2.3, 1], [2.4, 2.23, 1], [2.4, 2.23, 1], [2.28, 2.12, 0.95], [2.4, 2.23, 1], [2.4, 2.23, 1], [2.47, 2.3, 1], [2.4, 2.23, 1]];
// The last ten are motorbikes, not much over half as wide as a car, and that with room for them to lean: they go through gaps and sit two abreast where cars cannot. Where the rules differ for them
// (how they turn in sim.js, how they go down in crash.js) this says which they are.
export const BIKES = new Set([12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
// The twelve cars are put away for now: only the motorbikes are on the menu, and when you ride one so do all the others. Nothing of the cars is thrown away, and a race
// still runs with one (the tests drive them): make this false and they are back. GARAGE is what the menu offers, in its order.
export const BIKES_ONLY = true;
export const GARAGE = FOOT.map((_, k) => k).filter((k) => !BIKES_ONLY || BIKES.has(k));
const ROUND = 0.5; // how rounded its corners are

// Where the inner side of the barriers is drawn, measured from the middle of the road. Where the road is wider they move out with it.
// Island circuit and the other outdoor circuits (road.js and nature.js): walls, fences and tyre walls each stand somewhere of their own. The tyres stacked beside every ramp stand on them or behind them.
export const ISLAND = { wall: 10.2, fence: 12.75, tyres: 9.5, post: 0.75, pier: 0.25 }; // post, pier: a side road's fence, past the room its cars have
// Everywhere else the walls are a row of pieces (wallsOf in stage-kit.js) with their middle 11.45 out, 6.45 on a side road, and each
// track's pieces are a different thickness. This is the inner side of the main road's; a side road's is 5 nearer.
export const WALLS = { ultra: 10.4, picnic: 10.45, garden: 10.4, breakfast: 10.55, sushi: 10.4, pool: 10.25, maze: 10.35, golf: 10.5, workbench: 10.45, music: 10.3, desk: 10.45, bath: 10.4 };
const PLAIN = 10.2; // a track that is not listed
const outdoor = (map) => map.id === 'island' || !!map.country; // drawn by road.js and nature.js, as Island circuit is

// T.face: for every sample, how far out the inner side of the barrier is, or Infinity where nothing stands
export function faces(T) {
  const { n, total } = T, F = (T.face = new Float32Array(total).fill(Infinity)), id = T.map.id, own = outdoor(T.map) ? null : T.map.dirt ? PLAIN : WALLS[id] ?? PLAIN; // the bank of a dirt track is the same everywhere, see dirt.js
  for (let i = 0; i < total; i++) {
    const main = i < n, e = T.edge[i], wide = T.wide[i] || 0; if (main && T.wild[i]) continue;
    if (own) { if (e === 'wall') F[i] = (main ? own : own - 5) + wide; continue; }
    F[i] = e === 'wall' ? ISLAND.wall + wide : e === 'fence' ? (main ? ISLAND.fence + wide : T.limit[i] + (T.bridge[i] ? ISLAND.pier : ISLAND.post)) : e === 'tyres' ? ISLAND.tyres : Infinity;
  }
  const thick = new Float32Array(total).fill(own ? 2 * (11.45 - own) : 0); if (!own) for (let i = 0; i < total; i++) thick[i] = T.edge[i] === 'wall' ? 0.85 : T.edge[i] === 'tyres' ? 2 : 0.45;
  // Where a barrier stops or steps back, its end is something to run into as well: a short solid across it (see `Solid things` in sim.js).
  // T.ends: for every sample, the ones near enough to matter
  const E = (T.ends = new Array(total).fill(null)), taper = (T.taper = new Float32Array(total * 2).fill(Infinity)), mouth = (T.funnel = new Float32Array(total)), at = (i, s) => ((T.cut[i] | T.drop[i] | (T.free?.[i] || 0)) & (s < 0 ? 1 : 2) || T.gap[i] || mouth[i] ? Infinity : F[i]);
  // T.funnel: the last of the open ground before a barrier begins narrows to the mouth of the road, half a step wider with every step back from it.
  // step() in sim.js eases cars in there, so nobody arrives outside the barrier and has to come through it. Where the barrier stops and the open
  // ground starts there is none: you leave the road as sharply as you like. It holds how wide the road is at the mouth: further out than
  // that and a bit, you have missed the way in, and are put back on the road (strayed() in crash.js)
  for (let i = 0; i < n; i++) { if (T.wild[i] || F[i] === Infinity) continue; for (let k = 1; k <= 16; k++) { const j = (i - k + n) % n; if (!T.wild[j]) break; if (F[i] + k * 0.5 < F[j]) { F[j] = F[i] + k * 0.5; mouth[j] = T.limit[i]; } } }
  // T.gate: the same where you can ride beside the road (see verge.js). How far out the barrier ahead stands, for the last steps before it: T.verge narrows to nothing there, and the bodywork needs room as well
  if (T.free) { const G = (T.gate = new Float32Array(total * 2).fill(Infinity)); for (let i = 0; i < n; i++) for (const a of [0, 1]) if (T.free[i] & (a + 1)) for (const d of [1, -1]) for (let k = 1; k <= 30; k++) { const f = at((i + d * k + n) % n, a ? 1 : -1); if (f < Infinity) { G[i * 2 + a] = Math.min(G[i * 2 + a], f + Math.max(0, k - 14) * 0.15); break; } } }
  const beside = (i, d) => { if (i < n) return (i + d + n) % n; const B = T.branches[T.path[i]], j = i + d; return j < B.start || j >= B.start + B.len ? -1 : j; };
  for (let i = 0; i < total; i++) for (const s of [-1, 1]) {
    const f = at(i, s); if (f === Infinity) continue;
    for (const d of [-1, 1]) {
      const j = beside(i, d); if (j < 0 || (T.free?.[j] || 0) & (s < 0 ? 1 : 2) /* you are eased in there well before it: see T.gate */ || at(j, s) <= f + 0.3) continue;
      // Drawn, a barrier stops somewhere in the step before its last point (measured: at that point on some, up to 1.8 short of it on others)
      const o = (f + thick[i] / 2) * s, S = { kind: 'end', end: true, x: T.x[i] + T.nx[i] * o - T.tx[i] * d * 0.7, z: T.z[i] + T.nz[i] * o - T.tz[i] * d * 0.7, y: T.y[i] - 0.5, h: 2.1, w: 1.4, d: thick[i], c: T.tx[i], s: -T.tz[i] }, round = Math.hypot(0.7, thick[i] / 2);
      for (let q = 0; q < total; q++) { // on whichever road, where two meet
        const dx = S.x - T.x[q], dz = S.z - T.z[q]; if (Math.abs(dx) >= 13 || Math.abs(dz) >= 13 || Math.abs(T.y[q] - T.y[i]) >= 4) continue; (E[q] ||= []).push(S);
        // T.taper: the road narrows to the end of a barrier, half a step for every step, on the side it stands and whichever road it belongs to: where the
        // barrier opens for a side road, and where the one from the other road pokes into this one. step() in sim.js keeps cars inside that, so they
        // come to the end already clear of it, on one road or the other
        const l = dx * T.nx[q] + dz * T.nz[q]; if (Math.abs(dx * T.tx[q] + dz * T.tz[q]) > 0.75 || (q < n && T.wild[q])) continue; // the point it stands beside
        const mine = q < n ? i < n : i >= n && T.path[q] === T.path[i], side = l < 0 ? 0 : 1, edge = Math.abs(l) - (mine ? thick[i] / 2 : round); // on another road it stands at an angle
        for (let k = 0, p = q; k <= 12 && p >= 0; k++, p = beside(p, -1)) taper[p * 2 + side] = Math.min(taper[p * 2 + side], edge + k * 0.5); // on the way to it only: past it, the road is as wide as it is
      }
    }
  }
  // A car reaches about three steps in front of its middle, and its nose gets to the end of the barrier first
  const loose = taper.slice(); for (let p = 0; p < total; p++) for (const a of [0, 1]) for (let k = 1, q = beside(p, 1); k <= 3 && q >= 0; k++, q = beside(q, 1)) taper[p * 2 + a] = Math.min(taper[p * 2 + a], loose[q * 2 + a]);
  return T;
}

// How long and wide a car is now, and which way it is drawn facing. A spin whirls the body round, not the heading
export function body(c) { const F = FOOT[c.style] || FOOT[0], z = c.size || 1, a = c.h - (c.whirl || 0); return { f: F[0] * z, b: F[1] * z, w: F[2] * z, cs: Math.cos(a), sn: Math.sin(a) }; }

// How far it reaches from its middle towards (ux, uz), which has length 1
export function reach(B, ux, uz) { const a = ux * B.cs + uz * B.sn, l = Math.abs(uz * B.cs - ux * B.sn), r = Math.min(ROUND, B.w); return ((a > 0 ? B.f : B.b) - r) * Math.abs(a) + (B.w - r) * l + r; }

// The same for a wall along the road: `side` is 1 for the one on the right and -1 for the left. On the outside of a bend the
// wall curves round the car, so its ends come nearer than its middle
export function lean(T, i, B, side) {
  const ux = T.nx[i] * side, uz = T.nz[i] * side, out = Math.max(0, -T.k[i] * side), half = (B.f + B.b) * 0.5 * Math.abs(uz * B.cs - ux * B.sn);
  return reach(B, ux, uz) + (out * half * half) / (2 + 20 * out);
}

// How far out its middle may go on that side before its bodywork meets the barrier. lim: the room it has anyway
export function room(T, i, c, side, lim = T.limit[i], B = body(c)) { if (T.free && T.free[i] & (side < 0 ? 1 : 2)) { const q = i * 2 + (side < 0 ? 0 : 1); if (!T.face) faces(T); return Math.max(1, T.verge[q] + (T.gate[q] < Infinity ? Math.min(lim, T.gate[q] - lean(T, i, B, side)) : lim)); } /* nothing stands there, see verge.js */ const F = (T.face || faces(T).face)[i]; return F === Infinity ? lim : Math.max(Math.min(lim, 1), Math.min(lim, F - lean(T, i, B, side))); }

// Its middle line runs from just behind the nose to just ahead of the tail, and it is B.w wide either side of that.
// The point on that line nearest to (x, z): [x, z, half width]
export function near(c, x, z, B = body(c)) { const t = Math.max(B.w - B.b, Math.min(B.f - B.w, (x - c.x) * B.cs + (z - c.z) * B.sn)); return [c.x + B.cs * t, c.z + B.sn * t, B.w]; }

// How far its bodywork pushes into a solid (see wild.js): [out x, out z, depth] or null
export function sink(S, c, B = body(c)) {
  const lo = B.w - B.b, hi = B.f - B.w, at = (t) => press(S, c.x + B.cs * t, c.z + B.sn * t, B.w + (S.pad || 0)); // pad: how much further out than its own shape it is drawn, see press in wild.js
  if (S.r && !S.square) return at(Math.max(lo, Math.min(hi, (S.x - c.x) * B.cs + (S.z - c.z) * B.sn)));
  // A box: the two ends and the middle of the line, and the places on it nearest to each corner
  let best = null; const keep = (p) => { if (p && (!best || p[2] > best[2])) best = p; }; keep(at(lo)); keep(at(hi)); keep(at((lo + hi) / 2));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = S.x + (a * S.w * S.c + b * S.d * S.s) / 2, z = S.z + (b * S.d * S.c - a * S.w * S.s) / 2; keep(at(Math.max(lo, Math.min(hi, (x - c.x) * B.cs + (z - c.z) * B.sn)))); }
  return best;
}

// Two cars: where their bodywork meets. [x, z, how deep, px, pz]: the way from the first to the second (length 1), how far they overlap, and
// the point where they touch. Or null. Each is its rectangle with the corners rounded off, as reach() has it: its own length and width, nose
// and tail as square as they are drawn, so neither is drawn part-way inside the other
const ALONG = 0.3; // two sides this near to parallel touch all along, not at one corner
const core = (c, B) => { const r = Math.min(ROUND, B.w), m = (B.f - B.b) / 2; return { x: c.x + B.cs * m, z: c.z + B.sn * m, cs: B.cs, sn: B.sn, l: (B.f + B.b) / 2 - r, w: B.w - r, r }; }; // the rectangle inside the rounding
const corners = (R) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [R.x + R.cs * R.l * a - R.sn * R.w * b, R.z + R.sn * R.l * a + R.cs * R.w * b]);
const onto = (R, p) => { const dx = p[0] - R.x, dz = p[1] - R.z, u = Math.max(-R.l, Math.min(R.l, dx * R.cs + dz * R.sn)), v = Math.max(-R.w, Math.min(R.w, dz * R.cs - dx * R.sn)); return [R.x + R.cs * u - R.sn * v, R.z + R.sn * u + R.cs * v]; }; // the nearest place on it
export function touch(p, q, A = body(p), B = body(q)) {
  const P = core(p, A), Q = core(q, B), cp = corners(P), cq = corners(Q), room = P.r + Q.r; let gap = -Infinity, ax = 1, az = 0;
  // The widest gap between them, looking along each of their sides in turn. None: one rectangle is inside the other
  for (const [R, other, way] of [[P, cq, 1], [Q, cp, -1]]) for (const [ux, uz, half] of [[R.cs, R.sn, R.l], [-R.sn, R.cs, R.w]]) {
    let lo = Infinity, hi = -Infinity; for (const c of other) { const d = (c[0] - R.x) * ux + (c[1] - R.z) * uz; if (d < lo) lo = d; if (d > hi) hi = d; }
    if (lo - half > gap) { gap = lo - half; ax = ux * way; az = uz * way; } if (-hi - half > gap) { gap = -hi - half; ax = -ux * way; az = -uz * way; }
  }
  if (gap >= room) return null;
  if (gap <= 0) { // in deep: apart by the shortest way out
    const inside = (R, c) => { const dx = c[0] - R.x, dz = c[1] - R.z; return Math.abs(dx * R.cs + dz * R.sn) <= R.l && Math.abs(dz * R.cs - dx * R.sn) <= R.w; }, in_ = [...cp.filter((c) => inside(Q, c)), ...cq.filter((c) => inside(P, c))];
    const n = in_.length; return n ? [ax, az, room - gap, in_.reduce((s, c) => s + c[0], 0) / n, in_.reduce((s, c) => s + c[1], 0) / n] : [ax, az, room - gap, (P.x + Q.x) / 2, (P.z + Q.z) / 2];
  }
  // Apart: the nearest two places are a corner of one and somewhere on the other
  const pairs = [...cp.map((c) => [c, onto(Q, c)]), ...cq.map((c) => [onto(P, c), c])].map(([a, b]) => [a, b, Math.hypot(b[0] - a[0], b[1] - a[1])]); let d = Infinity, best = null; for (const k of pairs) if (k[2] < d) { d = k[2]; best = k; }
  if (d >= room) return null;
  let x = 0, z = 0, sum = 0; for (const [a, b, l] of pairs) { const k = 1 - (l - d) / ALONG; if (k > 0) { x += (a[0] + b[0]) * 0.5 * k; z += (a[1] + b[1]) * 0.5 * k; sum += k; } }
  return d > 1e-6 ? [(best[1][0] - best[0][0]) / d, (best[1][1] - best[0][1]) / d, room - d, x / sum, z / sum] : [ax, az, room - d, x / sum, z / sum];
}