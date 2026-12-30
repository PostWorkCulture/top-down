import * as THREE from 'three';
import { LITE, MOVE, both, box, coil, cyl, fewer, fin, loft, range, ring, sweep, tube } from './kit.js';
import { ALLOY, BIG, BLACK, CHROME, INK, SOFT, beam, bike, forks, frame, front, hub, hull, outfit, rider, shell } from './bikes.js';

// The ten motorbikes, all of them of the last few years and built for dirt and nothing else: tapered staggered knobs on
// 21"/19" wheels, upside-down factory forks, central piggyback shock, wave disc brakes, sculpted mudguards, crisp factory
// liveries, and an athletic rider in elbows-up attack posture wearing a streamlined full-face smooth-visor helmet.
//   motor    'four': DOHC four-stroke with heat-blued header & hex-oval silencer(s). 'two': two-stroke with hydroformed expansion chamber & kick-starter. 'volt': carbon battery & billet electric motor.
//   carbon   woven 2x2 twill carbon aero shroud winglets, fork guards, airbox & skid plate (Concept 4 works flagship perk)
//   led      flush recessed ice-white LED light bar in the upper brow of the front number board + slim red LED tail-slit
const WHITE = 0xf2efe6, COAL = 0x141416, SILVER = 0xc2c6cd, SLATE = 0x2b2e34, BOARD = [0.52, 0, 0], VINYL = [0.26, 0, 0];
const MAG = { c: 0x3b3e45, rough: 0.44, metal: 0.72 }, BRONZE_CASE = { c: 0x6b5f50, rough: 0.3, metal: 0.84 }, DULL = { ...ALLOY, rough: 0.28 }, CAST = { c: 0x2a2c32, rough: 0.48, metal: 0.65 }, GOLD = { c: 0xd0a238, rough: 0.26, metal: 0.92 }, COVER = { c: 0x9aa0aa, rough: 0.28, metal: 0.88 };

// Rider joints on the pegs (exact limb lengths tuned for ragdoll physics in test/falls.mjs, with helmet aimed cleanly ahead)
const STAND = {
  hip: [-0.48, 1.44], mid: [-0.23, 1.63], sh: [0.05, 1.79], head: [0.24, 1.93], face: [0.96, -0.26], seat: 1.26, bar: 0.5, hang: 0.1,
  elbow: [0.2, 1.63, 0.47], hand: [0.43, 1.432, 0.38], knee: [-0.1, 1.06, 0.22], foot: [-0.3, 0.52, 0.21], toe: [-0.14, 0.5, 0.21],
  sit: { hip: [-0.14, 1.37], mid: [0.03, 1.63], sh: [0.2, 1.84], head: [0.36, 1.98], elbow: [0.32, 1.68, 0.52], knee: [0.12, 0.93, 0.25] },
  out: { knee: [0.2, 0.94, 0.28], foot: [0.38, 0.47, 0.4], toe: [0.54, 0.52, 0.42], shin: [-0.358, 0.934] },
};

// Multi-faceted sculpted mudguard with crisp central spine ridge and stepped side skirts
const wing = (pts, t = 0.014, n = fewer(12, 7)) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, w]) => new THREE.Vector3(x, y, w)));
  return loft(range(n + 1, (i) => {
    const { x, y, z: w } = c.getPoint(i / n), d = w * 0.32, r = w * 0.16;
    return [[-w, y - t - d], [-w * 0.88, y + t * 0.15 - d * 0.48], [-w * 0.46, y + t * 0.85], [0, y + t + r], [w * 0.46, y + t * 0.85], [w * 0.88, y + t * 0.15 - d * 0.48], [w, y - t - d], [0, y + r - t * 0.8]].map(([z, h]) => [x, h, z]);
  }));
};

// Two-piece engine case cover with machined outer ring, anodised billet centre plug and titanium hex bolts
const cover = (K, x, y, z, s, r, outer, inner, plug, bolts = 6) => {
  K.add(cyl(r, 0.044, x, y, s * z, 'z', 14), outer).add(cyl(r * 0.84, 0.032, x, y, s * (z + 0.012), 'z', 14), inner);
  if (plug) K.add(cyl(r * 0.21, 0.018, x + r * 0.16, y + r * 0.18, s * (z + 0.026), 'z', 10), plug);
  if (!LITE) K.chrome(range(bolts, (k) => { const a = (k / bolts) * Math.PI * 2 + 0.35; return cyl(0.009, 0.018, x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, s * (z + 0.018), 'z', 6); }));
};

// Continuous heat-blued titanium header colour & port-localized thermal glow (light 6..7, driven by uHeader in car.js)
const pipeColor = (base) => {
  const B = new THREE.Color(base), C0 = new THREE.Color(0x3a64dc), C1 = new THREE.Color(0x7c46c4), C2 = new THREE.Color(0xc28a46), T = new THREE.Color();
  return (v) => {
    const d = Math.hypot(v.x - 0.23, v.y - 0.92);
    return d < 0.16 ? T.copy(C0).lerp(C1, d / 0.16) : d < 0.34 ? T.copy(C1).lerp(C2, (d - 0.16) / 0.18) : d < 0.56 ? T.copy(C2).lerp(B, (d - 0.34) / 0.22) : B;
  };
};
const pipeHeat = (px, py, reach = 0.21) => (v) => 6 + Math.max(0, 1 - Math.hypot(v.x - px, v.y - py) / reach) ** 1.3;

function build(K, P, G) {
  const four = P.motor === 'four', volt = P.motor === 'volt', [fw, rw] = P.wheels, R = [rw.x, rw.r], Y = P.head, [px, py] = P.pivot, B = [0.43, 1.415];
  const steel = { c: P.frame ?? 0x0d0d10, rough: 0.34, metal: 0.35 }, metal = P.frame ? steel : DULL, accent = P.hub ?? DULL, swing = MOVE.rear(px, py);
  const tint = (g, c, o) => K.tint(g, c, { rough: 0.38, crease: SOFT, ...o });

  // Front forks, CNC triple clamps, billet front hub and radial brake (all turns with the bars)
  let F; front(K, () => {
    F = forks(K, P, { high: P.fork, low: P.slider ?? CHROME, r: 0.035, guard: P.carbon ? 'carbon' : P.guard, brake: CAST, clamp: P.clamp ?? accent, cap: accent });
    hub(K, fw, accent, F.go);
  });
  const { at, tilt } = F;
  hub(K, rw, accent, swing);

  // Twin-spar hydroformed perimeter frame (or steel tube cradle) and rear subframe (carbon on works carbon bikes)
  K.add(tube([...at(0.765), 0], [...at(0.975), 0], 0.046, 0.046, 12), metal);
  if (P.frame) frame(K, [[[Y[0] - 0.02, Y[1] - 0.06, 0.03], [-0.2, 1.0, 0.09]], [[-0.2, 1.0, 0.09], [-0.29, 0.56, 0.125]], [[Y[0], Y[1] - 0.16, 0.035], [0.34, 0.44, 0.1]], [[0.34, 0.44, 0.1], [-0.2, 0.41, 0.12]], [[-0.2, 0.41, 0.12], [px, py - 0.05, 0.125]]], 0.027, steel);
  else {
    K.add(both((s) => beam([[Y[0] - 0.03, Y[1] - 0.07, s * 0.046], [0.22, 1.08, s * 0.125], [-0.14, 0.9, s * 0.142], [-0.26, 0.71, s * 0.136], [px, py - 0.04, s * 0.128]], [0.092, 0.074], 0.034)), metal);
    K.add([tube([Y[0] - 0.015, Y[1] - 0.15, 0], [0.35, 0.56, 0], 0.029, 0.025, 10), both((s) => sweep([[0.35, 0.57, s * 0.028], [0.31, 0.435, s * 0.092], [0.08, 0.40, s * 0.114], [-0.2, 0.41, s * 0.12], [px, py - 0.055, s * 0.125]], 0.02, 12, 7))], metal);
  }
  const subLook = P.carbon ? null : (P.frame ? steel : DULL);
  const subTubes = [[[-0.11, 0.96, 0.128], [-0.95, 1.14, 0.086]], [[-0.26, 0.7, 0.132], [-0.84, 1.1, 0.092]]];
  if (P.carbon) K.carbon(both((s) => subTubes.map(([a, b]) => tube([a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], 0.018, 0.016, 8))));
  else frame(K, subTubes, 0.018, subLook);

  // Tapered hydroformed swingarm with CNC recessed outer relief pockets, anodised axle blocks, rear caliper & scrolling 3D gold O-ring chain
  const cz = -0.128 * rw.w, cr = 0.192 * rw.r * 2 - 0.014, cs = [px + 0.14, py + 0.095], slope = Math.atan2(py - R[1], px - R[0]);
  K.add([both((s) => beam([[px, py, s * 0.13], [-0.55, (py + R[1]) * 0.5 + 0.01, s * 0.136], [R[0] + 0.03, R[1], s * 0.14]], [0.088, 0.062], 0.038, 4)), box(0.09, 0.068, 0.24, 0.016, px - 0.16, py - 0.02, 0)], { ...DULL, move: swing });
  if (!LITE) K.add(both((s) => box(0.26, 0.034, 0.01, 0.004, -0.56, (py + R[1]) * 0.5 + 0.01, s * 0.156, slope)), { ...(P.carbon ? accent : MAG), move: swing });
  K.add(both((s) => box(0.092, 0.062, 0.046, 0.012, R[0] - 0.005, R[1], s * 0.143)), { ...accent, move: swing });
  K.add(box(0.09, 0.064, 0.05, 0.014, R[0] + 0.115, R[1] + 0.105, 0.128 * rw.w, 0.7), { ...CAST, move: swing });

  const runs = [[[cs[0], cs[1] + 0.042, cz], [R[0], R[1] + cr, cz]], [[cs[0], cs[1] - 0.042, cz], [R[0], R[1] - cr, cz]]];
  K.add(runs.map((r) => beam(r, 0.017, 0.022, 1)), { ...GOLD, move: swing }).iron(cyl(0.05, 0.024, cs[0], cs[1], cz, 'z', 10));
  if (!LITE) runs.forEach(([a, b], idx) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], ang = Math.atan2(dy, dx), stepL = (idx ? -1 : 1) * Math.hypot(dx, dy) / 15;
    K.add(range(15, (k) => box(0.026, 0.026, 0.032, 0.004, a[0] + (dx * (k + 0.5)) / 15, a[1] + (dy * (k + 0.5)) / 15, cz, ang)), { c: 0xd4a438, rough: 0.28, metal: 0.9, move: MOVE.chain(px, py, stepL, ang) });
  });
  const guideGeo = [box(0.22, 0.02, 0.05, 0.006, px - 0.13, py + 0.04, -0.13, slope), box(0.105, 0.078, 0.048, 0.012, R[0] + 0.185, R[1] - 0.095, cz)];
  P.carbon ? K.carbon(guideGeo, { move: swing }) : K.dark(guideGeo, { rough: 0.55, move: swing });

  // Central monoshock with coloured coil spring, damper shaft, piggyback bronze/alloy gas reservoir and billet linkage
  K.add(coil([-0.32, 0.61, 0], [-0.21, 0.99, 0], 0.058, 6, 0.016), { c: P.spring, rough: 0.32, metal: 0.15 })
    .chrome(tube([-0.335, 0.56, 0], [-0.195, 1.04, 0], 0.028, 0.028, 10))
    .add(tube([-0.34, 0.92, 0.07], [-0.26, 1.045, 0.07], 0.027, 0.027, 12), P.fork ?? GOLD)
    .add(box(0.12, 0.05, 0.1, 0.012, px - 0.06, py - 0.05, 0, 0.3), CAST);

  // Tapered Fatbar handlebars, anodised bar risers, bar pad, waffle grips, anodised bar-ends, forged levers and control cables
  const bar = [[B[0] + 0.02, B[1] - 0.042, 0.07], [B[0] + 0.018, B[1] - 0.018, 0.16], [B[0], B[1], 0.3], [B[0] - 0.022, B[1] + 0.008, 0.47]];
  front(K, () => {
    K.add([tube([B[0] + 0.02, B[1] - 0.042, -0.07], [B[0] + 0.02, B[1] - 0.042, 0.07], 0.017, 0.017, 8), both((s) => [sweep(bar.map(([x, y, z]) => [x, y, s * z]), (t) => 0.017 - 0.003 * t, 10, 7), tube([B[0] + 0.018, B[1] - 0.018, s * 0.16], [B[0] + 0.018, B[1] - 0.018, 0], 0.010, 0.010, 5)])], P.bar ?? BLACK);
    K.add(both((s) => tube([Y[0] - 0.005, Y[1] + 0.02, s * 0.07], [B[0] + 0.02, B[1] - 0.042, s * 0.07], 0.022, 0.02, 8)), accent);
    tint(cyl(0.035, 0.2, B[0] + 0.02, B[1] - 0.018, 0, 'z', 14), P.pad ?? COAL, { rough: 0.65 });
    K.dark(both((s) => tube([B[0] - 0.004, B[1] + 0.002, s * 0.335], [B[0] - 0.022, B[1] + 0.008, s * 0.47], 0.024, 0.024, 10)), { rough: 0.78 });
    K.add(both((s) => cyl(0.026, 0.012, B[0] - 0.022, B[1] + 0.008, s * 0.476, 'z', 10)), accent);
    K.add(both((s) => sweep([[B[0] + 0.026, B[1] - 0.006, s * 0.295], [B[0] + 0.062, B[1] - 0.015, s * 0.34], [B[0] + 0.074, B[1] - 0.024, s * 0.44], [B[0] + 0.058, B[1] - 0.026, s * 0.455]], 0.0065, 8, 5)), ALLOY)
      .add([both((s) => box(0.03, 0.034, 0.038, 0.008, B[0] + 0.012, B[1] - 0.003, s * 0.3)), box(0.038, 0.038, 0.048, 0.01, B[0] + 0.034, B[1] + 0.012, 0.262), cyl(0.029, 0.044, B[0], B[1], 0.318, 'z', 8)], BLACK);
    if (P.hands) K.tint(both((s) => [box(0.022, 0.096, 0.168, 0.01, B[0] + 0.1, B[1] + 0.004, s * 0.4), sweep([[B[0] + 0.03, B[1] - 0.01, s * 0.27], [B[0] + 0.1, B[1] - 0.01, s * 0.33], [B[0] + 0.1, B[1] - 0.01, s * 0.47], [B[0] - 0.01, B[1] + 0.004, s * 0.5]], 0.010, 8, 5)]), P.hands, { rough: 0.45 });
    if (!LITE) K.dark([sweep([[B[0] + 0.04, B[1] - 0.01, 0.3], [Y[0] + 0.11, Y[1] + 0.04, 0.17], [Y[0] + 0.07, Y[1] - 0.16, 0.09], [0.3, 1.0, 0.06]], 0.0065, 10, 4), sweep([[B[0] + 0.04, B[1] - 0.01, -0.3], [Y[0] + 0.11, Y[1] + 0.03, -0.17], [Y[0] + 0.06, Y[1] - 0.18, -0.09], [0.22, 0.82, -0.1]], 0.0065, 10, 4)], { rough: 0.58 });
  });

  // Stadium front number board (or Roosta rally tower), optional recessed LED brow light bar, and sculpted mudguards
  if (P.tower) {
    K.paint(hull([[0.5, 1.47, 1.24, 0.06], [0.63, 1.57, 1.17, 0.1], [0.75, 1.6, 1.15, 0.112], [0.83, 1.58, 1.17, 0.1]], 5), { crease: 0.5 }).dark(box(0.03, 0.36, 0.165, 0.02, 0.836, 1.375, 0, -0.03), { c: 0x08080a, rough: 0.35 });
    K.lamp([cyl(0.046, 0.02, 0.853, 1.455, 0, 'x', 14), cyl(0.046, 0.02, 0.858, 1.33, 0, 'x', 14)], { c: 0xeaf2ff }).steel([ring(0.05, 0.008, 0.853, 1.455, 0, 'x', 14, 4), ring(0.05, 0.008, 0.858, 1.33, 0, 'x', 14, 4)]).add(both((s) => tube([Y[0] - 0.02, Y[1] - 0.05, s * 0.05], [0.6, 1.3, s * 0.07], 0.014, 0.014, 5)), BLACK);
    G.pane(hull([[0.57, 1.99, 1.95, 0.07], [0.63, 1.97, 1.8, 0.105], [0.71, 1.84, 1.64, 0.118], [0.79, 1.68, 1.58, 0.11]], 3.4), 0x0a1016, 0.16);
  } else front(K, () => {
    K.paint(fin([[-0.155, 0.178], [0.155, 0.178], [0.174, 0.055], [0.132, -0.132], [0.066, -0.208], [-0.066, -0.208], [-0.132, -0.132], [-0.174, 0.055]], 0.02, 0, 0.007).rotateY(Math.PI / 2).rotateZ(tilt - 0.05).translate(...at(0.905, 0.084), 0));
    if (P.led) { // flush recessed ice-white LED light bar in the upper brow of the number board, clear of the racing number
      const [lx, ly] = at(1.072, 0.084), [bx, by] = at(1.072, 0.093);
      K.carbon(box(0.025, 0.026, 0.20, 0.005, lx, ly, 0, tilt - 0.05)).lamp(box(0.014, 0.013, 0.174, 0.004, bx, by, 0, tilt - 0.05), { c: 0xdff2ff });
    }
  });
  const guards = [
    wing([[0.37, 1.02, 0.082], [0.62, 1.125, 0.122], [0.96, 1.175, 0.124], [1.26, 1.13, 0.098], [1.44, 1.055, 0.044]]),
    wing([[-0.56, 1.215, 0.116], [-0.88, 1.265, 0.118], [-1.16, 1.325, 0.094], [-1.35, 1.368, 0.048]]),
  ];
  const wear = (g) => (P.wings ? tint(g, P.wings, { crease: 0.55 }) : K.paint(g, { crease: 0.55 }));
  front(K, () => wear(guards[0])); wear(guards[1]);
  if (P.led) K.tail(box(0.03, 0.011, 0.084, 0.003, -1.30, 1.345, 0));

  // Fuel tank with anodised billet cap & breather hose, smooth sculpted radiator shrouds, optional carbon aero winglets, and finned radiators
  K.dark(hull([[0.48, 1.24, 1.05, 0.07], [0.34, 1.31, 1.0, 0.145], [0.14, 1.29, 1.0, 0.145], [-0.06, 1.23, 1.02, 0.128]], 3), { rough: 0.52, crease: SOFT })
    .add(cyl(0.042, 0.026, 0.33, 1.32, 0, 'y', 14), accent);
  if (!LITE) K.add(sweep([[0.33, 1.335, 0], [0.37, 1.375, 0], [0.43, 1.33, 0]], 0.0055, 8, 5), accent);
  K.paint(both((s) => shell([[0.65, 1.00, 0.94, 0.195, 0.205, 0.196], [0.53, 1.18, 0.82, 0.186, 0.23, 0.202], [0.37, 1.33, 0.78, 0.148, 0.238, 0.202], [0.18, 1.31, 0.88, 0.14, 0.224, 0.188], [0.0, 1.26, 0.99, 0.138, 0.196, 0.168], [-0.15, 1.205, 1.08, 0.138, 0.166, 0.148]], s, 0.015, fewer(14, 8))));
  if (P.carbon && !LITE) K.carbon(both((s) => box(0.20, 0.012, 0.062, 0.004, 0.49, 0.97, s * 0.234, 0.34, 0, s * 0.2)));
  if (!volt) K.dark(both((s) => box(0.054, 0.3, 0.112, 0.008, 0.41, 1.01, s * 0.144, 0.18)), { rough: 0.65 }).add(LITE ? [] : both((s) => range(6, (k) => box(0.013, 0.01, 0.104, 0.002, 0.438 - 0.008 * (k - 2.5), 1.014 + 0.048 * (k - 2.5), s * 0.145, 0.18))), DULL);

  // Ribbed gripper seat, sculpted side number panels, airbox (carbon on works carbon bikes) and rear shock mud-flap
  tint(hull([[0.3, 1.335, 1.22, 0.06], [0.05, 1.295, 1.14, 0.115], [-0.35, 1.232, 1.1, 0.134], [-0.7, 1.238, 1.12, 0.128], [-0.92, 1.268, 1.16, 0.098]], 3.4), P.seat, { rough: 0.86 });
  if (!LITE) K.add(range(7, (k) => box(0.016, 0.009, 0.19 - k * 0.008, 0.003, -0.10 - k * 0.105, 1.278 - k * 0.01 + Math.max(0, k - 4) * 0.02, 0)), P.seat === COAL ? { c: 0x0a0b0e, rough: 0.92 } : accent);
  K.paint(both((s) => shell([[-0.14, 1.195, 1.00, 0.148, 0.164, 0.15], [-0.42, 1.20, 0.88, 0.142, 0.182, 0.162], [-0.66, 1.215, 0.92, 0.135, 0.176, 0.158], [-0.88, 1.24, 1.08, 0.118, 0.142, 0.126], [-1.01, 1.258, 1.19, 0.098, 0.112, 0.10]], s, 0.014, fewer(14, 7))));
  P.carbon ? K.carbon(box(0.35, 0.21, 0.2, 0.03, -0.44, 0.95, 0)) : K.dark(box(0.35, 0.21, 0.2, 0.03, -0.44, 0.95, 0), { rough: 0.72 });
  K.dark(box(0.014, 0.31, 0.19, 0.004, -0.59, 0.8, 0, -0.22), { rough: 0.78 });

  // Detailed powerplant: electric carbon battery + finned billet motor, or finned 4-stroke / 2-stroke with two-piece covers & coolant hose
  if (volt) {
    K.carbon(box(0.52, 0.4, 0.25, 0.05, 0.1, 0.84, 0, -0.12)).tint(box(0.53, 0.05, 0.255, 0.012, 0.1, 0.84, 0, -0.12), P.trim[0], { rough: 0.35 });
    K.add([cyl(0.15, 0.2, -0.1, 0.57, 0, 'z', 20), range(5, (k) => ring(0.152, 0.008, -0.1, 0.57, (k - 2) * 0.04, 'z', 20, 4)), range(6, (k) => box(0.012, 0.07, 0.2, 0.002, 0.08 + k * 0.03, 0.6, 0))], DULL).iron(box(0.3, 0.12, 0.22, 0.03, 0.16, 0.55, 0)).tint(sweep([[0.02, 0.68, 0.13], [0.1, 0.62, 0.15], [0.2, 0.58, 0.13]], 0.016, 8, 6), 0xf07a1c);
    cover(K, -0.1, 0.57, 0.1, 1, 0.1, COVER, MAG, accent, 6); cover(K, -0.1, 0.57, 0.1, -1, 0.1, COVER, MAG, accent, 6);
  } else {
    K.add(hull(four ? [[0.27, 0.62, 0.5, 0.09], [0.16, 0.72, 0.45, 0.14], [-0.05, 0.74, 0.44, 0.15], [-0.24, 0.7, 0.47, 0.13], [-0.33, 0.62, 0.52, 0.08]] : [[0.24, 0.6, 0.5, 0.08], [0.14, 0.7, 0.45, 0.13], [-0.06, 0.71, 0.45, 0.14], [-0.22, 0.67, 0.48, 0.12], [-0.3, 0.6, 0.52, 0.08]], 3), MAG);
    cover(K, -0.075, 0.59, 0.132, 1, four ? 0.124 : 0.112, COVER, BRONZE_CASE, accent, 6);
    cover(K, 0.035, 0.59, 0.132, -1, four ? 0.098 : 0.088, COVER, MAG, accent, 5);
    K.add(cyl(0.048, 0.052, 0.18, 0.56, 0.142, 'z', 12), COVER).add(cyl(0.032, 0.02, 0.18, 0.56, 0.165, 'z', 10), accent).dark(box(0.16, 0.13, 0.04, 0.02, cs[0] + 0.01, cs[1], cz - 0.03), { rough: 0.6 });
    if (!LITE) K.dark(sweep([[0.19, 0.6, 0.145], [0.29, 0.75, 0.152], [0.38, 0.9, 0.146]], 0.013, 8, 6), { rough: 0.55 });
    if (four) {
      K.add([box(0.20, 0.22, 0.19, 0.026, 0.115, 0.82, 0, -0.1), box(0.24, 0.105, 0.215, 0.03, 0.135, 0.96, 0, -0.1)], { ...ALLOY, rough: 0.32 })
        .add(box(0.205, 0.052, 0.19, 0.02, 0.142, 1.028, 0, -0.1), P.twin ? accent : MAG)
        .dark(tube([-0.02, 0.91, 0], [-0.26, 0.945, 0], 0.048, 0.058, 10), { rough: 0.7 });
      if (!LITE) K.add(range(4, (k) => box(0.212, 0.009, 0.204, 0.002, 0.112 + (k - 1.5) * 0.004, 0.775 + k * 0.034, 0, -0.1)), DULL);
    } else {
      K.add([box(0.185, 0.17, 0.19, 0.026, 0.105, 0.78, 0, -0.12), box(0.205, 0.062, 0.205, 0.022, 0.118, 0.895, 0, -0.12)], { ...ALLOY, rough: 0.32 })
        .iron([cyl(0.034, 0.245, 0.195, 0.83, 0, 'z', 8), tube([0.125, 0.92, 0], [0.135, 0.99, 0], 0.015, 0.015, 6)])
        .dark([tube([0.132, 0.975, 0], [0.14, 1.03, 0], 0.022, 0.019, 6), tube([-0.01, 0.8, 0], [-0.26, 0.9, 0], 0.046, 0.058, 10)], { rough: 0.7 })
        .add(box(0.09, 0.12, 0.09, 0.02, -0.07, 0.8, 0.02, 0.35), COVER)
        .add(sweep([[-0.2, 0.62, 0.165], [-0.27, 0.76, 0.19], [-0.3, 0.92, 0.19], [-0.26, 0.95, 0.232]], 0.013, 8, 5), ALLOY);
      if (!LITE) K.add(range(4, (k) => box(0.198, 0.009, 0.202, 0.002, 0.102 + (k - 1.5) * 0.004, 0.745 + k * 0.03, 0, -0.12)), DULL);
    }
  }

  // Symmetrical hex-oval factory silencers with brushed sleeve, stainless rivet straps, conical woven carbon end-cap & subframe mount
  const hexLoop = (cx, cy, cz, rx, ry, sl) => {
    const ch = Math.cos(sl), sh = Math.sin(sl);
    return [[-ry, -rx * 0.46], [-ry * 0.46, -rx], [ry * 0.46, -rx], [ry, -rx * 0.46], [ry, rx * 0.46], [ry * 0.46, rx], [-ry * 0.46, rx], [-ry, rx * 0.46]].map(([dy, dz]) => [cx - dy * sh, cy + dy * ch, cz + dz]);
  };
  const can = (a, b, r, look, s = 1) => {
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]), u = [d[0] / l, d[1] / l], sl = Math.atan2(-u[1], -u[0]), rx = r * 0.74, ry = r * 1.02;
    const p = (k) => [a[0] + d[0] * k, a[1] + d[1] * k], e = [b[0] + u[0] * 0.072, b[1] + u[1] * 0.072, a[2]];
    const bodyGeo = loft([hexLoop(a[0] - u[0] * 0.08, a[1] - u[1] * 0.08, a[2], r * 0.4, r * 0.4, sl), hexLoop(a[0], a[1], a[2], rx, ry, sl), hexLoop(b[0], b[1], a[2], rx * 0.96, ry * 0.96, sl)]);
    P.carbon ? K.carbon(bodyGeo) : K.add(bodyGeo, look);
    K.carbon(loft([hexLoop(b[0], b[1], a[2], rx * 0.98, ry * 0.98, sl), hexLoop(e[0], e[1], a[2], rx * 0.56, ry * 0.56, sl)]))
      .dark(tube([e[0] - u[0] * 0.024, e[1] - u[1] * 0.024, a[2]], [e[0] + u[0] * 0.002, e[1] + u[1] * 0.002, a[2]], r * 0.42, r * 0.42, 10), { c: 0x050506 });
    if (!LITE) {
      K.steel([0.08, 0.92].map((k) => { const [qx, qy] = p(k), [rx2, ry2] = p(k + 0.026); return loft([hexLoop(qx, qy, a[2], rx * 1.02, ry * 1.02, sl), hexLoop(rx2, ry2, a[2], rx * 1.02, ry * 1.02, sl)]); }));
      const [mx, my] = p(0.54); K.add(tube([mx, my + 0.11, s * 0.10], [mx, my + 0.02, a[2] - s * 0.02], 0.01, 0.01, 6), DULL);
    }
    K.flame(e, [u[0], u[1], 0], r * 0.85, 0.5);
  };
  if (four) {
    const pBase = P.pipe?.c ?? 0x9a938a;
    K.add(sweep([[0.23, 0.94, 0.04], [0.40, 0.89, 0.115], [0.41, 0.74, 0.175], [0.30, 0.645, 0.198], [0.03, 0.66, 0.206], [-0.22, 0.755, 0.212], [-0.33, 0.815, 0.218]], 0.028, 16, 8), { ...(P.pipe ?? DULL), c: pipeColor(pBase), light: pipeHeat(0.23, 0.94, 0.21) });
    // Form-fitting curved woven carbon heat shield hugging the mid-pipe contour (never a floating rectangle)
    if (!LITE) K.carbon(shell([[0.15, 0.692, 0.625, 0.224, 0.233, 0.224], [0.01, 0.704, 0.636, 0.229, 0.238, 0.229], [-0.14, 0.758, 0.690, 0.231, 0.240, 0.231]], 1, 0.008, 8));
    can([-0.34, 0.82, 0.218], [-0.92, 1.00, 0.218], P.twin ? 0.066 : 0.073, P.can ?? DULL, 1);
    if (P.twin) {
      K.add(sweep([[-0.08, 0.70, 0.17], [-0.19, 0.745, 0.0], [-0.27, 0.79, -0.18], [-0.33, 0.815, -0.218]], 0.026, 14, 9), P.pipe ?? DULL);
      can([-0.34, 0.82, -0.218], [-0.92, 1.00, -0.218], 0.066, P.can ?? DULL, -1);
    }
  } else if (!volt) {
    const pBase = P.pipe?.c ?? 0x8f8a84;
    K.add(sweep([[0.23, 0.84, 0.03], [0.39, 0.8, 0.08], [0.42, 0.62, 0.14], [0.25, 0.47, 0.178], [-0.06, 0.52, 0.198], [-0.3, 0.74, 0.205], [-0.44, 0.9, 0.145]], (t) => (t < 0.82 ? 0.026 + 0.052 * Math.sin((Math.PI * t) / 0.82) ** 1.2 : 0.022), fewer(30, 16), fewer(14, 8)), { ...(P.pipe ?? DULL), c: pipeColor(pBase), light: pipeHeat(0.23, 0.84, 0.34) });
    can([-0.46, 0.925, 0.145], [-0.93, 1.05, 0.145], 0.05, P.can ?? DULL, 1);
  }

  // Form-fitting skid plate hugging the lower frame cradle (carbon on works carbon bikes)
  if (P.skid || P.carbon) {
    const skidGeo = [box(0.54, 0.02, 0.235, 0.006, 0.04, 0.388, 0), box(0.02, 0.20, 0.23, 0.006, 0.335, 0.47, 0, -0.42)];
    P.carbon ? K.carbon(skidGeo) : K.add(skidGeo, P.skid);
  }

  // Serrated footrests with brackets, gear shift lever on the left and rear brake pedal on the right
  K.add([both((s) => [box(0.084, 0.022, 0.098, 0.004, px + 0.012, py - 0.055, s * 0.198), tube([px, py - 0.05, s * 0.122], [px + 0.012, py - 0.055, s * 0.158], 0.016, 0.015, 6)]), sweep([[-0.1, 0.57, -0.16], [-0.05, 0.52, -0.2], [0.05, 0.5, -0.2]], 0.01, 6, 4), box(0.03, 0.028, 0.048, 0.008, 0.06, 0.5, -0.214), sweep([[px + 0.02, py - 0.04, 0.165], [-0.14, 0.445, 0.202], [-0.02, 0.475, 0.204]], 0.011, 6, 4), box(0.05, 0.016, 0.048, 0.004, -0.01, 0.475, 0.215)], DULL);
  rider(K, STAND, P.kit);
}

const dirt = (o) => bike({
  finish: [0.26, 0.38, 0], flake: 0.048, mix: [0.22, 0, 1.25, 0.92], tyre: 'dirt', wheelie: 0.42, shake: o.motor === 'volt' ? 0 : 1.6, ...o,
  big: BIG * (o.size || 1), pivot: [-0.29, 0.52], head: [0.5, 1.27], rider: STAND,
  wheels: [{ x: 0.955, r: 0.452, w: 0.43, z: 0, tyre: 'dirtFront' }, { x: -0.85, r: 0.422, w: 0.66, z: 0 }],
  art(A) {
    const [a, b] = o.trim, two = o.no.length > 1, fw = this.wheels[0], yc = fw.r + this.axis[1] * Math.hypot(this.head[0] - fw.x, this.head[1] - fw.r) * 0.905 - this.axis[0] * 0.084;
    const wingCol = o.wings ?? o.color;
    if (!o.tower) A.front((g) => g.poly([[-0.18, yc + 0.19], [0.18, yc + 0.19], [0.18, yc - 0.03], [0.13, yc - 0.14], [-0.13, yc - 0.14], [-0.18, yc - 0.03]], o.plate, BOARD)
      .poly([[-0.18, yc + 0.19], [0.18, yc + 0.19], [0.18, yc + 0.148], [-0.18, yc + 0.148]], o.color, VINYL)
      .text(o.no, 0, yc + (o.led ? -0.022 : 0.018), two ? 0.18 : 0.235, o.ink, { wide: 1.04 }));
    A.side((g) => g
      // Side number plate kept cleanly below the rear mudguard deck (y <= 1.215) so zero paint ever bleeds onto the rear fender
      .poly([[-0.14, 1.19], [-0.99, 1.215], [-1.01, 1.16], [-0.86, 1.02], [-0.62, 0.88], [-0.38, 0.86], [-0.15, 0.98]], o.plate, BOARD)
      .rect(-1.42, 1.22, -0.52, 1.44, wingCol, VINYL)
      .line([[-0.16, 1.185], [-0.98, 1.21]], 0.016, b, VINYL)
      .text(o.no, -0.52, 1.045, two ? 0.185 : 0.235, o.ink, { wide: 1.04 })
      // Factory diagonal radiator-shroud speed-block graphics, recessed air-extraction duct and subtle panel relief
      .poly([[0.67, 0.96], [0.54, 1.19], [0.36, 1.33], [0.16, 1.31], [0.39, 1.02], [0.50, 0.84]], a, o.carbon ? [0.4, 0.25, 0] : VINYL)
      .poly([[0.64, 1.02], [0.46, 0.83], [0.33, 0.91], [0.12, 1.15], [0.23, 1.21], [0.56, 1.10]], b, VINYL)
      .line([[0.12, 1.22], [0.54, 1.14]], 0.022, b, VINYL)
      .groove([[0.16, 1.18], [0.50, 1.06]], 0.032, 0.18)
      .vents(0.28, 0.42, 1.12, 1.155, 3, 0.02, 0x060709));
    A.top((g) => g
      .poly([[0.94, -0.058], [1.44, -0.024], [1.44, 0.024], [0.94, 0.058]], b, VINYL)
      .poly([[0.84, -0.068], [0.92, -0.06], [0.92, 0.06], [0.84, 0.068]], a, VINYL)
      .poly([[-0.98, -0.056], [-1.36, -0.022], [-1.36, 0.022], [-0.98, 0.056]], b, VINYL)
      .poly([[-0.88, -0.064], [-0.95, -0.058], [-0.95, 0.058], [-0.88, 0.064]], a, VINYL));
    outfit(A, STAND, o.kit, o.no); o.more?.(A);
  },
  build(K, H, G) { build(K, this, G); },
});
const kit = (o) => ({ glove: COAL, boot: COAL, visor: 0x162230, wear: true, shell: [0.15, 0.08], gleam: 0.45, ...o });

export const MX_STYLES = [
  dirt({ // the flagship works 450 four-stroke in emerald green: twin hex-oval silencers, carbon aero winglets & fork guards, and recessed front number-plate LED bar
    name: 'Trixy', color: 0x0f8a40, flop: 0x7dffa0, rim: 0x15161a, motor: 'four', size: 1.03, twin: true, carbon: true, led: true, seat: COAL, plate: COAL, ink: WHITE, no: '1', trim: [COAL, WHITE], guard: COAL, spring: 0x12a84c, pad: COAL,
    fork: { c: 0xc28c38, rough: 0.18, metal: 0.95 }, slider: { c: 0x171920, rough: 0.09, metal: 0.97 }, pipe: { c: 0xa8a29a, rough: 0.24, metal: 0.93 }, hub: { c: 0x12a84c, rough: 0.22, metal: 0.9 }, bar: { c: 0x8a8d93, rough: 0.28, metal: 0.9 },
    kit: kit({ suit: 0x0f8a40, arm: 0x181a20, leg: 0x16181e, pad: 0x12a84c, boot: 0x14161b, shin: 0x0f8a40, helmet: 0x13161b, stripe: 0x12a84c, band: WHITE }),
  }),
  dirt({ // a rally bike in pearl white, slate and silver: twin lamps and clear screen on a tower, handguards and alloy bash plate
    name: 'Roosta', color: 0xeeece6, flop: 0xa8c8ff, finish: [0.24, 0.12, 0], flake: 0.05, rim: 0x15161a, motor: 'four', size: 1.03, tower: true,
    more: (A) => A.side((g) => g.poly([[0.5, 1.3], [0.84, 1.22], [0.84, 1.3], [0.5, 1.4]], SLATE, VINYL).poly([[0.5, 1.26], [0.84, 1.18], [0.84, 1.2], [0.5, 1.28]], SILVER, VINYL)),
    hands: 0x101013, skid: { ...ALLOY, rough: 0.32 }, seat: COAL, plate: SLATE, ink: WHITE, no: '13', trim: [SLATE, SILVER], guard: 0x101013, spring: SILVER, pad: COAL,
    fork: { c: 0xd6a53c, rough: 0.18, metal: 0.95 }, pipe: { c: 0x9c968e, rough: 0.26, metal: 0.92 }, hub: { c: 0xc8ccd2, rough: 0.24, metal: 0.92 },
    kit: kit({ suit: 0xeeece6, leg: SLATE, pad: SILVER, glove: 0x16171a, boot: 0x181a20, helmet: 0xeeece6, stripe: SLATE, shin: SILVER, band: SLATE, ink: INK }),
  }),
  dirt({ // the big candy-red 450 powerhouse: all shove off the line
    name: 'Xero', color: 0xb5121b, flop: 0xff5a3c, rim: 0x15161a, motor: 'four', size: 1.03, seat: COAL, plate: WHITE, ink: INK, no: '7', trim: [WHITE, COAL], guard: WHITE, spring: 0xb5121b, pad: 0xb5121b, skid: { c: 0x1a1c20, rough: 0.48, metal: 0.35 },
    fork: { c: 0xc28c38, rough: 0.18, metal: 0.95 }, slider: { c: 0x171920, rough: 0.09, metal: 0.97 }, pipe: { c: 0xa48868, rough: 0.26, metal: 0.92 }, hub: { c: 0xc41620, rough: 0.22, metal: 0.9 },
    kit: kit({ suit: 0xb5121b, arm: 0x181a20, leg: 0x181a20, pad: WHITE, boot: WHITE, helmet: 0xb5121b, stripe: WHITE, band: WHITE, shin: 0xb5121b }),
  }),
  dirt({ // a 250 four-stroke in deep metallic blue with white mudguards and blue rims
    name: 'Scrub', color: 0x1a3fb4, flop: 0x5aa0ff, rim: 0x1c4fd0, motor: 'four', seat: 0x16347e, plate: WHITE, ink: INK, no: '21', trim: [WHITE, 0x0e1a3a], wings: WHITE, guard: WHITE, spring: SILVER, pad: 0x1a3fb4,
    fork: { c: 0xd6a53c, rough: 0.18, metal: 0.95 }, pipe: { c: 0x9a9690, rough: 0.26, metal: 0.92 }, hub: { c: 0x1e52d8, rough: 0.22, metal: 0.9 },
    kit: kit({ suit: 0x1a3fb4, arm: WHITE, leg: 0x181c26, pad: 0x2658e8, glove: 0x1a3fb4, boot: WHITE, shin: 0x1a3fb4, helmet: WHITE, stripe: 0x1a3fb4, band: WHITE }),
  }),
  dirt({ // a 250 two-stroke in metallic magenta and black on a black steel frame
    name: 'Klix', color: 0xc4157a, flop: 0xff78c0, rim: 0x15161a, motor: 'two', seat: COAL, frame: 0x121214, wings: COAL, plate: COAL, ink: WHITE, no: '5', trim: [COAL, WHITE], guard: COAL, spring: WHITE, pad: 0xc4157a, pipe: CHROME, hub: { c: 0xd41a86, rough: 0.22, metal: 0.9 },
    fork: { c: 0xc8ccd2, rough: 0.18, metal: 0.95 },
    kit: kit({ suit: 0xc4157a, arm: 0x181a20, leg: 0x16181e, pad: 0xd41a86, glove: 0x181a20, boot: 0x16181e, shin: 0xc4157a, helmet: 0xc4157a, stripe: COAL, band: WHITE }),
  }),
  dirt({ // a 125 two-stroke in metallic yellow with black number boards: small, light and sharp
    name: 'Bermo', color: 0xf0c010, flop: 0xfff0a0, rim: 0x15161a, motor: 'two', size: 0.95, seat: COAL, plate: COAL, ink: WHITE, no: '4', trim: [COAL, WHITE], guard: COAL, spring: WHITE, hub: { c: 0xf0c010, rough: 0.22, metal: 0.9 },
    fork: { c: 0xc8ccd2, rough: 0.18, metal: 0.95 }, pipe: { c: 0x9a948c, rough: 0.28, metal: 0.92 },
    kit: kit({ suit: 0xf0c010, arm: 0x181a20, leg: 0x16181e, pad: 0xf0c010, boot: 0x16181e, shin: 0xf0c010, helmet: 0xf0c010, stripe: COAL, band: COAL, ink: COAL }),
  }),
  dirt({ // a 350 four-stroke in metallic silver on a black steel frame
    name: 'Pinned', color: SILVER, flop: 0xeaf2ff, finish: [0.22, 0.85, 0], flake: 0.065, mix: [0.15, 0, 1.25, 1], rim: 0x15161a, motor: 'four', seat: COAL, frame: 0x121214, plate: COAL, ink: WHITE, no: '31', trim: [COAL, SLATE], guard: SLATE, spring: SILVER, pad: COAL, hub: { c: 0x9aa0a8, rough: 0.24, metal: 0.92 },
    fork: { c: 0x23252a, rough: 0.22, metal: 0.92 }, pipe: { c: 0x9a9690, rough: 0.26, metal: 0.92 },
    kit: kit({ suit: 0x969ca6, weave: [0.46, 0.5], arm: 0x181a20, leg: 0x16181e, pad: SILVER, boot: 0x16181e, shin: SILVER, helmet: SILVER, stripe: COAL, ink: COAL, band: COAL, shell: [0.16, 0.85], gleam: 0.8 }),
  }),
  dirt({ // electric works bike in deep metallic violet & teal, with carbon fork guards and recessed front number-plate LED bar
    name: 'Helix', color: 0x5b32c4, flop: 0xa98bff, rim: 0x15161a, motor: 'volt', led: true, seat: COAL, frame: 0x15161a, plate: WHITE, ink: INK, no: '9', trim: [0x2bc4b0, WHITE], guard: 0x5b32c4, spring: 0x2bc4b0, pad: 0x2bc4b0, hub: { c: 0x2bc4b0, rough: 0.22, metal: 0.9 },
    fork: { c: 0x23252a, rough: 0.22, metal: 0.92 }, slider: { c: 0x171920, rough: 0.09, metal: 0.97 },
    kit: kit({ suit: 0x5b32c4, arm: 0x181a20, leg: 0x16181e, pad: 0x2bc4b0, boot: 0x16181e, helmet: WHITE, stripe: 0x5b32c4, band: 0x2bc4b0, ink: 0x2bc4b0, shin: 0x2bc4b0 }),
  }),
  dirt({ // championship 450 four-stroke in metallic gold on a black steel frame
    name: 'Goldie', color: 0xc79a2e, flop: 0xfff0b0, finish: [0.22, 0.9, 0], flake: 0.06, mix: [0.15, 0, 1.25, 1], rim: 0x15161a, motor: 'four', size: 1.03, seat: COAL, frame: 0x121214, plate: COAL, ink: 0xe2ba4c, no: '3', trim: [COAL, 0xf3e3a8], guard: COAL, spring: 0xc79a2e, pad: COAL, hub: GOLD,
    fork: { c: 0xd6a53c, rough: 0.18, metal: 0.95 }, pipe: { c: 0xa49c90, rough: 0.24, metal: 0.93 }, bar: { c: 0xb08a30, rough: 0.26, metal: 0.92 }, can: { c: 0x23252a, rough: 0.28, metal: 0.88 },
    kit: kit({ suit: 0xc2952c, weave: [0.46, 0.55], arm: 0x181a20, leg: 0x16181e, pad: 0xd6a838, boot: 0x16181e, shin: 0xc79a2e, helmet: 0xc79a2e, stripe: COAL, ink: COAL, band: COAL, shell: [0.16, 0.9], gleam: 0.85 }),
  }),
  dirt({ // stealth 300 two-stroke in coal black & woven works carbon
    name: 'Blackout', color: 0x0e1014, flop: 0x8a96b0, finish: [0.26, 0.45, 0], flake: 0.02, mix: [0.5, 0, 1.25, 1], rim: 0x0d0d10, motor: 'two', carbon: true, seat: 0x0a0a0c, frame: 0x0b0b0d, plate: 0x0b0c0f, ink: 0x707580, no: '99', trim: [0x1e2025, 0x383c44], guard: 0x0b0c0f, spring: 0x262930, pad: 0x0b0c0f, hub: { c: 0x20232a, rough: 0.24, metal: 0.92 },
    fork: { c: 0x181a20, rough: 0.2, metal: 0.94 }, slider: { c: 0x111317, rough: 0.08, metal: 0.98 }, pipe: { c: 0x22252c, rough: 0.24, metal: 0.93 }, can: { c: 0x17181c, rough: 0.3, metal: 0.88 }, bar: { c: 0x101114, rough: 0.32, metal: 0.7 },
    kit: kit({ suit: 0x121418, arm: 0x0e1014, leg: 0x0e1014, pad: 0x24272f, glove: 0x0b0c0f, boot: 0x0e0f12, shin: 0x20232a, helmet: 0x0d0f13, stripe: 0x2a2e36, ink: 0x787d88, band: 0x2a2e36, shell: [0.16, 0.55], gleam: 0.55 }),
  }),
];
