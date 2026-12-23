// Every jump works the same way. The road is straight through it, you leave along the ramp at the speed you came, and
// gravity does the rest. All cars rise and fall alike on the same jump, so only how far they get depends on their speed.
//   pace: the speed a jump is built for. The ramp is made as steep as the flight needs, so the two always match
export const GRAVITY = 24;
const PACE = 44, SLOW = 34, HOP = 6, OVER = 3.5, CLEAR = 0.6; // SLOW: the ramp pushes slower cars up to this. HOP: how fast you rise off the end of a drop. OVER: how far above a higher landing you come in. CLEAR: how far above its edge you pass
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// How long a jump of this length and height takes, how fast you go up, and how fast you go along.
export function flight(rise, dist, pace = PACE) {
  const long = dist / pace, climb = rise > 0 ? (Math.sqrt(2 * GRAVITY * (rise + OVER)) + Math.sqrt(2 * GRAVITY * OVER)) / GRAVITY : 0, fall = rise < 0 ? (HOP + Math.sqrt(HOP * HOP - 2 * GRAVITY * rise)) / GRAVITY : 0;
  const time = Math.max(long, climb, fall); return { time, up: rise / time + (GRAVITY / 2) * time, along: time === fall ? pace : dist / time };
}

// The height of the ramp up to a jump, for a road at height `from` that carries on at height `to`. size: how long the ramp is
export function kicker(from, to, dist, size, pace) {
  let s = 0.3; for (let k = 0; k < 12; k++) { const F = flight(to - from - (s * size) / 2, dist, pace); s = clamp(F.up / F.along, 0.06, 0.46); } return (s * size) / 2;
}

// Worked out the first time anybody takes it: which way it goes, how long it takes and how far past the landing the road runs straight.
export function plan(T, J) {
  const L = J.lip, E = J.land, x = T.x[E] - T.x[L], z = T.z[E] - T.z[L], len = Math.hypot(x, z) || 1, dx = x / len, dz = z / len, e = T.next(E, 6);
  let room = 0; for (let k = 7; k < 70; k++) { const q = T.next(E, k), off = Math.abs((T.x[q] - T.x[L]) * -dz + (T.z[q] - T.z[L]) * dx); if (T.gap[q] || off > (T.wild[q] ? 24 : T.limit[q] * 0.7)) break; room = k - 6; }
  // Thrown up to a landing whose edge stands above the road behind it, you stay up long enough to clear that edge
  let time = flight(T.y[e] - T.y[L], len + 6, J.pace || PACE).time; if (J.spring) { const f = len / (len + 6), over = T.y[E] + CLEAR - T.y[L] - f * (T.y[e] - T.y[L]); if (over > 0) time = Math.max(time, Math.sqrt(over / ((GRAVITY / 2) * f * (1 - f)))); }
  return { dx, dz, room, time };
}

// Takes off. push: whether the ramp helps a car that is too slow to get across, which it always does on the main road.
export function takeOff(T, c, J, v, own) {
  const P = (J.plan ||= plan(T, J)), { dx, dz, time } = P, E = J.land, left = (T.x[E] - c.x) * dx + (T.z[E] - c.z) * dz, near = left + 5, far = left + 6 + P.room, main = J.lip < T.n, push = main || J.spring || v * time > near * 0.7;
  let dist = Math.min(Math.max(v * time, push ? Math.max(near, main ? SLOW * time : 0) : 0), far);
  // On a long climb a fast car would get to the far edge before it is high enough, so it is thrown up more steeply
  const clears = (d) => { const f = left / d; return f * T.y[T.next(E, Math.max(0, Math.round(d - left)))] + (1 - f) * c.y + (GRAVITY / 2) * time * time * f * (1 - f) >= T.y[E] + CLEAR; };
  if (J.spring) while (dist > near && !clears(dist)) dist = Math.max(near, dist - 2);
  const e = T.next(E, Math.max(0, Math.round(dist - left))), side = (px, pz) => (px - T.x[E]) * -dz + (pz - T.z[E]) * dx;
  // Sideways you carry on as you were, brought in just enough to come down on the road. Take off badly crooked and it is no help
  const lat = side(c.x, c.z), mid = side(T.x[e], T.z[e]), room = T.limit[e] * 0.55, drift = c.vx * -dz + c.vz * dx, want = (clamp(lat + drift * time, mid - room, mid + room) - lat) / time, most = own && !J.spring && !J.help ? 11 : 99, over = drift + clamp(want - drift, -most, most);
  const x = c.x + dx * dist - dz * over * time, z = c.z + dz * dist + dx * over * time, lay = T.wild[e] ? T.lay(x, z) : -Infinity, y = lay > -Infinity ? lay : T.y[e];
  c.vx = (dx * dist) / time - dz * over; c.vz = (dz * dist) / time + dx * over; c.vy = (y - c.y) / time + (GRAVITY / 2) * time;
  c.air = true; c.aim = Math.atan2(c.vz, c.vx); c.arc = [c.vx, c.vz]; if (J.spring) c.sprung = c.vy;
}
