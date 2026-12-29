// Customise HUD: everything on screen in a race can be dragged about, resized and made see-through.
// Where a thing goes is kept as a share of the free space, 0 to 1 each way, so it can never end up
// off the screen, whatever the screen. Upright and sideways are kept apart.
import { ICONS } from './icons.js';

const KEY = 'drift-hud', store = globalThis.localStorage, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SIZE = [0.5, 2], CLEAR = [0, 0.9]; // smallest and biggest, and how see-through
export const ITEMS = [
  { id: 'standing', name: 'Place and lap time', corner: true }, { id: 'gap', name: 'Gap to the next rider', corner: true }, { id: 'minimap', name: 'Map' }, { id: 'pause', name: 'Pause' }, { id: 'full', name: 'Full screen' },
  { id: 'spawn', name: 'Set a spawn point' }, { id: 'again', name: 'Back to it' }, // only while you explore
  { id: 'stick', name: 'Steering' }, { id: 'pedal-go', name: 'Go' }, { id: 'pedal-brake', name: 'Brake' }, { id: 'pad-use', name: 'Pickup' },
]; // corner: grows from its top left, as its words change length

// Saved choices, with anything odd left out
export function tidy(saved) {
  const out = { wide: {}, tall: {} }, num = (v, a, b, or) => (Number.isFinite(v) ? clamp(v, a, b) : or);
  for (const way of ['wide', 'tall']) for (const { id } of ITEMS) { const q = saved?.[way]?.[id]; if (q && typeof q === 'object') out[way][id] = { x: num(q.x, 0, 1, null), y: num(q.y, 0, 1, null), size: num(q.size, ...SIZE, 1), clear: num(q.clear, ...CLEAR, 0) }; }
  return out;
}
export const place = (share, size, room) => share * Math.max(0, room - size); // where its near edge goes
export const share = (edge, size, room) => (room - size < 1 ? 0 : clamp(edge / (room - size), 0, 1)); // and back again

const $ = (id) => document.getElementById(id);
export class Layout {
  constructor(hud, calls) {
    this.hud = hud; this.calls = calls; let saved = {}; try { saved = JSON.parse(store?.getItem(KEY)); } catch { /* unreadable: start again */ } this.saved = tidy(saved); this.at = 'standing'; this.open = false;
    addEventListener('resize', () => this.apply()); const words = new ResizeObserver(() => this.apply()); for (const q of ITEMS) if (q.corner && $(q.id)) words.observe($(q.id));
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(type, (e) => this.drag(type, e), true); // before the buttons themselves hear of it
    for (const [id, key] of [['layout-size', 'size'], ['layout-clear', 'clear']]) $(id).oninput = (e) => { this.mine()[key] = e.target.value / 100; this.apply(); this.save(); };
    this.apply();
  }
  get way() { return innerWidth < innerHeight * 0.9 ? 'tall' : 'wide'; }
  get items() { return ITEMS.filter((q) => $(q.id)?.getClientRects().length); }
  mine(id = this.at) { return (this.saved[this.way][id] ||= { x: null, y: null, size: 1, clear: 0 }); }
  save() { try { store?.setItem(KEY, JSON.stringify(this.saved)); } catch { /* private browsing: lasts until the page closes */ } }
  reset() { this.saved[this.way] = {}; this.save(); this.apply(); }

  // Where a thing would be if nobody had touched it
  natural(el) {
    for (const k of ['--hx', '--hy', '--hs']) el.style.removeProperty(k); const r = el.getBoundingClientRect(), w = el.offsetWidth || r.width, h = el.offsetHeight || r.height;
    return { x: (r.left + r.right) / 2 - w / 2, y: (r.top + r.bottom) / 2 - h / 2, w, h };
  }
  apply() {
    for (const { id, corner } of ITEMS) {
      const el = $(id), q = this.saved[this.way][id]; if (!el) continue; if (!q) { for (const k of ['--hx', '--hy', '--hs', '--ho']) el.style.removeProperty(k); if (id === 'stick') this.zone(null); continue; }
      el.style.setProperty('--ho', 1 - q.clear); const n = this.natural(el); if (!n.w) continue; const w = n.w * q.size, h = n.h * q.size, k = corner ? 0 : 0.5;
      const x = q.x === null ? clamp(n.x + (n.w - w) * k, 0, Math.max(0, innerWidth - w)) : place(q.x, w, innerWidth), y = q.y === null ? clamp(n.y + (n.h - h) * k, 0, Math.max(0, innerHeight - h)) : place(q.y, h, innerHeight);
      el.style.setProperty('--hx', `${(x - n.x - (n.w - w) * k).toFixed(1)}px`); el.style.setProperty('--hy', `${(y - n.y - (n.h - h) * k).toFixed(1)}px`); el.style.setProperty('--hs', q.size); if (id === 'stick') this.zone(q.x === null ? null : { x: x + w / 2, y });
    }
    if (this.open) this.show();
  }
  // The part of the screen that steers goes with the stick.
  zone(at) { const z = $('stick-zone').style; z.left = at && at.x > innerWidth / 2 ? '54%' : ''; z.height = at ? `${Math.max(innerHeight * 0.72, innerHeight - at.y + 24)}px` : ''; }

  /* ---------- The editor ---------- */
  // Stands in for a race, so there is something of everything to move about.
  begin() {
    const { hud } = this; this.open = true; const b = document.body, [n, th] = $('place').children; this.item = b.dataset.item || '';
    if (!n.textContent) { n.textContent = '1'; th.textContent = 'st'; hud.place = null; } if (!$('lap').textContent) { hud.set('lap', 'Lap 1/3'); hud.tick('0:12.34'); }
    if (!this.item && !b.classList.contains('explore')) { b.dataset.item = 'rocket'; $('pad-use').firstElementChild.innerHTML = ICONS.rocket; }
    if (!$('gap').classList.contains('show')) { const [num, label] = $('gap').children; num.textContent = '0.8s'; label.textContent = 'behind Turbo Tina'; $('gap').className = 'show'; }
    document.querySelector('#layout .card').style.translate = '';
    if (!this.items.some((q) => q.id === this.at)) this.at = this.items[0].id; this.apply();
  }
  end() { this.open = false; this.held = null; for (const q of ITEMS) $(q.id)?.classList.remove('picked'); document.body.classList.remove('dragging'); document.body.dataset.item = this.item; this.hud.item = undefined; $('gap').className = ''; this.calls.shown = null; }
  pick(d) { const L = this.items, i = L.findIndex((q) => q.id === this.at); this.at = L[(i + d + L.length) % L.length].id; this.show(); }
  show() {
    const q = this.saved[this.way][this.at] || { size: 1, clear: 0 }; $('layout-name').textContent = ITEMS.find((o) => o.id === this.at).name; for (const o of ITEMS) $(o.id)?.classList.toggle('picked', o.id === this.at);
    for (const [id, v] of [['layout-size', q.size], ['layout-clear', q.clear]]) { const el = $(id), n = Math.round(v * 100); el.value = n; el.style.setProperty('--at', (n - el.min) / (el.max - el.min)); el.nextElementSibling.textContent = `${n}%`; }
  }
  drag(type, e) {
    if (!this.open) return;
    if (type === 'pointerdown') {
      const card = e.target.closest?.('#layout .card'); // the panel itself can be pulled out of the way
      if (card) { if (this.held || e.target.closest('button, label')) return; const r = card.getBoundingClientRect(), [a, b] = (card.style.translate || '0px 0px').split(' ').map(parseFloat); this.held = { id: e.pointerId, card, x: e.clientX, y: e.clientY, a, b: b || 0, r }; return; }
      const el = e.target.closest?.(ITEMS.map((q) => `#${q.id}`).join()); if (!el || this.held) return; e.preventDefault(); e.stopImmediatePropagation();
      this.at = el.id; const r = el.getBoundingClientRect(); this.held = { id: e.pointerId, el, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, x: e.clientX, y: e.clientY, moved: false }; this.show(); return;
    }
    const H = this.held; if (!H || e.pointerId !== H.id) return; e.preventDefault(); e.stopImmediatePropagation();
    if (H.card) { if (type === 'pointermove') { const dx = clamp(e.clientX - H.x, -H.r.left, innerWidth - H.r.right), dy = clamp(e.clientY - H.y, -H.r.top, innerHeight - H.r.bottom); H.card.style.translate = `${H.a + dx}px ${H.b + dy}px`; } else this.held = null; return; }
    if (type === 'pointermove') { if (!H.moved && Math.hypot(e.clientX - H.x, e.clientY - H.y) < 5) return; H.moved = true; document.body.classList.add('dragging'); const q = this.mine(H.el.id); q.x = share(e.clientX - H.dx, H.w, innerWidth); q.y = share(e.clientY - H.dy, H.h, innerHeight); this.apply(); return; }
    this.held = null; document.body.classList.remove('dragging'); if (H.moved) this.save();
  }
}
