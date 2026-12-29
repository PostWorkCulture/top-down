// Traffic: cars, vans, lorries and buses going about their business on the left. They keep their distance, slow down when you are in the way and
// give you a hoot. Each keeps to a lane of its own, and no two lanes cross. Pure logic, no drawing.
import { STEP as GAP, KINDS, lerp, dice, clamp } from './land.js';

// l, w, h: how long, wide and high. The first is most of what is on the road
export const VEHICLES = { car: { l: 4.7, w: 2.1, h: 1.6 }, van: { l: 5.8, w: 2.3, h: 2.6 }, lorry: { l: 13.5, w: 2.8, h: 4.1 }, bus: { l: 11.5, w: 2.8, h: 4.4 }, police: { l: 4.8, w: 2.1, h: 1.6 } }; // police: only where police.js puts one
export const KIND = Object.keys(VEHICLES);
export const BUSY = 0.2; // how full the roads are: a fifth of what they would hold
const FAR = 380, MOUTH = 26; // only what is this close to you is worked out in full

export class Traffic {
  constructor(roads, density = 1) {
    this.lanes = []; this.all = []; this.live = []; this.loose = []; this.law = null; /* loose: cars that keep to no lane, see police.js */ this.t = 0; this.found = []; const r = dice(77); density *= BUSY;
    for (const R of roads.all) {
      const [, lanes, pace] = KINDS[R.kind]; if (!lanes || R.kind === 'street') continue;
      if (R.loop) for (const way of [1, -1]) for (let k = 0; k < lanes; k++) this.lane({ id: `${R.id}${(way > 0 ? 0 : 2) + k}`, long: R.len, pace: pace * (k ? 1 : 0.86) * (way > 0 ? 1 : 0.97), gap: 58, big: k ? 0.06 : 0.3, at: this.along(R, way * (k ? -3.6 : -8), way) }, r, density); // the slow lane is the outer one
      else this.lane({ id: R.id, long: (R.len - 2 * MOUTH) * 2, pace, gap: 74, big: 0.16, at: this.there(R, 3.5) }, r, density); // out along one side and back along the other
    }
    const X = [-210, -70, 70, 210], Z = [290, 380, 470]; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { const q = 3.4, x0 = X[a] + q, x1 = X[a + 1] - q, z0 = Z[b] + q, z1 = Z[b + 1] - q; this.lane({ id: `block${a}${b}`, long: 2 * (x1 - x0 + z1 - z0) - 8 * 7 + 2 * Math.PI * 7, pace: 10 + ((a + b) % 3), gap: 62, big: 0.12, at: block(roads, x0, x1, z0, z1, 7) }, r, density); }
  }
  // Points along a lane beside the middle of a road, lat to its right
  along(R, lat, way) { return (s, V) => { let f = (way > 0 ? s : R.len - s) / GAP; f = ((f % R.n) + R.n) % R.n; const i = Math.floor(f), j = (i + 1) % R.n, u = f - i; place(V, R, i, j, u, lat, way); }; }
  there(R, off) { const long = R.len - 2 * MOUTH; return (s, V) => { const back = s >= long, p = back ? 2 * long - s : s, f = clamp((p + MOUTH) / GAP, 0, R.n - 1.001), i = Math.floor(f), e = Math.min(p, long - p), turn = clamp(e / 9, 0, 1), start = p < long / 2; place(V, R, i, i + 1, f - i, (back ? off : -off) * Math.sin((turn * Math.PI) / 2), back ? -1 : 1); if (turn < 1) V.h += (1 - turn) * (Math.PI / 2) * (start === back ? 1 : -1); }; } // round just short of the junction at each end
  lane(L, r, density) {
    const n = Math.max(1, Math.round((L.long / L.gap) * density)); L.cars = []; for (let i = 0; i < n; i++) { const p = r(), k = p < L.big ? (r() < 0.62 ? 2 : 3) : p < L.big + 0.16 ? 1 : 0, V = { k, D: VEHICLES[KIND[k]], s: ((i + (r() - 0.5) * 0.5) / n) * L.long, v: L.pace, hold: 0, c: r(), x: 0, y: -99, z: 0, h: 0, vx: 0, vz: 0, slope: 0, seen: false, n: this.all.length, L }; V.S = { x: 0, z: 0, w: V.D.l, d: V.D.w, c: 1, s: 0 }; L.cars.push(V); this.all.push(V); }
    this.lanes.push(L);
  }
  // One more in a lane, in the middle of the widest gap that will do. ok: (x, z), may it be there
  join(V, L, ok) {
    const l = L.cars, P = {}; let best = null, most = V.D.l + 16; for (let i = 0; i < l.length; i++) { const A = l[i], B = l[(i + 1) % l.length]; let room = B.s - A.s; if (room <= 0) room += L.long; const s = (A.s + room / 2) % L.long; L.at(s, P); if (room > most && ok(P.x, P.z)) { most = room; best = [i, s]; } } if (!best) return false;
    l.splice(best[0] + 1, 0, V); V.L = L; V.s = best[1]; V.v = L.pace; V.seen = false; L.at(V.s, V); this.all.push(V); this.t = 0; return true;
  }
  leave(V) { for (const l of [V.L.cars, this.all, this.live]) { const k = l.indexOf(V); if (k >= 0) l.splice(k, 1); } V.L = null; }
  // c: you. riders: the others about (crew.js), whom they also stop for
  update(dt, c, riders = []) {
    this.t -= dt; if (this.t <= 0) { this.t = 0.4; this.live.length = 0; for (const V of this.all) { V.L.at(V.s, V); if (Math.abs(V.x - c.x) < FAR && Math.abs(V.z - c.z) < FAR) this.live.push(V); else V.seen = false; } }
    for (const L of this.lanes) {
      const l = L.cars, n = l.length; for (let i = 0; i < n; i++) {
        const V = l[i], A = l[(i + 1) % n]; let room = A.s - V.s; if (room <= 0 && n > 1) room += L.long; let want = n > 1 ? clamp((room - (A.D.l + V.D.l) / 2 - 5) * 0.9, 0, L.pace) : L.pace;
        if (V.seen) { const dx = c.x - V.x, dz = c.z - V.z, d = dx * Math.cos(V.h) + dz * Math.sin(V.h), a = Math.abs(dz * Math.cos(V.h) - dx * Math.sin(V.h)); if (d > 0 && d < 34 && a < 2.7 && c.y < V.y + 3) { want = Math.min(want, Math.max(0, (d - V.D.l / 2 - 5) * 0.9)); if (want < L.pace * 0.4) this.hoot(V, c); }
          for (const o of riders) { const ex = o.x - V.x, ez = o.z - V.z; if (o.gone || Math.abs(ex) > 34 || Math.abs(ez) > 34) continue; const e = ex * Math.cos(V.h) + ez * Math.sin(V.h), b = Math.abs(ez * Math.cos(V.h) - ex * Math.sin(V.h)); if (e > 0 && e < 34 && b < 3.4 && o.y < V.y + 3) want = Math.min(want, Math.max(0, (e - V.D.l / 2 - 5) * 0.9)); } }
        if (V.hold > 0) { V.hold -= dt; want = 0; } V.v += clamp(want - V.v, -26 * dt, 7 * dt); V.s = (V.s + V.v * dt) % L.long;
      }
    }
    for (const V of this.live) { const x = V.x, z = V.z; V.L.at(V.s, V); V.vx = V.seen ? (V.x - x) / dt : 0; V.vz = V.seen ? (V.z - z) / dt : 0; V.seen = true; }
  }
  near(x, z, r) { const out = this.found; out.length = 0; for (const V of this.live) if (Math.abs(V.x - x) < r && Math.abs(V.z - z) < r) out.push(V); for (const V of this.loose) if (!V.gone && Math.abs(V.x - x) < r && Math.abs(V.z - z) < r) out.push(V); return out; }
  hoot(V, c) { if (V.cop || (V.quiet || 0) > this.clock) return; V.quiet = this.clock + 5; this.horn?.(V, c); }
  get clock() { return performance.now() / 1000; }
  struck(V, c) { if (V.cop) { this.law?.hit(V, c); return; } V.hold = Math.max(V.hold, 1.1); V.v *= 0.4; this.hoot(V, c); }
}
function place(V, R, i, j, u, lat, way) {
  const tx = lerp(R.tx[i], R.tx[j], u), tz = lerp(R.tz[i], R.tz[j], u); V.x = lerp(R.x[i], R.x[j], u) - tz * lat; V.z = lerp(R.z[i], R.z[j], u) + tx * lat; V.y = lerp(R.y[i], R.y[j], u); V.h = Math.atan2(tz * way, tx * way); V.slope = ((R.y[j] - R.y[i]) / GAP) * way;
}
// Round one block of the town with the shops on the left
function block(roads, x0, x1, z0, z1, r) {
  const w = x1 - x0 - 2 * r, d = z1 - z0 - 2 * r, q = (Math.PI / 2) * r, out = {}, y = (x, z) => roads.near(x, z, out)?.y ?? 9;
  return (s, V) => { // down the west side, along the south, up the east, back along the north
    const parts = [[d, x0, z0 + r, Math.PI / 2, 0], [q, x0 + r, z1 - r, Math.PI, 1], [w, x0 + r, z1, 0, 0], [q, x1 - r, z1 - r, Math.PI / 2, 1], [d, x1, z1 - r, -Math.PI / 2, 0], [q, x1 - r, z0 + r, 0, 1], [w, x1 - r, z0, Math.PI, 0], [q, x0 + r, z0 + r, -Math.PI / 2, 1]];
    for (const [len, x, z, h, round] of parts) { if (s > len) { s -= len; continue; } if (round) { const a = h - s / r; V.x = x + Math.cos(a) * r; V.z = z + Math.sin(a) * r; V.h = a - Math.PI / 2; } else { V.x = x + Math.cos(h) * s; V.z = z + Math.sin(h) * s; V.h = h; } break; }
    V.y = y(V.x, V.z); V.slope = 0;
  };
}
