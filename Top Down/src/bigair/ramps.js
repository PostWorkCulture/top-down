// Big Air AAA mega-ramp architecture, trestle lattice towers, painted jump signboards,
// and iconic gap spectacles (event paddock, bus convoy, animated alpine cable car, ski chalets, stunt jets, stunt pit).
import * as THREE from 'three';
import { shape as S, rbox, rod, ball, lathe, grid, join, put, picture, range, HALF as HPI, TAU } from '../shapes.js';
import { GLOW, lit } from '../light.js';
import { vehicle, COLOURS } from '../explore/models.js';
import { COURSE, HALF, START_S, groundAt, profileY } from './course.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const UP = new THREE.Vector3(0, 1, 0);

const WHITE = { c: 0xf4efe2, r: 0.6 };
const INK = { c: 0x1b1e24, r: 0.65 };
const STEEL = { c: 0x6f7782, r: 0.42, m: 0.48 };
const DARK_STEEL = { c: 0x353b44, r: 0.45, m: 0.45 };
const WOOD = { c: 0x865936, r: 0.85, g: 'wood' };
const DARK_WOOD = { c: 0x4d3420, r: 0.9, g: 'wood' };
const STONE = { c: 0x9c988c, r: 0.95, g: 'crumb' };
const SNOW = { c: 0xf2f6fd, r: 0.75 };
const GLASS = { c: 0x203040, r: 0.14, m: 0.2 };
const WARM = { c: 0xffcf7e, e: GLOW.sign };
const RED = { c: 0xd43824, r: 0.45 };
const GOLD = { c: 0xefb23a, r: 0.45 };
const BLUE = { c: 0x25568c, r: 0.5 };
const TYRE = { c: 0x18191d, r: 0.85 };

// Paint a vehicle from explore/models.js in a specific hex colour
function paintedVehicle(kind, hex) {
  const col = new THREE.Color(hex);
  return vehicle[kind]().map((g) => {
    const C = g.attributes.color;
    for (let i = 0; i < C.count; i++) if (C.getX(i) === 1 && C.getY(i) === 1 && C.getZ(i) === 1) C.setXYZ(i, col.r, col.g, col.b);
    return g;
  });
}

// Detailed swept-wing stunt jet (inspired by MODELS.jet in explore/models.js, scaled nicely for canyon gaps)
function stuntJet(stripeHex) {
  const W = 38, body = { c: 0xf0ece0, r: 0.32 }, line = { c: stripeHex, r: 0.35 };
  const fuse = lathe([
    [0.02, -W / 2], [0.85, -W / 2 + 2], [1.9, -W / 2 + 7], [2.45, -W / 2 + 13],
    [2.45, W / 2 - 5], [2.05, W / 2 - 2.6], [1.2, W / 2 - 0.8], [0.02, W / 2],
  ], 18).rotateX(HPI);
  const parts = [
    S(fuse, { c: (x, y) => (y < -0.35 ? 0xb8bcb6 : 0xf0ece0), r: 0.32 }, 0, 3.6, 0),
    S(box(4.94, 0.46, W * 0.62), line, 0, 3.6, 2.5),
    S(box(5.0, 0.5, W * 0.58), GLASS, 0, 4.35, 2.5),
    S(box(2.4, 0.62, 1.3), GLASS, 0, 4.75, W / 2 - 2.8),
  ];
  for (const s of [-1, 1]) {
    const wing = new THREE.Shape();
    wing.moveTo(0, 4.4); wing.lineTo(s * 17.5, -3.0); wing.lineTo(s * 17.5, -4.8); wing.lineTo(0, -3.5);
    const tail = new THREE.Shape();
    tail.moveTo(0, 1.8); tail.lineTo(s * 7.2, -1.2); tail.lineTo(s * 7.2, -2.5); tail.lineTo(0, -2.0);
    parts.push(
      S(new THREE.ExtrudeGeometry(wing, { depth: 0.45, bevelEnabled: false }).rotateX(HPI), body, 0, 2.95, 0),
      S(new THREE.ExtrudeGeometry(tail, { depth: 0.32, bevelEnabled: false }).rotateX(HPI), body, 0, 4.6, -W / 2 + 3.6),
      S(rod(1.02, 4.0, 0.9, 14).rotateX(HPI), { c: 0xd6d2c6, r: 0.35 }, s * 6.5, 1.85, 2.2),
      S(rod(0.9, 0.22, 0.9, 14).rotateX(HPI), INK, s * 6.5, 1.85, 4.25),
      S(rod(0.62, 0.55, 0.62, 10).rotateZ(HPI), TYRE, s * 2.6, 0.62, -0.8),
    );
  }
  const fin = new THREE.Shape();
  fin.moveTo(-3.0, 0); fin.lineTo(3.2, 0); fin.lineTo(-1.4, 8.0); fin.lineTo(-4.0, 8.0);
  parts.push(
    S(new THREE.ExtrudeGeometry(fin, { depth: 0.45, bevelEnabled: false }).rotateY(-HPI), line, 0.22, 5.1, -W / 2 + 4.4),
    S(rod(0.5, 0.45, 0.5, 10).rotateZ(HPI), TYRE, 0, 0.55, W / 2 - 6.0),
    S(rod(0.13, 1.4, 0.13, 6), STEEL, 0, 1.3, W / 2 - 6.0),
  );
  return parts;
}

// Alpine timber chalet matching alpine.js craft (stone plinth, log walls, eaves, snow roof, glowing warm windows)
function alpineChalet(w = 13, d = 11) {
  const roof = (s) => S(rbox(w * 0.68, 1.45, d + 3.8, 0.55, 3), SNOW, s * w * 0.27, 9.2, 0, 0, 0, -s * 0.62);
  const eave = (s) => S(rbox(w * 0.7, 0.48, d + 2.8, 0.15, 1), DARK_WOOD, s * w * 0.27, 8.45, 0, 0, 0, -s * 0.62);
  return [
    S(rbox(w, 3.2, d, 0.2, 1), STONE, 0, 1, 0),
    S(rbox(w * 0.96, 5.4, d * 0.96, 0.2, 1), WOOD, 0, 5, 0),
    S(rbox(w * 0.5, 3.9, d * 0.95, 0.2, 1), WOOD, 0, 7.9, 0),
    eave(1), eave(-1), roof(1), roof(-1),
    S(rbox(1.6, 4.3, 1.6, 0.2, 1), STONE, w * 0.24, 11.4, -d * 0.2),
    S(rbox(2.0, 0.65, 2.0, 0.3, 2), SNOW, w * 0.24, 13.7, -d * 0.2),
    ...[-1, 1].flatMap((s) => [
      S(rbox(2.1, 1.9, 0.3, 0.1, 1), WARM, s * w * 0.28, 5.1, d * 0.49),
      S(rbox(2.6, 0.38, 0.75, 0.1, 1), SNOW, s * w * 0.28, 3.95, d * 0.51),
      S(rbox(2.1, 1.9, 0.3, 0.1, 1), WARM, s * w * 0.28, 5.1, -d * 0.49),
    ]),
    S(rbox(2, 3.1, 0.3, 0.1, 1), DARK_WOOD, 0, 4.1, d * 0.49),
    S(rbox(1.8, 1.5, 0.3, 0.1, 1), WARM, 0, 8.2, d * 0.485),
  ];
}

// Striped motorsport festival paddock tent
function eventTent(accentHex, w = 8.5, d = 8.5) {
  const accent = { c: accentHex, r: 0.65 };
  const roof = new THREE.ConeGeometry(Math.hypot(w, d) * 0.52, 2.7, 4).rotateY(Math.PI / 4);
  return [
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => S(rod(0.14, 3.8, 0.14, 8), STEEL, a * (w / 2 - 0.3), 1.9, b * (d / 2 - 0.3)))),
    S(roof, { c: (x, y, z) => ((Math.atan2(z, x) > 0) !== (Math.abs(x) > Math.abs(z)) ? accentHex : 0xf6f0e2), r: 0.72 }, 0, 5.0, 0),
    S(box(w + 0.2, 0.55, d + 0.2), accent, 0, 3.55, 0),
    S(box(w - 0.5, 0.85, 1.4), WHITE, 0, 0.45, -d / 2 + 1.1),
  ];
}

// Timber-planked mega-ramp launch deck (matching MODELS.ramp in explore/models.js!)
function buildPlankDeck(J) {
  const out = [];
  const s0 = J.kickStart + 2, s1 = J.lipS, len = s1 - s0;
  const n = Math.max(12, Math.round(len / 1.05));
  const w = HALF * 2 + 0.2, e = HALF - 0.95;
  const accent = J.huge ? 0xd83b24 : 0xefb23a;
  const tones = [0xa47b4e, 0x936e46, 0xb28a5b, 0x88643e];

  const board = (x0, x1, colFn) => {
    const g = grid(n * 2, 2, (q, k) => {
      const s = s0 + ((q + 1) >> 1) * (len / n);
      return [k ? x1 : x0, profileY(s) + 0.08, -s];
    }, { flip: false });
    const C = new Float32Array(n * 4 * 3), c3 = new THREE.Color();
    g.deleteAttribute('normal'); g.computeVertexNormals();
    S(g, { c: 0xffffff, r: 0.82, g: colFn ? 'none' : 'wood' });
    for (let q = 0; q < n * 2; q++) {
      const row = Math.min(n - 1, Math.floor(q / 2));
      c3.set(colFn ? colFn(row) : tones[(row * 7 + J.index * 3) % tones.length]);
      for (let k = 0; k < 2; k++) c3.toArray(C, (q * 2 + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
  };
  const stripe = (row) => (Math.floor(row / 2) % 2 ? accent : 0xf6f0e2);
  out.push(board(-e, e, null), board(e, w / 2, stripe), board(-w / 2, -e, stripe));

  // Chequered takeoff lip bar across the exact launch edge
  const lipY = profileY(s1) + 0.11;
  for (let k = 0; k < 22; k++) {
    out.push(S(box(1.04, 0.08, 1.1), { c: k % 2 ? 0xf6f0e2 : accent, r: 0.55 }, -10.9 + k * 1.04, lipY, -s1 + 0.55));
  }

  // Heavy dark-timber side stringer beams & solid end bulkhead on Huge mega-ramps
  const dropDepth = J.huge ? 24 : 9;
  for (const side of [-1, 1]) {
    out.push(S(grid(2, 17, (q, k) => {
      const s = s0 + (k / 16) * len;
      const top = profileY(s) + 0.12;
      const bot = Math.min(top - 0.8, groundAt(side * (HALF + 0.4), -s) - 1.5);
      return [side * (w / 2), q ? top : Math.max(top - dropDepth, bot), -s];
    }, { flip: side < 0 }), { c: (x, y) => (y > J.lipY - 3 ? 0x6c4c2f : 0x463220), r: 0.88, g: 'wood' }));
    // Steel safety rail along upper kicker edge
    for (let k = 0; k < 6; k++) {
      const s = s0 + (k / 5) * (len - 1.5), y = profileY(s);
      out.push(S(rod(0.14, 1.35, 0.14, 8), STEEL, side * (w / 2 + 0.18), y + 0.65, -s));
    }
  }
  const endBot = Math.min(J.lipY - 6, groundAt(0, -s1 - 2) - 2);
  out.push(S(box(w + 0.2, Math.max(2, J.lipY - endBot), 0.55), DARK_WOOD, 0, (J.lipY + endBot) * 0.5, -s1 + 0.25));

  return out;
}

// Build full steel/timber trestle lattice towers (trestle.js style!) beneath all 3 Huge mega-ramps
function buildMegaTrestles(root) {
  const beams = [];
  const topCol = new THREE.Color(0x9ca4ad), botCol = new THREE.Color(0x434a54);

  const addBeam = (a, b, thick, refY) => beams.push([a, b, thick, refY]);

  for (const J of COURSE.jumps.filter((q) => q.huge)) {
    const bents = [];
    const sStart = J.kickStart + 6, sEnd = J.lipS - 1;
    const nBents = 5;
    for (let b = 0; b < nBents; b++) {
      const s = sStart + (b / (nBents - 1)) * (sEnd - sStart), z = -s;
      const topY = profileY(s) - 0.6;
      const w0 = HALF + 0.3, splay = 0.16;
      const footAt = (side) => {
        let lat = w0, gy = topY - 12;
        for (let k = 0; k < 4; k++) {
          gy = Math.min(topY - 6, groundAt(side * lat, z) - 2.2);
          lat = w0 + Math.max(0, topY - gy) * splay;
        }
        return gy;
      };
      const feet = [-1, 1].map(footAt);
      const at = (side, y) => new THREE.Vector3(side * (w0 + Math.max(0, topY - y) * splay), y, z);
      const levels = [];
      const minF = Math.max(...feet) + 3.5;
      for (let y = minF; y < topY - 2.5; y += 7.5) levels.push(y);
      bents.push({ topY, feet, at, levels });

      // Main splayed legs
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1;
        addBeam(at(side, feet[k]), at(side, topY), 0.72, topY);
      }
      // Horizontal cross-beams & diagonal X-bracing between left & right legs
      const rungs = [Math.max(...feet), ...levels, topY];
      for (const y of levels) addBeam(at(-1, y), at(1, y), 0.44, topY);
      for (let k = 1; k < rungs.length; k++) {
        if (rungs[k] - rungs[k - 1] < 2.5) continue;
        addBeam(at(-1, rungs[k - 1]), at(1, rungs[k]), 0.32, topY);
        addBeam(at(1, rungs[k - 1]), at(-1, rungs[k]), 0.32, topY);
      }
      // Longitudinal ties & diagonal bracing to previous bent
      if (b > 0) {
        const prev = bents[b - 1];
        for (const side of [-1, 1]) {
          addBeam(prev.at(side, prev.topY - 0.8), at(side, topY - 0.8), 0.48, topY);
          const shared = Math.min(prev.levels.length, levels.length);
          for (let l = 0; l < shared; l++) {
            const yA = prev.levels[l], yB = levels[l];
            addBeam(prev.at(side, yA), at(side, yB), 0.36, topY);
            const yTop = l + 1 < shared ? levels[l + 1] : topY - 1;
            addBeam(prev.at(side, yA), at(side, yTop), 0.28, topY);
          }
        }
      }
    }
  }

  if (!beams.length) return;
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.35, envMapIntensity: 0.4 });
  const mesh = new THREE.InstancedMesh(geo, mat, beams.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), d = new THREE.Vector3(), mid = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  beams.forEach(([a, b, w, refY], i) => {
    d.copy(b).sub(a);
    const l = d.length() || 1;
    mid.copy(a).add(b).multiplyScalar(0.5);
    Q.setFromUnitVectors(UP, d.multiplyScalar(1 / l));
    mesh.setMatrixAt(i, M.compose(mid, Q, sc.set(w, l + w * 0.3, w)));
    const f = clamp((refY - mid.y) / 30, 0, 1);
    mesh.setColorAt(i, col.copy(topCol).lerp(botCol, f ** 0.8));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  root.add(mesh);
}

// Crisp painted roadside jump signboards & landing distance markers using picture()
function buildSignboards(root, kit) {
  const posts = [];
  for (const J of COURSE.jumps) {
    const tex = picture(512, 224, (g, w, h) => {
      g.fillStyle = '#191b22'; g.fillRect(0, 0, w, h);
      g.fillStyle = J.huge ? '#d83b24' : '#efb23a'; g.fillRect(0, 0, w, 24); g.fillRect(0, h - 18, w, 18);
      g.fillStyle = J.huge ? '#d83b24' : '#efb23a';
      g.fillRect(26, 42, 134, 48);
      g.fillStyle = J.huge ? '#f6f0e2' : '#17181d';
      g.font = '800 32px "Roboto Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(J.huge ? 'HUGE' : 'MEDIUM', 93, 68);
      g.fillStyle = '#c8c4b8'; g.font = '700 30px "Roboto Condensed", sans-serif'; g.textAlign = 'left';
      g.fillText(`JUMP 0${J.index + 1} · ${J.gap}M GAP`, 176, 68);
      g.fillStyle = '#f6f0e2'; g.font = '800 54px "Roboto Condensed", sans-serif';
      g.fillText(J.name.toUpperCase(), 26, 152);
    });
    const signMat = [
      new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, envMapIntensity: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.6 }),
    ];
    const s = J.kickStart - 22, x = -(HALF + 5.8), z = -s, y = groundAt(x, z);
    const board = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.15, 0.28), signMat);
    board.position.set(x, y + 4.4, z);
    board.rotation.set(-0.22, 0.28, 0);
    board.castShadow = true;
    root.add(board);
    for (const dx of [-2.4, 2.4]) posts.push(S(rod(0.16, 5.2, 0.16, 8), STEEL, x + dx * Math.cos(0.28), y + 2.0, z - dx * Math.sin(0.28)));

    // Distance marker signs (100m, 150m, 200m) along Huge landings
    if (J.huge) {
      for (const dist of [100, 150, 200]) {
        const ds = J.lipS + dist;
        if (ds > J.landEnd - 6) continue;
        const dtex = picture(256, 144, (g, w, h) => {
          g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#d83b24'; g.fillRect(0, 0, w, 24);
          g.fillStyle = '#17181d'; g.font = '800 84px "Roboto Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(`${dist}M`, w / 2, h / 2 + 12);
        });
        const dm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 0.18), [
          signMat[0], signMat[0], signMat[0], signMat[0],
          new THREE.MeshStandardMaterial({ map: dtex, roughness: 0.5 }), signMat[0],
        ]);
        const rx = HALF + 4.2, ry = groundAt(rx, -ds);
        dm.position.set(rx, ry + 2.8, -ds); dm.rotation.set(-0.2, -0.22, 0); dm.castShadow = true;
        root.add(dm);
        posts.push(S(rod(0.12, 3.2, 0.12, 8), STEEL, rx, ry + 1.3, -ds));
      }
    }
  }
  if (posts.length) {
    const pm = new THREE.Mesh(join(...posts), kit);
    pm.castShadow = pm.receiveShadow = true;
    root.add(pm);
  }
}

// Tall stadium floodlight towers illuminating Huge kickers & Finish Stadium (clear of all grandstand roofs)
function buildFloodlights(root, kit) {
  const spots = [];
  for (const J of COURSE.jumps.filter((q) => q.huge)) {
    for (const side of [-1, 1]) {
      spots.push([side * (HALF + 13.5), -(J.lipS - 8), side < 0 ? 0.5 : -0.5]);
      spots.push([side * (HALF + 13.5), -(J.landStart + 9), side < 0 ? 0.45 : -0.45]);
    }
  }
  for (const s of [COURSE.finishS - 28, COURSE.finishS + 10, COURSE.finishS + 52]) {
    for (const side of [-1, 1]) spots.push([side * (HALF + 28), -s, side < 0 ? 0.6 : -0.6]);
  }

  const parts = [], bulbs = [];
  for (const [x, z, turn] of spots) {
    const y = groundAt(x, z), H = 22;
    const tower = [
      S(rbox(2.4, 1.4, 2.4, 0.15, 1), STONE, 0, 0.4, 0),
      S(rod(0.32, H, 0.52, 8), DARK_STEEL, 0, H / 2, 0),
      S(rbox(5.6, 1.8, 0.6, 0.15, 1), INK, 0, H + 0.4, 0, 0.35),
      S(rbox(5.8, 0.25, 0.7, 0.08, 1), RED, 0, H + 1.35, -0.1, 0.35),
    ];
    parts.push(...put(tower, x, y - 0.5, z, turn));
    for (let k = -2; k <= 2; k++) {
      const lx = x + Math.cos(turn) * k * 1.05, lz = z - Math.sin(turn) * k * 1.05;
      bulbs.push([lx, y + H - 0.15, lz]);
    }
  }
  const tm = new THREE.Mesh(join(...parts), kit);
  tm.castShadow = tm.receiveShadow = true;
  root.add(tm);

  const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.38, 8, 6), new THREE.MeshBasicMaterial({ color: lit(0xffe1a8, GLOW.lamp) }), bulbs.length);
  const M = new THREE.Matrix4();
  bulbs.forEach((p, i) => bm.setMatrixAt(i, M.makeTranslation(...p)));
  bm.computeBoundingSphere();
  root.add(bm);
}

// Build all mega-ramp decks, trestles, signboards, floodlights, and iconic gap spectacles!
export function buildRampsAndSpectacles(kit) {
  const root = new THREE.Group();
  const staticParts = [];
  const ticks = [];
  const add = (list, x, y, z, ry = 0, s = 1) => staticParts.push(...put(list, x, y, z, ry, s));

  // 1. Hand-planked launch decks on ALL 6 kickers (timber planks, painted edges, chequered lip!)
  for (const J of COURSE.jumps) staticParts.push(...buildPlankDeck(J));

  // 2. Monumental steel/timber trestle towers under all 3 Huge mega-ramps
  buildMegaTrestles(root);

  // 3. Crisp painted roadside jump & distance signboards + stadium floodlights
  buildSignboards(root, kit);
  buildFloodlights(root, kit);

  // 4. ICONIC GAP SPECTACLES & LANDMARKS ALONG THE COURSE
  // Jump 1 (Warm-Up Table): Event Paddock — striped festival marquees, support vans & tyre walls
  {
    const s = START_S + 24;
    const tentColors = [0xd43824, 0x25568c, 0xefb23a, 0x2f7d52];
    for (let k = 0; k < 4; k++) {
      const side = k % 2 ? 1 : -1;
      const ts = s + Math.floor(k / 2) * 20, x = side * (HALF + 13.5), z = -ts;
      add(eventTent(tentColors[k]), x, groundAt(x, z) - 0.3, z, side < 0 ? HPI : -HPI);
    }
    for (let k = 0; k < 3; k++) {
      const side = k % 2 ? -1 : 1, vs = START_S + 14 + k * 15, x = side * (HALF + 23), z = -vs;
      add(paintedVehicle('van', COLOURS.van[k % COLOURS.van.length]), x, groundAt(x, z) - 0.1, z, side * 0.25);
    }
  }

  // Jump 2 (Ridge Kicker): Convoy of 4 detailed tour buses & rally lorries parked across the ravine below!
  {
    const J = COURSE.jumps[1], midS = (J.lipS + J.landStart) * 0.5;
    const fleet = [
      { kind: 'bus', col: 0xc82b24, dx: -9, dz: -5.5 },
      { kind: 'lorry', col: 0x25568c, dx: 7, dz: -5.5 },
      { kind: 'bus', col: 0xe6a628, dx: -7, dz: 5.5 },
      { kind: 'bus', col: 0x2e8268, dx: 9, dz: 5.5 },
    ];
    for (const V of fleet) {
      const x = V.dx, z = -(midS + V.dz), y = groundAt(x, z);
      add(paintedVehicle(V.kind, V.col), x, y - 0.1, z, V.dz < 0 ? 0 : Math.PI);
    }
  }

  // Jump 3 (Canyon Mega — 82m Huge): Animated Red Alpine Cable Car gliding across the river gorge!
  {
    const J = COURSE.jumps[2], midS = (J.lipS + J.landStart) * 0.5;
    // Runs east-west parallel to the river gorge, safely offset slightly ahead of the rider's peak sightline
    const cableZ = -(midS - 18);
    const stations = [-128, -54, 54, 128].map((x, k) => {
      const gy = groundAt(x, cableZ);
      const lift = (k === 0 || k === 3) ? 9 : 24;
      return new THREE.Vector3(x, Math.max(J.lipY - 12, gy + lift), cableZ);
    });
    const curve = new THREE.CatmullRomCurve3(stations, false, 'catmullrom', 0.2);
    const offset = new THREE.Vector3(0, 0, 3.6);
    stations.forEach((p, k) => {
      const gy = groundAt(p.x, p.z), h = Math.max(6, p.y - gy);
      if (k === 0 || k === 3) {
        add([
          S(rbox(12, 8.5, 11, 0.35, 2), WOOD, 0, 3.8, 0),
          S(rbox(14, 1.4, 13, 0.5, 3), SNOW, 0, 8.4, 0),
          S(rbox(7.5, 3.8, 0.4, 0.1, 1), GLASS, 0, 4.4, 5.4),
          S(rbox(2.6, 2.2, 0.4, 0.1, 1), WARM, -3.5, 4.2, 5.42),
        ], p.x, gy - 0.8, p.z, 0);
      } else {
        add([
          S(rod(0.95, h + 1, 0.65, 10), DARK_STEEL, 0, h / 2 - 0.5, 0),
          S(rbox(1.1, 0.75, 9.2, 0.18, 1), STEEL, 0, h, 0),
          S(rbox(2.4, 1.6, 2.4, 0.2, 1), STONE, 0, 0.5, 0),
        ], p.x, gy - 0.4, p.z, 0);
      }
    });
    const pts = curve.getPoints(64);
    for (const s of [-1, 1]) {
      const wire = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts.map((p) => p.clone().addScaledVector(offset, s))),
        new THREE.LineBasicMaterial({ color: 0x22262e }),
      );
      root.add(wire);
    }
    const cabinGeo = join(
      S(rbox(4.2, 3.1, 3.2, 0.65, 3), RED, 0, -4.4, 0),
      S(rbox(4.28, 1.25, 3.28, 0.28, 2), GLASS, 0, -4.0, 0),
      S(rbox(3.6, 0.48, 2.7, 0.22, 2), SNOW, 0, -2.75, 0),
      S(rod(0.14, 2.6, 0.14, 8), STEEL, 0, -1.4, 0),
      S(rbox(1.2, 0.36, 0.36, 0.1, 1), STEEL, 0, 0, 0),
    );
    const cabins = range(4, () => {
      const m = new THREE.Mesh(cabinGeo, kit);
      m.castShadow = m.receiveShadow = true;
      root.add(m);
      return m;
    });
    let ct = 0;
    const v = new THREE.Vector3();
    ticks.push((dt) => {
      ct += dt * 0.024;
      cabins.forEach((c, k) => {
        const f = (ct + k / 4) % 1, go = f < 0.5, q = go ? f * 2 : 2 - f * 2;
        curve.getPoint(0.04 + q * 0.92, v);
        c.position.copy(v).addScaledVector(offset, go ? 1 : -1);
        c.rotation.z = Math.sin(ct * 85 + k * 2) * 0.035;
      });
    });
  }

  // Jump 4 (Step-Down Bowl): Scenic Alpine Chalet Village overlooking both sides of the terraced bowl!
  {
    const J = COURSE.jumps[3];
    const village = [
      [-1, J.lipS + 14, 14, 11, 0.18],
      [1, J.lipS + 26, 12, 10, -0.22],
      [-1, J.landStart + 30, 15, 12, 0.12],
      [1, J.landStart + 46, 13, 10, -0.15],
    ];
    for (const [side, s, w, d, turn] of village) {
      const x = side * (HALF + 20), z = -s, y = groundAt(x, z);
      add(alpineChalet(w, d), x, y - 0.8, z, side < 0 ? HPI + turn : -HPI + turn);
    }
  }

  // Jump 5 (Skyline Launch — 94m Huge): Twin Stunt Jets parked wing-to-wing in the canyon gap below!
  {
    const J = COURSE.jumps[4], midS = (J.lipS + J.landStart) * 0.5;
    for (const [dz, col, turn] of [[-17, 0xd43824, 0.12], [17, 0x25568c, Math.PI - 0.12]]) {
      const z = -(midS + dz), y = groundAt(0, z);
      add(stuntJet(col), 0, y - 0.2, z, turn, 0.92);
    }
  }

  // Jump 6 (Colossal Finale — 108m Huge): Grand X-Games Stunt Pit (5 bright buses/lorries in formation below!)
  {
    const J = COURSE.jumps[5], midS = (J.lipS + J.landStart) * 0.5;
    const cols = [0xd43824, 0xefb23a, 0x25568c, 0x2f8a58, 0xd85c24];
    for (let k = 0; k < 5; k++) {
      const s = midS + (k - 2) * 11.5, z = -s, y = groundAt(0, z);
      const kind = k % 2 ? 'lorry' : 'bus';
      add(paintedVehicle(kind, cols[k]), (k % 2 ? -2.2 : 2.2), y - 0.15, z, k % 2 ? 0 : Math.PI);
    }
  }

  const staticMesh = new THREE.Mesh(join(...staticParts), kit);
  staticMesh.castShadow = staticMesh.receiveShadow = true;
  root.add(staticMesh);

  return { root, update: (dt) => { for (const fn of ticks) fn(dt); } };
}
