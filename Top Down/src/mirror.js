// Polished tables and wet ground mirror what stands on them: the cars, the kerbs, the bottle by the road.
//
// A surface says it is mirror-like by what it leaves in the picture's fourth channel, the one light.js uses for a
// thing's own light. Plain ground leaves 1 there. A mirror leaves less than nothing: -1 is the most of a mirror. From 0
// to 1 means nothing, because the soft edges of leaves leave that. world-pass.js then follows the mirrored line of
// sight across the finished picture, and where it goes behind something, that is what the ground shows. Only what is
// in the picture can be mirrored. The room overhead is not: a surface still gets that from the soft light every
// material has. LIGHT.md says the same.
import * as THREE from 'three';

const MOST = 0.6; // the strongest mirror there is: on dark ground, this share of its colour gives way to what it mirrors
const f = (n) => n.toFixed(3);
// Leaves the mark. Where the surface glows brightly, it keeps the mark of its own light instead: there is one channel for both.
const leave = (mark) => `{ float own = (gl_FragColor.a - 1.) * max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), mark = ${mark}; gl_FragColor.a = mix(gl_FragColor.a, -mark, (1. - smoothstep(.25, .6, own)) * smoothstep(0., .08, mark)); }`;

// Makes a see-through material (a puddle) a mirror where it covers the ground well, and gives it back. It is done in
// how the puddle is laid over the ground, so the material's own code stays as it is.
export const mirror = (material) => Object.assign(material, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquationAlpha: THREE.ReverseSubtractEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });

// For a solid material that works out its own roughness as it is drawn (surface() in stage-kit.js, the kit in
// shapes.js): the smoother, the more of a mirror, and nothing from a satin finish up. Level tops only. rough, up: what
// the shader calls its roughness and the upward part of its normal. coat: how much clear lacquer lies over it, 0 to 1.
export const SMOOTH = (rough, up, coat = 0) => `#ifdef OPAQUE
  ${leave(`min(1., .8 * smoothstep(.5, .1, ${rough}) + ${f(coat * 0.5)}) * smoothstep(.85, .95, ${up})`)}
#endif`;

// The search, drawn at half size. It is given `common` from world-pass.js: vUv, and vp(uv), where the thing drawn at
// a place in the picture is, seen from the camera. Each dot starts its line a little differently from its neighbours,
// sixteen ways in a four by four block, and world-pass.js then takes a block of that size together: thin things come
// out soft, not speckled. A mirror dot gives what it found times how surely, and 1 + how surely; any other dot gives 0.
const REACH = 38;
export const SEARCH = `uniform sampler2D tColor; uniform mat4 uProj, uView;
  void main() {
    float mark = -texture2D(tColor, vUv).a; if (mark < .01) { gl_FragColor = vec4(0.); return; }
    vec3 p = vp(vUv), up = normalize(vec3(uView[0].y, uView[1].y, uView[2].y)), r = reflect(normalize(p), up); // the ground is level
    vec2 at = mod(floor(gl_FragCoord.xy), 4.); float off = (mod((at.x * 4. + at.y) * 7., 16.) + .5) / 16., t = 0., was = 0.;
    for (int i = 0; i < 18; i++) { // steps grow as the line goes on: what is near is mirrored most exactly
      was = t; t = .12 + 1.5 * (pow(1.2, float(i) + off) - 1.); vec3 q = p + r * t; vec4 s = uProj * vec4(q, 1.); if (s.w <= 1e-4) break; vec2 u = s.xy / s.w * .5 + .5;
      if (!(u.x >= 0. && u.x <= 1. && u.y >= 0. && u.y <= 1.)) break;
      float gap = vp(u).z - q.z; // above 0: the line has gone behind what is drawn there
      if (gap > .03 && gap < (t - was) * 1.5 + 1.) { // not far behind: that would be under a bridge, not in it
        float a = was, b = t; for (int k = 0; k < 4; k++) { float m = (a + b) * .5; vec3 h = p + r * m; vec4 e = uProj * vec4(h, 1.); if (vp(e.xy / e.w * .5 + .5).z > h.z) b = m; else a = m; } // close in on where
        vec3 h = p + r * b; vec4 e = uProj * vec4(h, 1.); u = e.xy / e.w * .5 + .5; vec2 edge = smoothstep(0., .05, u) * smoothstep(0., .05, 1. - u);
        float sure = edge.x * edge.y * (1. - smoothstep(${f(REACH * 0.6)}, ${f(REACH)}, b)); // fades out far away and at the edge of the picture
        vec3 seen = textureLod(tColor, u, min(3., 1. + (1. - mark) + b * .03)).rgb; // softer the less of a mirror it is and the farther away the thing is
        if (!(seen.r + seen.g + seen.b < 1e6)) { seen = vec3(0.); sure = 0.; } // not a number: mirror nothing
        gl_FragColor = vec4(seen * sure, 1. + sure); return;
      }
    }
    gl_FragColor = vec4(0., 0., 0., 1.);
  }`;

// For the last step of world-pass.js. uRes: the size of the search's picture. c: the colour so far. px: the scene's dot.
export const MIRROR_HEAD = `uniform sampler2D tMirror; uniform float uMirror;
  vec4 mirrored() {
    vec2 g = vUv * uRes, from = floor(g) - 1.5, part = fract(g); vec4 sum = vec4(0.); float n = 0.; // a block four dots wide, wherever this dot lies among them: five across, the two at the ends in part
    for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) {
      vec4 m = texture2D(tMirror, (from + vec2(x, y)) / uRes); float w = (x == 0 ? 1. - part.x : x == 4 ? part.x : 1.) * (y == 0 ? 1. - part.y : y == 4 ? part.y : 1.);
      if (m.a > .5) { sum += vec4(m.rgb, m.a - 1.) * w; n += w; } }
    return n > 0. ? vec4(sum.rgb / max(sum.a, 1e-4), sum.a / n) : vec4(0.);
  }`;
// A pale surface shows less of it than a dark one: its own colour drowns it out.
export const MIRROR = `if (uMirror > .5 && px.a < -.01) { vec4 seen = mirrored(); c = mix(c, seen.rgb, seen.a * min(1., -px.a) * ${f(MOST)} / (1. + 1.8 * dot(c, vec3(.2126, .7152, .0722)))); }`;
