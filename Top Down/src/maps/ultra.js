// Ultra. x = east, z = south (towards the camera). One world split down the middle: everything west of `split` is white with a black road,
// everything east of it is black with a white road, and on the last lap the two change places. Nothing but road, ground and light.
// A figure of eight taken flat out: up the long straight, round a banked bend, down through the bends and under your own road into the dark half,
// off the edge across the plaza, up the second straight, over the top at height, and a leap back over the road you came in on.
export default {
  id: 'ultra',
  name: 'Ultra',
  laps: 3,
  clean: true, dry: true, fall: -24, table: [-160, -520, 860, 420], split: 304,
  points: [
    [40, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [40, 80, 0],
    [40, 0, 0],
    [40, -80, 0],
    [40, -160, 0],
    [42, -232, 0], // the first banked bend
    [68, -298, 0],
    [128, -330, 0],
    [186, -304, 0],
    [208, -244, 0],
    [194, -190, 0, { mark: 'arrow' }], // the road swings out and back, the needle goes straight on
    [150, -156, 0],
    [136, -106, 0],
    [168, -64, 0],
    [232, -52, 0],
    [304, -44, 0], // under your own road, and into the dark
    [364, -16, 0],
    [421, 34, 0, { jump: true, gap: 70 }], // off the edge and down on to the plaza
    [466, 74, 0, { wild: 40 }],
    [516, 114, 0],
    [566, 136, 0],
    [614, 126, 0],
    [644, 86, 0],
    [650, 34, 0, { wild: false }],
    [650, -30, 0],
    [650, -88, 0, { jump: true, gap: 38 }], // straight up the second straight
    [650, -148, 0],
    [650, -196, 0],
    [646, -254, 0], // the second banked bend
    [614, -310, 0],
    [556, -332, 0],
    [498, -308, 0],
    [462, -260, 0],
    [424, -206, 0],
    [384, -152, 0, { bridge: true }],
    [336, -89.7, 0, { jump: true, gap: 56 }], // the leap back into the white, over the road you came in on
    [272, 1.7, 0, { bridge: false }],
    [246, 40, 0],
    [230, 84, 0],
    [232, 130, 0],
    [212, 176, 0],
    [168, 198, 0],
    [122, 224, 0],
    [76, 226, 0],
    [46, 194, 0],
  ],
  ground: [],
  solids: [ // three plain blocks on the plaza, all well clear of the middle
    { kind: 'block', x: 500, z: 128, r: 6, h: 11, turn: 0.4 }, { kind: 'block', x: 588, z: 166, r: 6, h: 11, turn: -0.3 }, { kind: 'block', x: 604, z: 104, r: 6, h: 9, turn: 0.2 },
  ],
  routes: [
    { name: 'The needle', from: 9.4, to: 14.3, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'beam', bridge: true, ai: 0.25, points: [[212, -188, 0, { drop: 'both' }], [205, -140, 0], [208, -98, 0, { drop: 'left' }]] },
    { name: 'The beam', from: 16.2, to: 24.25, retry: true, width: 4.6, surf: 'tarmac', edge: 'wall', drop: 'right', land: 'cloth', look: 'beam', bridge: true, ai: 0.25, points: [[438, 21, 0], [488, 41, 0], [534, 50, 0, { jump: true }], [586, 44, 0], [626, 15, 0]] },
  ],
  camber: [[5.18, 8.78, -0.42], [10.66, 13.27, 0.42], [26.99, 30.88, 0.42], [41.29, 43.97, -0.42]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  heights: [[0.66, 0], [1.7, 15], [1.78, 15], [2.7, 2], [4.88, 2], [6.43, 16], [6.88, 16], [8.37, 4], [8.56, 4], [10.03, 12], [10.18, 12], [11.62, 3], [11.85, 3], [13.43, 13], [13.65, 13], [14.81, 0], [15.19, 0], [16.53, 12], [17, 12], [18.04, 0], [23.2, 0], [24.71, 11], [25.17, 11], [25.82, 5], [26.07, 5], [28.38, 22], [29.32, 22], [30.58, 14], [30.7, 14], [32.13, 24], [32.25, 24], [33.34, 16], [33.43, 16], [34.46, 24], [35.25, 24], [35.76, 6], [35.96, 6], [37.17, 0], [37.31, 0], [39.03, 12], [39.15, 12], [40.59, 2], [40.71, 2], [41.92, 9], [42.01, 9], [43.83, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[2.8, ['double', 'table'], 0.9]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  wide: [[0.78, 2.7, 4.5], [31.3, 33.85, 3.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.55, lat: -5 }, { u: 9.0, lat: 4 }, { u: 32.7, lat: 5 }, { u: 38.6, lat: -4 }, { route: 0, at: 0.4 }, { route: 0, at: 0.66 }, { route: 1, at: 0.26 }, { route: 1, at: 0.72 }],
  boosts: [{ u: 0.55, lat: 5 }, { u: 26.3, lat: -5 }, { route: 0, at: 0.3, lat: -2.3 }],
  mounds: [], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0xe4e4e2, 0xa9acb2], g: 'none', r: 0.5 }, // what the jumps on open ground are made of (see mounds.js)
  smash: [
    { u: 9.2, kind: 'dominoes', lat: 9, n: 2, gap: 5 }, { u: 15.9, kind: 'dice', lat: -9, n: 2, gap: 5 }, { u: 26.4, kind: 'dominoes', lat: 9, n: 2, gap: 5 }, { u: 40.8, kind: 'dice', lat: -9, n: 2, gap: 5 },
    { route: 0, at: 0.82, kind: 'dominoes', lat: 2.4 }, { route: 1, at: 0.85, kind: 'dice', lat: -2.4 },
  ],
  herds: [],
  hazards: [{ kind: 'last', name: 'swap' }], // the last lap: black and white change places
  // Wide steps beside the road. lean: which way the upper ones are set
  things: [
    { kind: 'steps', x: -48, z: -120, r: 44, h: 13, lean: -1 }, { kind: 'steps', x: 118, z: -232, r: 36, h: 10 }, { kind: 'steps', x: 104, z: 66, r: 42, h: 12 }, { kind: 'steps', x: 306, z: 150, r: 50, h: 15 },
    { kind: 'steps', x: 556, z: -214, r: 58, h: 18, lean: -1 }, { kind: 'steps', x: 742, z: -110, r: 58, h: 16 }, { kind: 'steps', x: 740, z: 96, r: 40, h: 12 }, { kind: 'steps', x: 436, z: 190, r: 50, h: 13, lean: -1 },
  ],
  calm: -1, // off: two colours are calm enough, and blending them would smudge the edges
  crowds: [{ u: 0.4, side: 1, n: 16, spread: 11 }, { u: 9.0, side: -1, n: 12, spread: 8 }, { u: 26.6, side: 1, n: 14, spread: 9 }, { u: 38.8, side: 1, n: 12, spread: 8 }],
};
