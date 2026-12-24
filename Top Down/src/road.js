import * as THREE from 'three';
import { rng } from './noise.js';

const C = (hex) => new THREE.Color(hex);
const RED = C(0xe0202a), WHITE = C(0xd9d6cf), LINE = C(0xb4b4b2), CAP = C(0x929396), DARK = C(0x4b4d53), SIDE = C(0x74767c), SEAM = C(0x111114), ORANGE = C(0xffa02e);

// Collects strips that run along the track between two cross-section points.
class Strips {
  constructor(T) { this.T = T; this.p = []; this.nrm = []; this.c = []; this.uv = []; this.idx = []; this.dust = []; }
  point(i, o, h) { const T = this.T; if (Math.abs(o) > 7.25) o += Math.sign(o) * T.wide[i]; /* the edges move out where the road is wider */ return [T.x[i] + T.nx[i] * o, T.y[i] + h, T.z[i] + T.nz[i] * o]; }
  add(from, len, o1, h1, o2, h2, color, uv) {
    const T = this.T;
    // Outward normal of the cross-section, tilted with the slope.
    const l = Math.hypot(o2 - o1, h2 - h1) || 1, a = -(h2 - h1) / l, b = (o2 - o1) / l;
    for (let k = 0; k < len; k++) {
      const i = from >= T.n ? from + k : (from + k) % T.n, j = from >= T.n ? i + 1 : (i + 1) % T.n, base = this.p.length / 3;
      for (const [q, o, h] of [[i, o1, h1], [i, o2, h2], [j, o1, h1], [j, o2, h2]]) {
        this.p.push(...this.point(q, o, h));
        const s = T.slope[q];
        this.nrm.push(T.nx[q] * a - T.tx[q] * s * b, b, T.nz[q] * a - T.tz[q] * s * b);
        const col = color(q, k, o === o1 && h === h1 ? 0 : 1); this.c.push(col.r, col.g, col.b);
        if (uv) uv(this.uv, q === i ? k : k + 1, o); else this.uv.push(q === i ? k : k + 1, o);
      }
      this.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  quad(a, b, c, d, col) {
    const base = this.p.length / 3, n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    for (const q of [a, b, c, d]) { this.p.push(...q); this.nrm.push(n.x, n.y, n.z); this.c.push(col.r, col.g, col.b); this.uv.push(0, 0); }
    this.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// Continuous stretches where test(i) stays true. Returns [start, length].
// With `sides` the side roads are included too.
export function runs(T, test, sides = false) {
  const out = []; let start = 0;
  if (sides) for (const B of T.branches) for (let k = 0; k < B.len; k++) { if (!test(B.start + k)) continue; let len = 0; while (k + len < B.len && test(B.start + k + len)) len++; out.push([B.start + k, len]); k += len; }
  while (start < T.n && test(start)) start++;
  if (start === T.n) return test(0) ? [...out, [0, T.n]] : out;
  for (let k = 0; k < T.n;) {
    const i = (start + k) % T.n;
    if (!test(i)) { k++; continue; }
    let len = 0;
    while (k + len < T.n && test((i + len) % T.n)) len++;
    out.push([i, len]); k += len;
  }
  return out;
}

export function buildRoad(T, noise, terrain) {
  const group = new THREE.Group();
  const tar = (i) => T.surf[i] === 'tarmac' && !T.gap[i] && !T.wild[i];
  const road = new Strips(T), trim = new Strips(T), paint = new Strips(T);
  const flat = (c) => () => c;
  const stripe = (_, k) => (Math.floor(k / 3) % 2 ? RED : WHITE);
  const grad = (lo, hi) => (_, k, e) => (e ? hi : lo);
  const LOW = C(0x222328), HIGH = C(0x5d5f67), FOOT = C(0x3f4147);
  // How far each bit of tarmac is from dirt, snow or sand, for grime carried onto the road.
  const near = Array.from({ length: T.n }, () => [0, 'dirt']);
  for (let i = 0; i < T.n; i++) if (T.surf[i] !== 'tarmac') for (let d = -46; d <= 46; d++) { const j = (i + d + T.n) % T.n, a = 1 - Math.abs(d) / 47; if (a > near[j][0]) near[j] = [a, T.surf[i]]; }
  const GRIME = { dirt: C(0x5a3820), snow: C(0xcfdbe8), sand: C(0xc49a62), water: C(0x9a7a50) };

  for (const [s, len] of runs(T, tar)) {
    const L = len - 1;
    const lipEnd = T.gap[(s + len) % T.n], lipStart = T.gap[(s - 1 + T.n) % T.n];
    road.add(s, L, -7.6, 0, 7.6, 0, (i) => GRIME[near[i][1]].clone().multiplyScalar(near[i][0]));
    for (const side of [-1, 1]) {
      const S = (a, l, o1, h1, o2, h2, c) => (side > 0 ? trim.add(a, l, o1, h1, o2, h2, c) : trim.add(a, l, -o2, h2, -o1, h1, (i, k, e) => c(i, k, 1 - e)));
      S(s, L, 7.3, 0.03, 7.65, 0.035, flat(LINE));
      for (const [a, l] of runs(T, (i) => tar(i) && T.edge[i] === 'wall' && !(T.cut[i] & (side > 0 ? 2 : 1))).filter(([q]) => (q - s + T.n) % T.n < len)) {
        const LL = Math.min(l, L - ((a - s + T.n) % T.n));
        // Kerbs stop short of the jump ramps, walls carry on.
        const ka = lipStart ? 12 : 0, atStart = a === s, kb = lipEnd && ((a - s + T.n) % T.n) + LL >= L ? 14 : 0, k0 = a + (atStart ? ka : 0), kl = LL - (atStart ? ka : 0) - kb;
        if (side > 0) road.add(k0, kl, 7.6, 0, 8.4, 0.01, (i) => GRIME[near[i % T.n][1]].clone().multiplyScalar(near[i % T.n][0])); else road.add(k0, kl, -8.4, 0.01, -7.6, 0, (i) => GRIME[near[i % T.n][1]].clone().multiplyScalar(near[i % T.n][0]));
        S(k0, kl, 8.4, 0.02, 8.55, 0.03, flat(SEAM));
        S(k0, kl, 8.55, 0.04, 9.75, 0.26, stripe);
        if (atStart && ka) S(a, ka, 7.65, 0.01, 9.75, 0.01, flat(SEAM));
        if (kb) S(a + LL - kb, kb, 7.65, 0.01, 9.75, 0.01, flat(SEAM));
        S(a, LL, 9.75, 0.2, 10.2, 0.2, flat(CAP));
        S(a, LL, 10.2, 0.2, 10.35, 1.55, grad(LOW, HIGH));
        S(a, LL, 10.35, 1.55, 11.05, 1.55, flat(CAP));
        S(a, LL, 11.05, 1.55, 11.05, -3.2, grad(SIDE, FOOT));
        for (const e of [a % T.n, (a + LL) % T.n]) { // close the wall ends
          const q = [trim.point(e, 9.75 * side, -1), trim.point(e, 11.05 * side, -1), trim.point(e, 10.3 * side, 1.55), trim.point(e, 11.05 * side, 1.55)];
          trim.quad(q[0], q[1], q[2], q[3], SIDE); trim.quad(q[1], q[0], q[3], q[2], SIDE);
        }
      }
      for (const [a, l] of runs(T, (i) => tar(i) && T.edge[i] === 'tyres' && !(T.cut[i] & (side > 0 ? 2 : 1))).filter(([q]) => (q - s + T.n) % T.n < len))
        S(a, Math.min(l, L - ((a - s + T.n) % T.n)), 7.65, 0.0, 9.6, -0.3, flat(SEAM));
    }
    // Tarmac apron where a side road leaves or joins
    for (const side of [-1, 1]) for (const [a, l] of runs(T, (i) => tar(i) && T.cut[i] & (side > 0 ? 2 : 1)).filter(([q]) => (q - s + T.n) % T.n < len)) {
      const g = () => C(0x000000);
      if (side > 0) { road.add(a, l, 7.6, -0.02, 11.4, -0.05, g); trim.add(a, l, 11.4, -0.05, 11.4, -3.2, flat(SIDE)); } else { road.add(a, l, -11.4, -0.05, -7.6, -0.02, g); trim.add(a, l, -11.4, -3.2, -11.4, -0.05, flat(SIDE)); }
    }
    // Underside of bridges
    for (const [a, l] of runs(T, (i) => tar(i) && T.bridge[i]).filter(([q]) => (q - s + T.n) % T.n < len))
      trim.add(a, Math.min(l, L - ((a - s + T.n) % T.n)), 11.05, -3.2, -11.05, -3.2, flat(DARK));
  for (const L of T.lumps || []) for (let q = 0; q < L.count; q++) paint.add((L.from + Math.round((L.apart * (q + 0.5)) / T.step) - 1 + T.n) % T.n, 2, -7.2, 0.05, 7.2, 0.05, flat(ORANGE)); // a stripe along the top of every bump
    // Orange take-off and landing bars, plus the ramp face
    for (const [on, at, dir] of [[lipEnd, s + L, -1], [lipStart, s, 1]]) if (on) {
      for (const [a, b] of [[0, 3], [6, 9]]) {
        const st = dir < 0 ? at - b : at + a;
        paint.add((st + T.n) % T.n, b - a, -7.2, 0.04, 7.2, 0.04, flat(ORANGE));
      }
      const e = at % T.n, q = [trim.point(e, -10.2, -4), trim.point(e, 10.2, -4), trim.point(e, -10.2, 0), trim.point(e, 10.2, 0)];
      trim.quad(q[0], q[1], q[2], q[3], SEAM); trim.quad(q[1], q[0], q[3], q[2], SEAM);
    }
  }

  // Start line: chequers and grid slots
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) if ((r + c) % 2) paint.add(1 + r, 1, -7.2 + c * 1.03, 0.045, -6.17 + c * 1.03, 0.045, flat(WHITE));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) if (!((r + c) % 2)) paint.add(1 + r, 1, -7.2 + c * 1.03, 0.045, -6.17 + c * 1.03, 0.045, flat(SEAM));
  for (let slot = 0; slot < 9; slot++) {
    const i = T.n - 5 - Math.floor(slot / 2) * 7 - (slot % 2) * 3 + 3, m = slot % 2 ? 3.6 : -3.6;
    paint.add(i, 1, m - 1.7, 0.045, m + 1.7, 0.045, flat(LINE));
  }

  const asphalt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.35 });
  asphalt.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR; varying vec3 vWp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = uv; vWp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec2 vR; varying vec3 vWp; float gR;')
      .replace('#include <color_fragment>', `
        float grain = texture2D(uNoise, vWp.xz * .55).g, blot = texture2D(uNoise, vWp.xz * .021).r, mid = texture2D(uNoise, vWp.xz * .09).r;
        vec3 col = mix(vec3(.0105,.0108,.0125), vec3(.026,.0265,.029), smoothstep(.3,.7, blot * .6 + mid * .4)) * (.62 + grain * .76);
        // Rubbered-in line down the middle, dusty towards the edges
        col *= mix(.72, 1.16, smoothstep(1.5, 7., abs(vR.y) + (mid - .5) * 4.));
        col += vec3(.02,.018,.015) * smoothstep(5.4, 7.6, abs(vR.y) + (mid - .5) * 3.);
        float cr = texture2D(uNoise, vWp.xz * .024).b; col *= mix(.4, 1., smoothstep(.0, .035, cr));
        // Dirt, snow and sand dragged on by tyres
        float amt = max(vColor.r, max(vColor.g, vColor.b)); vec3 dustC = vColor.rgb / max(amt, 1e-3);
        float streak = texture2D(uNoise, vec2(vR.x * .012, vR.y * .16)).r * .6 + mid * .45;
        float dusty = smoothstep(.62, 1.05, streak + pow(amt, 1.6) * .75); col = mix(col, dustC * .34 * (.7 + grain * .5), dusty * .85);
        diffuseColor.rgb = col; gR = mix(.7 + grain * .16, .95, dusty);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;');
  };
  const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.4 });
  trimMat.onBeforeCompile = (sh) => { // scuffs so the kerbs look driven on
    sh.uniforms.uNoise = { value: noise };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec3 vWp;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat sc = texture2D(uNoise, vWp.xz * .05 + vWp.y * .1).r, sg = texture2D(uNoise, vWp.xz * .42 + vWp.y * .3).g, ss = texture2D(uNoise, vWp.xz * vec2(.13,.17)).b; diffuseColor.rgb *= mix(.84, 1.04, smoothstep(.34, .54, sc)) * (.87 + .24 * sg) * mix(.7, 1., smoothstep(.0, .09, ss));');
  };
  const paintMat = trimMat.clone(); paintMat.onBeforeCompile = trimMat.onBeforeCompile;
  Object.assign(paintMat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [st, m, cast] of [[road, asphalt, true], [trim, trimMat, true], [paint, paintMat, false]]) {
    const mesh = new THREE.Mesh(st.geometry(), m);
    mesh.receiveShadow = true; mesh.castShadow = cast; group.add(mesh);
  }

  for (const m of T.marks) group.add(m.kind === 'arrow' ? decal(T, m.at, 9, 6, arrowTexture()) : decal(T, m.at, 56, 13.6, graffitiTexture()));
  return group;
}

// A texture laid along the road. The top of the image points forwards.
export function decal(T, from, len, width, tex) {
  const s = new Strips(T);
  s.add(from, len, -width / 2, 0.05, width / 2, 0.05, () => WHITE, (uv, k, o) => uv.push(o / width + 0.5, k / len));
  const m = new THREE.Mesh(s.geometry(), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false }));
  m.receiveShadow = true;
  return m;
}
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function arrowTexture() {
  return canvas(256, 384, (g) => {
    g.fillStyle = '#f2f0ea'; g.beginPath();
    for (const [x, y] of [[128, 10], [240, 170], [170, 170], [170, 374], [86, 374], [86, 170], [16, 170]]) g.lineTo(x, y);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    const r = rng(4); for (let i = 0; i < 260; i++) { g.globalAlpha = r() * 0.6; g.fillRect(r() * 256, r() * 384, r() * 12, r() * 5); }
  });
}
function graffitiTexture() {
  return canvas(512, 2048, (g) => {
    const tag = (txt, x, y, size, rot, col, outline) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.font = `italic 700 ${size}px "Barlow Condensed", sans-serif`; g.textAlign = 'center';
      if (outline) { g.lineWidth = size * 0.2; g.strokeStyle = outline; g.lineJoin = 'round'; g.strokeText(txt, 0, 0); }
      g.fillStyle = col; g.fillText(txt, 0, 0); g.restore();
    };
    tag('SEND IT', 260, 240, 150, -0.12, '#ffa62b', '#141416');
    tag('full noise', 170, 470, 84, 0.2, '#dcdad4'); tag('NO BRAKES', 300, 700, 104, -0.2, '#dcdad4');
    tag('SIDEWAYS', 240, 1130, 132, 0.1, '#ff4a3a', '#141416'); tag('mind the gap', 290, 1330, 78, -0.1, '#dcdad4');
    tag('LATE BRAKERS CLUB', 256, 1640, 66, 0.06, '#5fd9c9', '#141416'); tag('JUMP!', 256, 1900, 170, -0.06, '#ffa62b', '#141416');
    g.lineWidth = 11; g.lineCap = 'round';
    g.fillStyle = '#ffce3a'; g.beginPath(); g.arc(370, 910, 74, 0, 7); g.fill();
    g.strokeStyle = '#1a1a1c'; g.beginPath(); g.arc(370, 918, 42, 0.3, 2.8); g.stroke();
    g.beginPath(); g.moveTo(346, 880); g.lineTo(346, 896); g.moveTo(394, 880); g.lineTo(394, 896); g.stroke();
    g.strokeStyle = '#dcdad4'; g.beginPath(); // star
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.8; g.lineTo(120 + Math.cos(a) * 66, 900 + Math.sin(a) * 66); } g.stroke();
    g.beginPath(); g.moveTo(90, 1470); g.bezierCurveTo(160, 1400, 200, 1540, 270, 1470); g.bezierCurveTo(330, 1410, 360, 1530, 430, 1450); g.stroke();
  });
}
