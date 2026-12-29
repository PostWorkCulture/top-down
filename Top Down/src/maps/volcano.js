// Volcano. x = east, z = south, y = up. Black rock, old bones and lava. One long climb that winds round the volcano to the very top, a leap across the
// crater with the lava boiling underneath, a second leap down over the road you came up, a run down to the plain, across the ash with no road,
// through the ribs of something enormous, over the lava river and home.
export default {
  id: 'volcano',
  name: 'Volcano',
  laps: 3, fall: -16, rough: 'dirt', // beside the road: dust, not grass (see verge.js)
  dirt: { c: [[0.02, 0.0175, 0.0165], [0.052, 0.046, 0.043]], pale: [0.13, 0.117, 0.108], blocks: [0xe6dabb, 0xd65a1e] }, // see dirt.js
  earth: { dust: [0.24, 0.21, 0.19], mark: [0.1, 0.09, 0.084] },
  points: [
    [30, 126, 6, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: false }],
    [28, 66, 6],
    [28, 6, 7],
    [32, -54, 9],
    [44, -114, 12], // up the west side
    [66, -172, 16],
    [100, -226, 20],
    [146, -272, 25],
    [204, -304, 30], // round the back
    [268, -320, 35],
    [334, -316, 40],
    [394, -292, 45],
    [436, -246, 50], // the east side
    [450, -186, 55],
    [434, -128, 60],
    [392, -84, 65], // across the front
    [334, -64, 70],
    [276, -72, 75],
    [229, -106, 80],
    [211, -158, 85],
    [232, -204, 89], // the rim
    [282, -206, 90, { jump: true, gap: 40 }], // across the crater. Any longer, and a boost takes you over the next edge as well
    [366, -180, 80],
    [414, -164, 78, { jump: true, gap: 44 }], // over the road you came up. Beyond it the road runs straight and falls away as fast as you do, so that flat out is a soft landing
    [508, -133, 64],
    [564, -115, 60],
    [620, -94, 46],
    [656, -44, 26],
    [664, 16, 11],
    [630, 86, 7],
    [554, 132, 5.6],
    [494, 150, 5], // the ash
    [434, 152, 4.4],
    [374, 148, 4.4],
    [314, 146, 5],
    [254, 150, 6], // through the ribs
    [204, 158, 7, { jump: true, gap: 40 }], // over the lava river
    [130, 176, 6],
    [80, 188, 6],
    [44, 170, 6],
  ],
  country: { inland: true, rise: 9, under: 3, dry: true, embers: 1.1, sides: [[4.5, 9, -12, 0], [10.6, 20.2, -24, 0], [24.3, 29, -6, -18]], craters: [{ x: 322, z: -190, r: 50, floor: 66, wall: 0.42, over: true, rock: true }],
    rivers: [{ path: [[176, 330], [172, 240], [168, 166], [156, 96], [196, 44], [262, 30], [330, 40], [410, 44], [500, 34]], w: 13, bed: -4, bank: 12 }, { path: [[440, 44], [520, 30]], w: 30, bed: -4, bank: 14 }],
    paint: { grass: [[0.045, 0.038, 0.037], [0.1, 0.086, 0.082], [0.085, 0.071, 0.066]], moss: [0.05, 0.043, 0.04], rock: [[0.014, 0.012, 0.012], [0.15, 0.125, 0.118]], dirt: [[0.095, 0.083, 0.08], [0.15, 0.132, 0.126], [0.2, 0.175, 0.165]], sand: [[0.03, 0.025, 0.024], [0.06, 0.05, 0.046]] } },
  ground: [
    { field: 'ash', path: [[488, 150, 4.9], [434, 152, 4.4], [374, 148, 4.4], [318, 146, 4.9]], r: 45, surf: 'dirt', land: 'grass', wave: 0.3 },
  ],
  solids: [{ kind: 'skull', x: 404, z: 134, r: 8, h: 12, round: true }],
  hills: [],
  routes: [
    { name: 'Bone bridge', veil: { kind: 'dust' }, look: 'rock', tones: [0xe6dabb, 0xd3c4a1, 0xf0e6cc], top: [0xc9b993, 0xe9dec0], from: 25.8, to: 29.74, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'grass', bridge: true, ai: 0.25, points: [[634, -56, 40], [628, -18, 27, { jump: true, gap: 16 }], [623, 0, 24, { edge: 'drop' }], [606, 76, 13, { edge: 'fence' }]] },
    // It keeps clear of the crater: any closer, and from the camera the lake of lava covers the cars
    { name: 'Goat path', veil: { kind: 'dust', long: 30 }, look: 'path', tones: [0x5a4a44, 0x6b5850, 0x4a3d39], from: 5, to: 13.3, width: 4.4, surf: 'dirt', edge: 'fence', land: 'grass', ai: 0.25, points: [[112, -216, 20], [180.4, -253.2, 27, { jump: true, gap: 24 }], [249, -273, 32, { edge: 'fence' }], [306, -276.4, 37.5, { edge: 'fence' }], [358, -262.6, 43.5], [404.8, -231.6, 50]] },
  ],
  camber: [[16.1, 18.3, -0.42], [18.48, 20.4, -0.42]],
  heights: [[0.43, 0], [1.23, 5.8], [3.04, 5.8], [3.8, 0], [7.8, 0], [8.34, 3.5], [8.43, 3.5], [8.98, 0], [28.3, 0], [29.1, 6.5], [29.17, 6.5], [30.13, 0]],
  bmx: [[1.35, ['double'], 1.2], [3.24, ['table'], 0.95], [6.21, ['table'], 1.2], [8, ['whoops'], 1], [9.11, ['table', 'table', 'table'], 0.8], [14.38, ['double'], 1], [16.72, ['low', 'roll', 'roll', 'roll', 'roll'], 1], [27.28, ['table', 'table'], 0.8], [37.56, ['roll', 'roll'], 1]],
  wide: [[6.4, 8.8, 4], [21.85, 22.9, 5], [34.75, 35.9, 5]],
  pickups: [{ u: 4.38, lat: -4 }, { u: 14, lat: 4 }, { u: 20, lat: -4 }, { u: 32, lat: 4 }, { u: 37.44, lat: 4 }, { route: 0, at: 0.68 }, { route: 0, at: 0.86 }, { route: 1, at: 0.46 }, { route: 1, at: 0.9 }],
  boosts: [{ u: 0.49 }, { u: 16.34 }, { u: 29.7 }, { route: 0, at: 0.59 }, { route: 1, at: 0.21 }, { route: 1, at: 0.55 }],
  mounds: [[369, 148, -3.11, 'double', 0.8]], moundLook: { c: [0x4a4340, 0x2c2826], g: 'crumb', r: 0.95 },
  smash: [], herds: [], crowds: [{ u: 0.5, side: 1, n: 20, spread: 12 }],
  calm: -0.5,
};
