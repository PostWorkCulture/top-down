// Jumps like the ones on a BMX track: big smooth mounds, well apart. A long curved face up to a lip, a flat top or a dip,
// and a landing ramp as steep as the way you come down on to it. At the right pace you leave one lip, land smoothly on the
// far ramp and roll into the next. Too slow and you come down on top, too fast and you drop on to the flat beyond.
// In a map file, bmx: [[where, ['table', 'double', ...], size], ...]. table: flat on top. double: two mounds with a dip between.
// triple: a double with a small third mound in the dip. All three fly the same: what is in the middle is only there to be cleared.
// low: a table top half as high and much shorter, taken flat out: a quick hop, and a small push if you land it well. It fits on gentle bends and leaning road.
// roll: one broad round roller. Put a few next to each other, or between two jumps: ['table', 'roll', 'roll', 'table']. You ride up and over
// every one, wheels on the ground, and it costs nothing. whoops: a row of small tight ones that a fast bike skims over the tops of, and
// anything not sprung for it loses a little speed (see SOAK in stats.js). Both go on bends and on road that leans, where a jump cannot
import { GRAVITY, airtime, reach } from './jump.js';

const HIGH = 3.3, FACE = 0.25, PACE = 45; // at size 1: how high, how steep the lip is, and the speed that lands it just right
const BACK = 0.24, REST = 15; // BACK: how steep the landing ramp is. REST: the flat before the next one
const ROLL = 1.1, WAVE = 12, ROLLS = 5, BIG = 1.7, BROAD = 22; // whoops at size 1: how high each is, how long, and how many. BIG, BROAD: how high and how long a roll is
export const BROADS = 102, tight = (v) => v > 0 && v < BROADS; // what T.rolls says: which of the two it is
export const TOLL = 0.16; // how much of its speed a car with ordinary springs loses each second on them
const LOW = { high: 1.5, face: 0.13, pace: 47, back: 0.16 };
const ease = (t) => t * t * (3 - 2 * t);

// One jump from the side. Heights by distance from where it starts, and where its lip and landing are. lift: scales height (with steeper launch/landing faces) for big beach dunes
export function mound(kind, size = 1, lift = 1) {
  if (kind === 'roll') { const high = BIG * size * lift, len = BROAD * size; return { kind, high, pace: 0, up: 0, top: len, down: 0, len, y: (d) => (d <= 0 || d >= len ? 0 : high * Math.sin((Math.PI * d) / len) ** 2) }; }
  if (kind === 'whoops') { const high = ROLL * size * lift, wave = WAVE * size, len = wave * ROLLS; return { kind, high, pace: 0, up: 0, top: len, down: 0, len, y: (d) => (d <= 0 || d >= len ? 0 : high * Math.sin((Math.PI * d) / wave) ** 2) }; }
  const { high: tall, face: f0, pace: right, back: b0 } = kind === 'low' ? LOW : { high: HIGH, face: FACE, pace: PACE, back: BACK };
  const sl = lift > 1 ? 1 + (lift - 1) * 0.88 : 1, high = tall * size * lift, face = f0 * sl, back = b0 * sl, pace = right * Math.sqrt(size), up = high / (0.75 * face), down = high / back + 3 * size;
  const top = reach(pace * (lift > 1 ? 0.74 : 1), lift > 1 ? f0 * Math.sqrt(lift) : face, high * 0.45) - down * 0.45, len = up + top + down, dip = high * 0.6, crest = Math.min(9, top * 0.3);
  const y = (d) => {
    if (d <= 0 || d >= len) return 0;
    if (d < up) { const q = up / 2; return face * (d < q ? (d * d) / (2 * q) : d - q / 2); } // curves up for half its length, then runs straight to the lip
    if (d < up + top) { if (kind === 'table' || kind === 'low') return high; const a = d - up, b = up + top - d, mid = kind === 'triple' ? 0.62 * ease(Math.max(0, 1 - Math.abs(a - top * 0.47) / (top * 0.2))) : 0; return high - dip * Math.min(ease(Math.min(1, a / crest)), ease(Math.min(1, Math.max(0, b - 1.5) / (crest * 1.3)))) * (1 - mid); }
    const e = d - up - top, r = 3 * size; // rounds over, down the ramp, and eases out at the foot
    return Math.max(0, high - back * (e < r ? (e * e) / (2 * r) : e < down - r ? e - r / 2 : down - r * 1 - r / 2 + ((e - down + r) - ((e - down + r) ** 2) / (2 * r))));
  };
  return { kind, high, pace, up, top, down, len, y };
}

// Lays a row of them on the road. Fills in T.lump (part of a jump, or the flat just after it: 2 for one that needs level road under it, 1 for a low one or a roll, which can lie on road that leans), T.rolls and T.skim (whoops: how far up a roller each bit of road is, and the height of their tops), T.pop (how steep the lip is) and T.hops (the right speed off each lip, how far off its landing ramp is, and how long that is)
export function lay(T, from, kinds, size = 1) {
  const { n, step } = T, row = { from, size, jumps: [], rolls: [], len: 0, pace: PACE * Math.sqrt(size) }; let at = 0;
  kinds.forEach((kind, q) => {
    const M = mound(kind, size), soft = (k) => k === 'roll' || k === 'whoops'; if (q) at += soft(kinds[q - 1]) ? (soft(kind) ? 0 : 5) : kinds[q - 1] === 'low' ? Math.max(12.5, REST * size * 0.7) : REST * size; // room to come down after a jump
    const a = Math.round(at / step), len = Math.ceil(M.len / step), lip = Math.floor(M.up / step);
    for (let k = 0; k <= len; k++) { const i = (from + a + k) % n; T.y[i] += M.y(k * step); T.hump[i] += M.y(k * step); if (T.small && (soft(kind) || kind === 'low')) T.small[i] += M.y(k * step); T.fill[i] = 1; T.lump[i] = Math.max(soft(kind) || kind === 'low' ? 1 : 2, T.lump[i]); }
    if (soft(kind)) { const tight = kind === 'whoops'; for (let k = 0; k <= len; k++) { const i = (from + a + k) % n; T.rolls[i] = (tight ? 1 : BROADS) + Math.round((100 * M.y(k * step)) / M.high); T.skim[i] = T.y[i] - M.y(k * step) + M.high; } row.rolls.push({ kind, start: (from + a) % n, end: (from + a + len) % n }); at = (a + len) * step; return; } // rolls: 1 in the hollows up to 101 on the tops, and from BROADS up for the broad ones
    for (let k = 1; k <= 24; k++) { const i = (from + a + len + k) % n; T.lump[i] = Math.max(kind === 'low' ? 1 : 2, T.lump[i]); }
    T.hops[(from + a + lip) % n] = T.hops[(from + a + lip + 1) % n] = kind === 'low' ? { pace: M.pace - 1.5, to: M.top + 2, down: M.down - 5, low: true } : { pace: row.pace - 1.5, to: M.top + 5 * size, down: M.down - 9.5 * size }; // the steep part of the ramp, clear of its crest
    row.jumps.push({ kind, pace: M.pace, start: (from + a) % n, lip: (from + a + lip) % n, down: (from + a + Math.round((M.up + M.top) / step)) % n, end: (from + a + len) % n });
    at = (a + len) * step;
  });
  row.len = Math.round(at / step); return row;
}

// Off the lip, at the speed you came and the way you were going. own: the player, who gets less help with staying over the road.
// Any speed within EASY of the right one comes down somewhere on the landing ramp: the faster, the further down it, and the flatter the flight. Faster than that sails over
// it on to the flat. Flat out off a long straight is just too fast for most of them
const EASY = 4;
export function hop(T, c, i, v, own) {
  const s = T.pop[i], H = T.hops[i], off = H ? v - H.pace : -99, land = (drop) => { const t = airtime(v, s, Math.max(-1, drop)); return [t, T.next(i, Math.round(v * t))]; }; let [t, e] = land(1), up = v * s; [t, e] = land(T.y[i] - T.y[e]);
  if (off > -EASY) { const far = H.to + H.down * ((Math.min(off, EASY) + EASY) / (2 * EASY)) + Math.min(9, Math.max(0, off - EASY) * 9) + Math.max(0, off - EASY) * 2; t = far / v; e = T.next(i, Math.round(far)); up = (GRAVITY * t) / 2 - (c.y - T.y[e] - T.lean[e] * Math.max(-9, Math.min(9, c.lat)) - 0.1) / t; if (H.low) up = Math.max(v * s * 0.9, Math.min(v * s * 1.25, up)); /* it may lie on a hill or a leaning bend: always off the way the ramp points */ } // from where the car really is, not the top of the lip, or it clips the crest
  const lat = (c.x + c.vx * t - T.x[e]) * T.nx[e] + (c.z + c.vz * t - T.z[e]) * T.nz[e], room = T.limit[e] * 0.6, most = own ? 4 : 12, over = Math.max(-most, Math.min(most, (Math.max(-room, Math.min(room, lat)) - lat) / Math.max(0.3, t)));
  c.vx += T.nx[e] * over; c.vz += T.nz[e] * over; c.vy = up; c.air = true; c.low = !!H?.low; c.aim = Math.atan2(c.vz, c.vx); c.arc = [c.vx, c.vz];
}

// How hard you come down is how fast you meet the ground: nothing at all if you meet the ramp at its own angle
export const SMOOTH = 9.5, HARD = 11; // below the first it is a perfect landing, above the second you lose some speed
// A perfect landing: a push, and a boost that grows with each one in a row. Between two jumps of the same row you only keep your pace, or you would overshoot the next: the boost comes off the last one
export function sweet(T, c, i, own, wild) {
  if (c.low) { const v = Math.hypot(c.vx, c.vz) || 1; c.low = false; c.sweet = Math.max(1, c.flow); c.vx += (c.vx / v) * 2; c.vz += (c.vz / v) * 2; c.boost = Math.max(c.boost, 0.2); return; } // a low one is easy, so it pays little
  let more = false; for (let k = 2; k < 46 && !wild && !more; k++) if (T.pop[T.next(i, k)]) more = true;
  c.flow++; c.sweet = c.flow; if (more) return; const push = own ? 6 : 5, v = wild ? Math.hypot(c.vx, c.vz) || 1 : 0; c.vx += (wild ? c.vx / v : T.tx[i]) * push; c.vz += (wild ? c.vz / v : T.tz[i]) * push; c.boost = Math.max(c.boost, own ? 0.7 + 0.25 * Math.min(2, c.flow - 1) : 0.5);
}

/* ---------- The same jumps on open ground, where you can take them or go round ---------- */
// In a map file, mounds: [[x, z, heading, kind, size], ...], x and z being the middle of its foot, where you come to it
export const FLAT = 8, FALL = 11; // half its width on top, and how far the sides slope out
export function moundsOf(list = []) {
  return list.map(([x, z, h, kind, size = 1]) => { const M = mound(kind, size), c = Math.cos(h), s = Math.sin(h), mid = M.len / 2; return { x, z, h, c, s, M, size, mx: x + c * mid, mz: z + s * mid, reach: Math.hypot(mid, FLAT + FALL) }; });
}
export function moundAt(list, x, z) {
  let y = 0; for (const Q of list) {
    if (Math.abs(x - Q.mx) > Q.reach || Math.abs(z - Q.mz) > Q.reach) continue; const dx = x - Q.x, dz = z - Q.z, d = dx * Q.c + dz * Q.s, l = Math.abs(dz * Q.c - dx * Q.s); if (d <= 0 || d >= Q.M.len || l >= FLAT + FALL) continue;
    const f = l < FLAT ? 1 : 1 - (l - FLAT) / FALL; y = Math.max(y, Q.M.y(d) * f * f * (3 - 2 * f));
  } return y;
}
