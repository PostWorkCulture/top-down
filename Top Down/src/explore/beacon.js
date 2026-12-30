// 3D sky beacon for a pinned map waypoint on the island. Uses ADDS from light.js so own-light alpha stays clean.
import * as THREE from 'three';
import { picture } from '../shapes.js';
import { ADDS } from '../light.js';

const fade = () => picture(4, 64, (g) => {
  const l = g.createLinearGradient(0, 64, 0, 0);
  l.addColorStop(0, '#ffffff'); l.addColorStop(0.25, '#ffd778'); l.addColorStop(0.7, '#efb23a44'); l.addColorStop(1, '#00000000');
  g.fillStyle = l; g.fillRect(0, 0, 4, 64);
});

export class Beacon {
  constructor(w) {
    this.w = w; this.target = null; this.t = 0; this.root = new THREE.Group(); this.root.visible = false;
    const mat = new THREE.MeshBasicMaterial({ map: fade(), color: 0xffd266, transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false, ...ADDS });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe699, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false, ...ADDS });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 130, 8, 1, true), mat);
    this.beam.position.y = 65; this.beam.renderOrder = 2;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.8, 24).rotateX(-Math.PI / 2), ringMat);
    this.ring.position.y = 0.25; this.ring.renderOrder = 2;
    this.root.add(this.beam, this.ring);
  }
  set(p) {
    this.target = p || null;
    this.root.visible = !!p;
    if (p) {
      const y = Math.max(0, this.w.ground(p.x, p.z));
      this.root.position.set(p.x, y, p.z);
    }
  }
  update(dt) {
    if (!this.target) return;
    this.t += dt;
    this.beam.rotation.y = this.t * 0.9;
    const s = 1 + 0.16 * Math.sin(this.t * 4.5);
    this.ring.scale.set(s, 1, s);
  }
}
