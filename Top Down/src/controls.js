// Keyboard, gamepad and touch, merged into one set of inputs:
// steer (-1..1), throttle, brake, turbo, use (the pickup you are holding).
import { settings } from './settings.js';

const $ = (id) => document.getElementById(id);
const KEYS = {
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'go', w: 'go', ArrowDown: 'brake', s: 'brake',
  ' ': 'turbo', e: 'use',
};
const PRESS = { Enter: 'enter', r: 'restart', p: 'pause', Escape: 'pause', m: 'mute', i: 'fps', ArrowLeft: 'left', ArrowRight: 'right' };
const REACH = 52; // how far the thumb moves for full lock, in pixels

// Sensitivity bends the middle of the range. Full lock is always full lock, so
// you can still start a drift on any setting.
export const bend = (x, sensitivity) => Math.sign(x) * Math.abs(x) ** (100 / sensitivity);

export class Controls {
  constructor({ touch, press, wake, holding = () => false }) {
    this.keys = new Set(); this.held = new Map(); this.taps = new Set(); // taps: presses not yet seen by a frame, so quick ones still count
    this.stick = { id: null, x0: 0, y0: 0, x: 0 };
    const key = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    addEventListener('keydown', (e) => {
      if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
      const k = key(e); if (!e.repeat) wake(); // after changing track the race starts without a click, and browsers keep the sound off until a key is pressed
      if (KEYS[k]) { this.keys.add(KEYS[k]); if (!e.repeat) this.taps.add(KEYS[k]); e.preventDefault(); }
      if (!e.repeat && PRESS[k] && !e.ctrlKey && !e.metaKey && !e.altKey) press(PRESS[k]); // leaves Ctrl+R, Ctrl+F and so on to the browser
    });
    addEventListener('keyup', (e) => this.keys.delete(KEYS[key(e)]));
    addEventListener('contextmenu', (e) => e.preventDefault());
    const clear = () => { this.keys.clear(); this.taps.clear(); this.release(); };
    addEventListener('blur', clear);

    if (touch) document.body.classList.add('touch');
    else addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, { once: true });

    // Joystick: the base jumps to wherever the thumb lands on the left side.
    const zone = $('stick-zone'), base = $('stick'), knob = $('knob'), S = this.stick;
    zone.addEventListener('pointerdown', (e) => {
      if (S.id !== null) return;
      wake(); S.id = e.pointerId; zone.setPointerCapture?.(e.pointerId); S.x0 = e.clientX; S.y0 = e.clientY; S.x = 0; S.k = parseFloat(base.style.getPropertyValue('--hs')) || 1; // its size, see Customise HUD
      base.style.left = `${e.clientX}px`; base.style.top = `${e.clientY}px`; base.classList.add('on');
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== S.id) return;
      let dx = e.clientX - S.x0, dy = e.clientY - S.y0; const l = Math.hypot(dx, dy);
      const far = REACH * S.k; if (l > far) { dx *= far / l; dy *= far / l; }
      const x = Math.max(-1, Math.min(1, (e.clientX - S.x0) / far)), dead = 0.12;
      S.x = Math.abs(x) < dead ? 0 : (Math.sign(x) * (Math.abs(x) - dead)) / (1 - dead);
      knob.style.transform = `translate(${dx / S.k}px, ${dy / S.k}px)`;
    });
    const drop = (e) => { if (e.pointerId === S.id) this.release(true); };
    zone.addEventListener('pointerup', drop); zone.addEventListener('pointercancel', drop);
    this.dropStick = () => { S.id = null; S.x = 0; knob.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = ''; };

    // #use is the older single button: it fires a held pickup, or turbo without one.
    this.pads = [['pedal-go', 'go'], ['pedal-brake', 'brake'], ['pad-turbo', 'turbo'], ['pad-use', 'use'], ['use', 'either']].filter(([id]) => $(id));
    for (const [id, job] of this.pads) {
      let name = job; const el = $(id), off = (e) => { this.held.delete(e.pointerId); el.classList.toggle('on', [...this.held.values()].includes(name)); };
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); if (job === 'either') name = holding() ? 'use' : 'turbo'; el.setPointerCapture?.(e.pointerId); this.held.set(e.pointerId, name); this.taps.add(name); el.classList.add('on'); });
      el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
    }
  }
  release(stickOnly) {
    this.dropStick();
    if (!stickOnly) { this.held.clear(); for (const [id] of this.pads) $(id).classList.remove('on'); }
  }
  read() {
    const taps = this.taps, on = (n) => this.keys.has(n) || taps.has(n) || [...this.held.values()].includes(n); this.taps = new Set();
    const gp = [...(navigator.getGamepads?.() || [])].find(Boolean), ax = gp && Math.abs(gp.axes[0]) > 0.12 ? gp.axes[0] : 0, b = (i) => gp?.buttons[i]?.value || 0;
    return {
      response: 14 * (settings.sensitivity / 100),
      steer: bend(this.stick.x || ax, settings.sensitivity) || (on('right') ? 1 : 0) - (on('left') ? 1 : 0),
      throttle: on('go') ? 1 : Math.max(b(7), b(0)), brake: on('brake') || b(6) > 0.2 || b(1) > 0.5, use: on('use') || b(2) > 0.5, turbo: on('turbo') || b(5) > 0.5 || b(3) > 0.5,
    };
  }
}
