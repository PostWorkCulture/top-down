// The five cups you race for, as toy-sized models: a paper cup, a tin mug, an egg cup, a tea cup
// and a proper gold one. Each stands on y = 0 and is about 4.5 tall. Drawn by stage.js.
import * as THREE from 'three';
import { shape, join, lathe, dense, curvy, ball, rod, ring, rbox, tube, kitMaterial, TAU, HALF } from '../shapes.js';

const DARK = 0x17181d;

// A takeaway coffee, in the stripes of its own cup page
function paper() {
  const side = (x, y) => (y > 2.62 && y < 2.8 ? 0xefb23a : y > 2.8 && y < 2.98 ? 0x1d5a43 : y > 2.98 && y < 3.16 ? 0xc4772f : 0xf6f0e2), LID = { c: 0x1d1e23, r: 0.34 }, KRAFT = { c: (x, y, z) => (Math.sin(Math.atan2(x, z) * 60) > 0 ? 0xb98c5c : 0xa97d4f), r: 0.85 };
  return [
    shape(new THREE.CylinderGeometry(1.66, 1.18, 3.5, 72, 60, true), { c: side, r: 0.6 }, 0, 1.8, 0), shape(rod(1.2, 0.1, 1.2, 48), { c: 0xf6f0e2, r: 0.6 }, 0, 0.06, 0), shape(new THREE.CylinderGeometry(1.52, 1.32, 1.42, 180, 1, true), KRAFT, 0, 1.62, 0), shape(ring(1.51, 0.035, 72), { c: 0x9a7046, r: 0.8 }, 0, 2.33, 0, HALF),
    shape(dense([[1.62, 3.42], [1.82, 3.44], [1.84, 3.62], [1.72, 3.7], [1.62, 3.98], [1.5, 4.04], [1.42, 3.94], [0, 3.92]], 0.06, 72), LID), shape(rbox(0.52, 0.07, 0.2, 0.03, 3), { c: 0x08080a, r: 0.6 }, 0, 3.96, 1.12),
  ];
}

// An enamel mug that has been on a few camping trips. Its id is still sippy, so saved cups carry on.
function sippy() {
  const chip = (x, y, z) => Math.sin(x * 23 + z * 17 + 3 * Math.sin(y * 7)) + Math.sin(y * 29 - x * 11) + Math.sin(z * 31 + y * 5) > 2.72, ENAMEL = { c: (x, y, z) => (y < 0.16 || chip(x, y, z) ? 0x1c2f57 : 0xf6f0e2), r: 0.22 }, BLUE = { c: 0x1c2f57, r: 0.24 };
  return [
    shape(dense([[0, 0], [1.5, 0], [1.62, 0.1], [1.66, 0.3], [1.76, 3.5], [1.68, 3.5], [1.6, 0.6]], 0.05, 96), ENAMEL), shape(ring(1.75, 0.1, 72), BLUE, 0, 3.52, 0, HALF),
    shape(tube([[1.68, 2.95, 0], [2.3, 3.08, 0], [2.78, 2.7, 0], [2.78, 1.6, 0], [2.4, 0.98, 0], [1.68, 0.86, 0]], 0.17, 40, 14), BLUE), shape(rod(1.62, 0.06, 1.62, 56), { c: 0x4a2a17, r: 0.1 }, 0, 3.05, 0),
  ];
}

function egg() {
  const cup = { c: (x, y) => (y < 0.5 || (y > 2.15 && y < 2.55) ? 0xffffff : 0x1c9fb0), r: 0.28 }, spot = (x, y, z) => (Math.sin(x * 9 + z * 6 + 2 * Math.sin(y * 3)) + Math.sin(y * 10 - x * 5 + 2 * Math.sin(z * 4)) > 1.72 ? 0xc98f5c : 0xf6dfc0);
  const a = Math.acos(0.62), rim = Math.sin(a) * 1.42, top = 3.05 + 0.62 * 1.42 * 1.22;
  return [
    shape(dense([[0, 0], [1.35, 0], [1.42, 0.16], [1.1, 0.36], [0.6, 0.66], [0.46, 1.05], [0.66, 1.45], [1.25, 1.85], [1.6, 2.5], [1.68, 2.95], [1.58, 3.02], [1.42, 2.7]], 0.08, 56), cup),
    shape(new THREE.SphereGeometry(1.42, 120, 72, 0, TAU, a, Math.PI - a).scale(1, 1.22, 1), { c: spot, r: 0.55 }, 0, 3.05, 0), // the top is sliced off
    shape(lathe([[rim - 0.02, -0.1], [rim, 0.03], [rim - 0.12, 0.07], [rim - 0.32, 0.02], [0, 0.02]], 48), { c: 0xffffff, r: 0.4 }, 0, top, 0), shape(ball(0.78, 32, 18).scale(1, 0.46, 1), { c: 0xffa51f, r: 0.16 }, 0, top + 0.02, 0),
    shape(rbox(0.62, 1.9, 0.44, 0.13, 4), { c: (x, y) => (Math.abs(x) > 0.24 ? 0x9a5a26 : y < -0.5 ? 0xffb43a : 0xe9b872), r: 0.8, g: 'crumb' }, 0.42, top + 0.72, -0.1, 0.12, 0.35, -0.42), // a soldier
  ];
}

function tea() {
  const CHINA = { c: 0xfdfaf2, r: 0.18 }, GOLD = { c: 0xf0b63a, r: 0.25, m: 0.7 }, blue = (x, y) => (y > 1.75 && y < 2.2 ? 0x2c5fd0 : 0xfdfaf2);
  const leaf = []; for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU, r = 1.99; leaf.push(shape(ball(0.13, 10, 8).scale(1.5, 1, 0.5), { c: 0xffe27a, r: 0.3 }, Math.sin(a) * r, 2.0, Math.cos(a) * r, 0, a, 0)); }
  return [
    shape(curvy([[0, 0.05], [1.2, 0.05], [1.3, 0.2], [2.2, 0.34], [2.95, 0.66], [3.02, 0.76], [2.9, 0.78], [2.1, 0.5], [1.1, 0.4], [0, 0.4]], 44, 64), CHINA), shape(ring(2.97, 0.05, 64), GOLD, 0, 0.77, 0, HALF),
    shape(dense([[0, 0.42], [0.95, 0.42], [1, 0.62], [1.35, 0.95], [1.78, 1.55], [2.02, 2.3], [2.12, 3.02], [2.05, 3.08], [1.98, 3.0], [1.84, 2.4]], 0.07, 64), { c: blue, r: 0.18 }), leaf, shape(ring(2.09, 0.055, 64), GOLD, 0, 3.05, 0, HALF),
    shape(rod(1.93, 0.06, 1.93, 56), { c: 0xa8551c, r: 0.12 }, 0, 2.72, 0), shape(tube([[1.9, 2.7, 0], [2.75, 2.85, 0], [3.1, 2.2, 0], [2.7, 1.45, 0], [1.62, 1.25, 0]], 0.17, 30, 12), CHINA),
    shape(tube([[-0.7, 2.75, 0.5], [-1.5, 3.5, 0.75], [-2.3, 4.25, 1.0]], 0.09, 16, 10), { c: 0xdde2ea, r: 0.2, m: 0.8 }), shape(ball(0.34, 20, 12).scale(1.3, 0.4, 1), { c: 0xdde2ea, r: 0.2, m: 0.8 }, -2.35, 4.32, 1.02, 0, 0.3, -0.7), // teaspoon
  ];
}

function gold() {
  const G = { c: 0xf0ab2a, r: 0.2, m: 0.8, e: 0.04 }, LIGHT = { c: 0xffe08a, r: 0.18, m: 0.6, e: 0.06 }, arm = (s) => shape(tube([[s * 1.55, 4.0, 0], [s * 2.35, 4.35, 0], [s * 2.75, 3.6, 0], [s * 2.2, 2.75, 0], [s * 1.0, 2.35, 0]], 0.17, 34, 12), G);
  const points = Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * TAU + HALF, r = k % 2 ? 0.27 : 0.62; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); });
  const star = (turn) => shape(new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.1, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(0.25).translate(0, 0, 1.56), { ...LIGHT, c: 0xffe9ae }, 0, 3.2, 0, 0, turn, 0); // leans out with the side of the bowl
  return [
    shape(rbox(2.9, 0.62, 2.9, 0.14, 4), { c: DARK, r: 0.3 }, 0, 0.31, 0), shape(rbox(2.3, 0.5, 2.3, 0.12, 4), { c: 0x34353d, r: 0.3 }, 0, 0.85, 0),
    shape(curvy([[0, 1.08], [0.95, 1.08], [0.9, 1.25], [0.42, 1.5], [0.28, 1.85], [0.42, 2.1], [0.95, 2.35], [1.5, 2.95], [1.72, 3.8], [1.8, 4.5]], 50, 64), G), shape(lathe([[1.8, 4.5], [1.7, 4.5], [1.5, 3.4], [0, 2.7]], 64), LIGHT), shape(ring(1.78, 0.1, 64), LIGHT, 0, 4.5, 0, HALF), shape(ring(0.36, 0.12, 40), LIGHT, 0, 1.85, 0, HALF),
    arm(1), arm(-1), star(0), star(Math.PI),
  ];
}

// A small picture of each cup, for the row to choose from and the trophy shelf: { id: address }
export function cupPictures(renderer, envMap, noise, size = 220) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 1, 60), rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, type: THREE.HalfFloatType }), flat = new THREE.WebGLRenderTarget(size, size), px = new Uint8Array(size * size * 4), out = {};
  scene.environment = envMap; scene.environmentIntensity = 0.5; const sun = new THREE.DirectionalLight(0xfff0d2, 2.7); sun.position.set(3, 10, 4.5); scene.add(sun, new THREE.HemisphereLight(0xcfe6ff, 0x8a8478, 1.05));
  cam.position.set(0.62, 0.36, 0.68).normalize().multiplyScalar(16.4); cam.position.y += 2.3; cam.lookAt(0, 2.3, 0); cam.updateMatrixWorld();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ vec4 c = texture2D(t, v); c.a = min(c.a, 1.); vec3 x = c.rgb / max(c.a, .001) * .8; x = x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); gl_FragColor = vec4(pow(clamp(x, 0., 1.), vec3(.4545)), c.a); }' })), paper = new THREE.Scene(); paper.add(quad);
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'), im = g.createImageData(size, size), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  for (const id of Object.keys(KINDS)) {
    const m = cupModel(id, noise, false), was = m.parent, at = m.position.clone(), turn = m.rotation.clone(); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); scene.add(m);
    renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(flat); renderer.render(paper, new THREE.Camera()); renderer.readRenderTargetPixels(flat, 0, 0, size, size, px);
    for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); g.putImageData(im, 0, 0); out[id] = cv.toDataURL();
    scene.remove(m); m.position.copy(at); m.rotation.copy(turn); was?.add(m);
  }
  renderer.setRenderTarget(null); renderer.setClearColor(color, alpha); rt.dispose(); flat.dispose(); quad.geometry.dispose(); quad.material.dispose(); return out;
}

const KINDS = { paper, sippy, egg, tea, gold }, SCALE = { egg: 0.84, tea: 1.04, gold: 0.98 }, made = {}; let kit = null, shut = null;
// The model for a cup. Locked ones are only a dark shape.
export function cupModel(id, noise, locked) {
  kit ||= kitMaterial(noise, { env: 0.9 }); shut ||= new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.55, envMapIntensity: 0.5 });
  const m = (made[id] ||= new THREE.Mesh(join(KINDS[id]()), kit)); m.scale.setScalar(SCALE[id] || 1); m.castShadow = m.receiveShadow = true; m.material = locked ? shut : kit; return m;
}
