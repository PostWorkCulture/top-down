// Chess board. x = east, z = south (towards the camera). One of the four warm-up tracks: cream and brown squares, one green road.
// Up the left side, down past the queens, up again between the kings, a hop over the clock, then across the bare squares. Same format as pool.js.
export default {
  id: 'chess',
  name: 'Chess board',
  laps: 3,
  calmTalk: true, // the announcer calls out fewer crashes
  clean: true, dry: true, fall: -24, bits: { draughts: 'crumb', dominoes: 'crumb', dice: 'shard' },
  points: [
    [-146, 160, 0, { surf: 'tarmac', edge: 'wall', land: 'wood', bridge: false, drop: false }],
    [-146, 92, 0],
    [-146, 18, 0],
    [-144, -58, 0],
    [-128, -128, 0, { mark: 'arrow' }],
    [-80, -168, 0],
    [-26, -146, 0],
    [-6, -86, 0],
    [10, -26, 0],
    [58, -4, 0],
    [92, -46, 1.4, { jump: true, spring: true }], // off the chess clock
    [100, -104, 1],
    [126, -160, 0],
    [178, -164, 0],
    [204, -116, 0],
    [200, -48, 0],
    [190, 22, 0, { wild: 40, surf: 'tarmac' }], // over the bare squares
    [158, 88, 0],
    [94, 112, 0],
    [24, 116, 0, { wild: false, surf: 'tarmac' }],
    [-24, 154, 0],
    [-56, 206, 0],
    [-112, 216, 0],
  ],
  ground: [{ box: [-220, -230, 260, 270], y: -0.4 }],
  solids: [
    { kind: 'pawn', x: 172, z: 58, r: 5, h: 15, kick: 13 }, { kind: 'pawn', x: 118, z: 100, r: 5, h: 15, kick: 13 },
  ],
  covers: [],
  routes: [
    { name: 'Domino run', from: 3.1, to: 7.3, width: 4.6, surf: 'tarmac', edge: 'wall', drop: 'right', land: 'wood', look: 'domino', bridge: true, ai: 0.25, points: [[-110, -78, 2.4], [-78, -106, 3.4], [-38, -96, 2.4]] },
    { name: 'Back rank', from: 11.2, to: 15.2, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'wood', look: 'domino', ai: 0.25, points: [[126, -108, 0.6], [152, -98, 0.6], [178, -84, 0.6]] },
  ],
  hazards: [
    { kind: 'mover', way: 'swing', look: 'rook', u: 2.5, lat: 0, reach: 6, period: 7, r: 2.6, tall: 8, soft: true, push: 0.5 },
    { kind: 'mover', way: 'swing', look: 'rook', u: 21.4, lat: 0, reach: 6, period: 7, r: 2.6, tall: 8, soft: true, push: 0.5, at: 3 },
    { kind: 'last', name: 'check' },
  ],
  pickups: [{ u: 1.2, lat: 4 }, { u: 5.6, lat: -4 }, { u: 9.0, lat: 4 }, { u: 14.4, lat: 4 }, { u: 20.4, lat: -4 }, { route: 0, at: 0.6 }, { route: 1, at: 0.62 }, { route: 0, at: 0.35, kind: 'rocket' }, { route: 1, at: 0.36, kind: 'shield' }],
  boosts: [{ u: 0.6, lat: -5 }, { u: 14.2, lat: 5 }],
  smash: [
    { u: 1.6, kind: 'draughts', lat: -8, n: 3, gap: 5 }, { u: 3.6, kind: 'dice', lat: -8, n: 3, gap: 5 }, { u: 8.0, kind: 'draughts', lat: 8, n: 3, gap: 5 }, { u: 11.8, kind: 'dominoes', lat: 8, n: 3, gap: 5 }, { u: 15.4, kind: 'draughts', lat: -8, n: 3, gap: 5 }, { u: 16.8, kind: 'dice', lat: 13, n: 3, gap: 6 }, { u: 20.6, kind: 'dominoes', lat: 8, n: 3, gap: 5 }, { u: 22.4, kind: 'draughts', lat: 8, n: 3, gap: 5 },
    { route: 0, at: 0.75, kind: 'dice', lat: 2.6 }, { route: 1, at: 0.78, kind: 'draughts', lat: -2.6 },
  ],
  herds: [{ u: 8.6, kind: 'mouse', n: 8, spread: 6 }, { u: 19.6, kind: 'mouse', n: 8, spread: 6 }],
  things: [
    { kind: 'king', x: 44, z: -112, r: 12, h: 42 }, { kind: 'queen', x: -78, z: -20, r: 12, h: 38 }, { kind: 'knight', x: -84, z: 70, r: 12, h: 30 }, { kind: 'bishop', x: 60, z: 52, r: 10, h: 32 }, { kind: 'castle', x: -14, z: 60, r: 11, h: 22 }, { kind: 'box', x: 120, z: 190, w: 120, d: 44, h: 18 }, { kind: 'knight', x: 146, z: -20, r: 12, h: 30, turn: 2.4 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  trail: { c: [0.03, 0.1, 0.06], a: 0.5, w: 7 }, // a strip of green felt, see hints.js
  calm: 0.45, // how far the colours soften away from the road, see calm.js
  crowds: [{ u: 0.4, side: -1, n: 22, spread: 11 }, { u: 5.0, side: -1, n: 20, spread: 9 }, { u: 13.2, side: -1, n: 20, spread: 9 }, { u: 21.8, side: -1, n: 20, spread: 9 }],
};
