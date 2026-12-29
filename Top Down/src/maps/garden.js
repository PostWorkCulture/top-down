// Garden at night. x = east, z = south (towards the camera). The lawn is y = 0 and the vegetable patch is a step down.
// Up the left through a hollow log and over the pond, round the far corner, loose in the long grass (which stays flat
// where you drive), out through a greenhouse, twice across the lawn over the hills, off the edge into the vegetable
// patch, right round it, and back up through a gap in the hedge. The dark is in scenes/garden.js: headlights, and lamps along the road. Same format as pool.js.
const PATCH = -14;
export default {
  id: 'garden',
  pace: 0.96,
  name: 'Garden at night',
  laps: 3,
  dirt: { c: [[0.058, 0.036, 0.024], [0.125, 0.08, 0.052]], blocks: [0xf2ead0, 0xe9a93c] }, // see dirt.js
  earth: { dust: [0.2, 0.14, 0.1], mark: [0.025, 0.015, 0.01] },
  clean: true, dry: true, fall: -44, table: [-170, -320, 266, 226], bits: { toadstool: 'neon', plantpots: 'mud', daisies: 'petal' },
  points: [
    [-96, 118, 0, { surf: 'tarmac', edge: 'wall', land: 'lawn', bridge: false, drop: false }],
    [-98, 56, 0],
    [-104, 14, 0],
    [-104, -38, 0],
    [-103, -90, 0, { jump: true, gap: 26 }], // over the pond, with a long straight to come down on
    [-101, -200, 0],
    [-82, -254, 0],
    [-10, -282, 0, { mark: 'arrow' }],
    [56, -284, 0],
    [124, -287, 0],
    [190, -276, 0], // the far corner
    [226, -232, 0],
    [210, -180, 0],
    [152, -158, 0],
    [86, -138, 0, { wild: 50 }], // long grass
    [46, -114, 0],
    [28, -68, 0],
    [44, -22, 0],
    [86, 0, 0, { wild: false }],
    [142, -2, 0],
    [196, 2, 0], // round to the right
    [231, 22, 0],
    [231, 62, 0],
    [196, 82, 0],
    [138, 80, 0], // back across the lawn
    [82, 64, 0],
    [32, 60, 0],
    [-1, 79, 0], // round to the left
    [-1, 117, 0],
    [34, 137, 0],
    [62, 154, 0],
    [66, 186, 0],
    [66, 216, 1.2, { jump: true }], // off the lawn
    [66, 262, PATCH, { wild: 54, surf: 'mud' }], // the vegetable patch
    [80, 308, PATCH],
    [54, 350, PATCH],
    [0, 368, PATCH],
    [-62, 362, PATCH + 0.3, { wild: false, surf: 'tarmac' }],
    [-98, 334, PATCH + 0.3],
    [-104, 296, PATCH + 0.3, { jump: true }], // back up over the hedge
    [-98, 204, 0.4],
    [-96, 178, 0],
    [-96, 150, 0],
  ],
  ground: [
    { field: true, path: [[92, -140, 0], [46, -114, 0], [28, -68, 0], [44, -22, 0], [74, -4, 0]], r: 48, surf: 'lawn', land: 'lawn', wave: 1, bumps: [[84, -96, 18, 2.2], [0, -100, 18, 2.4], [84, -34, 16, 1.8]] },
    { box: [-186, 232, 170, 424], y: PATCH },
  ],
  solids: [
    { kind: 'stump', x: 49, z: -68, r: 7.5, pad: 1.6, h: 8, round: true }, { kind: 'rock', x: -4, z: -118, r: 6, h: 6 }, { kind: 'rock', x: -8, z: -34, r: 5, h: 5 },
    { kind: 'pumpkin', x: 58, z: 312, r: 9, h: 10 }, { kind: 'cabbage', x: 116, z: 316, r: 10, h: 9 }, { kind: 'cabbage', x: 52, z: 398, r: 9, h: 8 }, { kind: 'cabbage', x: -34, z: 402, r: 9, h: 8 },
  ],
  covers: [{ kind: 'log', u: [2.8, 3.5] }, { kind: 'greenhouse', u: [18.95, 19.75], open: 4, hoops: 4 }],
  routes: [
    { name: 'Hosepipe', veil: { kind: 'grass' }, from: 7.29, to: 13.27, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'lawn', ai: 0.25, points: [[76.8, -270.4, 0], [114.6, -263.4, 0], [137.7, -246.4, 0, { jump: true, gap: 17 }], [149.6, -232.9, 0], [157.4, -184.6, 0]] },
    { name: 'Flowerpot jump', veil: { kind: 'grass' }, from: 23.99, to: 30.54, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'lawn', look: 'pot', bridge: true, ai: 0.25, points: [[98.8, 86.8, 3, { drop: 'right' }], [69.7, 115.6, 5.4, { jump: true }], [63.7, 140.2, 5.6, { drop: false }]] },
  ],
  hazards: [
    { kind: 'mover', way: 'loop', look: 'mower', path: [[190, 150], [222, 156], [236, 180], [214, 200], [176, 198], [160, 176]], speed: 10, r: 4.6, tall: 6, soft: true }, // busy in its own corner
    { kind: 'last', name: 'sprinklers', skin: { tarmac: 'wet', lawn: 'wet' } }, // the last lap: the sprinklers come on
  ],
  spills: [{ surf: 'mud', x: 73, z: -68, rx: 13, rz: 34, seed: 1.7 }], // the short way: to the left of the stump
  camber: [[5.33, 6.72, -0.38], [10.05, 11.9, -0.42], [19.98, 21.97, -0.42], [22.13, 24.05, -0.4], [27.35, 29.49, 0.41]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  heights: [[5.2, 0], [6.6, 13], [6.8, 13], [8.4, 3], [8.6, 3], [10.4, 12], [10.8, 12], [12.8, 0], [19.4, 0], [21.4, 11], [21.8, 11], [24.2, 2], [24.4, 2], [27, 13], [27.6, 13], [30, 5], [30.2, 5], [31.4, 8], [32, 8], [32.02, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[0.4, ['table'], 0.8], [8.3, ['double'], 1.05], [9.89, ['roll', 'roll', 'roll'], 1], [22.37, ['low', 'roll'], 0.9], [25.04, ['roll', 'roll', 'roll'], 1], [28.25, ['roll', 'roll'], 1], [37.22, ['roll', 'roll'], 1]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[29, -58, 1.06, 'double', 0.7], [34, 361, 2.87, 'table', 0.6], [98, -143, 2.8, 'table', 0.68]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { each: [[0x5f7d3c, 0x3d5628], [0x7a583c, 0x553c29]], g: 'fur', r: 0.95 }, // what the jumps are made of (see mounds.js)
  wide: [[0.5, 2.25, 4.5], [4.8, 6.8, 5], [8.7, 10.2, 3.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 6.24, lat: -4 }, { u: 10.84, lat: 4 }, { u: 16, lat: 8 }, { u: 20.6, lat: -4 }, { u: 26.52, lat: 4 }, { u: 34.8, lat: 8 }, { route: 0, at: 0.78 }, { route: 0, at: 0.46 }, { route: 1, at: 0.44 }],
  boosts: [{ u: 2.33 }, { u: 12.56 }, { u: 40.59 }],
  smash: [
    { u: 6.7, kind: 'toadstool', lat: 8, n: 2, gap: 5 }, { u: 29.6, kind: 'plantpots', lat: 8, n: 2, gap: 5 }, { u: 41.4, kind: 'daisies', lat: 8, n: 2, gap: 5 },
    { route: 0, at: 0.52, kind: 'toadstool', lat: 2.6 }, { route: 1, at: 0.62, kind: 'plantpots', lat: -2.6 },
  ],
  herds: [{ u: 5.6, kind: 'snail', n: 5, spread: 7 }],
  things: [
    { kind: 'daisy', x: -52, z: -150, r: 6, h: 32 },
    { kind: 'gnome', x: -140, z: 60, r: 13, h: 36 }, { kind: 'barrow', x: 138, z: 130, w: 66, d: 36, h: 24, turn: 0.2 }, { kind: 'boots', x: -50, z: 0, r: 16, h: 26 }, { kind: 'lantern', x: -58, z: -70, r: 9, h: 28 },
    { kind: 'birdbath', x: -140, z: -178, r: 17, h: 24 }, { kind: 'lantern', x: 160, z: -80, r: 9, h: 28 }, { kind: 'daisy', x: 212, z: -60, r: 6, h: 32 },
    { kind: 'canes', x: 146, z: 392, y: PATCH, r: 20, h: 40 }, { kind: 'scarecrow', x: -152, z: 372, y: PATCH, r: 14, h: 44 },
  ],
  calm: 0.3, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: 1, n: 24, spread: 11 },
    { u: 2.1, side: -1, n: 18, spread: 9 },
    { u: 10.8, side: -1, n: 22, spread: 9 },
    { u: 21.6, side: -1, n: 22, spread: 9 },
    { u: 41.4, side: 1, n: 22, spread: 8 },
  ],
};
