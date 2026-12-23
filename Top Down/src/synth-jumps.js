// What each launcher sounds like as it throws you, and the machines beside the road. One or two to a map, made with the
// tools in synth.js, and only for the map being raced. Import SOUNDS from synth.js, never this file directly.
import { RATE, TAU, R, rnd, secs, blank, noise, low, high, band, shape, two, place, ping, sub, sweep, strike, pluck, clash, blub, loopy, level } from './synth.js';
import { stereo, done, slide, reed, peak, puff, thud, bits } from './synth-maps.js';

// A spring let go: a low note that wobbles as it settles, with the metal ringing over it
const spring = (S, at, f, { rate = 9, len = 1, wob = 0.3, metal = 0.2, gain = 0.8, dies = 4.2 } = {}) => {
  const bend = (t) => 1 + wob * Math.sin(TAU * rate * t) * Math.exp(-t * 3), env = (t) => Math.min(1, t * 300) * Math.min(1, (len - t) * 20) * Math.exp(-t * dies);
  place(S, slide(len, (t) => f * bend(t), env, (p) => Math.sin(p) + 0.45 * Math.sin(2.01 * p) + 0.24 * Math.sin(3.03 * p)), at, gain); if (metal) place(S, slide(len, (t) => f * 7.3 * bend(t), env, (p) => Math.sin(p) + 0.5 * Math.sin(1.51 * p)), at, gain * metal, 0.2);
};
const rung = (list, len, a = 1, m = 1) => strike(list.map(([f, k, g]) => [f * m, k, g * a]), len);
const tune = (S, notes, at, gap, a) => notes.forEach((m, k) => place(S, pluck(m), at + k * gap, a, notes.length > 1 ? (k / (notes.length - 1)) * 0.8 - 0.4 : 0));

/* ---------- Launchers ---------- */
function drumhead(v) { // Music: a big drum skin, and the jingles round it
  const S = stereo(1.5), f = v ? 121 : 112; for (const [m, k, a] of [[1, 4.6, 0.9], [1.59, 6, 0.8], [2.14, 7.5, 0.65], [2.3, 9, 0.5], [2.65, 11, 0.4], [2.92, 13, 0.35]]) place(S, slide(1.3, (t) => f * m * (1 + 0.22 * Math.exp(-t * 16)), (t) => a * Math.min(1, t * 700) * Math.exp(-t * k)), 0, 0.9, rnd(-0.25, 0.25));
  place(S, thud(0.09, 2600, 60), 0, 1.6); for (let j = 0; j < 4; j++) bits(S, 26, 4600, 9400, 22, 60, 0.8 / (j + 1), 0.02 + j * 0.14, 0.1 + j * 0.14); return done(S, 0.15, 1.5);
}
function toadstool(v) { // Garden: squashed flat, and up it comes. A frog has something to say about it
  const S = stereo(1.2), croak = (at, len, f0, f1, a) => place(S, reed(len, (t) => f0 + ((f1 - f0) * t) / len, (t) => Math.sin((Math.PI * t) / len) * (0.35 + 0.65 * Math.sin(Math.PI * 38 * t) ** 2), (f) => peak(900, 420)(f) + 0.5 * peak(2300, 600)(f), 12), at, a, 0.45);
  place(S, thud(0.2, 520, 22), 0, 1.7); place(S, slide(0.6, (t) => 120 + 560 * Math.min(1, t * 3.4) * (1 + 0.1 * Math.sin(TAU * 13 * t)), (t) => Math.min(1, t * 90) * Math.exp(-t * 6), (p) => Math.sin(p) + 0.35 * Math.sin(2 * p)), 0.02, 0.9); for (let k = 0; k < 12; k++) place(S, blub(), R() * 0.25, 0.5, rnd(-0.8, 0.8));
  croak(0.55, 0.13, 210, 250, 0.3); croak(0.71, 0.2, v ? 270 : 250, v ? 350 : 320, 0.38); return done(S);
}
function chopsticks() { // Sushi: two lacquered sticks bent back and let go
  const S = stereo(1), m = rnd(0.96, 1.04); for (const [at, g, p] of [[0, 1, -0.3], [0.035, 0.8, 0.3]]) place(S, rung([[410, 9, 1], [1130, 16, 0.7], [2230, 28, 0.5], [3650, 45, 0.3]], 0.6, g, m), at, 0.75, p);
  let at = 0.05, gap = 0.05; for (let k = 0; k < 16; k++) { place(S, rung([[620 + k * 26, 60, 1], [1740 + k * 60, 95, 0.45]], 0.09, 0.8 * 0.86 ** k), at, 1, k % 2 ? 0.35 : -0.35); at += gap; gap *= 0.93; }
  spring(S, 0, 158, { rate: 17, len: 0.6, wob: 0.16, metal: 0, gain: 0.7, dies: 6 }); place(S, puff(0.35, 1500, 11, 0.6), 0.02, 0.7); bits(S, 24, 3000, 7000, 300, 800, 0.25, 0.05, 0.45); return done(S);
}
function flipper() { // Pinball: the bat comes up
  const S = stereo(0.95); place(S, thud(0.07, 2600, 70), 0, 2); place(S, sub(0.18, 230, 95, 36, 24), 0, 1.1); place(S, rung([[1480, 26, 0.5], [2750, 34, 0.4], [4310, 46, 0.3]], 0.3), 0, 0.6); place(S, thud(0.06, 1700, 80), 0.055, 1.2); tune(S, [79, 84, 88, 91], 0.07, 0.055, 0.5); return done(S);
}
function coil() { // Pinball: a great spring lets go, and the points run up
  const S = stereo(1.4); place(S, thud(0.09, 1500, 55), 0, 2); place(S, sub(0.26, 220, 72, 26, 16), 0, 1.2); spring(S, 0.01, 142, { rate: 11, len: 1.1, wob: 0.24, metal: 0.42, gain: 0.8 }); place(S, slide(0.5, (t) => 260 + 3000 * t ** 1.6, (t) => 0.2 * Math.min(1, t * 30) * Math.min(1, (0.5 - t) * 12)), 0.03); tune(S, [72, 76, 79, 84, 88, 91, 96], 0.08, 0.05, 0.42); return done(S, 0.12);
}
function jackbox() { // Christmas: the lid flies up and out he comes
  const S = stereo(1.5), m = rnd(0.97, 1.03); place(S, rung([[520, 20, 1], [1240, 34, 0.6], [2380, 52, 0.4]], 0.35, 1, m), 0, 0.9, -0.2); place(S, thud(0.07, 1900, 60), 0, 1.4); spring(S, 0.03, 196, { rate: 8, len: 1.25, wob: 0.36, metal: 0.26, gain: 0.75, dies: 3.2 }); tune(S, [84, 88, 91, 96, 100], 0.05, 0.06, 0.42); bits(S, 20, 4200, 9000, 20, 50, 0.16, 0.1, 0.7); return done(S, 0.15);
}
function volcano() { // Golf: the painted volcano goes off under you
  const S = two(() => { const n = noise(secs(2.1)), a = low(n, 170), b = band(n, 520, 0.5), c = high(n, 3000); return a.map((v, i) => { const t = i / RATE; return (v * 5 * Math.exp(-t * 2.3) + b[i] * 2.4 * Math.exp(-t * 4) + c[i] * 0.5 * Math.exp(-t * 7)) * Math.min(1, t * 500); }); });
  place(S, sub(1, 175, 36, 9, 4), 0, 1.7); for (let k = 0; k < 44; k++) { const at = 0.08 + R() ** 1.3 * 1.4; place(S, ping(rnd(170, 640), rnd(26, 60), rnd(0.2, 0.6) * Math.exp(-at), rnd(1, 6)), at, 1, rnd(-1, 1)); } return done(S, 0.3, 1.5);
}
function spout() { // Golf: the whale under the sand blows, and sings
  const S = two(() => { const w = sweep(1.6, 420, 3600, 3), h = high(noise(w.length), 3400); return w.map((v, i) => { const t = i / RATE; return (v * 1.5 * Math.exp(-t * 2.6) + h[i] * 0.4 * Math.exp(-t * 3.6)) * Math.min(1, t * 40); }); });
  place(S, sub(0.4, 150, 58, 12, 9), 0, 1.2); place(S, slide(1.15, (t) => 215 + 190 * Math.sin(Math.PI * Math.min(1, t * 1.15)) - 60 * t + 7 * Math.sin(TAU * 6 * t), (t) => Math.sin((Math.PI * t) / 1.15) ** 0.8, (p) => Math.sin(p) + 0.3 * Math.sin(2 * p) + 0.12 * Math.sin(3 * p)), 0.28, 0.55, 0.15); for (let k = 0; k < 26; k++) place(S, blub(), 0.05 + R() * 1.2, 0.45, rnd(-1, 1)); return done(S, 0.2);
}
function seesaw() { // Marble maze: the far end comes down and yours goes up
  const S = stereo(1.1), m = rnd(0.95, 1.05); place(S, rung([[188, 11, 1], [470, 17, 0.7], [1020, 30, 0.4]], 0.5, 1, m), 0, 1); place(S, thud(0.12, 900, 34), 0, 1.7); place(S, slide(0.62, (t) => 330 * 2 ** (2.1 * Math.min(1, t * 1.8)) * (1 + 0.012 * Math.sin(TAU * 8 * t)), (t) => Math.min(1, t * 24) * Math.min(1, (0.62 - t) * 7), (p) => Math.sin(p) + 0.12 * Math.sin(2 * p)), 0.03, 0.34);
  let p = 0; for (let i = 0; i < secs(0.4); i++) { const t = i / RATE; p += (55 - 60 * t) / RATE; if (p >= 1) { p -= 1; place(S, ping(rnd(520, 780), rnd(90, 160), 0.32 * (1 - t * 2)), t + 0.04, 1, -0.3); } } place(S, rung([[240, 16, 0.8], [640, 26, 0.5]], 0.35, 1, m), 0.5, 0.35, 0.5); return done(S);
}
function mousetrap(v) { // Workbench: snap
  const S = stereo(1.1); for (const [at, a] of [[0, 1], [0.075, 0.45]]) { place(S, thud(0.04, 6500, 170), at, 2.4 * a); place(S, rung([[760, 28, 1], [1610, 42, 0.8], [2870, 66, 0.5]], 0.25, a), at, 0.9); place(S, sub(0.14, 260, 105, 40, 28), at, a); }
  place(S, slide(1, (t) => (v ? 1310 : 1220) * (1 + 0.13 * Math.sin(TAU * 13 * t) * Math.exp(-t * 4)), (t) => Math.min(1, t * 400) * Math.exp(-t * 5), (p) => Math.sin(p) + 0.6 * Math.sin(1.47 * p) + 0.3 * Math.sin(2.63 * p)), 0.005, 0.3); spring(S, 0.01, 170, { rate: 12, len: 0.8, wob: 0.26, metal: 0, gain: 0.55, dies: 5 }); return done(S);
}
function mallow(v) { // Cake: a marshmallow, sat on hard
  const S = stereo(0.95); place(S, thud(0.36, 430, 13), 0, 2.4); place(S, puff(0.32, 1400, 13, 0.5), 0.01, 0.6); place(S, slide(0.75, (t) => 95 + (v ? 360 : 320) * Math.min(1, t * 2.8) ** 1.5 * (1 + 0.14 * Math.sin(TAU * 7 * t)), (t) => Math.min(1, t * 40) * Math.min(1, (0.75 - t) * 8) * Math.exp(-t * 2.4), (p) => Math.sin(p) + 0.22 * Math.sin(2 * p)), 0.02, 0.95); return done(S, 0.1, 1.1);
}
function toaster() { // Breakfast: clunk, the spring, and ding, it is done
  const S = stereo(1.6), m = rnd(0.98, 1.02); for (const [at, a] of [[0, 1], [0.045, 0.6]]) place(S, rung([[620, 16, 0.8], [1370, 22, 0.6], [2480, 30, 0.4], [4100, 44, 0.25]], 0.45, a, m), at, 0.85, at ? 0.3 : -0.3); place(S, thud(0.12, 1200, 36), 0, 2); place(S, sub(0.2, 200, 85, 28, 18), 0, 1);
  spring(S, 0.02, 235, { rate: 14, len: 0.75, wob: 0.2, metal: 0.4, gain: 0.6, dies: 5 }); place(S, rung([[2093, 3.4, 0.7], [4190, 5, 0.25], [5650, 8, 0.18]], 1.35), 0.13, 0.75, 0.25); bits(S, 16, 2600, 6400, 260, 700, 0.22, 0.05, 0.4); return done(S, 0.2);
}
function ruler(v) { // Desk: held over the edge and flicked. It buzzes quicker and quicker
  const S = stereo(1.15), len = 0.95; place(S, thud(0.05, 2400, 90), 0, 1.6); let p = 0.9, k = 0; for (let i = 0; i < secs(len); i++) { const t = i / RATE, u = t / len; p += ((v ? 27 : 24) + 80 * u * u) / RATE; if (p >= 1) { p -= 1; k++; place(S, rung([[170 + 290 * u, 52, 1], [540 + 760 * u, 90, 0.55], [1500 + 1300 * u, 150, 0.25]], 0.1, (1 - u) ** 0.6), t, 1, k % 2 ? 0.2 : -0.2); } }
  place(S, puff(0.4, 1100, 9, 0.6), 0, 0.6); return done(S);
}
function geyser() { // Island: the ground gurgles, then hot water and steam go straight up
  const S = two(() => { const n = noise(secs(2.3)), a = low(n, 240), b = band(n, 1100, 0.45), c = high(n, 4200); return a.map((v, i) => { const t = i / RATE, u = Math.max(0, t - 0.06), e = Math.min(1, u * 30) * Math.exp(-u * 1.9); return v * 2.6 * Math.min(1, t * 30) * Math.exp(-t * 2.4) + b[i] * 1.7 * e + c[i] * 0.6 * e; }); });
  place(S, sub(0.8, 135, 44, 9, 5), 0.02, 1.4); for (let k = 0; k < 20; k++) place(S, blub(), R() * 0.3, 0.8, rnd(-0.8, 0.8)); for (let k = 0; k < 40; k++) { const at = 0.6 + R() * 1.3; place(S, ping(rnd(900, 3200), rnd(90, 260), rnd(0.05, 0.2), rnd(0, 4)), at, 1, rnd(-1, 1)); } return done(S, 0.3, 1.4);
}
function squeak(v) { // Bath: a rubber duck, trodden on
  const S = stereo(0.95), up = v ? 1.08 : 1, tone = (f) => peak(1900, 900)(f) + 0.35 * peak(4200, 1200)(f); place(S, reed(0.24, (t) => up * (690 + 3100 * t - 7400 * t * t), (t) => Math.min(1, t * 70) * Math.min(1, (0.24 - t) * 26), tone, 10), 0, 0.85, -0.1); place(S, reed(0.17, (t) => up * (1180 - 2700 * t), (t) => Math.min(1, t * 60) * Math.min(1, (0.17 - t) * 22), tone, 10), 0.3, 0.45, 0.15);
  place(S, puff(0.26, 2600, 12, 0.8), 0, 0.45); spring(S, 0.02, 150, { rate: 7, len: 0.7, wob: 0.3, metal: 0, gain: 0.6, dies: 5 }); place(S, thud(0.16, 600, 26), 0, 1.2); return done(S);
}
function armchair() { // Pool: somebody's old armchair, springs and all
  const S = stereo(1.5); place(S, thud(0.26, 520, 16), 0, 2.2); [[0, 88, -0.3], [0.03, 117, 0.3], [0.07, 149, 0]].forEach(([at, f], k) => spring(S, at, f, { rate: 6.5 + k * 1.7, len: 1.25, wob: 0.2, metal: 0.34, gain: 0.55, dies: 3.4 })); let p = 0; for (let i = 0; i < secs(0.5); i++) { const t = i / RATE; p += (34 + 70 * t) / RATE; if (p >= 1) { p -= 1; place(S, ping(rnd(680, 1150), rnd(90, 170), 0.24 * (1 - t * 1.6)), t, 1, rnd(-0.5, 0.5)); } } return done(S, 0.15);
}

function board(v) { // Bath: the end of a diving board, flapping after you have gone
  const S = stereo(1.3); place(S, thud(0.08, 1300, 50), 0, 2); spring(S, 0, v ? 104 : 98, { rate: 12, len: 0.7, wob: 0.2, metal: 0.12, gain: 0.7, dies: 5 }); let at = 0.03, gap = 0.092; for (let k = 0; k < 13; k++) { place(S, rung([[205 + k * 5, 30, 1], [530, 48, 0.55], [1240, 80, 0.3]], 0.17, 0.85 ** k), at, 0.95, k % 2 ? 0.15 : -0.15); at += gap; gap *= 0.95; } return done(S);
}
function acid(v) { // Lab: a bubble the size of a car comes up through the acid
  const S = stereo(1.1); place(S, slide(0.34, (t) => 78 + 620 * t * t * 6, (t) => Math.min(1, t * 40) * Math.min(1, (0.34 - t) * 40), (p) => Math.sin(p) + 0.4 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p)), 0, 1); place(S, puff(0.12, 1500, 40, 0.6), 0.33, 1.4); for (let k = 0; k < (v ? 26 : 22); k++) place(S, blub(), R() * 0.7, 0.75, rnd(-0.9, 0.9));
  for (const s of [0, 1]) { const h = high(noise(secs(1)), 4200); for (let i = 0; i < h.length; i++) S[s][i] += h[i] * 0.16 * Math.min(1, (i / RATE) * 12) * Math.exp((-i / RATE) * 4); } return done(S);
}

/* ---------- Machines ---------- */
const flop = () => { const S = stereo(0.9); place(S, thud(0.1, 2100, 42), 0, 1.9); place(S, puff(0.18, 820, 20), 0.005, 1.5); place(S, sub(0.16, 170, 80, 30, 20), 0, 0.7); for (const s of [0, 1]) { const h = high(noise(secs(0.8)), 4600); for (let i = 0; i < h.length; i++) S[s][i] += h[i] * 0.16 * Math.exp((-i / RATE) * 5); } bits(S, 40, 3200, 8800, 420, 1100, 0.3, 0.02, 0.7); return done(S); }; // a pancake landing, still sizzling
const hammer = () => { const S = stereo(0.8), m = rnd(0.96, 1.04); place(S, rung([[930, 11, 0.8], [2310, 15, 0.6], [3980, 22, 0.45], [6100, 34, 0.3]], 0.7, 1, m), 0, 0.7); place(S, thud(0.1, 1500, 45), 0, 2); place(S, sub(0.3, 190, 62, 24, 15), 0, 1.4); return done(S); };
function buzzsaw() { // it runs up, bites, and lets go
  const len = 0.95, f = (t) => 175 + 150 * Math.min(1, t * 7) - 80 * Math.max(0, t - 0.35), env = (t) => Math.min(1, t * 30) * Math.min(1, (len - t) * 4), S = two(() => { const n = band(noise(secs(len)), 3100, 0.7); let p = 0; return n.map((v, i) => { const t = i / RATE; p += (TAU * f(t)) / RATE; return v * env(t) * (0.8 + 0.6 * Math.sin(p)); }); });
  place(S, reed(len, f, env, (q) => peak(2700, 1700)(q) + 0.25, 20), 0, 0.6); bits(S, 24, 2600, 6800, 300, 800, 0.2, 0.05, 0.7); return done(S, 0.1);
}
const vice = () => { const S = stereo(0.9); place(S, rung([[310, 10, 1], [840, 15, 0.6], [1720, 22, 0.4]], 0.5), 0, 0.9); place(S, thud(0.12, 800, 32), 0, 1.9); for (let k = 0; k < 7; k++) place(S, rung([[1900 - k * 60, 60, 0.7], [3400, 90, 0.4]], 0.1), 0.24 + k * 0.05, 0.5, 0.2); return done(S); }; // shut, and then the handle winding back
const stapler = () => { const S = stereo(0.6); place(S, rung([[1500, 46, 0.6], [2900, 70, 0.4]], 0.15), 0, 0.6, -0.2); place(S, thud(0.09, 1700, 46), 0.05, 2); place(S, rung([[420, 24, 1], [1180, 36, 0.7], [2650, 52, 0.45], [4900, 80, 0.25]], 0.3), 0.05, 0.9); spring(S, 0.14, 420, { rate: 21, len: 0.35, wob: 0.12, metal: 0.4, gain: 0.25, dies: 11 }); return done(S); };
const chop = () => { const S = stereo(1), m = rnd(0.97, 1.03); place(S, rung([[236, 22, 1], [610, 32, 0.6], [1240, 48, 0.3]], 0.4), 0, 1); place(S, thud(0.06, 2600, 75), 0, 1.7); place(S, rung([[2640, 6.5, 0.5], [4120, 8.5, 0.4], [6330, 12, 0.26]], 0.9, 1, m), 0, 0.42, 0.2); return done(S); };
function sprinkler() { // the sprinklers come on: tss tss tss tss
  const S = stereo(2.6); place(S, slide(0.5, (t) => 420 + 700 * t, (t) => 0.12 * Math.min(1, t * 6) * Math.min(1, (0.5 - t) * 8)), 0); for (let k = 0; k < 15; k++) { const pan = Math.sin(k * 0.55) * 0.8, a = Math.min(1, 0.3 + k * 0.14) * (k > 11 ? (15 - k) / 4 : 1); place(S, shape(high(noise(secs(0.17)), 2700), (t) => Math.min(1, t * 200) * Math.exp(-t * 19)), 0.16 + k * 0.15, a, pan); place(S, rung([[2300, 90, 0.4]], 0.08, a), 0.16 + k * 0.15, 0.6, pan); } return done(S, 0.2);
}
function gong() { // the chef is in a hurry
  const S = stereo(2.8); for (const [f, k, a] of [[98, 1.4, 0.9], [147, 1.7, 0.8], [231, 2, 0.7], [318, 2.3, 0.55], [446, 2.8, 0.42], [587, 3.4, 0.32], [812, 4.4, 0.24]]) place(S, slide(2.7, (t) => f * (1 - 0.018 * Math.exp(-t * 6)), (t) => a * Math.min(1, t * (f > 300 ? 14 : 200)) * Math.exp(-t * k)), 0, 0.7, rnd(-0.6, 0.6)); clash(S, 0.01, 0.22); return done(S, 0.3);
}

function lid(v) { // Picnic: the lid of a jam jar pops up under you
  const S = stereo(1), m = v ? 1.06 : 0.97; place(S, rung([[690, 22, 1], [1480, 34, 0.7], [2960, 52, 0.4]], 0.3, 1, m), 0, 0.8); place(S, thud(0.09, 1500, 46), 0, 1.8); place(S, slide(0.22, (t) => 240 + 1500 * t, (t) => Math.min(1, t * 90) * Math.exp(-t * 16)), 0.01, 1); place(S, rung([[1240, 26, 0.8], [2610, 40, 0.4]], 0.25, 1, m), 0.09, 0.4, 0.25); tune(S, [79, 83, 86], 0.08, 0.06, 0.4); return done(S);
}
function plunger(v) { // Chess: you hit the button on top of the clock, and the other side starts to tick
  const S = stereo(1.2); place(S, thud(0.06, 2400, 80), 0, 2); place(S, rung([[420, 24, 1], [980, 36, 0.6], [2200, 60, 0.4]], 0.25), 0, 0.9); place(S, rung([[1760, 5, 0.6], [3530, 8, 0.25]], 0.9), 0.05, 0.6); for (let k = 0; k < 5; k++) place(S, rung([[k % 2 ? 1900 : 2500, 90, 1], [5200, 150, 0.4]], 0.06), 0.22 + k * 0.16, 0.5, k % 2 ? 0.3 : -0.3); if (v) place(S, pluck(91), 0.1, 0.4); return done(S);
}
function poof(v) { // Bedtime: a fat pillow, sat on hard, and the feathers coming down
  const S = stereo(1.1); place(S, thud(0.42, 360, 11), 0, 2.6); place(S, puff(0.5, 900, 8, 0.5), 0.01, 0.9); place(S, slide(0.6, (t) => 150 + (v ? 300 : 260) * Math.min(1, t * 2.4), (t) => 0.5 * Math.min(1, t * 30) * Math.min(1, (0.6 - t) * 8) * Math.exp(-t * 2)), 0.03, 0.7); for (let k = 0; k < 12; k++) place(S, shape(high(noise(secs(0.09)), 3600), (t) => Math.sin((Math.PI * t) / 0.09) ** 2), 0.2 + R() * 0.7, 0.12, rnd(-0.8, 0.8)); tune(S, [76, 79, 84], 0.1, 0.07, 0.3); return done(S, 0.12, 1.1);
}
function scoop(v) { // Sandpit: a plastic spade flicks up, and the sand goes with it
  const S = stereo(1.1), m = v ? 1.05 : 0.96; place(S, rung([[310, 13, 1], [740, 22, 0.7], [1530, 38, 0.4]], 0.45, 1, m), 0, 0.9); place(S, thud(0.1, 1300, 40), 0, 1.7); spring(S, 0.01, 176, { rate: 13, len: 0.7, wob: 0.24, metal: 0, gain: 0.6, dies: 5 }); place(S, shape(high(noise(secs(0.9)), 2600), (t) => Math.min(1, t * 26) * Math.exp(-t * 5)), 0.02, 0.5); tune(S, [74, 78, 81, 86], 0.08, 0.055, 0.36); return done(S);
}

/* ---------- Heard as you get near ---------- */
const mower = () => { // a small motor and its blades
  const S = loopy([[(n) => band(n, 1900, 0.6, true), 0.22], [(n) => low(n, 320, true), 0.7]], 0), beat = (t) => 0.55 + 0.45 * Math.sin(TAU * 23 * t); return level(S.map((d, s) => d.map((v, i) => { const t = i / RATE, p = TAU * 92 * t; return v * beat(t) * 1.4 + beat(t) * 0.5 * (Math.sin(p) + 0.7 * Math.sin(2 * p + s) + 0.5 * Math.sin(3 * p) + 0.3 * Math.sin(5 * p + s)); })));
};
const rollers = () => loopy([[(n) => band(n, 380, 0.8, true), 0.7], [(n) => low(n, 120, true), 0.8]], 44, () => ping(rnd(900, 2300), rnd(140, 320), rnd(0.05, 0.22))); // the sushi belt trundling
const sails = () => { const S = loopy([[(n) => band(n, 520, 0.6, true), 1]], 0); return level(S.map((d) => d.map((v, i) => v * (0.12 + Math.sin((Math.PI * 2 * i) / RATE) ** 4)))); }; // each sail of the windmill going by
const crackle = () => loopy([[(n) => high(n, 5200, true), 0.05], [(n) => low(n, 90, true), 0.4]], 70, () => ping(rnd(1500, 6500), rnd(500, 1500), 0.05 + R() ** 5 * 0.7)); // dust on the record

const on = (maps, list) => Object.entries(list).map(([k, [make, n, loop]]) => [k, { make, n, only: maps, ...(loop ? { loop: true } : {}) }]);
export const jumpSounds = () => Object.fromEntries([
  ...on(['music'], { drumhead: [drumhead, 2], crackle: [crackle, 1, true] }), ...on(['garden'], { toadstool: [toadstool, 2], sprinkler: [sprinkler, 1], mower: [mower, 1, true] }), ...on(['sushi'], { chopsticks: [chopsticks, 2], chop: [chop, 2], gong: [gong, 1], rollers: [rollers, 1, true] }),
  ...on(['pinball'], { flipper: [flipper, 2], coil: [coil, 1] }), ...on(['xmas'], { jackbox: [jackbox, 2] }), ...on(['golf'], { volcano: [volcano, 2], spout: [spout, 2], sails: [sails, 1, true] }), ...on(['maze'], { seesaw: [seesaw, 2] }), ...on(['cake'], { mallow: [mallow, 2] }),
  ...on(['workbench'], { mousetrap: [mousetrap, 2], hammer: [hammer, 3], buzzsaw: [buzzsaw, 2], vice: [vice, 1] }), ...on(['breakfast'], { toaster: [toaster, 2], flop: [flop, 2] }), ...on(['desk'], { ruler: [ruler, 2], stapler: [stapler, 2] }), ...on(['island'], { geyser: [geyser, 1] }), ...on(['bath'], { squeak: [squeak, 2], board: [board, 2] }), ...on(['lab'], { acid: [acid, 2] }), ...on(['pool'], { armchair: [armchair, 2] }),
  ...on(['picnic'], { lid: [lid, 2] }), ...on(['chess'], { plunger: [plunger, 2] }), ...on(['bed'], { poof: [poof, 2] }), ...on(['sandpit'], { scoop: [scoop, 2] }),
]);
