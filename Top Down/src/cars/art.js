import * as THREE from 'three';
import { sideGlass, topGlass } from './body.js';

// Paint, glass, lights, numbers and shut lines, drawn flat in car units and projected
// onto the body from five sides. Two pictures are kept in step: colour, and finish
// (red = roughness, green = metal, blue = glow). Glow on the tail end follows the brakes.
const css = (c) => (typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : c);
const code = (m) => `rgb(${m.map((v) => Math.round(v * 255)).join()})`;
export const GLASS = [0.04, 0, 0], PLASTIC = [0.55, 0, 0], COAT = [0.32, 0, 0], RAW = [0.45, 0.8, 0], CHROME = [0.14, 0.95, 0], LED = [0.3, 0, 1], CARBON = [0.4, 0.25, 0], GOLD = [0.2, 0.95, 0];
export const HEIGHT = 9.75; // of the whole sheet, 6 units wide
const small = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const bounds = (P) => { const X = P.map((p) => p[0]), Y = P.map((p) => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };

export class Art {
  // `base` is the height the side and end pictures start from: tall trucks sit above the usual 2.25.
  constructor(colour, finish = COAT, base = 0) {
    this.finish = finish; this.base = base; this.flip = [1, 1]; const px = small ? 84 : 128; this.px = [px, px / 2];
    this.cv = this.px.map((k) => Object.assign(document.createElement('canvas'), { width: 6 * k, height: HEIGHT * k })); this.g = this.cv.map((c) => c.getContext('2d'));
    this.g.forEach((g, i) => { g.lineJoin = g.lineCap = 'round'; g.fillStyle = i ? code(finish) : css(colour); g.fillRect(0, 0, 6 * px, HEIGHT * px); });
  }
  band(x, y, w, h, m, flip, fn) {
    this.g.forEach((g, i) => { const k = this.px[i]; g.save(); g.beginPath(); g.rect(x * k, y * k, w * k, h * k); g.clip(); g.setTransform(...m.map((v) => v * k)); });
    this.flip = flip; fn(this); this.g.forEach((g) => g.restore()); return this;
  }
  top(fn) { return this.band(0, 0, 6, 3, [1, 0, 0, 1, 3, 1.5], [1, 1], fn); } // x, z
  side(fn) { const b = this.base; this.band(0, 3, 6, 2.25, [1, 0, 0, -1, 3, 5.25 + b], [1, -1], fn); return this.band(0, 5.25, 6, 2.25, [1, 0, 0, -1, 3, 7.5 + b], [-1, -1], fn); } // x, y
  front(fn) { return this.band(0, 7.5, 3, 2.25, [-1, 0, 0, -1, 1.5, 9.75 + this.base], [-1, -1], fn); } // z, y
  rear(fn) { return this.band(3, 7.5, 3, 2.25, [1, 0, 0, -1, 4.5, 9.75 + this.base], [1, -1], fn); }
  both(fn) { fn(1); fn(-1); return this; }
  paint(fn, c, m) { this.g.forEach((g, i) => { g.fillStyle = g.strokeStyle = i ? code(m || this.finish) : css(c); fn(g); }); return this; }
  poly(pts, c, m) { return this.paint((g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, c, m); }
  rect(x0, y0, x1, y1, c, m) { return this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, m); }
  line(pts, w, c, m) { return this.paint((g) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }, c, m); }
  disc(x, y, r, c, m) { return this.paint((g) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, c, m); }
  hoop(x, y, r, w, c, m) { return this.paint((g) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }, c, m); }
  // A closed shape with rounded corners, through the points.
  blob(pts, c, m, n = 48) { return this.poly(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5).getPoints(n).map((p) => [p.x, p.y]), c, m); }
  // Paint that fades from one colour to another between x0 and x1.
  fade(x0, x1, c0, c1) { const g = this.g[0], k = g.createLinearGradient(x0, 0, x1, 0); k.addColorStop(0, css(c0)); k.addColorStop(1, css(c1)); g.fillStyle = k; g.fillRect(-3, -3, 6, 9); return this; }
  // Draws only inside the outline given.
  within(pts, fn) { this.g.forEach((g) => { g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); }); fn(this); this.g.forEach((g) => g.restore()); return this; }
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
  teeth(x0, y0, x1, y1, n, h, c, m) { for (let k = 0; k < n; k++) { const p = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], a = p(k / n), b = p((k + 0.5) / n), o = p((k + 1) / n); this.poly([a, o, [b[0], b[1] - h]], c, m); } return this; }
  // Windows, with a streak of sky across each. screen, back and side are [rear x, front x];
  // cage shows the bars of a roll cage through the glass.
  glaze(H, { screen, back, side = [], c = 0x06080b, pillar = 0.05, cage = false }) {
    const sky = 'rgba(160,200,255,.13)', bar = 'rgba(200,206,216,.34)';
    this.side((g) => side.forEach(([a, b]) => {
      const P = sideGlass(H, a, b); if (P.length < 3) return; const [x0, y0, x1, y1] = bounds(P), m = (x0 + x1) / 2;
      g.poly(P, c, GLASS).within(P, () => { if (cage) g.line([[x0 - 0.1, y0], [m + 0.12, y1]], 0.045, bar, GLASS).line([[m + 0.12, y0], [m + 0.12, y1]], 0.045, bar, GLASS); g.poly([[m + 0.34, y1], [m + 0.52, y1], [m + 0.2, y0], [m + 0.02, y0]], sky, GLASS).rect(x0, (y0 + y1) / 2 + 0.03, x1, y1, 'rgba(160,200,255,.07)', GLASS); });
    }));
    return this.top((g) => [screen, back].forEach((w, i) => {
      if (!w) return; const P = topGlass(H, ...w, pillar), [x0, , x1] = bounds(P), l = x1 - x0;
      g.poly(P, c, GLASS).within(P, () => { if (cage && !i) g.both((s) => g.line([[x0, s * 0.5], [x1, s * 0.1]], 0.04, bar, GLASS)); g.poly([[x0, 0.06], [x0, 0.3], [x1, -0.3], [x1, -0.54]], sky, GLASS).poly([[x0, 0.42], [x0, 0.5], [x1, -0.1], [x1, -0.18]], sky, GLASS).rect(x0 + l * 0.6, -2, x1, 2, 'rgba(160,200,255,.06)', GLASS); });
    }));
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
