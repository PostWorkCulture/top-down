// Pool table. x = east, z = south (towards the camera), the cloth is y = 0.
// The long side runs up the screen, so the start straight is all uphill to the
// eye: up the right, across the top, down a pocket and through the ball return,
// over the rail and across the bare cloth, three times across the table through
// long bends and over hills, off the near end on to an armchair, back up, and
// left and right to the line. Same format as breakfast.js, plus:
//   bounce: how much speed the cushions give back
//   rail: how wide and high the wooden rim is; pockets: [x, z, r]
//   holes: [x, z, r] where the cloth gives way to the road going down the pocket
//   balls: the break (see balls.js)
const SEAT = -20;
export default {
  id: 'pool',
  pace: 0.98,
  name: 'Pool table',
  laps: 3,
  dirt: { c: [[0.085, 0.046, 0.024], [0.18, 0.102, 0.055]], blocks: [0xf4efe2, 0xe8a91c] }, // see dirt.js
  earth: { dust: [0.32, 0.21, 0.13], mark: [0.04, 0.021, 0.011] },
  clean: true, // no old tyre marks where there is no road
  dry: true, fall: -60, bounce: 0.6, table: [-170, -320, 170, 320],
  rail: { cushion: 8, width: 34, top: 7 }, pockets: [[170, -320, 17], [174, 0, 15], [170, 320, 17], [-172, -306, 26], [-174, 0, 15], [-170, 320, 17]],
  holes: [[-122, -292, 20], [-144, -298, 22], [-168, -304, 28]],
  points: [
    [130, 15, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [130, -35, 1.2],
    [130, -98, 7, { jump: true }], // over the rolling balls
    [129, -154, 6],
    [124, -246, 0],
    [88, -290, 0, { mark: 'arrow' }],
    [22, -293, 0],
    [-40, -284, 0],
    [-92, -284, 0],
    [-140, -298, -4], // down the corner pocket
    [-180, -308, -12],
    [-216, -294, -19],
    [-234, -258, -22], // the ball return
    [-234, -202, -19],
    [-232, -156, -4],
    [-218, -117, 8.8],
    [-191, -84, 9.5],
    [-164, -62, 9.5, { jump: true }], // over the rail
    [-126, -34, 0, { wild: 58 }], // bare cloth
    [-74, -10, 0],
    [-16, 18, 0],
    [44, 46, 0, { wild: false }], // back on the road, and zigzag down the table
    [84, 72, 0],
    [86, 114, 0],
    [44, 138, 0], // left across the table
    [-16, 128, 0],
    [-78, 122, 0],
    [-123, 140, 0],
    [-130, 184, 0], // right
    [-82, 206, 0],
    [-18, 192, 0],
    [38, 188, 0],
    [66, 224, 0], // and left again
    [28, 263, 0],
    [-38, 266, 0],
    [-92, 278, 1],
    [-112, 312, 6],
    [-99, 353, 10, { jump: true }], // off the end of the table, turned a little towards the long side of the armchair
    [-83, 399, SEAT, { wild: 56 }], // the armchair
    [-52, 450, SEAT],
    [4, 473, SEAT],
    [60, 474, SEAT + 0.4, { wild: false }], // the way back up is straight ahead of the last jump
    [106, 464, -7],
    [128, 430, 4],
    [130, 404, 7, { jump: true, gap: 24 }], // a hop back to the table
    [130, 326, 5],
    [130, 284, 4],
    [116, 244, 0], // left and right
    [112, 208, 0],
    [126, 168, 0],
    [130, 130, 0],
    [130, 72, 0],
  ],
  ground: [{ box: [-146, 388, 150, 520], y: SEAT, spring: true }],
  solids: [
    // The triangle stands on three cubes of chalk. r: how big the triangle's feet are. square: cars are stopped by the cube itself, which they meet with their bodywork (see shape.js), so they still slide round its corners
    { kind: 'chalk', x: -62.1, z: 46.2, r: 6.8, w: 11, d: 11, square: true, h: 11, turn: 0.4 }, { kind: 'chalk', x: 2.8, z: 3.1, r: 6.8, w: 11, d: 11, square: true, h: 11, turn: 0.9 }, { kind: 'chalk', x: -67, z: -31.4, r: 6.8, w: 11, d: 11, square: true, h: 11, turn: 0.1 },
    // The armchair
    { kind: 'back', x: 161, z: 454, y: SEAT, w: 22, d: 176, h: 46, wall: true }, { kind: 'arm', x: 2, z: 531, y: SEAT, w: 296, d: 22, h: 11, wall: true }, { kind: 'arm', x: 66, z: 377, y: SEAT, w: 168, d: 22, h: 11, wall: true },
    { kind: 'remote', x: 0, z: 430, w: 34, d: 10, h: 4, turn: 0.15 }, { kind: 'pillow', x: -126, z: 468, y: SEAT, w: 50, d: 13, pad: 1.6, h: 20, turn: -0.785, wall: true },
  ],
  roofs: [{ kind: 'triangle', x: -42, z: 6, r: 45, turn: -0.459, y: 10.6 }],
  covers: [{ kind: 'pocket', u: [9.7, 10.75], open: true }, { kind: 'pocket', u: [11.55, 12.35], open: true }], // two gutters with no lid, so you are never out of sight
  routes: [
    { name: 'Baulk line', veil: { kind: 'chalk' }, from: 0.67, to: 6.95, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', ai: 0.18,
      points: [[112.3, -81.6, 0], [101, -113.4, 0], [70.3, -176.1, 0], [32.4, -243.7, 0], [4.7, -273.2, 0]] },
    { name: 'High rail', veil: { kind: 'chalk' }, from: 7.47, to: 15.74, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'rim', ai: 0.25,
      points: [[-111.5, -269.1, 1], [-146.7, -253.5, 7], [-174.6, -226.1, 10, { drop: 'right' }], [-186.7, -190.2, 10], [-192, -156.9, 9.8, { drop: false }], [-203.4, -121.8, 9.5]] },
  ],
  balls: {
    count: 10, rack: [73, -4], cue: [107, -10], spread: [-150, -75, 85, 75], keep: [[-126, -34, 34], [-164, -62, 30], [44, 50, 26]],
    loose: { u: 1.2, speed: 34 },
    posts: [[-6, -14.6, 2.6], [6, -14.6, 2.6], [12, -15, 6]], // two flags and a dice cup by the start line: how far past it, how far to the side, how big
  },
  // Left on the rails by whoever was playing
  things: [
    { kind: 'glass', x: 187, z: -150, y: 7, r: 7, h: 21 }, { kind: 'nutbowl', x: 188, z: 146, y: 7, r: 11, h: 7 }, { kind: 'chalk', x: 186, z: 28, y: 7, w: 10, d: 10, h: 10, turn: 0.5 }, { kind: 'chalk', x: 48, z: -337, y: 7, w: 10, d: 10, h: 10, turn: 0.2 },
    { kind: 'glass', x: -34, z: -337, y: 7, r: 7, h: 21 }, { kind: 'money', x: 34, z: 336, y: 7, r: 8, h: 6 }, { kind: 'chalk', x: -134, z: 338, y: 7, w: 10, d: 10, h: 10, turn: 1.1 },
  ],
  spills: [{ surf: 'chalk', x: 104, z: -258, rx: 10, rz: 15, seed: 1.4 }, { surf: 'chalk', x: -20, z: 256, rx: 13, rz: 7, seed: 3.1 }],
  camber: [[12.46, 14.9, 0.42], [21.49, 24.25, -0.42], [27.52, 29.13, 0.42], [31.3, 33.1, -0.42], [34.12, 35.9, 0.42], [41.26, 43.33, 0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  heights: [[3.12, 0], [4.18, 10.4], [4.64, 10.4], [6.13, 0], [7.18, 0], [8.23, 3.2], [8.34, 3.2], [9.52, 0], [14.66, 0], [16.23, 7.2], [16.98, 7.2], [17, 0], [21.24, 0], [23.6, 10], [24, 10], [26.2, 0], [26.5, 0], [28.6, 13], [28.9, 13], [30.9, 2], [31.2, 2], [33.2, 13], [33.5, 13], [35.2, 3], [35.3, 3], [36.3, 7.2], [36.99, 7.2], [37.01, 0], [46.61, 4], [48.47, 4], [49.3, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[3.32, ['low', 'roll'], 0.9], [5.31, ['table'], 0.75], [8.47, ['roll', 'roll'], 1], [21.16, ['low'], 0.9], [23.2, ['roll', 'roll'], 1], [24.4, ['table', 'double'], 0.85], [28.27, ['roll', 'roll'], 0.9], [29.3, ['double'], 0.85], [30.8, ['roll', 'roll'], 1.1], [32.13, ['roll', 'roll', 'roll', 'roll'], 0.9], [34.38, ['low'], 1], [49.6, ['double'], 0.75], [50.4, ['table'], 0.75]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[-28, 466, 0.2, 'double', 0.66]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0x74503a, 0x4e3424], g: 'fur', r: 0.95 }, // what the jumps are made of (see mounds.js)
  wide: [[33.3, 34.9, 4.5], [50.9, 51.9, 3.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 5.27, lat: -4 }, { u: 13.2, lat: 4 }, { u: 23, lat: -4 }, { u: 28.6, lat: 4 }, { u: 34.44, lat: -4 }, { u: 46.6, lat: 4 }, { route: 0, at: 0.58 }, { route: 0, at: 0.77 }, { route: 1, at: 0.69 }, { route: 1, at: 0.86 }],
  boosts: [{ u: 4.51 }, { u: 14.16 }, { u: 33.8 }, { route: 0, at: 0.46 }, { route: 1, at: 0.54 }],
  smash: [
    { u: 6.9, kind: 'nuts', lat: 8, n: 2, gap: 3 }, { u: 20, kind: 'cubes', lat: -17, n: 2, gap: 7 }, { u: 39.3, kind: 'nuts', lat: -18, n: 2, gap: 4 }, { u: 47.6, kind: 'coins', lat: 8, n: 2, gap: 4 },
    { route: 0, at: 0.1, kind: 'cubes', lat: 3.2 }, { route: 1, at: 0.44, kind: 'coins', lat: -2.6 }, { route: 1, at: 0.6, kind: 'cubes', lat: 2.6 },
  ],
  herds: [{ u: 13.6, kind: 'bunny', n: 5, spread: 7 }],
  calm: 0.35, // how far the colours soften away from the road, see calm.js
  hazards: [{ kind: 'tilt', push: 14, period: 17, lean: 3.4, floor: -4 }], // somebody leans on the table to take a shot
  crowds: [
    { u: 0.5, side: 1, n: 26, spread: 14 },
    { u: 3.2, side: 1, n: 24, spread: 12 },
    { u: 4.4, side: -1, n: 22, spread: 9 },
    { u: 8.55, side: 1, n: 18, spread: 7 },
    { u: 33.8, side: 'both', n: 24, spread: 8 },
    { u: 50.8, side: 'both', n: 26, spread: 11 },
  ],
};
