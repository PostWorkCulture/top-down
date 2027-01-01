// The trick stick. It is on the screen only while you fly, and only when there is time for a trick: hold it up or down to flip, for as long as
// you hold it, and push it left or right, once, twice or three times, or up or down twice or three times, for the others (see tricks.js). On a touch screen it takes the place of the pedals, under
// the thumb that was on one, which goes on holding the pedal and never has to lift. On a keyboard the hand that is not driving does tricks: W A S D
// for somebody who drives with the arrows, and the other way round. On a controller it is the right stick, or the cross.
// Keep the last push held and that one goes on for as long as you do. It turns red when it is time to let go.
// To link them, push for the next while the last is still going, or go round from up or down to the side in the middle of a flip, which then finds level by itself.
// While you flip, a dot goes round the rim as the bike does. The top of the rim is wheels down: it lights up when that is where you would stop.
import { TRICKS, TRICK, FLIP, SIDE, bankOf, ahead, airLeft, coast, flying, grows, toGo } from './tricks.js';
import { JOBS, chosen } from './keys.js';

const $ = (id) => document.getElementById(id);
const PUSH = 20, FAR = 44, RING = 84, EASE = 12, TWICE = 380, TAP = 200, TAU = Math.PI * 2, TIME = 0.68, EARLY = 160, RISK = 0.3, LAST = 0.35; // pixels: how far counts as a push, how far the knob goes, half the size of the ring, how far back a thumb comes to let go of a flip. TWICE: another push this many milliseconds after the last makes it a double, and then a triple. TAP: releasing a first push up/down within this many ms triggers the 1-tap trick (Lazy boy / Heel clicker) instead of a flip. TIME: a hop shorter than this shows nothing, as nobody could see the stick, push it and still be done in time. EARLY: a push this many milliseconds before it shows still counts. RISK: with less time than this left a push does nothing, as you are already thinking of the landing. LAST: this long before the last moment to let go of a trick you hold, it says so
const HANDS = { arrows: ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], letters: ['w', 'd', 's', 'a'] }; // up, right, down, left
const WAYS = [
  ['up', 'M12 5l7 8h-4.5v6h-5v-6H5z'],
  ['right', 'M19 12l-8 7v-4.5H5v-5h6V5z'],
  ['down', 'M12 19l-7-8h4.5V5h5v6H19z'],
  ['left', 'M5 12l8-7v4.5h6v5h-6V19z'],
];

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
    this.on = false; this.hand = 'arrows'; this.flick = 0; this.at = this.gone = this.last = this.pushAt = -1e9; this.side = this.taps = 0; this.altSide = false; this.altKey = this.altPad = false; this.altTouch = null; this.way = this.keyWay = this.keyHeld = this.padWay = 0; this.lets = false; this.thumb = this.eased = null; this.reach = 0; this.x0 = this.y0 = 0; this.t = this.left = this.look = 0; this.drawn = ''; this.pad = this.lit = this.tick = false;
    this.altBtn = $('trick-alt');
    const el = (this.el = $('tricks')); if (!el) return;
    const make = (tag, parent) => { const q = document.createElement(tag); parent.append(q); return q; };
    this.arrows = WAYS.map(([way, d]) => {
      const b = make('b', el); b.className = way;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
      return b;
    });
    make('em', el); this.dot = make('u', el); this.knob = make('i', el);
    const hint = make('span', el); hint.className = 'hint'; hint.textContent = 'Space';
  }
  get alt() { return this.altKey || this.altTouch !== null || this.altPad; }
  // Pushed. A second push soon after the first asks for another trick, and a third for the big one. Up or down (without Space/PRO): holding flips, while a quick single tap fires Lazy boy (up) or Heel clicker (down) on release.
  push(way, alt = this.alt) {
    const now = performance.now(), pro = !!alt, S = bankOf(pro)[way]; this.taps = this.side === way && this.altSide === pro && now - this.last < TWICE && this.taps < S?.length ? this.taps + 1 : 1; const k = S?.[this.taps - 1]; this.side = way; this.altSide = pro; this.last = now;
    if (!pro && (way === 1 || way === 3) && this.taps === 1) { this.pushAt = now; return; } // wait for quick release vs hold-flip
    this.pushAt = -1e9;
    if (!k || (this.on && this.late?.[k] && !this.risky?.[k])) return; this.flick = k; this.at = now;
  }
  // Quick release of a single up/down push triggers Lazy boy (up) or Heel clicker (down)
  releaseTap(way) {
    if (!this.on || this.altSide || this.side !== way || this.taps !== 1 || (way !== 1 && way !== 3)) return;
    const now = performance.now(); if (now - this.pushAt >= TAP) { this.pushAt = -1e9; return; }
    this.pushAt = -1e9; const k = SIDE[way][0]; if (!k || (this.late?.[k] && !this.risky?.[k])) return;
    this.flick = k; this.at = now;
  }
  // Which way it is being held to flip: -1 forwards, 1 backwards
  get turn() { const w = this.on ? [this.keyWay, this.way, this.padWay].find((q) => q === 1 || q === 3) : 0; if (this.alt || (w === this.side && (this.altSide || this.taps > 1))) return 0; /* holding Space/PRO or the second/third push does a trick instead of flipping */ return w === 1 ? -1 : w === 3 ? 1 : 0; }
  // The trick whose push is still being held, 0 for none
  get keep() { const w = this.side; if (!this.on || !w || (!this.altSide && (w === 1 || w === 3) && this.taps === 1)) return 0; return this.keyHeld === w || this.way === w || this.padWay === w ? bankOf(this.altSide)[w][this.taps - 1] || 0 : 0; }
  // Called once a frame. c: your own bike, mine: whether you are riding it just now, spot(): where on the screen it goes, { x, y, id } with the thumb already there, if any
  frame(T, c, mine, secs, spot) {
    if (!mine || !flying(c)) { this.t = 0; if (this.on) this.hide(); return; }
    this.t += secs; this.left -= secs; this.look -= secs; if (this.look <= 0) { this.left = airLeft(T, c); this.look = 0.1; }
    if (!this.on && this.t > 0.04) { if (this.left < TIME) return; this.show(spot?.()); }
    if (this.on) this.draw(c);
  }
  show(at) {
    this.on = true; this.way = this.side = 0; this.altSide = false; this.pushAt = -1e9; this.thumb = this.eased = null; document.body.classList.add('airborne'); this.shown?.(); if (!this.el) return;
    const put = !!this.el.dataset.put, R = RING * (parseFloat(this.el.style.getPropertyValue?.('--hs')) || 1) + 6; /* put: you chose a place for it, see ui/layout.js. The thumb still works where it is */ if (at) { if (!put) { this.el.style.left = `${Math.max(R, Math.min(innerWidth - R, at.x))}px`; this.el.style.top = `${Math.max(R, Math.min(innerHeight - R, at.y))}px`; } if (at.id !== undefined) this.down(at.id, at.x, at.y); } else if (!put) this.el.style.left = this.el.style.top = '';
    this.el.classList.toggle('pad', this.pad); this.el.classList.toggle('pro', this.alt); this.altBtn?.classList.toggle('on', this.alt); this.slide(0, 0);
  }
  hide() { this.on = false; this.gone = performance.now(); this.thumb = this.eased = null; this.way = this.keyWay = this.keyHeld = this.flick = this.side = 0; this.altKey = this.altPad = this.altSide = false; this.altTouch = null; this.pushAt = -1e9; this.lets = false; this.look = 0; this.drawn = ''; this.late = this.risky = null; this.lit = false; document.body.classList.remove('airborne'); this.el?.classList.remove('pro'); this.altBtn?.classList.remove('on'); this.slide(0, 0); }
  slide(dx, dy) { if (this.knob) this.knob.style.transform = dx || dy ? `translate(${dx.toFixed(0)}px, ${dy.toFixed(0)}px)` : ''; }
  draw(c) { // gold arrow: active or landed. red: let go now. coral: risky. dim: too late. cyan ring: Pro tricks active
    const pro = this.alt, bank = bankOf(pro);
    const going = !!(c.loop || c.loopV), wait = toGo(c), late = (this.late = TRICKS.map((q, k) => !!q && c.trick !== k && (grows(c, k) ? -ahead(c, k) : wait) + q.time * (TRICK.done + 0.08) > this.left)) /* one more push starts the next one at once */, risky = (this.risky = this.late.map((q, k) => q && this.left > RISK && (!c.trick || grows(c, k)))), noFlip = !going && FLIP.least > this.left;
    const round = Math.abs(c.loop) + (this.turn ? coast : 0), off = Math.abs(round - Math.round(round / TAU) * TAU), lit = going && round > Math.PI && off < FLIP.near; if (lit && !this.lit) this.tick = true; this.lit = lit;
    const lets = !!c.trick && this.keep === c.trick && toGo(c) + (TRICKS[c.trick].round || 0) + LAST > this.left; if (lets && !this.lets && c.heldT > 0) this.tick = true; this.lets = lets; // no time for another turn, or to hold on any longer
    if (going && this.dot) this.dot.style.rotate = `${(-c.loop).toFixed(3)}rad`;
    const back = c.loop > 0 || c.loopV > 0;
    const dirState = (way) => {
      const list = bank[way], flip = !pro && (way === 1 || way === 3), onFlip = flip && going && (way === 3 ? back : !back);
      if (list.some((k) => k && c.trick === k)) return lets && c.heldT > 0 ? 'now drop' : 'now';
      if (onFlip) return 'now';
      if (list.some((k) => k && (c.did & (1 << k))) || (flip && c.loops)) return 'done';
      const active = list.filter(Boolean);
      if ((flip ? !noFlip : false) || active.some((k) => !late[k])) return '';
      if (active.some((k) => risky[k])) return 'risky';
      return 'late';
    };
    const states = [1, 2, 3, 4].map(dirState), now = `${states.join()}|${going}|${lit}|${pro}`;
    if (now === this.drawn || !this.arrows) return; this.drawn = now;
    this.arrows.forEach((b, k) => { b.className = states[k] ? `${WAYS[k][0]} ${states[k]}` : WAYS[k][0]; });
    this.el.classList.toggle('turning', going); this.el.classList.toggle('lit', lit); this.el.classList.toggle('pro', pro); this.altBtn?.classList.toggle('on', pro);
  }
  // A thumb on the stick
  down(id, x, y) { if (this.thumb !== null) return; this.thumb = id; this.x0 = x; this.y0 = y; this.way = 0; this.eased = null; }
  // To let go of a flip a thumb can lift, or just ease back a little: it does not have to find the middle again. The same goes for pushing twice
  move(id, x, y) {
    if (id !== this.thumb) return; this.x0 = drag(this.x0, x, FAR); this.y0 = drag(this.y0, y, FAR); const dx = x - this.x0, dy = y - this.y0, along = (way) => [0, -dy, dx, dy, -dx][way]; let now = pushed(dx, dy, this.way || this.eased?.way || 0);
    if (this.eased) { if (now !== this.eased.way) this.eased = null; else if (along(now) > (this.eased.low = Math.min(this.eased.low, along(now))) + EASE) { this.eased = null; this.reach = along(now); } else now = 0; }
    else if (now) { if (now !== this.way) this.reach = 0; this.reach = Math.max(this.reach, along(now)); if (along(now) < this.reach - EASE) { this.eased = { way: now, low: along(now) }; now = 0; } }
    if (now && now !== this.way) this.push(now); else if (!now && this.way) this.releaseTap(this.way); this.way = now; this.slide(dx, dy);
  }
  up(id) { if (id === this.thumb) { if (this.way) this.releaseTap(this.way); this.thumb = this.eased = null; this.way = 0; this.slide(0, 0); } }
  // Pressed in the air: is it one of ours? Space holds open the Pro trick bank
  key(k) {
    if (!this.on) return false;
    if (k === ' ') { this.pad = false; this.altKey = true; this.el?.classList.toggle('pro', this.alt); return true; }
    const n = trickKey(k, this.hand); if (n) { this.pad = false; this.keyHeld = n; this.push(n, this.alt); if (n === 1 || n === 3) this.keyWay = !this.alt && this.taps === 1 ? n : 0; const d = [[0, 0], [0, -FAR * 0.7], [FAR * 0.7, 0], [0, FAR * 0.7], [-FAR * 0.7, 0]][n]; this.slide(d[0], d[1]); } return n > 0;
  }
  letGo(k) {
    if (k === ' ') { this.altKey = false; this.el?.classList.toggle('pro', this.alt); return; }
    const w = trickKey(k, this.hand);
    if (this.keyHeld && w === this.keyHeld) { this.releaseTap(w); this.keyHeld = 0; if (this.thumb === null) this.slide(0, 0); } if (this.keyWay && w === this.keyWay) this.keyWay = 0;
  }
  // What was asked for since the last frame, once. gp: the controller, if there is one
  take(gp) {
    if (gp && this.on) { const b = (i) => (gp.buttons[i]?.pressed ? 1 : 0), x = (gp.axes[2] || 0) + b(15) - b(14), y = (gp.axes[3] || 0) + b(13) - b(12), now = pushed(x, y, this.padWay, 0.55); this.altPad = (gp.buttons[6]?.value || 0) > 0.35; if (now && now !== this.padWay) { this.pad = true; this.push(now, this.alt); } else if (!now && this.padWay) this.releaseTap(this.padWay); this.padWay = now; if (this.thumb === null) this.slide(Math.max(-1, Math.min(1, x)) * FAR * (now ? 1 : 0), Math.max(-1, Math.min(1, y)) * FAR * (now ? 1 : 0)); }
    else { if (this.padWay) this.releaseTap(this.padWay); this.padWay = 0; this.altPad = false; }
    if (!this.flick) return 0; if (!this.on) { if (performance.now() - this.at > EARLY) this.flick = 0; return 0; } const k = this.flick; this.flick = 0; return this.late?.[k] && !this.risky?.[k] ? 0 : k;
  }
}
