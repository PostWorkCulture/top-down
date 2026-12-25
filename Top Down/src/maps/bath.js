// Bathtub. x = east, z = south (towards the camera), the rim is y = 0. You race
// up the right-hand rim, across the tap end, down the left rim and jump in.
// The way out is up through a shampoo bottle, over the near end on to the bath
// mat, and back up a towel. Same format as pool.js, plus:
//   hazards: moving things, see hazards.js. The flood changes the water each lap
//   top: the area the scenery counts as the table top, when there is no table
//   bits: what flies off things when they are hit
const TUB = -18, FLOOR = -28;
export default {
  id: 'bath',
  pace: 0.98,
  name: 'Bathtub',
  laps: 3,
  clean: true, dry: true, fall: -70, top: [-140, -350, 140, 262], bits: { suds: 'suds', soaps: 'suds', pearls: 'petal' },
  points: [
    [117, 120, 0, { surf: 'tarmac', edge: 'wall', land: 'tile', bridge: false, drop: false }],
    [117, 50, 0],
    [117, -30, 0],
    [117, -110, 0, { jump: true }], // over the soap dish
    [117, -166, 0],
    [110, -250, 0],
    [76, -294, 0, { mark: 'arrow' }],
    [18, -306, 0],
    [-44, -304, 0],
    [-94, -280, 0],
    [-118, -232, 0],
    [-119, -170, 0],
    [-118, -100, 0],
    [-107, -50, 0.6, { jump: true }], // off the diving board and into the bath
    [-64, -8, TUB, { wild: 110, surf: 'enamel' }],
    [-10, 12, TUB],
    [42, 38, TUB],
    [55, 80, TUB],
    [22, 112, TUB],
    [-26, 122, TUB + 0.3, { wild: false, surf: 'tarmac' }], // back on the road, and up the side of the bath
    [-53, 146, TUB + 0.3],
    [-55, 175, -11.5, { jump: true }], // out over the rim
    [-54, 226, 2],
    [-51, 247, 2],
    [-47, 268, 2.4, { jump: true }], // over the end
    [-34, 318, FLOOR, { wild: 90, surf: 'rug' }], // the bath mat
    [-6, 372, FLOOR],
    [44, 404, FLOOR],
    [94, 404, FLOOR],
    [116, 372, FLOOR + 0.4, { wild: false, surf: 'tarmac' }], // up the towel
    [119, 326, -15],
    [118, 284, -2.4],
    [117, 252, 0.4],
    [117, 190, 0],
  ],
  ground: [
    { box: [97, -350, 140, 262], y: -0.4 }, { box: [-140, -350, -97, 262], y: -0.4 }, { box: [-140, -350, 140, -240], y: -0.4 }, { box: [-140, 218, 140, 262], y: -0.4 },
    { box: [-99, -242, 99, 220], y: TUB, tide: true }, { box: [-700, -800, 700, 700], y: FLOOR }, // the tub, and the bathroom floor
  ],
  solids: [
    // The sides of the tub
    { kind: 'side', x: 103, z: -11, y: TUB, w: 12, d: 462, h: 16, wall: true }, { kind: 'side', x: -103, z: 40, y: TUB, w: 12, d: 360, h: 16, wall: true }, { kind: 'side', x: 31, z: 224, y: TUB, w: 134, d: 12, h: 16, wall: true }, { kind: 'side', x: -86, z: 224, y: TUB, w: 26, d: 12, h: 16, wall: true },
    // The sponge: four legs with three ways through
    { kind: 'leg', x: -10.6, z: 71.8, y: TUB, w: 25, d: 15, h: 17, turn: -0.464 }, { kind: 'leg', x: 9.1, z: 38.4, y: TUB, w: 25, d: 9, h: 17, turn: -0.464 }, { kind: 'leg', x: 22.9, z: 11.6, y: TUB, w: 25, d: 9, h: 17, turn: -0.464 }, { kind: 'leg', x: 39.4, z: -22, y: TUB, w: 25, d: 15, h: 17, turn: -0.464 },
    { kind: 'soap', x: 20, z: 88, y: TUB, w: 26, d: 15, h: 8, turn: 0.5 }, { kind: 'submarine', x: 76, z: 128, y: TUB, w: 40, d: 14, h: 15, turn: 1.1 },
    // On the mat: a pair of slippers, a loo roll well to the side, and the scales
    { kind: 'slipper', x: -36, z: 385, w: 48, d: 19, h: 10, turn: -0.9 }, { kind: 'slipper', x: 18, z: 344, w: 48, d: 19, h: 10, turn: -0.75 },
    { kind: 'tube', x: 54, z: 465.5, w: 38, d: 3, h: 20, turn: -0.02, wall: true }, { kind: 'tube', x: 54, z: 434.5, w: 38, d: 3, h: 20, turn: -0.02, wall: true },
    { kind: 'brush', x: 78, z: 366, w: 40, d: 9, h: 6, turn: 0.35 },
  ],
  roofs: [{ kind: 'sponge', x: 16, z: 25, w: 27, d: 108, turn: -0.464 }, { kind: 'loo', x: 54, z: 450, w: 38, d: 32, turn: -0.02 }],
  covers: [{ kind: 'curtain', u: [9.55, 10.7], open: true, hoops: 3 }],
  routes: [
    { name: 'Bath rack', from: 2.04, to: 7.19, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'tile', look: 'rack', bridge: true, ai: 0.25,
      points: [[98.3, -64.8, 1], [76.7, -141.5, 2.6], [52.5, -201.7, 2.6], [41.1, -258.1, 1]] },
    { name: 'Plughole dash', from: 7.02, to: 12.43, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'tile', look: 'rack', bridge: true, retry: true, ai: 0.25,
      points: [[-41, -258, -1], [-53, -218, -4.4], [-77, -173, -4.4, { drop: false }], [-96, -137, -1]] },
  ],
  hazards: [
    { kind: 'flood', levels: [TUB + 1.5, TUB + 6.5, TUB - 1.5], floor: TUB, box: [-99, -242, 99, 220], surf: ['water', 'foam', 'enamel'] }, // shallow, bubbles, and then somebody pulls the plug
    { kind: 'pull', look: 'plug', x: -40, z: -190, r: 62, pull: 62, swirl: 26 },
    { kind: 'ripple', look: 'drip', x: 0, z: -218, r: 330, speed: 46, period: 9, up: 3.4, push: 5, floor: TUB },
  ],
  toys: [{ u: 16.75, lat: -16, kind: 'duck', r: 4.2 }],
  heights: [[1.9, 0], [2.83, 9.6], [5.4, 9.6], [6.4, 5.6], [8.31, 5.6], [9.43, 0], [10.81, 0], [11.42, 3.2], [11.7, 3.2], [12.47, 6.4], [12.99, 6.4], [13.01, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[0.69, ['table'], 0.94], [4.3, ['double'], 0.77], [29.89, ['table', 'double'], 0.77]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[3.4, 381.1, 0.54, 'table', 0.68]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0xc88496, 0x985a6e], g: 'fur', r: 0.95 }, // what the jumps are made of (see mounds.js)
  camber: [[7.64, 9.44, 0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  wide: [[29.8, 32.25, 3]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 5.47, lat: -4 }, { u: 11.4, lat: 4 }, { u: 18.9, lat: -4 }, { u: 33.16, lat: 4 }, { route: 0, at: 0.76 }, { route: 1, at: 0.74 }, { route: 0, at: 0.5 }, { route: 1, at: 0.5 }],
  boosts: [{ u: 1.95, lat: 5 }, { u: 33.16, lat: -5 }, { route: 0, at: 0.3, lat: -2.3 }, { route: 1, at: 0.3, lat: 2.3 }],
  smash: [
    { u: 5.3, kind: 'suds', lat: 8, n: 2, gap: 5 }, { u: 11.7, kind: 'pearls', lat: -8, n: 2, gap: 4 }, { u: 28.2, kind: 'soaps', lat: 17, n: 2, gap: 5 }, { u: 32.6, kind: 'suds', lat: 8, n: 2, gap: 5 },
    { route: 0, at: 0.4, kind: 'pearls', lat: 2.6, n: 2, gap: 4 }, { route: 1, at: 0.6, kind: 'suds', lat: -2 },
  ],
  herds: [{ u: 11.2, kind: 'frog', n: 5, spread: 7 }],
  things: [
    { kind: 'shampoo', x: 124, z: -330, y: -0.4, r: 9, h: 31 }, { kind: 'cup', x: 68, z: -336, y: -0.4, r: 8, h: 28 },
    { kind: 'basket', x: 218, z: -120, y: FLOOR, r: 46, h: 78 }, { kind: 'plant', x: 224, z: 210, y: FLOOR, r: 30, h: 84 }, { kind: 'scales', x: -222, z: 120, y: FLOOR, w: 84, d: 84, h: 10, turn: 0.2 }, { kind: 'boat', x: 172, z: 456, y: FLOOR, r: 27, h: 29, turn: 0.6 }, 
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.4, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: 'both', n: 28, spread: 13 },
    { u: 5.6, side: 1, n: 26, spread: 11 },
    { u: 8.0, side: 1, n: 22, spread: 9 },
    { u: 11.6, side: 1, n: 18, spread: 8 },
    { u: 22.8, side: 'both', n: 18, spread: 6 },
    { u: 32.6, side: 'both', n: 26, spread: 11 },
  ],
};
