// One square of the island, ready to draw: its net of heights, what the ground is made of, what grows on it and the roads that cross it.
// Pure logic, done in a worker (square-worker.js) so that nothing stutters while you ride. The same square comes out the same every time.
import { CELL, SIDE, SPAN, STEP as GAP, KINDS, W, dice, smooth, clamp, vn } from './land.js';

const N = SIDE + 1, M = N + 2;
export const PLANTS = ['greenA', 'greenB', 'tealA', 'pineA', 'pineB', 'firA', 'firB', 'cactusA', 'cactusB', 'cactusC', 'bush', 'bushT', 'rock', 'redrock', 'palmA'];
const K = Object.fromEntries(PLANTS.map((k, i) => [k, i])), TRUNK = { greenA: 0.55, greenB: 0.55, tealA: 0.55, pineA: 0.5, pineB: 0.5, firA: 0.5, firB: 0.5, cactusA: 0.7, cactusB: 0.6, rock: 1.15, redrock: 1.15, palmA: 0.45 };
// What is in one entry of a square's list of trunks: x, z, y, how thick, 1 for a small tree/cactus, 2 for a big tree (all knock down), 0 for a solid rock, and which one it is (its kind * 8192 + its number)
export const TREE = 6;
export const RUNOUT = { big: 170, small: 60 }; // nothing grows this far past where you come down, straight on: after the named jumps, and after the small ones
export const KEEP = { tree: 0.75, snow: 0.5 }; // how many of the trees there would be room for are there: fewer, so that you can see where you are going, and fewest in the snow
const SMALL = 1.2, grown = (s) => { const t = Math.max(0, Math.min(1, (s - 0.85) / 0.5)); return t < 0.62 ? 0.52 + t * 0.62 : 1.26 + (t - 0.62) * 0.95; }; // two sizes of tree, so that you can tell which is which: three in five are small
export const LOOKS = { motorway: 0, road: 1, street: 2, runway: 3 }; // how the road shader tells them apart; a dirt track is part of the ground

// Lower Mudford is a patchwork: which field a place is in, how far it is from the hedge, and what grows there: 0 grass, 1 wheat, 2 ploughed, 3 rape in flower.
// The ground shader does the same sums (ground-view.js), so keep the two alike
const FC = Math.cos(0.32), FS = Math.sin(0.32);
export function field(x, z) {
  const p = (x * FC + z * FS) / 118 + Math.sin(z * 0.011) * 0.12, q = (z * FC - x * FS) / 84 + Math.sin(x * 0.009) * 0.14, a = Math.floor(p), b = Math.floor(q), u = p - a, v = q - b, s = Math.sin(a * 12.7 + b * 39.3) * 437.5; let h = s - Math.floor(s);
  return { crop: h < 0.42 ? 0 : h < 0.68 ? 1 : h < 0.86 ? 2 : 3, edge: Math.min(Math.min(u, 1 - u) * 118, Math.min(v, 1 - v) * 84), side: Math.min(u, 1 - u) * 118 < Math.min(v, 1 - v) * 84, along: Math.min(u, 1 - u) * 118 < Math.min(v, 1 - v) * 84 ? v * 84 : u * 118 };
}

// Is this place in the way of a jump: on its run-up, below the flight, or where you come down?
function lane(w, x, z, m, jumps) {
  for (const J of jumps) { { const X = x - J.board.x, Z = z - J.board.z, e = X * J.c + Z * J.sn; if (Math.abs(Z * J.c - X * J.sn) < 9 && e < 4 && e > -30) return true; } /* nothing in front of its name */ const dx = x - J.x, dz = z - J.z, d = dx * J.c + dz * J.sn; if (d < -J.run - 45 || d > J.gap + J.flat + Math.max(J.out + 45, RUNOUT.big)) continue; if (Math.abs(dz * J.c - dx * J.sn) < 13 + m) return true; }
  const l = w.heaps.get((Math.floor(x / 48) + 400) * 1000 + Math.floor(z / 48) + 400); if (l) for (const Q of l) { const dx = x - Q.x, dz = z - Q.z, d = dx * Q.c + dz * Q.sn; if (d > -26 && d < Q.M.len + 26 && Math.abs(dz * Q.c - dx * Q.sn) < 9 + m) return true; }
  const o = w.outs.get((Math.floor(x / 48) + 400) * 1000 + Math.floor(z / 48) + 400); if (o) for (const Q of o) { const dx = x - Q.x, dz = z - Q.z, d = dx * Q.c + dz * Q.sn; if (d > 0 && d < Q.M.len + RUNOUT.small && Math.abs(dz * Q.c - dx * Q.sn) < 7 + m) return true; } return false;
}
const built = (w, x, z, m) => { for (const G of w.garages) if (Math.abs(x - G.x) < 8 + m && z > G.z && z < G.z + 52) return true; for (const B of w.near48(x, z)) { const dx = x - B.x, dz = z - B.z; if (Math.abs(dx * B.c + dz * B.sn) < B.l / 2 + m && Math.abs(dz * B.c - dx * B.sn) < B.w / 2 + m) return true; } return false; };

// The heights of a square, and what country each point is in, all in one go: asking how high the land is takes most of the time here
const REC = 18, ROAD = { '': 0, track: 1 }, L = { ...W, firm: 0, worn: 0, road: 0 }; // written out one by one below: in a loop over names it takes three times as long
function survey(w, a, b) {
  const net = new Float32Array(M * M), rec = new Float32Array(M * M * REC); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const o = j * M + i; net[o] = w.height(a * SPAN + (i - 1) * CELL, b * SPAN + (j - 1) * CELL); const q = o * REC; rec[q + 0] = W.s; rec[q + 1] = W.town; rec[q + 2] = W.airport; rec[q + 3] = W.quarry; rec[q + 4] = W.desert; rec[q + 5] = W.forest; rec[q + 6] = W.farm; rec[q + 7] = W.snow; rec[q + 8] = W.volcano; rec[q + 9] = W.beach; rec[q + 10] = W.mesa; rec[q + 11] = W.canyon; rec[q + 12] = W.lava; rec[q + 13] = W.dune; rec[q + 14] = w.firm; rec[q + 15] = W.groomed; rec[q + REC - 2] = w.worn; rec[q + REC - 1] = (w.road && (ROAD[w.road] ?? 2)) || (w.kerb ? 3 : 0); }
  return [net, rec];
}
export function makeSquare(w, a, b) {
  const x0 = a * SPAN, z0 = b * SPAN, [net, rec] = survey(w, a, b); w.nets.set((a + 400) * 1000 + b + 400, net); w.last = null;
  const look = (o) => { const q = o * REC; L.s = rec[q + 0]; L.town = rec[q + 1]; L.airport = rec[q + 2]; L.quarry = rec[q + 3]; L.desert = rec[q + 4]; L.forest = rec[q + 5]; L.farm = rec[q + 6]; L.snow = rec[q + 7]; L.volcano = rec[q + 8]; L.beach = rec[q + 9]; L.mesa = rec[q + 10]; L.canyon = rec[q + 11]; L.lava = rec[q + 12]; L.dune = rec[q + 13]; L.firm = rec[q + 14]; L.groomed = rec[q + 15]; L.worn = rec[q + REC - 2]; L.road = rec[q + REC - 1]; return net[o]; }, here = (x, z) => look((Math.round((z - z0) / CELL) + 1) * M + Math.round((x - x0) / CELL) + 1); // what is at the nearest point of the net
  const lean = (x, z) => { const o = (Math.round((z - z0) / CELL) + 1) * M + Math.round((x - x0) / CELL) + 1, i = o % M, j = (o / M) | 0; return Math.hypot(net[o + (i < M - 1 ? 1 : 0)] - net[o - 1], net[o + (j < M - 1 ? M : 0)] - net[o - M]) / (2 * CELL); };
  const n2 = N * N, pos = new Float32Array(n2 * 3), nor = new Int8Array(n2 * 4), bio = new Uint8Array(n2 * 4), tint = new Uint8Array(n2 * 4), seed = new Uint8Array(SIDE * SIDE * 4); let low = 1e9, high = -1e9, hasFarm = false;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, g = (j + 1) * M + i + 1, h = net[g], x = x0 + i * CELL, z = z0 + j * CELL, gx = (net[g - 1] - net[g + 1]) / (2 * CELL), gz = (net[g - M] - net[g + M]) / (2 * CELL), l = Math.hypot(gx, 1, gz), steep = Math.hypot(gx, gz);
    low = Math.min(low, h); high = Math.max(high, h); pos[o * 3] = x; pos[o * 3 + 1] = h; pos[o * 3 + 2] = z; nor[o * 4] = (gx / l) * 127; nor[o * 4 + 1] = 127 / l; nor[o * 4 + 2] = (gz / l) * 127;
    if (h < -15.5) { bio[o * 4 + 1] = 255; continue; }
    const W = L; look(g); if (W.farm >= 0.5) hasFarm = true; const worn = Math.max(W.worn, W.road === 1 ? 1 : 0), piste = W.groomed, dry = 1 - Math.max(W.desert, W.volcano, W.quarry), wide = W.beach * smooth(12, 5, h) * (1 - W.town) * (1 - W.airport); let rock = smooth(0.62, 1.02, steep) * (h > 0.4 ? 1 : 0) * (1 - piste), snow = Math.max(piste, Math.max(W.snow, smooth(96, 116, h) * (1 - W.volcano)) * smooth(1.05, 0.7, steep)) * (h > 1.5 ? 1 : 0);
    if (W.canyon > 0.35 && W.canyon < 0.97) rock = Math.max(rock, 0.8); if (W.mesa > 0.2 && W.mesa < 0.97) rock = Math.max(rock, 0.9); if (worn > 0.4 && steep < 1.1) rock *= 0.2; if (W.firm > 0.02) rock = 0;
    const bare = worn * (1 - W.firm) * (1 - piste); let dirt = Math.max(bare * (1 - snow * 0.75), W.quarry * smooth(0.75, 0.95, W.quarry), W.volcano, W.desert * (1 - W.dune)), sand = Math.max(1 - smooth(0.7, 2, h), wide > 0.35 ? wide : 0, W.desert * W.dune, W.firm); if (bare > 0.4) sand *= 0.35;
    bio[o * 4] = snow * 255; bio[o * 4 + 1] = clamp(sand, 0, 1) * 255; bio[o * 4 + 2] = clamp(dirt, 0, 1) * 255; bio[o * 4 + 3] = clamp(rock, 0, 1) * 255;
    tint[o * 4] = clamp(Math.max(W.desert, W.canyon) * (1 - snow), 0, 1) * 255; tint[o * 4 + 1] = clamp(W.volcano * 1.4 - 0.2, 0, 1) * (1 - smooth(0.25, 0.75, worn) * 0.76) * 255; const plough = W.farm * (1 - W.town) * (1 - W.snow) * smooth(0.55, 0.8, W.farm) * (worn > 0.3 ? 0 : 1) * smooth(0.45, 0.25, steep); tint[o * 4 + 2] = plough * 255; tint[o * 4 + 3] = W.airport > 0.9 && z > 822 && z < 874 && x > 700 ? 255 : clamp(W.firm, 0, 1) * 90; // 255: the apron of the airport. Up to 90: the packed sand of a sand jump
    if (i < SIDE && j < SIDE) { const s = (j * SIDE + i) * 4, F = plough > 0.5 ? field(x, z) : null, grow = dry * (1 - snow) * (1 - smooth(0.1, 0.5, worn)) * (1 - rock) * (sand > 0.35 ? 0 : 1) * smooth(0.8, 1.8, h) * (W.road ? 0 : 1) * (tint[o * 4 + 3] ? 0 : 1); seed[s] = grow * (F && F.crop === 2 ? 0 : 1) * 255; seed[s + 1] = F && F.crop === 1 ? 255 : 0; seed[s + 2] = F && F.crop === 3 ? 255 : 0; seed[s + 3] = W.town * 255; }
  }
  const plants = PLANTS.map(() => []), trunks = [], r = dice((a + 500) * 7919 + (b + 500) * 104729);
  const y0 = (x, z) => w.ground(x, z), add = (k, x, z, s, sink = 0, turn = r() * 6.283) => { const y = y0(x, z), l = plants[K[k]]; if (TRUNK[k]) trunks.push(x, z, y, TRUNK[k] * s, k.includes('rock') ? 0 : s > SMALL && !k.includes('cactus') ? 2 : 1, K[k] * 8192 + l.length / 5); l.push(x, y - sink, z, s, turn); };
  if (high > 0.5) {
    const near = w.jumps.filter((J) => { const end = J.gap + J.flat + Math.max(J.out + 45, RUNOUT.big), mid = (end - J.run - 45) / 2, far = (end + J.run + 45) / 2 + 14 + 68; return Math.hypot(J.x + J.c * mid - x0 - SPAN / 2, J.z + J.sn * mid - z0 - SPAN / 2) < far; });
    const S = 5.4, C = Math.round(SPAN / S);
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      const x = x0 + ((i + 0.12 + r() * 0.76) * SPAN) / C, z = z0 + ((j + 0.12 + r() * 0.76) * SPAN) / C, p = r(), size = 0.85 + r() * 0.5, n = w.roads.near(x, z, w.q), room = n ? n.d - n.R.half : 99; if (room < 3.4) continue;
      const h = here(x, z); if (h < 1.6 || L.worn > 0.2 || L.groomed > 0.1) continue; const steep = lean(x, z), thick = vn(x * 0.021 + 40, z * 0.021 + 70); if (steep > 0.75) continue; let kind = null, s = size, low2 = false;
      const { snow, desert, volcano, quarry, forest, farm, town, airport, beach, canyon, lava } = L;
      if (lava > 0 || canyon > 0.02 && canyon < 0.98) continue;
      if (snow > 0.5) { if (p < 0.34 * smooth(0.35, 0.6, thick) * smooth(150, 95, h)) kind = p * 100 % 1 < 0.5 ? 'firA' : 'firB'; else if (p > 0.985) { kind = 'rock'; s = 0.8 + size * 0.7; } }
      else if (volcano > 0.4) { if (p > 0.975) { kind = 'rock'; s = size * 1.1; } }
      else if (desert > 0.5) { if (p < 0.035) { kind = p < 0.014 ? 'cactusA' : p < 0.026 ? 'cactusB' : 'cactusC'; s = 0.9 + size * 0.3; } else if (p > 0.982) { kind = 'redrock'; s = 0.7 + size * 0.8; } }
      else if (quarry > 0.5) { if (p > 0.985) { kind = 'rock'; s = size; } }
      else if (airport > 0.4) continue;
      else if (beach > 0.4 && h < 9) { if (L.s < 24) continue; /* the strand is bare, for riding on */ if (p < 0.02) kind = 'palmA'; else if (p < 0.045) { kind = 'bush'; s = size * 0.8; low2 = true; } }
      else if (forest > 0.35) { if (p < 0.42 * smooth(0.28, 0.5, thick + (forest - 0.5) * 0.2)) { kind = p < 0.16 ? 'pineA' : p < 0.3 ? 'pineB' : p < 0.37 ? 'greenA' : 'tealA'; s = size * 1.15; } else if (p > 0.86) { kind = 'bush'; low2 = true; } }
      else if (town > 0.4) { if (p < 0.05) kind = p < 0.025 ? 'greenA' : 'greenB'; else if (p < 0.075) { kind = 'bush'; low2 = true; } }
      else if (farm > 0.55) { const F = field(x, z); if (F.edge < 5 && p < 0.1) kind = p < 0.05 ? 'greenB' : 'tealA'; }
      else if (p < 0.34 * smooth(0.5, 0.68, thick)) kind = p < 0.12 ? 'greenA' : p < 0.24 ? 'greenB' : 'tealA'; else if (p > 0.965) { kind = p > 0.99 ? 'rock' : 'bush'; low2 = kind === 'bush'; s = size * 0.9; }
      if (!kind || (/green|teal|pine|fir|palm/.test(kind) && (p * 7919) % 1 >= (kind.startsWith('fir') ? KEEP.snow : KEEP.tree)) || built(w, x, z, 2.6) || lane(w, x, z, 1, near)) continue; if (!low2 && room < 5) continue; if (TRUNK[kind] && !/rock|cactus/.test(kind)) s *= grown(size) / size; add(kind, x, z, s, kind.includes('rock') ? 0.3 : 0);
    }
    // Hedges round the fields, with gaps to ride through (only in squares that actually touch farmland)
    if (hasFarm) for (let j = 0; j < 44; j++) for (let i = 0; i < 44; i++) {
      const x = x0 + ((i + 0.5) * SPAN) / 44, z = z0 + ((j + 0.5) * SPAN) / 44, F = field(x, z); if (F.edge > 1.15) continue; const h = here(x, z); if (L.farm < 0.66 || L.town > 0.05 || L.snow > 0.2 || L.worn > 0.1 || h < 1.6) continue; if (F.along % 41 < 11 || r() < 0.12) continue; const n = w.roads.near(x, z, w.q); if (n && n.d < n.R.half + 3) continue; if (built(w, x, z, 1.5) || lane(w, x, z, 0, near)) continue; add(r() < 0.3 ? 'bushT' : 'bush', x + (r() - 0.5) * 0.6, z + (r() - 0.5) * 0.6, 0.72 + r() * 0.25, 0.1);
    }
    for (const Q of w.spots || []) if ((Q.k === 'copse' || Q.k === 'cacti') && Math.abs(Q.x - x0 - SPAN / 2) < 110 && Math.abs(Q.z - z0 - SPAN / 2) < 110) { // what a jump goes over: thick, all the way
      const q = dice(Math.round(Q.x * 3 + Q.z)), c = Math.cos(Q.h), s = Math.sin(Q.h), g = Q.k === 'copse' ? 4.4 : 5.2; for (let d = -Q.l / 2 + 2; d < Q.l / 2 - 1; d += g) for (let l = -Q.w / 2 + 2; l < Q.w / 2; l += g) { const x = Q.x + c * (d + q() * 2) - s * (l + q() * 2), z = Q.z + s * (d + q() * 2) + c * (l + q() * 2), t = q(), v = q(); if (x < x0 || x >= x0 + SPAN || z < z0 || z >= z0 + SPAN) continue; add(Q.k === 'copse' ? (t < 0.4 ? 'pineA' : t < 0.7 ? 'greenA' : 'tealA') : t < 0.6 ? 'cactusA' : 'cactusB', x, z, 0.8 + v * 0.25, 0, v * 6.28); }
    }
  }
  // Trunks sorted into small boxes, each a list to bump into, see TREE
  const boxes = Array.from({ length: 16 }, () => []), Q = SPAN / 4; for (let k = 0; k < trunks.length; k += TREE) { const x = trunks[k] - x0, z = trunks[k + 1] - z0, seen = new Set(); for (const e of [-3.6, 3.6]) for (const f of [-3.6, 3.6]) seen.add(clamp(Math.floor((z + f) / Q), 0, 3) * 4 + clamp(Math.floor((x + e) / Q), 0, 3)); for (const c of seen) for (let q = 0; q < TREE; q++) boxes[c].push(trunks[k + q]); }
  return { a, b, net, low, high, pos, nor, bio, tint, seed, plants: plants.map((l) => matrices(l)), trunks: boxes.map((l) => Float32Array.from(l)), roads: high > 0 ? roadCells(w, a, b, net) : null };
}
function matrices(l) { const n = l.length / 5, m = new Float32Array(n * 16); for (let i = 0; i < n; i++) { const [x, y, z, s, t] = l.slice(i * 5, i * 5 + 5), c = Math.cos(t) * s, d = Math.sin(t) * s; m.set([c, 0, -d, 0, 0, s, 0, 0, d, 0, c, 0, x, y, z, 1], i * 16); } return m; }

/* ---------- Roads ---------- */
// The triangles of the ground under a road, once more, each corner with how far it is from the middle of the road and how far along. So the road lies
// exactly on the ground, and where two roads meet the bigger one goes over the smaller.
export function roadCells(w, a, b, net) {
  const x0 = a * SPAN, z0 = b * SPAN, { roads } = w, pos = [], info = [], nor = [], seen = new Map(), ORDER = { street: 0, road: 1, runway: 2, motorway: 3 };
  const at = (r, i, j) => { // where a corner lies as seen from road r
    const k = r * 4000 + (j + 1) * 50 + i + 1; let q = seen.get(k); if (q !== undefined) return q; const x = x0 + i * CELL, z = z0 + j * CELL, R = roads.all[r], l = roads.map.get((Math.floor(x / roads.CELL) + 500) * 1000 + Math.floor(z / roads.CELL) + 500); let best = 1e9, s = -1; if (l) for (let e = 0; e < l.length; e += 2) if (l[e] === r) { const dx = x - R.x[l[e + 1]], dz = z - R.z[l[e + 1]], d = dx * dx + dz * dz; if (d < best) { best = d; s = l[e + 1]; } }
    if (s < 0) q = null; else { const dx = x - R.x[s], dz = z - R.z[s], al = dx * R.tx[s] + dz * R.tz[s]; q = [dz * R.tx[s] - dx * R.tz[s], s * GAP + al, R.bridge[s], (!R.loop && ((s === 0 && al < -0.5) || (s === R.n - 1 && al > 0.5))) ? Math.abs(al) : 0]; } seen.set(k, q); return q;
  };
  const list = new Set(); for (let j = 0; j < SIDE; j += 4) for (let i = 0; i < SIDE; i += 4) { const l = roads.map.get((Math.floor((x0 + i * CELL) / roads.CELL) + 500) * 1000 + Math.floor((z0 + j * CELL) / roads.CELL) + 500); if (l) for (let e = 0; e < l.length; e += 2) list.add(l[e]); } if (!list.size) return null;
  for (const r of [...list].filter((q) => roads.all[q].kind !== 'track').sort((p, q) => ORDER[roads.all[p].kind] - ORDER[roads.all[q].kind] || p - q)) {
    const R = roads.all[r], half = R.half + (R.kind === 'street' ? 3.4 : 0.6), look = LOOKS[R.kind], long = R.n * GAP;
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      const tri = (i + j) & 1 ? [[i, j, i, j + 1, i + 1, j], [i + 1, j, i, j + 1, i + 1, j + 1]] : [[i, j, i, j + 1, i + 1, j + 1], [i, j, i + 1, j + 1, i + 1, j]];
      for (const t of tri) {
        const p = [at(r, t[0], t[1]), at(r, t[2], t[3]), at(r, t[4], t[5])]; if (!p[0] || !p[1] || !p[2]) continue; const lo = Math.min(p[0][0], p[1][0], p[2][0]), hi = Math.max(p[0][0], p[1][0], p[2][0]); if (lo > half || hi < -half || hi - lo > 6 || (p[0][2] && p[1][2] && p[2][2]) || Math.min(p[0][3], p[1][3], p[2][3]) > 5) continue;
        for (let k = 0; k < 3; k++) { const gi = t[k * 2], gj = t[k * 2 + 1]; let s = p[k][1]; if (R.loop && s - p[0][1] > long / 2) s -= long; else if (R.loop && p[0][1] - s > long / 2) s += long; pos.push(x0 + gi * CELL, net[(gj + 1) * M + gi + 1], z0 + gj * CELL); info.push(p[k][0], s, KINDS[R.kind][0], look); const o = (gj + 1) * M + gi + 1, nx = (net[o - 1] - net[o + 1]) / (2 * CELL), nz = (net[o - M] - net[o + M]) / (2 * CELL), n = 127 / Math.hypot(nx, 1, nz); nor.push(nx * n, n, nz * n, 0); }
      }
    }
  }
  return pos.length ? { pos: Float32Array.from(pos), info: Float32Array.from(info), nor: Int8Array.from(nor) } : null;
}
