// Variations on a finished track, used by the tournament: the lap run backwards, a side
// road used as the main road, or side roads closed off. Everything is made from the
// samples of the normal track, so map files and scenery stay exactly as they are.
//   layout(T, { reverse: true, via: [0], shut: [1] })   the numbers are routes in the map file
// The result drives like any other track, and also has
//   base: the normal track, which the scenery is built from
//   of: where each of its samples ended up, -1 if that bit of road is not in use
//   barriers: [sample, side] wherever something has to stand across an old opening
import { buildRacingLine, spot } from './track.js';
import { planWays, aprons } from './wild.js';
import { joinUp, sideOf } from './routes.js';
import { GRAVITY } from './jump.js';

const START = 6; // the chequers are painted on samples 1 to 5, so backwards the lap starts on their far side
const FUNNEL = 34; // how gradually a wide road narrows to a side road
const G = GRAVITY;
const ease = (t) => t * t * (3 - 2 * t), swap = (b) => (b & 1 ? 2 : 0) | (b & 2 ? 1 : 0);

export const plain = (L) => !L || !(L.reverse || L.via?.length || L.shut?.length);

// The samples of the main road in driving order, and of each side road that is still open.
export function order(T, { reverse = false, via = [], shut = [] }) {
  let main = [];
  for (let i = 0; i < T.n; i++) { const B = T.branches.find((b) => b.from === i && via.includes(b.id)); if (B && B.to >= i) { for (let k = 0; k < B.len; k++) main.push(B.start + k); i = B.to; } else main.push(i); }
  const open = T.branches.filter((b) => !via.includes(b.id) && !shut.includes(b.id)), sides = open.map((B) => Array.from({ length: B.len }, (_, k) => B.start + (reverse ? B.len - 1 - k : k)));
  if (reverse) { main.reverse(); const s = main.indexOf(START); main = [...main.slice(s), ...main.slice(0, s)]; }
  return { main, sides, open };
}

export function layout(T, spec) {
  if (plain(spec)) return T;
  T.cuts?.forEach((q) => q.reset()); // pieces lifted out in the last race go back in first
  const { reverse = false, via = [] } = spec, s = reverse ? -1 : 1, { main, sides, open } = order(T, spec), n = main.length, all = [...main, ...sides.flat()], total = all.length;
  const D = Object.create(T), pick = (a, f = (v) => v) => (ArrayBuffer.isView(a) ? a.constructor.from(all, (b) => f(a[b])) : all.map((b) => f(a[b])));
  Object.assign(D, { base: T, spec, n, total, of: new Int32Array(T.total).fill(-1) }); all.forEach((b, i) => { if (D.of[b] < 0) D.of[b] = i; });
  for (const k of ['x', 'z', 'y', 'u', 'gap', 'bridge', 'surf', 'edge', 'land', 'wild', 'limit', 'inset', 'wide', 'lump', 'rolls', 'skim', 'lift', 'fill', 'cap', 'bow', 'hump', 'foot']) D[k] = pick(T[k]);
  for (const k of ['tx', 'tz', 'nx', 'nz', 'k', 'slope', 'lean']) D[k] = pick(T[k], (v) => v * s);
  D.pop = pick(T.pop, (v) => (reverse ? 0 : v)); D.ramp = Float32Array.from(main, (b) => (b < T.n ? T.ramp[b] : 0)); D.hops = {}; if (!reverse) for (const [k, v] of Object.entries(T.hops)) { const j = D.of[+k]; if (j >= 0) D.hops[j] = v; } D.drop = pick(T.drop, reverse ? swap : undefined); D.free = pick(T.free, reverse ? swap : undefined); D.verge = Float32Array.from({ length: total * 2 }, (_, q) => T.verge[all[q >> 1] * 2 + (reverse ? 1 - (q & 1) : q & 1)]); D.closed = pick(T.closed, (v) => v || 0); D.hold = main.map((b) => T.hold[b] || null); D.clear = Uint8Array.from(main, (b) => (b < T.n ? T.clear[b] : 1));

  // Where a side road takes over, the main road drifts across to meet it and narrows to its width.
  for (const B of T.branches) if (via.includes(B.id)) for (const [end, old, out] of [[B.start, B.from, -1], [B.start + B.len - 1, B.to, 1]]) {
    const dx = T.x[end] - T.x[old], dz = T.z[end] - T.z[old], j = D.of[end], w = T.limit[end];
    for (let k = 1; k <= FUNNEL; k++) { const i = (j + out * s * k + n) % n, f = ease(1 - k / (FUNNEL + 1)); D.x[i] += dx * f; D.z[i] += dz * f; D.limit[i] = Math.min(D.limit[i], w + (D.limit[i] - w) * (1 - f)); D.free[i] = 0; D.verge[i * 2] = D.verge[i * 2 + 1] = 0; if (D.edge[i] === 'verge') D.edge[i] = 'wall'; }
    for (let k = -3; k <= FUNNEL + 2; k++) {
      const i = (j + out * s * k + n) % n, a = (i - 1 + n) % n, b = (i + 1) % n, ex = D.x[b] - D.x[a], ez = D.z[b] - D.z[a], l = Math.hypot(ex, ez) || 1; D.tx[i] = ex / l; D.tz[i] = ez / l; D.nx[i] = -D.tz[i]; D.nz[i] = D.tx[i];
      if (!D.gap[a] && !D.gap[b] && !D.gap[i]) D.slope[i] = (D.y[b] - D.y[a]) / l;
    }
    for (let k = -2; k <= FUNNEL + 1; k++) { const i = (j + out * s * k + n) % n, a = (i - 3 + n) % n, b = (i + 3) % n, dh = Math.atan2(D.tz[b], D.tx[b]) - Math.atan2(D.tz[a], D.tx[a]); D.k[i] = Math.atan2(Math.sin(dh), Math.cos(dh)) / 6; }
  }

  // Side roads
  D.path = new Int16Array(total).fill(-1); D.branches = []; let start = n;
  open.forEach((B, id) => {
    const from = D.of[reverse ? B.to : B.from], to = D.of[reverse ? B.from : B.to]; for (let i = 0; i < B.len; i++) D.path[start + i] = id;
    D.branches.push({ ...B, id, was: B.id, start, from, to, span: (to - from + n) % n, side: sideOf(D, from, start, B.len) }); start += B.len;
  });

  // Jumps. Backwards only suits tracks with no big drops, as nothing throws a car back up one (test/tournament.mjs checks).
  D.jumps = []; D.jumpOf = new Array(total).fill(null);
  const leap = (lip, land, len) => {
    const J = { lip, land, len };
    D.jumps.push(J); for (let k = 0; k <= len; k++) D.jumpOf[lip < n ? (lip + k) % n : lip + k] = J;
  };
  for (let i = 0; i < n; i++) if (D.gap[i] && !D.gap[(i - 1 + n) % n]) { let e = i; while (D.gap[e % n]) e++; leap((i - 1 + n) % n, e % n, e - i + 1); }
  for (const B of D.branches) for (let i = B.start + 1; i < B.start + B.len; i++) if (D.gap[i] && !D.gap[i - 1]) { let e = i; while (D.gap[e]) e++; leap(i - 1, e, e - i + 1); }

  // How to drive it
  aprons(D); buildRacingLine(D); planWays(D); const speed = new Float32Array(total); speed.set(D.speed); const line = new Float32Array(total); line.set(D.line);
  for (const B of D.branches) { const last = B.start + B.len - 1; for (let i = B.start; i <= last; i++) speed[i] = Math.min(56, D.cap[i], Math.sqrt(56 / Math.max(1e-3, Math.abs(D.k[i])))); speed[last] = Math.min(speed[last], speed[B.to]); for (let i = last - 1; i >= B.start; i--) speed[i] = Math.min(speed[i], Math.sqrt(speed[i + 1] ** 2 + 48)); }
  // Slow enough over a crest to keep the wheels down where the road bends beyond it.
  const next = (i) => (i < n ? (i + 1) % n : D.path[i + 1] === D.path[i] ? i + 1 : -1);
  if (reverse) for (let i = 4; i < total - 4; i++) { const f = (D.slope[i - 4] - D.slope[i + 4]) / 8; if (f > 0.004 && !D.jumpOf[i] && D.path[i - 4] === D.path[i + 4] && D.limit[i] < 6) speed[i] = Math.min(speed[i], Math.sqrt((G * 1.1) / f)); }
  if (reverse) for (let i = total - 1; i >= 0; i--) { const j = next(i); if (j >= 0) speed[i] = Math.min(speed[i], Math.sqrt(speed[j] ** 2 + 48)); }
  D.speed = speed; D.line = line; joinUp(D);

  // Old openings that lead nowhere, and the funnels, are lined with barriers. So is the
  // outside of any bend on a narrow road with a drop beside it, as nobody has driven it this way before.
  D.barriers = [];
  for (let i = 0; i < total; i++) {
    const b = all[i], was = reverse ? swap(T.cut[b]) : T.cut[b]; let bits = (was & ~D.cut[i]) | (T.limit[b] - D.limit[i] > 0.7 ? 3 & ~D.cut[i] : 0);
    if (D.drop[i] && D.limit[i] < 6) for (let k = -16; k <= 24; k += 2) { const j = D.next(i, k), bend = D.path[j] === D.path[i] ? D.k[j] : 0; if (Math.abs(bend) > 0.012) bits |= D.drop[i] & (bend > 0 ? 1 : 2) & ~D.cut[i]; }
    if (!bits || D.gap[i]) continue;
    D.drop[i] &= ~bits; for (const [bit, side] of [[1, -1], [2, 1]]) if (bits & bit) D.barriers.push([i, side]);
  }
  // At each closed fork, a sign pointing the way that is open.
  D.signs = T.gores.filter((g) => D.of[T.branches[g.id].start] < n && g.fork !== reverse).map((g) => {
    const B = T.branches[g.id], used = via.includes(B.id), i = D.of[used ? (reverse ? B.start + B.len - 1 : B.start) : reverse ? B.to : B.from], j = (i + 34) % n; return { x: g.x, y: g.y, z: g.z, a: Math.atan2(D.tz[j], D.tx[j]) };
  });
  D.marks = T.marks.map((m) => ({ ...m, at: D.of[reverse ? (m.at + 9) % T.n : m.at] })).filter((m) => m.at >= 0);
  D.map = translate(T, D, s); return D;
}

// Machines that cross the road measure it from the other side when it runs backwards.
const flip = (H, s) => (s < 0 && H.back !== undefined ? { ...H, u: H.back } : s > 0 || H.way !== 'sweep' ? H : { ...H, from: -H.from, to: -H.to, ...(H.aim && { aim: -H.aim }) });
// The map's list of things, moved to where they are on the new road. Anything beside a
// road that is no longer used is left out.
function translate(T, D, s) {
  const M = T.map, on = (S, i = spot(T, S)) => { const at = D.of[i]; return at < 0 ? null : { ...S, i: at, ...(S.lat && { lat: S.lat * s }), ...(typeof S.side === 'number' && { side: S.side * s }) }; };
  const list = (L, f = (S) => on(S)) => (L || []).map(f).filter(Boolean), one = (S) => (S ? on(S) : undefined);
  return {
    ...M, herds: list(M.herds), crowds: list(M.crowds), toys: list(M.toys), pickups: list(M.pickups), cow: one(M.cow), train: one(M.train), boulder: one(M.boulder), tree: one(M.tree),
    smash: list(M.smash, (S) => on(S, s < 0 ? T.next(spot(T, S), ((S.n || 1) - 1) * (S.gap || 3)) : undefined)), // rows start from their other end
    boosts: list(M.boosts).filter((S) => { for (let k = 4; k < 46; k++) { const i = D.next(S.i, k); if (D.speed[i] < 33) return false; } return true; }), // never into a corner
    hazards: M.hazards && list(M.hazards, (H) => (H.u === undefined && H.route === undefined ? H : on(flip(H, s)))),
    toaster: M.toaster && { ...M.toaster, spots: list(M.toaster.spots) }, balls: M.balls && { ...M.balls, loose: one(M.balls.loose) || { i: Math.min(60, D.n - 1) } },
  };
}
