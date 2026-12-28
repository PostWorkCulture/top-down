// The ways in to the short cuts are hidden. The bank of the road carries on across the opening, but there it is only loose earth, and where the
// short cut starts on the ground, grass, leaves, snow or dust lies over the first of it. Ride into it and it bursts: nothing here is solid and nothing
// slows you down. A few seconds later it has closed again. The ways back out are left open, which is the clue that there is a way in.
// In a map file, on a side road:  veil: { kind, long, c }
//   kind   grass, leaves, autumn, snow, brush, dust, crumbs, chalk or light: what it is made of and the sound it makes
//   long   how far along the short cut it lies, measured from the edge of the road. 0, or left out: only the bank
//   c      [dark, light], red green and blue from 0 to 1, for snow, to match the ground there
// Pure logic, no drawing: veil-view.js draws it. The short cuts you have found are remembered here too, for the maps.
import { locate } from './track.js';

export const VEIL = { reach: 2.1, tall: 2.4, back: 5.5, clear: 15 }; // how close and how low a bike has to be to burst it, how many seconds until it closes, and how far away everybody has to be by then
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const STEP = { grass: 1.15, leaves: 1.5, autumn: 1.35, brush: 1.75, snow: 2.1 }; // how far apart the clumps are. Of the rest only the bank is drawn: where the ground itself is bare, plain ground hides best (terrain.js)

// What hides one way in: rows, the places along the bank that close it, and spots, every clump that lies behind: { x, y, z, s: size, i, off: is it beside the short cut }. Null where it is not hidden
export function veilOf(T, B) {
  const V = T.map.routes?.[B.was ?? B.id]?.veil; if (!V) return null;
  const { n } = T, side = B.side, bit = side < 0 ? 1 : 2, at = (k) => (B.from + k + n) % n, spots = []; let a = -1, e = -1;
  for (let k = -4; k < 80; k++) if (T.cut[at(k)] & bit) { if (a < 0) a = k; e = k; }
  const walled = (i) => !T.gap[i] && !T.wild[i] && !((T.free[i] | T.drop[i]) & bit) && T.edge[i] === 'wall', bank = a >= 0 && walled(at(a - 7));
  const rows = []; if (bank) for (let k = a - 8; k <= e + 8; k++) { const i = at(k); if (T.gap[i] || T.wild[i]) { if (k < a + 3) { rows.length = 0; continue; } break; } const o = (11.4 + T.wide[i]) * side; rows.push({ x: T.x[i] + T.nx[i] * o, y: T.y[i], z: T.z[i] + T.nz[i] * o, i }); } // the bank of the road, carried on
  const long = STEP[V.kind] ? V.long || 0 : 0, step = STEP[V.kind]; let first = -1;
  if (long) for (let k = 0, row = 0; k < B.len * 0.45; k += step / T.step, row++) { // and what lies over the first of the short cut
    const i = B.start + Math.round(k), wide = T.limit[i] + (V.kind === 'grass' ? 6 : 2.4); let m = locate(T, T.x[i], T.z[i], at(Math.min(Math.round(k), B.span)), 30); if (m >= n) m = at(Math.round(k));
    const past = (x, z) => ((x - T.x[m]) * T.nx[m] + (z - T.z[m]) * T.nz[m]) * side - (T.wild[m] ? 5 : T.limit[m]) - (bank ? 2.7 : 0.5); // on open ground there is no edge to start from
    if (first < 0) { if (past(T.x[i], T.z[i]) < -T.limit[i]) continue; first = k; } if ((k - first) * T.step > long + 8) break; let lip = false; for (let q = 0; q < 14; q++) lip ||= T.gap[Math.min(B.start + B.len - 1, i + q)] > 0; if (lip) break;
    for (let l = -wide + (row % 2) * step * 0.5; l <= wide; l += step) {
      const h = hash(i, l * 7.3), lat = l + (hash(i, l) - 0.5) * step * 0.6, on = (hash(l, i) - 0.5) * step * 0.6, x = T.x[i] + T.nx[i] * lat + T.tx[i] * on, z = T.z[i] + T.nz[i] * lat + T.tz[i] * on, over = Math.abs(lat) - T.limit[i], end = ((k - first) * T.step - long) / 8;
      if (past(x, z) < 0 || (over > 0.6 && h > (V.kind === 'grass' ? 0.9 : 0.62 - over * 0.12)) || (end > 0 && h > 1 - end)) continue; spots.push({ x, y: T.high(i, Math.max(-T.limit[i], Math.min(T.limit[i], lat))), z, s: 0.8 + hash(h * 91, l) * 0.45, i, off: over > 0.6 });
    }
  }
  return spots.length || rows.length ? { id: B.id, side, kind: V.kind || 'dust', c: V.c, rows, spots } : null;
}

// Short cuts you have ridden: they are drawn on the maps from then on
const KEY = 'drift-cuts', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const hidden = (map) => (map.routes || []).some((R) => R.veil), foundOn = (id) => read()[id] || [];
export function find(id, k) { const all = read(), mine = all[id] || []; if (mine.includes(k)) return false; all[id] = [...mine, k]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private browsing */ } return true; }
