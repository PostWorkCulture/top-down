import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import * as THREE from 'three';

// The lens: like a photo of a model, only what is as far away as the cars is in sharp focus. The middle of the
// picture, where the racing is, stays exactly as it was drawn; the ground towards the top and bottom edges, nearer
// or farther than that, softens a little. It works from how far away each thing is, not where it is on the screen,
// so a wall or a tree standing in the sharp part stays sharp all the way up. Your own car is always inside the sharp
// part: when the camera looks far ahead of it, the sharp part widens to take it in, and with it the road between the
// car and where it is heading. `by` (0 to 1) is the Lens blur setting. `car`: anything with x, y and z to keep sharp.
export const LENS = { sharp: 0.23, full: 0.52, most: 0.0058 }; // out of focus by this much (a share of the distance) and still sharp, fully soft, and the widest blur as a share of the picture's height
export class LensPass extends Pass {
  constructor(camera, depth, focus = new THREE.Vector3()) { // focus: the place the camera is looking at
    super(); this.camera = camera; this.focus = focus; this.car = null; this.by = 1; this.wide = 0; this.then = 0; this.at = new THREE.Vector3();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: null }, tDepth: { value: depth }, uInv: { value: camera.projectionMatrixInverse }, uFocus: { value: 1 }, uWide: { value: 0 }, uMost: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse, tDepth; uniform mat4 uInv; uniform float uFocus, uWide, uMost; uniform vec2 uRes;
        // How soft a place is, 0 to 1, from how far it is from the camera compared with the cars.
        float soft(vec2 u) { vec4 c = uInv * vec4(vec3(u, texture2D(tDepth, u).x) * 2. - 1., 1.); return smoothstep(${LENS.sharp.toFixed(3)} + uWide, ${LENS.full.toFixed(3)} + uWide, abs(1. + uFocus * c.w / c.z)); }
        void main() {
          vec4 mid = texture2D(tDiffuse, vUv); float s = soft(vUv);
          if (s * uMost < .6) { gl_FragColor = mid; return; } // less than a pixel: leave it alone
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; vec4 sum = mid; float n = 1.;
          for (int i = 0; i < 18; i++) {
            float r = sqrt((float(i) + .5) / 18.), a = turn + float(i) * 2.39996; vec2 u = vUv + vec2(cos(a), sin(a)) * r * s * uMost / uRes;
            float w = clamp(soft(u) * uMost - r * s * uMost + 1.5, 0., 1.); // a sharp thing next door keeps its edge: it only spreads as far as it is soft itself
            sum += texture2D(tDiffuse, u) * w; n += w;
          }
          gl_FragColor = sum / n;
        }`,
    }));
  }
  setSize(w, h) { this.quad.material.uniforms.uRes.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.quad.material.uniforms; u.tDiffuse.value = readBuffer.texture;
    const far = (p) => -this.at.set(p.x, p.y, p.z).applyMatrix4(this.camera.matrixWorldInverse).z, f = far(this.focus), now = performance.now(), dt = Math.min(0.1, (now - this.then) / 1000); this.then = now;
    const need = this.car ? Math.max(0, Math.abs(1 - f / Math.max(far(this.car), 1)) - LENS.sharp * 0.5) : 0; this.wide += (need - this.wide) * (1 - Math.exp(-(need > this.wide ? 10 : 2.5) * dt)); // widens quickly, narrows gently
    u.uFocus.value = f; u.uWide.value = this.wide; u.uMost.value = LENS.most * this.by * u.uRes.value.y;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}
