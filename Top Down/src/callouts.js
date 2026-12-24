// Decides what is worth shouting about: who hit whom, big crashes, the lead, and the
// gap to it. Pure logic, no drawing or sound, so it can be tested on its own.
// callouts-view.js draws the results and main.js plays them.

import { PACE } from './sim.js';

const STEP = 10; // track samples between timing points
// More happens in a minute of a faster race, so everything is said a little less often.
const wait = (o, k, secs, now) => { if (now - (o[k] ?? -99) < secs * PACE) return false; o[k] = now; return true; };

// Times every car past points all round the track, so the gap between two cars is
// how long ago the one in front was where the other is now.
export class Gaps {
  constructor(T, cars, laps) { this.T = T; this.per = Math.ceil(T.n / STEP); this.last = cars.map(() => 0); this.reset(laps); }
  reset(laps) { const size = this.per * (laps + 2); if (Number.isFinite(size) && size !== this.size) { this.size = size; this.at = this.last.map(() => new Float32Array(size)); } this.at.forEach((a) => a.fill(-1)); this.last.fill(-1); } // time trials have no end, and no gaps either
  point(race, c) { return race.progress(c) / STEP + this.per; } // one lap spare for the grid, which is behind the line
  update(race) {
    race.cars.forEach((c, k) => { const p = Math.floor(this.point(race, c)); if (p <= this.last[k] || p < 0 || p >= this.size || c.finished && c.finished < race.time - 0.1) return; const a = this.at[k], from = this.last[k]; if (from < 0) a[p] = race.time; else for (let i = from + 1; i <= p; i++) a[i] = a[from] + ((race.time - a[from]) * (i - from)) / (p - from); this.last[k] = p; });
  }
  // Seconds from car a back to car b, or null if a was never where b is
  between(race, a, b) { if (a.finished && b.finished) return b.finished - a.finished; const p = this.point(race, b), i = Math.floor(p), s = this.at[race.cars.indexOf(a)], t0 = s[i], t1 = s[i + 1]; return t0 === undefined || t0 < 0 || !(t1 >= 0) ? null : Math.max(0, race.time - (t0 + (t1 - t0) * (p - i))); }
}

const HOW = { oil: ['your oil', 'their oil'], shock: ['your blast', 'a blast'], rocket: ['your rocket', 'a rocket'], ball: ['that ball', 'a ball'] };
const WORD = { oil: 'Slip!', shock: 'Blast!', rocket: 'Boom!', ball: 'Bonk!', block: 'Blocked!' };
const crunch = (v) => (v < 15 ? 'Crunch!' : v < 22 ? 'Crash!' : 'Wrecked!');
export const secs = (t) => (t < 9.95 ? t.toFixed(1) : String(Math.round(t)));
const spoken = (t, kind) => { const n = t < 0.75 ? 0 : Math.round(t); return kind === 'clear' ? `clear-${n >= 4 ? 5 : n}` : `gap-${n > 7 ? 10 : Math.min(5, n)}`; };
export const BIG = 17; // speed of a hit that counts as a big crash

export class Caller {
  // out: big(call), feed(line), word(word), tune(name, volume), voice(line)
  constructor(race, out) { this.race = race; this.out = out; this.gaps = new Gaps(race.T, race.cars, race.laps); this.reset(); }
  reset() { this.gaps.reset(this.race.laps); this.queue = []; this.free = 0; this.t = 0; this.cool = {}; this.mine = null; this.grudge = {}; this.struck = {}; this.smashes = []; this.popped = []; this.place = null; this.placeT = 0; this.leader = null; this.leaderT = 0; this.gap = null; this.check = null; this.lastGap = null; this.over = false; }
  name(c) { return this.race.cars[c]?.name; }
  hold(secs) { this.free = Math.max(this.free, this.t + secs); } // something else is using the big words

  // rank: 3 beats 2 beats 1 when several happen at once. Old news is dropped.
  call(c) { const q = { rank: 1, lasts: 1.5, keep: 1.6, ...c, born: this.t }; this.queue = this.queue.filter((o) => !(o.kind === q.kind && o.rank <= q.rank)); this.queue.push(q); this.queue.sort((a, b) => b.rank - a.rank || a.born - b.born); this.queue.length = Math.min(3, this.queue.length); }

  // One car hit by another's pickup
  hit(how, car, by, near) {
    const { race, t } = this, c = race.cars[car], me = race.player.id; if (!c) return; this.struck[car] = t;
    if (near(c)) this.out.word({ x: c.x, y: c.y, z: c.z, text: WORD[how], kind: how, size: 1 });
    if (by === undefined || by < 0) return; if (by !== car) this.out.feed({ by, how, car });
    if (car === me) { if (by === me) { this.call({ kind: 'ouch', text: 'Your own oil!', mood: 'bad', rank: 2, tune: 'ouch' }); return; } this.grudge[by] = t; this.call({ kind: 'ouch', text: `${this.name(by)} got you`, more: `with ${HOW[how][1]}`, mood: 'bad', rank: 3, tune: 'ouch', voice: `by ${this.name(by)}` }); }
    else if (by === me) { if (!this.mine) this.mine = { t, how, cars: new Set() }; this.mine.cars.add(car); }
  }
  // A blast can catch several cars at once, so wait a moment before saying so
  tally() {
    const M = this.mine; if (!M || this.t - M.t < 0.22) return; this.mine = null; const all = [...M.cars], who = this.name(all[0]), sore = all.find((c) => this.t - (this.grudge[c] ?? -99) < 30), n = all.length;
    if (sore !== undefined) delete this.grudge[sore];
    this.call({ kind: 'got', rank: 3, mood: 'good', tune: 'got', more: `with ${HOW[M.how][0]}`, ...(n > 1 ? { text: n === 2 ? 'Got two of them!' : `Got ${n} of them!`, voice: n === 2 ? 'double' : 'triple' } : sore !== undefined ? { text: `Revenge on ${this.name(sore)}!`, voice: 'revenge' } : { text: `Got ${who}!`, voice: `got ${who}` }) });
  }

  // c was hit at speed v. c.by is the other car, or -1 for the scenery.
  crash(c, v, near) {
    const { t, race, cool } = this, p = race.player, close = near(c); if (v < 9) return;
    this.smashes = this.smashes.filter((s) => t - s.t < 1.3); if (!this.smashes.some((s) => s.c === c)) this.smashes.push({ c, t });
    const heap = this.smashes.filter((s) => Math.hypot(s.c.x - c.x, s.c.z - c.z) < 20);
    if (heap.length > 2 && close && race.time > 4 && wait(cool, 'heap', 20, t)) { cool.big = t; this.call({ kind: 'crash', text: 'Pile-up!', more: `${heap.length} cars`, rank: 3, mood: 'crash', tune: 'crashed', voice: 'pileup' }); }
    if (t - (this.struck[c.id] ?? -9) < 0.7) return; // a pickup, train or rock did it, and that has its own words
    this.popped = this.popped.filter((w) => t - w.t < 0.8);
    if (close && !this.popped.some((w) => Math.hypot(w.x - c.x, w.z - c.z) < 12)) { this.popped.push({ x: c.x, z: c.z, t }); this.out.word({ x: c.x, y: c.y, z: c.z, text: crunch(v), kind: 'crash', size: Math.min(1.5, 0.7 + v * 0.03) }); }
    if (v < BIG) return; const other = c.by >= 0 && race.cars[c.by];
    if (wait(cool, `feed${Math.min(c.id, other ? other.id : 99)}`, 1.5, t)) this.out.feed(other ? { by: other.id, how: 'crash', car: c.id } : { by: c.id, how: 'crash' });
    if (c === p) { if (wait(cool, 'big', race.T.map.calmTalk ? 22 : 10, t)) this.call({ kind: 'crash', text: 'Big crash!', more: other ? `with ${other.name}` : '', rank: 2, mood: 'crash', tune: 'crashed', voice: `crash-${1 + ((Math.random() * 3) | 0)}` }); }
    else if (close && v > BIG + 3 && other !== p && wait(cool, 'big', race.T.map.calmTalk ? 34 : 16, t)) this.call({ kind: 'crash', text: `Big crash for ${c.name}`, rank: 1, mood: 'crash', tune: 'crashed', voice: `crash ${c.name}` });
  }

  event(e, near, all) {
    const { race } = this, p = race.player, saved = (car) => race.cars[car].popped || all.some((q) => q.type === 'pop-shield' && q.car === car);
    if (e.type === 'spin') this.hit('oil', e.car, e.by, near);
    if (e.type === 'blasted') this.hit('shock', e.car, e.by, near);
    if (e.type === 'bang' && e.car >= 0) { if (!saved(e.car)) this.hit('rocket', e.car, e.by, near); else if (e.by === p.id) this.call({ kind: 'got', text: `${this.name(e.car)} blocked it`, rank: 2, mood: 'bad' }); }
    if (e.type === 'boing' && e.by >= 0 && e.by !== e.car && e.v > 15) this.hit('ball', e.car, e.by, near);
    if (e.type === 'pop-shield') { const c = race.cars[e.car]; if (c && near(c)) this.out.word({ x: c.x, y: c.y, z: c.z, text: WORD.block, kind: 'shield', size: 1 }); if (e.car === p.id) this.call({ kind: 'block', text: 'Blocked!', rank: 2, mood: 'good', voice: 'blocked' }); }
    if (e.type === 'flip' || e.type === 'breach') {
      const c = race.cars[e.car], how = { fence: 'through the fence', tyres: 'through the tyres', wall: 'over the wall' }[e.kind], me = p.id, by = e.by ?? -1, flip = e.type === 'flip', told = this.t - (this.struck[e.car] ?? -9) < 1.2 && flip; this.struck[e.car] = this.t;
      if (near(c)) this.out.word({ x: c.x, y: c.y, z: c.z, text: flip ? 'Flipped!' : 'Smash!', kind: 'crash', size: 1.35 });
      if (!told && (e.car === me || by === me)) this.cool.big = this.t; // these say it better than "Big crash!"
      if (by >= 0 && by !== e.car && !told) {
        this.out.feed({ by, how: 'crash', car: e.car });
        if (by === me) this.call({ kind: 'got', rank: 3, mood: 'good', tune: 'got', text: flip ? `Flipped ${c.name}!` : `${c.name}: gone!`, more: how || '', voice: `${flip ? 'flip' : 'off'} ${c.name}` });
        else if (e.car === me) { this.grudge[by] = this.t; this.call({ kind: 'ouch', rank: 3, mood: 'bad', tune: 'ouch', text: flip ? `${this.name(by)} flipped you` : `${this.name(by)} got you`, more: how || '', voice: flip ? `flipped by ${this.name(by)}` : `through ${e.kind}` }); }
      } else if (e.car === me && !flip) this.call({ kind: 'ouch', rank: 2, mood: 'bad', tune: 'ouch', text: 'Off you go!', more: how || '', voice: `through ${e.kind}` });
      if (e.car !== me && by !== me && !told && near(c) && wait(this.cool, 'roll', this.race.T.map.calmTalk ? 34 : 15, this.t)) { this.cool.big = this.t; this.call({ kind: 'crash', rank: 1, mood: 'crash', text: flip ? `${c.name} rolls it!` : `${c.name} is off!`, more: how || '', voice: flip ? `roll-${1 + ((Math.random() * 2) | 0)}` : 'off' }); }
    }
    if (e.type === 'boom') { this.struck[e.car] = this.t; if (e.car === p.id) { this.cool.big = this.t; this.call({ kind: 'ouch', rank: 3, mood: 'bad', tune: 'ouch', text: 'In pieces!', voice: 'pieces' }); } } // missed the way back onto the road
    if (e.type === 'train' || e.type === 'rock' || e.type === 'squash') { this.struck[e.car] = this.t; const c = race.cars[e.car]; if (near(c)) this.out.word({ x: c.x, y: c.y, z: c.z, text: e.type === 'squash' ? 'Splat!' : 'Bang!', kind: 'crash', size: 1.3 }); this.out.feed({ how: e.type, car: e.car }); }
  }

  // events: what play.js reported this frame. near(c): is it on screen?
  update(dt, events, near) {
    const { race } = this, p = race.player; this.t += dt; if (race.count > 0.6 || this.over) return;
    for (const e of events) this.event(e, near, events);
    for (const c of race.cars) { if (c.hit > 0) this.crash(c, c.hit, near); if (c.fell && !this[`fell${c.id}`]) { this.out.feed({ how: 'fell', car: c.id }); if (c === p) this.out.voice('edge'); } this[`fell${c.id}`] = c.fell; }
    this.tally(); this.gaps.update(race); this.order(dt); this.timing();
    if (this.t >= this.free) { this.queue = this.queue.filter((q) => this.t - q.born < q.keep); const q = this.queue.shift(); if (q) { this.free = this.t + q.lasts; this.out.big(q); if (q.tune) this.out.tune(q.tune, q.loud || 0.5); if (q.voice) this.out.voice(q.voice); } }
  }

  // Who leads, and places won and lost. A change has to last a moment to count.
  order(dt) {
    const { race } = this, p = race.player, place = race.order.indexOf(p), lead = race.order[0], early = race.time < 5; if (p.finished) return;
    if (this.place === null || early) { this.place = place; this.leader = lead; return; }
    this.placeT = place === this.place ? 0 : this.placeT + dt;
    if (this.placeT > 0.45) {
      const was = this.place; this.place = place; this.placeT = 0;
      if (place === 0) this.call({ kind: 'lead', text: 'Into the lead!', rank: 3, mood: 'good', tune: 'lead', voice: 'lead', keep: 3 }); else if (was === 0) this.call({ kind: 'lead', text: 'Lost the lead', more: `to ${lead.name}`, rank: 2, mood: 'bad', tune: 'lost', voice: 'lost', keep: 3 }); else this.out.tune(place < was ? 'up' : 'down', 0.3);
    }
    this.leaderT = lead === this.leader ? 0 : this.leaderT + dt;
    if (this.leaderT > 1.2) { const was = this.leader; this.leader = lead; this.leaderT = 0; if (lead !== p && was !== p && wait(this.cool, 'leader', 22, this.t)) { this.out.feed({ how: 'lead', car: lead.id }); this.out.voice(`lead ${lead.name}`); } }
  }

  // The gap to the leader, or back to second place when that is you
  timing() {
    const { race, t } = this, p = race.player; if (race.solo) { this.gap = null; return; } if (race.time < 4 || p.finished) { if (race.time < 4) this.gap = null; return; }
    const leading = race.order[0] === p, other = leading ? race.order[1] : race.order[0], now = leading ? this.gaps.between(race, p, other) : this.gaps.between(race, other, p); if (now === null || !other) return;
    const G = this.gap; if (!G || G.other !== other) { this.gap = { other, leading, secs: now, show: now, trend: 0, past: now, pastT: t }; }
    else { G.secs = now; if (t - G.pastT > 1.5) { const d = now - G.past; G.trend = Math.abs(d) < 0.12 ? 0 : Math.sign(leading ? d : -d); G.past = now; G.pastT = t; } if (wait(this.cool, 'show', 0.2, t)) G.show = now; } // trend: 1 is good news
    // Called out at the line and half way round
    const T = race.T, u = Math.floor((race.progress(p) / T.n) * 2 + 1e-6); if (this.check === null) { this.check = u; return; }
    if (u > this.check) {
      this.check = u; if (u < 1) return; const line = u % 2 === 0, same = this.lastGap?.leading === leading, moved = same ? (leading ? now - this.lastGap.secs : this.lastGap.secs - now) : 0; this.lastGap = { leading, secs: now };
      const change = Math.abs(moved) < 0.1 ? '' : leading ? `${secs(Math.abs(moved))}s ${moved > 0 ? 'further clear of' : 'closer to'} ${other.name}` : `${secs(Math.abs(moved))}s ${moved > 0 ? 'closer to' : 'further from'} ${other.name}`;
      this.call({ kind: 'gap', text: `${secs(now)}s ${leading ? 'clear' : 'behind'}`, more: change || `${leading ? 'of' : ''} ${other.name}`.trim(), rank: 1, keep: 4.5, lasts: 1.9, mood: leading || moved > 0.1 ? 'good' : moved < -0.1 ? 'bad' : '', tune: leading || moved >= 0 ? 'closer' : 'further', loud: 0.34, voice: line ? '' : spoken(now, leading ? 'clear' : 'gap') });
    }
    if (!leading && now < 0.6 && race.time > 12 && wait(this.cool, 'close', 25, t)) this.out.voice('gap-0');
  }

  // The race is over. Returns the line for the announcer.
  finish() { this.over = true; const { race } = this, p = race.player, place = race.order.indexOf(p), next = race.order[1], tight = place === 0 && next && (next.finished ? next.finished - p.finished : this.gaps.between(race, p, next) ?? 9) < 0.4; return tight ? 'close' : ['win', 'second', 'third'][place] || 'finish'; }
}
