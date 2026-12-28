import { MOVE, TAU, ball, both, box, coil, cone, cyl, fin, lathe, lerp, loft, mirror, plate, range, ring, soften, spike, studs, sweep, tube } from './kit.js';
import { shell, topGlass } from './body.js';
import { CARBON, CHROME, COAT, GLASS, GOLD, LED, PLASTIC, RAW, RUBBER } from './art.js';
import { BIKE_STYLES } from './bikes.js';
import { MX_STYLES } from './mx.js';
import { apron, arch, arches, armour, blower, bumper, cabin, diffuser, foil, guard, hook, lamps, lens, lightbar, louvres, mirrors, pipes, rig, skirt, along, splitter, wing } from './parts.js';

// The twelve cars, each built in code from the look chosen for it: a real rally car, a show car,
// a monster truck. After them come the two motorbikes, which are built in bikes.js. Each still has one big idea you can spot from the race camera: mandibles,
// a stinger, a rising chart, a light bar.
//   body   the shape (see body.js)     art    paint and glass     build  everything bolted on
//   tyre   wheel type (see wheels.js)  rim    wheel colour
//   flop   colour the paint shifts to at an angle
//   mix    how far it shifts, wear and dirt, strength of the lights, gloss
//   base   height the side paintwork starts from, for trucks that stand tall
//   wheelie  how far the nose lifts on turbo      shake  how much it trembles at rest
//   glow   light thrown on the road underneath
//   wheels: front axle, then back axle. bare: no wheel well behind it
// The order matters: OWNER in sim.js, MASS in crash.js and ENGINES in synth.js use the same one.
const car = (o) => {
  const H = shell(o.body);
  return { tyre: 'mesh', mix: [0.12, 0, 1.25, 0.9], ...o, H, wheels: H.wheels.map((q) => ({ x: q.x, r: q.r, w: q.w, z: q.z ?? H.side(q.x, q.r + q.ra - 0.02) - 0.17 * q.w + (q.out || 0) })) };
};
const CREAM = 0xf0e8d2, INK = 0x101116, COAL = 0x16171b, CARB = 0x131418, RED = 0xdc1a14;
// Front lamps as slim strips of light, and a full-width grille, drawn on the nose.
const blade = (g, s, z0, y0, z1, y1, t = 0.05, c = 0xeef6ff) => g.poly([[s * z0, y0], [s * z1, y1], [s * z1, y1 + t], [s * z0, y0 + t * 0.7]], c, LED);

export const STYLES = [
  car({ // a works rally car
    name: 'Trax', color: 0xf4f2ec, flop: 0x9ab4d8, tyre: 'rally', rim: 0xc8982c, wheelie: 0.07, shake: 0.5,
    body: {
      lift: 0.1, glass: { screen: [0.17, 0.85], back: [-2.02, -1.6], side: [[-0.62, 0.7], [-1.5, -0.72]] }, dish: [[1.0, 0], [0.5, 0.035], [-0.5, 0.035], [-0.85, 0]],
      profile: [[0, 0.9], [0.22, 0.975], [0.5, 1], [0.74, 1.0], [0.88, 0.975], [1, 0.935]],
      wheels: [{ x: 1.38, r: 0.46, ra: 0.53, flare: 0.1, haunch: 0.07, w: 1.2, out: 0.05 }, { x: -1.3, r: 0.46, ra: 0.53, flare: 0.11, haunch: 0.06, w: 1.25, out: 0.05 }],
      W: [[2.2, 0.78], [2.1, 0.9], [1.8, 0.97], [1.4, 1.0], [0.4, 0.95], [-0.6, 0.95], [-1.35, 1.02], [-1.95, 0.97], [-2.15, 0.88]], S: [[2.2, 0.36], [1.9, 0.26], [0, 0.24], [-1.8, 0.28], [-2.15, 0.4]],
      B: [[2.2, 0.74], [2.05, 0.82], [1.4, 0.9], [0.4, 0.94], [-1.35, 0.99], [-2.15, 0.97]], D: [[2.2, 0.77], [2.05, 0.87], [1.4, 0.97], [0.8, 1.0], [-0.5, 1.03], [-2, 1.07], [-2.15, 1.0]],
      Cb: [[2.2, 0.66], [1.4, 0.76], [0.85, 0.83], [-0.4, 0.86], [-1.6, 0.84], [-2.15, 0.76]], Cr: [[2.2, 0.4], [1.4, 0.46], [0.85, 0.74], [0.25, 0.64], [-0.6, 0.64], [-1.5, 0.64], [-1.95, 0.62], [-2.15, 0.6]],
      R: [[2.2, 0.79], [2.05, 0.89], [1.4, 1.0], [0.88, 1.04], [0.2, 1.42], [-0.2, 1.47], [-1.2, 1.46], [-1.62, 1.4], [-2.05, 1.12], [-2.15, 1.02]],
    },
    art(A, H) {
      const blue = 0x1436b4, red = 0xd81c10;
      // Shards of blue and red raking back from the nose, a blue-edged roof
      A.top((g) => g.both((s) => g.poly([[2.3, s * 0.14], [2.3, s * 0.42], [0.86, s * 0.95], [0.86, s * 0.48]], blue).poly([[2.04, s * 0.03], [2.04, s * 0.1], [0.86, s * 0.4], [0.86, s * 0.18]], red)
        .poly([[0.3, s * 0.44], [0.3, s * 0.76], [-1.76, s * 0.76], [-1.76, s * 0.44]], blue).poly([[-1.16, s * 0.46], [-1.72, 0], [-3, 0], [-3, s * 0.46]], blue).poly([[-0.96, s * 0.46], [-1.52, 0], [-1.64, 0], [-1.08, s * 0.46]], red)));
      A.side((g) => g.poly([[-0.56, 0.46], [-1.26, 1.34], [-3, 1.34], [-3, 0.46]], blue).poly([[-0.24, 0.46], [-0.94, 1.34], [-1.16, 1.34], [-0.46, 0.46]], red)
        .poly([[2.3, 0.6], [2.3, 0.98], [0.86, 0.46], [1.52, 0.46]], blue).poly([[2.3, 1.04], [2.3, 1.12], [0.94, 0.64], [1.1, 0.58]], red).rect(-3, 0, 3, 0.46, COAL, PLASTIC));
      A.glaze(H).shuts(H, [[0.74, 0.04], [-0.66, 0.02]], [0.92, 2.1, 0.72, 0.62]);
      // Vents in the bonnet and behind the front wheels, a roof hatch, door handles, a filler cap
      A.top((g) => g.both((s) => g.vents(1.22, 1.72, s * 0.26, s * 0.46, 5, -0.05).seam([-1.6, s * 0.58], [-2.02, s * 0.54])).dots([[2.02, 0.5], [2.02, -0.5], [0.98, 0.62], [0.98, -0.62]], 0.022))
        .side((g) => g.number('1', 0.14, 0.86, 0.27, blue, 0xffffff).vents(0.82, 1.0, 0.6, 0.84, 3, -0.04).rect(-0.52, 0.985, -0.34, 1.02, 0x08080a, PLASTIC, 0.12).rect(-0.5, 0.995, -0.36, 1.012, 0xbfc3c8, CHROME, 0.75).hoop(-1.08, 1.04, 0.055, 0.014, 0x08080a, RUBBER, 0.1).disc(-1.08, 1.04, 0.04, 0xb4b8be, CHROME, 0.6));
      // Nose: a wide mouth with a lower intake, and a slim blade of light each side. Tail: lamps in a black band, and a plate
      A.front((g) => g.rect(-0.7, 0.54, 0.7, 0.72, 0x060607, PLASTIC).mesh(-0.68, 0.55, 0.68, 0.71, 0.05, 0.012, 0x2c2e33).rect(-0.5, 0.47, 0.5, 0.51, 0x040405, RUBBER, 0.05).both((s) => blade(g, s, 0.34, 0.76, 0.84, 0.8, 0.06).disc(s * 0.84, 0.6, 0.075, 0x050506, RUBBER, 0.1).disc(s * 0.84, 0.6, 0.05, 0xfff2d0, LED, 0.4)))
        .rear((g) => g.rect(-0.86, 0.8, 0.86, 1.04, 0x060607, PLASTIC, 0.3).both((s) => g.rect(s * 0.46, 0.84, s * 0.8, 1.0, 0xff1808, LED, 0.55).rect(s * 0.5, 0.9, s * 0.76, 0.94, 0xff9a80, LED, 0.7)).rect(-0.3, 0.84, 0.3, 1.0, 0xf2f0e6, COAT, 0.5).text('TRX 1', 0, 0.92, 0.15, 0x0c0c10).seam([-0.9, 1.08], [0.9, 1.08]));
    },
    build(K, H, G) {
      const blue = 0x1436b4, [f] = H.wheels;
      cabin(K, H, { a: -0.4, b: 0.83, cage: 0xe8eaee, suit: 0x101a4a });
      K.carbon(H.arches.map((q) => arch(H, q, 0.07, 0.13)), { crease: 0.9 }).dark(skirt(H, -0.66, 0.74, 0.05, 0.4, 0.08)); splitter(K, H, { reach: 0.13, back: 0.4, y: 0.4, stays: 0, canards: 1 });
      // Four rally lamps in a black cowl on the leading edge of the bonnet
      K.dark(box(0.36, 0.2, 1.46, 0.08, 1.98, 1.1, 0), { rough: 0.45 }); lamps(K, [[2.15, 1.115, 0.2], [2.15, 1.115, -0.2], [2.15, 1.115, 0.55], [2.15, 1.115, -0.55]], 0.15, 0.13, 1, G);
      // Roof scoop, a wing, mud flaps, a wiper and two aerials
      K.tint(box(0.56, 0.11, 0.5, 0.05, -0.08, H.R(-0.08) + 0.04, 0), blue, { rough: 0.25 }).dark(box(0.03, 0.07, 0.42, 0.01, 0.205, H.R(-0.08) + 0.045, 0));
      wing(K, { x: -1.9, y: 1.86, w: 1.02, chord: 0.5, foot: 1.2, zs: 0.56, c: 0x121317, end: blue, sweep: 0.06 });
      K.tint(both((s) => H.wheels.map((q) => box(0.03, 0.36, 0.34, 0.01, q.x - q.ra - 0.02, 0.36, s * (H.side(q.x - q.ra, 0.6) - 0.1)))), RED, { rough: 0.5 });
      K.dark([tube([0.84, H.R(0.84) + 0.016, -0.06], [0.56, H.R(0.56) + 0.016, 0.44], 0.009, 0.009, 5), tube([-1.3, H.R(-1.3), 0.3], [-1.44, H.R(-1.3) + 0.56, 0.3], 0.01, 0.006, 5), tube([-1.3, H.R(-1.3), -0.3], [-1.4, H.R(-1.3) + 0.4, -0.3], 0.01, 0.006, 5)]);
      K.tint(mirrors(H, 0.62), blue, { rough: 0.25 }).tint(hook(2.32, 0.5, 0.36), RED); pipes(K, [[-2.2, 0.5, 0.34]], 0.1);
    },
  }),
  car({ // a blown drag coupe
    name: 'Mustwang', color: 0xa40a0e, finish: [0.3, 0.5, 0], flake: 0.07, flop: 0xff5a30, tyre: 'drag', rim: 0xd8d6d0, wheelie: 0.26, shake: 1.6, mix: [0.2, 0, 1.25, 1],
    body: {
      lift: 0.08, bulge: 0.1, glass: { screen: [0.1, 0.76], back: [-1.6, -0.92], side: [[-1.3, 0.55]] }, dish: [[1.0, 0], [0.5, 0.045], [-0.5, 0.05], [-0.9, 0]],
      profile: [[0, 0.9], [0.3, 0.97], [0.6, 1], [0.72, 1.0], [0.87, 0.95], [1, 0.895]],
      wheels: [{ x: 1.5, r: 0.43, ra: 0.5, flare: 0.05, haunch: 0.05, w: 1.25, out: 0.05 }, { x: -1.42, r: 0.5, ra: 0.57, flare: 0.1, haunch: 0.13, w: 1.8, out: 0.09 }],
      W: [[2.52, 0.8], [2.46, 0.91], [2.2, 0.975], [1.5, 1.0], [0.4, 0.955], [-0.6, 0.965], [-1.42, 1.02], [-2.2, 0.975], [-2.42, 0.91], [-2.48, 0.85]], S: [[2.52, 0.34], [2.25, 0.2], [0, 0.19], [-2, 0.22], [-2.48, 0.34]],
      B: [[2.52, 0.7], [2.38, 0.79], [1.5, 0.85], [0.4, 0.87], [-0.6, 0.9], [-1.42, 0.94], [-2.2, 0.94], [-2.48, 0.89]], D: [[2.52, 0.72], [2.36, 0.83], [1.5, 0.92], [0.7, 0.955], [-0.5, 0.97], [-1.5, 1.0], [-2.2, 0.99], [-2.48, 0.92]],
      Cb: [[2.52, 0.6], [1.5, 0.72], [0.7, 0.8], [-0.4, 0.84], [-1.4, 0.8], [-2.2, 0.72], [-2.48, 0.68]], Cr: [[2.52, 0.4], [1.5, 0.46], [0.74, 0.7], [0.05, 0.6], [-0.8, 0.57], [-1.6, 0.58], [-2.2, 0.5], [-2.48, 0.42]],
      R: [[2.52, 0.74], [2.36, 0.855], [1.5, 0.955], [0.78, 0.99], [0.12, 1.26], [-0.35, 1.32], [-0.9, 1.28], [-1.72, 1.03], [-2.2, 1.0], [-2.48, 0.93]],
    },
    art(A, H) {
      const red = 0xa40a0e;
      // Twin cream stripes, nose to tail, over a carbon tail
      A.top((g) => g.rect(-3, -1.5, -2.0, 1.5, CARB, CARBON).both((s) => g.rect(-3, s * 0.07, 3, s * 0.4, CREAM).vents(1.04, 1.44, s * 0.62, s * 0.8, 4, -0.04)).dots([[2.3, 0.56], [2.3, -0.56], [0.96, 0.66], [0.96, -0.66]], 0.024))
        .glaze(H).shuts(H, [[-0.62, -0.05], [0.72, 0.05]], [0.84, 2.38, 0.74, 0.62]);
      // A number on the door, a scoop ahead of the back wheel, a door handle and the filler
      A.side((g) => g.rect(-3, 0, 3, 0.38, COAL, PLASTIC).number('8', 0.02, 0.7, 0.26, CREAM, red).poly([[-0.7, 0.5], [-0.7, 0.8], [-0.86, 0.74], [-0.86, 0.54]], 0x040405, RUBBER, 0.02).rect(-0.5, 0.875, -0.32, 0.91, 0x08080a, PLASTIC, 0.12).rect(-0.48, 0.884, -0.34, 0.902, 0xc4c8cc, CHROME, 0.8).hoop(-1.9, 0.86, 0.06, 0.016, 0xb4b8be, CHROME, 0.7).disc(-1.9, 0.86, 0.048, 0x8a8d92, RAW, 0.55))
        // Its own face: one slim blade of light a side, in a wide black mouth with a second intake under it
        .front((g) => g.both((s) => g.rect(s * 0.07, 0.76, s * 0.4, 2, CREAM)).poly([[-0.8, 0.74], [0.8, 0.74], [0.72, 0.53], [-0.72, 0.53]], 0x050506, PLASTIC, 0.12).mesh(-0.72, 0.54, 0.72, 0.655, 0.06, 0.012, 0x2a2c31).rect(-0.56, 0.455, 0.56, 0.5, 0x040405, RUBBER, 0.05))
        // Tail: three red bars a side in a black panel, and a plate
        .rear((g) => g.both((s) => g.rect(s * 0.07, 0, s * 0.4, 2, CREAM)).rect(-0.9, 0.7, 0.9, 0.94, 0x060607, PLASTIC, 0.25).both((s) => { for (let k = 0; k < 3; k++) g.rect(s * (0.46 + k * 0.14), 0.74, s * (0.56 + k * 0.14), 0.9, 0xff1408, LED, 0.6); }).rect(-0.28, 0.74, 0.28, 0.9, 0xf2f0e6, COAT, 0.5).text('MW 8', 0, 0.82, 0.15, 0x0c0c10));
    },
    build(K, H, G) {
      const red = 0xa40a0e;
      cabin(K, H, { a: -0.62, b: 0.74, cage: 0x30323a, helmet: 0xa40a0e, suit: 0x15161a, seat: 0x1c1a18, lean: 0.26 });
      K.carbon(H.arches.map((q) => arch(H, q, 0.1, 0.16)), { crease: 0.9 }).dark(louvres(H, 1.5, 4, 0.24, 0.11));
      blower(K, 1.3, 0.92, { scoop: 0xc8120a, size: 0.9, pipes: 0 });
      splitter(K, H, { reach: 0.2, back: 0.5, y: 0.2, stays: 0.5, canards: 1 }); K.carbon(skirt(H, -0.78, 0.9, 0.09, 0.2)); diffuser(K, H, { y: 0.26, w: 0.72 });
      K.tint(mirrors(H, 0.5), red, { rough: 0.25 }).tint(hook(2.64, 0.4, 0.3), RED);
      // The blades of light, each under its own lens
      K.lamp(both((s) => box(0.03, 0.04, 0.56, 0.01, 2.585, 0.7, s * 0.44, 0, s * -0.11)), { c: 0xeef6ff }); G.pane(both((s) => box(0.03, 0.075, 0.62, 0.012, 2.6, 0.7, s * 0.44, 0, s * -0.11)), 0x1c2026, 0.06);
      // Three pipes out of each sill, blued at the tips
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const x = -0.48 - k * 0.14, tip = [x - 0.14, 0.24, s * 1.17]; K.steel(tube([x, 0.3, s * 0.86], tip, 0.052, 0.058, 10)).blued(tube([x - 0.1, 0.257, s * 1.08], tip, 0.062, 0.064, 10)).dark(ball(0.05, ...tip, 1, 1, 1, 8)); if (k === 1) K.flame(tip, [-0.5, 0.2, s], 0.11, 0.8); }
      // Slats over the back window, and a ducktail in the tail's carbon and stripes
      K.dark(range(5, (k) => { const x = -1.02 - k * 0.125; return box(0.16, 0.022, 2 * H.Cr(x) - 0.08, 0.006, x, H.R(x) + 0.035, 0, -0.5); }), { rough: 0.35 });
      K.paint(foil(range(9, (i) => { const u = (i / 8) * 2 - 1; return { z: u * 0.93, x: -2.0 - 0.1 * u * u, y: H.R(-2.05) + 0.02 - 0.05 * u * u, chord: 0.56, tilt: -0.46 }; }), { thick: 0.16, camber: 0.1 }), { crease: 0.7 });
      // A wiper, and a parachute pack between the tail lamps for stopping
      K.dark([tube([0.74, H.R(0.74) + 0.016, -0.1], [0.5, H.R(0.5) + 0.016, 0.4], 0.009, 0.009, 5), box(0.14, 0.2, 0.3, 0.05, -2.58, 0.6, 0)], { rough: 0.6 }).tint(box(0.02, 0.05, 0.1, 0.01, -2.66, 0.6, 0), RED);
    },
  }),
  car({ // a coachbuilt show car with a watch for an engine
    name: 'Le Mental', color: 0x0a2494, finish: [0.28, 0.55, 0], flake: 0.06, flop: 0x2a90ff, tyre: 'wire', rim: 0xd4a53c, wheelie: 0.03, shake: 0.4, mix: [0.22, 0, 1.25, 1], tint: [0x0a1420, 0.3],
    body: {
      lift: 0.03, bulge: 0.08, glass: { screen: [-0.62, 1.2], back: [-1.86, -0.9], side: [[-0.55, 1.05]], pillar: 0.03, low: 0.025, top: 0.02 },
      wheels: [{ x: 1.6, r: 0.4, ra: 0.435, flare: 0.03, haunch: 0.3, w: 0.95, out: 0.01 }, { x: -1.5, r: 0.43, ra: 0.465, flare: 0.05, haunch: 0.3, w: 1.15, out: 0.01 }],
      W: [[2.7, 0.62], [2.58, 0.86], [2.2, 0.99], [1.6, 1.03], [0.5, 0.93], [-0.5, 0.97], [-1.5, 1.05], [-2.4, 1.0], [-2.7, 0.88]], S: [[2.7, 0.2], [2.4, 0.13], [0, 0.13], [-2.2, 0.16], [-2.7, 0.36]],
      B: [[2.7, 0.32], [2.3, 0.42], [1.6, 0.54], [0.4, 0.5], [-0.6, 0.55], [-1.5, 0.6], [-2.7, 0.62]], D: [[2.7, 0.35], [2.3, 0.48], [1.6, 0.66], [0.5, 0.56], [-0.6, 0.62], [-1.5, 0.75], [-2.7, 0.66]],
      Cb: [[2.7, 0.4], [1.6, 0.46], [1.0, 0.56], [0.3, 0.62], [-0.6, 0.56], [-1.5, 0.46], [-2.7, 0.28]], Cr: [[2.7, 0.2], [1.6, 0.26], [1.0, 0.36], [0.3, 0.4], [-0.6, 0.36], [-1.5, 0.3], [-2.7, 0.1]],
      R: [[2.7, 0.37], [2.2, 0.48], [1.5, 0.6], [1.2, 0.67], [0.6, 0.99], [0.15, 1.08], [-0.4, 1.04], [-1.4, 0.86], [-2.7, 0.7]],
    },
    art(A, H) {
      const or = 0xec6408, gold = 0xd9ab45;
      // Gold round the dome and the window on the movement, an orange pinstripe nose to tail, and a line of light on each wing
      A.glaze(H, { c: gold, m: GOLD }).top((g) => g.rect(1.22, -0.03, 3, 0.03, or).rect(-3, -0.03, -1.88, 0.03, or).both((s) => g.line([[2.5, s * 0.5], [2.34, s * 0.7], [1.98, s * 0.86]], 0.075, 0x05060a, RUBBER, 0.2).line([[2.5, s * 0.5], [2.34, s * 0.7], [1.98, s * 0.86]], 0.04, 0xfff3d6, LED, 0.4).seam([1.26, s * 0.42], [2.5, s * 0.34])).disc(2.52, 0, 0.06, gold, GOLD, 0.8));
      A.shuts(H, [[-0.5, 0.0], [0.98, -0.1]]);
      A.side((g) => g.rect(-3, 0, 3, 0.2, COAL, PLASTIC).blob([[-0.46, 0.5], [-0.9, 0.62], [-1.24, 0.5], [-0.9, 0.36]], 0x030305, RUBBER, 48, 0.02).text('24', 0.34, 0.4, 0.2, gold).rect(-0.42, 0.5, -0.28, 0.524, gold, GOLD, 0.8))
        .front((g) => g.rect(-0.03, 0, 0.03, 2, or).rect(-0.6, 0.17, 0.6, 0.27, 0x050506, RUBBER, 0.05)).rear((g) => g.rect(-0.96, 0.36, 0.96, 0.58, 0x060607, PLASTIC, 0.25).mesh(-0.34, 0.38, 0.34, 0.46, 0.05, 0.01, 0x2a2c31).both((s) => g.rect(s * 0.4, 0.49, s * 0.92, 0.54, 0xff1a10, LED, 0.6)));
    },
    build(K, H, G) {
      const or = 0xec6408, gold = { c: 0xd6a53c, rough: 0.22, metal: 0.95 }, cream = 0xeadfc8;
      cabin(K, H, { a: -0.34, b: 1.14, z: 0.215, seat: 0xe2d6bc, belt: 0xb07a2c, trim: 0x24160c, helmet: cream, suit: 0x0a1a5a, lean: 0.34 });
      // A slim fin of clear orange from the dome to the wing, which hangs between two gold blades
      G.pane(fin([[-0.34, 1.1], [-1.2, 1.17], [-2.2, 1.27], [-2.52, 1.25], [-2.56, 0.74], [-1.4, 0.9], [-0.62, 1.07]], 0.03, 0, 0.008), or, 0.78);
      wing(K, { x: -2.2, y: 1.26, w: 1.1, chord: 0.42, tilt: -0.1, foot: 0.72, zs: 0.5, c: cream, second: false, plates: false, strut: gold, sweep: 0.18, droop: 0.07, look: { rough: 0.18 } });
      K.gold([apron(H, 2.8, 2.05, 0.04, 0.16, 0.025), ...skirt(H, -0.9, 1.04, 0.0, 0.15, 0.025), ...both((s) => ball(0.05, -2.56, 1.2, s * 1.1, 1.6, 0.5, 0.5, 10))]).tint(mirrors(H, 0.9, 0.14), 0x0a2494, { rough: 0.25 });
      G.pane(lens(H, 1.92, 2.56, 0.335, 0.575, 0.012), 0x1c2026, 0.06);
      // The movement, under its own window: brass wheels that turn, gold bridges, ruby jewels, blued screws
      const bay = (x) => H.edge(x) - 0.1;
      K.iron(box(1.02, 0.03, 0.52, 0.008, -1.38, bay(-1.38) - 0.03, 0), { c: 0x15120e });
      for (const [x, z, r, n] of [[-1.14, 0.1, 0.19, 16], [-1.46, -0.09, 0.15, 12], [-1.7, 0.1, 0.1, 9], [-1.3, -0.17, 0.07, 7]]) {
        const y = bay(x); K.brass([cyl(r, 0.022, x, y, z, 'y', 20), ...range(n, (k) => box(0.05, 0.022, 0.04, 0.004, r, 0, 0).rotateY((k / n) * TAU).translate(x, y, z)), ...range(4, (k) => box(r * 1.5, 0.03, 0.03, 0.004, 0, 0.004, 0).rotateY((k / 4) * Math.PI).translate(x, y, z))], { move: MOVE.spinY(x, y, z) }).gold(cyl(r * 0.26, 0.05, x, y, z, 'y', 10)).tint(ball(0.022, x, y + 0.03, z, 1, 0.6, 1, 8), 0xd0102c, { rough: 0.1 });
      }
      K.gold([box(0.5, 0.016, 0.07, 0.004, -1.3, bay(-1.3) + 0.03, 0.02, 0, 0.5), box(0.36, 0.016, 0.06, 0.004, -1.6, bay(-1.6) + 0.03, 0, 0, -0.6)]).blued(studs([[-1.1, bay(-1.1) + 0.04, -0.1], [-1.5, bay(-1.5) + 0.04, 0.14], [-1.74, bay(-1.74) + 0.04, -0.06]], 0.02));
      // Twin jets, blue when lit
      for (const z of [0.2, -0.2]) K.gold(cyl(0.12, 0.22, -2.76, 0.5, z, 'x', 18)).dark(cyl(0.095, 0.02, -2.871, 0.5, z, 'x', 16)).flame([-2.87, 0.5, z], [-1, 0.1, 0], 0.16, 1.7, true); K.heat(both((s) => ring(0.1, 0.02, -2.87, 0.5, s * 0.2, 'x', 18, 6)), 0x59b8ff);
    },
  }),
  car({ // a stag beetle: a shell that shifts from wine to green, and mandibles
    name: 'Stag', color: 0x7c0c28, finish: [0.22, 0.72, 0], flake: 0.04, flop: 0x18e078, tyre: 'petal', rim: 0xb47c36, wheelie: 0.16, shake: 0.9, mix: [0.55, 0, 1.25, 1], tint: [0x1c0e06, 0.6],
    body: {
      lift: 0.16, bulge: 0.14, glass: { screen: [-0.9, 1.12], side: [[-0.86, 1.0]], pillar: 0.03, low: 0.03, top: 0.02 }, wheels: [{ x: 1.32, r: 0.5, z: 1.0, w: 1.25 }, { x: -1.3, r: 0.56, z: 1.03, w: 1.5 }],
      W: [[2.0, 0.34], [1.8, 0.52], [1.3, 0.68], [0.4, 0.78], [-0.6, 0.8], [-1.4, 0.7], [-1.95, 0.5], [-2.1, 0.36]], S: [[2.0, 0.5], [1.6, 0.36], [0, 0.3], [-1.6, 0.38], [-2.1, 0.56]],
      B: [[2.0, 0.66], [1.4, 0.8], [0.5, 0.9], [-0.6, 0.94], [-1.5, 0.9], [-2.1, 0.74]], D: [[2.0, 0.7], [1.4, 0.88], [0.5, 1.0], [-0.6, 1.04], [-1.5, 0.98], [-2.1, 0.78]],
      Cb: [[2.0, 0.2], [1.4, 0.44], [0.6, 0.62], [-0.4, 0.66], [-1.2, 0.56], [-2.1, 0.2]], Cr: [[2.0, 0.1], [1.4, 0.26], [0.8, 0.46], [0.1, 0.5], [-0.6, 0.46], [-1.2, 0.34], [-2.1, 0.1]],
      R: [[2.0, 0.74], [1.5, 0.96], [1.0, 1.14], [0.4, 1.4], [0, 1.47], [-0.5, 1.45], [-1.1, 1.3], [-1.7, 1.06], [-2.1, 0.82]],
    },
    art(A, H) {
      const bz = 0xb47c36;
      // Bronze round the dome, a seam down the nose with grooves fanning from it, and slim lamps
      A.glaze(H, { c: bz, m: GOLD }).top((g) => g.rect(-0.9, -0.5, -2.0, 0.5, 0x0b0907, PLASTIC).seam([2.0, 0], [1.14, 0]).both((s) => { for (let k = 1; k < 4; k++) g.groove([[1.9, s * k * 0.05], [1.5, s * k * 0.12], [1.16, s * (0.12 + k * 0.13)]], 0.05, 0.28); g.line([[1.97, s * 0.12], [1.84, s * 0.36]], 0.085, 0x050506, RUBBER, 0.2).line([[1.97, s * 0.12], [1.84, s * 0.36]], 0.05, 0xeaf6ff, LED, 0.4); }));
      A.side((g) => g.rect(-3, 0, 3, 0.52, COAL, PLASTIC).text('13', 0.2, 0.8, 0.2, CREAM).groove([[1.6, 0.86], [0.4, 0.98], [-1.0, 1.0], [-1.9, 0.86]], 0.05, 0.3)).rear((g) => g.both((s) => g.disc(s * 0.2, 0.9, 0.085, 0x050506, RUBBER, 0.15).disc(s * 0.2, 0.9, 0.06, 0xff1408, LED, 0.5)));
    },
    build(K, H, G) {
      const horn = { c: 0x1c0c10, rough: 0.16, metal: 0.72, crease: 0.9 }, [f, b] = H.wheels;
      cabin(K, H, { a: -0.5, b: 1.04, drive: 0, seat: 0x3a2414, trim: 0x140c08, helmet: 0xb47c36, suit: 0x16110e, lean: 0.3 });
      // Mandibles, flat like antlers, forked at the tip and toothed inside: they close on turbo
      for (const s of [1, -1]) {
        const flat = (g) => g.scale(1, 0.58, 1).translate(0, 0.6, 0);
        K.add([flat(sweep([[1.6, 0, s * 0.26], [2.05, 0, s * 0.66], [2.55, 0, s * 0.88], [3.0, 0, s * 0.74], [3.3, 0, s * 0.3]], (t) => 0.2 * (1 - t) ** 0.65 + 0.014, 28, 12)), flat(sweep([[2.86, 0, s * 0.82], [3.1, 0, s * 1.02], [3.36, 0, s * 1.0]], [0.085, 0.008], 8, 10)),
          ...[[2.3, 0.74, 2.42, 0.46, 0.075], [2.6, 0.76, 2.7, 0.5, 0.07], [2.88, 0.66, 2.92, 0.44, 0.06], [3.08, 0.5, 3.06, 0.34, 0.045]].map(([x, z, x1, z1, r]) => flat(spike([x, 0, s * z], [x1, 0, s * z1], r, 8)))], { ...horn, move: MOVE.hinge(1.66, s * 0.3, s * -0.18) });
        K.bronze([ring(0.19, 0.04, 1.66, 0.6, s * 0.3, 'x', 16, 6).scale(1, 0.7, 1).translate(0, 0.18, 0)]);
        // Feelers that whip about
        K.add(sweep([[1.86, 0.86, s * 0.16], [2.0, 1.2, s * 0.34], [1.8, 1.56, s * 0.56], [1.4, 1.74, s * 0.74]], [0.018, 0.008], 14, 5), { ...horn, move: MOVE.sway((v) => Math.max(0, v.y - 0.9) * 0.5, s) }).add(ball(0.03, 1.4, 1.74, s * 0.74, 1.6, 1, 1, 8), { ...horn, move: MOVE.sway(() => 0.42, s) });
      }
      // Bronze wishbones and springs out to the wheels, and a guard over each
      K.bronze(both((s) => [tube([f.x + 0.22, 0.62, s * 0.5], [f.x, f.r + 0.04, s * 0.82], 0.04), tube([f.x - 0.3, 0.62, s * 0.56], [f.x, f.r + 0.04, s * 0.82], 0.04), tube([f.x - 0.04, 0.9, s * 0.56], [f.x, f.r + 0.2, s * 0.8], 0.035),
        tube([b.x + 0.42, 0.66, s * 0.6], [b.x, b.r, s * 0.84], 0.05), tube([b.x - 0.3, 0.66, s * 0.5], [b.x, b.r, s * 0.84], 0.05), coil([f.x - 0.02, f.r + 0.1, s * 0.78], [f.x - 0.06, 1.02, s * 0.56], 0.07, 5, 0.018), coil([b.x + 0.1, b.r + 0.1, s * 0.8], [b.x + 0.2, 1.1, s * 0.6], 0.075, 5, 0.02)]));
      K.paint(both((s) => [guard(f.x, f.r, f.r + 0.07, 0.55, 2.45, 0.42, s * f.z, 0.05), guard(b.x, b.r, b.r + 0.07, 0.3, 2.7, 0.5, s * b.z, 0.05)]), { crease: 0.9 });
      // Wing cases, raised over a bronze engine: they swing right out on turbo
      K.bronze(both((s) => range(4, (k) => { const x = -1.02 - k * 0.22; return cone(0.05, 0.085, 0.18, x, H.R(x) + 0.06, s * 0.15, 'y', 12); }))).heat(both((s) => range(4, (k) => { const x = -1.02 - k * 0.22; return cyl(0.06, 0.012, x, H.R(x) + 0.152, s * 0.15, 'y', 10); })), 0xff6a1a);
      armour(H, -1.94, -0.78, 0.6, 1, 0.1, 12, 9).forEach((g, i) => { const s = i ? -1 : 1, px = -0.78, py = H.R(-0.78), pz = s * 0.3; K.paint(g.translate(-px, -py, -pz).rotateZ(-0.17).rotateY(s * 0.13).translate(px, py, pz), { crease: 0.9, move: MOVE.hinge(px, pz, s * -0.42, 0.24) }); });
      // Exhausts sweep up behind
      for (const s of [1, -1]) { K.bronze(sweep([[-1.7, 0.66, s * 0.3], [-2.08, 0.64, s * 0.4], [-2.32, 0.86, s * 0.44], [-2.44, 1.16, s * 0.46]], [0.07, 0.1], 12, 12)).dark(cyl(0.08, 0.02, 0, 0, 0, 'y', 12).rotateZ(0.35).translate(-2.45, 1.175, s * 0.46)); K.flame([-2.44, 1.16, s * 0.46], [-0.75, 0.65, 0], 0.12, 1.0); }
    },
  }),
  car({ // a faceted desert buggy with claws and a sting
    name: 'Scorpion', color: 0xf0b000, finish: [0.3, 0.3, 0], flake: 0.05, flop: 0xffe040, tyre: 'buggy', rim: 0xf0b000, wheelie: 0.22, shake: 1,
    body: {
      hard: true, bulge: 0.03, lift: 0.08, wheels: [{ x: 1.46, r: 0.4, z: 0.98, w: 1.25 }, { x: -1.2, r: 0.66, z: 1.04, w: 2.2 }],
      W: [[1.9, 0.2], [1.6, 0.36], [1, 0.52], [0.2, 0.64], [-0.8, 0.64], [-1.4, 0.5], [-1.6, 0.4]], S: [[1.9, 0.46], [1.4, 0.36], [0, 0.32], [-1.6, 0.44]], B: [[1.9, 0.6], [1, 0.78], [0.2, 0.88], [-0.8, 0.93], [-1.6, 0.86]], D: [[1.9, 0.64], [1, 0.86], [0.2, 0.96], [-0.8, 1.01], [-1.6, 0.93]],
      Cb: [[1.9, 0.12], [1, 0.36], [0.2, 0.48], [-0.8, 0.5], [-1.6, 0.3]], Cr: [[1.9, 0.07], [1, 0.24], [0.2, 0.36], [-0.8, 0.38], [-1.6, 0.2]], R: [[1.9, 0.67], [1.2, 0.9], [0.7, 1.02], [0.1, 1.01], [-0.8, 1.06], [-1.6, 0.96]],
    },
    art(A) {
      // Black down the nose and over the tail, a number on each pod, and rivets along every panel
      A.top((g) => g.rect(0.46, -0.44, -0.66, 0.44, 0x08080a, PLASTIC).poly([[1.9, -0.08], [1.9, 0.08], [0.46, 0.26], [0.46, -0.26]], INK).both((s) => g.poly([[-0.66, s * 0.16], [-0.66, s * 0.5], [-1.6, s * 0.3], [-1.6, s * 0.1]], INK).text('6', 0.06, s * 0.84, 0.4, INK, { wide: 1.3 }).seam([1.84, s * 0.14], [0.5, s * 0.5]).dots(range(6, (k) => [1.7 - k * 0.24, s * (0.2 + k * 0.066)]), 0.016)))
        .side((g) => g.rect(-3, 0, 3, 0.52, COAL, PLASTIC).poly([[1.9, 0.52], [1.9, 0.66], [0.9, 0.66], [0.6, 0.52]], INK).poly([[-0.5, 0.52], [-0.9, 1.1], [-1.6, 1.1], [-1.6, 0.52]], INK).seam([0.5, 0.56], [0.36, 0.98]).vents(-0.44, -0.14, 0.84, 1.03, 3, -0.05).text('6', 0.18, 0.95, 0.27, INK, { wide: 1.2 }).poly([[1.84, 0.565], [1.52, 0.555], [1.48, 0.63], [1.82, 0.64]], 0xfff2cc, LED, 0.4).rect(0.5, 0.66, 0.72, 0.98, 0x050506, PLASTIC, 0.15).mesh(0.52, 0.68, 0.7, 0.96, 0.05, 0.01, 0x2a2c31).dots(range(7, (k) => [1.7 - k * 0.2, 0.71 + k * 0.03]), 0.016));
    },
    build(K, H, G) {
      const ye = 0xf0b000, flat = { rough: 0.3, crease: 0.2 }, [f, b] = H.wheels;
      // Side pods with black tops
      K.paint(both((s) => plate(mirror([[0.65, 0.62], [0.43, 0.99], [-0.35, 1.03], [-0.45, 0.62]], s), 0.36, 0.94, 0.1)), { crease: 0.3 }).tint(both((s) => plate(mirror([[0.4, 0.7], [0.28, 0.96], [-0.3, 0.98], [-0.36, 0.7]], s), 0.04, 0.96, 0.01)), INK, flat);
      // Roll cage and suspension
      const F = [0.66, 1.04], T = [0.14, 1.68], B = [-0.74, 1.66], r = 0.06;
      K.dark([...both((s) => [tube([...F, s * 0.52], [...T, s * 0.46], r), tube([...T, s * 0.46], [...B, s * 0.46], r), tube([...B, s * 0.46], [-1.52, 1.0, s * 0.36], r), tube([...B, s * 0.46], [-0.68, 1.02, s * 0.56], r), tube([...T, s * 0.46], [-0.68, 1.02, s * 0.56], 0.045)]), ...[T, B].map((p) => tube([...p, -0.46], [...p, 0.46], r)), tube([...T, 0.46], [...B, -0.46], 0.045),
        ...both((s) => [tube([f.x - 0.06, 0.62, s * 0.34], [f.x, f.r + 0.06, s * 0.9], 0.055), tube([f.x + 0.3, 0.56, s * 0.24], [f.x, f.r - 0.04, s * 0.9], 0.05), tube([-0.96, 0.68, s * 0.5], [b.x, b.r, s * 0.9], 0.085)])], { rough: 0.4 });
      K.tint(both((s) => [coil([f.x - 0.1, f.r + 0.1, s * 0.8], [f.x - 0.26, 0.96, s * 0.44], 0.065, 6, 0.02), coil([b.x + 0.1, b.r + 0.06, s * 0.78], [b.x + 0.3, 1.14, s * 0.5], 0.08, 6, 0.024)]), ye, { rough: 0.35, metal: 0.4 }).chrome(both((s) => [tube([f.x - 0.1, f.r + 0.1, s * 0.8], [f.x - 0.26, 0.96, s * 0.44], 0.03), tube([b.x + 0.1, b.r + 0.06, s * 0.78], [b.x + 0.3, 1.14, s * 0.5], 0.036)]));
      lightbar(K, 0.2, 1.77, 0.86, { n: 6, tall: 0.1, deep: 0.12, c: 0xfff0d0 });
      // Armour standing proud of the shell: a black plate down the nose, yellow ones on the shoulders, black over the tail
      K.tint(armour(H, 0.56, 1.52, 0.8, 1.0, 0.03, 4, 3), INK, flat).paint(armour(H, 0.36, 1.36, 0.36, 0.66, 0.03, 4, 3), { crease: 0.2 }).tint(armour(H, -1.5, -0.84, 0.5, 0.96, 0.03, 3, 3), INK, flat)
        .chrome(studs(both((s) => [[1.44, H.on(1.44, 0.9, 0.04)[1], s * 0.1], [0.64, H.on(0.64, 0.9, 0.04)[1], s * 0.2], [1.3, ...H.on(1.3, 0.5, 0.045).slice(1).map((v, i) => (i ? v * s : v))], [0.44, ...H.on(0.44, 0.5, 0.045).slice(1).map((v, i) => (i ? v * s : v))]]), 0.02));
      G.pane(lens(H, 1.46, 1.88, 0.07, 0.3, 0.014), 0x1c2026, 0.06);
      // A carbon roof on the cage, a hoop and a skid plate under the nose, flaps behind the back wheels
      K.carbon(plate([[0.1, 0.42], [-0.7, 0.42], [-0.7, -0.42], [0.1, -0.42]], 0.025, 1.725, 0.008)).dark([sweep([[1.5, 0.5, 0.36], [1.96, 0.5, 0.3], [2.04, 0.56, 0], [1.96, 0.5, -0.3], [1.5, 0.5, -0.36]], 0.035, 16, 7), ...both((s) => box(0.03, 0.34, 0.5, 0.01, b.x - 0.74, 0.4, s * 1.04, 0.2))], { rough: 0.5 })
        .steel(plate([[1.94, 0.24], [1.3, 0.34], [1.3, -0.34], [1.94, -0.24]], 0.02, 0.42, 0.006), { rough: 0.4 }).chrome(studs([[1.8, 0.445, 0.16], [1.8, 0.445, -0.16], [1.42, 0.445, 0.26], [1.42, 0.445, -0.26]], 0.018));
      // A red extinguisher on the cage, and a whip aerial with a pennant
      K.tint(cyl(0.055, 0.26, -0.62, 1.36, -0.5, 'y', 12), RED, { rough: 0.3 }).chrome(cyl(0.025, 0.06, -0.62, 1.52, -0.5, 'y', 8)).dark(tube([-0.74, 1.66, 0.46], [-0.9, 2.7, 0.46], 0.01, 0.006, 5), { move: MOVE.sway((v) => Math.max(0, v.y - 1.7) * 0.3, 1) })
        .tint(fin([[-0.9, 2.7], [-1.16, 2.64], [-0.9, 2.56]], 0.008, 0.46), RED, { move: MOVE.sway((v) => Math.max(0, v.y - 1.7) * 0.3, 1) });
      // Driver, belted into a bucket seat, with a wheel to hold
      K.tint(ball(0.22, -0.2, 1.38, 0, 1.08, 1, 0.98, 18), 0xf4f0e4, { rough: 0.2, crease: 1 }).add(ball(0.21, -0.15, 1.4, 0, 0.98, 0.44, 1.0, 16), { c: 0x14161c, rough: 0.08, metal: 0.4, crease: 1 }).tint(box(0.3, 0.32, 0.52, 0.1, -0.28, 1.1, 0), ye).dark([box(0.1, 0.56, 0.56, 0.04, -0.46, 1.22, 0, 0.12), ...both((s) => box(0.14, 0.2, 0.06, 0.02, -0.4, 1.4, s * 0.3, 0.12))])
        .tint(both((s) => tube([-0.2, 1.2, s * 0.24], [0.2, 1.08, s * 0.12], 0.055, 0.045, 7)), ye, { rough: 0.6 }).add([ring(0.13, 0.018, 0, 0, 0, 'x', 16, 6).rotateZ(0.4).translate(0.22, 1.08, 0), tube([0.22, 1.08, 0], [0.44, 0.98, 0], 0.022, 0.022, 6)], { c: 0x121316, rough: 0.6 }).tint(both((s) => box(0.012, 0.3, 0.05, 0.003, -0.13, 1.12, s * 0.09, -0.1)), RED);
      // Engine: block, rocker covers, a fan belt that turns, an air filter, and two fat pipes out of the back
      K.iron([box(0.62, 0.3, 0.5, 0.04, -1.22, 1.12, 0), ...both((s) => box(0.54, 0.16, 0.2, 0.03, -1.22, 1.32, s * 0.2, 0, 0, s * 0.5))]).chrome([cyl(0.13, 0.2, -1.2, 1.5, 0, 'y', 14), ...both((s) => range(4, (k) => cyl(0.022, 0.05, -1.4 + k * 0.12, 1.42, s * 0.25, 'y', 6)))]).tint(cyl(0.135, 0.12, -1.2, 1.5, 0, 'y', 14), 0xb01810, { rough: 0.6 })
        .steel([cyl(0.12, 0.04, -0.9, 1.16, 0, 'x', 12), ...range(3, (k) => box(0.03, 0.2, 0.04, 0.008, -0.88, 1.16, 0, 0, 0, (k / 3) * Math.PI))], { move: MOVE.spinX(-0.9, 1.16, 0) });
      for (const s of [1, -1]) { const tip = [-2.2, 1.5, s * 0.34]; K.chrome(sweep([[-1.3, 1.16, s * 0.24], [-1.62, 1.2, s * 0.3], [-1.92, 1.34, s * 0.33], tip], [0.085, 0.11], 10, 14)).dark(ball(0.085, ...tip, 1, 1, 1, 10)); K.flame(tip, [-0.85, 0.5, 0], 0.14, 1.0); }
      // The tail: six-sided links that taper, yellow and black by turns, each on a ball joint, then the bulb and its sting
      const arc = [[-1.5, 1.34], [-1.9, 1.62], [-2.16, 2.02], [-2.18, 2.46], [-1.96, 2.84], [-1.56, 3.04], [-1.1, 3.0]], whip = MOVE.sway((v) => Math.max(0, v.y - 1.3) ** 1.3 * 0.26 + Math.max(0, v.x + 1.8) * (v.y > 2 ? 0.14 : 0), 0.6);
      for (let k = 0; k < 6; k++) {
        const [x0, y0] = arc[k], [x1, y1] = arc[k + 1], a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0), z = 1 - k * 0.07;
        K.tint(cone(0.29 * z, 0.225 * z, l * 0.82, 0, 0, 0, 'x', 6).scale(1, 1, 1.25).rotateZ(a).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), k % 2 ? INK : ye, { ...flat, move: whip }).iron(ball(0.16 * z, x0, y0, 0, 1, 1, 1.5, 8), { move: whip })
          .tint(fin([[-l * 0.36, 0.235 * z], [l * 0.3, 0.2 * z], [l * 0.36, 0.3 * z], [-l * 0.2, 0.335 * z]], 0.08, 0, 0.012).rotateZ(a).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), k % 2 ? ye : INK, { ...flat, move: whip });
      }
      K.tint(lathe([[-0.04, 0.12], [0.08, 0.235], [0.26, 0.225], [0.44, 0.085]], 0, 0, 0, 6).scale(1, 1, 1.2).rotateZ(-0.14).translate(-1.08, 3.0, 0), ye, { ...flat, move: whip }).chrome(sweep([[-0.68, 2.94, 0], [-0.36, 2.8, 0], [-0.16, 2.5, 0], [-0.22, 2.14, 0]], [0.115, 0.004], 14, 12), { move: whip })
        .brass(cyl(0.145, 0.1, 0, 0, 0, 'x', 12).rotateZ(-0.3).translate(-0.69, 2.945, 0), { move: whip });
      // Claws on black arms: two ridge-backed fingers each, black along the inner edge and at the tip, that snap on turbo. A bright ram works each one
      for (const s of [1, -1]) {
        const px = 2.06, pz = s * 0.76, y0 = 0.4, at = (x, y, a) => [px + x * Math.cos(a) - y * Math.sin(a), s * (0.76 + x * Math.sin(a) + y * Math.cos(a))];
        // Rows run from the knuckle to the tip: [outer edge, inner edge, height]. Each becomes a five-sided slice with its ridge nearer the outside
        const finger = (rows, a, c, turn) => K.tint(loft(rows.map(([o, i, h]) => [[0, 0], [0.05, 0.62], [0.4, 1], [0.9, 0.5], [1, 0]].map(([t, up]) => { const [x, z] = at(lerp(o[0], i[0], t), lerp(o[1], i[1], t), a); return [x, y0 + up * h, z]; }))), c, { ...flat, move: MOVE.hinge(px, pz, s * turn) });
        const blade = (rows, d) => rows.slice(1, 5).map(([o, i, h]) => [[lerp(o[0], i[0], 0.7), lerp(o[1], i[1], 0.7)], [i[0] + 0.02, i[1] + d], h * 0.5]);
        const U = [[[-0.02, 0.24], [0.06, 0], 0.3], [[0.2, 0.37], [0.22, 0.07], 0.4], [[0.46, 0.41], [0.42, 0.14], 0.38], [[0.74, 0.33], [0.68, 0.15], 0.28], [[0.98, 0.16], [0.92, 0.07], 0.16], [[1.2, -0.03], [1.18, -0.04], 0.03]];
        const D = [[[0, -0.2], [0.08, 0], 0.26], [[0.2, -0.29], [0.22, -0.05], 0.32], [[0.44, -0.31], [0.4, -0.1], 0.3], [[0.68, -0.24], [0.62, -0.1], 0.22], [[0.88, -0.12], [0.83, -0.05], 0.13], [[1.06, 0.01], [1.04, 0.02], 0.03]];
        K.dark([tube([1.56, 0.6, s * 0.3], [px, 0.62, pz], 0.085, 0.085, 8), tube([1.3, 0.72, s * 0.34], [px, 0.62, pz], 0.06, 0.06, 6)]).dark(cyl(0.18, 0.36, px, 0.6, pz, 'y', 6), { crease: 0.2 }).chrome([cyl(0.07, 0.4, px, 0.6, pz, 'y', 10), tube([1.5, 0.74, s * 0.5], [px + 0.14, 0.72, pz + s * 0.12], 0.028)]);
        for (const [rows, a, turn, d] of [[U, 0.2, 0.34, -0.08], [D, -0.24, -0.34, 0.08]]) {
          finger(rows.slice(0, 4), a, ye, turn); finger(rows.slice(3), a, INK, turn); finger(blade(rows, d), a, INK, turn);
          K.chrome(studs([1, 2].map((k) => { const [o, i, h] = rows[k], [x, z] = at(lerp(o[0], i[0], 0.4), lerp(o[1], i[1], 0.4), a); return [x, y0 + h + 0.01, z]; }), 0.026), { move: MOVE.hinge(px, pz, s * turn) });
        }
      }
      K.dark(both((s) => box(0.16, 0.08, 0.2, 0.02, 1.68, 0.8, s * 0.2, 0, s * -0.4))).lamp(both((s) => box(0.03, 0.05, 0.16, 0.012, 1.752, 0.8, s * 0.232, 0, s * -0.4))).tail(both((s) => box(0.04, 0.1, 0.22, 0.02, -1.62, 0.9, s * 0.18)));
    },
  }),
  car({ // a monster truck: an old cab on a tube frame, twin turbos out in the open
    name: 'Juggernaut', color: 0xe85000, finish: [0.3, 0.2, 0], flop: 0xffb030, tyre: 'bolted', rim: 0x15161a, base: 0.8, wheelie: 0.1, shake: 2.2,
    body: {
      bulge: 0.04, lift: 0.94, glass: { screen: [0.26, 0.6], back: [-0.66, -0.5], side: [[-0.48, 0.44]], pillar: 0.07, low: 0.05, top: 0.05 }, wheels: [{ x: 1.42, r: 0.8, z: 1.0, w: 2.1 }, { x: -1.42, r: 0.8, z: 1.0, w: 2.1 }],
      W: [[1.92, 0.5], [1.84, 0.58], [0.82, 0.62], [0.58, 0.8], [-0.6, 0.8], [-0.76, 0.6], [-2.0, 0.6]], S: [[1.92, 0.5], [0.82, 0.44], [0.58, 0.34], [-0.6, 0.34], [-0.76, 0.52], [-2.0, 0.52]],
      B: [[1.92, 0.9], [0.82, 1.0], [0.58, 1.02], [-0.6, 1.04], [-0.76, 0.8], [-2.0, 0.8]], D: [[1.92, 0.95], [0.82, 1.06], [0.58, 1.08], [-0.6, 1.1], [-0.76, 0.84], [-2.0, 0.84]],
      Cb: [[1.92, 0.42], [0.82, 0.52], [0.58, 0.74], [-0.6, 0.76], [-0.76, 0.5], [-2.0, 0.5]], Cr: [[1.92, 0.34], [0.82, 0.42], [0.58, 0.68], [0.26, 0.6], [-0.6, 0.64], [-0.76, 0.4], [-2.0, 0.4]],
      R: [[1.92, 0.98], [1.8, 1.05], [0.8, 1.14], [0.6, 1.2], [0.26, 1.68], [0.1, 1.73], [-0.5, 1.74], [-0.66, 1.66], [-0.78, 0.88], [-2.0, 0.88]],
    },
    art(A, H) {
      const or = 0xe85000, bk = 0x111215;
      A.top((g) => g.rect(0.9, -0.34, 1.76, 0.34, 0x060607, PLASTIC, 0.2).both((s) => g.poly([[1.92, s * 0.36], [1.92, s * 0.46], [0.76, s * 0.58], [0.76, s * 0.46]], CREAM).vents(0.98, 1.6, s * 0.38, s * 0.5, 6, -0.03).groove([[0.2, s * 0.2], [-0.56, s * 0.2]], 0.05, 0.3).groove([[0.2, s * 0.42], [-0.56, s * 0.42]], 0.05, 0.3)).rect(-0.78, -0.44, -1.96, 0.44, 0x0c0c0e, PLASTIC).slashes(-1.9, -0.86, -0.4, 0.4, 9, 0, 0x18191c, RAW, 0.75));
      // A cream stripe that dips across the door, black beneath it
      A.side((g) => g.poly([[1.92, 0.8], [1.92, 1.6], [0.6, 1.56], [-0.62, 1.42], [-2.0, 1.52], [-2.0, 0.8]], bk).poly([[1.92, 1.52], [1.92, 1.7], [0.6, 1.66], [-0.62, 1.52], [-2.0, 1.62], [-2.0, 1.44], [-0.62, 1.34], [0.6, 1.48]], CREAM))
        .front((g) => g.rect(-0.6, 0.8, 0.6, 2.0, bk, PLASTIC)).rear((g) => g.rect(-0.56, 1.5, 0.56, 1.76, 0x08080a, PLASTIC, 0.3).text('JUGGERNAUT', 0, 1.63, 0.1, 0xf0e8d2, { wide: 1.2 }));
      A.glaze(H).shuts(H, [[0.52, 0], [-0.54, 0]]);
      A.side((g) => g.number('18', 0.02, 1.78, 0.2, CREAM, or).rect(-0.44, 1.92, -0.28, 1.955, 0x08080a, PLASTIC, 0.12).rect(-0.42, 1.93, -0.3, 1.946, 0xc4c8cc, CHROME, 0.8).dots(range(8, (k) => [1.8 - k * 0.14, 1.74 - k * 0.004]), 0.016));
    },
    build(K, H, G) {
      const or = 0xe85000, L = H.lift, [f, b] = H.wheels, ey = L + 1.1, arc = (q, a0, a1, r = 0.93) => range(11, (k) => { const a = lerp(a0, a1, k / 10); return [q.x + r * Math.cos(a), q.r + r * Math.sin(a)]; });
      rig(K, H, { c: or });
      cabin(K, H, { a: -0.44, b: 0.56, cage: 0x202126, helmet: 0x111215, suit: 0xe85000, lean: 0.12, z: 0.36, stay: 0 });
      // A tall grille of upright bars in a heavy surround, and a tube bumper with tow hooks
      K.dark(box(0.08, 0.6, 0.86, 0.02, 1.95, L + 0.68, 0)).iron([...both((s) => box(0.12, 0.66, 0.08, 0.03, 1.98, L + 0.68, s * 0.45)), box(0.13, 0.09, 0.98, 0.04, 1.98, L + 1.0, 0), box(0.13, 0.07, 0.98, 0.03, 1.98, L + 0.36, 0)]).add(range(11, (k) => box(0.045, 0.56, 0.04, 0.012, 2.0, L + 0.67, (k - 5) * 0.076)), { c: 0xd8dce2, rough: 0.26, metal: 0.8 }).chrome(box(0.02, 0.07, 0.3, 0.01, 2.05, L + 1.0, 0));
      K.iron([sweep([[1.6, L + 0.3, 0.92], [2.2, L + 0.26, 0.88], [2.4, L + 0.26, 0.5], [2.44, L + 0.26, 0], [2.4, L + 0.26, -0.5], [2.2, L + 0.26, -0.88], [1.6, L + 0.3, -0.92]], 0.06, 28, 8),
        sweep([[2.42, L + 0.26, 0.42], [2.46, L + 0.52, 0.36], [2.46, L + 0.52, -0.36], [2.42, L + 0.26, -0.42]], 0.045, 14, 8), ...both((s) => tube([2.0, L + 0.5, s * 0.36], [2.42, L + 0.3, s * 0.4], 0.04))]).tint(both((s) => hook(2.5, L + 0.16, s * 0.3, 0.06)), or);
      // Wings that wrap the tyres and sit a step below the bonnet: black and louvred at the front with a slim lamp in each, the body's orange at the back
      for (const s of [1, -1]) {
        K.carbon(fin([[2.2, 1.36], [2.24, 1.5], [2.22, 1.66], [2.06, 1.76], [1.5, 1.82], [0.7, 1.84], [0.66, 1.4], ...arc(f, 2.53, 0.61, 0.96)], 0.4, s * 0.83, 0.08), { crease: 0.5 }).add(box(0.1, 0.04, 0.2, 0.012, 2.3, 1.43, s * 0.83), { c: 0xffa020, light: 1, rough: 0.3 });
        K.dark(box(0.07, 0.17, 0.34, 0.02, 2.315, 1.585, s * 0.83)).add([box(0.03, 0.035, 0.3, 0.01, 2.352, 1.63, s * 0.83), box(0.03, 0.035, 0.13, 0.01, 2.352, 1.56, s * 0.915)], { c: 0xeef6ff, light: 1, rough: 0.3 }).chrome(box(0.02, 0.05, 0.13, 0.01, 2.35, 1.56, s * 0.76));
        G.pane(box(0.012, 0.16, 0.33, 0.004, 2.372, 1.585, s * 0.83), 0x1c2026, 0.06); // slim lamps let into the front of the wing, under glass
        K.iron(range(5, (k) => box(0.07, 0.035, 0.24, 0.01, 1.44 - k * 0.16, 1.912 + k * 0.004, s * 0.85, 0, 0, 0.5))).tint(box(0.8, 0.02, 0.05, 0.006, 1.1, 1.918, s * 0.69, -0.025), CREAM).dark(sweep(arc(f, 2.53, 0.61, 0.93).map(([x, y]) => [x, y, s * 1.075]), 0.05, 24, 6), { rough: 0.5 });
        K.tint(fin([[-0.66, 1.4], [-0.7, 1.84], [-1.5, 1.82], [-2.12, 1.78], [-2.25, 1.7], [-2.25, 1.44], [-2.2, 1.36], ...arc(b, 2.53, 0.61, 0.96)], 0.4, s * 0.83, 0.08), or, { rough: 0.28, crease: 0.5 }).tint(box(0.8, 0.02, 0.05, 0.006, -1.1, 1.918, s * 0.69, 0.025), CREAM);
        K.dark(sweep(arc(b, 2.53, 0.61, 0.93).map(([x, y]) => [x, y, s * 1.075]), 0.05, 24, 6), { rough: 0.5 }).chrome(cyl(0.065, 0.12, -0.84, 1.72, s * 1.05, 'z', 12)).dark(cyl(0.04, 0.13, -0.84, 1.72, s * 1.05, 'z', 8)); // a lip round the arch, and a filler cap
        K.dark(box(0.08, 0.3, 0.28, 0.02, -2.335, 1.57, s * 0.83)).tail([box(0.1, 0.1, 0.22, 0.02, -2.345, 1.65, s * 0.83), box(0.1, 0.045, 0.22, 0.015, -2.345, 1.56, s * 0.83)]).add(box(0.1, 0.045, 0.22, 0.015, -2.345, 1.495, s * 0.83), { c: 0xffa020, light: 1, rough: 0.3 })
          .dark(box(0.03, 0.56, 0.44, 0.01, -2.3, 1.06, s * 0.83), { rough: 0.85 }).steel(box(0.04, 0.05, 0.42, 0.008, -2.3, 0.81, s * 0.83)).carbon([box(0.5, 0.03, 0.44, 0.01, 0.12, L + 0.36, s * 0.86), ...[0.3, -0.06].map((x) => tube([x, L + 0.36, s * 0.7], [x, L + 0.5, s * 0.5], 0.02))]); // a step under each door
      }
      K.iron([sweep([[-1.7, L + 0.32, 0.9], [-2.34, L + 0.28, 0.86], [-2.52, L + 0.28, 0.4], [-2.52, L + 0.28, -0.4], [-2.34, L + 0.28, -0.86], [-1.7, L + 0.32, -0.9]], 0.055, 26, 8), ...both((s) => tube([-2.0, L + 0.5, s * 0.34], [-2.5, L + 0.3, s * 0.38], 0.04))]).tint(both((s) => hook(-2.58, L + 0.18, s * 0.28, 0.06)), or);
      // The engine stands out of the bonnet: orange rocker covers, a turbo each side with its filter, and blued pipes
      K.iron(box(0.7, 0.2, 0.5, 0.05, 1.3, ey, 0)).tint(both((s) => box(0.6, 0.12, 0.16, 0.04, 1.3, ey + 0.1, s * 0.2, 0, 0, s * 0.4)), or, { rough: 0.3 }).chrome([...both((s) => range(4, (k) => cyl(0.018, 0.05, 1.08 + k * 0.15, ey + 0.17, s * 0.23, 'y', 6))), cyl(0.05, 0.08, 1.02, ey + 0.14, 0, 'y', 10)]);
      for (const s of [1, -1]) {
        K.chrome([cyl(0.15, 0.14, 1.52, ey + 0.16, s * 0.24, 'x', 18), cone(0.15, 0.09, 0.1, 1.64, ey + 0.16, s * 0.24, 'x', 18), ring(0.1, 0.03, 1.7, ey + 0.16, s * 0.24, 'x', 16, 6)]).dark(cyl(0.085, 0.02, 1.7, ey + 0.16, s * 0.24, 'x', 14)).steel(range(7, (k) => box(0.02, 0.15, 0.03, 0.004, 1.705, 0, 0).rotateX((k / 7) * TAU).translate(0, ey + 0.16, s * 0.24)), { move: MOVE.spinX(1.705, ey + 0.16, s * 0.24) });
        K.blued(sweep([[1.44, ey + 0.16, s * 0.24], [1.2, ey + 0.2, s * 0.3], [1.0, ey + 0.14, s * 0.26], [0.9, ey + 0.04, s * 0.16]], 0.06, 10, 8));
        // Stacks behind the cab, each in a ringed guard
        const x = -0.86, z = s * 0.62; K.steel(cyl(0.11, 1.5, x, L + 1.3, z, 'y', 16)).iron(cyl(0.135, 0.5, x, L + 1.2, z, 'y', 12)).blued(cyl(0.116, 0.22, x, L + 2.0, z, 'y', 16)).dark(cyl(0.095, 0.02, x, L + 2.112, z, 'y', 12)).chrome(range(5, (k) => ring(0.142, 0.014, x, L + 1.02 + k * 0.1, z, 'y', 14, 5))); K.flame([x, L + 2.11, z], [-0.3, 1, 0], 0.17, 1.3);
        K.dark(range(4, (r) => range(7, (k) => { const a = (k / 7) * TAU + r * 0.45; return box(0.012, 0.05, 0.034, 0.004, x + 0.137 * Math.cos(a), L + 1.07 + r * 0.1, z + 0.137 * Math.sin(a), 0, -a); }))); // slots in the guard
      }
      // A bar of lights over the screen, mirrors on stalks, and a fuel cell strapped in the bed
      lightbar(K, 0.3, H.R(0.2) + 0.07, 1.1);
      K.dark(both((s) => [box(0.05, 0.22, 0.14, 0.02, 0.52, L + 1.34, s * 0.98), tube([0.5, L + 1.2, s * 0.78], [0.52, L + 1.3, s * 0.96], 0.016), tube([0.5, L + 1.46, s * 0.74], [0.52, L + 1.4, s * 0.96], 0.016)]));
      // Wipers on the screen, and a radiator across the back of the bed with two fans that turn
      K.dark(both((s) => { const a = H.on(0.59, 0.985, 0.016), e = H.on(0.38, 0.9, 0.016); return tube([a[0], a[1], s * 0.08], [e[0], e[1], s * e[2]], 0.009, 0.009, 4); }));
      K.iron(box(0.1, 0.44, 0.96, 0.02, -1.9, L + 1.1, 0)).dark(both((s) => ring(0.17, 0.02, -1.845, L + 1.1, s * 0.24, 'x', 18, 5))); for (const s of [1, -1]) K.steel(range(6, (k) => box(0.012, 0.16, 0.05, 0.004, -1.845, 0.08, 0).rotateX((k / 6) * TAU).translate(0, L + 1.1, s * 0.24)), { move: MOVE.spinX(-1.845, L + 1.1, s * 0.24) });
      K.iron(box(0.6, 0.3, 0.7, 0.05, -1.5, L + 1.02, 0), { c: 0x2a2b30 }).tint([box(0.62, 0.02, 0.06, 0.006, -1.5, L + 1.18, 0.2), box(0.62, 0.02, 0.06, 0.006, -1.5, L + 1.18, -0.2)], or).chrome(cyl(0.06, 0.05, -1.36, L + 1.2, 0, 'y', 10));
    },
  }),
  car({ // a monster truck with a bull's horns
    name: 'Bonecrusher', color: 0x0a8a26, finish: [0.26, 0.45, 0], flake: 0.06, flop: 0xb0f040, tyre: 'monster', rim: 0x2fd24a, base: 0.8, wheelie: 0.24, shake: 1.8, mix: [0.3, 0, 1.25, 1],
    body: {
      lift: 0.94, bulge: 0.06, glass: { screen: [0.42, 0.98], back: [-0.68, -0.44], side: [[-0.4, 0.86]], pillar: 0.05, low: 0.04, top: 0.04 },
      wheels: [{ x: 1.42, r: 0.8, ra: 0.93, z: 1.0, w: 2.1, flare: 0.07, haunch: 0.04, bare: true }, { x: -1.42, r: 0.8, ra: 0.93, z: 1.0, w: 2.1, flare: 0.07, haunch: 0.03, bare: true }],
      W: [[2.05, 0.6], [1.95, 0.74], [1.4, 0.8], [0.5, 0.82], [-0.5, 0.82], [-1.4, 0.82], [-2.0, 0.8], [-2.1, 0.74]], S: [[2.05, 0.5], [1.8, 0.42], [0, 0.4], [-2.1, 0.46]],
      B: [[2.05, 0.86], [1.8, 0.94], [0, 1.0], [-2.1, 1.0]], D: [[2.05, 0.9], [1.8, 0.99], [0.9, 1.04], [0, 1.06], [-2.1, 1.05]],
      Cb: [[2.05, 0.5], [1.0, 0.68], [0, 0.72], [-0.6, 0.72], [-2.1, 0.7]], Cr: [[2.05, 0.4], [1.0, 0.6], [0.5, 0.56], [-0.3, 0.56], [-0.62, 0.6], [-0.9, 0.66], [-2.1, 0.66]],
      R: [[2.05, 0.92], [1.8, 1.03], [0.95, 1.08], [0.4, 1.5], [0.1, 1.56], [-0.42, 1.54], [-0.66, 1.1], [-0.8, 1.06], [-2.1, 1.06]],
    },
    art(A, H) {
      const gr = 0x0a8a26, bk = 0x101114;
      A.top((g) => g.rect(0.96, -0.32, 1.72, 0.32, 0x060607, PLASTIC, 0.2).rect(-0.84, -0.6, -2.0, 0.6, 0x0c0c0e, PLASTIC, 0.25).slashes(-1.96, -0.9, -0.56, 0.56, 9, 0, 0x18191c, RAW, 0.7).both((s) => g.seam([1.98, s * 0.44], [1.0, s * 0.5]).vents(1.0, 1.5, s * 0.4, s * 0.5, 5, -0.03)));
      // Slashes of cream and black raking back along the flanks
      A.side((g) => { [[-0.5, CREAM], [-0.8, bk], [-1.1, CREAM], [-1.4, bk], [-1.7, CREAM]].forEach(([x, c], k) => g.poly([[x + 0.56, 1.3], [x + 0.34, 1.3], [x - 0.5 - k * 0.1, 2.0], [x - 0.1 - k * 0.1, 2.0]], c)); g.poly([[2.05, 1.5], [2.05, 1.62], [0.9, 1.94], [0.6, 1.94]], CREAM); });
      A.glaze(H).shuts(H, [[-0.5, 0], [0.84, 0]]);
      A.side((g) => g.number('99', 0.2, 1.68, 0.24, CREAM, gr).rect(-0.4, 1.86, -0.24, 1.895, 0x08080a, PLASTIC, 0.12).rect(-0.38, 1.87, -0.26, 1.886, 0xc4c8cc, CHROME, 0.8).disc(-1.0, 1.86, 0.06, 0x08080a, PLASTIC, 0.2).disc(-1.0, 1.86, 0.045, 0xc4c8cc, CHROME, 0.75))
        .front((g) => g.poly([[-0.62, 1.48], [0.62, 1.48], [0.56, 1.8], [-0.56, 1.8]], 0x050506, PLASTIC, 0.1))
        .rear((g) => g.rect(-0.76, 1.6, 0.76, 1.9, 0x08080a, PLASTIC, 0.3).text('BONECRUSHER', 0, 1.75, 0.1, 0x2a2c31, { wide: 1.2 }).both((s) => g.rect(s * 0.5, 1.64, s * 0.72, 1.86, 0x200404, PLASTIC, 0.2).rect(s * 0.52, 1.66, s * 0.7, 1.72, 0xff1808, LED, 0.5).rect(s * 0.52, 1.74, s * 0.7, 1.8, 0xff1808, LED, 0.5).rect(s * 0.52, 1.82, s * 0.7, 1.845, 0xffb040, LED, 0.5)));
    },
    build(K, H, G) {
      const gr = 0x0a8a26, L = H.lift;
      rig(K, H, { c: 0xf2f2ee, shock: 0x1c1d22, spring: 0x2fd24a });
      cabin(K, H, { a: -0.36, b: 0.92, cage: 0xf2f2ee, helmet: 0x0a8a26, suit: 0x16171b, lean: 0.24, z: 0.36 });
      blower(K, 1.34, L + 1.0, { scoop: gr, size: 0.86, pipes: 4, reach: 0.72, rise: 0.3, back: 0.3, from: 0.26, hot: true });
      // A grille of bright bars in a heavy frame, twin lamps each side under glass
      K.iron([box(0.08, 0.05, 0.84, 0.015, 2.44, L + 0.845, 0), box(0.08, 0.04, 0.84, 0.012, 2.44, L + 0.585, 0), ...both((s) => box(0.08, 0.3, 0.05, 0.012, 2.44, L + 0.715, s * 0.4))]).chrome([...range(4, (k) => box(0.03, 0.022, 0.76, 0.008, 2.46, L + 0.64 + k * 0.05, 0)), box(0.04, 0.2, 0.05, 0.012, 2.47, L + 0.715, 0)]);
      for (const s of [1, -1]) { lamps(K, [[2.4, L + 0.74, s * 0.52]], 0.08, 0.1, 1, G); K.add(box(0.03, 0.035, 0.16, 0.01, 2.43, L + 0.615, s * 0.52), { c: 0xffa020, light: 1, rough: 0.3 }).glow(box(0.02, 0.02, 0.24, 0.006, 2.435, L + 0.852, s * 0.55), 0xdff0ff); }
      // A bull's horns, ivory, ringed where they grow and dark at the tips
      for (const s of [1, -1]) {
        const at = [[1.98, L + 0.66, s * 0.5], [2.16, L + 0.62, s * 0.96], [2.44, L + 0.7, s * 1.36], [2.74, L + 0.98, s * 1.58], [2.86, L + 1.36, s * 1.56]];
        K.tint(sweep(at, (t) => 0.16 * (1 - t) ** 0.6 + 0.008, 26, 12), 0xf2e6c6, { rough: 0.3, crease: 1 }).tint(sweep([[2.765, L + 1.04, s * 1.588], [2.82, L + 1.2, s * 1.578], [2.865, L + 1.37, s * 1.56]], [0.074, 0.006], 8, 10), 0x4a3320, { rough: 0.3, crease: 1 })
          .tint(range(4, (k) => ring(0.142 - k * 0.012, 0.014, 0, 0, 0, 'z', 14, 5).rotateY(s * -0.3).translate(2.0 + k * 0.035, L + 0.658 - k * 0.004, s * (0.58 + k * 0.085))), 0xcdbf9c, { rough: 0.4 }).iron(ring(0.16, 0.04, 1.99, L + 0.66, s * 0.52, 'z', 14, 6));
      }
      // Tube bumper with a skid plate and hooks, a bar of lights, and a roll bar in the bed
      K.iron([sweep([[1.7, L + 0.34, 0.86], [2.42, L + 0.3, 0.82], [2.62, L + 0.3, 0.4], [2.64, L + 0.3, 0], [2.62, L + 0.3, -0.4], [2.42, L + 0.3, -0.82], [1.7, L + 0.34, -0.86]], 0.07, 28, 8), ...both((s) => tube([2.3, L + 0.46, s * 0.34], [2.62, L + 0.32, s * 0.36], 0.04))])
        .steel(box(0.5, 0.025, 0.66, 0.008, 2.42, L + 0.2, 0, 0.42), { rough: 0.4 }).tint(both((s) => hook(2.7, L + 0.22, s * 0.26, 0.06)), 0xf2f2ee);
      lightbar(K, 0.5, H.R(0.3) + 0.07, 1.0, { n: 10, tall: 0.07 }); K.tint(mirrors(H, 0.78), gr, { rough: 0.25 });
      K.chrome([...both((s) => [tube([-0.9, L + 1.04, s * 0.66], [-0.92, L + 1.52, s * 0.56], 0.05), tube([-0.92, L + 1.52, s * 0.56], [-1.5, L + 1.06, s * 0.66], 0.045), tube([-0.9, L + 1.12, s * 0.74], [-2.0, L + 1.12, s * 0.74], 0.035)]), tube([-0.92, L + 1.52, -0.56], [-0.92, L + 1.52, 0.56], 0.05)]);
      // Wipers, and two blue bottles strapped down in the bed
      K.dark(both((s) => { const a = H.on(0.96, 0.985, 0.016), e = H.on(0.68, 0.9, 0.016); return tube([a[0], a[1], s * 0.08], [e[0], e[1], s * e[2]], 0.009, 0.009, 4); }));
      K.blued(both((s) => [cyl(0.085, 0.42, -1.5, L + 1.165, s * 0.17, 'x', 14), ball(0.085, -1.29, L + 1.165, s * 0.17, 1, 1, 1, 12)])).chrome(both((s) => cyl(0.028, 0.1, -1.2, L + 1.165, s * 0.17, 'x', 8))).dark(both((s) => [-1.6, -1.4].map((x) => ring(0.09, 0.012, x, L + 1.165, s * 0.17, 'x', 14, 4))));
      K.carbon(both((s) => [box(0.5, 0.03, 0.4, 0.01, 0.2, L + 0.36, s * 0.9), tube([0.36, L + 0.36, s * 0.74], [0.36, L + 0.46, s * 0.6], 0.02), tube([0.04, L + 0.36, s * 0.74], [0.04, L + 0.46, s * 0.6], 0.02)]));
    },
  }),
  car({ // a seventies coupe that only goes up: one huge turbo through the bonnet
    name: 'Stonx', color: 0x3c0c9c, finish: [0.28, 0.5, 0], flake: 0.07, flop: 0xd050e8, tyre: 'dish', rim: 0xe8e6e0, wheelie: 0.08, shake: 0.9, mix: [0.3, 0, 1.25, 1],
    body: {
      lift: 0.05, glass: { screen: [0.06, 0.76], back: [-1.56, -0.88], side: [[-1.2, 0.52]], pillar: 0.05 }, wheels: [{ x: 1.48, r: 0.42, ra: 0.485, flare: 0.08, haunch: 0.14, w: 1.4, out: 0.07 }, { x: -1.34, r: 0.45, ra: 0.515, flare: 0.12, haunch: 0.12, w: 1.8, out: 0.09 }],
      W: [[2.36, 0.84], [2.3, 0.92], [2.0, 0.96], [1.5, 0.97], [0.5, 0.93], [-0.5, 0.94], [-1.34, 0.99], [-2.1, 0.94], [-2.3, 0.88]], S: [[2.36, 0.28], [2.1, 0.17], [0, 0.16], [-2, 0.2], [-2.3, 0.34]],
      B: [[2.36, 0.68], [2.2, 0.71], [1.5, 0.74], [0.5, 0.77], [-0.5, 0.81], [-1.4, 0.85], [-2.3, 0.86]], D: [[2.36, 0.72], [2.2, 0.76], [1.5, 0.8], [0.7, 0.85], [-0.5, 0.89], [-1.5, 0.92], [-2.16, 0.93], [-2.3, 0.89]],
      Cb: [[2.36, 0.7], [1.5, 0.72], [0.7, 0.78], [-0.4, 0.82], [-1.5, 0.76], [-2.3, 0.7]], Cr: [[2.36, 0.46], [1.5, 0.48], [0.74, 0.68], [0.0, 0.57], [-0.8, 0.56], [-1.6, 0.58], [-2.3, 0.5]],
      R: [[2.36, 0.74], [2.2, 0.79], [1.5, 0.85], [0.78, 0.91], [0.02, 1.23], [-0.4, 1.27], [-0.85, 1.23], [-1.62, 0.98], [-2.1, 0.96], [-2.3, 0.92]],
    },
    art(A, H) {
      const up = 0xa8ee00;
      // Only goes up: a chart line with an arrow on the end
      const chart = (g, P, w) => { const [a, b] = P.slice(-2), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], at = (f, s) => [b[0] + u[0] * f - u[1] * s, b[1] + u[1] * f + u[0] * s]; g.line(P, w, up).poly([at(w * 2.2, 0), at(-w * 0.5, w * 1.7), at(-w * 0.5, -w * 1.7)], up); };
      A.top((g) => g.rect(-3, 0.04, 3, 0.4, up).disc(1.5, 0.22, 0.35, 0x050506, PLASTIC, 0.12).both((s) => g.seam([2.3, s * 0.62], [0.82, s * 0.7]).vents(0.98, 1.4, s * 0.46, s * 0.62, 5, -0.03).disc(1.9, s * 0.56, 0.035, 0xc4c8cc, CHROME, 0.8).disc(1.9, s * 0.56, 0.014, 0x08080a, PLASTIC, 0.3))).glaze(H).shuts(H, [[-0.56, -0.04], [0.68, 0.05]], [0.8, 2.26, 0.72, 0.62]);
      A.side((g) => { const f = g.flip[0]; g.rect(-3, 0, 3, 0.3, COAL, PLASTIC); chart(g, [[-0.9, 0.4], [-0.72, 0.56], [-0.6, 0.46], [-0.42, 0.62], [-0.3, 0.52], [-0.1, 0.7], [0.02, 0.6], [0.5, 0.86]].map(([x, y]) => [x * f, y]), 0.07); })
        .front((g) => g.rect(0.04, 0, 0.4, 2, up).rect(-0.92, 0.48, 0.92, 0.72, 0x08080a, PLASTIC).mesh(-0.4, 0.5, 0.4, 0.7, 0.06, 0.01, 0x25272c).rect(-0.62, 0.24, 0.62, 0.4, 0x08080a, PLASTIC, 0.15).mesh(-0.56, 0.26, 0.56, 0.38, 0.07, 0.012, 0x25272c).both((s) => g.rect(s * 0.44, 0.52, s * 0.86, 0.69, 0x040405, PLASTIC, 0.15)))
        .rear((g) => g.rect(0.04, 0, 0.4, 2, up).rect(-0.86, 0.66, 0.86, 0.9, 0x08080a, PLASTIC, 0.25).text('STONX', 0, 0.78, 0.09, 0x3a3c42, { wide: 1.3 }).rect(-0.2, 0.44, 0.2, 0.56, 0xf2efe6, COAT, 0.6).text('UP 1', 0, 0.5, 0.08, 0x101116));
    },
    build(K, H, G) {
      const pu = 0x3c0c9c, up = 0xa8ee00, y = 1.05, z = 0.22;
      arches(K, H, 0.09, 0.15, pu, { rough: 0.22 }); lamps(K, both((s) => [[2.36, 0.61, s * 0.74], [2.36, 0.61, s * 0.52]]), 0.095, 0.1, 1, G); lamps(K, both((s) => [[-2.3, 0.78, s * 0.7], [-2.3, 0.78, s * 0.47]]), 0.085, 0.07, -1); K.tail(both((s) => [cyl(0.07, 0.03, -2.34, 0.78, s * 0.7, 'x', 16), cyl(0.07, 0.03, -2.34, 0.78, s * 0.47, 'x', 16)]));
      cabin(K, H, { a: -0.82, b: 0.7, cage: 0x202126, helmet: 0xa8ee00, suit: 0x1a1030, lean: 0.3 });
      // One enormous turbo through the bonnet, on the stripe
      K.chrome([ring(0.19, 0.105, 1.42, y, z, 'x', 28, 12), cone(0.19, 0.25, 0.22, 1.64, y, z, 'x', 26, true), cyl(0.18, 0.2, 1.58, y, z, 'x', 24, true), sweep([[1.36, y - 0.04, z - 0.1], [1.2, y - 0.02, z - 0.3], [1.0, y - 0.1, z - 0.36]], 0.08, 8, 10)]).dark(cyl(0.175, 0.02, 1.56, y, z, 'x', 22))
        .brass(range(9, (k) => box(0.02, 0.17, 0.05, 0.004, 1.64, 0.095, 0, 0, 0.5).rotateX((k / 9) * TAU).translate(0, y, z)), { move: MOVE.spinX(1.64, y, z) }).brass(ball(0.05, 1.67, y, z, 1.2, 1, 1, 10)).heat(ring(0.295, 0.022, 1.4, y, z, 'x', 28, 6), 0xff6a1a);
      K.chrome(ring(0.36, 0.022, 0, 0, 0, 'y', 28, 6).scale(1.15, 1, 1).rotateZ(-0.07).translate(1.5, H.R(1.5) + 0.004, z)).blued(sweep([[1.36, y - 0.02, z + 0.12], [1.18, y + 0.02, z + 0.3], [0.96, y - 0.06, z + 0.34], [0.86, H.R(0.86) - 0.02, z + 0.3]], 0.06, 12, 10)).steel(cyl(0.04, 0.14, 1.3, y + 0.2, z, 'y', 10)).tint(cyl(0.055, 0.04, 1.3, y + 0.28, z, 'y', 10), up, { rough: 0.3 });
      splitter(K, H, { reach: 0.22, back: 0.5, y: 0.16, stays: 0.5, fence: 0.14 }); K.carbon(skirt(H, -0.78, 0.94, 0.1, 0.17)); diffuser(K, H, { y: 0.24, w: 0.66 });
      // A wing high on its struts, lime at the tips
      wing(K, { x: -1.98, y: 1.72, w: 1.12, chord: 0.5, tilt: -0.14, foot: 0.96, zs: 0.5, c: 0x121317, end: up, second: false }); K.tint(mirrors(H, 0.48), pu, { rough: 0.25 });
      pipes(K, [[-2.36, 0.36, 0.5], [-2.36, 0.36, -0.5]], 0.09, 0.24, 1.25);
    },
  }),
  car({ // the one-off: black facets edged in light
    name: 'Neon', color: 0x0b0d11, finish: [0.36, 0.72, 0], flop: 0x18a8ff, tyre: 'turbine', rim: 0x12c8ff, glow: 0x08b4ff, wheelie: 0.1, shake: 0.4, mix: [0.3, 0, 2.2, 0.7], tint: [0x03101a, 0.62],
    body: {
      hard: true, bulge: 0.02, glass: { screen: [0.12, 1.27], side: [[-0.75, 0.95]], pillar: 0.05 }, profile: [[0, 0.9], [0.62, 1.0], [0.64, 1.0], [1, 0.9]], wheels: [{ x: 1.5, r: 0.395, ra: 0.43, flare: 0, haunch: 0.21, w: 1.0 }, { x: -1.4, r: 0.44, ra: 0.48, flare: 0.03, haunch: 0.13, w: 1.35 }],
      W: [[2.5, 0.42], [2.2, 0.86], [1.5, 1.03], [0.4, 0.95], [-1.4, 1.08], [-2.3, 1.0], [-2.45, 0.9]], S: [[2.5, 0.3], [2.2, 0.18], [0, 0.16], [-2, 0.2], [-2.45, 0.36]], B: [[2.5, 0.42], [1.5, 0.66], [-1.4, 0.86], [-2.45, 0.84]], D: [[2.5, 0.45], [1.3, 0.75], [-1.2, 0.9], [-2.45, 0.88]],
      Cb: [[2.5, 0.32], [1.3, 0.74], [0, 0.8], [-2.45, 0.5]], Cr: [[2.5, 0.2], [1.3, 0.62], [0.1, 0.46], [-2.45, 0.22]], R: [[2.5, 0.47], [1.3, 0.79], [0.1, 1.15], [-2.45, 0.9]],
    },
    art(A, H) {
      const cy = 0x12c8ff, weave = 0x15171c;
      // Carbon let into the bonnet and the tail, and lines of light along every edge
      A.top((g) => g.poly([[2.2, -0.2], [2.2, 0.2], [1.36, 0.5], [1.36, -0.5]], weave, CARBON).poly([[-0.62, -0.56], [-0.62, 0.56], [-2.45, 0.42], [-2.45, -0.42]], weave, CARBON).line([[2.46, 0], [1.3, 0]], 0.02, 0xcfe8ff, LED).both((s) => {
        g.poly([[2.38, s * 0.4], [1.68, s * 0.8], [1.68, s * 0.72], [2.3, s * 0.36]], 0xd4f6ff, LED).seam([2.3, s * 0.3], [1.3, s * 0.66]).seam([-0.6, s * 0.62], [-2.4, s * 0.5]).line([[1.3, s * 0.64], [0.1, s * 0.5], [-2.3, s * 0.27]], 0.035, cy, LED);
        for (let k = 0; k < 6; k++) g.poly([[-0.7 - k * 0.24, s * 0.08], [-0.84 - k * 0.24, s * (0.3 - k * 0.018)], [-0.91 - k * 0.24, s * (0.3 - k * 0.018)], [-0.77 - k * 0.24, s * 0.08]], cy, LED);
      })).glaze(H, { c: 0x020507 }).shuts(H, [[-0.5, 0], [0.86, 0]]);
      A.side((g) => { g.poly([[0.98, 0.26], [0.92, 0.42], [-0.8, 0.5], [-0.86, 0.26]], 0x030304, PLASTIC).poly([[-0.9, 0.3], [-1.0, 0.62], [-1.5, 0.7], [-1.36, 0.3]], weave, CARBON); for (let k = 0; k < 4; k++) { const x = 0.72 - k * 0.125; g.poly([[x, 0.46], [x + 0.09, 0.65], [x + 0.055, 0.65], [x - 0.045, 0.46]], cy, LED); } })
        .front((g) => { g.rect(-0.9, 0.18, 0.9, 0.36, 0x020203, PLASTIC); for (let k = -6; k <= 6; k++) g.poly([[k * 0.1 - 0.035, 0.36], [k * 0.1 + 0.035, 0.36], [k * 0.1, 0.27]], cy, LED); }).rear((g) => g.rect(-1, 0.5, 1, 0.8, 0x020203, PLASTIC).rect(-0.88, 0.73, 0.88, 0.77, 0xff2030, LED).mesh(-0.8, 0.52, 0.8, 0.68, 0.09, 0.012, 0x23262c));
    },
    build(K, H, G) {
      const cy = 0x12c8ff, y = (x) => H.S(x) + (H.B(x) - H.S(x)) * 0.63, sharp = { c: 0x08090b, rough: 0.4, metal: 0.5, crease: 0.1 };
      cabin(K, H, { a: -0.62, b: 1.1, seat: 0x0c0e12, belt: cy, trim: 0x040506, helmet: 0x0b0d11, suit: 0x0b0d11, lean: 0.36 });
      K.glow([tube([1.02, H.R(1.02) - 0.1, -0.5], [1.02, H.R(1.02) - 0.1, 0.5], 0.012), ...both((s) => tube([0.9, 0.34, s * 0.62], [-0.5, 0.34, s * 0.66], 0.012))], cy);
      G.pane(lens(H, 1.6, 2.42, 0.36, 0.6, 0.012), 0x1c2026, 0.06);
      // Twin fins canted outwards, each edged in light
      for (const s of [1, -1]) {
        const F = [[-0.7, 0.0], [-1.86, 0.62], [-2.3, 0.7], [-2.14, 0.34], [-2.36, 0.0]], lean = (g) => g.rotateX(s * -0.3).translate(0, H.R(-1.5) - 0.06, s * 0.52);
        K.add(lean(fin(F, 0.05)), sharp).glow([lean(tube([...F[0], 0], [...F[1], 0], 0.02)), lean(tube([...F[1], 0], [...F[2], 0], 0.02))], cy);
      }
      K.add([apron(H, 2.5, 2.0, 0.05, 0.17), ...skirt(H, -0.86, 0.98, 0.08, 0.16), ...range(7, (k) => box(0.4, 0.16, 0.02, 0.004, -2.36, 0.26, (k - 3) * 0.2)), ...both((s) => fin([[-1.9, 0.84], [-2.42, 1.16], [-2.62, 1.16], [-2.46, 0.84]], 0.04).rotateX(s * 0.5).translate(0, 0.05, s * 0.55)), box(0.5, 0.08, 0.44, 0.02, -0.2, H.R(-0.2) + 0.02, 0, -0.06)], sharp);
      K.glow(both((s) => [sweep(along(H, 0.98, -0.86, y, 0.004, s), 0.015, 9, 5), sweep(along(H, -1.93, -2.42, y, 0.004, s), 0.015, 6, 5), tube([0.98, 0.18, s * 1.0], [-0.86, 0.18, s * 1.06], 0.018), tube([-1.94, 0.98, s * 0.94], [-2.44, 1.17, s * 1.14], 0.016), tube([2.5, 0.19, s * 0.3], [2.1, 0.19, s * 0.86], 0.014)]), cy).dark(mirrors(H, 0.8));
      // Twin plasma nozzles
      for (const s of [1, -1]) K.iron(cone(0.12, 0.09, 0.16, -2.46, 0.6, s * 0.16, 'x', 6)).heat(cyl(0.085, 0.02, -2.535, 0.6, s * 0.16, 'x', 6), 0x2ac8ff).flame([-2.52, 0.6, s * 0.16], [-1, 0.06, 0], 0.13, 1.7, true);
    },
  }),
  car({ // a pursuit car with a push bar and a bar of lights
    name: 'The Cops', color: 0x07184e, finish: [0.3, 0.4, 0], flake: 0.05, flop: 0x3a78e8, tyre: 'mesh', rim: 0x1b1c20, wheelie: 0.16, shake: 1.2, mix: [0.16, 0, 1.6, 1],
    body: {
      lift: 0.06, bulge: 0.08, glass: { screen: [0.18, 0.8], back: [-1.66, -1.2], side: [[-0.36, 0.6], [-1.42, -0.46]], pillar: 0.05 }, wheels: [{ x: 1.56, r: 0.44, ra: 0.5, flare: 0.04, haunch: 0.09, w: 1.25, out: 0.06 }, { x: -1.48, r: 0.46, ra: 0.52, flare: 0.06, haunch: 0.09, w: 1.5, out: 0.08 }],
      W: [[2.5, 0.7], [2.42, 0.9], [2.1, 0.975], [1.5, 0.98], [-1.5, 0.99], [-2.36, 0.95], [-2.5, 0.89]], S: [[2.5, 0.3], [2.25, 0.2], [0, 0.19], [-2, 0.22], [-2.5, 0.34]],
      B: [[2.5, 0.74], [2.38, 0.81], [1.5, 0.86], [0, 0.9], [-1.5, 0.92], [-2.5, 0.89]], D: [[2.5, 0.77], [2.36, 0.86], [1.5, 0.93], [0.7, 0.97], [-0.6, 0.99], [-1.6, 1.0], [-2.38, 0.98], [-2.5, 0.92]],
      Cb: [[2.5, 0.6], [1.5, 0.75], [0.75, 0.83], [-0.6, 0.86], [-1.6, 0.81], [-2.5, 0.75]], Cr: [[2.5, 0.38], [1.5, 0.48], [0.78, 0.73], [0.18, 0.64], [-0.95, 0.64], [-1.65, 0.61], [-2.5, 0.52]],
      R: [[2.5, 0.79], [2.34, 0.88], [1.5, 0.97], [0.82, 1.02], [0.2, 1.36], [-0.2, 1.41], [-0.92, 1.39], [-1.2, 1.33], [-1.7, 1.06], [-2.38, 1.02], [-2.5, 0.94]],
    },
    art(A, H) {
      const nv = 0x07184e, wh = 0xf4f0e6, gd = 0xe8a400, star = (g, x, y, r, c) => g.poly(range(10, (k) => { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, q = k % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), c, GOLD);
      // White roof and doors, a gold star on the bonnet between two vents
      A.top((g) => { g.rect(-1.24, -1.5, 0.74, 1.5, wh); star(g, 1.62, 0, 0.4, gd); g.both((s) => g.vents(0.98, 1.54, s * 0.5, s * 0.74, 4, -0.06).seam([2.4, s * 0.6], [0.86, s * 0.74])); });
      A.side((g) => g.poly([[-1.3, 0.38], [-1.22, 1.02], [0.74, 1.02], [0.8, 0.38]], wh).rect(-3, 0, 3, 0.38, COAL, PLASTIC));
      A.glaze(H).shuts(H, [[-0.4, 0], [0.72, 0.04], [-1.3, 0.05]], [0.86, 2.36, 0.78, 0.68]);
      A.top((g) => g.text('54', -0.74, 0, 0.6, nv, { rot: -Math.PI / 2, wide: 1.15 })).side((g) => { g.text('COPS', -0.24, 0.69, 0.44, nv, { wide: 1.15 }).disc(-1.86, 0.84, 0.055, 0x08080a, PLASTIC, 0.2).disc(-1.86, 0.84, 0.04, 0xc4c8cc, CHROME, 0.75); for (const x of [0.58, -0.5]) g.rect(x - 0.16, 0.9, x, 0.935, 0x08080a, PLASTIC, 0.12).rect(x - 0.14, 0.91, x - 0.02, 0.926, 0xc4c8cc, CHROME, 0.8); })
        // Its own face: four small squares of light a side, and a red and a blue lamp in the grille
        .front((g) => g.rect(-0.94, 0.56, 0.94, 0.82, 0x08080a, PLASTIC, 0.2).mesh(-0.5, 0.58, 0.5, 0.8, 0.06, 0.01, 0x24262b).rect(-0.7, 0.3, 0.7, 0.46, 0x08080a, PLASTIC, 0.15).mesh(-0.66, 0.32, 0.66, 0.44, 0.07, 0.012, 0x24262b).disc(0.16, 0.69, 0.05, 0xff2018, LED).disc(-0.16, 0.69, 0.05, 0x2a60ff, LED).both((s) => { for (let k = 0; k < 4; k++) g.rect(s * (0.58 + (k % 2) * 0.16), 0.61 + (k >> 1) * 0.1, s * (0.7 + (k % 2) * 0.16), 0.68 + (k >> 1) * 0.1, 0xf2f8ff, LED); }))
        .rear((g) => g.rect(-0.9, 0.68, 0.9, 0.94, 0x08080a, PLASTIC, 0.3).text('POLICE', 0, 0.81, 0.11, 0xf4f0e6, { wide: 1.3 }).rect(-0.2, 0.48, 0.2, 0.6, 0xf2efe6, COAT, 0.6).text('54 COP', 0, 0.54, 0.07, 0x101116).both((s) => g.rect(s * 0.56, 0.72, s * 0.64, 0.9, 0xff1408, LED).rect(s * 0.72, 0.72, s * 0.8, 0.9, 0xff1408, LED)));
    },
    build(K, H, G) {
      const nv = 0x07184e;
      cabin(K, H, { a: -0.32, b: 0.76, cage: 0x202126, helmet: 0xf4f0e6, suit: 0x07184e, lean: 0.2 });
      K.dark([box(0.03, 0.5, 1.2, 0.008, -0.5, 1.02, 0), ...range(7, (k) => box(0.035, 0.42, 0.016, 0.004, -0.5, 1.06, (k - 3) * 0.16))], { rough: 0.5 }); // the cage between front and back
      K.carbon(H.arches.map((q) => arch(H, q, 0.09, 0.15)), { crease: 0.9 }); splitter(K, H, { reach: 0.14, back: 0.5, y: 0.2, stays: 0, canards: 1 }); K.carbon(skirt(H, -0.86, 0.96, 0.08, 0.2)); diffuser(K, H, { y: 0.26, w: 0.7 });
      // Push bar: two uprights and three rails
      K.dark([...both((s) => [box(0.09, 0.66, 0.08, 0.03, 2.72, 0.66, s * 0.36), tube([2.72, 0.5, s * 0.36], [2.44, 0.42, s * 0.4], 0.04)]), ...[0.42, 0.66, 0.9].map((y) => tube([2.73, y, -0.86], [2.73, y, 0.86], 0.045, 0.045, 10)), ...both((s) => tube([2.73, 0.42, s * 0.86], [2.73, 0.9, s * 0.86], 0.045))], { rough: 0.35 });
      // Light bar: red one side, blue the other, white between
      const y = H.R(-0.2) + 0.1, x = -0.14;
      K.dark([box(0.36, 0.06, 1.4, 0.025, x, y - 0.03, 0), ...both((s) => box(0.1, 0.1, 0.08, 0.02, x, y - 0.08, s * 0.5))]).glow(box(0.3, 0.09, 0.56, 0.03, x, y + 0.04, 0.4), 0xff1410).glow(box(0.3, 0.09, 0.56, 0.03, x, y + 0.04, -0.4), 0x1a56ff).glow(box(0.3, 0.085, 0.2, 0.03, x, y + 0.04, 0), 0xf0f6ff);
      K.chrome([...both((s) => box(0.34, 0.11, 0.03, 0.012, x, y + 0.035, s * 0.7)), box(0.34, 0.012, 1.4, 0.004, x, y + 0.092, 0)]); G.pane(box(0.38, 0.13, 1.36, 0.04, x, y + 0.045, 0), 0xdfe8f0, 0.12);
      // Spotlight by the screen, aerials on the boot, a low wing
      K.dark(tube([0.74, H.D(0.74), -0.84], [0.8, H.D(0.74) + 0.2, -0.9], 0.02)); lamps(K, [[0.84, H.D(0.74) + 0.24, -0.9]], 0.085, 0.12, 1, G);
      K.dark([tube([-1.9, 1.06, 0.4], [-2.0, 1.86, 0.4], 0.012), tube([-1.9, 1.06, -0.4], [-2.0, 1.66, -0.4], 0.012), tube([-0.6, H.R(-0.6), 0.3], [-0.68, H.R(-0.6) + 0.5, 0.3], 0.012)]);
      wing(K, { x: -2.16, y: 1.34, w: 1.0, chord: 0.42, tilt: -0.12, foot: 1.0, zs: 0.6, c: 0x121317, end: 0x121317, second: false, look: { paint: 0.45, rough: 0.3, metal: 0.3 } }); K.tint(mirrors(H, 0.56), nv, { rough: 0.25 });
      for (const s of [1, -1]) for (let k = 0; k < 2; k++) { const x0 = -0.6 - k * 0.15, tip = [x0 - 0.14, 0.24, s * 1.14]; K.steel(tube([x0, 0.3, s * 0.86], tip, 0.055, 0.06, 10)).blued(tube([x0 - 0.1, 0.257, s * 1.06], tip, 0.064, 0.066, 10)).dark(ball(0.052, ...tip, 1, 1, 1, 8)); if (!k) K.flame(tip, [-0.5, 0.2, s], 0.1, 0.8); }
    },
  }),
  car({ // a track-day hypercar, clawed
    name: 'Vicious', color: 0x86d400, finish: [0.26, 0.35, 0], flake: 0.05, tint: [0x060a08, 0.55], flop: 0xf0f020, tyre: 'mesh', rim: 0x18191d, wheelie: 0.06, shake: 0.7, mix: [0.2, 0, 1.25, 1],
    body: {
      bulge: 0.06, lift: 0.03, glass: { screen: [0.1, 0.98], back: [-1.42, -0.58], side: [[-0.34, 0.8]], pillar: 0.06 }, wheels: [{ x: 1.44, r: 0.39, ra: 0.43, flare: 0.08, haunch: 0.2, w: 1.1, out: 0.04 }, { x: -1.36, r: 0.44, ra: 0.49, flare: 0.12, haunch: 0.15, w: 1.8, out: 0.05 }],
      W: [[2.5, 0.7], [2.36, 0.86], [1.4, 0.95], [0.4, 0.93], [-0.5, 0.97], [-1.36, 1.0], [-2.2, 0.97], [-2.36, 0.92]], S: [[2.5, 0.2], [2.3, 0.15], [0, 0.15], [-2, 0.2], [-2.36, 0.38]], B: [[2.5, 0.34], [1.4, 0.56], [0.4, 0.64], [-0.6, 0.73], [-1.4, 0.78], [-2.36, 0.8]], D: [[2.5, 0.37], [1.4, 0.68], [0.95, 0.71], [0, 0.77], [-1.2, 0.86], [-2.36, 0.88]],
      Cb: [[2.5, 0.56], [1.4, 0.72], [0.95, 0.78], [0, 0.8], [-1.2, 0.74], [-2.36, 0.72]], Cr: [[2.5, 0.36], [1.4, 0.5], [1.0, 0.62], [0, 0.47], [-0.55, 0.47], [-1.4, 0.56], [-2.36, 0.6]], R: [[2.5, 0.39], [1.4, 0.74], [1.02, 0.8], [0.04, 1.12], [-0.45, 1.13], [-1.5, 0.98], [-2.36, 0.92]],
    },
    art(A, H) {
      const bk = CARB;
      // A carbon blade down the bonnet, carbon roof and engine deck
      A.top((g) => g.poly([[2.5, -0.1], [2.5, 0.1], [1.0, 0.52], [1.0, -0.52]], bk, CARBON).both((s) => g.poly([[2.2, s * 0.02], [1.2, s * 0.06], [1.2, s * 0.26]], 0x86d400).poly([[2.44, s * 0.56], [1.5, s * 0.62], [1.42, s * 0.7], [2.36, s * 0.66]], 0xe8f6ff, LED)).poly([[0.1, -1.5], [0.1, 1.5], [-0.6, 1.5], [-1.1, 0.56], [-3, 0.5], [-3, -0.5], [-1.1, -0.56], [-0.6, -1.5]], bk, CARBON));
      // Three claw marks on the door, three on the haunch
      A.side((g) => { g.rect(-3, 0, 3, 0.3, bk, CARBON); for (const [x0, n] of [[0.5, 3], [-0.9, 3]]) for (let k = 0; k < n; k++) { const x = x0 - k * 0.22; g.poly([[x, 0.36], [x - 0.07, 0.36], [x + 0.2, 0.82 - k * 0.04], [x + 0.26, 0.82 - k * 0.04]], bk, CARBON); } g.blob([[-0.34, 0.44], [-0.5, 0.7], [-0.86, 0.72], [-0.74, 0.44]], 0x050506, PLASTIC); });
      A.glaze(H, { c: 0x040506 }).shuts(H, [[-0.42, 0.06], [0.84, -0.12]])
        .front((g) => g.rect(-0.84, 0.16, 0.84, 0.3, 0x08080a, PLASTIC, 0.15).mesh(-0.8, 0.17, 0.8, 0.29, 0.05, 0.01, 0x24262b)).rear((g) => g.rect(-0.96, 0.42, 0.96, 0.9, 0x08080a, PLASTIC, 0.25).mesh(-0.9, 0.44, 0.9, 0.66, 0.08, 0.012, 0x23262c).both((s) => g.rect(s * 0.4, 0.72, s * 0.92, 0.78, 0xff1a10, LED)));
    },
    build(K, H, G) {
      cabin(K, H, { a: -0.3, b: 0.94, cage: 0x202126, helmet: 0x86d400, suit: 0x101116, lean: 0.34 });
      G.pane(lens(H, 1.38, 2.47, 0.3, 0.62, 0.012), 0x1c2026, 0.06);
      // The engine, under glass: a block, red covers, eight bright trumpets, and a brace across it
      { const by = (x) => H.edge(x) - 0.12;
        K.iron(box(0.74, 0.1, 0.46, 0.03, -1.0, by(-1.0) - 0.04, 0)).tint(both((s) => box(0.66, 0.07, 0.15, 0.025, -1.0, by(-1.0) + 0.03, s * 0.2, 0, 0, s * 0.3)), 0xc81810, { rough: 0.3 }).chrome(both((s) => range(4, (k) => cone(0.05, 0.03, 0.09, -0.74 - k * 0.17, by(-1.0) + 0.07, s * 0.07, 'y', 10)))).carbon([tube([-0.66, by(-0.66) + 0.08, -0.5], [-1.36, by(-1.36) + 0.08, 0.5], 0.022), tube([-0.66, by(-0.66) + 0.08, 0.5], [-1.36, by(-1.36) + 0.08, -0.5], 0.022)]); }
      K.carbon(H.arches.map((q) => arch(H, q, 0.05, 0.1)), { crease: 0.9 }).dark(louvres(H, 1.44, 4, 0.22, 0.1));
      splitter(K, H, { reach: 0.24, back: 0.6, y: 0.13, stays: 0.5, canards: 2 }); K.carbon(skirt(H, -0.76, 0.92, 0.1, 0.16)); diffuser(K, H, { y: 0.24, w: 0.8, len: 0.6, n: 6 });
      // Roof scoop, and a wing hung from swan necks
      K.carbon([box(0.6, 0.12, 0.34, 0.04, -0.3, H.R(-0.3) + 0.03, 0, -0.06), ...both((s) => fin([[-0.5, H.R(-0.5) - 0.02], [-1.9, H.R(-1.9) + 0.16], [-2.1, H.R(-2.1) + 0.12], [-2.0, H.R(-2.0) - 0.02]], 0.03, s * 0.56, 0.008))]).dark(box(0.03, 0.08, 0.28, 0.01, 0.0, H.R(-0.3) + 0.06, 0));
      wing(K, { x: -2.02, y: 1.5, w: 1.14, chord: 0.52, tilt: -0.16, foot: 0.9, zs: 0.42, c: 0x121317, end: 0x121317, second: true, lean: 0.5, swan: true, look: { paint: 0.45, rough: 0.3, metal: 0.3 } });
      K.dark(mirrors(H, 0.72, 0.24)).tint(hook(2.66, 0.34, 0.26, 0.06), RED); pipes(K, [[-2.44, 0.52, 0.16], [-2.44, 0.52, -0.16]], 0.12, 0.26, 1.4); K.heat(both((s) => ring(0.1, 0.018, -2.575, 0.52, s * 0.16, 'x', 18, 6)), 0xff6a1a);
    },
  }),
  car({ // a single-seater: pink at the nose, navy at the tail
    name: 'Apex', color: 0xe8247c, finish: [0.26, 0.3, 0], flake: 0.05, flop: 0xffa050, tyre: 'slick', rim: 0xe8247c, wheelie: 0.05, shake: 1.1,
    body: {
      wheels: [{ x: 1.5, r: 0.45, z: 0.94, w: 1.5 }, { x: -1.46, r: 0.48, z: 0.92, w: 2.1 }],
      W: [[2.46, 0.1], [2.2, 0.17], [1.4, 0.27], [0.7, 0.37], [0.2, 0.43], [-0.6, 0.43], [-1.6, 0.3], [-2.2, 0.18]], S: [[2.46, 0.34], [1.5, 0.26], [0.6, 0.16], [-1.6, 0.18], [-2.2, 0.34]], B: [[2.46, 0.44], [1.5, 0.56], [0.6, 0.66], [-0.4, 0.7], [-1.6, 0.62], [-2.2, 0.5]], D: [[2.46, 0.46], [1.5, 0.6], [0.6, 0.73], [-0.4, 0.77], [-1.6, 0.68], [-2.2, 0.54]],
      Cb: [[2.46, 0.07], [1.5, 0.2], [0.6, 0.31], [-0.4, 0.33], [-1.6, 0.18], [-2.2, 0.1]], Cr: [[2.46, 0.04], [1.5, 0.12], [0.6, 0.22], [-0.3, 0.18], [-0.6, 0.15], [-1.6, 0.08], [-2.2, 0.04]], R: [[2.46, 0.48], [1.5, 0.64], [0.7, 0.79], [0.3, 0.8], [-0.3, 0.84], [-0.44, 1.3], [-0.62, 1.32], [-1.6, 0.9], [-2.2, 0.58]],
    },
    art(A) {
      const pk = 0xe8247c, nv = 0x0e1648, wh = 0xf6f2ea;
      A.top((g) => { g.fade(0.5, -1.1, pk, nv).rect(0.42, -0.25, -0.3, 0.25, 0x08080a, PLASTIC).text('5', 1.5, 0, 0.3, wh, { wide: 1.2 }); g.both((s) => g.line([[2.46, s * 0.07], [0.6, s * 0.3], [-0.3, s * 0.9], [-1.2, s * 0.98]], 0.03, wh).seam([-0.7, s * 0.06], [-2.1, s * 0.05]).vents(-0.5, 0.2, s * 0.6, s * 0.84, 6, -0.04)); g.seam([1.72, -0.3], [1.72, 0.3]).seam([0.5, -0.4], [0.5, 0.4]).dots([[1.66, 0.12], [1.66, -0.12], [0.56, 0.2], [0.56, -0.2]], 0.016); })
        .side((g) => g.fade(0.5, -1.1, pk, nv).line([[2.46, 0.42], [0.6, 0.56], [-0.4, 0.5], [-2.2, 0.44]], 0.035, wh).text('5', -1.1, 0.9, 0.36, wh, { wide: 1.2 }).text('APEX', 0.16, 0.42, 0.13, wh, { wide: 1.4 }).rect(-3, 0, 3, 0.22, COAL, PLASTIC).seam([1.72, 0.3], [1.72, 0.7]).seam([-0.66, 0.26], [-0.74, 0.86]).dots(range(6, (k) => [-0.9 - k * 0.2, 0.3]), 0.014));
    },
    build(K, H, G) {
      const pk = 0xe8247c, nv = 0x0e1648, wh = 0xf6f2ea, gloss = { rough: 0.24 };
      // Floor, with a stepped edge, and side pods
      K.carbon([plate([[1.0, -0.5], [1.0, 0.5], [0.72, 0.98], [-0.86, 1.02], [-1.0, 0.6], [-2.1, 0.5], [-2.1, -0.5], [-1.0, -0.6], [-0.86, -1.02], [0.72, -0.98]], 0.05, 0.14), ...both((s) => [fin([[0.9, 0.16], [0.86, 0.5], [0.5, 0.56], [0.46, 0.16]], 0.025, s * 0.62), fin([[0.7, 0.16], [0.68, 0.36], [0.2, 0.38], [0.16, 0.16]], 0.02, s * 0.99)])]);
      // Each pod: a wide shallow mouth, a rounded shoulder, a cut-away underneath, and a top that falls away to the tail. Rows are [x, half width, top, bottom, undercut]
      K.paint(both((s) => loft([[0.66, 0.84, 0.66, 0.3, 0.1], [0.4, 0.96, 0.69, 0.25, 0.14], [0, 0.98, 0.67, 0.22, 0.12], [-0.4, 0.93, 0.61, 0.21, 0.08], [-0.8, 0.77, 0.52, 0.2, 0.04], [-1.15, 0.52, 0.42, 0.2, 0.02], [-1.42, 0.34, 0.36, 0.22, 0]].map(([x, z, top, low, cut]) => [[top, 0.2], [top, Math.max(0.21, z - 0.1)], [top - 0.03, z - 0.03], [top - 0.1, z], [lerp(low, top, 0.28), z], [low + 0.04, z - cut], [low, z - cut - 0.05], [low, 0.2]].map(([y, w]) => [x, y, s * w])))), { crease: 0.9 })
        .dark(both((s) => box(0.04, 0.2, 0.46, 0.05, 0.665, 0.49, s * 0.55))).carbon(both((s) => box(0.05, 0.02, 0.5, 0.006, 0.67, 0.375, s * 0.55)));
      // Front wing: three stacked blades between pink end plates. Rear wing in navy, edged white
      for (const s of [1, -1]) {
        K.tint(fin([[2.8, 0.16], [2.76, 0.32], [2.5, 0.42], [2.06, 0.46], [2.0, 0.16]], 0.035, s * 1.12, 0.01), pk, gloss).tint(fin([[2.8, 0.1], [2.8, 0.16], [2.0, 0.16], [2.0, 0.1]], 0.04, s * 1.12, 0.008), nv, gloss).tint(box(0.62, 0.014, 0.044, 0.004, 2.4, 0.22, s * 1.12), wh).carbon(box(0.56, 0.02, 0.2, 0.006, 2.38, 0.105, s * 1.2));
      }
      { const cf = { paint: 0.45, rough: 0.3, metal: 0.3 }, span = (x, y, chord, tilt, sw) => range(9, (i) => { const u = (i / 8) * 2 - 1; return { z: u * 1.1, x: x - sw * u * u, y: y + 0.04 * (1 - u * u), chord, tilt }; });
        wing(K, { x: 2.84, y: 0.17, w: 1.1, chord: 0.36, tilt: -0.05, foot: 0.4, zs: 0.1, lean: -0.34, c: 0x1b1d22, second: false, plates: false, sweep: 0.22, look: cf, strut: { c: pk, rough: 0.24 } });
        K.carbon([...foil(span(2.52, 0.27, 0.2, -0.36, 0.2), { thick: 0.1 }), ...foil(span(2.38, 0.36, 0.16, -0.62, 0.18), { thick: 0.1 }), ...foil(span(2.27, 0.44, 0.12, -0.86, 0.16), { thick: 0.1 })]); }
      // Turning vanes ahead of the side pods, a diffuser, a beam wing under the main one and its flap actuator
      K.carbon(both((s) => [fin([[1.1, 0.19], [1.06, 0.5], [0.8, 0.56], [0.76, 0.19]], 0.02, s * 0.47), fin([[1.0, 0.19], [0.97, 0.43], [0.78, 0.47], [0.74, 0.19]], 0.018, s * 0.56), fin([[0.92, 0.19], [0.9, 0.37], [0.76, 0.4], [0.72, 0.19]], 0.016, s * 0.65)]));
      diffuser(K, H, { y: 0.2, w: 0.44, len: 0.46, rise: 0.15, n: 5 });
      K.carbon(foil(range(5, (i) => ({ z: (i / 4) * 1.3 - 0.65, x: -2.02, y: 0.76, chord: 0.24, tilt: -0.3 })), { thick: 0.1 })).dark(box(0.16, 0.05, 0.07, 0.015, -2.22, 1.36, 0))
        .tint(both((s) => box(0.6, 0.016, 0.008, 0.002, -2.32, 1.24, s * 0.948)), wh).dark(both((s) => range(3, (k) => box(0.2, 0.012, 0.008, 0.002, -2.3 - k * 0.04, 1.42 + k * 0.03, s * 0.948, -0.08))));
      K.dark([sweep([[0.0, 0.84, 0.21], [-0.28, 0.9, 0.21], [-0.4, 0.93, 0], [-0.28, 0.9, -0.21], [0.0, 0.84, -0.21]], 0.05, 14, 7), ...both((s) => tube([1.2, 0.68, s * 0.07], [1.17, 0.9, s * 0.07], 0.006, 0.004, 4))], { rough: 0.8 });
      wing(K, { x: -1.98, y: 1.26, w: 0.92, chord: 0.5, tilt: -0.2, foot: 0.4, zs: 0.16, c: nv, end: nv });
      K.tint(fin([[-0.6, 1.3], [-1.3, 1.24], [-1.96, 1.2], [-1.96, 0.8], [-0.9, 0.9]], 0.022, 0, 0.006), nv, gloss); K.tint(box(0.03, 0.03, 1.84, 0.01, -1.96, 1.3, 0), wh).tail(box(0.04, 0.14, 0.2, 0.02, -2.4, 0.46, 0)).dark(box(0.4, 0.2, 0.2, 0.03, -2.2, 0.44, 0)).carbon(box(0.5, 0.03, 1.0, 0.01, -2.2, 0.62, 0, -0.1));
      // Suspension arms
      K.carbon(both((s) => [[1.5, 0.45, 1.86, 0.24], [1.5, 0.45, 1.16, 0.32], [1.5, 0.3, 1.5, 0.2], [-1.46, 0.49, -1.02, 0.34], [-1.46, 0.49, -1.86, 0.26], [-1.46, 0.3, -1.4, 0.2]].map(([wx, wy, bx, bz]) => tube([bx, wy > 0.4 ? 0.5 : 0.34, s * bz], [wx, wy + 0.04, s * 0.84], 0.036).scale(1, 0.55, 1).translate(0, (wy > 0.4 ? 0.5 : 0.34) * 0.45, 0))));
      // Driver, a pink halo, the air box and its camera
      K.tint(ball(0.21, -0.08, 0.98, 0, 1.08, 1, 0.96, 20), nv, { rough: 0.2, crease: 1 }).add(ball(0.19, -0.02, 0.985, 0, 0.96, 0.46, 0.94, 18), { c: 0x2a50c8, rough: 0.08, metal: 0.6, crease: 1 }).dark(plate(soften([[0.42, 0], [0.3, 0.22], [-0.24, 0.24], [-0.3, 0], [-0.24, -0.24], [0.3, -0.22]], 20), 0.03, 0.8));
      K.tint([...both((s) => sweep([[-0.34, 0.92, s * 0.28], [0.0, 1.12, s * 0.28], [0.32, 1.08, s * 0.16], [0.46, 1.02, 0]], 0.045, 12, 10)), tube([0.46, 1.02, 0], [0.6, 0.78, 0], 0.04)], pk, { rough: 0.22, crease: 1 }).tint(ring(0.105, 0.032, -0.37, 1.17, 0, 'x', 18, 6).scale(1, 1, 1.22), nv, gloss).dark([ball(0.12, -0.4, 1.17, 0, 0.5, 1, 1, 14), box(0.2, 0.05, 0.3, 0.02, -0.5, 1.4, 0), box(0.06, 0.1, 0.05, 0.01, -0.5, 1.35, 0)]);
      // Three short pipes each side, blued by the heat
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const a = -0.9 - k * 0.22, tip = [a - 0.2, 0.92, s * 0.4]; K.blued(sweep([[a, 0.62, s * 0.2], [a - 0.03, 0.7, s * 0.31], [a - 0.1, 0.83, s * 0.38], tip], [0.045, 0.058], 9, 10)).dark(ball(0.048, ...tip, 1, 1, 1, 8)); K.flame(tip, [-0.7, 0.7, s * 0.3], 0.075, 0.62); }
      K.tint(both((s) => box(0.06, 0.1, 0.22, 0.03, 0.5, 0.88, s * 0.48)), pk).dark(both((s) => tube([0.5, 0.76, s * 0.3], [0.5, 0.86, s * 0.42], 0.02))); pipes(K, [[-2.34, 0.64, 0]], 0.09, 0.22, 1.5);
    },
  }),
  ...BIKE_STYLES, // the two motorbikes, see bikes.js
  ...MX_STYLES, // and six for motocross, see mx.js
];
