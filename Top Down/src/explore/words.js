// What is said about a jump. Pure logic: from what happened (ride.js) to the words that pop up (board.js).
import { TRICKS } from '../tricks.js';
import { TIERS } from './ride.js';
import { bailed } from '../ui/sayings.js';

// The same five steps as TIERS: how long you were in the air. The first is said most often
const SAY = [['Nice air', 'Tidy', 'Up you go'], ['Wicked jump', 'Lovely stuff', 'Get in'], ['Big air', 'Superb'], ['Ridiculous effort', 'Absolutely bonkers'], ['WTF!']];
const ALSO = [[], [], ['That was aces', 'Textbook'], ['Somebody should have filmed that'], ['Physics would like a word']];
const OVER = { lava: 'the volcano', canyon: 'the canyon', runway: 'the runway', motorway: 'the motorway', jet: 'a jumbo', church: 'the church', tower: 'the church tower', hangar: 'the hangar', market: 'the supermarket', windmill: 'the windmill', barn: 'the barn', castle: 'the sandcastle', pumps: 'the petrol station', chalet: 'a chalet', house: 'a house', shop: 'the shops', terminal: 'the terminal', control: 'the control tower', stand: 'the football ground', store: 'a roof', bus: 'the buses', lorry: 'the lorries', cars: 'the car park', combine: 'the combines', digger: 'the diggers', logs: 'the logs', bales: 'the bales', bags: 'the luggage', icecream: 'the ice cream vans', hut: 'the beach huts', boat: 'the boats', groyne: 'the groynes', parasol: 'the sunshades', ferry: 'the ferry', water: 'the water', road: 'the road' };
export const TIMES = ['', '', 'Double ', 'Triple ', 'Quadruple ', 'Quintuple '];
const SPIN_L = 1 << 3, SPIN_R = 1 << 6, ROLL_L = 1 << 11, ROLL_R = 1 << 14;
const countWord = (n) => (n < TIMES.length ? TIMES[n] : `${n}\u00d7 `);

// Headline listing ALL landed flips, spins (360, 720, ...), barrel rolls, and tricks
export function stuntTitle(t) {
  if (!t) return '';
  const hasDir = t.front !== undefined || t.backs !== undefined;
  const front = hasDir ? t.front || 0 : (!t.back && t.loops) || 0;
  const backs = hasDir ? t.backs || 0 : (t.back && t.loops) || 0;
  const spinsL = t.spinsL ?? (t.did & SPIN_L ? 1 : 0);
  const spinsR = t.spinsR ?? (t.did & SPIN_R ? 1 : 0);
  const rollsL = t.rollsL ?? (t.did & ROLL_L ? 1 : 0);
  const rollsR = t.rollsR ?? (t.did & ROLL_R ? 1 : 0);
  const parts = [];
  if (front > 0) parts.push(`${countWord(front)}Front Flip`);
  if (backs > 0) parts.push(`${countWord(backs)}Backflip`);
  const spins = [spinsL, spinsR].filter((n) => n > 0).sort((a, b) => b - a);
  for (const n of spins) parts.push(`${n * 360}`);
  const rolls = [rollsL, rollsR].filter((n) => n > 0).sort((a, b) => b - a);
  for (const n of rolls) parts.push(`${countWord(n)}Barrel roll`);
  const did = t.did || 0;
  for (let k = 1; k < TRICKS.length; k++) {
    if (k === 3 || k === 6 || k === 11 || k === 14) continue; // spins and barrel rolls already listed above with counts
    if (did & (1 << k)) parts.push(TRICKS[k].short || TRICKS[k].name);
  }
  return parts.length ? `${parts.join(' + ')}!` : '';
}

// Which step a jump is on. A named one that takes some doing counts for more
export function tierOf(e) {
  if (e.J?.try === 5) return 4;
  let t = -1;
  for (let k = 0; k < TIERS.length; k++) if (e.time >= TIERS[k][0]) t = k;
  if (e.type === 'made') return Math.min(4, Math.max(0, t) + (e.J.try === 4 || e.J.try === 3 ? 1 : 0));
  return t < 0 && stuntTitle(e.tricked) ? 0 : t;
}
export function crossed(e) { const l = Object.keys(OVER).filter((k) => e.over.has(k)); if (l.includes('tower')) l.splice(l.indexOf('church') >= 0 ? l.indexOf('church') : 0, l.includes('church') ? 1 : 0); const words = l.slice(0, 2).map((k) => OVER[k]); if (e.count > 1) words.push(`${e.count} vehicles`); return words.length ? `Over ${words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]}` : ''; }

let turn = 0; const vary = (l) => (l.length ? l[turn % l.length] : '');
// { title, also, line, more, tier } for a jump that came off, or null if it is not worth a word
export function praise(e, made, all) {
  const tier = tierOf(e); if (tier < 0) return null; turn++;
  const shout = stuntTitle(e.tricked);
  const line = e.J ? `${e.J.name}, ${Math.round(e.dist)} m` : `${Math.round(e.dist)} m`, bits = [crossed(e), e.off !== undefined ? `Bounced off ${['a car', 'a van', 'a lorry', 'a bus', 'a police car'][e.off]}` : '', e.perfect ? 'Perfect landing' : '', e.record ? 'Your longest yet' : ''].filter(Boolean);
  return { title: shout || vary(SAY[tier]), also: shout ? (tier >= 1 ? vary(SAY[tier]) : '') : vary(ALSO[tier]), line, more: bits.join('. '), news: e.first ? (made === all ? 'Every jump on the island. Take a bow.' : `New jump: ${made} of ${all}`) : '', tier };
}
// A few plain words when it did not
export function excuse(e) {
  const J = e.J; if (e.type === 'lost') return e.where === 'lava' ? 'Too hot in there' : 'Out you come'; if (J.try === 5) return e.by ? `${e.by} m short. Nobody has ever made that one` : 'Nobody has ever made that one';
  if (e.fell && !e.by) return 'You got there. So did the bike. Just not together';
  if (e.much) return 'Too fast. Ease off a little before the ramp'; if (e.by) return e.by < 9 ? `Only ${e.by} m short` : `${e.by} m short. ${J.try === 4 ? 'Ride over the raked ground for more speed' : J.try === 3 ? 'A little faster' : 'Take a longer run-up'}`; return 'Stay straight off the ramp';
}
// He came off, or ended up in the water or the lava: no praise for that. title: what was said a moment ago, if it is still the same fall
export const jibe = (e, title = bailed()) => ({ title, line: e.type === 'bail' ? '' : e.J ? `${e.J.name}: ${excuse(e).replace(/^[A-Z]/, (l) => l.toLowerCase())}` : excuse(e) });
