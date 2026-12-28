// The player's options: saved in the browser and applied as soon as they change.
// The options screen draws OPTIONS and calls change(); main.js listens and applies.
import { STYLES } from './playlist.js';

const KEY = 'drift-settings', store = globalThis.localStorage;

export const OPTIONS = [
  { key: 'volume', group: 'Sound', label: 'Volume', type: 'range', min: 0, max: 100, step: 5, unit: '%', start: 80 },
  { key: 'music', group: 'Sound', label: 'Music', type: 'range', min: 0, max: 100, step: 5, unit: '%', start: 60 },
  { key: 'soundtrack', group: 'Sound', label: 'Soundtrack', type: 'choice', choices: STYLES, start: 'mix' }, // the songs are in songs.js
  { key: 'engines', group: 'Sound', label: 'Engines', type: 'range', min: 0, max: 100, step: 5, unit: '%', start: 100 },
  { key: 'effects', group: 'Sound', label: 'Crashes, crowd and effects', type: 'range', min: 0, max: 100, step: 5, unit: '%', start: 100 },
  { key: 'callouts', group: 'Sound', label: 'Pickups, menus and signals', type: 'range', min: 0, max: 100, step: 5, unit: '%', start: 100 },
  { key: 'sensitivity', group: 'Driving', label: 'Steering sensitivity', type: 'range', min: 50, max: 200, step: 10, unit: '%', start: 100 },
  { key: 'help', group: 'Driving', label: 'Steering help', type: 'range', min: 0, max: 100, step: 10, unit: '%', start: 100 },
  { key: 'autogo', group: 'Driving', label: 'Automatic go', type: 'toggle', start: false },
  { key: 'view', group: 'Screen', label: 'Camera view', type: 'choice', choices: [['wide', 'Wide'], ['close', 'Close'], ['rider', 'Rider']], start: 'wide' }, // how close each one is: view.js
  { key: 'shake', group: 'Screen', label: 'Camera shake', type: 'range', min: 0, max: 100, step: 10, unit: '%', start: 100 },
  { key: 'graphics', group: 'Screen', label: 'Graphics', type: 'choice', choices: [['auto', 'Auto'], ['ultra', 'Ultra'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], start: 'auto' }, // what each one draws: detail.js
  { key: 'blur', group: 'Screen', label: 'Lens blur', type: 'range', min: 0, max: 100, step: 10, unit: '%', start: 100 },
  { key: 'fps', group: 'Screen', label: 'Show frame rate', type: 'toggle', start: false },
  { key: 'vibrate', group: 'Driving', label: 'Vibration', type: 'toggle', touchOnly: true, start: true },
];

const listeners = new Set();
// Anything out of range or of the wrong kind falls back to something sensible.
function tidy(o, v) {
  if (o.type === 'toggle') return typeof v === 'boolean' ? v : o.start;
  if (o.type === 'choice') return o.choices.some(([id]) => id === v) ? v : o.start;
  const n = Number(v); return v === null || v === '' || !Number.isFinite(n) ? o.start : Math.max(o.min, Math.min(o.max, Math.round(n / o.step) * o.step));
}
function load() { let saved = {}; try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* unreadable: use the defaults */ } return Object.fromEntries(OPTIONS.map((o) => [o.key, tidy(o, saved[o.key])])); }

export const settings = load();
export function change(key, value) {
  const o = OPTIONS.find((q) => q.key === key); if (!o) throw new Error(`No setting called ${key}`);
  settings[key] = tidy(o, value);
  try { store?.setItem(KEY, JSON.stringify(settings)); } catch { /* private browsing: lasts until the page closes */ }
  for (const fn of listeners) fn(key, settings[key]);
}
export function reset() { for (const o of OPTIONS) change(o.key, o.start); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
