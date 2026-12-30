// Big Air AAA terrain, motocross earth runway, chalk markings, foam edge blocks, and mountain gorge river.
// Uses the same multi-biome GLSL terrain shader architecture as terrain.js and earthMaterial from dirt.js
// so Big Air visually matches the highest craft in Top Down.
import * as THREE from 'three';
import { fbm, makeSlopeTexture, smooth } from '../noise.js';
import { earthMaterial } from '../dirt.js';
import { scatter } from '../nature.js';
import { rbox } from '../shapes.js';
import { COURSE, HALF, WALL, START_S, groundAt, profileY, segAt, gorgeCarve } from './course.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Rich alpine-loam motocross earth palette (warm mountain clay + dark damp ruts + sunlit pale grit)
const DIRT_LOOK = {
  c: [[0.145, 0.072, 0.036], [0.295, 0.165, 0.082]],
  damp: [0.082, 0.042, 0.022],
  pale: [0.46, 0.34, 0.21],
};

/* ---------- 1. Multi-biome alpine mountain valley (matching terrain.js shader quality) ---------- */
function mountainMaterial(noise, uniforms) {
  const slope = makeSlopeTexture(noise);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise };
    s.uniforms.uSlope = { value: slope };
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aBio; varying vec4 vBio; varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBio = aBio; vW = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uNoise, uSlope; uniform float uTime;
        varying vec4 vBio; varying vec3 vW;
        float gRough; vec3 gN;
        vec3 crumple(vec3 p, vec3 n) {
          vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z + 1e-4;
          return texture2D(uNoise, p.zy * .042).rgb * w.x + texture2D(uNoise, p.xz * .042).rgb * w.y + texture2D(uNoise, p.xy * .042).rgb * w.z;
        }`)
      .replace('#include <color_fragment>', `
        vec3 wn = normalize(cross(dFdx(vW), dFdy(vW)));
        vec4 a = texture2D(uNoise, vW.xz * .011), b = texture2D(uNoise, vW.xz * .068), c = texture2D(uNoise, vW.xz * .31), far = texture2D(uNoise, vW.xz * .0025);
        float j = (b.r - .5) * 1.05 + (c.r - .5) * .45;
        vec4 b2 = texture2D(uNoise, mat2(.809, .588, -.588, .809) * vW.xz * .0437 + .37);
        vec4 c2 = texture2D(uNoise, mat2(.601, -.799, .799, .601) * vW.xz * .173 + .71);
        float bb = clamp((b.r + b2.r - 1.) * .75 + .5, 0., 1.), cc = clamp((c.r + c2.r - 1.) * .75 + .5, 0., 1.), cg = clamp((c.g + c2.g - 1.) * .75 + .5, 0., 1.);

        float steep = 1. - smoothstep(.56, .84, wn.y);
        float rock = smoothstep(.36, .56, max(vBio.w, steep * 1.15) + j * .45);
        float snow = smoothstep(.42, .54, vBio.x + j * .5) * (1. - steep * .75);
        float scree = smoothstep(.40, .55, vBio.y + j * .45);
        float dirt = smoothstep(.40, .54, vBio.z + j * .6);

        vec3 cr = crumple(vW, wn), cf = crumple(vW * 3.1 + 7., wn);
        // Sunlit alpine meadow grass with subtle far tonal shifts
        vec3 grass = mix(vec3(.058, .112, .018), vec3(.148, .212, .032), a.r * .85 + (c.g - .5) * .25);
        grass = mix(grass, vec3(.088, .162, .028), smoothstep(.48, .72, bb) * .48);
        grass *= mix(vec3(.90, .96, 1.04), vec3(1.12, 1.04, .90), smoothstep(.32, .68, far.r));
        // Warm mountain dirt & canyon gravel scree
        vec3 dirtC = mix(vec3(.135, .068, .034), vec3(.255, .138, .068), smoothstep(.25, .75, bb * .5 + cc * .5)) * (.72 + cg * .55);
        dirtC = mix(dirtC, vec3(.38, .27, .18), step(.80, texture2D(uNoise, vW.xz * .52).g) * .45);
        vec3 screeC = mix(vec3(.19, .17, .15), vec3(.34, .30, .25), smoothstep(.2, .8, bb * .6 + a.r * .4)) * (.84 + cg * .32);
        // Stratified alpine granite & warm sunlit canyon rock bands
        vec3 granite = mix(vec3(.068, .062, .060), vec3(.29, .265, .24), smoothstep(.0, .58, cr.b * .7 + cf.b * .3));
        granite *= mix(vec3(.84, .89, 1.0), vec3(1.14, 1.02, .90), smoothstep(.32, .68, cr.r));
        granite *= (.88 + .16 * sin(vW.y * 1.15 + cr.r * 5.2));
        // High mountain snow with subtle crisp glint
        vec3 snowC = mix(vec3(.58, .68, .82), vec3(.84, .87, .92), smoothstep(.3, .7, bb)) * (.93 + cg * .14);

        vec3 col = mix(grass, screeC, scree);
        col = mix(col, dirtC, dirt);
        col = mix(col, granite, rock);
        // Moss rim where rock meets alpine meadow
        col = mix(col, vec3(.12, .155, .02), smoothstep(.18, .42, max(vBio.w, steep) + j * .45) * (1. - rock) * (1. - snow) * (1. - dirt));
        col = mix(col, snowC, snow);
        col += snow * step(.984, texture2D(uNoise, vW.xz * .9 + cameraPosition.xz * .002).g) * 1.1;
        diffuseColor.rgb = col;

        vec3 tw = pow(abs(wn), vec3(4.)); tw /= tw.x + tw.y + tw.z + 1e-4;
        #define TRI(S) (vec3(0., texture2D(uSlope, vW.zy * S).gr - .502) * tw.x + vec3(texture2D(uSlope, vW.xz * S).r - .502, 0., texture2D(uSlope, vW.xz * S).g - .502) * tw.y + vec3(texture2D(uSlope, vW.xy * S).rg - .502, 0.) * tw.z)
        gN = -rock * (TRI(.042) * 4.4 + TRI(.13) * 2.2);
        vec2 fold = texture2D(uSlope, vW.xz * .07).ba - .502, fine = texture2D(uSlope, vW.xz * .27).ba - .502, crisp = texture2D(uSlope, vW.xz * .085).rg - .502;
        float flat_ = 1. - rock, turf = flat_ * (1. - snow) * (1. - dirt) * (1. - scree);
        gN -= flat_ * (vec3(fold.x, 0., fold.y) * (snow * .75 + dirt * 1.4 + scree * .6 + turf * .24)
                     + vec3(fine.x, 0., fine.y) * (snow * .32 + dirt * 1.0 + scree * .45 + turf * .16)
                     + vec3(crisp.x, 0., crisp.y) * (snow * .22 + dirt * .5));
        gRough = mix(.95, .58, snow * .52);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gN, 0.)).xyz);');
  };
  m.customProgramCacheKey = () => 'bigair-mountain';
  return m;
}

export function buildMountain(noise, uniforms) {
  // Non-uniform X columns: crisp resolution along track edges & gorges, broader steps far up the outer alpine peaks
  const halfX = [0, 4, 8, 11.5, 13.5, 16, 19.5, 24, 29.5, 36, 44, 54, 66, 80, 96, 115, 138, 165, 198, 238];
  const xs = [...halfX.slice(1).reverse().map((v) => -v), ...halfX];
  const cols = xs.length;
  const sMin = -92, sMax = COURSE.endS + 255, ds = 4.0;
  const rows = Math.ceil((sMax - sMin) / ds) + 1;

  const pos = new Float32Array(rows * cols * 3);
  const bio = new Float32Array(rows * cols * 4); // [snow, scree, dirt, rock]

  for (let r = 0; r < rows; r++) {
    const s = sMin + r * ds, z = -s, seg = segAt(s), base = profileY(s);
    for (let c = 0; c < cols; c++) {
      const x = xs[c], ax = Math.abs(x);
      let y = groundAt(x, z);
      // Tuck mountain ground slightly under the solid motocross runway so the earth road mesh sits crisply on top with zero z-fighting
      if (ax <= HALF + 1.8 && seg.kind !== 'gap') y -= 0.35;
      const idx = r * cols + c;
      pos[idx * 3] = x; pos[idx * 3 + 1] = y; pos[idx * 3 + 2] = z;

      const carve = gorgeCarve(s, ax);
      const liftAbove = y - base;
      const snow = clamp(smooth(22, 58, liftAbove) + smooth(COURSE.finishS + 145, COURSE.finishS + 210, s) * 0.85, 0, 1);
      const rock = clamp(smooth(46, 110, ax) * 0.82 + smooth(4, 15, carve) * 0.85 + smooth(COURSE.finishS + 115, COURSE.finishS + 175, s) * 0.78, 0, 1);
      const scree = clamp(smooth(6, 18, carve) * (1 - smooth(24, 52, ax)), 0, 1);
      const dirt = clamp(1 - smooth(HALF + 0.5, HALF + 6.5, ax), 0, 1) * (seg.kind === 'gap' ? 0.3 : 0.9);
      bio[idx * 4] = snow; bio[idx * 4 + 1] = scree; bio[idx * 4 + 2] = dirt; bio[idx * 4 + 3] = rock;
    }
  }

  const ind = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let k = 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
    // Normal points +Y (z decreases as r increases)
    if ((r + c) & 1) { ind[k++] = a; ind[k++] = b; ind[k++] = e; ind[k++] = a; ind[k++] = e; ind[k++] = d; }
    else { ind[k++] = a; ind[k++] = b; ind[k++] = d; ind[k++] = b; ind[k++] = e; ind[k++] = d; }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aBio', new THREE.BufferAttribute(bio, 4));
  geo.setIndex(new THREE.BufferAttribute(ind, 1));
  geo.computeVertexNormals();

  // Tile into frustum-culled chunks along the course just like terrain.js
  const group = new THREE.Group(), mat = mountainMaterial(noise, uniforms);
  const CHUNK = 48, box = new THREE.Box3(), v3 = new THREE.Vector3();
  for (let r0 = 0; r0 < rows - 1; r0 += CHUNK) {
    const r1 = Math.min(rows - 1, r0 + CHUNK), list = [];
    box.makeEmpty();
    for (let r = r0; r < r1; r++) for (let c = 0; c < cols - 1; c++) {
      const q = (r * (cols - 1) + c) * 6;
      for (let e = 0; e < 6; e++) { const vi = ind[q + e]; list.push(vi); box.expandByPoint(v3.fromArray(pos, vi * 3)); }
    }
    const tg = new THREE.BufferGeometry();
    for (const attr of ['position', 'normal', 'aBio']) tg.setAttribute(attr, geo.attributes[attr]);
    tg.setIndex(list); tg.boundingBox = box.clone(); tg.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(tg, mat);
    m.receiveShadow = m.castShadow = true;
    group.add(m);
  }
  return group;
}

/* ---------- 2. Motocross Packed-Earth Runway + Sculpted Berms + Chalk + Foam Blocks ---------- */
export function buildRunway(noise, sunDir) {
  const group = new THREE.Group();
  const mat = earthMaterial(noise, DIRT_LOOK);

  // Cross-section from left skirt across left sculpted berm -> packed runway -> right sculpted berm -> right skirt
  // [offsetX, localHeight, bankFactor, darkFactor, isSkirt]
  const LEFT = [
    [-16.4, -2.6, 0.5, 0.85, true],
    [-15.1, -0.45, 0.45, 0.25, false],
    [-14.3, 0.62, 0.82, 0, false],
    [-13.5, 1.48, 1.0, 0, false],
    [-12.8, 1.32, 0.92, 0, false],
    [-12.3, 0.72, 0.68, 0, false],
    [-12.0, 0.0, 0.05, 0, false],
  ];
  const MIDS = [-8.4, -4.2, 0, 4.2, 8.4].map((x) => [x, 0, 0, 0, false]);
  const RIGHT = [...LEFT].reverse().map(([x, h, b, d, sk]) => [-x, h, b, d, sk]);
  const PROF = [...LEFT, ...MIDS, ...RIGHT];
  const cols = PROF.length;

  // Build contiguous earth stretches (breaking cleanly across open gaps so lips show sculpted earth/timber cutaways)
  const stretches = [];
  let s0 = -16;
  for (const J of COURSE.jumps) {
    if (!J.table) {
      stretches.push([s0, J.lipS]);
      s0 = J.landStart;
    }
  }
  stretches.push([s0, COURSE.endS + 6]);

  const sunZ = sunDir[2] / (Math.hypot(sunDir[0], sunDir[2]) || 1);
  const pos = [], col = [], uv = [], idx = [];

  for (const [aS, bS] of stretches) {
    const ds = 1.6, steps = Math.max(2, Math.ceil((bS - aS) / ds));
    const base = pos.length / 3;
    for (let r = 0; r <= steps; r++) {
      const s = aS + (bS - aS) * (r / steps), z = -s, y0 = profileY(s);
      const slope = (profileY(s + 0.5) - profileY(s - 0.5));
      // Match hillLight() in road.js: slopes facing the sun brighten naturally
      const lit = clamp(0.5 + clamp(-slope * sunZ * 0.65, -0.35, 0.35), 0.15, 0.85);
      // Taper outer berms smoothly right at gap lips and crest entries
      const endFade = Math.min(smooth(0, 6, s - aS), smooth(0, 6, bS - s));

      for (let c = 0; c < cols; c++) {
        const [ox, oh, bank, dark, skirt] = PROF[c];
        const j = bank > 0.2 ? (fbm(s * 0.18, c * 1.9 + (ox > 0 ? 7 : 2), 2, 0, 5) - 0.5) * 0.42 * endFade : 0;
        const x = ox + (bank > 0.5 ? j * 0.5 : 0);
        let y;
        if (skirt) {
          y = Math.min(y0 - 0.35, groundAt(x, z) - 0.65);
        } else {
          y = y0 + (oh > 0 ? oh * (0.35 + 0.65 * endFade) : oh) + j;
        }
        pos.push(x, y, z);
        col.push(lit, bank * endFade, dark);
        uv.push(s * 0.4, Math.abs(ox) > HALF ? Math.sign(ox) * (Math.abs(ox) - HALF + 7.5) : ox * 0.62);
      }
    }

    for (let r = 0; r < steps; r++) for (let c = 0; c < cols - 1; c++) {
      const a = base + r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, b, e, a, e, d);
    }

    // Sculpted earth end-walls at jump lips and landing crests so you see solid earth faces over the gorge
    for (const [endRow, dir] of [[0, -1], [steps, 1]]) {
      const s = endRow === 0 ? aS : bS;
      if (s <= -14 || s >= COURSE.endS) continue;
      const b0 = pos.length / 3;
      for (let c = 0; c < cols; c++) {
        const q = (base + endRow * cols + c) * 3;
        const px = pos[q], py = pos[q + 1], pz = pos[q + 2];
        const floor = Math.min(py - 1.5, groundAt(px, pz - dir * 2.5) - 1.8);
        pos.push(px, py, pz, px, floor, pz);
        col.push(0.42, 0.55, 0.45, 0.36, 0.55, 0.98);
        uv.push(s * 0.4, 0, s * 0.4, 0);
      }
      for (let c = 0; c < cols - 1; c++) {
        const a = b0 + c * 2;
        if (dir > 0) idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
        else idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const roadMesh = new THREE.Mesh(g, mat);
  roadMesh.castShadow = roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Crisp motocross chalk markings: Start line, Finish chequer strip, takeoff lines, and landing distance bars
  const cp = [], cc = [], ci = [];
  const K = new THREE.Color(0xf4efe2), GOLD = new THREE.Color(0xf0b83a), RED = new THREE.Color(0xdc4424);
  const mark = (sA, sB, xA, xB, color, alpha = 0.86) => {
    const b0 = cp.length / 3;
    for (const s of [sA, sB]) for (const x of [xA, xB]) {
      cp.push(x, profileY(s) + 0.06, -s);
      cc.push(color.r, color.g, color.b, alpha);
    }
    ci.push(b0, b0 + 1, b0 + 3, b0, b0 + 3, b0 + 2);
  };
  // Chequered start & finish lines
  for (const lineS of [START_S, COURSE.finishS]) {
    const rowsC = lineS === COURSE.finishS ? 4 : 2;
    for (let r = 0; r < rowsC; r++) for (let c = 0; c < 18; c++) {
      const dark = (r + c) % 2 === 0;
      mark(lineS + r * 1.15 - rowsC * 0.55, lineS + (r + 1) * 1.15 - rowsC * 0.55, -10.8 + c * 1.2, -9.6 + c * 1.2, dark ? new THREE.Color(0x16171c) : K, 0.9);
    }
  }
  // Per-jump takeoff lip chalk & landing zone distance stripes (every 30m down the landing slope)
  for (const J of COURSE.jumps) {
    if (!J.huge) mark(J.lipS - 1.8, J.lipS - 0.35, -10.8, 10.8, GOLD, 0.72);
    // Landing crest guide line & sweet-spot rails
    mark(J.landStart + 1.5, J.landStart + 2.6, -10.2, 10.2, K, 0.52);
    for (const side of [-1, 1]) {
      for (let s = J.landStart + 8; s < J.landEnd - 14; s += 8) {
        mark(s, s + 4.8, side * 6.8 - 0.25, side * 6.8 + 0.25, J.huge ? RED : GOLD, 0.42);
      }
    }
    // Cross distance ticks at 50m, 100m, 150m, 200m from the lip
    for (const d of [50, 100, 150, 200]) {
      const s = J.lipS + d;
      if (s > J.landStart + 8 && s < J.landEnd - 8) {
        mark(s - 0.35, s + 0.35, -9.5, 9.5, K, 0.46);
      }
    }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
  cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 4));
  cg.setIndex(ci);
  cg.computeVertexNormals();
  const chalkMesh = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, depthWrite: false, roughness: 0.92, envMapIntensity: 0.25,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }));
  chalkMesh.receiveShadow = true;
  group.add(chalkMesh);

  // Motocross foam edge blocks on the dirt banks beside kickers, landings, and finish bowl (matching dirt.js)
  const items = [];
  const C_WHITE = new THREE.Color(0xf4efe2), C_GOLD = new THREE.Color(0xefb23a), C_RED = new THREE.Color(0xd83b24);
  for (const J of COURSE.jumps) {
    const accent = J.huge ? C_RED : C_GOLD;
    // Along approaches & kickers (outside berm top)
    let k = 0;
    for (let s = J.kickStart - 16; s <= J.lipS - 2.5; s += 4.2, k++) {
      const y = profileY(s), sl = profileY(s + 0.5) - profileY(s - 0.5);
      for (const side of [-1, 1]) {
        items.push({ x: side * (HALF + 1.55), y: y + 1.55, z: -s, r: Math.PI / 2, rx: -Math.atan(sl), s: 1, c: k % 2 ? accent : C_WHITE });
      }
    }
    // Along landing top crest & flanks
    for (let s = J.landStart + 3; s <= J.landStart + 28; s += 4.4, k++) {
      const y = profileY(s), sl = profileY(s + 0.5) - profileY(s - 0.5);
      for (const side of [-1, 1]) {
        items.push({ x: side * (HALF + 1.55), y: y + 1.55, z: -s, r: Math.PI / 2, rx: -Math.atan(sl), s: 1, c: k % 2 ? C_WHITE : accent });
      }
    }
  }
  // Finish bowl outer foam blocks
  for (let s = COURSE.finishS - 32, k = 0; s <= COURSE.finishS + 44; s += 4.4, k++) {
    const y = profileY(s);
    for (const side of [-1, 1]) {
      items.push({ x: side * (HALF + 1.55), y: y + 1.5, z: -s, r: Math.PI / 2, s: 1, c: k % 2 ? C_RED : C_WHITE });
    }
  }
  scatter(group, rbox(3.3, 1.12, 1.05, 0.24, 2), new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.35 }), items, { cell: 95, cast: true });

  return group;
}

/* ---------- 3. Rushing Turquoise Alpine River under Canyon Mega ---------- */
export function buildGorgeRiver(noise, uniforms) {
  const J = COURSE.jumps[2]; // Canyon Mega
  const midS = (J.lipS + J.landStart) * 0.5;
  const riverY = J.lipY - 20.6; // fills the gorge floor cleanly below the jump flight path

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uNoise: { value: noise }, uTime: uniforms.uTime, uSun: uniforms.uSun },
    vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform sampler2D uNoise; uniform float uTime; uniform vec3 uSun;
      varying vec3 vW; varying vec2 vUv;
      void main(){
        vec2 p = vW.xz;
        float flow = uTime * .09;
        vec4 n1 = texture2D(uNoise, p * .025 + vec2(flow, .01 * flow));
        vec4 n2 = texture2D(uNoise, p * .072 + vec2(flow * 1.4, -flow * .4));
        vec4 n3 = texture2D(uNoise, p * .19 + vec2(flow * 2.1, flow * .3));
        float bank = abs(vUv.y - .5) * 2.;
        float warp = (n1.r - .5) * .36 + (n2.g - .5) * .18;
        float depth = 1. - smoothstep(.24, .92, bank + warp);
        vec3 shallow = vec3(.16, .66, .62), deep = vec3(.03, .26, .38);
        vec3 col = mix(shallow, deep, smoothstep(.05, .72, depth));
        vec3 n = normalize(vec3((n2.r - .5) * .45 + (n3.r - .5) * .4, 1., (n1.r - .5) * .35 + (n3.g - .5) * .45));
        vec3 v = normalize(cameraPosition - vW);
        float spec = pow(max(dot(n, normalize(v + uSun)), 0.), 260.);
        float fres = pow(1. - max(dot(n, v), 0.), 3.5);
        col += vec3(.42, .68, .78) * fres * .40 + vec3(1., .96, .88) * spec * 1.5;
        // Organic whitewater rapids & frothy rocky bank foam
        float foam = smoothstep(.56, .92, bank + warp * 1.15) * smoothstep(.24, .58, n3.a + n2.g * .38);
        foam = max(foam, smoothstep(.74, .91, n2.r * .62 + n3.a * .52) * .68);
        col = mix(col, vec3(.95, .98, 1.), foam);
        float alpha = smoothstep(1.0, .74, bank + warp) * mix(.65, .97, max(depth, foam));
        if (alpha < .02) discard;
        gl_FragColor = vec4(col, alpha);
      }`,
  });

  // Organic winding alpine river cutting east-west across the Canyon Mega gorge
  const segsX = 64, segsZ = 10, baseWidth = 38, span = 280;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= segsX; i++) {
    const u = i / segsX, x = (u - 0.5) * span;
    const meander = Math.sin(u * Math.PI * 3.1) * 11 + Math.cos(u * Math.PI * 1.7 + 0.5) * 6;
    const width = baseWidth + Math.sin(u * Math.PI * 5.3) * 5;
    for (let j = 0; j <= segsZ; j++) {
      const v = j / segsZ, z = -midS + meander + (v - 0.5) * width;
      pos.push(x, riverY, z);
      uvs.push(u * 7, v);
    }
  }
  for (let i = 0; i < segsX; i++) for (let j = 0; j < segsZ; j++) {
    const a = i * (segsZ + 1) + j, b = a + 1, d = a + segsZ + 1, e = d + 1;
    idx.push(a, b, e, a, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 1;

  // Waterfall plunge point on the west gorge cliff (returns origin for mist particles)
  return { mesh, waterfall: { x: -72, y: riverY + 14, z: -midS } };
}
