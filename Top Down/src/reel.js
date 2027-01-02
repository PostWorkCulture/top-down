// Films the race while you drive, and plays the best moments back at the prize giving.
// The browser's own video encoder does the work, on the graphics card where there is one. Only the
// last few seconds are held at any time; a moment worth keeping is copied out of them. Clips wait in
// the browser's database until the cup is over, because every race loads the page again.
// Browsers without an encoder get the prize giving without the film.
import { BEFORE, AFTER, speed } from './moments.js';

const FPS = 60, KEY = 0.5, HOLD = 6; // frames a second (enough for slow motion to stay smooth), seconds between complete frames, and seconds held
const CODECS = ['avc1.42001f', 'vp8', 'vp09.00.31.08'];

export class Camera {
  constructor() { this.ring = []; this.want = []; this.t = 0; this.on = false; this.broken = !('VideoEncoder' in globalThis && 'VideoFrame' in globalThis); }
  // Ready for a race. size: pixels in each frame, about
  async start(w, h, pixels) {
    this.stop(); this.ring = []; this.want = []; this.config = null; this.t = 0; this.last = this.key = -9; if (this.broken) return; const turn = (this.turn = (this.turn || 0) + 1);
    const k = Math.min(1, Math.sqrt(pixels / (w * h))), W = Math.max(64, Math.round((w * k) / 16) * 16), H = Math.max(64, Math.round((h * k) / 16) * 16);
    try {
      for (const codec of CODECS) for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
        const config = { codec, width: W, height: H, framerate: FPS, bitrate: Math.round(W * H * 11), latencyMode: 'realtime', hardwareAcceleration, ...(codec.startsWith('avc1') && { avc: { format: 'avc' } }) };
        if (!(await VideoEncoder.isConfigSupported(config).catch(() => ({}))).supported) continue; if (turn !== this.turn) return;
        this.small ||= document.createElement('canvas'); this.small.width = W; this.small.height = H; this.g = this.small.getContext('2d', { alpha: false });
        this.enc = new VideoEncoder({ output: (c, meta) => this.take(c, meta, turn), error: () => { this.broken = true; this.on = false; } }); this.enc.configure(config); this.film = { codec, w: W, h: H }; this.on = true; return;
      }
      this.broken = true;
    } catch { this.broken = true; }
  }
  stop() { this.on = false; if (this.enc && this.enc.state !== 'closed') try { this.enc.close(); } catch { /* already gone */ } this.enc = null; }
  // One frame of the race, just drawn. dt: real seconds since the last one
  shoot(canvas, dt) {
    if (!this.on) return; this.t += Math.min(dt, 0.1); if (this.t - this.last < 1 / FPS - 0.003 || this.enc.encodeQueueSize > 4) return; this.last = this.t;
    const { w, h } = this.film, k = Math.max(w / canvas.width, h / canvas.height), sw = w / k, sh = h / k; this.g.drawImage(canvas, (canvas.width - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, w, h);
    const keyFrame = this.t - this.key >= KEY; if (keyFrame) this.key = this.t; const f = new VideoFrame(this.small, { timestamp: Math.round(this.t * 1e6) }); try { this.enc.encode(f, { keyFrame }); } finally { f.close(); }
  }
  take(c, meta, turn) {
    if (turn !== this.turn) return; if (meta?.decoderConfig) this.config = { codec: meta.decoderConfig.codec, codedWidth: this.film.w, codedHeight: this.film.h, ...(meta.decoderConfig.description && { description: bytes(meta.decoderConfig.description) }) };
    const data = new Uint8Array(c.byteLength); c.copyTo(data); const t = c.timestamp / 1e6; this.ring.push({ t, key: c.type === 'key', data });
    while (this.ring.length && this.ring[0].t < t - HOLD) this.ring.shift(); for (const m of this.want.filter((q) => t >= q.t + AFTER)) this.cut(m);
  }
  // Keep the film around time t, once all of it has been shot. m: { t, ... }, which gets `film` when it is ready
  keep(m) { if (this.on) this.want.push(m); }
  cut(m) {
    this.want.splice(this.want.indexOf(m), 1); let a = 0; this.ring.forEach((c, i) => { if (c.key && c.t <= Math.max(m.t - BEFORE, this.ring[0].t)) a = i; }); const list = this.ring.slice(a).filter((c) => c.t <= m.t + AFTER); if (!list[0]?.key || list.length < 20) return;
    m.film = { config: this.config, w: this.film.w, h: this.film.h, from: Math.max(m.t - BEFORE, list[0].t), at: m.t, to: list.at(-1).t, chunks: list };
  }
  // Everything asked for so far, even if the end of it is missing
  async finish() { try { await this.enc?.flush(); } catch { /* nothing more to come */ } for (const m of [...this.want]) this.cut(m); this.stop(); }
}
const bytes = (d) => new Uint8Array(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0));

/* ---------- Showing a clip ---------- */
export class Projector {
  constructor(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.frames = []; }
  // Starts a clip. done() is called when it has run out, or if it cannot be shown.
  play(film, done) {
    this.stop(); const { canvas } = this; canvas.width = film.w; canvas.height = film.h; this.film = film; this.done = done; this.t = film.from; this.next = 0; const turn = (this.turn = (this.turn || 0) + 1), fail = () => { if (turn === this.turn) this.over(); };
    try { this.dec = new VideoDecoder({ output: (f) => { if (turn !== this.turn) f.close(); else this.frames.push(f); }, error: fail }); this.dec.configure({ ...film.config, optimizeForLatency: true }); } catch { fail(); }
  }
  over() { const d = this.done; this.stop(); d?.(); }
  stop() { this.turn = (this.turn || 0) + 1; for (const f of this.frames) f.close(); this.frames = []; if (this.dec && this.dec.state !== 'closed') try { this.dec.close(); } catch { /* already gone */ } this.dec = this.film = this.done = null; this.wait = 0; }
  update(dt) {
    const { film, frames, dec } = this; if (!film) return; while (dec && this.next < film.chunks.length && dec.decodeQueueSize + frames.length < 12) { const c = film.chunks[this.next++]; try { dec.decode(new EncodedVideoChunk({ type: c.key ? 'key' : 'delta', timestamp: Math.round(c.t * 1e6), data: c.data })); } catch { this.over(); return; } if (this.next === film.chunks.length) dec.flush().catch(() => {}); }
    const at = (f) => f.timestamp / 1e6; if (!frames.length) { this.wait += dt; if (this.wait > 2.5) this.over(); return; } this.wait = 0;
    if (at(frames.at(-1)) >= film.from) this.t += dt * speed(this.t - film.at); while (frames.length > 1 && at(frames[1]) <= this.t) frames.shift().close(); // nothing moves until the lead-in has been read
    const [a] = frames, { g, canvas } = this; if (a !== this.up && (at(a) >= film.from - 0.05 || this.t > film.from)) { this.up = a; g.drawImage(a, 0, 0, canvas.width, canvas.height); }
    if (this.t >= film.to) this.over();
  }
}

/* ---------- Clips waiting for the end of their cup ---------- */
const open = () => new Promise((yes, no) => { const q = indexedDB.open('drift-reel', 1); q.onupgradeneeded = () => q.result.createObjectStore('clips'); q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); });
const use = async (mode, job) => { const db = await open(); try { return await new Promise((yes, no) => { const t = db.transaction('clips', mode), q = job(t.objectStore('clips')); t.oncomplete = () => yes(q?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
export const store = (cup, n, clips) => use('readwrite', (s) => s.put(clips, `${cup}-${n}`)).catch(() => {}); // no room, or private browsing: the film is a bonus
export const load = (cup, n) => use('readonly', (s) => s.get(`${cup}-${n}`)).catch(() => null);
export const drop = (cup) => use('readwrite', (s) => { s.delete(cup ? IDBKeyRange.bound(`${cup}-`, `${cup}-~`) : IDBKeyRange.lowerBound('')); }).catch(() => {});
