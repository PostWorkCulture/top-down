// Many copies of one thing, spread round the whole track: the crowd, the cones, the hens. Only those near the camera
// go to the graphics card. meshes: InstancedMeshes that stand in the same places (a crowd is three: shirts, skin and
// hair). Put a copy somewhere with set(), then call update() once a frame.
export const REACH = 112; // at least as far as the sun's shadow box goes: further off, nothing shows and nothing casts a shadow into view

export class Near {
  constructor(meshes, { reach = REACH } = {}) {
    this.meshes = meshes; this.reach = reach; this.n = meshes[0].count; this.x = NaN; this.z = NaN; this.dirty = true;
    this.all = Float32Array.from(meshes[0].instanceMatrix.array); this.colors = meshes.map((m) => (m.instanceColor ? Float32Array.from(m.instanceColor.array) : null));
    this.shown = new Int32Array(this.n).fill(-1); // which copy is drawn in each place
  }
  set(i, matrix) { matrix.toArray(this.all, i * 16); this.dirty = true; }
  // focus: where the camera is looking. Between changes it only looks again once the camera has gone a little way.
  update(focus) {
    if (!this.dirty && Math.abs(focus.x - this.x) < 4 && Math.abs(focus.z - this.z) < 4) return;
    this.x = focus.x; this.z = focus.z; this.dirty = false; const { all, meshes, shown } = this, reach = this.reach + 4, M = meshes[0].instanceMatrix, to = M.array; let n = 0, other = false;
    for (let i = 0; i < this.n; i++) {
      const k = i * 16; if (Math.abs(all[k + 12] - focus.x) > reach || Math.abs(all[k + 14] - focus.z) > reach) continue;
      for (let j = 0, o = n * 16; j < 16; j++) to[o + j] = all[k + j]; if (shown[n] !== i) { shown[n] = i; other = true; } n++;
    }
    M.needsUpdate = true; meshes.forEach((m, k) => { m.count = n; m.visible = n > 0; const C = this.colors[k]; if (!C || !other) return; const c = m.instanceColor.array; for (let p = 0; p < n; p++) for (let j = 0; j < 3; j++) c[p * 3 + j] = C[shown[p] * 3 + j]; m.instanceColor.needsUpdate = true; });
  }
}