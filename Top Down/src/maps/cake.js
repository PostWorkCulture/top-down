// Birthday cake. x = east, z = south (towards the camera). The table is y = 0 and the children's table is a step down.
// Up the right through the cake box, over the top, down through a swiss roll, up on to the bottom layer of the cake and round
// it, up a ramp on to the icing among the candles, and off the top on to the children's table.
// Somebody is eating the cake: two slices of the road are lifted out on the second lap and another on the last (see Slice in
// hazards.js). Same format as pool.js.
const LOW = -14.5, TIER = 12, TOP = 28, BEAT = 2.4;
const CANDLES = [[-21, -55], [-58, -72], [-20, -33], [-66, -14], [-7, -3], [-53, 25]];
export default {
  id: 'cake',
  name: 'Birthday cake',
  laps: 3,
  clean: true, dry: true, fall: -44, bits: { cupcakes: 'crumb', dolly: 'star1', partycups: 'paper0' },
  points: [
    [180, 140, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [180, 72, 0],
    [182, -6, 0],
    [180, -98, 0],
    [150, -192, 0],
    [92, -207, 0, { jump: true }], // over the cupcakes, candles lit
    [40, -213, 0, { mark: 'arrow' }],
    [-40, -206, 0],
    [-126, -158, 0, { jump: true }], // a hop at the edge of the sponge
    [-154, -90, TIER],
    [-146, -20, TIER],
    [-114, 38, TIER],
    [-58, 78, TIER],
    [6, 88, TIER],
    [68, 66, TIER],
    [100, 14, 14],
    [92, -46, 19],
    [48, -88, 25],
    [-14, -86, TOP + 1, { surf: 'icing' }],
    [-46, -46, TOP],
    [-34, 0, TOP],
    [-18, 34, TOP + 1.6, { jump: true, gap: 68, surf: 'tarmac' }], // straight off the top of the cake
    [-8, 136, LOW, { wild: 44 }], // the children's table
    [6, 188, LOW],
    [44, 232, LOW],
    [100, 246, LOW + 0.4, { wild: false }],
    [150, 230, -8.4],
    [178, 191, 0.2],
  ],
  ground: [
    { dish: true, x: -28, z: -28, r: 60, flat: 51, floor: TOP, rim: TOP + 1.6 }, // the top of the cake
    { box: [-196, -238, 222, 117], y: -0.4 },
    { box: [-126, -130, 118, 114], round: [-4, -8, 122], y: TIER - 0.6 }, // the bottom layer
    { box: [150, 116, 222, 184], y: -0.4 },
    { box: [-170, 112, 150, 316], y: LOW },
  ],
  solids: [
    // Candles in the icing, in pairs either side of the way through
    ...CANDLES.map(([x, z], k) => ({ kind: 'candle', x, z, r: 2.6, h: 13, k: k >> 1 })),
    // On the children's table: wobbling jellies that bounce you, paper cups and a hat
    { kind: 'jelly', x: 60, z: 208, r: 8.5, h: 11, kick: 22, k: 1 }, { kind: 'cup', x: -34, z: 200, r: 6, h: 15, k: 0 }, { kind: 'cup', x: 18, z: 250, r: 6, h: 15, k: 1 }, { kind: 'hat', x: 38, z: 178, r: 8, h: 19, k: 0 },
  ],
  covers: [{ kind: 'cakebox', u: [1.5, 2.4], open: true }],
  routes: [
    { name: 'Candle row', from: 2.6, to: 7.62, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'wafer', ai: 0.25, points: [[148, -108, 1.4], [92, -140, 3.6, { drop: 'right', bridge: true }], [20, -152, 3.6], [-34, -172, 1.6, { drop: false, bridge: false }]] },
    { name: 'Jam layer', from: 11.24, to: 16.51, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', ai: 0.25, points: [[-48.2, 42.8, TIER], [29.5, 34.9, TIER], [60.6, 15.3, 13]] },
  ],
  spills: [{ surf: 'syrup', look: 'jam', x: -9, z: 35.6, rx: 7, rz: 3.4, seed: 1 }, { surf: 'syrup', look: 'jam', x: 40.6, z: 36.1, rx: 7, rz: 3.4, seed: 4 }, { surf: 'syrup', look: 'jam', x: 63.7, z: -5.1, rx: 3.4, rz: 7, seed: 7 }],
  hazards: [
    { kind: 'slice', look: 'slice', u: 12.65, left: 2 },
    { kind: 'slice', look: 'slice', u: 17.28, left: 2 },
    { kind: 'slice', look: 'slice', u: 14.4, left: 1 },
    { kind: 'press', look: 'flare', route: 0, at: 0.36, lat: 2.5, w: 2, l: 3.4, period: BEAT, fall: 0.16, down: 0.55, lift: 0.3 },
    { kind: 'press', look: 'flare', route: 0, at: 0.6, lat: 2.5, w: 2, l: 3.4, period: BEAT, phase: BEAT / 2, fall: 0.16, down: 0.55, lift: 0.3 },
    { kind: 'press', look: 'blower', u: 3.4, lat: 5.2, w: 4.6, l: 1.5, period: 3.4, fall: 0.22, down: 0.55, lift: 0.5 },
    { kind: 'last', name: 'blow' }, // the last lap: somebody blows out the candles
  ],
  lumps: [[6.76, 3, 16, 1], [9.27, 6, 16, 1], [15.25, 3, 16, 1]], // rows of bumps: where, how many, how far apart, how high. Each has a pace that suits it (see track.js)
  rises: [[3.1, 4.1, 4.5]], // long hills: from, to, how high
  wide: [[9.5, 10.85, 3.3]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.75, lat: -5 }, { u: 6.9, lat: 4 }, { u: 10.45, lat: 4 }, { u: 15.7, lat: 4 }, { u: 23.1, lat: -15 }, { route: 0, at: 0.8 }, { route: 1, at: 0.84 }, { route: 0, at: 0.24 }, { route: 1, at: 0.25 }],
  boosts: [{ u: 0.7, lat: -5 }, { u: 13.35, lat: 5 }],
  smash: [
    { u: 3.4, kind: 'dolly', lat: 8, n: 2, gap: 5 }, { u: 11.9, kind: 'cupcakes', lat: 8, n: 2, gap: 6 }, { u: 22.7, kind: 'partycups', lat: 18, n: 2, gap: 6 }, { u: 26.7, kind: 'partycups', lat: -8, n: 2, gap: 6 },
    { route: 0, at: 0.48, kind: 'dolly', lat: -2.6 }, { route: 1, at: 0.64, kind: 'cupcakes', lat: -2.6 },
  ],
  herds: [{ u: 10.2, kind: 'mouse', n: 5, spread: 7 }],
  things: [
    { kind: 'jug', x: 140, z: -6, r: 13, h: 32 }, { kind: 'plates', x: -168, z: 68, r: 19, h: 11 }, { kind: 'gifts', x: -168, z: -206, w: 40, d: 34, h: 24, seed: 3 }, { kind: 'icecream', x: 142, z: 66, r: 16, h: 16 }, 
    { kind: 'bigjelly', x: -106, z: 262, y: LOW, r: 22, h: 22 }, { kind: 'sandwiches', x: 92, z: 290, y: LOW, r: 20, h: 13 }, { kind: 'partyhat', x: 104, z: 184, y: LOW, r: 10, h: 24 },
  ],
  arrows: { darkBelow: 20 }, // the hints across open ground, see hints.js
  calm: 0.6, // how far the colours soften away from the road, see calm.js
  trail: { above: 20, c: [0.075, 0.022, 0.012], a: 0.92, w: 6.4 }, // chocolate sauce across the top of the cake, see hints.js
  crowds: [
    { u: 0.4, side: 1, n: 24, spread: 11 },
    { u: 4.3, side: 1, n: 22, spread: 9 },
    { u: 6.8, side: 1, n: 22, spread: 9 },
    { u: 10.6, side: 1, n: 20, spread: 8 },
    { u: 13.7, side: 1, n: 20, spread: 9 },
    { u: 15.4, side: 1, n: 20, spread: 9 },
    { u: 27.2, side: 1, n: 22, spread: 8 },
  ],
};
