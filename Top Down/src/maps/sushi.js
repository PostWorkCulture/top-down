// Sushi bar. x = east, z = south (towards the camera). The counter is y = 0, with the
// chef's chopping board below the near end. Up the left on the first conveyor belt,
// through a giant roll, over the top on another belt and through the steamers, loose
// over the crushed ice of the fish counter, through a lantern, off the counter on to the
// chopping board, round the knife, and back up a menu. The belts are in `hazards`.
// Same format as pool.js.
const BOARD = -26;
export default {
  id: 'sushi',
  pace: 0.98,
  name: 'Sushi bar',
  laps: 3,
  clean: true, dry: true, fall: -66, table: [-160, -310, 176, 262], bits: { maki: 'rice', soy: 'ink', ricepile: 'rice', strike: 'rice' },
  points: [
    [-118, 110, 0, { surf: 'tarmac', edge: 'wall', land: 'counter', bridge: false, drop: false }],
    [-118, 40, 0],
    [-118, -40, 0],
    [-118, -138, 0, { jump: true }], // over the soy sauce
    [-114, -190, 0],
    [-88, -250, 0, { jump: true, spring: 1.75 }], // chopsticks flick you up on to the plates
    [-38, -276, 14, { mark: 'arrow' }],
    [24, -272, 14],
    [80, -256, 14],
    [120, -220, 14],
    [126, -168, 14.6, { jump: true }], // dive into the ice
    [100, -128, 0, { wild: 50, surf: 'crushed' }], // the fish counter
    [56, -114, 0],
    [14, -92, 0],
    [-6, -48, 0],
    [2, 2, 0],
    [36, 34, 0, { wild: false, surf: 'tarmac' }],
    [88, 46, 0],
    [132, 94, 0],
    [122, 146, 0],
    [74, 174, 0],
    [22, 196, 0],
    [4, 240, 1.6, { jump: true }], // off the counter
    [-4, 292, BOARD, { wild: 54 }], // the chopping board
    [-26, 346, BOARD],
    [-66, 382, BOARD],
    [-106, 364, BOARD + 0.4, { wild: false, surf: 'tarmac' }], // up the menu
    [-118, 312, -14],
    [-118, 256, 0.5],
    [-118, 186, 0],
  ],
  ground: [
    { field: true, path: [[84, -120, 0.35], [56, -114, 0.35], [14, -92, 0.35], [-6, -48, 0.35], [2, 0, 0]], r: 44, surf: 'crushed', land: 'counter', wave: 0.35, bumps: [[46, -82, 15, 2.8], [-34, -72, 15, 2.8], [26, -36, 13, 2.2], [-24, -8, 13, 2.2]] },
    { box: [-190, 268, 90, 440], y: BOARD },
  ],
  solids: [
    { kind: 'fish', x: 50, z: -48, w: 50, d: 15, h: 10, turn: 0.9 }, { kind: 'lemon', x: 74, z: -140, r: 8, h: 6 }, { kind: 'lettuce', x: -20, z: -104, r: 10, h: 7 }, { kind: 'ice', x: 36, z: -132, w: 11, d: 11, h: 10, turn: 0.5 }, { kind: 'ice', x: -38, z: -34, w: 11, d: 11, h: 10, turn: 1 },
    { kind: 'knife', x: -62, z: 304, w: 74, d: 13, h: 4, turn: -0.12 }, { kind: 'onigiri', x: 30, z: 362, w: 24, d: 14, h: 20, turn: 0.5 }, { kind: 'salmon', x: -30, z: 408, w: 40, d: 20, h: 11, turn: 0.15 }, { kind: 'cucumber', x: 42, z: 312, r: 8, h: 5 },
  ],
  covers: [{ kind: 'steamers', u: [8.65, 9.4] }, { kind: 'lantern', u: [18.1, 18.95] }],
  routes: [
    { name: 'Chopsticks', from: 2.66, to: 7.02, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'counter', look: 'chop', bridge: true, ai: 0.25, points: [[-100.1, -129.7, 4], [-68.6, -187.3, 9, { jump: true, spring: 1.15 }], [-45.2, -226.4, 11, { drop: 'both' }], [-21.4, -251.1, 13.4]] },
    { name: 'Wasabi dash', from: 9.6, to: 18.17, width: 4.6, surf: 'wasabi', edge: 'wall', land: 'counter', look: 'wasabi', ai: 0.25, points: [[149.9, -148.6, 12], [154.1, -130.3, 8], [146.3, -78.9, 3.6], [93.1, -53.4, 0.6], [90.5, -8, 0], [122.3, 17.3, 0], [152.9, 63.3, 0]] },
  ],
  hazards: [
    { kind: 'belt', look: 'belt', span: [1.1, 2.5], lat: [0.5, 8.8], v: 15, keep: 4.6, fast: 2 }, { kind: 'belt', look: 'belt', span: [1.1, 2.5], lat: [-8.8, -0.5], v: -10, fast: 2 },
    { kind: 'belt', look: 'belt', span: [7.85, 8.62], lat: [-8.8, -0.5], v: 15, keep: -4.6, fast: 2 }, { kind: 'belt', look: 'belt', span: [7.85, 8.62], lat: [0.5, 8.8], v: -5, fast: 2 },
    { kind: 'belt', look: 'belt', span: [19.5, 20.9], lat: [0.5, 8.8], v: 15, keep: 4.6, fast: 2 }, { kind: 'belt', look: 'belt', span: [19.5, 20.9], lat: [-8.8, -0.5], v: -10, fast: 2 },
    { kind: 'mover', way: 'ride', look: 'plate', span: [1.1, 2.5], lat: 4.6, speed: 15, fast: 2, r: 2.7, tall: 4, soft: true, at: 1 }, { kind: 'mover', way: 'ride', look: 'plate', span: [1.1, 2.5], lat: -4.6, speed: -10, fast: 2, r: 2.7, tall: 4, soft: true },
    { kind: 'mover', way: 'ride', look: 'plate', span: [7.85, 8.62], lat: -4.6, speed: 15, fast: 2, r: 2.7, tall: 4, soft: true, at: 3 }, { kind: 'mover', way: 'ride', look: 'plate', span: [7.85, 8.62], lat: 4.6, speed: -5, fast: 2, r: 2.7, tall: 4, soft: true, at: 2 },
    { kind: 'mover', way: 'ride', look: 'plate', span: [19.5, 20.9], lat: -4.6, speed: -10, fast: 2, r: 2.7, tall: 4, soft: true, at: 4 },
    { kind: 'press', look: 'cleaver', u: 24.35, lat: 9, w: 2.2, l: 9, period: 2.2 },
    { kind: 'last', name: 'chef' }, // the last lap: the belts go twice as fast
  ],
  spills: [{ surf: 'ink', look: 'sauce', x: -58, z: 356, rx: 15, rz: 11, seed: 2.4 }, { surf: 'ink', look: 'sauce', x: 12, z: 330, rx: 9, rz: 12, seed: 5.2 }],
  pickups: [{ u: 4.55, lat: 4 }, { u: 12.6, lat: 5 }, { u: 17.2, lat: -4 }, { u: 25.3, lat: 5 }, { route: 0, at: 0.88 }, { route: 1, at: 0.82 }, { route: 0, at: 0.18, kind: 'rocket' }, { route: 1, at: 0.4, kind: 'shield' }],
  boosts: [{ u: 6.3, lat: 5 }, { u: 28.2, lat: -5 }],
  smash: [
    { u: 0.8, kind: 'soy', lat: 8, n: 2, gap: 5 }, { u: 2.75, kind: 'maki', lat: 8, n: 3, gap: 5 }, { u: 6.5, kind: 'soy', lat: 8, n: 2, gap: 5 }, { u: 9.5, kind: 'maki', lat: 8, n: 2, gap: 5 }, { u: 12.4, kind: 'ricepile', lat: -12, n: 3, gap: 5 }, { u: 14.5, kind: 'maki', lat: 11, n: 3, gap: 6 },
    { u: 17.4, kind: 'soy', lat: 8, n: 3, gap: 4 }, { u: 21.2, kind: 'ricepile', lat: -8, n: 2, gap: 5 }, { u: 24.9, kind: 'ricepile', lat: -10, n: 4, gap: 5 }, { u: 26.5, kind: 'maki', lat: 8, n: 2, gap: 5 }, { u: 29.1, kind: 'soy', lat: -8, n: 2, gap: 5 },
    { route: 0, at: 0.2, kind: 'ricepile', lat: -2.6 }, { route: 1, at: 0.22, kind: 'maki', lat: 2.6 },
  ],
  herds: [{ u: 6.6, kind: 'prawn', n: 7, spread: 7 }, { u: 13.6, kind: 'prawn', n: 9, spread: 13 }, { u: 25.0, kind: 'prawn', n: 8, spread: 11 }],
  things: [
    { kind: 'cat', x: -58, z: 76, r: 16, h: 38 }, { kind: 'bento', x: 30, z: 98, w: 74, d: 46, h: 9, turn: -0.1 }, { kind: 'soypot', x: -66, z: 2, r: 9, h: 28 }, { kind: 'sake', x: -72, z: -58, r: 13, h: 26 }, { kind: 'cups', x: -58, z: 142, r: 13, h: 18 }, { kind: 'dishes', x: -44, z: 206, r: 17, h: 14 },
    { kind: 'menu', x: 144, z: 206, w: 34, d: 20, h: 32, turn: -0.3 }, { kind: 'ginger', x: 40, z: -210, r: 17, h: 10 }, { kind: 'bonsai', x: 74, z: -182, r: 13, h: 28 }, { kind: 'cups', x: -8, z: -208, r: 13, h: 18 }, { kind: 'lamp', x: -144, z: -292, r: 9, h: 30 }, { kind: 'lamp', x: 152, z: -284, r: 9, h: 30 },
    { kind: 'towels', x: 98, z: 224, w: 40, d: 24, h: 8, turn: 0.15 }, { kind: 'grater', x: 70, z: 420, y: BOARD, w: 24, d: 34, h: 5, turn: 0.3 }, { kind: 'bowl', x: -164, z: 412, y: BOARD, r: 20, h: 14 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  crowds: [
    { u: 0.4, side: 1, n: 24, spread: 13 },
    { u: 2.2, side: 1, n: 22, spread: 9 },
    { u: 4.5, side: -1, n: 24, spread: 9 },
    { u: 17.4, side: 1, n: 20, spread: 8 },
    { u: 20.2, side: -1, n: 20, spread: 8 },
    { u: 29.2, side: 1, n: 24, spread: 10 },
  ],
};
