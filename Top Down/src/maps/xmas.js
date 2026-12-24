// Under the Christmas tree. x = east, z = south (towards the camera). The low table is y = 0 and the hearth rug is a step down.
// Up the right through a big open present, over the top, down past the tree and under its lowest bough, up the middle, loose
// through a cotton-wool snow village, down through a stocking, off the table on to the hearth rug, round the sleeping dog, and
// back up through a giant cracker. Wrapped presents stand right across the road: one on the first lap, two on the second,
// three on the last (see Gift in hazards.js). Same format as pool.js.
const RUG = -15;
export default {
  id: 'xmas',
  name: 'Under the Christmas tree',
  laps: 3,
  clean: true, dry: true, fall: -44, table: [-262, -252, 172, 72], bits: { gift: 'paper1', baubles: 'star1', candy: 'paper0', chocs: 'crumb' },
  points: [
    [126, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [126, 90, 0],
    [128, 20, 0],
    [118, -52, 0],
    [132, -122, 0],
    [112, -186, 0],
    [56, -214, 0, { mark: 'arrow' }],
    [2, -192, 0],
    [-13, -136, 0],
    [14, -76, 0],
    [-16, -27, 0, { jump: true }], // a hop on to the presents
    [-77, -15, 14],
    [-111, -58, 14],
    [-104, -122, 14.6, { jump: true }], // down into the snow
    [-122, -177, 0],
    [-164, -199, 0, { wild: 40, surf: 'snow' }], // the cotton-wool village
    [-209, -178, 0],
    [-226, -128, 0, { wild: false, surf: 'tarmac' }],
    [-210, -46, 6], // up the ski jump
    [-216, 12, 12.6],
    [-214, 60, 16, { jump: true }], // off the top of it, down to the rug
    [-206, 116, RUG, { wild: 46, surf: 'rug' }], // the hearth rug
    [-176, 172, RUG],
    [-116, 206, RUG],
    [-50, 200, RUG + 0.3, { wild: false, surf: 'tarmac' }],
    [14, 212, -7],
    [78, 218, 1.6],
    [116, 194, 0],
  ],
  ground: [
    { field: true, path: [[-116, -160, 0], [-128, -188, 0], [-150, -199, 0], [-164, -199, 0], [-206, -180, 0], [-219, -160, 0]], r: 36, surf: 'snow', land: 'snow', wave: 0.9, bumps: [[-196, -150, 16, 1.8], [-150, -178, 14, 1.6]] },
    { box: [86, 60, 172, 236], y: -0.4 },
    { box: [-310, 30, 230, 330], y: RUG },
  ],
  solids: [
    { kind: 'house', x: -166, z: -165, w: 19, d: 15, h: 15, turn: 0.3 }, { kind: 'house', x: -235, z: -188, w: 17, d: 14, h: 14, turn: -0.5 }, { kind: 'snowman', x: -198, z: -152, r: 4.4, h: 11 },
    { kind: 'dog', x: -111, z: 170, w: 58, d: 27, h: 17, turn: 0.12 }, { kind: 'slipper', x: -212, z: 172, w: 14, d: 27, h: 9, turn: 0.35 }, { kind: 'slipper', x: -164, z: 238, w: 14, d: 27, h: 9, turn: -0.9 },
  ],
  covers: [{ kind: 'present', u: [1.4, 2.25], open: true }, { kind: 'bough', u: [8.5, 8.9], open: true }, { kind: 'cracker', u: [25.2, 25.95], open: true }],
  routes: [
    { name: 'Train line', from: 3.26, to: 8.3, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', ai: 0.25, points: [[104.8, -102.2, 0.6], [84.4, -138.9, 0.8], [23.5, -157.2, 0.6]] },
    { name: 'Ribbon run', from: 9.4, to: 12.05, width: 4.6, surf: 'tarmac', edge: 'wall', drop: 'right', land: 'cloth', look: 'ribbon', bridge: true, ai: 0.25, points: [[-16, -54, 4], [-46, -52, 9], [-68, -52, 11.1, { drop: 'left' }], [-86, -56, 13]] }, // a kerb on the outside of each bend, open on the inside
  ],
  train: { route: 0, at: 0.52, reach: 40, period: 11, speed: 20 },
  hazards: [
    { kind: 'gift', what: 'paper', u: 1.37, l: 0.8 }, // over the mouth of the big present
    { kind: 'gift', u: 4.5, room: 84 },
    { kind: 'gift', u: 7.3, lap: 1, room: 84 },
    { kind: 'gift', u: 11.9, back: 12.3, lap: 2, room: 76 },
    { kind: 'gift', what: 'bang', u: 25.97, l: 0.8 }, // the end of the cracker
    ...[[9, 1.9], [16, 2.1], [23, 2.4]].map(([dist, r]) => ({ kind: 'mover', way: 'wag', look: 'tail', x: -141, z: 167, dist, mid: Math.PI, swing: 0.8, period: 2.8, r, tall: 5, soft: true, push: 0.5 })),
    ...[[2.55, 0], [3.4, 2.6]].map(([u, at]) => ({ kind: 'mover', way: 'cross', look: 'bauble', last: true, u, at, side: 1, from: 34, to: 34, period: 6.5, speed: 15, r: 2.7, soft: true })),
    { kind: 'last', name: 'string' }, // the last lap: a string of baubles snaps
  ],
  lumps: [[11.36, 2, 16, 0.7], [26.7, 3, 16, 1]], // rows of bumps: where, how many, how far apart, how high. Each has a pace that suits it (see track.js)
  rises: [[17.34, 18.66, 4.5]], // long hills: from, to, how high
  wide: [[17.5, 19.2, 4.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.6, lat: 5 }, { u: 7.4, lat: -4 }, { u: 12.3, lat: 5 }, { u: 16.1, lat: -5 }, { u: 22.4, lat: 14 }, { route: 0, at: 0.8 }, { route: 1, at: 0.72 }, { route: 0, at: 0.28 }, { route: 1, at: 0.3 }],
  boosts: [{ u: 0.7, lat: -5 }, { u: 17.9, lat: -5 }],
  smash: [
    { u: 6.1, kind: 'chocs', lat: 8, n: 2, gap: 6 }, { u: 11.6, kind: 'chocs', lat: 8, n: 2, gap: 6 }, { u: 21.6, kind: 'baubles', lat: 17, n: 2, gap: 6 }, { u: 26.7, kind: 'candy', lat: -8, n: 2, gap: 5 },
    { route: 0, at: 0.66, kind: 'candy', lat: 2.6 }, { route: 1, at: 0.5, kind: 'baubles', lat: -2.4 },
  ],
  herds: [{ u: 5.6, kind: 'mouse', n: 5, spread: 7 }],
  things: [
    { kind: 'tree', x: -57, z: -95, r: 31, h: 20, top: 74, slices: [[25, 50], [14, 74]] } /* a cone: narrower the higher you go, [half width, height] */, { kind: 'globe', x: 62, z: -50, r: 22, h: 40 }, { kind: 'gifts', x: 32, z: 22, w: 62, d: 44, h: 26, seed: 3 }, { kind: 'gifts', x: -150, z: -40, w: 40, d: 44, h: 22, seed: 8 }, 
    { kind: 'nutcracker', x: -140, z: 30, r: 11, h: 44 }, { kind: 'teddy', x: 81, z: 46, r: 15, h: 34 }, 
    { kind: 'horse', x: 56, z: 278, y: RUG, w: 56, d: 26, h: 46, turn: 0.4 }, { kind: 'logs', x: -266, z: 292, y: RUG, r: 20, h: 26 }, 
  ],
  arrows: { darkAbove: -8 }, // the hints across open ground, see hints.js
  calm: 0.65, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: 1, n: 24, spread: 11 },
    { u: 5.4, side: 1, n: 22, spread: 9 },
    { u: 7.2, side: -1, n: 22, spread: 9 },
    { u: 7.75, side: 1, n: 22, spread: 9 },
    { u: 4, side: -1, n: 18, spread: 8 },
    { u: 27.2, side: 1, n: 22, spread: 8 },
  ],
};
