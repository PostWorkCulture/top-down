// The Garage Shop UI inside the #cars screen while exploring the island.
import { ITEMS } from './shop.js';
import { money } from './jobs.js';

const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

export class ShopBoard {
  constructor(shop, jobBoard, sound) {
    this.shop = shop; this.jobs = jobBoard; this.sound = sound; this.open = false;
    for (const id of ['shop-btn', 'shop-drawer']) document.getElementById(id)?.remove();
    const header = document.querySelector('#cars header'), cars = document.getElementById('cars');
    if (!header || !cars) return;
    this.btn = make('<button id="shop-btn" class="btn" type="button">Garage shop <b></b></button>');
    this.drawer = make('<aside id="shop-drawer" aria-label="Garage shop" hidden><header><h3>Garage shop</h3><span class="purse"></span><button class="round" type="button" aria-label="Close shop"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="items"></div></aside>');
    header.append(this.btn); cars.append(this.drawer);
    this.btn.onclick = () => { this.setOpen(!this.open); this.btn.blur(); };
    this.drawer.querySelector('header button').onclick = () => this.setOpen(false);
    this.drawer.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-item]'); if (!b) return;
      const id = b.dataset.item;
      if (this.shop.has(id)) { this.shop.toggle(id); this.sound?.one('thump', 0.2, 0, 1.4); }
      else if (this.shop.buy(id)) { this.jobs?.cash(false); this.sound?.one('whoosh', 0.22, 0, 1.5); }
      else this.sound?.one('thump', 0.16, 0, 0.7);
      this.render();
      if (e.detail === 0) (this.drawer.querySelector(`button[data-item="${id}"]:not(:disabled)`) || this.drawer.querySelector('header button'))?.focus({ preventScroll: true });
      else b.blur();
    });
    this.render();
  }
  setOpen(on) {
    this.open = !!on;
    if (this.drawer) this.drawer.hidden = !this.open;
    if (this.btn) this.btn.setAttribute('aria-expanded', String(this.open));
    if (this.open) {
      this.render();
      this.drawer?.querySelector('button[data-item]:not(:disabled), header button')?.focus({ preventScroll: true });
    }
  }
  render() {
    if (!this.btn || !this.drawer) return;
    const cash = this.shop.jobs?.cash || 0;
    this.btn.querySelector('b').textContent = money(cash);
    this.drawer.querySelector('.purse').textContent = `${money(cash)} · ${this.shop.count}/${ITEMS.length}`;
    const groups = [...new Set(ITEMS.map((q) => q.group))];
    this.drawer.querySelector('.items').innerHTML = groups.map((g) => `<section><h4>${g}</h4>${ITEMS.filter((q) => q.group === g).map((q) => {
      const owned = this.shop.has(q.id), active = this.shop.active(q.id), afford = cash >= q.price;
      const label = owned ? (active ? 'On' : 'Off') : money(q.price);
      const cls = owned ? (active ? 'btn main' : 'btn') : (afford ? 'btn main' : 'btn');
      return `<div class="shop-row${owned ? ' owned' : ''}"><div><b>${q.name}</b><small>${q.desc}</small></div><button class="${cls}" type="button" data-item="${q.id}"${!owned && !afford ? ' disabled' : ''}>${label}</button></div>`;
    }).join('')}</section>`).join('');
  }
}
