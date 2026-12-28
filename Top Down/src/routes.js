// Alternative routes. Each one is a narrow side road that leaves the main loop
// and rejoins it later. Its samples are stored after the loop's own samples
// (index n and up), so everything that reads T.x[i] works on both.

import { kicker, reach } from './jump.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KEYS = ['x', 'z', 'y', 'tx', 'tz', 'nx', 'nz', 'k', 'slope', 'u', 'gap', 'bridge', 'surf', 'edge', 'land', 'drop', 'wild', 'limit', 'line', 'speed'];
const NARROW = new Set(['knife', 'rim', 'pot']); // these are drawn one width all along
const ZONE = 75; // how far from a junction a car may swap between the two roads

// The points of a side road, lifted along with the main road. While the two run side by side they climb together; once they
// are apart the side road makes its own even way to the height it comes back in at. Both ends of a jump go up by the same
function raised(T, points, a, b) {
  const n = T.n, all = [[T.x[a], T.z[a]], ...points, [T.x[b], T.z[b]]], far = [0]; for (let i = 1; i < all.length; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const beside = (from, dir) => { // how far along the side road the two part, and the lift there
    const L = far.at(-1), out = [[0, T.lift[from]]];
    for (let s = 3; s < L * 0.45; s += 3) { const w = dir > 0 ? s : L - s; let k = 1; while (far[k] < w) k++; const g = (w - far[k - 1]) / (far[k] - far[k - 1] || 1), x = all[k - 1][0] + (all[k][0] - all[k - 1][0]) * g, z = all[k - 1][1] + (all[k][1] - all[k - 1][1]) * g; let d = 1e9, at = from; for (let q = -6; q < s / T.step + 30; q++) { const i = (from + dir * q + n) % n, e = Math.hypot(T.x[i] - x, T.z[i] - z); if (e < d) { d = e; at = i; } } if (d > 15) break; out.push([s, T.lift[at]]); }
    return out;
  }, A = beside(a, 1), B = beside(b, -1), L = far.at(-1); let s0 = A.at(-1)[0], s1 = L - B.at(-1)[0]; const ya = A.at(-1)[1], yb = B.at(-1)[1], near = (Q, s) => Q.reduce((p, q) => (Math.abs(q[0] - s) < Math.abs(p[0] - s) ? q : p))[1];
  points.forEach((p, i) => { if (!p[3]?.jump) return; const foot = far[i], down = far[Math.min(i + 2, far.length - 1)]; if (foot + down < L) s0 = Math.min(s1 - 1, Math.max(s0, down)); else s1 = Math.max(s0 + 1, Math.min(s1, foot)); }); // the climb waits until any jump is over
  const h = points.map((_, i) => { const s = far[i + 1]; return s <= s0 ? near(A, s) : s >= s1 ? near(B, L - s) : ya + (yb - ya) * smooth(s0, s1, s); }); points.forEach((p, i) => { if (p[3]?.jump && i + 1 < h.length) { h[i] = h[i + 1] = (h[i] + h[i + 1]) / 2; if (i) h[i - 1] = h[i]; } }); // and so does the foot of its ramp
  return points.map((p, i) => [p[0], p[1], p[2] + h[i], p[3]]);
}

// On a dirt track: is the road made of earth here? The main road is, and so are the side roads that no scene draws in its own way (table.js, ultra-road.js)
export function earthen(T, i) { if (i < T.n) return true; const { look } = T.map.routes[T.path[i]]; return look === 'beam' || (T.dry && (!look || look === 'ribbon')); }

export function addRoutes(T, specs, { stretch, straight, sampleOf, dropBits }) {
  const n = T.n;
  T.total = n; T.branches = []; T.path = new Int16Array(n).fill(-1); T.inset = T.wide.map((w) => -w);
  T.jumpOf = new Array(n).fill(null);
  for (const J of T.jumps) for (let k = 0; k <= J.len; k++) T.jumpOf[(J.lip + k) % n] = J;

  specs.forEach((R, id) => {
    const a = sampleOf(T, R.from), b = sampleOf(T, R.to), M = (i, o = 0) => { i = (i + n) % n; return [T.x[i] + T.nx[i] * o, T.z[i] + T.nz[i] * o, T.y[i]]; }; // lead: how far to one side of the main road it starts
    const ctrl = [M(a - 14, R.lead), M(a, R.lead), ...raised(T, R.points, a, b), M(b), M(b + 14)], opts = []; let cur = { surf: 'dirt', edge: 'fence', land: 'grass', bridge: false, ...R };
    for (const p of ctrl) { cur = { ...cur, jump: false, gap: 0, ...(p[3] || {}) }; opts.push(cur); }
    const dense = [];
    const hop = (s) => opts[s]?.jump && straight(ctrl[s], ctrl[s + 1]);
    for (let s = 1; s < ctrl.length - 2; s++) for (let k = 0, way = stretch(ctrl[s - 1], ctrl[s], ctrl[s + 1], ctrl[s + 2], hop(s) || hop(s - 1), hop(s) || hop(s + 1)); k < 40; k++) { const [x, z] = way(k / 40), f = k / 40; const L = Math.hypot(ctrl[s + 1][0] - ctrl[s][0], ctrl[s + 1][1] - ctrl[s][1]), d = Math.hypot(x - ctrl[s][0], z - ctrl[s][1]), g = Math.min(L, opts[s].gap || 24), a0 = (L - g) / 2, y0 = ctrl[s][2], y1 = ctrl[s + 1][2]; if (hop(s)) dense.push({ x, z, y: d < a0 ? y0 : d > a0 + g ? y1 : y0 + ((y1 - y0) * (d - a0)) / g, o: d < a0 || d > a0 + g ? { ...opts[s], jump: false } : opts[s] }); else dense.push({ x, z, y: y0 + (y1 - y0) * f, o: opts[s] }); }
    dense.push({ x: T.x[b], z: T.z[b], y: T.y[b], o: opts.at(-2) });
    const cum = [0]; for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z));
    const len = Math.round(cum.at(-1)) + 1, st = cum.at(-1) / (len - 1), S = Object.fromEntries(KEYS.map((k) => [k, new Array(len).fill(0)])), start = T.total;
    for (let i = 0, j = 0; i < len; i++) {
      const s = Math.min(cum.at(-1), i * st); while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const p = dense[j], q = dense[j + 1], f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
      S.x[i] = p.x + (q.x - p.x) * f; S.z[i] = p.z + (q.z - p.z) * f; S.y[i] = p.y + (q.y - p.y) * f;
      Object.assign(p.o, {}); S.surf[i] = p.o.surf; S.edge[i] = p.o.edge; S.land[i] = p.o.land; S.gap[i] = p.o.jump ? 1 : 0; S.bridge[i] = p.o.bridge ? 1 : 0; S.drop[i] = dropBits(p.o); S.limit[i] = R.width || 4.6;
    }
    const mouth = R.mouth ?? (T.map.dirt && !NARROW.has(R.look) ? 2.2 : 0), extra = S.limit.map((_, i) => mouth * (1 - smooth(34, 78, Math.min(i, len - 1 - i) * st))); extra.forEach((e, i) => { S.limit[i] += e; }); // wider where you slip in and where you come back out
    const raw = S.y.slice(), cl = (i) => Math.max(0, Math.min(len - 1, i));
    for (let i = 0; i < len; i++) { let sum = 0, w = 0; for (let k = -9; k <= 9; k++) { const j = i + k; if (j < 0 || j >= len || S.gap[j] !== S.gap[i]) continue; const g = Math.exp(-4 * (k / 9) ** 2); sum += raw[j] * g; w += g; } S.y[i] = sum / w; }
    // Ramps up to and down from each gap
    const jumps = [];
    for (let i = 1; i < len; i++) if (S.gap[i] && !S.gap[i - 1]) { let e = i; while (e < len && S.gap[e]) e++; jumps.push({ lip: start + i - 1, land: start + e, len: e - i + 1 }); const up = kicker(S.y[i - 1], S.y[cl(e + 6)] + 0.11, (e - i + 1) * st + 3, 10 * st, (S.y[i - 1] - S.y[cl(i - 4)]) / (3 * st), 34); for (let k = 0; k < 10; k++) { const f = (1 - k / 10) ** 2; S.y[cl(i - 1 - k)] += up * f; S.y[cl(e + k)] += 0.7 * f; } }
    // Where the two roads overlap they share one surface. Beside a jump there is no surface to share, and a road that only runs close by leaves the ramp alone.
    const shared = new Uint8Array(len), drawn = S.y.slice();
    for (let i = 0; i < len; i++) {
      const head = i < len / 2, from = head ? a : b; let bd = 1e9, bi = from;
      for (let k = -6; k < 66; k++) { const m = (from + (head ? k : -k) + n) % n, d = Math.hypot(T.x[m] - S.x[i], T.z[m] - S.z[i]); if (d < bd) { bd = d; bi = m; } }
      const t = smooth(T.limit[bi] + S.limit[i] + 1, T.limit[bi] + S.limit[i] + 13, bd); S.u[i] = T.u[bi]; if (T.gap[bi]) continue; shared[i] = t === 0 ? 1 : 0;
      const y = T.y[bi] - T.ramp[bi] * smooth(0, 0.5, t); S.y[i] = y + (S.y[i] - y) * t;
    }
    // No sudden steps on the way between the two
    const even = (i, j) => { if (!shared[i] && !S.gap[i] && !S.gap[j]) S.y[i] = drawn[i] + Math.max(S.y[j] - drawn[j] - 0.3 * st, Math.min(S.y[j] - drawn[j] + 0.3 * st, S.y[i] - drawn[i])); }; for (let i = 1; i < len; i++) even(i, i - 1); for (let i = len - 2; i >= 0; i--) even(i, i + 1);
    // ...and no sharp crests, which would throw a car off a narrow road. Its own ramps stay as they are
    const own = (i) => { for (let k = -10; k <= 10; k++) if (S.gap[cl(i + k)]) return true; return false; }, still = Uint8Array.from(shared, (q, i) => (q || own(i) ? 1 : 0)); for (let p = 0; p < 3; p++) { const was = S.y.slice(); for (let i = 0; i < len; i++) if (!still[i]) { let sum = 0, w = 0; for (let k = -5; k <= 5; k++) { const g = 6 - Math.abs(k); sum += was[cl(i + k)] * g; w += g; } S.y[i] = sum / w; } }
    for (let i = 0; i < len; i++) {
      const p = cl(i - 1), q = cl(i + 1), dx = S.x[q] - S.x[p], dz = S.z[q] - S.z[p], l = Math.hypot(dx, dz);
      S.tx[i] = dx / l; S.tz[i] = dz / l; S.nx[i] = -S.tz[i]; S.nz[i] = S.tx[i];
      S.slope[i] = S.gap[q] && !S.gap[i] ? (S.y[i] - S.y[p]) / st : S.gap[p] && !S.gap[i] ? (S.y[q] - S.y[i]) / st : (S.y[q] - S.y[p]) / l;
    }
    for (let i = 0; i < len; i++) {
      const p = cl(i - 5), q = cl(i + 5), dh = Math.atan2(S.tz[q], S.tx[q]) - Math.atan2(S.tz[p], S.tx[p]);
      S.k[i] = Math.atan2(Math.sin(dh), Math.cos(dh)) / (q - p); S.speed[i] = Math.min(56, Math.sqrt(56 / Math.max(1e-3, Math.abs(S.k[i]))));
    }
    S.speed[len - 1] = Math.min(S.speed[len - 1], T.speed[b]);
    for (let i = len - 2; i >= 0; i--) S.speed[i] = Math.min(S.speed[i], Math.sqrt(S.speed[i + 1] ** 2 + 48));

    for (const k of KEYS) T[k] = ArrayBuffer.isView(T[k]) ? T[k].constructor.from([...T[k], ...S[k]]) : [...T[k], ...S[k]];
    T.path = Int16Array.from([...T.path, ...new Array(len).fill(id)]); T.inset = Float32Array.from([...T.inset, ...S.limit.map((w) => 9.4 - w)]); T.wide = Float32Array.from([...T.wide, ...extra]); T.lean = Float32Array.from([...T.lean, ...new Array(len).fill(0)]); T.bow = Float32Array.from([...T.bow, ...new Array(len).fill(0)]); T.lump = Uint8Array.from([...T.lump, ...new Array(len).fill(0)]); T.rolls = Uint8Array.from([...T.rolls, ...new Array(len).fill(0)]); T.skim = Float32Array.from([...T.skim, ...new Array(len).fill(0)]); T.pop = Float32Array.from([...T.pop, ...new Array(len).fill(0)]); T.lift = Float32Array.from([...T.lift, ...new Array(len).fill(0)]); T.hump = Float32Array.from([...T.hump, ...new Array(len).fill(0)]); T.fill = Uint8Array.from([...T.fill, ...new Array(len).fill(0)]); T.cap = Float32Array.from([...T.cap, ...new Array(len).fill(56)]);
    T.jumpOf.push(...new Array(len).fill(null)); for (const J of jumps) { const x = T.x[J.land] - T.x[J.lip], z = T.z[J.land] - T.z[J.lip], l = Math.hypot(x, z) || 1; let far = l; for (let q = J.land; q < start + len; q++) { if (Math.abs((T.x[q] - T.x[J.lip]) * z - (T.z[q] - T.z[J.lip]) * x) / l > T.limit[q] * 0.6) break; far = ((T.x[q] - T.x[J.lip]) * x + (T.z[q] - T.z[J.lip]) * z) / l; } let v = 30; while (v < 56 && reach(v, T.slope[J.lip], T.y[J.lip] - T.y[Math.min(J.land + 6, start + len - 1)]) < far) v += 0.5; for (let i = J.lip; i >= start; i--) T.speed[i] = Math.min(T.speed[i], (T.cap[i] = Math.min(T.cap[i], Math.sqrt((v * 0.94) ** 2 + 48 * (J.lip - i))))); T.jumps.push(J); for (let i = J.lip; i <= J.land; i++) T.jumpOf[i] = J; }
    T.branches.push({ id, side: sideOf(T, a, start, len), retry: !!R.retry, name: R.name, start, len, from: a, to: b, span: (b - a + n) % n, ai: R.ai ?? 0.25 }); T.total += len;
  });

  return joinUp(T);
}

// Which side of the main road a side road leaves on: -1 left, 1 right.
export function sideOf(T, from, start, len) { const k = start + Math.min(30, len - 1), m = (from + 30) % T.n; return Math.sign((T.x[k] - T.x[m]) * T.nx[m] + (T.z[k] - T.z[m]) * T.nz[m]) || 1; }

// Finding your way about once all the roads are laid, and the openings between them.
export function joinUp(T) {
  const { n } = T;
  // Moves k samples along the road, crossing junctions. `route` says which side
  // road to take, if any; without it the main loop is followed.
  T.next = (i, k, route = -1) => {
    if (i < n) {
      const B = route >= 0 ? T.branches[route] : null;
      if (B && k > 0) { const d = (B.from - i + n) % n; if (k > d && d < 400) { const j = k - d; return j < B.len ? B.start + j : (B.to + j - B.len) % n; } }
      return (((i + k) % n) + n) % n;
    }
    const B = T.branches[T.path[i]], j = i - B.start + k;
    return j < 0 ? (B.from + j + n) % n : j >= B.len ? (B.to + j - B.len) % n : B.start + j;
  };
  // Position round the lap, 0 to n, wherever you are.
  T.prog = (i) => { if (i < n) return i; const B = T.branches[T.path[i]]; return B.from + ((i - B.start) / B.len) * B.span; };
  T.ahead = (from, to) => { const d = (T.prog(to) - T.prog(from) + n) % n; return T.path[from] === T.path[to] || d < 60 ? d : 1e9; };

  // Openings in the walls and fences where the roads join. Bit 1 is left, bit 2 right.
  T.cut = new Uint8Array(T.total);
  const inside = (x, z, y, lo, hi, room) => { for (let j = lo; j < hi; j++) { const q = lo < n ? ((j % n) + n) % n : j, dx = x - T.x[q], dz = z - T.z[q]; if (Math.abs(dx * T.tx[q] + dz * T.tz[q]) < 0.8 && Math.abs(dx * T.nx[q] + dz * T.nz[q]) < T.limit[q] + room && Math.abs(y - T.y[q]) < 3) return true; } return false; };
  T.gores = [];
  for (const B of T.branches) {
    for (const [c, dir] of [[B.from, 1], [B.to, -1]]) for (const [bit, side] of [[1, -1], [2, 1]]) {
      let last = -1;
      for (let k = -4; k < ZONE; k++) { const i = (c + dir * k + n) % n, o = (T.limit[i] + 0.9) * side; if (inside(T.x[i] + T.nx[i] * o, T.z[i] + T.nz[i] * o, T.y[i], B.start, B.start + B.len, 0.6)) { T.cut[i] |= bit; last = i; } }
      if (last >= 0) { const i = (last + dir * 2 + n) % n, o = (T.limit[i] + 1.4) * side; T.gores.push({ id: B.id, x: T.x[i] + T.nx[i] * o, y: T.y[i], z: T.z[i] + T.nz[i] * o, i, fork: dir > 0, h: Math.atan2(T.tz[c], T.tx[c]) }); }
    }
    for (let i = B.start; i < B.start + B.len; i++) for (const [bit, side] of [[1, -1], [2, 1]]) {
      const o = (T.limit[i] + 0.9) * side, x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o, k = i - B.start;
      if ((k < ZONE && inside(x, z, T.y[i], B.from - 6, B.from + ZONE, 1.5)) || (B.len - k < ZONE && inside(x, z, T.y[i], B.to - ZONE, B.to + 6, 1.5))) T.cut[i] |= bit;
    }
  }
  return T;
}

const latOf = (T, i, x, z) => (x - T.x[i]) * T.nx[i] + (z - T.z[i]) * T.nz[i];
// Which sample a car is on, swapping between roads at the junctions. Computer
// drivers only swap on to the route they have chosen.
export function follow(T, c, locate) {
  let i = locate(T, c.x, c.z, c.i);
  const n = T.n;
  for (const B of T.branches) {
    let j = -1, keen = false; // keen: a computer driver at the fork it has chosen
    if (i < n) {
      if (c.route !== null && c.route !== B.id) continue;
      const d = (i - B.from + n) % n, e = (B.to - i + n) % n;
      keen = d < 24 && c.route === B.id && !c.fell; if (d < ZONE) j = locate(T, c.x, c.z, B.start + Math.min(d, B.len - 1), 30); else if (e < ZONE) j = locate(T, c.x, c.z, B.start + Math.max(0, B.len - 1 - e), 30); else continue;
    } else if (T.path[i] === B.id) {
      const k = i - B.start, along = (c.x - T.x[i]) * T.tx[i] + (c.z - T.z[i]) * T.tz[i];
      if (k === B.len - 1 && along > 0.4) { i = locate(T, c.x, c.z, B.to); break; }
      if (k === 0 && along < -0.4) { i = locate(T, c.x, c.z, B.from); break; }
      if (k < ZONE) j = locate(T, c.x, c.z, (B.from + k) % n, 30); else if (B.len - k < ZONE) j = locate(T, c.x, c.z, (B.to - (B.len - k) + n) % n, 30); else continue;
      if (c.route === B.id && k < ZONE && Math.abs(latOf(T, i, c.x, c.z)) < T.limit[i] + (k < 34 ? 5 : 0)) continue;
    } else continue;
    const li = Math.abs(latOf(T, i, c.x, c.z)), lj = Math.abs(latOf(T, j, c.x, c.z)), al = Math.abs((c.x - T.x[j]) * T.tx[j] + (c.z - T.z[j]) * T.tz[j]);
    if (lj <= T.limit[j] && al < 2 && !T.gap[j] && Math.abs(c.y - T.y[j]) < 3.5 && (keen || li > T.limit[i] || lj < li - 0.8)) { i = j; break; }
  }
  return i;
}
