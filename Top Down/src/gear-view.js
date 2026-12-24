// Draws what gear.js looks after: pickups, boost arrows, rockets and shields.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COLOR } from './ui/icons.js';
import { GEAR } from './gear.js';

const TILT = -0.8; // leans the signs back so they face the camera
const flat = 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';

// A shape cut out of a flat outline, about 2 across
const QUERY = 'M-5.8-4.1C-5.8-8-3.1-10.4.3-10.4 3.800-10.4 6.300-8.100 6.300-5 6.300-2.500 4.900-1.200 3.500-.1 2.400.8 2.100 1.400 2.100 2.900H-2C-2 .200-1.300-1.200.300-2.500 1.500-3.500 2.100-4 2.100-5 2.100-6 1.300-6.700.200-6.700-1-6.700-1.700-5.800-1.700-4.100ZM2.500 7.100A2.500 2.500 0 1 1-2.500 7.100A2.500 2.500 0 1 1 2.500 7.100Z';
const star = (R, r) => `M${Array.from({ length: 10 }, (_, k) => { const a = (k * Math.PI) / 5, l = k % 2 ? r : R; return `${(Math.sin(a) * l).toFixed(2)} ${(-Math.cos(a) * l).toFixed(2)}`; }).join('L')}Z`;
function cut(d, depth, bevel, size = 0.108) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`);
  return flip(new THREE.ExtrudeGeometry(paths.flatMap((q) => SVGLoader.createShapes(q)), { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -depth / 2).scale(size, -size, size));
}
// Turning the outline upside down flips its triangles, so put them back.
function flip(g) { const p = g.attributes, n = p.position.count; for (const k of ['position', 'normal', 'uv']) { const a = p[k], s = a.itemSize; for (let i = 0; i < n; i += 3) for (let j = 0; j < s; j++) { const x = a.array[(i + 1) * s + j]; a.array[(i + 1) * s + j] = a.array[(i + 2) * s + j]; a.array[(i + 2) * s + j] = x; } } g.computeVertexNormals(); return g; }

// A strip along the road with chevrons running up it: the boost arrows, and the pads in layouts-view.js.
// L: half its length, H: half its width
export function strip(T, at, lat, L, H, uniforms, color = 'vec3(1.5,.42,.03)') {
  const pos = [], uv = [], idx = [], N = Math.round(L * 2);
  for (let k = 0; k <= N; k++) for (const s of [-1, 1]) { const i = T.next(at, k - (N >> 1)), l = lat + s * H, x = T.x[i] + T.nx[i] * l, z = T.z[i] + T.nz[i] * l; const y = T.wild[i] ? T.lay(x, z) : T.y[i]; pos.push(x, (y > -Infinity ? y : T.y[i]) + 0.07, z); uv.push(k / N, s * 0.5 + 0.5); }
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
    const HUES = [COLOR.turbo, COLOR.rocket, COLOR.oil, COLOR.shock, COLOR.shield], DESIGN = {
      // A coin with a question mark, and a rim in the colours of the five powers
      coin: () => [[disc, ink], ...HUES.map((h, k) => [new THREE.TorusGeometry(1.62, 0.27, 12, 14, Math.PI * 0.4 - 0.05).rotateZ(k * Math.PI * 0.4 + Math.PI / 2), paint(h, 0.25)]), [cut(QUERY, 2.4, 0.4).translate(0, 0, 0.2), std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.16 })]],
      // A toy capsule from a vending machine: a see-through top, and something shining inside
      capsule: () => [[new THREE.SphereGeometry(1.62, 36, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), paint(0x7a35f0, 0.22)], [new THREE.SphereGeometry(1.62, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0xdff6ff, transparent: true, opacity: 0.2, roughness: 0.05, envMapIntensity: 0.9 })], [new THREE.CylinderGeometry(1.72, 1.72, 0.2, 40), paint(0xb48cff, 0.16)], [cut(star(11, 5.8), 3, 1.4, 0.1).rotateX(-0.45).translate(0, 0.42, 0), paint(0xffbf10, 0.3)]],
      // A fat gold star
      star: () => [[cut(star(16, 8.6), 3, 2.1), ink], [cut(star(12.6, 6.6), 6, 2), paint(0xffb40a, 0.22)]],
      // The dice from the menu's random button
      dice: () => { const pip = (x, y, z, ax) => { const g = new THREE.CylinderGeometry(0.29, 0.29, 0.1, 18); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); return g.translate(x, y, z); }, e = 0.68, w = 1.31, all = [];
        for (const s of [1, -1]) { for (const [a, b] of [[0, 0], [e, e], [-e, -e], [e, -e], [-e, e]]) all.push(pip(a, b, w * s, 'z')); for (const [a, b] of [[0, 0], [e, e], [-e, -e]]) all.push(pip(a, w * s, b, 'y')); for (const [a, b] of [[e, e], [-e, -e], [e, -e], [-e, e]]) all.push(pip(w * s, a, b, 'x')); }
        return [[new RoundedBoxGeometry(2.6, 2.6, 2.6, 5, 0.5), std({ color: 0xf4f4f6 })], [mergeGeometries(all), ink]]; },
    }, LOOK = new URLSearchParams(location.search).get('sign') || 'coin', HUE = { coin: 0xaab4d8, capsule: 0xa06bff, star: 0xffc21a, dice: 0xaab4d8 }[LOOK];
    const parts = DESIGN[LOOK](); this.look = LOOK;

    this.boxes = gear.boxes.map((b) => {
      const at = new THREE.Group(), coin = new THREE.Group();
      for (const [g, m] of parts) { const q = new THREE.Mesh(g, m); q.castShadow = !m.transparent; coin.add(q); }
      const ring = new THREE.Mesh(glow, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
        uniforms: { uTime: uniforms.uTime, uC: { value: new THREE.Color(HUE) }, uPop: { value: 0 }, uOn: { value: 1 } }, vertexShader: flat,
        // A dashed ring that turns slowly. When taken, it bursts outwards.
        fragmentShader: `uniform float uTime, uPop, uOn; uniform vec3 uC; varying vec2 vU; void main(){
          float d = length(vU), a = atan(vU.y, vU.x), r = .58 + .4 * uPop, w = .055 * (1. + uPop);
          float band = smoothstep(w, w * .55, abs(d - r)), dash = mix(smoothstep(.1, .22, abs(fract(a / 6.2832 * 6. + uTime * .22) - .5)), 1., uPop);
          float pool = smoothstep(.62, 0., d) * .34 * (1. - uPop);
          gl_FragColor = vec4(uC * uC * (band * dash * 2.1 + pool) * uOn * (1. - uPop * uPop), 1.); }`,
      }));
      ring.position.y = 0.09; ring.renderOrder = 3; at.rotation.order = 'YZX'; at.rotation.set(0, -Math.atan2(T.tz[b.i], T.tx[b.i]), Math.atan(T.slope[b.i])); at.position.set(b.x, b.y, b.z); at.add(ring);
      coin.position.set(b.x, b.y, b.z); coin.rotation.order = 'XYZ'; this.root.add(at, coin);
      return { b, coin, ring: ring.material.uniforms, size: 1, v: 0, gone: 9, had: true };
    });

    // Boost arrows
    this.pads = gear.pads.map((p) => { const m = strip(T, p.i, p.lat, GEAR.pad.long, GEAR.pad.half, { uTime: uniforms.uTime, uHit: { value: 0 } }); this.root.add(m); return { p, u: m.material.uniforms, seen: 0 }; });

    // Rockets
    const shell = (g) => { g.deleteAttribute('uv'); return g; }, fin = (a) => shell(new THREE.BoxGeometry(0.75, 0.85, 0.12).translate(-1, 0.5, 0).rotateX(a));
    const body = mergeGeometries([shell(new THREE.CylinderGeometry(0.46, 0.4, 1.9, 18).rotateZ(-Math.PI / 2))]), tips = mergeGeometries([shell(new THREE.ConeGeometry(0.47, 0.95, 18).rotateZ(-Math.PI / 2).translate(1.42, 0, 0)), ...[0, 2.094, 4.189].map(fin)]);
    this.rockets = Array.from({ length: 5 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(body, white), b = new THREE.Mesh(tips, red); a.castShadow = b.castShadow = true; g.add(a, b); g.scale.setScalar(1.15); g.visible = false; g.rotation.order = 'YXZ'; this.root.add(g); return g; });

    // Shields: a glassy bubble, brightest round its edge
    const ball = new THREE.SphereGeometry(1, 32, 20);
    this.shields = Array.from({ length: 9 }, () => {
      const m = new THREE.Mesh(ball, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: uniforms.uTime, uK: { value: 0 } },
        vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
        fragmentShader: `uniform float uTime, uK; varying vec3 vN, vV, vP; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2), sweep = smoothstep(.12, 0., abs(vP.y - 1.3 + fract(uTime * .45) * 2.8));
          gl_FragColor = vec4(vec3(.1,1.1,.45) * (f * 1.5 + .03 + sweep * .25) * uK, 1.); }`,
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
        coin.visible = true; coin.scale.setScalar(Math.max(0.01, B.size)); coin.position.y = b.y + 2.1 + Math.sin(t * 2.4 + n) * 0.22; if (this.look === 'dice') coin.rotation.set(t * 0.9 + n, t * 1.3 + n, 0); else if (this.look === 'capsule') coin.rotation.set(-0.35 + Math.sin(t * 1.9 + n) * 0.12, Math.sin(t * 1.7 + n * 1.3) * 0.5, 0.3 + Math.sin(t * 1.1 + n) * 0.1); else coin.rotation.set(TILT, Math.sin(t * 1.7 + n * 1.3) * 0.42, Math.sin(t * 1.1 + n) * 0.08);
        B.ring.uPop.value = 0; B.ring.uOn.value = Math.min(1, Math.max(0, B.size));
      } else { // taken: leaps up, spins and vanishes
        const k = B.gone / 0.34; coin.visible = k < 1; if (k < 1) { coin.scale.setScalar(Math.max(0.01, (1 + 0.7 * k) * (1 - k ** 3))); coin.position.y = b.y + 2.1 + 3.4 * k; coin.rotation.set(TILT, k * 9, 0); }
        B.ring.uOn.value = B.gone < 0.45 ? 1 : 0; B.ring.uPop.value = Math.min(1, B.gone / 0.45);
      }
    });
    for (const P of this.pads) { if (P.seen !== P.p.hit) { P.seen = P.p.hit; P.u.uHit.value = 1; } P.u.uHit.value *= Math.exp(-5 * dt); }
    this.rockets.forEach((m, k) => { const r = gear.rockets[k]; m.visible = !!r; if (r) { m.position.set(r.x, r.y, r.z); m.rotation.set(t * 9, -r.h, 0); } });
    (gear.cars || []).forEach((c, k) => {
      const m = this.shields[k]; if (!m) return; const u = m.material.uniforms.uK, goal = c.shield > 0 ? (c.shield < 2 ? 0.55 + 0.45 * Math.sin(c.shield * 16) : 1) : 0;
      u.value += (goal - u.value) * Math.min(1, dt * 14); m.visible = u.value > 0.02; if (m.visible) { m.position.set(c.x, c.y + 0.9, c.z); m.rotation.y = -c.h; }
    });
  }
}
