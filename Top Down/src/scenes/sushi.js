// Draws the sushi bar at night: neon in a wet black counter, conveyor belts with glowing arrows, and supper to drive through.
import * as THREE from 'three';
import { shape as S, picture, range, rbox, ball, rod, ring, lathe, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, tunnel, skin, vault, plank, under, along, land, poster, text, rand, belt, slides, signal, frameAt } from '../stage-kit.js';
import { NORI, RICE, SALMON, TUNA, CUKE, LACQ, BLACK, GOLD, BAMBOO, CHINA, KINDS, SOLIDS, crowd, crowdColors, prawn, props, breaks, bits, plate, cleaver } from './sushi-things.js';
import { launcher, flap, stack, jumpAt, voice } from '../launch.js';

export const look = {
  background: 0x0d0a14, env: 0.5, sunDir: [-0.34, 0.9, 0.12], hemi: [0x7a86c8, 0x5a2a2a, 0.62], sun: [0xffd9a4, 2.7],
  // Paper lanterns overhead, and pink and blue neon from the far wall
  shade: `vec2 g = w.xz / 118. + vec2(.5, .12); vec2 q = fract(g) - .5; float pool = smoothstep(.62, .05, length(q)); vec3 warm = mix(vec3(.62,.58,.74), vec3(1.2,1.06,.86), pool); float up = smoothstep(120., -330., w.z); warm += up * mix(vec3(.34,.02,.2), vec3(.0,.2,.34), smoothstep(-90., 110., w.x)); c *= warm;`,
};

const DECK = -0.4, BOARD = -26, FLOOR = -112;
const walls = wallsOf((L) => {
  const cane = (c) => [S(rod(0.95, L - 0.04, 0.95, 18).rotateZ(HALF), { c, r: 0.35 }, 0, 0.95, 0), ...[-0.3, 0.12, 0.44].map((k) => S(rod(1.04, 0.34, 1.04, 18).rotateZ(HALF), { c: 0xd8c27a, r: 0.5 }, k * L, 0.95, 0))];
  return { straight: [cane(0x5a9a3a), cane(0x76ac48), cane(0x5a9a3a), cane(0x8ab456)], bend: range(4, (k) => (k % 2 ? [S(rbox(L / 4 - 0.1, 1.9, 1.8, 0.7, 2), { c: 0xe0dcd2, r: 0.4 }, (k - 1.5) * (L / 4), 0.95, 0), S(rbox(L / 4 - 0.06, 0.7, 1.86, 0.34, 1), { c: 0xff6a9c, r: 0.4 }, (k - 1.5) * (L / 4), 1.66, 0)] : [S(rbox(L / 4 - 0.1, 1.3, 1.8, 0.5, 2), RICE, (k - 1.5) * (L / 4), 0.65, 0), S(rbox(L / 4, 0.8, 1.95, 0.36, 1), SALMON, (k - 1.5) * (L / 4), 1.6, 0)])).flat(), air: [S(rod(0.6, L, 0.6, 14).rotateZ(HALF), LACQ, 0, 1.6, 0), S(rod(0.36, 1.9, 0.36, 10), GOLD, 0, 0.8, 0)] };
});

export async function build(ctx) {
  const { T, map, uniforms, touch } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 83, walls, road: { dark: [0.016, 0.017, 0.024], light: [0.045, 0.046, 0.06], stitch: [0.95, 0.66, 0.2], ribbon: [0.5, 0.02, 0.03] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);

  /* ---------- Counter, board and floor ---------- */
  const [x0, z0, x1, z1] = map.table;
  stage.sheet(map.table, DECK, `vec4 a = n(p * .0052), b = n(vec2(p.x * .06, p.y * .0052)), c = n(p * .09); float g = sin((b.r * 6. + p.x * .13 + a.g * 2.) * 3.); col = mix(vec3(.02,.007,.011), vec3(.06,.014,.016), g * .25 + .35 + b.g * .3); rough = .2 + c.r * .1; gH = g * .02 * show;
    float wet = smoothstep(.47, .58, soft(p * .0052 + .2).b); rough = mix(rough, .07, wet);
    // The signs on the far wall, smeared down the counter
    vec2 r = vec2(p.x * .0085 + (soft(p * .011).r - .5) * .05, p.y * .0011); float s1 = smoothstep(.46, .66, soft(r).r), s2 = smoothstep(.48, .68, soft(r * 1.27 + .41).g), s3 = smoothstep(.54, .72, soft(r * .9 + .77).b); glow = (vec3(.5,.03,.2) * s1 + vec3(.02,.2,.4) * s2 + vec3(.42,.2,.04) * s3) * (.08 + wet * .3) * (.86 + .14 * c.b);
    vec2 q = abs(p - vec2(${(x0 + x1) / 2}., ${(z0 + z1) / 2}.)) - vec2(${(x1 - x0) / 2 - 9}., ${(z1 - z0) / 2 - 9}.); float box = max(q.x, q.y), gold = line(box, .7) + line(box + 3.4, .22); col = mix(col, vec3(.85,.55,.14), clamp(gold, 0., 1.)); rough = mix(rough, .25, clamp(gold, 0., 1.));`, { body: BLACK, thick: 16, edge: 3, env: 0.7 });
  const bd = map.ground[1].box; stage.sheet(bd, BOARD - 0.02, `vec4 a = n(vec2(p.x * .0048, p.y * .06)), b = n(vec2(p.x * .02, p.y * .3)), c = n(p * .01); float w = 44., k = floor(p.y / w); float g = sin((a.r * 8. + p.y * .2 + k * 2.) * 3.2); col = mix(vec3(.46,.3,.15), vec3(.62,.44,.24), g * .25 + .4 + b.r * .3) * (.86 + h(k) * .16 + c.r * .12); rough = .6 + b.g * .15; gH = g * .05 * show; float gap = smoothstep(.97, 1., abs(fract(p.y / w) - .5) * 2.); col *= 1. - gap * .5; gH -= gap * .6;
    for (int i = 0; i < 26; i++) { float f = float(i); vec2 q = vec2(${bd[0]}., ${bd[1]}.) + vec2(h(f * 3.7), h(f * 9.1)) * vec2(${bd[2] - bd[0]}., ${bd[3] - bd[1]}.); float t = h(f * 5.3) * .7 - .35, l = 10. + h(f) * 26.; float d = seg(p, q, q + vec2(cos(t), sin(t)) * l); float m = smoothstep(.34, .06, d) * show; col *= 1. - m * .45; gH -= m * .8; }`, { body: BAMBOO, thick: 10, edge: 2.4, env: 0.35 });
  stage.floor(`vec2 q = vP / 40., f = abs(fract(q) - .5); float id = h(floor(q)); c = mix(vec3(.02,.016,.03), vec3(.05,.035,.06), id) * (1. - smoothstep(.45, .5, max(f.x, f.y)) * .6); vec2 r = vec2(vP.x * .006, vP.y * .0014); c += vec3(.3,.02,.14) * smoothstep(.5, .85, n(r).r) + vec3(.01,.13,.24) * smoothstep(.5, .85, n(r * 1.4 + .3).g) + vec3(.24,.12,.03) * smoothstep(.6, .9, n(r + .6).b);`, { y: FLOOR });
  // Bar stools, and the posts under the board
  stage.add([...range(5, (k) => [x1 + 44, -230 + k * 116]), ...range(3, (k) => [x0 - 46, -230 + k * 116]), ...range(3, (k) => [120 + k * 70, z1 + 70])].flatMap(([x, z]) => [S(rod(24, 9, 24, 44), LACQ, x, -46, z), S(ring(24, 1.6, 48, 8).rotateX(HALF), GOLD, x, -49, z), S(rod(3, 64, 3, 16), GOLD, x, -80, z)])); stage.add([[bd[0] + 20, bd[1] + 20], [bd[2] - 20, bd[1] + 20], [bd[0] + 20, bd[3] - 20], [bd[2] - 20, bd[3] - 20]].map(([x, z]) => S(rbox(16, 80, 16, 2, 2), BLACK, x, BOARD - 48, z)));
  // Crushed ice, piled up
  const F = map.ground[0], edge = F.path.slice(1).map((q, k) => `seg(p, vec2(${F.path[k][0].toFixed(1)}, ${F.path[k][1].toFixed(1)}), vec2(${q[0].toFixed(1)}, ${q[1].toFixed(1)}))`).reduce((a, b) => `min(${a}, ${b})`);
  land(stage, [-74, -190, 150, 66], touch ? 4 : 2.5, `float rim = ${edge} - ${(F.r + 10.5).toFixed(1)} + (n(p * .021).r - .5) * 5.; if (rim > 0.) discard; vec4 a = n(p * .035), b = n(p * .16), c = n(p * .7); vec2 g = p / 2.1, id = floor(g), f = fract(g); float d = 9., who = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), q = o + vec2(h(id + o), h(id + o + 5.1)) - f; float e = dot(q, q); if (e < d) { d = e; who = h(id + o + 2.7); } }
    d = sqrt(d); col = mix(vec3(.2,.38,.54), vec3(.46,.64,.76), who * .6 + a.r * .4) + smoothstep(.35, .85, d) * vec3(.2,.2,.18) * show; gH = (b.r * .3 + c.g * .1 - d * .45) * show; rough = .08 + who * .22; col *= 1. - .35 * smoothstep(-2.6, 0., rim); glow = vec3(.03,.06,.09) * who + vec3(.12,.01,.06) * smoothstep(.5, .8, a.g) + vec3(.01,.06,.12) * smoothstep(.5, .8, a.b);`, { env: 0.55 }, -0.39);
  { const P = F.path, rnd = stage.r, out = []; for (let k = 0; k < 90; k++) { const i = Math.floor(rnd() * (P.length - 1)), a = P[i], b = P[i + 1], q = rnd(), an = rnd() * TAU, x = a[0] + (b[0] - a[0]) * q + Math.cos(an) * (F.r + 11), z = a[1] + (b[1] - a[1]) * q + Math.sin(an) * (F.r + 11), d = Math.min(...P.slice(1).map((e, j) => { const s = P[j], dx = e[0] - s[0], dz = e[1] - s[1], t2 = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - s[0] - dx * t2, z - s[1] - dz * t2); })); if (d < F.r + 9.5 || stage.top.road(x, z) < 2.5) continue; const s = 1.1 + rnd() * 1.6; out.push(S(rbox(s * 1.7, s * 1.4, s * 1.6, s * 0.3, 2), { c: 0xa8cfe4, r: 0.05 }, x, s * 0.5 - 0.4, z, rnd(), rnd() * 6, rnd())); } if (out.length) stage.add(out); }
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS); stage.motes(90);
  stage.litter([0xe4e0d4, 0xd8d4c8], 420, [0.4, 0.62], { geo: new THREE.SphereGeometry(1, 8, 6).scale(0.5, 0.5, 1.2), box: bd, y: BOARD }); stage.litter([0xffffff, 0xf0bc48, 0x5fb43a, 0xff8a4a], 130, [0.3, 0.55], { geo: new THREE.SphereGeometry(1, 8, 6).scale(0.6, 0.5, 1) });

  /* ---------- Neon on the far wall ---------- */
  const neon = (pts, c, r = 0.9) => S(tube(pts, r, pts.length * 8, 8), { c, r: 0.3, e: 3.4 }), sign = new THREE.Group(); sign.position.set(6, 26, z0 - 26); sign.rotation.x = -0.5; stage.group.add(sign); stage.add([S(rbox(150, 44, 3, 2, 3), BLACK, 0, 0, -3)], { parent: sign });
  const letters = picture(1500, 440, (g, w, h) => { g.fillStyle = '#0c0810'; g.fillRect(0, 0, w, h); g.lineJoin = 'round'; text(g, 330, 'italic 800'); for (const [l, c] of [[46, 'rgba(255,40,120,.16)'], [26, 'rgba(255,60,130,.4)'], [12, '#ff5a96'], [4, '#ffe6f0']]) { g.strokeStyle = c; g.lineWidth = l; g.strokeText('SUSHI', w * 0.5, h * 0.54); } }); sign.add(poster(letters, 128, 37.5, 0, 0, -1.3, 0, 0, 0, { emissive: 0xffffff, emissiveMap: letters, emissiveIntensity: 1.7 }));
  stage.add([neon([[-72, -18, 0], [-72, 18, 0], [72, 18, 0], [72, -18, 0], [-72, -18, 0]].flatMap((p, k, l) => (l[k + 1] ? [p, p.map((v, j) => v + (l[k + 1][j] - v) * 0.5)] : [p])), 0x2fd8ff, 0.8), ...[-1, 1].map((s) => neon([[s * 96, -4, 0], [s * 104, 6, 0], [s * 116, 9, 0], [s * 128, 4, 0], [s * 134, -4, 0], [s * 126, -9, 0], [s * 112, -10, 0], [s * 100, -8, 0], [s * 88, 2, 0], [s * 86, -12, 0], [s * 96, -4, 0]], s < 0 ? 0xff8a2a : 0x46ff8a, 0.9))], { parent: sign, cast: false });

  /* ---------- Big air ---------- */
  { // a dish of soy sauce to jump, with a salmon that did not make it
    const J = jumpAt(T, 3), i = T.next(J.lip, Math.round(J.len / 2)), x = T.x[i], z = T.z[i]; stage.add([S(lathe([[0, -0.2], [19, -0.2], [23, 2.2], [24.4, 2.2], [24.4, 1.4], [21, -0.3]], 64), CHINA, x, 0, z), S(ring(23.8, 0.5, 64, 6).rotateX(HALF), { c: 0x2a4a9a, r: 0.2 }, x, 2.2, z), S(rod(21.6, 0.3, 21.6, 64), { c: 0x1c0a04, r: 0.03 }, x, 1.1, z), S(ball(1, 18, 12).scale(7, 1.6, 3), { c: 0xff7a4a, r: 0.35 }, x + 13, 1.3, z + 7, 0, 0.5), ...range(4, (k) => S(rbox(0.5, 0.3, 5, 0.1, 1), { c: 0xffc4a4, r: 0.4 }, x + 9 + k * 2.6, 2.8 - Math.abs(k - 1.5) * 0.2, z + 9 - k * 1.4, 0, 0.7))]);
  }
  launcher(stage, 5, flap(stage, { d: 20, turn: 0.62, shapes: () => [-1, 1].flatMap((s) => [S(rod(0.9, 30, 1.5, 14).rotateX(-HALF), LACQ, s * 5, 0.7, 12, 0, s * 0.05), S(rod(1.56, 4, 1.6, 14).rotateX(-HALF), GOLD, s * 5.5, 0.7, 23, 0, s * 0.05)]).concat([S(rbox(18.6, 0.6, 9, 0.25, 2), BAMBOO, 0, 0.35, 5.4), ...range(8, (k) => S(rbox(0.3, 0.1, 9, 0.04, 1), { c: 0x7a5a2a, r: 0.7 }, -8 + k * 2.3, 0.68, 5.4))]) }), (e, { sound, near, pan, burst, race, shake, mine }) => { burst('rice', { ...e, y: e.y + 1 }, 16, 11, 8); if (race) { sound.one('chopsticks', 0.8 * near, pan, 1); if (mine) shake(0.7); } });
  const dishes = (w, h, d, look) => [S(lathe([[0, h * 0.42], [w * 0.4, h * 0.42], [w * 0.55, h * 0.5], [w * 0.565, h * 0.42], [w * 0.4, -h * 0.5], [0, -h * 0.5]], 40), look), S(ring(w * 0.555, 0.22, 44, 6).rotateX(HALF), GOLD, 0, h * 0.46, 0)];
  stack(stage, 6, 10, { high: 2.8, long: 21, looks: [{ c: 0xd8323a, r: 0.2 }, { c: 0x2a62b8, r: 0.2 }, { c: 0xe0a02c, r: 0.2 }, { c: 0x2f9a6a, r: 0.2 }, { c: 0xd4d0c4, r: 0.2 }, { c: 0x2a2430, r: 0.2 }], layer: dishes });

  /* ---------- Through things ---------- */
  const of = (k) => T.covers.find((C) => C.kind === k), steam = of('steamers'), lamp = of('lantern');
  stage.covers({
    steamers: (C) => tunnel(T, C, { w: 13.2, h: 11.8, t: 1.6, sq: 0.86, look: BAMBOO, lining: 0x9a7a48, ribs: { n: 6, t: 0.9, look: { c: 0xb88a48, r: 0.6, g: 'wood' }, up: 0.2 }, ends: { look: { c: 0xa87a3c, r: 0.6 }, t: 1.4, up: 0.3 } }),
    lantern: (C) => tunnel(T, C, { w: 13.2, h: 12, t: 1.2, sq: 1, look: { c: 0xe0301e, r: 0.9, g: 'paper', e: 0.75 }, lining: 0xffb060, ribs: { n: 9, t: 0.34, look: { c: 0x7a140c, r: 0.8 }, up: 0.1 }, ends: { look: BLACK, t: 1.7, up: 0.2 } }),
  });
  { const mid = Math.round((steam.from + steam.to) / 2), f = frameAt(T, mid, 0, 12); stage.group.add(f); stage.add([...[0, 9].flatMap((y) => [S(rod(15 - y * 0.12, 8, 15 - y * 0.12, 46), BAMBOO, 0, y + 5, 0), S(ring(15 - y * 0.12, 0.8, 48, 8).rotateX(HALF), { c: 0xb88a48, r: 0.6 }, 0, y + 8.4, 0), S(ring(15 - y * 0.12, 0.8, 48, 8).rotateX(HALF), { c: 0xb88a48, r: 0.6 }, 0, y + 1.6, 0)]), S(rod(13, 0.6, 13, 40), { c: 0xc89c5a, r: 0.8 }, 0, 16.4, 0), ...range(6, (k) => { const q = k ? 7.4 : 0, a = (k / 5) * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q; return [S(ball(3.6, 24, 16).scale(1, 0.78, 1), { c: 0xe0dcd0, r: 0.6 }, x, 19, z), ...range(6, (j) => S(ball(0.7, 8, 6), { c: 0xd0cabc, r: 0.6 }, x + Math.cos(j * 1.05) * 1.1, 21.7, z + Math.sin(j * 1.05) * 1.1)), S(ball(0.5, 8, 6), TUNA, x, 22.1, z)]; }).flat()], { parent: f }); stage.puff = f.position; }
  { const tex = picture(1024, 512, (g, w, h) => { g.fillStyle = '#e0301e'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a0c0a'; text(g, 330, 'italic 800'); g.fillText('OPEN', w / 2, h * 0.54); }); stage.show(skin(T, lamp.from + 4, lamp.to - 4, vault(31, 14.6, 13.4, -0.5, 1), [0.26, 0.74], tex, 1, 0.3, { emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 })); }
  // The menu you drive up
  { const a = Math.round(27.0 / map.points.length * T.n), i = T.u.findIndex((u) => u >= 27.2), f = frameAt(T, i, 0, -1.7); void a; f.rotation.order = 'YXZ'; f.rotation.x = Math.atan(T.slope[i]); stage.group.add(f); stage.add([S(rbox(40, 1.4, 96, 0.6, 3), LACQ, 0, 0, -4), S(rbox(36, 1.5, 91, 0.4, 2), { c: 0xe4d8bc, r: 0.8, g: 'paper' }, 0, 0.1, -4), ...range(11, (k) => [-1, 1].map((s) => [0, 1, 2].map((j) => S(rbox(0.5, 0.2, 4.4 + ((k + j) % 3), 0.08, 1), { c: j ? 0x2a1c18 : 0xb3202c, r: 0.8 }, s * (14.6 + j * 1.1), 0.95, -44 + k * 8)))).flat(2)], { parent: f }); }
  // Cloth hanging in the doorway back to the start
  const at = T.u.findIndex((u) => u >= 28.5), door = frameAt(T, at), cloth = []; stage.group.add(door); stage.add([S(rod(0.7, 34, 0.7, 14).rotateZ(HALF), BAMBOO, 0, 14.6, 0), ...[-1, 1].flatMap((s) => [S(rbox(2.2, 16.6, 2.2, 0.6, 3), LACQ, s * 15.4, 7.6, 0), S(rbox(3.6, 1.4, 3.6, 0.5, 2), BLACK, s * 15.4, 0.4, 0), S(ball(1.1, 14, 10), GOLD, s * 17.2, 14.6, 0)])], { parent: door });
  range(5, (k) => { const tex = picture(256, 256, (g, w, h) => { g.fillStyle = '#20408a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, h * 0.52, 74, 0, TAU); g.stroke(); g.fillStyle = '#ffffff'; text(g, 130, '800'); g.fillText('SUSHI'[k], w / 2, h * 0.55); }), m = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4).translate(0, -2.7, 0), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3 })), g = new THREE.Group(); g.position.set((k - 2) * 5.7, 14.4, 0); m.castShadow = true; g.add(m); door.add(g); cloth.push({ g, v: 0, a: 0 }); });

  /* ---------- Side roads ---------- */
  const [chop, wasabi] = T.branches, stickRow = (s) => [[s * 0.2, -0.5], [s * 0.2, 0], [s * 3.6, 0], [s * 4.5, 0.12], [s * 4.95, -0.3], [s * 4.95, -1.1], [s * 0.2, -1.1]].map((q) => q), half = (s) => (s > 0 ? stickRow(1) : stickRow(-1).reverse());
  stage.add([...plank(T, chop, half(1), { c: (k, s, lat) => (k < 0 || Math.abs(lat) < 0.3 ? 0x5a0c12 : Math.floor(k / 9) % 7 === 6 ? 0xf0bc48 : 0xb3202c), r: 0.14 }), ...plank(T, chop, half(-1), { c: (k, s, lat) => (Math.abs(lat) < 0.3 ? 0x5a0c12 : Math.floor(k / 9) % 7 === 6 ? 0xf0bc48 : 0xb3202c), r: 0.14 }),
    ...under(T, chop, 38, 40).filter((q) => q.y > 1.6 && stage.top.road(q.x, q.z, 8) > 0).flatMap((q, k) => put2(q, k)),
    ...plank(T, wasabi, [[-5.6, -0.42], [-5.4, 0.25], [-4.6, 0.02], [0, 0], [4.6, 0.02], [5.4, 0.25], [5.6, -0.42]], { c: (k, s, lat) => (Math.sin(k * 0.21 + lat * 0.7) + Math.sin(k * 0.083 - lat) > 0.5 ? 0x8fd23e : 0x79ba30), r: 0.22, g: 'glaze' }), ...range(26, (k) => { const i = wasabi.start + 8 + Math.floor((k / 26) * (wasabi.len - 16)), s = k % 2 ? 1 : -1; return S(ball(1, 14, 9).scale(1.6 + (k % 3) * 0.5, 0.6, 1.4), { c: 0x8ac83a, r: 0.35 }, T.x[i] + T.nx[i] * s * 8.4, 0, T.z[i] + T.nz[i] * s * 8.4); })]);
  function put2(q, k) { const h = q.y - 1.1, r = 6.4; return [S(lathe([[0, 0], [r * 0.6, 0], [r, h * 0.86], [r * 0.98, h], [r * 0.9, h], [0, h * 0.9]], 38), k % 2 ? CHINA : BLACK, q.x, -0.4, q.z), S(ring(r * 0.94, 0.3, 38, 7).rotateX(HALF), k % 2 ? { c: 0x2a4f9a, r: 0.2 } : GOLD, q.x, h * 0.7 - 0.4, q.z)]; }

  /* ---------- Machines ---------- */
  let t = 0, plates = 0; const machines = {
    belt: (H) => belt(stage, H), plate: (H) => slides(() => { const g = new THREE.Group(); stage.add(plate(plates++), { parent: g }); g.scale.setScalar(1); return g; }, { up: 0.1 })(H, stage),
    cleaver: (H) => { const s = Math.sign(H.lat), f = frameAt(T, H.i), arm = new THREE.Group(); f.rotation.y += s < 0 ? Math.PI : 0; f.add(arm); arm.position.set(Math.abs(H.lat) + 11, 0, 0); stage.group.add(f); const m = stage.add(cleaver().map((g) => g.rotateY(HALF * 0)), { parent: arm }); m.position.y = -0.4; stage.add([S(rbox(8, 6, 13, 1.4, 4), SALMON, -13, 0, 0)], { parent: arm }).position.y = 2.6; const lamp2 = signal(stage, H, s * 21); arm.children[1].removeFromParent(); return () => { m.position.y = -0.4 + (1 - H.k) * 14 + (H.warn ? Math.sin(t * 40) * 0.1 : 0); m.rotation.z = (1 - H.k) * -0.18; lamp2(t); }; },
  };
  void slab; void CHINA;
  voice(stage, T.jumps.find((J) => J.spring && J.lip >= T.n), (sound, near, pan) => sound.one('chopsticks', 0.7 * near, pan, 1.18));
  return stage.scene({
    party, machines, models: { post: 0xb3202c, props, breaks, bits, herds: { prawn: [prawn, 0.8] }, crowd, crowdColors },
    update(dt, { fx, focus }) { t += dt; const q = stage.puff; if (fx && Math.hypot(focus.x - q.x, focus.z - q.z) < 130 && Math.random() < dt * 9) { const a = rand(0, TAU); fx.emit('steam', q.x + Math.cos(a) * 8, q.y + 24, q.z + Math.sin(a) * 8, rand(-1, 1), 4, rand(-1, 1)); }
      const near = Math.hypot(focus.x - door.position.x, focus.z - door.position.z); for (const [k, c] of cloth.entries()) { if (near < 9) c.v += dt * 60 * Math.sign(T.tz[at] || -1); c.v += (-c.a * 40 - c.v * 3 + Math.sin(t * 1.3 + k) * 0.8) * dt; c.a = Math.max(-1.3, Math.min(1.3, c.a + c.v * dt)); c.g.rotation.x = c.a; } },
  });
}

// The start lights are three paper lanterns
const partySpec = () => ({
  tall: 13.6, idle: [1.5, 0.5, 0.12], dark: [0.2, 0.05, 0.03], lamp: { r: 2.2, gap: 7.8, y: 0.6, z: 1.1, flat: 1 }, stick: { c: 0xd8b070, r: 0.5 },
  board: () => [S(rbox(32, 1.8, 2.6, 0.6, 3), LACQ, 0, 4.4, -0.4), S(rbox(35, 1.2, 3.4, 0.5, 3), BLACK, 0, 5.8, -0.4), S(rbox(29, 1.2, 1.6, 0.4, 2), LACQ, 0, -4, -0.6), ...[-1, 0, 1].flatMap((k) => [S(rod(1.1, 0.6, 1.1, 20), BLACK, k * 7.8, 2.9, 1.1), S(rod(1.1, 0.6, 1.1, 20), BLACK, k * 7.8, -1.6, 1.1), S(rod(0.1, 1.6, 0.1, 6), BLACK, k * 7.8, 3.8, 1.1)])],
  sign: { text: 'Sushi bar', w: 22, h: 2.1, y: -3.4, z: 0.5, bg: '#16121a', ink: '#ffd76a', trim: '#b3202c', size: 0.86 },
  legs: (h) => [S(rod(1.3, h + 2, 1.15, 24), LACQ, 0, h / 2 + 0.6, 0), S(rod(2, 1.8, 1.8, 24), BLACK, 0, 0.9, 0)],
  foot: (n) => [S(rod(1.9, 1.5, 1.9, 26), NORI, 0, 0.75, 0), S(rod(1.7, 1.56, 1.7, 24), RICE, 0, 0.75, 0), S(rod(0.8, 1.62, 0.8, 16), n % 2 ? SALMON : CUKE, 0, 0.75, 0)], flag: ['#b3202c', '#f4ead2'],
  popper: (n) => [S(lathe([[0, 0], [1.6, 0], [2.7, 6], [2.4, 6], [1.4, 0.8], [0, 0.8]], 36), n ? BLACK : LACQ), S(ring(2.6, 0.26, 36, 8).rotateX(HALF), GOLD, 0, 5.8, 0)],
  bottle: (n) => [S(lathe([[0, 0], [2.3, 0], [2.5, 0.4], [2.5, 1.45], [2.5, 1.55], [2.5, 6.05], [2.5, 6.15], [2.4, 7], [1, 9.6], [0.9, 11.6], [0, 11.6]], 36), { c: (x, y) => (y > 1.5 && y < 6.1 ? 0xe8e2d0 : n ? 0x2f7a4a : 0x2a5a8a), r: 0.08 }), S(rod(1.05, 0.9, 1.05, 18), GOLD, 0, 12, 0)],
  cup: () => [S(rbox(8, 2, 8, 0.6, 3), BLACK, 0, 1, 0), S(rbox(6.8, 1.4, 6.8, 0.5, 3), LACQ, 0, 2.6, 0), S(rbox(6.4, 2.6, 3.4, 1.2, 5), { c: 0xf0bc48, m: 0.9, r: 0.3 }, 0, 4.6, 0), S(rbox(7, 1.3, 3.8, 0.6, 5), { c: 0xff9a4a, m: 0.7, r: 0.2 }, 0, 6.4, 0), S(ring(3.4, 0.5, 30, 8), GOLD, 0, 9.4, 0), S(ball(1.6, 20, 14), GOLD, 0, 9.4, 0)], up: [6.2, 12.8, 12.6],
});
