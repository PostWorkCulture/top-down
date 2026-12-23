// Tunnels and anything else that follows the road, for every scene.
import { Color } from 'three';
import { shape as S, range, grid } from './shapes.js';

const mix = (a, b, t) => a + (b - a) * t;

// A point s samples along the road, lat to the right of it and h above it. yaw turns a model to face along it.
export const along = (T, s, lat, h) => { const n = T.n, i = ((Math.floor(s) % n) + n) % n, j = (i + 1) % n, f = s - Math.floor(s), m = (k) => mix(T[k][i], T[k][j], f); return [m('x') + m('nx') * lat, m('y') + h, m('z') + m('nz') * lat]; };
export const yaw = (T, s) => { const i = Math.round(s) % T.n; return -Math.atan2(T.tz[i], T.tx[i]); };
export const stand = (T, s, lat, h, geo, look, rx = 0, ry = 0, rz = 0) => S(geo, look, ...along(T, s, lat, h), rx, yaw(T, s) + ry, rz);

// A thick arched tunnel in one piece: inner and outer outlines are lists of [lat, height],
// lining: a different colour inside. pos(s, lat, h) puts a point in the world, puff(s, k, f) pushes it out from the middle.
export function arch(pos, s0, s1, step, IN, OUT, puff, look, lip = 4, lining = null) {
  const rows = [], N = Math.max(2, Math.round((s1 - s0) / step)), at = (r) => s0 + ((s1 - s0) * r) / N;
  for (let r = N; r >= 0; r -= 2) rows.push([at(r), 0]); for (let k = 1; k < lip; k++) rows.push([s0, k / lip]); for (let r = 0; r <= N; r++) rows.push([at(r), 1]); for (let k = lip - 1; k >= 0; k--) rows.push([s1, k / lip]); rows.push([at(N - (N % 2 ? 1 : 2)), 0]);
  const cols = OUT.length, geo = grid(rows.length, cols, (r, k) => { const [s, f] = rows[r], a = IN[k], b = OUT[k], q = puff ? puff(s, k / (cols - 1), f) : 0, o = mix(a[0], b[0], f), h = mix(a[1], b[1], f), l = Math.hypot(o, h) || 1; return pos(s + (f > 0 && f < 1 ? Math.sin(f * Math.PI) * (s === s0 ? -1 : 1) * 0.8 : 0), o + (o / l) * q, h + (Math.max(0, h) / l) * q); });
  // Face outwards whichever way the outline was drawn
  const nr = geo.attributes.normal, mid = (Math.floor(N / 2) + 1 + lip + (N >> 1)) * cols + (cols >> 1); if (nr.getY(Math.min(nr.count - 1, mid)) < 0) { const I = geo.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } geo.computeVertexNormals(); }
  S(geo, look); if (lining !== null) { const C = geo.attributes.color, k = new Color(lining), inner = (Math.floor(N / 2) + 1) * cols; for (let i = 0; i < C.count; i++) if (i < inner || i >= C.count - cols) C.setXYZ(i, k.r, k.g, k.b); }
  return geo;
}
export const vault = (n, w, h, base = 0, square = 1) => range(n, (k) => { const a = Math.PI - (k / (n - 1)) * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** square * w, base + s ** square * h]; });
