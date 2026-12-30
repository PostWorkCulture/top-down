// What you see while racing. Place and lap sit in a corner, and only your pickup rides along
// with the car.
import * as THREE from 'three';
import { ORD, hex, clock } from './ui/theme.js';
import { ICONS, NAME } from './ui/icons.js';
import { GOES } from './trial.js';
import { foundOn, hidden } from './veil.js';
import { LEARN } from './rules.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(T, cars) {
    this.buildMap(T, cars); this.cache = {}; this.v = new THREE.Vector3(); this.runs = parseInt(localStorage.getItem('drift-runs'), 10) || 0;
    this.hunted = false; const size = () => { this.w = innerWidth; this.h = innerHeight; }; size(); addEventListener('resize', size); // asked for every frame, the size of the window makes the browser lay the page out again each time
  }
  set(id, v) { if (this.cache[id] !== v) { this.cache[id] = v; $(id).textContent = v; } }

  buildMap(T, cars) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, d = '';
    for (let i = 0; i < T.n; i += 8) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); d += `${i ? 'L' : 'M'}${T.x[i].toFixed(0)} ${T.z[i].toFixed(0)}`; }
    const veiled = hidden(T.map), known = foundOn(T.map.id), sides = T.branches.map((B) => { let q = ''; for (let k = 0; k < B.len; k += 5) q += `${k ? 'L' : 'M'}${T.x[B.start + k].toFixed(0)} ${T.z[B.start + k].toFixed(0)}`; const id = B.was ?? B.id; return `<path class="side" id="cut${id}" d="${q}"${veiled && !known.includes(id) ? ' style="display:none"' : ''}/>`; }).join(''); // a short cut you have not found yet is not on the map
    let open = ''; for (const Y of T.ways) for (let k = 0; k < Y.len; k += 4) { const i = (Y.from + k) % T.n; open += `${k ? 'L' : 'M'}${T.x[i].toFixed(0)} ${T.z[i].toFixed(0)}`; } // no road here
    const svg = $('minimap'), s = Math.max(x1 - x0, z1 - z0) / 640; svg.style.setProperty('--s', s);
    svg.setAttribute('viewBox', `${x0 - 26 * s} ${z0 - 26 * s} ${x1 - x0 + 52 * s} ${z1 - z0 + 52 * s}`);
    svg.innerHTML = `<path class="under" d="${d}Z"/><path class="over" d="${d}Z"/><path class="open" d="${open}"/>${sides}<circle class="ghost" r="${17 * s}"/>` + [...cars].reverse().map((c) => `<circle id="dot${c.id}" class="${c.id ? '' : 'me'}" r="${(c.id ? 13 : 22) * s}" fill="${hex(c.color)}"/>`).join('');
    this.dots = cars.map((c) => svg.querySelector(`#dot${c.id}`)); this.spirit = svg.querySelector('.ghost');
  }

  reveal(id) { const el = $('minimap').querySelector(`#cut${id}`); if (el) el.style.display = ''; }

  // Digits get equal widths, so the clock does not wobble.
  tick(text) {
    const el = $('time'); while (el.children.length < text.length) el.append(document.createElement('i')); while (el.children.length > text.length) el.lastChild.remove();
    [...text].forEach((ch, i) => { const s = el.children[i]; if (s.textContent !== ch) { s.textContent = ch; s.className = /\d/.test(ch) ? 'n' : ''; } });
  }

  start(race) {
    localStorage.setItem('drift-runs', ++this.runs); $('keys').classList.toggle('show', this.runs <= LEARN); this.place = null; $('held-key').hidden = this.runs > LEARN; this.dots.forEach((d, i) => { d.style.display = i < race.cars.length ? '' : 'none'; }); $('tag').hidden = !race.duel;
  }

  update(race, show, camera, dt = 0.016) {
    const p = race.player;
    if (show) {
      const place = race.order.indexOf(p), el = $('place');
      if (place !== this.place) {
        const up = this.place !== null && place < this.place, was = this.place; this.place = place;
        el.firstElementChild.textContent = place + 1; el.lastElementChild.textContent = ORD[place].slice(1);
        el.className = ''; if (was !== null && race.count <= 0) { void el.offsetWidth; el.className = up ? 'up' : 'down'; }
      }
      const trial = race.trial, L = trial?.justDone(race); if (L !== this.told) { this.told = L; $('time').classList.toggle('best', !!L?.beat); }
      this.set('lap', trial ? (trial.target === null ? 'Set a time' : trial.over ? `Best ${clock(trial.best ? trial.best.t : Math.min(trial.target, ...trial.goes.map((g) => g.t)))}` : `Go ${trial.go}/${GOES}, beat ${clock(trial.target)}`) : p.finished ? 'Finished' : `Lap ${Math.min(race.laps, Math.max(1, p.lap + 1))}/${race.laps}`);
      this.tick(clock(L ? L.t : p.finished || (p.lap < 0 ? 0 : p.lapTime))); this.rig(p, camera, dt); if (race.duel && camera) this.tag(race.cars[1], camera);
      if (race.time > 6) $('keys').classList.remove('show');
    }
    // Redrawing the map is slow for a browser, so 15 times a second is plenty.
    const now = performance.now(); if (now - (this.mapAt || 0) < 66) return; this.mapAt = now; const G = race.trial && this.ghost?.root.visible ? this.ghost.car : null; this.spirit.style.display = G ? 'inline' : 'none'; if (G) { this.spirit.setAttribute('cx', G.x.toFixed(0)); this.spirit.setAttribute('cy', G.z.toFixed(0)); }
    race.cars.forEach((c, i) => { if (this.dots[i].col !== c.color) { this.dots[i].col = c.color; this.dots[i].setAttribute('fill', hex(c.color)); } this.dots[i].setAttribute('cx', c.x.toFixed(0)); this.dots[i].setAttribute('cy', c.z.toFixed(0)); });
  }

  rig(p, camera, dt) {
    const { v } = this, B = document.body;
    if (camera) {
      const d = v.set(p.x, p.y, p.z).distanceTo(camera.position), unit = this.h / (2 * Math.tan((camera.fov * Math.PI) / 360) * d); v.set(p.x, p.y + 0.8, p.z).project(camera);
      const full = Math.max(0.62, (unit * 9.6) / 120), size = Math.min(full, Math.max(0.62, this.h * 0.00203)); // it keeps to the size of the bike, but in the closer views it does not grow with it: it only makes room
      $('rig').style.transform = `translate(${((v.x + 1) / 2 * this.w + (full - size) * 36).toFixed(1)}px, ${((1 - v.y) / 2 * this.h).toFixed(1)}px) scale(${size.toFixed(3)})`;
    }
    this.quiet = p.item || this.hunted ? 0 : (this.quiet || 0) + dt;
    const cls = `${this.quiet > 0.6 ? 'quiet' : ''} ${this.hunted ? 'hunted' : ''}`;
    if (cls !== this.cls) { this.cls = cls; $('rig').className = cls; }
    if (p.item !== this.item) { this.item = p.item; B.dataset.item = p.item || ''; if (p.item) { $('held').innerHTML = $('pad-use').firstElementChild.innerHTML = ICONS[p.item]; $('pad-use').setAttribute('aria-label', `Use ${NAME[p.item]}`); } }
  }

  // Your friend's car wears a name tag, so you never lose it among the others
  tag(c, camera) {
    const { v } = this, up = v.set(c.x, c.y + 3.4 * c.size, c.z).project(camera).z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; $('tag').style.opacity = up ? 1 : 0;
    if (up) $('tag').style.transform = `translate(${((v.x + 1) / 2 * this.w).toFixed(1)}px, ${((1 - v.y) / 2 * this.h).toFixed(1)}px) translate(-50%, -100%)`;
  }

  // A few words at the foot of the screen, in answer to a key
  note(text, ms = 1300) { const el = $('note'); el.textContent = text; el.classList.add('show'); clearTimeout(this.noted); this.noted = setTimeout(() => el.classList.remove('show'), ms); }
  // Big words are only for the countdown and the finish. Nothing should pop up over the road mid-race.
  say(text, cls = '') {
    const el = $('shout'); el.firstElementChild.textContent = text; el.className = ''; void el.offsetWidth; el.className = `show ${cls}`;
    clearTimeout(this.shouted); this.shouted = setTimeout(() => { el.className = ''; }, 1000); // or it would play again whenever you come back to the race, from a pause say
  }
}
