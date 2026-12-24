// Shared by every map set on a table: the cloth, the floor far below, the fabric
// road with its walls of biscuits, open edges, side roads and spills.
import * as THREE from 'three';
import { CLOTH, locate, spillEdge } from './track.js';
import { dishY } from './wild.js';
import { runs, decal, arrowTexture } from './road.js';
import { scatter } from './nature.js';
import { shape, join, pill } from './shapes.js';
import { ADDS } from './light.js';
import { mirror } from './mirror.js';

const C = (h) => new THREE.Color(h), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Where things are: heights, distance to the nearest road, and what is in the way.
export class TableTop {
  constructor(T, map, blocks = []) {
    this.T = T; this.box = map.table || map.top; this.blocks = blocks; this.hash = new Map();
    for (let i = 0; i < T.total; i += 2) { const k = this.key(T.x[i], T.z[i]); if (!this.hash.has(k)) this.hash.set(k, []); this.hash.get(k).push(i); }
  }
  key(x, z) { return Math.floor(x / 20) * 1000 + Math.floor(z / 20); }
  // Distance from the edge of the nearest road (negative when on it)
  road(x, z) {
    const { T } = this; let best = 60;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const i of this.hash.get(this.key(x + a * 20, z + b * 20)) || []) best = Math.min(best, Math.hypot(T.x[i] - x, T.z[i] - z) - (i < T.n ? 12.5 + T.wide[i] : 6.5));
    return best;
  }
  on(x, z, pad = 0) { const [a, b, c, d] = this.box; return x > a + pad && x < c - pad && z > b + pad && z < d - pad; }
  height(x, z) { return Math.max(-200, this.T.lay(x, z)); }
  blocked(x, z, pad = 0) {
    return this.blocks.some((B) => { const dx = x - B.x, dz = z - B.z; if (B.r) return Math.hypot(dx, dz) < B.r + pad; const c = Math.cos(B.turn || 0), s = Math.sin(B.turn || 0); return Math.abs(dx * c - dz * s) < B.w / 2 + pad && Math.abs(dx * s + dz * c) < B.d / 2 + pad; });
  }
  free(x, z, r = 0) { return this.on(x, z, r + 1) && this.road(x, z) > r && !this.blocked(x, z, r); }
}

/* ---------- Cloth and floor ---------- */
// Gingham cloth: the top, and a skirt hanging over the edge in soft folds.
export function tableCloth([x0, z0, x1, z1], noise, { red = [0.36, 0.085, 0.075], white = [0.6, 0.54, 0.46], check = 9 } = {}) {
  const R = 9, pos = [], nor = [], uv = [], idx = [], ring = [], DROP = 52;
  for (const [cx, cz, a0] of [[x1 - R, z1 - R, 0], [x0 + R, z1 - R, 90], [x0 + R, z0 + R, 180], [x1 - R, z0 + R, 270]]) for (let k = 0; k <= 8; k++) { const a = ((a0 + (k * 90) / 8) * Math.PI) / 180; ring.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R, Math.cos(a), Math.sin(a)]); }
  // Even steps round the edge
  const loop = []; let run = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 2.6)); for (let k = 0; k < n; k++) { const f = k / n; loop.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, p[3] + (q[3] - p[3]) * f, run + l * f]); } run += l; });
  const N = loop.length, rows = [[0, 0, 0], [0.8, -0.25, 0.8], [1.6, -1, 1.8], [2, -2.4, 3.2], ...Array.from({ length: 12 }, (_, k) => [2, -2.4 - ((k + 1) / 12) * DROP, 3.2 + ((k + 1) / 12) * DROP])];
  rows.forEach(([out, y, far], r) => loop.forEach(([x, z, nx, nz, s], i) => {
    const d = Math.min(1, Math.max(0, -y / DROP)), fold = (Math.sin((s / run) * Math.PI * 2 * 58) * 2.4 + Math.sin((s / run) * Math.PI * 2 * 23 + 1) * 2.1) * d ** 0.7 + d * 3, o = out + fold;
    pos.push(x + nx * o, CLOTH + y, z + nz * o); uv.push(x + nx * far, z + nz * far); nor.push(0, 1, 0);
    if (r) { const a = (r - 1) * N + i, b = (r - 1) * N + ((i + 1) % N), c = r * N + i, e = r * N + ((i + 1) % N); idx.push(a, b, c, b, e, c); }
  }));
  const mid = pos.length / 3; pos.push((x0 + x1) / 2, CLOTH, (z0 + z1) / 2); uv.push((x0 + x1) / 2, (z0 + z1) / 2); nor.push(0, 1, 0);
  for (let i = 0; i < N; i++) idx.push(mid, (i + 1) % N, i);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.93, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise }; s.uniforms.uRed = { value: new THREE.Vector3(...red) }; s.uniforms.uWhite = { value: new THREE.Vector3(...white) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv; vWp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vC; varying vec3 vWp; uniform sampler2D uNoise; uniform vec3 uRed, uWhite; float gH;
      float band(float x) { float w = fwidth(x) * .7 + .012, f = abs(fract(x) - .5); return smoothstep(.25 - w, .25 + w, f); }`)
      .replace('#include <color_fragment>', `
        vec2 q = vC / ${(check * 2).toFixed(1)}; float a = band(q.x), b = band(q.y);
        // Half-dyed squares show the weave: one thread red, one white.
        float px = max(fwidth(vC.x), fwidth(vC.y)), show = smoothstep(.24, .05, px);
        float twill = smoothstep(.3, .7, abs(fract((vC.x + vC.y) * 1.9) - .5) * 2.);
        float amount = mix((a + b) * .5, a * (1. - twill) + b * twill, show * .55);
        vec4 n1 = texture2D(uNoise, vC * .011), n2 = texture2D(uNoise, vC * .06), n3 = texture2D(uNoise, vC * vec2(.9, .22)), n4 = texture2D(uNoise, vC * vec2(.22, .9));
        vec3 col = mix(uWhite, uRed, amount * .94);
        float thread = mix(1., .8 + (n3.g + n4.g) * .2, show); col *= thread * (.9 + n1.r * .2);
        // Creases from being folded in the drawer
        vec2 fold = abs(fract(vC / vec2(125.5, 94.) + .5) - .5) * vec2(125.5, 94.);
        gH = n2.r * .9 + n1.b * 1.3 + (n3.g + n4.g) * .035 * show + exp(-fold.x * fold.x * .5) * .22 + exp(-fold.y * fold.y * .5) * .22;
        // Shade in the folds of the skirt
        col *= mix(1., .55, smoothstep(-3., -40., vWp.y));
        diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a2 = cross(dy, normal), b2 = cross(normal, dx); float det = dot(dx, a2); normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * a2 + dFdy(gH) * b2)); }`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

// The kitchen floor, far enough down to be out of focus.
export function kitchenFloor([x0, z0, x1, z1], noise, y = -118) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uNoise: { value: noise }, uBox: { value: new THREE.Vector4((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2) } },
    vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uNoise; uniform vec4 uBox; varying vec2 vP;
      float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
      void main(){
        float row = vP.y / 34., id = floor(row), f = abs(fract(row) - .5), bx = vP.x / 190. + h(id) * 5., bd = floor(bx), g = abs(fract(bx) - .5);
        float tone = h(id * 7. + bd), gr = texture2D(uNoise, vP * vec2(.0016, .012) + tone).r;
        vec3 c = mix(vec3(.17,.082,.036), vec3(.36,.2,.095), tone * .55 + gr * .55);
        c *= 1. - .5 * smoothstep(.4, .5, f) - .3 * smoothstep(.482, .5, g);
        // Sun from the window, soft shade under the table
        vec2 w = abs(fract(vP / vec2(170., 130.) + .2) - .5); c *= mix(vec3(2.1,1.75,1.3), vec3(.72,.75,.85), smoothstep(.3, .44, max(w.x, w.y)));
        vec2 d = abs(vP - uBox.xy) - uBox.zw; float out_ = length(max(d, 0.)) + min(max(d.x, d.y), 0.);
        c *= mix(.12, 1., smoothstep(-30., 95., out_)); gl_FragColor = vec4(c, 1.); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1300).rotateX(-Math.PI / 2), m); mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); return mesh;
}

/* ---------- Road ---------- */
// How far down the side of the road goes: to the table, or just the thickness of the cloth where it hangs in the air.
function footOf(T, i, o) { const deep = T.fill?.[i] ? 60 : 2.6; if (!T.map.table) { const x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o, U = T.under(x, z, T.y[i] + 1.4); return U && T.y[i] - U.y < deep ? U.y : T.y[i] - 1.7; } const [a, b, c, d] = T.map.table, x = T.x[i] + T.nx[i] * o, z = T.z[i] + T.nz[i] * o; return T.y[i] > -1.5 && x > a && x < c && z > b && z < d ? CLOTH : T.y[i] - 1.7; }

// Strips along the road between two edges, each [offset, height] or [offset, height, true]
// for a height above the ground instead of the road. Either can be a function of the sample.
export class Loft {
  constructor(T) { this.T = T; this.p = []; this.n = []; this.c = []; this.uv = []; this.idx = []; }
  at(i, [o, h, fixed]) { const T = this.T; o = typeof o === 'function' ? o(i) : o; h = typeof h === 'function' ? h(i) : h; return [T.x[i] + T.nx[i] * o, fixed ? h : T.y[i] + h + T.lean[i] * o, T.z[i] + T.nz[i] * o, this.plain(i, o)]; }
  plain(i, o) { const w = this.T.wide[i], a = Math.abs(o); return !w ? o : a >= 7 + w ? o - Math.sign(o) * w : (o * 7) / (7 + w); } // the pattern as if the road were its usual width, so the edges keep their stitching
  add(from, len, A, B, color) {
    const T = this.T, main = from < T.n;
    for (let k = 0; k <= len; k++) {
      const i = main ? (from + k) % T.n : from + k, a = this.at(i, A), b = this.at(i, B), base = this.p.length / 3;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], sx = T.tx[i], sy = T.slope[i], sz = T.tz[i];
      let nx = uy * sz - uz * sy, ny = uz * sx - ux * sz, nz = ux * sy - uy * sx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (const [q, e] of [[a, 0], [b, 1]]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.uv.push(k, q[3]); const c = color(i, k, e); this.c.push(c.r, c.g, c.b); }
      if (k < len) this.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  cap(i, w, col) { // closes the end of the road at a jump
    const T = this.T; for (const flip of [0, 1]) { const base = this.p.length / 3, s = flip ? -1 : 1; for (const [o, h] of [[-w, null], [w, null], [-w, 0], [w, 0]]) { this.p.push(T.x[i] + T.nx[i] * o, h === null ? footOf(T, i, o) : T.y[i], T.z[i] + T.nz[i] * o); this.n.push(T.tx[i] * s, 0, T.tz[i] * s); this.uv.push(0, o); this.c.push(col.r, col.g, col.b); } this.idx.push(...(flip ? [base, base + 2, base + 1, base + 1, base + 2, base + 3] : [base, base + 1, base + 2, base + 2, base + 1, base + 3])); }
  }
  mesh(mat, cast = true) {
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.idx);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = cast; return m;
  }
}

const ORANGE = C(0xff8a14), CREAM = C(0xe9e1cd), INK = C(0x0c0d12);

// A dark woven runner with cream stitching.
function runnerMaterial(noise, P) {
  const v = (a) => `vec3(${a.map((n) => n.toFixed(4)).join(',')})`;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = uv; vWp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vR; varying vec3 vWp; uniform sampler2D uNoise; float gR, gH;
      float dash(float x, float period, float on) { float w = fwidth(x) / period + .01, f = fract(x / period); return smoothstep(0., w, f) * smoothstep(on + w, on, f); }
      float line(float x, float at, float half_) { float w = fwidth(x) * .8 + .02; return smoothstep(half_ + w, half_ - w * .3, abs(x - at)); }`)
      .replace('#include <color_fragment>', `
        float L = vR.y, al = abs(L), satin = vColor.b, open_ = L < 0. ? vColor.r : vColor.g;
        float px = max(fwidth(vR.x), fwidth(vR.y)), show = smoothstep(.5, .1, px);
        vec4 a = texture2D(uNoise, vWp.xz * .02), b = texture2D(uNoise, vWp.xz * .11), t1 = texture2D(uNoise, vR * vec2(.05, .8)), t2 = texture2D(uNoise, vR * vec2(.8, .05));
        float weave = (t1.g + t2.g) * .5, rib = sin(vR.x * 5.2) * .5 + .5;
        vec3 cloth_ = mix(${v(P.dark)}, ${v(P.light)}, smoothstep(.25, .75, mix(.5, weave, .4 + show * .6) * .7 + a.r * .35));
        cloth_ *= mix(1., .88 + rib * .2, show);
        gH = weave * .1 * show + rib * .03 * show;
        // Stitching and hem
        float st = ${P.chalk ? 'line(al, 9.1, .3) * smoothstep(.2, .5, b.r + weave * .35)' : 'line(al, 8.75, .17) * dash(vR.x, 2.7, .66)'}, hem = ${P.chalk ? '0.' : 'line(al, 9.55, .2)'}, mid = line(L, 0., .2) * dash(vR.x, 11., .42) * .5;
        vec3 thread = ${v(P.stitch)} * (.8 + weave * .4);
        cloth_ = mix(cloth_, thread, clamp(max(st, hem) * (1. - open_) + mid, 0., 1.) * (1. - satin)); gH += (st + hem) * .12 * (1. - satin);
        // Satin ribbon: glossy, with a woven edge
        vec3 rb = ${v(P.ribbon)} * (.86 + a.r * .28) * mix(1., .9 + .2 * t2.g, show); rb = mix(rb, ${v(P.stitch)}, line(al, 4.15, .16) * dash(vR.x, 1.6, .6) * .9);
        cloth_ = mix(cloth_, rb, satin); gR = mix(.88, .42 + a.r * .2, satin);
        diffuseColor.rgb = cloth_;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', '{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a2 = cross(dy, normal), b2 = cross(normal, dx); float det = dot(dx, a2); normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * a2 + dFdy(gH) * b2)); }');
  };
  return m;
}

export const RUNNER = { dark: [0.0085, 0.0155, 0.036], light: [0.026, 0.044, 0.088], stitch: [0.74, 0.68, 0.54], ribbon: [0.62, 0.33, 0.03] };

function drape(T, D, from, dir, top, paint) {
  const n = T.n, W = 12.6, M = 20, y = (x, z) => dishY(D, Math.min(D.r, Math.hypot(x - D.x, z - D.z)));
  const patch = (L, k0, k1, rows, up, col) => {
    const base = L.p.length / 3; for (let r = 0; r <= rows; r++) for (let c = 0; c <= M; c++) {
      const k = k0 + ((k1 - k0) * r) / rows, a = Math.floor(k), f = k - a, i = (from + dir * a + n) % n, j = (from + dir * (a + 1) + n) % n, o = -W + (2 * W * c) / M, x = (T.x[i] + T.nx[i] * o) * (1 - f) + (T.x[j] + T.nx[j] * o) * f, z = (T.z[i] + T.nz[i] * o) * (1 - f) + (T.z[j] + T.nz[j] * o) * f, h = Math.max(y(x, z), k < 0 ? T.y[i] : -99);
      const nx = y(x - 0.5, z) - y(x + 0.5, z), nz = y(x, z - 0.5) - y(x, z + 0.5), l = Math.hypot(nx, 1, nz); L.p.push(x, h + up, z); L.n.push(nx / l, 1 / l, nz / l); L.uv.push(k, o); L.c.push(...col);
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < M; c++) { const a = base + r * (M + 1) + c, b = a + 1, d = a + M + 1, e = d + 1; L.idx.push(...(dir > 0 ? [a, b, d, d, b, e] : [a, d, b, b, d, e])); }
  };
  patch(top, -1, 9, 10, 0.09, [0, 0, 0]); patch(paint, 7.6, 8.2, 1, 0.13, CREAM.toArray());
}

// The sides of the road, with a thin line every few units of height so you can see how high it stands
function sideMaterial(P) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMapIntensity: 0.3 }), line = P.stitch.map((v) => (v * 0.3).toFixed(3));
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y; vUp = abs(normal.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; varying float vUp;').replace('#include <color_fragment>', `#include <color_fragment>
      float hq = vHigh / 3.5, hw = fwidth(hq), hl = smoothstep(hw + .035, hw * .3 + .02, abs(fract(hq + .5) - .5)) * step(.5, hq) * (1. - smoothstep(.12, .3, hw)) * (1. - step(.5, vUp));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${line}), hl * .55);`);
  };
  m.customProgramCacheKey = () => `side${line}`; return m;
}

// How high the main road is at a place beside where a side road leaves or joins it, or null if it isn't under the main road there
export function mainAt(T, B, x, z) {
  const n = T.n; let best = 3, y = null; for (const [c, dir] of [[B.from, 1], [B.to, -1]]) for (let k = -6; k < 75; k++) { const j = (c + dir * k + n) % n, dx = x - T.x[j], dz = z - T.z[j], along = dx * T.tx[j] + dz * T.tz[j]; if (Math.abs(along) < best && Math.abs(dx * T.nx[j] + dz * T.nz[j]) < 12.5 && !T.gap[j]) { best = Math.abs(along); y = T.y[j] + T.slope[j] * along; } }
  return y;
}

// walls: draws whatever stands along the edges
export function tableRoad(T, noise, kit, palette = RUNNER, walls = biscuitWalls) {
  const group = new THREE.Group(), top = new Loft(T), paint = new Loft(T), sides = new Loft(T), n = T.n, bitOf = (s) => (s > 0 ? 2 : 1);
  const solid = (i) => !T.gap[i] && !T.wild[i], foot = (o) => (i) => footOf(T, i, typeof o === 'function' ? o(i) : o); // no road on open ground
  // Half-width each side: room for the biscuits, or a bare edge where you can fall off.
  const wide = [1, 2].map((bit) => { const raw = Array.from({ length: n }, (_, i) => (T.drop[i] & bit ? 9.85 : 12.6)), out = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = -5; k <= 5; k++) s += raw[(i + k + n) % n]; out[i] = s / 11 + T.wide[i]; } return out; });
  const wL = (i) => -wide[0][i], wR = (i) => wide[1][i], K = new THREE.Color(), side = new THREE.Color(...palette.light.map((v) => v * 1.5 + 0.014)), low = side.clone().multiplyScalar(0.7), wood = (i, k, e) => (e ? low : side); // its sides are the colour of the road, darker towards the foot
  for (const [s, len] of runs(T, solid)) {
    const L = len === n ? n : len - 1;
    const tone = (i) => K.setRGB(T.cut[i] & 1 ? 1 : 0, T.cut[i] & 2 ? 1 : 0, 0), inL = (i) => -7 - T.wide[i], inR = (i) => 7 + T.wide[i];
    if (!T.wide.some(Boolean)) top.add(s, L, [wL, 0], [wR, 0], tone); else for (const [a, b] of [[wL, inL], [inL, inR], [inR, wR]]) top.add(s, L, [a, 0], [b, 0], tone);
    sides.add(s, L, [wR, 0], [wR, foot(wR), true], wood); sides.add(s, L, [wL, foot(wL), true], [wL, 0], wood);
    if (len < n) { if (!T.wild[(s - 1 + n) % n]) sides.cap(s, 12.4, low); if (!T.wild[(s + L + 1) % n]) sides.cap((s + L) % n, 12.4, low); }
  }
  // Underneath, where the road hangs in the air
  for (const [s, len] of runs(T, (i) => solid(i) && T.y[i] < -0.8)) sides.add(s, len - 1, [wR, foot(wR), true], [wL, foot(wL), true], wood);
  // The runner drapes a little way over the rim of each dish.
  for (let i = 0; i < n; i++) for (const dir of [1, -1]) { const D = T.dishAt(T.x[i], T.z[i]); if (D && T.wild[i] && !T.wild[(i - dir + n) % n] && !T.gap[(i - dir + n) % n]) drape(T, D, i, dir, top, paint); }
  // Side roads made of the same cloth. They sit a touch lower, and tuck in under the main road where they meet.
  const tuck = (B, o) => (i) => {
    const w = o(i), m = mainAt(T, B, T.x[i] + T.nx[i] * w, T.z[i] + T.nz[i] * w); let h = -0.05; if (m !== null) h = Math.min(h, m - T.y[i] - 0.24);
    return h;
  };
  const steel = [];
  for (const B of T.branches) {
    const R = T.map.routes[B.id]; if (R.look === 'knife') { steel.push(B); continue; } if (R.look && R.look !== 'ribbon') continue; // a scene draws the others itself
    for (const [s, len] of runs(T, (i) => solid(i) && T.path[i] === B.id, true)) {
      const half = (bit) => (i) => (bit === 1 ? -1 : 1) * (T.drop[i] & bit || T.cut[i] & bit ? 4.95 : 7.6);
      const a = tuck(B, half(1)), b = tuck(B, half(2)), at = [half(1), () => -3, () => 0, () => 3, half(2)]; for (let q = 0; q < 4; q++) top.add(s, len - 1, [at[q], tuck(B, at[q])], [at[q + 1], tuck(B, at[q + 1])], () => K.setRGB(0, 0, 1)); sides.add(s, len - 1, [half(2), b], [half(2), CLOTH, true], wood); sides.add(s, len - 1, [half(1), CLOTH, true], [half(1), a], wood);
    }
  }
  // Orange means danger: dashes along open edges and bars at every jump.
  const dashes = (i, k) => (Math.floor(k / 3) % 2 ? (i < n ? ORANGE : INK) : CREAM);
  for (const [bit, s] of [[1, -1], [2, 1]]) for (const [a, len] of runs(T, (i) => T.drop[i] & bit && solid(i) && !(T.cut[i] & bit), true)) {
    if (a >= n && (/knife|none/.test(T.map.routes[T.path[a]].look) || T.map.routes[T.path[a]].dash === false)) continue;
    const o = a < n ? [9.05, 9.8] : [4.05, 4.92], h = a < n ? 0.04 : -0.01; if (s > 0) paint.add(a, len - 1, [o[0], h], [o[1], h], dashes); else paint.add(a, len - 1, [-o[1], h], [-o[0], h], dashes);
  }
  for (const J of T.jumps) { if (J.lip >= n && T.map.routes[T.path[J.lip]].look === 'none') continue; const w = J.lip < n ? 7.4 : 4.2; for (const [at, dir] of [[J.lip, -1], [J.land, 1]]) if (!T.wild[at]) for (const [a, b] of [[0, 3], [6, 9]]) { const st = dir < 0 ? at - b : at + a; paint.add(J.lip < n ? (st + n) % n : st, b - a, [-w, 0.045], [w, 0.045], () => ORANGE); } }
  // Start line
  for (let r = 0; r < 5; r++) for (let c = 0; c < 16; c++) paint.add(1 + r, 1, [-9.2 + c * 1.15, 0.045], [-8.05 + c * 1.15, 0.045], () => ((r + c) % 2 ? CREAM : INK));
  for (let k = 0; k < 9; k++) { const i = n - 5 - Math.floor(k / 2) * 7 - (k % 2) * 3 + 3, m = k % 2 ? 3.6 : -3.6; paint.add(i, 1, [m - 1.7, 0.045], [m + 1.7, 0.045], () => CREAM); }

  const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  group.add(top.mesh(runnerMaterial(noise, palette)), sides.mesh(sideMaterial(palette)), paint.mesh(flat, false));
  for (const B of steel) group.add(...knife(T, B, kit));
  for (const m of T.marks) if (m.kind === 'arrow') group.add(decal(T, m.at, 9, 6, arrowTexture()));
  walls(T, kit, group);
  return group;
}

// Two giant table knives, blade to blade, propped up on stacks of cookies.
function knife(T, B, kit) {
  const out = [], len = B.len, parts = [], loft = { p: [], n: [], c: [], s: [], idx: [] };
  const lip = T.jumps.find((J) => T.path[J.lip] === B.id), a = lip ? lip.lip - B.start : len / 2, b = lip ? lip.land - B.start : len / 2;
  const tuck = Array.from({ length: len }, (_, k) => { const i = B.start + k; let d = 1e9; for (let q = -6; q < 80; q++) for (const m of [B.from + q, B.to - q]) { const j = (m + T.n) % T.n; d = Math.min(d, Math.hypot(T.x[j] - T.x[i], T.z[j] - T.z[i])); } return 0.45 * (1 - smooth(10, 17.5, d)); });
  const section = [[-4.9, -0.32], [-4.35, -0.06], [4.35, -0.06], [4.9, -0.32], [4.9, -0.8], [4.2, -1.15], [-4.2, -1.15], [-4.9, -0.8], [-4.9, -0.32]], steelC = C(0xc9ced6), bone = C(0xeadfc4), dark = C(0x53575f);
  for (const [s, e, dir] of [[0, a, 1], [b, len - 1, -1]]) {
    const tip = dir > 0 ? e : s;
    for (let q = 0; q < section.length - 1; q++) for (let k = s; k <= e; k++) {
      const i = B.start + k, d = Math.abs(k - tip), round = Math.min(1, 0.72 + 0.28 * Math.sqrt(Math.min(1, d / 5))), g0 = Math.min(118, (e - s) * 0.52), end = dir > 0 ? k - s : e - k, grip = end < g0, collar = Math.abs(end - g0) < 1.6;
      const A = section[q], D = section[q + 1], base = loft.p.length / 3;
      const ux = (D[0] - A[0]) * T.nx[i], uy = D[1] - A[1], uz = (D[0] - A[0]) * T.nz[i], tx = T.tx[i], ty = T.slope[i], tz = T.tz[i]; let nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx; const l = Math.hypot(nx, ny, nz) || 1;
      for (const [o, h] of [A, D]) { const w = o * round; loft.p.push(T.x[i] + T.nx[i] * w, T.y[i] + h - tuck[k], T.z[i] + T.nz[i] * w); loft.n.push(nx / l, ny / l, nz / l); (collar ? dark : grip ? bone : steelC).toArray(loft.c, loft.c.length); loft.s.push(0, grip && !collar ? 0 : 0.7, grip && !collar ? 3 : 7, grip && !collar ? 0.35 : 0.5); }
      if (k < e) loft.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
    for (const f of [0.2, 0.32, 0.44].map((q) => Math.round(q * (e - s)))) { const k = dir > 0 ? s + f : e - f, i = B.start + k; if (!T.cut[i]) parts.push(shape(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 18), { c: 0xb98a3a, m: 0.9, r: 0.3 }, T.x[i], T.y[i] - 0.02, T.z[i])); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(loft.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(loft.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(loft.c, 3)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(loft.s, 4)); g.setIndex(loft.idx);
  // Cookies underneath
  const chip = (x, y, z) => (Math.sin(x * 2.1 + z * 1.3) + Math.sin(z * 2.4 - x) > 1.25 ? 0x2c150b : 0xc98a45);
  for (let k = 26; k < len - 20; k += 27) {
    const i = B.start + k; if (T.gap[i] || T.y[i] < 1.4 || Math.abs(k - a) < 5 || Math.abs(k - b) < 5) continue; const top = T.y[i] - 1.15 - CLOTH, count = Math.max(1, Math.round(top / 1.5)), h = top / count;
    for (let q = 0; q < count; q++) { const g2 = new THREE.CylinderGeometry(5.3, 5.5, h * 0.94, 26, 1); const wob = Math.sin(k + q * 5) * 0.5; parts.push(shape(g2, { c: chip, r: 0.85, g: 'crumb' }, T.x[i] + wob, CLOTH + h * (q + 0.5), T.z[i] - wob)); }
  }
  for (const geo of [g, join(parts)]) { const m = new THREE.Mesh(geo, kit); m.castShadow = m.receiveShadow = true; out.push(m); }
  return out;
}

// Walls: chocolate fingers and shortbread on the straights, candy sticks round the bends.
function biscuitWalls(T, kit, group) {
  const lists = { choc: [], short: [], candy: [], crayon: [] }, LEN = 7.1, R = 0.98, WAX = [0xe0202a, 0xe0202a, 0x2c6fb0, 0x2c6fb0, 0x2c6fb0].map(C); let count = 0;
  for (const [bit, s] of [[1, -1], [2, 1]]) for (const [a, len] of runs(T, (i) => !T.gap[i] && !T.wild[i] && T.edge[i] !== 'drop' && !(T.cut[i] & bit) && !(T.drop[i] & bit), true)) {
    const o = (a < T.n ? 11.45 : 6.45) * s; let from = null, last = null, gone = 0;
    for (let k = 0; k < len; k++) {
      const i = a < T.n ? (a + k) % T.n : a + k, e = o + T.wide[i] * s, p = [T.x[i] + T.nx[i] * e, T.high(i, e), T.z[i] + T.nz[i] * e, i]; if (last) gone += Math.hypot(p[0] - last[0], p[2] - last[2]); last = p; if (!from) { from = p; continue; }
      if (gone < LEN) continue;
      const dx = p[0] - from[0], dy = p[1] - from[1], dz = p[2] - from[2], l = Math.hypot(dx, dz), mid = from[3], bend = Math.abs(T.k[mid]) > 0.0105;
      const air = p[1] < -1.5; lists[air ? 'crayon' : bend ? 'candy' : 'short'].push({ c: air ? WAX[2] : undefined, x: (p[0] + from[0]) / 2, y: (p[1] + from[1]) / 2 + R - 0.08, z: (p[2] + from[2]) / 2, r: -Math.atan2(dz, dx), rz: Math.atan2(dy, l), s: 1, sx: (l - 0.22) / LEN });
      from = p; gone = 0;
    }
  }
  const finger = (look) => shape(pill(R, LEN - R * 2, 14).rotateZ(Math.PI / 2), look);
  const twist = (x, y, z) => (((Math.atan2(z, y) / (Math.PI * 2) + x * 0.34) % 1) + 1) % 1 < 0.42 ? 0xe0202a : 0xf6efe2;
  const candy = shape(new THREE.CapsuleGeometry(R, LEN - R * 2, 6, 20, 26).rotateZ(Math.PI / 2), { c: twist, r: 0.22 });
  for (const [k, geo] of [['choc', finger({ c: (x) => (x > 2.15 ? 0xd9a45e : 0x4a2413), r: 0.42, g: 'glaze' })], ['short', finger({ c: 0xe2b06a, r: 0.85, g: 'crumb' })], ['candy', candy], ['crayon', shape(new THREE.CylinderGeometry(R, R, LEN - 0.3, 16, 14).rotateZ(Math.PI / 2), { c: (x) => (Math.abs(x) > 2.9 ? 0xffffff : Math.abs(x) > 2.5 ? 0x33363d : 0xe8e4da), r: 0.55 })]]) if (lists[k].length) scatter(group, geo, kit, lists[k], { cell: 80, cast: true });
}

/* ---------- Spills ---------- */
const LIQUID = { ink: { c: [0.006, 0.02, 0.09], r: 0.08 }, oil: { c: [0.008, 0.007, 0.01], r: 0.05 }, glue: { c: [0.6, 0.63, 0.66], r: 0.12 }, sauce: { c: [0.05, 0.012, 0.003], r: 0.06 }, paint: { c: [0.02, 0.2, 0.62], r: 0.18 }, chalk: { c: [0.07, 0.24, 0.55], r: 0.95 }, milk: { c: [0.86, 0.84, 0.78], r: 0.16 }, syrup: { c: [0.2, 0.05, 0.002], r: 0.07 }, jam: { c: [0.32, 0.006, 0.02], r: 0.06 } };
export function spills(T, noise, uniforms) {
  const group = new THREE.Group();
  for (const S of T.spills) {
    const A = 128, RINGS = 22, p = [], t = [], idx = []; let hint = 0, bd = 1e9; for (let i = 0; i < T.total; i++) { const d = Math.hypot(T.x[i] - S.x, T.z[i] - S.z); if (d < bd) { bd = d; hint = i; } }
    const ground = (x, z) => { const i = locate(T, x, z, hint, 45); if (i >= T.n) return T.y[i] + T.slope[i] * ((x - T.x[i]) * T.tx[i] + (z - T.z[i]) * T.tz[i]) - 0.02; if (T.wild[i]) return Math.max(-999, T.lay(x, z)); const lat = Math.abs((x - T.x[i]) * T.nx[i] + (z - T.z[i]) * T.nz[i]); return CLOTH + (T.y[i] - CLOTH) * smooth(13.4, 12.2, lat); };
    for (let r = 0; r <= RINGS; r++) for (let a = 0; a < A; a++) {
      const f = r / RINGS, ang = (a / A) * Math.PI * 2, k = f * spillEdge(S, ang), x = S.x + Math.cos(ang) * S.rx * k, z = S.z + Math.sin(ang) * S.rz * k;
      p.push(x, ground(x, z) + 0.1, z); t.push(f, ang); if (r) { const o = (r - 1) * A, q = r * A, b = (a + 1) % A; idx.push(o + a, o + b, q + a, o + b, q + b, q + a); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(idx); g.computeVertexNormals();
    const L = LIQUID[S.look || S.surf], m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...L.c), roughness: L.r, envMapIntensity: 1.1, transparent: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uNoise = { value: noise }; s.uniforms.uTime = uniforms.uTime; s.uniforms.uSize = { value: Math.min(S.rx, S.rz) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vT; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = uv; vWp = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vT; varying vec3 vWp; uniform sampler2D uNoise; uniform float uTime, uSize;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float inn = (1. - vT.x) * uSize, rim = smoothstep(1.5, 0., inn); vec4 wn = texture2D(uNoise, vWp.xz * .035 + uTime * .004);
          ${S.surf === 'chalk' ? 'float dust = texture2D(uNoise, vWp.xz * .16).r * .6 + texture2D(uNoise, vWp.xz * .5).g * .4; diffuseColor.rgb *= .7 + dust * .7;' : S.surf === 'milk' ? 'diffuseColor.rgb *= mix(vec3(1.), vec3(.82,.86,.95), rim * .7);' : 'diffuseColor.rgb = mix(diffuseColor.rgb * (1.1 + wn.r * .5), ' + (S.look === 'jam' ? 'vec3(.5,.012,.05)' : 'vec3(.56,.21,.015)') + ', rim * .8);'}
          diffuseColor.a = ${S.surf === 'chalk' ? 'smoothstep(0., .5, (1. - vT.x) * 2.6 + dust - .75) * .92; //' : ''} smoothstep(0., .22, inn) * ${S.surf === 'milk' ? '1.' : 'mix(.94, .8, rim)'};`)
        .replace('#include <normal_fragment_maps>', S.surf === 'chalk' ? '' : `
          { vec2 e = vec2(.6, 0.); vec4 q = texture2D(uNoise, vWp.xz * .035 + uTime * .004), qx = texture2D(uNoise, (vWp.xz + e.xy) * .035 + uTime * .004), qz = texture2D(uNoise, (vWp.xz + e.yx) * .035 + uTime * .004);
            vec3 bulge = vec3(cos(vT.y), 0., sin(vT.y)) * smoothstep(1.7, 0., (1. - vT.x) * uSize) * 1.1; normal = normalize(normal + (viewMatrix * vec4(bulge - vec3(qx.r - q.r, 0., qz.r - q.r) * 1.6, 0.)).xyz); }`);
    };
    if (L.r < 0.1) mirror(m); // ink, oil, sauce, syrup, jam: the dark, shiny ones show what stands by them
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; group.add(mesh);
  }
  return group;
}

// Dust drifting through the sunbeams, always around the camera.
export function dustMotes(uniforms, focus, count = 170) {
  const p = Float32Array.from({ length: count * 3 }, () => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, ...ADDS, uniforms: { uTime: uniforms.uTime, uFocus: { value: focus } },
    vertexShader: `uniform float uTime; uniform vec3 uFocus; varying float vA; void main(){
      vec3 s = vec3(130., 30., 110.), q = position * s + vec3(uTime * 1.1, sin(uTime * .4 + position.x * 40.) * 2., uTime * .7); q = mod(q - uFocus * vec3(1.,0.,1.), s) - s * .5; q.y += 17.;
      vec4 v = viewMatrix * vec4(q + uFocus, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 260. / -v.z * (.5 + position.y); vA = (.5 + .5 * sin(uTime * .9 + position.z * 50.)) * smoothstep(.5, .4, abs(q.x) / s.x) * .32; }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.,.86,.6) * vA * smoothstep(1., 0., d), 1.); }',
  }));
  m.frustumCulled = false; m.renderOrder = 6; return m;
}
