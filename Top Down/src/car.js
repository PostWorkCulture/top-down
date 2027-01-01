import * as THREE from 'three';
import { BONES, Skeleton, bent, J, jointsOf } from './bones.js';
import { BIG_TRICKS, HOLDS } from './cars/bikes.js';
import { Doll, GOES, LOOSE } from './ragdoll.js';
import { SPILLS } from './crash.js';
import { Kit, TAU, shade } from './cars/kit.js';
import { Art, HEIGHT } from './cars/art.js';
import { STYLES } from './cars/models.js';
import { wheelGeometry } from './cars/wheels.js';
import { sparkle } from './flake.js';
import { soilOf } from './fx.js';
import { poseOf } from './tricks.js';
import { GARAGE } from './shape.js';

// Draws the cars. Shapes and paintwork live in cars/models.js. All of a car's body is
// one mesh, moving parts included, and every wheel of one type is drawn together.
export { STYLES };
const SIZE = 1.1; // of the drawn car, against the units it was designed in
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

const shapes = [], panes = [], arts = [];
const tyreOf = (S, w) => w.tyre || S.tyre; // a motorbike's front wheel is not its back one: a brake disc on the other side, and no sprocket
const styleGeometry = (k) => {
  if (!shapes[k]) {
    const K = new Kit(), G = new Kit(), S = STYLES[k]; // all motorbikes are built from parts in build()
    S.build(K, null, G); panes[k] = G.list.length ? G.done() : null;
    shapes[k] = shade(K.done(), { ground: 0, wheels: S.wheels.map((w) => [w.x, w.r, 0, w.r, w.w * 0.17]) });
  }
  return shapes[k];
};
const styleGlass = (k) => (styleGeometry(k), panes[k]);
const styleArt = (k) => { if (!arts[k]) { const A = new Art(STYLES[k].color, STYLES[k].finish, STYLES[k].base, 1.5); STYLES[k].art?.(A); arts[k] = A.done(); } return arts[k]; };

const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
// The rider's poses, and the bike and its rider going different ways. Shared by the picture and the shadow
const RIDING = 'attribute vec3 aRide0, aRide1, aRide2, aRide3; attribute vec4 aTurn0, aTurn1, aTurn2, aTurn3; uniform vec2 uRide; uniform vec3 uBody; uniform float uApart; uniform mat4 uFrame, uBone[10];';
const LEG = 'float leg = position.z > 0. ? uBody.y : uBody.z;', POSED = 'if (uRide.x + uRide.y + uBody.x + leg > 0.) transformed += aRide0 * uRide.x + aRide1 * uRide.y + aRide2 * uBody.x + aRide3 * leg;';
const APART = (what, how) => `if (uApart > .5) { if (aTurn0.w < .25) ${what} = ${how('uFrame')}; else if (aTurn0.w > .75) ${what} = ${how('uBone[int(aTurn1.w * 127. + .5)]')}; }`, MOVED = APART('transformed', (m) => `(${m} * vec4(transformed, 1.)).xyz`), TURNED = APART('objectNormal', (m) => `mat3(${m}) * objectNormal`);
function shadowOf(u) {
  const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { for (const k of ['uRide', 'uBody', 'uApart', 'uFrame', 'uBone']) s.uniforms[k] = u[k]; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${RIDING}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${LEG} ${POSED} ${MOVED}`); };
  return m;
}
// two: both faces are drawn, the inner ones as dark trim, so you can look in through the windows.
function material(envMap, two = false) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.1, envMap, envMapIntensity: 0.5 });
  if (two) { m.defines.RIDER = ''; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; m.forceSinglePass = true; }
  // uMix: colour shift, wear and dirt, strength of the lights, gloss. uPaint: sparkle in the paint, depth of the relief. uAnim: time, how far
  // spinning parts have turned, turbo (0 to 1), flame (0 to 1). uLean: whip of loose parts, x and z. uRide: how much of each of the rider's two trick poses, see cars/bikes.js.
  // uBody: how far the rider has sat down, and how far the right and the left foot are out. uSusp: how far a motorbike's forks are pushed in, and how far its back wheel has swung up.
  // uApart: 1 while the bike and its rider part company. uFrame: where all but the front end of the bike goes then, and uBone: where each of the rider's bones does.
  m.userData = { uArt: { value: blank }, uFin: { value: blank }, uFlop: { value: new THREE.Color(1, 1, 1) }, uMix: { value: new THREE.Vector4(0, 0, 1.25, 1) }, uBrake: { value: 2 }, uBase: { value: 0 }, uBump: { value: blank }, uPaint: { value: new THREE.Vector2(0, 0.03) }, uAnim: { value: new THREE.Vector4() }, uLean: { value: new THREE.Vector2() }, uRide: { value: new THREE.Vector2() }, uSusp: { value: new THREE.Vector2() }, uBody: { value: new THREE.Vector3() }, uApart: { value: 0 }, uFrame: { value: new THREE.Matrix4() }, uBone: { value: BONES.map(() => new THREE.Matrix4()) }, uSoil: { value: new THREE.Color(0.055, 0.032, 0.015) }, uDust: { value: new THREE.Color(0.13, 0.08, 0.046) }, uHeader: { value: 0 } };
  if (two) m.userData.shadow = shadowOf(m.userData);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aFx, aMove; 
      #ifdef RIDER // not for the wheels: with the place of each wheel as well it would be more than a graphics card takes (16), and none would be drawn
        ${RIDING}
      #endif
      attribute float aHot, aDim; varying float vHot, vAo; varying float vMud; varying vec4 vFx; varying vec3 vP, vNo; uniform vec4 uAnim, uMix; uniform vec2 uLean, uSusp;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
        if (aFx.x < .2) vColor.rgb = color;
      #endif`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vFx = aFx; vP = position; vNo = normal; vAo = 1. - aDim;
      #ifdef RIDER
        vHot = aHot; vMud = uMix.y;
      #else
        vHot = fract(aHot) / .99; vMud = floor(aHot) * .01;
      #endif
      float mk = floor(aMove.w + .01); mat3 turn = mat3(1.);
      if (mk > .5 && mk < 3.5) { float c = cos(uAnim.y), s = sin(uAnim.y); turn = mk < 1.5 ? mat3(1.,0.,0., 0.,c,s, 0.,-s,c) : mk < 2.5 ? mat3(c,0.,-s, 0.,1.,0., s,0.,c) : mat3(c,s,0., -s,c,0., 0.,0.,1.); }
      if (mk > 5.5 && mk < 6.5) { float a = (fract(aMove.w) - .5) * 4.2 * uAnim.z, c = cos(a), s = sin(a); turn = mat3(c,0.,s, 0.,1.,0., -s,0.,c); }
      #ifdef RIDER
        ${LEG} // only the leg on the inside of the bend comes off its footrest
        if (uRide.x + uRide.y + uBody.x + leg > 0.) objectNormal = normalize(objectNormal + (aTurn0.xyz * uRide.x + aTurn1.xyz * uRide.y + aTurn2.xyz * uBody.x + aTurn3.xyz * leg) * 2.016);
      #endif
      objectNormal = turn * objectNormal;
      #ifdef RIDER
        ${TURNED}
      #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef RIDER
        ${POSED}
      #endif
      if (mk > 8.5) { float sl = (fract(aMove.w) - .5) * 4.; transformed += vec3(aMove.xy * uSusp.y + vec2(cos(sl), sin(sl)) * (aMove.z * (fract(uAnim.y * 2.3873) - .5)), 0.); }
      else if (mk > 7.5) transformed += aMove.xyz * uSusp.y; // what goes up and down with a motorbike's back wheel, and with its front one
      else if (mk > 6.5) transformed += aMove.xyz * uSusp.x;
      else if (mk > 5.5) transformed += aMove.xyz * uAnim.z;
      else if (mk > 4.5) { float ph = fract(aMove.w) * 40.; transformed += aMove.xyz * uAnim.w * (.8 + .16*sin(uAnim.x*61. + ph) + .1*sin(uAnim.x*97. + ph*2.3)); }
      else if (mk > 3.5) { float w = aMove.x; transformed.xz += w * (uLean + vec2(sin(uAnim.x*2.6 + aMove.y), cos(uAnim.x*2.1 + aMove.y)) * .12); transformed.y -= w * length(uLean) * .3; }
      else if (mk > .5) transformed = turn * (transformed - aMove.xyz) + aMove.xyz;
      #ifdef RIDER
        ${MOVED}
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vHot, vAo, vMud; varying vec4 vFx; varying vec3 vP, vNo; uniform sampler2D uArt, uFin, uBump; uniform vec3 uFlop, uSoil, uDust; uniform vec4 uMix, uAnim; uniform float uBrake, uBase, uHeader; uniform vec2 uPaint;
      float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fb(vec3 p){ return n3(p)*.55 + n3(p*2.1)*.27 + n3(p*4.3)*.18; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 fin = vec3(vFx.z, vFx.w, 0.); float worn = 0., tail = 0., hgt = .5, inner = gl_FrontFacing ? 0. : 1., pxl = length(fwidth(vP));
      { vec3 n = length(vNo) > 1e-5 ? normalize(vNo) : vec3(0., 1., 0.), a = abs(n);
        if (vFx.x > .5) { // the artwork, from above, the side or the end this part faces
          float u = (vP.x + 3.) / 6., v = ${HEIGHT}, s = smoothstep(-.03, .03, a.z - max(n.y*.95, a.x*1.05)), e = smoothstep(-.03, .03, a.x - max(n.y*.95, a.z*.95));
          vec2 T = vec2(u, 1. - (vP.z + 1.5)/v), F = vec2(u, 1. - ((n.z > 0. ? 5.25 : 7.5) - vP.y + uBase)/v), E = vec2((n.x > 0. ? 1.5 - vP.z : 4.5 + vP.z) / 6., 1. - (9.75 - vP.y + uBase)/v);
          vec3 art = mix(mix(texture2D(uArt, T).rgb, texture2D(uArt, F).rgb, s), texture2D(uArt, E).rgb, e); fin = mix(mix(texture2D(uFin, T).rgb, texture2D(uFin, F).rgb, s), texture2D(uFin, E).rgb, e);
          tail = e * step(n.x, 0.);
          // Relief: grooves and hollows are darker at the bottom, and tilt the light (see the normal, below).
          hgt = mix(mix(texture2D(uBump, T).r, texture2D(uBump, F).r, s), texture2D(uBump, E).r, e); art *= mix(.5, 1., smoothstep(.08, .46, hgt));
          // Colour shift: painted panels turn towards a second colour as they curve away.
          float edge = pow(1. - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0., 1.), 2.);
          diffuseColor.rgb *= mix(art, uFlop * (.25 + dot(art, vec3(.6))), edge * uMix.x * step(.06, fin.r) * step(fin.r, .5) * (1. - fin.b));
        }
        // Woven carbon: on parts marked for it, and wherever the artwork calls for carbon.
        if (vFx.x > .5 ? abs(fin.g - .25) < .05 && abs(fin.r - .4) < .06 : vFx.x > .4) { vec2 q = (a.y > a.x && a.y > a.z ? vP.xz : a.x > a.z ? vP.zy : vP.xy) * 31.; q = vec2(q.x + q.y, q.x - q.y); vec2 c = floor(q), f = abs(fract(q) - .5); diffuseColor.rgb *= mix(1., .45 + 2.2 * (mod(c.x + c.y, 2.) < .5 ? .5 - f.y : .5 - f.x), smoothstep(.016, .006, pxl)); }
        if (vMud > .001 && vFx.y < .5 && fin.b < .1) { // track-matched wet mud clods and dry roost dust, heavier low down and in tyre treads
          #ifdef RIDER
            float f1 = fb(vP * 5.6 + 7.), f2 = fb(vP * vec3(15., 4.5, 15.) + 3.), low = smoothstep(1.38, .22, vP.y), under = clamp(-n.y * .48 + .4, 0., .9);
            float clod = smoothstep(.54 - low * .38, .63 - low * .34, f1 * .58 + f2 * .42 + under * .16) * clamp(low * 1.2, 0., 1.) * vMud;
            float dust = smoothstep(1.5, .25, vP.y) * (.1 + .26 * f1) * vMud;
          #else
            float rr = length(vP.xy), f1 = fb(vP * 11. + 5.), f2 = fb(vP * 26. + 2.), rimMask = smoothstep(.27, .38, rr);
            float clod = smoothstep(.52 - rimMask * .34, .62 - rimMask * .3, f1 * .58 + f2 * .42) * rimMask * vMud;
            float dust = rimMask * (.14 + .32 * f1) * vMud;
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, uDust, clamp(dust * .42, 0., .55));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSoil * .45, uSoil * 1.05, f2), clamp(clod * .95, 0., .96));
          worn = clamp(max(clod, dust * .4), 0., 1.);
          fin = vec3(mix(fin.r, mix(.24, .72, f2), clod), fin.g * (1. - clod * .92), 0.);
          fin.r = mix(fin.r, .88, clamp(dust * .38, 0., .48) * (1. - clod));
        }
        if (vFx.y > 2.5 && vFx.y < 5.5) diffuseColor.rgb *= vFx.y > 4.5 ? 0. : .3;
        if (inner > .5) { diffuseColor.rgb = vec3(.014, .014, .016); fin = vec3(.9, 0., 0.); hgt = .5; } }`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
      if (inner < .5) {
        vec2 dH = vec2(dFdx(hgt), dFdy(hgt)) * uPaint.y;
        if (abs(dH.x) + abs(dH.y) > 0.) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); if (abs(det) > 1e-6) { vec3 g = abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2); if (dot(g, g) > 1e-10) { normal = normalize(g); clearcoatNormal = normal; } } }
        // Flecks of metal under the lacquer on genuine metallic paint only (never on matte plastics, vinyl decals or cloth).
        float fl = uPaint.x * step(.5, vFx.x) * step(.2, fin.r) * step(fin.r, .5) * step(.15, fin.g) * (1. - fin.b) * (1. - worn) * smoothstep(.02, .006, pxl);
        if (fl > 0.) { vec3 c = floor(vP * 240.); normal = normalize(normal + (vec3(h3(c), h3(c + 17.3), h3(c + 31.7)) - .5) * fl); }
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fin.r;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fin.g;')
      .replace('#include <emissivemap_fragment>', `
        if (vFx.y > 5.5) { float ph = clamp(vFx.y - 6., 0., 1.) * uHeader; totalEmissiveRadiance += mix(vec3(1.1, .12, .008), vec3(2.4, .68, .08), ph) * ph; }
        else if (vFx.y > 4.5) totalEmissiveRadiance += vColor.rgb * 3.4;
        else if (vFx.y > 3.5) totalEmissiveRadiance += vColor.rgb * (.35 + 3.4 * uAnim.w);
        else if (vFx.y > 2.5) totalEmissiveRadiance += vColor.rgb * uMix.z;
        else if (vFx.y > 1.5) totalEmissiveRadiance += vec3(1.,.09,.05) * uBrake;
        else if (vFx.y > .5) totalEmissiveRadiance += vColor.rgb * vec3(1.2,1.,.75);
        totalEmissiveRadiance += diffuseColor.rgb * fin.b * mix(uMix.z, uBrake * .7, tail);
        if (vHot > .001) { // tyres heating up in a speed boost: only the rubber, hottest on the tread
          float rr = length(vP.xy), rubber = step(max(vColor.r, max(vColor.g, vColor.b)), .03) * step(vFx.w, .1) * smoothstep(.2, .3, rr), ember = .72 + .28 * n3(vP * 9.);
          totalEmissiveRadiance += mix(vec3(.75, .07, .004), vec3(1.5, .42, .035), vHot) * vHot * rubber * ember * mix(.22, 1., smoothstep(.4, .495, rr)); }
        totalEmissiveRadiance *= 1. - inner;`)
      // Shade in the corners (see `shade` in cars/kit.js): it dims the light of the sky and the room, and takes the edge off the sun.
      .replace('#include <aomap_fragment>', `{ float ao = clamp(vAo, 0., 1.); reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix(1., ao, .35);
        reflectedLight.indirectSpecular *= computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), ao, material.roughness);
        clearcoatSpecularIndirect *= computeSpecularOcclusion(saturate(dot(geometryClearcoatNormal, geometryViewDir)), ao, material.clearcoatRoughness); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= step(.35, vFx.x) * (1. - inner) * uMix.w * (1. - worn) * (fin.r < .06 ? (vFx.x < .42 ? 1. : .3) : fin.r > .5 ? .15 : 1.);')
      // Keep sunlit paint just under the glow threshold, so only lamps, flames and the odd glint bloom.
      .replace('#include <opaque_fragment>', `{ vec3 lit = max(outgoingLight - totalEmissiveRadiance, 0.); float l = max(lit.r, max(lit.g, lit.b)), k = l > .72 ? .72 + (1. - exp(-(l - .72) * .85)) * .62 : l; outgoingLight = lit * (k / max(l, .001)) + totalEmissiveRadiance; }
      #include <opaque_fragment>`);
    // Sparkle that shows from the race camera (flake.js): on genuine metallic painted panels only, never on matte plastic, vinyl or coal-black trim.
    sparkle(s, 'vP', 'uPaint.x / .06 * step(.5, vFx.x) * step(.2, fin.r) * step(fin.r, .5) * step(.15, fin.g) * smoothstep(.015, .08, dot(diffuseColor.rgb, vec3(.333))) * (1. - fin.b) * (1. - worn) * (1. - inner)', 'diffuseColor.rgb');
  };
  return m;
}
// Windows and lamp covers: clear, and brightest where they catch the light. Each part's colour is its tint, and its roughness how far it hides what is behind.
function glazing(envMap) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.07, metalness: 0, envMap, envMapIntensity: 1.3, transparent: true, depthWrite: false, premultipliedAlpha: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx; varying float vClear;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvClear = aFx.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vClear;')
      .replace('#include <opaque_fragment>', `{ float rim = pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 3.), a = mix(vClear, 1., rim * .6); vec3 shine = min(totalSpecular, vec3(.45));
        outgoingLight = totalDiffuse * a + shine; diffuseColor.a = clamp(a + max(shine.r, max(shine.g, shine.b)), 0., 1.); }
      #include <opaque_fragment>`).replace('#include <premultiplied_alpha_fragment>', '');
  };
  return m;
}
const nothing = new THREE.BufferGeometry();
// A wheel that can glow: the same mesh data, with a heat for each one drawn.
function warm(g, n) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(g.index); const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute('aHot', a); return q; }
// Tyres glow orange in a speed boost, and cool off as it runs out.
const heat = (c) => Math.min(1, c.boost * 2.5);

// Puts a style together ahead of time, so that picking it costs nothing.
export function prepare(k) { styleGeometry(k); styleArt(k); }

export { SIZE };

// Heat on the road round each of your tyres, so it shows from behind as well.
function embers() {
  return new THREE.Mesh(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7, uniforms: { uW: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4()) }, uK: { value: 0 }, uA: { value: 0.35 } }, // uA: how far it hides what is under it, such as Neon's own glow
    vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform vec4 uW[6]; uniform float uK, uA; void main(){ float g = 0.; for (int i = 0; i < 6; i++) { vec2 d = (v - uW[i].xy) / uW[i].zw; g = max(g, pow(max(0., 1. - length(d)), 1.6)); }
      gl_FragColor = vec4(mix(vec3(.8, .08, .005), vec3(1.5, .46, .05), uK) * g * uK, min(1., g * uK * uA)); }`,
  }));
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BIG = BIG_TRICKS.map((_, j) => `p${j}`), about = (M, a, x, y) => { const c = Math.cos(a), s = Math.sin(a); return M.makeRotationZ(a).setPosition(x - c * x + s * y, y - s * x - c * y, 0); }; // a turn head over heels about a point
const aboutY = (M, a, x, z) => { const c = Math.cos(a), s = Math.sin(a); return M.makeRotationY(a).setPosition(x - c * x - s * z, 0, z + s * x - c * z); }; // a pirouette around vertical Y
const pinsOf = (h) => (h === true ? [J.WL, J.WR] : h === 'L' ? [J.WL] : h === 'R' ? [J.WR] : []);
// The joints of a bike's rider: as he sits, and in the big tricks
const sat = new Map(), riderOf = (B) => { if (!sat.has(B)) { const rest = jointsOf(B); sat.set(B, { rest, bones: new Skeleton(rest), big: BIG_TRICKS.map((P, j) => bent(rest, P(B), pinsOf(HOLDS[j]))) }); } return sat.get(B); };
// How far a motorbike leans, in radians: into a bend, and never in the air. It levels itself as it leaves the ground, however you were turning, and only a trick
// you ask for lays it over. A hop too short to see does not make it bob
export const bankOf = (c) => clamp(c.yaw * c.speed * 0.02, -0.6, 0.6) * (c.air ? 1 - clamp((c.airT - 0.08) * 8, 0, 1) : 1);

export class Fleet {
  // glass: false leaves the windows out, for the ghost.
  constructor(cars, envMap, { glass = true } = {}) {
    this.root = new THREE.Group(); this.clear = glass ? glazing(envMap) : null;
    this.models = cars.map((c) => {
      const root = new THREE.Group(), body = new THREE.Mesh(styleGeometry(c.style || 0), material(envMap, true)), pane = this.clear && new THREE.Mesh(nothing, this.clear); if (pane) { pane.visible = false; body.add(pane); }
      root.rotation.order = 'YZX'; root.scale.setScalar(SIZE); body.castShadow = body.receiveShadow = true; body.customDepthMaterial = body.material.userData.shadow; if (pane) pane.matrixAutoUpdate = false; root.add(body); this.root.add(root);
      return { root, body, pane, style: -1, air: 0, squash: 0, roll: 0, rollV: 0, dive: 0, diveV: 0, leanX: 0, leanXV: 0, leanZ: 0, leanZV: 0, bank: 0, bankV: 0, sf: 0, sfV: 0, sr: 0, srV: 0, lastV: 0, acc: 0, spin: 0, steer: 0, turbo: 0, pop: 0, rest: 0, lift: 0, t: Math.random() * 50, gear: 0 };
    });
    this.wheels = {}; this.embers = embers(); this.embers.renderOrder = 1.9; this.embers.position.y = 0.08; this.embers.visible = false; const own = cars.findIndex((c) => !c.id); if (own >= 0) this.models[own].root.add(this.embers);
    for (const type of new Set(STYLES.flatMap((S) => S.wheels.map((w) => tyreOf(S, w))))) {
      const most = cars.length * Math.max(...STYLES.map((S) => S.wheels.length)), w = (this.wheels[type] = new THREE.InstancedMesh(warm(wheelGeometry(type), most), material(envMap), most));
      w.material.userData.uMix.value.z = 2; w.instanceMatrix.setUsage(THREE.DynamicDrawUsage); w.castShadow = w.receiveShadow = true; w.frustumCulled = false; w.count = 0; this.root.add(w);
      for (let i = 0; i < most; i++) w.setColorAt(i, new THREE.Color(1, 1, 1));
    }
    this.b = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YZX'); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.k = new THREE.Color(); this.joints = Array.from({ length: 15 }, () => new THREE.Vector3()); this.u = new THREE.Matrix4(); this.u2 = new THREE.Matrix4(); this.thuds = []; this.floor = null;
  }
  // floor(c, x, z): how high the ground is there, near that car, for riders who come off. thuds: where one has just hit it, [x, y, z, how hard], emptied by whoever makes the dust
  // What the paint, the glass and the chrome mirror
  mirror(envMap) { for (const m of [this.clear, ...this.models.map((M) => M.body.material), ...Object.values(this.wheels).map((w) => w.material)]) if (m) m.envMap = envMap; }
  // Gives each car its place among the wheels that share its tyres.
  sort() {
    const kept = this.models.map((M) => (M.root.visible && M.slots?.length ? M.slots.map(([w, s]) => { const m = new THREE.Matrix4(); w.getMatrixAt(s, m); return m; }) : null));
    const n = Object.fromEntries(Object.keys(this.wheels).map((k) => [k, 0]));
    this.models.forEach((M, i) => {
      if (M.style < 0) return;
      const S = STYLES[M.style], old = kept[i]; M.slots = [];
      S.wheels.forEach((q, k) => { const type = tyreOf(S, q), w = this.wheels[type], idx = n[type]++; w.setColorAt(idx, this.k.set(S.rim)); w.instanceColor.needsUpdate = true; w.setMatrixAt(idx, old?.[k] || ZERO); w.instanceMatrix.needsUpdate = true; M.slots.push([w, idx]); });
    });
    for (const type in n) this.wheels[type].count = n[type];
  }
  update(i, c, dt) {
    const M = this.models[i], { root, body } = M, fx = body.material.userData, S = STYLES[c.style];
    if (M.style !== c.style) {
      M.style = c.style; body.geometry = styleGeometry(c.style); [fx.uArt.value, fx.uFin.value, fx.uBump.value] = styleArt(c.style); fx.uPaint.value.x = S.flake || 0; fx.uFlop.value.set(S.flop); if (M.pane) { const g = styleGlass(c.style); M.pane.visible = !!g; M.pane.geometry = g || nothing; } fx.uMix.value.set(...S.mix); fx.uBase.value = S.base || 0; this.sort();
    }
    M.t += dt; const acc = dt > 0 ? (c.speed - M.lastV) / dt : 0; M.lastV = c.speed; M.acc += (clamp(acc, -60, 60) - M.acc) * Math.min(1, dt * 20);
    // The body rides on springs, so it overshoots and settles. Small steps keep that steady at low frame rates.
    const side = -c.yaw * c.speed, burn = c.boost > 0 && !c.air, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    const spring = (key, goal, k, d) => { M[`${key}V`] += ((goal - M[key]) * k - M[`${key}V`] * d) * h; M[key] += M[`${key}V`] * h; };
    if (c.hit > 3) { M.rollV += (Math.random() < 0.5 ? -1 : 1) * Math.min(3.2, c.hit * 0.22); M.diveV -= Math.min(1.6, c.hit * 0.1); }
    if (c.landed > 4) M.squash = Math.min(0.34, c.landed * 0.024);
    for (let j = 0; j < n; j++) {
      spring('roll', 0, 190, 11); spring('dive', clamp(M.acc * 0.0018, -0.09, 0.08) * 0.3, 170, 11);
      spring('bank', bankOf(c), 90, 13); // leans into the bend, wheels and all
      spring('leanX', clamp(-M.acc * 0.016 - c.speed * 0.006, -0.9, 0.9), 70, 5); spring('leanZ', clamp(side * 0.014, -1, 1), 60, 4.5);
    }
    // A motorbike's wheels ride on springs of their own (see MOVE.front and MOVE.rear in cars/kit.js): they hang down in the air, are pushed
    // right up by a landing, follow the ruts on loose ground, and the forks dive under the brakes as the back squats under power
    {
      const k = SIZE * (S.big || 1), ch = Math.cos(c.h), sh = Math.sin(c.h), deep = c.surf !== 'tarmac' && !c.air ? 0.02 * Math.min(1, Math.abs(c.speed) / 20) : 0;
      const rut = (w) => { const x = c.x + ch * w.x * k, z = c.z + sh * w.x * k; return (Math.sin(x * 2.3 + z * 1.1) + Math.sin(x * 0.9 - z * 2.7)) * deep; };
      if (c.landed > 4 && !M.down) { const v = Math.min(3.4, c.landed * 0.26); M.sfV += v; M.srV += v * 1.1; } M.down = c.landed > 4;
      const gf = c.air ? -0.075 : clamp(-M.acc * 0.0022, -0.03, 0.06) + rut(S.wheels[0]) - 0.07 * Math.min(1, M.lift * 5), gr = c.air ? -0.075 : clamp(M.acc * 0.0016, -0.03, 0.045) + rut(S.wheels[1]);
      for (let j = 0; j < n; j++) { spring('sf', gf, 190, 14); spring('sr', gr, 190, 14); }
      for (const key of ['sf', 'sr']) if (M[key] > 0.15 || M[key] < -0.085) { M[key] = clamp(M[key], -0.085, 0.15); M[`${key}V`] *= -0.2; } // on the stops
    }
    { // the rider sits down and puts a foot out for a bend or to stand still, and is pressed into the seat by a landing
      const on = !c.air && !c.trick && !c.loop && !c.roll, lean = on ? M.bank : 0, still = on && !c.posed && Math.abs(c.speed) < 1.5, R = (M.rider ||= [0, 0, 0]), ease = (j, v, rate) => { R[j] += (v - R[j]) * Math.min(1, dt * rate); if (R[j] < 0.002 && !v) R[j] = 0; };
      ease(0, on ? Math.max(still ? 1 : 0, clamp((Math.abs(lean) - 0.1) / 0.2, 0, 1), clamp(Math.max(M.sf, M.sr) / 0.1, 0, 0.8)) : 0, 9);
      ease(1, clamp((lean - 0.16) / 0.2, 0, 1), 8); ease(2, still ? 1 : clamp((-lean - 0.16) / 0.2, 0, 1), 8); fx.uBody.value.set(R[0], R[1], R[2]);
    }
    M.squash *= Math.exp(-7 * dt);
    // Turbo, and the odd bang from the exhaust when the driver lifts off.
    M.turbo += ((c.boost > 0 ? 1 : 0) - M.turbo) * Math.min(1, dt * (c.boost > 0 ? 16 : 7));
    M.pop = Math.max(0, M.pop - dt * 7); M.rest -= dt;
    if (M.acc < -5 && c.speed > 14 && M.rest < 0) { M.pop = 0.55 + Math.random() * 0.3; M.rest = 0.25 + Math.random() * 0.9; }
    // Wheelie: pivot on the back axle, front wheels and all.
    M.lift += ((burn ? S.wheelie * Math.min(1, c.boost * 2.4) : 0) - M.lift) * Math.min(1, dt * (burn ? 9 : 5));
    const z = (S.big || 1) * (c.size || 1) * (c.sizeT > 0 && c.sizeT < 1.3 ? 1 + 0.08 * Math.sin(c.sizeT * 30) : 1), flat = Math.min(1, (c.flat || 0) * 4); root.scale.set(SIZE * z * (1 + flat * 0.25), SIZE * z * (1 - flat * 0.75), SIZE * z * (1 + flat * 0.35)); // tiny, huge or squashed flat: see size.js
    const rear = S.wheels[1].x * SIZE * z, idle = S.shake * Math.max(0, 1 - Math.abs(c.speed) / 14);
    root.position.set(c.x, c.y - rear * Math.sin(M.lift), c.z); root.rotation.set((c.roll || 0) - (c.tilt || 0) + M.bank, -c.h + (c.whirl || 0), c.pitch + M.lift);
    { const over = (c.roll || 0) + M.bank, a = -c.h + (c.whirl || 0), s = 0.4 * z * Math.sin(over); root.position.x -= s * Math.sin(a); root.position.z -= s * Math.cos(a); root.position.y += 0.3 * z * Math.abs(Math.sin(c.roll || 0)); } // leans about its tyres, with its weight staying over the same spot. Down on its side, it lies on its handlebar
    const pose = poseOf(c), P = (M.held ||= { yaw: 0, roll: 0, nose: 0, a: 0, b: 0, flip: 0, spin: 0, barrel: 0, tail: 0, lift: 0, tumble: 0, twist: 0, under: 0, ...Object.fromEntries(BIG.map((k) => [k, 0])) }), soft = 1 - Math.exp(-dt * 20), to = (k, v) => { P[k] += (v - P[k]) * soft; if (Math.abs(P[k]) < 0.001 && !v) P[k] = 0; };
    to('yaw', pose.yaw); to('roll', pose.roll); to('nose', pose.nose); to('a', pose.ride[0]); to('b', pose.ride[1]); BIG.forEach((k, j) => to(k, pose.ride[j + 2])); to('lift', pose.lift); for (const k of ['flip', 'spin', 'barrel', 'tail', 'tumble', 'twist', 'under']) if (pose[k]) P[k] = pose[k]; else { P[k] = Math.atan2(Math.sin(P[k]), Math.cos(P[k])); to(k, 0); } fx.uRide.value.set(P.a, P.b); // eased, so that one trick can turn into another, and what was left of a flip is gone just after landing
    if (Math.abs(P.flip) > Math.PI) P.flip -= Math.sign(P.flip) * TAU; if (P.flip || P.spin || P.barrel || P.yaw || P.roll || P.nose || P.under) { // a trick in the air (see tricks.js): turned about the middle of the bike, so it stays where it is flying
      const mid = this.v.set(0, 0.95, 0).multiply(root.scale).applyEuler(root.rotation); root.position.add(mid); root.rotation.x += P.roll + P.barrel; root.rotation.y += P.yaw + P.spin; root.rotation.z += P.nose + P.flip + P.under; root.position.sub(this.v.set(0, 0.95, 0).multiply(root.scale).applyEuler(root.rotation));
    }
    const apart = BIG.some((k) => P[k]) || P.tail || P.lift || P.tumble || P.twist || P.under ? 1 : 0, F = fx.uFrame.value; if (apart) { // the frame and the back wheel go round the line it steers about, and the rider flies above it
      const [ux, uy] = S.axis, [hx, hy] = S.head, R = riderOf(S.rider), U = this.u.makeTranslation(0, P.lift, 0); F.makeRotationAxis(this.v.set(ux, uy, 0), P.tail); this.v.set(hx, hy, 0).applyMatrix4(F); F.setPosition(hx - this.v.x, hy - this.v.y, -this.v.z);
      if (P.under) U.premultiply(about(this.u2, -P.under, 0, 0.95)); // the bike goes round and he does not
      const Q = this.joints, still = 1 - BIG.reduce((a, k) => a + P[k], 0); Q.forEach((q, j) => { q.copy(R.rest[j]).multiplyScalar(still); BIG.forEach((k, n) => { if (P[k]) q.addScaledVector(R.big[n][j], P[k]); }); });
      if (P.tumble) U.multiply(about(this.u2, P.tumble, (Q[J.P].x + Q[J.N].x) / 2, (Q[J.P].y + Q[J.N].y) / 2));
      if (P.twist) U.multiply(aboutY(this.u2, P.twist, (Q[J.P].x + Q[J.N].x) / 2, (Q[J.P].z + Q[J.N].z) / 2));
      Q.forEach((q) => q.applyMatrix4(U)); R.bones.pose(this.joints, fx.uBone.value);
    } else if (fx.uApart.value) F.identity(); if (apart || fx.uApart.value) M.pane?.matrix.copy(F); fx.uApart.value = apart;
    const falling = c.flipT > 0, d = falling ? 1 - c.flipT / c.flipL : 0, kind = SPILLS[c.spill] || 'bars', flung = falling && !(M.fell && d >= M.fell - 0.05); M.fell = falling ? Math.max(d, 1e-6) : 0;
    if (falling) { // the bike goes its own way, see LOOSE
      const L = LOOSE[GOES[kind]](d, c.flipDir, c.roll || 0), mid = this.v.set(0, 0.95 * Math.abs(Math.sin((L.nose || 0) / 2)), 0).multiply(root.scale).applyEuler(root.rotation); root.position.add(mid); root.rotation.x += L.roll - (c.roll || 0); root.rotation.y += L.yaw || 0; root.rotation.z += L.nose || 0;
      root.position.y += (L.hop || 0) - 0.3 * z * (Math.abs(Math.sin(c.roll || 0)) - Math.abs(Math.sin(L.roll))); root.position.sub(this.v.set(0, 0.95 * Math.abs(Math.sin((L.nose || 0) / 2)), 0).multiply(root.scale).applyEuler(root.rotation));
    }
    let sprungY = 0, sprungPitch = 0;
    { // sat on its springs, so that both tyres stay planted on the ground while only the sprung frame hums subtly at idle
      const f = S.wheels[0], r = S.wheels[1], wb = f.x - r.x; sprungPitch = (M.sr - M.sf) / wb; sprungY = (M.sf * r.x - M.sr * f.x) / wb;
      body.rotation.set(M.roll + Math.sin(M.t * 37) * 0.0038 * idle, 0, sprungPitch);
      body.position.y = sprungY + Math.sin(M.t * 49) * 0.004 * idle; fx.uSusp.value.set(M.sf / S.axis[1], M.sr / (S.pivot[0] - r.x));
    }
    if (falling) { // and so does its rider (see ragdoll.js), who is back on by the end
      root.updateMatrix(); body.updateMatrix(); const D = (M.doll ||= new Doll(riderOf(S.rider).rest)), W = this.u.multiplyMatrices(root.matrix, body.matrix); if (flung) D.start(kind, W, c.vx, c.vy, c.vz, c.flipDir, apart ? this.joints : null);
      const px = D.p[0].x, pz = D.p[0].z, at = (x, z) => { const y = this.floor ? this.floor(c, x, z) : c.y; return y > -900 ? y : -1e4; }, y0 = at(px, pz), sx = clamp(at(px + 1, pz) - y0, -3, 3), sz = clamp(at(px, pz + 1) - y0, -3, 3); // the ground under him, taken as flat but for its slope
      D.update(dt, d, W, (x, z) => y0 + sx * clamp(x - px, -4, 4) + sz * clamp(z - pz, -4, 4), c.vx, c.vz, fx.uBone.value); fx.uApart.value = 1; F.identity(); if (D.thud) { this.thuds.push([px, y0, pz, D.thud]); D.thud = 0; }
    }
    M.gear = ((M.gear + dt * (c.speed * 0.55 + M.turbo * 14)) % TAU + TAU) % TAU;
    { // progressive track-matched mud & roost splatter, plus exhaust port thermal glow under throttle & boost
      const clean = c.posed || (!c.lap && !(c.lapTime > 0.08) && Math.abs(c.speed || 0) < 0.5 && c.mud === undefined);
      if (clean) { M.mud = 0; M.header = 0; }
      else {
        const loose = !c.air && !c.inWater && c.surf && !['tarmac', 'vinyl', 'paper', 'enamel', 'ice'].includes(c.surf);
        if (c.inWater) M.mud = (M.mud || 0) * Math.exp(-2.2 * dt);
        else if (loose && dt > 0) {
          const kick = Math.min(1.4, Math.abs(c.speed) / 28) * (1 + Math.min(1, Math.abs(c.slip || 0) / 10) * 0.6);
          M.mud = Math.min(1, (M.mud || 0) + dt * 0.045 * kick + (c.landed > 5 ? 0.05 : 0));
          const [wet, dry] = soilOf(c.surf), blend = Math.min(1, dt * 4);
          M.wet ? M.wet.lerp(this.k.setRGB(...wet), blend) : (M.wet = new THREE.Color(...wet));
          M.dry ? M.dry.lerp(this.k.setRGB(...dry), blend) : (M.dry = new THREE.Color(...dry));
        }
        if (c.mud !== undefined) { M.mud = c.mud; if (!M.wet) { const [wet, dry] = soilOf(c.surf || 'dirt'); M.wet = new THREE.Color(...wet); M.dry = new THREE.Color(...dry); } }
        const load = S.motor === 'volt' ? 0 : Math.min(1, (Math.abs(c.speed) / 34) * 0.72 + M.turbo * 0.55 + (M.acc > 4 ? 0.22 : 0));
        M.header = (M.header || 0) + (load - (M.header || 0)) * Math.min(1, dt * (load > (M.header || 0) ? 2.4 : 1.1));
      }
      fx.uMix.value.y = M.mud || 0; fx.uHeader.value = M.header || 0;
      if (M.wet) { fx.uSoil.value.copy(M.wet); fx.uDust.value.copy(M.dry); }
    }
    fx.uAnim.value.set(M.t % 600, M.gear, M.turbo, Math.max(M.turbo, M.pop * (1 - M.turbo))); fx.uLean.value.set(M.leanX, M.leanZ);
    fx.uBrake.value = M.acc < -8 ? 6 : 1.9;
    root.visible = !c.gone && !(c.invuln > 0 && Math.sin(c.invuln * 32) > 0.35);
    root.updateMatrix(); M.spin -= c.speed * dt; M.steer += (c.steer - M.steer) * Math.min(1, dt * 14);
    M.hot = (M.hot || 0) + ((c.id ? 0 : heat(c, M.t)) - (M.hot || 0)) * Math.min(1, dt * 6);
    if (!c.id) { // flat on the road through wheelies, gone in the air and when rolling
      M.near = (M.near || 0) + ((c.air || c.roll ? 0 : 1) - (M.near || 0)) * Math.min(1, dt * 14); const U = this.embers.material.uniforms, k = M.hot * M.near; U.uK.value = k; U.uA.value = 0.35; this.embers.visible = k > 0.01; this.embers.rotation.z = -M.lift; this.embers.position.y = (rear * Math.sin(M.lift)) / SIZE + 0.08;
      for (let j = 0; j < 6; j++) { const w = S.wheels[j >> 1] || S.wheels[0]; U.uW.value[j].set(w.x, (w.z + 0.12) * (j & 1 ? -1 : 1), w.r * 1.75, 0.85); }
    }
    const hide = root.visible ? 1 : 0;
    for (let k = 0; k < M.slots.length; k++) {
      const [wheels, slot] = M.slots[k], w = S.wheels[k], hot = wheels.geometry.attributes.aHot; // a motorbike steers by leaning: its front wheel stays in line with its forks
      this.q.setFromEuler(this.e.set(0, 0, (M.spin / (w.r * SIZE * (S.big || 1))) % TAU));
      this.v.set(w.x, w.r, 0);
      { // where its springs have put it (planted on the floor, unaffected by engine idle hum)
        const u = fx.uSusp.value; if (k) { this.v.x += u.y * (w.r - S.pivot[1]); this.v.y += u.y * (S.pivot[0] - w.x); } else { this.v.x += S.axis[0] * u.x; this.v.y += S.axis[1] * u.x; }
        this.v.applyEuler(this.e.set(M.roll, 0, sprungPitch, 'XYZ')); this.v.y += sprungY; this.e.order = 'YZX';
      }
      this.b.compose(this.v, this.q, this.s.set(w.r * 2, w.r * 2, w.w).multiplyScalar(hide));
      if (apart && k) this.b.premultiply(F); /* the back wheel goes with the frame */ wheels.setMatrixAt(slot, this.b.premultiply(root.matrix)); hot.array[slot] = Math.round((M.mud || 0) * 100) + Math.min(0.985, M.hot * 0.985); if (M.wet) { wheels.material.userData.uSoil.value.copy(M.wet); wheels.material.userData.uDust.value.copy(M.dry); } wheels.instanceMatrix.needsUpdate = hot.needsUpdate = true;
    }
  }
  dispose() { this.clear?.dispose(); this.embers.geometry.dispose(); this.embers.material.dispose(); for (const M of this.models) { M.body.material.dispose(); M.body.customDepthMaterial?.dispose(); } for (const w of Object.values(this.wheels)) { w.material.dispose(); if (w.geometry?.attributes?.aHot) { w.geometry.attributes = { aHot: w.geometry.attributes.aHot }; w.geometry.index = null; w.geometry.dispose(); } w.dispose(); } }
}

// Pictures of each bike for the menu: transparent, with a soft shadow, lit like the race. Gives a file for each.
// pause: waited for between them, so the page is never stuck for long.
export async function portraits(renderer, envMap, pause, w = 720, h = 400) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, w / h, 0.1, 60), out = [], p = new THREE.Vector3();
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }), flat = new THREE.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4);
  scene.environment = envMap; scene.environmentIntensity = 0.5;
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.7); sun.position.set(4, 9, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 24 }); scene.add(sun, new THREE.HemisphereLight(0xcfe6ff, 0x6a6458, 1.0));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 })); floor.receiveShadow = true; scene.add(floor);
  // Film-style highlights so whites and lamps do not blow out.
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ vec4 c = texture2D(t, v); c.a = min(c.a, 1.); vec3 x = c.rgb / max(c.a, .001) * .78; x = x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); gl_FragColor = vec4(pow(clamp(x, 0., 1.), vec3(.4545)), c.a); }' }));
  const paper = new THREE.Scene(); paper.add(quad); const flatCam = new THREE.Camera();
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
  const car = { style: GARAGE[0], x: 0, y: 0, z: 0, h: 0, pitch: 0, yaw: 0, speed: 0, landed: 0, steer: 0.55, surf: 'tarmac', invuln: 0, boost: 0, posed: true }, F = new Fleet([car], envMap); scene.add(F.root); // posed: a rider is up on the footrests as if at speed, not sat with a foot down
  for (const [k, S] of STYLES.entries()) {
    car.style = k; F.update(0, car, 0.5); F.models[0].gear = 0.5; F.update(0, car, 0);
    cam.position.set(8.4, 5, 9.4); cam.lookAt(0, 1.1, 0); cam.zoom = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // Fill the frame, whatever the bike's shape.
    const lo = [9, 9], hi = [-9, -9], see = (x, y, z) => { p.set(x, y, z).multiplyScalar(SIZE * (S.big || 1)).project(cam); lo[0] = Math.min(lo[0], p.x); hi[0] = Math.max(hi[0], p.x); lo[1] = Math.min(lo[1], p.y); hi[1] = Math.max(hi[1], p.y); };
    const at = F.models[0].body.geometry.attributes.position; for (let i = 0; i < at.count; i += 3) see(at.getX(i), at.getY(i), at.getZ(i));
    for (const q of S.wheels) for (const z of [q.z + 0.2, -q.z - 0.2]) for (const [x, y] of [[q.r, q.r], [-q.r, q.r], [0, 0], [0, 2 * q.r]]) see(q.x + x, y, z);
    cam.zoom = 1.88 / Math.max(hi[0] - lo[0], hi[1] - lo[1]); cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] += cam.zoom * (lo[0] + hi[0]) / 2; cam.projectionMatrix.elements[9] += cam.zoom * (lo[1] + hi[1]) / 2;
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.shadowMap.needsUpdate = true; renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(flat); renderer.render(paper, flatCam); renderer.readRenderTargetPixels(flat, 0, 0, w, h, px);
    for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    g.putImageData(im, 0, 0); out.push(await new Promise((r) => cv.toBlob(r, 'image/webp', 0.92))); renderer.setRenderTarget(null); await pause();
  }
  scene.remove(F.root); F.dispose(); sun.dispose(); floor.geometry.dispose(); floor.material.dispose(); quad.geometry.dispose(); quad.material.dispose();
  renderer.setRenderTarget(null); rt.dispose(); flat.dispose(); renderer.shadowMap.needsUpdate = true; return out;
}
