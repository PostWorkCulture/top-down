// Draws the Music room: a stage at show time, with spotlights roaming, a road that is a keyboard, and a turntable to ride.
import * as THREE from 'three';
import { shape as S, picture, range, rbox, ball, rod, ring, lathe, tube, slab, grid, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, tunnel, vault, plank, under, along, poster, text, belt, surface, frameAt } from '../stage-kit.js';
import { BRASS, CHROME, BLACK, TOLEX, WOOD, IVORY, GOLD, RED, KINDS, SOLIDS, cymbal, crowd, crowdColors, quaver, props, breaks, bits } from './music-things.js';
import { launcher, pad, stack, hoop } from '../launch.js';
import { GLOW } from '../light.js';

export const look = {
  background: 0x0b0716, exposure: 1.43, mood: 'lamp', env: 0.5, sunDir: [0.3, 0.92, 0.16], hemi: [0x9a8cff, 0x3a2050, 0.7], sun: [0xffe6d0, 2.5],
  uniforms: { uLead: { value: new THREE.Vector3(0, 0, -9999) }, uBall: { value: new THREE.Vector4(0, 0, 0, 0) }, uBeat: { value: 0 } }, head: 'uniform vec3 uLead; uniform vec4 uBall; uniform float uBeat;',
  // Four coloured spotlights wander over the stage, a white one follows whoever is winning, and the mirror ball throws dots
  shade: `vec3 L = vec3(.66,.6,.86); for (int i = 0; i < 4; i++) { float f = float(i); vec2 q = vec2(sin(uTime * (.23 + f * .05) + f * 2.1) * 130., -40. + cos(uTime * (.19 + f * .04) + f * 1.3) * 190.); vec3 k = i == 0 ? vec3(.95,.12,.62) : i == 1 ? vec3(.1,.5,1.05) : i == 2 ? vec3(.5,.2,1.05) : vec3(.05,.8,.62); L += k * smoothstep(46., 14., length(w.xz - q)) * (.8 + uBeat * .35); }
    L += vec3(.62,.58,.5) * smoothstep(15., 11.5, length(w.xz - uLead.xz)); vec2 b = w.xz - uBall.xy; float r = length(b); if (r < 74.) { vec2 g = vec2(atan(b.y, b.x) * 4.775 + uBall.z, r * .15); vec2 e = fract(g) - .5; L += vec3(.8,.85,1.) * smoothstep(.24, .12, length(e * vec2(1., 1.1))) * smoothstep(74., 40., r) * smoothstep(3., 12., r); } c *= L;`,
};

const TOP = -0.4, RUG = -24, FLOOR = -112;
const walls = wallsOf((L) => {
  const lamp = (c) => [S(rod(0.78, L - 1.1, 0.78, 16).rotateZ(HALF), { c, r: 0.3, e: GLOW.sign }, 0, 1, 0), ...[-1, 1].map((s) => S(rod(1.02, 0.7, 1.02, 16).rotateZ(HALF), CHROME, s * (L / 2 - 0.42), 1, 0)), S(rbox(L - 0.4, 0.5, 1.7, 0.2, 1), BLACK, 0, 0.2, 0)];
  return { straight: [lamp(0x18a8d8)], bend: [...range(4, (k) => S(rbox(L / 4 - 0.08, 1.5, 2.1, 0.3, 2), IVORY, (k - 1.5) * (L / 4), 0.76, 0)), ...range(3, (k) => S(rbox(L / 8, 0.9, 1.3, 0.24, 2), BLACK, (k - 1) * (L / 4), 1.85, 0.4))], air: [S(rod(0.42, L, 0.42, 12).rotateZ(HALF), CHROME, 0, 2, 0), S(rod(0.42, L, 0.42, 12).rotateZ(HALF), CHROME, 0, 0.6, 0), S(rod(0.3, 1.9, 0.3, 8), CHROME, 0, 1.3, 0, 0, 0, 0.6)] };
});

const hue = 'vec3 hue(float t) { return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }';
// Giant piano keys laid across the road. Each one lights up in its own colour when somebody drives over it
function keyboard(stage, H) {
  const { T } = stage, I = [...H.at].filter(([i]) => i < T.n), W = 9.3, p = [], at = [], idx = [], glow = new THREE.DataTexture(H.glow, H.count, 1, THREE.RedFormat, THREE.FloatType); glow.needsUpdate = true;
  I.forEach(([i, k], q) => { for (const s of [-1, 1]) { p.push(T.x[i] + T.nx[i] * W * s, T.y[i] + 0.1, T.z[i] + T.nz[i] * W * s); at.push(s * W, q / H.D.size); } if (q) { const b = q * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } void k; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]]; g.setIndex(idx); g.computeVertexNormals(); }
  const size = H.D.size.toFixed(1), m = new THREE.Mesh(g, surface(stage.noise, stage.uniforms, `float s = vAt.y, k = floor(s), f = fract(s), lit = texture2D(uGlow, vec2((k + .5) / ${H.count.toFixed(1)}, .5)).r; vec4 a = n(vAt * vec2(.05, .3)); float e = min(f, 1. - f) * ${size}, side = 9.3 - abs(vAt.x); float gap = smoothstep(.1, .24, min(e, side));
    col = vec3(.66,.64,.58) * (.94 + a.r * .1); rough = .14; gH = smoothstep(.1, .7, min(e, side)) * .5 - lit * .3; col = mix(col, hue(k * .083) * .8, lit * .8); glow = hue(k * .083) * lit * lit * .75;
    // The black ones sit over the joins, in twos and threes
    float j = floor(s + .5), o = mod(j, 7.), has = step(.5, abs(o - 0.)) * step(.5, abs(o - 3.)); float dz = abs(s - j) * ${size}, dx = vAt.x - 1.2; float bk = has * step(.5, s) * smoothstep(1.62, 1.5, dz) * smoothstep(-.06, .06, dx); float rim = smoothstep(1.55, 1.1, dz) * smoothstep(0., .5, dx);
    col = mix(col * gap, vec3(.016,.016,.02) + rim * .012, bk); rough = mix(rough, .1, bk); gH = mix(gH, 1. + rim * .5, bk); glow *= 1. - bk; glow += bk * hue(k * .083) * lit * .12;`, { at: true, head: 'uniform sampler2D uGlow; ' + hue, extra: { uGlow: { value: glow } }, env: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.receiveShadow = true; stage.group.add(m); return () => { glow.needsUpdate = true; };
}

export async function build(ctx) {
  const { T, map, uniforms, touch } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 91, walls, road: { dark: [0.02, 0.018, 0.032], light: [0.05, 0.045, 0.075], stitch: [0.3, 0.9, 0.95], ribbon: [0.45, 0.02, 0.24] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit); const U = look.uniforms;

  /* ---------- Stage, rug and hall ---------- */
  const [x0, z0, x1, z1] = map.table;
  stage.sheet(map.table, TOP, `float w = 11., k = floor(p.x / w), off = h(k) * 60.; vec4 a = n(vec2(p.x * .05 + k * .37, p.y * .004)), b = n(vec2(p.x * .22, p.y * .012 + k)), c = n(p * .06); float end = floor((p.y + off) / 74.); float t = h(vec2(k, end)); col = mix(vec3(.05,.036,.08), vec3(.105,.075,.15), t * .5 + a.r * .35 + b.g * .2); rough = .2 + c.r * .16; float gx = (.5 - abs(fract(p.x / w) - .5)) * w, gz = (.5 - abs(fract((p.y + off) / 74.) - .5)) * 74.; float gap = smoothstep(.22, .05, min(gx, gz)); col *= 1. - gap * .7; gH = b.g * .03 * show - gap * .35;
    vec2 q = abs(p - vec2(${(x0 + x1) / 2}., ${(z0 + z1) / 2}.)) - vec2(${(x1 - x0) / 2 - 7}., ${(z1 - z0) / 2 - 7}.); float box = max(q.x, q.y), led = line(box, .55); glow = mix(vec3(.1,.7,1.), vec3(1.,.1,.6), .5 + .5 * sin((p.x + p.y) * .04 + uTime * 1.6)) * led * 1.3;
    float tape = step(h(floor(p / 60.) + 3.), .5) * (line(max(abs(fract(p.x / 60.) - .5) * 60. - 2.6, abs(fract(p.y / 60.) - .5) * 60. - .4), .4)); col = mix(col, vec3(.7,.68,.2), tape * .6);`, { body: BLACK, thick: 18, edge: 2.4, env: 0.55 });
  const rg = map.ground[0].box, [rw, rd, rx, rz] = [(rg[2] - rg[0]) / 2, (rg[3] - rg[1]) / 2, (rg[0] + rg[2]) / 2, (rg[1] + rg[3]) / 2];
  stage.sheet(rg, RUG - 0.02, `vec2 q = p - vec2(${rx.toFixed(1)}, ${rz.toFixed(1)}), e = vec2(${rw.toFixed(1)}, ${rd.toFixed(1)}) - abs(q); float d = min(e.x, e.y); vec4 a = n(p * .02), b = n(p * vec2(.9, .5)); vec3 red = vec3(.2,.03,.055), navy = vec3(.12,.022,.05), cream = vec3(.3,.1,.09), teal = vec3(.15,.026,.06), gold = vec3(.34,.15,.06);
    col = red; vec2 m = abs(q) / vec2(30., 24.); float tile = abs(fract(q.x / 30.) - .5) + abs(fract(q.y / 24.) - .5); col = mix(col, navy, smoothstep(.2, .19, tile)); col = mix(col, gold, smoothstep(.03, .02, abs(tile - .26))); col = mix(col, cream, smoothstep(.09, .08, tile)); col = mix(col, teal, smoothstep(.03, .02, abs(tile - .42)));
    float med = length(q / vec2(62., 40.)) + .05 * sin(atan(q.y, q.x) * 12.); col = mix(col, navy, smoothstep(1., .99, med)); col = mix(col, gold, smoothstep(.03, .02, abs(med - .96))); col = mix(col, red, smoothstep(.72, .71, med)); col = mix(col, cream, smoothstep(.025, .018, abs(med - .7))); col = mix(col, teal, smoothstep(.4, .39, med + .06 * cos(atan(q.y, q.x) * 8.))); col = mix(col, gold, smoothstep(.16, .15, med));
    float bz = step(d, 17.); float w2 = abs(fract((e.x < e.y ? q.y : q.x) / 13.) - .5) * 13.; vec3 bd = mix(navy, cream, smoothstep(.3, 0., abs(abs(d - 9.) + w2 * .8 - 4.6) - .4)); bd = mix(bd, red, smoothstep(2.6, 2.4, abs(d - 9.) + w2 * .8)); bd = mix(bd, gold, smoothstep(.7, .5, abs(d - 16.)) + smoothstep(.7, .5, abs(d - 2.))); col = mix(col, bd, bz);
    col *= .72 + b.g * .5 * show + a.r * .22; rough = .96; gH = b.g * .3 * show;`, { body: { c: 0x5a1420, r: 0.95 }, thick: 3, edge: 1, env: 0.2 });
  stage.add(range(74, (k) => [-1, 1].map((s) => S(rod(0.36, 6, 0.2, 6).rotateZ(HALF), { c: 0xd8c8a0, r: 0.9 }, rx + s * (rw + 2.6), RUG - 1, rg[1] + 2 + k * ((rd * 2 - 4) / 73), 0, Math.sin(k * 5.1) * 0.24))).flat(2), { cast: false }); stage.add([[rg[0] + 24, rg[1] + 20], [rg[2] - 24, rg[1] + 20], [rg[0] + 24, rg[3] - 20], [rg[2] - 24, rg[3] - 20], [rx, rz]].map(([x, z]) => S(rbox(rw * 0.4, 70, 24, 2, 2), TOLEX, x, RUG - 40, z)));
  // Leads trailing over the rug
  const lead = (pts, c) => S(tube(pts.map(([x, z]) => [x, RUG + 0.3, z]), 0.55, pts.length * 14, 8), { c, r: 0.5 }); stage.add([lead([[-72, 300], [-96, 312], [-108, 350], [-86, 372], [-60, 360], [-64, 338]], 0x18b6a4), lead([[34, 310], [20, 292], [50, 280], [90, 290], [110, 310]], 0xe23a7a), lead([[6, 414], [30, 420], [60, 392], [112, 402], [150, 380], [158, 330]], 0xf2a01e)]);
  // The hall in the dark, with everybody's glow sticks waving
  stage.floor(`c = vec3(.012,.008,.03); for (int i = 0; i < 2; i++) { float f = float(i); vec2 g = vP / (13. + f * 6.) + f * 7.3; vec2 id = floor(g); float r = h(id + f * 11.); vec2 o = vec2(h(id + 2.1), h(id + 5.7)) * .5 + .25 + vec2(sin(uTime * 2.6 + r * 30.) * .16, 0.); vec2 e = fract(g) - o; float d = length(vec2(e.x - e.y * .4, e.y * .55)); vec3 k = r < .33 ? vec3(.1,.9,1.) : r < .66 ? vec3(1.,.15,.7) : vec3(.6,1.,.15); c += k * (smoothstep(.1, .02, d) * .9 + smoothstep(.34, 0., d) * .08) * step(h(id + 9.), .62); }`, { y: FLOOR });
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS);

  /* ---------- Lights and the graphic equaliser ---------- */
  const spots = [...range(touch ? 44 : 66, (k, n = touch ? 43 : 65) => [x0 + 10 + (k / n) * (x1 - x0 - 20), z0 + 3.4, 0]), ...range(touch ? 40 : 62, (k, n = touch ? 39 : 61) => [x0 + 3.4, z0 + 12 + (k / n) * (z1 - z0 - 30), 1])], bars = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 1, 2.6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial(), spots.length), M = new THREE.Matrix4(), K = new THREE.Color(); spots.forEach((q, k) => { M.makeTranslation(...q); bars.setMatrixAt(k, M); bars.setColorAt(k, K.setHSL((0.5 + (k / spots.length) * 0.9) % 1, 0.95, 0.52).multiplyScalar(1.25)); }); bars.frustumCulled = false; stage.group.add(bars);
  { const y = 40, z = z0 - 22; stage.add([[0, 0], [6, 0], [3, 5]].map(([a, b]) => S(rod(0.7, x1 - x0 + 60, 0.7, 10).rotateZ(HALF), CHROME, 3, y + b, z + a)).concat(range(24, (k) => S(rod(0.36, 8, 0.36, 6), CHROME, x0 - 20 + k * 18, y + 2, z + 1.6, 0, 0, k % 2 ? 0.9 : -0.9)), range(12, (k) => { const x = x0 + 8 + k * 34, c = [0xff3aa0, 0x2f9cff, 0x8a4aff, 0x22e0b0][k % 4]; return [S(rod(4.4, 8, 3.4, 26), BLACK, x, y - 6, z + 5, 0.75), S(rod(3.8, 0.5, 3.8, 26), { c, r: 0.3, e: GLOW.flame }, x, y - 9, z + 7.9, 0.75)]; }).flat())); }

  /* ---------- Big air ---------- */
  hoop(stage, 3, { r: 13.4, y: 6.5, tubeR: 1.2, look: { c: 0xe0a13a, r: 0.3, m: 0.6 }, extra: (R) => range(14, (k) => { const a = (k / 14) * TAU; return S(rod(1.7, 0.5, 1.7, 18).rotateX(HALF).rotateZ(a), CHROME, Math.cos(a) * R, Math.sin(a) * R, k % 2 ? 0.9 : -0.9); }) });
  launcher(stage, 20, pad(stage, { rise: 6, tilt: 0.3, coils: 2, at: 6.6, top: () => [S(rod(9.6, 2, 9.6, 48), { c: 0xb81848, r: 0.2, m: 0.25 }, 0, -0.5, 0), S(rod(9, 0.3, 9, 48), { c: 0xe4dfd2, r: 0.6 }, 0, 0.6, 0), S(ring(9.5, 0.45, 48, 8).rotateX(HALF), CHROME, 0, 0.55, 0), S(ring(4.4, 0.16, 36, 6).rotateX(HALF), { c: 0xff3d8a, r: 0.4, e: GLOW.lamp }, 0, 0.78, 0)] }), (e, { sound, near, pan, burst, race, shake, mine }) => { burst('note', { ...e, y: e.y + 2 }, 16, 12, 9); if (race) { sound.one('drumhead', 0.85 * near, pan, 1); if (mine) shake(0.8); } });
  stack(stage, 21, 23, { high: 7, long: 19, looks: [TOLEX, { c: 0x2c2436, r: 0.7 }, { c: 0x4a1630, r: 0.6 }], layer: (w, h, d, look, k) => [S(rbox(w, h - 0.12, d - 0.2, 0.7, 2), look), ...[-1, 1].flatMap((s) => [S(rbox(0.3, h - 1.3, d - 2, 0.1, 1), { c: 0x17151d, r: 0.95 }, (s * w) / 2, 0, 0), ...[-1, 1].flatMap((q) => [S(ring(2.3, 0.3, 26, 6).rotateY(HALF), k % 2 ? { c: 0x4ad8ff, r: 0.3, e: GLOW.lamp } : { c: 0xff3d8a, r: 0.3, e: GLOW.lamp }, s * (w / 2 + 0.2), 0, q * d * 0.24), S(ball(1.5, 14, 9).scale(0.4, 1, 1), { c: 0x9a9eaa, r: 0.4 }, s * (w / 2 + 0.05), 0, q * d * 0.24)])])] });

  /* ---------- Through things ---------- */
  const of = (k) => T.covers.find((C) => C.kind === k), tuba = of('tuba'), pos = (s, lat, y) => along(T, s, lat, y);
  // A mouth that widens like the bell of a horn: from sample s, dir -1 opens back towards you
  const flare = (s, dir, len, w, h, add, look) => { const V = (f, o) => vault(37, w + add * f ** 2.2 + o, h + add * f ** 2.2 * 0.8 + o, -0.5, 1), f = (o) => (r, c) => pos(s + dir * (r / 10) * len, ...V(r / 10, o)[c]); return [S(grid(11, 37, f(0.9), { flip: dir > 0 }), look), S(grid(11, 37, f(0), { flip: dir < 0 }), look), S(tube(V(1, 0.45).map(([a, b]) => pos(s + dir * len, a, b)), 0.95, 70, 10), look)]; };
  stage.covers({
    tuba: (C) => [...tunnel(T, C, { w: 13.2, h: 12, t: 1.3, sq: 1, look: BRASS, lining: 0x7a4a14, ribs: { n: 5, t: 0.7, look: CHROME, up: 0.1 } }), ...flare(C.from, -1, 13, 13.2, 12, 8, BRASS), ...flare(C.to, 1, 5, 13.2, 12, 2, BRASS)],
  });
  { // valves on the tuba, and its loops of pipe
    const f = frameAt(T, Math.round((tuba.from * 0.45 + tuba.to * 0.55)), 0, 12.6); stage.group.add(f); stage.add([...range(3, (k) => { const z = (k - 1) * 6.4; return [S(rod(2.3, 9, 2.3, 26), BRASS, 0, 4, z), S(rod(2.6, 1, 2.6, 26), CHROME, 0, 8.6, z), S(rod(0.7, 3, 0.7, 12), CHROME, 0, 10, z), S(rod(1.9, 0.9, 1.9, 22), IVORY, 0, 11.8, z), S(tube([[2, 5, z], [8, 5, z], [10, 3, z], [8, 1, z], [3, 1, z]], 0.95, 30, 10), BRASS)]; }).flat(), S(tube([[-2, 3, -6], [-9, 3, -8], [-12, 0, -2], [-12, 0, 8], [-8, 3, 11], [-2, 3, 7]], 1.3, 60, 12), BRASS)], { parent: f });
  }
  { // the amplifier you drive up
    const i = T.u.findIndex((u) => u >= 28.2), f = frameAt(T, i, 0, -1.6); f.rotation.order = 'YXZ'; f.rotation.x = Math.atan(T.slope[i]); stage.group.add(f); const logo = picture(1024, 256, (g, w, h) => { g.fillStyle = '#1c1b22'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0bc48'; text(g, 210, 'italic 800'); g.fillText('LOUDER', w / 2, h * 0.55); });
    stage.add([S(rbox(42, 11, 98, 2, 4), TOLEX, 0, -5.4, -4), ...[-1, 1].flatMap((s) => [S(rbox(0.9, 0.9, 96, 0.3, 1), GOLD, s * 20.4, 0.1, -4), S(rbox(5, 0.4, 88, 0.15, 1), { c: 0x3a3846, r: 0.95, g: 'paper' }, s * 16.6, 0.15, -4), ...range(8, (k) => S(rod(1.7, 1.4, 1.5, 20), k % 3 ? CHROME : RED, s * 16.6, 0.9, -42 + k * 10.6))])], { parent: f }); const L = poster(logo, 34, 8.5, 0, -5.4, 45.2); f.add(L);
  }

  /* ---------- Side roads ---------- */
  const [, neck] = T.branches, fret = 9, strings = new THREE.Group(); stage.group.add(strings);
  stage.add([...plank(T, neck, [[-5, -1.4], [-5, -0.1], [-4.6, 0.02], [0, 0.03], [4.6, 0.02], [5, -0.1], [5, -1.4], [-5, -1.4]], { c: (k, s, lat) => (k % fret === 0 ? 0xd8dce0 : Math.abs(lat) > 4.8 ? 0xe8d8b0 : 0x4a2412), r: 0.3 }), ...range(Math.floor(neck.len / fret) - 1, (k) => { const i = neck.start + Math.round((k + 1.5) * fret); return [2, 4, 6, 8, 11, 14, 16].includes(k) ? S(rod(0.8, 0.1, 0.8, 20), IVORY, T.x[i], T.y[i] + 0.06, T.z[i]) : null; }).filter(Boolean), ...under(T, neck, 34, 36).filter((q) => q.y > 1.4 && stage.top.road(q.x, q.z, 8) > 0).flatMap((q) => [S(rod(3.6, q.y - 1, 4.6, 24), BLACK, q.x, (q.y - 1) / 2 - 0.4, q.z), S(ring(4.2, 0.4, 28, 8).rotateX(HALF), CHROME, q.x, 0, q.z)])]);
  stage.add(range(6, (n) => { const I = range(Math.floor((neck.len - 16) / 4), (k) => neck.start + 8 + k * 4), lat = (n - 2.5) * 1.35; return S(tube(I.map((i) => [T.x[i] + T.nx[i] * lat, T.y[i] + 0.16, T.z[i] + T.nz[i] * lat]), 0.05 + n * 0.018, I.length * 2, 5), n > 2 ? BRASS : CHROME); }), { parent: strings, cast: false });

  /* ---------- Turntable ---------- */
  const R = map.hazards.find((q) => q.kind === 'disc'), spin = { value: 0 }, platter = `vec4 a = n(vec2(vAt.x * 1.4, s * .006)); col = vec3(.2,.2,.24) * (.75 + .5 * a.r); rough = .26 + a.g * .16; float L = vAt.x * 18.4; vec2 c2 = vec2(floor(L / 1.5), 0.), e = vec2(fract(L / 1.5) - .5, fract(s / 2.3 + mod(c2.x, 2.) * .5) - .5); float dt = smoothstep(.34, .26, length(e)) * step(.68, x); col = mix(col, vec3(.78,.76,.7), dt); gH = dt * .3;
    float q = mod(s, 24.) - 12., ar = smoothstep(1.7, 1.35, abs(q + x * 8.4 - 2.)) * step(x, .5); col = mix(col, vec3(.05,.4,.5), ar); glow = vec3(.12,.85,1.25) * ar * .55; col *= smoothstep(0., 1.6, ends) * .8 + .2;`;
  { const disc = new THREE.Mesh(new THREE.CircleGeometry(R.r, 128).rotateX(-HALF).translate(R.x, 0.06, R.z), surface(stage.noise, uniforms, `vec2 o = p - vec2(${R.x}., ${R.z}.); float r = length(o), an = atan(o.y, o.x), a2 = an - uSpin; vec4 a = n(vec2(r * .5, .3)); col = vec3(.02,.019,.026) * (.8 + a.r * .6); rough = .2; gH = sin(r * 7.) * .06 * show; float tr = smoothstep(.36, .2, abs(mod(r, 10.6) - 5.3)) ; col = mix(col, vec3(.05,.05,.062), tr); rough = mix(rough, .08, tr);
      float sh = pow(abs(cos(an * 1. + .5)), 30.) + .7 * pow(abs(cos(an + 1.75)), 40.); glow = mix(vec3(.3,.06,.36), vec3(.04,.2,.4), .5 + .5 * sin(r * .12)) * sh * .5 * smoothstep(${R.r}., ${R.r - 4}., r); vec2 id = vec2(floor(r * .45), floor(a2 * 9.)); float fl = step(.965, h(id)); vec2 fe = fract(vec2(r * .45, a2 * 9.)) - .5; col = mix(col, vec3(.5,.45,.6), fl * smoothstep(.2, .1, length(fe * vec2(1., r * .12))) * .7); float rim = smoothstep(${(R.r - 1.4).toFixed(1)}, ${(R.r - 1).toFixed(1)}, r); col = mix(col, vec3(.08), rim);`, { extra: { uSpin: spin }, head: 'uniform float uSpin;', env: 0.8 })); disc.receiveShadow = true; stage.group.add(disc); }
  const label = new THREE.Mesh(new THREE.CircleGeometry(19, 64).rotateX(-HALF), new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.3, map: picture(768, 768, (g, w) => { const c = w / 2; g.fillStyle = '#ffb21e'; g.fillRect(0, 0, w, w); g.fillStyle = '#e23a7a'; g.beginPath(); g.arc(c, c, c, 0.15, Math.PI + 0.15); g.fill(); for (const [r, s] of [[c - 14, '#fff2dc'], [c * 0.3, '#fff2dc']]) { g.strokeStyle = s; g.lineWidth = 12; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); } g.fillStyle = '#1a1422'; text(g, 130, 'italic 800'); g.fillText('SIDE A', c, c * 0.46); text(g, 96, 'italic 800'); g.fillText('33 LAPS', c, c * 1.62); }) })); label.position.set(R.x, 0.14, R.z); label.receiveShadow = true; stage.group.add(label);
  // Its arm, resting on the record
  stage.add([S(tube([[6, 9, -197.6], [-14, 8, -198], [-34, 6, -196], [-40, 4.4, -193]], 1, 60, 12), CHROME), S(rbox(8, 2.4, 5, 0.8, 3), { c: 0x22212a, r: 0.3 }, -43, 3, -191.4, 0, 0.5), S(rbox(6, 0.6, 1, 0.2, 1), CHROME, -46, 4, -187.6, 0, 0.5), S(new THREE.ConeGeometry(0.7, 2, 8).rotateX(Math.PI), CHROME, -45, 1.2, -190)]);

  /* ---------- Machines and moving bits ---------- */
  let t = 0, tune = 0, energy = 0, snd = null, was = {}, encore = false;
  const cymbals = T.solids.filter((q) => q.kind === 'cymbal').map((Q) => { const g = new THREE.Group(); g.position.set(Q.x, 6.2, Q.z); stage.group.add(g); stage.add(cymbal(Q.r), { parent: g }); return { Q, g }; });
  const met = map.things.find((q) => q.kind === 'metronome'), arm = new THREE.Group(); arm.position.set(met.x, 5, met.z + 8.6); arm.rotation.x = -0.235; stage.group.add(arm); const wand = new THREE.Group(); arm.add(wand); stage.add([S(rod(0.36, 26, 0.36, 10), CHROME, 0, 13, 0.6), S(slab([[-2, 0], [2, 0], [2.8, 4], [-2.8, 4]], 1.2, 0.3, 2), GOLD, 0, 17, 0.6)], { parent: wand });
  const bm = map.things.find((q) => q.kind === 'boombox'), cones = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(bm.x + s * bm.w * 0.32, bm.h * 0.48, bm.z + bm.d / 2 + 0.7); stage.group.add(g); stage.add([S(lathe([[0, 2.2], [3.4, 1.6], [3.8, 0.4], [11, 3.4], [11.8, 3]], 48).rotateX(HALF), { c: (x, y) => (Math.hypot(x, y) < 3.9 ? 0xb8bcc6 : 0x25242c), r: 0.6 }, 0, 0, -1.6)], { parent: g }); return g; });
  const HEAD = [0xff4aa0, 0x3ab8ff, 0xffc23a, 0x8a5aff, 0x3affb0]; let drums = 0; const machines = {
    piano: (H) => keyboard(stage, H), platter: (H) => belt(stage, H, { code: platter }), record: (H) => () => { spin.value = H.a; label.rotation.y = -H.a; },
    mirrorball: (H) => { const f = frameAt(T, H.i), pivot = new THREE.Group(), high = 19; stage.group.add(f); f.add(pivot); pivot.position.y = high; stage.add([...[-1, 1].flatMap((s) => [...[-1.2, 1.2].map((z) => S(rod(0.5, high + 1, 0.5, 10), CHROME, s * 15.4, high / 2, z)), ...range(6, (k) => S(rod(0.24, 3.4, 0.24, 6).rotateX(k % 2 ? 0.8 : -0.8), CHROME, s * 15.4, 2 + k * 3.1, 0)), S(rbox(5, 1, 6, 0.4, 2), BLACK, s * 15.4, 0.2, 0)]), ...[-1.2, 1.2].map((z) => S(rod(0.5, 33, 0.5, 10).rotateZ(HALF), CHROME, 0, high + 0.6, z)), ...range(10, (k) => S(rod(0.24, 3.4, 0.24, 6).rotateX(HALF).rotateY(k % 2 ? 0.8 : -0.8), CHROME, -13.5 + k * 3, high + 0.6, 0))], { parent: f });
      const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(2.5, 4), new THREE.MeshStandardMaterial({ color: 0xe8ecf4, metalness: 1, roughness: 0.08, flatShading: true, envMapIntensity: 2.4, emissive: 0x6a4aff, emissiveIntensity: 0.16 })); gem.castShadow = true; stage.add([S(rod(0.14, high - 5.6, 0.14, 6), CHROME, 0, -(high - 5.6) / 2, 0), S(rod(0.9, 0.9, 0.9, 14), CHROME, 0, -(high - 5.4), 0)], { parent: pivot }); gem.position.y = -(high - 3); pivot.add(gem); U.uBall.value.set(T.x[H.i], T.z[H.i], 0, 0); return (dt) => { pivot.rotation.z = Math.asin(Math.max(-0.9, Math.min(0.9, H.lat / (high - 3)))); gem.rotation.y += dt * 1.6; U.uBall.value.set(H.x, H.z, t * 0.9, 0); }; },
    drum: (H) => { const c = HEAD[drums++ % 5], g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc4c0b8, roughness: 0.55, envMapIntensity: 0.3, emissive: c, emissiveIntensity: 0 }), head = new THREE.Mesh(new THREE.CircleGeometry(H.r - 0.3, 48).rotateX(-HALF), m); g.position.set(H.x, H.y, H.z); head.position.y = 0.1; head.receiveShadow = true; g.add(head); stage.group.add(g); stage.add([S(ring(H.r, 0.44, 56, 10).rotateX(HALF), CHROME, 0, 0.18, 0), S(new THREE.RingGeometry(H.r - 2.2, H.r - 1.4, 56).rotateX(-HALF), { c, r: 0.4 }, 0, 0.14, 0), ...range(8, (k) => S(rbox(1.5, 1, 1.1, 0.3, 2), CHROME, Math.cos((k * TAU) / 8) * (H.r + 0.5), 0.3, Math.sin((k * TAU) / 8) * (H.r + 0.5), 0, (-k * TAU) / 8))], { parent: g, cast: false }); return () => { m.emissiveIntensity = H.hit * 1.1; g.scale.setScalar(1 + H.hit * 0.05); }; },
  };

  /* ---------- Playing it ---------- */
  const CHORD = [[261.6, 329.6, 392, 523.3], [196, 293.7, 392, 493.9], [220, 329.6, 440, 523.3], [174.6, 261.6, 349.2, 440]], RUN = [0, 1, 2, 3, 2, 1], note = (n) => CHORD[Math.floor(n / 6) % 4][RUN[n % 6]] * (encore ? 1.3348 : 1), riff = [110, 130.8, 146.8, 164.8, 196, 220, 196, 164.8, 146.8, 164.8, 196, 246.9, 220, 196, 164.8, 146.8, 130.8, 110, 146.8, 220];
  return stage.scene({
    party, machines, models: { post: 0x8a4aff, props, breaks, bits, herds: { quaver: [quaver, 0.8] }, crowd, crowdColors },
    happen(e, { mine, k, pan, sound, race, burst }) {
      snd = race ? sound : null; if (e.type === 'lastlap') { encore = true; if (race) [523.3, 659.3, 784, 1046.5].forEach((f, n) => sound.tone(f, 0.5, 0.12, n * 0.09)); }
      if (e.type === 'key') { energy = Math.min(1, energy + (mine ? 0.3 : 0.05)); if (mine && race) { sound.tone(note(e.n), 0.55, 0.13); if (encore) sound.tone(note(e.n) * 2, 0.3, 0.04); if (e.n % 2 === 0) burst('note', { ...e, y: e.y + 0.4 }, 2, 3, 2); } } // only your own car plays the floor
      if (e.type === 'drum') energy = 1; if (e.type === 'bumper') { energy = 1; if (race) sound.one('ding', 0.35 * k, pan, 0.55); }
    },
    update(dt, { race, play }) {
      t += dt; const speed = encore ? 2.7 : 2; if (race.time < 1) encore = false; tune = (tune + dt * speed) % 64; const beat = Math.exp(-5 * (tune % 1)); energy = Math.max(0, energy - dt * 0.7); U.uBeat.value = beat; void play;
      const L = race.order?.[0]; if (L) { const q = U.uLead.value; if (race.count > 0.6 || Math.hypot(L.x - q.x, L.z - q.z) > 200) q.set(L.x, 0, L.z); q.x += (L.x - q.x) * Math.min(1, dt * 7); q.z += (L.z - q.z) * Math.min(1, dt * 7); }
      const e = 0.4 + energy * 0.6; for (let k = 0; k < spots.length; k++) { const y = 1 + 13 * e * Math.abs(Math.sin(k * 0.71 + t * 3.1) * Math.sin(k * 0.23 - t * 1.7)) * (0.55 + 0.45 * beat) + beat * 1.6, [x, z, w] = spots[k]; M.makeRotationY(w ? HALF : 0).scale(new THREE.Vector3(1, y, 1)).setPosition(x, TOP, z); bars.setMatrixAt(k, M); } bars.instanceMatrix.needsUpdate = true;
      for (const { Q, g } of cymbals) { Q.lit = Math.max(0, (Q.lit || 0) - dt * 0.9); g.rotation.set(Math.sin(t * 19) * 0.3 * Q.lit + 0.1, 0, Math.cos(t * 17) * 0.3 * Q.lit - 0.08); } wand.rotation.z = Math.sin(tune * Math.PI) * 0.34; for (const c of cones) c.scale.set(1 + beat * 0.03, 1 + beat * 0.03, 1 + beat * 0.45);
      const c = race.player, on = c.i >= neck.start && c.i < neck.start + neck.len; strings.position.y = on ? Math.sin(t * 160) * 0.07 : 0; if (on) { const f = Math.floor((c.i - neck.start) / fret); if (f !== was.fret && !c.air) { was.fret = f; snd?.tone(riff[f % riff.length] * 2 * (encore ? 1.3348 : 1), 0.7, 0.12); } }
      for (const [C, notes] of [[tuba, [58.3, 87.3, 116.5]]]) { const inside = c.i > C.from && c.i < C.to; if (inside && was[C.kind] === false) notes.forEach((f) => snd?.tone(f, 0.9, 0.12)); was[C.kind] = inside; }
    },
  });
}

// The start lights are three spotlights on a truss
const partySpec = () => ({
  tall: 14, idle: [0.9, 0.3, 1.4], dark: [0.07, 0.03, 0.1], lamp: { r: 2.3, gap: 8, y: 0.4, z: 1.7, flat: 0.5 }, stick: CHROME,
  board: () => [...[-1.4, 1.4].flatMap((y) => [S(rod(0.5, 34, 0.5, 10).rotateZ(HALF), CHROME, 0, 5 + y, -1)]), ...range(12, (k) => S(rod(0.24, 3.9, 0.24, 6), CHROME, -15.6 + k * 2.84, 5, -1, 0, 0, k % 2 ? 0.8 : -0.8)), ...[-1, 0, 1].flatMap((k) => [S(rod(3, 4.4, 2.2, 26).rotateX(HALF), BLACK, k * 8, 0.4, -0.7), S(ring(2.9, 0.4, 30, 8), CHROME, k * 8, 0.4, 1.4), S(rod(0.4, 3.4, 0.4, 8), CHROME, k * 8, 3, -0.8)])],
  sign: { text: 'Music room', w: 23, h: 2.5, y: -4.1, z: 0.6, bg: '#160e26', ink: '#7af2ff', trim: '#ff4aa0', size: 0.84 },
  legs: (h) => [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => S(rod(0.34, h + 5, 0.34, 8), CHROME, a, h / 2 + 2, b)), ...range(7, (k) => S(rod(0.2, 3, 0.2, 6), CHROME, 0, 1.4 + k * 2.6, 1, 0, 0, k % 2 ? 0.75 : -0.75)), S(rbox(4.6, 1.4, 4.6, 0.5, 3), BLACK, 0, 0.6, 0)],
  foot: (n) => [S(rod(2, 2.6, 2, 28), n % 2 ? RED : { c: 0x18b6a4, r: 0.15 }, 0, 1.3, 0), S(rod(2.1, 0.4, 2.1, 28), CHROME, 0, 2.6, 0), S(rod(2.1, 0.4, 2.1, 28), CHROME, 0, 0.2, 0)], flag: ['#e23a7a', '#f4f0e4'],
  popper: () => [S(lathe([[0, 0], [1.4, 0], [1.2, 1], [1.5, 3], [3.6, 6], [3.3, 6], [1.2, 3.2], [0, 3]], 36), BRASS), S(ring(3.45, 0.24, 36, 8).rotateX(HALF), BRASS, 0, 6, 0)],
  bottle: (n) => [S(lathe([[0, 0], [2.2, 0], [2.4, 0.4], [2.4, 2], [2.4, 2.1], [2.4, 6], [2.4, 6.1], [2.2, 7.6], [1, 10], [0.9, 12], [0, 12]], 36), { c: (x, y) => (y > 2.05 && y < 6.05 ? 0xf4f0e4 : n ? 0x2f8f5a : 0x5a2a8a), r: 0.08 }), S(rod(1.04, 0.9, 1.04, 18), GOLD, 0, 12.4, 0)],
  cup: () => [S(rbox(7, 2.4, 7, 0.6, 3), BLACK, 0, 1.2, 0), S(rbox(5, 0.6, 3, 0.2, 1), GOLD, 0, 1.6, 3.4), S(rod(3.6, 0.7, 3.6, 40).rotateX(HALF), GOLD, 0, 6.6, 0), S(rod(1.3, 0.9, 1.3, 26).rotateX(HALF), RED, 0, 6.6, 0), S(rbox(1.4, 1.8, 1.2, 0.3, 2), GOLD, 0, 3, 0)], up: [6.2, 13, 11],
});
void ball; void WOOD;
