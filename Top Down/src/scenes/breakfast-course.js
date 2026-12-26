// The parts of Breakfast table you race through: the fruit bowl, the plate, the
// newspaper, the loaf, the cereal bowl under the knives, and the bench of toys.
import * as THREE from 'three';
import { CLOTH } from '../track.js';
import { dishY } from '../wild.js';
import { shape as S, join, put, picture, sign, range, grid, rbox, ball, rod, ring, pill, lathe, curvy, tube, slab, TAU, HALF } from '../shapes.js';
import { TableParty } from '../table-party.js';
import { hoop, orange } from './breakfast-things.js';
import { GLOW } from '../light.js';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const CHINA = { c: 0xf5f1e6, r: 0.2, g: 'glaze' }, COBALT = 0x2450a8, STEEL = { c: 0xcfd3da, m: 0.9, r: 0.26, g: 'steel' };

const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getSpacedPoints(n).map((q) => [q.x, q.y]);

/* ---------- Bowls and plates you drive across ---------- */
// Where the road meets the rim: direction from the middle, and half the width of the opening.
function doors(T, D) {
  const out = []; for (let i = 0; i < T.n; i++) if (T.wild[i] && T.dishAt(T.x[i], T.z[i]) === D && (!T.wild[(i + 1) % T.n] || !T.wild[(i - 1 + T.n) % T.n])) { const a = Math.atan2(T.z[i] - D.z, T.x[i] - D.x); out.push({ a, w: 13 / Math.max(0.5, Math.abs(T.tx[i] * Math.cos(a) + T.tz[i] * Math.sin(a))) + 4 }); } return out;
}
// lip: steps out from the rim as [out, up], flattened where the road comes in. under: [radius, height] down to the table.
// lower(x, z, y): pushes a point down where something runs over it
function dish(T, D, rows, lip, under, look, lower = null) {
  const gaps = lower ? [] : doors(T, D), open = (a) => gaps.reduce((f, g) => f * smooth(g.w, g.w + 7, Math.abs(wrap(a - g.a)) * D.r), 1), line = [];
  for (const f of [0, 0.4, 0.8, 0.95, 0.985, 1]) line.push(() => [D.flat * f, D.floor]); for (let k = 1; k <= rows; k++) { const r = D.flat + ((D.r - D.flat) * k) / rows; line.push(() => [r, dishY(D, r)]); }
  for (const [o, up] of lip) line.push((f) => [D.r + o, D.rim + up * f - 0.3 * (1 - f)]); for (const q of under) line.push(() => q);
  const N = lower ? 240 : 144; return put(S(grid(line.length, N, (r, c) => { const a = (c / N) * TAU, [d, y] = line[r](open(a)), x = Math.cos(a) * d, z = Math.sin(a) * d; return [x, lower ? lower(D.x + x, D.z + z, y) : y, z]; }, { closed: true }), look), D.x, 0, D.z);
}
// Keeps a bowl or anything like it just under a road that runs through it
function below(T, D) {
  const near = []; for (let i = 0; i < T.n; i++) if (Math.hypot(T.x[i] - D.x, T.z[i] - D.z) < D.r + 24) near.push(i);
  return (x, z, y) => { let top = y; for (const i of near) { const dx = x - T.x[i], dz = z - T.z[i], lat = Math.abs(dx * T.nx[i] + dz * T.nz[i]); if (Math.abs(dx * T.tx[i] + dz * T.tz[i]) > 1.6 || lat > 27) continue; const side = Math.sign(dx * T.nx[i] + dz * T.nz[i]) * Math.min(lat, 12.6), road = Math.max(CLOTH, T.y[i] + T.lean[i] * side - 1); if (road < y) top = Math.min(top, road + (y - road) * smooth(13.4, 27, lat)); } return top; };
}
export const fruitBowl = (T, D) => dish(T, D, 26, [[0.9, 2.4], [2, 3.7], [3.4, 4.1], [4.6, 3.5], [5.1, 2.2]], [[D.r + 3.4, D.rim - 1.4], [D.r - 3, 1.2], [D.r - 9, CLOTH]],
  { c: (x, y, z) => { const r = Math.hypot(x, z); return r > D.r + 0.5 ? 0x8a5226 : Math.abs(r - 36) < 0.8 || Math.abs(r - 15) < 0.8 ? 0x8f5a2c : r < 15 ? 0xc48a50 : 0xb67a42; }, r: 0.46, g: 'wood' }, below(T, D));
export const dinnerPlate = (T, D) => dish(T, D, 54, [[0.7, 0.5], [1.5, 0.7], [2.2, 0.4], [2.4, -0.1]], [[D.r + 1, D.rim - 1.1], [D.flat + 3, 0.1], [D.flat, CLOTH]],
  { ...CHINA, c: (x, y, z) => { const r = Math.hypot(x, z); return (r > 40.6 && r < 43) || (r > 38.4 && r < 39.2) || (r > 27.6 && r < 28.4) ? COBALT : 0xf5f1e6; } });

// Flat bits of breakfast you drive straight over
export function leftovers(D) {
  const out = [], white = grid(7, 60, (r, c) => { const a = (c / 60) * TAU, k = (r / 6) * (9.4 + Math.sin(a * 3 + 1) * 1.2 + Math.sin(a * 5) * 0.8); return [Math.cos(a) * k, r === 6 ? 0 : 0.24, Math.sin(a) * k]; }, { closed: true });
  out.push(S(white, { c: (x, y, z) => (Math.hypot(x, z) > 9.2 ? 0xe9c58e : 0xfffaf0), r: 0.28 }, 10, D.floor, -13));
  const yolk = grid(5, 48, (r, c) => { const a = (c / 48) * TAU, k = (r / 4) * (3.8 + Math.max(0, Math.cos(a - 2.2)) ** 6 * 6.5 + Math.sin(a * 4) * 0.35); return [Math.cos(a) * k, r === 4 ? 0.2 : 0.42, Math.sin(a) * k]; }, { closed: true });
  out.push(S(yolk, { c: 0xff9c08, r: 0.14 }, 10.5, D.floor, -13.4)); // somebody has already driven through it
  for (const [x, z, t] of [[-17, 14, 0.9], [-13, 20, 0.75]]) out.push(S(grid(9, 46, (r, c) => [(c / 45 - 0.5) * 19, 0.35 + Math.sin(c * 0.42) * 0.24, (0.5 - r / 8) * -4.6], { flip: true }), { c: (a, b, c) => (Math.abs(c + Math.sin(a * 0.35) * 0.4) < 0.55 || Math.abs(c) > 1.8 ? 0xf0c9a4 : 0xa83a24), r: 0.3 }, x, D.floor, z, 0, t));
  out.push(range(30, (k) => { const a = k * 2.4, r = 1.05 * Math.sqrt(k); return S(ball(1, 12, 8).scale(1.25, 0.7, 0.85), { c: k % 3 ? 0xc85a1c : 0xd97428, r: 0.18 }, 22 + Math.cos(a) * r, D.floor + 0.35, 13 + Math.sin(a) * r * 0.8, 0, a * 3); }));
  out.push(S(grid(4, 40, (r, c) => { const a = (c / 40) * TAU, k = (r / 3) * (6.4 + Math.sin(a * 3) * 0.7); return [Math.cos(a) * k, r === 3 ? 0 : 0.12, Math.sin(a) * k * 0.85]; }, { closed: true }), { c: 0xb8420f, r: 0.12 }, 22, D.floor, 13));
  return put(out, D.x, 0, D.z);
}

/* ---------- Tunnels that follow the road ---------- */
// A point `s` samples along the road, `lat` to the right of it and `h` above `base`.
function along(T, s, lat, y, lean = 0) { const i = ((Math.floor(s) % T.n) + T.n) % T.n, j = (i + 1) % T.n, f = s - Math.floor(s), m = (k) => T[k][i] + (T[k][j] - T[k][i]) * f; return [m('x') + m('nx') * lat + m('tx') * lean, y, m('z') + m('nz') * lat + m('tz') * lean]; }
export function nearest(T, x, z) { let b = 0, d = 1e9; for (let i = 0; i < T.n; i++) { const q = Math.hypot(T.x[i] - x, T.z[i] - z); if (q < d) { d = q; b = i; } } return b; }

const LOAF_OUT = curve([[-18, 0], [-18.3, 5], [-18.9, 9.4], [-20.6, 12], [-20, 16], [-13.4, 19.8], [0, 21], [13.4, 19.8], [20, 16], [20.6, 12], [18.9, 9.4], [18.3, 5], [18, 0]], 47), LOAF_IN = curve([[-13.7, 0], [-13.7, 7.5], [-12.6, 11.4], [-8, 14.7], [0, 15.9], [8, 14.7], [12.6, 11.4], [13.7, 7.5], [13.7, 0]], 47);
export function loaf(T, R) {
  const c = nearest(T, R.x, R.z), base = 1.3, out = [], CRUMB = { c: 0xf3dcae, r: 0.95, g: 'crumb' }, half = R.d / 2;
  const crust = (x, y) => (y > 18 ? 0x8a4a1c : y > 13 ? 0xa35f26 : y > 9 ? 0xb87432 : 0xc98a48), cut = (x, y, z) => { const q = ((x * 0.5 - z) / 8.4 + 100) % 1; return y > 16.4 && Math.abs(q - 0.5) < 0.13 ? 0xf1d49a : crust(x, y); };
  const piece = (from, to, lean, heel) => {
    const n = Math.max(2, Math.round((to - from) / 1.2) + 1), mix = (s, f, k) => { const q = heel ? Math.min(1, 0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (to - s) / 6) ** 2))) : 1, g = 1 - (1 - f) * q, A = LOAF_OUT[k], B = LOAF_IN[k]; return along(T, s, A[0] + (B[0] - A[0]) * g, base + A[1] + (B[1] - A[1]) * g, A[1] * lean); };
    const at = (r) => from + ((to - from) * r) / (n - 1);
    out.push(S(grid(n, 48, (r, k) => mix(at(r), 0, k)), { c: cut, r: 0.86, g: 'crumb' }), S(grid(n, 48, (r, k) => mix(at(r), 1, k), { flip: true }), CRUMB));
    for (const [s, flip] of [[from, false], [to, true]]) out.push(S(grid(5, 48, (r, k) => mix(s, [0, 0.13, 0.2, 0.6, 1][r], k), { flip }), { ...CRUMB, c: (x, y, z) => { const lat = Math.hypot(x - T.x[c], z - T.z[c]); return lat > 1e3 ? 0 : 0xf3dcae; } }), S(grid(2, 48, (r, k) => { const q = mix(s, r * 0.16, k), o = flip ? 0.05 : -0.05; const i = ((Math.round(s) % T.n) + T.n) % T.n; return [q[0] + T.tx[i] * o, q[1], q[2] + T.tz[i] * o]; }, { flip }), { c: 0x9a5722, r: 0.86, g: 'crumb' }));
  };
  // Three slices, far enough apart to see the road between them
  for (const [k, lean] of [-0.07, -0.03, 0.02].entries()) piece(c - half + k * (half - 1.35), c - half + k * (half - 1.35) + 2.7, lean);
  const board = put([S(rbox(56, 1.9, 54, 0.9, 4), { c: 0xb57f49, r: 0.6, g: 'wood' }, 0, CLOTH + 0.95, 0), S(rbox(11, 1.8, 14, 0.9, 4), { c: 0xb57f49, r: 0.6, g: 'wood' }, 13, CLOTH + 0.95, -32)], R.x, 0, R.z, R.turn);
  return { bread: out, board };
}

const FOLD = curve([[-28, 0.3], [-22, 0.35], [-18.4, 1.6], [-16.6, 5.6], [-14.6, 10.4], [-9, 14.4], [0, 16.2], [9, 14.4], [14.6, 10.4], [16.6, 5.6], [18.4, 1.6], [23, 0.4], [33, 0.3]], 63);
// The morning paper, standing over the road like a tent.
export function newspaper(T, R) {
  const c = nearest(T, R.x, R.z), n = 24, L = R.d, group = new THREE.Group();
  const sheet = (lift, extra, slip) => { const g = grid(n, 64, (r, k) => { const f = r / (n - 1), [o, h] = FOLD[k], w = h > 1 ? 0 : 1; return along(T, c - L / 2 - extra + (L + extra * 2) * f + slip, o * (1 - lift * 0.02), CLOTH + 0.12 + Math.max(0.05, h - lift) + Math.sin(k * 0.5 + f * 9) * 0.1 * (1 - w) + w * (Math.sin(k * 0.9) * 0.14 + 0.1)); }); const uv = []; for (let r = 0; r < n; r++) for (let k = 0; k < 64; k++) uv.push(k / 63, r / (n - 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  const tex = picture(1600, 900, (g, W, H) => {
    const INK = '#1c1b1a', type = (t, x, y, px, style = 'italic 700') => { g.font = `${style} ${px}px "Barlow Condensed", sans-serif`; g.fillText(t, x, y); }, col = (x, y, w, m) => { g.globalAlpha = 0.5; for (let k = 0; k < m; k++) g.fillRect(x, y + k * 15, w * (k % 6 === 5 ? 0.6 : 1), 6); g.globalAlpha = 1; };
    g.fillStyle = '#efe8d6'; g.fillRect(0, 0, W, H); g.fillStyle = INK; g.textAlign = 'center'; type('The Daily Drift', 745, 124, 142); g.fillRect(40, 152, W - 80, 7); type('Breakfast edition. Late by half a lap', 745, 192, 34, '500'); g.fillRect(40, 208, W - 80, 3);
    type('Tiny cars', 578, 318, 112); type('take over', 578, 416, 112); type('kitchen', 578, 514, 112); col(30, 250, 160, 40); col(230, 250, 170, 40); col(430, 556, 290, 21);
    g.fillStyle = '#b9b09c'; g.fillRect(752, 236, 310, 280); g.fillStyle = '#3a3733'; g.save(); g.translate(-48, -24); g.beginPath(); g.ellipse(955, 440, 128, 50, -0.12, 0, 7); g.fill(); g.beginPath(); g.ellipse(950, 396, 72, 44, -0.12, 0, 7); g.fill(); for (const x of [880, 1034]) { g.beginPath(); g.arc(x, 476, 32, 0, 7); g.fill(); } g.fillStyle = '#b9b09c'; for (const x of [880, 1034]) { g.beginPath(); g.arc(x, 476, 14, 0, 7); g.fill(); } g.restore();
    g.fillStyle = INK; col(752, 541, 310, 22); col(1096, 250, 170, 40); type('Toaster denies', 1440, 282, 54); type('aiming at anyone', 1440, 334, 54); col(1296, 360, 290, 14); type('Cat “just looking”', 1440, 626, 46); g.fillRect(1310, 660, 260, 206);
    for (let k = 0; k < 9; k++) for (let j = 0; j < 7; j++) { g.fillStyle = (k * 5 + j * 3 + k * j) % 4 === 0 ? INK : '#f8f3e6'; g.fillRect(1313 + k * 28.6, 663 + j * 28.8, 26, 26); }
  });
  const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, envMapIntensity: 0.25, side: THREE.DoubleSide }), plain = new THREE.MeshStandardMaterial({ color: 0xcfc6b0, roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide });
  for (const [g, m] of [[sheet(0, 0, 0), top], [sheet(0.45, 0.4, 1), plain], [sheet(0.9, -0.2, -1.2), plain]]) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; group.add(q); }
  return { group, mats: [top, plain] };
}

/* ---------- Under the knives ---------- */
export function cerealBowl(P) {
  const out = [S(lathe([[0, 0], [11, 0], [11.6, 0.9], [17, 2], [23, 4.6], [25.8, 7.4], [26.4, 7.8], [25.3, 7.7], [22, 5], [15, 2.8], [0, 2]], 96), { ...CHINA, c: (x, y, z) => { const r = Math.hypot(x, z); return y > 7.2 ? 0x1f9a94 : r > 12 && r < 25.9 && Math.sin(Math.atan2(z, x) * 26) > 0 && y > 3 && y < 5.8 ? 0xf5f1e6 : 0x1f9a94; } })];
  out.push(S(lathe([[0, 6.8], [23.4, 6.8], [24, 6.95]].reverse(), 72), { c: 0xf6f1e4, r: 0.14 }));
  for (let k = 0; k < 92; k++) { const a = k * 2.39996, r = 2.36 * Math.sqrt(k + 0.5); if (r < 22.4) out.push(put(hoop([0xe2a24a, 0xd8923a, 0xecb765, 0xd9622f][k % 4], 1.2), Math.cos(a) * r, 7.05 + (k % 5) * 0.1, Math.sin(a) * r, k)); }
  out.push([S(ball(5, 30, 16).scale(1, 0.32, 1.4), STEEL), S(tube([[0, 0.2, 5], [0, 1.4, 11], [0, 1.4, 24], [0, 0.6, 38]], 0.95, 40, 10).scale(1.35, 1, 1), STEEL)].map((g) => g.rotateX(-0.12).rotateY(Math.PI - 0.45).translate(-4, 8.2, -14)));
  return put(out, P.x, CLOTH, P.z);
}

/* ---------- The bench ---------- */
const PINE = { c: 0xc99a62, r: 0.6, g: 'wood' }, PATCH = [0x7fa3b4, 0xd9d2bf, 0x6b90a6, 0xcfc8b6, 0x8fb0bd, 0xd9d2bf, 0x7699ac];
export function bench(B, y, floor, [spot]) {
  const [x0, z0, x1, z1] = B, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, out = [], n = 4, pd = d / n;
  for (let k = 0; k < n; k++) out.push(S(rbox(w, 3.4, pd - 0.5, 0.7, 3), { ...PINE, c: [0xc99a62, 0xbf8f58, 0xd0a26a, 0xc49460][k] }, cx, y - 1.7, z0 + pd * (k + 0.5)));
  out.push(S(rbox(w - 14, 8, 4, 1, 2), PINE, cx, y - 7.4, z1 - 9), S(rbox(w - 14, 8, 4, 1, 2), PINE, cx, y - 7.4, z0 + 9)); for (const x of [x0 + 12, x1 - 12]) for (const z of [z0 + 9, z1 - 9]) out.push(S(rbox(8, y - 3 - floor, 8, 1, 2), PINE, x, (y - 3 + floor) / 2, z));
  // A patchwork blanket, thin enough to drive on
  const s = 13, nx = 11, nz = 5, bx = 40, bz = 169.6; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const g = grid(3, 3, (r, c) => [bx + (a + c / 2) * s, y + (r === 1 && c === 1 ? 0.24 : 0.07), bz + (b + r / 2) * s], { flip: true }); out.push(S(g, { c: PATCH[(a * 3 + b * 5 + ((a * b) % 3)) % PATCH.length], r: 0.96, g: 'fur' })); }
  for (const [px, pz, pw, pd2] of [[bx + (nx * s) / 2, bz - 0.4, nx * s + 1.6, 0.8], [bx + (nx * s) / 2, bz + nz * s + 0.4, nx * s + 1.6, 0.8], [bx - 0.4, bz + (nz * s) / 2, 0.8, nz * s], [bx + nx * s + 0.4, bz + (nz * s) / 2, 0.8, nz * s]]) out.push(S(rbox(pw, 0.34, pd2, 0.15, 2), { c: 0x33507e, r: 0.95, g: 'fur' }, px, y + 0.12, pz));
  // Somewhere to aim for from the edge of the table: a round felt mat
  const mat = grid(20, 96, (r, c) => { const a = (c / 96) * TAU, q = r === 19 ? 17.4 : (r / 18) * 17; return [Math.cos(a) * q, r === 19 ? 0 : 0.34, Math.sin(a) * q]; }, { closed: true }); out.push(S(mat, { c: (x, y, z) => { const q = Math.hypot(x, z); return q < 4.3 ? 0xe0202a : q < 8.1 ? 0xf6efe2 : q < 12.8 ? 0xe0202a : q < 16.5 ? 0xf6efe2 : 0x33507e; }, r: 0.95, g: 'fur' }, spot.x, y, spot.z));
  return out;
}

const hueBook = [0xb8352c, 0x2c5f8a, 0xe0a63a, 0x3f7f5a, 0x6a4a86, 0xd9763a, 0x2f7f86];
function book(w, h, d, c) { return [S(rbox(w, h * 0.16, d, h * 0.07, 2), { c, r: 0.55 }, 0, h * 0.08, 0), S(rbox(w, h * 0.16, d, h * 0.07, 2), { c, r: 0.55 }, 0, h * 0.92, 0), S(rbox(h * 0.2, h, d, h * 0.09, 2), { c, r: 0.55 }, -w / 2 + h * 0.1, h / 2, 0), S(new THREE.BoxGeometry(w - h * 0.35, h * 0.72, d - h * 0.3), { c: 0xf0e8d4, r: 0.95, g: 'paper' }, h * 0.05, h / 2, 0)]; }
// Piles of books hold up the ramp where it leaves the bench.
export function bookPiles(T, floor, table) {
  const out = []; let q = 0;
  for (const u of [8.45, 8.95, 9.42]) {
    const i = T.u.findIndex((v) => v >= u), top = T.y[i] - 2 - Math.abs(T.slope[i]) * 16, h = Math.atan2(T.tz[i], T.tx[i]); if (T.x[i] < table[2] + 6) continue; let y = floor;
    while (y < top - 0.5) { const t = Math.min(top - y, 6 + ((q * 7) % 5)), last = top - y - t < 3 ? top - y : t; out.push(put(book(31 - ((q * 3) % 5), last, 27 - ((q * 5) % 4), hueBook[q % 7]), T.x[i] + Math.sin(q * 2.1) * 1.6, y, T.z[i] + Math.cos(q * 1.7) * 1.4, -h + HALF + Math.sin(q * 2.7) * 0.16)); y += last; q++; }
  }
  return out;
}

function backpack({ w, d, h }) {
  const B = { c: 0x2458a8, r: 0.85, g: 'fur' }, Y = { c: 0xf2b21c, r: 0.8, g: 'fur' }, K = { c: 0x1d2333, r: 0.7 };
  return [S(rbox(w * 0.88, h * 0.86, d * 0.8, 6.4, 6), B, 0, h * 0.44, -d * 0.06), S(rbox(w * 0.64, h * 0.4, d * 0.34, 3, 5), Y, 0, h * 0.28, d * 0.33), S(tube([[-w * 0.42, h * 0.62, d * 0.28], [-w * 0.3, h * 0.83, d * 0.31], [0, h * 0.86, d * 0.32], [w * 0.3, h * 0.83, d * 0.31], [w * 0.42, h * 0.62, d * 0.28]], 0.42, 40, 8), K), S(rbox(w * 0.5, 0.6, 0.6, 0.25, 2), K, 0, h * 0.42, d * 0.49), S(rbox(1, 3, 0.7, 0.3, 2), { c: 0xe0202a, r: 0.4 }, w * 0.24, h * 0.36, d * 0.52),
    S(ring(3.6, 0.8, 24, 8, Math.PI), K, 0, h * 0.86, -d * 0.1), ...[-1, 1].flatMap((s) => [S(tube([[s * w * 0.24, h * 0.8, -d * 0.4], [s * w * 0.34, h * 0.6, -d * 0.66], [s * w * 0.36, h * 0.25, -d * 0.6], [s * w * 0.3, h * 0.08, -d * 0.36]], 1.2, 30, 8).scale(1.3, 1, 1), K), S(rbox(3.4, h * 0.34, d * 0.42, 1.5, 4), { ...B, c: 0x1c4688 }, s * w * 0.45, h * 0.24, 0)]),
    S(rod(2.6, 0.5, 2.6, 24).rotateX(HALF), { c: 0xe0202a, r: 0.35 }, -w * 0.2, h * 0.3, d * 0.51), S(rod(1.7, 0.6, 1.7, 5).rotateX(HALF), { c: 0xf6efe2, r: 0.35 }, -w * 0.2, h * 0.3, d * 0.52)];
}
function yarn({ r }) {
  const Y = (c) => ({ c, r: 0.95, g: 'fur' }), A = r === 8.5 ? [0xd9467a, 0xe86a96] : [0x2f9a94, 0x46b5ae], out = [S(ball(r * 0.93, 36, 24), Y(A[0]), 0, r, 0)];
  for (let k = 0; k < 20; k++) { const g = ring(r * (0.9 + (k % 3) * 0.015), 0.62, 44, 6), t = (k % 5) * 0.09 - 0.18, s = Math.sqrt(1 - t * t); g.scale(s, s, 1).translate(0, 0, t * r); g.rotateX(((k / 5) | 0) * 0.86 + k * 0.05).rotateY(((k / 5) | 0) * 1.35); out.push(S(g, Y(A[k % 2]), 0, r, 0)); }
  out.push(S(tube([[r * 0.6, 0.3, r * 0.7], [r + 5, 0.28, r + 2], [r + 9, 0.28, r - 3], [r + 15, 0.28, r], [r + 19, 0.28, r + 5]], 0.4, 60, 6), Y(A[1]))); return out;
}
const pictureBooks = ({ w, d, h }) => [put(book(w, h * 0.5, d, 0x2f7f86), 0, 0, 0), put(book(w * 0.92, h * 0.5, d * 0.94, 0xd9463a), 0, h * 0.5, 0, 0.09)];
const letterBlock = ({ w, h }, k) => [S(rbox(w, h, w, 0.9, 4), { c: [0xe0a63a, 0x2c6fb0][k % 2], r: 0.5 }, 0, h / 2, 0)];
function dino({ r }) {
  const G = { c: (x, y, z) => (Math.sin(x * 1.1) + Math.sin(z * 1.3 + y) > 1.05 ? 0x3f8f4a : 0x62b356), r: 0.45 }, s = r / 7, out = [S(ball(4.6, 32, 20).scale(1.28, 0.95, 0.95), G, 0, 6, 0), S(tube([[3.6, 7, 0], [6.4, 9.6, 0], [6.8, 13, 0], [8, 15, 0]], 1.6, 24, 14), G), S(ball(2.3, 24, 16).scale(1.35, 0.9, 1), G, 9, 15.2, 0), S(tube([[-4, 6, 0], [-8, 4.6, 0], [-11.5, 2.6, 0.6], [-14, 2, 1.6]], 1.5, 24, 12), G), S(ball(1.45, 14, 10), G, -14, 2, 1.6)];
  for (const [x, z] of [[-2.6, -2.6], [-2.6, 2.6], [2.8, -2.6], [2.8, 2.6]]) out.push(S(rod(1.7, 5, 1.5, 16), G, x, 2.5, z)); for (let k = 0; k < 6; k++) out.push(S(new THREE.ConeGeometry(1, 2.2, 4), { c: 0xf2a23a, r: 0.5 }, 3.2 - k * 2.1, 10.6 - Math.abs(k - 1.8) * 0.7 - (k > 4 ? 0.8 : 0), 0)); for (const z of [-1, 1]) out.push(S(ball(0.55, 12, 8), { c: 0x14161a, r: 0.15 }, 10, 16, z * 1.75));
  return put(out, 0, 0, 0, 0, s);
}
function pencil({ w, h }, k) {
  const c = [0xe0202a, 0x2c8f5a][k % 2], R = h / 2; return [S(new THREE.CylinderGeometry(R, R, w - 9, 6).rotateZ(HALF), { c, r: 0.35 }, -1.4, R, 0), S(new THREE.CylinderGeometry(R, 0.5, 4.6, 12).rotateZ(HALF), { c: 0xe8c48c, r: 0.85 }, w / 2 - 3.6, R, 0), S(new THREE.CylinderGeometry(0.5, 0.05, 1.4, 10).rotateZ(HALF), { c: 0x22252c, r: 0.6 }, w / 2 - 0.7, R, 0), S(rod(R * 1.02, 1.6, R * 1.02, 16).rotateZ(HALF), { c: 0xd8b45a, m: 0.85, r: 0.3 }, -w / 2 + 2.6, R, 0), S(rod(R * 0.95, 2, R * 0.95, 16).rotateZ(HALF), { c: 0xe58a94, r: 0.9 }, -w / 2 + 1, R, 0)];
}
const roll = ({ w, h }) => [S(new THREE.CapsuleGeometry(h / 2, w - h, 8, 22, w - h).rotateZ(HALF), { c: (x) => (((x + 500) % 16) < 4 ? 0xe9e1cd : ((x + 500) % 16) < 12 ? 0xc9543c : 0x33507e), r: 0.96, g: 'fur' }, 0, h / 2, 0), ...[-0.42, -0.14, 0.14, 0.42].map((f) => S(ring(h / 2 + 0.1, 0.4, 24, 8).rotateY(HALF), { c: 0xe0a63a, r: 0.7 }, w * f, h / 2, 0))];
const rail = ({ w, h, d }) => [S(rbox(w, h, d, 1.3, 4), { c: 0xb57f49, r: 0.55, g: 'wood' }, 0, h / 2, 0)];

const apple = ({ r }) => put([S(lathe([[0, 1.2], [1.8, 0.1], [4.2, 0.4], [6, 3.4], [6.2, 6.4], [4.8, 9], [2.4, 9.8], [0.6, 8.9], [0, 8.4]], 56), { c: (a, b, c) => { const t = Math.max(0, Math.sin(Math.atan2(c, a) * 2 + b * 0.3)) * 0.8; return new THREE.Color(0xc8201c).lerp(new THREE.Color(0xe8a03a), t * t); }, r: 0.2 }), S(tube([[0, 8.4, 0], [0.3, 10.4, 0], [1.1, 12, 0.3]], 0.38, 10, 7), { c: 0x4a3018 }), S(ball(1, 18, 10).scale(2.6, 0.18, 1.2), { c: 0x5a9a3a, r: 0.5, g: 'leaf' }, 3, 11.4, 0.6, 0, 0.2, 0.25)], 0, 0, 0, 0, r / 6.2);
const pear = ({ r }) => put([S(lathe([[0, 0.7], [1.6, 0], [4.2, 0.6], [6.2, 3.2], [6.6, 5.8], [5.6, 9], [3.9, 11.8], [3, 14], [2.1, 15.4], [0.7, 15.9], [0, 15.6]], 56), { c: (a, b, c) => { const t = Math.max(0, Math.sin(Math.atan2(c, a) + 0.6)); return new THREE.Color(0xa9c23e).lerp(new THREE.Color(0xe0b53a), t * 0.7); }, r: 0.38, g: 'peel' }), S(tube([[0, 15.4, 0], [0.2, 17, 0], [1, 18.4, 0.2]], 0.36, 10, 7), { c: 0x4a3018 })], 0, 0, 0, 0.6, r / 6.6);
const sausage = ({ w, d }) => { const R = d / 2 - 0.1, c = (a, b, q) => (Math.sin(a * 0.9) + Math.sin(q * 2 + a) > 1.1 ? 0x5c2a12 : 0x9c4d22), L = w / 2 - R; return [S(tube([[-L, 0, 0.9], [-L * 0.5, 0, 0], [0, 0, -0.4], [L * 0.5, 0, 0], [L, 0, 0.9]], R, 90, 44), { c, r: 0.24 }, 0, R - 0.2, 0), ...[-1, 1].map((s) => S(ball(R, 44, 24).scale(1.12, 1, 1), { c, r: 0.24 }, s * L, R - 0.2, 0.9))]; };
const tomato = ({ r }) => [S(ball(r, 90, 40).scale(1, 0.72, 1), { c: (x, y, z) => { const q = Math.hypot(x, z) / r, a = Math.atan2(z, x); return y > r * 0.4 && q < 0.76 ? (Math.sin(a * 5) > 0.35 && q > 0.27 ? 0xf0a046 : 0xd23a1c) : 0xc42414; }, r: 0.16 }, 0, r * 0.62, 0)];
const mushroom = ({ r }) => [S(rod(r * 0.42, 3, r * 0.36, 20), { c: 0xf0e2c8, r: 0.7 }, 0, 1.4, 0), S(curvy([[0, r * 0.55], [r * 0.85, r * 0.42], [r, r * 0.52], [r * 0.9, r * 0.85], [r * 0.5, r * 1.2], [0, r * 1.3]], 44, 64), { c: (x, y, z) => (y < r * 0.5 ? 0x7a5236 : Math.sin(x * 1.5 + 1) * Math.sin(z * 1.4) > 0.55 ? 0xb8854e : 0xdcb684), r: 0.35 })];
const SOLIDS = { bag: backpack, yarn, books: pictureBooks, block: letterBlock, dino, pencil, bolster: roll, skirt: rail, apple, green: pear, orange: ({ r }) => put(orange(), 0, r * 0.97, 0, 0.7, r), sausage, tomato, mushroom };
export function solids(list) { const seen = {}; return list.map((Q) => put(SOLIDS[Q.kind](Q, (seen[Q.kind] = (seen[Q.kind] ?? -1) + 1)), Q.x, Q.y - (Q.r ? 0.25 : 0), Q.z, Q.turn || 0)); }

/* ---------- Printed bits: book cover, letters, start board ---------- */
// They share one picture. Each sticker is [x, y, w, h] in it, then its size and where it goes.
export function stickers(list) {
  const map = picture(1024, 1024, (g) => {
    const type = (t, x, y, px, fill, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.font = `italic 700 ${px}px "Barlow Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(t, 0, 0); g.restore(); };
    
    g.fillStyle = '#d9463a'; g.fillRect(0, 200, 620, 420); g.fillStyle = '#ffc93a'; g.beginPath(); for (let k = 0; k < 32; k++) { const a = (k / 32) * TAU, r = k % 2 ? 150 : 205; g.lineTo(310 + Math.cos(a) * r * 1.35, 440 + Math.sin(a) * r * 0.75); } g.fill(); type('My first', 310, 262, 84, '#fff6e0'); type('handbrake turn', 310, 566, 84, '#fff6e0');
    g.fillStyle = '#2458a8'; g.beginPath(); g.ellipse(310, 448, 120, 42, -0.12, 0, 7); g.fill(); g.beginPath(); g.ellipse(300, 410, 66, 38, -0.12, 0, 7); g.fill(); g.fillStyle = '#17171a'; for (const x of [238, 382]) { g.beginPath(); g.arc(x, 486, 29, 0, 7); g.fill(); }
    ['D', 'R', 'I', 'F', 'T', '!'].forEach((t, k) => { const x = 640 + (k % 2) * 190, y = 210 + ((k / 2) | 0) * 190; g.fillStyle = '#fff3d8'; g.fillRect(x, y, 180, 180); type(t, x + 90, y + 98, 176, ['#d9463a', '#2458a8', '#2c8f5a', '#e07a1c', '#6a4a86', '#d9463a'][k]); });
  });
  const pos = [], nor = [], uv = [], idx = [], v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const { at: [x, y, w, h], size: [W, H], m } of list) { const b = pos.length / 3; n.set(0, 0, 1).transformDirection(m); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { v.set((a * W) / 2, (c * H) / 2, 0).applyMatrix4(m); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push((x + ((a + 1) / 2) * w) / 1024, 1 - (y + ((1 - c) / 2) * h) / 1024); } idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.55, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); mesh.receiveShadow = true; return mesh;
}
const place = (x, y, z, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
export function solidStickers(list) {
  const out = []; let k = 0;
  for (const Q of list) {
    if (Q.kind === 'books') out.push({ at: [0, 200, 620, 420], size: [Q.w * 0.84, Q.d * 0.84], m: place(Q.x, Q.y + Q.h + 0.03, Q.z, (Q.turn || 0) + 0.09, -HALF) });
    if (Q.kind === 'block') { const t = Q.turn || 0, tile = (n) => [640 + (n % 2) * 190, 210 + ((n / 2) | 0) * 190, 180, 180], s = Q.w * 0.76, o = Q.w / 2 + 0.03; out.push({ at: tile(k), size: [s, s], m: place(Q.x, Q.y + Q.h + 0.03, Q.z, t, -HALF) }); [0, 1, 3].forEach((q, j) => { const a = t + q * HALF; out.push({ at: tile((k + 2 + j) % 6), size: [s, s], m: place(Q.x + Math.sin(a) * o, Q.y + Q.h / 2, Q.z + Math.cos(a) * o, a) }); }); k++; }
  }
  return out;
}

/* ---------- Start lights and the finish ---------- */
const fork = () => S(slab([[-1, -23], [1, -23], [1.35, -8], [0.75, 4], [1, 7], [2.8, 9.5], [2.9, 22], [2.2, 23], [1.7, 22], [1.65, 12.5], [1.05, 12.5], [0.95, 22.5], [0, 23.4], [-0.95, 22.5], [-1.05, 12.5], [-1.65, 12.5], [-1.7, 22], [-2.2, 23], [-2.9, 22], [-2.8, 9.5], [-1, 7], [-0.75, 4], [-1.35, -8]], 0.3, 0.2, 2), STEEL);
const cheese = (x, z, t) => put([S(slab([[-4, -3.2], [4, -3.2], [4, 3.2], [-4, 3.2]], 3.4, 0.5, 3).rotateX(-HALF), { c: 0xffc83c, r: 0.45 }, 0, 2, 0), ...[[-2, 4.25, 1.6, 0.8], [1.8, 4.25, -1.4, 1], [2.4, 2.2, 3.6, 0.9], [-1.6, 1.8, 3.6, 0.7]].map(([a, b, c, r]) => S(ball(r, 14, 10), { c: 0xe0a01e, r: 0.6 }, a, b, c))], x, 0, z, t);

// Three fried eggs on a griddle are the start lights. When you finish: party poppers,
// shaken lemonade and sparklers in a cupcake.
export class Party extends TableParty {
  constructor(T, { kit, uniforms }) {
    super(T, uniforms);
    const LINE = 3, i = LINE, at = (k, lat) => { const q = (LINE + k + T.n) % T.n; return [T.x[q] + T.nx[q] * lat, T.z[q] + T.nz[q] * lat]; };
    
    const mesh = (g, m = kit) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; this.root.add(q); return q; }, fixed = [], [bx, bz] = at(0, -21.5), Y = CLOTH;
    // The griddle on two forks, tipped back so it reads from above
    const face = place(bx, 11.4, bz + 1, 0, -0.62), flat = [S(rbox(21.4, 8, 1.2, 0.9, 4), { c: 0x1b1c20, r: 0.45, m: 0.3 }, 0, 0.6, 0), S(rbox(20.4, 7, 0.5, 0.6, 3), { c: 0x2a2c32, r: 0.55, m: 0.3 }, 0, 0.6, 0.5), S(rbox(21.4, 3.9, 1, 0.7, 4), { c: 0xb88a54, r: 0.6, g: 'wood' }, 0, -5.8, 0)];
    for (const k of [-1, 0, 1]) { const e = grid(6, 44, (r, c) => { const a = (c / 44) * TAU, q = (r / 5) * (3.05 + Math.sin(a * 3 + k * 2) * 0.24 + Math.sin(a * 5 + k) * 0.16); return [Math.cos(a) * q, -Math.sin(a) * q, r === 5 ? 0 : 0.42 - (r / 5) ** 4 * 0.2]; }, { closed: true, flip: false }); flat.push(S(e, { c: (x, y) => (Math.hypot(x, y) > 2.95 ? 0xe9c58e : 0xfffaf0), r: 0.28 }, k * 6.5, 0.6, 0.76)); }
    fixed.push(...flat.map((g) => g.applyMatrix4(face)));
    for (const s of [-1, 1]) fixed.push(...put([fork()], bx + s * 12.6, 11.4, bz - 0.4, 0, 0.5), ...put(cheese(0, 0, s * 0.3), bx + s * 12.6, Y, bz - 0.4));
    const words = this.words = sign(1024, 178, 'START', (g, w, h, text) => { g.fillStyle = '#caa06a'; g.fillRect(0, 0, w, h); g.globalAlpha = 0.18; g.fillStyle = '#6a4020'; for (let k = 0; k < 34; k++) g.fillRect(0, (k * 37) % h, w, 1 + (k % 3)); g.globalAlpha = 1; g.font = 'italic 700 172px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a2010'; g.fillText(text, w / 2, h / 2 + 8); });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 3.4), new THREE.MeshStandardMaterial({ map: words, roughness: 0.55, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); plate.receiveShadow = true; plate.applyMatrix4(face.clone().multiply(place(0, -5.8, 0.56))); this.root.add(plate);
    this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1.42, 28, 18).scale(1, 1, 0.55), new THREE.MeshBasicMaterial(), 3); const m4 = new THREE.Matrix4();
    for (let k = 0; k < 3; k++) { this.lamps.setMatrixAt(k, m4.copy(face).multiply(place((k - 1) * 6.5, 0.6, 1.2))); this.lamps.setColorAt(k, new THREE.Color(0xd98a10)); } this.root.add(this.lamps); this.spots.push({ x: bx, z: bz, w: 34, d: 9 });

    // Chequered flags on cocktail sticks
    const check = picture(192, 128, (x) => { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#141416' : '#f6f4ee'; x.fillRect(a * 32, b * 32, 32, 32); } }), cloth = new THREE.MeshStandardMaterial({ map: check, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.4 });
    cloth.onBeforeCompile = (s) => { s.uniforms.uTime = this.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = position.x * .13; transformed.z += sin(position.x * 1.5 - uTime * 9. + position.y * .5) * fl; transformed.y += sin(position.x - uTime * 7.) * fl * .35;'); }; cloth.customProgramCacheKey = () => 'tableflag';
    this.flags = [[-17, -14.4], [15, -14.4], [-5, 14], [6, 14]].map(([k, lat], n) => { const [x, z] = at(k, lat), g = new THREE.Group(); g.position.set(x, Y, z); fixed.push(S(ball(1.5, 20, 14).scale(1, 0.9, 1), { c: n % 2 ? 0x7f9a3a : 0xc8281c, r: 0.25 }, x, Y + 1.2, z)); const stick = mesh(S(rod(0.16, 9.4, 0.12, 8), { c: 0xe2bd84, r: 0.7 }, 0, 5, 0)), f = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.1, 12, 3).translate(2.3, 0, 0), cloth); f.castShadow = true; f.position.set(0.1, 7.9, 0); g.add(stick, f); this.root.add(g); this.spots.push({ x, z, r: 2.4 }); return { g, f, ph: n * 1.7 }; });
    // Party poppers aimed over the line
    this.poppers = [[20, -15.4], [13, 14.2]].map(([k, lat]) => { const [x, z] = at(k, lat), lean = lat < 0 ? 0.42 : -0.3; fixed.push(put([S(lathe([[0.9, 0], [1, 0.4], [2.5, 5.4], [2.7, 5.7], [2.3, 5.6], [0, 2]], 36), { c: (a, b, c) => (Math.sin(Math.atan2(c, a) * 4 + b * 1.6) > 0 ? 0xe0402c : 0xf6efe2), r: 0.35 }), S(ring(2.6, 0.22, 36, 8).rotateX(HALF), { c: 0xe0b040, m: 0.8, r: 0.3 }, 0, 5.6, 0)].map((g) => g.rotateX(lean)), x, Y + 0.4, z)); this.spots.push({ x, z, r: 4 }); return { x, y: Y + 6, z, side: Math.sign(lat), n: [T.nx[(LINE + k) % T.n], T.nz[(LINE + k) % T.n]] }; });
    // Fizzy lemonade
    const glass = { c: (x, y) => (y > 9.4 ? 0xe9f2d8 : 0xffe07a), r: 0.08, e: GLOW.inner };
    this.bottles = [[-22, -17], [-28, -16.4]].map(([k, lat], n) => { const [x, z] = at(k, lat), g = mesh(join(S(lathe([[0, 0], [2.3, 0], [2.6, 0.4], [2.6, 7], [1.2, 10.4], [1.05, 13], [1.3, 13.2], [1.3, 13.8], [0.9, 13.8]], 40), glass), S(new THREE.CylinderGeometry(2.66, 2.66, 3.2, 40, 1, true), { c: [0xe0402c, 0x2c8f5a][n], r: 0.6, g: 'paper' }, 0, 4, 0), S(rod(1.25, 0.9, 1.1, 18), { c: 0xf6efe2, r: 0.4 }, 0, 14.2, 0))); g.position.set(x, Y, z); this.spots.push({ x, z, r: 3.4 }); return { g, x, z, wait: 0, pour: 0, ph: n * 2 }; });
    // A cupcake with a sparkler
    const [cx, cz] = at(32, -17.6); fixed.push(put([S(lathe([[0, 0], [3.6, 0], [5, 5], [4.6, 5]], 40), { c: (a, b, c) => (Math.sin(Math.atan2(c, a) * 20) > 0 ? 0xe86a96 : 0xf5bcd0), r: 0.7 }), ...range(4, (k) => S(ring(3.7 - k * 1.05, 1.25 - k * 0.12, 40, 12).rotateX(HALF), { c: 0xfff3dc, r: 0.4 }, 0, 5.6 + k * 1.35, 0)), ...range(16, (k) => S(pill(0.17, 0.6, 6).rotateZ(k), { c: [0xe0202a, 0x2c6fb0, 0xffc21e, 0x2c8f5a][k % 4], r: 0.4 }, Math.cos(k * 2.4) * (4 - (k % 4) * 0.95), 6.8 + (k % 4) * 1.35, Math.sin(k * 2.4) * (4 - (k % 4) * 0.95))), S(rod(0.12, 7, 0.12, 8), { c: 0x8a8d94, m: 0.6, r: 0.4 }, 0, 13, 0)], cx, Y, cz)); this.spark = { x: cx, y: Y + 16.4, z: cz }; this.spots.push({ x: cx, z: cz, r: 6 });
    mesh(join(fixed));
  }
}
