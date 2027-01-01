// Big Air course geometry: a straight downhill-to-stadium sequence of 6 medium and huge jumps
// running north (-Z, so s = -z increases from 0 at the start gate to FINISH at the judges' arena).
// Pure logic, zero Three.js imports, so physics and tests can query exact heights and slopes.
export const HALF = 12; // half-width of the packed-earth runway (24 m wide)
export const WALL = 15.5; // soft outer berm edge that keeps riders lined up on the course
export const START_S = 14; // starting gate position along s

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// The 6 jumps in order: alternating Medium and Huge kickers, building up to the colossal finale.
// approach: run-in length before the kicker (m)   dropIn: how much the approach drops to build speed (m)
// up: kicker length (m)   slope: launch tangent at lip   gap: horizontal gap/tabletop before landing crest (m)
// crestDrop: how much lower the landing crest sits than the lip (m)
// landLen: length of the landing downslope (m)   landSlope: landing angle tangent (positive number, slopes downward)
// boost: raked speed strip on the approach (m before kicker)   table: filled flat-ish top instead of open chasm
const SPECS = [
  { id: 'warmup', name: 'Warm-Up Table', size: 'medium', approach: 88, dropIn: 3.0, up: 24, slope: 0.22, gap: 36, crestDrop: 1.5, landLen: 82, landSlope: 0.36, table: true, boost: 0 },
  { id: 'ridge', name: 'Ridge Kicker', size: 'medium', approach: 68, dropIn: 3.5, up: 26, slope: 0.25, gap: 46, crestDrop: 2.5, landLen: 102, landSlope: 0.40, table: false, boost: 0 },
  { id: 'canyon', name: 'Canyon Mega', size: 'huge', approach: 78, dropIn: 6.5, up: 34, slope: 0.34, gap: 82, crestDrop: 5.5, landLen: 140, landSlope: 0.48, table: false, boost: 28 },
  { id: 'bowl', name: 'Step-Down Bowl', size: 'medium', approach: 66, dropIn: 3.5, up: 26, slope: 0.26, gap: 48, crestDrop: 3.0, landLen: 122, landSlope: 0.42, table: true, boost: 0 },
  { id: 'skyline', name: 'Skyline Launch', size: 'huge', approach: 82, dropIn: 8.0, up: 36, slope: 0.37, gap: 94, crestDrop: 7.0, landLen: 145, landSlope: 0.51, table: false, boost: 30 },
  { id: 'finale', name: 'Colossal Finale', size: 'huge', approach: 88, dropIn: 9.5, up: 40, slope: 0.40, gap: 108, crestDrop: 9.0, landLen: 162, landSlope: 0.54, table: false, boost: 32 },
];

// Build exact continuous piecewise profile along s (metres from start, where world z = -s)
function buildCourse() {
  const jumps = [], pads = [], segs = [];
  let s = 0, y = 435; // high start so the whole downhill run stays well above y = 0

  for (let idx = 0; idx < SPECS.length; idx++) {
    const D = SPECS[idx];
    const appStart = s, appEnd = s + D.approach;
    const y0 = y, y1 = y - D.dropIn;
    segs.push({ kind: 'approach', s0: appStart, s1: appEnd, y0, y1, jump: idx });
    if (D.boost > 0) pads.push({ s: appEnd - D.boost, len: 16, jump: idx });

    // Kicker: starts tangent to the approach slope, curves smoothly up to launch slope D.slope at the lip
    const kickStart = appEnd, kickEnd = kickStart + D.up;
    const rise = 0.55 * D.slope * D.up; // quadratic-ish concave curve to lip
    const lipY = y1 + rise;
    segs.push({ kind: 'kicker', s0: kickStart, s1: kickEnd, y0: y1, y1: lipY, slope: D.slope, jump: idx });

    // Gap / tabletop between lip and landing crest
    const gapStart = kickEnd, gapEnd = gapStart + D.gap;
    const crestY = lipY - D.crestDrop;
    const floorY = D.table ? Math.min(lipY, crestY) - 0.6 : Math.min(y1, crestY) - (D.size === 'huge' ? 16 : 8);
    segs.push({ kind: D.table ? 'table' : 'gap', s0: gapStart, s1: gapEnd, y0: lipY, y1: crestY, floorY, jump: idx });

    // Landing ramp: rounds over cleanly at crest, slopes steeply down at -D.landSlope, then eases smoothly to flat outrun
    const landStart = gapEnd, landEnd = landStart + D.landLen;
    const landDrop = D.landSlope * (D.landLen - 10);
    const outY = crestY - landDrop;
    segs.push({ kind: 'landing', s0: landStart, s1: landEnd, y0: crestY, y1: outY, slope: D.landSlope, jump: idx });

    jumps.push({
      index: idx, id: D.id, name: D.name, size: D.size, huge: D.size === 'huge', table: D.table,
      appStart, kickStart, lipS: kickEnd, lipY, slope: D.slope,
      gap: D.gap, landStart, crestY, landEnd, outY, landSlope: D.landSlope,
      boost: D.boost > 0,
    });
    s = landEnd; y = outY;
  }

  // Finish arena outrun past Jump 6
  const finishS = s + 64, endS = s + 170;
  segs.push({ kind: 'arena', s0: s, s1: endS, y0: y, y1: y, jump: -1 });
  return { jumps, pads, segs, finishS, endS, finishY: y, startY: 435 };
}

export const COURSE = buildCourse();

// Height of the runway centerline at distance s along the course (world z = -s)
export function profileY(s) {
  const { segs, startY, finishY, endS } = COURSE;
  if (s <= 0) return startY;
  if (s >= endS) return finishY;
  for (let i = 0; i < segs.length; i++) {
    const g = segs[i];
    if (s > g.s1) continue;
    const len = g.s1 - g.s0 || 1, u = clamp((s - g.s0) / len, 0, 1);
    if (g.kind === 'approach') return g.y0 + (g.y1 - g.y0) * smooth(u);
    if (g.kind === 'kicker') {
      // Smooth concave transition: flat at start (u=0), steepening linearly to exact slope g.slope at u=1
      // Height integral of slope(t) = g.slope * t^1.22 scaled to match rise = g.y1 - g.y0
      // Actually use exact Hermite/power curve so dy/ds at u=1 equals g.slope precisely:
      // y(u) = y0 + g.slope * len * (u^p / p), with p chosen so 1/p = (y1-y0)/(g.slope*len) = 0.55 => p = 1/0.55
      const p = 1 / 0.55;
      return g.y0 + (g.y1 - g.y0) * (u ** p);
    }
    if (g.kind === 'table') {
      const dip = Math.sin(u * Math.PI) * 0.4;
      return g.y0 + (g.y1 - g.y0) * u - dip;
    }
    if (g.kind === 'gap') {
      // Smooth canyon dip between lip and landing crest (steep drop right past lip, climbs back up to landing face)
      const edge = Math.min(u / 0.14, (1 - u) / 0.14, 1);
      const top = g.y0 + (g.y1 - g.y0) * u;
      return top - (top - g.floorY) * smooth(edge);
    }
    if (g.kind === 'landing') {
      // Rounds over in first 6m, runs straight at -g.slope in middle, eases out to flat in final 14m
      const d = s - g.s0, r0 = 6, r1 = 14, mid = Math.max(1, len - r0 - r1);
      const total = 0.5 * r0 + mid + 0.5 * r1;
      const drop = (x) => {
        if (x < r0) return 0.5 * (x * x) / r0;
        if (x < r0 + mid) return 0.5 * r0 + (x - r0);
        const q = x - r0 - mid;
        return 0.5 * r0 + mid + q - 0.5 * (q * q) / r1;
      };
      return g.y0 - (g.y0 - g.y1) * (drop(d) / total);
    }
    return g.y0;
  }
  return finishY;
}

// Segment metadata at distance s
export function segAt(s) {
  const { segs } = COURSE;
  if (s <= 0) return segs[0];
  for (let i = 0; i < segs.length; i++) if (s <= segs[i].s1) return segs[i];
  return segs[segs.length - 1];
}

// Lightweight deterministic 2D fractal noise (pure math, zero Three.js deps for headless tests)
function hash2(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
function vnoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
export function hillNoise(x, z) {
  return vnoise(x * 0.014, z * 0.014) * 0.56 + vnoise(x * 0.033 + 11.7, z * 0.033 - 5.3) * 0.30 + vnoise(x * 0.078 - 3.1, z * 0.078 + 8.9) * 0.14;
}

// Smooth baseline slope of the mountain valley (follows the downhill line without individual kicker spikes)
export function valleyY(s) {
  const { startY, finishY, finishS } = COURSE;
  const t = clamp(s / finishS, 0, 1);
  return startY + (finishY - startY) * t;
}

// Deep transverse canyon/ravine carve underneath open gaps (returns metres to carve downward)
export function gorgeCarve(s, ax) {
  let carve = 0;
  for (const J of COURSE.jumps) {
    if (J.table) continue;
    const mid = (J.lipS + J.landStart) * 0.5, halfGap = J.gap * 0.5;
    const d = Math.abs(s - mid);
    if (d > halfGap + 18) continue;
    const along = 1 - smooth((d - halfGap * 0.52) / (halfGap * 0.48 + 14));
    const across = 1 - smooth((ax - 62) / 72);
    const depth = J.id === 'canyon' ? 28 : J.huge ? 21 : 11;
    carve = Math.max(carve, depth * along * across);
  }
  return carve;
}

// Full 3D terrain height at world (x, z), where s = -z
// Runway center (|x| <= HALF) is flat across for pure jump physics.
// Outside HALF: motocross earth berm -> clean festival/spectator terrace -> towering alpine canyon ridges & backdrop peaks.
export function groundAt(x, z) {
  const s = -z, runY = profileY(s), ax = Math.abs(x);
  if (ax <= HALF) return runY;

  const seg = segAt(s), n = hillNoise(x, z);
  const out = ax - HALF;

  // Natural valley floor that stays gently below kickers so mega-ramps & trestles stand tall above the hillside
  const refY = seg.kind === 'kicker'
    ? seg.y0 + (seg.y1 - seg.y0) * 0.18
    : seg.kind === 'gap'
      ? Math.min(runY, seg.floorY)
      : runY;

  // 1. Trackside motocross containment berm (12..15.8m) then clean terraced meadow (15.8..40m)
  const bermFade = seg.kind === 'gap' ? 0 : 1;
  const bermH = bermFade * 1.55 * Math.sin(clamp(out / 3.8, 0, 1) * Math.PI);
  const baseBlend = smooth(out / 14);
  let y = runY + (refY - runY) * baseBlend + bermH;

  // 2. Terraced spectator shelf (16..42m) stays calm & level-ish so grandstands, chalets & tents sit solidly
  const arenaOpen = smooth((s - (COURSE.finishS - 40)) / 50);
  const shelfEnd = 36 + arenaOpen * 22;
  const terraceUndulate = (n - 0.5) * 3.8 * smooth((out - 5) / 14);
  y += terraceUndulate;

  // 3. Dramatic alpine canyon walls & mountain ridges beyond the spectator terrace (40..240m)
  if (out > shelfEnd) {
    const w = out - shelfEnd;
    const ridge = Math.pow(w / 95, 1.48) * 78;
    const crag = (n - 0.32) * Math.min(34, w * 0.36);
    const strata = Math.sin(w * 0.11 + n * 4.5) * Math.min(4.2, w * 0.06);
    y += ridge + crag + strata;
  }

  // 4. Transverse canyon gorges carved cleanly across the valley beneath open jumps
  y -= gorgeCarve(s, ax) * smooth((out - 1.5) / 9);

  // 5. Towering alpine mountain amphitheatre rising behind the Finish Stadium (s > finishS + 95)
  if (s > COURSE.finishS + 95) {
    const back = s - (COURSE.finishS + 95);
    const bowl = Math.pow(back / 110, 1.52) * 115 + (n - 0.25) * Math.min(42, back * 0.42);
    y += bowl;
  }

  // 6. Gentle summit shoulder behind the start gate (s < -18)
  if (s < -18) {
    const behind = -18 - s;
    y += Math.pow(behind / 75, 1.4) * 38 + (n - 0.4) * Math.min(14, behind * 0.22);
  }

  return y;
}

// Surface type at world (x, z)
export function surfaceAt(x, z) {
  const ax = Math.abs(x);
  if (ax <= HALF + 0.6) return 'loam';
  if (ax <= WALL + 2) return 'dirt';
  return 'lawn';
}

// Which jump index (0..5) the rider is approaching or jumping, or -1 past finish
export function jumpIndexAt(s) {
  const { jumps } = COURSE;
  for (let i = 0; i < jumps.length; i++) {
    if (s <= jumps[i].landEnd + 8) return i;
  }
  return jumps.length;
}
