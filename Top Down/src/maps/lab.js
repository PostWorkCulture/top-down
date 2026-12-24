// Science lab. x = east, z = south (towards the camera). The bench is y = 0 and the lab floor is a step down.
// Up the left side past the glassware, over the top across spilt frost, down the middle by the centrifuge, up again through a coil
// of glass, a giant Petri dish of jelly, down the right, off the end of the bench, round the mop bucket and back up a rubber hose.
// Rays shine on the road: violet makes you tiny for a few seconds, green makes you huge (see size.js, and Ray in hazards.js). Same format as pool.js.
const LOW = -15, SPIN = Array.from({ length: 24 }, (_, k) => [48 + Math.cos((k / 24) * Math.PI * 2) * 33, -64 + Math.sin((k / 24) * Math.PI * 2) * 33]);
export default {
  id: 'lab',
  name: 'Science lab',
  laps: 3,
  clean: true, dry: true, fall: -24, bits: { beakers: 'drop', papers: 'paper0', dishes: 'shard' },
  points: [
    [-150, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }],
    [-150, 90, 0],
    [-150, 20, 0],
    [-158, -50, 0],
    [-148, -122, 0],
    [-106, -176, 0, { mark: 'arrow' }],
    [-44, -190, 0, { surf: 'frost' }],
    [2, -156, 0, { surf: 'tarmac', jump: true }], // over the acid
    [6, -99, 0],
    [-22, -48, 0, { surf: 'slime' }],
    [-16, 10, 0],
    [34, 30, 0, { surf: 'tarmac' }],
    [76, -2, 0],
    [86, -64, 0],
    [84, -128, 0],
    [112, -186, 0],
    [168, -198, 0],
    [212, -158, 0], // the Petri dish
    [219, -95, 0],
    [216, -64, 0, { jump: true }], // the jelly bounces you up on to the rack
    [206, 2, 14],
    [206, 66, 15, { jump: true }], // off the end of the bench
    [198, 122, -15, { wild: 46 }],
    [160, 166, LOW],
    [98, 198, LOW],
    [34, 196, LOW, { wild: false }],
    [-30, 212, -7.4],
    [-94, 218, 1.1],
    [-136, 194, 0],
  ],
  ground: [
    { dish: true, x: 214, z: -144, r: 46, flat: 33, floor: -1.6, rim: 0.4 },
    { box: [-194, -236, 256, 72], y: -0.4, holes: [[214, -144, 46]] }, // the bench
    { box: [-194, 72, -82, 228], y: -0.4 },
    { box: [-250, 30, 300, 330], y: LOW },
  ],
  solids: [
    // Blobs of jelly growing in the Petri dish
    { kind: 'blob', x: 231, z: -161, r: 4, h: 6, kick: 15, k: 1 }, { kind: 'blob', x: 238, z: -135, r: 5.5, h: 8, kick: 15, k: 2 }, 
    // On the lab floor. A huge car flattens the paper cups and the sponge
    { kind: 'sign', x: 168, z: 128, w: 13, d: 8, h: 15, turn: 0.5 }, { kind: 'cup', x: 157, z: 197, r: 5, h: 12, crush: true, k: 0 }, { kind: 'cup', x: 191, z: 172, r: 5, h: 12, crush: true, k: 2 }, { kind: 'sponge', x: 120, z: 219, w: 20, d: 12, h: 7, turn: 0.35, crush: true },
  ],
  covers: [{ kind: 'coil', u: [14.3, 15.2], open: true }],
  routes: [
    { name: 'Pipette', from: 3.95, to: 8.6, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'glass', ai: 0.25, points: [[-127.3, -144.9, 1], [-78.3, -140.2, 2], [-11.8, -115.6, 1]] },
    { name: 'Test-tube rack', from: 13.52, to: 20.38, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'cloth', look: 'rack', ai: 0.25, points: [[90.4, -141.7, 3, { drop: 'right', bridge: true }], [147.4, -163, 8, { drop: false, bridge: false }], [191, -99.8, 12], [182.8, -15.8, 13.6]] },
  ],
  hazards: [
    { kind: 'ray', look: 'ray', route: 0, at: 0.1, full: true, to: 'tiny' },
    { kind: 'ray', look: 'ray', u: 5.3, lat: 4.4, r: 4.2, to: 'huge' },
    { kind: 'ray', look: 'ray', u: 11.3, lat: -4.8, r: 4, to: 'tiny' }, { kind: 'ray', look: 'ray', u: 11.3, lat: 4.8, r: 4, to: 'huge' },
    { kind: 'mover', look: 'spinner', way: 'loop', r: 2.2, soft: true, push: 0.7, speed: 46, at: 0, path: SPIN }, { kind: 'mover', look: 'spinner', way: 'loop', r: 2.2, soft: true, push: 0.7, speed: 46, at: Math.PI * 33 / 46, path: SPIN },
    { kind: 'press', look: 'boil', u: 27.6, lat: 5, w: 4, l: 6, period: 4.4, phase: 2.2, warn: 1.3 },
    { kind: 'ooze', name: 'erupt', u: 0.4, secs: 3.5, surf: 'foam', at: [{ u: 2.75, lat: -4, rx: 15, rz: 5 }, { u: 11.9, lat: 4, rx: 14, rz: 5 }, { u: 27.35, lat: -3, rx: 17, rz: 6 }] },
  ],
  lumps: [[1.77, 6, 16, 1], [11.64, 5, 20, 1.6]], // rows of bumps: where, how many, how far apart, how high. Each has a pace that suits it (see track.js)
  rises: [[4.71, 6.21, 4.5], [9.37, 11.52, 6]], // long hills: from, to, how high
  wide: [[1, 3, 3.4], [25.6, 27, 4.5]], // where the road opens out for overtaking: from, to, how much wider each side
  pickups: [{ u: 2.75, lat: -5 }, { u: 12.6, lat: 5 }, { u: 20.35, lat: 5 }, { u: 24.0, lat: -13 }, { u: 27.3, lat: 4 }, { route: 0, at: 0.8 }, { route: 1, at: 0.8 }, { route: 0, at: 0.3 }, { route: 1, at: 0.28 }],
  boosts: [{ u: 0.7, lat: 5 }, { u: 25.6, lat: 5 }],
  smash: [
    { u: 5.7, kind: 'dishes', lat: -8, n: 2, gap: 4 }, { u: 12.1, kind: 'dishes', lat: 8, n: 2, gap: 4 }, { u: 17.9, kind: 'papers', lat: 17, n: 2, gap: 7 }, { u: 28, kind: 'beakers', lat: 8, n: 2, gap: 6 },
    { route: 0, at: 0.6, kind: 'dishes', lat: 2.6 }, { route: 1, at: 0.6, kind: 'beakers', lat: -2.6 },
  ],
  herds: [{ u: 12.0, kind: 'mouse', n: 5, spread: 7 }],
  things: [
    { kind: 'volcano', x: -110, z: 124, r: 20, h: 26 }, { kind: 'microscope', x: -72, z: -34, r: 24, h: 46 }, { kind: 'shrinker', x: -88, z: 34, r: 14, h: 26 }, { kind: 'flasks', x: 48, z: -200, r: 18, h: 30 }, 
    { kind: 'burner', x: 140, z: 26, r: 24, h: 40 }, { kind: 'stool', x: 262, z: 176, y: LOW, r: 24, h: 40 }, { kind: 'robotarm', x: -176, z: 250, y: LOW, r: 14, h: 22 },
  ],
  arrows: 'dark', // the hints across open ground, see hints.js
  calm: 0.5, // how far the colours soften away from the road, see calm.js
  crowds: [
    { u: 0.4, side: -1, n: 24, spread: 11 },
    { u: 4.7, side: -1, n: 24, spread: 10 },
    { u: 6.3, side: 1, n: 22, spread: 9 },
    { u: 10.6, side: 1, n: 22, spread: 9 },
    { u: 12.3, side: 1, n: 22, spread: 9 },
    { u: 15.4, side: -1, n: 22, spread: 9 },
    { u: 26.7, side: -1, n: 22, spread: 9 },
    { u: 27.6, side: 1, n: 24, spread: 10 },
  ],
};
