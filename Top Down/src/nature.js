import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, rng, smooth } from './noise.js';
import { runs } from './road.js';
import { sampleOf } from './track.js';
import { tuftGeometry, grassMaterial, flowerGeometry, flowerMaterial, treeKinds } from './foliage.js';
import { OWN } from './side-looks.js';
import { TILES } from './split.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const col = (h) => new THREE.Color(h);

// Splits instances into map tiles so off-screen tiles are skipped.
export function scatter(parent, geo, mat, items, { cell = 70, cast = false, receive = true, grass = false } = {}) {
  if (!grass) cell *= TILES.by; const tiles = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  for (const it of items) {
    const k = `${Math.floor(it.x / cell)},${Math.floor(it.z / cell)}`;
    if (!tiles.has(k)) tiles.set(k, []);
    tiles.get(k).push(it);
  }
  for (const list of tiles.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      q.setFromEuler(e.set(it.rx || 0, it.r || 0, it.rz || 0, 'YXZ'));
      s.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1);
      mesh.setMatrixAt(i, m.compose(V(it.x, it.y, it.z), q, s));
      if (it.c) mesh.setColorAt(i, it.c);
    });
    mesh.castShadow = cast; mesh.receiveShadow = receive;
    if (grass) mesh.userData.grass = list.length;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

/* ---------- Placing everything ---------- */
// o: what grows here, when it is not Island circuit: { pick(dice, snowy, warm) gives [kind, size, height], kinds: more kinds of plant, woods: how thick the trees stand (1 is Island's),
// grass: [root, middle, middle, tip, tip] colours or false for none, near: grass only this near a road that runs close to the ground (from a road high up nobody can see it, and there is a lot of it in view), flowers: false, poles: false, piers: false, under: how much undergrowth, stones: colours }
export function buildNature(T, terrain, noise, uniforms, quality, people = [], o = {}) {
  // Trampled ground: no tall grass or trees where the crowd stands.
  const feet = new Set(), cellOf = (x, z) => Math.round(x / 1.5) * 10000 + Math.round(z / 1.5);
  for (const p of people) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) feet.add(cellOf(p.hx + a * 1.1, p.hz + b * 1.1));
  const g = new THREE.Group(), r = rng(77), A = (grid, x, z) => terrain.at(grid, x, z);
  const X1 = terrain.x0 + (terrain.nx - 1) * terrain.cell, Z1 = terrain.z0 + (terrain.nz - 1) * terrain.cell;
  const grassy = (x, z) => 1 - Math.max(A(terrain.snow, x, z), A(terrain.sand, x, z), A(terrain.dirt, x, z), A(terrain.rock, x, z));

  // Grass
  const step = o.grass === false ? 1e9 : quality.grassStep, grass = [], flowers = [];
  const low = new Set(), spotOf = (x, z) => Math.round(x / 16) * 10000 + Math.round(z / 16);
  if (o.near) for (let i = 0; i < T.total; i += 8) if (T.y[i] - terrain.height(T.x[i], T.z[i]) < 20) for (let a = -o.near; a <= o.near; a += 16) for (let b = -o.near; b <= o.near; b += 16) if (a * a + b * b <= o.near * o.near) low.add(spotOf(T.x[i] + a, T.z[i] + b));
  const FC = [col(0xf2efe6), col(0xffc81e), col(0x3f86ff), col(0xf070d8)];
  for (let z = terrain.z0; z < Z1; z += step) for (let x = terrain.x0; x < X1; x += step) {
    const px = x + (r() - 0.5) * step * 1.5, pz = z + (r() - 0.5) * step * 1.5;
    if (A(terrain.road, px, pz) < (T.map.dirt ? 12.9 : 11.35) || feet.has(cellOf(px, pz)) || (o.near && !low.has(spotOf(px, pz)))) continue;
    const y = terrain.height(px, pz);
    if (y < 0.9) continue;
    const k = grassy(px, pz);
    if (k < 0.35 + r() * 0.4) continue;
    const s = 0.75 + fbm(px * 0.05, pz * 0.05, 2, 0, 31) * 0.75 + r() * 0.25;
    grass.push({ x: px, y: y - 0.08, z: pz, r: r() * 6.28, s: s * quality.grassScale });
    const patch = fbm(px * 0.028, pz * 0.028, 3, 0, 44);
    if (o.flowers !== false && patch > 0.52 && r() < (patch - 0.5) * 0.3 * (step / 1.5)) {
      const kind = Math.floor(fbm(px * 0.009, pz * 0.009, 2, 0, 63) * 9) % 4;
      flowers.push({ x: px, y: y, z: pz, r: r() * 6.28, s: (0.9 + r() * 0.35) * quality.grassScale, c: FC[kind] });
    }
  }
  // Shuffled, so drawing only part of the list thins the grass evenly.
  for (const list of [grass, flowers]) for (let i = list.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
  const turf = o.grass === false ? null : (T.turf = { geo: tuftGeometry(quality.blades), mat: grassMaterial(noise, uniforms, o.grass || undefined), step, s: quality.grassScale }); // also for what hides the ways in to the short cuts: veil-view.js
  if (turf && grass.length) scatter(g, turf.geo, turf.mat, grass, { cell: 56, grass: true });
  scatter(g, flowerGeometry(), flowerMaterial(uniforms), flowers, { cell: 100, grass: true });

  // Trees. Keep the view of the road clear: nothing tall just south of it.
  const kinds = { ...treeKinds(uniforms), ...o.kinds?.(uniforms) }, woods = o.woods ?? 1;
  const place = Object.fromEntries(Object.keys(kinds).map((k) => [k, []])), taken = people.map((p) => ({ x: p.hx, z: p.hz, gap: 2.4 }));
  const open = (x, z, h) => {
    if (A(terrain.road, x, z) < 14.5) return false;
    for (let d = 3; d < h * (o.view ?? 0.72); d += 3) if (A(terrain.road, x, z - d) < 10.5) return false;
    return true;
  };
  // A car that runs wide across open ground gets some way past its edge before it is turned back: further than a tree keeps from the road.
  // So no tree stands that near open ground. It is left out after its place is chosen, so every other tree stays where it was
  const reached = (x, z) => { for (let i = 0; i < T.n; i += 2) if (T.wild[i] && (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2 < (T.limit[i] + 17) ** 2) return true; return false; };
  for (let i = 0; i < quality.trees * 0.45 * Math.max(1, woods); i++) { // woods here and there with open grass between, so the road is easy to pick out
    const x = terrain.x0 + r() * (X1 - terrain.x0), z = terrain.z0 + r() * (Z1 - terrain.z0), y = terrain.height(x, z);
    if (y < 1.3 || A(terrain.rock, x, z) > 0.35 || A(terrain.sand, x, z) > 0.6 || A(terrain.dirt, x, z) > 0.2) continue;
    const snow = A(terrain.snow, x, z) > 0.4, forest = fbm(x * 0.018, z * 0.018, 3, 0, 15);
    if (r() > (smooth(0.4, 0.62, forest) * 0.8 + (snow ? 0.16 : 0.2)) * woods) continue;
    const pick = r(), warm = fbm(x * 0.007, z * 0.007, 2, 0, 8);
    let kind, s = 0.95 + r() * 0.5, h = 9;
    if (o.pick) { [kind, s, h] = o.pick(r, snow, warm); }
    else if (snow || pick < 0.3) { kind = r() < 0.5 ? 'pineA' : 'pineB'; s *= r() < 0.3 ? 0.5 : 1; h = 10; }
    else if (pick < 0.42) { kind = warm > 0.5 ? 'bush' : 'bushT'; h = 2.5; }
    else kind = warm + (r() - 0.5) * 0.3 > 0.5 ? (r() < 0.5 ? 'greenA' : 'greenB') : (r() < 0.5 ? 'tealA' : 'tealB');
    if (!open(x, z, h * s)) continue;
    const gap = h < 3 ? 2.5 : 4.6 * s;
    if (taken.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (gap + q.gap) ** 2 * 0.5)) continue;
    taken.push({ x, z, gap });
    const tree = { x, y: y - 0.15, z, r: r() * 6.28, s, rx: (r() - 0.5) * 0.1, rz: (r() - 0.5) * 0.1, c: new THREE.Color().setHSL(0, 0, 0.82 + r() * 0.18).lerp(new THREE.Color(r() < 0.5 ? 0xffe9a0 : 0xa8e0ff), r() * 0.35) };
    if (h < 3 || !reached(x, z)) place[kind].push(tree);
  }
  // Undergrowth around the feet of the trees and along the grass edges
  for (let i = 0; i < quality.trees * 0.2 * (o.under ?? 1); i++) {
    const x = terrain.x0 + r() * (X1 - terrain.x0), z = terrain.z0 + r() * (Z1 - terrain.z0), y = terrain.height(x, z);
    if (y < 1.2 || A(terrain.road, x, z) < 13.2 || feet.has(cellOf(x, z)) || A(terrain.snow, x, z) > 0.3) continue;
    const k = grassy(x, z);
    if (k < 0.3 || (k > 0.85 && fbm(x * 0.03, z * 0.03, 2, 0, 90) < 0.56) || r() < 0.35) continue;
    place[fbm(x * 0.012, z * 0.012, 2, 0, 8) > 0.5 ? 'bush' : 'bushT'].push({ x, y: y - 0.1, z, r: r() * 6.28, s: 0.45 + r() * 0.5 });
  }
  for (const k in kinds) {
    scatter(g, kinds[k].leaves, kinds[k].mat, place[k], { cell: 110, cast: true });
    if (kinds[k].wood) scatter(g, kinds[k].wood, kinds[k].bark, place[k].map((q) => ({ ...q, c: null })), { cell: 110, cast: true });
  }

  buildProps(T, terrain, g, r, (x, z) => feet.has(cellOf(x, z)), o);
  g.userData.kinds = kinds;
  return g;
}

function buildProps(T, terrain, g, r, crowded, o) {
  const M = (c, rough = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, envMapIntensity: 0.3 });
  const wood = M(0x7a4c30), rubber = M(0x17171a, 0.75), stone = new THREE.MeshStandardMaterial({ color: 0x8c8078, roughness: 0.95, flatShading: true, envMapIntensity: 0.3 });

  // Fences
  const posts = [], rails = [];
  const Q = T.map.train, ri = Q ? sampleOf(T, Q.u) : 0, onRail = (x, z) => Q && Math.abs((z - T.z[ri]) * T.nx[ri] - (x - T.x[ri]) * T.nz[ri]) < 3.4 && Math.hypot(x - T.x[ri], z - T.z[ri]) < 60;
  for (const [s, len] of runs(T, (i) => T.edge[i] === 'fence' && !T.gap[i], true)) for (const side of [-1, 1]) {
    if (s >= T.n && OWN.has(T.map.routes?.[T.path[s]]?.look)) continue; // its own edges: side-looks.js
    let prev = null;
    for (let k = 0; k <= len; k += 5) {
      const j = s + Math.min(k, len - 1), i = s < T.n ? j % T.n : j, pier = s >= T.n && T.bridge[i], o = (s < T.n ? 13 + T.wide[i] : T.limit[i] + (pier ? 0.5 : 1)) * side, x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o, y = pier ? T.y[i] - 0.1 : terrain.height(x, z);
      if ((T.cut[i] | T.free[i]) & (side > 0 ? 2 : 1) || onRail(x, z) || (s >= T.n && i - T.branches[T.path[i]].start < (T.map.routes[T.path[i]].veil?.long || -9) + 26)) { prev = null; continue; } // nor where a hidden way in would be given away by it
      const p = V(x, y, z);
      posts.push({ x, y: y + 0.75, z, r: r() * 0.4, rz: (r() - 0.5) * 0.12, s: 1 });
      if (prev) for (const h of [0.62, 1.2]) {
        const d = p.clone().sub(prev), m = prev.clone().add(p).multiplyScalar(0.5);
        rails.push({ x: m.x, y: m.y + h, z: m.z, r: -Math.atan2(d.z, d.x), rz: Math.atan2(d.y, Math.hypot(d.x, d.z)), sx: d.length() * 1.04, sy: 1, sz: 1 });
      }
      prev = p;
    }
  }
  const first = g.children.length;
  scatter(g, new THREE.BoxGeometry(0.42, 1.9, 0.42), wood, posts, { cell: 120, cast: true });
  scatter(g, new THREE.BoxGeometry(1, 0.22, 0.14), wood, rails, { cell: 120, cast: true });

  // Tyre walls and the stacks beside every ramp
  const tyres = [], T2 = (x, y, z) => tyres.push({ x, y, z, r: r() * 3, rx: Math.PI / 2 + (r() - 0.5) * 0.16, s: 0.95 + r() * 0.12 });
  for (const [s, len] of runs(T, (i) => T.edge[i] === 'tyres')) for (const side of [-1, 1]) for (let k = 0; k < len; k += 1.75) {
    const i = (s + Math.floor(k)) % T.n; if ((T.cut[i] | T.free[i]) & (side > 0 ? 2 : 1)) continue; const o = (10.5 + r() * 0.25) * side, x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o;
    for (let h = 0; h < 2; h++) T2(x + (r() - 0.5) * 0.2, T.high(i, o) + 0.15 + h * 0.62, z + (r() - 0.5) * 0.2);
  }
  for (const J of T.jumps) if (!T.map.dirt || J.lip >= T.n) for (const [at, dir] of [[J.lip, -1], [J.land, 1]]) for (const side of [-1, 1]) for (let k = 0; k < 5; k++) { // a dirt track has foam blocks there instead (dirt.js)
    if (at >= T.n && T.bridge[at]) continue; const i = T.next(at, dir * (1 + k * 1.9 | 0)), e = T.edge[i], main = at < T.n, wide = T.wide[i] || 0;
    // They stand on the barrier or just behind it, never on ground a car can reach: it is the barrier that stops a car (see shape.js), so one on the ground in front of it would be driven through
    if (at >= T.n && (OWN.has(T.map.routes?.[T.path[at]]?.look) || T.map.routes?.[T.path[at]]?.veil)) continue; // and none that would show from the road where a hidden short cut is
    const [o, up] = e === 'wall' && main ? [11 + wide, 1.87] : e === 'tyres' && main ? [10.6, 1.45] : e === 'fence' ? [(main ? 12.75 + wide : T.limit[i] + 0.75) + 1.6, 0.3] : [0, 0]; if (!o) continue;
    const x = T.x[i] + T.nx[i] * o * side, z = T.z[i] + T.nz[i] * o * side;
    for (let h = 0; h < (up > 1 ? 2 : 3) - (k > 2 ? 1 : 0); h++) T2(x, T.high(i, o * side) + up + h * 0.62, z);
  }
  const tyre = new THREE.TorusGeometry(0.62, 0.32, 7, 12);
  scatter(g, tyre, rubber, tyres, { cell: 90, cast: true });
  for (const m of g.children.slice(first)) m.userData.barrier = true; // cars can be knocked through these

  // Boulders and pebbles along the shore and under cliffs
  const rock = new THREE.IcosahedronGeometry(1, 2), pa = rock.attributes.position;
  for (let i = 0; i < pa.count; i++) { const k = 0.78 + fbm(pa.getX(i) * 1.7 + 9, pa.getY(i) * 1.7 + pa.getZ(i) * 2.3, 2, 0, 3) * 0.45; pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k * 0.8, pa.getZ(i) * k); }
  rock.computeVertexNormals();
  const rocks = [], shades = (o.stones || [0x9b8d80, 0x7c7068, 0xb39d84, 0x6b6763]).map(col);
  for (let i = 0; i < 9000; i++) {
    const x = terrain.x0 + r() * (terrain.nx * terrain.cell), z = terrain.z0 + r() * (terrain.nz * terrain.cell), y = terrain.height(x, z);
    if (terrain.at(terrain.road, x, z) < 14) continue;
    const shore = y > -0.9 && y < 0.7, cliff = terrain.at(terrain.rock, x, z) > 0.3;
    if (shore && fbm(x * 0.03, z * 0.03, 2, 0, 71) > 0.55) for (let k = 0; k < 5; k++) {
      const px = x + (r() - 0.5) * 6, pz = z + (r() - 0.5) * 6;
      rocks.push({ x: px, y: terrain.height(px, pz), z: pz, r: r() * 6, s: 0.18 + r() * 0.32, c: shades[(r() * 4) | 0] });
    } else if (cliff && y > 0 && r() < 0.25) rocks.push({ x, y, z, r: r() * 6, rx: r(), s: 0.6 + r() * 1.5, c: shades[(r() * 4) | 0] });
  }
  scatter(g, rock, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true, envMapIntensity: 0.3 }), rocks, { cell: 100, cast: true });

  // Bridge piers, skipped where another road runs underneath
  const piers = [];
  if (o.piers !== false) for (const [s, len] of runs(T, (i) => T.bridge[i] && !T.gap[i])) for (let k = 9; k < len - 6; k += 24) {
    const i = (s + k) % T.n; let clear = true;
    for (let j = 0; j < T.n; j += 4) { const d = Math.abs(j - i); if (Math.min(d, T.n - d) > 40 && Math.hypot(T.x[j] - T.x[i], T.z[j] - T.z[i]) < 22) { clear = false; break; } }
    if (clear) piers.push({ x: T.x[i], y: T.y[i] - 7.4 - Math.abs(T.lean[i] || 0) * 9.8 /* under the low side, where the road leans */, z: T.z[i], r: -Math.atan2(T.tz[i], T.tx[i]) });
  }
  scatter(g, mergeGeometries([new THREE.BoxGeometry(2.6, 9, 15), new THREE.BoxGeometry(3.6, 0.9, 19).translate(0, 4, 0)]), M(0x73757b), piers, { cell: 200, cast: true });

  // Telegraph poles with wires
  const pole = mergeGeometries([new THREE.CylinderGeometry(0.2, 0.28, 12, 7).translate(0, 5.5, 0), new THREE.BoxGeometry(3.4, 0.26, 0.26).translate(0, 10.6, 0), new THREE.CylinderGeometry(0.09, 0.09, 0.4, 5).translate(-1.4, 10.95, 0), new THREE.CylinderGeometry(0.09, 0.09, 0.4, 5).translate(1.4, 10.95, 0)]);
  const poles = [], wires = [];
  let last = null;
  if (o.poles !== false) for (let i = 40; i < T.n; i += 46) {
    let spot = null;
    for (const side of [-1, 1]) {
      const x = T.x[i] + T.nx[i] * 17 * side, z = T.z[i] + T.nz[i] * 17 * side;
      if (terrain.at(terrain.road, x, z) > 14 && terrain.height(x, z) > 1.2 && terrain.at(terrain.rock, x, z) < 0.6 && !crowded(x, z) && T.nz[i] * side < 0.35) { spot = { x, z }; break; }
    }
    if (!spot) { last = null; continue; }
    const p = { ...spot, y: terrain.height(spot.x, spot.z), r: -Math.atan2(T.nz[i], T.nx[i]) + (r() - 0.5) * 0.2, rz: (r() - 0.5) * 0.08 };
    poles.push(p);
    if (last && Math.hypot(last.x - p.x, last.z - p.z) < 62) for (const e of [-1.4, 1.4]) for (let k = 0; k < 10; k++) for (const t of [k / 10, (k + 1) / 10]) {
      const ax = last.x + Math.cos(last.r) * e, az = last.z - Math.sin(last.r) * e, bx = p.x + Math.cos(p.r) * e, bz = p.z - Math.sin(p.r) * e;
      wires.push(ax + (bx - ax) * t, last.y + 11.1 + (p.y - last.y) * t - Math.sin(t * Math.PI) * 1.5, az + (bz - az) * t);
    }
    last = p;
  }
  scatter(g, pole, wood, poles, { cell: 200, cast: true });
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  g.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 })));
}

export function buildWaterfall(map, terrain, noise, uniforms) {
  const W = map.waterfall;
  if (!W) return null;
  const path = [], geo = new THREE.BufferGeometry(), p = [], uv = [], idx = [];
  // Follow the cliff down from its top, then drop free.
  for (let k = 0; k <= 16; k++) {
    const t = k / 16, z = W.z - 13 + t * 17;
    path.push([Math.max(-0.1, Math.min(W.y, W.y * (1 - Math.max(0, t - 0.25) ** 1.7 * 1.75))), z]);
  }
  path.forEach(([y, z], k) => {
    for (let s = 0; s <= 6; s++) {
      const a = s / 6 - 0.5; p.push(W.x + a * W.width, Math.max(y, terrain.height(W.x + a * W.width, z) + 0.35) - a * a * 1.2, z + (0.25 - a * a) * 2); uv.push(s / 6, k / 16);
      if (k < 16 && s < 6) { const o = k * 7 + s; idx.push(o, o + 7, o + 1, o + 1, o + 7, o + 8); }
    }
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uNoise: { value: noise }, uTime: uniforms.uTime },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uNoise; uniform float uTime; varying vec2 vU; void main(){
      float a = texture2D(uNoise, vec2(vU.x*1.1, vU.y*.28 - uTime*.2)).r, b = texture2D(uNoise, vec2(vU.x*2.7+.3, vU.y*.4 - uTime*.33)).r;
      float s = smoothstep(.36,.62, a*.6+b*.5); float e = smoothstep(0.,.12+a*.1,vU.x)*smoothstep(1.,.88-a*.1,vU.x);
      gl_FragColor = vec4(mix(vec3(.28,.62,.62), vec3(1.), max(s, smoothstep(.7,1.,vU.y))), e*mix(.75,.98,s)); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 2;
  return m;
}
