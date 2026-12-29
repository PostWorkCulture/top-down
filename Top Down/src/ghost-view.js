// Draws the ghost in a time trial: the car that set your best lap, pale and see-through.
// Everything is drawn twice, first only its depth, so you never see the insides of the car.
import * as THREE from 'three';
import { Fleet, STYLES } from './car.js';
import { locate } from './track.js';
import { GARAGE } from './shape.js';

const CLOSE = 3, CLEAR = 9; // it fades away when it is right on top of you

export class GhostView {
  constructor(scene, envMap) {
    this.car = { id: 1, style: GARAGE[0], x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0, whirl: 0, yaw: 0, speed: 0, steer: 0, boost: 0, air: false, hit: 0, landed: 0, surf: 'tarmac', invuln: 0, size: 1, sizeT: 0, flat: 0, trick: 0, trickT: 0, heldT: 0, trickL: 1, loop: 0, fade: 1 };
    this.fleet = new Fleet([this.car], envMap, { glass: false }); this.root = this.fleet.root; this.k = { value: 0 }; this.pairs = [];
    const bodies = this.fleet.models.map((M) => M.body), wheels = Object.values(this.fleet.wheels);
    for (const mesh of [...bodies, ...wheels]) {
      const m = mesh.material, was = m.onBeforeCompile; m.transparent = true; m.customProgramCacheKey = () => 'ghost';
      m.onBeforeCompile = (s) => {
        was(s); s.uniforms.uGhost = this.k;
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGhost;').replace('#include <opaque_fragment>', `#include <opaque_fragment>
          { float edge = pow(1. - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0., 1.), 1.7), l = dot(gl_FragColor.rgb, vec3(.3, .55, .15));
            gl_FragColor = vec4(mix(gl_FragColor.rgb, vec3(.62, .86, 1.) * (l * .8 + .22), .62) + vec3(.5, .8, 1.) * edge * .5, uGhost * (.4 + .5 * edge)); }`);
      };
      const first = mesh.isInstancedMesh ? new THREE.InstancedMesh(mesh.geometry, m, mesh.instanceMatrix.count) : new THREE.Mesh(mesh.geometry, m);
      if (mesh.isInstancedMesh) { first.instanceMatrix = mesh.instanceMatrix; first.instanceColor = mesh.instanceColor; first.frustumCulled = false; this.root.add(first); } else mesh.add(first);
      mesh.castShadow = mesh.receiveShadow = false; first.renderOrder = 2.8; mesh.renderOrder = 2.9;
      first.onBeforeRender = () => { m.colorWrite = false; }; mesh.onBeforeRender = () => { m.colorWrite = true; }; this.pairs.push([mesh, first]);
    }
    this.root.visible = false; scene.add(this.root);
  }
  hide() { this.root.visible = false; this.k.value = 0; }
  // trial: the lap to show. c: you.
  update(dt, trial, c) {
    const G = this.car, on = !!trial && c.lap >= 0 && trial.pose(c.lapTime, G) && STYLES[G.style]; this.root.visible = !!on; if (!on) { this.k.value = 0; return; }
    if (!GARAGE.includes(G.style)) G.style = c.style; // a lap set in a car that is put away now: its ghost rides what you ride
    const near = Math.hypot(G.x - c.x, G.y - c.y, G.z - c.z), goal = Math.max(0.12, Math.min(1, (near - CLOSE) / (CLEAR - CLOSE))) * Math.max(0, G.fade);
    this.k.value += (goal - this.k.value) * Math.min(1, dt * 6);
    const T = trial.T, i = (this.at = locate(T, G.x, G.z, this.at || 0, 60)); G.tilt = G.air || Math.abs(G.y - T.high(i, (G.x - T.x[i]) * T.nx[i] + (G.z - T.z[i]) * T.nz[i])) > 1 ? 0 : Math.atan(T.lean[i] * (Math.cos(G.h) * T.nz[i] - Math.sin(G.h) * T.nx[i])); // leaning with the road
    this.fleet.update(0, G, dt); this.fleet.glow.visible = false; for (const [mesh, first] of this.pairs) { first.geometry = mesh.geometry; if (mesh.isInstancedMesh) first.count = mesh.count; }
  }
}
