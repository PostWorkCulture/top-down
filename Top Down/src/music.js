// Making a song ready to play. playlist.js says which song goes where, songs.js has the notes, music-kit.js the band,
// music-worker.js calls compose() away from the main thread, and score.js plays what comes out.
import { SONGS } from './songs.js';
import { SR, reseed, forget, filter } from './music-kit.js';

export { SONGS, SR };
export const VERSION = 2; // raise this when the music changes, so browsers make it again
/* ---------- Making one ---------- */
const MONO = ['bass', 'low']; // parts with nothing to put left or right, to save memory
// How loud something sounds: the ear hardly hears the very bottom, and hears the top a little more
export function loudness([l, r = l]) {
  const w = Math.round(SR * 0.4), sums = [], a = 1 - Math.exp((-6.283 * 60) / SR), b = 1 - Math.exp((-6.283 * 1500) / SR); let p = 0, q = 0, e = 0; for (let i = 0; i < l.length; i++) { const x = (l[i] + r[i]) * 0.5; p += a * (x - p); const y = x - p; q += b * (y - q); const z = y + (y - q) * 0.6; e += z * z; if (i % w === w - 1) { sums.push(e); e = 0; } }
  const top = Math.max(...sums), on = sums.filter((v) => v > top * 0.1); return on.length ? 10 * Math.log10(on.reduce((s, v) => s + v, 0) / on.length / w + 1e-12) : -120;
}
const gain = (sides, g) => { for (const d of sides) for (let i = 0; i < d.length; i++) d[i] *= g; };
// Everything one scene plays, added together
export function together({ parts, tempo }, scene) {
  const bar = 240 / tempo, n = Math.round(scene.bars * bar * SR), out = [new Float32Array(n), new Float32Array(n)];
  for (const [part, name] of Object.entries(scene.play)) { const C = parts[part][name]; for (let b = 0; b < scene.bars; b += C.bars) { const at = Math.round(b * bar * SR); for (const s of [0, 1]) { const d = C.sides[s] || C.sides[0], m = Math.min(d.length, n - at); for (let i = 0; i < m; i++) out[s][at + i] += d[i]; } } } return out;
}
const LEVEL = -17; // every song comes out as loud as the next, measured where it is fullest
export function compose(name) {
  let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0; reseed(h); const { parts: made, mix, tempo, key, form } = SONGS[name](); forget();
  const parts = {};
  for (const part in made) {
    parts[part] = {}; for (const c in made[part]) { const { S, bars } = made[part][c]; let sides = S; if (MONO.includes(part)) { const d = S[0]; for (let i = 0; i < d.length; i++) d[i] = (d[i] + S[1][i]) / 2; sides = [d]; } for (const d of sides) filter(d, 'high', MONO.includes(part) || part === 'beat' ? 30 : 60); parts[part][c] = { sides, bars }; }
    const loud = Math.max(...Object.values(parts[part]).map((C) => loudness(C.sides))), g = 10 ** ((mix[part] - 20 - loud) / 20); for (const C of Object.values(parts[part])) gain(C.sides, g);
  }
  const song = { name, tempo, key, form, parts }, full = [...form.race, ...form.last].sort((a, b) => Object.keys(b.play).length - Object.keys(a.play).length)[0], g = 10 ** ((LEVEL - loudness(together(song, full))) / 20);
  for (const P of Object.values(parts)) for (const C of Object.values(P)) for (const d of C.sides) for (let i = 0; i < d.length; i++) { const y = d[i] * g; d[i] = Math.abs(y) < 0.55 ? y : Math.sign(y) * (0.55 + 0.34 * Math.tanh((Math.abs(y) - 0.55) / 0.34)); }
  return song;
}
