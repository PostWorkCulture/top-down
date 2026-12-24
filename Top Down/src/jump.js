// Jumps. There is no trick to them: the road rises to an edge, you leave it at the speed you came and in the direction
// the ramp points, and gravity does the rest. Too slow and you drop short, too fast and you may miss the next bend.
export const GRAVITY = 24;
const LEAST = 33, SIDE = 4; // LEAST: the slowest speed that still gets you across. SIDE: how much a jump may nudge you sideways, to come down on the road

// How far a car flies: speed, how steep the ramp is, how much lower it comes down. And for how long.
export const airtime = (v, slope, drop) => { const up = v * slope; return (up + Math.sqrt(Math.max(0, up * up + 2 * GRAVITY * drop))) / GRAVITY; };
export const reach = (v, slope, drop) => v * airtime(v, slope, drop);

// How much to raise the edge with a ramp this long, so a car at the least speed just gets across. slope: how steeply the road climbs there already
export function kicker(from, to, dist, size, slope = 0, least = LEAST) {
  let lo = 0.05, hi = 0.46; for (let k = 0; k < 16; k++) { const s = (lo + hi) / 2, up = (Math.max(0, s - slope) * size) / 2; if (reach(least, s, from + up - to) < dist) lo = s; else hi = s; }
  return (Math.max(0, hi - slope) * size) / 2;
}

// Which way a jump goes, and how far past the landing the road runs straight. Worked out the first time anybody takes it.
export function plan(T, J) {
  const L = J.lip, E = J.land, x = T.x[E] - T.x[L], z = T.z[E] - T.z[L], len = Math.hypot(x, z) || 1, dx = x / len, dz = z / len;
  let room = 0; for (let k = 1; k < 90; k++) { const q = T.next(E, k), off = Math.abs((T.x[q] - T.x[L]) * -dz + (T.z[q] - T.z[L]) * dx); if (T.gap[q] || off > T.limit[q] * 0.75) break; room = k; }
  return { dx, dz, len, room, drop: T.y[L] - T.y[T.next(E, 6)], slope: T.slope[L] };
}

// Off the edge. A jump that opens up during a race (J.help) is measured every time, as its ramp may still be rising. Nothing changes how fast you go. own: the player, who gets less help with coming down in the middle
export function takeOff(T, c, J, v, own) {
  const P = J.help ? plan(T, J) : (J.plan ||= plan(T, J)), { dx, dz } = P, time = Math.max(0.3, airtime(v, P.slope, P.drop)), e = T.next(J.land, Math.max(0, Math.round(v * time - P.len)));
  const side = (px, pz) => (px - T.x[J.land]) * -dz + (pz - T.z[J.land]) * dx, lat = side(c.x, c.z), room = T.limit[e] * 0.55, mid = Math.max(-room, Math.min(room, side(T.x[e], T.z[e]))), drift = c.vx * -dz + c.vz * dx;
  const want = (Math.max(mid - room, Math.min(mid + room, lat + drift * time)) - lat) / time, most = own ? (J.lip < T.n ? SIDE : 14) : 12, over = drift + Math.max(-most, Math.min(most, want - drift));
  c.vx = dx * v - dz * over; c.vz = dz * v + dx * over; c.vy = v * P.slope; c.air = true; c.aim = Math.atan2(c.vz, c.vx); c.arc = [c.vx, c.vz];
}
