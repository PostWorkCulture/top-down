// Music room. x = east, z = south (towards the camera). The stage is y = 0, and the rug in front of it is below.
// Up the right over the piano keys and past the mirror ball, through a tuba and the bass drum, round the rim of a
// turntable that carries you with it, loose through a drum kit, through an accordion, off the front of the stage on
// to the rug, round the guitar pedals, and back up an amplifier. Same format as pool.js.
const RUG = -24;
export default {
  id: 'music',
  pace: 0.98,
  name: 'Music room',
  laps: 3,
  clean: true, dry: true, fall: -64, table: [-190, -320, 196, 256], bits: { records: 'neon', cups: 'drop', picks: 'note' },
  points: [
    [122, 104, 0, { surf: 'tarmac', edge: 'wall', land: 'stage', bridge: false, drop: false }],
    [122, 40, 0],
    [122, -40, 0],
    [122, -138, 0, { jump: true }], // through the tambourine
    [119, -190, 0],
    [92, -250, 0],
    [40, -278, 0, { mark: 'arrow' }],
    [-24, -280, 0],
    [-84, -268, 0], // round the turntable
    [-133, -240, 0],
    [-148, -194, 0],
    [-132, -149, 0],
    [-90, -125, 0],
    [-36, -114, 0],
    [8, -102, 0, { wild: 52 }], // drums
    [44, -66, 0],
    [48, -14, 0],
    [14, 26, 0],
    [-36, 44, 0, { wild: false }],
    [-90, 62, 0],
    [-124, 104, 0, { jump: true, spring: true }], // the big drum bounces you up on to the speakers
    [-118, 156, 14],
    [-76, 192, 14],
    [-46, 236, 15, { jump: true }], // off the top of them, down to the rug
    [-34, 288, RUG, { wild: 54, surf: 'rug' }],
    [-6, 344, RUG],
    [44, 376, RUG],
    [96, 372, RUG],
    [120, 336, RUG + 0.4, { wild: false, surf: 'tarmac' }], // up the amplifier
    [123, 294, -12],
    [122, 252, 0.5],
    [122, 180, 0],
  ],
  ground: [{ box: [-120, 262, 200, 440], y: RUG }],
  solids: [
    { kind: 'cymbal', x: 86, z: -34, r: 9, h: 12, kick: 17 }, { kind: 'cymbal', x: -2, z: -58, r: 8, h: 12, kick: 17 }, { kind: 'cymbal', x: 80, z: 24, r: 8, h: 12, kick: 17 }, { kind: 'stick', x: 25, z: -12, w: 34, d: 4, h: 4, turn: 0.95 }, { kind: 'stick', x: 26, z: -15, w: 34, d: 4, h: 4, turn: 0.55 },
    { kind: 'spindle', x: -76, z: -196, r: 3.4, h: 6 },
    { kind: 'pedal', x: -72, z: 318, w: 22, d: 30, h: 8, turn: 0.2, tone: 0 }, { kind: 'pedal', x: 34, z: 326, w: 22, d: 30, h: 8, turn: -0.25, tone: 1 }, { kind: 'pedal', x: 6, z: 402, w: 30, d: 22, h: 8, turn: 0.1, tone: 2 }, { kind: 'phones', x: 72, z: 330, r: 14, h: 10 }, { kind: 'mic', x: -58, z: 384, w: 52, d: 11, h: 11, turn: 0.35 },
  ],
  covers: [{ kind: 'tuba', u: [4.45, 5.3] }],
  routes: [
    { name: 'Across the record', from: 6.5, to: 13.3, width: 4.6, surf: 'vinyl', edge: 'drop', drop: false, land: 'stage', look: 'none', ai: 0.25, points: [[-32, -252, 0], [-62, -224, 0], [-87, -192, 0], [-78, -156, 0], [-52, -128, 0]] },
    { name: 'Guitar neck', from: 18.35, to: 22.54, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'stage', look: 'neck', bridge: true, ai: 0.25, points: [[-71.3, 70.3, 3], [-69.2, 103.4, 7, { edge: 'drop' }], [-71, 142.9, 11], [-68.9, 163.2, 13.6]] },
  ],
  hazards: [
    { kind: 'keys', look: 'piano', span: [1.1, 3.0], size: 6 },
    { kind: 'mover', way: 'swing', look: 'mirrorball', u: 30.35, lat: 0, reach: 7, period: 4.4, r: 2.3, tall: 6, soft: true },
    { kind: 'belt', look: 'platter', span: [8.1, 12.1], lat: [-9.2, 9.2], v: 13, fast: 2 }, { kind: 'disc', look: 'record', x: -76, z: -196, r: 57, rate: -0.18, fast: -0.38 },
    { kind: 'drum', look: 'drum', x: 26, z: -92, r: 11, up: 6, note: 1.5 }, { kind: 'drum', look: 'drum', x: 60, z: -62, r: 13, up: 6.5, note: 1 }, { kind: 'drum', look: 'drum', x: 34, z: -50, r: 9, up: 5.5, note: 1.9 }, { kind: 'drum', look: 'drum', x: 60, z: -12, r: 14, up: 6.5, note: 0.8 }, { kind: 'drum', look: 'drum', x: 4, z: -30, r: 12, up: 6, note: 1.15 },
    { kind: 'last', name: 'encore' }, // the last lap: the turntable spins twice as fast
  ],
  pickups: [{ u: 5.65, lat: -4 }, { u: 12.6, lat: 4 }, { u: 17.2, lat: -6 }, { u: 21.6, lat: 4 }, { u: 26.4, lat: 6 }, { route: 0, at: 0.86 }, { route: 1, at: 0.84 }, { route: 0, at: 0.3, kind: 'rocket' }, { route: 1, at: 0.36, kind: 'shield' }],
  boosts: [{ u: 6.05, lat: 5 }, { u: 28.7, lat: -5 }],
  smash: [
    { u: 0.7, kind: 'cups', lat: 8, n: 3, gap: 5 }, { u: 5.45, kind: 'records', lat: 8, n: 2, gap: 5 }, { u: 6.3, kind: 'picks', lat: 8, n: 2, gap: 5 }, { u: 13.6, kind: 'cups', lat: 8, n: 3, gap: 5 }, { u: 15.4, kind: 'records', lat: 14, n: 3, gap: 6 }, { u: 17.4, kind: 'picks', lat: 8, n: 2, gap: 6 },
    { u: 19.3, kind: 'cups', lat: -8, n: 3, gap: 5 }, { u: 25.0, kind: 'records', lat: -10, n: 4, gap: 5 }, { u: 26.6, kind: 'picks', lat: 11, n: 2, gap: 5 }, { u: 30.8, kind: 'cups', lat: 8, n: 2, gap: 5 },
    { route: 0, at: 0.72, kind: 'records', lat: 2.6 }, { route: 1, at: 0.6, kind: 'picks', lat: -2.6 },
  ],
  herds: [{ u: 7.9, kind: 'quaver', n: 6, spread: 6 }, { u: 16.4, kind: 'quaver', n: 8, spread: 14 }, { u: 25.6, kind: 'quaver', n: 9, spread: 13 }],
  things: [
    { kind: 'piano', x: 161, z: -40, w: 44, d: 156, h: 16 }, { kind: 'boombox', x: 38, z: 152, w: 98, d: 32, h: 34 }, { kind: 'mixer', x: -132, z: -42, w: 82, d: 60, h: 10, turn: 0.06 }, { kind: 'metronome', x: 82, z: 66, r: 11, h: 34 }, { kind: 'trumpet', x: 6, z: 206, w: 50, d: 18, h: 14, turn: 0.2 }, { kind: 'violin', x: 72, z: 208, w: 64, d: 26, h: 8, turn: -0.15 },
    { kind: 'gramophone', x: -162, z: 196, r: 18, h: 36 }, { kind: 'bongos', x: -168, z: -104, r: 15, h: 16 }, { kind: 'crate', x: -166, z: -294, r: 14, h: 18 }, { kind: 'tonearm', x: 6, z: -196, r: 12, h: 12 }, { kind: 'micstand', x: 166, z: -286, r: 12, h: 36 }, { kind: 'amp', x: 166, z: 150, w: 38, d: 24, h: 30, turn: -0.12 },
    { kind: 'tambourine', x: -96, z: 398, y: RUG, r: 16, h: 6 }, { kind: 'score', x: 156, z: 416, y: RUG, w: 40, d: 26, h: 2, turn: 0.2 }, { kind: 'capo', x: -98, z: 286, y: RUG, r: 10, h: 6 },
  ],
  calm: 0.6, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: -1, n: 24, spread: 11 },
    { u: 5.9, side: 1, n: 22, spread: 8 },
    { u: 10.2, side: 1, n: 22, spread: 9 },
    { u: 13.6, side: 1, n: 18, spread: 9 },
    { u: 19.4, side: 1, n: 24, spread: 10 },
    { u: 30.7, side: 1, n: 24, spread: 9 },
  ],
};
