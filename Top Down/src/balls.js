// Pool balls: big, heavy and never where you left them. As the lights go out the
// cue ball breaks the rack, and the balls stay wherever they stop. After that the
// cue ball rolls up and down its alley. On the last lap the black one gets loose
// on the road. Pure logic, so it can be tested without a browser.
import { spot, locate } from './track.js';
import { press } from './wild.js';
import { spinOut } from './sim.js';
import { near } from './shape.js';
const reaches = (c, x, z, r) => { const [px, pz, w] = near(c, x, z); return Math.hypot(px - x, pz - z) < r + w; }; // its bodywork is touching something round
import { dice, seeded } from './luck.js';

export const R = 7; // radius
const H = 1 / 120, MASS = 0.8, CUE = 0, BLACK = 8, WALL = 12.6, LANE = 7.6; // MASS: next to a car
let luck = Math.random; const rand = (a, b) => a + luck() * (b - a);
const slow = (v) => (v < 25 ? 9 : 5) + 0.2 * v; // how quickly the cloth stops a ball
// How hard to send a ball so it rolls about this far
const REACH = [0]; { let v = 0, d = 0; while (d < 600) { v += 1; d += (v * 1) / slow(v); REACH.push(d); } }
const pace = (d) => Math.max(20, REACH.findIndex((q) => q >= d));

// The three sides of the triangle. Balls are too tall to roll under them.
export function triangleBars(map, solids) {
  const Q = map.roofs.find((q) => q.kind === 'triangle'), C = solids.filter((s) => s.kind === 'chalk'), a0 = Math.atan2(C[0].z - Q.z, C[0].x - Q.x);
  return [0.5, 1.5, 2.5].map((k) => { const a = a0 + (k * Math.PI * 2) / 3, turn = -a - Math.PI / 2; return { x: Q.x + Math.cos(a) * 29, z: Q.z + Math.sin(a) * 29, w: 92, d: 7, turn, c: Math.cos(turn), s: Math.sin(turn), y: Q.y, h: 6 }; });
}

export class Balls {
  constructor(T, D, play) {
    this.T = T; this.D = D; this.play = play; this.list = Array.from({ length: 16 }, (_, id) => ({ id, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dx: 0, dz: 0, i: 0, state: 'on', by: -1 }));
    // Balls stay on the bare cloth: roads, side roads and ramps on the table all turn them back.
    const L = T, W0 = T.base || T; this.W0 = W0; T = W0; // the roads are still there in a layout that does not use them all
    this.grid = new Map(); for (let i = 0; i < T.total; i += 2) { if (T.wild[i] || T.gap[i] || T.y[i] < -1.5 || !this.inside(T.x[i], T.z[i])) continue; const k = this.key(T.x[i], T.z[i]); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i); }
    // Rough distance to the nearest road, so balls out in the open cost next to nothing.
    const [x0, z0, x1, z1] = T.map.table, C = 4, W = (this.W = Math.ceil((x1 - x0) / C) + 1), F = (this.far = new Float32Array(W * (Math.ceil((z1 - z0) / C) + 1)).fill(1e3)); for (const l of this.grid.values()) for (const i of l) { const h = (i < T.n ? WALL : LANE) + R, m = h + 8; for (let a = Math.max(0, Math.floor((T.x[i] - m - x0) / C)); a <= (T.x[i] + m - x0) / C && a < W; a++) for (let c = Math.max(0, Math.floor((T.z[i] - m - z0) / C)); c <= (T.z[i] + m - z0) / C && c * W + a < F.length; c++) F[c * W + a] = Math.min(F[c * W + a], Math.hypot(x0 + a * C - T.x[i], z0 + c * C - T.z[i]) - h); }
    const A = D.alley, B = A && T.branches[A.route], lane = A && [A.from, A.to].map((f) => B.start + Math.round(B.len * f)).map((i) => (L.of ? L.of[i] : i)).sort((a, b) => a - b); // only on a table that has an alley for it
    this.posts = D.posts.map(([k, lat, r]) => { const i = (3 + k + T.n) % T.n; return [T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat, r]; });
    T = L; this.lane = lane?.[0] >= T.n ? lane : null; // the cue ball stays out of its alley when that is the only way through
    this.mid = T.wild.findIndex((w, i) => w && this.inside(T.x[i], T.z[i])); this.end = this.mid; while (T.wild[this.end]) this.end++;
    this.solids = [...T.solids.filter((S) => (S.y || 0) > -2), ...triangleBars(T.map, T.solids)];
    this.loose = spot(T, D.loose); this.reset();
  }
  key(x, z) { return Math.floor(x / 20) * 1000 + Math.floor(z / 20); }
  inside(x, z) { const [a, b, c, d] = this.T.map.table; return x > a && x < c && z > b && z < d; }

  /* ---------- The break ---------- */
  rack() {
    const [x, z] = this.D.rack, order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15]; let n = 0;
    for (const b of this.list) Object.assign(b, { y: 0, vx: 0, vy: 0, vz: 0, dx: 0, dz: 0, state: 'on', by: -1, i: this.mid });
    const c = this.list[CUE]; [c.x, c.z] = this.D.cue; const l = Math.hypot(x - c.x, z - c.z), ux = (x - c.x) / l, uz = (z - c.z) / l; // the rack points at the cue ball
    for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) { const b = this.list[order[n]], out = n++ >= (this.D.count ?? 15), a = r * R * 1.74, s = (k - r / 2) * R * 2.01; b.x = x + ux * a - uz * s; b.z = z + uz * a + ux * s; if (out) Object.assign(b, { state: 'potted', x: 0, y: -400, z: 0 }); } // the balls left out of a smaller rack
  }
  reset() {
    this.rack(); this.time = 0; this.acc = 0; this.lost = null; this.alleyT = 0; if (seeded()) { luck = dice(3); this.plan = null; this.broke = true; } // against a friend: the same break on both screens
    if (this.broke !== false) { this.shot = this.pick(); this.planned = false; } this.broke = false; // a break nobody has seen yet is kept
  }
  // Tries a few breaks ahead of time and keeps one that leaves a good spread with a clear way through.
  // It is worked out on a copy of the balls, a few steps at a time during the race before, so starting a race never waits for it.
  *rehearse() {
    const twin = Object.create(this), [sx0, sz0, sx1, sz1] = this.D.spread, still = (q) => q.state !== 'on' || !(q.vx || q.vz); twin.list = this.list.map((q) => ({ ...q }));
    for (let k = 0; k < 8 && !(this.found?.score > 110); k++) {
      twin.rack(); const from = twin.list.map((q) => [q.x, q.z]), away = (q) => { let p, n = 0; do p = [rand(sx0, sx1), rand(sz0, sz1)]; while (Math.hypot(p[0] - q.x, p[1] - q.z) < 45 && n++ < 20); return p; }; // everything leaves the rack
      const shot = { v: rand(230, 300), a: rand(-0.05, 0.05), to: twin.list.map(away) }; twin.strike(shot); for (let n = 0; n < 9 / H; n++) { twin.move(H, true); if (n % 3 === 2) yield; if (n % 30 === 29 && twin.list.every(still)) break; }
      const on = twin.list.filter((q) => q.id !== CUE && q.state === 'on'), near = on.filter((q) => twin.gapAt(q)).length, stuck = on.filter((q) => Math.hypot(q.x - from[q.id][0], q.z - from[q.id][1]) < 15).length;
      const score = (twin.wayThrough() ? 60 : 0) + (twin.landingClear() ? 40 : -20) + (stuck < 5 ? 20 : -10) - Math.abs(near - 4) * 7; if (!this.found || score > this.found.score) this.found = { shot, score, near };
    }
  }
  plans() { if (!this.plan) { this.found = null; this.plan = this.rehearse(); } return this.plan; }
  pick() { this.plans(); while (!(this.found?.score > 100) && !this.plan.next().done); const { shot } = this.found; this.plan = null; luck = Math.random; return shot; }
  strike(shot) { const { v, a } = shot; this.shot = shot; this.burst = false; const c = this.list[CUE], [x, z] = this.D.rack, h = Math.atan2(z - c.z, x - c.x) + a; c.vx = Math.cos(h) * v; c.vz = Math.sin(h) * v; }
  // Is this ball among the lines cars take across the cloth?
  gapAt(b) { const { T } = this; let d = 1e9; for (let i = this.mid; i < this.end; i += 3) d = Math.min(d, Math.hypot(T.x[i] - b.x, T.z[i] - b.z)); return d < 38; }
  landingClear() { return !this.list.some((b) => b.id !== CUE && b.state === 'on' && this.D.keep.some(([x, z, r]) => Math.hypot(b.x - x, b.z - z) < r)); }
  // Can a car get across without touching a ball or doubling back?
  wayThrough(room = 4) {
    const { T } = this, W = 24, S = 1.5; let live = null;
    for (let i = this.mid + 4; i < this.end - 2; i += 4) {
      const now = new Uint8Array(W * 2 + 1); let any = false;
      for (let b = -W; b <= W; b++) {
        const l = b * S, x = T.x[i] + T.nx[i] * l, z = T.z[i] + T.nz[i] * l; if (this.list.some((q) => q.id !== CUE && q.state === 'on' && Math.hypot(q.x - x, q.z - z) < R + room) || T.solids.some((s) => press(s, x, z, room))) continue;
        let ok = !live; if (live) for (let d = -2; d <= 2; d++) if (live[b + d + W]) ok = true; if (ok) { now[b + W] = 1; any = true; }
      }
      if (!any) return false; live = now;
    }
    return true;
  }

  /* ---------- Rolling ---------- */
  move(dt, quiet) {
    const { T, list } = this, [x0, z0, x1, z1] = T.map.table, off = T.map.rail.cushion + R;
    for (const b of list) {
      if (b.state !== 'on') continue; const v = Math.sqrt(b.vx * b.vx + b.vz * b.vz); if (v === 0) continue;
      const k = Math.max(0, 1 - (slow(v) / v) * dt); b.vx *= k; b.vz *= k; if (v < 0.6) b.vx = b.vz = 0;
      const mx = b.vx * dt, mz = b.vz * dt; b.x += mx; b.z += mz; b.dx += mx; b.dz += mz;
      const hit = (nx, nz, deep, keep) => { b.x += nx * deep; b.z += nz * deep; const n = b.vx * nx + b.vz * nz; if (n < 0) { b.vx -= nx * n * (1 + keep); b.vz -= nz * n * (1 + keep); if (!quiet && n < -9) this.play.emit('clack', b, { v: -n * 0.6, soft: true }); } };
      let pd = 1e9; for (const P of T.map.pockets) pd = Math.min(pd, (b.x - P[0]) ** 2 + (b.z - P[1]) ** 2); if (pd < 289) { b.state = 'potted'; b.vx = b.vz = 0; if (!quiet) this.play.emit('potted', b, { id: b.id }); }
      if (b.state !== 'on') continue;
      if (pd > 729) { if (b.x < x0 + off) hit(1, 0, x0 + off - b.x, 0.75); if (b.x > x1 - off) hit(-1, 0, b.x - x1 + off, 0.75); if (b.z < z0 + off) hit(0, 1, z0 + off - b.z, 0.75); if (b.z > z1 - off) hit(0, -1, b.z - z1 + off, 0.75); }
      let bd = 1e9, bi = -1; const W0 = this.W0; if (this.far[Math.round((b.z - z0) / 4) * this.W + Math.round((b.x - x0) / 4)] < 4) for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const i of this.grid.get(this.key(b.x + p * 20, b.z + q * 20)) || []) { const d = Math.sqrt((b.x - W0.x[i]) ** 2 + (b.z - W0.z[i]) ** 2) - (i < W0.n ? WALL : LANE) - R; if (d < bd) { bd = d; bi = i; } }
      if (bd < 0) { const dx = b.x - W0.x[bi], dz = b.z - W0.z[bi], d = Math.hypot(dx, dz) || 1; hit(dx / d, dz / d, -bd, 0.6); }
      for (const S of this.solids) { if (Math.abs(b.x - S.x) > 56 || Math.abs(b.z - S.z) > 56) continue; const p = press(S, b.x, b.z, R); if (p) hit(p[0], p[1], p[2], 0.6); }
      for (const [x, z, r] of this.posts) { const dx = b.x - x, dz = b.z - z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (d < r + R) hit(dx / d, dz / d, r + R - d, 0.5); }
      for (const [x, z, r] of this.D.keep) { const dx = b.x - x, dz = b.z - z, d = Math.sqrt(dx * dx + dz * dz) || 1; if (d < r + R) { b.vx += (dx / d) * 60 * dt; b.vz += (dz / d) * 60 * dt; } } // never where cars land
    }
    for (let a = 0; a < 16; a++) for (let c = a + 1; c < 16; c++) {
      const p = list[a], q = list[c]; if (p.state !== 'on' || q.state !== 'on' || !(p.vx || p.vz || q.vx || q.vz)) continue; const dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > R * 2 || Math.abs(dz) > R * 2) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d >= R * 2 || !d) continue;
      const nx = dx / d, nz = dz / d, deep = (R * 2 - d) / 2; p.x -= nx * deep; p.z -= nz * deep; q.x += nx * deep; q.z += nz * deep; const rel = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (rel <= 0) continue;
      // A real break clumps together, so on the first hit every ball is sent somewhere of its own.
      const j = rel * 0.97; p.vx -= nx * j; p.vz -= nz * j; q.vx += nx * j; q.vz += nz * j; q.by = p.by; if (a === CUE && !this.burst) { this.burst = true; for (const b of list) if (b.id) { const [x, z] = this.shot.to[b.id], dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1, s = pace(d); b.vx = (dx / d) * s; b.vz = (dz / d) * s; } p.vx *= 0.3; p.vz *= 0.3; }
      if (!quiet && rel > 3) this.play.emit('clack', q, { v: rel, big: !this.crack && rel > 60 }); if (rel > 60) this.crack = true;
    }
  }

  /* ---------- Against cars ---------- */
  bump(b, c, dt, solid = false) {
    if (c.out || c.invuln || c.y - b.y > R * 1.5 || b.y - c.y > R) return;
    const [px, pz, w] = near(c, b.x, b.z), dx = px - b.x, dz = pz - b.z, d = Math.hypot(dx, dz) || 1, r = R + w; if (d > r) return; // from the nearest part of the car, not its middle
    const nx = dx / d, nz = dz / d; c.x += nx * (r - d); c.z += nz * (r - d); const rel = (b.vx - c.vx) * nx + (b.vz - c.vz) * nz; if (rel <= 0) return;
    const own = b.vx * nx + b.vz * nz, j = (rel * 1.45) / (solid ? 1 : 1 + 1 / MASS); c.vx += nx * j; c.vz += nz * j; if (!solid) { b.vx -= (nx * j) / MASS; b.vz -= (nz * j) / MASS; }
    c.hit = Math.max(c.hit, rel * 0.6); // slide off round it, so nobody is left pushing
    const s = Math.sign(Math.cos(c.h) * -nz + Math.sin(c.h) * nx) || 1; const slip = Math.min(5, rel * 0.4) * s; c.vx += -nz * slip; c.vz += nx * slip;
    if (own > 13 && b.by !== c.id) { spinOut(c, own > 26 ? 0.9 : 0.6, 1); this.play.emit('boing', b, { car: c.id, by: b.by, v: own, kind: 'ball' }); } else if (rel > 4) this.play.emit('clack', b, { car: c.id, v: rel });
    b.by = c.id; b.byT = this.time;
  }

  update(dt, race) {
    const { T, list, play } = this, cars = race.cars, cue = list[CUE], black = list[BLACK];
    if (race.count > 0.6 && !race.time) return; this.time += dt; if (!this.planned) this.planned = !!this.plans().next().done;
    if (!this.broke) { this.broke = true; this.crack = false; this.strike(this.shot); }
    this.acc += dt; while (this.acc > H * 0.999) { this.acc -= H; this.move(H, false); }
    for (const b of list) if (b.state === 'on') { if (b.by >= 0 && this.time - b.byT > 5) b.by = -1; for (const c of cars) if (Math.abs(c.x - b.x) < 12 && Math.abs(c.z - b.z) < 12) this.bump(b, c, dt); }
    // Anyone standing too close goes flying
    for (const b of list) if (b.state === 'on' && (b.vx || b.vz) && Math.hypot(b.vx, b.vz) > 6) for (const G of play.groups) if (Math.abs(G.x - b.x) < 40 && Math.abs(G.z - b.z) < 40) for (const p of G.people) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < R + 0.5 && p.state !== 'fly' && p.y - b.y < 6 && b.y - p.y < 6) { G.busy = true; play.fling(p, (dx / d) * 9 + b.vx * 0.5, rand(6, 11), (dz / d) * 9 + b.vz * 0.5); } }
    // Once it has done its job the cue ball goes to the far end of its alley, while you are not looking.
    // Against a friend it goes to wherever the clock says, the same place on both screens, although you do not both look away at the same moment.
    if (this.lane && cue.state !== 'alley' && this.time > 3.5) {
      const away = (x, z) => Math.hypot(race.player.x - x, race.player.z - z) > 90, t = (race.duel ? this.time : 0) + ((this.lane[1] - this.lane[0]) / this.D.alley.speed) * Math.PI * 0.5, [x, z] = this.along(t);
      if (away(cue.x, cue.z) && (!race.duel || away(x, z))) { cue.state = 'alley'; cue.vx = cue.vz = 0; this.alleyT = t; }
    }
    if (cue.state === 'alley') this.patrol(cue, cars, dt);
    // The black
    const L = race.order?.[0];
    if (!this.lost && L && !L.finished && L.lap === race.laps - 1 && L.i < T.n && T.prog(L.i) < 60) {
      this.lost = { s: (this.loose + Math.max(0, L.i)) % T.n, t: 0 }; const i = this.lost.s; Object.assign(black, { state: 'loose', x: T.x[i], z: T.z[i], y: 46, vx: 0, vz: 0, vy: 0, by: -1 }); play.emit('loose', black, {});
    }
    if (black.state === 'loose') this.roam(black, cars, dt);
  }
  // Up and down the alley, slowing at each end: where it is t seconds in
  along(t) { const { T } = this, [a, e] = this.lane, len = Math.max(1, e - a), w = (t * this.D.alley.speed) / len, s = a + (0.5 - 0.5 * Math.cos(w * 2)) * len, i = Math.max(a, Math.min(e - 1, Math.floor(s))), f = s - i; return [T.x[i] + (T.x[i + 1] - T.x[i]) * f, T.z[i] + (T.z[i + 1] - T.z[i]) * f, i]; }
  patrol(b, cars, dt) {
    const { T } = this; this.alleyT += dt; const [x, z, i] = this.along(this.alleyT);
    const go = Math.hypot(x - b.x, z - b.z) < 5; b.vx = go ? (x - b.x) / dt : 0; b.vz = go ? (z - b.z) / dt : 0; if (go) { b.dx += x - b.x; b.dz += z - b.z; } b.x = x; b.z = z; b.y = 0; b.i = i; b.lat = 0; b.by = -1;
    // It fills the alley, so you are bowled over it rather than pinned behind it.
    for (const c of cars) if (Math.abs(c.x - x) < R + 7 && Math.abs(c.z - z) < R + 7 && Math.abs(c.y) < 4 && !c.invuln && !c.out && !(c.ballT > this.time) && reaches(c, x, z, R)) {
      const v = Math.hypot(c.vx, c.vz), d = Math.sign(c.vx * T.tx[i] + c.vz * T.tz[i]) || 1; c.ballT = this.time + 1.1; c.air = true; c.y += 0.3; c.vy = 11.5; const go2 = Math.max(16, v * 0.62); c.vx = T.tx[i] * d * go2; c.vz = T.tz[i] * d * go2; c.hit = 16; spinOut(c, 0.9, 1); this.play.emit('clack', b, { car: c.id, v: 40 });
    }
  }
  // Round the track, swinging from side to side, until it reaches the open cloth
  roam(b, cars, dt) {
    const { T } = this, O = this.lost; O.t += dt;
    if (b.y > 0.01 && O.t < 3 && !O.down) { b.vy -= 60 * dt; b.y += b.vy * dt; if (b.y <= T.y[O.s]) { b.y = T.y[O.s]; if (b.vy < -8) { this.play.emit('clack', b, { v: 80, big: true }); b.vy *= -0.32; } else { b.vy = 0; O.down = true; } } }
    const V = this.D.loose.speed * Math.min(1, 0.35 + O.t * 0.4); O.f = (O.f || 0) + V * dt; while (O.f >= 1) { O.f -= 1; O.s = (O.s + 1) % T.n; }
    const i = O.s, j = (i + 1) % T.n; if (T.gap[i] || T.wild[i]) { if (T.wild[i] && !O.done) { O.done = true; b.state = 'on'; b.y = 0; b.i = i; b.vx = T.tx[i] * V; b.vz = T.tz[i] * V; } else { const q = (this.mid + 6) % T.n; b.y = Math.max(0, b.y + (T.y[q] - b.y) * dt * 3); } if (O.done) return; }
    const lat = Math.sin(O.t * 1.15) * 4.6, x = T.x[i] + (T.x[j] - T.x[i]) * O.f + T.nx[i] * lat, z = T.z[i] + (T.z[j] - T.z[i]) * O.f + T.nz[i] * lat; b.vx = (x - b.x) / dt; b.vz = (z - b.z) / dt; if (Math.hypot(b.vx, b.vz) > 90) b.vx = b.vz = 0; b.dx += x - b.x; b.dz += z - b.z; b.x = x; b.z = z; if (O.down && !T.gap[i]) b.y = T.y[i]; b.i = i; b.lat = lat;
    for (const c of cars) if (Math.abs(c.x - x) < 12 && Math.abs(c.z - z) < 12) this.bump(b, c, dt, true);
  }

  // What computer drivers should steer round
  solid(out) {
    const { T } = this;
    for (const b of this.list) {
      if (b.state === 'loose') { out.push({ i: b.i, lat: b.lat, w: R - 0.6 }); continue; }
      if (b.state !== 'on') continue; let i = locate(T, b.x, b.z, b.i, b.vx || b.vz ? 20 : 3); if (!T.wild[i]) i = b.i; b.i = i; const lat = (b.x - T.x[i]) * T.nx[i] + (b.z - T.z[i]) * T.nz[i], al = Math.abs((b.x - T.x[i]) * T.tx[i] + (b.z - T.z[i]) * T.tz[i]); if (T.wild[i] && Math.abs(lat) < 46 && al < 6) out.push({ i, lat, w: R });
    }
  }
}
