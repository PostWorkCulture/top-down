// Which key does what while driving. Every job has one key you can change in Settings. The arrows,
// WASD and the other usual keys go on working as well, unless you give one of them another job.
const KEY = 'drift-keys', store = globalThis.localStorage;

export const JOBS = [ // usual: the first is the one to change
  { id: 'left', name: 'Steer left', usual: ['ArrowLeft', 'a'] }, { id: 'right', name: 'Steer right', usual: ['ArrowRight', 'd'] },
  { id: 'go', name: 'Go', usual: ['ArrowUp', 'w'] }, { id: 'brake', name: 'Brake and reverse', usual: ['ArrowDown', 's'] },
  { id: 'use', name: 'Use pickup, or jump', usual: [' ', 'e'] }, { id: 'view', name: 'Camera view', usual: ['c'] },
  { id: 'spawn', name: 'Set a spawn point', usual: ['q'] }, // while you explore
];
// Keys with a job of their own, and keys that belong to the browser or to Windows
const TAKEN = { Escape: 'pauses the race', p: 'pauses the race', r: 'restarts the race', m: 'turns the sound on and off', f: 'is for full screen', i: 'shows the frame rate' };
const NOT_OURS = /^(F\d+|Control|Alt|AltGraph|Meta|OS|Tab|CapsLock|NumLock|ContextMenu|Dead|Process|Unidentified|PrintScreen|Pause|Insert|Audio.*|Media.*|Browser.*|Launch.*)$/;

export const keyOf = (e) => (!e?.key ? '' : e.key.length === 1 ? e.key.toLowerCase() : e.key);
export const keyName = (k) => ({ ' ': 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Backspace: 'Bksp', Delete: 'Del', PageUp: 'PgUp', PageDown: 'PgDn' })[k] || (k.length === 1 ? k.toUpperCase() : k);

const usual = () => Object.fromEntries(JOBS.map((j) => [j.id, j.usual[0]]));
const why = (k) => (TAKEN[k] ? `${keyName(k)} ${TAKEN[k]}. Try another key.` : !k || NOT_OURS.test(k) ? 'That key cannot be used. Try another one.' : null);
function load() {
  let s = {}; try { s = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* unreadable: use the usual keys */ }
  const out = usual(); for (const j of JOBS) if (typeof s[j.id] === 'string' && !why(s[j.id])) out[j.id] = s[j.id];
  for (const [id, spare] of [['view', ['c', 'v', 'b', 'n', 'x', 'z']], ['spawn', ['q', 't', 'g', 'h', 'y', 'u', 'j']]]) if (typeof s[id] !== 'string') out[id] = spare.find((k) => !JOBS.some((j) => j.id !== id && out[j.id] === k)); // keys chosen before there was a camera key, or this one: it takes one that is free
  return new Set(Object.values(out)).size === JOBS.length ? out : usual(); // two jobs on one key: start again
}
export const chosen = load();
let map = {};
function settle() { map = {}; for (const j of JOBS) for (const k of j.usual) map[k] = j.id; for (const j of JOBS) map[chosen[j.id]] = j.id; }
settle();
const save = () => { settle(); try { store?.setItem(KEY, JSON.stringify(chosen)); } catch { /* private browsing: lasts until the page closes */ } };

export const jobOf = (k) => (Object.hasOwn(map, k) ? map[k] : undefined);
export const changed = () => JOBS.some((j) => chosen[j.id] !== j.usual[0]);
export function resetKeys() { Object.assign(chosen, usual()); save(); }
// Gives a job another key. If that key was busy with another job, the two swap. Returns what is wrong with it, or null.
export function bind(id, k) { const no = why(k); if (no) return no; const other = JOBS.find((j) => j.id !== id && chosen[j.id] === k); if (other) chosen[other.id] = chosen[id]; chosen[id] = k; save(); return null; }
