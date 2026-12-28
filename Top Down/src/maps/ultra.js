// Ultra. x = east, z = south (towards the camera). One world split down the middle: everything west of `split` is white with a black road,
// everything east of it is black with a white road, and on the last lap the two change places. Nothing but road, ground and light.
// A figure of eight taken flat out: up the long straight, round a banked bend, down through the bends and under your own road into the dark half,
// off the edge across the plaza, up the second straight, over the top at height, and a leap back over the road you came in on.
export default {
  id: 'ultra',
  name: 'Ultra',
  laps: 3,
  dirt: { even: true }, // black earth and white earth: see dirt.js, and scenes/ultra-road.js for the colours
  earth: { dust: [0.36, 0.365, 0.37], mark: [0.16, 0.162, 0.166] }, // a grey that shows on both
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
    [466, 74, 0, { wild: 44 }],
    [512, 97, 0],
    [560, 105, 0],
    [604, 97, 0],
    [637, 71, 0],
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
  solids: [ // one plain block on the plaza: left of it is short and tight, right of it is longer and has the arrows
    { kind: 'block', x: 577, z: 88.5, r: 7.5, w: 13.1, d: 13.1, square: true, h: 12, turn: 0.3, round: true }, // w, d: r * 1.75, as scenes/ultra.js draws them. square: see press in wild.js
  ],
  routes: [
    { name: 'The needle', veil: { kind: 'light' }, from: 9.17, to: 14.69, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'beam', bridge: true, ai: 0.25, points: [[208.2, -202.8, 0], [193.2, -137.2, 0, { drop: 'both' }], [206.5, -94.4, 0, { drop: false }]] },
    { name: 'The beam', veil: { kind: 'light' }, from: 16.2, to: 24.25, retry: true, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'beam', bridge: true, ai: 0.25, points: [[438, 21, 0, { drop: 'right' }], [488, 41, 0], [534, 50, 0, { jump: true }], [586, 44, 0, { drop: false }], [626, 15, 0]] },
  ],
  camber: [[5.25, 7.41, -0.42], [10.54, 12.11, 0.42], [14.65, 16.25, -0.35], [27.19, 28.55, 0.35], [30.31, 31.65, 0.37]], // road that leans to one side: from, to, how much (above 0 the right side is high, below 0 the left)
  heights: [[0.05, 0], [0.97, 11.5], [2.42, 11.5], [4.88, 2], [6.43, 16], [6.88, 16], [8.37, 4], [8.56, 4], [10.03, 12], [10.18, 12], [11.62, 3], [11.85, 3], [13.43, 13], [13.65, 13], [14.81, 0], [15.19, 0], [16.53, 12], [17, 12], [18.04, 0], [23.2, 0], [24.71, 11], [25.17, 11], [25.82, 5], [26.07, 5], [28.38, 22], [29.32, 22], [30.58, 14], [30.7, 14], [32.03, 19.7], [33.77, 19.7], [34.46, 24], [35.25, 24], [35.76, 6], [35.96, 6], [37.17, 0], [37.31, 0], [38.11, 3.8], [40.04, 3.8], [40.33, 4.3], [42.38, 4.3], [43.83, 0]], // how the road rises and falls round the lap: where, how high (see lift in track.js)
  bmx: [[1.06, ['table'], 1.3], [2.8, ['double', 'table'], 0.9], [5.09, ['low', 'roll', 'roll', 'roll', 'roll'], 0.9], [7.53, ['table'], 1], [10.34, ['low', 'roll'], 0.9], [12.29, ['table'], 0.9], [14.42, ['roll', 'roll', 'low'], 1], [26.68, ['roll', 'roll', 'low'], 0.9], [28.64, ['table'], 1], [30.26, ['roll', 'roll', 'roll', 'roll'], 0.9], [32.14, ['table'], 1.3], [34.31, ['low'], 1], [37.42, ['table', 'table', 'table'], 0.8], [41.91, ['table'], 0.75]], // rows of BMX jumps: where, which ones, how big (see bmx.js)
  wide: [[0.78, 2.7, 4.5], [31.3, 33.85, 3.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.55, lat: -5 }, { u: 9.0, lat: 4 }, { u: 20.4, lat: -30 }, { u: 32.3, lat: 5 }, { u: 38.73, lat: -4 }, { route: 0, at: 0.83 }, { route: 0, at: 0.47 }, { route: 1, at: 0.42 }, { route: 1, at: 0.88 }],
  boosts: [{ u: 0.55 }, { u: 20, lat: 9 }, { u: 36.47 }, { route: 0, at: 0.74 }, { route: 1, at: 0.31 }, { route: 1, at: 0.74 }],
  mounds: [[602, 98, -0.67, 'table', 0.62]], // the same on open ground: x, z, which way they face, kind, how big
  moundLook: { c: [0xe4e4e2, 0xa9acb2], g: 'none', r: 0.5, paint: 0x74767a, strong: 1.9 }, // what the jumps on open ground are made of (see mounds.js). paint: a grey that shows on the white road and on the black one, as the two change places
  smash: [], herds: [], crowds: [], things: [], // nothing beside the road but the steps in the ground, which are worked out from the road itself (scenes/ultra-steps.js)
  hazards: [{ kind: 'last', name: 'swap' }], // the last lap: black and white change places
  calm: -1, // off: two colours are calm enough, and blending them would smudge the edges
};
