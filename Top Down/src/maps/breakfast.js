// Breakfast table. x = east, z = south (towards the camera), the table top is y = 0.
// The road goes through breakfast, not round it: off the table on to a bench of
// toys, back up, high along the back of the table, down and round the inside of the
// fruit bowl, round the mug, over the plate, under the newspaper and through a loaf.
// Two stretches have no road: the bench and the plate. Same format as island.js, plus:
//   drop: 'left' | 'right' | 'both'   no wall on that side, you fall off
//   table: the table top as [west, north, east, south]; fall: how far down a car
//   goes before it is put back; dry: no sea under this map
//   ground, solids: open stretches with no road (see wild.js)
//   roofs: things you drive under; spills: puddles (see spillEdge in track.js)
const BENCH = -36;
export default {
  id: 'breakfast',
  pace: 0.98, // how fast the rivals are compared with the island
  name: 'Breakfast table',
  laps: 3,
  dirt: { c: [[0.07, 0.033, 0.016], [0.15, 0.076, 0.038]], blocks: [0xf0e6d0, 0xc0342c] }, // see dirt.js
  earth: { dust: [0.3, 0.18, 0.1], mark: [0.03, 0.013, 0.006] },
  dry: true, fall: -64, table: [-251, -222, 251, 154.5],
  points: [
    [-172, 138, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [-118, 126, 0],
    [-78, 131, 0],
    [-46, 147, 0.4, { jump: true }], // off the table
    [-10, 166, BENCH, { wild: 34 }],
    [40, 190, BENCH],
    [104, 204, BENCH],
    [164, 202, BENCH],
    [212, 190, BENCH + 0.4, { wild: false }], // up the ramp
    [250, 181, -35.4],
    [275, 144, -35, { jump: true }], // the toaster pops you back up. The bend ends well before the ramp: a car put back after a miss starts on the straight
    [247, 32, 0.4],
    [246, 14, 0],
    [241, -12, 0],
    [238, -36, 0],
    [238, -66, 0, { drop: 'right' }],
    [236, -112, 0, { drop: false, mark: 'arrow' }],
    [220, -158, 0],
    [184, -188, 0], // along the back of the table
    [146, -196, 0],
    [112, -183, 0],
    [72, -155, 0], // over the rim and round the inside of the fruit bowl
    [33, -129, 0],
    [18, -104, 0],
    [22, -78, 0],
    [42, -62, 0],
    [84, -58, 0], // out again
    [126, -46, 0],
    [152, -20, 0], // round the mug
    [153, 14, 0],
    [131, 40, 0],
    [100, 49, 0],
    [74, 46, 0],
    [56, 31, 0],
    [48, 10, 0],
    [38, -11, 0],
    [15, -21, 0],
    [-8, -12, 1],
    [-17, 13, 2], // plate
    [-36, 60, 0.8],
    [-78, 72, 2],
    [-106, 68, 0],
    [-127, 42, 0],
    [-131, 0, 0], // newspaper
    [-133, -44, 0],
    [-140, -76, 3], // loaf
    [-156, -108, 3],
    [-167, -148, 0.8],
    [-179, -176, 0],
    [-204, -187, 0],
    [-229, -176, 0],
    [-240, -149, 0],
    [-239, -92, 0],
    [-238, -44, 3.4, { jump: true }], // over the pancakes
    [-237, 10, 0],
    [-238, 64, 0, { mark: 'arrow' }],
    [-219, 116, 0],
  ],
  ground: [
    { box: [-32, 163, 232, 240], y: BENCH },
    { kind: 'fruitbowl', x: 54, z: -98, r: 57, flat: 26, floor: 1.2, rim: 11 }, // no dish: the road goes through this one
    { dish: true, kind: 'plate', x: -36, z: 60, r: 44, flat: 28, floor: 0.8, rim: 2 },
    { pool: true, kind: 'bowl', x: -57.5, z: -9.5, r: 24, y: 6.4 },
  ],
  // Each open stretch has one fast lane down the middle and tighter ways either side.
  solids: [
    // On the bench
    { kind: 'bag', x: 112, z: 176, w: 34, d: 20, h: 30, turn: -0.6 }, 
    { kind: 'dino', x: 184, z: 225, r: 7, h: 15 },
    { kind: 'pencil', x: 84.3, z: 172.6, w: 32, d: 3, h: 3, turn: -0.62, wall: true }, { kind: 'pencil', x: 104.4, z: 232.8, w: 32, d: 3, h: 3, turn: 0.45, wall: true },
    { kind: 'bolster', x: 126, z: 237, w: 208, d: 6, h: 6, wall: true }, { kind: 'skirt', x: 127, z: 165, w: 198, d: 4, h: 8, wall: true },
    // In the fruit bowl
    { kind: 'apple', x: 44, z: -107, r: 7.6, h: 15, y: 1.2 }, { kind: 'orange', x: 62, z: -101, r: 8.4, h: 17, y: 1.2 }, { kind: 'green', x: 48, z: -88, r: 6.8, h: 16, y: 1.2 },
    // On the plate
    { kind: 'sausage', x: -49, z: 41, w: 25, d: 7, h: 6.5, turn: 0.55 }, { kind: 'sausage', x: -28, z: 83, w: 25, d: 7, h: 6.5, turn: 0.25 }, { kind: 'mushroom', x: -8, z: 62, r: 4.6, h: 6 },
  ],
  roofs: [
    { kind: 'news', x: -129.5, z: 24, w: 34, d: 26, h: 15, turn: 0.07 },
    { kind: 'loaf', x: -149.5, z: -95, w: 40, d: 30, h: 20, turn: 0.44 },
  ],
  routes: [
    { name: 'Rim run', veil: { kind: 'crumbs' }, from: 1.15, to: 11.08, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'ribbon', ai: 0.25,
      points: [[-85.2, 120.1, 0], [-29.6, 124.2, 0, { drop: 'right' }], [27.1, 129.8, 0], [55.7, 124.8, 0, { jump: true, gap: 17 }], [72.6, 118.5, 0], [105.6, 108.5, 0], [128.1, 112.4, 0], [164.5, 134.6, 0], [193.3, 135.6, 0], [218.3, 119.9, 0, { drop: false }], [238.2, 74.7, 0], [245.8, 28.4, 0]] },
    { name: 'Knife bridge', veil: { kind: 'crumbs' }, from: 34.86, to: 47.16, lead: 4.6, retry: true, width: 4.6, surf: 'butter', edge: 'drop', land: 'cloth', look: 'knife', bridge: true, ai: 0.25,
      points: [[3.2, -38.8, 0.6], [-33.3, -48.2, 1.7], [-78.2, -71.8, 2.8, { jump: true, gap: 18 }], [-97.9, -84.5, 2.4], [-132.2, -107.8, 1.5], [-155.6, -138, 0.7]] },
  ],
  heights: [[0.23, 0], [2.27, 7.7], [3.02, 7.7], [3.05, 0], [15.22, 0], [17, 15], [21.25, 15], [23.28, 0], [24.95, 0], [26.03, 4.6], [28.41, 4.6], [29.59, 6.1], [32.7, 6.1], [46.45, 0.4], [47.51, 4.6], [47.7, 4.6], [49.14, 0], [51.13, 13], [51.2, 13], [52.44, 5], [54.39, 5], [55.57, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[12.75, ['triple'], 1], [16, ['roll', 'roll'], 0.9], [17.2, ['double', 'table'], 0.9], [21.29, ['roll', 'roll', 'roll', 'roll', 'roll'], 0.9], [26.19, ['table'], 1], [29.78, ['table'], 0.95], [43.94, ['table'], 1], [49.88, ['roll', 'roll', 'low'], 1]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[43, 192.6, 0.24, 'table', 0.68], [127, 206.4, -0.09, 'double', 0.68]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0xd8a860, 0xb88444], g: 'crumb', r: 0.95 }, // what the jumps are made of (see mounds.js)
  camber: [[8.16, 10.15, 0.42], [21.45, 25.55, 0.42], [40.24, 42.76, -0.42], [47.38, 51.48, 0.42], [54.55, 56.08, 0.38]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  wide: [[17.4, 19.6, 4.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 15.28, lat: -4 }, { u: 28.6, lat: 4 }, { u: 54.8, lat: 3 }, { route: 0, at: 0.6 }, { route: 0, at: 0.87 }, { route: 1, at: 0.69 }, { route: 1, at: 0.86 }],
  boosts: [{ u: 42.1 }, { u: 55.09 }, { route: 0, at: 0.19 }, { route: 0, at: 0.45 }, { route: 1, at: 0.26 }],
  spills: [
    { surf: 'milk', x: -17, z: -2, rx: 11, rz: 9, seed: 1.2 },
  ],
  smash: [
    { u: 6.95, kind: 'blocks', lat: 17, n: 2, gap: 5 }, { u: 32.4, kind: 'biscuits', lat: 9, n: 2, gap: 6 }, { u: 41.7, kind: 'hoops', lat: 8, n: 2, gap: 3 }, { u: 56.3, kind: 'berries', lat: 8, n: 2, gap: 4 },
    { route: 0, at: 0.55, kind: 'sugar', lat: -3.2 }, { route: 0, at: 0.62, kind: 'hoops', lat: 2.4, n: 3, gap: 4 }, { route: 1, at: 0.9, kind: 'sugar', lat: 3 },
  ],
  herds: [{ u: 41.0, kind: 'ant', n: 5, spread: 7 }],
  hazards: [{ kind: 'tilt', push: 14, period: 17, lean: 3.4, floor: -3 }], // somebody leans on the table
  // An orange rolls across the top straight and off the back of the table
  // The cereal box stands by the right-hand straight until the last lap
  tree: { name: 'Cereal', u: 14.05, side: -1, root: 52, len: 48, half: 17 },
  targets: [{ u: 3, x: 22, z: 181, r: 12.8 }], // the round felt mat on the bench
  toaster: { x: 172, y: 32, z: -76, period: 14, spots: [{ u: 15.0, lat: -4.4 }] },
  // Things on the table: kind, x, z, then r (round) or w, d (box, turned by `turn`), h = height
  things: [
    { kind: 'toaster', x: 172, z: -76, w: 62, d: 34, h: 32 }, { kind: 'mug', x: 98, z: 6, r: 15, h: 19 }, { kind: 'butter', x: 158, z: 78, w: 32, d: 21, h: 9 },
    { kind: 'teapot', x: -186, z: 20, r: 27, h: 32 },
    { kind: 'vase', x: -46, z: -150, r: 14, h: 62 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.6, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.35, side: 'both', n: 30, spread: 12 },
    { u: 13.4, side: -1, n: 20, spread: 9 },
    { u: 17.4, n: 24 },
    { u: 30.3, n: 24, spread: 9 },
    { u: 41.5, n: 20, spread: 9 },
    { u: 49, n: 24 },
    { u: 55.8, n: 24 },
  ],
};
