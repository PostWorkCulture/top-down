// Crazy golf. x = east, z = south (towards the camera). The course is a green terrace at
// y = 0 with the beach below it on the left and in front. Up past the first tee and into
// the shark, round the back and under the lighthouse, loose through the big bunker, off
// the terrace on to the sand, under the pier and back up a pipe.
// Same format as pool.js.
const SAND = -15;
export default {
  id: 'golf',
  pace: 0.98,
  name: 'Crazy golf',
  laps: 4,
  clean: true, dry: true, fall: -50, top: [-156, -312, 176, 192], bits: { gnome: 'shard', golfballs: 'chalk', icecream: 'milk' },
  points: [
    [30, 128, 0, { surf: 'tarmac', edge: 'wall', land: 'turf', bridge: false, drop: false }],
    [30, 74, 0],
    [31, 14, 0],
    [56, -46, 0, { jump: true }], // the volcano fires you up on to the cliff
    [112, -91, 14],
    [134, -150, 14],
    [113, -212, 14],
    [62, -256, 14, { mark: 'arrow' }],
    [6, -262, 14.6, { jump: true, gap: 36 }], // off the cliff
    [-49, -260, 0],
    [-91, -219, 0],
    [-100, -164, 0.3, { wild: 46, surf: 'sand' }], // the big bunker
    [-96, -116, 0.3],
    [-93, -74, 1.2, { wild: false, surf: 'tarmac' }],
    [-95, -32, 1.2],
    [-110, 16, 1.4, { jump: true }], // off the terrace
    [-156, 50, SAND, { wild: 56, surf: 'sand' }], // the beach
    [-181, 96, SAND],
    [-183, 146, SAND],
    [-160, 200, SAND],
    [-112, 240, SAND],
    [-62, 262, SAND + 0.3, { wild: false, surf: 'tarmac' }],
    [-12, 286, SAND + 0.3],
    [28, 254, SAND + 0.3, { jump: true }], // the whale spouts you back up on to the terrace. The bend ends well before the ramp: a car put back after a miss starts on the straight
    [31, 144, 0.4],
  ],
  ground: [
    { field: true, path: [[-103, -174, 0.35], [-100, -116, 0.35], [-95, -94, 0.35]], r: 31, surf: 'sand', land: 'turf', wave: 0.5, bumps: [[-122, -104, 18, 3], [-70, -152, 13, 2.4], [-128, -160, 13, 2]] },
    { box: [-156, -312, 176, 10], y: -0.4, holes: [[-40, -163, 17]] }, { box: [-112, 10, 176, 182], y: -0.4 }, { box: [-262, -60, 210, 318], y: SAND },
    { pool: true, x: -40, z: -163, r: 19, y: -3.4 },
  ],
  solids: [
    { kind: 'ball', x: -84, z: -124, r: 7, h: 14 }, { kind: 'rake', x: -122, z: -140, w: 5, d: 40, h: 4, turn: 0.3 }, { kind: 'pin', x: -117, z: -108, r: 2.6, h: 34 },
    { kind: 'castle', x: -212, z: 88, r: 15, h: 15 }, { kind: 'bucket', x: -154, z: 118, r: 9, h: 17 }, { kind: 'deckchair', x: -204, z: 182, w: 15, d: 24, h: 13, turn: 0.4 }, { kind: 'rock', x: -138, z: 180, r: 9, h: 8 },
    { kind: 'post', x: -93, z: 208, r: 3.4, h: 14 }, { kind: 'post', x: -73, z: 208, r: 3.4, h: 14 }, { kind: 'post', x: -93, z: 302, r: 3.4, h: 14 }, { kind: 'post', x: -73, z: 302, r: 3.4, h: 14 },
  ],
  roofs: [{ kind: 'pier', x: -83, z: 266, w: 26, d: 148, turn: 0 }],
  covers: [{ kind: 'shark', u: [13.3, 13.5] }],
  routes: [
    { name: 'Windmill', from: 1.84, to: 7.05, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'turf', bridge: true, ai: 0.25, points: [[37, -40, 2.6], [37, -81, 6], [46, -121, 9], [55, -156, 11, { edge: 'drop' }], [76, -213, 13.6]] },
    { name: 'Water hop', from: 7.5, to: 13.8, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'turf', ai: 0.25, points: [[-5.1, -240, 11], [-17.2, -208.2, 3, { jump: true }], [-60.5, -161.9, 1.4], [-45.5, -89.5, 0.6]] },
  ],
  hazards: [
    { kind: 'mover', way: 'sweep', look: 'sails', route: 0, at: 0.44, from: -12, to: 12, period: 2.4, secs: 1.75, lift: 3.4, r: 2.6, tall: 7 },
    { kind: 'mover', way: 'cross', look: 'putt', u: 23.94, side: 1, from: 30, to: 26, period: 5, speed: 20, r: 3, tall: 5, at: 2.2, soft: true },
    { kind: 'mover', way: 'chase', look: 'giant', from: 0, speed: 46, sway: 2, r: 7, tall: 12 }, // the last lap: the giant ball rolls off its stand
  ],
  spills: [],
  heights: [[0.3, 0], [1.62, 10.5], [1.72, 10.5], [2.61, 4.9], [4.03, 4.9], [4.85, 0.7], [6.22, 0.7], [6.5, 0], [13.66, 0], [14.49, 2.8], [15, 2.8], [15.02, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[4.98, ['double'], 0.77]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[-158.9, 201.5, 0.74, 'table', 0.68], [-184.1, 112.2, 1.5, 'double', 0.68]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0xdcc088, 0xb0905a], g: 'none', r: 0.95 }, // what the jumps are made of (see mounds.js)
  camber: [[21.12, 23.13, 0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  wide: [[4.55, 6.3, 3.2]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.2, lat: 4 }, { u: 6.27, lat: -4 }, { u: 13.2, lat: -4 }, { u: 18.3, lat: -6 }, { route: 0, at: 0.8 }, { route: 1, at: 0.82 }, { route: 0, at: 0.26 }, { route: 1, at: 0.6 }],
  boosts: [{ u: 1.35, lat: 5 }, { u: 9.6, lat: -5 }, { route: 0, at: 0.62, lat: 2.3 }],
  smash: [
    { u: 5.2, kind: 'gnome', lat: 11, n: 2, gap: 6 }, { u: 9.9, kind: 'gnome', lat: 8, n: 2, gap: 6 }, { u: 16.8, kind: 'icecream', lat: -17, n: 2, gap: 5 }, { u: 22.2, kind: 'golfballs', lat: 8, n: 2, gap: 5 },
    { route: 0, at: 0.3, kind: 'golfballs', lat: 2.6 }, { route: 1, at: 0.7, kind: 'gnome', lat: -2.6 },
  ],
  herds: [{ u: 6.9, kind: 'crab', n: 5, spread: 7 }],
  things: [
    { kind: 'kiosk', x: 98, z: 108, w: 40, d: 26, h: 26, turn: -0.12 }, { kind: 'octopus', x: -34, z: 36, r: 24, h: 26 }, { kind: 'keep', x: 122, z: 22, w: 56, d: 48, h: 34 }, 
    { kind: 'palms', x: 150, z: -262, r: 9, h: 34 }, { kind: 'palms', x: 154, z: -56, r: 9, h: 32 }, 
    { kind: 'huts', x: 146, z: 152, w: 44, d: 40, h: 24 }, 
    { kind: 'parasol', x: -238, z: 138, y: SAND, r: 18, h: 34 }, { kind: 'boat', x: -168, z: 290, y: SAND, w: 26, d: 50, h: 16, turn: 0.5 }, 
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.55, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.4, side: -1, n: 26, spread: 13 },
    { u: 1.9, side: 1, n: 22, spread: 9 },
    { u: 4.6, side: 1, n: 24, spread: 11 },
    { u: 9.6, side: 1, n: 24, spread: 8 },
    { u: 21.7, side: -1, n: 20, spread: 8 },
    { u: 23.96, side: 1, n: 26, spread: 10 },
  ],
};
