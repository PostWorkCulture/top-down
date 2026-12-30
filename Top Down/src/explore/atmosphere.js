// Time-of-day atmosphere (Day / Golden hour / Night / Cycle), night bike headlight, and subtle biome weather particles.
import * as THREE from 'three';
import { CRATER, placeAt } from './land.js';

const PRESETS = {
  day: {
    sunDir: [-0.56, 0.86, -0.42], sun: 0xffeccb, sunI: 2.9,
    hemiSky: 0xc4e0fb, hemiGround: 0x8a8052, hemiI: 0.82,
    back: 0x2b7f92, low: 0xa6d2f2, top: 0x1458b8, puff: 0xffffff, stars: 0, head: 0,
  },
  sunset: {
    sunDir: [-0.88, 0.32, 0.34], sun: 0xff9a52, sunI: 2.45,
    hemiSky: 0xf4a472, hemiGround: 0x5c4238, hemiI: 0.72,
    back: 0x27405e, low: 0xffa45c, top: 0x3b4488, puff: 0xffd2b0, stars: 0.25, head: 0.35,
  },
  night: {
    sunDir: [0.42, 0.78, 0.46], sun: 0x7ba4e8, sunI: 0.92,
    hemiSky: 0x2c4478, hemiGround: 0x181c28, hemiI: 0.52,
    back: 0x0b1628, low: 0x1a2b4c, top: 0x050917, puff: 0x2a3658, stars: 1.45, head: 1,
  },
};

const C1 = new THREE.Color(), C2 = new THREE.Color(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
const lerp = (a, b, t) => a + (b - a) * t;

export class Atmosphere {
  constructor(mode = 'day') {
    this.mode = mode; this.clock = 0; this.weatherT = 0;
    this.lamp = new THREE.PointLight(0xfff1c4, 0, 56, 1.4);
    this.lamp.castShadow = false;
    this.root = new THREE.Group(); this.root.add(this.lamp);
  }
  setMode(m) { this.mode = PRESETS[m] || m === 'cycle' ? m : 'day'; }

  // Sample current target lighting state (blends smoothly during cycle)
  sample() {
    if (this.mode !== 'cycle') return [PRESETS[this.mode], PRESETS[this.mode], 0];
    // 240-second cycle: Day -> Sunset -> Night -> Day
    const phase = ((this.clock / 240) % 1) * 3;
    const seq = [PRESETS.day, PRESETS.sunset, PRESETS.night, PRESETS.day];
    const i = Math.floor(phase), t = phase - i, s = t * t * (3 - 2 * t);
    return [seq[i], seq[i + 1], s];
  }

  update(dt, at, q) {
    this.clock += dt;
    const [A, B, t] = this.sample();
    const { scene, sun, hemi, sky, uniforms, fx } = at;
    if (sun) {
      sun.color.copy(C1.set(A.sun)).lerp(C2.set(B.sun), t);
      sun.intensity = lerp(A.sunI, B.sunI, t);
    }
    if (hemi) {
      hemi.color.copy(C1.set(A.hemiSky)).lerp(C2.set(B.hemiSky), t);
      hemi.groundColor.copy(C1.set(A.hemiGround)).lerp(C2.set(B.hemiGround), t);
      hemi.intensity = lerp(A.hemiI, B.hemiI, t);
    }
    if (uniforms?.uSun) {
      V1.set(...A.sunDir).normalize(); V2.set(...B.sunDir).normalize();
      uniforms.uSun.value.copy(V1).lerp(V2, t).normalize();
    }
    if (scene?.background?.isColor) scene.background.copy(C1.set(A.back)).lerp(C2.set(B.back), t);
    if (sky?.mesh) {
      const u = sky.mesh.material.uniforms;
      u.uLow.value.copy(C1.set(A.low)).lerp(C2.set(B.low), t);
      u.uTop.value.copy(C1.set(A.top)).lerp(C2.set(B.top), t);
      u.uPuff.value.copy(C1.set(A.puff)).lerp(C2.set(B.puff), t);
      u.uBack.value.copy(C1.set(A.back)).lerp(C2.set(B.back), t);
      u.uWarm.value.copy(C1.set(A.sun)).lerp(C2.set(B.sun), t);
      u.uStars.value = lerp(A.stars, B.stars, t);
      if (sky.haze) sky.haze.color.copy(u.uLow.value);
    }
    // Bike headlight ahead of the player at dusk & night
    const head = lerp(A.head, B.head, t);
    this.lamp.intensity = head * 26;
    this.lamp.visible = head > 0.02;
    if (this.lamp.visible && q) {
      this.lamp.position.set(q.x + Math.cos(q.h) * 8, q.y + 3.2, q.z + Math.sin(q.h) * 8);
    }

    // Subtle biome weather particles around the rider
    if (!fx || !q) return;
    this.weatherT -= dt;
    if (this.weatherT > 0) return;
    this.weatherT = 0.14;
    const place = placeAt(q.x, q.z)?.id;
    const rx = () => (Math.random() - 0.5) * 44, rz = () => (Math.random() - 0.5) * 44;
    if (place === 'snow') {
      fx.emit('snow', q.x + rx(), q.y + 10 + Math.random() * 8, q.z + rz(), -2.5, -3.5, 1.2, 0.55);
    } else if (place === 'volcano' || Math.hypot(q.x - CRATER.x, q.z - CRATER.z) < CRATER.r + 15) {
      if (Math.random() < 0.7) fx.emit('ember', q.x + rx(), q.y + 2 + Math.random() * 6, q.z + rz(), 1.2, 5.5, -0.8, 0.8);
    } else if (place === 'desert' && Math.random() < 0.45) {
      fx.emit('sand', q.x + rx(), q.y + 1.2, q.z + rz(), 4.5, 0.5, 1.5, 0.35);
    } else if ((place === 'beach' || q.y < 3.5) && Math.random() < 0.45) {
      fx.emit('spray', q.x + rx(), Math.max(0.5, q.y + 1.5), q.z + rz(), -1.5, 1.2, -1.5, 0.4);
    }
  }
}
