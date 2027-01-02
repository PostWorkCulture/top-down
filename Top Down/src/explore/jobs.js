// Challenges on the island. A small lit hexagon on the ground offers one when you ride through it: a pizza to deliver against the clock,
// so many jumps, so many tricks. Each pays cash, and costs some if you fail. Pure logic, no drawing: job-view.js draws the hexagons, job-board.js has the words on screen.
import { TRICKS } from '../tricks.js';

export const KINDS = {
  pizza: { name: 'Pizza run', colour: 0xe8503c },
  jumps: { name: 'Jump challenge', colour: 0x2f9be8 },
  tricks: { name: 'Trick challenge', colour: 0xa85cf0 },
  sprint: { name: 'Sprint run', colour: 0x38c980 },
};
// r: how big a hexagon is, corner to middle. reach: how near its middle you must come. there: the same for where a pizza goes.
// offer: seconds the card stays up, and far: or until you are this far away. again: what one pays the second time and after. fine: how much of what it would have paid you lose if you fail or give up.
// lift: put down further away than this in one go (by the map, or back to a spawn point) and the pizza no longer counts.
// apart: how far hexagons keep from each other, and yard: from the box in front of a garage. mark: how big the one is where a pizza goes,
// and the customer stands just outside it
export const HEX = { r: 2.6, reach: 3.2, there: 6, mark: 4.3, offer: 8, far: 70, again: 0.25, fine: 0.25, lift: 80, apart: 30, yard: 22 };

// at: about where the hexagon goes, the nearest clear and level ground is found. time: seconds. pay: cash, the first time.
// A pizza goes to: [a kind of building or '', about where]. A jump counts from `least` metres; named: only the big ones with a name, each once
export const JOBS = [
  { id: 'barn', kind: 'pizza', name: 'Farm fresh', at: [10, 255], to: ['barn', -90, 90], who: 'Farmer Barleymow', where: 'the barn north of town', time: 25, pay: 30 },
  { id: 'mill', kind: 'pizza', name: 'Stone baked', at: [150, 300], to: ['windmill', 455, -330], who: 'Doris', where: 'the windmill', time: 50, pay: 60 },
  { id: 'plane', kind: 'pizza', name: 'In-flight meal', at: [215, 505], to: ['terminal', 860, 790], who: 'Captain Flaps', where: 'the airport terminal', time: 32, pay: 50 },
  { id: 'site', kind: 'pizza', name: 'Site lunch', at: [-215, 400], to: ['digger', -800, 400], who: 'Big Dave', where: 'the diggers in the quarry', time: 28, pay: 50 },
  { id: 'piste', kind: 'pizza', name: 'Deep pan, deep snow', at: [-60, 262], to: ['chalet', 60, -700], who: 'Heidi', where: 'a chalet in the Big Whites', time: 42, pay: 80 },
  { id: 'rim', kind: 'pizza', name: 'Extra hot', at: [215, 330], to: ['', 1020, -525], who: 'Professor Magma', where: 'the foot of Mount Grumble', time: 90, pay: 120 },
  { id: 'hotrun', kind: 'pizza', name: 'Hot pursuit', heat: true, at: [-140, 485], to: ['', 260, 1080], who: 'Sunny Lou', where: 'Sandy Bottom beach', time: 50, pay: 110 },

  { id: 'five', kind: 'jumps', name: 'Five alive', at: [-180, -120], count: 5, least: 15, time: 75, pay: 40 },
  { id: 'dunes', kind: 'jumps', name: 'Dune hopper', at: [900, 120], count: 8, least: 15, time: 100, pay: 60 },
  { id: 'long', kind: 'jumps', name: 'Long shot', at: [640, 900], count: 1, least: 80, time: 120, pay: 70 },
  { id: 'three', kind: 'jumps', name: 'The big three', at: [205, 560], count: 3, named: true, time: 300, pay: 100 },
  { id: 'alpine', kind: 'jumps', name: 'Summit piste', at: [-482, -1098], count: 3, least: 25, time: 90, pay: 85 },

  { id: 'flips', kind: 'tricks', name: 'Flip side', at: [135, 560], count: 3, trick: 'backflip', time: 120, pay: 50 },
  { id: 'super', kind: 'tricks', name: 'Cape not included', at: [-880, 300], count: 3, trick: 'superman', time: 120, pay: 60 },
  { id: 'combo', kind: 'tricks', name: 'Two for one', at: [760, -80], count: 3, combo: 2, time: 180, pay: 90 },
  { id: 'set', kind: 'tricks', name: 'The full set', at: [-120, -640], count: 5, different: true, time: 180, pay: 120 },
  { id: 'piperun', kind: 'tricks', name: 'Half-pipe hero', at: [474, -1108], count: 4, different: true, time: 120, pay: 100 },

  { id: 'strand', kind: 'sprint', name: 'Strand sprint', at: [-260, 1180], gates: [[20, 1200], [320, 1180], [640, 1100]], count: 3, time: 55, pay: 70 },
  { id: 'quarryrun', kind: 'sprint', name: 'Quarry dash', at: [-740, 480], gates: [[-820, 190], [-1040, 120], [-1160, 360]], count: 3, time: 55, pay: 75 },
  { id: 'canyonrun', kind: 'sprint', name: 'Canyon express', at: [760, 290], gates: [[980, 260], [1160, 40], [1100, -210]], count: 3, time: 65, pay: 85 },
  { id: 'volcanorun', kind: 'sprint', name: 'Volcano run', at: [580, -340], gates: [[750, -485], [855, -670], [1005, -510]], count: 3, time: 70, pay: 100 },
];

export const money = (n) => `£${Math.round(n)}`;
const hyp = Math.hypot, bits = (n) => { let k = 0; for (; n; n &= n - 1) k++; return k; };

// The nearest place to (x, z) that is dry, level, off the roads and clear of buildings, run-ups and landings. keep: [{ x, z, r }] to stay out of
export function settle(w, x, z, r = 4, far = 90, keep = []) {
  for (let q = 0; q < 700; q++) {
    const a = q * 2.39996, d = Math.sqrt(q) * (far / 26.5), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, y = w.ground(X, Z), e = 2.5;
    if (y < 1 || !w.clear(X, Z, r, 3) || w.ahead(X, Z, r, 200) || keep.some((p) => hyp(p.x - X, p.z - Z) < p.r)) continue;
    if (Math.max(Math.abs(w.ground(X + e, Z) - y), Math.abs(w.ground(X - e, Z) - y), Math.abs(w.ground(X, Z + e) - y), Math.abs(w.ground(X, Z - e) - y)) > 0.4) continue;
    return { x: Math.round(X * 10) / 10, z: Math.round(Z * 10) / 10, y };
  }
  return null;
}

// What its card says: { kind, title, line, meta }
export function brief(P) {
  const J = P.J, name = KINDS[J.kind].name, T = J.trick && J.trick !== 'backflip' ? TRICKS.find((t) => t && t.id === J.trick) : null, s = J.count > 1 ? 's' : '';
  const line = J.kind === 'pizza' ? `One hot pizza for ${J.who} at ${J.where}.${J.heat ? ' Police will chase!' : ''}`
    : J.kind === 'sprint' ? `Hit all ${J.count} checkpoint gates before time runs out.`
    : J.kind === 'jumps' ? (J.named ? `Make ${J.count} different big jumps, the ones with a name.` : J.count > 1 ? `Land ${J.count} jumps of ${J.least} m or more.` : `Land one jump of ${J.least} m or more.`)
    : J.combo ? `Land ${J.combo} tricks in one jump, ${J.count} times.` : J.different ? `Land ${J.count} different tricks.` : `Land ${J.count} ${T ? `${T.short || T.name}${s}` : `backflip${s}`}.`;
  const time = J.time >= 120 ? `${Math.round(J.time / 60)} minutes` : `${J.time} seconds`;
  return { kind: name, title: J.name, line, meta: J.kind === 'pizza' || J.kind === 'sprint' ? `${Math.round(P.far / 10) * 10} m in ${time}` : `In ${time}` };
}

export class Jobs {
  constructor(roam, { store = roam.store } = {}) {
    this.roam = roam; this.w = roam.w; this.store = store; this.kept = this.load(); this.offer = null; this.job = null; this.inside = null; this.clock = 0;
    const keep = (this.w.garages || []).map((G) => ({ x: G.px, z: G.pz, r: HEX.yard })); this.pads = [];
    for (const J of JOBS) { const at = settle(this.w, J.at[0], J.at[1], 4, 90, keep); if (!at) continue; const P = { J, ...at, to: null, far: 0 }; keep.push({ x: at.x, z: at.z, r: HEX.apart }); this.pads.push(P); }
    for (const P of this.pads) {
      if (P.J.kind === 'pizza') { P.to = this.customer(P.J.to, keep); if (P.to) { P.far = hyp(P.to.x - P.x, P.to.z - P.z); keep.push({ x: P.to.x, z: P.to.z, r: HEX.apart }); } }
      if (P.J.kind === 'sprint') {
        P.gates = []; let px = P.x, pz = P.z;
        for (const [gx, gz] of P.J.gates || []) { const at = settle(this.w, gx, gz, 5, 110, keep); if (!at) { P.gates = null; break; } P.gates.push(at); P.far += hyp(at.x - px, at.z - pz); px = at.x; pz = at.z; keep.push({ x: at.x, z: at.z, r: HEX.apart }); }
      }
    }
    this.pads = this.pads.filter((P) => (P.J.kind !== 'pizza' || P.to) && (P.J.kind !== 'sprint' || (P.gates && P.gates.length === P.J.count)));
  }
  // Where a customer waits: beside the nearest building of that kind, facing whoever comes from the town. man: where they stand, at the edge of
  // the hexagon and out of the line you ride in on. Every pizza has one: a run with nobody to give it to is not offered at all
  customer([k, x, z], keep) {
    let B = null, least = 1e9; if (k) for (const b of this.w.blocks) { const d = hyp(b.x - x, b.z - z); if (b.k === k && d < least) { least = d; B = b; } }
    const at = settle(this.w, B ? B.x : x, B ? B.z : z, 6, 120, keep); if (!at) return null; const h = Math.atan2(395 - at.z, -at.x), d = HEX.mark + 0.6, mx = at.x - Math.sin(h) * d, mz = at.z + Math.cos(h) * d;
    return { ...at, h, man: { x: mx, z: mz, y: this.w.ground(mx, mz) } };
  }
  load() { try { const s = JSON.parse(this.store?.getItem('drift-jobs')) || {}; return { cash: Math.max(0, +s.cash || 0), done: s.done && typeof s.done === 'object' ? s.done : {}, best: s.best && typeof s.best === 'object' ? s.best : {} }; } catch { return { cash: 0, done: {}, best: {} }; } }
  save() { try { this.store?.setItem('drift-jobs', JSON.stringify(this.kept)); } catch { /* private browsing: lasts until the page closes */ } }
  get cash() { return this.kept.cash; }
  earn(n) { this.kept.cash += n; this.save(); } // from something other than a hexagon, see police.js
  fine(n) { const paid = Math.min(this.kept.cash, Math.round(n)); if (paid) { this.kept.cash -= paid; this.save(); } return paid; } // never more than you have. Gives back what it came to
  tell(what, more = {}) { this.roam.news.push({ type: 'job', what, ...more }); }
  // What it would pay now
  pay(J) { return this.kept.done[J.id] ? Math.max(5, Math.round((J.pay * HEX.again) / 5) * 5) : J.pay; }

  // And what it costs to fail
  risk(J) { return Math.round(this.pay(J) * HEX.fine); }

  // Every step of the ride. secs: real seconds
  update(secs, c) {
    if (this.roam.time < this.clock) { this.offer = this.job = this.inside = null; this.tell('gone'); } this.clock = this.roam.time; // the ride was started again
    const moved = this.px === undefined ? 0 : hyp(c.x - this.px, c.z - this.pz); this.px = c.x; this.pz = c.z;
    // Riding into a hexagon
    let on = null; for (const P of this.pads) if (Math.abs(c.x - P.x) < HEX.reach && Math.abs(c.z - P.z) < HEX.reach && hyp(c.x - P.x, c.z - P.z) < HEX.reach && Math.abs(c.y - P.y) < 2.4) on = P;
    if (on && on !== this.inside && !this.job) { this.offer = { P: on, t: HEX.offer }; this.tell('offer', { P: on }); } this.inside = on;
    const O = this.offer; if (O) { if (on === O.P) O.t = HEX.offer; else O.t -= secs; if (O.t <= 0 || hyp(c.x - O.P.x, c.z - O.P.z) > HEX.far) this.pass(); }
    const Q = this.job; if (!Q) return; const J = Q.J;
    if (J.kind === 'pizza') { if (moved > HEX.lift) return this.lose('lift'); const T = Q.P.to; Q.away = hyp(c.x - T.x, c.z - T.z); if (Q.away < HEX.there && Math.abs(c.y - T.y) < 4) return this.win(); }
    if (J.kind === 'sprint') { if (moved > HEX.lift) return this.lose('lift'); const G = Q.P.gates[Q.n]; if (G) { Q.away = hyp(c.x - G.x, c.z - G.z); if (Q.away < HEX.there + 2 && Math.abs(c.y - G.y) < 5) { this.count(1); if (!this.job) return; } } }
    Q.left -= secs; if (Q.left <= 0) this.lose('late');
  }
  // Came down from a jump: base is what ride.js knows about it
  landed(c, base) {
    const Q = this.job; if (!Q || base.fell) return; const J = Q.J, T = base.tricked;
    if (J.kind === 'jumps' && !J.named && base.dist >= J.least) this.count(1);
    if (J.kind !== 'tricks' || !T) return; const flips = T.loops || 0;
    if (J.combo) { if (bits(T.did) + (flips ? 1 : 0) >= J.combo) this.count(1); }
    else if (J.different) { const was = Q.got.size; for (let k = 1; k < TRICKS.length; k++) if (T.did & (1 << k)) Q.got.add(TRICKS[k].id); const front = T.front ?? (!T.back ? flips : 0), backs = T.backs ?? (T.back ? flips : 0); if (front > 0) Q.got.add('frontflip'); if (backs > 0) Q.got.add('backflip'); this.count(Q.got.size - was); }
    else if (J.trick === 'backflip') { const backs = T.backs ?? (T.back ? flips : 0); if (backs > 0) this.count(backs); }
    else { const k = TRICKS.findIndex((t) => t && t.id === J.trick); if (k > 0 && T.did & (1 << k)) this.count(1); }
  }
  // Made one of the big jumps with a name
  made(B) { const Q = this.job; if (Q && Q.J.named && !Q.got.has(B.id)) { Q.got.add(B.id); this.count(1); } }
  count(n) { const Q = this.job; if (!Q || n <= 0) return; Q.n = Math.min(Q.J.count, Q.n + n); if (Q.n >= Q.J.count) this.win(); else this.tell('count', { J: Q.J, n: Q.n }); }

  // The card: taken, or not. Direct start by id is also supported for co-op invites
  start(byId = null) {
    const P = byId ? this.pads.find((q) => q.J.id === byId) : this.offer?.P;
    if (!P || this.job) return false; this.offer = null; const J = P.J;
    this.job = { P, J, left: J.time, n: 0, got: new Set(), away: P.far };
    if (J.heat) this.roam.police?.trigger();
    this.tell('start', { P, J }); return true;
  }
  pass() { if (!this.offer) return; this.offer = null; this.tell('gone'); }
  quit() { if (this.job) this.lose('quit'); }
  win() {
    const Q = this.job, J = Q.J, first = !this.kept.done[J.id], pay = this.pay(J), took = Math.round((J.time - Q.left) * 10) / 10, best = this.kept.best[J.id], quicker = !first && took < best;
    this.kept.cash += pay; this.kept.done[J.id] = (this.kept.done[J.id] || 0) + 1; if (first || quicker) this.kept.best[J.id] = took; this.save(); this.job = null; this.tell('won', { P: Q.P, J, pay, first, quicker, took, spare: Math.max(0, Q.left) });
  }
  lose(why) { const Q = this.job, paid = this.fine(this.risk(Q.J)); this.job = null; this.tell('lost', { P: Q.P, J: Q.J, why, n: Q.n, paid }); }
}
