// Breakfast table. x = east, z = south (towards the camera), the table top is y = 0.
// The road goes through breakfast, not round it: off the table on to a bench of
// toys, back up, through the fruit bowl, over the plate, under the newspaper and
// through a loaf. Same format as island.js, plus:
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
    [252, 172, -35.4],
    [272, 132, -35, { jump: true, spring: true }], // the toaster pops you back up
    [250, 44, 0.4],
    [246, 14, 0],
    [241, -12, 0],
    [238, -36, 0],
    [238, -66, 0, { drop: 'right' }],
    [222, -116, 0, { drop: false, mark: 'arrow' }],
    [178, -148, 0],
    [128, -158, 0],
    [90, -142, 1.4],
    [74, -112, 4], // fruit bowl
    [62, -72, 1.4],
    [27, -50, 4],
    [2, -37, 4],
    [-14, -12, 1.6],
    [-15, 20, 2], // plate
    [-36, 60, 0.8],
    [-78, 72, 2],
    [-106, 68, 0],
    [-127, 42, 0],
    [-131, 0, 0], // newspaper
    [-133, -44, 0],
    [-140, -76, 3], // loaf
    [-156, -108, 3],
    [-180, -136, 0.8],
    [-207, -143, 1],
    [-233, -120, 1.8],
    [-239, -84, 3],
    [-238, -44, 3.4, { jump: true }], // over the pancakes
    [-237, 10, 0],
    [-238, 64, 0, { mark: 'arrow' }],
    [-219, 116, 0],
  ],
  ground: [
    { box: [-32, 163, 232, 240], y: BENCH },
    { dish: true, kind: 'fruitbowl', x: 62, z: -72, r: 41, flat: 14, floor: 1.4, rim: 4 },
    { dish: true, kind: 'plate', x: -36, z: 60, r: 44, flat: 28, floor: 0.8, rim: 2 },
    { pool: true, kind: 'bowl', x: -57.5, z: -9.5, r: 24, y: 6.4 },
  ],
  // Each open stretch has one fast lane down the middle and tighter ways either side.
  solids: [
    // On the bench
    { kind: 'bag', x: 112, z: 181, w: 34, d: 20, h: 30, turn: -0.6 }, { kind: 'yarn', x: 80, z: 216, r: 8.5, h: 17 }, { kind: 'books', x: 136, z: 227, w: 30, d: 20, h: 7, turn: 0.45, wall: true },
    { kind: 'block', x: 153, z: 180, w: 9, d: 9, h: 9, turn: 0.4 }, { kind: 'block', x: 161.6, z: 176.4, w: 9, d: 9, h: 9, turn: 0.4 }, { kind: 'dino', x: 182, z: 218, r: 7, h: 15 },
    { kind: 'pencil', x: 84.3, z: 172.6, w: 32, d: 3, h: 3, turn: -0.62, wall: true }, { kind: 'pencil', x: 104.4, z: 232.8, w: 32, d: 3, h: 3, turn: 0.45, wall: true },
    { kind: 'bolster', x: 126, z: 237, w: 208, d: 6, h: 6, wall: true }, { kind: 'skirt', x: 127, z: 165, w: 198, d: 4, h: 8, wall: true },
    // In the fruit bowl
    { kind: 'apple', x: 47, z: -82, r: 7.6, h: 15 }, { kind: 'orange', x: 80, z: -58, r: 8, h: 16 }, { kind: 'green', x: 52, z: -42, r: 6.6, h: 13 },
    // On the plate
    { kind: 'sausage', x: -45, z: 44, w: 25, d: 7, h: 6.5, turn: 0.55 }, { kind: 'sausage', x: -30, z: 80, w: 25, d: 7, h: 6.5, turn: 0.25 }, { kind: 'tomato', x: -63, z: 54, r: 5, h: 6 }, { kind: 'mushroom', x: -8, z: 62, r: 4.6, h: 6 },
  ],
  roofs: [
    { kind: 'news', x: -129.5, z: 24, w: 34, d: 26, h: 15, turn: 0.07 },
    { kind: 'loaf', x: -149.5, z: -95, w: 40, d: 30, h: 20, turn: 0.44 },
  ],
  routes: [
    { name: 'Rim run', from: 1.2, to: 13.39, width: 4.6, surf: 'tarmac', edge: 'wall', drop: 'right', land: 'cloth', look: 'ribbon', ai: 0.25,
      points: [[-78, 107.5, 0], [-33, 119, 0], [30.1, 157.7, 0], [67.8, 153.3, 0], [100.5, 101.9, 0], [137.5, 104.3, 0], [156, 135.9, 0], [178.9, 147.1, 0], [216.4, 124.6, 0], [208.1, 55.2, 0], [240, 24.4, 0]] },
    { name: 'Knife bridge', from: 22.4, to: 31.4, lead: 4.6, retry: true, width: 4.6, surf: 'butter', edge: 'drop', land: 'cloth', look: 'knife', bridge: true, ai: 0.25,
      points: [[-19, -21.6, 7], [-41, -14, 11.2, { jump: true }], [-75, -2.4, 11.2], [-98, 3, 6.6], [-118, -8, 2]] },
  ],
  pickups: [{ u: 14.6, lat: -4 }, { u: 24.6, lat: -4 }, { u: 39.8, lat: 3 }, { route: 0, at: 0.8 }, { route: 1, at: 0.74 }, { route: 0, at: 0.45, kind: 'rocket' }, { route: 1, at: 0.634, kind: 'shield' }],
  boosts: [{ u: 14.2, lat: 5 }, { u: 17.6, lat: 5 }, { u: 40, lat: 5 }, { route: 0, at: 0.18, lat: -2.4 }],
  spills: [
    { surf: 'milk', x: -17, z: -2, rx: 11, rz: 9, seed: 1.2 },
    { surf: 'syrup', x: -108, z: 62, rx: 6, rz: 9, seed: 2.6 },
  ],
  smash: [
    { u: 1.7, kind: 'sugar', lat: 8, n: 2, gap: 6 }, { u: 5.75, kind: 'blocks', lat: -13, n: 2, gap: 6 }, { u: 6.95, kind: 'blocks', lat: 12, n: 2, gap: 5 }, 
    { u: 16.5, kind: 'berries', lat: -8.2, n: 3, gap: 4 }, { u: 18.6, kind: 'biscuits', lat: 8, n: 2, gap: 6 }, { u: 28.7, kind: 'hoops', lat: 6, n: 4, gap: 3 },
    { u: 33.7, kind: 'biscuits', lat: 8, n: 2, gap: 6 }, { u: 36.3, kind: 'sugar', lat: -8, n: 2, gap: 5 }, { u: 39.5, kind: 'hoops', lat: -6, n: 4, gap: 3 }, { u: 41.3, kind: 'berries', lat: 8, n: 3, gap: 4 },
    { route: 0, at: 0.42, kind: 'sugar', lat: -3.2 }, { route: 0, at: 0.62, kind: 'hoops', lat: 2.4, n: 3, gap: 4 }, { route: 1, at: 0.9, kind: 'sugar', lat: 3 },
  ],
  herds: [{ u: 6.2, kind: 'ant', n: 9, spread: 9 }, { u: 28.0, kind: 'ant', n: 8, spread: 6 }, { u: 39.3, kind: 'ant', n: 10, spread: 8 }],
  hazards: [{ kind: 'tilt', push: 14, period: 17, lean: 3.4, floor: -3 }, { kind: 'press', look: 'pancake', u: 40.45, lat: -4.7, w: 4.6, l: 5, period: 4.2, fall: 0.6, down: 0.9, lift: 0.6, warn: 1.2 }], // somebody leans on the table, and somebody is making pancakes
  // An orange rolls across the top straight and off the back of the table
  boulder: { name: 'Orange', u: 18.0, side: -1, from: 40, to: 96, period: 11, r: 4.6, speed: 19 },
  // The cereal box stands by the right-hand straight until the last lap
  tree: { name: 'Cereal', u: 14.05, side: -1, root: 58, len: 54, half: 17 },
  toaster: { x: 172, y: 32, z: -76, period: 14, spots: [{ u: 15.0, lat: -3.6 }, { u: 15.55, lat: 3.4, late: 0.35 }] },
  // Things on the table: kind, x, z, then r (round) or w, d (box, turned by `turn`), h = height
  things: [
    { kind: 'toaster', x: 172, z: -76, w: 62, d: 34, h: 32 }, { kind: 'mug', x: 92, z: 16, r: 15, h: 19 }, { kind: 'butter', x: 158, z: 78, w: 32, d: 21, h: 9 }, { kind: 'jam', x: 98, z: 70, r: 9, h: 15 }, { kind: 'honey', x: 106, z: 134, r: 10, h: 19 },
    { kind: 'fork', x: 26, z: 72, w: 7, d: 46, h: 1 }, { kind: 'knife', x: 37, z: 72, w: 6, d: 46, h: 1 }, { kind: 'teapot', x: -186, z: 20, r: 27, h: 32 },
    { kind: 'vase', x: -18, z: -128, r: 14, h: 62 }, { kind: 'sugarbowl', x: 22, z: -158, r: 13, h: 13 }, { kind: 'bottle', x: -66, z: -150, r: 13, h: 48 }, { kind: 'salt', x: -98, z: -140, r: 7, h: 19 }, { kind: 'pepper', x: -104, z: -160, r: 7, h: 19 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.6, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.35, side: 'both', n: 30, spread: 12 },
    { u: 13.4, side: -1, n: 20, spread: 9 },
    { u: 16.9, n: 24 },
    { u: 19.2, n: 24, spread: 9 },
    { u: 28.5, n: 20, spread: 9 },
    { u: 35.5, n: 24 },
    { u: 40.8, n: 24 },
  ],
};
