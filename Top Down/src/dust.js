// Dust in window light. On a track whose room has windows, the sun falls across the table in panes, and the dust
// floating in those panes catches it: slow specks in the air that go out when they drift into the shadow of a window
// bar, the wall or the leaves outside. They read a small picture of where the sun falls, made each frame from the
// track's own `shade`, so the specks always match the panes on the table. LIGHT.md says the same in plain words.
// Every speck has its own place in the air and nothing is random from frame to frame.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { roomOf } from './room.js';
import { LENS } from './lens.js';

export const DUST = {
  motes: 2400, // specks in the box of air that goes with the camera
  size: 3, // a speck's radius, in dots of the screen. It is soft, so it looks about half that
  bright: 1, // the brightest speck: 1 is white paper in full light. Most are far fainter. No more than 1: see LIGHT.md
  rare: 1, // higher: fewer bright specks among the faint ones
  low: 0.3, top: 26, // the dust lies between these heights above the ground where the camera is looking
  drift: 0.7, // how fast the air moves, in units a second
  slow: 6, fast: 28, racing: 0.4, // dust is a thing you see when all is still: the camera moving this fast (units a second) sees all of it, this fast only this share
  box: [200, 130], // the box of air: how wide (on a screen 16 wide and 9 high) and how deep
};
const AIR = 256;

const VS = `
attribute vec4 aSeed; uniform sampler2D tAir, tDepth; uniform mat4 uInv; uniform vec4 uAirBox; uniform vec3 uMin, uSize, uWind; uniform vec2 uLean, uPx; uniform float uTime, uDrift, uR, uBright, uRare, uFocus, uLens;
varying vec3 vAt; // where in the speck, across and up, from -1 to 1, and how bright it is
float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  // Where: fixed in the air and drifting with it, each a little its own way. The box goes with the camera, and a speck that leaves one side comes in at the other.
  vec3 own = vec3(h(aSeed.w * 3.1 + 1.), h(aSeed.w * 5.7 + 2.), h(aSeed.w * 7.3 + 3.)) - .5;
  vec3 q = aSeed.xyz * uSize + (uWind + own * vec3(1.6, .5, 1.6) * uDrift) * uTime;
  q.xz += vec2(sin(uTime * (.31 + own.x * .3) + aSeed.w * 40.), cos(uTime * (.27 + own.z * .3) + aSeed.w * 23.)) * .9;
  vec3 P = uMin + mod(q - uMin, uSize), e = (P - uMin) / uSize;
  float show = smoothstep(0., .08, e.x) * smoothstep(1., .92, e.x) * smoothstep(0., .08, e.z) * smoothstep(1., .92, e.z) * smoothstep(0., .08, e.y) * smoothstep(1., .7, e.y);
  vec4 mv = viewMatrix * vec4(P, 1.), clip = projectionMatrix * mv; vec2 ndc = clip.xy / clip.w;
  if (clip.w <= 0. || abs(ndc.x) > 1.1 || abs(ndc.y) > 1.1) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec4 s = uInv * vec4(ndc, texture2D(tDepth, ndc * .5 + .5).x * 2. - 1., 1.); show *= smoothstep(.2, 1.6, mv.z - s.z / s.w); // not behind things
  show *= texture2D(tAir, (P.xz - uLean * P.y - uAirBox.xy) * uAirBox.zw).r; // only where the sun comes through: followed down its ray to the table
  show *= smoothstep(16., 38., -mv.z); // not right in front of the lens
  // How bright: a few bright and most faint, each turning over slowly so that it glints.
  float glint = .35 + .65 * pow(max(.5 + .5 * sin(uTime * (.6 + 1.1 * h(aSeed.w * 9.7)) + aSeed.w * 97.), 1e-4), 3.), b = pow(max(h(aSeed.w * 13.1 + 4.), 1e-4), uRare);
  // Out of focus it swells and fades, as far from the cars as lens.js says is soft.
  float soft = uLens * smoothstep(${LENS.sharp.toFixed(3)}, ${LENS.full.toFixed(3)}, abs(1. + mv.z / uFocus)), r0 = uR * (.75 + .5 * h(aSeed.w * 17.3)), r = r0 * (1. + 2. * soft);
  vAt = vec3(position.xy, uBright * b * glint * show * (r0 * r0) / (r * r));
  gl_Position = vec4(clip.xy + position.xy * r * 2. / uPx * clip.w, clip.zw);
}`;
const FS = `
varying vec3 vAt; uniform vec3 uColor;
void main() { float a = exp(-dot(vAt.xy, vAt.xy) * 3.) - .05; if (a <= 0. || vAt.z < .004) discard; gl_FragColor = vec4(uColor * vAt.z * a, 0.); }`;

export class Dust {
  // look: the track's look. T: the track. noise, uTime, sun: as world-pass.js has them. Sets `has`: whether this track
  // has window light at all. Where it has none, nothing more is made and nothing is ever drawn.
  constructor(renderer, look, T, id, { noise, uTime, sun }) {
    this.on = true; this.has = false; this.tune = DUST; this.scale = 1; this.blur = 1; this.focus = null; // scale: dots drawn to a dot of the screen. blur: the Lens blur setting, 0 to 1. focus: the place the camera looks at
    this.by = typeof look.dust === 'number' ? look.dust : 1; // a look can ask for more or less with `dust`, or none with `dust: false`
    if (roomOf(id, look) !== 'window' || !look.shade || look.dust === false || !(this.by > 0)) return;
    this.uTime = uTime; const sy = Math.max(0.05, sun.y); this.lean = new THREE.Vector2(sun.x / sy, sun.z / sy);
    // The track's own shade, run on its own: 1 where the sun comes through the window, 0 in the shade of the wall and the bars.
    const area = new THREE.Vector4(), range = new THREE.Vector2(0, 2);
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uSunDir: { value: sun }, uNoise: { value: noise }, uTime, uArea: { value: area }, uRange: { value: range }, ...look.uniforms },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform vec3 uSunDir; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uArea; uniform vec2 uRange; ${look.head || ''}
        void main() { vec3 w = vec3(uArea.x + vUv.x * uArea.z, 0., uArea.y + vUv.y * uArea.w), c = vec3(1.); { ${look.shade} }
          gl_FragColor = vec4(clamp((dot(c, vec3(.2126, .7152, .0722)) - uRange.x) / (uRange.y - uRange.x), 0., 1.), 0., 0., 1.); }` }));
    // Once over the whole track, to learn how dark its shade is and how bright its panes. A track whose light is even has
    // no dust to show. Nor has one whose shade will not run on its own: its picture comes out black, which counts as even.
    const was = renderer.getRenderTarget(), all = new THREE.WebGLRenderTarget(64, 64, { depthBuffer: false }), px = new Uint8Array(64 * 64 * 4);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    try { area.set(x0 - 60, z0 - 60, x1 - x0 + 120, z1 - z0 + 120); renderer.setRenderTarget(all); this.quad.render(renderer); renderer.readRenderTargetPixels(all, 0, 0, 64, 64, px); } catch { /* no dust, then */ }
    renderer.setRenderTarget(was); all.dispose();
    const v = Array.from({ length: 64 * 64 }, (_, i) => px[i * 4] / 127.5).sort((a, b) => a - b), lo = v[82], hi = v[3072]; // the darkest fiftieth, and a quarter of the way down from the brightest
    this.range = [lo, hi]; if (!(hi - lo > 0.12)) { this.quad.dispose(); this.quad.material.dispose(); return; }
    range.set(lo, hi); this.area = area; this.has = true;
    this.air = new THREE.WebGLRenderTarget(AIR, AIR, { depthBuffer: false });
    const c = new THREE.Color(look.sun[0]), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; c.setRGB(l + (c.r - l) * 0.6, l + (c.g - l) * 0.6, l + (c.b - l) * 0.6); c.multiplyScalar(1 / Math.max(c.r, c.g, c.b)); // the sun's colour, a little paler
    const seeds = new Float32Array(DUST.motes * 4); let s = 12345; for (let i = 0; i < seeds.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; seeds[i] = s / 4294967296; } // the same specks every time
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4)); geo.instanceCount = DUST.motes;
    this.calm = 1; this.was = new THREE.Vector3(); this.then = uTime.value; this.px = new THREE.Vector2(1, 1); this.box = new THREE.Vector4();
    this.motes = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false, transparent: true,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // adds its light and leaves the mark of own light alone (light.js)
      uniforms: { tAir: { value: this.air.texture }, uAirBox: { value: this.box }, tDepth: { value: null }, uInv: { value: null }, uMin: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector3() },
        uWind: { value: new THREE.Vector3(0.8, 0.07, 0.35).multiplyScalar(DUST.drift) }, uLean: { value: this.lean }, uPx: { value: this.px }, uTime, uDrift: { value: DUST.drift }, uR: { value: DUST.size }, uBright: { value: DUST.bright }, uRare: { value: DUST.rare }, uFocus: { value: 100 }, uLens: { value: 1 }, uColor: { value: c } } }));
    this.motes.frustumCulled = false;
  }
  // depth: the picture of how far away everything is, from world-pass.js.
  attach(depth, camera) { if (this.has) { const u = this.motes.material.uniforms; u.tDepth.value = depth; u.uInv.value = camera.projectionMatrixInverse; } }
  setSize(w, h) { this.px?.set(w, h); }

  // Before the picture is put together: where the sun falls, for the box of air the camera is looking into.
  // Says whether there is dust to draw.
  bake(renderer, camera) {
    if (!this.has || !this.on) return false;
    // How fast the camera is going, in the game's own time. It eases, so the dust comes and goes gently.
    const dt = this.uTime.value - this.then, here = camera.position; this.then = this.uTime.value;
    if (dt > 1e-4) { const v = here.distanceTo(this.was) / dt, k = Math.min(1, Math.max(0, (v - DUST.slow) / (DUST.fast - DUST.slow))); this.calm += (1 - (1 - DUST.racing) * k * k * (3 - 2 * k) - this.calm) * (1 - Math.exp(-3 * Math.min(dt, 0.1))); } this.was.copy(here);
    // The middle of the box: where the camera looks, half way up the dust.
    const E = camera.matrixWorld.elements, cam = camera.position, floor = this.focus ? this.focus.y : 0, low = floor + DUST.low, top = floor + DUST.top, mid = (low + top) / 2;
    const fy = -E[9], t = Math.min(220, Math.max(30, fy < -0.05 ? (cam.y - mid) / -fy : 80)), ax = cam.x - E[8] * t, az = cam.z - E[10] * t;
    const wide = DUST.box[0] * Math.max(1, camera.aspect / (16 / 9)), deep = DUST.box[1], u = this.motes.material.uniforms; u.uSize.value.set(wide, top - low, deep); u.uMin.value.set(ax - wide / 2, low, az - deep * 0.68);
    u.uFocus.value = this.focus ? cam.distanceTo(this.focus) : t + (mid - floor) / Math.max(0.05, -fy); u.uLens.value = this.blur; u.uR.value = DUST.size * this.scale; u.uBright.value = DUST.bright * this.by * this.calm; u.uRare.value = DUST.rare;
    // The part of the table that box of air takes its light from: every corner of it, followed down the sun's rays.
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const y of [low, top]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const gx = u.uMin.value.x + a * wide - this.lean.x * y, gz = u.uMin.value.z + b * deep - this.lean.y * y; x0 = Math.min(x0, gx); x1 = Math.max(x1, gx); z0 = Math.min(z0, gz); z1 = Math.max(z1, gz); }
    this.area.set(x0 - 4, z0 - 4, x1 - x0 + 8, z1 - z0 + 8); this.box.set(this.area.x, this.area.y, 1 / this.area.z, 1 / this.area.w);
    renderer.setRenderTarget(this.air); this.quad.render(renderer); return true;
  }
  // After it: the specks, over the finished picture, into whatever is being drawn to.
  draw(renderer, camera) {
    const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(this.motes, camera); renderer.autoClear = auto;
  }
}
