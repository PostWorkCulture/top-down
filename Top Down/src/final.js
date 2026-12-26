// The last step of the picture: the lens (lens.js), the halo round lamps (light.js), the film look and a touch of
// colour, all in one go. They used to be five steps, each reading the whole picture and writing it out again, which
// was a third of all the work on a phone. The result is the same.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { LENS_HEAD } from './lens.js';

// Film tones, then a little more colour and contrast, and darker corners. world-pass.js uses these too, to finish the
// picture itself where there is neither lens nor halo.
export const FILM_HEAD = `\n#include <tonemapping_pars_fragment>
  vec3 film(vec3 c) { return sRGBTransferOETF(vec4(ACESFilmicToneMapping(c), 1.)).rgb; }
  vec3 grade(vec3 c, vec2 u) { vec2 d = u - .5; float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, 1.13); c = mix(c, c*c*(3.-2.*c), .22); return c * (1. - dot(d, d)*.42); }`;

// The halo as a picture of its own, for the last step to add. (three.js's own version ends by drawing it over the
// whole picture, a step of its own.)
export class Halo extends UnrealBloomPass {
  render(renderer, writeBuffer, readBuffer) {
    const q = this._fsQuad, auto = renderer.autoClear, X = UnrealBloomPass.BlurDirectionX, Y = UnrealBloomPass.BlurDirectionY; renderer.autoClear = false;
    const step = (material, to) => { q.material = material; renderer.setRenderTarget(to); q.render(renderer); };
    this.highPassUniforms.tDiffuse.value = readBuffer.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; step(this.materialHighPassFilter, this.renderTargetBright);
    let from = this.renderTargetBright; this.separableBlurMaterials.forEach((m, i) => { const u = m.uniforms, a = this.renderTargetsHorizontal[i], b = this.renderTargetsVertical[i]; u.colorTexture.value = from.texture; u.direction.value = X; step(m, a); u.colorTexture.value = a.texture; u.direction.value = Y; step(m, b); from = b; });
    const u = this.compositeMaterial.uniforms; u.bloomStrength.value = this.strength; u.bloomRadius.value = this.radius; u.bloomTintColors.value = this.bloomTintColors; step(this.compositeMaterial, this.renderTargetsHorizontal[0]);
    renderer.autoClear = auto;
  }
  get texture() { return this.renderTargetsHorizontal[0].texture; }
  get steps() { return [this.materialHighPassFilter, ...this.separableBlurMaterials, this.compositeMaterial]; }
}

export class FinalPass extends Pass {
  constructor(lens, halo) {
    super(); this.lens = lens; this.halo = halo; this.needsSwap = false;
    this.uniforms = { tDiffuse: { value: null }, tHalo: { value: halo.texture }, uHalo: { value: 1 }, uBoost: { value: 0 }, uSharp: { value: 0 }, uDot: { value: new THREE.Vector2() }, toneMappingExposure: { value: 1 }, ...lens.uniforms };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: this.uniforms,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse, tHalo; uniform float uHalo, uBoost, uSharp; uniform vec2 uDot; ${FILM_HEAD} ${LENS_HEAD}
        vec3 pic(vec2 u) {
          vec3 c = lens(u);
          if (uSharp > 0.) { // drawn smaller than the screen: crisper edges, never brighter or darker than what is next to them
            vec3 n = texture2D(tDiffuse, u + vec2(0., uDot.y)).rgb, s = texture2D(tDiffuse, u - vec2(0., uDot.y)).rgb, e = texture2D(tDiffuse, u + vec2(uDot.x, 0.)).rgb, w = texture2D(tDiffuse, u - vec2(uDot.x, 0.)).rgb, lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
            c = clamp(c + (c - (n + s + e + w) * .25) * uSharp, lo, hi);
          }
          if (uHalo > .5) c += texture2D(tHalo, u).rgb;
          return film(c);
        }
        void main() {
          vec3 c; vec2 d = vUv - .5; float r = dot(d, d) * uBoost * .014;
          if (uBoost > .002) c = vec3(pic(vUv - d * r).r, pic(vUv).g, pic(vUv + d * r).b); else c = pic(vUv); // a boost pulls the colours apart at the edges
          gl_FragColor = vec4(grade(c, vUv), 1.);
        }` }));
  }
  setSize(w, h) { this.uniforms.uDot.value.set(1 / w, 1 / h); this.lens.setSize(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.uniforms; u.tDiffuse.value = readBuffer.texture; u.uHalo.value = this.halo.enabled ? 1 : 0; u.toneMappingExposure.value = renderer.toneMappingExposure; this.lens.update();
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}
