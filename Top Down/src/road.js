import * as THREE from 'three';
import { rng } from './noise.js';
import { FIELD } from './sim.js';
import { dirtRoad } from './dirt.js';
import { tight } from './bmx.js';

const C = (hex) => new THREE.Color(hex), V3 = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(',')})`;
const RED = C(0xe0202a), WHITE = C(0xd9d6cf), LINE = C(0xb4b4b2), CAP = C(0x929396), DARK = C(0x4b4d53), SIDE = C(0x74767c), SEAM = C(0x111114), ORANGE = C(0xffa02e);

// Collects strips that run along the track between two cross-section points.
class Strips {
  constructor(T) { this.T = T; this.p = []; this.nrm = []; this.c = []; this.uv = []; this.idx = []; this.dust = []; }
  point(i, o, h) { const T = this.T; if (Math.abs(o) > 7.25) o += Math.sign(o) * T.wide[i]; /* the edges move out where the road is wider */ return [T.x[i] + T.nx[i] * o, T.y[i] + h + T.lean[i] * o, T.z[i] + T.nz[i] * o]; }
  add(from, len, o1, h1, o2, h2, color, uv) {
    const T = this.T;
    // Each point gets the outward normal of the cross-section, tilted with the slope.
    for (let k = 0; k < len; k++) {
      const i = from >= T.n ? from + k : (from + k) % T.n, j = from >= T.n ? i + 1 : (i + 1) % T.n, base = this.p.length / 3;
      for (const [q, o, h] of [[i, o1, h1], [i, o2, h2], [j, o1, h1], [j, o2, h2]]) {
        this.p.push(...this.point(q, o, h));
        const s = T.slope[q], rise = h2 - h1 + T.lean[q] * (o2 - o1), l = Math.hypot(o2 - o1, rise) || 1, a = -rise / l, b = (o2 - o1) / l;
        this.nrm.push(T.nx[q] * a - T.tx[q] * s * b, b, T.nz[q] * a - T.tz[q] * s * b);
        const col = color(q, k, o === o1 && h === h1 ? 0 : 1), l2 = this.lit ? this.lit(q) : 1; this.c.push(col.r * l2, col.g * l2, col.b * l2);
        if (uv) uv(this.uv, q === i ? k : k + 1, o); else this.uv.push(q === i ? k : k + 1, o);
      }
      this.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  quad(a, b, c, d, col) {
    const base = this.p.length / 3, n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    for (const q of [a, b, c, d]) { this.p.push(...q); this.nrm.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.uv.push(0, 0); }
    this.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// Continuous stretches where test(i) stays true. Returns [start, length].
// With `sides` the side roads are included too.
export function runs(T, test, sides = false) {
  const out = []; let start = 0;
  if (sides) for (const B of T.branches) for (let k = 0; k < B.len; k++) { if (!test(B.start + k)) continue; let len = 0; while (k + len < B.len && test(B.start + k + len)) len++; out.push([B.start + k, len]); k += len; }
  while (start < T.n && test(start)) start++;
  if (start === T.n) return test(0) ? [...out, [0, T.n]] : out;
  for (let k = 0; k < T.n;) {
    const i = (start + k) % T.n;
    if (!test(i)) { k++; continue; }
    let len = 0;
    while (k + len < T.n && test((i + len) % T.n)) len++;
    out.push([i, len]); k += len;
  }
  return out;
}

// How light each bit of road is, 0.5 being level road: slopes facing the sun and the tops of hills are lighter, slopes facing away and hollows darker.
// Real light alone hardly shows on dark road from up here, so this is stronger than it would be, but only half as strong on jumps, which should hardly stand out.
// Whoops and rolls are too short for any of that to show, so their tops are simply light and their hollows dark. sun: which way the light comes from, x and z
export function hillLight(T, sun = [-0.77, -0.64]) {
  return Array.from({ length: T.total }, (_, i) => { if (T.rolls?.[i]) return 0.5 + (((T.rolls[i] - 1) % 101) / 100 - 0.5) * (tight(T.rolls[i]) ? 0.7 : 0.55); let s = 0, w = 0, jump = 0; for (let k = -6; k <= 6; k++) { const q = T.next(i, k); jump += T.lump[q] ? 1 / 13 : 0; if (T.gap[q] || T.wild[q]) continue; s += T.slope[q]; w++; } s /= w || 1; const a = T.next(i, -10), b = T.next(i, 10), top = T.gap[a] || T.gap[b] || T.wild[a] || T.wild[b] ? 0 : T.slope[a] - T.slope[b];
    return Math.min(1, Math.max(0, 0.5 + (top * 0.55 - s * (T.tx[i] * sun[0] + T.tz[i] * sun[1]) * 1.5) * (1 - 0.55 * jump))); });
}

// sun: which way the light comes from, x and z. style: { kerb: [one, two], bar, edge, wall: [foot, top], cap, road: [dark, light], dust, line, planks, panels }, to look different from Island circuit.
// planks: how wide a plank is, for a road of planks laid across it: 'all' of it, or only where it is up in the air (`on: 'bridge'`). panels: the same with big metal plates
export function buildRoad(T, noise, terrain, sun = [-0.77, -0.64], style = {}) {
  if (T.map.dirt) return dirtRoad(T, noise, { sun, foot: (i) => T.y[i] - 3.2, air: (i) => T.bridge[i] });
  const [K1, K2] = style.kerb ? style.kerb.map(C) : [RED, WHITE], BAR = C(style.bar || 0x8d8a84), TOP = style.cap ? C(style.cap) : CAP, OUTER = style.side ? C(style.side) : SIDE, EDGE = style.line ? C(style.line) : LINE, SOLID = !!style.solid; // solid: the kerb is one colour, not stripes
  const group = new THREE.Group();
  const tar = (i) => T.surf[i] === 'tarmac' && !T.gap[i] && !T.wild[i];
  const road = new Strips(T), trim = new Strips(T), paint = new Strips(T);
  const flat = (c) => () => c;
  const stripe = (_, k) => (!SOLID && Math.floor(k / 3) % 2 ? K1 : K2);
  const grad = (lo, hi) => (_, k, e) => (e ? hi : lo);
  const [LOW, HIGH] = (style.wall || [0x222328, 0x5d5f67]).map(C), FOOT = style.side ? OUTER.clone().multiplyScalar(0.45) : C(0x3f4147);
  const laid = style.planks || style.panels, shade = hillLight(T, sun).map((v, i) => new THREE.Color(v, laid && (laid.on !== 'bridge' || T.bridge[i]) ? 1 : 0, 0)), plain = (i) => shade[i]; trim.lit = paint.lit = (i) => 1 + (shade[i].r - 0.5) * (shade[i].r > 0.5 ? 0.9 : 1.3);

  for (const [s, len] of runs(T, tar)) {
    const L = len - 1;
    const lipEnd = T.gap[(s + len) % T.n], lipStart = T.gap[(s - 1 + T.n) % T.n];
    road.add(s, L, -7.6, 0, 7.6, 0, plain);
    for (const side of [-1, 1]) {
      const S = (a, l, o1, h1, o2, h2, c) => (side > 0 ? trim.add(a, l, o1, h1, o2, h2, c) : trim.add(a, l, -o2, h2, -o1, h1, (i, k, e) => c(i, k, 1 - e)));
      S(s, L, 7.3, 0.03, 7.65, 0.035, flat(EDGE));
      for (const [a, l] of runs(T, (i) => tar(i) && T.edge[i] === 'wall' && !((T.cut[i] | T.free[i]) & (side > 0 ? 2 : 1))).filter(([q]) => (q - s + T.n) % T.n < len)) {
        const LL = Math.min(l, L - ((a - s + T.n) % T.n));
        // Kerbs stop short of the jump ramps, walls carry on.
        const ka = lipStart ? 12 : 0, atStart = a === s, kb = lipEnd && ((a - s + T.n) % T.n) + LL >= L ? 14 : 0, k0 = (a + (atStart ? ka : 0)) % T.n, kl = LL - (atStart ? ka : 0) - kb;
        if (side > 0) road.add(k0, kl, 7.6, 0, 8.4, 0.01, plain); else road.add(k0, kl, -8.4, 0.01, -7.6, 0, plain);
        S(k0, kl, 8.4, 0.02, 8.55, 0.03, flat(SEAM));
        S(k0, kl, 8.55, 0.04, 9.75, 0.26, stripe);
        if (atStart && ka) S(a, ka, 7.65, 0.01, 9.75, 0.01, flat(SEAM));
        if (kb) S((a + LL - kb) % T.n, kb, 7.65, 0.01, 9.75, 0.01, flat(SEAM));
        S(a, LL, 9.75, 0.2, 10.2, 0.2, flat(TOP));
        S(a, LL, 10.2, 0.2, 10.35, 1.55, grad(LOW, HIGH));
        S(a, LL, 10.35, 1.55, 11.05, 1.55, flat(TOP));
        S(a, LL, 11.05, 1.55, 11.05, -3.2, grad(OUTER, FOOT));
        for (const e of [a % T.n, (a + LL) % T.n]) { // close the wall ends
          const q = [trim.point(e, 9.75 * side, -1), trim.point(e, 11.05 * side, -1), trim.point(e, 10.3 * side, 1.55), trim.point(e, 11.05 * side, 1.55)];
          trim.quad(q[0], q[1], q[2], q[3], OUTER); trim.quad(q[1], q[0], q[3], q[2], OUTER);
        }
      }
      for (const [a, l] of runs(T, (i) => tar(i) && T.edge[i] === 'tyres' && !((T.cut[i] | T.free[i]) & (side > 0 ? 2 : 1))).filter(([q]) => (q - s + T.n) % T.n < len))
        S(a, Math.min(l, L - ((a - s + T.n) % T.n)), 7.65, 0.0, 9.6, -0.3, flat(SEAM));
    }
    // Tarmac apron where a side road leaves or joins
    for (const side of [-1, 1]) for (const [a, l] of runs(T, (i) => tar(i) && T.cut[i] & (side > 0 ? 2 : 1)).filter(([q]) => (q - s + T.n) % T.n < len)) {
      const g = plain;
      if (side > 0) { road.add(a, l, 7.6, -0.02, 11.4, -0.05, g); trim.add(a, l, 11.4, -0.05, 11.4, -3.2, flat(SIDE)); } else { road.add(a, l, -11.4, -0.05, -7.6, -0.02, g); trim.add(a, l, -11.4, -3.2, -11.4, -0.05, flat(SIDE)); }
    }
    // Underside of bridges
    for (const [a, l] of runs(T, (i) => tar(i) && T.bridge[i]).filter(([q]) => (q - s + T.n) % T.n < len))
      trim.add(a, Math.min(l, L - ((a - s + T.n) % T.n)), 11.05, -3.2, -11.05, -3.2, flat(DARK));
    // Faint take-off and landing bars, plus the ramp face
    for (const [on, at, dir] of [[lipEnd, s + L, -1], [lipStart, s, 1]]) if (on) {
      for (const [a, b] of [[0, 3], [6, 9]]) {
        const st = dir < 0 ? at - b : at + a;
        paint.add((st + T.n) % T.n, b - a, -7.2, 0.04, 7.2, 0.04, flat(BAR));
      }
      const e = at % T.n, q = [trim.point(e, -10.2, -4), trim.point(e, 10.2, -4), trim.point(e, -10.2, 0), trim.point(e, 10.2, 0)];
      trim.quad(q[0], q[1], q[2], q[3], SEAM); trim.quad(q[1], q[0], q[3], q[2], SEAM);
    }
  }

  // Start line: chequers and grid slots
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) if ((r + c) % 2) paint.add(1 + r, 1, -7.2 + c * 1.03, 0.045, -6.17 + c * 1.03, 0.045, flat(WHITE));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) if (!((r + c) % 2)) paint.add(1 + r, 1, -7.2 + c * 1.03, 0.045, -6.17 + c * 1.03, 0.045, flat(SEAM));
  for (let slot = 0; slot < FIELD; slot++) {
    const i = T.n - 5 - Math.floor(slot / 2) * 7 - (slot % 2) * 3 + 3, m = slot % 2 ? 3.6 : -3.6;
    paint.add(i, 1, m - 1.7, 0.045, m + 1.7, 0.045, flat(LINE));
  }

  const asphalt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.35 });
  asphalt.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = uv; vWp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec2 vR; varying vec3 vWp; float gR;')
      .replace('#include <color_fragment>', `
        float grain = texture2D(uNoise, vWp.xz * .55).g, blot = texture2D(uNoise, vWp.xz * .021).r, mid = texture2D(uNoise, vWp.xz * .09).r;
        vec3 col = mix(${V3(style.road?.[0] || [0.0105, 0.0108, 0.0125])}, ${V3(style.road?.[1] || [0.026, 0.0265, 0.029])}, smoothstep(.3,.7, blot * .6 + mid * .4)) * (.62 + grain * .76);
        // A little dust along the edges
        col += ${V3(style.dust || [0.02, 0.018, 0.015])} * smoothstep(5.4, 7.6, abs(vR.y) + (mid - .5) * 3.);
        float cr = texture2D(uNoise, vWp.xz * .024).b; col *= mix(.4, 1., smoothstep(.0, .035, cr));
        float hill = (vColor.r - .5) * 2.; col = col * exp(hill * ${style.road ? '1.1' : '2.4'}) + ${V3(style.road ? style.road[1].map((v) => v * 0.8 + 0.03) : [0.105, 0.098, 0.086])} * max(hill, 0.) * (.7 + grain * .6);
        gR = .7 + grain * .16;
        ${style.planks ? PLANKS(style.planks) : ''}${style.panels ? PANELS(style.panels) : ''}
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;');
  };
  const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.4 });
  trimMat.onBeforeCompile = (sh) => { // a little unevenness, so the kerbs look like concrete
    sh.uniforms.uNoise = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec3 vWp;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat sc = texture2D(uNoise, vWp.xz * .05 + vWp.y * .1).r, sg = texture2D(uNoise, vWp.xz * .42 + vWp.y * .3).g, ss = texture2D(uNoise, vWp.xz * vec2(.13,.17)).b; diffuseColor.rgb *= mix(.84, 1.04, smoothstep(.34, .54, sc)) * (.87 + .24 * sg) * mix(.7, 1., smoothstep(.0, .09, ss));');
  };
  const paintMat = trimMat.clone(); paintMat.onBeforeCompile = trimMat.onBeforeCompile;
  Object.assign(paintMat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [st, m, cast] of [[road, asphalt, true], [trim, trimMat, true], [paint, paintMat, false]]) {
    const mesh = new THREE.Mesh(st.geometry(), m);
    mesh.receiveShadow = true; mesh.castShadow = cast; group.add(mesh);
  }

  for (const m of T.marks) group.add(decal(T, m.at, 9, 6, arrowTexture()));
  return group;
}

// Laid across the road, one after another: vR.x counts along the road, vR.y across it. Each has its own shade, and there is a dark gap between two
const PLANKS = ({ size = 1.6, c = [[0.2, 0.12, 0.06], [0.4, 0.26, 0.14]] }) => `if (vColor.g > .5) { float at = vR.x / ${size.toFixed(2)}, id = floor(at), f = fract(at), one = texture2D(uNoise, vec2(id * .1373, id * .0711)).g, far = smoothstep(.06, .4, fwidth(at));
          float grainy = texture2D(uNoise, vec2(vR.y * .02 + id * .371, vR.x * .23)).r, worn = texture2D(uNoise, vWp.xz * .035).r;
          vec3 w = mix(${V3(c[0])}, ${V3(c[1])}, clamp(one * .75 + grainy * .5 - .1 + (worn - .5) * .5, 0., 1.)); w *= mix(mix(.3, 1., smoothstep(0., .1, f) * smoothstep(1., .9, f)), .88, far) * (.86 + grain * .28);
          w *= 1. - .3 * smoothstep(.35, .1, abs(abs(vR.y) - 6.6)) * smoothstep(.36, .3, abs(f - .5)) * step(.45, grain); // a nail or two near the ends
          col = w * exp(hill * .55); gR = .74 + grain * .16; }`;
const PANELS = ({ size = 9, c = [[0.05, 0.055, 0.066], [0.085, 0.092, 0.108]], line = [0.02, 0.022, 0.027] }) => `if (vColor.g > .5) { vec2 at = vec2(vR.x / ${size.toFixed(2)}, vR.y / 5.07 + .5), id = floor(at), f = abs(fract(at) - .5) * vec2(${size.toFixed(2)}, 5.07); float one = texture2D(uNoise, id * vec2(.137, .271)).g, gap = min(${(size / 2).toFixed(2)} - f.x, 2.535 - f.y);
          vec3 w = mix(${V3(c[0])}, ${V3(c[1])}, clamp(one * .8 + (mid - .5) * .8 + .1, 0., 1.)) * (.9 + grain * .2); w = mix(${V3(line)}, w, smoothstep(.05, .16, gap)); col = w * exp(hill * .6); gR = .5 + mid * .2 + grain * .1; }`;

// A texture laid along the road. The top of the image points forwards.
export function decal(T, from, len, width, tex) {
  const s = new Strips(T);
  s.add(from, len, -width / 2, 0.05, width / 2, 0.05, () => WHITE, (uv, k, o) => uv.push(o / width + 0.5, k / len));
  const m = new THREE.Mesh(s.geometry(), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false }));
  m.receiveShadow = true;
  return m;
}
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function arrowTexture() {
  return canvas(256, 384, (g) => {
    g.fillStyle = '#f2f0ea'; g.beginPath();
    for (const [x, y] of [[128, 10], [240, 170], [170, 170], [170, 374], [86, 374], [86, 170], [16, 170]]) g.lineTo(x, y);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    const r = rng(4); for (let i = 0; i < 260; i++) { g.globalAlpha = r() * 0.6; g.fillRect(r() * 256, r() * 384, r() * 12, r() * 5); }
  });
}
