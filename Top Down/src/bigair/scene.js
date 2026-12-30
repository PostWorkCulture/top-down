// Big Air 3D Alpine Stadium orchestrator:
// Combines multi-biome alpine mountain terrain, earthMaterial motocross runway,
// timber-and-steel mega-ramps with gap spectacles, cheering grandstands, animated flags,
// Judges' Pavilion, real game alpine forests, and golden-hour lighting & camera.
import * as THREE from 'three';
import { kitMaterial } from '../shapes.js';
import { Race } from '../sim.js';
import { raked } from '../gear-view.js';
import { BASE, over, past } from '../gaze.js';
import { isBehind, lead } from '../view.js';
import { Trail, TRAIL } from '../explore/trail.js';
import { COURSE, HALF, START_S, groundAt, profileY } from './course.js';
import { BigAir } from './run.js';
import { BigAirBoard } from './board.js';
import { buildMountain, buildRunway, buildGorgeRiver } from './terrain.js';
import { buildRampsAndSpectacles } from './ramps.js';
import { buildArena } from './arena.js';

// Golden-hour alpine stadium lighting (matched to SKIES.bigair)
export const look = {
  room: 'sky', background: 0x3b7fb8, exposure: 1.0, env: 0.24,
  sunDir: [-0.62, 0.74, -0.44], hemi: [0xc8e4ff, 0x8e724e, 0.84], sun: [0xffe4bc, 2.9],
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export async function build({ T, noise, uniforms, quality }) {
  const kit = kitMaterial(noise), root = new THREE.Group();
  const race = new BigAir(T);
  race.play = new Race(T, { autopilot: true, field: 1, crowd: 0 }).play; // empty play stub for main.js compatibility

  // 1. Multi-biome alpine valley terrain, packed-earth motocross runway, and turquoise gorge river
  const mountain = buildMountain(noise, uniforms);
  const runway = buildRunway(noise, look.sunDir);
  const river = buildGorgeRiver(noise, uniforms);

  // 2. Timber-planked mega-ramps, steel trestle towers, signboards, floodlights & iconic gap spectacles
  const ramps = buildRampsAndSpectacles(kit);

  // 3. Start/Finish gates, cheering concrete grandstands, animated cloth flags, Judges' Pavilion & alpine forest
  const arena = buildArena({ noise, uniforms, quality, kit });

  root.add(mountain, runway, river.mesh, ramps.root, arena.root);

  // 4. Raked speed-boost grooves on the approaches to the 3 Huge ramps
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
    parts: [root], bigair: true, race, board, far: 1400, sky: race.sky,
    models: { mat: kit, kinds: arena.kinds },
    height: (x, z) => groundAt(x, z), stand: () => false, sea: () => false,
    dress: () => [new THREE.Group()],
    under: (q, x, z) => groundAt(x, z),
    below: (q) => [groundAt(q.x, q.z), 0],
    // Environment reflection probe spots around the alpine stadium so bike metal & forks mirror the scene
    mirror: {
      n: 4,
      x: [-60, 60, 0, 0],
      z: [-START_S - 40, -START_S - 40, -START_S - 100, -START_S + 20],
      y: [profileY(START_S) + 12, profileY(START_S) + 12, profileY(START_S) + 12, profileY(START_S) + 12],
    },
  };

  /* ---------- Camera (Behind default, dramatic altitude framing on Huge jumps) ---------- */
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
  out.update = (dt, { fx, sound, live, moment, focus }) => {
    const c = race.player, s = -c.z;
    for (const P of pads) P.u.uFront.value = !c.air && Math.abs(c.x) < HALF && Math.abs(s - P.P.s) < 22 ? s - P.P.s : 999;

    // Update animated cable car, countdown lamps, cheering stadium crowd, flag marshals & judges
    ramps.update(dt);
    arena.update(dt, { race, fx, sound });

    // Canyon Mega waterfall mist plume when near the gorge
    if (fx && focus && Math.abs(focus.z - river.waterfall.z) < 170 && Math.random() < dt * 22) {
      fx.emit('mist', river.waterfall.x + (Math.random() - 0.5) * 14, river.waterfall.y - 10, river.waterfall.z + (Math.random() - 0.5) * 8, 1.8, 2.2, 0.5);
    }

    for (const e of race.news.splice(0)) {
      if (e.type === 'pad') { sound.one('pad', 0.45); moment?.(0); }
      if (e.type === 'leapt') sound.one('flick', 0.3, 0, 1.05);
      if (e.type === 'bail' || e.type === 'bail-jump') { sound.one('gasp', 0.45); }
      if (e.type === 'landed') {
        const big = e.entry.flips > 0 || e.entry.tricks.length > 0 || e.entry.huge;
        if (big && e.entry.cleared) { sound.one('cheer', e.entry.huge ? 0.55 : 0.35); moment?.(e.entry.huge ? 3 : 2); }
      }
      if (e.type === 'finish') {
        fireT = 4.6;
        sound.one('cheer', 0.65);
      }
      board.happen(e);
    }

    // Fireworks burst over the Finish Arch & Judges' Pavilion when you complete the run
    if (fireT > 0 && fx) {
      fireT -= dt;
      if (Math.random() < dt * 5.0) {
        const fxX = (Math.random() - 0.5) * 38, fxY = COURSE.finishY + 15 + Math.random() * 14, fxZ = -(COURSE.finishS + (Math.random() - 0.5) * 22);
        const kind = `star${(Math.random() * 4) | 0}`;
        sound.party?.('firework', fxX / 40);
        for (let n = 0; n < 32; n++) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = 15;
          fx.emit(kind, fxX, fxY, fxZ, Math.cos(a) * Math.sin(b) * v, Math.cos(b) * v, Math.sin(a) * Math.sin(b) * v);
        }
      }
    }

    if (live) board.update(dt);
  };

  return out;
}
