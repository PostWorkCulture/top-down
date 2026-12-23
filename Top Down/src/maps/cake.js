// Birthday cake. x = east, z = south (towards the camera). The table is y = 0 and the children's table is a step down.
// Up the right through the cake box, over the top, down through a swiss roll, up on to the bottom layer of the cake and round
// it, up a ramp on to the icing among the candles, and a party popper fires you off the top on to the children's table.
// Somebody is eating the cake: two slices of the road are lifted out on the second lap and another on the last (see Slice in
// hazards.js). Same format as pool.js.
const LOW = -14.5, TIER = 12, TOP = 28, BEAT = 2.4;
const CANDLES = [[-30, -53], [-52, -65], [-31, -27], [-55, -18], [-18, 4], [-40, 17]];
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
    [-126, -158, 0, { jump: true, spring: true }], // a marshmallow throws you up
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
    [-18, 34, TOP + 1.6, { jump: true, spring: true, pace: 40, surf: 'tarmac' }], // the party popper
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
    { kind: 'jelly', x: 4, z: 199, r: 10, h: 12, kick: 24, k: 0 }, { kind: 'jelly', x: 58, z: 212, r: 8.5, h: 11, kick: 22, k: 1 }, { kind: 'cup', x: -34, z: 200, r: 6, h: 15, k: 0 }, { kind: 'cup', x: 18, z: 250, r: 6, h: 15, k: 1 }, { kind: 'hat', x: 38, z: 178, r: 8, h: 19, k: 0 },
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
    { kind: 'press', look: 'blower', u: 6.4, lat: -5.2, w: 4.6, l: 1.5, period: 3.4, phase: 1.7, fall: 0.22, down: 0.55, lift: 0.5 },
    { kind: 'drum', look: 'whoopee', x: -14, z: 232, r: 7.5, up: 12 },
    { kind: 'last', name: 'blow' }, // the last lap: somebody blows out the candles
  ],
  pickups: [{ u: 2.75, lat: -5 }, { u: 6.9, lat: 4 }, { u: 10.45, lat: 4 }, { u: 15.7, lat: 4 }, { u: 23.1, lat: -15 }, { route: 0, at: 0.8 }, { route: 1, at: 0.84 }, { route: 0, at: 0.24, kind: 'rocket' }, { route: 1, at: 0.25, kind: 'shield' }],
  boosts: [{ u: 0.7, lat: -5 }, { u: 13.35, lat: 5 }],
  smash: [
    { u: 1.0, kind: 'cupcakes', lat: 8, n: 2, gap: 6 }, { u: 3.4, kind: 'dolly', lat: 8, n: 3, gap: 5 }, { u: 9.9, kind: 'dolly', lat: 8, n: 3, gap: 5 },
    { u: 11.9, kind: 'cupcakes', lat: 8, n: 2, gap: 6 }, { u: 15.2, kind: 'dolly', lat: 8, n: 3, gap: 5 }, { u: 22.7, kind: 'partycups', lat: 18, n: 3, gap: 6 }, { u: 23.7, kind: 'dolly', lat: -14, n: 3, gap: 6 }, { u: 24.5, kind: 'cupcakes', lat: 12, n: 2, gap: 6 }, { u: 26.7, kind: 'partycups', lat: -8, n: 2, gap: 6 },
    { route: 0, at: 0.48, kind: 'dolly', lat: -2.6 }, { route: 1, at: 0.64, kind: 'cupcakes', lat: -2.6 },
  ],
  herds: [{ u: 3.8, kind: 'mouse', n: 7, spread: 6 }, { u: 10.2, kind: 'mouse', n: 7, spread: 6 }, { u: 23.4, kind: 'mouse', n: 9, spread: 15 }],
  things: [
    { kind: 'jug', x: 140, z: -6, r: 13, h: 32 }, { kind: 'plates', x: -168, z: 68, r: 19, h: 11 }, { kind: 'gifts', x: -168, z: -206, w: 40, d: 34, h: 24, seed: 3 }, { kind: 'icecream', x: 142, z: 66, r: 16, h: 16 }, { kind: 'bottle', x: 198, z: -196, r: 9, h: 40 }, { kind: 'partyhat', x: 140, z: -68, r: 9, h: 21 }, { kind: 'card', x: 26, z: -233, w: 34, d: 4, h: 26 }, { kind: 'cups', x: -178, z: 8, r: 9, h: 18 },
    { kind: 'crisps', x: -112, z: 176, y: LOW, r: 26, h: 12 }, { kind: 'bigjelly', x: -106, z: 262, y: LOW, r: 22, h: 22 }, { kind: 'sandwiches', x: 92, z: 290, y: LOW, r: 20, h: 13 }, { kind: 'partyhat', x: 104, z: 184, y: LOW, r: 10, h: 24 },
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
