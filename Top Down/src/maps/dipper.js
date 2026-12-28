// Big dipper. x = east, z = south, y = up, sea level = 0. An old white wooden rollercoaster standing in the sea, off a beach, at the end of the day.
// Up the lift hill, along the top, then the big plunge right down to the waves, over the second hill, round the banked turn, a leap where a piece of track
// is missing, two small hills, off the end on to the beach round the helter-skelter, and home along the promenade.
// Every point is at the height of the deck above the sea. How high the coaster stands comes from heights, so the sea stays down where it is.
export default {
  id: 'dipper',
  name: 'Big dipper',
  laps: 3,
  dirt: { c: [[0.115, 0.066, 0.036], [0.235, 0.145, 0.083]], blocks: [0xf4efe4, 0xb8332c], boards: 0xf1ece0 }, // see dirt.js
  earth: { dust: [0.42, 0.29, 0.19], mark: [0.055, 0.03, 0.015] }, fall: -6,
  points: [
    [60, 190, 5, { surf: 'tarmac', edge: 'wall', land: 'sand', bridge: false }], // the promenade
    [57, 130, 5],
    [56, 70, 5],
    [56, 10, 5],
    [58, -50, 5, { bridge: true }], // out over the sea, and up the lift hill
    [66, -110, 5],
    [80, -170, 5],
    [96, -230, 5],
    [114, -290, 5],
    [142, -346, 5],
    [192, -380, 5], // the top
    [252, -386, 5],
    [312, -378, 5],
    [370, -364, 5], // the big plunge
    [430, -348, 5],
    [490, -332, 5],
    [550, -316, 5],
    [610, -298, 5], // up the second hill
    [672, -280, 5],
    [730, -240, 5], // the banked turn
    [738, -168, 5],
    [688, -114, 5],
    [610, -112, 5, { jump: true, gap: 56 }], // the missing piece
    [524, -112, 5],
    [462, -110, 5],
    [400, -102, 5],
    [340, -88, 5],
    [280, -68, 5],
    [226, -40, 5],
    [204, 8, 5], // round to the beach
    [230, 52, 5],
    [282, 66, 5, { jump: true }], // off the end
    [340, 70, 1.6, { bridge: false }],
    [396, 74, 1.4],
    [452, 76, 1.6],
    [508, 82, 2.4],
    [560, 102, 4],
    [590, 146, 5],
    [574, 194, 5],
    [524, 218, 5], // home along the promenade
    [464, 220, 5],
    [404, 222, 5],
    [344, 228, 5],
    [284, 238, 5],
    [224, 254, 5],
    [164, 272, 5],
    [104, 274, 5],
    [68, 240, 5],
  ],
  country: { under: -5, paint: { grass: [[0.5, 0.36, 0.2], [0.66, 0.5, 0.31], [0.58, 0.43, 0.26]], moss: [0.5, 0.38, 0.22], sand: [[0.6, 0.44, 0.26], [0.72, 0.55, 0.34]], rock: [[0.12, 0.09, 0.07], [0.42, 0.33, 0.25]], water: [[0.4, 0.62, 0.5], [0.05, 0.33, 0.37], [0.014, 0.115, 0.18]] } },
  ground: [
    { field: 'beach', path: [[336, 70, 1.8], [396, 74, 1.4], [452, 76, 1.6], [504, 81, 2.2]], r: 44, surf: 'sand', land: 'sand', wave: 0.3 },
  ],
  solids: [{ kind: 'slide', x: 424, z: 60, r: 8, h: 30, round: true }],
  hills: [],
  routes: [
    { name: 'Catwalk', veil: { kind: 'dust' }, look: 'steel', tones: [0x8f979c, 0xf1ece0], from: 17.56, to: 21.61, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'sand', bridge: true, ai: 0.25, points: [[695.1, -239.8, 5], [705.6, -180.4, 6, { edge: 'drop' }], [680.7, -128.5, 5, { edge: 'fence' }]] },
    { name: 'Old pier', veil: { kind: 'dust', long: 18 }, from: 33.1, to: 39.99, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'sand', bridge: true, ai: 0.25, points: [[468, 96, 4], [529.2, 115.8, 5], [543.5, 154.2, 5, { edge: 'drop' }], [526.5, 192.1, 5, { edge: 'fence' }]] },
  ],
  camber: [[8.6, 10.6, -0.42], [28, 30.6, 0.42], [36.3, 38.8, -0.36]],
  heights: [[0.29, 0], [0.92, 3.9], [1.02, 3.9], [1.65, 0], [3.83, 17.9], [5.38, 17.9], [7.55, 38.7], [10.9, 78], [12.53, 57.6], [14.06, 57.6], [14.09, 55.7], [17.68, 55.7], [18.58, 43], [20.96, 43], [21.41, 40], [22.2, 40], [22.6, 40], [23.3, 24], [23.75, 15.8], [25.5, 15.8], [25.73, 9.1], [27.46, 9.1], [28.2, 4], [28.41, 4.1], [29.2, 8.7], [29.32, 8.7], [30.11, 5.5], [30.9, 6], [31, 6], [31.24, 0], [38.69, 0], [39.72, 9.7], [39.82, 9.7], [40.85, 0]],
  bmx: [[0.75, ['roll', 'roll'], 1], [1.8, ['table'], 1.2], [3.95, ['table'], 1], [5.91, ['double'], 1.2], [7.79, ['low', 'roll', 'roll', 'roll'], 1], [10.81, ['table'], 1.2], [12.65, ['table'], 1], [14.21, ['table', 'table', 'table'], 0.8], [18.67, ['table', 'table'], 0.95], [24.01, ['table'], 1], [26.04, ['double'], 1], [28.16, ['low', 'low'], 1], [36, ['low', 'roll', 'roll', 'roll', 'roll'], 0.9], [39.81, ['roll', 'roll'], 0.9], [41, ['table', 'double'], 1], [44.24, ['table'], 1], [45.97, ['low'], 0.9]],
  wide: [[0.4, 2.8, 4.5]],
  pickups: [{ u: 3.2, lat: 4 }, { u: 11, lat: -4 }, { u: 16.57, lat: 4 }, { u: 25.6, lat: -4 }, { u: 34, lat: -20 }, { u: 45.48, lat: 4 }, { route: 0, at: 0.67 }, { route: 0, at: 0.46 }, { route: 1, at: 0.84 }, { route: 1, at: 0.66 }],
  boosts: [{ u: 0.54 }, { u: 10.22 }, { u: 39.53 }, { route: 0, at: 0.37 }, { route: 1, at: 0.28 }],
  mounds: [[456, 76, 0.11, 'table', 0.7]], moundLook: { c: [0xe8dfcc, 0xb9ab90], g: 'wood', r: 0.9 },
  smash: [], herds: [], crowds: [{ u: 0.5, side: 1, n: 20, spread: 12 }, { u: 42, side: -1, n: 20, spread: 9 }],
  calm: -0.7,
};
