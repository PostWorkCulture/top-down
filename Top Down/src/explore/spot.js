// The marker of a spawn point: painted on whatever is under it, with an arrow for the way you will face, and a pennant beside it to find it by
import * as THREE from 'three';
import { shape as S, join, picture, rod } from '../shapes.js';

const RINGS = 8, ROUND = 44, WIDE = 3.3, GOLD = 0xefb23a;
const paint = () => picture(256, 256, (g) => {
  g.translate(128, 128); const disc = (r, c) => { g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fillStyle = c; g.fill(); }; disc(124, '#17181d'); disc(116, '#f6f0e2'); disc(92, '#17181d'); g.globalCompositeOperation = 'destination-out'; disc(84, 'rgb(0 0 0 / .5)'); g.globalCompositeOperation = 'source-over';
  g.beginPath(); for (const [x, y] of [[66, 0], [-6, 58], [-34, 58], [6, 14], [-52, 14], [-52, -14], [6, -14], [-34, -58], [-6, -58]]) g.lineTo(x, y); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#17181d'; g.lineWidth = 13; g.stroke(); g.fillStyle = '#efb23a'; g.fill();
  g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 900; k++) { const a = k * 2.39996, r = 122 * Math.sqrt((k + 0.5) / 900); g.globalAlpha = 0.25 + 0.5 * ((k * 0.618) % 1); g.beginPath(); g.arc(Math.cos(a) * r + (k % 7) - 3, Math.sin(a) * r + (k % 5) - 2, 0.5 + ((k * 0.377) % 1) * 1.5, 0, 6.3); g.fill(); } // a little worn, as paint on dirt is
});

export class Spot {
  constructor(w, kit) {
    this.w = w; this.on = null; this.fall = 0; const n = (RINGS + 1) * (ROUND + 1), g = (this.geo = new THREE.BufferGeometry()), idx = []; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    for (let r = 0; r < RINGS; r++) for (let a = 0; a < ROUND; a++) { const o = r * (ROUND + 1) + a; idx.push(o, o + 1, o + ROUND + 1, o + ROUND + 1, o + 1, o + ROUND + 2); } g.setIndex(idx); const map = paint(); map.anisotropy = 8;
    this.disc = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.75, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 })); this.disc.receiveShadow = true; this.disc.renderOrder = 0.6; this.disc.frustumCulled = false;
    const f = new THREE.Shape(); f.moveTo(0, 0.5); f.lineTo(1.75, 0); f.lineTo(0, -0.5); this.flag = new THREE.Mesh(join(S(rod(0.07, 4, 0.055, 8), { c: 0xece7da, r: 0.7 }, 0, 1.9, 0), S(new THREE.ExtrudeGeometry(f, { depth: 0.06, bevelEnabled: false }), { c: GOLD, r: 0.7 }, 0.05, 3.3, -0.03)), kit); this.flag.castShadow = true;
    this.root = new THREE.Group(); this.root.add(this.disc, this.flag); this.root.visible = false;
  }
  // at: where it is, or null for nowhere
  set(at) {
    this.on = at; this.root.visible = !!at; if (!at) return; const { position: P, normal: Q, uv: U } = this.geo.attributes, c = Math.cos(at.h), s = Math.sin(at.h), high = (x, z) => Math.max(at.y - 2.5, Math.min(at.y + 2.5, this.w.floor(x, z, at.y + 1.2))); let k = 0;
    for (let r = 0; r <= RINGS; r++) for (let a = 0; a <= ROUND; a++, k++) { const q = (a / ROUND) * Math.PI * 2, R = (WIDE * r) / RINGS, u = Math.cos(q) * R, v = Math.sin(q) * R, x = at.x + u * c - v * s, z = at.z + u * s + v * c, e = 0.4; P.setXYZ(k, x, high(x, z) + 0.05, z); const nx = high(x - e, z) - high(x + e, z), nz = high(x, z - e) - high(x, z + e), l = Math.hypot(nx, 2 * e, nz); Q.setXYZ(k, nx / l, (2 * e) / l, nz / l); U.setXY(k, 0.5 + u / WIDE / 2, 0.5 + v / WIDE / 2); }
    P.needsUpdate = Q.needsUpdate = U.needsUpdate = true; const side = WIDE + 0.35, x = at.x + s * side, z = at.z - c * side; this.flag.position.set(x, high(x, z), z); this.y = this.flag.position.y; this.flag.rotation.y = -0.35; this.fall = 1;
  }
  // The pennant drops in from just above
  update(dt) { if (!this.on || !this.fall) return; this.fall = Math.max(0, this.fall - dt * 5.5); this.flag.position.y = this.y + this.fall * this.fall * 3.5; }
}
