import * as THREE from 'three';

export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Value noise, optionally repeating every `p` cells. Range 0..1.
function vnoise(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const m = p ? (v) => ((v % p) + p) % p : (v) => v;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(m(xi), m(yi), s), b = hash(m(xi + 1), m(yi), s);
  const c = hash(m(xi), m(yi + 1), s), d = hash(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4, p = 0, s = 1) {
  let sum = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) {
    sum += vnoise(x, y, p, s + i) * amp; tot += amp;
    x *= 2; y *= 2; p *= 2; amp *= 0.5;
  }
  return sum / tot;
}

// Slopes of the crumple (RG) and cloud (BA) channels, for bump lighting.
export function makeSlopeTexture(tex) {
  const { data, width: n } = tex.image, out = new Uint8Array(n * n * 4);
  const at = (x, y, c) => data[(((y + n) % n) * n + ((x + n) % n)) * 4 + c];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [c, o, k] of [[2, 0, (3.4 * n) / 256], [0, 2, (5 * n) / 256]]) {
    const i = (y * n + x) * 4 + o;
    out[i] = Math.max(0, Math.min(255, 128 + (at(x + 1, y, c) - at(x - 1, y, c)) * k));
    out[i + 1] = Math.max(0, Math.min(255, 128 + (at(x, y + 1, c) - at(x, y - 1, c)) * k));
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Sharp folds in many directions that fade in and out, like crushed paper.
const FOLDS = [[2, 1, 1], [-1, 3, 0.9], [3, -2, 0.8], [4, 3, 0.6], [-5, 2, 0.55], [1, 6, 0.5], [7, -3, 0.4], [6, 5, 0.36], [-4, 9, 0.32], [11, 2, 0.26], [-9, 8, 0.22], [5, 13, 0.18], [15, -6, 0.15]];
function crumple(u, v) {
  const wx = u + (fbm(u * 4, v * 4, 3, 4, 81) - 0.5) * 0.2, wy = v + (fbm(u * 4, v * 4, 3, 4, 82) - 0.5) * 0.2;
  let h = 0, tot = 0;
  FOLDS.forEach(([m, n, a], k) => {
    const f = wx * m + wy * n + k * 0.37, tri = Math.abs((f - Math.floor(f)) * 2 - 1), on = 0.25 + 0.75 * smooth(0.4, 0.6, vnoise(u * 6 + k, v * 6, 6, 100 + k));
    h += a * on * tri; tot += a * 0.5;
  });
  return Math.min(1, h / tot * 0.8);
}

// One repeating texture shared by every shader:
// R soft clouds, G fine grain, B crumpled rock, A water caustics.
export function noiseData(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const C = 7, pts = [];
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) pts.push([x + hash(x, y, 91), y + hash(x, y, 57)]);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, o = (y * size + x) * 4;
    data[o] = fbm(u * 5, v * 5, 5, 5, 3) * 255;
    data[o + 1] = fbm(u * 48, v * 48, 2, 48, 11) * 255;
    data[o + 2] = crumple(u, v) * 255;
    const wx = u * C + (fbm(u * 4, v * 4, 2, 4, 71) - 0.5) * 0.9, wy = v * C + (fbm(u * 4, v * 4, 2, 4, 72) - 0.5) * 0.9;
    let d1 = 9, d2 = 9;
    const cx = Math.floor(wx), cy = Math.floor(wy);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const gx = cx + i, gy = cy + j, q = pts[(((gy % C) + C) % C) * C + (((gx % C) + C) % C)];
      const px = q[0] + Math.floor(gx / C) * C, py = q[1] + Math.floor(gy / C) * C;
      const d = Math.hypot(px - wx, py - wy);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    data[o + 3] = Math.pow(Math.max(0, 1 - (d2 - d1) * 2.6), 2.2) * 255;
  }
  return data;
}
export function makeNoiseTexture(size = 256, data = noiseData(size)) { // data: worked out before, to save doing it again
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}
