// Draws the sandpit: pale raked sand in a wooden frame, orange toy track, a sandcastle, and a spade that flicks you over your own road.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, lathe, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, slides } from '../stage-kit.js';
import { launcher, flap, stack } from '../launch.js';
import { easyParty, folk, bridge, evening, GOLD } from './warm-kit.js';

const eve = evening('vec3(1.05,1.02,.96)', 'vec3(1.14,.83,.58)'), ORANGE = { c: 0xf07a1c, r: 0.3 }, WHITE = { c: 0xf8f4ea, r: 0.4 }, AQUA = { c: 0x2fa8b8, r: 0.32 }, SAND = { c: 0xdcb478, r: 1, g: 'sugar' }, DAMP = { c: 0xc49a5e, r: 1, g: 'sugar' }, PINE = { c: 0xc8955a, r: 0.7, g: 'wood' }, YEL = { c: 0xffc62e, r: 0.35 }, INK = { c: 0x24262c, r: 0.5 }, LEAF = 0x5f9a3a;
export const look = {
  background: 0x86ac62, env: 0.45, sunDir: [0.42, 0.84, 0.32], hemi: [0xeef8ff, 0xd8b884, 0.95], sun: [0xfff2d4, 2.7], uniforms: eve.U, head: eve.head,
  // A cloud goes over now and then
  shade: `vec2 s = w.xz * .0016 + vec2(uTime * .006, uTime * .002); float cl = smoothstep(.52, .66, texture2D(uNoise, s).r); c *= mix(vec3(1.), vec3(.78,.83,.9), cl * .7); ${eve.shade}`,
};
const walls = wallsOf((L) => ({ straight: [[S(rbox(L - 0.06, 1.9, 0.8, 0.3, 3), ORANGE, 0, 0.95, 0), S(rbox(L - 0.06, 0.5, 1.5, 0.22, 2), ORANGE, 0, 1.75, 0), S(rbox(1, 1.5, 1.8, 0.3, 2), ORANGE, L / 2 - 0.6, 0.7, 0)]], bend: range(4, (k) => S(rbox(L / 4 - 0.06, 1.9, 1.6, 0.4, 3), k % 2 ? WHITE : ORANGE, (k - 1.5) * (L / 4), 0.95, 0)) }));

/* ---------- To knock over ---------- */
const turret = (r, h, L = SAND) => [S(lathe([[0, 0], [r, 0], [r * 0.84, h], [0, h]], 26), L, 0, 0, 0), ...range(5, (k) => S(rbox(r * 0.5, r * 0.36, r * 0.4, 0.08, 1), L, Math.cos((k / 5) * TAU) * r * 0.64, h + r * 0.12, Math.sin((k / 5) * TAU) * r * 0.64, 0, HALF - (k / 5) * TAU))];
const pennant = (h, c, x = 0, z = 0, y = 0) => [S(rod(0.09, h, 0.09, 7), WHITE, x, y + h / 2, z), S(slab([[0, 0], [1.5, 0.5], [0, 1]], 0.08, 0.02, 1), { c, r: 0.7 }, x, y + h - 1.1, z)];
const props = {
  pies: () => join(...turret(1.5, 1.7), ...pennant(1.9, 0xf07a1c, 0, 0, 1.7)),
  shells: () => join(...[[-0.8, 0.3, 0.2, 1], [0.85, -0.3, 1.8, 0.85], [0.1, 0.95, 3.6, 0.75]].flatMap(([x, z, a, s]) => put(range(6, (k) => S(ball(0.5, 9, 6).scale(0.46, 0.4, 1.9), { c: k % 2 ? 0xfff4e4 : 0xf6cdb4, r: 0.35 }, Math.sin((k - 2.5) * 0.32) * 0.9, 0.35, Math.cos((k - 2.5) * 0.32) * 0.7, 0, (k - 2.5) * 0.32)), x, 0, z, a, s * 1.25))),
  flags: () => join(...pennant(3.4, 0xf07a1c, -0.7, 0.2), ...pennant(2.8, 0x2fa8b8, 0.6, -0.4), ...pennant(2.4, 0xf8f4ea, 0.3, 0.8), S(ball(1.2, 14, 8).scale(1.2, 0.35, 1.1), DAMP, 0, 0.1, 0.1)),
}, breaks = { pies: [10, [0xdcb478, 0xc49a5e], [0.9, 0.8, 0.9]], shells: [9, [0xfff4e4, 0xf6cdb4], [0.9, 0.3, 0.9]], flags: [7, [0xf07a1c, 0x2fa8b8, 0xf8f4ea], [1.2, 0.1, 0.9]] };
const duckling = () => { const Y = { c: 0xffd84a, r: 0.9, g: 'fur' }; return join(S(ball(0.78, 16, 11).scale(0.95, 0.85, 1.2), Y, 0, 0.8, 0), S(ball(0.54, 16, 11), Y, 0, 1.6, 0.6), S(ball(0.26, 10, 7).scale(1, 0.45, 1.4), ORANGE, 0, 1.5, 1.2), S(ball(0.3, 9, 6).scale(0.8, 0.6, 1.2), Y, 0, 1.1, -0.95), ...[-1, 1].flatMap((s) => [S(ball(0.09, 7, 5), INK, s * 0.26, 1.74, 1.02), S(ball(0.4, 10, 7).scale(0.36, 0.7, 1.2), Y, s * 0.72, 0.9, -0.05), S(rbox(0.36, 0.1, 0.5, 0.05, 1), ORANGE, s * 0.3, 0.06, 0.2)])); };

/* ---------- In the sand ---------- */
const SOLIDS = { ball: (Q) => [S(ball(Q.r, 42, 28), { c: (x, y, z) => { const a = Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 6); return Math.abs(y) > Q.r * 0.93 || a % 2 ? 0xf8f4ea : 0x2fa8b8; }, r: 0.25 }, 0, Q.r, 0, 0.5, 0, 0.3)] };
const KINDS = {
  castle: (Q) => { const w = Q.w / 2 - 6, d = Q.d / 2 - 6; return [S(rbox(Q.w + 8, 1.8, Q.d + 8, 0.9, 3), DAMP, 0, 0.5, 0), S(rbox(Q.w - 10, 10, Q.d - 10, 0.8, 2), SAND, 0, 5, 0), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => put(turret(6, 15), a * w, 0, b * d)), ...put(turret(7, 20), 0, 0, 0), ...pennant(8, 0xf07a1c, 0, 0, 20).map((g) => g), ...range(6, (k) => S(rbox(2.6, 2, 2, 0.3, 1), SAND, (k - 2.5) * 4.4, 11, d + 0.8)), S(rbox(5, 6.4, 1, 0.5, 2), { c: 0x7a5a34, r: 0.9 }, 0, 3.4, Q.d / 2 - 4.8)]; },
  bucket: (Q) => [S(lathe([[0, 0], [11, 0], [Q.r - 1, 24], [Q.r, 24.6], [Q.r, 26.4], [Q.r - 1.6, 26.4], [11 * 0.86, 1.4], [0, 1.4]], 48), AQUA), S(rod(Q.r - 3, 3, Q.r - 4.4, 44), SAND, 0, 21, 0), S(ball(1, 26, 12).scale(Q.r - 4, 5, Q.r - 4), SAND, 0, 22, 0), S(tube(range(17, (k) => { const a = (k / 16) * Math.PI; return [Math.cos(a) * Q.r, 24 - Math.sin(a) * 3, Math.sin(a) * Q.r * 1.05]; }), 0.9, 40, 9), WHITE)],
  digger: (Q) => { const w = Q.w; return [...[-1, 1].flatMap((s) => [S(rbox(30, 8, 6.4, 3.8, 5), INK, -8, 4, s * 9), ...range(4, (k) => S(rod(2.4, 6.8, 2.4, 18).rotateX(HALF), ORANGE, -18 + k * 6.6, 4, s * 9))]), S(rbox(26, 6, 20, 1.6, 3), YEL, -8, 10.4, 0), S(rbox(13, 11, 14, 1.6, 3), YEL, -12, 18, 0), S(rbox(9, 6, 14.6, 0.8, 2), { c: 0x3a5a68, r: 0.1 }, -11, 19.4, 0), S(rbox(5, 5, 24, 1, 2), YEL, 3, 12, 0, 0, HALF), S(rbox(22, 3.4, 4, 1.2, 3), YEL, 11, 17, 0, 0, 0, 0.42), S(rbox(16, 3, 3.6, 1.1, 3), YEL, w * 0.42, 15.4, 0, 0, 0, -0.95), S(lathe([[0, 0], [4.4, 0], [5.4, 7], [4.8, 7], [3.8, 0.8], [0, 0.8]], 26), INK, w * 0.47, 3.4, 0, 0, 0, 0.3), S(rod(1, 7, 1, 12), INK, -19, 24, -5)]; },
  can: (Q) => [S(lathe([[0, 0], [Q.r - 3, 0], [Q.r - 2, 1.4], [Q.r - 2, 17], [Q.r - 4, 19], [0, 19]], 44), AQUA), S(tube([[Q.r - 4, 5, 0], [Q.r + 2, 10, 0], [Q.r + 8, 20, 0]], 2, 24, 12), AQUA), S(lathe([[0, 0], [4.4, 0], [2, 4], [0, 4]], 26).rotateX(Math.PI), WHITE, Q.r + 9.6, 23, 0, 0, 0, -0.7), S(tube([[-Q.r + 4, 17, 0], [-Q.r - 4, 20, 0], [-Q.r - 4, 8, 0], [-Q.r + 3, 5, 0]], 1.4, 30, 10), WHITE)],
  rake: (Q) => [S(rod(1.5, Q.d - 12, 1.5, 16).rotateX(HALF), PINE, 0, 1.8, 6), S(rbox(Q.w, 2, 3.4, 0.8, 2), ORANGE, 0, 1.8, -Q.d / 2 + 4), ...range(7, (k) => S(rbox(1.3, 1.6, 6, 0.5, 2), ORANGE, (k - 3) * 2.9, 1, -Q.d / 2 - 0.4))],
  moulds: () => [[-7, 2, 0xf07a1c], [6, -4, 0x2fa8b8], [3, 8, 0xffc62e]].flatMap(([x, z, c], k) => put([S(slab(range(k === 1 ? 24 : 10, (i, n = k === 1 ? 24 : 10) => { const a = (i / n) * TAU + HALF, q = k === 1 ? 5.4 : i % 2 ? 3 : 6.4; return [Math.cos(a) * q, Math.sin(a) * q]; }), 3.4, 0.7, 3).rotateX(-HALF), { c, r: 0.3 }, 0, 2, 0)], x, 0, z, k)),
};

export async function build(ctx) {
  const { T, map, uniforms } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 73, walls, road: { dark: [0.022, 0.03, 0.04], light: [0.05, 0.064, 0.08], stitch: [0.96, 0.92, 0.8], ribbon: [0.7, 0.24, 0.03] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);
  const [x0, z0, x1, z1] = map.ground[0].box, r = stage.r, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  // Raked in long waves, a little darker where it is damp
  stage.sheet([x0, z0, x1, z1], -0.42, `vec4 a = n(p * .006), b = n(p * .05), c = n(p * .9), e = n(p * 2.3); float wave = sin((p.y + sin(p.x * .02) * 14. + a.g * 5.) * .8); col = mix(vec3(.56,.415,.245), vec3(.67,.52,.32), a.r * .6 + b.g * .4) * (.93 + wave * .035 * show + (c.r - .5) * .12 * show + (e.g - .5) * .1 * show); rough = 1.; gH = wave * .16 * show + c.r * .2 * show;`, { env: 0.15 });
  stage.sheet([-620, -640, 600, 660], -7.4, `vec4 a = n(p * .008), b = n(p * .07), c = n(p * .5); col = mix(vec3(.12,.22,.05), vec3(.19,.31,.075), a.r) * (.8 + b.g * .22 + c.r * .2 * show); rough = .95; gH = c.r * .5 * show;`, { env: 0.2 });
  { // the wooden frame with a seat in each corner, and grass round it
    const plank = (lx, lz, x, z) => S(rbox(lx, 12, lz, 1.4, 3), PINE, x, -3.4, z); stage.add([plank(w + 24, 12, cx, z0 - 6), plank(w + 24, 12, cx, z1 + 6), plank(12, d, x0 - 6, cz), plank(12, d, x1 + 6, cz), ...[[x0, z0, 1, 1], [x1, z0, -1, 1], [x1, z1, -1, -1], [x0, z1, 1, -1]].map(([x, z, a, b]) => S(slab([[0, 0], [44 * a, 0], [0, -44 * b]], 2.4, 0.6, 2).rotateX(-HALF), PINE, x - a * 10, 3.6, z - b * 10))]);
    const tuft = join(...range(5, (k) => S(new THREE.ConeGeometry(0.16, 1, 4, 1), { c: 0xffffff }, Math.cos(k * 1.3) * 0.22, 0.2, Math.sin(k * 1.3) * 0.22, Math.sin(k * 1.3) * 0.35, 0, -Math.cos(k * 1.3) * 0.35))), out = []; for (let k = 0; k < (stage.touch ? 260 : 560); k++) { const side = k % 4, f = r(), o = 14 + r() * 46, x = side < 2 ? x0 + f * w : side === 2 ? x0 - o : x1 + o, z = side === 0 ? z0 - o : side === 1 ? z1 + o : z0 + f * d; out.push(...put(tuft.clone(), x, -7.4, z, r() * 6, 2 + r() * 2)); } const m = stage.add(out, { cast: false, mat: new THREE.MeshStandardMaterial({ color: LEAF, roughness: 1, envMapIntensity: 0.15 }) }); m.receiveShadow = true;
  }
  stage.litter([0xe6c48c, 0xcaa068, 0xf4e6cc], 260, [0.2, 0.6], { box: [x0, z0, x1, z1], y: -0.42, lift: 0.3 }); stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS); stage.motes(80);
  // Wet sand pressed in a bucket holds the high road up
  const pile = (from, to) => stack(stage, from, to, { high: 5.4, long: 15, wide: 27.6, slack: 1.6, ground: -0.4, looks: [SAND, DAMP], layer: (W, h, D, L) => [S(rbox(W, h - 0.05, D, 1, 3), L)] }); pile(10.95, 12); pile(12.98, 14);
  bridge(stage, T.branches[0], { c: 0xc8955a, mark: 0xa8743c, every: 12, r: 0.65, g: 'wood', leg: DAMP });
  bridge(stage, T.branches[1], { c: 0xe8cfa0, mark: 0xd0b07a, every: 900, r: 0.7, g: 'wood', leg: DAMP });

  /* ---------- The spade: its blade flicks up under you ---------- */
  launcher(stage, 12, flap(stage, { d: 22, turn: 0.5, y: 0.14, shapes: () => [S(rbox(18.6, 0.9, 15, 0.44, 3), ORANGE, 0, 0, 7.6), ...[-1, 1].map((s) => S(rbox(1, 1.4, 14, 0.45, 2), ORANGE, s * 8.8, 0.5, 7.4)), S(rod(1.1, 9, 1.1, 16).rotateX(HALF), WHITE, 0, 0.4, 18), S(rbox(6, 1.6, 1.8, 0.7, 2), ORANGE, 0, 0.4, 22.6), ...[-5, 0, 5].map((x) => S(rbox(0.8, 0.3, 11, 0.14, 1), WHITE, x, 0.5, 7))] }), (e, { sound, near, pan, burst, race, shake, mine }) => { burst('sand', { ...e, y: e.y + 1 }, 22, 11, 10); if (race) { sound.one('scoop', 0.9 * near, pan, 1); if (mine) shake(0.7); } });

  let t = 0; const claws = [];
  const machines = { crab: slides((H, st) => { const g = new THREE.Group(), C = { c: 0xe8502e, r: 0.35 }; st.add([S(ball(2, 24, 15).scale(1.2, 0.72, 1), C, 0, 1.5, 0), ...[-1, 1].flatMap((s) => [S(rod(0.14, 1.2, 0.14, 7), C, 1, 2.8, s * 0.6), S(ball(0.38, 10, 7), WHITE, 1, 3.4, s * 0.6), S(ball(0.2, 8, 6), INK, 1.28, 3.45, s * 0.6), ...[-0.9, 0, 0.9].map((x) => S(tube([[x, 1.4, s * 1.7], [x * 1.3, 1.7, s * 2.6], [x * 1.5, 0, s * 3.1]], 0.2, 9, 6), C))])], { parent: g }); for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(1.4, 1.8, s * 2); g.add(c); st.add([S(ball(0.9, 14, 9).scale(1.4, 0.8, 0.9), C, 1.2, 0.2, 0), S(slab([[0, -0.3], [1.5, -0.7], [1.2, 0], [1.5, 0.7], [0, 0.3]], 0.6, 0.15, 2).rotateX(HALF), C, 1.9, 0.3, 0)], { parent: c }); claws.push([c, s]); } return g; }) };
  return stage.scene({
    party, machines, models: { post: 0xc8955a, props, breaks, bits: {}, herds: { duckling: [duckling, 0.8] }, crowd: folk((y) => [[new THREE.SphereGeometry(0.56, 12, 6, 0, TAU, 0, HALF), 0, y + 0.08, 0], [rbox(0.8, 0.07, 0.7, 0.03, 1), 0, y + 0.12, 0.6]], { fat: 0.66 }), crowdColors: { body: [0xf07a1c, 0x2fa8b8, 0xf8f4ea, 0xffc62e], head: [0xe8b890, 0xc88e60, 0x8a5a38, 0xf0c8a4], dark: [0x1a2024], hat: [0x2fa8b8, 0xf07a1c, 0xf8f4ea] } },
    happen: (e) => eve.last(e), update(dt, { race }) { t += dt; eve.step(dt, race); for (const [c, s] of claws) c.rotation.y = s * (0.3 + 0.3 * Math.sin(t * 5)); },
  });
}
const partySpec = () => easyParty({ name: 'Sandpit', paint: ORANGE, trim: WHITE, wood: PINE, ink: '#d9561a', paper: '#f8f4ea', flag: ['#d9561a', '#f8f4ea'], topper: (h) => put(turret(1.5, 1.8, SAND), 0, h + 1, 0), cup: () => put(turret(2, 3.4, GOLD), 0, 3.4, 0) });
