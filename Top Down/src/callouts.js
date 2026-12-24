// Decides which race moments get a sound of their own (you hit someone, someone hits you,
// the lead changes hands) and times the gap to the leader. Pure logic, no drawing or sound,
// so it can be tested on its own. callouts-view.js plays and shows the results.

const STEP = 10; // track samples between timing points
const AGAIN = 1.5, CROWD = 6; // seconds before the same sound can play again, and before the crowd reacts again
const wait = (o, k, secs, now) => { if (now - (o[k] ?? -99) < secs) return false; o[k] = now; return true; };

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

export class Caller {
  // play(name): makes the sound
  constructor(race, play) { this.race = race; this.play = play; this.gaps = new Gaps(race.T, race.cars, race.laps); this.reset(); }
  reset() { this.gaps.reset(this.race.laps); this.t = 0; this.cool = {}; this.place = null; this.placeT = 0; this.gap = null; this.over = false; }

  // One car caught by another: only yours are worth a sound
  hit(car, by) {
    const me = this.race.player.id; if (!(by >= 0) || by === car || (car !== me && by !== me)) return;
    const name = car === me ? 'ouch' : 'got'; if (wait(this.cool, name, AGAIN, this.t)) this.play(name);
  }
  event(e, all) {
    if (e.type === 'spin' || e.type === 'blasted' || e.type === 'flip' || e.type === 'breach') this.hit(e.car, e.by);
    if (e.type === 'bang' && e.car >= 0 && !this.race.cars[e.car].popped && !all.some((q) => q.type === 'pop-shield' && q.car === e.car)) this.hit(e.car, e.by); // a shield takes the hit instead
    if (e.type === 'boing' && e.v > 15) this.hit(e.car, e.by);
  }

  // events: what play.js reported this frame
  update(dt, events) {
    const { race } = this; this.t += dt; if (race.count > 0.6 || this.over) return;
    for (const e of events) this.event(e, events);
    this.gaps.update(race); this.order(dt); this.timing();
  }

  // The crowd reacts when you take or lose the lead. It has to last a moment to count.
  order(dt) {
    const { race } = this, p = race.player, place = race.order.indexOf(p); if (p.finished) return;
    if (this.place === null || race.time < 5) { this.place = place; return; }
    this.placeT = place === this.place ? 0 : this.placeT + dt; if (this.placeT <= 0.45) return;
    const was = this.place; this.place = place; this.placeT = 0;
    if ((place === 0 || was === 0) && wait(this.cool, 'crowd', CROWD, this.t)) this.play(place === 0 ? 'lead' : 'lost');
  }

  // The gap to the leader, or back to second place when that is you
  timing() {
    const { race, t } = this, p = race.player; if (race.solo) { this.gap = null; return; } if (race.time < 4 || p.finished) { if (race.time < 4) this.gap = null; return; }
    const leading = race.order[0] === p, other = leading ? race.order[1] : race.order[0], now = leading ? this.gaps.between(race, p, other) : this.gaps.between(race, other, p); const G = this.gap;
    if (now === null || !other) { if (G && (G.other !== other || G.leading !== leading)) this.gap = null; return; } // too close to time: say nothing, not something old
    if (!G || G.other !== other || G.leading !== leading) { this.gap = { other, leading, secs: now, show: now, trend: 0, past: now, pastT: t }; return; }
    G.secs = now; if (t - G.pastT > 1.5) { const d = now - G.past; G.trend = Math.abs(d) < 0.12 ? 0 : Math.sign(leading ? d : -d); G.past = now; G.pastT = t; } if (wait(this.cool, 'show', 0.2, t)) G.show = now; // trend: 1 is good news
  }
  finish() { this.over = true; this.gap = null; }
}
