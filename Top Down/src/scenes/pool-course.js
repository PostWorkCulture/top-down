// What you race through on the pool table: the cue case, the ball return, the
// triangle and the armchair. Also the balls, the cue, and the start line.
import * as THREE from 'three';
import { CLOTH } from '../track.js';
import { R } from '../balls.js';
import { along, arch, vault } from '../arches.js';
import { TableParty } from '../table-party.js';
import { tunnel } from '../stage-kit.js';
import { shape as S, join, put, picture, sign as twoFaced, range, grid, rbox, ball, rod, ring, pill, lathe, tube, TAU, HALF } from '../shapes.js';
import { MAHOGANY, BRASS, LEATHER, PEARL, outward } from './pool-table.js';
import { chalk, cueRest } from './pool-things.js';
import { GLOW } from '../light.js';

const font = (g, size, style = 'italic 700') => { g.font = `${style} ${size}px "Barlow Condensed", sans-serif`; };

/* ---------- Balls ---------- */
const COLOURS = ['#f6f1e2', '#f2b90f', '#1746b8', '#d8202a', '#5a2a8c', '#f2701a', '#0f7a44', '#8a1a24', '#121214'];
const skin = (id) => picture(512, 256, (g, w, h) => {
  const c = COLOURS[id > 8 ? id - 8 : id]; g.fillStyle = id > 8 ? COLOURS[0] : c; g.fillRect(0, 0, w, h); if (id > 8) { g.fillStyle = c; g.fillRect(0, h * 0.27, w, h * 0.46); }
  if (!id) { g.fillStyle = '#d8202a'; for (const x of [0.1, 0.35, 0.6, 0.85]) { g.beginPath(); g.arc(w * x, h / 2, 9, 0, 7); g.fill(); } return; }
  for (const x of [0.25, 0.75]) { g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(w * x, h / 2, 40, 0, 7); g.fill(); g.fillStyle = '#121214'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 58, '700'); g.fillText(String(id), w * x, h / 2 + 4); if (id === 6 || id === 9) g.fillRect(w * x - 13, h / 2 + 25, 26, 4); }
});
export class BallsView {
  constructor(logic, env) {
    this.logic = logic; this.root = new THREE.Group(); const geo = new THREE.SphereGeometry(R, 40, 26), q = new THREE.Quaternion();
    this.balls = logic.list.map((b) => { const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: skin(b.id), roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: env })); m.castShadow = m.receiveShadow = true; m.quaternion.copy(q.random()); this.root.add(m); return { b, m, sink: 0 }; });
    this.axis = new THREE.Vector3(); this.turn = new THREE.Quaternion();
  }
  update(dt) {
    for (const o of this.balls) {
      const { b, m } = o, gone = b.state === 'potted'; o.sink = gone ? o.sink + dt : 0; m.visible = o.sink < 0.5; if (!m.visible) { b.dx = b.dz = 0; continue; }
      m.position.set(b.x, (b.state === 'on' ? CLOTH : b.y) + R - 60 * o.sink * o.sink, b.z); const d = Math.hypot(b.dx, b.dz);
      if (d > 1e-4) { if (d < 40) m.quaternion.premultiply(this.turn.setFromAxisAngle(this.axis.set(b.dz / d, 0, -b.dx / d), d / R)); b.dx = b.dz = 0; }
    }
  }
}
// The cue that breaks: draws back during the countdown, strikes, and is gone
export class Cue {
  constructor(D, kit) {
    const L = 210, wood = { c: 0xe2b878, r: 0.22, g: 'wood' }, g = lathe([[0, 0], [1.25, 0], [1.35, 0.5], [1.35, 1.6]], 20), parts = [S(g, { c: 0x2f7fd0, r: 0.9 }), S(rod(1.4, 4, 1.4, 20), { c: 0xf6f1e2, r: 0.2 }, 0, 3.6, 0), S(rod(1.4, 130, 2.5, 20), wood, 0, 70.6, 0), S(rod(2.55, 3, 2.6, 24), BRASS, 0, 137, 0), S(rod(2.6, 60, 3.5, 24), { c: 0x2a1712, r: 0.18, g: 'wood' }, 0, 168.5, 0), S(rod(3.5, L - 198.5, 3.4, 24), { c: 0x17120f, r: 0.7 }, 0, L - 5.7, 0)];
    for (let k = 0; k < 4; k++) parts.push(S(new THREE.ConeGeometry(1.3, 30, 4).scale(1, 1, 0.3), { c: 0xe2b878, r: 0.2 }, Math.cos(k * HALF) * 2.55, 154, Math.sin(k * HALF) * 2.55, 0, -k * HALF + HALF, 0));
    this.mesh = new THREE.Mesh(join(parts), kit); this.mesh.castShadow = true; const [x, z] = D.rack, [cx, cz] = D.cue, l = Math.hypot(x - cx, z - cz); this.dir = new THREE.Vector3(-(x - cx) / l, 0.52, -(z - cz) / l).normalize(); this.at = new THREE.Vector3(cx, CLOTH + R, cz); this.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.dir); this.t = 9;
  }
  update(dt, race) {
    const ready = race.count > 0.6 && !race.time, m = this.mesh; if (ready) this.t = 0; else this.t += dt; const back = ready ? 5 + 13 * Math.max(0, Math.min(1, (3.6 - race.count) / 2.8)) ** 2 : this.t < 0.06 ? 18 * (1 - this.t / 0.06) : (this.t - 0.06) ** 2 * 190;
    m.visible = back < 260 && !(race.autopilot && !race.time); m.position.copy(this.at).addScaledVector(this.dir, R + back);
  }
}

/* ---------- The triangle ---------- */
export function triangle(Q, solids) {
  const C = solids.filter((s) => s.kind === 'chalk'), a0 = Math.atan2(C[0].z - Q.z, C[0].x - Q.x), corner = (r, k) => new THREE.Vector2(Math.cos(a0 + (k * TAU) / 3) * r, -Math.sin(a0 + (k * TAU) / 3) * r);
  const round = (r, q) => { const p = []; for (let k = 0; k < 3; k++) { const c = corner(r - q * 2, k), a = -(a0 + (k * TAU) / 3); for (let j = 0; j <= 12; j++) { const t = a + (1 - j / 6) * (Math.PI / 3); p.push(new THREE.Vector2(c.x + Math.cos(t) * q, c.y + Math.sin(t) * q)); } } return p; };
  const sh = new THREE.Shape(round(64, 12)); sh.holes.push(new THREE.Path(round(52, 8))); const y = Q.y + 0.6;
  const out = [S(new THREE.ExtrudeGeometry(sh, { depth: 4.4, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 3 }).rotateX(-HALF), { ...MAHOGANY, c: 0x8f4c26 }, Q.x, y, Q.z)];
  for (let k = 0; k < 3; k++) { const a = a0 + ((k + 0.5) * TAU) / 3; for (const o of [-24, 0, 24]) out.push(S(rod(1.1, 0.3, 1.1, 20), k === 1 && !o ? BRASS : PEARL, Q.x + Math.cos(a) * 29 - Math.sin(a) * o, y + 5.05, Q.z + Math.sin(a) * 29 + Math.cos(a) * o)); }
  return out;
}

/* ---------- Tunnels ---------- */
// A leather cue case lying open at both ends, lined in red velvet
export function cueCase(T, C) {
  const pos = (s, lat, h) => along(T, s, lat, h), out = [arch(pos, C.from, C.to, 1.6, vault(31, 13.3, 11.4, -0.5, 0.72), vault(31, 15.6, 13.8, -0.5, 0.72), null, LEATHER, 5, 0x8e1420)], rib = (s, w, t, look) => out.push(S(tube(range(25, (k) => { const [o, h] = vault(25, w, w - 1.7, -0.3, 0.72)[k]; return pos(s, o, h); }), t, 60, 9), look));
  for (const s of [C.from, C.to]) rib(s, 15.4, 0.85, BRASS); const mid = (C.from + C.to) / 2, L = C.to - C.from; for (const f of [0.18, 0.82]) for (const d of [-2, 2]) rib(C.from + L * f + d, 15.75, 0.34, { c: 0xc9a36a, r: 0.8 });
  // Handle and catches along the top and the side you see
  const top = pos(mid, 0, 14), i = Math.round(mid) % T.n, turn = -Math.atan2(T.tz[i], T.tx[i]); out.push(put([S(tube([[-7, 0, 0], [-6, 3, 0], [0, 4, 0], [6, 3, 0], [7, 0, 0]], 0.9, 30, 10), LEATHER), ...[-7, 7].map((x) => S(ring(1.2, 0.4, 20, 8), BRASS, x, 0.3, 0))], ...top, turn));
  for (const f of [0.3, 0.7]) for (const lat of [-9, 9]) { const p = pos(C.from + L * f, lat, 11.9); out.push(put([S(rbox(4.6, 0.9, 3.2, 0.35, 3), BRASS), S(ball(0.7, 12, 9), BRASS, 0, 0.7, 0)], ...p, turn).map((g) => g)); }
  return out;
}
// The ball return: a wooden pipe with brass hoops, from the pocket out along the front of the table
export function ballReturn(T, C) {
  if (C.open) return tunnel(T, C, { w: 12.9, h: 11, t: 2, base: -0.6, sq: 0.85, look: { ...MAHOGANY, c: 0x6b3219 }, lining: 0x1c0c07, ends: { look: BRASS, t: 1.1 } });
  const pos = (s, lat, h) => along(T, s, lat, h), out = [arch(pos, C.from, C.to, 1.6, vault(29, 12.9, 11, -0.6, 0.85), vault(29, 14.9, 13, -0.6, 0.85), null, { ...MAHOGANY, c: 0x6b3219 }, 5, 0x1c0c07)];
  for (let s = C.from, n = Math.round((C.to - C.from) / 15), k = 0; k <= n; k++) { const q = s + ((C.to - s) * k) / n, V = vault(25, 15.2, 13.3, -0.6, 0.85); out.push(S(tube(V.map(([o, h]) => pos(q, o, h)), k && k < n ? 0.6 : 1.1, 56, 9), BRASS)); if (k % 2 && k < n) for (const j of [5, 9, 12, 15, 19]) out.push(S(ball(0.62, 9, 7), BRASS, ...pos(q + 3, V[j][0] * 0.99, V[j][1] * 0.99))); }
  return out;
}

/* ---------- The armchair ---------- */
const HIDE = 0x4a1b10;
export function armchair(G, solids) {
  const [x0, z0, x1, z1] = G.box, Y = G.y, H = { c: (x, y, z) => HIDE, r: 0.36, g: 'glaze' }, DARK = { c: 0x301009, r: 0.42, g: 'glaze' }, get = (k) => solids.filter((q) => q.kind === k), back = get('back')[0], out = [], face = back.x - back.w / 2;
  // Seat: two wide cushions meeting in the middle, rolled over at the front
  const zm = (z0 + z1) / 2; for (const [a, b] of [[z0 - 14, zm], [zm, z1 + 12]]) out.push(S(outward(grid(26, 34, (r, c) => { const u = c / 33, v = r / 25, x = x0 - 9 + (x1 + 6 - x0 + 9) * u, z = a + (b - a) * v, ex = Math.max(0, 1 - (x - x0 + 9) / 9), ez = Math.max(0, 1 - Math.min(z - a, b - z) / 3.4); return [x, Y + 0.02 - 9 * ex ** 2.6 - (z === a || z === b || ez ? 1.7 * ez ** 2 : 0), z]; }), [(x0 + x1) / 2, Y - 60, (a + b) / 2]), H), S(tube([[x0 + 1, Y - 0.4, a + 1.2], [x1, Y - 0.4, a + 1.2]], 0.55, 8, 8), DARK), S(tube([[x0 + 1, Y - 0.4, b - 1.2], [x1, Y - 0.4, b - 1.2]], 0.55, 8, 8), DARK));
  out.push(S(rbox(x1 - x0 + 30, 40, z1 - z0 + 44, 5, 4), DARK, (x0 + x1) / 2 + 10, Y - 27, zm), S(rbox(8, 3, z1 - z0 + 40, 1, 2), BRASS, x0 - 6, Y - 40, zm));
  // Deep buttoned back
  const tall = back.h + 4, U = 15, wide = back.d, tuft = (z, y) => { const a = (z / U + y / U) * Math.PI, b = (z / U - y / U) * Math.PI; return Math.min(Math.abs(Math.sin(a)), Math.abs(Math.sin(b))) ** 0.55; };
  out.push(S(outward(grid(56, 200, (r, c) => { const y = (r / 55) * tall, z = (c / 199 - 0.5) * wide, roll = Math.max(0, (y - tall + 12) / 12); return [face + 3.4 - 3.4 * tuft(z, y) + roll * roll * 7, Y + y, back.z + z]; }), [face + 60, Y + 20, back.z]), { ...H, c: (x) => (x > face + 2.6 ? 0x260b06 : HIDE) }));
  for (let r = 0; r < 7; r++) for (let c = -9; c <= 9; c++) { const z = (c + (r % 2 ? 0.5 : 0)) * U, y = r * U * 0.5; if (y > 2 && y < tall - 9 && Math.abs(z) < wide / 2 - 3) out.push(S(ball(1.05, 12, 9).scale(0.6, 1, 1), BRASS, face + 2.8, Y + y, back.z + z)); }
  out.push(S(pill(9, wide - 12, 18).rotateX(HALF), H, face + 13, Y + tall - 3, back.z), S(rbox(17, tall, wide, 4, 3), DARK, face + 14, Y + tall / 2 - 2, back.z));
  // Rolled arms, with a scroll of brass nails on the front
  for (const A of get('arm')) { const L = A.w, xs = A.x - L / 2, top = A.h - A.d / 2; out.push(S(rod(A.d / 2, L, A.d / 2, 34).rotateZ(HALF), H, A.x, Y + top, A.z), S(rbox(L - 2, 26, A.d - 5, 2, 3), H, A.x, Y + top - 12, A.z), S(rod(A.d / 2 - 1.2, 1.4, A.d / 2 - 1.2, 30).rotateZ(HALF), DARK, xs - 0.3, Y + top, A.z), S(ball(1.5, 14, 10), BRASS, xs - 1, Y + top, A.z)); for (let k = 0; k < 18; k++) out.push(S(ball(0.62, 8, 6), BRASS, xs - 1, Y + top + Math.sin((k / 18) * TAU) * (A.d / 2 - 2.4), A.z + Math.cos((k / 18) * TAU) * (A.d / 2 - 2.4))); }
  for (const [x, z] of [[x0, z0 - 8], [x0, z1 + 8], [x1 + 14, z0 - 8], [x1 + 14, z1 + 8]]) out.push(S(lathe([[0, 0], [4, 0], [6, 8], [8, 40], [9, 60]], 22), MAHOGANY, x, -118, z));
  // Left on the seat
  for (const q of get('remote')) out.push(put([S(rbox(q.w, q.h, q.d, 1.6, 4), { c: 0x202227, r: 0.45 }, 0, q.h / 2, 0), S(rod(2, 0.5, 2, 22), { c: 0xe0242c, r: 0.35 }, -13, q.h, -1.6), S(ring(2.6, 0.55, 28, 8).rotateX(HALF), { c: 0x3a3d45, r: 0.4 }, -4.5, q.h, 0), S(rod(1.4, 0.4, 1.4, 20), { c: 0xd8dade, r: 0.4 }, -4.5, q.h, 0), ...range(9, (k) => S(rbox(1.9, 0.6, 1.5, 0.3, 2), { c: [0xd8dade, 0xd8dade, 0xd8dade, 0x3f8fe0, 0xffc21e, 0x1fae5a][k > 5 ? k - 3 : 0], r: 0.5 }, 3 + (k % 3) * 3.4, q.h, -2.6 + Math.floor(k / 3) * 2.6))], q.x, Y, q.z, q.turn));
  for (const q of get('pillow')) { const W = q.w * 0.5 + 1, V = q.h * 0.62, g = grid(24, 48, (r, c) => { const v = (r / 23) * Math.PI - HALF, u = (c / 48) * TAU, p = (t, e) => Math.sign(t) * Math.abs(t) ** e; return [p(Math.cos(v), 0.45) * p(Math.cos(u), 0.45) * W, p(Math.sin(v), 0.45) * V, p(Math.cos(v), 0.9) * p(Math.sin(u), 0.9) * q.d * 0.62]; }, { closed: true });
    out.push(put([S(outward(g, [0, 0, 0]), { c: (x, y) => (Math.abs(((x / 6 + y / 6) % 2 + 2) % 2 - 1) < 0.16 || Math.abs(((x / 6 - y / 6) % 2 + 2) % 2 - 1) < 0.16 ? 0xf0cf6a : 0xc98a1a), r: 0.95, g: 'fur' }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => S(ball(2, 12, 9), { c: 0xf0cf6a, r: 0.9, g: 'fur' }, a * W * 0.93, b * V * 0.93, 0)))], q.x, Y + V - 0.4, q.z, q.turn)); }
  return out;
}

/* ---------- Start and finish ---------- */
export class PoolParty extends TableParty {
  constructor(T, { kit, uniforms }) {
    super(T, uniforms); const LINE = 3, at = (k, lat) => { const q = (LINE + k + T.n) % T.n; return [T.x[q] + T.nx[q] * lat, T.z[q] + T.nz[q] * lat]; }, Y = CLOTH, fixed = [], mesh = (g, m = kit) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; this.root.add(q); return q; };
    // An upright phone only has room for the lights, not the rack as well
    this.look = new THREE.Vector3(-3, 0, 1); this.start = new THREE.Vector3(innerWidth < innerHeight ? 14 : -28, 0, -24); this.back = 1.6; this.idle = [0.9, 0.42, 0.06]; this.dark = [0.12, 0.05, 0.02]; // during the countdown the camera steps back, to show the lights and the break together
    // Three green glass lampshades on a mahogany board, held up by two cue rests
    const [bx, bz] = at(-3, 23), BIG = 0.78, face = new THREE.Matrix4().compose(new THREE.Vector3(bx, 10.6, bz), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, 0, 0)), new THREE.Vector3(BIG, BIG, BIG)), flat = [S(rbox(25, 11.4, 1.3, 0.9, 4), MAHOGANY, 0, -0.9, 0), S(rbox(25.8, 0.7, 1.7, 0.3, 2), BRASS, 0, 4.8, 0), S(rbox(25.8, 0.7, 1.7, 0.3, 2), BRASS, 0, -6.6, 0)];
    for (const k of [-1, 0, 1]) flat.push(S(lathe([[1.5, 0], [2.6, 0.2], [3.5, 1.1], [3.95, 2.4], [3.8, 2.4], [3.3, 1.3], [2.4, 0.6], [0, 0.5]], 40).rotateX(HALF), { c: (x, y, z) => (z > 0.55 && Math.hypot(x, y) < 3.35 + z * 0.23 && z < 2.3 && Math.hypot(x, y) < 3.75 ? 0xf4f0dc : 0x0f8a50), r: 0.12 }, k * 8, 1, 0.6), S(ring(3.9, 0.22, 40, 8), BRASS, k * 8, 1, 3));
    fixed.push(...flat.map((g) => g.applyMatrix4(face))); for (const s of [-1, 1]) fixed.push(...put(cueRest(15), bx + s * 7.6, Y, bz - 2, 0, 0.86)); this.spots.push({ x: bx, z: bz - 1, w: 24, d: 9 });
    const sign = this.words = twoFaced(1024, 150, 'Your break', (g, w, h, words) => { g.fillStyle = '#f3ead2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7c3018'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#17171a'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 104); g.fillText(words, w / 2, h / 2 + 8); for (const x of [150, 874]) { g.fillStyle = '#17171a'; g.beginPath(); g.arc(x, h / 2, 44, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, h / 2, 23, 0, 7); g.fill(); g.fillStyle = '#17171a'; font(g, 40, '700'); g.fillText('8', x, h / 2 + 3); } });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(23, 3.3), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.6, envMapIntensity: 0.4 })); plate.applyMatrix4(face.clone().multiply(new THREE.Matrix4().makeTranslation(0, -4.5, 0.72))); this.root.add(plate);
    this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1.75, 28, 18), new THREE.MeshBasicMaterial(), 3); const m4 = new THREE.Matrix4(); for (let k = 0; k < 3; k++) { this.lamps.setMatrixAt(k, m4.copy(face).multiply(new THREE.Matrix4().makeTranslation((k - 1) * 8, 1, 1.9))); this.lamps.setColorAt(k, new THREE.Color(0xffd080)); } this.root.add(this.lamps);

    // Chequered flags stood in cubes of chalk
    const check = picture(192, 128, (x) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#141416' : '#f6f4ee'; x.fillRect(a * 32, b * 32, 32, 32); } }), cloth = new THREE.MeshStandardMaterial({ map: check, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.4 });
    cloth.onBeforeCompile = (s) => { s.uniforms.uTime = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = position.x * .13; transformed.z += sin(position.x * 1.5 - uTime * 9. + position.y * .5) * fl; transformed.y += sin(position.x - uTime * 7.) * fl * .35;'); }; cloth.customProgramCacheKey = () => 'tableflag';
    const posts = T.map.balls.posts; this.flags = [[-17, 15], [16, 15], posts[0], posts[1]].map(([k, lat], n) => { const [x, z] = at(k, lat), g = new THREE.Group(); g.position.set(x, Y, z); fixed.push(...put(chalk(2.6), x, Y, z, n)); const stick = mesh(S(rod(0.2, 9.4, 0.12, 8), { c: 0xe2bd84, r: 0.4 }, 0, 6, 0)), f = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.1, 12, 3).translate(2.3, 0, 0), cloth); f.castShadow = true; f.position.set(0.1, 8.9, 0); g.add(stick, f); this.root.add(g); this.spots.push({ x, z, r: 2.6 }); return { g, f, ph: n * 1.7 }; });
    // Dice cups full of confetti, with the dice beside them
    this.poppers = [[20, 16.4], posts[2]].map(([k, lat]) => { const [x, z] = at(k, lat), lean = z < T.z[LINE] ? 0.42 : -0.3; fixed.push(put([S(lathe([[0, 0], [2.1, 0], [2.3, 0.5], [2.6, 5.6], [2.9, 5.9], [2.5, 6], [2.2, 5.4], [0, 1.4]], 36), { c: (a, b) => (b > 5.5 || Math.abs(b - 1) < 0.35 ? 0xe0ad4a : 0x5c1f12), r: 0.4 })].map((g) => g.rotateX(lean)), x, Y + 0.4, z)); for (const [q, c] of [[-4.4, 0xf4f0e4], [4.2, 0xd8202a]]) fixed.push(put([S(rbox(2, 2, 2, 0.35, 3), { c, r: 0.25 }, 0, 1, 0), ...[[-0.5, -0.5], [0.5, 0.5], [0, 0]].map(([a, b]) => S(rod(0.2, 0.05, 0.2, 10), { c: c === 0xd8202a ? 0xffffff : 0x17171a }, a, 2, b))], x + q, Y, z + 1, q)); this.spots.push({ x, z, r: 6 }); const i = (LINE + k) % T.n; return { x, y: Y + 6, z, side: Math.sign(lat), n: [T.nx[i], T.nz[i]] }; });
    // Bottles of pop
    const pop = { c: (x, y) => (y > 9.6 ? 0xd8ecd8 : 0x5a2410), r: 0.06, e: GLOW.inner };
    this.bottles = [[-24, 17.5], [-30, 17]].map(([k, lat], n) => { const [x, z] = at(k, lat), g = mesh(join(S(lathe([[0, 0], [2.3, 0], [2.6, 0.5], [2.2, 3.4], [2.6, 7], [1.2, 10.6], [1, 13], [1.3, 13.2], [1.3, 13.8], [0.9, 13.8]], 40), pop), S(new THREE.CylinderGeometry(2.5, 2.4, 2.6, 40, 1, true), { c: [0xc4202c, 0x1d3f7a][n], r: 0.6, g: 'paper' }, 0, 5.4, 0), S(rod(1.45, 0.7, 1.45, 20), BRASS, 0, 14, 0))); g.position.set(x, Y, z); this.spots.push({ x, z, r: 3.4 }); return { g, x, z, wait: 0, pour: 0, ph: n * 2 }; });
    // A gold cup, spitting sparks
    const [cx, cz] = at(34, 18.4); fixed.push(put([S(rbox(6, 2.4, 6, 0.4, 3), { c: 0x2a1712, r: 0.3, g: 'wood' }, 0, 1.2, 0), S(lathe([[0, 2.4], [2.2, 2.4], [2, 3], [0.6, 4], [0.7, 5.4], [2.6, 7], [3.6, 9.6], [3.9, 12], [3.6, 12], [3, 9.4], [0, 8]], 40), { c: 0xf0bc48, m: 0.95, r: 0.16 }), ...[-1, 1].map((s) => S(tube([[s * 3.4, 11, 0], [s * 5.6, 11.2, 0], [s * 5.4, 8.6, 0], [s * 2.9, 7.6, 0]], 0.36, 22, 8), { c: 0xf0bc48, m: 0.95, r: 0.16 })), S(rbox(3.4, 1, 0.2, 0.1, 2), { c: 0xf0bc48, m: 0.9, r: 0.3 }, 0, 1.2, 3)], cx, Y, cz)); this.spark = { x: cx, y: Y + 12.4, z: cz }; this.spots.push({ x: cx, z: cz, r: 6 });
    mesh(join(fixed));
  }
}
