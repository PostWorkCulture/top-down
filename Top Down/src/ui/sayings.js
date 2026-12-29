// What the results screen says to you. Winning is one word. Anything else is asking for it.
export const SECOND = '2nd is the first loser';
export const LOST = [
  'That... was awful',
  'Word on the street is, you suck',
  'Nice try, I guess',
  'Did you get distracted?',
  'They owned you',
  'You took the L in a big way there',
  'Is that all you got?',
  'Lame.. just lame.',
  'I thought you\'d played this before?',
  'Bro.... I mean...',
  'You gotta do better than that man',
];
let last = '';
const pick = (list) => (last = list.filter((s) => s !== last)[Math.floor(Math.random() * (list.length - (list.includes(last) ? 1 : 0)))]); // never the same one twice running
export const verdict = (place) => (place === 0 ? 'Winner' : place === 1 ? SECOND : pick(LOST));
// Alone against the clock there is no "they"
const ALONE = LOST.filter((s) => !s.startsWith('They'));
export const missedIt = () => pick(ALONE);

// Coming off the bike while exploring. All of them go by before any is heard again
export const FELL = ['Bailed', 'Nice try', 'Ooops', 'What was that!?', 'Lame', 'Nearly, I guess', 'Ouch!', ...ALONE];
let deck = [], before = '';
export function bailed(dice = Math.random) {
  if (!deck.length) deck = FELL.map((s) => [s === before ? 1 : dice(), s]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  return (before = deck.shift());
}
