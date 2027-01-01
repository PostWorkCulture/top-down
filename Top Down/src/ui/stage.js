// The showroom: a colour, giant lettering, and a real car in front of it. Cars also get a
// picture behind them (backdrops.js), and a theme with `gloss` reflects the car in the floor.
// Used for choosing a car, choosing a map and the results. It draws straight to the
// screen instead of the race, so the race costs nothing while it is up.
import * as THREE from 'three';
import { Fleet } from '../car.js';
import { GARAGE } from '../shape.js';
import { cupModel } from './cups.js';
import { backdrop } from './backdrops.js';

const FACE = '"Rubik Dirt", "Rubik Solid", sans-serif', SOLID = '"Rubik Solid", sans-serif'; // capitals only, see style.css. Your place in the race is solid, like everywhere else
const ease = (t) => 1 - (1 - t) ** 3;
const WIPE = 0.62, IN = 0.85, OUT = 0.5; // seconds

const parked = () => ({ style: GARAGE[0], x: 0, y: 0, z: 0, h: 0, pitch: 0, yaw: 0, speed: 0, landed: 0, hit: 0, steer: 0, surf: 'tarmac', invuln: 0, boost: 0, air: false, whirl: 0 });

export class Stage {
  constructor(renderer, envMap, noise) {
    this.r = renderer; this.noise = noise; this.cup = this.gone = null; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(22, 1, 1, 90);
    this.scene.environment = envMap; this.scene.environmentIntensity = 0.5;
    const sun = (this.sun = new THREE.DirectionalLight(0xfff0d2, 2.7)); sun.position.set(3, 10, 4.5); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.34 })); this.floor.receiveShadow = true;
    this.sky = new THREE.HemisphereLight(0xcfe6ff, 0x8a8478, 1.05); this.show = null; this.scene.add(sun, sun.target, this.sky, this.floor);
    this.now = parked(); this.old = parked(); this.fleet = new Fleet([this.now, this.old], envMap); this.scene.add(this.fleet.root);

    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
    const u = (this.u = {
      tCar: { value: this.rt.texture }, uSize: { value: new THREE.Vector2(1, 1) }, uWipe: { value: 1 }, uGap: { value: 1 },
      uFlood: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uStripe: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
      tOld: { value: null }, tNew: { value: null }, tMirror: { value: null }, uMirror: { value: 0 },
    });
    // Everything inside the moving circle is the new screen, everything outside the old one.
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: u,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D tCar, tOld, tNew, tMirror; uniform vec2 uSize; uniform float uWipe, uGap, uMirror; uniform vec3 uFlood[2], uStripe[3]; varying vec2 v;
        vec3 film(vec4 c){ vec3 x = c.rgb / max(min(c.a, 1.), .001) * .8; return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14), 0., 1.), vec3(.4545)); }
        void main(){
          vec2 p = vec2(v.x, 1. - v.y) * uSize; float R = 1.25 * max(uSize.x, uSize.y), reach = R - sqrt(R * R - uSize.y * uSize.y * 1.103) + 60. * uGap;
          float edge = mix(-70. * uGap, uSize.x + reach + 4., uWipe), d = length(p - vec2(edge - R, uSize.y * 1.05)) - R;
          vec4 p0 = texture2D(tOld, v), p1 = texture2D(tNew, v); vec3 a = mix(uFlood[0], p0.rgb, p0.a), b = mix(uFlood[1], p1.rgb, p1.a);
          float w = 16. * uGap; vec3 s = mix(mix(uStripe[0], uStripe[1], smoothstep(-.7, .7, d + 2. * w)), uStripe[2], smoothstep(-.7, .7, d + w)); // three stripes
          vec3 bg = mix(b, a, smoothstep(-.7, .7, d)); if (uWipe < 1.) bg = mix(bg, s, smoothstep(-.7, .7, d + 3. * w) * (1. - smoothstep(-.7, .7, d)));
          if (uMirror > 0.) { vec4 m = texture2D(tMirror, v); bg = mix(bg, film(m), clamp(m.a, 0., 1.) * uMirror * smoothstep(.04, .30, v.y)); }
          vec4 c = texture2D(tCar, v); gl_FragColor = vec4(mix(bg, film(c), clamp(c.a, 0., 1.)), 1.);
        }`,
    });
    this.paper = new THREE.Scene(); this.paper.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)); this.flat = new THREE.Camera();
    this.words = [0, 1].map(() => { const cv = document.createElement('canvas'), t = new THREE.CanvasTexture(cv); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { cv, t, text: '' }; });
    this.t = 9; this.wipe = 9; this.spin = 0; this.drag = 0; this.idle = 0; this.view = { x: 0.5, y: 0.58, size: 0.5 }; this.home = false; this.leaving = false; this.party = 0;
    this.cur = null;
  }

  // Changes the colour, lettering and car. `view` places the car: x and y across the
  // screen, size as a share of the width. cup: { id, locked }, shown instead of a car.
  // stay: only the lettering changes, whatever is on show stays where it is.   art: with the car's picture behind it.
  set({ theme, text, style = null, cup = null, show = null, view, instant = false, party = false, stay = false, art = false }) {
    if (view) this.view = view;
    const u = this.u, now = this.cur || { theme, text: '' }, col = (v, c) => { const k = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); v.set(k.r, k.g, k.b); };
    this.words.reverse(); Object.assign(this.words[1], { text: text && text.toUpperCase(), theme, art: style !== null && art ? theme.art : null }); this.write(this.words[1]);
    u.tOld.value = this.words[0].t; u.tNew.value = this.words[1].t;
    col(u.uFlood.value[0], now.theme.flood); col(u.uFlood.value[1], theme.flood); [theme.s1, theme.s2, theme.s3].forEach((c, i) => col(u.uStripe.value[i], c));
    this.floor.material.color.setStyle(theme.shade).multiplyScalar(0.12);
    this.wipe = instant ? WIPE : 0; u.uWipe.value = instant ? 1 : 0; this.cur = { theme, text }; this.party = party ? 1 : 0; if (stay) return;
    if (this.show !== show) { if (this.show) { this.scene.remove(this.show.group); this.show.stop(); } this.show = show; if (show) this.scene.add(show.group); const s = show ? 14 : 7; Object.assign(this.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: show ? 44 : 26 }); this.sun.shadow.camera.updateProjectionMatrix(); this.sun.position.set(3, 10, 4.5).multiplyScalar(show ? 2 : 1); this.sun.intensity = show ? 2.2 : 2.7; this.sky.intensity = show ? 0.8 : 1.05; this.sky.color.setHex(0xcfe6ff); }
    if (this.gone) this.scene.remove(this.gone); this.gone = instant || show ? null : this.cup; if (this.gone) { this.goneT = 0; this.goneX = this.gone.position.x; } else if (this.cup) this.scene.remove(this.cup);
    this.cup = cup ? cupModel(cup.id, this.noise, cup.locked) : null; if (this.cup) { if (this.gone === this.cup) this.gone = null; this.scene.add(this.cup); this.cup.position.set(-16, 0, 0); }
    // The last car drives off as the next one arrives.
    if (this.home && !this.leaving && !instant) { const o = this.fleet.models[0]; Object.assign(this.old, this.now); this.outT = 0; this.outX = this.now.x; this.fleet.models[0] = this.fleet.models[1]; this.fleet.models[1] = o; }
    else if (instant || !this.home) this.outT = 9;
    this.home = style !== null; this.leaving = false; this.t = 0; this.spin = 0; this.drag = 0; this.idle = 0;
    if (style !== null) { const v0 = 48 / IN, m0 = this.fleet.models[0]; Object.assign(this.now, parked(), { style, x: -16, speed: v0 }); m0.lastV = v0; m0.acc = 0; m0.pop = 0; }
  }
  // The car sets off with its turbo lit.
  launch() { if (!this.home || this.leaving) return; Object.assign(this.old, this.now); const m = this.fleet.models; [m[0], m[1]] = [m[1], m[0]]; this.outT = 0; this.outX = this.now.x; this.leaving = true; }
  turn(dx) { this.drag = dx * 0.011; this.spin += this.drag; this.idle = 0; }

  resize(w, h, dpr) {
    if (!(w > 0 && h > 0)) return;
    if (this.w === w && this.h === h && this.dpr === dpr) return;
    this.w = w; this.h = h; this.dpr = dpr; const W = Math.max(4, Math.round(w * dpr)), H = Math.max(4, Math.round(h * dpr));
    this.rt.setSize(W, H); this.u.uSize.value.set(W, H); this.u.uGap.value = dpr;
    for (const q of this.words) this.write(q);
  }
  // Lettering as big as the space allows, on two lines when the screen is tall.
  write(q) {
    if (!this.w) return;
    const { cv } = q, W = Math.round(this.w * this.dpr), H = Math.round(this.h * this.dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; q.t.dispose(); }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); q.t.needsUpdate = true; if (!q.text) return;
    if (q.art) { g.fillStyle = q.theme.flood; g.fillRect(0, 0, W, H); backdrop(g, q.art, W, H, this.view, q.theme.flood); }
    const v = this.view, tall = this.w < this.h * 0.9, lines = (v.split ?? tall) && / |-/.test(q.text) ? q.text.split(/[ ]|(?<=-)/) : [q.text];
    const room = W * (q.art ? (tall ? 0.72 : v.words ? v.words * 0.82 : 0.50) : (v.words || 0.88)), max = H * (q.art ? (v.high ? v.high * 0.68 : 0.15) : (v.high || (lines.length > 1 ? 0.17 : 0.34)));
    const face = /^\d/.test(q.text) ? SOLID : FACE; g.font = `100px ${face}`; const wide = Math.max(...lines.map((s) => g.measureText(s).width)), size = Math.min((room / wide) * 100, max);
    g.font = `${size}px ${face}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = q.theme.type;
    g.save(); if (q.art) g.globalAlpha = q.theme.alpha ?? 0.26;
    const pair = v.gap && q.text.split(' '); if (pair?.length === 2) { // one word each side of what is on show
      const side = (W * (v.words - v.gap)) / 2, s = Math.min((side / Math.max(...pair.map((p) => g.measureText(p).width))) * size, max); g.font = `${s}px ${face}`; pair.forEach((p, i) => { g.textAlign = i ? 'left' : 'right'; g.fillText(p, W * (v.x + (i ? 0.5 : -0.5) * v.gap), H * v.base); }); g.restore(); return;
    }
    // A long name comes out smaller, so it moves up out of the car's way; showroom car names sit cleanly above the rider's helmet
    const tx = q.art && !tall && v.tx === 0.5 ? 0.40 : (v.tx ?? v.x), by = (v.base || v.y - (tall ? 0.13 : 0.1)) - (q.art ? (tall ? 0.068 : 0.173) : 0);
    g.translate(W * tx, H * by - (q.art ? (max - size) * 0.35 : 0)); lines.forEach((s, i) => g.fillText(s, 0, (i - lines.length + 1) * size * 0.86));
    g.restore();
  }

  update(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; this.wipe += dt; this.outT = (this.outT ?? 9) + dt; this.idle += dt;
    this.u.uWipe.value = Math.min(1, ease(Math.min(1, this.wipe / WIPE)) * 0.35 + (this.wipe / WIPE) * 0.65);
    const c = this.now, o = this.old, F = this.fleet;
    if (this.home && !this.leaving) {
      const k = Math.min(1, this.t / IN), x = -16 * (1 - ease(k)); c.speed = k < 1 ? (48 / IN) * (1 - k) ** 2 : 0; c.x = x;
      c.steer += ((k >= 1 ? 0.55 : 0) - c.steer) * Math.min(1, dt * 7);
      if (k >= 1) { if (this.idle > 0.15) { this.drag *= Math.exp(-3 * dt); this.spin += this.drag; } if (this.idle > 2.5 || this.party) this.spin += dt * (this.party ? 0.7 : 0.28) * Math.min(1, this.party ? this.t - IN : this.idle - 2.5); }
      c.h = this.spin; c.boost = this.party && this.t % 3.4 > 2.6 ? 1 : 0;
      F.update(0, c, dt);
    } else { c.x = 60; F.update(0, c, dt); }
    if (this.outT < OUT + 0.3) { const k = this.outT / OUT; o.x = this.outX + 19 * k * k; o.speed = (38 * k) / OUT; o.boost = 1; o.steer = 0; o.h = Math.atan2(Math.sin(o.h), Math.cos(o.h)) * Math.exp(-14 * dt); } else { o.x = 60; o.boost = 0; o.speed = 0; }
    F.update(1, o, dt);
    // Cups slide in like glasses along a bar, leaning into it, then turn slowly on the spot.
    if (this.cup) { const q = this.cup, k = Math.min(1, this.t / IN), x = -16 * (1 - ease(k)), v = dt > 0 ? (x - q.position.x) / dt : 0; q.position.x = x; q.rotation.set(0, (this.turnT = (this.turnT || 0) + dt * (k < 1 ? 1.6 : this.party ? 1.1 : 0.42)), Math.min(0.16, v * 0.006) * (1 - k)); }
    if (this.gone) { this.goneT += dt; const k = this.goneT / OUT; this.gone.position.x = this.goneX + 19 * k * k; this.gone.rotation.z = -0.12 * Math.min(1, k * 2); if (k > 1.4) { this.scene.remove(this.gone); this.gone = null; } }
    if (this.show) { this.show.update(dt); const k = this.show.flash; this.sky.intensity = 0.8 + 1.5 * k; this.sky.color.setHex(0xcfe6ff); if (k > 0.01) this.sky.color.lerp(this.show.glow, 0.75 * Math.min(1, k * 1.6)); } // every burst lights up the podium
  }

  render() {
    if (!this.w || !this.h) return;
    const { r, cam, view: v, w, h } = this, a = w / h, tan = Math.tan((cam.fov * Math.PI) / 360);
    const tall = Math.max(6.6 / v.size / a, 6.2), D = tall / (2 * tan); // the car is about 6.6 across
    const eye = v.look || 1.1; cam.aspect = a; cam.position.set(...(v.dir || [0.62, 0.4, 0.68])).normalize().multiplyScalar(D); cam.position.y += eye; cam.near = D - 25 > 1 ? D - 25 : 1; cam.far = D + 60; cam.lookAt(0, eye, 0); this.show?.size((h * this.dpr) / (2 * tan));
    cam.setViewOffset(w, h, (0.5 - v.x) * w, (0.5 - v.y) * h, w, h);
    const color = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.autoClear;
    r.shadowMap.needsUpdate = true; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.render(this.scene, cam);
    const gloss = this.cur?.theme.gloss || 0; this.u.uMirror.value = gloss;
    if (gloss) { // the car again, upside down, at half the size so it comes out soft
      const m = (this.mirror ||= new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType })), F = this.fleet, mw = Math.max(4, this.rt.width >> 1), mh = Math.max(4, this.rt.height >> 1); if (m.width !== mw || m.height !== mh) m.setSize(mw, mh); this.u.tMirror.value = m.texture;
      F.root.scale.y = -1; this.floor.visible = false; if (this.cup) this.cup.visible = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(m); r.render(this.scene, cam); F.root.scale.y = 1; this.floor.visible = true; if (this.cup) this.cup.visible = true;
    }
    r.setRenderTarget(null); r.render(this.paper, this.flat); r.setClearColor(color, alpha); r.autoClear = auto; r.shadowMap.needsUpdate = true;
  }
}
