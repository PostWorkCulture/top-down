// Jumps. There is no trick to them: the road rises to an edge, you leave it at the speed you came and in the direction
// the ramp points, and gravity does the rest. Too slow and you drop short, too fast and you may miss the next bend.
export const GRAVITY = 24;
const LEAST = 33, SIDE = 12, RIGHT = [40.5, 45.5]; // LEAST: the slowest speed that still gets you across. SIDE: how much a jump may nudge you sideways, to come down on the road. RIGHT: the speeds that land it just right, a little under flat out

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

// How much further back than usual a car must start, in samples, when it is put back before a jump that takes more than the least speed
export function further(T, J) { if (T.wild[J.land]) return 0; /* down on open ground you can land short */ const P = J.help ? plan(T, J) : (J.plan ||= plan(T, J)); let v = LEAST; while (v < 45 && reach(v, P.slope, P.drop) < P.len + 3) v += 0.5; return Math.ceil((v - LEAST) * 4); }

export const MIDDLE = 5; // half as wide as the strip: come down in the middle of the road, not against the barrier
// The landing strip: the piece of road where a car comes down that took the jump at the right speed. Land in it and it is a perfect landing. It is marked faintly on the road (mounds.js).
// A map may have something round to land on instead: targets: [{ u: which jump, x, z, r }]
// from, to: how far past the landing edge, in samples. Where the road bends soon after the jump the right speed is a little lower
export function strip(T, J) {
  if (J.strip) return J.strip; const spot = T.map.targets?.find((q) => Math.abs(T.u[J.lip] - q.u) < 0.6); if (spot && J.lip < T.n) return (J.strip = { spot, from: 0, to: 0 }); const P = plan(T, J), most = J.lip < T.n ? RIGHT[1] : 44, hi = Math.min(most, (J.most || 99) * 0.97), lo = hi - (RIGHT[1] - RIGHT[0]), open = T.wild[J.land], far = open || J.lip >= T.n ? 60 : 90, near = open ? P.len * 0.5 : P.len;
  const meet = (v) => { for (let s = near; s < P.len + far; s += 0.5) { const q = T.next(J.land, Math.round((s - P.len) / T.step)), y = T.y[J.lip] + P.slope * s - (GRAVITY / 2) * (s / v) ** 2; if (y <= (T.wild[q] ? Math.max(T.lay(T.x[J.lip] + P.dx * s, T.z[J.lip] + P.dz * s), T.y[q] - 4) : T.y[q])) return (s - P.len) / T.step; } return far / T.step; };
  const from = open ? meet(lo) : Math.max(3, meet(lo)), to = Math.max(from + 13, meet(hi)); return (J.strip = { pace: (lo + hi) / 2, from: Math.round(from), to: Math.round(to), dx: P.dx, dz: P.dz, len: P.len });
}

// Is this car, which has just come down off that jump, in its landing strip? On open ground it is measured straight on from the jump, not along the way across
export function landed(T, J, c) {
  const Z = strip(T, J), i = c.i; if (Z.spot) return Math.hypot(c.x - Z.spot.x, c.z - Z.spot.z) < Z.spot.r;
  if (T.wild[J.land]) { const x = c.x - T.x[J.lip], z = c.z - T.z[J.lip], d = (x * Z.dx + z * Z.dz - Z.len) / T.step; return d >= Z.from - 2 && d <= Z.to + 2 && Math.abs(z * Z.dx - x * Z.dz) < 8; }
  const past = T.ahead(J.land, i); return past >= Z.from - 1 && past <= Z.to + 1 && Math.abs(c.lat) <= (i < T.n ? MIDDLE + 1.4 : 4.6);
}

// Off the edge. A jump that opens up during a race (J.help) is measured every time, as its ramp may still be rising. Nothing changes how fast you go. own: the player, who gets less help with coming down in the middle
export function takeOff(T, c, J, v, own) {
  const P = J.help ? plan(T, J) : (J.plan ||= plan(T, J)), { dx, dz } = P, time = Math.max(0.3, airtime(v, P.slope, P.drop)), e = T.next(J.land, Math.max(0, Math.round(v * time - P.len)));
  const side = (px, pz) => (px - T.x[J.land]) * -dz + (pz - T.z[J.land]) * dx, lat = side(c.x, c.z), room = T.limit[e] * 0.72, mid = Math.max(-room, Math.min(room, side(T.x[e], T.z[e]))), drift = c.vx * -dz + c.vz * dx;
  const want = (Math.max(mid - room, Math.min(mid + room, lat + drift * time)) - lat) / time, most = own ? (J.lip < T.n ? SIDE : 14) : 12, over = drift + Math.max(-most, Math.min(most, want - drift));
  c.vx = dx * v - dz * over; c.vz = dz * v + dx * over; c.vy = v * P.slope; c.air = true; c.aim = Math.atan2(c.vz, c.vx); c.arc = [c.vx, c.vz]; c.leap = J;
}
