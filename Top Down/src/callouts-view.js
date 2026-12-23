// Plays what callouts.js decides: the tunes and the announcer. The only thing it shows is
// the gap to the leader. Pop-ups over the race were taken out because they hid the road.
import './callouts.css';
import { Caller } from './callouts.js';
import { hex } from './ui/theme.js';
import lines from './announcer/lines.js';
import voice from './announcer/announcer.mp3?url';

const make = (tag, id, to) => { const e = document.createElement(tag); if (id) e.id = id; to.append(e); return e; };

export class Callouts {
  constructor({ race, sound, hud, camera, focus }) {
    Object.assign(this, { race, sound, hud, camera, focus }); this.jolt = 0;
    const root = document.getElementById('hud') || document.body;
    this.gapEl = make('div', 'gap', root); this.gapEl.innerHTML = '<i></i><b></b><span></span>';
    this.gapEl.setAttribute('aria-hidden', 'true');
    this.caller = new Caller(race, {
      big() {}, feed() {}, word() {},
      tune: (name, vol) => sound.sting(name, vol), voice: (line) => sound.speak(line, 0.16),
    });
    sound.voices(voice, lines);
  }
  reset() { this.caller.reset(); this.gapEl.className = ''; this.shown = ''; this.jolt = 0; }
  near = (c) => Math.abs(c.x - this.focus.x) < 46 && Math.abs(c.z - this.focus.z) < 34;

  // Call before the frame's events and hits are cleared.
  events(dt, list) {
    const { race } = this, p = race.player;
    // Other people's crashes, heard from where they happen
    for (const c of race.cars) if (c !== p && c.hit > 5 && !(c.by === 0 && p.hit > 5)) { const d = Math.hypot(c.x - this.focus.x, c.z - this.focus.z); if (d < 60) this.sound.hit(c.hit, 0.62 / (1 + (d / 24) ** 2), (c.x - this.focus.x) / 36, false); }
    if (p.hit > 12) this.jolt = Math.max(this.jolt, Math.min(1, p.hit / 24));
    for (const e of list) if (e.type === 'spin' || e.type === 'blasted' || e.type === 'train' || e.type === 'rock') { const c = race.cars[e.car], d = c ? Math.hypot(c.x - this.focus.x, c.z - this.focus.z) : 99; if (d < 60) this.sound.spin(c === p ? 1 : 0.6 / (1 + (d / 26) ** 2), (c.x - this.focus.x) / 36); if (c === p) this.jolt = Math.max(this.jolt, 0.6); }
    this.caller.update(dt, list, this.near);
  }
  finish(say) { const line = say || (this.caller.finish()); if (say) this.caller.over = true; this.caller.gap = null; this.gapEl.className = this.shown = ''; this.sound.speak(line, 1.5); }

  // Every frame: keep the gap up to date.
  update(dt) {
    this.jolt = Math.max(0, this.jolt - dt * 2.8);
    const G = this.race.trial ? this.race.trial.label(this.race) : this.caller.gap, key = G ? `${G.show.toFixed(G.digits || 1)}|${G.other.id}|${G.leading}|${G.trend}` : ''; if (key === this.shown) return; this.shown = key; if (!G) { this.gapEl.className = ''; return; }
    const [dot, num, label] = this.gapEl.children; dot.style.background = hex(G.other.color); num.textContent = `${G.show.toFixed(G.digits || 1)}s`; label.textContent = `${G.leading ? 'ahead of' : 'behind'} ${G.other.name}`; this.gapEl.className = `show ${G.trend > 0 ? 'good' : G.trend < 0 ? 'bad' : ''}`;
  }
}
