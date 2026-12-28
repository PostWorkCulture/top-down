// Jumps like the ones on a BMX track: big smooth mounds, well apart. A long curved face up to a lip, a flat top or a dip,
// and a landing ramp as steep as the way you come down on to it. At the right pace you leave one lip, land smoothly on the
// far ramp and roll into the next. Too slow and you come down on top, too fast and you drop on to the flat beyond.
// In a map file, bmx: [[where, ['table', 'double', ...], size], ...]. table: flat on top. double: two mounds with a dip between.
// triple: a double with a small third mound in the dip. All three fly the same: what is in the middle is only there to be cleared.
import { GRAVITY, airtime, reach } from './jump.js';

const HIGH = 3.3, FACE = 0.25, PACE = 45; // at size 1: how high, how steep the lip is, and the speed that lands it just right
const BACK = 0.24, REST = 15; // BACK: how steep the landing ramp is. REST: the flat before the next one
const ease = (t) => t * t * (3 - 2 * t);

// One jump from the side. Heights by distance from where it starts, and where its lip and landing are
export function mound(kind, size = 1) {
  const high = HIGH * size, pace = PACE * Math.sqrt(size), up = high / (0.75 * FACE), down = high / BACK + 3 * size;
  const top = reach(pace, FACE, high * 0.45) - down * 0.45, len = up + top + down, dip = high * 0.6, crest = Math.min(9, top * 0.3);
  const y = (d) => {
    if (d <= 0 || d >= len) return 0;
    if (d < up) { const q = up / 2; return FACE * (d < q ? (d * d) / (2 * q) : d - q / 2); } // curves up for half its length, then runs straight to the lip
    if (d < up + top) { if (kind === 'table') return high; const a = d - up, b = up + top - d, mid = kind === 'triple' ? 0.62 * ease(Math.max(0, 1 - Math.abs(a - top * 0.47) / (top * 0.2))) : 0; return high - dip * Math.min(ease(Math.min(1, a / crest)), ease(Math.min(1, Math.max(0, b - 1.5) / (crest * 1.3)))) * (1 - mid); }
    const e = d - up - top, r = 3 * size; // rounds over, down the ramp, and eases out at the foot
    return Math.max(0, high - BACK * (e < r ? (e * e) / (2 * r) : e < down - r ? e - r / 2 : down - r * 1 - r / 2 + ((e - down + r) - ((e - down + r) ** 2) / (2 * r))));
  };
  return { kind, high, pace, up, top, down, len, y };
}

// Lays a row of them on the road. Fills in T.lump (part of a jump, or the flat just after it), T.pop (how steep the lip is) and T.hops (the right speed off each lip, how far off its landing ramp is, and how long that is)
export function lay(T, from, kinds, size = 1) {
  const { n, step } = T, row = { from, size, jumps: [], len: 0, pace: PACE * Math.sqrt(size) }; let at = 0;
  kinds.forEach((kind, q) => {
    const M = mound(kind, size); if (q) at += REST * size;
    const a = Math.round(at / step), len = Math.ceil(M.len / step), lip = Math.floor(M.up / step);
    for (let k = 0; k <= len; k++) { const i = (from + a + k) % n; T.y[i] += M.y(k * step); T.hump[i] += M.y(k * step); T.fill[i] = 1; T.lump[i] = 1; }
    for (let k = 1; k <= 24; k++) T.lump[(from + a + len + k) % n] = 1;
    T.hops[(from + a + lip) % n] = T.hops[(from + a + lip + 1) % n] = { pace: row.pace - 1.5, to: M.top + 5 * size, down: M.down - 9.5 * size }; // the steep part of the ramp, clear of its crest
    row.jumps.push({ kind, start: (from + a) % n, lip: (from + a + lip) % n, down: (from + a + Math.round((M.up + M.top) / step)) % n, end: (from + a + len) % n });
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
  if (off > -EASY) { const far = H.to + H.down * ((Math.min(off, EASY) + EASY) / (2 * EASY)) + Math.min(9, Math.max(0, off - EASY) * 9) + Math.max(0, off - EASY) * 2; t = far / v; e = T.next(i, Math.round(far)); up = (GRAVITY * t) / 2 - (c.y - T.y[e] - 0.1) / t; } // from where the car really is, not the top of the lip, or it clips the crest
  const lat = (c.x + c.vx * t - T.x[e]) * T.nx[e] + (c.z + c.vz * t - T.z[e]) * T.nz[e], room = T.limit[e] * 0.6, most = own ? 4 : 12, over = Math.max(-most, Math.min(most, (Math.max(-room, Math.min(room, lat)) - lat) / Math.max(0.3, t)));
  c.vx += T.nx[e] * over; c.vz += T.nz[e] * over; c.vy = up; c.air = true; c.aim = Math.atan2(c.vz, c.vx); c.arc = [c.vx, c.vz];
}

// How hard you come down is how fast you meet the ground: nothing at all if you meet the ramp at its own angle
export const SMOOTH = 9.5, HARD = 11; // below the first it is a perfect landing, above the second you lose some speed
// A perfect landing: a push, and a boost that grows with each one in a row. Between two jumps of the same row you only keep your pace, or you would overshoot the next: the boost comes off the last one
export function sweet(T, c, i, own, wild) {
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
