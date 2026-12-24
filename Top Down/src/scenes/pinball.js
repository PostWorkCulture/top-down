// Draws the pinball table: black glass and neon, lights that run ahead of the leader, a scoreboard that counts everything,
// and the works underneath with springs, bulbs and wires.
import * as THREE from 'three';
import { shape as S, picture, range, rbox, ball, rod, ring, lathe, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, tunnel, vault, plank, under, along, text, frameAt, slides, rolls } from '../stage-kit.js';
import { CHROME, STEEL, BLACK, RED, YELLOW, IVORY, CYAN, PINK, COPPER, GOLD, RUBBER, BOARD, glow, starShape, KINDS, SOLIDS, bumperCap, crowd, crowdColors, spring, props, breaks, bits, plungerRod, steelBall } from './pinball-things.js';
import { stack, hoop } from '../launch.js';
import { GLOW } from '../light.js';

export const look = { background: 0x0a0618, exposure: 1.2, mood: 'lamp', env: 0.62, sunDir: [-0.34, 0.9, 0.22], hemi: [0xb0a4ff, 0x40205a, 1.0], sun: [0xfff0e0, 2.7] };

const TOP = -0.4, INSIDE = -24, FLOOR = -96;
const walls = wallsOf((L) => {
  const post = (x) => [S(rod(0.5, 2.3, 0.5, 12), IVORY, x, 1.1, 0), S(rod(0.72, 0.3, 0.6, 12), CHROME, x, 2.3, 0)], band = (c, y = 1.15) => S(rod(0.5, L, 0.5, 9).rotateZ(HALF), { c, r: 0.35 }, 0, y, 0);
  return { straight: [0xe0202e].map((c) => [band(c), post(-L / 2 + 0.7), post(L / 2 - 0.7)]), bend: [...range(4, (k) => S(rbox(L / 4 - 0.1, 1.9, 1.7, 0.36, 2), k % 2 ? { c: 0xe0202e, r: 0.2 } : IVORY, (k - 1.5) * (L / 4), 0.95, 0)), S(rod(0.24, L, 0.24, 8).rotateZ(HALF), CHROME, 0, 2.06, 0)], air: [S(rod(0.3, L, 0.3, 10).rotateZ(HALF), CHROME, 0, 2.3, 0), S(rod(0.3, L, 0.3, 10).rotateZ(HALF), CHROME, 0, 0.9, 0), S(rod(0.24, 2.4, 0.24, 8), CHROME, 0, 1.4, 0)] };
});

// The number everybody is adding to, in orange dots
class Score {
  constructor() { const c = document.createElement('canvas'); c.width = 768; c.height = 128; this.g = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.reset(); this.mat = new THREE.MeshBasicMaterial({ map: this.tex, color: new THREE.Color(1.5, 1.5, 1.5) }); }
  reset() { this.n = 0; this.show = 0; this.was = ''; this.say = ''; this.until = 0; this.t = 0; }
  add(n) { this.n += n; }
  word(w, secs = 2) { this.say = w; this.until = this.t + secs; }
  draw(dt) {
    this.t += dt; this.show += (this.n - this.show) * Math.min(1, dt * 6); if (this.n - this.show < 5) this.show = this.n; const on = this.t < this.until, s = on ? (Math.floor(this.t * 5) % 3 ? this.say : '') : String(Math.round(this.show / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, ','); if (s === this.was || (this.wait = (this.wait || 0) - dt) > 0) return; this.was = s; this.wait = 0.07;
    const { g } = this; g.fillStyle = '#160802'; g.fillRect(0, 0, 768, 128); g.fillStyle = '#ff8a1e'; text(g, 118, '700'); g.fillText(s, 384, 70); g.fillStyle = '#160802'; for (let x = 0; x < 768; x += 6) g.fillRect(x, 0, 1.6, 128); for (let y = 0; y < 128; y += 6) g.fillRect(0, y, 768, 1.6); this.tex.needsUpdate = true;
  }
}

const STAR = `float star(vec2 p, float R) { float a = atan(p.x, -p.y), k = 1.2566; a = abs(mod(a + k * .5, k) - k * .5); vec2 q = length(p) * vec2(sin(a), cos(a)); vec2 A = vec2(0., R), B = R * .42 * vec2(sin(k * .5), cos(k * .5)), e = B - A; return (e.x * (q.y - A.y) - e.y * (q.x - A.x)) / length(e); }`;

export async function build(ctx) {
  const { T, map, uniforms, touch } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 23, walls, road: { dark: [0.028, 0.022, 0.05], light: [0.06, 0.05, 0.1], stitch: [1, 0.82, 0.25], ribbon: [0.02, 0.2, 0.42] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);
  const [x0, z0, x1, z1] = map.table, r = stage.r, score = new Score();

  /* ---------- The playfield: printed art under glass ---------- */
  stage.sheet(map.table, TOP, `vec4 a = n(p * .009), b = n(p * .05); col = mix(vec3(.008,.005,.022), vec3(.03,.009,.055), a.r); rough = .24; vec2 o = p - vec2(4., -46.); float R = length(o), an = atan(o.y, o.x);
    float ray = step(.5, fract(an * 14. / 6.2832 + .02 * sin(R * .05))); vec3 rc = mix(vec3(.085,.014,.09), vec3(.012,.03,.12), smoothstep(30., 120., R)); col = mix(col, rc * (.3 + ray * .3), smoothstep(150., 96., R)); float edge = line((fract(an * 28. / 6.2832 + .04 * sin(R * .05)) - .5) * R * .2244 + .0, .0); vec2 ic = vec2(floor(R / 15.), mod(floor(an * 28. / 6.2832), 28.)); vec2 pc = vec2(fract(R / 15.) - .5, fract(an * 28. / 6.2832) - .5) * vec2(15., R * .2244); float hk = h(ic + 5.), dsc = smoothstep(2.2, 1.9, length(pc)) * step(45., R) * step(R, 90.) * step(.45, hk), rim = smoothstep(2.8, 2.5, length(pc)) * step(45., R) * step(R, 90.) * step(.45, hk); vec3 dc = hk > .82 ? vec3(1.,.7,.1) : hk > .63 ? vec3(.1,.8,1.) : vec3(1.,.15,.5); col = mix(col, vec3(.3,.29,.33), rim); col = mix(col, dc * .4, dsc); glow += dc * dsc * (.12 + 1.1 * step(.8, fract(uTime * .9 + ic.x * .21 + ic.y * .107))); col += edge * 0.; float rg = line(R - 30., .7) + line(R - 92., .7) + line(R - 122., 1.); glow += mix(vec3(1.,.15,.6), vec3(.1,.7,1.), step(60., R)) * rg * .8;
    vec2 g = p / 34.; vec2 id = floor(g); float k = h(id); vec2 c = (fract(g) - .5) * 34. - vec2(h(id + 3.) - .5, h(id + 9.) - .5) * 14.; float out1 = smoothstep(126., 150., R); float sd = star(c, 2.2 + k * 4.4); float st = smoothstep(.12, -.12, sd) * step(.74, k) * out1; col = mix(col, k > .8 ? vec3(.6,.36,.03) : k > .6 ? vec3(.03,.34,.5) : vec3(.5,.04,.26), st); glow += st * vec3(.3,.16,.05) * .5 * (.5 + .5 * sin(uTime * 2. + k * 40.));
    float swirl = smoothstep(.5, .54, n(p * .0055 + .37).g); col = mix(col, col * 1.05 + vec3(.005,.0,.011), swirl * out1); float ed = line(n(p * .0055 + .37).g - .52, .004); glow += vec3(.5,.1,1.) * ed * out1 * .05;
    vec2 q = abs(p - vec2(${((x0 + x1) / 2).toFixed(1)}, ${((z0 + z1) / 2).toFixed(1)})) - vec2(${((x1 - x0) / 2 - 7).toFixed(1)}, ${((z1 - z0) / 2 - 7).toFixed(1)}); float box = max(q.x, q.y); glow += mix(vec3(.1,.7,1.), vec3(1.,.1,.6), .5 + .5 * sin((p.x - p.y) * .05 - uTime * 2.4)) * line(box, .6) * 1.3; col *= 1. - smoothstep(0., .4, box) * .7;`, { body: BLACK, thick: 10, edge: 2.6, env: 0.45, head: STAR });
  // Chrome side rails, and the cabinet they sit on
  stage.add([...[x0 - 2, x1 + 2].flatMap((x) => [S(rbox(5, 9, z1 - z0 + 8, 1.6, 3), CHROME, x, 1.6, (z0 + z1) / 2), S(rbox(7, 74, z1 - z0 + 4, 2, 2), { c: 0x3a1a78, r: 0.4 }, x, -42, (z0 + z1) / 2)]), S(rbox(x1 - x0 + 10, 9, 5, 1.6, 3), CHROME, (x0 + x1) / 2, 1.6, z0 - 2), S(rbox(x1 - x0, 60, 6, 1.6, 2), { c: 0x26124e, r: 0.5 }, (x0 + x1) / 2, -40, z1 - 7)]);
  // The works: a wooden board thick with wires
  const wb = map.ground[0].box; stage.sheet(wb, INSIDE - 0.02, `vec4 a = n(vec2(p.x * .004, p.y * .06)), b = n(p * vec2(.03, .3)); float pl = floor(p.y / 26.); col = mix(vec3(.13,.072,.03), vec3(.24,.14,.062), a.r * .7 + b.g * .3) * (.86 + .2 * h(vec2(pl, 2.))); rough = .62; float gap = smoothstep(.3, .08, abs(fract(p.y / 26.) - .5) * 26. - 12.6); gH = b.g * .05 * show; col *= 1. - smoothstep(.2, 0., .5 * 26. - abs(fract(p.y / 26.) - .5) * 26.) * .6;
    for (int i = 0; i < 5; i++) { float f = float(i), y = p.y - 290. - f * 24. - sin(p.x * .03 + f * 1.7) * 9. - sin(p.x * .011 + f) * 7.; float d = abs(y), w = smoothstep(1.15, .95, d); vec3 wc = i == 0 ? vec3(.4,.03,.04) : vec3(.07,.055,.06); col *= 1. - smoothstep(2.6, .8, abs(y - .8)) * .35 * (1. - w); col = mix(col, wc * (1.25 - d * .55), w); gH += w * (1. - d * d * .7) * .8; rough = mix(rough, .35, w); }
    // the table's lights shine down through the holes
    vec2 lg = p / 56., li = floor(lg), le = (fract(lg) - .5) * 56. - (vec2(h(li + 1.), h(li + 4.)) - .5) * 18.; float lk = h(li + 2.), on = .3 + .7 * step(.45, fract(uTime * (.4 + lk * .5) + lk * 7.)); vec3 lc = vec3(1.,.72,.3); col *= .72; glow += (col * 1.6 + .02) * lc * smoothstep(21., 3., length(le)) * on * 1.5;
    vec2 g = fract(p / 52.) - .5; float sc = length(g * 52.); col = mix(col, vec3(.4,.38,.34), smoothstep(1.2, 1., sc)); col *= 1. - smoothstep(.2, .1, abs(g.x * 52. + g.y * 20.)) * smoothstep(1., .9, sc) * .7;`, { body: { c: 0x5a3416, r: 0.7, g: 'wood' }, thick: 6, edge: 1.4, env: 0.25 });
  stage.add([...[[wb[0] - 2, 0], [wb[2] + 2, 0]].map(([x]) => S(rbox(5, 22, wb[3] - wb[1] + 6, 1.4, 2), { c: 0x3a1a78, r: 0.4 }, x, INSIDE - 6, (wb[1] + wb[3]) / 2)), S(rbox(wb[2] - wb[0] + 8, 14, 5, 1.4, 2), { c: 0x3a1a78, r: 0.4 }, (wb[0] + wb[2]) / 2, INSIDE - 5, wb[3] + 2), S(rbox(wb[2] - wb[0], 60, wb[3] - wb[1] - 20, 2, 2), { c: 0x1c0e3a, r: 0.6 }, (wb[0] + wb[2]) / 2, INSIDE - 38, (wb[1] + wb[3]) / 2)]);
  // The arcade carpet
  stage.floor(`c = vec3(.008,.006,.03); vec2 g = vP / 62.; for (int i = 0; i < 2; i++) { float f = float(i); vec2 q = g * (1. + f * .7) + f * 4.3; vec2 id = floor(q); float r = h(id + f * 7.); vec2 e = (fract(q) - .5) * mat2(cos(r * 9.), sin(r * 9.), -sin(r * 9.), cos(r * 9.)); vec3 k = r < .34 ? vec3(.0,.5,.6) : r < .67 ? vec3(.6,.05,.4) : vec3(.5,.42,.04); float z = abs(e.y - .09 * sign(sin(e.x * 26.)) * sin(e.x * 26.)); float s = r < .5 ? smoothstep(.035, .02, z) * step(abs(e.x), .34) : smoothstep(.03, .015, abs(length(e) - .2)); c += k * s * .34; } vec2 d = fract(vP / 15.) - .5; c += vec3(.1,.08,.2) * smoothstep(.1, .06, length(d)) * .5;`, { y: FLOOR });
  stage.place(map.things.filter((q) => q.kind !== 'flipper'), KINDS); stage.place(T.solids.filter((q) => q.kind !== 'plunger'), SOLIDS);

  /* ---------- Lights in the playfield, down both sides of the road and round every bumper ---------- */
  const lamps = [], HUE = [0xff2a7a, 0x20b8ff, 0xffb81e, 0x8a4aff, 0x3adf7a]; for (let i = 4; i < T.n; i += 35) if (!T.wild[i] && !T.gap[i] && T.y[i] > -0.5 && !T.covers.some((C) => i > C.from - 3 && i < C.to + 3)) for (const s of [-1, 1]) { const x = T.x[i] + T.nx[i] * 14.6 * s, z = T.z[i] + T.nz[i] * 14.6 * s; if (stage.top.road(x, z) < 1.2 || Math.abs(x) > x1 - 9) continue; lamps.push({ x, z, a: -Math.atan2(T.tz[i], T.tx[i]), i, c: new THREE.Color(0xffb81e), s: 1.25 }); }
  T.solids.filter((q) => q.kind === 'bumper').forEach((Q, b) => { for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; lamps.push({ x: Q.x + Math.cos(a) * (Q.r + 4.4), z: Q.z + Math.sin(a) * (Q.r + 4.4), a: -a, Q, k, c: new THREE.Color(HUE[b % 5]), s: 1 }); } });
  const inlay = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[-1.5, -0.8], [0.4, -0.8], [1.5, 0], [0.4, 0.8], [-1.5, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)))).rotateX(-HALF), new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), lamps.length), M = new THREE.Matrix4(), K = new THREE.Color(); lamps.forEach((q, k) => { M.makeRotationY(q.a).scale(new THREE.Vector3(q.s, 1, q.s)).setPosition(q.x, TOP + 0.05, q.z); inlay.setMatrixAt(k, M); inlay.setColorAt(k, q.c); }); inlay.frustumCulled = false; stage.group.add(inlay);

  /* ---------- Big air ---------- */
  [0.2, 0.42, 0.64, 0.86].forEach((f, k) => hoop(stage, 7, { r: 12.6, y: 9, f, tubeR: 0.9, look: CHROME, extra: (R) => [S(ring(R + 1.3, 0.34, 56, 7), glow([0xff3a9a, 0x20c8ff, 0xffc21e, 0x3adf7a][k], GLOW.lamp), 0, 0, 0.5)] }));
  stack(stage, 4, 7, { high: 40, long: 24, looks: [CHROME], layer: (w, h, d, look, k) => [S(rbox(w, 0.7, d, 0.2, 1), { c: 0x2a1458, r: 0.15 }, 0, h / 2 - 0.35, 0), ...[-1, 1].flatMap((s) => [S(rod(1.7, h, 1.7, 22), CHROME, s * (w / 2 - 2.6), 0, 0), S(ring(2.2, 0.42, 26, 7).rotateX(HALF), glow([0xff3a9a, 0x20c8ff, 0xffc21e][k % 3], GLOW.lamp), s * (w / 2 - 2.6), h * 0.12, 0), S(ring(2.2, 0.42, 26, 7).rotateX(HALF), glow([0xff3a9a, 0x20c8ff, 0xffc21e][k % 3], GLOW.lamp), s * (w / 2 - 2.6), -h * 0.2, 0), S(rbox(0.4, 0.5, d, 0.1, 1), glow([0xff3a9a, 0x20c8ff, 0xffc21e][k % 3], GLOW.lamp), s * (w / 2 + 0.1), h / 2 - 0.4, 0)])] });

  /* ---------- Through things ---------- */
  const of = (k) => T.covers.find((C) => C.kind === k), clown = of('clown'), board = of('scoreboard'), pos = (s, a, b) => along(T, s, a, b);
  stage.covers({
    clown: (C) => { const stripe = tunnel(T, C, { w: 13.2, h: 12, t: 2, sq: 0.9, look: { c: 0xd8d2c2, r: 0.25 }, lining: 0x8a1020 }), out = [...stripe]; for (let k = 0; k < 2; k++) { const s = C.from + 2.4 + (k * (C.to - C.from - 4.8)); out.push(S(tube(vault(31, 15.1, 14, -0.5, 0.9).map(([a, b]) => pos(s, a, b)), 1.5, 60, 8), { c: k % 2 ? 0x18b8e8 : 0xe0202e, r: 0.22 })); } out.push(S(tube(vault(37, 14.6, 13.4, -0.5, 0.9).map(([a, b]) => pos(C.from - 0.6, a, b)), 2.2, 80, 12), RED), S(tube(vault(37, 14.6, 13.4, -0.5, 0.9).map(([a, b]) => pos(C.to + 0.6, a, b)), 1.6, 80, 10), GOLD)); return out; },
    scoreboard: (C) => [...tunnel(T, C, { w: 13.2, h: 11.6, t: 2.4, sq: 0.5, look: { c: 0x2a1458, r: 0.2 }, lining: 0x120a28, ribs: { n: 5, t: 0.5, look: CHROME, up: 0.2 }, ends: { look: CHROME, t: 0.8, up: 0.3 } })],
  });
  { // the clown's face round the way in: he looks straight at you
    const f = frameAt(T, clown.from, 0, 0); stage.group.add(f); const eye = (s) => [S(ball(2.5, 24, 16).scale(1, 1.25, 0.6), IVORY, s * 5.4, 19.4, 1.4), S(ball(1.25, 16, 12).scale(1, 1.2, 0.6), { c: 0x141218, r: 0.08 }, s * 5, 19, 2.7), S(ball(0.42, 9, 7), glow(0xffffff, GLOW.lamp), s * 4.6, 19.8, 3.3), S(tube([[s * 2.6, 23.6, 1.4], [s * 5.4, 25, 1.6], [s * 8.4, 23.2, 1]], 0.6, 20, 8), { c: 0x18b8e8, r: 0.3 })];
    stage.add([S(ball(14.6, 44, 26).scale(1, 0.72, 0.34), { c: 0xf0cdb0, r: 0.35 }, 0, 17.6, -1.6), ...eye(-1), ...eye(1), S(ball(2.6, 26, 18), { c: 0xe0202e, r: 0.08, e: GLOW.indicator }, 0, 16.4, 4.2), ...[-1, 1].flatMap((s) => [S(ball(2.6, 20, 14).scale(1, 1, 0.4), { c: 0xff7a9a, r: 0.4 }, s * 10, 16.4, 2), ...range(6, (k) => S(new THREE.IcosahedronGeometry(3.6 - (k % 3) * 0.6, 2), { c: 0xff7a1e, r: 0.8, g: 'fur' }, s * (13.8 + (k % 2) * 2.6), 13 + k * 2.3, -2 - (k % 3)))]), S(new THREE.ConeGeometry(5.2, 12, 36), { c: (x, y) => (Math.floor((y + 40) * 0.42) % 2 ? 0x18b8e8 : 0xffc21e), r: 0.3 }, 3, 32, -2.4, 0, 0, -0.2), S(ball(1.7, 16, 12), { c: 0xe0202e, r: 0.6, g: 'fur' }, 4.3, 38.2, -2.4)], { parent: f });
  }
  const screen = (w, h, parent, x, y, z, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), score.mat); m.position.set(x, y, z); m.rotation.x = rx; parent.add(m); };
  { // score over the tunnel, tipped back so you can read it from above, and the big one at the head of the table
    const f = frameAt(T, board.from, 0, 0); stage.group.add(f); stage.add([S(rbox(36, 10, 2.4, 1, 3), BLACK, 0, 17.4, -1.6, -0.66), S(rbox(38, 11.6, 1.8, 1.2, 3), GOLD, 0, 16.9, -2.2, -0.66), ...range(13, (k) => S(ball(0.62, 10, 7), glow([0xff3a9a, 0xffe07a, 0x20c8ff][k % 3], GLOW.lamp), -17.4 + k * 2.9, 21.8, -4.6))], { parent: f }); screen(33, 5.6, f, 0, 18.2, -0.36, -0.66);
    const g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, z0 - 12); stage.group.add(g); const art = picture(2048, 512, (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#2a0a5a'); G.addColorStop(0.6, '#c81e7a'); G.addColorStop(1, '#ff9a2a'); c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,240,160,.16)'; for (let k = 0; k < 28; k += 2) { c.beginPath(); c.moveTo(w / 2, h * 1.1); c.arc(w / 2, h * 1.1, w, Math.PI + (k / 28) * Math.PI, Math.PI + ((k + 1) / 28) * Math.PI); c.fill(); } for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(255,255,255,${0.3 + (k % 5) * 0.12})`; c.beginPath(); c.arc((k * 397) % w, (k * 131) % (h * 0.6), 2 + (k % 4), 0, TAU); c.fill(); } text(c, 330, 'italic 800'); c.lineWidth = 40; c.lineJoin = 'round'; c.strokeStyle = '#160a30'; c.strokeText('TOP DOWN', w / 2, h * 0.48); c.fillStyle = '#ffe25a'; c.fillText('TOP DOWN', w / 2, h * 0.48); });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(224, 56), new THREE.MeshBasicMaterial({ map: art, color: new THREE.Color(0.95, 0.95, 0.95) })); back.position.set(0, 24, 1.2); back.rotation.x = -0.5; g.add(back); screen(120, 18, g, 0, 3.6, 17.5, -0.5); stage.add([S(rbox(240, 92, 8, 3, 3), BLACK, 0, 16, -1.6, -0.5), ...range(41, (k) => S(ball(1.4, 12, 9), glow([0xff3a9a, 0xffe07a, 0x20c8ff][k % 3], GLOW.lamp), -116 + k * 5.8, 52, -12))], { parent: g });
  }

  /* ---------- Side roads ---------- */
  const [wire, flip] = T.branches, clearOf = (x, z) => { let d = 1e9; for (let i = 0; i < T.n; i += 2) d = Math.min(d, Math.hypot(T.x[i] - x, T.z[i] - z)); return d > 11.5; }; stage.add([...plank(T, wire, [[-4.9, -0.5], [-4.9, 0.02], [0, 0.02], [4.9, 0.02], [4.9, -0.5], [-4.9, -0.5]], { c: (k) => (k % 6 < 2 ? 0x5a6478 : 0x1a1a28), r: 0.3, m: 0.4 }), ...[-1, 1].map((s) => S(tube(range(Math.floor(wire.len / 4), (k) => { const i = wire.start + k * 4; return [T.x[i] + T.nx[i] * 5.3 * s, T.y[i] + 0.1, T.z[i] + T.nz[i] * 5.3 * s]; }).filter(([x, , z]) => clearOf(x, z)), 0.5, Math.floor(wire.len / 2), 9), CHROME)), ...under(T, wire, 26, 30).filter((q) => q.y > 1.6 && stage.top.road(q.x, q.z, 8) > 0).flatMap((q) => [S(rod(0.6, q.y, 0.6, 12), CHROME, q.x, q.y / 2 - 0.5, q.z), S(rod(2.2, 0.8, 1.6, 20), BLACK, q.x, 0, q.z), S(rbox(1, 0.7, 11, 0.3, 1), CHROME, q.x, q.y - 0.9, q.z, 0, q.turn)])]);
  stage.add([...plank(T, flip, [[-5.6, -1.5], [-5.6, 0.7], [-4.7, 0.7], [-4.6, 0.02], [0, 0.02], [4.6, 0.02], [4.7, 0.7], [5.6, 0.7], [5.6, -1.5], [-5.6, -1.5]], { c: (k, s, lat) => (Math.abs(lat) > 4.65 ? 0xe0202e : k % 20 < 10 ? 0xffc21e : 0xf0a81e), r: 0.22 }), ...under(T, flip, 30, 24).filter((q) => q.y > 1.4 && stage.top.road(q.x, q.z, 8) > 0).map((q) => S(rod(2.6, q.y, 2.8, 24), CHROME, q.x, q.y / 2 - 0.9, q.z))]);

  /* ---------- Machines and moving bits ---------- */
  let t = 0, multi = false, flash = 0, near = 0; const caps = T.solids.filter((q) => q.kind === 'bumper').map((Q, k) => { const g = new THREE.Group(); g.position.set(Q.x, 5.4, Q.z); stage.group.add(g); stage.add(bumperCap(Q.r, k), { parent: g }); return { Q, g }; });
  const flippers = map.things.filter((q) => q.kind === 'flipper').map((Q) => { const g = new THREE.Group(), s = Q.x < 0 ? 1 : -1, w = Q.w; g.position.set(Q.x - s * w * 0.4, 0, Q.z - (s > 0 ? 8 : 8)); stage.group.add(g); const a = new THREE.Group(); a.position.x = w * 0.4; g.add(a); stage.add(KINDS.flipper(Q), { parent: a }); return { g, s, rest: s > 0 ? -0.42 : Math.PI + 0.42, k: 0 }; });
  const machines = {
    plunger: (H) => { const Q = T.solids.find((q) => q.kind === 'plunger'), f = new THREE.Group(), g = new THREE.Group(), back = 0; f.position.set(Q.x, INSIDE, Q.z - 16); f.add(g); stage.group.add(f); stage.add([S(rbox(18, 12, 5, 1.6, 3), STEEL, 0, 6, 30), S(rod(3.4, 6, 3.4, 26).rotateX(HALF), CHROME, 0, 3.4, 30), S(rod(4.6, 2.4, 4.6, 30).rotateX(HALF), RED, 0, 3.4, 37)], { parent: f }); stage.add(plungerRod(), { parent: g }); return () => { g.position.z = back + H.pull * 9 - 7 * Math.max(0, 1 - Math.abs(H.gone - 0.1) * 6); }; },
    rollovers: (H) => { const at = []; for (const [i, k] of H.at) if (!at[k]) at[k] = i; const mats = at.map((i, k) => { const m = new THREE.MeshStandardMaterial({ color: 0x2a2440, roughness: 0.2, emissive: HUE[k % 5], emissiveIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(starShape(2.5, 1.1).map(([a, b]) => new THREE.Vector2(a, b)))).rotateX(-HALF), m); q.position.set(T.x[i] + T.nx[i] * s * 4.5, T.y[i] + 0.1, T.z[i] + T.nz[i] * s * 4.5); q.rotation.y = -Math.atan2(T.nz[i], T.nx[i]); stage.group.add(q); } return m; }); return () => mats.forEach((m, k) => { m.emissiveIntensity = 0.3 + H.glow[k] * (GLOW.lamp - 0.3) + (multi ? 0.8 * (Math.sin(t * 14 + k) > 0) : 0); }); },
    pad: (H) => { const g = new THREE.Group(); g.position.set(H.x, H.y, H.z); stage.group.add(g); stage.add([S(lathe([[0, 1.1], [H.r * 0.9, 0.9], [H.r, 0.3], [H.r, 0], [0, 0]], 40), { c: 0x3adf6a, r: 0.2, e: GLOW.indicator }), S(ring(H.r * 0.72, 0.3, 44, 8).rotateX(HALF), IVORY, 0, 1, 0), S(slab(starShape(H.r * 0.5, H.r * 0.22), 0.16, 0.05, 1).rotateX(-HALF), YELLOW, 0, 1.14, 0)], { parent: g }); return () => { g.scale.set(1 + H.hit * 0.08, 1 + H.hit * 1.6, 1 + H.hit * 0.08); }; },
    multiball: (H) => (H.r ? rolls( /* the last-lap trigger has the same name, but is not a ball */() => { const g = new THREE.Group(); stage.add(steelBall(H.r), { parent: g }); return g; })(H, stage) : () => {}),
  };

  /* ---------- Playing it ---------- */
  return stage.scene({
    party, machines, models: { post: 0xffc21e, props, breaks, bits, herds: { spring: [spring, 0.9] }, crowd, crowdColors },
    happen(e, { mine, k, pan, sound, race }) {
      const P = { bumper: 1000, key: 100, drum: 500, smash: 250, nudge: 1500, shove: mine ? 2000 : 0 }[e.type]; if (P) score.add(P * (multi ? 3 : 1));
      if (e.type === 'key' && race && mine) sound.tone([523.3, 587.3, 659.3, 784, 880][e.n % 5], 0.22, 0.11); if (e.type === 'bumper') { flash = Math.max(flash, 0.5 * k); if (mine) near = 1; }
      if (e.type === 'lean') { score.word('TILT', 3); flash = Math.max(flash, 0.6); }
      if (e.type === 'lastlap') { multi = true; score.word('MULTIBALL', 4); if (race) [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, n) => sound.tone(f, 0.24, 0.12, n * 0.07)); } if (e.type === 'loose' && race) sound.one('clack', 0.5 * Math.max(0.3, k), pan, 0.5);
    },
    update(dt, { race }) {
      t += dt; flash = Math.max(0, flash - dt * 1.6); near = Math.max(0, near - dt * 2); if (race.time < 1 && multi) { multi = false; score.reset(); } if (race.count > 0.6 && score.n) score.reset(); score.draw(dt); const L = race.order?.[0], li = L && L.i < T.n ? L.i : T.prog(L?.i ?? 0);
      for (let k = 0; k < lamps.length; k++) { const q = lamps[k]; let v; if (q.Q) v = 0.25 + (q.Q.lit || 0) * 2.6 + 0.9 * (Math.floor(t * 9 + q.k) % 7 === 0); else { const d = (q.i - li + T.n) % T.n; v = 0.24 + (d < 230 ? 2 * (1 - d / 230) * (Math.floor(d / 9 - t * 12) % 3 === 0 ? 1 : 0.3) : 0) + 0.5 * (Math.floor(q.i / 7 - t * 5) % 9 === 0); } if (multi) v = Math.max(v, Math.floor(t * 7 + (q.i ?? q.k * 9) / 21) % 2 ? 2 : 0.2); inlay.setColorAt(k, K.copy(q.c).multiplyScalar(v + flash * 0.6)); } inlay.instanceColor.needsUpdate = true;
      for (const { Q, g } of caps) { Q.lit = Math.max(0, (Q.lit || 0) - dt * 3.2); g.position.y = 5.4 - Q.lit * 2.2; g.scale.setScalar(1 + Q.lit * 0.1); }
      const c = race.player, drain = race.cars.some((q) => Math.abs(q.x + 24) < 34 && Math.abs(q.z - 216) < 24); void c; for (const F of flippers) { F.k += ((drain ? 1 : 0) - F.k) * Math.min(1, dt * (drain ? 26 : 9)); F.g.rotation.y = F.rest + F.s * F.k * 0.85; }
    },
  });
}

// The start lights are three bumper caps on a chrome arch
const partySpec = () => ({
  tall: 14, idle: [1.2, 0.3, 0.7], dark: [0.08, 0.03, 0.07], lamp: { r: 2.2, gap: 8, y: 0.2, z: 1.5, flat: 0.5 }, stick: CHROME,
  board: () => [S(rbox(28, 7.6, 1.6, 1.4, 4), { c: 0x2a1458, r: 0.2 }, 0, 0.3, -0.6), S(rbox(29.6, 9, 1, 1.4, 3), GOLD, 0, 0.3, -1.2), ...[-1, 0, 1].map((k) => S(ring(2.7, 0.46, 34, 9), CHROME, k * 8, 0.2, 0.7)), ...range(11, (k) => S(ball(0.5, 9, 7), glow([0xff3a9a, 0xffe07a, 0x20c8ff][k % 3], GLOW.lamp), -13 + k * 2.6, 4.9, -0.6))],
  sign: { text: 'Pinball', w: 20, h: 2.6, y: -5, z: 0.6, bg: '#1a0c3a', ink: '#ffe25a', trim: '#ff3a9a', size: 0.92 },
  legs: (h) => [S(rod(0.9, h + 4, 0.9, 16), CHROME, 0, h / 2 + 2, 0), S(rod(2.6, 1.4, 1.8, 26), BLACK, 0, 0.7, 0), S(ring(1.5, 0.5, 26, 9).rotateX(HALF), RED, 0, 2.2, 0), ...range(5, (k) => S(ring(0.95, 0.2, 20, 7).rotateX(HALF), glow([0xff3a9a, 0x20c8ff][k % 2], GLOW.lamp), 0, 5 + k * 2.6, 0))],
  foot: (n) => [S(rod(2.2, 0.9, 2, 28), n % 2 ? CYAN : PINK, 0, 0.45, 0), S(rod(1.4, 2.2, 1.4, 24), IVORY, 0, 1.6, 0), S(rod(2.1, 0.6, 1.9, 28), CHROME, 0, 2.8, 0)], flag: ['#ff3a9a', '#f4f0e4'],
  popper: () => [S(rod(2.6, 2, 2.6, 30), BLACK, 0, 1, 0), S(tube(range(40, (k) => { const a = (k / 39) * TAU * 4; return [Math.cos(a) * 1.7, 2 + (k / 39) * 3.4, Math.sin(a) * 1.7]; }), 0.3, 90, 7), CHROME), S(rod(2.3, 0.7, 2.3, 28), RED, 0, 5.6, 0)],
  bottle: (n) => [S(rod(2.2, 1.2, 2.2, 28), GOLD, 0, 0.6, 0), S(lathe([[0, 11.4], [1.4, 11], [2.5, 9], [2.5, 6], [1.8, 3], [1.4, 1.2]], 32), glow(n ? 0xff4a8a : 0x3ad0ff, GLOW.sign)), S(rod(0.6, 1, 0.6, 14), GOLD, 0, 11.8, 0)],
  cup: () => [S(rbox(8, 2.6, 6, 0.8, 3), BLACK, 0, 1.3, 0), S(lathe([[0.7, 2.6], [1.6, 3.4], [0.8, 4.4], [0.9, 5.6]], 28), GOLD), S(ball(3.1, 36, 26), CHROME, 0, 8.4, 0), S(slab(starShape(1.7, 0.75), 0.3, 0.1, 1), GOLD, 0, 1.4, 3)], up: [6.4, 12, 11],
});
void slides; void STEEL; void COPPER; void RUBBER; void BOARD;
