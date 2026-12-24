// Measures every generated sound: no clipping, no silence, clean loop joins, no clicks at the end.
import assert from 'node:assert/strict';
import * as S from '../src/synth.js';
import { EVENTS, BREAKS, NEAR, STING } from '../src/audio.js';

const stats = (d, rate) => { let p = 0, e = 0, z = 0, dc = 0; for (let i = 0; i < d.length; i++) { if (!Number.isFinite(d[i])) assert.fail('not a number'); p = Math.max(p, Math.abs(d[i])); e += d[i] ** 2; dc += d[i]; if (i && d[i] * d[i - 1] < 0) z++; } return { peak: p, rms: Math.sqrt(e / d.length), dc: dc / d.length, bright: (z * rate) / d.length / 2 }; };
// A loop's join must be no rougher than the sound itself. Engines start on a firing, their steepest
// moment, so the join can be a shade steeper than anything else without being a click.
const joins = (d) => { let step = 0; for (let i = 1; i < d.length; i++) step = Math.max(step, Math.abs(d[i] - d[i - 1])); return Math.abs(d[0] - d.at(-1)) <= step * 1.25; };
const check = (name, sides, { loop, rate = S.RATE }, floor = 0.015) => {
  assert(sides.every((d) => d.length === sides[0].length), `${name} sides differ in length`); const all = sides.map((d) => stats(d, rate));
  for (const [k, d] of sides.entries()) { const s = all[k]; assert(s.peak <= 0.91 && s.rms > floor * 0.4, `${name} level: peak ${s.peak.toFixed(2)}, rms ${s.rms.toFixed(3)}`); assert(Math.abs(s.dc) < 0.05, `${name} is off centre by ${s.dc.toFixed(3)}`); if (loop) assert(joins(d), `${name} clicks where it loops`); else assert(Math.abs(d.at(-1)) < 0.03, `${name} is cut off at the end`); }
  assert(all.some((s) => s.rms > floor), `${name} is too quiet`); return all[0];
};

for (const [what, [name]] of [...Object.entries(EVENTS), ...Object.entries(BREAKS), ...[...Object.keys(NEAR), ...Object.keys(STING), ...['turbo', 'oil', 'shock', 'rocket', 'shield'].map((k) => `got-${k}`), 'chase'].map((k) => [k, [k]])]) assert(S.SOUNDS[name], `${what} asks for a sound that does not exist: ${name}`);
let total = 0, bytes = 0; const slow = [];
for (const name in S.SOUNDS) {
  const t = performance.now(), all = S.build(name), ms = performance.now() - t; total += ms; slow.push([ms, name]);
  all.forEach((sides, k) => { const s = check(`${name} ${k}`, sides, S.SOUNDS[name]); bytes += sides.length * sides[0].length * 4; if (!k) console.log(name.padEnd(11), `${all.length} x ${(sides[0].length / (S.SOUNDS[name].rate || S.RATE)).toFixed(2)}s`, sides.length > 1 ? 'stereo' : 'mono  ', ' rms', s.rms.toFixed(2), ' brightness', String(Math.round(s.bright)).padStart(5), 'Hz ', Math.round(ms), 'ms'); });
}
const t = performance.now();
S.ENGINES.forEach((E, i) => { for (const hard of [false, true]) { const b = S.REVS.map((_, k) => { const d = S.engine(E, k, hard); bytes += d.length * 4; return check(`engine ${i} ${hard ? 'hard' : 'soft'} ${k}`, [d], { loop: true }); }); console.log(`engine ${i} ${hard ? 'hard' : 'soft'}`, b.map((s) => `rms ${s.rms.toFixed(2)} ${Math.round(s.bright)}Hz`).join('  ')); assert(Math.max(...b.map((s) => s.rms)) / Math.min(...b.map((s) => s.rms)) < 1.35, `engine ${i} jumps in loudness as it revs`); } });
for (const indoors of [true, false]) S.echo(indoors);
const eng = performance.now() - t; console.log(`\nengines ${Math.round(eng)}ms, rest ${Math.round(total)}ms, ${(bytes / 1e6).toFixed(0)}MB. Slowest: ${slow.sort((a, b) => b[0] - a[0]).slice(0, 6).map(([m, n]) => `${n} ${Math.round(m)}ms`).join(', ')}\nOK`);
