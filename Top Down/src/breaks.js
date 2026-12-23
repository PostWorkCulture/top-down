// Hides the bit of fence or tyre wall a car has just gone through, and mends it later.
// Scenery that can break is marked with userData.barrier where it is built.
import * as THREE from 'three';

const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
export class Breaks {
  constructor(scene) { this.meshes = []; this.gone = []; scene.traverse((o) => { if (o.isInstancedMesh && o.userData.barrier) this.meshes.push(o); }); }
  open(e, size = 3.4, secs = 9) {
    const m = new THREE.Matrix4(), hit = [];
    for (const mesh of this.meshes) {
      const S = mesh.boundingSphere; if (S && Math.hypot(S.center.x - e.x, S.center.z - e.z) > S.radius + size) continue;
      for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); const p = m.elements; if (p[0] === 0 && p[5] === 0 && p[1] === 0) continue; if (Math.hypot(p[12] - e.x, p[14] - e.z) < size && Math.abs(p[13] - e.y) < 5) { hit.push([mesh, i, m.clone()]); mesh.setMatrixAt(i, NONE); mesh.instanceMatrix.needsUpdate = true; } }
    }
    if (hit.length) this.gone.push({ hit, t: secs }); return hit.length;
  }
  mend(G) { for (const [mesh, i, m] of G.hit) { mesh.setMatrixAt(i, m); mesh.instanceMatrix.needsUpdate = true; } }
  update(dt) { if (this.gone.length) this.gone = this.gone.filter((G) => { G.t -= dt; if (G.t > 0) return true; this.mend(G); return false; }); }
  reset() { for (const G of this.gone.reverse()) this.mend(G); this.gone = []; }
}
