// What you choose for a single race: how good the rivals are and how many laps. The tournament
// has its own, see tournament.js. Saved in the browser.
const KEY = 'drift-race', store = globalThis.localStorage;

// level: how they race and where you start, the same as for a cup. See Race.reset in sim.js.
export const LEARN = 3; // races before the key reminders stop showing
export const RIVALS = [
  { id: 'relaxed', name: 'Relaxed', level: { pace: 0.88, slot: 2, lead: 3, rivals: { lag: 0.1, chase: 0, eager: 4 } } },
  { id: 'normal', name: 'Normal', level: {} },
  { id: 'ruthless', name: 'Ruthless', level: { pace: 1.05, slot: 5, lead: 1, rivals: { lag: 0.03, chase: 0.08, eager: 0.5 } } },
];
export const LAPS = [1, 2, 3, 4, 5, 7, 10];

function load() {
  let s = {}; try { s = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* unreadable: use the usual race */ }
  return { rivals: RIVALS.some((r) => r.id === s.rivals) ? s.rivals : 'normal', laps: LAPS.includes(s.laps) ? s.laps : 0 }; // laps 0: as many as the track usually has
}
export const rules = load();
const save = () => { try { store?.setItem(KEY, JSON.stringify(rules)); } catch { /* private browsing: lasts until the page closes */ } };
const step = (list, at, d) => list[(at + d + list.length) % list.length];

export const rivals = () => RIVALS.find((r) => r.id === rules.rivals);
export const lapsOn = (usual) => rules.laps || usual;
export const oddLaps = (usual) => (rules.laps && rules.laps !== usual ? rules.laps : 0); // 0 for the usual length, which is how records.js wants it
export function nextRivals(d = 1) { rules.rivals = step(RIVALS, RIVALS.indexOf(rivals()), d).id; save(); }
// Choosing what the track has anyway goes back to following each track.
export function nextLaps(usual, d = 1) { const all = [...new Set([...LAPS, usual])].sort((a, b) => a - b), n = step(all, all.indexOf(lapsOn(usual)), d); rules.laps = n === usual ? 0 : n; save(); }
