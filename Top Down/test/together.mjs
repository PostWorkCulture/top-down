// A friend on the island: two riders on two screens with a poor line between them. Each has to see the other where they are, on the ground and in
// one piece, and nothing that arrives may do any harm.
import assert from 'node:assert/strict';
import { World } from '../src/explore/world.js';
import { Roam, HOME } from '../src/explore/ride.js';
import { Together } from '../src/explore/together.js';
import { dice } from '../src/explore/land.js';
import { touch } from '../src/shape.js';
import { GARAGE } from '../src/shape.js';

const net = { t: 5000, lag: 60, jitter: 40, loss: 0.08, up: true }, r = dice(77);
function side(off, guest, style) {
  const w = new World(), race = new Roam({ n: 1 }, w, null, { store: null }), S = { w, race, box: [], news: [], sent: 0 }, pal = (S.pal = race.pal = new Together(race)); race.pick = style; race.dress();
  const post = (kind, m, sure) => { if (net.up && (sure || r() > net.loss)) S.other.box.push({ at: net.t + net.lag + r() * net.jitter, kind, m }); }; pal.connect({ guest, now: () => net.t + off, fast: (v) => { S.sent += v.byteLength; post('data', v.buffer.slice(0)); }, send: (m) => post('message', JSON.parse(JSON.stringify(m)), true) }); return S;
}
const A = side(0, false, GARAGE[0]), B = side(9, true, GARAGE[1]); A.other = B; B.other = A; // their clocks are a little apart
const idle = { steer: 0, throttle: 0, brake: false, response: 14, trick: 0, turn: 0 };
function frame(S, secs, input) { const due = S.box.filter((q) => q.at <= net.t); S.box = S.box.filter((q) => q.at > net.t); for (const q of due) S.pal[q.kind](q.m); for (let k = 0; k < 2; k++) S.race.update(secs / 2, input); S.pal.tick(secs); const c = S.race.player; for (const e of S.race.news.splice(0)) { S.news.push(e); if (e.type === 'made') S.pal.made(e); } for (const q of S.race.cars) { q.landed = 0; q.sweet = 0; q.hit = 0; } S.race.moved = false; return c; }
const run = (secs, a, b, see = () => {}) => { const DT = 1 / 60; for (let t = 0; t < secs; t += DT) { net.t += DT * 1000; frame(A, DT, typeof a === 'function' ? a(A, t) : a); frame(B, DT, typeof b === 'function' ? b(B, t) : b); see(t); } };

/* ---------- Turning up ---------- */
const J = A.w.jumps.find((q) => q.id === 'rush'), far = A.w.jumps.find((q) => Math.hypot(q.x - J.x, q.z - J.z) > 900); A.race.toJump(far, 0); assert.equal(A.race.cars.length, 1, 'nobody there yet'); run(1, idle, idle);
assert.equal(A.race.cars.length, 2); assert.equal(B.race.cars.length, 2); assert(A.news.some((e) => e.type === 'friend' && e.here && !e.back)); { const a = A.race.player, b = B.race.player, d = Math.hypot(a.x - b.x, a.z - b.z); assert(d > 2.5 && d < 16, `whoever joins starts beside the other, not ${d.toFixed(0)} m off`); assert(!touch(a, b)); }
assert.equal(A.race.cars[1].style, GARAGE[1], 'on the bike they chose'); assert.equal(B.race.player.style, GARAGE[1]);

/* ---------- Riding about ---------- */
{ // both of them let loose, jumping and doing tricks: is each where the other one sees them?
  const off = [], low = [], drive = (seed) => { const q = dice(seed); let hold = 0, steer = 0, trick = 0, use = false; return ({ race }, t) => { hold -= 1 / 60; trick = 0; if (hold < 0) { hold = 0.3 + q() * 2; steer = q() < 0.5 ? 0 : (q() - 0.5) * 1.6; use = q() < 0.4; if (race.player.air) trick = 1 + Math.floor(q() * 3); if (Math.hypot(race.player.x, race.player.z) > 1000) steer = 1; } void t; return { ...idle, throttle: 1, steer, trick, use: use && hold > 0.2 }; }; };
  A.race.toJump(J, 0); B.race.put(300, 200, 1, 10); run(45, drive(3), drive(8), (t) => { if (t < 2) return; for (const [S, O] of [[A, B], [B, A]]) { const seen = S.race.cars[1], is = O.race.player; assert([seen.x, seen.y, seen.z, seen.h, seen.vx, seen.vy, seen.vz, seen.pitch, seen.roll, seen.loop].every(Number.isFinite), 'not a number'); off.push(Math.hypot(seen.x - is.x, seen.y - is.y, seen.z - is.z)); low.push(S.w.floor(seen.x, seen.z, seen.y + 2.5) - seen.y); } });
  const at = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)]; assert(at(off, 0.5) < 1.2, `usually ${at(off, 0.5).toFixed(1)} m out`); assert(at(off, 0.95) < 7, `one time in twenty ${at(off, 0.95).toFixed(1)} m out`); assert(at(low, 0.98) < 0.8, `sunk ${at(low, 0.98).toFixed(1)} m into the ground`);
  console.log(`together: ${at(off, 0.5).toFixed(2)} m out as a rule, ${at(off, 0.95).toFixed(1)} m at worst, ${Math.round(A.sent / 1024 / 46)} kB a second`);
}

/* ---------- Into each other ---------- */
{ let deep = 0, knocks = 0; const flat = [...HOME.slice(0, 2)]; A.race.put(flat[0], flat[1], 0, 0); B.race.put(flat[0] + 40, flat[1], Math.PI, 0); run(0.5, idle, idle); run(5, { ...idle, throttle: 1 }, { ...idle, throttle: 1 }, () => { for (const S of [A, B]) { const hit = Math.abs(S.race.player.y - S.race.cars[1].y) < 1.6 && touch(S.race.player, S.race.cars[1]); if (hit) { deep = Math.max(deep, hit[2]); knocks++; } assert(!(S.race.player.flipT > 0 && S.race.player.crash), 'nobody comes off for a knock'); } }); assert(deep < 1.6, `${deep.toFixed(1)} m into each other`); }

/* ---------- Going to them ---------- */
for (const S of [{ x: J.x, z: J.z, h: J.h }, ...A.w.jumps.filter((_, k) => k % 5 === 0).map((q) => ({ x: q.x - q.c * 60, z: q.z - q.sn * 60, h: q.h })), ...A.w.solidsList?.() || []]) { S.y = A.w.floor(S.x, S.z, 99); const ok = A.race.beside(S), c = A.race.player, d = Math.hypot(c.x - S.x, c.z - S.z); assert(d < 15 && Math.abs(c.y - S.y) < 1.7, 'not beside them'); if (ok) assert(d > 3 && A.race.clear(c.x, c.z, c.y)); }

/* ---------- News and nonsense ---------- */
B.news.length = 0; A.pal.made({ J, dist: 71.4 }); run(0.4, idle, idle); assert(B.news.some((e) => e.type === 'friend' && e.made === B.w.jumps[A.w.jumps.indexOf(J)] && e.dist === 71), 'your friend hears of your jump');
B.news.length = 0; for (const m of [{ e: 'made', n: 999, d: 5 }, { e: 'made', n: 'x' }, { e: 'made', n: 1, d: NaN }, { e: 'blast', n: 1 }, {}]) B.pal.message(m); assert.equal(B.news.length, 0);
{ const good = A.pal.report(), was = { ...B.pal.told }; for (const spoil of [(v) => { v[5] = NaN; }, (v) => { v[6] = 1e9; }, (v) => { v[0] = 1; }, (v) => { v[2] = 77; }, (v) => { v[1] = -4; }, (v) => { v[8] = Infinity; }]) { const v = good.slice(); spoil(v); B.pal.data(v.buffer); } B.pal.data(new ArrayBuffer(8)); B.pal.data(new ArrayBuffer(4000)); assert.equal(B.pal.told.x, was.x); assert.equal(B.pal.told.when, was.when, 'nonsense is left out'); }

{ // a small tree they ride over goes down here too, once, and a big one stays up
  const at = { x: 50.5, y: 3, z: 20.25, vx: 12, vz: 5 }, was = B.w.trunks; B.w.trunks = () => Float32Array.from([50, 20, 3, 0.4, 1, 77, 51, 20.5, 3, 0.6, 0, 78, 90, 20, 3, 0.4, 1, 79]); B.race.news.length = 0; B.pal.fell(at); B.pal.fell(at); assert.deepEqual(B.race.news.filter((e) => e.type === 'felled').map((e) => e.id), [77]); assert(B.w.down.has(50 * 4096 + 20)); B.w.down.clear(); B.w.trunks = was; B.race.news.length = 0;
}

/* ---------- Gone quiet, gone, and back ---------- */
A.race.toJump(J, 30); run(0.8, { ...idle, throttle: 1 }, idle); net.up = false; run(2, { ...idle, throttle: 1 }, idle); { const c = B.race.cars[1], x = c.x, z = c.z; assert.equal(c.vx, 0); run(1, idle, idle); assert(Math.hypot(c.x - x, c.z - z) < 0.5, 'no news: they stand still'); } net.up = true; run(1.5, idle, idle); { const c = B.race.cars[1], a = A.race.player; assert(Math.hypot(c.x - a.x, c.z - a.z) < 2, 'and are right again as soon as there is some'); }
B.news.length = 0; B.box.length = 0; B.pal.gone({ lost: true }); assert.equal(B.race.cars.length, 1); assert(B.race.news.some((e) => e.type === 'friend' && e.lost)); const [bx, bz] = [B.race.player.x, B.race.player.z]; run(0.6, idle, idle); assert.equal(B.race.cars.length, 2); assert(B.news.some((e) => e.here && e.back)); assert(Math.hypot(B.race.player.x - bx, B.race.player.z - bz) < 5, 'back after a hiccup, nobody is moved');
B.pal.gone({ left: true }); assert.equal(B.race.cars.length, 1); B.pal.gone({ left: true }); assert.equal(B.race.news.filter((e) => e.left).length, 1, 'said once'); B.race.reset(); assert.equal(B.race.cars.length, 1);
console.log('OK');
