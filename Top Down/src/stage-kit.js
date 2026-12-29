// What every household map shares when it is drawn: tops and floors with their own
// surface, walls along the road, tunnels, start lights and party, crowds, and
// everything in hazards.js. A scene makes a Stage, fills it, and returns stage.scene(...).
import * as THREE from 'three';
import { rng } from './noise.js';
import { scatter } from './nature.js';
import { runs } from './road.js';
import { TableTop, tableRoad, spills, dustMotes, mainAt } from './table.js';
import { TableParty } from './table-party.js';
import { along, arch, vault } from './arches.js';
import { kitMaterial, shape as S, join, put, picture, sign, range, rbox, ball, rod, ring, tube, TAU, HALF } from './shapes.js';
import { GLOW } from './light.js';
import { SMOOTH } from './mirror.js';

export const rand = (a, b) => a + Math.random() * (b - a), any = (l) => l[(Math.random() * l.length) | 0];
export const text = (g, size, style = 'italic 700') => { g.font = `${style} ${size}px "Roboto Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; };
const V3 = (a) => new THREE.Vector3(...a), BUMP = '{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a2 = cross(dy, normal), b2 = cross(normal, dx); float det = dot(dx, a2); normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * a2 + dFdy(gH) * b2)); }';

// A lit material painted by a few lines of GLSL. They are given p (the ground position), show (1 close up,
// 0 far away) and helpers n(scaled position), line(distance, half width) and h(id), and set col, rough,
// gH (bumps) and glow. at: also gives them vAt, from an attribute of the shape called aAt.
export function surface(noise, uniforms, code, { extra = {}, head = '', env = 0.35, clear = 0, at = false, ...rest } = {}) {
  const m = clear ? new THREE.MeshPhysicalMaterial({ envMapIntensity: env, clearcoat: clear, clearcoatRoughness: 0.12, ...rest }) : new THREE.MeshStandardMaterial({ envMapIntensity: env, ...rest });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise }; s.uniforms.uTime = uniforms.uTime; Object.assign(s.uniforms, extra);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp, vWn;${at ? ' attribute vec2 aAt; varying vec2 vAt;' : ''}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.)).xyz; vWn = normal;' + (at ? ' vAt = aAt;' : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp, vWn; ${at ? 'varying vec2 vAt;' : ''} uniform sampler2D uNoise; uniform float uTime; float gH, rough; vec3 glow;
      vec4 n(vec2 q) { return texture2D(uNoise, q); } vec4 soft(vec2 q) { return texture2D(uNoise, q, 3.2); } float h(vec2 q) { return fract(sin(dot(q, vec2(91.7, 37.3))) * 4375.5); } float h(float q) { return fract(sin(q * 91.7) * 4375.5); }
      float line(float d, float w) { float f = fwidth(d) * .8 + .015; return smoothstep(w + f, w - f * .4, abs(d)); }
      float seg(vec2 q, vec2 a, vec2 b) { vec2 e = q - a, d = b - a; return length(e - d * clamp(dot(e, d) / dot(d, d), 0., 1.)); }
      ${head}`)
      .replace('#include <color_fragment>', `vec2 p = vWp.xz; float show = smoothstep(.4, .08, max(fwidth(p.x), fwidth(p.y))); vec3 col = vec3(.5); rough = .8; gH = 0.; glow = vec3(0.); ${code} diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <normal_fragment_maps>', BUMP).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + SMOOTH('rough', 'vWn.y', clear)); // a smooth level top mirrors what stands on it (mirror.js)
  };
  m.customProgramCacheKey = () => code + head + at + clear; return m;
}

// Little pieces laid end to end along the road. Each is LEN long in x, with the road on its -z side.
//   { straight: [shapes, ...], bend: shapes, air: shapes }
// skip(sample, side) leaves some out.
const turn = (T, i) => { if (i >= T.n) return T.k[i]; let s = 0; for (let k = -16; k <= 16; k += 4) s += T.k[T.next(i, k)]; return s / 9; }; // how much the road bends round here, so that a wiggle does not make a stripe
export function wallsOf(make, LEN = 7.1, skip = null) {
  return (T, kit, group) => {
    const kinds = make(LEN), lists = {}; let count = 0;
    for (const [bit, s] of [[1, -1], [2, 1]]) for (const [a, len] of runs(T, (i) => !T.gap[i] && !T.wild[i] && !(T.cut[i] & bit) && !(T.drop[i] & bit) && !skip?.(T, i, s) && !(T.path[i] >= 0 && T.map.routes[T.path[i]].look === 'none'), true)) {
      const o = (a < T.n ? 11.45 : 6.45) * s; let from = null, last = null, gone = 0;
      for (let k = 0; k < len; k++) {
        const i = a < T.n ? (a + k) % T.n : a + k, e = o + T.wide[i] * s, p = [T.x[i] + T.nx[i] * e, T.high(i, e), T.z[i] + T.nz[i] * e, i]; if (last) gone += Math.hypot(p[0] - last[0], p[2] - last[2]); last = p; if (!from) { from = p; continue; } if (gone < LEN) continue;
        const dx = p[0] - from[0], dy = p[1] - from[1], dz = p[2] - from[2], l = Math.hypot(dx, dz), back = s < 0, kind = kinds.air && p[1] < -1.5 ? 'air' : kinds.bend && Math.abs(turn(T, from[3])) > 0.0105 ? 'bend' : (count++, 0); // one plain piece all along the straights, stripes only where the road bends
        (lists[kind] ||= []).push({ x: (p[0] + from[0]) / 2, y: (p[1] + from[1]) / 2, z: (p[2] + from[2]) / 2, r: -Math.atan2(dz, dx) + (back ? Math.PI : 0), rz: Math.atan2(dy, l) * (back ? -1 : 1), s: 1, sx: (l - 0.08) / LEN }); from = p; gone = 0;
      }
    }
    for (const k in lists) scatter(group, join(kinds[k] || kinds.straight[k]), kit, lists[k], { cell: 90, cast: true });
  };
}

// A tunnel along the road. w, h: room inside, t: how thick, sq: 1 round to 0.5 square, ribs: hoops round it, ends: a rim at each mouth
// A tunnel round the road. In a map file, open: true leaves only the sides, so you never lose sight of your car, and hoops: n adds thin ones over the top.
export function tunnel(T, C, { w = 13.2, h = 11.6, t = 2, base = -0.5, sq = 0.8, look, lining = null, ribs = null, ends = null, seg = 31, step = 1.6 }) {
  if (C.open) {
    const up = C.open === true ? 6 : C.open, pos = (s, lat, y) => along(T, s, lat, y), out = [], rim = (ends || ribs)?.look || look, cut = (a, b, side) => { const V = vault(181, a, b, base, sq), k = V.findIndex((q) => q[1] >= up); return range(9, (j) => { const q = V[Math.round((j / 8) * k)]; return [q[0] * side, q[1]]; }); };
    for (const side of [1, -1]) {
      const g = arch(pos, C.from, C.to, step, cut(w, h, side), cut(w + t, h + t, side), null, look, 5, lining), i = Math.floor(g.attributes.position.count / 2), P = g.attributes.position, N = g.attributes.normal, m = Math.round((C.from + C.to) / 2) % T.n;
      if ((P.getX(i) - T.x[m]) * N.getX(i) + (P.getZ(i) - T.z[m]) * N.getZ(i) < 0) { const I = g.index.array; for (let q = 0; q < I.length; q += 3) [I[q], I[q + 1]] = [I[q + 1], I[q]]; g.computeVertexNormals(); }
      const e = cut(w + t / 2, h + t / 2, side)[8], n = Math.max(6, Math.round((C.to - C.from) / 3)); out.push(g, S(tube(range(n + 1, (k) => pos(C.from + ((C.to - C.from) * k) / n, e[0], up)), Math.max(0.42, t * 0.56), n * 3, 9), rim));
    }
    for (let k = 1; k <= (C.hoops || 0); k++) out.push(S(tube(vault(25, w + t, h + t, base, sq).map(([a, b]) => pos(C.from + ((C.to - C.from) * (k - 0.5)) / C.hoops, a, b)), 0.4, 60, 7), rim));
    return out;
  }
  const pos = (s, lat, y) => along(T, s, lat, y), out = [arch(pos, C.from, C.to, step, vault(seg, w, h, base, sq), vault(seg, w + t, h + t, base, sq), null, look, 5, lining)], hoop = (s, o, q) => out.push(S(tube(vault(25, w + t + (o.up ?? 0.2), h + t + (o.up ?? 0.2), base, sq).map(([a, b]) => pos(s, a, b)), q ?? o.t, 60, 9), o.look));
  const L = C.to - C.from; if (ribs) for (let k = 1; k <= ribs.n; k++) hoop(C.from + (L * k) / (ribs.n + 1), ribs); if (ends) for (const s of [C.from, C.to]) hoop(s, ends); return out;
}
// Flat picture stuck on something
export const poster = (tex, w, h, x, y, z, rx = 0, ry = 0, rz = 0, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...o })); m.rotation.set(rx, ry, rz, 'YXZ'); m.position.set(x, y, z); m.receiveShadow = true; return m; };
// A label wrapped round a bottle or tin standing up: arc is how much of the way round
export const wrap = (tex, r, h, arc = TAU, r2 = r) => new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 48, 1, true, -arc / 2, arc), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, envMapIntensity: 0.4 }));

// Small people with waving arms. Lists of [geometry, x, y, z, arm]
export const people = (parts) => { const out = {}; for (const k in parts) out[k] = join(parts[k].map(([g, x = 0, y = 0, z = 0, arm = 0]) => { g.translate(x, y, z); g.deleteAttribute('uv'); g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(arm), 1)); return g; })); return out; };
export const face = (y, z, s = 1) => [...[-1, 1].map((k) => [ball(0.09 * s, 8, 6).scale(1, 1.5, 0.6), k * 0.18 * s, y, z]), [ring(0.17 * s, 0.035 * s, 10, 5, Math.PI).rotateZ(Math.PI), 0, y - 0.18 * s, z + 0.01]];
export const arms = (y, x = 0.62) => [-1, 1].flatMap((s) => [[rod(0.08, 0.6, 0.08, 7).rotateZ(-s * 0.7), s * x, y, 0, 1], [ball(0.17, 10, 7), s * (x + 0.22), y + 0.26, 0, 1]]);

/* ---------- Start and finish ---------- */
// spec: board (shapes behind the lamps, centred, facing +z), lamp: { r, gap, y }, legs(y) (shapes, one for each side), sign: { text, w, h, y, z, bg, ink, trim },
//       foot(n), popper(n), bottle(n), cup() (shapes standing on the ground), up: heights of [popper mouth, bottle neck, sparks]
//       at: { flags, poppers, bottles, cup } as [samples past the line, how far right]. tall: how high the lamps hang
export class StageParty extends TableParty {
  constructor(T, { kit, uniforms }, spec) {
    super(T, uniforms); const LINE = 3, spotOf = (k, lat) => { const q = (LINE + k + T.n) % T.n, x = T.x[q] + T.nx[q] * lat, z = T.z[q] + T.nz[q] * lat, y = Math.abs(lat) < 12.6 ? T.y[q] : T.lay(x, z); return [x, y > -1.5 ? y : T.y[q] - 1.2, z, q]; }, fixed = [], mine = [], mesh = (g) => { const q = new THREE.Mesh(g, kit || undefined); mine.push(q); q.castShadow = q.receiveShadow = true; this.root.add(q); return q; }; this.paintWith = (m) => { for (const q of mine) q.material = m; };
    const A = { lights: 12, flags: [[-15, 13.6], [18, 13.6], [-15, -13.6], [18, -13.6]], poppers: [[24, 13.8], [24, -13.8]], bottles: [[-24, 13.8], [-24, -13.8]], cup: [32, 13.9], ...spec.at }, tall = spec.tall ?? 14, up = spec.up || [6, 14, 12];
    this.look = V3(spec.look || [-2, 0, -4]); this.start = V3(spec.start || [0, 0, -20]); this.back = spec.back || 1.12; this.idle = spec.idle || [0.9, 0.42, 0.06]; this.dark = spec.dark || [0.12, 0.05, 0.02];
    // The lights hang over the road on two legs
    const [bx, by, bz] = spotOf(A.lights, spec.lat || 0), tilt = new THREE.Matrix4().compose(new THREE.Vector3(bx, by + tall, bz), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.62, 0, 0)), new THREE.Vector3(1, 1, 1)); this.board = tilt;
    fixed.push(...[spec.board()].flat(Infinity).map((g) => g.applyMatrix4(tilt))); for (const s of [-1, 1]) { const [x, y, z] = spotOf(A.lights, (spec.lat || 0) + s * (spec.legs2 || 13.4)); fixed.push(put(spec.legs(by + tall - y, s), x, y, z)); this.spots.push({ x, z, r: 3 }); }
    const L = spec.lamp; this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(L.r, 28, 18).scale(1, 1, L.flat ?? 0.7), new THREE.MeshBasicMaterial(), 3); const m4 = new THREE.Matrix4(); for (let k = 0; k < 3; k++) { this.lamps.setMatrixAt(k, m4.copy(tilt).multiply(new THREE.Matrix4().makeTranslation((k - 1) * L.gap, L.y, L.z ?? 1))); this.lamps.setColorAt(k, new THREE.Color(...this.idle)); } this.root.add(this.lamps);
    if (spec.sign) { const Q = spec.sign, tex = this.words = sign(1024, Math.round((1024 * Q.h) / Q.w), Q.text, (g, w, h, words) => { g.fillStyle = Q.bg; g.fillRect(0, 0, w, h); if (Q.trim) { g.strokeStyle = Q.trim; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); } Q.draw?.(g, w, h); g.fillStyle = Q.ink; text(g, h * (Q.size || 0.74)); g.fillText(words, w / 2, h / 2 + h * 0.05); }), plate = poster(tex, Q.w, Q.h, 0, 0, 0); plate.applyMatrix4(tilt.clone().multiply(new THREE.Matrix4().makeTranslation(0, Q.y, Q.z ?? 0.9))); this.root.add(plate); }
    // Chequered flags
    const check = picture(192, 128, (x) => { const [a0, b0] = spec.flag || ['#141416', '#f6f4ee']; for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? a0 : b0; x.fillRect(a * 32, b * 32, 32, 32); } }), cloth = new THREE.MeshStandardMaterial({ map: check, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.4 });
    cloth.onBeforeCompile = (s) => { s.uniforms.uTime = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = position.x * .13; transformed.z += sin(position.x * 1.5 - uTime * 9. + position.y * .5) * fl; transformed.y += sin(position.x - uTime * 7.) * fl * .35;'); }; cloth.customProgramCacheKey = () => 'tableflag';
    this.flags = A.flags.map(([k, lat], n) => { const [x, y, z] = spotOf(k, lat), g = new THREE.Group(); g.position.set(x, y, z); fixed.push(put(spec.foot(n), x, y, z, n)); const stick = mesh(S(rod(0.2, 9.4, 0.12, 8), spec.stick || { c: 0xe2bd84, r: 0.4 }, 0, 6, 0)), f = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.1, 12, 3).translate(2.3, 0, 0), cloth); f.castShadow = true; f.position.set(0.1, 8.9, 0); g.add(stick, f); this.root.add(g); this.spots.push({ x, z, r: 2.6 }); return { g, f, ph: n * 1.7 }; });
    this.poppers = A.poppers.map(([k, lat], n) => { const [x, y, z, i] = spotOf(k, lat); fixed.push(put(spec.popper(n), x, y, z)); this.spots.push({ x, z, r: 4 }); return { x, y: y + up[0], z, side: Math.sign(lat), n: [T.nx[i], T.nz[i]] }; });
    this.bottles = A.bottles.map(([k, lat], n) => { const [x, y, z] = spotOf(k, lat), g = mesh(join(spec.bottle(n))); g.position.set(x, y, z); this.spots.push({ x, z, r: 3.4 }); return { g, x, z, top: y + up[1], wait: 0, pour: 0, ph: n * 2 }; });
    const [cx, cy, cz] = spotOf(...A.cup); fixed.push(put(spec.cup(), cx, cy, cz)); this.spark = { x: cx, y: cy + up[2], z: cz }; this.spots.push({ x: cx, z: cz, r: 5 });
    mesh(join(fixed));
  }
}

/* ---------- Things that move ---------- */
const Q0 = new THREE.Quaternion(), AX = new THREE.Vector3();
// Views for hazards.js. make(H, stage) gives shapes, or an object to show
const holder = (stage, made) => { if (made.isObject3D) { stage.group.add(made); return made; } return stage.add(made); };
export const slides = (make, { up = 0, tilt = null } = {}) => (H, stage) => { const m = holder(stage, make(H, stage)); return () => { m.visible = H.on; if (!H.on) return; m.position.set(H.x, H.y + up, H.z); m.scale.setScalar(Math.max(0.01, H.size)); m.rotation.set(0, -H.h, 0, 'YXZ'); tilt?.(m, H); }; };
export const rolls = (make) => (H, stage) => { const m = holder(stage, make(H, stage)); return (dt) => { m.visible = H.on; if (!H.on) return; m.position.set(H.x, H.y + H.r * H.size, H.z); m.scale.setScalar(Math.max(0.01, H.size)); const v = Math.hypot(H.vx, H.vz); if (v > 0.1) m.quaternion.premultiply(Q0.setFromAxisAngle(AX.set(H.vz / v, 0, -H.vx / v), (v * dt) / H.r)); }; };

export class Stage {
  constructor(ctx, { seed = 5, env = 0.6, road = {}, walls, blocks = [], spill = true, roads = null }) { // roads: draws the whole road itself, instead of tableRoad
    Object.assign(this, ctx); const { T, map, noise, uniforms } = ctx; this.kit = kitMaterial(noise, { env, mirror: true }); this.group = new THREE.Group(); this.r = rng(seed); this.moves = []; this.focus = new THREE.Vector3();
    this.top = new TableTop(T, map, blocks); this.group.add((this.roads = roads ? roads() : tableRoad(T, noise, this.kit, { chalk: true, ...road }, walls))); if (spill && T.spills.length) this.group.add(spills(T, noise, uniforms));
  }
  add(shapes, { mat = this.kit, cast = true, parent = this.group } = {}) { const m = new THREE.Mesh(shapes.isBufferGeometry ? shapes : join(shapes), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
  show(...o) { this.group.add(...o); return o[0]; }
  // Puts one of each thing in place, from a list in the map file. kinds[kind](Q) gives its shapes
  place(list, kinds) { const out = list.filter((q) => kinds[q.kind]).map((q) => put(kinds[q.kind](q), q.x, q.y > -900 ? q.y ?? this.ground(q.x, q.z) : 0, q.z, q.turn || 0)); if (out.length) this.add(out); }
  ground(x, z) { return Math.max(-200, this.T.lay(x, z)); }
  // Turns (right, up, back, tilt, turn) at a sample of the road into a matrix, for shapes that belong to it
  frame(s) { const { T } = this, f = frameAt(T, ((Math.round(s) % T.n) + T.n) % T.n); f.updateMatrix(); return (x, y, z, rx = 0, ry = 0) => f.matrix.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))); }
  // A flat top with rounded edges: body is its look round the sides, code paints the surface
  sheet([x0, z0, x1, z1], y, code, { thick = 6, edge = 1.2, body = null, holes = null, ...o } = {}) {
    const w = x1 - x0, d = z1 - z0; if (body) this.add([S(rbox(w, thick, d, edge, 3), body, (x0 + x1) / 2, y - thick / 2 - 0.02, (z0 + z1) / 2)]); const e = body ? edge * 0.55 : 0;
    const geo = holes ? new THREE.ShapeGeometry(this.outline([x0 + e, z0 + e, x1 - e, z1 - e], holes), 24).rotateX(-HALF) : new THREE.PlaneGeometry(w - e * 2, d - e * 2, o.cols || 1, o.rows || 1).rotateX(-HALF).translate((x0 + x1) / 2, 0, (z0 + z1) / 2); geo.translate(0, y + 0.01, 0);
    const m = new THREE.Mesh(geo, surface(this.noise, this.uniforms, code, o)); m.receiveShadow = true; this.group.add(m); return m;
  }
  // A flat top of any shape: corners are [x, z] in order, holes are [x, z, r]. body: its look round the sides
  plate(corners, y, code, { thick = 6, holes = [], body = null, ...o } = {}) {
    const s = new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, -z))); for (const [x, z, r] of holes) { const h = new THREE.Path(); h.absarc(x, -z, r, 0, TAU, true); s.holes.push(h); }
    if (body) this.add([S(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 28 }).rotateX(-HALF), body, 0, y - thick - 0.02, 0)]); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 28).rotateX(-HALF).translate(0, y + 0.01, 0), surface(this.noise, this.uniforms, code, o)); m.receiveShadow = true; this.group.add(m); return m;
  }
  outline([x0, z0, x1, z1], holes) { const s = new THREE.Shape([[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]].map(([x, y]) => new THREE.Vector2(x, y))); for (const [x, z, r] of holes) { const h = new THREE.Path(); h.absarc(x, -z, r, 0, TAU, true); s.holes.push(h); } return s; }
  // Far below, out of focus and not lit. code sets c from vP
  floor(code, { x = 0, y = -118, z = 0, w = 1500, d = 1600, head = '', extra = {} } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-HALF), new THREE.ShaderMaterial({ uniforms: { uNoise: { value: this.noise }, uTime: this.uniforms.uTime, ...extra }, vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime; varying vec2 vP; float h(vec2 q) { return fract(sin(dot(q, vec2(91.7, 37.3))) * 4375.5); } float h(float q) { return fract(sin(q * 91.7) * 4375.5); } vec4 n(vec2 q) { return texture2D(uNoise, q); } ${head} void main(){ vec3 c = vec3(.1); ${code} gl_FragColor = vec4(c, 1.); }` })); m.position.set(x, y, z); this.group.add(m); return m;
  }
  covers(kinds) { const out = this.T.covers.filter((C) => kinds[C.kind]).map((C) => kinds[C.kind](C)); if (out.length) this.add(out); }
  // Small bits lying about wherever there is room: colours, how many, how big. Only for what the ground is made of, such as grass: loose bits beside the road just look busy
  litter(colors, count, [lo, hi], { box = this.top.box, y = null, geo = new THREE.IcosahedronGeometry(1, 0), lift = 0.35, mat, on = null, cast = false } = {}) {
    const { r, T } = this, out = [], [x0, z0, x1, z1] = box, K = new THREE.Color(); for (let i = 0; i < count * (this.touch ? 0.5 : 1); i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = lo + r() ** 3 * (hi - lo), g = y ?? T.lay(x, z); if (g < -900 || this.top.road(x, z) < 0.6 || this.top.blocked(x, z, 0.5) || (on && !on(x, z)) || T.solids.some((q) => (q.r ? Math.hypot(x - q.x, z - q.z) < q.r + s : Math.abs(x - q.x) < q.w / 2 + s && Math.abs(z - q.z) < q.d / 2 + s))) continue; out.push({ x, y: g + s * lift, z, r: r() * 6, rx: geo.userData.flat ? 0 : r() * 3, s, c: K.clone().set(colors[(r() * colors.length) | 0]) }); }
    scatter(this.group, geo, mat || new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.2 }), out, { cell: 120, cast });
  }
  motes(count = 120) { if (!this.touch) this.group.add(dustMotes(this.uniforms, this.focus, count)); }
  // Machines you can hear before you reach them
  hear({ sound, focus }) {
    if (!sound?.around || !this.hazards) return; const { T } = this, v = {}; this.heard ??= this.hazards.list.filter((H) => HUMS[H.look]).map((H) => { const at = H.at instanceof Map ? [...H.at.keys()] : null; return { H, name: HUMS[H.look][0], far: HUMS[H.look][1], spots: at && range(7, (k) => at[Math.round((k / 6) * (at.length - 1))]) }; });
    for (const { H, name, far, spots } of this.heard) { const d = spots ? Math.min(...spots.map((i) => Math.hypot(T.x[i] - focus.x, T.z[i] - focus.z))) : Math.hypot(H.x - focus.x, H.z - focus.z); v[name] = Math.max(v[name] || 0, Math.max(0, 1 - d / far) ** 1.4 || 0); } for (const k in v) sound.around(k, v[k]);
  }
  // Puts everything together. machines[look](H, stage) returns a function called every frame
  scene({ party, models, machines = {}, stand, update, dress, happen, ...more }) {
    const { T, map, group, top, focus } = this; group.add(party.root); this.party = party;
    return {
      parts: [group], finish: party, height: (x, z) => top.height(x, z), models: { mat: this.kit, ownRoads: true, ...models },
      stand: stand || ((x, z) => T.lay(x, z) > -900 && !top.blocked(x, z, 1.2) && top.road(x, z) > 0.2 && !T.solids.some((q) => (q.r ? Math.hypot(x - q.x, z - q.z) < q.r + 1 : Math.hypot(x - q.x, z - q.z) < Math.hypot(q.w, q.d) / 2))),
      dress: (play) => { const H = play.things.hazards; this.hazards = H; if (H) for (const q of H.list) if (machines[q.look || q.kind]) this.moves.push([q, machines[q.look || q.kind](q, this)]); return [new THREE.Group(), ...(dress?.(play) || [])]; },
      update: (dt, at) => { focus.copy(at.focus); party.update(dt, at); for (const [H, f] of this.moves) f?.(dt, H, at); for (const f of this.ticks || []) f(dt, at); this.hear(at); update?.(dt, at); }, ...more,
      happen: (e, o) => happen?.(e, o),
    };
  }
}
export { S, join, put, picture, range, along, vault, arch };

// A side road made of something other than road: its outline, as [lat, height] pairs, swept along it. It tucks in
// under the main road at each end. c can be a function of (samples along, which strip, lat)
export function plank(T, B, outline, { c = 0xffffff, r = 0.6, m = 0, g = 'none', e = 0 }, { from = 0, to = B.len - 1 } = {}) {
  const parts = [], sink = range(B.len, (k) => { const i = B.start + k; let d = 1e9; for (let q = -6; q < 80; q++) for (const j0 of [B.from + q, B.to - q]) { const j = (j0 + T.n) % T.n; d = Math.min(d, Math.hypot(T.x[j] - T.x[i], T.z[j] - T.z[i])); } const f = Math.max(0, Math.min(1, (d - 10) / 7.5)); return 0.5 * (1 - f * f * (3 - 2 * f)); });
  let k = from; while (k <= to) {
    while (k <= to && T.gap[B.start + k]) k++; let q = k; while (q + 1 <= to && !T.gap[B.start + q + 1]) q++; if (q <= k) { k++; continue; } const rows = q - k + 1, a = k;
    for (let s = 0; s < outline.length - 1; s++) {
      const at = (row, col) => { const [o, h] = outline[s + col], i = B.start + a + row, x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o, m = mainAt(T, B, x, z), y = T.y[i] + h - (m === null ? 0 : sink[a + row]); return [x, m === null ? y : Math.min(y, m + Math.min(0, h) - 0.24), z]; }, geo = new THREE.BufferGeometry(), p = [], n = [], col = [], sf = [], idx = [], K = new THREE.Color(), [A, D] = [outline[s], outline[s + 1]];
      for (let row = 0; row < rows; row++) { const i = B.start + a + row, ux = (D[0] - A[0]) * T.nx[i], uy = D[1] - A[1], uz = (D[0] - A[0]) * T.nz[i], tx = T.tx[i], ty = T.slope[i], tz = T.tz[i]; let nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx; const l = Math.hypot(nx, ny, nz) || 1; for (const w of [0, 1]) { p.push(...at(row, w)); n.push(nx / l, ny / l, nz / l); K.set(typeof c === 'function' ? c(a + row, s, outline[s + w][0]) : c); K.toArray(col, col.length); sf.push(e, m, { none: 0, wood: 1, steel: 7, polish: 10, glaze: 3, paper: 6, sugar: 9 }[g] || 0, r); } if (row < rows - 1) { const b = row * 2; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('aSurf', new THREE.Float32BufferAttribute(sf, 4)); geo.setIndex(idx); parts.push(geo);
    }
    k = q + 1;
  }
  return parts;
}
// Where legs or props can stand under a side road: [x, height to reach, z, turn] every so many samples
export const under = (T, B, every, first = every) => range(Math.max(0, Math.floor((B.len - first) / every)), (k) => B.start + first + k * every).filter((i) => !T.gap[i]).map((i) => ({ i, x: T.x[i], y: T.y[i], z: T.z[i], turn: -Math.atan2(T.tz[i], T.tx[i]), nx: T.nx[i], nz: T.nz[i] }));
// Loops of rounded rectangles at different sizes and heights, joined into one skin: [[x0, z0, x1, z1], corner, y]
export function basin(rows, look, { per = 14 } = {}) {
  const ringOf = ([x0, z0, x1, z1], r) => { const q = []; for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]]) for (let k = 0; k <= per; k++) { const a = (a0 + k / per) * HALF; q.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return q; }, L = rows.map(([b, r]) => ringOf(b, r)), N = L[0].length, SPLIT = 10, pts = L.map((ringPts) => ringPts.flatMap((p, k) => { const q = ringPts[(k + 1) % N]; return (k + 1) % (per + 1) ? [p] : range(SPLIT, (s) => [p[0] + ((q[0] - p[0]) * s) / SPLIT, p[1] + ((q[1] - p[1]) * s) / SPLIT]); }));
  const M = pts[0].length, pos = [], idx = []; rows.forEach(([, , y], a) => pts[a].forEach(([x, z]) => pos.push(x, y, z))); for (let a = 0; a < rows.length - 1; a++) for (let k = 0; k < M; k++) { const b = (k + 1) % M, i = a * M; idx.push(i + k, i + M + k, i + b, i + b, i + M + k, i + M + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return S(g, look);
}

// A printed label following the outline of a tunnel, so it can be read from above. V: the outline, over: which part of it
// (0 to 1 from left to right), turn: quarter turns of the picture
export function skin(T, from, to, V, over, tex, turn = 0, lift = 0.12, o = {}) {
  const rows = 24, cols = 24, uv = [], g = new THREE.BufferGeometry(), p = [], idx = []; for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const f = (over[0] + ((over[1] - over[0]) * c) / cols) * (V.length - 1), a = Math.floor(Math.min(f, V.length - 1.001)), q = f - a, lat = V[a][0] + (V[a + 1][0] - V[a][0]) * q, y = V[a][1] + (V[a + 1][1] - V[a][1]) * q, l = Math.hypot(lat, y) || 1; p.push(...along(T, from + ((to - from) * r) / rows, lat + (lat / l) * lift, y + (y / l) * lift)); const u = c / cols, v = r / rows; uv.push(...[[u, v], [v, 1 - u], [1 - u, 1 - v], [1 - v, u]][turn]); if (r < rows && c < cols) { const b = r * (cols + 1) + c; idx.push(b, b + 1, b + cols + 1, b + 1, b + cols + 2, b + cols + 1); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, envMapIntensity: 0.4, side: THREE.DoubleSide, ...o })); m.receiveShadow = true; return m;
}

/* ---------- Machines ---------- */
const HUMS = { mower: ['mower', 70], sails: ['sails', 62], belt: ['rollers', 42], platter: ['crackle', 46] }; // what you hear as you get near one, and from how far
// A frame standing at a sample of the road: +x points right across the road, +z back the way you came
export const frameAt = (T, i, lat = 0, y = 0) => { const g = new THREE.Group(); g.position.set(T.x[i] + T.nx[i] * lat, T.high(i, Math.abs(lat) < 12.6 ? lat : 0) + y, T.z[i] + T.nz[i] * lat); g.rotation.y = -Math.atan2(T.nz[i], T.nx[i]); return g; };
// A red and green lamp on a short post, and a patch on the road that glows red just before a machine comes down
export function signal(stage, H, lat, { zone = true, h = 5.4, w = H.D.w, l = H.D.l, at = H.lat } = {}) {
  const { T } = stage, f = frameAt(T, H.i, lat), green = new THREE.MeshBasicMaterial(), red = new THREE.MeshBasicMaterial(), bulb = new THREE.SphereGeometry(0.62, 16, 12), a = new THREE.Mesh(bulb, red), b = new THREE.Mesh(bulb, green); a.position.set(0, h, 0.7); b.position.set(0, h - 1.5, 0.7);
  stage.add([S(rod(0.3, h - 1.6, 0.3, 10), { c: 0x3a3f46, r: 0.5, m: 0.6 }, 0, (h - 1.6) / 2, 0), S(rbox(2, 3.6, 1.3, 0.5, 3), { c: 0x22262b, r: 0.5 }, 0, h - 0.75, 0)], { parent: f }); f.add(a, b); stage.group.add(f);
  const patch = zone ? new THREE.Mesh(new THREE.PlaneGeometry(w * 2, l * 2).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: 0xff2a14, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })) : null; if (patch) { const g = frameAt(T, H.i, at, 0.12); g.rotation.order = 'YXZ'; g.rotation.x = Math.atan(T.slope[H.i]); g.add(patch); patch.renderOrder = 2; stage.group.add(g); }
  return (t) => { const bad = H.warn || H.k > 0.15; red.color.setRGB(...(bad ? [GLOW.flame, 0.18, 0.1] : [0.16, 0.02, 0.02])); green.color.setRGB(...(bad ? [0.02, 0.14, 0.05] : [0.12, GLOW.lamp, 0.32])); if (patch) patch.material.opacity = H.warn ? 0.22 + 0.2 * Math.sin(t * 22) : H.k > 0.15 ? 0.12 : 0; };
}
// The ground of a field (see wild.js) as a surface of its own, wherever it stands above the table
export function land(stage, [x0, z0, x1, z1], step, code, o = {}, floor = -0.38) {
  // tuck: beside a road the ground stays under the tar. The open ground is known to run on a little past its end, and drawn there it would lie on top of the road
  const { T } = stage, tuck = (x, z) => { let d = 1e9, q = 0; for (let i = 0; i < T.total; i++) { const e = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (e < d) { d = e; q = i; } } return T.wild[q] || T.gap[q] || d > ((q < T.n ? 12.6 + T.wide[q] : 7.6) + step) ** 2 ? Infinity : T.y[q] - 0.35; };
  const C = Math.round((x1 - x0) / step), R = Math.round((z1 - z0) / step), p = new Float32Array((C + 1) * (R + 1) * 3), up = [], idx = []; for (let r = 0, k = 0; r <= R; r++) for (let c = 0; c <= C; c++, k++) { const x = x0 + ((x1 - x0) * c) / C, z = z0 + ((z1 - z0) * r) / R, m = T.moundAt(x, z), y = Math.min(T.lay(x, z) - (m > 0 ? m + 0.25 : 0), tuck(x, z)); /* flat under a BMX jump, which draws its own surface */ up.push(y > floor); p.set([x, y > -900 ? y + 0.03 : floor, z], k * 3); }
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = r * (C + 1) + c, b = a + 1, d = a + C + 1, e = d + 1; if (up[a] || up[b] || up[d] || up[e]) idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, surface(stage.noise, stage.uniforms, code, o)); m.receiveShadow = true; stage.group.add(m); return m;
}
// Half a road that falls away (see Lost in hazards.js). Hides that half of the drawn road and returns the piece that drops.
export function falling(stage, H, half, look, extra = () => []) {
  const { T } = stage, I = H.at.map(([i]) => i), a = I[0], b = I.at(-1), on = { value: 0 }, cut = { value: new THREE.Vector4(T.x[a], T.z[a], T.x[b], T.z[b]) }, low = { value: Math.min(...I.map((i) => T.y[i])) - 9 };
  // which side falls, as seen going from a to b
  const side = { value: H.side * Math.sign((T.x[b] - T.x[a]) * T.nz[a] - (T.z[b] - T.z[a]) * T.nx[a]) };
  stage.roads.traverse((m) => { const q = m.material; if (!m.isMesh || q === stage.kit || q.userData.cut) return; q.userData.cut = true; const was = q.onBeforeCompile, key = `${q.customProgramCacheKey()}cut`; q.onBeforeCompile = (s, r) => { was?.call(q, s, r); Object.assign(s.uniforms, { uCut: cut, uCutOn: on, uCutSide: side, uCutLow: low, uCutAt: { value: H.keep - 0.6 } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCut; uniform vec4 uCut; uniform float uCutOn, uCutSide, uCutLow, uCutAt;').replace('void main() {', 'void main() { if (uCutOn > .5 && vCut.y > uCutLow) { vec2 d = uCut.zw - uCut.xy, q = vCut.xz - uCut.xy; float t = dot(q, d) / dot(d, d), k = (d.x * q.y - d.y * q.x) * uCutSide; if (t > 0. && t < 1. && k > length(d) * (uCutAt + .3 + .25 * sin(vCut.x * 3.1) * sin(vCut.z * 2.3))) discard; }'); }; q.customProgramCacheKey = () => key; q.needsUpdate = true; });
  const mid = I[I.length >> 1], root = new THREE.Group(), geo = new THREE.BufferGeometry(), p = [], idx = []; root.position.set(T.x[mid], T.y[mid], T.z[mid]); I.forEach((i, k) => { for (const [lat, y] of [[H.keep, 0], [half, 0], [half, -2.4], [H.keep, -2.4], [H.keep, 0]]) p.push(T.x[i] + T.nx[i] * lat * H.side - T.x[mid], T.y[i] + y - T.y[mid], T.z[i] + T.nz[i] * lat * H.side - T.z[mid]); if (k) for (let q = 0; q < 4; q++) { const n = k * 5 + q, m = n - 5; idx.push(m, n, m + 1, n, n + 1, m + 1); } }); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const board = stage.add([S(geo, look), ...extra(I, mid)], { parent: root }); board.material = stage.kit.clone(); board.material.side = THREE.DoubleSide; stage.group.add(root); const over = new THREE.Vector3(T.tx[mid], 0, T.tz[mid]);
  return () => { on.value = H.state === 'up' ? 0 : 1; const f = H.f; root.visible = H.state === 'going' ; root.position.set(T.x[mid] + T.nx[mid] * H.side * f * 5, T.y[mid] - f * f * 42, T.z[mid] + T.nz[mid] * H.side * f * 5); root.quaternion.setFromAxisAngle(over, f * f * 1.5 * H.side); };
}

// Any solid shape swept along the main road: outline as [lat, height] pairs going anticlockwise, with flat ends
export function sweep(T, [s0, s1], outline, look, step = 2) {
  const rows = Math.max(2, Math.round((s1 - s0) / step) + 1), at = (r, [a, b]) => along(T, s0 + ((s1 - s0) * r) / (rows - 1), a, b), out = []; const n = outline.length;
  for (let k = 0; k < n; k++) { const p = [], idx = [], a = outline[k], b = outline[(k + 1) % n]; for (let r = 0; r < rows; r++) { p.push(...at(r, a), ...at(r, b)); if (r) { const i = r * 2; idx.push(i - 2, i, i - 1, i - 1, i, i + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push(S(g, look)); }
  for (const [r, flip] of [[0, 0], [rows - 1, 1]]) { const p = outline.flatMap((q) => at(r, q)), idx = []; for (let k = 1; k < n - 1; k++) idx.push(...(flip ? [0, k, k + 1] : [0, k + 1, k])); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push(S(g, look)); }
  return out;
}
// Cuts a shape along flat planes [x, z, distance]: what is on the inner side of all of them, and the rest
export function carve(geo, planes) {
  const names = Object.keys(geo.attributes), A = names.map((k) => geo.attributes[k]), idx = geo.index, n = idx ? idx.count : A[0].count, inn = names.map(() => []), out = names.map(() => []), P = names.indexOf('position');
  const vert = (i) => A.map((a) => { const o = []; for (let k = 0; k < a.itemSize; k++) o.push(a.array[i * a.itemSize + k]); return o; }), mix = (a, b, f) => a.map((v, k) => v.map((q, j) => q + (b[k][j] - q) * f)), side = (v, [x, z, d]) => v[P][0] * x + v[P][2] * z - d, push = (list, poly) => { for (let k = 1; k < poly.length - 1; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) v.forEach((q, j) => list[j].push(...q)); };
  for (let t = 0; t < n; t += 3) {
    let poly = [0, 1, 2].map((k) => vert(idx ? idx.getX(t + k) : t + k));
    if (planes.some((p) => poly.every((v) => side(v, p) <= 1e-4))) { push(out, poly); continue; }
    for (const p of planes) { const a = [], b = []; poly.forEach((v, k) => { const w = poly[(k + 1) % poly.length], s = side(v, p), q = side(w, p); (s >= 0 ? a : b).push(v); if ((s >= 0) !== (q >= 0)) { const m = mix(v, w, s / (s - q)); a.push(m); b.push(m); } }); if (b.length > 2) push(out, b); poly = a; if (poly.length < 3) break; }
    if (poly.length > 2) push(inn, poly);
  }
  return [inn, out].map((l) => { const g = new THREE.BufferGeometry(); names.forEach((k, j) => g.setAttribute(k, new THREE.Float32BufferAttribute(l[j], A[j].itemSize))); return g; });
}

export const boxAt = (T, span, x0, x1, y0, y1, look, step) => sweep(T, span, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], look, step);

// A moving belt laid along the road (see Belt in hazards.js): overlapping plates, with big arrows that glow the way it runs.
// code: GLSL for another look, given x (0 in the middle to 1 at the sides), s (along it, moving) and ends (how far from either end)
export function belt(stage, H, { body = [0.13, 0.13, 0.15], go = [0.25, 1.5, 0.4], back = [1.7, 0.12, 0.1], lift = 0.08, code = null } = {}) {
  const { T } = stage, I = [...H.at], [a, b] = H.D.lat, dir = Math.sign(H.D.v), p = [], at = [], idx = [], run = { value: 0 }, v3 = (q) => 'vec3(' + q.map((n) => n.toFixed(3)).join(',') + ')';
  I.forEach(([i, way], k) => { for (const [lat, x] of [[a * way, 0], [b * way, 1]]) { p.push(T.x[i] + T.nx[i] * lat, T.high(i, lat) + lift, T.z[i] + T.nz[i] * lat); at.push(x, k * T.step); } if (k) { const q = k * 2; way > 0 ? idx.push(q - 2, q - 1, q, q - 1, q + 1, q) : idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } });
  const g = new THREE.BufferGeometry(), len = (I.length - 1) * T.step; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]]; g.setIndex(idx); g.computeVertexNormals(); }
  const m = new THREE.Mesh(g, surface(stage.noise, stage.uniforms, code ? `float x = abs(vAt.x * 2. - 1.), s = vAt.y - uRun, ends = min(vAt.y, ${len.toFixed(1)} - vAt.y); ${code}` : `float x = abs(vAt.x * 2. - 1.), s = vAt.y - uRun, c = s / 3. + x * x * .42 * ${dir.toFixed(1)}, f = fract(c); vec4 a = n(vec2(vAt.x * .4, s * .05)); col = ${v3(body)} * (.7 + .5 * f + a.r * .2); rough = .32 + a.g * .2; gH = smoothstep(0., .14, f) * .5; col *= smoothstep(0., .1, f) * .6 + .4;
    float ends = min(vAt.y, ${len.toFixed(1)} - vAt.y), q = mod(s, 21.) - 10.5, d = abs(q * ${dir.toFixed(1)} + x * 4.4 - 2.); float ar = smoothstep(1.7, 1.35, d) * step(x, .78); col = mix(col, ${v3(dir > 0 ? go : back)} * .5, ar); glow = ${v3(dir > 0 ? go : back)} * ar * .55; float rail = smoothstep(.93, .955, x); col = mix(col, vec3(.6,.62,.66), rail); rough = mix(rough, .22, rail); gH = mix(gH, 0., rail); col *= smoothstep(0., 1.6, ends) * .8 + .2;`, { at: true, extra: { uRun: run }, head: 'uniform float uRun;', env: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.receiveShadow = true; stage.group.add(m); return () => { run.value = H.run; };
}
