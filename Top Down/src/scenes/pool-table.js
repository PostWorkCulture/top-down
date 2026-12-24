// The pool table itself: cloth, wooden rails, cushions, pockets, and the walls along the road.
import * as THREE from 'three';
import { CLOTH } from '../track.js';
import { Loft } from '../table.js';
import { runs } from '../road.js';
import { scatter } from '../nature.js';
import { shape as S, join, range, grid, rbox, ball, rod, ring, tube, slab, TAU, HALF } from '../shapes.js';

export const MAHOGANY = { c: 0x602d18, r: 0.3, g: 'polish' }, BRASS = { c: 0xe0ad4a, m: 0.92, r: 0.24 }, LEATHER = { c: 0x1b1718, r: 0.45, g: 'glaze' }, PEARL = { c: 0xfaf4e6, r: 0.12 };
const FELT = 0x0d7a45, OUT = 354, OUTZ = 204, UNDER = -7, APRON = -46;

// Turns a surface the right way round: away from the point c.
export function outward(geo, c) {
  const P = geo.attributes.position, N = geo.attributes.normal; let s = 0; for (let i = 0; i < P.count; i++) s += (P.getX(i) - c[0]) * N.getX(i) + (P.getY(i) - c[1]) * N.getY(i) + (P.getZ(i) - c[2]) * N.getZ(i);
  if (s < 0) { const I = geo.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } geo.computeVertexNormals(); } return geo;
}

// The table is built lying on its side, with its long side along x, and then given a quarter turn so it runs up the screen.
const lying = (map) => ({ rail: map.rail, table: [map.table[1], -map.table[2], map.table[3], -map.table[0]], pockets: map.pockets.map(([x, z, r]) => [z, -x, r]) }), stand = (geo) => geo.rotateY(-HALF);

// The edge of the playing area, clockwise: round the outside of each pocket, and straight along the cushions between them
function edge(map) {
  const [x0, z0, x1, z1] = map.table, out = []; for (const n of [0, 1, 2, 5, 4, 3]) { const [x, z, r] = map.pockets[n], cut = Math.asin((z < 0 ? z0 - z : z - z1) / r), side = Math.PI + Math.acos((x - x0) / r);
    const [from, to] = [[HALF, TAU], [Math.PI - cut, TAU + cut], [Math.PI, HALF * 5], [-cut, side], [-cut, Math.PI + cut], [-HALF, Math.PI]][n]; for (let k = 0; k <= 40; k++) { const a = from + ((to - from) * k) / 40; out.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); } }
  return out;
}

/* ---------- Cloth ---------- */
// Green baize, brushed one way, with old chalk marks. The road's way down to the corner pocket is cut out of it.
export function baize(T, map, noise) {
  const [x0, z0, x1, z1] = map.table, slot = []; for (let i = 0; i < T.n; i += 9) if (T.path[i] < 0 && T.y[i] < -0.35 && T.z[i] < -250 && T.x[i] > -205 && T.x[i] < -60) slot.push(new THREE.Vector2(T.x[i], T.z[i])); while (slot.length < 10) slot.push(slot[slot.length - 1].clone()); slot.length = 10;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-HALF).translate((x0 + x1) / 2, CLOTH, (z0 + z1) / 2), m = new THREE.MeshStandardMaterial({ roughness: 0.96, envMapIntensity: 0.18 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise }; s.uniforms.uSlot = { value: slot }; s.uniforms.uPot = { value: map.pockets.map((P) => new THREE.Vector3(...P)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; uniform sampler2D uNoise; uniform vec2 uSlot[10]; uniform vec3 uPot[6]; float gH;
      float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / max(dot(d, d), .001), 0., 1.)); }
      float mark(float d, float w) { float f = fwidth(d) + .02; return smoothstep(w + f, w - f * .3, abs(d)); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      vec2 p = vWp.xz; for (int i = 0; i < 6; i++) if (length(p - uPot[i].xy) < uPot[i].z) discard;
      if (p.y < -255. && p.x < -80.) for (int i = 0; i < 9; i++) if (seg(p, uSlot[i], uSlot[i + 1]) < 13.1) discard;`)
      .replace('#include <color_fragment>', `
        p = vec2(p.y, -p.x); // the cloth is brushed and marked along its length
        float show = smoothstep(.34, .06, max(fwidth(p.x), fwidth(p.y)));
        vec4 a = texture2D(uNoise, p * .0055), b = texture2D(uNoise, p * .034), c1 = texture2D(uNoise, p * vec2(1.1, .3)), c2 = texture2D(uNoise, p * vec2(.3, 1.1)), nap = texture2D(uNoise, p * vec2(.012, .11));
        vec3 col = mix(vec3(.004,.092,.044), vec3(.012,.178,.086), smoothstep(.25, .75, a.r * .45 + b.r * .3 + nap.r * .25));
        col *= mix(1., .78 + (c1.g + c2.g) * .24, show);
        // Where people have been: chalk dust, and lighter tracks rolled by the balls
        float dust = smoothstep(.6, .92, texture2D(uNoise, p * .011 + .37).r * .7 + b.b * .35); col = mix(col, vec3(.06,.2,.32), dust * .3);
        // The line, the D and the spots
        float ink = max(mark(p.x - 150., .42), mark(length(p - vec2(150., 0.)) - 52., .42) * step(150., p.x)); for (int i = 0; i < 4; i++) ink = max(ink, smoothstep(1.5, 1.2, length(p - vec2(-240. + float(i) * 130., 0.))));
        col = mix(col, vec3(.72,.78,.66), ink * (.35 + b.r * .5));
        gH = (c1.g + c2.g) * .05 * show + b.r * .3; diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', '{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a2 = cross(dy, normal), b2 = cross(normal, dx); float det = dot(dx, a2); normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * a2 + dFdy(gH) * b2)); }');
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

/* ---------- Rails ---------- */
export function rails(T, upright) {
  const map = lying(upright), inner = edge(map), R = 16, outer = [], out = []; for (const [cx, cz, a0] of [[OUT - R, OUTZ - R, 0], [-OUT + R, OUTZ - R, 1], [-OUT + R, -OUTZ + R, 2], [OUT - R, -OUTZ + R, 3]]) for (let k = 0; k <= 10; k++) { const a = (a0 + k / 10) * HALF; outer.push(new THREE.Vector2(cx + Math.cos(a) * R, -(cz + Math.sin(a) * R))); }
  const frame = new THREE.Shape(outer); frame.holes.push(new THREE.Path(inner.map(([x, z]) => new THREE.Vector2(x, -z)))); const top = map.rail.top;
  out.push(S(new THREE.ExtrudeGeometry(frame, { depth: top - UNDER - 1.6, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 3, curveSegments: 4 }).rotateX(-HALF).translate(0, UNDER + 0.8, 0), MAHOGANY));
  // Cushions between the pockets, with a slanted end at each
  const [x0, z0, x1, z1] = map.table, prof = [[0, 6.5], [1.2, 6.8], [6.2, 6.2], [7.7, 5.5], [8, 4.8], [7.4, 4], [4.4, CLOTH]];
  for (const [ax, az, bx, bz, nx, nz] of [[x0 + 18, z0, -16, z0, 0, 1], [16, z0, x1 - 18, z0, 0, 1], [x1, z0 + 18, x1, z1 - 18, -1, 0], [x1 - 18, z1, 16, z1, 0, -1], [-16, z1, -279, z1, 0, -1], [x0, 149, x0, z0 + 18, 1, 0]]) {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, at = (d, [o, y]) => [ax + ux * d + nx * o, y, az + uz * d + nz * o], mid = [(ax + bx) / 2, 2, (az + bz) / 2], body = grid(2, prof.length, (r, c) => at(r ? l - prof[c][0] : prof[c][0], prof[c])).toNonIndexed(); body.computeVertexNormals(); body.setIndex(range(body.attributes.position.count, (k) => k));
    out.push(S(outward(body, mid), { c: FELT, r: 0.95 })); for (const e of [0, 1]) out.push(S(outward(grid(2, prof.length, (r, c) => at(e ? l - prof[c][0] * r : prof[c][0] * r, [prof[c][0] * r, prof[c][1]])), mid), { c: 0x0a5f36, r: 0.95 }));
  }
  // Pearl diamonds, pocket leathers with brass studs
  const gem = (x, z) => S(rod(1.7, 0.3, 1.7, 4).scale(1, 1, 0.62), PEARL, x, top + 0.02, z, 0, Math.abs(z) > 180 ? HALF : 0);
  for (const s of [-1, 1]) { for (let k = 1; k < 8; k++) if (k !== 4) out.push(gem(-320 + k * 80, s * 187)); for (let k = 1; k < 4; k++) out.push(gem(s * 337, -170 + k * 85)); }
  map.pockets.forEach(([x, z, r], n) => {
    const [from, arc] = [[HALF, HALF * 3], [Math.PI, Math.PI], [Math.PI, HALF * 3], [0, 0], [0, Math.PI], [-HALF, HALF * 3]][n], a0 = n === 3 ? -0.08 : from, len = n === 3 ? 4.08 : arc, at = (a, q) => [x + Math.cos(a) * q, z + Math.sin(a) * q];
    out.push(S(tube(range(33, (k) => { const [px, pz] = at(a0 + (len * k) / 32, r + 1.1); return [px, top + 0.1, pz]; }), 1.9, 48, 10), LEATHER)); for (let k = 0; k <= 14; k++) { const [px, pz] = at(a0 + (len * k) / 14, r + 3.6); out.push(S(ball(0.62, 10, 8), BRASS, px, top + 0.2, pz)); }
    // The road goes down through one of them, so that one is only lined on the far side
    if (n === 3) out.push(S(outward(grid(2, 40, (q, k) => { const [px, pz] = at(a0 + (len * k) / 39, r + 0.4 - q * 2); return [px, top - 0.5 - q * 46, pz]; }), [x, -10, z]), { c: 0x1a1010, r: 0.9 }), S(new THREE.CircleGeometry(r + 20, 40).rotateX(-HALF), { c: 0x050303, r: 1 }, x + 4, -27, z - 12));
    if (n === 3) { const w = out[out.length - 2], I = w.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } for (let i = 0; i < w.attributes.normal.array.length; i++) w.attributes.normal.array[i] *= -1; }
    if (n !== 3) out.push(S(new THREE.CylinderGeometry(r + 0.4, r - 3, 44, 40, 1, true).scale(-1, 1, 1), { c: 0x120e0e, r: 0.9 }, x, top - 22.5, z), S(new THREE.CircleGeometry(r, 32).rotateX(-HALF), { c: 0x040303, r: 1 }, x, top - 40, z));
  });
  // Sides of the table, with a way out for the road, and the legs
  const D = 9, H = UNDER - APRON, y = (UNDER + APRON) / 2, panel = (w, d, x, z) => out.push(S(rbox(w, H, d, 0.8, 2), { ...MAHOGANY, c: 0x431d10 }, x, y, z), S(rbox(w * 0.999, 2.6, d + 1.6, 0.7, 2), BRASS, x, UNDER - 3, z));
  panel(692, D, 0, -196); for (const s of [-1, 1]) panel(D, 392, s * 346, 0); panel(27, D, -334, 196); panel(631, D, 32, 196);
  for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1]]) out.push(S(new THREE.LatheGeometry([[13, 0], [13, 6], [9, 10], [15, 26], [14, 40], [8, 60], [12, 66], [13, 72]].map(([r, h]) => new THREE.Vector2(r, h)), 24), { ...MAHOGANY, c: 0x3a180d }, x * 316, -118, z * 168));
  out.push(S(new THREE.PlaneGeometry(684, 384).rotateX(HALF), { c: 0x0a0605, r: 1 }, 0, UNDER - 0.4, 0));
  return stand(join(out));
}

// Cloth rolling down into the corner pocket on either side of the road, and brass pipes wherever the road is off the table
export function slotSides(T, mat) {
  const L = new Loft(T), a = new THREE.Color(FELT).multiplyScalar(0.55), b = new THREE.Color(0x0b4a2c); let from = -1, to = -1; for (let i = 0; i < T.n; i++) if (T.y[i] < -0.35 && T.z[i] < -250 && T.x[i] < -60) { if (from < 0) from = i; if (T.x[i] > -172) to = i; else if (to > 0) break; }
  L.add(from, to - from, [13.2, CLOTH, true], [12.5, 0], (i, k, e) => (e ? b : a)); L.add(from, to - from, [-12.5, 0], [-13.2, CLOTH, true], (i, k, e) => (e ? a : b)); return L.mesh(mat);
}
export function pipes(T) {
  const out = []; for (const [s, len] of runs(T, (i) => !T.gap[i] && !T.wild[i] && T.y[i] < -5 && T.x[i] < -205 || !T.gap[i] && !T.wild[i] && T.z[i] > 356 && T.y[i] > -19)) {
    if (len < 12) continue; const pts = (lat, dy) => range(Math.floor((len - 1) / 5) + 1, (k) => { const i = (s + k * 5) % T.n; return [T.x[i] + T.nx[i] * lat, T.y[i] + dy, T.z[i] + T.nz[i] * lat]; });
    for (const lat of [-9.6, 9.6]) out.push(S(tube(pts(lat, -2.9), 1.15, len >> 2, 10), BRASS));
    for (let k = 8; k < len - 4; k += 22) { const i = (s + k) % T.n, h = -Math.atan2(T.nz[i], T.nx[i]); out.push(S(rod(0.8, 21, 0.8, 10).rotateZ(HALF), BRASS, T.x[i], T.y[i] - 2.9, T.z[i], 0, h)); if (T.x[i] < -205) out.push(S(rod(1, -T.x[i] - 196, 1, 10).rotateZ(HALF), BRASS, (T.x[i] - 196) / 2, T.y[i] - 4.6, T.z[i]), S(rod(2.6, 1.2, 2.6, 18).rotateZ(HALF), BRASS, -201.4, T.y[i] - 4.6, T.z[i])); }
  }
  return join(out);
}

/* ---------- The room below ---------- */
export function barFloor(noise, y = -118) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uNoise: { value: noise } }, vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uNoise; varying vec2 vP; float h(vec2 n) { return fract(sin(dot(n, vec2(91.7, 37.3))) * 4375.5); }
      void main(){
        // Herringbone boards, and a patterned rug under the armchair
        vec2 q = vP / 26., r = vec2(q.x + q.y, q.x - q.y) * .5; float w = step(1., mod(floor(r.x) + floor(r.y), 2.)); vec2 e = w > .5 ? r : r.yx, id = floor(vec2(e.x * 3., e.y)); float gr = texture2D(uNoise, (w > .5 ? vP.yx : vP) * vec2(.004, .03) + h(id)).r;
        vec3 c = mix(vec3(.045,.02,.012), vec3(.13,.062,.032), h(id) * .5 + gr * .6) * (1. - .55 * smoothstep(.42, .5, abs(fract(e.x * 3.) - .5)));
        vec2 d = abs(vP - vec2(4., 462.)) / vec2(236., 150.); float rug = max(d.x, d.y); if (rug < 1.) { vec2 k = vP / 30.; float f = sin(k.x * 3.14) * sin(k.y * 3.14), fine = texture2D(uNoise, vP * .3).g; c = mix(vec3(.13,.014,.022), vec3(.2,.1,.03), smoothstep(.55, .6, abs(f))) * (.7 + fine * .5); c = mix(c, vec3(.02,.03,.075), smoothstep(.8, .81, rug) * (1. - smoothstep(.93, .94, rug))); }
        gl_FragColor = vec4(c, 1.); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1300, 1600).rotateX(-HALF), m); mesh.position.set(0, y, 80); return mesh;
}

/* ---------- Walls ---------- */
// Little cushions along the road: green on the straights, red round the bends.
export function cushionWalls(T, kit, group) {
  const lists = { green: [], red: [] }, LEN = 7.1; let count = 0;
  for (const [bit, s] of [[1, -1], [2, 1]]) for (const [a, len] of runs(T, (i) => !T.gap[i] && !T.wild[i] && !(T.cut[i] & bit) && !(T.drop[i] & bit), true)) {
    const o = (a < T.n ? 11.45 : 6.45) * s; let from = null, last = null, gone = 0;
    for (let k = 0; k < len; k++) {
      const i = a < T.n ? (a + k) % T.n : a + k, e = o + T.wide[i] * s, p = [T.x[i] + T.nx[i] * e, T.y[i], T.z[i] + T.nz[i] * e, i]; if (last) gone += Math.hypot(p[0] - last[0], p[2] - last[2]); last = p; if (!from) { from = p; continue; } if (gone < LEN) continue;
      const dx = p[0] - from[0], dy = p[1] - from[1], dz = p[2] - from[2], l = Math.hypot(dx, dz), back = s < 0; count++;
      lists[Math.abs(T.k[from[3]]) > 0.0105 ? 'red' : 'green'].push({ x: (p[0] + from[0]) / 2, y: (p[1] + from[1]) / 2, z: (p[2] + from[2]) / 2, r: -Math.atan2(dz, dx) + (back ? Math.PI : 0), rz: Math.atan2(dy, l) * (back ? -1 : 1), s: 1, sx: (l - 0.1) / LEN }); from = p; gone = 0;
    }
  }
  // Road side is -z. Cloth nose, wooden back, a pearl in each
  const block = (c) => join(S(slab([[-0.05, 0], [-0.05, 1.7], [-0.55, 1.62], [-1.02, 1.3], [-1.02, 1.05], [-0.72, 0]], LEN - 0.3, 0.1, 2).rotateY(-HALF).scale(1, 1, 1), { c, r: 0.95 }), S(rbox(LEN - 0.04, 2.1, 1.05, 0.22, 3), MAHOGANY, 0, 0.95, 0.5), S(rod(0.27, 0.06, 0.27, 14), PEARL, 0, 2.01, 0.5));
  for (const [k, c] of [['green', 0x12a05a], ['red', 0xb01c28]]) if (lists[k].length) scatter(group, block(c), kit, lists[k], { cell: 80, cast: true });
}
export const CLOTH_ROAD = { chalk: true, dark: [0.0035, 0.026, 0.019], light: [0.01, 0.064, 0.044], stitch: [0.82, 0.84, 0.78], ribbon: [0.045, 0.17, 0.42] };
