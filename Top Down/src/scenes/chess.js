// Draws the chess board: cream and brown squares, one green felt road between the big pieces, dominoes along its edges and a clock to hop off.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, lathe, curvy, slab, tube, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, slides, poster, text, picture } from '../stage-kit.js';
import { launcher, flap, jumpAt } from '../launch.js';
import { easyParty, folk, bridge, evening, inGap, GOLD } from './warm-kit.js';

const eve = evening('vec3(1.04,1.,.94)', 'vec3(1.12,.86,.66)'), IVORY = { c: 0xf0e2c0, r: 0.28, g: 'polish' }, EBONY = { c: 0x4a2a18, r: 0.25, g: 'polish' }, GREEN = { c: 0x1f5a3c, r: 0.9 }, RED = { c: 0xc8342c, r: 0.35 }, INK = { c: 0x1c1a1e, r: 0.35 }, OAK = { c: 0x9a6636, r: 0.5, g: 'wood' };
export const look = {
  background: 0x6a4c34, env: 0.5, sunDir: [-0.5, 0.8, 0.26], hemi: [0xfff2dc, 0x8a6a4a, 0.85], sun: [0xffeacb, 2.6], uniforms: eve.U, head: eve.head,
  // Light from a sash window lying across the board
  shade: `vec2 s = w.xz - uSunDir.xz / uSunDir.y * w.y, q = vec2(s.x * .94 + s.y * .34, s.y * .94 - s.x * .34) / vec2(230., 300.) + vec2(.1, .3), f = abs(fract(q) - .5); float bar = smoothstep(.36, .42, f.x) + smoothstep(.4, .45, f.y) + smoothstep(.02, .012, f.x) * .6 + smoothstep(.014, .008, f.y) * .6; c *= mix(vec3(1.06,1.03,.96), vec3(.66,.66,.72), clamp(bar, 0., 1.) * .7); ${eve.shade}`,
};
const pip = (x, y, z) => S(rod(0.2, 0.1, 0.2, 10), { c: 0xf6f0e0, r: 0.4 }, x, y, z);
const walls = wallsOf((L) => ({ straight: [[S(rbox(L - 0.3, 1.9, 1.7, 0.3, 3), INK, 0, 0.95, 0), S(rbox(0.16, 0.14, 1.3, 0.04, 1), { c: 0xf6f0e0, r: 0.4 }, 0, 1.88, 0), ...[-1, 1].flatMap((s) => [[1, 0.42], [2.5, -0.42], [1.75, 0], [1, -0.42], [2.5, 0.42]].slice(0, s > 0 ? 5 : 3).map(([x, z]) => pip(s * x, 1.88, z)))]], bend: range(3, (k) => S(rod(1.02, L / 3 - 0.14, 1.02, 22).rotateZ(HALF), k % 2 ? RED : IVORY, (k - 1) * (L / 3), 0.98, 0)) }));

/* ---------- To knock over ---------- */
const draught = (c, x, y, z) => [S(rod(1.5, 0.7, 1.5, 28), { c, r: 0.35, g: 'polish' }, x, y, z), S(ring(1, 0.1, 26, 6).rotateX(HALF), { c, r: 0.3 }, x, y + 0.38, z)];
const props = {
  draughts: () => join(...range(4, (k) => draught(k % 2 ? 0xc8342c : 0xf0e2c0, Math.sin(k * 2) * 0.16, 0.4 + k * 0.72, Math.cos(k * 2) * 0.16)).flat()),
  dominoes: () => join(...range(3, (k) => put([S(rbox(1.7, 3.2, 0.7, 0.16, 2), INK, 0, 1.6, 0), S(rbox(1.3, 0.1, 0.1, 0.03, 1), IVORY, 0, 1.6, 0.36), ...[[-0.4, 2.6], [0.4, 2.1], [0, 0.8]].map(([x, y]) => S(rod(0.17, 0.08, 0.17, 10).rotateX(HALF), IVORY, x, y, 0.36))], (k - 1) * 0.2, 0, (k - 1) * 1.3, (k - 1) * 0.16))),
  dice: () => join(...[[-0.9, 0, 0.2], [1, 0.3, -0.4]].flatMap(([x, z, a]) => put([S(rbox(1.9, 1.9, 1.9, 0.34, 3), IVORY, 0, 0.95, 0), ...[[-0.45, -0.45], [0.45, 0.45], [0, 0], [-0.45, 0.45], [0.45, -0.45]].map(([u, v]) => S(rod(0.19, 0.06, 0.19, 12), RED, u, 1.92, v)), ...[-0.4, 0.4].map((u) => S(rod(0.19, 0.06, 0.19, 12).rotateX(HALF), RED, u, 0.95 + u, 0.96))], x, 0, z, a))),
}, breaks = { draughts: [7, [0xc8342c, 0xf0e2c0], [1.6, 0.5, 1.6]], dominoes: [6, [0x1c1a1e, 0x1c1a1e, 0xf0e2c0], [1.5, 2.6, 0.6]], dice: [6, [0xf0e2c0, 0xf0e2c0, 0xc8342c], [1, 1, 1]] };
const mouse = () => { const F = { c: 0xe6ded0, r: 1, g: 'fur' }, P = { c: 0xe89aa0, r: 0.7 }; return join(S(new THREE.SphereGeometry(1, 18, 12).scale(0.72, 0.68, 1.1), F, 0, 0.66, -0.15), S(ball(0.56, 16, 11), F, 0, 0.92, 0.86), S(ball(0.13, 8, 6), P, 0, 0.86, 1.42), ...[-1, 1].flatMap((s) => [S(rod(0.36, 0.1, 0.36, 14).rotateX(HALF - 0.3), P, s * 0.42, 1.42, 0.62), S(ball(0.09, 8, 6), INK, s * 0.23, 1.06, 1.34)]), S(tube([[0, 0.4, -1.1], [0.3, 0.2, -1.8], [-0.2, 0.25, -2.5], [0.2, 0.5, -3]], 0.08, 16, 5), P)); };

/* ---------- The pieces. Each stands on the same foot ---------- */
const foot = (r, h, C) => S(curvy([[0.1, 0], [r, 0], [r, 1.6], [r * 0.86, 2.6], [r * 0.9, 3.6], [r * 0.5, 6], [r * 0.36, h * 0.45], [r * 0.34, h * 0.62], [r * 0.6, h * 0.66], [r * 0.6, h * 0.69], [r * 0.36, h * 0.71]], 60, 44), C), felt = (r) => S(rod(r - 0.2, 0.3, r - 0.2, 40), GREEN, 0, 0.1, 0);
const pawn = (r, h, C) => [S(curvy([[0.1, 0], [r, 0], [r, h * 0.09], [r * 0.8, h * 0.15], [r * 0.44, h * 0.32], [r * 0.36, h * 0.56], [r * 0.62, h * 0.6], [r * 0.62, h * 0.64], [r * 0.3, h * 0.67]], 44, 34), C), S(ball(r * 0.56, 28, 18), C, 0, h * 0.82, 0)];
const horse = (r, h, C) => [S(curvy([[0.1, 0], [r, 0], [r, 1.6], [r * 0.86, 2.6], [r * 0.9, 3.6], [r * 0.62, 6], [r * 0.6, 7.4], [0.1, 7.6]], 40, 44), C), S(slab([[-5.4, 0], [5.6, 0], [4.6, 6], [3, 9.4], [5.6, 10.6], [9.4, 9.4], [10.6, 11.6], [8.4, 15.4], [4.6, 19], [2.6, 22.4], [1.2, 19.6], [-3, 17.6], [-6.4, 12], [-7, 5]].map(([x, y]) => [x * (r / 12), y * (h / 30)]), r * 0.56, 0.8, 4), C, 0, 7, 0), ...[-1, 1].map((s) => S(ball(0.7, 10, 7), GOLD, r * 0.42, 7 + (h / 30) * 15, s * r * 0.33)), ...range(5, (k) => S(rbox(2.2, 2.6, r * 0.3, 0.6, 2), C, -r * (0.18 + k * 0.1) + 1.6, 7 + (h / 30) * (19.4 - k * 3.4), 0, 0, 0, 0.5))];
const KINDS = {
  king: (Q) => [felt(Q.r), foot(Q.r, Q.h, IVORY), S(lathe([[0, 0], [4, 0], [6, 8], [5.4, 9], [0, 10.4]], 40), IVORY, 0, Q.h * 0.7, 0), S(rbox(1.6, 5.6, 1.6, 0.4, 2), GOLD, 0, Q.h * 0.7 + 12.6, 0), S(rbox(4.6, 1.6, 1.6, 0.4, 2), GOLD, 0, Q.h * 0.7 + 13, 0)],
  queen: (Q) => [felt(Q.r), foot(Q.r, Q.h, EBONY), S(lathe([[0, 0], [3.6, 0], [6.2, 8], [4.6, 8.6], [0, 7]], 40), EBONY, 0, Q.h * 0.7, 0), ...range(9, (k) => S(ball(1, 12, 8), GOLD, Math.cos((k / 9) * TAU) * 5.6, Q.h * 0.7 + 8.8, Math.sin((k / 9) * TAU) * 5.6)), S(ball(1.7, 18, 12), EBONY, 0, Q.h * 0.7 + 9, 0)],
  bishop: (Q) => [felt(Q.r), foot(Q.r, Q.h, IVORY), S(curvy([[2.4, 0], [4.4, 3], [3.8, 7], [0.9, 10], [0.1, 10.2]], 24, 34), { c: (x, y, z) => (Math.abs(y - 5.4 - x * 0.9) < 0.5 && z > 0 ? 0x8a6a40 : 0xf0e2c0), r: 0.28 }, 0, Q.h * 0.69, 0), S(ball(1, 14, 10), GOLD, 0, Q.h * 0.69 + 10.6, 0)],
  knight: (Q) => [felt(Q.r), ...horse(Q.r, Q.h, Q.x > 0 ? IVORY : EBONY)],
  castle: (Q) => [felt(Q.r), S(curvy([[0.1, 0], [Q.r, 0], [Q.r, 1.8], [Q.r * 0.84, 3], [Q.r * 0.66, 6], [Q.r * 0.6, 13], [Q.r * 0.84, 15], [Q.r * 0.84, 17.6], [Q.r * 0.6, 17.6], [Q.r * 0.6, 16.4], [0.1, 16.4]], 60, 44), EBONY), ...range(6, (k) => S(rbox(4, 3.4, 2.4, 0.4, 2), EBONY, Math.cos((k / 6) * TAU) * Q.r * 0.72, 18.6, Math.sin((k / 6) * TAU) * Q.r * 0.72, 0, HALF - (k / 6) * TAU))],
  // The box the pieces came in, lid half open
  box: (Q) => [S(rbox(Q.w, 12, Q.d, 1.4, 3), OAK, 0, 6, 0), S(rbox(Q.w - 6, 0.6, Q.d - 6, 0.2, 1), GREEN, 0, 12.1, 0), ...[-34, -4, 28].flatMap((x, k) => put(pawn(5, 15, k % 2 ? EBONY : IVORY).map((g) => g.rotateZ(HALF)), x + 7, 15.4, (k - 1) * 7, k * 0.8)), ...[-1, 1].map((s) => S(rbox(6, 3, 1, 0.4, 2), GOLD, s * Q.w * 0.3, 9, Q.d / 2 + 0.4))],
}, SOLIDS = { pawn: (Q) => pawn(Q.r, Q.h, Q.x > 150 ? IVORY : EBONY) };

export async function build(ctx) {
  const { T, map, uniforms } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 67, env: 0.5, walls, road: { dark: [0.008, 0.045, 0.028], light: [0.02, 0.095, 0.058], stitch: [0.92, 0.86, 0.7], ribbon: [0.4, 0.05, 0.04] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);
  const [x0, z0, x1, z1] = map.ground[0].box, SQ = 60, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, B = [cx - SQ * 4, cz - SQ * 4, cx + SQ * 4, cz + SQ * 4];
  stage.sheet([x0 - 26, z0 - 16, x1 + 26, z1 + 16], -0.42, `vec4 a = n(vec2(p.x * .006, p.y * .06)), b = n(vec2(p.x * .03, p.y * .4)); col = mix(vec3(.17,.085,.04), vec3(.26,.14,.07), a.r * .7 + b.g * .3); rough = .4 + b.b * .15; vec2 e = min(p - vec2(${B[0]}., ${B[1]}.), vec2(${B[2]}., ${B[3]}.) - p); float rim = min(e.x, e.y); col = mix(col, vec3(.6,.42,.14), line(rim + 4., .7)); gH = b.g * .05 * show;`, { body: { c: 0x6a3c1e, r: 0.45, g: 'wood' }, thick: 11, edge: 3, env: 0.45 });
  stage.sheet(B, -0.4, `vec2 q = (p - vec2(${B[0]}., ${B[1]}.)) / ${SQ}., id = floor(q), f = abs(fract(q) - .5); float dk = mod(id.x + id.y, 2.); vec4 a = n((dk > .5 ? p.yx : p) * vec2(.05, .006) + id * .37), b = n((dk > .5 ? p.yx : p) * vec2(.4, .03)); col = dk > .5 ? mix(vec3(.24,.135,.075), vec3(.33,.2,.115), a.r * .6 + b.g * .4) : mix(vec3(.54,.44,.3), vec3(.64,.54,.38), a.r * .6 + b.g * .4); col *= .94 + .1 * h(id); col *= 1. - .3 * smoothstep(.493, .5, max(f.x, f.y)); rough = .3 + b.b * .14; gH = b.g * .04 * show;`, { env: 0.5, clear: 0.35 });
  { // the letters and numbers down the sides
    const mark = (t) => picture(128, 128, (g, w, h) => { g.fillStyle = '#d8b46a'; text(g, 104, '700'); g.fillText(t, w / 2, h / 2 + 6); }), add = (t, x, z) => stage.group.add(poster(mark(t), 9, 9, x, -0.2, z, -HALF, 0, 0, { transparent: true, roughness: 0.5 })); for (let k = 0; k < 8; k++) { add('ABCDEFGH'[k], B[0] + SQ * (k + 0.5), B[3] + 13); add(String(8 - k), B[0] - 13, B[1] + SQ * (k + 0.5)); add(String(8 - k), B[2] + 13, B[1] + SQ * (k + 0.5)); }
  }
  stage.floor(`float a = n(vP * vec2(.004, .02)).r, g = n(vP * vec2(.01, .12)).g; c = mix(vec3(.12,.07,.045), vec3(.2,.12,.075), a * .7 + g * .3); vec2 s = vP / vec2(1., 46.); c *= 1. - .5 * smoothstep(.47, .5, abs(fract(s.y) - .5));`, { y: -90 });
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS); stage.motes(110);
  for (const k of [0, 1]) bridge(stage, T.branches[k], { c: 0x26242a, mark: 0xf0e2c0, every: 16, r: 0.35, g: 'polish', leg: k ? RED : IVORY });

  /* ---------- The chess clock: its lever flicks you over the pieces already taken ---------- */
  launcher(stage, 10, flap(stage, { d: 16, turn: 0.55, shapes: () => [S(rbox(18.6, 0.8, 16, 0.4, 3), RED, 0, 0.1, 8), S(rbox(16, 0.3, 12, 0.14, 2), IVORY, 0, 0.55, 8), S(slab([[-4, -3], [4, -3], [0, 4]], 0.3, 0.08, 1).rotateX(-HALF), RED, 0, 0.6, 8)], base: () => [-1, 1].map((s) => S(rod(1.4, 3.4, 1.4, 20).rotateZ(HALF), GOLD, s * 10.6, 0.3, 0.6)) }), (e, { sound, near, pan, burst, race, shake, mine }) => { burst('star1', { ...e, y: e.y + 1 }, 6, 8, 8); if (race) { sound.one('plunger', 0.85 * near, pan, 1); if (mine) shake(0.6); } });
  const at = inGap(T, jumpAt(T, 10)), hands = []; stage.add([[0.28, -7, 0.5, 0], [0.34, 5, 2.2, 1], [0.72, -4, 1.2, 1], [0.7, 8, 2.9, 0]].flatMap(([f, lat, a, k]) => { const [x, z] = at(f, lat); return put(pawn(3, 9, k ? EBONY : IVORY).map((g) => g.rotateZ(HALF)), x, 2.4, z, a); }));
  { // the clock itself, beside the road
    const [x, z, a] = at(0.5, 24), g = new THREE.Group(); g.position.set(x, -0.4, z); g.rotation.y = a + Math.PI; stage.group.add(g);
    stage.add([S(rbox(30, 14, 9, 2, 4), OAK, 0, 7, 0), ...[-1, 1].flatMap((s) => [S(rod(5.4, 0.8, 5.4, 40).rotateX(HALF), IVORY, s * 7.4, 7.4, 4.5), S(ring(5.4, 0.5, 40, 8), GOLD, s * 7.4, 7.4, 4.9), ...range(12, (k) => S(rbox(0.4, 1.1, 0.2, 0.08, 1), INK, s * 7.4 + Math.sin((k / 12) * TAU) * 4.3, 7.4 + Math.cos((k / 12) * TAU) * 4.3, 5, 0, 0, -(k / 12) * TAU)), S(rod(1.7, 3, 1.7, 20), s > 0 ? RED : GOLD, s * 9, s > 0 ? 14.6 : 15.6, 0)])], { parent: g });
    for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 7.4, 7.4, 5.2); g.add(h); stage.add([S(rbox(0.5, 4, 0.2, 0.1, 1), RED, 0, 1.7, 0)], { parent: h }); hands.push(h); }
  }
  let t = 0;
  const machines = { rook: slides((H) => { const C = H.i < T.n / 2 ? EBONY : IVORY; return [S(curvy([[0.1, 0], [2.7, 0], [2.7, 0.7], [2, 1.4], [1.7, 4.6], [2.3, 5.4], [2.3, 6.4], [1.7, 6.4], [1.7, 6], [0.1, 6]], 40, 32), C), ...range(5, (k) => S(rbox(1.3, 1.1, 0.8, 0.14, 1), C, Math.cos((k / 5) * TAU) * 1.95, 6.8, Math.sin((k / 5) * TAU) * 1.95, 0, HALF - (k / 5) * TAU)), S(rod(2.5, 0.2, 2.5, 30), GREEN, 0, 0, 0)]; }) };
  return stage.scene({
    party, machines, models: { post: 0x9a6636, props, breaks, bits: {}, herds: { mouse: [mouse, 0.85] }, crowd: folk((y) => [[ring(0.42, 0.13, 16, 6).rotateX(HALF), 0, y - 0.46, 0]], { fat: 0.8, tall: 1.5 }), crowdColors: { body: [0xf0e2c0, 0x5a3420], head: [0xf6ead0, 0xf0e2c0], dark: [0x1a1410], hat: [0xc8342c, 0x1f5a3c] } },
    happen: (e) => eve.last(e), update(dt, { race }) { t += dt; eve.step(dt, race); hands[0].rotation.z = -Math.floor(t) * (TAU / 60); hands[1].rotation.z = -Math.floor(t / 60) * (TAU / 60) - 1.2; },
  });
}
const partySpec = () => easyParty({ name: 'Chess board', paint: GREEN, trim: IVORY, wood: OAK, ink: '#f0e2c0', paper: '#1f5a3c', flag: ['#1c1a1e', '#f0e2c0'], topper: (h) => put(pawn(1.8, 5.4, IVORY), 0, h + 1, 0), cup: () => put(horse(2.4, 6, GOLD).slice(1, 2).map((g) => g.translate(0, -7, 0)), 0, 3.4, 0) });
