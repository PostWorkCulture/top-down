// The trick stick. It is on the screen only while you fly, and only when there is time for a trick: hold it up or down to flip, for as long as
// you hold it, and push it left or right, once, twice or three times, or up or down twice or three times, for the others (see tricks.js). On a touch screen it takes the place of the pedals, under
// the thumb that was on one, which goes on holding the pedal and never has to lift. On a keyboard the hand that is not driving does tricks: W A S D
// for somebody who drives with the arrows, and the other way round. On a controller it is the right stick, or the cross.
// Keep the last push held and that one goes on for as long as you do. It turns red when it is time to let go.
// To link them, push for the next while the last is still going, or go round from up or down to the side in the middle of a flip, which then finds level by itself.
// While you flip, a dot goes round the rim as the bike does. The top of the rim is wheels down: it lights up when that is where you would stop.
import { TRICKS, TRICK, FLIP, SIDE, ahead, airLeft, coast, flying, grows, toGo } from './tricks.js';
import { JOBS, chosen, keyName } from './keys.js';

const $ = (id) => document.getElementById(id);
const PUSH = 20, FAR = 44, RING = 100, EASE = 12, TWICE = 380, TAU = Math.PI * 2, TIME = 0.68, EARLY = 160, RISK = 0.3, LAST = 0.35; // pixels: how far counts as a push, how far the knob goes, half the size of the ring, how far back a thumb comes to let go of a flip. TWICE: another push this many milliseconds after the last makes it a double, and then a triple. TIME: a hop shorter than this shows nothing, as nobody could see the stick, push it and still be done in time. EARLY: a push this many milliseconds before it shows still counts. RISK: with less time than this left a push does nothing, as you are already thinking of the landing. LAST: this long before the last moment to let go of a trick you hold, it says so
const HANDS = { arrows: ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], letters: ['w', 'd', 's', 'a'] }; // up, right, down, left
const FLIPS = { 1: 'Front flip', 3: 'Backflip' }, hold = (way) => `Hold: ${FLIPS[way].toLowerCase()}`, WORDS = ['up', 'right', 'down', 'left'].map((id, w) => [id, ...SIDE[w + 1].map((k, n) => (k ? (n ? `${n + 1}× ` : '') + (TRICKS[k].short || TRICKS[k].name) : hold(w + 1)))]);

// Which way it is pushed: 0 for the middle, then 1 up, 2 right, 3 down, 4 left. was: which way it was until now. It has to come well
// round to count as another way, and nearly back to the middle to be let go, so an unsteady thumb asks for one trick and not two
export function pushed(dx, dy, was = 0, far = PUSH) {
  if (Math.hypot(dx, dy) < (was ? far * 0.55 : far)) return 0; const q = Math.atan2(dx, -dy) / (Math.PI / 2);
  if (was) { const off = ((q - (was - 1) + 6) % 4) - 2; if (Math.abs(off) < 0.68) return was; }
  return ((Math.round(q) + 4) % 4) + 1;
}
// Which way a key pushes the stick in the air, 0 for none of them. hand: which keys are being driven with. A key you gave a job yourself keeps that job
export function trickKey(k, hand, picked = chosen) {
  const at = HANDS[hand === 'letters' ? 'arrows' : 'letters'].indexOf(k); return at < 0 || JOBS.some((j) => picked[j.id] === k && k !== j.usual[0]) ? 0 : at + 1;
}
export const handOf = (k) => (HANDS.arrows.includes(k) ? 'arrows' : HANDS.letters.includes(k) ? 'letters' : null);
const drag = (from, to, far) => (to - from > far ? to - far : from - to > far ? to + far : from);

export class TrickPad {
  constructor() {
    this.on = false; this.hand = 'arrows'; this.flick = 0; this.at = this.gone = this.last = -1e9; this.side = this.taps = 0; this.way = this.keyWay = this.keyHeld = this.padWay = 0; this.lets = false; this.thumb = this.eased = null; this.reach = 0; this.x0 = this.y0 = 0; this.t = this.left = this.look = 0; this.drawn = ''; this.pad = this.lit = this.tick = false;
    const el = (this.el = $('tricks')); if (!el) return; const make = (tag, parent, text = '') => { const q = document.createElement(tag); q.textContent = text; parent.append(q); return q; };
    this.words = WORDS.map(([way, name, more, most]) => { const b = make('b', el); b.className = way; return { b, name: make('span', b, name), more: make('small', b, more), most: make('small', b, most), key: make('kbd', b) }; }); make('em', el); this.dot = make('u', el); this.knob = make('i', el);
  }
  // Pushed. A second push soon after the first asks for another trick, and a third for the big one. Up or down, the first is a flip, for as long as it is held. Not enough time for it any more: it is in red, and you can still try, and come off. Hardly any time at all: nothing happens
  push(way) {
    const now = performance.now(), S = SIDE[way]; this.taps = this.side === way && now - this.last < TWICE && this.taps < S?.length ? this.taps + 1 : 1; const k = S?.[this.taps - 1]; this.side = way; this.last = now;
    if (!k || (this.on && this.late?.[k] && !this.risky?.[k])) return; this.flick = k; this.at = now;
  }
  // Which way it is being held to flip: -1 forwards, 1 backwards
  get turn() { const w = this.on ? [this.keyWay, this.way, this.padWay].find((q) => q === 1 || q === 3) : 0; if (w === this.side && this.taps > 1) return 0; /* the second push and the third are for another trick, however long they last */ return w === 1 ? -1 : w === 3 ? 1 : 0; }
  // The trick whose push is still being held, 0 for none
  get keep() { const w = this.side; return this.on && w && (this.keyHeld === w || this.way === w || this.padWay === w) ? SIDE[w][this.taps - 1] || 0 : 0; }
  // Called once a frame. c: your own bike, mine: whether you are riding it just now, spot(): where on the screen it goes, { x, y, id } with the thumb already there, if any
  frame(T, c, mine, secs, spot) {
    if (!mine || !flying(c)) { this.t = 0; if (this.on) this.hide(); return; }
    this.t += secs; this.left -= secs; this.look -= secs; if (this.look <= 0) { this.left = airLeft(T, c); this.look = 0.1; }
    if (!this.on && this.t > 0.04) { if (this.left < TIME) return; this.show(spot?.()); }
    if (this.on) this.draw(c);
  }
  show(at) {
    this.on = true; this.way = this.side = 0; this.thumb = this.eased = null; document.body.classList.add('airborne'); this.shown?.(); if (!this.el) return;
    const put = !!this.el.dataset.put, R = RING * (parseFloat(this.el.style.getPropertyValue?.('--hs')) || 1) + 6; /* put: you chose a place for it, see ui/layout.js. The thumb still works where it is */ if (at) { if (!put) { this.el.style.left = `${Math.max(R, Math.min(innerWidth - R, at.x))}px`; this.el.style.top = `${Math.max(R, Math.min(innerHeight - R, at.y))}px`; } if (at.id !== undefined) this.down(at.id, at.x, at.y); } else if (!put) this.el.style.left = this.el.style.top = '';
    this.el.classList.toggle('pad', this.pad); this.words.forEach((q, k) => { q.key.textContent = this.pad ? '' : keyName(HANDS[this.hand === 'letters' ? 'arrows' : 'letters'][k]); }); this.slide(0, 0);
  }
  hide() { this.on = false; this.gone = performance.now(); this.thumb = this.eased = null; this.way = this.keyWay = this.keyHeld = this.flick = this.side = 0; this.lets = false; this.look = 0; this.drawn = ''; this.late = this.risky = null; this.lit = false; document.body.classList.remove('airborne'); this.slide(0, 0); }
  slide(dx, dy) { if (this.knob) this.knob.style.transform = dx || dy ? `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px)` : ''; }
  draw(c) { // white on gold: being done. gold: done in this flight. red: hardly time for it. dim: no time at all
    const going = !!(c.loop || c.loopV), wait = toGo(c), late = (this.late = TRICKS.map((q, k) => !!q && c.trick !== k && (grows(c, k) ? -ahead(c, k) : wait) + q.time * (TRICK.done + 0.08) > this.left)) /* one more push starts the next one at once */, risky = (this.risky = this.late.map((q, k) => q && this.left > RISK && (!c.trick || grows(c, k)))), noFlip = !going && FLIP.least > this.left;
    const round = Math.abs(c.loop) + (this.turn ? coast : 0), n = c.loops + Math.floor((round + FLIP.near) / TAU), off = Math.abs(round - Math.round(round / TAU) * TAU), lit = going && round > Math.PI && off < FLIP.near; if (lit && !this.lit) this.tick = true; this.lit = lit;
    const lets = !!c.trick && this.keep === c.trick && toGo(c) + (TRICKS[c.trick].round || 0) + LAST > this.left; if (lets && !this.lets && c.heldT > 0) this.tick = true; this.lets = lets; // no time for another turn, or to hold on any longer
    if (going && this.dot) this.dot.style.rotate = `${(-c.loop).toFixed(3)}rad`;
    const back = c.loop > 0 || c.loopV > 0, is = (k) => (c.trick === k ? (lets && c.heldT > 0 ? ' now drop' : ' now') : c.did & (1 << k) ? ' done' : risky[k] ? ' risky' : late[k] ? ' late' : ''), flip = (way, on) => [going && on ? ' now' : c.loops ? ' done' : noFlip ? ' late' : '', ...SIDE[way].slice(1).map(is), (on || !going) && n > 0 ? `${FLIPS[way]} \u00d7${n}` : hold(way)];
    const all = [flip(1, !back), SIDE[2].map(is), flip(3, back), SIDE[4].map(is), going, lit], now = all.join(); if (now === this.drawn || !this.words) return; this.drawn = now;
    this.words.forEach((q, k) => { [q.name, q.more, q.most].forEach((e, n) => { e.className = all[k][n].trim(); }); if (all[k][3]) q.name.textContent = all[k][3]; }); this.el.classList.toggle('turning', going); this.el.classList.toggle('lit', lit);
  }
  // A thumb on the stick
  down(id, x, y) { if (this.thumb !== null) return; this.thumb = id; this.x0 = x; this.y0 = y; this.way = 0; this.eased = null; }
  // To let go of a flip a thumb can lift, or just ease back a little: it does not have to find the middle again. The same goes for pushing twice
  move(id, x, y) {
    if (id !== this.thumb) return; this.x0 = drag(this.x0, x, FAR); this.y0 = drag(this.y0, y, FAR); const dx = x - this.x0, dy = y - this.y0, along = (way) => [0, -dy, dx, dy, -dx][way]; let now = pushed(dx, dy, this.way || this.eased?.way || 0);
    if (this.eased) { if (now !== this.eased.way) this.eased = null; else if (along(now) > (this.eased.low = Math.min(this.eased.low, along(now))) + EASE) { this.eased = null; this.reach = along(now); } else now = 0; }
    else if (now) { if (now !== this.way) this.reach = 0; this.reach = Math.max(this.reach, along(now)); if (along(now) < this.reach - EASE) { this.eased = { way: now, low: along(now) }; now = 0; } }
    if (now && now !== this.way) this.push(now); this.way = now; this.slide(dx, dy);
  }
  up(id) { if (id === this.thumb) { this.thumb = this.eased = null; this.way = 0; this.slide(0, 0); } }
  // Pressed in the air: is it one of ours?
  key(k) { if (!this.on) return false; const n = trickKey(k, this.hand); if (n) { this.pad = false; if (n === 1 || n === 3) this.keyWay = n; this.keyHeld = n; this.push(n); } return n > 0; }
  letGo(k) { if (this.keyHeld && trickKey(k, this.hand) === this.keyHeld) this.keyHeld = 0; if (this.keyWay && trickKey(k, this.hand) === this.keyWay) this.keyWay = 0; }
  // What was asked for since the last frame, once. gp: the controller, if there is one
  take(gp) {
    if (gp) { const b = (i) => (gp.buttons[i]?.pressed ? 1 : 0), x = (gp.axes[2] || 0) + b(15) - b(14), y = (gp.axes[3] || 0) + b(13) - b(12), now = pushed(x, y, this.padWay, 0.55); if (now && now !== this.padWay) { this.pad = true; this.push(now); } this.padWay = now; if (this.on && this.thumb === null) this.slide(Math.max(-1, Math.min(1, x)) * FAR * (now ? 1 : 0), Math.max(-1, Math.min(1, y)) * FAR * (now ? 1 : 0)); }
    if (!this.flick) return 0; if (!this.on) { if (performance.now() - this.at > EARLY) this.flick = 0; return 0; } const k = this.flick; this.flick = 0; return this.late?.[k] && !this.risky?.[k] ? 0 : k;
  }
}
