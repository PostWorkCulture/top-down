// Writes out the songs away from the main thread. The menu one first: it is wanted first.
// Finished songs are kept in the browser, because every change of track loads the page again.
import { compose, SONGS, VERSION } from './music.js';
import { RATE } from './synth.js';

const NAME = 'drift-music', wait = (q) => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
async function shelf() { try { const q = indexedDB.open(NAME, 1); q.onupgradeneeded = () => q.result.createObjectStore('songs'); return await wait(q); } catch { return null; } } // private browsing: make them each time

onmessage = async () => {
  const db = await shelf(), store = (mode) => db.transaction('songs', mode).objectStore('songs');
  for (const name in SONGS) {
    let kept = null; try { kept = db && (await wait(store('readonly').get(name))); } catch { /* make it again */ }
    const layers = kept?.version === VERSION ? kept.layers : compose(name); // 16-bit on the shelf, half the size
    if (layers === kept?.layers) for (const k in layers) layers[k] = layers[k].map((d) => Float32Array.from(d, (v) => v / 32767));
    else if (db) try { await wait(store('readwrite').put({ version: VERSION, layers: Object.fromEntries(Object.entries(layers).map(([k, sides]) => [k, sides.map((d) => Int16Array.from(d, (v) => Math.round(v * 32767)))])) }, name)); } catch { /* no room: make it again next time */ }
    postMessage({ name, layers, rate: RATE }, Object.values(layers).flat().map((d) => d.buffer));
  }
  postMessage({ done: true });
};
