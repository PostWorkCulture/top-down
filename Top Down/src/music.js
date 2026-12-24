// The music, played by the instruments below and written out as notes. Made in the browser like every
// other sound (see synth.js), away from the main thread by music-worker.js, and played by score.js.
// Each song is a loop in layers of the same length, so layers can come and go without missing a beat.
import { TAU, RATE, N, secs, blank, noise, low, high, band, shape, sum, place, sub, ping, two } from './synth.js';

const freq = (m) => 440 * 2 ** ((m - 69) / 12);
export const VERSION = 1; // raise this when the music changes, so browsers make it again
// The same note played the same way is only worked out once
const once = (play) => { const kept = new Map(); return (...how) => { const k = how.join(); let d = kept.get(k); if (!d) kept.set(k, (d = play(...how))); return d; }; };

/* ---------- Instruments ---------- */
const kick = () => sum(secs(0.34), [sub(0.34, 135, 46, 38, 11), 1], [shape(low(noise(secs(0.03)), 2600), (t) => Math.exp(-t * 190)), 0.5]);
const snare = () => sum(secs(0.22), [shape(band(noise(secs(0.22)), 2100, 0.6), (t) => Math.exp(-t * 26)), 1.5], [ping(188, 30, 0.55, 3), 1]);
const clap = () => shape(band(noise(secs(0.26)), 1500, 1), (t) => 2 * (t < 0.028 ? Math.exp(-(t % 0.0095) * 260) : Math.exp(-(t - 0.028) * 24)));
const snap = () => sum(secs(0.09), [shape(band(noise(secs(0.09)), 2500, 2.2), (t) => Math.exp(-t * 75)), 2], [ping(1650, 110, 0.22), 1]);
const hat = (open) => shape(high(noise(secs(open ? 0.24 : 0.07)), 7200), (t) => Math.exp(-t * (open ? 17 : 85)));
const shaker = () => shape(high(noise(secs(0.09)), 5200), (t) => Math.min(1, t * 55) * Math.exp(-t * 48));
// A round bass, plucked: the brighter parts of the note die away first
const bass = once((m, len, v = 1) => { const d = blank(len + 0.05), f = freq(m); for (let i = 0; i < d.length; i++) { const t = i / RATE, p = TAU * f * t, e = Math.min(1, t * 260) * Math.min(1, (len + 0.05 - t) * 30) * (0.45 + 0.55 * Math.exp(-t * 5)); let y = Math.sin(p); for (let h = 2; h < 8; h++) y += (Math.sin(p * h) / h) * Math.exp(-t * (3 + h * 3.2)); d[i] = Math.tanh(y * 1.1) * e * v; } return d; });
// Electric piano
const keys = once((m, len, v = 1) => { const d = blank(len + 0.25), f = freq(m); for (let i = 0; i < d.length; i++) { const t = i / RATE, p = TAU * f * t, e = Math.min(1, t * 320) * Math.exp(-t * 1.5) * Math.min(1, Math.exp(-(t - len) * 16)); d[i] = (Math.sin(p + (0.3 + 0.9 * Math.exp(-t * 7)) * Math.sin(p)) + 0.1 * Math.exp(-t * 22) * Math.sin(p * 14)) * e * v; } return d; });
// A muted guitar chop, all wrist
const chop = once((a, b, c, v = 1) => { const d = blank(0.1); for (const m of [a, b, c]) { const f = freq(m); for (let i = 0; i < d.length; i++) { const t = i / RATE, p = TAU * f * t; let y = 0; for (let h = 1; h < 8; h++) y += Math.sin(p * h + h) / h ** 0.8; d[i] += y * Math.exp(-t * 46) * v * 0.3; } } return band(d, 1500, 0.6); });
// Marimba: wood, not bell
const wood = once((m, v = 1) => { const f = freq(m); return sum(secs(0.6), [ping(f, 7.5, v), 1], [ping(f * 3.93, 26, 0.32 * v), 1], [ping(f * 9.2, 70, 0.1 * v), 1]); });
// Someone whistling the tune
const whistle = once((m, len, v = 1, from = m) => { const d = blank(len + 0.09), air = band(noise(d.length), freq(m), 6); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE, e = Math.min(1, t * 26) * Math.min(1, (len + 0.09 - t) * 13); p += (TAU * freq(m + (from - m) * Math.exp(-t * 48))) * (1 + 0.006 * Math.sin(t * 35) * Math.min(1, t * 3.2)) / RATE; d[i] = (Math.sin(p) + 0.09 * Math.sin(2 * p) + air[i] * 0.16) * e * v; } return d; });
// Organ, held under the last lap
const organ = once((m, len, v = 1) => { const d = blank(len), f = freq(m); for (let i = 0; i < d.length; i++) { const t = i / RATE, p = TAU * f * t; d[i] = (Math.sin(p) + 0.6 * Math.sin(p * 2) + 0.35 * Math.sin(p * 3) + 0.2 * Math.sin(p * 6)) * Math.min(1, t * 60) * Math.min(1, (len - t) * 40) * v; } return d; });

/* ---------- Writing it down ---------- */
// Everything is counted in sixteenths of a bar. swing pushes every other one late, by this much of a sixteenth.
function song({ tempo, bars, swing }, layers) {
  const beat = 60 / tempo, s = beat / 4, len = bars * 16 * s, at = (k) => (k + (Math.floor(k) % 2 ? swing : 0)) * s, out = {};
  for (const name in layers) { const S = two(() => blank(len)); layers[name]((sound, step, vol = 1, pan = 0) => place(S, sound, at(step), vol, pan, true), s); out[name] = S; }
  return out;
}
const each = (bars, write) => { for (let b = 0; b < bars; b++) write(b * 16, b); };
const pattern = (text, hit) => [...text.replaceAll(' ', '')].forEach((c, k) => { if (c !== '.') hit(k, c === 'x' ? 1 : c === 'o' ? 0.55 : 0.3); }); // x loud, o middling, - soft

/* ---------- In the menus: easy-going, finger clicks and a marimba ---------- */
function menu() {
  const chords = [[48, [64, 67, 71, 74]], [45, [64, 67, 72, 76]], [50, [65, 69, 72, 76]], [43, [65, 69, 71, 76]], [52, [62, 67, 71, 74]], [45, [61, 67, 71, 76]], [50, [65, 69, 72, 76]], [43, [65, 68, 71, 74]]];
  const tune = [[[0, 79], [3, 76], [6, 79], [8, 83], [14, 81]], [[0, 79], [6, 76], [10, 72], [12, 74]], [[0, 77], [3, 74], [6, 77], [8, 81], [14, 79]], [[0, 77], [6, 74], [10, 71]], [[0, 79], [3, 76], [6, 79], [8, 83], [11, 86], [14, 83]], [[0, 85], [6, 81], [10, 79], [12, 76]], [[0, 77], [2, 79], [4, 81], [8, 84], [12, 81]], [[0, 79], [6, 74], [10, 71], [14, 74]]];
  const K = kick(), C = snap(), H = hat(false), A = shaker();
  return song({ tempo: 98, bars: 8, swing: 0.3 }, {
    all: (put, s) => each(8, (o, b) => {
      const [root, notes] = chords[b];
      pattern('x... ..o. x... ...-', (k, v) => put(K, o + k, 0.5 * v)); pattern('.... x... .... x...', (k) => put(C, o + k, 0.42, 0.25)); pattern('--o- --o- --o- --o-', (k, v) => put(A, o + k, 0.16 * v, -0.4)); if (b % 2) put(H, o + 14, 0.12, 0.35);
      for (const [k, m, l, v] of [[0, root, 5, 1], [6, root + 7, 1.6, 0.7], [8, root + 12, 3, 0.8], [12, root + 7, 1.6, 0.75], [14, (chords[(b + 1) % 8][0] + root) / 2 > root ? chords[(b + 1) % 8][0] - 1 : chords[(b + 1) % 8][0] + 1, 1.6, 0.7]]) put(bass(m - 12 < 28 ? m : m - 12, l * s, v), o + k, 0.34);
      for (const [k, l, v] of [[2, 2, 0.8], [7, 1, 0.6], [10, 4, 0.9]]) notes.forEach((m, n) => put(keys(m, l * s, v), o + k, 0.075, n * 0.3 - 0.45));
      tune[b].forEach(([k, m]) => put(wood(m), o + k, 0.24, 0.15));
    }),
  });
}

/* ---------- In a race: quicker and funkier, in A minor so the horns at the start and finish fit ---------- */
function race() {
  const Am = [45, [60, 64, 67]], D = [50, [60, 64, 66]], F = [41, [60, 64, 69]], G = [43, [59, 62, 67]], Em = [40, [59, 62, 67]], C = [48, [60, 64, 67]], E = [40, [59, 62, 68]];
  const chords = [Am, Am, D, D, Am, Am, F, G, F, G, Em, Am, F, G, C, E];
  const hook = [[[0, 76, 2], [3, 79, 1], [4, 81, 3], [8, 79, 1], [10, 76, 4]], [[0, 74, 2], [3, 76, 1], [6, 79, 2], [10, 76, 4]], [[0, 81, 2], [3, 84, 1], [4, 81, 3], [8, 79, 1], [10, 78, 4]], [[0, 76, 2], [3, 78, 1], [6, 81, 2], [10, 76, 4]]];
  const tune = [...hook, hook[0], hook[1], [[0, 81, 3], [4, 84, 3], [8, 81, 2], [12, 77, 3]], [[0, 83, 3], [4, 86, 3], [8, 83, 2], [12, 79, 4]], [[0, 84, 6], [8, 81, 3], [12, 79, 3]], [[0, 83, 6], [8, 79, 3], [12, 74, 3]], [[0, 79, 6], [8, 83, 6]], [[0, 81, 11]], [[0, 84, 3], [4, 84, 3], [8, 86, 3], [12, 84, 3]], [[0, 83, 3], [4, 83, 3], [8, 84, 3], [12, 86, 3]], [[0, 88, 6], [8, 84, 3], [12, 79, 3]], [[0, 80, 5], [6, 83, 5], [12, 76, 3]]];
  const K = kick(), S = snare(), P = clap(), H = hat(false), O = hat(true), A = shaker();
  return song({ tempo: 126, bars: 16, swing: 0.12 }, {
    // Drums and bass
    base: (put, s) => each(16, (o, b) => {
      const root = chords[b][0], low1 = root - 12 < 28 ? root : root - 12, turn = b % 8 === 7;
      pattern(b % 2 ? 'x..o ..x. .ox. ....' : 'x... ..x. ..x. .o..', (k, v) => put(K, o + k, 0.62 * v)); pattern(turn ? '.... x..- .-.. x-ox' : '.... x..- .-.. x..-', (k, v) => put(S, o + k, 0.34 * v)); pattern('o-x- o-x- o-x- o-x-', (k, v) => put(H, o + k, 0.15 * v, 0.3)); if (b % 4 === 3) put(O, o + 14, 0.15, 0.3);
      const line = b < 8 ? [[0, 0, 2, 1], [3, 0, 1, 0.7], [6, 12, 1, 0.8], [7, 10, 1, 0.6], [10, 0, 1.6, 0.9], [12, 7, 1, 0.7], [14, 10, 1.4, 0.8]] : [[0, 0, 3, 1], [4, 12, 1, 0.7], [6, 0, 1.6, 0.8], [8, 0, 1, 0.8], [10, 7, 1.6, 0.8], [12, 12, 1, 0.75], [14, 7, 1.4, 0.7]];
      const third = (n) => (n === 10 && root === 41 ? 9 : n === 10 && root === 48 ? 9 : n); for (const [k, n, l, v] of line) put(bass(low1 + third(n), l * s, v), o + k, 0.36);
    }),
    // Guitar chops, electric piano and the tune
    top: (put, s) => each(16, (o, b) => {
      const notes = chords[b][1]; pattern(b < 8 ? '..x. .x-. ..x. x.-.' : '..x. ..x. ..x. ..x.', (k, v) => put(chop(...notes.map((m) => m + 12), v), o + k, 0.42, -0.5));
      for (const [k, l, v] of b < 8 ? [[0, 1.4, 0.8], [6, 3, 0.9]] : [[0, 6, 0.9], [8, 6, 0.8]]) notes.forEach((m, n) => put(keys(m, l * s, v), o + k, 0.085, 0.2 + n * 0.25));
      let was = tune[(b + 15) % 16].at(-1)[1]; tune[b].forEach(([k, m, l]) => { if (b < 8) { put(wood(m), o + k, 0.22, 0.1); if (b > 3) put(wood(m - 12), o + k, 0.12, -0.15); } else put(whistle(m, l * s * 0.92, 1, Math.abs(was - m) < 6 ? was : m - 1), o + k, 0.1, 0.05); was = m; });
    }),
    // Only on the last lap: claps, a shaker and an organ
    last: (put, s) => each(16, (o, b) => {
      pattern('.... x... .... x...', (k) => put(P, o + k, 0.26, 0.1)); pattern('xoxo xoxo xoxo xoxo', (k, v) => put(A, o + k, 0.2 * v, -0.45));
      for (const [k, l] of [[0, 3], [3, 3], [6, 2], [10, 2], [12, 3.6]]) chords[b][1].forEach((m, n) => put(organ(m, l * s * 0.85), o + k, 0.035, n * 0.5 - 0.5));
    }),
  });
}

// Loudness of each layer once made. The layers of one song keep the balance they were written with.
export const SONGS = { menu: { make: menu, rms: 0.13 }, race: { make: race, rms: 0.13, mono: ['base', 'last'] } }; // mono: layers that do not need two sides, to save memory
export function compose(name) {
  const { make, rms, mono = [] } = SONGS[name], L = make(); for (const k of mono) { const [a, b] = L[k]; for (let i = 0; i < a.length; i++) a[i] = (a[i] + b[i]) / 2; L[k] = [a]; }
  const all = Object.values(L); for (const sides of all) for (const d of sides) high(d, 32, true); // nothing so low that it only eats up loudness
  const n = all[0][0].length, main = Object.entries(L).filter(([k]) => k !== 'last').map(([, d]) => d); let e = 0; for (const s of [0, 1]) for (let i = 0; i < n; i++) { let y = 0; for (const d of main) y += (d[s] || d[0])[i]; e += y * y; }
  const g = rms / Math.sqrt(e / (2 * n)); for (const sides of all) for (const d of sides) for (let i = 0; i < n; i++) { const y = d[i] * g; d[i] = Math.abs(y) < 0.5 ? y : Math.sign(y) * (0.5 + 0.4 * Math.tanh((Math.abs(y) - 0.5) / 0.4)); }
  return L;
}
