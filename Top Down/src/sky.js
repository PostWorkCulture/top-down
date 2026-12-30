// The sky, for when you look along the ground (gaze.js), and the haze that far country fades into. From the usual side neither can be seen: then the sky
// is not drawn and the haze is off, so all of this costs nothing until somebody swipes up. Below the horizon it turns into the plain background of the track.
import * as THREE from 'three';

// low, top: the colour at the horizon and overhead. puff: the clouds, and cover: how many. stars: how bright. haze: from how many metres, to how many, and how thick
const DAY = { low: 0xa6d2f2, top: 0x1458b8, puff: 0xffffff, cover: 0.52, stars: 0, haze: [220, 430, 0.8] };
export const SKIES = {
  island: DAY,
  explore: { ...DAY, haze: [195, 760, 0.9] },
  bigair: { ...DAY, low: 0xf4c890, top: 0x1c64be, puff: 0xfff7e8, cover: 0.45, haze: [260, 920, 0.85] },
  jungle: { ...DAY, low: 0x9fd0bc, top: 0x2f7cb0, haze: [170, 420, 0.75] },
  alpine: { ...DAY, low: 0xc2dcf4, top: 0x2462ba, cover: 0.4 },
  canyon: { ...DAY, low: 0xf0b878, top: 0x3a86cc, puff: 0xfff0dc, cover: 0.3 },
  dipper: { ...DAY, low: 0xffa45c, top: 0x4656b4, puff: 0xffd2b0, cover: 0.5, haze: [240, 430, 0.6] },
  treehouse: { ...DAY, low: 0xf4b566, top: 0x5a86c4, puff: 0xffe6c0, cover: 0.45 },
  volcano: { ...DAY, low: 0x7a3420, top: 0x1c1216, puff: 0x3a2622, cover: 0.75 },
  garden: { ...DAY, low: 0x1a2748, top: 0x050917, puff: 0x2a3658, cover: 0.25, stars: 1, haze: [260, 430, 0.5] },
  moon: { ...DAY, low: 0x07080c, top: 0x010103, cover: 0, stars: 1.6, haze: null },
  ultra: { ...DAY, low: 0xe2e4e7, top: 0xb4b8be, cover: 0, haze: [240, 430, 0.8] },
};
export const SHOWN = [0.62, 0.46]; // looking down more steeply than the first of these, in radians, there is no sky to be seen, and from the second on all of it is there

export class Sky {
  // look: what the track says about its light. Indoors there is none
  constructor(id, look, { noise, uTime, sun }) {
    const S = (this.S = SKIES[id] || null); this.amount = 0; this.mesh = null; if (!S) return; const c = (h) => ({ value: new THREE.Color(h) });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, toneMapped: false, fog: false,
      uniforms: { uNoise: { value: noise }, uTime, uSun: { value: sun }, uLow: c(S.low), uTop: c(S.top), uPuff: c(S.puff), uBack: c(look.background), uWarm: c(look.sun[0]), uCover: { value: S.cover }, uStars: { value: S.stars } },
      vertexShader: `varying vec3 vDir; void main(){ vec4 q = inverse(projectionMatrix) * vec4(position.xy, 1., 1.); vDir = transpose(mat3(viewMatrix)) * (q.xyz / q.w); gl_Position = vec4(position.xy, 1., 1.); }`,
      fragmentShader: `varying vec3 vDir; uniform sampler2D uNoise; uniform float uTime, uCover, uStars; uniform vec3 uSun, uLow, uTop, uPuff, uBack, uWarm;
        float puffs(vec2 u){ return texture2D(uNoise, u).r * .55 + texture2D(uNoise, u * 2.7 + .31).r * .29 + texture2D(uNoise, u * 6.9 + .73).r * .16; }
        void main(){
          vec3 d = normalize(vDir); float y = max(d.y, 0.), side = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5;
          vec3 c = mix(uLow, uTop, pow(min(1., y / .34), .7)); c = mix(c, uWarm * dot(uLow, vec3(.34)) * 1.25, .3 * side * side * side * (1. - min(1., y * 4.)));
          if (uCover > 0. && y > 0.) { // clouds lie flat over the country, so they crowd together towards the horizon
            vec2 u = d.xz / (y + .055) * .021 + uTime * vec2(.00035, .00016); float n = puffs(u), k = smoothstep(.62 - uCover * .32, .74 - uCover * .2, n), thick = smoothstep(.62 - uCover * .2, .86, puffs(u + uSun.xz * .012));
            c = mix(c, uPuff * mix(1., .72, thick) * mix(vec3(1.), uLow / max(max(uLow.r, max(uLow.g, uLow.b)), .001), .35), k * smoothstep(.0, .05, y) * .9);
          }
          if (uStars > 0.) { vec3 g = d * 190., i = floor(g), f = fract(g) - .5; float h = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453); c += vec3(.9, .95, 1.) * uStars * step(.982, h) * smoothstep(.34, .0, length(f)) * (h - .982) * 55. * smoothstep(-.02, .06, d.y); }
          gl_FragColor = vec4(mix(c, uBack, smoothstep(0., -.24, d.y)), 1.);
        }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; this.mesh.visible = false; // last of the solid things: only where nothing else is
    this.haze = S.haze && { color: new THREE.Color(S.low), from: S.haze[0], to: S.haze[1], most: S.haze[2] };
  }
  // steep: how steeply the camera looks down, in radians
  see(steep) { const u = Math.max(0, Math.min(1, (SHOWN[0] - steep) / (SHOWN[0] - SHOWN[1]))); this.amount = u * u * (3 - 2 * u); if (this.mesh) this.mesh.visible = this.amount > 0; }
}
