// School desk. x = east, z = south (towards the camera). Two desks with a gap
// between them, tops at y = 0, and a chair seat below the near one. Over the gap
// off a bending ruler, through a pencil case, loose across a drawing, back over the
// gap, through a stack of books, off the desk on to the chair and up a ruler again.
// Same format as pool.js.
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
    [120, 20, 2, { jump: true }], // over the gap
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
    [-46, -34, 2, { jump: true }], // and back
    [-51, 14, 1],
    [-76, 82, 1.6, { jump: true }], // up on to the books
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
    { kind: 'rubber', x: -74, z: -218, w: 28, d: 15, h: 8, turn: 0.45 }, { kind: 'sharpener', x: -148, z: -166, w: 18, d: 13, h: 10, turn: -0.4 }, { kind: 'crayon', x: -152, z: -262, w: 44, d: 8, h: 7, turn: 0.9 }, 
    { kind: 'lunchbox', x: 48, z: 348, w: 46, d: 30, h: 17, turn: 0.16 }, { kind: 'bag', x: -66, z: 420, r: 30, h: 30 }, { kind: 'juice', x: 4, z: 434, w: 13, d: 11, h: 24, turn: 0.4 },
  ],
  covers: [{ kind: 'case', u: [6.5, 7.5], open: true }],
  routes: [
    { name: 'Ruler edge', from: 5.15, to: 9.94, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'wood', look: 'ruler', bridge: true, ai: 0.25, points: [[101, -156, 2], [80, -198, 4], [46, -238, 4], [27, -259, 2]] },
    { name: 'Glue bridge', from: 17.4, to: 23.2, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'wood', look: 'ruler', bridge: true, ai: 0.25, points: [[-50, 78, 4], [-54, 128, 9], [-62, 180, 13], [-68, 222, 14]] },
  ],
  hazards: [
    { kind: 'tilt', push: 15, period: 16, lean: 3.4, floor: -3 }, // one leg of the desk is short, so it rocks
    { kind: 'press', look: 'stapler', u: 8.55, lat: 4.7, w: 4.6, l: 4.4, period: 2.8 },
    { kind: 'last', name: 'bell' }, // the last lap: the bell goes, and the globe comes off its stand
    { kind: 'mover', way: 'loop', look: 'globe', last: true, r: 10, tall: 16, speed: 27, path: [[-24, -300], [-84, -296], [-140, -240], [-118, -196], [-88, -190], [-104, -236], [-60, -276], [-20, -262]] },
  ],
  spills: [{ surf: 'ink', x: -112, z: -224, rx: 15, rz: 11, seed: 2.6 }],
  heights: [[4.17, 0], [5.31, 8], [5.4, 8], [6.39, 0], [7.62, 0], [8.38, 3.2], [8.71, 3.2], [9.81, 0], [14.25, 0], [15.61, 4.8], [19.06, 4.8], [21.06, 16], [21.23, 16], [23.3, 8], [23.98, 8], [24, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[0.76, ['table'], 0.77], [29.63, ['double'], 1.07]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  mounds: [[1.7, 375.2, 0.74, 'table', 0.68]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0xc89a66, 0x9c7244], g: 'none', r: 0.7 }, // what the jumps are made of (see mounds.js)
  camber: [[19.11, 22.25, 0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  wide: [[0.5, 2.2, 4.5], [29.75, 31.6, 4.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.39, lat: -4 }, { u: 12.4, lat: 5 }, { u: 22.2, lat: 4 }, { u: 27.3, lat: -5 }, { route: 0, at: 0.8 }, { route: 1, at: 0.78 }, { route: 0, at: 0.5 }, { route: 1, at: 0.5 }],
  boosts: [{ u: 5.2, lat: -5 }, { u: 32.3, lat: 5 }, { route: 1, at: 0.3, lat: 2.3 }],
  smash: [
    { u: 4.6, kind: 'crayons', lat: 8, n: 2, gap: 4 }, { u: 13.8, kind: 'rubbers', lat: 17, n: 2, gap: 6 }, { u: 22.7, kind: 'rubbers', lat: 8, n: 2, gap: 6 }, { u: 32.7, kind: 'shavings', lat: -8, n: 2, gap: 4 },
    { route: 0, at: 0.3, kind: 'shavings', lat: 2.6 }, { route: 1, at: 0.62, kind: 'crayons', lat: -2.6 },
  ],
  herds: [{ u: 4.9, kind: 'frog', n: 5, spread: 7 }],
  things: [
    { kind: 'penpot', x: 154, z: 100, r: 14, h: 44 }, { kind: 'stand', x: -157, z: -311, r: 17, h: 44 }, { kind: 'books', x: 34, z: 92, w: 70, d: 52, h: 24 }, 
    { kind: 'paints', x: 18, z: -200, w: 74, d: 34, h: 6, turn: 0.1 }, { kind: 'scissors', x: 44, z: -118, w: 46, d: 70, h: 5 }, { kind: 'bookend', x: -132, z: -72, w: 60, d: 50, h: 30 },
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
