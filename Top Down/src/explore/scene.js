// Explore: puts the island together for main.js, in place of a track. The land and what can be done on it are in world.js and ride.js, the ground
// in ground-view.js, buildings and ramps in models.js, and the words on screen in board.js.
import * as THREE from 'three';
import { kitMaterial, join } from '../shapes.js';
import { Race } from '../sim.js';
import { raked } from '../gear-view.js';
import { CRATER } from './land.js';
import { World } from './world.js';
import { Roam, HOME } from './ride.js';
import { Traffic, KIND } from './traffic.js';
import { Ground, roadMaterial } from './ground-view.js';
import { PLANTS } from './square.js';
import { boards, buildings, decks, shopSigns, vehicle, COLOURS } from './models.js';
import { Board } from './board.js';
import { Spot } from './spot.js';
import { Together } from './together.js';
import { Jobs } from './jobs.js';
import { JobView } from './job-view.js';
import { JobBoard } from './job-board.js';
import { Police } from './police.js';
import { PoliceView } from './police-view.js';
import { PoliceBoard } from './police-board.js';
import { garages } from './garage-view.js';
import { Shop } from './shop.js';
import { ShopBoard } from './shop-board.js';
import { Beacon } from './beacon.js';
import { WorldLife } from './world-life.js';
import { Atmosphere } from './atmosphere.js';
import { settings } from '../settings.js';
import { BASE, over, past } from '../gaze.js';
import { isBehind, lead } from '../view.js';
import { Trail, TRAIL } from './trail.js';

export const look = { room: 'sky', background: 0x2b7f92, exposure: 1.02, env: 0.22, sunDir: [-0.56, 0.86, -0.42], hemi: [0xc4e0fb, 0x8a8052, 0.82], sun: [0xffeccb, 2.9] };
const next = () => new Promise((r) => setTimeout(r)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export async function build({ T, noise, uniforms, quality, touch, renderer, along }) {
  const w = new World(), kit = kitMaterial(noise), root = new THREE.Group(), lightTraffic = settings.islandTraffic === 'light', traffic = new Traffic(w.roads, (touch ? 0.6 : 1) * (lightTraffic ? 0.5 : 1)); await next();
  const ground = new Ground(w, { noise, uniforms, quality, kit, touch }); ground.renderer = renderer; w.trunks = (x, z) => ground.trunks(x, z);
  const race = new Roam(T, w, traffic, { gang: true }), c = race.player; race.pal = new Together(race); race.jobs = new Jobs(race); race.kit = new Shop(race.jobs); const police = (race.police = new Police(race, traffic)); race.play = new Race(T, { autopilot: true, field: 1, crowd: 0 }).play; // nothing is ever put on this track: the rest of the game only asks what is there
  ground.see(HOME[0], HOME[1], [HOME[0] - 200, HOME[0] + 200, HOME[1] - 200, HOME[1] + 200]); let built = null, n = 0; for (const g of buildings(w, kit, uniforms)) { built = g || built; if (++n % 3 === 0) { ground.take(4); along?.(0.26 + 0.1 * Math.min(1, n / 90)); await next(); } } const sign = boards(w);
  root.add(ground.root, built, decks(w, roadMaterial(noise, true)), sign.mesh, new THREE.Mesh(sign.posts, kit), shopSigns(w), garages(w));
  await ground.fill((f) => along?.(0.36 + 0.04 * f));

  // Speed boosts: ground raked across the run-up, the same as on the tracks. raked() wants a bit of road, so each gets one
  const pads = w.pads.map((P) => { const line = (f) => Array.from({ length: 60 }, (_, k) => f(k - 30)), road = { step: 1, next: (i, d) => i + d, x: line((d) => P.x + P.J.c * d), z: line((d) => P.z + P.J.sn * d), y: line(() => 0), nx: line(() => -P.J.sn), nz: line(() => P.J.c), tx: line(() => P.J.c), tz: line(() => P.J.sn), wild: line(() => 1), surf: line(() => 'dirt'), lay: (x, z) => w.ground(x, z), high: () => 0 }, u = { uTime: uniforms.uTime, uFront: { value: 999 } }, R = raked(road, 30, 0, 13, () => 4.8, u); root.add(R.group); return { P, u, ...R }; });

  // Everything on the road, a set of copies for each kind
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), tint = new THREE.Color();
  const fleets = KIND.map((k) => { const most = { car: 110, van: 50, lorry: 26, bus: 20, police: police.cars.length }[k], m = new THREE.InstancedMesh(join(...vehicle[k]()), kit, most); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; for (let i = 0; i < most; i++) m.setColorAt(i, tint.set(0xffffff)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; root.add(m); return { m, most, k }; });
  function drive() {
    const [x0, x1, z0, z1] = ground.box || [-1e9, 1e9, -1e9, 1e9], n = KIND.map(() => 0); for (const l of [traffic.live, traffic.loose]) for (const V of l) { if (V.gone || V.x < x0 - 20 || V.x > x1 + 20 || V.z < z0 - 20 || V.z > z1 + 20) continue; const F = fleets[V.k], i = n[V.k]; if (i >= F.most) continue; n[V.k]++; Q.setFromEuler(E.set(V.roll || 0, -V.h, Math.atan(V.slope), 'YXZ')); F.m.setMatrixAt(i, M.compose(V3.set(V.x, V.y + 0.05, V.z), Q, ONE)); const l = COLOURS[F.k]; F.m.setColorAt(i, tint.set(l[Math.floor(V.c * 997) % l.length])); }
    fleets.forEach((F, k) => { F.m.count = n[k]; F.m.visible = n[k] > 0; F.m.instanceMatrix.needsUpdate = F.m.instanceColor.needsUpdate = true; });
  }

  const spot = new Spot(w, kit); root.add(spot.root); const jobView = new JobView(w, kit, race.jobs); const policeView = new PoliceView(police); const beacon = new Beacon(w); const life = new WorldLife(w, kit); const atmosphere = new Atmosphere(settings.islandTime); root.add(jobView.root, policeView.root, beacon.root, life.root, atmosphere.root);
  const board = new Board(w, race), out = { parts: [root], free: true, race, world: w, ground, traffic, board, atmosphere, far: 1100, sky: race.sky, models: { mat: kit, kinds: ground.kinds }, height: (x, z) => w.ground(x, z), stand: () => false, sea: (x, z) => w.ground(x, z) < -0.3, dress: () => [new THREE.Group()] };
  ground.charted = (q) => board.picture(q); if (ground.chart) board.picture(ground.chart); // the picture for the maps, made last of all
  const jobBoard = new JobBoard(race.jobs, board), policeBoard = new PoliceBoard(police, board, jobBoard), shopBoard = new ShopBoard(race.kit, jobBoard);
  out.shopBoard = shopBoard;
  out.under = (q, x, z) => w.floor(x, z, q.y + 1); // for a rider who has come off
  out.below = (q) => { const y = w.floor(q.x, q.z, q.y); return [y, 0]; }; // for the shadow straight under you

  /* ---------- The camera ---------- */
  const trail = new Trail(), LEAN = TRAIL.lean; if (!isBehind()) trail.reset(); out.turn = (q, dt, follow = isBehind()) => (follow ? trail.turn(q, dt) : trail.home(dt)); // rides behind you only in Behind view
  let k = 1, tilt = isBehind() ? LEAN : BASE, hill = 0, high = 0, low = 0; /* low: how nearly it looks along the ground, 0 to 1 */ const ray = new THREE.Vector3(), eye = new THREE.Vector3();
  // Looks on towards where you are going to come down
  out.lead = (l, q, focus, dt, share = 1) => {
    if (focus && Math.abs(q.y - focus.y) > 2.5) focus.y += (q.y - focus.y) * (1 - Math.exp(-2.6 * dt));
    const J = q.leap || (race.near && race.dist < 80 ? race.near : null);
    const wide = Math.min(1.2, innerWidth / innerHeight / 1.78) * k * share, flat = (0.72 / Math.sin(tilt)) * k * share, lag = share / 3.6;
    if (isBehind()) {
      const [von, vside] = trail.split(q.vx, q.vz); let on = (6 + von * 0.6) * lead(share, false), side = vside * 0.42 * lead(share, null, innerWidth / innerHeight); // on: ahead of you, side: to the right
      if (J) { const s = q.leap ? 0.5 : (0.5 * (80 - race.dist)) / 80, d = J.gap + 6, [a, b] = trail.split(J.x + J.c * d - q.x, J.z + J.sn * d - q.z); on += (a - (q.leap ? Math.max(0, q.y - J.kneeY) * 0.5 : 0)) * s; side += b * s; }
      side = clamp(side, -24 * wide + Math.min(0, vside * lag), 24 * wide + Math.max(0, vside * lag)); on = clamp(on, -11 * flat + Math.min(0, von * lag), 14 * flat + Math.max(0, von * lag)); const [x, z] = trail.join(on, side); l.x = q.x + x; l.z = q.z + z;
    } else {
      if (J) { const s = q.leap ? 0.5 : (0.5 * (80 - race.dist)) / 80, d = J.gap + 6, x = J.x + J.c * d - q.x, z = J.z + J.sn * d - q.z + (q.leap ? Math.max(0, q.y - J.kneeY) * 0.5 : 0); l.x += x * s; l.z += z * s; }
      l.x = q.x + clamp(l.x - q.x, -24 * wide + Math.min(0, q.vx * lag), 24 * wide + Math.max(0, q.vx * lag)); l.z = q.z + clamp(l.z - q.z, -11 * flat + Math.min(0, q.vz * lag), 13 * flat + Math.max(0, q.vz * lag));
    }
  }; // never so far that you ride off the screen yourself. The camera is always 1/3.6 of a second behind. share: how close it is, see view.js
  // How far back it stands, and how steeply it looks down: more so when a hill or a house would hide you. High up it is as wide as ever, however close you like it: you need to see where you will land
  out.view = (q, dt, share = 1, gaze = null, from = trail.yaw) => {
    const baseTilt = isBehind() ? LEAN : BASE;
    board.yaw = from; if (gaze) gaze.usual = baseTilt;
    const g = w.top(q.x, q.z), up = Math.max(0, q.y - g), want = (1.16 + Math.min(0.2, Math.max(0, q.speed - 26) * 0.0055) + Math.min(0.85, up / 62)) * (1 + (1 / share - 1) * Math.min(1, Math.max(0, up - 4) / 22)); k += (want - k) * (1 - Math.exp(-(want > k ? 2.6 : 1.3) * dt)); const need = over(w.top.bind(w), q.x, q.y, q.z, from), to = Math.min(1.36, Math.max(baseTilt, need)); tilt += (to - tilt) * (1 - Math.exp(-(to > tilt ? 5 : 1.6) * dt)); const a = gaze?.away ? gaze.steep(tilt, Math.min(hill, tilt)) : tilt; hill += ((gaze?.away ? past(w.top.bind(w), q.x, q.y, q.z, from) : 0) - hill) * (1 - Math.exp(-6 * dt)); low = gaze?.away ? clamp((baseTilt - 0.04 - a) / 0.25, 0, 1) : 0; return [Math.sin(a) * 0.9973, Math.cos(a) * 0.9973, gaze?.away ? k * gaze.far(a) : k];
  };
  out.snap = () => { k = 1.16; tilt = isBehind() ? LEAN : BASE; if (isBehind()) trail.snap(); else trail.reset(); };
  // What of the ground can be seen: [x0, x1, z0, z1]. Always keeps a 360° ring loaded around you so turning never waits, with a crisp forward distance handed smoothly to the distant island shell
  function sight(camera, q) {
    const deep = Math.min(w.ground(q.x, q.z), q.y) - 30, B = [1e9, -1e9, 1e9, -1e9]; const far = touch ? 240 - low * 55 : 320 - low * 60, ring = touch ? 165 : 220; camera.getWorldPosition(eye); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ray.set(a, b, 0.5).unproject(camera).sub(eye).normalize(); const t = ray.y < -0.12 ? Math.min(far, (eye.y - deep) / -ray.y) : far, x = eye.x + ray.x * t, z = eye.z + ray.z * t; B[0] = Math.min(B[0], x); B[1] = Math.max(B[1], x); B[2] = Math.min(B[2], z); B[3] = Math.max(B[3], z); }
    B[0] = Math.min(B[0], q.x - ring) - 10; B[1] = Math.max(B[1], q.x + ring) + 10; B[2] = Math.min(B[2], q.z - ring) - 10; B[3] = Math.max(B[3], q.z + ring) + 10; const a = q.vx * 1.5, b = q.vz * 1.5; if (a < 0) B[0] += a; else B[1] += a; if (b < 0) B[2] += b; else B[3] += b; return B;
  }

  let away = 0, looked = 0, wasY = false, rustled = 0;
  // After a big move (fast travel, spawn far away), hold the bike still behind the black veil until the ground around it is laid
  out.waiting = (focus, snap) => {
    const q = race.player;
    if (race.moved) { race.moved = false; board.moved(); const far = Math.hypot(q.x - focus.x, q.z - focus.z); if (far > 45) { out.snap(); snap(); ground.see(q.x, q.z, [q.x - 150, q.x + 150, q.z - 150, q.z + 150]); if (ground.missing) { away = 4; board.hide(true); } } }
    return away > 0;
  };
  out.update = (dt, at) => {
    const q = race.player, { camera, sound, focus } = at; out.waiting(focus, at.snap);
    if (away <= 0) { traffic.horn = (V) => { const d = Math.hypot(V.x - q.x, V.z - q.z); if (at.live) sound.one('screech', 0.3 * Math.max(0.2, 1 - d / 60), clamp(trail.split(V.x - focus.x, V.z - focus.z)[1] / 40, -1, 1)); }; traffic.update(dt, q, [...race.gang.cars, ...police.cars.filter((V) => V.mode === 'chase' || V.mode === 'lost' || V.mode === 'home')]); police.update(dt); policeView.update(dt); race.others(dt); }
    policeBoard.update(sound, focus, at.live && away <= 0);
    const Y = [...(navigator.getGamepads?.() || [])].some((g) => g?.buttons[3]?.pressed); if (Y && !wasY && at.live) race.again(); wasY = Y;
    if (away > 0) { away -= dt; ground.take(8); ground.see(q.x, q.z, ground.box); if (!ground.missing || away <= 0) { away = 0; board.hide(false); } }
    else { looked -= dt; if (looked <= 0) { looked = 0.08; const B = sight(camera, q), J = q.leap || race.near, soon = [[B[0] - 40, B[1] + 40, B[2] - 40, B[3] + 40]]; if (J) { const d = J.gap + 20, x = J.x + J.c * d, z = J.z + J.sn * d, m = J.gap / 2, a = J.x + J.c * m, b = J.z + J.sn * m, r = 90 + J.gap * 0.3; soon.unshift([a - r, a + r, b - r, b + r], [x - 130, x + 130, z - 130, z + 110]); } ground.see(q.x, q.z, B, soon); } ground.take(q.air ? (ground.missing > 8 ? 1 : 0) : 1); }
    high = camera.position.y - w.ground(focus.x, focus.z); ground.rider.value.set(q.x, q.y + 1, q.z); ground.update(focus, camera, high, dt, low); drive(); rustled -= dt;
    if (spot.on !== race.spot) { spot.set(race.spot); ground.clear(race.spot); if (race.spot) for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; at.fx.emit('dirt', race.spot.x + Math.cos(a) * 2.4, race.spot.y + 0.2, race.spot.z + Math.sin(a) * 2.4, Math.cos(a) * 4, 1.8, Math.sin(a) * 4, 0.7); } } spot.update(dt); jobView.update(dt, q, at.fleet?.models[q.id]); jobBoard.update(dt, q);
    if (beacon.target !== board.pinned) beacon.set(board.pinned); beacon.update(dt); life.update(dt, at.fx, q); atmosphere.update(dt, at, q);
    shopBoard.sound = sound;
    // Active Garage Shop flair trails (Neon Trail & Gold Smoke)
    if (race.kit.active('neon') && (q.boost > 0 || q.air) && Math.random() < dt * 26) at.fx.emit('neon', q.x, q.y + 0.7, q.z, -q.vx * 0.15, 1.2, -q.vz * 0.15, 0.85);
    if (race.kit.active('smoke') && !q.air && q.drift > 0.35 && q.speed > 10 && Math.random() < dt * 22) at.fx.emit('turbo', q.x - Math.cos(q.h) * 1.1, q.y + 0.3, q.z - Math.sin(q.h) * 1.1, -q.vx * 0.1, 0.8, -q.vz * 0.1, 0.7);
    for (const e of race.news.splice(0)) {
      if (e.type === 'job') { jobBoard.happen(e, at); jobView.happen(e); if (e.what === 'start' || e.what === 'won') race.pal.job(e.what, e.J?.id); continue; }
      if (e.type === 'fuzz') { policeBoard.happen(e, at); if (e.what === 'start') race.pal.fuzz(); continue; }
      if (e.type === 'warn') { board.note(e.what === 'lava' ? 'Watch the lava!' : 'Deep water ahead!'); at.fx.emit(e.what === 'lava' ? 'ember' : 'spray', q.x + Math.cos(q.h) * 8, q.y + 1, q.z + Math.sin(q.h) * 8, 0, 3, 0, 0.9); continue; }
      if (e.type === 'friend') { board.friend(e); if (e.here) sound.one('whoosh', 0.12, 0, 1.2); continue; }
      if (e.type === 'crew') { board.crew(); continue; }
      if (e.type === 'garage') { if (e.fast) board.note('Slow down to enter the garage & shop', e.G.name); else if (away > 0 || !at.live) race.shop = null; /* not while the ground is still being laid: it asks again */ else { sound.one('thump', 0.3, 0, 1.2); out.garage?.(e.G); } continue; }
      if (e.type === 'made') {
        race.pal.made(e); race.gang.cheer();
        if (board.pinned?.id === e.J.id) board.clearPin();
        if (race.kit.active('fireworks')) for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283, s = 5 + Math.random() * 8; at.fx.emit(k % 3 ? `star${k % 4}` : `paper${k % 5}`, q.x, q.y + 1.5, q.z, Math.cos(a) * s, 8 + Math.random() * 7, Math.sin(a) * s, 1.1); }
        if (race.kit.active('horn')) { sound.one('whoosh', 0.18, 0, 1.65); race.gang.cheer(); }
      }
      if (e.type === 'spot') { board.planted(e); if (!e.no) sound.one('thump', race.spot ? 0.4 : 0.22, 0, race.spot ? 1.15 : 1.5); continue; }
      if (e.type === 'felled') { ground.fell(e); const kind = PLANTS[Math.floor(e.id / 8192)], bit = kind.startsWith('fir') ? 'snow' : 'leaf', count = e.big ? 24 : 14; for (let k = 0; k < count; k++) { const a = Math.random() * 6.283, s = 2 + Math.random() * (e.big ? 6 : 4.5); at.fx.emit(bit, e.x, e.y + 0.6 + Math.random() * (e.big ? 4.2 : 2.8), e.z, e.nx * e.v * 0.35 + Math.cos(a) * s, 2 + Math.random() * 4, e.nz * e.v * 0.35 + Math.sin(a) * s, 0.9); } if (at.live && rustled <= 0) { rustled = 0.09; sound.veil('leaves', e.big ? 0.72 : 0.55, 0); if (e.big) sound.one('thump', 0.16, 0, 0.72); } continue; }
      if (e.type === 'leapt') { sound.one('whoosh', 0.07, 0, 1.35); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283; at.fx.emit('dirt', q.x, q.y + 0.2, q.z, q.vx * 0.3 + Math.cos(a) * 5, 1.4, q.vz * 0.3 + Math.sin(a) * 5, 0.7); } continue; }
      const big = board.happen(e); if (big) at.moment(big, e); if (e.type === 'pad') { at.moment(0, e); const p = pads.map((o) => [o, Math.hypot(o.P.x - q.x, o.P.z - q.z)]).sort((a, b) => a[1] - b[1])[0][0]; p.u.uFront.value = 0; } if (e.type === 'missed' && !e.where) at.moment(-1, e);
    }
    for (const p of pads) { p.u.uFront.value = Math.min(999, p.u.uFront.value + dt * 62); p.glow.visible = p.u.uFront.value < 60; const near = Math.abs(p.P.x - q.x) < 420 && Math.abs(p.P.z - q.z) < 420; p.group.visible = near; }
    if (Math.hypot(q.x - CRATER.x, q.z - CRATER.z) < CRATER.r + 75 && Math.random() < dt * 14) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * CRATER.hole * 0.8; at.fx.emit('smoke', CRATER.x + Math.cos(a) * r, CRATER.floor + 3, CRATER.z + Math.sin(a) * r, 2, 5, 1, 2.2); }
  };
  // The room the cars mirror is made from a picture of the ground near the start
  const R = 90; out.mirror = { n: 4, x: [HOME[0] - R, HOME[0] + R, HOME[0], HOME[0]], z: [HOME[1], HOME[1], HOME[1] - R, HOME[1] + R], y: [9, 9, 9, 9] }; return out;
}
