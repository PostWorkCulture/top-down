// Faint arrows on the ground across the stretches with no road, showing one good way through: the safe one, not always the quickest. They appear just ahead
// of you and are gone behind you, and only on the first lap: after that you find your own way. Miss the way and they come back once. Only for gentler races: see hinted().
// In a map file, arrows: 'dark' is for pale ground such as snow, and arrows: { darkAbove: y } where only the higher ground is pale.
// One mesh and one draw call for the whole track, and nothing at all is drawn away from open ground.
import * as THREE from 'three';

const GAP = 9, WIDE = 1.9, LONG = 1.8, NEAR = 5, FAR = 92; // all in world units: between arrows, half their size, and how far ahead they show

// Single races and the easier cups. The hard ones leave you to find your own way.
export const hinted = (cup) => !cup || ['Easy', 'Medium'].includes(cup.cup.grade);

// Where the arrows go: { i, x, z, fx, fz } along the best of the three lines worked out in wild.js.
export function trail(T) {
  const out = [];
  for (const Y of T.ways) {
    const at = (k) => { const j = Math.max(0, Math.min(Y.len - 1, k)), i = (Y.from + j) % T.n; return [T.x[i] + T.nx[i] * Y.lat[0][j], T.z[i] + T.nz[i] * Y.lat[0][j], i]; };
    let run = GAP * 0.5, p = at(0);
    for (let k = 1; k < Y.len; k++) {
      const q = at(k); run += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q;
      if (run < GAP || T.gap[q[2]]) continue;
      const a = at(k - 4), b = at(k + 4), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, fx = (b[0] - a[0]) / d, fz = (b[1] - a[1]) / d;
      if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => T.lay(q[0] + u, q[1] + v) === -Infinity)) continue;
      out.push({ i: q[2], x: q[0], z: q[1], fx, fz }); run = 0;
    }
  }
  return out;
}

// A trail painted on the ground along the same line, in every race, for open ground where the way is hard to see.
// In a map file, trail: { c: [r, g, b], a: how strong, w: half its width, above: only on ground higher than this }
export function paintTrail(T, noise) {
  const D = T.map.trail; if (!D) return null; const pos = [], at = [], idx = [];
  for (const Y of T.ways) {
    if (T.y[(Y.from + (Y.len >> 1)) % T.n] < (D.above ?? -1e9)) continue; let last = -1, run = 0, p0 = null;
    for (let k = 0; k < Y.len; k++) {
      const i = (Y.from + k + T.n) % T.n, j = Math.max(0, Math.min(Y.len - 1, k)); if (T.gap[i]) { last = -1; continue; } const off = Y.lat[0][j], x = T.x[i] + T.nx[i] * off, z = T.z[i] + T.nz[i] * off; run += p0 ? Math.hypot(x - p0[0], z - p0[1]) : 0; p0 = [x, z];
      const base = pos.length / 3; for (let q = 0; q <= 8; q++) { const l = (q / 4 - 1) * (D.w + 1.6), px = x + T.nx[i] * l, pz = z + T.nz[i] * l, g = T.lay(px, pz); pos.push(px, (Math.abs(g - T.y[i]) < 1.8 ? g : T.y[i]) + 0.09, pz); at.push(T.moundAt(px, pz) > 0 ? 99 : l, run); /* not over a jump */ }
      if (last >= 0) for (let q = 0; q < 8; q++) idx.push(last + q, last + q + 1, base + q, last + q + 1, base + q + 1, base + q); last = base;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...D.c), roughness: 0.28, envMapIntensity: 0.7, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = { value: noise }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 at; varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = at;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; uniform sampler2D uNoise;').replace('#include <color_fragment>', `#include <color_fragment>
      float wob = (texture2D(uNoise, vec2(vAt.y * .011, sign(vAt.x) * .3)).r - .5) * 3.4 + (texture2D(uNoise, vec2(vAt.y * .05, .6 + sign(vAt.x) * .2)).g - .5) * 1.2, rim = ${D.w.toFixed(1)} + wob - abs(vAt.x); diffuseColor.a = smoothstep(0., .5, rim) * ${D.a.toFixed(2)}; diffuseColor.rgb *= 1. + .5 * smoothstep(1.3, .2, rim); if (diffuseColor.a < .01) discard;`);
  };
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1.2; mesh.frustumCulled = false; return mesh;
}

// On open ground, or just past the end of it
const lost = (T, i) => { for (let k = 0; k < 40; k += 4) if (T.wild[(i - k + T.n) % T.n]) return true; return false; };

export class Hints {
  constructor(T, uTime) {
    this.T = T; this.on = 0; this.until = 0; const list = trail(T), S = 4, pos = [], uv = [], at = [], look = [], idx = [], A = T.map.arrows, tubs = (T.map.ground || []).filter((G) => G.tide); // S: each arrow is a small grid, so it follows bumps in the ground
    for (const q of list) {
      const first = pos.length / 3, dark = A === 'dark' || T.lay(q.x, q.z) > (A?.darkAbove ?? 1e9) ? 1 : 0, wet = tubs.some(({ box: b }) => q.x > b[0] && q.z > b[1] && q.x < b[2] && q.z < b[3]) ? 1 : 0;
      for (let a = 0; a <= S; a++) for (let b = 0; b <= S; b++) {
        const f = (a / S) * 2 - 1, r = (b / S) * 2 - 1, x = q.x + q.fx * f * LONG - q.fz * r * WIDE, z = q.z + q.fz * f * LONG + q.fx * r * WIDE;
        pos.push(x, T.lay(x, z) + 0.06, z); uv.push(r, f); at.push(q.i); look.push(dark, wet);
      }
      for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) { const k = first + a * (S + 1) + b; idx.push(k, k + 1, k + S + 1, k + S + 1, k + 1, k + S + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 1)); g.setAttribute('look', new THREE.Float32BufferAttribute(look, 2)); g.setIndex(idx);
    this.u = { uTime, uMe: { value: 0 }, uOn: { value: 0 }, uN: { value: T.n }, uStep: { value: T.step }, uSea: { value: -999 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
      vertexShader: `attribute float at; attribute vec2 look; uniform float uMe, uN, uStep, uTime, uSea; varying vec2 vUv; varying float vA, vDark;
        void main() { vUv = uv; vDark = look.x; vec3 p = position; if (look.y > 0.5) p.y = max(p.y, uSea + 0.3); float d = mod(at - uMe + uN, uN) * uStep;
          vA = smoothstep(${NEAR.toFixed(1)}, 14.0, d) * (1.0 - smoothstep(52.0, ${FAR.toFixed(1)}, d)) * (0.8 + 0.2 * sin(at * uStep * 0.16 - uTime * 5.0)); // a slow ripple runs the way you should go
          p += normalize(cameraPosition - p) * 0.4; // a touch nearer the camera, so an egg or a sheet of paper lying there does not hide it
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      // A rounded chevron, pale with a soft dark edge so it reads on snow and on a dark lawn alike
      fragmentShader: `uniform float uOn; varying vec2 vUv; varying float vA, vDark;
        void main() { vec2 p = vec2(abs(vUv.x), vUv.y - 0.42), b = vec2(0.72, -0.84); float d = length(p - b * clamp(dot(p, b) / dot(b, b), 0.0, 1.0));
          float w = fwidth(d) + 0.02, ink = 1.0 - smoothstep(0.14 - w, 0.14 + w, d), edge = 1.0 - smoothstep(0.17, 0.3, d);
          float a = max(ink * mix(0.62, 0.74, vDark), edge * 0.42) * vA * uOn; if (a < 0.004) discard;
          gl_FragColor = vec4(mix(vec3(0.02, 0.02, 0.04), vec3(0.86, 0.82, 0.7), abs(ink - vDark)), a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1.8; this.mesh.visible = false; this.count = list.length;
  }

  // Shown while you are racing on the main course with open ground close ahead.
  update(c, racing, dt) {
    if (c.lap < 0) this.until = 0; if (c.invuln > 1.3 && c.i < this.T.n && lost(this.T, c.i)) this.until = Math.max(this.until, c.lap + 1);
    const { T } = this, near = racing && c.lap <= this.until && !c.finished && c.i < T.n && T.ways.some((Y) => { const d = (Y.from - c.i + T.n) % T.n; return d * T.step < FAR || (c.i - Y.from + T.n) % T.n < Y.len; });
    this.on += ((near ? 1 : 0) - this.on) * Math.min(1, dt * 5); this.u.uOn.value = this.on; if (c.i < T.n) this.u.uMe.value = c.i; this.u.uSea.value = T.sea.y; this.mesh.visible = this.on > 0.02;
  }
}
