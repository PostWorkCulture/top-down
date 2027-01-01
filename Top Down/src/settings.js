// The player's options: saved in the browser and applied as soon as they change.
// Settings persist across game updates: unknown keys from other versions are preserved, quota-full writes trim only disposable cache,
// and a build-independent IndexedDB backup restores settings if localStorage is cleared.
import { STYLES } from './playlist.js';

const KEY = 'drift-settings', VERSION = 2, DB = 'drift-prefs', BOX = 'kv';
const store = () => globalThis.localStorage;

// Turns a 1..10 notch into a multiplier from 0.05x (ultra-calm) to 1.75x (razor sharp), with default 5 at a smooth 0.38x.
const SCALES = [0.05, 0.1, 0.17, 0.26, 0.38, 0.54, 0.75, 1, 1.35, 1.75];
export const scale = (n) => SCALES[Math.max(1, Math.min(10, Math.round(n))) - 1];
export const unscale = (s) => { let best = 1, gap = Infinity; SCALES.forEach((v, i) => { const d = Math.abs(v - s); if (d < gap) { gap = d; best = i + 1; } }); return best; };

const CAMERAS = [['wide', 'Wide'], ['close', 'Close'], ['rider', 'Rider'], ['behind', 'Behind']];

export const OPTIONS = [
  { key: 'graphics', group: 'Graphics', label: 'Graphics', type: 'choice', choices: [['auto', 'Auto'], ['ultra', 'Ultra'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], start: 'ultra' }, // what each one draws: detail.js
  { key: 'blur', group: 'Graphics', label: 'Lens blur', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'fps', group: 'Graphics', label: 'Show frame rate', type: 'toggle', start: true },
  { key: 'volume', group: 'Sound', label: 'Volume', type: 'range', min: 0, max: 10, step: 1, start: 8 },
  { key: 'music', group: 'Sound', label: 'Music', type: 'range', min: 0, max: 10, step: 1, start: 6 },
  { key: 'soundtrack', group: 'Sound', label: 'Soundtrack', type: 'choice', choices: STYLES, start: 'mix' }, // the songs are in songs.js
  { key: 'engines', group: 'Sound', label: 'Engines', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'effects', group: 'Sound', label: 'Effects & crowd', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'callouts', group: 'Sound', label: 'Menus & pickups', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'sensitivity', group: 'Driving & Sensitivity', label: 'Steering sensitivity', type: 'range', min: 1, max: 10, step: 1, start: 5 },
  { key: 'help', group: 'Driving & Sensitivity', label: 'Steering help', type: 'range', min: 0, max: 10, step: 1, start: 10 },
  { key: 'autogo', group: 'Driving & Sensitivity', label: 'Automatic go', type: 'toggle', start: false },
  { key: 'vibrate', group: 'Driving & Sensitivity', label: 'Vibration', type: 'toggle', touchOnly: true, start: true },
  { key: 'view', group: 'Camera', label: 'Race camera', type: 'choice', choices: CAMERAS, start: 'behind' }, // default for races and time trials
  { key: 'exploreView', group: 'Camera', label: 'Explore camera', type: 'choice', choices: CAMERAS, start: 'wide' }, // default for open world
  { key: 'shake', group: 'Camera', label: 'Camera shake', type: 'range', min: 0, max: 10, step: 1, start: 2 },
  { key: 'islandTime', group: 'Explore', label: 'Island time', type: 'choice', choices: [['day', 'Day'], ['sunset', 'Golden hour'], ['night', 'Night'], ['cycle', 'Cycle']], start: 'day' },
  { key: 'islandTraffic', group: 'Explore', label: 'Island traffic', type: 'choice', choices: [['normal', 'Normal'], ['light', 'Light']], start: 'normal' },
];

const KNOWN = new Set(OPTIONS.map((o) => o.key));
const listeners = new Set();
let extra = {}; // preserves any unknown keys from older/newer game versions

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

// Permanent, build-independent IndexedDB mirror so settings survive even if localStorage is cleared on update
let dbP = null;
const openDB = () => (dbP ||= new Promise((ok, no) => {
  if (!globalThis.indexedDB) { no(new Error('no idb')); return; }
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(BOX)) r.result.createObjectStore(BOX); };
  r.onerror = r.onblocked = () => { dbP = null; no(r.error); };
  r.onsuccess = () => { const d = r.result; d.onversionchange = d.onclose = () => { d.close(); dbP = null; }; ok(d); };
}));
function mirrorSave(data) {
  openDB().then((d) => { d.transaction(BOX, 'readwrite').objectStore(BOX).put(data, KEY); }).catch(() => {});
}
function mirrorLoad() {
  return openDB().then((d) => new Promise((ok, no) => {
    const r = d.transaction(BOX).objectStore(BOX).get(KEY);
    r.onsuccess = () => ok(r.result || null); r.onerror = () => no(r.error);
  })).catch(() => null);
}

// Quota-safe save: verifies the write stuck; if storage is full, frees disposable caches/ghosts and retries
export function persist(obj, S = store()) {
  const payload = JSON.stringify({ ...extra, ...obj, v: VERSION });
  const write = () => { try { S?.setItem(KEY, payload); return S?.getItem(KEY) === payload; } catch { return false; } };
  if (!write() && S && typeof S.removeItem === 'function') {
    const keys = []; for (let i = 0; i < (S.length || 0); i++) { const k = S.key?.(i); if (k) keys.push(k); }
    const disposable = ['drift-sharp', ...keys.filter((k) => k.startsWith('drift-trial-'))];
    for (const k of disposable) { try { S.removeItem(k); } catch {} if (write()) break; }
  }
  mirrorSave({ ...extra, ...obj, v: VERSION });
}

function applyRaw(saved) {
  const [clean, migrated] = migrate(saved);
  extra = {};
  if (clean && typeof clean === 'object') for (const [k, v] of Object.entries(clean)) if (k !== 'v' && !KNOWN.has(k)) extra[k] = v;
  const out = Object.fromEntries(OPTIONS.map((o) => [o.key, tidy(o, clean?.[o.key])]));
  return [out, migrated];
}

function load() {
  const S = store(); let raw = null, saved = null;
  try { raw = S?.getItem(KEY); saved = raw ? JSON.parse(raw) : null; } catch { saved = null; }
  const [out, migrated] = applyRaw(saved || {});
  if (migrated) persist(out, S);
  // If localStorage had nothing saved yet, check permanent IndexedDB backup asynchronously
  if (!raw && globalThis.indexedDB) {
    mirrorLoad().then((bak) => {
      if (!bak || typeof bak !== 'object') return;
      const [restored] = applyRaw(bak);
      let changed = false;
      for (const o of OPTIONS) if (settings[o.key] !== restored[o.key]) { settings[o.key] = restored[o.key]; changed = true; }
      persist(settings, S);
      if (changed) for (const o of OPTIONS) for (const fn of listeners) fn(o.key, settings[o.key]);
    });
  }
  return out;
}

export const settings = load();
export function change(key, value) {
  const o = OPTIONS.find((q) => q.key === key); if (!o) throw new Error(`No setting called ${key}`);
  settings[key] = tidy(o, value);
  persist(settings);
  for (const fn of listeners) fn(key, settings[key]);
}
export function reset() { for (const o of OPTIONS) change(o.key, o.start); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
