// Keeps the eye on the road. Away from it colours get softer and darker, and patterns fade a little into one another (not much: you can ride there, and it must look sharp), so the road, the
// cars and the way across open ground stand out on even the most colourful map. In a map file, calm: 0 to 1 sets how much (0.5 if left out).
// The distance to the road is worked out once, as a small picture seen from above, and read in world-pass.js.
import * as THREE from 'three';

const SIZE = 256, NEAR = 1, FAR = 15; // full colour until NEAR units past the edge of the road, at its calmest from FAR

// How far each spot is from the nearest road or way through, 0 beside it to 1 far off: { data, box: [west, north, width, depth] }
export function distances(T) {
  const total = T.x.length, at = []; // [x, z, half width]. On open ground, all three of the rivals' lines and well to each side, so nobody driving fades away
  for (let i = 0; i < total; i += 2) { const Y = i < T.n && T.wayOf?.[i] >= 0 ? T.ways[T.wayOf[i]] : null; if (!Number.isFinite(T.x[i])) continue; for (const off of Y ? [0, ...Y.lat.map((l) => l[(i - Y.from + T.n) % T.n])] : [0]) at.push([T.x[i] + T.nx[i] * off, T.z[i] + T.nz[i] * off, Y ? 14 : i < T.n ? 8.5 + (T.wide?.[i] || 0) : 5]); }
  let w = 1e9, e = -1e9, n = 1e9, s = -1e9; for (const [x, z] of at) { w = Math.min(w, x); e = Math.max(e, x); n = Math.min(n, z); s = Math.max(s, z); }
  const m = FAR + 24, box = [w - m, n - m, e - w + m * 2, s - n + m * 2], dx = box[2] / SIZE, dz = box[3] / SIZE, best = new Float32Array(SIZE * SIZE).fill(1e9);
  for (const [x, z, half] of at) {
    const R = half + FAR + 4, c0 = Math.max(0, Math.floor((x - R - box[0]) / dx)), c1 = Math.min(SIZE - 1, Math.ceil((x + R - box[0]) / dx)), r0 = Math.max(0, Math.floor((z - R - box[1]) / dz)), r1 = Math.min(SIZE - 1, Math.ceil((z + R - box[1]) / dz));
    for (let r = r0; r <= r1; r++) { const v = box[1] + (r + 0.5) * dz - z; for (let c = c0; c <= c1; c++) { const u = box[0] + (c + 0.5) * dx - x, d = Math.sqrt(u * u + v * v) - half, k = r * SIZE + c; if (d < best[k]) best[k] = d; } }
  }
  const data = new Uint8Array(SIZE * SIZE); for (let k = 0; k < data.length; k++) { const t = Math.max(0, Math.min(1, (best[k] - NEAR) / (FAR - NEAR))); data[k] = Math.round(t * t * (3 - 2 * t) * 255); }
  return { data, box };
}

export function calm(T) {
  const { data, box } = distances(T), tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RedFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { uCalm: { value: tex }, uCalmBox: { value: new THREE.Vector4(...box) }, uCalmBy: { value: 0.5 + 0.5 * (T.map.calm ?? 0.5) } };
}
export const CALM_HEAD = 'uniform sampler2D uCalm; uniform vec4 uCalmBox; uniform float uCalmBy;';
export const CALM = `{ float off = texture2D(uCalm, (w.xz - uCalmBox.xy) / uCalmBox.zw).r * uCalmBy; vec3 area = textureLod(tColor, vUv, log2(uRes.y / 14.)).rgb; if (!(area.r + area.g + area.b < 1e6)) area = c; /* one dot that is not a number spoils a whole square of the small copies: such a place is left as it is */ c = mix(c, area * .94, off * .22); /* towards the colour of the whole area: a check or a stripe gets fainter. More than this and the ground beside the road is a blur */ float grey = dot(c, vec3(.2126,.7152,.0722)); c = mix(c, mix(vec3(grey), vec3(.2), .22), off * .45) * (1. - off * .26); }`;
