// Draws the pool table: a dark room, one long lamp over green cloth, and a leather armchair at the end.
import * as THREE from 'three';
import { rng } from '../noise.js';
import { CLOTH } from '../track.js';
import { kitMaterial, join, put } from '../shapes.js';
import { jumpAt, stack, lite } from '../launch.js';
import { frameAt, plank, under } from '../stage-kit.js';
import { shape as S, range, ball, rbox, rod, tube, HALF } from '../shapes.js';
import { TableTop, tableRoad, spills } from '../table.js';
import * as P from './pool-table.js';
import * as X from './pool-things.js';
import * as G from './pool-course.js';

export const look = {
  background: 0x0b0706, exposure: 1.33, mood: 'lamp', env: 0.4, sunDir: [-0.42, 0.86, -0.3], hemi: [0xbfd2f0, 0x3f6a4a, 0.62], sun: [0xffe3b4, 3.3],
  // Three pools of warm light under the table lamp, a standard lamp by the chair, and dusk everywhere else.
  shade: `float lit = 0.; for (int i = -1; i < 2; i++) { vec2 q = (w.xz - vec2(0., float(i) * 205.)) / vec2(215., 190.); lit += exp(-dot(q, q) * 1.15); }
          vec2 q2 = (w.xz - vec2(4., 458.)) / vec2(175., 115.); float chair = exp(-dot(q2, q2) * 1.1) * smoothstep(-90., -20., w.y), table = min(1.25, lit * 1.02) * smoothstep(-105., 0., w.y);
          vec2 q3 = (w.xz - vec2(-92., 436.)) / vec2(44., 38.); float spot = exp(-dot(q3, q3) * 1.3) * smoothstep(-60., -21., w.y) * smoothstep(2., -14., w.y); // one more lamp, over the place where you come down
          c *= mix(vec3(.3,.36,.56), vec3(1.05,1.,.92), clamp(table * .95, 0., 1.15)) + vec3(1.05,.72,.42) * chair * .85 + vec3(1.5,1.25,.9) * spot;`,
};

export async function build({ T, map, noise, uniforms, quality, touch }) {
  const kit = kitMaterial(noise, { mirror: true }), group = new THREE.Group(), r = rng(8), tri = map.roofs.find((q) => q.kind === 'triangle'), seat = map.ground.find((q) => q.box);
  const party = new G.PoolParty(T, { kit, uniforms });
  const top = new TableTop(T, map, [...map.solids.filter((Q) => Q.kind === 'chalk'), ...party.spots]), add = (geo, mat = kit) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  group.add(P.barFloor(noise), P.baize(T, map, noise), tableRoad(T, noise, kit, P.CLOTH_ROAD, P.cushionWalls), spills(T, noise, uniforms), P.slotSides(T, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.2, side: THREE.DoubleSide })), party.root);

  add(P.rails(T, map)); add(P.pipes(T)); add(join(map.things.map((Q) => put(X.KINDS[Q.kind](), Q.x, Q.y, Q.z, Q.turn || 0))));
  const rail = T.branches[1]; add(join(plank(T, rail, [[-5.2, -1.5], [-5.2, -0.05], [-4.4, -0.05], [4.4, -0.05], [5.2, -0.05], [5.2, -1.5], [-5.2, -1.5]], { c: (k, s) => (s === 1 || s === 3 ? 0xcaa877 : s === 2 ? [0x8a4a2a, 0x7f4326, 0x93512f][Math.floor(k / 24) % 3] : 0x4a2212), r: 0.4, g: 'polish' }), under(T, rail, 26, 14).filter((q) => q.y > 2 && top.road(q.x, q.z, 8) > 0).map((q) => S(rod(1.1, q.y - 1.4, 1.1, 14), P.BRASS, q.x, (q.y - 1.4) / 2, q.z)))); // polished wood on brass legs
  const covers = (k) => T.covers.filter((q) => q.kind === k); add(join(...covers('case').map((C) => G.cueCase(T, C)), ...covers('pocket').map((C) => G.ballReturn(T, C)), G.triangle(tri, T.solids)));
  add(join(T.solids.filter((Q) => Q.kind === 'chalk').map((Q) => put(X.KINDS.chalk(), Q.x, CLOTH, Q.z, Q.turn, Q.w / 10)))); add(join(G.armchair(seat, T.solids)));
  const stage = lite({ T, group, kit, seed: 14 }), CHALK = [0x2f74d0, 0x3b83dc, 0x2a68bd];
  for (const [a, b] of [[1.18, 1.98], [3.02, 3.86]]) stack(stage, a, b, { looks: CHALK.map((c) => ({ c, r: 1, g: 'paper' })), high: 9, long: 15, wide: 26.4, slack: 0.4, ground: CLOTH });
  { // Two balls that roll apart, come back and crack together, over and over, in the way of the jump
    const J = jumpAt(T, 2), g = frameAt(T, T.next(J.lip, J.len >> 1)); g.position.y = CLOTH; group.add(g); const balls = [[-1, 0xe8a91c], [1, 0xc8242c]].map(([s, c]) => { const b = new THREE.Group(); g.add(b); stage.add([S(ball(6.6, 40, 28), { c: (x, y) => (Math.abs(y) > 4 ? 0xf6efe0 : c), r: 0.1 })], { parent: b }); return [b, s]; }); let t = 0, was = 0;
    stage.ticks.push((dt, { focus: at, sound, race }) => { t += dt; const w = Math.abs(Math.sin(t * 1.5)), x = 6.7 + w * 11; for (const [b, s] of balls) { b.position.set(s * x, 6.6, 0); b.rotation.z = (-s * x) / 6.6; } const turn = Math.floor((t * 1.5) / Math.PI); if (turn !== was) { was = turn; const near = 1 - Math.hypot(at.x - g.position.x, at.z - g.position.z) / 85; if (near > 0 && race?.count <= 0) sound?.clack(26, near * 0.8, Math.max(-1, Math.min(1, (g.position.x - at.x) / 40))); } });
  }
  void HALF;
  const cue = new G.Cue(map.balls, kit); group.add(cue.mesh);

  const focus = new THREE.Vector3();

  const models = {
    mat: kit, ownRoads: true, post: 0xe0ad4a, props: X.props, breaks: X.breaks, bits: X.bits, herds: { bunny: [X.bunny, 0.9] }, crowd: X.pawns, crowdColors: X.crowdColors,
  };
  let view = null;
  return {
    parts: [group], models, finish: party, height: (x, z) => top.height(x, z), dress: (play) => { view = new G.BallsView(play.things.balls, 0.75); group.add(view.root); return [new THREE.Group()]; },
    stand: (x, z) => top.on(x, z, 11) && top.road(x, z) > 0.2 && !top.blocked(x, z, 1.2),
    update(dt, at0) { const { focus: at, fx, race } = at0; focus.copy(at); party.update(dt, { race, focus: at, fx }); view.update(dt); cue.update(dt, race); stage.update(dt, at0); },
   
  };
}
