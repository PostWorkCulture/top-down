import * as THREE from 'three';
import { Kit, LITE, TAU, both, box, cone, cyl, fewer, plate, range, ring, shade, sweep, tube } from './kit.js';

// The wheels. Each is drawn with a radius of 0.5 and its outer face towards +Z, then scaled to fit
// its car. Parts marked `rim` take the car's own wheel colour.
//   bead: radius of the rim   R: of the tread   tread: block (gravel), lug (tractor), a number of grooves (road) or none (slick)
//   mark: colour of the maker's lettering on the sidewall
const TYRES = { rally: [0.3, 0.465, 'block', 0x8e8f92], drag: [0.29, 0.5, 2, 0xe6e4dc], wire: [0.39, 0.5, 4, 0x6a6b6e], petal: [0.31, 0.46, 'block', 0x8a7448], buggy: [0.25, 0.45, 'lug'], monster: [0.2, 0.445, 'lug', 0x9a9b9e], bolted: [0.2, 0.445, 'lug', 0x9a9b9e], dish: [0.35, 0.5, 3, 0xdcdad2], turbine: [0.37, 0.5, 3], mesh: [0.375, 0.5, 3, 0x77787b], slick: [0.3, 0.5] };
// Motorbike wheels are seen from both sides, so they are the same on both: wire spokes laced from the middle to the rim.
//   dirt: the back wheel, with knobs on the tyre, a brake disc on the right and the chain's sprocket on the left
//   dirtFront: the front one, with a bigger disc on the left, and no sprocket
// The middle of a dirt wheel is left empty: its hub is part of the bike (see `hub` in bikes.js), so that each bike can have its own colour of hub.
const BIKE = { dirt: [0.36, 0.468], dirtFront: [0.36, 0.468] };
// A flat ring from r0 out to r1, t thick, with n notches cut d deep into its edge: a brake disc with a wavy edge, or a sprocket and its teeth
const cog = (r0, r1, n, d, t, z, m) => {
  const p = [], idx = [];
  for (let i = 0; i < m; i++) { const a = (i / m) * TAU, c = Math.cos(a), s = Math.sin(a), r = r1 - d * (0.5 - 0.5 * Math.cos(a * n)); p.push(c * r, s * r, z + t / 2, c * r0, s * r0, z + t / 2, c * r, s * r, z - t / 2, c * r0, s * r0, z - t / 2); }
  for (let i = 0; i < m; i++) { const a = i * 4, b = ((i + 1) % m) * 4; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3, a, a + 2, b, b, a + 2, b + 2, a + 1, b + 1, a + 3, b + 1, b + 3, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
};
function bikeWheel(kind) {
  const K = new Kit(), [bead, R] = BIKE[kind], rim = { paint: 0.3, rough: 0.2, metal: 0.9 }, alloy = { c: 0xcdd0d5, rough: 0.24, metal: 0.95 }, wire = { c: 0xc4c7cc, rough: 0.28, metal: 0.9 };
  const round = (n, fn, a = 0) => range(n, (k) => [fn(k)].flat().map((g) => g.rotateZ(((k + a) / n) * TAU))), turned = (pts, n = 36) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)).reverse(), fewer(n, 18)).rotateX(Math.PI / 2);
  // The tyre is round across, with no flat tread, for leaning on. Then the rim: its outside, and the inside you see through the spokes
  const half = [[bead, 0.105], [bead + 0.03, 0.152], [(bead + R) / 2 + 0.012, 0.168], [R - 0.034, 0.142], [R - 0.01, 0.082]];
  K.dark(turned([...half, [R, 0], ...half.map(([r, z]) => [r, -z]).reverse()]), { rough: 0.88 });
  K.add([turned([[bead - 0.034, 0.112], [bead - 0.004, 0.124], [bead + 0.008, 0.118], [bead + 0.008, -0.118], [bead - 0.004, -0.124], [bead - 0.034, -0.112]]), turned([[bead - 0.034, -0.112], [bead - 0.03, -0.05], [bead - 0.042, 0], [bead - 0.03, 0.05], [bead - 0.034, 0.112]])], rim);
  const lace = (hub, n, z, to = 0.034) => [1, -1].flatMap((s) => [0.42, -0.42].map((lean, j) => round(n, () => tube([hub, 0, s * z], [(bead - to) * Math.cos(lean), (bead - to) * Math.sin(lean), s * 0.02], 0.0075, 0.0075, 4), j / 2)));
  // Knobs: across the middle a wide one, then a pair, turn about, and a row leaning out over each shoulder for the bends
  const front = kind.endsWith('Front'), n = fewer(22, 14), h = 0.05, knob = (w, l, z, tip = 0) => new THREE.BoxGeometry(l, h, w).rotateX(tip).translate(0, R + h / 2 - 0.016 - Math.abs(z) * 0.2, z);
  K.dark([round(n, () => knob(0.1, 0.058, 0)), round(n, () => [knob(0.05, 0.05, 0.062, -0.3), knob(0.05, 0.05, -0.062, 0.3)], 0.5), ...[1, -1].map((s) => round(n, () => knob(0.06, 0.066, s * 0.128, s * -0.85), 0.25))], { rough: 0.94 });
  // Thirty-six spokes with a nipple on the end of each, in to the two flanges of the hub
  const m = fewer(9, 6); K.add(lace(0.078, m, 0.105), wire);
  if (!LITE) K.add([1, -1].flatMap((s) => [0.42, -0.42].map((lean, j) => round(m, () => cyl(0.0125, 0.03, 0, 0, 0, 'x', 5).translate(bead - 0.045, 0, s * 0.024).rotateZ(lean * 0.985), j / 2))), { c: 0xd9c08a, rough: 0.3, metal: 0.9 });
  // The brake disc, with a wavy edge and a ring of holes, on six arms. It sits on the left of a front wheel and the right of a back one
  const s = front ? -1 : 1, d = front ? 0.2 : 0.178, disc = { c: 0x8f9298, rough: 0.34, metal: 0.92 };
  K.add([cog(d - 0.052, d, 12, 0.012, 0.012, s * 0.128, fewer(48, 24)), round(6, () => box(d - 0.1, 0.022, 0.01, 0.003, (d - 0.05 + 0.06) / 2, 0, s * 0.128).rotateZ(0.3)), cog(0.05, 0.078, 0, 0, 0.012, s * 0.128, fewer(18, 10))], disc);
  if (!LITE) K.dark(both((o) => round(24, (k) => new THREE.CircleGeometry(0.0075, 6).rotateY(o * s > 0 ? 0 : Math.PI).translate(d - (k % 2 ? 0.018 : 0.036), 0, s * 0.128 + o * s * 0.0066))), { c: 0x050506, rough: 0.9 });
  // The chain's sprocket, on the left of the back wheel
  if (!front) K.add([cog(0.125, 0.192, fewer(26, 16), 0.016, 0.01, -0.128, fewer(104, 48)), round(5, () => box(0.07, 0.03, 0.009, 0.003, 0.092, 0, -0.128)), cog(0.05, 0.08, 0, 0, 0.01, -0.128, fewer(18, 10))], { c: 0xb9bcc2, rough: 0.3, metal: 0.92 });
  return shade(K.done(), { cell: 0.024, gain: 1.3 });
}
const kinds = {};
export function wheelGeometry(kind) {
  if (kinds[kind]) return kinds[kind];
  if (BIKE[kind]) return (kinds[kind] = bikeWheel(kind));
  const K = new Kit(), [bead, R, tread, mark] = TYRES[kind], rim = { paint: 0.3, rough: 0.26, metal: 0.8 }, black = { c: 0x0b0b0d, rough: 0.5, metal: 0.4 }, silver = { c: 0xe2e5ea, rough: 0.2, metal: 0.92 }; // silver: polished nuts, so a dark wheel has something to catch the light
  const round = (n, fn, a = 0) => range(n, (k) => fn(k).rotateZ(((k + a) / n) * TAU)), disc = (r, z, n = 28) => new THREE.CircleGeometry(r, fewer(n, 14)).translate(0, 0, z);
  const turned = (pts, n = 36) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)).reverse(), fewer(n, 18)).rotateX(Math.PI / 2); // [radius, z], working outwards across the outer face
  // The tyre, with a bulging sidewall. Only plain rubber glows when it gets hot.
  const cuts = tread > 0 ? range(tread, (k) => { const z = (((tread - 1) / 2 - k) * 0.17) / tread, g = 0.011; return [[R, z + g + 0.002], [R - 0.02, z + g], [R - 0.02, z - g], [R, z - g - 0.002]]; }).flat() : [];
  K.dark(turned([[bead, 0.125], [bead + 0.025, 0.165], [(bead + R) / 2, 0.182], [R - 0.05, 0.172], [R - 0.012, 0.14], [R, 0.1], ...cuts, [R, -0.1], [R - 0.012, -0.14], [R - 0.05, -0.172], [(bead + R) / 2, -0.182], [bead + 0.025, -0.165], [bead, -0.14]]), { rough: 0.88 });
  // The maker's name, top and bottom of the sidewall, and a rib to guard the rim
  if (mark) K.add([0.45, 0.45 + Math.PI].map((a) => new THREE.RingGeometry((bead + R) / 2 - 0.004, (bead + R) / 2 + 0.03, 14, 1, a, 1.3).translate(0, 0, 0.1826)), { c: mark, rough: 0.9 });
  K.dark(ring(bead + 0.034, 0.012, 0, 0, 0.166, 'z', 36, 5), { rough: 0.8 });
  if (tread === 'block') K.dark([round(16, () => box(0.085, 0.07, 0.15, 0.012, 0, R + 0.005, 0.092, 0, 0.3)), round(16, () => box(0.085, 0.07, 0.15, 0.012, 0, R + 0.005, -0.092, 0, -0.3), 0.5)], { rough: 0.92 });
  if (tread === 'lug') K.dark([round(13, () => box(0.08, 0.1, 0.215, 0.014, 0, R, 0.09, 0, 0.5)), round(13, () => box(0.08, 0.1, 0.215, 0.014, 0, R, -0.09, 0, -0.5))], { rough: 0.92 });
  // Behind the spokes: the barrel, then a brake disc where one would show
  K.add([disc(bead + 0.012, -0.05), new THREE.CircleGeometry(bead + 0.012, fewer(24, 14)).rotateY(Math.PI).translate(0, 0, -0.13)], black);
  const brake = (c) => K.steel(disc(bead * 0.76, -0.02)).iron(cyl(bead * 0.3, 0.07, 0, 0, 0.01, 'z', 16)).tint(c ? box(0.11, bead * 0.86, 0.07, 0.03, -bead * 0.6, 0, 0.0) : [], c || 0);
  const lip = (t = 0.018, z = 0.15) => K.add(ring(bead - 0.006, t, 0, 0, z, 'z', 36, 6), rim);
  if (kind === 'rally') { // twelve slim spokes
    brake(0xc81e14); lip(0.022); K.add([round(12, () => tube([0.06, 0, 0.1], [bead - 0.014, 0, 0.135], 0.018, 0.014, 5)), cyl(0.085, 0.07, 0, 0, 0.095, 'z', 14)], rim).chrome(cyl(0.036, 0.05, 0, 0, 0.13, 'z', 6));
  }
  if (kind === 'drag') { // six gunmetal spokes, set back inside a polished lip
    brake(0xb01410); K.add(turned([[bead * 0.82, 0.075], [bead - 0.03, 0.145], [bead - 0.008, 0.165], [bead + 0.006, 0.152]]), { paint: 0.3, rough: 0.14, metal: 0.95 });
    K.add([round(6, () => plate([[0.05, -0.05], [bead * 0.86, -0.024], [bead * 0.86, 0.024], [0.05, 0.05]], 0.03, 0, 0.006).rotateX(-Math.PI / 2).translate(0, 0, 0.075)), cyl(0.1, 0.06, 0, 0, 0.075, 'z', 16)], { c: 0x3a3e46, rough: 0.3, metal: 0.85 }).chrome([cyl(0.04, 0.05, 0, 0, 0.11, 'z', 12), round(6, () => cyl(0.013, 0.03, 0.068, 0, 0.11, 'z', 6), 0.5)]);
  }
  if (kind === 'wire') { // laced wire spokes over blue enamel, with a knock-off spinner
    K.tint(disc(bead - 0.01, -0.03), 0x0a2890, { rough: 0.18 }); lip(0.02);
    K.add([round(20, () => tube([0.07, 0, 0.13], [(bead - 0.02) * Math.cos(0.5), (bead - 0.02) * Math.sin(0.5), 0.1], 0.0085, 0.0085, 4)), round(20, () => tube([0.07, 0, 0.07], [(bead - 0.02) * Math.cos(-0.5), (bead - 0.02) * Math.sin(-0.5), 0.085], 0.0085, 0.0085, 4), 0.5),
      ring(bead * 0.56, 0.012, 0, 0, 0.105, 'z', 30, 5), cyl(0.085, 0.12, 0, 0, 0.09, 'z', 16), round(3, () => box(0.15, 0.04, 0.03, 0.012, 0.07, 0, 0.158)), cone(0.05, 0.02, 0.05, 0, 0, 0.17, 'z', 12)], rim);
  }
  if (kind === 'petal') { // eight leaves in bronze
    lip(0.024); K.add([round(8, () => sweep([[0.07, 0, 0.09], [bead * 0.52, 0.075, 0.125], [bead - 0.02, 0, 0.13], [bead * 0.52, -0.075, 0.125], [0.07, 0, 0.09]], 0.013, 14, 5)), round(8, () => tube([0.07, 0, 0.095], [bead - 0.03, 0, 0.125], 0.008, 0.008, 4)), cyl(0.09, 0.1, 0, 0, 0.08, 'z', 14)], rim).iron(cyl(0.04, 0.04, 0, 0, 0.13, 'z', 8));
  }
  if (kind === 'buggy') { // a plain dished wheel
    K.add(turned([[0.11, 0.05], [bead * 0.7, 0.085], [bead - 0.03, 0.14], [bead, 0.155], [bead + 0.012, 0.14]]), { paint: 0.3, rough: 0.34, metal: 0.15 }).add([cyl(0.11, 0.06, 0, 0, 0.05, 'z', 6), round(6, () => cyl(0.022, 0.03, bead * 0.52, 0, 0.085, 'z', 8))], black);
  }
  if (kind === 'monster' || kind === 'bolted') { // a small deep rim with a bolted beadlock ring; `bolted` has a bigger hub with polished nuts
    K.add(turned([[0.06, -0.04], [bead - 0.04, 0.0], [bead - 0.012, 0.13]]), black).add(ring(bead + 0.012, 0.03, 0, 0, 0.15, 'z', 32, 6), rim).steel(round(16, () => cyl(0.0125, 0.03, bead + 0.012, 0, 0.176, 'z', 6)));
    if (kind === 'monster') K.steel([cyl(0.07, 0.08, 0, 0, 0.0, 'z', 10), round(6, () => cyl(0.014, 0.03, 0.045, 0, 0.045, 'z', 6))]);
    else K.steel(cyl(0.1, 0.09, 0, 0, 0.005, 'z', 12)).add([round(6, () => cyl(0.02, 0.04, 0.068, 0, 0.06, 'z', 6)), cyl(0.024, 0.06, 0, 0, 0.065, 'z', 6)], silver);
  }
  if (kind === 'dish') { // five black spokes inside a wide polished lip
    brake(0x9be000); K.add(turned([[bead * 0.7, 0.03], [bead * 0.76, 0.05], [bead - 0.035, 0.145], [bead - 0.01, 0.165], [bead + 0.006, 0.152]]), { paint: 0.3, rough: 0.14, metal: 0.95 });
    K.add([round(5, () => plate([[0.05, -0.05], [bead * 0.74, -0.03], [bead * 0.74, 0.03], [0.05, 0.05]], 0.035, 0, 0.006).rotateX(-Math.PI / 2).translate(0, 0, 0.05)), cyl(0.1, 0.06, 0, 0, 0.055, 'z', 16)], { c: 0x15161a, rough: 0.34, metal: 0.6 }).chrome([cyl(0.045, 0.05, 0, 0, 0.09, 'z', 12), round(5, () => cyl(0.014, 0.03, 0.07, 0, 0.09, 'z', 6), 0.5)]);
  }
  if (kind === 'turbine') { // fan blades, and a ring of light
    K.tint(box(0.13, 0.26, 0.07, 0.03, -bead * 0.62, 0.05, 0.0), 0x0a5a78).add(round(14, () => plate([[0.09, -0.012], [bead - 0.03, 0.03], [bead - 0.03, 0.092], [0.09, 0.024]], 0.02, 0, 0.003).rotateX(-Math.PI / 2).translate(0, 0, 0.12)), { c: 0x101217, rough: 0.35, metal: 0.8 });
    K.iron(cyl(0.1, 0.05, 0, 0, 0.12, 'z', 20)).add(ring(bead - 0.008, 0.018, 0, 0, 0.15, 'z', 36, 6), black).add(ring(bead - 0.03, 0.017, 0, 0, 0.158, 'z', 36, 5), { paint: 0.3, light: 3 });
  }
  if (kind === 'mesh') { // ten slim spokes, dished towards a hub held on by five polished nuts
    brake(0); lip(0.02, 0.148); K.add([round(10, () => tube([0.065, 0, 0.055], [bead - 0.016, 0, 0.135], 0.021, 0.015, 5)), cyl(0.1, 0.064, 0, 0, 0.05, 'z', 14)], rim).add([cyl(0.034, 0.05, 0, 0, 0.09, 'z', 6), round(5, () => cyl(0.021, 0.04, 0.07, 0, 0.09, 'z', 6), 0.25)], silver);
  }
  if (kind === 'slick') { // a racing slick: a coloured band on the sidewall, a plain cover with one nut, and a brake that glows through a slot on turbo
    const cover = { c: 0x0d0e11, rough: 0.34, metal: 0.5 };
    K.tint(new THREE.RingGeometry(R - 0.105, R - 0.08, fewer(44, 22)).translate(0, 0, 0.1835), 0xf2c200).add([turned([[bead * 0.47, 0.116], [bead * 0.53, 0.138], [bead - 0.05, 0.152], [bead - 0.012, 0.147], [bead, 0.13]]), turned([[0.001, 0.15], [0.05, 0.15], [0.075, 0.134], [bead * 0.4, 0.116]])], cover)
      .add([ring(bead - 0.034, 0.006, 0, 0, 0.153, 'z', 36, 5), cyl(0.03, 0.03, 0, 0, 0.152, 'z', 6)], rim);
    K.heat(new THREE.RingGeometry(bead * 0.38, bead * 0.54, fewer(30, 16)).translate(0, 0, 0.112), 0xb83408);
  }
  return (kinds[kind] = shade(K.done(), { cell: 0.024, gain: 1.3 })); // shade down in the dish of the rim and between the tread blocks
}
