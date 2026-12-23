// Cars that shrink and grow for a few seconds (see Ray in hazards.js). Pure logic, no drawing.
//   c.size: how big it is now, 1 is normal   c.grown: -1 tiny, 1 huge, 0 normal   c.sizeT: seconds left   c.flat: seconds left squashed flat
// Tiny cars turn quicker, hold on better and pick up speed faster, but a huge one squashes them. Huge cars shove everybody aside, flatten
// anything soft in the way (solids with `crush`) and are not slowed by what they hit, but need more room.
export const BIG = { tiny: 0.55, huge: 1.7, secs: 6.5, warn: 1.3, squash: 1.1 };
export const plain = () => ({ size: 1, grown: 0, sizeT: 0, flat: 0, spare: 0, sizeOver: false, flattened: null, crushed: null });

// Returns whether that changed anything
export function resize(c, to, secs = BIG.secs) { const k = to === 'huge' ? 1 : -1, fresh = c.grown !== k; c.grown = k; c.sizeT = secs; return fresh; }
export function sized(c, dt) {
  if (c.sizeT > 0 && (c.sizeT -= dt) <= 0) { c.sizeT = c.grown = 0; c.sizeOver = true; }
  c.flat = Math.max(0, c.flat - dt); c.spare = Math.max(0, c.spare - dt);
  const goal = c.grown > 0 ? BIG.huge : c.grown < 0 ? BIG.tiny : 1; c.size += (goal - c.size) * Math.min(1, dt * 7); if (Math.abs(goal - c.size) < 0.004) c.size = goal;
}
// How far along the way to all small or all big, 0 to 1
export const small = (c) => (c.size < 1 ? (1 - c.size) / (1 - BIG.tiny) : 0), big = (c) => (c.size > 1 ? (c.size - 1) / (BIG.huge - 1) : 0);
export const weight = (c) => (c.size === 1 ? 1 : 1 + 2.2 * big(c) - 0.6 * small(c));
// What it does to the driving: [turning, grip, engine, top speed]
export function feel(c) { const s = small(c), b = big(c); return [1 + 0.28 * s - 0.08 * b, 1 + 0.35 * s, 1 + 0.35 * s + 0.1 * b, 1 + 0.07 * s]; }
// A huge car runs over a tiny one: flat for a moment, then it pops back up
export function flatten(c, by) { if (c.spare > 0) return; c.flat = BIG.squash; c.spare = 4; c.vx *= 0.6; c.vz *= 0.6; c.firm = Math.max(c.firm, 1.5); c.flattened = { by: by.id }; }
