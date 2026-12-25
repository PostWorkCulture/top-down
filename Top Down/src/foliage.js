import * as THREE from 'three';
import { rng } from './noise.js';
import { leafTexture, flowerTexture } from './paint.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const WIND = `
  vec3 ip = instanceMatrix[3].xyz;
  float gust = sin(uTime * 1.7 + ip.x * .11 + ip.z * .07) * .6 + sin(uTime * 3.1 + ip.x * .37 + ip.z * .29) * .4;`;
// Two-sided leaves should be lit the same from both sides.
const noFlip = (s) => s.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));

/* ---------- Grass: thick curved blades with a lit edge ---------- */
export function tuftGeometry(blades) {
  const r = rng(12), p = [], n = [], u = [], side = [], idx = [], LV = [0, 0.38, 0.72];
  for (let b = 0; b < blades; b++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.62, x = Math.cos(a) * d, z = Math.sin(a) * d, big = r() < 0.18;
    const h = (big ? 1.25 : 0.85) + r() * 0.5, w = 0.055 + r() * 0.03, f = r() * 6.283, lean = (big ? 0.75 : 0.35) + r() * 0.45, la = a + (r() - 0.5) * 2;
    const at = (t) => [x + Math.cos(la) * lean * t * t, h * (t - 0.16 * t * t * lean), z + Math.sin(la) * lean * t * t], o = p.length / 3;
    for (const t of LV) for (const s of [-1, 1]) {
      const q = at(t), k = w * (1 - t * 0.45) * s;
      p.push(q[0] + Math.cos(f) * k, q[1], q[2] + Math.sin(f) * k); n.push(Math.cos(f) * s * 0.35 + Math.cos(la) * t * 0.3, 1, Math.sin(f) * s * 0.35 + Math.sin(la) * t * 0.3); u.push(t); side.push(s * 0.5 + 0.5);
    }
    p.push(...at(1)); n.push(Math.cos(la) * 0.3, 1, Math.sin(la) * 0.3); u.push(1); side.push(0.6);
    for (let k = 0; k < 2; k++) { const q = o + k * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    idx.push(o + 4, o + 5, o + 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(u, 1)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(idx);
  return g;
}

// c: root, middle, other middle, tip, other tip, deep tip, for grass that is not Island's
export function grassMaterial(noise, uniforms, c = [[0.022, 0.042, 0.006], [0.1, 0.19, 0.016], [0.19, 0.22, 0.022], [0.27, 0.38, 0.05], [0.47, 0.45, 0.09], [0.17, 0.33, 0.06]]) {
  const q = c.map((v) => `vec3(${v.map((n) => n.toFixed(3)).join(',')})`);
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime; s.uniforms.uNoise = { value: noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTip, aSide; uniform float uTime; uniform sampler2D uNoise; varying float vT, vS, vWave; varying vec2 vG;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${WIND}
        float wave = texture2D(uNoise, ip.xz * .011 - uTime * vec2(.035,.022)).r; // gusts roll across the field
        vT = aTip; vS = aSide; vG = ip.xz; vWave = smoothstep(.45, .7, wave);
        float push = (gust * .1 + vWave * .42) * aTip * aTip; transformed.x += push; transformed.z += push * .55; transformed.y -= push * .28;`);
    s.fragmentShader = noFlip(s.fragmentShader).replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying float vT, vS, vWave; varying vec2 vG;')
      .replace('#include <color_fragment>', `
        float n = texture2D(uNoise, vG * .012).r, n2 = texture2D(uNoise, vG * .19).g, n3 = texture2D(uNoise, vG * .045 + .3).r;
        vec3 root = ${q[0]}, mid = mix(${q[1]}, ${q[2]}, smoothstep(.36,.64,n));
        vec3 tip = mix(${q[3]}, ${q[4]}, smoothstep(.36,.64,n)); tip = mix(tip, ${q[5]}, smoothstep(.52,.68,n3) * .7);
        vec3 col = mix(mix(root, mid, smoothstep(0., .5, vT)), tip, smoothstep(.35, 1., vT)) * (.78 + n2 * .5);
        col += tip * smoothstep(.62, 1., vS) * vT * .38; col *= 1. - smoothstep(.4, 0., vS) * .28; col *= 1. + vWave * vT * .22;
        diffuseColor.rgb = col;`);
  };
  return m;
}

/* ---------- Foliage cards and limbs ---------- */
export class Mesh3 {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = []; this.w = []; this.idx = []; }
  vert(p, n, k, u, v, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(k[0], k[1], k[2]); this.uv.push(u, v); this.w.push(w); return this.p.length / 3 - 1; }
  card(base, dir, len, width, droop, center, bright = 1) {
    const side = dir.clone().cross(UP).normalize(), R = 4;
    for (let j = 0; j <= R; j++) for (let i = 0; i <= 2; i++) {
      const t = j / R, s = i - 1, q = base.clone().addScaledVector(dir, len * t).addScaledVector(UP, -droop * len * t * t).addScaledVector(side, s * width * 0.5).addScaledVector(UP, -Math.abs(s) * width * 0.16);
      const nn = q.clone().sub(center).normalize().addScaledVector(UP, 0.55).addScaledVector(side, s * 0.25).normalize(), k = bright * (0.62 + 0.5 * t);
      const o = this.vert(q, nn, [k, k, k], i / 2, t, 0.25 + t);
      if (j < R && i < 2) this.idx.push(o, o + 1, o + 3, o + 3, o + 1, o + 4);
    }
  }
  limb(pts, r1, r2) {
    const S = 7, rings = pts.map((p, i) => {
      const d = (pts[i + 1] || p).clone().sub(pts[i - 1] || pts[0]).normalize(), u = Math.abs(d.y) > 0.92 ? V(1, 0, 0) : d.clone().cross(UP).normalize(), v = d.clone().cross(u), R = r1 + (r2 - r1) * (i / (pts.length - 1));
      return Array.from({ length: S + 1 }, (_, k) => { const a = (k / S) * 6.283, n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)), b = 0.5 + 0.5 * Math.max(0, n.y) + (k % 2) * 0.16; return this.vert(p.clone().addScaledVector(n, R), n, [b, b * 0.94, b * 0.92], 0, 0, 0); });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < S; k++) this.idx.push(rings[i][k], rings[i][k + 1], rings[i + 1][k], rings[i + 1][k], rings[i][k + 1], rings[i + 1][k + 1]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.uv, 2], ['aTip', this.w, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    g.setIndex(this.idx); return g;
  }
}

function broadleaf(seed) {
  const L = new Mesh3(), W = new Mesh3(), r = rng(seed), J = (k) => (r() - 0.5) * k;
  const fork = V(J(0.7), 2.1 + r() * 0.5, J(0.7)), heart = V(fork.x, 2.4, fork.z);
  W.limb([V(0, -0.7, 0), V(J(0.3), 0.7, J(0.3)), fork], 0.5, 0.3);
  const N = 5;
  for (let b = 0; b < N; b++) {
    const a = (b / N) * 6.283 + J(0.5), knee = fork.clone().add(V(Math.cos(a) * 1.25, 0.95 + r() * 0.6, Math.sin(a) * 1.25));
    W.limb([fork.clone().addScaledVector(UP, -0.15), fork.clone().lerp(knee, 0.55).add(V(J(0.3), 0.2, J(0.3))), knee], 0.22, 0.14);
    for (const s of [-0.42, 0.42]) {
      const a2 = a + s + J(0.3), reach = 1.5 + r() * 0.75, end = knee.clone().add(V(Math.cos(a2) * reach, 0.5 + r() * 1.15, Math.sin(a2) * reach));
      W.limb([knee, knee.clone().lerp(end, 0.5).add(V(J(0.35), 0.15, J(0.35))), end], 0.13, 0.05);
      const from = knee.clone().lerp(end, 0.72);
      for (let k = 0; k < 6; k++) { const q = a2 + (k / 5 - 0.5) * 4.2 + J(0.3); L.card(k % 2 ? end : from, V(Math.cos(q), 0.38 + r() * 0.3, Math.sin(q)).normalize(), 2.15 + r() * 0.6, 2.3 + r() * 0.4, 0.55, heart, 0.9 + r() * 0.3); }
      L.card(end.clone().addScaledVector(UP, 0.05), V(Math.cos(a2) * 0.6, 0.9, Math.sin(a2) * 0.6).normalize(), 2.1, 2.4, 0.55, heart, 1.12);
    }
  }
  const top = fork.clone().add(V(J(0.4), 2.7, J(0.4))); W.limb([fork, fork.clone().lerp(top, 0.5).add(V(J(0.4), 0, J(0.4))), top], 0.2, 0.06);
  for (let k = 0; k < 8; k++) { const q = (k / 8) * 6.283 + J(0.4); L.card(top, V(Math.cos(q), 0.5 + (k % 2) * 0.35, Math.sin(q)).normalize(), 2.3 + r() * 0.4, 2.4, 0.6, heart, 1 + r() * 0.15); }
  return [L.geometry(), W.geometry()];
}
function pine(seed) {
  const L = new Mesh3(), W = new Mesh3(), r = rng(seed), H = 9.6, tiers = 10;
  W.limb([V(0, -0.7, 0), V(0.1, H * 0.45, 0), V(0, H * 0.95, 0)], 0.36, 0.05);
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), y = 1.7 + f * (H - 2.2), R = 3.1 * (1 - f) ** 0.8 + 0.55, F = Math.round(9 - f * 4), off = r() * 6.283;
    for (let k = 0; k < F; k++) {
      const a = off + (k / F) * 6.283 + (r() - 0.5) * 0.3, len = R * (0.85 + r() * 0.35);
      L.card(V(0, y + (r() - 0.5) * 0.35, 0), V(Math.cos(a), 0.12 + f * 0.45, Math.sin(a)).normalize(), len, len * 0.62 + 0.45, 0.42, V(0, y - 1.4, 0), 0.72 + f * 0.4 + r() * 0.12);
    }
  }
  for (let k = 0; k < 4; k++) L.card(V(0, H * 0.86, 0), V(Math.cos(k * 1.57) * 0.35, 1, Math.sin(k * 1.57) * 0.35).normalize(), 1.35, 0.7, 0.05, V(0, H * 0.6, 0), 1.15);
  return [L.geometry(), W.geometry()];
}
function bush(seed) {
  const L = new Mesh3(), r = rng(seed);
  for (let k = 0; k < 19; k++) {
    const q = r() * 6.283, d = Math.sqrt(r()) * 0.9, c = V(Math.cos(q) * d, 0, Math.sin(q) * d), a = q + (r() - 0.5) * 1.6;
    L.card(c, V(Math.cos(a), 0.65 + r() * 1.1, Math.sin(a)).normalize(), 1.7 + r() * 0.8, 1.15 + r() * 0.4, 0.6, V(0, -0.6, 0), 0.78 + r() * 0.35);
  }
  return [L.geometry(), null];
}
// One flat fir branch lying along +z, about 9.6 long, for building trees, wreaths and garlands out of
export function firBranch(uniforms) {
  const L = new Mesh3(), r = rng(12), H = 9.6;
  for (let k = 0; k < 4; k++) L.card(V(0, 0.12, k * 1.95), V(0, 0.06, 1).normalize(), 3.5, 2.5 - k * 0.3, 0.12, V(0, -2, k * 2 + 1), 0.8 + k * 0.12);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const f = k / 6, z = 0.5 + f * (H - 3.2), len = (3.3 * (1 - f) ** 0.75 + 0.9) * (0.9 + r() * 0.25); L.card(V(0, (r() - 0.5) * 0.3, z), V(s * (0.95 - f * 0.2), 0.08 + r() * 0.12, 0.62 + f * 0.35).normalize(), len, len * 0.55 + 0.7, 0.2, V(0, -2.2, z), 0.66 + f * 0.42 + r() * 0.14); }
  return { leaves: L.geometry(), mat: leafMaterial(leafTexture({ dark: [3, 48, 42], mid: [16, 104, 76], light: [84, 190, 128], seed: 14, needle: true }), uniforms) };
}
export function flowerGeometry() {
  const M = new Mesh3(), r = rng(5);
  for (let f = 0; f < 5; f++) {
    const c = V((r() - 0.5) * 1.7, 1.12 + r() * 0.5, (r() - 0.5) * 1.7), n = V((r() - 0.5) * 0.7, 1, 0.35 + (r() - 0.5) * 0.5).normalize(), u = n.clone().cross(V(0, 0, 1)).normalize(), v = u.clone().cross(n), R = 0.2 + r() * 0.1;
    const q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => M.vert(c.clone().addScaledVector(u, a * R).addScaledVector(v, b * R), n, [1, 1, 1], (a + 1) / 2, (b + 1) / 2, 0.8));
    M.idx.push(q[0], q[1], q[2], q[2], q[1], q[3]);
  }
  return M.geometry();
}

export function leafMaterial(map, uniforms) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTip; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${WIND}
        transformed.x += (gust * .09 + sin(uTime * 2.6 + position.z * 1.7 + position.y) * .06) * aTip; transformed.y += sin(uTime * 2.1 + position.x * 1.9 + ip.x) * .07 * aTip;`);
    // Sunlight glowing through thin leaves
    s.fragmentShader = noFlip(s.fragmentShader).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * .28;');
  };
  return m;
}

export function treeKinds(uniforms) {
  const tex = {
    teal: leafTexture({ dark: [8, 52, 62], mid: [30, 108, 106], light: [104, 190, 150], seed: 3 }),
    green: leafTexture({ dark: [10, 78, 24], mid: [50, 138, 44], light: [150, 208, 74], seed: 8 }),
    spruce: leafTexture({ dark: [3, 48, 42], mid: [16, 104, 76], light: [84, 190, 128], seed: 14, needle: true }),
  };
  const mat = Object.fromEntries(Object.entries(tex).map(([k, t]) => [k, leafMaterial(t, uniforms)]));
  const bark = (c) => new THREE.MeshLambertMaterial({ color: c, vertexColors: true }), red = bark(0x9a4030), brown = bark(0x8a5a3a);
  const K = (g, m, w) => ({ leaves: g[0], wood: g[1], mat: mat[m], bark: w });
  return {
    tealA: K(broadleaf(3), 'teal', red), tealB: K(broadleaf(8), 'teal', red), greenA: K(broadleaf(21), 'green', brown), greenB: K(broadleaf(34), 'green', brown),
    pineA: K(pine(4), 'spruce', red), pineB: K(pine(9), 'spruce', red), bush: K(bush(5), 'green'), bushT: K(bush(6), 'teal'),
  };
}
export const flowerMaterial = (uniforms) => leafMaterial(flowerTexture(), uniforms);
