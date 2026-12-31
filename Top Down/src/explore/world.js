// The whole island as something to ride on: the land with its roads, the big jumps worked out, the small mounds, the buildings, and what is
// under a car at any place and height. Pure logic, no drawing. The ground you ride on is the same net of triangles that is drawn.
import { CELL, SIDE, SPAN, HALF, W, raw, coast, lifted, STRAND, DUNES, Roads, KINDS, RIVER, CANYON, CRATER, SKI, PIPE, PLACES, smooth, lerp, clamp, dice, vn, riverAway, canyonAway } from './land.js';
import { GARAGES, JUMPS, THINGS, YARD } from './jumps.js';
import { mound } from '../bmx.js';

const RAD = Math.PI / 180, N = SIDE + 1, HASH = 48, FALL = 12; // FALL: half of gravity, for how far something drops in a time
export const STEP = 1.15; // a car gets up on anything no higher than this
export const RAMP = 9.75; // half as wide as a ramp (19.5 m full width)
// The sand jumps on the strand. rows: how far inland each row lies, and which way round the island it runs. sets: what stands in a row, and how big.
// room: how many metres of bare sand between one set and the next, at least and at most
export const SAND = { lift: 2.2, rows: [[40, 1], [6, -1], [-28, 1]], room: [55, 130], sets: [[['table'], 1.25], [['double', 'double'], 1.1], [['roll', 'roll', 'roll', 'roll'], 1.3], [['table', 'roll', 'roll', 'table'], 1], [['triple'], 1.2], [['whoops', 'table'], 1.1], [['low', 'low', 'low'], 1.3], [['double'], 1.25], [['roll', 'roll', 'table'], 1.1], [['table', 'table'], 1], [['table'], 1.6]] };
// Four wide, gentle dirt trails climbing out of Red Canyon onto the desert rim (from [x0, z0] on the floor to [x1, z1] at the top)
export const CANYON_EXITS = [
  { id: 'canyon-nw', name: 'Way Up ↑', from: [845, -530], to: [720, -530], w: 12 },
  { id: 'canyon-ne', name: 'Way Up ↑', from: [900, -410], to: [1025, -465], w: 12 },
  { id: 'canyon-me', name: 'Way Up ↑', from: [898, 108], to: [1060, 92], w: 12 },
  { id: 'canyon-sw', name: 'Way Up ↑', from: [1065, 360], to: [965, 515], w: 12 },
];
const key = (x, z, s) => (Math.floor(x / s) + 400) * 1000 + Math.floor(z / s) + 400;
const smax = (a, b, k) => (a + b + Math.sqrt((a - b) * (a - b) + k * k)) / 2;
const file = (map, o, x, z, r, s) => { for (let a = Math.floor((x - r) / s); a <= Math.floor((x + r) / s); a++) for (let b = Math.floor((z - r) / s); b <= Math.floor((z + r) / s); b++) { const k = (a + 400) * 1000 + b + 400, l = map.get(k); if (l) l.push(o); else map.set(k, [o]); } };
const NONE = [];

// Leave the lip at speed v, and this is how high you are after d metres
export const flight = (J, v, d) => J.lipY + J.s * d - (FALL * d * d) / (v * v);
// The speed that comes down to height y after d metres
export const paceFor = (J, d, y) => { const up = J.lipY + J.s * d - y; return up > 0 ? Math.sqrt((FALL * d * d) / up) : Infinity; };

export class World {
  constructor() {
    this.roads = new Roads(); this.strips = new Map(); this.solids = new Map(); this.blocks = []; this.heaps = new Map(); this.outs = new Map(); this.down = new Map(); this.mounds = []; this.nets = new Map(); this.q = {};
    this.jumps = JUMPS.filter((J) => !J.strand).map((J, n) => this.solve(J, n)); for (const J of this.jumps) this.furnish(J);
    this.build(); this.garages = []; this.workshops(); this.scatterMounds();
    for (const o of JUMPS.filter((J) => J.strand)) { const J = this.solve(o, this.jumps.length); this.jumps.push(J); this.furnish(J); } this.sandJumps(); // the strand last of all, so that nothing inland had to make room for it: they are the last in the list
    this.canyonWork(); // canyon floor jumps and gentle exit trails back up to the rim
    this.pads = this.jumps.flatMap((J) => (J.boost || []).map((d) => ({ x: J.x - J.c * d, z: J.z - J.sn * d, h: J.h, J })));
  }

  /* ---------- The height of the ground ---------- */
  // Land and roads, but none of the jumps
  base(x, z) {
    let h = raw(x, z); const n = this.roads.near(x, z, this.q); if (!n) return h;
    if (n.bridge) return n.d < n.R.half + 3 ? Math.min(h, n.y - 0.3) : h;
    const inner = n.R.half + 2.6, reach = clamp(5 + Math.abs(h - n.y) * 1.8, 7, 22); return lerp(h, n.y, 1 - smooth(inner, inner + reach, n.d));
  }
  height(x, z) {
    let h = raw(x, z); const l = this.strips.get(key(x, z, HASH)); let on = 0, firm = 0;
    if (l) for (let k = 0; k < l.length; k++) {
      const S = l[k], dx = x - S.x, dz = z - S.z, d = dx * S.c + dz * S.sn, a = Math.abs(dz * S.c - dx * S.sn); if (d < S.d0 - S.e || d > S.d1 + S.e) continue;
      if (S.cut) { if (d > S.d0 && d < S.d1) { const top = S.y(d) + Math.max(0, a - S.w) * 0.9; if (h > top) h = top; } continue; }
      const y = S.y(clamp(d, S.d0, S.d1)), b = clamp(4 + Math.abs(h - y) * 1.6, 6, 32); if (a > S.w + b) continue;
      const w = (1 - smooth(S.w, S.w + b, a)) * smooth(S.d0 - S.e, S.d0, d) * (1 - smooth(S.d1, S.d1 + S.e, d)); h = lerp(h, y, w); if (S.dirt && w > on) on = w * (a < S.w + 1.5 ? 1 : 0); if (S.sand) firm = Math.max(firm, w);
    }
    const m = this.heaps.get(key(x, z, HASH));
    if (m) for (let k = 0; k < m.length; k++) {
      const Q = m[k], dx = x - Q.x, dz = z - Q.z, d = dx * Q.c + dz * Q.sn, a = dz * Q.c - dx * Q.sn, e = Math.max(-d - 8, d - Q.M.len - 8, Math.abs(a) - 14, 0); if (e > 12) continue;
      const w = 1 - smooth(0, 12, e), side = 1 - smooth(Q.w, Q.w + Q.fall, Math.abs(a)); h = lerp(h, Q.y + Q.gd * d + Q.gl * a + Q.M.y(d) * side, w); if (Q.sand) firm = Math.max(firm, w * side * Math.min(1, Q.M.y(d) / (0.3 * Q.M.high))); else if (side > 0.4 && d > -14 && d < Q.M.len + 14) on = Math.max(on, 0.9);
    }
    this.worn = on; this.firm = firm; // worn: 1 where the ground has been levelled and ridden bare. firm: 1 on a sand jump and on the run-up and landing of a jump on the strand, which are of darker, packed sand and not of earth
    const n = this.roads.near(x, z, this.q); this.road = n && n.d < n.R.half + 0.5 && !n.bridge ? n.R.kind : ''; this.kerb = !!n && !n.bridge && n.d < n.R.half + (n.R.kind === 'street' ? 4.8 : 1.4); if (!n) return h;
    if (n.bridge) return n.d < n.R.half + 3 ? Math.min(h, n.y - 0.3) : h;
    const inner = n.R.half + 2.6, reach = clamp(5 + Math.abs(h - n.y) * 1.8, 7, 22); return lerp(h, n.y, 1 - smooth(inner, inner + reach, n.d));
  }

  /* ---------- Working out a jump ---------- */
  solve(o, n) {
    const h = o.deg * RAD, c = Math.cos(h), sn = Math.sin(h), G = o.gap, J = { hk: 7, flat: 3, run: 100, out: 50, ...o, n, h, c, sn, x: o.at[0] - (c * G) / 2, z: o.at[1] - (sn * G) / 2 }, at = (d) => this.base(J.x + c * d, J.z + sn * d);
    J.q ??= clamp(J.s * 0.8, 0.3, 0.58); const deck = J.pier ? 5.2 : 0;
    const line = (lo, hi) => { const M = Math.round((hi - lo) / 4), y = Float32Array.from({ length: M + 1 }, (_, k) => (J.pier ? Math.max(deck, at(lo + k * 4)) : at(lo + k * 4))); for (let pass = 0; pass < 2; pass++) { const was = y.slice(); for (let k = 0; k <= M; k++) { let s = 0, t = 0; const r = Math.min(4, k, M - k); for (let j = -r; j <= r; j++) { s += was[k + j]; t++; } y[k] = s / t; } } return (d) => { const f = clamp((d - lo) / 4, 0, M - 1e-4), k = Math.floor(f); return y[k] + (y[k + 1] - y[k]) * (f - k); }; };
    const rough = line(-J.run - 40, 0), y0 = rough(-J.run), y1 = at(0), up = J.glide ? (d) => { const t = clamp((d + J.run) / J.run, 0, 1); return y0 + (y1 - y0) * (y1 < y0 ? 1 - (1 - t) ** 1.5 : t ** 1.15); } : rough, L = J.len, foot = up(-L), p0 = clamp((foot - up(-L - 10)) / 10, -0.8, 0.8), cl = L * 0.6; // p0: how the ground slopes where the ramp begins
    J.foot = foot; J.top = (d) => { const u = clamp(d + L, 0, L); return foot + p0 * u + (J.s - p0) * (u < cl ? (u * u) / (2 * cl) : u - cl / 2); }; J.lipY = J.top(0);
    const down = line(G - 24, G + J.flat + J.out + 60), ground = down(G + 4); J.up = up; J.down = down;
    if (J.roof && J.pier) J.kneeY = J.roof; else if (J.roof) J.kneeY = ground + J.roof; else if (J.id === 'table') J.kneeY = at(G + 10); else J.kneeY = down(G) + J.hk;
    J.least = paceFor(J, G, J.kneeY); J.most = J.try === 3 ? paceFor(J, G + J.flat, J.kneeY) : Infinity; J.right = J.try === 3 ? (J.least + J.most) / 2 : paceFor(J, G + 9, J.kneeY - 0.8);
    // The ground: the run-up, room for the flight, and the landing hill
    const strip = (d0, d1, w, e, y, extra) => { const S = { x: J.x, z: J.z, c, sn, d0, d1, w, e, y, ...extra }, mid = (d0 + d1) / 2; file(this.strips, S, J.x + c * mid, J.z + sn * mid, Math.hypot((d1 - d0) / 2 + e, w + 34), HASH); return S; };
    const solid = Array.isArray(J.over), wide = solid ? Math.max(...J.over.map(([k]) => THINGS[k].w)) / 2 + 3 : 0;
    strip(0.2, G, J.intoPipe ? 6 : 19, 0, (d) => flight(J, J.least, d) - 4.5, { cut: true });
    if (solid) strip(1, G - 2, wide, 6, (d) => lerp(up(0), down(G), smooth(0, G, d)));
    if (J.pier) strip(4 - J.pier, 2, 12.5, 0, (d) => lerp(deck + 1, deck - 1.3, smooth(4 - J.pier, 20 - J.pier, d)), { cut: true }); // no dune comes up through the boards
    if (!J.pier) strip(-J.run, 1, J.intoPipe ? 9 : 13.5, J.id === 'hot' || J.id === 'ski' ? 30 : 16, up, { dirt: J.piste ? 0 : 1, sand: J.strand });
    if (!J.roof && J.id !== 'table' && !J.intoPipe) {
      const hk = J.hk, knee = J.kneeY, r = 9, foot2 = G + J.flat; strip(G - (J.id === 'hot' ? 4 : hk ? 11 : 4), G + J.flat + (hk ? hk / J.q + 12 : 0) + J.out, 16.5, J.id === 'hot' ? 5 : 18, (d) => { const g = down(d); if (!hk) return g; if (d < G) return lerp(Math.min(g, knee), knee, smooth(G - (J.id === 'hot' ? 4 : 10), G, d)); const e = d - foot2, y = e < 0 ? knee : e < r ? knee - (J.q * e * e) / (2 * r) : knee - J.q * (e - r / 2); return smax(g, y, 1.2) - 0.3; }, { dirt: J.piste ? 0 : 1, sand: J.strand });
    }
    { const e = -(J.pier ? J.pier + 6 : Math.min(J.run - 6, L + 52)), a = c >= 0 ? -18.5 : 18.5; J.board = { x: J.x + c * e - sn * a, z: J.z + sn * e + c * a }; } // where its name stands
    // The ramp itself, and a building or a boat to land on
    this.block({ k: 'ramp', x: J.x - (c * L) / 2, z: J.z - (sn * L) / 2, h, l: L, w: J.intoPipe ? 13 : RAMP * 2, y0: Math.min(foot, up(0)) - 1, top: (d) => J.top(d - L / 2), J });
    if (J.roof) this.block({ k: J.pier ? 'ferry' : 'store', x: J.x + c * (G + J.flat / 2), z: J.z + sn * (G + J.flat / 2), h, l: J.flat, w: 36, y0: J.pier ? -1 : ground - 0.5, y1: J.kneeY, J });
    if (J.pier) this.block({ k: 'pier', x: J.x - c * (J.pier / 2 - 1), z: J.z - sn * (J.pier / 2 - 1), h, l: J.pier, w: 22.5, y0: 4.2, y1: deck, deck: true, J });
    return J;
  }
  // What stands in the gap
  furnish(J) {
    if (!Array.isArray(J.over)) return; const r = dice(J.n * 77 + 5);
    for (const [k, n] of J.over) {
      const D = THINGS[k], row = D.row || 0, long = D.l + row * (n - 1), room = J.gap - 13, from = 3 + Math.max(0, (room - long) / 2) + D.l / 2;
      for (let i = 0; i < n; i++) { const d = from + i * row, y = this.height(J.x + J.c * d, J.z + J.sn * d); this.thing(k, J.x + J.c * d, J.z + J.sn * d, J.h, y, { J, i, v: r() }); }
    }
  }

  /* ---------- Things that stand on it ---------- */
  // A solid with a top you can land on. h: which way its length goes. l, w: length and width. y0, y1: from and to how high. top(d, l): if it is not flat
  block(o) {
    const B = { v: 0, ...o, c: Math.cos(o.h), sn: Math.sin(o.h) }; B.top ||= () => B.y1; B.y1 ??= Math.max(B.top(-B.l / 2, 0), B.top(B.l / 2, 0)); // y1: its highest place
    B.S = { x: B.x, z: B.z, w: B.l, d: B.w, c: B.c, s: -B.sn }; // as shape.js likes it
    B.n = this.blocks.length; this.blocks.push(B); file(this.solids, B, B.x, B.z, Math.hypot(B.l, B.w) / 2 + 4, HASH); return B;
  }
  thing(k, x, z, h, y, extra = {}) {
    const D = THINGS[k], o = { k, x, z, h, l: D.l, w: D.w, y0: y - 0.5, y1: y + D.h, ...extra }, g = y;
    if (k === 'barn') { const e = 5.4; o.top = (d) => g + e + (D.h - e) * (1 - Math.abs(d) / (D.l / 2)); o.y1 = g + D.h; } // the ridge lies across: a barn is a ramp too, if you come down on it
    if (k === 'chalet') { const e = 3; o.top = (d, l) => g + e + (D.h - e) * (1 - Math.abs(l) / (D.w / 2)); }
    if (k === 'hangar') o.top = (d, l) => g + 5 + (D.h - 5) * Math.sqrt(Math.max(0, 1 - (l / (D.w / 2)) ** 2));
    if (k === 'church') { this.block({ ...o, k: 'tower', x: x + Math.cos(h) * 13, z: z + Math.sin(h) * 13, l: 9, w: 9, y1: y + D.tower }); o.l = 27; o.x = x - Math.cos(h) * 5; o.z = z - Math.sin(h) * 5; o.w = 13; o.top = (d, l) => g + 6 + (D.h - 6) * (1 - Math.abs(l) / 6.5); }
    if (k === 'jet') { this.block({ ...o, k: 'jet', l: 5.6, w: D.w, y0: y + 1.2, y1: y + 6.6 }); this.block({ ...o, k: 'wing', l: D.l, w: 8, y0: y + 2, y1: y + 3.2 }); const s = D.w / 2 - 3; this.block({ ...o, k: 'tail', x: x + Math.sin(h) * s, z: z - Math.cos(h) * s, l: 1.2, w: 6, y0: y + 5, y1: y + D.tail }); return null; }
    if (k === 'pitch') { for (const e of [-1, 1]) { const b = (D.l / 2 - 4) * e; this.block({ ...o, k: 'stand', x: x + Math.cos(h) * b, z: z + Math.sin(h) * b, l: 8, w: D.w * 0.8, turn: e, top: (d) => y + 1.5 + (D.h - 1.5) * clamp(0.5 + (d * e) / 8, 0, 1), y1: y + D.h }); } this.spots ||= []; this.spots.push({ k: 'pitch', x, z, h, y, l: D.l - 18, w: D.w }); return null; }
    if (k === 'copse' || k === 'cacti') { (this.spots ||= []).push({ k, x, z, h, y, l: D.l, w: D.w }); return null; }
    return this.block(o);
  }
  // Is it in the way after a named jump: straight on from where you come down? r: how big it is
  ahead(x, z, r, far = 300) { for (const J of this.jumps) { const dx = x - J.x, dz = z - J.z, d = dx * J.c + dz * J.sn; if (d > J.gap && d < J.gap + J.flat + far + r && Math.abs(dz * J.c - dx * J.sn) < 19 + r) return true; } return false; }
  // And after a small one, which starts here and is this long
  blocked(x, z, c, sn, long) { for (const B of this.blocks) { const dx = B.x - x, dz = B.z - z, d = dx * c + dz * sn, r = Math.hypot(B.l, B.w) / 2; if (d > -r && d < long + 80 + r && Math.abs(dz * c - dx * sn) < 10 + r) return true; } return false; }
  // Is there room here for something this big, clear of jumps, roads and other buildings?
  clear(x, z, r, road = 6) {
    const n = this.roads.near(x, z, this.q); if (n && n.d < n.R.half + r + road) return false;
    if (Math.abs(x - SKI.x) < SKI.w + SKI.berm + 10 + r && z > SKI.z0 - 8 - r && z < SKI.z1 + 20 + r) return false;
    if (Math.abs(x - PIPE.x) < PIPE.deck + 8 + r && z > PIPE.z0 - 16 - r && z < PIPE.z1 + 24 + r) return false;
    for (const J of this.jumps) { const dx = x - J.x, dz = z - J.z, d = dx * J.c + dz * J.sn, a = Math.abs(dz * J.c - dx * J.sn); if (d > -J.run - 40 - r && d < J.gap + J.flat + J.out + 50 + r && a < 17.5 + r) return false; }
    if (this.garages) for (const G of this.garages) if (Math.hypot(G.px - x, G.pz + 4 - z) < 15 + r) return false;
    for (const B of this.solids.get(key(x, z, HASH)) || NONE) if (Math.hypot(B.x - x, B.z - z) < Math.hypot(B.l, B.w) / 2 + r) return false; return true;
  }
  build() {
    const r = dice(31), put = (k, x, z, h, l, w, ht, o = {}) => { const y = this.height(x, z); return this.block({ k, x, z, h, l, w, y0: y - 1, y1: y + ht, v: r(), ...o }); };
    // Shops along the north and the south side of every block of the town, with a yard in the middle to ride through
    const X = [-210, -70, 70, 210], Z = [290, 380, 470]; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) for (const e of [0, 1]) {
      const z = e ? Z[b + 1] - 18 : Z[b] + 18, x1 = X[a + 1] - 10; let x = X[a] + 10; while (x < x1 - 9) { let w = 11 + Math.floor(r() * 4) * 3; if (x + w > x1 - 9) w = x1 - x; if (r() < 0.12) { x += 9; continue; } if (this.free(x + w / 2, z, w / 2 + 1, 8)) put('shop', x + w / 2, z, e ? Math.PI / 2 : -Math.PI / 2, 15, w - 0.4, 5 + Math.floor(r() * 3) * 1.6, { row: true }); x += w; }
    }
    // Houses round the edge of the town and here and there in the country, each facing the nearest road
    const house = (x, z, kind = 'house') => { const n = this.roads.near(x, z, {}), h = n ? Math.atan2(n.R.z[n.i] - z, n.R.x[n.i] - x) : r() * 6.28; const y = this.height(x, z); return this.block({ k: kind, x, z, h, l: 11, w: 14, y0: y - 1, v: r(), top: (d) => y + 4.4 + 3.4 * (1 - Math.abs(d) / 5.5), y1: y + 7.8 }); };
    for (let k = 0, n = 0; k < 900 && n < 46; k++) { const p = PLACES[0], a = r() * 6.283, d = 0.72 + r() * 0.5, x = p.x + Math.cos(a) * p.a * d, z = p.z + Math.sin(a) * p.b * d; if (this.slope(x, z) < 0.12 && raw(x, z) > 3 && this.clear(x, z, 13, 4) && !this.ahead(x, z, 9)) { house(x, z); n++; } }
    for (const [x, z] of [[165, -60], [-150, -250], [480, -420], [470, 150], [-480, 480], [-780, -90], [-560, -480], [120, 780], [-60, 800], [400, 840], [-820, 700]]) { let done = false; for (let k = 0; k < 60 && !done; k++) { const px = x + (r() - 0.5) * k * 3, pz = z + (r() - 0.5) * k * 3; if (raw(px, pz) > 2.5 && this.slope(px, pz) < 0.2 && this.clear(px, pz, 15, 4) && !this.ahead(px, pz, 9)) { house(px, pz); done = true; } } }
    for (const [x, z] of [[-120, -560], [240, -560], [470, -700], [-380, -700], [560, -760], [-640, -760], [60, -700]]) { let done = false; for (let k = 0; k < 90 && !done; k++) { const px = x + (r() - 0.5) * k * 3, pz = z + (r() - 0.5) * k * 3; if (this.slope(px, pz) < 0.3 && this.clear(px, pz, 14, 4) && !this.ahead(px, pz, 9)) { this.thing('chalet', px, pz, r() * 6.28, this.height(px, pz), { v: r() }); done = true; } } }
    // The airport: a terminal, a tower, and planes at their stands
    put('terminal', 860, 790, 0, 120, 18, 9); put('control', 975, 792, 0, 9, 9, 24); for (const x of [780, 840, 900]) this.thing('jet', x, 836, Math.PI / 2 + Math.PI, this.height(x, 836), { v: r() });
    for (const [k, x, z, h] of [['windmill', 455, -330, 0.4], ['windmill', -340, -330, 1.1], ['barn', 130, -330, 0.5], ['barn', -90, 90, 1.9], ['barn', 420, -70, 2.4], ['digger', -1090, 380, 0.7], ['digger', -1150, 430, 2.2], ['digger', -800, 400, 1.2]]) { const v = r(), big = Math.hypot(THINGS[k].l, THINGS[k].w) / 2; for (let q = 0; q < 40; q++) { const a = q * 2.4, d = q * 5, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!this.free(X, Z, THINGS[k].l / 2, THINGS[k].w / 2) || this.ahead(X, Z, big) || (q && !this.clear(X, Z, big, 4))) continue; this.thing(k, X, Z, h, this.height(X, Z), { v }); break; } } // the nearest place that is not in the way after a jump
  }
  // The garages. Each gets a level yard of bare earth, out as far as the road
  workshops() {
    const D = THINGS.garage; for (const [name, ax, az] of GARAGES) {
      let best = null, least = 1e9; for (let k = 0; k < 900; k++) {
        const a = k * 2.39996, far = 6 * Math.sqrt(k), x = ax + Math.cos(a) * far, z = az + Math.sin(a) * far, px = z + YARD.ahead, n = this.roads.near(x, px, this.q), room = n ? n.d - n.R.half : 99, south = n ? n.R.z[n.i] > px : false; if (!n || room < 6 || room > 34 || n.R.kind === 'runway' || n.bridge) continue;
        const cost = far + room * 1.5 + (south ? 0 : 45) + (n.R.kind === 'motorway' ? 60 : 0); if (cost >= least) continue; const h = [[0, 0], [-8, -4], [8, -4], [-7, 5], [7, 5], [0, 12], [-6, 17], [6, 17], [0, 22]].map(([i, j]) => this.base(x + i, z + j)), lo = Math.min(...h), hi = Math.max(...h);
        if (lo < 2.5 || hi - lo > 2.4 || W.lava || !this.clear(x, z, 10, 2) || !this.clear(x, px + 4, 7, -5) || this.ahead(x, z, 9, 170) || this.ahead(x, px, 6, 170)) continue; const y = this.base(x, px); if ([[-7, 7], [7, 7], [-7, 12], [7, 12], [-7, 17], [7, 17]].some(([i, j]) => Math.abs(this.base(x + i, z + j) - y) > 0.55)) continue; least = cost; best = { x, z, y };
      }
      if (!best) continue; const { x, z, y } = best, G = { garage: true, id: name, name, x, z, y, h: Math.PI / 2, px: x, pz: z + YARD.ahead }; this.garages.push(G); file(this.strips, { x, z, c: 0, sn: 1, d0: -7, d1: 21, w: 12, e: 10, y: () => y, dirt: 1 }, x, z + 6, 60, HASH); this.thing('garage', x, z, G.h, y, { G, v: this.garages.length * 0.137 });
    }
  }
  // The same as clear(), for a box that may stand close to a street
  free(x, z, a, b) { for (const J of this.jumps) for (const [i, k] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const dx = x + a * i - J.x, dz = z + b * k - J.z, d = dx * J.c + dz * J.sn, l = Math.abs(dz * J.c - dx * J.sn); if (d > -J.run - 10 && d < J.gap + J.flat + J.out + 20 && l < 18) return false; } return true; }
  slope(x, z) { const e = 5; return Math.hypot(this.base(x + e, z) - this.base(x - e, z), this.base(x, z + e) - this.base(x, z - e)) / (2 * e); }

  /* ---------- Small jumps, everywhere ---------- */
  // x, z: the middle of its foot. Each lies on a patch of its own, level or on a gentle hill
  heap(x, z, h, kind, size, lift = 1) {
    const M = mound(kind, size, lift), c = Math.cos(h), sn = Math.sin(h), mid = M.len / 2, X = x + c * mid, Z = z + sn * mid, e = mid * 0.8, gd = clamp((this.base(X + c * e, Z + sn * e) - this.base(X - c * e, Z - sn * e)) / (2 * e), -0.3, 0.3), gl = clamp((this.base(X - sn * 10, Z + c * 10) - this.base(X + sn * 10, Z - c * 10)) / 20, -0.25, 0.25), y = (this.base(X, Z) + this.base(x, z) + this.base(X + c * mid, Z + sn * mid)) / 3 - gd * mid;
    const Q = { x, z, h, c, sn, kind, size, M, w: lift > 1 ? 9.75 : 8.25, fall: lift > 1 ? Math.min(17, 3 + M.high * 1.4) : 3 + M.high * 2, y, gd, gl }; this.mounds.push(Q); file(this.heaps, Q, X, Z, Math.hypot(mid + 20, 32), HASH); file(this.outs, Q, x + c * (M.len + 30), z + sn * (M.len + 30), 34, HASH); return Q;
  }
  scatterMounds() {
    // The quarry's own motocross track: rows of them, side by side
    const rows = [[-1080, 205, 0, ['table', 'double', 'table'], 1], [-1060, 238, 0, ['roll', 'roll', 'roll', 'roll', 'triple'], 1], [-880, 372, 0, ['whoops', 'table'], 1.1], [-900, 410, 0, ['double', 'triple'], 1.15], [-760, 455, 180, ['table', 'roll', 'roll', 'table'], 1]];
    for (const [x, z, deg, kinds, size] of rows) { const h = deg * RAD; let d = 0; for (const k of kinds) { this.heap(x + Math.cos(h) * d, z + Math.sin(h) * d, h, k, size); d += mound(k, size).len + (k === 'roll' ? 0 : 15 * size); } }
    const once = (x, z) => { const d = (x + 790) * 0.5 + (z - 1000.1) * 0.866, a = Math.abs((z - 1000.1) * 0.5 - (x + 790) * 0.866); return d > -236 && d < 0 && a < 19; }; // the run-up of The Channel as it lay before the strand was added: they keep off it still, so that every one of them is where it was
    const r = dice(2025), KIND = ['table', 'table', 'double', 'double', 'triple', 'roll', 'low', 'whoops'], spots = this.mounds.map((Q) => [Q.x + Q.c * Q.M.len / 2, Q.z + Q.sn * Q.M.len / 2, Q.M.len / 2]);
    for (let k = 0; k < 5200 && this.mounds.length < 330; k++) {
      const x = (r() * 2 - 1) * 1350, z = (r() * 2 - 1) * 1200, h = Math.floor(r() * 24) * 15 * RAD, kind = KIND[Math.floor(r() * KIND.length)], size = [0.8, 1, 1, 1.3, 1.6][Math.floor(r() * 5)], more = kind === 'roll' ? 3 : r() < 0.45 ? 2 : 1, M = mound(kind, size), gap = kind === 'roll' || kind === 'whoops' ? 0 : 15 * size, long = (M.len + gap) * more, c = Math.cos(h), sn = Math.sin(h), mx = x + (c * long) / 2, mz = z + (sn * long) / 2;
      const s = raw(mx, mz); if (s < 3.4 || W.s < 70 || W.town > 0.3 || W.airport > 0.3 || W.lava || W.canyon || W.mesa || W.quarry > 0.5 || W.groomed > 0.05) continue; if (spots.some(([a, b, q]) => (a - mx) ** 2 + (b - mz) ** 2 < (q + long / 2 + 16) ** 2)) continue;
      let ok = true, lo = 1e9, hi = -1e9; for (let d = -14; d <= long + 14 && ok; d += 9) for (const a of [-13, 0, 13]) { const px = x + c * d - sn * a, pz = z + sn * d + c * a, y = this.base(px, pz) - lifted(W.s); if (a === 0) { lo = Math.min(lo, y); hi = Math.max(hi, y); } if (y < 2 || W.canyon || W.mesa || !this.clear(px, pz, 6, 14) || once(px, pz)) { ok = false; break; } } if (!ok || (hi - lo) / long > 0.3 || this.blocked(x, z, c, sn, long)) continue;
      for (let i = 0; i < more; i++) this.heap(x + c * i * (M.len + gap), z + sn * i * (M.len + gap), h, kind, size); spots.push([mx, mz, long / 2]);
    }
  }

  /* ---------- Sand jumps, along the strand ---------- */
  // Is there nothing here: no road, no run-up, flight or landing of a named jump, nothing built? r: how much room it wants
  open(x, z, r) {
    const n = this.roads.near(x, z, this.q); if (n && n.d < n.R.half + r + 8) return false;
    for (const J of this.jumps) { const dx = x - J.x, dz = z - J.z, d = dx * J.c + dz * J.sn; if (d > -J.run - 50 - r && d < J.gap + J.flat + Math.max(J.out + 50, 170) + r && Math.abs(dz * J.c - dx * J.sn) < 14 + r) return false; }
    for (const Q of this.heaps.get(key(x, z, HASH)) || NONE) { const dx = x - Q.x, dz = z - Q.z, d = dx * Q.c + dz * Q.sn; if (d > -16 - r && d < Q.M.len + 16 + r && Math.abs(dz * Q.c - dx * Q.sn) < 12 + r) return false; }
    for (const B of this.near48(x, z)) { const dx = x - B.x, dz = z - B.z; if (Math.abs(dx * B.c + dz * B.sn) < B.l / 2 + r + 6 && Math.abs(dz * B.c - dx * B.sn) < B.w / 2 + r + 6) return false; } return true;
  }
  // Rows of them, all the way round the island, made of the sand they stand on: from below the dunes to near the water. Each row is a string
  // of sets with room between, and neighbouring rows go round opposite ways. SAND: where the rows lie, what a set can be, and how big
  sandJumps() {
    const r = dice(1707), from = this.mounds.length;
    for (const [inland, way] of SAND.rows) {
      // The line that lies so far inland, with a point every four metres or so
      const line = []; for (let k = 0; k < 2400; k++) { const a = (k / 2400) * 6.2832 * way, cx = Math.cos(a), cz = Math.sin(a); let lo = 700, hi = 2500; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (coast(cx * m, cz * m) > inland) lo = m; else hi = m; } line.push([cx * lo, cz * lo]); }
      const far = (i, j) => Math.hypot(line[j][0] - line[i][0], line[j][1] - line[i][1]), on = (i, d) => { let j = i; while (j < line.length - 1 && far(i, j) < d) j++; return j; };
      for (let k = Math.floor(r() * 30), tries = 0; k < line.length - 2; ) {
        const [kinds, size] = SAND.sets[Math.floor(r() * SAND.sets.length)], gap = (q) => (q === 'roll' || q === 'whoops' ? 0 : 15 * size), long = kinds.reduce((s, q, i) => s + mound(q, size, SAND.lift).len + (i < kinds.length - 1 ? gap(q) : 0), 0), e = on(k, long);
        const [x, z] = line[k], h = Math.atan2(line[e][1] - z, line[e][0] - x), c = Math.cos(h), sn = Math.sin(h); let ok = far(k, e) >= long - 6;
        for (let d = -12; d <= long + 12 && ok; d += 6) for (const a of [-15, 0, 15]) {
          const px = x + c * d - sn * a, pz = z + sn * d + c * a, y = this.base(px, pz), s = W.s;
          if (y < 1.5 || s > DUNES - (a ? 0 : 5) || s < DUNES - STRAND - (a ? 12 : 3) || W.snow > 0.4 || W.volcano > 0.25 || W.airport > 0.02 || W.canyon || riverAway(px, pz) < 50 || !this.open(px, pz, 8)) { ok = false; break; }
        }
        if (!ok) { k += 4; if (++tries > 14) { tries = 0; k += 12; } continue; } // try the same set a little further on, and then another
        let d = 0; for (const q of kinds) { this.heap(x + c * d, z + sn * d, h, q, size, SAND.lift).sand = true; d += mound(q, size, SAND.lift).len + gap(q); }
        k = on(e, SAND.room[0] + r() * (SAND.room[1] - SAND.room[0])); tries = 0;
      }
    }
    return this.mounds.length - from;
  }

  /* ---------- Red Canyon: dirt jumps along the floor and gentle exit trails back up ---------- */
  canyonWork() {
    this.canyonExits = [];
    for (const E of CANYON_EXITS) {
      const [x0, z0] = E.from, [x1, z1] = E.to, L = Math.hypot(x1 - x0, z1 - z0), c = (x1 - x0) / L, sn = (z1 - z0) / L;
      const y0 = this.base(x0, z0), y1 = this.base(x1, z1), w = E.w || 12, e = 20;
      const S = { x: x0, z: z0, c, sn, d0: 0, d1: L, w, e, dirt: 1, y: (d) => { const t = clamp(d / L, 0, 1); return lerp(y0, y1, t * 0.72 + t * t * (3 - 2 * t) * 0.28); } };
      file(this.strips, S, (x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(L / 2 + e, w + 36), HASH);
      // Remove any scattered mound whose footprint overlaps this exit trail so it never walls off the ramp
      const hits = (Q) => [0, 0.5, 1].some((f) => { const dx = Q.x + Q.c * Q.M.len * f - x0, dz = Q.z + Q.sn * Q.M.len * f - z0, d = dx * c + dz * sn, a = Math.abs(dz * c - dx * sn); return d >= -20 && d <= L + 20 && a <= w + 24; });
      const bad = new Set(this.mounds.filter(hits));
      if (bad.size) { this.mounds = this.mounds.filter((Q) => !bad.has(Q)); for (const map of [this.heaps, this.outs]) for (const [k, list] of map) { const kept = list.filter((Q) => !bad.has(Q)); if (kept.length) map.set(k, kept); else map.delete(k); } }
      const side = c >= 0 ? -16 : 16; // sign right beside the mouth of the exit trail on the canyon floor
      this.canyonExits.push({ ...E, L, c, sn, y0, y1, sign: { x: x0 + c * 6 - sn * side, z: z0 + sn * 6 + c * side } });
    }
    // Motocross dirt jump lines along the 72 m wide canyon floor, clear of the bridge and exit trail mouths
    const lines = [
      [856, -535, 64, ['table'], 1.15, 1.45],
      [924, -270, 96, ['table'], 1.25, 1.5],
      [865, -75, 76, ['roll', 'roll', 'table'], 1.15, 1.4],
      [885, 25, 77, ['double'], 1.2, 1.45],
      [970, 288, 37, ['table'], 1.25, 1.5],
      [1115, 398, 34, ['double', 'table'], 1.2, 1.45],
      [1260, 494, 34, ['triple'], 1.25, 1.5],
      [1345, 526, 214, ['table'], 1.2, 1.45],
      [1170, 412, 214, ['double'], 1.2, 1.45],
    ];
    this.canyonMounds = [];
    for (const [x, z, deg, kinds, size, lift] of lines) {
      const h = deg * RAD, c = Math.cos(h), sn = Math.sin(h); let d = 0;
      for (const k of kinds) { const Q = this.heap(x + c * d, z + sn * d, h, k, size, lift); Q.canyon = true; this.canyonMounds.push(Q); d += Q.M.len + (k === 'roll' ? 0 : 15 * size); }
    }
  }

  /* ---------- What is under you ---------- */
  // The heights of one square of the ground, with a row to spare all round for working out which way it faces
  net(a, b) {
    const k = (a + 400) * 1000 + b + 400; let g = this.nets.get(k); if (g) return g; g = this.work(a, b); if (this.nets.size > 420) this.nets.delete(this.nets.keys().next().value); this.nets.set(k, g); return g;
  }
  work(a, b) { const M = N + 2, g = new Float32Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) g[j * M + i] = this.height(a * SPAN + (i - 1) * CELL, b * SPAN + (j - 1) * CELL); return g; }
  ground(x, z) {
    const a = Math.floor(x / SPAN), b = Math.floor(z / SPAN), g = this.last === a * 1000 + b ? this.near : ((this.last = a * 1000 + b), (this.near = this.net(a, b))), M = N + 2, fx = (x - a * SPAN) / CELL, fz = (z - b * SPAN) / CELL, i = Math.min(SIDE - 1, Math.floor(fx)), j = Math.min(SIDE - 1, Math.floor(fz)), u = fx - i, v = fz - j, o = (j + 1) * M + i + 1, p = g[o], q = g[o + 1], r = g[o + M], s = g[o + M + 1];
    return (i + j) & 1 ? (u + v < 1 ? p + (q - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q - s) * (1 - v)) : u > v ? p + (q - p) * u + (s - q) * v : p + (r - p) * v + (s - r) * u;
  }
  near48(x, z) { return this.solids.get(key(x, z, HASH)) || NONE; }
  // The highest thing that would hold you up at this place, if you are about this high. under.B says what it is: null for the ground, 'bridge' for a bridge
  floor(x, z, y) {
    let best = this.ground(x, z); this.on = null; const l = this.near48(x, z);
    for (let k = 0; k < l.length; k++) { const B = l[k], dx = x - B.x, dz = z - B.z, d = dx * B.c + dz * B.sn, a = dz * B.c - dx * B.sn; if (Math.abs(d) > B.l / 2 || Math.abs(a) > B.w / 2) continue; const t = B.top(d, a); if (t > best && y > t - STEP) { best = t; this.on = B; } }
    const n = this.roads.near(x, z, this.q); if (n && n.bridge && n.d < n.R.half + 0.7 && n.y > best && y > n.y - 1.8) { best = n.y; this.on = 'bridge'; } return best;
  }
  // The same, seen from far above
  top(x, z) { return this.floor(x, z, 1e6); }
  // For the picture of the island: where the jumps are
  marks() { return [...this.mounds.map((Q) => ({ x: Q.x + (Q.c * Q.M.len) / 2, z: Q.z + (Q.sn * Q.M.len) / 2, r: 1, c: [90, 50, 20] })), ...this.jumps.flatMap((J) => { const col = [[60, 220, 90], [250, 210, 60], [255, 140, 30], [80, 160, 255], [255, 40, 60]][J.try - 1]; return Array.from({ length: 24 }, (_, k) => { const d = -J.run + ((J.run + J.gap + 20) * k) / 23; return { x: J.x + J.c * d, z: J.z + J.sn * d, r: 1, c: d < 0 ? [255, 255, 255] : col }; }).concat({ x: J.x, z: J.z, r: 3, c: col }); })]; }
}
