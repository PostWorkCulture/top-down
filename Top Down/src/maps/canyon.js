// Red canyon. x = east, z = south, y = up. A fast desert road: up through a red gorge on to the high flat rock, a leap clean across the canyon, then
// a corkscrew that winds down round a stone tower and passes under itself, the dry lake flat out, and home under a natural arch.
export default {
  id: 'canyon',
  name: 'Red canyon',
  laps: 3, fall: -16, rough: 'dirt', // beside the road: dust, not grass (see verge.js)
  dirt: { c: [[0.115, 0.036, 0.016], [0.24, 0.083, 0.034]], blocks: [0xf0e6d4, 0xe4752c] }, // see dirt.js
  earth: { dust: [0.5, 0.25, 0.13], mark: [0.055, 0.017, 0.008] },
  points: [
    [60, 170, 5, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: false }],
    [60, 112, 5],
    [58, 54, 6],
    [50, -4, 8],
    [54, -62, 11],
    [84, -112, 14], // right, left and right again between the walls
    [98, -166, 18],
    [62, -222, 22],
    [74, -284, 26], // up on to the high flat rock
    [126, -322, 28],
    [202, -328, 29],
    [264, -318, 30, { jump: true, gap: 66 }], // across the canyon
    [346, -304, 23],
    [406, -294, 22.5, { bridge: true }],
    [464, -274, 22, { bridge: false }], // the corkscrew
    [518, -230, 20],
    [526, -166, 17],
    [466, -108, 14],
    [404, -138, 11],
    [382, -200, 8],
    [388, -254, 5],
    [404, -312, 3.4], // under your own road
    [430, -364, 4],
    [484, -388, 6],
    [544, -374, 8],
    [588, -330, 8],
    [606, -272, 6],
    [612, -214, 4.6], // the dry lake
    [606, -150, 4],
    [584, -90, 4],
    [548, -40, 4.6],
    [500, -8, 7],
    [448, 10, 10],
    [396, 30, 12],
    [344, 54, 13, { jump: true, gap: 46 }], // over the dry stream
    [276, 86, 9],
    [230, 106, 8],
    [214, 152, 8],
    [218, 218, 8],
    [184, 300, 7, { rigid: 'left' }],
    [122, 306, 6],
    [78, 242, 5, { rigid: false }],
  ],
  country: { inland: true, rise: 14, under: 3, rivers: [{ path: [[300, -470], [306, -380], [308, -300], [292, -220], [300, -140], [320, -60], [312, 20], [308, 74], [330, 150], [350, 300]], w: 11, bed: -30, bank: 17 }], dry: true, sides: [[3.7, 8.1, 17, 17], [8.6, 10.9, 6, -15], [13.4, 16.6, -8, 0], [31, 33.6, -8, 0]], gorge: 40, bands: 0.17,
    paint: { sand: [[0.62, 0.47, 0.32], [0.74, 0.61, 0.45]], grass: [[0.5, 0.215, 0.085], [0.62, 0.3, 0.135], [0.54, 0.26, 0.11]], moss: [0.5, 0.23, 0.09], rock: [[0.2, 0.05, 0.018], [0.66, 0.235, 0.085]], red: [[0.24, 0.045, 0.014], [0.74, 0.225, 0.07]], dirt: [[0.4, 0.17, 0.07], [0.55, 0.26, 0.12], [0.66, 0.38, 0.2]], water: [[0.24, 0.62, 0.52], [0.06, 0.4, 0.38], [0.03, 0.28, 0.3]] } },
  ground: [
    { field: 'lakebed', path: [[612, -218, 4.6], [606, -150, 4], [584, -90, 4], [552, -44, 4.6]], r: 50, surf: 'dirt', land: 'sand', wave: 0.2, bumps: [[640, -120, 20, 1.4], [620, -70, 18, 1.4]] },
  ],
  spills: [{ surf: 'sand', x: 570, z: -134, rx: 66, rz: 14, turn: 1.95, seed: 2.1 }], // the short way: to the right of the tall rock
  solids: [{ kind: 'needle', x: 587, z: -136, r: 7.5, pad: 0.5, h: 14, round: true }, { kind: 'rock', x: 636, z: -176, r: 4, pad: 0.6, h: 8 }, { kind: 'rock', x: 618, z: -98, r: 3.8, pad: 0.6, h: 7 }, // pad: they are drawn r * 1.15 across, see wild.js
    // the smaller rock that leans on each one (scenes/canyon.js): nothing is drawn from these, and they only bump
    { kind: 'boulder', x: 639.6, z: -174, r: 2.9, h: 3.2 }, { kind: 'boulder', x: 621.4, z: -96.1, r: 2.7, h: 3 }],
  hills: [
    { x: 446, z: -210, r: 40, h: 46, kind: 'mesa' }, { x: -10, z: -96, r: 56, h: 32, kind: 'mesa' }, { x: 150, z: -84, r: 62, h: 34, kind: 'mesa' }, { x: -4, z: -206, r: 60, h: 42, kind: 'mesa' }, { x: 180, z: -226, r: 64, h: 42, kind: 'mesa' },
    { x: 196, z: -412, r: 66, h: 46, kind: 'mesa' }, { x: 60, z: -376, r: 58, h: 50, kind: 'mesa' }, { x: 512, z: -456, r: 58, h: 36, kind: 'mesa' }, { x: 520, z: -322, r: 36, h: 26, kind: 'mesa' }, { x: 690, z: -300, r: 60, h: 34, kind: 'mesa' }, { x: 690, z: -40, r: 58, h: 30, kind: 'mesa' },
    { x: 440, z: -50, r: 34, h: 24, kind: 'mesa' }, { x: 200, z: 24, r: 66, h: 28, kind: 'mesa' }, { x: 132, z: 124, r: 38, h: 22, kind: 'mesa' }, { x: -30, z: 66, r: 58, h: 24, kind: 'mesa' }, { x: 440, z: 124, r: 62, h: 26, kind: 'mesa' },
  ],
  routes: [
    { name: 'High ledge', veil: { kind: 'dust' }, look: 'rock', from: 14.37, to: 18.65, width: 4.6, surf: 'tarmac', edge: 'fence', land: 'sand', bridge: true, ai: 0.25, points: [[506.7, -216.7, 18.6], [486.5, -160.1, 15.8, { edge: 'drop' }], [429.1, -145.3, 12.8, { edge: 'fence' }]] },
    { name: 'Goat track', tones: [0xb98d5c, 0xa87b4c, 0xc79c6b], veil: { kind: 'brush', long: 22 }, look: 'path', from: 36.21, to: 41.34, width: 4.6, surf: 'dirt', edge: 'fence', land: 'sand', ai: 0.25, points: [[214.1, 138.8, 9], [172.7, 219.7, 11, { jump: true, gap: 22 }], [133.6, 235.5, 9]] },
  ],
  camber: [[7.85, 9.8, -0.42], [15.27, 17.14, -0.42], [18.84, 20.52, -0.34]],
  heights: [[0.32, 0], [1.12, 5.7], [3.11, 5.7], [3.89, 0], [15.47, 0], [16.32, 9.9], [16.38, 9.9], [17.14, 0], [18.33, 0], [19.66, 10], [19.77, 10], [21.14, 0], [22.92, 0], [23.82, 8.3], [23.91, 8.3], [24.82, 0], [40.32, 0], [40.78, 4.1], [40.85, 4.1], [41.36, 0]],
  bmx: [[1.24, ['table'], 1.3], [3.86, ['triple'], 1.25], [6.24, ['table'], 0.75], [7.55, ['low', 'low', 'roll', 'roll'], 1], [12.63, ['double'], 1.1], [14.91, ['low', 'roll', 'roll', 'low'], 0.9], [17.31, ['table'], 0.75], [18.93, ['low', 'roll', 'roll'], 1], [21.28, ['double'], 1], [24.11, ['table'], 0.75], [31.42, ['table'], 0.95], [37.39, ['table', 'table', 'table'], 0.8]],
  wide: [[4.3, 5.9, 4.5], [0.2, 1, 3.5]],
  pickups: [{ u: 4.03, lat: 4 }, { u: 13.91, lat: -4 }, { u: 19.9, lat: 4 }, { u: 25, lat: -4 }, { u: 28.3, lat: 31 }, { u: 36.4, lat: 4 }, { route: 0, at: 0.63 }, { route: 0, at: 0.84 }, { route: 1, at: 0.85 }, { route: 1, at: 0.42 }],
  boosts: [{ u: 0.6 }, { u: 23.4 }, { route: 0, at: 0.26 }],
  mounds: [[586, -94, 2.18, 'triple', 0.9], [612, -223, 1.6, 'table', 0.62]], moundLook: { c: [0xc06a34, 0x91481f], g: 'crumb', r: 0.95 },
  smash: [], herds: [], crowds: [{ u: 0.5, side: 1, n: 20, spread: 12 }, { u: 9, side: -1, n: 18, spread: 9 }, { u: 15.2, side: -1, n: 22, spread: 9 }, { u: 19.1, side: 1, n: 22, spread: 9 }, { u: 22.2, side: -1, n: 22, spread: 9 }, { u: 38.4, side: -1, n: 18, spread: 9 }],
  arrows: 'dark', calm: 0.3,
};
