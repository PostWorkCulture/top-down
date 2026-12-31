// Everything on the island that was built rather than grew: shops, houses, the church, planes, ramps, the boards that name the jumps, the bridges.
// All made in code from the same kit as the tracks (shapes.js). In every model x runs along the way it faces and z across, with y 0 on the ground.
import * as THREE from 'three';
import { shape as S, rbox, ball, rod, ring, lathe, slab, tube, grid, join, put, picture, HALF, TAU, range } from '../shapes.js';
import { THINGS } from './jumps.js';
import { VEHICLES } from './traffic.js';
import { STEP as GAP, SKI, PIPE, CRATER, clamp, dice } from './land.js';

export const GRADE = [0, 0x5b9a56, 0xefb23a, 0xe0762c, 0x3f78b5, 0xc9392b]; // easy, flat out, just the right speed, needs a boost, nobody has made it
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const BRICK = [0x9c4a34, 0xa85a3c, 0x8a4232, 0xc9a06a, 0xb9b2a4, 0xd8cbb0], TILE = [0x7c3b2c, 0x8f4a34, 0x54524f, 0x6a4436], PAINT = [0x2f5d50, 0x8d2f26, 0x23405f, 0xb8862b, 0x5a3a55, 0x3c3f45], WHITE = { c: 0xece7da, r: 0.7 }, GLASS = { c: 0x26323c, r: 0.12, m: 0.2 }, DARK = { c: 0x2b2c30, r: 0.7 }, STEEL = { c: 0x9aa0a6, r: 0.45, m: 0.5 }, WOOD = { c: 0x8a5d38, r: 0.85, g: 'wood' }, STONE = { c: 0xb0a890, r: 0.95, g: 'crumb' }, TYRE = { c: 0x1a1a1c, r: 0.9 }, HAY = { c: 0xd8ae4e, r: 0.95, g: 'fur' };
const pick = (l, v) => l[Math.floor(v * 997) % l.length];
// A roof with two slopes, its ridge along z (or along x), from y up to y + h
const gable = (l, w, h, y, look, over = 0.7, along = 'z') => { const a = (along === 'z' ? l : w) / 2 + over, b = (along === 'z' ? w : l) / 2 + over, len = Math.hypot(a, h), t = Math.atan2(h, a); return [-1, 1].map((s) => { const g = box(len + 0.2, 0.35, b * 2); g.rotateZ(-s * t).translate((s * a) / 2, y + h / 2, 0); if (along !== 'z') g.rotateY(HALF); return S(g, look); }); };
const ends = (l, w, h, y, look, along = 'z') => { const s = new THREE.Shape(); const a = (along === 'z' ? l : w) / 2, b = along === 'z' ? w : l; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(0, h); const g = new THREE.ExtrudeGeometry(s, { depth: b, bevelEnabled: false }).translate(0, y, -b / 2); if (along !== 'z') g.rotateY(HALF); return S(g, look); };

/* ---------- On wheels ---------- */
const wheels = (at, w, r = 0.42) => at.flatMap((x) => [-1, 1].map((s) => S(rod(r, 0.34, r, 12).rotateX(HALF), TYRE, x, r, s * (w / 2 - 0.12))));
// White where the paint goes: each one on the road is given its own colour
export const vehicle = {
  car: () => { const { l, w } = VEHICLES.car, W = { c: 0xffffff, r: 0.3 }; return [S(rbox(l, 0.72, w, 0.22, 2), W, 0, 0.72, 0), S(rbox(l * 0.56, 0.62, w * 0.86, 0.26, 2), GLASS, -0.25, 1.24, 0), S(rbox(l * 0.4, 0.14, w * 0.78, 0.07, 1), W, -0.3, 1.55, 0), ...wheels([-1.45, 1.45], w), ...[-1, 1].flatMap((s) => [S(box(0.1, 0.2, 0.42), { c: 0xfff4d8, r: 0.2, e: 0.3 }, l / 2 - 0.02, 0.78, s * 0.7), S(box(0.1, 0.18, 0.4), { c: 0x9c1614, r: 0.3, e: 0.4 }, -l / 2 + 0.02, 0.8, s * 0.72)])]; },
  van: () => { const { l, w, h } = VEHICLES.van, W = { c: 0xffffff, r: 0.4 }; return [S(rbox(l * 0.7, h - 0.5, w, 0.18, 1), W, -l * 0.15, h / 2 + 0.2, 0), S(rbox(l * 0.36, 1.1, w * 0.96, 0.22, 2), W, l * 0.32, 0.95, 0), S(rbox(l * 0.24, 0.8, w * 0.9, 0.2, 2), GLASS, l * 0.24, 1.78, 0), ...wheels([-1.8, 1.8], w)]; },
  lorry: () => { const { l, w, h } = VEHICLES.lorry, W = { c: 0xffffff, r: 0.45 }; return [S(box(l * 0.76, h - 1.25, w), W, -l * 0.115, h / 2 + 0.6, 0), S(box(l * 0.76, 0.25, w + 0.04), DARK, -l * 0.115, 1.2, 0), S(rbox(2.6, 2.7, w * 0.96, 0.25, 2), { c: 0xd9d4c6, r: 0.35 }, l / 2 - 1.35, 2, 0), S(box(0.2, 0.95, w * 0.84), GLASS, l / 2 - 0.08, 2.5, 0), S(rbox(1.6, 0.5, w * 0.8, 0.2, 1), { c: 0xd9d4c6, r: 0.35 }, l / 2 - 1.5, 3.55, 0), ...wheels([-5.4, -4.2, 2.6, 5.3], w, 0.52), ...range(5, (k) => S(box(0.08, 0.06, w), { c: 0xc9c5b8, r: 0.6 }, -l * 0.42 + k * 2.1, h - 0.02, 0))]; },
  bus: () => { const { l, w, h } = VEHICLES.bus, W = { c: 0xffffff, r: 0.3 }; return [S(rbox(l, h - 0.5, w, 0.3, 2), W, 0, h / 2 + 0.25, 0), ...[1.75, 3.35].map((y) => S(box(l * 0.9, 0.78, w + 0.05), GLASS, 0, y, 0)), S(box(l + 0.04, 0.16, w + 0.06), { c: 0xf6f0e2, r: 0.4 }, 0, 2.55, 0), S(box(0.1, 2.3, w * 0.8), GLASS, l / 2, 2.6, 0), S(rbox(l * 0.86, 0.1, w * 0.8, 0.05, 1), { c: 0xe9e4d6, r: 0.6 }, 0, h, 0), ...wheels([-3.6, 3.6], w, 0.5)]; },
  // White, with blue and yellow squares down its sides and a bar of blue lights, which police-view.js lights up
  police: () => { const { l, w } = VEHICLES.police, W = { c: 0xf4f3ee, r: 0.3 }, B = { c: 0x1d4fb8, r: 0.35 }, Y = { c: 0xe6dc2a, r: 0.4 }; return [S(rbox(l, 0.72, w, 0.22, 2), W, 0, 0.72, 0), S(rbox(l * 0.56, 0.62, w * 0.86, 0.26, 2), GLASS, -0.25, 1.24, 0), S(rbox(l * 0.4, 0.14, w * 0.78, 0.07, 1), W, -0.3, 1.55, 0), S(box(1.1, 0.03, w * 0.6), B, l / 2 - 0.95, 1.08, 0), S(box(0.44, 0.13, 1.5), DARK, -0.3, 1.66, 0), ...[-1, 1].map((s) => S(box(0.38, 0.17, 0.58), { c: 0x16348c, r: 0.2 }, -0.3, 1.76, s * 0.36)), ...wheels([-1.45, 1.45], w),
    ...[-1, 1].flatMap((s) => range(8, (k) => [0, 1].map((q) => S(box(0.5, 0.21, 0.03), (k + q) % 2 ? B : Y, (k - 3.5) * 0.5, 0.67 + q * 0.21, s * (w / 2 + 0.005))))).flat(), ...[-1, 1].flatMap((s) => [S(box(0.1, 0.2, 0.42), { c: 0xfff4d8, r: 0.2, e: 0.3 }, l / 2 - 0.02, 0.78, s * 0.7), S(box(0.1, 0.18, 0.4), { c: 0x9c1614, r: 0.3, e: 0.4 }, -l / 2 + 0.02, 0.8, s * 0.72)])]; },
};
export const COLOURS = { car: [0xb5382c, 0x3f74b0, 0xe6e0d0, 0x2f9488, 0x6f9a52, 0xd09a34, 0xb4bac0, 0xe0c24a, 0x7fb0cc, 0xc4703a], van: [0xe9e4d6, 0xe9e4d6, 0x3f74b0, 0xb5442f], lorry: [0x3f8a72, 0xb5442f, 0x3f74b0, 0xe3dcca, 0xd09a34], bus: [0xc22f24, 0xc22f24, 0x3f8a72], police: [0xffffff] }; // nothing dark: a black car on a grey road is seen too late
const painted = (k, v) => { const p = new THREE.Color(pick(COLOURS[k], v)); return vehicle[k]().map((g) => { const C = g.attributes.color; for (let i = 0; i < C.count; i++) if (C.getX(i) === 1 && C.getY(i) === 1 && C.getZ(i) === 1) C.setXYZ(i, p.r, p.g, p.b); return g; }); };

/* ---------- One model for each kind of thing. B: the block (world.js), g: how high its foot is above y 0 of the model ---------- */
const MODELS = {
  shop(B, h) { // the front is at +x
    const { l, w, v } = B, wall = { c: pick(BRICK, v), r: 0.95, g: 'crumb' }, trim = { c: pick(PAINT, v * 3.1), r: 0.5 }, n = Math.max(1, Math.round(w / 4.6)), up = h > 7 ? [4.6, ...(h > 9 ? [7.6] : [])] : h > 5.6 ? [4.6] : []; return [S(box(l, h + 0.6, w), wall, 0, h / 2 - 0.7, 0), S(box(l - 0.7, 0.3, w - 0.7), { c: pick([0x6f7075, 0x7d776d, 0x5f646b], v * 9.1), r: 0.95 }, 0, h - 0.45, 0), ...[[l, 0.4, 0, (w - 0.4) / 2], [l, 0.4, 0, -(w - 0.4) / 2], [0.4, w, (l - 0.4) / 2, 0], [0.4, w, -(l - 0.4) / 2, 0]].map(([a, b, x, z]) => S(box(a, 0.5, b), { c: 0xcfc7b4, r: 0.8 }, x, h + 0.1, z)),
      S(box(0.3, 2.5, w - 1.2), GLASS, l / 2 + 0.02, 1.55, 0), S(box(0.6, 0.85, w - 0.4), trim, l / 2 + 0.16, 3.3, 0), S(box(1.9, 0.12, w - 0.8).rotateZ(-0.3), { c: (x, y, z) => (Math.floor((z + 40) / 1.1) % 2 ? 0xf0ead9 : trim.c), r: 0.8 }, l / 2 + 1.05, 2.72, 0), ...up.flatMap((y) => range(n, (k) => S(box(0.2, 1.5, 1.5), GLASS, l / 2 + 0.03, y + 0.6, ((k + 0.5) / n - 0.5) * (w - 1)))), S(box(1.5, 0.9, 1.9), STEEL, -l * 0.2 + v * 3, h + 0.15, (v - 0.5) * w * 0.4), ...(v > 0.5 ? [S(box(2.6, 0.5, 1.6), { c: 0x8fa9b8, r: 0.2 }, l * 0.12, h, -w * 0.22)] : [S(rod(0.35, 1.6, 0.35, 10), DARK, l * 0.2, h + 0.4, w * 0.25)])];
  },
  house(B) {
    const { l, w, v } = B, wall = { c: pick([0xe6dcc4, 0xd9c7a6, 0xa85a3c, 0xe9e4d6, 0xc98f6c], v), r: 0.9 }, tile = { c: pick(TILE, v * 5.3), r: 0.9, g: 'crumb' }; return [S(box(l - 0.6, 5.4, w - 0.6), wall, 0, 1.9, 0), ends(l - 0.6, w - 0.6, 3.1, 4.5, wall), ...gable(l - 0.6, w - 0.6, 3.4, 4.45, tile), S(box(1.1, 2.6, 1.1), { c: 0x9c4a34, r: 0.95, g: 'crumb' }, -1.4, 7.6, w * 0.28), ...[-0.25, 0.05].map((z) => S(rod(0.2, 0.6, 0.16, 8), { c: 0xb8694a, r: 0.9 }, -1.4 + (z > 0 ? 0.25 : -0.2), 9.1, w * 0.28)),
      S(box(0.2, 2.3, 1.2), { c: pick(PAINT, v * 7.7), r: 0.5 }, l / 2 - 0.25, 1.1, 0), ...[-1, 1].flatMap((s) => [S(box(0.2, 1.4, 1.9), GLASS, l / 2 - 0.25, 1.6, s * w * 0.29), S(box(0.2, 1.2, 1.5), GLASS, l / 2 - 0.25, 3.8, s * w * 0.27), S(box(0.2, 1.3, 1.6), GLASS, -l / 2 + 0.25, 1.7, s * w * 0.27), S(box(1.6, 0.2, 0.2), GLASS, 0, 1.8, s * (w / 2 - 0.25))]), S(box(5, 0.2, 1.3), { c: 0xb0a890, r: 0.95, g: 'crumb' }, l / 2 + 2.2, 0.02, 0)];
  },
  // Open for business: the door is up and the light is on. The front is at +x. Its name goes on top, see garage-view.js
  garage(B, h) {
    const { l, w, v } = B, wall = { c: 0xe9e2d0, r: 0.9, g: 'crumb' }, red = { c: pick([0xb23a2c, 0x23567a, 0x2f6b52, 0x8a3f6a, 0xc2762a, 0x3a4a8a], v * 3.1), r: 0.45 }, f = l / 2, door = 6.4, side = (w - door) / 2, warm = { c: 0xffd79a, e: 0.75 };
    return [S(box(0.4, h, w), wall, -f + 0.2, h / 2, 0), ...[-1, 1].flatMap((s) => [S(box(l, h, 0.4), wall, 0, h / 2, s * (w / 2 - 0.2)), S(box(0.4, h, side), wall, f - 0.2, h / 2, s * (door + side) / 2), S(box(l - 1, h - 0.6, 0.25), wall, 0, h / 2, s * (door / 2 + 0.3)), S(box(0.5, 0.9, side + 0.2), red, f - 0.05, 0.6, s * (door + side) / 2), S(box(0.12, 1.5, 2.6), GLASS, f + 0.04, 2.3, s * (door + side) / 2), S(box(0.16, 0.18, 2.9), { c: 0xf6f0e2, r: 0.6 }, f + 0.05, 1.5, s * (door + side) / 2)]),
      S(box(0.45, 1.5, door), wall, f - 0.2, h - 0.75, 0), S(rod(0.38, door - 0.2, 0.38, 12).rotateX(HALF), STEEL, f - 0.55, h - 1.6, 0), S(box(l - 0.8, 0.08, door), { c: 0x6f6a62, r: 0.8 }, 0, 0.05, 0), S(box(0.2, h - 1.6, door), { c: 0x54504a, r: 0.9 }, -f + 1.6, h / 2 - 0.4, 0), S(box(0.14, 0.14, 4), warm, -f + 1.8, h - 1.9, 0), S(box(2.6, 0.06, 0.3), warm, f - 2.4, h - 1.65, 0),
      S(box(0.8, 1.3, 1.9), red, -f + 2.2, 0.7, -1.8), S(box(0.82, 0.06, 1.95), STEEL, -f + 2.2, 1.38, -1.8), S(box(0.9, 0.9, 2.4), WOOD, -f + 2.2, 0.5, 1.6), S(rod(0.36, 0.7, 0.36, 14), { c: 0x2f6b8a, r: 0.5 }, -f + 2.4, 1.3, 2.2),
      S(box(l + 0.5, 0.35, w + 0.5), { c: 0x5a5d63, r: 0.9 }, 0, h, 0), ...[[l + 0.5, 0.3, 0, (w + 0.2) / 2], [l + 0.5, 0.3, 0, -(w + 0.2) / 2], [0.3, w + 0.5, (l + 0.2) / 2, 0], [0.3, w + 0.5, -(l + 0.2) / 2, 0]].map(([a, b, x, z]) => S(box(a, 0.7, b), red, x, h + 0.2, z)), S(box(2.4, 0.5, 1.8), { c: 0x8fa9b8, r: 0.2 }, -1.4, h + 0.2, -w * 0.24), S(box(1.4, 0.9, 1.4), STEEL, -2, h + 0.4, w * 0.26), S(rod(0.24, 1.8, 0.24, 10), DARK, -2.6, h + 0.8, 1.2),
      ...[0, 0.36, 0.72, 1.08].map((y) => S(ring(0.42, 0.17, 18, 8).rotateX(HALF), TYRE, f + 1.1, y + 0.2, w / 2 - 1.1)), ...[0, 0.36].map((y) => S(ring(0.42, 0.17, 18, 8).rotateX(HALF), TYRE, f + 1.9, y + 0.2, w / 2 - 1.7)), ...[[0, 0x2f6b8a], [0.95, 0xc2762a]].map(([z, c]) => S(rod(0.4, 1.15, 0.4, 14), { c, r: 0.5 }, f + 0.9, 0.58, -w / 2 + 1 + z))];
  },
  chalet(B) { const { l, w, v } = B, W = { ...WOOD, c: pick([0x7a4a2c, 0x8a5633, 0x6a4028], v) }, SNOW = { c: 0xf2f6fd, r: 0.75 }; return [S(box(l - 1, 2.2, w - 1), STONE, 0, 0.2, 0), S(box(l - 1.4, 2.8, w - 1.4), W, 0, 2.2, 0), ends(l - 1.4, w - 1.4, 3.4, 3.3, W, 'x'), ...gable(l, w, 4, 3, SNOW, 0.6, 'x'), S(box(1, 2.4, 1), STONE, l * 0.2, 6.4, w * 0.2), ...[-1, 1].flatMap((s) => [S(box(1.5, 1.2, 0.2), { c: 0xffc978, e: 0.5 }, s * l * 0.25, 2.4, w / 2 - 0.65), S(box(0.2, 1.2, 1.5), { c: 0xffc978, e: 0.5 }, l / 2 - 0.65, 2.4, s * w * 0.22)])]; },
  barn(B) { const { l, w } = B, D = THINGS.barn, RED = { c: (x, y, z) => (Math.floor((z + x + 60) / 1.4) % 2 ? 0x8f2f24 : 0x9c382b), r: 0.85 }, plank = (g) => S(g, RED); return [plank(new THREE.BoxGeometry(l - 1, 6.4, w - 1, 1, 1, Math.round(w / 1.4))).translate(0, 2.2, 0), ends(l - 1, w - 1, D.h - 5.6, 5.4, { c: 0x8f2f24, r: 0.85 }), ...gable(l - 0.4, w - 0.4, D.h - 5.4, 5.2, { c: 0x77787b, r: 0.6, m: 0.3, g: 'steel' }, 0.5), ...[-1, 1].flatMap((s) => [S(box(0.3, 4.4, 5.6), { c: 0xece7da, r: 0.8 }, s * (l / 2 - 0.5), 2.2, 0), S(box(0.34, 3.9, 5), { c: 0x7c2a20, r: 0.85 }, s * (l / 2 - 0.5), 2.2, 0), ...[-1, 1].map((q) => S(box(0.4, 0.35, 6.2).rotateX(q * 0.66), WHITE, s * (l / 2 - 0.48), 2.2, 0))]), ...range(4, (k) => S(rod(0.5, 0.9, 0.5, 10), STEEL, 0, D.h + 0.3, (k - 1.5) * w * 0.24))]; },
  windmill() { const h = THINGS.windmill.h; return [S(lathe([[5.2, -1], [5, 0], [3.6, h - 4], [3.5, h - 3.6], [0, h - 3.6]], 12), { c: 0xece7da, r: 0.85, g: 'crumb' }), S(lathe([[4, 0], [3.7, 1.4], [2.2, 3], [0, 3.8]], 16), { c: 0x3c3f45, r: 0.6 }, 0, h - 3.7, 0), S(box(1.6, 2.8, 0.3), { c: 0x2f5d50, r: 0.6 }, 0, 1.4, 4.85), ...[5, 8.5].map((y) => S(box(1.2, 1.4, 0.3), GLASS, 0, y, 5.1 - y * 0.11))]; },
  church(B) { const { l, w } = B, slate = { c: 0x4e545c, r: 0.8, g: 'crumb' }; return [S(box(l, 7.4, w), STONE, 0, 2.8, 0), ends(l, w, 5, 6.4, STONE, 'x'), ...gable(l, w, 5.2, 6.1, slate, 0.5, 'x'), ...range(5, (k) => [-1, 1].flatMap((s) => [S(box(1.3, 3.4, 0.3), { c: 0x3c5470, r: 0.2 }, -l / 2 + 3 + k * 5.2, 3.4, s * (w / 2 + 0.02)), S(box(0.9, 5.4, 1), STONE, -l / 2 + 0.6 + k * 5.2, 2.2, s * (w / 2 + 0.4))])).flat(2)]; },
  tower(B, h) { return [S(box(9, h + 1, 9), STONE, 0, h / 2 - 0.5, 0), S(box(9.7, 0.6, 9.7), { ...STONE, c: 0x9c947e }, 0, h - 1.6, 0), S(box(8, 0.3, 8), { c: 0x6f7075, r: 0.9 }, 0, h - 0.6, 0), ...range(4, (e) => range(4, (k) => S(box(1.2, 1.4, 0.7), STONE, (k - 1.5) * 2.7, h + 0.4, 4.3).rotateY(e * HALF))).flat(), ...range(4, (e) => [S(box(1.7, 3.4, 0.3), DARK, 0, h - 5, 4.45).rotateY(e * HALF), S(rod(1.4, 0.25, 1.4, 24).rotateX(HALF), { c: 0xf2ead2, r: 0.5 }, 0, h - 9, 4.55).rotateY(e * HALF), S(box(0.16, 1, 0.1), DARK, 0, h - 8.6, 4.72).rotateY(e * HALF)]).flat(), S(rod(0.1, 6, 0.1, 6), WHITE, 0, h + 3, 0), S(box(2.6, 1.5, 0.08), { c: 0xc9392b, r: 0.7 }, 1.4, h + 5, 0)]; },
  hangar(B) { const { l, w } = B, H = THINGS.hangar.h, prof = (k) => { const a = (k / 16) * 2 - 1; return [(a * w) / 2, 5 + (H - 5) * Math.sqrt(Math.max(0, 1 - a * a))]; }, roof = grid(2, 17, (r, k) => { const [z, y] = prof(k); return [(r - 0.5) * l, y, z]; }, {}); return [S(roof, { c: (x, y, z) => (Math.abs(z) < 3 ? 0xd8d4c8 : 0x7f8b93), r: 0.5, m: 0.3, g: 'steel' }), ...[-1, 1].map((s) => S(box(l, 6, 0.5), { c: 0x8f9aa1, r: 0.6 }, 0, 2, s * (w / 2 - 0.25))), ...[-1, 1].flatMap((s) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, -1); for (let k = 0; k <= 16; k++) sh.lineTo(...prof(k)); sh.lineTo(w / 2, -1); return [S(new THREE.ShapeGeometry(sh).rotateY(s * HALF), { c: 0xb9bdb8, r: 0.6 }, s * (l / 2 - 0.3), 0, 0), ...range(5, (k) => S(box(0.4, 9, 6.6), { c: k % 2 ? 0x2a4b74 : 0x32567f, r: 0.5 }, s * (l / 2 - 0.1), 4, (k - 2) * 6.8))]; }), ...range(7, (k) => { const p = range(17, prof); return S(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([z, y]) => new THREE.Vector3((k / 6 - 0.5) * (l - 1), y + 0.1, z))), 24, 0.22, 5), { c: 0x68737b, r: 0.6 }); })]; },
  jet(B) { // nose at +z
    const W = 44, body = { c: 0xf0ece0, r: 0.3 }, line = { c: pick([0xc9392b, 0x2a4b74, 0x2f5d50], B.v + B.x * 0.001), r: 0.35 }; const g = lathe([[0.02, -W / 2], [0.9, -W / 2 + 2], [2, -W / 2 + 8], [2.7, -W / 2 + 14], [2.7, W / 2 - 6], [2.3, W / 2 - 3], [1.4, W / 2 - 1], [0.02, W / 2]], 20).rotateX(HALF); return [S(g, { c: (x, y) => (y < -0.4 ? 0xb9bdb8 : 0xf0ece0), r: 0.3 }, 0, 3.9, 0), S(box(5.44, 0.5, W * 0.62), line, 0, 3.9, 3), S(box(5.5, 0.55, W * 0.6), GLASS, 0, 4.75, 3), S(box(2.8, 0.7, 1.4), GLASS, 0, 5.2, W / 2 - 3.1),
      ...[-1, 1].flatMap((s) => { const wing = new THREE.Shape(); wing.moveTo(0, 5); wing.lineTo(s * 20, -3.4); wing.lineTo(s * 20, -5.4); wing.lineTo(0, -4); const f = new THREE.Shape(); f.moveTo(0, 2); f.lineTo(s * 8, -1.4); f.lineTo(s * 8, -2.8); f.lineTo(0, -2.2); return [S(new THREE.ExtrudeGeometry(wing, { depth: 0.5, bevelEnabled: false }).rotateX(HALF), body, 0, 3.2, 0), S(new THREE.ExtrudeGeometry(f, { depth: 0.35, bevelEnabled: false }).rotateX(HALF), body, 0, 5, -W / 2 + 4), S(rod(1.15, 4.4, 1, 14).rotateX(HALF), { c: 0xd8d4c8, r: 0.35 }, s * 7.5, 1.95, 2.6), S(rod(1, 0.2, 1, 14).rotateX(HALF), DARK, s * 7.5, 1.95, 4.85), S(rod(0.7, 0.6, 0.7, 10).rotateZ(HALF), TYRE, s * 3, 0.7, -1)]; }),
      (() => { const t = new THREE.Shape(); t.moveTo(-3.4, 0); t.lineTo(3.6, 0); t.lineTo(-1.6, 9); t.lineTo(-4.6, 9); return S(new THREE.ExtrudeGeometry(t, { depth: 0.5, bevelEnabled: false }).rotateY(-HALF), line, 0.25, 5.6, -W / 2 + 5); })(), S(rod(0.55, 0.5, 0.55, 10).rotateZ(HALF), TYRE, 0, 0.6, W / 2 - 7), S(rod(0.14, 1.6, 0.14, 6), STEEL, 0, 1.4, W / 2 - 7)];
  },
  stand(B) { const { w, turn: e } = B, H = THINGS.pitch.h, r = dice(Math.round(B.x)); return range(6, (k) => [S(box(8 - k * 1.33, (H - 1.5) / 6 + 0.06, w), { c: 0xa9a598, r: 0.9 }, e * k * 0.665, 1.5 + ((k + 0.5) * (H - 1.5)) / 6 - 0.3, 0), ...range(Math.round(w / 1.5), (q) => S(box(0.55, 0.4, 0.8), { c: r() < 0.6 ? 0x2a4b74 : 0xc9392b, r: 0.6 }, e * (-3.4 + k * 1.33), 1.5 + ((k + 1) * (H - 1.5)) / 6 - 0.15, (q + 0.5) * 1.5 - w / 2))]).flat(2).concat(S(box(8, 2, w), { c: 0x8d897c, r: 0.9 }, 0, 0.4, 0)); },
  market(B) { const { l, w } = B, H = THINGS.market.h; return [S(box(l, H + 0.6, w), { c: 0xcdd0cb, r: 0.8 }, 0, H / 2 - 0.4, 0), S(box(l + 0.3, 1.1, w + 0.3), { c: 0xb3541e, r: 0.5 }, 0, H - 0.75, 0), S(box(l - 1.4, 0.2, w - 1.4), { c: 0x84888c, r: 0.9, g: 'crumb' }, 0, H - 0.02, 0), ...range(6, (k) => range(3, (q) => S(box(4.6, 0.6, 3.6), { c: 0x9db4c0, r: 0.2 }, (k - 2.5) * 9, H + 0.2, (q - 1) * 12))).flat(), ...range(3, (k) => S(box(3.2, 1.3, 2.6), STEEL, (k - 1) * 17 + 4, H + 0.6, 18)), ...[-1, 1].map((s) => S(box(l * 0.7, 3, 0.3), GLASS, 0, 1.7, s * (w / 2 + 0.05)))]; },
  bus(B) { return put(painted('bus', B.v), 0, 0, 0, B.i % 2 ? HALF : -HALF); },
  lorry(B) { return put(painted('lorry', B.v), 0, 0, 0, B.i % 2 ? HALF : -HALF); },
  cars(B) { const r = dice(Math.round(B.x * 7 + B.z * 3 + B.i)); return range(9, (k) => put(painted('car', r()), (r() - 0.5) * 0.5, 0, (k - 4) * 2.66, B.i % 2 ? 0 : Math.PI)).flat(); },
  combine() { const G = { c: 0x2f6b3c, r: 0.4 }, Y = { c: 0xe0b32c, r: 0.5 }; return [S(rbox(4.4, 2.3, 5.4, 0.3, 1), G, 0, 2.1, -1), S(rbox(3, 1.3, 2.4, 0.25, 1), GLASS, 0, 3.4, 1.4), S(box(3.1, 0.16, 2.6), G, 0, 4.05, 1.4), S(rod(0.9, 5, 0.9, 12).rotateZ(HALF), Y, 0, 0.95, 3.6), ...range(6, (k) => S(box(5, 0.12, 0.12), Y, 0, 0.95 + Math.sin((k * TAU) / 6) * 0.95, 3.6 + Math.cos((k * TAU) / 6) * 0.95)), ...[-1, 1].flatMap((s) => [S(rod(1.05, 0.8, 1.05, 14).rotateZ(HALF), TYRE, s * 2, 1.05, 0.7), S(rod(0.45, 0.84, 0.45, 10).rotateZ(HALF), Y, s * 2, 1.05, 0.7), S(rod(0.6, 0.6, 0.6, 12).rotateZ(HALF), TYRE, s * 1.8, 0.6, -3)]), S(box(0.6, 0.6, 3.4).rotateY(0.5), Y, -1.6, 3.6, -2.4)]; },
  digger(B) { const Y = { c: 0xe2a322, r: 0.45 }; return [...[-1, 1].map((s) => S(rbox(0.8, 1.1, 5, 0.45, 2), TYRE, s * 1.5, 0.55, -1)), S(rbox(3, 1.5, 3.8, 0.25, 1), Y, 0, 1.95, -1.4), S(rbox(1.4, 1.7, 1.7, 0.15, 1), GLASS, -0.7, 2.6, 0.2), S(box(1.5, 0.12, 1.8), Y, -0.7, 3.5, 0.2), S(box(0.55, 0.6, 3.6).rotateX(-0.55), Y, 0.6, 3, 1.7), S(box(0.45, 0.5, 2.6).rotateX(0.95), Y, 0.6, 2.6, 3.7), S(box(1.2, 0.9, 0.9), { c: 0x55514a, r: 0.6 }, 0.6, 1.2, 4.1), S(rod(0.14, 1.2, 0.14, 8), DARK, 1, 3, -2.4)].map((g) => (B.v > 0.5 ? g.rotateY(Math.PI) : g)); },
  logs(B) { const r = dice(Math.round(B.x + B.z)), look = () => ({ c: (x, y, z) => (Math.abs(z) > 6.7 ? 0xd9b57c : 0x6a4a31), r: 0.95, g: 'wood' }); return [[-1.35, 0.72], [0, 0.72], [1.35, 0.72], [-0.68, 1.75], [0.68, 1.75], [0, 2.55]].map(([x, y]) => S(rod(0.7, 13.6, 0.66, 10).rotateX(HALF), look(), x, y - 0.05, (r() - 0.5) * 0.5)); },
  bales() { return range(5, (k) => S(rod(1.28, 2.2, 1.28, 18).rotateX(HALF), { c: (x, y) => (Math.hypot(x, y) < 0.6 ? 0xb88c38 : 0xd8ae4e), r: 0.95, g: 'fur' }, 0, 1.28, (k - 2) * 2.35)); },
  bags(B) { const r = dice(Math.round(B.x * 5)); return [S(box(1.7, 0.3, 8.6), DARK, 0, 0.4, 0), ...range(3, (k) => S(rod(0.24, 1.9, 0.24, 8).rotateZ(HALF), TYRE, 0, 0.24, (k - 1) * 3.4)), ...range(7, (k) => S(rbox(1.2, 0.5 + r() * 0.5, 0.75 + r() * 0.3, 0.1, 1), { c: pick([0x8d2f26, 0x2a4b74, 0x6a4028, 0x3c3f45, 0xb8862b], r()), r: 0.7 }, (r() - 0.5) * 0.4, 0.95, (k - 3) * 1.18))]; },
  icecream(B) { const c = pick([0xf0c9cf, 0xcfe3dc, 0xf3e3b5], B.v); return [S(rbox(2.3, 1.9, 5, 0.25, 2), { c: 0xf6f0e2, r: 0.4 }, 0, 1.6, 0), S(box(2.34, 0.5, 5.04), { c, r: 0.4 }, 0, 1, 0), S(box(2.36, 0.8, 2.4), GLASS, 0, 1.95, -0.5), S(box(2, 0.7, 0.2), GLASS, 0, 1.95, 2.5), S(rod(0.1, 1, 0.55, 12), { c: 0xd09a52, r: 0.8 }, 0, 2.95, -0.6), S(ball(0.62, 14, 10), { c: 0xfff6e4, r: 0.5 }, 0, 3.6, -0.6), ...[-1.6, 1.6].flatMap((z) => [-1, 1].map((s) => S(rod(0.42, 0.3, 0.42, 12).rotateZ(HALF), TYRE, s * 1.05, 0.42, z)))]; },
  castle(B) { const { l, w } = B, H = THINGS.castle.h, SAND = { c: 0xe2bd7c, r: 1, g: 'sugar' }, turret = (x, z, r, h) => [S(rod(r * 1.12, h, r, 18), SAND, x, h / 2 - 0.3, z), ...range(7, (k) => S(box(0.8, 0.9, 0.7).translate(r - 0.4, 0, 0).rotateY((k * TAU) / 7), SAND, x, h - 0.1, z))]; return [S(box(l - 4, H * 0.5, w - 4), SAND, 0, H * 0.2, 0), S(box(l * 0.42, H * 0.8, w * 0.42), SAND, 0, H * 0.35, 0), ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => turret(a * (l / 2 - 3.2), b * (w / 2 - 3.2), 3, H * 0.78))), ...turret(0, 0, 3.6, H), ...range(9, (k) => [-1, 1].map((s) => S(box(1.1, 0.9, 0.8), SAND, (k - 4) * 2.7, H * 0.45 + 0.4, s * (w / 2 - 2.5)))).flat(), S(box(3, 3.6, 0.4), { c: 0x8a6a3c, r: 1 }, 0, 1.4, w / 2 - 1.9), S(rod(0.1, 5, 0.1, 6), WOOD, 0, H + 2, 0), S(box(2.4, 1.3, 0.08), { c: 0x3f78b5, r: 0.7 }, 1.2, H + 3.8, 0)]; },
  // On the strand: beach huts in a row with their doors to one side, fishing boats pulled up on the sand, timber groynes, and sunshades with a pair of loungers each
  hut(B) { const { l, w, v } = B, a = l - 0.8, b = w - 1.4, c = pick([0x6fa9b8, 0xd98f86, 0xe2c26a, 0x86b89a, 0xb8503f, 0x4f6f96], v), wall = { c: (x) => (Math.floor((x + 40) / 0.42) % 2 ? 0xf0ead9 : c), r: 0.8 }, plain = { c, r: 0.8 }; return [S(box(a, 2.7, b), wall, 0, 1.2, 0), ends(a, b, 1.3, 2.55, plain), ...gable(a, b, 1.4, 2.5, plain, 0.4), S(box(1.1, 2, 0.14), plain, 0, 1.05, b / 2 + 0.03), S(box(a + 0.3, 0.22, 1.2), WOOD, 0, 0.08, b / 2 + 0.6), S(box(0.7, 0.5, 0.1), GLASS, 0, 1.75, b / 2 + 0.1)]; },
  boat(B) { const { v } = B, c = pick([0x23567a, 0xb23a2c, 0x2f6b52, 0xc2762a, 0x3c3f45], v), turn = B.i % 2 ? Math.PI : 0, hull = slab([[0, 3.9], [0.8, 2.7], [1.25, 0.8], [1.2, -2.6], [0.85, -3.5], [-0.85, -3.5], [-1.2, -2.6], [-1.25, 0.8], [-0.8, 2.7]], 1.05, 0.12, 2).rotateX(-HALF);
    return put([S(hull, { c: (x, y) => (y > 0.3 ? c : 0xece7da), r: 0.6 }, 0, 0.1, 0), S(box(1.9, 0.08, 5.6), WOOD, 0, 1.2, 0.3), S(rbox(1.5, 1, 1.5, 0.12, 1), WHITE, 0, 1.7, 1.7), S(box(1.52, 0.4, 1.3), GLASS, 0, 1.85, 1.62), S(box(1.75, 0.1, 1.75), { c, r: 0.6 }, 0, 2.22, 1.7), ...[-0.4, -1.7].map((z) => S(box(2.1, 0.1, 0.36), WOOD, 0, 1.3, z)), S(rod(0.32, 0.3, 0.32, 12), { c: 0xd9822b, r: 0.7 }, 0.5, 1.4, -2.3)], 0, 0, 0, turn); },
  groyne(B) { const { w } = B, old = { c: (x, y, z) => [0x6d5a45, 0x5f4e3c, 0x77634c][Math.abs(Math.round(z * 2.3 + y * 3)) % 3], r: 0.95, g: 'wood' }; return [S(box(0.3, 1.5, w), old, 0, 0.55, 0), ...range(Math.round(w / 2.5) + 1, (k) => S(box(0.46, 2, 0.46), { c: 0x4f4032, r: 0.95, g: 'wood' }, k % 2 ? 0.34 : -0.34, 0.8, -w / 2 + k * 2.5 + (w - Math.round(w / 2.5) * 2.5) / 2)), S(rod(0.34, 0.6, 0.28, 10), { c: 0xb23a2c, r: 0.6 }, 0, 2.1, -w / 2 + 0.3), S(rod(0.34, 0.6, 0.28, 10), { c: 0xb23a2c, r: 0.6 }, 0, 2.1, w / 2 - 0.3)]; },
  parasol(B) { const { w, v } = B, r = dice(Math.round(B.x * 3 + B.z)); return range(3, (k) => { const z = (k - 1) * (w / 3), c = pick([0xb23a2c, 0x23567a, 0xd9a02b, 0x2f6b52, 0xc86a8a], v + k * 0.37), lean = (r() - 0.5) * 0.5;
    return [S(rod(0.05, 2.4, 0.05, 6), WHITE, 0, 1.2, z), S(rod(1.55, 0.5, 0.06, 12), { c: (x, y, q) => (Math.floor((Math.atan2(q, x) / TAU + 0.5) * 12 + 0.5) % 2 ? 0xf0ead9 : c), r: 0.8 }, 0, 2.45, z), ...[-1, 1].flatMap((s) => [S(box(1.3, 0.1, 0.62), { c: 0xf0ead9, r: 0.8 }, 0.2 + lean, 0.34, z + s * 0.9), S(box(0.75, 0.1, 0.62).rotateZ(-0.7), { c, r: 0.8 }, -0.68 + lean, 0.58, z + s * 0.9), S(box(1.7, 0.24, 0.06), WOOD, lean, 0.17, z + s * 0.9 + 0.3), S(box(1.7, 0.24, 0.06), WOOD, lean, 0.17, z + s * 0.9 - 0.3)])]; }).flat(); },
  pumps(B) { const { l, w } = B, H = THINGS.pumps.h; return [S(rbox(l, 1.1, w, 0.2, 1), { c: 0xf0ece0, r: 0.5 }, 0, H - 0.55, 0), S(box(l + 0.1, 0.45, w + 0.1), { c: 0x2f5d50, r: 0.4 }, 0, H - 0.6, 0), S(box(l * 0.5, 0.08, w * 0.12), { c: 0xb8862b, r: 0.4 }, 0, H + 0.02, 0), ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [S(rod(0.35, H, 0.35, 12), STEEL, a * l * 0.3, H / 2 - 0.5, b * w * 0.3), S(box(4, 0.3, 1.6), { c: 0xb0a890, r: 0.9 }, a * l * 0.3, 0.15, b * w * 0.3), S(rbox(1, 1.9, 0.8, 0.1, 1), { c: 0xb3261e, r: 0.4 }, a * l * 0.3 + 1.3, 1.1, b * w * 0.3)]))]; },
  terminal(B, h) { const { l, w } = B; return [S(box(l, h, w), { c: 0xcfd2cc, r: 0.7 }, 0, h / 2 - 0.6, 0), S(box(l * 0.98, 4.6, w + 0.3), GLASS, 0, 4, 0), S(box(l + 3, 0.7, w + 5), { c: 0xe9e4d6, r: 0.6 }, 0, h - 0.4, 0), ...range(12, (k) => S(box(5.4, 0.5, 4), { c: 0x9db4c0, r: 0.2 }, (k - 5.5) * 9.4, h + 0.1, 0)), ...range(3, (k) => S(box(3.4, 2.6, 13), { c: 0xb9bdb8, r: 0.6 }, -80 + k * 60, 4.4, w / 2 + 6))]; },
  control(B, h) { return [S(rod(3, h - 5, 2.4, 16), { c: 0xe3dfd2, r: 0.8 }, 0, (h - 5) / 2 - 0.5, 0), S(lathe([[2.4, 0], [5.4, 2.2], [5.6, 2.6]], 16), { c: 0xe3dfd2, r: 0.8 }, 0, h - 6.6, 0), S(rod(5.1, 2.4, 5.7, 16), GLASS, 0, h - 2.8, 0), S(rod(6, 0.6, 6, 16), { c: 0xc9392b, r: 0.5 }, 0, h - 1.3, 0), S(rod(0.12, 4, 0.12, 6), STEEL, 0, h + 0.6, 0)]; },
  store(B, h) { const { l, w, J } = B, c = J.id === 'cool' ? 0x9fc2cc : J.id === 'multi' ? 0xb0a890 : 0xc0705a, m = Math.max(8, Math.round(w / 2.9)), step = (w - 2) / m; return [S(box(l, h + 0.9, w), { c, r: 0.85, g: 'crumb' }, 0, h / 2 - 0.55, 0), S(box(l - 0.8, 0.14, w - 0.8), { c: 0x7b7d82, r: 0.95 }, 0, h - 0.02, 0), ...range(m, (k) => S(box(0.5, 0.05, step * 0.74), { c: k % 2 ? 0xf6f0e2 : GRADE[3], r: 0.6 }, -l / 2 + 0.7, h + 0.07, -w / 2 + 1 + (k + 0.5) * step)), ...range(m, (k) => S(box(0.5, 0.05, step * 0.74), { c: k % 2 ? GRADE[3] : 0xf6f0e2, r: 0.6 }, l / 2 - 0.7, h + 0.07, -w / 2 + 1 + (k + 0.5) * step)), ...[-1, 1].flatMap((s) => range(3, (y) => (h > 3 * y + 3 ? S(box(l * 0.8, 1.3, 0.2), J.id === 'multi' ? DARK : GLASS, 0, 1.8 + y * 3, s * (w / 2 + 0.02)) : null))).filter(Boolean)]; }, // a landing you have to hit: its edges are marked
  ferry(B) { const { l, w } = B, h = B.y1, HULL = { c: (x, y) => (y < 0.6 ? 0x8d2f26 : 0x23405f), r: 0.5 }, m = Math.max(8, Math.round(w / 2.9)), step = (w - 2) / m, s = new THREE.Shape(); s.moveTo(-l / 2 - 1, -w / 2 + 3); s.lineTo(-l / 2 - 1, w / 2 - 3); s.lineTo(-l / 2 + 2, w / 2); s.lineTo(l / 2 + 2, w / 2); s.quadraticCurveTo(l / 2 + 12, w / 3, l / 2 + 15, 0); s.quadraticCurveTo(l / 2 + 12, -w / 3, l / 2 + 2, -w / 2); s.lineTo(-l / 2 + 2, -w / 2); return [S(new THREE.ExtrudeGeometry(s, { depth: h + 0.9, bevelEnabled: false, steps: 6 }).rotateX(-HALF), HULL, 0, -1, 0), S(new THREE.ShapeGeometry(s).rotateX(-HALF), { c: 0x9c8a64, r: 0.85, g: 'wood' }, 0, h + 0.01, 0), ...range(m, (k) => S(box(0.6, 0.05, step * 0.74), { c: k % 2 ? 0xf6f0e2 : GRADE[3], r: 0.6 }, -l / 2 + 0.6, h + 0.05, -w / 2 + 1 + (k + 0.5) * step)), ...range(m, (k) => S(box(0.6, 0.05, step * 0.74), { c: k % 2 ? GRADE[3] : 0xf6f0e2, r: 0.6 }, l / 2 - 0.6, h + 0.05, -w / 2 + 1 + (k + 0.5) * step)), S(rod(0.2, 7, 0.16, 8), WHITE, l / 2 + 8, h + 3.5, 0), S(box(3, 1.6, 0.1), { c: 0xc9392b, r: 0.7 }, l / 2 + 6.4, h + 6, 0)]; },
  pier(B) { const { l, w } = B, h = B.y1, n = Math.round(l / 1.6), out = [S(grid(n * 2, 2, (r, c) => [-l / 2 + ((r + 1) >> 1) * (l / n), h, (c ? -1 : 1) * (w / 2)], { flip: true }), { c: (x) => [0x9a7a55, 0x8b6c49, 0xa3835c, 0x7f6242][Math.abs(Math.round((x * n) / l)) % 4], r: 0.85, g: 'wood' }), S(box(l, 0.7, w), { c: 0x5d4630, r: 0.9, g: 'wood' }, 0, h - 0.4, 0)]; for (let x = -l / 2 + 4; x < l / 2; x += 11) for (const s of [-1, 1]) out.push(S(rod(0.45, 14, 0.4, 8), { c: 0x4a3a2b, r: 0.95, g: 'wood' }, x, h - 7.6, s * (w / 2 - 1)), S(rod(0.12, 1.3, 0.12, 6), WHITE, x, h + 0.6, s * (w / 2 - 0.2))); for (const s of [-1, 1]) out.push(S(box(l - 6, 0.12, 0.12), WHITE, 0, h + 1.2, s * (w / 2 - 0.2)), S(box(l - 6, 0.08, 0.08), WHITE, 0, h + 0.7, s * (w / 2 - 0.2))); return out; },
  // Planks across, painted at the edges in the colour that says how hard the jump is, and a pennant either side of the lip
  ramp(B, h, base) {
    const { l, w, J } = B, n = Math.round(l / 0.95), top = (x) => B.top(clamp(x, -l / 2, l / 2)) - base, c = GRADE[J.try], out = [], r = dice(J.n), tone = range(n, () => pick([0xa37c50, 0x95704a, 0xb08a5c, 0x8a6641], r())), e = w / 2 - 0.55, FEET = B.y0 - base;
    const board = (z0, z1, col) => { const g = grid(n * 2, 2, (q, k) => { const x = -l / 2 + ((q + 1) >> 1) * (l / n); return [x, top(x), k ? z0 : z1]; }, { flip: true }), C = new Float32Array(n * 4 * 3), k3 = new THREE.Color(); g.deleteAttribute('normal'); g.computeVertexNormals(); S(g, { c: 0xffffff, r: 0.85, g: col ? 'none' : 'wood' }); for (let q = 0; q < n * 2; q++) { k3.set(col ? col(Math.floor(q / 2)) : tone[Math.min(n - 1, Math.floor(q / 2))]); for (let k = 0; k < 2; k++) k3.toArray(C, (q * 2 + k) * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
    const stripe = (q) => (Math.floor(q / 2) % 2 ? c : 0xf6f0e2); out.push(board(-e, e), board(e, w / 2, stripe), board(-w / 2, -e, stripe));
    for (const s of [-1, 1]) out.push(S(grid(2, 17, (q, k) => { const x = (k / 16 - 0.5) * l; return [x, q ? top(x) : Math.min(FEET, top(x) - 0.2), (s * w) / 2]; }, { flip: s > 0 }), { c: (x, y) => (y > top(x) - 0.4 ? 0x6a4c30 : 0x4a3524), r: 0.9, g: 'wood' })); out.push(S(box(0.35, Math.max(1, top(l / 2) - FEET), w), { c: 0x4a3524, r: 0.9, g: 'wood' }, l / 2 - 0.2, (top(l / 2) + FEET) / 2 - 0.1, 0));
    const tiles = Math.round(w); for (let k = 0; k < tiles; k++) out.push(S(box(0.9, 0.06, w / tiles), { c: k % 2 ? 0xf6f0e2 : c, r: 0.6 }, l / 2 - 0.5, top(l / 2 - 0.5) + 0.06, -w / 2 + (k + 0.5) * (w / tiles))); const y = top(l / 2); for (const s of [-1, 1]) { const f = new THREE.Shape(); f.moveTo(0, 0.75); f.lineTo(-3, 0); f.lineTo(0, -0.75); out.push(S(rod(0.13, 7, 0.1, 8), WHITE, l / 2 - 0.6, y + 3.2, s * (w / 2 + 0.5)), S(new THREE.ExtrudeGeometry(f, { depth: 0.07, bevelEnabled: false }), { c, r: 0.7 }, l / 2 - 0.7, y + 5.8, s * (w / 2 + 0.5))); }
    return out;
  },
};

/* ---------- Putting it all up ---------- */
// Everything that stands still, in lumps of a few hundred metres so that only what is near is drawn
export function* buildings(w, kit, uniforms) {
  const root = new THREE.Group(), bins = new Map(), add = (x, z, list) => { const k = `${Math.floor(x / 150)} ${Math.floor(z / 150)}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(...list.flat(Infinity)); }; let n = 0;
  for (const B of w.blocks) {
    const make = MODELS[B.k]; if (!make) continue; const foot = B.y0 + ({ jet: -1.2, house: 1, terminal: 1, control: 1, shop: B.row ? 1 : 0.5 }[B.k] ?? 0.5), y = { ramp: 1, pier: 1, ferry: 1 }[B.k] ? 0 : foot, h = B.y1 - foot; add(B.x, B.z, put(make(B, h, y), B.x, y, B.z, -B.h)); if (++n % 12 === 0) yield null;
  }
  for (const Q of w.spots || []) if (Q.k === 'pitch') { const L = { c: 0xece7da, r: 0.8 }, l = Q.l, d = Q.w - 4, at = (list) => add(Q.x, Q.z, put(list, Q.x, Q.y + 0.07, Q.z, -Q.h)); at([...[-1, 1].flatMap((s) => [S(box(l, 0.05, 0.25), L, 0, 0, (s * d) / 2), S(box(0.25, 0.05, d), L, (s * l) / 2, 0, 0), S(box(0.25, 0.05, 26), L, s * (l / 2 - 12), 0, 0), S(box(12, 0.05, 0.25), L, s * (l / 2 - 6), 0, 13), S(box(12, 0.05, 0.25), L, s * (l / 2 - 6), 0, -13), ...[-1, 1].map((q) => S(rod(0.14, 3, 0.14, 8), L, (s * l) / 2, 1.5, q * 4)), S(rod(0.14, 8, 0.14, 8).rotateX(HALF), L, (s * l) / 2, 3, 0)]), S(box(0.25, 0.05, d), L, 0, 0, 0), S(ring(8, 0.13, 40, 4).rotateX(HALF), L)]); }
  for (const B of w.blocks) if (B.k === 'windmill') { const arm = new THREE.Mesh(join(...range(4, (k) => [S(box(0.3, 9, 0.3), WOOD, 0, 4.8, 0), S(box(1.9, 7, 0.1), { c: 0xece7da, r: 0.8 }, 0.95, 5.6, 0)].map((g) => g.rotateZ(k * HALF))), S(rod(0.7, 1, 0.5, 12).rotateX(HALF), DARK)), kit), turn = -B.h; arm.position.set(B.x + Math.sin(turn) * 4.6, B.y0 + 0.5 + THINGS.windmill.h - 3, B.z + Math.cos(turn) * 4.6); arm.rotation.set(0, turn, 0, 'YXZ'); arm.castShadow = true; arm.onBeforeRender = () => { arm.rotation.z = uniforms.uTime.value * 0.7; }; root.add(arm); }
  landmarks(w, add, root, kit, uniforms);
  for (const [x, z, list] of bridges(w)) add(x, z, list); yield null;
  for (const list of bins.values()) { const m = new THREE.Mesh(join(...list), kit); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); yield null; } yield root; // the last thing it gives is everything together
}

/* ---------- Ski slope, half-pipe and volcano trail landmarks ---------- */
function landmarks(w, add, root, kit, uniforms) {
  const SNOW = { c: 0xf2f6fd, r: 0.75 }, RED = { c: 0xd42c24, r: 0.45 }, BLUE = { c: 0x1f62c8, r: 0.45 }, NET = { c: 0xe8641c, r: 0.7 }, EMBER = { c: 0xff5e18, e: 1.1 }, WARM = { c: 0xffcf82, e: 0.55 };
  // 1. Downhill ski slope: open summit start pavilion, slalom gates, safety nets and an animated mountain gondola lift beside the piste
  {
    const sx = SKI.x, sz = SKI.z0 - 7, sy = w.ground(sx, sz);
    add(sx, sz, put([
      ...[-1, 1].flatMap((s) => [
        S(box(0.85, 6.2, 0.85), WOOD, s * 9.2, 2.9, 0),
        S(box(1.3, 1.1, 1.3), STONE, s * 9.2, 0.35, 0),
        S(box(0.36, 0.5, 0.36), WARM, s * 8.5, 4.8, 0.35),
      ]),
      S(box(20.2, 1.1, 1.4), WOOD, 0, 6.1, 0),
      S(box(18.6, 0.8, 1.52), { c: (x) => (Math.floor((x + 20) / 1.5) % 2 ? 0xf6f0e2 : 0xd42c24), r: 0.55 }, 0, 6.1, 0),
      ...[-1, 1].map((s) => S(box(11.4, 0.42, 4.2).rotateZ(-s * 0.24), SNOW, s * 5.2, 7.65, 0)),
    ], sx, sy, sz, 0));
    let gate = 0;
    for (let z = SKI.z0 + 18; z <= SKI.z1 - 18; z += 26, gate++) {
      const look = gate % 2 ? BLUE : RED, wave = Math.sin(gate * 0.9) * 1.4;
      for (const s of [-1, 1]) {
        const x = SKI.x + s * 12.2 + wave, y = w.ground(x, z);
        add(x, z, [
          S(rod(0.06, 2.5, 0.06, 6), look, x - s * 0.45, y + 1.15, z),
          S(rod(0.06, 2.5, 0.06, 6), look, x + s * 0.45, y + 1.15, z),
          S(box(0.9, 0.55, 0.05), look, x, y + 1.95, z),
        ]);
      }
      if (z > SKI.z0 + 50 && z < SKI.z1 - 70 && gate % 2 === 0) {
        for (const s of [-1, 1]) {
          const nx = SKI.x + s * 16.2, z2 = z + 11, y1 = w.ground(nx, z), y2 = w.ground(nx, z2), ym = (y1 + y2) / 2, slope = Math.atan2(y2 - y1, 11);
          add(nx, z + 5.5, [
            S(rod(0.07, 1.8, 0.07, 6), DARK, nx, y1 + 0.8, z),
            S(rod(0.07, 1.8, 0.07, 6), DARK, nx, y2 + 0.8, z2),
            S(box(0.06, 0.95, 11.2).rotateX(-slope), NET, nx, ym + 0.95, z + 5.5),
          ]);
        }
      }
    }
    // Mountain gondola lift running up alongside the west side of the ski slope
    const lx = SKI.x - 24, lz0 = SKI.z0 - 4, lz1 = SKI.z1 - 6, stops = 7, pts = [];
    for (let k = 0; k < stops; k++) {
      const f = k / (stops - 1), z = lz0 + (lz1 - lz0) * f, g = w.ground(lx, z), end = k === 0 || k === stops - 1, h = end ? 6.4 : 13.5;
      pts.push(new THREE.Vector3(lx, g + h, z));
      if (end) {
        add(lx, z, put([
          S(rbox(9.6, 8.6, 11, 0.3, 2), WOOD, 0, 1.0, 0),
          S(rbox(11, 1.1, 12.4, 0.4, 2), SNOW, 0, 5.6, 0),
          S(box(7.2, 2.6, 0.3), GLASS, 0, 2.9, k === 0 ? 5.45 : -5.45),
        ], lx, g - 0.4, z, 0));
      } else {
        add(lx, z, put([
          S(rod(0.62, h + 0.8, 0.42, 10), STEEL, 0, h / 2 - 0.4, 0),
          S(rbox(7.8, 0.55, 0.8, 0.15, 1), STEEL, 0, h, 0),
          ...[-3.3, 3.3].map((ox) => S(rod(0.55, 0.22, 0.55, 12).rotateZ(HALF), DARK, ox, h - 0.15, 0)),
        ], lx, g, z, 0));
      }
    }
    for (const s of [-3.3, 3.3]) {
      const rope = pts.map((p) => [p.x + s, p.y - 0.15, p.z]);
      add(lx, (lz0 + lz1) / 2, [S(tube(rope, 0.07, 42, 5), DARK)]);
    }
    const line = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    const gondola = join(
      S(rbox(2.8, 2.4, 3.4, 0.5, 2), RED, 0, -3.7, 0),
      S(rbox(2.86, 0.95, 3.46, 0.2, 2), GLASS, 0, -3.4, 0),
      S(rbox(2.4, 0.38, 3.0, 0.18, 2), SNOW, 0, -2.4, 0),
      S(rod(0.1, 2.3, 0.1, 6), STEEL, 0, -1.2, 0),
    );
    for (let k = 0; k < 6; k++) {
      const cab = new THREE.Mesh(gondola, kit), v = new THREE.Vector3();
      cab.castShadow = true;
      cab.onBeforeRender = () => {
        const f = (uniforms.uTime.value * 0.016 + k / 6) % 1, up = f < 0.5, q = up ? f * 2 : 2 - f * 2;
        line.getPoint(0.03 + q * 0.94, v);
        cab.position.set(v.x + (up ? -3.3 : 3.3), v.y, v.z);
        cab.rotation.z = Math.sin(uniforms.uTime.value * 1.5 + k * 2) * 0.03;
      };
      root.add(cab);
    }
  }
  // 2. Long snow half-pipe: red and blue coping rails all along both lips, side deck flags and twin festival towers at top and bottom
  {
    const seg = 12;
    for (let z = PIPE.z0 + 6; z <= PIPE.z1 - 6 - seg; z += seg) {
      for (const [s, look] of [[-1, BLUE], [1, RED]]) {
        const x = PIPE.x + s * (PIPE.edge + 0.22), y1 = w.ground(x, z), y2 = w.ground(x, z + seg), slope = Math.atan2(y2 - y1, seg);
        add(x, z + seg / 2, [S(box(0.36, 0.22, seg + 0.15).rotateX(-slope), look, x, (y1 + y2) / 2 + 0.1, z + seg / 2)]);
      }
    }
    let idx = 0;
    for (let z = PIPE.z0 + 14; z <= PIPE.z1 - 14; z += 36, idx++) {
      const col = [0x1f62c8, 0xefb23a, 0xd42c24][idx % 3];
      for (const s of [-1, 1]) {
        const x = PIPE.x + s * (PIPE.deck - 0.5), y = w.ground(x, z);
        const f = new THREE.Shape(); f.moveTo(0, 0.65); f.lineTo(-s * 2.4, 0); f.lineTo(0, -0.65);
        add(x, z, [
          S(rod(0.11, 5.4, 0.09, 8), WHITE, x, y + 2.5, z),
          S(new THREE.ExtrudeGeometry(f, { depth: 0.06, bevelEnabled: false }), { c: col, r: 0.65 }, x, y + 4.4, z),
        ]);
      }
    }
    for (const z of [PIPE.z0 + 4, PIPE.z1 - 4]) {
      for (const s of [-1, 1]) {
        const x = PIPE.x + s * (PIPE.deck - 0.8), y = w.ground(x, z);
        add(x, z, put([
          S(box(1.1, 9.6, 1.1), STEEL, 0, 4.6, 0),
          S(box(4.6, 1.0, 0.7).rotateZ(-s * 0.22), { c: (px) => (Math.floor((px + 10) / 0.9) % 2 ? 0xf6f0e2 : s < 0 ? 0x1f62c8 : 0xd42c24), r: 0.5 }, -s * 2.1, 8.9, 0),
          S(box(0.45, 0.45, 0.45), WARM, -s * 0.6, 7.6, 0),
        ], x, y, z, 0));
      }
    }
  }
  // 3. Mount Grumble volcano trail: glowing lava-stone entry beacons at the road turn-off and paired cinder-path guide posts up to Hot Stuff
  {
    const J = w.jumps.find((q) => q.id === 'hot');
    if (J) {
      for (const [x, z] of [[999, -540], [1024, -542]]) {
        const y = w.ground(x, z);
        add(x, z, [
          S(rod(1.05, 4.2, 0.78, 10), { c: 0x2e292a, r: 0.95, g: 'crumb' }, x, y + 1.9, z),
          S(rod(0.86, 0.45, 0.88, 10), { c: 0xf0641e, r: 0.6 }, x, y + 3.1, z),
          S(ball(0.56, 12, 8), EMBER, x, y + 4.2, z),
        ]);
      }
      for (let d = -J.run + 6; d <= -14; d += 22) {
        for (const s of [-1, 1]) {
          const x = J.x - J.sn * s * 10.6 + J.c * d, z = J.z + J.c * s * 10.6 + J.sn * d, y = w.ground(x, z);
          add(x, z, [
            S(rod(0.22, 1.9, 0.18, 8), { c: 0x2e292a, r: 0.9, g: 'crumb' }, x, y + 0.85, z),
            S(box(0.46, 0.28, 0.46), WHITE, x, y + 1.35, z),
            S(ball(0.24, 10, 8), EMBER, x, y + 1.9, z),
          ]);
        }
      }
    }
  }
}

/* ---------- Bridges ---------- */
export function spans(roads) { const out = []; for (const R of roads.all) { let from = -1; for (let i = 0; i < R.n; i++) { if (R.bridge[i] && from < 0) from = i; if (from >= 0 && (!R.bridge[i] || i === R.n - 1)) { out.push({ R, a: Math.max(0, from - 1), b: Math.min(R.n - 1, i) }); from = -1; } } } return out; }
function* bridges(w) {
  for (const { R, a, b } of spans(w.roads)) { const list = [], side = R.half + 0.5, n = b - a, at = (k, l, y) => { const i = a + k; return [R.x[i] - R.tz[i] * l, R.y[i] + y, R.z[i] + R.tx[i] * l]; };
    for (const s of [-1, 1]) for (const [l0, l1, y0, y1, c] of [[side - 0.45, side + 0.2, 0, 1.05, 0xc9c0a8], [side - 0.55, side + 0.3, 1.05, 1.25, 0xa79e86]]) list.push(S(grid(n + 1, 4, (k, q) => at(k, s * [l0, l0, l1, l1][q], [y0, y1, y1, y0 - 1.4][q]), { flip: s < 0 }), { c, r: 0.9, g: 'crumb' }));
    list.push(S(grid(n + 1, 2, (k, q) => at(k, (q ? 1 : -1) * side, -1.4), {}), { c: 0x8d8570, r: 0.95 })); for (let k = 5; k < n - 2; k += 7) { const [x, y, z] = at(k, 0, 0), g = w.ground(x, z), h = y - g; if (h > 3) list.push(...put([S(box(2, h + 2, R.half * 1.7), { c: 0xb0a890, r: 0.95, g: 'crumb' }, 0, -h / 2 - 1.6, 0)], x, y, z, -Math.atan2(R.tz[a + k], R.tx[a + k]))); }
    const m = a + (n >> 1); yield [R.x[m], R.z[m], list]; }
}
// The road over each bridge, as one mesh with the road's own paint (ground-view.js)
export function decks(w, mat) {
  const pos = [], info = [], idx = [], LOOK = { motorway: 0, road: 1, street: 2, track: 1, runway: 3 }; for (const { R, a, b } of spans(w.roads)) { const o = pos.length / 3; for (let i = a; i <= b; i++) for (const s of [-1, 1]) { const l = s * R.half; pos.push(R.x[i] - R.tz[i] * l, R.y[i] + 0.02, R.z[i] + R.tx[i] * l); info.push(l, i * GAP, R.half, LOOK[R.kind]); } for (let k = 0; k < b - a; k++) { const q = o + k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRoad', new THREE.Float32BufferAttribute(info, 4)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); } const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; return m;
}

/* ---------- Boards with the names of the jumps, and shop signs ---------- */
export function boards(w) {
  const all = [...w.jumps, ...(w.canyonExits || []).map((E) => ({ name: E.name, try: 1, c: E.c, sn: E.sn, board: E.sign }))];
  const C = 4, W = 512, H = 220, rows = Math.ceil(all.length / C), fit = (g, text, maxW, start, min = 30) => { let s = start; do { g.font = `${s}px "Rubik Solid", "Arial Black", sans-serif`; if (g.measureText(text).width <= maxW) return s; s -= 3; } while (s > min); return min; };
  const split = (words) => { if (words.length < 2) return null; let best = 1, diff = 1e9; for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (d < diff) { diff = d; best = i; } } return [words.slice(0, best).join(' '), words.slice(best).join(' ')]; };
  const tex = picture(C * W, rows * H, (g) => {
    all.forEach((J, k) => {
      const x = (k % C) * W, y = Math.floor(k / C) * H, col = `#${GRADE[J.try].toString(16).padStart(6, '0')}`, name = J.name.toUpperCase(), pad = 44, band = 34, midY = y + (H - band) / 2 + 4;
      g.fillStyle = '#17181d'; g.fillRect(x, y, W, H); g.fillStyle = '#f8f4e8'; g.fillRect(x + 9, y + 9, W - 18, H - 18); g.fillStyle = col; g.fillRect(x + 9, y + H - band - 9, W - 18, band);
      g.fillStyle = '#17181d'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const one = fit(g, name, W - pad, 86, 28), two = one < 58 ? split(name.split(' ')) : null;
      if (two) { const s = Math.min(fit(g, two[0], W - pad, 68, 28), fit(g, two[1], W - pad, 68, 28)); g.font = `${s}px "Rubik Solid", "Arial Black", sans-serif`; const gap = s * 0.56; g.fillText(two[0], x + W / 2, midY - gap); g.fillText(two[1], x + W / 2, midY + gap); }
      else { g.font = `${one}px "Rubik Solid", "Arial Black", sans-serif`; g.fillText(name, x + W / 2, midY); }
    });
  });
  tex.anisotropy = 8;
  const pos = [], uv = [], nor = [], idx = [], posts = []; all.forEach((J, k) => { // turned to whoever comes up the run-up, beside it, and the same on the back
    const { x, z } = J.board, y = w.ground(x, z) + 4.2, wide = 7.0, tall = 2.6, lean = 0.24, o = pos.length / 3, u = (k % C) / C, v = 1 - Math.floor(k / C) / rows;
    for (const s of [1, -1]) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = i * wide * s, b = j * tall * Math.sin(lean) - 0.1 * s; pos.push(x - J.sn * a + J.c * b, y + j * tall * Math.cos(lean) + 0.4, z + J.c * a + J.sn * b); uv.push(u + (i > 0 ? 1 : 0) / C, v - (j > 0 ? 0 : 1) / rows); nor.push(-J.c * s * Math.cos(lean), s * Math.sin(lean), -J.sn * s * Math.cos(lean)); } const q = o + (s < 0 ? 4 : 0); idx.push(q, q + 1, q + 2, q, q + 2, q + 3); } posts.push([x, y, z, wide, J.c, J.sn]);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.24 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return { mesh: m, posts: join(...posts.map(([x, y, z, wide, c, sn]) => [-1, 1].map((s) => { const X = x - sn * s * wide * 0.7, Z = z + c * s * wide * 0.7, g = w.ground(X, Z); return S(rod(0.2, y - g + 1.6, 0.2, 8), WHITE, X, (y + g) / 2 - 0.3, Z); }))) };
}
const NAMES = ['Lord of the Fries', 'Wok This Way', 'Sofa So Good', 'Curl Up and Dye', 'Abra Kebabra', 'Planet of the Grapes', 'The Codfather', 'Barber Blacksheep', 'Bits and Bobs', 'Knobs and Knockers', 'Tyred Out', 'Pane in the Glass', 'Bun Intended', 'Hammer Time', 'Second Hand Clocks', 'Post Office'];
export function shopSigns(w) {
  const C = 2, R = NAMES.length / C, tex = picture(1024, R * 76, (g) => NAMES.forEach((n, k) => { const x = (k % C) * 512, y = Math.floor(k / C) * 76; g.fillStyle = `#${PAINT[k % PAINT.length].toString(16).padStart(6, '0')}`; g.fillRect(x, y, 512, 76); g.fillStyle = '#f6f0e2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 46px "Roboto Condensed", sans-serif'; g.fillText(n, x + 256, y + 41); }));
  const pos = [], uv = [], nor = [], idx = []; let k = 0; for (const B of w.blocks) { if (B.k !== 'shop' || !B.row) continue; const wide = Math.min(6.8, B.w - 0.8) / 2, c = B.c, s = B.sn, f = B.l / 2 + 0.5, y = B.y0 + 1 + 3.3, n = (k++ * 7) % NAMES.length, u = (n % C) / C, v = 1 - Math.floor(n / C) / R, o = pos.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = -i * wide * (s > 0 ? 1 : 1); pos.push(B.x + c * f - s * a, y + j * 0.42, B.z + s * f + c * a); uv.push(u + (i > 0 ? 1 : 0) / C, v - (j > 0 ? 0 : 1) / R); nor.push(c, 0, s); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}
