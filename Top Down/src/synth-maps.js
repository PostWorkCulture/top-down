// Sounds that belong to one map each, made with the tools in synth.js. MAPS at the bottom says which map wants which.
// Import SOUNDS from synth.js, never this file directly. The game only
// makes the ones for the map being raced. What sets each one off is in EVENTS in audio.js.
import { RATE, TAU, R, N, rnd, secs, blank, noise, level, band, low, high, sum, shape, drive, tail, two, place, ping, scatter, sub, sweep, strike, pluck, drum, clash, blub, loopy, voice } from './synth.js';

// Used by synth-jumps.js too
export { stereo, done, slide, reed, peak, puff, thud, bits };
const stereo = (len) => two(() => blank(len)), done = (S, end = 0.1, k = 1.2) => tail(level(S.map((d) => drive(d, k))), end);
// A note that can slide: f and amp are functions of time
function slide(len, f, amp, wave = Math.sin) { const d = blank(len); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * f(t)) / RATE; d[i] = wave(p) * amp(t); } return d; }
// A buzzing reed. tone says how loud each frequency comes through
function reed(len, f, amp, tone, H = 14) { const d = blank(len); let p = 0, w = []; for (let i = 0; i < d.length; i++) { const t = i / RATE, q = f(t); if (i % 64 === 0) w = Array.from({ length: H }, (_, h) => ((h + 1) * q < 9500 ? tone((h + 1) * q) / (h + 1) ** 0.4 : 0)); p = (p + q / RATE) % 1; let y = 0; for (let h = 0; h < H; h++) if (w[h]) y += Math.sin(TAU * (h + 1) * p) * w[h]; d[i] = y * amp(t); } return d; }
const peak = (f0, wide) => (f) => 1 / (1 + ((f - f0) / wide) ** 2), puff = (len, f, k, q = 0.7) => shape(band(noise(secs(len)), f, q), (t) => Math.min(1, t * 300) * Math.exp(-t * k)), thud = (len, f, k) => shape(low(noise(secs(len)), f), (t) => Math.min(1, t * 500) * Math.exp(-t * k));
// Bits of paper or foil flapping past
const flicks = (S, n, from, to, a, lo = 1300, hi = 3800) => { for (let k = 0; k < n; k++) { const m = rnd(0.05, 0.11); place(S, shape(band(noise(secs(m)), rnd(lo, hi), 0.85), (t) => Math.sin((Math.PI * t) / m) ** 2), rnd(from, to), rnd(0.4, 1) * a, rnd(-1, 1)); } };
const bits = (S, n, lo, hi, k0, k1, a, from, to) => { for (let k = 0; k < n; k++) place(S, ping(rnd(lo, hi), rnd(k0, k1), (0.15 + R() ** 2) * a), from + R() ** 1.5 * (to - from), 1, rnd(-1, 1)); };

/* ---------- Birthday cake ---------- */
function munch() { // the knife goes in, the slice comes out, and somebody eats it
  const S = two(() => shape(sweep(1.8, 2700, 260, 6), (t) => Math.min(1, t * 26) * Math.exp(-t * 5.5) * 1.6)); place(S, sub(0.35, 150, 58, 12, 10), 0, 0.7); bits(S, 60, 700, 3400, 260, 700, 0.35, 0.05, 0.6);
  for (const [at, a] of [[0.66, 1], [0.95, 0.85], [1.22, 0.7]]) { place(S, thud(0.13, 760, 38), at, 1.7 * a, rnd(-0.2, 0.2)); const g = band(noise(secs(0.16)), 1350, 0.8); place(S, shape(g, (t) => (0.5 + 0.5 * Math.sin(TAU * 42 * t)) * Math.exp(-t * 17)), at + 0.02, 1.2 * a); const v = voice(0.2, 132, 98, 'oh', RATE, 0.18, 'oo'); level(v, 0.62 * a); place(S, v, at + 0.03); bits(S, 9, 1200, 4200, 400, 900, 0.3 * a, at, at + 0.14); }
  return done(S, 0.12);
}
function popper() { // the party popper that fires you off the cake
  const S = two(() => { const a = high(noise(secs(1.5)), 1400), b = band(noise(a.length), 720, 0.5), w = sweep(1.5, 380, 5200, 3.2); return a.map((v, i) => { const t = i / RATE; return (v * Math.exp(-t * 170) * 2.4 + b[i] * Math.exp(-t * 19) * 2.2) * Math.min(1, t * 3000) + w[i] * Math.min(1, t * 9) * Math.exp(-t * 3.6) * 1.1; }); });
  place(S, sub(0.45, 240, 62, 24, 10), 0, 0.9); place(S, slide(0.62, (t) => 420 + 2300 * t, (t) => 0.2 * Math.min(1, t * 20) * Math.min(1, Math.max(0, 0.62 - t) * 9)), 0.05); flicks(S, 16, 0.18, 1.3, 0.55); return done(S, 0.15, 1.5);
}
function whoopee() {
  const len = rnd(0.75, 1.1), base = rnd(96, 138), w = rnd(8, 13), lips = (f) => peak(430, 260)(f) + 0.45 * peak(1150, 420)(f), wob = low(noise(secs(len)), 16); level(wob, 1);
  const d = reed(len, (t) => base * (1.12 - (0.42 * t) / len + 0.1 * Math.sin(TAU * w * t) + 0.12 * wob[Math.min(wob.length - 1, (t * RATE) | 0)]), (t) => { const u = t / len; return Math.min(1, t * 45) * Math.min(1, (1 - u) * 7) * (u < 0.55 ? 1 : 0.35 + 0.65 * (Math.sin(TAU * 15 * t * (1 - u * 0.3)) > -0.2 ? 1 : 0)); }, lips, 18), air = band(noise(d.length), 780, 0.6); for (let i = 0; i < d.length; i++) d[i] += air[i] * 0.35 * Math.abs(d[i]);
  return tail(level(drive(low(d, 3600), 1.5)), 0.05);
}
function blower() { // unrolls, honks, and curls back up
  const S = stereo(0.85), k = rnd(0.94, 1.08), nose = (f) => peak(950, 420)(f) + 0.7 * peak(2700, 800)(f) + 0.12, amp = (t) => Math.min(1, Math.max(0, t - 0.03) * 26) * Math.min(1, Math.max(0, 0.72 - t) * 9) * (0.8 + 0.2 * Math.sin(TAU * 29 * t));
  for (const [m, pan] of [[1, -0.25], [1.26, 0.25]]) place(S, reed(0.75, (t) => 372 * m * k * (1 + 0.16 * Math.min(1, t * 7) - 0.5 * Math.max(0, t - 0.5)), amp, nose, 16), 0, 0.5, pan); place(S, puff(0.12, 3000, 26), 0, 1.1); place(S, puff(0.16, 1900, 18), 0.66, 0.5); return done(S, 0.05);
}
const flare = () => { const flut = low(noise(secs(0.85)), 30); level(flut, 1); return done(two(() => { const n = noise(flut.length), a = low(n, 340), b = band(n, 1050, 0.5), c = high(n, 4200); return a.map((v, i) => { const t = i / RATE; return (v * 3 + b[i] * 1.5 * Math.exp(-t * 3) + c[i] * 0.16) * Math.min(1, t * 17) * Math.exp(-t * 5.2) * (1 + 0.5 * flut[i]); }); }), 0.15, 1.4); }; // a candle flaring up
function jelly() { // something wet and wobbly, hit hard
  const S = stereo(1.05), f = rnd(135, 170), w = rnd(6.6, 8); place(S, slide(1, (t) => f * (1 + 0.55 * Math.sin(TAU * w * t) * Math.exp(-t * 2.4)), (t) => Math.min(1, t * 220) * Math.exp(-t * 4) * (0.7 + 0.3 * Math.sin(TAU * w * 2 * t)), (p) => Math.sin(p) + 0.45 * Math.sin(2 * p) + 0.18 * Math.sin(3.02 * p)), 0, 1); place(S, puff(0.1, 950, 52, 0.6), 0, 1.7); for (let k = 0; k < 7; k++) place(S, blub(), 0.05 + k * rnd(0.05, 0.075), 0.55 * (1 - k * 0.09), rnd(-0.7, 0.7)); return done(S, 0.12);
}
function blowout() { // one huge breath, the candles going out one after another, and the smoke
  const S = two((s) => { const n = noise(secs(2.2)), a = band(n, 640, 0.6), b = band(n, 2100, 0.7), c = high(n, 5000); return a.map((v, i) => { const t = i / RATE, e = t < 1 ? Math.sin(Math.PI * t) ** 0.7 : 0; return (v * 1.8 + b[i] * 0.9) * e * (1 + 0.15 * Math.sin(t * 27 + s)) + c[i] * 0.07 * Math.min(1, Math.max(0, t - 0.4) * 3) * Math.exp(-Math.max(0, t - 0.9) * 2.6); }); });
  for (let k = 0; k < 10; k++) place(S, sum(secs(0.14), [puff(0.14, rnd(700, 1500), 34, 0.6), 1], [thud(0.14, 260, 30), 1.6]), 0.34 + k * 0.066 + R() * 0.03, 0.75, k * 0.2 - 0.9); return done(S, 0.4);
}
function birthday() { // the tune everybody knows, on three kazoos and a drum
  const B = 0.36, S = stereo(5.1), nose = (f) => peak(1050, 480)(f) + 0.6 * peak(2750, 850)(f) + 0.14, TUNE = [[392, 0, 0.75], [392, 0.75, 0.25], [440, 1, 1], [392, 2, 1], [523.3, 3, 1], [493.9, 4, 2], [392, 6, 0.75], [392, 6.75, 0.25], [440, 7, 1], [392, 8, 1], [587.3, 9, 1], [523.3, 10, 2]];
  for (const [f, b, l] of TUNE) for (const [m, a, pan, late] of [[1, 0.5, -0.45, 0], [1.006, 0.42, 0.45, 0.012], [2, 0.2, 0, 0.006]]) { const len = l * B * 0.9; place(S, reed(len, (t) => f * m * (1 - 0.07 * Math.exp(-t * 45) + 0.008 * Math.sin(TAU * 6 * t)), (t) => Math.min(1, t * 70) * Math.min(1, (len - t) * 24), nose, 12), b * B + late, a, pan); }
  for (let b = 1; b < 12; b++) { const v = b >= 4 && b < 10, one = b % 3 === 1; if (one) { drum(S, b * B, 0.42); const f = v ? 98 : 130.8; place(S, slide(0.3, () => f, (t) => Math.min(1, t * 90) * Math.exp(-t * 7), (p) => Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p)), b * B, 0.42); } else for (const m of v ? [67, 71, 74] : [67, 72, 76]) place(S, pluck(m), b * B, 0.2, 0.3); } clash(S, 10 * B, 0.35); return done(S, 0.25, 1);
}
function squish() { const S = stereo(0.55), am = low(noise(secs(0.4)), 70); level(am, 1); place(S, thud(0.3, 850, 25), 0, 2); place(S, shape(band(noise(am.length), 1900, 0.6), (t) => Math.exp(-t * 16) * (0.6 + 0.6 * am[(t * RATE) | 0])), 0, 1.1); bits(S, 16, 900, 3000, 300, 600, 0.3, 0.02, 0.3); bits(S, 24, 4200, 9000, 800, 1500, 0.22, 0, 0.35); return done(S); } // a cupcake
function cups() { // paper cups knocked flying
  const S = stereo(0.85); for (let j = 0; j < 3; j++) { const f = rnd(430, 760), pan = rnd(-0.7, 0.7); let at = j * rnd(0.02, 0.07), gap = rnd(0.13, 0.2), a = 1; while (gap > 0.035 && at < 0.7) { place(S, strike([[f, 62, 0.8], [f * 1.83, 95, 0.55], [f * 3.1, 150, 0.35]].map(([q, k, g]) => [q * rnd(0.98, 1.02), k, g * a]), 0.1), at, 1, pan); place(S, puff(0.05, 1700, 110), at, a * 1.3, pan); at += gap; gap *= 0.64; a *= 0.55; } } return done(S);
}

/* ---------- Marble maze ---------- */
function tip() { // the whole board leaning: wood groaning, and the knob being turned
  const len = 1.5, S = stereo(len), lo = rnd(230, 300); for (const [f0, f1, r0, a, pan] of [[lo, lo * 2.1, 24, 1, -0.3], [lo * 2.7, lo * 4, 37, 0.35, 0.35]]) { let p = 0; for (let i = 0; i < secs(len - 0.15); i++) { const t = i / RATE, u = t / len; p += (r0 * (0.75 + 1.1 * Math.sin(Math.PI * u) + 0.12 * Math.sin(t * 23))) / RATE; if (p >= 1) { p -= 1; const e = Math.sin(Math.PI * u) ** 0.8 * a; place(S, ping(rnd(f0, f1), rnd(80, 150), 0.7 * e), t, 1, pan); place(S, ping(rnd(f0, f1) * 1.9, rnd(140, 240), 0.3 * e), t, 1, pan); } } }
  place(S, shape(low(noise(secs(len)), 105), (t) => Math.sin((Math.PI * t) / len) ** 1.5), 0, 2.4); for (let k = 0; k < 5; k++) place(S, strike([[1900, 190, 0.5], [3100, 290, 0.3]], 0.04), k * 0.075, 0.5, 0.6); return done(S, 0.2, 1.1);
}
const click = (m, a = 1) => strike([[3300 * m, 120, 1], [5350 * m, 180, 0.6], [8100 * m, 290, 0.35], [1640 * m, 130, 0.3], [430, 75, 0.09]].map(([f, k, g]) => [f, k, g * a]), 0.13); // glass on glass, on wood
const marble = () => { const d = click(rnd(0.92, 1.08)); for (let i = 0; i < 200; i++) d[i] += N() * 0.35 * (1 - i / 200) ** 2; return tail(level(d), 0.03); };
function sink() { // round the rim, down the hole, and into the box underneath
  const S = stereo(1.5); for (let k = 0; k < 4; k++) place(S, strike([[540, 60, 0.6], [1250, 90, 0.4]], 0.08), k * 0.045, 0.7, k % 2 ? 0.5 : -0.5);
  place(S, slide(0.66, (t) => (1250 * Math.exp(-t * 2.9) + 150) * (1 + 0.02 * Math.sin(TAU * 21 * t)), (t) => 0.6 * Math.min(1, t * 26) * Math.min(1, (0.66 - t) * 16), (p) => Math.sin(p) + 0.16 * Math.sin(3 * p)), 0.12); place(S, shape(band(noise(secs(0.6)), 1500, 1), (t) => Math.min(1, t * 12) * Math.exp(-t * 4) * 0.35), 0.12);
  for (const [at, a] of [[0.83, 1], [0.95, 0.5], [1.03, 0.32], [1.09, 0.2]]) { place(S, strike([[148, 20, 1], [312, 28, 0.7], [605, 44, 0.45], [1130, 70, 0.28]], 0.3), at, 1.1 * a); place(S, thud(0.08, 1300, 70), at, 1.3 * a); } return done(S, 0.12);
}
function spill() { // the tin goes over
  const S = stereo(2.9), m = rnd(0.95, 1.05); for (const [at, a] of [[0, 1], [0.16, 0.5], [0.27, 0.3]]) place(S, strike([[395, 9, 0.9], [962, 13, 0.75], [1685, 18, 0.6], [2840, 26, 0.42], [4420, 40, 0.28]].map(([f, k, g]) => [f * m, k, g * a]), 0.9), at, 0.8, at ? 0.3 : -0.2); place(S, sub(0.25, 190, 80, 30, 15), 0, 0.7);
  place(S, shape(band(noise(secs(2.7)), 330, 0.6), (t) => Math.min(1, t * 5) * Math.exp(-t * 1.25)), 0.08, 1.1); for (let k = 0; k < 95; k++) { const at = 0.06 + R() ** 1.4 * 2.4; place(S, click(rnd(0.8, 1.35), 0.75 * Math.exp(-at * 0.8) * rnd(0.3, 1)), at, 0.55, rnd(-1, 1)); } return done(S, 0.35);
}
const roller = () => loopy([[(n) => band(n, 270, 0.9, true), 1.6], [(n) => band(n, 1200, 1.3, true), 0.32], [(n) => low(n, 95, true), 1.1]], 110, () => ping(rnd(1700, 4300), rnd(220, 520), 0.03 + R() ** 4 * 0.3)); // marbles rolling on wood
function peg() { const S = stereo(0.55), m = rnd(0.94, 1.06); place(S, strike([[590 * m, 34, 1], [1610 * m, 58, 0.6], [2950 * m, 95, 0.32]], 0.25), 0, 0.9); place(S, slide(0.5, (t) => 235 + 90 * Math.sin(TAU * 13 * t) * Math.exp(-t * 5), (t) => 0.55 * Math.min(1, t * 200) * Math.exp(-t * 8), (p) => Math.sin(p) + 0.4 * Math.sin(2 * p)), 0); place(S, thud(0.06, 1900, 90), 0, 1); return done(S); } // a springy wooden peg
const fluff = () => { const S = stereo(0.5); place(S, thud(0.4, 620, 13), 0, 2.4); place(S, puff(0.3, 1700, 20, 0.5), 0.01, 0.5); place(S, slide(0.3, (t) => 130 - 150 * t, (t) => Math.min(1, t * 90) * Math.exp(-t * 14)), 0, 0.5); return done(S); }; // a ball of fluff
const tile = (f, a) => strike([[f, 105, 1], [f * 2.31, 180, 0.6], [f * 4.2, 300, 0.32]].map(([q, k, g]) => [q, k, g * a]), 0.08);
function topple() { // two dozen dominoes going down in a row, to a little tune
  const S = stereo(2.2); for (let k = 0; k < 24; k++) { const pan = k / 11.5 - 1; place(S, tile(1180 + k * 16, rnd(0.75, 1)), k * 0.055, 0.7, pan); if (k % 3 === 2) place(S, pluck([72, 76, 79, 76, 79, 84, 79, 84][(k - 2) / 3]), k * 0.055, 0.55, pan * 0.6); } for (const m of [84, 88, 91]) place(S, pluck(m), 1.36, 0.6, (m - 87) / 6); clash(S, 1.36, 0.3); return done(S, 0.25, 1);
}
const tiles = () => { const S = stereo(0.75); for (let k = 0; k < 11; k++) place(S, tile(rnd(900, 1750), 1 - k * 0.07), k ? 0.01 + R() ** 1.3 * 0.55 : 0, 0.8, rnd(-0.9, 0.9)); place(S, thud(0.06, 1500, 80), 0, 0.9); return done(S); }; // dominoes and dice
function skittle() { // little wooden people bowled over
  const S = stereo(1), peep = (f, a) => strike([[f, 40, 1], [f * 2.62, 68, 0.6], [f * 5.1, 120, 0.3]].map(([q, k, g]) => [q, k, g * a]), 0.2); for (let j = 0; j < 3; j++) { const f = rnd(470, 900), pan = rnd(-0.8, 0.8); let at = j * 0.045 * rnd(0.7, 1.3), gap = rnd(0.13, 0.21), a = 1; while (gap > 0.03 && at < 0.85) { place(S, peep(f * rnd(0.98, 1.02), a), at, 0.8, pan); at += gap; gap *= 0.62; a *= 0.58; } } place(S, thud(0.07, 1400, 70), 0, 1); return done(S);
}

/* ---------- Science lab ---------- */
const zap = (p) => Math.sin(p + 2.1 * Math.sin(p * 2.01) + 0.6 * Math.sin(p * 0.5));
function shrink() { // up and away to nothing, ending in three tiny pips
  const S = stereo(0.95); for (const [m, pan] of [[1, -0.35], [1.012, 0.35]]) place(S, slide(0.52, (t) => 230 * m * 2 ** (6.4 * t), (t) => 0.55 * Math.min(1, t * 60) * Math.min(1, (0.52 - t) * 12) * (0.75 + 0.25 * Math.sin(TAU * 27 * t)), zap), 0, 1, pan); [[0.53, 2100], [0.61, 2650], [0.68, 3300]].forEach(([at, f], k) => place(S, ping(f, 42, 0.6 - k * 0.1, 3), at, 1, k * 0.4 - 0.4)); bits(S, 26, 3500, 9000, 220, 600, 0.25, 0.05, 0.6); return done(S, 0.08, 1);
}
function grow() { // down and out: something stretching, and then the weight of it
  const S = stereo(1.45); for (const [m, pan] of [[1, -0.3], [1.01, 0.3]]) place(S, slide(0.75, (t) => 470 * m * 2 ** (-3.3 * t), (t) => 0.5 * Math.min(1, t * 40) * Math.min(1, (0.75 - t) * 8) * (0.8 + 0.2 * Math.sin(TAU * 19 * t)), zap), 0, 1, pan);
  let p = 0; for (let i = 0; i < secs(0.62); i++) { const t = i / RATE; p += (26 + 70 * t) / RATE; if (p >= 1) { p -= 1; place(S, ping(rnd(420, 760) * (1 - 0.4 * t), rnd(70, 130), 0.4), t, 1, rnd(-0.4, 0.4)); } } place(S, sub(0.8, 125, 36, 7, 4.6), 0.56, 1.5); place(S, thud(0.3, 520, 17), 0.56, 1.6); return done(S, 0.2, 1.3);
}
const restore = () => { const S = stereo(0.4); place(S, slide(0.12, (t) => 950 - 5200 * t, (t) => Math.min(1, t * 600) * Math.exp(-t * 26)), 0, 1, -0.2); place(S, slide(0.18, (t) => 330 + 900 * t, (t) => 0.8 * Math.min(1, t * 400) * Math.exp(-t * 22)), 0.09, 1, 0.2); place(S, puff(0.05, 2400, 120), 0, 0.7); return done(S, 0.05); }; // back to normal: pop
function splat() { // run over by something huge: squashed flat, and a second later you spring back
  const S = stereo(1.6); place(S, sub(0.4, 160, 44, 24, 11), 0, 1.4); place(S, thud(0.2, 900, 26), 0, 2.2); place(S, puff(0.2, 1800, 26, 0.6), 0.01, 1.4); place(S, reed(0.24, (t) => 1650 - 4000 * t, (t) => Math.min(1, t * 90) * Math.min(1, (0.24 - t) * 14), (f) => peak(1700, 900)(f) + 0.2, 6), 0.04, 0.42);
  place(S, slide(0.24, (t) => 170 + 2300 * t, (t) => 0.7 * Math.min(1, t * 50) * Math.min(1, (0.24 - t) * 30), (p) => Math.sin(p) + 0.3 * Math.sin(2 * p)), 1.08); place(S, slide(0.1, (t) => 900 - 4000 * t, (t) => Math.min(1, t * 600) * Math.exp(-t * 34)), 1.32, 1); place(S, puff(0.05, 2400, 110), 1.32, 0.8); return done(S);
}
function crumple() { const S = scatter(0.85, 150, () => ping(rnd(1100, 5400), rnd(260, 720), 0.08 + R() ** 2 * 0.6), { when: () => R() ** 1.5 * 0.6 }), am = low(noise(secs(0.8)), 60); level(am, 1); for (const s of [0, 1]) { const g = shape(band(noise(am.length), 1750, 0.6), (t) => Math.exp(-t * 7) * Math.max(0, 0.35 + am[(t * RATE) | 0]) * 2.4); for (let i = 0; i < g.length; i++) S[s][i] += g[i]; } place(S, thud(0.2, 520, 24), 0, 1.8); return done(S); } // a paper cup, flattened
function squeeze() { const S = stereo(1.1), am = low(noise(secs(1)), 24); level(am, 1); for (const s of [0, 1]) { const g = sweep(1, 2600, 500, 4); for (let i = 0; i < g.length; i++) { const t = i / RATE; S[s][i] += g[i] * (0.6 + 0.6 * am[i]) * Math.min(1, t * 40) * Math.exp(-t * 4.6) * 1.8; } } place(S, thud(0.2, 420, 20), 0, 1.4); for (let k = 0; k < 26; k++) place(S, blub(), 0.03 + R() ** 1.4 * 0.75, 0.5, rnd(-0.9, 0.9)); return done(S, 0.15); } // a wet sponge
function boilover() { // a flask boiling up and over
  const S = two(() => { const n = noise(secs(1.3)), a = high(n, 3600), b = band(n, 700, 0.6); return a.map((v, i) => { const t = i / RATE, e = Math.min(1, t * 7) * Math.exp(-Math.max(0, t - 0.25) * 3.4); return v * e * 0.32 + b[i] * e * 0.9; }); }); for (let k = 0; k < 34; k++) { const at = R() ** 1.2; place(S, ping(rnd(260, 700) * (1 + at * 0.7), rnd(26, 60), rnd(0.25, 0.7) * (1.1 - at * 0.7), rnd(3, 9)), at * 1.0, 1, rnd(-0.9, 0.9)); } return done(S, 0.25);
}
function clank() { const S = stereo(0.95), m = rnd(0.95, 1.05); place(S, strike([[830, 13, 0.9], [2070, 19, 0.7], [3560, 28, 0.5], [5820, 44, 0.3]].map(([f, k, g]) => [f * m, k, g]), 0.7), 0, 0.8, -0.15); place(S, sub(0.14, 230, 110, 40, 30), 0, 0.7); bits(S, 12, 2900, 7600, 26, 90, 0.35, 0.02, 0.35); return done(S, 0.15); } // the centrifuge arm
function erupt() { // the volcano: a rumble, the bang, and foam everywhere
  const len = 3.2, flut = low(noise(secs(len)), 13); level(flut, 1); const S = two(() => { const n = noise(secs(len)), a = low(n, 135), b = band(n, 620, 0.5), c = high(n, 3400); return a.map((v, i) => { const t = i / RATE, u = t - 0.42, e = u < 0 ? 0 : Math.min(1, u * 60) * Math.exp(-u * 1.7); return v * 4.2 * Math.min(1, t * 3) * Math.exp(-Math.max(0, u) * 1.5) * (1 + 0.5 * flut[i]) + b[i] * e * 2.6 + c[i] * (e * 0.5 + (u > 0 ? 0.13 * Math.exp(-u * 0.9) : 0)); }); });
  place(S, sub(1.3, 130, 34, 7, 3), 0.42, 1.6); for (let k = 0; k < 80; k++) { const at = 0.1 + R() ** 1.2 * 2.6; place(S, ping(rnd(180, 760), rnd(22, 52), rnd(0.2, 0.6) * Math.exp(-at * 0.5), rnd(2, 8)), at, 1, rnd(-1, 1)); } return done(S, 0.5, 1.5);
}
const sheets = () => { const S = stereo(0.95); flicks(S, 20, 0, 0.75, 1, 900, 3600); place(S, puff(0.12, 1300, 30, 0.5), 0, 1.5); bits(S, 30, 2800, 7600, 700, 1500, 0.25, 0, 0.6); return done(S, 0.15); }; // a stack of papers
const bubbling = () => loopy([[(n) => band(n, 420, 0.6, true), 0.3], [(n) => high(n, 5200, true), 0.06]], 64, blub);
const whirr = () => { const len = 2, am = (t) => 0.55 + 0.45 * Math.sin(TAU * 11 * t); return level(two((s) => { const n = noise(secs(len)), a = band(n, 1500, 0.8, true), b = low(n, 260, true); return a.map((v, i) => { const t = i / RATE, p = TAU * 174 * t + 0.4 * Math.sin(TAU * 11 * t); return (Math.sin(p) + 0.5 * Math.sin(2 * p + s) + 0.3 * Math.sin(3 * p) + 0.16 * Math.sin(5 * p)) * 0.3 + (v * 1.3 + b[i]) * am(t + s * 0.02); }); })); }; // the centrifuge going round
const hum = () => { const S = two((s) => { const d = blank(2); for (let i = 0; i < d.length; i++) { const t = i / RATE, w = 1.6 * Math.sin(TAU * 5.5 * t); let y = 0; for (const [f, a] of [[330, 1], [495, 0.55], [660, 0.3], [990.5, 0.16]]) y += a * Math.sin(TAU * f * t + (w * f) / 330 + s * 0.8); d[i] = y * (0.75 + 0.25 * Math.sin(TAU * 1.5 * t + s * 1.6)); } return d; }), z = scatter(2, 40, () => ping(rnd(2600, 6800), rnd(200, 700), 0.05 + R() ** 3 * 0.4, rnd(-4, 4)), { wrap: true }); return level(S.map((d, s) => sum(d.length, [d, 1], [z[s], 1]))); }; // a ray

// name: [maker, how many versions, which maps, loops?]
const map = (maps, list) => Object.entries(list).map(([k, [make, n, loop]]) => [k, { make, n, only: maps, ...(loop ? { loop: true } : {}) }]);
export const mapSounds = () => Object.fromEntries([
  ...map(['cake'], { munch: [munch, 2], popper: [popper, 1], whoopee: [whoopee, 3], blower: [blower, 2], flare: [flare, 2], blowout: [blowout, 1], birthday: [birthday, 1], squish: [squish, 2], cups: [cups, 2] }),
  ...map(['cake', 'lab'], { jelly: [jelly, 2] }),
  ...map(['maze'], { tip: [tip, 3], marble: [marble, 4], sink: [sink, 1], spill: [spill, 1], roller: [roller, 1, true], peg: [peg, 2], fluff: [fluff, 1], topple: [topple, 1], skittle: [skittle, 2] }),
  ...map(['maze', 'chess'], { tiles: [tiles, 3] }),
  ...map(['lab'], { shrink: [shrink, 1], grow: [grow, 1], restore: [restore, 1], splat: [splat, 1], crumple: [crumple, 2], squeeze: [squeeze, 1], boilover: [boilover, 2], clank: [clank, 2], erupt: [erupt, 1], sheets: [sheets, 2], bubbling: [bubbling, 1, true], whirr: [whirr, 1, true], hum: [hum, 1, true] }),
]);
