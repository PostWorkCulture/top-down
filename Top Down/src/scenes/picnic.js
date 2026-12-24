// Draws the picnic: a cream and yellow blanket on a summer lawn, breadsticks along the road and a jar lid that pops you over the sandwich.
import * as THREE from 'three';
import { shape as S, join, put, range, rbox, ball, rod, ring, lathe, curvy, tube, slab, TAU, HALF } from '../shapes.js';
import { Stage, StageParty, wallsOf, slides, rolls } from '../stage-kit.js';
import { jumpAt } from '../launch.js';
import { easyParty, folk, bridge, evening, inGap, GOLD } from './warm-kit.js';

const eve = evening('vec3(1.06,1.03,.94)', 'vec3(1.14,.84,.56)'), CREAM = { c: 0xf2e8d0, r: 0.8 }, RED = { c: 0xd8382e, r: 0.35 }, YEL = { c: 0xf2b632, r: 0.5 }, CRUST = { c: 0xc98a46, r: 0.85, g: 'crumb' }, WICKER = { c: 0xb98548, r: 0.9, g: 'wood' }, LEAF = { c: 0x4f9a3a, r: 0.6 }, DARK = { c: 0x1c1a1e, r: 0.3 };
export const look = {
  background: 0x8fb86a, exposure: 0.69, env: 0.45, sunDir: [-0.46, 0.82, 0.3], hemi: [0xeaf6ff, 0x9bb06a, 0.95], sun: [0xfff3d6, 2.8], uniforms: eve.U, head: eve.head,
  // Soft leaf shadows from a tree near by
  shade: `vec2 s = w.xz - uSunDir.xz / uSunDir.y * w.y; float l = texture2D(uNoise, s * .0042 + vec2(sin(uTime * .3) * .004, 0.)).r * .7 + texture2D(uNoise, s * .013).g * .3; float d = length((s - vec2(-250., -260.)) / vec2(230., 260.)); c *= mix(vec3(1.), vec3(.66,.74,.7), smoothstep(.42, .56, l) * smoothstep(1.25, .8, d)); ${eve.shade}`,
};
const walls = wallsOf((L) => ({ straight: [[S(rod(0.92, L * 0.98, 0.92, 12).rotateZ(HALF), { c: (x, y, z) => (Math.sin(x * 2.4 + z) > 0.3 ? 0xd9a05c : 0xc98a46), r: 0.85, g: 'crumb' }, 0, 0.95, 0)]], bend: range(4, (k) => S(rbox(L / 4 - 0.08, 1.9, 1.8, 0.4, 3), k % 2 ? CREAM : RED, (k - 1.5) * (L / 4), 0.95, 0)) }));

/* ---------- To knock over ---------- */
const props = {
  cherries: () => join(...[[-0.7, 0.75, 0.3], [0.75, 0.7, 0.2], [0, 0.75, -0.7], [0.05, 1.7, -0.05]].flatMap(([x, y, z], k) => [S(ball(0.8, 18, 12), { c: 0xc4202c, r: 0.15, g: 'glaze' }, x, y, z), S(tube([[x, y + 0.7, z], [x * 0.6, y + 1.5, z * 0.6], [0.3, y + 2, 0.1 * k]], 0.07, 10, 5), LEAF)])),
  crisps: () => join(...range(7, (k) => S(new THREE.SphereGeometry(1.5, 14, 6, 0, TAU, 0, 0.62).rotateX(Math.PI), { c: k % 2 ? 0xf0c254 : 0xe6b03e, r: 0.7, g: 'crumb' }, Math.cos(k * 2.4) * 0.8, 1.9 + (k % 3) * 0.32, Math.sin(k * 2.4) * 0.8, Math.sin(k) * 0.3, 0, Math.cos(k * 2) * 0.3))),
  daisies: () => join(...range(4, (k) => { const x = Math.cos(k * 1.9) * 0.9, z = Math.sin(k * 1.9) * 0.9, h = 1.5 + (k % 3) * 0.4; return [S(rod(0.07, h, 0.06, 6), LEAF, x, h / 2, z), ...range(9, (q) => S(ball(0.3, 7, 5).scale(1.3, 0.25, 0.55), { c: 0xffffff, r: 0.7 }, x + Math.cos(q * 0.7) * 0.5, h, z + Math.sin(q * 0.7) * 0.5, 0, -q * 0.7)), S(ball(0.28, 9, 6).scale(1, 0.6, 1), YEL, x, h + 0.08, z)]; }).flat()),
}, breaks = { cherries: [8, [0xc4202c, 0xe04038, 0x4f9a3a], [0.8, 0.8, 0.8]], crisps: [12, [0xf0c254, 0xe6b03e], [1.2, 0.14, 1]], daisies: [10, [0xffffff, 0xf2b632, 0x4f9a3a], [0.7, 0.12, 0.4]] };
const ant = () => { const B = { c: 0x5a2a1c, r: 0.35 }; return join(S(ball(0.62, 14, 10).scale(1, 0.85, 1.25), B, 0, 0.8, -0.9), S(ball(0.42, 12, 8), B, 0, 0.85, 0), S(ball(0.52, 14, 10), B, 0, 1, 0.8), ...[-1, 1].flatMap((s) => [S(ball(0.12, 8, 6), { c: 0xffffff, r: 0.3 }, s * 0.24, 1.2, 1.2), S(tube([[s * 0.2, 1.4, 1], [s * 0.4, 1.9, 1.3], [s * 0.6, 1.9, 1.7]], 0.05, 8, 5), B), ...[-0.5, 0, 0.5].map((z) => S(tube([[s * 0.3, 0.8, z], [s * 0.9, 1.1, z * 1.5], [s * 1.2, 0.05, z * 2]], 0.07, 8, 5), B))])); };

/* ---------- On the blanket ---------- */
const SOLIDS = { apple: (Q) => [S(curvy([[0.3, 1.6], [3.4, 0.4], [Q.r, 4], [Q.r, 8], [4.8, 12], [1.6, 11.6], [0.1, 10]], 30, 36), { c: (x, y) => (y > 10.4 ? 0xd8c04a : 0xd8302c), r: 0.16, g: 'glaze' }), S(rod(0.36, 4, 0.5, 8), { c: 0x5a3a1e, r: 0.8 }, 0.3, 12.4, 0, 0, 0, -0.2), S(ball(1, 16, 10).scale(3, 0.35, 1.5), LEAF, 3, 13.6, 0, 0, 0.3, 0.3)] };
const KINDS = {
  hamper: (Q) => [S(rbox(Q.w, 18, Q.d, 2.4, 4), { c: (x, y) => ((Math.floor((x + 90) / 3.2) + Math.floor((y + 90) / 2.2)) % 2 ? 0xc08c4e : 0xa06f38), r: 0.9 }, 0, 9, 0), S(rbox(Q.w + 2, 2.4, Q.d + 2, 1.1, 3), WICKER, 0, 18, 0), S(rbox(Q.w - 4, 1.2, Q.d - 4, 0.5, 2), CREAM, 0, 18.9, 0), ...[-1, 1].flatMap((s) => [S(rbox(4, 11, 1, 0.4, 2), { c: 0x8a3a26, r: 0.6 }, s * 18, 13, Q.d / 2 + 0.4), S(rbox(5, 2, 1.4, 0.5, 2), GOLD, s * 18, 10, Q.d / 2 + 0.6)]), S(rod(4.4, 26, 4.4, 22).rotateZ(HALF), CRUST, -14, 21, 3, 0, 0.5), S(rod(2.4, 13, 2.4, 20), { c: 0x3a6a3a, r: 0.12 }, 16, 24, -6)],
  melon: (Q) => [S(new THREE.SphereGeometry(Q.r, 40, 20, 0, TAU, HALF, HALF), { c: (x, y, z) => (Math.sin(Math.atan2(z, x) * 11) > 0.1 ? 0x3f8a3a : 0x76b84e), r: 0.35 }, 0, Q.r, 0), S(rod(Q.r - 0.2, 0.6, Q.r - 0.2, 44), { c: 0xdfeec0, r: 0.5 }, 0, Q.r - 0.1, 0), S(rod(Q.r - 1.8, 0.6, Q.r - 1.8, 44), { c: 0xe2504a, r: 0.4 }, 0, Q.r + 0.1, 0), ...range(14, (k) => S(ball(0.5, 8, 6).scale(1, 0.4, 1.6), { c: 0x2a1c18, r: 0.3 }, Math.cos(k * 2.4) * (4 + (k % 4) * 2.6), Q.r + 0.5, Math.sin(k * 2.4) * (4 + (k % 4) * 2.6), 0, k))],
  plate: (Q) => [S(lathe([[0, 0], [Q.r * 0.6, 0], [Q.r, 1.8], [Q.r - 0.3, 2.2], [Q.r * 0.6, 0.7], [0, 0.7]], 52), { c: 0xf4f0e6, r: 0.2 }), ...range(3, (k) => { const a = k * 2.1 + 0.4; return put(range(3, (q) => S(slab([[-6, -4], [6, -4], [0, 6]], q === 1 ? 0.8 : 1.4, 0.2, 2).rotateX(-HALF), q === 1 ? { c: 0x7ab84a, r: 0.6 } : { c: 0xf0dcb0, r: 0.9, g: 'crumb' }, 0, 1 + q * 1.2, 0)), Math.cos(a) * 8, 0, Math.sin(a) * 8, -a + HALF); }).flat()],
  flask: (Q) => [S(rod(Q.r, 26, Q.r, 36), { c: 0xd8402f, r: 0.35 }, 0, 13, 0), S(ring(Q.r, 0.5, 36, 7).rotateX(HALF), { c: 0xd4d8dc, m: 0.9, r: 0.2 }, 0, 24, 0), S(lathe([[0, 0], [Q.r - 0.6, 0], [Q.r - 1.4, 9], [0, 9]], 36), CREAM, 0, 26, 0), S(tube([[Q.r, 20, 0], [Q.r + 5, 18, 0], [Q.r + 5, 9, 0], [Q.r, 7, 0]], 1, 30, 10), CREAM)],
  cake: (Q) => [S(lathe([[0, 0], [Q.r + 3, 0], [Q.r + 4, 1.2], [0, 1.2]], 46), { c: 0xf4f0e6, r: 0.2 }), S(rod(Q.r - 2, 6, Q.r - 2, 46), { c: 0xe0ac5a, r: 0.9, g: 'crumb' }, 0, 4.2, 0), S(rod(Q.r - 1.6, 1.4, Q.r - 1.6, 46), { c: 0xc4283a, r: 0.2 }, 0, 7.8, 0), S(rod(Q.r - 2, 6, Q.r - 2.6, 46), { c: 0xe0ac5a, r: 0.9, g: 'crumb' }, 0, 11.4, 0), S(rod(Q.r - 3, 0.3, Q.r - 3, 40), { c: 0xffffff, r: 0.95, g: 'sugar' }, 0, 14.5, 0)],
  cups: (Q) => [[-5, 2], [6, -3], [2, 8]].flatMap(([x, z], k) => put([S(lathe([[0, 0], [3, 0], [4, 9], [3.6, 9], [2.7, 0.7], [0, 0.7]], 30), k % 2 ? YEL : CREAM), S(rod(3.3, 0.3, 3.3, 28), { c: 0xf0a030, r: 0.1 }, 0, 7, 0)], x, 0, z)).concat(S(lathe([[0, 0], [5, 0], [5.4, 3], [4.4, 12], [3.4, 15], [4, 17], [3.5, 17], [3, 15], [0, 14]], 36), { c: 0xf6d88a, r: 0.08 }, -4 - Q.r * 0.1, 0, -8)),
};

export async function build(ctx) {
  const { T, map, uniforms } = ctx, party = new StageParty(T, { kit: null, uniforms }, partySpec()), stage = new Stage(ctx, { seed: 61, walls, road: { dark: [0.02, 0.026, 0.036], light: [0.046, 0.056, 0.072], stitch: [0.92, 0.87, 0.74], ribbon: [0.5, 0.07, 0.06] }, blocks: [...map.things, ...party.spots] }); party.paintWith(stage.kit);
  const CLOTH = [-106, -238, 168, 270], [x0, z0, x1, z1] = CLOTH, r = stage.r;
  stage.sheet([-420, -460, 420, 480], -0.5, `vec4 a = n(p * .008), b = n(p * .07), c = n(p * .5); float mow = smoothstep(-.12, .12, sin((p.x * .35 + p.y) * .075)); col = mix(vec3(.13,.24,.05), vec3(.2,.33,.075), mow * .55 + a.r * .45) * (.8 + b.g * .22 + c.r * .22 * show); rough = .95; gH = c.r * .5 * show;`, { env: 0.2 });
  // Two colours of thread: cream, and a soft yellow where they cross
  stage.sheet(CLOTH, -0.36, `vec2 q = p / 26., f = fract(q); float x = smoothstep(.0, .02, f.x) * smoothstep(.52, .5, f.x), z = smoothstep(.0, .02, f.y) * smoothstep(.52, .5, f.y), t = (n(p * vec2(.05, .9)).g + n(p * vec2(.9, .05)).g) * .5; vec3 cream = vec3(.66,.6,.47), yellow = vec3(.62,.43,.13); col = mix(cream, yellow, (x + z) * .36) * (.88 + t * .24); vec2 e = min(p - vec2(${x0}., ${z0}.), vec2(${x1}., ${z1}.) - p); float rim = min(e.x, e.y); col = mix(col, yellow, line(rim - 5., 1.6)); rough = .95; gH = t * .12 * show + n(p * .012).r * 1.2;`, { body: { c: 0xe8dcb4, r: 0.95 }, thick: 0.5, edge: 0.2, env: 0.2 });
  { // a fringe round the blanket, tufts of grass, and a few daisies out on the lawn
    const out = []; for (let x = x0 + 3; x < x1; x += 6) for (const [z, s] of [[z0, -1], [z1, 1]]) out.push(S(rbox(1.3, 0.24, 4, 0.1, 1), CREAM, x, -0.3, z + s * 1.7, 0, Math.sin(x) * 0.16)); for (let z = z0 + 3; z < z1; z += 6) for (const [x, s] of [[x0, -1], [x1, 1]]) if (stage.top.road(x + s * 2, z) > 1.5) out.push(S(rbox(4, 0.24, 1.3, 0.1, 1), CREAM, x + s * 1.7, -0.3, z, 0, Math.sin(z) * 0.16)); stage.add(out, { cast: false });
    const off = (x, z) => x < x0 - 6 || x > x1 + 6 || z < z0 - 6 || z > z1 + 6, box = [-300, -320, 260, 340], tuft = join(...range(5, (k) => S(new THREE.ConeGeometry(0.16, 1, 4, 1), { c: 0xffffff }, Math.cos(k * 1.3) * 0.22, 0.2, Math.sin(k * 1.3) * 0.22, Math.sin(k * 1.3) * 0.35, 0, -Math.cos(k * 1.3) * 0.35))); stage.litter([0x5f9a34, 0x74ac40, 0x4f8a2e], 1200, [1.4, 3], { box, y: -0.5, geo: tuft, lift: 0.2, on: off, mat: new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.15 }) });
    const wild = T.wild.reduce((l, w, i) => (w && i % 6 === 0 ? [...l, i] : l), []), spots = range(14, () => [-300 + r() * 560, -320 + r() * 660]).filter(([x, z]) => off(x, z) && stage.top.road(x, z) > 4 && wild.every((i) => Math.hypot(T.x[i] - x, T.z[i] - z) > 20)); if (spots.length) stage.add(spots.flatMap(([x, z]) => put(props.daisies(), x, -0.5, z, r() * 6, 0.9 + r() * 0.5)), { cast: false });
  }
  stage.place(map.things, KINDS); stage.place(T.solids, SOLIDS);
  bridge(stage, T.branches[0], { c: 0xd9a05c, mark: 0xb8783a, every: 7, r: 0.85, g: 'crumb', leg: YEL });

  /* ---------- The jam jar and the sandwich ---------- */
  { const [x, z, a] = inGap(T, jumpAt(T, 2))(0.5), bread = (y) => S(rbox(26, 2, 24, 1, 4), { c: (px, py, pz) => (Math.max(Math.abs(px) - 13, Math.abs(pz) - 12) > -1.4 ? 0xb8783a : 0xf0dcb0), r: 0.9, g: 'crumb' }, 0, y, 0); stage.add(put([bread(1), S(rbox(24.4, 1, 22.6, 0.5, 3), { c: 0xb81c30, r: 0.12 }, 0, 2.4, 0), ...range(9, (k) => S(ball(1, 12, 8).scale(1.5, 0.8, 1.2), { c: 0xb81c30, r: 0.12 }, Math.cos(k * 0.7) * 12.2, 2, Math.sin(k * 0.7) * 11.4)), bread(3.8)], x, -0.4, z, a)); }

  /* ---------- On the move ---------- */
  const machines = {
    orange: rolls(() => stage.add([S(ball(3, 34, 22), { c: 0xf2842a, r: 0.45, g: 'peel' }), S(rod(0.5, 0.3, 0.5, 8), LEAF, 0, 3, 0), S(ball(1, 12, 8).scale(1.5, 0.2, 0.8), LEAF, 1.2, 3.1, 0)])),
    ladybird: slides(() => [S(ball(2.2, 26, 16).scale(1.15, 0.85, 1), { c: 0xd8302c, r: 0.15 }, 0, 0.9, 0), S(ball(1.1, 18, 12), DARK, 2.1, 0.9, 0), S(rbox(4.2, 0.16, 0.16, 0.05, 1), DARK, -0.2, 2.72, 0), ...[-1, 1].flatMap((s) => [S(ball(0.24, 8, 6), { c: 0xffffff, r: 0.3 }, 2.8, 1.5, s * 0.45), ...[[0.9, 0.9], [-0.4, 1.3], [-1.5, 0.8]].map(([x, z]) => S(ball(0.44, 12, 8).scale(1, 0.4, 1), DARK, x, 2.3 - Math.abs(x) * 0.22 - z * 0.28, s * z, s * 0.6)), ...[-1, 0.2, 1.4].map((x) => S(tube([[x, 0.8, s * 1.6], [x, 1, s * 2.4], [x + 0.2, 0, s * 2.9]], 0.16, 8, 5), DARK))])]),
  };
  return stage.scene({
    party, machines, models: { post: 0xc98a46, props, breaks, bits: {}, herds: { ant: [ant, 0.7] }, crowd: folk((y) => [[new THREE.SphereGeometry(0.56, 12, 6, 0, TAU, 0, HALF), 0, y + 0.06, -0.03], [rod(0.95, 0.07, 0.95, 16), 0, y + 0.1, -0.03]]), crowdColors: { body: [0xd8382e, 0xf2b632, 0xf4ecd8, 0x5a9a48], head: [0xe8b890, 0xc88e60, 0x8a5a38, 0xf0c8a4], dark: [0x1a2024], hat: [0xe8cf94, 0xf4ecd8] } },
    happen: (e) => eve.last(e), update(dt, { race }) { eve.step(dt, race); },
  });
}
const partySpec = () => easyParty({ name: 'Picnic blanket', paint: RED, trim: CREAM, wood: { c: 0xc98a46, r: 0.8, g: 'wood' }, ink: '#a02820', paper: '#f6eed8', flag: ['#a02820', '#f6eed8'], topper: (h) => [S(ball(1.7, 20, 14), { c: 0xc4202c, r: 0.15, g: 'glaze' }, 0, h + 1.9, 0), S(tube([[0, h + 3.4, 0], [0.4, h + 4.6, 0], [1.2, h + 5.2, 0]], 0.14, 10, 6), LEAF)], cup: () => [S(curvy([[0.1, 0], [1.6, 0.2], [2.6, 2.2], [2.4, 4.2], [0.4, 5]], 24, 28), { c: 0xd8302c, r: 0.2, g: 'glaze' }, 0, 3.4, 0), ...range(5, (k) => S(ball(0.5, 9, 6).scale(2.6, 0.4, 1), LEAF, Math.cos(k * 1.26) * 0.9, 8.5, Math.sin(k * 1.26) * 0.9, 0, -k * 1.26))] });
