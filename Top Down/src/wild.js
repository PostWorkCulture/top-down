// Open ground: stretches with no road, where you find your own way. No rendering here.
// In a map file:
//   ground: [
//     { dish: true, x, z, r, flat, floor, rim }   a plate or bowl: level out to `flat`, then rising to `rim` at r
//     { box: [west, north, east, south], y }      a flat top with edges you can fall off, such as a bench.
//                                                 spring: true bounces you when you land on it. holes: [[x, z, r], ...]. round: [x, z, r] makes it a disc
//     { pool: true, x, z, r, y }                  something you fall into and get put back
//     { field: true, path: [[x, z, y], ...], r, surf, land, wave, bumps: [[x, z, r, up], ...] }
//                                                 country with no road: everything within r of the path. Bumps can go down too
//   ]
//   solids: [{ kind, x, z, r, h }, or { kind, x, z, w, d, turn, h }]   things that stop a car.
//                                                 wall: true sends cars on along the course, not round its nearest end.
//                                                 kick: speed a bumper throws you away with
//                                                 round: true stands to one side of the middle, and one computer driver in three goes the other side of it
// The road ends wherever it runs into a dish or a field, and between points marked { wild: true }.
import { CLOTH } from './track.js';
import { moundsOf, moundAt, FLAT, FALL } from './bmx.js';

// A sofa or a sleeping dog stops you but does not blow you up
const SOFT = new Set(['pillow', 'back', 'arm', 'bolster', 'skirt', 'slipper', 'dog', 'lettuce', 'hat', 'bag']);
export const dishY = (D, d) => { const t = Math.max(0, Math.min(1, (d - D.flat) / (D.r - D.flat))); return D.floor + (D.rim - D.floor) * t * t * (3 - 2 * t); }; // rounded at both ends, so cars stay planted
// Distance from the middle of a field, and the height of its ground there.
const swell = (q) => q * q * (3 - 2 * q);
export function fieldAt(F, x, z) {
  const P = F.path; let best = 1e9, y = 0;
  for (let k = 1; k < P.length; k++) {
    const a = P[k - 1], b = P[k], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * swell(t); }
  }
  y += (F.wave || 0) * 0.5 * (Math.sin(x * 0.09 + z * 0.05) + Math.sin(z * 0.13 - x * 0.045 + 1.7));
  for (const [bx, bz, r, up] of F.bumps || []) { const d = Math.hypot(x - bx, z - bz) / r; if (d < 1) y += up * swell(1 - d); }
  return [best, y];
}
const inBox = (b, x, z) => x > b[0] && z > b[1] && x < b[2] && z < b[3], onTop = (S, x, z) => inBox(S.box, x, z) && !(S.round && Math.hypot(x - S.round[0], z - S.round[1]) > S.round[2]) && !S.holes?.some((H) => Math.hypot(x - H[0], z - H[1]) < H[2]);

export function openGround(T, map) {
  const G = map.ground || [], fields = (T.fields = G.filter((q) => q.field)), dishes = G.filter((q) => q.dish), tops = G.filter((q) => q.box), pools = G.filter((q) => q.pool), mounds = (T.mounds = moundsOf(map.mounds)), { table } = map; T.moundAt = (x, z) => (mounds.length ? moundAt(mounds, x, z) : 0);
  T.sea = { y: -999 }; // water that rises and falls (see Flood in hazards.js). Cars float up with it on ground marked `tide`
  T.deep = map.fall ?? -1.5; // how far down a falling car goes before it is put back
  T.dishAt = (x, z) => dishes.find((D) => Math.hypot(x - D.x, z - D.z) < D.r) || null;
  T.fieldAt = (x, z) => fields.find((F) => fieldAt(F, x, z)[0] < F.r) || null;
  // Height of the open ground at a point, -Infinity where there is none.
  T.lay = (x, z) => { const D = T.dishAt(x, z); if (D) return dishY(D, Math.hypot(x - D.x, z - D.z)) + T.moundAt(x, z); let y = table && inBox(table, x, z) ? CLOTH : -Infinity; for (const F of fields) { const [d, h] = fieldAt(F, x, z); if (d < F.r + 14) y = Math.max(y, h); } for (const S of tops) if (onTop(S, x, z)) y = Math.max(y, S.tide ? Math.max(S.y, T.sea.y - 0.9) : S.y); return mounds.length ? y + moundAt(mounds, x, z) : y; };
  // What a falling car meets next: { y, pool } or null.
  T.under = (x, z, y) => {
    for (const P of pools) if (y < P.y + 0.5 && y > P.y - 6 && Math.hypot(x - P.x, z - P.z) < P.r) return P;
    if (table && y > CLOTH - 1.5 && inBox(table, x, z) && !map.holes?.some((H) => Math.hypot(x - H[0], z - H[1]) < H[2])) return { y: CLOTH };
    let best = null; for (const S of tops) if (y > S.y - 1.5 && onTop(S, x, z) && !(best && best.y > S.y)) best = S; if (best) return best.tide && T.sea.y > best.y ? { ...best, y: Math.max(best.y, T.sea.y - 0.9), wet: true } : best;
    return null;
  };
  T.afloat = (x, z) => (T.sea.y > -900 && tops.some((S) => S.tide && inBox(S.box, x, z)) ? T.sea.y - 0.9 : -Infinity); // where a floating car's wheels are, for road that runs under water
  T.springy = (x, z) => tops.some((S) => S.spring && inBox(S.box, x, z));
  T.solids = (map.solids || []).map((S) => ({ h: 8, soft: SOFT.has(S.kind), ...S, c: Math.cos(S.turn || 0), s: Math.sin(S.turn || 0), y: S.y ?? (S.y = Math.max(-999, T.lay(S.x, S.z))) }));
}

// How far a point (with some room round it) pushes into a solid: [out x, out z, depth] or null.
// A solid is a circle (r) or a box (w, d, turn). In a map it may also say `square: true`, for one that is drawn square although it has an r, and
// `pad`, how much further out than that shape it is drawn where a car meets it (see sink in shape.js), so that no car is drawn part-way inside it.
export function press(S, x, z, pad) {
  const dx = x - S.x, dz = z - S.z;
  if (S.r && !S.square) { const d = Math.hypot(dx, dz) || 1e-3; return d < S.r + pad ? [dx / d, dz / d, S.r + pad - d] : null; }
  const a = dx * S.c - dz * S.s, b = dx * S.s + dz * S.c, W = S.w / 2, D = S.d / 2, qa = Math.max(-W, Math.min(W, a)), qb = Math.max(-D, Math.min(D, b)); let na = a - qa, nb = b - qb, d = Math.hypot(na, nb), deep;
  if (d >= pad) return null;
  if (d > 1e-3) { na /= d; nb /= d; deep = pad - d; } else { const ea = W - Math.abs(a), eb = D - Math.abs(b); na = ea < eb ? Math.sign(a) || 1 : 0; nb = ea < eb ? 0 : Math.sign(b) || 1; deep = Math.min(ea, eb) + pad; }
  return [na * S.c + nb * S.s, -na * S.s + nb * S.c, deep];
}

// Room each side, solids close to each sample, and where a car can safely be put back.
export function wildLimits(T) {
  const { n } = T; T.hold = new Array(n).fill(null); T.clear = new Uint8Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    const near = T.solids.filter((S) => press(S, T.x[i], T.z[i], Math.max(50, T.wild[i] + 16))); if (near.length) T.hold[i] = near;
    if (!T.wild[i]) continue;
    const D = T.dishAt(T.x[i], T.z[i]), F = T.fieldAt(T.x[i], T.z[i]); let L = T.wild[i] > 1 ? T.wild[i] : 60;
    if (D) { const side = (s) => { let k = 0; while (k < 60 && Math.hypot(T.x[i] + T.nx[i] * s * k - D.x, T.z[i] + T.nz[i] * s * k - D.z) < D.r - 3) k += 0.5; return k; }; L = Math.max(9.4, Math.min(side(1), side(-1))); }
    if (F) { const side = (s) => { let k = 0; while (k < 60 && fieldAt(F, T.x[i] + T.nx[i] * s * k, T.z[i] + T.nz[i] * s * k)[0] < F.r - 5) k += 0.5; return k; }; L = Math.max(9.4, Math.min(side(1), side(-1))); }
    T.limit[i] = L; T.edge[i] = D ? 'rim' : 'open'; // the rim of a dish turns you back, other open ground just runs out
    if (near.some((S) => press(S, T.x[i], T.z[i], 4)) || T.lay(T.x[i], T.z[i]) === -Infinity) T.clear[i] = 0;
  }
}

// A jump that comes down on open ground: the last part of the gap is already over that ground, so a car that lands short,
// or gets knocked back off the far end, can just drive on. T.apron holds the sample where the open ground begins.
export function aprons(T) {
  T.apron = new Int32Array(T.n).fill(-1);
  for (const J of T.jumps) { if (J.lip >= T.n || !T.wild[J.land]) continue; const e = J.land, y = T.lay(T.x[e], T.z[e]); for (let k = 0; k < J.len - 8; k++) { const i = (e - k + T.n) % T.n; if (T.wild[i]) continue; if (!T.gap[i] || Math.abs(T.lay(T.x[i], T.z[i]) - y) > 1) break; T.apron[i] = e; const near = T.solids.filter((S) => press(S, T.x[i], T.z[i], T.wild[e] + 16)); if (near.length) T.hold[i] = near; } }
}

// Works out three good lines through each open stretch for the computer drivers.
export function planWays(T) {
  T.gateIn = new Uint8Array(T.n); for (let i = 0; i < T.n; i++) if (T.wild[i] && !T.wild[(i + 1) % T.n]) for (let k = -14; k < 60; k++) T.gateIn[(i - k + T.n) % T.n] = k + 15; // how close the end of the open ground is
  const { n, mounds } = T, S = 3, W = 1.5, B = 24; T.ways = []; T.wayOf = new Int16Array(n).fill(-1);
  for (let from = 0; from < n; from++) {
    if (!T.wild[from] || T.wild[(from - 1 + n) % n]) continue;
    let len = 0; while (T.wild[(from + len) % n]) len++;
    // What there is to go round: where along the way it is, how far to one side, and how much room it needs
    const about = T.solids.filter((S) => S.round).flatMap((S) => { let k0 = -1, d = 1e9; for (let k = 0; k < len; k++) { const q = Math.hypot(T.x[(from + k) % n] - S.x, T.z[(from + k) % n] - S.z); if (q < d) { d = q; k0 = k; } } if (d > 60) return []; const i = (from + k0) % n; return [{ k0, lat: (S.x - T.x[i]) * T.nx[i] + (S.z - T.z[i]) * T.nz[i], room: (S.r || 6) + 9 }]; }), wrong = (r, l) => about.some((A) => Math.abs(Math.min(len - 1, r * S) - A.k0) * T.step < A.room && (l - A.lat) * Math.sign(A.lat) < 0);
    const rows = Math.max(2, Math.floor((len - 1) / S) + 1), at = (r) => (from + Math.min(len - 1, r * S)) % n, base = [], lat = [], id = T.ways.length;
    for (let r = 0; r < rows; r++) for (let b = -B; b <= B; b++) {
      const i = at(r), l = b * W, x = T.x[i] + T.nx[i] * l, z = T.z[i] + T.nz[i] * l; let c = l * l * 0.0015;
      if (Math.abs(l) > T.limit[i] - 2 || [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, q]) => T.lay(x + a, z + q) === -Infinity)) c = 1e6;
      else for (const O of T.hold[i] || []) { const p = press(O, x, z, 6.5 + (O.pad || 0)); if (p) c += p[2] > 3.4 ? 1e5 : p[2] * 0.7; }
      if (about.length) for (const Q of mounds) { const dx = x - Q.x, dz = z - Q.z, d = dx * Q.c + dz * Q.s, off = Math.abs(dz * Q.c - dx * Q.s); if (d > -12 && d < Q.M.len && off > 4 && off < FLAT + FALL + 2) c += 3; }
      base.push(c + (r === 0 ? (l / 4) ** 2 : r === rows - 1 ? (l / 3) ** 2 : 0));
    }
    for (let way = 0; way < 3; way++) {
      const N = 2 * B + 1, cost = new Float64Array(rows * N).fill(1e12), back = new Int8Array(rows * N);
      for (let r = 0; r < rows; r++) for (let b = 0; b < N; b++) {
        let c = base[r * N + b]; if (way === 2 && wrong(r, (b - B) * W)) c += 1e5; for (const q of lat) c += 1.6 * Math.exp(-((((b - B) * W - q[Math.min(len - 1, r * S)]) / 7) ** 2));
        if (!r) { cost[b] = c; continue; }
        for (let d = -2; d <= 2; d++) { const p = b + d; if (p < 0 || p >= N) continue; const v = cost[(r - 1) * N + p] + c + d * d * 0.8; if (v < cost[r * N + b]) { cost[r * N + b] = v; back[r * N + b] = d; } }
      }
      let b = 0; for (let k = 0; k < N; k++) if (cost[(rows - 1) * N + k] < cost[(rows - 1) * N + b]) b = k;
      const row = new Array(rows); for (let r = rows - 1; r >= 0; r--) { row[r] = (b - B) * W; b += back[r * N + b]; }
      if (way === 2 && about.length) for (let go = 0; go < 1200; go++) for (let r = 3; r < rows - 5; r++) { // round the far side: pulled tight like a string, so it is the shortest way and one easy curve
        const i = at(r), pt = (q) => { const j = at(q); return [T.x[j] + T.nx[j] * row[q], T.z[j] + T.nz[j] * row[q]]; }, a = pt(r - 1), c = pt(r + 1); let l = ((a[0] + c[0]) / 2 - T.x[i]) * T.nx[i] + ((a[1] + c[1]) / 2 - T.z[i]) * T.nz[i];
        for (const O of T.hold[i] || []) { const p = press(O, T.x[i] + T.nx[i] * l, T.z[i] + T.nz[i] * l, 6.5 + (O.pad || 0)); if (p) { const o = p[0] * T.nx[i] + p[1] * T.nz[i]; l += Math.sign(O.round ? Math.sign(about[0].lat) : o || 1) * p[2]; } } row[r] = Math.max(2 - T.limit[i], Math.min(T.limit[i] - 2, l)); // but never off the edge of the open ground
      }
      const raw = Array.from({ length: len }, (_, k) => { const f = Math.min(rows - 1.001, k / S), r = Math.floor(f); return row[r] + (row[r + 1] - row[r]) * (f - r); });
      lat.push(raw.map((_, k) => { let s = 0, w = 0; for (let q = -7; q <= 7; q++) { const j = Math.max(0, Math.min(len - 1, k + q)), g = Math.exp(-3 * (q / 7) ** 2); s += raw[j] * g; w += g; } return s / w; }));
    }
    for (let k = 0; k < len; k++) T.wayOf[(from + k) % n] = id;
    T.ways.push({ from, len, lat });
    // Slow enough for the tightest of the three. Where one goes round the far side of something it has speeds of its own, so it does not slow the others
    const Y = T.ways.at(-1); if (about.length) Y.own = new Float64Array(len).fill(99);
    for (const [w, q] of lat.entries()) { const p = (k) => { k = Math.max(0, Math.min(len - 1, k)); const i = (from + k) % n; return [T.x[i] + T.nx[i] * q[k], T.z[i] + T.nz[i] * q[k]]; };
      for (let k = 6; k < len - 6; k++) { const a = p(k - 6), b = p(k), c = p(k + 6); let dh = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); dh = Math.abs(Math.atan2(Math.sin(dh), Math.cos(dh))); const i = (from + k) % n, v = Math.sqrt(52 / Math.max(1e-3, dh / Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1]) / 2))); if (Y.own && w === 2) Y.own[k] = v; else T.speed[i] = Math.min(T.speed[i], v); } }
    if (Y.own) for (let k = len - 2; k >= 0; k--) Y.own[k] = Math.min(Y.own[k], Math.sqrt(Y.own[k + 1] ** 2 + 48 * T.step));
  }
  if (T.ways.length) for (let i = 2 * n - 1; i >= 0; i--) T.speed[i % n] = Math.min(T.speed[i % n], Math.sqrt(T.speed[(i + 1) % n] ** 2 + 48 * T.step));
}
