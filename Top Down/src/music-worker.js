// Makes the songs away from the main thread, one at a time, as score.js asks for them by name.
// Finished songs are kept in the browser, because every change of track loads the page again.
import { compose, VERSION, SR } from './music.js';

const NAME = 'drift-music', wait = (q) => new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
async function shelf() { try { const q = indexedDB.open(NAME, 1); q.onupgradeneeded = () => q.result.createObjectStore('songs'); return await wait(q); } catch { return null; } } // private browsing: make them each time
const each = (song, f) => { for (const P of Object.values(song.parts)) for (const C of Object.values(P)) C.sides = C.sides.map(f); return song; };

const db = shelf(); let line = Promise.resolve();
async function make(name) {
  const D = await db, store = (mode) => D.transaction('songs', mode).objectStore('songs');
  let kept = null; try { kept = D && (await wait(store('readonly').get(name))); } catch { /* make it again */ }
  let song; if (kept?.version === VERSION) song = each(kept.song, (d) => Float32Array.from(d, (v) => v / 32767)); // 16-bit on the shelf, half the size
  else {
    song = compose(name);
    if (D) try {
      for (const old of await wait(store('readonly').getAllKeys())) { const s = await wait(store('readonly').get(old)); if (s?.version !== VERSION) await wait(store('readwrite').delete(old)); } // songs from before the last change
      await wait(store('readwrite').put({ version: VERSION, song: each({ ...song, parts: Object.fromEntries(Object.entries(song.parts).map(([p, P]) => [p, Object.fromEntries(Object.entries(P).map(([c, C]) => [c, { ...C }]))])) }, (d) => Int16Array.from(d, (v) => Math.round(v * 32767))) }, name));
    } catch { /* no room: make it again next time */ }
  }
  const all = []; each(song, (d) => { all.push(d.buffer); return d; }); postMessage({ name, song, rate: SR }, all);
}
onmessage = ({ data: name }) => { line = line.then(() => make(name)).catch((e) => postMessage({ name, failed: String(e?.message || e) })); };
