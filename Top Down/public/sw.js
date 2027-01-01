// Keeps the game's files on the phone or computer. The page itself always comes from the network when there is one, so
// a new version shows at once. Everything under assets/ has a name that changes whenever it does, so a copy never goes stale.
// Whatever goes wrong in here, such as a phone with no room left, the game must still open: every way in ends at the network.
const KEPT = 'top-down', page = new URL('./', self.registration.scope).href, WAIT = 4000, LATE = `${page}?late`; // LATE: a note that a new version came too late last time
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const isFile = (url) => url.startsWith(page) && url.includes('/assets/');
// A new version: its page is kept and the old one's files go. In that order, unless there is only room the other way round.
async function renew(box, text) {
  const put = () => box.put(page, new Response(text, { headers: { 'content-type': 'text/html; charset=utf-8' } })), clear = async () => { for (const k of await box.keys()) if (isFile(k.url)) await box.delete(k); };
  try { await put(); } catch { await clear(); return put(); } return clear();
}
const isHtml = (r) => r.ok && (r.headers.get('content-type') || '').includes('text/html');
async function open(request, e) {
  const box = await caches.open(KEPT), old = await box.match(page); let shown = ''; // which one you are getting. The copy still needs its files, so once it is the copy they stay, and the new version waits for next time
  if (!old) { const r = await fetch(request); if (isHtml(r)) await renew(box, await r.clone().text()).catch(() => {}); return r; }
  const slow = !!(await box.match(LATE)), fresh = fetch(request).then(async (r) => {
    if (!isHtml(r)) return old.clone(); const text = await r.clone().text(); const same = (await old.clone().text()) === text; if (shown) { if (!same) await box.put(LATE, new Response('')).catch(() => {}); return r; } shown = 'new'; if (slow) await box.delete(LATE).catch(() => {});
    if (!same) await renew(box, text).catch(() => {}); return r;
  }).catch(() => old.clone()); e.waitUntil?.(fresh);
  return Promise.race([fresh, new Promise((say) => setTimeout(() => { if (!shown) { shown = 'copy'; say(old.clone()); } }, slow ? WAIT * 3 : WAIT))]); // no signal, or hardly any: the copy. With a new version known to be waiting it gets longer to come, or a line that is always slow would never see it
}
const near = { ignoreVary: true };
async function file(request) {
  const box = await caches.open(KEPT), had = await box.match(request, near); if (had) return had;
  const r = await fetch(request); if (r.status === 200) box.put(request, r.clone()).catch(() => {}); return r;
}
async function other(request, e) { try { const r = await fetch(request); if (r.status === 200) { const copy = r.clone(); e.waitUntil?.(caches.open(KEPT).then((box) => box.put(request, copy)).catch(() => {})); } return r; } catch (err) { const had = await (await caches.open(KEPT)).match(request, near); if (had) return had; throw err; } }

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url); if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;
  if (request.mode === 'navigate') { if (url.origin + url.pathname === page || url.pathname.endsWith('/index.html')) e.respondWith(open(request, e).catch(() => fetch(request))); return; }
  if (url.href.startsWith(page)) e.respondWith(isFile(url.href) ? file(request).catch(() => fetch(request)) : other(request, e));
});

// The first visit loads the game before any of this is running. Once it is, the page says which files came (offline() in src/phone.js),
// and they are kept from here, so that one visit is enough to play without a signal.
async function keep(list) {
  const box = await caches.open(KEPT); if (!(await box.match(page))) { const r = await fetch(page); if (!isHtml(r)) return; await renew(box, await r.text()); }
  for (const url of new Set(list)) if (typeof url === 'string' && url.startsWith(page) && !url.includes('?') && !url.endsWith('/sw.js') && !(await box.match(url, near))) { try { const r = await fetch(url); if (r.status === 200) await box.put(url, r); } catch { /* skip one broken asset so the rest still cache */ } }
}
self.addEventListener('message', (e) => { if (Array.isArray(e.data?.keep)) e.waitUntil(keep(e.data.keep).catch(() => {})); });
