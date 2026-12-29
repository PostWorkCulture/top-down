// Measures the music: every song made and put together, instruments in tune, and score.js changing scene on the beat.
import assert from 'node:assert/strict';
import { SONGS, compose, together, loudness, SR } from '../src/music.js';
import * as K from '../src/music-kit.js';
import { TITLES, STYLES, menuSong, raceSong } from '../src/playlist.js';
import { MAPS } from '../src/maps/index.js';

/* ---------- Which song goes where ---------- */
assert.deepEqual(Object.keys(SONGS).sort(), Object.keys(TITLES).sort(), 'the playlist and the songs differ');
const heard = new Set(); for (const [style] of STYLES) { assert(SONGS[menuSong(style)], `no menu song for ${style}`); heard.add(menuSong(style)); for (const m of MAPS) { const s = raceSong(style, m.id); assert(SONGS[s], `no ${style} song for ${m.id}`); heard.add(s); } }
assert.equal(heard.size, Object.keys(SONGS).length, 'a song is never played');
assert.equal(raceSong('mix', 'explore'), 'saltair', 'the open island has the wrong song'); // it is not in MAPS

/* ---------- In tune ---------- */
// How many hundredths of a semitone a sound is out, from how far it has to be moved to match itself
function cents(d, f) { const a = Math.round(0.08 * SR), n = Math.round(0.16 * SR), P = SR / f, times = Math.max(1, Math.floor((0.05 * SR) / P)), score = (lag) => { let s = 0; for (let i = a; i < a + n; i++) s += d[i] * d[i + lag]; return s; }; let best = 0, at = 0; for (let l = Math.floor(P * times * 0.97); l <= P * times * 1.03; l++) { const s = score(l); if (s > best) { best = s; at = l; } } const [x, y, z] = [score(at - 1), best, score(at + 1)], lag = at + (0.5 * (x - z)) / (x - 2 * y + z); return 1200 * Math.log2((P * times) / lag); }
for (const [name, notes] of Object.entries({ bass: [33, 45], pump: [33, 45], boom: [31, 38], rhodes: [55, 69], piano: [48, 69], pluck: [52, 64, 76], strings: [57, 72], horns: [43, 60], flute: [65, 77], blip: [57, 72] })) for (const m of notes) { const d = K[name](m, 0.6, 1), off = cents(Array.isArray(d) ? d[0].map((v, i) => v + d[1][i]) : d, K.hz(m)); assert(Math.abs(off) < 12, `${name} is ${off.toFixed(0)} hundredths of a semitone out at note ${m}`); }

/* ---------- The songs ---------- */
const songs = {}, want = process.argv.slice(2);
for (const name in SONGS) {
  if (want.length && !want.includes(name)) continue; const t = performance.now(), song = (songs[name] = compose(name)), took = performance.now() - t, bar = 240 / song.tempo, { form, parts } = song; let bytes = 0;
  for (const [p, clips] of Object.entries(parts)) for (const [c, { sides, bars }] of Object.entries(clips)) for (const d of sides) {
    bytes += d.length * 4; let peak = 0, sum = 0, e = 0; for (let i = 0; i < d.length; i++) { if (!Number.isFinite(d[i])) assert.fail(`${name} ${p}.${c} has a hole in it`); peak = Math.max(peak, Math.abs(d[i])); sum += d[i]; e += d[i] ** 2; }
    assert(d.length === sides[0].length && d.length / SR >= bars * bar, `${name} ${p}.${c} is shorter than its bars`); assert(peak <= 0.9, `${name} ${p}.${c} peaks at ${peak.toFixed(2)}`); assert(Math.abs(sum / d.length) < 0.01, `${name} ${p}.${c} is off centre`); assert(Math.sqrt(e / d.length) > 0.0005, `${name} ${p}.${c} is silent`); assert(Math.abs(d.at(-1)) < 0.001, `${name} ${p}.${c} is cut off at the end`);
  }
  const used = new Set(), loud = {};
  for (const [part, scenes] of Object.entries(form)) loud[part] = [].concat(scenes).map((S) => {
    for (const [p, c] of Object.entries(S.play)) { assert(parts[p]?.[c], `${name} asks for ${p}.${c}, which it does not have`); assert(Number.isInteger(S.bars / parts[p][c].bars), `${name} ${p}.${c} does not fit into ${S.bars} bars`); used.add(`${p}.${c}`); }
    const mix = together(song, S); let peak = 0; for (const d of mix) for (const v of d) peak = Math.max(peak, Math.abs(v)); assert(peak < 1.6, `${name} adds up to ${peak.toFixed(2)}`); return loudness(mix);
  });
  for (const p in parts) for (const c in parts[p]) assert(used.has(`${p}.${c}`), `${name} never plays ${p}.${c}`);
  const all = loud.race.concat(loud.last); assert(Math.max(...all) < -15.5 && Math.min(...all) > -30, `${name} is uneven: ${all.map((v) => v.toFixed(0)).join(' ')}`); assert(loud.race[0] > loud.grid[0] + 3, `${name} does not open up when the race starts`);
  const secs = form.race.reduce((s, S) => s + S.bars * bar, 0); assert(secs > 95, `${name} comes round after ${secs.toFixed(0)}s`); assert(bytes < 42e6, `${name} takes ${(bytes / 1e6).toFixed(0)}MB`);
  console.log(name.padEnd(12), `${song.tempo} beats a minute, ${secs.toFixed(0)}s before it comes round, ${(bytes / 1e6).toFixed(0)}MB, made in ${(took / 1000).toFixed(1)}s, loudness ${all.map((v) => v.toFixed(0)).join(' ')}`);
}

/* ---------- Playing them to suit the race ---------- */
{ const param = (v = 0) => ({ value: v, setTargetAtTime() {}, setValueAtTime() {} }), node = (more = {}) => ({ connect: (o) => o, disconnect() {}, gain: param(1), frequency: param(), Q: param(), ...more }), made = [];
  const x = { currentTime: 0, createGain: () => node(), createBiquadFilter: () => node(), createBufferSource: () => { const s = node({ playbackRate: param(1), start(t) { s.at = t; }, stop(t = x.currentTime) { s.end = Math.min(s.end ?? 1e9, t); } }); made.push(s); return s; } };
  globalThis.document = { addEventListener() {} }; const { Score } = await import('../src/score.js'), S = new Score({ x, tunes: node() }), names = [menuSong('mix'), raceSong('mix', 'canyon')], from = songs[names[1]]; S.map = 'canyon';
  if (!want.length) {
    for (const n of names) { const q = songs[n]; for (const P of Object.values(q.parts)) for (const C of Object.values(P)) C.buffer = C; S.songs[n] = q; } S.asked = new Set(names);
    const run = (secs, mood) => { for (const end = x.currentTime + secs; x.currentTime < end; x.currentTime += 1 / 60) S.play(mood); }, bar = 240 / from.tempo, playing = (t) => made.filter((s) => s.at <= t && (s.end ?? 1e9) > t && s.at + s.buffer.bars * bar * 1.01 / s.playbackRate.value > t);
    run(5, 'menu'); assert(playing(4).length, 'no music in the menu'); assert(Math.abs(S.pitch - 2 ** (from.key / 12)) < 1e-9, 'the first beep is not in the key of the race'); run(3.4, 'grid'); const go = x.currentTime, before = made.length; run(20, 'race'); const first = made.slice(before).filter((s) => s.at < go + 0.2);
    assert(first.length && first.every((s) => Math.abs(s.at - go) < 0.06), 'the band does not come in on Go'); assert.equal(first.length, Object.keys(from.form.race[0].play).length, 'not everybody came in'); assert(made.slice(0, before).filter((s) => Object.values(from.parts).some((P) => Object.values(P).includes(s.buffer))).every((s) => s.end < go + 0.5), 'the countdown is still playing after Go');
    for (const s of made.slice(before)) { const b = (s.at - first[0].at) / bar; assert(Math.abs(b - Math.round(b)) < 0.001, `something comes in ${b.toFixed(2)} bars after Go`); } // on a bar line, always
    run(6, 'paused'); run(4, 'race'); const n = made.length; run(5, 'last'); const last = made.slice(n), b = (last[0].at - first[0].at) / bar; assert(Math.abs(b - Math.round(b)) < 0.001, 'the last lap does not start on a bar line'); assert(last.every((s) => Math.abs(s.playbackRate.value - 2 ** (1 / 12)) < 1e-9), 'the last lap is not a semitone up'); assert(Math.abs(S.pitch - 2 ** ((from.key + 1) / 12)) < 1e-9, 'the fanfare is not in the key of the last lap');
    assert(made.slice(before, n).every((s) => s.at < last[0].at && (s.end ?? s.at + (s.buffer.bars * bar)) <= last[0].at + 0.5), 'the race goes on playing under the last lap'); run(1, 'none'); assert.equal(S.on, null, 'the music goes on after the finish');
    run(2, 'race'); S.style = 'trap'; const other = raceSong('trap', 'canyon') === names[1] ? 'edm' : 'trap'; S.style = other; const next = raceSong(other, 'canyon'), kept = S.songs[next]; delete S.songs[next]; run(3, 'race'); assert.equal(S.on.name, names[1], 'silence while the other soundtrack is being made'); for (const P of Object.values((S.songs[next] = kept || songs[next]).parts)) for (const C of Object.values(P)) C.buffer = C; run(1, 'race'); assert.equal(S.on.name, next, 'the other soundtrack never starts'); run(1, 'none'); S.style = 'mix';
    S.songs = {}; run(1, 'race'); assert.equal(S.on, null); // a song that is not ready yet is no trouble
  }
}
console.log('OK');
