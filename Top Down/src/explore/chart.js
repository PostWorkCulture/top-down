// The picture of the whole island for the map in the corner and the big one: a dot for every few metres, lit from the north west. Pure logic
import { HALF, W, clamp, lerp, raw, smooth } from './land.js';
import { field } from './square.js';

const CROP = [[122, 150, 74], [205, 170, 92], [140, 108, 78], [204, 190, 78]];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export class Chart {
  constructor(w, width = 460) { this.world = w; this.w = width; this.h = Math.round((width * HALF[1]) / HALF[0]); this.data = new Uint8ClampedArray(this.w * this.h * 4); this.y = 0; this.above = null; this.tall = new Float32Array(this.w * this.h); }
  get done() { return this.y >= this.h; }
  // Draws the next n rows. True once it is finished
  rows(n) {
    const s = (HALF[0] * 2) / this.w; for (; n > 0 && this.y < this.h; n--, this.y++) {
      const z = -HALF[1] + (this.y + 0.5) * s, row = new Float32Array(this.w); let left = 0; for (let k = 0; k < this.w; k++) {
        const x = -HALF[0] + (k + 0.5) * s, h = (row[k] = raw(x, z)); let c;
        if (h < 0) c = mix([95, 176, 168], [31, 111, 130], smooth(0, -9, h)); else {
          c = [112, 142, 72]; c = mix(c, [74, 110, 62], W.forest); if (W.farm > 0.5) c = mix(c, CROP[field(x, z).crop], 0.8); c = mix(c, [196, 118, 66], Math.max(W.desert, W.canyon)); if (W.canyon > 0.5) c = mix(c, [150, 78, 44], 0.6); if (W.mesa > 0.5) c = [170, 88, 50]; c = mix(c, [178, 150, 112], W.quarry); c = mix(c, [84, 78, 80], W.volcano); c = mix(c, [238, 241, 246], Math.max(W.snow, 0)); if (W.groomed > 0.25) c = mix(c, [248, 252, 255], W.groomed * 0.85); c = mix(c, [150, 160, 120], W.town * 0.6); if (W.lava > 0.5) c = [226, 96, 30]; c = mix(c, [226, 204, 150], W.beach * smooth(9, 4, h));
          const e = this.above ? (row[k] - this.above[k]) + (k ? h - left : 0) : 0, light = clamp(1 + e * 0.035, 0.62, 1.22); c = c.map((v) => v * light);
        }
        left = h; const o = (this.y * this.w + k) * 4; this.data[o] = c[0]; this.data[o + 1] = c[1]; this.data[o + 2] = c[2]; this.data[o + 3] = 255;
      }
      this.tall.set(row, this.y * this.w); this.above = row;
    }
    return this.done;
  }
}
