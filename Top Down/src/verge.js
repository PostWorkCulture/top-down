// The ground beside the road. Where the road lies on the ground nothing stands along it: ride off the side and you are only
// slower, until you ride back on. Bridges, tunnels, high roads, places with a crowd and the start keep their barriers.
// In a map file, on a point: rigid: true (or 'left', 'right') keeps the barriers from there on, until a point says rigid: false.
//   verge: how far off the road you can ride, 14 if it does not say. 0 closes the whole track in. rough: the ground there, for the dust and the sound
// What it leaves on the track:
//   T.free    for every sample, which sides have no barrier: bit 1 is left, bit 2 right. With both, T.edge says 'verge'
//   T.verge   two for every sample, left and right: how far past T.limit you can ride. It narrows to nothing before a barrier begins, so nobody meets the end of one
//   T.beside  how high the ground is there. terrain.js shapes the country to match
// Pure logic, no drawing.
import { CLOTH } from './track.js';
import { fieldAt } from './wild.js';

export const VERGE = { wide: 14, table: 3, least: 4, run: 30, narrow: 0.3, before: 12, slow: 0.72, grip: 0.86, high: 6.5, bank: 1.9 };
// wide, table: how far out you can ride, outdoors and on a table. least: no room for this much and there is a barrier instead. run: nor for a shorter stretch than this.
// narrow: how fast it closes in. before: samples of nothing before a barrier. slow, grip: against the road's. high: a road raised more than this keeps its barriers
// small: how much of T.hump is a roll or a low table top, which does not make it a high road
// bank: how gently the ground falls away beside a raised road: this far out for every step down
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const sidesOf = (v) => ({ left: 1, right: 2 })[v] ?? (v ? 3 : 0);
const along = (P, x, z) => { let best = 1e9; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return best; };
const outside = (q, x, z) => { const dx = x - q.x, dz = z - q.z; if (q.w === undefined) return Math.hypot(dx, dz) - (q.r || 0); const c = Math.cos(q.turn || 0), s = Math.sin(q.turn || 0); return Math.hypot(Math.max(Math.abs(dx * c - dz * s) - q.w / 2, 0), Math.max(Math.abs(dx * s + dz * c) - q.d / 2, 0)); };

// How much lower the ground is there than the middle of the road, as a share of T.hump: the humps of the road itself (a row of jumps, a ramp, a stretch raised above the country) are only as wide as the road
export const level = (T, i, lat) => { const w = T.limit[i]; return smooth(w - 0.5, w + T.foot[i], Math.abs(lat)); };
// How high the ground beside the road is
export function beside(i, lat) {
  const a = Math.abs(lat), w = this.limit[i]; let y = this.y[i] + (this.lean?.[i] || 0) * clamp(lat, -12.6, 12.6) - this.hump[i] * level(this, i, lat);
  if (this.dry) y += (CLOTH - y) * smooth(w + 0.7, w + 2.6, a); return y; // down on to the table
}

export function verges(T, { sampleOf, spot }) {
  const { n, total, map } = T, most = map.verge ?? (T.dry ? VERGE.table : VERGE.wide), least = Math.min(VERGE.least, most);
  T.free = new Uint8Array(total); T.verge = new Float32Array(total * 2); T.beside = beside;
  T.foot = new Float32Array(total).fill(5); if (!T.dry) for (let i = 0; i < n; i++) { T.hump[i] += Math.max(0, T.lift[i]); T.foot[i] = Math.max(5, (T.hump[i] - T.small[i]) * VERGE.bank); } // foot: where the bank beside a raised road, or a jump, is down on the level
  if (!(most > 0)) return T;
  const shut = Uint8Array.from({ length: n }, (_, i) => T.rigid?.[i] || 0), close = (at, reach, bits = 3) => { for (let k = -reach; k <= reach; k++) shut[(at + k + 2 * n) % n] |= bits; };
  close(0, 34); // the start
  for (const C of map.crowds || []) { // people stand behind a barrier
    if (C.route !== undefined) continue; const c = spot(T, C); let bend = 0; for (let k = -14; k <= 14; k++) bend += T.k[(c + k + n) % n];
    const side = C.side ?? 'out'; close(c, (C.spread ?? 13) + 8, side === 'both' ? 3 : (side === 'out' ? -Math.sign(bend) || 1 : side) < 0 ? 1 : 2);
  }
  for (const Q of [map.train, map.boulder, map.tree]) if (Q && Q.route === undefined) close(spot(T, Q), 26);
  for (const S of map.toys || []) if (S.route === undefined && Math.abs(S.lat ?? 0) > 8) close(spot(T, S), 10);
  const { sides = [], rivers = [], craters = [] } = map.country || {};
  for (const [u0, u1, l, r] of sides) { const a = sampleOf(T, u0), len = (sampleOf(T, u1) - a + n) % n; for (let k = 0; k <= len; k++) shut[(a + k) % n] |= (Math.abs(l) > 4 ? 1 : 0) | (Math.abs(r) > 4 ? 2 : 0); } // a cliff

  const things = [...(T.solids || []), ...(map.things || [])], fields = T.fields || [], room = new Float32Array(n * 2), BLOCK = 8, FAR = 60, pace = T.dry ? 1 : 2;
  const bent = Uint8Array.from({ length: n }, (_, i) => (Math.abs(T.k[i]) > 0.015 ? 1 : 0)), dx = (q, x, z) => Math.hypot((q.x ?? 0) - x, (q.z ?? 0) - z);
  for (let from = 0; from < n; from += BLOCK) {
    // What there is to look out for along these few steps, worked out once for all of them
    const mid = Math.min(n - 1, from + (BLOCK >> 1)), mx = T.x[mid], mz = T.z[mid], near = []; let bend = false; for (let k = -52; k <= 52 && !bend; k++) bend = bent[(mid + k + n) % n] === 1;
    for (let j = 0; j < total; j++) { const ex = T.x[j] - mx, ez = T.z[j] - mz; if (ex > FAR || ex < -FAR || ez > FAR || ez < -FAR) continue; const off = j < n ? Math.min((j - mid + n) % n, (mid - j + n) % n) : 999; if (off < 38 && !bend && !T.gap[j] && !T.bridge[j]) continue; near.push(j); }
    const T1 = things.filter((q) => outside(q, mx, mz) < 45), F1 = fields.filter((F) => fieldAt(F, mx, mz)[0] < F.r + 50), R1 = rivers.filter((R) => along(R.path, mx, mz) < R.w + (R.bank || 0) + 45), C1 = craters.filter((C) => !C.dip && dx(C, mx, mz) < C.r * 1.1 + 45);
    // Can you ride there? i: the road it is beside, a: how far from the middle of it
    const clear = (x, z, i, a) => {
      for (const j of near) {
        const ex = T.x[j] - x, ez = T.z[j] - z, d = Math.sqrt(ex * ex + ez * ez); if (d > 24.5) continue;
        if (d < (T.gap[j] ? 17 : T.bridge[j] ? 19 : 0)) return false; // the country is cut away under a jump and a bridge
        const off = j < n ? Math.min((j - i + n) % n, (i - j + n) % n) : 999; if (off < 44) { if (d < a * 0.86) return false; } else if (d < T.limit[j] + (j < n ? 5 : 3.4)) return false; // past the middle of a tight bend, or another road
      }
      if (T1.some((q) => outside(q, x, z) < 3) || F1.some((F) => fieldAt(F, x, z)[0] < F.r + 6) || T.dishAt(x, z)) return false;
      if (R1.some((R) => along(R.path, x, z) < R.w + (R.bank || 0) + 3) || C1.some((C) => dx(C, x, z) < C.r * 1.1)) return false;
      return !T.dry || T.under(x, z, 0.5)?.y === CLOTH;
    };
    for (let i = from; i < Math.min(n, from + BLOCK); i++) for (const s of [0, 1]) {
      const bit = s + 1, dir = s ? 1 : -1, base = T.y[i] - T.hump[i];
      if (T.wild[i] || T.gap[i] || T.bridge[i] || T.closed[i] || (T.drop[i] | T.cut[i] | shut[i]) & bit || T.edge[i] === 'open' || T.surf[i] === 'water' || (T.dry ? base - CLOTH > 1.5 || base < CLOTH - 0.1 : T.hump[i] - T.small[i] > VERGE.high)) continue;
      let v = 0; while (v < most) { const a = T.limit[i] + v + pace; if (!clear(T.x[i] + T.nx[i] * a * dir, T.z[i] + T.nz[i] * a * dir, i, a)) break; v += pace; } room[i * 2 + s] = T.dry || v > T.foot[i] ? Math.min(v, most) : 0; // room to get down the bank, or a barrier
    }
  }
  for (const s of [0, 1]) {
    const on = Uint8Array.from({ length: n }, (_, i) => (room[i * 2 + s] >= least ? 1 : 0)); let from = 0; while (from < n && on[from]) from++; if (from === n) from = 0;
    for (let k = 0; k < n; ) { if (!on[(from + k) % n]) { k++; continue; } let len = 0; while (len < n && on[(from + k + len) % n]) len++; if (len < VERGE.run) for (let q = 0; q < len; q++) on[(from + k + q) % n] = 0; k += len; }
    // Narrows towards every end, and past anything in the way
    const w = Float32Array.from(on, (q, i) => (q ? room[i * 2 + s] : 0)), pad = w.slice(); for (let i = 0; i < n; i++) if (T.wild[i]) pad[i] = 99; // open ground runs straight on into it
    for (let i = 0; i < n; i++) if (!on[i] && !T.wild[i]) for (let k = -VERGE.before; k <= VERGE.before; k++) pad[(i + k + n) % n] = 0;
    for (const dir of [1, -1]) for (let k = 0; k < 2 * n; k++) { const i = (((dir * k) % n) + n) % n, was = (i - dir + n) % n; pad[i] = Math.min(pad[i], pad[was] + VERGE.narrow * T.step); }
    for (let i = 0; i < n; i++) if (on[i]) { T.free[i] |= s + 1; T.verge[i * 2 + s] = pad[i]; }
  }
  for (let i = 0; i < n; i++) if (T.free[i] === 3) T.edge[i] = 'verge';
  return T;
}
