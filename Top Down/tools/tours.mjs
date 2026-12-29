// Works out how the riders on the island (src/explore/crew.js) get from each jump to the next, and writes it to src/explore/tours.js. Run it again
// after moving a jump, a building or a road: node tools/tours.mjs. It looks for the easiest way over the ground, round whatever stands on it.
import { writeFileSync } from 'node:fs';
import { World } from '../src/explore/world.js';
import { CREW } from '../src/explore/crew.js';
import { makeSquare, TREE } from '../src/explore/square.js';
import { SPAN } from '../src/explore/land.js';

const G = 5, w = new World(), trees = new Map(), hyp = Math.hypot, key = (a, b) => (a + 1000) * 4000 + b + 1000; // G: metres from one point of the search to the next
function trunks(x, z) { const a = Math.floor(x / SPAN), b = Math.floor(z / SPAN), k = key(a, b); let l = trees.get(k); if (!l) { l = makeSquare(w, a, b).trunks.flatMap((q) => [...q]); trees.set(k, l); } return l; }
// Is there something here you cannot ride through? spare: how much closer to it than usual will do
function solid(x, z, spare = 0) {
  for (const B of w.near48(x, z)) { const dx = x - B.x, dz = z - B.z, m = 5.5 - spare; if (Math.abs(dx * B.c + dz * B.sn) < B.l / 2 + m && Math.abs(dz * B.c - dx * B.sn) < B.w / 2 + m && !B.deck) return true; }
  const l = trunks(x, z); for (let i = 0; i < l.length; i += TREE) if (hyp(l[i] - x, l[i + 1] - z) - l[i + 3] < (l[i + 4] ? 2.6 : 4.6) - spare) return true; return false;
}
// How hard it is to ride here, 1 for easy. 0: not at all
const known = new Map(); function hard(a, b) {
  const k = key(a, b), was = known.get(k); if (was !== undefined) return was; const x = a * G, z = b * G, y = w.ground(x, z), n = w.roads.near(x, z, {}), deck = n && n.bridge && n.d < n.R.half - 1; let v = 1;
  const done = (q) => { known.set(k, q); return q; }; if (!deck && y < -1.1) return done(0); if (!deck && y < 0.2) v *= 6;
  if (solid(x, z)) return done(0);
  for (const J of w.jumps) { const dx = x - J.x, dz = z - J.z, d = dx * J.c + dz * J.sn, q = Math.abs(dz * J.c - dx * J.sn); if (d > -J.len - 3 && d < J.gap + J.flat + 12 && q < 15) return done(0); }
  for (const Y of w.garages) if (hyp(x - Y.px, z - Y.pz) < 9) v *= 3; // not through somebody's yard
  const l = trunks(x, z); for (let i = 0; i < l.length; i += TREE) { const d = hyp(l[i] - x, l[i + 1] - z) - l[i + 3]; if (d < 7) v *= 1.4; }
  if (!deck) { const e = 3, s = hyp(w.ground(x + e, z) - w.ground(x - e, z), w.ground(x, z + e) - w.ground(x, z - e)) / (2 * e); if (s > 0.75) return done(0); v *= 1 + 6 * Math.max(0, s - 0.16); }
  if (n && n.d < n.R.half && n.R.kind === 'motorway') v *= 2.2; else if (n && n.d < n.R.half) v *= 0.85; return done(v);
}
function route([x0, z0], [x1, z1]) {
  const s = [Math.round(x0 / G), Math.round(z0 / G)], e = [Math.round(x1 / G), Math.round(z1 / G)], cost = new Map([[key(...s), 0]]), from = new Map(), heap = [[0, ...s]], end = key(...e), far = (a, b) => hyp(a - e[0], b - e[1]);
  const push = (q) => { let i = heap.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
  while (heap.length) {
    const [, a, b] = pop(), k = key(a, b); if (k === end) break; const g = cost.get(k);
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = a + i, q = b + j, n = key(p, q), h = n === end ? 1 : hard(p, q); if (!h) continue; const c = g + hyp(i, j) * h; if (c < (cost.get(n) ?? 1e9) - 1e-9) { cost.set(n, c); from.set(n, [a, b]); push([c + far(p, q) * 0.85, p, q]); } }
  }
  if (!from.has(end)) return null; const way = [e]; while (key(...way[0]) !== key(...s)) way.unshift(from.get(key(...way[0]))); return way.map(([a, b]) => [a * G, b * G]);
}
// Straight on wherever that is no harder than the way round
function pull(way) {
  const price = (p, q) => { const d = hyp(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(d / 3)); let s = 0; for (let k = 0; k <= n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n; if (k && k < n && solid(x, z, 0.6)) return 1e9; let most = 0; for (const [i, j] of [[Math.floor(x / G), Math.floor(z / G)], [Math.ceil(x / G), Math.floor(z / G)], [Math.floor(x / G), Math.ceil(z / G)], [Math.ceil(x / G), Math.ceil(z / G)]]) { const h = hard(i, j); if (!h) return 1e9; most = Math.max(most, h); } s += most; } return (s / (n + 1)) * d; };
  const sum = [0]; for (let k = 1; k < way.length; k++) sum.push(sum[k - 1] + Math.min(price(way[k - 1], way[k]), G * 9)); const out = [way[0]]; let k = 0; while (k < way.length - 1) { let best = k + 1; for (let n = Math.min(way.length - 1, k + 50); n > k + 1; n--) { const v = price(way[k], way[n]); if (v < 1e8 && v <= (sum[n] - sum[k]) * 1.12) { best = n; break; } } out.push(way[best]); k = best; } return out;
}
// Corners rounded off as far as there is room, with a point every eight metres or so
function round(way) {
  const l = [way[0]]; for (let k = 1; k < way.length - 1; k++) {
    const [ax, az] = way[k - 1], [bx, bz] = way[k], [cx, cz] = way[k + 1], p = hyp(ax - bx, az - bz), q = hyp(cx - bx, cz - bz); let t = Math.min(26, p / 2, q / 2), best = [way[k]];
    for (; t > 1.5; t *= 0.7) { const curve = []; let free = true; for (let i = 0; i <= 8 && free; i++) { const u = i / 8, m = (1 - u) ** 2 * (t / p), n = u ** 2 * (t / q), x = bx + (ax - bx) * m + (cx - bx) * n, z = bz + (az - bz) * m + (cz - bz) * n; if (solid(x, z, 1) || !hard(Math.round(x / G), Math.round(z / G))) free = false; curve.push([x, z]); } if (free) { best = curve; break; } } l.push(...best);
  } l.push(way.at(-1));
  const step = 8, out = [l[0]]; let left = step; for (let k = 1; k < l.length; k++) { let [ax, az] = l[k - 1]; const [bx, bz] = l[k]; let d = hyp(bx - ax, bz - az); while (d > left) { ax += ((bx - ax) * left) / d; az += ((bz - az) * left) / d; d -= left; left = step; out.push([ax, az]); } left -= d; } out.push(l.at(-1)); return out.map(([x, z]) => [Math.round(x), Math.round(z)]);
}

const on = (J, d, a = 0) => [J.x + J.c * d - J.sn * a, J.z + J.sn * d + J.c * a], lines = [];
for (const P of CREW) {
  const jumps = P.tour.map((id) => { if (Array.isArray(id)) return { name: `the open ground at ${id}`, open: id, run: 0, gap: 0 }; const J = w.jumps.find((q) => q.id === id); if (!J) throw new Error(`no jump called ${id}`); return J; }); let all = 0; const legs = jumps.map((J, k) => {
    const L = jumps[(k + jumps.length - 1) % jumps.length], out = L.open ? 0 : L.gap + L.flat + (L.hk ? L.hk / L.q + 12 : 0) + 34, start = J.open ? 0 : -(J.run - 4); // from past the landing of the one before, to the start of this run-up, from behind if there is room
    const back = J.open ? 0 : [30, 22, 14].find((q) => { for (let d = 0; d <= q; d += 2) { const [x, z] = on(J, start - d), h = hard(Math.round(x / G), Math.round(z / G)); if (!h || h > 3 || solid(x, z)) return false; } return true; }) || 0, to = J.open || on(J, start - back), away = L.open || on(L, out), way = route(away, to); if (!way) throw new Error(`no way from ${L.name} to ${J.name}`);
    const path = round([away, ...pull(way).slice(1, -1), to, ...(back ? [on(J, start - 4)] : [])]); let long = 0; for (let i = 1; i < path.length; i++) long += hyp(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); all += long + J.run + J.gap; for (let i = 1; i < path.length - 1; i++) if (solid(...path[i], 1.6)) console.log(`   something in the way at ${path[i]}`); console.log(`${P.id}: ${L.name} to ${J.name}, ${Math.round(long)} m${back || J.open ? '' : ', from the side'}`); return path;
  });
  console.log(`${P.id}: ${(all / 1000).toFixed(1)} km round\n`); lines.push(`  ${P.id}: [\n${legs.map((l) => `    [${l.flat().join(',')}],`).join('\n')}\n  ],`);
}
writeFileSync(new URL('../src/explore/tours.js', import.meta.url), `// Made by tools/tours.mjs, which says how. For each lot of riders, the way to each of their jumps from the one before: x, z, x, z and so on\nexport const TOURS = {\n${lines.join('\n')}\n};\n`);
