// Layouts for maps 12 to 15, in the same format as Top Down's src/maps: [x, z, y, options].
// x = east, z = south (towards the camera), so "up the screen" is -z. The main stage is at
// y = 0 and the floor below it is lower. Scenery, surfaces, hazards, pickups and what makes
// each map special come with the build. The plan is in MAPS-NEXT.md, which builds them in
// this order: xmas, cake, maze, lab.
//   covers: stretches you drive through   wilds: names for the stretches with no road
//   things: rough places for landmarks    floor, stage, road: colours for the picture
export const LAYOUTS = [
  {
    id: 'xmas', name: 'Under the Christmas tree', laps: 3, floor: '#7a2230', stage: '#a8323c', road: '#23262e',
    dry: true, fall: -44,
    points: [[126, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }], [126, 90, 0], [128, 20, 0], [118, -52, 0], [132, -122, 0], [112, -186, 0], [56, -214, 0], [2, -192, 0], [-16, -136, 0], [2, -78, 0], [-20, -22, 0], [-74, -14, 0], [-104, -62, 0], [-102, -124, 0], [-122, -182, 0], [-172, -206, 0, { wild: 40 }], [-216, -170, 0], [-226, -108, 0, { wild: false }], [-210, -46, 0], [-216, 14, 0], [-214, 66, 1, { jump: true }], [-206, 112, -15, { wild: 46 }], [-176, 172, -15], [-116, 206, -15], [-50, 200, -15, { wild: false }], [14, 212, -9], [78, 218, -2], [116, 194, 0]],
    routes: [{ name: 'Train line', from: 2.9, to: 8.1, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'grass', ai: 0.25, points: [[96, -96, 1], [66, -132, 2], [32, -146, 1]] }, { name: 'Ribbon run', from: 12.2, to: 17.7, width: 4.6, surf: 'tarmac', edge: 'drop', bridge: true, land: 'grass', ai: 0.25, points: [[-128, -112, 2], [-164, -140, 3], [-200, -114, 2]] }],
    ground: [{ box: [-262, -252, 172, 72], y: -0.4 }, { box: [52, 72, 172, 194], y: -0.4 }, { box: [-310, 30, 230, 330], y: -15 }],
    covers: [{ kind: 'big-present', name: 'Big present', u: [1.4, 2.3] }, { kind: 'stocking', name: 'Stocking', u: [11.9, 12.8] }, { kind: 'cracker', name: 'Cracker', u: [25.2, 26] }], wilds: ['Cotton-wool village', 'Hearth rug'],
    things: [{ c: [-50, -96], r: 34, t: 'The tree' }, { c: [66, -60], r: 26, t: 'Snow globe' }, { b: [40, 90, 90, 60], t: 'Presents' }, { b: [-90, 128, 80, 44], t: 'Sleeping dog', low: true }],
  },
  {
    id: 'cake', name: 'Birthday cake', laps: 3, floor: '#8fc7d8', stage: '#fff4ea', road: '#4a2c3a',
    dry: true, fall: -44,
    points: [[180, 140, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }], [180, 80, 0], [182, 10, 0], [178, -62, 0], [156, -140, 0], [100, -192, 0], [18, -212, 0], [-66, -198, 0], [-130, -150, 0], [-154, -84, 2], [-144, -22, 6], [-112, 36, 8], [-58, 76, 8], [6, 86, 8], [66, 64, 9], [98, 12, 13], [90, -48, 18], [42, -86, 23], [-18, -80, 26, { wild: 34 }], [-46, -34, 26], [-28, 14, 26], [2, 50, 27, { wild: false, jump: true, spring: 1.6 }], [20, 116, 2], [22, 160, -4], [18, 200, -14, { wild: 44 }], [44, 250, -14], [100, 266, -14], [150, 240, -8, { wild: false }], [176, 196, -1]],
    routes: [{ name: 'Candle row', from: 3.4, to: 8.0, width: 4.6, surf: 'tarmac', edge: 'wall', bridge: true, land: 'grass', ai: 0.25, points: [[132, -96, 1], [74, -140, 2], [4, -158, 2], [-66, -156, 1]] }, { name: 'Jam tunnel', from: 11.6, to: 16.4, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'grass', ai: 0.25, points: [[-44, 46, 9], [4, 40, 10], [54, 14, 12]] }],
    ground: [{ box: [-190, -232, 222, 150], y: -0.4 }, { box: [150, 150, 222, 226], y: -0.4 }, { box: [-64, -118, 40, 60], y: 25.6 }, { box: [-250, 120, 260, 330], y: -14 }],
    covers: [{ kind: 'gift-box', name: 'Gift box', u: [1.5, 2.4] }, { kind: 'sponge', name: 'Sponge', u: [9.6, 10.5] }, { kind: 'party-bag', name: 'Party bag', u: [27.2, 28] }], wilds: ['Icing', 'Party table'],
    things: [{ c: [0, 0], r: 118, t: '', ring: '#f6b7cc' }, { c: [-4, -8], r: 66, t: '', ring: '#fbd9e4' }, { b: [-160, 170, 110, 70], t: 'Jelly', low: true }, { b: [-160, 84, 40, 50], t: 'Party hats' }],
  },
  {
    id: 'lab', name: 'Science lab', laps: 3, floor: '#9fb0b8', stage: '#eef4f2', road: '#27343b',
    dry: true, fall: -44,
    points: [[-150, 150, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }], [-150, 90, 0], [-150, 20, 0], [-158, -50, 0], [-148, -122, 0], [-106, -176, 0], [-44, -190, 0], [4, -156, 0], [6, -98, 0], [-22, -48, 0], [-16, 10, 0], [34, 30, 0], [76, -2, 0], [86, -64, 0], [84, -128, 0], [112, -186, 0], [168, -198, 0], [212, -158, 0, { wild: 38 }], [218, -96, 0], [196, -38, 0, { wild: false }], [204, 18, 0], [206, 66, 1, { jump: true }], [196, 112, -15, { wild: 46 }], [160, 166, -15], [98, 198, -15], [34, 196, -15, { wild: false }], [-30, 212, -9], [-94, 218, -2], [-136, 194, 0]],
    routes: [{ name: 'Pipette', from: 3.0, to: 8.6, width: 4.6, surf: 'tarmac', edge: 'wall', land: 'grass', ai: 0.25, points: [[-118, -98, 1], [-78, -120, 2], [-34, -110, 1]] }, { name: 'Test-tube rack', from: 13.0, to: 18.8, width: 4.6, surf: 'tarmac', edge: 'drop', bridge: true, land: 'grass', ai: 0.25, points: [[112, -112, 2], [150, -140, 3], [188, -112, 2]] }],
    ground: [{ box: [-194, -236, 256, 72], y: -0.4 }, { box: [-194, 72, -82, 228], y: -0.4 }, { box: [-250, 30, 300, 330], y: -15 }],
    covers: [{ kind: 'glass-flask', name: 'Glass flask', u: [1.4, 2.3] }, { kind: 'coiled-tube', name: 'Coiled tube', u: [13.1, 14.0] }, { kind: 'rubber-hose', name: 'Rubber hose', u: [26.1, 26.9] }], wilds: ['Petri dish', 'Lab floor'],
    things: [{ c: [-70, -40], r: 26, t: 'Microscope' }, { c: [40, -70], r: 18, t: 'Grow ray' }, { c: [-100, 60], r: 18, t: 'Shrink ray' }, { b: [60, 100, 90, 40], t: 'Mop bucket', low: true }],
  },
  {
    id: 'maze', name: 'Marble maze', laps: 3, floor: '#3f5f8f', stage: '#f2d9a2', road: '#2b3350',
    dry: true, fall: -44,
    points: [[0, 100, 0, { surf: 'tarmac', edge: 'wall', land: 'cloth', bridge: false, drop: false }], [0, 52, 0], [0, 0, 0], [0, -58, 0], [-2, -112, 0], [-32, -146, 0], [-92, -148, 0], [-126, -118, 0], [-128, -62, 0], [-102, -32, 0], [-68, -14, 0], [-52, 18, 0], [-64, 56, 0], [-98, 76, 0], [-136, 86, 0], [-160, 112, 0], [-164, 148, 1, { jump: true }], [-154, 190, -15, { wild: 42 }], [-104, 228, -15], [-28, 240, -15], [52, 236, -15, { wild: false }], [116, 214, -12], [146, 166, -4], [148, 100, 0], [148, 30, 0], [148, -44, 0], [147, -108, 0, { wild: 30 }], [136, -136, 0], [111, -148, 0], [86, -136, 0], [75, -108, 0, { wild: false }], [74, -72, 0], [74, -8, 0], [74, 60, 0], [74, 116, 0], [63, 143, 0], [37, 154, 0], [11, 143, 0], [0, 116, 0]],
    routes: [{ name: 'Over the wall', from: 7.5, to: 14.8, width: 4.6, surf: 'tarmac', edge: 'drop', bridge: true, land: 'grass', ai: 0.25, points: [[-134, -28, 2], [-144, 14, 4], [-156, 62, 2]] }, { name: 'Between the holes', from: 24.6, to: 31.8, width: 4.6, surf: 'tarmac', edge: 'drop', land: 'grass', ai: 0.25, points: [[136, -62, 0], [110, -88, 0], [86, -54, 0]] }],
    ground: [{ box: [-186, -178, 172, 154], y: -0.4 }, { box: [-30, 154, 90, 206], y: -0.4 }, { box: [-280, 110, 260, 330], y: -15 }],
    covers: [{ kind: 'maze-box', name: 'Maze box', u: [2.2, 3.1] }, { kind: 'marble-tin', name: 'Marble tin', u: [23.2, 24.1] }, { kind: 'marble-run', name: 'Marble run', u: [32.2, 33] }], wilds: ['Under the sofa', 'Marble tray'],
    things: [{ c: [-64, -88], r: 14, t: 'Hole', hole: true }, { c: [111, 96], r: 12, t: '', hole: true }, { c: [-98, 22], r: 12, t: '', hole: true }, { c: [37, -20], r: 11, t: '', hole: true }],
  },
];
