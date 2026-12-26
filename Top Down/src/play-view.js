// Draws the oil, shockwaves and crowd from play.js. Pickups and arrows are in gear-view.js.
import { Near } from './near.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DRIVERS } from './sim.js';
import { PLAY } from './play.js';
import { GearView } from './gear-view.js';
import { ADDS } from './light.js';

// A chunky toy person about 2.3 tall, arms up, split by colour group.
function personParts() {
  const at = (g, x, y, z, arm = 0) => { g.translate(x, y, z); g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(arm), 1)); return g; };
  const arm = (s) => at(new THREE.CapsuleGeometry(0.13, 0.52, 3, 8).rotateZ(-s * 0.45), s * 0.52, 1.62, 0, 1);
  return {
    shirt: mergeGeometries([at(new THREE.CapsuleGeometry(0.36, 0.42, 4, 12), 0, 1.05, 0), arm(-1), arm(1)]),
    skin: mergeGeometries([at(new THREE.SphereGeometry(0.37, 14, 10), 0, 1.86, 0), at(new THREE.SphereGeometry(0.16, 8, 6), -0.7, 2.02, 0, 1), at(new THREE.SphereGeometry(0.16, 8, 6), 0.7, 2.02, 0, 1)]),
    dark: mergeGeometries([at(new THREE.CapsuleGeometry(0.16, 0.42, 3, 8), -0.19, 0.36, 0), at(new THREE.CapsuleGeometry(0.16, 0.42, 3, 8), 0.19, 0.36, 0), at(new THREE.SphereGeometry(0.4, 14, 8, 0, 6.2832, 0, 1.5).rotateX(-0.35), 0, 1.92, -0.03)]),
  };
}

export class PlayView {
  constructor(play, uniforms, noise, models = {}) {
    this.play = play; this.root = new THREE.Group(); this.t = 0;
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.35, envMapIntensity: 0.6, ...o });

    this.gear = new GearView(play.gear, uniforms); this.root.add(this.gear.root);

    // Oil: a wobbly glossy blot with a rainbow sheen
    const blot = new THREE.PlaneGeometry(9.2, 9.2).rotateX(-Math.PI / 2);
    this.slicks = Array.from({ length: 14 }, () => {
      const m = new THREE.Mesh(blot, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7,
        uniforms: { uNoise: { value: noise }, uTime: uniforms.uTime, uSeed: { value: 0 }, uFade: { value: 0 } },
        vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv - .5; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D uNoise; uniform float uTime, uSeed, uFade; varying vec2 vU; varying vec3 vW; void main(){
          float n = texture2D(uNoise, vU * .3 + uSeed).r, d = length(vU) * 2. + (n - .5) * 1.1, r = uFade * .86; if (d > r) discard;
          float f = texture2D(uNoise, vU * .4 + uSeed * 2. + uTime * .006).r * 2.2 + d * 1.4;
          vec3 sheen = .5 + .5 * cos(6.2832 * (f + vec3(0., .33, .67)));
          vec3 c = vec3(.008,.007,.014) + sheen * sheen * vec3(.2,.13,.34) * smoothstep(.1, .8, d) + smoothstep(.2, 0., abs(d - r + .16)) * vec3(.2,.16,.3);
          gl_FragColor = vec4(c, .94 * smoothstep(0., .06, r - d)); }`,
      }));
      m.visible = false; m.renderOrder = 2.5; m.rotation.order = 'YZX'; this.root.add(m); return m;
    });

    // Shockwave rings
    const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.waves = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(flat, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: false, ...ADDS, uniforms: { uT: { value: 0 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform float uT; varying vec2 vU; void main(){ float d = length(vU), r = .12 + .84 * uT;
          float edge = smoothstep(r - .22, r, d) * smoothstep(r + .025, r, d), fill = smoothstep(r, 0., d) * .12;
          gl_FragColor = vec4(vec3(.35,1.5,2.2) * (edge * 1.3 + fill) * (1. - uT) , 1.); }`,
      }));
      m.scale.setScalar(19); m.visible = false; m.renderOrder = 4; m.userData.t = 9; this.root.add(m); return m;
    });

    // Crowd: three instanced meshes sharing one set of positions
    this.people = play.groups.filter((G) => !G.kind).flatMap((G) => G.people.map((p) => ({ p, G, ph: Math.random() * 6.28, hop: 5 + Math.random() * 4, s: 0.88 + Math.random() * 0.24 })));
    const N = this.people.length, parts = (models.crowd || personParts)(), pick = (list) => new THREE.Color(list[(Math.random() * list.length) | 0]);
    const palette = {
      shirt: DRIVERS.map((d) => d.color).concat(0xf6f4ee, 0xe0202a, 0x2c66d8),
      skin: [0xf2c6a0, 0xe0a578, 0xbd7c50, 0x8a5433, 0x5c3822],
      dark: [0x23242c, 0x33405e, 0x4a3020, 0x5a4632, 0x2b2b30, 0x7a5a34], ...models.crowdColors,
    };
    this.crowd = [];
    for (const k in parts) {
      const m = std({ roughness: 0.75, envMapIntensity: 0.35 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uTime = uniforms.uTime;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aArm; uniform float uTime;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wv = sin(uTime * 11. + instanceMatrix[3].x * 5.3 + instanceMatrix[3].z * 3.1); transformed.x += aArm * wv * .2 * max(0., position.y - 1.3); transformed.z += aArm * cos(uTime * 8. + instanceMatrix[3].x) * .12;');
      };
      const mesh = new THREE.InstancedMesh(parts[k], m, Math.max(1, N)); mesh.count = N;
      if (this.crowd[0]) mesh.instanceMatrix = this.crowd[0].instanceMatrix; else mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < N; i++) mesh.setColorAt(i, pick(palette[k]));
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.crowd.push(mesh); this.root.add(mesh);
    }
    this.close = N ? new Near(this.crowd) : null;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.v = new THREE.Vector3(); this.o = new THREE.Vector3(); this.sc = new THREE.Vector3();
  }

  // size: how far it reaches. wait: seconds before it sets off
  wave(e, size = 19, wait = 0) {
    const w = this.waves.reduce((a, b) => (b.userData.t > a.userData.t ? b : a));
    w.position.set(e.x, e.y + 0.4, e.z); w.scale.setScalar(size); w.userData.t = -wait; w.material.uniforms.uT.value = 1; w.visible = true;
  }

  update(dt, focus) {
    this.t += dt; const { t } = this, { T } = this.play;
    this.gear.update(dt);
    this.slicks.forEach((m, k) => {
      const s = this.play.slicks[k]; m.visible = !!s; if (!s) return;
      const i = s.i, u = m.material.uniforms;
      m.position.set(s.x, s.y + 0.09, s.z); m.rotation.order = 'YZX'; m.rotation.set(-Math.atan(T.wild[i] ? 0 : T.lean[i]), -Math.atan2(T.tz[i], T.tx[i]), Math.atan(T.slope[i]));
      u.uSeed.value = (s.id * 0.37) % 1; u.uFade.value = Math.min(1, s.age * 5, (PLAY.slickLife - s.age) * 0.7) * (1 - s.hits * 0.09);
    });
    for (const w of this.waves) if (w.visible) { w.userData.t += dt; if (w.userData.t < 0) continue; const k = w.userData.t / 0.5; w.material.uniforms.uT.value = 1 - (1 - Math.min(1, k)) ** 2; w.visible = k < 1; }

    if (!this.people.length) return;
    const { m, q, e, v, o, sc } = this;
    this.people.forEach(({ p, G, ph, hop, s }, i) => {
      if (this.ready && p.state === 'cheer' && (Math.abs(p.x - focus.x) > 110 || Math.abs(p.z - focus.z) > 110)) return;
      let y = p.y, mid = 1.05 * s, yaw = Math.PI / 2 - p.h;
      if (p.state === 'cheer') { y += Math.max(0, Math.sin(t * hop + ph)) * (0.12 + 0.55 * G.near); e.set(0, yaw + Math.sin(t * 1.3 + ph) * 0.2, Math.sin(t * hop * 0.5 + ph) * 0.09); }
      else if (p.state === 'fly') e.set(p.rx, yaw, p.rz);
      else if (p.state === 'down') { mid = 0.42 * s; e.set(-Math.PI / 2, yaw, 0); }
      else { const up = Math.min(1, p.t / 0.45); mid = (0.42 + 0.63 * up) * s; y += up >= 1 ? Math.abs(Math.sin(t * 13 + ph)) * 0.22 : 0; e.set(-Math.PI / 2 * (1 - up) + 0.15 * up, yaw, up >= 1 ? Math.sin(t * 13 + ph) * 0.13 : 0); }
      q.setFromEuler(e); o.set(0, -1.05 * s, 0).applyQuaternion(q); v.set(p.x + o.x, y + mid + o.y, p.z + o.z);
      this.close.set(i, m.compose(v, q, sc.setScalar(s)));
    });
    this.ready = true; this.close.update(focus);
  }
}
