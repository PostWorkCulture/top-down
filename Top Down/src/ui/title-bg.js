// Clean, simple motocross backdrop for the top menu: a calm studio wash matched to
// the active bike livery, with occasional unhurried MX silhouettes gliding across.
const TAU = Math.PI * 2;
const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (t) => t * t * (3 - 2 * t);

function rgba(hex, a) {
  const s = (hex || '').trim();
  if (!s.startsWith('#')) return `rgba(246, 240, 226, ${a})`;
  const n = s.length === 4 ? s.slice(1).replace(/./g, (c) => c + c) : s.slice(1, 7);
  const r = parseInt(n.slice(0, 2), 16) || 0, g = parseInt(n.slice(2, 4), 16) || 0, b = parseInt(n.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function mixHex(hex, target, k) {
  const s = (hex || '').trim();
  if (!s.startsWith('#')) return '#141b26';
  const n = s.length === 4 ? s.slice(1).replace(/./g, (c) => c + c) : s.slice(1, 7);
  const c = [0, 2, 4].map((i) => Math.round(lerp(parseInt(n.slice(i, i + 2), 16) || 0, target, k)));
  return `#${c.map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const get = (k, fb) => cs.getPropertyValue(k).trim() || fb;
  const flood = get('--flood', '#1d4789'), shade = get('--shade', '#173a71');
  const on = get('--on', '#f6f0e2'), type = get('--type', '#efb23a');
  const s1 = get('--s1', '#c9392b'), s2 = get('--s2', '#f6f0e2'), s3 = get('--s3', '#7fb2d9');
  // Slightly deeper canvas tone than the sweep so the curved livery edge reads cleanly
  const dark = mixHex(shade, 10, 0.42), mid = mixHex(flood, 12, 0.25);
  return { flood, shade, dark, mid, on, type, s1, s2, s3 };
}

/* ---------- Minimalist MX vector motifs ---------- */

function drawWheel(g, r, angle, color, accent) {
  g.save();
  g.rotate(angle);
  // Outer knobby tread blocks
  const knobs = 16;
  g.fillStyle = color;
  for (let i = 0; i < knobs; i++) {
    const a = (i / knobs) * TAU;
    g.save();
    g.rotate(a);
    g.beginPath();
    g.roundRect(r * 0.92, -r * 0.085, r * 0.16, r * 0.17, r * 0.03);
    g.fill();
    g.restore();
  }
  // Tire carcass
  g.strokeStyle = color;
  g.lineWidth = r * 0.2;
  g.beginPath();
  g.arc(0, 0, r * 0.84, 0, TAU);
  g.stroke();
  // Rim & spokes
  g.lineWidth = r * 0.045;
  g.beginPath();
  g.arc(0, 0, r * 0.64, 0, TAU);
  g.stroke();
  g.lineWidth = r * 0.03;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.beginPath();
    g.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
    g.lineTo(Math.cos(a) * r * 0.64, Math.sin(a) * r * 0.64);
    g.stroke();
  }
  // Hub & brake disc hint
  g.fillStyle = accent;
  g.beginPath();
  g.arc(0, 0, r * 0.2, 0, TAU);
  g.fill();
  g.restore();
}

function drawJumper(g, size, spin, color, accent) {
  const s = size / 100;
  g.save();
  g.scale(s, s);
  // Rear and front wheels
  g.save(); g.translate(-34, 20); drawWheel(g, 19, spin, color, accent); g.restore();
  g.save(); g.translate(38, 16); drawWheel(g, 19, spin, color, accent); g.restore();
  // Bike silhouette: swingarm, frame, high mudguards, forks, handlebars
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // Swingarm + chassis triangle
  g.lineWidth = 5.5;
  g.beginPath();
  g.moveTo(-34, 20); g.lineTo(-4, 14); g.lineTo(14, -8); g.lineTo(-16, -4); g.closePath();
  g.stroke();
  // Front forks
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(18, -22); g.lineTo(38, 16);
  g.stroke();
  // High rear tail & seat & tank
  g.beginPath();
  g.moveTo(-48, -10); g.quadraticCurveTo(-24, -10, -8, -6);
  g.lineTo(14, -18); g.lineTo(24, -14); g.lineTo(10, 4); g.lineTo(-16, 4); g.closePath();
  g.fill();
  // High front MX fender
  g.lineWidth = 4.5;
  g.beginPath();
  g.moveTo(22, -10); g.quadraticCurveTo(38, -14, 52, -6);
  g.stroke();
  // Rider silhouette (standing/attack position)
  // Legs
  g.lineWidth = 7.5;
  g.beginPath();
  g.moveTo(-4, 14); g.lineTo(0, -4); g.lineTo(-12, -20);
  g.stroke();
  // Torso
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(-12, -20); g.lineTo(2, -38);
  g.stroke();
  // Arm to bars
  g.lineWidth = 5.5;
  g.beginPath();
  g.moveTo(2, -36); g.lineTo(15, -24);
  g.stroke();
  // Peaked MX helmet
  g.fillStyle = accent;
  g.beginPath();
  g.arc(9, -46, 8.5, 0, TAU);
  g.fill();
  g.beginPath();
  g.moveTo(14, -50); g.lineTo(25, -47); g.lineTo(15, -44); g.closePath();
  g.fill();
  g.restore();
}

function drawHelmet(g, size, color, accent) {
  const s = size / 100;
  g.save();
  g.scale(s, s);
  g.fillStyle = color;
  // Main dome + extended MX chin bar
  g.beginPath();
  g.arc(-4, -4, 34, Math.PI * 0.72, Math.PI * 1.98);
  g.lineTo(44, 12);
  g.quadraticCurveTo(46, 22, 34, 24);
  g.lineTo(6, 22);
  g.quadraticCurveTo(-18, 28, -32, 16);
  g.closePath();
  g.fill();
  // Extended visor peak
  g.fillStyle = accent;
  g.beginPath();
  g.moveTo(14, -32);
  g.quadraticCurveTo(36, -34, 52, -22);
  g.lineTo(30, -18);
  g.closePath();
  g.fill();
  // Goggles band & lens cutout feel
  g.strokeStyle = accent;
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-36, -4);
  g.quadraticCurveTo(-6, -2, 22, -6);
  g.stroke();
  g.restore();
}

function drawBermSweep(g, item, p, pal) {
  // Two parallel curved speed/berm lines that draw in and dissolve out
  const head = smooth(clamp(p * 1.45, 0, 1));
  const tail = smooth(clamp((p - 0.32) * 1.48, 0, 1));
  if (head <= tail + 0.005) return;
  const steps = 28;
  const strokeRibbon = (dy, width, col) => {
    g.strokeStyle = col;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const u = lerp(tail, head, i / steps);
      const x = lerp(item.x0, item.x1, u);
      const y = lerp(item.y0, item.y1, u) - Math.sin(u * Math.PI) * item.arc + dy;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  };
  strokeRibbon(0, item.size * 0.16, rgba(pal.s1, item.alpha * 0.9));
  strokeRibbon(item.size * 0.24, item.size * 0.08, rgba(pal.s3, item.alpha * 0.75));
}

export class TitleBg {
  constructor(canvas) {
    this.el = canvas;
    this.g = canvas?.getContext('2d') || null;
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.pal = readPalette();
    this.items = [];
    this.wait = 1.1; // first gentle motif arrives shortly after the title opens
    this.lastKind = -1;
    this.time = 0;
    this.resize();
  }

  refresh() {
    this.pal = readPalette();
  }

  resize() {
    if (!this.el) return;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.w = innerWidth;
    this.h = innerHeight;
    this.el.width = Math.max(1, Math.round(this.w * this.dpr));
    this.el.height = Math.max(1, Math.round(this.h * this.dpr));
  }

  spawn() {
    const W = this.w, H = this.h, tall = W < H * 0.9;
    const U = Math.min(W, H);
    // Keep motifs in the open clean area (right side on desktop, upper band on portrait)
    const xMin = tall ? W * 0.05 : W * 0.44;
    const xMax = W + U * 0.16;
    const yMin = tall ? H * 0.08 : H * 0.14;
    const yMax = tall ? H * 0.42 : H * 0.78;
    // Rotate through the 4 MX motifs without repeating the same one twice in a row
    let kind = Math.floor(Math.random() * 4);
    if (kind === this.lastKind) kind = (kind + 1) % 4;
    this.lastKind = kind;

    const dir = kind === 0 ? 1 : (Math.random() < 0.75 ? 1 : -1);
    const x0 = dir > 0 ? xMin - U * 0.08 : xMax;
    const x1 = dir > 0 ? xMax : xMin - U * 0.08;
    const y0 = lerp(yMin, yMax, 0.25 + Math.random() * 0.6);

    if (kind === 0) {
      // Jumping MX rider silhouette arcing cleanly across
      this.items.push({
        kind: 'jumper', t: 0, dur: 6.2 + Math.random() * 1.8,
        x0, x1, y0: lerp(yMin, yMax, 0.55 + Math.random() * 0.25),
        y1: lerp(yMin, yMax, 0.48 + Math.random() * 0.28),
        arc: U * (0.14 + Math.random() * 0.08),
        size: U * (0.15 + Math.random() * 0.05),
        alpha: 0.17,
      });
    } else if (kind === 1) {
      // Slowly rolling knobby dirt-bike wheel
      this.items.push({
        kind: 'wheel', t: 0, dur: 8.0 + Math.random() * 2.5,
        x0, x1, y0: lerp(yMin, yMax, 0.2 + Math.random() * 0.65),
        y1: lerp(yMin, yMax, 0.2 + Math.random() * 0.65),
        size: U * (0.095 + Math.random() * 0.045),
        dir, alpha: 0.14,
      });
    } else if (kind === 2) {
      // Peaked MX helmet drifting smoothly
      this.items.push({
        kind: 'helmet', t: 0, dur: 7.4 + Math.random() * 2.2,
        x0, x1, y0, y1: y0 + (Math.random() - 0.5) * H * 0.14,
        size: U * (0.11 + Math.random() * 0.04),
        dir, tilt: (Math.random() - 0.5) * 0.18, alpha: 0.15,
      });
    } else {
      // Clean sweeping berm / track ribbons
      this.items.push({
        kind: 'berm', t: 0, dur: 4.8 + Math.random() * 1.4,
        x0: xMin, x1: W * 1.04,
        y0: lerp(yMin, yMax, 0.3 + Math.random() * 0.5),
        y1: lerp(yMin, yMax, 0.15 + Math.random() * 0.55),
        arc: U * (0.1 + Math.random() * 0.1),
        size: U * 0.08, alpha: 0.2,
      });
    }
  }

  update(dt, active) {
    if (!this.g || !active) return;
    if (this.w !== innerWidth || this.h !== innerHeight) this.resize();
    this.time += dt;
    if (!calm()) {
      this.wait -= dt;
      if (this.wait <= 0 && this.items.length < 2) {
        this.spawn();
        this.wait = 3.8 + Math.random() * 3.0;
      }
      for (const it of this.items) it.t += dt;
      this.items = this.items.filter((it) => it.t < it.dur);
    }
    this.draw();
  }

  draw() {
    const g = this.g, W = this.w, H = this.h, pal = this.pal;
    const U = Math.min(W, H), tall = W < H * 0.9;
    g.save();
    g.scale(this.dpr, this.dpr);

    // 1. Clean studio base gradient
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, pal.mid);
    bg.addColorStop(1, pal.dark);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Soft ambient studio light in the open area
    const gx = tall ? W * 0.52 : W * 0.76, gy = tall ? H * 0.22 : H * 0.44;
    const glow = g.createRadialGradient(gx, gy, U * 0.04, gx, gy, Math.max(W, H) * 0.65);
    glow.addColorStop(0, rgba(pal.on, 0.075));
    glow.addColorStop(1, rgba(pal.on, 0));
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);

    // 2. Subtle static MX berm contour arcs (ultra-quiet architectural texture)
    g.strokeStyle = rgba(pal.on, 0.045);
    g.lineWidth = Math.max(1.5, U * 0.0025);
    const cx = tall ? W * 0.9 : W * 1.08, cy = tall ? H * 0.05 : H * 0.95;
    for (const f of [0.52, 0.68, 0.84]) {
      g.beginPath();
      g.arc(cx, cy, Math.max(W, H) * f, Math.PI * 0.95, Math.PI * 1.65);
      g.stroke();
    }

    // 3. Occasional moving MX motifs
    for (const it of this.items) {
      const p = clamp(it.t / it.dur, 0, 1);
      const fade = smooth(clamp(p / 0.16, 0, 1)) * smooth(clamp((1 - p) / 0.2, 0, 1));
      const a = it.alpha * fade;
      if (a <= 0.002) continue;

      if (it.kind === 'berm') {
        drawBermSweep(g, { ...it, alpha: a }, p, pal);
        continue;
      }

      const x = lerp(it.x0, it.x1, p);
      let y = lerp(it.y0, it.y1, p);
      const col = rgba(pal.on, a);
      const acc = rgba(pal.type, a * 1.15);

      g.save();
      if (it.kind === 'jumper') {
        y -= Math.sin(p * Math.PI) * it.arc;
        // Natural nose-up takeoff -> level apex -> nose-down landing
        const pitch = -Math.cos(p * Math.PI) * 0.28;
        // Tiny roost specks trailing behind the rear wheel
        g.fillStyle = rgba(pal.s1, a * 0.85);
        for (let k = 1; k <= 4; k++) {
          const tp = clamp(p - k * 0.022, 0, 1);
          const rx = lerp(it.x0, it.x1, tp) - it.size * 0.34;
          const ry = lerp(it.y0, it.y1, tp) - Math.sin(tp * Math.PI) * it.arc + it.size * 0.2 + k * 2.5;
          g.beginPath();
          g.arc(rx, ry, Math.max(1.5, it.size * (0.024 - k * 0.003)), 0, TAU);
          g.fill();
        }
        g.translate(x, y);
        g.rotate(pitch);
        drawJumper(g, it.size, p * 12, col, acc);
      } else if (it.kind === 'wheel') {
        g.translate(x, y);
        drawWheel(g, it.size * 0.5, p * it.dir * 8, col, acc);
      } else if (it.kind === 'helmet') {
        g.translate(x, y);
        if (it.dir < 0) g.scale(-1, 1);
        g.rotate(it.tilt);
        drawHelmet(g, it.size, col, acc);
      }
      g.restore();
    }

    g.restore();
  }
}
