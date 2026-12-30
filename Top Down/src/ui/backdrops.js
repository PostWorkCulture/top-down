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
  // Trixy: Championship Works roundel with precision technical sight-rings and diagonal apex beam
  roundel(g, { W, H, U, x, y, tone }) {
    poly(g, [[x - U * 0.85, H], [x + U * 0.25, 0], [x + U * 0.58, 0], [x - U * 0.52, H]], tone(0.035));
    g.fillStyle = tone(0.045); g.beginPath(); g.arc(x, y - U * 0.03, U * 0.42, 0, TAU); g.fill();
    g.strokeStyle = tone(0.09); g.lineWidth = U * 0.018; g.beginPath(); g.arc(x, y - U * 0.03, U * 0.48, 0, TAU); g.stroke();
    g.strokeStyle = tone(-0.22); g.lineWidth = U * 0.008; g.beginPath(); g.arc(x, y - U * 0.03, U * 0.55, 0, TAU); g.stroke();
  },
  // Roosta: Layered Dakar desert dune ridges, compass ring & dynamic rally roost plumes
  roost(g, { W, H, U, x, y, floor, tone }) {
    g.strokeStyle = tone(0.055); g.lineWidth = U * 0.008; g.beginPath(); g.arc(x + U * 0.04, y - U * 0.04, U * 0.46, 0, TAU); g.stroke();
    for (const [k, drop, amp, ph] of [[0.04, -0.10, 0.07, 0.4], [-0.14, 0.01, 0.045, 2.1]]) {
      g.fillStyle = tone(k); g.beginPath(); g.moveTo(0, H);
      for (let i = 0; i <= 80; i++) { const px = (W * i) / 80; g.lineTo(px, floor + U * (drop - amp * Math.sin((px / W) * Math.PI * 2.1 + ph))); }
      g.lineTo(W, H); g.closePath(); g.fill();
    }
    for (let k = 0; k < 7; k++) {
      const a = Math.PI * (1.10 + 0.052 * k), r = U * (0.52 + 0.42 * fall(k, 3)), w = 0.026 + 0.016 * fall(k, 7), o = [x - U * 0.14, floor - U * 0.02];
      poly(g, [o, [o[0] + Math.cos(a - w) * r, o[1] + Math.sin(a - w) * r], [o[0] + Math.cos(a + w) * r, o[1] + Math.sin(a + w) * r]], tone(0.05 + 0.015 * (k % 3)));
    }
  },
  // Xero: Symmetrical Supercross stadium speed-wings flaring upward behind the bike
  wings(g, { W, H, U, x, y, tone }) {
    for (const [s, dy, w, k] of [[-1, 0.04, 0.18, 0.055], [1, 0.04, 0.18, 0.055], [-1, -0.12, 0.085, 0.09], [1, -0.12, 0.085, 0.09]]) {
      poly(g, [[x, y + U * (dy + 0.12)], [x + s * W * 0.75, y - U * (0.48 - dy)], [x + s * W * 0.75, y - U * (0.48 - dy - w)], [x, y + U * (dy + 0.12 + w * 0.7)]], tone(k));
    }
  },
  // Scrub: Smooth, low-sweeping parabolic whip ribbons & sculpted jump crest (zero dashed lines or boxy blocks)
  table(g, { W, H, U, x, floor, tone }) {
    g.lineCap = 'round';
    for (const [dy, lift, w, c] of [[0.06, 0.34, 0.22, tone(0.045)], [-0.03, 0.42, 0.024, tone(0.11)], [0.13, 0.26, 0.016, tone(0.085)]]) {
      g.strokeStyle = c; g.lineWidth = U * w; g.beginPath();
      g.moveTo(-W * 0.08, floor + U * (dy + 0.18));
      g.quadraticCurveTo(x - U * 0.05, floor - U * lift, W * 1.08, floor + U * (dy + 0.10));
      g.stroke();
    }
    g.fillStyle = tone(-0.16); g.beginPath();
    g.moveTo(0, H); g.lineTo(0, floor + U * 0.05);
    g.quadraticCurveTo(x - U * 0.04, floor - U * 0.09, W, floor + U * 0.04);
    g.lineTo(W, H); g.closePath(); g.fill();
  },
  // Helix: Harmonic electric rhythm whoops with glowing cyber-teal pulse trace
  whoops(g, { W, H, U, floor, tone }) {
    for (const [k, up, high, phase] of [[0.045, -0.14, 0.07, 0.6], [-0.18, -0.01, 0.055, 2.2]]) {
      g.fillStyle = tone(k); g.beginPath(); g.moveTo(0, H);
      for (let i = 0; i <= 160; i++) { const px = (W * i) / 160; g.lineTo(px, floor + U * (up - high * Math.abs(Math.sin((px / U) * 5 + phase)) ** 0.8)); }
      g.lineTo(W, H); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(44, 224, 200, 0.20)'; g.lineWidth = U * 0.010; g.beginPath();
    for (let i = 0; i <= 160; i++) { const px = (W * i) / 160, py = floor + U * (-0.14 - 0.07 * Math.abs(Math.sin((px / U) * 5 + 0.6)) ** 0.8); i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  },
  // Bermo: Sweeping banked corner speed-ribbons
  berm(g, { U, x, y, tone }) {
    const cx = x - U * 0.48, cy = y + U * 1.22;
    for (const [r, w, k] of [[1.48, 0.44, 0.045], [1.31, 0.026, 0.11], [1.43, 0.022, 0.09], [1.56, 0.022, 0.09]]) {
      g.strokeStyle = tone(k); g.lineWidth = U * w; g.beginPath(); g.arc(cx, cy, U * r, Math.PI * 1.05, Math.PI * 2.05); g.stroke();
    }
  },
  // Klix: Silky, flowing sinusoidal S-wave ribbons echoing the curved two-stroke expansion chamber (zero sharp zigzags)
  zigzag(g, { W, U, y, tone }) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [dy, amp, ph, w, c] of [[0.02, 0.16, 0.3, 0.24, tone(0.05)], [-0.07, 0.18, 0.85, 0.036, 'rgba(232, 42, 148, 0.22)'], [0.11, 0.14, -0.2, 0.020, tone(0.11)]]) {
      g.strokeStyle = c; g.lineWidth = U * w; g.beginPath();
      for (let i = 0; i <= 120; i++) {
        const t = i / 120, px = -W * 0.05 + W * 1.1 * t;
        const py = y + U * (dy + (0.14 - 0.28 * t) + amp * Math.sin(t * Math.PI * 2.1 + ph));
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.stroke();
    }
  },
  // Goldie: Championship poster sunburst
  burst(g, F) { rays(g, F, 18, 0.06, () => F.tone(-0.13)); },
  // Pinned: Layered misty alpine pine woods
  pines(g, { W, H, U, floor, tone }) {
    [[0.055, 0.42, -0.01, 0.17], [-0.12, 0.32, 0.06, 0.2], [-0.26, 0.22, 0.15, 0.23]].forEach(([k, tall, drop, gap], row) => {
      const base = floor + U * drop, c = tone(k); g.fillStyle = c; g.fillRect(0, base - U * 0.02, W, H);
      for (let i = -1; i * gap * U < W + U * 0.3; i++) {
        const px = (i + fall(i, row) * 0.5) * gap * U, h = U * tall * (0.72 + fall(i, row + 5) * 0.4), w = h * 0.23;
        for (let j = 0; j < 3; j++) { const t = base - h * (1 - j * 0.24), b = base - h * (0.52 - j * 0.26), q = w * (0.6 + j * 0.28); poly(g, [[px, t], [px + q, b], [px - q, b]], c); }
      }
    });
  },
  // Blackout: Wind-tunnel stealth road chevrons
  chevrons(g, { H, U, x, y, tone }) {
    const s = U * 0.36, h = H;
    for (let k = -6; k < 8; k += 2) {
      const a = x + k * s - s * 0.5;
      poly(g, [[a - h * 0.42, y - h], [a + s - h * 0.42, y - h], [a + s + h * 0.1, y], [a + s - h * 0.42, y + h], [a - h * 0.42, y + h], [a + h * 0.1, y]], tone(-0.09));
    }
  },
};
export function backdrop(g, name, W, H, view, flood) {
  const U = Math.min(Math.max(W * 0.62, H * 0.62), H * 1.15, W * 1.5), x = W * view.x, y = H * view.y, floor = y + ((W * view.size) / 6.6) * 1.05, tone = (k) => tint(flood, k);
  g.save();
  BACKDROPS[name]?.(g, { W, H, U, x, y, floor, tone });
  // Subtle studio softbox pool behind the bike and gentle corner vignette so the floor reflection sits in a real 3D room
  const spot = g.createRadialGradient(x, y - U * 0.04, U * 0.06, x, y, Math.max(W, H) * 0.78);
  spot.addColorStop(0, 'rgba(255,255,255,0.05)');
  spot.addColorStop(0.5, 'rgba(0,0,0,0)');
  spot.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = spot; g.fillRect(0, 0, W, H);
  const deck = g.createLinearGradient(0, floor - U * 0.03, 0, H);
  deck.addColorStop(0, 'rgba(255,255,255,0)');
  deck.addColorStop(0.06, 'rgba(255,255,255,0.035)');
  deck.addColorStop(1, 'rgba(0,0,0,0.20)');
  g.fillStyle = deck; g.fillRect(0, floor - U * 0.03, W, H - floor + U * 0.03);
  g.restore();
}
