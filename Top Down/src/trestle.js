// Legs under a road that is up in the air: the lattice of an old wooden rollercoaster, or a few stout posts. It works itself out from the
// road, all the way down to whatever is below (ground, or the bed of the sea), and stays clear of any other road on the way.
//   trestle(stage, { every, level, wide, splay, thick, c, brace, deep })
//   every  how far apart the pairs of legs are       level  how far apart the cross-beams are, going up: they line up all the way along
//   wide   how far out the legs start               splay  how far out they lean, for every step down
//   thick  how thick a leg is                       c      [colour at the top, colour far below], so that what is far down looks far down
//   sides  the side roads that are up in the air stand on legs too
//   brace  1 for a full lattice, 0 for posts and cross-beams only      deep  how far down the colour goes from the one to the other
import * as THREE from 'three';
import { runs } from './road.js';

const UP = new THREE.Vector3(0, 1, 0);
export function trestle(stage, { every = 9, level = 13, wide: wideOf = 9.4, splay = 0.15, thick = 0.95, c = [0xf1ece0, 0x8fa3ad], brace = 1, deep = 80, mat = null, sides = false } = {}) {
  const { T, height, group } = stage, tiles = new Map(), top = new THREE.Color(c[0]), foot = new THREE.Color(c[1]), roads = [];
  for (let j = 0; j < T.total; j += 3) if (!T.gap[j]) roads.push(j);
  // Would this beam run through another road? i: the road it belongs to
  const hits = (a, b, i) => { for (const j of roads) { const near = j < T.n && i < T.n ? Math.min((j - i + T.n) % T.n, (i - j + T.n) % T.n) < 45 : T.path[i] === T.path[j]; if (near) continue; const R = j < T.n ? 14 : 6.5; for (const f of [0, 0.5, 1]) { const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f; if (Math.abs(T.x[j] - x) < R && Math.abs(T.z[j] - z) < R && y > T.y[j] - 4 && y < T.y[j] + 9 && Math.hypot(T.x[j] - x, T.z[j] - z) < R) return true; } } return false; };
  const beam = (a, b, w, i) => { if (hits(a, b, i)) return; const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, k = `${Math.floor(x / 80)},${Math.floor(z / 80)}`; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push([a, b, w, T.y[i]]); };
  const bent = (i) => { // one pair of legs, with everything between them
    const wide = i < T.n ? wideOf + T.wide[i] : 4.4, out = { i, y: [], at: null }, tops = [-1, 1].map((s) => T.high(i, s * wide) - 2.9), feet = [-1, 1].map((s, q) => { let lat = wide, y = 0; for (let k = 0; k < 5; k++) { const o = s * lat; y = height(T.x[i] + T.nx[i] * o, T.z[i] + T.nz[i] * o) - 1; lat = wide + Math.max(0, tops[q] - y) * splay; } return y; });
    out.at = (s, y) => { const q = s < 0 ? 0 : 1, o = s * (wide + Math.max(0, tops[q] - y) * splay); return new THREE.Vector3(T.x[i] + T.nx[i] * o, y, T.z[i] + T.nz[i] * o); }; out.tops = tops; out.feet = feet;
    if (Math.min(...tops) - Math.max(...feet) < 2.5) return null; for (let y = Math.ceil((Math.max(...feet) + 3) / level) * level; y < Math.min(...tops) - 3; y += level) out.y.push(y); return out;
  };
  for (const [s, len] of runs(T, (i) => T.bridge[i] && !T.gap[i], sides)) {
    let last = null; const N = Math.max(1, Math.round(len / every)); for (let q = 0; q <= N; q++) {
      const at = s + Math.min(len - 1, Math.round((q / N) * (len - 1))), i = s < T.n ? at % T.n : at, B = bent(i); if (!B) { last = null; continue; }
      for (const [k, side] of [-1, 1].entries()) beam(B.at(side, B.feet[k]), B.at(side, B.tops[k]), thick, i);
      const rungs = [Math.max(...B.feet), ...B.y, Math.min(...B.tops)]; for (const y of B.y) beam(B.at(-1, y), B.at(1, y), thick * 0.62, i);
      if (brace) for (let k = 1; k < rungs.length; k++) { const a = (k + q) % 2 ? 1 : -1; if (rungs[k] - rungs[k - 1] > 4) beam(B.at(-a, rungs[k - 1]), B.at(a, rungs[k]), thick * 0.46, i); }
      if (last) for (const side of [-1, 1]) for (const y of B.y) if (last.y.includes(y)) { beam(last.at(side, y), B.at(side, y), thick * 0.55, i); if (brace && B.tops[side < 0 ? 0 : 1] - y > level * 0.7 && last.tops[side < 0 ? 0 : 1] - y > level * 0.7) { const up = ((y / level + q) & 1) === 0; beam(last.at(side, y + (up ? 0 : level * 0.98)), B.at(side, y + (up ? level * 0.98 : 0)), thick * 0.4, i); } }
      last = B;
    }
  }
  const geo = new THREE.BoxGeometry(1, 1, 1), m = mat || new THREE.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.35 }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), d = new THREE.Vector3(), mid = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(); let count = 0;
  for (const list of tiles.values()) {
    const mesh = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([a, b, w, y], k) => { d.copy(b).sub(a); const l = d.length() || 1; mid.copy(a).add(b).multiplyScalar(0.5); Q.setFromUnitVectors(UP, d.multiplyScalar(1 / l)); mesh.setMatrixAt(k, M.compose(mid, Q, S.set(w, l + w * 0.3, w))); const f = Math.min(1, Math.max(0, (y - mid.y) / deep)); mesh.setColorAt(k, col.copy(top).lerp(foot, f ** 0.7)); });
    mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh); count += list.length;
  }
  return count;
}
