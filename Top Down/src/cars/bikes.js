import * as THREE from 'three';
import { boneAt, jointsOf } from '../bones.js';
import { LITE, MOVE, TAU, ball, both, box, cyl, fewer, loft, range, sweep, tube } from './kit.js';

// What every motorbike is made from, and its rider: from above, the rider is most of what you see. The bikes themselves are in mx.js.
// A motorbike has no bodyshell (see body.js), so everything is bolted on in build(), and its two wheels
// stand in the middle, one behind the other.
//   bike: true      tells car.js to lean it into bends and draw one wheel for each entry in `wheels`
//   big             how many times its model's size it is drawn. A motorbike at its true size against the cars
//                   is a speck from the race camera, so all are drawn half as big again
//   head, pivot     [x, y] of the top of the forks and of the hinge of the swinging arm: with these the wheels ride on their springs (see `sus` in car.js)
// Riders lean with MOVE.sway, a little way into the bend.
export const BIG = 1.5;
export const INK = 0x101116, ALLOY = { c: 0xdfe2e6, rough: 0.2, metal: 0.86 }, BLACK = { c: 0x111317, rough: 0.36, metal: 0.25 }, SOFT = 1.3; // SOFT: shaded as one rounded surface
export const CHROME = { c: 0xd0d5dd, rough: 0.12, metal: 0.97 };
export const bike = (o) => { const S = { mix: [0.12, 0, 1.25, 0.9], bike: true, big: BIG, ...o }; if (S.head) { const d = [S.head[0] - S.wheels[0].x, S.head[1] - S.wheels[0].r], l = Math.hypot(d[0], d[1]); S.axis = [d[0] / l, d[1] / l]; } return S; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A solid drawn as slices along its length, each [x, top, bottom, half width]. e: 2 is round, more is squarer
export const hull = (rows, e = 2.6, m = fewer(14, 8)) => loft(rows.map(([x, t, b, w]) => range(m, (j) => { const a = (j / m) * TAU, c = Math.cos(a), s = Math.sin(a), p = 2 / e; return [x, (t + b) / 2 + ((t - b) / 2) * Math.sign(s) * Math.abs(s) ** p, w * Math.sign(c) * Math.abs(c) ** p]; })));

// A curved panel, such as the plastic over a radiator: slices along its length, each [x, top, bottom, then how far out it is at the top, half way down and at the bottom]. s: which side
export const shell = (rows, s = 1, t = 0.015, n = fewer(16, 8)) => {
  const a = new THREE.CatmullRomCurve3(rows.map(([x, y1, y0]) => new THREE.Vector3(x, y1, y0))), b = new THREE.CatmullRomCurve3(rows.map((r) => new THREE.Vector3(r[3], r[4], r[5]))), m = fewer(7, 5);
  return loft(range(n + 1, (i) => { const p = a.getPoint(i / n), q = b.getPoint(i / n), at = (k, o) => [p.x, p.y + (p.z - p.y) * k, s * (q.x * (1 - k) * (1 - 2 * k) + 4 * q.y * k * (1 - k) + q.z * k * (2 * k - 1) - o)]; return [...range(m, (j) => at(j / (m - 1), 0)), ...range(m, (j) => at(1 - j / (m - 1), t))]; }));
};
// A beam of bevelled rectangular section through [x, y, z] points: h deep and w wide, each a number or [at the start, at the end]
export const beam = (pts, h, w, n = fewer(10, 5)) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), at = (v, k) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * k : v);
  const corners = [[0.76, 1], [1, 0.72], [1, -0.72], [0.76, -1], [-0.76, -1], [-1, -0.72], [-1, 0.72], [-0.76, 1]];
  return loft(range(n + 1, (i) => { const k = i / n, p = c.getPoint(k), d = c.getTangent(k), l = Math.hypot(d.x, d.y) || 1, a = at(h, k) / 2, b = at(w, k) / 2; return corners.map(([u, v]) => [p.x - (d.y / l) * a * u, p.y + (d.x / l) * a * u, p.z + b * v]); }));
};
// Billet CNC wheel hub: machined spool waist, spoke flanges, alloy wheel spacers and axle nuts
export const hub = (K, w, look, move) => {
  const s = w.r * 2, z = 0.105 * w.w;
  return K.add([cyl(0.05 * s, z * 2.05, w.x, w.r, 0, 'z', 14), both((o) => cyl(0.095 * s, 0.017, w.x, w.r, o * z, 'z', 16))], { ...look, move })
    .add(both((o) => cyl(0.036, 0.034, w.x, w.r, o * (z + 0.022), 'z', 10)), { ...ALLOY, move })
    .iron(cyl(0.022, 0.33, w.x, w.r, 0, 'z', 8), { move })
    .chrome(both((o) => cyl(0.034, 0.022, w.x, w.r, o * 0.166, 'z', 6)), { move });
};

// The rider. B: where the joints are. hip, mid, sh (shoulders) and head are [x, y] down the middle; elbow, hand, knee, foot and toe are
// [x, y, z] for the right-hand side. face: which way the helmet looks. hang: how far the body moves into a bend.
// shin: which way the shins point, from the foot up. sit, out: the joints that move when the rider sits down for a bend, and when a foot comes off its rest.
// posed: true while it is being built again, to see where every part goes in a pose.
export function rider(K, B, L, posed = false) {
  const first = K.list.length, [ux, uy] = B.shin || [0, 1], up = (F, d, back = 0) => [F[0] + ux * d - uy * back, F[1] + uy * d + ux * back, F[2]], lean = Math.atan2(-ux, uy);
  const { hip, mid, sh, head, face: [fx, fy] } = B, top = head[1] - B.seat, loose = MOVE.sway((v) => B.hang * clamp((v.y - B.seat) / top, 0, 1) ** 1.4 * clamp((B.bar - v.x) / 0.3, 0, 1), 1.7);
  const add = (g, c, o) => K.add(g, { c, rough: 0.5, crease: SOFT, move: loose, ...o }), wear = (g) => K.add(g, { paint: 1, crease: SOFT, move: loose }), cloth = { rough: L.weave?.[0] ?? 0.82, metal: L.weave?.[1] ?? 0 }, hard = (rough) => ({ rough: L.gleam ? 0.26 : rough, metal: L.gleam || 0 }), P3 = ([x, y]) => [x, y, 0], along = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  // Sculpted V-tapered athletic jersey torso with subtle chest/back contour and waist fabric folds, flowing cleanly into the pelvis
  const spine = new THREE.CatmullRomCurve3([along(hip, mid, 0.14), along(hip, mid, 0.56), mid, along(mid, sh, 0.55), along(mid, sh, 0.96)].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const tRows = fewer(7, 5), tCols = fewer(14, 9), torso = loft(range(tRows + 1, (i) => {
    const t = i / tRows, p = spine.getPoint(t), tg = spine.getTangent(t), l = Math.hypot(tg.x, tg.y) || 1, nx = tg.y / l, ny = -tg.x / l;
    const rx = 0.116 + 0.024 * Math.sin(Math.PI * Math.min(1, t * 1.08)) - 0.032 * Math.max(0, t - 0.82) / 0.18;
    const rz = 0.156 + 0.052 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.85 - 0.065 * Math.max(0, t - 0.84) / 0.16;
    const fold = (1 - t) * 0.022;
    return range(tCols, (j) => { const a = (j / tCols) * TAU, k = (1 - 0.07 * Math.cos(a * 2)) * (1 + fold * Math.cos(a * 5)), f = Math.cos(a) * rx * k, z = Math.sin(a) * rz * k; return [p.x + nx * f, p.y + ny * f, z]; });
  }));
  if (L.wear) wear(torso); else add(torso, L.suit, cloth);

  // Contoured hip & seat of moto-trousers (no separate sticking-out sphere) + collar & neck
  const pdir = [mid[0] - hip[0], mid[1] - hip[1]], pl = Math.hypot(pdir[0], pdir[1]) || 1, pnx = pdir[1] / pl, pny = -pdir[0] / pl;
  const seat = loft([[0.2, 0.118, 0.158], [-0.04, 0.132, 0.172], [-0.3, 0.11, 0.148]].map(([u, rx, rz]) => {
    const cx = hip[0] + (pdir[0] / pl) * u * 0.28, cy = hip[1] + (pdir[1] / pl) * u * 0.28;
    return range(fewer(14, 8), (j) => { const a = (j / fewer(14, 8)) * TAU, f = Math.cos(a) * rx, z = Math.sin(a) * rz; return [cx + pnx * f, cy + pny * f, z]; });
  }));
  add(seat, L.leg || L.suit, cloth);
  add(both((s) => ball(0.094, sh[0] - 0.03, sh[1] - 0.04, s * 0.192, 1.15, 0.94, 1, 12)), L.pad || L.suit, cloth);
  add(tube(P3(along(mid, sh, 0.9)), [head[0] - fx * 0.055, head[1] - 0.105, 0], 0.072, 0.058, 10), 0x13151a, { rough: 0.75 });

  for (const s of [1, -1]) {
    const S = [sh[0] - 0.03, sh[1] - 0.045, s * 0.198], E = [B.elbow[0], B.elbow[1], s * B.elbow[2]], H = [B.hand[0], B.hand[1], s * B.hand[2]], Q = [hip[0] + 0.03, hip[1] - 0.03, s * 0.125], N = [B.knee[0], B.knee[1], s * B.knee[2]], F = [B.foot[0], B.foot[1], s * B.foot[2]], T = [B.toe[0], B.toe[1], s * B.toe[2]];
    // Athletic arm sleeve with forearm band, wrist cuff, armoured moto glove and fingers reaching toward lever
    const W = along(H, E, 0.21), C1 = along(E, W, 0.48), C2 = along(E, W, 0.62);
    add(sweep([S, along(S, E, 0.52), E, along(E, W, 0.5), W], (t) => 0.082 - 0.028 * t + 0.005 * Math.sin(t * TAU * 1.1), 9, 8), L.arm || L.suit, cloth);
    if (!LITE) add(tube(C1, C2, 0.064, 0.061, 10), L.pad || L.suit, cloth);
    add(tube(W, along(H, E, 0.07), 0.048, 0.045, 9), L.pad || L.suit, cloth);
    add(box(0.082, 0.066, 0.092, 0.024, H[0] - 0.004, H[1] + 0.008, H[2]), L.glove, { rough: 0.65 });
    if (!LITE) add([box(0.034, 0.016, 0.076, 0.006, H[0] - 0.01, H[1] + 0.038, H[2]), tube([H[0] + 0.026, H[1] + 0.01, H[2] - s * 0.012], [H[0] + 0.064, H[1] - 0.008, H[2] - s * 0.018], 0.011, 0.008, 6)], L.pad || L.glove, hard(0.4));

    // Sculpted leg: trousers into boot, outer speed-piping, inner leather knee-grip patch, and contoured knee-brace cup
    const cuff = up(F, 0.34, 0.012), bend = [N[0] - (Q[0] + cuff[0]) / 2, N[1] - (Q[1] + cuff[1]) / 2], bl = Math.hypot(bend[0], bend[1]) || 1, legAng = Math.atan2(cuff[1] - Q[1], cuff[0] - Q[0]) + Math.PI / 2;
    add(sweep([Q, along(Q, N, 0.52), N, cuff], (t) => 0.12 - 0.044 * t, 9, 8), L.leg || L.suit, cloth);
    if (L.pad && !LITE) add(sweep([[Q[0], Q[1], Q[2] + s * 0.11], along([Q[0], Q[1], Q[2] + s * 0.094], [N[0], N[1], N[2] + s * 0.094], 0.5), [N[0], N[1], N[2] + s * 0.068]], 0.016, 8, 6), L.pad, cloth);
    if (!LITE) add(ball(0.062, 0, 0, 0, 1.12, 1.25, 0.42, 9).rotateZ(legAng).translate(N[0] - 0.01, N[1] - 0.015, N[2] - s * 0.052), 0x1e1b18, { rough: 0.55 });
    add(ball(0.075, 0, 0, 0, 0.86, 1.22, 0.94, 10).rotateZ(legAng).translate(N[0] + (bend[0] / bl) * 0.026, N[1] + (bend[1] / bl) * 0.026, N[2] + s * 0.004), L.pad || L.leg || L.suit, hard(0.4));

    // Articulated 4-buckle motocross boot: contoured shaft, shin shield, ankle hinge disc, four clasps, sleek low-profile toe & lugged sole
    const fd = [T[0] - F[0], T[1] - F[1]], fl = Math.hypot(fd[0], fd[1]) || 1, f = [fd[0] / fl, fd[1] / fl], heel = [F[0] - f[0] * 0.075, F[1] - f[1] * 0.075], turn = Math.atan2(f[1], f[0]);
    add([sweep([up(F, 0.37, 0.012), up(F, 0.18, 0.014), up(F, 0.02, 0.018)], (t) => 0.088 - 0.011 * t, 8, 10), sweep([[...heel, F[2]], [F[0] + fd[0] * 0.52, F[1] + fd[1] * 0.52 - 0.004, F[2]], T], (t) => 0.074 - 0.022 * t, 8, 10)], L.boot, { rough: 0.36 });
    add(box(0.05, 0.2, 0.096, 0.02, ...up(F, 0.235, -0.06).slice(0, 2), F[2], lean), L.shin ?? 0x16171a, hard(0.38));
    add(ball(0.05, 0, 0, 0, 1.24, 0.58, 0.98, 9).rotateZ(turn).translate(T[0] + f[0] * 0.012, T[1] + f[1] * 0.012 - 0.004, T[2]), 0x22252c, { rough: 0.35, metal: 0.55 });
    add(box(fl + 0.145, 0.03, 0.132, 0.01, (heel[0] + T[0]) / 2 + f[0] * 0.02 + f[1] * 0.068, (heel[1] + T[1]) / 2 + f[1] * 0.02 - f[0] * 0.068, F[2], turn), 0x0a0b0e, { rough: 0.88 });
    if (!LITE) {
      add(cyl(0.028, 0.016, ...up(F, 0.06, 0.005).slice(0, 2), F[2] + s * 0.072, 'z', 10), L.pad || 0x8a8f98, { rough: 0.28, metal: 0.75 });
      add(range(4, (k) => box(0.052, 0.018, 0.018, 0.005, ...up(F, 0.085 + k * 0.072, 0.0).slice(0, 2), F[2] + s * (0.083 - k * 0.0015), lean)), 0xcfd3da, { rough: 0.28, metal: 0.88, crease: 0.6 });
    }
  }

  // Streamlined full-face helmet with a flush, smooth wrap-around glossy visor: one continuous sculpted aerodynamic shell, zero protruding chin/peak clutter
  const [hx, hy] = head, tilt = Math.atan2(fy, fx), put = (g) => g.rotateZ(tilt).translate(hx, hy, 0);
  {
    const m = fewer(16, 10);
    // Slices from neck-roll up to crown: [y, backX, frontX, halfWidth, recessAtFront]
    const slices = [
      [-0.142, -0.115, 0.176, 0.106, 0],
      [-0.116, -0.158, 0.204, 0.132, 0],
      [-0.080, -0.188, 0.200, 0.148, 0],
      [-0.048, -0.204, 0.182, 0.156, 0.018],
      [-0.008, -0.212, 0.172, 0.160, 0.032],
      [0.036, -0.210, 0.174, 0.159, 0.030],
      [0.076, -0.200, 0.176, 0.154, 0.010],
      [0.112, -0.180, 0.152, 0.140, 0],
      [0.144, -0.142, 0.108, 0.112, 0],
      [0.166, -0.082, 0.052, 0.068, 0],
    ];
    const helmShell = put(loft(slices.map(([y, x0, x1, wz, dent]) => range(m, (j) => {
      const a = (j / m) * TAU, ca = Math.cos(a), sa = Math.sin(a), midX = (x0 + x1) / 2, rx = (x1 - x0) / 2;
      const eye = dent * Math.max(0, ca) ** 2.2;
      return [midX + ca * rx - eye, y, sa * wz * (ca > 0 ? 1 - 0.08 * ca ** 2 : 1)];
    }))));
    if (L.wear) wear(helmShell); else add(helmShell, L.helmet, { rough: 0.15 });

    // Padded dark neck-roll rim
    const neckRim = put(loft([[-0.152, -0.102, 0.158, 0.098], [-0.136, -0.124, 0.182, 0.114]].map(([y, x0, x1, wz]) => range(fewer(14, 8), (j) => {
      const a = (j / fewer(14, 8)) * TAU; return [(x0 + x1) / 2 + Math.cos(a) * ((x1 - x0) / 2), y, Math.sin(a) * wz];
    }))));
    add(neckRim, 0x111318, { rough: 0.8 });

    // Dark recessed eyeport seal + flush, continuous wrap-around smooth clearcoated smoked-glass visor shield (paint: 0.38 enables full clearcoat specular reflection)
    const vCols = fewer(13, 8), vRows = 4, visorSpan = 1.12;
    const makeShield = (push, yLo, yHi, span, thick = 0.011) => put(loft(range(vRows, (r) => {
      const v = r / (vRows - 1), y = yLo + (yHi - yLo) * v, arch = Math.sin(v * Math.PI);
      const arc = (off) => range(vCols, (j) => {
        const u = (j / (vCols - 1)) * 2 - 1, a = u * span, ca = Math.cos(a), sa = Math.sin(a);
        const rx = 0.194 + push + off + arch * 0.006, rz = (0.159 + push * 0.8 + off) * (1 - 0.06 * ca ** 2);
        return [-0.016 + ca * rx, y + arch * 0.005 * ca, sa * rz];
      });
      return [...arc(0), ...arc(-thick).reverse()];
    })));
    add(makeShield(-0.007, -0.052, 0.076, visorSpan + 0.04, 0.013), 0x0b0d11, { rough: 0.75 });
    add(makeShield(0.002, -0.046, 0.070, visorSpan, 0.009), L.visor ?? 0x16202c, { paint: 0.38, rough: 0.04, metal: 0.22, crease: 1.6 });
  }
  if (!posed) ride(K, first, jointsOf(B), POSES.map((P) => { const Q = new K.constructor(); rider(Q, { ...B, ...P(B) }, L, true); return Q.list; }));
}

// Paints the rider's jersey and streamlined full-face helmet cleanly: upright back number well clear of the collar yoke (never a 'T'),
// breathable dark side ribs, and a crisp racing stripe & lower jaw sweep across the smooth-visor helmet
export function outfit(A, B, L, no) {
  const { hip, sh, head: [hx, hy], face: [fx, fy] } = B, CLOTH = [L.weave?.[0] ?? 0.84, L.weave?.[1] ?? 0, 0], GLOSS = [L.shell?.[0] ?? 0.16, L.shell?.[1] ?? 0.06, 0];
  const ink = L.ink ?? 0xf2efe6, band = L.band ?? ink, stripe = L.stripe ?? L.helmet, two = no.length > 1, size = two ? 0.19 : 0.24;
  const x0 = hip[0] - 0.06, x1 = sh[0] + 0.03, cx = hip[0] + (sh[0] - hip[0]) * 0.45, at = (a, b) => [hx + fx * a - fy * b, hy + fy * a + fx * b];
  A.top((g) => g.rect(x0, -0.34, x1, 0.34, L.suit, CLOTH)
    .rect(x0, -0.34, x1, -0.175, 0x16181e, CLOTH).rect(x0, 0.175, x1, 0.34, 0x16181e, CLOTH)
    .rect(sh[0] - 0.085, -0.34, x1, 0.34, 0x16181e, CLOTH).rect(sh[0] - 0.105, -0.22, sh[0] - 0.085, 0.22, band, CLOTH)
    .text(no, cx, 0, size, ink, { rot: Math.PI / 2, wide: 1.05 })
    .disc(hx - 0.01, 0, 0.23, L.helmet, GLOSS)
    .line([[hx - 0.22, 0], [hx + 0.20, 0]], 0.056, stripe, GLOSS)
    .line([[hx - 0.21, -0.042], [hx + 0.19, -0.042]], 0.010, band, GLOSS)
    .line([[hx - 0.21, 0.042], [hx + 0.19, 0.042]], 0.010, band, GLOSS));
  A.rear((g) => g.rect(-0.22, hy - 0.2, 0.22, hy + 0.22, L.helmet, GLOSS).rect(-0.036, hy - 0.2, 0.036, hy + 0.22, stripe, GLOSS).rect(-0.34, hip[1] - 0.02, 0.34, sh[1] + 0.06, L.suit, CLOTH));
  A.front((g) => g.rect(-0.22, hy - 0.2, 0.22, hy + 0.22, L.helmet, GLOSS).rect(-0.036, hy - 0.06, 0.036, hy + 0.22, stripe, GLOSS));
  A.side((g) => g.rect(hip[0] - 0.12, hip[1] - 0.07, sh[0] + 0.12, sh[1] + 0.14, L.suit, CLOTH)
    .disc(hx - 0.01, hy, 0.22, L.helmet, GLOSS)
    .poly([at(-0.08, -0.02), at(0.24, -0.04), at(0.24, -0.17), at(-0.15, -0.17)], L.helmet, GLOSS)
    .poly([at(-0.15, -0.095), at(0.225, -0.108), at(0.215, -0.148), at(-0.17, -0.148)], stripe, GLOSS));
}

// How the rider is held, as other places for some of the joints. The first two are tricks (see poseOf in tricks.js). The others car.js blends in by itself:
// sat forward on the seat for a bend, a landing or the start line, and then with the feet off their rests, of which only the one on the inside of the bend is used.
const POSES = [
  // Superman: flat out behind the bike, holding on by the bars alone
  ({ seat: y }) => ({ hip: [-0.95, y + 0.46], mid: [-0.62, y + 0.52], sh: [-0.2, y + 0.5], head: [0.02, y + 0.62], face: [0.98, 0.05], elbow: [0.14, y + 0.4, 0.34], knee: [-1.4, y + 0.5, 0.17], foot: [-1.84, y + 0.52, 0.19], toe: [-2, y + 0.46, 0.2], shin: [1, 0] }),
  // No hands: sat up, arms out wide
  ({ hip: [x, y] }) => ({ mid: [x + 0.08, y + 0.24], sh: [x + 0.16, y + 0.5], head: [x + 0.26, y + 0.7], face: [1, 0.05], elbow: [x + 0.12, y + 0.52, 0.56], hand: [x + 0.04, y + 0.62, 0.98] }),
  (B) => B.sit || {}, (B) => ({ ...B.sit, ...B.out }),
];
// And the big tricks. He moves so far in these that he is bent at the joints (see bones.js)
export const BIG_TRICKS = [
  // Tailwhip: flying above the bars with his knees up and his feet out behind, so the bike can go round below
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.62, y + 0.74], sh: [0.02, y + 0.78], head: [0.22, y + 0.9], elbow: [0.22, y + 0.46, 0.46], knee: [-0.56, y + 0.42, 0.26], foot: [-1.02, y + 0.62, 0.22] }),
  // Heel clicker: hanging back off the bars with his legs up over them, heels together in front
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.36, y + 0.3], sh: [-0.24, y + 0.8], head: [-0.06, y + 0.96], elbow: [0.06, y + 0.5, 0.5], knee: [0.1, y + 0.6, 0.44], foot: [0.6, y + 0.72, 0.09] }),
  // Rider flip: rolled up small, holding his shins
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.34, y + 0.34], sh: [-0.02, y + 0.72], head: [0.16, y + 0.74], elbow: [0.16, y + 0.46, 0.34], hand: [0.14, y + 0.2, 0.22], knee: [0.12, y + 0.44, 0.16], foot: [-0.18, y + 0.02, 0.14] }),
  // Lazy boy: flat on his back, hands behind his head, feet up on the bars
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.42, y + 0.2], sh: [-0.94, y + 0.24], head: [-1.13, y + 0.36], elbow: [-1.02, y + 0.3, 0.52], hand: [-1.24, y + 0.3, 0.16], knee: [0.0, y + 0.52, 0.17], foot: [0.44, y + 0.36, 0.13] }),
  // Bike flip: hanging in the air like a star, arms up
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.3, y + 0.42], sh: [-0.16, y + 0.92], head: [-0.06, y + 1.12], elbow: [-0.14, y + 1.08, 0.5], hand: [-0.12, y + 1.3, 0.78], knee: [-0.14, y + 0.08, 0.38], foot: [-0.32, y - 0.28, 0.58] }),
  // Pro tricks (hold Space / PRO button + trick stick)
  // Nac-nac: hands on bars, left leg swung right across behind the right leg
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.46, y + 0.28], sh: [0.02, y + 0.52], head: [0.2, y + 0.66], elbow: [0.18, y + 0.38, 0.44], kneeL: [-0.66, y + 0.14, 0.22], footL: [-1.14, y + 0.28, 0.48], kneeR: [-0.08, y - 0.16, 0.26], footR: [-0.32, y - 0.66, 0.24] }),
  // Indian air: Superman behind the bike with legs scissored wide apart
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.68, y + 0.52], sh: [-0.06, y + 0.48], head: [0.12, y + 0.58], elbow: [0.18, y + 0.36, 0.42], kneeL: [-1.12, y + 0.78, -0.26], footL: [-1.56, y + 1.02, -0.34], kneeR: [-1.14, y + 0.24, 0.26], footR: [-1.6, y + 0.04, 0.34] }),
  // Can-can: hands on bars, both legs kicked straight out to the right side of the bike
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.38, y + 0.36], sh: [0.04, y + 0.56], head: [0.22, y + 0.7], elbow: [0.2, y + 0.42, 0.46], kneeL: [-0.26, y + 0.28, 0.44], footL: [-0.22, y + 0.4, 0.96], kneeR: [-0.42, y + 0.24, 0.6], footR: [-0.38, y + 0.38, 1.12] }),
  // Hart attack: right hand grabbing seat, legs kicked sky-high, left arm reaching up
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.52, y + 1.16], sh: [-0.22, y + 0.64], head: [-0.1, y + 0.48], elbowL: [-0.18, y + 0.94, -0.44], handL: [-0.12, y + 1.24, -0.62], elbowR: [-0.34, y + 0.36, 0.32], handR: [-0.38, y + 0.12, 0.24], kneeL: [-0.82, y + 1.56, -0.26], footL: [-1.14, y + 1.96, -0.34], kneeR: [-0.78, y + 1.54, 0.26], footR: [-1.06, y + 1.92, 0.34] }),
  // Kiss of death: steep nose-down vertical over the front bars
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.12, y + 1.16], sh: [0.22, y + 0.66], head: [0.34, y + 0.5], elbow: [0.32, y + 0.44, 0.4], knee: [-0.24, y + 1.64, 0.2], foot: [-0.32, y + 2.16, 0.2] }),
  // Tsunami: full vertical handstand on the bars with legs arched forward over the front wheel
  ({ seat: y, ...B }) => ({ ...B, hip: [0.46, y + 1.24], sh: [0.34, y + 0.64], head: [0.36, y + 0.46], elbow: [0.38, y + 0.42, 0.38], knee: [0.76, y + 1.6, 0.22], foot: [1.14, y + 1.54, 0.2] }),
  // Body varial: tucked mid-air helicopter pirouette above the bike
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.28, y + 0.36], sh: [-0.22, y + 0.96], head: [-0.16, y + 1.16], elbow: [-0.16, y + 0.72, 0.4], hand: [-0.04, y + 0.66, 0.22], knee: [-0.06, y + 0.02, 0.24], foot: [-0.34, y - 0.38, 0.22] }),
  // Seat grab: left hand on bars, right hand grabbing the back of the seat, legs trailing behind
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.66, y + 0.4], sh: [-0.08, y + 0.52], head: [0.1, y + 0.66], elbowL: [0.16, y + 0.38, -0.42], elbowR: [-0.26, y + 0.32, 0.36], handR: [-0.46, y + 0.08, 0.22], knee: [-1.04, y + 0.14, 0.24], foot: [-1.42, y - 0.14, 0.28] }),
  // Cliffhanger: boots hooked under the bars, leaning back with arms flung wide to the sky
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.38, y + 0.36], sh: [-0.62, y + 0.88], head: [-0.66, y + 1.08], elbow: [-0.58, y + 1.12, 0.52], hand: [-0.5, y + 1.38, 0.82], knee: [0.06, y + 0.52, 0.28], foot: [0.42, y + 0.18, 0.34] }),
  // Bike surf: standing tall right on top of the seat surfing the bike through the air
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.14, y + 0.94], sh: [-0.1, y + 1.54], head: [-0.02, y + 1.74], elbow: [-0.14, y + 1.48, 0.52], hand: [-0.18, y + 1.46, 0.94], kneeL: [-0.24, y + 0.5, -0.18], footL: [-0.38, y + 0.04, -0.12], kneeR: [0.04, y + 0.5, 0.18], footR: [0.14, y + 0.06, 0.12] }),
  // Cordova: hands on bars, boots tucked under bars, torso arched backward facing the sky
  ({ seat: y, ...B }) => ({ ...B, hip: [0.46, y + 1.16], sh: [0.16, y + 0.66], head: [0.02, y + 0.78], elbow: [0.28, y + 0.42, 0.36], knee: [0.68, y + 0.72, 0.28], foot: [0.44, y + 0.22, 0.28] }),
  // Rock solid: full no-handed, no-footed horizontal flight hovering above the bike
  ({ seat: y, ...B }) => ({ ...B, hip: [-0.74, y + 0.56], sh: [-0.14, y + 0.6], head: [0.06, y + 0.68], elbow: [-0.46, y + 0.62, 0.42], hand: [-0.82, y + 0.66, 0.62], knee: [-1.22, y + 0.54, 0.18], foot: [-1.74, y + 0.56, 0.2] }),
];
export const HOLDS = [true, true, false, false, false, true, true, true, false, true, true, false, 'L', false, false, true, false]; // true: both hands on bars, 'L': left hand on bar, false: no hands pinned
// Marks what fn adds as part of the front end: it turns with the bars, so it stays with the rider when the rest of the bike goes round
export function front(K, fn) { const n = K.list.length; fn(); for (const g of K.list.slice(n)) { const t = new Int8Array(g.attributes.position.count * 4); for (let i = 3; i < t.length; i += 4) t[i] = 64; g.setAttribute('aTurn0', new THREE.BufferAttribute(t, 4, true)); } return K; }
// Tells every point of the rider how far each pose moves it, and turns the way it faces. car.js blends between them on the graphics card.
function ride(K, first, rest, poses) {
  for (let k = first; k < K.list.length; k++) poses.forEach((list, p) => {
    const g = K.list[k], q = list[k - first], from = p === 3 ? poses[2][k - first] : g, n = g.attributes.position.count, by = new Float32Array(n * 3), turn = new Int8Array(n * 4); if (q.attributes.position.count !== n) return;
    for (let i = 0; i < n * 3; i++) by[i] = q.attributes.position.array[i] - from.attributes.position.array[i];
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) turn[i * 4 + a] = Math.round((q.attributes.normal.array[i * 3 + a] - from.attributes.normal.array[i * 3 + a]) * 63);
    if (p < 2) for (let i = 0, P = g.attributes.position; i < n; i++) turn[i * 4 + 3] = p ? boneAt(rest, P.getX(i), P.getY(i), P.getZ(i)) : 127;
    g.setAttribute(`aRide${p}`, new THREE.BufferAttribute(by, 3)); g.setAttribute(`aTurn${p}`, new THREE.BufferAttribute(turn, 4, true));
  });
}

// Tubes of the frame, mirrored: each is [from, to] as [x, y, z]
export const frame = (K, pairs, r = 0.022, look = BLACK, move = null) => K.add(both((s) => pairs.map(([a, b]) => tube([a[0], a[1], s * a[2]], [b[0], b[1], s * a[2]], r, r, 6))), { ...look, move });
// Upside-down factory forks with forged axle lugs, dust seals, anodised top clickers, wrap-around lower guards, radial brake caliper and CNC triple clamps
export function forks(K, S, { z = 0.126, low = CHROME, high = ALLOY, r = 0.034, split = 0.43, guard = null, brake = null, yoke = BLACK, clamp: cl = null, cap = null } = {}) {
  const ax = S.wheels[0].x, ay = S.wheels[0].r, [ux, uy] = S.axis, L = Math.hypot(S.head[0] - ax, S.head[1] - ay), at = (k, o = 0) => [ax + ux * L * k + uy * o, ay + uy * L * k - ux * o], tilt = Math.atan2(-ux, uy), go = MOVE.front(ux, uy);
  const leg = (a, b, ra, rb = ra) => both((s) => tube([...at(a), s * z], [...at(b), s * z], ra, rb, 12));
  K.add(leg(0.04, split + 0.18, r * 0.72), { ...low, move: go })
    .add([leg(split, 1.045, r * 1.1), leg(split - 0.012, split + 0.022, r * 1.24)], high)
    .dark(leg(split - 0.026, split - 0.01, r * 1.18), { rough: 0.75 })
    .add(leg(1.045, 1.064, r * 0.96, r * 0.86), cap || cl || high)
    .add(both((s) => box(0.072, 0.135, 0.06, 0.018, ...at(0.032, -0.004), s * z, tilt)), { ...yoke, move: go });
  if (guard !== null) {
    const gg = both((s) => new THREE.CylinderGeometry(r * 1.5, r * 1.34, L * (split - 0.02), fewer(11, 6), 1, true, -0.15, Math.PI * 1.22).rotateZ(tilt).translate(...at(split / 2 + 0.03, 0.01), s * z));
    guard === 'carbon' ? K.carbon(gg, { crease: SOFT, move: go }) : K.tint(gg, guard, { rough: 0.4, crease: SOFT, move: go });
  }
  if (brake) K.add(box(0.072, 0.125, 0.05, 0.014, ...at(0.14, -0.066), -(z - 0.044), tilt), { ...brake, move: go }).dark(sweep([[...at(0.2, -0.074), -(z - 0.03)], [...at(0.46, -0.066), -(z + 0.014)], [...at(0.76, -0.04), -(z - 0.018)]], 0.007, 10, 5), { rough: 0.55, move: MOVE.stretch(go, at(0.2), at(0.76)) });
  K.add([box(0.104, 0.04, z * 2 + 0.096, 0.014, ...at(0.995, 0.004), 0, tilt), box(0.104, 0.044, z * 2 + 0.096, 0.014, ...at(0.74, 0.004), 0, tilt)], cl || yoke).add(tube([...at(0.71), 0], [...at(1.025), 0], 0.03, 0.03, 8), yoke);
  return { at, tilt, L, go };
}
