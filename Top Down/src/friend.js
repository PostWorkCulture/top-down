// Racing a friend: who is in the race, on which track, and starting it on both screens at the same moment.
// The host picks the track and whether the computer joins in. Everything is kept for as long as the tab is open,
// because another track means loading the page again, and then the two find each other again by themselves.
import { Link, newCode, newId, tidy, able, SIZE } from './link.js';
import { RIVALS } from './rules.js';

const KEY = 'drift-friend', HOME = 'https://postworkculture.github.io/top-down/';
export const ISLE = 'explore'; // the open island (explore/): no race there and nothing to start, whoever turns up joins whoever is there
export const BOTS = 4, LEAD = 4000; // LEAD: milliseconds from agreeing to start to the green light
const at = (list, v) => (Number.isInteger(v) && v >= 0 && v < list ? v : 0);

export class Friend {
  // map: the track this page has loaded. maps: ids of all there are. cars: how many to choose from
  constructor({ maps, cars, store = globalThis.sessionStorage, make = (o) => new Link(o), can = able }) {
    Object.assign(this, { maps, cars, store, make, can }); this.ready = false; this.them = null; this.on = {}; this.car = 0; this.laps = () => 3; this.level = () => 'normal'; this.busy = () => false; this.run = 0; this.began = performance.now(); // run: which race this page is in, by its seed. busy: whether you are still driving one
    try { const R = JSON.parse(store?.getItem(KEY)); if (R && tidy(R.code).length === SIZE) this.room = { code: tidy(R.code), host: !!R.host, me: String(R.me), map: maps.includes(R.map) ? R.map : null, bots: !!R.bots, go: !!R.go, score: Array.isArray(R.score) && R.score.length === 2 ? R.score.map((n) => at(1e4, n)) : [0, 0], first: R.first === 1 ? 1 : 0 }; } catch { /* unreadable: no race waiting */ }
  }
  save() { try { if (this.room) this.store?.setItem(KEY, JSON.stringify(this.room)); else this.store?.removeItem(KEY); } catch { /* private browsing: it lasts until the page closes */ } }
  get state() { return !this.room ? 'off' : !this.can() ? 'unable' : this.link?.state || 'looking'; }
  get joined() { return !!(this.link?.open && this.them); }
  get url() { const l = globalThis.location, here = l && l.protocol === 'https:' ? l.origin + l.pathname : HOME; return `${here}?join=${this.room.code}${this.room.map ? `&map=${this.room.map}` : ''}`; }

  host(map) { this.enter({ code: newCode(), host: true, map }); }
  join(code, map = null) { code = tidy(code); if (code.length < SIZE) return false; this.enter({ code, host: false, map: this.maps.includes(map) ? map : null }); return true; }
  enter(R) { this.leave(); this.gone = false; this.room = { me: newId(), bots: false, go: false, score: [0, 0], first: Math.random() < 0.5 ? 1 : 0, ...R }; this.save(); this.connect(); this.changed(); }
  // Picks up where the last page left off
  connect() {
    if (!this.room || this.link || !this.can()) return; const { code, host, me } = this.room; this.began = performance.now(); setTimeout(() => this.changed(), 15100);
    this.link = this.make({ code, host, me, on: { state: () => this.changed(), open: () => { this.say(); this.push(); this.changed(); }, lost: () => { this.them = null; this.parted = this.run; this.on.lost?.(); this.changed(); }, message: (m) => this.hear(m), data: (b) => this.on.data?.(b) } });
  }
  leave() { clearTimeout(this.loadTimer); this.loadTimer = null; if (!this.room) return; this.link?.send({ t: 'bye' }); this.link?.end(); this.link = this.them = this.room = null; this.run = this.parted = 0; this.save(); }
  away() { this.send({ t: 'brb' }); } // just before this page loads again
  changed() { this.on.change?.(); }
  now() { return this.link ? this.link.now() : performance.now(); }
  send(m) { this.link?.send(m); }
  fast(b) { this.link?.fast(b.buffer || b); }

  say() { this.send({ t: 'me', car: this.car, map: this.map, ready: this.ready && !!this.link?.synced, run: this.run, busy: this.busy() }); }
  wear(car) { this.car = car; if (this.room) this.say(); }
  set(o) { if (!this.room?.host) return; if (o.map && o.map !== this.room.map) o = { go: false, ...o }; Object.assign(this.room, o); this.save(); this.push(); this.changed(); }
  // Either of you can ask for another race, but it is the host that starts it
  race() { if (!this.joined || this.them.busy || (this.room.host && this.room.map === ISLE)) return; if (!this.room.host) return this.send({ t: 'again' }); this.room.go = true; this.save(); this.push(); this.changed(); if (this.map !== this.room.map) { const map = this.room.map; clearTimeout(this.loadTimer); this.loadTimer = setTimeout(() => { if (this.room) this.on.load?.(map); }, 200); } }
  // Off to the island, both of you
  roam() { if (!this.joined || this.them.busy || !this.room.host) return; this.set({ map: ISLE, go: true }); if (this.map !== ISLE) { clearTimeout(this.loadTimer); this.loadTimer = setTimeout(() => { if (this.room) this.on.load?.(ISLE); }, 200); } }
  // Out of the race you shared, though you may go on alone: they hear of it as soon as there is a line again
  out() { this.run = 0; this.say(); }
  loaded() { this.ready = true; if (this.room?.map === ISLE && this.map === ISLE) { this.room.go = false; this.save(); } this.say(); this.push(); const R = this.room; if (R && !R.host && R.go && R.map && this.map !== R.map) this.on.load?.(R.map); } // the host chose another track while this one was loading
  // The host: says how things stand, and starts the race once both of you are on the right track
  push() {
    const R = this.room, L = this.link; if (!R?.host || !L?.open) return; const isle = R.map === ISLE; this.send({ t: 'room', map: R.map, bots: R.bots, go: R.go || (isle && this.map === ISLE), score: [R.score[1], R.score[0]] }); if (isle) return; // on the island already: they can come straight away
    if (!R.go || !this.ready || !L.synced || !this.them?.ready || this.them.busy || this.map !== R.map || this.them.map !== R.map) return; R.go = false; this.save();
    const G = { t: 'go', at: L.now() + LEAD, seed: 1 + Math.floor(Math.random() * 4e9), bots: R.bots ? BOTS : 0, cars: [this.car, this.them.car], first: R.first, laps: this.laps(), level: this.level() }; this.send(G); this.run = G.seed; this.parted = 0; this.on.go?.(G);
  }
  hear(m) {
    const R = this.room; if (!R) return;
    if (m.t === 'bye' || m.t === 'brb') { this.gone = m.t === 'bye'; this.on.left?.(); this.link?.drop(); return; } // gone, or loading the page again: either way their car needs a driver
    if (m.t === 'me') { this.gone = false; this.them = { car: at(this.cars, m.car), map: m.map, ready: !!m.ready, busy: !!m.busy }; if (this.parted && m.run !== this.parted) this.on.left?.(); this.parted = 0; this.push(); return this.changed(); } // back after a gap, but no longer in the race
    if (m.t === 'again' && R.host) return this.on.again?.();
    if (m.t === 'e') return this.on.race?.(m); if (R.host) return;
    if (m.t === 'room' && this.maps.includes(m.map)) { R.map = m.map; R.bots = !!m.bots; R.go = !!m.go && !(m.map === ISLE && this.map === ISLE); if (!this.run && Array.isArray(m.score) && m.score.length === 2) R.score = m.score.map((n) => at(1e4, n)); /* you left and came back: they have kept count */ this.save(); this.changed(); if (R.go && this.map !== R.map) this.on.load?.(R.map); }
    if (m.t === 'go' && this.map === R.map && R.map !== ISLE && Number.isFinite(m.at)) { R.go = false; this.save(); this.run = at(2 ** 32, m.seed) || 1; this.parted = 0; this.on.go?.({ at: Math.max(this.now() - LEAD * 3, Math.min(m.at, this.now() + LEAD * 2)), seed: this.run, bots: m.bots === BOTS ? BOTS : 0, cars: [at(this.cars, m.cars?.[0]), at(this.cars, m.cars?.[1])], first: m.first === 1 ? 1 : 0, laps: at(21, m.laps) || 3, level: RIVALS.some((r) => r.id === m.level) ? m.level : 'normal' }); }
  }
  // Whoever lost starts in front next time. was: what was said at first, if their finish has turned up since and says otherwise
  result(won, was = null) { const R = this.room; if (!R) return; if (was !== null) R.score[was ? 0 : 1] = Math.max(0, R.score[was ? 0 : 1] - 1); R.score[won ? 0 : 1]++; R.first = won === R.host ? 1 : 0; this.save(); }
}
