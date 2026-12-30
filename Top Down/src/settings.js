// The player's options: saved in the browser and applied as soon as they change.
// The options screen draws OPTIONS and calls change(); main.js listens and applies.
import { STYLES } from './playlist.js';

const KEY = 'drift-settings', VERSION = 2, store = globalThis.localStorage;

// Turns a 1..10 notch into a multiplier from 0.15x (very heavy) to 2x (very quick), with 5 right at 1x.
const SCALES = [0.15, 0.3, 0.5, 0.75, 1, 1.2, 1.4, 1.6, 1.8, 2];
export const scale = (n) => SCALES[Math.max(1, Math.min(10, Math.round(n))) - 1];
export const unscale = (s) => { let best = 1, gap = Infinity; SCALES.forEach((v, i) => { const d = Math.abs(v - s); if (d < gap) { gap = d; best = i + 1; } }); return best; };

export const OPTIONS = [
  { key: 'volume', group: 'Sound', label: 'Volume', type: 'range', min: 0, max: 10, step: 1, start: 8 },
  { key: 'music', group: 'Sound', label: 'Music', type: 'range', min: 0, max: 10, step: 1, start: 6 },
  { key: 'soundtrack', group: 'Sound', label: 'Soundtrack', type: 'choice', choices: STYLES, start: 'mix' }, // the songs are in songs.js
  { key: 'engines', group: 'Sound', label: 'Engines', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'effects', group: 'Sound', label: 'Crashes, crowd and effects', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'callouts', group: 'Sound', label: 'Pickups, menus and signals', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'sensitivity', group: 'Driving', label: 'Steering sensitivity', type: 'range', min: 1, max: 10, step: 1, start: 5 },
  { key: 'help', group: 'Driving', label: 'Steering help', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'autogo', group: 'Driving', label: 'Automatic go', type: 'toggle', start: false },
  { key: 'view', group: 'Screen', label: 'Camera view', type: 'choice', choices: [['wide', 'Wide'], ['close', 'Close'], ['rider', 'Rider'], ['behind', 'Behind']], start: 'wide' }, // how close each one is: view.js
  { key: 'shake', group: 'Screen', label: 'Camera shake', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'graphics', group: 'Screen', label: 'Graphics', type: 'choice', choices: [['auto', 'Auto'], ['ultra', 'Ultra'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], start: 'auto' }, // what each one draws: detail.js
  { key: 'blur', group: 'Screen', label: 'Lens blur', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'fps', group: 'Screen', label: 'Show frame rate', type: 'toggle', start: false },
  { key: 'islandTime', group: 'Explore', label: 'Island time', type: 'choice', choices: [['day', 'Day'], ['sunset', 'Golden hour'], ['night', 'Night'], ['cycle', 'Cycle']], start: 'day' },
  { key: 'islandTraffic', group: 'Explore', label: 'Island traffic', type: 'choice', choices: [['normal', 'Normal'], ['light', 'Light']], start: 'normal' },
  { key: 'vibrate', group: 'Driving', label: 'Vibration', type: 'toggle', touchOnly: true, start: true },
];

const listeners = new Set();
// Anything out of range or of the wrong kind falls back to something sensible.
function tidy(o, v) {
  if (o.type === 'toggle') return typeof v === 'boolean' ? v : o.start;
  if (o.type === 'choice') return o.choices.some(([id]) => id === v) ? v : o.start;
  const n = Number(v); return v === null || v === '' || !Number.isFinite(n) ? o.start : Math.max(o.min, Math.min(o.max, Math.round(n / o.step) * o.step));
}
// Old saves kept ranges as percentages (0..100, sensitivity 50..200). Convert them once to 0..10 / 1..10 notches.
function migrate(saved) {
  if (!saved || typeof saved !== 'object' || saved.v === VERSION) return [saved, false];
  const ranges = OPTIONS.filter((o) => o.type === 'range');
  const legacy = ranges.some((o) => { const n = Number(saved[o.key]); return Number.isFinite(n) && n > o.max && n <= (o.key === 'sensitivity' ? 200 : 100); });
  if (!legacy) return [saved, false];
  const out = { ...saved };
  for (const o of ranges) {
    const raw = saved[o.key], n = Number(raw); if (raw === null || raw === '' || !Number.isFinite(n)) continue;
    if (o.key === 'sensitivity') { if (n >= 50 && n <= 200) out[o.key] = unscale(n / 100); }
    else if (n >= 0 && n <= 100) out[o.key] = Math.round(n / 10);
  }
  return [out, true];
}
function load() {
  let saved = {}; try { saved = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* unreadable: use the defaults */ }
  const [clean, migrated] = migrate(saved);
  const out = Object.fromEntries(OPTIONS.map((o) => [o.key, tidy(o, clean?.[o.key])]));
  if (migrated) try { store?.setItem(KEY, JSON.stringify({ ...out, v: VERSION })); } catch { /* private browsing */ }
  return out;
}

export const settings = load();
export function change(key, value) {
  const o = OPTIONS.find((q) => q.key === key); if (!o) throw new Error(`No setting called ${key}`);
  settings[key] = tidy(o, value);
  try { store?.setItem(KEY, JSON.stringify({ ...settings, v: VERSION })); } catch { /* private browsing: lasts until the page closes */ }
  for (const fn of listeners) fn(key, settings[key]);
}
export function reset() { for (const o of OPTIONS) change(o.key, o.start); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
