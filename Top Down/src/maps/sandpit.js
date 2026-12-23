// Sandpit. x = east, z = south (towards the camera). One of the four warm-up tracks: a figure of eight in orange toy track on pale sand.
// Up the screen under the big jump, round the sandcastle, over your own road, then across the raked sand. Same format as pool.js.
export default {
  id: 'sandpit',
  name: 'Sandpit',
  laps: 3,
  calmTalk: true, // the announcer calls out fewer crashes
  clean: true, dry: true, fall: -24, bits: { pies: 'sand', shells: 'shell', flags: 'paper' },
  points: [
    [168, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'dirt', bridge: false, drop: false }],
    [130, 106, 0],
    [82, 62, 0],
    [30, 14, 0],
    [-20, -34, 0],
    [-66, -86, 0],
    [-88, -146, 0],
    [-62, -204, 0, { mark: 'arrow' }],
    [0, -230, 0],
    [66, -216, 0],
    [104, -166, 0],
    [98, -108, 3],
    [62, -52, 11, { jump: true, spring: true, pace: 50 }], // over your own road
    [-6, 26, 9],
    [-54, 68, 1],
    [-116, 82, 0],
    [-160, 122, 0],
    [-154, 184, 0],
    [-104, 222, 0],
    [-44, 236, 0, { wild: 42, surf: 'sand' }], // over the raked sand
    [16, 240, 0],
    [76, 240, 0, { wild: false, surf: 'tarmac' }],
    [136, 232, 0],
    [172, 200, 0],
  ],
  ground: [{ box: [-230, -300, 210, 320], y: -0.4 }],
  solids: [
    { kind: 'ball', x: 14, z: 250, r: 8, h: 16, kick: 15 },
  ],
  covers: [],
  routes: [
    { name: 'Spade bridge', from: 5.6, to: 10.4, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'wood', look: 'spade', bridge: true, ai: 0.25, points: [[-34, -136, 2.4], [10, -164, 3.4, { drop: 'left' }], [56, -164, 2.4, { drop: false }]] },
    { name: 'Lolly stick lane', from: 14.3, to: 18.5, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'wood', look: 'stick', ai: 0.25, points: [[-94, 114, 0.6], [-104, 152, 0.6], [-84, 190, 0.6]] },
  ],
  hazards: [
    { kind: 'mover', way: 'swing', look: 'crab', u: 8.4, lat: 0, reach: 5.6, period: 6, r: 2.2, tall: 3, soft: true, push: 0.4 },
    { kind: 'mover', way: 'swing', look: 'crab', u: 16.6, lat: 0, reach: 5.6, period: 6, r: 2.2, tall: 3, soft: true, push: 0.4, at: 2 },
    { kind: 'last', name: 'tide' },
  ],
  pickups: [{ u: 1.0, lat: -4 }, { u: 5.0, lat: 4 }, { u: 10.6, lat: -4 }, { u: 17.4, lat: 4 }, { route: 0, at: 0.6 }, { route: 1, at: 0.62 }, { route: 0, at: 0.35, kind: 'rocket' }, { route: 1, at: 0.36, kind: 'shield' }],
  boosts: [{ u: 0.7, lat: 5 }, { u: 4.4, lat: -5 }],
  smash: [
    { u: 1.4, kind: 'pies', lat: 8, n: 3, gap: 5 }, { u: 5.2, kind: 'shells', lat: -8, n: 3, gap: 5 }, { u: 7.8, kind: 'pies', lat: -8, n: 3, gap: 5 }, { u: 10.8, kind: 'flags', lat: -8, n: 3, gap: 5 }, { u: 15.6, kind: 'shells', lat: 8, n: 3, gap: 5 }, { u: 19.6, kind: 'pies', lat: 13, n: 3, gap: 6 }, { u: 22.4, kind: 'shells', lat: -8, n: 3, gap: 5 },
    { route: 0, at: 0.78, kind: 'pies', lat: 2.6 }, { route: 1, at: 0.8, kind: 'shells', lat: -2.6 },
  ],
  herds: [{ u: 6.6, kind: 'duckling', n: 7, spread: 6 }, { u: 21.8, kind: 'duckling', n: 7, spread: 6 }],
  things: [
    { kind: 'castle', x: 14, z: -106, w: 40, d: 34, h: 26 }, { kind: 'bucket', x: 130, z: -10, r: 18, h: 30 }, { kind: 'digger', x: 40, z: 150, w: 60, d: 36, h: 26, turn: 0.3 }, { kind: 'can', x: -112, z: -14, r: 16, h: 24 }, { kind: 'rake', x: -176, z: -120, w: 20, d: 90, h: 6 }, { kind: 'moulds', x: 160, z: -150, r: 14, h: 10 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  trail: { c: [0.2, 0.11, 0.045], a: 0.5, w: 8 }, // a wet path, see hints.js
  calm: 0.4, // how far the colours soften away from the road, see calm.js
  crowds: [{ u: 0.4, side: 1, n: 22, spread: 11 }, { u: 7.0, side: -1, n: 20, spread: 9 }, { u: 16.4, side: 1, n: 18, spread: 8 }, { u: 22.0, side: -1, n: 20, spread: 10 }],
};
