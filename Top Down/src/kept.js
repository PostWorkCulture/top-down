// Things that take a while to work out and always come out the same, such as the cars' pictures for the menus: kept in
// the browser's own database, so only the first visit has to wait for them. A new version of the game starts afresh.
// If the browser will not keep anything (private browsing, no room) they are simply worked out again.
const NAME = 'drift-kept', STORE = 'things', BUILD = import.meta.env?.DEV ? null : `${import.meta.url}`.split('/').pop(); // the file's name changes with every version
const asked = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export const shelf = { ground: null, made: null }; // the lie of the land, from an earlier visit, and as terrain.js has just worked it out: main.js fetches one and keeps the other
let db = null;
const open = () => (db ||= new Promise((ok, no) => {
  if (!BUILD || !globalThis.indexedDB) { no(new Error('nothing is kept')); return; }
  let done = false, timer = null;
  const fail = (err) => { if (done) return; done = true; clearTimeout(timer); db = null; no(err); };
  const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onerror = r.onblocked = () => fail(r.error);
  r.onsuccess = () => { if (done) { r.result.close(); return; } done = true; clearTimeout(timer); const d = r.result; d.onversionchange = d.onclose = () => { d.close(); db = null; }; ok(d); };
  let n = 0; const wait = () => { if (done) return; if (++n > 20) fail(new Error('too slow')); else timer = setTimeout(wait, 100); }; wait(); // twenty turns of the page, not two seconds: while a track is put together a whole second can go by in one turn
}));
// What was kept under a name, or null
export async function kept(name) { try { const d = await open(), v = await asked(d.transaction(STORE).objectStore(STORE).get(name)); return v?.build === BUILD ? v.value : null; } catch { return null; } }
export async function keep(name, value) { try { const d = await open(); await asked(d.transaction(STORE, 'readwrite').objectStore(STORE).put({ build: BUILD, value }, name)); } catch { /* worked out again next time */ } }