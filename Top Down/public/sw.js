// Keeps the game's files on the phone or computer. The page itself always comes from the network when there is one, so
// a new version shows at once. Everything under assets/ has a name that changes whenever it does, so a copy never goes stale.
const KEPT = 'top-down', page = new URL('./', self.registration.scope).href, WAIT = 4000;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function open(request) {
  const box = await caches.open(KEPT), old = await box.match(page);
  const fresh = fetch(request).then(async (r) => {
    if (!r.ok) return r; const text = await r.clone().text();
    if (!old || (await old.clone().text()) !== text) { for (const k of await box.keys()) if (k.url.includes('/assets/')) await box.delete(k); await box.put(page, new Response(text, { headers: { 'content-type': 'text/html; charset=utf-8' } })); } // a new version: the old one's files go
    return r;
  });
  if (!old) return fresh;
  return Promise.race([fresh.catch(() => old.clone()), new Promise((r) => setTimeout(() => r(old.clone()), WAIT))]); // no signal, or hardly any: the copy
}
async function file(request) {
  const box = await caches.open(KEPT), had = await box.match(request); if (had) return had;
  const r = await fetch(request); if (r.status === 200) box.put(request, r.clone()).catch(() => {}); return r;
}
async function other(request) { try { const r = await fetch(request); if (r.status === 200) (await caches.open(KEPT)).put(request, r.clone()).catch(() => {}); return r; } catch (e) { const had = await (await caches.open(KEPT)).match(request); if (had) return had; throw e; } }

self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url); if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;
  if (request.mode === 'navigate') { if (url.origin + url.pathname === page || url.pathname.endsWith('/index.html')) e.respondWith(open(request)); return; }
  if (url.href.startsWith(page)) e.respondWith(url.pathname.includes('/assets/') ? file(request) : other(request));
});
