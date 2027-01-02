// What is on the screen while you explore: how many jumps you have made, the map in the corner, the plate for the jump ahead of you, and the
// words that pop up when one comes off. And the big map behind the pause button, where a tap takes you to any jump.
import './explore.css';
import { GRADE } from './models.js';
import { CLASS } from './ride.js';
import { CRATER, HALF, PLACES, placeAt } from './land.js';
import { KINDS as JOB_KINDS, money } from './jobs.js';
import { excuse, jibe, praise } from './words.js';
import { marks } from './job-board.js';
import { patrols } from './police-board.js';

const $ = (id) => document.getElementById(id), hex = (c) => `#${c.toString(16).padStart(6, '0')}`, make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const LOW = 22, TOP = 88; // the ends of the speed gauge
export const REACH = [140, 240, 430, 800, 1600]; // how many metres each way the map in the corner shows, from close by to the whole island
const ZOOM = 'drift-map-zoom', HIDE = 'drift-map-hide', store = globalThis.localStorage;
// What you can take off both maps. You, a friend, your spawn point, where a pizza is going and police who are after you always stay on
export const SETS = { jumps: 'Jumps', jobs: 'Challenges', places: 'Points of interest' };
const at = (v) => `${(Math.max(0, Math.min(1, (v - LOW) / (TOP - LOW))) * 100).toFixed(1)}%`;

// A plate with a spanner on it: a garage
function spanner(g, a, b, s, on) {
  g.save(); g.translate(a, b); g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.rect(-s, -s, s * 2, s * 2); g.lineWidth = s * 0.5; g.strokeStyle = on ? '#efb23a' : '#17181d'; g.stroke(); g.fillStyle = '#f6f0e2'; g.fill(); g.rotate(-Math.PI / 4); g.strokeStyle = '#17181d'; g.lineWidth = s * 0.42; g.beginPath(); g.moveTo(-s * 0.75, 0); g.lineTo(s * 0.25, 0); g.stroke(); g.lineWidth = s * 0.36; g.beginPath(); g.arc(s * 0.62, 0, s * 0.38, 0.7, 5.58); g.stroke(); g.restore();
}

export class Board {
  constructor(w, roam) {
    this.w = w; this.roam = roam; this.said = 0; this.t = 0; this.yaw = this.drawn = 0; /* yaw: which side the camera stands on, see scene.js. drawn: the same when the map was last drawn */ document.body.classList.add('explore');
    const map = make('<canvas id="minimap" aria-hidden="true"></canvas>'); $('minimap').replaceWith(map); this.map = map; const was = parseInt(store?.getItem(ZOOM), 10); this.zoomed = REACH[was] ? was : 2; this.far = REACH[this.zoomed]; const off = (store?.getItem(HIDE) || '').split(' '); this.show = Object.fromEntries(Object.keys(SETS).map((k) => [k, !off.includes(k)]));
    map.addEventListener('click', (e) => { if (document.body.classList.contains('paused')) return; const r = map.getBoundingClientRect(); this.zoom(e.clientY < r.top + r.height / 2 ? 1 : -1); }); // its top half goes closer, its bottom half further out
    map.addEventListener('wheel', (e) => { if (document.body.classList.contains('paused')) return; e.preventDefault(); this.rolled = (this.rolled || 0) + e.deltaY; if (Math.abs(this.rolled) > 60) { this.zoom(-Math.sign(this.rolled)); this.rolled = 0; } }, { passive: false });
    this.plate = make('<div id="leap" class="hud" aria-hidden="true"><p><b></b><span></span></p><div class="gauge"><i class="band"></i><i class="needle"></i></div><small></small></div>');
    this.pinBar = make('<div id="pin-bar" class="hud" aria-live="polite"><i class="way"></i><b></b><em></em><button class="round" type="button" aria-label="Clear waypoint"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>');
    this.wow = make('<div id="wow" role="status"><b></b><em></em><p></p><span></span><strong></strong></div>');
    this.again = make('<button id="again" class="round hud" type="button" aria-label="Try that jump again"><svg viewBox="0 0 24 24"><path d="M6 12a6.500 6.500 0 1 0 2.200-4.900M8.500 3.500v4h4"/></svg></button>'); this.again.onclick = () => { if (document.body.classList.contains('paused')) return; roam.again(); this.again.blur(); };
    this.spawn = make('<button id="spawn" class="round hud" type="button" aria-label="Set a spawn point here"><svg viewBox="0 0 24 24"><path d="M7 21V3.500l11 4.500-11 4.500"/></svg></button>'); this.spawn.onclick = () => { if (document.body.classList.contains('paused')) return; roam.plant(); this.spawn.blur(); };
    this.veil = make('<div id="veil" aria-hidden="true"></div>'); document.body.append(this.plate, this.pinBar, this.wow, this.again, this.spawn, this.veil);
    this.pinned = null; this.pinBar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; this.clearPin(); b.blur(); });
    this.lines = new Path2D(); for (const R of w.roads.all) { if (R.kind === 'runway') continue; for (let i = 0; i < R.n; i += 3) this.lines[i ? 'lineTo' : 'moveTo'](R.x[i], R.z[i]); if (R.loop) this.lines.closePath(); else this.lines.lineTo(R.x[R.n - 1], R.z[R.n - 1]); }
    this.strip = new Path2D(); for (const R of w.roads.all) if (R.kind === 'runway') { this.strip.moveTo(R.x[0], R.z[0]); this.strip.lineTo(R.x[R.n - 1], R.z[R.n - 1]); }
    this.score(); this.atlas(); const jump = $('pad-use'); jump.firstElementChild.textContent = 'Jump'; jump.setAttribute('aria-label', 'Jump'); // nothing to pick up here, so its button is free
  }
  // The picture of the island comes from the worker a little later
  picture(q) { const c = document.createElement('canvas'); c.width = q.w; c.height = q.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(q.data), q.w, q.h), 0, 0); this.pic = c; this.chart(); }

  score() {
    const { roam } = this, P = $('place'), n = roam.made; P.firstElementChild.textContent = n; P.lastElementChild.textContent = `/${this.w.jumps.length}`; $('time').textContent = roam.done.far ? `Longest ${Math.round(roam.done.far)} m` : 'Find a ramp'; if (this.had !== undefined && n > this.had) { P.className = ''; void P.offsetWidth; P.className = 'up'; } this.had = n; $('standing').hidden = false;
  }
  // Something happened: e comes from ride.js. Gives back how big a moment it was, for the camera and the sound
  happen(e) {
    if (e.type === 'made' || e.type === 'air') { const q = praise(e, this.roam.made, this.w.jumps.length); if (e.type === 'made') { this.score(); this.chart(); } if (q) { this.shout(q); this.tally = e.first ? `New jump: ${this.roam.made} of ${this.w.jumps.length}` : ''; } return q ? q.tier + 1 : 0; }
    if (e.type === 'bail' || e.type === 'lost' || (e.type === 'missed' && (e.fell || e.where))) { if (e.type !== 'bail') this.score(); this.mock(e); return 0; }
    if (e.type === 'missed') { this.score(); this.note(excuse(e), e.J && e.J.name); } return 0;
  }
  shout(q) { this.mocked = ''; const [b, em, p, span, strong] = this.wow.children; b.textContent = q.title; em.textContent = q.also; p.textContent = q.line; span.textContent = q.more; strong.textContent = q.news; this.wow.className = ''; void this.wow.offsetWidth; this.wow.className = `show t${q.tier}${q.title.length > 20 ? ' wordy' : q.title.length > 13 ? ' long' : ''}`; clearTimeout(this.end); this.end = setTimeout(() => { this.wow.className = ''; }, 1900 + q.tier * 260 + (q.news ? 500 : 0)); }
  // Came off: in place of any praise that was still up, though a jump that counted goes on counting. mocked: what is being said about this fall
  mock(e) {
    const up = this.wow.className !== '', same = up && this.mocked, q = jibe(e, same || undefined), n = q.title.length;
    if (same) this.wow.children[2].textContent = q.line; else { this.shout({ title: q.title, also: '', line: q.line, more: '', news: up ? this.tally : '', tier: 0 }); this.wow.className = `show bad${n > 20 ? ' wordy' : n > 13 ? ' long' : ''}`; }
    this.mocked = q.title; this.tally = ''; clearTimeout(this.end); this.end = setTimeout(() => { this.wow.className = ''; }, 2000 + n * 20 + q.line.length * 12);
  }
  note(text, name) { const el = $('note'); el.textContent = name ? `${name}: ${text[0].toLowerCase()}${text.slice(1)}` : text; el.classList.add('show'); clearTimeout(this.noted); this.noted = setTimeout(() => el.classList.remove('show'), 2600); }
  // The spawn point was put down or picked up. Only the first one gets a word, after that the marker says it
  planted(e) { if (e.no) this.note('No room for a spawn point here'); else if (e.first) this.note(`Spawn point set. ${document.body.classList.contains('touch') ? 'The round arrow' : 'R'} brings you back`); }
  crew() { this.note('Ride along. They wait for you at the jumps'); }
  // Your friend came, went, made one of the big jumps, started a challenge, or got chased by police
  friend(e) { this.note(e.made ? `Your friend made ${e.made.name}, ${e.dist} m` : e.job ? `Your friend started ${e.job}` : e.wonJob ? `Your friend finished ${e.wonJob}` : e.fuzz ? 'Your friend has the police after them!' : e.here ? (e.back ? 'Your friend is back' : 'Your friend is here') : e.left ? 'Your friend has left' : e.lost ? 'Lost touch with your friend. Looking for them' : 'Your friend is away for a moment'); }
  pin(target) {
    if (!target) return this.clearPin();
    const x = target.garage ? target.px : target.x, z = target.garage ? target.pz : target.z, name = target.pad ? target.J.name : target.name || 'Dropped pin';
    const kind = target.garage ? 'garage:' : target.pad ? 'job:' : target.drop ? 'drop:' : 'jump:', rawId = target.id || target.J?.id || '';
    this.pinned = { x, z, name, id: rawId ? `${kind}${rawId}` : '' };
    this.pinBar.querySelector('b').textContent = name;
    this.pinBar.classList.add('on'); this.t = 1; this.chart();
  }
  clearPin() { if (!this.pinned) return; this.pinned = null; this.pinBar.classList.remove('on'); this.t = 1; this.chart(); }
  moved() { clearTimeout(this.end); this.wow.className = ''; $('note').classList.remove('show'); } // somewhere else now: nothing more to say about the last jump
  // The map in the corner, a step closer (1) or further out (-1)
  zoom(d) { const k = Math.max(0, Math.min(REACH.length - 1, this.zoomed - d)); if (k === this.zoomed) return false; this.zoomed = k; this.t = 1; try { store?.setItem(ZOOM, k); } catch { /* private browsing: lasts until the page closes */ } return true; }
  hide(on) { this.veil.classList.toggle('on', on); }

  // Every frame
  update(dt) {
    const { roam } = this, c = roam.player, J = c.leap ? null : roam.near; this.t += dt;
    if (J !== this.jump) { this.jump = J; this.plate.classList.toggle('on', !!J); if (J) { const [p, g, s] = this.plate.children; this.plate.style.setProperty('--grade', hex(GRADE[J.try])); p.firstChild.textContent = J.name; p.lastChild.textContent = J.try === 5 ? 'Legendary gap' : CLASS[J.try]; g.firstChild.style.left = at(J.least); g.firstChild.style.right = `calc(100% - ${at(J.try === 3 ? J.most : TOP)})`; const overText = `${Math.round(J.gap)} m over ${typeof J.over === 'string' ? J.over : { market: 'the supermarket', shop: 'the shops', bus: 'a dozen buses', church: 'the church', pitch: 'the football', cars: 'a car park', lorry: 'the lorries', pumps: 'the petrol station', jet: 'three planes', hangar: 'the hangar', bags: 'the luggage', barn: 'the barn', bales: 'the bales', combine: 'six combines', windmill: 'the windmill', logs: 'the logs', copse: 'the trees', digger: 'six diggers', cacti: 'the cacti', chalet: 'three chalets', icecream: 'the ice cream vans', castle: 'the sandcastle', hut: 'three beach huts', boat: 'the fishing boats', groyne: 'the groynes', parasol: 'the sunshades' }[J.over[0][0]]}`; s.textContent = J.try === 3 ? `${overText} · Match the band` : J.try === 5 ? `${overText} · Nobody has made it` : overText; } }
    if (J) { const g = this.plate.children[1], v = Math.max(0, c.speed); g.lastChild.style.left = at(v); this.plate.classList.toggle('right', v >= J.least && (J.try !== 3 || v <= J.most)); }
    if (this.pinned) {
      const dist = Math.hypot(this.pinned.x - c.x, this.pinned.z - c.z);
      if (dist < 24) { this.note(`Arrived at ${this.pinned.name}`); this.clearPin(); }
      else {
        this.pinBar.querySelector('.way').style.rotate = `${Math.atan2(this.pinned.z - c.z, this.pinned.x - c.x) + this.yaw}rad`;
        const m = Math.round(dist / 5) * 5;
        if (m !== this.pinM) { this.pinM = m; this.pinBar.querySelector('em').textContent = `${m} m`; }
      }
    }
    const S = roam.spot; this.again.classList.toggle('on', !!(roam.want || S)); if (S !== this.spot) { this.spot = S; this.spawn.classList.toggle('set', !!S); this.again.setAttribute('aria-label', S ? 'Back to your spawn point' : 'Try that jump again'); this.t = 1; } const F = REACH[this.zoomed]; if (this.far !== F) { this.far *= Math.exp(Math.log(F / this.far) * (1 - Math.exp(-14 * dt))); if (Math.abs(this.far / F - 1) < 0.004) this.far = F; } else if (this.t < 0.08 && Math.abs(Math.sin((this.yaw - this.drawn) / 2)) < 0.004) return; this.t = 0; this.little(c);
    this.where = (this.where || 0) - 1; if (this.where <= 0) { this.where = 6; const p = placeAt(c.x, c.z)?.name || (c.y < 1 ? 'The coast' : 'Open country'); if (p !== this.place) { this.place = p; $('lap').textContent = p; } }
  }
  // The map in the corner: up is the way the camera looks, like the picture itself
  little(c) {
    const M = this.map, css = M.clientWidth; if (!css) return; const k = Math.min(2, devicePixelRatio || 1), S = Math.round(css * k); if (M.width !== S) { M.width = M.height = S; } const g = M.getContext('2d'), R = this.far, z = S / (2 * R), pin = 1.3 * Math.max(0.55, Math.min(1.25, (430 / R) ** 0.45)); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.roundRect(0, 0, S, S, S * 0.045); g.clip(); g.fillStyle = '#1f6f82'; g.fillRect(0, 0, S, S); this.drawn = this.yaw; this.draw(g, S / 2, S / 2, c.x, c.z, z, pin, (S / 2 / z) * 1.42 + 60, this.yaw);
    g.translate(S / 2, S / 2); g.rotate(c.h + this.yaw); g.beginPath(); const s = S * 0.05; g.moveTo(s * 1.25, 0); g.lineTo(-s, s * 0.85); g.lineTo(-s * 0.5, 0); g.lineTo(-s, -s * 0.85); g.closePath(); g.fillStyle = '#f6f0e2'; g.strokeStyle = '#17181d'; g.lineWidth = S * 0.022; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore();
    // A plus and a minus down the side: where to tap, and dim once there is no more of that
    const a = S - Math.max(13 * k, S * 0.1), l = Math.max(5.5 * k, S * 0.043); g.lineCap = 'round'; for (const [y, more, on] of [[S - a, true, this.zoomed > 0], [a, false, this.zoomed < REACH.length - 1]]) { g.beginPath(); g.moveTo(a - l, y); g.lineTo(a + l, y); if (more) { g.moveTo(a, y - l); g.lineTo(a, y + l); } g.globalAlpha = on ? 1 : 0.35; g.strokeStyle = '#17181d'; g.lineWidth = l * 1.25; g.stroke(); g.strokeStyle = '#f6f0e2'; g.lineWidth = l * 0.5; g.stroke(); } g.globalAlpha = 1;
  }
  // The island with its roads and jumps: (px, pz) is drawn at (x, y), z dots to the metre. turn: how far round it is turned. What stands on it stays upright
  draw(g, x, y, px, pz, z, pin, reach, turn = 0) {
    const cs = Math.cos(turn), sn = Math.sin(turn), at = (X, Z) => [x + ((X - px) * cs - (Z - pz) * sn) * z, y + ((X - px) * sn + (Z - pz) * cs) * z];
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(z, z); g.translate(-px, -pz); if (this.pic) { g.imageSmoothingEnabled = true; g.drawImage(this.pic, -HALF[0], -HALF[1], HALF[0] * 2, HALF[1] * 2); }
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#17181d'; g.lineWidth = 34 * pin * 0.55; g.stroke(this.strip); g.lineWidth = 4.6 / z; g.stroke(this.lines); g.strokeStyle = '#f6f0e2'; g.lineWidth = 2.2 / z; g.stroke(this.lines); g.restore();
    const r = 4.6 * pin * (g.canvas.width / Math.max(180, g.canvas.clientWidth || 180)); for (const J of this.show.jumps ? this.w.jumps : []) { if (reach && (Math.abs(J.x - px) > reach || Math.abs(J.z - pz) > reach)) continue; const [a, b] = at(J.x, J.z), made = this.roam.done.jumps[J.id], on = J === this.chosen && !reach; g.beginPath(); g.arc(a, b, on ? r * 1.7 : r, 0, 6.3); g.lineWidth = r * 0.62; g.strokeStyle = on ? '#f6f0e2' : '#17181d'; g.stroke(); g.fillStyle = hex(GRADE[J.try]); g.fill(); if (made) { g.beginPath(); g.moveTo(a - r * 0.5, b); g.lineTo(a - r * 0.1, b + r * 0.42); g.lineTo(a + r * 0.55, b - r * 0.42); g.lineWidth = r * 0.36; g.strokeStyle = '#17181d'; g.stroke(); } }
    if (this.roam.jobs) marks(g, this.roam.jobs, at, px, pz, r, reach, this.show.jobs); if (this.roam.police) patrols(g, this.roam.police, at, px, pz, r, reach, turn, this.show.places);
    const S = this.roam.spot; if (S) { const f = r * 1.35, W = g.canvas.width, H = g.canvas.height, [A, B] = at(S.x, S.z), a = Math.max(f, Math.min(W - f * 3, A)), b = Math.max(f * 4, Math.min(H - f, B)); g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - f * 3); g.lineTo(a + f * 2, b - f * 2.2); g.lineTo(a, b - f * 1.4); g.strokeStyle = '#17181d'; g.lineWidth = f * 1.1; g.stroke(); g.strokeStyle = '#f6f0e2'; g.lineWidth = f * 0.45; g.stroke(); g.fillStyle = '#efb23a'; g.fill(); } // the spawn point, at the edge if it is further away than the map goes
    for (const G of this.show.places ? this.w.garages : []) { if (reach && (Math.abs(G.x - px) > reach || Math.abs(G.z - pz) > reach)) continue; spanner(g, ...at(G.px, G.pz), r * (G === this.chosen && !reach ? 2.1 : 1.45), G === this.chosen && !reach); }
    for (const R of (this.show.places && this.roam.gang?.cars) || []) { if (reach && (Math.abs(R.x - px) > reach || Math.abs(R.z - pz) > reach)) continue; const s = r * 1.05; g.save(); g.translate(...at(R.x, R.z)); g.rotate(R.h + turn); g.beginPath(); g.moveTo(s * 1.25, 0); g.lineTo(-s, s * 0.85); g.lineTo(-s * 0.5, 0); g.lineTo(-s, -s * 0.85); g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * 0.7; g.strokeStyle = '#17181d'; g.stroke(); g.fillStyle = hex(R.color); g.fill(); g.restore(); } // the riders you can follow
    const P = this.roam.cars[1]; if (P && !P.gone) { const s = r * 1.75, [A, B] = at(P.x, P.z), a = Math.max(s, Math.min(g.canvas.width - s, A)), b = Math.max(s, Math.min(g.canvas.height - s, B)); g.save(); g.translate(a, b); g.rotate(P.h + turn); g.beginPath(); g.moveTo(s * 1.25, 0); g.lineTo(-s, s * 0.85); g.lineTo(-s * 0.5, 0); g.lineTo(-s, -s * 0.85); g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * 0.95; g.strokeStyle = '#17181d'; g.stroke(); g.lineWidth = s * 0.45; g.strokeStyle = '#f6f0e2'; g.stroke(); g.fillStyle = hex(P.color); g.fill(); g.restore(); } // and your friend, the same
    if (this.pinned) { const s = r * 1.5, W = g.canvas.width, H = g.canvas.height, [A, B] = at(this.pinned.x, this.pinned.z), a = Math.max(s * 1.4, Math.min(W - s * 1.4, A)), b = Math.max(s * 1.4, Math.min(H - s * 1.4, B)); g.save(); g.translate(a, b); g.beginPath(); g.moveTo(0, -s * 1.35); g.lineTo(s, 0); g.lineTo(0, s * 1.35); g.lineTo(-s, 0); g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * 0.65; g.strokeStyle = '#17181d'; g.stroke(); g.fillStyle = '#ffd266'; g.fill(); g.beginPath(); g.arc(0, 0, s * 0.32, 0, 6.3); g.fillStyle = '#17181d'; g.fill(); g.restore(); } // pinned waypoint
  }

  /* ---------- The big map ---------- */
  atlas() {
    const box = $('atlas-map'); this.big = make('<canvas aria-label="Map of the island"></canvas>'); box.replaceChildren(this.big);
    const pick = (e) => {
      const r = this.big.getBoundingClientRect(), { z, x, y } = this.fit, px = ((e.clientX - r.left) * this.big.width) / r.width, py = ((e.clientY - r.top) * this.big.height) / r.height;
      let best = null, d = 1e9;
      for (const J of this.stops()) { const sx = J.garage ? J.px : J.x, sz = J.garage ? J.pz : J.z, q = Math.hypot(x + sx * z - px, y + sz * z - py); if (q < d) { d = q; best = J; } }
      const wx = (px - x) / z, wz = (py - y) / z;
      if (best && d < 32) return this.choose(best);
      if (this.w.ground(wx, wz) > 0.4 && Math.hypot(wx - CRATER.x, wz - CRATER.z) >= CRATER.hole + 4) return this.choose({ drop: true, x: Math.round(wx), z: Math.round(wz), name: placeAt(wx, wz)?.name || 'Custom pin' });
      if (best) this.choose(best);
    };
    this.big.addEventListener('click', pick); const rows = $('atlas-legend'), key = { jumps: CLASS.map((n, k) => (k ? `<span style="--grade:${hex(GRADE[k])}">${n}</span>` : '')).join(''), jobs: '', places: '<span class="garage">Garage</span><span class="riders">Riders</span>' }; rows.innerHTML = Object.entries(SETS).map(([k, n]) => `<button class="btn opt" type="button" role="switch" data-show="${k}" aria-label="${n}" aria-checked="${this.show[k]}"><b>${n}</b><i></i><span class="key" aria-hidden="true">${key[k]}</span></button>`).join(''); rows.onclick = (e) => { const b = e.target.closest('[data-show]'); if (b) this.flip(b.dataset.show); };
    $('atlas-go').onclick = () => { const J = this.chosen; if (J) this.travel(J); };
    $('atlas-pin').onclick = () => { const J = this.chosen; if (!J) return; const same = this.pinned && Math.hypot(this.pinned.x - (J.garage ? J.px : J.x), this.pinned.z - (J.garage ? J.pz : J.z)) < 8; if (same) this.clearPin(); else this.pin(J); this.choose(J); };
    $('atlas-next').onclick = () => {
      const c = this.roam.player, unmade = this.w.jumps.filter((J) => !this.roam.done.jumps[J.id] && J.try < 5), pool = unmade.length ? unmade : this.w.jumps.filter((J) => !this.roam.done.jumps[J.id]);
      const pickNext = this.nearest(c, pool.length ? pool : this.w.jumps);
      if (pickNext) { if (!this.show.jumps) this.flip('jumps'); this.choose(pickNext); }
    };
    $('atlas-friend').onclick = () => { if (this.roam.pal?.stood) { this.roam.beside(this.roam.pal.stood); this.onMeet?.(); } };
    new ResizeObserver(() => this.chart()).observe(box);
  }
  // Where a tap can take you: whatever of that is on the map
  stops() {
    const pads = this.show.jobs && this.roam.jobs ? this.roam.jobs.pads.map((P) => ({ ...P, pad: true, name: P.J.name })) : [];
    return [...(this.show.jumps ? this.w.jumps : []), ...(this.show.places ? this.w.garages : []), ...pads];
  }
  nearest(p, list = this.stops()) { let best = null, d = 1e9; for (const J of list) { const q = Math.hypot((J.garage ? J.px : J.x) - p.x, (J.garage ? J.pz : J.z) - p.z); if (q < d) { d = q; best = J; } } return best; }
  flip(k) {
    this.show[k] = !this.show[k]; try { store?.setItem(HIDE, Object.keys(SETS).filter((q) => !this.show[q]).join(' ')); } catch { /* private browsing: lasts until the page closes */ } $('atlas-legend').querySelector(`[data-show=${k}]`).setAttribute('aria-checked', this.show[k]); this.t = 1;
    const same = (a, b) => !!a && !!b && (a === b || (!!a.pad && !!b.pad && a.J?.id === b.J?.id));
    if (this.chosen && (this.chosen.drop || this.stops().some((q) => same(q, this.chosen)))) this.chart(); else this.choose(this.nearest(this.chosen || this.roam.player)); // whatever was chosen is no longer there: the nearest thing that is
  }
  step(d) {
    const l = this.stops().sort((a, b) => a.x - b.x);
    const k = l.findIndex((q) => q === this.chosen || (!!q.pad && !!this.chosen?.pad && q.J?.id === this.chosen.J?.id));
    if (l.length) this.choose(l[k < 0 ? 0 : (k + d + l.length) % l.length]);
  }
  // open: called when the pause menu shows it
  open(travel, onMeet) {
    this.travel = travel; this.onMeet = onMeet;
    $('atlas-friend').hidden = !(this.roam.pal?.here && this.roam.pal?.stood);
    if (!this.chosen) this.chosen = (this.show.jumps && this.roam.want) || this.nearest(this.roam.player, this.show.jumps ? this.w.jumps : undefined);
    this.choose(this.chosen);
  }
  choose(J) {
    this.chosen = J; const el = $('atlas-name'), go = $('atlas-go'), pin = $('atlas-pin'), c = this.roam.player;
    $('atlas-tally').textContent = `${this.roam.made} of ${this.w.jumps.length} jumps made`;
    if (!J) { el.textContent = 'Just the island'; el.parentElement.style.setProperty('--grade', '#f6f0e2'); $('atlas-line').textContent = 'Jumps and garages are hidden.'; go.disabled = pin.disabled = true; this.chart(); return; }
    const tx = J.garage ? J.px : J.x, tz = J.garage ? J.pz : J.z, dist = Math.round(Math.hypot(tx - c.x, tz - c.z) / 10) * 10;
    const isPinned = this.pinned && Math.hypot(this.pinned.x - tx, this.pinned.z - tz) < 8;
    pin.disabled = false; pin.textContent = isPinned ? 'Unpin' : 'Pin';
    if (J.drop) {
      const canDrop = this.roam.kit?.active('drop');
      go.disabled = !canDrop; go.textContent = canDrop ? 'Drop here' : 'Buy Map Drop';
      el.textContent = J.name; el.parentElement.style.setProperty('--grade', '#ffd266');
      $('atlas-line').textContent = `${dist} m away. ${canDrop ? 'Map Drop ready — drop straight here or pin it.' : 'Pin to guide you there, or buy Map Drop in a garage to fast-travel anywhere.'}`;
    } else if (J.pad) {
      go.disabled = false; go.textContent = 'Take me there';
      const K = JOB_KINDS[J.J.kind], best = this.roam.jobs.kept.best[J.J.id], done = this.roam.jobs.kept.done[J.J.id];
      el.textContent = J.J.name; el.parentElement.style.setProperty('--grade', hex(K.colour));
      $('atlas-line').textContent = `${K.name} · ${dist} m away. Win ${money(this.roam.jobs.pay(J.J))}${done ? ` (best ${best}s)` : ''}.`;
    } else if (J.garage) {
      go.disabled = false; go.textContent = 'Take me there';
      el.textContent = J.name; el.parentElement.style.setProperty('--grade', '#f6f0e2');
      $('atlas-line').textContent = `Garage & Shop · ${dist} m away. Change bikes or buy upgrades.`;
    } else {
      go.disabled = false; go.textContent = 'Take me there';
      const best = this.roam.done.jumps[J.id], meta = this.roam.done.meta?.[J.id];
      el.textContent = J.name; el.parentElement.style.setProperty('--grade', hex(GRADE[J.try]));
      const extras = [best ? `Best ${best} m` : J.try === 5 ? 'Legendary gap — nobody has made it' : 'Not made yet', meta?.tricks ? `${meta.tricks} trick${meta.tricks > 1 ? 's' : ''}` : '', meta?.bikes?.length ? `${meta.bikes.length} bike${meta.bikes.length > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
      const tip = J.try === 3 ? ' Match the orange speed band.' : '';
      $('atlas-line').textContent = `${J.try === 5 ? 'Legendary' : CLASS[J.try]} · ${Math.round(J.gap)} m gap · ${dist} m away. ${extras}.${tip}`;
    }
    this.chart();
  }
  chart() {
    const C = this.big, box = C?.parentElement; if (!box || !box.clientWidth || document.body.dataset.screen === 'race') return; const k = Math.min(2, devicePixelRatio || 1), W = Math.round(box.clientWidth * k), H = Math.round(box.clientHeight * k); if (C.width !== W || C.height !== H) { C.width = W; C.height = H; } const g = C.getContext('2d'), z = Math.min(W / (HALF[0] * 1.98), H / (HALF[1] * 1.94)); this.fit = { z, x: W / 2, y: H / 2 }; g.fillStyle = '#1f6f82'; g.fillRect(0, 0, W, H); this.draw(g, W / 2, H / 2, 0, 0, z, Math.max(0.8, Math.min(1.5, box.clientHeight / 420)), 0);
    // Subtle biome region names on the paused atlas
    g.save(); g.font = `700 ${Math.max(10, Math.round(11 * k))}px "Roboto Condensed", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3 * k;
    for (const P of PLACES) { const ax = W / 2 + P.x * z, ay = H / 2 + P.z * z; g.strokeStyle = 'rgba(23,24,29,0.72)'; g.strokeText(P.name.toUpperCase(), ax, ay); g.fillStyle = 'rgba(246,240,226,0.82)'; g.fillText(P.name.toUpperCase(), ax, ay); }
    g.restore();
    const c = this.roam.player, s = 9 * k; g.save(); g.translate(W / 2 + c.x * z, H / 2 + c.z * z); g.rotate(c.h); g.beginPath(); g.moveTo(s * 1.25, 0); g.lineTo(-s, s * 0.85); g.lineTo(-s * 0.5, 0); g.lineTo(-s, -s * 0.85); g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * 0.5; g.strokeStyle = '#17181d'; g.stroke(); g.fillStyle = '#f6f0e2'; g.fill(); g.restore();
  }
}
