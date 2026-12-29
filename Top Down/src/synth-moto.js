// Motocross: the bikes, the dirt, the jumps and the places, made with the tools in synth.js.
// Import SOUNDS from synth.js, never this file directly.
// Rules for anything heard every few seconds: short, dull rather than bright, nothing that rings, and enough of it
// between 200 and 900 Hz to be heard on a phone.
import { RATE, HALF, TAU, REVS, R, N, rnd, secs, blank, noise, level, loud, band, low, high, sum, shape, drive, tail, two, place, ping, grit, scatter, sub, sweep, ends, mob, person, voice, brass, clash } from './synth.js';

const stereo = (len) => two(() => blank(len)), done = (S, end = 0.1, k = 1.15) => tail(level(S.map((d) => drive(d, k))), end);
const puff = (len, f, q, up, k) => shape(band(noise(secs(len)), f, q), (t) => Math.min(1, t * up) * Math.exp(-t * k)); // a breath of noise round one pitch
const thud = (len, f, k) => shape(low(noise(secs(len)), f), (t) => Math.min(1, t * 600) * Math.exp(-t * k));
// A clod of earth: a tiny knock with no ring in it
const clod = (lo, hi, a) => { const f = rnd(lo, hi); return ping(f, f * rnd(0.32, 0.6), a, -4); };
const clods = (S, n, from, to, lo, hi, a, lean = 1.6) => { for (let k = 0; k < n; k++) { const u = R() ** lean; place(S, clod(lo, hi, a * rnd(0.3, 1) * (1 - u * 0.75)), from + u * (to - from), 1, rnd(-0.9, 0.9)); } };

/* ---------- Bikes ---------- */
// moto: 4 or 2 strokes   ring: where the exhaust sings, in Hz   rasp: how torn the noise is   tick: valves and chain
// One cylinder, so each bang is heard on its own. A four-stroke barks through a short fat can; a two-stroke fires twice as
// often through a chamber that sings one note, and stumbles until it is on the boil.
export function moto(E, k, hard) {
  const two4 = E.moto === 2, fire = REVS[k] * E.pitch, per = RATE / fire, fires = Math.round((1.9 * fire) / 2) * 2, len = Math.round(fires * per), x = new Float32Array(len), hiss = new Float32Array(len), tick = new Float32Array(len), fall = (two4 ? 0.0012 : 0.0021) * (hard ? 1 : 1.35), dip = two4 ? 0.0034 : 0.0058, span = Math.round(RATE * Math.min(0.02, 1.6 / fire));
  let lazy = 1; for (let f = 0; f < fires; f++) {
    lazy += (N() - lazy) * 0.12; let amp = (hard ? rnd(0.9, 1.06) : rnd(0.8, 1.1)) + lazy * 0.05; if (two4 && (!hard || !k)) amp *= f % 2 ? rnd(0.25, 0.6) : 1; else if (f % 2) amp *= 0.94;
    const at = Math.round((f + N() * (hard ? 0.007 : 0.02)) * per) + len; for (let i = 0; i < span; i++) { const t = i / RATE, e = Math.min(1, t / 0.00035) * Math.exp(-t / fall), q = (at + i) % len; x[q] += amp * (e - 0.5 * Math.exp(-(((t - dip) / 0.0016) ** 2))); hiss[q] += amp * N() * Math.min(1, t / 0.0006) * Math.exp(-t / (fall * 2.2)); }
    for (const [u, a] of [[0.31, 1], [0.78, 0.7]]) { const p = ping(rnd(2300, 4300), rnd(700, 1200), a * rnd(0.5, 1)), b = Math.round((f + u) * per) + len; for (let i = 0; i < p.length; i++) tick[(b + i) % len] += p[i]; }
  }
  const src = sum(len, [x, 1], [hiss, E.rasp * (hard ? 1 : 0.4)]), pipe = new Float32Array(len), D = Math.max(12, Math.round((2 * E.pipe * RATE) / 380)), line = new Float32Array(D), a = 1 - Math.exp((-TAU * (hard ? 3600 : 1700)) / RATE); let lp = 0, q = 0;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < len; i++) { lp += a * (line[q] - lp); const y = src[i] - (hard ? 0.66 : 0.58) * lp; line[q] = y; q = (q + 1) % D; if (pass === 2) pipe[i] = y; }
  const open = low(pipe.map((v, i) => v - pipe[(i || len) - 1]), hard ? 1900 : 900, true, RATE, 0.5), body = two4 ? [[E.ring * 0.42, 1.4, 1], [E.ring, 4.5, hard ? 9 : 4], [E.ring * 2.13, 4, hard ? 7 : 1.4], [E.ring * 3.4, 2.5, hard ? 4 : 0.4]] : [[150, 1.1, 7], [E.ring * 0.52, 1.6, 6], [E.ring, 2.2, hard ? 8 : 4.5], [E.ring * 2.2, 1.7, hard ? 5.5 : 1.3], [E.ring * 4.3, 1.2, hard ? 2.6 : 0.4]]; // what leaves an open pipe is the change in pressure, which is where the bark comes from
  let d = sum(len, [pipe, two4 ? 0.16 : 0.24], [open, hard ? 3 : 1], ...body.map(([f, w, g]) => [band(open, f, w, true), g])); level(d, hard ? 2.6 : 1.3); for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] + 0.16 * d[i] * d[i]); // pushes harder one way than the other, as a real exhaust does
  const gulp = band(noise(len), two4 ? 700 : 420, 0.9, true); for (let i = 0; i < len; i++) { const u = (i / per) % 1; d[i] += gulp[i] * (hard ? 0.34 : 0.08) * Math.sin(Math.PI * u) ** 2; } // breathing in
  d = high(low(sum(len, [d, 1], [tick, E.tick * (hard ? 0.1 : 0.16)]), hard ? 7200 : 2300, true), 58, true); return loud(d, (hard ? 0.26 : 0.19) * (E.level ?? 1));
}
export const gear = () => { const S = stereo(0.16); place(S, sub(0.1, 260, 150, 70, 60), 0, 0.7); place(S, puff(0.05, 1500, 0.9, 900, 120), 0.004, 0.9); place(S, puff(0.04, 900, 1, 900, 130), 0.034, 0.7); return done(S, 0.03, 1); }; // a boot on the lever, and in it goes
export const surge = () => { const S = two(() => shape(sweep(0.95, 1500, 260, 4), (t) => Math.min(1, t * 26) * Math.exp(-t * 4.4) * 3)); place(S, sub(0.5, 96, 52, 12, 7), 0, 0.8); place(S, puff(0.3, 520, 0.7, 60, 13), 0, 1.3); return done(S, 0.2); }; // a boost: a hand in the back, not a jet

/* ---------- Dirt ---------- */
// Loops of three and a half seconds, long enough not to hear them come round
const LONG = 3.5, ground = (parts, n, make, lumps = 0) => { const len = secs(LONG), S = n ? scatter(LONG, n, make, { wrap: true }) : stereo(LONG), am = low(noise(len), 26, true); level(am, 1); return level(S.map((s) => { const x = noise(len), g = sum(len, ...parts.map(([f, a]) => [f(x), a])); for (let i = 0; i < len; i++) g[i] = g[i] * (1 + am[i] * lumps) + s[i]; return g; })); };
export const loam = () => ground([[(x) => band(x, 330, 0.6, true), 1.5], [(x) => low(x, 130, true), 1.3], [(x) => band(x, 950, 0.7, true), 0.26]], 950, () => grit(rnd(260, 1300), rnd(0.004, 0.018), 0.05 + R() ** 4 * 0.8), 0.5).map((d) => low(d, 2400, true)); // soft tyres on packed earth
// Grass and sand are what you ride on most out on the island, so they are soft and dull: a brush of blades over earth, and a low, even hush
export const turf = () => ground([[(x) => band(x, 430, 0.5, true), 1.3], [(x) => low(x, 150, true), 0.9], [(x) => band(x, 1250, 0.6, true), 0.34]], 520, () => grit(rnd(260, 1200), rnd(0.004, 0.018), 0.03 + R() ** 4 * 0.4), 0.55).map((d) => low(d, 2100, true));
export const sand = () => ground([[(x) => band(x, 560, 0.45, true), 1.2], [(x) => low(x, 190, true), 0.8], [(x) => band(x, 1700, 0.6, true), 0.24]], 240, () => grit(rnd(320, 1500), rnd(0.003, 0.01), 0.02 + R() ** 4 * 0.22), 0.2).map((d) => low(d, 2300, true));
export const knobs = () => { const len = secs(2), n = 116, d = new Float32Array(len), g = noise(len); for (let k = 0; k < n; k++) { const at = Math.round((k / n) * len), a = rnd(0.8, 1.05), p = ping(rnd(150, 185), 95, a); for (let i = 0; i < p.length; i++) d[(at + i) % len] += p[i]; for (let i = 0; i < 300; i++) d[(at + i) % len] += g[(at + i) % len] * 0.35 * a * Math.exp(-i / 70); } return [level(low(d, 900, true))]; }; // the blocks of the tyre going by one at a time: a low hum that climbs with speed
// The back wheel tearing the ground up: the blocks of the tyre bite one after another, never quite evenly. That stutter is what says earth. A steady rush of noise says water
export const roost = () => { const S = ground([[(x) => band(x, 300, 0.6, true), 1.3], [(x) => band(x, 800, 0.6, true), 0.5], [(x) => low(x, 170, true), 0.8]], 700, () => grit(rnd(350, 1500), rnd(0.004, 0.016), 0.06 + R() ** 3 * 0.7), 0.5), len = S[0].length, bite = new Float32Array(len).fill(0.3), n = Math.round(LONG * 38), long = secs(0.05);
  for (let k = 0; k < n; k++) { const at = Math.round(((k + rnd(-0.35, 0.35)) / n) * len) + len, a = rnd(0.45, 1.25), fade = rnd(0.008, 0.017); for (let i = 0; i < long; i++) { const t = i / RATE; bite[(at + i) % len] += a * Math.min(1, t / 0.0025) * Math.exp(-t / fade); } } return level(S.map((d) => low(shape(d, (t) => bite[Math.round(t * RATE)]), 2000, true))); };
export function touch() { // wheels down from a hop
  const S = stereo(0.62), a = rnd(0.92, 1.1); place(S, sub(0.3, 118 * a, 58, 26, 17), 0, 0.62); place(S, thud(0.3, 620 * a, 25), 0, 1.5); place(S, puff(0.26, 390 * a, 0.8, 500, 24), 0.004, 1.5, -0.1); place(S, puff(0.2, 1500, 0.7, 50, 24), 0.012, 0.42, 0.15); clods(S, 26, 0.01, 0.34, 300, 1700, 0.3); return done(S, 0.12);
}
export function stomp() { // a big one: back wheel, front wheel, the springs going all the way in, and earth coming down
  const S = stereo(1.15), a = rnd(0.94, 1.08), gap = rnd(0.055, 0.085); place(S, sub(0.5, 124 * a, 44, 20, 10), 0, 0.95); place(S, thud(0.42, 720 * a, 16), 0, 1.9, -0.2); place(S, puff(0.4, 330 * a, 0.7, 400, 15), 0, 1.9, -0.1); place(S, thud(0.3, 560 * a, 21), gap, 1.3, 0.25); place(S, puff(0.24, 520, 0.8, 400, 22), gap, 1, 0.2);
  place(S, puff(0.34, 1350, 0.6, 24, 12), 0.02, 0.6); place(S, puff(0.4, 900, 0.6, 9, 9), 0.2, 0.32); clods(S, 70, 0.02, 0.85, 280, 2000, 0.34, 1.7); return done(S, 0.25);
}
export function tumble() { // rider and bike go down: a dull knock, plastic and bars over the ground, a long slide to a stop
  const len = 1.7, S = stereo(len), rough = low(noise(secs(len)), 30); level(rough, 1); place(S, thud(0.3, 600, 22), 0, 1.7); place(S, sub(0.3, 130, 60, 26, 15), 0, 0.7);
  for (const s of [0, 1]) { const x = noise(secs(len)), g = sum(x.length, [band(x, 480, 0.6), 1.3], [band(x, 1250, 0.7), 0.5]); for (let i = 0; i < g.length; i++) { const t = i / RATE; S[s][i] += g[i] * Math.max(0, 0.5 + rough[i] * 0.8) * Math.min(1, t * 16) * Math.exp(-t * 2.5); } }
  for (const at of [rnd(0.2, 0.28), rnd(0.46, 0.58), rnd(0.8, 0.95)]) { const v = 1 - at * 0.7; place(S, thud(0.18, rnd(480, 760), 30), at, 1.1 * v, rnd(-0.5, 0.5)); place(S, puff(0.09, rnd(700, 1100), 1.4, 900, 48), at, 0.9 * v, rnd(-0.5, 0.5)); } clods(S, 80, 0.05, 1.4, 300, 2200, 0.3, 1.2); return done(S, 0.3);
}
export const flick = () => { const S = stereo(0.42); for (const [at, a, pan] of [[0, 1, -0.3], [0.085, 0.6, 0.25]]) place(S, shape(band(noise(secs(0.26)), rnd(620, 820), 0.7), (t) => Math.sin(Math.PI * Math.min(1, t / 0.24)) ** 1.6), at, a, pan); return done(S, 0.1, 1); }; // a trick: cloth in the wind

/* ---------- The start and the finish ---------- */
// The only tunes left in a race. score.js says how much faster to play them, so that they are in the key of the song
const hit = (S, at, v = 1) => { place(S, sub(0.42, 170, 48, 30, 10), at, 1.15 * v); place(S, thud(0.2, 1500, 40), at, 1.5 * v); place(S, puff(0.16, 1900, 0.6, 900, 34), at, 0.5 * v); };
const sting = (len, write) => { const S = stereo(len); write(S); return tail(level(S.map((d) => drive(d, 0.95))), 0.18); };
export const start = {
  count: () => sting(0.62, (S) => { hit(S, 0, 0.8); for (const m of [48, 55, 60]) brass(S, m, 0, 0.13, 0.8); }),
  go: () => sting(1.7, (S) => { hit(S, 0, 1.2); hit(S, 0.045, 0.5); place(S, sub(1.4, 92, 32, 4, 2.6), 0, 0.8); for (const m of [48, 55, 60, 64, 67, 72]) brass(S, m, 0, 0.55, 0.72); clash(S, 0, 1); }), // the gate drops
  win: () => sting(3.3, (S) => { [[55, 0], [60, 0.16], [64, 0.32]].forEach(([m, at]) => { brass(S, m, at, 0.1, 0.9); brass(S, m + 12, at, 0.1, 0.55); hit(S, at, 0.55); }); for (const m of [53, 60, 65, 69, 72]) brass(S, m, 0.56, 0.36, 0.7); hit(S, 0.56); for (const m of [48, 55, 60, 64, 67, 72, 76]) brass(S, m, 1.04, 1.15, 0.7); hit(S, 1.04, 1.2); place(S, sub(1.4, 92, 32, 4, 2.6), 1.04, 0.7); clash(S, 1.04, 1); }),
  finish: () => sting(1.9, (S) => { brass(S, 55, 0, 0.11, 0.8); hit(S, 0, 0.5); for (const m of [48, 55, 60, 64]) brass(S, m, 0.2, 0.62, 0.7); hit(S, 0.2, 0.9); clash(S, 0.2, 0.5); }),
};

/* ---------- Soft gates across a short cut, bursting as you ride through ---------- */
const VEIL = { // [breath of air at, how much], bits: [how many, from Hz, to Hz, how damped, or 0 for no pitch at all], how long. On dirt, dust is also what you hear when you spin round
  grass: [[1300, 0.8], [260, 420, 2400, 0.5], 0.7], leaves: [[950, 0.9], [170, 500, 3200, 0.35], 0.95], snow: [[620, 1.5], [70, 300, 1500, 0.6], 0.8], brush: [[1000, 0.8], [230, 380, 2600, 0.3], 0.85], dust: [[480, 1.7], [60, 260, 1100, 0], 0.9], crumbs: [[700, 0.7], [240, 600, 2900, 0.55], 0.7], chalk: [[560, 1.6], [40, 300, 1200, 0.6], 0.75], light: [[420, 1.2], [0, 1, 1, 1], 0.9],
};
export const veil = (kind) => () => { const [[f, a], [n, lo, hi, damp], len] = VEIL[kind], S = two(() => shape(sweep(len, f * 2.2, f * 0.6, 5), (t) => Math.min(1, t * 45) * Math.exp(-t * (4.2 / len)) * a * 2.4)); place(S, thud(0.2, 380, 24), 0, 0.8); for (let k = 0; k < n; k++) { const u = R() ** 1.5, q = rnd(lo, hi); place(S, (damp ? ping(q, q * damp, rnd(0.04, 0.24) * (1 - u * 0.7)) : grit(q, rnd(0.005, 0.016), rnd(0.04, 0.24) * (1 - u * 0.7))), 0.005 + u * len * 0.8, 1, rnd(-0.9, 0.9)); } return tail(level(S.map((d) => low(d, 4200))), len * 0.25); };

/* ---------- Where you are ---------- */
// Beds go round under everything, barely there. Calls are single things, far off, a few times a minute at most
const h = (s) => secs(s, HALF), hush = (len, make) => level(two((s) => make(noise(h(len)), s)), 0.8), slow = (len, f) => level(low(noise(h(len)), f, true, HALF), 1), bed = (len, parts, gust = 0.35) => { const g = slow(len, 0.5); return hush(len, (x) => { const d = sum(x.length, ...parts.map(([f, a]) => [f(x), a])); for (let i = 0; i < d.length; i++) d[i] *= 1 + g[i] * gust; return d; }); };
const B = (f, q) => (x) => band(x, f, q, true, HALF), L = (f) => (x) => low(x, f, true, HALF);
export const beds = {
  leaves: () => bed(6, [[B(900, 0.5), 1], [B(2600, 0.6), 0.5], [L(160), 0.6]], 0.6), // a breeze in the trees
  insects: () => { const S = bed(6, [[B(760, 0.5), 0.5], [L(140), 0.5]], 0.3), a = slow(6, 1.2); S.forEach((d, s) => { const x = band(noise(d.length), 4300, 5, true, HALF); for (let i = 0; i < d.length; i++) { const t = i / HALF; d[i] = d[i] * 0.8 + x[i] * 1.6 * (0.55 + 0.45 * Math.sin(TAU * (s ? 21 : 17) * t)) * (0.6 + 0.4 * a[(i + s * 9000) % d.length]); } }); return level(S, 0.8); },
  crickets: () => { const S = bed(6, [[B(600, 0.5), 0.5], [L(140), 0.5]], 0.3); for (let c = 0; c < 5; c++) { const f = rnd(3300, 4300), pan = rnd(-0.9, 0.9), every = 6 / Math.round(rnd(5, 9)), v = rnd(0.05, 0.14); for (let t0 = R() * every; t0 < 6; t0 += every) for (let j = 0; j < 3; j++) { const n = h(0.026), at = Math.round((t0 + j * 0.042) * HALF); for (let i = 0; i < n; i++) { const y = Math.sin((TAU * f * i) / HALF) * Math.sin((Math.PI * i) / n) * v, q = (at + i) % S[0].length; S[0][q] += y * (1 - pan) * 0.7; S[1][q] += y * (1 + pan) * 0.7; } } } return level(S, 0.8); },
  gale: () => { const g = slow(6, 0.4); return hush(6, (x, s) => { const a = band(x, 340, 0.6, true, HALF), b = band(x, 900, 3.5, true, HALF), c = band(x, 1500, 1, true, HALF); return a.map((v, i) => { const q = g[(i + s * 7000) % g.length]; return v * (0.9 + 0.4 * q) + b[i] * Math.max(0, 0.3 + q) * 0.9 + c[i] * 0.22; }); }); }, // thin cold wind
  desert: () => bed(6, [[B(260, 0.5), 1.2], [B(700, 1.6), 0.4]], 0.7),
  magma: () => { const S = bed(6, [[L(75), 3], [B(210, 0.7), 0.7]], 0.4); for (let k = 0; k < 26; k++) { const f = rnd(70, 190), p = ping(f, rnd(9, 20), rnd(0.15, 0.5), 3, HALF), at = Math.round(R() * S[0].length), pan = R(); ends(S[0], at, p, 1 - pan * 0.7, true); ends(S[1], at, p, 0.3 + pan * 0.7, true); } return level(S, 0.85); }, // it is awake down there
  vacuum: () => { const g = slow(6, 0.3); return hush(6, (x, s) => { const a = low(x, 95, true, HALF); return a.map((v, i) => { const t = i / HALF; return v * 1.4 + (0.05 + 0.02 * g[i]) * (Math.sin(TAU * 60 * t) + 0.5 * Math.sin(TAU * (90 + s / 6) * t + s)); }); }); }, // the hum of the base and nothing else
  roomtone: () => bed(6, [[L(190), 1.4], [B(480, 0.5), 0.35]], 0.12),
  murmur: () => { const S = mob(6, 60, () => { const f = person() * 0.9; return [voice(rnd(0.3, 0.8), f, f * rnd(0.85, 1.15), ['ah', 'oh', 'oo', 'ey'][(R() * 4) | 0], HALF, 0.2, ['oh', 'ah', 'ey'][(R() * 3) | 0]), R() * 6, rnd(0.2, 1)]; }, true); return level(S.map((d) => low(d, 1100, true, HALF)), 0.8); }, // the far end of the bar
};
const say = (len, f, amp, second = 0.15) => { const d = blank(len); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; p += (TAU * f(t)) / RATE; d[i] = (Math.sin(p) + second * Math.sin(2 * p) + second * 0.4 * Math.sin(3 * p)) * amp(t); } return d; }, hump = (t, a, b) => (t > a && t < b ? Math.sin((Math.PI * (t - a)) / (b - a)) : 0);
const away = (d, k = 0.35) => { const S = two(() => d.slice()); for (let j = 0; j < 7; j++) { const at = secs(rnd(0.05, 0.42)), a = k * (1 - j / 9), s = j % 2, e = low(d, 2600); for (let i = 0; i + at < d.length; i++) S[s][i + at] += e[i] * a; } return tail(level(S), 0.2); }; // heard across a valley
export const calls = {
  bird: () => { const len = 1.7, d = blank(len), f = rnd(2300, 3300), n = 3 + ((R() * 4) | 0); let at = 0; for (let k = 0; k < n && at < 1; k++) { const m = rnd(0.05, 0.14), a = f * rnd(0.85, 1.25), b = a * rnd(0.8, 1.25); ends(d, secs(at), say(m, (t) => a + (b - a) * (t / m), (t) => hump(t, 0, m) ** 1.5, 0.05), rnd(0.5, 1)); at += m + rnd(0.03, 0.13); } return away(d, 0.5); }, // never the same phrase
  whoop: () => { const len = 2, d = blank(len), n = 2 + ((R() * 3) | 0), f = rnd(480, 720); for (let k = 0; k < n; k++) ends(d, secs(k * 0.27), say(0.24, (t) => f * (1 + 2.2 * t + k * 0.06), (t) => hump(t, 0, 0.24) ** 1.4, 0.2), 0.6 + k * 0.12); return away(d, 0.5); }, // something in the canopy
  gull: () => { const len = 2, d = blank(len); let at = 0; for (let k = 0; k < 3; k++) { const f = rnd(1050, 1250), m = rnd(0.26, 0.4); ends(d, secs(at), say(m, (t) => f * (1 + 0.35 * hump(t, 0, m * 0.8)) * (1 - 0.35 * (t / m)), (t) => hump(t, 0, m) ** 0.8, 0.55), 1 - k * 0.22); at += m + rnd(0.06, 0.14); } return away(d); },
  owl: () => { const d = blank(2.4), f = rnd(330, 390); for (const [at, m] of [[0, 0.22], [0.42, 0.14], [0.62, 0.55]]) ends(d, secs(at), say(m, (t) => f * (1 + 0.05 * hump(t, 0, m)), (t) => hump(t, 0, m) ** 0.7, 0.08), 1); return away(d, 0.45); },
  hawk: () => { const d = blank(2.3), f = rnd(2300, 2700); ends(d, 0, say(1, (t) => f * (1.08 - 0.32 * t) * (1 + 0.012 * Math.sin(t * 190)), (t) => Math.min(1, t * 14) * Math.exp(-t * 2.2) * Math.min(1, (1 - t) * 6), 0.3), 1); return away(d, 0.5); },
  bubble: () => { const S = stereo(1.1); for (let k = 0; k < 4; k++) place(S, ping(rnd(65, 140), rnd(9, 16), rnd(0.5, 1), rnd(3, 6)), k * rnd(0.08, 0.2), 1, rnd(-0.6, 0.6)); place(S, puff(0.7, 420, 0.6, 14, 7), 0.05, 0.5); return done(S, 0.3); }, // a slow bubble bursting
};
// For each track: the bed and how loud, the calls, how loud, and the seconds between them at the least
export const PLACES = {
  explore: { bed: 'leaves', vol: 0.05, calls: ['gull', 'bird'], call: 0.05, every: 11 }, // the island in explore/
  island: { bed: 'leaves', vol: 0.05, calls: ['gull', 'bird'], call: 0.05, every: 11 }, jungle: { bed: 'insects', vol: 0.055, calls: ['whoop', 'bird'], call: 0.06, every: 7 }, alpine: { bed: 'gale', vol: 0.08 }, canyon: { bed: 'desert', vol: 0.08, calls: ['hawk'], call: 0.04, every: 22 }, garden: { bed: 'crickets', vol: 0.06, calls: ['owl'], call: 0.07, every: 20 },
  dipper: { bed: 'leaves', vol: 0.035, calls: ['gull'], call: 0.045, every: 14 }, treehouse: { bed: 'leaves', vol: 0.06, calls: ['bird'], call: 0.045, every: 8 }, volcano: { bed: 'magma', vol: 0.11, calls: ['bubble'], call: 0.12, every: 9 }, moon: { bed: 'vacuum', vol: 0.09 }, breakfast: { bed: 'roomtone', vol: 0.05 }, pool: { bed: 'murmur', vol: 0.045 },
  golf: { bed: 'leaves', vol: 0.05, calls: ['bird'], call: 0.045, every: 9 }, picnic: { bed: 'leaves', vol: 0.05, calls: ['bird'], call: 0.045, every: 8 }, bath: { bed: 'roomtone', vol: 0.05 }, workbench: { bed: 'roomtone', vol: 0.05 }, desk: { bed: 'roomtone', vol: 0.05 }, sushi: { bed: 'murmur', vol: 0.045 }, music: { bed: 'roomtone', vol: 0.04 }, maze: { bed: 'roomtone', vol: 0.04 },
};
const where = (what, name) => Object.keys(PLACES).filter((id) => [].concat(PLACES[id][what] || []).includes(name));
export const motoSounds = () => ({
  touch: { make: touch, n: 5 }, stomp: { make: stomp, n: 4 }, tumble: { make: tumble, n: 3 }, flick: { make: flick, n: 3 }, gear: { make: gear, n: 3 }, surge: { make: surge, n: 2 }, loam: { make: loam, n: 1, loop: true }, turf: { make: turf, n: 1, loop: true }, sand: { make: sand, n: 1, loop: true }, knobs: { make: knobs, n: 1, loop: true }, roost: { make: roost, n: 1, loop: true },
  ...Object.fromEntries(Object.entries(start).map(([k, make]) => [k, { make, n: 1 }])), ...Object.fromEntries(Object.keys(VEIL).map((k) => [`veil-${k}`, { make: veil(k), n: 2 }])),
  ...Object.fromEntries(Object.entries(beds).map(([k, make]) => [`bed-${k}`, { make, n: 1, loop: true, rate: HALF, only: where('bed', k) }])), ...Object.fromEntries(Object.entries(calls).map(([k, make]) => [`call-${k}`, { make, n: k === 'bird' ? 5 : 3, only: where('calls', k) }])),
});
