// Customise HUD: everything on screen in a race can be dragged about, resized and made see-through.
// Where a thing goes is kept as a share of the free space, 0 to 1 each way, so it can never end up
// off the screen, whatever the screen. Upright and sideways are kept apart. The words that pop up go the same way: they are
// on a page of their own, one at a time and with something said, as most of them would be in the same place.
import { ICONS } from './icons.js';
import { LEARN } from '../rules.js';

const KEY = 'drift-hud', store = globalThis.localStorage, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SIZE = [0.5, 2], CLEAR = [0, 0.9], DEFAULT_CLEAR = 0.27; // smallest and biggest, how see-through, and default 3/10 transparency
const HUD_SCALES = [0.5, 0.6, 0.7, 0.85, 1, 1.15, 1.35, 1.55, 1.75, 2];
export const hudScale = (n) => HUD_SCALES[Math.max(1, Math.min(10, Math.round(n))) - 1];
export const hudUnscale = (s) => { let best = 5, gap = Infinity; HUD_SCALES.forEach((v, i) => { const d = Math.abs(v - s); if (d < gap) { gap = d; best = i + 1; } }); return best; };
export const ITEMS = [
  { id: 'standing', name: 'Place and lap time', free: 'Jumps made', corner: true }, { id: 'gap', name: 'Gap to the next rider', corner: true }, { id: 'minimap', name: 'Map' }, { id: 'ba-strip', name: 'Jumps progress' }, { id: 'pause', name: 'Pause' }, { id: 'full', name: 'Full screen' },
  { id: 'spawn', name: 'Set a spawn point' }, { id: 'again', name: 'Back to it' }, // only while you explore
  { id: 'stick', name: 'Steering' }, { id: 'pedal-go', name: 'Go' }, { id: 'pedal-brake', name: 'Brake' }, { id: 'pad-use', name: 'Pickup', free: 'Jump' },
  { id: 'wow', name: 'Jump comments', pop: true }, { id: 'leap', name: 'The jump ahead', pop: true }, { id: 'pin-bar', name: 'Pinned waypoint', pop: true }, { id: 'shout', name: 'Start and finish', pop: true }, { id: 'note', name: 'Short messages', pop: true }, { id: 'tricks', name: 'Trick dial', pop: true }, { id: 'trick-alt', name: 'Pro tricks button', pop: true }, { id: 'keys', name: 'Key reminders', pop: true },
]; // corner: grows from its top left, as its words change length. free: what it is while you explore. pop: only there now and then
// Words at the side of the screen line up with it, and are kept narrow enough to leave the middle free (see style.css)
export const sideOf = (x) => (x === null ? '' : x < 0.3 ? 'left' : x > 0.7 ? 'right' : 'mid');
// Something for each to say while you move it
const SAY = {
  wow(el) { ['Big air', 'That was aces', 'Rush Hour, 71 m', 'Over the motorway. Perfect landing', 'New jump: 1 of 47'].forEach((t, k) => { el.children[k].textContent = t; }); el.className = 't2'; },
  leap(el) { if (el.querySelector('b').textContent) return; const [b, s] = el.firstChild.children, [band, needle] = el.children[1].children; b.textContent = 'Rush Hour'; s.textContent = 'Easy'; el.lastChild.textContent = '48 m over the motorway'; el.style.setProperty('--grade', '#5b9a56'); band.style.left = '20%'; band.style.right = '0'; needle.style.left = '44%'; },
  'pin-bar'(el) { const [b, em] = [el.querySelector('b'), el.querySelector('em')]; if (b && !b.textContent) b.textContent = 'Jumbo'; if (em && !em.textContent) em.textContent = '340 m'; },
  shout(el) { el.firstElementChild.textContent = 'Go'; el.className = 'go'; },
  note(el, free) { el.textContent = free ? 'Rush Hour: 4 m short. So close' : document.body.classList.contains('touch') ? 'Close view' : 'Hold R to restart'; },
};

// Saved choices, with anything odd left out
export function tidy(saved) {
  const out = { wide: {}, tall: {} }, num = (v, a, b, or) => (Number.isFinite(v) ? clamp(v, a, b) : or);
  for (const way of ['wide', 'tall']) for (const { id } of ITEMS) { const q = saved?.[way]?.[id]; if (q && typeof q === 'object') out[way][id] = { x: num(q.x, 0, 1, null), y: num(q.y, 0, 1, null), size: num(q.size, ...SIZE, 1), clear: num(q.clear, ...CLEAR, DEFAULT_CLEAR) }; }
  return out;
}
export const EDGE = 12; // pixels: words are not put right against the edge of the screen
export const place = (share, size, room) => share * Math.max(0, room - size); // where its near edge goes
export const share = (edge, size, room) => (room - size < 1 ? 0 : clamp(edge / (room - size), 0, 1)); // and back again

const $ = (id) => document.getElementById(id);
export class Layout {
  constructor(hud, calls) {
    this.hud = hud; this.calls = calls; let saved = {}; try { saved = JSON.parse(store?.getItem(KEY)); } catch { /* unreadable: start again */ } this.saved = tidy(saved); this.at = 'standing'; this.open = false;
    this.pops = false; this.was = null; addEventListener('resize', () => this.apply()); const words = new ResizeObserver((l) => this.apply(l.map((e) => e.target.id))); for (const q of ITEMS) if ((q.corner || q.pop) && $(q.id)) words.observe($(q.id));
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(type, (e) => this.drag(type, e), true); // before the buttons themselves hear of it
    addEventListener('click', (e) => { if (this.open && !e.target.closest?.('#layout .card')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    $('layout-size').oninput = (e) => { this.mine().size = hudScale(+e.target.value); this.apply(); this.save(); };
    $('layout-clear').oninput = (e) => { this.mine().clear = +e.target.value * 0.09; this.apply(); this.save(); };
    this.apply();
  }
  get way() { return innerWidth < innerHeight * 0.9 ? 'tall' : 'wide'; }
  get free() { return document.body.classList.contains('explore'); }
  get items() { return ITEMS.filter((q) => !!q.pop === this.pops && $(q.id)?.getClientRects().length && (q.id !== 'keys' || this.hud.runs < LEARN)); }
  mine(id = this.at) { return (this.saved[this.way][id] ||= { x: null, y: null, size: 1, clear: DEFAULT_CLEAR }); }
  save() { try { store?.setItem(KEY, JSON.stringify(this.saved)); } catch { /* private browsing: lasts until the page closes */ } }
  reset() { this.saved[this.way] = {}; this.save(); this.apply(); this.dodge(); }

  // Where a thing would be if nobody had touched it
  natural(el) {
    for (const k of ['--hx', '--hy', '--hs']) el.style.removeProperty(k); const r = el.getBoundingClientRect(), w = el.offsetWidth || r.width, h = el.offsetHeight || r.height;
    return { x: (r.left + r.right) / 2 - w / 2, y: (r.top + r.bottom) / 2 - h / 2, w, h };
  }
  // only: just these, as their words have changed
  apply(only) {
    for (const { id, corner, pop } of ITEMS) {
      if (only && !only.includes(id)) continue; const el = $(id), q = this.saved[this.way][id]; if (!el) continue; if (!q) { for (const k of ['--hx', '--hy', '--hs', '--ho']) el.style.removeProperty(k); delete el.dataset.put; if (id === 'stick') this.zone(null); if (id === 'tricks') this.reach(null); continue; }
      if (pop) { this.popped(el, q); continue; }
      el.style.setProperty('--ho', 1 - q.clear); const n = this.natural(el); if (!n.w) continue; const w = n.w * q.size, h = n.h * q.size, k = corner ? 0 : 0.5;
      const x = q.x === null ? clamp(n.x + (n.w - w) * k, 0, Math.max(0, innerWidth - w)) : place(q.x, w, innerWidth), y = q.y === null ? clamp(n.y + (n.h - h) * k, 0, Math.max(0, innerHeight - h)) : place(q.y, h, innerHeight);
      el.style.setProperty('--hx', `${(x - n.x - (n.w - w) * k).toFixed(1)}px`); el.style.setProperty('--hy', `${(y - n.y - (n.h - h) * k).toFixed(1)}px`); el.style.setProperty('--hs', q.size); if (id === 'stick') this.zone(q.x === null ? null : { x: x + w / 2, y });
    }
    if (this.open) this.show();
  }
  // These slide in and out, so where they are just now says nothing: it goes by where the page has put them
  popped(el, q) {
    const S = el.style, side = sideOf(q.x); S.setProperty('--ho', 1 - q.clear); S.setProperty('--hs', q.size); if (side) el.dataset.put = side; else delete el.dataset.put; const W = el.offsetWidth, H = el.offsetHeight; if (!W) return;
    const w = W * q.size, h = H * q.size, x0 = el.offsetLeft - (w - W) / 2, y0 = el.offsetTop - (h - H) / 2, dial = el.id === 'tricks', x = q.x !== null ? EDGE + place(q.x, w, innerWidth - 2 * EDGE) : dial ? x0 : clamp(x0, 0, Math.max(0, innerWidth - w)), y = q.y !== null ? EDGE + place(q.y, h, innerHeight - 2 * EDGE) : dial ? y0 : clamp(y0, 0, Math.max(0, innerHeight - h));
    S.setProperty('--hx', `${(x - x0).toFixed(1)}px`); S.setProperty('--hy', `${(y - y0).toFixed(1)}px`); if (dial) this.reach(side ? { x: x + w / 2, y } : null);
  }
  // The part of the screen that steers goes with the stick.
  zone(at) { const z = $('stick-zone').style; z.left = at && at.x > innerWidth / 2 ? '54%' : ''; z.height = at ? `${Math.max(innerHeight * 0.72, innerHeight - at.y + 24)}px` : ''; $('trick-zone').style.right = z.left ? '46%' : ''; }
  // And the part for tricks is as tall as it takes to have the dial in it
  reach(at) { $('trick-zone').style.height = at ? `${Math.max(innerHeight * 0.76, innerHeight - at.y + 12)}px` : ''; }

  /* ---------- The editor ---------- */
  // Stands in for a race, so there is something of everything to move about.
  begin() {
    const { hud } = this; this.open = true; const b = document.body, [n, th] = $('place').children; this.item = b.dataset.item || '';
    if (!n.textContent) { n.textContent = '1'; th.textContent = 'st'; hud.place = null; } if (!$('lap').textContent) { hud.set('lap', 'Lap 1/3'); hud.tick('0:12.34'); }
    if (!this.item && !b.classList.contains('explore') && !b.classList.contains('bigair')) { b.dataset.item = 'rocket'; $('pad-use').firstElementChild.innerHTML = ICONS.rocket; }
    if (!$('gap').classList.contains('show')) { const [num, label] = $('gap').children; num.textContent = '0.8s'; label.textContent = 'behind Turbo Tina'; $('gap').className = 'show'; }
    this.was = ITEMS.filter((q) => SAY[q.id] && $(q.id)).map((q) => { const el = $(q.id), w = [el, el.innerHTML, el.className.replace(/\bshow\b/, '').trim(), el.style.getPropertyValue('--grade')]; SAY[q.id](el, this.free); return w; });
    if (b.classList.contains('touch') && !$('tricks').dataset.put) { const r = $('pedal-go').getBoundingClientRect(), R = 100, S = $('tricks').style; if (r.width) { S.left = `${clamp(r.left + r.width / 2, R, innerWidth - R)}px`; S.top = `${clamp(r.top + r.height / 2, R, innerHeight - R)}px`; } } // it comes up under your thumb
    document.querySelector('#layout .card').style.translate = ''; this.tab(this.pops);
  }
  // Two pages: what is always there, and what pops up
  tab(pops) {
    this.pops = pops; document.body.classList.toggle('pops', pops); $('layout-fixed').setAttribute('aria-pressed', !pops); $('layout-pops').setAttribute('aria-pressed', pops);
    if (!this.items.length) return;
    if (!this.items.some((q) => q.id === this.at)) this.at = this.items[0].id; this.apply(); this.dodge();
  }
  // The panel gets out of the way of what you have picked, as far as there is room for both
  dodge() {
    if (!this.open) return; const card = document.querySelector('#layout .card'), c = card.getBoundingClientRect(), p = $(this.at).getBoundingClientRect(), E = 8, G = 14, W = Math.max(E, innerWidth - c.width - E), H = Math.max(E, innerHeight - c.height - E), [a, b] = (card.style.translate || '0px 0px').split(' ').map(parseFloat); let best = null, least = Infinity;
    for (const u of [c.left, p.left - c.width - G, p.right + G, E, W]) for (const v of [c.top, p.top - c.height - G, p.bottom + G, E, H]) { const x = clamp(u, E, W), y = clamp(v, E, H), over = Math.max(0, Math.min(x + c.width, p.right + G - 2) - Math.max(x, p.left - G + 2)) * Math.max(0, Math.min(y + c.height, p.bottom + G - 2) - Math.max(y, p.top - G + 2)), bad = over * 10 + Math.hypot(x - c.left, y - c.top); if (bad < least - 0.5) { least = bad; best = [x, y]; } }
    card.style.translate = `${a + best[0] - c.left}px ${(b || 0) + best[1] - c.top}px`;
  }
  end() { this.open = false; this.held = null; for (const q of ITEMS) $(q.id)?.removeAttribute('data-picked'); for (const [el, html, cls, grade] of this.was || []) { el.innerHTML = html; el.className = cls; if (grade) el.style.setProperty('--grade', grade); } this.was = null; document.body.classList.remove('dragging', 'pops'); document.body.dataset.item = this.item; this.hud.item = undefined; $('gap').className = ''; this.calls.shown = null; }
  pick(d) { const L = this.items, i = L.findIndex((q) => q.id === this.at); this.at = L[(i + d + L.length) % L.length].id; this.show(); this.dodge(); }
  show() {
    const q = this.saved[this.way][this.at] || { size: 1, clear: DEFAULT_CLEAR }; const it = ITEMS.find((o) => o.id === this.at); $('layout-name').textContent = (this.free && it.free) || (document.body.classList.contains('bigair') && it.id === 'pad-use' ? 'Jump' : it.name); for (const o of ITEMS) $(o.id)?.toggleAttribute('data-picked', o.id === this.at);
    for (const [id, n, min, max] of [['layout-size', hudUnscale(q.size), 1, 10], ['layout-clear', Math.round(q.clear / 0.09), 0, 10]]) { const el = $(id), off = min === 0 && !n; el.value = n; el.style.setProperty('--at', (n - min) / (max - min)); el.setAttribute('aria-valuetext', off ? 'Off' : `${n} out of ${max}`); el.nextElementSibling.textContent = off ? 'Off' : `${n}/${max}`; }
  }
  drag(type, e) {
    if (!this.open) return;
    if (type === 'pointerdown') {
      const card = e.target.closest?.('#layout .card'); // the panel itself can be pulled out of the way
      if (card) { if (this.held || e.target.closest('button, label')) return; const r = card.getBoundingClientRect(), [a, b] = (card.style.translate || '0px 0px').split(' ').map(parseFloat); this.held = { id: e.pointerId, card, x: e.clientX, y: e.clientY, a, b: b || 0, r }; return; }
      if (!this.items.length) return;
      const el = e.target.closest?.(this.items.map((q) => `#${q.id}`).join()); if (!el || this.held) return; e.preventDefault(); e.stopImmediatePropagation();
      this.at = el.id; const r = el.getBoundingClientRect(); this.held = { id: e.pointerId, el, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, fx: (e.clientX - r.left) / r.width, fy: (e.clientY - r.top) / r.height, x: e.clientX, y: e.clientY, moved: false }; this.show(); return;
    }
    const H = this.held; if (!H || e.pointerId !== H.id) return; e.preventDefault(); e.stopImmediatePropagation();
    if (H.card) { if (type === 'pointermove') { const dx = clamp(e.clientX - H.x, -H.r.left, innerWidth - H.r.right), dy = clamp(e.clientY - H.y, -H.r.top, innerHeight - H.r.bottom); H.card.style.translate = `${H.a + dx}px ${H.b + dy}px`; } else this.held = null; return; }
    if (type === 'pointermove') { if (!H.moved && Math.hypot(e.clientX - H.x, e.clientY - H.y) < 5) return; H.moved = true; document.body.classList.add('dragging'); const q = this.mine(H.el.id); if (this.pops) { const r = H.el.getBoundingClientRect(); H.w = r.width; H.h = r.height; H.dx = H.fx * H.w; H.dy = H.fy * H.h; } /* at the side its words take up less room */ const E = this.pops ? EDGE : 0; q.x = share(e.clientX - H.dx - E, H.w, innerWidth - 2 * E); q.y = share(e.clientY - H.dy - E, H.h, innerHeight - 2 * E); this.apply(); return; }
    this.held = null; document.body.classList.remove('dragging'); if (H.moved) { this.save(); this.dodge(); }
  }
}
