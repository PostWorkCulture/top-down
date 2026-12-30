// The challenges on screen (jobs.js): the card that offers one, the strip that follows it while it runs, the cash you have, and the hexagons on the maps.
import './jobs.css';
import { KINDS, brief, money } from './jobs.js';

const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }, css = (c) => `#${c.toString(16).padStart(6, '0')}`;
const clock = (s) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

// Enter takes what the card offers, Backspace gives up the one that is running
let now = null;
addEventListener('keydown', (e) => { const jobs = now?.jobs; if (!jobs || document.body.dataset.screen !== 'race' || e.repeat || e.target.closest?.('button, input')) return; if (e.key === 'Enter' && jobs.offer) { jobs.start(); e.preventDefault(); } else if (e.key === 'Backspace' && jobs.job) { jobs.quit(); e.preventDefault(); } });

export class JobBoard {
  constructor(jobs, board) {
    this.jobs = jobs; this.board = board; this.wasX = this.wasB = false; for (const id of ['job-card', 'job', 'cash']) document.getElementById(id)?.remove(); now = this;
    this.card = make('<div id="job-card" role="dialog" aria-label="Challenge"><p class="kind"></p><h3></h3><p class="line"></p><p class="meta"><span></span><b></b><small></small></p><div class="row"><button class="btn main" type="button" data-do="start">Start<kbd>Enter</kbd></button><button class="btn" type="button" data-do="pass">Not now</button></div></div>');
    this.strip = make('<div id="job" aria-live="polite"><p><b></b><span></span></p><i class="way"></i><em></em><strong></strong><button class="round" type="button" aria-label="Give up this challenge"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="bar"><i></i></div></div>');
    this.purse = make('<span id="cash" aria-label="Cash"></span>'); document.getElementById('standing').append(this.purse); document.body.append(this.card, this.strip);
    this.card.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.do === 'start') jobs.start(); else jobs.pass(); b.blur(); });
    this.strip.querySelector('button').onclick = (e) => { jobs.quit(); e.currentTarget.blur(); };
    document.querySelector('#atlas-legend [data-show=jobs] .key')?.insertAdjacentHTML('beforeend', Object.values(KINDS).map((k) => `<span class="hex" style="--grade:${css(k.colour)}">${k.name.replace(/ (challenge|run)$/, '')}s</span>`).join(''));
    this.cash();
  }
  // bump: true when some has come in, false when some has gone
  cash(bump) { const n = this.jobs.cash; this.purse.textContent = money(n); if (bump !== undefined) { this.purse.className = ''; void this.purse.offsetWidth; this.purse.className = bump ? 'up' : 'down'; } }
  // Something happened: e comes from jobs.js by way of ride.js
  happen(e, at) {
    const J = e.J, B = this.board;
    if (e.what === 'offer') { const q = brief(e.P), [kind, title, line, meta] = this.card.children, done = this.jobs.kept.done[e.P.J.id]; this.card.style.setProperty('--kind', css(KINDS[e.P.J.kind].colour)); kind.textContent = q.kind; title.textContent = q.title; line.textContent = q.line; meta.firstChild.textContent = q.meta; meta.children[1].textContent = `Win ${money(this.jobs.pay(e.P.J))}${done ? ' again' : ''}`; meta.children[2].textContent = `Fail and lose ${money(this.jobs.risk(e.P.J))}`; this.card.classList.add('on'); at?.sound.one('thump', 0.16, 0, 1.6); }
    if (e.what === 'gone' || e.what === 'start') this.card.classList.remove('on');
    if (e.what === 'start') at?.sound.one('thump', 0.3, 0, 1.2);
    if (e.what === 'count') { this.strip.classList.remove('tick'); void this.strip.offsetWidth; this.strip.classList.add('tick'); at?.sound.one('thump', 0.14, 0, 1.8); }
    if (e.what === 'won') {
      const spare = Math.floor(e.spare), line = J.kind === 'pizza' ? `${J.who}, ${spare} s to spare` : `${J.name}, ${spare} s to spare`;
      B.shout({ title: J.kind === 'pizza' ? 'Delivered' : 'Job done', also: e.quicker ? 'Your quickest yet' : '', line, more: '', news: `${money(e.pay)} earned`, tier: 1 }); this.cash(true); at?.sound.one('whoosh', 0.12, 0, 1.5);
    }
    if (e.what === 'lost') { B.note(`${e.why === 'quit' ? 'Challenge dropped' : e.why === 'lift' ? 'No short cuts: ride all the way there' : J.kind === 'pizza' ? `Too slow. ${J.who} has gone off the idea` : `Out of time: ${e.n} of ${J.count}`}${e.paid ? `. ${money(e.paid)} lost` : ''}`); if (e.paid) this.cash(false); }
  }
  // Every frame. q: the rider
  update(dt, q) {
    const pad = [...(navigator.getGamepads?.() || [])].find(Boolean), X = !!pad?.buttons[2]?.pressed, B = !!pad?.buttons[1]?.pressed; if (X && !this.wasX && this.jobs.offer) this.jobs.start(); if (B && !this.wasB && this.jobs.offer) this.jobs.pass(); this.wasX = X; this.wasB = B;
    const Q = this.jobs.job; if (Q !== this.Q) { this.Q = Q; this.strip.classList.toggle('on', !!Q); this.goal = this.m = this.n = null; if (Q) { this.strip.style.setProperty('--kind', css(KINDS[Q.J.kind].colour)); this.strip.firstChild.firstChild.textContent = Q.J.name; this.strip.classList.toggle('to', Q.J.kind === 'pizza' || Q.J.kind === 'sprint'); } }
    if (!Q) return; const J = Q.J, [words, way, far, time, , bar] = this.strip.children, n = Math.ceil(Q.left);
    const goal = J.kind === 'pizza' ? `${J.who}, ${J.where}` : J.kind === 'sprint' ? `Gate ${Q.n + 1} of ${J.count}` : `${Q.n} of ${J.count}`; if (goal !== this.goal) { this.goal = goal; words.lastChild.textContent = goal; }
    const target = J.kind === 'pizza' ? Q.P.to : J.kind === 'sprint' ? Q.P.gates?.[Q.n] : null;
    if (target) { const m = Math.round(Math.hypot(target.x - q.x, target.z - q.z) / 5) * 5; way.style.rotate = `${Math.atan2(target.z - q.z, target.x - q.x) + this.board.yaw}rad`; /* as you see it on the screen */ if (m !== this.m) { this.m = m; far.textContent = `${m} m`; } }
    if (n !== this.n) { this.n = n; time.textContent = clock(Q.left); this.strip.classList.toggle('late', Q.left < 10); } bar.firstChild.style.scale = `${Math.max(0, Q.left / J.time)} 1`;
  }
}

// On the maps: every hexagon in the colour of its kind, ticked once it has been done, and where the pizza is going. As Board.draw() draws. all: false when the hexagons are hidden
export function marks(g, jobs, at, px, pz, r, reach, all = true) {
  const hex = (a, b, s, c, line) => { g.beginPath(); for (let k = 0; k < 6; k++) { const q = Math.PI / 2 + (k * Math.PI) / 3; g.lineTo(a + Math.cos(q) * s, b + Math.sin(q) * s); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * 0.55; g.strokeStyle = line; g.stroke(); g.fillStyle = c; g.fill(); };
  for (const P of all ? jobs.pads : []) { if (reach && (Math.abs(P.x - px) > reach || Math.abs(P.z - pz) > reach)) continue; const [a, b] = at(P.x, P.z), s = r * 1.25; hex(a, b, s, css(KINDS[P.J.kind].colour), '#17181d'); if (jobs.kept.done[P.J.id]) { g.beginPath(); g.moveTo(a - s * 0.45, b); g.lineTo(a - s * 0.1, b + s * 0.38); g.lineTo(a + s * 0.5, b - s * 0.38); g.lineWidth = s * 0.3; g.strokeStyle = '#17181d'; g.stroke(); } }
  const Q = jobs.job, T = Q?.J.kind === 'pizza' ? Q.P.to : Q?.J.kind === 'sprint' ? Q.P.gates?.[Q.n] : null;
  if (T) { const s = r * 2, W = g.canvas.width, H = g.canvas.height, [A, B] = at(T.x, T.z), a = Math.max(s, Math.min(W - s, A)), b = Math.max(s, Math.min(H - s, B)); hex(a, b, s, css(KINDS[Q.J.kind].colour), '#f6f0e2'); g.beginPath(); g.arc(a, b, s * 0.34, 0, 6.3); g.fillStyle = '#f6f0e2'; g.fill(); }
}
