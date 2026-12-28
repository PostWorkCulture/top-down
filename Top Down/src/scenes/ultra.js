// Draws Ultra: a white half and a black half, a polished road edged with light, and wide steps in the ground that follow it. Nothing else: no crowd,
// nothing to knock over, no flags. The colours are worked out in ultra-road.js and the steps in ultra-steps.js.
import * as THREE from 'three';
import { shape as S, join, rbox, rod } from '../shapes.js';
import { Stage, StageParty, under } from '../stage-kit.js';
import { twoTone, ultraRoad } from './ultra-road.js';
import { stepShape } from './ultra-steps.js';

const COAL = { c: 0x17181b, r: 0.4 }, FLOOR = -0.4;
export const look = {
  background: 0xc9cbce, exposure: 0.8, env: 0.5, sunDir: [-0.56, 0.68, -0.42], hemi: [0xffffff, 0xaeb2ba, 0.9], sun: [0xffffff, 2.6], room: 'window', shade: '',
};

const tone = (r, g = 0, b = 0) => ({ c: new THREE.Color().setRGB(r, g, b) }); // see mass in ultra-road.js
export async function build(ctx) {
  const { T, map, noise, uniforms } = ctx, two = twoTone(T, noise, uniforms), party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 11, roads: () => ultraRoad(T, two, noise), blocks: party.spots }); party.paintWith(stage.kit);
  const [x0, z0, x1, z1] = map.table, ground = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 700, z1 - z0 + 700).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, FLOOR, (z0 + z1) / 2), two.paint('float k = night(p); col = half_(k, .985 + n(p * .004).r * .03); rough = mix(.6, .8, k);', { env: 0.22 }));
  const show = (g) => { const m = new THREE.Mesh(g, two.mass); m.castShadow = m.receiveShadow = true; stage.group.add(m); }; ground.receiveShadow = true; stage.group.add(ground); show(stepShape(T, FLOOR));
  // The blocks on the plaza, and slim posts under the bridges
  const out = map.solids.map((Q) => S(rbox(Q.r * 1.75, Q.h + 0.4, Q.r * 1.75, 0.2, 2), tone(1, 1), Q.x, Q.h / 2, Q.z, 0, Q.turn || 0));
  const post = (x, y, z, r) => out.push(S(rod(r, y + 0.4, r, 24), tone(0.96), x, y / 2 - 0.2, z)), clear = (x, z, y) => { for (let i = 0; i < T.total; i += 2) if (Math.hypot(T.x[i] - x, T.z[i] - z) < (i < T.n ? (T.wild[i] ? 50 : 14) : 7) && T.y[i] < y - 4) return false; return true; };
  for (const B of T.branches) for (const q of under(T, B, 30, 36)) if (q.y > 2.5 && clear(q.x, q.z, q.y)) post(q.x, q.y - 1.3, q.z, 0.7);
  for (let i = 12; i < T.n; i += 34) if (T.bridge[i] && !T.gap[i]) for (const s of [-1, 1]) { const x = T.x[i] + T.nx[i] * s * 7.5, z = T.z[i] + T.nz[i] * s * 7.5; if (clear(x, z, T.y[i])) post(x, T.high(i, s * 7.5) - 1.6, z, 0.9); }
  show(join(out));

  // The last lap: the two halves change places, spreading out from where the road crosses itself
  let on = false; return stage.scene({
    party, models: { post: 0x8c8f95, board: '#f1f1ee', props: {}, breaks: {}, bits: {}, herds: {} },
    happen: (e) => { if (e.type === 'lastlap') on = true; },
    update(dt, { race }) { if (race.time < 1) { on = false; two.flip.value = 0; } if (on && two.flip.value < two.far) two.flip.value = Math.min(two.far, two.flip.value + dt * (60 + two.flip.value * 1.1)); },
  });
}
// The start: one slim black frame with three lamps set in it
const partySpec = () => ({
  tall: 13.4, idle: [0.5, 0.5, 0.5], dark: [0.05, 0.05, 0.055], lamp: { r: 1.05, gap: 3.7, y: 0, z: 0.62, flat: 0.35 }, legs2: 13.9,
  board: () => [S(rbox(28.6, 3.5, 1.1, 0.16, 3), COAL)], legs: (h) => [S(rbox(0.8, h + 1, 1.7, 0.14, 2), COAL, 0, h / 2, 0)],
  foot: () => [], popper: () => [], bottle: () => [], cup: () => [], at: { flags: [], poppers: [], bottles: [], cup: [12, 0] }, up: [6, 12, 14],
});
