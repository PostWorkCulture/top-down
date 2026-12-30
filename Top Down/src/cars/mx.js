import * as THREE from 'three';
import { LITE, MOVE, both, box, coil, cyl, fewer, fin, loft, range, ring, sweep, tube } from './kit.js';
import { ALLOY, BIG, BLACK, CHROME, INK, SOFT, beam, bike, forks, frame, front, hub, hull, outfit, rider, shell } from './bikes.js';

// The ten motorbikes, each with its own factory hardware, bespoke shroud livery, and athletic rider in a streamlined smooth-visor helmet:
//   motor      'four': DOHC four-stroke with heat-blued header & hex-oval silencer(s). 'two': two-stroke with hydroformed cone pipe & kick-starter. 'volt': structural carbon/billet battery & electric motor.
//   frame      a colour: ovalized chromoly steel trellis frame with composite boot-grip guards. None: twin hydroformed alloy perimeter spars.
//   carbon     woven 2x2 twill carbon aero shroud winglets, fork guards, airbox & skid plate
//   led        flush recessed LED light bar in the upper brow of the front number board + slim red LED tail-slit
//   discGuard  front brake rotor rock guard on the left fork lug
//   pipeStyle  'ti' (heat-blued titanium), 'chrome' (mirror nickel-chrome 2-stroke), 'cone' (welded works cone-pipe), 'stealth' (dark DLC gunmetal)
//   livery     bespoke factory graphic architecture per bike ('works', 'rally', 'wing', 'slash', 'zig', 'stripe', 'tech', 'volt', 'champ', 'stealth')
const WHITE = 0xf2efe6, COAL = 0x141416, SILVER = 0xc2c6cd, SLATE = 0x2b2e34, BOARD = [0.52, 0, 0], VINYL = [0.24, 0, 0], CARBON_ART = [0.4, 0.25, 0];
const MAG = { c: 0x3b3e45, rough: 0.44, metal: 0.72 }, BRONZE_CASE = { c: 0x6b5f50, rough: 0.3, metal: 0.84 }, DULL = { ...ALLOY, rough: 0.28 }, CAST = { c: 0x2a2c32, rough: 0.48, metal: 0.65 }, GOLD = { c: 0xd0a238, rough: 0.24, metal: 0.93 }, COVER = { c: 0x9aa0aa, rough: 0.28, metal: 0.88 };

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

// Exhaust pipe finish by style: heat-blued titanium, mirror nickel-chrome, hand-welded works cone-pipe, or dark DLC stealth titanium
const pipeColor = (base, style = 'ti') => {
  const B = new THREE.Color(base), T = new THREE.Color();
  if (style === 'stealth') {
    const P0 = new THREE.Color(0x282d42), P1 = new THREE.Color(0x362b3e);
    return (v) => { const d = Math.hypot(v.x - 0.23, v.y - 0.86); return d < 0.15 ? T.copy(P0).lerp(P1, d / 0.15) : d < 0.32 ? T.copy(P1).lerp(B, (d - 0.15) / 0.17) : B; };
  }
  if (style === 'chrome') {
    const C = new THREE.Color(0xd8dde6), P0 = new THREE.Color(0x4c6fe0), P1 = new THREE.Color(0xb88642);
    return (v) => { const d = Math.hypot(v.x - 0.23, v.y - 0.86); return d < 0.12 ? T.copy(P0).lerp(P1, d / 0.12) : d < 0.25 ? T.copy(P1).lerp(C, (d - 0.12) / 0.13) : C; };
  }
  if (style === 'cone') {
    const C0 = new THREE.Color(0x4264d8), C1 = new THREE.Color(0xb88240), W = new THREE.Color(0x4a4644);
    return (v) => {
      const d = Math.hypot(v.x - 0.23, v.y - 0.86);
      if (d < 0.14) return T.copy(C0).lerp(C1, d / 0.14);
      if (d < 0.28) return T.copy(C1).lerp(B, (d - 0.14) / 0.14);
      const seam = Math.abs(((v.x * 11 + v.y * 5) % 1 + 1) % 1 - 0.5);
      return seam < 0.055 ? T.copy(B).lerp(W, 0.55) : B;
    };
  }
  const C0 = new THREE.Color(0x3a64dc), C1 = new THREE.Color(0x7c46c4), C2 = new THREE.Color(0xc28a46);
  return (v) => {
    const d = Math.hypot(v.x - 0.23, v.y - 0.92);
    return d < 0.16 ? T.copy(C0).lerp(C1, d / 0.16) : d < 0.34 ? T.copy(C1).lerp(C2, (d - 0.16) / 0.18) : d < 0.56 ? T.copy(C2).lerp(B, (d - 0.34) / 0.22) : B;
  };
};
const pipeHeat = (px, py, reach = 0.21) => (v) => 6 + Math.max(0, 1 - Math.hypot(v.x - px, v.y - py) / reach) ** 1.3;

function build(K, P, G) {
  const four = P.motor === 'four', volt = P.motor === 'volt', [fw, rw] = P.wheels, R = [rw.x, rw.r], Y = P.head, [px, py] = P.pivot, B = [0.43, 1.415];
  const steel = { c: P.frame ?? 0x121317, rough: 0.30, metal: 0.45 }, metal = P.frame ? steel : DULL, accent = P.hub ?? DULL, swing = MOVE.rear(px, py);
  const tint = (g, c, o) => K.tint(g, c, { rough: 0.38, crease: SOFT, ...o });

  // Front forks, CNC triple clamps, billet front hub, radial brake, and optional front brake-disc rock guard
  let F; front(K, () => {
    F = forks(K, P, { high: P.fork, low: P.slider ?? CHROME, r: 0.035, guard: P.carbon ? 'carbon' : P.guard, brake: CAST, clamp: P.clamp ?? accent, cap: accent });
    hub(K, fw, accent, F.go);
    if (P.discGuard && !LITE) {
      const dg = new THREE.CylinderGeometry(0.215, 0.215, 0.032, 14, 1, false, Math.PI * 0.65, Math.PI * 0.95).rotateX(Math.PI / 2).translate(fw.x, fw.r, -0.092);
      K.tint(dg, P.discGuard, { rough: 0.34, move: F.go });
    }
  });
  const { at, tilt } = F;
  hub(K, rw, accent, swing);

  // Chassis: either ovalized chromoly steel trellis with forged head gussets & composite boot-grip guards, or twin-spar hydroformed alloy perimeter frame
  K.add(tube([...at(0.765), 0], [...at(0.975), 0], 0.046, 0.046, 12), metal);
  if (P.frame) {
    K.add(both((s) => [
      beam([[Y[0] - 0.02, Y[1] - 0.06, s * 0.034], [0.16, 1.12, s * 0.105], [-0.19, 0.98, s * 0.125], [-0.29, 0.56, s * 0.128]], [0.056, 0.048], 0.030, 5),
      sweep([[Y[0], Y[1] - 0.16, s * 0.032], [0.34, 0.44, s * 0.098], [0.08, 0.40, s * 0.116], [-0.2, 0.41, s * 0.122], [px, py - 0.05, s * 0.126]], 0.023, 12, 8),
      tube([0.16, 1.12, s * 0.105], [0.30, 0.54, s * 0.092], 0.018, 0.018, 8),
    ]), steel);
    // Ribbed composite boot-grip frame protectors above the footpegs
    if (!LITE) K.tint(both((s) => shell([[-0.08, 0.84, 0.62, 0.132, 0.138, 0.132], [-0.22, 0.88, 0.55, 0.134, 0.142, 0.134], [-0.32, 0.74, 0.52, 0.132, 0.138, 0.132]], s, 0.008, 6)), P.frameGuard ?? 0x1a1c22, { rough: 0.68 });
  } else {
    K.add(both((s) => beam([[Y[0] - 0.03, Y[1] - 0.07, s * 0.046], [0.22, 1.08, s * 0.125], [-0.14, 0.9, s * 0.142], [-0.26, 0.71, s * 0.136], [px, py - 0.04, s * 0.128]], [0.092, 0.074], 0.034)), metal);
    K.add([tube([Y[0] - 0.015, Y[1] - 0.15, 0], [0.35, 0.56, 0], 0.029, 0.025, 10), both((s) => sweep([[0.35, 0.57, s * 0.028], [0.31, 0.435, s * 0.092], [0.08, 0.40, s * 0.114], [-0.2, 0.41, s * 0.12], [px, py - 0.055, s * 0.125]], 0.02, 12, 7))], metal);
    if (P.frameGuard && !LITE) K.tint(both((s) => shell([[-0.10, 0.86, 0.64, 0.144, 0.150, 0.144], [-0.25, 0.82, 0.54, 0.138, 0.145, 0.138]], s, 0.007, 5)), P.frameGuard, { rough: 0.6 });
  }
  const subTubes = [[[-0.11, 0.96, 0.128], [-0.95, 1.14, 0.086]], [[-0.26, 0.7, 0.132], [-0.84, 1.1, 0.092]]];
  if (P.carbon) K.carbon(both((s) => subTubes.map(([a, b]) => tube([a[0], a[1], s * a[2]], [b[0], b[1], s * b[2]], 0.018, 0.016, 8))));
  else frame(K, subTubes, 0.018, P.frame ? steel : DULL);

  // Tapered hydroformed swingarm with CNC recessed outer relief pockets, anodised axle blocks, rear caliper & scrolling 3D gold O-ring chain
  const cz = -0.128 * rw.w, cr = 0.192 * rw.r * 2 - 0.014, cs = [px + 0.14, py + 0.095], slope = Math.atan2(py - R[1], px - R[0]);
  const armLook = P.blackArm ? { c: 0x181a20, rough: 0.3, metal: 0.8 } : DULL;
  K.add([both((s) => beam([[px, py, s * 0.13], [-0.55, (py + R[1]) * 0.5 + 0.01, s * 0.136], [R[0] + 0.03, R[1], s * 0.14]], [0.088, 0.062], 0.038, 4)), box(0.09, 0.068, 0.24, 0.016, px - 0.16, py - 0.02, 0)], { ...armLook, move: swing });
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

  // Tapered Fatbar handlebars, anodised risers, bar pad, waffle grips, anodised bar-ends, forged levers, sculpted rally handguards and cables
  const bar = [[B[0] + 0.02, B[1] - 0.042, 0.07], [B[0] + 0.018, B[1] - 0.018, 0.16], [B[0], B[1], 0.3], [B[0] - 0.022, B[1] + 0.008, 0.47]];
  front(K, () => {
    K.add([tube([B[0] + 0.02, B[1] - 0.042, -0.07], [B[0] + 0.02, B[1] - 0.042, 0.07], 0.017, 0.017, 8), both((s) => [sweep(bar.map(([x, y, z]) => [x, y, s * z]), (t) => 0.017 - 0.003 * t, 10, 7), tube([B[0] + 0.018, B[1] - 0.018, s * 0.16], [B[0] + 0.018, B[1] - 0.018, 0], 0.010, 0.010, 5)])], P.bar ?? BLACK);
    K.add(both((s) => tube([Y[0] - 0.005, Y[1] + 0.02, s * 0.07], [B[0] + 0.02, B[1] - 0.042, s * 0.07], 0.022, 0.02, 8)), accent);
    tint(cyl(0.035, 0.2, B[0] + 0.02, B[1] - 0.018, 0, 'z', 14), P.pad ?? COAL, { rough: 0.65 });
    K.dark(both((s) => tube([B[0] - 0.004, B[1] + 0.002, s * 0.335], [B[0] - 0.022, B[1] + 0.008, s * 0.47], 0.024, 0.024, 10)), { rough: 0.78 });
    K.add(both((s) => cyl(0.026, 0.012, B[0] - 0.022, B[1] + 0.008, s * 0.476, 'z', 10)), accent);
    K.add(both((s) => sweep([[B[0] + 0.026, B[1] - 0.006, s * 0.295], [B[0] + 0.062, B[1] - 0.015, s * 0.34], [B[0] + 0.074, B[1] - 0.024, s * 0.44], [B[0] + 0.058, B[1] - 0.026, s * 0.455]], 0.0065, 8, 5)), ALLOY)
      .add([both((s) => box(0.03, 0.034, 0.038, 0.008, B[0] + 0.012, B[1] - 0.003, s * 0.3)), box(0.038, 0.038, 0.048, 0.01, B[0] + 0.034, B[1] + 0.012, 0.262), cyl(0.029, 0.044, B[0], B[1], 0.318, 'z', 8)], BLACK);
    if (P.hands) {
      // Sculpted aerodynamic rally handguard shields on alloy bark-buster bars
      K.add(both((s) => sweep([[B[0] + 0.025, B[1] - 0.008, s * 0.26], [B[0] + 0.105, B[1] - 0.006, s * 0.33], [B[0] + 0.095, B[1] + 0.002, s * 0.47], [B[0] - 0.02, B[1] + 0.008, s * 0.485]], 0.009, 10, 5)), ALLOY);
      K.tint(both((s) => shell([[B[0] + 0.07, B[1] + 0.04, B[1] - 0.03, 0.31, 0.32, 0.31], [B[0] + 0.112, B[1] + 0.052, B[1] - 0.042, 0.38, 0.395, 0.38], [B[0] + 0.055, B[1] + 0.042, B[1] - 0.028, 0.47, 0.475, 0.47]], s, 0.008, 6)), P.hands, { rough: 0.32 });
    }
    if (!LITE) K.dark([sweep([[B[0] + 0.04, B[1] - 0.01, 0.3], [Y[0] + 0.11, Y[1] + 0.04, 0.17], [Y[0] + 0.07, Y[1] - 0.16, 0.09], [0.3, 1.0, 0.06]], 0.0065, 10, 4), sweep([[B[0] + 0.04, B[1] - 0.01, -0.3], [Y[0] + 0.11, Y[1] + 0.03, -0.17], [Y[0] + 0.06, Y[1] - 0.18, -0.09], [0.22, 0.82, -0.1]], 0.0065, 10, 4)], { rough: 0.58 });
  });

  // Dakar Rally Fairing Tower with GPS Roadbook & Raked Twin Projector LEDs (Roosta), or Stadium Front Number Board + Optional Recessed LED Brow
  if (P.tower) {
    // Raked aerodynamic Dakar rally cowling & side cheeks flowing seamlessly into the radiator shrouds (strictly x < 0.90 so frame vertices obey x < 0.93)
    const rake = 0.17, lampAt = (s, d = 0.013) => [0.852 - Math.sin(rake) * s + Math.cos(rake) * d, 1.39 + Math.cos(rake) * s + Math.sin(rake) * d];
    const [u1x, u1y] = lampAt(0.060), [u2x, u2y] = lampAt(-0.062);
    K.paint([
      hull([[0.45, 1.52, 1.24, 0.10], [0.62, 1.57, 1.20, 0.138], [0.76, 1.555, 1.23, 0.122], [0.832, 1.535, 1.25, 0.096]], 4.2),
      both((s) => shell([[0.835, 1.515, 1.24, 0.094, 0.110, 0.094], [0.72, 1.55, 1.15, 0.128, 0.166, 0.148], [0.56, 1.53, 1.13, 0.136, 0.198, 0.184], [0.40, 1.44, 1.20, 0.126, 0.198, 0.186]], s, 0.013, fewer(12, 7))),
    ], { crease: 0.55 })
      .carbon(box(0.032, 0.28, 0.176, 0.024, 0.852, 1.39, 0, rake))
      .lamp([cyl(0.046, 0.02, 0, 0, 0, 'x', 16).rotateZ(rake).translate(u1x, u1y, 0), cyl(0.038, 0.02, 0, 0, 0, 'x', 16).rotateZ(rake).translate(u2x, u2y, 0)], { c: 0xeaf4ff })
      .chrome([ring(0.050, 0.007, 0, 0, 0, 'x', 16, 5).rotateZ(rake).translate(u1x, u1y, 0), ring(0.042, 0.006, 0, 0, 0, 'x', 16, 5).rotateZ(rake).translate(u2x, u2y, 0)]);
    // Carbon navigation brace & illuminated Dakar digital roadbook / GPS tablet inside the cockpit
    K.carbon([both((s) => tube([Y[0] - 0.01, Y[1] + 0.02, s * 0.055], [0.63, 1.55, s * 0.075], 0.013, 0.012, 6)), box(0.035, 0.13, 0.16, 0.008, 0.585, 1.595, 0, 0.38)]);
    if (!LITE) K.glow(box(0.012, 0.10, 0.132, 0.003, 0.571, 1.60, 0, 0.38), 0x38d6a8);
    G.pane(hull([[0.53, 1.98, 1.93, 0.078], [0.61, 1.92, 1.75, 0.114], [0.72, 1.76, 1.58, 0.128], [0.82, 1.57, 1.48, 0.112]], 3.2), 0x0c141d, 0.22);
  } else front(K, () => {
    K.paint(fin([[-0.155, 0.178], [0.155, 0.178], [0.174, 0.055], [0.132, -0.132], [0.066, -0.208], [-0.066, -0.208], [-0.132, -0.132], [-0.174, 0.055]], 0.02, 0, 0.007).rotateY(Math.PI / 2).rotateZ(tilt - 0.05).translate(...at(0.905, 0.084), 0));
    if (P.led) {
      const [lx, ly] = at(1.072, 0.084), [bx, by] = at(1.072, 0.093);
      K.carbon(box(0.025, 0.026, 0.20, 0.005, lx, ly, 0, tilt - 0.05)).lamp(box(0.014, 0.013, 0.174, 0.004, bx, by, 0, tilt - 0.05), { c: P.led === true ? 0xdff2ff : P.led });
    }
  });

  // Sculpted mudguards: contrast-fender bikes (Scrub white, Klix coal, Bermo white tail) use molded plastic + 3D top racing spear so zero uFlop edge tint ever bleeds
  const guards = [
    wing([[0.37, 1.02, 0.082], [0.62, 1.125, 0.122], [0.96, 1.175, 0.124], [1.26, 1.13, 0.098], [1.44, 1.055, 0.044]]),
    wing([[-0.56, 1.215, 0.116], [-0.88, 1.265, 0.118], [-1.16, 1.325, 0.094], [-1.35, 1.368, 0.048]]),
  ];
  const fWing = P.frontWing ?? P.wings, rWing = P.rearWing ?? P.wings;
  if (fWing) {
    front(K, () => {
      tint(guards[0], fWing, { rough: 0.26, crease: 0.55 });
      if (!LITE) tint(wing([[0.86, 1.186, 0.046], [1.14, 1.168, 0.036], [1.42, 1.070, 0.016]], 0.003, 6), P.color, { rough: 0.24 });
    });
  } else front(K, () => K.paint(guards[0], { crease: 0.55 }));
  if (rWing) {
    tint(guards[1], rWing, { rough: 0.26, crease: 0.55 });
    if (!LITE) tint(wing([[-0.88, 1.281, 0.044], [-1.14, 1.339, 0.034], [-1.34, 1.380, 0.016]], 0.003, 5), P.rearSpear ?? P.color, { rough: 0.24 });
  } else P.carbonTail ? K.carbon(guards[1], { crease: 0.55 }) : K.paint(guards[1], { crease: 0.55 });
  if (P.led) K.tail(box(0.03, 0.011, 0.084, 0.003, -1.30, 1.345, 0));

  // Fuel tank with anodised billet cap & breather hose, smooth sculpted radiator shrouds, optional carbon aero winglets, and finned radiators
  K.dark(hull([[0.48, 1.24, 1.05, 0.07], [0.34, 1.31, 1.0, 0.145], [0.14, 1.29, 1.0, 0.145], [-0.06, 1.23, 1.02, 0.128]], 3), { rough: 0.52, crease: SOFT })
    .add(cyl(0.042, 0.026, 0.33, 1.32, 0, 'y', 14), accent);
  if (!LITE) K.add(sweep([[0.33, 1.335, 0], [0.37, 1.375, 0], [0.43, 1.33, 0]], 0.0055, 8, 5), accent);
  K.paint(both((s) => shell([[0.65, 1.00, 0.94, 0.195, 0.205, 0.196], [0.53, 1.18, 0.82, 0.186, 0.23, 0.202], [0.37, 1.33, 0.78, 0.148, 0.238, 0.202], [0.18, 1.31, 0.88, 0.14, 0.224, 0.188], [0.0, 1.26, 0.99, 0.138, 0.196, 0.168], [-0.15, 1.205, 1.08, 0.138, 0.166, 0.148]], s, 0.015, fewer(14, 8))));
  if (P.carbon && !LITE) K.carbon(both((s) => box(0.20, 0.012, 0.062, 0.004, 0.49, 0.97, s * 0.234, 0.34, 0, s * 0.2)));
  if (!volt) K.dark(both((s) => box(0.054, 0.3, 0.112, 0.008, 0.41, 1.01, s * 0.144, 0.18)), { rough: 0.65 }).add(LITE ? [] : both((s) => range(6, (k) => box(0.013, 0.01, 0.104, 0.002, 0.438 - 0.008 * (k - 2.5), 1.014 + 0.048 * (k - 2.5), s * 0.145, 0.18))), P.louvre ?? DULL);

  // Ribbed gripper seat, sculpted side number panels, airbox (carbon on works carbon bikes) and rear shock mud-flap
  tint(hull([[0.3, 1.335, 1.22, 0.06], [0.05, 1.295, 1.14, 0.115], [-0.35, 1.232, 1.1, 0.134], [-0.7, 1.238, 1.12, 0.128], [-0.92, 1.268, 1.16, 0.098]], 3.4), P.seat, { rough: 0.86 });
  if (!LITE) K.add(range(7, (k) => box(0.016, 0.009, 0.19 - k * 0.008, 0.003, -0.10 - k * 0.105, 1.278 - k * 0.01 + Math.max(0, k - 4) * 0.02, 0)), P.rib ? { c: P.rib, rough: 0.7 } : P.seat === COAL ? { c: 0x0a0b0e, rough: 0.92 } : accent);
  K.paint(both((s) => shell([[-0.14, 1.195, 1.00, 0.148, 0.164, 0.15], [-0.42, 1.20, 0.88, 0.142, 0.182, 0.162], [-0.66, 1.215, 0.92, 0.135, 0.176, 0.158], [-0.88, 1.24, 1.08, 0.118, 0.142, 0.126], [-1.01, 1.258, 1.19, 0.098, 0.112, 0.10]], s, 0.014, fewer(14, 7))));
  P.carbon ? K.carbon(box(0.35, 0.21, 0.2, 0.03, -0.44, 0.95, 0)) : K.dark(box(0.35, 0.21, 0.2, 0.03, -0.44, 0.95, 0), { rough: 0.72 });
  K.dark(box(0.014, 0.31, 0.19, 0.004, -0.59, 0.8, 0, -0.22), { rough: 0.78 });

  // Detailed powerplants:
  // 1) Electric Works (Helix): structural carbon/billet honeycomb battery pack with CNC cooling fins, glowing state-of-charge LED strip, twin HV cables & axial-flux motor
  if (volt) {
    K.carbon(box(0.50, 0.38, 0.24, 0.04, 0.11, 0.85, 0, -0.14))
      .add(both((s) => box(0.52, 0.045, 0.018, 0.008, 0.11, 0.96, s * 0.122, -0.14)), DULL)
      .add(both((s) => box(0.48, 0.036, 0.018, 0.006, 0.10, 0.72, s * 0.122, -0.14)), accent);
    if (!LITE) {
      K.add(both((s) => range(7, (k) => box(0.014, 0.19, 0.016, 0.003, -0.06 + k * 0.056, 0.84 - (k - 3) * 0.008, s * 0.123, -0.14))), DULL);
      K.glow(both((s) => box(0.22, 0.014, 0.008, 0.003, 0.14, 0.962, s * 0.132, -0.14)), 0x2bf0d8);
    }
    K.add([cyl(0.145, 0.21, -0.09, 0.57, 0, 'z', 18), range(5, (k) => ring(0.148, 0.007, -0.09, 0.57, (k - 2) * 0.042, 'z', 18, 4))], MAG)
      .iron(box(0.28, 0.11, 0.21, 0.025, 0.16, 0.55, 0))
      .tint([sweep([[0.01, 0.70, 0.125], [0.10, 0.63, 0.148], [0.21, 0.58, 0.128]], 0.014, 8, 6), sweep([[-0.03, 0.69, 0.125], [0.05, 0.61, 0.146], [0.16, 0.56, 0.126]], 0.012, 8, 6)], 0xf27218, { rough: 0.35 });
    cover(K, -0.09, 0.57, 0.105, 1, 0.102, COVER, accent, DULL, 6);
    cover(K, -0.09, 0.57, 0.105, -1, 0.102, COVER, accent, DULL, 6);
  } else {
    // 2) Combustion 4-stroke & 2-stroke crankcases, two-piece clutch/stator covers, water pump, finned barrel & anodised cylinder heads
    K.add(hull(four ? [[0.27, 0.62, 0.5, 0.09], [0.16, 0.72, 0.45, 0.14], [-0.05, 0.74, 0.44, 0.15], [-0.24, 0.7, 0.47, 0.13], [-0.33, 0.62, 0.52, 0.08]] : [[0.24, 0.6, 0.5, 0.08], [0.14, 0.7, 0.45, 0.13], [-0.06, 0.71, 0.45, 0.14], [-0.22, 0.67, 0.48, 0.12], [-0.3, 0.6, 0.52, 0.08]], 3), MAG);
    cover(K, -0.075, 0.59, 0.132, 1, four ? 0.124 : 0.112, COVER, P.clutch ?? BRONZE_CASE, accent, 6);
    cover(K, 0.035, 0.59, 0.132, -1, four ? 0.098 : 0.088, COVER, MAG, accent, 5);
    K.add(cyl(0.048, 0.052, 0.18, 0.56, 0.142, 'z', 12), COVER).add(cyl(0.032, 0.02, 0.18, 0.56, 0.165, 'z', 10), accent).dark(box(0.16, 0.13, 0.04, 0.02, cs[0] + 0.01, cs[1], cz - 0.03), { rough: 0.6 });
    if (!LITE) K.dark(sweep([[0.19, 0.6, 0.145], [0.29, 0.75, 0.152], [0.38, 0.9, 0.146]], 0.013, 8, 6), { rough: 0.55 });
    if (four) {
      K.add([box(0.20, 0.22, 0.19, 0.026, 0.115, 0.82, 0, -0.1), box(0.24, 0.105, 0.215, 0.03, 0.135, 0.96, 0, -0.1)], { ...ALLOY, rough: 0.32 })
        .add(box(0.205, 0.052, 0.19, 0.02, 0.142, 1.028, 0, -0.1), P.headCap ?? (P.twin ? accent : MAG))
        .dark(tube([-0.02, 0.91, 0], [-0.26, 0.945, 0], 0.048, 0.058, 10), { rough: 0.7 });
      if (!LITE) K.add(range(4, (k) => box(0.212, 0.009, 0.204, 0.002, 0.112 + (k - 1.5) * 0.004, 0.775 + k * 0.034, 0, -0.1)), DULL);
    } else {
      // 2-stroke finned barrel, anodised billet cylinder head & power-valve cap, reed/carb intake and alloy kick-starter
      K.add(box(0.185, 0.17, 0.19, 0.026, 0.105, 0.78, 0, -0.12), { ...ALLOY, rough: 0.32 })
        .add(box(0.205, 0.058, 0.205, 0.022, 0.118, 0.895, 0, -0.12), accent)
        .add(box(0.056, 0.052, 0.032, 0.01, 0.175, 0.81, 0.102, -0.12), accent)
        .iron([cyl(0.034, 0.245, 0.195, 0.83, 0, 'z', 8), tube([0.125, 0.92, 0], [0.135, 0.99, 0], 0.015, 0.015, 6)])
        .dark([tube([0.132, 0.975, 0], [0.14, 1.03, 0], 0.022, 0.019, 6), tube([-0.01, 0.8, 0], [-0.26, 0.9, 0], 0.046, 0.058, 10)], { rough: 0.7 })
        .add(box(0.09, 0.12, 0.09, 0.02, -0.07, 0.8, 0.02, 0.35), COVER)
        .add(sweep([[-0.2, 0.62, 0.165], [-0.27, 0.76, 0.19], [-0.3, 0.92, 0.19], [-0.26, 0.95, 0.232]], 0.013, 8, 5), ALLOY);
      if (!LITE) K.add(range(4, (k) => box(0.198, 0.009, 0.202, 0.002, 0.102 + (k - 1.5) * 0.004, 0.745 + k * 0.03, 0, -0.12)), DULL);
    }
  }

  // Symmetrical hex-oval factory silencers with brushed or carbon sleeve, rivet bands, conical carbon end-cap & subframe mount
  const hexLoop = (cx, cy, cz, rx, ry, sl) => {
    const ch = Math.cos(sl), sh = Math.sin(sl);
    return [[-ry, -rx * 0.46], [-ry * 0.46, -rx], [ry * 0.46, -rx], [ry, -rx * 0.46], [ry, rx * 0.46], [ry * 0.46, rx], [-ry * 0.46, rx], [-ry, rx * 0.46]].map(([dy, dz]) => [cx - dy * sh, cy + dy * ch, cz + dz]);
  };
  const can = (a, b, r, look, s = 1) => {
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]), u = [d[0] / l, d[1] / l], sl = Math.atan2(-u[1], -u[0]), rx = r * 0.74, ry = r * 1.02;
    const p = (k) => [a[0] + d[0] * k, a[1] + d[1] * k], e = [b[0] + u[0] * 0.072, b[1] + u[1] * 0.072, a[2]];
    const bodyGeo = loft([hexLoop(a[0] - u[0] * 0.08, a[1] - u[1] * 0.08, a[2], r * 0.4, r * 0.4, sl), hexLoop(a[0], a[1], a[2], rx, ry, sl), hexLoop(b[0], b[1], a[2], rx * 0.96, ry * 0.96, sl)]);
    (P.carbon || P.carbonCan) ? K.carbon(bodyGeo) : K.add(bodyGeo, look);
    K.carbon(loft([hexLoop(b[0], b[1], a[2], rx * 0.98, ry * 0.98, sl), hexLoop(e[0], e[1], a[2], rx * 0.56, ry * 0.56, sl)]))
      .dark(tube([e[0] - u[0] * 0.024, e[1] - u[1] * 0.024, a[2]], [e[0] + u[0] * 0.002, e[1] + u[1] * 0.002, a[2]], r * 0.42, r * 0.42, 10), { c: 0x050506 });
    if (!LITE) {
      const bandLook = P.goldCanBand ? GOLD : { c: 0x8e929a, rough: 0.3, metal: 0.92 };
      K.add([0.08, 0.92].map((k) => { const [qx, qy] = p(k), [rx2, ry2] = p(k + 0.026); return loft([hexLoop(qx, qy, a[2], rx * 1.02, ry * 1.02, sl), hexLoop(rx2, ry2, a[2], rx * 1.02, ry * 1.02, sl)]); }), bandLook);
      const [mx, my] = p(0.54); K.add(tube([mx, my + 0.11, s * 0.10], [mx, my + 0.02, a[2] - s * 0.02], 0.01, 0.01, 6), DULL);
    }
    K.flame(e, [u[0], u[1], 0], r * 0.85, 0.5);
  };
  if (four) {
    const pBase = P.pipe?.c ?? 0x9a938a;
    K.add(sweep([[0.23, 0.94, 0.04], [0.40, 0.89, 0.115], [0.41, 0.74, 0.175], [0.30, 0.645, 0.198], [0.03, 0.66, 0.206], [-0.22, 0.755, 0.212], [-0.33, 0.815, 0.218]], 0.028, 16, 8), { ...(P.pipe ?? DULL), c: pipeColor(pBase, P.pipeStyle || 'ti'), light: pipeHeat(0.23, 0.94, 0.21) });
    if (!LITE) K.carbon(shell([[0.15, 0.692, 0.625, 0.224, 0.233, 0.224], [0.01, 0.704, 0.636, 0.229, 0.238, 0.229], [-0.14, 0.758, 0.690, 0.231, 0.240, 0.231]], 1, 0.008, 8));
    can([-0.34, 0.82, 0.218], [-0.92, 1.00, 0.218], P.twin ? 0.066 : 0.073, P.can ?? DULL, 1);
    if (P.twin) {
      K.add(sweep([[-0.08, 0.70, 0.17], [-0.19, 0.745, 0.0], [-0.27, 0.79, -0.18], [-0.33, 0.815, -0.218]], 0.026, 14, 9), P.pipe ?? DULL);
      can([-0.34, 0.82, -0.218], [-0.92, 1.00, -0.218], 0.066, P.can ?? DULL, -1);
    }
  } else if (!volt) {
    const pBase = P.pipe?.c ?? 0x9a948c;
    K.add(sweep([[0.23, 0.84, 0.03], [0.39, 0.8, 0.08], [0.42, 0.62, 0.14], [0.25, 0.47, 0.178], [-0.06, 0.52, 0.198], [-0.3, 0.74, 0.205], [-0.44, 0.9, 0.145]], (t) => (t < 0.82 ? 0.026 + 0.052 * Math.sin((Math.PI * t) / 0.82) ** 1.2 : 0.022), fewer(28, 16), fewer(13, 8)), { ...(P.pipe ?? DULL), c: pipeColor(pBase, P.pipeStyle || 'cone'), light: pipeHeat(0.23, 0.84, 0.19) });
    // Form-fitting woven carbon rock guard hugging the swollen 2-stroke expansion belly
    if (!LITE) K.carbon(shell([[0.32, 0.545, 0.445, 0.205, 0.222, 0.198], [0.10, 0.555, 0.445, 0.232, 0.250, 0.225], [-0.14, 0.635, 0.535, 0.234, 0.248, 0.224]], 1, 0.008, 8));
    can([-0.46, 0.925, 0.145], [-0.91, 1.045, 0.145], 0.05, P.can ?? DULL, 1);
  }

  // Skid plate: rally bash-plate with cooling slots on Roosta, woven carbon on works carbon bikes, or satin composite
  if (P.skid || P.carbon) {
    const skidGeo = P.tower
      ? [box(0.56, 0.024, 0.255, 0.008, 0.05, 0.386, 0), box(0.024, 0.24, 0.25, 0.008, 0.355, 0.485, 0, -0.44), both((s) => box(0.32, 0.08, 0.016, 0.005, 0.12, 0.435, s * 0.128, -0.1))]
      : [box(0.54, 0.02, 0.235, 0.006, 0.04, 0.388, 0), box(0.02, 0.20, 0.23, 0.006, 0.335, 0.47, 0, -0.42)];
    P.carbon ? K.carbon(skidGeo) : K.add(skidGeo, P.skid);
  }

  // Serrated footrests with brackets, gear shift lever on the left and rear brake pedal on the right
  K.add([both((s) => [box(0.084, 0.022, 0.098, 0.004, px + 0.012, py - 0.055, s * 0.198), tube([px, py - 0.05, s * 0.122], [px + 0.012, py - 0.055, s * 0.158], 0.016, 0.015, 6)]), sweep([[-0.1, 0.57, -0.16], [-0.05, 0.52, -0.2], [0.05, 0.5, -0.2]], 0.01, 6, 4), box(0.03, 0.028, 0.048, 0.008, 0.06, 0.5, -0.214), sweep([[px + 0.02, py - 0.04, 0.165], [-0.14, 0.445, 0.202], [-0.02, 0.475, 0.204]], 0.011, 6, 4), box(0.05, 0.016, 0.048, 0.004, -0.01, 0.475, 0.215)], DULL);
  rider(K, STAND, P.kit);
}

// Ten distinct factory shroud & mudguard graphic patterns so every bike on the grid has its own unmistakable silhouette
function paintLivery(g, kind, a, b, o) {
  const lowFin = o.carbon ? CARBON_ART : VINYL;
  if (kind === 'rally') {
    // Dakar Rally Raid: slate & silver compass chevron bands + red-orange rally waypoint stripe sweeping seamlessly from tower across shrouds
    g.poly([[0.86, 1.34], [0.83, 1.47], [0.22, 1.26], [0.35, 1.10]], a, VINYL)
      .poly([[0.85, 1.25], [0.86, 1.31], [0.34, 1.07], [0.44, 0.96]], b, VINYL)
      .line([[0.82, 1.48], [0.18, 1.27]], 0.022, 0xe04828, VINYL)
      .text('13', 0.67, 1.36, 0.115, WHITE, { wide: 1.05 })
      .vents(0.32, 0.46, 1.08, 1.115, 3, 0.02, 0x16181d);
  } else if (kind === 'wing') {
    // Xero (#7): sweeping Honda/GasGas-style white lightning wing & coal lower intake scoop over candy red
    g.poly([[0.64, 1.06], [0.42, 1.28], [0.06, 1.25], [0.28, 1.14], [0.54, 0.96]], b, VINYL)
      .poly([[0.66, 0.94], [0.54, 0.96], [0.34, 1.11], [0.45, 0.80]], a, VINYL)
      .line([[0.61, 1.12], [0.39, 1.30], [0.04, 1.27]], 0.02, a, VINYL)
      .vents(0.28, 0.40, 1.17, 1.20, 3, 0.02, 0x090a0d);
  } else if (kind === 'slash') {
    // Scrub (#21): crisp Yamaha/Husky horizontal speed-blocks in white & deep navy across royal blue
    g.poly([[0.63, 1.06], [0.14, 1.24], [0.04, 1.16], [0.56, 0.96]], a, VINYL)
      .poly([[0.57, 0.95], [0.20, 1.09], [0.34, 0.86], [0.48, 0.82]], b, VINYL)
      .slashes(0.24, 0.44, 1.14, 1.20, 4, 0.022, b, VINYL);
  } else if (kind === 'zig') {
    // Klix (#5): aggressive 2-stroke electric razor-chevron in coal black & crisp white over vivid magenta
    g.poly([[0.66, 0.98], [0.48, 0.81], [0.30, 0.94], [0.44, 1.12], [0.18, 1.22], [0.34, 1.31]], a, VINYL)
      .line([[0.62, 1.03], [0.42, 1.14], [0.16, 1.23]], 0.028, b, VINYL)
      .line([[0.58, 0.96], [0.38, 1.07], [0.12, 1.16]], 0.014, b, VINYL);
  } else if (kind === 'stripe') {
    // Bermo (#4): RM/Heritage 125 factory cobalt-navy & white speed-wing with scarlet flash & drilled 125 airbox vents over hi-vis citrus lemon
    g.poly([[0.64, 1.03], [0.38, 1.27], [0.06, 1.24], [0.16, 1.13], [0.54, 0.92]], b, VINYL)
      .poly([[0.58, 0.95], [0.30, 1.10], [0.12, 1.09], [0.44, 0.82]], a, VINYL)
      .line([[0.62, 1.07], [0.37, 1.29], [0.05, 1.26]], 0.022, 0xe02820, VINYL)
      .slashes(0.20, 0.46, 1.14, 1.21, 4, 0.02, a, VINYL)
      .vents(-0.56, -0.38, 0.98, 1.02, 4, 0.018, 0x102254);
  } else if (kind === 'tech') {
    // Pinned (#31): precision European twin-chevron technical slate & coal stripes with white pin-lines over liquid silver
    g.poly([[0.65, 1.00], [0.46, 1.23], [0.36, 1.23], [0.54, 0.96], [0.38, 0.83], [0.48, 0.83]], a, VINYL)
      .poly([[0.51, 1.02], [0.33, 1.25], [0.24, 1.25], [0.41, 0.99]], b, VINYL)
      .line([[0.48, 1.23], [0.66, 0.99]], 0.014, WHITE, VINYL);
  } else if (kind === 'volt') {
    // Helix (#9): futuristic cyber-teal & white angular circuit blade over deep metallic violet
    g.poly([[0.64, 1.04], [0.45, 1.26], [0.14, 1.27], [0.28, 1.17], [0.53, 0.98]], a, VINYL)
      .poly([[0.56, 0.97], [0.32, 1.14], [0.18, 1.13], [0.44, 0.86]], b, VINYL)
      .line([[0.43, 1.22], [0.16, 1.23]], 0.018, b, VINYL);
  } else if (kind === 'champ') {
    // Goldie (#3): championship black & woven-carbon lower wing with cream-gold laurel pinstripes over 24k metallic gold
    g.poly([[0.66, 0.98], [0.48, 0.80], [0.24, 0.95], [0.06, 1.18], [0.20, 1.23], [0.54, 1.06]], a, CARBON_ART)
      .line([[0.08, 1.20], [0.55, 1.08]], 0.026, b, VINYL)
      .line([[0.12, 1.25], [0.57, 1.13]], 0.012, a, VINYL);
  } else if (kind === 'stealth') {
    // Blackout (#99): tonal woven-carbon lower wing & dark gunmetal ghosted stealth blades over obsidian black
    g.poly([[0.66, 0.97], [0.47, 0.81], [0.24, 0.96], [0.10, 1.15], [0.48, 1.08]], a, CARBON_ART)
      .line([[0.12, 1.18], [0.56, 1.08]], 0.022, b, VINYL)
      .slashes(0.26, 0.46, 1.10, 1.15, 3, 0.02, b, VINYL);
  } else {
    // Trixy (#1) Works: classic emerald/carbon/white factory speed-wedge
    g.poly([[0.67, 0.96], [0.54, 1.19], [0.36, 1.33], [0.16, 1.31], [0.39, 1.02], [0.50, 0.84]], a, lowFin)
      .poly([[0.64, 1.02], [0.46, 0.83], [0.33, 0.91], [0.12, 1.15], [0.23, 1.21], [0.56, 1.10]], b, VINYL)
      .line([[0.12, 1.22], [0.54, 1.14]], 0.022, b, VINYL)
      .vents(0.28, 0.42, 1.12, 1.155, 3, 0.02, 0x060709);
  }
  g.groove([[0.16, 1.18], [0.50, 1.06]], 0.03, 0.2);
}

const dirt = (o) => bike({
  // Polymer motocross plastics use glossy clearcoat without discrete glitter flakes (only liquid-metal Pinned & Goldie set flake > 0)
  finish: [0.24, 0.08, 0], flake: 0, mix: [0.20, 0, 1.25, 0.94], tyre: 'dirt', wheelie: 0.42, shake: o.motor === 'volt' ? 0 : o.motor === 'two' ? 0.38 : 0.32, ...o,
  big: BIG * (o.size || 1), pivot: [-0.29, 0.52], head: [0.5, 1.27], rider: STAND,
  wheels: [{ x: 0.955, r: 0.452, w: 0.43, z: 0, tyre: 'dirtFront' }, { x: -0.85, r: 0.422, w: 0.66, z: 0 }],
  art(A) {
    const [a, b] = o.trim, two = o.no.length > 1, fw = this.wheels[0], yc = fw.r + this.axis[1] * Math.hypot(this.head[0] - fw.x, this.head[1] - fw.r) * 0.905 - this.axis[0] * 0.084;
    if (!o.tower) A.front((g) => g.poly([[-0.18, yc + 0.19], [0.18, yc + 0.19], [0.18, yc - 0.03], [0.13, yc - 0.14], [-0.13, yc - 0.14], [-0.18, yc - 0.03]], o.plate, BOARD)
      .poly([[-0.18, yc + 0.19], [0.18, yc + 0.19], [0.18, yc + 0.148], [-0.18, yc + 0.148]], o.color, VINYL)
      .text(o.no, 0, yc + (o.led ? -0.022 : -0.012), two ? 0.18 : 0.23, o.ink, { wide: 1.04 }));
    A.side((g) => {
      // Side number plate kept cleanly below the rear mudguard deck (y <= 1.215) so zero paint ever bleeds onto the rear fender
      g.poly([[-0.14, 1.19], [-0.99, 1.215], [-1.01, 1.16], [-0.86, 1.02], [-0.62, 0.88], [-0.38, 0.86], [-0.15, 0.98]], o.plate, BOARD)
        .line([[-0.16, 1.185], [-0.98, 1.21]], 0.016, b, VINYL)
        .text(o.no, -0.56, 1.048, two ? 0.185 : 0.235, o.ink, { wide: 1.04 });
      paintLivery(g, o.livery || 'works', a, b, o);
    });
    A.top((g) => {
      if (!(o.frontWing ?? o.wings)) g.poly([[0.94, -0.056], [1.44, -0.022], [1.44, 0.022], [0.94, 0.056]], b, VINYL)
        .poly([[0.84, -0.066], [0.92, -0.058], [0.92, 0.058], [0.84, 0.066]], a, VINYL);
      if (!(o.rearWing ?? o.wings)) g.poly([[-0.98, -0.054], [-1.36, -0.020], [-1.36, 0.020], [-0.98, 0.054]], b, VINYL)
        .poly([[-0.88, -0.062], [-0.95, -0.056], [-0.95, 0.056], [-0.88, 0.062]], a, VINYL);
    });
    outfit(A, STAND, o.kit, o.no); o.more?.(A);
  },
  build(K, H, G) { build(K, this, G); },
});
const kit = (o) => ({ glove: COAL, boot: COAL, visor: 0x162230, wear: true, shell: [0.15, 0.08], gleam: 0.45, ...o });

export const MX_STYLES = [
  dirt({ // #1 Trixy — emerald green 450 works flagship: twin hex-oval carbon-tip silencers, carbon aero winglets & fork guards, recessed front LED bar
    name: 'Trixy', livery: 'works', color: 0x0f8a40, flop: 0x7dffa0, rim: 0x15161a, motor: 'four', size: 1.03, twin: true, carbon: true, carbonTail: true, led: true,
    seat: COAL, rib: 0x12a84c, plate: COAL, ink: WHITE, no: '1', trim: [COAL, WHITE], guard: COAL, spring: 0x12a84c, pad: COAL, frameGuard: 0x14171c,
    fork: { c: 0xc28c38, rough: 0.18, metal: 0.95 }, slider: { c: 0x171920, rough: 0.09, metal: 0.97 }, pipe: { c: 0xa8a29a, rough: 0.24, metal: 0.93 }, hub: { c: 0x12a84c, rough: 0.22, metal: 0.9 }, bar: { c: 0x8a8d93, rough: 0.28, metal: 0.9 },
    kit: kit({ suit: 0x0f8a40, arm: 0x181a20, leg: 0x16181e, pad: 0x12a84c, boot: 0x14161b, shin: 0x0f8a40, helmet: 0x13161b, stripe: 0x12a84c, band: WHITE }),
  }),
  dirt({ // #13 Roosta — Dakar rally raid 450 in pearl white & slate: twin projector LEDs, illuminated GPS roadbook behind clear screen, sculpted aero handguards & bash plate
    name: 'Roosta', livery: 'rally', color: 0xeeece6, flop: 0xb8d0ff, finish: [0.22, 0.06, 0], rim: 0x15161a, motor: 'four', size: 1.03, tower: true,
    hands: 0xeeece6, skid: { ...ALLOY, rough: 0.30 }, seat: SLATE, rib: SILVER, plate: SLATE, ink: WHITE, no: '13', trim: [SLATE, SILVER], guard: SLATE, spring: 0xe04828, pad: SLATE, frameGuard: SLATE,
    fork: { c: 0xd6a53c, rough: 0.18, metal: 0.95 }, pipe: { c: 0x9c968e, rough: 0.26, metal: 0.92 }, hub: { c: 0xc8ccd2, rough: 0.24, metal: 0.92 }, clamp: { c: 0x2b2e34, rough: 0.24, metal: 0.88 },
    kit: kit({ suit: 0xeeece6, arm: SLATE, leg: SLATE, pad: 0xe04828, glove: 0x16171a, boot: 0x181a20, helmet: 0xeeece6, stripe: SLATE, shin: WHITE, band: 0xe04828, ink: INK }),
  }),
  dirt({ // #7 Xero — candy-red 450 holeshot powerhouse: twin dual silencers, red billet DOHC valve cover, front disc rock guard & white lightning-wing livery
    name: 'Xero', livery: 'wing', color: 0xc4141e, flop: 0xff6242, rim: 0x15161a, motor: 'four', size: 1.03, twin: true, discGuard: WHITE,
    seat: 0x9e111a, rib: WHITE, plate: WHITE, ink: INK, no: '7', trim: [COAL, WHITE], guard: WHITE, spring: 0xc4141e, pad: 0xc4141e, frameGuard: COAL, skid: { c: 0x1a1c20, rough: 0.46, metal: 0.35 },
    fork: { c: 0xc28c38, rough: 0.18, metal: 0.95 }, slider: { c: 0x171920, rough: 0.09, metal: 0.97 }, pipe: { c: 0xa48868, rough: 0.26, metal: 0.92 }, hub: { c: 0xc81620, rough: 0.22, metal: 0.9 }, headCap: { c: 0xc81620, rough: 0.24, metal: 0.88 },
    kit: kit({ suit: 0xc4141e, arm: 0x181a20, leg: 0x181a20, pad: WHITE, boot: WHITE, helmet: 0xc4141e, stripe: WHITE, band: WHITE, shin: 0xc4141e }),
  }),
  dirt({ // #21 Scrub — royal-blue & white 250 four-stroke: blue anodised rims, painted white mudguards with blue spears, frame guards & gold Kashima forks
    name: 'Scrub', livery: 'slash', color: 0x1a44c2, flop: 0x62a8ff, rim: 0x1c4fd0, motor: 'four', discGuard: 0x1a44c2,
    seat: 0x153696, rib: WHITE, plate: WHITE, ink: INK, no: '21', trim: [WHITE, 0x0d1b3e], wings: WHITE, guard: WHITE, spring: WHITE, pad: 0x1a44c2, frameGuard: 0x1a44c2, skid: { c: 0x181b22, rough: 0.48, metal: 0.3 },
    fork: { c: 0xd6a53c, rough: 0.18, metal: 0.95 }, pipe: { c: 0x9a9690, rough: 0.26, metal: 0.92 }, hub: { c: 0x1e52d8, rough: 0.22, metal: 0.9 },
    kit: kit({ suit: 0x1a44c2, arm: WHITE, leg: 0x161b28, pad: WHITE, glove: 0x1a44c2, boot: WHITE, shin: 0x1a44c2, helmet: WHITE, stripe: 0x1a44c2, band: 0x1a44c2 }),
  }),
  dirt({ // #5 Klix — vivid magenta & coal 250 two-stroke: black chromoly trellis frame, mirror-chrome expansion chamber with carbon belly guard & billet magenta head
    name: 'Klix', livery: 'zig', color: 0xd01682, flop: 0xff7ec6, rim: 0x15161a, motor: 'two', pipeStyle: 'chrome',
    seat: COAL, rib: 0xd01682, frame: 0x131419, frameGuard: 0xd01682, wings: COAL, plate: COAL, ink: WHITE, no: '5', trim: [COAL, WHITE], guard: COAL, spring: WHITE, pad: 0xd01682, pipe: CHROME, hub: { c: 0xd81b8a, rough: 0.22, metal: 0.9 },
    fork: { c: 0xd0d4dc, rough: 0.16, metal: 0.96 }, slider: { c: 0x171920, rough: 0.09, metal: 0.97 },
    kit: kit({ suit: 0xd01682, arm: 0x181a20, leg: 0x16181e, pad: 0xe02292, glove: 0x181a20, boot: 0x16181e, shin: 0xd01682, helmet: 0xd01682, stripe: COAL, band: WHITE }),
  }),
  dirt({ // #4 Bermo — hi-vis citrus-lemon, cobalt-navy & white 125 two-stroke (0.95 compact frame): silver alloy rims, white tail fender, navy frame & welded cone-pipe
    name: 'Bermo', livery: 'stripe', color: 0xeee412, flop: 0xe6ff68, rim: 0xc2c8d2, motor: 'two', size: 0.95, pipeStyle: 'cone', discGuard: WHITE, rearWing: WHITE, rearSpear: 0x132f78,
    seat: 0x132f78, rib: WHITE, frame: 0x132f78, frameGuard: WHITE, plate: WHITE, ink: 0x102254, no: '4', trim: [WHITE, 0x132f78], guard: WHITE, spring: 0xe02820, pad: 0x132f78,
    fork: { c: 0xd4d8e0, rough: 0.18, metal: 0.95 }, pipe: { c: 0xa49b8e, rough: 0.28, metal: 0.91 }, hub: { c: 0x163a96, rough: 0.22, metal: 0.9 },
    kit: kit({ suit: 0xeee412, arm: 0x132f78, leg: 0x122862, pad: WHITE, glove: 0x132f78, boot: WHITE, shin: 0xeee412, helmet: 0x132f78, stripe: 0xeee412, band: WHITE, ink: 0x102254 }),
  }),
  dirt({ // #31 Pinned — brushed liquid-silver 350 four-stroke on black chromoly trellis frame: stealth DLC forks, recessed LED brow & technical twin-chevron livery
    name: 'Pinned', livery: 'tech', color: SILVER, flop: 0xeaf2ff, finish: [0.20, 0.82, 0], flake: 0.025, mix: [0.15, 0, 1.25, 1], rim: 0x15161a, motor: 'four', led: true,
    seat: COAL, rib: SILVER, frame: 0x14161b, frameGuard: SLATE, plate: COAL, ink: WHITE, no: '31', trim: [COAL, SLATE], guard: SLATE, spring: WHITE, pad: COAL, skid: { c: 0x20232a, rough: 0.4, metal: 0.6 },
    fork: { c: 0x252830, rough: 0.20, metal: 0.93 }, slider: { c: 0x14161b, rough: 0.08, metal: 0.98 }, pipe: { c: 0x9e9a94, rough: 0.24, metal: 0.93 }, hub: { c: 0xa6acb6, rough: 0.22, metal: 0.93 },
    kit: kit({ suit: 0x9ca2ac, weave: [0.44, 0.48], arm: 0x181a20, leg: 0x16181e, pad: SILVER, boot: 0x16181e, shin: SILVER, helmet: SILVER, stripe: COAL, ink: COAL, band: WHITE, shell: [0.16, 0.82], gleam: 0.8 }),
  }),
  dirt({ // #9 Helix — electric works prototype in deep violet & cyber-teal: finned carbon/billet HV battery with glowing teal charge bar, axial-flux motor & cyan-white LED brow
    name: 'Helix', livery: 'volt', color: 0x5e34c8, flop: 0xb092ff, rim: 0x15161a, motor: 'volt', led: 0xc2fbff, carbon: true,
    seat: COAL, rib: 0x2bc4b0, frame: 0x161820, frameGuard: 0x2bc4b0, plate: WHITE, ink: INK, no: '9', trim: [0x2bc4b0, WHITE], guard: 0x5e34c8, spring: 0x2bc4b0, pad: 0x2bc4b0,
    fork: { c: 0x23262e, rough: 0.20, metal: 0.93 }, slider: { c: 0x14161b, rough: 0.08, metal: 0.98 }, hub: { c: 0x2bc4b0, rough: 0.22, metal: 0.9 },
    kit: kit({ suit: 0x5e34c8, arm: 0x181a20, leg: 0x16181e, pad: 0x2bc4b0, boot: 0x16181e, helmet: WHITE, stripe: 0x5e34c8, band: 0x2bc4b0, ink: WHITE, shin: 0x2bc4b0 }),
  }),
  dirt({ // #3 Goldie — 24k championship gold 450 works edition: twin woven-carbon silencers with gold bands, carbon aero winglets, gold billet DOHC head & Kashima/DLC forks
    name: 'Goldie', livery: 'champ', color: 0xc99c2e, flop: 0xfff2b2, finish: [0.20, 0.88, 0], flake: 0.028, mix: [0.15, 0, 1.25, 1], rim: 0x15161a, motor: 'four', size: 1.03,
    twin: true, carbon: true, carbonCan: true, goldCanBand: true, blackArm: true,
    seat: COAL, rib: 0xd9ae3e, frame: 0x121317, frameGuard: 0xc99c2e, plate: COAL, ink: 0xe6be50, no: '3', trim: [COAL, 0xf5e5a8], guard: COAL, spring: 0xd9ae3e, pad: COAL,
    fork: { c: 0xd8a63a, rough: 0.16, metal: 0.96 }, slider: { c: 0x14161b, rough: 0.08, metal: 0.98 }, pipe: { c: 0xa89f92, rough: 0.24, metal: 0.93 }, hub: GOLD, bar: { c: 0xc49630, rough: 0.24, metal: 0.93 }, headCap: GOLD, clutch: GOLD,
    kit: kit({ suit: 0xc4962c, weave: [0.44, 0.52], arm: 0x16181e, leg: 0x14161b, pad: 0xdcae3c, boot: 0x14161b, shin: 0xc99c2e, helmet: 0xc99c2e, stripe: COAL, ink: COAL, band: 0xf5e5a8, shell: [0.15, 0.88], gleam: 0.85 }),
  }),
  dirt({ // #99 Blackout — stealth obsidian & woven-carbon 300 two-stroke: dark smoked DLC expansion chamber (zero bright bronze), carbon winglets/tail & murdered-out kit
    name: 'Blackout', livery: 'stealth', color: 0x111318, flop: 0x383e4c, finish: [0.24, 0.32, 0], flake: 0, mix: [0.22, 0, 1.25, 0.96], rim: 0x0d0e12, motor: 'two', pipeStyle: 'stealth',
    carbon: true, carbonTail: true, carbonCan: true, blackArm: true,
    seat: 0x0b0c0f, rib: 0x262a32, frame: 0x0c0d10, frameGuard: 0x1c1f26, plate: 0x0c0d11, ink: 0x828896, no: '99', trim: [0x20242d, 0x4c5260], guard: 0x0c0d11, spring: 0x2a2e36, pad: 0x0c0d11, louvre: { c: 0x242832, rough: 0.3, metal: 0.86 },
    fork: { c: 0x1c1f26, rough: 0.18, metal: 0.94 }, slider: { c: 0x0f1115, rough: 0.08, metal: 0.98 }, pipe: { c: 0x20232b, rough: 0.22, metal: 0.94 }, can: { c: 0x16181d, rough: 0.28, metal: 0.88 }, hub: { c: 0x22262e, rough: 0.22, metal: 0.92 }, bar: { c: 0x121418, rough: 0.30, metal: 0.75 },
    kit: kit({ suit: 0x13151a, arm: 0x0f1115, leg: 0x0f1115, pad: 0x262a33, glove: 0x0c0d10, boot: 0x0e1014, shin: 0x22262e, helmet: 0x0f1116, stripe: 0x2c303a, ink: 0x828894, band: 0x3a3f4b, visor: 0x0a0d12, shell: [0.16, 0.45], gleam: 0.55 }),
  }),
];
