// The parts of the island you race through: the igloo and pines on the snowfield,
// the wreck and rocks on the beach, the covered bridge, the red tunnel and the barn.
import * as THREE from 'three';
import { fbm } from '../noise.js';
import { spillEdge } from '../track.js';
import { shape as S, join, picture, range, grid, rbox, ball, rod, tube, slab, TAU, HALF } from '../shapes.js';
import { along, yaw, stand, arch, vault } from '../arches.js';
import { GLOW } from '../light.js';

const mix = (a, b, t) => a + (b - a) * t, box = (w, h, d) => new THREE.BoxGeometry(w, h, d), WOOD = { r: 0.8, g: 'wood' }, any = (k, l) => l[((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) * l.length % l.length | 0], jit = (k) => ((Math.sin(k * 78.233) * 43758.5453) % 1 + 1) % 1 - 0.5;

/* ---------- Snowfield ---------- */
export function igloo(walls) {
  const [a, b] = walls, cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, y = Math.min(a.y, b.y), L = a.w, c = Math.cos(a.turn || 0), s = Math.sin(a.turn || 0), half = Math.hypot(a.x - b.x, a.z - b.z) / 2, pos = (t, o, h) => [cx + t * c + o * s, y + h, cz - t * s + o * c];
  const groove = (v, w) => { const q = Math.abs((((v % 1) + 1) % 1) - 0.5) * 2; return Math.max(0, (q - (1 - w)) / w); }, n = 121, R = half + a.d / 2, IN = vault(n, half - a.d / 2, 9.2, -0.8, 0.9), OUT = vault(n, R, 11.6, -0.8, 0.94), row = (t) => t / 3 + 0.5, bulge = (t) => 1.7 * (1 - Math.min(1, Math.abs(t) / (L / 2)) ** 2);
  const seam = (t, k) => Math.max(groove(row(t), 0.17), groove(k * 11 + (Math.floor(row(t)) % 2 ? 0.5 : 0), 0.1));
  const out = [arch(pos, -L / 2, L / 2, 0.42, IN, OUT, (t, k, f) => (f === 1 ? bulge(t) - seam(t, k) * 0.42 : 0), { c: 0xe6f0fb, r: 0.55, g: 'sugar' })], C = new THREE.Color(), P = out[0].attributes.position, K = out[0].attributes.color;
  for (let i = 0; i < P.count; i++) { const dx = P.getX(i) - cx, dz = P.getZ(i) - cz, t = dx * c - dz * s, o = dx * s + dz * c, h = P.getY(i) - y + 0.8, k = 1 - Math.atan2(h / 11.6, o / R) / Math.PI, inside = Math.hypot(o / R, h / 12) < 0.86; C.set(inside ? 0x9cc4ea : 0xeef5fd).lerp(new THREE.Color(0x86aedb), inside ? 0 : seam(t, k) * 0.75); C.toArray(K.array, i * 3); }
  for (const e of [-1, 1]) for (let k = 0; k < 13; k++) { const f = (k + 0.5) / 13, q = Math.PI * f, w = half + 0.2, h = 10.4; out.push(S(rbox(2.6, 2.5, 3.6, 0.4, 2), { c: k % 2 ? 0xf6fbff : 0xdce9f7, r: 0.5, g: 'sugar' }, ...pos(e * (L / 2 + 0.7), Math.cos(q) * w, -0.4 + Math.sin(q) * h), Math.atan2(Math.cos(q) * h, Math.sin(q) * w) * 1, a.turn || 0, 0)); }
  out.push(S(rod(0.12, 6), { c: 0xb98a58 }, ...pos(0, 0, 14.6)), S(grid(4, 9, (r, k) => [k * 0.45, 1 - r * 0.62, Math.sin(k * 0.9) * 0.28]), { c: 0xff5a36 }, ...pos(0, 0, 16.4)), S(grid(4, 9, (r, k) => [k * 0.45, 1 - r * 0.62, Math.sin(k * 0.9) * 0.28], { flip: true }), { c: 0xff5a36 }, ...pos(0, 0, 16.4)));
  return out;
}

export const pine = (Q) => {
  const h = Q.h, out = [S(rod(0.62, h * 0.4, 0.45, 9), { c: 0x6d4527, r: 0.95, g: 'wood' }, Q.x, Q.y + h * 0.16, Q.z)];
  for (let k = 0; k < 4; k++) { const f = k / 4, R = 4.3 * (1 - f * 0.72), H = h * 0.36, y = Q.y + h * (0.16 + f * 0.62), N = 26, g = grid(7, N, (r, c) => { const q = r / 6, a = (c / N) * TAU, w = R * q ** 0.85 * (1 + (c % 2 ? 0.13 : -0.1) * q) ; return [Math.cos(a) * w, H * (1 - q) - (c % 2 ? 0.55 : 0) * q * q, Math.sin(a) * w]; }, { closed: true });
    out.push(S(g, { c: (x, yy, z) => (yy > H * 0.34 || Math.sin(x * 2.3 + z * 1.7 + k) > 0.72 ? 0xf4f8ff : 0x1f5a44), r: 0.85, g: 'leaf' }, Q.x, y, Q.z, 0, k * 1.3 + Q.x)); }
  return out;
};
const FELT = 0x26272e;
export const snowman = () => join(S(ball(1.25, 20, 14).scale(1, 0.88, 1), { c: 0xf5f9ff, r: 0.7 }, 0, 1, 0), S(ball(0.92, 18, 12), { c: 0xf5f9ff, r: 0.7 }, 0, 2.55, 0), S(ball(0.66, 18, 12), { c: 0xf5f9ff, r: 0.7 }, 0, 3.78, 0), S(new THREE.ConeGeometry(0.15, 0.85, 9), { c: 0xff7a1a }, -0.75, 3.78, 0, 0, 0, HALF),
  ...[-1, 1].flatMap((s) => [S(ball(0.09, 8, 6), { c: 0x15151a }, -0.6, 4, s * 0.24), S(rod(0.05, 1.5, 0.04, 6), { c: 0x6a4428 }, 0, 2.9, s * 1.4, s * 1.05)]), ...[2.2, 2.6, 3].map((y) => S(ball(0.1, 8, 6), { c: 0x15151a }, -0.95 + (y - 2.2) * 0.1, y, 0)),
  S(new THREE.TorusGeometry(0.62, 0.19, 9, 22).rotateX(HALF), { c: 0xe0342c, r: 0.95 }, 0, 3.24, 0), S(box(0.18, 1, 0.34), { c: 0xe0342c, r: 0.95 }, -0.85, 2.85, 0.3), S(rod(0.62, 0.1, 0.62, 18), { c: FELT }, 0, 4.3, 0), S(rod(0.42, 0.75, 0.46, 18), { c: FELT }, 0, 4.68, 0), S(rod(0.45, 0.17, 0.45, 18), { c: 0xe0342c }, 0, 4.42, 0));

// A frozen pond, following the snow it lies in
export function pond(T, Q, noise) {
  const C = Math.cos(Q.turn || 0), D = Math.sin(Q.turn || 0), N = Q.rx > 40 ? 120 : 72, R = Q.rx > 40 ? 20 : 12, g = grid(R + 1, N, (r, c) => { const a = (c / N) * TAU, k = (r / R) * spillEdge(Q, a), p = Math.cos(a) * k * Q.rx, q = Math.sin(a) * k * Q.rz, x = Q.x + p * C - q * D, z = Q.z + p * D + q * C; return [x, T.lay(x, z) + (r === R ? 0.01 : 0.06), z]; }, { closed: true }), rim = new Float32Array((R + 1) * N); for (let i = 0; i < rim.length; i++) rim[i] = Math.floor(i / N) / R; g.setAttribute('aRim', new THREE.BufferAttribute(rim, 1));
  const mesh = new THREE.Mesh(g, iceMaterial(noise)); mesh.receiveShadow = true; mesh.renderOrder = 1; return mesh;
}
// Clear blue ice with white cracks, frosted over towards its edge (aRim: 0 in the middle, 1 at the edge)
export function iceMaterial(noise) {
  const m = new THREE.MeshStandardMaterial({ color: 0x9fd0ea, roughness: 0.1, envMapIntensity: 1.5, transparent: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  m.onBeforeCompile = (s) => { s.uniforms.uNoise = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRim; varying float vRim; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRim = aRim; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying float vRim; varying vec3 vP;').replace('#include <color_fragment>', `#include <color_fragment>
      vec4 a = texture2D(uNoise, vP.xz * .03), b = texture2D(uNoise, vP.xz * .11); float crack = smoothstep(.05, .0, abs(a.b - .3)) + smoothstep(.04, 0., abs(b.b - .22)) * .6, frost = smoothstep(.62, .98, vRim + (b.r - .5) * .5);
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(.45,.66,.82), vec3(1.), a.r), vec3(.95,.98,1.), clamp(crack * .75 + frost, 0., 1.)); diffuseColor.a = mix(.86, 0., smoothstep(.93, 1., vRim));`); };
  return m;
}

/* ---------- Beach ---------- */
export function stack(Q) { // a sea stack: layered rock with grass on top
  const N = 40, R = 26, g = grid(R + 1, N, (r, c) => { const f = r / R, a = (c / N) * TAU, x = Math.cos(a), z = Math.sin(a), y = (1 - f) * (Q.h + 2) - 2, top = f < 0.16 ? Math.sqrt(1 - (1 - f / 0.16) ** 2) : 1, n = fbm(x * 1.6 + Q.x, y * 0.22 + z * 1.6, 3, 0, 12) - 0.5, w = Q.r * top * (0.86 + 0.22 * f + n * 0.62 + (Math.floor(y / 1.7) % 2 ? 0.05 : -0.04)); return [x * w, y, z * w]; }, { closed: true });
  return [S(g, { c: (x, y, z) => { const n = fbm(x * 0.4 + 3, z * 0.4 + y * 0.2, 2, 0, 4); return y > Q.h - 1.1 + n * 1.2 ? (n > 0.5 ? 0x6f9a35 : 0x5a8630) : y < 0.9 ? 0x5b5148 : [0xa98f72, 0xbda383, 0x94795e][Math.floor(y / 1.7 + n) % 3] ?? 0xa98f72; }, r: 0.95, g: 'crumb' }, Q.x, Q.y, Q.z), ...range(5, (k) => S(ball(0.7 + (jit(k + Q.x) + 0.5) * 0.9, 10, 7).scale(1.2, 0.7, 1), { c: any(k, [0xa98f72, 0x8c745c]), r: 0.95, g: 'crumb' }, Q.x + Math.cos(k * 1.3 + Q.z) * (Q.r + 0.7), Q.y + 0.1, Q.z + Math.sin(k * 1.3 + Q.z) * (Q.r + 0.7), 0, k))];
}
export const boat = (Q) => { const L = Q.w, W = Q.d, g = grid(15, 33, (r, c) => { const t = r / 14, a = (c / 32) * Math.PI, w = (W / 2) * Math.sin(Math.min(1, t * 1.25 + 0.12) * HALF) * (t > 0.93 ? 0.96 : 1) * (t < 0.02 ? 0.05 : 1); return [(t - 0.5) * L, Math.sin(a) ** 0.75 * (Q.h * 0.86) * (0.72 + 0.28 * Math.sin(t * Math.PI)), Math.cos(a) * w]; }), look = { c: (x, y, z) => (y < 0.7 ? 0xf3ead6 : Math.floor(y / 0.62) % 2 ? 0x2f7fb8 : 0x2b74aa), r: 0.6, g: 'wood' }, back = g.clone(); for (let i = 0; i < back.index.count; i += 3) { const I = back.index.array, q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } back.computeVertexNormals();
  return [S(g, look, Q.x, Q.y, Q.z, 0, Q.turn, 0), S(back, look, Q.x, Q.y, Q.z, 0, Q.turn, 0), S(rbox(L * 0.9, 0.35, 0.4, 0.12, 2), { c: 0xf3ead6 }, Q.x, Q.y + Q.h * 0.86, Q.z, 0, Q.turn, 0), S(rod(0.12, 9), { c: 0xc79a62, g: 'wood' }, Q.x - 2, Q.y + 1.1, Q.z + W * 0.7, 0, Q.turn + 0.2, HALF - 0.12), S(rbox(1.7, 0.16, 0.9, 0.07, 2), { c: 0xf3ead6 }, Q.x + 2.4, Q.y + 0.6, Q.z + W * 0.7 - 1, 0, Q.turn + 0.2, 0)]; };
const SAND = 0xe3bd7e, SAND2 = 0xcfa566;
export const castle = () => join(S(rod(2.3, 0.9, 1.9, 24), { c: SAND2, r: 1, g: 'crumb' }, 0, 0.4, 0), S(box(2.3, 1.7, 2.3), { c: SAND, r: 1, g: 'crumb' }, 0, 1.5, 0), ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [S(rod(0.66, 2.7, 0.56, 14), { c: SAND, r: 1, g: 'crumb' }, a * 1.2, 1.85, b * 1.2), ...range(5, (k) => S(box(0.26, 0.32, 0.26), { c: SAND2, r: 1 }, a * 1.2 + Math.cos(k * 1.257) * 0.46, 3.32, b * 1.2 + Math.sin(k * 1.257) * 0.46, 0, -k * 1.257))])),
  S(rod(0.8, 1.7, 0.7, 16), { c: SAND, r: 1, g: 'crumb' }, 0, 2.9, 0), S(new THREE.ConeGeometry(0.92, 1.3, 16), { c: SAND2, r: 1, g: 'crumb' }, 0, 4.35, 0), S(rod(0.045, 1.6, 0.045, 6), { c: 0xf4efe2 }, 0, 5.5, 0), S(box(0.95, 0.55, 0.05), { c: 0xe8283a }, 0.5, 6, 0), S(box(0.1, 1, 0.8), { c: 0x7a5534 }, -1.2, 1.15, 0));
export const parasol = () => { const g = (flip) => grid(7, 48, (r, c) => { const a = (c / 48) * TAU, f = r / 6, w = 2.9 * Math.sin(f * 1.25) / Math.sin(1.25) * (1 + (c % 6 === 0 ? 0.03 : 0) * f); return [Math.cos(a) * w, 4.75 - (1 - Math.cos(f * 1.25)) * 2.1, Math.sin(a) * w]; }, { closed: true, flip }), look = { c: (x, y, z) => (Math.floor(((Math.atan2(z, x) / TAU + 1) % 1) * 8) % 2 ? 0xfff6e0 : 0xff5a36), r: 0.8 };
  return join(S(rod(0.1, 5, 0.1, 8), { c: 0xf4efe2 }, 0, 2.4, 0), S(g(true), look, 0, 0, 0, 0.12, 0, 0.14), S(g(false), look, 0, 0, 0, 0.12, 0, 0.14), S(ball(0.18, 10, 8), { c: 0xffc21e }, -0.65, 4.8, 0.55), S(rbox(3.6, 0.1, 1.7, 0.04, 1), { c: (x) => (Math.floor(x / 0.6 + 40) % 2 ? 0x2a9dd0 : 0xfff6e0), r: 1 }, 2.3, 0.08, 0.6)); };

// The wreck of the Salty Nugget. Its sides are the four `hull` solids; ribs and what is left of the deck close over the top.
export function wreck(walls) {
  const out = [], frame = (W) => { const c = Math.cos(W.turn || 0), s = Math.sin(W.turn || 0); return (a, h, o) => [W.x + a * c + o * s, W.y + h, W.z - a * s + o * c]; }, mid = [walls.reduce((q, W) => q + W.x, 0) / walls.length, walls.reduce((q, W) => q + W.z, 0) / walls.length]; let id = 0;
  const HULL = [0x5a3b26, 0x6b4529, 0x7b5231, 0x60402a];
  walls.forEach((W, w) => {
    const F = frame(W), c = Math.cos(W.turn || 0), s = Math.sin(W.turn || 0), inn = Math.sign((mid[0] - W.x) * s + (mid[1] - W.z) * c), turn = W.turn || 0; // inn: which side of the wall is the inside of the ship
    for (let r = 0; r < 8; r++) { // planks, with gaps where the sea got in
      let a = -W.w / 2; while (a < W.w / 2 - 0.5) { const L = Math.min(W.w / 2 - a, 4.5 + jit(id++) * 4), gone = r > 5 ? jit(id * 3.1) > 0.02 : jit(id * 1.7) > 0.42, h = 0.75 + r * 1.42, lean = (r / 8) ** 2 * -1.5 * inn + 0.35 * inn;
        if (!gone) out.push(S(rbox(L - 0.12, 1.34, 0.6, 0.12, 2), { ...WOOD, c: r === 5 ? 0x1f7f86 : r === 6 ? 0xc99a3c : any(id, HULL) }, ...F(a + L / 2, h, lean), jit(id * 2.3) * 0.05 + inn * r * 0.035, turn, jit(id * 5.1) * 0.05)); a += L; }
    }
    for (let a = -W.w / 2 + 1.2; a < W.w / 2; a += 3.6) { const top = 10.6 + jit(id++) * 2.6; out.push(S(rbox(0.8, top + 1, 0.8, 0.2, 2), { ...WOOD, c: 0x4a2f1e }, ...F(a, top / 2 - 0.4, 0.75 * inn), inn * 0.06, turn, 0)); }
    if (w > 1) for (const a of [-5, 1.5, 8]) out.push(S(box(1.7, 1.5, 0.75), { c: 0x140e0b }, ...F(a, 5.2, 0.05), 0, turn, 0), S(rod(0.45, 2.6, 0.36, 14), { c: 0x2a2b31, m: 0.6, r: 0.45 }, ...F(a, 5.1, -1 * inn), HALF, turn, 0));
  });
  // Ribs meeting overhead, thinned out so there is plenty of light, and a few deck planks left on top
  const [A, B, C, D] = walls, FA = [frame(A), frame(B)], FB = [frame(C), frame(D)], side = (F, W, t) => F(t * W.w - W.w / 2, 0, 0);
  const spine = []; for (const [k, W, F, V, G] of [[1, A, FA[0], C, FB[0]], [0, B, FA[1], D, FB[1]]]) for (const t of k ? [0.95, 0.72, 0.5, 0.28, 0.06] : [0.86, 0.62, 0.38, 0.14]) {
    const p = side(F, W, t), q = side(G, V, t), y = W.y, m = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2], broke = jit(spine.length * 3.7 + 1) > 0.28; spine.push([m[0], y + 13.4, m[1]]);
    const arc = (from, reach) => S(tube([[from[0], y + 8.5, from[2]], [mix(from[0], m[0], 0.22), y + 11.6, mix(from[2], m[1], 0.22)], [mix(from[0], m[0], reach), y + 11.6 + 1.8 * reach, mix(from[2], m[1], reach)]], 0.42, 10, 7), { ...WOOD, c: 0x4a2f1e }); out.push(arc(p, broke ? 0.55 : 1), arc(q, 1));
  }
  out.push(S(tube(spine, 0.6, 30, 8), { ...WOOD, c: 0x5a3b26 }));
  for (let k = 0; k < spine.length - 1; k++) for (let j = -3; j <= 3; j++) if (jit(k * 7.3 + j * 2.9) > 0.08 && Math.abs(j) > 0) { const a = spine[k], b = spine[k + 1], ang = Math.atan2(b[2] - a[2], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[2] - a[2]); out.push(S(rbox(L * 1.05, 0.3, 1.15, 0.08, 2), { ...WOOD, c: any(k * 9 + j, [0x9a7448, 0x8a6540, 0xa98352]) }, (a[0] + b[0]) / 2 - Math.sin(ang) * j * 1.35, a[1] + 0.3 - Math.abs(j) * 0.38, (a[2] + b[2]) / 2 + Math.cos(ang) * j * 1.35, 0, -ang, 0)); }
  // Mast leaning out of the deck with a torn sail, and a crow's nest
  const M = spine[3], base = new THREE.Vector3(M[0], M[1] - 0.5, M[2]), up = new THREE.Vector3(-0.34, 1, -0.5).normalize(), H = 17, top = base.clone().addScaledVector(up, H), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up), E = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  const lean = (geo, look, d) => { const g = S(geo, look), p = base.clone().addScaledVector(up, d); g.applyQuaternion(q); return g.translate(p.x, p.y, p.z); }; void E; void top;
  out.push(lean(rod(0.62, H, 0.4, 12), { ...WOOD, c: 0x6b4529 }, H / 2), lean(rod(0.26, 13, 0.26, 8).rotateZ(HALF), { ...WOOD, c: 0x6b4529 }, H * 0.8), lean(rod(1.2, 1.3, 1.45, 16), { ...WOOD, c: 0x8a6540 }, H * 0.94));
  const sail = (flip) => grid(12, 20, (r, c) => { const u = c / 19 - 0.5, v = r / 11, torn = (0.55 + 0.45 * Math.abs(Math.sin(c * 1.9)) * (c % 5 === 2 ? 0.4 : 1)); return [u * (11.4 - v), -v * 7.4 * torn, Math.sin(v * 2.4) * 1.6 + Math.sin(c * 0.8) * 0.25 * v]; }, { flip }), cloth = { c: (x, y) => (Math.floor((y + 40) / 1.9) % 2 ? 0xf2e6cc : 0xc94638), r: 0.95 }; out.push(lean(sail(false), cloth, H * 0.8), lean(sail(true), cloth, H * 0.8));
  // Treasure tucked against the side, just inside
  const T0 = frame(D)(6, 0, Math.sign((mid[0] - D.x) * Math.sin(D.turn || 0) + (mid[1] - D.z) * Math.cos(D.turn || 0)) * 2.3); out.push(S(rbox(2.4, 1.2, 1.5, 0.15, 2), { ...WOOD, c: 0x7a4a26 }, T0[0], T0[1] + 0.9, T0[2], 0, D.turn), S(rod(0.76, 2.4, 0.76, 16).rotateZ(HALF), { ...WOOD, c: 0x7a4a26 }, T0[0], T0[1] + 1.95, T0[2] + 0.7, -0.5, D.turn), ...range(16, (k) => S(rod(0.24, 0.08, 0.24, 10), { c: 0xffc83a, m: 0.7, r: 0.3, e: GLOW.inner }, T0[0] + jit(k) * 2.1, T0[1] + 1.5 + jit(k + 9) * 0.3, T0[2] + jit(k + 4) * 1.2, jit(k) * 2, k, 0)));
  return out;
}

/* ---------- On the main road ---------- */
const RED = 0xa82a24, CREAM = 0xf4efe2;
// Boards standing along one side of the road between two heights
const boards = (T, C, lat, lo, hi, step, look, skip) => { const out = []; for (let s = C.from + step / 2, k = 0; s < C.to; s += step, k++) if (!skip?.(k)) out.push(stand(T, s, lat, (lo + hi) / 2, box(step * 0.95, hi - lo, 0.34), look(k))); return out; };
const beam = (T, a, la, ha, b, lb, hb, t, look) => { const p = new THREE.Vector3(...along(T, a, la, ha)), q = new THREE.Vector3(...along(T, b, lb, hb)), d = q.clone().sub(p), g = S(box(t, d.length(), t), look); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); return g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); };
const gable = (T, s, pts, look, depth = 0.5) => stand(T, s, 0, 0, slab(pts, depth, 0.05, 1), look, 0, -HALF, 0);

// Rows of shingles over a roof. half: the right-hand slope from the eave up to the ridge, as [lat, height].
function shingles(T, C, over, half, tones, moss) {
  const out = [], len = half.slice(1).map((q, k) => Math.hypot(q[0] - half[k][0], q[1] - half[k][1])), all = len.reduce((a, b) => a + b, 0), rows = Math.round(all / 1.75), at = (d) => { let k = 0; while (k < len.length - 1 && d > len[k]) d -= len[k++]; const t = d / len[k], a = half[k], b = half[k + 1]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2(b[1] - a[1], a[0] - b[0])]; };
  const from = C.from - over, to = C.to + over, n = Math.round((to - from) / 2.1), step = (to - from) / n;
  for (const side of [-1, 1]) for (let r = 0; r < rows; r++) { const [o, h, tilt] = at(((r + 0.5) * all) / rows), odd = r % 2 ? 0.5 : 0;
    for (let k = 0; k < n + (odd ? 1 : 0); k++) { const id = k * 31.7 + r * 7.3 + side, a = Math.max(from, from + (k - odd) * step), b = Math.min(to, from + (k - odd + 1) * step); if (b - a < 0.3) continue; const c = new THREE.Color(any(id, tones)).multiplyScalar(0.9 + (jit(id * 1.9) + 0.5) * 0.24); if (moss && jit(id * 0.37) > 0.44) c.lerp(new THREE.Color(0x71803a), 0.55);
      out.push(stand(T, (a + b) / 2, side * o, h + 0.28, box((b - a) * 0.95, 0.3, (all / rows) * 1.3), { c: c.getHex(), r: 0.88, g: 'wood' }, side * (tilt - 0.13), jit(id * 3.3) * 0.03)); } }
  const [, ridge] = half[half.length - 1]; for (let k = 0; k < n; k++) out.push(stand(T, from + (k + 0.5) * step, 0, ridge + 0.5, rbox(step * 0.98, 0.42, 1.5, 0.12, 1), { c: any(k * 3.1, tones), r: 0.85, g: 'wood' }));
  return out;
}

export function coveredBridge(T, C) {
  const out = [], P = (s, o, h) => along(T, s, o, h), eave = 7.6, top = 13.4, W = 11.6;
  if (!C.open) out.push(arch(P, C.from - 1.6, C.to + 1.6, 1, [[-14, eave - 1.1], [-7, 9.9], [0, top - 0.5], [7, 9.9], [14, eave - 1.1]].flatMap((q, k, l) => (l[k + 1] ? range(6, (j) => [mix(q[0], l[k + 1][0], j / 6), mix(q[1], l[k + 1][1], j / 6)]) : [q])), [[-14.4, eave - 0.9], [-7.2, 10.5], [0, top], [7.2, 10.5], [14.4, eave - 0.9]].flatMap((q, k, l) => (l[k + 1] ? range(6, (j) => [mix(q[0], l[k + 1][0], j / 6), mix(q[1], l[k + 1][1], j / 6)]) : [q])), null, { c: 0x5a4030, r: 0.9, g: 'wood' }, 2));
  if (!C.open) out.push(shingles(T, C, 1.6, [[14.6, eave - 1], [7.2, 10.5], [0, top]], [0xa9714a, 0x96603c, 0xb98558, 0x8a5636, 0xa67d5c], true));
  for (const s of [-1, 1]) {
    out.push(boards(T, C, s * W, 1.2, 4, 1.05, (k) => ({ ...WOOD, c: k % 3 ? 0xb3342b : RED })), boards(T, C, s * W, 6.6, 7.7, 2.1, () => ({ ...WOOD, c: RED })));
    const n = Math.round((C.to - C.from) / 6), d = (C.to - C.from) / n; for (let k = 0; k <= n; k++) { const a = C.from + k * d; out.push(beam(T, a, s * (W - 0.1), -2, a, s * (W - 0.1), 7.8, 0.75, { ...WOOD, c: CREAM })); if (k < n) out.push(beam(T, a, s * W, 4, a + d, s * W, 6.7, 0.4, { ...WOOD, c: CREAM }), beam(T, a, s * W, 6.7, a + d, s * W, 4, 0.4, { ...WOOD, c: CREAM })); }
  }
  if (C.open) return out;
  for (let a = C.from + 6; a < C.to - 3; a += 6) out.push(beam(T, a, -W, 7.7, a, W, 7.7, 0.5, { ...WOOD, c: 0x7a5534 }));
  for (const [s, e] of [[C.from - 0.6, -1], [C.to + 0.6, 1]]) { out.push(gable(T, s, [[-W - 0.6, 6.4], [W + 0.6, 6.4], [W + 0.9, 7.4], [0, top - 0.6], [-W - 0.9, 7.4]], { ...WOOD, c: RED }), beam(T, s + e * 0.4, -W - 0.4, 6.4, s + e * 0.4, W + 0.4, 6.4, 0.6, { ...WOOD, c: CREAM })); for (const q of [-1, 1]) out.push(beam(T, s + e * 0.4, q * (W + 2.6), 6.6, s + e * 0.4, 0, top + 0.1, 0.6, { ...WOOD, c: CREAM }), beam(T, s + e * 0.2, q * W, -2, s + e * 0.2, q * W, 6.6, 0.95, { ...WOOD, c: CREAM }), beam(T, s + e * 0.3, q * W, 4.2, s + e * 0.3, q * (W - 3.2), 6.4, 0.45, { ...WOOD, c: CREAM })); }
  return out;
}

export function redTunnel(T, C) {
  const n = 97, P = (s, o, h) => along(T, s, o, h), OUT = vault(n, 19, 19, -5, 0.86), IN = vault(n, 11.9, 11.2, -1.4, 0.72), noise = (s, k, f) => {
    if (f === 0) return (fbm(s * 0.16, k * 9, 2, 0, 5) - 0.5) * 1.5;
    const big = (fbm(s * 0.07 + 5, k * 3.4, 4, 0, 21) - 0.5) * 8, h = Math.sin(Math.PI * k) * 19 - 5 + big * 0.7, q = (((h + fbm(s * 0.1, k * 4, 2, 0, 4) * 2) / 3.4) % 1 + 1) % 1; // ledges, like layers of old seabed
    return (big + (fbm(s * 0.3, k * 13, 2, 0, 8) - 0.5) * 2.6 + (q < 0.72 ? q * 0.9 : (1 - q) * 2.3) * 1.5 * (1 - Math.sin(Math.PI * k) ** 6) - Math.max(0, 1 - Math.min(s - C.from, C.to - s) / 7) * 1.6) * f;
  };
  const strata = (x, y, z) => { const q = y * 0.72 + fbm(x * 0.05, z * 0.05, 2, 0, 3) * 3, k = ((q % 4) + 4) % 4; return y > 18 + (fbm(x * 0.16, z * 0.16, 3, 0, 9) - 0.5) * 9 ? (k < 2 ? 0x6d8a2f : 0x7d9638) : k < 1 ? 0xa54a22 : k < 1.9 ? 0xbd6230 : k < 2.5 ? 0x74290f : k < 3.4 ? 0xb35628 : 0xd08a50; };
  const out = [arch(P, C.from, C.to, 1.5, IN, OUT, noise, { c: strata, r: 0.95, g: 'crumb' }, 7)];
  for (let k = 0; k < 26; k++) { const q = k % 2 ? 1 : -1, end = k < 10, s = end ? (k % 4 < 2 ? C.from - 1 - jit(k) * 3 : C.to + 1 + jit(k) * 3) : mix(C.from, C.to, jit(k * 1.7) + 0.5), r = 1 + (jit(k * 2.9) + 0.5) * 2; out.push(stand(T, s, q * ((end ? 15.5 : 20) + jit(k * 5.3) * 5), 0.2, new THREE.IcosahedronGeometry(r, 2).scale(1.2, 0.8, 1), { c: any(k, [0xa54a22, 0xbd6230, 0x8a3a1a]), r: 0.95, g: 'crumb' }, 0, k)); }
  for (let s = C.from + 5, k = 0; s < C.to - 3; s += 9, k++) for (const q of [-1, 1]) out.push(stand(T, s, q * 9.4, 6.9, rbox(1.5, 0.7, 0.8, 0.2, 2), { c: 0x2c2d33, r: 0.5 }), stand(T, s, q * 9.1, 6.5, ball(0.42, 12, 8), { c: 0xffc46a, e: GLOW.lamp }));
  return out;
}

export function barn(T, C) {
  const out = [], P = (s, o, h) => along(T, s, o, h), W = 11.5, eave = 7.4, line = (l, n) => l.flatMap((q, k) => (l[k + 1] ? range(n, (j) => [mix(q[0], l[k + 1][0], j / n), mix(q[1], l[k + 1][1], j / n)]) : [q]));
  const OUT = line([[-13.6, 6.6], [-9.6, 12.2], [0, 15.6], [9.6, 12.2], [13.6, 6.6]], 5), IN = OUT.map(([o, h]) => [o * 0.965, h - 0.5]);
  out.push(arch(P, C.from - 1.4, C.to + 1.4, 1, IN, OUT, null, { c: 0x4a4650, r: 0.85, g: 'wood' }, 2), shingles(T, C, 1.4, [[13.7, 6.5], [9.6, 12.2], [0, 15.6]], [0x6f7d8c, 0x5f6c7b, 0x808d9a, 0x566270, 0x74808a]));
  for (const s of [-1, 1]) { const open = (k) => k % 9 === 4 || k % 9 === 5; out.push(boards(T, C, s * W, -1.6, 2.6, 1.1, (k) => ({ ...WOOD, c: k % 2 ? RED : 0xb63028 })), boards(T, C, s * W, 2.6, 5, 1.1, (k) => ({ ...WOOD, c: k % 2 ? RED : 0xb63028 }), open), boards(T, C, s * W, 5, eave + 0.6, 1.1, (k) => ({ ...WOOD, c: k % 2 ? RED : 0xb63028 })), beam(T, C.from, s * W, 5.1, C.to, s * W, 5.1, 0.45, { ...WOOD, c: CREAM }), beam(T, C.from, s * W, 2.6, C.to, s * W, 2.6, 0.45, { ...WOOD, c: CREAM }));
    for (let a = C.from + 0.4; a <= C.to; a += (C.to - C.from - 0.8) / 4) out.push(beam(T, a, s * (W - 0.2), -2, a, s * (W - 0.2), eave + 0.6, 0.7, { ...WOOD, c: 0x7a5534 }), beam(T, a, s * (W - 0.2), 5, a, s * (W - 4), eave + 1.4, 0.45, { ...WOOD, c: 0x7a5534 })); }
  for (let a = C.from + 0.4; a <= C.to; a += (C.to - C.from - 0.8) / 4) out.push(beam(T, a, -W, eave + 0.8, a, W, eave + 0.8, 0.6, { ...WOOD, c: 0x7a5534 }));
  for (const [s, e] of [[C.from - 0.3, -1], [C.to + 0.3, 1]]) {
    out.push(gable(T, s, [[-W, 7], [W, 7], [W + 1, 7.6], [9.3, 11.6], [0, 15], [-9.3, 11.6], [-W - 1, 7.6]], { ...WOOD, c: (x) => (Math.floor(x / 1.1 + 40) % 2 ? RED : 0xb63028) }), stand(T, s + e * 0.35, 0, 10.6, box(0.2, 3.6, 3.8), { c: 0x2b1a14 }), beam(T, s + e * 0.5, -W - 0.4, 7, s + e * 0.5, W + 0.4, 7, 0.6, { ...WOOD, c: CREAM }));
    for (const q of [-1, 1]) out.push(beam(T, s + e * 0.4, q * W, -2, s + e * 0.4, q * W, 7.2, 0.95, { ...WOOD, c: CREAM }), beam(T, s + e * 0.4, q * 13.2, 7, s + e * 0.4, q * 9.4, 12, 0.6, { ...WOOD, c: CREAM }), beam(T, s + e * 0.4, q * 9.6, 11.9, s + e * 0.4, 0, 15.3, 0.6, { ...WOOD, c: CREAM }), beam(T, s + e * 0.5, q * 1.9, 8.8, s + e * 0.5, -q * 1.9, 12.4, 0.3, { ...WOOD, c: CREAM }), beam(T, s + e * 0.5, q * 1.95, 8.7, s + e * 0.5, q * 1.95, 12.5, 0.4, { ...WOOD, c: CREAM }));
    for (const h of [8.7, 12.5]) out.push(beam(T, s + e * 0.5, -2, h, s + e * 0.5, 2, h, 0.4, { ...WOOD, c: CREAM }));
  }
  const m = (C.from + C.to) / 2; out.push(stand(T, m, 0, 16.4, box(3, 2.4, 3), { ...WOOD, c: CREAM }), stand(T, m, 0, 18.6, new THREE.ConeGeometry(2.7, 2.4, 4).rotateY(Math.PI / 4), { c: 0x57606b }), stand(T, m, 0, 20.8, rod(0.08, 2.6), { c: 0x2c2d33 }), stand(T, m, 0, 21.8, slab([[-1.2, 0], [-0.6, 0.6], [-0.9, 1.5], [0, 0.8], [0.7, 0.9], [0.9, 1.6], [1.3, 1.3], [1, 0.4], [0.3, -0.2], [-0.4, -0.2]], 0.1, 0.03, 1), { c: 0xffc21e, m: 0.6, r: 0.4 }));
  return out;
}
export const barnDoors = () => join(...[-1, 1].flatMap((s) => [S(box(0.34, 6.7, 10.2), { ...WOOD, c: (x, y, z) => (Math.floor(z / 1.1 + 40) % 2 ? RED : 0xb63028) }, 0, 3.4, s * 5.2), ...[0.5, 3.4, 6.4].map((y) => S(box(0.55, 0.5, 10.2), { c: CREAM }, 0, y, s * 5.2)), ...[0.4, 10].map((z) => S(box(0.55, 6.6, 0.5), { c: CREAM }, 0, 3.4, s * z)), S(box(0.5, 0.42, 10.4), { c: CREAM }, 0, 1.95, s * 5.2, 0.29), S(box(0.5, 0.42, 10.4), { c: CREAM }, 0, 4.9, s * 5.2, -0.29)]));

// Painted boards over the ways in
export function signs(T, covers) {
  const text = { bridge: ['HONK FIRST', '#8d2f26'], tunnel: null, barn: ['MIND THE HENS', '#8d2f26'] }, g = new THREE.Group(), mats = [];
  for (const C of covers) { const K = text[C.kind]; if (!K) continue; const tex = picture(1024, 160, (c, w, h) => { c.fillStyle = '#f4efe2'; c.fillRect(0, 0, w, h); c.strokeStyle = K[1]; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = K[1]; c.font = 'italic 700 118px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(K[0], w / 2, h / 2 + 8); }), mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, envMapIntensity: 0.3 }); mats.push(mat);
    for (const [s, turn] of [[C.from - 1.35, -HALF], [C.to + 1.35, HALF]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.8), mat); m.position.set(...along(T, s, 0, C.kind === 'barn' ? 7.15 : 8.3)); m.rotation.y = yaw(T, s) + turn; m.castShadow = false; g.add(m); } }
  return { group: g, mats };
}
// Where trees and tall grass must stay away
export function keepOff(T) { const out = []; for (const C of T.covers) for (let i = C.from - 6; i <= C.to + 6; i += 2) for (const s of [-1, 1]) for (const l of C.kind === 'tunnel' ? [13, 15.5, 18, 20.5, 23] : [12, 14.5, 17]) out.push({ hx: T.x[i] + T.nx[i] * l * s, hz: T.z[i] + T.nz[i] * l * s }); return out; }
