// Moon base. x = east, z = south, y = up. Grey dust, a black sky and a rocket on its pad. Past the rocket, up on to the rim of a great crater and three
// quarters of the way round it, then off the edge and down to the crater floor. Out through a gap in the wall, round the high side of a small crater
// like a bowl, over the rover road, and home past the domes.
// Small craters all over, the same ones every time. They keep off the road by themselves (see craters in terrain.js)
const dents = Array.from({ length: 46 }, (_, k) => { const a = (k * 0.7548777) % 1, b = (k * 0.5698403) % 1, r = 8 + ((k * 7) % 5) * 2.6; return { x: Math.round(-20 + a * 740), z: Math.round(-420 + b * 700), r, floor: -99, rim: r * 0.16, dip: r * 0.34 }; });
const pits = Array.from({ length: 90 }, (_, k) => { const a = ((k + 7) * 0.7548777) % 1, b = ((k + 7) * 0.5698403) % 1, r = 4 + ((k * 5) % 7) * 0.75; return { x: Math.round(20 + a * 700), z: Math.round(-380 + b * 610), r, floor: -99, rim: r * 0.2, dip: r * 0.42 }; });
export default {
  id: 'moon',
  name: 'Moon base',
  laps: 3, fall: -16, rough: 'dirt', // beside the road: dust, not grass (see verge.js)
  dirt: { c: [[0.056, 0.057, 0.063], [0.125, 0.127, 0.137]], pale: [0.2, 0.202, 0.215], blocks: [0xf0eee8, 0xe0561b], boards: 0x9a9ea8 }, // see dirt.js
  earth: { dust: [0.4, 0.4, 0.42], mark: [0.028, 0.028, 0.032] },
  points: [
    [650, 130, 5, { surf: 'tarmac', edge: 'wall', land: 'grass', bridge: false }],
    [652, 70, 5],
    [652, 10, 5],
    [656, -56, 5],
    [660, -126, 6], // round the rocket
    [614, -188, 8],
    [540, -190, 11],
    [486, -204, 16], // up on to the rim
    [472, -232, 23],
    [444, -284, 30],
    [398, -320, 37],
    [340, -338, 43],
    [280, -330, 48],
    [230, -298, 52],
    [202, -246, 55],
    [204, -188, 56],
    [240, -146, 57, { jump: true, gap: 66 }], // off the rim, down to the crater floor
    [326, -142, 6],
    [378, -128, 5],
    [400, -84, 5],
    [380, -32, 5], // out through the gap
    [330, 0, 6],
    [270, 4, 8],
    [212, -16, 11],
    [156, -40, 14],
    [98, -40, 17], // round the bowl
    [56, 0, 18],
    [58, 58, 17],
    [102, 94, 15],
    [160, 98, 14, { jump: true, gap: 50 }],
    [238, 96, 7],
    [296, 96, 5],
    [354, 108, 5],
    [398, 148, 5],
    [446, 186, 5],
    [504, 196, 5],
    [562, 200, 5],
    [614, 196, 5],
    [642, 168, 5],
  ],
  country: { inland: true, rise: 9, dry: true, under: 2, craters: [{ x: 700, z: -340, r: 60, floor: -8, rim: 8 }, { x: 560, z: -330, r: 34, floor: 6, rim: 5 }, { x: 130, z: -130, r: 30, floor: 4, rim: 5 }, { x: 116, z: -300, r: 52, floor: 2, rim: 8 }, { x: 550, z: 40, r: 44, floor: -5, rim: 6 }, { x: 468, z: 86, r: 22, floor: -2, rim: 4 }, { x: 300, z: 180, r: 26, floor: -3, rim: 4 }, { x: 150, z: 200, r: 48, floor: -6, rim: 7 }, { x: 520, z: -40, r: 24, floor: 0, rim: 4 }, { x: 740, z: 60, r: 36, floor: -4, rim: 5 }, { x: 560, z: 280, r: 40, floor: -5, rim: 6 }, ...dents, ...pits], sides: [[7.6, 15.8, -18, -16], [24.4, 28.6, -10, -8]],
    paint: { grass: [[0.12, 0.118, 0.118], [0.25, 0.247, 0.245], [0.2, 0.197, 0.197]], moss: [0.17, 0.168, 0.168], rock: [[0.06, 0.06, 0.063], [0.3, 0.297, 0.295]], dirt: [[0.19, 0.187, 0.186], [0.3, 0.296, 0.293], [0.36, 0.355, 0.35]], sand: [[0.2, 0.2, 0.2], [0.3, 0.3, 0.3]] } },
  ground: [
    { field: 'crater', path: [[296, -143, 6], [326, -142, 5.6], [374, -128, 5], [396, -84, 5], [382, -38, 5]], r: 47, surf: 'dirt', land: 'grass', wave: 0.3 },
  ],
  solids: [{ kind: 'lander', x: 412, z: -98, r: 8, h: 14, round: true }],
  hills: [],
  routes: [
    { name: 'Pipeline', veil: { kind: 'dust' }, look: 'log', tones: [0x9aa0aa, 0xe9e8e3], top: [0xb9bdc4, 0xd3d5d8], from: 23.43, to: 28.46, width: 4.4, surf: 'tarmac', edge: 'fence', land: 'grass', bridge: true, ai: 0.25, points: [[141.5, -25.5, 15], [93.9, 18.1, 17, { edge: 'drop' }], [96.6, 70.8, 16, { edge: 'fence' }]] },
    { name: 'Rover track', veil: { kind: 'dust', long: 30 }, look: 'path', tones: [0x8f8d88, 0x7d7b77, 0x9c9a94], from: 0.79, to: 6.96, width: 4.4, surf: 'dirt', edge: 'fence', land: 'grass', ai: 0.25, points: [[612.8, -62.8, 6], [588.5, -103.3, 7.5, { jump: true, gap: 22 }], [554, -150.4, 10]] },
  ],
  camber: [[8.62, 11.94, 0.42], [24.6, 27.4, 0.42]],
  heights: [[0.3, 0], [1.25, 8.7], [1.35, 8.7], [2.29, 0], [2.62, 0], [2.94, 3.2], [5.31, 3.2], [5.72, 8.4], [6.6, 0], [25.23, 0], [25.95, 4.9], [26.06, 4.9], [26.76, 0]],
  bmx: [[0.66, ['roll', 'roll'], 0.9], [3.04, ['table', 'double'], 0.95], [7.81, ['low', 'low', 'low'], 1], [12.09, ['table'], 1.3], [14.15, ['roll', 'low'], 1], [21.26, ['double'], 1.25], [23.78, ['low', 'roll', 'roll', 'low'], 1], [27.2, ['roll', 'roll'], 1.1], [31.48, ['table', 'table'], 0.8], [34.4, ['table', 'double'], 1]],
  wide: [[12.4, 14, 4]],
  pickups: [{ u: 4.29, lat: 4 }, { u: 13.59, lat: -4 }, { u: 18.6, lat: -27 }, { u: 23, lat: 4 }, { u: 31.6, lat: -4 }, { u: 37.4, lat: 4 }, { route: 0, at: 0.42 }, { route: 0, at: 0.7 }, { route: 1, at: 0.57 }, { route: 1, at: 0.87 }],
  boosts: [{ u: 0.45 }, { u: 30.7 }, { route: 0, at: 0.29 }, { route: 1, at: 0.3 }],
  mounds: [[398, -67, 2.09, 'table', 0.62]], moundLook: { c: [0x9a9a9e, 0x6c6c72], g: 'crumb', r: 0.95 },
  smash: [], herds: [], crowds: [],
  calm: -0.7,
};
