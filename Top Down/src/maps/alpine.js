// Snow pass. x = east, z = south, y = up, water level = 0. A mountain road: hairpin after hairpin up to the summit, then all of that height given
// back in one long run, off the ski jump, across the frozen lake and home through the trees. Up the right side of the map, down the left.
export default {
  id: 'alpine',
  name: 'Snow pass',
  laps: 3,
  dirt: { c: [[0.062, 0.039, 0.027], [0.13, 0.085, 0.058]], blocks: [0xf0f4fa, 0x1f5fae] }, // see dirt.js
  earth: { dust: [0.27, 0.2, 0.15], mark: [0.03, 0.019, 0.013] },
  points: [
    [520, 150, 6, { surf: 'tarmac', edge: 'wall', land: 'snow', bridge: false }],
    [520, 92, 6],
    [518, 34, 7],
    [512, -24, 9],
    [494, -78, 12],
    [446, -104, 15],
    [390, -106, 18],
    [340, -100, 21], // the ski run goes straight up from here
    [296, -106, 24], // the first hairpin
    [274, -144, 27],
    [302, -182, 30],
    [362, -190, 33],
    [430, -194, 36],
    [474, -209, 39], // the second
    [490, -248, 42],
    [466, -286, 45],
    [410, -298, 48],
    [346, -302, 51],
    [290, -314, 54],
    [234, -328, 57], // the summit
    [178, -318, 57],
    [130, -286, 54, { jump: true, gap: 66 }], // the ski jump
    [68, -226, 33],
    [28, -186, 25],
    [14, -136, 18],
    [38, -92, 11.5],
    [88, -58, 7.4], // the frozen lake
    [140, -18, 6],
    [186, 24, 6],
    [214, 66, 7],
    [200, 112, 9], // through the trees
    [146, 148, 11],
    [134, 196, 12],
    [178, 234, 11],
    [234, 218, 10],
    [276, 184, 11, { jump: true, gap: 40 }], // over the frozen stream
    [330, 146, 9],
    [376, 130, 8],
    [414, 150, 7],
    [430, 192, 6],
    [464, 220, 6],
    [504, 200, 6],
  ],
  country: { inland: true, rise: 30, under: 3, rivers: [{ path: [[210, 300], [268, 226], [304, 164], [322, 90], [300, 24], [268, -22], [234, -54]], w: 9, bed: 1.6, bank: 11, ice: true }], dry: true, white: true,
    sides: [[4.2, 8.2, -10, 0], [8.2, 9.8, -13, 0], [10, 13, 8, -14], [13, 14.8, 0, -14], [15, 19.4, -17, 9], [19.4, 20.8, -13, 0], [22, 24, -9, 0]],
    paint: { sand: [[0.36, 0.58, 0.74], [0.5, 0.7, 0.83]], snow: [[0.5, 0.6, 0.79], [0.79, 0.83, 0.9]], rock: [[0.045, 0.05, 0.065], [0.24, 0.26, 0.31]], grass: [[0.06, 0.08, 0.05], [0.1, 0.12, 0.07], [0.08, 0.11, 0.07]], moss: [0.16, 0.18, 0.2], dirt: [[0.3, 0.36, 0.46], [0.5, 0.56, 0.66], [0.62, 0.68, 0.76]] } },
  ground: [
    { field: 'lake', path: [[98, -50, 6.8], [146, -14, 6], [188, 26, 6], [212, 60, 6.6]], r: 48, surf: 'deep', land: 'snow', wave: 0.3, bumps: [[118, 4, 18, 1.6], [186, -20, 18, 1.8], [226, 26, 16, 1.4]] },
  ],
  spills: [{ surf: 'ice', x: 149, z: 30, rx: 58, rz: 15, turn: 0.76, seed: 0.7 }], // the short way: to the right of the hut
  solids: [{ kind: 'hut', x: 158.5, z: 18.8, r: 7.5, pad: 0.4, h: 9, round: true }, { kind: 'stone', x: 186, z: -20, r: 4, pad: 0.5, h: 5.5 }, { kind: 'stone', x: 226, z: 24, r: 3.4, pad: 0.4, h: 4.6 }], // pad: they are drawn r * 1.12 across, see wild.js
  hills: [
    { x: 404, z: -148, r: 20, h: 32, kind: 'snow' }, { x: 380, z: -246, r: 26, h: 52, kind: 'snow' }, { x: 230, z: -240, r: 44, h: 62, kind: 'snow' }, { x: 560, z: -176, r: 40, h: 58, kind: 'snow' }, { x: 566, z: -40, r: 32, h: 36, kind: 'snow' },
    { x: 330, z: -372, r: 44, h: 84, kind: 'snow' }, { x: 480, z: -364, r: 46, h: 78, kind: 'snow' }, { x: 180, z: -392, r: 46, h: 82, kind: 'snow' }, { x: 36, z: -322, r: 46, h: 64, kind: 'snow' }, { x: -48, z: -170, r: 40, h: 52, kind: 'snow' },
    { x: 150, z: -164, r: 40, h: 44, kind: 'snow' }, { x: 6, z: -26, r: 34, h: 34, kind: 'snow' }, { x: 420, z: 30, r: 48, h: 34, kind: 'snow' }, { x: 40, z: 106, r: 36, h: 28, kind: 'snow' },
  ],
  routes: [
    { name: 'Ski run', look: 'snow', veil: { kind: 'snow', long: 14, c: [[0.5, 0.6, 0.78], [0.8, 0.84, 0.9]] }, from: 23.8, to: 32.28, width: 4.6, surf: 'snow', edge: 'fence', land: 'snow', ai: 0.25, points: [[18.3, -116.3, 15.6], [30.4, -85.8, 18.1], [39.3, -57.2, 16], [63, -40, 13.9], [79.6, -15.2, 12.3], [73.3, 16.4, 12.1], [88.7, 33.8, 12.1], [94.4, 61.8, 12.1], [110.4, 89.4, 12.6, { jump: true, gap: 18 }], [124.3, 110.4, 12.9], [130.6, 148.9, 13.6], [128.3, 176, 14.1]] },
    { name: 'Frozen stream', veil: { kind: 'snow', long: 14, c: [[0.5, 0.6, 0.78], [0.8, 0.84, 0.9]] }, look: 'stream', from: 29.96, to: 34.21, width: 4.4, surf: 'ice', edge: 'fence', land: 'snow', ai: 0.25, points: [[187.6, 145.1, 10], [195, 175.1, 11, { jump: true, gap: 18 }], [211.5, 197.3, 9]] },
  ],
  camber: [[4.72, 6.25, 0.42], [7.4, 10.52, -0.42], [13.69, 15.46, 0.42], [22.82, 24.36, 0.42], [31.86, 33.69, 0.42], [37.2, 39, -0.36], [39.22, 41.07, 0.42]],
  heights: [[0.07, 0], [0.96, 3.5], [2.39, 3.5], [6.73, 0], [9.39, 10], [9.51, 10], [11.52, 0], [31, 0], [32, 6], [32.1, 6], [33.2, 0], [38.89, 0], [39.95, 6.1], [40.11, 6.1], [41.13, 0]],
  bmx: [[1.08, ['table'], 0.85], [2.9, ['table'], 0.9], [4.62, ['roll', 'roll', 'roll', 'roll'], 0.9], [7.23, ['roll', 'roll', 'roll'], 1.1], [9.14, ['roll', 'roll', 'roll'], 0.9], [11.64, ['table'], 0.95], [13.76, ['roll', 'roll'], 0.9], [15.04, ['roll', 'roll'], 0.9], [16.21, ['table', 'table', 'table'], 0.8], [22.88, ['roll', 'roll', 'roll', 'roll', 'roll'], 0.9], [30.94, ['low', 'low'], 1], [36.77, ['low', 'roll', 'roll', 'roll'], 1]],
  wide: [[15.9, 18.6, 4.5], [0.2, 0.9, 3]],
  pickups: [{ u: 4.5, lat: 4 }, { u: 13.6, lat: -4 }, { u: 19.68, lat: 4 }, { u: 23.8, lat: -4 }, { u: 27.5, lat: 31 }, { u: 36.75, lat: 4 }, { route: 0, at: 0.6 }, { route: 0, at: 0.82 }, { route: 1, at: 0.39 }],
  boosts: [{ u: 0.35 }, { u: 6.36 }, { u: 10.97 }, { route: 0, at: 0.287 }],
  mounds: [[96, -52, 0.65, 'table', 0.62], [196, 26, 1.06, 'double', 0.7]], moundLook: { c: [0xe9f1fb, 0xb9cbe2], g: 'none', r: 0.6 },
  smash: [], herds: [], crowds: [{ u: 0.5, side: -1, n: 20, spread: 12 }, { u: 4.4, side: 1, n: 24, spread: 12 }, { u: 13.1, side: 1, n: 24, spread: 10 }, { u: 16.2, side: 1, n: 18, spread: 9 }, { u: 33, side: 1, n: 24, spread: 10 }, { u: 40, side: 1, n: 24, spread: 10 }],
  arrows: 'dark', calm: 0.3,
};
