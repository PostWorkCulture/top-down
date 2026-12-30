// The picture behind each car in the showroom: one big graphic, in tones of that car's own
// colour, so the name and the car stay the loudest things on the page.
// Each gets g, a canvas with the flood already filled in, and a frame:
//   W, H   the page     U   a size that suits both wide and tall pages
//   x, y   where the middle of the car is     floor   where its wheels stand
//   tone(k)   the flood made deeper (k below 0) or lighter (above 0), keeping it rich
const TAU = Math.PI * 2;
export const tint = (c, k) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = d ? (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0;
  return `hsl(${h.toFixed(1)}, ${(s * (k < 0 ? 88 : 100)).toFixed(1)}%, ${((k < 0 ? l * (1 + k) : l + (1 - l) * k) * 100).toFixed(1)}%)`;
};
const poly = (g, P, c) => { g.fillStyle = c; g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const fall = (i, seed = 0) => { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5; return v - Math.floor(v); }; // the same scatter every time
const rays = (g, { x, y, W, H }, n, spin, colour) => { const R = Math.hypot(W, H); for (let k = 0; k < n; k++) { const a = spin + (k / n) * TAU, b = a + TAU / n / 2, c = colour(k); if (c) poly(g, [[x, y], [x + Math.cos(a) * R, y + Math.sin(a) * R], [x + Math.cos(b) * R, y + Math.sin(b) * R]], c); } };

export const BACKDROPS = {
  // A racing number disc as big as the wall
  roundel(g, { U, x, y, tone }) { g.fillStyle = tone(-0.12); g.beginPath(); g.arc(x, y - U * 0.04, U * 0.44, 0, TAU); g.fill(); g.strokeStyle = tone(-0.24); g.lineWidth = U * 0.022; g.beginPath(); g.arc(x, y - U * 0.04, U * 0.5, 0, TAU); g.stroke(); },
  // Dirt thrown up off the back wheel
  roost(g, { W, H, U, x, floor, tone }) {
    g.fillStyle = tone(-0.1); g.fillRect(0, floor + U * 0.02, W, H);
    for (let k = 0; k < 9; k++) { const a = Math.PI * (1.08 + 0.05 * k), r = U * (0.55 + 0.5 * fall(k, 3)), w = 0.035 + 0.02 * fall(k, 7), o = [x - U * 0.12, floor]; poly(g, [o, [o[0] + Math.cos(a - w) * r, o[1] + Math.sin(a - w) * r], [o[0] + Math.cos(a + w) * r, o[1] + Math.sin(a + w) * r]], tone(-0.16 - 0.02 * (k % 3))); }
  },
  // A tabletop jump: up the face, flat along the top, down the far side
  table(g, { W, H, U, x, floor, tone }) {
    g.fillStyle = tone(-0.1); g.fillRect(0, floor + U * 0.02, W, H); poly(g, [[x - U * 1.0, floor + U * 0.03], [x - U * 0.44, floor - U * 0.3], [x + U * 0.44, floor - U * 0.3], [x + U * 0.84, floor + U * 0.03]], tone(-0.1));
    poly(g, [[x - U * 0.44, floor - U * 0.3], [x + U * 0.44, floor - U * 0.3], [x + U * 0.5, floor - U * 0.25], [x - U * 0.52, floor - U * 0.25]], tone(-0.2));
  },
  // Whoops: one hump after another, two rows deep
  whoops(g, { W, H, U, floor, tone }) {
    for (const [k, up, high, phase] of [[-0.1, -0.15, 0.075, 0.6], [-0.2, -0.01, 0.06, 2.2]]) { g.fillStyle = tone(k); g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 160; i++) { const px = (W * i) / 160; g.lineTo(px, floor + U * (up - high * Math.abs(Math.sin((px / U) * 5 + phase)) ** 0.8)); } g.lineTo(W, H); g.closePath(); g.fill(); }
  },
  // A banked bend with ruts worn into it
  berm(g, { U, x, y, tone }) {
    const cx = x - U * 0.5, cy = y + U * 1.25; for (const [r, w, k] of [[1.5, 0.5, 0.07], [1.32, 0.03, 0.16], [1.44, 0.026, 0.14], [1.58, 0.026, 0.14]]) { g.strokeStyle = tone(k); g.lineWidth = U * w; g.beginPath(); g.arc(cx, cy, U * r, Math.PI * 1.05, Math.PI * 2.05); g.stroke(); }
  },
  // A jagged flash across the wall
  zigzag(g, { W, U, x, y, tone }) {
    const s = U * 0.34; g.lineJoin = 'miter'; for (const [o, w, c] of [[0, 0.2, tone(-0.14)], [0.24, 0.07, '#e0218a'], [-0.19, 0.04, '#f3d24a']]) { g.strokeStyle = c; g.lineWidth = U * w; g.beginPath(); for (let i = -2; (i - 2) * s < W; i++) g[i === -2 ? 'moveTo' : 'lineTo'](i * s + (x % s), y + U * (o + (i & 1 ? -0.14 : 0.14))); g.stroke(); }
  },
  // A poster sunburst
  burst(g, F) { rays(g, F, 18, 0.06, () => F.tone(-0.13)); },
  // Pine woods, one row behind another
  pines(g, { W, H, U, floor, tone }) {
    [[-0.09, 0.44, 0.0, 0.17], [-0.19, 0.34, 0.07, 0.2], [-0.3, 0.23, 0.17, 0.23]].forEach(([k, tall, drop, gap], row) => {
      const base = floor + U * drop, c = tone(k); g.fillStyle = c; g.fillRect(0, base - U * 0.02, W, H);
      for (let i = -1; i * gap * U < W + U * 0.3; i++) { const px = (i + fall(i, row) * 0.5) * gap * U, h = U * tall * (0.72 + fall(i, row + 5) * 0.4), w = h * 0.23; for (let j = 0; j < 3; j++) { const t = base - h * (1 - j * 0.24), b = base - h * (0.52 - j * 0.26), q = w * (0.6 + j * 0.28); poly(g, [[px, t], [px + q, b], [px - q, b]], c); } }
    });
  },
  // Giant road chevrons
  chevrons(g, { W, H, U, x, y, tone }) { const s = U * 0.36, h = H; for (let k = -6; k < 8; k += 2) { const a = x + k * s - s * 0.5; poly(g, [[a - h * 0.42, y - h], [a + s - h * 0.42, y - h], [a + s + h * 0.1, y], [a + s - h * 0.42, y + h], [a - h * 0.42, y + h], [a + h * 0.1, y]], tone(-0.12)); } },
};
export function backdrop(g, name, W, H, view, flood) {
  const U = Math.min(Math.max(W * 0.62, H * 0.62), H * 1.15, W * 1.5), x = W * view.x, y = H * view.y, tone = (k) => tint(flood, k);
  g.save(); BACKDROPS[name]?.(g, { W, H, U, x, y, floor: y + ((W * view.size) / 6.6) * 1.05, tone }); g.restore();
}
