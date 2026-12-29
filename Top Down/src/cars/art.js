import * as THREE from 'three';
import { sideGlass } from './body.js';
import { lerp, range } from './kit.js';

// Paint, lights, numbers and shut lines, drawn flat in car units and projected onto the body
// from five sides. Three pictures are kept in step: colour, finish (red = roughness,
// green = metal, blue = glow) and relief (grey = level with the panel, darker = pressed in,
// lighter = standing out). Glow on the tail end follows the brakes.
const css = (c) => (typeof c === 'number' ? `#${c.toString(16).padStart(6, '0')}` : c);
const code = (m) => `rgb(${m.map((v) => Math.round(v * 255)).join()})`;
export const GLASS = [0.04, 0, 0], PLASTIC = [0.55, 0, 0], COAT = [0.32, 0, 0], RAW = [0.45, 0.8, 0], CHROME = [0.14, 0.95, 0], LED = [0.3, 0, 1], CARBON = [0.4, 0.25, 0], GOLD = [0.2, 0.95, 0], RUBBER = [0.8, 0, 0];
export const HEIGHT = 9.75; // of the whole sheet, 6 units wide
const small = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const trace = (g, pts, shut) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (shut) g.closePath(); };

export class Art {
  // `base` is the height the side and end pictures start from: tall trucks sit above the usual 2.25.
  // `fine`: how many times finer than usual it is drawn. A motorbike is drawn half as big again as it is (see bikes.js), and its pictures with it
  constructor(colour, finish = COAT, base = 0, fine = 1) {
    this.finish = finish; this.base = base; this.flip = [1, 1]; const px = small ? 84 : Math.round(128 * fine); this.px = [px, px / 2, px];
    this.cv = this.px.map((k) => Object.assign(document.createElement('canvas'), { width: 6 * k, height: HEIGHT * k })); this.all = this.cv.map((c) => c.getContext('2d')); this.g = this.all.slice(0, 2); this.h = this.all[2];
    this.all.forEach((g, i) => { g.lineJoin = g.lineCap = 'round'; g.fillStyle = [css(colour), code(finish), '#808080'][i]; g.fillRect(0, 0, 6 * px, HEIGHT * px); });
  }
  band(x, y, w, h, m, flip, fn) {
    this.all.forEach((g, i) => { const k = this.px[i]; g.save(); g.beginPath(); g.rect(x * k, y * k, w * k, h * k); g.clip(); g.setTransform(...m.map((v) => v * k)); });
    this.flip = flip; fn(this); this.all.forEach((g) => g.restore()); return this;
  }
  top(fn) { return this.band(0, 0, 6, 3, [1, 0, 0, 1, 3, 1.5], [1, 1], fn); } // x, z
  side(fn) { const b = this.base; this.band(0, 3, 6, 2.25, [1, 0, 0, -1, 3, 5.25 + b], [1, -1], fn); return this.band(0, 5.25, 6, 2.25, [1, 0, 0, -1, 3, 7.5 + b], [-1, -1], fn); } // x, y
  front(fn) { return this.band(0, 7.5, 3, 2.25, [-1, 0, 0, -1, 1.5, 9.75 + this.base], [-1, -1], fn); } // z, y
  rear(fn) { return this.band(3, 7.5, 3, 2.25, [1, 0, 0, -1, 4.5, 9.75 + this.base], [1, -1], fn); }
  both(fn) { fn(1); fn(-1); return this; }
  // Every shape takes a colour, a finish, and a `lift`: 0 pressed deep into the panel, 0.5 level, 1 proud of it.
  paint(fn, c, m, lift) { this.g.forEach((g, i) => { g.fillStyle = g.strokeStyle = i ? code(m || this.finish) : css(c); fn(g); }); return lift === undefined ? this : this.relief(fn, lift); }
  relief(fn, lift) { const v = Math.round(Math.max(0, Math.min(1, lift)) * 255); this.h.fillStyle = this.h.strokeStyle = `rgb(${v},${v},${v})`; fn(this.h); return this; }
  poly(pts, c, m, lift) { return this.paint((g) => { trace(g, pts, true); g.fill(); }, c, m, lift); }
  rect(x0, y0, x1, y1, c, m, lift) { return this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c, m, lift); }
  line(pts, w, c, m, lift) { return this.paint((g) => { g.lineWidth = w; trace(g, pts); g.stroke(); }, c, m, lift); }
  disc(x, y, r, c, m, lift) { return this.paint((g) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, c, m, lift); }
  hoop(x, y, r, w, c, m, lift) { return this.paint((g) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }, c, m, lift); }
  // A closed shape with rounded corners, through the points.
  blob(pts, c, m, n = 48, lift) { return this.poly(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'catmullrom', 0.5).getPoints(n).map((p) => [p.x, p.y]), c, m, lift); }
  // Paint that fades from one colour to another between x0 and x1.
  fade(x0, x1, c0, c1) { const g = this.g[0], k = g.createLinearGradient(x0, 0, x1, 0); k.addColorStop(0, css(c0)); k.addColorStop(1, css(c1)); g.fillStyle = k; g.fillRect(-3, -3, 6, 9); return this; }
  // Draws only inside the outline given.
  within(pts, fn) { this.all.forEach((g) => { g.save(); trace(g, pts, true); g.clip(); }); fn(this); this.all.forEach((g) => g.restore()); return this; }
  // A groove cut into the panel, with no paint of its own.
  groove(pts, w = 0.06, lift = 0.1) { for (let k = 0; k < 4; k++) this.relief((g) => { g.lineWidth = w * (1 - k * 0.22); trace(g, pts); g.stroke(); }, 0.5 - ((0.5 - lift) * (k + 1)) / 4); return this; } // in steps, so the sides slope
  // Panel gap: a dark groove with a thin catch-light beside it.
  seam(...pts) { return this.line(pts, 0.02, 0x030304, [0.9, 0, 0]).groove(pts); }
  text(s, x, y, size, c, { rot = 0, wide = 1 } = {}) {
    return this.paint((g) => { g.save(); g.translate(x, y); g.scale((this.flip[0] * size * wide) / 72, (this.flip[1] * size) / 72); g.rotate(rot); g.font = "italic 700 100px 'Roboto Condensed', Impact, sans-serif"; g.textAlign = 'center'; g.fillText(s, 0, 36); g.restore(); }, c);
  }
  mesh(x0, y0, x1, y1, step, w, c) { // grille: crossed bars standing in a hollow
    const h = y1 - y0, hole = (g) => g.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), h);
    return this.relief(hole, 0.1).paint((g) => { g.save(); g.beginPath(); g.rect(Math.min(x0, x1), y0, Math.abs(x1 - x0), h); g.clip(); g.lineWidth = w; g.beginPath(); for (let v = Math.min(x0, x1) - h; v < Math.max(x0, x1); v += step) { g.moveTo(v, y0); g.lineTo(v + h, y1); g.moveTo(v, y1); g.lineTo(v + h, y0); } g.stroke(); g.restore(); }, c, PLASTIC, 0.45);
  }
  // Slots cut through a panel, n of them between x0 and x1, each leaning by `lean`.
  vents(x0, x1, y0, y1, n, lean = 0, c = 0x030304) { const w = (x1 - x0) / n; for (let k = 0; k < n; k++) { const a = x0 + k * w; this.poly([[a, y0], [a + w * 0.52, y0], [a + w * 0.52 + lean, y1], [a + lean, y1]], c, RUBBER, 0); } return this; }
  // Small round heads standing out of the panel: rivets and bolts.
  dots(pts, r = 0.014, c = 0x8a8d92, m = RAW) { for (const [x, y] of pts) this.disc(x, y, r, c, m, 1); return this; }
  // Racing number on a plain disc.
  number(s, x, y, r, disc, ink) { return this.disc(x, y, r, disc).text(s, x, y, r * (s.length > 1 ? 1.25 : 1.5), ink, { wide: s.length > 1 ? 1.05 : 1.2 }); }
  // Slanted stripes: warning tape, or vents.
  slashes(x0, x1, y0, y1, n, lean, c, m, lift) { const w = (x1 - x0) / n; for (let k = 0; k < n; k++) { const a = x0 + k * w; this.poly([[a, y0], [a + w * 0.5, y0], [a + w * 0.5 + lean, y1], [a + lean, y1]], c, m, lift); } return this; }
  teeth(x0, y0, x1, y1, n, h, c, m, lift) { for (let k = 0; k < n; k++) { const p = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t], a = p(k / n), b = p((k + 0.5) / n), o = p((k + 1) / n); this.poly([a, o, [b[0], b[1] - h]], c, m, lift); } return this; }
  // Trim round every window cut in the body (see `glass` in body.js): rubber by default.
  glaze(H, { c = 0x060708, m = RUBBER } = {}) {
    const { side, tops, pillar } = H.glass, run = (a, b, fn) => range(15, (i) => fn(lerp(a, b, i / 14)));
    this.side((g) => side.forEach(([a, b]) => { const P = sideGlass(H, a - 0.03, b + 0.03, { low: -0.02, top: -0.03, min: 0.02 }); if (P.length > 2) g.poly(P, c, m); }));
    return this.top((g) => {
      for (const [a, b] of side) g.both((s) => g.poly([...run(a - 0.03, b + 0.03, (x) => [x, s * (H.Cr(x) - 0.035)]), ...run(b + 0.03, a - 0.03, (x) => [x, s * (H.Cb(x) + 0.02)])], c, m));
      for (const [a, b] of tops) { g.both((s) => g.line(run(a, b, (x) => [x, s * (H.Cr(x) - pillar / 2)]), pillar + 0.025, c, m)); for (const x of [a, b]) g.line([[x, -H.Cr(x)], [x, H.Cr(x)]], 0.04, c, m); }
    });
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
