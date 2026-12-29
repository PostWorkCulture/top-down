// Draws the island. Every scene exports `look` (light and sky) and `build`, which
// returns: parts to show at once, height(x, z) of the ground, stand(x, z, y) for
// where people may stand, dress(play) for scenery that must avoid the crowd,
// models that replace the standard ones, and update(dt, ...) for anything moving.
import * as THREE from 'three';
import { Terrain } from '../terrain.js';
import { kitMaterial, join } from '../shapes.js';
import * as G from './island-course.js';
import { buildRoad } from '../road.js';
import { buildNature, buildWaterfall } from '../nature.js';
import { keepClear } from '../things-view.js';
import { Finish, finishClear } from '../finish.js';
import { jumpAt, lite } from '../launch.js';
import { shape as S, ball, rod, range } from '../shapes.js';
import { GLOW } from '../light.js';

export const look = { background: 0x1d8f95, exposure: 1.11, env: 0.22, sunDir: [-0.5, 1, -0.42], hemi: [0xbfe0ff, 0x7d7a48, 0.85], sun: [0xffedc8, 2.9] };

export async function build({ T, map, noise, uniforms, quality }) {
  const terrain = new Terrain(T, map, quality.cell), { height: H, road, rock } = { height: (x, z) => terrain.height(x, z), road: terrain.road, rock: terrain.rock }, W = map.waterfall;
  const out = {
    parts: [terrain.mesh(noise, uniforms), terrain.water(noise, uniforms), buildRoad(T, noise, terrain)], models: {}, height: H,
    stand: (x, z, y) => terrain.at(road, x, z) > (map.dirt ? 13 : 11.6) && H(x, z) > 0.5 && Math.abs(H(x, z) - y) < 3.5 && terrain.at(rock, x, z) < 0.5,
    sea: (x, z) => H(x, z) < 0,
  };
  // What the road goes through
  const kit = kitMaterial(noise), course = new THREE.Group(), of = (k) => T.solids.filter((Q) => Q.kind === k), put = (geo, mat = kit) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; course.add(m); };
  put(join(G.igloo(of('igloo')))); put(join(G.wreck(of('hull')))); put(join(of('stack').map(G.stack))); put(join(of('boat').map(G.boat)));
  const UP = new THREE.Vector3(), pines = of('pine').map((Q) => { const m = new THREE.Mesh(join(G.pine(Q)).translate(-Q.x, -Q.y, -Q.z), kit); m.position.set(Q.x, Q.y, Q.z); m.castShadow = m.receiveShadow = true; course.add(m); return { Q, m, a: 0, v: 0, down: false }; }); // each on its own: they fall over
  const roof = { bridge: G.coveredBridge, tunnel: G.redTunnel, barn: G.barn }; for (const C of T.covers) put(join(roof[C.kind](T, C)));
  const boards = G.signs(T, T.covers); course.add(boards.group, ...T.spills.map((Q) => G.pond(T, Q, noise))); out.parts.push(course);
  const SNOW = 0xf4f8ff, SAND = 0xe3bd7e; Object.assign(out.models, {
    props: { snowman: G.snowman, castle: G.castle, parasol: G.parasol, barndoors: G.barnDoors }, bits: { snow: () => new THREE.IcosahedronGeometry(0.5, 1) },
    breaks: { snowman: [22, [SNOW, 0xdfeaf7, SNOW], [1.1, 1, 1.1], 'snow'], castle: [30, [SAND, 0xcfa566], [0.8, 0.5, 0.8]], parasol: [14, [0xff5a36, 0xfff6e0], [1.2, 0.08, 0.7]], barndoors: [38, [0xa82a24, 0xb63028, 0xf4efe2], [2.4, 0.2, 0.7]] },
  });
  // The geyser: a hot blue pool in the way, and columns of water that go off when a car crosses the grating
  const stage = lite({ T, group: course, kit, seed: 9 }), GJ = jumpAt(T, 45), mid = T.next(GJ.lip, Math.round(GJ.len * 0.36)), gx = T.x[mid], gz = T.z[mid], gy = H(gx, gz) + 0.35;
  stage.add([S(rod(15.5, 0.3, 15.5, 44).scale(1, 1, 1.25), { c: 0x2fb8c8, r: 0.05, e: GLOW.indicator }), S(rod(9.5, 0.32, 9.5, 40).scale(1, 1, 1.25), { c: 0x0f6f9c, r: 0.05, e: GLOW.inner }, 0, 0.03, 0), ...range(22, (k) => { const a = (k / 22) * Math.PI * 2, q = 1 + ((k * 7) % 5) * 0.12; return S(ball(2.1 * q, 10, 7).scale(1.4, 0.62, 1), { c: k % 3 ? 0xd9b27a : 0xc48f58, r: 0.95 }, Math.cos(a) * 16.2, 0.1, Math.sin(a) * 20, 0, -a); })]).position.set(gx, gy, gz);
  let fall = null; const finish = out.finish = new Finish(T, { noise, uniforms, quality }); out.parts.push(finish.root);
  out.dress = (play) => {
    const nature = buildNature(T, terrain, noise, uniforms, quality, [...play.groups.flatMap((g) => g.people), ...keepClear(T), ...finishClear(T), ...G.keepOff(T)]);
    out.models.kinds = nature.userData.kinds; fall = buildWaterfall(map, terrain, noise, uniforms); return fall ? [nature, fall] : [nature];
  };
  out.update = (dt, at) => {
    const { focus, fx, wake, race } = at; finish.update(dt, { race, focus, fx }); stage.update(dt, at); if (Math.random() < dt * 12 && Math.hypot(focus.x - gx, focus.z - gz) < 90) fx.emit('mist', gx + (Math.random() - 0.5) * 22, gy + 0.6, gz + (Math.random() - 0.5) * 26, 0, 3, 0);
    for (const P of pines) {
      const { Q } = P, down = Q.flatT > 0.8; if (down && !P.down) { P.v = 1.5; const near = Math.hypot(focus.x - Q.x, focus.z - Q.z); if (near < 90) { for (let k = 0; k < 26; k++) fx.emit(k % 3 ? 'snow' : 'leaf', Q.x + (Math.random() - 0.5) * 5, Q.y + 1 + Math.random() * 7, Q.z + (Math.random() - 0.5) * 5, Math.cos(Q.way) * 7 + (Math.random() - 0.5) * 8, 3, Math.sin(Q.way) * 7 + (Math.random() - 0.5) * 8, 1); at.sound?.veil('leaves', 0.7 * (1 - near / 90)); } } P.down = down; if (!down && !P.a) continue;
      if (down) { P.v += (2 + 8 * Math.sin(P.a)) * dt; P.a = Math.min(1.46, P.a + P.v * dt); } else P.a = Math.max(0, P.a - dt * 2.4); P.m.quaternion.setFromAxisAngle(UP.set(Math.sin(Q.way), 0, -Math.cos(Q.way)), P.a);
    }
    if (fall && Math.random() < dt * 26 && Math.hypot(focus.x - W.x, focus.z - W.z) < 90) fx.emit('mist', W.x + (Math.random() - 0.5) * W.width, 0.5, W.z + 3, 0, 0, 3);
    if (fall && Math.random() < dt * 14 && Math.hypot(focus.x - W.x, focus.z - W.z) < 60) wake.drop(W.x + (Math.random() - 0.5) * W.width, W.z + 3 + Math.random() * 3, 0.6);
  };
  return out;
}
