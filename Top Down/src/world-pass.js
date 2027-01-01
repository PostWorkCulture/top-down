import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { CALM, CALM_HEAD } from './calm.js';
import { MIRROR, MIRROR_HEAD, SEARCH } from './mirror.js';
import { FILM_HEAD } from './final.js';

// A surface with no direction of its own (the hair-thin end of a kerb rail has some) used to come out as "not a number".
// One such dot spoils a whole square of the picture once calm.js reads the small copies: a black square on the ground.
// Such a surface now faces the camera. The three checks further on (here, in calm.js and in mirror.js) are a second line.
THREE.ShaderChunk.normal_fragment_begin = THREE.ShaderChunk.normal_fragment_begin.replace('vec3 normal = normalize( vNormal );', 'vec3 normal = dot( vNormal, vNormal ) > 1e-12 ? normalize( vNormal ) : vec3( 0.0, 0.0, 1.0 );');

// Soft shade drifting across the ground. A map can bring its own: code that dims
// `c` using the world position `w`, the time and the direction of the sun, and
// anything else it needs in `head` (GLSL) and `uniforms`.
const CLOUDS = `float cl = texture2D(uNoise, w.xz * .0021 + uTime * vec2(.0024, .0011)).r * .7 + texture2D(uNoise, w.xz * .0063 + uTime * vec2(.003, .001)).r * .3;
          c *= mix(vec3(1.), vec3(.56,.63,.76), smoothstep(.54, .66, cl) * .75);`;

// Draws the scene, then adds contact shading and the room's light (drifting cloud shade, if the map brings none) using
// the depth buffer. Light falls on surfaces only: what glows by itself is kept apart, see light.js.
export class WorldPass extends Pass {
  constructor(scene, camera, { samples, noise, uTime, sun, shade = CLOUDS, dry = false, head = '', extra = {}, dust = null, sky = null }) {
    super();
    this.scene = scene; this.camera = camera; this.ao = true; this.mirror = true; this.needsSwap = true; this.sky = sky?.haze ? sky : null; this.dust = dust?.has ? dust : null; // dust in window light (dust.js), on the tracks that have it
    const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthTexture: depth, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); // the small copies are for calm.js
    this.rtAO = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.rtMirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); // what polished and wet ground shows, at half size (mirror.js)
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const common = `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uInv;
      vec3 vp(vec2 u){ vec4 c = uInv * vec4(vec3(u, texture2D(tDepth, u).x) * 2. - 1., 1.); return c.xyz / c.w; }`;
    this.uInv = { value: camera.projectionMatrixInverse }; this.uRes = { value: new THREE.Vector2() };
    this.aoQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: { tDepth: { value: depth }, uInv: this.uInv, uRes: this.uRes, uScale: { value: 1 } },
      fragmentShader: `${common} uniform vec2 uRes; uniform float uScale;
        void main(){
          vec2 e = 1. / uRes; vec3 p = vp(vUv);
          vec3 r = vp(vUv + vec2(e.x,0.)) - p, l = p - vp(vUv - vec2(e.x,0.)), u = vp(vUv + vec2(0.,e.y)) - p, d = p - vp(vUv - vec2(0.,e.y));
          vec3 cx = cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d); vec3 n = dot(cx, cx) > 1e-10 ? normalize(cx) : vec3(0., 0., 1.);
          float rot = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) * 6.2832, tight = 0., wide = 0.;
          for (int i = 0; i < 14; i++) {
            float t = (float(i) + .5) / 14., a = rot + float(i) * 2.39996;
            bool w = (i / 2) * 2 == i; float R = w ? 3.4 : 1.1;
            vec2 o = vec2(cos(a), sin(a)) * sqrt(t) * R * uScale / -p.z;
            vec3 v = vp(vUv + o * vec2(uRes.y / uRes.x, 1.)) - p; float q = dot(v, v);
            float h = max(0., dot(v, n) - .04) / (sqrt(q) + .05) * max(0., 1. - q / (R * R));
            if (w) wide += h; else tight += h;
          }
          gl_FragColor = vec4(clamp(1. - tight / 7. * 1.7, 0., 1.) * clamp(1. - wide / 7. * 1.35, 0., 1.), 0., 0., 1.);
        }`,
    }));
    this.mirrorQuad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: common + SEARCH,
      uniforms: { tColor: { value: this.rt.texture }, tDepth: { value: depth }, uInv: this.uInv, uProj: { value: camera.projectionMatrix }, uView: { value: camera.matrixWorld } } }));
    // last: this is the last step as well, and finishes the picture itself (final.js). It is, on the lower detail levels.
    const mix = (last) => new FullScreenQuad(new THREE.ShaderMaterial({ toneMapped: false,
      depthTest: false, depthWrite: false, vertexShader: vs,
      uniforms: this.mixUniforms ||= { toneMappingExposure: { value: 1 }, tColor: { value: this.rt.texture }, tAO: { value: this.rtAO.texture }, tDepth: { value: depth }, uInv: this.uInv, uView: { value: camera.matrixWorld }, uCam: { value: camera.position }, tMirror: { value: this.rtMirror.texture }, uMirror: { value: 1 }, uRes: this.uRes, uNoise: { value: noise }, uTime, uAO: { value: 1 }, uSunDir: { value: sun }, uHaze: { value: new THREE.Vector3(1, 2, 0) }, uFar: { value: this.sky?.haze.color || new THREE.Color() }, ...extra },
      defines: { ...(dry && { DRY: 1 }), ...(last && { LAST: 1 }) },
      fragmentShader: `${common} ${last ? FILM_HEAD : ''} uniform vec3 uSunDir, uHaze, uFar; uniform sampler2D tColor, tAO, uNoise; uniform mat4 uView; uniform vec3 uCam; uniform vec2 uRes; uniform float uTime, uAO; ${CALM_HEAD} ${MIRROR_HEAD} ${head}
        void main(){
          vec4 px = texture2D(tColor, vUv); vec3 c = px.rgb, p = vp(vUv); float ao = 1.;
          if (!(c.r + c.g + c.b < 1e6)) c = vec3(0.); // not a number: it would spread through the lens and the glow
          ${MIRROR} // polished and wet ground shows what stands on it (mirror.js)
          vec3 open = c; if (uAO > .5) { ao = 0.; float ws = 0.;
            for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec2 q = vUv + (vec2(x, y) - 1.5) / uRes; float w = 1. / (.04 + abs(vp(q).z - p.z)); ao += texture2D(tAO, q).r * w; ws += w; }
            ao /= ws; }
          vec3 w = (uView * vec4(p, 1.)).xyz;
          vec3 ray = w - uCam; float away = length(ray), air = step(.99999, texture2D(tDepth, vUv).x) * smoothstep(-.34, -.2, ray.y / max(away, 1e-4)); // air: looking past everything into the sky (sky.js), where no shade falls
          #ifndef DRY
          if (w.y < 0.) { ao = mix(ao, 1., smoothstep(0., -.8, w.y)); if (ray.y < -1e-4 && uCam.y > 0.) w = uCam - ray * uCam.y / ray.y; }
          #endif
          // Occluded areas keep a little warm bounce instead of going grey
          c *= mix(vec3(.16,.15,.2), vec3(1.), ao);
          ${CALM}
          // The room's lamps and shadows fall on surfaces. A thing's own light (light.js) is taken out first and put back after,
          // so no lamp brightens a sign or a flame a second time. Nor does a lamp light its own glass: on a thing that glows, the
          // room can cast shade but adds no light. The share of own light goes on to the glow pass.
          float ownShare = clamp(px.a - 1., 0., 1.); vec3 ownGlow = c * ownShare, unlit = c - ownGlow; c = unlit;
          { ${shade} }
          c = mix(mix(c, min(c, unlit), ownShare) + ownGlow, open, air); c = mix(c, uFar, uHaze.z * smoothstep(uHaze.x, uHaze.y, away) * (1. - air)); // and far country fades into it
          #ifdef LAST
          gl_FragColor = vec4(grade(film(c), vUv), 1.);
          #else
          gl_FragColor = vec4(c, max(ownGlow.r, max(ownGlow.g, ownGlow.b)) / max(max(c.r, max(c.g, c.b)), 1e-4));
          #endif
        }`,
    })); this.mixQuad = mix(false); this.lastQuad = mix(true);
    this.dust?.attach(depth, camera);
  }
  get steps() { return [this.aoQuad.material, this.mirrorQuad.material, this.mixQuad.material]; }
  set samples(n) { if (this.rt.samples !== n) { this.rt.samples = n; this.rt.dispose(); } }
  setSize(w, h) {
    this.rt.setSize(w, h); const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1);
    this.rtAO.setSize(a, b); this.rtMirror.setSize(a, b); this.uRes.value.set(a, b); this.dust?.setSize(w, h);
  }
  render(renderer, writeBuffer) {
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, this.camera);
    if (this.ao) {
      this.aoQuad.material.uniforms.uScale.value = 0.5 / Math.tan((this.camera.fov * Math.PI) / 360);
      renderer.setRenderTarget(this.rtAO); this.aoQuad.render(renderer);
    }
    if (this.mirror) { renderer.setRenderTarget(this.rtMirror); this.mirrorQuad.render(renderer); }
    if (this.sky) { const { from, to, most } = this.sky.haze; this.mixUniforms.uHaze.value.set(from, to, most * this.sky.amount); }
    const dusty = this.dust?.bake(renderer, this.camera);
    this.mixUniforms.uAO.value = this.ao ? 1 : 0; this.mixUniforms.uMirror.value = this.mirror ? 1 : 0; this.mixUniforms.toneMappingExposure.value = renderer.toneMappingExposure;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); (this.renderToScreen ? this.lastQuad : this.mixQuad).render(renderer);
    if (dusty) this.dust.draw(renderer, this.camera); // the specks go on last, over the finished picture
  }
}
