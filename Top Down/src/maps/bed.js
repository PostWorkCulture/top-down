// Bedtime. x = east, z = south (towards the camera). One of the four warm-up tracks: a pale blue duvet, white pillows and one navy road.
// Up over the soft hills of somebody's legs, a pillow throws you on to the bolster, down the other side and across the turned-back sheet.
// The mattress sinks to one side and then the other. Same format as pool.js.
export default {
  id: 'bed',
  name: 'Bedtime',
  laps: 3,
  calmTalk: true, // the announcer calls out fewer crashes
  clean: true, dry: true, fall: -30, bits: { slippers: 'fluff', socks: 'fluff', blocks: 'crumb' },
  points: [
    [156, 146, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [156, 94, 0],
    [156, 42, 5],
    [154, -10, 0],
    [148, -62, 5],
    [138, -112, 0],
    [114, -160, 1.5, { jump: true, spring: true }], // the pillow
    [74, -206, 12],
    [12, -226, 12, { mark: 'arrow' }],
    [-46, -220, 13, { jump: true }], // and off the bolster
    [-104, -186, 0],
    [-150, -140, 0],
    [-160, -76, 0],
    [-124, -24, 0],
    [-66, -20, 0],
    [-8, -40, 0],
    [40, -14, 0],
    [48, 36, 0],
    [10, 72, 0],
    [-44, 86, 0, { wild: 40, surf: 'rug' }], // the turned-back sheet
    [-116, 106, 0],
    [-150, 162, 0],
    [-108, 216, 0, { wild: false, surf: 'tarmac' }],
    [-40, 236, 0],
    [36, 240, 0],
    [110, 236, 0],
    [150, 200, 0],
  ],
  ground: [{ box: [-200, -270, 210, 290], y: -0.4 }],
  solids: [
    { kind: 'bear', x: -124, z: 150, r: 9, h: 22, kick: 13 },
  ],
  covers: [],
  routes: [
    { name: 'Ribbon', from: 10.29, to: 14.08, width: 4.6, surf: 'tarmac', edge: 'wall', drop: 'left', land: 'cloth', look: 'ribbon', bridge: true, ai: 0.25, points: [[-111, -125, 2], [-100, -99, 3], [-94, -52, 2]] },
    { name: 'Bedside', from: 14.55, to: 18.79, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'ribbon', ai: 0.25, points: [[-5, 1, 0.6], [-1, 25, 0.6], [-5, 47, 0.6]] },
  ],
  hazards: [
    { kind: 'tilt', push: 9, period: 18, lean: 4.2, floor: -3 }, // the mattress
    { kind: 'mover', way: 'swing', look: 'sock', u: 24.4, lat: 0, reach: 5.6, period: 6.5, r: 2.2, tall: 4, soft: true, push: 0.4 },
    { kind: 'last', name: 'lullaby' },
  ],
  pickups: [{ u: 1.2, lat: -4 }, { u: 8.0, lat: 4 }, { u: 16.2, lat: -4 }, { u: 23.6, lat: 4 }, { route: 0, at: 0.6 }, { route: 1, at: 0.62 }, { route: 0, at: 0.35, kind: 'shield' }, { route: 1, at: 0.36, kind: 'rocket' }],
  boosts: [{ u: 0.6, lat: 5 }, { u: 12.0, lat: -5 }],
  smash: [
    { u: 1.5, kind: 'slippers', lat: 8, n: 2, gap: 7 }, { u: 3.0, kind: 'socks', lat: 8, n: 3, gap: 5 }, { u: 8.4, kind: 'blocks', lat: -8, n: 3, gap: 5 }, { u: 12.2, kind: 'socks', lat: 8, n: 3, gap: 5 }, { u: 16.6, kind: 'blocks', lat: -8, n: 3, gap: 5 }, { u: 20.2, kind: 'slippers', lat: -13, n: 2, gap: 8 }, { u: 25.2, kind: 'socks', lat: -8, n: 3, gap: 5 },
    { route: 0, at: 0.78, kind: 'blocks', lat: 2.6 }, { route: 1, at: 0.8, kind: 'socks', lat: -2.6 },
  ],
  herds: [{ u: 4.8, kind: 'sheep', n: 7, spread: 6 }, { u: 23.2, kind: 'sheep', n: 7, spread: 6 }],
  things: [
    { kind: 'book', x: 82, z: 84, w: 54, d: 44, h: 8, turn: 0.2 }, { kind: 'lamp', x: 176, z: -214, r: 18, h: 46 }, { kind: 'rabbit', x: 92, z: -60, r: 16, h: 32 }, { kind: 'clock', x: -176, z: -212, r: 14, h: 26 }, { kind: 'mug', x: -170, z: 44, r: 13, h: 20 }, { kind: 'cushion', x: -76, z: 30, w: 50, d: 40, h: 14, turn: 0.3 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  trail: { c: [0.07, 0.12, 0.3], a: 0.4, w: 7 }, // a crease in the sheet, see hints.js
  calm: 0.4, // how far the colours soften away from the road, see calm.js
  crowds: [{ u: 0.4, side: 1, n: 22, spread: 11 }, { u: 4.6, side: 1, n: 20, spread: 9 }, { u: 12.8, side: 1, n: 20, spread: 9 }, { u: 24.6, side: 1, n: 20, spread: 9 }],
};
