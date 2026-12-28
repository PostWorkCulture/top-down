// Jungle. x = east, z = south, y = up, water level = 0. One orange earth road in a deep green valley, and the jumps are what the lap is made of.
// Three big ones straight up the valley, a climb through the trees to an old temple, a leap off the top past the waterfall, down through the
// river bed where there is no road, then over the gorge and back over the river. The river runs under every leap.
const RIVER = [[354, -306], [352, -262], [344, -200], [334, -140], [328, -92], [348, -40], [404, -8], [466, 30], [468, 78], [430, 118], [362, 128], [342, 172], [330, 240], [326, 330]];
export default {
  id: 'jungle',
  name: 'Jungle',
  laps: 3,
  dirt: { c: [[0.15, 0.062, 0.024], [0.29, 0.128, 0.05]], blocks: [0xf2ead8, 0xe0701c] },
  earth: { dust: [0.42, 0.22, 0.1], mark: [0.07, 0.028, 0.01] },
  points: [
    [40, 150, 6, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: false }],
    [36, 90, 6],
    [36, 30, 7],
    [40, -30, 8],
    [44, -90, 9],
    [62, -145, 12], // round the bank and into the trees
    [104, -172, 16],
    [148, -158, 20, { mark: 'arrow' }], // the rope bridge goes straight up from here
    [172, -122, 23],
    [212, -102, 26],
    [252, -122, 30],
    [262, -166, 34],
    [240, -206, 38],
    [214, -246, 42],
    [226, -292, 46],
    [268, -314, 48], // the temple
    [318, -306, 49, { jump: true, gap: 64 }], // the big leap
    [392, -276, 27],
    [440, -240, 20],
    [462, -192, 14],
    [446, -146, 9],
    [404, -118, 4],
    [356, -104, 1], // the river bed
    [306, -84, 0.8],
    [268, -50, 1.4],
    [240, -10, 3],
    [212, 42, 6],
    [226, 110, 10],
    [294, 130, 15],
    [344, 84, 20],
    [384, 52, 24],
    [432, 46, 26, { jump: true, gap: 52 }], // over the gorge
    [504, 58, 15],
    [546, 88, 11],
    [556, 134, 9],
    [524, 172, 10],
    [474, 180, 15],
    [424, 172, 20],
    [376, 168, 22, { jump: true, gap: 50 }], // over the river again
    [304, 176, 11],
    [250, 190, 8],
    [196, 184, 10],
    [146, 198, 8],
    [92, 206, 6],
    [54, 186, 6],
  ],
  country: { inland: true, rise: 26, rivers: [{ path: RIVER, w: 13, bed: -4, bank: 13 }], under: 6,
    sides: [[5.2, 7.2, 0, -12], [9.6, 13.6, -21, 0], [13.7, 15.8, 6, -23], [17.3, 19, 0, -10], [27.6, 30.7, 0, -14], [36, 37.8, -14, 0]],
    paint: { grass: [[0.02, 0.062, 0.01], [0.055, 0.12, 0.014], [0.035, 0.1, 0.02]], moss: [0.05, 0.1, 0.012], rock: [[0.07, 0.062, 0.05], [0.42, 0.37, 0.29]], dirt: [[0.22, 0.09, 0.03], [0.42, 0.18, 0.062], [0.5, 0.27, 0.12]], sand: [[0.46, 0.36, 0.24], [0.62, 0.5, 0.35]], water: [[0.16, 0.55, 0.46], [0.028, 0.3, 0.27], [0.012, 0.19, 0.2]] } },
  ground: [
    { field: 'river', path: [[402, -117, 3.4], [356, -104, 1.1], [306, -84, 0.9], [270, -52, 1.7]], r: 45, surf: 'sand', land: 'sand', wave: 0.3,
      bumps: [[352, -146, 20, -3.2], [346, -66, 24, -3.4], [326, -52, 24, -3.4], [302, -34, 20, -2.6], [396, -92, 16, 1.6]] },
  ],
  solids: [ // round stones the river left behind, well clear of the middle
    { kind: 'stone', x: 366, z: -126, r: 4, pad: 0.5, h: 5 }, { kind: 'head', x: 314.5, z: -69.5, r: 7.5, pad: 0.4, h: 8, round: true }, // pad: they are drawn r * 1.12 across, see wild.js
  ],
  hills: [
    { x: 92, z: -258, r: 56, h: 46, kind: 'green' }, { x: 150, z: -340, r: 60, h: 66, kind: 'green' }, { x: 296, z: -236, r: 30, h: 42, kind: 'rock' }, { x: 510, z: -276, r: 58, h: 46, kind: 'green' }, { x: 400, z: -196, r: 26, h: 27, kind: 'rock' },
    { x: 506, z: -44, r: 54, h: 36, kind: 'green' }, { x: 616, z: 40, r: 50, h: 34, kind: 'green' }, { x: 132, z: -64, r: 50, h: 32, kind: 'green' }, { x: 134, z: 72, r: 58, h: 28, kind: 'green' }, { x: -40, z: -40, r: 56, h: 32, kind: 'green' },
    { x: 354, z: -356, r: 44, h: 52, kind: 'rock' },
  ],
  waterfall: { x: 355, z: -318, y: 46, width: 25 },
  routes: [
    { name: 'Rope bridge', veil: { kind: 'leaves', long: 8 }, look: 'rope', from: 6.14, to: 13.88, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'grass', bridge: true, ai: 0.25, points: [[167.4, -177.8, 24], [203.9, -202.3, 30, { edge: 'drop' }], [223.7, -250.5, 37, { edge: 'fence' }]] },
    { name: 'Log bridge', veil: { kind: 'leaves', long: 34 }, look: 'log', from: 24.95, to: 29.25, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'grass', bridge: true, ai: 0.25, points: [[232.8, 38.6, 7], [254.7, 80.8, 11, { edge: 'drop' }], [284.2, 93.3, 13.8, { jump: true, gap: 15 }], [300.2, 93.6, 15, { edge: 'fence' }]] },
  ],
  camber: [[8.2, 10.1, 0.42], [10.22, 12.28, 0.4], [13.87, 15.55, -0.42], [32.61, 34.33, -0.42]],
  heights: [[26.48, 0], [27.06, 4.3], [28.09, 4.3], [28.85, 0], [39.2, 0], [40.57, 3.7], [42.33, 3.7], [42.9, 5], [43.9, 0]],
  bmx: [[0.9, ['table', 'double', 'table'], 1], [7.5, ['low', 'roll', 'roll', 'low'], 0.9], [13.74, ['roll', 'roll', 'roll', 'roll'], 0.9], [18.2, ['table'], 0.95], [25.66, ['table'], 1], [27.16, ['table'], 0.75], [29.38, ['low'], 1], [32.96, ['roll', 'roll'], 1.1], [34.46, ['double'], 1], [36.43, ['low'], 1], [39.76, ['table', 'table'], 0.95]],
  wide: [[2.9, 4.8, 4.5], [29.85, 30.8, 3]],
  pickups: [{ u: 5.16, lat: -4 }, { u: 9.83, lat: 4 }, { u: 17.7, lat: -4 }, { u: 23, lat: -33 }, { u: 33.8, lat: 4 }, { u: 41.05, lat: -4 }, { route: 0, at: 0.42 }, { route: 1, at: 0.46 }],
  boosts: [{ u: 11.93 }, { u: 28.46 }, { u: 43.55 }, { route: 0, at: 0.6 }, { route: 1, at: 0.78 }],
  mounds: [[329, -116, 2.72, 'table', 0.68]], moundLook: { c: [0xd3bd97, 0xa98f68], g: 'crumb', r: 0.95 },
  smash: [], herds: [], crowds: [{ u: 0.45, side: 1, n: 20, spread: 12 }, { u: 5.4, side: -1, n: 22, spread: 10 }, { u: 19, side: -1, n: 20, spread: 9 }, { u: 29.2, side: 1, n: 22, spread: 9 }, { u: 35, side: -1, n: 20, spread: 9 }, { u: 43, side: -1, n: 20, spread: 9 }],
  calm: 0.35,
};
