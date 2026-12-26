// Draws the jungle: an orange earth road with pale stone edges, dark green trees with palms among them, an old stepped temple at the top and
// a waterfall beside the big leap. The land itself comes from country.js.
import { country } from './country.js';
import { shape as S, ball, rbox, range } from '../shapes.js';
import { palms } from '../plants.js';
import { sampleOf } from '../track.js';

export const look = { room: 'sky', background: 0x2c5a49, exposure: 1.3, env: 0.22, sunDir: [-0.55, 1, -0.4], hemi: [0xcfe6ff, 0x5d6b38, 0.8], sun: [0xffe3b4, 3] };
const STONE = { c: 0xa9a188, r: 0.95, g: 'crumb' }, OLD = { c: 0x8b866f, r: 0.95, g: 'crumb' }, MOSS = { c: 0x5f7a3a, r: 1, g: 'crumb' }, DARK = { c: 0x3a382f, r: 1 };

const stone = (Q) => [S(ball(Q.r * 1.12, 18, 12).scale(1, (Q.h / Q.r) * 0.62, 0.94), OLD, 0, Q.h * 0.22, 0), S(ball(Q.r * 0.86, 14, 10).scale(1, 0.32, 0.9), MOSS, 0, Q.h * 0.78, 0)];
// A great stone head, fallen on its back long ago and half sunk in the gravel, looking up at whoever goes by
const head = (Q) => { const R = Q.r, f = (g, L, x, y, z, rx = 0, ry = 0, rz = 0) => S(g, L, x * R, y * R, z * R, rx, ry, rz), dark = { c: 0x5d594a, r: 1, g: 'crumb' };
  return [f(ball(R, 32, 22).scale(1, 1.12, 0.92), STONE, 0, 0, 0), f(ball(R * 1.05, 32, 14).scale(1, 0.62, 0.95), OLD, 0, 0.62, -0.04), f(rbox(R * 1.9, R * 0.2, R * 0.5, R * 0.09, 2), OLD, 0, 0.5, 0.72), f(rbox(R * 0.46, R * 0.44, R * 0.24, R * 0.1, 2), OLD, 0, 0.78, 0.78, -0.35), // the helmet and its band
    ...[-1, 1].flatMap((s) => [f(ball(R * 0.17, 16, 10).scale(1.35, 0.72, 0.5), dark, s * 0.36, 0.22, 0.83), f(ball(R * 0.13, 14, 10).scale(1.4, 0.55, 0.6), STONE, s * 0.36, 0.2, 0.87), f(rbox(R * 0.5, R * 0.1, R * 0.16, R * 0.04, 2), STONE, s * 0.36, 0.36, 0.86, 0, 0, -s * 0.12), f(rbox(R * 0.2, R * 0.7, R * 0.5, R * 0.08, 2), OLD, s * 0.99, 0.1, 0.1)]), // eyes, brows and ears
    f(rbox(R * 0.3, R * 0.46, R * 0.3, R * 0.1, 3), STONE, 0, 0.08, 0.93, 0.12), f(ball(R * 0.2, 16, 10).scale(1.3, 0.55, 0.7), STONE, 0, -0.12, 0.95), f(rbox(R * 0.78, R * 0.14, R * 0.24, R * 0.06, 3), STONE, 0, -0.36, 0.84), f(rbox(R * 0.72, R * 0.04, R * 0.24, R * 0.015, 1), dark, 0, -0.45, 0.83), f(rbox(R * 0.7, R * 0.14, R * 0.24, R * 0.06, 3), STONE, 0, -0.54, 0.79), // nose and lips
    f(ball(R * 0.3, 12, 8).scale(1.3, 0.22, 1), MOSS, -0.45, 0.98, 0.42), f(ball(R * 0.24, 12, 8).scale(1.2, 0.3, 1), MOSS, 0.72, 0.6, 0.55)].map((g) => g.rotateX(-0.92).rotateY(0.22).translate(0, R * 0.36, 0)); };
// Five wide steps, a stair up the front, and a small room on top with a dark doorway
const temple = () => [
  ...range(5, (k) => S(rbox(50 - k * 8.6, 4.6, 40 - k * 7, 0.5, 2), k % 2 ? OLD : STONE, 0, 2.2 + k * 4.5, -k * 0.6)), ...range(4, (k) => S(rbox(50 - k * 8.6 + 0.7, 0.5, 40 - k * 7 + 0.7, 0.25, 1), MOSS, 0, 4.5 + k * 4.5, -k * 0.6)),
  ...range(17, (k) => S(rbox(8, 1.4, 1.5, 0.15, 1), STONE, 0, 0.6 + k * 1.3, 21.4 - k * 0.98)), ...[-1, 1].map((s) => S(rbox(1.6, 1.8, 24, 0.3, 1), OLD, s * 5, 11.2, 13, 0.92)),
  S(rbox(12, 7.4, 8.6, 0.5, 2), STONE, 0, 26, -2.6), S(rbox(14, 1.7, 10.4, 0.4, 2), OLD, 0, 30.2, -2.6), S(rbox(9, 1.6, 6.6, 0.4, 2), MOSS, 0, 31.6, -2.6), S(rbox(4, 5, 0.6, 0.1, 1), DARK, 0, 25, 1.8),
];
const pillar = (h) => [S(rbox(4.6, 1.5, 4.6, 0.3, 1), OLD, 0, 0.7, 0), ...range(Math.round(h / 2.4), (k) => S(rbox(3.1, 2.3, 3.1, 0.4, 2), k % 2 ? OLD : STONE, 0, 2.6 + k * 2.4, 0, 0, k * 0.05)), S(rbox(4.2, 0.9, 4.2, 0.3, 1), MOSS, 0, 2 + Math.round(h / 2.4) * 2.4, 0)];

// The gateway you race through on the way up to the temple: two stepped towers that stand on the rock far below, and one long stone across the top
const gate = () => [-1, 1].flatMap((s) => [S(rbox(13, 40, 13, 0.6, 2), OLD, s * 18.6, -16, 0), S(rbox(10.6, 6, 10.6, 0.5, 2), STONE, s * 18.6, 6, 0), S(rbox(8.4, 5.4, 8.4, 0.5, 2), OLD, s * 18.6, 11, 0), S(rbox(13.6, 0.7, 13.6, 0.3, 1), MOSS, s * 18.6, 4.1, 0), S(rbox(11, 0.6, 11, 0.3, 1), MOSS, s * 18.6, 9, 0)])
  .concat([S(rbox(48, 3.4, 5.6, 0.5, 2), STONE, 0, 15.2, 0), S(rbox(50, 1.1, 7, 0.4, 2), OLD, 0, 17.3, 0), S(rbox(9, 3.6, 5.2, 0.5, 2), OLD, 0, 19.4, 0), S(rbox(6.4, 0.8, 5.6, 0.3, 1), MOSS, 0, 21.4, 0), S(rbox(3.6, 1.7, 0.5, 0.1, 1), DARK, 0, 19.3, 2.6)]);

export const build = (ctx) => country(ctx, {
  look, solids: { stone, head },
  road: { kerb: [0xb7ae95, 0xa39a80], solid: true, cap: 0xbdb59d, wall: [0x5b5645, 0x9c957d], side: 0x8f8871, bar: 0xd29a68, line: 0xc9a071, road: [[0.2, 0.082, 0.028], [0.33, 0.145, 0.052]], dust: [0.03, 0.016, 0.008] },
  nature: {
    kinds: palms, woods: 1.2, under: 1.2, view: 1.05, poles: false, flowers: false, stones: [0x8f8c7a, 0x77776a, 0xa39d86, 0x6a6c60],
    grass: [[0.012, 0.036, 0.006], [0.045, 0.13, 0.014], [0.07, 0.155, 0.018], [0.13, 0.27, 0.04], [0.2, 0.32, 0.05], [0.09, 0.22, 0.045]],
    pick: (r, snowy, warm) => { const p = r(); return p < 0.24 ? [r() < 0.5 ? 'palmA' : 'palmB', 1 + r() * 0.5, 8] : p < 0.36 ? ['fern', 0.9 + r() * 0.7, 2.4] : [(warm > 0.42 ? ['greenA', 'greenB'] : ['tealA', 'tealB'])[r() < 0.5 ? 0 : 1], 1.05 + r() * 0.65, 9]; },
  },
  extra(stage) {
    const { T, height } = stage, at = (shapes, x, z, turn = 0, drop = 1.5) => { const m = stage.add(shapes); m.position.set(x, height(x, z) - drop, z); m.rotation.y = turn; }; at(temple().map((q) => q.scale(0.76, 0.76, 0.76)), 262, -349, 0, 2.5);
    const g = sampleOf(T, 13.95), G = stage.add(gate()); G.position.set(T.x[g], T.y[g], T.z[g]); G.rotation.y = -Math.atan2(T.nz[g], T.nx[g]);
    const J = T.jumps.find((q) => Math.abs(T.u[q.lip] - 16.1) < 0.6), i = T.next(J.lip, -9), out = [[262, -349, 27], [262, -334, 16], ...[-1, 1].map((s) => [T.x[g] + T.nx[g] * 18.6 * s, T.z[g] + T.nz[g] * 18.6 * s, 11])]; for (const s of [-1, 1]) { const x = T.x[i] + T.nx[i] * 15 * s, z = T.z[i] + T.nz[i] * 15 * s; at(pillar(s < 0 ? 11 : 8), x, z, 0.2 * s, 2); out.push([x, z, 4]); } // two old pillars mark the edge
    return out;
  },
});
