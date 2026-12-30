// Big Air live HUD: jump counter (1/6..6/6), upcoming jump Medium/Huge indicator,
// compact 6-jump progress strip, and brief landing feedback pop-up (#wow).
import './bigair.css';
import { COURSE } from './course.js';
import { bailed } from '../ui/sayings.js';

const $ = (id) => document.getElementById(id);
const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

export class BigAirBoard {
  constructor(run) {
    this.run = run;
    document.body.classList.add('bigair');
    // Compact 6-jump progress strip (replaces circuit minimap visually; #minimap stays hidden in CSS)
    const strip = make(`<div id="ba-strip" class="hud" aria-label="Jumps progress">${COURSE.jumps.map((J) =>
      `<i class="${J.huge ? 'huge' : 'med'}" data-j="${J.index}" title="${J.name} (${J.size})"><span>${J.index + 1}</span></i>`
    ).join('')}</div>`);
    document.body.append(strip);
    this.strip = strip;

    // Pop-up feedback banner (reuses #wow so Customise HUD can move/resize it cleanly)
    this.wow = $('wow') || make('<div id="wow" role="status"><b></b><em></em><p></p><span></span><strong></strong></div>');
    if (!this.wow.parentNode) document.body.append(this.wow);

    // Touch jump button label (no pickups in Big Air)
    const jumpBtn = $('pad-use');
    if (jumpBtn) { jumpBtn.firstElementChild.textContent = 'Jump'; jumpBtn.setAttribute('aria-label', 'Jump'); }
    this.reset();
  }

  reset() {
    clearTimeout(this.end);
    this.wow.className = '';
    for (const el of this.strip.children) el.classList.remove('now', 'ok', 'gold', 'bad');
    this.strip.children[0]?.classList.add('now');
    this.lastJump = -1;
    this.updateHeader(0);
  }

  updateHeader(idx) {
    const N = COURSE.jumps.length, clamped = Math.min(N - 1, Math.max(0, idx));
    const J = COURSE.jumps[clamped];
    const P = $('place');
    P.firstElementChild.textContent = Math.min(N, idx + 1);
    P.lastElementChild.textContent = `/${N}`;
    $('lap').textContent = idx >= N ? 'Finish arena' : `${J.name} · ${J.huge ? 'Huge' : 'Medium'}`;
    const best = this.run.best;
    $('time').textContent = best ? `Best ${best.best.toFixed(1)}/10` : '6 jumps · Judges score /10';
    $('standing').hidden = false;
    [...this.strip.children].forEach((el, i) => el.classList.toggle('now', i === idx));
  }

  happen(e) {
    if (e.type === 'landed' || e.type === 'bail-jump') {
      const { J, entry } = e;
      const dot = this.strip.children[J.index];
      if (dot) {
        dot.classList.remove('ok', 'gold', 'bad');
        dot.classList.add(entry.fell ? 'bad' : entry.perfect ? 'gold' : 'ok');
      }
      if (entry.fell) {
        this.shout({ title: bailed(), also: '', line: `${J.name} · ${entry.dist} m`, more: 'Bail deduction', news: '', tier: 0, bad: true });
      } else {
        const hasStunts = (entry.flips || 0) > 0 || (entry.tricks?.length || 0) > 0;
        const tier = entry.flips >= 2 || (entry.flips > 0 && entry.tricks.length > 0) || (entry.huge && entry.tricks.length > 0) ? 3 : entry.huge || hasStunts ? 2 : 1;
        const headline = hasStunts ? `${entry.label}!` : entry.huge ? 'Big Air!' : 'Nice Send!';
        const moreBits = [hasStunts ? (entry.huge ? 'Huge air' : '') : entry.label, entry.perfect ? 'Perfect landing' : ''].filter(Boolean);
        this.shout({ title: headline, also: '', line: `${J.name} · ${entry.dist} m · ${entry.air.toFixed(1)}s`, more: moreBits.join(' · '), news: `${entry.points.toFixed(1)} / 10`, tier, bad: false });
      }
    }
  }

  shout(q) {
    const [b, em, p, span, strong] = this.wow.children;
    b.textContent = q.title; em.textContent = q.also; p.textContent = q.line; span.textContent = q.more; strong.textContent = q.news;
    this.wow.className = '';
    void this.wow.offsetWidth;
    this.wow.className = q.bad ? 'show bad' : `show t${q.tier}`;
    clearTimeout(this.end);
    this.end = setTimeout(() => { this.wow.className = ''; }, 1900);
  }

  update() {
    const idx = this.run.jumpAt;
    if (idx !== this.lastJump) {
      this.lastJump = idx;
      this.updateHeader(idx);
    }
  }
}
