// Chance, for whatever has to come out the same on both screens in a race against a friend: which way the table
// tilts, what is in a present, how the balls break. In any other race it is plain Math.random.
let seed = 0;
export const setSeed = (s) => { seed = s >>> 0; };
export const seeded = () => seed !== 0;
// k: a number of its own for each thing that uses it, so one never upsets another
export function dice(k) {
  if (!seed) return Math.random; let a = (seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
