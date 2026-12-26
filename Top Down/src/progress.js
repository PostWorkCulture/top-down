// How you have done on each track: your best finish in a single race against each kind of rival
// (see rules.js), and whether you have beaten your time in a time trial. Saved in the browser.
import { RIVALS } from './rules.js';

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

// Your best finish against these rivals or any tougher ones, or 0
export function finishOf(S, id, who) { const all = RIVALS.slice(RIVALS.findIndex((r) => r.id === who)).map((r) => S.best[id]?.[r.id]).filter(Boolean); return all.length ? Math.min(...all) : 0; }
// Your best finish against anyone, and the toughest rivals you managed it against: { place, who }, or null
export function topOf(S, id) { let top = null; for (const r of RIVALS) { const p = S.best[id]?.[r.id]; if (p && !(top?.place < p)) top = { place: p, who: r }; } return top; }

// Forgets every place, time, ghost and cup. Settings, your car and where things sit on screen stay.
const MINE = /^drift-(records-|best-|trial-|cups$|places$)/;
const mine = (store) => Array.from({ length: store.length }, (_, i) => store.key(i)).filter((k) => MINE.test(k));
export const anything = (store = globalThis.localStorage) => mine(store).length > 0;
export function clearAll(store = globalThis.localStorage) { for (const k of mine(store)) store.removeItem(k); }
