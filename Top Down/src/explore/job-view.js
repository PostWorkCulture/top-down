// The hexagons of the challenges (jobs.js): flat on the ground, lit in the colour of their kind, with a low shimmer above them. Nothing here is
// solid and nothing stands in the way. Where a pizza goes there is a bigger one, a taller light to find it by, and the customer waiting beside
// it, waving. While a pizza is on its way its box rides on the back of your bike, and when you get there the customer has it.
import * as THREE from 'three';
import { shape as S, join, picture, pill, ball, rod } from '../shapes.js';
import { KINDS, HEX } from './jobs.js';

const RINGS = 6, ROUND = 36, EDGE = 92 / 128, SEEN = 460; // EDGE: how much of the picture the hexagon itself takes, the rest is glow
const BOX = { x: -1.07, y: 1.5, w: 0.64, t: 0.11 }, THANKS = 7; // BOX: where it sits on a bike, in the bike's own measure, over the back mudguard. THANKS: seconds the customer stands there with it
const css = (c) => `#${c.toString(16).padStart(6, '0')}`;
const hexagon = (g, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + (k * Math.PI) / 3; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };

// What is in the middle of each kind
const ICON = {
  pizza(g, c) {
    g.beginPath(); g.moveTo(-40, -26); g.quadraticCurveTo(0, -50, 40, -26); g.lineTo(0, 50); g.closePath(); g.fill(); g.lineWidth = 9; g.beginPath(); g.moveTo(-44, -30); g.quadraticCurveTo(0, -56, 44, -30); g.stroke();
    g.fillStyle = c; for (const [x, y, r] of [[-12, -16, 8], [13, -8, 7], [-1, 14, 7]]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
  },
  jumps(g) {
    g.beginPath(); g.moveTo(-52, 34); g.lineTo(-4, 34); g.lineTo(-4, -2); g.closePath(); g.fill();
    g.lineWidth = 10; g.beginPath(); g.moveTo(4, -14); g.quadraticCurveTo(30, -56, 48, 6); g.stroke(); g.beginPath(); g.moveTo(34, 2); g.lineTo(50, 22); g.lineTo(60, -4); g.closePath(); g.fill();
  },
  tricks(g) {
    g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 34, -0.2, 4.5); g.stroke(); const a = 4.5, x = Math.cos(a) * 34, y = Math.sin(a) * 34;
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(22, 0); g.lineTo(-10, -20); g.lineTo(-10, 20); g.closePath(); g.fill(); g.restore();
  },
  sprint(g) {
    g.lineWidth = 11; g.beginPath(); g.moveTo(-26, 44); g.lineTo(-26, -42); g.stroke();
    g.beginPath(); g.moveTo(-24, -40); g.lineTo(36, -18); g.lineTo(-24, 4); g.closePath(); g.fill();
  },
};
// The picture painted on the ground. goal: where a pizza goes, a ring of arrows in place of the icon
const paint = (kind, goal) => picture(256, 256, (g) => {
  const c = css(KINDS[kind].colour); g.translate(128, 128); g.lineJoin = g.lineCap = 'round';
  const halo = g.createRadialGradient(0, 0, 60, 0, 0, 127); halo.addColorStop(0, `${c}00`); halo.addColorStop(0.55, `${c}b0`); halo.addColorStop(1, `${c}00`); g.fillStyle = halo; g.fillRect(-128, -128, 256, 256);
  hexagon(g, 92); g.fillStyle = '#17181dcc'; g.fill(); g.fillStyle = `${c}66`; g.fill(); g.strokeStyle = c; g.lineWidth = 15; g.stroke(); g.strokeStyle = '#fff8e8'; g.lineWidth = 4; g.stroke();
  hexagon(g, 70); g.strokeStyle = '#fff8e866'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = g.strokeStyle = '#fff8e8';
  if (goal) { g.lineWidth = 11; for (let k = 0; k < 3; k++) { g.save(); g.rotate((k * Math.PI * 2) / 3 + Math.PI / 6); g.beginPath(); g.moveTo(-16, 56); g.lineTo(0, 38); g.lineTo(16, 56); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 13, 0, 6.3); g.fill(); } else ICON[kind](g, c);
});
// A sheet laid over whatever ground is there
function drape(w, x, z, y, half) {
  const n = (RINGS + 1) * (ROUND + 1), P = new Float32Array(n * 3), U = new Float32Array(n * 2), idx = [], high = (a, b) => Math.max(y - 2, Math.min(y + 2, w.floor(a, b, y + 1.2))); let k = 0;
  for (let r = 0; r <= RINGS; r++) for (let a = 0; a <= ROUND; a++, k++) { const q = (a / ROUND) * Math.PI * 2, R = (half * r) / RINGS, u = Math.cos(q) * R, v = Math.sin(q) * R; P.set([x + u, high(x + u, z + v) + 0.07, z + v], k * 3); U.set([0.5 + u / half / 2, 0.5 + v / half / 2], k * 2); }
  for (let r = 0; r < RINGS; r++) for (let a = 0; a < ROUND; a++) { const o = r * (ROUND + 1) + a; idx.push(o, o + 1, o + ROUND + 1, o + ROUND + 1, o + 1, o + ROUND + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(idx); return g;
}
// The shimmer above one: the six sides of the hexagon, fading out upwards
const fade = () => picture(4, 64, (g) => { const l = g.createLinearGradient(0, 64, 0, 0); l.addColorStop(0, '#ffffff'); l.addColorStop(0.25, '#9a9a9a'); l.addColorStop(1, '#000000'); g.fillStyle = l; g.fillRect(0, 0, 4, 64); });
// Somebody waiting for a pizza: [the body, the arm that waves]
function person(shirt, legs) {
  const skin = 0xd9a47c, body = join(S(pill(0.13, 0.62), { c: legs, r: 0.85 }, -0.15, 0.44, 0), S(pill(0.13, 0.62), { c: legs, r: 0.85 }, 0.15, 0.44, 0), S(pill(0.27, 0.42), { c: shirt, r: 0.8 }, 0, 1.2, 0),
    S(ball(0.2, 16, 12), { c: skin, r: 0.7 }, 0, 1.78, 0), S(ball(0.21, 16, 12), { c: 0x3b2a20, r: 0.9 }, 0, 1.83, -0.04), S(pill(0.085, 0.5), { c: shirt, r: 0.8 }, -0.37, 1.17, 0, 0, 0, 0.12));
  const arm = join(S(pill(0.085, 0.52), { c: shirt, r: 0.8 }, 0, 0.3, 0), S(ball(0.1, 12, 8), { c: skin, r: 0.7 }, 0, 0.64, 0)); return [body, arm];
}
const WEAR = { barn: [0x4f6b3a, 0x3a3f4a], mill: [0xc9a23a, 0x5a4634], plane: [0x26324a, 0x1c2130], site: [0xe8862c, 0x3a3f4a], piste: [0xc23a4a, 0x26324a], rim: [0xd8d2c2, 0x5a4634] };
// A pizza box: flat, square, cream card, with a red print on the lid that reads from above. rack: on the little carrier that holds it on a bike
const lid = () => picture(128, 128, (g) => {
  g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#c8402e'; g.lineWidth = 8; g.strokeRect(10, 10, 108, 108); g.translate(64, 64); g.fillStyle = '#c8402e'; g.beginPath(); g.arc(0, 0, 35, 0, 6.3); g.fill();
  g.strokeStyle = '#efe6d2'; g.lineWidth = 3.5; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3 + 0.3; g.beginPath(); g.moveTo(Math.cos(a) * 35, Math.sin(a) * 35); g.lineTo(-Math.cos(a) * 35, -Math.sin(a) * 35); g.stroke(); }
  g.fillStyle = '#efe6d2'; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + 0.82; g.beginPath(); g.arc(Math.cos(a) * 21, Math.sin(a) * 21, 4.2, 0, 6.3); g.fill(); }
});
function pizzaBox(kit, print, rack) {
  const { w, t } = BOX, dark = { c: 0x1a1b1e, r: 0.45, m: 0.7 }, parts = [S(new THREE.BoxGeometry(w, t, w), { c: 0xefe6d2, r: 0.85, g: 'paper' })];
  if (rack) parts.push(S(new THREE.BoxGeometry(w * 0.8, 0.03, w * 0.62), dark, 0, -t / 2 - 0.015, 0), ...[-1, 1].map((s) => S(rod(0.016, 0.26, 0.016, 8), dark, 0.2, -t / 2 - 0.15, s * 0.1, 0, 0, 0.5)), S(new THREE.BoxGeometry(0.05, t + 0.012, w + 0.012), { c: 0x26282c, r: 0.6 }, -w * 0.3, 0, 0));
  const g = new THREE.Group(), card = new THREE.Mesh(join(parts), kit), top = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.95, w * 0.95).rotateX(-Math.PI / 2).translate(rack ? w * 0.02 : 0, t / 2 + 0.004, 0), print); card.castShadow = top.receiveShadow = true; g.add(card, top); return g;
}

import { ADDS } from '../light.js';
export class JobView {
  constructor(w, kit, jobs) {
    this.jobs = jobs; this.root = new THREE.Group(); this.t = 0; this.mats = []; this.pads = []; const beam = fade(), flat = (map) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }); this.mats.push(m); return m; };
    const light = (c) => new THREE.MeshBasicMaterial({ map: beam, color: c, transparent: true, depthWrite: false, toneMapped: false, ...ADDS, side: THREE.DoubleSide, fog: false });
    const floors = {}, goals = {}, lights = {}; for (const k of Object.keys(KINDS)) { floors[k] = flat(paint(k)); lights[k] = light(KINDS[k].colour); } goals.pizza = flat(paint('pizza', true)); goals.sprint = flat(paint('sprint', true));
    const lamp = (x, z, y, r, h, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6, 1, true), mat); m.position.set(x, y + h / 2 + 0.05, z); m.renderOrder = 0.7; return m; };
    const print = new THREE.MeshStandardMaterial({ map: lid(), roughness: 0.85 }); this.box = new THREE.Group(); this.box.matrixAutoUpdate = false; this.box.visible = false; const on = pizzaBox(kit, print, true); on.position.set(BOX.x, BOX.y, 0); on.rotation.z = -0.1; this.box.add(on); this.bike = null;
    for (const P of jobs.pads) {
      const k = P.J.kind, g = new THREE.Group(), disc = new THREE.Mesh(drape(w, P.x, P.z, P.y, HEX.r / EDGE), floors[k]); disc.renderOrder = 0.6; disc.frustumCulled = false; g.add(disc, lamp(P.x, P.z, P.y, HEX.r, 1.5, lights[k])); this.root.add(g); const o = { P, g, goal: null, gates: null, thanks: 0 }; this.pads.push(o);
      if (P.gates) {
        o.gates = P.gates.map((G) => {
          const mg = new THREE.Group(), sheet = new THREE.Mesh(drape(w, G.x, G.z, G.y, HEX.mark / EDGE), goals.sprint);
          sheet.renderOrder = 0.6; sheet.frustumCulled = false;
          mg.add(sheet, lamp(G.x, G.z, G.y, HEX.mark, 9, lights.sprint)); mg.visible = false; this.root.add(mg); return mg;
        });
      }
      if (!P.to) continue; const T = P.to, G = (o.goal = new THREE.Group()), mark = (o.mark = new THREE.Group()), sheet = new THREE.Mesh(drape(w, T.x, T.z, T.y, HEX.mark / EDGE), goals.pizza); sheet.renderOrder = 0.6; sheet.frustumCulled = false; mark.add(sheet, lamp(T.x, T.z, T.y, HEX.mark, 7, lights[k]));
      const [body, arm] = person(...(WEAR[P.J.id] || WEAR.barn)), man = (o.man = new THREE.Group()), a = new THREE.Mesh(body, kit), b = (o.arm = new THREE.Mesh(arm, kit)), got = (o.got = pizzaBox(kit, print)); a.castShadow = b.castShadow = true; b.position.set(0.37, 1.42, 0); got.position.set(0.1, 1.12, 0.52); got.rotation.x = 0.12; got.visible = false; man.add(a, b, got); man.scale.setScalar(1.9);
      o.feet = w.floor(T.man.x, T.man.z, T.y + 1.5); man.position.set(T.man.x, o.feet, T.man.z); man.rotation.y = Math.PI / 2 - T.h; G.add(mark, man); G.visible = false; this.root.add(G);
    }
  }
  // Something happened to a challenge: the customer takes the pizza and stands there with it for a moment
  happen(e) { if (e.what === 'won' && e.P.to) { const o = this.pads.find((p) => p.P === e.P); if (o) o.thanks = THANKS; } }
  // q: the rider. M: how the fleet draws their bike, { body } (see car.js). Only what is near enough to be seen is drawn, where a pizza goes only
  // while it is on its way, and its box is on the bike for just as long: fixed to the frame, so it goes with it through every trick
  update(dt, q, M) {
    this.t += dt; const on = this.jobs.job, beat = 0.82 + 0.18 * Math.sin(this.t * 3.2); for (const m of this.mats) m.opacity = beat;
    if (M && this.bike !== M.body) { this.bike = M.body; M.body.add(this.box); } this.box.visible = !!on && on.J.kind === 'pizza'; if (this.box.visible && M) this.box.matrix.copy(M.body.material.userData.uFrame.value);
    for (const o of this.pads) {
      const P = o.P; o.g.visible = Math.abs(P.x - q.x) < SEEN && Math.abs(P.z - q.z) < SEEN;
      if (o.gates) o.gates.forEach((mg, i) => { mg.visible = !!on && on.P === P && i === on.n; });
      if (!o.goal) continue;
      const going = !!on && on.P === P, T = P.to; if (going) o.thanks = 0; else o.thanks = Math.max(0, o.thanks - dt); const has = o.thanks > 0;
      o.goal.visible = (going || has) && Math.abs(T.x - q.x) < SEEN * 1.6 && Math.abs(T.z - q.z) < SEEN * 1.6; if (!o.goal.visible) continue;
      o.mark.visible = going; o.got.visible = has; o.man.position.y = o.feet + (has ? Math.abs(Math.sin(this.t * 9)) * 0.22 * Math.min(1, o.thanks / 2) : 0); // a little hop of joy
      if (has) o.arm.rotation.set(1.2, 0, 0.3); else o.arm.rotation.set(0, 0, -0.5 + Math.sin(this.t * 7) * 0.45);
    }
  }
}
