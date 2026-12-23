// Garden at night. x = east, z = south (towards the camera). The lawn is y = 0 and the vegetable patch is a step down.
// Up the left through a hollow log, over the top and through a watering can, loose in the long grass (which stays flat
// where you drive), down through a greenhouse, off the lawn into the vegetable patch, round the cabbages, and back up
// through a gap in the hedge. The dark is in scenes/garden.js: headlights, and lamps along the road. Same format as pool.js.
const PATCH = -14;
export default {
  id: 'garden',
  pace: 0.96,
  name: 'Garden at night',
  laps: 3,
  clean: true, dry: true, fall: -44, table: [-170, -320, 190, 226], bits: { toadstool: 'neon', plantpots: 'mud', daisies: 'petal' },
  points: [
    [-96, 118, 0, { surf: 'tarmac', edge: 'wall', land: 'lawn', bridge: false, drop: false }],
    [-98, 56, 0],
    [-104, -10, 0],
    [-104, -80, 0],
    [-100, -148, 0, { jump: true }], // over the pond
    [-90, -202, 0],
    [-56, -262, 0],
    [-4, -280, 0, { mark: 'arrow' }],
    [58, -276, 0],
    [112, -254, 0],
    [138, -206, 0],
    [122, -158, 0],
    [74, -138, 0, { wild: 50 }], // long grass
    [22, -116, 0],
    [2, -68, 0],
    [24, -20, 0],
    [74, 0, 0, { wild: false }],
    [122, 24, 0],
    [145, 78, 0],
    [125, 134, 0],
    [70, 156, 0],
    [18, 172, 0],
    [2, 214, 1.2, { jump: true }], // off the lawn
    [-4, 262, PATCH, { wild: 54, surf: 'mud' }], // the vegetable patch
    [-8, 316, PATCH],
    [-42, 352, PATCH],
    [-86, 340, PATCH + 0.3, { wild: false, surf: 'tarmac' }],
    [-99, 296, PATCH + 0.3, { jump: true, spring: true }], // the toadstool bounces you back up over the hedge
    [-97, 204, 0.4],
    [-96, 178, 0],
    [-96, 150, 0],
  ],
  ground: [
    { field: true, path: [[78, -142, 0], [22, -116, 0], [2, -68, 0], [24, -20, 0], [60, -4, 0]], r: 44, surf: 'lawn', land: 'lawn', wave: 1, bumps: [[54, -84, 20, 2.6], [-20, -96, 18, 2.2], [66, -40, 16, 1.8]] },
    { box: [-186, 232, 104, 410], y: PATCH },
  ],
  solids: [
    { kind: 'stump', x: 52, z: -78, r: 9, h: 8 }, { kind: 'rock', x: -10, z: -112, r: 7, h: 7 }, { kind: 'rock', x: -26, z: -48, r: 6, h: 6 },
    { kind: 'cabbage', x: -38, z: 300, r: 10, h: 9 }, { kind: 'cabbage', x: 28, z: 306, r: 10, h: 9 }, { kind: 'cabbage', x: 18, z: 352, r: 9, h: 8 }, { kind: 'pumpkin', x: -58, z: 320, r: 10, h: 10 }, { kind: 'pumpkin', x: -24, z: 386, r: 12, h: 12 }, { kind: 'cabbage', x: -78, z: 382, r: 9, h: 8 },
  ],
  covers: [{ kind: 'log', u: [2.45, 3.3] }, { kind: 'greenhouse', u: [17.7, 18.5], open: 4, hoops: 4 }],
  routes: [
    { name: 'Hosepipe', from: 7.4, to: 11.85, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'lawn', ai: 0.25, points: [[55, -248.6, 0], [85.4, -218.5, 0], [103.9, -178.7, 0]] },
    { name: 'Flowerpot jump', from: 16.62, to: 21.35, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'lawn', look: 'pot', bridge: true, ai: 0.25, points: [[117.4, 39.8, 1.4, { drop: 'right' }], [112.6, 76.3, 3, { jump: true }], [88, 113.7, 1.8, { drop: false }], [68, 134.2, 0.6]] },
  ],
  hazards: [
    { kind: 'mover', way: 'loop', look: 'mower', path: [[70, -112], [30, -96], [14, -62], [36, -30], [70, -56], [84, -86]], speed: 10, r: 4.6, tall: 6, soft: true },
    { kind: 'mover', way: 'cross', look: 'hedgehog', u: 20.3, side: 1, from: 14, to: 14, period: 9, speed: 5.5, r: 2.1, tall: 4, soft: true },
    { kind: 'last', name: 'sprinklers', skin: { tarmac: 'wet', lawn: 'wet' } }, // the last lap: the sprinklers come on
  ],
  pickups: [{ u: 6.2, lat: -4 }, { u: 10.2, lat: -4 }, { u: 14.2, lat: 6 }, { u: 19.2, lat: 4 }, { u: 25.4, lat: 6 }, { route: 0, at: 0.8 }, { route: 1, at: 0.66 }, { route: 0, at: 0.36, kind: 'rocket' }, { route: 1, at: 0.13, kind: 'shield' }],
  boosts: [{ u: 1.6, lat: -5 }, { u: 8.9, lat: 5 }],
  smash: [
    { u: 0.8, kind: 'plantpots', lat: 8, n: 2, gap: 5 }, { u: 6.7, kind: 'toadstool', lat: 8, n: 3, gap: 5 }, { u: 5.6, kind: 'daisies', lat: -8, n: 3, gap: 5 }, { u: 9.7, kind: 'toadstool', lat: -8, n: 2, gap: 5 }, { u: 13.1, kind: 'daisies', lat: 11, n: 4, gap: 5 }, { u: 14.8, kind: 'toadstool', lat: -12, n: 3, gap: 6 },
    { u: 17.2, kind: 'plantpots', lat: -8, n: 2, gap: 5 }, { u: 19.8, kind: 'plantpots', lat: -8, n: 2, gap: 5 }, { u: 21.1, kind: 'daisies', lat: 8, n: 3, gap: 5 }, { u: 24.6, kind: 'toadstool', lat: -9, n: 3, gap: 6 }, { u: 25.9, kind: 'plantpots', lat: 10, n: 2, gap: 6 }, { u: 29.6, kind: 'daisies', lat: 8, n: 3, gap: 5 },
    { route: 0, at: 0.58, kind: 'toadstool', lat: 2.6 }, { route: 1, at: 0.6, kind: 'plantpots', lat: -2.6 },
  ],
  herds: [{ u: 5.6, kind: 'snail', n: 6, spread: 6 }, { u: 13.7, kind: 'frog', n: 8, spread: 14 }, { u: 25.2, kind: 'frog', n: 8, spread: 12 }],
  things: [
    { kind: 'daisy', x: -142, z: 30, r: 6, h: 30 }, { kind: 'daisy', x: -150, z: -40, r: 6, h: 36 }, { kind: 'daisy', x: -56, z: -150, r: 6, h: 32 }, { kind: 'daisy', x: 164, z: -140, r: 6, h: 34 }, { kind: 'daisy', x: 66, z: 58, r: 6, h: 30 }, { kind: 'daisy', x: -60, z: 156, r: 6, h: 30 },
    { kind: 'gnome', x: -54, z: 88, r: 13, h: 36 }, { kind: 'barrow', x: 0, z: 98, w: 66, d: 36, h: 24, turn: 0.2 }, { kind: 'boots', x: -36, z: 10, r: 16, h: 26 }, { kind: 'lantern', x: -58, z: -70, r: 9, h: 28 }, { kind: 'pots', x: -36, z: -210, r: 20, h: 22 }, { kind: 'trowel', x: 36, z: -196, w: 66, d: 18, h: 5, turn: 0.35 },
    { kind: 'birdbath', x: -140, z: -178, r: 17, h: 24 }, { kind: 'lantern', x: 168, z: -20, r: 9, h: 28 }, { kind: 'pots', x: 164, z: 186, r: 18, h: 22 }, { kind: 'daisy', x: 96, z: 196, r: 6, h: 32 },
    { kind: 'canes', x: 74, z: 372, y: PATCH, r: 20, h: 40 }, { kind: 'carrots', x: 72, z: 268, y: PATCH, w: 44, d: 28, h: 7 }, { kind: 'scarecrow', x: -152, z: 372, y: PATCH, r: 14, h: 44 }, { kind: 'fork', x: -150, z: 286, y: PATCH, r: 7, h: 40 },
  ],
  calm: 0.3, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: 1, n: 24, spread: 11 },
    { u: 6.6, side: -1, n: 22, spread: 9 },
    { u: 10.3, side: -1, n: 22, spread: 9 },
    { u: 2.1, side: -1, n: 18, spread: 9 },
    { u: 19.3, side: -1, n: 22, spread: 9 },
    { u: 29.6, side: 1, n: 22, spread: 8 },
  ],
};
