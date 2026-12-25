// Things on the track you can interact with: pickups, oil slicks, shockwaves
// and the crowd. Pure logic, no rendering, so it can be tested on its own.
import { locate } from './track.js';
import { TUNE, spinOut } from './sim.js';
import { Things, spot } from './things.js';
import { Gear } from './gear.js';
import { rollOver } from './crash.js';

export const PLAY = {
  slickLife: 30, slickReach: 3.6, slickHits: 5, slickMax: 14,
  blast: 25, blastPush: 24, blastRoll: 9, // shockwave radius and shove, and how near it rolls a car right over
  drag: 0.975, // speed kept for each spectator you hit
};
const CROWD = 0.4; // small groups, so the road stays the thing you look at
const rand = (a, b) => a + Math.random() * (b - a);

export class Play {
  constructor(T, { crowd = 1 } = {}) {
    this.T = T; this.ground = null; this.events = []; this.boxes = []; this.slicks = []; this.groups = []; this.ids = 0; this.duel = null; // ids: of oil slicks. Two apart, so that two players never use the same one
    this.gear = new Gear(this); this.boxes = this.gear.boxes;
    this.things = new Things(this); this.avoid = [];
    for (const C of T.map.crowds || []) this.gather(C, crowd);
  }

  // Stands a small group behind the wall, off the road. brave: true puts some of them on the track side.
  gather({ side = 'out', n = 22, spread = 13, brave = false, ...where }, density) {
    const T = this.T, c = spot(T, where), people = [];
    let bend = 0; for (let k = -14; k <= 14; k++) bend += T.k[T.next(c, k)];
    const sides = side === 'both' ? [-1, 1] : [side === 'out' ? -Math.sign(bend) || 1 : side];
    for (const s of sides) for (let k = 0; k < Math.round((n * density * CROWD) / sides.length); k++) {
      const free = (q) => !(T.gap[q] || T.wild[q] || T.closed[q] || T.cut[q] || T.drop[q] & (s < 0 ? 1 : 2) || (T.bridge[q] && !brave)); let i = c, tries = 0; do i = T.next(c, Math.round(rand(-spread, spread) * (1 + tries / 10))); while (!free(i) && tries++ < 30); if (!free(i)) continue; // looks a little further along for somewhere to stand
      const lim = T.limit[i], hard = T.edge[i] === 'wall' || T.edge[i] === 'tyres';
      const behind = !brave || (!T.bridge[i] && k % 5 < (hard ? 3 : 2));
      const lat = s * (behind ? lim + rand(2.7, 6.2) : rand(hard ? 7.5 : 7.2, lim - 0.5));
      const x = T.x[i] + T.nx[i] * lat, z = T.z[i] + T.nz[i] * lat;
      people.push({ behind, i, hx: x, hz: z, hy: T.high(i, lat), hh: Math.atan2(T.z[i] - z, T.x[i] - x) + rand(-0.35, 0.35) });
    }
    this.groups.push({ x: T.x[c], y: T.y[c], z: T.z[c], people, busy: false, near: 0 });
  }

  // Animals stand along both edges of the road. The middle stays clear.
  herd(H) {
    const T = this.T, c = spot(T, H), people = [];
    for (let k = 0; k < H.n; k++) {
      const i = T.next(c, Math.round(rand(-H.spread, H.spread))), w = T.limit[i] - 1.2, lat = (k % 2 ? 1 : -1) * rand(w * 0.8, w);
      people.push({ kind: H.kind, behind: false, i, hx: T.x[i] + T.nx[i] * lat, hz: T.z[i] + T.nz[i] * lat, hy: T.high(i, lat), hh: rand(-3, 3) });
    }
    this.groups.push({ kind: H.kind, x: T.x[c], y: T.y[c], z: T.z[c], people, busy: false, near: 0 });
  }

  // Hands over the real ground so people stand on it, and drops anyone in a silly place.
  settle(height, ok) {
    this.ground = this.T.groundAt = height;
    for (const G of this.groups) {
      G.people = G.people.filter((p) => { p.hy = this.floor(p.hx, p.hz, p); return !p.behind || ok(p.hx, p.hz, this.T.y[p.i]); });
    }
    this.reset();
  }
  reset() {
    this.slicks.length = this.events.length = 0; this.things.reset();
    this.gear.reset();
    for (const G of this.groups) { G.busy = false; G.near = 0; for (const p of G.people) this.home(p); }
  }
  home(p) { Object.assign(p, { x: p.hx, y: p.hy, z: p.hz, vx: 0, vy: 0, vz: 0, h: p.hh, state: 'cheer', t: 0, rx: 0, rz: 0, sx: 0, sz: 0, nerve: Math.random(), bounced: false }); }

  // Height underfoot at a point, including walking over the top of the walls.
  floor(x, z, p) {
    const T = this.T, i = (p.i = locate(T, x, z, p.i)); if (T.wild[i]) return Math.max(-999, T.lay(x, z));
    const across = (x - T.x[i]) * T.nx[i] + (z - T.z[i]) * T.nz[i], lat = Math.abs(across), road = T.high(i, Math.max(-12.6, Math.min(12.6, across)));
    const hard = T.edge[i] === 'wall' || T.edge[i] === 'tyres';
    if (hard && lat > 9.8 && lat < 11.2) return road + 1.55;
    const sea = T.dry ? -999 : -0.5;
    if (this.ground && T.bridge[i] && lat > T.limit[i] + 2.2 && !T.cut[i]) return Math.max(sea, this.ground(x, z)); // over the side
    if (!this.ground || T.bridge[i] || (hard && lat <= 9.8 + T.wide[i]) || T.surf[i] === 'tarmac' && lat <= T.limit[i]) return road;
    return Math.max(sea, this.ground(x, z));
  }

  emit(type, at, extra) { if (this.duel && !this.duel.hears(type, at, extra)) return; this.events.push({ type, x: at.x, y: at.y, z: at.z, ...extra }); if (this.events.length > 200) this.events.shift(); }

  update(dt, race) {
    const { T } = this, cars = race.cars;
    this.gear.update(dt, race);
    // Using what you hold
    for (const c of cars) {
      if (c.item && !c.out && !c.far && !race.human(c)) this.think(c, cars, dt);
      if (c.fire === 'shock') { c.fire = null; this.blast(c, cars); }
      if (c.fire === 'oil' && !c.air && !T.gap[c.i] && !T.gap[T.next(c.i, -5)]) { c.fire = null; this.spill(c); }
    }
    // Oil
    for (const s of this.slicks) {
      s.age += dt;
      for (const c of cars) if (!c.far && !c.air && !c.spin && !c.invuln && !(c.id === s.owner && s.age < 1.5) && s.hits < PLAY.slickHits && Math.hypot(c.x - s.x, c.z - s.z) < PLAY.slickReach && Math.abs(c.y - s.y) < 2 && c.speed > 6) {
        s.hits++; if (spinOut(c, 1.5, 3)) this.emit('spin', c, { car: c.id, by: s.owner, slick: s.id });
      }
    }
    this.slicks = this.slicks.filter((s) => s.age < PLAY.slickLife && s.hits < PLAY.slickHits);
    this.things.update(dt, race); this.avoid = [...this.slicks, ...this.things.solid];
    // Crowd: groups with nobody near and nobody moving cost nothing.
    for (const G of this.groups) {
      const close = cars.filter((c) => Math.abs(c.x - G.x) < 48 && Math.abs(c.z - G.z) < 48 && Math.abs(c.y - G.y) < 7);
      G.near += ((close.length ? 1 : 0) - G.near) * Math.min(1, dt * 3);
      if (!close.length && !G.busy) continue;
      G.busy = false;
      for (const p of G.people) { this.person(p, close, dt); if (p.state !== 'cheer') G.busy = true; }
    }
  }

  // Computer drivers hold an item briefly, then use it when it will do some good.
  think(c, cars, dt) {
    c.itemT += dt;
    if (c.itemT < c.eager) return;
    const T = this.T, fair = c.item === 'turbo' || c.item === 'rocket' || c.item === 'shield' ? this.gear.wise(c, cars) : c.item === 'shock'
      ? cars.some((o) => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 14 && Math.abs(o.y - c.y) < 3)
      : cars.some((o) => { const b = T.ahead(o.i, c.i); return o !== c && b > 5 && b < 24 && Math.abs(o.lat - c.lat) < 3.5; });
    if (fair || c.itemT > 11) { c.fire = c.item; c.item = null; }
  }

  spill(c) {
    const x = c.x - Math.cos(c.h) * 4.4, z = c.z - Math.sin(c.h) * 4.4, T = this.T, i = locate(T, x, z, c.i);
    const lat = (x - T.x[i]) * T.nx[i] + (z - T.z[i]) * T.nz[i];
    const s = { id: (this.ids += 2), owner: c.id, x, z, i, lat, y: T.wild[i] ? T.lay(x, z) : T.high(i, lat), age: 0, hits: 0 };
    this.slicks.push(s); if (this.slicks.length > PLAY.slickMax) this.slicks.shift();
    this.emit('oil', s, { car: c.id });
  }

  blast(c, cars) {
    const T = this.T; this.emit('shock', c, { car: c.id });
    for (const o of cars) {
      const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz);
      if (o === c || d > PLAY.blast || Math.abs(o.y - c.y) > 4 || o.invuln || o.out) continue;
      const k = 1 - (d / PLAY.blast) * 0.6, l = d || 1;
      if (!spinOut(o, 0.9, 1)) continue; // saved by a shield
      this.emit('blasted', o, { car: o.id, by: c.id });
      o.vx += (dx / l) * PLAY.blastPush * k; o.vz += (dz / l) * PLAY.blastPush * k; o.hit = Math.max(o.hit, 9 * k);
      // Hop, unless a jump is coming up: losing the ramp would be too cruel.
      let ramp = false; for (let q = 0; q < 26; q++) if (T.gap[T.next(o.i, q)]) ramp = true;
      if (!o.air && !ramp && d < PLAY.blastRoll) rollOver(o, Math.sign(-dx * Math.sin(o.h) + dz * Math.cos(o.h)) || 1, 16, c.id);
      else if (!o.air && !ramp) { o.air = true; o.vy = 6.5 * k; o.y += 0.1; }
    }
    for (const G of this.groups) if (Math.hypot(G.x - c.x, G.z - c.z) < 40) for (const p of G.people) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1;
      if (d < PLAY.blast - 2 && Math.abs(p.y - c.y) < 5) { G.busy = true; this.fling(p, (dx / d) * 13, rand(8, 13), (dz / d) * 13); c.bowled++; }
    }
  }

  fling(p, vx, vy, vz) { Object.assign(p, { state: 'fly', vx, vy, vz, t: 0, bounced: false, y: p.y + 0.1, sx: rand(-11, 11), sz: rand(-11, 11) }); }

  person(p, cars, dt) {
    const { T } = this;
    for (const c of cars) {
      const dx = p.x - c.x, dz = p.z - c.z;
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || Math.abs(c.y - p.y) > 1.7) continue;
      const cs = Math.cos(c.h), sn = Math.sin(c.h), f = dx * cs + dz * sn, s = -dx * sn + dz * cs, v = Math.hypot(c.vx, c.vz);
      if (Math.abs(f) < 2.6 * c.size && Math.abs(s) < 1.5 * c.size && !(p.state === 'fly' && p.t < 0.35)) {
        const out = Math.sign(s) || 1;
        if (v > 6) {
          const k = rand(0.5, 0.85), w = out * rand(1, 6);
          this.fling(p, c.vx * k - sn * w, (p.kind === 'chicken' || p.kind === 'ant' || p.kind === 'bunny' ? 7 : 5) + Math.min(9, v * 0.24) * rand(0.6, 1.1), c.vz * k + cs * w);
          c.vx *= PLAY.drag; c.vz *= PLAY.drag; if (p.kind) c.animals++; else c.bowled++; this.emit('bowl', p, { car: c.id, kind: p.kind });
        } else { p.x -= sn * out * 3 * dt; p.z += cs * out * 3 * dt; if (p.state === 'cheer') p.state = 'back'; }
      } else if (p.kind && p.state !== 'fly' && p.state !== 'down' && p.state !== 'run' && v > 9 && p.nerve < (p.kind === 'sheep' ? 0.7 : 0.88)) {
        // Animals bolt early, away from the car's path
        const t = (dx * c.vx + dz * c.vz) / (v * v), miss = (-dx * c.vz + dz * c.vx) / v;
        if (t > 0 && t < 0.75 && Math.abs(miss) < 4.5) {
          const o = (Math.sign(miss) || 1) * rand(8, 12), f2 = rand(2, 6);
          p.state = 'run'; p.t = rand(0.6, 1.1); p.vx = (-c.vz / v) * o + (c.vx / v) * f2; p.vz = (c.vx / v) * o + (c.vz / v) * f2; p.h = Math.atan2(p.vz, p.vx); if (Math.random() < 0.4) this.emit('startle', p, { kind: p.kind });
        }
      } else if (!p.kind && p.state === 'cheer' && p.nerve < 0.4 && v > 12) {
        // The nervous ones dive clear at the last moment.
        const t = (dx * c.vx + dz * c.vz) / (v * v), miss = (-dx * c.vz + dz * c.vx) / v;
        if (t > 0 && t < 0.42 && Math.abs(miss) < 2.3) {
          const o = (Math.sign(miss) || 1) * rand(7, 10);
          this.fling(p, (-c.vz / v) * o, rand(5, 7), (c.vx / v) * o); p.sx = rand(-3, 3); p.sz = rand(-3, 3); this.emit('dive', p, {});
        }
      }
    }
    if (p.state === 'cheer') return;
    if (p.state === 'fly') {
      p.t += dt; p.vy -= TUNE.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.sx * dt; p.rz += p.sz * dt;
      const g = this.floor(p.x, p.z, p);
      if (p.y > g || p.vy > 0) return p.y < -45 ? this.home(p) : undefined; // knocked off the table
      p.y = g;
      if (g < -0.2) { if (T.dry) return this.home(p); this.emit('splash', p, {}); }
      if (p.vy < -7 && !p.bounced) { p.bounced = true; p.vy *= -0.36; p.vx *= 0.6; p.vz *= 0.6; p.sx *= 0.6; p.sz *= 0.6; } else { p.state = 'down'; p.t = rand(0.7, 1.7); }
    } else if (p.state === 'run') {
      const w = T.limit[p.i] + 3, lat = (p.x + p.vx * dt - T.x[p.i]) * T.nx[p.i] + (p.z + p.vz * dt - T.z[p.i]) * T.nz[p.i];
      if (Math.abs(lat) < w) { p.x += p.vx * dt; p.z += p.vz * dt; }
      p.y = this.floor(p.x, p.z, p); if ((p.t -= dt) <= 0) { p.state = 'back'; p.t = -rand(1.5, 4); }
    } else if (p.state === 'down') {
      const k = Math.exp(-5 * dt); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.z += p.vz * dt; p.y = this.floor(p.x, p.z, p);
      if ((p.t -= dt) <= 0) { p.state = 'back'; p.t = 0; }
    } else { // up, dust off, and trot back to the same spot
      const dx = p.hx - p.x, dz = p.hz - p.z, d = Math.hypot(dx, dz), v = p.kind ? 2.6 : Math.max(5.5, d * 0.35);
      p.t += dt;
      if (d < 0.3) return this.home(p);
      if (p.t > 0.45) { p.x += (dx / d) * v * dt; p.z += (dz / d) * v * dt; p.h = Math.atan2(dz, dx); }
      p.y += (this.floor(p.x, p.z, p) - p.y) * Math.min(1, dt * 14);
    }
  }
}
