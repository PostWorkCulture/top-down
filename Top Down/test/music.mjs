// Measures the music: layers of one length, no clipping, loops that join, in tune with itself, and nothing dropping out.
import assert from 'node:assert/strict';
import { SONGS, compose } from '../src/music.js';
import { RATE } from '../src/synth.js';

const rms = (d, a = 0, b = d.length) => { let e = 0; for (let i = a; i < b; i++) e += d[i] ** 2; return Math.sqrt(e / (b - a)); };
for (const name in SONGS) {
  const t = performance.now(), L = compose(name), took = performance.now() - t, all = Object.values(L), n = all[0][0].length, main = Object.entries(L).filter(([k]) => k !== 'last').map(([, d]) => d);
  for (const [k, sides] of Object.entries(L)) {
    for (const d of sides) {
      assert.equal(d.length, n, `${name} ${k} is not as long as the rest, so it would drift`); let step = 0, peak = 0, dc = 0; for (let i = 0; i < n; i++) { assert(Number.isFinite(d[i])); peak = Math.max(peak, Math.abs(d[i])); dc += d[i]; if (i) step = Math.max(step, Math.abs(d[i] - d[i - 1])); }
      assert(peak <= 0.9, `${name} ${k} peaks at ${peak.toFixed(2)}`); assert(Math.abs(dc / n) < 0.01, `${name} ${k} is off centre`); assert(Math.abs(d[0] - d[n - 1]) <= step, `${name} ${k} clicks where it loops`); assert(rms(d) > 0.01, `${name} ${k} is silent`);
    }
  }
  // Everything at once must still fit
  for (const s of [0, 1]) { let peak = 0; for (let i = 0; i < n; i++) { let y = 0; for (const d of all) y += (d[s] || d[0])[i]; peak = Math.max(peak, Math.abs(y)); } assert(peak < 2.4, `${name} adds up to ${peak.toFixed(2)}`); }
  // Every bar is about as loud as the others: no holes, no jumps
  const bars = Math.round(n / RATE / (name === 'menu' ? 240 / 98 : 240 / 126)), mix = new Float32Array(n); for (const d of main) for (let i = 0; i < n; i++) mix[i] += (d[0][i] + (d[1] || d[0])[i]) / 2; const by = Array.from({ length: bars }, (_, b) => rms(mix, Math.floor((b * n) / bars), Math.floor(((b + 1) * n) / bars)));
  assert(Math.max(...by) / Math.min(...by) < 1.6, `${name} is uneven: ${by.map((v) => v.toFixed(2)).join(' ')}`);
  console.log(name, `${(n / RATE).toFixed(1)}s, ${bars} bars, made in ${Math.round(took)}ms, ${((all.flat().length * n * 4) / 1e6).toFixed(0)}MB, loudness by bar ${by.map((v) => v.toFixed(2)).join(' ')}`);
}
console.log('OK');
