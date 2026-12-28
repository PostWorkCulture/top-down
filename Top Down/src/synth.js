// Builds every sound as raw samples. No audio files and no browser needed, so
// the results can be measured in a test. The list at the bottom, SOUNDS, says
// what exists; synth-worker.js makes them all while the menu is up. Sounds that
// only one map needs are in synth-maps.js.
import { mapSounds } from './synth-maps.js';
import { jumpSounds } from './synth-jumps.js';
export const RATE = 44100;
export const HALF = RATE / 2;
const TAU = Math.PI * 2;
let seed = 7;
const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = () => R() * 2 - 1, mix = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + R() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const secs = (s, rate = RATE) => Math.round(s * rate), blank = (s, rate = RATE) => new Float32Array(secs(s, rate));

/* ---------- Tools ---------- */
const noise = (len) => { const d = new Float32Array(len); for (let i = 0; i < len; i++) d[i] = N(); return d; };
// Scales a sound (or both sides of a stereo one together) to a peak.
function level(d, peak = 0.9) { const c = Array.isArray(d) ? d : [d]; let m = 1e-9; for (const a of c) for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i])); for (const a of c) for (let i = 0; i < a.length; i++) a[i] *= peak / m; return d; }
// Same loudness for everything in a family, with the odd peak rounded off.
function loud(d, rms, peak = 0.9) { const c = Array.isArray(d) ? d : [d]; let e = 0, n = 0; for (const a of c) { let dc = 0; for (let i = 0; i < a.length; i++) dc += a[i]; dc /= a.length; for (let i = 0; i < a.length; i++) { a[i] -= dc; e += a[i] * a[i]; } n += a.length; } const g = rms / Math.sqrt(e / n + 1e-12); for (const a of c) for (let i = 0; i < a.length; i++) { const v = a[i] * g; a[i] = Math.abs(v) < peak * 0.6 ? v : Math.sign(v) * peak * (0.6 + 0.4 * Math.tanh((Math.abs(v) / peak - 0.6) / 0.4)); } return d; }
// Two-pole filters. Loops run twice so the ends meet.
function biquad(d, b0, b1, b2, a0, a1, a2, loop) {
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; const out = new Float32Array(d.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let pass = loop ? 0 : 1; pass < 2; pass++) for (let i = 0; i < d.length; i++) { const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
function band(d, freq, q, loop = false, rate = RATE) { const w = (TAU * freq) / rate, al = Math.sin(w) / (2 * q); return biquad(d, al, 0, -al, 1 + al, -2 * Math.cos(w), 1 - al, loop); }
function low(d, freq, loop = false, rate = RATE, q = 0.7) { const w = (TAU * freq) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q); return biquad(d, (1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al, loop); }
function high(d, freq, loop = false, rate = RATE, q = 0.7) { const w = (TAU * freq) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q); return biquad(d, (1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al, loop); }
const sum = (len, ...parts) => { const o = new Float32Array(len); for (const [d, g] of parts) for (let i = 0, n = Math.min(len, d.length); i < n; i++) o[i] += d[i] * g; return o; };
const shape = (d, f, rate = RATE) => { for (let i = 0; i < d.length; i++) d[i] *= f(i / rate); return d; };
const drive = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); return d; };
const tail = (d, s = 0.05, rate = RATE) => { for (const a of Array.isArray(d) ? d : [d]) { const n = Math.min(a.length, secs(s, rate)); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; } return d; };
const two = (f) => [f(0), f(1)];
const ends = (d, at, g, gain, wrap) => { const n = d.length; for (let i = 0; i < g.length; i++) { let k = at + i; if (k >= n) { if (!wrap) return; k %= n; } d[k] += g[i] * gain; } };
// Adds a mono sound into a stereo one, placed left (-1) to right (1).
const place = (S, g, at, gain = 1, pan = 0, wrap = false) => { const a = ((pan + 1) * Math.PI) / 4, i = Math.max(0, Math.round(at * RATE)); ends(S[0], i, g, gain * Math.cos(a), wrap); ends(S[1], i, g, gain * Math.sin(a), wrap); };
const ping = (freq, decay, amp, slide = 0, rate = RATE) => { const n = Math.round((rate * 5) / decay), g = new Float32Array(n), a = Math.exp(-decay / rate); let p = R() * TAU, e = amp; for (let i = 0; i < n; i++) { p += (TAU * freq * (1 + (slide * i) / rate)) / rate; e *= a; g[i] = Math.sin(p) * e * Math.min(1, i / 14); } return g; };
// Many small sounds scattered across a loop or a burst, left to right.
function scatter(len, count, make, { wrap = false, when = R, width = 0.9 } = {}) { const S = two(() => blank(len)); for (let k = 0; k < count; k++) place(S, make(k), when(k) * len, 1, rnd(-width, width), wrap); return S; }
// A row of tuned resonators struck by a signal: how panels, bells and boards ring.
function ring(exc, modes, len = exc.length) {
  const S = two(() => new Float32Array(len));
  for (const [f, k, g, pan = 0] of modes) {
    if (f > RATE * 0.45) continue; const r = Math.exp(-k / RATE), a1 = 2 * r * Math.cos((TAU * f) / RATE), a2 = -r * r, s = Math.sin((TAU * f) / RATE), a = ((pan + 1) * Math.PI) / 4, gl = g * Math.cos(a) * s, gr = g * Math.sin(a) * s; let y1 = 0, y2 = 0;
    for (let i = 0; i < len; i++) { const y = (i < exc.length ? exc[i] : 0) + a1 * y1 + a2 * y2; y2 = y1; y1 = y; S[0][i] += y * gl; S[1][i] += y * gr; }
  }
  return S;
}
// Noise whose brightness falls (or rises) from f0 to f1
function sweep(len, f0, f1, k, src = noise(secs(len))) { const d = new Float32Array(src.length); let y = 0, z = 0; for (let i = 0; i < d.length; i++) { const a = 1 - Math.exp((-TAU * (f1 + (f0 - f1) * Math.exp((-i / RATE) * k))) / RATE); y += a * (src[i] - y); z += a * (y - z); d[i] = z; } return d; }
// A falling sine: the weight under every impact
function sub(len, f0, f1, k, decay) { const d = blank(len); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t * k))) / RATE; d[i] = Math.sin(p) * Math.exp(-t * decay); } return tail(d, len * 0.3); }

/* ---------- Engines ---------- */
// Each firing sends a pulse down an exhaust pipe, which echoes back and forth and
// gives the engine its voice. Two pipes with uneven firing make a V8 burble.
// Every car is recorded at three speeds, on and off the throttle, and the game
// fades between them, so the pipes do not change size as the engine revs.
//  beat: strength of each cylinder   late: how unevenly they fire   bank: which pipe
//  pipe: pipe lengths in metres      grit: roughness                bright: how open the exhaust is
//  whine: supercharger or gears [times firing rate, amount]         diesel: clatter
//  bang: how long each firing lasts, short for a racing engine and long for a truck. 1 if left out
//  level: turned down, for engines so high they sound louder than they are
//  hybrid: electric motor [times firing rate, amount], as loud off the throttle as on it
//  turbo: size of the blow-off   pops: chance of a bang when you lift off   shift: chance of one on a gear change
export const ENGINES = [
  { beat: [1, 0.8, 0.95, 0.74], late: [0, 0.07, 0, 0.06], bank: [0, 1, 1, 0], pipe: [1.15, 1.45], grit: 0.5, bright: 0.9, whine: [6.2, 0.05], pitch: 1.0, pops: 0.7, turbo: 1 }, // Trax: turbo flat-four
  { beat: [1, 0.72, 0.9, 1, 0.66, 0.95, 0.7, 0.84], late: [0, 0.05, -0.04, 0, 0.06, 0, -0.05, 0.03], bank: [0, 1, 0, 0, 1, 0, 1, 1], pipe: [1.9, 2.25], grit: 0.55, bright: 0.75, whine: [5.1, 0.11], pitch: 0.76, pops: 0.6 }, // Mustwang: supercharged V8
  { beat: [1, 0.95, 0.98, 0.93, 1, 0.94, 0.97, 0.95], late: [0, 0, 0.01, 0, 0, 0.01, 0, 0], bank: [0, 1, 0, 1, 0, 1, 0, 1], pipe: [0.75, 0.8], grit: 0.24, bright: 1.1, bang: 0.66, whine: [12.4, 0.06], hybrid: [5.3, 0.11], pitch: 1.5, pops: 0.15, turbo: 0.7 }, // Le Mental: endurance race V8, turbo and hybrid
  { beat: [1, 0.62, 0.9, 0.56], late: [0, 0.1, 0.02, 0.08], bank: [0, 1, 0, 1], pipe: [0.8, 0.86], grit: 0.55, bright: 0.85, pitch: 0.94, pops: 0.8 }, // Stag: air-cooled flat-four
  { beat: [1, 0.78], late: [0, 0.12], bank: [0, 0], pipe: [0.62, 0.62], grit: 0.5, bright: 0.85, pitch: 1.12, pops: 0.5 }, // Scorpion: buggy twin
  { beat: [1, 0.74, 0.92, 0.7, 0.98, 0.78], late: [0, 0.03, 0, 0.04, 0, 0.02], bank: [0, 1, 0, 1, 0, 1], pipe: [4.1, 4.4], grit: 0.6, bright: 0.4, bang: 1.8, whine: [19, 0.07], diesel: 1.2, pitch: 0.47, pops: 0.1, turbo: 1.5 }, // Juggernaut: monster truck, twin turbos, two tall stacks
  { beat: [1, 0.88, 0.95, 0.84, 0.98, 0.86], late: [0, 0.02, 0, 0.03, 0, 0.02], bank: [0, 1, 0, 1, 0, 1], pipe: [2.3, 2.6], grit: 0.65, bright: 0.7, whine: [11.3, 0.09], diesel: 1, pitch: 0.7, pops: 0.1, turbo: 1 }, // Bonecrusher: big diesel
  { beat: [1, 0.92, 0.97, 0.9, 0.99, 0.93], late: [0, 0.01, 0, 0.015, 0, 0.01], bank: [0, 1, 0, 1, 0, 1], pipe: [2.25, 2.9], grit: 0.42, bright: 0.85, bang: 0.9, whine: [8.6, 0.09], pitch: 1.16, pops: 1, turbo: 1.6, shift: 0.6 }, // Stonx: straight six, one enormous turbo
  { volt: 1, whine: [9, 0.4], pitch: 1.05, pops: 0 }, // Neon: electric
  { beat: [1, 0.74, 0.92, 0.98, 0.52, 0.94, 0.72, 0.86], late: [0, 0.06, -0.04, 0, 0.1, 0.01, -0.05, 0.04], bank: [0, 1, 0, 0, 1, 0, 1, 1], pipe: [1.3, 1.46], grit: 0.6, bright: 0.7, bang: 1.1, diesel: 0.16, pitch: 0.92, pops: 0.45 }, // The Cops: tired V8 with side pipes and ticking tappets
  { beat: [1, 0.8, 0.95, 0.76, 0.98, 0.84, 0.92, 0.78, 0.97, 0.82], late: [0, 0.05, 0, 0.04, 0, 0.05, 0, 0.04, 0, 0.05], bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], pipe: [0.65, 0.73], grit: 0.36, bright: 1.0, bang: 0.62, level: 0.9, pitch: 1.8, pops: 0.7, shift: 0.15 }, // Vicious: V10 with open trumpets
  { beat: [1, 0.9, 0.96, 0.88, 0.98, 0.92, 0.95, 0.89, 0.97, 0.91], late: [0, 0.02, 0, 0.02, 0, 0.02, 0, 0.02, 0, 0.02], bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], pipe: [0.35, 0.44], grit: 0.18, bright: 1.2, bang: 0.32, level: 0.8, whine: [3, 0.05], pitch: 3.7, pops: 0.3, shift: 0.1 }, // Apex: Grand Prix car
  { beat: [1, 0.86], late: [0, 0.03], bank: [0, 1], pipe: [0.92, 0.98], grit: 0.5, bright: 1.05, bang: 0.8, pitch: 1.3, pops: 0.8 }, // Ton Up: racing twin on open megaphones
  { beat: [1, 0.9], late: [0, 0.02], bank: [0, 0], pipe: [0.7, 0.7], grit: 0.6, bright: 0.9, bang: 1.1, pitch: 0.82, pops: 0.6 }, // Roost: big single cylinder
  { beat: [1, 0.92], late: [0, 0.02], bank: [0, 0], pipe: [0.84, 0.84], grit: 0.65, bright: 0.95, bang: 1.2, pitch: 0.76, pops: 0.7 }, // Holeshot: big four-stroke single
  { beat: [1, 0.9], late: [0, 0.02], bank: [0, 0], pipe: [0.62, 0.62], grit: 0.55, bright: 1.0, bang: 0.95, pitch: 0.98, pops: 0.6 }, // Scrub: smaller four-stroke single, revving higher
  { beat: [1, 0.7], late: [0, 0.06], bank: [0, 0], pipe: [0.5, 0.5], grit: 0.42, bright: 1.2, bang: 0.5, level: 0.85, pitch: 1.55, pops: 0.25 }, // Kicker: two-stroke, firing every turn
  { beat: [1, 0.74], late: [0, 0.05], bank: [0, 0], pipe: [0.42, 0.42], grit: 0.4, bright: 1.25, bang: 0.42, level: 0.82, pitch: 1.95, pops: 0.2 }, // Berm: small two-stroke, higher still
  { beat: [1, 0.6], late: [0, 0.1], bank: [0, 0], pipe: [0.66, 0.66], grit: 0.6, bright: 0.9, bang: 0.62, pitch: 1.3, pops: 0.4 }, // Twinshock: old air-cooled two-stroke, lumpy
  { volt: 1, whine: [7.5, 0.34], pitch: 1.2, pops: 0 }, // Hush: electric
];
export const REVS = [56, 100, 176]; // firings a second of the three recordings, before each car's own pitch
export function engine(E, k, hard) {
  const fire = REVS[k] * E.pitch, per = RATE / fire, group = E.beat?.length || 8, fires = Math.max(3, Math.round((1.15 * fire) / group)) * group, len = Math.round(fires * per), turns = (x) => Math.max(1, Math.round(x * fires));
  if (E.volt) return electric(E, len, turns, hard);
  const pipes = two(() => new Float32Array(len)), knock = new Float32Array(len), size = E.bang ?? 1, rise = (hard ? 0.00055 : 0.0011) * size, fall = (hard ? 0.0026 : 0.0032) * size, span = Math.round(RATE * fall * 6);
  for (let f = 0; f < fires; f++) {
    const c = f % group, amp = E.beat[c] * rnd(0.88, 1.06), at = Math.round((f + E.late[c] + N() * 0.012) * per) + len, d = pipes[E.bank[c]], g = E.grit * (hard ? 1 : 0.45);
    for (let i = 0; i < span; i++) { const t = i / RATE, e = Math.min(1, t / rise) * Math.exp(-t / fall); d[(at + i) % len] += amp * e * (1 - 0.32 * Math.sin((t * 900) / size) + N() * g); }
    if (E.diesel) { const p = ping(rnd(1500, 2900) / size ** 0.6, rnd(260, 420) / size ** 0.6, 0.5 * E.diesel * rnd(0.5, 1)); for (let i = 0; i < p.length; i++) knock[(at + i) % len] += p[i]; }
  }
  const out = new Float32Array(len);
  pipes.forEach((x, b) => { // echo inside the pipe, darker each time round
    const D = Math.max(8, Math.round((2 * E.pipe[b] * RATE) / 360)), line = new Float32Array(D), a = 1 - Math.exp((-TAU * (hard ? 3400 : 1500) * E.bright) / RATE), back = hard ? 0.8 : 0.72; let lp = 0, q = 0, last = 0;
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < len; i++) { lp += a * (line[q] - lp); const y = x[i] - back * lp; line[q] = y; q = (q + 1) % D; if (pass === 2) out[i] += y * 0.55 + (y - last) * 2.1 * E.bright * (hard ? 1 : 0.45); last = y; }
  });
  let d = high(low(out, (hard ? 6200 : 1700) * E.bright, true), 34, true); level(d, hard ? 2.3 : 1.3); drive(d, 1);
  // Intake: air pulled in once per firing
  const air = band(noise(len), 340 + fire * 2.2, 0.8, true); for (let i = 0; i < len; i++) { const u = (i / per) % 1; d[i] += air[i] * (hard ? 0.55 : 0.12) * (0.4 + 0.6 * Math.sin(Math.PI * u)); }
  if (E.diesel) d = sum(len, [d, 1], [knock, hard ? 0.5 : 0.62]);
  if (E.whine) whine(d, turns(E.whine[0]), E.whine[1] * (hard ? 1 : 0.3), len); if (E.hybrid) whine(d, turns(E.hybrid[0]), E.hybrid[1], len);
  return loud(d, (hard ? 0.26 : 0.2) * (E.level ?? 1));
}
function whine(d, cyc, amt, len) { const w = low(noise(len), 9, true); level(w, 1); for (let i = 0; i < len; i++) { const p = (TAU * cyc * i) / len + w[i] * 1.6; d[i] += amt * (Math.sin(p) + 0.45 * Math.sin(2 * p + 0.4) + 0.22 * Math.sin(3 * p)) * (0.85 + 0.15 * w[i]); } }
function electric(E, len, turns, hard) {
  const d = new Float32Array(len), w = low(noise(len), 7, true), r = E.whine[0]; level(w, 1);
  for (const [m, a, fm] of [[0.5, 0.75, 0.4], [1, 0.55, 0.6], [2, 0.3, 0.8], [r, 0.3, 1.4], [r + 1, 0.16, 1.4], [r * 2 + 1, 0.12, 1.8], [r * 3, 0.06, 2.4]]) { const c = turns(m), h = turns(0.5), g = a * (m > 4 && !hard ? 0.4 : 1); for (let i = 0; i < len; i++) d[i] += g * Math.sin((TAU * c * i) / len + fm * Math.sin((TAU * h * i) / len) + w[i] * 1.2); }
  const zap = scatter(len / RATE, hard ? 70 : 14, () => ping(rnd(2400, 6500), rnd(300, 900), rnd(0.05, 0.3), rnd(-3, 3)), { wrap: true })[0], hum = band(noise(len), 900, 0.6, true);
  return loud(drive(sum(len, [d, 0.7], [zap, 1], [hum, hard ? 0.9 : 0.3]), 1.1), hard ? 0.24 : 0.18);
}
// Turbo flame: a jet roar that flutters
export const flame = () => { const flut = low(noise(RATE * 2), 34, true); level(flut, 1); return level(two(() => { const n = noise(RATE * 2), d = sum(RATE * 2, [low(n, 420, true), 2.2], [band(n, 1500, 0.6, true), 0.9], [high(n, 5200, true), 0.12]); for (let i = 0; i < d.length; i++) d[i] *= 1 + flut[i] * 0.55; return drive(d, 1.6); })); };
export function ignite() { const S = two(() => { const a = sweep(1.1, 5200, 500, 4.5); return shape(a, (t) => Math.min(1, t * 160) * Math.exp(-t * 3.4) * 2.4); }); const b = sub(0.6, 130, 46, 16, 8); place(S, b, 0, 1.1); place(S, pops(), 0.02, 0.5, -0.3); return tail(level(S.map((d) => drive(d, 1.5)))); }
export function blowoff() { return level(two(() => { const a = high(noise(secs(0.5)), 2100); return shape(a, (t) => Math.min(1, t * 90) * Math.exp(-t * 8) * (0.55 + 0.45 * Math.cos(TAU * 23 * t * (1 - t * 0.5)))); })); }
export function clunk() { const d = sub(0.12, 190, 90, 60, 44); return level(sum(d.length, [d, 1], [ping(2100, 260, 0.35), 1], [shape(low(noise(d.length), 1800), (t) => Math.exp(-t * 90)), 1.2])); }

/* ---------- Tyres, ground and air ---------- */
// Rubber: several tyres sticking and slipping at slightly different pitches
function howl(len, base, wrap, bend = () => 1) {
  const n = secs(len), S = two(() => new Float32Array(n));
  for (const [m, a, pan] of [[1, 1, -0.5], [1.043, 0.85, 0.5], [1.49, 0.5, 0.2], [0.76, 0.5, -0.2]]) {
    const rough = low(noise(n), 28, wrap), fast = low(noise(n), 210, wrap); level(rough, 1); level(fast, 1); const cyc = Math.round(base * m * len), g = new Float32Array(n); let p = 0;
    for (let i = 0; i < n; i++) { p += (TAU * cyc * bend(i / RATE)) / n; const q = p + rough[i] * 7 + fast[i] * 0.5; g[i] = (Math.sin(q + 0.85 * Math.sin(q)) + 0.3 * Math.sin(2 * q + rough[i])) * a * (0.6 + 0.4 * rough[i]); }
    place(S, g, 0, 1, pan);
  }
  return S;
}
export const squeal = () => { const h = howl(2, 860, true); return level(h.map((d) => sum(d.length, [d, 0.4], [band(noise(d.length), 2700, 0.9, true), 0.8]))); };
export const scrub = () => { const flut = low(noise(RATE * 2), 40, true); level(flut, 1); return level(two(() => { const n = noise(RATE * 2), d = sum(RATE * 2, [band(n, 980, 1.1, true), 1.4], [band(n, 2100, 1.4, true), 0.7], [low(n, 240, true), 0.9]); for (let i = 0; i < d.length; i++) d[i] *= 1 + flut[i] * 0.4; return d; })); };
export function screech() { const f = rnd(780, 980), S = howl(1.15, f, false, (t) => 1.12 - t * 0.28 + 0.05 * Math.sin(t * 19)); return tail(level(S.map((d) => { const h = band(noise(d.length), 2400, 0.8); return shape(sum(d.length, [d, 0.5], [h, 1]), (t) => Math.min(1, t * 40) * Math.exp(-Math.max(0, t - 0.45) * 5)); }))); }
const loopy = (parts, count, make) => { const S = count ? scatter(2, count, make, { wrap: true }) : two(() => blank(2)); return level(S.map((s) => { const n = noise(RATE * 2); return sum(RATE * 2, [s, 1], ...parts.map(([f, g]) => [f(n), g])); })); };
export const gravel = () => loopy([[(n) => band(n, 420, 0.7, true), 1.2], [(n) => low(n, 120, true), 1.6], [(n) => band(n, 3400, 0.6, true), 0.25]], 620, () => ping(rnd(500, 3400), rnd(160, 460), 0.12 + R() ** 4 * 1.1));
export const crunch = () => loopy([[(n) => band(n, 900, 0.6, true), 0.6], [(n) => low(n, 170, true), 0.9]], 1100, () => ping(rnd(1400, 6200), rnd(420, 1100), 0.08 + R() ** 5 * 0.9));
export const hiss = () => loopy([[(n) => band(n, 1700, 0.5, true), 1], [(n) => low(n, 220, true), 1.6], [(n) => high(n, 5200, true), 0.3]], 260, () => ping(rnd(3000, 7000), rnd(700, 1400), 0.05 + R() ** 3 * 0.25));
const blub = () => ping(rnd(240, 1150), rnd(24, 62), rnd(0.12, 0.5), rnd(2, 8));
export const rush = () => loopy([[(n) => band(n, 1100, 0.45, true), 1.1], [(n) => band(n, 4200, 0.6, true), 0.55], [(n) => low(n, 200, true), 0.8]], 130, blub);
export const goo = () => loopy([[(n) => band(n, 260, 0.6, true), 1.6]], 170, blub); // tyres in syrup
export const smear = () => loopy([[(n) => band(n, 640, 0.9, true), 1.3], [(n) => low(n, 160, true), 0.9], [(n) => band(n, 2350, 11, true), 0.55], [(n) => band(n, 3900, 14, true), 0.35]], 70, () => ping(rnd(300, 900), rnd(40, 90), rnd(0.08, 0.3), rnd(-3, 2))); // tyres in butter, with the knife singing underneath
export const rolling = () => loopy([[(n) => low(n, 150, true), 2.2], [(n) => band(n, 720, 0.7, true), 0.7], [(n) => band(n, 2400, 0.6, true), 0.16]], 0); // tyres on tarmac
export const wind = () => { const gust = low(noise(RATE * 3), 2.2, true); level(gust, 1); return level(two((s) => { const n = noise(RATE * 3), a = band(n, 520, 0.5, true), b = band(n, 1500, 0.8, true); return a.map((v, i) => v * (0.8 + 0.3 * gust[i]) + b[i] * (0.5 + 0.5 * gust[(i + s * 9000) % gust.length]) * 0.8); })); };
export const surf = () => { const len = RATE * 6; return level(two((s) => { const n = noise(len), a = band(n, 560, 0.4, true), b = band(n, 2800, 0.5, true), c = low(n, 130, true); return a.map((v, i) => { const t = (TAU * i) / len, w = 0.5 - 0.5 * Math.cos(t - s * 0.5), f = 0.5 - 0.5 * Math.cos(t * 2 + 1 - s * 0.7); return v * (0.35 + w) + b[i] * w * f + c[i] * (0.4 + w) * 0.8; }); })); };
export const grind = () => { // bodywork dragged along a wall
  const rough = low(noise(RATE * 2), 46, true), exc = noise(RATE * 2); level(rough, 1); for (let i = 0; i < exc.length; i++) exc[i] *= 0.35 + Math.max(0, rough[i]) * 1.4;
  const S = two(() => new Float32Array(RATE * 2)); for (let k = 0; k < 15; k++) { const f = 420 * 1.21 ** k * rnd(0.94, 1.06), r = band(exc, f, 14, true); place(S, r, 0, 2.4 / (1 + k * 0.13), rnd(-0.8, 0.8)); }
  const body = band(exc, 900, 0.5, true); return level(S.map((d) => drive(sum(d.length, [d, 0.7], [body, 0.8]), 1.4)));
};

/* ---------- Crashes ---------- */
// size 0 a nudge, 1 a knock, 2 a proper crash. Soft on purpose: weight and a dull
// give in the bodywork, like a padded thud. Nothing here rings, or it turns clanky.
export function crash(size = 1) {
  const len = [0.32, 0.55, 1][size], a = rnd(0.9, 1.12), S = two(() => blank(len));
  const pad = (at, amp, f, k, pan) => place(S, shape(low(band(noise(secs(0.3)), f, 0.6), f * 2.4), (t) => Math.min(1, t * 420) * Math.exp(-t * k)), at, amp, pan); // muffled bump
  place(S, sub(len, [160, 146, 128][size] * a, [84, 68, 50][size], 30, [28, 20, 12][size]), 0, 0.36);
  pad(0, 1.7, 470 * a, [40, 28, 19][size], -0.2); pad(rnd(0.008, 0.016), 1.4, 700 * a, [46, 32, 23][size], 0.25); // the two sides meet a hair apart
  for (let k = 0; k < 4 + size * 2; k++) place(S, ping(rnd(190, 720) * a, rnd(50, 84) - size * 8, rnd(0.08, 0.2)), rnd(0, 0.02), 1, rnd(-0.6, 0.6)); // panels, too damped to ring
  for (let k = 0; k < [0, 5, 14][size]; k++) { const u = R() ** 1.4; pad(0.03 + u * [0, 0.12, 0.4][size], rnd(0.4, 1) * (1 - u * 0.7), rnd(480, 1250), rnd(45, 90), rnd(-0.7, 0.7)); } // crumpling
  if (size) place(S, shape(band(noise(secs(len)), 850, 0.6), (t) => Math.min(1, t * 60) * Math.exp(-t * [0, 15, 8][size])), 0.01, 0.4, rnd(-0.3, 0.3)); // paint on paint
  return tail(level(S.map((d) => low(d, [2200, 2500, 2800][size]))), 0.1);
}
export const fender = () => crash(0);
export const wreck = () => crash(2);
// Body panels as [frequency, decay, amount, pan], lower for a big flat one like a roof
const panels = (count, base, damp) => Array.from({ length: count }, () => { const m = 1 + Math.floor(R() * 5), q = 1 + Math.floor(R() * 4), f = base * (m * m + 1.7 * q * q) * rnd(0.95, 1.05) + 70; return [f, damp + f / 150, 1.5 / (1 + f / 1300), rnd(-0.8, 0.8)]; });
const hits = (d, list) => { for (const [at, amp, w] of list) { const a = Math.round(at * RATE), m = Math.round(w * RATE); for (let i = 0; i < m && a + i < d.length; i++) d[a + i] += N() * amp * (1 - i / m) ** 2; } return d; };
export function heave() { // a car going over: bodywork groans, air beats past it, loose bits fly out
  const len = 1.2, n = secs(len), exc = blank(len); let p = 0;
  for (let i = 0; i < n * 0.6; i++) { const t = i / RATE; p += (105 - 95 * t + 14 * Math.sin(t * 31)) / RATE; if (p >= 1) { p -= 1; hits(exc, [[t, rnd(0.5, 1) * Math.exp(-t * 2.6), 0.0012]]); } }
  const S = ring(exc, panels(14, 62, 26)); level(S, 0.8); place(S, sub(0.55, 128, 44, 15, 8), 0, 1);
  const turn = 2.6; for (const s of [0, 1]) { const a = band(noise(n), 520, 0.7), b = band(noise(n), 1500, 0.8); for (let i = 0; i < n; i++) { const t = i / RATE, w = (0.5 - 0.5 * Math.cos(TAU * turn * t + s * 1.5)) ** 2; S[s][i] += (a[i] * 1.6 + b[i] * w) * w * Math.min(1, t * 9) * Math.exp(-Math.max(0, t - 0.55) * 5) * 1.5; } }
  for (let k = 0; k < 30; k++) place(S, ping(rnd(1500, 7200), rnd(60, 260), 0.03 + R() ** 2 * 0.16), 0.04 + R() ** 1.4 * 0.8, 1, rnd(-1, 1));
  return tail(level(S.map((d) => drive(d, 1.25))), 0.2);
}
export function slam() { // and coming down: roof, then sill, then wheels, then a slide on its panels
  const len = 1.9, beats = [[0, 1.2, 0.007], [rnd(0.07, 0.1), 0.7, 0.005], [rnd(0.17, 0.22), 0.9, 0.006], [rnd(0.33, 0.42), 0.4, 0.004]], exc = hits(blank(len), beats); for (let k = 0; k < 12; k++) hits(exc, [[R() ** 1.7 * 0.32, rnd(0.1, 0.4), 0.003]]);
  const S = ring(exc, panels(26, 47, 12)); level(S, 1.3); for (const [at, a] of beats) place(S, shape(low(noise(secs(0.3)), 460), (t) => Math.exp(-t * 22)), at, a * 3.2, rnd(-0.3, 0.3)); place(S, sub(0.6, 150, 42, 20, 8), 0, 1); place(S, sub(0.3, 120, 60, 24, 14), beats[2][0], 0.6);
  const rough = low(noise(secs(len)), 38); level(rough, 1); const drag = noise(secs(len)); for (let i = 0; i < drag.length; i++) { const t = i / RATE; drag[i] *= Math.max(0, 0.35 + rough[i]) * Math.min(1, Math.max(0, t - 0.1) * 9) * Math.exp(-t * 3.6); }
  for (let k = 0; k < 9; k++) place(S, band(drag, 520 * 1.27 ** k * rnd(0.94, 1.06), 11), 0, 3.2 / (1 + k * 0.2), rnd(-0.7, 0.7));
  for (let k = 0; k < 80; k++) place(S, ping(rnd(2900, 9400), rnd(80, 340), 0.04 + R() ** 3 * 0.42), 0.015 + R() ** 1.9 * 1.1, 1, rnd(-1, 1)); // glass
  place(S, shape(ping(265, 9, 0.2, -0.6), (t) => 0.55 + 0.45 * Math.sin(t * 95)), beats[2][0] + 0.03); // springs
  return tail(level(S.map((d) => drive(d, 1.45))), 0.15);
}
const plank = (f, a) => strike([[f, 46, 1], [f * 2.71, 75, 0.7], [f * 5.2, 120, 0.4], [f * 8.4, 190, 0.2]].map(([q, k, g]) => [q, k, g * a]), 0.3);
export function fence() { // planks snap one after another, then come down in a heap
  const S = two(() => blank(1.9)); place(S, sub(0.4, 150, 56, 24, 11), 0, 1.1); const snaps = 6;
  for (let k = 0; k < snaps; k++) { const at = (k / snaps) ** 1.2 * 0.17, a = rnd(0.6, 1), pan = rnd(-0.6, 0.6); place(S, plank(rnd(170, 430), a), at, 0.9, pan); place(S, shape(band(noise(secs(0.12)), rnd(1100, 2300), 0.6), (t) => Math.exp(-t * 48)), at, a * 3, pan); for (let j = 0; j < 9; j++) place(S, ping(rnd(700, 4800), rnd(120, 380), rnd(0.05, 0.3)), at + R() ** 1.6 * 0.12, 1, pan + rnd(-0.4, 0.4)); }
  for (let k = 0; k < 6; k++) { const f = rnd(240, 620), pan = rnd(-0.9, 0.9); let at = rnd(0.32, 0.85), gap = rnd(0.12, 0.2), a = rnd(0.3, 0.5); while (gap > 0.03 && at < 1.6) { place(S, plank(f * rnd(0.97, 1.03), a), at, 1, pan); at += gap; gap *= 0.62; a *= 0.6; } }
  return tail(level(S.map((d) => drive(d, 1.3))), 0.15);
}
export function tyres() { // a wall of tyres bursting apart: big rubbery thuds, bouncing away
  const len = 1.9, S = two(() => blank(len)), bomp = (f, a, at, pan) => { place(S, sub(0.3, f * 1.7, f, 34, 15), at, a, pan); place(S, shape(low(noise(secs(0.16)), 1900), (t) => Math.exp(-t * 46)), at, a * 2.4, pan); place(S, shape(band(noise(secs(0.05)), 1500, 0.8), (t) => Math.exp(-t * 110)), at, a * 2.2, pan); place(S, shape(ping(f * 3.1, 26, 0.3 * a, -1.6), (t) => Math.min(1, t * 200)), at, 1, pan); };
  bomp(58, 1.3, 0, 0); for (let k = 0; k < 6; k++) bomp(rnd(80, 125), rnd(0.5, 0.9), 0.02 + k * 0.028 + R() * 0.02, rnd(-0.6, 0.6));
  for (let k = 0; k < 7; k++) { const f = rnd(92, 170), pan = rnd(-0.95, 0.95); let at = rnd(0.24, 0.62), gap = rnd(0.22, 0.34), a = rnd(0.34, 0.6); while (gap > 0.07 && at < 1.6) { bomp(f, a, at, pan); at += gap; gap *= 0.72; a *= 0.62; } }
  const rub = howl(0.26, 520, false, (t) => 1.15 - t); S.forEach((d, s) => rub[s].forEach((v, i) => { const t = i / RATE; d[i + 700] += v * 0.16 * Math.min(1, t * 60) * Math.exp(-t * 14); }));
  return tail(level(S.map((d) => drive(d, 1.3))), 0.15);
}
export function scrap() { // a car blown to pieces: a deep blast, then the bits of it raining down
  const len = 2.5, S = two(() => { const a = sweep(len, 7000, 110, 8), b = sweep(len, 900, 60, 2.6); return shape(sum(a.length, [a, 1.5], [b, 2.8]), (t) => Math.min(1, t * 700) * (Math.exp(-t * 3) + 1.4 * Math.exp(-t * 24))); });
  place(S, sub(1.6, 112, 36, 9, 3.4), 0, 1); const shell = ring(hits(blank(0.9), [[0, 1, 0.008], [0.03, 0.8, 0.005], [0.08, 0.6, 0.005]]), panels(22, 44, 9)); level(shell, 1); shell.forEach((d, s) => ends(S[s], 0, d, 1.4)); for (const d of S) drive(d, 1.9);
  for (let k = 0; k < 11; k++) { const f = rnd(260, 1500), pan = rnd(-0.95, 0.95), bit = strike([[f, 13, 1], [f * 2.32, 20, 0.6], [f * 3.87, 34, 0.4], [f * 6.1, 60, 0.2]], 0.4); let at = rnd(0.32, 1.05), gap = rnd(0.12, 0.24), a = rnd(0.35, 0.8) * (700 / (f + 500)); while (gap > 0.035 && at < 2) { place(S, bit, at, a, pan); place(S, shape(high(noise(secs(0.02)), 1800), (t) => Math.exp(-t * 260)), at, a * 0.9, pan); at += gap; gap *= 0.62; a *= 0.6; } } // panels and wheels
  for (let k = 0; k < 90; k++) place(S, ping(rnd(2600, 9000), rnd(80, 320), 0.04 + R() ** 3 * 0.4), 0.12 + R() ** 1.4 * 1.5, 1, rnd(-1, 1)); return tail(level(S), 0.25);
}
export function vault() { // up and over a wall: the belly gouges along the top and knocks lumps off it
  const len = 1.7, n = secs(len), rough = low(noise(n), 52), exc = noise(n); level(rough, 1); for (let i = 0; i < n; i++) { const t = i / RATE; exc[i] *= Math.max(0, 0.45 + rough[i]) * Math.min(1, t * 70) * Math.exp(-Math.max(0, t - 0.14) * 9); }
  const S = ring(hits(blank(len), [[0, 1, 0.006], [0.05, 0.5, 0.004], [0.13, 0.7, 0.005]]), panels(16, 58, 16)); level(S, 1); for (let k = 0; k < 8; k++) place(S, band(exc, 330 * 1.36 ** k * rnd(0.93, 1.07), 4), 0, 1.3 / (1 + k * 0.16), rnd(-0.6, 0.6));
  place(S, sub(0.6, 140, 40, 17, 8), 0, 1.1); for (let k = 0; k < 60; k++) place(S, ping(rnd(1300, 5200), rnd(300, 900), 0.05 + R() ** 2 * 0.4), 0.03 + R() ** 1.5 * 1.1, 1, rnd(-1, 1)); // grit
  for (let k = 0; k < 5; k++) { const f = rnd(130, 260), pan = rnd(-0.8, 0.8); let at = rnd(0.35, 0.8), a = rnd(0.35, 0.6); for (let j = 0; j < 3; j++) { place(S, sub(0.12, f * 1.4, f, 60, 46), at, a, pan); place(S, shape(band(noise(secs(0.06)), 1400, 0.6), (t) => Math.exp(-t * 95)), at, a * 1.8, pan); at += rnd(0.1, 0.17); a *= 0.55; } } // lumps
  return tail(level(S.map((d) => drive(d, 1.35))), 0.15);
}
export function thump() { // four wheels landing: weight, springs, a rattle
  const S = two(() => shape(low(noise(secs(0.7)), 640), (t) => Math.exp(-t * 24) * 2.2)), b = sub(0.6, 128, 50, 28, 11); place(S, b, 0, 1.5);
  for (let k = 0; k < 9; k++) place(S, ping(rnd(700, 2600), rnd(60, 160), rnd(0.03, 0.12)), 0.02 + R() * 0.16, 1, rnd(-0.8, 0.8)); place(S, shape(ping(310, 14, 0.16, -0.9), (t) => 0.6 + 0.4 * Math.sin(t * 150)), 0.06); return tail(level(S.map((d) => drive(d, 1.2))));
}
export function pops() { const d = blank(0.42); let at = 0; for (let k = 0; k < 4; k++) { const s = secs(at), a = rnd(0.45, 1); for (let i = 0; i < 3600 && i + s < d.length; i++) { const t = i / RATE; d[i + s] += a * Math.tanh(3.2 * (N() * Math.exp(-t * 190) + Math.sin(TAU * 118 * t) * Math.exp(-t * 62))); } at += rnd(0.045, 0.12); } return tail(level(low(d, 4200))); }
export function boom() { // the blast pickup: a crack, a heavy drop and a rush of air
  const n = 1.9, S = two(() => { const a = sweep(n, 9000, 240, 5); return shape(a, (t) => Math.min(1, t * 400) * (Math.exp(-t * 3.1) * 2 + Math.exp(-t * 40) * 2)); });
  place(S, sub(1.5, 210, 33, 8.5, 2.9), 0, 1.9); const w = blank(0.9); let p = 0; for (let i = 0; i < w.length; i++) { const t = i / RATE; p += (TAU * (900 * Math.exp(-t * 5) + 90)) / RATE; w[i] = Math.sin(p + 2 * Math.sin(p * 0.5)) * Math.exp(-t * 6); } place(S, w, 0, 0.5); return tail(level(S.map((d) => drive(d, 1.35))), 0.2);
}
export function explode() { // a rocket going off
  const n = 2.4, S = two(() => { const a = sweep(n, 12000, 160, 7.5), b = sweep(n, 1400, 90, 2.2); return shape(sum(a.length, [a, 1.6], [b, 2.4]), (t) => Math.min(1, t * 900) * (Math.exp(-t * 2.5) + 1.5 * Math.exp(-t * 26))); });
  place(S, sub(1.6, 120, 30, 12, 3.2), 0, 1.6); for (const d of S) drive(d, 2.1);
  for (let k = 0; k < 70; k++) place(S, ping(rnd(350, 4200), rnd(50, 240), 0.03 + R() ** 3 * 0.22), 0.1 + R() ** 1.5 * 1.5, 1, rnd(-1, 1)); return tail(level(S), 0.25);
}
export function firework() { // a dull thud up high, then crackle drifting down
  const S = two(() => shape(sweep(1.7, 2600, 180, 9), (t) => Math.min(1, t * 300) * Math.exp(-t * 7) * 2.2)); place(S, sub(0.6, 115, 44, 18, 8), 0, 1.1); for (let k = 0; k < 120; k++) { const at = 0.12 + R() ** 1.3 * 1.2; place(S, ping(rnd(1800, 7800), rnd(180, 700), rnd(0.05, 0.3) * (1.25 - at * 0.8)), at, 1, rnd(-1, 1)); } return tail(level(S), 0.3);
}
export function cork() { const S = two(() => shape(high(noise(secs(0.9)), 3800), (t) => Math.min(1, t * 60) * Math.exp(-t * 5) * 0.3)), d = blank(0.09); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * (420 + 1100 * Math.min(1, t * 16))) / RATE; d[i] = Math.sin(p) * Math.sin(Math.PI * Math.min(1, t / 0.09)) ** 0.7; } place(S, tail(d, 0.02), 0, 1.1); place(S, clunk(), 0, 0.5); return tail(level(S)); }
export function rocket() { // launch: a kick, then a tearing hiss heading away
  const S = two(() => { const a = sweep(1.5, 7800, 900, 1.9), t2 = band(noise(a.length), 3100, 1.2); return shape(sum(a.length, [a, 1.5], [t2, 0.8]), (t) => Math.min(1, t * 30) * Math.exp(-t * 2.7) * (0.8 + 0.2 * Math.sin(t * 260))); });
  const w = blank(1.2); let p = 0; for (let i = 0; i < w.length; i++) { const t = i / RATE; p += (TAU * (420 + 900 * Math.min(1, t * 5) - 520 * t)) / RATE; w[i] = Math.sin(p + 0.7 * Math.sin(p * 1.98)) * Math.min(1, t * 20) * Math.exp(-t * 4) * 0.35; } place(S, w, 0); place(S, sub(0.4, 170, 60, 22, 12), 0, 0.9); return tail(level(S.map((d) => drive(d, 1.3))), 0.2);
}
export function whoosh() { return tail(level(two(() => { const a = band(noise(secs(0.95)), 620, 0.8), b = band(noise(a.length), 2500, 1); return a.map((v, i) => { const t = i / RATE; return mix(v, b[i] * 1.3, Math.min(1, t * 2.4)) * Math.min(1, t * 20) * Math.exp(-t * 4.4); }); }))); }
export const pad = () => { const S = whoosh(); air(S, 0, 0.6, 300, 1500, 0.8); place(S, sub(0.3, 90, 150, 9, 12), 0, 0.5); return tail(level(S.map((d) => low(d, 5200)), 0.6), 0.15); }; // boost arrows: a shove of air
export const shield = () => level(moment(1, (S) => { S.forEach((d, s) => ends(d, 0, shape(sweep(1, 240, 1500, 3.2), (t) => Math.min(1, t * 9) * Math.exp(-Math.max(0, t - 0.3) * 6) * (0.8 + 0.2 * Math.sin(t * 30 + s * 1.6))), 3)); place(S, sub(0.5, 80, 130, 6, 7), 0, 0.35); }), 0.6); // a bubble blowing up round the car
export const block = () => moment(0.7, (S) => { tap(S, 0, 170, 1.2); tap(S, 0.03, 300, 0.6); for (let k = 0; k < 12; k++) place(S, ping(rnd(1100, 2600), rnd(120, 260), rnd(0.02, 0.08)), 0.01 + R() ** 2 * 0.25, 1, rnd(-0.9, 0.9)); }); // and taking a hit
export function squelch() { const d = blank(0.6); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * (110 + 460 * Math.abs(Math.sin(t * 21)) * Math.exp(-t * 5))) / RATE; d[i] = Math.sin(p + Math.sin(p * 0.5) * 1.6) * Math.exp(-t * 6.5) + N() * 0.16 * Math.exp(-t * 14); } const S = two(() => low(d, 1900)); for (let k = 0; k < 14; k++) place(S, blub(), 0.05 + R() * 0.35, 0.5, rnd(-0.9, 0.9)); return tail(level(S)); }
export function splash() {
  const S = two(() => { const n = secs(1.7), a = band(noise(n), 760, 0.5), b = band(noise(n), 3400, 0.6); return a.map((v, i) => { const t = i / RATE; return v * Math.exp(-t * 5.6) * 1.7 + b[i] * Math.min(1, t * 16) * Math.exp(-t * 3.6); }); });
  place(S, sub(0.4, 140, 60, 20, 12), 0, 0.7); for (let k = 0; k < 90; k++) place(S, blub(), 0.05 + R() ** 1.4 * 1.3, 0.32 * (1 - k / 120), rnd(-1, 1)); return tail(level(S), 0.2);
}
export function crack() { // splintering wood
  const S = scatter(0.95, 44, () => ping(rnd(240, 2300), rnd(45, 190), 0.15 + R() ** 2 * 0.8), { when: () => R() ** 2.2 * 0.6 }), n = band(noise(S[0].length), 1300, 0.6), h = high(noise(S[0].length), 3600);
  return tail(level(S.map((d) => drive(d.map((v, i) => { const t = i / RATE; return v * 0.9 + n[i] * Math.exp(-t * 17) * 2.2 + h[i] * Math.exp(-t * 30) * 0.5; }), 1))));
}
export function creak() { // a trunk giving way
  const len = 1.7, S = two(() => blank(len)); let p = 0;
  for (let i = 0; i < len * RATE; i++) { const t = i / RATE; p += (13 + 60 * (t / len) ** 2) / RATE; if (p >= 1) { p -= 1; place(S, ping(rnd(380, 800), rnd(90, 170), 0.35 + 0.5 * t), t, 1, rnd(-0.3, 0.3)); } }
  const c = crack(); return tail(level(S.map((d, s) => { ends(d, d.length - c[s].length, c[s], 1.2); return d; })));
}
export const rustle = () => { const S = scatter(1.3, 420, () => ping(rnd(700, 4600), rnd(170, 520), 0.15 + R() ** 2)); return level(S.map((d) => { const w = band(noise(d.length), 700, 0.6); return d.map((v, i) => { const t = i / d.length; return (v + w[i] * t) * (0.15 + t) * Math.min(1, (1 - t) * 8); }); })); }; // a box of cereal tipping
export const rumble = () => loopy([[(n) => low(n, 90, true), 3]], 60, () => ping(rnd(60, 180), rnd(22, 42), rnd(0.05, 0.2)));

/* ---------- Presents ---------- */
export function rip() { // a sheet of wrapping paper torn right across, the box behind it giving way, then scraps coming down
  const len = 1, n = secs(len), S = two(() => {
    const exc = new Float32Array(n); let t = 0; while (t < 0.52) { const a = R() ** 2 * Math.min(1, t * 60 + 0.4) * Math.exp(-Math.max(0, t - 0.2) * 7), m = secs(rnd(0.0004, 0.0032)), i0 = secs(t); for (let i = 0; i < m && i0 + i < n; i++) exc[i0 + i] += N() * a * (1 - i / m); t += -Math.log(1 - R() * 0.999) / (1500 - 1900 * t); }
    const lo = band(exc, 1250, 0.6), mid = band(exc, 3100, 0.7), hi = high(exc, 5600), d = lo; for (let i = 0; i < n; i++) { const u = Math.min(1, i / RATE / 0.4); d[i] = lo[i] * (1.3 - 0.9 * u) + mid[i] * (0.8 + 0.7 * u) + hi[i] * (0.25 + 0.4 * u); } return d; // rises as it goes, the way a tear does
  });
  level(S, 1); place(S, sub(0.26, 185, 72, 30, 17), 0, 0.75); place(S, shape(low(noise(secs(0.2)), 820), (t) => Math.min(1, t * 400) * Math.exp(-t * 27)), 0, 2.2);
  for (let k = 0; k < 7; k++) { const m = rnd(0.05, 0.11), f = rnd(1300, 3600); place(S, shape(band(noise(secs(m)), f, 0.8), (t) => Math.sin((Math.PI * t) / m) ** 2), 0.24 + R() ** 1.3 * 0.55, rnd(0.25, 0.7), rnd(-1, 1)); }
  return tail(level(S.map((d) => drive(d, 1.3))), 0.12);
}
export function popout() { // rubber balls shooting out, each a little higher
  const S = two(() => blank(0.55)); for (let k = 0; k < 5; k++) { const d = blank(0.1), f = 250 * 1.17 ** k; let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * f * (1 + 9 * t)) / RATE; d[i] = (Math.sin(p) + 0.25 * Math.sin(2 * p)) * Math.min(1, t * 500) * Math.exp(-t * 34); } place(S, tail(d, 0.02), k * 0.062, 1, k * 0.35 - 0.7); } return tail(level(S));
}
export function bounce() { // one of them landing, and the two bounces after it, in time with the ball
  const f = rnd(165, 250), S = two(() => blank(1.75)); [1, 0.46, 0.2].forEach((a, k) => { const at = k * 0.714; place(S, sub(0.2, f * 1.7, f, 48, 21), at, a); place(S, shape(ping(f * 3.3, 34, 0.35, -1.2), (t) => Math.min(1, t * 300)), at, a); place(S, shape(band(noise(secs(0.05)), 1250, 0.7), (t) => Math.exp(-t * 130)), at, a * 1.5); }); return tail(level(S[0]), 0.1);
}
export const crank = () => { const S = plucks(1.35, [84, 84, 86, 86, 88, 91, 88, 84], 0.108); for (let k = 0; k < 17; k++) place(S, ping(rnd(2900, 3600), 420, 0.1), k * 0.054, 1, 0.3); return level(S); }; // jack-in-the-box: the handle turns, to Pop Goes the Weasel
export function sproing() { // and pop: out he comes on his spring, sniggering
  const S = two(() => blank(1.5)), d = blank(1.2); let p = 0, q = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE, w = Math.sin(TAU * (8.5 - 2 * t) * t); p += (TAU * (205 + 60 * Math.exp(-t * 9) + 74 * w * Math.exp(-t * 2.1))) / RATE; q += (TAU * (1130 + 260 * w * Math.exp(-t * 2.1))) / RATE; d[i] = (Math.sin(p) + 0.5 * Math.sin(2.01 * p) + 0.3 * Math.sin(3.02 * p) + 0.16 * Math.sin(q)) * Math.min(1, t * 260) * Math.exp(-t * 3.7); }
  place(S, tail(d), 0, 0.75); [93, 86, 89, 88, 84].forEach((m, k) => place(S, pluck(m), k ? 0.12 + k * 0.105 : 0, k ? 0.4 : 0.7, k * 0.3 - 0.6)); place(S, sub(0.2, 210, 95, 40, 20), 0, 0.6);
  for (let k = 0; k < 5; k++) { const f = 610 * 0.93 ** k * rnd(0.97, 1.03), h = voice(0.1, f * 1.12, f * 0.9, 'ee', RATE, 0.22, 'ey'); level(h, 0.5 * 0.9 ** k); place(S, h, 0.52 + k * 0.125, 1, 0.25); } return tail(level(S), 0.12);
}
export function clockwork() { // wind-up robots: a ratchet running down, gears whirring under it
  const len = 1.7, S = two(() => blank(len)), whirr = blank(len), n = noise(whirr.length), a = band(n, 760, 1.4), b = band(n, 2300, 2.2); let at = 0, k = 0, p = 0;
  for (let i = 0; i < whirr.length; i++) { const t = i / RATE; p += (39 - 13 * t) / RATE; whirr[i] = (a[i] + 0.6 * b[i]) * (0.25 + 0.75 * (1 - (p % 1)) ** 3) * Math.min(1, t * 30) * Math.exp(-t * 1.1); } level(whirr, 0.42); place(S, whirr, 0);
  while (at < len - 0.15) { const v = (k++ % 4 ? 0.55 : 1) * Math.exp(-at * 1.1), pan = k % 2 ? -0.25 : 0.25; place(S, strike([[2150, 210, 0.8], [3480, 300, 0.7], [5900, 480, 0.4]], 0.03), at, v, pan); at += 1 / (39 - 13 * at); } return tail(level(S), 0.3);
}
export function tin() { // a tin robot landing on its feet and stomping off
  const m = rnd(0.88, 1.14), knock = (a) => strike([[590, 34, 1], [1430, 44, 0.75], [2380, 58, 0.6], [3910, 85, 0.35], [6200, 130, 0.22]].map(([f, k, g]) => [f * m, k, g * a]), 0.25), S = two(() => blank(1.4)); place(S, sub(0.12, 210, 110, 60, 38), 0, 0.8);
  for (const [at, a] of [[0, 1], [0.075, 0.5], [0.13, 0.28], [0.36, 0.3], [0.71, 0.24], [1.06, 0.18]]) { place(S, knock(a), at, 1, rnd(-0.25, 0.25)); place(S, shape(high(noise(secs(0.012)), 2400), (t) => Math.exp(-t * 420)), at, a * 0.7); } return tail(level(S), 0.1);
}
export const candy = () => { // a shower of boiled sweets in cellophane
  const S = scatter(1.1, 330, () => ping(rnd(3200, 9400), rnd(500, 1500), 0.03 + R() ** 3 * 0.35), { when: () => R() ** 1.3 * 0.75 }); for (let k = 0; k < 30; k++) place(S, strike([[rnd(1300, 2500), 150, 1], [rnd(2900, 4600), 240, 0.6]], 0.06), 0.02 + R() ** 1.2 * 0.75, rnd(0.2, 0.75), rnd(-0.9, 0.9)); return tail(level(S), 0.2);
};
export const sweetie = () => { const f = rnd(1500, 2300), S = two(() => blank(0.24)); [[0, 1], [0.065, 0.45], [0.105, 0.2]].forEach(([at, a]) => place(S, strike([[f, 120, 1], [f * 2.3, 210, 0.6], [f * 4.1, 420, 0.3]], 0.08), at, a)); for (let k = 0; k < 14; k++) place(S, ping(rnd(4200, 9000), rnd(700, 1500), rnd(0.03, 0.2)), R() * 0.12, 1, rnd(-0.5, 0.5)); return tail(level(S)); }; // one landing
export function snap() { // a Christmas cracker: the bang, its slap off the walls, then the paper hat and the plastic whistle
  const S = two(() => { const n = noise(secs(1.2)), a = high(n, 1500), b = band(n, 900, 0.5); return shape(a.map((v, i) => { const t = i / RATE, e = t > 0.048 ? Math.exp(-(t - 0.048) * 60) * 0.3 : 0; return v * (Math.exp(-t * 330) * 3.2 + Math.exp(-t * 34) * 1 + e) + b[i] * (Math.exp(-t * 26) * 2 + e); }), (t) => Math.min(1, t * 6000)); });
  place(S, sub(0.3, 320, 95, 40, 20), 0, 0.5); for (const d of S) drive(d, 2.2); for (let k = 0; k < 8; k++) { const m = rnd(0.05, 0.1); place(S, shape(band(noise(secs(m)), rnd(1500, 4200), 0.9), (t) => Math.sin((Math.PI * t) / m) ** 2), 0.16 + R() * 0.7, rnd(0.12, 0.3), rnd(-1, 1)); }
  for (let k = 0; k < 3; k++) { let at = rnd(0.3, 0.55), a = rnd(0.12, 0.22); const f = rnd(1100, 2100), pan = rnd(-0.8, 0.8); for (let j = 0; j < 4; j++) { place(S, strike([[f, 110, 1], [f * 2.6, 190, 0.5]], 0.07), at, a, pan); at += 0.13 * 0.68 ** j; a *= 0.6; } } return tail(level(S), 0.2);
}
export function glass() { // a glass bauble: thin, so it pops, then tinkles
  const S = two(() => shape(high(noise(secs(1)), 3000), (t) => Math.min(1, t * 4000) * (Math.exp(-t * 170) + 0.12 * Math.exp(-t * 14)))), f = rnd(1050, 1500); level(S, 0.8); place(S, strike([[f, 70, 0.8], [f * 2.4, 90, 0.6]], 0.12), 0, 0.8);
  for (let k = 0; k < 44; k++) { const at = 0.01 + R() ** 1.7 * 0.62; place(S, ping(rnd(2400, 9200), rnd(34, 160), (0.05 + R() ** 2.4 * 0.5) * (1 - at)), at, 1, rnd(-1, 1)); } return tail(level(S), 0.2);
}

/* ---------- Voices: people and animals ---------- */
// A buzzing throat through a mouth that can change shape from one vowel to another
const VOWEL = { ah: [760, 1250, 2600], ey: [480, 1900, 2550], oh: [500, 900, 2450], oo: [340, 870, 2250], ee: [300, 2250, 3000] };
export function voice(len, f0, f1, vowel, rate = HALF, breath = 0.1, to = vowel) {
  const n = secs(len, rate), d = new Float32Array(n), A = VOWEL[vowel], B = VOWEL[to], vib = rnd(4.6, 7), st = [0, 0, 0, 0, 0, 0], dt = 1 / rate; let p = R(), tilt = 0, jit = 0, c = [];
  for (let i = 0; i < n; i++) {
    const t = i / n; jit += (N() - jit) * 0.02; const f = mix(f0, f1, t * t * (3 - 2 * t)) * (1 + 0.018 * Math.sin(TAU * vib * i * dt) + jit * 0.08), w = f * dt; p += w; if (p >= 1) p -= 1;
    let s = 2 * p - 1; if (p < w) { const x = p / w; s -= x + x - x * x - 1; } else if (p > 1 - w) { const x = (p - 1) / w; s -= x * x + x + x + 1; } // smooth the jump so it does not alias
    tilt += 0.55 * (s - tilt); const x = tilt + N() * breath * 1.6; let v = 0;
    if (i % 64 === 0) c = A.map((a, k) => { const q = mix(a, B[k], t), bw = 90 + k * 60, r = Math.exp(-Math.PI * bw * dt); return [2 * r * Math.cos(TAU * q * dt), -r * r, (1 - r) * [2.2, 1.5, 1][k]]; });
    for (let k = 0; k < 3; k++) { const y = x * c[k][2] + c[k][0] * st[k * 2] + c[k][1] * st[k * 2 + 1]; st[k * 2 + 1] = st[k * 2]; st[k * 2] = y; v += y; }
    d[i] = v * Math.min(1, t * 12) * Math.min(1, (1 - t) * 4);
  }
  return d;
}
function mob(len, count, make, wrap) { const n = secs(len, HALF), S = two(() => new Float32Array(n)); for (let k = 0; k < count; k++) { const [g, at, amp] = make(k), a = (rnd(-1, 1) + 1) * Math.PI / 4, i = Math.round(at * HALF); ends(S[0], i, g, amp * Math.cos(a), wrap); ends(S[1], i, g, amp * Math.sin(a), wrap); } return S; }
const person = () => (R() < 0.55 ? rnd(130, 230) : rnd(230, 420)), whistle = () => { const n = secs(0.55, HALF), g = new Float32Array(n), f = rnd(1700, 2300); let p = 0; for (let i = 0; i < n; i++) { const t = i / n; p += (TAU * (f + 900 * Math.sin(Math.PI * Math.min(1, t * 1.5)) ** 2)) / HALF; g[i] = Math.sin(p) * Math.sin(Math.PI * t) * 0.35; } return g; };
export function crowd() { // people cheering and clapping, all round you
  const S = mob(4, 110, () => { const f = person(); return [voice(rnd(0.5, 1.4), f, f * rnd(0.8, 1.45), ['ah', 'ey', 'oh', 'oo'][(R() * 4) | 0]), R() * 4, rnd(0.25, 1)]; }, true), clap = mob(4, 420, () => { const n = secs(0.03, HALF), g = new Float32Array(n), k = rnd(140, 260); for (let i = 0; i < n; i++) g[i] = N() * Math.exp((-i / HALF) * k); return [g, R() * 4, rnd(0.4, 1.2)]; }, true), wh = mob(4, 3, () => [whistle(), R() * 4, 0.8], true);
  return level(S.map((d, s) => sum(d.length, [d, 1], [band(clap[s], 1500, 0.9, true, HALF), 1], [wh[s], 0.6])));
}
export const cheer = () => { const S = mob(2.3, 90, (k) => { const f = person(); return [voice(rnd(0.6, 1.5), f * rnd(0.9, 1.1), f * rnd(1.15, 1.6), k % 3 ? 'ey' : 'ah', HALF, 0.12, k % 3 ? 'ah' : 'ey'), R() ** 1.6 * 0.7, rnd(0.4, 1)]; }), w = mob(2.3, 4, () => [whistle(), rnd(0.1, 1.4), 1]); return tail(level(S.map((d, s) => sum(d.length, [d, 1], [w[s], 0.7]))), 0.4, HALF); };
export const gasp = () => tail(level(mob(1.7, 80, () => { const f = person() * 1.12; return [voice(rnd(0.9, 1.4), f * rnd(1.05, 1.2), f * rnd(0.62, 0.8), 'oo', HALF, 0.14, 'oh'), R() ** 1.4 * 0.24, rnd(0.5, 1)]; })), 0.3, HALF); // "ooooh"
export const yell = (k) => tail(level(voice(rnd(0.42, 0.66), ...[[430, 760, 'ah'], [300, 180, 'oh'], [520, 330, 'ah'], [240, 470, 'oo'], [380, 590, 'ey'], [610, 380, 'ah']][k % 6], HALF, 0.12)), 0.02, HALF);
export const moo = () => level(voice(1.5, 142, 96, 'oo', HALF, 0.05, 'oh').map((v, i, d) => v * (0.8 + 0.2 * Math.sin(i / 700)) * Math.min(1, (d.length - i) / 5000)));
export const baa = () => { const f = rnd(300, 390); return level(voice(0.75, f, f * 0.86, 'ey', HALF, 0.12, 'ah').map((v, i) => v * (0.62 + 0.38 * Math.sin((TAU * 9 * i) / HALF)))); };
export function cluck() { const d = blank(0.75, HALF); let at = 0; for (const [s, a, b] of [[0.07, 700, 820], [0.07, 680, 800], [0.07, 720, 860], [0.28, 760, 1250]]) { const v = voice(s, a * rnd(0.95, 1.05), b, 'ah', HALF, 0.2); for (let i = 0; i < v.length && at + i < d.length; i++) d[at + i] += v[i]; at += v.length + Math.round(HALF * 0.055); } return level(d); }
export function chirp() { const len = secs(0.5), d = new Float32Array(len), n = 2 + ((R() * 3) | 0), f = rnd(2600, 4100); let p = 0; for (let i = 0; i < len; i++) { const t = i / RATE, u = ((t / 0.5) * n) % 1; p += (TAU * (f + 700 * Math.sin(u * 5))) / RATE; d[i] = (Math.sin(p) + 0.15 * Math.sin(2 * p)) * Math.sin(Math.PI * Math.min(1, u * 1.6)) ** 2 * (1 - t); } return level(d); }

/* ---------- Things on the track ---------- */
export function boing() { const d = blank(0.7); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * (150 + 190 * t + 70 * Math.sin(t * 62) * Math.exp(-t * 6))) / RATE; d[i] = (Math.sin(p) + 0.35 * Math.sin(p * 2.01) + 0.12 * Math.sin(p * 3.9)) * Math.exp(-t * 7) * Math.min(1, i / 60); } return tail(level(d)); }
export function horn() { // two steam whistle blasts
  const n = secs(1.9), S = two(() => band(noise(n), 1500, 0.8).map((v) => v * 1.7));
  [[466, 1], [554, 0.8], [698, 0.7], [932, 0.25]].forEach(([f, a], k) => { const g = new Float32Array(n), q = f * rnd(0.996, 1.004); for (let i = 0; i < n; i++) { const t = i / RATE, u = t < 0.55 ? t : t - 0.6, p = TAU * q * t - 5 * Math.exp(-Math.max(0, u) * 26) + 0.5 * Math.sin(t * 37); g[i] = (Math.sin(p) + 0.3 * Math.sin(2 * p) + 0.14 * Math.sin(3 * p)) * a; } place(S, g, 0, 1.2, k * 0.4 - 0.6); });
  return level(S.map((d) => shape(d, (t) => Math.min(1, t * 16) * Math.min(1, Math.max(0, 0.45 - t) * 14) + Math.min(1, Math.max(0, t - 0.6) * 16) * Math.min(1, Math.max(0, 1.85 - t) * 5))));
}
export const chug = () => { const len = secs(1.2); return level(two(() => { const n = noise(len), a = band(n, 520, 0.6, true), b = low(n, 120, true), c = high(n, 3000, true); return a.map((v, i) => { const u = ((i / len) * 4) % 1, e = Math.exp(-u * 5) * Math.min(1, u * 30); return v * e * 1.3 + b[i] * 1.2 + c[i] * e * 0.25; }); })); };
const strike = (parts, len) => { const d = blank(len); for (const [f, k, a] of parts) { const g = ping(f, k, a); ends(d, 0, g, 1); } return d; };
export const bell = () => { const d = strike([[1180, 8, 1], [1187, 8, 0.4], [2390, 11, 0.5], [3560, 16, 0.3], [5210, 26, 0.15]], 0.8); return level(shape(d, (t) => Math.min(1, (0.8 - t) * 22))); };
export const ding = () => { const d = strike([[620, 38, 1], [1650, 72, 0.4], [2750, 130, 0.16]], 0.6), s = boing(); return tail(level(sum(d.length, [d, 1], [s, 0.4]))); }; // a wooden tap on a spring: the toaster

/* ---------- Tunes: only for the start and the finish ---------- */
const note = (m) => 440 * 2 ** ((m - 69) / 12);
const pluck = (m, v = 1) => { const f = note(m), d = strike([[f, 6.5, 1], [f * 2.001, 9, 0.3], [f * 3.99, 17, 0.26], [f * 9.1, 40, 0.1]], 0.9); ends(d, 0, shape(band(noise(400), 2600, 0.8), (t) => Math.exp(-t * 700)), 0.5); for (let i = 0; i < d.length; i++) d[i] *= v; return tail(d, 0.1); };
// Three slightly different horns, bright at the front of the note
function brass(S, m, at, len, v = 1, fall = 0) {
  for (let k = 0; k < 3; k++) {
    const f = note(m) * [0.9965, 1, 1.0042][k], d = blank(len + 0.12), H = Math.min(11, Math.floor(9000 / f)); let p = R();
    for (let i = 0; i < d.length; i++) { const t = i / RATE, e = Math.min(1, t / 0.018) * Math.min(1, Math.max(0, len + 0.12 - t) / 0.12), b = 0.24 + 0.4 * Math.exp(-t * 7); p += (TAU * f * (1 - 0.03 * Math.exp(-t * 70) + 0.004 * Math.sin(t * 34) - fall * Math.max(0, t - len * 0.4))) / RATE; const c2 = 2 * Math.cos(p); let y = 0, g = 1, s0 = 0, s1 = Math.sin(p); for (let h = 1; h <= H; h++) { y += s1 * g; g *= b + 0.28; const s2 = c2 * s1 - s0; s0 = s1; s1 = s2; } d[i] = y * e * (0.7 + 0.3 * Math.exp(-t * 9)); }
    place(S, d, at, 0.2 * v, [-0.7, 0, 0.7][k]);
  }
}
const drum = (S, at, v = 1) => { place(S, sub(0.35, 190, 52, 34, 13), at, 1.1 * v); place(S, shape(low(noise(secs(0.12)), 3200), (t) => Math.exp(-t * 60)), at, 0.8 * v); };
const clash = (S, at, v = 1) => { for (const s of [0, 1]) { const d = high(noise(secs(1.3)), 5200); ends(S[s], secs(at), shape(d, (t) => Math.min(1, t * 300) * Math.exp(-t * 4.2)), 0.42 * v); } };
const tune = (len, write) => { const S = two(() => blank(len)); write(S); return tail(level(S.map((d) => drive(d, 0.9))), 0.15); };
const plucks = (len, notes, gap, v = 1) => tune(len, (S) => notes.forEach((m, k) => place(S, pluck(m, v), k * gap, 1, notes.length > 1 ? (k / (notes.length - 1) - 0.5) * 0.9 : 0)));

export const TUNES = {
  count: () => tune(0.55, (S) => { brass(S, 60, 0, 0.16, 1); brass(S, 67, 0, 0.16, 0.7); place(S, pluck(84), 0, 0.6); drum(S, 0, 0.6); }),
  go: () => tune(1.5, (S) => { for (const m of [60, 67, 72, 76, 79]) brass(S, m, 0, 0.62, 0.8); place(S, pluck(96), 0, 0.5); drum(S, 0); clash(S, 0); }),
  win: () => tune(3.4, (S) => { [[60, 0], [64, 0.13], [67, 0.26], [72, 0.39]].forEach(([m, at]) => { brass(S, m, at, 0.1, 1); brass(S, m + 12, at, 0.1, 0.6); drum(S, at, 0.6); }); for (const m of [65, 69, 72, 77]) brass(S, m, 0.62, 0.3, 0.75); drum(S, 0.62); for (const m of [60, 67, 72, 76, 79, 84]) brass(S, m, 1.0, 1.25, 0.72); drum(S, 1.0); clash(S, 1.0); [84, 88, 91, 96].forEach((m, k) => place(S, pluck(m), 1.05 + k * 0.09, 0.7, k * 0.5 - 0.75)); }),
  finish: () => tune(2, (S) => { [[67, 0], [72, 0.14]].forEach(([m, at]) => { brass(S, m, at, 0.11, 0.9); drum(S, at, 0.5); }); for (const m of [60, 64, 69, 72]) brass(S, m, 0.3, 0.7, 0.7); drum(S, 0.3, 0.8); clash(S, 0.3, 0.5); }),
  move: () => moment(0.09, (S) => place(S, strike([[430, 95, 1], [980, 170, 0.25]], 0.08), 0), 2400), select: () => moment(0.24, (S) => tap(S, 0, 290)), back: () => moment(0.24, (S) => tap(S, 0, 215)), // menus: one soft tap each
};

/* ---------- Race moments: real things, not notes ---------- */
// Chimes every few seconds grate, so nothing here has a tune: pops, knocks, air, cloth and people.
const moment = (len, write, cut = 4200) => { const S = two(() => blank(len)); write(S); return tail(level(S.map((d) => low(d, cut))), len * 0.2); };
const pop = (S, f, at, v = 1) => { const d = blank(0.09); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * f * (1 + 7 * t)) / RATE; d[i] = Math.sin(p) * Math.min(1, t * 500) * Math.exp(-t * 52); } place(S, d, at, v); };
const air = (S, at, len, f0, f1, v = 1) => place(S, shape(sweep(len, f0, f1, 6), (t) => Math.min(1, t * 28) * Math.exp(-t * (4 / len))), at, v * 3); // brightness from f0 to f1
const tap = (S, at, f, v = 1) => { place(S, sub(0.2, f * 1.5, f, 40, 26), at, v); place(S, shape(low(band(noise(secs(0.12)), f * 3.2, 0.7), 1200), (t) => Math.min(1, t * 400) * Math.exp(-t * 50)), at, v * 1.6); };
const flutter = (n) => () => moment(0.45 + n * 0.08, (S) => { for (let k = 0; k < n; k++) place(S, shape(band(noise(secs(0.1)), rnd(420, 760), 0.8), (t) => Math.min(1, t * 90) * Math.exp(-t * 46)), k * 0.075, (1 - k / (n + 2)) * 1.3, k % 2 ? 0.3 : -0.3); }, 9000); // a flag shaken out
const people = (len, count, make) => tail(level(mob(len, count, make).map((d) => shape(low(d, 2600, false, HALF), (t) => Math.min(1, t * 7) * Math.min(1, Math.max(0, (len - t) * 2.2)), HALF))), 0.1, HALF);
const MOMENTS = {
  got: () => moment(0.6, (S) => { tap(S, 0, 190); tap(S, 0.09, 260, 0.6); }), // your pickup hits someone
  ouch: () => moment(0.6, (S) => { tap(S, 0, 140); air(S, 0.03, 0.5, 900, 180, 0.5); }), // someone's hits you
  final: flutter(9), lap: flutter(4), best: flutter(6),
  'got-turbo': () => moment(0.42, (S) => { pop(S, 330, 0); air(S, 0.02, 0.32, 1800, 400, 0.35); }),
  'got-oil': () => moment(0.42, (S) => { pop(S, 250, 0); for (let k = 0; k < 3; k++) place(S, ping(rnd(210, 330), 34, 0.34, 5), 0.06 + k * 0.065, 1, k * 0.4 - 0.4); }),
  'got-shock': () => moment(0.42, (S) => { pop(S, 360, 0); for (let k = 0; k < 14; k++) place(S, ping(rnd(800, 2200), rnd(260, 600), rnd(0.05, 0.16)), 0.03 + R() * 0.24, 1, rnd(-0.8, 0.8)); }),
  'got-rocket': () => moment(0.42, (S) => { pop(S, 300, 0); tap(S, 0.075, 230, 0.7); }),
  'got-shield': () => moment(0.5, (S) => { pop(S, 330, 0); air(S, 0.02, 0.42, 420, 1100, 0.5); }),
};
const hurrah = () => people(1.5, 44, () => { const f = person(); return [voice(rnd(0.5, 1), f, f * rnd(1.15, 1.5), 'ey', HALF, 0.12, 'ah'), R() ** 1.6 * 0.35, rnd(0.4, 1)]; }); // you take the lead
const awww = () => people(1.3, 40, () => { const f = person() * 1.1; return [voice(rnd(0.7, 1.1), f * 1.1, f * rnd(0.62, 0.8), 'oo', HALF, 0.14, 'oh'), R() ** 1.4 * 0.2, rnd(0.5, 1)]; }); // you lose it
export const chase = () => level(two(() => { const n = noise(RATE * 2), a = band(n, 520, 0.8, true), b = low(n, 160, true); return a.map((v, i) => (v + 1.4 * b[i]) * (0.75 + 0.25 * Math.sin((TAU * 30 * i) / (RATE * 2)))); })); // a rocket closing in on you

// Echo of the place you are in: open air has a few late slaps, a kitchen is close and bright.
export function echo(indoors) {
  const len = indoors ? 0.9 : 1.7; return level(two((s) => { const d = noise(secs(len)); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE, a = indoors ? 0.55 : 0.2 + 0.25 * Math.exp(-t * 3); y += a * (d[i] - y); d[i] = y * (indoors ? Math.exp(-t * 8) * Math.min(1, t * 220) : Math.exp(-t * 4.2) * Math.min(1, t * 26) * 0.6); }
    for (let k = 0; k < (indoors ? 9 : 6); k++) { const at = secs(indoors ? rnd(0.006, 0.05) : rnd(0.05, 0.24)), a = rnd(0.5, 1) * (indoors ? 1.2 : 1.6) * (k % 2 === s ? 1 : 0.4); for (let i = 0; i < 40; i++) d[at + i] += a * N() * Math.exp(-i / 9); } return d; }));
}

/* ---------- Everything the game loads, most needed first ---------- */
// make returns samples, or [left, right]. n: how many different versions to make.
// only: made just for maps with this id, or with this kind of hazard or breakable, to save time and memory. One, or a list.
const one = (make, n = 1, more = {}) => ({ make, n, ...more }), loop = (make, more = {}) => ({ make, n: 1, loop: true, ...more }), half = { rate: HALF };
// Two hard, heavy balls: a bright knock that is over almost before it starts
function clack() { const m = rnd(0.95, 1.06), S = two(() => blank(0.32)); place(S, strike([[2350 * m, 95, 1], [3720 * m, 130, 0.7], [5480 * m, 190, 0.45], [7900 * m, 260, 0.22], [1180 * m, 75, 0.5]], 0.3), 0, 1); place(S, shape(high(noise(secs(0.012)), 2600), (t) => Math.exp(-t * 520)), 0, 0.55); place(S, sub(0.09, 260, 130, 40, 48), 0, 0.42); return tail(level(S, 0.9), 0.06); }

export const SOUNDS = {
  ...Object.fromEntries(['count', 'go'].map((k) => [k, one(TUNES[k])])),
  crash: one(() => crash(1), 4), fender: one(fender, 4), wreck: one(wreck, 3), clunk: one(clunk, 2), pops: one(pops, 4), blowoff: one(blowoff, 2), ignite: one(ignite), flame: loop(flame),
  squeal: loop(squeal), scrub: loop(scrub), tarmac: loop(rolling), wind: loop(wind), grind: loop(grind), dirt: loop(gravel), snow: loop(crunch), sand: loop(hiss), water: loop(rush), syrup: loop(goo), butter: loop(smear), surf: loop(surf), crowd: loop(crowd, half), train: loop(chug), bell: loop(bell), rock: loop(rumble),
  clack: one(clack, 4), heave: one(heave, 2), slam: one(slam, 3), fence: one(fence, 2), tyres: one(tyres, 2), vault: one(vault, 2), scrap: one(scrap, 2), screech: one(screech, 3), thump: one(thump, 3), whoosh: one(whoosh, 2), boom: one(boom), explode: one(explode, 2), rocket: one(rocket), pad: one(pad), shield: one(shield), block: one(block), squelch: one(squelch, 2), splash: one(splash, 3), crack: one(crack, 4),
  ...Object.fromEntries(Object.entries(TUNES).filter(([k]) => k !== 'count' && k !== 'go').map(([k, f]) => [k, one(f)])),
  ...Object.fromEntries(Object.entries(MOMENTS).map(([k, f]) => [k, one(f, 2)])), lead: one(hurrah, 1, half), lost: one(awww, 1, half), chase: loop(chase),
  cheer: one(cheer, 2, half), gasp: one(gasp, 2, half), yell: one(yell, 6, half), moo: one(moo, 1, half), baa: one(baa, 3, half), cluck: one(cluck, 2, half), chirp: one(chirp, 3), boing: one(boing), horn: one(horn), ding: one(ding), rustle: one(rustle), creak: one(creak), firework: one(firework, 3), cork: one(cork),
  ...Object.fromEntries(Object.entries({ rip: [rip, 3], popout: [popout, 1], bounce: [bounce, 3], crank: [crank, 1], sproing: [sproing, 1], clockwork: [clockwork, 1], tin: [tin, 2], candy: [candy, 1], snap: [snap, 1] }).map(([k, [f, n]]) => [k, one(f, n, { only: 'gift' })])), sweetie: one(sweetie, 3, { only: ['gift', 'cake'] }), glass: one(glass, 3, { only: ['baubles', 'lab'] }),
  ...mapSounds(), ...jumpSounds(),
};
// Is this one wanted on a map with these things on it?
export const wanted = (name, extra) => !SOUNDS[name].only || [].concat(SOUNDS[name].only).some((k) => extra.includes(k));
export { TAU, R, N, rnd, secs, blank, noise, level, band, low, high, sum, shape, drive, tail, two, place, ping, scatter, sub, sweep, strike, pluck, drum, clash, blub, loopy };
// Makes one named sound as a list of versions, each a list of channels.
export const build = (name) => Array.from({ length: SOUNDS[name].n }, (_, k) => { const d = SOUNDS[name].make(k); return Array.isArray(d) ? d : [d]; });
