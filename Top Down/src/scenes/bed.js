// Draws bedtime: a pale blue duvet with soft hills in it, white pillows, one navy road, and a mattress that sinks to one side.
import * as THREE from 'three';
import { shape as S, join, put, picture, range, rbox, ball, rod, ring, lathe, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, slides, surface, poster, text } from '../stage-kit.js';
import { launcher, stack } from '../launch.js';
import { easyParty, folk, bridge, evening, GOLD } from './warm-kit.js';
import { GLOW } from '../light.js';

const eve = evening('vec3(1.02,1.01,1.)', 'vec3(.74,.78,1.02)'), WHITE = { c: 0xd9dde4, r: 0.95, g: 'fur' }, NAVY = { c: 0x27407e, r: 0.8 }, CORAL = { c: 0xf07a68, r: 0.8 }, SKY = { c: 0x9cc0f0, r: 0.9 }, BROWN = { c: 0xb07a48, r: 1, g: 'fur' }, INK = { c: 0x1c1a24, r: 0.4 }, PINE = { c: 0xd8b07a, r: 0.6, g: 'wood' };
export const look = {
  background: 0x8fa6c8, exposure: 0.8, env: 0.42, sunDir: [-0.4, 0.84, 0.36], hemi: [0xf4f8ff, 0xa8b4d0, 0.95], sun: [0xfff2de, 2.3], uniforms: eve.U, head: eve.head,
  // Morning light, warm from the lamp in the corner. On the last lap it is nearly night, and stars go round the room
  shade: `float d = length(w.xz - vec2(176., -214.)); c *= mix(vec3(.94,.97,1.05), vec3(1.08,1.01,.88), exp(-d * d / 26000.)); ${eve.shade} c += c * vec3(.9,.7,.35) * uEve * exp(-d * d / 26000.) * 1.2; vec2 q = (w.xz + vec2(uTime * 3., uTime * 1.2)) / 34., id = floor(q), f = fract(q) - .5; float a = atan(f.y, f.x), r = length(f), k = fract(sin(dot(id, vec2(91.7, 37.3))) * 4375.5); c += c * vec3(1.1,1.05,.6) * uEve * step(.6, k) * smoothstep(.02, 0., r - .13 - .05 * cos(a * 5.));`,
};
const walls = wallsOf((L) => ({ straight: [[S(rod(0.98, L * 0.99, 0.98, 14).rotateZ(HALF), WHITE, 0, 0.95, 0), S(ring(1, 0.12, 18, 5).rotateY(HALF), SKY, 0, 0.95, 0)]], bend: range(4, (k) => S(rbox(L / 4 - 0.04, 1.95, 1.9, 0.6, 3), k % 2 ? WHITE : CORAL, (k - 1.5) * (L / 4), 0.95, 0)), air: [S(rod(0.98, L * 0.99, 0.98, 14).rotateZ(HALF), WHITE, 0, 0.95, 0)] }));

/* ---------- To knock over ---------- */
const slipper = (x, z, a) => put([S(rbox(1.5, 0.5, 3.6, 0.24, 3), WHITE, 0, 0.3, 0), S(ball(0.9, 16, 10).scale(0.9, 0.8, 1.4), CORAL, 0, 0.7, 0.8), S(ball(0.46, 12, 8), WHITE, 0, 1.4, 1)], x, 0, z, a), roll = (c, x, y, z, a) => put([S(ball(0.85, 16, 10).scale(1.2, 0.95, 0.95), { c, r: 1, g: 'fur' }, 0, y, 0), S(ring(0.62, 0.16, 16, 6).rotateY(HALF), WHITE, 0.72, y, 0)], x, 0, z, a);
const props = {
  slippers: () => join(...slipper(-0.9, 0, 0.12), ...slipper(1, 0.3, -0.2)),
  socks: () => join(...roll(0xf07a68, -0.8, 0.8, 0.3, 0.3), ...roll(0x27407e, 0.9, 0.8, 0.2, 1.8), ...roll(0x9cc0f0, 0, 0.8, -1, 2.6), ...roll(0xf07a68, 0, 2, -0.1, 1)),
  blocks: () => join(...[[-0.9, 0.9, 0.2, 0.2, 0x27407e], [0.95, 0.9, -0.1, -0.15, 0xf07a68], [0, 2.7, 0, 0.5, 0xf4e6c0]].flatMap(([x, y, z, a, c]) => put([S(rbox(1.75, 1.75, 1.75, 0.2, 2), { c, r: 0.6, g: 'wood' }, 0, 0, 0), S(rbox(1.1, 1.1, 1.8, 0.1, 1), PINE, 0, 0, 0)], x, y, z, a))),
}, breaks = { slippers: [7, [0xf4f4f0, 0xf07a68], [1, 0.5, 1.4]], socks: [9, [0xf07a68, 0x27407e, 0x9cc0f0], [1.1, 0.9, 0.9]], blocks: [7, [0x27407e, 0xf07a68, 0xf4e6c0], [1.4, 1.4, 1.4]] };
const sheep = () => join(...range(13, (k) => S(ball(0.52, 10, 7), WHITE, Math.cos(k * 2.4) * 0.55, 1.05 + Math.sin(k * 1.7) * 0.4, Math.sin(k * 2.4) * 0.8)), S(ball(0.8, 14, 9).scale(1, 0.9, 1.3), WHITE, 0, 1.05, 0), S(ball(0.42, 12, 8).scale(0.85, 1, 1.1), INK, 0, 1.4, 1.25), ...[-1, 1].flatMap((s) => [S(ball(0.2, 8, 6).scale(1.5, 0.6, 0.8), INK, s * 0.5, 1.6, 1.1), ...[-0.5, 0.5].map((z) => S(rod(0.13, 0.7, 0.13, 7), INK, s * 0.4, 0.3, z))]));

/* ---------- On the bed ---------- */
const bear = (C, k = 1) => put([S(ball(6, 26, 18).scale(1, 1.05, 0.9), C, 0, 6, 0), S(ball(4.4, 26, 18), C, 0, 14.6, 0.6), S(ball(1.9, 16, 11).scale(1, 0.8, 1), { c: 0xe8cfa4, r: 1, g: 'fur' }, 0, 13.6, 4.4), S(ball(0.6, 10, 7), INK, 0, 14.3, 6), S(ball(3.8, 18, 12).scale(1, 1, 0.5), { c: 0xe8cfa4, r: 1, g: 'fur' }, 0, 6, 4), ...[-1, 1].flatMap((s) => [S(ball(1.7, 14, 10), C, s * 3.4, 18, 0), S(ball(0.5, 9, 6), INK, s * 1.7, 15.6, 4.5), S(ball(2, 16, 10).scale(1, 1, 1.7), C, s * 4.4, 2.2, 4.6), S(ball(1.7, 14, 10).scale(1, 1.9, 1), C, s * 5.8, 8.6, 1.4, 0, 0, s * 0.5)]), S(rbox(5, 1.4, 1, 0.5, 2), CORAL, 0, 10.8, 4.2)], 0, 0, 0, 0, k);
const SOLIDS = { bear: () => bear(BROWN) };
const KINDS = {
  book: (Q) => [S(rbox(Q.w, 5, Q.d, 0.8, 2), CORAL, 0, 2.6, 0), S(rbox(Q.w - 2, 3.8, Q.d - 1.2, 0.4, 1), { c: 0xf6f0e0, r: 0.9, g: 'paper' }, 1.6, 2.7, 0.8), S(slab(range(10, (i) => { const a = (i / 10) * TAU + HALF, q = i % 2 ? 4 : 9; return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.3, 0.1, 1).rotateX(-HALF), { c: 0xffd86a, r: 0.5 }, 0, 5.1, 0)],
  lamp: (Q) => [S(lathe([[0, 0], [9, 0], [9, 2], [2.4, 4], [2, 22], [0, 22]], 40), WHITE), S(lathe([[Q.r - 1, 0], [Q.r - 7, 20], [Q.r - 7.6, 20], [Q.r - 1.8, 0]], 44), { c: 0xffe2a8, r: 0.8, e: GLOW.sign }, 0, 22, 0), S(ball(4, 16, 10), { c: 0xfff0c8, r: 0.5, e: GLOW.lamp }, 0, 29, 0)],
  rabbit: () => { const C = { c: 0xf2ece4, r: 1, g: 'fur' }; return [S(ball(9, 28, 18).scale(1, 0.95, 0.9), C, 0, 8.6, 0), S(ball(6.6, 28, 18), C, 0, 19.6, 1), S(ball(0.9, 10, 7), CORAL, 0, 19.8, 7.6), ...[-1, 1].flatMap((s) => [S(ball(2, 18, 12).scale(1, 3.6, 0.7), C, s * 3.2, 28, -1, 0, 0, -s * 0.18), S(ball(1.1, 16, 10).scale(1, 4.6, 0.5), CORAL, s * 3.2, 28, 0.6, 0, 0, -s * 0.18), S(ball(0.8, 10, 7), INK, s * 2.6, 21, 6.8), S(ball(3, 16, 11).scale(1, 0.9, 1.7), C, s * 6, 3, 8)])]; },
  clock: (Q) => [S(rod(10, 6, 10, 40).rotateX(HALF), CORAL, 0, 12, 0), S(rod(8.6, 6.4, 8.6, 40).rotateX(HALF), { c: 0xfaf8f0, r: 0.5 }, 0, 12, 0.1), S(rbox(1, 6.4, 0.6, 0.2, 1), INK, 0, 14.6, 3.6), S(rbox(4.6, 1, 0.6, 0.2, 1), INK, 1.8, 12, 3.6), ...[-1, 1].flatMap((s) => [S(new THREE.SphereGeometry(4, 22, 10, 0, TAU, 0, HALF), GOLD, s * 6, 20.6, 0, 0, 0, -s * 0.6), S(rod(1, 5, 0.7, 12), GOLD, s * 6, 2, 0, 0, 0, s * 0.3)]), S(tube([[-3, 24, 0], [0, Q.h, 0], [3, 24, 0]], 0.7, 16, 8), GOLD)],
  mug: (Q) => [S(lathe([[0, 0], [Q.r - 1, 0], [Q.r, 1.4], [Q.r, Q.h], [Q.r - 1.4, Q.h], [Q.r - 1.8, 2], [0, 2]], 44), NAVY), S(ring(5, 1.4, 30, 10), NAVY, Q.r + 3.4, Q.h * 0.5, 0), S(rod(Q.r - 1.6, 0.4, Q.r - 1.6, 40), { c: 0x7a4a2c, r: 0.2 }, 0, Q.h - 3, 0), ...range(5, (k) => S(rbox(3, 2.2, 3, 0.8, 3), WHITE, Math.cos(k * 2.4) * 5, Q.h - 2.2, Math.sin(k * 2.4) * 5, 0.2, k, 0.1))],
  cushion: (Q) => [S(rbox(Q.w, Q.h, Q.d, 6, 6), { c: (x, y, z) => (Math.sin((x + z) * 0.35) > 0.2 ? 0xf07a68 : 0xf6cfc4), r: 0.95 }, 0, Q.h / 2, 0), ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => S(ball(2.2, 14, 9), WHITE, (a * Q.w) / 2, Q.h / 2, (b * Q.d) / 2))],
};

export async function build(ctx) {
  const { T, map, noise, uniforms } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 71, walls, road: { dark: [0.012, 0.022, 0.07], light: [0.028, 0.05, 0.14], stitch: [0.92, 0.92, 0.9], ribbon: [0.62, 0.2, 0.15] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);
  const [x0, z0, x1, z1] = map.ground[0].box, u = (i) => T.u[i], hills = range(T.n, (i) => i).filter((i) => u(i) < 5.6 && i % 4 === 0), all = range(T.n, (i) => i).filter((i) => i % 5 === 0 && !T.gap[i]);
  { // the duvet: it swells up to the road wherever that climbs, and lies in soft puffs everywhere else. The white turn-down sheet is part of it
    const step = 4.5, C = Math.round((x1 - x0) / step), R = Math.round((z1 - z0) / step), p = new Float32Array((C + 1) * (R + 1) * 3), idx = []; for (let r = 0, k = 0; r <= R; r++) for (let c = 0; c <= C; c++, k++) {
      const x = x0 + ((x1 - x0) * c) / C, z = z0 + ((z1 - z0) * r) / R; let y = 0, near = 1e9, top = 0; for (const i of hills) { const d = Math.hypot(T.x[i] - x, T.z[i] - z); if (d < 64 && T.y[i] > 0.2) { const f = Math.max(0, Math.min(1, 1 - (d - 11) / 50)); y = Math.max(y, T.y[i] * f * f * (3 - 2 * f)); } } for (const i of all) { const d = Math.hypot(T.x[i] - x, T.z[i] - z); if (d < near) { near = d; top = T.y[i]; } }
      const calm = Math.max(0, Math.min(1, (near - 15) / 12)), puff = 1.7 * Math.abs(Math.sin((x + 20) * 0.0436) * Math.sin(z * 0.0436)) ** 0.5 * calm; y = near < 18 ? Math.min(y, Math.max(0, top)) - 0.62 : y - 0.5; p.set([x, y + puff, z], k * 3); }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = r * (C + 1) + c, d = a + C + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, surface(noise, uniforms, `vec2 q = (p + vec2(20., 0.)) / 72., f = abs(fract(q) - .5); float t = (n(p * vec2(.06, .8)).g + n(p * vec2(.8, .06)).g) * .5, seam = min(f.x, f.y) * 72., w = n(p * .011).r, sheet_ = smoothstep(-14., -18., p.x * .55 - p.y + 96. + sin(p.x * .05) * 3.) * smoothstep(12., 8., p.x + n(vec2(.3, p.y * .01)).r * 4.) * smoothstep(196., 192., p.y); vec3 blue = mix(vec3(.2,.35,.61), vec3(.28,.44,.71), w); col = mix(blue, vec3(.66,.69,.73), sheet_) * (.9 + t * .2); col = mix(col, col * 1.16, line(seam, .32) * (1. - sheet_)); rough = .95; gH = t * .1 * show - line(seam, 1.1) * .5 * (1. - sheet_) + sin((p.x + p.y * .6) * .16 + w * 9.) * .25 * sheet_;`, { env: 0.22 })); m.receiveShadow = m.castShadow = true; stage.group.add(m);
  }
  // Mattress, headboard and the pillows against it, then the bedroom floor a long way down
  stage.add([S(rbox(x1 - x0 + 4, 34, z1 - z0 + 4, 8, 5), { c: 0xe8ecf4, r: 0.95 }, (x0 + x1) / 2, -18.4, (z0 + z1) / 2), S(rbox(x1 - x0 + 24, 70, 12, 5, 4), PINE, (x0 + x1) / 2, -8, z0 - 12), ...[-104, 6, 116].map((x) => S(rbox(96, 17, 34, 8, 6), WHITE, x, 7, z0 + 13, -0.24))]);
  stage.floor(`vec2 q = vP / 40., f = abs(fract(q) - .5); float a = n(vP * .006).r, b = n(vP * .09).g; c = mix(vec3(.3,.34,.42), vec3(.38,.43,.52), a * .7 + b * .3); vec2 r = (vP - vec2(-60., 420.)) / vec2(230., 130.); c = mix(c, vec3(.56,.3,.27) * (.85 + b * .3), smoothstep(1.02, .98, length(r)));`, { y: -96 });
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS);
  stack(stage, 6.95, 9, { high: 4.2, long: 30, wide: 28, slack: 0.7, ground: -0.4, looks: [WHITE, SKY, { c: 0xf6cfc4, r: 0.95 }], layer: (w, h, d, L) => [S(rbox(w, h - 0.1, d - 0.3, 1.7, 4), L), S(rbox(w + 0.2, 0.5, d - 0.2, 0.2, 1), L, 0, 0, 0)] });

  /* ---------- The pillow: sat on hard, and up you go ---------- */
  launcher(stage, 6, (f) => { const g = new THREE.Group(); f.add(g); g.position.set(0, 0, 8); stage.add([S(rbox(23, 4.4, 15, 2.1, 6), WHITE, 0, 0.4, 0), S(rbox(23.6, 0.6, 15.6, 0.3, 2), CORAL, 0, 0.2, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => S(ball(1.2, 12, 8), CORAL, a * 11.6, 0.3, b * 7.7)))], { parent: g }); return (k) => { const q = Math.max(-0.4, k); g.scale.set(1 - q * 0.08, 0.42 + Math.max(0, q) * 1.7, 1 - q * 0.05); }; },
    (e, { sound, near, pan, burst, race, shake, mine }) => { burst('fluff', { ...e, y: e.y + 2 }, 18, 11, 8); if (race) { sound.one('poof', 0.95 * near, pan, 1); if (mine) shake(0.5); } });
  { // somebody's story, left open on the duvet
    const page = picture(512, 384, (g, w, h) => { g.fillStyle = '#f6f0e0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8ccb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = '#27407e'; text(g, 52); g.fillText('Good night', w * 0.25, 92); g.fillText('little car', w * 0.25, 150); g.strokeStyle = '#a9b0c4'; g.lineWidth = 6; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(40, 210 + k * 36); g.lineTo(k === 3 ? 140 : 216, 210 + k * 36); g.stroke(); } g.fillStyle = '#27407e'; g.fillRect(286, 60, 190, 260); g.fillStyle = '#ffd86a'; g.beginPath(); g.arc(400, 140, 40, 0, TAU); g.fill(); g.fillStyle = '#27407e'; g.beginPath(); g.arc(418, 128, 36, 0, TAU); g.fill(); g.fillStyle = '#f07a68'; g.fillRect(316, 250, 96, 26); g.fillRect(338, 228, 50, 26); });
    const Q = map.things.find((q) => q.kind === 'book'), leaf = poster(page, 52, 39, Q.x - Q.w * 0.95, 0.5, Q.z + 40, -HALF, 0, 0.3, { roughness: 0.9 }); if (stage.top.road(Q.x - Q.w * 0.95, Q.z + 40) > 26) stage.group.add(leaf);
  }
  const machines = { sock: slides(() => [S(ball(1.9, 20, 14).scale(1.5, 1, 1), { c: (x) => (Math.sin(x * 3) > 0 ? 0xf07a68 : 0xf4f4f0), r: 1 }, 0, 1.8, 0), S(ring(1.2, 0.34, 22, 8).rotateY(HALF), CORAL, 2.2, 1.8, 0), ...[-1, 1].map((s) => S(ball(0.3, 9, 6), INK, 2.1, 2.7, s * 0.8))]) };
  bridge(stage, T.branches[0], { c: 0xf6cfc4, mark: 0xf07a68, every: 900, r: 0.6, g: 'none', leg: WHITE });
  return stage.scene({
    party, machines, models: { post: 0xd8b07a, props, breaks, bits: {}, herds: { sheep: [sheep, 0.8] }, crowd: folk((y) => [[new THREE.ConeGeometry(0.5, 1.1, 12), 0, y + 0.72, -0.05], [ball(0.2, 8, 6), 0, y + 1.3, -0.05]]), crowdColors: { body: [0x27407e, 0xf07a68, 0xf4f4f0], head: [0xb07a48, 0xe8cfa4, 0xd8a878, 0xf2ece4], dark: [0x1a1a24], hat: [0xf07a68, 0x9cc0f0, 0xf4f4f0] } },
    happen: (e) => eve.last(e), update(dt, { race }) { eve.step(dt, race); },
  });
}
const partySpec = () => easyParty({ name: 'Bedtime', paint: NAVY, trim: WHITE, wood: PINE, ink: '#27407e', paper: '#f4f4f0', flag: ['#27407e', '#f4f4f0'], idle: [0.95, 0.8, 0.4], topper: (h) => [S(ball(1.9, 20, 14), WHITE, 0, h + 1.8, 0)], cup: () => put(bear(GOLD, 0.34), 0, 3.4, 0) });
