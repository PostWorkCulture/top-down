import { shelf } from './kept.js';
import * as THREE from 'three';
import { fbm, smooth, lerp, makeSlopeTexture } from './noise.js';
import { sampleOf } from './track.js';
import { fieldAt } from './wild.js';

// Builds the country around the road: high ground follows the track, water fills
// the space between, and biomes are painted from the map data.
// A map can ask for something other than an island, in `country`:
//   inland: true            land all the way out, rising to hills, instead of a coast
//   rise                    how much higher those far hills are than the road
//   under                   how low the ground goes under a bridge
//   rivers: [{ path: [[x, z], ...], w, bed, bank }]   cut into the land, w each side of the path. Water lies wherever the land is below 0
//   dry: true               no water at all, however low the ground goes
//   sides: [[from, to, left, right], ...]   along that stretch of road the land beside it is this much lower (or higher, above 0) than it would be: a cliff
//                           below the road, or a wall of rock above it. Left and right as you drive. It shows best on the side towards the camera
//   craters: [{ x, z, r, floor, rim, wall }]   a round hole in the ground, down to `floor`, with a raised edge `rim` high at r. Never on a road. wall: how much of r is slope (0.4). dip: a shallow one, this much lower than the ground round it, instead of floor
//   white: true             snow on everything but bare rock. A river marked `ice` is frozen, in the colour of sand
//   embers                  how strongly fire shows in the cracks of steep rock (none if left out)
//   bands                   how strongly the red rock is striped: 0.4 on Island circuit
// and hills can also be 'mesa' (red, steep, with a flat top and a ragged outline) or 'green' (a plain hill that trees grow on).
//   paint: { grass: [a, b, c], rock: [dark, light], red: [dark, light], dirt: [dark, light], sand: [a, b], snow: [shade, light], moss, water: [shallow, middle, deep] }   colours, red green and blue from 0 to 1
const PAINT = { grass: [[0.045, 0.08, 0.008], [0.12, 0.16, 0.015], [0.075, 0.13, 0.02]], rock: [[0.05, 0.038, 0.032], [0.25, 0.198, 0.15]], red: [[0.26, 0.04, 0.008], [0.78, 0.2, 0.04]], dirt: [[0.115, 0.056, 0.028], [0.2, 0.105, 0.054], [0.32, 0.23, 0.16]],
  sand: [[0.62, 0.43, 0.215], [0.7, 0.51, 0.28]], snow: [[0.56, 0.65, 0.8], [0.8, 0.83, 0.88]], moss: [0.12, 0.14, 0.01], water: [[0.3, 0.78, 0.62], [0.075, 0.52, 0.47], [0.025, 0.36, 0.4]] };
const rgb = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(',')})`;
const along = (P, x, z) => { let best = 1e9; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return best; };
const RIDE = 13.3; // ground you can ride on beside the road is this far off, as far as everything that grows or stands there is concerned: grass may, a tree may not
const GRIDS = ['h', 'road', 'snow', 'sand', 'dirt', 'rock', 'red'];
export class Terrain {
  constructor(T, map, cell = 2.5) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < T.total; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    const pad = 110;
    this.T = T; this.map = map; this.cell = cell; this.land = map.country || {}; this.paint = { ...PAINT, ...this.land.paint };
    this.x0 = x0 - pad; this.z0 = z0 - pad;
    this.nx = Math.ceil((x1 - x0 + pad * 2) / cell) + 1;
    this.nz = Math.ceil((z1 - z0 + pad * 2) / cell) + 1;
    const N = this.nx * this.nz, was = shelf.ground, all = was?.length === N * GRIDS.length ? was : new Float32Array(N * GRIDS.length); // all of it in one piece, so it can be kept for the next visit
    GRIDS.forEach((k, i) => { this[k] = all.subarray(i * N, (i + 1) * N); }); shelf.ground = null; if (all === was) return;
    this.road.fill(99); this.build(); shelf.made = all;
  }

  build() {
    const { T, map, nx, nz, cell } = this, soft = new Uint8Array(nx * nz); // soft: ground you can ride on beside the road
    const HC = 20, hash = new Map();
    for (let i = 0; i < T.total; i += 2) {
      const key = Math.floor(T.x[i] / HC) * 1000 + Math.floor(T.z[i] / HC);
      if (!hash.has(key)) hash.set(key, []);
      hash.get(key).push(i);
    }
    // Everywhere in one square of the ground looks at the same bits of road, so each square's list is made once. This is
    // the busiest loop of getting a track ready: plain sums on plain numbers here save a phone a second or two.
    const RX = Float64Array.from(T.x), RZ = Float64Array.from(T.z), RY = Float64Array.from(T.y), IN = Float64Array.from({ length: T.total }, (_, i) => T.inset[i]), LOW = Float64Array.from({ length: T.total }, (_, i) => T.y[i] - (T.lift[i] || 0));
    const KIND = Uint8Array.from({ length: T.total }, (_, i) => (T.wild[i] ? 1 : 0) + (T.gap[i] ? 2 : 0) + (T.bridge[i] ? 4 : 0) + (T.land[i] === 'snow' ? 8 : 0) + (T.land[i] === 'sand' ? 16 : 0)); let slim = 0; for (const v of IN) slim = Math.max(slim, -v);
    const VL = Float64Array.from({ length: T.total }, (_, i) => T.verge[i * 2]), VR = Float64Array.from({ length: T.total }, (_, i) => T.verge[i * 2 + 1]); for (let i = 0; i < T.total; i++) slim = Math.max(slim, VL[i] + T.wide[i], VR[i] + T.wide[i]);
    const L = new Float32Array(T.total), R = new Float32Array(T.total), sides = this.land.sides || [], NX = Float64Array.from(T.nx), NZ = Float64Array.from(T.nz);
    for (const [u0, u1, l, r] of sides) { const a = sampleOf(T, u0), len = (sampleOf(T, u1) - a + T.n) % T.n, ease = Math.min(34, len / 3); for (let k = 0; k <= len; k++) { const i = (a + k) % T.n, f = smooth(0, ease, Math.min(k, len - k)); L[i] += l * f; R[i] += r * f; } }
    const lists = new Map(), round = (cx, cz) => { const key = cx * 1000 + cz; let l = lists.get(key); if (!l) { const all = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const q = hash.get((cx + a) * 1000 + cz + b); if (q) all.push(...q); } lists.set(key, (l = Int32Array.from(all))); } return l; };
    const fields = T.fields.map((F) => { const xs = F.path.map((p) => p[0]), zs = F.path.map((p) => p[1]), m = F.r + 42; return { F, a: Math.min(...xs) - m, b: Math.max(...xs) + m, c: Math.min(...zs) - m, d: Math.max(...zs) + m }; });
    const FAR2 = (99 + slim) ** 2;
    const Q = map.train, ri = Q ? sampleOf(T, Q.u) : 0, { inland, rise = 16, under = -3.8, rivers = [], craters = [] } = this.land, far = inland ? this.farOut() : null;
    for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
      const o = gz * nx + gx, x = this.x0 + gx * cell, z = this.z0 + gz * cell;
      const cx = Math.floor(x / HC), cz = Math.floor(z / HC);
      let dg = 99, tg = 99, ig = -1, // tg: how far the road really is. The rest measure from the edge of what can be ridden (see verge.js), so that everything beside the road stands back from it
        db = 99, ib = -1, dj = 99, ij = -1, low = Infinity, lowD = 99, lowI = -1, dr = 99;
      let off0 = 99, layY = 0, open = null; for (const { F, a, b, c, d } of fields) if (x > a && x < b && z > c && z < d) { const [q, y] = fieldAt(F, x, z); if (q - F.r < off0) { off0 = q - F.r; layY = y + T.moundAt(x, z); open = F; } } // off0: how far outside open country, negative inside
      let ws = 0, wh = 0, wSnow = 0, wSand = 0, wo = 0;
      const near = round(cx, cz);
      for (let p = 0; p < near.length; p++) {
        const i = near[p], dx = RX[i] - x, dz = RZ[i] - z, d2 = dx * dx + dz * dz; if (d2 > FAR2) continue;
        const r0 = Math.sqrt(d2), d0 = r0 + IN[i], kind = KIND[i], V = VL[i] || VR[i] ? (dx * NX[i] + dz * NZ[i] > 0 ? VL[i] : VR[i]) : 0, d = V && d0 > RIDE ? Math.max(RIDE, d0 - V) + r0 * 1e-3 : d0; // side roads are narrower
        if (!(kind & 1) && d < dr) dr = d;
        if (kind & 2) { if (d < dj) { dj = d; ij = i; } continue; }
        if (kind & 4) { if (d < db) { db = d; ib = i; } continue; }
        if (d < dg) { dg = d; ig = i; tg = d0; }
        if (d < 12 && RY[i] < low - 4) { low = RY[i]; lowD = d; lowI = i; }
        else if (lowI >= 0 && d < lowD && Math.abs(RY[i] - RY[lowI]) < 4) { lowD = d; lowI = i; low = RY[i]; }
        if (d < 85) {
          const q = d * d + 30, w = 1 / (q * Math.sqrt(q));
          ws += w; wh += w * LOW[i]; // the country stays down where the road climbs, so you can see how high it is
          if (L[i] || R[i]) wo += w * (dx * NX[i] + dz * NZ[i] > 0 ? L[i] : R[i]); // dx, dz: from here to the road, so to its left
          if (kind & 8) wSnow += w;
          if (kind & 16) wSand += w;
        }
      }
      if (lowI >= 0 && lowI !== ig && T.y[lowI] < T.y[ig] - 4) { dg = tg = lowD; ig = lowI; }
      const n1 = fbm(x * 0.02, z * 0.02, 4, 0, 5), n2 = fbm(x * 0.07, z * 0.07, 3, 0, 9);
      const roads = Math.min(dg, db, dj); let all = roads;
      let h = -6, ravine = 0, ice = 0;
      const snowW = ws ? wSnow / ws : 0, sandW = ws ? wSand / ws : 0;
      if (ig >= 0 && ws > 0) {
        const tar = T.surf[ig] === 'tarmac';
        const leant = T.lean[ig] ? T.lean[ig] * Math.max(-12.6, Math.min(12.6, (x - T.x[ig]) * T.nx[ig] + (z - T.z[ig]) * T.nz[ig])) - Math.abs(T.lean[ig]) : 0, under_ = ig >= T.n && !tar ? this.tucked(ig, x, z) : 0, roadH = T.y[ig] + leant - under_ - (tar ? 0.45 + Math.abs(T.slope[ig]) * 1.6 : ig >= T.n && (T.jumpOf[T.next(ig, 8)] || T.jumpOf[T.next(ig, -8)]) ? 0.5 : 0); // tucked under the plank ramps
        const step = wo / ws * (1 - 0.8 * smooth(46, 96, dg)), wide = step + (inland ? lerp(wh / ws, far(x, z) + rise * n1, smooth(34, 78, dg)) : wh / ws) + (n2 - 0.5) * 3.2 + (n1 - 0.5) * 5;
        const inner = tar && !(tg > RIDE && dg < tg - 0.05) ? 12 : 14, up = Math.max(T.lift[ig] || 0, Math.abs(step) * 0.8), bank = lerp(16, Math.max(5, up * 0.95) * (0.8 + n1 * 0.4), smooth(1.2, 3.5, up)); // bank: a raised road drops away steeply, and steep ground turns to rock
        const free = ig < T.n && T.free[ig], lat = free ? (x - T.x[ig]) * T.nx[ig] + (z - T.z[ig]) * T.nz[ig] : 0; // beside a road with open sides: as T.beside says, for as far as you can ride
        const ride = free && free & (lat < 0 ? 1 : 2); if (ride && tg < T.limit[ig] + 18) soft[o] = 1; // grass or snow all the way down, never rock
        h = lerp(ride ? lerp(roadH, T.beside(ig, lat) - 0.06, smooth(T.limit[ig] + 0.4, T.limit[ig] + 2.2, Math.abs(lat))) : roadH, wide, smooth(inner, inner + bank, dg));
        // Uneven beaches so the shoreline wanders, with grassy dunes further out
        if (!tar && T.surf[ig] !== 'dirt' && T.surf[ig] !== 'ice') h += (fbm(x * 0.11, z * 0.11, 3, 0, 27) - 0.5) * 1.5 * smooth(3, 10, dg) * (T.surf[ig] === 'snow' || T.surf[ig] === 'deep' ? 0.5 : 1);
        if (sandW > 0.4) h += smooth(0.56, 0.7, fbm(x * 0.055, z * 0.055, 2, 0, 39)) * 2.6 * smooth(15, 21, dg);
        const edge = lerp(26 + n1 * 34, 11 + n1 * 16, sandW);
        if (!inland) h = lerp(h, -5.5, smooth(edge, edge + lerp(30, 22, sandW), Math.min(dg, off0 + 14)));
      } else if (inland) h = far(x, z) + rise * n1 + (n2 - 0.5) * 3.2 + (n1 - 0.5) * 5;
      for (const V of rivers) { const d = along(V.path, x, z) + (n2 - 0.5) * 7; if (V.ice) ice = Math.max(ice, (1 - smooth(V.w - 3, V.w + 1, d)) * smooth(12.5, 19, dg)); if (d < V.w + V.bank) h = Math.min(h, lerp(h, V.bed + (n2 - 0.5) * 1.5, (1 - smooth(V.w, V.w + V.bank, d)) * smooth(12.5, 19, dg))); }
      if (ib >= 0) {
        const clear = smooth(11, 19, dg);
        h = lerp(h, Math.min(h, under), (1 - smooth(13, 26, db)) * clear);
        if (db < 14) h = Math.min(h, T.y[ib] - 1.2);
      }
      if (ij >= 0 && dj < 17) {
        const J = T.jumpOf[ij];
        const base = (inland && ij < T.n ? lerp(T.y[J.lip], T.y[J.land], Math.min(1, ((ij - J.lip + T.n) % T.n) / Math.max(1, (J.land - J.lip + T.n) % T.n))) : Math.min(T.y[J.lip], T.y[J.land])) - (J.len > 28 || ij >= T.n ? 6 : 2.2); // a leap down a hill has the hill under it
        let t = (1 - smooth(11, 17, dj)) * smooth(4, 9, dg);
        if (ij >= T.n) { // side roads: cut straight across between the two ramps, never beside them
          const A = J.lip, Z = J.land, p = (x - T.x[A]) * T.tx[A] + (z - T.z[A]) * T.tz[A], q = (T.x[Z] - x) * T.tx[Z] + (T.z[Z] - z) * T.tz[Z];
          t = (1 - smooth(13, 19, dj)) * smooth(0.2, 2.6, Math.min(p, q)); ravine = t;
        }
        h = Math.min(h, lerp(h, base, t));
      }
      if (open) { h = lerp(layY, h, Math.max(smooth(3, 24, off0), (1 - smooth(9, 15, dr)) * smooth(-16, -4, off0))); all = Math.min(all, Math.max(0, off0 + 9)); }
      if (Q) { // the railway: a level bed, then a hill at each end with a tunnel in it
        const dx = x - T.x[ri], dz = z - T.z[ri], a = Math.abs(dx * T.nx[ri] + dz * T.nz[ri]), p = Math.abs(dz * T.nx[ri] - dx * T.nz[ri]);
        if (p < 24 && a < Q.reach + 30) {
          h = lerp(h, T.y[ri] - 0.35, (1 - smooth(3, 9, p)) * smooth(10.5, 13.5, roads) * (1 - smooth(Q.reach + 5, Q.reach + 9, a)));
          h = lerp(h, Math.max(h, T.y[ri] + 8.6), (1 - smooth(6, 15, p)) * smooth(Q.reach + 2.6, Q.reach + 4.6, a) * (1 - smooth(Q.reach + 13, Q.reach + 26, a)) * smooth(13, 18, roads));
          if (a < Q.reach + 3) all = Math.min(all, 9 + p * 0.9);
        }
      }
      let rock = 0, red = 0, cap = 0;
      const free = smooth(RIDE + 0.05, 20, all);
      for (const C of craters) { // a hole with a raised edge
        if (Math.abs(x - C.x) > C.r * 2 || Math.abs(z - C.z) > C.r * 2) continue; const d = Math.hypot(x - C.x, z - C.z) + (n2 - 0.5) * C.r * 0.12, w = C.r * (C.wall ?? 0.4); if (d > C.r + w) continue; const off = C.over ? smooth(12.5, 19, dg) : free;
        const t = (1 - smooth(C.r - w, C.r, d)) * off; if (C.dip) { h -= C.dip * smooth(C.r, C.r * 0.25, d) * free; } if (C.rim) h += C.rim * (d < C.r ? smooth(C.r - w * 0.6, C.r, d) : (1 - smooth(C.r, C.r + w, d)) ** 1.4) * free; if (!C.dip) h = Math.min(h, lerp(h, C.floor + (n2 - 0.5) * (C.rough ?? 1), t)); if (C.rock) rock = Math.max(rock, smooth(0.1, 0.4, t) * (1 - smooth(0.96, 1, t) * 0.4));
      }
      for (const H of map.hills) {
        const mesa = H.kind === 'mesa', d = Math.hypot(x - H.x, z - H.z) + (n2 - 0.5) * (mesa ? 13 : 9) + (mesa ? (n1 - 0.5) * H.r * 1.1 : 0);
        if (d > H.r) continue;
        const f = 1 - smooth(H.r * (mesa ? 0.74 : 0.42), H.r * (mesa ? 0.94 : 1), d);
        const top = H.h + (n1 - 0.5) * (mesa ? 3 : 6) + (Math.abs(n2 - 0.5) * 2) * (mesa ? 1 : 3);
        const nh = lerp(h, top, f * free);
        if (nh > h) {
          if (H.kind !== 'green') rock = Math.max(rock, smooth(0.02, 0.2, f * free));
          if (mesa || H.kind === 'red') red = Math.max(red, smooth(0.02, 0.2, f * free));
          if (H.kind === 'snow') cap = Math.max(cap, smooth(0.8, 0.97, f * free));
          h = nh;
        }
      }
      this.h[o] = h; this.road[o] = all; this.red[o] = red;
      this.snow[o] = Math.max(cap, smooth(0.35, 0.6, snowW + (n2 - 0.5) * 0.3) * smooth(1.5, 4, h) * (rock > 0.5 ? 0 : 1));
      this.rock[o] = rock;
      if (this.land.white) this.snow[o] = rock > 0.5 && cap < 0.5 ? 0 : 1;
      let off = ig >= 0 && tg < 16 ? T.surf[ig] : '';
      // Carry loose ground a little way under the end of the tarmac so no grass shows in the join
      const B = ig >= T.n ? T.branches[T.path[ig]] : null, V = B && map.routes?.[B.id]?.veil; const hid = V?.long && (ig - B.start) * T.step < Math.max(44, V.long + 14) ? this.offMain(ig, x, z) : null; if (hid) { off = T.wild[hid[1]] ? T.surf[hid[1]] : ''; if (V.kind === 'grass') this.snow[o] = 0; } // the hidden start of a short cut looks like the ground around it
      if (off === 'tarmac') for (const d of [-5, 5]) { const s = T.surf[T.next(ig, d)]; if (s !== 'tarmac') off = s; }
      if (open && off0 < 6 && dr > 9) off = open.surf;
      this.dirt[o] = off === 'dirt' ? 1 - smooth(9, 14, tg + (n2 - 0.5) * 8) : 0;
      if (hid && T.surf[hid[1]] === 'dirt') this.dirt[o] = 1 - smooth(-1, 3.5, hid[0] + (n2 - 0.5) * 6);
      if (off === 'dirt' || hid) this.snow[o] *= 1 - this.dirt[o];
      this.sand[o] = Math.max(this.land.dry ? 0 : 1 - smooth(1, 2, h + (n2 - 0.5) * 1.2), off === 'sand' || off === 'water' ? 1 : 0);
      if (open?.surf === 'snow' || open?.surf === 'deep') { const k = 1 - smooth(1, 11, off0 + (n2 - 0.5) * 6); this.snow[o] = Math.max(this.snow[o], k); this.rock[o] *= 1 - k; this.sand[o] *= 1 - k; }
      if (ice > 0) { this.sand[o] = Math.max(this.sand[o], ice); this.snow[o] *= 1 - ice; }
      if (ravine > 0.3) { this.rock[o] = 1; this.snow[o] = this.dirt[o] = 0; }
    }
    // Steep ground turns to rock.
    for (let gz = 1; gz < nz - 1; gz++) for (let gx = 1; gx < nx - 1; gx++) {
      const o = gz * nx + gx;
      const s = Math.hypot(this.h[o + 1] - this.h[o - 1], this.h[o + nx] - this.h[o - nx]) / (2 * cell);
      const r = soft[o] ? 0 : smooth(0.62, 1.0, s) * (this.h[o] > 0.4 || this.land.dry ? 1 : 0);
      if (this.land.gorge && this.h[o] < this.land.gorge) this.red[o] = Math.max(this.red[o], r);
      this.rock[o] = Math.max(this.rock[o] * (this.snow[o] > 0.5 ? smooth(0.7, 1.2, s) : 1), r);
      if (r > 0.5) this.snow[o] *= 0.2;
    }
  }

  // Near either end of a side road: how far outside the main road this is, and which of its samples is nearest
  offMain(ig, x, z) {
    const { T } = this, n = T.n, B = T.branches[T.path[ig]], k = ig - B.start, m = k < B.len / 2 ? B.from + k : B.to - (B.len - k); let d = 1e9, at = (m + n) % n; if (Math.min(k, B.len - k) > 110) return [d, at];
    for (let q = -34; q <= 34; q++) { const i = (m + q + n) % n; if (T.gap[i]) continue; const e = Math.hypot(T.x[i] - x, T.z[i] - z) - T.limit[i]; if (e < d) { d = e; at = i; } } return [T.wild[at] ? 1e9 : d, at];
  }
  // Where a side road made of the ground itself runs in under the main road it goes down a little, so that it does not come up through it
  tucked(ig, x, z) {
    const { T } = this, [d, i] = this.offMain(ig, x, z); if (d > 4.2) return 0; const B = T.branches[T.path[ig]], k = ig - B.start, j = k < B.len / 2 ? B.start + Math.min(50, B.len >> 1) : B.start + B.len - Math.min(50, B.len >> 1), lat = (a, b) => (a - T.x[i]) * T.nx[i] + (b - T.z[i]) * T.nz[i];
    return 1.3 * (1 - (lat(x, z) * lat(T.x[j], T.z[j]) < 0 ? smooth(-3.5, -1, d) : smooth(1.8, 4.2, d))); // on the far side of the main road the ground is left as it is
  }

  // How high the country is a long way from any road: a coarse, soft average of the road's own height
  farOut() {
    const { T } = this, S = 24, W = Math.ceil(((this.nx - 1) * this.cell) / S) + 2, D = Math.ceil(((this.nz - 1) * this.cell) / S) + 2, g = new Float32Array(W * D);
    for (let b = 0; b < D; b++) for (let a = 0; a < W; a++) { const x = this.x0 + a * S, z = this.z0 + b * S; let s = 0, y = 0; for (let i = 0; i < T.n; i += 14) { const w = 1 / ((T.x[i] - x) ** 2 + (T.z[i] - z) ** 2 + 1600) ** 1.5; s += w; y += w * (T.y[i] - (T.lift[i] || 0)); } g[b * W + a] = Math.max(3, y / s); }
    return (x, z) => { const p = Math.min(W - 1.001, (x - this.x0) / S), q = Math.min(D - 1.001, (z - this.z0) / S), a = Math.floor(p), b = Math.floor(q), u = p - a, v = q - b, o = b * W + a; return lerp(lerp(g[o], g[o + 1], u), lerp(g[o + W], g[o + W + 1], u), v); };
  }

  // Bilinear lookup of any grid.
  at(grid, x, z) {
    const fx = Math.max(0, Math.min(this.nx - 1.001, (x - this.x0) / this.cell));
    const fz = Math.max(0, Math.min(this.nz - 1.001, (z - this.z0) / this.cell));
    const gx = Math.floor(fx), gz = Math.floor(fz), u = fx - gx, v = fz - gz, o = gz * this.nx + gx;
    return lerp(lerp(grid[o], grid[o + 1], u), lerp(grid[o + this.nx], grid[o + this.nx + 1], u), v);
  }
  height(x, z) { return this.at(this.h, x, z); }

  mesh(noise, uniforms) {
    const { nx, nz, cell, paint: C } = this, N = nx * nz;
    const pos = new Float32Array(N * 3), bio = new Float32Array(N * 4), red = new Float32Array(N);
    for (let gz = 0; gz < nz; gz++) for (let gx = 0; gx < nx; gx++) {
      const o = gz * nx + gx;
      pos.set([this.x0 + gx * cell, this.h[o], this.z0 + gz * cell], o * 3);
      bio.set([this.snow[o], this.sand[o], this.dirt[o], this.rock[o]], o * 4);
      red[o] = this.red[o];
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
    let k = 0;
    for (let gz = 0; gz < nz - 1; gz++) for (let gx = 0; gx < nx - 1; gx++) {
      const a = gz * nx + gx, b = a + 1, c = a + nx, d = c + 1;
      if ((gx + gz) & 1) { idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
      else { idx[k++] = a; idx[k++] = c; idx[k++] = d; idx[k++] = a; idx[k++] = d; idx[k++] = b; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aBio', new THREE.BufferAttribute(bio, 4));
    g.setAttribute('aRed', new THREE.BufferAttribute(red, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    const slope = makeSlopeTexture(noise);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.25 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uNoise = { value: noise }; s.uniforms.uSlope = { value: slope }; s.uniforms.uTime = uniforms.uTime;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aBio; attribute float aRed; varying vec4 vBio; varying float vRed; varying vec3 vW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBio = aBio; vRed = aRed; vW = position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D uNoise, uSlope; uniform float uTime;
          varying vec4 vBio; varying float vRed; varying vec3 vW;
          float gRough; vec3 gN;
          vec3 crumple(vec3 p, vec3 n) { // triplanar so cliffs do not stretch
            vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z;
            return texture2D(uNoise, p.zy * .042).rgb * w.x + texture2D(uNoise, p.xz * .042).rgb * w.y + texture2D(uNoise, p.xy * .042).rgb * w.z;
          }`)
        .replace('#include <color_fragment>', `
          vec3 wn = normalize(cross(dFdx(vW), dFdy(vW)));
          vec4 a = texture2D(uNoise, vW.xz * .012), b = texture2D(uNoise, vW.xz * .07), c = texture2D(uNoise, vW.xz * .31);
          float j = (b.r - .5) * 1.1 + (c.r - .5) * .5;
          // Earth and snow lie in wide open stretches, where one pattern can be seen to repeat in squares: so a second one is laid over it, turned and of another size
          vec4 b2 = texture2D(uNoise, mat2(.809, .588, -.588, .809) * vW.xz * .0437 + .37), c2 = texture2D(uNoise, mat2(.601, -.799, .799, .601) * vW.xz * .173 + .71); float bb = clamp((b.r + b2.r - 1.) * .75 + .5, 0., 1.), cc = clamp((c.r + c2.r - 1.) * .75 + .5, 0., 1.), cg = clamp((c.g + c2.g - 1.) * .75 + .5, 0., 1.);
          float snow = smoothstep(.42, .5, vBio.x + j * .55);
          float sand = smoothstep(.4, .6, vBio.y + j * .5);
          float dirt = smoothstep(.4, .52, vBio.z + j * .7);
          dirt = max(dirt, smoothstep(.45, .65, vBio.x + vBio.z) * smoothstep(.02, .12, vBio.z) * step(.02, vBio.x));
          float rock = smoothstep(.42, .55, vBio.w + j * .5);
          vec3 cr = crumple(vW, wn), cf = crumple(vW * 3.1 + 7., wn);
          vec3 grass = mix(${rgb(C.grass[0])}, ${rgb(C.grass[1])}, a.r * .9 + (c.g - .5) * .5);
          grass = mix(grass, ${rgb(C.grass[2])}, smoothstep(.5, .7, bb) * .5);
          vec3 sandC = mix(${rgb(C.sand[0])}, ${rgb(C.sand[1])}, smoothstep(.2,.8,b.r * .5 + a.r * .5)) * (.88 + c.g * .24);
          vec3 dirtC = mix(${rgb(C.dirt[0])}, ${rgb(C.dirt[1])}, smoothstep(.25,.75,bb * .5 + cc * .5)) * (.7 + cg * .6); dirtC = mix(dirtC, ${rgb(C.dirt[2])}, step(.8, texture2D(uNoise, vW.xz * .52).g) * .5);
          vec3 rockC = mix(${rgb(C.rock[0])}, ${rgb(C.rock[1])}, smoothstep(.0,.55, cr.b * .7 + cf.b * .3)) * mix(vec3(.82,.88,1.), vec3(1.12,1.03,.92), smoothstep(.35,.65,cr.r));
          vec3 redC = mix(${rgb(C.red[0])}, ${rgb(C.red[1])}, smoothstep(.05,.8, cr.b * .72 + cf.b * .32)) * (.8 + ${(this.land.bands ?? 0.4).toFixed(2)} * sin(vW.y * 2.4 + cr.r * 5.));
          vec3 snowC = mix(${rgb(C.snow[0])}, ${rgb(C.snow[1])}, smoothstep(.3,.7,bb)) * (.93 + cg * .14) ;
          vec3 col = mix(grass, sandC, sand);
          col = mix(col, dirtC, dirt);
          col = mix(col, mix(rockC, redC, vRed), rock);
          // Moss line where rock meets grass
          col = mix(col, ${rgb(C.moss)}, smoothstep(.2,.42, vBio.w + j*.5) * (1. - rock) * (1. - sand) * (1. - snow));
          col = mix(col, snowC, snow);
          // Wet sand and moving light under the water
          float wet = ${this.land.dry ? '0.' : '1. - smoothstep(.02, .55, vW.y + (b.r - .5) * .3)'};
          col *= mix(1., .72, wet * sand * step(0., vW.y));
          if (${this.land.dry ? 'false' : 'vW.y < 0.'}) {
            vec2 q = vW.xz * .036;
            float l1 = texture2D(uNoise, q + vec2(uTime * .008, uTime * .005)).a, l2 = texture2D(uNoise, q * 1.23 - vec2(uTime * .006, -uTime * .007)).a;
            col += vec3(.75,.85,.7) * min(l1, l2) * .85 * smoothstep(0., -.5, vW.y) * smoothstep(-5.5, -1., vW.y);
          }
          // Snow glitter
          col += snow * step(.985, texture2D(uNoise, vW.xz * .9 + cameraPosition.xz * .002).g) * 1.2;
          diffuseColor.rgb = col;
          vec3 tw = pow(abs(wn), vec3(4.)); tw /= tw.x + tw.y + tw.z;
          #define TRI(S) (vec3(0., texture2D(uSlope, vW.zy * S).gr - .502) * tw.x + vec3(texture2D(uSlope, vW.xz * S).r - .502, 0., texture2D(uSlope, vW.xz * S).g - .502) * tw.y + vec3(texture2D(uSlope, vW.xy * S).rg - .502, 0.) * tw.z)
          gN = -rock * (TRI(.042) * 4.2 + TRI(.13) * 2.2);
          vec2 fold = texture2D(uSlope, vW.xz * .07).ba - .502, fine = texture2D(uSlope, vW.xz * .27).ba - .502, crisp = texture2D(uSlope, vW.xz * .085).rg - .502;
          float flat_ = 1. - rock, dry = sand * (1. - snow) * (1. - dirt);
          gN -= flat_ * (vec3(fold.x, 0., fold.y) * (snow * .8 + dirt * 1.5 + dry * .35) + vec3(fine.x, 0., fine.y) * (snow * .35 + dirt * 1.1 + dry * .3) + vec3(crisp.x, 0., crisp.y) * (snow * .22 + dirt * .5));
          // Wind ripples in the sand
          float rp = dot(vW.xz, vec2(2.1, 1.25)) + a.r * 26. + b.r * 5.;
          gN -= flat_ * dry * vec3(.86, 0., .51) * cos(rp) * .3 * smoothstep(.35,.6, a.r) * smoothstep(.1,.6,abs(vW.y));
          gRough = mix(.95, .55, snow * .5 + wet * sand * .6);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace('#include <emissivemap_fragment>', this.land.embers ? `{ vec4 e1 = texture2D(uNoise, vW.xz * .0135 + vW.y * .004), e2 = texture2D(uNoise, vW.xz * .007 + .3); float line = smoothstep(.45, .95, e1.a) * smoothstep(.5, .66, e2.r) * smoothstep(.25, .6, vBio.w + (b.r - .5) * .5); totalEmissiveRadiance += vec3(1., .2, .015) * line * (.85 + .15 * sin(uTime * .9 + e2.r * 14.)) * ${this.land.embers.toFixed(2)}; }` : '#include <emissivemap_fragment>')
        .replace('#include <normal_fragment_maps>', `
          normal = normalize(normal + (viewMatrix * vec4(gN, 0.)).xyz);`);
    };
    // One shared vertex buffer, drawn in tiles so hidden ground is skipped.
    const group = new THREE.Group(), TILE = 48, box = new THREE.Box3(), v = new THREE.Vector3();
    for (let tz = 0; tz < nz - 1; tz += TILE) for (let tx = 0; tx < nx - 1; tx += TILE) {
      const list = []; box.makeEmpty();
      for (let gz = tz; gz < Math.min(nz - 1, tz + TILE); gz++) for (let gx = tx; gx < Math.min(nx - 1, tx + TILE); gx++) {
        const q = (gz * (nx - 1) + gx) * 6, reach = Math.ceil(9 / cell); let top = -9;
        for (let k = 0; k <= reach; k++) for (let e = -1; e <= 2; e++) top = Math.max(top, this.h[Math.min(nz - 1, gz + k) * nx + Math.max(0, Math.min(nx - 1, gx + e))]);
        if (top < -5.4 && !this.land.dry) continue; // hidden bed, allowing for looking north through the shallows
        for (let e = 0; e < 6; e++) list.push(idx[q + e]);
        box.expandByPoint(v.fromArray(pos, (gz * nx + gx) * 3)); box.expandByPoint(v.fromArray(pos, ((gz + 1) * nx + gx + 1) * 3));
      }
      if (!list.length) continue;
      const tg = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'aBio', 'aRed']) tg.setAttribute(k, g.attributes[k]);
      tg.setIndex(list); tg.boundingBox = box.clone(); tg.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(tg, mat); m.receiveShadow = m.castShadow = true; group.add(m);
    }
    return group;
  }

  water(noise, uniforms) {
    const data = new Float32Array(this.h);
    const tex = new THREE.DataTexture(data, this.nx, this.nz, THREE.RedFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uNoise: { value: noise }, uTime: uniforms.uTime, uH: { value: tex }, uSun: uniforms.uSun, uWake: uniforms.uWake, uWakeBox: uniforms.uWakeBox,
        uBox: { value: new THREE.Vector4(this.x0, this.z0, (this.nx - 1) * this.cell, (this.nz - 1) * this.cell) },
      },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `
        uniform sampler2D uNoise, uH, uWake; uniform vec4 uWakeBox; uniform float uTime; uniform vec4 uBox; uniform vec3 uSun; varying vec3 vW;
        void main(){
          vec2 uv = (vW.xz - uBox.xy) / uBox.zw;
          float inside = step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
          float depth = mix(5.5, -texture2D(uH, uv).r, inside);
          vec2 p = vW.xz;
          vec4 n1 = texture2D(uNoise, p*.02 + uTime*vec2(.006,.004)), n2 = texture2D(uNoise, p*.055 - uTime*vec2(.009,.005));
          vec4 n3 = texture2D(uNoise, p*.16 + uTime*vec2(.02,-.012)); vec4 n4 = texture2D(uNoise, p*vec2(.21,.5) + uTime*vec2(-.03,.04));
          vec3 shallow = ${rgb(this.paint.water[0])}, mid = ${rgb(this.paint.water[1])}, deep = ${rgb(this.paint.water[2])};
          float d = depth + (n1.r-.5)*1.2;
          vec3 col = mix(shallow, mid, smoothstep(.2,2.6,d)); col = mix(col, deep, smoothstep(2.4,5.6,d));
          float a = mix(.16, 1., smoothstep(0.,4.9,depth));
          // Ripples and sun glints
          vec3 n = normalize(vec3((n2.r-.5)*.4+(n4.r-.5)*.6, 1., (n1.r-.5)*.3+(n4.g-.5)*.4+(n3.r-.5)*.3));
          // Waves pushed out by the cars
          vec4 wk = vec4(0.); vec2 wg = vec2(0.);
          if (uWakeBox.w > .5) {
            vec2 ru = (p - uWakeBox.xy) * uWakeBox.z + .5;
            if (ru.x > 0. && ru.x < 1. && ru.y > 0. && ru.y < 1.) {
              const float e = 1. / 256.; wk = texture2D(uWake, ru);
              wg = vec2(texture2D(uWake, ru + vec2(e,0.)).r - texture2D(uWake, ru - vec2(e,0.)).r, texture2D(uWake, ru + vec2(0.,e)).r - texture2D(uWake, ru - vec2(0.,e)).r);
              n = normalize(n + vec3(-wg.x, 0., -wg.y) * 5.);
              float lit = dot(wg, vec2(.77, .64));
              col *= 1. + clamp(lit * 4., -.55, .8); col += vec3(.5,.85,.85) * smoothstep(.06, .3, lit) * .22;
            }
          }
          vec3 v = normalize(cameraPosition - vW);
          float spec = pow(max(dot(n, normalize(v + uSun)), 0.), 420.);
          float fres = pow(1. - max(dot(n, v), 0.), 4.);
          col += vec3(.4,.62,.7) * fres * .5 + (n3.r-.5)*.05;
          col += vec3(1.,.96,.85) * spec * 1.5;
          // Surf rolling up the beach
          float px = 1.8 / uBox.z, pz = 1.8 / uBox.w;
          float steep = length(vec2(texture2D(uH, uv + vec2(px,0.)).r - texture2D(uH, uv - vec2(px,0.)).r, texture2D(uH, uv + vec2(0.,pz)).r - texture2D(uH, uv - vec2(0.,pz)).r)) / 3.6;
          float shore = depth / max(steep, .06) * .26; // measured along the ground, so gentle beaches do not turn white
          float swell = sin(uTime*.7 + n1.r*9.)*.14;
          float edge = max(depth * .55, shore) + swell + (n3.r-.5)*.3;
          float lace = n3.a * .55 + n4.r * .5; float foam = (1. - smoothstep(.0, .13, edge)) * smoothstep(.2, .5, lace + .12); foam = max(foam, smoothstep(.5,.72, lace + (1. - smoothstep(.05,.62,edge)) * .42) * (1. - smoothstep(.3,.75,edge)));
          foam = max(foam, smoothstep(.12,0., abs(edge - 1.0 - (n2.r-.5)*.7)) * .5 * smoothstep(.35,.65,lace));
          foam *= inside;
          if (wk.b > .02) { // churned white behind the cars, breaking into lace as it fades
            float cells = texture2D(uNoise, p * .1 + wg * .1).a * .75 + texture2D(uNoise, p * .27 - uTime * .01).a * .45 + n3.r * .35, thin = 1. - min(1., wk.b * 1.5);
            foam = max(foam, smoothstep(thin, thin + .3, cells) * smoothstep(.02, .12, wk.b) * .95);
          }
          a = max(a, clamp(length(wg) * 2.2 + abs(wk.r) * .3, 0., .6));
          col = mix(col, vec3(.98), foam); a = max(a, foam*.95) * smoothstep(-.1, .05, depth + (n3.r-.5)*.12);
          if (depth < -.25) discard;
          gl_FragColor = vec4(col, a);
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), mat);
    m.position.set(this.x0 + (this.nx * this.cell) / 2, 0, this.z0 + (this.nz * this.cell) / 2);
    m.renderOrder = 1;
    return m;
  }
}
