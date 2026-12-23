// A car blowing apart: its own bodywork and wheels thrown up in chunks, which bounce,
// roll to a stop and shrink away.
import * as THREE from 'three';
import { SIZE, chunks, wheelsOf } from './car.js';

const LIFE = 2.6, FALL = 26, BIG = SIZE * 1.3, // pieces are drawn a little large, or they are lost from up here
   rand = (a, b) => a + Math.random() * (b - a);
export class Shatter {
  constructor(scene, fleet, T, fx) { this.fx = fx; this.scene = scene; this.fleet = fleet; this.T = T; this.bits = []; this.fires = []; this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); }
  floor(x, z, y) { const T = this.T, g = T.dry ? T.under(x, z, y + 1)?.y : T.groundAt?.(x, z); return g ?? -Infinity; }
  blast(c, e) {
    const M = this.fleet.models[c.id], turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -c.h, 0)), out = new THREE.Vector3();
    for (const [parts, wheel] of [[chunks(c.style), false], [wheelsOf(c.style), true]]) for (const p of parts) {
      const mesh = new THREE.Mesh(p.geometry, M.body.material); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.castShadow = true; this.scene.add(mesh);
      out.copy(p.at).multiplyScalar(SIZE).applyQuaternion(turn); const l = Math.hypot(out.x, out.z) || 1, v = rand(5, 12) * (wheel ? 1.25 : 1);
      this.bits.push({ mesh, wheel, at: wheel ? null : p.at, size: wheel ? p.size : null, p: new THREE.Vector3(e.x + out.x, e.y + out.y, e.z + out.z), q: turn.clone(), base: e.y, t: LIFE + rand(-0.4, 0.3), r: (wheel ? p.size.x * 0.5 : 0.35) * BIG,
        v: new THREE.Vector3(e.vx * 0.3 + (out.x / l) * v, rand(9, 17), e.vz * 0.3 + (out.z / l) * v), axis: new THREE.Vector3(rand(-1, 1), rand(-0.6, 0.6), rand(-1, 1)).normalize(), spin: rand(5, 14) });
    }
    this.fires.push({ x: e.x, y: e.y, z: e.z, t: 0.38 }); // a fireball that boils up and turns to smoke
    for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, w = rand(1, 11); this.fx.emit('flame', e.x + Math.cos(a) * rand(0, 1.6), e.y + rand(0.4, 2.4), e.z + Math.sin(a) * rand(0, 1.6), Math.cos(a) * w, rand(2, 11), Math.sin(a) * w, rand(1.8, 3.4)); }
    for (let k = 0; k < 12; k++) { const a = Math.random() * 6.283; this.fx.emit('smoke', e.x, e.y + 1.6, e.z, Math.cos(a) * rand(3, 9), rand(2, 5), Math.sin(a) * rand(3, 9), 0.55); }
    this.pose(0);
  }
  update(dt) {
    this.fires = this.fires.filter((f) => { f.t -= dt; for (let k = 0; k < dt * 420; k++) { const a = Math.random() * 6.283, r = Math.random() * 2.6, up = (0.38 - f.t) * 7; this.fx.emit('flame', f.x + Math.cos(a) * r, f.y + 0.5 + Math.random() * 1.5 + up, f.z + Math.sin(a) * r, Math.cos(a) * 5, 5, Math.sin(a) * 5, 1.4 + f.t * 5); } return f.t > 0; });
    if (this.bits.length) this.pose(dt);
  }
  pose(dt) {
    this.bits = this.bits.filter((b) => {
      b.t -= dt; if (b.t <= 0) { this.scene.remove(b.mesh); return false; }
      b.v.y -= FALL * dt; b.p.addScaledVector(b.v, dt); const g = this.floor(b.p.x, b.p.z, b.p.y) + b.r;
      if (b.p.y < g && b.p.y > g - 3) { b.p.y = g; if (b.v.y < -3) { b.v.y *= -0.38; b.v.x *= 0.7; b.v.z *= 0.7; b.spin *= 0.6; } else { b.v.y = 0; const k = Math.exp(-(b.wheel ? 1 : 4) * dt); b.v.x *= k; b.v.z *= k; b.spin *= Math.exp(-4 * dt); } }
      b.q.premultiply(this.q.setFromAxisAngle(b.axis, b.spin * dt)); if (b.t > LIFE - 0.9 && Math.random() < dt * 34) this.fx.emit('flame', b.p.x, b.p.y, b.p.z, b.v.x * 0.3, 1.5, b.v.z * 0.3, 1.3); // trailing fire
      const s = BIG * Math.min(1, b.t / 0.35), m = b.mesh.matrix;
      m.makeRotationFromQuaternion(b.q).scale(b.size ? b.size.clone().multiplyScalar(s) : new THREE.Vector3(s, s, s)).setPosition(b.p); if (b.at) m.multiply(this.m.makeTranslation(-b.at.x, -b.at.y, -b.at.z));
      b.mesh.matrixWorldNeedsUpdate = true; return true;
    });
  }
  reset() { for (const b of this.bits) this.scene.remove(b.mesh); this.bits = []; this.fires = []; }
}
