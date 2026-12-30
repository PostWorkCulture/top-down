// The Garage Shop: things to spend your island cash on. Upgrades improve free-roam riding, flair adds visual and sound effects you can switch on or off,
// and Map Drop lets you fast-travel to any spot on the big map. Pure logic, no drawing; shop-board.js draws the shop inside the garage.
export const ITEMS = [
  // Upgrades (always on once bought, toggleable if you want stock feel)
  { id: 'shocks', group: 'Upgrades', name: 'Soft Shocks', price: 120, desc: 'Softer landings and easier sweet-spot boosts off big hills.' },
  { id: 'hop', group: 'Upgrades', name: 'Quick Hop', price: 150, desc: 'Stronger jump button for clearing ledges and curbs cleanly.' },
  { id: 'turbo', group: 'Upgrades', name: 'Turbo Tank', price: 180, desc: 'Boosts last 35% longer off speed arrows and clean landings.' },
  { id: 'knobbies', group: 'Upgrades', name: 'Off-Road Knobbies', price: 200, desc: 'Extra grip and speed on grass, sand, dirt, and snow.' },
  // Flair (buy once, toggle on or off anytime)
  { id: 'horn', group: 'Flair', name: 'Party Horn', price: 60, desc: 'Cheerful honk on big landings that makes nearby riders hop.' },
  { id: 'smoke', group: 'Flair', name: 'Gold Smoke', price: 80, desc: 'Warm golden tyre smoke when you kick the back wheel out.' },
  { id: 'fireworks', group: 'Flair', name: 'Landing Fireworks', price: 90, desc: 'Fireworks and confetti burst whenever you clear a named jump.' },
  { id: 'neon', group: 'Flair', name: 'Neon Trail', price: 110, desc: 'Electric blue sparks streaming off your bike in flight and boost.' },
  // Convenience
  { id: 'drop', group: 'Map', name: 'Map Drop', price: 250, desc: 'Tap anywhere on the big map to drop straight there, not just jumps.' },
];

const KEY = 'drift-shop';
const VALID = new Set(ITEMS.map((q) => q.id));

export class Shop {
  constructor(jobs, { store = jobs?.store ?? globalThis.localStorage } = {}) {
    this.jobs = jobs; this.store = store; this.state = this.load();
  }
  load() {
    try {
      const s = JSON.parse(this.store?.getItem(KEY)) || {};
      const owned = {}, on = {};
      for (const id of Object.keys(s.owned || {})) if (VALID.has(id) && s.owned[id]) owned[id] = true;
      for (const id of Object.keys(owned)) on[id] = s.on?.[id] !== false;
      return { owned, on };
    } catch { return { owned: {}, on: {} }; }
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify(this.state)); } catch { /* private browsing */ } }
  has(id) { return !!this.state.owned[id]; }
  active(id) { return !!this.state.owned[id] && this.state.on[id] !== false; }
  canBuy(id) {
    const item = ITEMS.find((q) => q.id === id);
    return !!(item && !this.has(id) && (this.jobs?.cash || 0) >= item.price);
  }
  buy(id) {
    const item = ITEMS.find((q) => q.id === id);
    if (!item || this.has(id) || !this.jobs || this.jobs.cash < item.price) return false;
    if (this.jobs.fine(item.price) !== item.price) return false;
    this.state.owned[id] = true; this.state.on[id] = true; this.save(); return true;
  }
  toggle(id) {
    if (!this.has(id)) return false;
    this.state.on[id] = !this.active(id); this.save(); return this.active(id);
  }
  get count() { return Object.keys(this.state.owned).length; }
  // Riding modifiers applied in ride.js when active on the player's bike
  get mods() {
    return {
      soak: this.active('shocks') ? 6 : 0,
      hop: this.active('hop') ? 1.18 : 1,
      boost: this.active('turbo') ? 1.35 : 1,
      rough: this.active('knobbies') ? 0.45 : 0,
    };
  }
}
