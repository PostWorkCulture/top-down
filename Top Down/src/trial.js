// Time trials: you alone against the clock. Your best lap of each track is kept, movements
// and all, so you can race it as a ghost. Pure logic: ghost-view.js draws it.
// You get GOES laps to beat the time, and it ends as soon as you do. On a track with no time yet,
// the first lap sets one and your goes come after it.
import { PACE } from './sim.js';
import { TRICKS } from './tricks.js';

export const GOES = 2;
const store = globalThis.localStorage, keyOf = (id) => `drift-trial-${id}`;
const RATE = 20, LONGEST = 20 * 300; // moments kept a second, and the most for one lap. A ghost from when the game ran faster or slower has a rate of its own
const SCALE = [50, 50, 50, 5000, 5000, 5000, 5000, 1000, 1, 1], W = SCALE.length; // x y z, heading pitch roll whirl, steering, how far round, flags
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Put back on the road between two moments: further than a car can drive in that time, or down from a fall
const moved = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]) > 7 || Math.abs(b[1] - a[1]) > 3.5;
const pose = (T, c) => [c.x, c.y, c.z, wrap(c.h), c.loop ? wrap(c.pitch + c.loop) : c.pitch, wrap(c.roll || 0), wrap(c.whirl || 0), c.steer, T.prog(c.i), (c.boost > 0 ? 1 : 0) | (c.air ? 2 : 0) | (c.trickL < 0 ? 4 : 0) | (Math.round(c.size * 20) << 3) | ((c.trick & 7) << 9) | (c.loop ? 4096 : 0) | ((c.trick >> 3) << 13)]; // flags: on a boost, in the air, a whip to the left, its size, which trick, in two parts, and in the middle of a flip: then its pitch is how far round it is
function between(a, b, k) {
  if (moved(a, b)) return k < 0.5 ? a : b; // put back on the road: no sliding across the map
  return a.map((v, n) => (n > 7 ? (k < 0.5 ? v : b[n]) : n > 2 && n < 7 ? v + wrap(b[n] - v) * k : v + (b[n] - v) * k));
}
// A saved place reaches 655 either way. A track that goes further than that is measured from its own middle, which is saved with it
const middle = (T) => [T.x, null, T.z].map((A) => { if (!A) return 0; let lo = 1e9, hi = -1e9; for (let i = 0; i < T.n; i++) { lo = Math.min(lo, A[i]); hi = Math.max(hi, A[i]); } return lo < -590 || hi > 590 ? Math.round((lo + hi) / 2) : 0; });
const pack = (tape, mid) => { const q = new Int16Array(tape.length * W); tape.forEach((p, i) => p.forEach((v, n) => { q[i * W + n] = clamp(Math.round((v - (mid[n] || 0)) * SCALE[n]), -32768, 32767); })); const b = new Uint8Array(q.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const unpack = (s, mid) => { const q = new Int16Array(Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0)).buffer), out = []; for (let i = 0; i < q.length; i += W) out.push(SCALE.map((k, n) => q[i + n] / k + (mid[n] || 0))); return out; };

// Changes when the road does, so nobody races a ghost that drives through the new scenery.
const markOf = (T) => { let s = 0; for (let i = 0; i < T.n; i += 8) s += T.x[i] + T.z[i] * 3 + T.y[i] * 7; return `${T.n}/${Math.round(s)}`; };

// The time to beat on a track: { t, style }, or null
export function loadTrial(id) { try { const S = JSON.parse(store?.getItem(keyOf(id))); return S && S.t > 0 && Number.isFinite(S.t) && typeof S.data === 'string' ? S : null; } catch { return null; } }

export class Trial {
  constructor(T, id) {
    this.T = T; this.id = id; this.mark = markOf(T); this.best = null; const S = loadTrial(id);
    if (S && S.mark === this.mark) try { const tape = unpack(S.data, Array.isArray(S.mid) ? S.mid : []); if (tape.length) this.keep(S.t, S.style, tape, S.rate > 0 ? S.rate : RATE); } catch { /* unreadable: start again */ }
    else if (S) try { store?.removeItem(keyOf(id)); } catch { /* private browsing */ }
    this.reset();
  }
  reset() { this.tape = []; this.was = null; this.clock = 0; this.done = 0; this.last = null; this.target = this.best && this.best.t; this.set = null; this.goes = []; this.over = this.won = false; } // target: the time to beat. set: the lap that set it, if that was just now
  get go() { return Math.min(GOES, this.goes.length + 1); } // which one you are on
  keep(t, style, tape, rate = RATE) {
    const { n } = this.T, when = new Float32Array(n + 1).fill(NaN); let far = -1, at = 0; // when: how long the ghost took to get to each point
    tape.forEach((p, i) => { const to = Math.round(p[8]), s = Math.min(t, i / rate); if (to <= far || to - far > n / 2) return; for (let k = far + 1; k <= to; k++) when[k] = at + ((s - at) * (k - far)) / (to - far); far = to; at = s; });
    for (let k = far + 1; k <= n; k++) when[k] = at + ((t - at) * (k - far)) / (n - far);
    this.best = { t, style, tape, when, rate };
  }

  // Call after every step of the race.
  step(race) {
    const c = race.player; if (c.done > this.done) { this.done = c.done; this.lap(c, race.time); if (this.over) { c.finished = race.time; race.over = true; return; } }
    if (c.lap < 0) { this.tape = []; this.was = null; return; }
    if (c.lapTime < this.clock) { this.tape = []; this.was = null; } this.clock = c.lapTime;
    const now = pose(this.T, c), { was } = this;
    while (this.tape.length / RATE <= c.lapTime && this.tape.length < LONGEST) { const t = this.tape.length / RATE; this.tape.push(was && c.lapTime > was.t ? between(was.p, now, (t - was.t) / (c.lapTime - was.t)) : now); }
    this.was = { t: c.lapTime, p: now };
  }
  lap(c, time) {
    const t = c.lastLap, old = this.best, beat = !old || t < old.t; this.last = { t, beat, by: old ? t - old.t : null, at: time };
    if (this.target === null) this.target = this.set = t; else { this.goes.push({ t, by: t - this.target }); this.won = t < this.target; this.over = this.won || this.goes.length >= GOES; }
    if (beat && this.tape.length < LONGEST) {
      this.keep(t, c.style, [...this.tape, pose(this.T, c)]);
      try { store?.setItem(keyOf(this.id), JSON.stringify({ t, style: c.style, mark: this.mark, mid: middle(this.T), data: pack(this.best.tape, middle(this.T)) })); } catch { /* full or private: it lasts until the page closes */ }
    }
    this.tape = []; this.was = null; this.clock = 0;
  }
  // Just over the line: the lap you have done stays up for a moment, or for good once it is all over.
  justDone(race) { return this.last && (this.over || race.time - this.last.at < 2.6) ? this.last : null; }

  // Seconds behind the ghost, less than nothing when you are ahead. null when there is no telling.
  gap(c) { if (!this.best || c.lap < 0) return null; const t = this.best.when[Math.round(this.T.prog(c.i))]; return Number.isFinite(t) ? c.lapTime - t : null; }
  // The same for the label under the clock (see callouts-view.js)
  label(race) {
    const L = this.justDone(race), g = L ? L.by : race.player.lapTime > 1 ? this.gap(race.player) : null; if (g === null) return null;
    return { show: Math.abs(g), digits: L ? 2 : 1, leading: g <= 0, trend: g <= 0 ? 1 : -1, other: { id: 'ghost', name: 'your ghost', color: 0xbfe3ff } };
  }
  // The trick it was doing, and how far into it: since the first moment on the tape that has it. One that lasted longer than it takes was held
  trick(f) { const { tape, rate } = this.best, k = Math.min(tape.length - 1, Math.floor(f)), on = (i) => ((tape[i]?.[9] >> 9) & 7) | (((tape[i]?.[9] >> 13) & 7) << 3), trick = on(k), q = TRICKS[trick]; if (!q) return { trick: 0, trickT: 0, heldT: 0 }; let from = k, to = k + 1; while (on(from - 1) === trick) from--; while (on(to) === trick) to++;
    const t = ((f - from) / rate) * PACE, at = q.time * q.at; let long = ((to - from) / rate) * PACE - q.time; long = long < 0.08 ? 0 : q.round ? Math.round(long / q.round) * q.round : long; return { trick, trickT: t < at ? t : Math.max(at, t - long), heldT: Math.max(0, Math.min(long, t - at)) }; }
  // Puts a car where the ghost was at this point of its lap. False when there is nothing to show.
  pose(t, car) {
    const B = this.best; if (!B || t < 0 || t > B.t + 0.5) return false;
    const f = Math.min(t, B.t) * B.rate, i = Math.min(B.tape.length - 1, Math.floor(f)), a = B.tape[i], b = B.tape[Math.min(B.tape.length - 1, i + 1)], p = between(a, b, Math.min(1, f - i)), cut = moved(a, b);
    Object.assign(car, { style: B.style, x: p[0], y: p[1], z: p[2], h: p[3], pitch: p[9] & 4096 ? 0 : p[4], loop: p[9] & 4096 ? p[4] : 0, roll: p[5], whirl: p[6], steer: p[7], yaw: cut ? 0 : (wrap(b[3] - a[3]) * B.rate) / PACE, speed: cut ? 0 : (((b[0] - a[0]) * Math.cos(p[3]) + (b[2] - a[2]) * Math.sin(p[3])) * B.rate) / PACE, boost: p[9] & 1, air: !!(p[9] & 2), size: ((p[9] >> 3) & 63) / 20 || 1, trickL: p[9] & 4 ? -1 : 1, ...this.trick(f), fade: 1 - Math.max(0, t - B.t) * 2 });
    return true;
  }
}
