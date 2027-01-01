// The rulebook for light: how strongly things glow, how bright a track should come out, and how a thing's own light
// is kept apart from the light that falls on it. LIGHT.md says the same in plain words. `npm run measure` checks it.
import * as THREE from 'three';

// How strongly a thing glows: `e` on a kit shape, emissiveIntensity on a material, or the strength of an unlit colour
// (see lit below). Pick the name that fits, never a number of your own, so the same kind of light is the same strength
// on every track. 1 is about as bright as white paper in full light.
export const GLOW = {
  inner: 0.15, // not a light at all: wax, foam, jelly, frosted glass, a drink. Keeps its colour in the shade
  indicator: 0.4, // softly lit from inside: a button, a dial, a glowing liquid, lit plastic
  sign: 0.9, // bright, with no halo: arrows, lettering, a screen, a paper lampshade
  lamp: 1.6, // bright enough for a halo: neon, fairy lights, lanterns, lava, a bulb behind glass
  flame: 2.6, // the brightest steady thing in a scene: a candle flame, a bare bulb, a spot lamp
  flash: 4, // for a moment only: an explosion, a lamp that has just been hit
};

// What `npm run measure` holds a track to. BRIGHT: the average brightness of the picture round a lap (0 to 255), by
// the `mood` in the track's look: 'sun' (daylight, the usual), 'lamp' (a dark room lit by lamps) or 'night'.
// GLARE: [how bright counts as glare: brighter than anything in GLOW, measured before the camera's exposure, the
// most of any one frame, in %, that may be that bright]. It is what catches a sign or a lamp that is far too bright.
// BURNT: the most of any one frame, in %, that may be burnt out: gone to white or a flat pale colour, with two or
// more of red, green and blue at full strength, so colour and detail are lost.
export const BRIGHT = { sun: [110, 150], lamp: [85, 120], night: [70, 100] }, GLARE = [GLOW.flash, 0.3], BURNT = 0.3;

// A thing's own light. The world is drawn into a picture whose fourth number (alpha) is 1 for a plain surface. A
// surface that glows writes more: 1 + the share of its brightness that is its own light. world-pass.js reads that, so
// the room's lamps and shadows fall on surfaces and never brighten a sign or a flame a second time. See-through
// things drawn over the top carry it along by themselves; ones that add their light must use ADDS, below. Anything
// else that reads alpha as cover, like the car pictures in the menus, must clamp it to 1 first.
// It is also where the ceiling is kept: however a glow was set, anything over `flame` is eased down and nothing ever
// gets past `flash`. The colour keeps its hue.
// The same ceiling holds for all a surface sends out, its glow and the light it throws back together. That is what
// keeps a glint in hand: the sun mirrored in polished brass or chrome still reads as a glint and still has its halo,
// but it is never brighter than a flash.
const max3 = (v) => `max(${v}.r, max(${v}.g, ${v}.b))`, f = (n) => n.toFixed(3);
const ease = (v) => `${f(GLOW.flame)} + ${f(GLOW.flash - GLOW.flame)} * (1. - exp((${f(GLOW.flame)} - ${v}) / ${f(GLOW.flash - GLOW.flame)}))`;
export const OWN_LIGHT = `
#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) || defined( TOON )
  { float ownMax = ${max3('totalEmissiveRadiance')};
    if (ownMax > ${f(GLOW.flame)}) { float eased = ${ease('ownMax')}; gl_FragColor.rgb -= totalEmissiveRadiance * (1. - eased / ownMax); ownMax = eased; }
    #ifdef OPAQUE
    gl_FragColor.a = 1. + clamp(ownMax / max(${max3('gl_FragColor')}, 1e-4), 0., 1.);
    #endif
    float allMax = ${max3('gl_FragColor')};
    if (allMax > ${f(GLOW.flame)}) gl_FragColor.rgb *= (${ease('allMax')}) / allMax;
  }
#else
  { float ownMax = ${max3('gl_FragColor')}; // unlit: whatever is brighter than white paper is light
    if (ownMax > ${f(GLOW.flame)}) { float eased = ${ease('ownMax')}; gl_FragColor.rgb *= eased / ownMax; ownMax = eased; }
    #ifdef OPAQUE
    gl_FragColor.a = 1. + clamp((ownMax - 1.) / ${f(GLOW.lamp - 1)}, 0., 1.); // by 'lamp' strength it is all light
    #endif
  }
#endif`;
// For a see-through thing that adds its light to what is behind it (a halo, a beam, sparkle): write `...ADDS` in the
// material in place of `blending: THREE.AdditiveBlending`. It looks the same and leaves the mark of own light alone.
// The plain one adds to the mark too, and its whole square then shows as a pale patch wherever the room is shaded.
export const ADDS = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
// Call once, before anything is drawn. Every material three.js builds picks it up.
export function ownLight() { if (!THREE.ShaderChunk.opaque_fragment.includes(OWN_LIGHT)) THREE.ShaderChunk.opaque_fragment += OWN_LIGHT; }

// An unlit colour at a strength from GLOW, for a MeshBasicMaterial or setRGB: the strongest of red, green and blue
// becomes that strength, and the colour keeps its hue. c: a hex number or [r, g, b].
export function lit(c, strength, out = new THREE.Color()) {
  if (Array.isArray(c)) out.setRGB(...c); else out.set(c);
  return out.multiplyScalar(strength / Math.max(out.r, out.g, out.b, 1e-4));
}

// The soft halo round bright things (bloom). Only light spreads: a thing's own light starts to between `sign` and
// `lamp`, so a sign has no halo and a lamp has one, while a lit surface has to be far brighter, so white paint in
// the sun stays crisp and only the sun glinting off metal gets there. Nothing spreads as if it were stronger than
// `cap`, which stops one tiny glint from throwing a halo the size of a car.
// The halo is worked out on a picture `lines` tall however big the game is drawn, so it is the same width on every
// screen and at every detail setting, and costs the same.
export const HALO = { strength: 0.15, radius: 0.45, own: 1.1, surface: 2.3, cap: 4.5, lines: 1080 };
export function halo(bloom) {
  Object.assign(bloom, { strength: HALO.strength, radius: HALO.radius, threshold: HALO.surface });
  const m = bloom.materialHighPassFilter; m.uniforms.uOwn = { value: HALO.own }; m.uniforms.uCap = { value: HALO.cap }; m.uniforms.uStep = { value: new THREE.Vector2() };
  const setSize = bloom.setSize; bloom.setSize = (w, h) => { const by = Math.min(1, HALO.lines / h), W = Math.round(w * by), H = Math.round(h * by); setSize.call(bloom, W, H); m.uniforms.uStep.value.set(0.5 / W, 0.5 / H); };
  // v: how bright the place is. own: how much of that is its own light. Each part spreads once it passes its own mark.
  // Four readings a quarter of a step apart: the same as one when the game is drawn at the halo's size, and nothing
  // small and bright is skipped over when it is drawn bigger.
  m.fragmentShader = `uniform sampler2D tDiffuse; uniform float luminosityThreshold, uOwn, uCap; uniform vec2 uStep; varying vec2 vUv;
    float past(float mark, float x) { return x * smoothstep(mark, mark * 1.6, x); }
    void main() {
      vec4 t = (clamp(texture2D(tDiffuse, vUv + uStep), 0., 65504.) + clamp(texture2D(tDiffuse, vUv - uStep), 0., 65504.) + clamp(texture2D(tDiffuse, vUv + uStep * vec2(1., -1.)), 0., 65504.) + clamp(texture2D(tDiffuse, vUv + uStep * vec2(-1., 1.)), 0., 65504.)) * .25;
      if (!(t.r + t.g + t.b < 1e6)) t = vec4(0.);
      float v = max(t.r, max(t.g, t.b)), own = v * clamp(t.a, 0., 1.);
      float k = (past(uOwn, own) + past(luminosityThreshold, v - own)) / max(v, 1e-4);
      gl_FragColor = vec4(t.rgb * min(1., uCap / max(v, 1e-4)) * k, k);
    }`;
  m.needsUpdate = true;
}
