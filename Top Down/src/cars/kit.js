import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { smooth, lerp } from '../noise.js';

// Building blocks for the cars. Local +X is forward, +Y up, +Z the right-hand side.
export const TAU = Math.PI * 2;
// Phones and tablets get the same cars made of fewer triangles: round things have fewer sides, small blocks have
// square corners and thin plates lose their bevel. At the size a car is on those screens none of it shows, and it
// more than halves what the graphics chip has to draw. ?cars=lite or ?cars=full in the address chooses by hand.
const asked = typeof location === 'object' && location ? new URLSearchParams(location.search).get('cars') : null;
export const LITE = asked ? asked === 'lite' : typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
export const fewer = (n, least = 5) => (LITE ? Math.min(n, Math.max(least, Math.round(n * 0.6))) : n);
const V = (a) => new THREE.Vector3(...a);
export const both = (fn) => [1, -1].flatMap(fn);
export const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const box = (w, h, d, r, x, y, z, rz = 0, ry = 0, rx = 0) => (LITE && r < 0.05 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01))).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
export const cone = (r0, r1, l, x, y, z, axis = 'x', n = 14, open = false) => { const g = new THREE.CylinderGeometry(r1, r0, l, fewer(n, 6), 1, open); if (axis === 'x') g.rotateZ(-Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
export const cyl = (r, l, x, y, z, axis = 'x', n = 14, open = false) => cone(r, r, l, x, y, z, axis, n, open);
export const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 14) => new THREE.SphereGeometry(r, fewer(n, 7), Math.ceil(fewer(n, 7) * 0.7)).scale(sx, sy, sz).translate(x, y, z);
export const ring = (r, t, x, y, z, axis = 'x', n = 18, m = 6) => { const g = new THREE.TorusGeometry(r, t, fewer(m, 4), fewer(n, 10)); if (axis === 'x') g.rotateY(Math.PI / 2); if (axis === 'y') g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
export const tube = (a, b, r, r1 = r, n = 7) => {
  const A = V(a), B = V(b), d = B.clone().sub(A), l = d.length();
  return new THREE.CylinderGeometry(r1, r, l, fewer(n, 5)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
};
// A spike from `a` to its point at `b`.
export const spike = (a, b, r, n = 6) => tube(a, b, r, 0.004, n);
// Turned on a lathe along X. pts: [x, radius]
export const lathe = (pts, x, y, z, n = 20) => new THREE.LatheGeometry(pts.map(([a, r]) => new THREE.Vector2(Math.max(r, 0.001), a)), fewer(n, 10)).rotateZ(-Math.PI / 2).translate(x, y, z);
const shape = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const slab = (s, t, b) => { if (LITE) b = 0; return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, t - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -(t - 2 * b) / 2); };
// Upright blade drawn from the side: [x, y] points.
export const fin = (pts, t, z = 0, b = 0.01) => slab(shape(pts), t, b).translate(0, 0, z);
// Flat blade drawn from above: [x, z] points.
export const plate = (pts, t, y = 0, b = 0.008) => slab(shape(pts), t, b).rotateX(Math.PI / 2).translate(0, y, 0);
// Rounds off an outline drawn as a few points.
export const soften = (pts, n = 30) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5).getPoints(n).slice(0, -1).map((p) => [p.x, p.y]);
// Turns a surface to face the other way.
export const flipped = (g) => { const q = g.index ? g : g.toNonIndexed(), i = q.index ? q.index.array : null; if (i) for (let k = 0; k < i.length; k += 3) { const a = i[k]; i[k] = i[k + 1]; i[k + 1] = a; } else { const p = q.attributes.position.array; for (let k = 0; k < p.length; k += 9) for (let j = 0; j < 3; j++) { const a = p[k + j]; p[k + j] = p[k + 3 + j]; p[k + 3 + j] = a; } } return q; };
export const mirror = (pts, s) => pts.map(([x, z]) => [x, z * s]);
export const studs = (pts, r = 0.022) => pts.map((p) => new THREE.OctahedronGeometry(r).translate(...p));
// A coil spring wound round the line from a to b.
export const coil = (a, b, r, turns = 5, t = 0.02) => {
  const A = V(a), d = V(b).sub(A), u = new THREE.Vector3(0.3, 1, 0.2).cross(d).normalize(), v = d.clone().normalize().cross(u), n = turns * 8;
  return sweep(range(n + 1, (i) => { const k = i / n, w = k * turns * TAU, c = Math.cos(w) * r, s = Math.sin(w) * r; return [A.x + d.x * k + u.x * c + v.x * s, A.y + d.y * k + u.y * c + v.y * s, A.z + d.z * k + u.z * c + v.z * s]; }), t, n, 5);
};

// A pipe that follows a curve and can change thickness: r is a number or [start, end] or a function.
export function sweep(pts, r, n = 12, m = 7) {
  n = fewer(n, 4); m = fewer(m, 5);
  const c = new THREE.CatmullRomCurve3(pts.map(V)), F = c.computeFrenetFrames(n), R = typeof r === 'function' ? r : Array.isArray(r) ? (t) => lerp(r[0], r[1], t) : () => r;
  const rows = range(n + 1, (i) => { const t = i / n, o = c.getPointAt(t), q = R(t); return range(m, (j) => { const a = (j / m) * TAU, u = Math.cos(a) * q, v = Math.sin(a) * q; return [o.x + F.normals[i].x * u + F.binormals[i].x * v, o.y + F.normals[i].y * u + F.binormals[i].y * v, o.z + F.normals[i].z * u + F.binormals[i].z * v]; }); });
  const p = rows.flat(2), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c2 = a + m, d = b + m; idx.push(a, b, c2, b, d, c2); }
  for (const [row, flip] of [[0, true], [n, false]]) { const o = p.length / 3, q = c.getPointAt(row / n); p.push(q.x, q.y, q.z); for (let j = 0; j < m; j++) { const a = row * m + j, b = row * m + ((j + 1) % m); flip ? idx.push(o, b, a) : idx.push(o, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
}
// A solid skinned over a row of loops, each the same number of points, and closed at both ends.
export const loft = (loops) => {
  const m = loops[0].length, p = loops.flat(2), idx = [];
  for (let i = 0; i < loops.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
  for (const i of [0, loops.length - 1]) { const o = p.length / 3; p.push(...[0, 1, 2].map((k) => loops[i].reduce((t, q) => t + q[k], 0) / m)); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); i ? idx.push(o, a, b) : idx.push(o, b, a); } }
  let vol = 0; // whichever way round the loops were given, the faces must look outwards
  for (let k = 0; k < idx.length; k += 3) { const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3; vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  if (vol < 0) for (let k = 0; k < idx.length; k += 3) { const a = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = a; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
};

// How a part moves, worked out on the graphics card (see `material` in car.js).
// Each is [x, y, z, kind]; spins turn about the point given.
export const MOVE = {
  spinX: (x, y, z) => [x, y, z, 1], spinY: (x, y, z) => [x, y, z, 2], spinZ: (x, y, z) => [x, y, z, 3],
  // Leans and whips with the car. w(v) is how loose each point is.
  sway: (w, phase = 0) => (v) => [w(v), phase, 0, 4],
  // Swings about an upright hinge while the turbo burns. The angle (2 at most) travels in the fraction.
  hinge: (px, pz, turn, lift = 0) => (v) => {
    const c = Math.cos(turn), s = Math.sin(turn), x = v.x - px, z = v.z - pz;
    return [x * c - z * s - x, lift * Math.hypot(x, z), x * s + z * c - z, 6.5 + turn / 4.2];
  },
  // On a motorbike, what goes up and down with a wheel and not with the rest of it (see `sus` in car.js). front: slides along the forks, which
  // point [ux, uy] from the axle. rear: swings about the pivot of the swinging arm. chain: swings with the arm and marches along `slope` by `step`.
  front: (ux, uy) => [ux, uy, 0, 7], rear: (px, py) => (v) => [v.y - py, px - v.x, 0, 8],
  chain: (px, py, step, slope) => (v) => [v.y - py, px - v.x, step, 9.5 + slope / 4],
  // A part held at both ends, such as a spring: all of `move` at a, none of it at b, and stretched in between
  stretch: (move, a, b) => (v) => { const d = [b[0] - a[0], b[1] - a[1]], k = 1 - Math.max(0, Math.min(1, ((v.x - a[0]) * d[0] + (v.y - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]))), m = typeof move === 'function' ? move({ x: a[0], y: a[1], z: 0 }) : move; return [m[0] * k, m[1] * k, m[2] * k, m[3]]; },
};

// Collects parts with their look. Everything ends up in one mesh:
// aFx   = paint (1 wears the artwork, 0.45 is woven carbon, 0.3 takes the wheel colour), light, roughness, metal
// aMove = how it moves
export class Kit {
  constructor() { this.list = []; }
  add(geo, { c = 0xffffff, paint = 0, light = 0, rough = 0.6, metal = 0, crease = 0.6, move = null } = {}) {
    const v = new THREE.Vector3(), C = new THREE.Color(typeof c === 'function' ? 0xffffff : c), cf = typeof c === 'function', lf = typeof light === 'function', mf = typeof move === 'function';
    for (let g of Array.isArray(geo) ? geo.flat(3) : [geo]) {
      g = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
      g = toCreasedNormals(g, crease);
      const n = g.attributes.position.count, col = new Float32Array(n * 3), fx = new Float32Array(n * 4), mv = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        if (cf || lf || mf) v.fromBufferAttribute(g.attributes.position, i);
        if (cf) C.set(c(v));
        col.set([C.r, C.g, C.b], i * 3); fx.set([paint, lf ? light(v) : light, rough, metal], i * 4);
        if (move) mv.set(mf ? move(v) : move, i * 4);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4)); g.setAttribute('aMove', new THREE.BufferAttribute(mv, 4));
      this.list.push(g);
    }
    return this;
  }
  paint(g, o) { return this.add(g, { paint: 1, ...o }); }
  tint(g, c, o) { return this.add(g, { c, rough: 0.4, ...o }); }
  dark(g, o) { return this.add(g, { c: 0x0c0c0e, rough: 0.7, ...o }); }
  carbon(g, o) { return this.add(g, { c: 0x1b1d22, paint: 0.45, rough: 0.3, metal: 0.3, ...o }); } // woven, under lacquer
  // Glass, for the kit that holds a car's windows: c is its tint, a how far it hides what is behind it.
  pane(g, c = 0x0a1016, a = 0.45) { return this.add(g, { c, rough: a, crease: 0.9 }); }
  iron(g, o) { return this.add(g, { c: 0x24252a, rough: 0.5, metal: 0.7, ...o }); }
  steel(g, o) { return this.add(g, { c: 0x6e6d6a, rough: 0.42, metal: 0.9, ...o }); }
  chrome(g, o) { return this.add(g, { c: 0xb4b8c0, rough: 0.2, metal: 0.95, ...o }); }
  brass(g, o) { return this.add(g, { c: 0xb07a2c, rough: 0.3, metal: 0.9, ...o }); }
  gold(g, o) { return this.add(g, { c: 0xd6a53c, rough: 0.22, metal: 0.95, ...o }); }
  bronze(g, o) { return this.add(g, { c: 0x9c6a30, rough: 0.3, metal: 0.92, ...o }); }
  blued(g, o) { return this.add(g, { c: 0x4a5fd0, rough: 0.24, metal: 0.95, ...o }); } // titanium, coloured by heat
  lamp(g, o) { return this.add(g, { c: 0xffdca2, light: 1, ...o }); }
  tail(g, o) { return this.add(g, { c: 0x9a0d08, light: 2, ...o }); }
  glow(g, c, o) { return this.add(g, { c, light: 3, ...o }); } // always lit
  heat(g, c = 0xff6a1a, o) { return this.add(g, { c, light: 4, ...o }); } // lights up with the turbo
  // Exhaust flame: folded into a point until the turbo or a backfire opens it.
  flame(p, dir, r, len, cool = false) {
    const d = V(dir).normalize(), stops = [[0, 0.75], [0.14, 1], [0.4, 0.78], [0.72, 0.36], [1, 0.02]], m = 9;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), g = new THREE.LatheGeometry(stops.map(([t, k]) => new THREE.Vector2(r * k, t * len)), m).applyQuaternion(q).toNonIndexed();
    g.deleteAttribute('uv'); const n = g.attributes.position.count, col = new Float32Array(n * 3), fx = new Float32Array(n * 4), mv = new Float32Array(n * 4), v = new THREE.Vector3(), phase = 5 + (this.list.length % 9) / 10;
    const ramp = (cool ? [0xbfe8ff, 0x3f9bff, 0x7a3cff] : [0xfff2b8, 0xffa01e, 0xff2a08]).map((c) => new THREE.Color(c)), C = new THREE.Color();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(g.attributes.position, i); const t = v.dot(d) / len; mv.set([v.x, v.y, v.z, phase], i * 4);
      t < 0.4 ? C.lerpColors(ramp[0], ramp[1], t / 0.4) : C.lerpColors(ramp[1], ramp[2], (t - 0.4) / 0.6);
      col.set([C.r, C.g, C.b], i * 3); fx.set([0, 5, 1, 0], i * 4); g.attributes.position.setXYZ(i, ...p);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4)); g.setAttribute('aMove', new THREE.BufferAttribute(mv, 4));
    this.list.push(g); return this;
  }
  done() {
    // Only a rider has poses (see ride in bikes.js). Everything else on the bike stays as it is in all of them
    const has = this.list.find((g) => g.attributes.aRide0); if (has) for (const g of this.list) for (const k of Object.keys(has.attributes)) if (!g.attributes[k]) { const a = has.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(g.attributes.position.count * a.itemSize), a.itemSize, a.normalized)); }
    const g = mergeGeometries(this.list); this.list = []; return g;
  }
}

// Soft shade wherever parts crowd each other: under a wing, inside the cabin, round the wheels, down by the road.
// Worked out once for each shape from a coarse model of it in blocks, and kept as one number for every corner
// (aDim: 0 is open to the sky, 1 fully shut in). From each corner a few feelers reach out; the sooner one meets
// something, the darker that corner. wheels: [x, y, z, radius, half width] of each, which stand in the way too.
const FEEL = new Float32Array([[0, 0, 1], ...(LITE ? [[0.96, 5, 0]] : [[0.75, 4, 0], [1.3, 4, 0.5]]).flatMap(([tilt, n, turn]) => range(n, (k) => { const a = ((k + turn) / n) * TAU; return [Math.sin(tilt) * Math.cos(a), Math.sin(tilt) * Math.sin(a), Math.cos(tilt)]; }))].flat());
const REACH = new Float32Array(LITE ? [1, 2.4, 4.4, 7.4, 12] : [1, 2.1, 3.6, 5.6, 8.4, 12, 16]), PAD = 19; // PAD: empty blocks all round, so a feeler never leaves the model
export function shade(g, { cell = 0.06, wheels = [], ground = null, gain = 1.5 } = {}) {
  if (LITE) cell *= 1.5; // coarser on phones: a third of the work
  const P = g.attributes.position.array, Q = g.attributes.normal.array, M = g.attributes.aMove.array, n = P.length / 3, out = new Uint8Array(n), inv = 1 / cell;
  g.computeBoundingBox(); const lo = g.boundingBox.min, hi = g.boundingBox.max, x0 = lo.x - PAD * cell, y0 = lo.y - PAD * cell, z0 = lo.z - PAD * cell;
  const nx = Math.ceil((hi.x - x0) * inv) + PAD, ny = Math.ceil((hi.y - y0) * inv) + PAD, nz = Math.ceil((hi.z - z0) * inv) + PAD, V = new Uint8Array(nx * ny * nz);
  for (let t = 0; t < n * 3; t += 9) { // every triangle, sampled closely enough to leave no holes
    const ax = (P[t] - x0) * inv, ay = (P[t + 1] - y0) * inv, az = (P[t + 2] - z0) * inv, bx = (P[t + 3] - x0) * inv - ax, by = (P[t + 4] - y0) * inv - ay, bz = (P[t + 5] - z0) * inv - az, cx = (P[t + 6] - x0) * inv - ax, cy = (P[t + 7] - y0) * inv - ay, cz = (P[t + 8] - z0) * inv - az;
    const m = Math.max(1, Math.ceil(Math.sqrt(Math.max(bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz, (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2)) * 1.25)), k = 1 / m;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) V[(((az + (bz * i + cz * j) * k) | 0) * ny + ((ay + (by * i + cy * j) * k) | 0)) * nx + ((ax + (bx * i + cx * j) * k) | 0)] = 1;
  }
  for (const [wx, wy, wz, r, w] of wheels) for (let x = wx - r; x <= wx + r; x += cell * 0.9) for (let y = wy - r; y <= wy + r; y += cell * 0.9) if ((x - wx) ** 2 + (y - wy) ** 2 < r * r) for (let z = wz - w; z <= wz + w; z += cell * 0.9) V[((((z - z0) * inv) | 0) * ny + (((y - y0) * inv) | 0)) * nx + (((x - x0) * inv) | 0)] = 1;
  if (ground !== null) { const rows = Math.min(ny, Math.max(0, Math.floor((ground - y0) * inv))) * nx; for (let k = 0; k < nz; k++) V.fill(1, k * ny * nx, k * ny * nx + rows); } // the road
  const rays = FEEL.length / 3, steps = REACH.length, spun = new Map(), size = 1 << Math.ceil(Math.log2(n * 2 + 2)), seen = new Int32Array(size).fill(-1), fine = inv * 1.4; let all = 0; for (let r = 0; r < rays; r++) all += FEEL[r * 3 + 2];
  const place = new Int32Array(n * 4); // which small block each corner is in, and which of 26 ways it faces
  for (let i = 0; i < n; i++) { place[i * 4] = (P[i * 3] - x0) * fine; place[i * 4 + 1] = (P[i * 3 + 1] - y0) * fine; place[i * 4 + 2] = (P[i * 3 + 2] - z0) * fine; place[i * 4 + 3] = Math.round(Q[i * 3] * 1.2) + 3 * Math.round(Q[i * 3 + 1] * 1.2) + 9 * Math.round(Q[i * 3 + 2] * 1.2); }
  for (let i = 0; i < n; i++) {
    const kind = Math.floor(M[i * 4 + 3] + 0.01); if (kind === 5) continue; // exhaust flames
    // Corners in the same place, facing the same way, share the answer: most of the work, saved.
    const a = place[i * 4], b = place[i * 4 + 1], c = place[i * 4 + 2], f = place[i * 4 + 3]; let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ Math.imul(f, 2654435761), twin = -1; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = (h ^ (h >>> 16)) & (size - 1);
    for (let j = seen[h]; j >= 0; h = (h + 1) & (size - 1), j = seen[h]) if (place[j * 4] === a && place[j * 4 + 1] === b && place[j * 4 + 2] === c && place[j * 4 + 3] === f) { twin = j; break; }
    if (twin >= 0) out[i] = out[twin]; else {
      seen[h] = i; const qx = Q[i * 3], qy = Q[i * 3 + 1], qz = Q[i * 3 + 2], flat = Math.abs(qy) < 0.9, l = (flat ? Math.hypot(qx, qz) : Math.hypot(qy, qz)) || 1;
      const tx = flat ? -qz / l : 0, ty = flat ? 0 : qz / l, tz = flat ? qx / l : -qy / l, ux = qy * tz - qz * ty, uy = qz * tx - qx * tz, uz = qx * ty - qy * tx;
      const sx = (P[i * 3] - x0) * inv + qx * 1.5, sy = (P[i * 3 + 1] - y0) * inv + qy * 1.5, sz = (P[i * 3 + 2] - z0) * inv + qz * 1.5; let sum = 0;
      for (let r = 0; r < rays; r++) {
        const fa = FEEL[r * 3], fb = FEEL[r * 3 + 1], fc = FEEL[r * 3 + 2], dx = tx * fa + ux * fb + qx * fc, dy = ty * fa + uy * fb + qy * fc, dz = tz * fa + uz * fb + qz * fc;
        for (let s = 0; s < steps; s++) { const d = REACH[s]; if (V[(((sz + dz * d) | 0) * ny + ((sy + dy * d) | 0)) * nx + ((sx + dx * d) | 0)]) { sum += fc * (1 - s / steps); break; } }
      }
      out[i] = Math.round(255 * Math.min(1, (sum / all) * gain));
    }
    if (kind >= 1 && kind <= 3) { const key = M[i * 4] * 7919 + M[i * 4 + 1] * 104729 + M[i * 4 + 2] * 1299709; let q = spun.get(key); if (!q) spun.set(key, (q = [0, 0, []])); q[0] += out[i]; q[1]++; q[2].push(i); }
  }
  for (const [total, count, list] of spun.values()) for (const i of list) out[i] = Math.round(total / count); // a part that spins is one shade all over, or the shade would turn with it
  g.setAttribute('aDim', new THREE.BufferAttribute(out, 1, true)); return g;
}
export { smooth, lerp };
