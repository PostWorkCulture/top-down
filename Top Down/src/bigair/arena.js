// Big Air AAA Stadium & Living World:
// - Start Gate with BIG AIR banner and working 3-lamp countdown lights (Finish.arch() craft)
// - Finish Arch with FINISH banner, confetti towers & waving chequered-flag marshals (Finish.people() craft)
// - Tiered concrete grandstands with animated cheering standcrowd spectators (Finish.crowd() craft)
// - Animated wind-rippling cloth flags on every jump lip & landing crest (Finish.flag() craft)
// - Architectural alpine Judges' Tower with Mia, Rex & Sloane raising score paddles at finish
// - Real game alpine forests (treeKinds from foliage.js), wind-swept grass meadows, wildflowers & boulders
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, rng } from '../noise.js';
import { shape as S, rbox, rod, ball, pill, join, put, picture, HALF as HPI } from '../shapes.js';
import { treeKinds, leafMaterial, tuftGeometry, grassMaterial, flowerGeometry, flowerMaterial } from '../foliage.js';
import { leafTexture } from '../paint.js';
import { scatter } from '../nature.js';
import { GLOW } from '../light.js';
import { COURSE, HALF, START_S, groundAt, profileY, segAt, gorgeCarve } from './course.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const WHITE = 0xf4efe2, INK = 0x1b1e24, SLATE = 0x4a505a, STONE = 0x9a9b9c, RED = 0xd83b24, GOLD = 0xefb23a;
const glossy = (c) => ({ c, r: 0.42 });

// Articulated figure matching Finish.racer() in src/finish.js
function person({ suit = WHITE, trim = SLATE, skin = 0xf0c4a0, hair = 0x3b2618, long = false, cap = true }) {
  const s = [
    S(pill(0.17, 0.62), glossy(suit), -0.19, 0.62, 0), S(pill(0.17, 0.62), glossy(suit), 0.19, 0.62, 0),
    S(rbox(0.36, 0.3, 0.52, 0.1), glossy(trim), -0.19, 0.15, 0.07), S(rbox(0.36, 0.3, 0.52, 0.1), glossy(trim), 0.19, 0.15, 0.07),
    S(pill(0.32, 0.5), glossy(suit), 0, 1.5, 0), S(rod(0.335, 0.13), glossy(trim), 0, 1.24, 0),
    S(rbox(0.13, 0.62, 0.05, 0.02), glossy(trim), 0, 1.6, 0.31),
    S(pill(0.11, 0.55), glossy(suit), 0.44, 1.5, 0, 0, 0, 0.32), S(ball(0.14, 10, 8), glossy(trim), 0.56, 1.14, 0),
    S(ball(0.36, 18, 14), { c: skin, r: 0.6 }, 0, 2.3, 0),
    S(new THREE.SphereGeometry(0.395, 18, 12, 0, 6.2832, 0, 1.6), { c: hair, r: 0.5 }, 0, 2.34, -0.05, -0.35),
  ];
  if (cap) {
    s.push(S(new THREE.SphereGeometry(0.41, 18, 8, 0, 6.2832, 0, 1.15), glossy(trim), 0, 2.4, 0), S(rbox(0.5, 0.06, 0.36, 0.03), glossy(trim), 0, 2.53, 0.42));
  }
  if (long) s.push(S(pill(0.13, 0.55), { c: hair, r: 0.5 }, 0, 2.05, -0.48, 0.35), S(ball(0.12, 8, 6), glossy(trim), 0, 2.4, -0.4));
  return s;
}
const armUp = (suit, trim) => [S(pill(0.11, 0.6), glossy(suit), 0, 0.36, 0), S(ball(0.15, 10, 8), glossy(trim), 0, 0.78, 0)];

// Animated cloth flag shader (matching Finish.flag() in src/finish.js)
function makeFlagMaterial(uniforms, color, checkTex) {
  const m = new THREE.MeshStandardMaterial({
    map: color ? null : checkTex, color: color || 0xffffff,
    roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.35,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = position.x * .16; transformed.z += sin(position.x * 1.7 - uTime * 8.5 + position.y * .5) * fl; transformed.y += sin(position.x * 1.1 - uTime * 6.5) * fl * .32;');
  };
  m.customProgramCacheKey = () => `ba-flag-${color || 'check'}`;
  return m;
}

/* ---------- 1. Start Gate (BIG AIR banner + working 3-lamp countdown) & Finish Arch ---------- */
function buildGates(root, kit) {
  const steel = { c: 0x2c3038, r: 0.38, m: 0.5 };
  const makeArch = (sPos, width, height, title, accentHex, hasLamps) => {
    const g = new THREE.Group();
    g.position.set(0, profileY(sPos), -sPos);
    const parts = [];
    for (const d of [-1, 1]) {
      parts.push(
        S(rbox(1.8, height + 3.5, 1.8, 0.16), { c: 0x262932, r: 0.48 }, d * width, height * 0.5 - 1.2, 0),
        S(rbox(2.3, 0.45, 2.3, 0.12), { c: WHITE, r: 0.5 }, d * width, height + 0.6, 0),
        S(rbox(2.3, 1.1, 2.3, 0.12), { c: STONE, r: 0.7 }, d * width, 0.4, 0),
        S(rbox(1.9, 1.6, 1.9, 0.12), { c: accentHex, r: 0.45 }, d * width, height * 0.45, 0),
      );
    }
    for (const y of [height - 1.2, height + 0.25]) {
      for (const z of [-0.95, -0.25]) parts.push(S(rod(0.13, width * 2 - 1.4), steel, 0, y, z, 0, 0, HPI));
    }
    const mesh = new THREE.Mesh(join(parts), kit);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);

    const tex = picture(2048, 256, (x, w, h) => {
      x.fillStyle = '#191b22'; x.fillRect(0, 0, w, h);
      x.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`; x.fillRect(0, 0, w, 24); x.fillRect(0, h - 24, w, 24);
      x.fillStyle = '#f4efe2';
      for (let a = 0; a < 37; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2 && (a < 2 || a > 34)) x.fillRect(a * 56, 24 + b * 52, 56, 52);
      x.font = 'italic 800 168px "Roboto Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (hasLamps) {
        x.fillText(title, 410, h / 2 + 6); x.fillText(title, 1638, h / 2 + 6);
      } else {
        x.fillText(title, w / 2, h / 2 + 6);
      }
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x17181d, roughness: 0.5 });
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, envMapIntensity: 0.35 });
    const head = new THREE.Group();
    head.position.set(0, height - 0.35, 0.72);
    head.rotation.x = -0.52; // tilted slightly back so it reads crisply from Behind & Wide camera
    g.add(head);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(width * 2 - 1.6, 2.75, 0.38), [dark, dark, dark, dark, face, dark]);
    sign.castShadow = true;
    head.add(sign);

    let lamps = null;
    if (hasLamps) {
      const boxMesh = new THREE.Mesh(join(
        S(rbox(8.8, 3.4, 0.72, 0.3), { c: 0x111216, r: 0.4 }, 0, 0, 0.28),
        [-1, 0, 1].map((i) => S(new THREE.TorusGeometry(1.12, 0.13, 10, 28), { c: 0x3b3e48, r: 0.4, m: 0.5 }, i * 2.65, 0, 0.65)),
      ), kit);
      head.add(boxMesh);
      lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1.05, 22, 14).scale(1, 1, 0.45), new THREE.MeshBasicMaterial(), 3);
      const m = new THREE.Matrix4();
      for (let i = 0; i < 3; i++) {
        lamps.setMatrixAt(i, m.makeTranslation((i - 1) * 2.65, 0, 0.58));
        lamps.setColorAt(i, new THREE.Color(0x1d0a0b));
      }
      head.add(lamps);
    }
    root.add(g);
    return { g, lamps };
  };

  const startGate = makeArch(START_S, HALF + 1.8, 10.6, 'BIG AIR', GOLD, true);
  makeArch(COURSE.finishS, HALF + 2.4, 13.0, 'FINISH · BIG AIR', RED, false);
  return startGate;
}

/* ---------- 2. Concrete Grandstands + Animated Cheering Crowd (Finish.stand & Finish.crowd) ---------- */
function buildGrandstandsAndCrowd(root, kit, uniforms, crowdLevel = 1) {
  const spots = [], p = [], c = [], roofParts = [], col = new THREE.Color(), r = rng(107);
  const quad = (a, b, d, e, hex) => {
    p.push(...a, ...b, ...d, ...b, ...e, ...d);
    col.set(hex);
    for (let i = 0; i < 6; i++) c.push(col.r, col.g, col.b);
  };

  // Place alpine-terraced concrete & timber grandstands safely clear of canyon cliff edges
  // and hugging the hillside slope along the 3 Huge landings + twin large Finish Stadium stands
  const stands = [];
  for (const J of COURSE.jumps.filter((q) => q.huge)) {
    const s0 = J.landStart + 28, s1 = Math.min(J.landEnd - 18, s0 + 38);
    for (const side of [-1, 1]) stands.push({ side, s0, s1, tiers: 5, front: HALF + 8.5, canopy: 0x25568c });
  }
  for (const side of [-1, 1]) stands.push({ side, s0: COURSE.finishS - 16, s1: COURSE.finishS + 46, tiers: 7, front: HALF + 10.5, canopy: RED });

  for (const ST of stands) {
    const deep = 1.9, rise = 1.1, base = 1.0;
    const back = ST.front + ST.tiers * deep;
    const yAt = (s) => groundAt(ST.side * (ST.front + 2.5), -s) - 0.8;
    const y0 = yAt(ST.s0), y1 = yAt(ST.s1), len = ST.s1 - ST.s0;
    const slopeY = (s) => y0 + ((s - ST.s0) / (len || 1)) * (y1 - y0);
    const P = (s, o, h) => [ST.side * o, slopeY(s) + h, -s];
    for (let s = ST.s0; s < ST.s1; s += 2) {
      const n = Math.min(ST.s1, s + 2), aisle = Math.round(s - ST.s0) % 18 === 8;
      quad(P(s, ST.front, -16), P(n, ST.front, -16), P(s, ST.front, base + 0.8), P(n, ST.front, base + 0.8), 0x8d8980);
      quad(P(s, ST.front, base + 0.8), P(n, ST.front, base + 0.8), P(s, ST.front + 0.35, base + 0.8), P(n, ST.front + 0.35, base + 0.8), 0xc4c0b4);
      for (let t = 0; t < ST.tiers; t++) {
        const o = ST.front + t * deep + (t ? 0 : 0.35), e = ST.front + (t + 1) * deep, h = base + t * rise;
        quad(P(s, o, h), P(n, o, h), P(s, e, h), P(n, e, h), aisle ? 0xb5b3ad : 0x8b8c8d);
        if (t < ST.tiers - 1) quad(P(s, e, h), P(n, e, h), P(s, e, h + rise), P(n, e, h + rise), 0x6e7075);
        if (!aisle) {
          quad(P(s, e - 0.75, h + 0.5), P(n, e - 0.75, h + 0.5), P(s, e - 0.1, h + 0.5), P(n, e - 0.1, h + 0.5), 0x5c626b);
          quad(P(s, e - 0.75, h), P(n, e - 0.75, h), P(s, e - 0.75, h + 0.5), P(n, e - 0.75, h + 0.5), 0x4b5058);
        }
      }
      const top = base + ST.tiers * rise + 0.9;
      quad(P(s, back, -16), P(n, back, -16), P(s, back, top), P(n, back, top), 0x7b7872);
      quad(P(s, back, top), P(n, back, top), P(s, back + 0.45, top), P(n, back + 0.45, top), 0xc4c0b4);
    }
    for (const s of [ST.s0, ST.s1]) for (let t = 0; t < ST.tiers; t++) {
      const a = ST.front + t * deep, h = base + t * rise;
      quad(P(s, a, -16), P(s, a + deep, -16), P(s, a, h + 0.9), P(s, a + deep, h + 0.9), 0x86847e);
    }
    // Sloped steel canopy roof & timber/steel support pillars following the exact hillside grade
    const midS = (ST.s0 + ST.s1) * 0.5, midY = slopeY(midS), pitchX = Math.atan2(y1 - y0, len);
    const roofW = ST.tiers * deep + 2.4, roofOff = base + ST.tiers * rise + 4.3;
    const midX = ST.side * (ST.front + ST.tiers * deep * 0.5);
    const roofLen = Math.hypot(len, y1 - y0) + 1.2;
    roofParts.push(
      S(rbox(roofW, 0.42, roofLen, 0.12, 1), { c: ST.canopy, r: 0.48 }, midX, midY + roofOff, -midS, pitchX, 0, ST.side * -0.08),
      S(box(0.45, 0.65, roofLen), { c: WHITE, r: 0.5 }, ST.side * (ST.front - 0.8), midY + roofOff + 0.18, -midS, pitchX, 0, 0),
    );
    for (let s = ST.s0 + 2; s <= ST.s1 - 2; s += 12) {
      const px = ST.side * (back - 0.2), sy = slopeY(s), h = roofOff - (base + ST.tiers * rise);
      roofParts.push(S(rod(0.24, h + 1, 0.24, 8), { c: 0x3b404a, r: 0.45, m: 0.45 }, px, sy + roofOff - h * 0.5, -s));
    }
    // Populate animated crowd spots along the sloped tiers
    for (let row = 0; row < ST.tiers; row++) for (let s = ST.s0 + 1.2; s < ST.s1 - 1.2; s += 1.55) {
      const w = Math.floor(s - ST.s0) % 18;
      if (w >= 7 && w <= 10) continue;
      if (r() > 0.68 * crowdLevel) continue;
      const o = ST.side * (ST.front + row * deep + 0.85);
      spots.push({ x: o, y: slopeY(s) + base + row * rise, z: -s, h: (ST.side > 0 ? -HPI : HPI) + (r() - 0.5) * 0.45, s: 0.88 + r() * 0.2 });
    }
  }

  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  sg.computeVertexNormals();
  const standMesh = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.3, side: THREE.DoubleSide }));
  standMesh.castShadow = standMesh.receiveShadow = true;
  root.add(standMesh);

  const canopyMesh = new THREE.Mesh(join(...roofParts), kit);
  canopyMesh.castShadow = canopyMesh.receiveShadow = true;
  root.add(canopyMesh);

  // Instanced cheering spectators (exact standcrowd vertex shader from src/finish.js!)
  const hype = { value: 0.2 };
  const arm = (g, v) => { g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
  const limb = (s) => arm(new THREE.CapsuleGeometry(0.12, 0.5, 1, 5).rotateZ(-s * 0.4).translate(s * 0.5, 1.66, 0), 1);
  const hand = (s) => arm(new THREE.SphereGeometry(0.16, 5, 4).translate(s * 0.66, 2.05, 0), 1);
  const parts = [
    [mergeGeometries([arm(new THREE.CapsuleGeometry(0.37, 0.75, 2, 8).translate(0, 0.95, 0), 0), limb(-1), limb(1)]), [0xd43824, 0x25568c, 0xefb23a, 0x2f8a58, 0x8d8678, 0x5d6673, 0xb4aea2, 0xb83878]],
    [mergeGeometries([arm(new THREE.SphereGeometry(0.36, 9, 7).translate(0, 1.84, 0), 0), hand(-1), hand(1)]), [0xf2c6a0, 0xe0a578, 0xbd7c50, 0x8a5433, 0x5c3822]],
    [arm(new THREE.SphereGeometry(0.4, 9, 5, 0, 6.2832, 0, 1.5).rotateX(-0.35).translate(0, 1.9, -0.03), 0), [0x23242c, 0x4a3020, 0x7a5a34, 0x33363d, 0x8a7350]],
  ];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  let first = null;
  for (const [geo, colors] of parts) {
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.78, envMapIntensity: 0.35 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uniforms.uTime; sh.uniforms.uHype = hype;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aArm; uniform float uTime, uHype;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 me = instanceMatrix[3].xyz; float ph = fract(sin(dot(me.xz, vec2(12.99, 78.23))) * 43758.5) * 6.283;
          transformed.y += max(0., sin(uTime * (5. + ph * .5) + ph)) * .36 * uHype - aArm * .72 * max(0., 1. - uHype);
          transformed.x += aArm * sin(uTime * 10. + ph) * .18 * uHype;`);
    };
    mat.customProgramCacheKey = () => 'standcrowd';
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
    if (first) mesh.instanceMatrix = first.instanceMatrix;
    else spots.forEach((sp, i) => mesh.setMatrixAt(i, m4.compose(v.set(sp.x, sp.y, sp.z), q.setFromAxisAngle(up, sp.h), sc.setScalar(sp.s))));
    first ||= mesh;
    for (let i = 0; i < spots.length; i++) mesh.setColorAt(i, col.set(colors[(r() * colors.length) | 0]));
    mesh.receiveShadow = true; mesh.computeBoundingSphere();
    root.add(mesh);
  }
  return hype;
}

/* ---------- 3. Animated Rippling Cloth Flags + Finish Marshals + Judges' Pavilion ---------- */
function buildFlagsMarshalsAndJudges(root, kit, uniforms) {
  const checkTex = picture(192, 128, (x) => {
    for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#141416' : '#f6f4ee'; x.fillRect(a * 32, b * 32, 32, 32); }
  });
  const matGold = makeFlagMaterial(uniforms, GOLD, checkTex);
  const matRed = makeFlagMaterial(uniforms, RED, checkTex);
  const matCheck = makeFlagMaterial(uniforms, null, checkTex);
  const clothGeo = (w, h) => new THREE.PlaneGeometry(w, h, 10, 3).translate(w / 2, 0, 0);
  const gBig = clothGeo(3.6, 2.1), gMed = clothGeo(2.8, 1.5);

  const poles = [];
  for (const J of COURSE.jumps) {
    const poleH = J.huge ? 10.5 : 7.2, mat = J.huge ? matRed : matGold, cg = J.huge ? gBig : gMed;
    for (const side of [-1, 1]) {
      const lx = side * (HALF + 1.8), ly = J.lipY, lz = -J.lipS;
      poles.push(S(rod(0.13, poleH + 1.5, 0.13, 8), { c: WHITE, r: 0.5 }, lx, ly + poleH * 0.5 - 0.8, lz));
      const f = new THREE.Mesh(cg, mat);
      f.position.set(lx, ly + poleH - 1.3, lz); f.rotation.y = side > 0 ? Math.PI : 0; f.castShadow = true;
      root.add(f);

      const cx = side * (HALF + 1.8), cy = J.crestY, cz = -J.landStart;
      poles.push(S(rod(0.11, 6.2, 0.11, 8), { c: WHITE, r: 0.5 }, cx, cy + 2.6, cz));
      const f2 = new THREE.Mesh(gMed, matGold);
      f2.position.set(cx, cy + 4.7, cz); f2.rotation.y = side > 0 ? Math.PI : 0; f2.castShadow = true;
      root.add(f2);
    }
  }

  // Animated chequered-flag marshals flanking the Finish Arch (matching Finish.people() in src/finish.js!)
  const wavers = [], big = 1.35;
  const marshalSpots = [
    { side: -1, ds: -3, hair: 0x5a2c14, skin: 0xe8b48c },
    { side: 1, ds: -3, hair: 0x1c1613, skin: 0xbd7c50 },
    { side: -1, ds: 9, hair: 0xb98a3c, skin: 0xf0c4a0 },
    { side: 1, ds: 9, hair: 0x15131a, skin: 0x8a5433 },
  ];
  for (const [n, F] of marshalSpots.entries()) {
    const x = F.side * (HALF + 2.4), z = -(COURSE.finishS + F.ds), y = profileY(COURSE.finishS) + 1.0, yaw = F.side < 0 ? HPI : -HPI;
    poles.push(
      S(rod(1.25, 5, 1.15, 24), { c: WHITE, r: 0.5 }, x, y - 2.5, z),
      S(rod(1.3, 0.28, 1.3, 24), glossy(RED), x, y - 0.18, z),
      ...put(person({ skin: F.skin, hair: F.hair, long: n % 2 === 0 }), x, y, z, yaw, big),
    );
    const arm = new THREE.Group();
    const o = new THREE.Vector3(-0.38, 1.72, 0).multiplyScalar(big).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    arm.add(new THREE.Mesh(join(armUp(WHITE, SLATE), S(rod(0.055, 4.3), { c: 0xb8b8bc, r: 0.3, m: 0.4 }, 0, 2.25, 0)), kit));
    arm.scale.setScalar(big);
    arm.position.set(x + o.x, y + o.y, z + o.z);
    arm.rotation.order = 'YXZ'; arm.rotation.y = yaw;
    const cloth = new THREE.Mesh(gBig, matCheck);
    cloth.position.set(0.05, 3.25, 0);
    arm.add(cloth);
    root.add(arm);
    wavers.push({ arm, cloth, ph: n * 1.6, yaw });
  }

  // Architectural Judges' Pavilion beside the finish arena (right side, facing the finish bowl)
  const jx = HALF + 16.5, jz = -(COURSE.finishS - 18), jy = groundAt(jx, jz);
  const WOOD = { c: 0x7e5432, r: 0.85, g: 'wood' }, DARK = { c: 0x1e212a, r: 0.6 }, STEEL = { c: 0x6f7782, r: 0.42, m: 0.45 };
  const GLASS = { c: 0x223344, r: 0.12, m: 0.25 }, WARM = { c: 0xffd284, e: GLOW.sign };
  const tower = [
    // Concrete plinth & splayed steel/timber columns
    S(rbox(7.8, 2.0, 17.5, 0.2, 1), { c: STONE, r: 0.92, g: 'crumb' }, 0, 0.4, 0),
    ...[-1, 1].flatMap((a) => [-1, 0, 1].map((b) => S(rod(0.36, 7.2, 0.36, 10), STEEL, a * 2.8, 4.2, b * 6.8))),
    // Upper broadcast deck, glowing glass commentary room & cantilevered alpine roof
    S(rbox(7.6, 0.75, 17.2, 0.15, 1), WOOD, 0, 7.6, 0),
    S(rbox(5.6, 3.8, 15.8, 0.18, 1), DARK, 0.7, 9.8, 0),
    S(box(0.35, 2.2, 14.4), GLASS, -2.1, 10.1, 0),
    S(box(0.25, 0.32, 13.6), WARM, -1.7, 11.4, 0),
    S(rbox(9.2, 0.55, 18.8, 0.15, 1), { c: RED, r: 0.45 }, -0.3, 12.0, 0, 0, 0, 0.08),
    S(rbox(9.3, 0.28, 18.9, 0.1, 1), { c: GOLD, r: 0.42 }, -0.3, 12.38, 0, 0, 0, 0.08),
    // Balcony judging desk facing the runway
    S(rbox(1.2, 1.35, 14.8, 0.1, 1), { c: WHITE, r: 0.55 }, -3.1, 8.6, 0),
    S(rbox(1.4, 0.16, 15.0, 0.05, 1), WOOD, -3.1, 9.3, 0),
  ];
  poles.push(...put(tower, jx, jy - 0.8, jz, 0));

  // Painted "JUDGES · BIG AIR" fascia banner along the pavilion balcony
  const jTex = picture(1024, 192, (g, w, h) => {
    g.fillStyle = '#191b22'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#efb23a'; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20);
    g.fillStyle = '#f4efe2'; g.font = '800 108px "Roboto Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('JUDGES · BIG AIR', w / 2, h / 2 + 6);
  });
  const jSign = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 2.2), new THREE.MeshStandardMaterial({ map: jTex, roughness: 0.5 }));
  jSign.position.set(jx - 3.74, jy + 7.45, jz); jSign.rotation.y = -HPI;
  root.add(jSign);

  // The 3 articulated Judges (Mia, Rex, Sloane) standing behind the desk raising "10" paddles at finish!
  const paddleTex = picture(128, 128, (g, w, h) => {
    g.fillStyle = '#f6f0e2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d83b24'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#17181d'; g.font = '800 72px "Roboto Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('10', w / 2, h / 2 + 4);
  });
  const paddleMat = new THREE.MeshStandardMaterial({ map: paddleTex, roughness: 0.45, side: THREE.DoubleSide });
  const judges = [];
  const specs = [
    { dz: -4.2, suit: 0xe05a2b, hair: 0x3b2214, skin: 0xf2c6a0, long: true },
    { dz: 0.0, suit: 0xefb23a, hair: 0x1b1a20, skin: 0x8a5433, long: false },
    { dz: 4.2, suit: 0x3f8fd4, hair: 0x7c5a32, skin: 0xe0a578, long: true },
  ];
  for (const [k, J] of specs.entries()) {
    const px = jx - 2.0, py = jy + 7.15, pz = jz + J.dz;
    poles.push(...put(person({ suit: J.suit, trim: INK, skin: J.skin, hair: J.hair, long: J.long, cap: false }), px, py, pz, -HPI, 1.25));
    const arm = new THREE.Group();
    arm.position.set(px, py + 2.15, pz + 0.5);
    arm.add(new THREE.Mesh(join(armUp(J.suit, INK), S(rod(0.06, 1.1), WOOD, 0, 1.15, 0)), kit));
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), paddleMat);
    card.position.set(0, 1.85, 0); card.rotation.y = -HPI;
    arm.add(card);
    arm.scale.setScalar(1.25);
    root.add(arm);
    judges.push({ arm, ph: k * 1.1 });
  }

  const staticMesh = new THREE.Mesh(join(...poles), kit);
  staticMesh.castShadow = staticMesh.receiveShadow = true;
  root.add(staticMesh);
  return { wavers, judges };
}

/* ---------- 4. Real Game Alpine Forest, Meadows, Wildflowers & Granite Boulders ---------- */
function buildNature(root, noise, uniforms, quality) {
  const r = rng(42);
  const K = treeKinds(uniforms);
  const snowFirMat = leafMaterial(leafTexture({ dark: [14, 52, 58], mid: [66, 118, 120], light: [238, 246, 255], seed: 14, needle: true }), uniforms);
  const kinds = {
    pineA: K.pineA,
    pineB: K.pineB,
    firA: { ...K.pineA, mat: snowFirMat },
    firB: { ...K.pineB, mat: snowFirMat },
    greenA: K.greenA,
    bush: K.bush,
  };
  const place = Object.fromEntries(Object.keys(kinds).map((k) => [k, []]));

  // Keep trees clear of the runway, grandstands, chalets, cable car stations, and camera corridor
  const clearZone = (x, s) => {
    const ax = Math.abs(x);
    if (ax < HALF + 14) return true;
    // Keep camera sightline clean on the southern approach & near Huge stands
    if (ax < HALF + 32 && s > COURSE.finishS - 32 && s < COURSE.finishS + 68) return true;
    if (ax < HALF + 30) {
      for (const J of COURSE.jumps) {
        if (J.huge && s > J.landStart - 8 && s < J.landEnd + 8) return true;
        if (J.id === 'bowl' && s > J.lipS && s < J.landStart + 62) return true;
      }
      if (s < START_S + 65) return true;
    }
    return false;
  };

  // Scatter ~950 lush alpine trees across the valley walls, terraces, and backdrop mountain bowl
  const treeTries = Math.round((quality?.trees || 1200) * 1.15);
  const placed = [];
  for (let i = 0; i < treeTries; i++) {
    const side = r() < 0.5 ? -1 : 1;
    const s = -65 + r() * (COURSE.endS + 230);
    const x = s > COURSE.finishS + 85 ? (r() - 0.5) * 340 : side * (HALF + 14 + Math.pow(r(), 1.15) * 165);
    const z = -s;
    if (clearZone(x, s)) continue;
    if (gorgeCarve(s, Math.abs(x)) > 11) continue; // keep steep gorge river banks rocky, not forested

    const y = groundAt(x, z), lift = y - profileY(s);
    if (lift > 52) continue; // above treeline -> snowy rock peaks!
    const clumped = fbm(x * 0.022, z * 0.022, 3, 0, 19);
    if (r() > 0.25 + clumped * 0.85) continue;

    let kind, scale = 0.92 + r() * 0.65;
    if (lift > 20 || s > COURSE.finishS + 100) {
      kind = r() < 0.5 ? 'firA' : 'firB';
      scale *= 1.05;
    } else if (r() < 0.72) {
      kind = r() < 0.5 ? 'pineA' : 'pineB';
    } else if (r() < 0.65) {
      kind = 'greenA';
    } else {
      kind = 'bush'; scale = 0.65 + r() * 0.65;
    }

    const gap = kind === 'bush' ? 3.0 : 5.2 * scale;
    let close = false;
    for (let k = Math.max(0, placed.length - 48); k < placed.length; k++) {
      const q = placed[k];
      if ((q.x - x) ** 2 + (q.z - z) ** 2 < gap * gap) { close = true; break; }
    }
    if (close) continue;
    placed.push({ x, z });
    place[kind].push({
      x, y: y - 0.25, z, r: r() * 6.283, s: scale,
      rx: (r() - 0.5) * 0.09, rz: (r() - 0.5) * 0.09,
      c: new THREE.Color().setHSL(0, 0, 0.82 + r() * 0.18).lerp(new THREE.Color(r() < 0.5 ? 0xffe9a0 : 0xb4e2ff), r() * 0.3),
    });
  }
  for (const k in kinds) {
    if (!place[k].length) continue;
    scatter(root, kinds[k].leaves, kinds[k].mat, place[k], { cell: 120, cast: true });
    if (kinds[k].wood) scatter(root, kinds[k].wood, kinds[k].bark, place[k].map((q) => ({ ...q, c: null })), { cell: 120, cast: true });
  }

  // Wind-swept alpine meadow grass tufts & wildflowers flanking the track verges (foliage.js!)
  const grass = [], flowers = [];
  const step = Math.max(2.6, (quality?.grassStep || 2.2) * 1.25);
  const FC = [new THREE.Color(0xf6f2e8), new THREE.Color(0xffc926), new THREE.Color(0x4c8eff), new THREE.Color(0xf078d0)];
  for (let s = -20; s < COURSE.endS + 40; s += step) {
    const seg = segAt(s);
    if (seg.kind === 'gap') continue;
    for (const side of [-1, 1]) {
      for (let d = HALF + 4.2; d <= HALF + 28; d += step) {
        const px = side * (d + (r() - 0.5) * step * 1.1), pz = -(s + (r() - 0.5) * step * 1.1);
        if (gorgeCarve(-pz, Math.abs(px)) > 6) continue;
        const y = groundAt(px, pz);
        if (y - profileY(-pz) > 16) continue;
        const sc = (0.78 + fbm(px * 0.05, pz * 0.05, 2, 0, 31) * 0.65) * (quality?.grassScale || 1);
        grass.push({ x: px, y: y - 0.06, z: pz, r: r() * 6.283, s: sc });
        if (r() < 0.09) {
          flowers.push({ x: px, y, z: pz, r: r() * 6.283, s: sc * 1.05, c: FC[(r() * FC.length) | 0] });
        }
      }
    }
  }
  if (grass.length) scatter(root, tuftGeometry(quality?.blades || 5), grassMaterial(noise, uniforms), grass, { cell: 70, grass: true });
  if (flowers.length) scatter(root, flowerGeometry(), flowerMaterial(uniforms), flowers, { cell: 110, grass: true });

  // Sculpted faceted granite boulders along canyon gorges, riverbanks, and rocky valley ledges (nature.js!)
  const rockGeo = new THREE.IcosahedronGeometry(1, 2), pa = rockGeo.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const k = 0.78 + fbm(pa.getX(i) * 1.7 + 9, pa.getY(i) * 1.7 + pa.getZ(i) * 2.3, 2, 0, 3) * 0.45;
    pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k * 0.78, pa.getZ(i) * k);
  }
  rockGeo.computeVertexNormals();
  const shades = [0x8b867d, 0x6c6862, 0xa89f92, 0x5c5b58].map((h) => new THREE.Color(h));
  const rocks = [];
  for (let i = 0; i < 650; i++) {
    const side = r() < 0.5 ? -1 : 1;
    const s = -30 + r() * (COURSE.endS + 140);
    const inGorge = gorgeCarve(s, 30) > 6;
    const x = inGorge ? (r() - 0.5) * 140 : side * (HALF + 8 + r() * 115);
    if (!inGorge && Math.abs(x) < HALF + 6) continue;
    if (inGorge && Math.abs(x) < HALF + 2) continue;
    const z = -s, y = groundAt(x, z);
    rocks.push({
      x, y: y - 0.2, z, r: r() * 6.283, rx: r() * 0.6,
      s: inGorge ? 0.9 + r() * 2.4 : 0.7 + r() * 1.9,
      c: shades[(r() * shades.length) | 0],
    });
  }
  scatter(root, rockGeo, new THREE.MeshStandardMaterial({ roughness: 0.94, flatShading: true, envMapIntensity: 0.28 }), rocks, { cell: 110, cast: true });

  return kinds;
}

/* ---------- Assemble all Stadium & Living World pieces ---------- */
export function buildArena({ noise, uniforms, quality, kit }) {
  const root = new THREE.Group();
  const startGate = buildGates(root, kit);
  const hype = buildGrandstandsAndCrowd(root, kit, uniforms, quality?.crowd ?? 1);
  const { wavers, judges } = buildFlagsMarshalsAndJudges(root, kit, uniforms);
  const kinds = buildNature(root, noise, uniforms, quality);

  let litKey = null, up = 0.2, party = 0, overWas = false;
  const qCol = new THREE.Color();

  function update(dt, { race, fx, sound }) {
    // 1. Start Gate 3-lamp countdown lights (Red, Red, Red -> glowing Green on GO!)
    const n = Math.ceil(race.count - 0.6);
    const key = race.count > 0.6 ? 4 - Math.max(1, Math.min(3, n)) : race.time < 3 && !race.autopilot ? 'go' : 'off';
    if (key !== litKey && startGate.lamps) {
      litKey = key;
      for (let i = 0; i < 3; i++) {
        startGate.lamps.setColorAt(
          i,
          key === 'go' ? qCol.setRGB(0.05, 2.6, 0.3) : typeof key === 'number' && i < key ? qCol.setRGB(0.95, 0, 0.004) : qCol.set(0x1d0a0b),
        );
      }
      startGate.lamps.instanceColor.needsUpdate = true;
    }

    // 2. Crowd hype swells when soaring over Huge ramps and explodes at the finish!
    const p = race.player, s = -p.z;
    const want = race.over ? 1.55 : p.air ? 1.15 : s > COURSE.finishS - 180 ? 0.85 : 0.25;
    up += (want - up) * Math.min(1, dt * 4);
    hype.value = up;

    // 3. Finish marshals wave chequered flags with excitement as you approach & cross the line
    const wave = race.over ? 1 : Math.max(0.15, Math.min(1, (s - (COURSE.finishS - 180)) / 150));
    for (const W of wavers) {
      W.ph += dt * (3 + 4.5 * wave);
      W.arm.rotation.z = Math.sin(W.ph) * 0.78 * wave;
      W.arm.rotation.x = 0.12 + (0.25 + Math.cos(W.ph * 2) * 0.22) * wave;
      W.arm.rotation.y = W.yaw + Math.cos(W.ph) * 0.42 * wave;
      W.cloth.scale.x = 0.2 + 0.8 * wave;
    }

    // 4. Judges raise their score paddles when you cross the finish line!
    for (const J of judges) {
      const target = race.over ? 0.05 + Math.sin(uniforms.uTime.value * 4 + J.ph) * 0.12 : 2.55;
      J.arm.rotation.z += (target - J.arm.rotation.z) * Math.min(1, dt * 5);
    }

    // 5. Confetti cannons from the Finish Arch towers when you finish
    if (race.over && !overWas) party = 4.8;
    if (!race.over) party = 0;
    overWas = race.over;
    if (party > 0 && fx) {
      party = Math.max(0, party - dt);
      for (const side of [-(HALF + 2.4), HALF + 2.4]) {
        for (let k = dt * 80 * Math.min(1, party); k > 0; k--) {
          if (Math.random() < k) {
            fx.emit(
              `paper${(Math.random() * 5) | 0}`,
              side, COURSE.finishY + 13.5, -COURSE.finishS,
              -Math.sign(side) * (5 + Math.random() * 10), 4 + Math.random() * 6, (Math.random() - 0.5) * 14,
            );
          }
        }
      }
    }
  }

  return { root, kinds, update };
}
