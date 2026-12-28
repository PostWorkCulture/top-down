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
  [5, 4, 3, 2], // Ton Up: a racing motorbike, quick everywhere and easily knocked down
  [3, 5, 4, 2], // Roost: a scrambler, first away and at home on the rough
];
// How much of what loose or slow ground costs a car it shrugs off: the scrambler is built for it
const ROUGH = { 13: 0.6 };
// What one step up is worth
export const STEP = { speed: 0.015, launch: 0.2, grip: 0.05, turbo: 0.12 };
const RIVAL = 0.5; // how much of it computer drivers get, so the tournament's cups stay as hard as they were set

const heavy = (m) => (m < 0.9 ? 1 : m < 0.98 ? 2 : m <= 1.05 ? 3 : m < 1.3 ? 4 : 5);
export const RATINGS = CARS.map(([speed, launch, grip, turbo], k) => ({ speed, launch, grip, turbo, weight: heavy(MASS[k]) }));

const drives = (share) => RATINGS.map((R, k) => { const by = (k) => 1 + (R[k] - 3) * STEP[k] * share; return { top: by('speed'), engine: by('launch'), grip: by('grip'), boost: by('turbo'), rough: ROUGH[k] || 0 }; });
const PLAIN = { top: 1, engine: 1, grip: 1, boost: 1, rough: 0 };
let own = drives(1), rival = drives(RIVAL);
export const handling = (style, person) => (person ? own : rival)[style] || PLAIN;
export function retune(step) { Object.assign(STEP, step); own = drives(1); rival = drives(RIVAL); } // for trying values out
