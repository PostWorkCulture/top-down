// A motocross track: packed earth with a soft bank of it down each side, and coloured foam blocks on top of the bank round the outside of the
// bends. Used on every track whose map file has `dirt`, outdoors (road.js) and on tables (table.js) alike.
// In a map file, dirt: {
//   c: [dark, light]    the earth itself, red green and blue from 0 to 1
//   damp, pale          where it is wet, and the loose crumbs on top of it (worked out from c if left out)
//   blocks: [one, two]  the colours of the foam blocks
//   even                neat, smooth banks with no lumps in them
//   boards              a colour: the side of the track is boarded with wood where it is up in the air
// }
// Bikes and cars stop where the bank starts to rise, 10.2 out (faces in shape.js), so nothing sinks into it. Where a side is open (T.free, see
// verge.js) there is no bank: the earth runs out into the ground beside it, at the height you ride there.
import * as THREE from 'three';
import { fbm, smooth } from './noise.js';
import { runs, hillLight } from './road.js';
import { scatter } from './nature.js';
import { rbox } from './shapes.js';
import { FIELD } from './sim.js';
import { LITE } from './cars/kit.js';

const V = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(',')})`, times = (c, k) => c.map((v) => v * k), near = (a, b, t) => a + (b - a) * t;
export const REACH = 12.75; // how far out the bank goes: nobody stands and nothing grows nearer than this

// What the edge looks like from the flat outwards, [how far out, how high]: a bank, an open edge, where a side road joins, and any other edge
const LOOK = {
  bank: [[10.05, 0], [10.24, 0.34], [10.52, 0.92], [10.95, 1.4], [11.5, 1.56], [12.05, 1.28], [12.5, 0.5], [REACH, -0.5]],
  open: [[9.2, 0], [9.45, -0.04], [9.65, -0.14], [9.78, -0.32], [9.86, -0.55], [9.9, -0.8], [9.92, -1.05], [9.92, -1.3]],
  join: [[10.05, -0.02], [10.24, -0.03], [10.52, -0.03], [10.95, -0.04], [11.4, -0.05], [11.4, -0.4], [11.4, -1], [11.4, -2]],
  plain: [[10.05, -0.05], [10.4, -0.12], [10.9, -0.25], [11.4, -0.4], [11.9, -0.6], [12.3, -0.8], [12.6, -1], [REACH, -1.2]],
};
const INNER = 5; // how much nearer all of it is on a side road
const OPEN = [[0.05, 0.02], [0.35, 0.06], [0.75, 0.1], [1.2, 0.12], [1.7, 0.12], [2.2, 0.09], [2.75, -0.02], [3.4, -0.3]]; // an open side: how far past the edge of the road, and how far above where the wheels are

// The earth, in GLSL: sets col and rough from p (where on the ground), al (how far from the middle), bank (0 to 1), dark (0 to 1) and hill (-1 to 1)
export const earthCode = ({ c, damp = times(c[0], 0.62), pale = [near(c[1][0], 0.72, 0.3), near(c[1][1], 0.62, 0.26), near(c[1][2], 0.5, 0.22)] }) => `
  vec4 e1 = texture2D(uNoise, p * .0131), e2 = texture2D(uNoise, mat2(.809, .588, -.588, .809) * p * .031 + .37), e3 = texture2D(uNoise, p * .079), e4 = texture2D(uNoise, mat2(.601, -.799, .799, .601) * p * .21 + .71), e5 = texture2D(uNoise, p * .57);
  float big = e1.r * .55 + e2.r * .45, clod = e4.r * .6 + e4.g * .4, loose = smoothstep(5., 8.2, al + (e3.r - .5) * 4.);
  col = mix(${V(c[0])}, ${V(c[1])}, smoothstep(.3, .7, big * .62 + e3.r * .38));
  col = mix(col, ${V(damp)}, smoothstep(.56, .68, e2.r * .6 + e1.g * .4) * .55 * (1. - bank));
  col *= .66 + clod * .42 + e5.g * .26;
  col = mix(col, ${V(pale)} * (.7 + e5.g * .5), clamp(smoothstep(.74, .86, e5.g) * .4 + loose * .22 * (1. - bank) + bank * .06, 0., 1.));
  col *= mix(1., .8 + clod * .3, bank) * mix(1., .5, dark);
  col = col * exp(hill * 1.15) + ${V(times(c[1], 0.55))} * max(hill, 0.) * (.7 + e5.g * .5);
  rough = .95 - .2 * smoothstep(.56, .68, e2.r * .6 + e1.g * .4) * (1. - bank);`;
// How high the earth stands at p: lumps, clods, and a little grit. The light on it is worked out for every dot of the picture by looking at the dot
// to the right and the one below (EARTH_BUMP). The quick way, asking the graphics card how gH changes, gives one answer for every four dots, and
// earth this fine then looked like a picture made of small squares. A phone's dots are too small to see that, so it keeps the quick way.
const EARTH_HIGH = 'float earthHigh(vec2 p) { vec4 a = texture2D(uNoise, p * .079), b = texture2D(uNoise, mat2(.601, -.799, .799, .601) * p * .21 + .71); return a.r * .52 + b.r * .24 + b.b * .1 + b.g * .035 + texture2D(uNoise, p * .57).r * .06; }';
const EARTH_BUMP = `{ vec2 px = dFdx(p), py = dFdy(p); float rise = 1. + bank * 1.2; ${LITE ? 'float h0 = earthHigh(p) * rise; vec2 dh = vec2(dFdx(h0), dFdy(h0));' : 'float h0 = earthHigh(p); vec2 dh = vec2(earthHigh(p + px) - h0, earthHigh(p + py) - h0) * rise;'}
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a2 = cross(dy, normal), b2 = cross(normal, dx); float det = dot(dx, a2); normal = normalize(abs(det) * normal - sign(det) * (dh.x * a2 + dh.y * b2)); }`;

export function earthMaterial(noise, look) {
  const code = earthCode(look), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = uv; vWp = position;\n#ifdef USE_INSTANCING\nvWp = (instanceMatrix * vec4(position, 1.)).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec2 vR; varying vec3 vWp; float rough; ' + EARTH_HIGH)
      .replace('#include <color_fragment>', `vec3 col; vec2 p = vWp.xz + vWp.y * .37; float al = abs(vR.y), bank = vColor.g, dark = vColor.b, hill = (vColor.r - .5) * 2.; ${code} diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <normal_fragment_maps>', EARTH_BUMP);
  };
  m.customProgramCacheKey = () => `earth${code}`; return m;
}

// foot(i, o): how far down the side of the track goes at that place. air(i): is it up in the air there, so that you see its underside?
// ribbons: side roads made of the same earth. tuck(B, x, z, y): how much lower those lie where they run in under the main road
// material: something else to paint it with (Ultra), given the same colours: red how light the slope is, green the bank, blue the sides
export function dirtRoad(T, noise, { sun, foot, air, slope = 0, ribbons = [], tuck = null, material = null, chalk = 0xf1ece0 } = {}) {
  const look = T.map.dirt, group = new THREE.Group(), n = T.n, light = hillLight(T, sun), pos = [], col = [], uv = [], idx = [], parts = [], solid = (i) => !T.gap[i] && !T.wild[i] && (i >= n || T.surf[i] === 'tarmac');
  const step = (i, d) => { if (i < n) return (i + d + n) % n; const B = T.branches[T.path[i]], j = i + d; return j < B.start || j >= B.start + B.len ? -1 : j; };
  const kind = (i, bit) => ((T.free?.[i] || 0) & bit ? 'free' : T.cut[i] & bit ? 'join' : T.drop[i] & bit ? 'open' : T.edge[i] === 'wall' || (i >= n && T.edge[i] === 'fence') ? 'bank' : 'plain');
  const turn = (i) => { let s = 0; for (let k = -10; k <= 10; k += 2) { const j = step(i, k); s += j < 0 ? 0 : T.k[j]; } return s / 11; };
  // One side of the road at one place: how much of a bank there is, what is there where the bank stops, and how high it is
  const edge = (i, bit, sg) => {
    const main = i < n, here = kind(i, bit); let b = 1, rest = 'plain'; if (here !== 'bank') { b = 0; rest = here; }
    else for (let k = 1; k <= 6 && b === 1; k++) for (const d of [-k, k]) { const j = step(i, d); if (j < 0) { b = Math.min(b, smooth(0, 7, k)); rest = 'join'; continue; } const q = solid(j) ? kind(j, bit) : ''; if (q === 'bank') continue; b = Math.min(b, q ? smooth(0, 7, k) : 0.45 + 0.55 * smooth(0, 7, k)); rest = q || 'open'; }
    const out = smooth(0.005, 0.02, -turn(i) * sg), south = Math.max(0, T.nz[i] * sg); // higher round the outside of a bend, and never so high on the side of the camera that it hides you
    // Down the open side, to meet the ground: a ragged edge, never a straight line
    const run = rest === 'free' ? OPEN.map(([d, h], c) => { const w = T.wide[i] || 0, o = T.limit[i] - w + d + (c > 3 ? (fbm(i * 0.21, sg * 9 + 40, 2, 0, 5) - 0.5) * 0.5 * (c - 3) : 0), lat = (o + w) * sg, there = (T.free?.[i] || 0) & bit ? T.beside(i, lat) : T.y[i] + (T.lean[i] || 0) * lat; return [o, there - T.y[i] - (T.lean[i] || 0) * lat + h]; }) : LOOK[rest];
    return { b, rest: run, out: b === 1 ? out : 0, high: (look.even ? 1 : 0.84 + 0.4 * fbm(i * 0.045, sg * 7 + 20, 2, 0, 5)) * (1 + 0.45 * out) * (1 - 0.2 * south) * (main ? 1 : 0.62) };
  };
  // The bank as it would be where there is an opening instead: veil-view.js hides the ways in to the short cuts with it
  const whole = (i, sg) => { const w = T.wide[i] || 0, high = (look.even ? 1 : 0.84 + 0.4 * fbm(i * 0.045, sg * 7 + 20, 2, 0, 5)) * (1 + 0.45 * smooth(0.005, 0.02, -turn(i) * sg)) * (1 - 0.2 * Math.max(0, T.nz[i] * sg)); return LOOK.bank.map(([o, h], c) => { const j = c > 1 && c < 7 && !look.even ? fbm(i * 0.31, c * 1.9 + sg * 5 + 9, 2, 0, 6) - 0.5 : 0, up = (h > 0 ? h * high : h) + j * 0.55; return [o + (c > 3 ? j * 0.5 : 0) + w, up, Math.min(1, Math.max(0, up / 0.9)), c > 6 ? 0.25 : 0]; }); };
  // Is there room for the sides to spread out as they go down?
  const cell = new Map(), key = (x, z) => Math.floor(x / 24) * 1000 + Math.floor(z / 24); if (slope) for (let i = 0; i < T.total; i += 3) { const k = key(T.x[i], T.z[i]); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); }
  const free = (i, x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cell.get(key(x + a * 24, z + b * 24)) || []) { const d = i < n && j < n ? Math.abs(i - j) : 999; if (Math.min(d, n - d) < 40) continue; if (T.path[j] === T.path[i] && j >= n) continue; if (Math.hypot(T.x[j] - x, T.z[j] - z) < (j < n ? 17 : 11) + (T.wide[j] || 0)) return 0; } return 1; };
  const lay = (s, len, main) => {
    const B = main ? null : T.branches[T.path[s]], whole = main && len === n, rows = whole ? n + 1 : len, base = pos.length / 3, mids = main ? [-7.4, -3.8, 0, 3.8, 7.4] : [-3.9, 0, 3.9], cols = 9 + mids.length + 9, tops = [];
    for (let r = 0; r < rows; r++) {
      const i = main ? (s + r) % n : s + r, w = T.wide[i] || 0, line = []; // [how far right, how high, bank, dark, fixed height]
      for (const [bit, sg] of [[1, -1], [2, 1]]) {
        const E = edge(i, bit, sg), at = LOOK.bank.map(([o, h], c) => { const [o0, h0] = E.rest[c], j = c > 1 && c < 7 && !look.even ? (fbm(i * 0.31, c * 1.9 + sg * 5 + 9, 2, 0, 6) - 0.5) * E.b : 0, up = near(h0, (h > 0 ? h * E.high : h) + j * 0.55, E.b); return [near(o0, o + (c > 3 ? j * 0.5 : 0), E.b) - (main ? 0 : INNER) + w, up, Math.min(1, Math.max(0, up / 0.9)), c > 6 ? 0.25 : 0]; });
        const last = at[7], x = T.x[i] + T.nx[i] * last[0] * sg, z = T.z[i] + T.nz[i] * last[0] * sg, down = foot(i, last[0] * sg), deep = T.y[i] + last[1] - down, spread = slope && deep > 1.5 ? Math.min(4.5, deep * slope) * free(i, x, z) : 0;
        at.push([last[0] + spread, Math.min(down, T.y[i] + last[1] - 0.1), 0.5, 0.8, true]); (bit === 1 ? line.unshift(...at.reverse().map((q) => [-q[0], ...q.slice(1)])) : line.push(...mids.map((o) => [o + Math.sign(o) * (Math.abs(o) > 7 ? w : (w * Math.abs(o)) / 7.4), 0, 0, 0]), ...at));
      }
      line.forEach(([o, h, bank, dark, fixed]) => { const x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o; let y = fixed ? h : T.y[i] + h + (T.lean[i] || 0) * o; if (B && tuck && !fixed) y += tuck(B, x, z, T.y[i]); pos.push(x, y, z); col.push(light[i], bank, dark); uv.push(r, Math.sign(o) * Math.max(0, Math.abs(o) - w)); });
      tops.push(i);
    }
    const from = idx.length; for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = base + r * cols + c, d = a + cols; idx.push(a, a + 1, d, a + 1, d + 1, d); }
    parts.push({ from, rows: rows - 1, per: (cols - 1) * 6, whole, base, cols });
    // Where it ends at a jump you see right into the earth
    if (!whole) for (const [r, dir] of [[0, -1], [rows - 1, 1]]) { const i = tops[r], j = step(i, dir); if (j >= 0 && !T.gap[j]) continue; const b0 = pos.length / 3; for (let c = 0; c < cols; c++) { const q = (base + r * cols + c) * 3, o = c / (cols - 1); for (const low of [0, 1]) { pos.push(pos[q], low ? Math.min(pos[q + 1], near(pos[(base + r * cols) * 3 + 1], pos[(base + r * cols + cols - 1) * 3 + 1], o)) : pos[q + 1], pos[q + 2]); col.push(0.42, 0.6, low ? 1 : 0.45); uv.push(r, 0); } } const f = idx.length; for (let c = 0; c < cols - 1; c++) { const a = b0 + c * 2; if (dir > 0) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } parts.push({ from: f, rows: 1, per: (cols - 1) * 6 }); }
    // Underneath, where it hangs in the air
    let run = null; const close = () => { if (run && run.length > 1) { const b0 = pos.length / 3, f = idx.length; for (const r of run) for (const c of [0, cols - 1]) { const q = (base + r * cols + c) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); col.push(0.4, 0.4, 1); uv.push(r, 0); } for (let r = 0; r < run.length - 1; r++) { const a = b0 + r * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } parts.push({ from: f, rows: 1, per: (run.length - 1) * 6 }); } run = null; }; for (let r = 0; r < rows; r++) { if (air?.(tops[r])) (run ||= []).push(r); else close(); } close();
  };
  for (const [s, len] of runs(T, solid)) if (len > 1) lay(s, len, true);
  for (const B of ribbons) for (const [s, len] of runs(T, (i) => solid(i) && T.path[i] === B.id, true)) if (len > 1) lay(s, len, false);

  // One set of points, drawn a stretch at a time so that what is out of sight is skipped
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const N = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (const P of parts) if (P.whole) for (let c = 0; c < P.cols; c++) { const a = P.base + c, b = a + n * P.cols; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const mat = material || earthMaterial(noise, look), box = new THREE.Box3(), v3 = new THREE.Vector3();
  for (const P of parts) for (let r = 0; r < P.rows; r += 120) { const list = idx.slice(P.from + r * P.per, P.from + Math.min(P.rows, r + 120) * P.per), q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv']) q.setAttribute(k, g.attributes[k]); q.setAttribute('aAt', g.attributes.uv); q.setIndex(list); box.makeEmpty(); for (const k of list) box.expandByPoint(v3.fromArray(pos, k * 3)); q.boundingBox = box.clone(); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = true; group.add(m); }

  T.bank = { at: whole, mat, light };
  if (!look.blocks) return group; // the scene draws its own lines (Ultra)
  // Foam blocks: along the top of the bank round the outside of the bends, and a pair beside the lip of every jump
  const [one, two] = look.blocks.map((c) => new THREE.Color(c)), items = [], block = (i, sg, c) => { const w = T.wide[i] || 0, o = (11.45 + w) * sg, E = edge(i, sg < 0 ? 1 : 2, sg); if (E.b < 0.3) return; const j = step(i, 1), slopeUp = j < 0 || T.gap[j] ? T.slope[i] : T.slope[i]; items.push({ x: T.x[i] + T.nx[i] * o, y: T.high(i, o) + E.high * 1.5 * E.b + 0.42, z: T.z[i] + T.nz[i] * o, r: -Math.atan2(T.tz[i], T.tx[i]), rz: Math.atan(slopeUp), s: 1, c }); };
  const lips = new Set(); for (const R of T.bmx) for (const J of R.jumps) if (J.kind !== 'low') lips.add(J.lip); for (const J of T.jumps) if (J.lip < n && !T.wild[J.lip]) lips.add(J.lip);
  for (const [bit, sg] of [[1, -1], [2, 1]]) {
    const near_ = (i) => { for (let k = -9; k <= 7; k++) if (lips.has((i + k + n) % n)) return true; return false; };
    for (const [s, len] of runs(T, (i) => solid(i) && kind(i, bit) === 'bank' && !near_(i) && edge(i, bit, sg).out > 0.35)) { if (len < 12) continue; let k = 2, c = 0, gone = 0; for (; k < len - 2; k++) { const i = (s + k) % n, j = (i + 1) % n, o = (11.45 + T.wide[i]) * sg; if (gone <= 0) { block(i, sg, c++ % 2 ? one : two); gone = 3.55; } gone -= Math.hypot(T.x[j] + T.nx[j] * o - T.x[i] - T.nx[i] * o, T.z[j] + T.nz[j] * o - T.z[i] - T.nz[i] * o); } }
    for (const lip of lips) for (const [k, c] of [[2, one], [5, two]]) { const i = (lip - k + n) % n; if (solid(i)) block(i, sg, c); }
  }
  if (items.length) scatter(group, rbox(3.3, 1.15, 1.05, 0.24, 2), new THREE.MeshStandardMaterial({ roughness: 0.62, envMapIntensity: 0.4 }), items, { cell: 90, cast: true });

  // Chalk: the start line, the places on the grid, and one faint line at the edge of every big jump
  const cp = [], cc = [], ci = [], K = new THREE.Color(chalk), mark = (i0, long, a, b, k, dim = 1) => { const b0 = cp.length / 3; for (const d of [0, long]) { const at0 = i0 + d, i = (Math.floor(at0) + n) % n, j = (i + 1) % n, f = at0 - Math.floor(at0); for (const o of [a, b]) { const at = (A) => A[i] + (A[j] - A[i]) * f; cp.push(at(T.x) + at(T.nx) * o, at(T.y) + (T.lean[i] || 0) * o + 0.05, at(T.z) + at(T.nz) * o); cc.push(K.r * dim, K.g * dim, K.b * dim, k); } } ci.push(b0, b0 + 1, b0 + 2, b0 + 2, b0 + 1, b0 + 3); };
  for (let r = 0; r < 5; r++) for (let c = 0; c < 16; c++) mark(1 + r, 1, -9.2 + c * 1.15, -8.05 + c * 1.15, 0.86, (r + c) % 2 ? 1 : 0.03);
  for (let k = 0; k < FIELD; k++) { const i = n - 5 - Math.floor(k / 2) * 7 - (k % 2) * 3 + 3, m = k % 2 ? 3.6 : -3.6; mark(i, 0.7, m - 1.7, m + 1.7, 0.7); }
  for (const J of T.jumps) if (J.lip < n && !T.wild[J.lip]) mark(J.lip - 1.4, 0.8, -8.6 - T.wide[J.lip], 8.6 + T.wide[J.lip], 0.34);
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4)); cg.setIndex(ci); cg.computeVertexNormals();
  const cm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.95, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); cm.receiveShadow = true; group.add(cm);

  // Boards along both sides where it stands up in the air
  if (look.boards) {
    const bp = [], bi = [], top = 0.8, H = [[12.7, 0.2], [12.7, top], [13.15, top], [13.15, -3.2]]; for (const [bit, sg] of [[1, -1], [2, 1]]) for (const [s, len] of runs(T, (i) => solid(i) && T.bridge[i] && kind(i, bit) === 'bank')) { const b0 = bp.length / 3; for (let k = 0; k < len; k++) { const i = (s + k) % n; for (const [o0, h] of H) { const o = (o0 + T.wide[i]) * sg; bp.push(T.x[i] + T.nx[i] * o, T.high(i, o) + h, T.z[i] + T.nz[i] * o); } } for (let k = 0; k < len - 1; k++) for (let c = 0; c < 3; c++) { const a = b0 + k * 4 + c, d = a + 4; bi.push(...(sg > 0 ? [a, a + 1, d, a + 1, d + 1, d] : [a, d, a + 1, a + 1, d, d + 1])); } }
    if (bi.length) { let bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg = bg.toNonIndexed(); bg.computeVertexNormals(); const m = new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: look.boards, roughness: 0.8, envMapIntensity: 0.35 })); m.castShadow = m.receiveShadow = true; group.add(m); }
  }
  return group;
}
