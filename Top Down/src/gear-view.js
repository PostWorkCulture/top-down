// Draws what gear.js looks after: pickups, fast ground, rockets and shields.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLOR } from './ui/icons.js';
import { GEAR } from './gear.js';
import { ADDS } from './light.js';

const TILT = -0.8; // leans the signs back so they face the camera
const flat = 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';

// A shape cut out of a flat outline, about 2 across
const QUERY = 'M-5.8-4.1C-5.8-8-3.1-10.4.3-10.4 3.800-10.4 6.300-8.100 6.300-5 6.300-2.500 4.900-1.200 3.500-.1 2.400.8 2.100 1.400 2.100 2.900H-2C-2 .200-1.300-1.200.300-2.500 1.500-3.500 2.100-4 2.100-5 2.100-6 1.300-6.700.200-6.700-1-6.700-1.700-5.800-1.700-4.100ZM2.500 7.100A2.500 2.500 0 1 1-2.500 7.100A2.500 2.500 0 1 1 2.500 7.100Z';
function cut(d, depth, bevel, size = 0.108) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`);
  return flip(new THREE.ExtrudeGeometry(paths.flatMap((q) => SVGLoader.createShapes(q)), { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -depth / 2).scale(size, -size, size));
}
// Turning the outline upside down flips its triangles, so put them back.
function flip(g) { const p = g.attributes, n = p.position.count; for (const k of ['position', 'normal', 'uv']) { const a = p[k], s = a.itemSize; for (let i = 0; i < n; i += 3) for (let j = 0; j < s; j++) { const x = a.array[(i + 1) * s + j]; a.array[(i + 1) * s + j] = a.array[(i + 2) * s + j]; a.array[(i + 2) * s + j] = x; } } g.computeVertexNormals(); return g; }

// Fast ground: grooves raked across the road from side to side, bent forwards in the middle so they point the way. It has no paint and no colour of its own: it only makes the
// road under it lighter on the ridges and darker in the grooves, so it is always made of whatever that track is. Ride on to it and a warm glow runs on ahead through the grooves
const PITCH = 3.4, RAKE = 'attribute vec3 way; varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vW = way; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';
export function raked(T, at, lat, L, wide, uniforms, sun = [-0.77, -0.64]) {
  const pos = [], uv = [], way = [], idx = [], across = 9, N = L * 2, H = wide(at), long = (N * T.step).toFixed(1);
  for (let k = 0; k <= N; k++) for (let q = 0; q < across; q++) {
    const s = (2 * q) / (across - 1) - 1, i = T.next(at, k - L), w = wide(i), l = lat + s * w, x = T.x[i] + T.nx[i] * l, z = T.z[i] + T.nz[i] * l, y = T.wild[i] ? T.lay(x, z) : T.high(i, l);
    pos.push(x, (y > -Infinity ? y : T.y[i]) + (T.surf[i] === 'tarmac' ? 0.06 : 0.13), z); uv.push(k * T.step, s * w); way.push(T.tx[i] * sun[0] + T.tz[i] * sun[1], T.nx[i] * sun[0] + T.nz[i] * sun[1], w);
  }
  for (let k = 0; k < N; k++) for (let q = 0; q < across - 1; q++) { const a = k * across + q, b = a + across; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3)); g.setIndex(idx);
  // ridge: 0 in a groove, 1 on top. lit: which side of it faces the light. on: 1, and nothing at the ends and along the sides, a little ragged
  const shape = `uniform float uTime, uFront; varying vec2 vU; varying vec3 vW;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    void main(){
      float x = vU.x, a = abs(vU.y), bent = sqrt(a * a + .5), rough = n(vU * vec2(.8, 1.1)) - .5, s = x + bent * .6 + rough * .35, k = fract(s / ${PITCH.toFixed(1)}), first = s - ${(H * 0.6).toFixed(2)};
      float on = smoothstep(0., 1.8, vW.z - a + rough * 1.6) * smoothstep(-1.2, 1., first) * smoothstep(-.2, 1.2, ${long} + .3 - s);
      float ridge = smoothstep(.0, .3, k) * smoothstep(1., .55, k), slope = smoothstep(.0, .12, k) * smoothstep(.36, .2, k) - smoothstep(.5, .66, k) * smoothstep(1., .84, k), lit = slope * -dot(normalize(vW.xy), normalize(vec2(1., .6 * sign(vU.y))));`;
  const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -40, uniforms, vertexShader: RAKE }, group = new THREE.Group();
  // What is there already, times twice this: 0.5 leaves it as it is. The mark of own light (light.js) is left alone, or the whole square shows wherever the room is shaded
  const rake = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fragmentShader: `${shape}
      float worn = .75 + .5 * n(vU * vec2(.3, 2.6)), v = .5 + on * worn * ((ridge - .52) * .36 + lit * .26); gl_FragColor = vec4(vec3(clamp(v, .16, .88)), 1.); }` }));
  const glow = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, ...ADDS, fragmentShader: `${shape}
      float near = uFront - x, wave = near > 0. ? exp(-near * .15) * smoothstep(0., 2.5, near) : 0.; gl_FragColor = vec4(vec3(1.15, .42, .09) * wave * (ridge * .8 + .1) * on, 1.); }` }));
  rake.renderOrder = 2.4; glow.renderOrder = 2.45; glow.visible = false; group.add(rake, glow); return { group, glow };
}

// A strip along the road with chevrons running up it: the pads in layouts-view.js.
// L: half its length, H: half its width
export function strip(T, at, lat, L, H, uniforms, color = 'vec3(1.5,.42,.03)') {
  const pos = [], uv = [], idx = [], N = Math.round(L * 2);
  for (let k = 0; k <= N; k++) for (const s of [-1, 1]) { const i = T.next(at, k - (N >> 1)), l = lat + s * H, x = T.x[i] + T.nx[i] * l, z = T.z[i] + T.nz[i] * l; const y = T.wild[i] ? T.lay(x, z) : T.high(i, l); pos.push(x, (y > -Infinity ? y : T.y[i]) + 0.07, z); uv.push(k / N, s * 0.5 + 0.5); }
  for (let k = 0; k < N; k++) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    uniforms, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uTime, uHit; varying vec2 vU; void main(){
      float x = vU.x * ${(L * 2).toFixed(1)}, y = (vU.y - .5) * ${(H * 2).toFixed(1)}, side = ${H.toFixed(2)} - abs(y), end = min(x, ${(L * 2).toFixed(1)} - x), edge = min(side, end); if (edge < .02) discard;
      float s = x + abs(y) * .95 - .6, k = fract(s / 2.7), w = fwidth(s / 2.7), arrow = smoothstep(.0, w * 1.5, k - .16) * smoothstep(.0, w * 1.5, .66 - k) * smoothstep(.34, .46, side) * smoothstep(.12, .3, end);
      float run = pow(.5 + .5 * cos((floor(s / 2.7) * .3 - uTime * 1.5) * 6.2832), 3.);
      vec3 c = mix(vec3(.012,.014,.04), ${color} * (.75 + run * 1.5 + uHit * 2.5), arrow); c = mix(c, vec3(1.,.95,.85), smoothstep(.2, .16, edge));
      gl_FragColor = vec4(c, .94); }`,
  })); m.renderOrder = 2.4; return m;
}

export class GearView {
  constructor(gear, uniforms) {
    this.gear = gear; this.root = new THREE.Group(); this.t = 0; const { T } = gear;
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.3, envMapIntensity: 0.7, ...o });
    const ink = std({ color: 0x151a3a, roughness: 0.45 }), white = std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.42 });
    const disc = new THREE.CylinderGeometry(1.5, 1.5, 0.4, 40).rotateX(Math.PI / 2), glow = new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2);
    const paint = (hex, k = 0.5) => std({ color: hex, emissive: hex, emissiveIntensity: k }), red = paint(COLOR.rocket);
    // Every pickup is the same coin: a question mark, and a rim in the colours of the five powers.
    const rim = [COLOR.turbo, COLOR.rocket, COLOR.oil, COLOR.shock, COLOR.shield].map((h, k) => [new THREE.TorusGeometry(1.62, 0.27, 12, 14, Math.PI * 0.4 - 0.05).rotateZ(k * Math.PI * 0.4 + Math.PI / 2), paint(h, 0.25)]);
    const parts = [[disc, ink], ...rim, [cut(QUERY, 2.4, 0.4).translate(0, 0, 0.2), std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.28 })]];

    this.boxes = gear.boxes.map((b) => {
      const at = new THREE.Group(), coin = new THREE.Group();
      for (const [g, m] of parts) { const q = new THREE.Mesh(g, m); q.castShadow = true; coin.add(q); }
      const ring = new THREE.Mesh(glow, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, ...ADDS, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
        uniforms: { uTime: uniforms.uTime, uC: { value: new THREE.Color(0xaab4d8) }, uPop: { value: 0 }, uOn: { value: 1 } }, vertexShader: flat,
        // A dashed ring that turns slowly. When taken, it bursts outwards.
        fragmentShader: `uniform float uTime, uPop, uOn; uniform vec3 uC; varying vec2 vU; void main(){
          float d = length(vU), a = atan(vU.y, vU.x), r = .58 + .4 * uPop, w = .055 * (1. + uPop);
          float band = smoothstep(w, w * .55, abs(d - r)), dash = mix(smoothstep(.1, .22, abs(fract(a / 6.2832 * 6. + uTime * .22) - .5)), 1., uPop);
          float pool = smoothstep(.62, 0., d) * .34 * (1. - uPop);
          gl_FragColor = vec4(uC * uC * (band * dash * 2.1 + pool) * uOn * (1. - uPop * uPop), 1.); }`,
      }));
      ring.position.y = 0.09; ring.renderOrder = 3; at.rotation.order = 'YZX'; at.rotation.set(-Math.atan(T.lean[b.i]), -Math.atan2(T.tz[b.i], T.tx[b.i]), Math.atan(T.slope[b.i])); at.position.set(b.x, b.y, b.z); at.add(ring);
      coin.position.set(b.x, b.y, b.z); coin.rotation.order = 'XYZ'; this.root.add(at, coin);
      return { b, coin, ring: ring.material.uniforms, size: 1, v: 0, gone: 9, had: true };
    });

    // Fast ground
    this.pads = gear.pads.map((p) => { const u = { uTime: uniforms.uTime, uFront: { value: 999 } }, { group, glow } = raked(T, p.i, p.lat, GEAR.pad.long + 3, p.wide, u); this.root.add(group); return { p, u, glow, seen: 0 }; });

    // Rockets
    const shell = (g) => { g.deleteAttribute('uv'); return g; }, fin = (a) => shell(new THREE.BoxGeometry(0.75, 0.85, 0.12).translate(-1, 0.5, 0).rotateX(a));
    const body = mergeGeometries([shell(new THREE.CylinderGeometry(0.46, 0.4, 1.9, 18).rotateZ(-Math.PI / 2))]), tips = mergeGeometries([shell(new THREE.ConeGeometry(0.47, 0.95, 18).rotateZ(-Math.PI / 2).translate(1.42, 0, 0)), ...[0, 2.094, 4.189].map(fin)]);
    this.rockets = Array.from({ length: 5 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(body, white), b = new THREE.Mesh(tips, red); a.castShadow = b.castShadow = true; g.add(a, b); g.scale.setScalar(1.6); g.visible = false; g.rotation.order = 'YXZ'; this.root.add(g); return g; });

    // Shields: a glassy bubble, brightest round its edge
    const ball = new THREE.SphereGeometry(1, 32, 20);
    this.shields = Array.from({ length: 9 }, () => {
      const m = new THREE.Mesh(ball, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, ...ADDS, uniforms: { uTime: uniforms.uTime, uK: { value: 0 } },
        vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
        fragmentShader: `uniform float uTime, uK; varying vec3 vN, vV, vP; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2), sweep = smoothstep(.12, 0., abs(vP.y - 1.3 + fract(uTime * .45) * 2.8));
          gl_FragColor = vec4(vec3(.1,1.1,.45) * (f * 2.3 + .05 + sweep * .5) * uK, 1.); }`,
      })); m.visible = false; m.renderOrder = 4; m.scale.set(3.7, 2.5, 2.7); this.root.add(m); return m;
    });
  }

  update(dt) {
    const { gear } = this; this.t += dt; const { t } = this;
    this.boxes.forEach((B, n) => {
      const { b, coin } = B, on = b.t <= 0;
      if (B.had && !on) { B.gone = 0; } if (!B.had && on) { B.size = 0; B.v = 0; } B.had = on; B.gone += dt;
      if (on) {
        for (let k = 0; k < 2; k++) { const h = Math.min(dt, 0.05) / 2; B.v += ((1 - B.size) * 190 - B.v * 13) * h; B.size += B.v * h; } // springs up
        coin.visible = true; coin.scale.setScalar(Math.max(0.01, B.size)); coin.position.y = b.y + 2.1 + Math.sin(t * 2.4 + n) * 0.22; coin.rotation.set(TILT, Math.sin(t * 1.7 + n * 1.3) * 0.42, Math.sin(t * 1.1 + n) * 0.08);
        B.ring.uPop.value = 0; B.ring.uOn.value = Math.min(1, Math.max(0, B.size));
      } else { // taken: leaps up, spins and vanishes
        const k = B.gone / 0.34; coin.visible = k < 1; if (k < 1) { coin.scale.setScalar(Math.max(0.01, (1 + 0.7 * k) * (1 - k ** 3))); coin.position.y = b.y + 2.1 + 3.4 * k; coin.rotation.set(TILT, k * 9, 0); }
        B.ring.uOn.value = B.gone < 0.45 ? 1 : 0; B.ring.uPop.value = Math.min(1, B.gone / 0.45);
      }
    });
    for (const P of this.pads) { if (P.seen !== P.p.hit) { if (P.u.uFront.value > 14) P.u.uFront.value = 0; P.seen = P.p.hit; } P.u.uFront.value = Math.min(999, P.u.uFront.value + dt * 62); P.glow.visible = P.u.uFront.value < 60; } // the glow, a little quicker than whoever set it off
    this.rockets.forEach((m, k) => { const r = gear.rockets[k]; m.visible = !!r; if (r) { m.position.set(r.x, r.y, r.z); m.rotation.set(t * 9, -r.h, 0); } });
    (gear.cars || []).forEach((c, k) => {
      const m = this.shields[k]; if (!m) return; const u = m.material.uniforms.uK, goal = c.shield > 0 ? (c.shield < 2 ? 0.55 + 0.45 * Math.sin(c.shield * 16) : 1) : 0;
      u.value += (goal - u.value) * Math.min(1, dt * 14); m.visible = u.value > 0.02; if (m.visible) { m.position.set(c.x, c.y + 0.9, c.z); m.rotation.y = -c.h; }
    });
  }
}
