// Finds a friend's browser and keeps a direct line open to it (WebRTC), so a race needs no server of its own.
// Two browsers cannot find each other unaided. They leave each other a few short notes on free public message
// services, under a name made from the race code, and once the direct line is up those are hung up again.
// Anybody can read those services, so all a note shows is a public key: the rest is encrypted, and only the
// two browsers can work out the key.
export const VERSION = 49; // raise it when the messages change, or the tracks do, or the rules of the race (how cars hit walls and each other, say), so an old page does not race a new one
export const SIZE = 5, LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so no code spells anything
const MEET = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt']; // two, in case one is down
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const KNOCK = 1500, TRY = 15000, SILENT = 6000; // milliseconds: between knocks, for one attempt, and without a word before the line counts as dead

const bytes = (n) => crypto.getRandomValues(new Uint8Array(n)), hex = (b) => [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), text = new TextEncoder(), words = new TextDecoder();
export const newId = () => hex(bytes(8));
export const newCode = () => { let s = ''; while (s.length < SIZE) for (const v of bytes(8)) if (v < 240 && s.length < SIZE) s += LETTERS[v % LETTERS.length]; return s; };
// What somebody typed, or had in a link, as a code. Shorter than SIZE if it is not one.
export const tidy = (s) => [...String(s || '').toUpperCase()].filter((c) => LETTERS.includes(c)).slice(0, SIZE).join('');
export const able = () => !!(globalThis.crypto?.subtle && globalThis.RTCPeerConnection && globalThis.WebSocket);

/* ---------- The message services: just enough MQTT to leave a note and read one ---------- */
const str = (s) => { const b = text.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
export const packet = (type, body) => { const len = []; let n = body.length; do { len.push((n & 127) | (n > 127 ? 128 : 0)); n >>= 7; } while (n); return Uint8Array.from([type, ...len, ...body]); };
// Takes whole packets off the front of what has arrived: [[type, body], ...] and what is left over
export function unpack(b) {
  const out = []; let at = 0;
  for (;;) { let n = 0, k = 0, i = at + 1, c = 128; while (i < b.length && k < 4 && c & 128) { c = b[i++]; n |= (c & 127) << (7 * k++); } if (c & 128 || i + n > b.length) return [out, b.slice(at)]; out.push([b[at], b.slice(i, i + n)]); at = i + n; }
}
class Meeting {
  constructor(url, topic, hear, ready) {
    this.topic = topic; this.up = this.gone = false; let left = new Uint8Array(0), ws;
    try { ws = this.ws = new WebSocket(url, 'mqtt'); } catch { this.gone = true; return; }
    ws.binaryType = 'arraybuffer';
    this.wait = setTimeout(() => { if (!this.up && !this.gone) this.close(); }, 10000);
    ws.onopen = () => { if (ws.readyState === 1) ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str(`td${newId()}`)])); };
    ws.onmessage = (e) => {
      const add = new Uint8Array(e.data), all = new Uint8Array(left.length + add.length); all.set(left); all.set(add, left.length); let list; [list, left] = unpack(all);
      for (const [type, body] of list) {
        if (type >> 4 === 2 && ws.readyState === 1) ws.send(packet(0x82, [0, 1, ...str(topic), 0])); // let in: ask for this race's notes
        if (type >> 4 === 9) { clearTimeout(this.wait); this.up = true; ready(); }
        if (type >> 4 === 3) hear(words.decode(body.slice(2 + ((body[0] << 8) | body[1]))));
      }
    };
    ws.onclose = ws.onerror = () => { this.up = false; this.gone = true; clearInterval(this.beat); clearTimeout(this.wait); };
    this.beat = setInterval(() => { if (this.up && ws.readyState === 1) ws.send(packet(0xc0, [])); }, 25000);
  }
  say(s) { if (this.up && this.ws?.readyState === 1) this.ws.send(packet(0x30, [...str(this.topic), ...text.encode(s)])); }
  close() { this.gone = true; this.up = false; clearInterval(this.beat); clearTimeout(this.wait); try { this.ws?.close(); } catch { /* never opened */ } }
}

/* ---------- The line itself ---------- */
export class Link {
  // on: { state(name), open(), lost(), message(obj), data(buffer) }. meet, rtc: stand-ins for tests
  // state: 'looking', 'found', 'open', 'blocked' (found each other, but no direct line), 'offline', 'old' (different versions)
  constructor({ code, host, me, on, rtc = globalThis.RTCPeerConnection, meet = (...a) => MEET.map((url) => new Meeting(url, ...a)) }) {
    Object.assign(this, { code, host, me, on, rtc, meet }); this.state = ''; this.open = this.over = false; this.offset = 0; this.pings = []; this.heard = new Set(); this.places = []; this.fails = 0; this.start().catch(() => {});
  }
  tell(s) { if (this.state !== s) { this.state = s; this.on.state?.(s); } }
  async start() {
    this.tell('looking');
    this.keys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']); this.card = b64(await crypto.subtle.exportKey('raw', this.keys.publicKey));
    this.topic = `top-down/${hex(new Uint8Array(await crypto.subtle.digest('SHA-256', text.encode(`top-down race ${this.code}`))).slice(0, 12))}`; if (this.over) return;
    this.search(); this.clock = setInterval(() => this.tick(), 500);
    this.back = () => { if (!document.hidden && !this.open && !this.pc) this.search(); }; globalThis.document?.addEventListener('visibilitychange', this.back); // a phone cuts everything off while you are in another app, sending the invite
  }
  search() { this.since = performance.now(); this.met = false; this.hang(); this.places = this.meet(this.topic, (s) => this.hear(s), () => { this.met = true; this.knock(); }); }
  hang() { for (const p of this.places) p.close(); this.places = []; }
  // Every half second
  tick() {
    const now = performance.now();
    if (this.open) { if (now - this.last > SILENT) return this.drop(); if (now - (this.pinged || 0) > 450) this.ping(); return; }
    if (this.places.length && this.places.every((p) => p.gone) && now - this.since > 4000) { if (!this.met) this.tell('offline'); return this.search(); }
    if (now - this.since > 9000 && !this.places.some((p) => p.up)) this.tell('offline');
    if (!this.host && !this.pc && now - (this.knocked || 0) > (now - this.since > 90000 ? 8000 : KNOCK)) this.knock(); // whoever joins does the knocking; the host only listens
  }
  put(m) { const s = JSON.stringify({ v: VERSION, f: this.me, h: +this.host, k: this.card, n: newId(), ...m }); for (const p of this.places) p.say(s); }
  knock() { if (this.state === 'offline') this.tell('looking'); this.knocked = performance.now(); this.put({}); }
  // The key only this pair can work out: from my private half, their public half and the code
  async secret(card) {
    if (this.with === card && this.key) return this.key;
    const them = await crypto.subtle.importKey('raw', un64(card), { name: 'ECDH', namedCurve: 'P-256' }, false, []), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: them }, this.keys.privateKey, 256);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: text.encode(this.code), info: text.encode('top-down') }, await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async seal(o, peer = this.peer, key = this.key) { const i = bytes(12), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: i }, key, text.encode(JSON.stringify(o))); this.put({ to: peer, i: b64(i), d: b64(d) }); }
  async hear(s) {
    let m; try { m = JSON.parse(s); } catch { return; }
    if (this.over || this.open || !m || typeof m.f !== 'string' || m.f === this.me || m.h === +this.host || typeof m.k !== 'string' || (m.to && m.to !== this.me) || this.heard.has(m.n)) return; this.heard.add(m.n);
    if (m.v !== VERSION) { if (!this.pc && !this.peer) this.tell('old'); return; }
    if (this.peer && this.pc && (m.f !== this.peer || (this.with && m.k !== this.with))) return; // busy with somebody already
    try {
      const key = await this.secret(m.k);
      if (this.over || this.open || (this.peer && this.pc && (m.f !== this.peer || (this.with && m.k !== this.with)))) return;
      if (!m.d) {
        const fresh = this.with !== m.k || this.peer !== m.f; this.with = m.k; this.key = key; this.peer = m.f;
        if (this.state !== 'blocked') this.tell('found');
        if (fresh) this.put({ to: m.f }); if (this.host && (fresh || !this.pc)) this.offer(m.f, key).catch(() => {}); return;
      }
      const o = JSON.parse(words.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(m.i) }, key, un64(m.d))));
      if (this.over || this.open || (this.peer && this.pc && (m.f !== this.peer || (this.with && m.k !== this.with)))) return;
      this.with = m.k; this.key = key; this.peer = m.f; if (this.state !== 'blocked') this.tell('found');
      if (o.type === 'offer' && !this.host) await this.answer(o, m.f, key); else if (o.type === 'answer' && this.host && o.a === this.turn && this.pc?.signalingState === 'have-local-offer') await this.pc.setRemoteDescription({ type: 'answer', sdp: o.sdp });
    } catch { /* not for us, or damaged: they will knock again */ }
  }
  // One attempt at a direct line. Both sides give up on it after a while and start afresh.
  attempt(a) {
    this.shut(); this.turn = a; const pc = (this.pc = new this.rtc({ iceServers: ICE })); this.wires = {};
    pc.onconnectionstatechange = () => { if (pc !== this.pc) return; if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { if (this.open) this.drop(); else this.miss(); } };
    clearTimeout(this.limit); this.limit = setTimeout(() => { if (pc === this.pc && !this.open) this.miss(); }, TRY); return pc;
  }
  // Only counts against the networks if both sides had their say: a page that is still loading can be slow to answer
  miss() { clearTimeout(this.limit); const both = this.pc?.remoteDescription && this.pc.localDescription; this.shut(); if (this.over) return; if (both && ++this.fails > 1) this.tell('blocked'); if (this.host && both && this.fails < 6) this.offer().catch(() => {}); } // no answer at all: they may have left and be back under another name, so listen for a knock instead
  // Waits for the ways it can be reached to be listed, so one note says it all
  async listed(pc) { if (pc.iceGatheringState !== 'complete') await new Promise((r) => { const t = setTimeout(r, 2500); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }; }); return pc.localDescription?.sdp; }
  async offer(peer = this.peer, key = this.key) {
    const a = newId(), pc = this.attempt(a);
    try {
      this.wire(pc, pc.createDataChannel('sure')); this.wire(pc, pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
      await pc.setLocalDescription(await pc.createOffer()); const sdp = await this.listed(pc); if (pc === this.pc && sdp) await this.seal({ type: 'offer', a, sdp }, peer, key);
    } catch { if (pc === this.pc) { clearTimeout(this.limit); this.shut(); } }
  }
  async answer(o, peer = this.peer, key = this.key) {
    if (typeof o.a !== 'string' || o.a === this.turn) return; const pc = this.attempt(o.a);
    try {
      pc.ondatachannel = (e) => this.wire(pc, e.channel);
      await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await pc.setLocalDescription(await pc.createAnswer()); const sdp = await this.listed(pc); if (pc === this.pc && sdp) await this.seal({ type: 'answer', a: o.a, sdp }, peer, key);
    } catch { if (pc === this.pc) { clearTimeout(this.limit); this.shut(); } }
  }
  wire(pc, ch) {
    if (ch.label !== 'sure' && ch.label !== 'fast') return; ch.binaryType = 'arraybuffer'; this.wires[ch.label] = ch;
    const up = () => { if (pc === this.pc && !this.open && this.wires.sure?.readyState === 'open' && this.wires.fast?.readyState === 'open') this.ready(); };
    ch.onopen = up; ch.onclose = () => { if (pc === this.pc && this.open) this.drop(); }; ch.onmessage = (e) => { if (pc !== this.pc) return; up(); this.last = performance.now(); this.got(e.data); }; up();
  }
  ready() { clearTimeout(this.limit); this.open = true; this.fails = 0; this.last = performance.now(); this.pings = []; this.hang(); this.tell('open'); for (let k = 0; k < 6; k++) setTimeout(() => this.open && this.ping(), k * 70); this.on.open?.(); }
  got(d) {
    if (typeof d === 'string') { let m; try { m = JSON.parse(d); } catch { return; } if (m && typeof m === 'object') this.on.message?.(m); return; }
    if (d.byteLength !== 24) return this.on.data?.(d);
    const [kind, sent, theirs] = new Float64Array(d), now = performance.now(); // a ping, or the answer to one of mine
    if (kind === 1) return this.fast(new Float64Array([2, sent, now]));
    const trip = now - sent; if (!(trip >= 0 && trip < 5000)) return; const was = this.synced; this.pings.push([trip, theirs - (sent + now) / 2]); if (this.pings.length > 24) this.pings.shift();
    this.trip = Math.min(...this.pings.map((p) => p[0])); this.offset = this.pings.find((p) => p[0] === this.trip)[1]; if (this.synced && !was) this.on.open?.();
  }
  ping() { this.pinged = performance.now(); this.fast(new Float64Array([1, this.pinged, 0])); }
  get synced() { return this.open && this.pings.length > 3; }
  now() { return performance.now() + (this.host ? 0 : this.offset); } // the host's clock, on both sides
  send(m) { const c = this.wires?.sure; if (this.open && c?.readyState === 'open') try { c.send(JSON.stringify(m)); } catch { /* going down: drop() is on its way */ } }
  fast(b) { const c = this.wires?.fast; if (this.open && c?.readyState === 'open' && c.bufferedAmount < 60000) try { c.send(b); } catch { /* the next one will do */ } } // late news is no use, so none is queued
  shut() { const { pc } = this; this.pc = null; if (pc) try { pc.close(); } catch { /* already */ } }
  drop() { if (!this.open) return; this.open = false; this.shut(); this.on.lost?.(); if (this.over) return; this.tell('looking'); this.search(); }
  end() { this.over = true; this.open = false; if (this.back) globalThis.document?.removeEventListener('visibilitychange', this.back); clearInterval(this.clock); clearTimeout(this.limit); this.hang(); const { pc } = this; this.pc = null; if (pc) setTimeout(() => { try { pc.close(); } catch { /* already */ } }, 250); } // a moment for the goodbye to go out
}
