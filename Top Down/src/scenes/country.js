// Draws an outdoor circuit: the land, the road, what grows there and the finish line, all from Island circuit's own code. Each circuit's
// scene file says what is different about it. In spec:
//   road       how the road looks (style in road.js)          nature   what grows and lies about (o in nature.js)
//   solids     { kind: (Q) => shapes } for what stands on open ground, at its own spot
//   lava       lava wherever the land lies below 0, in place of water (lava.js)          crowd     how many people in the stand, 0 to 1
//   extra(stage, terrain)   landmarks. stage.add(shapes) puts them there. Return a list of [x, z, r] nothing may grow in
//   update(dt, at, stage)   anything that moves
import * as THREE from 'three';
import { Terrain } from '../terrain.js';
import { kitMaterial, join, put } from '../shapes.js';
import { buildRoad } from '../road.js';
import { buildNature, buildWaterfall } from '../nature.js';
import { keepClear } from '../things-view.js';
import { Finish, finishClear } from '../finish.js';
import { lite } from '../launch.js';
import { lavaSea } from '../lava.js';

export async function country({ T, map, noise, uniforms, quality }, spec) {
  const terrain = new Terrain(T, map, quality.cell), H = (x, z) => terrain.height(x, z), wet = !map.country?.dry, sun = spec.look.sunDir, l = Math.hypot(sun[0], sun[2]) || 1, W = map.waterfall;
  const kit = kitMaterial(noise), group = new THREE.Group(), stage = lite({ T, group, kit, seed: 7 }); Object.assign(stage, { height: H, terrain, noise, uniforms, quality });
  const out = {
    parts: [terrain.mesh(noise, uniforms), ...(wet ? [terrain.water(noise, uniforms)] : []), ...(spec.lava ? [lavaSea(terrain, noise, uniforms)] : []), buildRoad(T, noise, terrain, [sun[0] / l, sun[2] / l], spec.road), group], models: { ...spec.models }, height: H,
    stand: (x, z, y) => terrain.at(terrain.road, x, z) > (map.dirt ? 13 : 11.6) && H(x, z) > 0.5 && Math.abs(H(x, z) - y) < 3.5 && terrain.at(terrain.rock, x, z) < 0.5, sea: (x, z) => wet && H(x, z) < 0,
  };
  const solid = T.solids.filter((Q) => spec.solids?.[Q.kind]).map((Q) => put(spec.solids[Q.kind](Q), Q.x, Q.y, Q.z, Q.turn || 0)); if (solid.length) stage.add(solid);
  const clear = (spec.extra?.(stage, terrain) || []).flatMap(([x, z, r]) => { const spots = []; for (let a = -r; a <= r; a += 3) for (let b = -r; b <= r; b += 3) if (a * a + b * b <= r * r) spots.push({ hx: x + a, hz: z + b }); return spots; });
  let fall = null; const finish = (out.finish = new Finish(T, { noise, uniforms, quality: { ...quality, crowd: spec.crowd ?? quality.crowd } })); out.parts.push(finish.root);
  out.dress = (play) => {
    const nature = buildNature(T, terrain, noise, uniforms, quality, [...play.groups.flatMap((g) => g.people), ...keepClear(T), ...finishClear(T), ...clear], spec.nature); out.models.kinds = nature.userData.kinds;
    fall = buildWaterfall(map, terrain, noise, uniforms); return fall ? [nature, fall] : [nature];
  };
  out.update = (dt, at) => {
    const { focus, fx, race } = at; finish.update(dt, { race, focus, fx }); stage.update(dt, at); spec.update?.(dt, at, stage);
    if (fall && Math.random() < dt * 26 && Math.hypot(focus.x - W.x, focus.z - W.z) < 110) fx.emit('mist', W.x + (Math.random() - 0.5) * W.width, 0.5, W.z + 4, 0, 1, 3);
  };
  return out;
}
export { join, put };
