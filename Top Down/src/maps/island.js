// Island circuit. x = east, z = south, y = up, sea level = 0.
// Each point: [x, z, y, options]. Options persist until changed, except `jump`.
//   surf: tarmac | dirt | snow | sand | water    what the tyres feel
//   edge: wall | tyres | fence | open            what stops you leaving
//   land: grass | snow | sand                    scenery beside the road
//   bridge: true                                 no ground underneath
//   mark: 'arrow' | 'paint'                      road markings here
//   jump: true                                   lip here, landing at the next point
// It climbs the screen twice, flat out: from the grandstand to the snow, and from the
// beach through the red rocks. Hairpins, shallow diagonals and big drops bring you back.
// Twice a lap the road stops and you find your own way: over the snowfield and
// across the beach at low tide. See wild.js for ground and solids. covers are
// stretches of the main road with a roof over them.
export default {
  id: 'island',
  name: 'Island circuit',
  laps: 2,
  dirt: { c: [[0.1, 0.051, 0.026], [0.21, 0.113, 0.058]], blocks: [0xf2efe6, 0xd3352b] }, // see dirt.js
  earth: { dust: [0.36, 0.23, 0.14], mark: [0.05, 0.025, 0.012] },
  points: [
    // Climb one: straight up the west coast, from the grandstand to the snow
    [40, 126, 4, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: false }],
    [38, 80, 4],
    [32, 34, 4],
    [26, -12, 4.2, { surf: 'dirt', edge: 'fence' }], // the railway
    [20, -52, 4.6, { edge: 'wall' }], // through the big barn
    [14, -94, 5.6, { edge: 'fence' }],
    [6, -146, 8],
    [-2, -194, 11, { surf: 'snow', land: 'snow' }],
    [-10, -242, 14, { surf: 'tarmac', edge: 'wall' }],
    [-17, -290, 16],
    [-20, -338, 17.2],
    [-10, -376, 17.4],
    [16, -399, 16.8],
    [50, -404, 16.4],
    [90, -403, 17.4], // the snowfield
    [130, -397, 18],
    [194, -367, 19, { jump: true, gap: 34 }], // off the mountain, and straight on for as far as anybody flies
    [234, -349, 11, { land: 'grass' }],
    [288, -323, 10.4],
    [312, -286, 10],
    [294, -250, 9.8],
    [244, -242, 9.6, { surf: 'dirt', edge: 'fence' }],
    // The barn jump cuts this corner
    [186, -244, 9.2],
    [136, -234, 9.4, { surf: 'snow' }],
    [92, -218, 9.4],
    [76, -182, 8.4],
    [104, -150, 7],
    [148, -148, 5.6],
    [188, -136, 3.6, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: true }], // covered bridge, waterfall behind
    [226, -116, 2.4],
    [266, -94, 2], // under the big jump
    [304, -78, 1.8],
    [344, -65, 1.8, { bridge: false, land: 'sand' }],
    [370, -42, 1.7],
    [369, -10, 1.6],
    [376, 18, 1.6],
    [400, 34, 1.5],
    [430, 45, 1.2], // the beach
    [474, 53, 0.4],
    [513, 38, 0.8],
    [525, 2, 1.4],
    // Climb two: up from the beach
    [519, -38, 2.4, { land: 'grass' }],
    [512, -82, 4], // then through the red rocks
    [511, -128, 5.6],
    [516, -174, 7.2],
    [512, -230, 7.8, { jump: true }], // a geyser blows you up the cliff
    [509, -303, 15],
    [509, -334, 15.1],
    [511, -362, 15.2],
    [500, -394, 15.4],
    [468, -414, 15.6],
    [430, -406, 15.6],
    [398, -390, 15.4],
    [372, -368, 15.2],
    [366, -334, 15],
    [388, -308, 14.8],
    [426, -292, 14.5],
    [458, -268, 14.4],
    [470, -234, 14.2],
    [454, -200, 14],
    [416, -178, 14],
    [376, -154, 14],
    [334, -132, 14, { bridge: true }],
    [294, -110, 14, { jump: true }], // over the road below
    [246, -78, 6, { bridge: false }],
    [204, -54, 3.6],
    [160, -42, 2, { bridge: true, land: 'sand' }],
    [113, -25, 2], // the broken pier cuts this corner
    [113, 19, 2],
    [160, 34, 2],
    [200, 40, 2.4, { bridge: false, land: 'grass', mark: 'arrow' }],
    [244, 50, 3],
    [284, 64, 3.6, { edge: 'tyres' }],
    [308, 92, 4],
    [300, 126, 4.2],
    [268, 148, 4.2, { edge: 'wall' }],
    [226, 166, 4.4],
    [190, 182, 5.4, { jump: true }],
    [150, 201, 4.4],
    [114, 221, 4.2, { mark: 'arrow' }],
    [80, 238, 4],
    [50, 228, 4],
    [41, 200, 4],
    [41, 164, 4],
  ],
  ground: [
    { field: 'snow', path: [[56, -400, 16.4], [88, -403, 17.6], [120, -398, 18]], r: 36, surf: 'snow', land: 'snow', wave: 0.7,
      bumps: [[54, -379, 13, 1.7], [74, -423, 15, 2.2], [122, -419, 14, 1.9], [126, -379, 12, 1.6], [98, -379, 15, -0.7]] },
    { field: 'sand', path: [[427, 49, 1.3], [477, 53, 0.7], [515, 36, 1], [524, 8, 1.7]], r: 42, surf: 'sand', land: 'sand', wave: 0.35,
      bumps: [[567, 26, 46, -3], [535, 82, 34, -2.6], [475, 98, 32, -2.6], [501, 68, 18, -2], [482, 52, 20, -1.9], [523, 52, 17, -1.5], [449, 77, 16, -1.7], [495, 18, 15, 2.1], [457, 26, 14, 1.7], [427, 78, 13, 1.3], [541, -14, 13, 1.4]] },
  ],
  // Each open stretch has a way through the middle and a way round either side.
  solids: [
    // Snowfield: an igloo you can drive through, and pines
    { kind: 'igloo', x: 89, z: -415.4, w: 21, d: 3.4, h: 12, turn: 0.02, y: 17.73558853926551 }, { kind: 'igloo', x: 89, z: -390.6, w: 21, d: 3.4, h: 12, turn: 0.02, y: 17.868827580550043 }, { kind: 'pine', soft: true, x: 116, z: -431, r: 1.5, h: 13, y: 18.232223647311837 }, { kind: 'pine', soft: true, x: 118, z: -379, r: 1.5, h: 14, y: 17.92767288326478 },
    { kind: 'pine', soft: true, x: 74, z: -430, r: 1.5, h: 15, y: 17.905076954618117 }, { kind: 'pine', soft: true, x: 130, z: -413, r: 1.5, h: 12, y: 17.8802558519454 }, { kind: 'pine', soft: true, x: 42, z: -380, r: 1.5, h: 12, y: 16.481113030684202 },
    // What stops a car where the igloo is drawn outside those two walls: the blocks round each doorway, and its sides, which bulge. And the treasure chest in the wreck.
    // Nothing is drawn from these (see igloo and wreck in scenes/island-course.js), and pad is explained at press in wild.js
    { kind: 'snow', x: 88.75, z: -415.5, w: 25, d: 3.6, h: 12, turn: 0.02 }, { kind: 'snow', x: 89.25, z: -390.5, w: 25, d: 3.6, h: 12, turn: 0.02 }, { kind: 'snow', x: 88.7, z: -417.9, w: 17, d: 1.2, h: 6, turn: 0.02 }, { kind: 'snow', x: 89.3, z: -388.1, w: 17, d: 1.2, h: 6, turn: 0.02 },
    { kind: 'chest', x: 478.7, z: 60.6, w: 2.8, d: 2.4, h: 3, turn: 0.12 },
    // Beach: the wreck lies across the way, broken open at both ends. pad: the boulders round the foot of each stack
    { kind: 'hull', x: 490, z: 40.4, w: 23, d: 2.6, h: 12, turn: 0.42, y: 0.45719063748451844 }, { kind: 'hull', x: 469, z: 44.6, w: 22, d: 2.6, h: 12, turn: -0.02, y: 0.3723612553410462 }, { kind: 'hull', x: 496, z: 56.4, w: 23, d: 2.6, h: 11, turn: 0.42, y: -0.13479811292449312 }, { kind: 'hull', x: 473, z: 63.4, w: 26, d: 2.6, h: 11, turn: 0.12, y: 0.6940730872770279 }, { kind: 'stack', x: 523, z: 70, r: 4.4, pad: 2.1, h: 10, y: -0.3004030610222037 },
    { kind: 'stack', x: 506, z: 8, r: 3.6, pad: 1.7, h: 9, y: 1.6362667755946672 }, { kind: 'stack', x: 412, z: 65, r: 3, pad: 1.4, h: 6, y: 1.2350825237385434 }, { kind: 'stack', x: 471, z: 19, r: 4.6, pad: 0.6, h: 12, y: 0.8123732203127145 }, { kind: 'stack', x: 441, z: 66, r: 3.6, pad: 2.8, h: 8, y: 0.9411923413170197 }, { kind: 'boat', x: 438, z: 28, w: 13, d: 5, h: 3.4, turn: 0.5, y: 1.0792215211961456 },
  ],
  spills: [{ surf: 'ice', x: 98, z: -379, rx: 17, rz: 9, seed: 0.7 }],
  covers: [{ kind: 'bridge', u: [28.15, 29.25], open: true }, { kind: 'tunnel', u: [43.05, 43.95] }],
  // Landmarks: rock = bare stone, red = canyon rock, snow = snow-capped
  hills: [
    { x: 60, z: -300, r: 34, h: 24, kind: 'rock' }, { x: 128, z: -318, r: 32, h: 30, kind: 'snow' }, { x: -66, z: -392, r: 32, h: 30, kind: 'snow' }, { x: 44, z: -462, r: 36, h: 30, kind: 'snow' },
    { x: 150, z: -458, r: 34, h: 34, kind: 'snow' }, { x: 246, z: -402, r: 30, h: 25, kind: 'rock' }, { x: 186, z: -198, r: 32, h: 20, kind: 'rock' }, { x: 220, z: -176, r: 20, h: 17, kind: 'rock' },
    { x: 358, z: -232, r: 26, h: 21, kind: 'rock' }, { x: 432, z: -350, r: 23, h: 21, kind: 'rock' }, { x: 470, z: -462, r: 36, h: 30, kind: 'rock' }, { x: 562, z: -392, r: 32, h: 27, kind: 'rock' },
    { x: 412, z: -236, r: 23, h: 19, kind: 'red' }, { x: 474, z: -150, r: 25, h: 17, kind: 'red' }, { x: 554, z: -152, r: 27, h: 20, kind: 'red' }, { x: 556, z: -226, r: 26, h: 18, kind: 'red' },
    { x: 552, z: -86, r: 20, h: 12, kind: 'red' }, { x: 98, z: 104, r: 30, h: 15, kind: 'rock' }, { x: 334, z: 172, r: 28, h: 15, kind: 'red' },
    { x: 206, z: 246, r: 27, h: 13, kind: 'red' },
  ],
  // Side roads: shorter but narrow. Every map needs at least two.
  //   from, to: where they leave and rejoin (control point)   width: how far from the middle you can go
  //   ai: chance a computer driver takes it                   edge 'drop': no rail, you fall off
  routes: [
    { name: 'Barn jump', veil: { kind: 'grass', long: 30 }, from: 21.77, to: 28.57, width: 4.6, surf: 'dirt', edge: 'fence', land: 'snow', ai: 0.25,
      points: [[146.3, -226.8, 9.4], [140.5, -213.9, 9.6], [138, -204.7, 9.9, { jump: true }], [137.3, -199.4, 8.8], [134.1, -177.5, 7.4], [145, -162.3, 6]] },
    { name: 'Broken pier', veil: { kind: 'dust' }, from: 69.42, to: 75.99, width: 4.2, surf: 'tarmac', edge: 'fence', land: 'sand', bridge: true, ai: 0.25,
      points: [[185.5, 39.9, 2.4], [221.3, 69.4, 3.2, { jump: true, gap: 16 }], [237.4, 87.9, 3.6], [256.7, 112, 3.5], [250.4, 138.4, 3.9]] },
  ],
  // Each pickup is a pair, one on either side of the road, see gear.js
  camber: [[17.67, 21.9, -0.42], [23.35, 26.51, 0.42], [66.35, 68.66, 0.42], [72.78, 75.02, -0.42], [78.41, 82.64, -0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  heights: [[8.34, 0], [8.42, 0], [9.28, -1], [11.57, -1], [12.27, 0], [18.6, 0], [20, 8], [20.4, 8], [21.85, 0], [46.21, 0], [46.98, -1.5], [49.42, -1.5], [52.82, 6], [54.62, 1.9], [57.37, 1.9], [58.53, 0], [65.65, 0], [67.77, 10], [67.9, 10], [70.22, 0], [74.04, 0], [76.37, 18], [78.75, 18], [81.04, 1.5], [81.18, 1.5], [82.54, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[1.5, ['table'], 1.2], [4.96, ['double', 'table'], 1], [8.75, ['table'], 1], [19.4, ['roll', 'roll'], 0.9], [23.72, ['roll', 'roll'], 1.1], [25.21, ['roll', 'roll', 'roll'], 0.9], [31.03, ['table'], 0.8], [33.45, ['roll', 'roll'], 1], [41.15, ['low'], 1], [47.6, ['roll', 'roll'], 1], [50.44, ['low'], 1], [54.81, ['double'], 1.2], [58.63, ['table', 'double'], 0.9], [69.72, ['table'], 1], [72.05, ['roll', 'roll', 'low'], 1], [79.22, ['roll', 'roll'], 1.1], [82.23, ['low'], 1]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  moundLook: { c: [0x9a7248, 0x7c5834], g: 'crumb', r: 0.95 }, // what the jumps are made of (see mounds.js)
  wide: [[4.6, 7.6, 5], [50.4, 52.6, 4.5], [59.3, 62.1, 5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 11.17, lat: -4 }, { u: 28.4, lat: 4 }, { u: 41.22, lat: -4 }, { u: 56.8, lat: 4 }, { u: 72.69, lat: -4 }, { u: 82.35, lat: 4 }, { route: 0, at: 0.62 }, { route: 1, at: 0.71 }],
  // Boost arrows, on the opposite side from the racing line so you have to go for them
  boosts: [{ u: 0.7 }, { u: 21.31 }, { u: 29.92 }, { u: 68.57 }],
  // Things that break: lat is how far right of the middle
  smash: [
    { u: 4.07, kind: 'barndoors', lat: 0 }, { u: 13.01, kind: 'snowman', lat: 17 }, { u: 22.9, kind: 'hay', lat: 9.4, n: 2, gap: 4 }, { u: 36.63, kind: 'castle', lat: 17 }, { u: 39.7, kind: 'parasol', lat: -23.4, n: 2, gap: 7 }, { u: 41.9, kind: 'stall', lat: 8.1, n: 2, gap: 8 }, { u: 49.4, kind: 'crates', lat: 8.2, n: 2, gap: 4.5 }, { u: 56, kind: 'barrel', lat: -8.2, n: 2, gap: 2.6 }, { u: 74.7, kind: 'cone', lat: 8, n: 2, gap: 3 },
    { route: 0, at: 0.545, kind: 'doors', lat: 0 }, { route: 0, at: 0.84, kind: 'hay', lat: -3.4 }, { route: 1, at: 0.2, kind: 'barrel', lat: 3.2 },
  ],
  herds: [{ u: 23.4, kind: 'sheep', n: 6, spread: 9 }, { route: 0, at: 0.7, kind: 'chicken', n: 5, spread: 6 }, { u: 2.6, kind: 'chicken', n: 5, spread: 6 }],
  train: { u: 3.35, reach: 46, period: 17, speed: 25 },
  tree: { u: 47.9, side: 1, root: 15.5 },
  toys: [{ u: 39.24, lat: 11, kind: 'ball' }],
  barn: { route: 0, at: 0.605, length: 14 },
  // Spectators: side is 'out' (outside of the bend), 'both', -1 (left) or 1 (right)
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.45, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.45, side: 1, n: 24, spread: 13 }, { u: 2, side: 'both', n: 24, spread: 10 }, { u: 3.75, side: 'both', n: 14, spread: 7 }, { u: 5.3, side: 'both', n: 16, spread: 10 },
    { u: 11, n: 24, brave: true }, { u: 19, n: 24 }, { u: 24.9, n: 22 }, { u: 41.6, side: -1, n: 24, spread: 9 },
    { u: 50.2, n: 24 }, { u: 58, n: 26 }, { u: 73.4, n: 26 }, { u: 80.6, n: 24 },
  ],
  waterfall: { x: 214, z: -155, y: 15, width: 13 },
};
