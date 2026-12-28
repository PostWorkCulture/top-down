// The trick stick. It is on the screen only while you fly, and only when there is time for a trick: push it up, right, down or left
// (what each does is in tricks.js). On a touch screen it takes the place of the pedals, under the thumb that was on one, which goes on
// holding the pedal and never has to lift. On a keyboard the hand that is not driving does tricks: W A S D for somebody who drives with
// the arrows, and the other way round. On a controller it is the right stick, or the cross.
import { TRICKS, TRICK, airLeft, flying } from './tricks.js';
import { JOBS, chosen, keyName } from './keys.js';

const $ = (id) => document.getElementById(id);
const PUSH = 20, FAR = 44, RING = 84, TIME = 0.68, EARLY = 160; // pixels: how far counts as a push, how far the knob goes, half the size of the ring. TIME: a hop shorter than this shows nothing, as nobody could see the stick, push it and still be done in time. EARLY: a push this many milliseconds before it shows still counts
const HANDS = { arrows: ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], letters: ['w', 'd', 's', 'a'] }; // in the order of TRICKS

// Which way it is pushed: 0 for the middle, then 1 up, 2 right, 3 down, 4 left. was: which way it was until now. It has to come well
// round to count as another way, and nearly back to the middle to be let go, so an unsteady thumb asks for one trick and not two
export function pushed(dx, dy, was = 0, far = PUSH) {
  if (Math.hypot(dx, dy) < (was ? far * 0.55 : far)) return 0; const q = Math.atan2(dx, -dy) / (Math.PI / 2);
  if (was) { const off = ((q - (was - 1) + 6) % 4) - 2; if (Math.abs(off) < 0.68) return was; }
  return ((Math.round(q) + 4) % 4) + 1;
}
// The trick a key does in the air, 0 for none. hand: which keys are being driven with. A key you gave a job yourself keeps that job
export function trickKey(k, hand, picked = chosen) {
  const at = HANDS[hand === 'letters' ? 'arrows' : 'letters'].indexOf(k); return at < 0 || JOBS.some((j) => picked[j.id] === k && k !== j.usual[0]) ? 0 : at + 1;
}
export const handOf = (k) => (HANDS.arrows.includes(k) ? 'arrows' : HANDS.letters.includes(k) ? 'letters' : null);
const drag = (from, to, far) => (to - from > far ? to - far : from - to > far ? to + far : from);

export class TrickPad {
  constructor() {
    this.on = false; this.hand = 'arrows'; this.flick = 0; this.at = this.gone = -1e9; this.way = 0; this.padWay = 0; this.thumb = null; this.x0 = this.y0 = 0; this.t = this.left = this.look = 0; this.drawn = ''; this.pad = false;
    const el = (this.el = $('tricks')); if (!el) return; this.words = TRICKS.slice(1).map((q) => { const b = document.createElement('b'), s = document.createElement('span'), k = document.createElement('kbd'); s.textContent = q.name; b.className = q.way; b.append(s, k); el.append(b); return b; }); this.knob = document.createElement('i'); el.append(this.knob);
  }
  ask(k) { if (this.on && this.late?.[k - 1]) return; /* no time for that one any more: nothing happens, which beats falling off */ this.flick = k; this.at = performance.now(); }
  // Called once a frame. c: your own bike, mine: whether you are riding it just now, spot(): where on the screen it goes, { x, y, id } with the thumb already there, if any
  frame(T, c, mine, secs, spot) {
    if (!mine || !flying(c)) { this.t = 0; if (this.on) this.hide(); return; }
    this.t += secs; this.left -= secs; this.look -= secs; if (this.look <= 0) { this.left = airLeft(T, c); this.look = 0.1; }
    if (!this.on && this.t > 0.04) { if (this.left < TIME) return; this.show(spot?.()); }
    if (this.on) this.draw(c);
  }
  show(at) {
    this.on = true; this.way = 0; this.thumb = null; document.body.classList.add('airborne'); if (!this.el) return;
    if (at) { const x = Math.max(RING + 6, Math.min(innerWidth - RING - 6, at.x)), y = Math.max(RING + 6, Math.min(innerHeight - RING - 6, at.y)); this.el.style.left = `${x}px`; this.el.style.top = `${y}px`; if (at.id !== undefined) this.down(at.id, at.x, at.y); } else this.el.style.left = this.el.style.top = '';
    this.el.classList.toggle('pad', this.pad); this.words.forEach((b, k) => { const key = HANDS[this.hand === 'letters' ? 'arrows' : 'letters'][k]; b.lastChild.textContent = this.pad ? '' : keyName(key); }); this.slide(0, 0);
  }
  hide() { this.on = false; this.gone = performance.now(); this.thumb = null; this.way = this.flick = 0; this.look = 0; this.drawn = ''; this.late = null; document.body.classList.remove('airborne'); this.slide(0, 0); }
  slide(dx, dy) { if (this.knob) this.knob.style.transform = dx || dy ? `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px)` : ''; }
  draw(c) { // gold: done in this flight. white: being done. dim: no time for it any more
    const wait = c.trick ? TRICKS[c.trick].time - c.trickT : 0, late = (this.late = TRICKS.slice(1).map((q, k) => c.trick !== k + 1 && wait + q.time * (TRICK.done + 0.08) > this.left)), now = TRICKS.slice(1).map((q, k) => (c.trick === k + 1 ? 'now' : c.did & (1 << (k + 1)) ? 'done' : late[k] ? 'late' : '')), all = now.join(); if (all === this.drawn) return; this.drawn = all;
    this.words?.forEach((b, k) => { b.className = `${TRICKS[k + 1].way} ${now[k]}`; });
  }
  // A thumb on the stick
  down(id, x, y) { if (this.thumb !== null) return; this.thumb = id; this.x0 = x; this.y0 = y; this.way = 0; }
  move(id, x, y) {
    if (id !== this.thumb) return; this.x0 = drag(this.x0, x, FAR); this.y0 = drag(this.y0, y, FAR); const dx = x - this.x0, dy = y - this.y0, now = pushed(dx, dy, this.way); if (now && now !== this.way) this.ask(now); this.way = now; this.slide(dx, dy);
  }
  up(id) { if (id === this.thumb) { this.thumb = null; this.way = 0; this.slide(0, 0); } }
  // Pressed in the air: is it one of ours?
  key(k) { if (!this.on) return false; const n = trickKey(k, this.hand); if (n) { this.pad = false; this.ask(n); } return n > 0; }
  // What was asked for since the last frame, once. gp: the controller, if there is one
  take(gp) {
    if (gp) { const b = (i) => (gp.buttons[i]?.pressed ? 1 : 0), x = (gp.axes[2] || 0) + b(15) - b(14), y = (gp.axes[3] || 0) + b(13) - b(12), now = pushed(x, y, this.padWay, 0.55); if (now && now !== this.padWay) { this.pad = true; this.ask(now); } this.padWay = now; if (this.on && this.thumb === null) this.slide(Math.max(-1, Math.min(1, x)) * FAR * (now ? 1 : 0), Math.max(-1, Math.min(1, y)) * FAR * (now ? 1 : 0)); }
    if (!this.flick) return 0; if (!this.on) { if (performance.now() - this.at > EARLY) this.flick = 0; return 0; } const k = this.flick; this.flick = 0; return this.late?.[k - 1] ? 0 : k;
  }
}
