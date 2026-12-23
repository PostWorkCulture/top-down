import * as THREE from 'three';
import { rng } from './noise.js';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')},${a})`;

// Canvas to texture, bleeding colour into the clear areas so cut-out edges
// never pick up a dark fringe.
function cutout(size, draw, fill) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g, size);
  const src = g.getImageData(0, 0, size, size).data, out = new Uint8Array(src.length);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, o = ((size - 1 - y) * size + x) * 4, a = src[i + 3];
    for (let k = 0; k < 3; k++) out[o + k] = a > 8 ? src[i + k] : fill[k];
    out[o + 3] = a;
  }
  const t = new THREE.DataTexture(out, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// One painted spray of foliage. The stem is at the bottom, tips at the top.
export function leafTexture({ dark, mid, light, seed, fingers = 15, needle = false }) {
  return cutout(512, (g, S) => {
    const r = rng(seed);
    const leaf = (x, y, a, len, w, c0, c1) => {
      const bend = (r() - 0.5) * 0.5, tx = x + Math.cos(a + bend) * len, ty = y + Math.sin(a + bend) * len;
      const nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = x + Math.cos(a) * len * 0.5, my = y + Math.sin(a) * len * 0.5;
      const gr = g.createLinearGradient(x, y, tx, ty); gr.addColorStop(0, css(c0)); gr.addColorStop(0.45, css(mix(c0, c1, 0.42))); gr.addColorStop(1, css(c1));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(mx + nx, my + ny, tx, ty); g.quadraticCurveTo(mx - nx, my - ny, x, y); g.fill();
      // Painted highlight along one edge, shadow along the other
      g.lineWidth = Math.max(1, w * 0.16); g.strokeStyle = css(mix(c1, [255, 255, 210], 0.22), 0.5); g.beginPath(); g.moveTo(mx + nx * 0.42, my + ny * 0.42); g.quadraticCurveTo(mx + nx * 0.4, my + ny * 0.4, tx, ty); g.stroke();
      g.strokeStyle = css(mix(c0, [0, 0, 0], 0.45), 0.55); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx - nx * 0.5, my - ny * 0.5, tx, ty); g.stroke();
    };
    for (let layer = 0; layer < 3; layer++) {
      const L = layer / 2, base = mix(dark, mid, L * 0.55), tip = mix(mid, light, L);
      for (let i = 0; i < fingers; i++) {
        const t = i / (fingers - 1), y = S * (0.95 - t * 0.66), spread = Math.sin(Math.min(1, t * 0.85 + 0.2) * Math.PI) ** 0.6;
        for (const s of [-1, 1]) {
          const a = -Math.PI / 2 + s * (1.28 - t * 0.95 + (r() - 0.5) * 0.3), len = S * (needle ? 0.33 : 0.36) * (0.55 + spread * 0.62) * (0.82 + r() * 0.3) * (1 - L * 0.16);
          leaf(S / 2 + (r() - 0.5) * 10, y + (r() - 0.5) * 14, a, len, S * (needle ? 0.02 : 0.036) * (0.8 + r() * 0.5), base, mix(tip, light, r() * 0.35));
          if (needle || r() < 0.6) leaf(S / 2 + s * len * 0.34 * Math.abs(Math.cos(a)), y + Math.sin(a) * len * 0.34, a - s * 0.5, len * 0.52, S * (needle ? 0.014 : 0.026), base, tip);
        }
      }
      leaf(S / 2, S * 0.4, -Math.PI / 2, S * 0.35, S * 0.03, base, tip);
    }
  }, mid);
}

// White petals so each patch can be tinted. The eye stays yellow.
export function flowerTexture() {
  return cutout(128, (g, S) => {
    const c = S / 2;
    for (const [n, R, w, shade] of [[7, 0.43, 0.21, 205], [7, 0.36, 0.19, 250]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + (shade > 220 ? 0.45 : 0), x = c + Math.cos(a) * S * R * 0.56, y = c + Math.sin(a) * S * R * 0.56;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${shade},${shade},${shade})`; g.beginPath(); g.ellipse(0, 0, S * R * 0.52, S * w * 0.62, 0, 0, 7); g.fill(); g.restore();
    }
    const e = g.createRadialGradient(c - 4, c - 4, 1, c, c, S * 0.13); e.addColorStop(0, '#ffe66b'); e.addColorStop(1, '#d98a12');
    g.fillStyle = e; g.beginPath(); g.arc(c, c, S * 0.12, 0, 7); g.fill();
  }, [235, 235, 235]);
}
