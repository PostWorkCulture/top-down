// What each car is good at, and what that does on the road. The car screen draws these as bars.
//
// Ratings run from 1 to 5 and 3 is the middle, which is how every car used to drive. Each car's
// five add up to 15, so nothing is simply better: test/stats.mjs checks that, and that lap times stay close.
// Weight is not listed here. It comes from MASS in crash.js, which decides who gives way in a shunt.
import { MASS } from './crash.js';

export const STATS = [['speed', 'Speed'], ['launch', 'Launch'], ['grip', 'Grip'], ['turbo', 'Boost'], ['weight', 'Weight']];

// In the same order as STYLES in cars/models.js
//  speed, launch, grip, turbo
const CARS = [
  [3, 3, 3, 3], // Trax: good at everything
  [5, 3, 1, 2], // Mustwang: flat out in a straight line, wide in the bends
  [5, 2, 4, 2], // Le Mental: fast and planted, once it is rolling
  [2, 4, 4, 2], // Stag: quick out of corners
  [2, 4, 5, 3], // Scorpion: sticks to anything, but weighs nothing
  [4, 1, 1, 4], // Juggernaut: a tank of nitro with a truck attached
  [4, 1, 3, 2], // Bonecrusher: takes a while to get going, and longer to stop
  [3, 3, 1, 5], // Stonx: slides everywhere, and gets the most out of a speed boost
  [5, 4, 2, 2], // Neon: the quickest, and twitchy with it
  [4, 4, 2, 1], // The Cops: made for the chase, not for tricks
  [4, 2, 3, 4], // Vicious: fast and bad-tempered
  [4, 5, 4, 1], // Apex: off the line like a shot, and light as a feather
  [5, 4, 3, 2], // Triple: the works bike, quick everywhere and easily knocked down
  [3, 5, 4, 2], // Roost: a rally bike, first away and at home on the rough
  // Motocross bikes: all at home on the rough and over jumps
  [4, 5, 2, 3], // Holeshot: the big four-stroke, first into the first bend and wide out of it
  [3, 4, 4, 3], // Scrub: the smaller four-stroke, good at all of it
  [4, 3, 2, 5], // Kicker: a two-stroke that does little until it comes on song, and then everything at once
  [2, 4, 5, 3], // Berm: the little two-stroke, slowest down a straight and quickest round a bend
  [3, 3, 4, 4], // Pinned: the middle four-stroke, steadier than the big one and held flat out for longer
  [4, 4, 4, 2], // Hush: electric, with all its shove there from nothing
  [5, 3, 3, 3], // Podium: the gold 450, the fastest of the bikes down a straight and ordinary at the rest
  [4, 2, 4, 4], // Blackout: a big two-stroke, slow away and then gone
];
// How much of what loose or slow ground costs a car it shrugs off: the motorbikes are built for nothing else
const ROUGH = { 12: 0.65, 13: 0.6, 14: 0.7, 15: 0.75, 16: 0.7, 17: 0.8, 18: 0.6, 19: 0.75, 20: 0.65, 21: 0.7 };
// How much harder it can come down off a jump and still call it a good landing: that is what all that suspension is for
const SOAK = { 12: 3, 13: 2.5, 14: 3, 15: 3, 16: 2.5, 17: 3, 18: 1.5, 19: 3, 20: 3, 21: 2.5 };
// What one step up is worth
export const STEP = { speed: 0.015, launch: 0.2, grip: 0.05, turbo: 0.12 };
const RIVAL = 0.5; // how much of it computer drivers get, so the tournament's cups stay as hard as they were set

const heavy = (m) => (m < 0.9 ? 1 : m < 0.98 ? 2 : m <= 1.05 ? 3 : m < 1.3 ? 4 : 5);
export const RATINGS = CARS.map(([speed, launch, grip, turbo], k) => ({ speed, launch, grip, turbo, weight: heavy(MASS[k]) }));

const drives = (share) => RATINGS.map((R, k) => { const by = (k) => 1 + (R[k] - 3) * STEP[k] * share; return { top: by('speed'), engine: by('launch'), grip: by('grip'), boost: by('turbo'), rough: ROUGH[k] || 0, soak: SOAK[k] || 0 }; });
const PLAIN = { top: 1, engine: 1, grip: 1, boost: 1, rough: 0, soak: 0 };
let own = drives(1), rival = drives(RIVAL);
export const handling = (style, person) => (person ? own : rival)[style] || PLAIN;
export function retune(step) { Object.assign(STEP, step); own = drives(1); rival = drives(RIVAL); } // for trying values out
