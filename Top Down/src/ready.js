// Gets every surface's shader built before anything is drawn with it. Left to itself three.js builds each one the moment
// it is first needed, one after another, with the page frozen until it is done: more than half the wait on a phone.
// Asked for together, they are built side by side by the graphics driver, while the page goes on with other work.
import * as THREE from 'three';

const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms)), OTHER = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
export class Ready {
  constructor(renderer, camera) { this.r = renderer; this.camera = camera; this.half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); }
  into(target, fn) { const was = this.r.getRenderTarget(); this.r.setRenderTarget(target); try { fn(); } finally { this.r.setRenderTarget(was); } } // a shader depends on what it draws into
  // Everything in a scene, and the shadows it casts.
  scene(scene) {
    const flat = new THREE.Scene(), seen = new Set(), sides = [];
    scene.traverse((o) => {
      const d = o.customDepthMaterial, m = o.material; if (!d || !o.castShadow || !m) return; const side = m.shadowSide ?? OTHER[m.side], kind = `${d.uuid} ${side} ${o.isInstancedMesh ? 1 + !!o.instanceColor : 0}`; if (seen.has(kind)) return; seen.add(kind);
      const q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, d, 1) : new THREE.Mesh(o.geometry, d); if (o.instanceColor) q.instanceColor = o.instanceColor; sides.push([q, side]);
    });
    this.into(this.half, () => { this.r.compile(scene, this.camera); for (const [q, side] of sides) { const was = q.material.side; q.material.side = side; flat.children = [q]; this.r.compile(flat, this.camera, scene); q.material.side = was; q.material.needsUpdate = false; } });
  }
  // Surfaces that fill the whole picture. toScreen: the ones drawn straight to the screen
  passes(materials, toScreen = false) { const s = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2); for (const m of materials) s.add(new THREE.Mesh(g, m)); this.into(toScreen ? null : this.half, () => this.r.compile(s, this.camera)); g.dispose(); }
  // Waits until all of them are built. tell(share): how far along it is, 0 to 1
  async done(tell) { for (const t = performance.now(); performance.now() - t < 60000; await pause(12)) { const all = this.r.info.programs, n = all.filter((p) => p.isReady()).length; tell?.(n / Math.max(1, all.length)); if (n === all.length) return; } }
}