// The blue lights of the police (police.js): on the roof, and on the ground round the car. The cars themselves are drawn with the traffic, see scene.js.
import * as THREE from 'three';
import { picture } from '../shapes.js';
import { ADDS } from '../light.js';

const BEAT = 0.42; // seconds for once left and once right
export class PoliceView {
  constructor(police) {
    this.police = police; this.t = 0; this.root = new THREE.Group(); const n = police.cars.length * 2;
    const set = (geo, mat, order = 0) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = order; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(0, 0, 0)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; this.root.add(m); return m; };
    const halo = picture(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffffff'); q.addColorStop(0.35, '#ffffff66'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    this.lamps = set(new THREE.BoxGeometry(0.42, 0.24, 0.62), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    this.glow = set(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, ...ADDS, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 3);
    this.M = new THREE.Matrix4(); this.L = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.P = new THREE.Vector3(); this.ONE = new THREE.Vector3(1, 1, 1); this.C = new THREE.Color();
  }
  update(dt) {
    this.t = (this.t + dt) % BEAT; const u = this.t / BEAT; let n = 0;
    for (const V of this.police.cars) {
      if (V.mode !== 'chase') continue; this.Q.setFromEuler(this.E.set(V.roll, -V.h, Math.atan(V.slope), 'YXZ')); this.M.compose(this.P.set(V.x, V.y + 0.05, V.z), this.Q, this.ONE);
      for (const s of [0, 1]) { // two quick blinks on one side, then two on the other
        const q = (u + V.n * 0.23 + s * 0.5) % 1, on = q < 0.2 || (q > 0.27 && q < 0.48) ? 1 : 0; this.lamps.setMatrixAt(n, this.L.makeTranslation(-0.3, 1.76, s ? 0.36 : -0.36).premultiply(this.M)); this.lamps.setColorAt(n, on ? this.C.setRGB(0.5, 1.6, 7) : this.C.setRGB(0.01, 0.04, 0.22));
        this.glow.setMatrixAt(n, this.L.makeScale(9, 1, 9).setPosition(0, 0.22, s ? 1.6 : -1.6).premultiply(this.M)); this.glow.setColorAt(n, this.C.setRGB(0.05, 0.22, 1).multiplyScalar(on ? 0.55 : 0)); n++;
      }
    }
    for (const m of [this.lamps, this.glow]) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
}
