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
  { id: 'ridge', name: 'Ridge Kicker', size: 'medium', approach: 68, dropIn: 3.5, up: 26, slope: 0.25, gap: 46, crestDrop: 2.5, landLen: 90, landSlope: 0.40, table: false, boost: 0 },
  { id: 'canyon', name: 'Canyon Mega', size: 'huge', approach: 78, dropIn: 6.5, up: 34, slope: 0.34, gap: 82, crestDrop: 5.5, landLen: 130, landSlope: 0.48, table: false, boost: 28 },
  { id: 'bowl', name: 'Step-Down Bowl', size: 'medium', approach: 66, dropIn: 3.5, up: 26, slope: 0.26, gap: 48, crestDrop: 3.0, landLen: 92, landSlope: 0.42, table: true, boost: 0 },
  { id: 'skyline', name: 'Skyline Launch', size: 'huge', approach: 82, dropIn: 8.0, up: 36, slope: 0.37, gap: 94, crestDrop: 7.0, landLen: 145, landSlope: 0.51, table: false, boost: 30 },
  { id: 'finale', name: 'Colossal Finale', size: 'huge', approach: 88, dropIn: 9.5, up: 40, slope: 0.40, gap: 108, crestDrop: 9.0, landLen: 162, landSlope: 0.54, table: false, boost: 32 },
];

// Build exact continuous piecewise profile along s (metres from start, where world z = -s)
function buildCourse() {
  const jumps = [], pads = [], segs = [];
  let s = 0, y = 420; // high start so the whole downhill run stays well above y = 0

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
  return { jumps, pads, segs, finishS, endS, finishY: y, startY: 420 };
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

// Full 3D terrain height at world (x, z), where s = -z
// Runway center (|x| <= HALF) is flat across; flanks rise gently into stadium berms and scenic mountain sides
export function groundAt(x, z) {
  const s = -z, base = profileY(s), ax = Math.abs(x);
  if (ax <= HALF) return base;
  const out = ax - HALF;
  // Soft containment berm right outside runway, then rising alpine amphitheatre hills
  const berm = Math.min(out, 4) * 0.48;
  const hill = out > 4 ? ((out - 4) ** 1.25) * 0.22 + Math.sin(s * 0.017 + (x > 0 ? 1.2 : 3.9)) * Math.min(9, (out - 4) * 0.14) : 0;
  // Keep chasm gaps visually carved across the runway width too
  return base + berm + hill;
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
