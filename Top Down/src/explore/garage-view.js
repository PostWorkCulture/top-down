// What is painted at a garage: its name above the door, and the box on the ground in front, where you stop to change your bike
import * as THREE from 'three';
import { picture } from '../shapes.js';
import { THINGS, YARD } from './jumps.js';

const INK = '#17181d', PAPER = '#f6f0e2', GOLD = '#efb23a', N = 8; // N: into how many pieces the box is cut, to lie on the ground
const box = () => picture(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.lineJoin = 'miter'; for (const [w, c] of [[26, INK], [15, PAPER]]) { g.strokeStyle = c; g.lineWidth = w; for (let k = 0; k < 4; k++) { g.save(); g.translate(128, 128); g.rotate((k * Math.PI) / 2); g.beginPath(); g.moveTo(-110, -38); g.lineTo(-110, -110); g.lineTo(-38, -110); g.stroke(); g.restore(); } }
  g.save(); g.translate(128, 128); g.rotate(-Math.PI / 4); g.lineCap = 'round'; for (const [a, b, c] of [[40, 34, INK], [24, 19, GOLD]]) { g.strokeStyle = c; g.lineWidth = a; g.beginPath(); g.moveTo(-62, 0); g.lineTo(20, 0); g.stroke(); g.lineWidth = b; g.beginPath(); g.arc(46, 0, 25, 0.75, 5.53); g.stroke(); } g.restore();
  g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 700; k++) { const a = k * 2.39996, r = 170 * Math.sqrt((k + 0.5) / 700); g.globalAlpha = 0.2 + 0.45 * ((k * 0.618) % 1); g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 0.5 + ((k * 0.377) % 1) * 1.6, 0, 6.3); g.fill(); } // a little worn
});
function quads(list, map, look) { // list: [corners as x, y, z, u, v], four to a quad
  const g = new THREE.BufferGeometry(), idx = []; for (let o = 0; o < list.length; o += 4) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((p) => p.slice(0, 3)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap((p) => p.slice(3)), 2)); g.setIndex(idx); g.computeVertexNormals(); map.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, ...look })); m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function garages(w) {
  const root = new THREE.Group(), l = w.garages, H = 116, half = YARD.half, floor = [], names = [], tex = picture(512, l.length * H, (g) => l.forEach((G, k) => { const y = k * H; g.fillStyle = INK; g.fillRect(0, y, 512, H); g.fillStyle = PAPER; g.fillRect(6, y + 6, 500, H - 12); g.fillStyle = INK; g.fillRect(12, y + 12, 488, H - 24); g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 70; do { g.font = `${size}px "Rubik Dirt", "Rubik Solid", sans-serif`; size -= 3; } while (g.measureText(G.name.toUpperCase()).width > 450 && size > 24); g.fillText(G.name.toUpperCase(), 256, y + H / 2 + 3); }));
  l.forEach((G, k) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (const [a, b] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { const u = (i + a) / N, v = (j + b) / N, x = G.px + (u * 2 - 1) * half, z = G.pz + (v * 2 - 1) * half; floor.push([x, w.ground(x, z) + 0.06, z, u, 1 - v]); }
    const y = G.y + THINGS.garage.h + 1.35, z = G.z + THINGS.garage.l / 2 - 0.1, wide = 5.4, tall = 1.22, lean = 0.5; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) names.push([G.x + i * wide, y + j * tall * Math.cos(lean), z - j * tall * Math.sin(lean), i > 0 ? 1 : 0, 1 - (k + (j > 0 ? 0 : 1)) / l.length]);
  });
  const paint = quads(floor, box(), { transparent: true, depthWrite: false, roughness: 0.75, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }); paint.renderOrder = 0.6; const sign = quads(names, tex, { roughness: 0.55, side: THREE.DoubleSide }); sign.castShadow = true; root.add(paint, sign); return root;
}
