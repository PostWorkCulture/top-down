// Draws the seaside crazy golf: candy colours on a white terrace above the beach, a windmill with real timing, and a sea that breathes.
import * as THREE from 'three';
import { shape as S, picture, range, rbox, ball, rod, ring, pill, lathe, curvy, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, tunnel, vault, poster, text, along, land, frameAt, rolls } from '../stage-kit.js';
import { WHITE, PINK, TEAL, YEL, RED, BLUE, WOOD, STEEL, GOLF, KINDS, SOLIDS, crowd, crowdColors, crab, props, breaks, bits, toys, putter } from './golf-things.js';
import { launcher, jet, stack, voice } from '../launch.js';

export const look = {
  background: 0x8fd4ee, env: 0.42, sunDir: [-0.5, 0.84, 0.2], hemi: [0xd8f0ff, 0xf0d8a8, 0.56], sun: [0xffefcc, 2.55],
  // Small clouds going over
  shade: `float cl = smoothstep(.56, .72, texture2D(uNoise, w.xz * .0011 + uTime * vec2(.0032, .0012)).r); c *= mix(vec3(1.05,1.02,.97), vec3(.7,.77,.9), cl * .7);`,
};

import map0 from '../maps/golf.js';
const DECK = -0.4, SAND = -15, HOP = map0.ground.find((q) => q.holes).holes[0];
const walls = wallsOf((L) => ({
  straight: [[S(rbox(L, 1.9, 1.7, 0.4, 3), WHITE, 0, 0.95, 0), S(rbox(L, 0.5, 1.9, 0.2, 2), PINK, 0, 1.7, 0)], [S(rbox(L, 1.9, 1.7, 0.4, 3), WHITE, 0, 0.95, 0), S(rbox(L, 0.5, 1.9, 0.2, 2), PINK, 0, 1.7, 0)]],
  bend: range(6, (k) => S(rbox(L / 6 + 0.02, 2, 1.8, 0.3, 3), k % 2 ? RED : WHITE, (k - 2.5) * (L / 6), 1, 0)),
  air: [S(rod(0.55, L, 0.55, 14).rotateZ(HALF), WHITE, 0, 2.2, 0), S(rod(0.36, L, 0.36, 10).rotateZ(HALF), WHITE, 0, 1, 0), S(rod(0.45, 2.4, 0.45, 12), TEAL, 0, 1.1, 0), S(ball(0.7, 12, 9), YEL, 0, 2.5, 0)],
}));

export async function build(ctx) {
  const { T, map, uniforms, touch } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 61, walls, road: { dark: [0.02, 0.06, 0.2], light: [0.035, 0.1, 0.3], stitch: [0.95, 0.95, 0.9], ribbon: [0.9, 0.2, 0.4] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);

  /* ---------- The terrace ---------- */
  const bunker = map.ground.find((q) => q.field), P3 = bunker.path.map(([x, , z]) => [x, z]), B = bunker.path, inSand = `float bd = min(seg(p, vec2(${B[0][0]}.,${B[0][1]}.), vec2(${B[1][0]}.,${B[1][1]}.)), seg(p, vec2(${B[1][0]}.,${B[1][1]}.), vec2(${B[2][0]}.,${B[2][1]}.))) - ${bunker.r + 3}. + (n(p * .012).r - .5) * 13.;`; void P3;
  // Mown stripes and daisies, then sand with rake marks where the bunker is
  const turf = `vec4 a = n(p * .009), b = n(p * .09), c = n(p * .55); vec2 q = p / 22.; float sq = smoothstep(-.12, .12, sin(q.x * 3.1416)) * 2. - 1., sr = smoothstep(-.12, .12, sin(q.y * 3.1416)) * 2. - 1.; col = mix(vec3(.065,.27,.07), vec3(.09,.335,.09), .5 + .5 * sq * sr) * (.78 + a.r * .34 + b.g * .16); col *= 1. + (c.r - .5) * .5 * show; rough = .95; gH = (c.g * .55 + b.r * .3) * show;
    vec2 g = floor(p / 5.), o = p - (g + .25 + .5 * vec2(h(g), h(g + 7.3))) * 5.; float day = step(.9, h(g + 3.1)) * smoothstep(.5, .75, a.g + .1), r = length(o), an = atan(o.y, o.x); col = mix(col, vec3(.95), day * smoothstep(.62, .5, r + .14 * sin(an * 7.)) * show); col = mix(col, vec3(.95,.65,.05), day * smoothstep(.24, .18, r) * show);
    ${inSand} float sandy = smoothstep(.8, -.4, bd), lip = smoothstep(4.5, .5, abs(bd - 1.5)); col *= 1. - lip * .22 * (1. - sandy); vec3 sc = mix(vec3(.6,.42,.22), vec3(.74,.56,.32), n(p * .02).g) * (.92 + c.b * .18); float rk = sin(bd * 2.3 + soft(p * .004).r * 12.); sc *= 1. + rk * .07 * show; col = mix(col, sc, sandy); gH = mix(gH, rk * .22 * show + c.r * .25 * show, sandy); rough = .95;`;
  const L = [[-156, -312], [176, -312], [176, 182], [-112, 182], [-112, 10], [-156, 10]]; stage.plate(L, DECK, turf, { holes: [HOP], thick: 16.5, body: { c: (x, y) => (y > -3 ? 0xffffff : y > -6 ? 0x7fd8e0 : 0xf2ece0), r: 0.7 }, env: 0.22 });
  land(stage, [-156, -226, -40, -34], touch ? 4 : 2.5, turf, { env: 0.22 }, -0.36);
  // White railings with bunting, all round the edge
  const rail = [], bunt = [], flagsC = [0xff7fae, 0xffc928, 0x2fc4b8, 0xffffff, 0x2f7fe0, 0xe8382f], gate = (x, z) => T.gap && range(T.n, (i) => i).some((i) => Math.abs(T.x[i] - x) < 17 && Math.abs(T.z[i] - z) < 17); L.forEach(([x0, z0], k) => { const [x1, z1] = L[(k + 1) % L.length], d = Math.hypot(x1 - x0, z1 - z0), n = Math.round(d / 14), turn = -Math.atan2(z1 - z0, x1 - x0); rail.push(S(rbox(d + 1.6, 1.5, 1.8, 0.5, 3), TEAL, (x0 + x1) / 2, DECK - 0.72, (z0 + z1) / 2, 0, turn), S(rbox(d + 0.6, 1.2, 0.8, 0.3, 2), PINK, (x0 + x1) / 2, DECK - 6, (z0 + z1) / 2, 0, turn)); for (let j = 0; j < n; j++) { const f = (j + 0.5) / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; if (gate(x, z)) continue; rail.push(S(rbox(d / n - 0.1, 0.7, 0.7, 0.2, 2), WHITE, x, 4.4, z, 0, turn), S(rbox(d / n - 0.1, 0.5, 0.5, 0.2, 1), WHITE, x, 2.2, z, 0, turn), S(rod(0.6, 6, 0.6, 12), WHITE, x0 + (x1 - x0) * (j / n), 2.5, z0 + (z1 - z0) * (j / n)), S(ball(0.9, 12, 9), YEL, x0 + (x1 - x0) * (j / n), 5.9, z0 + (z1 - z0) * (j / n))); range(5, (q) => bunt.push(S(slab([[-1.1, 0], [1.1, 0], [0, -2.2]], 0.16, 0.04, 1), { c: flagsC[(j * 5 + q) % 6], r: 0.8 }, x + (x1 - x0) / d * (q - 2) * 2.7, 5.6 - (1 - ((q - 2) / 2.5) ** 2) * 1.1, z + (z1 - z0) / d * (q - 2) * 2.7, 0, turn))); } }); stage.add(rail); stage.add(bunt, { cast: false });

  /* ---------- Beach and sea ---------- */
  stage.sheet([-900, -760, 900, 900], SAND - 0.02, `vec2 e = max(abs(p - vec2(-6., -10.)) - vec2(236., 316.), 0.); float d = length(e) - 34. + (n(p * .0035).r - .5) * 60.; float wave = sin(uTime * .55 + n(p * .002).g * 6.) * 5.; float sea = d - wave;
    vec4 a = n(p * .012), b = n(p * .11), c = n(p * .6); vec3 s = mix(vec3(.58,.42,.23), vec3(.74,.57,.34), a.r) * (.88 + b.g * .16 + c.r * .1 * show); float rip = sin(p.x * .3 + p.y * .75 + soft(p * .0022).g * 22.) * .5 + .5; s *= 1. - rip * .07 * show; float wet = smoothstep(-16., -2., d); s = mix(s, s * vec3(.55,.52,.5), wet); gH = (rip * .25 + c.g * .3 + b.r * .3) * show * (1. - wet * .7); rough = mix(.95, .35, wet);
    float deep = smoothstep(0., 170., sea); vec2 w1 = p * .02 + uTime * vec2(.02, .013), w2 = p * .033 - uTime * vec2(.017, -.011); float ca = pow(1. - abs(n(w1 * .5).r - n(w2 * .5).g), 9.); vec3 water = mix(vec3(.16,.62,.6), vec3(.02,.24,.44), deep) + ca * .22 * (1. - deep * .7);
    float under = smoothstep(-.6, .8, sea), foam = smoothstep(2.6, 0., abs(sea - .6) - b.r * 1.8) + smoothstep(1.4, .1, abs(sin(sea * .11 - uTime * .55 + a.b * 3.)) * 9. - b.g * 1.5) * smoothstep(60., 8., sea) * .55; col = mix(s, mix(mix(s, water, .72), water, smoothstep(0., 26., sea)), under); col = mix(col, vec3(.93,.96,.95), clamp(foam * under, 0., 1.)); rough = mix(rough, .12, under * (1. - clamp(foam, 0., 1.))); gH = mix(gH, (n(w1).b + n(w2).r) * 1.1, under);`, { env: 0.45 });
  stage.litter([0xffe6d4, 0xffffff, 0xffc4c4, 0xf2d2a0], 260, [0.35, 0.9], { box: [-250, -50, 200, 310], y: SAND, on: (x, z) => !(x > -114 && z < 194) && !(x > -158 && z < 12), geo: new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, HALF).scale(1, 0.6, 1) });
  // Pond
  { const [x, z, r] = HOP; stage.sheet([x - r - 1, z - r - 1, x + r + 1, z + r + 1], -3.4, `float d = length(p - vec2(${x}., ${z}.)); vec2 w1 = p * .03 + uTime * vec2(.02,.012), w2 = p * .05 - uTime * vec2(.015,-.01); float ca = pow(1. - abs(n(w1 * .6).r - n(w2 * .6).g), 10.); col = mix(vec3(.02,.34,.42), vec3(.1,.62,.62), smoothstep(5., 18., d)) + ca * .3; float f = smoothstep(1.2, .2, abs(d - 16.2 - n(p * .06).r * 1.4 - sin(uTime * .8) * .3)); col = mix(col, vec3(.95), f * .7); rough = .08; gH = (n(w1).b + n(w2).r) * .9;`, { env: 0.8 });
    stage.add([S(ring(r + 0.8, 1.3, 70, 10).rotateX(HALF), { c: 0xe6dcc8, r: 0.8, g: 'sugar' }, x, 0, z), ...range(5, (k) => S(rod(3 + (k % 2), 0.3, 3 + (k % 2), 22), { c: 0x3f9a4a, r: 0.5, g: 'leaf' }, x + Math.cos(k * 1.9 + 0.5) * (8 + (k % 3) * 2), -3.2, z + Math.sin(k * 1.9 + 0.5) * (8 + (k % 3) * 2))), ...range(3, (k) => S(ball(1.4, 14, 9).scale(1, 0.7, 1), PINK, x + Math.cos(k * 3.8 + 0.5) * 9, -2.4, z + Math.sin(k * 3.8 + 0.5) * 9))]); }
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS);

  /* ---------- Big air ---------- */
  launcher(stage, 3, (f) => { const LAVA = { c: 0xff5a12, r: 0.4, e: 1.5 }, ROCK = { c: 0x7a4a3c, r: 0.95, g: 'sugar' }, draw = jet(stage, { look: LAVA, base: { c: 0x5a3a30, r: 0.8 }, high: 22, sides: [-16, 16], r: 2, idle: 0.07, at: 6 })(f); for (const s of [-1, 1]) stage.add([S(curvy([[7, 0], [5.4, 3], [3.7, 7], [3, 9.4], [2.4, 9.6], [2, 8.4], [0.1, 8.2]], 30, 40), ROCK, s * 16, -0.3, 6), S(rod(2.2, 0.4, 2.2, 24), LAVA, s * 16, 8.4, 6), ...range(6, (k) => S(tube(range(5, (j) => { const q = j / 4, R = 3 + q * 4.2, a = k * 1.05 + Math.sin(q * 4 + k) * 0.16; return [Math.cos(a) * R, 9 - q * 9.2, Math.sin(a) * R]; }), 0.42, 14, 6), LAVA, s * 16, 0, 6))], { parent: f }); return draw; },
    (e, { sound, near, pan, burst, race, shake, mine }) => { burst('spark', { ...e, y: e.y + 3 }, 20, 15, 9); if (race) { sound.one('volcano', 0.85 * near, pan, 1); if (mine) shake(1); } });
  launcher(stage, 23, (f) => { // a whale under the sand, with his spout through the road
    const draw = jet(stage, { look: { c: 0xbfeeff, r: 0.1, e: 0.35 }, base: { c: 0x2f6fb0, r: 0.35 }, high: 24, sides: [], r: 2.6, at: 6 })(f), SKIN = { c: 0x2f7fd0, r: 0.3 }, tail = new THREE.Group(); f.add(tail); tail.position.set(22, 1, 14);
    stage.add([S(ball(1, 40, 26).scale(13, 9, 17), SKIN, -21, 0, 4), S(ball(1, 34, 20).scale(12.4, 5, 16.4), { c: 0xf2f4ee, r: 0.5 }, -21, -1.6, 5), ...[-1, 1].flatMap((s) => [S(ball(1.7, 18, 13), { c: 0xffffff, r: 0.2 }, -21 + s * 7.4, 4.6, 15.4), S(ball(0.9, 14, 10), { c: 0x14202c, r: 0.08 }, -21 + s * 7.6, 4.8, 16.7)]), S(tube([[-28, 1.6, 20], [-21, -0.2, 22.2], [-14, 1.6, 20]], 0.45, 24, 8), { c: 0x1a4a7a, r: 0.5 }), S(ball(1, 20, 12).scale(6, 0.9, 3), SKIN, -9.6, 0.6, 12, 0, 0.5)], { parent: f });
    stage.add([S(tube([[0, -3, 4], [0, 5, 1.5], [0, 11, 0]], 2.4, 24, 14), SKIN), ...[-1, 1].map((s) => S(ball(1, 22, 14).scale(6, 1.1, 2.8), SKIN, s * 4.6, 12.6, 0, 0, s * 0.35, s * 0.42))], { parent: tail });
    const all = (k, t, dt) => { draw(k, t, dt); tail.rotation.z = Math.sin(t * 1.3) * 0.12; tail.rotation.x = -Math.max(0, k) * 0.5; }; all.always = true; return all;
  }, (e, { sound, near, pan, burst, race, shake, mine }) => { burst('drop', { ...e, y: e.y + 2 }, 26, 16, 7); if (race) { sound.one('spout', 0.85 * near, pan, 1); if (mine) shake(0.8); } });
  stack(stage, 4, 8, { high: 5, long: 16, wide: 30, slack: 3, looks: [{ c: 0xd8a878, r: 0.95, g: 'sugar' }, { c: 0xc49064, r: 0.95, g: 'sugar' }, { c: 0xe2ba8c, r: 0.95, g: 'sugar' }], layer: (w, h, d, look, k) => [S(rbox(w, h - 0.02, d, 1.1, 3), look), ...(k % 2 ? [S(ball(1, 14, 9).scale(3, 1.1, 3.4), { c: 0x5fc46a, r: 1, g: 'fur' }, (k % 4 > 1 ? 1 : -1) * w * 0.5, h * 0.32, (k % 3 - 1) * d * 0.3)] : [])] });

  /* ---------- Through things ---------- */
  const of = (k) => T.covers.find((C) => C.kind === k), shark = of('shark'), GREY = { c: 0x4f86c6, r: 0.35 }, BELLY = { c: 0xeaf2f6, r: 0.4 };
  stage.covers({
    shark: (C) => tunnel(T, C, { w: 13.2, h: 11.6, t: 2.4, look: GREY, lining: 0xd8405c, seg: 37 }),
  });
  { // The shark's head, up through the grass
    const h = frameAt(T, shark.from), tooth = (a, y, rx, rz, up) => S(new THREE.ConeGeometry(1.5, 4.4, 4).rotateX(up ? 0 : Math.PI), { c: 0xffffff, r: 0.3 }, Math.cos(a) * rx, y, Math.sin(a) * rz); h.scale.z = 0.62; stage.group.add(h); // the rest of it is under the grass
    stage.add([S(new THREE.SphereGeometry(1, 40, 18, 0, TAU, 0, HALF).scale(17.4, 9.4, 19), GREY, 0, 10.2, 0), S(rod(16.6, 0.8, 16.6, 40).scale(1, 1, 1.08), { c: 0xd8405c, r: 0.5 }, 0, 10.1, 0), S(new THREE.TorusGeometry(16.6, 1, 10, 40, Math.PI).rotateX(HALF).scale(1, 1, 1.1), BELLY, 0, 10, 0), ...range(11, (k) => tooth(((k + 0.5) / 11) * Math.PI, 8, 15.8, 17.2)), ...[-1, 1].flatMap((s) => [S(ball(3.1, 26, 18), WHITE, s * 11.6, 15.6, 9.4), S(ball(1.7, 18, 12), { c: 0x14161c, r: 0.1 }, s * 12.8, 16.2, 11.4), S(rbox(5.6, 1.6, 7, 0.7, 3), { c: 0x3a6aa4, r: 0.4 }, s * 11.8, 18.6, 9.6, 0.2, 0, -s * 0.35), S(ball(0.7, 10, 8), { c: 0x2a4a78, r: 0.4 }, s * 3.4, 17, 14.4), S(rbox(3.4, 4, 17, 1.4, 4), BELLY, s * 14.8, 1.4, 6), ...range(4, (k) => S(new THREE.ConeGeometry(1.3, 3.6, 4), { c: 0xffffff, r: 0.3 }, s * 14.6, 4.6, k * 4 - 0.6))])], { parent: h });
  }
  { // The lighthouse, on its rock beside the road
    const X = 156, Z = -196, f = new THREE.Group(); f.position.set(X, DECK - 14.6, Z); stage.group.add(f); const band = (y0, y1, r0, r1, look) => S(rod(r0, y1 - y0, r1, 44), look, 0, (y0 + y1) / 2, 0), R = (y) => 13 - (y - 19) * 0.13;
    stage.add([S(lathe([[0, 19], [17, 19], [17.4, 18.6], [17.4, 17], [17, 16.6], [0, 16.6]], 48), { c: 0x3a6fb0, r: 0.5 }), ...range(5, (k) => band(19 + k * 8, 27 + k * 8, R(19 + k * 8), R(27 + k * 8), k % 2 ? WHITE : RED)), S(lathe([[0, 60.4], [10.6, 60.4], [10.8, 60], [10.6, 59], [0, 59]], 44), WHITE), S(ring(10.2, 0.4, 44, 8).rotateX(HALF), WHITE, 0, 63.4, 0), ...range(12, (k) => S(rod(0.25, 3.4, 0.25, 6), WHITE, Math.cos((k / 12) * TAU) * 10.2, 61.8, Math.sin((k / 12) * TAU) * 10.2)), S(rod(5.4, 7, 5.4, 26), { c: 0xffe9a0, r: 0.1, e: 1.4 }, 0, 63.6, 0), ...range(8, (k) => S(rod(0.35, 7.4, 0.35, 8), WHITE, Math.cos((k / 8) * TAU) * 5.6, 63.6, Math.sin((k / 8) * TAU) * 5.6)), S(new THREE.ConeGeometry(7.4, 6, 30), RED, 0, 70, 0), S(ball(1.1, 12, 9), YEL, 0, 73.4, 0), ...range(3, (k) => S(rbox(3, 4.4, 1, 0.9, 3), { c: 0x2a4a78, r: 0.4 }, 0, 26 + k * 12, R(26 + k * 12) + 0.1)), ...range(16, (k) => { const a = (k / 16) * TAU, q = 21 + (k % 3) * 1.6; return S(new THREE.IcosahedronGeometry(3 + (k % 3), 1), { c: k % 2 ? 0x9a948c : 0xb0a89c, r: 0.9, g: 'sugar' }, Math.cos(a) * q * 0.86, 15.6, Math.sin(a) * q * 0.86); })], { parent: f });
  }
  // The pier
  { const Q = map.roofs[0], y = -0.6; stage.add([...range(Math.floor(Q.d / 3.1), (k) => S(rbox(Q.w, 0.9, 2.9, 0.2, 1), { c: k % 3 ? 0xd2a56c : 0xbf9058, r: 0.8, g: 'wood' }, Q.x, y, Q.z - Q.d / 2 + (k + 0.5) * 3.1)), ...[-1, 1].flatMap((s) => [S(rbox(1.6, 2.4, Q.d, 0.4, 2), WOOD, Q.x + s * (Q.w / 2 - 4), y - 1.6, Q.z), S(rbox(0.9, 0.9, Q.d - 1, 0.3, 2), WHITE, Q.x + s * (Q.w / 2 - 1), 5, Q.z), ...range(9, (k) => S(rod(0.7, 6.4, 0.7, 12), WHITE, Q.x + s * (Q.w / 2 - 1), 2.4, Q.z - Q.d / 2 + 6 + k * 17)), ...range(5, (k) => [S(rod(0.5, 13, 0.5, 10), { c: 0x2a5a8a, r: 0.4 }, Q.x + s * (Q.w / 2 - 3), 6, Q.z - 60 + k * 30), S(ball(1.7, 16, 12), { c: 0xfff0c0, r: 0.2, e: 0.6 }, Q.x + s * (Q.w / 2 - 3), 13.4, Q.z - 60 + k * 30)]).flat()]), ...range(4, (k) => [-1, 1].map((s) => S(rbox(9, 1, 3, 0.4, 2), TEAL, Q.x + s * 5, 2.4, Q.z - 50 + k * 34))).flat(), ...[-10, 10].map((x) => S(rod(2.4, 22, 2.4, 18), WOOD, Q.x + x, -10, Q.z + 60))]); }
  // The windmill: everything but the sails
  const mill = (f) => { const wall = { c: 0xfbf6ea, r: 0.7 }, o = 24, half = (s) => slab([[6.3, -15.2], [15.2, -6.3], [15.2, 6.3], [6.3, 15.2]].map(([x, y]) => [x * s, y * s]), 13, 0.3, 2).rotateX(-HALF), oct = (r, h, r2) => new THREE.CylinderGeometry(r2, r, h, 8).rotateY(Math.PI / 8);
    stage.add([...[-1, 1].map((s) => S(half(s), wall, 0, 6, -o)), S(oct(16.7, 3, 16.7), TEAL, 0, 13.6, -o), S(oct(16.2, 20, 11.6), wall, 0, 25, -o), S(oct(13.4, 2, 13.4), PINK, 0, 35.4, -o), S(new THREE.ConeGeometry(14, 13, 8).rotateY(Math.PI / 8), RED, 0, 42.6, -o), S(ball(1.4, 14, 10), YEL, 0, 49.6, -o), ...[-1, 1].flatMap((s) => [S(rbox(1.6, 12.6, 2.4, 0.5, 2), PINK, s * 6.9, 6, -o + 15.4), S(rbox(3.4, 4.6, 1, 0.8, 3), { c: 0x3a6fb0, r: 0.3 }, s * 6.4, 23, -o + 13), S(rbox(4.6, 1, 2.2, 0.3, 2), PINK, s * 6.4, 20.2, -o + 13.6)]), S(rbox(16, 1.8, 2.6, 0.6, 3), PINK, 0, 12.6, -o + 15.4), S(rod(2, 14, 2, 20).rotateX(HALF), WOOD, 0, 26, -o + 16)], { parent: f }); };
  if (!T.branches.some((q) => /Windmill/.test(q.name || ''))) { const f = new THREE.Group(); f.position.set(41, 0, -110); stage.group.add(f); mill(f); }

  /* ---------- Machines ---------- */
  let t = 0; const machines = {
    sails: (H) => { const f = frameAt(T, H.i), spin = new THREE.Group(), red = new THREE.MeshBasicMaterial(); stage.group.add(f); mill(f); f.add(spin); spin.position.set(0, 26, 0.6); stage.add([S(rod(2.8, 3, 2.8, 24).rotateX(HALF), YEL, 0, 0, 0), ...range(4, (k) => { const parts = [S(rbox(1, 23, 0.9, 0.3, 2), WOOD, 0, -12.6, 0), S(rbox(5.4, 17, 0.4, 0.2, 1), k % 2 ? { c: 0xffffff, r: 0.8 } : { c: 0xff7fae, r: 0.8 }, 2.9, -15, 0), ...range(5, (j) => S(rbox(6, 0.6, 0.9, 0.2, 1), WOOD, 2.8, -7 - j * 4.1, 0)), S(rbox(0.6, 17, 0.9, 0.2, 1), WOOD, 5.7, -15, 0)]; return parts.map((g) => g.rotateZ(k * HALF)); }).flat()], { parent: spin }); const lamp = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), red); m.position.set(s * 9.4, 9.4, -7.4); f.add(m); return m; }); void lamp; return () => { const D = H.D, a = (((H.t - D.secs / 2) / D.period) * HALF); spin.rotation.z = a; const bad = H.on && Math.abs(H.lat) < 7.5; red.color.setRGB(...(bad ? [5, 0.4, 0.2] : [0.3, 4, 0.8])); }; },
    putt: (H) => { const g = rolls(() => S(ball(H.r, 40, 28), GOLF).clone && new THREE.Mesh(S(ball(H.r, 40, 28), GOLF), stage.kit))(H, stage), f = frameAt(T, H.i, H.D.side * (H.D.from + 3.6)), arm = new THREE.Group(), s = H.D.side; const gy = T.lay(f.position.x, f.position.z); f.position.y = (gy > -900 ? gy : 0) + 27; f.add(arm); stage.group.add(f); stage.add(putter().map((q) => (s < 0 ? q.rotateY(Math.PI) : q)), { parent: arm }); return (dt) => { g(dt); const P = H.D.period, q = H.t % P, back = Math.max(0, 1 - (P - q) / 0.9); arm.rotation.z = s * (q < 0.5 ? -0.34 * Math.sin((q / 0.5) * Math.PI * 0.9) : back < 0.9 ? 0.55 * Math.sin((back / 0.9) * HALF) : 0.55 * (1 - (back - 0.9) / 0.1)); }; },
    giant: (H) => { const roll = rolls(() => { const m = new THREE.Mesh(S(ball(H.r, 56, 40), GOLF), stage.kit); m.castShadow = true; return m; })(H, stage); return (dt) => { still.visible = !H.on; roll(dt); }; },
  };
  // The giant ball waits on its tee beside the first straight
  const still = new THREE.Mesh(S(ball(7, 56, 40), GOLF), stage.kit); still.castShadow = true; still.position.set(64, 14.4, 104); stage.show(still); stage.add([S(lathe([[0, 0], [1, 0], [1.4, 4], [5.4, 7.4], [5.2, 8.2], [0, 7.6]], 34), BLUE, 64, 0, 104), S(rod(9, 1, 9, 40), WHITE, 64, 0, 104)]);
  void along; void pill; void tube; void poster; void STEEL; void lathe;
  voice(stage, T.jumps.find((J) => J.spring && J.lip >= T.n), (sound, near, pan) => { sound.one('splash', 0.5 * near, pan, 1.1); sound.one('whoosh', 0.35 * near, pan, 1.2); });
  return stage.scene({
    party, machines, models: { post: 0xffffff, props, breaks, bits, toys, herds: { crab: [crab, 0.6] }, crowd, crowdColors },
    update(dt) { t += dt; },
  });
}

// The start lights are three golf balls on a scoreboard
const partySpec = () => ({
  tall: 13.8, idle: [0.92, 0.92, 0.86], dark: [0.16, 0.16, 0.15], lamp: { r: 2.1, gap: 7.8, y: 0.9, z: 1.1, flat: 0.8 }, stick: { c: 0xffffff, r: 0.4 },
  board: () => [S(rbox(29.6, 8.6, 1.8, 0.9, 4), PINK, 0, 0, -0.3), S(rbox(27.6, 6.9, 2, 0.6, 3), WHITE, 0, 0, -0.2), ...[-1, 0, 1].flatMap((k) => [S(rod(2.7, 0.5, 2.7, 34).rotateX(HALF), TEAL, k * 7.8, 0.9, 0.8), S(ring(2.6, 0.34, 34, 8), YEL, k * 7.8, 0.9, 1.05)])],
  sign: { text: 'Crazy golf', w: 24, h: 2.2, y: -2.2, z: 0.86, bg: '#d8d2c2', ink: '#d0221c', size: 0.98 },
  legs: (h) => [...range(6, (k) => S(rod(1.1, (h + 1) / 6 + 0.02, 1.1, 22), k % 2 ? WHITE : RED, 0, ((k + 0.5) * (h + 1)) / 6, 0)), S(rod(2.6, 1.4, 2.2, 28), TEAL, 0, 0.7, 0), S(ball(1.7, 20, 14), YEL, 0, h + 1.8, 0)],
  foot: (n) => [S(rod(2, 1.2, 1.7, 26), n % 2 ? TEAL : PINK, 0, 0.6, 0), S(ball(1, 16, 12), GOLF, 1.6, 1, 1)], flag: ['#e8382f', '#ffffff'],
  popper: (n) => [S(lathe([[0, 0], [2.3, 0], [3, 6], [2.7, 6], [2.1, 0.6], [0, 0.6]], 36), n ? YEL : TEAL), S(ring(2.95, 0.3, 36, 8).rotateX(HALF), WHITE, 0, 6, 0)],
  bottle: (n) => [S(lathe([[0, 0], [2.2, 0], [2.4, 0.4], [2.4, 1.95], [2.4, 2.05], [2.4, 6.55], [2.4, 6.65], [2.3, 7.6], [1.1, 9.6], [0.9, 11.4], [0, 11.4]], 36), { c: (x, y) => (y > 2 && y < 6.6 ? 0xffffff : n ? 0xff8a2a : 0x2fae8a), r: 0.12 }), S(rod(1.05, 0.8, 1.05, 18), YEL, 0, 11.8, 0)],
  cup: () => [S(rod(4, 2, 3.6, 34), TEAL, 0, 1, 0), S(rod(3, 1.6, 2.8, 30), WHITE, 0, 2.8, 0), S(lathe([[0, 0], [2.6, 0], [2.4, 0.6], [0.8, 1.4], [0.7, 3], [2.6, 4.2], [3.6, 7.6], [3.2, 7.6], [2.2, 4.8], [0, 4]], 40), { c: 0xf0bc48, m: 0.95, r: 0.16 }, 0, 3.6, 0), S(ball(2, 24, 18), GOLF, 0, 10.8, 0), ...[-1, 1].map((s) => S(ring(1.7, 0.35, 24, 8), { c: 0xf0bc48, m: 0.95, r: 0.16 }, s * 3.6, 9, 0))], up: [6.4, 12.6, 13.6],
});
