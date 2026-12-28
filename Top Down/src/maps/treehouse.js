// Treehouse. x = east, z = south, y = up. An autumn wood with one giant oak in it. Up through the trees, on to a plank road that climbs all the way
// round the oak to the treehouse at the top, then off the end of the planks and down, a very long way, to the forest floor. Over the stream, across the
// glade round a fallen giant, along a second walkway through the treetops, and home down the hollow.
// The planks stand on posts: their points are at the height of the forest floor, and heights says how high they climb.
export default {
  id: 'treehouse',
  name: 'Treehouse',
  laps: 3, fall: -16, rough: 'dirt', // beside the road: dust, not grass (see verge.js)
  dirt: { c: [[0.078, 0.043, 0.021], [0.17, 0.1, 0.05]], blocks: [0xefe2c6, 0xb8482a], boards: 0x916640 }, // see dirt.js
  earth: { dust: [0.32, 0.21, 0.12], mark: [0.035, 0.019, 0.009] },
  points: [
    [646, 190, 6, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: false }],
    [648, 130, 6],
    [648, 70, 6],
    [646, 10, 6],
    [646, -50, 6],
    [638, -110, 6, { bridge: true }], // on to the planks
    [614, -168, 6],
    [568, -210, 6],
    [510, -232, 6],
    [448, -242, 6], // behind the oak
    [386, -238, 6],
    [330, -212, 6],
    [298, -164, 6],
    [298, -106, 6],
    [330, -60, 6],
    [380, -40, 6], // past the front of the treehouse
    [438, -38, 6, { jump: true, gap: 86 }], // off the end, and down
    [528, -36, 6, { bridge: false }],
    [570, -26, 6],
    [592, 10, 6],
    [584, 56, 6],
    [548, 90, 6],
    [494, 100, 5], // the glade
    [438, 96, 4.4],
    [382, 90, 4.4],
    [326, 78, 5],
    [276, 54, 6, { bridge: true }], // the second walkway
    [238, 12, 6],
    [218, -44, 6],
    [202, -100, 6],
    [170, -164, 6],
    [116, -196, 6],
    [58, -168, 6],
    [40, -106, 6],
    [64, -40, 6, { jump: true, gap: 46 }], // down on to the hill
    [86, 44, 6, { bridge: false }],
    [86, 108, 6],
    [112, 170, 6],
    [170, 204, 6],
    [234, 204, 6],
    [294, 188, 6],
    [350, 176, 6],
    [408, 182, 6],
    [466, 194, 6],
    [524, 216, 6],
    [578, 246, 6],
    [626, 240, 6],
  ],
  country: { inland: true, rise: 5, dry: true, under: 4, paint: { grass: [[0.15, 0.092, 0.038], [0.25, 0.152, 0.062], [0.25, 0.142, 0.052]], moss: [0.13, 0.12, 0.03], rock: [[0.07, 0.06, 0.05], [0.34, 0.29, 0.23]], dirt: [[0.2, 0.115, 0.05], [0.36, 0.2, 0.08], [0.5, 0.29, 0.11]] } },
  ground: [
    { field: 'glade', path: [[500, 99, 5.2], [438, 96, 4.4], [382, 90, 4.4], [328, 79, 5]], r: 45, surf: 'dirt', land: 'grass', wave: 0.4 },
  ],
  solids: [{ kind: 'toadstool', x: 408, z: 78, r: 7.5, h: 12, round: true }],
  hills: [],
  routes: [
    { name: 'Rope bridge', veil: { kind: 'autumn', long: 8 }, look: 'rope', from: 28.81, to: 33.35, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'grass', bridge: true, ai: 0.25, points: [[170.2, -127.7, 5], [102.6, -147.7, 2.5, { edge: 'drop' }], [61.4, -125.8, 5, { edge: 'fence' }]] },
    { name: 'Hollow log', veil: { kind: 'autumn', long: 20 }, look: 'log', from: 33.56, to: 39.64, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'grass', bridge: true, ai: 0.25, points: [[86, -19, 10], [109.1, 39.8, 8, { jump: true, gap: 16 }], [117.8, 54.4, 8], [131.3, 76.2, 8], [159.8, 115.5, 9, { edge: 'drop' }], [199.1, 174.9, 8, { edge: 'fence' }]] },
  ],
  camber: [[9.56, 11.35, 0.38], [13.48, 15.22, 0.38], [18, 20.6, -0.42], [35.61, 37.55, 0.41]],
  heights: [[4.7, 0], [15.1, 70], [16.05, 70], [16.96, 0], [24.65, 0], [25.92, 25.8], [28.53, 25.8], [29.16, 30], [30.19, 20], [30.28, 20], [31.42, 30], [33.9, 30], [34.4, 30], [35, 14], [36.6, 0]],
  bmx: [[0.9, ['table', 'double'], 1], [4.89, ['table'], 1.15], [7.33, ['double'], 1.15], [9.13, ['low', 'roll', 'roll'], 1], [11.48, ['triple'], 1.15], [13.6, ['low', 'low'], 0.9], [18.22, ['low', 'roll', 'roll'], 1], [26.04, ['table', 'double'], 0.8], [30.16, ['table', 'roll'], 0.8], [35.64, ['roll', 'roll', 'low'], 1], [37.68, ['double'], 1], [40.4, ['double', 'table'], 1], [44.21, ['table'], 1]],
  wide: [[5.6, 8.6, 4]],
  pickups: [{ u: 4, lat: 4 }, { u: 11, lat: -4 }, { u: 19.41, lat: 4 }, { u: 24.4, lat: -22 }, { u: 31.12, lat: -4 }, { u: 45.47, lat: -4 }, { route: 0, at: 0.42 }, { route: 0, at: 0.71 }, { route: 1, at: 0.5 }, { route: 1, at: 0.89 }],
  boosts: [{ u: 20.81 }, { u: 32.82 }, { u: 46.67 }, { route: 0, at: 0.29 }, { route: 1, at: 0.44 }],
  mounds: [[369, 88, -2.9, 'double', 0.7], [501, 100, -3.09, 'table', 0.7]], moundLook: { c: [0x8a6a42, 0x5f452a], g: 'crumb', r: 0.95 },
  smash: [], herds: [], crowds: [{ u: 0.5, side: -1, n: 20, spread: 12 }, { u: 20, side: -1, n: 20, spread: 9 }],
  calm: -0.2,
};
