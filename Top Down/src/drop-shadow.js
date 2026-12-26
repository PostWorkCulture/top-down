// A soft round shadow straight below every car in the air, whatever way the sun shines. From above, a car high over the
// road looks as if it were over whatever is behind it: this shows where it really is, and where it will come down.
import * as THREE from 'three';

const LONG = 3.3, WIDE = 2.3, DARK = 0.62; // half its size along and across the car, and how dark it gets

export class DropShadows {
  constructor(T, most) {
    this.T = T.base || T; const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(most), 1); g.setAttribute('aK', this.a);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60,
      vertexShader: 'attribute float aK; varying float vK; varying vec2 vP; void main() { vK = aK; vP = position.xz; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vK; varying vec2 vP; void main() { float d = 1.0 - smoothstep(0.35, 1.0, length(vP)); gl_FragColor = vec4(0.0, 0.0, 0.0, d * vK); }',
    });
    this.root = this.mesh = new THREE.InstancedMesh(g, mat, most); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1.7; this.mesh.visible = false; this.k = new Float32Array(most);
    this.m = new THREE.Matrix4(); this.x = new THREE.Vector3(); this.y = new THREE.Vector3(); this.z = new THREE.Vector3();
  }
  // How high the ground is below a car, and the way it slopes along the road: null over a gap or where there is nothing
  below(c) {
    const { T } = this, i = c.i, lat = (c.x - T.x[i]) * T.nx[i] + (c.z - T.z[i]) * T.nz[i];
    if (!T.gap[i] && !T.wild[i] && Math.abs(lat) < T.limit[i] + 1.5) return [T.y[i] + (T.lean?.[i] || 0) * lat, T.slope[i]];
    const y = T.wild[i] && !T.gap[i] ? T.lay(c.x, c.z) : T.dry ? T.under(c.x, c.z, c.y)?.y : T.groundAt?.(c.x, c.z); return y > -900 ? [y, 0] : null;
  }
  update(cars, dt) {
    let any = false;
    cars.forEach((c, k) => {
      const on = c.air && c.airT > 0.05 && !c.fell && !(c.boom > 0), at = on ? this.below(c) : null, h = at ? c.y - at[0] : 0, want = at && h > 0.35 && h < 70 ? DARK * (1 - 0.45 * Math.min(1, h / 40)) : 0;
      this.k[k] += (want - this.k[k]) * Math.min(1, dt * (want ? 16 : 24)); if (this.k[k] < 0.01 || !at) { this.a.array[k] = 0; if (!at) this.k[k] = 0; return; }
      any = true; this.a.array[k] = this.k[k]; const s = c.size || 1, cs = Math.cos(c.h), sn = Math.sin(c.h);
      this.x.set(cs, at[1], sn).multiplyScalar(LONG * s); this.y.set(-cs * at[1], 1, -sn * at[1]); this.z.set(-sn, 0, cs).multiplyScalar(WIDE * s);
      this.mesh.setMatrixAt(k, this.m.makeBasis(this.x, this.y, this.z).setPosition(c.x, at[0] + 0.12, c.z));
    });
    this.mesh.visible = any; if (any) this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = true;
  }
}
