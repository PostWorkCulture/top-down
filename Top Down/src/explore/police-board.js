// The police on screen (police.js): six stars at the top while they are after you, what is said when it is over, and where they are on the maps.
import './police.css';
import { FUZZ } from './police.js';
import { money } from './jobs.js';

const STARS = FUZZ.cars * 2, STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.150 6.700 7.250.900-5.350 5.050 1.400 7.250L12 18.100 5.550 21.700l1.400-7.250L1.600 9.400l7.250-.900z"/></svg>';
export class PoliceBoard {
  constructor(police, board, jobBoard) {
    this.police = police; this.board = board; this.jobs = jobBoard; this.shown = ''; document.getElementById('fuzz')?.remove(); document.body.classList.remove('hunted');
    this.el = document.createElement('div'); this.el.id = 'fuzz'; this.el.setAttribute('role', 'img'); this.el.innerHTML = `${STAR.repeat(STARS)}<div class="pen"><b>Penned in</b><i></i></div>`; this.bar = this.el.lastChild; document.body.append(this.el); // the bar: how nearly you are busted
    document.querySelector('#atlas-legend [data-show=places] .key')?.insertAdjacentHTML('beforeend', '<span class="police">Police</span>');
  }
  happen(e, at) {
    const B = this.board;
    if (e.what === 'start') { B.note(`Shake them off for ${money(FUZZ.pay)}+ (more stars & jumps pay extra). Get penned in and lose ${money(FUZZ.pay)}`); at?.sound.one('thump', 0.3, 0, 1.1); }
    if (e.what === 'shook') { B.note(`Shook the fuzz over ${e.J.name}! +${money(e.bonus)} escape bonus`); at?.sound.one('whoosh', 0.14, 0, 1.45); }
    if (e.what === 'won') { B.shout({ title: 'You lost the fuzz!', also: e.jumped ? `Cleared ${e.jumped} big jump${e.jumped > 1 ? 's' : ''}` : '', line: `${e.most} star${e.most > 1 ? 's' : ''}, gone in ${Math.round(e.took)} s`, more: '', news: `${money(e.pay)} earned`, tier: 2 }); B.wow.classList.add('under'); this.jobs?.cash(true); at?.sound.one('whoosh', 0.12, 0, 1.5); }
    if (e.what === 'busted') { B.shout({ title: 'BUSTED', also: '', line: e.paid ? 'They penned you in' : 'They penned you in, and you had no cash to lose', more: '', news: e.paid ? `${money(e.paid)} lost` : '', tier: 0 }); B.wow.className = 'show bad under busted'; this.jobs?.cash(false); at?.sound.one('thump', 0.3, 0, 0.9); }
    if (e.what === 'lift') B.note('They lost you, but not on the bike. No cash for that one');
  }
  update(sound, focus, live) {
    const { police } = this, on = !!police.hunt, { lit, fading } = police.stars, say = on ? `${lit} ${fading}` : '';
    if (say !== this.shown) { if (!!this.shown !== on) { this.el.classList.toggle('on', on); document.body.classList.toggle('hunted', on); } this.shown = say; if (on) { [...this.el.children].slice(0, STARS).forEach((s, k) => { const c = k < lit ? 'lit' : k < lit + fading ? 'lit fading' : ''; if (s.getAttribute('class') !== c) s.setAttribute('class', c); }); this.el.setAttribute('aria-label', `${lit + fading} of ${STARS} stars`); } }
    const held = police.held; if (held !== this.full) { this.full = held; this.el.classList.toggle('shut', held > 0.04); this.bar.lastChild.style.scale = `${held} 1`; }
    // The siren: as loud as the nearest one is near, and further back in the mix once you know they are there
    let near = 0; if (live) for (const V of police.on) near = Math.max(near, 1 - Math.hypot(V.x - focus.x, V.z - focus.z) / 130); sound.around('siren', Math.max(0, near) ** 1.4 * (police.hunt?.t < 6 ? 1 : 0.6), 1 + (lit + fading >= 5 ? 0.08 : 0));
  }
}

// On the maps, as Board.draw() draws: a blue arrow for each, blinking while it is after you. all: false when only those are to be seen
export function patrols(g, police, at, px, pz, r, reach, turn = 0, all = true) {
  const blink = performance.now() % 500 < 250; for (const V of police.cars) {
    if (V.gone || (!all && V.mode !== 'chase') || (reach && (Math.abs(V.x - px) > reach || Math.abs(V.z - pz) > reach))) continue; const on = V.mode === 'chase', s = r * (on ? 1.45 : 1); g.save(); g.translate(...at(V.x, V.z)); g.rotate(V.h + turn); g.beginPath(); g.rect(-s * 1.15, -s * 0.72, s * 2.3, s * 1.44); g.lineJoin = 'round'; g.lineWidth = s * 0.7; g.strokeStyle = on ? '#f6f0e2' : '#17181d'; g.stroke(); g.fillStyle = on && blink ? '#e8402c' : '#2f7bf0'; g.fill(); g.restore();
  }
}
