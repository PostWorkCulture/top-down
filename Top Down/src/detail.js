// How much the game draws, and how it decides. Two things are kept apart: the effects that are on (a tier) and how
// many pixels are drawn. When frames run slow the picture is drawn a few percent smaller first and comes back; an
// effect only goes when that is not enough. Nothing here touches the screen: main.js asks what to draw and tells
// this how the last half second went. test/detail.mjs runs it on made-up machines.
//
// The Graphics setting:
//   Auto    the best this machine holds at its screen's pace. With room to spare it draws up to 2.25 times the screen's
//           pixels and shrinks them; that is settled while the track loads, and in a race it only ever steps down.
//           Where drawing less does not make frames come sooner, it is the processor that is busy and not the graphics
//           card: then it keeps the full picture. A blurry one would be just as slow.
//   Ultra   every effect, drawn bigger than the screen (up to four times the pixels) and shrunk to fit, which is
//           what makes thin lines and lettering hold together. It starts big and steps down until every frame
//           arrives on the screen's beat, never below the screen's own size, and remembers where it ended.
//   High, Medium, Low   hold still.
// There is one proof that a size can be held: draw it and see whether frames arrive on time. (The graphics card's
// own clock was tried and is no use for this: a laptop's card slows itself down when it has little to do.)

// The effects, best first. grass: share of the blades drawn. samples: edge smoothing. shadowGap: milliseconds
// between redrawing the shadows. lens: the soft edges of the picture. mirror: polished and wet ground shows what
// stands on it. soft: shadows are sharp where things touch and softer further off. flake: the car paint sparkles in the light. dust: specks of dust float in the sun where a room has windows. budget: the most pixels
// drawn on this tier when the setting holds it still.
export const TIERS = [
  { ao: true, bloom: true, lens: true, mirror: true, soft: true, flake: true, dust: true, grass: 1, samples: 4, shadowGap: 16, budget: 3.6e6 },
  { ao: true, bloom: true, lens: true, mirror: true, soft: true, flake: true, dust: true, grass: 0.7, samples: 4, shadowGap: 14, budget: 2.1e6 },
  { ao: false, bloom: true, lens: false, grass: 0.5, samples: 2, shadowGap: 22, budget: 1.5e6 },
  { ao: false, bloom: false, lens: false, grass: 0.36, samples: 2, shadowGap: 32, budget: 1.0e6 },
  { ao: false, bloom: false, lens: false, grass: 0.25, samples: 0, shadowGap: 45, budget: 0.6e6 },
];
// Phones and tablets have a ladder of their own. On a screen that small, sharp edges are worth more than the soft edges
// of the lens or a faint reflection on the ground, so those go first. low, high: how many dots are drawn to each point of
// the screen, from the fewest to the most (a sharp phone screen has 2.6 to 3 of its own). most: never more pixels
// than this, which only a tablet comes near.
export const PHONE = [
  { ao: true, bloom: true, lens: true, mirror: true, soft: true, flake: true, dust: true, grass: 1, samples: 4, shadowGap: 7, low: 1.9, high: 2.6, most: 3.6e6 },
  { ao: true, bloom: true, lens: false, mirror: false, soft: true, flake: true, dust: false, grass: 0.7, samples: 4, shadowGap: 7, low: 1.6, high: 2.2, most: 2.8e6 },
  { ao: false, bloom: true, lens: false, grass: 0.5, samples: 2, shadowGap: 14, low: 1.35, high: 1.9, most: 2e6 },
  { ao: false, bloom: false, lens: false, grass: 0.36, samples: 2, shadowGap: 14, low: 1.25, high: 1.6, most: 1.4e6 },
  { ao: false, bloom: false, lens: false, grass: 0.25, samples: 2, shadowGap: 30, low: 1.15, high: 1.35, most: 0.9e6 },
];
export const DOTS = PHONE[0].high; // a phone's screen counts no more dots to a point than this
export const FIXED = { high: 0, medium: 2, low: 4 }; // the tier each setting that holds still uses
export const ROOM = 2.25; // how many times the screen's pixels Auto draws at most
export const MOST = 8.4e6; // never more pixels than a 4K screen has
// Past this many pixels half the edge smoothing does, and the shadows are drawn twice as fine to match.
const BIG = 5e6, FINE = TIERS.map((T) => ({ ...T, samples: Math.min(T.samples, 2), fine: true }));
// The most Ultra draws on a screen of `own` pixels. A sliver more than the screen is not worth the blur of shrinking it.
export const bigger = (own) => { const b = Math.min(4 * own, MOST); return b > own * 1.2 ? b : own; };
const LAST = TIERS.length - 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), middle = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

export class Detail {
  // touch: a phone or tablet: see PHONE. It has no Ultra. On a screen of 110 beats a second or more it draws on every
  // beat if it can with a good picture, and if not on every second one: an even 60 looks better than an uneven 80, and
  // keeps the phone cool. every: draw on every beat (1) or every second one (2). known: the screen's pace, frames a
  // second, as main.js saw it with the game loaded and nothing to draw; 0 if it could not tell. kept: how many times
  // the screen's pixels Ultra held on this track last time, if it has been here before. For a phone: where it ended, to start there.
  constructor({ touch = false, mode = 'auto', kept = 0 } = {}) {
    const [t, share, every] = touch && typeof kept === 'string' ? kept.split(' ').map(Number) : [], back = Number.isInteger(t) && t >= 0 && t <= LAST && share > 0 && share <= 1 && (every === 1 || every === 2);
    Object.assign(this, { touch, kept: +kept || 0, every: 1, points: 1, known: 0, mode: 'auto', tier: 0, pixels: 1, own: 1, rate: 60, fps: 0, late: 0, held: 0, failed: new Set(), settle: 2, good: 0, wait: 6, tried: 0, slowBefore: false, roof: Infinity, seen: [], from: null, trial: null, sure: 0, again: false, proven: false, recent: [], leave: 0, patience: 240 }); // from: how fast it was before it began to draw less. leave: half seconds left in which the picture is left alone, as drawing less did not help. patience: how many of those the next time
    if (back) { this.auto = [t, share]; this.every = every; } this.resumed = back && mode === 'auto'; // resumed: no need to time anything first
    this.eager = touch && !this.resumed; // a phone climbs in big quick steps until the first one that is too much
    this.set(mode);
  }
  get tiers() { return this.touch ? PHONE : TIERS; }
  get ultra() { return this.mode === 'ultra'; }
  // The screen: how many pixels the game's picture covers on it, and for a phone how many points. A window made bigger or smaller keeps its share.
  screen(own, points = own / DOTS ** 2) {
    this.points = Math.max(1, points); const share = this.pixels / this.own; this.roof *= Math.max(1, own) / this.own; this.own = Math.max(1, own);
    this.pixels = this.mode === 'auto' ? clamp(share * this.own, this.trial ? this.own * 0.15 : this.low(), this.top) : this.ultra ? clamp(share * this.own, this.own, Math.min(bigger(this.own), this.roof)) : this.touch ? this.high() : Math.min(this.own, this.tier > 0 ? TIERS[this.tier].budget : Infinity);
    return this;
  }
  // mode: 'auto', 'ultra', a name from FIXED, or a tier's number (for testing: that tier, at the old sizes).
  // Auto picks up where it left off, or at the best if it has not run yet, and finds its level from there.
  set(mode) {
    if (this.mode === 'auto' && this.own > 1) this.auto = [this.tier, this.pixels / this.own];
    this.mode = mode === 'ultra' && this.touch ? 'high' : mode; if (this.mode === 'auto') { const [tier, share] = this.auto || [0, 1]; this.tier = tier; this.pixels = share * this.own; } this.failed.clear(); this.settle = 2; this.good = 0; this.tried = 0; this.wait = 6; this.roof = Infinity; this.held = 0; this.doubt = false; this.back = null; this.from = null; this.trial = null; this.sure = 0; this.again = false; this.proven = false; this.recent = []; this.leave = 0; this.patience = 240;
    if (this.ultra) { this.tier = 0; this.pixels = (this.kept || 4) * this.own; } else if (this.mode !== 'auto') this.tier = typeof this.mode === 'number' ? clamp(this.mode, 0, LAST) : FIXED[this.mode];
    return this.screen(this.own);
  }
  // The fewest and the most pixels a tier draws in Auto. On a computer the ranges meet end to end, so pixels and
  // effects make one ladder: smaller first, then an effect goes, then smaller again.
  low(t = this.tier) { const o = this.own; return this.touch ? Math.min(o, PHONE[t].low ** 2 * this.points, PHONE[t].most * 0.6) : [Math.min(0.72 * o, 3.6e6), Math.min(0.72 * o, 2.1e6), Math.min(0.5 * o, 1.0e6), Math.min(0.3 * o, 0.6e6), Math.min(0.3 * o, 0.6e6)][t]; }
  high(t = this.tier) { return this.touch ? Math.min(this.own, PHONE[t].high ** 2 * this.points, PHONE[t].most) : t > 0 ? this.low(t - 1) : this.own; }
  // The most pixels it draws as things stand: on Auto's best tier on a computer, up to ROOM times the screen's.
  get top() { return this.touch || this.tier > 0 ? this.high() : Math.max(this.own, Math.min(ROOM * this.own, bigger(this.own))); }
  get effects() { return (this.touch ? PHONE : this.pixels > BIG ? FINE : TIERS)[this.tier]; }
  // Something is about to make frames late that is no fault of the picture, such as a race being set up: look away
  // for the next `n` half seconds.
  rest(n = 4) { this.settle = Math.max(this.settle, n); this.slowBefore = false; }
  // Where to start. time(): draws a few frames as things now stand and gives the milliseconds one took. budget: the
  // most a frame may take. Tries the best first and stops at the first that fits. Returns what it timed.
  bench(time, budget) {
    const log = []; if (this.known < 110) this.every = 1; // the screen may be on a slower beat than last time, to save power
    if (this.mode !== 'auto' || this.resumed) return log;
    const run = (tier, pixels) => { this.tier = tier; this.pixels = pixels; const ms = time(); log.push(+ms.toFixed(1)); return ms; };
    if (this.touch && this.known >= 110) { // a fast phone: every beat, if a good picture fits in one
      const quick = 1300 / this.known; this.every = 1; for (const [t, p] of [[0, this.high(0)], [0, this.low(0)], [1, this.low(1)]]) if (run(t, p) < quick) { this.settle = 2; this.good = 0; return log; }
      this.every = 2;
    }
    const top = this.touch ? this.high(0) : this.own, a = run(0, top), small = this.low(0);
    if (!this.touch && a < budget * 0.85) for (const p of [this.top, 1.5 * this.own]) if (p > top * 1.2 && p <= this.top && run(0, p) < budget * 0.9) { this.settle = 2; this.good = 0; return log; } // room to spare: bigger than the screen, and shrunk
    this.tier = 0; this.pixels = top; let from = a < budget ? LAST + 1 : 1;
    if (a >= budget && small < top * 0.98) { // the same effects, drawn smaller
      const b = run(0, small);
      if (b < budget) { this.pixels = clamp(small + (top - small) * ((budget - b) / Math.max(a - b, 0.01)) * 0.85, small, top); from = LAST + 1; } // as big as fits, with a little to spare
      else if (!this.touch && Math.min(a, b < a * 0.88 ? run(0, top) : a) - b < a * 0.12) { this.tier = 0; this.pixels = top; this.leave = this.patience; this.settle = 2; this.good = 0; return log; } // a good deal smaller and hardly quicker: the processor is busy, and a blurry picture would not help. (A slow first timing may be a fluke, so it is taken again)
      else if (this.high(1) > small * 0.98) from = 2; // the next tier would be drawn this size too
    }
    for (let n = from; n <= LAST; n++) if (run(n, this.touch ? this.low(n) : this.high(n)) < budget) break;
    // A machine that has only just woken its graphics card times slow. So a low start is in doubt: see judge.
    this.doubt = (!this.touch || this.tier > 0) && (this.tier > 0 || this.pixels < top * 0.98);
    this.settle = 2; this.good = 0; return log;
  }

  // How the last half second went. gaps: milliseconds between frames. Returns true if what to draw has changed.
  judge(gaps) {
    const s = [...gaps].sort((a, b) => a - b), n = s.length, mid = s[n >> 1], quick = s[Math.floor(n * 0.1)], fps = (1000 * n) / s.reduce((a, b) => a + b, 0), even = s[Math.floor(n * 0.9)] < quick * 1.25;
    // The screen's own pace: `known`, if main.js could tell. If not, the pace of an even half second, or of the quickest
    // frames when most are late (frames arrive on the screen's beat), and never less than 60: a slow machine looks
    // just like a slow screen from in here.
    const pace = 1000 / (even ? mid : quick); if (this.known && even && pace > this.known * 1.1) this.known = pace; // moved to a faster screen
    if (this.every > 1 && even && pace < 40) { this.every = 1; this.known = 60; } // the screen itself has slowed down, to save power
    this.seen.push(Math.max(60, pace)); if (this.seen.length > 20) this.seen.shift();
    this.rate = this.known ? this.known / this.every : middle(this.seen); const fast = this.touch && this.rate > 80;
    const lates = s.filter((g) => g > 1500 / this.rate).length, late = lates / n, before = this.slowBefore, ultra = this.ultra;
    this.fps = fps; this.late = late; this.slowBefore = false; this.held++;
    if (this.mode !== 'auto' && !ultra) return false;
    if (this.settle > 0) { this.settle--; return false; }
    // On a fast screen 60 still looks slow, so more is asked for there: pixels and the first tier are given up for it, no more.
    const must = Math.min(56, this.rate * 0.93), goal = fast ? this.rate * 0.9 : this.rate > 105 && this.tier < 1 ? Math.max(must, this.rate * 0.85) : must;
    const was = this.pixels, tierWas = this.tier, lo = ultra ? this.own : this.low(), hi = Math.max(lo, Math.min(ultra ? bigger(this.own) : was > this.own ? was : this.high(), this.roof)), big = was > this.own * 1.02;
    // Too slow: under the goal. Drawn bigger than the screen it must also keep the screen's beat, or it is not worth having.
    const slow = big ? (late > 0.04 && lates > 1) || fps < this.rate * 0.93 : fps < goal;
    // A low start that the timing chose (see bench) is tried against the real thing once: after a second on time it
    // jumps to the best, and comes straight back if that does not hold.
    if (this.back) { const [tier, pixels] = this.back; this.back = null; if (slow || late > 0.05) { this.tier = tier; this.pixels = pixels; this.settle = 2; this.good = 0; this.held = 0; return true; } }
    else if (this.doubt) {
      if (!slow && !this.touch && this.rate > 75) { this.doubt = false; this.tier = 0; this.pixels = this.own; this.settle = 2; this.good = 0; this.held = 0; return true; } // a fast screen, and quick enough: it starts again from the full picture, and gives up only what makes a difference
      if (slow || late >= 0.03) this.doubt = false;
      else if (++this.good > 1) { this.doubt = false; this.back = [this.tier, this.pixels]; this.tier = 0; this.pixels = this.touch ? this.low(0) : this.own; this.settle = 2; this.good = 0; this.held = 0; return true; }
      else return false;
    }
    this.recent.push(fps); if (this.recent.length > 4) this.recent.shift(); // how fast it has been lately: one half second is too much a matter of luck to compare with
    if (!slow && !this.trial) this.from = null;
    if (this.leave > 0 && !big) { this.leave--; this.good = 0; this.tried = 0; return false; }
    // It has begun to draw less and is still too slow. Before it gives up more it draws far less for a second and a half and compares: frames wait for
    // the screen's beat, so a small gain may not show. If that is hardly quicker, the size of the picture is not what is slow. Then it all goes back as
    // it was, and is left alone for a while. If it is a good deal quicker it goes back all the same and must be so a second time, as other programs come
    // and go and the first may have been luck. Then size does matter here (proven), and it goes on giving up a little at a time.
    if (this.trial) {
      const [tier, share, seen] = this.trial, was = this.from; seen.push(fps); if (seen.length < 2) return false;
      const now = (seen[0] + seen[1]) / 2; this.trial = null; this.settle = 2; this.good = 0; this.tried = 0; this.held = 0; this.recent = [];
      if (now >= was.fps * 1.35 && ++this.sure < 2) { this.tier = was.tier; this.pixels = was.share * this.own; this.from = null; return true; }
      if (now < was.fps * 1.35) { this.sure = 0; this.tier = was.tier; this.pixels = was.share * this.own; this.from = null; this.failed.clear(); this.leave = this.patience; this.patience = Math.min(960, this.patience * 2); } else { this.proven = true; this.tier = tier; this.pixels = share * this.own; }
      return true;
    }
    if (slow && this.again && !this.proven && !this.from && !big && !ultra) this.from = { fps: this.recent.reduce((a, b) => a + b, 0) / this.recent.length, tier: this.tier, share: was / this.own };
    if (slow && !this.touch && !this.proven && this.from && (this.again || this.pixels <= this.from.share * this.own * 0.76)) { this.trial = [this.tier, this.pixels / this.own, []]; this.pixels = this.from.share * this.own * 0.35; this.settle = 2; this.good = 0; this.tried = 0; this.held = 0; return true; }
    if (this.tried && (slow || (lates > 1 && late > (big ? 0.02 : 0.05)))) { // the last step up was too much: take it back
      this.eager = false; this.pixels = this.tried; if (big) this.roof = this.tried; else this.wait = Math.min(120, this.wait * 2); // bigger than the screen: that is the size for this race. Smaller: wait twice as long before the next try
      this.tried = 0; this.settle = 2; this.good = 0;
    } else if (slow && late < 0.1 && !before && (!big || fps >= this.rate * 0.8)) { this.slowBefore = true; this.tried = 0; // one bad moment is not a slow machine: see if the next half second is slow too
    } else if (fast && slow && this.rate >= 110 && (this.tier > 1 || (this.tier === 1 && was <= lo * 1.02))) { // every beat is too much for a good picture: every second one, and the best again. (main.js can only leave beats out if it knows how fast they come)
      this.known ||= this.rate; this.every = 2; this.tier = 0; this.pixels = this.high(0); this.failed.clear(); this.good = 0; this.tried = 0; this.settle = 2;
    } else if (slow) {
      this.eager = false; this.good = 0; this.tried = 0; this.settle = 2; if (!big && !ultra) this.from ||= { fps: this.recent.reduce((a, b) => a + b, 0) / this.recent.length, tier: this.tier, share: was / this.own };
      if (big) { const to = was * (fps < this.rate * 0.8 ? 0.64 : 0.8); this.pixels = to < this.own * 1.2 ? this.own : to; this.roof = this.pixels; } // and never that big again this race
      else if (ultra) this.settle = 0; // Ultra gives up nothing below the screen's own size
      else if (was > lo * 1.02) this.pixels = Math.max(lo, was * 0.87);
      else if (this.tier < LAST) { this.failed.add(this.tier); this.tier++; }
    } else if (late < (was >= this.own ? 0.01 : 0.03)) { // on time: once it has been for a while, try a little bigger
      this.tried = 0;
      if (was < hi * 0.98) { if (++this.good > (was >= this.own ? 60 : this.eager ? 1 : this.wait)) { this.tried = was; this.pixels = Math.min(hi, was < this.own ? Math.min(this.own, was * (this.eager ? 1.35 : 1.12)) : was * 1.25); this.settle = was >= this.own ? 2 : 1; this.good = 0; } }
      else if (!ultra && this.tier > 0 && !this.failed.has(this.tier - 1) && ++this.good > (this.eager ? 1 : 12)) { this.tier--; this.settle = 2; this.good = 0; }
    } else if (!this.touch && !ultra && was < this.own * 0.98) { // quick enough but off the beat, and nobody has shown that a smaller picture helps: back to the full one, and if that is slow it is put to the test at once (again). What was shown holds for two minutes: other programs come and go
      this.tried = 0; if (++this.good > (this.proven ? 240 : 8)) { this.pixels = this.own; this.tier = 0; this.again = true; this.proven = false; this.sure = 0; this.failed.clear(); this.settle = 2; this.good = 0; }
    } else { this.tried = 0; this.good = 0; }
    if (this.tier !== tierWas) this.pixels = clamp(this.pixels, this.low(), this.high());
    for (const edge of [lo, hi, this.own]) if (Math.abs(this.pixels - edge) < edge * 1e-3) this.pixels = edge; // exactly, not all but
    if (this.pixels !== was || this.tier !== tierWas) this.held = 0;
    return !this.held;
  }
  // What Ultra, or a phone, should remember of this race for the next on the same track: how many times the screen's pixels it
  // has now held for five seconds. 0 while it is still finding out, or on a phone still climbing.
  get holding() { if (this.touch) return this.mode === 'auto' && !this.tried && this.held >= 10 && (!this.eager || (this.tier === 0 && this.pixels >= this.high() * 0.999)) ? `${this.tier} ${(this.pixels / this.own).toFixed(3)} ${this.every}` : 0; return this.ultra && !this.tried && this.held >= 10 ? +(this.pixels / this.own).toFixed(2) : 0; }
}