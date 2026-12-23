// Pinball: you are the ball. x = east, z = south (towards the camera). The playfield is y = 0 and the machine's insides are below the drain.
// Up the right through the clown's mouth, over the top through the wire loops, down into the bumpers (no lanes at all),
// round by the drop targets and off the drain between the flippers into the works. Then the plunger fires you back up
// its lane, under the scoreboard, to the line. Same format as pool.js.
const INSIDE = -24;
export default {
  id: 'pinball',
  pace: 0.98,
  name: 'Pinball',
  laps: 3,
  clean: true, dry: true, fall: -66, bounce: 0.75, table: [-176, -350, 176, 240], bits: { targets: 'neon', bulbs: 'spark', tokens: 'neon' },
  points: [
    [142, 60, 0, { surf: 'tarmac', edge: 'wall', land: 'field', bridge: false, drop: false }],
    [142, 0, 0],
    [142, -80, 0],
    [142, -160, 0, { jump: true, spring: true }], // the flippers knock you up to the top deck
    [142, -224, 14],
    [112, -298, 14],
    [48, -322, 14],
    [-26, -320, 14.6, { mark: 'arrow', jump: true }], // down through the loops
    [-81, -304, 0],
    [-130, -252, 0],
    [-142, -194, 0],
    [-122, -148, 0],
    [-78, -122, 0, { wild: 50 }], // the bumpers
    [-24, -98, 0],
    [18, -56, 0],
    [12, -6, 0],
    [-34, 22, 0],
    [-86, 40, 0, { wild: false }],
    [-134, 72, 0],
    [-148, 124, 0],
    [-118, 172, 0],
    [-62, 188, 0],
    [-26, 224, 1.4, { jump: true }], // down the drain
    [-16, 278, INSIDE, { wild: 54 }], // the works
    [4, 334, INSIDE],
    [54, 370, INSIDE],
    [108, 366, INSIDE],
    [138, 330, INSIDE + 0.4, { wild: false }], // the plunger lane
    [142, 296, INSIDE + 0.4, { jump: true, spring: true }], // and fired back up the table
    [142, 212, 0.4],
    [142, 168, 0],
    [142, 116, 0],
  ],
  ground: [{ box: [-120, 266, 212, 436], y: INSIDE }],
  solids: [
    { kind: 'bumper', x: -28, z: -50, r: 9, h: 9, kick: 17 }, { kind: 'bumper', x: 60, z: -92, r: 9, h: 9, kick: 17 }, { kind: 'bumper', x: 58, z: -18, r: 9, h: 9, kick: 17 }, { kind: 'bumper', x: 22, z: 44, r: 8, h: 9, kick: 17 }, { kind: 'bumper', x: 10, z: -140, r: 8, h: 9, kick: 17 }, { kind: 'bumper', x: -70, z: -78, r: 7, h: 9, kick: 17 },
    { kind: 'coil', x: 46, z: 312, r: 7, h: 12, kick: 14 }, { kind: 'coil', x: -58, z: 324, r: 7, h: 12, kick: 14 }, { kind: 'bigbulb', x: -34, z: 388, r: 7, h: 14 }, { kind: 'bigbulb', x: 92, z: 322, r: 6, h: 12 }, { kind: 'relay', x: 16, z: 412, w: 34, d: 14, h: 9 }, { kind: 'plunger', x: 141, z: 408, w: 15, d: 40, h: 8 },
  ],
  covers: [{ kind: 'clown', u: [1.5, 1.66] }, { kind: 'scoreboard', u: [30.1, 30.95], open: 5 }],
  routes: [
    { name: 'Wire ramp', from: 2.68, to: 6.54, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'field', look: 'wire', bridge: true, ai: 0.25, points: [[110.8, -184.3, 4], [100.4, -225.6, 10, { drop: 'right' }], [77.9, -256.5, 13], [32.5, -308.5, 14]] },
    { name: 'Flipper gap', from: 17.32, to: 21.04, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'field', look: 'flipper', ai: 0.25, points: [[-112, 70, 0.6], [-102, 96, 3, { jump: true }], [-92, 124, 1], [-80, 151, 0.6]] },
  ],
  hazards: [
    { kind: 'tilt', push: 15, period: 15, lean: 3.4, floor: -3 }, // TILT! Somebody shoves the table
    { kind: 'shove', look: 'plunger', u: 27.55, push: 12, start: true },
    { kind: 'keys', look: 'rollovers', span: [9.2, 11.0], size: 8 },
    { kind: 'drum', look: 'pad', x: -36, z: 352, r: 7, up: 8 }, { kind: 'drum', look: 'pad', x: 34, z: 336, r: 7, up: 8 },
    { kind: 'mover', way: 'chase', look: 'multiball', from: 0, speed: 44, sway: 6, r: 4.2, tall: 9, soft: true }, { kind: 'mover', way: 'chase', look: 'multiball', from: 0, speed: 45, sway: 6, r: 4.2, tall: 9, soft: true, at: -46 }, { kind: 'mover', way: 'chase', look: 'multiball', from: 0, speed: 46, sway: 6, r: 4.2, tall: 9, soft: true, at: -92 },
    { kind: 'last', name: 'multiball' },
  ],
  pickups: [{ u: 5.1, lat: 4 }, { u: 9.0, lat: -4 }, { u: 14.0, lat: 5 }, { u: 19.0, lat: -4 }, { u: 25.2, lat: 6 }, { route: 0, at: 0.8 }, { route: 1, at: 0.87 }, { route: 0, at: 0.4, kind: 'rocket' }, { route: 1, at: 0.2, kind: 'shield' }],
  boosts: [{ u: 0.9, lat: -5 }, { u: 5.9, lat: -5 }],
  smash: [
    { u: 5.4, kind: 'targets', lat: 8, n: 4, gap: 4 }, { u: 9.6, kind: 'tokens', lat: 8, n: 3, gap: 5 }, { u: 12.2, kind: 'targets', lat: 8, n: 3, gap: 4 }, { u: 10.8, kind: 'tokens', lat: -8, n: 2, gap: 5 }, { u: 12.9, kind: 'targets', lat: 12, n: 4, gap: 4 }, { u: 14.7, kind: 'tokens', lat: -11, n: 3, gap: 5 },
    { u: 18.4, kind: 'targets', lat: 8, n: 4, gap: 4 }, { u: 20.4, kind: 'targets', lat: 8, n: 4, gap: 4 }, { u: 24.4, kind: 'bulbs', lat: -9, n: 3, gap: 6 }, { u: 25.8, kind: 'bulbs', lat: 9, n: 3, gap: 6 }, { u: 29.7, kind: 'tokens', lat: -8, n: 3, gap: 5 },
    { route: 0, at: 0.6, kind: 'tokens', lat: 2.4 }, { route: 1, at: 0.27, kind: 'targets', lat: -2.6 },
  ],
  herds: [{ u: 24.8, kind: 'spring', n: 8, spread: 14 }, { u: 13.6, kind: 'spring', n: 6, spread: 14 }],
  things: [
    { kind: 'slingshot', x: 40, z: 150, w: 40, d: 34, h: 6 }, { kind: 'saucer', x: 84, z: 110, r: 15, h: 9 }, { kind: 'spinner', x: 96, z: -44, r: 7, h: 12 }, { kind: 'rocketship', x: 78, z: 34, r: 10, h: 36 }, { kind: 'dice', x: -36, z: 96, r: 10, h: 12 }, { kind: 'planet', x: 26, z: -224, r: 16, h: 24 },
    { kind: 'dice', x: -76, z: -230, r: 10, h: 12 }, { kind: 'planet', x: -164, z: -110, r: 8, h: 14 }, { kind: 'star', x: -146, z: 24, r: 10, h: 8 }, { kind: 'star', x: 96, z: 200, r: 11, h: 8 }, { kind: 'flipper', x: -76, z: 224, w: 40, d: 9, h: 6, turn: -0.42 }, { kind: 'flipper', x: 30, z: 220, w: 40, d: 9, h: 6, turn: 3.56 }, { kind: 'star', x: -30, z: -180, r: 10, h: 8 },
    { kind: 'motor', x: -98, z: 398, y: INSIDE, r: 14, h: 16 }, { kind: 'relay', x: -100, z: 348, y: INSIDE, w: 22, d: 14, h: 9 }, { kind: 'transformer', x: -92, z: 288, y: INSIDE, w: 34, d: 18, h: 16 },
  ],
  calm: 0.7, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.5, side: -1, n: 24, spread: 11 },
    { u: 2.55, side: 1, n: 20, spread: 8 },
    { u: 9.6, side: 1, n: 20, spread: 8 },
    { u: 18.6, side: -1, n: 20, spread: 8 },
    { u: 20.6, side: -1, n: 18, spread: 8 },
    { u: 31.4, side: -1, n: 22, spread: 9 },
  ],
};
