// Sparkle in the car paint. Metallic paint is full of tiny flakes of metal lying at slightly different angles under
// the lacquer, and here and there one of them mirrors the sun straight at you. From the race camera a flake is far
// smaller than a dot of the picture, so only those few show: pin-points of light near where the paint shines, which
// come and go as the car turns. (The fine grain you see close up is drawn in car.js.)
// Every flake is fixed to the car and nothing changes by chance from frame to frame, so the sparkle does not swim.
import * as THREE from 'three';
import { HALO } from './light.js';

// size: how far apart the flakes that show are, in dots of the screen. spread: how far a flake can lean from the
// panel it lies in (most lie nearly flat). tight: how squarely one must face to catch the light (higher: fewer
// glints, gone sooner). bright: how strong a glint is, as a share of the light that falls on it. white: how much of
// a glint is the light's own colour, the rest being the paint's.
export const FLAKE = { size: 3.5, spread: 0.8, tight: 40, bright: 0.45, white: 0.4 };

// uFlake: on (1) or off (0), dots drawn to each dot of the screen, size, how far from the shine a flake can still reach.
const uFlake = { value: new THREE.Vector4(1, 1, 0, 0) }, uFlakeLook = { value: new THREE.Vector4() }; // spread, tight, bright, white
const set = () => { uFlake.value.z = FLAKE.size; uFlake.value.w = Math.cos(Math.min(Math.PI, Math.atan(FLAKE.spread * Math.sqrt(3)) + Math.acos(Math.pow(0.25, 1 / FLAKE.tight)))); uFlakeLook.value.set(2 * FLAKE.spread, FLAKE.tight, FLAKE.bright, FLAKE.white); }; set();
// on: main.js turns it off on the lower detail levels. scale: how many dots are drawn to each dot of the screen, so
// the sparkle is the same size however big the picture is drawn. tune: try other numbers while the game runs.
export const flakes = { get on() { return uFlake.value.x > 0; }, set on(v) { uFlake.value.x = v ? 1 : 0; }, set scale(v) { uFlake.value.y = Math.max(0.25, v || 1); }, tune(o) { Object.assign(FLAKE, o); set(); } };

// Adds the sparkle to a physical material's shader, from inside its onBeforeCompile. at: the name of a varying that
// holds the place on the car, in the car's own units. mask: an expression that is above 0 on paint and 0 everywhere
// else, and says how strong. tint: an expression for the colour of the paint.
export function sparkle(shader, at, mask, tint) {
  const src = shader.fragmentShader, need = ['#include <common>', '#include <lights_physical_pars_fragment>', '#include <lights_fragment_begin>', '#include <opaque_fragment>'];
  if (!need.every((k) => src.includes(k)) || !THREE.ShaderChunk.lights_physical_pars_fragment.includes('RE_Direct_Physical')) return; // not as three.js is laid out here: the paint is left as it was
  Object.assign(shader.uniforms, { uFlake, uFlakeLook });
  shader.fragmentShader = src.replace('#include <common>', `#include <common>
    uniform vec4 uFlake, uFlakeLook;
    #ifndef USE_NORMALMAP_OBJECTSPACE
      uniform mat3 normalMatrix;
    #endif
    vec3 fkGlint, fkAt, fkTint; float fkOn, fkPx, fkCell, fkFade; // set once for each dot of the picture, before the lights
    vec3 fkRand(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    // One layer of flakes, one to each cell s wide. p: the place on the car. n: the way the panel faces. h: the way a
    // flake must face to mirror the light to the eye. px: the width of a dot of the picture. A flake is a small round
    // spot with a soft edge, so it slides from dot to dot without flicker.
    float fkLayer(vec3 p, float s, vec3 n, vec3 h, float px) {
      vec3 q = p / s, c = floor(q); float r = .3 * s, cover = 1. - smoothstep(r - px * .5, r + px * .5, length(q - c - .5 - (fkRand(c) - .5) * .4) * s);
      if (cover <= 0.) return 0.;
      // Most lie nearly flat, a few lean a long way. The lean is turned with the car, so a flake keeps its own angle.
      vec3 k = fkRand(c + 19.19), lean = normalMatrix * ((k - .5) * (uFlakeLook.x * fract(k.x * 91.7 + k.y * 37.3))) * inversesqrt(dot(normalMatrix[0], normalMatrix[0])); lean -= n * dot(lean, n);
      return cover * smoothstep(.25, 1., pow(max(dot(normalize(n + lean), h), 0.), uFlakeLook.y)); // only a flake that faces squarely shows: no dusting of faint ones
    }`)
    // Every light that shines straight on the paint comes through here, with its shadow already taken off.
    .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
    void fkDirect(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
      RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      if (fkOn <= 0. || directLight.color.r + directLight.color.g + directLight.color.b <= 0.) return; // not paint, or in shadow
      vec3 h = normalize(directLight.direction + geometryViewDir);
      if (dot(geometryClearcoatNormal, h) < uFlake.w) return; // too far from where the paint shines for any flake to reach
      // Two layers, the finer fading into the coarser as the car gets smaller on screen, so nothing pops.
      float fk = mix(fkLayer(fkAt, fkCell, geometryClearcoatNormal, h, fkPx), fkLayer(fkAt + 3.7, fkCell * 2., geometryClearcoatNormal, h, fkPx), fkFade);
      fkGlint += directLight.color * fkTint * (min(fk * fkOn * 2.5, 1.) * uFlakeLook.z);
    }
    #undef RE_Direct
    #define RE_Direct fkDirect`)
    .replace('#include <lights_fragment_begin>', `{ fkGlint = vec3(0.); fkAt = ${at}; fkPx = sqrt(length(dFdx(fkAt)) * length(dFdy(fkAt))); fkOn = uFlake.x * (${mask});
      float lv = log2(max(uFlake.z * uFlake.y, 2.) * max(fkPx, 1e-5) / .01), l0 = floor(lv); fkCell = .01 * exp2(l0); fkFade = lv - l0;
      vec3 paint = ${tint}; fkTint = mix(paint / max(max(paint.r, max(paint.g, paint.b)), .05), vec3(1.), uFlakeLook.w); }
    #include <lights_fragment_begin>`)
    // Added last, on top of the finished paint, so a glint shows as well on bright paint as on dark. Paint and glint
    // together stop short of what it takes to throw a halo (light.js), so a glint stays a pin-point.
    .replace('#include <opaque_fragment>', `{ float fkRoom = ${(HALO.surface * 0.95).toFixed(3)} - max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); outgoingLight += fkGlint * clamp(fkRoom / max(max(fkGlint.r, max(fkGlint.g, fkGlint.b)), 1e-4), 0., 1.); }
#include <opaque_fragment>`);
}
