// The room each track sits in, as car paint, glass and chrome mirror it. Every track used to mirror the same plain
// studio. Now the cars mirror a room made from the track's own look: an open sky, tall windows on the side the light
// comes from, lamps overhead in a dark room, a string of small lights, or the moon. Underneath is the table itself,
// from a small picture of the track taken from straight above. Only the cars use it. Everything else on a track
// still takes its soft light from the studio, so no track gets brighter or darker. LIGHT.md says the same.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Which room a track has. A look may say so itself with `room`; otherwise it goes by the track and its mood.
const KINDS = ['sky', 'window', 'lamps', 'string', 'moon'], OUTSIDE = { island: 'sky', golf: 'sky', picnic: 'sky', sandpit: 'sky', garden: 'moon', xmas: 'string' };
export const roomOf = (id, look) => look.room || OUTSIDE[id] || (look.mood === 'lamp' ? 'lamps' : look.mood === 'night' ? 'moon' : 'window');

const SHELL = `
uniform sampler2D tFloor; uniform vec4 uBox; uniform vec3 uSun, uTop, uLow, uLight, uFar, uRound, uMid; uniform float uKind, uGain, uHigh, uAxis; varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 19.) * .15; }
float pane(vec2 p, vec2 size, float soft) { vec2 q = smoothstep(size + soft, size - soft, abs(p)); return q.x * q.y; } // 1 inside a rectangle
float off(vec3 d, vec3 at) { return acos(clamp(dot(d, at), -1., 1.)); } // the angle between two directions
vec3 aim(float az, float el) { return vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); }
void main() {
  vec3 d = normalize(vDir), c;
  if (d.y < 0.) { // the table: the picture of the track, as it lies below the middle of it
    vec2 p = uMid.xz + d.xz * (uHigh / max(-d.y, .03)), uv = (p - uBox.xy) / (uBox.zw - uBox.xy); uv.y = 1. - uv.y;
    vec3 f = textureLod(tFloor, uv, 3.).rgb; f = mix(vec3(dot(f, vec3(.2126, .7152, .0722))), f, .35) * 1.3; // most of its colour taken out: a car on a red cloth is still the colour it was painted
    c = mix(uFar, f, pane(uv - .5, vec2(.5), .1));
  } else {
    float el = asin(d.y), da = mod(atan(d.z, d.x) - atan(uSun.z, uSun.x) + 3.14159, 6.28318) - 3.14159;
    if (uKind < .5) { // open sky: paler low down, a glow round the sun, a few clouds, and whatever stands round the track at the bottom
      c = mix(uLow, uTop, pow(d.y, .45));
      float s = max(dot(d, uSun), 0.); c += uLight * (pow(s, 5.) * 1. + pow(s, 40.) * 6.);
      c = mix(c, uLight * 1.7, smoothstep(.5, .72, cloud(d.xz / (d.y + .3) * 1.6 + 3.)) * smoothstep(.03, .3, d.y) * .9);
      c = mix(uRound, c, smoothstep(0., .12, d.y));
    } else if (uKind < 1.5) { // a room by day: three tall windows on the side the light comes from, and their light on the ceiling
      c = mix(uTop, uLow * (.55 + .45 * el), smoothstep(1., .86, el));
      float w = 0.; for (float k = -1.; k < 1.5; k += 1.) { vec2 q = vec2(da - k * .62, el - .5); w += pane(q, vec2(.2, .4), .02) * (1. - pane(vec2(q.x, 0.), vec2(.018, 1.), .008)) * (1. - pane(vec2(0., q.y - .05), vec2(1., .018), .008)); }
      c = mix(c, uLight * 16., w); vec2 g = vec2(da * cos(el), el - 1.15); c += uLight * 1.2 * exp(-dot(g, g) * 3.);
    } else if (uKind < 3.5) { // a dark room
      c = mix(uTop, uLow, smoothstep(1., .86, el)) + uLight * .35 * d.y * d.y; // and a little of the lamps' light on the ceiling
      if (uKind < 2.5) for (float k = -1.; k < 1.5; k += 1.) { float a = off(d, normalize(vec3(cos(uAxis) * k * .55, 1., sin(uAxis) * k * .55))); c += uLight * (18. * smoothstep(.15, .12, a) + 1.6 * exp(-a * a * 9.)); } // three lamps in a row overhead
      else for (float k = 0.; k < 18.; k += 1.) { // a string of small lights hung in loops, in five colours
        float az = k * .349, a = off(d, aim(az, .62 + .16 * sin(az * 3.))), n = mod(k, 5.);
        vec3 hue = n < .5 ? vec3(1., .86, .6) : n < 1.5 ? vec3(1., .2, .16) : n < 2.5 ? vec3(1., .7, .2) : n < 3.5 ? vec3(.25, 1., .4) : vec3(.3, .5, 1.);
        c += hue * (14. * smoothstep(.045, .03, a) + .7 * exp(-a * a * 60.)); }
    } else { // outside at night: the moon, and lanterns low down
      c = mix(uLow, uTop, pow(d.y, .6)); float a = off(d, uSun); c += uLight * (14. * smoothstep(.075, .06, a) + 2.2 * exp(-a * a * 3.5)); // a wide glow round the moon: most of the night's light is from there, and the rest of the sky stays dark
      for (float k = 0.; k < 5.; k += 1.) { float b = off(d, aim(k * 1.257 + .4, .16)); c += vec3(1., .62, .28) * (6. * smoothstep(.05, .035, b) + .5 * exp(-b * b * 30.)); }
    }
    c *= uGain;
  }
  gl_FragColor = vec4(c, 1.);
}`;

export class Room {
  constructor(renderer) { this.renderer = renderer; this.pm = new THREE.PMREMGenerator(renderer); }

  // The plain studio: what every track mirrored before, and what all but the cars still take their soft light from.
  studio() { const s = new RoomEnvironment(); this.plain = this.pm.fromScene(s, 0.04).texture; s.dispose(); return this.plain; }

  // How bright a flat roof comes out with nothing but this room to light it. The same sum the cars do. The roof is
  // dark grey, so that the answer stays far below the ceiling light.js puts on everything.
  light(env) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), px = new Float32Array(4);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(0.05, 0.05, 0.05), roughness: 1, metalness: 0, envMap: env }));
    scene.add(roof); cam.position.set(0, 5, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    const was = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(rt); this.renderer.render(scene, cam); this.renderer.readRenderTargetPixels(rt, 0, 0, 1, 1, px); this.renderer.setRenderTarget(was);
    rt.dispose(); roof.geometry.dispose(); roof.material.dispose(); return 0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2];
  }

  // The room for this track. scene: the track as built, before the cars are put in. Falls back to the studio if the
  // graphics card cannot do it.
  make(scene, look, T, id) {
    const R = this.renderer, was = R.getRenderTarget(), t0 = performance.now(); let floor = null, shell = null, first = null;
    try {
      // The track from straight above, small and soft: only its colours matter.
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, y1 = -Infinity; for (let i = 0; i < T.n; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); y1 = Math.max(y1, T.y[i]); }
      x0 -= 40; z0 -= 40; x1 += 40; z1 += 40; const mid = new THREE.Vector3((x0 + x1) / 2, y1, (z0 + z1) / 2), wide = x1 - x0, deep = z1 - z0;
      const above = new THREE.OrthographicCamera(-wide / 2, wide / 2, deep / 2, -deep / 2, 1, 900); above.position.set(mid.x, y1 + 300, mid.z); above.up.set(0, 0, -1); above.lookAt(mid.x, y1, mid.z);
      floor = new THREE.WebGLRenderTarget(128, 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      R.setRenderTarget(floor); R.render(scene, above); R.setRenderTarget(was);

      // The room's colours come from the track's look, with most of the colour taken out and each set to a brightness
      // of its own. A strongly coloured room would change what colour the cars look.
      const c = (hex) => new THREE.Color(hex), white = c(0xffffff), sky = c(look.hemi[0]), ground = c(look.hemi[1]), sun = c(look.sun[0]), back = c(look.background), kind = roomOf(id, look);
      const luma = (q) => 0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b, calm = (q, keep) => { const l = luma(q); return new THREE.Color(l + (q.r - l) * keep, l + (q.g - l) * keep, l + (q.b - l) * keep); }, at = (q, keep, level) => { const o = calm(q, keep); return o.multiplyScalar(level / Math.max(luma(o), 1e-3)); };
      const [top, low, light] = { // overhead, round the sides, and the lights themselves
        sky: [at(sky.clone().lerp(c(0x3f86e0), 0.62), 0.5, 0.42), at(sky.clone().lerp(white, 0.35), 0.35, 0.8), at(sun, 0.5, 1)],
        window: [at(sky, 0.3, 0.4), at(back.clone().lerp(ground, 0.35), 0.4, 0.26), at(sky.clone().lerp(sun, 0.5), 0.45, 1)],
        lamps: [at(back.clone().lerp(sky, 0.2), 0.4, 0.07), at(back.clone().lerp(sun, 0.2), 0.4, 0.12), at(sun, 0.6, 1)],
        string: [at(back.clone().lerp(sky, 0.2), 0.4, 0.07), at(back.clone().lerp(sun, 0.2), 0.4, 0.12), at(sun, 0.6, 1)],
        moon: [at(sky, 0.5, 0.05), at(sky, 0.5, 0.12), at(sun, 0.5, 1)],
      }[kind];
      const uniforms = { tFloor: { value: floor.texture }, uBox: { value: new THREE.Vector4(x0, z0, x1, z1) }, uMid: { value: mid }, uHigh: { value: Math.max(wide, deep) * 0.2 }, uSun: { value: new THREE.Vector3(...look.sunDir).normalize() },
        uTop: { value: top }, uLow: { value: low }, uLight: { value: light }, uFar: { value: calm(back, 0.35).multiplyScalar(1.3) }, uRound: { value: at(back, 0.35, 0.45) }, uKind: { value: KINDS.indexOf(kind) }, uGain: { value: 1 }, uAxis: { value: wide > deep ? 0 : Math.PI / 2 } };
      shell = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.ShaderMaterial({ uniforms, side: THREE.BackSide, depthTest: false, depthWrite: false, fragmentShader: SHELL,
        vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' }));
      const inside = new THREE.Scene(); inside.add(shell);
      // Made twice: once to see how much light it gives a roof, then again with the sky turned up or down until that
      // is what the studio gave. So the cars are as bright as they were, and only what they mirror has changed.
      first = this.pm.fromScene(inside, 0.03); const mine = this.light(first.texture), plain = this.light(this.plain);
      if (!(mine > 1e-4 && plain > 1e-4)) throw new Error('the room came out dark');
      uniforms.uGain.value = plain / mine; this.kind = kind; this.gain = plain / mine; this.texture = this.pm.fromScene(inside, 0.03).texture;
      this.took = performance.now() - t0; return this.texture;
    } catch (e) { console.warn('The cars mirror the plain studio:', e.message); R.setRenderTarget(was); return (this.texture = this.plain); }
    finally { floor?.dispose(); first?.dispose(); shell?.geometry.dispose(); shell?.material.dispose(); this.pm.dispose(); }
  }

  // A chrome ball that mirrors a room, to see what is in it: `scene.add(room.ball())`.
  ball(r = 6, env = this.texture) { return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.03, envMap: env })); }
}
