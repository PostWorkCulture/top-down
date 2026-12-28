import * as THREE from 'three';
import { ball, both, box, coil, cone, cyl, fewer, fin, loft, range, ring, sweep, tube } from './kit.js';
import { ALLOY, BIG, BLACK, CREAM, INK, SOFT, bike, forks, frame, hull, rider } from './bikes.js';

// Six motocross bikes. All are built for dirt and nothing else: knobbly tyres, long suspension, mudguards held high over
// the wheels, a number board where a lamp would be, and a rider up on the footrests. They share one set of parts, put
// together from a description:
//   era     'new': alloy beams for a frame, upside-down forks, sharp plastics.  'old': the 1990s, a steel frame and rounder plastics.
//           'twin': the 1970s, a steel tank, a shock absorber each side, an air-cooled engine, and a rider who sits down
//   motor   'four': a four-stroke, with a pipe round the side to one fat silencer.  'two': a two-stroke, with a swollen pipe under
//           the engine and a slim silencer.  'volt': a battery and a motor, and no pipe at all
//   size    against the others: the 125 is smaller, the 450 bigger
//   plate, ink, no   the number boards, their figures, and the number
//   trim    two colours for the stripes on the plastics       wings: mudguards of another colour than the rest
//   kit     what the rider wears
const WHITE = 0xf2efe6, COAL = 0x141416, CHROME = { c: 0xb4b8c0, rough: 0.2, metal: 0.95 }, MAG = { c: 0x4a4c50, rough: 0.42, metal: 0.75 }, DULL = { ...ALLOY, rough: 0.3 };

// A mudguard: an arched strip down the middle of the bike, through [x, y, half width]
const wing = (pts, t = 0.014, n = fewer(12, 7)) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, w]) => new THREE.Vector3(x, y, w)));
  return loft(range(n + 1, (i) => { const { x, y, z: w } = c.getPoint(i / n), d = w * 0.25; return [[-w, y - t - d], [-w * 0.62, y + t * 0.5 - d * 0.3], [0, y + t], [w * 0.62, y + t * 0.5 - d * 0.3], [w, y - t - d], [0, y - t]].map(([z, h]) => [x, h, z]); }));
};

function build(K, P) {
  const twin = P.era === 'twin', old = P.era === 'old', fresh = !twin && !old, [F, R] = P.wheels.map((w) => [w.x, w.r]), Y = twin ? [0.5, 1.18] : [0.5, 1.26], B = twin ? [0.42, 1.34] : [0.43, 1.41];
  const steel = { c: P.frame ?? 0x0d0d10, rough: 0.35, metal: 0.3 }, seat = twin ? 1.0 : 1.1;
  // Frame: down from the steering head and under the engine, up behind it, and two rails for the seat. A new one has a fat alloy beam each side as well
  frame(K, [[[Y[0] + 0.01, Y[1] - 0.17, 0.04], [0.33, 0.43, 0.11]], [[0.33, 0.43, 0.11], [-0.33, 0.44, 0.12]], [[-0.33, 0.44, 0.12], [-0.27, seat - 0.12, 0.1]], [[-0.2, seat - 0.06, 0.1], [-0.97, seat + 0.05, 0.09]], [[-0.32, 0.64, 0.11], [-0.92, seat + 0.01, 0.09]]], fresh ? 0.02 : 0.023, fresh && !P.frame ? DULL : steel);
  if (fresh) K.add(both((s) => [tube([Y[0], Y[1] - 0.07, s * 0.04], [-0.24, 0.8, s * 0.13], 0.043, 0.04, 6), tube([-0.24, 0.8, s * 0.13], [-0.3, 0.48, s * 0.12], 0.04, 0.036, 6)]), P.frame ? steel : DULL);
  else frame(K, [[[Y[0], Y[1] - 0.07, 0.03], [-0.24, seat - 0.08, 0.1]]], 0.026, steel);
  K.add(both((s) => tube([-0.3, 0.5, s * 0.13], [R[0], R[1], s * 0.13], twin ? 0.026 : 0.034, twin ? 0.024 : 0.03, 6)), twin ? steel : DULL); // the swinging arm
  // At the back: two shock absorbers with chrome springs, or one in the middle with a coloured spring
  if (twin) K.chrome(both((s) => [tube([-0.68, 0.47, s * 0.15], [-0.42, 0.98, s * 0.13], 0.018, 0.018, 6), coil([-0.66, 0.52, s * 0.15], [-0.45, 0.93, s * 0.13], 0.042, 6, 0.012)]));
  else K.add(coil([-0.33, 0.6, 0], [-0.2, 1.0, 0], 0.058, 6, 0.016), { c: P.spring, rough: 0.4 }).iron(tube([-0.34, 0.56, 0], [-0.19, 1.04, 0], 0.03, 0.03, 8));
  // Forks. Then rubber gaiters over the old ones, or a plastic guard in front of each lower leg
  const d = [Y[0] - F[0], Y[1] - F[1]], L = Math.hypot(...d), ux = d[0] / L, uy = d[1] / L, tilt = Math.atan2(-ux, uy), at = (k, o = 0) => [F[0] + d[0] * k + uy * o, F[1] + d[1] * k - ux * o];
  if (fresh) forks(K, F, Y, 0.125, CHROME, P.fork, 0.026, 0.4, 1.5); else forks(K, F, Y, 0.12, DULL, CHROME, 0.036, 0.42);
  if (twin) K.dark(both((s) => tube([...at(0.46), s * 0.12], [...at(0.86), s * 0.12], 0.043, 0.036, 10)), { rough: 0.8 });
  else K.tint(both((s) => box(0.045, L * 0.4, 0.085, 0.016, ...at(0.23, 0.04), s * 0.125, tilt)), P.guard, { rough: 0.45 });
  // Wide bars with grips and levers: a padded brace across them, or on the old one a bare tube
  K.add([tube([B[0], B[1], -0.45], [B[0], B[1], 0.45], 0.017, 0.017, 6), both((s) => tube([Y[0], Y[1] + 0.02, s * 0.08], [B[0], B[1], s * 0.1], 0.02, 0.02, 5)), twin ? tube([B[0] + 0.01, B[1] - 0.05, -0.15], [B[0] + 0.01, B[1] - 0.05, 0.15], 0.011, 0.011, 5) : []], twin ? CHROME : BLACK);
  if (!twin) K.tint(box(0.08, 0.08, 0.25, 0.032, B[0], B[1] + 0.008, 0), P.pad ?? COAL, { rough: 0.7, crease: SOFT });
  K.dark(both((s) => tube([B[0], B[1], s * 0.31], [B[0], B[1], s * 0.45], 0.027, 0.027, 8)), { rough: 0.55 }).add(both((s) => tube([B[0] + 0.03, B[1] - 0.012, s * 0.25], [B[0] + 0.085, B[1] - 0.035, s * 0.42], 0.008, 0.006, 4)), ALLOY);
  // The number board, and both mudguards
  K.paint(twin ? hull([[Y[0] + 0.07, 1.42, 1.08, 0.13], [Y[0] + 0.13, 1.45, 1.05, 0.17], [Y[0] + 0.16, 1.44, 1.06, 0.16]], 2.2) : hull([[Y[0] + 0.06, 1.52, 1.1, 0.14], [Y[0] + 0.16, 1.53, 1.04, 0.16], [Y[0] + 0.19, 1.51, 1.06, 0.15]], 3.6), { crease: SOFT }); // flat in front, for the number
  const guards = twin ? [wing([[0.38, 0.97, 0.085], [0.7, 1.04, 0.12], [1.02, 1.05, 0.115], [1.25, 0.99, 0.07]]), wing([[-0.66, 1.02, 0.1], [-1.0, 1.07, 0.12], [-1.26, 1.05, 0.09]])]
    : [wing([[0.36, 1.01, 0.09], [0.64, 1.08, 0.125], [1.0, 1.11, 0.125], [1.3, 1.06, 0.1], [1.45, 1.0, 0.05]]), wing([[-0.58, 1.13, 0.115], [-0.9, 1.2, 0.125], [-1.2, 1.27, 0.1], [-1.35, 1.3, 0.06]])];
  if (P.wings) K.tint(guards, P.wings, { rough: 0.42, crease: SOFT }); else K.paint(guards, { crease: SOFT });
  // Tank: steel and round on the old one. Otherwise plastic, with a blade each side that reaches down over the radiators
  if (twin) K.paint(hull([[0.46, 1.13, 0.95, 0.08], [0.34, 1.21, 0.9, 0.16], [0.12, 1.21, 0.9, 0.17], [-0.08, 1.14, 0.94, 0.13], [-0.18, 1.08, 0.96, 0.1]], 2.2), { crease: SOFT }).chrome(cyl(0.04, 0.03, 0.26, 1.215, 0, 'y', 12));
  else {
    const blade = old ? [[0.57, 1.1], [0.47, 1.28], [0.1, 1.26], [0.03, 1.06], [0.2, 0.92], [0.45, 0.92]] : [[0.62, 1.12], [0.44, 1.3], [0.06, 1.25], [0.0, 1.1], [0.2, 0.88], [0.4, 0.78], [0.5, 0.86]];
    K.paint([hull([[0.5, 1.22, 0.96, 0.08], [0.36, 1.3, 0.86, old ? 0.2 : 0.18], [0.14, 1.28, 0.86, 0.19], [-0.06, 1.22, 0.92, 0.14], [-0.22, 1.16, 0.96, 0.11]], old ? 2.4 : 3.2), both((s) => fin(blade, 0.035, s * 0.215, 0.012))], { crease: SOFT });
    if (P.motor !== 'volt') K.dark(both((s) => box(0.05, 0.3, 0.1, 0.01, 0.4, 1.0, s * 0.15, 0.16)), { rough: 0.6 });
  }
  // Seat, and under it a number panel each side (round ones on the old bike) and the airbox
  K.add(twin ? hull([[-0.12, 1.14, 1.02, 0.11], [-0.5, 1.12, 0.98, 0.14], [-0.92, 1.13, 1.0, 0.12]], 3.2) : hull([[0.28, 1.33, 1.24, 0.07], [0.0, 1.28, 1.14, 0.13], [-0.4, 1.21, 1.08, 0.14], [-0.84, 1.23, 1.12, 0.11]], 3.4), { c: P.seat, rough: 0.8, crease: SOFT });
  K.paint(both((s) => (twin ? ball(0.19, -0.5, 0.86, s * 0.16, 1.1, 0.82, 0.1, 16) : hull([[-0.14, 1.13, 0.9, 0.02], [-0.46, 1.15, 0.76, 0.028], [-0.86, 1.19, 0.96, 0.018]], 3).translate(0, 0, s * 0.155))), { crease: SOFT });
  K.dark(twin ? cyl(0.1, 0.22, -0.26, 0.82, 0, 'z', 12) : box(0.36, 0.2, 0.2, 0.04, -0.44, 0.92, 0), { rough: 0.75 });
  // The engine
  if (P.motor === 'volt') { // a battery in a carbon case with a band round it, the motor below, and one fat orange cable
    K.carbon(box(0.52, 0.4, 0.25, 0.05, 0.1, 0.84, 0, -0.12)).tint(box(0.53, 0.05, 0.255, 0.012, 0.1, 0.84, 0, -0.12), P.trim[0], { rough: 0.4 });
    K.add([cyl(0.15, 0.22, -0.1, 0.57, 0, 'z', 20), range(4, (k) => ring(0.152, 0.008, -0.1, 0.57, (k - 1.5) * 0.05, 'z', 20, 4))], DULL).iron(box(0.3, 0.12, 0.22, 0.03, 0.16, 0.55, 0)).tint(sweep([[0.02, 0.68, 0.13], [0.1, 0.62, 0.15], [0.2, 0.58, 0.13]], 0.014, 8, 5), 0xf07a1c);
  } else if (twin) { // polished cases and a cylinder with deep fins
    K.add([box(0.44, 0.24, 0.27, 0.08, 0.0, 0.55, 0), both((s) => ball(0.14, 0.02, 0.56, s * 0.14, 1, 1, 0.4, 16))], { ...ALLOY, rough: 0.22 });
    K.steel(range(7, (i) => box(0.27 + (i % 2) * 0.012, 0.014, 0.32, 0.004, 0.1 + i * 0.006, 0.7 + i * 0.032, 0, -0.1)), { rough: 0.5 }).iron(box(0.2, 0.22, 0.24, 0.02, 0.11, 0.8, 0, -0.1));
  } else {
    const four = P.motor === 'four';
    K.add([box(four ? 0.46 : 0.42, four ? 0.27 : 0.25, 0.27, 0.07, 0.0, 0.59, 0), both((s) => cyl(four ? 0.13 : 0.115, 0.05, 0.03, 0.6, s * 0.155, 'z', 18))], MAG);
    K.add(four ? [box(0.21, 0.28, 0.2, 0.03, 0.13, 0.84, 0, -0.1), box(0.25, 0.12, 0.23, 0.04, 0.16, 1.0, 0, -0.1)] : [box(0.2, 0.2, 0.2, 0.03, 0.12, 0.79, 0, -0.12), box(0.22, 0.07, 0.22, 0.025, 0.14, 0.925, 0, -0.12)], { ...ALLOY, rough: 0.35 });
    if (!four) K.iron(cyl(0.035, 0.25, 0.21, 0.84, 0, 'z', 8)); // the power valve
  }
  // The pipe, down the right-hand side
  const end = (p, r) => { K.dark(cyl(r * 0.7, 0.012, p[0] - 0.003, p[1], p[2], 'x', 10), { c: 0x030303 }); K.flame(p, [-1, 0.2, 0], r * 0.9, 0.5); };
  if (P.motor === 'four') {
    K.add(sweep([[0.25, 0.97, 0.04], [0.43, 0.9, 0.12], [0.38, 0.72, 0.19], [0.02, 0.72, 0.22], [-0.28, 0.8, 0.235]], 0.028, 16, 7), P.pipe);
    K.add([tube([-0.3, 0.805, 0.235], [-0.98, 0.985, 0.235], 0.072, 0.072, 12), cone(0.072, 0.03, 0.08, -0.26, 0.795, 0.235, 'x', 12)], DULL); end([-0.98, 0.985, 0.235], 0.072);
  } else if (P.motor !== 'volt') {
    const swell = (t) => (t < 0.82 ? 0.026 + (twin ? 0.05 : 0.06) * Math.sin((Math.PI * t) / 0.82) ** 1.2 : 0.022);
    K.add(sweep([[0.24, 0.84, 0.03], [0.39, 0.8, 0.08], [0.42, 0.62, 0.14], [0.25, 0.47, 0.18], [-0.06, 0.52, 0.2], [-0.3, 0.74, 0.21], [-0.44, 0.9, twin ? 0.22 : 0.14]], swell, 22, 9), P.pipe);
    if (twin) { K.chrome(cone(0.062, 0.03, 0.46, -0.68, 0.955, 0.22, 'x', 12).translate(0.68, -0.955, 0).rotateZ(-0.2).translate(-0.68, 0.955, 0)); end([-0.905, 1.0, 0.22], 0.06); } // a megaphone, swept up
    else { K.add(tube([-0.44, 0.92, 0.14], [-0.97, 1.06, 0.14], 0.046, 0.046, 10), DULL); end([-0.97, 1.06, 0.14], 0.046); }
  }
  // Chain, and the footrests
  K.iron([tube([-0.14, 0.64, -0.105], [R[0], R[1] + 0.085, -0.105], 0.012, 0.012, 4), tube([-0.14, 0.52, -0.105], [R[0], R[1] - 0.085, -0.105], 0.012, 0.012, 4)]).add(both((s) => tube([-0.3, 0.5, s * 0.13], [-0.3, 0.5, s * 0.25], 0.018, 0.018, 5)), BLACK);
  rider(K, twin ? { hip: [-0.44, 1.26], mid: [-0.3, 1.48], sh: [-0.1, 1.68], head: [0.08, 1.83], face: [0.97, -0.2], seat: 1.14, bar: 0.5, hang: 0.12, elbow: [0.1, 1.5, 0.46], hand: [B[0], B[1] + 0.02, 0.38], knee: [0.02, 1.0, 0.25], foot: [-0.26, 0.5, 0.21], toe: [-0.1, 0.48, 0.21] }
    : { hip: [-0.46, 1.42], mid: [-0.22, 1.62], sh: [0.06, 1.78], head: [0.25, 1.92], face: [0.95, -0.3], seat: 1.26, bar: 0.5, hang: 0.1, elbow: [0.2, 1.62, 0.46], hand: [B[0], B[1] + 0.02, 0.38], knee: [-0.1, 1.06, 0.22], foot: [-0.3, 0.52, 0.21], toe: [-0.14, 0.5, 0.21] }, P.kit);
}

const dirt = (o) => bike({
  finish: [0.4, 0, 0], tyre: 'dirt', wheelie: 0.42, shake: o.motor === 'volt' ? 0 : 1.6, whip: 1, ...o, big: BIG * (o.size || 1),
  wheels: o.era === 'twin' ? [{ x: 0.9, r: 0.44, w: 0.46, z: 0 }, { x: -0.82, r: 0.42, w: 0.64, z: 0 }] : [{ x: 0.95, r: 0.45, w: 0.46, z: 0 }, { x: -0.85, r: 0.42, w: 0.66, z: 0 }],
  art(A) {
    const twin = o.era === 'twin', old = o.era === 'old', [a, b] = o.trim, two = o.no.length > 1;
    A.front((g) => g.rect(-0.18, 1.03, 0.18, 1.6, o.plate).text(o.no, 0, twin ? 1.25 : 1.29, two ? 0.22 : 0.3, o.ink, { wide: 1.05 }));
    if (twin) A.side((g) => g.rect(-0.74, 0.66, -0.26, 1.05, o.plate).text(o.no, -0.5, 0.86, two ? 0.2 : 0.25, o.ink, { wide: 1.05 }).line([[0.42, 1.03], [0.1, 1.04], [-0.12, 1.02]], 0.085, a).line([[0.42, 1.03], [0.1, 1.04], [-0.12, 1.02]], 0.03, b)).top((g) => g.line([[0.44, 0], [-0.16, 0]], 0.1, a).line([[0.44, 0], [-0.16, 0]], 0.036, b));
    else {
      A.side((g) => g.poly([[-0.12, 1.15], [-0.88, 1.2], [-0.88, 0.94], [-0.46, 0.74], [-0.12, 0.88]], o.plate).text(o.no, -0.5, 0.98, two ? 0.2 : 0.25, o.ink, { wide: 1.05 }));
      if (old) A.side((g) => g.poly([[0.57, 1.1], [0.47, 1.28], [0.36, 1.28], [0.3, 1.14], [0.2, 1.16], [0.14, 1.02], [0.24, 0.98], [0.2, 0.92], [0.45, 0.92]], a).poly([[0.47, 1.16], [0.4, 1.16], [0.36, 1.04], [0.28, 1.06], [0.25, 0.97], [0.44, 0.96]], b)); // a jagged flash, as they wore then
      else A.side((g) => g.poly([[0.62, 1.12], [0.44, 1.3], [0.33, 1.29], [0.5, 1.1]], a).poly([[0.2, 0.88], [0.4, 0.78], [0.5, 0.86], [0.44, 0.93], [0.38, 0.87], [0.26, 0.95]], b));
      A.top((g) => g.line([[1.16, 0], [1.5, 0]], 0.3, a).line([[-1.14, 0], [-1.4, 0]], 0.3, a).line([[0.48, 0], [0.3, 0]], 0.09, b));
    }
    o.more?.(A);
  },
  build(K) { build(K, { ...o, wheels: this.wheels }); },
});
const kit = (o) => ({ glove: COAL, boot: WHITE, visor: 0x0b0d12, ...o });

export const MX_STYLES = [
  dirt({ // the big one: a 450 four-stroke in red, all shove off the line
    name: 'Holeshot', color: 0xd4241a, flop: 0xff6a4a, rim: 0x15161a, era: 'new', motor: 'four', size: 1.03, seat: COAL, plate: WHITE, ink: INK, no: '7', trim: [WHITE, COAL], guard: WHITE, spring: 0xd4241a, pad: 0xd4241a,
    fork: { c: 0x23252a, rough: 0.25, metal: 0.9 }, pipe: { c: 0x9c6a30, rough: 0.3, metal: 0.92 },
    kit: kit({ suit: 0xd4241a, leg: 0x1a1b1f, pad: WHITE, helmet: 0xd4241a, stripe: WHITE, peak: WHITE, spine: WHITE }),
  }),
  dirt({ // a 250 four-stroke in blue with white mudguards and blue rims: the one that does everything well
    name: 'Scrub', color: 0x1f4fc4, flop: 0x6f9bff, rim: 0x1c4fd0, era: 'new', motor: 'four', seat: 0x16347e, plate: WHITE, ink: INK, no: '21', trim: [WHITE, 0x0e1a3a], wings: WHITE, guard: WHITE, spring: 0xf2c318, pad: 0x1f4fc4,
    fork: { c: 0xd6a53c, rough: 0.22, metal: 0.95 }, pipe: { c: 0x8f8a84, rough: 0.3, metal: 0.9 },
    kit: kit({ suit: 0x1f4fc4, arm: WHITE, leg: WHITE, pad: 0x1f4fc4, glove: 0x1f4fc4, boot: 0x1a1b1f, helmet: WHITE, stripe: 0x1f4fc4, peak: 0x1f4fc4, spine: WHITE }),
  }),
  dirt({ // a 250 two-stroke from the 1990s: pink plastics, a purple seat, a white frame and a chrome pipe
    name: 'Kicker', color: 0xe0218a, flop: 0xff7cc0, rim: 0xd9dce0, era: 'old', motor: 'two', seat: 0x5a2ea6, frame: WHITE, plate: 0xf3d24a, ink: INK, no: '5', trim: [0xf3d24a, 0x5a2ea6], guard: WHITE, spring: 0xf3d24a, pad: 0x5a2ea6, pipe: CHROME,
    kit: kit({ suit: 0xe0218a, arm: 0x5a2ea6, leg: 0x5a2ea6, pad: 0xf3d24a, glove: 0xf3d24a, helmet: WHITE, stripe: 0xe0218a, peak: 0xe0218a, spine: 0xf3d24a }),
  }),
  dirt({ // a 125 two-stroke in yellow, black number boards and gold rims: small, light, and round a bend before the rest have braked
    name: 'Berm', color: 0xf2c318, flop: 0xffe680, rim: 0xd6a53c, era: 'new', motor: 'two', size: 0.95, seat: COAL, plate: COAL, ink: WHITE, no: '4', trim: [COAL, WHITE], guard: COAL, spring: WHITE,
    fork: { c: 0xc8ccd2, rough: 0.22, metal: 0.95 }, pipe: { c: 0x8f8a84, rough: 0.34, metal: 0.9 },
    kit: kit({ suit: 0xf2c318, arm: 0x1a1b1f, leg: 0x1a1b1f, pad: 0xf2c318, boot: 0x1a1b1f, helmet: 0xf2c318, stripe: COAL, peak: COAL, spine: COAL }),
  }),
  dirt({ // from the 1970s: an orange steel tank, white mudguards, round number plates, a shock absorber each side and a chrome megaphone
    name: 'Twinshock', color: 0xe8731a, flop: 0xffb060, finish: [0.28, 0.2, 0], rim: 0xd9dce0, era: 'twin', motor: 'two', size: 0.98, seat: COAL, wings: 0xf0ede4, plate: COAL, ink: WHITE, no: '31', trim: [COAL, WHITE], pipe: CHROME,
    kit: kit({ suit: 0xe8731a, arm: CREAM, leg: 0x1c1a18, glove: 0xa8733a, boot: 0x1c1a18, helmet: CREAM, stripe: 0xe8731a, peak: CREAM, visor: 0x1a1410, spine: CREAM }),
  }),
  dirt({ // electric: purple, with no pipe and no noise to speak of, and all of its shove there at once
    name: 'Hush', color: 0x6b3fd0, flop: 0xa98bff, rim: 0x15161a, era: 'new', motor: 'volt', seat: COAL, frame: 0x15161a, plate: WHITE, ink: INK, no: '9', trim: [0x2bc4b0, WHITE], guard: 0x6b3fd0, spring: 0x2bc4b0, pad: 0x2bc4b0,
    fork: { c: 0x23252a, rough: 0.25, metal: 0.9 },
    kit: kit({ suit: 0x6b3fd0, leg: 0x1a1b1f, pad: 0x2bc4b0, helmet: WHITE, stripe: 0x6b3fd0, peak: 0x6b3fd0, spine: 0x2bc4b0 }),
  }),
];
