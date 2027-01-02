// Keyboard, gamepad and touch, merged into one set of inputs:
// steer (-1..1), throttle, brake, use (the pickup you are holding, or a jump while you explore), trick and turn (see trick-pad.js).
import { settings, scale } from './settings.js';
import { jobOf, keyOf } from './keys.js';
import { TrickPad, handOf } from './trick-pad.js';
import { Gaze } from './gaze.js';

const $ = (id) => document.getElementById(id);
const PRESS = { Enter: 'enter', p: 'pause', Escape: 'pause', m: 'mute', i: 'fps', ArrowLeft: 'left', ArrowRight: 'right', '+': 'closer', '=': 'closer', '-': 'further', _: 'further' };
const HOLD = { r: 'restart' }, LONG = 650; // these only count when held for this many milliseconds, so a slip costs nothing
const REACH = 78; // how far the thumb moves for full lock, in pixels

// Sensitivity bends the middle of the range. Full lock is always full lock, so
// you can still start a drift on any setting.
export const bend = (x, sensitivity) => Math.sign(x) * Math.abs(x) ** (1 / Math.sqrt(scale(sensitivity)));
// Gentle soft-center curve for the mobile thumbstick so small corrections stay calm while full lock still hits 1
export const touchCurve = (x) => Math.sign(x) * (0.55 * Math.abs(x) + 0.45 * Math.abs(x) * Math.abs(x));

// Which pedals a thumb is on. pads: { name, x, y, r } of each round button showing. was: what this thumb held until now.
// The nearest button counts, a little beyond its edge too, and a thumb that slides off everything keeps what it had, so
// it never has to be looked at. Rolling up onto Use keeps the pedal it came from held down.
export function under(pads, x, y, was = []) {
  let name = null, least = 22; for (const p of pads) { const d = Math.hypot(x - p.x, y - p.y) - p.r; if (d < least) { least = d; name = p.name; } }
  if (!name) return was; if (name !== 'use') return [name];
  const pedal = was.find((n) => n !== 'use'); return pedal ? [pedal, 'use'] : ['use'];
}
// Where the middle of the stick goes when the thumb is at `to`, along one line: it is dragged along once the thumb is
// further than `far`, so turning back the other way always answers at once.
export const drag = (from, to, far) => (to - from > far ? to - far : from - to > far ? to + far : from);

export class Controls {
  constructor({ touch, press, wake }) {
    this.press = press; this.bumper = this.flag = false; this.map = 0;
    this.keys = new Set(); this.down = new Set(); this.spent = new Set(); /* spent: keys that did a trick, and do nothing else until they are pressed again, or holding S for a backflip would brake as you land */ this.held = new Map(); this.taps = new Set(); // taps: presses not yet seen by a frame, so quick ones still count
    this.stick = { id: null, x0: 0, y0: 0, x: 0 }; this.tricks = new TrickPad(); this.gaze = new Gaze(); const { tricks, gaze } = this;
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
      const k = keyOf(e), job = jobOf(k); if (!e.repeat) wake(); // after changing track the race starts without a click, and browsers keep the sound off until a key is pressed
      if (!e.repeat) this.spent.delete(k); else if (this.spent.has(k)) { e.preventDefault(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const hand = handOf(k); if (!e.repeat && hand && hand !== tricks.hand && !tricks.on && performance.now() - tricks.gone < 400) { this.spent.add(k); e.preventDefault(); return; } // meant for a trick, but you had just landed: it does not brake or steer
      if (tricks.on && !this.down.has(k) && tricks.key(k)) { this.spent.add(k); e.preventDefault(); return; } // the other hand's keys do tricks in the air. One already held down before you took off goes on driving
      if (!e.repeat) { this.down.add(k); this.since.set(k, performance.now()); } if (!tricks.on && hand && ![...this.down].some((q) => handOf(q) && handOf(q) !== hand)) tricks.hand = hand; // the hand you drive with, once the other has let go
      if ((job === 'view' || job === 'spawn') && !e.repeat) press(job);
      if (job) { this.keys.add(job); if (!e.repeat) this.taps.add(job); e.preventDefault(); }
      if (!e.repeat && PRESS[k] && !(job && /closer|further/.test(PRESS[k]))) press(PRESS[k]); // leaves Ctrl+R, Ctrl+F and so on to the browser
      if (!e.repeat && HOLD[k]) { press(`${HOLD[k]}?`); clearTimeout(this.long); this.long = setTimeout(() => press(HOLD[k]), LONG); }
    });
    // A trick key pressed just as you leave the ground, before the stick is there, counts as well (and holding Space off a ramp opens Pro tricks)
    this.since = new Map(); tricks.shown = () => { if (this.down.has(' ') && !document.body.classList.contains('explore') && !document.body.classList.contains('bigair')) tricks.altKey = true; for (const k of [...this.down]) if (k !== ' ' && performance.now() - (this.since.get(k) || 0) < 300 && tricks.key(k)) { this.spent.add(k); this.down.delete(k); this.freed(k); } };
    this.freed = (k) => { const job = jobOf(k); if (![...this.down].some((q) => jobOf(q) === job)) this.keys.delete(job); }; // two keys can have the same job: letting go of W after a trick does not let go of the up arrow
    addEventListener('keyup', (e) => { const k = keyOf(e); tricks.letGo(k); this.down.delete(k); this.spent.delete(k); this.freed(k); if (HOLD[k]) clearTimeout(this.long); });
    addEventListener('contextmenu', (e) => e.preventDefault());
    const clear = () => { gaze.id = null; this.release(); };
    addEventListener('blur', clear);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });

    if (touch) document.body.classList.add('touch');
    else addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }); // whenever that is: a laptop with a touch screen may start with the mouse

    // Joystick: the base jumps to wherever the thumb lands on the left side.
    const zone = $('stick-zone'), base = $('stick'), knob = $('knob'), S = this.stick;
    zone.addEventListener('pointerdown', (e) => {
      if (S.id !== null) { if (gaze.down(e.pointerId, e.clientX, e.clientY)) zone.setPointerCapture?.(e.pointerId); return; } // a second finger there looks around
      wake(); S.id = e.pointerId; zone.setPointerCapture?.(e.pointerId); S.x0 = e.clientX; S.y0 = e.clientY; S.x = 0; S.k = parseFloat(base.style.getPropertyValue('--hs')) || 1; // its size, see Customise HUD
      base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; base.classList.add('on');
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== S.id) return;
      const far = REACH * S.k; S.x0 = drag(S.x0, e.clientX, far); S.y0 = drag(S.y0, e.clientY, far); base.style.left = `${S.x0}px`; base.style.top = `${S.y0}px`;
      let dx = e.clientX - S.x0, dy = e.clientY - S.y0; const l = Math.hypot(dx, dy); if (l > far) { dx *= far / l; dy *= far / l; }
      const x = Math.max(-1, Math.min(1, (e.clientX - S.x0) / far)), dead = 0.15;
      S.x = Math.abs(x) < dead ? 0 : touchCurve((Math.sign(x) * (Math.abs(x) - dead)) / (1 - dead));
      knob.style.transform = `translate(${dx / S.k}px, ${dy / S.k}px)`;
    });
    const drop = (e) => { if (e.pointerId === S.id) this.release(true); };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, drop);
    // Looking around (gaze.js): a finger on the picture, moving the mouse freely over it, dragging with left or right button, or clicking to lock the mouse for endless 360° free look
    const view = $('view'); this.view = view; this.mouse = { x: null, y: null, tap: null }; const M = this.mouse, locked = () => view && document.pointerLockElement === view;
    view?.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      const isMouse = e.pointerType === 'mouse' && !document.body.classList.contains('touch'), racing = document.body.dataset.screen === 'race';
      M.tap = isMouse && e.button === 0 && racing && !locked() ? [e.pointerId, e.clientX, e.clientY] : null;
      if (gaze.down(e.pointerId, e.clientX, e.clientY, locked() ? 0 : undefined) && !locked()) view.setPointerCapture?.(e.pointerId);
    });
    view?.addEventListener('pointermove', (e) => {
      if (locked()) { if (e.pointerId === gaze.id) gaze.step(e.pointerId, e.movementX, e.movementY); else gaze.free(e.movementX, e.movementY, true); return; }
      if (e.pointerId === gaze.id) { gaze.move(e.pointerId, e.clientX, e.clientY); M.x = e.clientX; M.y = e.clientY; return; }
      if (e.pointerType !== 'mouse' || document.body.classList.contains('touch') || document.body.dataset.screen !== 'race') { M.x = M.y = null; return; }
      if (M.x === null) { M.x = e.clientX; M.y = e.clientY; return; }
      const dx = e.clientX - M.x, dy = e.clientY - M.y; M.x = e.clientX; M.y = e.clientY;
      if (Math.hypot(dx, dy) < 650) gaze.free(dx, dy, false);
    });
    view?.addEventListener('pointerleave', () => { M.x = M.y = null; });
    view?.addEventListener('pointerup', (e) => {
      const t = M.tap; M.tap = null; gaze.up(e.pointerId);
      if (t && t[0] === e.pointerId && !locked() && Math.hypot(e.clientX - t[1], e.clientY - t[2]) < 6 && document.body.dataset.screen === 'race') {
        try { Promise.resolve(view.requestPointerLock?.()).catch(() => {}); } catch { /* pointer lock blocked */ }
      }
    });
    for (const type of ['pointercancel', 'lostpointercapture']) view?.addEventListener(type, (e) => { M.tap = null; gaze.up(e.pointerId); });
    document.addEventListener('pointerlockchange', () => { M.x = M.y = null; M.tap = null; if (!locked()) gaze.id = null; });
    if (zone) { zone.addEventListener('pointermove', (e) => gaze.move(e.pointerId, e.clientX, e.clientY)); for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, (e) => gaze.up(e.pointerId)); }
    this.dropStick = () => { S.id = null; S.x = 0; knob.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = ''; };

    this.pads = [['pedal-go', 'go'], ['pedal-brake', 'brake'], ['pad-use', 'use']].filter(([id]) => $(id));
    const light = () => { const on = [...this.held.values()].flat(); for (const [id, name] of this.pads) $(id).classList.toggle('on', on.includes(name)); };
    const round = () => this.pads.map(([id, name]) => { const r = $(id).getBoundingClientRect(); return { name, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; }).filter((p) => p.r > 12); // Use shrinks away while there is nothing to use
    this.spots = new Map(); // where each thumb on this side is
    // A thumb on a pedal can look around too: slide it well off the buttons and on, and the pedal stays down. sure: the thumbs that have been on a button since the last landing, as one that did a trick may be left anywhere
    this.sure = new Set(); const peek = (e, pads, held) => { const id = e.pointerId, x = e.clientX, y = e.clientY, mine = id === gaze.id, on = under(pads, x, y)[0]; if (on && !(mine && gaze.held && on === 'use')) { this.sure.add(id); gaze.up(id); return false; } if (mine) gaze.move(id, x, y); else if (held.length && this.sure.has(id)) gaze.down(id, x, y, 24); return mine && gaze.held; }; // while it looks, a swipe across Use does not press it
    // In the air the trick stick is where the pedals are (see trick-pad.js). A thumb keeps the pedal it was on, and a new one has the pedal back as it lands. A quick tap where Use was still uses the pickup
    this.spot = () => { if (!document.body.classList.contains('touch')) return null; for (const [id, names] of this.held) if (!(names.length === 1 && names[0] === 'use')) { const p = this.spots.get(id); if (p) return { id, x: p[0], y: p[1] }; } const p = round().find((q) => q.name === (settings.autogo ? 'brake' : 'go')); return p ? { x: p.x, y: p.y } : { x: innerWidth - 100, y: innerHeight - 100 }; };
    for (const [id, name] of [...this.pads, ['trick-zone', 'go']]) {
      const el = $(id), zone = id === 'trick-zone', off = (e) => { tricks.up(e.pointerId); gaze.up(e.pointerId); this.sure.delete(e.pointerId); this.spots.delete(e.pointerId); if (this.held.delete(e.pointerId)) light(); }; let pads = []; if (!el) continue;
      const at = (e, was) => { const now = under(pads, e.clientX, e.clientY, was); for (const n of now) if (!was?.includes(n)) this.taps.add(n); this.held.set(e.pointerId, now); light(); };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); el.setPointerCapture?.(e.pointerId); this.spots.set(e.pointerId, [e.clientX, e.clientY]); pads = round();
        if (tricks.on) { const use = pads.find((p) => p.name === 'use'); this.tap = use && Math.hypot(e.clientX - use.x, e.clientY - use.y) < use.r ? [e.pointerId, e.clientX, e.clientY, e.timeStamp] : null; this.held.set(e.pointerId, settings.autogo ? [] : ['go']); tricks.down(e.pointerId, e.clientX, e.clientY); return; } if (zone) return;
        el.classList.remove('on'); this.sure.add(e.pointerId); at(e); if (!this.held.get(e.pointerId).length) { this.held.set(e.pointerId, [name]); this.taps.add(name); light(); } });
      el.addEventListener('pointermove', (e) => { const was = this.held.get(e.pointerId); if (!was) return; this.spots.set(e.pointerId, [e.clientX, e.clientY]); if (tricks.on) { this.sure.delete(e.pointerId); gaze.up(e.pointerId); tricks.move(e.pointerId, e.clientX, e.clientY); return; } if (e.timeStamp - (this.sized || 0) > 250) { this.sized = e.timeStamp; pads = round(); } if (peek(e, pads, was)) return; if (was.length && e.timeStamp - tricks.gone < 900 && !under(pads, e.clientX, e.clientY).includes(was[0])) return; /* just landed: a thumb left where the last trick took it keeps its pedal, and does not find itself on the brake */ at(e, was); }); // a thumb can slide from one to the next without lifting
      el.addEventListener('pointerup', (e) => { const t = this.tap; if (t && t[0] === e.pointerId && Math.hypot(e.clientX - t[1], e.clientY - t[2]) < 14 && e.timeStamp - t[3] < 300) this.taps.add('use'); this.tap = null; off(e); }); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
    }
    // Mobile pop-up Pro tricks modifier button (held with the left thumb while the right thumb uses the trick stick)
    const altBtn = $('trick-alt');
    if (altBtn) {
      const altOff = (e) => { if (tricks.altTouch === e.pointerId) { tricks.altTouch = null; altBtn.classList.remove('on'); tricks.el?.classList.toggle('pro', tricks.alt); } };
      altBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); wake(); altBtn.setPointerCapture?.(e.pointerId); tricks.altTouch = e.pointerId; altBtn.classList.add('on'); tricks.el?.classList.toggle('pro', tricks.alt); });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) altBtn.addEventListener(type, altOff);
    }
  }
  release(stickOnly) {
    this.dropStick();
    if (!stickOnly) { clearTimeout(this.long); this.keys.clear(); this.down.clear(); this.spent.clear(); this.taps.clear(); this.tap = null; this.mouse.x = this.mouse.y = this.mouse.tap = null; if (this.view && document.pointerLockElement === this.view) try { document.exitPointerLock?.(); } catch {} this.held.clear(); this.spots.clear(); this.sure.clear(); this.tricks.thumb = this.tricks.eased = null; this.tricks.way = this.tricks.side = this.tricks.keyWay = this.tricks.keyHeld = 0; this.tricks.pushAt = -1e9; this.tricks.slide?.(0, 0); this.tricks.altTouch = null; this.tricks.altKey = this.tricks.altPad = false; $('trick-alt')?.classList.remove('on'); for (const [id] of this.pads) $(id).classList.remove('on'); }
  }
  read() {
    const taps = this.taps, on = (n) => this.keys.has(n) || taps.has(n) || [...this.held.values()].some((h) => h.includes(n)); this.taps = new Set();
    const gp = [...(navigator.getGamepads?.() || [])].find(Boolean), ax = gp && Math.abs(gp.axes[0]) > 0.12 ? gp.axes[0] : 0, b = (i) => gp?.buttons[i]?.value || 0;
    const brake = on('brake') || b(6) > 0.2 || b(1) > 0.5, bumper = b(4) > 0.5; if (bumper && !this.bumper) this.press('view'); this.bumper = bumper; const flag = b(8) > 0.5; if (flag && !this.flag) this.press('spawn'); this.flag = flag; const map = this.tricks.on ? 0 : (b(12) > 0.5) - (b(13) > 0.5); if (map && !this.map) this.press(map > 0 ? 'closer' : 'further'); this.map = map; /* on the ground the cross zooms the map while you explore, in the air it does tricks */
    return {
      response: 14 * scale(settings.sensitivity),
      steer: bend(this.stick.x || ax, settings.sensitivity) || (on('right') ? 1 : 0) - (on('left') ? 1 : 0),
      throttle: on('go') || (settings.autogo && !brake) ? 1 : Math.max(b(7), b(0)), brake, use: on('use') || b(2) > 0.5 || b(5) > 0.5 || (b(3) > 0.5 && !document.body.classList.contains('explore')), /* exploring, that one takes you back to try a jump again */ trick: this.tricks.take(gp), turn: this.tricks.turn, keep: this.tricks.keep,
    };
  }
}
