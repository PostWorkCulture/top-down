import * as THREE from 'three';
import { Kit, LITE, TAU, both, box, cyl, fewer, loft, range, shade, tube } from './kit.js';

// Motorbike wheels: each is drawn with a radius of 0.5 and seen from both sides, so they are the same on both,
// with wire spokes laced from the middle to the rim. Parts marked `rim` take the bike's own wheel colour.
//   dirt: the back wheel, with tapered staggered knobs on the tyre, a wave brake disc on the right and the sprocket on the left
//   dirtFront: the front one, slimmer across, with a bigger wave disc on the left, and no sprocket
// The middle of a dirt wheel is left empty: its hub is part of the bike (see `hub` in bikes.js), so that each bike can have its own colour of hub.
const BIKE = { dirt: [0.352, 0.466], dirtFront: [0.366, 0.472] };
// A flat ring from r0 out to r1, t thick, with n notches cut d deep into its edge: a brake disc with a wavy edge, or a sprocket and its teeth
const cog = (r0, r1, n, d, t, z, m) => {
  const p = [], idx = [];
  for (let i = 0; i < m; i++) { const a = (i / m) * TAU, c = Math.cos(a), s = Math.sin(a), r = r1 - d * (0.5 - 0.5 * Math.cos(a * n)); p.push(c * r, s * r, z + t / 2, c * r0, s * r0, z + t / 2, c * r, s * r, z - t / 2, c * r0, s * r0, z - t / 2); }
  for (let i = 0; i < m; i++) { const a = i * 4, b = ((i + 1) % m) * 4; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 2, a + 3, b + 2, b + 2, a + 3, b + 3, a, a + 2, b, b, a + 2, b + 2, a + 1, b + 1, a + 3, b + 1, b + 3, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
};
// A tapered off-road tread lug, wider where it roots into the carcass and narrower at its crown
const lug = (l, h, w, z = 0, tip = 0, yaw = 0, y0 = 0) => {
  const k = 0.68, g = loft([[[-l / 2, 0, -w / 2], [l / 2, 0, -w / 2], [l / 2, 0, w / 2], [-l / 2, 0, w / 2]], [[-l * k / 2, h, -w * k / 2], [l * k / 2, h, -w * k / 2], [l * k / 2, h, w * k / 2], [-l * k / 2, h, w * k / 2]]]);
  if (yaw) g.rotateY(yaw); if (tip) g.rotateX(tip); return g.translate(0, y0, z);
};
function bikeWheel(kind) {
  const K = new Kit(), [bead, R] = BIKE[kind], front = kind.endsWith('Front'), w = front ? 0.148 : 0.168, rw = w * 0.72;
  const rim = { paint: 0.3, rough: 0.2, metal: 0.9 }, lip = { c: 0x9fa5ae, rough: 0.22, metal: 0.94 }, wire = { c: 0xcfd3d9, rough: 0.24, metal: 0.92 };
  const round = (n, fn, a = 0) => range(n, (k) => [fn(k)].flat().map((g) => g.rotateZ(((k + a) / n) * TAU))), turned = (pts, n = 22) => new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)).reverse(), fewer(n, 15)).rotateX(Math.PI / 2);
  // Sealed bead-to-bead rounded carcass seated inside the stepped drop-center rim, with machined alloy bead lips
  const half = [[bead - 0.014, rw * 0.92], [bead + 0.012, rw * 0.98], [bead + (R - bead) * 0.48, w * 0.98], [R - 0.028, w * 0.78], [R - 0.008, w * 0.36]];
  K.dark(turned([...half, [R, 0], ...half.map(([r, z]) => [r, -z]).reverse()]), { rough: 0.88 });
  K.add([turned([[bead - 0.036, rw * 0.92], [bead - 0.004, rw * 1.03], [bead + 0.008, rw * 0.98], [bead + 0.008, -rw * 0.98], [bead - 0.004, -rw * 1.03], [bead - 0.036, -rw * 0.92]]), turned([[bead - 0.036, -rw * 0.92], [bead - 0.03, -rw * 0.42], [bead - 0.044, 0], [bead - 0.03, rw * 0.42], [bead - 0.036, rw * 0.92]])], rim);
  if (!LITE) K.add(both((s) => turned([[bead - 0.003, s * rw * 1.035], [bead + 0.006, s * rw * 1.02], [bead + 0.006, s * rw * 0.97], [bead - 0.003, s * rw * 0.985]], 22)), lip);
  const lace = (hub, n, z, to = 0.036) => [1, -1].flatMap((s) => [0.42, -0.42].map((lean, j) => round(n, () => tube([hub, 0, s * z], [(bead - to) * Math.cos(lean), (bead - to) * Math.sin(lean), s * 0.02], 0.0062, 0.0062, 4), j / 2)));
  // Staggered tapered motocross knobs: centre paddles alternating with angled intermediate pairs, and canted shoulder blocks
  const n = fewer(front ? 18 : 16, 12), h = front ? 0.036 : 0.042;
  K.dark([round(n, () => lug(0.054, h, w * 0.56, 0, 0, 0, R - 0.012)), round(n, () => [lug(0.048, h * 0.94, w * 0.34, w * 0.44, -0.32, 0.2, R - 0.018), lug(0.048, h * 0.94, w * 0.34, -w * 0.44, 0.32, -0.2, R - 0.018)], 0.5), ...[1, -1].map((s) => round(n, () => lug(0.052, h * 0.9, w * 0.32, s * w * 0.78, s * -0.78, s * 0.14, R - 0.032), 0.25))], { rough: 0.93 });
  // Thirty-six stainless spokes with anodised brass nipples laced to the hub flanges
  const m = fewer(9, 6); K.add(lace(0.078, m, 0.105), wire);
  if (!LITE) K.add([1, -1].flatMap((s) => [0.42, -0.42].map((lean, j) => round(m, () => cyl(0.011, 0.028, 0, 0, 0, 'x', 5).translate(bead - 0.046, 0, s * 0.023).rotateZ(lean * 0.985), j / 2))), { c: 0xd8aa42, rough: 0.24, metal: 0.94 });
  // Wave petal brake disc with six dark carrier arms and floating gold bobbins
  const s = front ? -1 : 1, d = front ? 0.202 : 0.178, disc = { c: 0xa2a7b0, rough: 0.28, metal: 0.93 };
  K.add([cog(d - 0.05, d, 12, 0.013, 0.011, s * 0.128, fewer(48, 24)), cog(0.05, 0.076, 0, 0, 0.011, s * 0.128, fewer(18, 10))], disc);
  K.dark(round(6, () => box(d - 0.1, 0.02, 0.01, 0.003, (d + 0.01) / 2, 0, s * 0.128).rotateZ(0.32)), { rough: 0.45 });
  if (!LITE) {
    K.gold(round(6, () => cyl(0.009, 0.014, d - 0.05, 0, s * 0.128, 'z', 8).rotateZ(0.18)));
    K.dark(both((o) => round(24, (k) => new THREE.CircleGeometry(0.007, 6).rotateY(o * s > 0 ? 0 : Math.PI).translate(d - (k % 2 ? 0.018 : 0.035), 0, s * 0.128 + o * s * 0.0062))), { c: 0x050506, rough: 0.9 });
  }
  // Rear sprocket with machined carrier spokes on the left of the back wheel
  if (!front) K.add([cog(0.128, 0.192, fewer(24, 15), 0.015, 0.01, -0.128, fewer(72, 42)), round(6, () => box(0.068, 0.024, 0.009, 0.003, 0.094, 0, -0.128).rotateZ(0.2)), cog(0.05, 0.078, 0, 0, 0.01, -0.128, fewer(16, 10))], { c: 0xc0c4cc, rough: 0.26, metal: 0.93 });
  return shade(K.done(), { cell: 0.024, gain: 1.3 });
}
const kinds = {};
export function wheelGeometry(kind) {
  return (kinds[kind] ||= bikeWheel(kind));
}
