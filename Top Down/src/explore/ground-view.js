// Draws the island round you: the ground in squares that come and go as you ride, the roads on it, the sea, the grass and everything that grows.
// The squares are made by square-worker.js. Only what is near is kept.
import * as THREE from 'three';
import { makeSlopeTexture } from '../noise.js';
import { tuftGeometry, grassMaterial, treeKinds, leafMaterial } from '../foliage.js';
import { leafTexture } from '../paint.js';
import { cacti, palms } from '../plants.js';
import { shape as S, ball, join } from '../shapes.js';
import { lava } from '../lava.js';
import { CELL, SIDE, SPAN, HALF, CRATER } from './land.js';
import { PLANTS, TREE, makeSquare } from './square.js';

const N = SIDE + 1, WRAP = 12, TEX = SIDE * WRAP, FULL = TEX * CELL; // the height picture covers 12 squares each way and then starts again
const key = (a, b) => (a + 400) * 1000 + b + 400;

/* ---------- What the ground looks like ---------- */
function groundMaterial(noise, uniforms) {
  const slope = makeSlopeTexture(noise), m = new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise }; s.uniforms.uSlope = { value: slope }; s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aBio, aTint; varying vec4 vBio, vTint; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBio = aBio; vTint = aTint; vW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise, uSlope; uniform float uTime; varying vec4 vBio, vTint; varying vec3 vW; float gRough, gFire; vec3 gN;
      vec3 crumple(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(uNoise, p.zy * .042).rgb * w.x + texture2D(uNoise, p.xz * .042).rgb * w.y + texture2D(uNoise, p.xy * .042).rgb * w.z; }`)
      .replace('#include <color_fragment>', `
      vec3 wn = normalize(cross(dFdx(vW), dFdy(vW)));
      vec4 a = texture2D(uNoise, vW.xz * .012), b = texture2D(uNoise, vW.xz * .07), c = texture2D(uNoise, vW.xz * .31), far = texture2D(uNoise, vW.xz * .0023);
      float j = (b.r - .5) * 1.1 + (c.r - .5) * .5;
      vec4 b2 = texture2D(uNoise, mat2(.809, .588, -.588, .809) * vW.xz * .0437 + .37), c2 = texture2D(uNoise, mat2(.601, -.799, .799, .601) * vW.xz * .173 + .71); float bb = clamp((b.r + b2.r - 1.) * .75 + .5, 0., 1.), cc = clamp((c.r + c2.r - 1.) * .75 + .5, 0., 1.), cg = clamp((c.g + c2.g - 1.) * .75 + .5, 0., 1.);
      float snow = smoothstep(.42, .5, vBio.x + j * .5), sand = smoothstep(.4, .6, vBio.y + j * .45), dirt = smoothstep(.4, .52, vBio.z + j * .6), rock = smoothstep(.42, .55, vBio.w + j * .5), red = smoothstep(.3, .7, vTint.x + j * .4), ash = smoothstep(.3, .7, vTint.y + j * .4), farm = smoothstep(.4, .6, vTint.z + j * .3), paved = smoothstep(.45, .55, vTint.w);
      vec3 grass = mix(vec3(.072,.135,.02), vec3(.145,.215,.032), a.r * .85 + (c.g - .5) * .18); grass = mix(grass, vec3(.1,.175,.026), smoothstep(.48, .72, bb) * .45); grass *= mix(vec3(.9,.96,1.03), vec3(1.12,1.04,.9), smoothstep(.32, .68, far.r));
      grass = mix(grass, mix(vec3(.21,.125,.03), vec3(.36,.225,.06), a.r * .6 + c.g * .4), red * .85); // dry in the desert
      if (farm > .01) { // a patchwork of fields: the same sums as field() in square.js
        vec2 q = vec2((vW.x * .94924 + vW.z * .31457) / 118. + sin(vW.z * .011) * .12, (vW.z * .94924 - vW.x * .31457) / 84. + sin(vW.x * .009) * .14), id = floor(q), f = q - id; float s = sin(id.x * 12.7 + id.y * 39.3) * 437.5, h = s - floor(s);
        float row = sin((mod(id.x + id.y, 2.) < .5 ? f.x * 118. : f.y * 84.) * 3.9 + b.r * 1.2) * .5 + .5; // which way the plough went
        vec3 crop = h < .42 ? grass * (h < .2 ? vec3(.9,1.12,1.) : vec3(1.2,1.12,.8)) * (.94 + .12 * step(.5, fract(f.x * 9.))) : h < .68 ? mix(vec3(.3,.19,.045), vec3(.5,.345,.09), row * .5 + cg * .5) : h < .86 ? mix(vec3(.1,.052,.028), vec3(.21,.118,.064), row * .75 + cg * .25) : mix(vec3(.13,.2,.02), vec3(.66,.52,.02), smoothstep(.2, .7, cg * .6 + row * .35));
        grass = mix(grass, crop, farm);
      }
      vec3 sandC = mix(vec3(.62,.43,.215), vec3(.7,.51,.28), smoothstep(.2,.8,b.r * .5 + a.r * .5)) * (.88 + c.g * .24); sandC = mix(sandC, sandC * vec3(1.02,.74,.5), red);
      vec3 col = mix(grass, sandC, sand);
      if (dirt > .005) {
        vec3 dirtC = mix(vec3(.115,.056,.028), vec3(.2,.105,.054), smoothstep(.25,.75,bb * .5 + cc * .5)) * (.7 + cg * .6); dirtC = mix(dirtC, vec3(.32,.23,.16), step(.8, texture2D(uNoise, vW.xz * .52).g) * .5);
        vec3 redGround = mix(vec3(.36,.125,.035), vec3(.56,.235,.075), smoothstep(.25,.75,bb * .6 + a.r * .4)) * (.74 + cg * .5); vec3 ashGround = mix(vec3(.022,.02,.022), vec3(.07,.06,.058), smoothstep(.2,.8,bb * .5 + cc * .5)) * (.75 + cg * .5);
        dirtC = mix(dirtC, redGround, red); dirtC = mix(dirtC, ashGround, ash);
        col = mix(col, dirtC, dirt);
      }
      gN = vec3(0.);
      if (rock > .005) {
        vec3 cr = crumple(vW, wn), cf = crumple(vW * 3.1 + 7., wn);
        vec3 rockC = mix(vec3(.05,.038,.032), vec3(.25,.198,.15), smoothstep(.0,.55, cr.b * .7 + cf.b * .3)) * mix(vec3(.82,.88,1.), vec3(1.12,1.03,.92), smoothstep(.35,.65,cr.r));
        vec3 redC = mix(vec3(.26,.04,.008), vec3(.78,.2,.04), smoothstep(.05,.8, cr.b * .72 + cf.b * .32)) * (.8 + .36 * sin(vW.y * 1.7 + cr.r * 5.)); rockC = mix(rockC, redC, red); rockC = mix(rockC, rockC * vec3(.3,.27,.28), ash);
        col = mix(col, rockC, rock);
        vec3 tw = pow(abs(wn), vec3(4.)); tw /= tw.x + tw.y + tw.z;
        #define TRI(S) (vec3(0., texture2D(uSlope, vW.zy * S).gr - .502) * tw.x + vec3(texture2D(uSlope, vW.xz * S).r - .502, 0., texture2D(uSlope, vW.xz * S).g - .502) * tw.y + vec3(texture2D(uSlope, vW.xy * S).rg - .502, 0.) * tw.z)
        gN = -rock * (TRI(.042) * 4.2 + TRI(.13) * 2.2);
      }
      vec3 snowC = mix(vec3(.56,.65,.8), vec3(.8,.83,.88), smoothstep(.3,.7,bb)) * (.93 + cg * .14);
      col = mix(col, vec3(.12,.14,.01), smoothstep(.2,.42, vBio.w + j * .5) * (1. - rock) * (1. - sand) * (1. - snow) * (1. - dirt)); col = mix(col, snowC, snow);
      if (paved > .01) { vec2 q = vW.xz / 6.; vec2 e = abs(fract(q) - .5); col = mix(col, mix(vec3(.19,.19,.185), vec3(.27,.265,.255), b.r * .6 + c.g * .4) * (1. - .3 * smoothstep(.485, .495, max(e.x, e.y))), paved); }
      float wet = 1. - smoothstep(.02, .55, vW.y + (b.r - .5) * .3); col *= mix(1., .72, wet * sand * step(0., vW.y));
      col *= mix(vec3(1.), vec3(.7,.62,.52), smoothstep(.05, .3, vTint.w) * (1. - paved) * sand); // the sand jumps: darker, packed sand
      if (vW.y < 0.) { vec2 q = vW.xz * .036; float l1 = texture2D(uNoise, q + vec2(uTime * .008, uTime * .005)).a, l2 = texture2D(uNoise, q * 1.23 - vec2(uTime * .006, -uTime * .007)).a; col += vec3(.75,.85,.7) * min(l1, l2) * .36 * smoothstep(0., -.5, vW.y) * smoothstep(-5.5, -1., vW.y); }
      if (snow > .005) col += snow * step(.985, texture2D(uNoise, vW.xz * .9 + cameraPosition.xz * .002).g) * 1.2;
      diffuseColor.rgb = col;
      vec2 fold = texture2D(uSlope, vW.xz * .07).ba - .502, fine = texture2D(uSlope, vW.xz * .27).ba - .502, crisp = texture2D(uSlope, vW.xz * .085).rg - .502; float flat_ = (1. - rock) * (1. - paved), dry = sand * (1. - snow) * (1. - dirt), turf = flat_ * (1. - snow) * (1. - dirt) * (1. - sand);
      gN -= flat_ * (vec3(fold.x, 0., fold.y) * (snow * .8 + dirt * 1.5 + dry * .35 + turf * .22) + vec3(fine.x, 0., fine.y) * (snow * .35 + dirt * 1.1 + dry * .3 + turf * .14) + vec3(crisp.x, 0., crisp.y) * (snow * .22 + dirt * .5));
      float rp = dot(vW.xz, vec2(2.1, 1.25)) + a.r * 26. + b.r * 5.; gN -= flat_ * dry * vec3(.86, 0., .51) * cos(rp) * .3 * smoothstep(.35,.6, a.r) * smoothstep(.1,.6,abs(vW.y));
      gFire = 0.;
      if (ash > .005) { float crack = smoothstep(.45, .95, texture2D(uNoise, vW.xz * .0135 + vW.y * .004).a) * smoothstep(.5, .66, texture2D(uNoise, vW.xz * .007 + .3).r); gFire = crack * ash * smoothstep(.25, .6, vBio.w + .32 + (b.r - .5) * .5) * (1. - snow) * smoothstep(.45, .8, wn.y); }
      gRough = mix(.95, .55, snow * .5 + wet * sand * .6);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1., .2, .015) * gFire * (.85 + .15 * sin(uTime * .9 + vW.x * .02)) * 1.1;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gN, 0.)).xyz);');
  };
  return m;
}

/* ---------- Roads: painted from how far you are from the middle and along ---------- */
export function roadMaterial(noise, bridge = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.25, polygonOffset: !bridge, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRoad; varying vec4 vR; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aRoad; vW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; varying vec4 vR; varying vec3 vW;
      float line(float x, float at, float w) { float f = fwidth(x) * .75; return 1. - smoothstep(w - f, w + f, abs(x - at)); }`)
      .replace('#include <color_fragment>', `
      float x = abs(vR.x), half_ = vR.z, kind = floor(vR.w + .5); vec4 a = texture2D(uNoise, vW.xz * .03), b = texture2D(uNoise, vW.xz * .21), c = texture2D(uNoise, vW.xz * .7);
      float edge = half_ + (kind == 2. ? 3.2 : (b.r - .5) * .55); if (x > edge) discard;
      vec3 col = mix(vec3(.03,.032,.036), vec3(.062,.063,.066), a.r * .6 + b.g * .4) * (.84 + c.g * .32); float paint = 0.; vec3 white = vec3(.62,.61,.56);
      if (kind == 0.) { // two lanes each way with a strip of grass down the middle
        paint = max(line(x, half_ - .75, .11), line(x, 1.7, .11)); paint = max(paint, line(x, 5.85, .09) * step(fract(vR.y / 9.), .34)); float mid = 1. - smoothstep(1.25, 1.4, x + (b.r - .5) * .3); col = mix(col, mix(vec3(.05,.09,.012), vec3(.11,.15,.02), b.r), mid);
      } else if (kind == 1.) paint = max(line(x, half_ - .5, .08), line(vR.x, 0., .08) * step(fract(vR.y / 8.), .5));
      else if (kind == 2.) { paint = line(vR.x, 0., .07) * step(fract(vR.y / 5.), .4); float kerb = smoothstep(half_ - .06, half_, x) - smoothstep(half_ + .24, half_ + .3, x); float slab = smoothstep(half_ + .24, half_ + .3, x); vec2 q = vec2(vR.y / 1.6, (x - half_) / 1.05); vec2 e = abs(fract(q) - .5); float gap = smoothstep(.45, .485, max(e.x, e.y)); vec3 stone = mix(vec3(.26,.25,.235), vec3(.36,.35,.33), fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 43758.5)) * (1. - gap * .45); col = mix(col, stone, slab); col = mix(col, vec3(.42,.41,.385), kerb); }
      else { paint = max(line(vR.x, 0., .45) * step(fract(vR.y / 30.), .55), line(x, half_ - 1.2, .3)); float end_ = min(vR.y, 780. - vR.y); paint = max(paint, step(10., end_) * step(end_, 34.) * step(.5, fract(x / 3.6 + .25)) * step(x, half_ - 3.)); float rub = smoothstep(9., 2., abs(x - 3.)) * smoothstep(40., 90., end_) * smoothstep(260., 160., end_); col *= 1. - rub * .4 * b.r; }
      col = mix(col, white * (.75 + b.g * .4), paint * smoothstep(.12, .42, c.r + b.g * .4)); diffuseColor.rgb = col;`);
  };
  m.customProgramCacheKey = () => 'explore road'; return m;
}

/* ---------- The sea, the river and the ponds: one level sheet of water ---------- */
function water(noise, uniforms, tex) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: { value: noise }, uTime: uniforms.uTime, uH: { value: tex }, uSun: uniforms.uSun, uWake: uniforms.uWake, uWakeBox: uniforms.uWakeBox },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uNoise, uH, uWake; uniform vec4 uWakeBox; uniform float uTime; uniform vec3 uSun; varying vec3 vW;
      float bed(vec2 p) { return texture2D(uH, (p / ${CELL.toFixed(2)} + .5) / ${TEX.toFixed(1)}).r; }
      void main(){
        vec2 p = vW.xz; float depth = -bed(p); if (depth < -.25) discard;
        vec4 n1 = texture2D(uNoise, p*.02 + uTime*vec2(.006,.004)), n2 = texture2D(uNoise, p*.055 - uTime*vec2(.009,.005)), n3 = texture2D(uNoise, p*.16 + uTime*vec2(.02,-.012)), n4 = texture2D(uNoise, p*vec2(.21,.5) + uTime*vec2(-.03,.04));
        float d = depth + (n1.r-.5)*1.2; vec3 col = mix(vec3(.3,.78,.62), vec3(.075,.52,.47), smoothstep(.2,2.6,d)); col = mix(col, vec3(.02,.3,.37), smoothstep(2.4,7.5,d)); float a = mix(.2, 1., smoothstep(0.,2.1,depth));
        vec3 n = normalize(vec3((n2.r-.5)*.4+(n4.r-.5)*.6, 1., (n1.r-.5)*.3+(n4.g-.5)*.4+(n3.r-.5)*.3)); vec4 wk = vec4(0.); vec2 wg = vec2(0.);
        if (uWakeBox.w > .5) { vec2 ru = (p - uWakeBox.xy) * uWakeBox.z + .5; if (ru.x > 0. && ru.x < 1. && ru.y > 0. && ru.y < 1.) { const float e = 1. / 256.; wk = texture2D(uWake, ru); wg = vec2(texture2D(uWake, ru + vec2(e,0.)).r - texture2D(uWake, ru - vec2(e,0.)).r, texture2D(uWake, ru + vec2(0.,e)).r - texture2D(uWake, ru - vec2(0.,e)).r); n = normalize(n + vec3(-wg.x, 0., -wg.y) * 5.); float lit = dot(wg, vec2(.77, .64)); col *= 1. + clamp(lit * 4., -.55, .8); col += vec3(.5,.85,.85) * smoothstep(.06, .3, lit) * .22; } }
        vec3 v = normalize(cameraPosition - vW); float spec = pow(max(dot(n, normalize(v + uSun)), 0.), 420.), fres = pow(1. - max(dot(n, v), 0.), 4.); col += vec3(.4,.62,.7) * fres * .5 + (n3.r-.5)*.05 + vec3(1.,.96,.85) * spec * 1.5;
        const float k = 1.8; float steep = length(vec2(bed(p + vec2(k,0.)) - bed(p - vec2(k,0.)), bed(p + vec2(0.,k)) - bed(p - vec2(0.,k)))) / 3.6, shore = depth / max(steep, .06) * .26, swell = sin(uTime*.7 + n1.r*9.)*.14, edge = max(depth * .55, shore) + swell + (n3.r-.5)*.3, lace = n3.a * .55 + n4.r * .5;
        float foam = (1. - smoothstep(.0, .13, edge)) * smoothstep(.2, .5, lace + .12); foam = max(foam, smoothstep(.5,.72, lace + (1. - smoothstep(.05,.62,edge)) * .42) * (1. - smoothstep(.3,.75,edge))); foam = max(foam, smoothstep(.12,0., abs(edge - 1.0 - (n2.r-.5)*.7)) * .5 * smoothstep(.35,.65,lace));
        if (wk.b > .02) { float cells = texture2D(uNoise, p * .1 + wg * .1).a * .75 + texture2D(uNoise, p * .27 - uTime * .01).a * .45 + n3.r * .35, thin = 1. - min(1., wk.b * 1.5); foam = max(foam, smoothstep(thin, thin + .3, cells) * smoothstep(.02, .12, wk.b) * .95); }
        a = max(a, clamp(length(wg) * 2.2 + abs(wk.r) * .3, 0., .6)); col = mix(col, vec3(.98), foam); a = max(a, foam*.95) * smoothstep(-.1, .05, depth + (n3.r-.5)*.12); gl_FragColor = vec4(col, a); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), mat); m.renderOrder = 1; m.frustumCulled = false; return m;
}

/* ---------- Grass: soft, low meadow tufts that blend smoothly into the turf ---------- */
const MEADOW = [[0.058, 0.112, 0.016], [0.095, 0.172, 0.024], [0.145, 0.205, 0.032], [0.175, 0.255, 0.042], [0.245, 0.285, 0.055], [0.125, 0.22, 0.04]];
function lawn(noise, uniforms, tex, seeds, { blades, step, size, wide }) {
  const g = new THREE.InstancedBufferGeometry(), t = tuftGeometry(blades), n = Math.round((wide / step) ** 2), side = Math.ceil(Math.sqrt(n)), at = new Float32Array(n * 4), order = Array.from({ length: n }, (_, i) => i); for (const k in t.attributes) g.setAttribute(k, t.attributes[k]); g.setIndex(t.index);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } order.forEach((o, i) => { at[i * 4] = ((o % side) + Math.random()) / side; at[i * 4 + 1] = (Math.floor(o / side) + Math.random()) / side; at[i * 4 + 2] = Math.random() * 6.283; at[i * 4 + 3] = size * (0.8 + Math.random() * 0.42); }); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
  const mat = grassMaterial(noise, uniforms, MEADOW), base = mat.onBeforeCompile, U = { uMark: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector2() }, uFade: { value: 1 }, uH: { value: tex }, uSeed: { value: seeds } };
  mat.onBeforeCompile = (s) => {
    base(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aAt; uniform vec2 uMid; uniform vec3 uMark; uniform float uFade; uniform sampler2D uH, uSeed; varying vec3 vCrop;')
      .replace('vec3 ip = instanceMatrix[3].xyz;', `vec2 at0 = aAt.xy * ${wide.toFixed(1)}; vec3 ip = vec3(at0.x, 0., at0.y); ip.xz += ${wide.toFixed(1)} * floor((uMid - at0) / ${wide.toFixed(1)} + .5); ip.y = texture2D(uH, (ip.xz / ${CELL.toFixed(2)} + .5) / ${TEX.toFixed(1)}).r;
        vec4 seed = texture2D(uSeed, (floor(ip.xz / ${CELL.toFixed(2)}) + .5) / ${TEX.toFixed(1)}); vec2 off = (ip.xz - uMid) / ${(wide / 2).toFixed(1)}; vCrop = seed.gba;`)
      .replace('transformed.y -= push * .28;', 'transformed.y -= push * .28; float tall = aAt.w * step(fract(aAt.z * 7.31), seed.r * (1. - seed.a * .48)) * uFade * (1. - smoothstep(.52, .98, length(off))); tall *= step(uMark.z, distance(ip.xz, uMark.xy)); float hScale = .55 * (1. + seed.g * .85 + seed.b * .4 - seed.a * .45), wScale = 1.12 * (1. + seed.g * .2 - seed.a * .18); float ca = cos(aAt.z), sa = sin(aAt.z); transformed = vec3((transformed.x * ca - transformed.z * sa) * wScale, (transformed.y - .04) * hScale, (transformed.x * sa + transformed.z * ca) * wScale) * tall; transformed += ip; if (tall < .02) transformed.y -= 50.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCrop;')
      .replace('* (.78 + n2 * .5);', '* (.88 + n2 * .24);')
      .replace('col += tip * smoothstep(.62, 1., vS) * vT * .38; col *= 1. - smoothstep(.4, 0., vS) * .28;', 'col += tip * smoothstep(.65, 1., vS) * vT * .18; col *= 1. - smoothstep(.4, 0., vS) * .14;')
      .replace('diffuseColor.rgb = col;', 'float farR = texture2D(uNoise, vG * .0023).r; col *= mix(vec3(.9,.96,1.03), vec3(1.12,1.04,.9), smoothstep(.32, .68, farR)); col = mix(col, mix(vec3(.16,.09,.015), vec3(.64,.45,.13), vT) * (.86 + n2 * .28), vCrop.x); col = mix(col, mix(vec3(.06,.13,.015), vec3(.88,.68,.03), smoothstep(.55, .8, vT)), vCrop.y); diffuseColor.rgb = col;');
  };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.grass = n; m.U = U; Object.defineProperty(m, 'count', { get: () => g.instanceCount, set: (v) => { g.instanceCount = v; }, configurable: true }); return m;
}

// Every other row of each leaf (see card() in foliage.js: five rows of three points) is enough from up here, and half the work
function lighter(g) { const n = g.attributes.position.count / 15, idx = []; if (!Number.isInteger(n)) return g; for (let c = 0; c < n; c++) for (const a of [0, 6]) for (const i of [0, 1]) { const o = c * 15 + a + i; idx.push(o, o + 1, o + 6, o + 6, o + 1, o + 7); } const q = g.clone(); q.setIndex(idx); return q; }
// Nothing that grows hides the rider: whatever is between him and the camera is left out, with a ragged edge
function parted(m, rider) {
  if (!m || m.userData.parted) return m; m.userData.parted = true; const base = m.onBeforeCompile, own = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.uniforms.uRider = rider; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRider;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
    { vec3 to = (viewMatrix * vec4(uRider, 1.)).xyz, at = -vViewPosition; float t = dot(at, to) / dot(to, to), ragged = fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))); if (t < .99 && length(at - to * t) < 2.5 + ragged * 1.5) discard; }`); };
  m.customProgramCacheKey = () => 'parted ' + own; return m;
}
function plantKinds(uniforms, kit, rider) {
  const T = Object.fromEntries(Object.entries(treeKinds(uniforms)).map(([k, q]) => [k, { ...q, leaves: lighter(q.leaves) }])), C = cacti(), P = palms(uniforms), frost = leafMaterial(leafTexture({ dark: [14, 52, 58], mid: [70, 122, 124], light: [240, 247, 255], seed: 14, needle: true }), uniforms);
  const lump = (c, c2) => { const g = ball(1.5, 14, 10), A = g.attributes.position; for (let k = 0; k < A.count; k++) { const x = A.getX(k), y = A.getY(k), z = A.getZ(k), q = 1 + 0.13 * Math.sin(x * 3.1 + y * 2) + 0.12 * Math.sin(z * 2.7 - y * 3); A.setXYZ(k, x * q, y * q * 0.85, z * q); } g.computeVertexNormals(); return { leaves: join(S(g, { c: (x, y) => (y > 0.4 ? c : c2), r: 0.95, g: 'crumb' }, 0, 0.5, 0)), wood: null, mat: kit }; };
  for (const q of [...Object.values(T), ...Object.values(P)]) { parted(q.mat, rider); parted(q.bark, rider); } parted(frost, rider);
  return { ...T, ...C, ...P, firA: { ...T.pineA, mat: frost }, firB: { ...T.pineB, mat: frost }, rock: lump(0x8b8780, 0x625e59), redrock: lump(0xb9602f, 0x8a3c1c) };
}

const LAID = 1.44, R0 = new THREE.Matrix4(), R1 = new THREE.Matrix4(), AX = new THREE.Vector3(); // how far over a tree lies once it is down
export class Ground {
  constructor(w, { noise, uniforms, quality, kit, touch }) {
    this.w = w; this.root = new THREE.Group(); this.falling = []; this.squares = new Map(); this.inflight = new Set(); this.queue = []; this.want = []; this.wantKeys = new Set(); this.came = new Map(); this.owner = new Map(); this.most = touch ? 76 : 140; // owner: which square is in each place of the two pictures, as those start again after 12. most: how many squares are kept
    const pic = (type, format, data, filter) => { const t = new THREE.DataTexture(data, TEX, TEX, format, type); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = filter; t.needsUpdate = true; return t; };
    this.heights = pic(THREE.HalfFloatType, THREE.RedFormat, new Uint16Array(TEX * TEX).fill(THREE.DataUtils.toHalfFloat(-16)), THREE.LinearFilter); this.seeds = pic(THREE.UnsignedByteType, THREE.RGBAFormat, new Uint8Array(TEX * TEX * 4), THREE.NearestFilter);
    // Reusable scratch textures for paint() so streaming squares never allocate/dispose WebGL textures mid-ride
    this.hScratch = new Uint16Array(SIDE * SIDE); this.hTex = new THREE.DataTexture(this.hScratch, SIDE, SIDE, THREE.RedFormat, THREE.HalfFloatType); this.sTex = new THREE.DataTexture(new Uint8Array(SIDE * SIDE * 4), SIDE, SIDE, THREE.RGBAFormat, THREE.UnsignedByteType); this.paintAt = new THREE.Vector2();
    this.mat = groundMaterial(noise, uniforms); this.road = roadMaterial(noise); this.rider = { value: new THREE.Vector3() }; this.kinds = plantKinds(uniforms, kit, this.rider); const idx = new Uint16Array(SIDE * SIDE * 6); let k = 0;
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; idx.set((i + j) & 1 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], k); k += 6; } this.index = new THREE.BufferAttribute(idx, 1);
    this.sea = water(noise, uniforms, this.heights); this.grass = lawn(noise, uniforms, this.heights, this.seeds, touch ? { blades: 4, step: 2.0, size: 1.15, wide: 88 } : { blades: 5, step: 1.55, size: 1.0, wide: 108 });
    this.lava = new THREE.Mesh(new THREE.CircleGeometry(CRATER.hole + 4, 48).rotateX(-Math.PI / 2), lava(noise, uniforms)); this.lava.position.set(CRATER.x, CRATER.floor + 1.4, CRATER.z); this.root.add(this.sea, this.grass, this.lava);
    // One of everything out of sight, so that its shader is ready before the first one comes into view
    const one = new THREE.Matrix4().makeTranslation(0, -400, 0); for (const id of PLANTS) { const P = this.kinds[id]; if (!P) continue; for (const [g, m] of [[P.leaves, P.mat], [P.wood, P.bark]]) if (g) { const q = new THREE.InstancedMesh(g, m, 1); q.setMatrixAt(0, one); q.castShadow = q.receiveShadow = true; q.visible = false; this.root.add(q); } }
    // Two workers on desktop build squares in parallel, pulling the nearest needed square next so turning never waits on stale work
    this.workers = []; const count = touch ? 1 : 2;
    for (let i = 0; i < count; i++) {
      try {
        const wkr = new Worker(new URL('./square-worker.js', import.meta.url), { type: 'module' });
        const slot = { w: wkr, busy: false, key: null };
        if (i > 0) wkr.postMessage({ noChart: true });
        wkr.onmessage = (e) => {
          if (e.data === 'ready') return;
          if (e.data.chart) { this.chart = e.data.chart; this.rough(this.chart); this.charted?.(this.chart); return; }
          slot.busy = false; if (slot.key !== null) this.inflight.delete(slot.key); slot.key = null;
          const k = key(e.data.a, e.data.b); if (!this.squares.has(k) && (!this.needKeys || this.needKeys.has(k))) this.came.set(k, e.data);
          this.dispatch(); this.wake?.();
        };
        wkr.onerror = () => {
          if (slot.key !== null) this.inflight.delete(slot.key);
          if (slot.coord) this.queue.unshift(slot.coord);
          slot.key = null; slot.coord = null; slot.w.terminate?.();
          this.workers = this.workers.filter((s) => s !== slot);
          if (!this.chart && this.workers.length) this.workers[0].w.postMessage({ needChart: true });
          this.dispatch(); this.wake?.();
        };
        this.workers.push(slot);
      } catch { break; }
    }
  }
  dispatch() {
    for (const slot of this.workers) {
      if (slot.busy) continue;
      let next = null;
      while (this.queue.length && !next) { const q = this.queue.shift(), k = key(q[0], q[1]); if (!this.squares.has(k) && !this.came.has(k) && !this.inflight.has(k)) next = [q[0], q[1], k]; }
      if (!next) break;
      slot.busy = true; slot.key = next[2]; slot.coord = [next[0], next[1]]; this.inflight.add(next[2]); slot.w.postMessage([[next[0], next[1]]]);
    }
  }

  // The whole island once, sunk safely below detailed terrain and cut away under loaded near squares so it never pokes through hollows or ramps
  rough({ w, h, data, tall }) {
    const a = w >> 2, b = h >> 2, sx = (HALF[0] * 2) / w, sz = (HALF[1] * 2) / h, pos = new Float32Array(a * b * 3), col = new Float32Array(a * b * 3), idx = new Uint16Array((a - 1) * (b - 1) * 6), C = new THREE.Color(); let k = 0;
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) {
      const o = j * a + i; let low = 1e9;
      for (let dj = 0; dj < 4; dj++) for (let di = 0; di < 4; di++) { const q = (j * 4 + dj) * w + (i * 4 + di); if (tall[q] < low) low = tall[q]; }
      const q = (j * 4 + 1) * w + (i * 4 + 1);
      pos[o * 3] = -HALF[0] + (i * 4 + 2) * sx; pos[o * 3 + 1] = low - 3.5; pos[o * 3 + 2] = -HALF[1] + (j * 4 + 2) * sz;
      C.setRGB(data[q * 4] / 255, data[q * 4 + 1] / 255, data[q * 4 + 2] / 255, THREE.SRGBColorSpace).multiplyScalar(0.86).toArray(col, o * 3);
      if (i < a - 1 && j < b - 1) { idx.set([o, o + a, o + 1, o + 1, o + a, o + a + 1], k); k += 6; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    this.farHole = { value: 0 }; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
    m.onBeforeCompile = (s) => { s.uniforms.uRider = this.rider; s.uniforms.uHole = this.farHole; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFarXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarXZ = position.xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRider; uniform float uHole; varying vec2 vFarXZ;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uHole > 0. && length(vFarXZ - uRider.xz) < uHole) discard;'); };
    m.customProgramCacheKey = () => 'explore far';
    this.far = new THREE.Mesh(g, m); this.far.frustumCulled = false; this.far.visible = true; this.root.add(this.far);
  }

  // Puts a finished square into the picture
  install(q) {
    const k = key(q.a, q.b); this.inflight.delete(k); this.came.delete(k); if (this.squares.has(k)) return; if (this.wantKeys.has(k) && this.missing > 0) this.missing--; const g = new THREE.Group(), x = q.a * SPAN, z = q.b * SPAN; this.w.nets.set(k, q.net); this.w.last = null;
    if (q.high > -14) {
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(q.pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(q.nor, 4, true)); G.setAttribute('aBio', new THREE.BufferAttribute(q.bio, 4, true)); G.setAttribute('aTint', new THREE.BufferAttribute(q.tint, 4, true)); G.setIndex(this.index);
      G.boundingBox = new THREE.Box3(new THREE.Vector3(x, q.low, z), new THREE.Vector3(x + SPAN, q.high, z + SPAN)); G.boundingSphere = G.boundingBox.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(G, this.mat); m.receiveShadow = true; m.castShadow = q.high - q.low > 2; g.add(m);
    }
    if (q.roads) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(q.roads.pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(q.roads.nor, 4, true)); G.setAttribute('aRoad', new THREE.BufferAttribute(q.roads.info, 4)); const m = new THREE.Mesh(G, this.road); m.receiveShadow = true; m.renderOrder = 0.5; g.add(m); }
    const bufs = {}; q.plants.forEach((M, i) => { const id = PLANTS[i], P = this.kinds[id]; if (!M.length || !P) return; const buf = (bufs[i] = new THREE.InstancedBufferAttribute(M, 16)), rock = id === 'rock' || id === 'redrock'; let ball0 = null; for (const [geo, mat, cast] of [[P.leaves, P.mat, !rock], [P.wood, P.bark, false]]) if (geo) { const m = new THREE.InstancedMesh(geo, mat, 0); m.instanceMatrix = buf; m.count = M.length / 16; if (ball0) m.boundingSphere = ball0; else { m.computeBoundingSphere(); ball0 = m.boundingSphere; } m.castShadow = cast; m.receiveShadow = true; g.add(m); } });
    g.traverse((o) => { o.matrixAutoUpdate = false; }); this.root.add(g); this.squares.set(k, { a: q.a, b: q.b, g, trunks: q.trunks, net: q.net, seed: q.seed, bufs }); this.paint(q);
    if (this.w.down.size) for (const l of q.trunks) for (let t = 0; t < l.length; t += TREE) { const e = this.w.down.get(l[t] * 4096 + l[t + 1]); if (e) this.lay({ id: l[t + 5], bufs, nx: e[0], nz: e[1] }, LAID, 0); } // knocked down before you went away: already vanished
  }
  // Tips a tree over by this much about the foot of its trunk, then shrinks and hides it when s drops to 0
  lay(F, a, s = 1, sink = 0) {
    const buf = F.bufs[Math.floor(F.id / 8192)], o = (F.id % 8192) * 16; if (!buf) return; F.was ||= buf.array.slice(o, o + 16);
    if (s <= 0) { buf.array.fill(0, o, o + 15); buf.array[o + 15] = 1; buf.addUpdateRange(o, 16); buf.needsUpdate = true; return; }
    const [x, y, z] = [F.was[12], F.was[13], F.was[14]];
    R0.makeRotationAxis(AX.set(F.nz, 0, -F.nx), a).multiply(R1.fromArray(F.was).setPosition(0, 0, 0));
    if (s < 1) { R0.elements[0] *= s; R0.elements[1] *= s; R0.elements[2] *= s; R0.elements[4] *= s; R0.elements[5] *= s; R0.elements[6] *= s; R0.elements[8] *= s; R0.elements[9] *= s; R0.elements[10] *= s; }
    R0.setPosition(x, y + 0.25 * Math.sin(a) - sink, z).toArray(buf.array, o); buf.addUpdateRange(o, 16); buf.needsUpdate = true;
  }
  fell(e) { const q = this.squares.get(key(Math.floor(e.x / SPAN), Math.floor(e.z / SPAN))); if (q) this.falling.push({ ...e, bufs: q.bufs, a: 0, spin: 1.2 + Math.min(4, e.v * 0.09), wait: 2.6, fade: 0 }); }
  // Its heights and what grows there, for the water and the grass
  paint(q) {
    this.owner.set(((q.b % WRAP) + WRAP) % WRAP * WRAP + ((q.a % WRAP) + WRAP) % WRAP, key(q.a, q.b));
    if (!this.renderer) return;
    const M = N + 2, h = this.hScratch; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) h[j * SIDE + i] = THREE.DataUtils.toHalfFloat(q.net[(j + 1) * M + i + 1]);
    this.paintAt.set((((q.a % WRAP) + WRAP) % WRAP) * SIDE, (((q.b % WRAP) + WRAP) % WRAP) * SIDE);
    this.hTex.needsUpdate = true; this.renderer.copyTextureToTexture(this.hTex, this.heights, null, this.paintAt);
    this.sTex.image.data = q.seed; this.sTex.needsUpdate = true; this.renderer.copyTextureToTexture(this.sTex, this.seeds, null, this.paintAt);
  }
  drop(k) { const q = this.squares.get(k); this.squares.delete(k); this.w.nets.delete(k); this.w.last = null; this.root.remove(q.g); q.g.traverse((o) => { if (o.isInstancedMesh) { o.dispose(); } else if (o.isMesh) { if (o.geometry.index === this.index) o.geometry.setIndex(null); o.geometry.dispose(); } }); }

  // Which squares can be seen, those under you first. x, z: where you are. box: [x0, x1, z0, z1]. soon: more such boxes, for what will be seen in a moment
  see(x, z, box, soon = []) {
    const [x0, x1, z0, z1] = box.map((v) => v / SPAN).map(Math.floor), want = [], wantKeys = new Set(); this.box = box; for (let b = z0; b <= z1; b++) for (let a = x0; a <= x1; a++) { want.push([a, b, Math.hypot((a + 0.5) * SPAN - x, (b + 0.5) * SPAN - z)]); wantKeys.add(key(a, b)); } want.sort((p, q) => p[2] - q[2]); this.want = want; this.wantKeys = wantKeys; let repainted = 0; for (const [a, b] of want) { const q = this.squares.get(key(a, b)); if (q && this.owner.get(((b % WRAP) + WRAP) % WRAP * WRAP + ((a % WRAP) + WRAP) % WRAP) !== key(a, b)) { this.paint(q); if (++repainted >= 2) break; } }
    const need = [], needKeys = new Set(), keepKeys = new Set(wantKeys); for (const e of want) { const k = key(e[0], e[1]); if (!this.squares.has(k)) { need.push(e); needKeys.add(k); } } this.missing = need.length;
    let room = Math.max(0, this.most - keepKeys.size);
    for (const q of soon) { const [p0, p1, r0, r1] = q.map((v) => Math.floor(v / SPAN)), l = []; for (let b = r0; b <= r1; b++) for (let a = p0; a <= p1; a++) { const k = key(a, b); if (!keepKeys.has(k)) l.push([a, b, Math.hypot((a + 0.5) * SPAN - (q[0] + q[1]) / 2, (b + 0.5) * SPAN - (q[2] + q[3]) / 2), k]); } l.sort((p, e) => p[2] - e[2]); for (const [a, b, d, k] of l) { if (room <= 0) break; keepKeys.add(k); room--; if (!this.squares.has(k) && !needKeys.has(k)) { needKeys.add(k); need.push([a, b, d]); } } }
    for (const k of this.came.keys()) if (!needKeys.has(k)) this.came.delete(k); // drop stale squares that scrolled out of sight before installation
    this.needKeys = needKeys;
    this.queue = need.filter(([a, b]) => { const k = key(a, b); return !this.came.has(k) && !this.inflight.has(k); }); this.dispatch();
    if (this.squares.size > this.most) { const far = [...this.squares].map(([k, q]) => [k, Math.max(Math.abs((q.a + 0.5) * SPAN - x), Math.abs((q.b + 0.5) * SPAN - z))]).filter(([k]) => !keepKeys.has(k)).sort((p, q) => q[1] - p[1]); for (const [k] of far.slice(0, this.squares.size - this.most)) this.drop(k); }
  }
  // Takes in what has come, nearest first, never leaving the ground under the rider unrendered. most: max distant squares per frame
  take(most = 4, rx = null, rz = null) {
    if (rx !== null && rz !== null) {
      const a0 = Math.floor(rx / SPAN), b0 = Math.floor(rz / SPAN), k0 = key(a0, b0);
      if (!this.squares.has(k0)) { const q = this.came.get(k0); this.install(q || makeSquare(this.w, a0, b0)); }
    }
    const t0 = performance.now(); let n = 0;
    for (const [a, b, dist] of this.want) {
      const k = key(a, b), q = this.came.get(k); if (!q) continue;
      if (dist >= 165 && (n >= most || (n > 0 && performance.now() - t0 > 2.5))) break;
      this.install(q); if (dist >= 165) n++;
    }
    for (const [, q] of this.came) {
      if (n >= most || (n > 0 && performance.now() - t0 > 2.5)) break;
      this.install(q); n++;
    }
    if (!this.workers.length && this.missing) { const q = this.want.find(([a, b]) => !this.squares.has(key(a, b))); if (q) this.install(makeSquare(this.w, q[0], q[1])); }
  }
  // Waits until all that can be seen is there
  async fill(step) { const all = this.missing || 1; for (;;) { this.take(12); this.missing = this.want.filter(([a, b]) => !this.squares.has(key(a, b))).length; step?.(1 - this.missing / all); if (!this.missing) return; if (this.workers.length && !this.came.size) await new Promise((r) => { this.wake = r; setTimeout(r, 400); }); else await new Promise((r) => setTimeout(r)); } }
  // No grass where a spawn point is painted
  clear(at) { if (at) this.grass.U.uMark.value.set(at.x, at.z, 3.5); else this.grass.U.uMark.value.z = 0; }
  trunks(x, z) { const a = Math.floor(x / SPAN), b = Math.floor(z / SPAN), q = this.squares.get(key(a, b)); return q ? q.trunks[Math.max(0, Math.min(3, Math.floor((z - b * SPAN) / (SPAN / 4)))) * 4 + Math.max(0, Math.min(3, Math.floor((x - a * SPAN) / (SPAN / 4))))] : null; }
  update(focus, camera, high, dt = 0) { for (const F of this.falling) { if (F.a < LAID || F.spin) { F.spin += (2 + 9 * Math.sin(F.a)) * dt; F.a += F.spin * dt; if (F.a > LAID) { F.a = LAID; F.spin = F.spin > 2.4 ? -F.spin * 0.22 : 0; } this.lay(F, F.a); } else if (F.wait > 0) { F.wait -= dt; } else { F.fade += dt / 0.65; if (F.fade >= 1) { this.lay(F, LAID, 0); F.done = true; } else this.lay(F, LAID, 1 - F.fade * F.fade, F.fade * 0.8); } } if (this.falling.some((F) => F.done)) this.falling = this.falling.filter((F) => !F.done); if (this.farHole) this.farHole.value = this.missing ? 0 : 160; this.sea.position.set(focus.x, 0, focus.z); { const x = focus.x - camera.position.x, z = focus.z - camera.position.z, l = 8 / (Math.hypot(x, z) || 1); this.grass.U.uMid.value.set(focus.x + x * l, focus.z + z * l); } /* a little ahead, whichever way you look */ this.grass.U.uFade.value = 1 - Math.max(0, Math.min(1, (high - 76) / 48)); this.grass.visible = high < 126; this.lava.visible = Math.hypot(focus.x - CRATER.x, focus.z - CRATER.z) < CRATER.r + 240; }
}
export { FULL };
