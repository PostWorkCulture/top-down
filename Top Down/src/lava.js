// Lava: a dark crust that drifts slowly, with fire showing in the cracks and in wide open patches. It lights itself (see light.js).
//   lava(noise, uniforms)                a material for anything flat
//   lavaSea(terrain, noise, uniforms)    lava wherever the land lies below 0, in place of water
import * as THREE from 'three';
import { GLOW } from './light.js';

export function lava(noise, uniforms, { hot = 1, land = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0605, roughness: 0.92, envMapIntensity: 0.15 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: noise }; s.uniforms.uTime = uniforms.uTime; if (land) { s.uniforms.uH = land.map; s.uniforms.uBox = land.box; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uNoise; uniform float uTime; varying vec3 vW; ${land ? 'uniform sampler2D uH; uniform vec4 uBox;' : ''}`)
      .replace('#include <emissivemap_fragment>', `{
        vec2 p = vW.xz; vec4 slow = texture2D(uNoise, p * .0085 + uTime * vec2(.0021, .0012)), bend = texture2D(uNoise, p * .02 - uTime * vec2(.0016, .0024));
        vec2 q = p + (vec2(slow.r, bend.r) - .5) * 26.;
        float net = texture2D(uNoise, q * .0125 + uTime * .0012).a, fine = texture2D(uNoise, q * .041 - uTime * .0017).a; // bright lines round the plates of crust
        float open = smoothstep(.6, .8, slow.r * .65 + bend.g * .12 + bend.r * .35);
        float fire = clamp(net * .95 + fine * .3 * (net + open) + open * .5, 0., 1.);
        ${land ? 'float deep = -texture2D(uH, (p - uBox.xy) / uBox.zw).r; fire *= smoothstep(.1, 1.6, deep + (bend.r - .5) * 1.4);' : ''}
        float beat = .9 + .1 * sin(uTime * .8 + slow.r * 12.);
        vec3 hotC = mix(vec3(.55, .035, .0), vec3(1., .2, .012), smoothstep(.12, .55, fire)); hotC = mix(hotC, vec3(1., .42, .06), smoothstep(.72, 1., fire));
        totalEmissiveRadiance += hotC * smoothstep(.05, .5, fire) * beat * ${(GLOW.lamp * hot).toFixed(2)};
      }`);
  };
  m.customProgramCacheKey = () => `lava ${hot} ${!!land}`; return m;
}
export function lavaSea(terrain, noise, uniforms) {
  const map = new THREE.DataTexture(new Float32Array(terrain.h), terrain.nx, terrain.nz, THREE.RedFormat, THREE.FloatType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const W = (terrain.nx - 1) * terrain.cell, D = (terrain.nz - 1) * terrain.cell, mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), lava(noise, uniforms, { land: { map: { value: map }, box: { value: new THREE.Vector4(terrain.x0, terrain.z0, W, D) } } }));
  mesh.position.set(terrain.x0 + W / 2, 0, terrain.z0 + D / 2); return mesh;
}
