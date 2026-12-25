// Draws Ultra: a white half and a black half, a polished road, and a few wide steps. The colours are worked out in ultra-road.js.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, lathe } from '../shapes.js';
import { Stage, StageParty, under, people } from '../stage-kit.js';
import { easyParty } from './warm-kit.js';
import { twoTone, ultraRoad } from './ultra-road.js';

const SNOW = { c: 0xe9e9e7, r: 0.45 }, COAL = { c: 0x17181b, r: 0.35 }, GREY = { c: 0x8c8f95, r: 0.45 };
export const look = {
  background: 0xc9cbce, exposure: 0.8, env: 0.5, sunDir: [-0.52, 0.76, -0.38], hemi: [0xffffff, 0xaeb2ba, 0.9], sun: [0xffffff, 2.5], room: 'window', shade: '',
};

/* ---------- To knock over ---------- */
const cube = (s, look2, x, y, z, a) => put([S(rbox(1.7 * s, 1.7 * s, 1.7 * s, 0.12 * s, 2), look2, 0, 0.85 * s, 0)], x, y, z, a);
const props = {
  dice: () => join(...cube(1, SNOW, -0.75, 0, 0.3, 0.3), ...cube(1, COAL, 1, 0, -0.4, 0.9), ...cube(0.8, SNOW, 0.1, 1.7, 0, 0.2)),
  dominoes: () => join(...range(3, (k) => put([S(rbox(1.7, 3.2, 0.5, 0.1, 2), k % 2 ? SNOW : COAL, 0, 1.6, 0)], (k - 1) * 1.3, 0, (k - 1) * 0.3, 1.2)).flat()),
}, breaks = { dice: [9, [0xe9e9e7, 0x17181b, 0xe9e9e7], [0.8, 0.8, 0.8]], dominoes: [10, [0x17181b, 0xe9e9e7, 0x17181b], [0.75, 1.5, 0.25]] };
// People as an architect would make them: no faces
const figures = () => people({ body: [[lathe([[0, 0], [0.5, 0], [0.42, 0.5], [0.52, 1.35], [0.2, 1.6], [0, 1.62]], 10), 0, 0, 0]], head: [[ball(0.32, 10, 8), 0, 1.98, 0]], dark: [[ball(0.05, 4, 3), 0, 1.4, 0]], hat: [[ball(0.05, 4, 3), 0, 2, 0]] });

const shade = (v) => new THREE.Color().setRGB(v, 0, 0), T1 = (v) => ({ c: shade(v) }); // for shapes painted by twoTone: only how light they are
export async function build(ctx) {
  const { T, map, noise, uniforms } = ctx, two = twoTone(T, noise, uniforms), party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 11, roads: () => ultraRoad(T, two), blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);
  // The ground: plain, with a fine grid so you can feel how fast you are going
  const [x0, z0, x1, z1] = map.table, ground = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 700, z1 - z0 + 700).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -0.4, (z0 + z1) / 2), two.paint(`float k = night(p); vec4 a = n(p * .004), b = n(p * .05); vec2 g = abs(fract(p / 26. + .5) - .5) * 26.; float gl = max(line(g.x, .11), line(g.y, .11)); col = half_(k, .97 + a.r * .06 + b.g * .02); col = mix(col, mix(vec3(.3), vec3(.085,.088,.095), k), gl * mix(.36, .42, k)); rough = .62;`, { env: 0.35 }));
  ground.receiveShadow = true; stage.group.add(ground);
  // Wide steps, the blocks on the plaza and the posts under the bridges
  const solid = two.paint(`float k = night(p); col = half_(k, vColor.r); rough = .55; col = mix(col, vec3(.3,.31,.33), k * line(vColor.g - .5, .3) * .9);`, { vertexColors: true, env: 0.4 }), out = [];
  for (const Q of map.things) for (let k = 0; k < 3; k++) { const r = Q.r * (1 - k * 0.26), h = Q.h / 3, dx = k * Q.r * 0.07 * (Q.lean ?? 1); out.push(S(lathe([[0, 0], [r, 0], [r, h - 0.35], [r - 0.35, h], [0, h]], 96), T1(1 + k * 0.03), Q.x + dx, -0.4 + k * h, Q.z - Math.abs(dx) * 0.6)); }
  for (const Q of map.solids) out.push(S(rbox(Q.r * 1.75, Q.h + 0.4, Q.r * 1.75, 0.3, 2), { c: new THREE.Color().setRGB(1.1, 0.5, 0) }, Q.x, Q.h / 2, Q.z, 0, Q.turn || 0));
  const post = (x, y, z, r) => out.push(S(rod(r, y + 0.4, r, 20), { c: new THREE.Color().setRGB(1.05, 0.5, 0) }, x, y / 2 - 0.2, z)), clear = (x, z, y) => { for (let i = 0; i < T.total; i += 2) if (Math.hypot(T.x[i] - x, T.z[i] - z) < (i < T.n ? (T.wild[i] ? 22 : 14) : 7) && T.y[i] < y - 4) return false; return true; };
  for (const B of T.branches) for (const q of under(T, B, 30, 36)) if (q.y > 2.5 && clear(q.x, q.z, q.y)) post(q.x, q.y - 1.3, q.z, 0.8);
  for (let i = 12; i < T.n; i += 34) if (T.bridge[i] && !T.gap[i]) for (const s of [-1, 1]) { const x = T.x[i] + T.nx[i] * s * 7.5, z = T.z[i] + T.nz[i] * s * 7.5; if (clear(x, z, T.y[i])) post(x, T.y[i] - 1.6, z, 1.1); }
  const m = new THREE.Mesh(join(out), solid); m.castShadow = m.receiveShadow = true; stage.group.add(m);

  // The last lap: the two halves change places, spreading out from where the road crosses itself
  let on = false; return stage.scene({
    party, models: { post: 0x8c8f95, board: '#f1f1ee', props, breaks, bits: {}, herds: {}, crowd: figures, crowdColors: { body: [0xe9e9e7, 0x17181b, 0x8c8f95], head: [0xe9e9e7, 0x17181b, 0x8c8f95], dark: [0x8c8f95], hat: [0x8c8f95] } },
    happen: (e) => { if (e.type === 'lastlap') on = true; },
    update(dt, { race }) { if (race.time < 1) { on = false; two.flip.value = 0; } if (on && two.flip.value < two.far) two.flip.value = Math.min(two.far, two.flip.value + dt * (60 + two.flip.value * 1.1)); },
  });
}
const partySpec = () => ({ ...easyParty({ name: 'ULTRA', paint: COAL, trim: SNOW, wood: GREY, ink: '#f4f4f2', paper: '#17181b', flag: ['#17181b', '#f4f4f2'], idle: [0.55, 0.55, 0.55], topper: (h) => [S(ball(1.5, 24, 16), SNOW, 0, h + 1.7, 0)], cup: () => [S(ring(2.4, 0.5, 40, 12), SNOW, 0, 6.4, 0), S(ball(1.1, 20, 14), COAL, 0, 6.4, 0)] }), bottle: () => [S(rod(2.3, 9, 2.3, 40), COAL, 0, 4.5, 0), S(rod(2.34, 2.2, 2.34, 40), SNOW, 0, 5, 0), S(rod(0.9, 3.4, 0.9, 24), SNOW, 0, 10.5, 0)] });
