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
    [56, -46, 0, { jump: true, spring: true }], // the volcano fires you up on to the cliff
    [112, -91, 14],
    [134, -150, 14],
    [113, -212, 14],
    [62, -256, 14, { mark: 'arrow' }],
    [6, -262, 14.6, { jump: true }], // off the cliff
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
    [-10, 268, SAND + 0.3],
    [27, 236, SAND + 0.3, { jump: true, spring: true }], // the whale spouts you back up on to the terrace
    [31, 162, 0.4],
  ],
  ground: [
    { field: true, path: [[-103, -174, 0.35], [-100, -116, 0.35], [-95, -94, 0.35]], r: 31, surf: 'sand', land: 'turf', wave: 0.5, bumps: [[-122, -104, 18, 3], [-70, -152, 13, 2.4], [-128, -160, 13, 2]] },
    { box: [-156, -312, 176, 10], y: -0.4, holes: [[-40, -163, 17]] }, { box: [-112, 10, 176, 182], y: -0.4 }, { box: [-262, -60, 210, 318], y: SAND },
    { pool: true, x: -40, z: -163, r: 19, y: -3.4 },
  ],
  solids: [
    { kind: 'ball', x: -80, z: -120, r: 7, h: 14 }, { kind: 'rake', x: -122, z: -140, w: 5, d: 40, h: 4, turn: 0.3 }, { kind: 'pin', x: -112, z: -108, r: 2.6, h: 34 },
    { kind: 'castle', x: -212, z: 88, r: 15, h: 15 }, { kind: 'bucket', x: -154, z: 118, r: 9, h: 17 }, { kind: 'deckchair', x: -204, z: 182, w: 15, d: 24, h: 13, turn: 0.4 }, { kind: 'rock', x: -138, z: 180, r: 9, h: 8 },
    { kind: 'post', x: -93, z: 208, r: 3.4, h: 14 }, { kind: 'post', x: -73, z: 208, r: 3.4, h: 14 }, { kind: 'post', x: -93, z: 302, r: 3.4, h: 14 }, { kind: 'post', x: -73, z: 302, r: 3.4, h: 14 },
  ],
  roofs: [{ kind: 'pier', x: -83, z: 266, w: 26, d: 148, turn: 0 }],
  covers: [{ kind: 'shark', u: [13.3, 13.5] }],
  routes: [
    { name: 'Windmill', from: 1.84, to: 7.05, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'turf', bridge: true, ai: 0.25, points: [[37, -40, 2.6], [37, -81, 6], [46, -121, 9], [55, -156, 11, { edge: 'drop' }], [76, -213, 13.6]] },
    { name: 'Water hop', from: 7.5, to: 13.8, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'turf', ai: 0.25, points: [[-5.1, -240, 11], [-17.2, -208.2, 3, { jump: true, spring: true }], [-60.5, -161.9, 1.4], [-45.5, -89.5, 0.6]] },
  ],
  hazards: [
    { kind: 'mover', way: 'sweep', look: 'sails', route: 0, at: 0.44, from: -12, to: 12, period: 2.4, secs: 1.75, lift: 3.4, r: 2.6, tall: 7 },
    { kind: 'mover', way: 'cross', look: 'putt', u: 1.7, side: -1, from: 30, to: 26, period: 4.6, speed: 20, r: 3, tall: 5, soft: true },
    { kind: 'mover', way: 'cross', look: 'putt', u: 24.35, side: 1, from: 30, to: 26, period: 5, speed: 20, r: 3, tall: 5, at: 2.2, soft: true },
    { kind: 'mover', way: 'cross', look: 'putt', u: 12.5, side: 1, from: 30, to: 30, period: 4.8, speed: 19, r: 3, tall: 5, at: 1, soft: true },
    { kind: 'mover', way: 'chase', look: 'giant', from: 0, speed: 46, sway: 2, r: 7, tall: 12 }, // the last lap: the giant ball rolls off its stand
  ],
  spills: [],
  pickups: [{ u: 2.2, lat: 4 }, { u: 5.6, lat: -4 }, { u: 13.2, lat: -4 }, { u: 18.3, lat: -6 }, { route: 0, at: 0.8 }, { route: 1, at: 0.82 }, { route: 0, at: 0.26, kind: 'rocket' }, { route: 1, at: 0.6, kind: 'shield' }],
  boosts: [{ u: 1.35, lat: 5 }, { u: 9.6, lat: -5 }, { route: 0, at: 0.62, lat: 2.3 }],
  smash: [
    { u: 0.7, kind: 'gnome', lat: -8, n: 2, gap: 7 }, { u: 1.9, kind: 'golfballs', lat: 8, n: 2, gap: 5 }, { u: 5.2, kind: 'gnome', lat: 8, n: 3, gap: 6 }, { u: 6.5, kind: 'golfballs', lat: -8, n: 3, gap: 5 }, { u: 9.9, kind: 'gnome', lat: 8, n: 2, gap: 6 }, { u: 11.5, kind: 'golfballs', lat: -11, n: 3, gap: 5 },
    { u: 16.8, kind: 'icecream', lat: -10, n: 3, gap: 5 }, { u: 18.4, kind: 'icecream', lat: 13, n: 3, gap: 5 }, { u: 19.9, kind: 'icecream', lat: -9, n: 2, gap: 5 }, { u: 22.2, kind: 'golfballs', lat: 8, n: 2, gap: 5 },
    { route: 0, at: 0.3, kind: 'golfballs', lat: 2.6 }, { route: 1, at: 0.7, kind: 'gnome', lat: -2.6 },
  ],
  herds: [{ u: 6.9, kind: 'crab', n: 7, spread: 7 }, { u: 17.2, kind: 'crab', n: 9, spread: 14 }, { u: 20.0, kind: 'crab', n: 8, spread: 12 }],
  toys: [{ u: 16.6, lat: 13, kind: 'beach', r: 3.4 }, { u: 18.8, lat: -10, kind: 'beach', r: 3.4 }, { u: 17.9, lat: 17, kind: 'hoop', r: 3.6 }],
  things: [
    { kind: 'kiosk', x: 98, z: 108, w: 40, d: 26, h: 26, turn: -0.12 }, { kind: 'cone', x: -56, z: 118, r: 13, h: 42 }, { kind: 'octopus', x: -34, z: 36, r: 24, h: 26 }, { kind: 'keep', x: 122, z: 22, w: 56, d: 48, h: 34 }, { kind: 'volcano', x: 89, z: -158, r: 16, h: 20 },
    { kind: 'hole', x: 84, z: 62, r: 13, h: 1, n: 2 }, { kind: 'hole', x: -44, z: 74, r: 12, h: 1, n: 7 }, { kind: 'hole', x: 8, z: -72, r: 12, h: 1, n: 5 }, { kind: 'palms', x: 26, z: -297, r: 7, h: 32 }, { kind: 'palms', x: 150, z: -262, r: 9, h: 34 }, { kind: 'palms', x: 154, z: -56, r: 9, h: 32 }, { kind: 'palms', x: -138, z: -288, r: 9, h: 34 }, { kind: 'palms', x: -90, z: 76, r: 8, h: 30 },
    { kind: 'huts', x: 146, z: 152, w: 44, d: 40, h: 24 }, { kind: 'scores', x: 72, z: 164, w: 26, d: 6, h: 22 },
    { kind: 'parasol', x: -238, z: 138, y: SAND, r: 18, h: 34 }, { kind: 'parasol', x: -226, z: 226, y: SAND, r: 18, h: 34 }, { kind: 'boat', x: -168, z: 290, y: SAND, w: 26, d: 50, h: 16, turn: 0.5 }, { kind: 'towel', x: -236, z: 40, y: SAND, w: 22, d: 40, h: 1, turn: 0.2 }, { kind: 'towel', x: -20, z: 300, y: SAND, w: 40, d: 22, h: 1, turn: 0.1 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.55, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.4, side: -1, n: 26, spread: 13 },
    { u: 1.9, side: 1, n: 22, spread: 9 },
    { u: 4.6, side: 1, n: 24, spread: 11 },
    { u: 9.6, side: 1, n: 24, spread: 8 },
    { u: 21.7, side: -1, n: 20, spread: 8 },
    { u: 24.4, side: 1, n: 26, spread: 10 },
  ],
};
