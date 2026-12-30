import * as THREE from 'three';
import { Kit, LITE, TAU, both, box, cyl, fewer, range, shade, tube } from './kit.js';

// Motorbike wheels: each is drawn with a radius of 0.5 and seen from both sides, so they are the same on both,
// with wire spokes laced from the middle to the rim. Parts marked `rim` take the bike's own wheel colour.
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
  const K = new Kit(), [bead, R] = BIKE[kind], rim = { paint: 0.3, rough: 0.2, metal: 0.9 }, wire = { c: 0xc4c7cc, rough: 0.28, metal: 0.9 };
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
  return (kinds[kind] ||= bikeWheel(kind));
}
