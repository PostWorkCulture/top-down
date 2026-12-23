// Draws the classroom: two pale desks in the sun, a chalkboard road, rulers that bend, and somebody's drawing that won't keep still.
import * as THREE from 'three';
import { shape as S, picture, range, rbox, ball, rod, ring, lathe, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, tunnel, skin, vault, plank, under, surface, poster, text, along, signal, frameAt, rolls } from '../stage-kit.js';
import { stack, book } from '../launch.js';
import { STEEL, YEL, RED, BLUE, PINE, WAX, KINDS, SOLIDS, crayon, hexRod, crowd, crowdColors, frog, props, breaks, bits, stub, stapler } from './desk-things.js';

export const look = {
  background: 0x9fb8c4, env: 0.42, sunDir: [-0.55, 0.8, -0.24], hemi: [0xe8f3ff, 0xd8b48a, 0.8], sun: [0xfff0cf, 2.9],
  // Tall classroom windows
  shade: `vec2 g = w.xz - uSunDir.xz / uSunDir.y * w.y, q = vec2(g.x * .9 + g.y * .43, g.y * .9 - g.x * .43) / vec2(150., 240.) + vec2(.35, .2), f = abs(fract(q) - .5);
          float pane = smoothstep(.33, .37, f.x) + smoothstep(.41, .44, f.y) + smoothstep(.022, .012, f.x) * .8 + smoothstep(.016, .008, abs(f.y - .14)) * .8; c *= mix(vec3(1.06,1.03,.95), vec3(.6,.66,.82), clamp(pane, 0., 1.) * .8);`,
};

const TOP = -0.4, SEAT = -28, FLOOR = -118;
const walls = wallsOf((L) => {
  const pencil = (c) => [S(hexRod(0.95, L * 0.86).rotateZ(HALF), { c, r: 0.35 }, -L * 0.07, 0.95, 0), S(rod(0.95, L * 0.08, 0.5, 14).rotateZ(-HALF), PINE, L * 0.4, 0.95, 0), S(rod(0.5, L * 0.06, 0.12, 10).rotateZ(-HALF), { c, r: 0.4 }, L * 0.465, 0.95, 0)];
  return { straight: [pencil(0xffc21e), pencil(0xe23a34), pencil(0xffc21e), pencil(0x2f6fe0)], bend: range(4, (k) => S(rbox(L / 4 - 0.08, 1.9, 1.8, 0.34, 3), { c: k % 2 ? 0x3f7fe0 : 0xff8fae, r: 0.85 }, (k - 1.5) * (L / 4), 0.95, 0)), air: [S(rbox(L, 1.8, 0.7, 0.2, 2), { c: 0x2fae8a, r: 0.25 }, 0, 0.95, 0), ...range(5, (k) => S(rbox(0.14, 0.7, 0.76, 0.05, 1), { c: 0xffffff, r: 0.5 }, (k - 2) * (L / 5), 1.5, 0))] };
});

export async function build(ctx) {
  const { T, map, uniforms } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 47, walls, road: { dark: [0.012, 0.045, 0.034], light: [0.026, 0.085, 0.062], stitch: [0.86, 0.9, 0.84], ribbon: [0.06, 0.16, 0.45] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);

  /* ---------- Desks, chair and floor ---------- */
  const [near, far] = map.ground.map((q) => q.box), desk = `vec4 a = n(vec2(p.x * .006, p.y * .05)), b = n(vec2(p.x * .02, p.y * .3)), c = n(p * .01); float g = sin((a.r * 7. + p.y * .16 + b.g) * 3.4); col = mix(vec3(.5,.34,.18), vec3(.64,.47,.28), smoothstep(-1., 1., g) * .5 + b.r * .4) * (.86 + c.r * .22); rough = .38 + b.b * .2; gH = g * .04 * show;
    // Years of compass points and hearts
    for (int i = 0; i < 12; i++) { float f = float(i); vec2 o = vec2(h(f * 7.3) - .5, h(f * 2.9 + .4) - .5) * vec2(320., 640.) + vec2(0., -20.), q = (p - o) / 7.; float t = h(f) * 6., cs = cos(t), sn = sin(t); q = mat2(cs, sn, -sn, cs) * q; float d = i % 3 == 0 ? abs(length(vec2(q.x, q.y + .5 - sqrt(abs(q.x)) * .62)) - .95) : i % 3 == 1 ? min(min(seg(q, vec2(-1.,1.), vec2(0.,-1.)), seg(q, vec2(0.,-1.), vec2(1.,1.))), seg(q, vec2(-.55,.2), vec2(.55,.2))) : abs(length(q) - .8 - .2 * sin(atan(q.y, q.x) * 5.)); float m = smoothstep(.13, .06, d); col = mix(col, i % 2 == 0 ? vec3(.2,.12,.06) : vec3(.07,.12,.36), m * .75); gH -= m * .5; }`;
  for (const q of [near, far]) { stage.sheet(q, TOP, desk, { body: { c: 0xb98a55, r: 0.45, g: 'wood' }, thick: 9, edge: 3, env: 0.4 }); stage.add([S(rbox(q[2] - q[0] - 8, 2.4, q[3] - q[1] - 8, 1, 2), { c: 0x2a4f86, r: 0.4 }, 0, TOP - 10, (q[1] + q[3]) / 2), ...[-1, 1].flatMap((s) => [q[1] + 16, q[3] - 16].map((z) => S(rod(4.4, FLOOR * -1, 4.4, 16), { c: 0x2a4f86, r: 0.35, m: 0.3 }, s * 158, FLOOR / 2 - 6, z)))]); }
  const seat = map.ground[2].box; stage.sheet(seat, SEAT - 0.02, `float a = n(p * .3).r, b = n(p * .02).g; col = mix(vec3(.04,.2,.56), vec3(.07,.28,.68), b) * (.9 + a * .2); rough = .42; gH = a * .06 * show; vec2 q = (p - vec2(33., 393.)) / vec2(112., 76.); float dip = smoothstep(1.05, .7, length(q)); col *= 1. - dip * .1; gH -= dip * .6;`, { body: { c: 0x1f5fd0, r: 0.4 }, thick: 5, edge: 2.4, env: 0.4 });
  stage.add([S(rbox(12, 74, 170, 5, 5), { c: 0x1f5fd0, r: 0.4 }, seat[0] - 12, SEAT + 34, 393, 0, 0, 0.12), ...[316, 470].flatMap((z) => [S(tube([[seat[0] - 9, SEAT + 20, z], [seat[0] - 2, SEAT - 8, z], [seat[0] + 10, FLOOR, z]], 3, 24, 12), STEEL), S(rod(3, 92, 3, 14), STEEL, 150, SEAT - 50, z)])]);
  stage.floor(`vec2 q = vP / 62., f = abs(fract(q) - .5); float a = n(vP * .004).r, id = h(floor(q)); c = mix(vec3(.2,.25,.24), vec3(.28,.33,.3), id * .6 + a * .4) * (1. - smoothstep(.46, .5, max(f.x, f.y)) * .35); vec2 s = vec2(vP.x * .9 + vP.y * .43, vP.y * .9 - vP.x * .43) / vec2(150., 240.); c *= .75 + .7 * smoothstep(.36, .3, abs(fract(s.x) - .5)) * smoothstep(.44, .38, abs(fract(s.y) - .5));`, { y: FLOOR });

  /* ---------- The drawing ---------- */
  const PB = [-173, -324, -20, -92], W = PB[2] - PB[0], D = PB[3] - PB[1], art = picture(1024, Math.round((1024 * D) / W), (g, w, h) => doodles(g, w, h)); art.wrapS = art.wrapT = THREE.ClampToEdgeWrapping;
  stage.add([S(rbox(W + 0.6, 0.3, D + 0.6, 0.1, 1), { c: 0xd8d2c4, r: 0.95 }, (PB[0] + PB[2]) / 2, TOP + 0.02, (PB[1] + PB[3]) / 2)], { cast: false });
  stage.sheet(PB, TOP + 0.19, `vec2 q = (p - uAt.xy) / uAt.zw; float beat = floor(uTime * 5.); vec2 boil = (soft(p * .021 + beat * .37).rg - .5) * .02; vec4 d = texture2D(uArt, vec2(q.x, 1. - q.y) + boil * .55); float f = n(p * .12).r, k = n(p * .7).g; col = d.rgb * vec3(.68,.66,.62) * (.93 + f * .1); rough = .95; gH = (f * .5 + k * .35) * show;
    float crease = smoothstep(.5, .0, abs(p.x - uAt.x - uAt.z * .5)) + smoothstep(.5, .0, abs(p.y - uAt.y - uAt.w * .5)); col *= 1. - crease * .14;`, { extra: { uArt: { value: art }, uAt: { value: new THREE.Vector4(PB[0], PB[1], W, D) } }, head: 'uniform sampler2D uArt; uniform vec4 uAt;', env: 0.2 });
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS); stage.motes(150);
  stage.litter([0xf0c890, 0xe23a34, 0xf4d6a4, 0x2f6fe0], 420, [0.3, 0.8], { geo: new THREE.ConeGeometry(1, 0.5, 9, 1, true, 0, TAU * 0.7), mat: new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.2 }) });

  /* ---------- Through things ---------- */
  const P = { w: 13.2, h: 11.6 }, V = vault(31, 15, 13.4, -0.5, 0.8), of = (k) => T.covers.find((C) => C.kind === k), caseC = of('case'), tent = of('tent');
  stage.covers({
    case: (C) => { const zip = (o) => range(Math.floor((C.to - C.from) / 1.1), (k) => along(T, C.from + k * 1.1, o, 13.6)); return [...tunnel(T, C, { ...P, t: 1.8, look: { c: 0x7a4fe0, r: 0.9, g: 'fur' }, lining: 0xffc21e, ends: { look: { c: 0xffc21e, r: 0.6 }, t: 0.8, up: 0.2 } }), S(tube(zip(0), 0.9, 90, 8), { c: 0x26282c, r: 0.7 }), ...zip(0).filter((_, k) => k % 2 === 0).map((p) => S(rbox(1.2, 0.5, 1.6, 0.2, 1), STEEL, p[0], p[1] + 0.8, p[2])), S(rbox(3, 1, 5, 0.6, 3), STEEL, ...along(T, C.to - 8, 0, 15))]; },
    tent: () => [],
  });
  const starry = picture(1024, 512, (g, w, h) => { g.fillStyle = '#7a4fe0'; g.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { const x = ((k * 397) % 1000) + 12, y = ((k * 233) % 500) + 6, r = 26 + (k % 3) * 12; g.fillStyle = ['#ffc21e', '#ff7ab0', '#5cd0f0', '#ffffff'][k % 4]; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - HALF + k, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); } });
  stage.show(skin(T, caseC.from + 2, caseC.to - 2, V, [0.05, 0.45], starry, 1)); stage.show(skin(T, caseC.from + 2, caseC.to - 2, V, [0.55, 0.95], starry, 1));
  // An exercise book standing open like a tent
  { const L = (tent.to - tent.from) * T.step, f = frameAt(T, Math.round((tent.from + tent.to) / 2) % T.n), a = Math.atan2(15.4, 17.4), w = 24; stage.group.add(f); const cover = picture(768, 640, (g, W2, H2) => { g.fillStyle = '#1f7ad0'; g.fillRect(0, 0, W2, H2); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 3; for (let k = 0; k < 40; k++) { g.beginPath(); g.moveTo(k * 40 - 640, 0); g.lineTo(k * 40, H2); g.stroke(); } g.fillStyle = '#fffaf0'; g.fillRect(120, 150, W2 - 240, 300); g.strokeStyle = '#e23a34'; g.lineWidth = 6; g.strokeRect(134, 164, W2 - 268, 272); g.fillStyle = '#1c2a6a'; text(g, 130); g.fillText('Maths', W2 / 2, 262); g.font = '400 56px "Barlow Condensed", sans-serif'; g.fillText('Do not drive through', W2 / 2, 372); });
    for (const s of [-1, 1]) { stage.add([S(rbox(w, 0.8, L, 0.3, 2), { c: 0x1f7ad0, r: 0.5 }, s * 8.7, 7.7, 0, 0, 0, -s * a), S(rbox(w - 1.4, 1, L - 2, 0.3, 1), { c: 0xf6f0e0, r: 0.95, g: 'paper' }, s * 8.1, 7, 0, 0, 0, -s * a)], { parent: f }); const m = poster(cover, L, w - 1.5, 0, 0, 0); m.rotation.set(0, 0, 0); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -s), new THREE.Vector3(-s * Math.cos(a), Math.sin(a), 0), new THREE.Vector3(s * Math.sin(a), Math.cos(a), 0))); m.position.set(s * (8.7 + Math.sin(a) * 0.45), 7.7 + Math.cos(a) * 0.45, 0); f.add(m); }
    stage.add([S(rbox(2.2, 1.6, L + 0.4, 0.7, 3), { c: 0x155a9c, r: 0.5 }, 0, 15.7, 0)], { parent: f }); }

  stack(stage, 18.98, 23.98, { looks: [0x1f3f8f, 0xffc21e, 0xe23a34, 0x2fa85a, 0x8a4fd8, 0xff8a2a].map((c) => ({ c, r: 0.5 })), high: 3.6, long: 26, layer: book, ground: TOP });

  /* ---------- Rulers ---------- */
  const marks = (a, b) => (k, s, lat) => (Math.abs(lat) > 3 && s !== 0 && k % 6 < 1 ? b : a), OUT = [[-4.95, -0.9], [-4.95, 0], [-3.3, 0], [3.3, 0], [4.95, 0], [4.95, -0.9], [-4.95, -0.9]], [edge, glue] = T.branches;
  stage.add([...plank(T, edge, OUT, { c: marks(0xf2c878, 0x4a2f16), r: 0.45, g: 'wood' }), ...plank(T, glue, OUT, { c: marks(0x5fd0a8, 0x0f4f3a), r: 0.18 }), ...[...under(T, edge, 34, 52), ...under(T, glue, 34, 46)].filter((q) => q.y > 1.6 && stage.top.road(q.x, q.z, 8) > 0).flatMap((q, k) => [S(rbox(9, q.y + 0.2, 8, 0.8, 3), { c: WAX[k % 7], r: 0.6 }, q.x, (q.y - 1.3) / 2 - 0.2, q.z, 0, q.turn)])]);
  // Under each big jump, a ruler that twangs
  const springs = T.jumps.filter((J) => J.spring && J.lip < T.n).map((J) => { const b = (J.lip - 30 + T.n) % T.n, f = frameAt(T, b, 0, -0.55), len = Math.hypot(T.x[J.lip] - T.x[b], T.z[J.lip] - T.z[b]) + 7, tilt = Math.atan2(T.y[J.lip] - T.y[b], len - 7), arm = new THREE.Group(); f.add(arm); stage.group.add(f); f.rotation.y = -Math.atan2(T.tz[b], T.tx[b]) - HALF + 0; stage.add([S(rbox(29.4, 0.9, len, 0.3, 2), { c: 0xf2c878, r: 0.45, g: 'wood' }, 0, 0, -len / 2), ...range(Math.floor(len / 1.6), (k) => [-1, 1].map((s) => S(rbox(k % 5 ? 1 : 1.8, 0.1, 0.24, 0.04, 1), { c: 0x3a2412, r: 0.8 }, s * (14.7 - (k % 5 ? 0.5 : 0.9)), 0.46, -1 - k * 1.6))).flat()], { parent: arm }); arm.rotation.x = tilt; return { J, arm, tilt, t: 9 }; });

  /* ---------- Machines ---------- */
  let t = 0; const globe = picture(1024, 512, (g, w, h) => { g.fillStyle = '#2f86d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#6cc04a'; for (const [x, y, a, b, r] of [[210, 170, 90, 70, 0.4], [270, 330, 50, 96, 0.2], [530, 190, 62, 50, 0], [560, 320, 66, 92, -0.2], [740, 170, 150, 74, 0.1], [860, 370, 62, 40, 0.1], [60, 130, 40, 34, 0]]) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + a * 0.6, y - b * 0.4, a * 0.5, b * 0.6, r + 0.6, 0, TAU); g.fill(); } g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 34, w, 34); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let k = 1; k < 12; k++) { g.beginPath(); g.moveTo((k * w) / 12, 0); g.lineTo((k * w) / 12, h); g.stroke(); } for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(0, (k * h) / 6); g.lineTo(w, (k * h) / 6); g.stroke(); } });
  const world = new THREE.MeshStandardMaterial({ map: globe, roughness: 0.25, envMapIntensity: 0.6 }), G0 = map.things.find((q) => q.kind === 'stand'), still = new THREE.Mesh(new THREE.SphereGeometry(14, 48, 32), world); still.position.set(G0.x, TOP + 25, G0.z); still.castShadow = true; stage.show(still);
  const machines = {
    stapler: (H) => { const s = Math.sign(H.lat), base = frameAt(T, H.i), arm = new THREE.Group(), pivot = Math.abs(H.lat) + 26, m = stapler(); base.rotation.y += s < 0 ? Math.PI : 0; base.add(arm); arm.position.set(pivot, 4.4, 0); stage.group.add(base); stage.add(m.arm, { parent: arm }); const b = stage.add(m.base, { parent: base }); b.position.x = pivot; const lamp = signal(stage, H, s * 13.6); return () => { arm.rotation.z = -(1 - H.k) * 0.58 + H.k * 0.07 - (H.warn ? Math.sin(t * 40) * 0.012 : 0); lamp(t); }; },
    stub: (H) => { const g = new THREE.Group(), m = stage.add(stub(H.D.side > 0 ? 0x2f6fe0 : 0xffc21e), { parent: g }); stage.group.add(g); return () => { g.visible = H.on; if (!H.on) return; g.position.set(H.x, H.y + 2.6, H.z); g.scale.setScalar(Math.max(0.01, H.size)); g.rotation.set(0, -Math.atan2(T.tz[H.i], T.tx[H.i]), 0); m.rotation.set(0, 0, 0); m.rotation.order = 'XYZ'; m.quaternion.setFromEuler(new THREE.Euler(-H.D.side * H.roll, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -HALF)); }; },
    globe: (H) => { const roll = rolls(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(H.r, 48, 32), world); m.castShadow = true; return m; })(H, stage); return (dt) => { still.visible = !H.on; roll(dt); }; },
  };
  void surface; void lathe; void ring; void ball; void slab; void crayon; void YEL; void RED; void BLUE;
  for (const q of springs) (stage.launchers ??= []).push({ x: T.x[q.J.lip], z: T.z[q.J.lip], update() {}, fire(e, { sound, near, pan, race, mine, shake }) { if (race) { sound.one('ruler', 0.85 * near, pan, 1); if (mine) shake(0.6); } } });
  return stage.scene({
    party, machines, models: { post: 0xe0b27a, props, breaks, bits, herds: { frog: [frog, 0.6] }, crowd, crowdColors },
    happen(e, { sound, race, k }) { if (e.type === 'boing' && e.kind === 'spring') for (const q of springs) if (Math.hypot(T.x[q.J.lip] - e.x, T.z[q.J.lip] - e.z) < 40) q.t = 0; if (e.type === 'lastlap' && race) for (let n = 0; n < 9; n++) setTimeout(() => sound.one('ding', 0.16, 0, 1.9 + (n % 2) * 0.12), n * 95); void k; },
    update(dt) { t += dt; for (const q of springs) { q.t += dt; q.arm.rotation.x = q.tilt + Math.sin(q.t * 52) * Math.exp(-q.t * 4.5) * 0.07; } },
  });
}

// Felt-pen drawings, done by somebody small
function doodles(g, w, h) {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; const pen = (c, l = 9) => { g.strokeStyle = c; g.lineWidth = l; }, path = (...p) => { g.beginPath(); p.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }, oval = (x, y, a, b = a, r = 0, s = 0, e = TAU) => { g.beginPath(); g.ellipse(x, y, a, b, r, s, e); g.stroke(); }, wash = (c, x, y, a, b) => { g.save(); g.globalAlpha = 0.85; pen(c, 15); g.beginPath(); for (let k = 0; k <= 22; k++) { const f = k / 11 - 1, q = Math.sqrt(Math.max(0, 1 - f * f)) * a; g.lineTo(x + (k % 2 ? q : -q), y + f * b); } g.stroke(); g.restore(); };
  // sun, clouds and a rainbow
  wash('#ffd23a', 130, 130, 74, 74); pen('#ff9a1e', 10); oval(130, 130, 78); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; path([130 + Math.cos(a) * 98, 130 + Math.sin(a) * 98], [130 + Math.cos(a) * 138, 130 + Math.sin(a) * 138]); } pen('#1c1c28', 7); oval(106, 116, 6); oval(152, 116, 6); oval(130, 138, 30, 22, 0, 0.2, Math.PI - 0.2);
  ['#e5322c', '#ff8a2a', '#ffd21e', '#2fa85a', '#2f7fe0', '#8a4fd8'].forEach((c, k) => { pen(c, 17); oval(720, 330, 250 - k * 19, 210 - k * 19, 0, Math.PI, TAU); }); pen('#6aa8e0', 9); for (const [x, y] of [[470, 330], [960, 330]]) for (const [a, b, r] of [[-34, 0, 30], [0, -16, 38], [36, 2, 30]]) oval(x + a, y + b, r);
  // a house, a tree and a family
  wash('#ff8f7a', 250, 640, 104, 84); pen('#1c1c28', 10); path([140, 560], [140, 730], [360, 730], [360, 560], [140, 560], [250, 450], [360, 560]); pen('#8a4a22', 10); path([225, 730], [225, 660], [275, 660], [275, 730]); pen('#2f7fe0', 8); g.strokeRect(165, 590, 46, 42); g.strokeRect(290, 590, 46, 42); pen('#777788', 7); path([310, 500], [310, 450], [336, 450], [336, 526]); for (let k = 0; k < 3; k++) oval(330 + k * 26, 420 - k * 34, 14 + k * 6);
  wash('#4ab04a', 520, 590, 84, 74); pen('#8a4a22', 18); path([520, 660], [520, 760]); pen('#e5322c', 9); for (const [x, y] of [[490, 570], [548, 600], [520, 540]]) oval(x, y, 11);
  // a rocket, a cat, a dinosaur
  wash('#d8dce8', 850, 660, 42, 92); pen('#1c1c28', 9); path([808, 740], [808, 620], [850, 540], [892, 620], [892, 740], [808, 740]); pen('#e5322c', 11); path([808, 690], [768, 760], [808, 740]); path([892, 690], [932, 760], [892, 740]); pen('#2f7fe0', 9); oval(850, 640, 20); pen('#ff8a2a', 12); path([826, 750], [838, 810], [850, 762], [862, 822], [876, 750]);
  pen('#ff8a2a', 11); oval(200, 1000, 62, 54); path([150, 968], [146, 914], [184, 950]); path([250, 968], [254, 914], [216, 950]); oval(230, 1110, 88, 62); path([312, 1100], [372, 1050], [360, 1006]); pen('#1c1c28', 7); oval(180, 994, 6); oval(220, 994, 6); path([200, 1012], [200, 1022]); for (const s of [-1, 1]) for (const y of [-8, 8]) path([200 + s * 24, 1020], [200 + s * 78, 1020 + y]);
  wash('#8ad05a', 690, 1090, 118, 62); pen('#2f7a2a', 10); oval(690, 1090, 126, 70); path([800, 1050], [850, 960], [910, 950], [920, 990], [860, 1010], [812, 1080]); path([566, 1080], [490, 1140], [580, 1118]); for (const x of [630, 740]) path([x, 1150], [x, 1210], [x + 34, 1210]); pen('#e5322c', 8); for (let k = 0; k < 6; k++) path([600 + k * 36, 1036 - Math.sin(k * 0.6) * 18], [618 + k * 36, 996 - Math.sin(k * 0.6) * 18], [636 + k * 36, 1034 - Math.sin(k * 0.6) * 18]); pen('#1c1c28', 7); oval(884, 968, 5);
  // flowers, hearts, stars and noughts and crosses
  for (const [x, y, c] of [[90, 850, '#ff5fa0'], [430, 860, '#8a4fd8'], [960, 880, '#ff8a2a'], [80, 1330, '#2f7fe0'], [470, 1360, '#ff5fa0'], [930, 1330, '#e5322c']]) { pen('#2fa85a', 8); path([x, y + 24], [x + 6, y + 100]); pen(c, 9); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; oval(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 13); } pen('#ffd21e', 12); oval(x, y, 8); }
  for (const [x, y, r] of [[420, 180, 30], [600, 900, 26], [330, 1290, 34], [700, 1390, 28]]) { pen('#e5322c', 9); g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.8, y - r * 1.6, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.6, x + r * 2, y - r * 0.4, x, y + r); g.stroke(); }
  for (const [x, y, r] of [[330, 80, 30], [560, 120, 24], [980, 560, 26], [430, 1000, 30], [980, 1150, 28], [180, 1430, 30]]) { pen('#ffb01e', 8); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU * 0.4 - HALF; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); }
  pen('#2f3f7a', 8); for (const k of [0, 1]) { path([590 + k * 46, 1250], [590 + k * 46, 1390]); path([546, 1296 + k * 46], [680, 1296 + k * 46]); } pen('#e5322c', 8); path([554, 1262], [580, 1286]); path([580, 1262], [554, 1286]); path([600, 1306], [626, 1332]); path([626, 1306], [600, 1332]); pen('#2f7fe0', 8); oval(659, 1274, 14); oval(567, 1366, 14);
  g.fillStyle = '#1c2a6a'; g.save(); g.translate(300, h - 60); g.rotate(-0.04); text(g, 92, 'italic 700'); g.fillText('My world by Bubbles', 60, 0); g.restore();
}

// The start lights are three big drawing pins on a chalkboard
const partySpec = () => ({
  tall: 13.8, idle: [0.9, 0.62, 0.12], dark: [0.12, 0.1, 0.06], lamp: { r: 2, gap: 7.8, y: 0.9, z: 1.3, flat: 0.6 }, stick: { c: 0xe0b27a, r: 0.5 },
  board: () => [S(rbox(29, 9, 1.2, 0.5, 3), PINE, 0, 0, -0.2), S(rbox(26.8, 7, 1.3, 0.3, 2), { c: 0x1f4a3a, r: 0.9 }, 0, 0, 0), ...[-1, 0, 1].map((k) => S(ring(2.3, 0.36, 30, 8), { c: 0xe8ecef, r: 0.4 }, k * 7.8, 0.9, 0.8))],
  sign: { text: 'School desk', w: 24, h: 2.3, y: -2.35, z: 0.72, bg: '#1f4a3a', ink: '#f4f6ee', size: 0.94 },
  legs: (h) => [S(hexRod(1.15, h + 1), YEL, 0, h / 2 + 1.4, 0), S(rod(0.2, 2.6, 1.15, 16), PINE, 0, 0.6, 0), S(rbox(4.4, 2.2, 4.4, 0.6, 3), { c: 0xff8fae, r: 0.85 }, 0, 1.1, 0), S(rod(1.25, 1.6, 1.25, 20), STEEL, 0, h + 1.4, 0), S(rod(1.15, 1.6, 1.05, 20), { c: 0xff8fae, r: 0.9 }, 0, h + 3, 0)],
  foot: (n) => [S(rbox(4, 1.7, 2.6, 0.4, 3), { c: n % 2 ? 0x3f7fe0 : 0xff8fae, r: 0.85 }, 0, 0.85, 0)], flag: ['#1c2a6a', '#fffdf6'],
  popper: (n) => [S(lathe([[0, 0], [2.4, 0], [2.5, 0.4], [2.7, 6], [2.4, 6], [2.2, 0.8], [0, 0.8]], 34), { c: n ? 0xff8a2a : 0x2f7fe0, r: 0.3 }), S(ring(2.62, 0.2, 34, 6).rotateX(HALF), { c: 0xffffff, r: 0.4 }, 0, 4, 0)],
  bottle: () => [S(lathe([[0, 0], [2.4, 0], [2.6, 0.5], [2.6, 2.5], [2.6, 2.6], [2.6, 6.9], [2.6, 7], [2.5, 8], [1.2, 10], [0.9, 10.4], [0, 10.4]], 36), { c: (x, y) => (y > 2.55 && y < 6.95 ? 0x2f7fe0 : 0xf4f4f0), r: 0.3 }), S(rod(1, 2.4, 0.3, 18), { c: 0xff8a2a, r: 0.4 }, 0, 11.4, 0)],
  cup: () => [S(rbox(8, 2, 6, 0.6, 3), { c: 0xe23a34, r: 0.5 }, 0, 1, 0), S(rbox(7, 2, 5.4, 0.6, 3), { c: 0x2f6fe0, r: 0.5 }, 0, 3, 0), S(slab(range(10, (i) => { const a = (i / 10) * TAU + HALF, q = i % 2 ? 1.9 : 4.2; return [Math.cos(a) * q, Math.sin(a) * q]; }), 1.2, 0.3, 3), { c: 0xf0bc48, m: 0.95, r: 0.16 }, 0, 7.8, 0)], up: [6.2, 12.6, 12],
});
