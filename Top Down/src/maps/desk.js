// School desk. x = east, z = south (towards the camera). Two desks with a gap
// between them, tops at y = 0, and a chair seat below the near one. Over the gap
// off a bending ruler, through a pencil case, loose across a drawing, back over the
// gap, through a stack of books, off the desk on to the chair and up a ruler again.
// Same format as pool.js. spring: a jump that throws every car over (see track.js).
const SEAT = -28;
export default {
  id: 'desk',
  pace: 0.98,
  name: 'School desk',
  laps: 3,
  clean: true, dry: true, fall: -70, top: [-176, -330, 176, 288], bits: { strike: 'paper', shavings: 'paper', crayons: 'paper' },
  points: [
    [120, 178, 0, { surf: 'tarmac', edge: 'wall', land: 'wood', bridge: false, drop: false }],
    [120, 120, 0],
    [120, 66, 0],
    [120, 20, 2, { jump: true, spring: true }], // over the gap
    [120, -34, 1],
    [120, -100, 0],
    [120, -170, 0],
    [112, -232, 0],
    [76, -276, 0, { mark: 'arrow' }],
    [18, -290, 0],
    [-42, -286, 0, { wild: 56, surf: 'paper' }], // somebody's drawing
    [-98, -262, 0],
    [-122, -206, 0],
    [-90, -158, 0],
    [-46, -120, 0, { wild: false, surf: 'tarmac' }],
    [-34, -76, 0],
    [-46, -34, 2, { jump: true, spring: true }], // and back
    [-51, 14, 1],
    [-76, 82, 1.6, { jump: true, spring: true }], // up on to the books
    [-116, 138, 14],
    [-138, 178, 14],
    [-126, 218, 14],
    [-94, 238, 14],
    [-60, 250, 14],
    [-38, 280, 15, { jump: true }], // off the desk
    [-24, 328, SEAT, { wild: 64, surf: 'tarmac' }], // the chair
    [4, 378, SEAT],
    [46, 410, SEAT],
    [92, 412, SEAT],
    [118, 382, SEAT + 0.4, { wild: false }], // up the ruler
    [121, 332, -14],
    [120, 286, 0.6],
    [120, 232, 0],
  ],
  ground: [{ box: [-176, 22, 176, 288], y: -0.4 }, { box: [-176, -330, 176, -30], y: -0.4 }, { box: [-110, 294, 176, 492], y: SEAT }],
  solids: [
    { kind: 'rubber', x: -74, z: -218, w: 28, d: 15, h: 8, turn: 0.45 }, { kind: 'sharpener', x: -148, z: -166, w: 18, d: 13, h: 10, turn: -0.4 }, { kind: 'crayon', x: -152, z: -262, w: 44, d: 8, h: 7, turn: 0.9 }, { kind: 'tack', x: -56, z: -262, r: 6, h: 9 },
    { kind: 'lunchbox', x: 48, z: 348, w: 46, d: 30, h: 17, turn: 0.16 }, { kind: 'bag', x: -66, z: 420, r: 30, h: 30 }, { kind: 'juice', x: 4, z: 434, w: 13, d: 11, h: 24, turn: 0.4 },
  ],
  covers: [{ kind: 'case', u: [6.5, 7.5], open: true }],
  routes: [
    { name: 'Ruler edge', from: 5.2, to: 9.49, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'wood', look: 'ruler', bridge: true, ai: 0.25, points: [[92, -149, 2], [82, -201, 4], [55, -241, 4], [33, -263, 2]] },
    { name: 'Glue bridge', from: 17.4, to: 23.2, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'wood', look: 'ruler', bridge: true, ai: 0.25, points: [[-50, 78, 4], [-54, 128, 9], [-62, 180, 13], [-68, 222, 14]] },
  ],
  hazards: [
    { kind: 'tilt', push: 15, period: 16, lean: 3.4, floor: -3 }, // one leg of the desk is short, so it rocks
    { kind: 'press', look: 'stapler', u: 8.55, lat: 4.7, w: 4.6, l: 4.4, period: 2.8 },
    { kind: 'mover', way: 'cross', look: 'stub', u: 2, side: 1, from: 26, to: 26, period: 4.6, speed: 15, r: 2.6, tall: 4 },
    { kind: 'mover', way: 'cross', look: 'stub', u: 13.2, side: -1, from: 40, to: 34, period: 5.4, speed: 17, r: 2.6, tall: 4, at: 2 },
    { kind: 'last', name: 'bell' }, // the last lap: the bell goes, and the globe comes off its stand
    { kind: 'mover', way: 'loop', look: 'globe', last: true, r: 10, tall: 16, speed: 27, path: [[-24, -300], [-84, -296], [-140, -240], [-118, -196], [-88, -190], [-104, -236], [-60, -276], [-20, -262]] },
  ],
  spills: [{ surf: 'ink', x: -112, z: -224, rx: 15, rz: 11, seed: 2.6 }, { surf: 'syrup', look: 'glue', x: -139, z: 176, rx: 7, rz: 11, seed: 5.1 }],
  pickups: [{ u: 1.6, lat: -4 }, { u: 12.4, lat: 5 }, { u: 22.2, lat: 4 }, { u: 27.3, lat: -5 }, { route: 0, at: 0.8 }, { route: 1, at: 0.78 }, { route: 0, at: 0.5, kind: 'rocket' }, { route: 1, at: 0.5, kind: 'shield' }],
  boosts: [{ u: 5.2, lat: -5 }, { u: 32.3, lat: 5 }, { route: 1, at: 0.3, lat: 2.3 }],
  smash: [
    { u: 1, kind: 'rubbers', lat: 8, n: 2, gap: 6 }, { u: 4.6, kind: 'crayons', lat: 8, n: 3, gap: 4 }, { u: 9.7, kind: 'shavings', lat: 8, n: 4, gap: 3 }, { u: 11.4, kind: 'crayons', lat: -13, n: 2, gap: 6 }, { u: 13.8, kind: 'rubbers', lat: 11, n: 2, gap: 6 },
    { u: 15, kind: 'shavings', lat: -8, n: 3, gap: 4 }, { u: 22.7, kind: 'rubbers', lat: 8, n: 2, gap: 6 }, { u: 26.3, kind: 'shavings', lat: 11, n: 4, gap: 4 }, { u: 28, kind: 'rubbers', lat: -11, n: 2, gap: 6 }, { u: 30, kind: 'crayons', lat: 8, n: 2, gap: 5 }, { u: 32.7, kind: 'shavings', lat: -8, n: 3, gap: 4 },
    { route: 0, at: 0.3, kind: 'shavings', lat: 2.6 }, { route: 1, at: 0.62, kind: 'crayons', lat: -2.6 },
  ],
  herds: [{ u: 4.9, kind: 'frog', n: 8, spread: 7 }, { u: 14.9, kind: 'frog', n: 7, spread: 7 }, { u: 23.3, kind: 'frog', n: 8, spread: 7 }],
  things: [
    { kind: 'penpot', x: 154, z: 100, r: 14, h: 44 }, { kind: 'stand', x: -157, z: -311, r: 17, h: 44 }, { kind: 'books', x: 34, z: 92, w: 70, d: 52, h: 24 }, { kind: 'calculator', x: 40, z: 184, w: 40, d: 60, h: 6, turn: 0.2 }, { kind: 'apple', x: 78, z: 246, r: 12, h: 26 }, { kind: 'glue', x: -146, z: 72, w: 26, d: 50, h: 12, turn: 0.35 }, { kind: 'penknife', x: -20, z: 136, w: 14, d: 66, h: 6, turn: -0.2 },
    { kind: 'paints', x: 18, z: -200, w: 74, d: 34, h: 6, turn: 0.1 }, { kind: 'scissors', x: 44, z: -118, w: 46, d: 70, h: 5 }, { kind: 'waterpot', x: 72, z: -56, r: 9, h: 20 }, { kind: 'compass', x: 154, z: -120, w: 20, d: 60, h: 10 }, { kind: 'bookend', x: -132, z: -72, w: 60, d: 50, h: 30 },
  ],
  arrows: { darkAbove: -14 }, // the hints across open ground, see hints.js
  calm: 0.55, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.4, side: 1, n: 24, spread: 13 },
    { u: 4.5, side: 'both', n: 26, spread: 9 },
    { u: 9.6, side: 1, n: 20, spread: 8 },
    { u: 15.1, side: -1, n: 20, spread: 8 },
    { u: 17.4, side: 1, n: 20, spread: 7 },
    { u: 32.4, side: 'both', n: 26, spread: 9 },
  ],
};
