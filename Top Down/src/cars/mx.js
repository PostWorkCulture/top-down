import * as THREE from 'three';
import { LITE, MOVE, both, box, coil, cyl, fewer, fin, loft, range, ring, sweep, tube } from './kit.js';
import { ALLOY, BIG, BLACK, CHROME, INK, SOFT, beam, bike, forks, frame, front, hub, hull, outfit, rider, shell } from './bikes.js';

// The ten motorbikes, all of them of the last few years and built for dirt and nothing else: knobbly tyres, long upside-down
// forks, one shock absorber in the middle, disc brakes, mudguards held high over the wheels, a number board where a lamp
// would be, and a rider up on the footrests. They share one set of parts, put together from a description:
//   motor   'four': a four-stroke, with a pipe round the side to one fat silencer.  'two': a two-stroke, with a swollen pipe under
//           the engine, a slim silencer and a kick-starter.  'volt': a battery and a motor, and no pipe at all
//   frame   a colour: steel tubes painted that colour. None: two fat beams of bare alloy
//   size    against the others: the 125 is smaller, the 450s bigger. shape.js has the room each takes up on the track, and test/shape.mjs checks the two agree
//   plate, ink, no   the number boards, their figures, and the number
//   trim    two colours for the stripes on the plastics       wings: mudguards of another colour than the rest       hub: the look of the middle of each wheel
//   twin    a silencer each side      tower: a rally bike's nose, with two lamps under a tall clear screen, in place of the number board
//   hands   the colour of a guard in front of each hand      skid: the look of a plate under the engine, for the rocks      can: the look of a silencer
//   color, flop, finish, flake   the paint: all of it metallic, with a sparkle in it and a second colour where it turns away from you
//   kit     what the rider wears
const WHITE = 0xf2efe6, COAL = 0x141416, SILVER = 0xc2c6cd, SLATE = 0x2b2e34, BOARD = [0.5, 0, 0], // BOARD: a number board is plain plastic, whatever the paint round it
   MAG = { c: 0x4a4c50, rough: 0.42, metal: 0.75 }, DULL = { ...ALLOY, rough: 0.3 }, CAST = { c: 0x2a2c30, rough: 0.5, metal: 0.6 }, GOLD = { c: 0xc9a23a, rough: 0.3, metal: 0.9 }, COVER = { c: 0x7c7f85, rough: 0.3, metal: 0.85 }, HOT = { c: 0x6a6f9c, rough: 0.28, metal: 0.92 }; // HOT: a pipe gone blue where it leaves the engine
// Where the rider's joints are (see `rider` in bikes.js): up on the footrests. sit and out: sat forward for a bend, and with a foot off its rest
const STAND = { hip: [-0.48, 1.44], mid: [-0.23, 1.63], sh: [0.05, 1.79], head: [0.24, 1.93], face: [0.95, -0.3], seat: 1.26, bar: 0.5, hang: 0.1, elbow: [0.2, 1.63, 0.47], hand: [0.43, 1.432, 0.38], knee: [-0.1, 1.06, 0.22], foot: [-0.3, 0.52, 0.21], toe: [-0.14, 0.5, 0.21],
  sit: { hip: [-0.14, 1.37], mid: [0.03, 1.63], sh: [0.2, 1.84], head: [0.36, 1.98], elbow: [0.32, 1.68, 0.52], knee: [0.12, 0.93, 0.25] }, out: { knee: [0.2, 0.94, 0.28], foot: [0.38, 0.47, 0.4], toe: [0.54, 0.52, 0.42], shin: [-0.358, 0.934] } };

// A mudguard: an arched strip down the middle of the bike, through [x, y, half width]
const wing = (pts, t = 0.014, n = fewer(14, 7)) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, w]) => new THREE.Vector3(x, y, w)));
  return loft(range(n + 1, (i) => { const { x, y, z: w } = c.getPoint(i / n), d = w * 0.3; return [[-w, y - t - d], [-w * 0.86, y + t * 0.2 - d * 0.5], [-w * 0.5, y + t * 0.8 - d * 0.08], [0, y + t], [w * 0.5, y + t * 0.8 - d * 0.08], [w * 0.86, y + t * 0.2 - d * 0.5], [w, y - t - d], [0, y - t]].map(([z, h]) => [x, h, z]); }));
};
// A round cover on the side s of the engine, with a ring of bolts
const cover = (K, x, y, z, s, r, look, bolts = 5) => { K.add([cyl(r, 0.045, x, y, s * z, 'z', 20), cyl(r * 0.68, 0.03, x, y, s * (z + 0.024), 'z', 16)], look); if (!LITE) K.chrome(range(bolts, (k) => { const a = (k / bolts) * Math.PI * 2 + 0.4; return cyl(0.011, 0.02, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, s * (z + 0.018), 'z', 6); })); };

function build(K, P, G) {
  const four = P.motor === 'four', volt = P.motor === 'volt', [fw, rw] = P.wheels, R = [rw.x, rw.r], Y = P.head, [px, py] = P.pivot, B = [0.43, 1.41];
  const steel = { c: P.frame ?? 0x0d0d10, rough: 0.35, metal: 0.3 }, metal = P.frame ? steel : DULL, swing = MOVE.rear(px, py), tint = (g, c, o) => K.tint(g, c, { rough: 0.42, crease: SOFT, ...o });
  // Upside-down forks with a guard on each lower leg and the front brake, then the middle of each wheel
  // What is inside front() turns with the bars
  let F; front(K, () => { F = forks(K, P, { high: P.fork, r: 0.035, guard: P.guard, brake: CAST }); hub(K, fw, P.hub ?? DULL, F.go); }); const { at, tilt } = F;
  hub(K, rw, P.hub ?? DULL, swing);
  // Frame: two alloy beams from the steering head back to the pivot and a tube down the front that splits in two under the engine. Or all of it in steel tube. Then a light one for the seat
  K.add(tube([...at(0.775), 0], [...at(0.975), 0], 0.047, 0.047, 10), metal);
  if (P.frame) frame(K, [[[Y[0] - 0.02, Y[1] - 0.06, 0.03], [-0.2, 1.0, 0.09]], [[-0.2, 1.0, 0.09], [-0.29, 0.56, 0.125]], [[Y[0], Y[1] - 0.16, 0.035], [0.34, 0.45, 0.1]], [[0.34, 0.45, 0.1], [-0.2, 0.41, 0.12]], [[-0.2, 0.41, 0.12], [px, py - 0.05, 0.125]]], 0.027, steel);
  else {
    K.add(both((s) => beam([[Y[0] - 0.03, Y[1] - 0.07, s * 0.045], [0.2, 1.08, s * 0.125], [-0.16, 0.9, s * 0.14], [-0.28, 0.7, s * 0.135], [px, py - 0.05, s * 0.125]], [0.085, 0.07], 0.034)), metal);
    K.add([tube([Y[0] - 0.01, Y[1] - 0.15, 0], [0.37, 0.55, 0], 0.03, 0.026, 8), both((s) => sweep([[0.37, 0.56, s * 0.03], [0.33, 0.44, s * 0.09], [0.1, 0.405, s * 0.115], [-0.2, 0.41, s * 0.12], [px, py - 0.06, s * 0.125]], 0.021, 10, 6))], metal);
  }
  frame(K, [[[-0.12, 0.96, 0.125], [-0.96, 1.13, 0.085]], [[-0.27, 0.7, 0.13], [-0.86, 1.1, 0.09]]], 0.018, P.frame ? steel : DULL);
  // The swinging arm with a block at each end of the axle, and all that swings with it: the chain, its guides, and the back brake
  const cz = -0.128 * rw.w, cr = 0.192 * rw.r * 2 - 0.014, cs = [px + 0.14, py + 0.1], slope = Math.atan2(py - R[1], px - R[0]);
  K.add([both((s) => beam([[px, py, s * 0.13], [R[0] + 0.02, R[1], s * 0.138]], [0.095, 0.062], 0.04, 1)), box(0.07, 0.07, 0.24, 0.02, px - 0.17, py - 0.024, 0)], { ...DULL, move: swing });
  K.add([both((s) => box(0.1, 0.075, 0.046, 0.014, R[0] - 0.01, R[1], s * 0.142)), box(0.09, 0.062, 0.05, 0.014, R[0] + 0.115, R[1] + 0.105, 0.128 * rw.w, 0.7)], { ...CAST, move: swing });
  const runs = [[[cs[0], cs[1] + 0.04, cz], [R[0], R[1] + cr, cz]], [[cs[0], cs[1] - 0.04, cz], [R[0], R[1] - cr, cz]]];
  K.add(runs.map((r) => beam(r, 0.02, 0.026, 1)), { ...GOLD, move: swing }).iron(cyl(0.05, 0.024, cs[0], cs[1], cz, 'z', 10));
  if (!LITE) K.add(runs.flatMap(([a, b]) => range(15, (k) => box(0.02, 0.026, 0.034, 0.004, a[0] + ((b[0] - a[0]) * (k + 0.5)) / 15, a[1] + ((b[1] - a[1]) * (k + 0.5)) / 15, cz, Math.atan2(b[1] - a[1], b[0] - a[0])))), { c: 0x7d6426, rough: 0.4, metal: 0.85, move: swing });
  K.dark([box(0.22, 0.02, 0.05, 0.006, px - 0.13, py + 0.04, -0.13, slope), box(0.1, 0.075, 0.05, 0.012, R[0] + 0.19, R[1] - 0.09, cz)], { rough: 0.6, move: swing });
  // One shock absorber in the middle, with a coloured spring, a gas bottle beside it and its linkage below
  K.add(coil([-0.32, 0.62, 0], [-0.215, 0.98, 0], 0.06, 6, 0.017), { c: P.spring, rough: 0.4 }).iron(tube([-0.335, 0.56, 0], [-0.2, 1.04, 0], 0.032, 0.032, 8)).add(tube([-0.35, 0.93, 0.072], [-0.27, 1.05, 0.072], 0.028, 0.028, 8), DULL).add(box(0.12, 0.05, 0.1, 0.012, px - 0.06, py - 0.05, 0, 0.3), CAST);
  // Wide bars that rise and sweep back, a brace under a pad, grips, levers, the brake's cylinder and the throttle. Cables down from them
  const bar = [[B[0] + 0.02, B[1] - 0.045, 0.07], [B[0] + 0.02, B[1] - 0.02, 0.16], [B[0], B[1], 0.3], [B[0] - 0.02, B[1] + 0.004, 0.47]];
  front(K, () => {
  K.add([tube([B[0] + 0.02, B[1] - 0.045, -0.07], [B[0] + 0.02, B[1] - 0.045, 0.07], 0.0165, 0.0165, 6), both((s) => [sweep(bar.map(([x, y, z]) => [x, y, s * z]), 0.0165, 10, 6), tube([B[0] + 0.02, B[1] - 0.02, s * 0.16], [B[0] + 0.02, B[1] - 0.02, 0], 0.011, 0.011, 5)])], P.bar ?? BLACK);
  K.add(both((s) => tube([Y[0] - 0.005, Y[1] + 0.02, s * 0.07], [B[0] + 0.02, B[1] - 0.045, s * 0.07], 0.026, 0.024, 6)), DULL); tint(box(0.085, 0.08, 0.2, 0.034, B[0] + 0.02, B[1] - 0.022, 0), P.pad ?? COAL, { rough: 0.7 });
  K.dark(both((s) => [tube([B[0] - 0.004, B[1] + 0.001, s * 0.335], [B[0] - 0.02, B[1] + 0.004, s * 0.47], 0.027, 0.027, 8), cyl(0.033, 0.012, B[0] - 0.02, B[1] + 0.004, s * 0.474, 'z', 8)]), { rough: 0.55 });
  K.add(both((s) => sweep([[B[0] + 0.03, B[1] - 0.008, s * 0.29], [B[0] + 0.062, B[1] - 0.018, s * 0.33], [B[0] + 0.08, B[1] - 0.03, s * 0.44]], 0.0075, 6, 4)), ALLOY).add([both((s) => box(0.03, 0.035, 0.04, 0.008, B[0] + 0.012, B[1] - 0.004, s * 0.3)), box(0.04, 0.04, 0.05, 0.01, B[0] + 0.035, B[1] + 0.012, 0.262), cyl(0.031, 0.045, B[0], B[1], 0.318, 'z', 8)], BLACK);
  if (P.hands) K.tint(both((s) => [box(0.022, 0.1, 0.17, 0.01, B[0] + 0.1, B[1] + 0.004, s * 0.4), sweep([[B[0] + 0.03, B[1] - 0.012, s * 0.27], [B[0] + 0.1, B[1] - 0.012, s * 0.33], [B[0] + 0.1, B[1] - 0.012, s * 0.47], [B[0] - 0.01, B[1] + 0.002, s * 0.5]], 0.011, 8, 5)]), P.hands, { rough: 0.5 });
  if (!LITE) K.dark([sweep([[B[0] + 0.04, B[1] - 0.01, 0.3], [Y[0] + 0.11, Y[1] + 0.04, 0.17], [Y[0] + 0.07, Y[1] - 0.16, 0.09], [0.3, 1.0, 0.06]], 0.007, 10, 4), sweep([[B[0] + 0.04, B[1] - 0.01, -0.3], [Y[0] + 0.11, Y[1] + 0.03, -0.17], [Y[0] + 0.06, Y[1] - 0.18, -0.09], [0.2, 0.8, -0.1]], 0.007, 10, 4)], { rough: 0.6 });
  });
  // The number board, and both mudguards
  if (P.tower) { // a fairing fixed to the frame, two lamps one above the other in its face, and a clear screen leaning back over the bars
    K.paint(hull([[0.5, 1.47, 1.24, 0.06], [0.63, 1.57, 1.17, 0.1], [0.75, 1.6, 1.15, 0.112], [0.83, 1.58, 1.17, 0.1]], 5), { crease: 0.5 }).dark(box(0.03, 0.36, 0.165, 0.02, 0.836, 1.375, 0, -0.03), { c: 0x08080a, rough: 0.35 });
    K.lamp([cyl(0.046, 0.02, 0.853, 1.455, 0, 'x', 14), cyl(0.046, 0.02, 0.858, 1.33, 0, 'x', 14)], { c: 0xeaf2ff }).steel([ring(0.05, 0.008, 0.853, 1.455, 0, 'x', 14, 4), ring(0.05, 0.008, 0.858, 1.33, 0, 'x', 14, 4)]).add(both((s) => tube([Y[0] - 0.02, Y[1] - 0.05, s * 0.05], [0.6, 1.3, s * 0.07], 0.014, 0.014, 5)), BLACK);
    G.pane(hull([[0.57, 1.99, 1.95, 0.07], [0.63, 1.97, 1.8, 0.105], [0.71, 1.84, 1.64, 0.118], [0.79, 1.68, 1.58, 0.11]], 3.4), 0x0a1016, 0.16);
  } else front(K, () => K.paint(fin([[-0.16, 0.17], [0.16, 0.17], [0.172, 0.05], [0.125, -0.13], [0.065, -0.21], [-0.065, -0.21], [-0.125, -0.13], [-0.172, 0.05]], 0.022, 0, 0.008).rotateY(Math.PI / 2).rotateZ(tilt - 0.06).translate(...at(0.9, 0.085), 0)));
  const guards = [wing([[0.36, 1.03, 0.09], [0.62, 1.12, 0.128], [0.98, 1.17, 0.13], [1.29, 1.12, 0.105], [1.45, 1.05, 0.05]]), wing([[-0.6, 1.2, 0.12], [-0.92, 1.26, 0.13], [-1.19, 1.325, 0.105], [-1.35, 1.36, 0.06]])];
  const wear = (g) => (P.wings ? tint(g, P.wings, { crease: 0.5 }) : K.paint(g, { crease: 0.5 })); front(K, () => wear(guards[0])); wear(guards[1]); // not SOFT: the turned-down edge takes the picture on the side of the bike, and the join between the two has to be a clean line
  // The tank and its cap, under a curved panel each side that reaches forward and down over the radiators
  K.paint(hull([[0.5, 1.24, 1.05, 0.07], [0.36, 1.31, 1.0, 0.15], [0.14, 1.29, 1.0, 0.15], [-0.06, 1.23, 1.02, 0.13]], 3), { crease: SOFT }).paint(both((s) => shell([[0.64, 0.97, 0.93, 0.2, 0.205, 0.2], [0.52, 1.14, 0.84, 0.19, 0.225, 0.2], [0.36, 1.29, 0.8, 0.15, 0.235, 0.2], [0.18, 1.3, 0.86, 0.14, 0.225, 0.19], [0.0, 1.26, 0.98, 0.14, 0.2, 0.17], [-0.16, 1.2, 1.06, 0.14, 0.17, 0.15]], s, 0.016, fewer(12, 6)))).dark(cyl(0.045, 0.03, 0.34, 1.318, 0, 'y', 12), { rough: 0.5 });
  if (!volt) K.dark(both((s) => box(0.05, 0.3, 0.11, 0.008, 0.41, 1.01, s * 0.145, 0.16)), { rough: 0.7 }).add(LITE ? [] : both((s) => range(6, (k) => box(0.012, 0.012, 0.1, 0.002, 0.437 - 0.008 * (k - 2.5), 1.014 + 0.049 * (k - 2.5), s * 0.145, 0.16))), DULL); // radiators, and their louvres
  // A long flat seat with ribs for grip, and under it a number panel each side, the airbox and a flap to keep the mud off the shock absorber
  tint(hull([[0.3, 1.34, 1.22, 0.06], [0.05, 1.3, 1.14, 0.115], [-0.35, 1.235, 1.1, 0.135], [-0.7, 1.24, 1.12, 0.13], [-0.92, 1.27, 1.16, 0.1]], 3.4), P.seat, { rough: 0.85 });
  if (!LITE) K.dark(range(8, (k) => box(0.016, 0.008, 0.2, 0.003, -0.08 - k * 0.1, 1.281 - k * 0.011 + Math.max(0, k - 5) * 0.022, 0)), { c: 0x08080a, rough: 0.9 });
  K.paint(both((s) => shell([[-0.14, 1.18, 0.98, 0.15, 0.165, 0.15], [-0.4, 1.2, 0.82, 0.14, 0.172, 0.155], [-0.62, 1.22, 0.86, 0.135, 0.165, 0.15], [-0.86, 1.25, 1.08, 0.12, 0.14, 0.125], [-1.0, 1.27, 1.2, 0.1, 0.11, 0.1]], s)));
  K.dark([box(0.36, 0.2, 0.2, 0.04, -0.44, 0.94, 0), box(0.014, 0.32, 0.2, 0.004, -0.6, 0.8, 0, -0.22)], { rough: 0.75 });
  // The engine
  if (volt) { // a battery in a carbon case with a band round it, a row of cooling fins, the motor below with a cover each side, and one fat orange cable
    K.carbon(box(0.52, 0.4, 0.25, 0.05, 0.1, 0.84, 0, -0.12)).tint(box(0.53, 0.05, 0.255, 0.012, 0.1, 0.84, 0, -0.12), P.trim[0], { rough: 0.4 });
    K.add([cyl(0.15, 0.2, -0.1, 0.57, 0, 'z', 20), range(5, (k) => ring(0.152, 0.008, -0.1, 0.57, (k - 2) * 0.04, 'z', 20, 4)), range(6, (k) => box(0.012, 0.07, 0.2, 0.002, 0.08 + k * 0.03, 0.6, 0))], DULL).iron(box(0.3, 0.12, 0.22, 0.03, 0.16, 0.55, 0)).tint(sweep([[0.02, 0.68, 0.13], [0.1, 0.62, 0.15], [0.2, 0.58, 0.13]], 0.016, 8, 6), 0xf07a1c);
    cover(K, -0.1, 0.57, 0.1, 1, 0.1, COVER, 6); cover(K, -0.1, 0.57, 0.1, -1, 0.1, COVER, 6);
  } else { // dark cases with a round cover each side, the cylinder leaning forward, and what feeds it behind
    K.add(hull(four ? [[0.27, 0.62, 0.5, 0.09], [0.16, 0.72, 0.45, 0.14], [-0.05, 0.74, 0.44, 0.15], [-0.24, 0.7, 0.47, 0.13], [-0.33, 0.62, 0.52, 0.08]] : [[0.24, 0.6, 0.5, 0.08], [0.14, 0.7, 0.45, 0.13], [-0.06, 0.71, 0.45, 0.14], [-0.22, 0.67, 0.48, 0.12], [-0.3, 0.6, 0.52, 0.08]], 3), MAG);
    cover(K, -0.08, 0.6, 0.135, 1, four ? 0.125 : 0.112, COVER); cover(K, 0.04, 0.6, 0.135, -1, four ? 0.095 : 0.085, COVER, 3); K.add(cyl(0.045, 0.05, 0.19, 0.56, 0.145, 'z', 10), COVER).dark(box(0.16, 0.13, 0.04, 0.02, cs[0] + 0.01, cs[1], cz - 0.03), { rough: 0.6 });
    if (four) K.add([box(0.21, 0.24, 0.2, 0.03, 0.115, 0.82, 0, -0.1), box(0.25, 0.1, 0.23, 0.035, 0.135, 0.965, 0, -0.1)], { ...ALLOY, rough: 0.35 }).add(box(0.2, 0.05, 0.19, 0.022, 0.142, 1.03, 0, -0.1), MAG).dark(tube([-0.02, 0.9, 0], [-0.26, 0.94, 0], 0.05, 0.06, 10), { rough: 0.7 });
    else K.add([box(0.19, 0.17, 0.2, 0.03, 0.105, 0.78, 0, -0.12), box(0.21, 0.06, 0.21, 0.022, 0.118, 0.895, 0, -0.12)], { ...ALLOY, rough: 0.35 }).iron([cyl(0.035, 0.25, 0.2, 0.83, 0, 'z', 8), tube([0.125, 0.92, 0], [0.135, 0.99, 0], 0.016, 0.016, 6)]).dark([tube([0.132, 0.975, 0], [0.14, 1.03, 0], 0.024, 0.02, 6), tube([-0.01, 0.8, 0], [-0.26, 0.9, 0], 0.048, 0.06, 10)], { rough: 0.7 }).add(box(0.09, 0.12, 0.09, 0.02, -0.07, 0.8, 0.02, 0.35), COVER)
      .add(sweep([[-0.2, 0.62, 0.165], [-0.27, 0.76, 0.19], [-0.3, 0.92, 0.19], [-0.26, 0.95, 0.235]], 0.013, 8, 5), ALLOY); // and a kick-starter
  }
  // The pipe, down the right-hand side, to a silencer with a carbon end and a band round it
  const can = (a, b, r, look) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]), u = [d[0] / l, d[1] / l], p = (k) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2]], e = [b[0] + u[0] * 0.06, b[1] + u[1] * 0.06, a[2]];
    K.add([tube(a, b, r, r, 14), tube([a[0] - u[0] * 0.09, a[1] - u[1] * 0.09, a[2]], a, r * 0.42, r, 14)], look).carbon(tube(b, e, r * 1.02, r * 0.8, 14)).dark(tube([e[0] - u[0] * 0.012, e[1] - u[1] * 0.012, a[2]], [e[0] + u[0] * 0.002, e[1] + u[1] * 0.002, a[2]], r * 0.62, r * 0.62, 10), { c: 0x030303 });
    K.steel([0.1, 0.9].map((k) => tube(p(k - 0.012), p(k + 0.012), r * 1.03, r * 1.03, 14))).dark(tube(p(0.5), p(0.56), r * 1.05, r * 1.05, 14), { rough: 0.5 }); K.flame(e, [u[0], u[1], 0], r * 0.9, 0.5); };
  if (four) { // blue where it leaves the engine, from the heat
    K.add(sweep([[0.25, 0.95, 0.04], [0.42, 0.88, 0.11], [0.4, 0.72, 0.18]], 0.03, 10, 8), HOT).add(sweep([[0.4, 0.72, 0.18], [0.3, 0.64, 0.205], [0.02, 0.66, 0.215], [-0.2, 0.75, 0.232]], 0.03, 12, 8), P.pipe);
    if (!LITE) K.carbon(box(0.24, 0.085, 0.012, 0.004, -0.02, 0.675, 0.25, 0.1)); can([-0.3, 0.8, 0.235], [-0.92, 0.985, 0.235], P.twin ? 0.066 : 0.075, P.can ?? DULL);
    if (P.twin) { K.add(sweep([[0.2, 0.95, -0.04], [0.33, 0.84, -0.14], [0.12, 0.7, -0.2], [-0.2, 0.75, -0.232]], 0.028, 12, 8), P.pipe); can([-0.3, 0.8, -0.235], [-0.92, 0.985, -0.235], 0.066, P.can ?? DULL); } // and the same again on the left
  } else if (!volt) {
    K.add(sweep([[0.24, 0.84, 0.03], [0.39, 0.8, 0.08], [0.42, 0.62, 0.14], [0.25, 0.47, 0.18], [-0.06, 0.52, 0.2], [-0.3, 0.74, 0.21], [-0.44, 0.9, 0.14]], (t) => (t < 0.82 ? 0.026 + 0.052 * Math.sin((Math.PI * t) / 0.82) ** 1.2 : 0.022), fewer(30, 16), fewer(16, 8)), P.pipe);
    can([-0.46, 0.925, 0.14], [-0.93, 1.05, 0.14], 0.048, P.can ?? DULL);
  }
  if (P.skid) K.add([box(0.62, 0.022, 0.27, 0.008, 0.05, 0.385, 0), box(0.022, 0.22, 0.27, 0.008, 0.375, 0.475, 0, -0.42)], P.skid);
  // Footrests with their brackets, the gear lever on the left and the brake pedal on the right
  K.add([both((s) => [box(0.085, 0.022, 0.1, 0.004, px + 0.01, py - 0.055, s * 0.2), tube([px, py - 0.05, s * 0.12], [px + 0.01, py - 0.055, s * 0.16], 0.016, 0.016, 5)]), sweep([[-0.1, 0.57, -0.16], [-0.05, 0.52, -0.2], [0.05, 0.5, -0.2]], 0.01, 6, 4), box(0.03, 0.03, 0.05, 0.008, 0.06, 0.5, -0.215), sweep([[px + 0.02, py - 0.04, 0.165], [-0.14, 0.44, 0.2], [-0.03, 0.47, 0.2]], 0.011, 6, 4), box(0.05, 0.016, 0.05, 0.004, -0.02, 0.475, 0.215)], DULL);
  rider(K, STAND, P.kit);
}

const dirt = (o) => bike({
  finish: [0.3, 0.45, 0], flake: 0.055, mix: [0.24, 0, 1.25, 0.9], tyre: 'dirt', wheelie: 0.42, shake: o.motor === 'volt' ? 0 : 1.6, whip: 1, ...o, big: BIG * (o.size || 1), pivot: [-0.3, 0.5], head: [0.5, 1.26], rider: STAND,
  wheels: [{ x: 0.95, r: 0.45, w: 0.46, z: 0, tyre: 'dirtFront' }, { x: -0.85, r: 0.42, w: 0.66, z: 0 }],
  art(A) {
    const [a, b] = o.trim, two = o.no.length > 1, fw = this.wheels[0], yc = fw.r + this.axis[1] * Math.hypot(this.head[0] - fw.x, this.head[1] - fw.r) * 0.9 - this.axis[0] * 0.085; // yc: the middle of the number board
    if (!o.tower) A.front((g) => g.poly([[-0.2, yc + 0.2], [0.2, yc + 0.2], [0.2, yc - 0.02], [0.13, yc - 0.13], [-0.13, yc - 0.13], [-0.2, yc - 0.02]], o.plate, BOARD).text(o.no, 0, yc + 0.035, two ? 0.2 : 0.27, o.ink, { wide: 1.05 }));
    A.side((g) => g.poly([[-0.1, 1.2], [-1.02, 1.29], [-1.02, 1.18], [-0.88, 1.05], [-0.64, 0.83], [-0.4, 0.79], [-0.12, 0.95]], o.plate, BOARD).text(o.no, -0.47, 1.01, two ? 0.2 : 0.25, o.ink, { wide: 1.05 })
      .poly([[0.66, 0.95], [0.5, 1.2], [0.36, 1.32], [0.2, 1.32], [0.42, 1.02], [0.52, 0.86]], a).poly([[0.4, 0.78], [0.52, 0.86], [0.44, 0.98], [0.3, 1.14], [0.18, 1.14], [0.32, 0.9]], b).line([[0.14, 1.2], [-0.14, 1.12]], 0.022, a));
    A.top((g) => g.line([[1.2, 0], [1.5, 0]], 0.3, a).line([[1.12, 0], [1.16, 0]], 0.3, b).line([[-1.16, 0], [-1.4, 0]], 0.3, a).line([[-1.08, 0], [-1.12, 0]], 0.3, b).line([[0.48, 0], [0.38, 0]], 0.09, b));
    outfit(A, STAND, o.kit, o.no); o.more?.(A);
  },
  build(K, H, G) { build(K, this, G); },
});
const kit = (o) => ({ glove: COAL, boot: WHITE, visor: 0x0b0d12, wear: true, shell: [0.26, 0.45], gleam: 0.5, ...o });

export const MX_STYLES = [
  dirt({ // the works bike: a 450 four-stroke in deep metallic green, with a silencer each side and everything else money can buy
    name: 'Triple', color: 0x0f8a40, flop: 0x7dffa0, rim: 0x15161a, motor: 'four', size: 1.03, twin: true, seat: COAL, plate: COAL, ink: WHITE, no: '1', trim: [COAL, WHITE], guard: COAL, spring: 0x12a04a, pad: COAL, skid: { c: 0x1c1d21, rough: 0.5, metal: 0.4 },
    fork: { c: 0x6e5a3a, rough: 0.24, metal: 0.92 }, pipe: { c: 0x9a938a, rough: 0.28, metal: 0.92 }, hub: { c: 0x12a04a, rough: 0.3, metal: 0.85 }, bar: { c: 0x8a8d93, rough: 0.3, metal: 0.9 },
    kit: kit({ suit: 0x0f8a40, arm: 0x1a1b1f, leg: 0x1a1b1f, pad: 0x0f8a40, boot: 0x1a1b1f, shin: 0x0f8a40, helmet: 0x1a1b1f, stripe: 0x0f8a40, peak: 0x0f8a40, band: WHITE }),
  }),
  dirt({ // a rally bike in pearl white, slate and silver: lamps and a screen on a tower, guards for the hands and a plate under the engine. Made for days of it, not minutes
    name: 'Roost', color: 0xeeece6, flop: 0xa8c8ff, finish: [0.3, 0.12, 0], flake: 0.07, rim: 0x15161a, motor: 'four', size: 1.03, tower: true, more: (A) => A.side((g) => g.poly([[0.5, 1.3], [0.84, 1.22], [0.84, 1.3], [0.5, 1.4]], SLATE).poly([[0.5, 1.26], [0.84, 1.18], [0.84, 1.2], [0.5, 1.28]], SILVER)), hands: 0x101013, skid: { ...ALLOY, rough: 0.34 }, seat: COAL, plate: SLATE, ink: WHITE, no: '13', trim: [SLATE, SILVER], guard: 0x101013, spring: SILVER, pad: COAL,
    fork: { c: 0xd6a53c, rough: 0.22, metal: 0.95 }, pipe: { c: 0x8f8a84, rough: 0.3, metal: 0.9 }, hub: { c: 0xc8ccd2, rough: 0.3, metal: 0.9 },
    kit: kit({ suit: 0xeeece6, leg: SLATE, pad: SILVER, glove: 0x16171a, helmet: 0xeeece6, stripe: SLATE, peak: SLATE, shin: SILVER, band: SLATE, ink: INK, shell: [0.26, 0.15] }),
  }),
  dirt({ // the big one: a 450 four-stroke in candy red, all shove off the line
    name: 'Holeshot', color: 0xb5121b, flop: 0xff5a3c, rim: 0x15161a, motor: 'four', size: 1.03, seat: COAL, plate: WHITE, ink: INK, no: '7', trim: [WHITE, COAL], guard: WHITE, spring: 0xb5121b, pad: 0xb5121b,
    fork: { c: 0x23252a, rough: 0.25, metal: 0.9 }, pipe: { c: 0x9c6a30, rough: 0.3, metal: 0.92 }, hub: { c: 0xb5121b, rough: 0.3, metal: 0.85 },
    kit: kit({ suit: 0xb5121b, leg: 0x1a1b1f, pad: WHITE, helmet: 0xb5121b, stripe: WHITE, peak: WHITE, shin: 0xb5121b }),
  }),
  dirt({ // a 250 four-stroke in deep metallic blue with white mudguards and blue rims: the one that does everything well
    name: 'Scrub', color: 0x1a3fb4, flop: 0x5aa0ff, rim: 0x1c4fd0, motor: 'four', seat: 0x16347e, plate: WHITE, ink: INK, no: '21', trim: [WHITE, 0x0e1a3a], wings: WHITE, guard: WHITE, spring: SILVER, pad: 0x1a3fb4,
    fork: { c: 0xd6a53c, rough: 0.22, metal: 0.95 }, pipe: { c: 0x8f8a84, rough: 0.3, metal: 0.9 },
    kit: kit({ suit: 0x1a3fb4, arm: WHITE, leg: WHITE, pad: 0x1a3fb4, glove: 0x1a3fb4, boot: 0x1a1b1f, shin: WHITE, helmet: WHITE, stripe: 0x1a3fb4, peak: 0x1a3fb4, strap: 0x1a3fb4 }),
  }),
  dirt({ // a 250 two-stroke in metallic magenta and black on a black steel frame: the loud one
    name: 'Kicker', color: 0xc4157a, flop: 0xff78c0, rim: 0x15161a, motor: 'two', seat: COAL, frame: 0x121214, wings: COAL, plate: COAL, ink: WHITE, no: '5', trim: [COAL, WHITE], guard: COAL, spring: WHITE, pad: 0xc4157a, pipe: CHROME, hub: { c: 0xc4157a, rough: 0.3, metal: 0.85 },
    fork: { c: 0xc8ccd2, rough: 0.22, metal: 0.95 },
    kit: kit({ suit: 0xc4157a, arm: 0x1a1b1f, leg: 0x1a1b1f, pad: 0xc4157a, glove: 0x1a1b1f, boot: 0x1a1b1f, shin: 0xc4157a, helmet: 0xc4157a, stripe: COAL, peak: COAL, band: WHITE, strap: 0xc4157a }),
  }),
  dirt({ // a 125 two-stroke in metallic yellow with black number boards: small, light, and round a bend before the rest have braked
    name: 'Berm', color: 0xf0c010, flop: 0xfff0a0, rim: 0x15161a, motor: 'two', size: 0.95, seat: COAL, plate: COAL, ink: WHITE, no: '4', trim: [COAL, WHITE], guard: COAL, spring: WHITE, hub: { c: 0xf0c010, rough: 0.3, metal: 0.85 },
    fork: { c: 0xc8ccd2, rough: 0.22, metal: 0.95 }, pipe: { c: 0x8f8a84, rough: 0.34, metal: 0.9 },
    kit: kit({ suit: 0xf0c010, arm: 0x1a1b1f, leg: 0x1a1b1f, pad: 0xf0c010, boot: 0x1a1b1f, shin: 0xf0c010, helmet: 0xf0c010, stripe: COAL, peak: COAL, ink: COAL }),
  }),
  dirt({ // a 350 four-stroke in metallic silver on a black steel frame: between the 250 and the 450, and held flat out more than either
    name: 'Pinned', color: SILVER, flop: 0xeaf2ff, finish: [0.26, 0.85, 0], flake: 0.08, mix: [0.15, 0, 1.25, 1], rim: 0x15161a, motor: 'four', seat: COAL, frame: 0x121214, plate: COAL, ink: WHITE, no: '31', trim: [COAL, SLATE], guard: SLATE, spring: SILVER, pad: COAL, hub: { c: 0x9aa0a8, rough: 0.3, metal: 0.9 },
    fork: { c: 0x23252a, rough: 0.25, metal: 0.9 }, pipe: { c: 0x8f8a84, rough: 0.3, metal: 0.9 },
    kit: kit({ suit: 0x8f959d, weave: [0.5, 0.55], arm: 0x1a1b1f, leg: 0x1a1b1f, pad: SILVER, boot: 0x1a1b1f, shin: SILVER, helmet: SILVER, stripe: COAL, peak: COAL, ink: COAL, band: COAL, shell: [0.22, 0.9], gleam: 0.85 }),
  }),
  dirt({ // electric: deep metallic violet, with no pipe and no noise to speak of, and all of its shove there at once
    name: 'Hush', color: 0x5b32c4, flop: 0xa98bff, rim: 0x15161a, motor: 'volt', seat: COAL, frame: 0x15161a, plate: WHITE, ink: INK, no: '9', trim: [0x2bc4b0, WHITE], guard: 0x5b32c4, spring: 0x2bc4b0, pad: 0x2bc4b0, hub: { c: 0x2bc4b0, rough: 0.3, metal: 0.85 },
    fork: { c: 0x23252a, rough: 0.25, metal: 0.9 },
    kit: kit({ suit: 0x5b32c4, leg: 0x1a1b1f, pad: 0x2bc4b0, helmet: WHITE, stripe: 0x5b32c4, peak: 0x5b32c4, ink: 0x2bc4b0, strap: 0x2bc4b0, shin: 0x5b32c4 }),
  }),
  dirt({ // a 450 four-stroke in gold on a black steel frame, for the rider who has won it all already
    name: 'Podium', color: 0xc79a2e, flop: 0xfff0b0, finish: [0.24, 0.9, 0], flake: 0.07, mix: [0.15, 0, 1.25, 1], rim: 0x15161a, motor: 'four', size: 1.03, seat: COAL, frame: 0x121214, plate: COAL, ink: 0xd9b24a, no: '3', trim: [COAL, 0xf3e3a8], guard: COAL, spring: 0xc79a2e, pad: COAL, hub: GOLD,
    fork: { c: 0xd6a53c, rough: 0.22, metal: 0.95 }, pipe: { c: 0x9a938a, rough: 0.28, metal: 0.92 }, bar: { c: 0xb08a30, rough: 0.3, metal: 0.9 }, can: { c: 0x23252a, rough: 0.34, metal: 0.85 },
    kit: kit({ suit: 0xb98e2a, weave: [0.5, 0.6], leg: 0x1a1b1f, pad: 0xc79a2e, boot: 0x1a1b1f, shin: 0xc79a2e, helmet: 0xc79a2e, stripe: COAL, peak: COAL, ink: COAL, band: COAL, shell: [0.2, 0.95], gleam: 0.9 }),
  }),
  dirt({ // a 300 two-stroke with everything on it black, the rider too: you see it when it is past you
    name: 'Blackout', color: 0x0b0c0f, flop: 0x8a96b0, finish: [0.28, 0.5, 0], flake: 0.035, mix: [0.6, 0, 1.25, 1], rim: 0x0d0d10, motor: 'two', seat: 0x0a0a0c, frame: 0x0b0b0d, plate: 0x0b0c0f, ink: 0x5c6068, no: '99', trim: [0x1e2025, 0x34373d], guard: 0x0b0c0f, spring: 0x1a1b1f, pad: 0x0b0c0f, hub: { c: 0x17181c, rough: 0.3, metal: 0.9 },
    fork: { c: 0x141518, rough: 0.25, metal: 0.9 }, pipe: { c: 0x1c1d21, rough: 0.26, metal: 0.92 }, can: { c: 0x17181c, rough: 0.34, metal: 0.85 }, bar: { c: 0x101114, rough: 0.35, metal: 0.6 },
    kit: kit({ suit: 0x101114, pad: 0x1c1e22, glove: 0x0b0c0f, boot: 0x0e0f12, shin: 0x1c1e22, helmet: 0x0b0c0f, stripe: 0x24262b, peak: 0x0b0c0f, ink: 0x5c6068, band: 0x24262b, strap: 0x0b0c0f, shell: [0.18, 0.6], gleam: 0.6 }),
  }),
];
