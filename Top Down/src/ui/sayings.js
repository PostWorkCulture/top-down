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
export const missedIt = () => pick(LOST.filter((s) => !s.startsWith('They')));
