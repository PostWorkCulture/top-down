// What the four warm-up tracks share when they are drawn: start lights in two colours, small round people, a bridge for the
// side roads, and an evening light for the last lap. Each scene brings its own colours and shapes.
import * as THREE from 'three';
import { shape as S, range, rbox, ball, rod, ring, lathe, HALF } from '../shapes.js';
import { people, face, arms, plank, under } from '../stage-kit.js';

export const GOLD = { c: 0xf0bc48, m: 0.95, r: 0.16 };
// paint: the main colour, trim: the one that goes with it, wood: posts and frame, ink: letters
export const easyParty = ({ name, paint, trim, wood, ink, paper, flag, topper, cup, idle = [0.95, 0.6, 0.12] }) => ({
  tall: 13.8, idle, dark: [0.1, 0.08, 0.05], lamp: { r: 2, gap: 7.8, y: 0.9, z: 1.2, flat: 0.6 }, stick: wood,
  board: () => [S(rbox(28, 8.8, 1.3, 0.6, 4), wood, 0, 0, -0.2), S(rbox(26.2, 7, 1.4, 0.6, 3), paint, 0, 0, 0), ...[-1, 0, 1].map((k) => S(ring(2.3, 0.36, 30, 8), trim, k * 7.8, 0.9, 0.8))],
  sign: { text: name, w: 24, h: 2.3, y: -2.35, z: 0.78, bg: paper, ink, size: 0.94 },
  legs: (h) => [S(rod(0.95, h + 1, 0.95, 18), wood, 0, h / 2 + 0.6, 0), ...range(4, (k) => S(ring(1.02, 0.2, 20, 7).rotateX(HALF), trim, 0, 2.4 + k * (h / 4.4), 0)), S(rbox(4.4, 1.4, 4.4, 0.6, 3), paint, 0, 0.7, 0), ...topper(h)],
  foot: () => [S(rod(1.7, 1.3, 1.3, 22), paint, 0, 0.65, 0)], flag,
  popper: () => [S(lathe([[0, 0], [2, 0], [2.7, 6], [2.4, 6], [1.8, 0.6], [0, 0.6]], 34), paint), S(ring(2.6, 0.24, 34, 6).rotateX(HALF), trim, 0, 5.9, 0)],
  bottle: () => [S(lathe([[0, 0], [2.4, 0], [2.6, 0.5], [2.6, 2.5], [2.6, 2.6], [2.6, 6.4], [2.6, 6.5], [2.5, 7.8], [1.2, 9.8], [0.9, 10.2], [0, 10.2]], 34), { c: (x, y) => (y > 2.55 && y < 6.45 ? trim.c : paint.c), r: 0.22 }), S(rod(1, 2, 0.9, 18), GOLD, 0, 11, 0)],
  cup: () => [S(rbox(7, 2, 5.4, 0.6, 3), paint, 0, 1, 0), S(rbox(5.4, 1.4, 4.2, 0.5, 3), trim, 0, 2.7, 0), ...cup()], up: [6.2, 12.4, 12],
});
// Round people with something on their heads: hat(y) is a list of [shape, x, y, z], y is the middle of the head
export const folk = (hat, { fat = 0.72, tall = 1.45 } = {}) => () => people({
  body: [[lathe([[0, 0], [fat, 0], [fat * 0.97, 0.2], [fat * 0.74, tall * 0.7], [0.3, tall * 0.97], [0, tall]], 12), 0, 0, 0], ...arms(1.05, 0.66)],
  head: [[ball(0.5, 12, 9), 0, tall + 0.36, 0]],
  dark: face(tall + 0.38, 0.45, 1.05),
  hat: hat(tall + 0.36),
});
// A side road like a board on blocks. mark: the colour of its edges and of the lines across it
export const bridge = (stage, B, { c, mark, every = 8, r = 0.5, g = 'wood', leg, tall = 2.2 }) => {
  const OUT = [[-4.95, -0.9], [-4.95, 0], [-4.2, 0], [4.2, 0], [4.95, 0], [4.95, -0.9], [-4.95, -0.9]], { T } = stage;
  stage.add([...plank(T, B, OUT, { c: (k, s) => (s === 1 || s === 3 || k % every < 0.6 ? mark : c), r, g }), ...under(T, B, 26, 40).filter((q) => q.y > tall).map((q) => S(rbox(8.6, q.y + 0.2, 5, 0.6, 3), leg, q.x, (q.y - 1.4) / 2 - 0.2, q.z, 0, q.turn))]);
};
// The last lap: the light turns to evening. Give shade to look.shade and U to look.uniforms, and call step every frame
export const evening = (from = 'vec3(1.05,1.02,.96)', to = 'vec3(1.12,.86,.62)') => {
  const U = { uEve: { value: 0 } }; let on = false;
  return { U, head: 'uniform float uEve;', shade: `c *= mix(${from}, ${to}, uEve);`, last: (e) => { if (e.type === 'lastlap') on = true; }, step: (dt, race) => { if (race.time < 1) on = false; U.uEve.value += ((on ? 1 : 0) - U.uEve.value) * Math.min(1, dt * 0.6); return U.uEve.value; } };
};
// A place in the gap of a jump: f from 0 at the lip to 1 at the landing. Gives x, z and the turn of the road there
export const inGap = (T, J) => (f, lat = 0) => { const i = T.next(J.lip, Math.round(J.len * f)); return [T.x[i] + T.nx[i] * lat, T.z[i] + T.nz[i] * lat, -Math.atan2(T.tz[i], T.tx[i])]; };
