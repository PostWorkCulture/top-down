// Marble maze. x = east, z = south (towards the camera). The board is y = 0 and the rug it stands on is a step down.
// Up the middle through the maze's own box, over the top and round the left, off the edge on to the rug by the sofa, across a
// tray of loose marbles, up the right through a marble tin, round an open corner of the board and back down a marble run.
// Somebody is playing the maze: every few seconds the whole board leans, and everything on it slides to the low side (see
// Tilt in hazards.js). There are holes in the road. Same format as pool.js.
const LOW = -15;
export default {
  id: 'maze',
  name: 'Marble maze',
  laps: 3,
  clean: true, dry: true, fall: -24, bits: { dominoes: 'star0', dice: 'star1', pegpeople: 'crumb' },
  points: [
    [0, 100, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [0, 52, 0],
    [0, 0, 0],
    [0, -58, 0],
    [-2, -112, 0],
    [-32, -146, 0, { mark: 'arrow' }],
    [-92, -148, 0],
    [-126, -118, 0],
    [-128, -62, 0],
    [-102, -32, 0],
    [-68, -14, 0, { surf: 'felt' }],
    [-52, 18, 0],
    [-64, 56, 0],
    [-98, 76, 0, { surf: 'tarmac' }],
    [-136, 86, 0],
    [-160, 112, 0],
    [-164, 148, 1, { jump: true }], // off the edge
    [-154, 190, LOW, { wild: 42 }], // the rug
    [-104, 228, LOW, { surf: 'rug' }],
    [-28, 240, LOW],
    [52, 236, LOW, { wild: false, surf: 'tarmac' }],
    [116, 212, -11.4],
    [146, 166, -3.4],
    [148, 104, 0, { jump: true }], // a hop on to the toy box
    [148, 40, 14],
    [148, -40, 14.6, { jump: true }], // dive in among the pegs
    [148, -97, 0, { wild: 30 }],
    [138, -130, 0],
    [111, -143, 0],
    [84, -130, 0],
    [74, -100, 0, { wild: false }],
    [74, -70, 0],
    [74, -8, 0, { jump: true }], // over the marble run
    [74, 47, 0],
    [74, 108, 0],
    [63, 143, 0],
    [37, 154, 0],
    [11, 143, 0],
    [0, 116, 0],
  ],
  ground: [
    { box: [-186, -178, 172, 128], y: -0.4, holes: [[111, -112, 8], [140, -154, 5], [82, -154, 5], [-66, -80, 6.5], [-88, -80, 5.5], [-46, -70, 5.5]] }, // the board. Holes in the open corner: [x, z, r]
    { box: [-30, 128, 106, 184], y: -0.4 },
    { box: [-280, 110, 260, 330], y: LOW },
  ],
  solids: [
    // Pegs in the open corner
    { kind: 'peg', x: 111, z: -164, r: 2.4, h: 8, kick: 20, k: 2 },
    // What has rolled off the board: fluff, a remote control, a toy brick
    { kind: 'fluff', x: -121, z: 192, r: 7, h: 9, kick: 13, k: 0 }, { kind: 'fluff', x: -83, z: 209, r: 6, h: 8, kick: 13, k: 1 }, { kind: 'remote', x: -99, z: 269, w: 44, d: 13, h: 5, turn: 0.16 }, { kind: 'brick', x: -150, z: 236, w: 16, d: 9, h: 10, turn: 0.5 },
  ],
  covers: [{ kind: 'box', u: [1.6, 2.5], open: true }],
  routes: [
    { name: 'Between the holes', from: 2.83, to: 7.87, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', ai: 0.25, points: [[-31.3, -73.7, 0.4], [-66.2, -94.4, 0.8, { drop: 'left', bridge: true }], [-107.8, -93.8, 0.4, { drop: false, bridge: false }]] },
    { name: 'Over the wall', from: 8.18, to: 14.92, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'wood', ai: 0.25, points: [[-124.7, -37.2, 1.6, { drop: 'right', bridge: true }], [-145.2, 13.2, 4.6], [-143.6, 64.6, 1.6, { drop: false, bridge: false }]] },
  ],
  hazards: [
    { kind: 'tilt', look: 'board', floor: -3, push: 24, period: 5.8, lean: 3.9, rolling: [
      { u: 5.5, r: 2.5, back: 26 }, { u: 13.6, r: 2.5, back: 24 }, { u: 31.1, r: 2.5, back: 24 },
      { u: 25.5, r: 2.5, back: 40, last: true, n: 3 }, { u: 33.6, r: 2.5, back: 40, last: true, n: 2 },
    ], loose: [{ box: [-46, 206, 34, 268], n: 6, r: 2.6 }, { box: [84, -174, 160, -98], n: 2, r: 2.5, board: true }] },
    { kind: 'pit', u: 10.6, lat: -6.2, r: 2.6 }, { kind: 'pit', u: 21.8, lat: 5, r: 3.2 }, { kind: 'pit', u: 33.9, lat: -5, r: 3.2 },
    { kind: 'last', name: 'spill', u: 23.6 },
  ],
  heights: [[2.62, 0], [3.71, 4.8], [3.83, 4.8], [5.08, 0], [5.59, 0], [6.73, 3.2], [7.15, 3.2], [8.21, 8], [8.36, 8], [10.34, 0], [13.76, 0], [15.29, 4], [15.98, 4], [16.01, 0], [21.98, 0], [22.54, 1.6], [24.07, 1.6], [24.67, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[-61.2, 237.7, 0.06, 'double', 1.1]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0x986a3c, 0x6e4826], g: 'none', r: 0.6 }, // what the jumps are made of (see mounds.js)
  camber: [[11.04, 13.71, -0.42], [20.09, 21.52, 0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  wide: [[20.55, 22.4, 4.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 3.9, lat: 5 }, { u: 13.2, lat: 5 }, { u: 18.6, lat: -14 }, { u: 24.6, lat: 4 }, { u: 31.4, lat: 4 }, { route: 0, at: 0.8 }, { route: 1, at: 0.8 }, { route: 0, at: 0.24 }, { route: 1, at: 0.24 }],
  boosts: [{ u: 0.75, lat: 5 }, { u: 20.3, lat: -5 }],
  smash: [
    { u: 4.4, kind: 'dice', lat: 8, n: 2, gap: 6 }, { u: 10.3, kind: 'dominoes', lat: -8, n: 2, gap: 4 }, { u: 17.6, kind: 'pegpeople', lat: 17, n: 2, gap: 6 }, { u: 34.6, kind: 'dice', lat: 8, n: 2, gap: 6 },
    { route: 0, at: 0.55, kind: 'dice', lat: 2.6 }, { route: 1, at: 0.62, kind: 'pegpeople', lat: -2.6 },
  ],
  herds: [{ u: 9.9, kind: 'mouse', n: 5, spread: 7 }],
  things: [
    { kind: 'sofa', x: -252, z: 236, y: LOW, w: 92, d: 190, h: 60 }, { kind: 'tower', x: 37, z: 44, r: 16, h: 23 }, { kind: 'books', x: 214, z: 60, y: LOW, w: 46, d: 60, h: 22 }, { kind: 'robot', x: 214, z: -140, y: LOW, r: 14, h: 34 }, { kind: 'plane', x: -40, z: 300, y: LOW, w: 50, d: 30, h: 12 }, { kind: 'yarn', x: -222, z: -60, y: LOW, r: 18, h: 30 },
  ],
  arrows: { darkAbove: -8 }, // the hints across open ground, see hints.js
  calm: 0.6, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.4, side: -1, n: 24, spread: 11 },
    { u: 4.7, side: -1, n: 22, spread: 9 },
    { u: 7.0, side: -1, n: 20, spread: 8 },
    { u: 12.3, side: -1, n: 20, spread: 9 },
    { u: 13.4, side: 1, n: 20, spread: 8 },
    { u: 22.1, side: 1, n: 22, spread: 9 },
    { u: 34.0, side: 1, n: 20, spread: 8 },
  ],
};
