// The road, ground and shapes of Ultra: one world in two colours. Everything is painted by where it stands: west of the split the ground is
// white and the road black, east of it the other way round. One number (flip.value) swaps the two, spreading out from the crossing.
// Nothing here has a colour of its own: each corner of a shape only says how light a shade of its half it is.
import * as THREE from 'three';
import { Loft, mainAt } from '../table.js';
import { runs, hillLight } from '../road.js';
import { surface } from '../stage-kit.js';
import { CLOTH } from '../track.js';
import { dirtRoad } from '../dirt.js';
import { FIELD } from '../sim.js';
import { GLOW } from '../light.js';

const RAIL = 1.45, IN = 10.4, OUT = 11.8, THICK = 1.5; // how high the rail is, how far out it stands on each side, and how thick a bridge is
const SIDE = [5.5, 6.7]; // the same for the rail on a side road
const K = new THREE.Color();

export function twoTone(T, noise, uniforms) {
  const flip = { value: 0 }, split = T.map.split, mid = T.jumps.filter((J) => J.lip < T.n).at(-1), cx = (T.x[mid.lip] + T.x[mid.land]) / 2, cz = (T.z[mid.lip] + T.z[mid.land]) / 2;
  // night(p): 0 in the white half, 1 in the black one, with a clean edge. WHITE and BLACK are soft paper white and near black, never quite either
  const head = `uniform float uFlip; const vec3 WHITE = vec3(.64,.645,.65), BLACK = vec3(.0075,.008,.0095);
    float night(vec2 p) { float d = p.x - ${split.toFixed(1)}, f = fwidth(d) * .7 + .01, a = smoothstep(-f, f, d), r = distance(p, vec2(${cx.toFixed(1)}, ${cz.toFixed(1)})) - uFlip, g = fwidth(r) * .7 + .01; return mix(a, 1. - a, smoothstep(g, -g, r)); }
    vec3 half_(float k, float shade) { return mix(WHITE * shade, BLACK * (1. + (shade - 1.) * 2.2), k); }`; // the same step of shade reads as strongly on black as on white
  const paint = (code, { head: more = '', ...o } = {}) => surface(noise, uniforms, code, { extra: { uFlip: flip }, head: head + more, ...o });
  // Everything with a body: the sides of the road, the rails, the steps, the posts. Each corner says: r how light a shade it is, g 0 the ground's
  // own colour, 0.5 white in both halves (the rails), 1 the colour the ground is not (what you must steer round), b an edge that catches the light
  const mass = paint(`float k = night(p), rail = step(.25, vColor.g) * step(vColor.g, .75), other = step(.75, vColor.g); k = mix(k, 1. - k, other); col = mix(half_(k, vColor.r), WHITE * vColor.r, rail); col = mix(col, vec3(.055,.058,.064), k * vColor.b * (1. - rail)); rough = mix(.6, .8, k);`, { vertexColors: true, env: 0.22 });
  return { flip, paint, mass, far: Math.max(...[[T.map.table[0], T.map.table[1]], [T.map.table[2], T.map.table[3]], [T.map.table[0], T.map.table[3]], [T.map.table[2], T.map.table[1]]].map(([x, z]) => Math.hypot(x - cx, z - cz))) + 60 };
}

// Strips along the road, painted by where they are on it
class Strip extends Loft { mesh(mat, cast = true) { const m = super.mesh(mat, cast); m.geometry.setAttribute('aAt', m.geometry.attributes.uv); return m; } }

export function ultraRoad(T, two, noise) {
  const group = new THREE.Group(), n = T.n, light = hillLight(T), top = new Strip(T), shell = new Strip(T), marks = new Strip(T), solid = (i) => !T.gap[i] && !T.wild[i], bitOf = (s) => (s > 0 ? 2 : 1);
  const lit = (i) => K.setRGB(light[i], 0, 0), tone = (v, g = 0) => () => K.setRGB(v, g, 0), foot = (i) => (T.bridge[i] || T.y[i] < CLOTH ? T.y[i] - THICK : CLOTH);
  // Half its width each side, eased where a rail gives way to an open edge
  const edge = [1, 2].map((bit) => { const raw = Array.from({ length: n }, (_, i) => (T.drop[i] & bit ? 9.85 : OUT)); return (i) => { let s = 0; for (let k = -5; k <= 5; k++) s += raw[(i + k + n) % n]; return s / 11 + T.wide[i]; }; }), L = (i) => -edge[0](i), R = (i) => edge[1](i);
  const earth = T.map.dirt; // dirt.js draws the road and its banks, and this only the lines on it
  for (const [s, len] of earth ? [] : runs(T, solid)) {
    const N = len === n ? n : len - 1; top.add(s, N, [L, 0], [(i) => -7 - T.wide[i], 0], lit); top.add(s, N, [(i) => -7 - T.wide[i], 0], [(i) => 7 + T.wide[i], 0], lit); top.add(s, N, [(i) => 7 + T.wide[i], 0], [R, 0], lit);
    shell.add(s, N, [R, 0], [R, foot, true], tone(0.9)); shell.add(s, N, [L, foot, true], [L, 0], tone(0.9));
    if (len < n) for (const e of [s, (s + N) % n]) if (!T.wild[(e + (e === s ? -1 : 1) + n) % n]) { const w = OUT + T.wide[e]; for (const f of [0, 1]) { const b = shell.p.length / 3, sg = f ? -1 : 1; for (const [o, y] of [[-w, foot(e)], [w, foot(e)], [-w, T.y[e]], [w, T.y[e]]]) { shell.p.push(T.x[e] + T.nx[e] * o, y, T.z[e] + T.nz[e] * o); shell.n.push(T.tx[e] * sg, 0, T.tz[e] * sg); shell.uv.push(0, o); shell.c.push(0.8, 0, 0); } shell.idx.push(...(f ? [b, b + 2, b + 1, b + 1, b + 2, b + 3] : [b, b + 1, b + 2, b + 2, b + 1, b + 3])); } }
  }
  if (!earth) for (const [s, len] of runs(T, (i) => solid(i) && T.bridge[i])) shell.add(s, len - 1, [R, foot, true], [L, foot, true], tone(0.5));
  // One smooth rail each side, wherever there is a wall
  if (!earth) for (const [bit, s] of [[1, -1], [2, 1]]) for (const [a, len] of runs(T, (i) => solid(i) && !(T.cut[i] & bit) && !(T.drop[i] & bit))) {
    const at = (o) => (i) => s * (o + T.wide[i]), N = len === n ? n : len - 1, rise = (h) => h, put = (o1, h1, o2, h2, v) => (s > 0 ? shell.add(a, N, [at(o1), rise(h1)], [at(o2), rise(h2)], tone(v, 0.5)) : shell.add(a, N, [at(o2), rise(h2)], [at(o1), rise(h1)], tone(v, 0.5)));
    put(IN, 0, IN + 0.2, RAIL, 0.94); put(IN + 0.2, RAIL, OUT, RAIL, 1.06); put(OUT, RAIL, OUT, 0, 0.9);
  }
  // Side roads: a thin blade of the same road, with a low rail only where there is a wall
  const tuck = (B, o) => (i) => { const m = mainAt(T, B, T.x[i] + T.nx[i] * o(i), T.z[i] + T.nz[i] * o(i)); return m === null ? -0.05 : Math.min(-0.05, m - T.y[i] - 0.24); };
  for (const B of earth ? [] : T.branches) for (const [s, len] of runs(T, (i) => solid(i) && T.path[i] === B.id, true)) {
    const railed = (i, bit) => !(T.drop[i] & bit) && !(T.cut[i] & bit), half = (bit, sg) => (i) => { let v = 0; for (let k = -4; k <= 4; k++) { const j = Math.max(B.start, Math.min(B.start + B.len - 1, i + k)); v += railed(j, bit) ? SIDE[1] : 5.15; } return (sg * v) / 9; }, hl = half(1, -1), hr = half(2, 1);
    const cols = [hl, () => -2.6, () => 0, () => 2.6, hr]; for (let q = 0; q < 4; q++) top.add(s, len - 1, [cols[q], tuck(B, cols[q])], [cols[q + 1], tuck(B, cols[q + 1])], (i) => K.setRGB(light[i], 1, 0));
    const a = tuck(B, hl), b = tuck(B, hr), low = (h) => (i) => h(i) - THICK * 0.8, inn = (f) => (i) => f(i) * 0.84; shell.add(s, len - 1, [hr, b], [inn(hr), low(b)], tone(0.9)); shell.add(s, len - 1, [inn(hl), low(a)], [hl, a], tone(0.9)); shell.add(s, len - 1, [inn(hr), low(b)], [inn(hl), low(a)], tone(0.5));
    for (const [bit, sg] of [[1, -1], [2, 1]]) for (const [f, l] of runs(T, (i) => i >= s && i < s + len && railed(i, bit), true)) { const strip = (o1, h1, o2, h2, v) => (sg > 0 ? shell.add(f, l - 1, [o1, h1], [o2, h2], tone(v, 0.5)) : shell.add(f, l - 1, [-o2, h2], [-o1, h1], tone(v, 0.5))); strip(SIDE[0], 0, SIDE[0] + 0.15, 1.1, 0.94); strip(SIDE[0] + 0.15, 1.1, SIDE[1], 1.1, 1.06); strip(SIDE[1], 1.1, SIDE[1], -0.1, 0.9); }
  }

  // Painted lines, in the colour the road is not
  const on = () => K.setRGB(1, 0, 0), off = () => K.setRGB(0, 0, 0), faint = () => K.setRGB(0.3, 0, 0);
  for (const J of T.jumps) { const w = J.lip < n ? 8.2 : 4.1; for (const [at, dir] of [[J.lip, -1], [J.land, 1]]) if (!T.wild[at]) { const st = dir < 0 ? at - 2 : at; marks.add(J.lip < n ? (st + n) % n : st, 2, [-w, 0.045], [w, 0.045], on); } } // one bar at the edge of every big jump
  for (const M of T.marks) for (let q = 0; q < 3; q++) for (const s of [-1, 1]) { const b = marks.p.length / 3, i0 = (M.at + q * 7) % n; for (const [d, l] of [[0, 5], [2, 5], [4.6, 0], [6.6, 0]]) { const i = (i0 + Math.round(d)) % n, o = l * s; marks.p.push(T.x[i] + T.nx[i] * o, T.high(i, o) + 0.05, T.z[i] + T.nz[i] * o); marks.n.push(0, 1, 0); marks.uv.push(0, o); marks.c.push(0.8, 0, 0); } marks.idx.push(...(s > 0 ? [b + 2, b, b + 3, b, b + 1, b + 3] : [b, b + 2, b + 1, b + 2, b + 3, b + 1])); } // chevrons before the bend that comes up quickest
  for (const Y of T.ways) { const k = (i) => Math.max(0, Math.min(Y.len - 1, (i - Y.from + n) % n)), open = (i) => { const f = Math.min(1, k(i) / 40, (Y.len - 1 - k(i)) / 46); return f * f * (3 - 2 * f); }, at = (o, more = 0) => (i) => Y.lat[0][k(i)] + o + more * open(i); // the plaza: one plain floor, as wide as you may drive, that says nothing about which way to go. Two lines of light only at the way back on to the road
    marks.add(Y.from, Y.len - 1, [at(-11, -31), 0.03], [at(11, 13), 0.03], () => K.setRGB(0.985, 0, 0)); for (const s of [-11, 10.65]) marks.add((Y.from + Y.len - 25) % n, 24, [at(s), 0.05], [at(s + 0.35), 0.05], () => K.setRGB(0, 1, 0)); }
  marks.add(2, 3, [-9.2, 0.045], [9.2, 0.045], on); // the start line
  for (let k = 0; k < FIELD; k++) { const i = n - 5 - Math.floor(k / 2) * 7 - (k % 2) * 3 + 3, m = k % 2 ? 3.6 : -3.6; marks.add(i, 1, [m - 1.7, 0.045], [m + 1.7, 0.045], faint); }

  // Polished, but a mirror only where it is level: on a slope it would show the pale ground instead of the cars. A line of light down each side that falls a little way across the road, and seams you can only just see, which are what shows how fast you are going
  const road = two.paint(`float k = 1. - night(p), l = vAt.y, al = abs(l), side = vColor.g, hill = (vColor.r - .5) * 2.; float b = n(vec2(vAt.x * .004, l * .23)).r;
    vec3 dark = mix(vec3(.0085,.0089,.0104), vec3(.0125,.013,.015), b), pale = vec3(.58,.585,.59) * (.965 + b * .05); // only the faintest streaks along it
    col = mix(pale * (1. + hill * (hill > 0. ? .12 : .42)), dark * exp(hill * 1.9) + vec3(.05,.052,.056) * max(hill, 0.), k);
    float at = side > .5 ? 4.6 : 9.4, ln = line(al - at, side > .5 ? .11 : .15), in_ = at - al, seam = line((abs(fract(vAt.x / 24. + .5) - .5)) * 24., .06) * step(al, at);
    col = mix(col, mix(pale * .82, dark * 2.4, k), seam * .55); col = mix(col, vec3(.8), ln);
    glow = vec3(1., .995, .98) * (ln * LAMP + step(0., in_) * mix(.16, .045, k) * exp(-max(in_, 0.) * mix(.75, .6, k))); rough = mix(.52, .3, smoothstep(.975, .997, vWn.y));`, { at: true, vertexColors: true, env: 0.42, head: `const float LAMP = ${GLOW.lamp.toFixed(2)};` });
  const lines = two.paint(`float k = 1. - night(p); vec3 pale = mix(vec3(.5), vec3(.78,.79,.8), k), dark = mix(vec3(.02), vec3(.0125,.013,.0152), k); col = mix(mix(pale, dark, k), mix(dark, pale, k), vColor.r); glow = vec3(1., .995, .98) * vColor.g * (1. - k) * LAMP; rough = .5;`, { head: `const float LAMP = ${GLOW.lamp.toFixed(2)};`, at: true, vertexColors: true, env: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  if (!earth) { group.add(top.mesh(road), shell.mesh(two.mass), marks.mesh(lines, false)); return group; }
  // Black earth across the white half and white earth across the black one, with a line of light along the top of each bank
  const ground = two.paint(`float k = 1. - night(p), al = abs(vAt.y), bank = vColor.g, dark = vColor.b, hill = (vColor.r - .5) * 2.; vec2 g = p + vWp.y * .37;
    vec4 e1 = texture2D(uNoise, g * .0131), e2 = texture2D(uNoise, mat2(.809, .588, -.588, .809) * g * .031 + .37), e4 = texture2D(uNoise, mat2(.601, -.799, .799, .601) * g * .21 + .71), e5 = texture2D(uNoise, g * .57); float big = smoothstep(.3, .7, e1.r * .55 + e2.r * .45), clod = e4.r * .6 + e4.g * .4, grit = .72 + clod * .34 + e5.g * .2;
    vec3 black = mix(vec3(.0068,.0072,.0084), vec3(.0155,.016,.018), big) * grit * grit * exp(hill * 1.7) + vec3(.04,.042,.045) * max(hill, 0.) * e5.g, white = mix(vec3(.47,.475,.48), vec3(.6,.605,.61), big) * (.55 + grit * .45) * (1. + hill * (hill > 0. ? .14 : .5));
    col = mix(white, black, k) * mix(1., mix(.62, .7, k), dark); float top = line(al - TOP, .13) * step(.9, bank); col = mix(col, vec3(.8), top); glow = vec3(1., .995, .98) * top * LAMP; rough = .92; gH = (clod * .3 + e5.r * .1) * (1. + bank * .4);`, { at: true, vertexColors: true, env: 0.25, head: `const float LAMP = ${GLOW.lamp.toFixed(2)}, TOP = 11.5;` });
  group.add(dirtRoad(T, noise, { foot, air: (i) => T.bridge[i], material: ground, ribbons: T.branches, tuck: (B, x, z, y) => { const m = mainAt(T, B, x, z); return m === null ? -0.05 : Math.min(-0.05, m - y - 0.24); } }), marks.mesh(lines, false)); return group;
}
