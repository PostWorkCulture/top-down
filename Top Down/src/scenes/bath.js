// Draws the bathroom: white enamel, turquoise water that rises, fills with bubbles and drains away, and pink tiles.
import * as THREE from 'three';
import { shape as S, join, put, picture, range, rbox, ball, rod, ring, lathe, tube, pill, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, tunnel, plank, under, basin, surface, text, rand } from '../stage-kit.js';
import { launcher, jumpAt, bubbles as fizz, voice } from '../launch.js';
import { CHROME, WHITE, WOOD, PINK, KINDS, SOLIDS, duck, frog, crowd, crowdColors, props, breaks, bits, puff, taps } from './bath-things.js';
import { GLOW } from '../light.js';

export const look = {
  background: 0x6b3a48, exposure: 0.67, env: 0.5, sunDir: [-0.5, 0.84, -0.34], hemi: [0xdff0ff, 0xd89a9a, 0.72], sun: [0xfff0d8, 2.75],
  // Daylight through a frosted window, and light dancing off the water
  shade: `vec2 g = w.xz - uSunDir.xz / uSunDir.y * w.y, q = vec2(g.x * .97 + g.y * .24, g.y * .97 - g.x * .24) / vec2(210., 170.) + vec2(.2, .3), f = abs(fract(q) - .5);
          float pane = smoothstep(.36, .47, max(f.x, f.y)), bar = smoothstep(.03, .0, min(f.x, f.y)) * .5; c *= mix(vec3(1.05,1.02,.97), vec3(.62,.66,.82), clamp(pane + bar, 0., 1.) * .62);
          float lap = texture2D(uNoise, w.xz * .02 + uTime * .02).r * texture2D(uNoise, w.xz * .027 - uTime * .017).r; if (w.y > -19. && abs(w.x) < 150. && w.z > -350. && w.z < 262.) c *= 1. + smoothstep(.2, .42, lap) * .22;`,
};

const TUB = -18, DECK = -0.4, FLOOR = -28;
const walls = wallsOf((L) => ({
  straight: [[S(pill(1, L - 2.1, 16).rotateZ(HALF), { c: 0xff8fb4, r: 0.18, g: 'glaze' }, 0, 0.95, 0)], [S(pill(1, L - 2.1, 16).rotateZ(HALF), { c: 0xfff4ee, r: 0.18, g: 'glaze' }, 0, 0.95, 0)]],
  bend: [S(new THREE.CapsuleGeometry(1, L - 2.1, 6, 24, 30).rotateZ(HALF), { c: (x, y, z) => { const a = ((Math.atan2(z, y) / TAU + x * 0.3) % 1 + 1) % 1; return a < 0.5 ? 0xff5a8c : 0xffffff; }, r: 0.16 }, 0, 0.95, 0)],
  air: [S(rod(0.7, L, 0.7, 16).rotateZ(HALF), CHROME, 0, 1.3, 0), S(rod(0.35, 1.4, 0.35, 10), CHROME, 0, 0.6, 0)],
}));

export async function build(ctx) {
  const { T, map, noise, uniforms, touch } = ctx, sponge = map.roofs[0], loo = map.roofs[1], plug = map.hazards.find((q) => q.look === 'plug'), drip = map.hazards.find((q) => q.look === 'drip');
  const party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 21, walls, road: { dark: [0.006, 0.052, 0.07], light: [0.014, 0.12, 0.15], stitch: [0.9, 0.95, 0.94], ribbon: [0.75, 0.2, 0.32] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);

  /* ---------- The room ---------- */
  const tile = `vec2 q = p / 34., c = fract(q) - .5; float id = h(floor(q)), ch = mod(floor(q.x) + floor(q.y), 2.), grout = smoothstep(.465, .485, max(abs(c.x), abs(c.y))); float a = n(p * .01).r;
    col = mix(mix(vec3(.47,.15,.2), vec3(.6,.22,.28), id), mix(vec3(.72,.62,.55), vec3(.82,.74,.68), id), ch) * (.86 + a * .24); col = mix(col, vec3(.42,.34,.32), grout); rough = mix(.16 + a * .2, .9, grout); gH = -grout * .5;`;
  stage.sheet([-460, -700, 460, 640], FLOOR - 0.5, tile, { env: 0.5 });
  const O = [-140, -350, 140, 262], I = [-97, -240, 97, 218], grow = ([a, b, c, d], k) => [a + k, b + k, c - k, d - k];
  stage.add(basin([[grow(O, 10), 34, FLOOR], [grow(O, 1), 40, -10], [grow(O, -1), 41, -4], [grow(O, 0.4), 40, -1.4], [grow(O, 3), 38, DECK], [grow(I, -3), 46, DECK], [grow(I, -0.6), 44, -1.1], [grow(I, 2), 42, -4], [grow(I, 6), 40, -11], [grow(I, 11), 38, -15.6], [grow(I, 18), 34, -17.6], [grow(I, 24), 30, TUB]], { c: 0xc2bfbb, r: 0.16 }));
  stage.sheet(grow(I, 20), TUB - 0.05, `float a = n(p * .008).r; col = vec3(.42,.5,.5) * (.92 + a * .12); rough = .16;
    // Non-slip daisies, and the plughole
    vec2 q = p / 46.; vec2 id = floor(q), c = (fract(q) - .5) * 46.; c += (vec2(h(id), h(id + 7.)) - .5) * 14.; float an = atan(c.y, c.x) + h(id) * 6., r0 = length(c), pet = smoothstep(.6, -.6, r0 - 6.4 - 1.9 * cos(an * 6.)) , eye = smoothstep(.4, -.4, r0 - 2.3); vec3 dc = h(id + 3.) < .5 ? vec3(.12,.62,.66) : vec3(.92,.36,.5);
    col = mix(col, dc, pet * .8); col = mix(col, vec3(1.,.82,.28), eye); rough = mix(rough, .85, pet); float d = length(p - uPlug.xy); col = mix(col, vec3(.62,.66,.68), smoothstep(11.4, 11., d)); col = mix(col, vec3(.02), smoothstep(8., 7.6, d)); gH = smoothstep(12.5, 11., d) * .8;
    float ca = n(p * .03 + uTime * .02).r * n(p * .041 - uTime * .016).g; glow = vec3(.2,.6,.6) * smoothstep(.2, .36, ca) * .16 * uWet;`, { extra: { uPlug: { value: new THREE.Vector2(plug.x, plug.z) }, uWet: (stage.wet = { value: 1 }) }, head: 'uniform vec2 uPlug; uniform float uWet;', env: 0.7 });
  stage.add([S(ring(10.6, 1.1, 44, 10).rotateX(HALF), CHROME, plug.x, TUB + 0.2, plug.z), ...range(4, (k) => S(rod(0.7, 16, 0.7, 8).rotateZ(HALF), CHROME, plug.x, TUB + 0.1, plug.z, 0, (k * Math.PI) / 4))]);
  stage.add(taps(DECK)); stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS);

  /* ---------- Through, over and under ---------- */
  // The sponge, with three holes to drive through
  const W2 = sponge.d / 2, sh = new THREE.Shape([[-W2 - 7, 0], [W2 + 7, 0], [W2 + 7, 19], [-W2 - 7, 19]].map(([x, y]) => new THREE.Vector2(x, y))); for (const [a, b] of [[-45.5, -19.5], [-10.5, 10.5], [19.5, 45.5]]) { const hole = new THREE.Path(), m = (a + b) / 2, r = (b - a) / 2, k = 13 / r; hole.moveTo(a, 0.02); hole.lineTo(b, 0.02); for (let q = 0; q <= 20; q++) { const t = (q / 20) * Math.PI; hole.lineTo(m + Math.cos(t) * r, 1 + Math.sin(t) ** 0.7 * 12.4 * Math.min(1, k + 0.4)); } sh.holes.push(hole); }
  const body = new THREE.ExtrudeGeometry(sh, { depth: sponge.w - 3, bevelSize: 1.4, bevelThickness: 1.5, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -(sponge.w - 3) / 2).rotateY(HALF); const pits = range(170, (k) => { const u = (stage.r() - 0.5) * (sponge.w - 3), v = (stage.r() - 0.5) * (sponge.d + 8), s = 0.5 + stage.r() ** 2 * 1.7; return S(new THREE.CircleGeometry(s, 12).rotateX(-HALF).scale(1, 1, 0.8), { c: 0xa86c08, r: 1 }, u, 20.55, v); });
  stage.add(put([S(body, { c: (x, y) => (y > 14 ? 0xffc93a : 0xf5b820), r: 1, g: 'crumb' }), S(rbox(sponge.w + 0.4, 4.4, sponge.d + 14.6, 1.6, 3), { c: 0x2f9e58, r: 1, g: 'fur' }, 0, 18.4, 0), ...pits], sponge.x, TUB, sponge.z, sponge.turn));
  // A loo roll with its paper trailing off
  stage.add(put([S(lathe([[14.4, -19], [16.4, -19], [17.2, -18.4], [17.2, 18.4], [16.4, 19], [14.4, 19], [14.4, -19]], 64).rotateZ(HALF), { c: (x, y, z) => (Math.hypot(y, z) < 14.6 ? 0xb98c58 : Math.hypot(y, z) < 16 && Math.abs(x) > 18.8 ? 0xb98c58 : 0xfffdf8), r: 0.95, g: 'paper' }, 0, 13, 0), S(rbox(37.6, 0.16, 34, 0.06, 1), { c: 0xfffdf8, r: 0.95, g: 'paper' }, 0, 0.1, 33)], loo.x, FLOOR, loo.z, loo.turn));
  // The shower curtain drawn across the rim
  const P = { h: 11.4, w: 13.2, t: 1.8, sq: 0.8 };
  stage.covers({
    curtain: (C) => { const pos = (s, k) => Math.sin(s * 0.55 + k * 3) * 0.75 + Math.sin(s * 0.23 + 1) * 0.5; return [...tunnel(T, C, { ...P, look: { c: (x, y, z) => { const q = Math.sin(x * 0.42) + Math.sin(z * 0.42); return q > 1.25 ? 0xffd25a : q < -1.25 ? 0xff8fb4 : 0x5fd0cc; }, r: 0.35 }, lining: 0xeafcfa, step: 1, ribs: { n: 9, t: 0.55, look: { c: 0xf4fffd, r: 0.4 }, up: 0.1 }, ends: { look: CHROME, t: 0.8 } })].map((g) => { void pos; return g; }); },
  });
  // Side roads: a wooden bath rack, and a duckboard past the plughole
  const [rack, dash] = T.branches, slat = (a, b) => (k) => (k % 5 === 4 ? b : a), OUT = [[-4.95, -1.1], [-4.95, 0], [4.95, 0], [4.95, -1.1], [-4.95, -1.1]];
  stage.add([...plank(T, rack, OUT, { ...WOOD, c: slat(0xdba568, 0x6d4520) }), ...plank(T, dash, OUT, { c: slat(0xe8879f, 0x9c4560), r: 0.4 }), ...[...under(T, rack, 26, 70), ...under(T, dash, 22, 50)].flatMap((q) => (Math.abs(q.x) < 92 && q.z > -232 ? [S(rod(0.9, q.y - TUB, 0.9, 12), CHROME, q.x + q.nx * 3.6, (q.y + TUB) / 2 - 0.6, q.z + q.nz * 3.6), S(rod(0.9, q.y - TUB, 0.9, 12), CHROME, q.x - q.nx * 3.6, (q.y + TUB) / 2 - 0.6, q.z - q.nz * 3.6)] : []))]);
  // The jump is a diving board: handrails, a drum under the end, and rubber treads
  { const J = jumpAt(T, 13), at = (k, lat, y) => { const i = (J.lip + k + T.n) % T.n; return [T.x[i] + T.nx[i] * lat, T.y[i] + y, T.z[i] + T.nz[i] * lat]; }; stage.add([...[-1, 1].flatMap((s) => [S(tube([[-26, 0], [-25.6, 5.4], [-23, 7.6], [-8, 7.6], [-3.4, 6.6], [-2, 3.4], [-1.6, 0]].map(([k, y]) => { const f = Math.floor(k), a = at(f, s * 13.2, y), b = at(f + 1, s * 13.2, y), q = k - f; return a.map((v, d) => v + (b[d] - v) * q); }), 0.62, 60, 14), CHROME), S(tube([at(-25, s * 13.2, 3.6), at(-14, s * 13.2, 3.6), at(-2, s * 13.2, 3.6)], 0.4, 20, 10), CHROME)]), S(tube([at(-3, -12, -1.6), at(-3, 0, -1.6), at(-3, 12, -1.6)], 1.3, 8, 18), { c: 0x2a8fe0, r: 0.3 })]); }
  { // A soap dish to jump, with a clockwork duck going round and round in it
    const J = jumpAt(T, 3), x = (T.x[J.lip] + T.x[J.land]) / 2, z = (T.z[J.lip] + T.z[J.land]) / 2, g = new THREE.Group(); stage.group.add(g); g.position.set(x, DECK, z);
    stage.add([S(lathe([[0, 0], [14, 0], [16.6, 1.2], [18.2, 3.2], [17.6, 3.5], [15.4, 1.9], [0, 1.4]], 56).scale(1, 1, 1.2), { c: 0xff9dbb, r: 0.16 })], { parent: g }); stage.add([S(new THREE.CircleGeometry(16.3, 48).rotateX(-HALF).scale(1, 1, 1.2), { c: 0x5fd0dc, r: 0.06, e: GLOW.inner }, 0, 2.2, 0)], { parent: g, cast: false });
    const toy = new THREE.Group(), key = new THREE.Group(); g.add(toy); toy.add(key); stage.add([...duck(2.6, 0xffc928)], { parent: toy }); key.position.set(-1.6, 2.2, 0); stage.add([S(rod(0.14, 1.2, 0.14, 8), CHROME, 0, 0.5, 0), S(ring(0.5, 0.15, 16, 7), CHROME, -0.5, 1.4, 0), S(ring(0.5, 0.15, 16, 7), CHROME, 0.5, 1.4, 0)], { parent: key }); fizz(stage, x, DECK + 2.2, z, 14, 17, { c: 0xeafcff, r: 0.08, e: GLOW.inner }, 14);
    let a = 0; (stage.ticks ||= []).push((dt) => { a += dt * 0.9; toy.position.set(Math.cos(a) * 9.5, 2.1 + Math.sin(a * 7) * 0.12, Math.sin(a) * 11.5); toy.rotation.set(Math.sin(a * 9) * 0.09, -a - HALF, 0); key.rotation.y = a * 6; });
  }
  launcher(stage, 21, (f) => { // a rubber duck lying in the way: driven flat, and then it fills up again
    const g = new THREE.Group(); f.add(g); g.position.z = 6.2; g.rotation.y = 0.12; stage.add([...duck(8.4, 0xffc928)], { parent: g });
    return (k) => { const up = Math.max(0, k); g.scale.set(1.16 - up * 0.16, 0.09 + up * 1.0 + Math.min(0, k) * 0.04, 1.2 - up * 0.2); };
  }, (e, { sound, near, pan, burst, race, shake, mine }) => { burst('suds', { ...e, y: e.y + 1 }, 16, 11, 8); if (race) { sound.one('squeak', 0.7 * near, pan, 1); if (mine) shake(0.7); } });
  // The way up: a striped towel over the end of the bath
  const strip = (i, lat) => (Math.abs(lat) > 13 ? 0xffffff : Math.floor((i % 40) / 10) % 2 ? 0xf2789f : 0xd8cfc8), lo = Math.round(T.n * 0), up = []; void lo; for (let i = 0; i < T.n; i++) if (T.u[i] > 29 && T.u[i] < 31.9) up.push(i);
  stage.add(range(Math.floor(up.length / 4), (k) => { const i = up[k * 4], q = up[Math.min(up.length - 1, k * 4 + 4)], w = 15.4, len = Math.hypot(T.x[q] - T.x[i], T.y[q] - T.y[i], T.z[q] - T.z[i]) + 0.3; return S(rbox(len, 1.6, w * 2, 0.7, 2), { c: strip(k * 4, 0), r: 1, g: 'fur' }, (T.x[i] + T.x[q]) / 2, (T.y[i] + T.y[q]) / 2 - 2.6, (T.z[i] + T.z[q]) / 2, 0, -Math.atan2(T.tz[i], T.tx[i]), Math.atan(T.slope[i])); }));

  /* ---------- The bath mat ---------- */
  stage.sheet([-96, 288, 150, 444], FLOOR + 0.12, `float a = n(p * .05).r, b = n(p * .4).g, f = n(p * .17).b; float ring = sin(length((p - vec2(27., 366.)) / vec2(1.45, 1.)) * .3); col = mix(vec3(.06,.42,.46), vec3(.1,.6,.62), smoothstep(-.1, .1, ring)) * (.55 + b * .6 + a * .25); rough = 1.; gH = b * .8 + f * .9;`, { env: 0.15, body: { c: 0x128a8c, r: 1, g: 'fur' }, thick: 1.4, edge: 0.7 });

  /* ---------- Water ---------- */
  const foam = { value: 0 }, drain = { value: 0 }, ringR = { value: -9 }, water = new THREE.Mesh(new THREE.PlaneGeometry(196, 462, 1, 1).rotateX(-HALF).translate(0, 0, -11), surface(noise, uniforms, `
    vec4 wk = vec4(0.); if (uWakeBox.w > .5) { vec2 ru = (p - uWakeBox.xy) * uWakeBox.z + .5; if (all(greaterThan(ru, vec2(0.))) && all(lessThan(ru, vec2(1.)))) wk = texture2D(uWake, ru); }
    vec2 d = p - uPlug; float r0 = length(d), sw = uDrain * smoothstep(130., 6., r0), an = sw * 9. / (r0 * .08 + 1.) + uTime * 2.6 * uDrain * smoothstep(120., 0., r0); vec2 q = uPlug + mat2(cos(an), sin(an), -sin(an), cos(an)) * d + vec2(sin(uTime * .4 + p.y * .06), cos(uTime * .33 + p.x * .05)) * 1.6;
    float w1 = soft(q * .021 + uTime * .006).r, w2 = soft(q * .05 - uTime * .009).g, ringed = exp(-pow(abs(length(p - uTap) - uRing) * .55, 2.)) * step(0., uRing);
    gH = (w1 + w2) * 1.1 + wk.r * 1.5 + ringed * 1.6 + sin(r0 * .55 - uTime * 9. + atan(d.y, d.x) * 2.) * sw * .8; col = mix(vec3(.0,.13,.19), vec3(.0,.34,.4), smoothstep(.25, .8, w1 * .6 + w2 * .5)); rough = .12;
    float ca = abs(w1 * .55 + soft(q * .06 + uTime * .012).b * .45 - .5); col += vec3(.1,.34,.32) * smoothstep(.05, .0, ca) * .5; float white = clamp(wk.b * .9 + ringed * .8 + sw * smoothstep(.5, .6, soft(q * .06).r) * .7, 0., 1.);
    float f1 = soft(q * .0075 + 3.).r * .72 + soft(q * .022).g * .28, cut = 1.0 - uFoam * .72, fm = smoothstep(cut, cut + .03, f1 + .2) * (1. - smoothstep(.15, .9, wk.b) * .92); vec4 cell = soft(q * .16), cell2 = soft(q * .4);
    vec3 suds = mix(vec3(.62,.3,.42), vec3(.78,.62,.68), smoothstep(.3, .62, cell.b * .55 + cell2.b * .45)); col = mix(col, suds, max(fm, white)); rough = mix(rough, .75, fm); gH += fm * (1.8 + cell.b * 2.2 + cell2.b * .8); diffuseColor.a = mix(.74, .98, max(fm, white));`,
  { transparent: true, env: 0.4, extra: { uWake: uniforms.uWake, uWakeBox: uniforms.uWakeBox, uPlug: { value: new THREE.Vector2(plug.x, plug.z) }, uTap: { value: new THREE.Vector2(drip.x, drip.z) }, uFoam: foam, uDrain: drain, uRing: ringR }, head: 'uniform sampler2D uWake; uniform vec4 uWakeBox; uniform vec2 uPlug, uTap; uniform float uFoam, uDrain, uRing;' }));
  water.receiveShadow = true; water.renderOrder = 1; stage.show(water);
  const stream = stage.add([S(new THREE.CylinderGeometry(3.4, 4.6, 1, 20, 1, true), { c: 0xbff4f6, r: 0.05, e: GLOW.inner })], { mat: new THREE.MeshPhysicalMaterial({ color: 0xc8f6f8, transparent: true, opacity: 0.62, roughness: 0.05, envMapIntensity: 1.2 }), cast: false }); stream.position.set(0, 0, -229.6);
  // Heaps of foam that burst when you hit them, and bubbles in the air
  const heaps = range(touch ? 70 : 130, () => { for (;;) { const x = rand(-88, 88), z = rand(-230, 206); if (Math.hypot(x - plug.x, z - plug.z) < 30 || Math.hypot(x, z + 226) < 18) continue; return { x, z, s: 0, big: rand(1.1, 2.9), wait: 0, h: rand(0, 6) }; } }), hm = new THREE.InstancedMesh(puff(), stage.kit, heaps.length); hm.castShadow = hm.receiveShadow = true; hm.frustumCulled = false; stage.show(hm);
  const BUB = touch ? 26 : 60, bm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN, vV; void main(){ vec4 w = instanceMatrix * vec4(position, 1.); vec4 v = viewMatrix * w; vN = normalize(mat3(viewMatrix) * mat3(instanceMatrix) * normal); vV = normalize(-v.xyz); gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec3 vN, vV; void main(){ float f = 1. - abs(dot(vN, vV)); vec3 c = .5 + .5 * cos(6.283 * (f * 1.6 + vN.y * .4 + vec3(0., .33, .67))); float s = pow(max(0., dot(normalize(vN), normalize(vec3(-.4, .7, .55)))), 60.); gl_FragColor = vec4(mix(c, vec3(1.), .35) + s * 2., .08 + f * f * .62 + s); }' }), BUB), bubbles = range(BUB, () => ({ x: rand(-90, 90), z: rand(-230, 200), y: rand(-10, 30), s: rand(0.5, 1.7), p: rand(0, 6), v: rand(1.5, 4) })); bm.frustumCulled = false; bm.renderOrder = 5; stage.show(bm);
  const M = new THREE.Matrix4(), V3 = new THREE.Vector3(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0); let wake = null, t = 0;

  voice(stage, jumpAt(T, 13), (sound, near, pan) => sound.one('board', 0.8 * near, pan));
  return stage.scene({
    party, pool: T.sea, stand: (x, z) => T.lay(x, z) > -1 && stage.top.road(x, z) > 0.2 && !stage.top.blocked(x, z, 1.2),
    models: { post: 0xdfe6ea, props, breaks, bits, herds: { frog: [frog, 0.7] }, crowd, crowdColors, toys: { duck: (k) => join(duck(4.4, [0xffc928, 0xff8fb4, 0x7fd8f0][k % 3])) } },
    happen(e, { sound, race, pan }) { if (e.type === 'drip') { wake?.drop(drip.x, drip.z, 2.5); if (race) sound.one('splash', 0.16, pan, 1.5); } if (e.type === 'tide' && race) { if (e.lap === 2) { sound.one('squelch', 0.7, 0, 0.4); sound.one('squelch', 0.6, 0, 0.55); } else sound.one('splash', 0.5, 0, 0.6); } },
    update(dt, { focus, fx, race, wake: W }) {
      wake = W; t += dt; const H = stage.hazards, F = H.list[0], y = T.sea.y, wet = Math.min(1, Math.max(0, (y - TUB) * 0.8)); water.position.y = y; water.visible = y > TUB - 0.9; stage.wet.value = wet;
      foam.value += ((F.lap === 1 ? 1 : F.lap ? 0.25 : 0.34) - foam.value) * Math.min(1, dt * 0.7); drain.value += ((F.lap === 2 ? 1 : 0.22) - drain.value) * Math.min(1, dt); const R = H.of('drip')[0]; ringR.value = R.on ? R.r : -9;
      const flow = F.lap === 2 ? 0 : 1, top = 16.4, low = Math.max(TUB, y); stream.visible = flow > 0; stream.scale.set(1, top - low, 1); stream.position.y = (top + low) / 2; if (flow && Math.hypot(focus.x, focus.z + 226) < 90 && Math.random() < dt * 40) { fx.emit('drop', rand(-3, 3), y + 0.3, -229 + rand(-3, 3), rand(-4, 4), 2, rand(-4, 4), 0.8); if (Math.random() < 0.2) W?.drop(rand(-3, 3), -228, 0.5); }
      heaps.forEach((p, k) => {
        p.wait = Math.max(0, p.wait - dt); if (p.s > 0.5) for (const c of race.cars) if (Math.abs(c.x - p.x) < 3.4 && Math.abs(c.z - p.z) < 3.4 && c.y < y + 3) { p.s = 0; p.wait = rand(4, 9); for (let q = 0; q < 12; q++) fx.emit('suds', p.x, y + 1.4, p.z, Math.cos(q) * 8 + c.vx * 0.3, 3, Math.sin(q) * 8 + c.vz * 0.3); break; }
        const want = p.wait || y < TUB + 0.6 ? 0 : p.big * (F.lap === 1 ? 1 : k % 4 ? 0 : 0.7); p.s += (want - p.s) * Math.min(1, dt * 1.6); hm.setMatrixAt(k, M.compose(V3.set(p.x + Math.sin(t * 0.4 + p.h) * 0.8, y - 0.5 + Math.sin(t * 1.3 + p.h) * 0.12, p.z), Q.setFromAxisAngle(UP, p.h), SC.setScalar(Math.max(0.001, p.s))));
      }); hm.instanceMatrix.needsUpdate = true;
      bubbles.forEach((b, k) => { b.y += b.v * dt; if (b.y > 34) { b.y = y; b.x = rand(-90, 90); b.z = rand(-230, 200); } bm.setMatrixAt(k, M.compose(V3.set(b.x + Math.sin(t * 0.7 + b.p) * 2.4, b.y, b.z + Math.cos(t * 0.5 + b.p) * 2), Q.identity(), SC.setScalar(b.s * Math.min(1, (34 - b.y) * 0.5)))); }); bm.instanceMatrix.needsUpdate = true;
    },
  });
}

// Three bulbs round a bathroom mirror, and bottles of bubble bath
const partySpec = () => ({
  tall: 14, idle: [1.1, 0.85, 0.5], dark: [0.16, 0.12, 0.08], lamp: { r: 2.1, gap: 7.6, y: 1, z: 1.4 }, stick: { c: 0xdfe6ea, m: 0.9, r: 0.2 },
  board: () => [S(rbox(27, 8.4, 1.4, 1.8, 5), { c: 0xff8fb4, r: 0.2 }, 0, 0, 0), S(rbox(25.4, 6.8, 1.6, 1.4, 5), { c: 0xffd9e4, r: 0.16 }, 0, 0, 0.1), ...[-1, 0, 1].map((k) => S(ring(2.6, 0.5, 34, 10), CHROME, k * 7.6, 1, 1.1))],
  sign: { text: 'Bath time', w: 22, h: 2.6, y: -2.5, z: 1.02, bg: '#fff7ee', ink: '#18a7a4', size: 0.82 },
  legs: (h) => [S(rod(0.8, h + 1, 0.8, 16), CHROME, 0, h / 2, 0), S(lathe([[0, 0], [2.4, 0], [2.4, 0.5], [1, 1.2], [0, 1.2]], 26), CHROME)],
  foot: () => [S(rbox(3, 1.2, 2, 0.5, 4), { c: 0x8fdcc8, r: 0.2 }, 0, 0.6, 0)], flag: ['#18a7a4', '#ffffff'],
  popper: (n) => [S(lathe([[0, 0], [2.2, 0], [2.4, 0.5], [2.9, 6], [2.6, 6], [2.2, 1], [0, 1]], 34), { c: n ? 0x5cc4ee : 0xffd25a, r: 0.15 })],
  bottle: (n) => [S(lathe([[0, 0], [2.5, 0], [2.8, 0.6], [2.8, 7.4], [2, 9.4], [1.1, 10.4], [1.1, 11.6], [0, 11.6]], 40), { c: n ? 0xff5f8f : 0x7a4fe0, r: 0.1 }), S(new THREE.CylinderGeometry(2.9, 2.9, 3.6, 40, 1, true), { c: 0xfff7ee, r: 0.5 }, 0, 4.2, 0), S(rod(1.3, 1.6, 1.3, 22), WHITE, 0, 12.2, 0)],
  cup: () => [S(lathe([[0, 0], [3.4, 0], [3.4, 0.8], [2.4, 2], [2.4, 3], [0, 3]], 40), { c: 0xf0bc48, m: 0.95, r: 0.16 }), ...put(duck(3.4, 0xf0bc48), 0, 3.1, 0, -0.9).map((g) => g)], up: [6.4, 13, 9],
});
void ball; void tube; void PINK;
