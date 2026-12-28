// Turns a map's control points into evenly spaced samples (1 unit apart) with
// position, direction, surface, edges and an AI racing line. No rendering here.

import { addRoutes } from './routes.js';
import { kicker, reach } from './jump.js';
import { lay } from './bmx.js';
const HOP = 30; // how wide a gap normally is
import { openGround, wildLimits, planWays, aprons } from './wild.js';
import { sidesOf, verges } from './verge.js';

export const EDGE_LIMIT = { wall: 9.4, tyres: 9.4, fence: 12, open: 14, drop: 9.4 };

export const CLOTH = -0.4; // the table top sits just below the road

// Sides with nothing to stop you falling off: bit 1 is left, bit 2 right.
export const dropBits = (o) => ({ left: 1, right: 2, both: 3 })[o.drop] ?? (o.edge === 'drop' && o.drop !== false ? 3 : 0);

// Spills are wobbly puddles lying on the road, or longer patches across open ground: `turn` is which way the long side (rx) lies. The same outline is used to draw them.
export const spillEdge = (S, a) => 1 + 0.13 * Math.sin(3 * a + S.seed) + 0.09 * Math.sin(5 * a + S.seed * 2.3) + 0.05 * Math.sin(9 * a + S.seed * 3.1);
export function inSpill(S, x, z) {
  const c = Math.cos(S.turn || 0), s = Math.sin(S.turn || 0), ox = x - S.x, oz = z - S.z, dx = (ox * c + oz * s) / S.rx, dz = (oz * c - ox * s) / S.rz, d = Math.hypot(dx, dz);
  return d < 1.3 && d < spillEdge(S, Math.atan2(dz, dx));
}

function catmull(p0, p1, p2, p3, u) {
  // Centripetal Catmull-Rom: no loops or cusps at uneven spacing.
  const d = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])));
  const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
  const t = t1 + (t2 - t1) * u;
  const out = [0, 0];
  for (let k = 0; k < 2; k++) {
    const a1 = ((t1 - t) * p0[k] + (t - t0) * p1[k]) / (t1 - t0);
    const a2 = ((t2 - t) * p1[k] + (t - t1) * p2[k]) / (t2 - t1);
    const a3 = ((t3 - t) * p2[k] + (t - t2) * p3[k]) / (t3 - t2);
    const b1 = ((t2 - t) * a1 + (t - t0) * a2) / (t2 - t0);
    const b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
    out[k] = ((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1);
  }
  return out;
}

// One piece of road from b to c. sa, sb: the way it has to be heading where it starts and ends, if that is fixed. It is at
// both ends of a jump, so that every jump is dead straight.
export function stretch(a, b, c, d, sa, sb) {
  if (!sa && !sb) return (u) => catmull(a, b, c, d, u);
  const [f0, fa, fb, f1] = [0, 1 / 3, 2 / 3, 1].map((u) => catmull(a, b, c, d, u)), L = Math.hypot(c[0] - b[0], c[1] - b[1]), aim = (m, s) => { if (!s) return m; const l = Math.max(Math.hypot(...m), L); return [s[0] * l, s[1] * l]; };
  const m0 = aim([0, 1].map((k) => (-11 * f0[k] + 18 * fa[k] - 9 * fb[k] + 2 * f1[k]) / 2), sa), m1 = aim([0, 1].map((k) => (-2 * f0[k] + 9 * fa[k] - 18 * fb[k] + 11 * f1[k]) / 2), sb);
  return (u) => { const u2 = u * u, u3 = u2 * u, h = 3 * u2 - 2 * u3; return [0, 1].map((k) => (1 - h) * b[k] + (u3 - 2 * u2 + u) * m0[k] + h * c[k] + (u3 - u2) * m1[k]); };
}
export const straight = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

function smoothLoop(src, radius, skip) {
  const n = src.length, out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0, w = 0;
    for (const dir of [1, -1]) {
      for (let k = dir === 1 ? 0 : 1; k <= radius; k++) {
        const j = (i + dir * k + n) % n;
        if (skip && skip[j] !== skip[i]) break; // never blend across a jump
        const g = Math.exp(-4 * (k / radius) ** 2);
        sum += src[j] * g; w += g;
      }
    }
    out[i] = sum / w;
  }
  return out;
}

// shapeOnly: just where the road goes, for drawing small pictures of it. Much quicker, but nobody can drive on it.
export function buildTrack(map, shapeOnly = false) {
  const pts = map.points, np = pts.length;
  const attrs = [];
  let cur = {};
  for (const p of pts) {
    cur = { ...cur, jump: false, mark: null, gap: 0, ...(p[3] || {}) }; // gap: how much of the straight between two points is missing, on a jump. Normally 30, or all of it if it goes down a long way
    attrs.push(cur);
  }

  // Dense walk along the curve, then resample to equal spacing.
  const dense = [];
  const SUB = 60;
  for (let i = 0; i < np; i++) {
    const a = pts[(i - 1 + np) % np], b = pts[i], c = pts[(i + 1) % np], d = pts[(i + 2) % np], hop = (k) => attrs[(k + np) % np].jump && straight(pts[(k + np) % np], pts[(k + 1) % np]), way = stretch(a, b, c, d, hop(i) || hop(i - 1), hop(i) || hop(i + 1));
    for (let k = 0; k < SUB; k++) {
      const [x, z] = way(k / SUB);
      dense.push({ x, z, u: i + k / SUB });
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const n = Math.round(cum[dense.length]);
  const step = cum[dense.length] / n;
  const T = {
    n, step, map,
    x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n),
    tx: new Float32Array(n), tz: new Float32Array(n), // forward
    nx: new Float32Array(n), nz: new Float32Array(n), // right
    k: new Float32Array(n), slope: new Float32Array(n),
    u: new Float32Array(n), gap: new Uint8Array(n), bridge: new Uint8Array(n),
    surf: new Array(n), edge: new Array(n), land: new Array(n), drop: new Uint8Array(n), wild: new Uint8Array(n), // wild: open ground with no road (see wild.js)
    limit: null, line: null, speed: null, jumps: [], marks: [],
  };
  openGround(T, map); T.rigid = new Uint8Array(n); T.hump = new Float32Array(n); // rigid: sides that keep their barriers, see verge.js. hump: how much of the height is a jump, which the ground beside the road does not have
  let j = 0;
  const rawY = new Float32Array(n); T.fill = new Uint8Array(n); // fill: road that is built up from the ground, on a hill or a climb
  for (let i = 0; i < n; i++) {
    const s = i * step;
    while (cum[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length];
    const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    T.x[i] = a.x + (b.x - a.x) * f;
    T.z[i] = a.z + (b.z - a.z) * f;
    const u = a.u + f / SUB;
    T.u[i] = u;
    const ci = Math.floor(u) % np, at = attrs[ci];
    const y0 = pts[ci][2], y1 = pts[(ci + 1) % np][2];
    rawY[i] = y0 + (y1 - y0) * (u - Math.floor(u)); T.gap[i] = 0;
    if (at.jump) { // the gap sits in the middle, with road up to it on both sides. If it goes up, the road climbs all the way before it
      const p = pts[ci], q = pts[(ci + 1) % np], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = Math.hypot(T.x[i] - p[0], T.z[i] - p[1]), g = Math.min(L, at.gap || (y0 - y1 > 6 ? L : HOP)), a0 = (L - g) / 2;
      T.gap[i] = d >= a0 && d <= a0 + g ? 1 : 0; rawY[i] = T.gap[i] ? y0 + ((y1 - y0) * (d - a0)) / g : d < a0 ? y0 : y1; }
    T.surf[i] = at.surf; T.edge[i] = at.edge; T.land[i] = at.land; T.rigid[i] = sidesOf(at.rigid);
    T.bridge[i] = at.bridge ? 1 : 0; T.drop[i] = dropBits(at);
    if (!at.jump && (at.wild || T.dishAt(T.x[i], T.z[i]))) { T.wild[i] = at.wild > 1 ? at.wild : 1; T.drop[i] = 0; const y = T.lay(T.x[i], T.z[i]); if (y > -Infinity) rawY[i] = y; }
    const F = T.wild[i] || at.jump ? null : T.fieldAt(T.x[i], T.z[i]); if (F) { T.wild[i] = 1; T.drop[i] = T.bridge[i] = 0; T.surf[i] = F.surf; T.land[i] = F.land || T.land[i]; rawY[i] = T.lay(T.x[i], T.z[i]); }
  }
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    const dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz);
    T.tx[i] = dx / l; T.tz[i] = dz / l;
    T.nx[i] = -T.tz[i]; T.nz[i] = T.tx[i];
  }
  lift(T, map.heights); for (let i = 0; i < n; i++) if (T.lift[i]) { rawY[i] += T.lift[i]; T.fill[i] = 1; }
  climbs(T, rawY);
  T.y = smoothLoop(rawY, 16, T.gap.map((g, i) => g + (T.wild[i] ? 2 : 0)));
  for (let i = 0; i < n; i++) if (T.wild[i]) T.y[i] = rawY[i];
  // The road meets open ground at the same height.
  for (let i = 0; i < n; i++) for (const d of [1, -1]) { const w = (i + d + n) % n; if (!T.wild[w] || T.wild[i] || T.gap[i]) continue; const up = T.y[w] - T.y[i]; for (let k = 0; k < 26; k++) { const q = (i - d * k + n) % n; if (T.gap[q] || T.wild[q]) break; const f = 1 - k / 26; T.y[q] += up * f * f * (3 - 2 * f); } }

  // Jumps: a ramp up to each gap, as steep as the flight over it (see jump.js), and a down-ramp after it.
  for (let i = 0; i < n; i++) {
    if (T.gap[i] && !T.gap[(i - 1 + n) % n]) {
      let e = i;
      while (T.gap[e % n]) e++;
      T.jumps.push({ lip: (i - 1 + n) % n, land: e % n, len: e - i + 1 });
    }
  }
  const RAMP = 15; T.ramp = new Float32Array(n); // how much of the height is a ramp up to or down from a jump
  for (const J of T.jumps) {
    const big = J.len > 28 ? 1 : 0.45, e = (J.land + 6) % n; let up = 0, size = 0; while (size < RAMP && !T.wild[(J.lip - size + n) % n]) size++; // straight off open ground there is hardly any ramp
    if (size > 5) up = kicker(T.y[J.lip], T.y[e] + (T.wild[e] ? 0 : 0.72 * big), Math.min(T.wild[J.land] ? 30 : 999, J.len * step + 3), size * step, (T.y[J.lip] - T.y[(J.lip - 3 + n) % n]) / (3 * step));
    for (let k = 0; k < RAMP; k++) {
      const f = 1 - k / RAMP;
      if (k < size) { const g = 1 - k / size; T.y[(J.lip - k + n) % n] += up * g * g; T.ramp[(J.lip - k + n) % n] += up * g * g; }
      if (!T.wild[(J.land + k) % n]) { T.y[(J.land + k) % n] += 2.0 * big * f * f; T.ramp[(J.land + k) % n] += 2.0 * big * f * f; }
    }
  }
  T.hump.set(T.ramp);
  // Rows of BMX jumps: [where, which ones, size] (see bmx.js)
  T.lump = new Uint8Array(n); T.small = new Float32Array(n); T.rolls = new Uint8Array(n); T.skim = new Float32Array(n); T.pop = new Float32Array(n); T.hops = {}; T.bmx = (map.bmx || []).map(([u0, kinds, size]) => lay(T, sampleOf(T, u0), kinds, size));
  cambers(T, map.camber || []);
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    if (T.gap[b] && !T.gap[i]) T.slope[i] = (T.y[i] - T.y[a]) / step;
    else if (T.gap[a] && !T.gap[i]) T.slope[i] = (T.y[b] - T.y[i]) / step;
    else T.slope[i] = (T.y[b] - T.y[a]) / (2 * step);
    let dh = Math.atan2(T.tz[b], T.tx[b]) - Math.atan2(T.tz[a], T.tx[a]);
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    T.k[i] = dh / (2 * step);
  }
  for (const R of T.bmx) for (const J of R.jumps) { const a = J.lip, b = (a + 1) % n, s = (T.y[a] - T.y[(a - 3 + n) % n]) / (3 * step); T.slope[a] = T.pop[a] = T.pop[b] = s; T.slope[b] = (T.y[(a + 2) % n] - T.y[b]) / step; }
  // How sharply the road falls away: over a crest a car leaves the ground once speed² times this beats gravity
  T.bow = new Float32Array(n); for (let i = 0; i < n; i++) { let ok = true; for (let k = -3; k <= 3; k++) { const q = (i + k + n) % n; if (T.gap[q] || T.wild[q]) ok = false; } if (ok) T.bow[i] = (T.slope[(i - 2 + n) % n] - T.slope[(i + 2) % n]) / (4 * step); }
  T.limit = smoothLoop(T.edge.map((e) => EDGE_LIMIT[e]), 8); wildLimits(T);
  // Wider stretches for overtaking, in a map file: wide: [[from, to, how much wider each side]]. The road eases out and back in.
  T.wide = new Float32Array(n); for (const [u0, u1, extra = 4] of map.wide || []) { const a = sampleOf(T, u0), len = (sampleOf(T, u1) - a + n) % n; const ease = Math.min(26, len / 3); for (let k = 0; k <= len; k++) { const f = Math.min(1, k / ease, (len - k) / ease), i = (a + k) % n; T.wide[i] = extra * f * f * (3 - 2 * f); T.limit[i] += T.wide[i]; } }

  // How fast computer drivers dare to go: the right pace off every lip, and no further off a jump than the road runs straight
  T.cap = new Float32Array(n).fill(56); for (const R of T.bmx) for (const J of R.jumps) for (let k = 0; k < 8; k++) { const i = (J.lip - k + n) % n; T.cap[i] = Math.min(T.cap[i], J.pace * 1.04); }
  for (const J of T.jumps) { J.most = fastest(T, J); for (let k = 0; k < 4; k++) { const i = (J.lip - k + n) % n; T.cap[i] = Math.min(T.cap[i], Math.max(38, J.most * 0.96)); } }

  attrs.forEach((a, i) => a.mark && T.marks.push({ kind: a.mark, at: sampleOf(T, i) }));
  aprons(T); if (shapeOnly) { T.line = new Float32Array(n); T.speed = new Float32Array(n).fill(40); T.ways = []; } else { buildRacingLine(T); planWays(T); }
  T.dry = !!map.dry; // no sea under this one
  // Roofed stretches of the main road: { kind, u: [from, to] }. Nobody is knocked out through the walls.
  T.closed = new Uint8Array(n); T.covers = (map.covers || []).map((C) => { const from = sampleOf(T, C.u[0]), to = sampleOf(T, C.u[1]); for (let i = from; i <= to; i++) T.closed[i] = 1; return { ...C, from, to }; });
  T.spills = (map.spills || []).map((S, k) => ({ seed: k * 1.7 + 1, ...S }));
  addRoutes(T, map.routes || [], { stretch, straight, sampleOf, dropBits }); return shapeOnly ? T : verges(T, { sampleOf, spot });
}

export function buildRacingLine(T) {
  const { n } = T, o = new Float32Array(n), D = 9;
  for (let it = 0; it < 700; it++) {
    for (let i = 0; i < n; i++) {
      const a = (i - D + n) % n, b = (i + D) % n;
      const px = T.x[i] + T.nx[i] * o[i], pz = T.z[i] + T.nz[i] * o[i];
      const mx = (T.x[a] + T.nx[a] * o[a] + T.x[b] + T.nx[b] * o[b]) / 2;
      const mz = (T.z[a] + T.nz[a] * o[a] + T.z[b] + T.nz[b] * o[b]) / 2;
      o[i] += 0.5 * ((mx - px) * T.nx[i] + (mz - pz) * T.nz[i]);
      const lim = Math.min(T.gap[i] ? 3 : 6, T.limit[i] - 2.6);
      o[i] = Math.max(-lim, Math.min(lim, o[i]));
    }
  }
  T.line = smoothLoop(o, 6);
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = (q) => { const m = (q + n) % n; return [T.x[m] + T.nx[m] * T.line[m], T.z[m] + T.nz[m] * T.line[m]]; };
    const a = p(i - 6), b = p(i), c = p(i + 6);
    let dh = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    dh = Math.abs(Math.atan2(Math.sin(dh), Math.cos(dh)));
    const k = dh / Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1]) / 2);
    const lean = T.lean ? -T.lean[i] * Math.sign(T.k[i]) * LEAN_GRIP : 0; // road that leans into the bend can be taken faster, and the other way slower
    v[i] = Math.min(T.cap ? T.cap[i] : 56, Math.sqrt(Math.max(34, 62 + lean) / Math.max(k, 1e-3)));
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 1; i >= 0; i--) {
      const b = (i + 1) % n;
      v[i] = Math.min(v[i], Math.sqrt(v[b] * v[b] + 2 * 24 * T.step));
    }
  }
  T.speed = v;
}

// Cambers: stretches where the whole road leans to one side. In a map file: camber: [[from, to, how much]]. How much is the
// height gained for every step across: 0.2 is gentle, 0.3 steep. Above 0 the right side is the high one, below 0 the left.
// The low edge never sinks into the ground: on the flat the whole road rises with the high side, and up on a hill it leans about its middle. It eases in and out, and never leans near a jump, open ground
// or a full table top, as cars leave and land by the middle of the road. Low table tops, rolls and whoops can lie on it. T.lean: how much, for every sample. T.high: height across it.
export const CAMBER_EASE = 40, LEAN_GRIP = 45;
function cambers(T, list) {
  const { n } = T; T.lean = new Float32Array(n); T.high = function (i, lat) { return this.y[i] + this.lean[i] * lat; };
  for (const [u0, u1, much] of list) {
    const a = sampleOf(T, u0), len = (sampleOf(T, u1) - a + n) % n, ease = Math.min(CAMBER_EASE / T.step, len / 2);
    for (let k = 0; k <= len; k++) {
      const i = (a + k) % n, f = Math.min(1, k / ease, (len - k) / ease), s = much * f * f * (3 - 2 * f); if (T.gap[i] || T.wild[i] || T.lump?.[i] > 1) continue;
      const up = Math.abs(s) * 12.6 * (1 - Math.min(1, Math.max(0, T.lift?.[i] || 0) / 8)); T.lean[i] = s; T.y[i] += up; if (T.rolls?.[i]) T.skim[i] += up; if (T.fill) T.fill[i] = 1;
    }
  }
}

// How the road rises and falls round the lap, on top of the heights of its points: heights: [[where, how high], ...] in the
// order you come to them. It goes smoothly from each to the next, and is level between two that are the same. Open ground stays put.
function lift(T, list) {
  const { n } = T, out = (T.lift = new Float32Array(n)); if (!list?.length) return; const at = list.map(([u, h]) => [sampleOf(T, u), h]);
  for (let q = 0; q < at.length - 1; q++) { const [a, h0] = at[q], [b, h1] = at[q + 1], len = b - a; for (let k = 0; k <= len; k++) { const f = len ? k / len : 1, i = a + k; if (!T.wild[i]) out[i] = h0 + (h1 - h0) * f * f * (3 - 2 * f); } }
}

// Where a jump goes up, the road climbs to that height first, as gently as there is room for
function climbs(T, y) {
  const { n } = T; for (let i = 0; i < n; i++) { if (!T.gap[i] || T.gap[(i - 1 + n) % n]) continue;
    let e = i; while (T.gap[e % n]) e++; const lip = (i - 1 + n) % n, up = y[e % n] - y[lip]; if (up < 0.8) continue;
    const want = Math.max(46, up / 0.27); let R = 0; while (R < want && !T.wild[(lip - R + n) % n] && !T.gap[(lip - R + n) % n]) R++;
    const q = 0.35; for (let k = 0; k < R; k++) { const f = 1 - k / R, j = (lip - k + n) % n; y[j] += up * (f < q ? (f * f) / (2 * q) : f - q / 2) / (1 - q / 2); T.fill[j] = 1; } for (let j = i; j < e; j++) y[j % n] = y[e % n]; if (up / R > 0.36) (T.steep ||= []).push([T.u[lip], up, R]); }
}

// The fastest a car can take a jump and still come down on the road
export function fastest(T, J) {
  const { n } = T, x = T.x[J.land] - T.x[J.lip], z = T.z[J.land] - T.z[J.lip], len = Math.hypot(x, z) || 1, dx = x / len, dz = z / len; let far = 0;
  for (let k = 0; k < 130; k++) { const q = (J.land + k) % n; if (T.gap[q] || Math.abs((T.x[q] - T.x[J.lip]) * -dz + (T.z[q] - T.z[J.lip]) * dx) > T.limit[q] * 0.8) break; far = (T.x[q] - T.x[J.lip]) * dx + (T.z[q] - T.z[J.lip]) * dz; }
  let v = 30; while (v < 75 && reach(v, T.slope[J.lip], T.y[J.lip] - T.y[(J.land + 6) % n]) < far) v += 0.5; return v;
}

// Closest sample near a known index. A local search keeps the upper and lower
// roads separate where they cross.
export function locate(T, x, z, hint, span = 14) {
  let best = hint, bd = Infinity;
  const B = hint >= T.n ? T.branches[T.path[hint]] : null; // stay on the road we are on
  for (let k = -span; k <= span; k++) {
    const i = B ? hint + k : (hint + k + T.n) % T.n;
    if (B && (i < B.start || i >= B.start + B.len)) continue;
    const d = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// A place on the track: { u } on the main loop, or { route, at } part-way along a side road.
// Layouts (see layouts.js) work out the sample beforehand and give it as { i }.
export const spot = (T, S) => S.i ?? (S.route === undefined ? sampleOf(T, S.u) : T.branches[S.route].start + Math.round(S.at * (T.branches[S.route].len - 1)));

export function sampleOf(T, u) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < T.n; i++) { const d = Math.abs(T.u[i] - u); if (d < bd) { bd = d; best = i; } }
  return best;
}
