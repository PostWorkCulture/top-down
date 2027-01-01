// Everything a cup shows between and after its races: the leaderboard, the highlights and the prize giving.
// menus.js decides when each comes up. The rules are in tournament.js and moments.js.
import { standings, story, nextCup, isOpen } from '../tournament.js';
import { Moments, Spotter, choose } from '../moments.js';
import { Camera, Projector, store, load, drop } from '../reel.js';
import { cupTheme, nightTheme, ORD } from './theme.js';
import { Podium } from './podium.js';

const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const UP = '<svg viewBox="0 0 10 8"><path d="M5 .4 9.700 7.600H.3Z"/></svg>', COUNT = ['No', 'One', 'Two', 'Three', 'Four'];

export class Prizes {
  constructor(menus) { this.m = menus; this.camera = new Camera(); this.film = new Projector($('reel-film')); this.best = new Moments(); this.at = null; this.timers = []; }
  name = (id) => this.m.race.cars[id].name;

  /* ---------- Filming the race ---------- */
  roll(touch) { this.best = new Moments(); this.clips = null; this.spotter = new Spotter(this.m.race, (q) => this.offer({ ...q, t: this.camera.t - q.ago })); this.camera.start(innerWidth, innerHeight, touch ? 230e3 : 520e3); }
  shoot(canvas, dt) { this.camera.shoot(canvas, dt); }
  spot(dt, events) { this.spotter?.update(dt, events); }
  line(place) { this.offer({ t: this.camera.t, kind: 'finish', score: place === 1 ? 7.5 : 5, text: place === 1 ? 'First over the line' : `Home in ${ORD[place - 1]}`, more: '' }); }
  offer(m) { if (this.camera.on && !this.best.offer(m).includes(m)) this.camera.keep(m); }

  /* ---------- A race is over ---------- */
  // run: finishing orders so far, this race included. result: from finish() in tournament.js
  async sealed(cup, run, result) {
    this.at = { cup, run, result, n: run.length - 1, done: false }; const { best } = this; await this.camera.finish(); const mine = best.kept.filter((m) => m.film);
    if (!result.over) return store(cup.id, run.length - 1, mine);
    const before = await Promise.all(run.slice(0, -1).map((_, n) => load(cup.id, n))); this.clips = choose([...before.map((c) => (Array.isArray(c) ? c.filter((m) => m?.film) : [])), mine]); drop(cup.id);
  }
  // The leaderboard of a cup you are part-way through, from the page of cups
  peek(cup) { const run = this.m.progress.runs[cup.id]; if (run) this.at = { cup, run, result: null, n: run.length - 1, done: false }; return !!run; }
  // What everyone drives in this cup
  rides(cup) { const { race } = this.m, was = race.turn; race.turn = cup.id.charCodeAt(0) & 7; race.dress(); const out = race.cars.map((c) => c.style); race.turn = was; race.dress(); return out; }

  /* ---------- The leaderboard ---------- */
  fill() {
    const { m, at } = this, { cup, run, result } = at, table = standings(run), k = table.findIndex((p) => p.id === 0), left = cup.races.length - run.length, over = !!result?.over, next = nextCup(cup.id), shut = next && !isOpen(m.progress, next.id);
    this.timers.forEach(clearTimeout); this.timers = []; const map = !over && m.playable.find((q) => q.id === cup.races[run.length]?.map)?.name;
    $('board-title').textContent = over ? (k ? `${this.name(table[0].id)} wins the ${cup.name}` : `You won the ${cup.name}`) : k ? `You are ${ORD[k]}` : 'You are in the lead';
    $('board-say').textContent = over ? `${k ? `You finished ${ORD[k]}, ` : ''}${story(table, this.name, !k)}` : `${story(table, this.name, true)} ${COUNT[left]} ${left === 1 ? 'race' : 'races'} to go${map ? `, next up ${map}` : ''}.`;
    $('board-head').innerHTML = `<tr><th colspan="2" class="cap">${cup.name}, ${over ? 'final standings' : `after race ${run.length} of ${cup.races.length}`}</th><td class="ride"></td><td></td>${cup.races.map((R, i) => `<th scope="col" class="leg${i === run.length - 1 ? ' now' : ''}" title="${m.playable.find((q) => q.id === R.map)?.name || ''}"><span class="sr">Race </span>${i + 1}</th>`).join('')}<th scope="col" class="gain"><span class="sr">Points from this race</span></th><th scope="col" class="sum">Points</th></tr>`;
    $('board-main').textContent = !over ? (result ? 'Next race' : 'Continue') : at.done ? this.after() : 'Prize giving'; const cut = $('board-cut'); cut.textContent = over ? '' : shut ? `The top three open the ${next.name}` : ''; $('board').classList.toggle('cut', !over && !!shut);
    const rides = this.rides(cup), moved = (p, i) => (run.length < 2 ? 0 : p.was - i), row = (p, i) => {
      const d = moved(p, i); return `<tr class="${p.id ? '' : 'me'}" data-id="${p.id}"><td class="pos">${i + 1}</td><td class="move ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${run.length < 2 ? '' : d ? `${UP}${Math.abs(d)}<span class="sr"> ${d > 0 ? 'up' : 'down'}</span>` : '<i></i>'}</td><td class="ride"><img src="${m.pics[rides[p.id]]}" alt=""></td><th scope="row">${this.name(p.id)}</th>${cup.races.map((_, n) => `<td class="leg${n === run.length - 1 ? ' now' : ''}">${n < run.length ? `<span class="${p.at[n] ? (p.at[n] < 3 ? 'top' : '') : 'gold'}">${p.at[n] + 1}</span>` : ''}</td>`).join('')}<td class="gain">+${p.gain}</td><td class="sum">${p.points}</td></tr>`; };
    const body = $('board-rows'); body.innerHTML = table.map(row).join(''); this.table = table; $('board').classList.remove('old');
    if (result && !at.told && !calm) this.tell(table, body); at.told = true;
  }
  // First as it stood before the race, then the points go on, then everyone slides to their new place.
  tell(table, body) {
    const rows = [...body.children], first = this.at.run.length < 2, old = first ? rows : [...rows].sort((a, b) => table.find((p) => p.id === +a.dataset.id).was - table.find((p) => p.id === +b.dataset.id).was), P = (r) => table.find((p) => p.id === +r.dataset.id), sum = (r) => r.lastElementChild, later = (ms, f) => this.timers.push(setTimeout(f, ms)), { sound } = this.m;
    old.forEach((r, i) => { r.firstElementChild.textContent = i + 1; sum(r).textContent = P(r).points - P(r).gain; }); body.append(...old); $('board').classList.add('old');
    later(850, () => { $('board').classList.add('adding'); this.m.chirp(); const t0 = performance.now(), step = () => { const k = Math.min(1, (performance.now() - t0) / 520); for (const r of old) sum(r).textContent = Math.round(P(r).points - P(r).gain * (1 - k)); if (k < 1 && $('board').classList.contains('adding')) requestAnimationFrame(step); }; step(); });
    later(1650, () => {
      const was = new Map(rows.map((r) => [r, r.getBoundingClientRect().top])); rows.forEach((r, i) => { r.firstElementChild.textContent = i + 1; sum(r).textContent = P(r).points; }); body.append(...rows); $('board').classList.remove('old', 'adding');
      for (const r of rows) { const d = was.get(r) - r.getBoundingClientRect().top; if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 680, easing: 'cubic-bezier(.5, 0, .15, 1)' }); }
      const me = table.findIndex((p) => p.id === 0), d = first ? 0 : table[me].was - me; if (d) sound.sting?.(d > 0 ? 'up' : 'down');
    });
  }

  /* ---------- Highlights, then the prizes ---------- */
  after() { const { result, cup } = this.at, next = nextCup(cup.id); return !result.passed ? 'Try again' : next ? 'Next cup' : 'All cups'; }
  celebrate() { this.m.show(this.clips?.length ? 'reel' : 'podium'); }
  reel() { this.shown = -1; this.film.stop(); $('reel-text').textContent = 'Highlights'; $('reel-more').textContent = this.at.cup.name; $('reel').classList.remove('on'); this.rest = 1.1; }
  // On to the next clip, or to the podium after the last
  clip() {
    const q = this.clips[++this.shown]; if (!q) { this.film.stop(); if (this.m.screen === 'reel') this.m.show('podium'); return; } const el = $('reel'), { cup } = this.at, map = this.m.playable.find((p) => p.id === cup.races[q.race]?.map)?.name;
    const cv = $('reel-film'); cv.style.aspectRatio = `${q.clip.film.w} / ${q.clip.film.h}`; el.style.setProperty('--shape', q.clip.film.w / q.clip.film.h); $('reel-text').textContent = q.clip.text; $('reel-more').textContent = `${q.clip.more ? `${q.clip.more[0].toUpperCase()}${q.clip.more.slice(1)}. ` : ''}Race ${q.race + 1}${map ? `, ${map}` : ''}`;
    el.classList.add('on'); el.style.setProperty('--lean', `${this.shown % 2 ? 1.4 : -1.4}deg`); if (!calm) $('reel-frame').animate([{ transform: `translateX(${this.shown % 2 ? -60 : 60}vw) rotate(${this.shown % 2 ? -9 : 9}deg)` }, { transform: 'rotate(var(--lean))' }], { duration: 420, easing: 'cubic-bezier(.2, .9, .3, 1.08)' });
    this.m.sound.one?.('whoosh', 0.22, 0, 1.3); this.film.play(q.clip.film, () => { this.rest = 0.12; });
  }
  podium() {
    const { cup, run, result } = this.at, table = standings(run), k = result.place - 1, next = nextCup(cup.id), { opened, passed } = result, { m } = this; this.at.done = true;
    $('podium-title').textContent = k ? `${this.name(table[0].id)} wins the ${cup.name}` : `You won the ${cup.name}`;
    $('podium-say').textContent = `${k ? `You finished ${ORD[k]}. ` : ''}${opened ? `The ${opened.name} is open.` : !passed ? (next && !isOpen(m.progress, next.id) ? `Finish in the top three to open the ${next.name}.` : `The top three get a place up here.`) : k ? 'Only first place will do now.' : next ? 'Another one for the cupboard.' : 'There is nothing left to win.'}`;
    $('podium-main').textContent = this.after(); $('podium-film').hidden = !this.clips?.length;
  }
  // What the showroom has on for each of these screens
  scene(S) {
    const { cup, run } = this.at, table = standings(run); if (S === 'board') return { theme: cupTheme(cup), text: ORD[table.findIndex((p) => p.id === 0)], cup: { id: cup.id } };
    const theme = nightTheme(cup); if (S === 'reel') return { theme, text: '' }; const { m } = this, rides = this.rides(cup), won = table[0].id === 0;
    this.stand ||= new Podium(m.env, m.noise); this.stand.start({ id: cup.id, theme, quiet: calm, first: table.slice(0, 3).map((p) => ({ style: rides[p.id], name: this.name(p.id) })), heard: (what, pan) => {
      if (m.screen !== 'podium') return; const { sound } = m; if (what === 'land') sound.one?.('thump', 0.5, pan, 0.75); if (what === 'firework') sound.one?.('firework', 0.26, pan, 0.85 + Math.random() * 0.3); if (what === 'cup') { sound.one?.('clunk', 0.55, 0, 0.8); sound.fanfare?.(won); if (!won) sound.one?.('cheer', 0.4); } } });
    return { theme, text: innerHeight < 480 && innerWidth > innerHeight ? '' : 'Champion', show: this.stand };
  }
  view(S, tall, low) {
    const w = innerWidth, h = innerHeight, at = (q) => $(q).getBoundingClientRect(); if (S === 'reel') return { x: 0.5, y: 0.5, size: 0.5 };
    if (S === 'podium') { // between the lettering and the words underneath, whole podium in view
      const top = tall ? 0.27 : low ? 0.02 : 0.25, foot = low ? 0.97 : at('podium-foot').top / h - 0.02, wide = low ? Math.max(0.4, 1 - at('podium-foot').right / w - 0.03) * 0.95 : 1, x = low ? 0.985 - wide / 2 : 0.5, units = Math.max(10.3 / Math.max(0.05, foot - top), 19.8 / ((w / h) * wide)); // units: how much the height of the screen covers
      return { x, y: foot - 4.5 / units, size: 6.6 / (units * (w / h)), dir: [0.16, 0.2, 1], look: 3.4, tx: 0.5, words: tall ? 0.9 : 0.72, high: tall ? 0.13 : 0.21, base: tall ? 0.215 : 0.235, split: false };
    }
    const T = at('board-table'), nav = at('board-nav'), head = at('board-top'); // the cup, and your place behind it, go in whatever space is left beside the table, or above it
    if (tall) { const top = head.bottom / h, room = Math.max(0.02, T.top / h - top), units = 6.3 / room; return room < 0.1 ? { x: 3, y: 0.5, size: 0.3, tx: 3 } : { x: 0.7, tx: 0.33, y: top + room * 0.78, size: 6.6 / (units * (w / h)), words: 0.5, high: room * 0.8, base: top + room * 0.76 }; }
    if (low) return { x: 3, tx: 3, y: 0.5, size: 0.3 }; const left = T.right / w, x = (left + 1) / 2, wide = Math.max(0.05, 1 - left), top = 0.1, end = nav.top / h, units = Math.max(9 / Math.max(0.05, end - top), 6.9 / ((w / h) * wide));
    return { x, tx: x, y: end - 1.9 / units, size: 6.6 / (units * (w / h)), words: wide * 0.76, high: 0.26, base: top + Math.min(0.24, (end - top) * 0.36), split: false };
  }
  // Film runs by the clock, not by the frame, so it keeps its speed on a slow screen
  update() { const now = performance.now() / 1000, dt = Math.min(0.25, now - (this.clock || now)); this.clock = now; if (this.m.screen !== 'reel' || document.body.dataset.screen !== 'reel') return; this.film.update(dt); if (!this.film.film && (this.rest -= dt) < 0) { this.rest = 9; this.clip(); } }
  leave() { this.film.stop(); this.timers.forEach(clearTimeout); this.timers = []; }
}
