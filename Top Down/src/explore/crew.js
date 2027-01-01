// The others out on the island: a few riders in small groups, never where you start, for you to come across and ride with. They race each other from
// jump to jump, go over without stopping, and in open places slide round in circles. When you ride around the island, individual riders independently
// come by your area, hit nearby jumps, rip donuts, occasionally tag along behind you over 1 or 2 jumps (without getting in your way), and then head
// off to explore elsewhere before returning later. Pure logic.
import { DRIVERS, DOTS, OWNER, makeCar } from '../sim.js';
import { GARAGE, touch } from '../shape.js';
import { showOff, showing } from '../tricks.js';
import { CRATER, clamp } from './land.js';
import { RIDE, setDown, step } from './ride.js';
import { TOURS } from './tours.js';

// Who rides where. tour: the jumps they go round, and in between open places, [x, z], where they slide about. No tour comes near the place where you
// start. styles: what they are on, see STYLES
export const CREW = [
  { id: 'east', tour: ['boot', 'nine', [625, 275]], styles: [2, 3] },
  { id: 'farm', tour: ['barn', 'reaper', 'wind', [225, 0], 'church', 'hay'], styles: [4, 8] },
  { id: 'west', tour: ['dig', [-725, 275], 'contra', 'drop', [-1150, 400], 'split', 'tree'], styles: [6, 7] },
  { id: 'canyon', tour: ['gap', 'prick', [1075, 125], 'table', 'fuel'], styles: [9, 1] },
  { id: 'coast', tour: ['bags', [1050, 888], 'castle', [375, 1200], 'cone'], styles: [5] },
];
export const RING = { r: 6.2, v: 16.5, apart: 9, open: 18, long: 11, more: 9 }; // sliding round: how tight and how fast, how far from the middle each of them does it, and how much open ground that takes. For how many seconds, and how many more if you are there to see it
export const NEAR = 300, GONE = 360; // this close to somebody they really ride, and beyond this they no longer do
const KIN = 90, FAR = 75, MATE = 20, SEEK = 210, ALONE_T = 4.0;
const PACED = 34, COAST = 23; // how fast they go across country, and how fast they are moved along when nobody is near
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, SLOT = [[8, 4.6], [6, -4.8], [0, 6], [-2, -6]]; // where each waits: metres on from the start of the run-up, and to the side. The middle is left free for you

// Two bikes are never in the same place. share: how much of it the first one gives way
export function nudge(p, q, share = 0.5) {
  if (Math.abs(p.y - q.y) > 1.6 || Math.abs(p.x - q.x) > 9 || Math.abs(p.z - q.z) > 9) return; const hit = touch(p, q); if (!hit) return; const [nx, nz, deep] = hit, d = Math.min(deep, 1), e = 1 - share; p.x -= nx * d * share; p.z -= nz * d * share; q.x += nx * d * e; q.z += nz * d * e;
  const into = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz; if (into <= 0) return; p.vx -= nx * into * 0.7 * share * 1.4; p.vz -= nz * into * 0.7 * share * 1.4; q.vx += nx * into * 0.7 * e * 1.4; q.vz += nz * into * 0.7 * e * 1.4; if (into > 3) for (const c of [p, q]) c.hit = Math.max(c.hit, Math.min(16, into * 0.6)); // a knock, and nobody comes off for it
}

export class Crew {
  constructor(race, first) {
    this.race = race; this.w = race.w; this.riders = []; this.remote = false; this.t = 0; this.met = false; this.alone = 0; let id = first;
    this.packs = CREW.map((P) => {
      const tour = P.tour.map((j, k) => { const J = Array.isArray(j) ? null : this.w.jumps.find((q) => q.id === j), S = J ? null : { x: j[0], z: j[1] }, l = TOURS[P.id][k], n = l.length / 2, x = l.filter((_, i) => !(i % 2)), z = l.filter((_, i) => i % 2), s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + hyp(x[i] - x[i - 1], z[i] - z[i - 1])); return { J, S, x, z, s, n, long: s[n - 1] }; }), pack = { id: P.id, tour, kin: 0, held: 0, slow: 0, off: 0, spun: 0, riders: [] };
      for (const home of P.styles) {
        const c = Object.assign(makeCar(OWNER[home]), { id, who: OWNER[home], name: DRIVERS[OWNER[home]].name, called: DRIVERS[OWNER[home]].name, style: home, color: DOTS[home], gone: true, far: false }); id++;
        const r = {
          c, home, pack, n: pack.riders.length, leg: 0, k: 0, mode: 'ride', s: 0, live: false,
          lane: 0, side: 0, mood: 0, next: 0, dir: 1, flip: 0, stuck: 0, hop: 0, t: 0,
          // Independent social visit state (per-rider so riders never act glued together)
          job: null, who: null, acts: 0, visitT: 0, cool: 0, follows: 0, jobT: 0,
          visitJ: null, goal: null, lastJ: null, leaveDir: 0,
        };
        pack.riders.push(r); this.riders.push(r);
      } return pack;
    });
    for (const P of this.packs) { const k = Math.floor(Math.random() * P.tour.length), f = 0.15 + Math.random() * 0.5; for (const r of P.riders) { r.leg = r.k = k; r.s = Math.max(0, P.tour[k].long * f - r.n * 7); r.lane = r.side = r.n % 2 ? 1.6 : -1.6; this.lay(r); } } this.dress(); // each lot somewhere else on its way every time, and riding
  }
  get cars() { return this.riders.map((r) => r.c); }
  // Nobody is on the same bike as you or your friend. Only changed out of sight
  dress() {
    const mine = this.race.all.slice(0, 2).filter((c) => !c.gone).map((c) => c.style), taken = new Set(mine); for (const r of this.riders) if (r.live) taken.add(r.c.style);
    for (const r of this.riders) { if (r.live) continue; const want = [r.home, ...GARAGE].find((k) => !taken.has(k) && !this.riders.some((q) => q !== r && q.pack === r.pack && q.c.style === k)) ?? r.home; if (r.c.style !== want) { r.c.style = want; r.c.color = DOTS[want]; } if (want !== r.home) taken.add(want); }
  }

  /* ---------- Where they are going ---------- */
  spot(r) { const { J } = r.pack.tour[r.leg], [d, a] = SLOT[r.n], e = d - (J.run - 4); return [J.x + J.c * e - J.sn * a, J.z + J.sn * e + J.c * a, J.h]; }
  point(L, s) { let i = 1; while (i < L.n - 1 && L.s[i] < s) i++; const u = clamp((s - L.s[i - 1]) / (L.s[i] - L.s[i - 1] || 1), 0, 1); return [L.x[i - 1] + (L.x[i] - L.x[i - 1]) * u, L.z[i - 1] + (L.z[i] - L.z[i - 1]) * u, Math.atan2(L.z[i] - L.z[i - 1], L.x[i] - L.x[i - 1])]; }
  // A bit further on, and past the end of the way straight on up the run-up
  ahead(L, s) { const e = s - L.long; if (e <= 0 || !L.J) return this.point(L, s); const { J } = L, d = e - (J.run - 4); return [J.x + J.c * d, J.z + J.sn * d, J.h]; }
  // The middle of the circle each of them slides round, one on either side of the open place
  ring(r) { const { S } = r.pack.tour[r.leg], n = r.pack.riders.length, a = (r.n / n) * 6.283 + 0.6; return n > 1 ? [S.x + Math.cos(a) * RING.apart, S.z + Math.sin(a) * RING.apart] : [S.x, S.z]; }
  // Where it is when it is only moved along
  lay(r) { const L = r.pack.tour[r.leg], { J } = L, c = r.c; let x, z, h; if (r.mode === 'wait') [x, z, h] = this.spot(r); else if (r.mode === 'ride') [x, z, h] = this.point(L, r.s); else if (r.mode === 'skid') { const a = (r.s / RING.r) * r.dir, [mx, mz] = this.ring(r); x = mx + Math.cos(a) * RING.r; z = mz + Math.sin(a) * RING.r; h = wrap(a + r.dir * 1.571); } else { x = J.x + J.c * r.s; z = J.z + J.sn * r.s; h = J.h; } c.x = x; c.z = z; c.h = h; }
  on(r) { r.k++; r.leg = (r.leg + 1) % r.pack.tour.length; r.mode = 'ride'; r.s = 0; r.stuck = 0; r.joined = false; r.t = 0; }
  spin(r) { r.mode = 'skid'; r.t = 0; r.s = 0; r.mid = this.ring(r); r.flip = r.pack.riders.length > 1 ? 99 : 5 + Math.random() * 3; } // the other way round for a change, but not where two of them share the place
  // Is everybody else in this lot near enough to go on without them? Whoever is further round does not count
  close(r) { return r.pack.riders.every((q) => q === r || q.job || q.k > r.k || (q.k === r.k && (q.mode !== 'ride' || r.pack.tour[q.leg].long - q.s < 70))); }
  // Straight over the next jump at speed: nobody to wait for, and nothing coming
  flows(r, us) { if (!this.close(r) || this.crossing(r.pack.tour[r.leg].J)) return false; return !(r.pack.kin > 0) || us.some((c) => c.speed > 9 && hyp(c.x - r.c.x, c.z - r.c.z) < 60); }

  /* ---------- Independent friendly visits around the player ---------- */
  onLand(q) {
    if (!q || q.gone || Math.abs(q.x) > 1520 || Math.abs(q.z) > 1420) return false;
    const g = this.w.ground(q.x, q.z);
    return g > 0.4 && q.y - g < 20;
  }
  clearSpot(x, z, pad = 5) {
    if (Math.abs(x) > 1460 || Math.abs(z) > 1360) return false;
    const g = this.w.ground(x, z);
    if (g < 1.2) return false;
    if (hyp(x - CRATER.x, z - CRATER.z) < CRATER.hole + 28) return false;
    for (const B of this.w.near48(x, z)) {
      if (Math.abs((x - B.x) * B.c + (z - B.z) * B.sn) < B.l / 2 + pad && Math.abs((z - B.z) * B.c - (x - B.x) * B.sn) < B.w / 2 + pad) return false;
    }
    return true;
  }
  // Find a flat open spot for donuts (clear of buildings, water, and the player's direct path)
  openPatch(q, r) {
    const base = Math.atan2(r.c.z - q.z, r.c.x - q.x);
    for (let k = 0; k < 10; k++) {
      const a = base + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.55 : 0);
      const dist = 34 + Math.random() * 34;
      const x = q.x + Math.cos(a) * dist, z = q.z + Math.sin(a) * dist;
      if (!this.clearSpot(x, z, 11)) continue;
      // Avoid sitting directly in front of the player's nose
      const fx = Math.cos(q.h), fz = Math.sin(q.h), on = (x - q.x) * fx + (z - q.z) * fz, side = Math.abs((z - q.z) * fx - (x - q.x) * fz);
      if (on > 0 && on < 50 && side < 16) continue;
      const y = this.w.ground(x, z);
      let flat = true;
      for (const [dx, dz] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) {
        if (Math.abs(this.w.ground(x + dx, z + dz) - y) > 1.3 || this.w.ground(x + dx, z + dz) < 0.8) { flat = false; break; }
      }
      if (flat) return [x, z];
    }
    return null;
  }
  // Jump the player is currently lining up for or riding toward (if rideable by AI)
  playerJump(q) {
    if (!q || q.speed < 8) return null;
    const fx = Math.cos(q.h), fz = Math.sin(q.h);
    let best = null, bestD = 1e9;
    for (const J of this.w.jumps) {
      if (J.try > 2 || J.strand || J.piste || J.intoPipe || J.roof) continue;
      const dx = q.x - J.x, dz = q.z - J.z, d = dx * J.c + dz * J.sn, a = Math.abs(dz * J.c - dx * J.sn);
      if (d > -J.run - 38 && d < 12 && a < 26 && (fx * J.c + fz * J.sn) > 0.55) {
        const dist = hyp(dx, dz);
        if (dist < bestD) { bestD = dist; best = J; }
      }
    }
    return best;
  }
  // Other rideable jumps near the player (preferring ones not already claimed by another nearby rider)
  nearbyJump(q, r, exclude = null) {
    const taken = new Set(this.riders.filter((o) => o !== r && o.visitJ).map((o) => o.visitJ.id));
    const list = [];
    for (const J of this.w.jumps) {
      if (J.try > 2 || J.strand || J.piste || J.intoPipe || J.roof) continue;
      if (exclude && J.id === exclude.id) continue;
      if (r.lastJ && J.id === r.lastJ.id) continue;
      const rx = J.x - J.c * (J.run - 8), rz = J.z - J.sn * (J.run - 8);
      const d = hyp(rx - q.x, rz - q.z);
      if (d > 22 && d < 270) list.push({ J, d: d + (taken.has(J.id) ? 140 : 0) });
    }
    list.sort((a, b) => a.d - b.d);
    if (!list.length) return null;
    const pick = Math.min(list.length - 1, Math.floor(Math.random() * Math.min(3, list.length)));
    return list[pick].J;
  }
  // Start a friendly, bounded independent visit for one rider (never the whole pack glued together)
  beginVisit(r, q) {
    r.who = q;
    r.acts = 2 + Math.floor(Math.random() * 3); // 2 to 4 independent actions before heading off
    r.visitT = 30 + Math.random() * 20;
    r.follows = Math.random() < 0.55 ? (Math.random() < 0.4 ? 2 : 1) : 0; // occasionally follows 1-2 jumps, never endless
    r.lastJ = null;
    r.visitJ = null;
    r.mode = 'ride';
    this.pickAction(r, q);
  }
  // End the visit cleanly: ride away out of your area, then cool down before returning later
  depart(r, q) {
    r.job = 'leave'; r.jobT = 14 + Math.random() * 6; r.visitJ = null; r.mode = 'ride';
    const away = q ? Math.atan2(r.c.z - q.z, r.c.x - q.x) : r.c.h;
    r.leaveDir = away + (Math.random() - 0.5) * 1.1;
    r.cool = 36 + Math.random() * 28;
    r.acts = 0;
  }
  // Return a rider to their normal island tour once they've left the player's area
  endVisit(r) {
    r.job = null; r.who = null; r.visitJ = null; r.goal = null; r.acts = 0; r.visitT = 0; r.mode = 'ride';
    // Rejoin the nearest point on their tour leg (or snap cleanly if out of sight)
    const L = r.pack.tour[r.leg];
    let bestS = 0, bestD = 1e9;
    for (let s = 0; s <= L.long; s += 16) {
      const [x, z] = this.point(L, s), d = hyp(x - r.c.x, z - r.c.z);
      if (d < bestD) { bestD = d; bestS = s; }
    }
    r.s = bestS; r.joined = false;
  }
  // Pick the rider's next independent activity near the player
  pickAction(r, q) {
    r.jobT = 0; r.visitJ = null; r.goal = null; r.mode = 'ride';
    if (!q || !this.onLand(q) || r.acts <= 0 || r.visitT <= 0) { this.depart(r, q); return; }

    // 1. Occasionally follow the player over a jump (max 1 follower at a time, max 1-2 jumps per visit)
    const pJ = this.playerJump(q);
    const someoneFollowing = this.riders.some((o) => o !== r && o.live && o.job === 'follow');
    if (pJ && r.follows > 0 && !someoneFollowing && Math.random() < 0.65) {
      r.job = 'follow'; r.visitJ = pJ; r.follows--; r.jobT = 16; return;
    }

    // 2. Usually do a nearby jump of their own, rip donuts in a clear spot, or cruise around the area
    const roll = Math.random();
    const nearJ = this.nearbyJump(q, r, pJ);
    if (nearJ && roll < 0.56) {
      r.job = 'toJump'; r.visitJ = nearJ; r.jobT = 18; return;
    }
    const patch = roll < 0.82 ? this.openPatch(q, r) : null;
    if (patch) {
      r.job = 'toSkid'; r.goal = patch; r.jobT = 12; return;
    }
    if (nearJ) {
      r.job = 'toJump'; r.visitJ = nearJ; r.jobT = 18; return;
    }

    // 3. Independent local cruise to a nearby scenic clear spot (stays clear of player's path)
    const a = q.h + (Math.random() < 0.5 ? 1 : -1) * (0.65 + Math.random() * 1.45);
    const dist = 42 + Math.random() * 48;
    const gx = q.x + Math.cos(a) * dist, gz = q.z + Math.sin(a) * dist;
    if (this.clearSpot(gx, gz, 6)) {
      r.job = 'roam'; r.goal = [gx, gz]; r.jobT = 7 + Math.random() * 5;
    } else {
      this.depart(r, q);
    }
  }
  finishAction(r, q) {
    r.acts--;
    this.pickAction(r, q);
  }
  // If you are riding solo on the island with no nearby riders, send 1-2 ready riders from just outside view to independently visit your area
  summon(us, dt) {
    const q = us.find((c) => this.onLand(c) && c.speed > 4);
    if (!q || this.t < 3) { this.alone = 0; return; }
    let activeNear = 0;
    for (const r of this.riders) if (r.live && r.job !== 'leave' && hyp(q.x - r.c.x, q.z - r.c.z) < 210) activeNear++;
    if (activeNear >= 2) { this.alone = 0; return; }
    const waitT = activeNear === 0 ? ALONE_T : ALONE_T * 2.5;
    if ((this.alone += dt) < waitT) return;
    const ready = this.riders.filter((r) => !r.live && r.cool <= 0)
      .sort((a, b) => hyp(q.x - a.c.x, q.z - a.c.z) - hyp(q.x - b.c.x, q.z - b.c.z));
    this.alone = 0;
    if (!ready.length) return;
    const want = activeNear === 0 && ready.length >= 2 && Math.random() < 0.65 ? 2 : 1;
    const angles = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.9, -1.9, 2.4, -2.4];
    let used = 0;
    for (let k = 0; k < want; k++) {
      const r = ready[k];
      let spot = null;
      for (let i = 0; i < angles.length; i++) {
        const off = angles[(i + used * 3 + Math.floor(Math.random() * 2)) % angles.length];
        const a = q.h + off, dist = 160 + used * 28 + Math.random() * 25;
        const sx = q.x + Math.cos(a) * dist, sz = q.z + Math.sin(a) * dist;
        if (this.clearSpot(sx, sz, 6) && !this.riders.some((o) => o.live && hyp(o.c.x - sx, o.c.z - sz) < 18)) { spot = [sx, sz]; break; }
      }
      if (!spot) continue;
      used++;
      const [sx, sz] = spot, aim = Math.atan2(q.z - sz, q.x - sx) + (Math.random() - 0.5) * 0.45;
      r.mode = 'ride'; r.stuck = 0; r.t = 0;
      r.c.x = sx; r.c.z = sz; r.c.h = aim;
      this.wake(r);
      this.beginVisit(r, q);
    }
  }

  /* ---------- Everybody, once a frame. dt: seconds in the game ---------- */
  update(dt) {
    this.t += dt; const { race } = this; if (this.remote) { race.pal.ride(dt); for (const F of race.pal.others) F.meet(race.player); if (!this.met && this.riders.some((r) => !r.c.gone && hyp(r.c.x - race.player.x, r.c.z - race.player.z) < KIN)) { this.met = true; race.news.push({ type: 'crew' }); } return; }
    const us = race.all.slice(0, 2).filter((c) => !c.gone);
    this.us = us;
    for (const r of this.riders) if (r.cool > 0) r.cool = Math.max(0, r.cool - dt);
    this.summon(us, dt);
    for (const P of this.packs) this.lead(P, us, dt);
    for (const r of this.riders) {
      const c = r.c; let d = 1e9; for (const q of us) d = Math.min(d, hyp(q.x - c.x, q.z - c.z));
      if (!r.live) {
        if (r.job) this.endVisit(r);
        this.coast(r, dt); if (d < NEAR && this.free(r)) this.wake(r);
      } else if (d > GONE && !c.air && r.mode !== 'jump') {
        if (r.job) this.endVisit(r);
        this.sleep(r);
      } else {
        const n = Math.max(1, Math.ceil(dt * 62)); for (let k = 0; k < n; k++) this.ride(r, dt / n);
      }
    }
    // Gentle player-friendly nudge: AI riders yield 85% of any brush so they never knock you off line
    const live = this.riders.filter((r) => r.live);
    for (let a = 0; a < live.length; a++) {
      nudge(race.player, live[a].c, 0.15);
      if (us.length > 1) nudge(us[1], live[a].c, 0);
      for (let b = a + 1; b < live.length; b++) nudge(live[a].c, live[b].c);
    }
    this.look = (this.look || 0) - dt; if (this.look < 0) { this.look = 0.5; this.dress(); }
  }
  // What the whole lot of them is doing, and how individual riders peel off to visit you
  lead(P, us, dt) {
    let near = 1e9, who = null; for (const q of us) for (const r of P.riders) { const d = hyp(q.x - r.c.x, q.z - r.c.z); if (d < near) { near = d; who = q; } }
    if (near < KIN) { P.kin = MATE; if (!this.met && who === this.race.player && P.riders.some((r) => r.live)) { this.met = true; this.race.news.push({ type: 'crew' }); } } else P.kin = Math.max(0, P.kin - dt);
    P.slow = P.kin > 0 && near > FAR ? (near > 130 ? 2 : 1) : 0;

    // Independent per-rider visit check: passing tour riders can independently visit your area if off cooldown
    const riding = who && this.onLand(who);
    for (const r of P.riders) {
      if (!r.live) continue;
      if (r.job) {
        if (r.job !== 'leave') {
          r.visitT -= dt;
          if (!this.met && who === this.race.player && hyp(who.x - r.c.x, who.z - r.c.z) < KIN) { this.met = true; this.race.news.push({ type: 'crew' }); }
          // Opportunity: if the player starts lining up for a jump while this rider is roaming nearby, occasionally tag along
          if (r.job === 'roam' && r.follows > 0 && riding && !this.riders.some((o) => o !== r && o.live && o.job === 'follow')) {
            const pJ = this.playerJump(who);
            if (pJ && hyp(r.c.x - who.x, r.c.z - who.z) < 95 && Math.random() < dt * 1.4) {
              r.job = 'follow'; r.visitJ = pJ; r.follows--; r.jobT = 16;
            }
          }
          if (!riding || (r.visitT <= 0 && r.mode !== 'jump')) this.depart(r, who);
        }
        continue;
      }
      // Tour rider spots an actively riding player nearby: independently peel off for a short neighborhood visit
      if (riding && who.speed > 6 && r.cool <= 0 && r.mode === 'ride' && hyp(who.x - r.c.x, who.z - r.c.z) < SEEK) {
        const visitingNow = this.riders.filter((o) => o.live && o.job && o.job !== 'leave').length;
        if (visitingNow < 3) this.beginVisit(r, who);
      }
    }

    // Sliding about (tour riders only): they go on together, when they have had enough of it
    const skid = P.riders.filter((r) => !r.job && r.mode === 'skid'); if (skid.length) { P.spun += dt; const most = RING.long + (P.kin > 0 ? RING.more : 0); for (const r of skid) if (P.riders.some((q) => !q.job && q.k > r.k) ? r.t > 3 : P.spun > most + r.n * 0.7 && this.close(r) || P.spun > most + 14) this.on(r); } else P.spun = 0;
    // Standing at a run-up (tour riders only): the last of them first, and at once if somebody is over already
    const wait = P.riders.filter((r) => !r.job && r.mode === 'wait').sort((a, b) => a.k - b.k || a.n - b.n); if (!wait.length) { P.held = P.off = 0; return; } P.held += dt; if (P.off > 0) { P.off -= dt; return; }
    const r = wait[0], { J } = P.tour[r.leg]; if (!P.riders.some((q) => q !== r && !q.job && (q.k > r.k || (q.k === r.k && q.mode === 'jump')))) {
      const ahead = who && (who.x - J.x) * J.c + (who.z - J.z) * J.sn > 20 - J.run && near < 90 && who.speed > 12; // you go first: they follow
      const ready = P.kin > 0 ? near < 40 ? P.held > 1.5 && (hyp(who.vx, who.vz) > 3 || P.held > 9) : P.held > 16 : P.held > 0.8; if (!ahead && !(wait.length === P.riders.filter((o) => !o.job).length ? ready : P.held > 24)) return;
    }
    if (P.off > -6 && this.crossing(J)) { P.off -= dt; return; } this.go(r); P.off = 1.15 + Math.random() * 0.5; if (wait.length === 1) P.held = 0;
  }
  go(r, customJ = null) {
    const J = customJ || r.pack.tour[r.leg].J;
    r.visitJ = customJ; r.mode = 'jump'; r.stuck = 0; r.t = 0; r.s = -J.run; r.cap = J_CAP(J);
    r.lane = r.side = [0, 2.0, -2.0][(r.n + r.k) % 3];
  }
  // Is a car about to cross the run-up?
  crossing(J) { const m = J.run / 2; for (const V of this.race.traffic?.near(J.x - J.c * m, J.z - J.sn * m, m + 30) || []) { const dx = V.x - J.x, dz = V.z - J.z, d = dx * J.c + dz * J.sn, a = dz * J.c - dx * J.sn, v = V.vz * J.c - V.vx * J.sn; if (d > 3 - J.run && d < 3 && (Math.abs(a) < 7 || (a * v < 0 && Math.abs(a / v) < 3.2))) return true; } return false; }
  // You made one while they were looking: up they go
  cheer(p = this.race.player) { let k = 0; for (const r of this.riders) if (r.live && r.mode !== 'jump' && hyp(r.c.x - p.x, r.c.z - p.z) < 130) r.hop = 0.25 + 0.22 * k++; }

  /* ---------- Nobody near ---------- */
  coast(r, dt) {
    const L = r.pack.tour[r.leg]; if (r.mode === 'wait') return this.lay(r); r.s += (r.mode === 'skid' ? RING.v : COAST) * dt; if (r.mode === 'ride' && r.s >= L.long) { if (L.S) this.spin(r); else if (this.close(r)) { this.go(r); r.s = 6 - L.J.run - r.n * 7; } else r.mode = 'wait'; } if (r.mode === 'skid') r.t += dt; if (r.mode === 'jump' && r.s > L.J.gap + L.J.flat + 40) this.on(r); this.lay(r);
  }
  // Can it start riding here: on the ground, and not on top of somebody
  free(r) { const { J } = r.pack.tour[r.leg]; if (r.mode === 'jump' && r.s > -J.len - 30) return false; const c = r.c; return !this.riders.some((q) => q !== r && q.live && hyp(q.c.x - c.x, q.c.z - c.z) < 4); }
  // On their way they go over a bridge, never under it
  down(r, x, z, h, v) { setDown(this.w, r.c, x, z, h, v); if (r.mode === 'ride') { const n = this.bridge(x, z); if (n) r.c.y = Math.max(r.c.y, n.y); } }
  bridge(x, z) { const n = this.w.roads.near(x, z, this.w.q); return n && n.bridge && n.d < n.R.half + 0.7 ? n : null; }
  wake(r) { const c = r.c; this.down(r, c.x, c.z, c.h, r.mode === 'wait' ? 0 : r.mode === 'skid' ? 14 : 24); c.gone = false; r.live = true; r.stuck = 0; r.lost = 0; r.x = c.x; r.z = c.z; }
  sleep(r) { r.live = false; r.c.gone = true; r.c.air = false; r.c.inWater = false; r.hop = 0; }

  // Obstacle + polite player-yield steering used by independent visiting riders so they NEVER get in your way
  avoid(r, c, q) {
    const { w, race } = this, fx = Math.cos(c.h), fz = Math.sin(c.h);
    let dodge = 0, slow = 99;
    // Yield cleanly around the player's forward lane and personal space
    if (q && !q.gone && !c.air) {
      const dx = c.x - q.x, dz = c.z - q.z, d = hyp(dx, dz);
      const qx = Math.cos(q.h), qz = Math.sin(q.h);
      const pOn = dx * qx + dz * qz, pSide = dz * qx - dx * qz; // where AI is relative to player's nose
      if (d < 13) {
        const away = wrap(Math.atan2(dz, dx) - c.h);
        dodge += clamp(away, -1, 1) * 1.15;
        slow = Math.min(slow, 12);
      } else if (pOn > -2 && pOn < 28 && Math.abs(pSide) < 11) {
        // Ahead of the player: peel smoothly out of their path!
        const outAngle = Math.atan2(qz * (pSide >= 0 ? 0.2 : -0.2) + qx * (pSide >= 0 ? 1 : -1), qx * (pSide >= 0 ? 0.2 : -0.2) - qz * (pSide >= 0 ? 1 : -1));
        dodge += clamp(wrap(outAngle - c.h), -1, 1) * 1.25;
        if (pOn < 16 && Math.abs(pSide) < 6) slow = Math.min(slow, 10);
      }
    }
    for (const B of w.near48(c.x + fx * 12, c.z + fz * 12)) {
      const bx = B.x - c.x, bz = B.z - c.z, on = bx * fx + bz * fz, side = bz * fx - bx * fz;
      const reach = Math.max(B.l, B.w) * 0.52 + 4.5;
      if (on > 0 && on < reach + 15 && Math.abs(side) < reach) dodge += side > 0 ? -0.95 : 0.95;
    }
    if (w.ground(c.x + fx * 16, c.z + fz * 16) < 0.35 || hyp(c.x + fx * 16 - CRATER.x, c.z + fz * 16 - CRATER.z) < CRATER.hole + 8) {
      const gL = w.ground(c.x + Math.cos(c.h - 0.85) * 18, c.z + Math.sin(c.h - 0.85) * 18);
      const gR = w.ground(c.x + Math.cos(c.h + 0.85) * 18, c.z + Math.sin(c.h + 0.85) * 18);
      dodge += gR > gL ? 1.15 : -1.15;
    }
    for (const V of race.traffic?.near(c.x, c.z, 36) || []) {
      const rx = V.x - c.x, rz = V.z - c.z, on = rx * fx + rz * fz;
      if (on > -2 && on < 28 && Math.abs(V.y - c.y) < 3.5 && Math.abs(rz * fx - rx * fz) < 5) dodge += rz * fx - rx * fz > 0 ? -0.85 : 0.85;
    }
    return [dodge, slow];
  }

  /* ---------- One of them, really riding ---------- */
  ride(r, dt) {
    const c = r.c, { race, w } = this, P = r.pack, L = P.tour[r.leg], J = r.visitJ || L.J, S = L.S;
    const cmd = { steer: 0, throttle: 0, brake: false, response: 9, manual: true, use: false, trick: 0, turn: 0 };

    if (r.job && r.mode !== 'jump' && r.mode !== 'skid') {
      // Independent neighborhood activities: heading to a nearby jump, tagging along behind player on 1 jump, heading to donuts, roaming, or leaving
      const q = r.who, v = Math.max(0, c.speed);
      r.jobT -= dt;
      let tx = c.x + Math.cos(c.h) * 30, tz = c.z + Math.sin(c.h) * 30, wantV = PACED, done = false;

      if (r.job === 'leave') {
        tx = c.x + Math.cos(r.leaveDir) * 60; tz = c.z + Math.sin(r.leaveDir) * 60; wantV = PACED + 2;
        if (r.jobT <= 0 || (q && hyp(c.x - q.x, c.z - q.z) > 250)) { this.endVisit(r); return; }
      } else if ((r.job === 'toJump' || r.job === 'follow') && r.visitJ) {
        const TJ = r.visitJ, runS = TJ.run - 8;
        const rx = TJ.x - TJ.c * runS, rz = TJ.z - TJ.sn * runS;
        const d = (c.x - TJ.x) * TJ.c + (c.z - TJ.z) * TJ.sn, a = (c.z - TJ.z) * TJ.c - (c.x - TJ.x) * TJ.sn;
        const dStart = hyp(rx - c.x, rz - c.z);
        // If following the player over a jump, wait slightly behind if the player is right on the ramp so we never cut them off!
        const playerOnRamp = r.job === 'follow' && q && (() => {
          const pd = (q.x - TJ.x) * TJ.c + (q.z - TJ.z) * TJ.sn, pa = Math.abs((q.z - TJ.z) * TJ.c - (q.x - TJ.x) * TJ.sn);
          return pd > -TJ.run - 6 && pd < 4 && pa < 14;
        })();
        const lined = (dStart < 24 || (d > -TJ.run - 8 && d < -TJ.len - 18 && Math.abs(a) < 12)) && Math.abs(wrap(TJ.h - c.h)) < 1.25;
        if (lined && !playerOnRamp && !this.crossing(TJ)) {
          this.go(r, TJ);
          r.lastJ = TJ;
        } else if (r.jobT <= 0) {
          this.finishAction(r, q);
        } else {
          tx = rx; tz = rz;
          wantV = playerOnRamp && dStart < 28 ? 5 : dStart < 26 ? 18 : PACED + 2;
        }
      } else if (r.job === 'toSkid' && r.goal) {
        tx = r.goal[0]; tz = r.goal[1];
        const dist = hyp(tx - c.x, tz - c.z);
        if (dist < 14) {
          r.mode = 'skid'; r.t = 0; r.s = 0; r.mid = r.goal; r.dir = Math.random() < 0.5 ? 1 : -1;
          r.flip = 4 + Math.random() * 2.5; r.jobT = 5.5 + Math.random() * 3.5;
        } else if (r.jobT <= 0) {
          this.finishAction(r, q);
        } else {
          wantV = dist < 24 ? 17 : PACED;
        }
      } else if (r.job === 'roam' && r.goal) {
        tx = r.goal[0]; tz = r.goal[1];
        if (hyp(tx - c.x, tz - c.z) < 18 || r.jobT <= 0) done = true;
        wantV = 26;
      } else {
        done = true;
      }

      if (done) {
        this.finishAction(r, q);
      } else if (r.mode === 'ride') {
        const turn = wrap(Math.atan2(tz - c.z, tx - c.x) - c.h);
        const [dodge, slow] = this.avoid(r, c, q);
        const most = Math.min(slow, clamp(wantV * (1 - 0.5 * Math.min(1, Math.abs(turn))), 5, PACED + 4));
        cmd.steer = clamp(turn * 2.1 + dodge, -1, 1);
        cmd.throttle = v < most ? 1 : 0.08;
        cmd.brake = v > most + 5;
        cmd.response = 12;
      }
    } else if (r.mode === 'ride') {
      // Along the tour way: the nearest place on it from here on, and a look at what comes after that
      let s = r.s, least = 1e9; for (let q = r.s; q <= Math.min(L.long, r.s + 10); q += 1) { const [x, z] = this.point(L, q), d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d < least) { least = d; s = q; } } r.s = s; const left = L.long - s, v = Math.max(0, c.speed), see = 7 + v * 0.42, flow = S || (left < 80 && this.flows(r, this.us)), last = !flow && left < see + 6, [px, pz, ph] = flow ? this.ahead(L, s + see) : this.point(L, s + see), [sx, sz] = S ? this.ring(r).map((v, i) => v + (i ? -Math.cos(ph) : Math.sin(ph)) * RING.r) : this.spot(r), near = hyp(sx - c.x, sz - c.z);
      const wide = r.lane * clamp(left / 40, 0, 1), close = last || (S && left < 34), x = close ? sx : px - Math.sin(ph) * wide, z = close ? sz : pz + Math.cos(ph) * wide, turn = wrap(Math.atan2(z - c.z, x - c.x) - c.h), [, , h1] = this.ahead(L, s + 6), [, , h2] = this.ahead(L, s + 20 + v * 0.7), bend = Math.abs(wrap(h2 - h1)) + Math.abs(turn) * 0.6;
      if ((r.next -= dt) < 0) { r.next = 1.5 + Math.random() * 3; r.mood = Math.random() * 4 - 1.5; if (Math.random() < 0.5) r.side = (Math.random() - 0.5) * 5; } let push = r.mood, block = 99;
      for (const q of P.riders) if (q !== r && q.live && !q.job) { const gap = q.k === r.k ? (q.mode === 'ride' ? q.s : L.long + 40) - s : q.k > r.k ? 60 : -60; push += clamp(gap / 14, -1, 1) * (gap > 0 ? 3.5 : 5); if (gap < -90 || q.k < r.k) push -= 6; if (gap > 0 && gap < 13 && q.mode === 'ride') { if (Math.abs(q.lane - r.lane) < 1.5) { r.side = q.lane > 0 ? q.lane - 2.6 : q.lane + 2.6; if (gap < 4.5) block = Math.max(5, q.c.speed - 1); } } if (q.k === r.k && q.mode === 'jump' && left < 30 && !S) { const d = (q.c.x - c.x) * J.c + (q.c.z - c.z) * J.sn; if (d > 0 && d < 10) block = Math.max(9, q.c.speed - 3); } } r.lane += clamp(r.side - r.lane, -3.2 * dt, 3.2 * dt);
      let most = Math.min(clamp((PACED + push) * (1 - 0.6 * bend), 8, PACED + 6), block); if (S) most = Math.min(most, Math.sqrt(RING.v ** 2 + 2 * 11 * Math.max(0, left - 12))); else if (!flow) most = Math.min(most, Math.sqrt(2 * 13 * Math.max(0, (last ? near : left) - 1)) + 1.5); if (P.slow) most = Math.min(most, P.slow > 1 ? 6 : 15);
      let aside = 0; for (const V of race.traffic?.near(c.x, c.z, 40) || []) { const rx = V.x - c.x, rz = V.z - c.z, cs = Math.cos(c.h), sn = Math.sin(c.h), on = rx * cs + rz * sn; if (on < -3 || Math.abs(V.y - c.y) > 3.5) continue; const ux = V.vx - c.vx, uz = V.vz - c.vz, t = clamp(-(rx * ux + rz * uz) / (ux * ux + uz * uz || 1), 0, 1.6); if (hyp(rx + ux * t, rz + uz * t) > 2.8 + V.D.l * 0.42) continue; if (Math.abs(Math.cos(V.h - c.h)) > 0.7) { aside = rz * cs - rx * sn > 0 ? -1 : 1; most = Math.min(most, 20); } else most = Math.min(most, 2.5); }
      cmd.steer = clamp(turn * 2.1 + aside, -1, 1); cmd.throttle = v < most ? 1 : 0.05; cmd.brake = v > most + 4; if (S ? near < 5 || left < 3 : last && (near < 2.5 || (near < 7 && (Math.abs(turn) > 1.2 || v < 1.5)))) { if (S) { this.spin(r); const [mx, mz] = r.mid; r.dir = (mz - c.z) * Math.cos(c.h) - (mx - c.x) * Math.sin(c.h) > 0 ? 1 : -1; } else r.mode = 'wait'; } else if (flow && !S && left < 4) { if (Math.abs(wrap(J.h - c.h)) < 1.1) this.go(r); else r.mode = 'wait'; }
    } else if (r.mode === 'wait') { // to a stand, and round to face the ramp
      cmd.brake = c.speed > 0.6; if (Math.abs(c.speed) < 4) { const turn = wrap(J.h - c.h); c.h = wrap(c.h + clamp(turn, -1, 1) * Math.min(1, dt * 2.4)); if (Math.abs(c.speed) < 0.7) { c.vx *= Math.exp(-6 * dt); c.vz *= Math.exp(-6 * dt); } }
    } else if (r.mode === 'skid') { // donuts: works for both tour open spots and independent neighborhood donuts!
      const anchor = r.job ? r.goal : S;
      const v = hyp(c.vx, c.vz), ux = v > 1 ? c.vx / v : Math.cos(c.h), uz = v > 1 ? c.vz / v : Math.sin(c.h), [mx, mz] = r.mid ||= (r.job ? r.goal : this.ring(r)); r.t += dt;
      if (r.t > r.flip && anchor) {
        r.dir = -r.dir; r.flip = r.t + 5 + Math.random() * 4;
        const ax = Array.isArray(anchor) ? anchor[0] : anchor.x, az = Array.isArray(anchor) ? anchor[1] : anchor.z;
        const x = c.x - uz * r.dir * RING.r - ax, z = c.z + ux * r.dir * RING.r - az, k = Math.min(1, 8 / (hyp(x, z) || 1));
        r.mid = [ax + x * k, az + z * k];
      }
      const dx = mx - (c.x - uz * r.dir * RING.r), dz = mz - (c.z + ux * r.dir * RING.r), out = hyp(mx - c.x, mz - c.z) > 22, turn = wrap(Math.atan2(mz - c.z, mx - c.x) - c.h);
      cmd.steer = out ? clamp(turn * 2.1, -1, 1) : r.dir * (1 - clamp((dx * ux + dz * uz) / 5, 0, 0.44));
      cmd.throttle = v < RING.v ? 1 : 0.05; cmd.brake = v > RING.v + 7; cmd.response = 14;
      if (r.job && (r.jobT -= dt) <= 0) { r.mode = 'ride'; this.finishAction(r, r.who); }
    } else if (J) {
      // Running up & flying over a jump (works for both tour jumps and independent nearby jumps!)
      const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn, a = (c.z - J.z) * J.c - (c.x - J.x) * J.sn - r.lane, off = wrap(J.h - Math.atan2(a, 16 + Math.max(0, c.speed) * 0.7) - c.h);
      cmd.steer = c.speed < 1 ? 0 : clamp(off * 2.2, -1, 1); cmd.throttle = c.speed < r.cap ? 1 : 0.12; cmd.brake = c.speed > r.cap + 3; cmd.response = 14; r.t += dt;
      if (!c.air && d < -2 && d > -90 && c.speed > 8 && c.speed < J.right) { const push = Math.min(11, (J.right ** 2 - c.speed ** 2) / (-2 * d)) * dt; c.vx += Math.cos(c.h) * push; c.vz += Math.sin(c.h) * push; }
      if (!c.air && !(c.flipT > 0) && d > J.gap + J.flat * 0.5 + 6) {
        if (r.visitJ) { r.visitJ = null; r.mode = 'ride'; this.finishAction(r, r.who); } else this.on(r);
      }
    }

    if (r.hop > 0) { r.hop -= dt; cmd.use = r.hop < 0.1 && r.hop > 0; }
    if (!c.air) { c.acted = false; c.show = null; } else if (!c.acted && c.airT > 0.12 && r.mode === 'jump') { c.acted = true; cmd.trick = showOff(race.sky, c) || showOff(race.sky, c); } if (c.air) cmd.turn = showing(c);
    const was = c.air; step(w, race.sky, c, cmd, dt, race.traffic); c.tricked = null; c.flow = Math.min(c.flow, 1);
    if (!was && c.air && r.mode === 'jump' && J) { const d = (c.x - J.x) * J.c + (c.z - J.z) * J.sn, v = hyp(c.vx, c.vz); if (d > -4 && d < 6 && (c.vx * J.c + c.vz * J.sn) / (v || 1) > 0.96) c.arc = { ...J, x: J.x - J.sn * r.lane, z: J.z + J.c * r.lane }; }
    if (c.felled) { race.news.push(...c.felled); c.felled = null; } c.leapt = false; c.inWater = !c.air && c.y < -0.25; if (c.inWater && !c.wasWet) c.entered = Math.max(c.entered, c.speed); c.wasWet = c.inWater;
    // Lost in the deep or the lava, or getting nowhere: recover cleanly
    const deep = (c.y < RIDE.deep && c.under !== 'bridge') || (hyp(c.x - CRATER.x, c.z - CRATER.z) < CRATER.hole && c.y < CRATER.floor + 3), held = r.mode === 'wait' || c.air || c.flipT > 0 || (!r.job && r.mode === 'ride' && P.slow > 1);
    if (hyp(c.x - r.x, c.z - r.z) > 3 || held) { r.x = c.x; r.z = c.z; r.stuck = 0; } else r.stuck += dt;
    if (deep || r.stuck > (r.job ? 3.2 : 2.6) || (r.mode === 'ride' && !r.job && this.astray(r)) || (r.mode === 'jump' && r.t > 16)) this.help(r);
  }
  astray(r) { const [x, z] = this.point(r.pack.tour[r.leg], r.s), d = hyp(r.c.x - x, r.c.z - z); if (d < 16) r.joined = true; if (d > (r.joined ? 75 : 190)) return true; const n = r.c.air ? null : this.bridge(x, z); return !!n && r.c.y < n.y - 8; } // or fallen off a bridge
  help(r) {
    this.helped = (this.helped || 0) + 1;
    if (r.job) {
      if (r.visitJ || r.mode === 'jump') { r.visitJ = null; r.mode = 'ride'; this.finishAction(r, r.who); }
      else if (r.job !== 'leave') this.depart(r, r.who);
      else { this.endVisit(r); return; }
      const q = r.who;
      if (q && hyp(r.c.x - q.x, r.c.z - q.z) < 260) {
        // Gentle local unstuck onto clear dry ground without teleporting into the player's face
        const a = Math.atan2(r.c.z - q.z, r.c.x - q.x);
        const nx = r.c.x + Math.cos(a) * 10, nz = r.c.z + Math.sin(a) * 10;
        if (this.clearSpot(nx, nz, 3)) { this.down(r, nx, nz, a, 8); r.c.invuln = 1.2; r.x = nx; r.z = nz; r.stuck = 0; return; }
      }
      this.endVisit(r);
    }
    if (r.mode === 'jump') this.on(r); else r.s = Math.min(r.pack.tour[r.leg].long, r.s + 9);
    const [x, z, h] = this.point(r.pack.tour[r.leg], r.s);
    this.down(r, x, z, h, 9); r.c.invuln = 1.2; r.x = x; r.z = z; r.stuck = 0;
  }

  /* ---------- With a friend: whoever was here first looks after them, the other one only sees them (together.js) ---------- */
  // Where everybody is, for the maps and for taking over. Six numbers each
  roll() { return this.riders.flatMap((r) => [Math.round(r.c.x), Math.round(r.c.z), r.c.h, r.leg, MODE.indexOf(r.mode), r.s]); }
  read(v) {
    if (v.length !== this.riders.length * 6 || !v.every(Number.isFinite)) return false; this.riders.forEach((r, k) => { const [x, z, h, leg, mode, s] = v.slice(k * 6, k * 6 + 6); const L = r.pack.tour[leg]; if (!L || !MODE[mode] || (mode > 0 && !L[mode === 3 ? 'S' : 'J']) || Math.abs(x) > 5000 || Math.abs(z) > 5000) return; r.leg = r.k = leg; r.mode = MODE[mode]; r.s = clamp(s, -400, 5000); if (r.c.gone) { r.c.x = x; r.c.z = z; r.c.h = h; } }); return true;
  }
  // The other one is looking after them from now on, or no longer
  leave(on) { if (on === this.remote) return; this.remote = on; for (const r of this.riders) { this.sleep(r); r.c.far = on; if (r.job) this.endVisit(r); } if (!on) for (const P of this.packs) { P.held = P.off = P.spun = 0; const n = P.tour.length, most = Math.max(...P.riders.map((r) => r.k)); for (const r of P.riders) { if (most - r.k > n / 2) r.k += n; r.t = 0; r.flip = 99; r.mid = null; if (r.mode === 'jump') r.cap = J_CAP(P.tour[r.leg].J); } } }
}
const MODE = ['ride', 'wait', 'jump', 'skid']; // as a number, for a friend
// As fast as it takes and not much more, for a jump where that will do
const J_CAP = (J) => (J.try === 1 ? J.right + Math.random() * 7 : J.try === 3 ? J.right : 99);
