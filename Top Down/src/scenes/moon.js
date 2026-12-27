// Draws the Moon base: grey dust and craters under a hard white sun, a road of dark metal plates, a tall white rocket on its pad beside the first
// bend, a lander in the great crater and a few domes by the road home. The land itself comes from country.js.
import * as THREE from 'three';
import { country } from './country.js';
import { shape as S, ball, rbox, rod, ring, tube, range, put, curvy, lastLap, TAU, HALF } from '../shapes.js';
import { GLOW } from '../light.js';
import { sampleOf } from '../track.js';

export const look = { room: 'sky', background: 0x0b0d13, exposure: 1.4, env: 0.2, sunDir: [0.78, 0.6, -0.34], hemi: [0xaebbd6, 0x4a4c55, 0.42], sun: [0xfff6ea, 3.6] };
const WHITE = { c: 0xeceae4, r: 0.45 }, GREY = { c: 0x8c9099, r: 0.6, m: 0.2 }, DARK = { c: 0x2a2d35, r: 0.6 }, ORANGE = { c: 0xe0561b, r: 0.5 }, GLASS = { c: 0x16202e, r: 0.12 }, GOLD = { c: 0xd9a03a, r: 0.35, m: 0.6 }, LIT = { c: 0xffcf8a, e: GLOW.sign }, SOLAR = { c: 0x1d3a72, r: 0.25, m: 0.2 };

// The rocket: a fat, friendly shape from an old comic, white with an orange nose and three fins
const rocket = () => { const H = 58, body = [[4.4, 6], [6.6, 14], [7.6, 24], [7.4, 34], [6, 44], [3.6, 52], [1.4, 57], [0.05, 59]]; return [S(curvy(body, 60, 48), { c: (x, y) => (y > 47 ? 0xe0561b : y > 27 && y < 29.4 ? 0xe0561b : y > 17 && y < 18 ? 0x2a2d35 : 0xeceae4), r: 0.4 }), S(rod(3.2, 4, 4.4, 28), DARK, 0, 4.4, 0), S(rod(0.24, 7, 0.1, 8), ORANGE, 0, H + 3, 0),
  ...range(3, (k) => put([S(new THREE.ExtrudeGeometry(new THREE.Shape([[5.2, 20], [10, 13], [12.6, 0], [10.4, 0], [8.4, 7], [5, 9]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 1.2, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2 }).translate(0, 0, -0.6), ORANGE)], 0, 0, 0, (k / 3) * TAU + 0.5)).flat(), ...range(2, (k) => [S(ring(1.9 - k * 0.3, 0.42, 28, 8), GREY, 0, 37 - k * 14, 7.4 - k * 0.1, -0.04), S(ball(1.7 - k * 0.3, 20, 12).scale(1, 1, 0.3), GLASS, 0, 37 - k * 14, 7.3 - k * 0.1)]).flat()]; };
const pad = () => [S(rod(21, 1.2, 20, 48), { c: 0x565a64, r: 0.8 }, 0, 0.4, 0), S(ring(17, 0.5, 60, 6), ORANGE, 0, 1, 0, HALF), S(rod(9, 0.3, 9, 36), DARK, 0, 1.1, 0), ...range(8, (k) => S(rbox(1.2, 0.4, 5, 0.1, 1), WHITE, Math.cos((k / 8) * TAU) * 13, 1.1, Math.sin((k / 8) * TAU) * 13, 0, -(k / 8) * TAU + HALF))];
const tower = () => { const out = []; for (let k = 0; k < 9; k++) { const y = k * 6; for (const [a, b] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) out.push(S(rbox(0.5, 6, 0.5, 0.05, 1), ORANGE, a, y + 3, b)); out.push(S(rbox(5.3, 0.4, 5.3, 0.05, 1), ORANGE, 0, y + 6, 0), S(rbox(0.3, 7.6, 0.3, 0.05, 1), ORANGE, 0, y + 3, 2.4, 0, 0, k % 2 ? 0.67 : -0.67), S(rbox(0.3, 7.6, 0.3, 0.05, 1), ORANGE, 2.4, y + 3, 0, k % 2 ? 0.67 : -0.67)); } out.push(S(rbox(9, 1, 2, 0.1, 1), GREY, 5, 40, 0), S(rbox(8, 1, 2, 0.1, 1), GREY, 4.6, 24, 0), S(ball(0.6, 10, 8), { c: 0xff3a1e, e: GLOW.lamp }, 0, 55.4, 0)); return out; };
const dome = (r, lit = true) => [S(new THREE.SphereGeometry(r, 36, 14, 0, TAU, 0, HALF), WHITE), S(rod(r * 1.05, 1.6, r * 1.02, 40), GREY, 0, 0.6, 0), ...range(5, (k) => S(ring(r * 1.005, 0.14, 30, 6, Math.PI), GREY, 0, 0, 0, 0, (k / 5) * Math.PI)), ...range(6, (k) => { const a = (k / 6) * TAU + 0.52; return S(ball(r * 0.15, 14, 10).scale(1, 1, 0.4), lit ? LIT : GLASS, Math.sin(a) * r * 0.93, r * 0.34, Math.cos(a) * r * 0.93, -0.35, a); }), S(rbox(r * 0.5, r * 0.5, r * 0.5, 0.4, 2), GREY, 0, r * 0.24, r * 0.98), S(rbox(r * 0.34, r * 0.38, 0.3, 0.1, 1), ORANGE, 0, r * 0.2, r * 1.24)];
const pipe = (P) => [S(tube(P, 1.6, 20, 14), WHITE), S(tube(P, 1.75, 6, 14), WHITE)];
const panel = () => [S(rod(0.35, 6, 0.35, 8), GREY, 0, 2.6, 0), S(rbox(11, 0.3, 6, 0.08, 1), SOLAR, 0, 6, 0, 0.75), ...range(5, (k) => S(rbox(0.16, 0.36, 6.05, 0.04, 1), WHITE, -5.5 + k * 2.75, 6, 0, 0.75)), S(rbox(11.2, 0.36, 0.2, 0.04, 1), WHITE, 0, 6, 0, 0.75)];
const lander = (Q) => { const R = Q.r; return [S(new THREE.CylinderGeometry(R * 0.62, R * 0.62, R * 0.5, 8), GOLD, 0, R * 0.72, 0), S(new THREE.CylinderGeometry(R * 0.4, R * 0.56, R * 0.56, 8), WHITE, 0, R * 1.22, 0), S(ball(R * 0.34, 18, 12), GREY, 0, R * 1.52, 0), S(rod(R * 0.2, R * 0.24, R * 0.32, 16), DARK, 0, R * 0.4, 0), S(rbox(R * 0.36, R * 0.42, 0.3, 0.1, 1), DARK, 0, R * 1.2, R * 0.5, -0.12), ...range(4, (k) => { const a = (k / 4) * TAU + 0.78, c = Math.cos(a), s = Math.sin(a); return [S(tube([[c * R * 0.5, R * 0.8, s * R * 0.5], [c * R * 0.76, R * 0.5, s * R * 0.76], [c * R * 0.9, 0.2, s * R * 0.9]], 0.28, 10, 8), GOLD), S(rod(1, 0.3, 0.8, 16), GOLD, c * R * 0.92, 0.15, s * R * 0.92)]; }).flat(), S(rod(0.1, R * 0.8, 0.1, 6), GREY, R * 0.24, R * 1.9, 0), S(ring(R * 0.2, 0.12, 16, 6), WHITE, R * 0.24, R * 2.3, 0, 0.8)]; };
const flag = () => [S(rod(0.12, 9, 0.12, 6), GREY, 0, 4, 0), S(rbox(5, 3, 0.12, 0.04, 1), ORANGE, 2.6, 7, 0), S(rod(0.9, 0.16, 0.9, 20), WHITE, 2.6, 7, 0.04, HALF)];

export const build = (ctx) => country(ctx, {
  look, crowd: 0, solids: { lander },
  road: { kerb: [0xe0561b, 0xeceae4], cap: 0xeceae4, wall: [0x6d727d, 0xd9d9d6], side: 0x9a9ea8, bar: 0x4b505c, line: 0xf0eee8, panels: { size: 9, c: [[0.034, 0.039, 0.05], [0.062, 0.069, 0.085]], line: [0.012, 0.013, 0.017] }, road: [[0.034, 0.039, 0.05], [0.062, 0.069, 0.085]], dust: [0.05, 0.05, 0.052] },
  nature: { woods: 0, under: 0, poles: false, flowers: false, grass: false, stones: [0x9a9a9e, 0x7c7c82, 0xb0b0b2, 0x68686f] },
  extra(stage) {
    const { T, group, height } = stage, out = [], at = (shapes, x, z, turn = 0, drop = 0.6, clear = 10) => { const m = stage.add(shapes); m.position.set(x, height(x, z) - drop, z); m.rotation.y = turn; out.push([x, z, clear]); return m; };
    const R = { x: 691, z: -98, size: 0.62 }; at(pad(), R.x, R.z, 0, 0.4, 16).scale.setScalar(R.size); at(tower(), R.x + 9.5, R.z - 3, 0.4, 0.4, 4).scale.setScalar(R.size); const ship = new THREE.Group(); ship.position.set(R.x, height(R.x, R.z) + 0.6, R.z); ship.scale.setScalar(R.size); group.add(ship); stage.add(rocket(), { parent: ship });
    at(dome(13), 506, 146, 0, 1, 18); at(dome(8, false), 482, 158, 0.4, 1, 12); at(dome(7), 530, 158, -0.3, 1, 11); at(panel(), 556, 154, 0.2, 0.5, 6); at(panel(), 572, 156, 0.2, 0.5, 6); at(flag(), 312, -70, 0.3, 0.4, 3);
    // On your last lap, as you come up to it, the rocket goes
    let go = 0, up = 0, v = 0; const y0 = ship.position.y, near = sampleOf(T, 1.7); stage.ticks.push((dt, { focus, fx, race }) => { const p = race.player, on = lastLap(race) && !race.over; if (!on && race.time < 1) { go = up = v = 0; ship.position.y = y0; ship.visible = true; } if (on && !go && p.i > near && p.i < T.n / 3) go = 1e-3; if (!go || !ship.visible) return;
      go += dt; if (go > 0.6) v += dt * (7 + up * 0.25); up += v * dt; ship.position.set(R.x + (go < 1.5 ? Math.sin(go * 60) * 0.12 : 0), y0 + up, R.z); if (up > 330) ship.visible = false;
      if (Math.hypot(focus.x - R.x, focus.z - R.z) < 240) for (let k = 0; k < 5; k++) { const a = Math.random() * TAU, q = Math.random(); fx.emit('flame', R.x + Math.cos(a) * 2.4 * q, y0 + up + 2, R.z + Math.sin(a) * 2.4 * q, Math.cos(a) * 3, -34, Math.sin(a) * 3, 2.4); if (up < 60) fx.emit('smoke', R.x + Math.cos(a) * 5, y0 + 1, R.z + Math.sin(a) * 5, Math.cos(a) * (20 + q * 16), 2, Math.sin(a) * (20 + q * 16), 1.6); } });
    void pipe; return out;
  },
});
