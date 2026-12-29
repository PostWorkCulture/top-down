// The police on screen (police.js): six stars at the top while they are after you, what is said when it is over, and where they are on the maps.
import './police.css';
import { FUZZ } from './police.js';
import { money } from './jobs.js';

const STARS = FUZZ.cars * 2, STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.150 6.700 7.250.900-5.350 5.050 1.400 7.250L12 18.100 5.550 21.700l1.400-7.250L1.600 9.400l7.250-.900z"/></svg>';
export class PoliceBoard {
  constructor(police, board, jobBoard) {
    this.police = police; this.board = board; this.jobs = jobBoard; this.shown = ''; document.getElementById('fuzz')?.remove(); document.body.classList.remove('hunted');
    this.el = document.createElement('div'); this.el.id = 'fuzz'; this.el.setAttribute('role', 'img'); this.el.innerHTML = STAR.repeat(STARS); document.body.append(this.el);
    document.querySelector('#atlas-legend [data-show=places] .key')?.insertAdjacentHTML('beforeend', '<span class="police">Police</span>');
  }
  happen(e, at) {
    const B = this.board;
    if (e.what === 'start') { B.note(`The police are after you. Lose them for ${money(FUZZ.pay)}`); at?.sound.one('thump', 0.3, 0, 1.1); }
    if (e.what === 'won') { B.shout({ title: 'You lost the fuzz!', also: '', line: `${e.most} star${e.most > 1 ? 's' : ''}, gone in ${Math.round(e.took)} s`, more: '', news: `${money(e.pay)} earned`, tier: 2 }); B.wow.classList.add('under'); this.jobs?.cash(true); at?.sound.one('whoosh', 0.12, 0, 1.5); }
    if (e.what === 'nicked') { B.shout({ title: 'Nicked!', also: '', line: 'No cash this time', more: '', news: '', tier: 0 }); B.wow.className = 'show bad'; at?.sound.one('thump', 0.3, 0, 0.9); }
    if (e.what === 'lift') B.note('They lost you, but not on the bike. No cash for that one');
  }
  update(sound, focus, live) {
    const { police } = this, on = !!police.hunt, { lit, fading } = police.stars, say = on ? `${lit} ${fading}` : '';
    if (say !== this.shown) { if (!!this.shown !== on) { this.el.classList.toggle('on', on); document.body.classList.toggle('hunted', on); } this.shown = say; if (on) { [...this.el.children].forEach((s, k) => { const c = k < lit ? 'lit' : k < lit + fading ? 'lit fading' : ''; if (s.getAttribute('class') !== c) s.setAttribute('class', c); }); this.el.setAttribute('aria-label', `${lit + fading} of ${STARS} stars`); } }
    // The siren: as loud as the nearest one is near, and further back in the mix once you know they are there
    let near = 0; if (live) for (const V of police.on) near = Math.max(near, 1 - Math.hypot(V.x - focus.x, V.z - focus.z) / 130); sound.around('siren', Math.max(0, near) ** 1.4 * (police.hunt?.t < 6 ? 1 : 0.6), 1);
  }
}

// On the maps, as Board.draw() draws: a blue arrow for each, blinking while it is after you. all: false when only those are to be seen
export function patrols(g, police, x, y, px, pz, z, r, reach, all = true) {
  const blink = performance.now() % 500 < 250; for (const V of police.cars) {
    if (V.gone || (!all && V.mode !== 'chase') || (reach && (Math.abs(V.x - px) > reach || Math.abs(V.z - pz) > reach))) continue; const on = V.mode === 'chase', s = r * (on ? 1.45 : 1); g.save(); g.translate(x + (V.x - px) * z, y + (V.z - pz) * z); g.rotate(V.h); g.beginPath(); g.rect(-s * 1.15, -s * 0.72, s * 2.3, s * 1.44); g.lineJoin = 'round'; g.lineWidth = s * 0.7; g.strokeStyle = on ? '#f6f0e2' : '#17181d'; g.stroke(); g.fillStyle = on && blink ? '#e8402c' : '#2f7bf0'; g.fill(); g.restore();
  }
}
