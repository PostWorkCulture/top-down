import { MOVE, TAU, ball, both, box, coil, cone, cyl, fin, lathe, mirror, plate, range, ring, soften, spike, sweep, tube } from './kit.js';
import { shell, topGlass } from './body.js';
import { CARBON, GLASS, GOLD, LED, PLASTIC } from './art.js';
import { apron, arch, arches, armour, blower, bumper, diffuser, guard, hook, lamps, lightbar, louvres, mirrors, pipes, rig, skirt, along, splitter, wing } from './parts.js';

// The twelve cars, each built in code from the look chosen for it: a real rally car, a show car,
// a monster truck. Each still has one big idea you can spot from the race camera: mandibles,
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
      lift: 0.1, wheels: [{ x: 1.38, r: 0.46, ra: 0.53, flare: 0.07, haunch: 0.06, w: 1.2, out: 0.02 }, { x: -1.3, r: 0.46, ra: 0.53, flare: 0.08, haunch: 0.05, w: 1.25, out: 0.02 }],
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
      A.glaze(H, { screen: [0.17, 0.85], back: [-2.02, -1.6], side: [[-0.62, 0.7], [-1.5, -0.72]], cage: true }).shuts(H, [[0.74, 0.04], [-0.66, 0.02]], [0.92, 2.1, 0.72, 0.62]);
      A.side((g) => g.number('1', 0.14, 0.86, 0.27, blue, 0xffffff))
        .front((g) => g.rect(-0.7, 0.54, 0.7, 0.72, 0x08080a, PLASTIC).mesh(-0.66, 0.56, 0.66, 0.7, 0.06, 0.012, 0x26282d).both((s) => blade(g, s, 0.34, 0.76, 0.84, 0.8, 0.06)))
        .rear((g) => g.rect(-0.86, 0.8, 0.86, 1.04, 0x08080a, PLASTIC).both((s) => g.rect(s * 0.46, 0.84, s * 0.8, 1.0, 0xff1808, LED)));
    },
    build(K, H) {
      const blue = 0x1436b4, [f] = H.wheels;
      K.carbon(H.arches.map((q) => arch(H, q, 0.07, 0.13)), { crease: 0.9 }).dark(skirt(H, -0.66, 0.74, 0.05, 0.4, 0.08)); splitter(K, H, { reach: 0.13, back: 0.4, y: 0.4, stays: 0, canards: 1 });
      // Four rally lamps in a black cowl on the leading edge of the bonnet
      K.dark(box(0.38, 0.2, 1.44, 0.08, 1.98, 1.1, 0), { rough: 0.45 }); lamps(K, [[2.16, 1.115, 0.2], [2.16, 1.115, -0.2], [2.16, 1.115, 0.55], [2.16, 1.115, -0.55]], 0.15, 0.12);
      // Roof scoop, a tall wing, mud flaps
      K.tint(box(0.56, 0.11, 0.5, 0.05, -0.08, H.R(-0.08) + 0.04, 0), blue, { rough: 0.25 }).dark(box(0.03, 0.07, 0.42, 0.01, 0.205, H.R(-0.08) + 0.045, 0));
      wing(K, { x: -1.92, y: 1.98, w: 1.04, chord: 0.52, foot: 1.2, zs: 0.6, c: 0x121317, end: blue });
      K.tint(both((s) => H.wheels.map((q) => box(0.03, 0.36, 0.34, 0.01, q.x - q.ra - 0.02, 0.36, s * (H.side(q.x - q.ra, 0.6) - 0.12)))), RED, { rough: 0.5 });
      K.dark(mirrors(H, 0.62)).tint(hook(2.32, 0.5, 0.36), RED); pipes(K, [[-2.2, 0.5, 0.34]], 0.1);
    },
  }),
  car({ // a blown drag coupe
    name: 'Mustwang', color: 0x8c0609, flop: 0xff5a30, tyre: 'drag', rim: 0xd8d6d0, wheelie: 0.26, shake: 1.6, mix: [0.2, 0, 1.25, 1],
    body: {
      lift: 0.08, bulge: 0.1, wheels: [{ x: 1.5, r: 0.43, ra: 0.5, flare: 0.05, haunch: 0.1, w: 1.25, out: 0.05 }, { x: -1.42, r: 0.5, ra: 0.57, flare: 0.1, haunch: 0.14, w: 1.8, out: 0.09 }],
      W: [[2.52, 0.6], [2.44, 0.84], [2.15, 0.97], [1.5, 1.0], [0.4, 0.965], [-0.6, 0.97], [-1.42, 1.02], [-2.2, 0.975], [-2.42, 0.91], [-2.48, 0.85]], S: [[2.52, 0.34], [2.25, 0.2], [0, 0.19], [-2, 0.22], [-2.48, 0.34]],
      B: [[2.52, 0.7], [2.38, 0.79], [1.5, 0.85], [0.4, 0.87], [-0.6, 0.9], [-1.42, 0.94], [-2.2, 0.94], [-2.48, 0.89]], D: [[2.52, 0.72], [2.36, 0.83], [1.5, 0.92], [0.7, 0.955], [-0.5, 0.97], [-1.5, 1.0], [-2.2, 0.99], [-2.48, 0.92]],
      Cb: [[2.52, 0.5], [1.5, 0.7], [0.7, 0.8], [-0.4, 0.84], [-1.4, 0.8], [-2.2, 0.72], [-2.48, 0.68]], Cr: [[2.52, 0.3], [1.5, 0.42], [0.74, 0.7], [0.05, 0.6], [-0.8, 0.57], [-1.6, 0.58], [-2.2, 0.5], [-2.48, 0.42]],
      R: [[2.52, 0.74], [2.36, 0.855], [1.5, 0.955], [0.78, 0.99], [0.12, 1.26], [-0.35, 1.32], [-0.9, 1.28], [-1.72, 1.03], [-2.2, 1.0], [-2.48, 0.93]],
    },
    art(A, H) {
      // Twin cream stripes, nose to tail, over a carbon tail
      A.top((g) => g.rect(-3, -1.5, -2.0, 1.5, CARB, CARBON).both((s) => g.rect(-3, s * 0.07, 3, s * 0.4, CREAM)))
        .glaze(H, { screen: [0.1, 0.76], back: [-1.6, -0.92], side: [[-1.3, 0.55]], cage: true }).shuts(H, [[-0.62, -0.05], [0.72, 0.05]], [0.84, 2.38, 0.74, 0.62]);
      A.side((g) => g.rect(-3, 0, 3, 0.38, COAL, PLASTIC).number('8', 0.02, 0.7, 0.26, CREAM, 0x8c0609))
        // Its own face: one slim blade of light a side, over a wide low mouth
        .front((g) => g.both((s) => g.rect(s * 0.07, 0, s * 0.4, 2, CREAM)).poly([[-0.82, 0.66], [0.82, 0.66], [0.64, 0.42], [-0.64, 0.42]], 0x08080a, PLASTIC).mesh(-0.8, 0.44, 0.8, 0.64, 0.07, 0.012, 0x25272c).both((s) => blade(g, s, 0.14, 0.7, 0.92, 0.75)))
        .rear((g) => g.both((s) => g.rect(s * 0.07, 0, s * 0.4, 2, CREAM)).rect(-0.9, 0.7, 0.9, 0.94, 0x08080a, PLASTIC).rect(-0.84, 0.8, 0.84, 0.85, 0xff1408, LED).both((s) => g.rect(s * 0.62, 0.75, s * 0.84, 0.9, 0xff1408, LED)));
    },
    build(K, H) {
      const red = 0x8c0609;
      K.carbon(H.arches.map((q) => arch(H, q, 0.1, 0.16)), { crease: 0.9 }).dark(louvres(H, 1.5, 4, 0.24, 0.11));
      blower(K, 1.3, 0.92, { scoop: 0xc8120a, size: 0.9, pipes: 0 });
      splitter(K, H, { reach: 0.2, back: 0.5, y: 0.2, stays: 0.5, canards: 1 }); K.carbon(skirt(H, -0.78, 0.9, 0.09, 0.2)); diffuser(K, H, { y: 0.26, w: 0.72 });
      K.tint(mirrors(H, 0.5), red, { rough: 0.25 }).tint(hook(2.62, 0.4, 0.3), RED);
      // Three pipes out of each sill, blued at the tips
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const x = -0.48 - k * 0.14, tip = [x - 0.14, 0.24, s * 1.17]; K.steel(tube([x, 0.3, s * 0.86], tip, 0.052, 0.058, 10)).blued(tube([x - 0.1, 0.257, s * 1.08], tip, 0.062, 0.064, 10)).dark(ball(0.05, ...tip, 1, 1, 1, 8)); if (k === 1) K.flame(tip, [-0.5, 0.2, s], 0.11, 0.8); }
      // Ducktail, in the tail's carbon and stripes
      K.paint(fin([[-1.98, 1.02], [-2.3, 1.16], [-2.66, 1.42], [-2.72, 1.4], [-2.52, 0.98]], 1.9, 0, 0.02), { crease: 0.4 });
    },
  }),
  car({ // a coachbuilt show car with a watch for an engine
    name: 'Le Mental', color: 0x061e80, flop: 0x2a90ff, tyre: 'wire', rim: 0xd4a53c, wheelie: 0.03, shake: 0.4, mix: [0.22, 0, 1.25, 1],
    body: {
      lift: 0.03, bulge: 0.08, wheels: [{ x: 1.6, r: 0.4, ra: 0.435, flare: 0.03, haunch: 0.3, w: 0.95, out: 0.01 }, { x: -1.5, r: 0.43, ra: 0.465, flare: 0.05, haunch: 0.3, w: 1.15, out: 0.01 }],
      W: [[2.7, 0.62], [2.58, 0.86], [2.2, 0.99], [1.6, 1.03], [0.5, 0.93], [-0.5, 0.97], [-1.5, 1.05], [-2.4, 1.0], [-2.7, 0.88]], S: [[2.7, 0.2], [2.4, 0.13], [0, 0.13], [-2.2, 0.16], [-2.7, 0.36]],
      B: [[2.7, 0.32], [2.3, 0.42], [1.6, 0.54], [0.4, 0.5], [-0.6, 0.55], [-1.5, 0.6], [-2.7, 0.62]], D: [[2.7, 0.35], [2.3, 0.48], [1.6, 0.66], [0.5, 0.56], [-0.6, 0.62], [-1.5, 0.75], [-2.7, 0.66]],
      Cb: [[2.7, 0.4], [1.6, 0.46], [1.0, 0.56], [0.3, 0.62], [-0.6, 0.56], [-1.5, 0.46], [-2.7, 0.28]], Cr: [[2.7, 0.2], [1.6, 0.26], [1.0, 0.36], [0.3, 0.4], [-0.6, 0.36], [-1.5, 0.3], [-2.7, 0.1]],
      R: [[2.7, 0.37], [2.2, 0.48], [1.5, 0.6], [1.2, 0.67], [0.6, 0.99], [0.15, 1.08], [-0.4, 1.04], [-1.4, 0.86], [-2.7, 0.7]],
    },
    art(A, H) {
      const or = 0xec6408, gold = 0xd9ab45, dome = topGlass(H, -0.62, 1.2, 0.02), bay = soften([[-0.84, 0], [-0.92, 0.26], [-1.4, 0.3], [-1.84, 0.2], [-1.9, 0], [-1.84, -0.2], [-1.4, -0.3], [-0.92, -0.26]], 40);
      A.top((g) => {
        // A glass dome over cream seats, trimmed in gold
        g.poly(dome, 0x070a10, GLASS).within(dome, () => g.both((s) => g.blob([[0.3, s * 0.07], [0.3, s * 0.3], [-0.2, s * 0.32], [-0.46, s * 0.2], [-0.2, s * 0.07]], 'rgba(228,216,192,.82)', GLASS)).rect(0.36, -1, 0.5, 1, 'rgba(18,14,10,.9)', GLASS).poly([[-0.6, 0.02], [-0.6, 0.3], [1.2, -0.3], [1.2, -0.56]], 'rgba(170,205,255,.16)', GLASS)).line([...dome, dome[0]], 0.03, gold, GOLD);
        // The engine cover is a window on the movement
        g.poly(bay, 0x120d06, GLASS).within(bay, () => { for (const [x, z, r] of [[-1.1, 0.19, 0.16], [-1.1, -0.19, 0.16], [-1.5, 0.17, 0.13], [-1.5, -0.17, 0.13], [-1.74, 0.07, 0.09], [-1.74, -0.07, 0.09]]) g.disc(x, z, r, 0x7a5a20, GOLD).hoop(x, z, r, 0.03, gold, GOLD).disc(x, z, r * 0.32, gold, GOLD); }).line([...bay, bay[0]], 0.03, gold, GOLD);
        g.rect(-3, -0.03, 3, 0.03, or).both((s) => g.line([[2.5, s * 0.5], [2.34, s * 0.7], [1.98, s * 0.86]], 0.045, 0xfff3d6, LED));
      }).glaze(H, { side: [[-0.55, 1.05]], c: 0x070a10, pillar: 0.02 });
      A.side((g) => g.rect(-3, 0, 3, 0.2, COAL, PLASTIC).blob([[-0.46, 0.5], [-0.9, 0.62], [-1.24, 0.5], [-0.9, 0.36]], 0x05060a, PLASTIC).text('24', 0.34, 0.4, 0.2, gold))
        .front((g) => g.rect(-0.03, 0, 0.03, 2, or).rect(-0.6, 0.17, 0.6, 0.27, 0x08080a, PLASTIC)).rear((g) => g.rect(-0.96, 0.36, 0.96, 0.58, 0x08080a, PLASTIC).both((s) => g.rect(s * 0.4, 0.49, s * 0.92, 0.54, 0xff1a10, LED)));
    },
    build(K, H) {
      const or = 0xec6408, gold = { c: 0xd6a53c, rough: 0.22, metal: 0.95 };
      // A slim fin of clear orange from the dome to the wing
      K.tint(fin([[0.06, 1.1], [-2.2, 1.3], [-2.44, 1.3], [-2.42, 0.76], [-1.3, 0.9]], 0.04), or, { rough: 0.12 });
      wing(K, { x: -2.2, y: 1.32, w: 1.1, chord: 0.42, tilt: -0.1, foot: 0.72, zs: 0.5, c: 0xeadfc8, second: false, plates: false, strut: gold });
      K.gold([apron(H, 2.8, 2.05, 0.04, 0.16, 0.025), ...skirt(H, -0.9, 1.04, 0.0, 0.15, 0.025)]).tint(mirrors(H, 0.9, 0.14), 0x061e80, { rough: 0.25 });
      // The movement: brass wheels that turn
      for (const [x, z, r] of [[-1.1, 0.19, 0.15], [-1.1, -0.19, 0.15], [-1.5, 0.17, 0.12], [-1.5, -0.17, 0.12]]) {
        const y = H.R(x) + 0.015; K.brass([cyl(r, 0.03, x, y, z, 'y', 16), ...range(10, (k) => box(0.06, 0.03, 0.045, 0.005, r, 0, 0).rotateY((k / 10) * TAU).translate(x, y, z))], { move: MOVE.spinY(x, y, z) }).gold(cyl(r * 0.34, 0.05, x, y, z, 'y', 10));
      }
      // Twin jets, blue when lit
      for (const z of [0.2, -0.2]) K.gold(cyl(0.12, 0.22, -2.76, 0.5, z, 'x', 18)).dark(cyl(0.095, 0.02, -2.871, 0.5, z, 'x', 16)).flame([-2.87, 0.5, z], [-1, 0.1, 0], 0.16, 1.7, true); K.heat(both((s) => ring(0.1, 0.02, -2.87, 0.5, s * 0.2, 'x', 18, 6)), 0x59b8ff);
    },
  }),
  car({ // a stag beetle: a shell that shifts from wine to green, and mandibles
    name: 'Stag', color: 0x640a22, flop: 0x14c868, tyre: 'petal', rim: 0xb47c36, wheelie: 0.16, shake: 0.9, mix: [0.85, 0, 1.25, 1],
    body: {
      lift: 0.16, bulge: 0.14, wheels: [{ x: 1.32, r: 0.5, z: 1.0, w: 1.25 }, { x: -1.3, r: 0.56, z: 1.03, w: 1.5 }],
      W: [[2.0, 0.34], [1.8, 0.52], [1.3, 0.68], [0.4, 0.78], [-0.6, 0.8], [-1.4, 0.7], [-1.95, 0.5], [-2.1, 0.36]], S: [[2.0, 0.5], [1.6, 0.36], [0, 0.3], [-1.6, 0.38], [-2.1, 0.56]],
      B: [[2.0, 0.66], [1.4, 0.8], [0.5, 0.9], [-0.6, 0.94], [-1.5, 0.9], [-2.1, 0.74]], D: [[2.0, 0.7], [1.4, 0.88], [0.5, 1.0], [-0.6, 1.04], [-1.5, 0.98], [-2.1, 0.78]],
      Cb: [[2.0, 0.2], [1.4, 0.44], [0.6, 0.62], [-0.4, 0.66], [-1.2, 0.56], [-2.1, 0.2]], Cr: [[2.0, 0.1], [1.4, 0.26], [0.8, 0.46], [0.1, 0.5], [-0.6, 0.46], [-1.2, 0.34], [-2.1, 0.1]],
      R: [[2.0, 0.74], [1.5, 0.96], [1.0, 1.14], [0.4, 1.4], [0, 1.47], [-0.5, 1.45], [-1.1, 1.3], [-1.7, 1.06], [-2.1, 0.82]],
    },
    art(A, H) {
      const dome = topGlass(H, -0.9, 1.12, 0.02);
      A.top((g) => g.rect(-0.9, -0.5, -2.0, 0.5, 0x0b0907, PLASTIC).poly(dome, 0x050608, GLASS).within(dome, () => g.poly([[-0.9, 0.04], [-0.9, 0.3], [1.1, -0.2], [1.1, -0.42]], 'rgba(160,200,255,.14)', GLASS)).seam([2.0, 0], [1.14, 0]).both((s) => g.line([[1.97, s * 0.12], [1.84, s * 0.36]], 0.05, 0xeaf6ff, LED)))
        .glaze(H, { side: [[-0.86, 1.0]], c: 0x050608, pillar: 0.02 });
      A.side((g) => g.rect(-3, 0, 3, 0.52, COAL, PLASTIC).text('13', 0.2, 0.8, 0.2, CREAM)).rear((g) => g.both((s) => g.disc(s * 0.2, 0.9, 0.06, 0xff1408, LED)));
    },
    build(K, H) {
      const horn = { c: 0x18130f, rough: 0.2, metal: 0.65, crease: 0.9 }, [f, b] = H.wheels;
      // Mandibles: they close on turbo
      for (const s of [1, -1]) {
        K.add([sweep([[1.6, 0.62, s * 0.26], [2.02, 0.6, s * 0.62], [2.5, 0.58, s * 0.82], [2.94, 0.56, s * 0.7], [3.2, 0.56, s * 0.32]], (t) => 0.16 * (1 - t) ** 0.6 + 0.012, 24, 12),
          ...[[2.36, 0.74, 2.46, 0.52], [2.62, 0.74, 2.7, 0.52], [2.86, 0.66, 2.9, 0.46], [3.04, 0.5, 3.04, 0.34]].map(([x, z, x1, z1]) => spike([x, 0.58, s * z], [x1, 0.58, s * z1], 0.055, 6))], { ...horn, move: MOVE.hinge(1.66, s * 0.3, s * -0.18) });
        K.bronze(ring(0.17, 0.035, 1.66, 0.62, s * 0.3, 'x', 16, 6));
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
    name: 'Scorpion', color: 0xf0b000, flop: 0xffe040, tyre: 'buggy', rim: 0xf0b000, wheelie: 0.22, shake: 1,
    body: {
      hard: true, bulge: 0.03, lift: 0.08, wheels: [{ x: 1.46, r: 0.4, z: 0.98, w: 1.25 }, { x: -1.2, r: 0.66, z: 1.04, w: 2.2 }],
      W: [[1.9, 0.2], [1.6, 0.36], [1, 0.52], [0.2, 0.64], [-0.8, 0.64], [-1.4, 0.5], [-1.6, 0.4]], S: [[1.9, 0.46], [1.4, 0.36], [0, 0.32], [-1.6, 0.44]], B: [[1.9, 0.6], [1, 0.78], [0.2, 0.88], [-0.8, 0.93], [-1.6, 0.86]], D: [[1.9, 0.64], [1, 0.86], [0.2, 0.96], [-0.8, 1.01], [-1.6, 0.93]],
      Cb: [[1.9, 0.12], [1, 0.36], [0.2, 0.48], [-0.8, 0.5], [-1.6, 0.3]], Cr: [[1.9, 0.07], [1, 0.24], [0.2, 0.36], [-0.8, 0.38], [-1.6, 0.2]], R: [[1.9, 0.67], [1.2, 0.9], [0.7, 1.02], [0.1, 1.01], [-0.8, 1.06], [-1.6, 0.96]],
    },
    art(A) {
      A.top((g) => g.rect(0.46, -0.44, -0.66, 0.44, 0x08080a, PLASTIC).poly([[1.9, -0.08], [1.9, 0.08], [0.46, 0.26], [0.46, -0.26]], INK).both((s) => g.poly([[-0.66, s * 0.16], [-0.66, s * 0.5], [-1.6, s * 0.3], [-1.6, s * 0.1]], INK).text('6', 0.06, s * 0.84, 0.4, INK, { wide: 1.3 })))
        .side((g) => g.rect(-3, 0, 3, 0.52, COAL, PLASTIC).poly([[1.9, 0.52], [1.9, 0.66], [0.9, 0.66], [0.6, 0.52]], INK).poly([[-0.5, 0.52], [-0.9, 1.1], [-1.6, 1.1], [-1.6, 0.52]], INK));
    },
    build(K, H) {
      const ye = 0xf0b000, flat = { rough: 0.3, crease: 0.2 }, [f, b] = H.wheels;
      // Side pods with black tops
      K.paint(both((s) => plate(mirror([[0.7, 0.6], [0.46, 1.04], [-0.38, 1.08], [-0.5, 0.6]], s), 0.36, 0.94, 0.05)), { crease: 0.3 }).tint(both((s) => plate(mirror([[0.4, 0.7], [0.28, 0.96], [-0.3, 0.98], [-0.36, 0.7]], s), 0.04, 0.96, 0.01)), INK, flat);
      // Roll cage and suspension
      const F = [0.66, 1.04], T = [0.14, 1.68], B = [-0.74, 1.66], r = 0.06;
      K.dark([...both((s) => [tube([...F, s * 0.52], [...T, s * 0.46], r), tube([...T, s * 0.46], [...B, s * 0.46], r), tube([...B, s * 0.46], [-1.52, 1.0, s * 0.36], r), tube([...B, s * 0.46], [-0.68, 1.02, s * 0.56], r), tube([...T, s * 0.46], [-0.68, 1.02, s * 0.56], 0.045)]), ...[T, B].map((p) => tube([...p, -0.46], [...p, 0.46], r)), tube([...T, 0.46], [...B, -0.46], 0.045),
        ...both((s) => [tube([f.x - 0.06, 0.62, s * 0.34], [f.x, f.r + 0.06, s * 0.9], 0.055), tube([f.x + 0.3, 0.56, s * 0.24], [f.x, f.r - 0.04, s * 0.9], 0.05), tube([-0.96, 0.68, s * 0.5], [b.x, b.r, s * 0.9], 0.085)])], { rough: 0.4 });
      K.tint(both((s) => coil([f.x - 0.1, f.r + 0.1, s * 0.8], [f.x - 0.26, 0.96, s * 0.44], 0.065, 6, 0.02)), ye, { rough: 0.35, metal: 0.4 });
      // Driver
      K.tint(ball(0.22, -0.2, 1.38, 0, 1.08, 1, 0.98, 18), 0xf4f0e4, { rough: 0.2, crease: 1 }).add(ball(0.2, -0.13, 1.39, 0, 0.9, 0.5, 0.93, 16), { c: 0x14161c, rough: 0.08, metal: 0.4, crease: 1 }).tint(box(0.3, 0.32, 0.52, 0.1, -0.28, 1.1, 0), ye).dark(box(0.1, 0.5, 0.56, 0.04, -0.46, 1.2, 0));
      // Engine, and two fat pipes out of the back
      K.iron([box(0.62, 0.3, 0.5, 0.04, -1.22, 1.12, 0), ...both((s) => box(0.54, 0.16, 0.2, 0.03, -1.22, 1.32, s * 0.2, 0, 0, s * 0.5))]);
      for (const s of [1, -1]) { const tip = [-2.2, 1.5, s * 0.34]; K.chrome(sweep([[-1.3, 1.16, s * 0.24], [-1.62, 1.2, s * 0.3], [-1.92, 1.34, s * 0.33], tip], [0.085, 0.11], 10, 14)).dark(ball(0.085, ...tip, 1, 1, 1, 10)); K.flame(tip, [-0.85, 0.5, 0], 0.14, 1.0); }
      // The tail: square links, yellow and black by turns, then the sting
      const arc = [[-1.5, 1.34], [-1.88, 1.64], [-2.12, 2.04], [-2.12, 2.46], [-1.88, 2.8], [-1.48, 2.96], [-1.06, 2.9]], whip = MOVE.sway((v) => Math.max(0, v.y - 1.3) ** 1.3 * 0.26 + Math.max(0, v.x + 1.8) * (v.y > 2 ? 0.14 : 0), 0.6);
      K.dark(sweep(arc.map(([x, y]) => [x, y, 0]), 0.1, 20, 6), { move: whip });
      arc.forEach(([x, y], k) => { const n = arc[Math.min(k + 1, 6)], p = arc[Math.max(k - 1, 0)], a = Math.atan2(n[1] - p[1], n[0] - p[0]), z = 1 - k * 0.06; K.tint(box(0.36 * z, 0.4 * z, 0.5 * z, 0.045, 0, 0, 0).rotateZ(a).translate(x, y, 0), k % 2 ? INK : ye, { ...flat, move: whip }); });
      K.tint(box(0.3, 0.32, 0.36, 0.05, -0.76, 2.82, 0, -0.3), ye, { ...flat, move: whip }).chrome(sweep([[-0.66, 2.8, 0], [-0.36, 2.66, 0], [-0.18, 2.36, 0], [-0.24, 2.02, 0]], [0.15, 0.004], 14, 12), { move: whip });
      // Claws on black arms: two fingers each, black at the tips, that snap on turbo
      for (const s of [1, -1]) {
        const px = 2.06, pz = s * 0.76, at = (pts, a) => mirror(pts.map(([x, y]) => [px + x * Math.cos(a) - y * Math.sin(a), 0.76 + x * Math.sin(a) + y * Math.cos(a)]), s), part = (pts, a, c, turn, t = 0.26) => K.tint(plate(at(pts, a), t, 0.62, 0.05), c, { ...flat, move: MOVE.hinge(px, pz, s * turn) });
        K.dark([tube([1.56, 0.6, s * 0.3], [px, 0.62, pz], 0.075, 0.075, 8), tube([1.3, 0.72, s * 0.34], [px, 0.62, pz], 0.05, 0.05, 6), cyl(0.17, 0.3, px, 0.62, pz, 'y', 8)]);
        part([[0, 0.02], [0.04, 0.3], [0.4, 0.46], [0.82, 0.34], [0.74, 0.13], [0.36, 0.14], [0.12, 0.02]], 0.2, ye, 0.34); part([[0.82, 0.34], [1.2, -0.02], [0.74, 0.13]], 0.2, INK, 0.34, 0.22);
        part([[0.02, -0.02], [0.08, -0.25], [0.36, -0.34], [0.72, -0.25], [0.66, -0.08], [0.34, -0.09], [0.14, 0]], -0.24, ye, -0.34); part([[0.72, -0.25], [1.06, 0.0], [0.66, -0.08]], -0.24, INK, -0.34, 0.22);
      }
      K.lamp(both((s) => box(0.03, 0.07, 0.16, 0.012, 1.72, 0.8, s * 0.2, 0, s * -0.4))).tail(both((s) => box(0.04, 0.1, 0.22, 0.02, -1.62, 0.9, s * 0.18)));
    },
  }),
  car({ // a monster truck: an old cab on a tube frame, twin turbos out in the open
    name: 'Juggernaut', color: 0xe85000, flop: 0xffb030, tyre: 'monster', rim: 0x15161a, base: 0.8, wheelie: 0.1, shake: 2.2,
    body: {
      hard: true, bulge: 0.03, lift: 0.94, wheels: [{ x: 1.42, r: 0.8, z: 1.0, w: 2.1 }, { x: -1.42, r: 0.8, z: 1.0, w: 2.1 }],
      W: [[1.92, 0.5], [1.84, 0.58], [0.76, 0.62], [0.6, 0.8], [-0.62, 0.8], [-0.72, 0.6], [-2.0, 0.6]], S: [[1.92, 0.5], [0.76, 0.44], [0.6, 0.34], [-0.62, 0.34], [-0.72, 0.52], [-2.0, 0.52]],
      B: [[1.92, 0.9], [0.76, 1.0], [0.6, 1.02], [-0.62, 1.04], [-0.72, 0.8], [-2.0, 0.8]], D: [[1.92, 0.95], [0.76, 1.06], [0.6, 1.08], [-0.62, 1.1], [-0.72, 0.84], [-2.0, 0.84]],
      Cb: [[1.92, 0.42], [0.76, 0.52], [0.6, 0.74], [-0.62, 0.76], [-0.72, 0.5], [-2.0, 0.5]], Cr: [[1.92, 0.34], [0.76, 0.42], [0.6, 0.68], [0.3, 0.6], [-0.62, 0.64], [-0.72, 0.4], [-2.0, 0.4]],
      R: [[1.92, 0.98], [1.8, 1.05], [0.74, 1.14], [0.6, 1.18], [0.3, 1.66], [0.14, 1.72], [-0.5, 1.74], [-0.62, 1.66], [-0.72, 0.88], [-2.0, 0.88]],
    },
    art(A, H) {
      const or = 0xe85000, bk = 0x111215;
      A.top((g) => g.rect(0.9, -0.34, 1.76, 0.34, 0x060607, PLASTIC).both((s) => g.poly([[1.92, s * 0.36], [1.92, s * 0.46], [0.76, s * 0.58], [0.76, s * 0.46]], CREAM)).rect(-0.74, -0.44, -1.96, 0.44, 0x0c0c0e, PLASTIC));
      // A cream stripe that dips across the door, black beneath it
      A.side((g) => g.poly([[1.92, 0.8], [1.92, 1.6], [0.6, 1.56], [-0.62, 1.42], [-2.0, 1.52], [-2.0, 0.8]], bk).poly([[1.92, 1.6], [1.92, 1.7], [0.6, 1.66], [-0.62, 1.52], [-2.0, 1.62], [-2.0, 1.52], [-0.62, 1.42], [0.6, 1.56]], CREAM))
        .front((g) => g.rect(-0.6, 0.8, 0.6, 2.0, bk, PLASTIC));
      A.glaze(H, { screen: [0.32, 0.6], back: [-0.62, -0.5], side: [[-0.5, 0.42]], pillar: 0.07, cage: true }).shuts(H, [[0.56, 0], [-0.56, 0]]);
      A.side((g) => g.number('18', 0.02, 1.78, 0.2, CREAM, or));
    },
    build(K, H) {
      const or = 0xe85000, L = H.lift, [f, b] = H.wheels, ey = L + 1.1;
      rig(K, H, { c: or });
      // A tall grille of upright bars, lamps either side, and a tube bumper with tow hooks
      K.dark(box(0.08, 0.6, 0.86, 0.02, 1.95, L + 0.68, 0)).iron([...both((s) => box(0.12, 0.66, 0.08, 0.03, 1.98, L + 0.68, s * 0.45)), box(0.13, 0.09, 0.98, 0.04, 1.98, L + 1.0, 0)]).chrome(range(9, (k) => box(0.03, 0.56, 0.03, 0.008, 2.0, L + 0.67, (k - 4) * 0.092)));
      K.lamp(both((s) => box(0.04, 0.07, 0.24, 0.015, 1.9, L + 0.62, s * 0.66))).iron([sweep([[1.6, L + 0.3, 0.92], [2.2, L + 0.26, 0.88], [2.4, L + 0.26, 0.5], [2.44, L + 0.26, 0], [2.4, L + 0.26, -0.5], [2.2, L + 0.26, -0.88], [1.6, L + 0.3, -0.92]], 0.06, 28, 8),
        sweep([[2.42, L + 0.26, 0.42], [2.46, L + 0.52, 0.36], [2.46, L + 0.52, -0.36], [2.42, L + 0.26, -0.42]], 0.045, 14, 8), ...both((s) => tube([2.0, L + 0.5, s * 0.36], [2.42, L + 0.3, s * 0.4], 0.04))]).tint(both((s) => hook(2.5, L + 0.16, s * 0.3, 0.06)), or);
      // Wedge wings over the tyres: black and louvred at the front, in the body's orange at the back
      for (const s of [1, -1]) {
        K.dark(fin([[f.x + 0.84, 1.66], [f.x + 0.88, 1.84], [f.x + 0.08, 2.0], [0.66, 2.02], [0.62, 1.8], [f.x - 0.47, 1.74], [f.x, 1.72], [f.x + 0.5, 1.68]], 0.46, s * 0.81, 0.03), { rough: 0.3 }).lamp(box(0.04, 0.06, 0.3, 0.015, f.x + 0.87, 1.75, s * 0.81));
        K.iron(range(4, (k) => box(0.07, 0.035, 0.28, 0.01, 1.34 - k * 0.17, 2.03, s * 0.86, 0, 0, 0.5))).tint(box(1.2, 0.02, 0.07, 0.006, 1.24, 2.012, s * 0.66), CREAM);
        K.tint(fin([[-0.7, 1.78], [-0.7, 2.0], [b.x - 0.18, 2.02], [b.x - 0.82, 1.92], [b.x - 0.86, 1.74], [b.x - 0.5, 1.68], [b.x, 1.72], [b.x + 0.47, 1.74]], 0.46, s * 0.81, 0.03), or, { rough: 0.28 }).tint(box(1.4, 0.02, 0.07, 0.006, b.x - 0.02, 2.022, s * 0.68), CREAM);
      }
      // The engine stands out of the bonnet: a turbo each side, with blued pipes
      K.iron(box(0.7, 0.2, 0.5, 0.05, 1.3, ey, 0)).steel(both((s) => box(0.6, 0.12, 0.16, 0.04, 1.3, ey + 0.1, s * 0.2, 0, 0, s * 0.4)));
      for (const s of [1, -1]) {
        K.chrome([cyl(0.15, 0.14, 1.52, ey + 0.16, s * 0.24, 'x', 18), cone(0.15, 0.09, 0.1, 1.64, ey + 0.16, s * 0.24, 'x', 18), ring(0.1, 0.03, 1.7, ey + 0.16, s * 0.24, 'x', 16, 6)]).dark(cyl(0.085, 0.02, 1.7, ey + 0.16, s * 0.24, 'x', 14));
        K.blued(sweep([[1.44, ey + 0.16, s * 0.24], [1.2, ey + 0.2, s * 0.3], [1.0, ey + 0.14, s * 0.26], [0.9, ey + 0.04, s * 0.16]], 0.06, 10, 8));
        // Stacks behind the cab
        const x = -0.8, z = s * 0.7; K.steel(cyl(0.11, 1.5, x, L + 1.3, z, 'y', 16)).iron(cyl(0.135, 0.5, x, L + 1.2, z, 'y', 12)).blued(cyl(0.116, 0.22, x, L + 2.0, z, 'y', 16)).dark(cyl(0.095, 0.02, x, L + 2.112, z, 'y', 12)); K.flame([x, L + 2.11, z], [-0.3, 1, 0], 0.17, 1.3);
      }
      lightbar(K, 0.34, H.R(0.2) + 0.07, 1.1); K.dark(mirrors(H, 0.5)).tail(both((s) => box(0.04, 0.12, 0.2, 0.02, -2.02, L + 0.68, s * 0.46)));
    },
  }),
  car({ // a monster truck with a bull's horns
    name: 'Bonecrusher', color: 0x0a8a26, flop: 0xb0f040, tyre: 'monster', rim: 0x2fd24a, base: 0.8, wheelie: 0.24, shake: 1.8, mix: [0.3, 0, 1.25, 1],
    body: {
      lift: 0.94, bulge: 0.06, wheels: [{ x: 1.42, r: 0.8, ra: 0.93, z: 1.0, w: 2.1, flare: 0.07, haunch: 0.04, bare: true }, { x: -1.42, r: 0.8, ra: 0.93, z: 1.0, w: 2.1, flare: 0.07, haunch: 0.03, bare: true }],
      W: [[2.05, 0.6], [1.95, 0.74], [1.4, 0.8], [0.5, 0.82], [-0.5, 0.82], [-1.4, 0.82], [-2.0, 0.8], [-2.1, 0.74]], S: [[2.05, 0.5], [1.8, 0.42], [0, 0.4], [-2.1, 0.46]],
      B: [[2.05, 0.86], [1.8, 0.94], [0, 1.0], [-2.1, 1.0]], D: [[2.05, 0.9], [1.8, 0.99], [0.9, 1.04], [0, 1.06], [-2.1, 1.05]],
      Cb: [[2.05, 0.5], [1.0, 0.68], [0, 0.72], [-0.6, 0.72], [-2.1, 0.7]], Cr: [[2.05, 0.4], [1.0, 0.6], [0.5, 0.56], [-0.3, 0.56], [-0.62, 0.6], [-0.9, 0.66], [-2.1, 0.66]],
      R: [[2.05, 0.92], [1.8, 1.03], [0.95, 1.08], [0.4, 1.5], [0.1, 1.56], [-0.42, 1.54], [-0.66, 1.1], [-0.8, 1.06], [-2.1, 1.06]],
    },
    art(A, H) {
      const gr = 0x0a8a26, bk = 0x101114;
      A.top((g) => g.rect(0.96, -0.32, 1.72, 0.32, 0x060607, PLASTIC).rect(-0.84, -0.6, -2.0, 0.6, 0x0c0c0e, PLASTIC));
      // Slashes of cream and black raking back along the flanks
      A.side((g) => { [[-0.5, CREAM], [-0.8, bk], [-1.1, CREAM], [-1.4, bk], [-1.7, CREAM]].forEach(([x, c], k) => g.poly([[x + 0.56, 1.3], [x + 0.34, 1.3], [x - 0.5 - k * 0.1, 2.0], [x - 0.1 - k * 0.1, 2.0]], c)); g.poly([[2.05, 1.5], [2.05, 1.62], [0.9, 1.94], [0.6, 1.94]], CREAM); });
      A.glaze(H, { screen: [0.42, 0.98], back: [-0.68, -0.44], side: [[-0.4, 0.86]], cage: true }).shuts(H, [[-0.5, 0], [0.84, 0]]);
      A.side((g) => g.number('99', 0.2, 1.68, 0.24, CREAM, gr))
        .front((g) => g.poly([[-0.6, 1.5], [0.6, 1.5], [0.5, 1.74], [-0.5, 1.74]], 0x08080a, PLASTIC).both((s) => blade(g, s, 0.36, 1.76, 0.72, 1.8, 0.05, 0xdff2ff))).rear((g) => g.rect(-0.76, 1.6, 0.76, 1.9, 0x08080a, PLASTIC).both((s) => g.rect(s * 0.5, 1.64, s * 0.72, 1.86, 0xff1808, LED)));
    },
    build(K, H) {
      const gr = 0x0a8a26, L = H.lift;
      rig(K, H, { c: 0xf2f2ee, shock: 0x1c1d22, spring: 0x2fd24a });
      blower(K, 1.34, L + 1.0, { scoop: gr, size: 0.86, pipes: 4, reach: 0.72, rise: 0.3, back: 0.3, from: 0.26, hot: true });
      // A bull's horns, ivory with dark tips
      for (const s of [1, -1]) K.tint(sweep([[1.98, L + 0.66, s * 0.5], [2.14, L + 0.64, s * 0.92], [2.34, L + 0.74, s * 1.28], [2.62, L + 1.02, s * 1.5]], (t) => 0.15 * (1 - t) ** 0.55 + 0.008, 20, 12), 0xf2e6c6, { rough: 0.3, crease: 1 })
        .tint(sweep([[2.47, L + 0.87, s * 1.41], [2.56, L + 0.96, s * 1.47], [2.63, L + 1.03, s * 1.505]], [0.062, 0.006], 6, 10), 0x4a3320, { rough: 0.3, crease: 1 }).iron(ring(0.16, 0.04, 1.99, L + 0.66, s * 0.52, 'z', 14, 6));
      // Bumper, light bar, and a roll bar in the bed
      K.iron([sweep([[1.6, L + 0.34, 0.86], [2.2, L + 0.3, 0.82], [2.36, L + 0.3, 0.4], [2.38, L + 0.3, 0], [2.36, L + 0.3, -0.4], [2.2, L + 0.3, -0.82], [1.6, L + 0.34, -0.86]], 0.07, 28, 8)]);
      lightbar(K, 0.5, H.R(0.3) + 0.07, 1.0, { n: 10, tall: 0.07 }); K.tint(mirrors(H, 0.78), gr, { rough: 0.25 });
      K.chrome([...both((s) => [tube([-0.9, L + 1.04, s * 0.66], [-0.92, L + 1.52, s * 0.56], 0.05), tube([-0.92, L + 1.52, s * 0.56], [-1.5, L + 1.06, s * 0.66], 0.045), tube([-0.9, L + 1.12, s * 0.74], [-2.0, L + 1.12, s * 0.74], 0.035)]), tube([-0.92, L + 1.52, -0.56], [-0.92, L + 1.52, 0.56], 0.05)]);
    },
  }),
  car({ // a seventies coupe that only goes up: one huge turbo through the bonnet
    name: 'Stonx', color: 0x3c0c9c, flop: 0xd050e8, tyre: 'dish', rim: 0xe8e6e0, wheelie: 0.08, shake: 0.9, mix: [0.3, 0, 1.25, 1],
    body: {
      lift: 0.05, wheels: [{ x: 1.48, r: 0.42, ra: 0.485, flare: 0.08, haunch: 0.14, w: 1.4, out: 0.07 }, { x: -1.34, r: 0.45, ra: 0.515, flare: 0.12, haunch: 0.12, w: 1.8, out: 0.09 }],
      W: [[2.36, 0.84], [2.3, 0.92], [2.0, 0.96], [1.5, 0.97], [0.5, 0.93], [-0.5, 0.94], [-1.34, 0.99], [-2.1, 0.94], [-2.3, 0.88]], S: [[2.36, 0.28], [2.1, 0.17], [0, 0.16], [-2, 0.2], [-2.3, 0.34]],
      B: [[2.36, 0.68], [2.2, 0.71], [1.5, 0.74], [0.5, 0.77], [-0.5, 0.81], [-1.4, 0.85], [-2.3, 0.86]], D: [[2.36, 0.72], [2.2, 0.76], [1.5, 0.8], [0.7, 0.85], [-0.5, 0.89], [-1.5, 0.92], [-2.16, 0.93], [-2.3, 0.89]],
      Cb: [[2.36, 0.7], [1.5, 0.72], [0.7, 0.78], [-0.4, 0.82], [-1.5, 0.76], [-2.3, 0.7]], Cr: [[2.36, 0.46], [1.5, 0.48], [0.74, 0.68], [0.0, 0.57], [-0.8, 0.56], [-1.6, 0.58], [-2.3, 0.5]],
      R: [[2.36, 0.74], [2.2, 0.79], [1.5, 0.85], [0.78, 0.91], [0.02, 1.23], [-0.4, 1.27], [-0.85, 1.23], [-1.62, 0.98], [-2.1, 0.96], [-2.3, 0.92]],
    },
    art(A, H) {
      const up = 0xa8ee00;
      // Only goes up: a chart line with an arrow on the end
      const chart = (g, P, w) => { const [a, b] = P.slice(-2), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], at = (f, s) => [b[0] + u[0] * f - u[1] * s, b[1] + u[1] * f + u[0] * s]; g.line(P, w, up).poly([at(w * 2.2, 0), at(-w * 0.5, w * 1.7), at(-w * 0.5, -w * 1.7)], up); };
      A.top((g) => g.rect(-3, 0.04, 3, 0.4, up)).glaze(H, { screen: [0.06, 0.76], back: [-1.56, -0.88], side: [[-1.2, 0.52]], cage: true }).shuts(H, [[-0.56, -0.04], [0.68, 0.05]], [0.8, 2.26, 0.72, 0.62]);
      A.side((g) => { const f = g.flip[0]; g.rect(-3, 0, 3, 0.3, COAL, PLASTIC); chart(g, [[-0.9, 0.4], [-0.72, 0.56], [-0.6, 0.46], [-0.42, 0.62], [-0.3, 0.52], [-0.1, 0.7], [0.02, 0.6], [0.5, 0.86]].map(([x, y]) => [x * f, y]), 0.07); })
        .front((g) => g.rect(0.04, 0, 0.4, 2, up).rect(-0.92, 0.48, 0.92, 0.72, 0x08080a, PLASTIC).mesh(-0.4, 0.5, 0.4, 0.7, 0.06, 0.01, 0x25272c).rect(-0.62, 0.24, 0.62, 0.4, 0x08080a, PLASTIC))
        .rear((g) => g.rect(0.04, 0, 0.4, 2, up).rect(-0.86, 0.66, 0.86, 0.9, 0x08080a, PLASTIC).both((s) => g.disc(s * 0.7, 0.78, 0.095, 0xff1408, LED).disc(s * 0.46, 0.78, 0.095, 0xff1408, LED)));
    },
    build(K, H) {
      const pu = 0x3c0c9c, up = 0xa8ee00, y = 1.05, z = 0.22;
      arches(K, H, 0.09, 0.15, pu, { rough: 0.22 }); lamps(K, both((s) => [[2.38, 0.65, s * 0.74], [2.38, 0.65, s * 0.52]]), 0.095, 0.08);
      // One enormous turbo through the bonnet, on the stripe
      K.chrome([ring(0.19, 0.105, 1.42, y, z, 'x', 28, 12), cone(0.19, 0.25, 0.22, 1.64, y, z, 'x', 26, true), cyl(0.18, 0.2, 1.58, y, z, 'x', 24, true), sweep([[1.36, y - 0.04, z - 0.1], [1.2, y - 0.02, z - 0.3], [1.0, y - 0.1, z - 0.36]], 0.08, 8, 10)]).dark(cyl(0.175, 0.02, 1.56, y, z, 'x', 22))
        .brass(range(9, (k) => box(0.02, 0.17, 0.05, 0.004, 1.64, 0.095, 0, 0, 0.5).rotateX((k / 9) * TAU).translate(0, y, z)), { move: MOVE.spinX(1.64, y, z) }).brass(ball(0.05, 1.67, y, z, 1.2, 1, 1, 10)).heat(ring(0.295, 0.022, 1.4, y, z, 'x', 28, 6), 0xff6a1a);
      splitter(K, H, { reach: 0.22, back: 0.5, y: 0.16, stays: 0.5, fence: 0.14 }); K.carbon(skirt(H, -0.78, 0.94, 0.1, 0.17)); diffuser(K, H, { y: 0.24, w: 0.66 });
      // A wing high on its struts, lime at the tips
      wing(K, { x: -1.98, y: 1.72, w: 1.12, chord: 0.5, tilt: -0.14, foot: 0.96, zs: 0.5, c: 0x121317, end: up, second: false }); K.tint(mirrors(H, 0.48), pu, { rough: 0.25 });
      pipes(K, [[-2.36, 0.36, 0.5], [-2.36, 0.36, -0.5]], 0.09, 0.24, 1.25);
    },
  }),
  car({ // the one-off: black facets edged in light
    name: 'Neon', color: 0x0b0d11, finish: [0.36, 0.72, 0], flop: 0x18a8ff, tyre: 'turbine', rim: 0x12c8ff, glow: 0x08b4ff, wheelie: 0.1, shake: 0.4, mix: [0.3, 0, 2.2, 0.7],
    body: {
      hard: true, bulge: 0.02, profile: [[0, 0.9], [0.62, 1.0], [0.64, 1.0], [1, 0.9]], wheels: [{ x: 1.5, r: 0.395, ra: 0.43, flare: 0, haunch: 0.21, w: 1.0 }, { x: -1.4, r: 0.44, ra: 0.48, flare: 0.03, haunch: 0.13, w: 1.35 }],
      W: [[2.5, 0.42], [2.2, 0.86], [1.5, 1.03], [0.4, 0.95], [-1.4, 1.08], [-2.3, 1.0], [-2.45, 0.9]], S: [[2.5, 0.3], [2.2, 0.18], [0, 0.16], [-2, 0.2], [-2.45, 0.36]], B: [[2.5, 0.42], [1.5, 0.66], [-1.4, 0.86], [-2.45, 0.84]], D: [[2.5, 0.45], [1.3, 0.75], [-1.2, 0.9], [-2.45, 0.88]],
      Cb: [[2.5, 0.32], [1.3, 0.74], [0, 0.8], [-2.45, 0.5]], Cr: [[2.5, 0.2], [1.3, 0.62], [0.1, 0.46], [-2.45, 0.22]], R: [[2.5, 0.47], [1.3, 0.79], [0.1, 1.15], [-2.45, 0.9]],
    },
    art(A, H) {
      const cy = 0x12c8ff, weave = 0x15171c;
      // Carbon let into the bonnet and the tail, and lines of light along every edge
      A.top((g) => g.poly([[2.2, -0.2], [2.2, 0.2], [1.36, 0.5], [1.36, -0.5]], weave, CARBON).poly([[-0.62, -0.56], [-0.62, 0.56], [-2.45, 0.42], [-2.45, -0.42]], weave, CARBON).line([[2.46, 0], [1.3, 0]], 0.02, 0xcfe8ff, LED).both((s) => {
        g.poly([[2.38, s * 0.4], [1.68, s * 0.8], [1.68, s * 0.72], [2.3, s * 0.36]], 0xd4f6ff, LED).seam([2.3, s * 0.3], [1.3, s * 0.66]).seam([-0.6, s * 0.62], [-2.4, s * 0.5]).line([[1.3, s * 0.64], [0.1, s * 0.5], [-2.3, s * 0.27]], 0.035, cy, LED);
        for (let k = 0; k < 6; k++) g.poly([[-0.7 - k * 0.24, s * 0.08], [-0.84 - k * 0.24, s * (0.3 - k * 0.018)], [-0.91 - k * 0.24, s * (0.3 - k * 0.018)], [-0.77 - k * 0.24, s * 0.08]], cy, LED);
      })).glaze(H, { screen: [0.12, 1.27], side: [[-0.75, 0.95]], c: 0x020507, pillar: 0.05 }).shuts(H, [[-0.5, 0], [0.86, 0]]);
      A.side((g) => { g.poly([[0.98, 0.26], [0.92, 0.42], [-0.8, 0.5], [-0.86, 0.26]], 0x030304, PLASTIC).poly([[-0.9, 0.3], [-1.0, 0.62], [-1.5, 0.7], [-1.36, 0.3]], weave, CARBON); for (let k = 0; k < 4; k++) { const x = 0.72 - k * 0.125; g.poly([[x, 0.46], [x + 0.09, 0.65], [x + 0.055, 0.65], [x - 0.045, 0.46]], cy, LED); } })
        .front((g) => { g.rect(-0.9, 0.18, 0.9, 0.36, 0x020203, PLASTIC); for (let k = -6; k <= 6; k++) g.poly([[k * 0.1 - 0.035, 0.36], [k * 0.1 + 0.035, 0.36], [k * 0.1, 0.27]], cy, LED); }).rear((g) => g.rect(-1, 0.5, 1, 0.8, 0x020203, PLASTIC).rect(-0.88, 0.73, 0.88, 0.77, 0xff2030, LED).mesh(-0.8, 0.52, 0.8, 0.68, 0.09, 0.012, 0x23262c));
    },
    build(K, H) {
      const cy = 0x12c8ff, y = (x) => H.S(x) + (H.B(x) - H.S(x)) * 0.63, sharp = { c: 0x08090b, rough: 0.4, metal: 0.5, crease: 0.1 };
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
    name: 'The Cops', color: 0x07184e, flop: 0x3a78e8, tyre: 'mesh', rim: 0x1b1c20, wheelie: 0.16, shake: 1.2, mix: [0.16, 0, 1.6, 1],
    body: {
      lift: 0.06, bulge: 0.08, wheels: [{ x: 1.56, r: 0.44, ra: 0.5, flare: 0.04, haunch: 0.09, w: 1.25, out: 0.06 }, { x: -1.48, r: 0.46, ra: 0.52, flare: 0.06, haunch: 0.09, w: 1.5, out: 0.08 }],
      W: [[2.5, 0.7], [2.42, 0.9], [2.1, 0.975], [1.5, 0.98], [-1.5, 0.99], [-2.36, 0.95], [-2.5, 0.89]], S: [[2.5, 0.3], [2.25, 0.2], [0, 0.19], [-2, 0.22], [-2.5, 0.34]],
      B: [[2.5, 0.74], [2.38, 0.81], [1.5, 0.86], [0, 0.9], [-1.5, 0.92], [-2.5, 0.89]], D: [[2.5, 0.77], [2.36, 0.86], [1.5, 0.93], [0.7, 0.97], [-0.6, 0.99], [-1.6, 1.0], [-2.38, 0.98], [-2.5, 0.92]],
      Cb: [[2.5, 0.6], [1.5, 0.75], [0.75, 0.83], [-0.6, 0.86], [-1.6, 0.81], [-2.5, 0.75]], Cr: [[2.5, 0.38], [1.5, 0.48], [0.78, 0.73], [0.18, 0.64], [-0.95, 0.64], [-1.65, 0.61], [-2.5, 0.52]],
      R: [[2.5, 0.79], [2.34, 0.88], [1.5, 0.97], [0.82, 1.02], [0.2, 1.36], [-0.2, 1.41], [-0.92, 1.39], [-1.2, 1.33], [-1.7, 1.06], [-2.38, 1.02], [-2.5, 0.94]],
    },
    art(A, H) {
      const nv = 0x07184e, wh = 0xf4f0e6, gd = 0xe8a400, star = (g, x, y, r, c) => g.poly(range(10, (k) => { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, q = k % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), c, GOLD);
      // White roof and doors, a gold star on the bonnet between two vents
      A.top((g) => { g.rect(-1.24, -1.5, 0.74, 1.5, wh); star(g, 1.62, 0, 0.4, gd); g.both((s) => { for (let k = 0; k < 4; k++) g.poly([[1.5 - k * 0.14, s * 0.5], [1.44 - k * 0.14, s * 0.5], [1.38 - k * 0.14, s * 0.74], [1.44 - k * 0.14, s * 0.74]], 0x050506, PLASTIC); }); });
      A.side((g) => g.poly([[-1.3, 0.38], [-1.22, 1.02], [0.74, 1.02], [0.8, 0.38]], wh).rect(-3, 0, 3, 0.38, COAL, PLASTIC));
      A.glaze(H, { screen: [0.18, 0.8], back: [-1.66, -1.2], side: [[-0.36, 0.6], [-1.42, -0.46]], cage: true }).shuts(H, [[-0.4, 0], [0.72, 0.04], [-1.3, 0.05]], [0.86, 2.36, 0.78, 0.68]);
      A.top((g) => g.text('54', -0.74, 0, 0.6, nv, { rot: -Math.PI / 2, wide: 1.15 })).side((g) => g.text('COPS', -0.24, 0.69, 0.44, nv, { wide: 1.15 }))
        // Its own face: four small squares of light a side, and a red and a blue lamp in the grille
        .front((g) => g.rect(-0.94, 0.56, 0.94, 0.82, 0x08080a, PLASTIC).mesh(-0.5, 0.58, 0.5, 0.8, 0.06, 0.01, 0x24262b).rect(-0.7, 0.3, 0.7, 0.46, 0x08080a, PLASTIC).disc(0.16, 0.69, 0.05, 0xff2018, LED).disc(-0.16, 0.69, 0.05, 0x2a60ff, LED).both((s) => { for (let k = 0; k < 4; k++) g.rect(s * (0.58 + (k % 2) * 0.16), 0.61 + (k >> 1) * 0.1, s * (0.7 + (k % 2) * 0.16), 0.68 + (k >> 1) * 0.1, 0xf2f8ff, LED); }))
        .rear((g) => g.rect(-0.9, 0.68, 0.9, 0.94, 0x08080a, PLASTIC).both((s) => g.rect(s * 0.56, 0.72, s * 0.64, 0.9, 0xff1408, LED).rect(s * 0.72, 0.72, s * 0.8, 0.9, 0xff1408, LED)));
    },
    build(K, H) {
      const nv = 0x07184e;
      K.carbon(H.arches.map((q) => arch(H, q, 0.09, 0.15)), { crease: 0.9 }); splitter(K, H, { reach: 0.14, back: 0.5, y: 0.2, stays: 0, canards: 1 }); K.carbon(skirt(H, -0.86, 0.96, 0.08, 0.2)); diffuser(K, H, { y: 0.26, w: 0.7 });
      // Push bar: two uprights and three rails
      K.dark([...both((s) => [box(0.09, 0.66, 0.08, 0.03, 2.72, 0.66, s * 0.36), tube([2.72, 0.5, s * 0.36], [2.44, 0.42, s * 0.4], 0.04)]), ...[0.42, 0.66, 0.9].map((y) => tube([2.73, y, -0.86], [2.73, y, 0.86], 0.045, 0.045, 10)), ...both((s) => tube([2.73, 0.42, s * 0.86], [2.73, 0.9, s * 0.86], 0.045))], { rough: 0.35 });
      // Light bar: red one side, blue the other, white between
      const y = H.R(-0.2) + 0.1, x = -0.14;
      K.dark([box(0.36, 0.06, 1.4, 0.025, x, y - 0.03, 0), ...both((s) => box(0.1, 0.1, 0.08, 0.02, x, y - 0.08, s * 0.5))]).glow(box(0.3, 0.09, 0.56, 0.03, x, y + 0.04, 0.4), 0xff1410).glow(box(0.3, 0.09, 0.56, 0.03, x, y + 0.04, -0.4), 0x1a56ff).glow(box(0.3, 0.085, 0.2, 0.03, x, y + 0.04, 0), 0xf0f6ff);
      // Spotlight by the screen, aerials on the boot, a low wing
      K.dark(tube([0.74, H.D(0.74), -0.84], [0.8, H.D(0.74) + 0.2, -0.9], 0.02)); lamps(K, [[0.84, H.D(0.74) + 0.24, -0.9]], 0.085, 0.12);
      K.dark([tube([-1.9, 1.06, 0.4], [-2.0, 1.86, 0.4], 0.012), tube([-1.9, 1.06, -0.4], [-2.0, 1.66, -0.4], 0.012), tube([-0.6, H.R(-0.6), 0.3], [-0.68, H.R(-0.6) + 0.5, 0.3], 0.012)]);
      wing(K, { x: -2.16, y: 1.34, w: 1.0, chord: 0.42, tilt: -0.12, foot: 1.0, zs: 0.6, c: 0x121317, end: 0x121317, second: false }); K.tint(mirrors(H, 0.56), nv, { rough: 0.25 });
      for (const s of [1, -1]) for (let k = 0; k < 2; k++) { const x0 = -0.6 - k * 0.15, tip = [x0 - 0.14, 0.24, s * 1.14]; K.steel(tube([x0, 0.3, s * 0.86], tip, 0.055, 0.06, 10)).blued(tube([x0 - 0.1, 0.257, s * 1.06], tip, 0.064, 0.066, 10)).dark(ball(0.052, ...tip, 1, 1, 1, 8)); if (!k) K.flame(tip, [-0.5, 0.2, s], 0.1, 0.8); }
    },
  }),
  car({ // a track-day hypercar, clawed
    name: 'Vicious', color: 0x86d400, flop: 0xf0f020, tyre: 'mesh', rim: 0x18191d, wheelie: 0.06, shake: 0.7, mix: [0.2, 0, 1.25, 1],
    body: {
      bulge: 0.06, lift: 0.03, wheels: [{ x: 1.44, r: 0.39, ra: 0.43, flare: 0.08, haunch: 0.2, w: 1.1, out: 0.04 }, { x: -1.36, r: 0.44, ra: 0.49, flare: 0.12, haunch: 0.15, w: 1.8, out: 0.05 }],
      W: [[2.5, 0.7], [2.36, 0.86], [1.4, 0.95], [0.4, 0.93], [-0.5, 0.97], [-1.36, 1.0], [-2.2, 0.97], [-2.36, 0.92]], S: [[2.5, 0.2], [2.3, 0.15], [0, 0.15], [-2, 0.2], [-2.36, 0.38]], B: [[2.5, 0.34], [1.4, 0.56], [0.4, 0.64], [-0.6, 0.73], [-1.4, 0.78], [-2.36, 0.8]], D: [[2.5, 0.37], [1.4, 0.68], [0.95, 0.71], [0, 0.77], [-1.2, 0.86], [-2.36, 0.88]],
      Cb: [[2.5, 0.56], [1.4, 0.72], [0.95, 0.78], [0, 0.8], [-1.2, 0.74], [-2.36, 0.72]], Cr: [[2.5, 0.36], [1.4, 0.5], [1.0, 0.62], [0, 0.47], [-0.55, 0.47], [-1.4, 0.56], [-2.36, 0.6]], R: [[2.5, 0.39], [1.4, 0.74], [1.02, 0.8], [0.04, 1.12], [-0.45, 1.13], [-1.5, 0.98], [-2.36, 0.92]],
    },
    art(A, H) {
      const bk = CARB;
      // A carbon blade down the bonnet, carbon roof and engine deck
      A.top((g) => g.poly([[2.5, -0.1], [2.5, 0.1], [1.0, 0.52], [1.0, -0.52]], bk, CARBON).both((s) => g.poly([[2.2, s * 0.02], [1.2, s * 0.06], [1.2, s * 0.26]], 0x86d400).poly([[2.44, s * 0.56], [1.5, s * 0.62], [1.42, s * 0.7], [2.36, s * 0.66]], 0xe8f6ff, LED)).poly([[0.1, -1.5], [0.1, 1.5], [-0.6, 1.5], [-1.1, 0.56], [-3, 0.5], [-3, -0.5], [-1.1, -0.56], [-0.6, -1.5]], bk, CARBON));
      // Three claw marks on the door, three on the haunch
      A.side((g) => { g.rect(-3, 0, 3, 0.3, bk, CARBON); for (const [x0, n] of [[0.5, 3], [-0.9, 3]]) for (let k = 0; k < n; k++) { const x = x0 - k * 0.22; g.poly([[x, 0.36], [x - 0.07, 0.36], [x + 0.2, 0.82 - k * 0.04], [x + 0.26, 0.82 - k * 0.04]], bk, CARBON); } g.blob([[-0.34, 0.44], [-0.5, 0.7], [-0.86, 0.72], [-0.74, 0.44]], 0x050506, PLASTIC); });
      A.glaze(H, { screen: [0.1, 0.98], side: [[-0.34, 0.8]], c: 0x040506, pillar: 0.06, cage: true }).shuts(H, [[-0.42, 0.06], [0.84, -0.12]])
        .front((g) => g.rect(-0.84, 0.16, 0.84, 0.3, 0x08080a, PLASTIC).mesh(-0.8, 0.17, 0.8, 0.29, 0.05, 0.01, 0x24262b)).rear((g) => g.rect(-0.96, 0.42, 0.96, 0.9, 0x08080a, PLASTIC).mesh(-0.9, 0.44, 0.9, 0.66, 0.08, 0.012, 0x23262c).both((s) => g.rect(s * 0.4, 0.72, s * 0.92, 0.78, 0xff1a10, LED)));
    },
    build(K, H) {
      K.carbon(H.arches.map((q) => arch(H, q, 0.05, 0.1)), { crease: 0.9 }).dark(louvres(H, 1.44, 4, 0.22, 0.1));
      splitter(K, H, { reach: 0.24, back: 0.6, y: 0.13, stays: 0.5, canards: 2 }); K.carbon(skirt(H, -0.76, 0.92, 0.1, 0.16)); diffuser(K, H, { y: 0.24, w: 0.8, len: 0.6, n: 6 });
      // Roof scoop, and a wing hung from swan necks
      K.carbon([box(0.6, 0.12, 0.34, 0.04, -0.3, H.R(-0.3) + 0.03, 0, -0.06), ...range(4, (k) => { const x = -0.84 - k * 0.2; return box(0.2, 0.03, 0.9, 0.01, x, H.R(x) + 0.05, 0, -0.42); })]).dark(box(0.03, 0.08, 0.28, 0.01, 0.0, H.R(-0.3) + 0.06, 0));
      wing(K, { x: -2.02, y: 1.5, w: 1.14, chord: 0.52, tilt: -0.16, foot: 0.9, zs: 0.42, c: 0x121317, end: 0x121317, second: false, lean: 0.5 });
      K.dark(mirrors(H, 0.72, 0.24)).tint(hook(2.66, 0.34, 0.26, 0.06), RED); pipes(K, [[-2.44, 0.52, 0.16], [-2.44, 0.52, -0.16]], 0.12, 0.26, 1.4); K.heat(both((s) => ring(0.1, 0.018, -2.575, 0.52, s * 0.16, 'x', 18, 6)), 0xff6a1a);
    },
  }),
  car({ // a single-seater: pink at the nose, navy at the tail
    name: 'Apex', color: 0xe8247c, flop: 0xffa050, tyre: 'slick', rim: 0xe8247c, wheelie: 0.05, shake: 1.1,
    body: {
      wheels: [{ x: 1.5, r: 0.45, z: 0.94, w: 1.5 }, { x: -1.46, r: 0.48, z: 0.92, w: 2.1 }],
      W: [[2.46, 0.1], [2.2, 0.17], [1.4, 0.27], [0.7, 0.37], [0.2, 0.43], [-0.6, 0.43], [-1.6, 0.3], [-2.2, 0.18]], S: [[2.46, 0.34], [1.5, 0.26], [0.6, 0.16], [-1.6, 0.18], [-2.2, 0.34]], B: [[2.46, 0.44], [1.5, 0.56], [0.6, 0.66], [-0.4, 0.7], [-1.6, 0.62], [-2.2, 0.5]], D: [[2.46, 0.46], [1.5, 0.6], [0.6, 0.73], [-0.4, 0.77], [-1.6, 0.68], [-2.2, 0.54]],
      Cb: [[2.46, 0.07], [1.5, 0.2], [0.6, 0.31], [-0.4, 0.33], [-1.6, 0.18], [-2.2, 0.1]], Cr: [[2.46, 0.04], [1.5, 0.12], [0.6, 0.22], [-0.3, 0.18], [-0.6, 0.15], [-1.6, 0.08], [-2.2, 0.04]], R: [[2.46, 0.48], [1.5, 0.64], [0.7, 0.79], [0.3, 0.8], [-0.3, 0.84], [-0.44, 1.3], [-0.62, 1.32], [-1.6, 0.9], [-2.2, 0.58]],
    },
    art(A) {
      const pk = 0xe8247c, nv = 0x0e1648, wh = 0xf6f2ea;
      A.top((g) => { g.fade(0.5, -1.1, pk, nv).rect(0.42, -0.25, -0.3, 0.25, 0x08080a, PLASTIC).text('5', 1.5, 0, 0.3, wh, { wide: 1.2 }); g.both((s) => g.line([[2.46, s * 0.07], [0.6, s * 0.3], [-0.3, s * 0.9], [-1.2, s * 0.98]], 0.03, wh).text('5', -0.1, s * 0.72, 0.36, wh, { wide: 1.3 })); })
        .side((g) => g.fade(0.5, -1.1, pk, nv).line([[2.46, 0.42], [0.6, 0.56], [-0.4, 0.5], [-2.2, 0.44]], 0.035, wh).text('5', -1.1, 0.9, 0.36, wh, { wide: 1.2 }).rect(-3, 0, 3, 0.22, COAL, PLASTIC));
    },
    build(K, H) {
      const pk = 0xe8247c, nv = 0x0e1648, wh = 0xf6f2ea, gloss = { rough: 0.24 };
      // Floor, with a stepped edge, and side pods
      K.carbon([plate([[1.0, -0.5], [1.0, 0.5], [0.72, 0.98], [-0.86, 1.02], [-1.0, 0.6], [-2.1, 0.5], [-2.1, -0.5], [-1.0, -0.6], [-0.86, -1.02], [0.72, -0.98]], 0.05, 0.14), ...both((s) => [fin([[0.9, 0.16], [0.86, 0.5], [0.5, 0.56], [0.46, 0.16]], 0.025, s * 0.62), fin([[0.7, 0.16], [0.68, 0.36], [0.2, 0.38], [0.16, 0.16]], 0.02, s * 0.99)])]);
      K.paint(both((s) => plate(mirror(soften([[0.62, 0.36], [0.58, 0.84], [0.42, 0.97], [-0.36, 0.96], [-0.8, 0.74], [-1.16, 0.3]], 26), s), 0.42, 0.42, 0.08)), { crease: 0.9 }).dark(both((s) => box(0.05, 0.25, 0.4, 0.03, 0.61, 0.41, s * 0.63)));
      // Front wing: three stacked blades between pink end plates. Rear wing in navy, edged white
      for (const s of [1, -1]) {
        K.carbon(range(3, (k) => plate(mirror([[2.8 - k * 0.14, 0.06], [2.66 - k * 0.14, 1.1], [2.46 - k * 0.16, 1.1], [2.52 - k * 0.16, 0.06]], s), 0.03, 0.2 + k * 0.07))).tint(fin([[2.76, 0.12], [2.7, 0.42], [2.08, 0.5], [2.04, 0.12]], 0.05, s * 1.12, 0.015), pk, gloss).tint(fin([[2.4, 0.42], [2.3, 0.56], [2.1, 0.56], [2.08, 0.46]], 0.05, s * 1.12, 0.012), wh, gloss);
      }
      wing(K, { x: -1.98, y: 1.26, w: 0.92, chord: 0.5, tilt: -0.2, foot: 0.4, zs: 0.16, c: nv, end: nv }); K.tint(box(0.03, 0.03, 1.84, 0.01, -1.96, 1.3, 0), wh).tail(box(0.04, 0.14, 0.2, 0.02, -2.4, 0.46, 0)).dark(box(0.4, 0.2, 0.2, 0.03, -2.2, 0.44, 0)).carbon(box(0.5, 0.03, 1.0, 0.01, -2.2, 0.62, 0, -0.1));
      // Suspension arms
      K.dark(both((s) => [[1.5, 0.45, 1.86, 0.24], [1.5, 0.45, 1.16, 0.32], [1.5, 0.3, 1.5, 0.2], [-1.46, 0.49, -1.02, 0.34], [-1.46, 0.49, -1.86, 0.26], [-1.46, 0.3, -1.4, 0.2]].map(([wx, wy, bx, bz]) => tube([bx, wy > 0.4 ? 0.5 : 0.34, s * bz], [wx, wy + 0.04, s * 0.84], 0.04))), { rough: 0.4 });
      // Driver, a pink halo, the air box and its camera
      K.tint(ball(0.21, -0.08, 0.98, 0, 1.08, 1, 0.96, 20), nv, { rough: 0.2, crease: 1 }).add(ball(0.19, -0.02, 0.985, 0, 0.96, 0.46, 0.94, 18), { c: 0x2a50c8, rough: 0.08, metal: 0.6, crease: 1 }).dark(plate(soften([[0.42, 0], [0.3, 0.22], [-0.24, 0.24], [-0.3, 0], [-0.24, -0.24], [0.3, -0.22]], 20), 0.03, 0.8));
      K.tint([...both((s) => sweep([[-0.34, 0.92, s * 0.28], [0.0, 1.12, s * 0.28], [0.32, 1.08, s * 0.16], [0.46, 1.02, 0]], 0.045, 12, 10)), tube([0.46, 1.02, 0], [0.6, 0.78, 0], 0.04)], pk, { rough: 0.22, crease: 1 }).dark([ball(0.12, -0.4, 1.17, 0, 0.5, 1, 1, 14), box(0.2, 0.05, 0.3, 0.02, -0.5, 1.4, 0), box(0.06, 0.1, 0.05, 0.01, -0.5, 1.35, 0)]);
      // Open pipes
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const a = -0.9 - k * 0.22, tip = [a - 0.3, 1.04, s * 0.44]; K.chrome(sweep([[a, 0.66, s * 0.2], [a - 0.04, 0.72, s * 0.34], [a - 0.14, 0.86, s * 0.42], tip], [0.055, 0.075], 9, 10)).dark(ball(0.06, ...tip, 1, 1, 1, 8)); K.flame(tip, [-0.7, 0.7, s * 0.3], 0.09, 0.7); }
      K.tint(both((s) => box(0.06, 0.1, 0.22, 0.03, 0.5, 0.88, s * 0.48)), pk).dark(both((s) => tube([0.5, 0.76, s * 0.3], [0.5, 0.86, s * 0.42], 0.02))); pipes(K, [[-2.34, 0.64, 0]], 0.09, 0.22, 1.5);
    },
  }),
];
