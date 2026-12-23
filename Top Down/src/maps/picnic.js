// Picnic blanket. x = east, z = south (towards the camera). One of the four warm-up tracks: wide, flat, two colours and nothing nasty.
// Up the blanket, over the jam, round the top, a slow wiggle down past the hamper, a run across the grass and home. Same format as pool.js.
export default {
  id: 'picnic',
  name: 'Picnic blanket',
  laps: 3,
  calmTalk: true, // the announcer calls out fewer crashes
  clean: true, dry: true, fall: -24, bits: { cherries: 'paint', crisps: 'crumb', daisies: 'petal' },
  points: [
    [122, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [122, 84, 0],
    [122, 24, 1.4, { jump: true, spring: true }], // over the jam sandwich
    [122, -32, 1],
    [120, -104, 0],
    [96, -168, 0, { mark: 'arrow' }],
    [34, -196, 0],
    [-32, -182, 0],
    [-70, -128, 0],
    [-46, -66, 0],
    [10, -34, 0],
    [34, 22, 0],
    [0, 72, 0],
    [-62, 82, 0],
    [-120, 100, 0, { wild: 40, surf: 'lawn' }], // off the blanket and over the grass
    [-154, 152, 0],
    [-128, 212, 0],
    [-62, 232, 0, { wild: false, surf: 'tarmac' }],
    [10, 230, 0],
    [84, 210, 0],
  ],
  ground: [{ box: [-300, -320, 260, 340], y: -0.4 }],
  solids: [
    { kind: 'apple', x: -134, z: 158, r: 7, h: 13, kick: 13 },
  ],
  covers: [],
  routes: [
    { name: 'Breadstick bridge', from: 3.7, to: 8.1, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'wood', look: 'bread', bridge: true, ai: 0.25, points: [[88, -112, 2.4, { drop: 'left' }], [30, -140, 3.4, { drop: false }], [-30, -132, 2.4]] },
    { name: 'Tablecloth hem', from: 8.6, to: 13.3, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'ribbon', ai: 0.25, points: [[-86, -58, 0.6], [-92, 0, 0.6], [-82, 48, 0.6]] },
  ],
  hazards: [
    { kind: 'mover', way: 'cross', look: 'orange', u: 6.6, side: -1, from: 26, to: 26, period: 6, speed: 12, r: 3, tall: 6, soft: true, push: 0.5 },
    { kind: 'mover', way: 'swing', look: 'ladybird', u: 18.2, lat: 0, reach: 5.6, period: 6, r: 2.2, tall: 3, soft: true, push: 0.4 },
    { kind: 'last', name: 'sunset' },
  ],
  pickups: [{ u: 1.2, lat: -4 }, { u: 7.2, lat: 4 }, { u: 11.4, lat: -4 }, { u: 16.8, lat: 9 }, { route: 0, at: 0.55 }, { route: 1, at: 0.6 }, { route: 0, at: 0.3, kind: 'shield' }, { route: 1, at: 0.32, kind: 'rocket' }],
  boosts: [{ u: 0.6, lat: 5 }, { u: 4.2, lat: -5 }],
  smash: [
    { u: 1.4, kind: 'cherries', lat: 8, n: 3, gap: 5 }, { u: 4.1, kind: 'crisps', lat: 8, n: 3, gap: 5 }, { u: 9.4, kind: 'cherries', lat: -8, n: 3, gap: 5 }, { u: 11.4, kind: 'crisps', lat: 8, n: 3, gap: 5 }, { u: 14.7, kind: 'daisies', lat: -14, n: 3, gap: 6 }, { u: 16.2, kind: 'daisies', lat: 13, n: 3, gap: 6 }, { u: 18.8, kind: 'cherries', lat: 8, n: 3, gap: 5 },
    { route: 0, at: 0.7, kind: 'crisps', lat: 2.6 }, { route: 1, at: 0.75, kind: 'cherries', lat: -2.6 },
  ],
  herds: [{ u: 4.8, kind: 'ant', n: 9, spread: 6 }, { u: 12.6, kind: 'ant', n: 9, spread: 6 }],
  things: [
    { kind: 'hamper', x: -6, z: 146, w: 74, d: 40, h: 26 }, { kind: 'melon', x: 78, z: -16, r: 17, h: 18 }, { kind: 'plate', x: -26, z: 24, r: 20, h: 5 }, { kind: 'flask', x: 164, z: -60, r: 9, h: 36 }, { kind: 'cake', x: 56, z: 96, r: 18, h: 18 }, { kind: 'cups', x: -126, z: -150, r: 12, h: 20 },
  ],
  arrows: { darkBelow: -90 }, // the hints across open ground, see hints.js
  trail: { c: [0.2, 0.33, 0.07], a: 0.55, w: 8 }, // a mown path, see hints.js
  calm: 0.5, // how far the colours soften away from the road, see calm.js
  crowds: [{ u: 0.4, side: 1, n: 22, spread: 11 }, { u: 5.6, side: 1, n: 20, spread: 9 }, { u: 9.4, side: 1, n: 18, spread: 8 }, { u: 18.4, side: -1, n: 20, spread: 9 }],
};
