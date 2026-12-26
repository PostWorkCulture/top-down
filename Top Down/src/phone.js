// Things only a phone needs: a screen that stays on while you race, and a game that opens fast and without a signal.

// wanted(): should the screen stay on just now? The browser lets go by itself whenever you leave the page.
export class Awake {
  constructor(wanted) { this.wanted = wanted; this.lock = null; this.busy = false; this.next = 0; }
  update(now = performance.now()) {
    const want = this.wanted() && !document.hidden, has = !!this.lock && !this.lock.released; if (want === has || this.busy || now < this.next || !navigator.wakeLock) return;
    this.busy = true; this.next = now + 5000; // a phone low on battery says no: ask again now and then, not every frame
    (want ? navigator.wakeLock.request('screen').then((l) => { this.lock = l; }) : this.lock.release().then(() => { this.lock = null; this.next = 0; })).catch(() => {}).finally(() => { this.busy = false; });
  }
}

// May the page load itself again after losing its graphics? Not a third time within two minutes: something is wrong that loading will not mend.
export function again(store = sessionStorage, now = Date.now()) {
  const was = (store.getItem('drift-lost') || '').split(' ').map(Number).filter((t) => t && now - t < 120000); if (was.length >= 2) return false;
  store.setItem('drift-lost', [...was, now].join(' ')); return true;
}

// Files already fetched are kept on the phone (public/sw.js), so the next visit is quick and tracks you have played work without a signal.
// The very first visit loads everything before that helper is there, so it is told afterwards what came.
export async function offline(prod = import.meta.env?.PROD, base = import.meta.env?.BASE_URL) {
  const { serviceWorker: S } = navigator; if (!prod || !S) return; const first = !S.controller;
  try { await S.register(`${base}sw.js`); if (first) (await S.ready).active?.postMessage({ keep: performance.getEntriesByType('resource').map((q) => q.name) }); } catch { /* private browsing: it is only quicker next time */ }
}
