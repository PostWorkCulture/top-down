// The band: every instrument and effect the songs in songs.js are played with. Like the other sounds
// they are worked out from nothing, away from the main thread, by music-worker.js.
// Everything here is at SR samples a second. S is a stereo pair, d is one side.
export const SR = 32000;
const TAU = Math.PI * 2;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let seed = 1;
export const reseed = (n) => { seed = n; }; // each song starts from its own number, so it is the same every time it is made
export const R = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const N = () => R() * 2 - 1, rnd = (a, b) => a + R() * (b - a), blank = (s) => new Float32Array(Math.ceil(s * SR)), pair = (s) => [blank(s), blank(s)];
// The same note played the same way is only worked out once in a song
let kept = new Map(), named = 0; export const forget = () => { kept = new Map(); };
const once = (play) => { const id = named++; return (...how) => { const k = `${id} ${how.join()}`; let d = kept.get(k); if (!d) kept.set(k, (d = play(...how))); return d; }; };

/* ---------- Tools ---------- */
export const shape = (d, f) => { for (let i = 0; i < d.length; i++) d[i] *= f(i / SR); return d; };
export const noise = (s) => { const d = blank(s); for (let i = 0; i < d.length; i++) d[i] = N(); return d; };
export const add = (to, from, g = 1, at = 0) => { for (let i = 0, k = Math.round(at * SR), n = Math.min(from.length, to.length - k); i < n; i++) to[k + i] += from[i] * g; return to; };
const peakTo = (d, p = 1) => { let m = 1e-9; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] *= p / m; return d; };
// A filter that can move while the note plays. cut: Hz, or a function of time. q: how much it sings where it cuts
export function filter(d, kind, cut, q = 0.7) {
  let a = 0, b = 0, g = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q, moving = typeof cut === 'function', low = kind === 'low', band = kind === 'band';
  for (let i = 0; i < d.length; i++) {
    if (moving ? i % 16 === 0 : i === 0) { g = Math.tan(Math.PI * Math.min(0.46, Math.max(20, moving ? cut(i / SR) : cut) / SR)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const x = d[i], v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; d[i] = low ? v2 : band ? v1 * k : x - k * v1 - v2;
  }
  return d;
}
const tone = (len, f, fall, amp = 1, bend = 0) => { const d = blank(len); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += (TAU * f * (1 + bend * Math.exp(-t * 40))) / SR; d[i] = Math.sin(p) * Math.exp(-t * fall) * amp * Math.min(1, i / 12); } return d; };
// Adds a saw wave without the harsh fizz of a plain one. f: Hz, or a function of time
export function saw(d, f, amp = 1, env = null) {
  const moving = typeof f === 'function'; let p = R(), w = moving ? f(0) / SR : f / SR;
  for (let i = 0; i < d.length; i++) { if (moving && i % 8 === 0) w = f(i / SR) / SR; p += w; if (p >= 1) p -= 1; let y = 2 * p - 1; if (p < w) { const x = p / w; y -= x + x - x * x - 1; } else if (p > 1 - w) { const x = (p - 1) / w; y -= x * x + x + x + 1; } d[i] += y * (env ? env(i / SR) : 1) * amp; } return d;
}
const gate = (len, a, r) => (t) => Math.min(1, t / a) * Math.min(1, Math.max(0, len - t) / r); // up in a, held, and down in the last r seconds
const push = (d, k) => { for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k); return d; };

/* ---------- Drums ---------- */
export const kick = once((kind) => {
  const [len, f0, f1, fall, hold, decay, click, k] = { dusty: [0.36, 165, 55, 34, 0.012, 13, 0.55, 1.7], house: [0.38, 260, 47, 40, 0.05, 11, 0.6, 2.3], trap: [0.3, 240, 50, 46, 0.02, 14, 0.8, 2.6], dnb: [0.24, 280, 60, 50, 0.02, 17, 0.9, 2.4], hard: [0.34, 300, 45, 44, 0.05, 12, 0.9, 3.4] }[kind], d = blank(len), n = filter(noise(0.03), 'low', kind === 'dusty' ? 2600 : 6500); let p = 0;
  for (let i = 0; i < d.length; i++) { const t = i / SR; p += (TAU * (f1 + (f0 - f1) * Math.exp(-t * fall))) / SR; d[i] = Math.tanh(k * Math.sin(p) * Math.exp(-Math.max(0, t - hold) * decay)) * Math.min(1, (len - t) * 40); } for (let i = 0; i < n.length; i++) d[i] += n[i] * click * Math.exp((-i / SR) * 260); return peakTo(d);
});
export const snare = once((kind) => {
  const [len, f, fall, body, hiss, bright, k] = { dusty: [0.3, 187, 24, 0.9, 20, 5200, 1.5], brush: [0.26, 210, 40, 0.25, 17, 4200, 1], trap: [0.3, 205, 26, 0.7, 19, 9000, 1.8], dnb: [0.3, 222, 21, 1, 18, 9500, 2], big: [0.42, 172, 17, 1, 12, 7800, 2.2] }[kind], d = blank(len);
  add(d, tone(len, f, fall, body, 0.35)); add(d, tone(len, f * 1.78, fall * 1.4, body * 0.5, 0.2)); const a = filter(noise(len), 'band', 2300, 0.5), b = filter(filter(noise(len), 'high', 3200), 'low', bright);
  for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] += (a[i] * 1.1 + b[i] * 0.8) * Math.min(1, t * 900) * (0.45 * Math.exp(-t * 90) + 0.75 * Math.exp(-t * hiss)); } return peakTo(push(d, k));
});
export const clap = once((kind) => { // several hands, never quite together
  const len = kind === 'big' ? 0.5 : 0.32, n = filter(noise(len), 'band', 1650, 0.8), h = filter(noise(len), 'high', 3800), d = blank(len), last = 0.031; for (let i = 0; i < d.length; i++) { const t = i / SR, e = t < last ? Math.exp(-(t % 0.0104) * 230) : Math.exp(-(t - last) * (kind === 'big' ? 13 : 23)); d[i] = (n[i] * 1.6 + h[i] * 0.35) * e; } return peakTo(push(d, 1.5));
});
export const snap = once(() => { const d = filter(noise(0.12), 'band', 2300, 1.8); shape(d, (t) => Math.min(1, t * 900) * Math.exp(-t * 58) * 2); return peakTo(add(d, tone(0.12, 1480, 95, 0.5))); });
export const rim = once(() => peakTo(add(add(tone(0.09, 1720, 90), tone(0.09, 480, 60, 0.8)), shape(filter(noise(0.02), 'high', 3000), (t) => Math.exp(-t * 400)), 0.5)));
// Cymbals: six clashing square waves, the way the old drum machines did it, and some hiss
const metal = (len, high, k) => { const d = blank(len), F = [205.3, 304.4, 369.6, 522.7, 540, 800].map((f) => (f * k) / SR), P = F.map(R); for (let i = 0; i < d.length; i++) { let y = 0; for (let q = 0; q < 6; q++) { P[q] += F[q]; if (P[q] >= 1) P[q] -= 1; y += P[q] < 0.5 ? 1 : -1; } d[i] = y / 6 + N() * 0.35; } return filter(filter(d, 'high', high), 'high', high * 0.8); };
export const hat = once((fall = 60, k = 1) => peakTo(shape(metal(Math.min(0.5, 6 / fall), 7000, 5.4 * k), (t) => Math.min(1, t * 2500) * Math.exp(-t * fall))));
export const dusthat = once((fall = 55) => peakTo(filter(shape(filter(noise(Math.min(0.4, 6 / fall)), 'high', 4600), (t) => Math.min(1, t * 1500) * Math.exp(-t * fall)), 'low', 9000))); // through an old sampler
export const ride = once(() => peakTo(add(shape(metal(0.7, 5200, 4.1), (t) => Math.exp(-t * 6.5) * 0.7 + Math.exp(-t * 60)), tone(0.5, 3120, 22, 0.12))));
export const shaker = once(() => peakTo(shape(filter(noise(0.1), 'band', 6800, 0.8), (t) => Math.min(1, t * 40) * Math.exp(-t * 42))));
export const crash = once((len = 2.6) => [0, 1].map(() => peakTo(shape(add(metal(len, 3800, 4.7), filter(noise(len), 'high', 4600), 0.8), (t) => Math.min(1, t * 700) * Math.exp(-t * (5.6 / len)) * Math.min(1, (len - t) * 4)))));
export const conga = once((m, slap = 0) => { const f = hz(m), d = tone(0.34, f, slap ? 26 : 13, 1, 0.12); add(d, tone(0.2, f * 1.62, 34, 0.35)); add(d, shape(filter(noise(0.04), 'band', slap ? 2600 : 1100, 0.7), (t) => Math.exp(-t * 130)), slap ? 1.4 : 0.6); return peakTo(d); });
export const tom = once((m) => { const d = tone(0.5, hz(m), 9, 1, 0.5); return peakTo(push(add(d, shape(filter(noise(0.08), 'low', 2200), (t) => Math.exp(-t * 60)), 0.7), 1.4)); });

/* ---------- Bass ---------- */
// Played with a finger, or picked and pushed hard through an amplifier (fuzz)
export const bass = once((m, len, v = 1, fuzz = 0) => {
  const f = hz(m), L = len + 0.06, d = blank(L), g = gate(L, 0.004, 0.05); saw(d, f, 0.55); saw(d, f * 1.003, 0.35); let p = 0; const s = blank(L); for (let i = 0; i < s.length; i++) { p += (TAU * f) / SR; s[i] = Math.sin(p) * 0.9; }
  filter(d, 'low', (t) => (fuzz ? 420 : 210) + (fuzz ? 2300 : 1100) * (0.4 + 0.6 * v) * Math.exp(-t * (fuzz ? 5 : 11)), 0.9); for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = Math.tanh((d[i] + s[i]) * (fuzz ? 2.6 : 1.25)) * g(t) * (0.5 + 0.5 * Math.exp(-t * 3.4)); } add(d, shape(filter(noise(0.02), 'band', 900, 0.7), (t) => Math.exp(-t * 260)), 0.25 * v); return shape(d, () => v);
});
// The long falling boom under trap. Pushed until it can be heard on a phone too. to: the note it slides to
export const boom = once((m, len, v = 1, to = m, drive = 2.4) => {
  const L = len + 0.05, d = blank(L), g = gate(L, 0.002, 0.05), a = hz(m), b = hz(to), when = len * 0.5; let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, s = Math.min(1, Math.max(0, (t - when) / 0.07)), f = a * (b / a) ** (s * s * (3 - 2 * s)); p += (TAU * f * (1 + 1.5 * Math.exp(-t * 55))) / SR; const y = Math.sin(p) + 0.12 * Math.sin(2 * p); d[i] = Math.tanh(y * drive * (0.35 + 0.65 * Math.exp(-t * 1.5))) * g(t) * (0.55 + 0.45 * Math.exp(-t * 1.6)) * v; } return filter(d, 'low', 5200);
});
// Two or three saws beating against each other over a plain low note
export const reese = once((m, len, v = 1, cut = 700) => {
  const f = hz(m), L = len + 0.05, d = blank(L), g = gate(L, 0.008, 0.04); for (const k of [0.9925, 1, 1.0085]) saw(d, f * 2 * k, 0.34); filter(d, 'low', (t) => cut * (0.75 + 0.45 * Math.sin(t * 7 + 1)), 1.1); push(d, 1.8); filter(d, 'high', 110); let p = 0; for (let i = 0; i < d.length; i++) { p += (TAU * f) / SR; d[i] = (d[i] * 0.62 + Math.tanh(1.5 * Math.sin(p)) * 0.8) * g(i / SR) * v; } return d;
});
export const pump = once((m, len, v = 1, open = 1) => { const f = hz(m), L = len + 0.03, d = blank(L), g = gate(L, 0.003, 0.03); saw(d, f, 0.6); saw(d, f * 2.004, 0.28); filter(d, 'low', (t) => 160 + 2100 * open * Math.exp(-t * 17), 1.4); let p = 0; for (let i = 0; i < d.length; i++) { p += (TAU * f) / SR; d[i] = Math.tanh((d[i] + Math.sin(p) * 0.85) * 1.6) * g(i / SR) * v; } return d; }); // short and round, for house
// One long line on a squelchy little box: [step, note, steps long, loud, slide into it]. s: seconds a step
export function acid(line, total, s, open) {
  const d = blank(total), f = new Float32Array(d.length), e = new Float32Array(d.length), a = new Float32Array(d.length); let was = 0;
  for (const { k, m, len, v, to } of line) { const from = Math.round(k * s * SR), till = Math.min(d.length, Math.round((k + len) * s * SR)), F = hz(m), slide = to !== undefined && was; for (let i = from; i < till; i++) { const t = (i - from) / SR; f[i] = slide ? was + (F - was) * (1 - Math.exp(-t * 45)) : F; e[i] = Math.exp(-t * (v > 0.9 ? 9 : 14)) * (v > 0.9 ? 1 : 0.55); a[i] = Math.min(1, t * 500 + (slide ? 1 : 0)) * Math.min(1, (till - i) / 160) * (v > 0.9 ? 1 : 0.72); } was = F; }
  let p = 0, now = 200; for (let i = 0; i < d.length; i++) { if (f[i]) now = f[i]; const w = now / SR; p += w; if (p >= 1) p -= 1; let y = 2 * p - 1; if (p < w) { const x = p / w; y -= x + x - x * x - 1; } else if (p > 1 - w) { const x = (p - 1) / w; y -= x * x + x + x + 1; } d[i] = y; }
  const cut = (t) => { const i = Math.min(e.length - 1, Math.round(t * SR)); return open(t) * (0.35 + 1.5 * e[i]) + 120; }; filter(d, 'low', cut, 3.6); filter(d, 'low', (t) => cut(t) * 1.4, 0.8); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * a[i] * 1.7); return d;
}

/* ---------- Keys and strings ---------- */
export const rhodes = once((m, len, v = 1) => { // electric piano: a struck tine, warm when soft and barking when hard
  const f = hz(m), d = blank(len + 0.3); for (let i = 0; i < d.length; i++) { const t = i / SR, p = TAU * f * t, e = Math.min(1, t * 420) * Math.exp(-t * (0.9 + f / 900)) * Math.min(1, Math.exp(-(t - len) * 14)); d[i] = Math.tanh((Math.sin(p + (0.25 + 1.15 * v * Math.exp(-t * 5)) * Math.sin(p)) + 0.11 * v * Math.exp(-t * 16) * Math.sin(p * 14.02)) * e * 1.15) * v; } return d;
});
export const piano = once((m, len, v = 1, soft = 0) => { // partials that sharpen as they go up, each dying at its own speed. soft: felt between hammer and string
  const f = hz(m), L = len + 0.35, d = blank(L), top = Math.min(soft ? 9 : 18, Math.floor(13000 / f)), rel = Math.exp(-9 / SR), off = Math.round(len * SR);
  for (let h = 1; h <= top; h++) for (const det of [0.9994, 1.0007]) { const w = (TAU * f * h * det * Math.sqrt(1 + 0.00042 * h * h)) / SR, c = 2 * Math.cos(w), k = Math.exp(-(0.7 + f / 420 + h * (soft ? 0.95 : 0.55)) / SR), amp = (Math.abs(Math.sin(h * 0.39 + 0.35)) + 0.12) / h ** (soft ? 1.7 : 0.95), ph = R() * 0.6; let y1 = Math.sin(ph - w), y2 = Math.sin(ph - 2 * w), e = amp * 0.5; for (let i = 0; i < d.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; e *= k; if (i > off) e *= rel; d[i] += y * e; } }
  add(d, shape(filter(noise(0.04), 'low', soft ? 700 : 2400), (t) => Math.exp(-t * 110)), soft ? 0.5 : 0.3); return shape(d, (t) => Math.min(1, t * 700) * Math.min(1, (L - t) * 20) * v);
});
// A plucked string, worked out by sending a scratch of noise round and round. bright 0 to 1; mute: the hand on the bridge
export const pluck = once((m, len, v = 1, bright = 0.5, mute = 0) => {
  const f = hz(m), b = mute ? 0.5 : 0.28 + 0.2 * (1 - bright), P = SR / f - 1 - b, n = Math.floor(P), fr = P - n, L = len + 0.12, d = blank(L), line = new Float32Array(n + 1), back = Math.exp(-(mute ? 26 : 1.5 + f / 700) / f); let lp = 0, q = 0, was = 0, ap = 0; const a = 0.12 + 0.75 * bright * (0.5 + 0.5 * v);
  for (let i = 0; i <= n; i++) { lp += a * (N() - lp); line[i] = lp; } const at = Math.max(1, Math.round(n * 0.17)), raw = line.slice(); for (let i = 0; i <= n; i++) line[i] = raw[i] - 0.8 * raw[(i + n + 1 - at) % (n + 1)]; // where along the string it is picked
  for (let i = 0; i < d.length; i++) { const x = line[q], y = (x * (1 - b) + was * b) * back; was = x; const z = y * (1 - fr) + ap * fr; ap = y; line[q] = z; q = q === n ? 0 : q + 1; d[i] = x; } const g = gate(L, 0.0015, 0.11); peakTo(d); return shape(d, (t) => g(t) * v);
});
// Bowed strings, a choir, or a warm pad: many saws a little out of tune, opened slowly. Stereo
export const strings = once((m, len, v = 1, cut = 1800, up = 0.35, down = 0.6, voices = 5) => {
  const f = hz(m), L = len + down, S = pair(L), g = gate(L, up, down); for (let k = 0; k < voices; k++) { const det = 1 + (k / (voices - 1) - 0.5) * 0.017, vib = rnd(4.4, 5.8), ph = R() * 6; for (const s of [0, 1]) if (k % 2 === s || k === voices >> 1) saw(S[s], (t) => f * det * (1 + 0.0026 * Math.sin(t * vib * TAU + ph) * Math.min(1, t * 2)), 0.5 / Math.sqrt(voices)); } for (const d of S) { filter(d, 'low', (t) => cut * (0.55 + 0.45 * Math.min(1, t / (up * 1.6))), 0.6); shape(d, (t) => g(t) * v); } return S;
});
// Seven saws a side for the big chords in house
export const supersaw = once((m, len, v = 1, cut = 5200, up = 0.006) => { const f = hz(m), L = len + 0.12, S = pair(L), g = gate(L, up, 0.12), D = [-0.0112, -0.0062, -0.0021, 0, 0.0023, 0.0064, 0.0108]; for (const s of [0, 1]) { D.forEach((x, k) => saw(S[s], f * (1 + x * (s ? 1 : -1)), k === 3 ? 0.34 : 0.2)); filter(S[s], 'high', f * 0.8); filter(S[s], 'low', (t) => cut * (0.6 + 0.4 * Math.exp(-t * 5)), 0.8); shape(S[s], (t) => g(t) * v); } return S; });
export const blip = once((m, len, v = 1, cut = 3400, q = 1.6) => { const f = hz(m), L = len + 0.25, d = blank(L); saw(d, f, 0.5); saw(d, f * 1.006, 0.4); filter(d, 'low', (t) => 260 + cut * v * Math.exp(-t * 13), q); const g = gate(L, 0.002, 0.2); return shape(d, (t) => g(t) * Math.exp(-t * 3.2) * v); }); // a plucked synth
export const horns = once((m, len, v = 1, bright = 1) => { const f = hz(m), L = len + 0.1, S = pair(L), g = gate(L, 0.02, 0.1); [0.994, 0.9985, 1.002, 1.0065].forEach((x, k) => saw(S[k % 2], (t) => f * x * (1 - 0.035 * Math.exp(-t * 45)) * (1 + 0.003 * Math.sin(t * 33 + k)), 0.5)); for (const d of S) { filter(d, 'low', (t) => (330 + 3600 * bright * v * Math.min(1, t * 26) * (0.35 + 0.65 * Math.exp(-t * 4.5))) * Math.min(1.6, (f / 200) ** 0.35), 0.9); push(d, 1.7); shape(d, (t) => g(t) * v); } return S; });
// A breath across a pipe. from: the note it slides up out of
export const flute = once((m, len, v = 1, from = m, breath = 1) => { const L = len + 0.12, d = blank(L), g = gate(L, 0.05, 0.11), F = hz(m), n = filter(noise(L), 'band', F, 5), h = filter(noise(L), 'band', 3400, 0.8); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR, f = hz(m + (from - m) * Math.exp(-t * 26)) * (1 + 0.0055 * Math.sin(t * 31) * Math.min(1, Math.max(0, t - 0.18) * 4)); p += (TAU * f) / SR; d[i] = (Math.sin(p) + 0.22 * Math.sin(2 * p + 0.4) + 0.07 * Math.sin(3 * p) + n[i] * 0.55 * breath + h[i] * breath * (0.035 + 0.3 * Math.exp(-t * 34))) * g(t) * v; } return d; });

/* ---------- Effects, on a whole part at once ---------- */
export const both = (S, f) => { for (const d of S) f(d); return S; };
export const eq = (S, kind, f, q) => both(S, (d) => filter(d, kind, f, q));
export const warm = (S, k) => both(S, (d) => { const g = 1 / Math.tanh(k); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * k) * g; });
// A room or a hall: eight echoes feeding each other. secs: how long it rings, dull: how fast the top goes
export function room(S, { secs = 1.4, dull = 0.35, wet = 0.25, size = 1, low = 180 } = {}) { // worked out at half the rate, because an echo has no top to lose
  const n = S[0].length, half = SR / 2, D = [551, 661, 767, 853, 977, 1091, 1193, 1321].map((x) => Math.max(20, Math.round(x * size))), L = D.map((x) => new Float32Array(x)), Q = new Int32Array(8), G = Float64Array.from(D, (x) => 10 ** ((-3 * x) / half / secs)), f = new Float64Array(8), o = new Float64Array(8), a = 1 - Math.exp((-TAU * low) / half), keep = 1 - dull, A = S[0], B = S[1]; let h0 = 0, h1 = 0, wl = 0, wr = 0;
  for (let i = 0; i + 1 < n; i += 2) {
    let sum = 0; for (let k = 0; k < 8; k++) { f[k] += keep * (L[k][Q[k]] - f[k]); sum += o[k] = f[k] * G[k]; } sum *= 0.25; const l = (A[i] + A[i + 1]) * 0.5, r = (B[i] + B[i + 1]) * 0.5; h0 += a * (l - h0); h1 += a * (r - h1); const x = (l - h0) * 0.5, y = (r - h1) * 0.5; // no bass in the echo, or it turns to mud
    for (let k = 0; k < 8; k++) { L[k][Q[k]] = o[k] - sum + (k & 1 ? y : x); if (++Q[k] === D[k]) Q[k] = 0; } const nl = wet * (o[0] - o[2] + o[4] - o[6]), nr = wet * (o[1] - o[3] + o[5] - o[7]); A[i] += (wl + nl) * 0.5; B[i] += (wr + nr) * 0.5; A[i + 1] += nl; B[i + 1] += nr; wl = nl; wr = nr;
  } return S;
}
export function echo(S, { time, back = 0.4, wet = 0.3, cut = 2600 }) { // from one side to the other, darker each time
  const n = S[0].length, D = Math.round(time * SR), A = new Float32Array(D), B = new Float32Array(D), a = 1 - Math.exp((-TAU * cut) / SR); let q = 0, x = 0, y = 0; for (let i = 0; i < n; i++) { x += a * (A[q] - x); y += a * (B[q] - y); const m = (S[0][i] + S[1][i]) * 0.5; A[q] = m + y * back; B[q] = x * back; if (++q === D) q = 0; S[0][i] += x * wet; S[1][i] += (y + x * 0.12) * wet; } return S;
}
// Evens out loud and quiet, which is what makes separate hits sound like one drummer in one room
export function squash(S, { over = 0.3, by = 3, up = 0.004, down = 0.12, gain = 1 } = {}) { const n = S[0].length, a = Math.exp(-1 / (up * SR)), r = Math.exp(-1 / (down * SR)); let e = 0; for (let i = 0; i < n; i++) { const m = Math.max(Math.abs(S[0][i]), Math.abs(S[1][i])); e = m > e ? a * e + (1 - a) * m : r * e + (1 - r) * m; const g = (e > over ? (over / e) ** (1 - 1 / by) : 1) * gain; S[0][i] *= g; S[1][i] *= g; } return S; }
export function duck(S, times, depth = 0.7, back = 0.2) { const n = S[0].length, T = [...times].sort((a, b) => a - b); let k = 0, last = -9; for (let i = 0; i < n; i++) { const t = i / SR; while (k < T.length && T[k] <= t) last = T[k++]; const u = t - last, g = u > back * 2 ? 1 : 1 - depth * Math.min(1, u * 250) * (1 - Math.min(1, u / back)) ** 1.6; S[0][i] *= g; S[1][i] *= g; } return S; } // makes room for the kick
// An old tape machine: pitch that wanders, no top and no bottom
export function tape(S, { wow = 0.0012, cut = 7000, low = 70, k = 1.2 } = {}) { bend(S, (t) => 0.004 + wow * (1 + Math.sin(TAU * 0.55 * t) * 0.7 + Math.sin(TAU * 6.3 * t) * 0.1), 0, 1); for (const d of S) { filter(d, 'low', cut); filter(d, 'high', low); } return warm(S, k); }
export function crush(S, bits = 11, hold = 2) { const q = 2 ** (bits - 1); return both(S, (d) => { let v = 0; for (let i = 0; i < d.length; i++) { if (i % hold === 0) v = Math.round(d[i] * q) / q; d[i] = v; } }); } // a cheap sampler
export const tremble = (S, rate, depth, wide = 0) => { for (const s of [0, 1]) shape(S[s], (t) => 1 - depth * (0.5 + 0.5 * Math.sin(TAU * rate * t + s * wide * Math.PI))); return S; };
export const chorus = (S, depth = 0.0028, wet = 0.5) => bend(S, (t, s) => 0.012 + depth * Math.sin(TAU * 0.62 * t + s * 1.7), 1 - wet * 0.4, wet);
// Plays a part a little late, by an amount that drifts (late: seconds), and mixes it with itself
function bend(S, late, dry, wet) { const n = S[0].length; for (const s of [0, 1]) { const d = S[s], src = d.slice(); let x = 0, step = 0; for (let i = 0; i < n; i++) { if (i % 64 === 0) { x = late(i / SR, s) * SR; step = (late((i + 64) / SR, s) * SR - x) / 64; } else x += step; const at = i - x; if (at < 0) { d[i] = src[i] * dry; continue; } const j = at | 0, f = at - j; d[i] = src[i] * dry + (src[j] * (1 - f) + src[j + 1] * f) * wet; } } return S; }
export const wide = (S, k) => { for (let i = 0; i < S[0].length; i++) { const m = (S[0][i] + S[1][i]) / 2, s = ((S[0][i] - S[1][i]) / 2) * k; S[0][i] = m + s; S[1][i] = m - s; } return S; };

/* ---------- Bits and pieces ---------- */
export const riser = once((len) => [0, 1].map(() => { const d = filter(noise(len), 'band', (t) => 350 * 22 ** (t / len), 1.1); return shape(d, (t) => (t / len) ** 2.2 * 1.6); }));
export const drop = once((len = 1.8) => { const d = blank(len); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; p += (TAU * (34 + 120 * Math.exp(-t * 5))) / SR; d[i] = Math.tanh(1.6 * Math.sin(p)) * Math.exp(-t * 2.4) * Math.min(1, (len - t) * 5); } return d; });
export const swell = once((len) => crash(len).map((d) => d.slice().reverse())); // a cymbal backwards
export const dust = (S, k = 1) => { const n = S[0].length; for (let c = 0; c < (n / SR) * 9; c++) { const at = Math.floor(R() * n), a = (0.04 + R() ** 9) * k, s = R() < 0.5 ? 0 : 1, m = 6 + Math.floor(R() * 26); for (let i = 0; i < m && at + i < n; i++) { const y = N() * a * (1 - i / m); S[s][at + i] += y; S[1 - s][at + i] += y * 0.5; } } const h = noise(n / SR); filter(h, 'band', 3400, 0.4); for (const d of S) add(d, h, 0.008 * k); return S; }; // a record that has been played a lot
// A hand on the record, pulling a sound back and forth under the needle. moves: [seconds, how far, 1 for sound on]
export function scratch(src, moves) { let total = 0; for (const [t] of moves) total += t; const d = blank(total + 0.02); let i = 0, x = 0; for (const [t, far, on] of moves) { const n = Math.round(t * SR), from = x; for (let k = 0; k < n && i < d.length; k++, i++) { const u = k / n; x = from + far * SR * (0.5 - 0.5 * Math.cos(Math.PI * u)); const j = Math.floor(Math.abs(x)), f = Math.abs(x) - j, y = (src[j % src.length] || 0) * (1 - f) + (src[(j + 1) % src.length] || 0) * f; d[i] = on ? y * Math.min(1, k / 60) * Math.min(1, (n - k) / 60) : 0; } } return filter(d, 'band', 1300, 0.5); }
