// Snow pass. x = east, z = south, y = up, water level = 0. A mountain road: hairpin after hairpin up to the summit, then all of that height given
// back in one long run, off the ski jump, across the frozen lake and home through the trees. Up the right side of the map, down the left.
export default {
  id: 'alpine',
  name: 'Snow pass',
  laps: 3,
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
    [158, 146, 11],
    [152, 190, 12],
    [186, 220, 11],
    [234, 214, 10],
    [276, 184, 11, { jump: true, gap: 40 }], // over the frozen stream
    [330, 146, 9],
    [376, 130, 8],
    [414, 150, 7],
    [430, 192, 6],
    [464, 220, 6],
    [504, 200, 6],
  ],
  country: { inland: true, rise: 30, under: 3, rivers: [{ path: [[210, 300], [268, 226], [304, 164], [322, 90], [300, 20], [250, -30], [196, -40]], w: 9, bed: 1.6, bank: 11, ice: true }], dry: true, white: true,
    paint: { sand: [[0.36, 0.58, 0.74], [0.5, 0.7, 0.83]], snow: [[0.5, 0.6, 0.79], [0.79, 0.83, 0.9]], rock: [[0.045, 0.05, 0.065], [0.24, 0.26, 0.31]], grass: [[0.06, 0.08, 0.05], [0.1, 0.12, 0.07], [0.08, 0.11, 0.07]], moss: [0.16, 0.18, 0.2], dirt: [[0.3, 0.36, 0.46], [0.5, 0.56, 0.66], [0.62, 0.68, 0.76]] } },
  ground: [
    { field: 'lake', path: [[98, -50, 6.8], [146, -14, 6], [188, 26, 6], [212, 60, 6.6]], r: 40, surf: 'snow', land: 'snow', wave: 0.3, bumps: [[118, 4, 18, 1.6], [186, -20, 18, 1.8], [226, 26, 16, 1.4]] },
  ],
  spills: [{ surf: 'ice', x: 150, z: -8, rx: 27, rz: 19, seed: 0.7 }],
  solids: [{ kind: 'stone', x: 122, z: 8, r: 3.6, pad: 0.45, h: 5 }, { kind: 'stone', x: 186, z: -20, r: 4, pad: 0.5, h: 5.5 }, { kind: 'stone', x: 226, z: 24, r: 3.4, pad: 0.4, h: 4.6 }, { kind: 'stone', x: 158, z: 40, r: 3.4, pad: 0.4, h: 4.6 }], // pad: they are drawn r * 1.12 across, see wild.js
  hills: [
    { x: 404, z: -148, r: 20, h: 32, kind: 'snow' }, { x: 380, z: -246, r: 26, h: 52, kind: 'snow' }, { x: 230, z: -240, r: 44, h: 62, kind: 'snow' }, { x: 560, z: -176, r: 40, h: 58, kind: 'snow' }, { x: 566, z: -40, r: 32, h: 36, kind: 'snow' },
    { x: 330, z: -372, r: 44, h: 84, kind: 'snow' }, { x: 480, z: -364, r: 46, h: 78, kind: 'snow' }, { x: 180, z: -392, r: 46, h: 82, kind: 'snow' }, { x: 36, z: -322, r: 46, h: 64, kind: 'snow' }, { x: -48, z: -170, r: 40, h: 52, kind: 'snow' },
    { x: 150, z: -164, r: 40, h: 44, kind: 'snow' }, { x: 6, z: -26, r: 34, h: 34, kind: 'snow' }, { x: 420, z: 30, r: 48, h: 34, kind: 'snow' }, { x: 90, z: 96, r: 36, h: 28, kind: 'snow' },
  ],
  routes: [
    { name: 'Ski run', from: 6.6, to: 11.6, width: 4.6, surf: 'snow', edge: 'fence', land: 'snow', ai: 0.25, points: [[332, -128, 23.5], [342, -152, 27], [368, -171, 31]] },
    { name: 'Short cut', from: 30.2, to: 34.2, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'snow', bridge: true, ai: 0.25, points: [[190, 140, 10.5], [198, 166, 12, { edge: 'drop' }], [212, 192, 11.5, { edge: 'fence' }]] },
  ],
  camber: [[4.72, 6.25, -0.42], [14, 16.6, -0.42], [22.9, 24.6, -0.42], [37.2, 39, 0.36]],
  heights: [[0.6, 0], [1.6, 9], [1.7, 9], [2.7, 0], [31, 0], [32, 6], [32.1, 6], [33.2, 0]],
  bmx: [[17.4, ['table'], 0.9], [2.9, ['table'], 0.9]],
  wide: [[15.9, 18.6, 4.5], [0.2, 0.9, 3]],
  pickups: [{ u: 4.5, lat: 4 }, { u: 13.6, lat: -4 }, { u: 19.6, lat: 4 }, { u: 25.1, lat: -4 }, { u: 37.3, lat: 4 }, { route: 0, at: 0.36 }, { route: 0, at: 0.7 }, { route: 1, at: 0.3 }, { route: 1, at: 0.7 }],
  boosts: [{ u: 0.6, lat: -5 }, { u: 14.9, lat: 5 }, { route: 0, at: 0.5, lat: -2.3 }],
  mounds: [], moundLook: { c: [0xe9f1fb, 0xb9cbe2], g: 'none', r: 0.6 },
  smash: [], herds: [], crowds: [{ u: 0.5, side: -1, n: 20, spread: 12 }, { u: 4.4, side: 1, n: 24, spread: 12 }, { u: 13.1, side: 1, n: 24, spread: 10 }, { u: 16.2, side: 1, n: 18, spread: 9 }, { u: 33, side: 1, n: 24, spread: 10 }, { u: 40, side: 1, n: 24, spread: 10 }],
  arrows: 'dark', calm: 0.3,
};
