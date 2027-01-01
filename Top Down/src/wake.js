// Water that reacts to the cars: a small wave simulation that follows the
// camera, plus sheets of spray thrown up by each car.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const N = 256, SIZE = 128, MAX = 16, STEP = 1 / 60;

export class Wake {
  constructor(renderer, noise, uniforms, cars) {
    this.renderer = renderer; this.on = false; this.quiet = 9; this.acc = 0; this.drops = [];
    const rt = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    this.a = rt(); this.b = rt(); this.x = this.z = 0;
    this.last = cars.map(() => null); this.power = cars.map(() => 0);
    this.seg = Array.from({ length: MAX }, () => new THREE.Vector4()); this.str = new Float32Array(MAX);
    // R height, G previous height, B foam
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tH: { value: null }, uShift: { value: new THREE.Vector2() }, uC: { value: new THREE.Vector2() }, uSeg: { value: this.seg }, uStr: { value: this.str }, uCount: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tH; uniform vec2 uShift, uC; uniform vec4 uSeg[${MAX}]; uniform float uStr[${MAX}]; uniform int uCount;
        void main(){
          vec2 u = vUv + uShift; float e = 1. / ${N}.;
          vec4 c = texture2D(tH, u); if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) c = vec4(0.);
          vec4 l = texture2D(tH, u - vec2(e,0.)), r = texture2D(tH, u + vec2(e,0.)), d = texture2D(tH, u - vec2(0.,e)), t = texture2D(tH, u + vec2(0.,e));
          float h = 2. * c.r - c.g + .115 * (l.r + r.r + d.r + t.r - 4. * c.r); h *= .988;
          float f = mix(c.b, (l.b + r.b + d.b + t.b) * .25, .09) * .9845;
          vec2 p = uC + (vUv - .5) * ${SIZE}.;
          for (int i = 0; i < ${MAX}; i++) { if (i >= uCount) break;
            vec2 a = uSeg[i].xy, ab = uSeg[i].zw - a; float k = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0., 1.), q = length(p - a - ab * k), s = uStr[i];
            h -= s * .075 * exp(-q * q * 1.1); h += s * .04 * exp(-(q - 1.9) * (q - 1.9) * 2.6);
            f += s * (.12 * exp(-(q - 1.25) * (q - 1.25) * 3.) + .05 * exp(-q * q * .7));
          }
          float edge = smoothstep(0., .06, min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y)));
          gl_FragColor = vec4(clamp(h, -1.6, 1.6) * edge, clamp(c.r, -1.6, 1.6) * edge, clamp(f, 0., 1.5) * edge, 1.);
        }`,
    }));
    uniforms.uWake.value = this.a.texture; this.uniforms = uniforms;

    // Spray: two curling sheets thrown back and out from the front wheels
    const p = [], uv = [], side = [], idx = [], A = 22, B = 7;
    for (const s of [-1, 1]) for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const o = p.length / 3; p.push(0, 0, 0); uv.push(i / A, j / B); side.push(s);
      if (i < A && j < B) idx.push(o, o + 1, o + B + 1, o + B + 1, o + 1, o + B + 2);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(idx);
    this.car = new THREE.InstancedBufferAttribute(new Float32Array(cars.length * 4), 4).setUsage(THREE.DynamicDrawUsage); // x, z, heading, power
    g.setAttribute('aCar', this.car); g.instanceCount = cars.length;
    this.spray = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNoise: { value: noise }, uTime: uniforms.uTime, uLevel: (this.level = { value: 0 }) },
      vertexShader: `uniform float uLevel; attribute float aSide; attribute vec4 aCar; varying vec2 vU; varying float vP, vY; uniform sampler2D uNoise; uniform float uTime;
        void main(){ float u = uv.x, v = uv.y, P = aCar.w; vU = uv; vP = P;
          float n = texture2D(uNoise, vec2(u * .35 - uTime * .9, aSide * .31 + aCar.x * .003)).r - .5;
          float rise = sin(3.1416 * pow(max(u, 1e-4), .55)) * (1.5 + n * 2.2) * P;             // tall behind the wheel, falling away
          float curl = v * v * (1.1 + u * 1.6) * P;
          vec3 q = vec3(1.95 - u * (3.4 + 3.4 * P), max(0., rise) * sin(v * 1.9) * 1.05, aSide * (.72 + u * (1.5 + 1.7 * P) + curl));
          float c = cos(aCar.z), s = sin(aCar.z); vY = q.y;
          vec3 w = vec3(aCar.x + q.x * c - q.z * s, q.y - .03 + uLevel, aCar.y + q.x * s + q.z * c);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 vU; varying float vP, vY; uniform sampler2D uNoise; uniform float uTime;
        void main(){ if (vP < .03) discard;
          float a = texture2D(uNoise, vec2(vU.x * .55 - uTime * 1.5, vU.y * .34 + .1)).r, b = texture2D(uNoise, vec2(vU.x * 1.5 - uTime * 2.3, vU.y * .8)).g;
          float body = a * .75 + b * .5 - vU.y * .34 - vU.x * .3 + min(.22, vP * .2);
          float m = smoothstep(.37, .45, body) * smoothstep(0., .06, vU.x) * smoothstep(1., .72, vU.x);
          vec3 col = mix(vec3(.2,.66,.68), vec3(1.05), smoothstep(.4, .56, body) * .8 + vU.y * .35);
          gl_FragColor = vec4(col, m * .88 * min(1., vP * 1.6)); }`,
    }));
    this.spray.frustumCulled = false; this.spray.renderOrder = 4; this.spray.visible = false;
  }
  drop(x, z, s) { if (this.drops.length < 6) this.drops.push([x, z, s]); }
  // A new race: still water, and no spray left hanging behind cars that are not in this one
  clear() { this.last.fill(null); this.power.fill(0); this.drops.length = 0; this.quiet = 9; this.car.array.fill(0); this.car.needsUpdate = true; this.spray.visible = false; }

  update(cars, focus, dt) {
    let any = false, spray = false; const level = this.pool ? this.pool.y : 0; this.level.value = level; // pool: water at its own height, { y }
    cars.forEach((c, i) => {
      const wet = !c.air && (this.pool ? c.surf === 'water' || c.surf === 'foam' : c.y < -0.12) && c.invuln <= 0, near = Math.abs(c.x - focus.x) < SIZE / 2 && Math.abs(c.z - focus.z) < SIZE / 2;
      const want = wet ? Math.min(1.25, Math.max(0, c.speed - 4) / 22) : 0;
      this.power[i] += (want - this.power[i]) * Math.min(1, dt * (want > this.power[i] ? 14 : 7));
      this.car.setXYZW(i, c.x, c.z, c.h, this.power[i]); if (this.power[i] > 0.03) spray = true;
      c.inWater = wet; c.level = level; if (wet && near) any = true;
    });
    this.spray.visible = spray; this.car.needsUpdate = true;
    this.quiet = any || this.drops.length ? 0 : this.quiet + dt;
    this.on = this.quiet < 5; this.uniforms.uWakeBox.value.w = this.on ? 1 : 0;
    if (!this.on) { this.last.fill(null); this.clean = false; return; }
    this.acc = Math.min(STEP * 3, this.acc + dt);
    const steps = Math.floor(this.acc / STEP); if (!steps) return; this.acc -= steps * STEP;
    const U = this.quad.material.uniforms, R = this.renderer, old = R.getRenderTarget(), auto = R.shadowMap.autoUpdate;
    if (!this.clean) { this.clean = true; const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setClearColor(0, 1); for (const t of [this.a, this.b]) { R.setRenderTarget(t); R.clear(); } R.setClearColor(cc, ca); this.x = this.z = null; }
    // Slide the window in whole cells so the pattern stays put on the water.
    const cell = SIZE / N, nx = Math.round(focus.x / cell) * cell, nz = Math.round(focus.z / cell) * cell, x0 = this.x ?? nx, z0 = this.z ?? nz;
    for (let k = 0; k < steps; k++) {
      let n = 0; const add = (ax, az, bx, bz, s) => { if (n < MAX) { this.seg[n].set(ax, az, bx, bz); this.str[n++] = s; } };
      cars.forEach((c, i) => {
        if (!c.inWater) { this.last[i] = null; return; }
        const L = this.last[i] || (this.last[i] = { x: c.x, z: c.z }), f0 = k / steps, f1 = (k + 1) / steps, X = (f) => L.x + (c.x - L.x) * f, Z = (f) => L.z + (c.z - L.z) * f;
        add(X(f0), Z(f0), X(f1), Z(f1), Math.min(1, 0.12 + Math.abs(c.speed) / 26));
      });
      if (k === 0) for (const [x, z, s] of this.drops.splice(0)) add(x, z, x, z, s);
      U.uShift.value.set(k ? 0 : (nx - x0) / SIZE, k ? 0 : (nz - z0) / SIZE); U.uC.value.set(nx, nz); U.uCount.value = n; U.tH.value = this.a.texture;
      R.setRenderTarget(this.b); this.quad.render(R); [this.a, this.b] = [this.b, this.a];
    }
    cars.forEach((c, i) => { if (c.inWater) this.last[i] = { x: c.x, z: c.z }; });
    this.x = nx; this.z = nz; R.setRenderTarget(old); R.shadowMap.autoUpdate = auto;
    this.uniforms.uWake.value = this.a.texture; this.uniforms.uWakeBox.value.set(nx, nz, 1 / SIZE, 1);
  }
}
