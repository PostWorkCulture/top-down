// Draws Dad's garage: a scarred wooden bench under a warm lamp, machines that all keep one beat, and a cold concrete floor far below.
import * as THREE from 'three';
import { shape as S, join, put, picture, range, rbox, ball, rod, ring, lathe, tube, pill, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, plank, under, tunnel, skin, vault, surface, poster, text, rand, land, falling, signal, frameAt } from '../stage-kit.js';
import { STEEL, DARK, RED, YEL, PINE, OAK, tin, KINDS, SOLIDS, crowd, crowdColors, mouse, props, breaks, bits, claw, handle, blade, jaw } from './workbench-things.js';
import { launcher, jumpAt } from '../launch.js';

export const look = {
  background: 0x2c2018, env: 0.34, sunDir: [-0.42, 0.86, -0.3], hemi: [0xffd9b0, 0x3a4a62, 0.62], sun: [0xffdcae, 3],
  // One warm lamp over the bench, and cold daylight coming in under the garage door
  shade: `float hi = smoothstep(-30., -6., w.y); vec2 q = w.xz - vec2(20., -70.); float pool = smoothstep(330., 60., length(q * vec2(1.1, .8)));
          vec3 lamp = mix(vec3(.62,.56,.6), vec3(1.16,1.04,.86), pool); float beam = smoothstep(.1, .5, abs(fract((w.x * .8 + w.z) / 130.) - .5)) * smoothstep(420., 60., length(w.xz - vec2(-260., 260.))); vec3 day = mix(vec3(.5,.6,.78), vec3(1.02,1.14,1.3), beam);
          c *= mix(day, lamp, hi);`,
};

const DECK = -0.4, FLOOR = -38, lost = (T, i, s) => { const H = T.map.hazards.find((q) => q.kind === 'lost'); return i < T.n && T.wild[i] === 0 && s === H.side && T.u[i] > H.span[0] && T.u[i] < H.span[1]; };
const wood = { c: 0xd9a566, r: 0.6, g: 'wood' };
const walls = wallsOf((L) => ({
  straight: [[S(rbox(L, 1.9, 1.7, 0.22, 2), wood, 0, 0.95, 0), ...[-1, 1].map((s) => S(rod(0.26, 0.2, 0.26, 10), STEEL, s * L * 0.4, 1.9, 0))], [S(rbox(L, 1.9, 1.7, 0.22, 2), { ...wood, c: 0xc48a4c }, 0, 0.95, 0), ...[-1, 1].map((s) => S(rod(0.26, 0.2, 0.26, 10), STEEL, s * L * 0.4, 1.9, 0))]],
  bend: range(6, (k) => S(rbox(L / 6 + 0.02, 2, 1.8, 0.16, 2), { c: k % 2 ? 0x1c1d20 : 0xffc21e, r: 0.45 }, (k - 2.5) * (L / 6), 1, 0)),
  air: [S(rod(0.62, L, 0.62, 14).rotateZ(HALF), RED, 0, 1.5, 0), S(rod(0.45, L, 0.45, 12).rotateZ(HALF), STEEL, 0, 0.6, 0), S(rod(0.4, 1.9, 0.4, 10), STEEL, 0, 0.9, 0)],
}), 7.1, lost);

export async function build(ctx) {
  const { T, map, uniforms, touch } = ctx, board = map.roofs[0];
  const party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 31, walls, road: { dark: [0.03, 0.028, 0.03], light: [0.075, 0.07, 0.07], stitch: [0.95, 0.62, 0.08], ribbon: [0.42, 0.06, 0.03] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);

  /* ---------- The bench and the garage ---------- */
  stage.sheet(map.table, DECK, `float w = 43., k = floor((p.x + 172.) / w), x = fract((p.x + 172.) / w); vec4 a = n(vec2(p.x * .035 + k * .37, p.y * .0035 + k * .21)), b = n(vec2(p.x * .16, p.y * .011) + k * .13), c = n(p * .012);
    float rings = sin((a.r * 9. + p.x * .22 + b.g * 1.6) * 3.); col = mix(vec3(.3,.15,.065), vec3(.47,.27,.12), smoothstep(-.8, .9, rings) * .55 + b.r * .4); col *= .74 + h(k) * .3 + c.r * .24; rough = .6 + b.b * .25; gH = rings * .1 * show + b.r * .3;
    float gap = smoothstep(.985, 1., abs(x - .5) * 2.); col *= 1. - gap * .8; gH -= gap;
    // Old saw cuts, rings from paint tins, and splashes
    for (int i = 0; i < 9; i++) { float f = float(i); vec2 q = vec2(h(f * 3.1) - .5, h(f * 5.7) - .6) * vec2(300., 470.); float d = length(p - q) - 13.; vec3 pc = i % 3 == 0 ? vec3(.6,.08,.05) : i % 3 == 1 ? vec3(.06,.22,.5) : vec3(.72,.66,.55); float ringed = smoothstep(1.1, .2, abs(d) + n(p * .06).g * 1.4) * .7; float an = atan(p.y - q.y, p.x - q.x), blot = smoothstep(.5, -.5, length(p - q - 24.) - 4. - sin(an * 7. + f) * 1.4 - n(p * .05).r * 5.); col = mix(col, pc, max(ringed, blot * .85)); rough = mix(rough, .4, max(ringed, blot));
      vec2 u = p - q * vec2(-.9, .8); float t = f * 1.7, cut = smoothstep(.35, .05, abs(u.x * cos(t) + u.y * sin(t))) * step(abs(u.x * sin(t) - u.y * cos(t)), 22.); col *= 1. - cut * .75; gH -= cut * .7; }`, { body: { c: 0x8a5a2e, r: 0.7, g: 'wood' }, thick: 16, edge: 2, env: 0.3 });
  stage.sheet([-900, -800, 760, 900], FLOOR - 0.05, `vec4 a = n(p * .0042), b = n(p * .03), c = n(p * .21); col = mix(vec3(.16,.17,.19), vec3(.27,.28,.3), a.r * .7 + b.g * .3); col *= .86 + c.r * .26; rough = .82; gH = c.g * .35 * show + b.r * .4;
    float cr = abs(a.g - .5 + (b.r - .5) * .05); float crack = smoothstep(.006, .001, cr) * step(.42, a.b); col *= 1. - crack * .6; float oil = smoothstep(.62, .7, n(p * .008 + .4).b); col *= 1. - oil * .45; rough -= oil * .4;
    vec2 q = abs(p - vec2(-206., 262.)) - vec2(140., 150.); float box = max(q.x, q.y); float ln = line(box, 3.2) * step(.24, b.b + c.g * .2); col = mix(col, vec3(.75,.5,.05), ln * .8);`, { env: 0.25 });
  stage.add([[-150, 176], [150, 176], [-150, -296], [150, -296]].map(([x, z]) => S(rbox(30, 34, 30, 2, 2), OAK, x, -29, z)).concat(S(rbox(320, 14, 10, 1.6, 2), OAK, 0, -21, 186), S(rbox(10, 14, 440, 1.6, 2), OAK, -164, -21, -50)));
  land(stage, [-70, -190, 140, 104], touch ? 3 : 2, `float a = n(p * .035).r, b = n(p * .3).g, c = n(p * 1.1).r; col = mix(vec3(.62,.36,.15), vec3(.86,.6,.31), a * .5 + b * .5) * (.7 + c * .55); rough = 1.; gH = b * 1.1 + c * .5 * show; float edge = smoothstep(-.36, .3, vWp.y + b * .3); if (edge < .18) discard;`, { env: 0.15 });
  const curl = new THREE.TorusGeometry(1, 0.34, 5, 12, TAU * 0.75).scale(1, 1, 1.6); stage.litter([0xf2c98a, 0xe0ac66, 0xd59a52, 0xffdca8], 900, [0.35, 0.95], { box: [-60, -180, 130, 96], geo: curl, on: (x, z) => T.lay(x, z) > -0.2 }); stage.litter([0xf2c98a, 0xe0ac66, 0xb98044], 700, [0.25, 0.8], { geo: curl });
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS); stage.motes(180);
  // The lamp's arm reaches in over the bench, and tools hang on the wall behind
  stage.add([S(tube([[150, 9, -96], [154, 60, -110], [120, 104, -140], [84, 112, -150]], 1.7, 40, 12), { c: 0xff7a1e, r: 0.3 }), S(lathe([[2, 12], [4, 10], [18, -8], [17, -8], [3, 8]], 40), { c: 0xff7a1e, r: 0.3 }, 80, 106, -151, 0, 0, 0.35), S(ball(6, 24, 16), { c: 0xffe2a8, e: 6 }, 78, 99, -151)]);
  stage.add([S(rbox(420, 150, 4, 1, 2), { c: 0x6e4a2a, r: 0.85, g: 'wood' }, 0, 58, -338), ...range(6, (k) => put([S(rbox(3.4, 46, 2.4, 1, 3), k % 2 ? RED : PINE, 0, 0, 0), ...(k % 3 === 0 ? [S(ring(9, 2, 30, 10, TAU * 0.82), STEEL, 0, 32, 0, 0, 0, HALF * 1.2)] : k % 3 === 1 ? [S(rbox(22, 9, 7, 2, 3), STEEL, 0, 26, 0)] : [S(rbox(13, 40, 1.2, 0.4, 2), STEEL, 0, 40, 0)])], -150 + k * 60, 46, -332)).flat()]);

  /* ---------- Big air ---------- */
  { // the circular saw is still running, up through its slot in the bench, and it slides to and fro
    const J = jumpAt(T, 2), i = T.next(J.lip, Math.round(J.len / 2)), x = T.x[i], z = T.z[i], g = new THREE.Group(), spin = new THREE.Group(); g.position.set(x, -2.6, z); stage.group.add(g); g.add(spin); stage.add(blade(10.5), { parent: spin });
    stage.add([S(rbox(50, 0.4, 5.4, 0.15, 1), { c: 0x14110e, r: 0.9 }, x, 0, z), ...[-1, 1].flatMap((s) => [S(rbox(54, 0.9, 1.6, 0.3, 2), YEL, x, 0.2, z + s * 3.6), ...range(9, (k) => S(rbox(2.6, 0.94, 1.64, 0.2, 1), DARK, x - 24 + k * 6, 0.22, z + s * 3.6, 0, 0.0)), S(rbox(5, 7, 12, 1.4, 3), RED, x + s * 27, 3, z), S(rod(1.6, 0.8, 1.6, 20).rotateX(HALF), DARK, x + s * 27, 4, z + 6.2)])]); let t = 0;
    (stage.ticks ||= []).push((dt, { fx, focus }) => { t += dt; spin.rotation.z -= dt * 17; g.position.x = x + Math.sin(t * 1.1) * 12; if (fx && Math.hypot(focus.x - x, focus.z - z) < 90 && Math.random() < dt * 40) fx.emit(Math.random() < 0.35 ? 'spark' : 'sawdust', g.position.x + rand(-7, 7), 1, z, rand(4, 16), rand(5, 13), rand(-5, 5)); });
  }
  launcher(stage, 28, (f) => { // a mousetrap the size of the road
    const bar = new THREE.Group(); f.add(bar); bar.position.set(0, 1.1, 2.4); const WIRE = { c: 0xd0d6da, m: 0.9, r: 0.22 };
    stage.add([S(rbox(20.6, 0.7, 25, 0.3, 2), { c: 0xd8a860, r: 0.7, g: 'wood' }, 0, 0, 12), S(rbox(5.4, 0.5, 4.4, 0.2, 2), { c: 0xffcf2e, r: 0.4, e: 0.2 }, 0, 0.5, 10.5), ...[[-1.4, 9.6, 0.7], [1.2, 11.4, 0.9], [0.4, 9.8, 0.5]].map(([a, b, q]) => S(rod(q, 0.1, q, 16), { c: 0xd89a10, r: 0.6 }, a, 0.78, b)), S(tube(range(120, (k) => { const a = (k / 119) * TAU * 14; return [-8.6 + (k / 119) * 17.2, 1.1 + Math.cos(a) * 0.9, 2.4 + Math.sin(a) * 0.9]; }), 0.24, 300, 6), WIRE), S(ring(6.4, 0.9, 30, 8).rotateX(HALF).scale(1, 0.12, 1), RED, 0, 0.36, 18)], { parent: f });
    stage.add([...[-1, 1].map((s) => S(rod(0.42, 19, 0.42, 10).rotateX(HALF), WIRE, s * 9, 0, 9.5)), S(rod(0.5, 18.8, 0.5, 12).rotateZ(HALF), WIRE, 0, 0, 19)], { parent: bar }); let shut = 0;
    const draw = (k, t, dt) => { const L = T.jumps && stage.launchers?.find((q) => q.draw === draw), hot = L && L.t < 0.9; shut += ((hot ? 1 : 0) - shut) * Math.min(1, dt * (hot ? 26 : 5)); bar.rotation.x = -shut * 2.9 - (hot ? Math.max(0, k) * 0.12 : 0); }; draw.always = true; return draw;
  }, (e, { sound, near, pan, burst, race, shake, mine }) => { burst('sawdust', { ...e, y: e.y + 1 }, 16, 12, 6); if (race) { sound.one('mousetrap', 0.85 * near, pan, 1); if (mine) shake(1); } });

  /* ---------- Through things ---------- */
  const P = { w: 13.2, h: 11.6 };
  stage.covers({
    toolbox: (C) => [...tunnel(T, C, { ...P, t: 1.9, sq: 0.5, look: { c: 0xd8352a, r: 0.28 }, lining: 0x5c1712, ends: { look: DARK, t: 1.1 }, ribs: { n: 2, t: 0.8, look: STEEL } })],
  });
  // Drawers left open on the toolbox, with the road running through the middle of it
  const box = T.covers.find((C) => C.kind === 'toolbox'), mid = (box.from + box.to) >> 1, F = frameAt(T, mid); stage.group.add(F);
  stage.add([S(rbox(34, 1.4, 44, 0.6, 3), { c: 0xb02a20, r: 0.3 }, 0, 14.3, 0), S(tube([[0, 14, -13], [0, 21, -11], [0, 21, 11], [0, 14, 13]], 1.2, 30, 12), STEEL), ...[0, 1].flatMap((k) => { const y = 3.4 + k * 5.2, x = 21 + k * -3; return [S(rbox(13, 4.4, 40, 0.7, 2), { c: 0xd8352a, r: 0.28 }, x, y, 0), S(rbox(11.4, 0.5, 38, 0.2, 1), { c: 0x3a0f0c, r: 0.9 }, x, y + 2.1, 0), S(rbox(1, 1, 14, 0.4, 2), STEEL, x + 6.9, y, 0), ...range(5, (q) => S(rod(0.8, 9, 0.8, 8).rotateZ(HALF), q % 2 ? YEL : STEEL, x, y + 2.7, -15 + q * 7))]; })], { parent: F });
  // A skateboard over the garage floor
  stage.add(put([S(rbox(board.w, 2.2, board.d, 1, 4), { c: (x, y) => (y > 0 ? 0x232428 : 0xe0a050), r: 0.9 }, 0, 13.6, 0), ...[-1, 1].flatMap((s) => [S(rbox(22, 2.2, board.d - 4, 1, 4), { c: 0x232428, r: 0.9 }, s * (board.w / 2 + 7), 16.4, 0, 0, 0, s * 0.3), ...range(4, (k) => S(rod(0.7, 0.4, 0.7, 8), STEEL, s * 34 + (k % 2 ? 3 : -3), 14.8, k < 2 ? 3 : -3))])], board.x, FLOOR, board.z, board.turn));
  const deck = picture(1024, 256, (g, w, h) => { g.fillStyle = '#232428'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5a2a'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.36, 0); g.lineTo(w * 0.52, 0); g.lineTo(w * 0.16, h); g.fill(); g.fillStyle = '#ffd21e'; g.beginPath(); g.moveTo(w * 0.2, h); g.lineTo(w * 0.56, 0); g.lineTo(w * 0.62, 0); g.lineTo(w * 0.26, h); g.fill(); g.fillStyle = '#fff'; text(g, 170); g.fillText('Grip', w * 0.76, h * 0.55); }); stage.show(poster(deck, board.w - 8, board.d - 3, board.x, FLOOR + 14.78, board.z, -HALF, 0, 0, { roughness: 0.95 }));

  // The Saw line: a long timber up on trestles
  const saws = T.branches[0], line = (k, s, lat) => (Math.abs(lat) > 4.4 ? 0xb98044 : k % 34 < 1 ? 0x9a6630 : 0xe0b070);
  stage.add([...plank(T, saws, [[-4.95, -2.2], [-4.95, 0], [4.95, 0], [4.95, -2.2], [-4.95, -2.2]], { c: line, r: 0.62, g: 'wood' }), ...under(T, saws, 30, 58).filter((q) => q.y > 2.5).flatMap((q) => put([S(rbox(2.4, 2, 13, 0.4, 2), PINE, 0, q.y - 3, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => S(rbox(1.2, q.y - 1.4, 1.2, 0.2, 2), PINE, a * 1.7, (q.y - 3) / 2, b * 5, 0, 0, -a * 0.35)))], q.x, 0, q.z, q.turn))]);

  /* ---------- Machines ---------- */
  const K = stage.kit; let t = 0;
  const hammer = (H) => {
    const s = Math.sign(H.lat), L = 25, base = frameAt(T, H.i, 0), arm = new THREE.Group(), pivot = Math.abs(H.lat) + L; base.rotation.y += s < 0 ? Math.PI : 0; base.add(arm); arm.position.set(pivot, 5.4, 0); stage.group.add(base);
    const model = stage.add([...claw(), ...handle(L)], { parent: arm }); model.position.set(-L, -0.2, 0); model.position.y = 0.6; stage.add([S(rbox(8, 9, 11, 1.6, 3), { c: 0x3a3f46, r: 0.45, m: 0.4 }, pivot, 4.5, 0), S(rod(1.6, 13, 1.6, 18).rotateX(HALF), STEEL, pivot, 7, 0)], { parent: base }); const lamp = signal(stage, H, s * 13.6);
    return () => { arm.rotation.z = -(1 - H.k) * 0.95 - (H.warn ? Math.sin(t * 40) * 0.015 : 0); lamp(t); };
  };
  const machines = {
    hammer,
    saw: (H) => { const s = Math.sign(H.lat), base = frameAt(T, H.i), spin = new THREE.Group(), R = 17; base.rotation.y += s < 0 ? Math.PI : 0; stage.group.add(base); base.add(spin); const m = stage.add(put(blade(R), 0, 0, 0, HALF), { parent: spin }); void m; stage.add([S(rbox(16, 3, 44, 1, 3), { c: 0x3a3f46, r: 0.45, m: 0.4 }, 23, 1.4, 0), S(rbox(12, 13, 20, 2.4, 4), YEL, 26, 8, 0), S(rbox(1, 1.2, 38, 0.3, 1), DARK, 9.4, 0.4, 0)], { parent: base }); const lamp = signal(stage, H, s * 7.4, { at: H.lat }); return (dt, _, { fx, focus }) => { const x = 10.4 - H.k * 6.2; spin.position.set(x, 6.6, 0); spin.rotation.x -= dt * 17; lamp(t); if (Math.hypot(focus.x - H.x, focus.z - H.z) < 90 && Math.random() < dt * (H.k > 0.3 ? 50 : 12)) { const a = H.T; fx.emit(H.k > 0.3 ? 'spark' : 'sawdust', a.x[H.i] + a.nx[H.i] * s * x, H.y + 1, a.z[H.i] + a.nz[H.i] * s * x, a.tx[H.i] * 14, 5, a.tz[H.i] * 14); } }; },
    vice: (H) => { const base = frameAt(T, H.i), J = [-1, 1].map((s) => { const g = new THREE.Group(); g.rotation.y = s < 0 ? Math.PI : 0; stage.add(jaw(), { parent: g }); base.add(g); return [g, s]; }); stage.group.add(base); const lamp = signal(stage, H, 7.4, { w: 4.6 }); return () => { for (const [g, s] of J) g.position.x = s * (1 + (1 - H.k) * 5.4); lamp(t); }; },
    plank: (H) => { const f = falling(stage, H, 12.6, { c: 0xc48a4c, r: 0.6, g: 'wood' }), I = H.at.map(([i]) => i), saw = new THREE.Group(), spin = new THREE.Group(); saw.add(spin); stage.add(put(blade(9), 0, 0, 0, HALF), { parent: spin }); stage.add([S(rbox(7, 9, 15, 3, 4), RED, 5, 8, 2), S(rbox(3, 5, 14, 1.4, 3), DARK, 5, 14, 3), S(rbox(11, 0.8, 20, 0.3, 1), STEEL, 1, 0.5, 0)], { parent: saw }); stage.group.add(saw); return (dt) => { f(); saw.visible = H.state === 'going'; const k = Math.min(I.length - 1, Math.floor(H.f * I.length)), i = I[k]; saw.position.set(T.x[i], T.y[i] + 0.6, T.z[i]); saw.rotation.y = -Math.atan2(T.nz[i], T.nx[i]); spin.position.y = 4; spin.rotation.x -= dt * 26; }; },
  };
  void K; void surface; void join; void pill; void rand;
  return stage.scene({
    party, machines, models: { post: 0xd9a566, props, breaks, bits, herds: { mouse: [mouse, 0.7] }, crowd, crowdColors },
    happen(e, { k, fx, burst, sound, pan }) { if (e.type === 'timber' && e.look === 'plank') { for (let q = 0; q < 26; q++) fx.emit('sawdust', e.x + rand(-30, 30), e.y + 1, e.z + rand(-4, 4), rand(-10, 10), 7, rand(2, 14)); burst('spark', e, 20, 10, 5); sound.one('clunk', 0.5 * k, pan, 0.6); } },
    update(dt) { t += dt; },
  });
}

// The start lights are the three bubbles in a spirit level
const partySpec = () => ({
  tall: 13.6, idle: [0.7, 1.1, 0.25], dark: [0.07, 0.11, 0.03], lamp: { r: 1.9, gap: 7.8, y: 0.9, z: 1.2, flat: 0.8 }, stick: { c: 0xe2bd84, r: 0.4 }, legs2: 13.6,
  board: () => [S(rbox(29, 7.6, 2.4, 0.9, 4), YEL, 0, 0, -0.3), S(rbox(29.4, 0.9, 2.8, 0.3, 2), DARK, 0, 3.7, -0.3), S(rbox(29.4, 0.9, 2.8, 0.3, 2), DARK, 0, -3.7, -0.3), ...[-1, 0, 1].flatMap((k) => [S(ring(2.4, 0.5, 34, 10), DARK, k * 7.8, 0.9, 1), S(rod(2.2, 0.5, 2.2, 28).rotateX(HALF), { c: 0x26301a, r: 0.4 }, k * 7.8, 0.9, 0.9)])],
  sign: { text: 'Workbench', w: 22, h: 2, y: -2.35, z: 0.98, bg: '#1c1d20', ink: '#ffc21e', size: 0.92 },
  legs: (h) => [S(rbox(2.2, h + 1.5, 1.4, 0.3, 2), STEEL, 0, h / 2, 0), S(rbox(5, 1.6, 6, 0.6, 3), DARK, 0, 0.8, 0), S(rbox(4.4, 2, 5, 0.6, 3), DARK, 0, h * 0.72, 0), S(rod(0.7, 6, 0.7, 12).rotateX(HALF), STEEL, 0, h * 0.72, 3), S(rod(0.3, 5, 0.3, 8), PINE, 0, h * 0.72, 6)],
  foot: (n) => [S(rod(2, 0.7, 2, 26), n % 2 ? RED : YEL, 0, 0.35, 0), S(rod(1.3, 2, 1.3, 22), { c: 0xf2ede2, r: 0.8 }, 0, 1.4, 0), S(rod(2, 0.7, 2, 26), n % 2 ? RED : YEL, 0, 2.6, 0)],
  popper: (n) => tin(3, 6, n ? 0x2fa85a : 0xe5322c),
  bottle: (n) => [S(lathe([[0, 0], [2.4, 0], [2.5, 0.4], [2.5, 1.95], [2.5, 2.05], [2.5, 7.55], [2.5, 7.65], [2.5, 9], [1.9, 10], [1, 10.4], [0, 10.4]], 38), { c: (x, y) => (y > 2 && y < 7.6 ? (n ? 0xff7ab0 : 0x2f7fe0) : 0xf2f0ea), r: 0.25, m: 0.2 }), S(rod(0.8, 1.4, 0.8, 16), RED, 0, 11, 0), S(rbox(1.4, 0.8, 0.8, 0.2, 2), RED, 0.5, 11.8, 0)],
  cup: () => [S(rbox(7, 3, 6, 0.4, 2), OAK, 0, 1.5, 0), ...[S(rbox(1.8, 11, 1.1, 0.5, 3), { c: 0xf0bc48, m: 0.95, r: 0.18 }, 0, 8, 0), S(ring(2.1, 0.85, 30, 10, TAU * 0.78), { c: 0xf0bc48, m: 0.95, r: 0.18 }, 0, 15, 0, 0, 0, HALF * 1.45), S(ring(1.5, 0.7, 26, 10), { c: 0xf0bc48, m: 0.95, r: 0.18 }, 0, 3.6, 0)]], up: [6.2, 12.4, 15],
});
