// Clean, sleek top-menu showcase: three real in-game 3D dirt bikes lined up in a staggered row
// half-racing away toward the background over a smooth studio gradient and soft floor shadows.
import * as THREE from 'three';
import { Fleet } from '../car.js';
import { GARAGE } from '../shape.js';

const racer = (style, x, z, h, yaw) => ({
  style, x, y: 0, z, h, pitch: 0.02, yaw, speed: 24, landed: 0, hit: 0,
  steer: yaw * 0.28, surf: 'tarmac', invuln: 0, boost: 0, air: false, whirl: 0,
});

// Pick the player's bike in the front/centre spot plus two crisp contrasting bikes beside it
function trio(pick) {
  const pool = [0, 2, 3, 5, 7, 8].filter((i) => GARAGE.includes(i) && i !== pick);
  const a = pool[0] ?? GARAGE[0];
  const b = pool[2] ?? pool[1] ?? GARAGE[1] ?? GARAGE[0];
  return [pick, a, b];
}

export class TitleScene {
  constructor(renderer, envMap) {
    this.r = renderer;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(24, 1, 1, 120);
    this.scene.environment = envMap;
    this.scene.environmentIntensity = 0.65;

    // Crisp studio lighting with clean soft shadows on an invisible ground plane
    const sun = (this.sun = new THREE.DirectionalLight(0xfff1d8, 2.75));
    sun.position.set(-5.5, 11, 8.5);
    sun.castShadow = true;
    const sm = document.body.classList.contains('touch') ? 1024 : 2048;
    sun.shadow.mapSize.set(sm, sm);
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 30 });
    const sky = new THREE.HemisphereLight(0xcbe2ff, 0x3a3e48, 1.05);
    const rim = new THREE.DirectionalLight(0xd6e8ff, 1.15);
    rim.position.set(8, 5, -9);
    this.scene.add(sun, sun.target, sky, rim);

    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.36 })
    );
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    // Three bikes in a clean staggered row half-racing away toward the back-right horizon
    this.bikes = [
      racer(GARAGE[0], -2.85, 1.85, -0.72, -0.45),
      racer(GARAGE[1] ?? GARAGE[0], 0.35, 0.15, -0.74, -0.52),
      racer(GARAGE[2] ?? GARAGE[0], 3.45, -1.65, -0.76, -0.48),
    ];
    this.fleet = new Fleet(this.bikes, envMap);
    this.scene.add(this.fleet.root);

    // Smooth full-screen studio gradient backdrop composited behind the 3D bikes (matches Stage.js)
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
    this.mirror = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
    this.u = {
      tScene: { value: this.rt.texture },
      tMirror: { value: this.mirror.texture },
      uTop: { value: new THREE.Color(0x0d121d) },
      uMid: { value: new THREE.Color(0x1f2838) },
      uBot: { value: new THREE.Color(0x12151e) },
      uGlow: { value: new THREE.Color(0xe6ad3a) },
    };
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `
        uniform sampler2D tScene, tMirror;
        uniform vec3 uTop, uMid, uBot, uGlow;
        varying vec2 v;
        vec3 film(vec4 c){
          vec3 x = c.rgb / max(min(c.a, 1.), .001) * .88;
          return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14), 0., 1.), vec3(.4545));
        }
        void main(){
          // Rich, smooth studio horizon gradient (in sRGB so dark themes stay luminous and readable!)
          float up = smoothstep(.38, 1., v.y);
          float dn = smoothstep(.42, 0., v.y);
          vec3 bg = mix(uMid, uTop, up);
          bg = mix(bg, uBot, dn);
          // Soft studio backlight halo directly behind the 3 bikes so helmets & tires pop cleanly
          vec2 d = (v - vec2(.73, .50)) * vec2(1.15, 1.9);
          float halo = exp(-dot(d, d) * 2.4);
          bg += mix(vec3(.24, .28, .35), uGlow, .38) * halo * .42;
          // Crisp glossy studio floor reflection underneath the bikes
          vec4 m = texture2D(tMirror, v);
          bg = mix(bg, film(m), clamp(m.a, 0., 1.) * .28 * smoothstep(.04, .34, v.y) * (1. - smoothstep(.36, .62, v.y)));
          // Foreground 3D bikes + grounded contact shadows
          vec4 c = texture2D(tScene, v);
          gl_FragColor = vec4(mix(bg, film(c), clamp(c.a, 0., 1.)), 1.);
        }`,
    });
    this.paper = new THREE.Scene();
    this.paper.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    this.flat = new THREE.Camera();

    this.w = 0; this.h = 0; this.dpr = 1;
    this.style = -1;
    this.posed = false;
    this.shadowDirty = true;
    this.clearColor = new THREE.Color();
  }

  setStyle(index, theme) {
    if (theme) {
      // Work in sRGB values directly for the 2D studio gradient shader so dark bike themes stay rich & well-lit
      const parse = (hex, fb) => {
        const s = (hex || fb).replace('#', '');
        return new THREE.Color(parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255);
      };
      const base = parse(theme.flood, '#1c2434');
      const accent = parse(theme.type || theme.s1, '#e6ad3a');
      this.u.uTop.value.setRGB(0.08, 0.11, 0.17).lerp(base, 0.35);
      this.u.uMid.value.setRGB(0.24, 0.28, 0.36).lerp(base, 0.32);
      this.u.uBot.value.setRGB(0.07, 0.09, 0.13).lerp(base, 0.25);
      this.u.uGlow.value.copy(accent);
    }
    if (index === this.style) return;
    this.style = index;
    const ids = trio(index);
    // Keep the player's chosen bike in the prominent front-centre slot (index 1)
    this.bikes[0].style = ids[1];
    this.bikes[1].style = ids[0];
    this.bikes[2].style = ids[2];
    this.posed = false;
  }

  resize(w, h, dpr) {
    if (!(w > 0 && h > 0)) return;
    const cap = Math.min(dpr, Math.sqrt(3.2e6 / Math.max(1, w * h)));
    if (this.w === w && this.h === h && Math.abs(this.dpr - cap) < 0.01) return;
    this.w = w; this.h = h; this.dpr = cap;
    const W = Math.max(4, Math.round(w * cap)), H = Math.max(4, Math.round(h * cap));
    this.rt.setSize(W, H);
    this.mirror.setSize(Math.max(4, W >> 1), Math.max(4, H >> 1));
  }

  render() {
    if (!this.w || !this.h) return;
    if (!this.posed) {
      // Settle suspension & slight cornering lean cleanly in place
      for (let step = 0; step < 6; step++) {
        for (let i = 0; i < this.bikes.length; i++) this.fleet.update(i, this.bikes[i], 0.05);
      }
      this.posed = true;
      this.shadowDirty = true;
    }
    const { r, cam, w, h } = this, a = w / h, tall = w < h * 0.9;
    cam.aspect = a;
    if (tall) {
      cam.position.set(-1.5, 4.6, 22.5);
      cam.lookAt(0.2, 1.15, 0.0);
      cam.setViewOffset(w, h, 0, h * 0.18, w, h);
    } else {
      // Clean wide 3/4 rear-side hero framing: all 3 bikes & helmets fit comfortably in the right half!
      cam.position.set(-2.5, 3.9, 24.2);
      cam.lookAt(0.25, 1.25, -0.05);
      cam.setViewOffset(w, h, -w * 0.242, h * 0.02, w, h);
    }
    cam.updateProjectionMatrix();

    const color = r.getClearColor(this.clearColor), alpha = r.getClearAlpha(), auto = r.autoClear;
    r.autoClear = true;
    r.setClearColor(0, 0);
    r.shadowMap.needsUpdate = this.shadowDirty;
    this.shadowDirty = false;
    r.setRenderTarget(this.rt);
    r.render(this.scene, cam);

    // Subtle soft reflection pass (same technique as Stage.js)
    this.fleet.root.scale.y = -1;
    this.floor.visible = false;
    r.shadowMap.needsUpdate = false;
    r.setRenderTarget(this.mirror);
    r.render(this.scene, cam);
    this.fleet.root.scale.y = 1;
    this.floor.visible = true;

    r.setRenderTarget(null);
    r.render(this.paper, this.flat);
    r.setClearColor(color, alpha);
    r.autoClear = auto;
    r.shadowMap.needsUpdate = true;
  }
}
