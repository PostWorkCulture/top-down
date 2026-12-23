import * as THREE from 'three';
import { sideGlass, topGlass } from './body.js';

// Paint, glass, lights, numbers and shut lines, drawn flat in car units and projected
// onto the body from five sides. Two pictures are kept in step: colour, and finish
// (red = roughness, green = metal, blue = glow). Glow on the tail end follows the brakes.
const css = (c) => (typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : c);
const code = (m) => `rgb(${m.map((v) => Math.round(v * 255)).join()})`;
export const GLASS = [0.04, 0, 0], PLASTIC = [0.55, 0, 0], COAT = [0.32, 0, 0], RAW = [0.45, 0.8, 0], CHROME = [0.14, 0.95, 0], LED = [0.3, 0, 1];
export const HEIGHT = 9.75; // of the whole sheet, 6 units wide
const small = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

export class Art {
  constructor(base, finish = COAT) {
    this.finish = finish; this.flip = [1, 1]; const px = small ? 84 : 128; this.px = [px, px / 2];
    this.cv = this.px.map((k) => Object.assign(document.createElement('canvas'), { width: 6 * k, height: HEIGHT * k })); this.g = this.cv.map((c) => c.getContext('2d'));
    this.g.forEach((g, i) => { g.lineJoin = 'round'; g.fillStyle = i ? code(finish) : css(base); g.fillRect(0, 0, 6 * px, HEIGHT * px); });
  }
  band(x, y, w, h, m, flip, fn) {
    this.g.forEach((g, i) => { const k = this.px[i]; g.save(); g.beginPath(); g.rect(x * k, y * k, w * k, h * k); g.clip(); g.setTransform(...m.map((v) => v * k)); });
    this.flip = flip; fn(this); this.g.forEach((g) => g.restore()); return this;
  }
  top(fn) { return this.band(0, 0, 6, 3, [1, 0, 0, 1, 3, 1.5], [1, 1], fn); } // x, z
  side(fn) { this.band(0, 3, 6, 2.25, [1, 0, 0, -1, 3, 5.25], [1, -1], fn); return this.band(0, 5.25, 6, 2.25, [1, 0, 0, -1, 3, 7.5], [-1, -1], fn); } // x, y
  front(fn) { return this.band(0, 7.5, 3, 2.25, [-1, 0, 0, -1, 1.5, 9.75], [-1, -1], fn); } // z, y
  rear(fn) { return this.band(3, 7.5, 3, 2.25, [1, 0, 0, -1, 4.5, 9.75], [1, -1], fn); }
  both(fn) { fn(1); fn(-1); return this; }
  paint(fn, c, m) { this.g.forEach((g, i) => { g.fillStyle = g.strokeStyle = i ? code(m || this.finish) : css(c); fn(g); }); return this; }
  poly(pts, c, m) { return this.paint((g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, c, m); }
  rect(x0, y0, x1, y1, c, m) { return this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, m); }
  line(pts, w, c, m) { return this.paint((g) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }, c, m); }
  disc(x, y, r, c, m) { return this.paint((g) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, c, m); }
  // Panel gap: a dark groove with a thin catch-light beside it.
  seam(...pts) { return this.line(pts.map(([x, y]) => [x + 0.011, y - 0.011]), 0.01, 'rgba(255,255,255,.3)').line(pts, 0.018, 0x020203, [0.9, 0, 0]); }
  text(s, x, y, size, c, { rot = 0, wide = 1 } = {}) {
    return this.paint((g) => { g.save(); g.translate(x, y); g.scale((this.flip[0] * size * wide) / 72, (this.flip[1] * size) / 72); g.rotate(rot); g.font = "italic 700 100px 'Barlow Condensed', Impact, sans-serif"; g.textAlign = 'center'; g.fillText(s, 0, 36); g.restore(); }, c);
  }
  mesh(x0, y0, x1, y1, step, w, c) { // grille: crossed bars
    const h = y1 - y0; return this.paint((g) => { g.save(); g.beginPath(); g.rect(Math.min(x0, x1), y0, Math.abs(x1 - x0), h); g.clip(); g.lineWidth = w; g.beginPath(); for (let v = x0 - h; v < x1; v += step) { g.moveTo(v, y0); g.lineTo(v + h, y1); g.moveTo(v, y1); g.lineTo(v + h, y0); } g.stroke(); g.restore(); }, c, PLASTIC);
  }
  // Racing number on a plain disc.
  number(s, x, y, r, disc, ink) { return this.disc(x, y, r, disc).text(s, x, y, r * (s.length > 1 ? 1.25 : 1.5), ink, { wide: s.length > 1 ? 1.05 : 1.2 }); }
  // Slanted stripes: warning tape, or vents.
  slashes(x0, x1, y0, y1, n, lean, c, m) { const w = (x1 - x0) / n; for (let k = 0; k < n; k++) { const a = x0 + k * w; this.poly([[a, y0], [a + w * 0.5, y0], [a + w * 0.5 + lean, y1], [a + lean, y1]], c, m); } return this; }
  teeth(x0, y0, x1, y1, n, h, c, m) { for (let k = 0; k < n; k++) { const p = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], a = p(k / n), b = p((k + 1) / n), o = p((k + 0.5) / n); this.poly([a, b, [o[0], o[1] - h]], c, m); } return this; }
  // Hot-rod flames licking back from x0 to x1, between the edges lo and hi.
  flames(x0, x1, lo, hi, n, colours, seed = 1) {
    const L = x1 - x0, h = (hi - lo) / n, rnd = (i) => { const v = Math.sin(i * 91.7 + seed * 37.3) * 4375.5; return v - Math.floor(v); };
    colours.forEach((c, k) => this.paint((g) => {
      const s = 1 - k * 0.2, pad = k * h * 0.13; g.beginPath(); g.moveTo(x0 - L * 0.3, lo + pad); g.lineTo(x0, lo + pad);
      for (let i = 0; i < n; i++) {
        const a = lo + i * h + pad, b = lo + (i + 1) * h - pad, tip = x0 + L * s * (0.62 + 0.38 * rnd(i)), dip = x0 + L * 0.18 * s * (0.4 + rnd(i + 20)), m = (a + b) / 2 + (rnd(i + 40) - 0.5) * h * 0.9;
        g.bezierCurveTo(x0 + L * 0.3 * s, a - h * 0.1, x0 + L * 0.42 * s, m + h * 0.42, tip, m); g.bezierCurveTo(x0 + L * 0.5 * s, m + h * 0.62, x0 + L * 0.34 * s, b + h * 0.06, dip, b);
        if (i < n - 1) g.quadraticCurveTo(dip - L * 0.05, b + pad, dip, b + pad * 2);
      }
      g.lineTo(x0 - L * 0.3, hi - pad); g.closePath(); g.fill();
    }, c));
    return this;
  }
  // Windows. screen, back and side are [rear x, front x].
  glaze(H, { screen, back, side = [], c = 0x06080b, pillar = 0.05 }) {
    this.side((g) => side.forEach(([a, b]) => g.poly(sideGlass(H, a, b), c, GLASS)));
    return this.top((g) => { for (const w of [screen, back]) if (w) g.poly(topGlass(H, ...w, pillar), c, GLASS); });
  }
  // Doors at xs, each [x, lean], and a bonnet [rear x, front x, half width at rear, at front].
  shuts(H, xs, hood) {
    this.side((g) => { for (const [x, k] of xs) g.seam([x, H.S(x) + 0.08], [x + k, H.B(x) * 0.7 + H.S(x) * 0.3], [x + k * 0.6, H.D(x) + 0.02]); });
    return this.top((g) => { if (hood) g.both((s) => g.seam([hood[0], s * hood[2]], [hood[1], s * hood[3]])).seam([hood[0], -hood[2]], [hood[0], hood[2]]); });
  }
  done() {
    return this.cv.map((cv, i) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = i ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; });
  }
}
