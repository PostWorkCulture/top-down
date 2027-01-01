// The helper that keeps the game's files on the phone (public/sw.js), against a pretend network and a pretend store:
// whatever the signal and however full the phone, the game opens, and never as half of one version and half of another.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { offline } from '../src/phone.js';

const HOME = 'https://game.test/top-down/', code = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// A phone: what it has kept, how full it is, and the helper running on it. line: how the signal is, in milliseconds (a hundredth of real ones), or null for none. still: the helper's own clock stands still
function phone({ files }) {
  const P = { kept: new Map(), files, line: 0, room: Infinity, broken: false, asked: [] }, hear = {}, urlOf = (q) => (typeof q === 'string' ? q : q.url);
  const box = {
    match: async (q) => P.kept.get(urlOf(q))?.clone(), keys: async () => [...P.kept.keys()].map((url) => ({ url })), delete: async (q) => P.kept.delete(urlOf(q)),
    put: async (q, r) => { const b = await r.text(); if (P.kept.size >= P.room && !P.kept.has(urlOf(q))) throw new Error('no room'); if (P.room === 0) throw new Error('no room'); P.kept.set(urlOf(q), new Response(b)); },
  };
  const fetch = async (q) => { const url = urlOf(q), { line } = P; P.asked.push(url); await wait(url === HOME ? line ?? 0 : 0); if (line === null) throw new TypeError('no signal'); const f = P.files[url.slice(HOME.length)]; return f === undefined ? new Response('gone', { status: 404 }) : f === 500 ? new Response('broken', { status: 500 }) : new Response(f, url === HOME || url.endsWith('/index.html') ? { headers: { 'content-type': 'text/html; charset=utf-8' } } : undefined); };
  vm.runInNewContext(code, { self: { registration: { scope: HOME }, location: new URL(HOME), addEventListener: (type, f) => { hear[type] = f; }, skipWaiting() {}, clients: { claim() {} } }, caches: { open: async () => { if (P.broken) throw new Error('not allowed'); return box; } }, fetch, Response, URL, Set, Promise, setTimeout: (f, ms) => (P.still ? 0 : setTimeout(f, ms / 100)) });
  P.ask = (path, mode = 'cors') => { let out; hear.fetch({ request: { url: HOME + path, method: 'GET', mode, headers: new Map() }, respondWith: (r) => { out = r; } }); return Promise.resolve(out); };
  P.visit = async () => (await P.ask('', 'navigate')).text(); P.get = async (path) => { const r = await P.ask(path); return r.ok ? r.text() : null; };
  P.tell = async (keep) => { let done; hear.message({ data: { keep }, waitUntil: (p) => { done = p; } }); await done; }; P.has = (path) => P.kept.has(HOME + path); return P;
}
const ONE = { '': 'page one', 'assets/game-1.js': 'game one', 'assets/tune-1.js': 'tune one', 'assets/font.js': 'font', 'icon.png': 'icon' }, TWO = { '': 'page two', 'assets/game-2.js': 'game two', 'assets/font.js': 'font', 'icon.png': 'icon' };
const played = async () => { const P = phone({ files: ONE }); assert.equal(await P.visit(), 'page one'); for (const f of ['assets/game-1.js', 'assets/tune-1.js', 'assets/font.js']) assert.ok(await P.get(f)); await wait(5); return P; };

{ const P = await played(); P.line = null; assert.equal(await P.visit(), 'page one', 'no signal: the copy'); assert.equal(await P.get('assets/game-1.js'), 'game one'); }
{ // the first visit of all: everything was loaded before the helper was there
  const P = phone({ files: ONE }); await P.tell([`${HOME}assets/game-1.js`, `${HOME}assets/tune-1.js`, `${HOME}assets/game-1.js`, `${HOME}icon.png`, `${HOME}assets/missing.js`, 'https://elsewhere.test/x.js', 'blob:123', 5]);
  P.line = null; assert.equal(await P.visit(), 'page one', 'one visit is enough'); assert.equal(await P.get('assets/tune-1.js'), 'tune one'); assert.equal(await P.get('icon.png'), 'icon'); assert.ok(!P.has('assets/missing.js') && P.kept.size === 4, 'and only our own files are kept');
}
{ const P = await played(); P.files = TWO; assert.equal(await P.visit(), 'page two', 'a new version shows at once'); assert.ok(!P.has('assets/game-1.js'), 'and the old files go'); assert.equal(await P.get('assets/game-2.js'), 'game two'); }
{ // a new version, on a signal so slow that you are given the copy
  const P = await played(); P.files = TWO; P.line = 60; assert.equal(await P.visit(), 'page one', 'the copy'); await wait(80); assert.equal(await P.get('assets/game-1.js'), 'game one'); assert.equal(await P.get('assets/tune-1.js'), 'tune one', 'with all of its files, for as long as it is open');
  P.line = 0; assert.equal(await P.visit(), 'page two', 'and the new one next time'); assert.ok(!P.has('assets/tune-1.js'));
}
{ // a line that is always that slow: the new version is not put off for ever
  const P = await played(); P.files = TWO; P.line = 60; assert.equal(await P.visit(), 'page one', 'the copy'); await wait(80); assert.equal(await P.visit(), 'page two', 'the second time it is waited for'); assert.ok(P.kept.size === 1, 'and the note about it is gone, with the old files');
  P.files = { ...TWO, '': 'page three' }; P.line = 400; assert.equal(await P.visit(), 'page two'); await wait(450); P.line = null; P.still = true; assert.equal(await P.visit(), 'page two', 'without any signal: the copy, and at once, not when the helper is done waiting');
}
{ const P = await played(); P.files = TWO; P.room = 0; assert.equal(await P.visit(), 'page two', 'no room to keep anything: it still opens'); assert.equal(await P.get('assets/game-2.js'), 'game two'); }
{ const P = await played(); P.kept.delete(HOME); P.room = 3; P.files = TWO; assert.equal(await P.visit(), 'page two'); assert.ok(P.has(''), 'room only once the old files are gone'); }
{ const P = await played(); P.broken = true; assert.equal(await P.visit(), 'page one', 'a browser that keeps nothing'); assert.equal(await P.get('assets/game-1.js'), 'game one'); assert.equal(await P.get('icon.png'), 'icon'); }
{ const P = await played(); P.files = { ...ONE, '': 500 }; assert.equal(await P.visit(), 'page one', 'the server is out of order: the copy'); }

{ // the page's side of it
  const told = [], S = { controller: null, register: async () => {}, ready: Promise.resolve({ active: { postMessage: (m) => told.push(m) } }) }; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { serviceWorker: S } });
  await offline(true, '/'); assert.ok(told.length === 1 && Array.isArray(told[0].keep), 'told once what has been loaded'); S.controller = {}; await offline(true, '/'); assert.equal(told.length, 1, 'not again: the helper was there from the start'); S.register = async () => { throw new Error('no'); }; await offline(true, '/'); await offline(false, '/');
}
console.log('offline ok');
