// Workbench. x = east, z = south (towards the camera), the bench top is y = 0 and
// the garage floor is far below it. Up the left past the saw, through a paint tin,
// across the back under the hammer, down through the toolbox, loose over a heap of
// sawdust, over a plank bridge, off the bench, round the garage and back up a board.
// Same format as pool.js. hazards: the machines all keep one beat, see hazards.js.
const FLOOR = -38, BEAT = 3.2;
export default {
  id: 'workbench',
  pace: 0.98,
  name: 'Workbench',
  laps: 3,
  clean: true, dry: true, fall: -80, table: [-172, -318, 172, 196], bits: { strike: 'spark', tins: 'paint', screws: 'spark' },
  points: [
    [-112, 0, 0, { surf: 'tarmac', edge: 'wall', land: 'wood', bridge: false, drop: false }],
    [-112, -60, 0],
    [-112, -128, 0, { jump: true }], // over the saw
    [-111, -184, 0],
    [-92, -250, 0],
    [-44, -288, 0, { mark: 'arrow' }],
    [14, -292, 0],
    [70, -284, 0],
    [110, -252, 0],
    [118, -204, 0],
    [94, -152, 0],
    [58, -124, 0, { wild: 60, surf: 'sawdust' }], // a heap of sawdust
    [16, -90, 0],
    [8, -34, 0],
    [44, 12, 0],
    [72, 58, 0, { wild: false, surf: 'tarmac' }],
    [54, 112, 1.6],
    [4, 142, 6.4],
    [-54, 148, 11.6], // the plank, over the start straight
    [-112, 148, 13],
    [-158, 152, 13, { jump: true }], // off the bench
    [-206, 164, FLOOR, { wild: 70, surf: 'dirt' }], // the garage floor
    [-248, 198, FLOOR],
    [-262, 246, FLOOR],
    [-244, 296, FLOOR],
    [-202, 330, FLOOR],
    [-150, 338, FLOOR],
    [-118, 316, FLOOR + 0.4, { wild: false, surf: 'tarmac' }],
    [-112, 272, FLOOR + 0.4, { jump: true, spring: true }], // the mousetrap snaps you back up on to the bench
    [-112, 184, 0.6],
    [-112, 158, 0],
    [-112, 118, 0],
    [-112, 60, 0],
  ],
  ground: [
    { field: true, path: [[70, -124, 0], [16, -90, 0], [4, -34, 0], [46, 10, 0], [66, 44, 0]], r: 50, surf: 'sawdust', land: 'wood', wave: 0.8, bumps: [[-16, -62, 22, 4], [40, -46, 20, 3.4], [14, 18, 17, 2.8]] },
    { box: [-352, 96, -60, 430], y: FLOOR },
  ],
  solids: [
    // Offcuts lying in the sawdust, and a jar of screws
    { kind: 'offcut', x: 44, z: -74, w: 28, d: 10, h: 7, turn: 0.5 }, { kind: 'offcut', x: -18, z: -30, w: 10, d: 26, h: 7, turn: 0.25 }, { kind: 'jar', x: 26, z: -34, r: 7, h: 13 }, { kind: 'offcut', x: 82, z: -8, w: 26, d: 10, h: 7, turn: -0.5 }, { kind: 'reel', x: 16, z: 28, r: 8, h: 8 },
    // On the garage floor: a tyre lying down, a skateboard to drive under, an oil can
    { kind: 'tyre', x: -182, z: 246, r: 23, h: 15 }, { kind: 'truck', x: -301, z: 262, r: 8, w: 14, d: 20, h: 12 }, { kind: 'truck', x: -229, z: 262, r: 8, w: 14, d: 20, h: 12 }, { kind: 'can', x: -300, z: 194, r: 9, h: 22 }, { kind: 'brick', x: -196, z: 376, w: 34, d: 16, h: 10, turn: 0.2 },
  ],
  roofs: [{ kind: 'skateboard', x: -265, z: 262, w: 100, d: 24, turn: 0 }],
  covers: [{ kind: 'toolbox', u: [8.35, 9.3], open: true }],
  routes: [
    { name: 'Saw line', from: 1.32, to: 6.15, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'wood', look: 'timber', bridge: true, ai: 0.25,
      points: [[-91, -126.3, 1], [-76.9, -170.6, 5, { drop: 'left' }], [-33.1, -210.9, 5], [-12.9, -260, 1, { drop: false }]] },
    { name: 'Vice squeeze', from: 6.46, to: 10.42, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'wood', ai: 0.25,
      points: [[57.2, -266.4, 0], [60.9, -235.5, 0], [87.5, -178, 0], [88.6, -155.2, 0]] },
  ],
  hazards: [
    { kind: 'press', look: 'hammer', u: 5.6, lat: -4.7, w: 4.6, l: 4.2, period: BEAT },
    { kind: 'press', look: 'hammer', u: 16.2, lat: 4.7, w: 4.6, l: 4.2, period: BEAT, phase: BEAT / 2 },
    { kind: 'press', look: 'saw', route: 0, at: 0.52, lat: -2.5, w: 2, l: 9, period: BEAT, phase: 1, fall: 0.3, down: 0.7, lift: 0.5 },
    { kind: 'press', look: 'vice', route: 1, at: 0.52, lat: 0, w: 5.4, l: 7, period: BEAT, phase: 2, fall: 0.4, down: 0.45, lift: 0.7, full: true },
    { kind: 'lost', name: 'plank', span: [17.4, 18.9], side: -1, keep: 2.6 }, // the last lap: half the bridge is sawn off
  ],
  spills: [{ surf: 'ink', look: 'oil', x: -262, z: 306, rx: 15, rz: 11, seed: 2.2 }, { surf: 'ink', look: 'oil', x: -238, z: 158, rx: 12, rz: 9, seed: 4.4 }],
  pickups: [{ u: 4.5, lat: -4 }, { u: 13.3, lat: -5 }, { u: 25.4, lat: 5 }, { u: 32.2, lat: 4 }, { route: 0, at: 0.82 }, { route: 1, at: 0.8 }, { route: 0, at: 0.32, kind: 'rocket' }, { route: 1, at: 0.3, kind: 'shield' }],
  boosts: [{ u: 0.9, lat: -5 }, { u: 17.6, lat: 5 }, { u: 31.2, lat: -5 }],
  smash: [
    { u: 0.7, kind: 'tins', lat: -8, n: 2, gap: 6 }, { u: 3.7, kind: 'screws', lat: 8, n: 3, gap: 4 }, { u: 5.05, kind: 'corks', lat: 7, n: 4, gap: 3 }, { u: 7.4, kind: 'tins', lat: -8, n: 2, gap: 6 }, { u: 9.8, kind: 'screws', lat: 8, n: 2, gap: 4 },
    { u: 12.2, kind: 'corks', lat: 13, n: 4, gap: 4 }, { u: 14.4, kind: 'tins', lat: -13, n: 2, gap: 6 }, { u: 16.9, kind: 'screws', lat: 8, n: 3, gap: 4 }, { u: 22.4, kind: 'tins', lat: -13, n: 3, gap: 6 }, { u: 25.7, kind: 'corks', lat: -9, n: 5, gap: 4 }, { u: 27.1, kind: 'tins', lat: 8, n: 2, gap: 6 }, { u: 31.7, kind: 'screws', lat: 8, n: 3, gap: 4 },
    { route: 0, at: 0.2, kind: 'corks', lat: -2.6, n: 2, gap: 4 }, { route: 1, at: 0.16, kind: 'screws', lat: 2.6 },
  ],
  herds: [{ u: 7.6, kind: 'mouse', n: 8, spread: 7 }, { u: 16.8, kind: 'mouse', n: 7, spread: 7 }, { u: 29.4, kind: 'mouse', n: 8, spread: 8 }],
  things: [
    { kind: 'drill', x: -66, z: 34, w: 44, d: 60, h: 18 }, { kind: 'glue', x: -72, z: 100, r: 9, h: 34 }, { kind: 'tape', x: -66, z: -58, r: 15, h: 12 }, { kind: 'radio', x: 14, z: -206, w: 50, d: 20, h: 28 }, { kind: 'mug', x: -26, z: -158, r: 11, h: 18 },
    { kind: 'plane', x: 138, z: -20, w: 26, d: 74, h: 20 }, { kind: 'tinstack', x: 138, z: 92, r: 15, h: 40 }, { kind: 'lamp', x: 150, z: -96, r: 16, h: 14 }, { kind: 'box', x: 128, z: 160, w: 56, d: 32, h: 20 },
    { kind: 'boots', x: -330, z: 130, y: FLOOR, r: 24, h: 50 }, { kind: 'bucket', x: -152, z: 252, y: FLOOR, r: 15, h: 26 }, { kind: 'cone', x: -318, z: 372, y: FLOOR, r: 18, h: 40 },
  ],
  arrows: { darkAbove: -19 }, // the hints across open ground, see hints.js
  calm: 0.4, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: -1, n: 24, spread: 13 },
    { u: 4.6, side: -1, n: 22, spread: 10 },
    { u: 7.6, side: -1, n: 22, spread: 9 },
    { u: 1.1, side: -1, n: 20, spread: 11 },
    { u: 30.6, side: 'both', n: 22, spread: 8 },
    { u: 31.8, side: 'both', n: 26, spread: 11 },
  ],
};
