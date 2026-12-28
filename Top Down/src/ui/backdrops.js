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
  // The 1990s: a jagged flash across the wall
  zigzag(g, { W, U, x, y, tone }) {
    const s = U * 0.34; g.lineJoin = 'miter'; for (const [o, w, c] of [[0, 0.2, tone(-0.14)], [0.24, 0.07, '#e0218a'], [-0.19, 0.04, '#f3d24a']]) { g.strokeStyle = c; g.lineWidth = U * w; g.beginPath(); for (let i = -2; (i - 2) * s < W; i++) g[i === -2 ? 'moveTo' : 'lineTo'](i * s + (x % s), y + U * (o + (i & 1 ? -0.14 : 0.14))); g.stroke(); }
  },
  // Two muddy tyre tracks
  tread(g, { W, H, U, x, y, tone }) {
    g.save(); g.translate(x, y); g.rotate(-0.42); g.fillStyle = tone(-0.2); const w = U * 0.2, s = U * 0.075, L = Math.hypot(W, H);
    for (const o of [-0.27, 0.27]) for (let t = -Math.ceil(L / s); t * s < L; t++) for (const q of [-1, 1]) { g.save(); g.translate(t * s + (q > 0 ? s / 2 : 0), o * U + (q * w) / 4); g.transform(1, 0, q * 0.55, 1, 0, 0); g.beginPath(); g.roundRect(-s * 0.32, -w * 0.21, s * 0.64, w * 0.42, s * 0.12); g.fill(); g.restore(); }
    g.restore();
  },
  // A poster sunburst
  burst(g, F) { rays(g, F, 18, 0.06, () => F.tone(-0.13)); },
  // Seventies racing stripes that lose the plot
  loop(g, { W, U, x, y, tone }) {
    const r = U * 0.25, cx = x + U * 0.06, cy = y - r * 0.55, path = () => { g.beginPath(); g.moveTo(-U, y + U * 0.34); g.bezierCurveTo(x - U * 0.4, y + U * 0.34, cx - r * 0.2, cy + r, cx, cy + r); g.arc(cx, cy, r, Math.PI / 2, -Math.PI * 1.5, true); g.bezierCurveTo(cx + r * 0.8, cy + r, x + U * 0.5, y - U * 0.1, W + U, y - U * 0.36); };
    g.lineJoin = 'round'; for (const [w, c] of [[0.2, '#c8502a'], [0.142, '#f6f0e2'], [0.084, '#c8502a'], [0.028, tone(0)]]) { g.strokeStyle = c; g.lineWidth = U * w; path(); g.stroke(); }
  },
  // Pine woods, one row behind another
  pines(g, { W, H, U, floor, tone }) {
    [[-0.09, 0.44, 0.0, 0.17], [-0.19, 0.34, 0.07, 0.2], [-0.3, 0.23, 0.17, 0.23]].forEach(([k, tall, drop, gap], row) => {
      const base = floor + U * drop, c = tone(k); g.fillStyle = c; g.fillRect(0, base - U * 0.02, W, H);
      for (let i = -1; i * gap * U < W + U * 0.3; i++) { const px = (i + fall(i, row) * 0.5) * gap * U, h = U * tall * (0.72 + fall(i, row + 5) * 0.4), w = h * 0.23; for (let j = 0; j < 3; j++) { const t = base - h * (1 - j * 0.24), b = base - h * (0.52 - j * 0.26), q = w * (0.6 + j * 0.28); poly(g, [[px, t], [px + q, b], [px - q, b]], c); } }
    });
  },
  // Dunes at dusk
  dunes(g, { W, H, U, floor, tone }) {
    [[-0.12, -0.24, 0.1, 0.9], [-0.24, -0.1, 0.085, 2.6], [-0.36, 0.06, 0.06, 4.4]].forEach(([k, up, high, phase]) => {
      const at = (px) => floor + U * (up - high * Math.sin((px / U) * 2.1 + phase) - high * 0.35 * Math.sin((px / U) * 4.7 + phase * 2)); g.fillStyle = tone(k); g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 80; i++) g.lineTo((W * i) / 80, at((W * i) / 80)); g.lineTo(W, H); g.closePath(); g.fill();
      g.strokeStyle = tone(k + 0.16); g.lineWidth = U * 0.007; g.beginPath(); for (let i = 0; i <= 80; i++) g[i ? 'lineTo' : 'moveTo']((W * i) / 80, at((W * i) / 80)); g.stroke();
    });
  },
  // Giant road chevrons
  chevrons(g, { W, H, U, x, y, tone }) { const s = U * 0.36, h = H; for (let k = -6; k < 8; k += 2) { const a = x + k * s - s * 0.5; poly(g, [[a - h * 0.42, y - h], [a + s - h * 0.42, y - h], [a + s + h * 0.1, y], [a + s - h * 0.42, y + h], [a - h * 0.42, y + h], [a + h * 0.1, y]], tone(-0.12)); } },
  // Canyon country
  mesas(g, { W, H, U, floor, tone }) {
    [[-0.1, 0.36, -0.02, 0.62, 1], [-0.22, 0.2, 0.06, 0.5, 2]].forEach(([k, tall, drop, gap, seed]) => {
      const base = floor + U * drop, c = tone(k); g.fillStyle = c; g.fillRect(0, base - 1, W, H);
      for (let i = -1; i * gap * U < W + U; i++) { const a = (i + fall(i, seed) * 0.35) * gap * U, w = U * gap * (0.5 + fall(i, seed + 3) * 0.3), h = U * tall * (0.6 + fall(i, seed + 6) * 0.45); poly(g, [[a - h * 0.45, base], [a - h * 0.16, base - h * 0.55], [a, base - h * 0.6], [a + h * 0.04, base - h], [a + w * 0.62, base - h], [a + w * 0.66, base - h * 0.8], [a + w, base - h * 0.8], [a + w + h * 0.06, base - h * 0.42], [a + w + h * 0.5, base]], c); }
    });
  },
  // The price chart. It only goes up
  chart(g, { W, H, U, x, floor, tone }) {
    g.strokeStyle = tone(-0.1); g.lineWidth = Math.max(1, U * 0.004); const s = U * 0.115; for (let v = (x % s) - s; v < W + s; v += s) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, H); g.stroke(); } for (let v = floor % s; v < H + s; v += s) { g.beginPath(); g.moveTo(0, v); g.lineTo(W, v); g.stroke(); }
    const n = Math.ceil(W / (U * 0.075)) + 1, up = (i) => floor + U * 0.1 - ((i / n) ** 1.5) * (floor + U * 0.02) * 0.9 - (fall(i, 2) - 0.5) * U * 0.09; for (let i = 0; i < n; i++) { const a = (i + 0.2) * U * 0.075, t = up(i), h = U * (0.05 + fall(i, 4) * 0.09), c = fall(i, 7) > 0.3 ? tone(-0.24) : tone(0.42); g.fillStyle = c; g.fillRect(a + U * 0.019, t - U * 0.035, U * 0.007, h + U * 0.07); g.beginPath(); g.roundRect(a, t, U * 0.045, h, U * 0.008); g.fill(); }
  },
  // A dark showroom with a wet floor
  night(g, { W, H, U, x, floor }) {
    const sky = g.createLinearGradient(0, 0, 0, floor); sky.addColorStop(0, '#04050b'); sky.addColorStop(1, '#10162c'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const top = floor - U * 0.1, wet = g.createLinearGradient(0, top, 0, H); wet.addColorStop(0, '#0d2036'); wet.addColorStop(0.35, '#080d1a'); wet.addColorStop(1, '#030409'); g.fillStyle = wet; g.fillRect(0, top, W, H - top);
    const line = g.createLinearGradient(0, 0, W, 0), at = Math.max(0.05, Math.min(0.95, x / W)); line.addColorStop(0, 'rgba(18,200,255,0)'); line.addColorStop(at, 'rgba(120,232,255,1)'); line.addColorStop(1, 'rgba(18,200,255,0)');
    const haze = g.createRadialGradient(0, 0, 0, 0, 0, U * 0.7); haze.addColorStop(0, 'rgba(18,190,255,.42)'); haze.addColorStop(1, 'rgba(18,190,255,0)'); g.save(); g.translate(x, top); g.scale(1, 0.34); g.fillStyle = haze; g.fillRect(-W, -H * 3, W * 2, H * 6); g.restore(); g.fillStyle = line; g.fillRect(0, top - U * 0.002, W, U * 0.004);
  },
  // Blue lights, red lights
  beacon(g, F) {
    const { W, H, x, y } = F, red = '#a5262c', k = H * 0.3; poly(g, [[0, 0], [x + k, 0], [x - k, H], [0, H]], red);
    const from = { ...F, y: y - H * 0.06 }; g.save(); g.beginPath(); g.moveTo(0, 0); g.lineTo(x + k, 0); g.lineTo(x - k, H); g.lineTo(0, H); g.closePath(); g.clip(); rays(g, from, 14, 0.1, () => tint(red, -0.16)); g.restore();
    g.save(); g.beginPath(); g.moveTo(W, 0); g.lineTo(x + k, 0); g.lineTo(x - k, H); g.lineTo(W, H); g.closePath(); g.clip(); rays(g, from, 14, 0.1, () => F.tone(-0.2)); g.restore();
  },
  // Inside the jaws
  jaws(g, { W, H, U, x, tone }) {
    const w = U * 0.21, n = Math.ceil(W / w) + 2; for (const [k, tall, slip] of [[-0.13, 0.4, 0.5], [-0.27, 0.25, 0]]) for (let i = -n; i < n; i++) { const a = x + (i + slip) * w; if (a > W || a + w < 0) continue; const h = U * tall * (0.82 + fall(i + 50, slip * 9) * 0.3); poly(g, [[a, 0], [a + w, 0], [a + w * 0.55, h]], tone(k)); poly(g, [[a, H], [a + w, H], [a + w * 0.45, H - h * 0.92]], tone(k)); }
  },
  // The perfect corner, kerb and all
  kerb(g, { U, x, y, tone }) {
    const R = U * 0.95, cx = x + U * 0.3, cy = y + U * 0.92, a0 = Math.PI * 1.02, a1 = Math.PI * 2.02, band = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, a0 - 1, a1 + 1); g.stroke(); };
    band(R + U * 0.24, U * 0.48, tone(-0.2)); band(R + U * 0.235, U * 0.012, tone(0.5)); const n = 34; for (let i = -8; i < n + 8; i++) { g.strokeStyle = i & 1 ? '#f6f0e2' : '#c23a3a'; g.lineWidth = U * 0.062; g.beginPath(); g.arc(cx, cy, R - U * 0.03, a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1.02)) / n); g.stroke(); }
  },
};
export function backdrop(g, name, W, H, view, flood) {
  const U = Math.min(Math.max(W * 0.62, H * 0.62), H * 1.15, W * 1.5), x = W * view.x, y = H * view.y, tone = (k) => tint(flood, k);
  g.save(); BACKDROPS[name]?.(g, { W, H, U, x, y, floor: y + ((W * view.size) / 6.6) * 1.05, tone }); g.restore();
}
