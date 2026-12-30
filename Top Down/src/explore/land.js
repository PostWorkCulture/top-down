// The island you explore: how high the ground is everywhere, what it is made of, where the roads and rivers run. About three kilometres
// across, all worked out from a few numbers, so nothing has to be loaded and any bit of it can be asked for on its own.
// x = east, z = south, y = up, the sea is at 0 and one unit is a metre. Pure logic, no drawing.

export const CELL = 2.4, SIDE = 40, SPAN = CELL * SIDE; // the ground is a net of points CELL apart, drawn in squares of SIDE by SIDE cells
export const HALF = [1728, 1640]; // nothing but sea further out than this
export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const PERM = new Uint8Array(512), VAL = new Float32Array(256);
{ const r = dice(4711), p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; for (let i = 0; i < 256; i++) VAL[i] = r(); }
// Soft bumps, 0 to 1
export function vn(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z); let u = x - xi, v = z - zi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const X = xi & 255, Z = zi & 255, a = VAL[PERM[PERM[X] + Z]], b = VAL[PERM[PERM[X + 1] + Z]], c = VAL[PERM[PERM[X] + Z + 1]], d = VAL[PERM[PERM[X + 1] + Z + 1]];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function vf(x, z, oct = 3) { let s = 0, a = 0.5, t = 0; for (let k = 0; k < oct; k++) { s += vn(x, z) * a; t += a; a *= 0.5; x = x * 2 + 17.3; z = z * 2 + 9.1; } return s / t; }

/* ---------- Places ---------- */
// Each is an oval: middle, half as wide, half as deep. `level`: how far it is flattened, and to what height
export const PLACES = [
  { id: 'town', name: 'Little Chipping', x: 0, z: 395, a: 350, b: 215, level: 9 },
  { id: 'airport', name: 'Chipping International', x: 860, z: 880, a: 460, b: 130, level: 8 },
  { id: 'quarry', name: 'The Quarry', x: -950, z: 330, a: 310, b: 230, level: 15 },
  { id: 'desert', name: 'Red Canyon', x: 1010, z: 60, a: 500, b: 560 },
  { id: 'volcano', name: 'Mount Grumble', x: 1020, z: -740, a: 165, b: 165 },
  { id: 'snow', name: 'The Big Whites', x: -20, z: -960, a: 860, b: 400 },
  { id: 'forest', name: 'Tangle Wood', x: -1010, z: -380, a: 440, b: 330 },
  { id: 'farm', name: 'Lower Mudford', x: 0, z: -200, a: 620, b: 390 },
  { id: 'beach', name: 'Sandy Bottom', x: -300, z: 1000, a: 1000, b: 260 },
];
const P = Object.fromEntries(PLACES.map((p) => [p.id, p]));
const inside = (p, x, z, soft = 0.25, wob = 0) => { const dx = (x - p.x) / p.a, dz = (z - p.z) / p.b; if (dx > 1.4 || dx < -1.4 || dz > 1.4 || dz < -1.4) return 0; return 1 - smooth(1 - soft, 1 + soft, Math.sqrt(dx * dx + dz * dz) + wob); };
export function placeAt(x, z) { let best = null, most = 0.5; for (const p of PLACES) { const v = inside(p, x, z); if (v > most) { most = v; best = p; } } return best; }

// Mountains: [x, z, how wide, how high]. The volcano is one of its own, with a hole in the top
export const PEAKS = [[-430, -930, 330, 128], [-60, -1030, 370, 172], [330, -950, 340, 146], [620, -850, 230, 82], [-730, -850, 250, 84], [130, -1190, 300, 110], [-280, -1160, 280, 104], [-470, -1090, 245, 148], [500, -1045, 245, 84]];
export const CRATER = { x: 1020, z: -740, r: 145, h: 48, hole: 23, floor: 37 };
// Downhill ski slope on the west peak of The Big Whites, and a long snow half-pipe on the east flank
export const SKI = { x: -470, z0: -1082, z1: -660, y0: 148, y1: 13, w: 14, berm: 5, rollers: [-1008, -936] };
export const PIPE = { x: 499.2, z0: -1008, z1: -552, len: 456, y0: 40, y1: 18, flat: 7.2, edge: 16.8, deck: 21.6, high: 7.8, lip: 14.2 };
export function pipeWall(a) {
  const e = Math.abs(a); if (e <= PIPE.flat) return 0; if (e >= PIPE.edge) return PIPE.high;
  const u = (e - PIPE.flat) / (PIPE.edge - PIPE.flat); return PIPE.high * u * u * (0.68 + 0.32 * u);
}
// Flat-topped rocks in the desert: [x, z, how wide, how high above the desert]
export const MESAS = [[1130, -300, 58, 30], [1330, -250, 52, 30], [610, 90, 40, 26], [1290, 330, 66, 34], [640, -190, 40, 26]];
// Water runs along the river; the canyon is dry. path, half its width, the height of its bed, how far out its banks reach
export const RIVER = { path: [[-215, -760], [-240, -620], [-330, -470], [-520, -310], [-600, -90], [-565, 130], [-505, 350], [-440, 560], [-415, 700], [-390, 860], [-370, 1300], [-366, 1450]], w: 13, bed: -2.6, bank: 26 };
// Low water you can ride through: the river all the way along, and a wide shelf round the shore before it drops away. low: how deep it is there. far: how deep it would have been where the shelf ends. Inland it never gets much deeper
export const WADE = { low: 0.8, far: 4, back: 8 };
const shelf = (h, s) => { const d = -h; if (d <= WADE.low) return h; const a = WADE.low + (WADE.far - WADE.low) * 0.1, sea = d < WADE.far ? WADE.low + (d - WADE.low) * 0.1 : d < WADE.back ? a + ((d - WADE.far) / (WADE.back - WADE.far)) * (WADE.back - a) : d; return -lerp(sea, Math.min(1.3, WADE.low + (d - WADE.low) * 0.1), smooth(60, 160, s)); }; // s: how far inland
export const CANYON = { path: [[840, -560], [905, -420], [930, -250], [860, -60], [905, 130], [960, 280], [1120, 400], [1300, 520], [1500, 640], [1640, 720]], w: 36, bed: 3, bank: 13 };

function seg(path) { return path.slice(1).map((b, k) => { const a = path[k], dx = b[0] - a[0], dz = b[1] - a[1]; return [a[0], a[1], dx, dz, 1 / (dx * dx + dz * dz)]; }); }
const RSEG = seg(RIVER.path), CSEG = seg(CANYON.path);
const away = (S, x, z) => { let m = 1e18; for (let k = 0; k < S.length; k++) { const [ax, az, dx, dz, q] = S[k], t = clamp(((x - ax) * dx + (z - az) * dz) * q, 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez; if (d < m) m = d; } return Math.sqrt(m); };
export const riverAway = (x, z) => (x > -660 && x < -160 ? away(RSEG, x, z) : 99), canyonAway = (x, z) => (x > 770 ? away(CSEG, x, z) : 99);

/* ---------- The lie of the land, before any road or ramp ---------- */
// How far inland, in metres, below 0 out at sea
export const ISLETS = [[-614, 1533, 82, 10], [1380, 1010, 60, 8]]; // small islands out at sea: [x, z, how wide, how high]
// The strand: flat sand between the dunes and the sea, this wide all the way round, where the sand jumps are. It was added on the outside, so
// everything inland of it is where it always was
export const STRAND = 100, DUNES = 60; // DUNES: how far inland the strand ends and the dunes begin
const shore = (s) => (s > DUNES - STRAND ? 3 - 0.9 * smooth(DUNES, DUNES - STRAND, s) : lerp(-16, 2.1, smooth(-150 - STRAND, DUNES - STRAND, s))); // the strand falls a little towards the sea, and then the beach goes down into it as it always did
export const lifted = (s) => (s >= DUNES ? 0 : shore(s) - lerp(-16, 3, smooth(-150, 60, s))); // how much higher the ground lies there than before there was a strand: the small jumps inland are put where they were with it
export function coast(x, z) { const dx = x / 1540, dz = z / 1360; return (1 - Math.sqrt(dx * dx + dz * dz)) * 1300 + (vn(x * 0.0034 + 5, z * 0.0034) - 0.5) * 260 + (vn(x * 0.013, z * 0.013 + 3) - 0.5) * 60; }

// What the last call to raw() found out on the way: how much of each kind of country is here
export const W = { s: 0, town: 0, airport: 0, quarry: 0, desert: 0, forest: 0, farm: 0, snow: 0, volcano: 0, beach: 0, mesa: 0, canyon: 0, lava: 0, dune: 0, groomed: 0, pipe: 0 };
function alpine(x, z, h, plain) {
  // West mountain: wide groomed downhill ski piste from a broad summit crown down to the motorway apron
  if (x > SKI.x - 66 && x < SKI.x + 60 && z > SKI.z0 - 76 && z < SKI.z1 + 26) {
    const a = Math.abs(x - SKI.x), crown = 1 - smooth(SKI.z0 + 10, SKI.z0 + 60, z), wide = SKI.w + SKI.berm + crown * 14;
    const along = (1 - smooth(SKI.z1, SKI.z1 + 22, z)) * smooth(SKI.z0 - 74, SKI.z0 - 26, z);
    const w = along * (1 - smooth(wide, wide + 28, a));
    if (w > 0.001) {
      const u = clamp((z - SKI.z0) / (SKI.z1 - SKI.z0), 0, 1);
      let y = lerp(SKI.y0, SKI.y1, u * u * (3 - 2 * u));
      if (!plain) {
        const inSlope = smooth(SKI.z0 + 6, SKI.z0 + 30, z) * (1 - smooth(SKI.z1 - 30, SKI.z1, z));
        y += 2.2 * smooth(SKI.w - 3, SKI.w + 2.5, a) * (1 - smooth(SKI.w + 2.5, SKI.w + SKI.berm + 3, a)) * inSlope;
        for (const rz of SKI.rollers) {
          const d = z - rz;
          if (d > -20 && d < 10) {
            const up = d < 0 ? ((d + 20) / 20) ** 2 : 1 - smooth(0, 10, d);
            y += 1.85 * up * (1 - smooth(SKI.w - 1, SKI.w + 3, a));
          }
        }
        const g = along * (1 - smooth(wide - 1, wide + 5, a));
        W.groomed = Math.max(W.groomed, g); W.snow = Math.max(W.snow, w);
      }
      h = lerp(h, y, w);
    }
  }
  // East mountain: summit drop-in terrace and a 456 m snow half-pipe with curved transition walls and level side decks
  if (x > PIPE.x - 56 && x < PIPE.x + 56 && z > PIPE.z0 - 134 && z < PIPE.z1 + 26) {
    const a = Math.abs(x - PIPE.x), along = smooth(PIPE.z0 - 132, PIPE.z0 - 110, z) * (1 - smooth(PIPE.z1 + 2, PIPE.z1 + 22, z));
    const w = along * (1 - smooth(PIPE.deck + 8, PIPE.deck + 30, a));
    if (w > 0.001) {
      let y;
      if (z < PIPE.z0) {
        const u = clamp((z - (PIPE.z0 - 98)) / 98, 0, 1);
        y = lerp(PIPE.y0 + 11, PIPE.y0, u * u * (3 - 2 * u));
      } else {
        const d = clamp(z - PIPE.z0, 0, PIPE.len);
        y = lerp(PIPE.y0, PIPE.y1, d / PIPE.len);
      }
      if (!plain) {
        const wallOn = smooth(PIPE.z0 - 8, PIPE.z0 + 8, z) * (1 - smooth(PIPE.z1 - 12, PIPE.z1 + 6, z));
        y += pipeWall(a) * wallOn;
        const g = along * (1 - smooth(PIPE.deck + 5, PIPE.deck + 10, a));
        W.groomed = Math.max(W.groomed, g); W.snow = Math.max(W.snow, w);
        if (z >= PIPE.z0 - 4 && z <= PIPE.z1 + 4 && a <= PIPE.deck + 2) W.pipe = wallOn;
      }
      h = lerp(h, y, w);
    }
  }
  return h;
}
// plain: without the river, the canyon and the small humps, which is what roads are laid on
const islet = (x, z) => { for (const [a, b, r] of ISLETS) if ((x - a) * (x - a) + (z - b) * (z - b) < r * r * 1.4) return true; return false; };
export function raw(x, z, plain = false) {
  const s = (W.s = coast(x, z)); W.mesa = W.canyon = W.lava = W.dune = W.groomed = W.pipe = 0;
  if (s < -160 - STRAND && !islet(x, z)) { W.town = W.airport = W.quarry = W.desert = W.forest = W.farm = W.snow = W.volcano = 0; W.beach = 1; return -16; }
  const wob = (vn(x * 0.008 + 31, z * 0.008 + 7) - 0.5) * 0.22, town = (W.town = inside(P.town, x, z, 0.16)), airport = (W.airport = inside(P.airport, x, z, 0.16)), quarry = (W.quarry = inside(P.quarry, x, z, 0.2, wob)), desert = (W.desert = inside(P.desert, x, z, 0.16, wob)), forest = (W.forest = inside(P.forest, x, z, 0.2, wob)), snow = (W.snow = inside(P.snow, x, z, 0.12, wob)), volcano = (W.volcano = inside(P.volcano, x, z, 0.2, wob * 0.5)); W.farm = inside(P.farm, x, z, 0.2, wob);
  const land = smooth(70, 340, s), beach = (W.beach = 1 - smooth(50, 130, s + (z > 700 && !airport ? -70 * smooth(700, 800, z) : 0))), calm = Math.max(town, airport, quarry);
  let h = s >= DUNES ? 3 + 2.4 * smooth(60, 160, s) : shore(s);
  h += land * (1 - calm) * (5 + (vf(x * 0.0043, z * 0.0043, 2) - 0.45) * 46);
  if (forest > 0) h += forest * land * (6 + (vn(x * 0.0095 + 3, z * 0.0095) - 0.4) * 34);
  if (desert > 0) { h = lerp(h, 46 + (vn(x * 0.006, z * 0.006 + 40) - 0.5) * 12, desert * smooth(40, 230, s)); }
  // Mountains: the highest of them wins, with ridges running down
  let m = 0; if (snow > 0 || z < -480) { for (let k = 0; k < PEAKS.length; k++) { const q = PEAKS[k], dx = x - q[0], dz = z - q[1], d2 = dx * dx + dz * dz; if (d2 > q[2] * q[2] * 1.3) continue; const t = 1 - (Math.sqrt(d2) + (vn(x * 0.011 + k * 9, z * 0.011) - 0.5) * 46) / q[2]; if (t <= 0) continue; const f = t < 1 ? t * t * (3 - 2 * t) : 1; m = Math.max(m, q[3] * f); } if (m > 0) h += m * smooth(0, 200, s); }
  if (volcano > 0) { const dx = x - CRATER.x, dz = z - CRATER.z, d = Math.sqrt(dx * dx + dz * dz), e = d + (vn(x * 0.014, z * 0.014 + 60) - 0.5) * 15 * smooth(CRATER.hole + 10, CRATER.hole + 55, d), up = CRATER.h * Math.max(0, 1 - Math.max(0, e - CRATER.hole - 6) / (CRATER.r - CRATER.hole)) ** 1.3; h = Math.max(h, lerp(h, up + 6, volcano)); if (d < CRATER.hole) { const f = smooth(CRATER.hole, CRATER.hole - 12, d); h = lerp(h, CRATER.floor, f); W.lava = f; } }
  if (town > 0) h = lerp(h, P.town.level, town); if (airport > 0) h = lerp(h, P.airport.level, airport); if (quarry > 0) h = lerp(h, P.quarry.level, quarry);
  for (let k = 0; k < ISLETS.length; k++) { const q = ISLETS[k], dx = x - q[0], dz = z - q[1], d2 = dx * dx + dz * dz; if (d2 < q[2] * q[2] * 1.4) { const f = 1 - smooth(0.35, 1.15, Math.sqrt(d2) / q[2] + (vn(x * 0.03, z * 0.03) - 0.5) * 0.3); h = Math.max(h, lerp(-9, q[3], f)); W.beach = Math.max(W.beach, f); } }
  if (plain) return Math.max(alpine(x, z, h, true), s > 60 ? 2.6 : h);
  // Flat rocks, dunes and humps
  if (desert > 0.2) for (let k = 0; k < MESAS.length; k++) { const q = MESAS[k], dx = x - q[0], dz = z - q[1], d = Math.sqrt(dx * dx + dz * dz) + (vn(x * 0.05, z * 0.05 + k) - 0.5) * 9; if (d > q[2] + 12) continue; const f = 1 - smooth(q[2], q[2] + 11, d); h = Math.max(h, lerp(h, 46 + q[3], f)); W.mesa = Math.max(W.mesa, f); }
  const sandy = Math.max(beach * smooth(20, 60, s), desert * 0.55 * smooth(0.5, 0.66, vn(x * 0.005 + 77, z * 0.005))) * (1 - airport) * (1 - town); if (sandy > 0.02) { const q = x * 0.052 + vn(x * 0.017, z * 0.017) * 5; h += sandy * (1 - Math.abs(Math.sin(q + z * 0.018))) * 3.6; W.dune = sandy; }
  const open = land * (1 - calm) * (1 - W.mesa) * (1 - W.lava), field = open * smooth(0.46, 0.66, vn(x * 0.0062 + 11, z * 0.0062 + 23)) * (1 - 0.55 * Math.max(snow, volcano)); // fields of humps, with easier ground between
  if (open > 0) h += (vn(x * 0.047 + 9, z * 0.047) - 0.5) * (1.3 * open + 7.4 * field);
  h = alpine(x, z, h, false);
  if (quarry > 0.02) { const d = Math.hypot((x + 1110) / 1.15, z - 400) + (vn(x * 0.03, z * 0.03) - 0.5) * 12; if (d < 128) { const t = clamp((128 - d) / 58, 0, 1) * 3, step = Math.floor(t) + smooth(0.55, 1, t - Math.floor(t)); h -= step * 4.2 * quarry; } }
  if (x > 770 && z > -640) { const d = away(CSEG, x, z) + (vn(x * 0.028, z * 0.028 + 90) - 0.5) * 17, wide = CANYON.w; if (d < wide + CANYON.bank) { const f = 1 - smooth(wide, wide + CANYON.bank, d); if (h > CANYON.bed) h = lerp(h, CANYON.bed + (vn(x * 0.03, z * 0.03) - 0.5) * 5, f); W.canyon = f; } }
  if (x > -660 && x < -160 && z > -820) { const d = away(RSEG, x, z) + (vn(x * 0.03 + 4, z * 0.03) - 0.5) * 9; if (d < RIVER.w + RIVER.bank) h = Math.min(h, lerp(h, RIVER.bed, 1 - smooth(RIVER.w, RIVER.w + RIVER.bank, d))); }
  return shelf(h, s);
}

/* ---------- Roads ---------- */
// kind: [half its width, lanes each way, how fast traffic goes]
export const KINDS = { motorway: [11.5, 2, 30], road: [7, 1, 19], street: [7, 1, 12], track: [5, 0, 0], runway: [21, 0, 0] };
export const ROADS = [
  { id: 'ring', kind: 'motorway', loop: true, path: [[0, 655], [300, 660], [520, 640], [660, 560], [690, 420], [660, 240], [560, 90], [560, -120], [600, -330], [540, -500], [380, -610], [120, -655], [-160, -640], [-420, -610], [-700, -640], [-900, -700], [-1120, -620], [-1290, -430], [-1300, -180], [-1230, 30], [-1050, 90], [-820, 80], [-690, 200], [-690, 420], [-650, 580], [-480, 650], [-250, 665]] },
  { id: 'north', kind: 'road', path: [[0, 290], [0, 180], [30, 40], [80, -110], [40, -290], [-20, -460], [30, -648]] },
  { id: 'west', kind: 'road', path: [[-210, 380], [-380, 370], [-520, 350], [-688, 330]] },
  { id: 'east', kind: 'road', path: [[210, 380], [380, 350], [540, 320], [676, 320]] },
  { id: 'air', kind: 'road', path: [[520, 640], [560, 740], [600, 800], [760, 815], [1000, 815]] },
  { id: 'shore', kind: 'road', path: [[-250, 665], [-230, 800], [-120, 900], [60, 930], [240, 880], [300, 660]] },
  { id: 'desert', kind: 'road', path: [[676, 320], [800, 230], [930, 205], [1080, 190], [1230, 90], [1260, -90], [1230, -330], [1080, -470], [820, -610], [540, -500]] },
  { id: 'woods', kind: 'track', path: [[-1290, -430], [-1120, -330], [-960, -360], [-820, -240], [-840, -60], [-820, 80]] },
  { id: 'farm', kind: 'track', path: [[80, -110], [230, -90], [400, -160], [560, -120]] },
  { id: 'mud', kind: 'track', path: [[80, -110], [-120, -150], [-330, -100], [-440, -20], [-430, 150], [-380, 370]] },
  { id: 'volcano', kind: 'track', path: [[1000, -528], [1016, -546], [1020, -566]] },
  { id: 'piste', kind: 'track', path: [[-432, -612], [-424, -760], [-424, -940], [-442, -1065], [-462, -1096]] },
  { id: 'skiout', kind: 'track', path: [[-470, -654], [-470, -615]] },
  { id: 'pipe', kind: 'track', path: [[540, -500], [562, -660], [562, -880], [546, -1045], [508, -1108]] },
  ...[-210, -70, 70, 210].map((x) => ({ id: `ns${x}`, kind: 'street', path: x === 70 ? [[x, 290], [x, 380], [x, 470], [x, 560], [x, 658]] : [[x, 290], [x, 380], [x, 470]] })),
  ...[290, 380, 470].map((z) => ({ id: `ew${z}`, kind: 'street', path: [[-210, z], [-70, z], [70, z], [210, z]] })),
  { id: 'strip', kind: 'runway', path: [[470, 895], [700, 895], [960, 895], [1250, 895]] },
];
function curve(p0, p1, p2, p3, u) { // centripetal, so no loops at uneven spacing
  const g = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))), t1 = g(p0, p1), t2 = t1 + g(p1, p2), t3 = t2 + g(p2, p3), t = t1 + (t2 - t1) * u, out = [0, 0];
  for (let k = 0; k < 2; k++) { const a1 = ((t1 - t) * p0[k] + t * p1[k]) / t1, a2 = ((t2 - t) * p1[k] + (t - t1) * p2[k]) / (t2 - t1), a3 = ((t3 - t) * p2[k] + (t - t2) * p3[k]) / (t3 - t2), b1 = ((t2 - t) * a1 + t * a2) / t2, b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1); out[k] = ((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1); }
  return out;
}
export const STEP = 4; // points along a road are this far apart
function lay(R) {
  const { path, loop } = R, n = path.length, at = (k) => (loop ? path[(k + n) % n] : path[k] || (k < 0 ? [2 * path[0][0] - path[1][0], 2 * path[0][1] - path[1][1]] : [2 * path[n - 1][0] - path[n - 2][0], 2 * path[n - 1][1] - path[n - 2][1]])), pts = [];
  for (let k = 0; k < (loop ? n : n - 1); k++) for (let q = 0; q < 40; q++) pts.push(curve(at(k - 1), at(k), at(k + 1), at(k + 2), q / 40)); pts.push(loop ? pts[0] : path[n - 1]);
  let len = 0; const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push((len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])));
  const N = Math.round(len / STEP), m = loop ? N : N + 1, x = new Float32Array(m), z = new Float32Array(m), y = new Float32Array(m); let j = 0;
  for (let i = 0; i < m; i++) { const s = (i / N) * len; while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1); x[i] = lerp(pts[j][0], pts[j + 1][0], f); z[i] = lerp(pts[j][1], pts[j + 1][1], f); y[i] = raw(x[i], z[i], true); }
  // Smooth climbs, but the ends stay put so that roads meet at the same height
  for (let pass = 0; pass < 3; pass++) { const was = y.slice(), R = 6; for (let i = 0; i < m; i++) { const r = loop ? R : Math.min(R, i, m - 1 - i); let s = 0; for (let k = -r; k <= r; k++) s += was[(i + k + m) % m]; y[i] = s / (2 * r + 1); } }
  const tx = new Float32Array(m), tz = new Float32Array(m), bridge = new Uint8Array(m); for (let i = 0; i < m; i++) { const a = loop ? (i - 1 + m) % m : Math.max(0, i - 1), b = loop ? (i + 1) % m : Math.min(m - 1, i + 1), dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz) || 1; tx[i] = dx / l; tz[i] = dz / l; bridge[i] = riverAway(x[i], z[i]) < RIVER.w + RIVER.bank - 4 || canyonAway(x[i], z[i]) < CANYON.w + CANYON.bank + 4 ? 1 : 0; }
  return { ...R, n: m, len: loop ? N * STEP : (m - 1) * STEP, half: KINDS[R.kind][0], x, z, y, tx, tz, bridge };
}

export class Roads {
  constructor() {
    this.all = ROADS.map(lay); this.CELL = 40; this.map = new Map();
    // Ends that meet another road take its height
    for (const R of this.all) if (!R.loop) for (const e of [0, R.n - 1]) { let best = null, d = 15; for (const Q of this.all) if (Q !== R && (Q.kind === 'motorway' || Q.kind === 'road' || (R.kind !== 'road' && R.kind !== 'motorway'))) for (let i = 0; i < Q.n; i++) { const w = Math.hypot(Q.x[i] - R.x[e], Q.z[i] - R.z[e]); if (w < d) { d = w; best = Q.y[i]; } } if (best !== null) { const off = best - R.y[e], reach = Math.min(20, (R.n / 2) | 0); for (let k = 0; k < reach; k++) R.y[e ? e - k : k] += off * (1 - smooth(0, reach, k)); } }
    this.all.forEach((R, r) => { for (let i = 0; i < R.n; i++) { const reach = R.half + 26; for (let a = Math.floor((R.x[i] - reach) / this.CELL); a <= Math.floor((R.x[i] + reach) / this.CELL); a++) for (let b = Math.floor((R.z[i] - reach) / this.CELL); b <= Math.floor((R.z[i] + reach) / this.CELL); b++) { const k = (a + 500) * 1000 + b + 500; let l = this.map.get(k); if (!l) this.map.set(k, (l = [])); l.push(r, i); } } });
  }
  // The nearest road: { R, i, d: how far from its middle, y: its height there, lat }. Only looks a little way past the verge; null if there is none
  near(x, z, out = {}) {
    const l = this.map.get((Math.floor(x / this.CELL) + 500) * 1000 + Math.floor(z / this.CELL) + 500); if (!l) return null; let best = 1e9, R = null, at = 0;
    for (let k = 0; k < l.length; k += 2) { const Q = this.all[l[k]], i = l[k + 1], dx = x - Q.x[i], dz = z - Q.z[i], d = Math.sqrt(dx * dx + dz * dz) - Q.half; if (d < best) { best = d; R = Q; at = i; } }
    if (!R) return null; const dx = x - R.x[at], dz = z - R.z[at], along = dx * R.tx[at] + dz * R.tz[at], j = along > 0 ? (R.loop ? (at + 1) % R.n : Math.min(R.n - 1, at + 1)) : R.loop ? (at - 1 + R.n) % R.n : Math.max(0, at - 1), end = !R.loop && ((at === 0 && along < 0) || (at === R.n - 1 && along > 0));
    out.R = R; out.i = at; out.lat = dz * R.tx[at] - dx * R.tz[at]; out.d = end ? Math.hypot(dx, dz) : Math.abs(out.lat); out.y = R.y[at] + (R.y[j] - R.y[at]) * Math.min(1, Math.abs(along) / STEP); out.bridge = R.bridge[at] === 1; return out;
  }
}
