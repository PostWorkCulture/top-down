// Big Air 3D arena: sculpted 6-jump hillside stadium, mega-ramp trusses, raked boost strips,
// spectator grandstands, finish gantry, Judges' Tower, fireworks, and altitude-aware camera.
import * as THREE from 'three';
import { shape as S, kitMaterial, join, put, rod, rbox, HALF as HPI } from '../shapes.js';
import { Race } from '../sim.js';
import { raked } from '../gear-view.js';
import { BASE, over, past } from '../gaze.js';
import { isBehind, lead } from '../view.js';
import { Trail, TRAIL } from '../explore/trail.js';
import { COURSE, HALF, WALL, START_S, groundAt, profileY, segAt } from './course.js';
import { BigAir } from './run.js';
import { BigAirBoard } from './board.js';

export const look = {
  room: 'sky', background: 0x3b7fb8, exposure: 1.0, env: 0.24,
  sunDir: [-0.52, 0.82, -0.46], hemi: [0xcce6ff, 0x8f7450, 0.84], sun: [0xffe7c2, 2.85],
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = {
  loamA: new THREE.Color(0x9b6438), loamB: new THREE.Color(0xb67b48),
  strip: new THREE.Color(0xe6cba0), // pale landing sweet-spot strip
  medLip: new THREE.Color(0xefb23a), hugeLip: new THREE.Color(0xd94426),
  gapDirt: new THREE.Color(0x6b5848),
  berm: new THREE.Color(0x7c5434),
  grassA: new THREE.Color(0x4e7c3e), grassB: new THREE.Color(0x648e48),
  rock: new THREE.Color(0x8c877c),
  white: new THREE.Color(0xf6f0e2),
};

// Build continuous sculpted terrain geometry spanning the entire Big Air run
function buildTerrain(noise) {
  const xs = [];
  // Dense cross-section on the runway & berms, wider out on the flanking alpine hills
  for (const x of [-145, -105, -72, -46, -28, -18, -15.5, -13.5, -12, -10, -6.5, -3, 0, 3, 6.5, 10, 12, 13.5, 15.5, 18, 28, 46, 72, 105, 145]) xs.push(x);
  const cols = xs.length;
  const sMin = -44, sMax = COURSE.endS + 70, ds = 2.5;
  const rows = Math.ceil((sMax - sMin) / ds) + 1;

  const pos = new Float32Array(rows * cols * 3);
  const col = new Float32Array(rows * cols * 3);
  const uv = new Float32Array(rows * cols * 2);
  const tmp = new THREE.Color();

  for (let r = 0; r < rows; r++) {
    const s = sMin + r * ds, z = -s, seg = segAt(s);
    const J = seg.jump >= 0 ? COURSE.jumps[seg.jump] : null;
    for (let c = 0; c < cols; c++) {
      const x = xs[c], ax = Math.abs(x), y = groundAt(x, z);
      const idx = r * cols + c;
      pos[idx * 3] = x; pos[idx * 3 + 1] = y; pos[idx * 3 + 2] = z;
      uv[idx * 2] = x * 0.08; uv[idx * 2 + 1] = s * 0.08;

      const patch = 0.5 + 0.5 * Math.sin(s * 0.09 + x * 0.14) * Math.cos(s * 0.043 - x * 0.07);
      if (ax <= HALF) {
        if (seg.kind === 'gap') {
          tmp.copy(C.gapDirt).lerp(C.rock, 0.25 + patch * 0.2);
        } else if (J && Math.abs(s - J.lipS) <= 2.6) {
          // Bold takeoff lip stripe (Gold = Medium, Red/Orange = Huge)
          tmp.copy(J.huge ? C.hugeLip : C.medLip);
        } else if (J && s >= J.landStart + 6 && s <= J.landEnd - 14 && ax <= 7) {
          // Pale landing zone strip down the sweet spot
          tmp.copy(C.loamB).lerp(C.strip, 0.62);
        } else if (Math.abs(s - COURSE.finishS) <= 2.2) {
          // Checkered finish line across the runway
          const check = (Math.floor((x + 20) / 2.2) + Math.floor(s / 2.2)) % 2;
          tmp.setHex(check ? 0xf6f0e2 : 0x17181d);
        } else if (Math.abs(s - START_S) <= 1.6) {
          tmp.copy(C.white);
        } else {
          tmp.copy(C.loamA).lerp(C.loamB, patch * 0.85);
          if (ax > HALF - 1.8) tmp.lerp(C.berm, 0.45);
        }
      } else if (ax <= WALL + 2.5) {
        tmp.copy(C.berm).lerp(C.grassA, clamp((ax - HALF) / (WALL + 2.5 - HALF), 0, 1) * 0.55);
      } else {
        const rocky = clamp((ax - 42) / 65, 0, 1);
        tmp.copy(C.grassA).lerp(C.grassB, patch).lerp(C.rock, rocky * 0.72);
      }
      col[idx * 3] = tmp.r; col[idx * 3 + 1] = tmp.g; col[idx * 3 + 2] = tmp.b;
    }
  }

  const tris = (rows - 1) * (cols - 1) * 6;
  const ind = new Uint32Array(tris);
  let ptr = 0;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      // Normal points +Y (z decreases as r increases)
      ind[ptr++] = a; ind[ptr++] = b; ind[ptr++] = e;
      ind[ptr++] = a; ind[ptr++] = e; ind[ptr++] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(ind, 1));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02, bumpMap: noise, bumpScale: 0.16 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// Build arches, ramp flags, mega-ramp trusses, foam blocks, spectator grandstands, and the Judges' Tower
function buildArena(kit) {
  const parts = [];
  const WHITE = { c: 0xf6f0e2, r: 0.6 }, INK = { c: 0x1b1e24, r: 0.65 }, STEEL = { c: 0x9aa2aa, r: 0.45, m: 0.45 };
  const GOLD = { c: 0xefb23a, r: 0.45 }, RED = { c: 0xd43b24, r: 0.45 }, WOOD = { c: 0x7e5432, r: 0.85, g: 'wood' };
  const BLUE = { c: 0x26548a, r: 0.5 }, GLASS = { c: 0x22303c, r: 0.15, m: 0.2 };

  const add = (list, x, y, z, ry = 0) => parts.push(...put(list, x, y, z, ry));

  // Start & Finish gantries
  const gantry = (w, h, colA, colB) => [
    ...[-1, 1].flatMap((s) => [
      S(rod(0.45, h, 0.45, 10), STEEL, s * w, h / 2 - 1, 0),
      S(box(1.6, 1.4, 1.6), INK, s * w, 0.5, 0),
    ]),
    S(rbox(w * 2 + 1.8, 2.2, 1.2, 0.2, 1), colA, 0, h - 0.5, 0),
    S(box(w * 2 + 1.9, 0.5, 1.26), colB, 0, h - 1.35, 0),
  ];
  add(gantry(HALF + 1.4, 10.5, INK, GOLD), 0, profileY(START_S), -START_S);
  add(gantry(HALF + 2.2, 13.5, RED, WHITE), 0, COURSE.finishY, -COURSE.finishS);

  // Per-jump flags, foam edge blocks, and mega-ramp trusses
  for (const J of COURSE.jumps) {
    const flagCol = J.huge ? RED : GOLD;
    const poleH = J.huge ? 11.5 : 7.5;
    for (const side of [-1, 1]) {
      // Lip marker flags
      add([
        S(rod(0.14, poleH, 0.14, 8), WHITE, 0, poleH / 2 - 0.5, 0),
        S(box(2.8, 1.6, 0.12), flagCol, side * -1.4, poleH - 1.4, 0),
        S(box(2.8, 0.36, 0.16), WHITE, side * -1.4, poleH - 2.1, 0),
      ], side * (HALF + 1.2), J.lipY, -J.lipS);

      // Landing crest flags
      add([
        S(rod(0.12, 6.2, 0.12, 8), WHITE, 0, 2.8, 0),
        S(box(2.2, 1.2, 0.1), GOLD, side * -1.1, 5.2, 0),
      ], side * (HALF + 1.2), J.crestY, -J.landStart);

      // Foam edge blocks along the kicker ramp
      for (let s = J.kickStart + 4; s <= J.lipS - 2; s += 5.5) {
        const y = profileY(s);
        add([S(rbox(1.3, 1.0, 2.6, 0.16, 1), ((Math.round(s) % 2) ? WHITE : flagCol), 0, 0.5, 0)], side * (HALF + 0.9), y, -s);
      }
    }

    // Steel side trusses flanking Huge kickers to emphasize their massive scale
    if (J.huge) {
      for (const side of [-1, 1]) {
        const x = side * (HALF + 2.6);
        for (let k = 0; k < 4; k++) {
          const s = J.kickStart + 6 + k * ((J.lipS - J.kickStart - 8) / 3);
          const y = profileY(s), h = Math.max(4, y - (J.lipY - 16));
          add([S(box(0.7, h, 0.7), STEEL, 0, -h / 2 + 0.3, 0)], x, y, -s);
        }
      }
    }
  }

  // Spectator grandstands flanking Huge landings and the Finish Stadium
  const stand = (len, rows = 6) => {
    const out = [];
    const crowdCols = [0xd43b24, 0x26548a, 0xefb23a, 0xf6f0e2, 0x2f8a58, 0xb83878];
    for (let r = 0; r < rows; r++) {
      const y = 1.2 + r * 1.15, x = r * 1.25;
      out.push(S(box(1.35, 1.15, len), { c: 0x9c988c, r: 0.9 }, x, y - 0.55, 0));
      // Seated crowd figures
      const n = Math.floor(len / 2.2);
      for (let i = 0; i < n; i++) {
        if ((i * 7 + r * 13) % 5 === 0) continue;
        const cz = (i + 0.5) * (len / n) - len / 2;
        const col = { c: crowdCols[(i * 3 + r * 5) % crowdCols.length], r: 0.65 };
        out.push(S(box(0.55, 0.75, 0.65), col, x - 0.1, y + 0.35, cz));
        out.push(S(box(0.42, 0.42, 0.42), { c: 0xe6bfa0, r: 0.7 }, x - 0.1, y + 0.92, cz));
      }
    }
    out.push(S(box(rows * 1.25 + 1, 0.35, len + 0.6), BLUE, (rows * 1.25) / 2, rows * 1.15 + 3.2, 0));
    return out;
  };

  for (const J of COURSE.jumps.filter((q) => q.huge)) {
    const midS = (J.landStart + J.landEnd) * 0.5;
    for (const side of [-1, 1]) {
      const x = side * (HALF + 16), z = -midS;
      add(stand(44, 5), x, groundAt(x, z) - 0.5, z, side < 0 ? Math.PI : 0);
    }
  }
  // Big stadium stands lining both sides of the Finish Arena
  for (const side of [-1, 1]) {
    const x = side * (HALF + 18), z = -(COURSE.finishS + 18);
    add(stand(64, 7), x, groundAt(x, z) - 0.5, z, side < 0 ? Math.PI : 0);
  }

  // The Judges' Tower right beside the finish line (right side, facing the finish bowl)
  const jx = HALF + 11.5, jz = -(COURSE.finishS - 8), jy = groundAt(jx, jz);
  const judgeDesk = [
    // Stilts & main booth
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => S(rod(0.38, 6.5, 0.38, 8), STEEL, a * 2.2, 3.0, b * 6.0))),
    S(box(5.8, 0.6, 14.2), WOOD, 0, 6.2, 0),
    S(box(5.4, 3.4, 13.8), INK, 0.3, 8.2, 0),
    S(box(0.5, 1.8, 12.6), GLASS, -2.2, 8.5, 0),
    S(box(6.4, 0.5, 14.8), RED, 0, 10.1, 0),
    S(box(6.5, 0.25, 14.9), GOLD, 0, 10.45, 0),
    // Front desk & 3 Judges holding score paddles (Mia, Rex, Sloane)
    S(box(1.1, 1.3, 12.4), WHITE, -2.35, 7.1, 0),
    ...[[-3.6, 0xe05a2b], [0, 0xefb23a], [3.6, 0x3f8fd4]].flatMap(([dz, c]) => [
      S(box(0.75, 1.1, 0.9), { c, r: 0.55 }, -1.5, 7.8, dz),
      S(box(0.55, 0.55, 0.55), { c: 0xf0c9a8, r: 0.65 }, -1.5, 8.65, dz),
      S(box(0.12, 0.95, 0.95), WHITE, -2.55, 8.8, dz),
    ]),
  ];
  add(judgeDesk, jx, jy - 0.8, jz, 0);

  // Scenic pine clusters on the upper outer hills (well clear of the runway & sightlines)
  const PINE = { c: 0x2d5434, r: 0.9 };
  for (let s = 20; s < COURSE.endS + 20; s += 26) {
    for (const side of [-1, 1]) {
      const x = side * (36 + ((s * 37) % 44)), z = -s, y = groundAt(x, z);
      const scale = 0.85 + ((s * 13) % 7) * 0.12;
      add([
        S(rod(0.45 * scale, 4.5 * scale, 0.35 * scale, 6), WOOD, 0, 2.0 * scale, 0),
        S(rod(0.1, 6.5 * scale, 2.8 * scale, 7), PINE, 0, 5.8 * scale, 0),
        S(rod(0.1, 5.2 * scale, 2.1 * scale, 7), PINE, 0, 8.6 * scale, 0),
      ], x, y - 0.6, z);
    }
  }

  const mesh = new THREE.Mesh(join(...parts), kit);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export async function build({ T, noise, uniforms }) {
  const kit = kitMaterial(noise), root = new THREE.Group();
  const race = new BigAir(T);
  race.play = new Race(T, { autopilot: true, field: 1, crowd: 0 }).play; // empty play stub for main.js compatibility

  root.add(buildTerrain(noise), buildArena(kit));

  // Raked speed-boost grooves on the approaches to the 3 Huge ramps
  const pads = COURSE.pads.map((P) => {
    const line = (f) => Array.from({ length: 60 }, (_, k) => f(k - 30));
    const road = {
      step: 1, next: (i, d) => i + d,
      x: line(() => 0), z: line((d) => -(P.s + d)), y: line(() => 0),
      nx: line(() => 1), nz: line(() => 0), tx: line(() => 0), tz: line(() => -1),
      wild: line(() => 1), surf: line(() => 'dirt'),
      lay: (x, z) => groundAt(x, z), high: () => 0,
    };
    const u = { uTime: uniforms.uTime, uFront: { value: 999 } };
    const R = raked(road, 30, 0, 14, () => 5.6, u);
    root.add(R.group);
    return { P, u, ...R };
  });

  const board = new BigAirBoard(race);
  const out = {
    parts: [root], bigair: true, race, board, far: 1200, sky: race.sky,
    models: { mat: kit }, height: (x, z) => groundAt(x, z), stand: () => false, sea: () => false,
    dress: () => [new THREE.Group()],
    under: (q, x, z) => groundAt(x, z),
    below: (q) => [groundAt(q.x, q.z), 0],
  };

  /* ---------- Camera (Behind default, wide altitude framing on Huge jumps) ---------- */
  const trail = new Trail(), LEAN = TRAIL.lean;
  if (!isBehind()) trail.reset();
  out.turn = (q, dt, follow = isBehind()) => (follow ? trail.turn(q, dt) : trail.home(dt));
  let k = 1.18, tilt = isBehind() ? LEAN : BASE, hill = 0;

  out.lead = (l, q, focus, dt, share = 1) => {
    if (focus && Math.abs(q.y - focus.y) > 2.5) focus.y += (q.y - focus.y) * (1 - Math.exp(-3.2 * dt));
    const wide = Math.min(1.2, innerWidth / innerHeight / 1.78) * k * share;
    const flat = (0.72 / Math.sin(tilt)) * k * share, lag = share / 3.6;
    if (isBehind()) {
      const [von, vside] = trail.split(q.vx, q.vz);
      const on = clamp((8 + von * 0.62) * lead(share, false), -10 * flat, 16 * flat);
      const side = clamp(vside * 0.35 * lead(share, null, innerWidth / innerHeight), -20 * wide, 20 * wide);
      const [x, z] = trail.join(on, side);
      l.x = q.x + x; l.z = q.z + z;
    } else {
      l.x = q.x + clamp(l.x - q.x, -22 * wide + Math.min(0, q.vx * lag), 22 * wide + Math.max(0, q.vx * lag));
      l.z = q.z + clamp(l.z - q.z, -12 * flat + Math.min(0, q.vz * lag), 14 * flat + Math.max(0, q.vz * lag));
    }
  };

  out.view = (q, dt, share = 1, gaze = null, from = trail.yaw) => {
    const baseTilt = isBehind() ? LEAN : BASE;
    if (gaze) gaze.usual = baseTilt;
    const g = groundAt(q.x, q.z), up = Math.max(0, q.y - g);
    const want = (1.18 + Math.min(0.18, Math.max(0, q.speed - 28) * 0.005) + Math.min(0.88, up / 46))
      * (1 + (1 / share - 1) * Math.min(1, Math.max(0, up - 4) / 20));
    k += (want - k) * (1 - Math.exp(-(want > k ? 2.6 : 1.3) * dt));
    const need = over(groundAt, q.x, q.y, q.z, from);
    const to = Math.min(1.36, Math.max(baseTilt, need));
    tilt += (to - tilt) * (1 - Math.exp(-(to > tilt ? 5 : 1.8) * dt));
    const a = gaze?.away ? gaze.steep(tilt, Math.min(hill, tilt)) : tilt;
    hill += ((gaze?.away ? past(groundAt, q.x, q.y, q.z, from) : 0) - hill) * (1 - Math.exp(-6 * dt));
    return [Math.sin(a) * 0.9973, Math.cos(a) * 0.9973, gaze?.away ? k * gaze.far(a) : k];
  };

  out.snap = () => {
    k = 1.18; tilt = isBehind() ? LEAN : BASE;
    if (isBehind()) trail.snap(); else trail.reset();
  };

  let fireT = 0;
  out.update = (dt, { fx, sound, live, moment }) => {
    const c = race.player, s = -c.z;
    for (const P of pads) P.u.uFront.value = !c.air && Math.abs(c.x) < HALF && Math.abs(s - P.P.s) < 22 ? s - P.P.s : 999;

    for (const e of race.news.splice(0)) {
      if (e.type === 'pad') { sound.one('pad', 0.45); moment?.(0); }
      if (e.type === 'leapt') sound.one('flick', 0.3, 0, 1.05);
      if (e.type === 'bail' || e.type === 'bail-jump') { sound.one('gasp', 0.45); }
      if (e.type === 'landed') {
        const big = e.entry.flips > 0 || e.entry.tricks.length > 0 || e.entry.huge;
        if (big && e.entry.cleared) { sound.one('cheer', e.entry.huge ? 0.55 : 0.35); moment?.(e.entry.huge ? 3 : 2); }
      }
      if (e.type === 'finish') {
        fireT = 3.8;
        sound.one('cheer', 0.65);
      }
      board.happen(e);
    }

    // Fireworks burst over the Finish Gantry & Judges' Tower when you complete the run
    if (fireT > 0 && fx) {
      fireT -= dt;
      if (Math.random() < dt * 4.5) {
        const fxX = (Math.random() - 0.5) * 34, fxY = COURSE.finishY + 14 + Math.random() * 14, fxZ = -(COURSE.finishS + (Math.random() - 0.5) * 18);
        const kind = `star${(Math.random() * 4) | 0}`;
        sound.party?.('firework', fxX / 40);
        for (let n = 0; n < 30; n++) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = 14;
          fx.emit(kind, fxX, fxY, fxZ, Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v);
        }
      }
    }

    if (live) board.update(dt);
  };

  return out;
}
