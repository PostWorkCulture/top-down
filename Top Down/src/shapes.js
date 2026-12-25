// Kit for modelling household things in code. Many shapes merge into one mesh and
// share one material, because colour, shine and texture are stored on the shape.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SMOOTH } from './mirror.js';

export const TAU = Math.PI * 2, HALF = Math.PI / 2;
// Textures drawn by the material (scale in brackets is world units)
export const GRAIN = { none: 0, wood: 1, crumb: 2, glaze: 3, peel: 4, fur: 5, paper: 6, steel: 7, leaf: 8, sugar: 9, polish: 10 };

export const rbox = (w, h, d, r = 1, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
export const ball = (r = 1, a = 32, b = 20) => new THREE.SphereGeometry(r, a, b);
export const rod = (r, l, r2 = r, s = 20) => new THREE.CylinderGeometry(r2, r, l, s);
export const ring = (r, t, s = 32, u = 10, arc = TAU) => new THREE.TorusGeometry(r, t, u, s, arc);
export const pill = (r, l, s = 12) => new THREE.CapsuleGeometry(r, l, 6, s);
export const lathe = (pts, s = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y)), s);
// Lathes with extra rings, for patterns: `curvy` rounds the outline, `dense` keeps its corners.
export const curvy = (pts, rows, s) => lathe(new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getSpacedPoints(rows).map((p) => [p.x, p.y]), s);
export const dense = (pts, step, s) => lathe(pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); }), s);
export const tube = (pts, r, s = 24, u = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), s, r, u);
export const slab = (outline, depth, bevel = 0.3, seg = 3) => new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 16 }).translate(0, 0, -depth / 2);

export const range = (n, f) => Array.from({ length: n }, (_, k) => f(k));
// A surface from a grid of points: f(row, col) gives [x, y, z].
export function grid(rows, cols, f, { closed = false, flip = false } = {}) {
  const p = [], idx = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) p.push(...f(r, c));
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (closed ? cols : cols - 1); c++) { const a = r * cols + c, b = r * cols + ((c + 1) % cols), d = a + cols, e = b + cols; idx.push(...(flip ? [a, d, b, b, d, e] : [a, b, d, b, e, d])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const E = new THREE.Euler(), M = new THREE.Matrix4();
// look: c colour (or a function of x, y, z), r roughness, m metal, g texture, e glow
export function shape(geo, { c = 0xffffff, r = 0.6, m = 0, g = 'none', e = 0 } = {}, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const P = geo.attributes.position, n = P.count, col = new Float32Array(n * 3), surf = new Float32Array(n * 4), k = new THREE.Color();
  for (const a of Object.keys(geo.attributes)) if (a !== 'position' && a !== 'normal') geo.deleteAttribute(a);
  if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i));
  geo.clearGroups();
  for (let i = 0; i < n; i++) { k.set(typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i)) : c); k.toArray(col, i * 3); surf.set([e, m, GRAIN[g], r], i * 4); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aSurf', new THREE.BufferAttribute(surf, 4));
  if (rx || ry || rz) geo.applyMatrix4(M.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')));
  return geo.translate(x, y, z);
}
export const join = (...l) => mergeGeometries(l.flat(Infinity).map((g) => { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g; }));
// Moves a finished group of shapes: turn about y, then place.
export const put = (list, x, y, z, turn = 0, s = 1) => [list].flat(Infinity).map((g) => { if (s !== 1) g.scale(s, s, s); if (turn) g.rotateY(turn); return g.translate(x, y, z); });

// Order in aSurf is glow, metal, texture, roughness, so shapes without it come out plain.
// mirror: its smooth, level tops show what stands on them (mirror.js). For a track only: the pictures in the menus use
// that channel for cover.
export function kitMaterial(noise, { env = 0.6, mirror = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: env });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; varying vec4 vSurf; varying vec3 vO, vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf; vO = position; vOn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vSurf; varying vec3 vO, vOn; uniform sampler2D uNoise; float gH, gRough;
      vec4 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z + 1e-4; return texture2D(uNoise, p.zy) * w.x + texture2D(uNoise, p.xz) * w.y + texture2D(uNoise, p.xy) * w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float t = floor(vSurf.z + .5); vec3 n = normalize(vOn); gH = 0.; gRough = vSurf.w > .99 && vSurf.x == 0. && vSurf.y == 0. ? .82 : vSurf.w; vec3 q = vec3(1.);
        if (t == 1.) { vec4 a = tri(vO * vec3(.018, .16, .16), n), b = tri(vO * vec3(.05, .7, .7) + a.r * .1, n); float r = a.r * .7 + b.r * .5; q = mix(vec3(.62,.55,.48), vec3(1.16,1.12,1.05), smoothstep(.35,.8, r)) * (.9 + b.g * .2); gH = b.g * .05; }
        else if (t == 2.) { vec4 a = tri(vO * .11, n), b = tri(vO * .35, n); float h = b.r * .6 + a.r * .4; q = mix(vec3(.72,.6,.48), vec3(1.14,1.1,1.02), smoothstep(.3,.62, h)) * (.86 + b.g * .28); gH = h * .5 + b.g * .16; }
        else if (t == 3.) { vec4 a = tri(vO * .03, n), b = tri(vO * .4, n); q = vec3(.95 + a.r * .1) * (b.g > .86 ? .86 : 1.); gRough *= .8 + a.r * .5; }
        else if (t == 4.) { vec4 b = tri(vO * 1.1, n), a = tri(vO * .25, n); q = mix(vec3(.86,.78,.6), vec3(1.08,1.06,1.), smoothstep(.3,.7,a.r)); gH = smoothstep(.62, .35, b.g) * -.02; q *= .9 + b.g * .16; }
        else if (t == 5.) { vec4 a = tri(vO * vec3(.16,.05,.16), n), b = tri(vO * vec3(.5,.12,.5), n); q = vec3(.74 + a.r * .28 + b.g * .3); gH = b.g * .22 + a.r * .3; }
        else if (t == 6.) { vec4 b = tri(vO * .5, n); q = vec3(.95 + b.g * .1); }
        else if (t == 7.) { vec4 b = tri(vO * vec3(.02, .9, .9), n); q = vec3(.86 + b.g * .26); gRough = clamp(vSurf.w + (b.g - .5) * .22, .05, 1.); }
        else if (t == 8.) { vec4 a = tri(vO * .09, n); q = mix(vec3(.75,.85,.7), vec3(1.15,1.1,1.), a.r); gH = a.r * .3; }
        else if (t == 9.) { vec4 b = tri(vO * .45, n); q = vec3(.93 + b.g * .13); gH = b.g * .16; }
        else if (t == 10.) { vec4 a = tri(vO * vec3(.012, .07, .07), n), b = tri(vO * vec3(.03, .3, .3) + a.r * .2, n); q = mix(vec3(.6,.5,.42), vec3(1.2,1.12,1.02), smoothstep(.3, .75, a.r * .6 + b.r * .45)); } // lacquered, so the grain is under the shine
        diffuseColor.rgb *= q; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <normal_fragment_maps>', `
      if (gH != 0.) { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), a = cross(dy, normal), b = cross(normal, dx); float det = dot(dx, a); normal = normalize(abs(det) * normal - sign(det) * (dFdx(gH) * a + dFdy(gH) * b)); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vSurf.x;');
    if (mirror) s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + SMOOTH('gRough', 'normalize(vOn).y'));
  };
  if (mirror) m.customProgramCacheKey = () => 'kit that mirrors';
  return m;
}

// A sign with two faces: `usual`, and FINISH once last(true) is called. draw(g, w, h, words) paints it
export function sign(w, h, usual, draw) {
  let on = false; const t = picture(w, h, (g) => draw(g, w, h, usual));
  t.last = (v) => { if (v === on) return; on = v; const g = t.image.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, on ? 'FINISH' : usual); t.needsUpdate = true; }; return t;
}
// Whether the line you are driving to is the finish: from the moment you start your last lap
export const lastLap = (race) => !race.autopilot && !(race.count > 0.6) && (race.over || race.player.lap >= race.laps - 1);
export function picture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
