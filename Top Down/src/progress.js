// How you have done on each track: your best finish in a single race against each kind of rival
// (see rules.js), and whether you have beaten your time in a time trial. Saved in the browser.
import { RIVALS } from './rules.js';
import { PACE } from './sim.js';

const KEY = 'drift-places';
const good = (p) => Number.isInteger(p) && p >= 1 && p <= 9;

export function loadPlaces(store = globalThis.localStorage) {
  let s = {}; try { s = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* unreadable: start again */ }
  const out = { best: {}, beaten: {} };
  for (const [id, by] of Object.entries(s.best || {})) for (const [who, p] of Object.entries(by || {})) if (good(p)) (out.best[id] ||= {})[who] = p;
  for (const [id, yes] of Object.entries(s.beaten || {})) if (yes === true) out.beaten[id] = true;
  return out;
}
const save = (S, store) => { try { store?.setItem(KEY, JSON.stringify(S)); } catch { /* private browsing: lasts until the page closes */ } };

// Both return true if it is better than before.
export function placed(id, who, place, store = globalThis.localStorage) { const S = loadPlaces(store), old = S.best[id]?.[who]; if (!good(place) || old <= place) return false; (S.best[id] ||= {})[who] = place; save(S, store); return true; }
export function beaten(id, store = globalThis.localStorage) { const S = loadPlaces(store); if (S.beaten[id]) return false; S.beaten[id] = true; save(S, store); return true; }

// There is no time to beat, because the track has changed since: so it has not been beaten either
export function unbeaten(id, store = globalThis.localStorage) { const S = loadPlaces(store); if (!S.beaten[id]) return; delete S.beaten[id]; save(S, store); }

// Lap and race times set on a track say nothing about it once its road has changed, so they are forgotten the first time the game opens with the new one.
// (A time trial looks after its own ghost, see trial.js, but the menu shows its time before the track is loaded.)
// MOVED: became dirt tracks on 28 December 2026, so times from before that go even where nothing was kept yet about the road they were set on
const LAID = 'drift-laid', MOVED = new Set(['island', 'ultra', 'jungle', 'alpine', 'canyon', 'garden', 'dipper', 'treehouse', 'volcano', 'moon', 'breakfast', 'pool']);
export const laid = (M) => { let h = 0; for (const c of JSON.stringify([M.points, M.heights, M.ground, M.routes, ...(M.dirt ? [M.bmx, M.camber, M.mounds] : [])])) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
export function forget(maps, store = globalThis.localStorage) {
  let was = null; try { was = JSON.parse(store.getItem(LAID)); } catch { /* unreadable: start again */ } const now = {}, drop = [];
  for (const m of maps) {
    const id = m.best || m.id, old = was?.[m.id], lay = (now[m.id] = laid(m.data)); if (old ? old === lay : !MOVED.has(m.id)) continue;
    drop.push(id);
  }
  const raw = JSON.stringify(now);
  if (raw !== JSON.stringify(was)) {
    try { store.setItem(LAID, raw); } catch { return; /* no room to persist marker, so don't wipe records repeatedly */ }
    if (store.getItem(LAID) !== raw) return;
  }
  for (const id of drop) for (const k of mine(store)) if (k === `drift-best-${id}` || k === `drift-records-${id}` || k.startsWith(`drift-records-${id}~`) || k === `drift-trial-${id}`) store.removeItem(k);
}

// When the whole race is made faster or slower (PACE in sim.js), times set before are stretched to match, ghosts and all, so each is just as hard to beat as when it was set
const PACED = 'drift-pace', FIRST = 1.3; // FIRST: how fast it ran before this was kept
export function restretch(store = globalThis.localStorage, now = PACE) {
  const was = Number(store.getItem(PACED)) || FIRST, k = was / now, t = (v) => (v > 0 ? v * k : v); if (store.getItem(PACED) === String(now)) return;
  try { store.setItem(PACED, now); } catch { return; /* no room to say it is done, so it would be done again next time */ }
  if (store.getItem(PACED) !== String(now)) return; // store.js swallows QuotaExceededError: verify the marker stuck
  if (k !== 1) for (const key of mine(store)) try {
    const old = store.getItem(key); let out = null;
    if (key.startsWith('drift-best-')) out = String(t(parseFloat(old)));
    else if (key.startsWith('drift-records-')) { const R = JSON.parse(old); for (const e of [R.lap, R.race]) if (e) e.t = t(e.t); if (R.you) { R.you.lap = t(R.you.lap); R.you.race = t(R.you.race); } out = JSON.stringify(R); }
    else if (key.startsWith('drift-trial-')) { const S = JSON.parse(old); S.t = t(S.t); S.rate = (S.rate || 20) / k; out = JSON.stringify(S); } // rate: moments kept a second, see trial.js
    if (out) { store.setItem(key, out); if (store.getItem(key) !== out) store.removeItem(key); }
  } catch { store.removeItem(key); } // unreadable, or no room: better no time than one nobody can beat
}

// Your best finish against these rivals or any tougher ones, or 0
export function finishOf(S, id, who) { const all = RIVALS.slice(RIVALS.findIndex((r) => r.id === who)).map((r) => S.best[id]?.[r.id]).filter(Boolean); return all.length ? Math.min(...all) : 0; }
// Your best finish against anyone, and the toughest rivals you managed it against: { place, who }, or null
export function topOf(S, id) { let top = null; for (const r of RIVALS) { const p = S.best[id]?.[r.id]; if (p && !(top?.place < p)) top = { place: p, who: r }; } return top; }

// Forgets every place, time, ghost and cup, and the jumps and challenges made on the island. Settings, your car and where things sit on screen stay.
const MINE = /^drift-(records-|best-|trial-|cups$|places$|explore$|jobs$|bigair$|shop$|cuts$)/;
const mine = (store) => Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k) => MINE.test(k));
export const anything = (store = globalThis.localStorage) => mine(store).length > 0;
export function clearAll(store = globalThis.localStorage) { for (const k of mine(store)) store.removeItem(k); }
