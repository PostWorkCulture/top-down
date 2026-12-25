// Which moments of a cup are worth seeing again at the prize giving. Rules only: reel.js films them.
export const BEFORE = 1.8, AFTER = 1.2; // seconds of film each side of a moment
export const EACH = 2, MOST = 6; // clips kept from each race, and shown at the end

const HOW = { oil: ['your oil', 'their oil'], shock: ['your blast', 'a blast'], rocket: ['your rocket', 'a rocket'], ball: ['that ball', 'a ball'] };
const THROUGH = { fence: 'through the fence', tyres: 'through the tyres', wall: 'over the wall' };
// Watches a race for things worth filming: who you got, who got you, big crashes, and taking the lead.
// see(m): { kind, score, text, more, ago }. ago: how many seconds back it happened. Higher scores are better moments.
export class Spotter {
  constructor(race, see) { this.race = race; this.see = see; this.t = 0; this.struck = {}; this.grudge = {}; this.last = {}; this.mine = null; this.smashes = []; this.first = null; this.firstT = 0; }
  say(kind, score, text, more = '', ago = 0) { this.see({ kind, score, text, more, ago }); }
  rest(k, secs) { if (this.t - (this.last[k] ?? -99) < secs) return false; this.last[k] = this.t; return true; }
  near(c) { const p = this.race.player; return Math.abs(c.x - p.x) < 40 && Math.abs(c.z - p.z) < 28; } // in the picture
  // A car hit by somebody's pickup
  hit(how, car, by) {
    const { race } = this, me = race.player.id; if (by === undefined || by < 0 || !race.cars[car]) return; this.struck[car] = this.t;
    if (car === me && by === me) this.say('ouch', 7.5, 'Your own oil'); else if (car === me) { this.grudge[by] = this.t; this.say('ouch', 5.5, `${race.cars[by].name} got you`, `with ${HOW[how][1]}`); }
    else if (by === me && this.near(race.cars[car])) (this.mine ||= { t: this.t, how, cars: new Set() }).cars.add(car);
  }
  // A blast can catch several at once, so wait a moment before counting
  tally() {
    const M = this.mine; if (!M || this.t - M.t < 0.25) return; this.mine = null; const all = [...M.cars], n = all.length, who = this.race.cars[all[0]].name, sore = all.find((c) => this.t - (this.grudge[c] ?? -99) < 30), more = `with ${HOW[M.how][0]}`, ago = this.t - M.t;
    if (n > 1) this.say('got', 9.5 + n, n === 2 ? 'Got two of them' : `Got ${n} of them`, more, ago); else if (sore !== undefined) this.say('got', 10.5, `Revenge on ${who}`, more, ago); else this.say('got', 9, `Got ${who}`, more, ago); if (sore !== undefined) delete this.grudge[sore];
  }
  event(e, all) {
    const { race } = this, me = race.player.id, c = race.cars[e.car], saved = c && (c.popped || all.some((q) => q.type === 'pop-shield' && q.car === e.car)); if (!c) return;
    if (e.type === 'spin') this.hit('oil', e.car, e.by); if (e.type === 'blasted') this.hit('shock', e.car, e.by); if (e.type === 'bang' && !saved) this.hit('rocket', e.car, e.by); if (e.type === 'boing' && e.by >= 0 && e.by !== e.car && e.v > 15) this.hit('ball', e.car, e.by);
    if (e.type === 'flip' || e.type === 'breach') {
      const by = e.by ?? -1, flip = e.type === 'flip', told = this.t - (this.struck[e.car] ?? -9) < 1.2, more = THROUGH[e.kind] || ''; this.struck[e.car] = this.t; if (told) return;
      if (by === me && e.car !== me) this.say('got', 9.8, flip ? `Flipped ${c.name}` : `${c.name}: gone`, more); else if (e.car === me && by >= 0 && by !== me) { this.grudge[by] = this.t; this.say('ouch', 6.5, flip ? `${race.cars[by].name} flipped you` : `${race.cars[by].name} got you`, more); }
      else if (e.car === me) this.say('ouch', 6.2, flip ? 'Upside down' : 'Off you go', more); else if (this.near(c) && this.rest('roll', 8)) this.say('crash', 5, flip ? `${c.name} rolls it` : `${c.name} is off`, more);
    }
    if (e.type === 'boom' && e.car === me && e.why !== 'rocket') { this.struck[me] = this.t; this.say('ouch', 7, 'In pieces'); }
    if (e.type === 'train' || e.type === 'rock' || e.type === 'squash') { this.struck[e.car] = this.t; const flat = e.type === 'squash'; if (e.car === me) this.say('ouch', 7.8, flat ? 'Splat' : 'Never saw it coming'); else if (this.near(c)) this.say('crash', 6, flat ? `${c.name}: splat` : `${c.name} never saw it coming`); }
  }
  // c was hit at speed c.hit. c.by is the other car, or -1 for the scenery
  crash(c) {
    if (c.hit < 9 || !this.near(c)) return; this.smashes = this.smashes.filter((s) => this.t - s.t < 1.3); if (!this.smashes.some((s) => s.c === c)) this.smashes.push({ c, t: this.t });
    const heap = this.smashes.filter((s) => Math.hypot(s.c.x - c.x, s.c.z - c.z) < 20).length; if (heap > 2 && this.rest('heap', 6)) return this.say('crash', this.race.time < 6 ? 4.5 : 6 + heap * 0.8, 'Pile-up', `${heap} cars`, 0.3); // nearly every start has one
    const p = this.race.player, other = c.by >= 0 && this.race.cars[c.by]; if (c === p && c.hit > 17 && this.t - (this.struck[c.id] ?? -9) > 0.7 && this.rest('big', 3)) this.say('crash', 4 + Math.min(3, (c.hit - 17) * 0.12) + (other ? 1 : 0), 'Big crash', other ? `with ${other.name}` : '');
  }
  // Once a frame in the race, before its events and hits are cleared
  update(dt, events) {
    const { race } = this, p = race.player; if (race.count > 0.6 || p.finished) return; this.t += dt; for (const e of events) this.event(e, events); for (const c of race.cars) if (c.hit > 0) this.crash(c); this.tally();
    const lead = race.order[0] === p; if (this.first === null || race.time < 5) { this.first = lead; return; } // taking the lead has to last a moment to count
    this.firstT = lead === this.first ? 0 : this.firstT + dt; if (this.firstT > 0.45) { this.first = lead; if (lead && this.rest('lead', 10)) this.say('lead', 7, 'Into the lead', race.order[1] ? `past ${race.order[1].name}` : '', this.firstT); this.firstT = 0; }
  }
}

// The best few moments of one race so far. A second one of the same kind counts for less, and two
// that overlap would show the same thing twice, so only the better one stays.
export class Moments {
  constructor(most = EACH) { this.most = most; this.kept = []; }
  // m: { t, kind, score, ... }. Returns the ones to let go of, which is m itself if it is not good enough.
  offer(m) {
    const near = this.kept.find((k) => Math.abs(k.t - m.t) < BEFORE + AFTER); if (near) { if (near.score >= m.score) return [m]; this.kept.splice(this.kept.indexOf(near), 1, m); return [near]; }
    this.kept.push(m); if (this.kept.length <= this.most) return [];
    const value = (k) => k.score - (this.kept.some((o) => o !== k && o.kind === k.kind && (o.score > k.score || (o.score === k.score && o.t < k.t))) ? 3 : 0);
    const worst = this.kept.reduce((a, b) => (value(b) < value(a) ? b : a)); this.kept.splice(this.kept.indexOf(worst), 1); return [worst];
  }
}

// What to show at the end. races: a list of clips for each race. Every race gets its best one, then the
// best of the rest, in the order they happened. The line at the end of the last race always closes it.
export function choose(races, most = MOST) {
  const all = races.flatMap((list, race) => list.map((clip) => ({ clip, race }))), by = (a, b) => b.clip.score - a.clip.score, last = all.filter((q) => q.clip.kind === 'finish').at(-1);
  const out = last ? [last] : []; for (let r = 0; r < races.length; r++) { const best = all.filter((q) => q.race === r && !out.includes(q)).sort(by)[0]; if (best && out.length < most) out.push(best); }
  for (const q of all.filter((p) => !out.includes(p)).sort(by)) if (out.length < most) out.push(q);
  return out.sort((a, b) => a.race - b.race || a.clip.t - b.clip.t);
}

// How fast the film runs, `t` seconds from the moment itself: slow motion just as it happens.
export function speed(t) { const slow = 0.42, e = (x) => x * x * (3 - 2 * x); if (t < -0.35 || t > 0.75) return 1; return t < -0.1 ? 1 - (1 - slow) * e((t + 0.35) / 0.25) : t < 0.45 ? slow : slow + (1 - slow) * e((t - 0.45) / 0.3); }
