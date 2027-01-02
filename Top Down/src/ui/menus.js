// Every screen outside the race, and moving between them by mouse, touch, keyboard or gamepad.
// Screens come in two kinds: `side` sits on a curved sweep of colour with the race still
// showing, `stage` is the full-screen showroom in stage.js.
import { toggleFull, needsHomeScreen } from '../fullscreen.js';
import { buildTrack } from '../track.js';
import { foundOn, hidden } from '../veil.js';
import { Stage } from './stage.js';
import { LINEUP } from '../shape.js';
import { OPTIONS, settings, change, reset, onChange } from '../settings.js';
import { ICONS, NAME } from './icons.js';
import { loadRecords, loadFor, saveFor, beat, playOut } from '../records.js';
import { rules, rivals, lapsOn, oddLaps, nextRivals, nextLaps } from '../rules.js';
import { loadPlaces, placed, beaten, finishOf, topOf, anything } from '../progress.js';
import { cupPictures } from './cups.js';
import { JOBS, chosen, bind, resetKeys, changed, keyName, keyOf } from '../keys.js';
import { order } from '../layouts.js';
import { ON as CUPS_ON, CUPS, POINTS, PASS, event, load, save, isOpen, current, standings, overall, finish as finishRace, nextCup, waiting } from '../tournament.js';
import { carTheme, mapTheme, cupTheme, nightTheme, paint, ORD, clock } from './theme.js';
import { verdict, missedIt } from './sayings.js';
import { STATS, RATINGS } from '../stats.js';
import { GROUPS, groupOf, inOrder } from '../maps/index.js';
import { PICTURES } from './pictures.js';
import { loadBigAir } from '../bigair/score.js';
import { Prizes } from './prizes.js';
import { drop } from '../reel.js';
import { Lobby } from './lobby.js';
import { watchTaps } from './taps.js';
import { nextView, viewName } from '../view.js';
import { TitleScene } from './title-scene.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const KIND = { title: 'side', settings: 'side', help: 'side', keyboard: 'side', records: 'side', paused: 'side', friend: 'side', atlas: 'side', cars: 'stage', tracks: 'stage', cups: 'stage', results: 'stage', board: 'stage', reel: 'stage', podium: 'stage' };
const SWEEP = 560, SLOW = 1100, PARTY = 4400; // milliseconds: a screen change, slow motion over the line, and the celebration before the results
const READ = 3.2; // seconds the race result stays up before the cup's leaderboard
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const DOES = { turbo: 'Flat out for a couple of seconds', oil: 'Dropped behind you. Whoever hits it spins', shock: 'Blows away everyone nearby', rocket: 'Chases the next rider up the road', shield: 'Blocks one hit' };


export class Menus {
  // o: { renderer, env, noise, race, map, maps, styles, pics, sound, begin, resume, home, pickCar, pickMap, pickCup,
  //   cup: the tournament race this page was loaded for, if any, course: what records are kept under }
  constructor(o) {
    Object.assign(this, o); this.screen = 'loading'; this.on = false; this.turn = 0; this.pace = 1; this.pads = {}; this.live = 0;
    this.playable = inOrder(o.maps.filter((m) => m.data)); this.left = {}; this.track = Math.max(0, this.playable.findIndex((m) => m.id === o.map.id));
    this.mode = o.friend.room ? 'friend' : o.cup ? 'cup' : o.bigair ? 'bigair' : 'race'; this.progress = load(); this.shelf = CUPS.indexOf(o.cup?.cup || current(this.progress)); this.shapes = {}; this.bags = {}; this.sealed = true; // shelf: the cup on show
    this.stage = new Stage(o.renderer, o.env, o.noise); this.prizes = new Prizes(this); this.lobby = new Lobby(this, o.friend); this.titleScene = null;
    $('car-row').replaceChildren(...LINEUP.map((i, n) => {
      const S = o.styles[i], b = document.createElement('button'), im = new Image(); b.type = 'button'; b.className = 'chip'; b.tabIndex = -1; b.setAttribute('aria-label', S.name); im.src = o.pics[i]; im.alt = ''; b.append(im); b.onclick = () => { this.choose(n - LINEUP.indexOf(this.race.pick)); this.focus(); }; return b;
    }));
    if (CUPS_ON) { document.querySelector('[data-do=tour]').hidden = false; document.querySelector('[data-do=bigair]')?.classList.remove('wide'); } $('shelf').hidden = !CUPS_ON;
    this.deal();
    $('cup-row').replaceChildren(...CUPS.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cup'; b.tabIndex = -1; b.append(new Image(), document.createElement('span')); b.firstChild.alt = ''; b.firstChild.draggable = false; b.onclick = () => this.reach(i - this.shelf); return b; }));
    $('car-stats').innerHTML = STATS.map(([, label]) => `<div><dt>${label}</dt><dd>${'<i></i>'.repeat(5)}<span class="sr"></span></dd></div>`).join('');
    watchTaps(document);
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-go],[data-do]'); if (b && this.screen) { this.sound.start(); if (b.dataset.go) this.go(b.dataset.go); else this.act(b.dataset.do); } });
    addEventListener('keydown', (e) => this.key(e), true);
    addEventListener('resize', () => { this.sweep(KIND[this.screen] === 'side' ? this.sideAt(this.screen) : this.at, true); this.look(true); this.more?.(); if (this.screen === 'title' && this.titleScene) this.titleScene.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)); });
    document.addEventListener('fullscreenchange', () => this.switches());
    const v = $('view'), swipe = { id: null };
    for (const el of [$('cars'), $('tracks'), $('cups')]) {
      el.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { swipe.id = e.pointerId; swipe.x = swipe.x0 = e.clientX; } });
      el.addEventListener('pointermove', (e) => { if (e.pointerId !== swipe.id) return; if (this.screen === 'cars' && e.pointerType === 'mouse') this.stage.turn(e.clientX - swipe.x); swipe.x = e.clientX; });
      el.addEventListener('pointerup', (e) => { if (e.pointerId !== swipe.id) return; swipe.id = null; const d = e.clientX - swipe.x0; if (e.pointerType !== 'mouse' && Math.abs(d) > 45) this.act(d < 0 ? 'next' : 'prev'); });
      el.addEventListener('pointercancel', () => { swipe.id = null; });
    }
    v.addEventListener('contextmenu', (e) => e.preventDefault());
    this.options(); this.hints(); onChange(() => { if (!this.bulk) { this.undo = null; this.switches(); } });
    $('kinds').innerHTML = Object.keys(DOES).map((k) => `<div><dt><i data-item="${k}">${ICONS[k]}</i>${NAME[k]}</dt><dd>${DOES[k]}</dd></div>`).join('');
    this.dress(); if (o.cup && waiting()) paint(cupTheme(o.cup.cup)); else if (sessionStorage.getItem('drift-go') === o.map.id) paint(mapTheme(o.map)); this.sweep('full', true); this.switches();
  }
  get covers() { return this.on; } // the showroom is up, so there is no need to draw the race
  get style() { return this.styles[this.race.pick]; }

  /* ---------- Moving between screens ---------- */
  sideAt(name) {
    if (name === 'records' || name === 'help' || name === 'friend' || name === 'atlas') return 'full';
    if (name === 'settings' || name === 'keyboard') return innerHeight <= 480 || innerWidth < innerHeight * 0.9 ? 'full' : 'wide';
    return 'side';
  }
  sweep(at, instant = false) {
    const w = innerWidth, h = innerHeight, R = 1.25 * Math.max(w, h), tall = w < h * 0.9, el = $('sweep'); this.at = at;
    const edge = Math.max(w * 0.5, Math.min(w * 0.6, 640));
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), far = Math.max(w * 0.6, Math.min(w * 0.92, rem * 47), w * 0.05 + rem * 33 + 52 + R - Math.sqrt(R * R - (h * 1.05) ** 2)); // the edge leans in towards the top, and must miss the settings and stripe band there too
    const [x, y] = { full: [w * 0.5, h * 0.5], side: tall ? [w * 0.12, h * (this.screen === 'title' ? 0.28 : 0.4) + R] : [edge - R, h * 1.05], wide: tall ? [w * 0.12, h * 0.1 + R] : [far - R, h * 1.05], left: tall ? [w * 0.12, h + R + 90] : [-R - 90, h * 1.05], right: tall ? [w * 0.6, -R - 90] : [w + R + 90, h * 0.35] }[at];
    if (instant) el.style.transition = 'none';
    el.style.setProperty('--sx', `${x}px`); el.style.setProperty('--sy', `${y}px`); el.style.setProperty('--sr', `${R}px`);
    if (instant) { void el.offsetWidth; el.style.transition = ''; }
  }
  async show(name) {
    const from = this.screen, a = KIND[from], b = KIND[name];
    clearTimeout(this.end); clearTimeout(this.slow); this.pace = 1;
    if (name === from) return; // already there, or on the way: let it arrive
    const turn = ++this.turn, stale = () => turn !== this.turn;
    if (from === 'layout') this.layout.end(); if (from === 'board' || from === 'reel') this.prizes.leave();
    this.screen = name || null; this.last = from; document.body.dataset.screen = 'moving';
    const ready = () => { document.body.dataset.screen = name || 'race'; this.focus(); };
    this.fill(name);
    if (b === 'stage') {
      if (!this.on) {
        if (!a) this.sweep('left', true);
        this.sweep('full'); await wait(calm ? 0 : SWEEP - 40); if (stale()) return;
        this.on = true; this.look(true, true); $('sweep').hidden = true;
      } else this.look();
      ready();
    } else {
      if (this.on) { $('sweep').hidden = false; this.sweep('full', true); this.on = false; }
      if (b === 'side') { if (!a && !from) this.sweep('left', true); requestAnimationFrame(() => { if (!stale()) this.sweep(this.sideAt(name)); }); if (a !== 'side') await wait(calm ? 0 : 260); if (!stale()) ready(); } else { requestAnimationFrame(() => { if (!stale()) this.sweep(a === 'side' && from !== 'loading' ? 'left' : 'right'); }); ready(); }
    }
  }
  go(name) { if (name === this.screen) return; this.chirp(true); clearTimeout(this.launchTimer); // a second click on the way there: cancel the queued transition
    if (this.screen === 'results') this.seal(); if (name === 'settings' || name === 'help' || (name === 'cars' && this.bigair)) this.cameFrom = this.screen; if (name === 'tracks' && this.mode === 'friend') this.track = Math.max(0, this.playable.indexOf(this.lobby.track)); if (name === 'tracks' && this.screen === 'cars' && this.free) { this.resume(); return; } if (name === 'tracks' && this.screen === 'cars' && this.bigair) { if (this.cameFrom === 'results') { paint(mapTheme(this.map)); this.begin(); } else this.resume(); return; } if (name === 'tracks' && this.screen === 'cars' && this.mode === 'explore') { this.stage.launch(); this.launchTimer = setTimeout(() => this.screen === 'cars' && this.sail(), calm ? 0 : 330); return; } if (name === 'tracks' && this.screen === 'cars' && this.mode === 'bigair') { this.stage.launch(); this.launchTimer = setTimeout(() => this.screen === 'cars' && this.launchBigAir(), calm ? 0 : 330); return; } if (name === 'tracks' && this.screen === 'cars') { this.stage.launch(); this.launchTimer = setTimeout(() => this.screen === 'cars' && this.show({ cup: 'cups', friend: 'friend' }[this.mode] || 'tracks'), calm ? 0 : 330); return; } this.show(name); }
  act(what) {
    const S = this.screen; if (what !== 'prev' && what !== 'next' && what !== 'random') this.chirp(what === 'back' ? 'back' : true);
    if (what === 'prev' || what === 'next') { const d = what === 'prev' ? -1 : 1; if (S === 'cars') this.choose(d); if (S === 'tracks') this.seek(d); if (S === 'cups') this.reach(d); if (S === 'layout') { this.layout.pick(d); this.chirp(); } }
    if (what === 'random') this.random();
    if (what === 'back') this.back();
    if (what === 'resume') this.resume();
    if (what === 'friend') this.lobby.open(); if (what === 'invite') this.lobby.invite(); if (what === 'bots') this.friend.set({ bots: !this.friend.room.bots }); if (what === 'duel') this.lobby.race(); if (what === 'roam') this.friend.roam(); if (what === 'meet' && this.race.pal?.stood) { this.race.beside(this.race.pal.stood); this.resume(); }
    if (what === 'solo') { this.mode = 'race'; this.show('cars'); }
    if (what === 'bigair') { this.mode = 'bigair'; this.show('cars'); }
    if (what === 'explore') { this.mode = 'explore'; this.show('cars'); }
    if (what === 'tour') { this.mode = 'cup'; this.shelf = CUPS.indexOf(current(this.progress)); this.show(this.progress.runs[CUPS[this.shelf].id] ? 'cups' : 'cars'); } // part-way through a cup? Straight back to it
    if (what === 'cup') this.enter();
    if (what === 'rivals' || what === 'laps') this.rule(what);
    if (what === 'wipe') this.clear();
    if (what === 'fresh') { const b = $('cup-fresh'); if (b.dataset.sure) this.enter(true); else { b.dataset.sure = 1; b.textContent = 'Lose this run?'; } }
    if (what === 'standings' && this.prizes.peek(CUPS[this.shelf])) return this.show('board');
    if (what === 'skip') return this.show('podium'); if (what === 'reel') return this.show('reel');
    if (what === 'again' && this.race.duel) return this.lobby.again();
    if (what === 'again' && (this.cup || S === 'board')) return this.onward();
    if (what === 'restart' || what === 'again') { paint(mapTheme(this.map)); this.begin(); }
    if (what === 'quit' || what === 'home') { if (S === 'results') this.seal(); if (this.cup) this.shelf = CUPS.indexOf(current(this.progress)); this.dress(); this.home(); }
    if (what === 'race' && this.mode === 'friend') { const { id } = this.playable[this.track]; if (this.free) this.lobby.want = id; else this.friend.set({ map: id }); return this.show('friend'); }
    if (what === 'race') { const m = this.playable[this.track]; sessionStorage.setItem('drift-mode', this.mode); if (m.id === this.map.id && !this.cup) this.begin(); else { localStorage.setItem('drift-flood', JSON.stringify(mapTheme(m))); $('loading-text').textContent = m.wait || 'Loading'; this.screen = 'loading'; document.body.dataset.screen = 'loading'; setTimeout(async () => { if (await this.pickMap(m.id) === false) { $('loading-text').textContent = 'There is no signal, and this track has not been played on this device yet.'; setTimeout(() => this.screen === 'loading' && this.show(S), 3200); } }, 260); } }
    if (what === 'reset') this.defaults();
    if (what === 'layout') this.show('layout'); if (what === 'keyboard') this.show('keyboard'); if (what === 'keys-reset') { resetKeys(); this.keyboard(); }
    if (what === 'hud-reset') this.layout.reset(); if (what === 'hud-fixed' || what === 'hud-pops') this.layout.tab(what === 'hud-pops');
    if (what === 'full') toggleFull();
    if (what === 'view') nextView();
  }
  // Off to explore the island. It is another page load, like another track
  sail() { localStorage.setItem('drift-flood', JSON.stringify(mapTheme({ id: 'explore' }))); $('loading-text').textContent = 'Unfolding the map'; this.screen = 'loading'; document.body.dataset.screen = 'loading'; setTimeout(async () => { if (await this.explore() === false) { $('loading-text').textContent = 'There is no signal, and the island has not been visited on this device yet.'; setTimeout(() => this.screen === 'loading' && this.show('cars'), 3200); } }, 260); }
  launchBigAir() { localStorage.setItem('drift-flood', JSON.stringify(mapTheme({ id: 'bigair' }))); $('loading-text').textContent = 'Shaping the ramps'; this.screen = 'loading'; document.body.dataset.screen = 'loading'; setTimeout(async () => { if (await this.goBigAir() === false) { $('loading-text').textContent = 'There is no signal, and Big air has not been played on this device yet.'; setTimeout(() => this.screen === 'loading' && this.show('cars'), 3200); } }, 260); }
  back() {
    const S = this.screen; if (S === 'cars' && this.free?.shopBoard?.open) { this.free.shopBoard.setOpen(false); return; } if (this.shop) { this.resume(); return; }
    if (this.bigair && S === 'cars') this.show(this.cameFrom === 'results' ? 'results' : 'paused'); else if (this.free && (S === 'cars' || S === 'atlas' || S === 'friend')) this.show('paused'); else if (this.mode === 'friend' && (S === 'cars' || S === 'tracks')) this.show('friend'); else if (S === 'friend') { this.mode = 'race'; this.dress(); this.home(); }
    else if (S === 'cars') { this.dress(); this.home(); } else if (S === 'tracks' || S === 'cups') this.show('cars'); else if (S === 'layout' || S === 'keyboard') this.show('settings'); else if (S === 'records') this.show('title'); else if (S === 'settings' || S === 'help') this.show(this.cameFrom || 'title'); else if (S === 'paused') this.resume(); else if (S === 'results') { this.seal(); this.dress(); this.home(); } else if (S === 'reel') this.show('podium'); else if (S === 'board' && !this.prizes.at.result) this.show('cups'); else if (S === 'board' || S === 'podium') this.act('home');
  }
  focus() { const el = this.screen && $(this.screen); if (!el || (document.body.classList.contains('touch') && !document.body.classList.contains('pad'))) { document.activeElement?.blur?.(); return; } (el.querySelector('.btn.main') || el.querySelector(['records', 'settings', 'keyboard'].includes(this.screen) ? '.round' : '.btn, input'))?.focus({ preventScroll: true }); }

  /* ---------- What each screen shows ---------- */
  dress() { // the menus take on the colours of your car
    const t = carTheme(this.style); paint(t); ['s1', 's2', 's3'].forEach((k, i) => document.documentElement.style.setProperty(`--c${i + 1}`, t[k])); $('title-car').src = this.pics[this.race.pick]; localStorage.setItem('drift-flood', JSON.stringify(t)); this.titleScene?.setStyle(this.race.pick, t);
  }
  fill(name) {
    if (name === 'friend') { paint(carTheme(this.style)); this.lobby.fill(); }
    if (name === 'paused') { const { race } = this, p = race.player, pals = race.duel && !race.duel.alone, both = this.free && race.pal.here; paint(carTheme(this.style)); $('paused').querySelector('h2').textContent = pals ? 'Still racing' : both ? 'Still riding' : 'Paused'; $('paused').querySelector('[data-do=restart]').hidden = !!race.duel || !!this.free; for (const b of $('paused').querySelectorAll('.free')) b.hidden = this.bigair ? b.dataset.go !== 'cars' : !this.free; const ba = !!this.bigair; for (const [what, a, b] of [['restart', 'Restart race', 'Restart run'], ['quit', 'Quit race', 'Quit']]) document.querySelector(`#paused [data-do=${what}]`).textContent = ba ? b : a;
      if (this.free) $('paused').querySelector('[data-do=quit]').textContent = 'Quit'; $('paused-info').textContent = both ? 'Your friend is still riding, so the island carries on.' : this.free ? `${$('lap').textContent}. ${race.made} of ${race.w.jumps.length} jumps made.` : ba ? `Big air. Jump ${Math.min(6, (race.jumpAt || 0) + 1)} of 6.${race.best ? ` Personal best ${race.best.best.toFixed(1)}/10.` : ''}` : pals ? 'Your friend is still riding, so the race carries on.' : `${this.cup ? `${this.cup.cup.name}, race ${this.cup.n + 1} of ${this.cup.cup.races.length}.${overall(this.progress.runs[this.cup.cup.id])} ` : ''}${ORD[race.order.indexOf(p)]} place, lap ${Math.min(race.laps, Math.max(1, p.lap + 1))} of ${race.laps}`; }
    if (name === 'title') { const c = CUPS.find((q) => this.progress.runs[q.id]), el = $('title-cup'); el.hidden = !c; el.previousElementSibling.textContent = c ? 'Continue cup' : 'Tournament'; if (c) el.textContent = `${c.name}, race ${this.progress.runs[c.id].length + 1} of ${c.races.length}`; }
    if (name === 'records') this.trophies();
    if (name === 'settings') { this.undo = null; this.switches(); requestAnimationFrame(() => this.more?.()); }
    if (name === 'keyboard') this.keyboard(); if (name === 'help') this.controls();
    if (name === 'cars') { this.car(); this.free?.shopBoard?.render(); } if (name === 'atlas') this.free.board.open((J) => { this.race.travel(J); this.resume(); }, () => this.resume());
    if (name === 'layout') this.layout.begin();
    if (name === 'tracks') this.map_();
    if (name === 'cups') this.cup_();
    if (name === 'board') { paint(cupTheme(this.prizes.at.cup)); this.prizes.fill(); } if (name === 'reel' || name === 'podium') { paint(nightTheme(this.prizes.at.cup)); this.prizes[name](); }
  }
  // The settings themselves live in settings.js; this draws clearly shaded sections split into two balanced columns for short wide screens.
  options() {
    const names = [...new Set(OPTIONS.map((o) => o.group))];
    const make = (g) => {
      const slug = g.toLowerCase().split(/\W+/)[0], s = document.createElement('section');
      s.className = 'opt-group'; s.dataset.group = slug; s.setAttribute('aria-label', g);
      const h = document.createElement('h3'); h.className = 'opt-head'; h.textContent = g; s.append(h);
      s.append(...OPTIONS.filter((o) => o.group === g && (o.key !== 'vibrate' || navigator.vibrate)).map((o) => this.option(o)));
      if (g === 'Graphics') {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn opt'; b.dataset.do = 'layout'; b.innerHTML = '<span>Customise HUD</span><output>Move, resize, fade</output>'; s.append(b);
        if (needsHomeScreen()) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'To play full screen on an iPhone, tap Share, then Add to Home Screen.'; s.append(p); }
        if (document.fullscreenEnabled) { const f = document.createElement('button'); f.type = 'button'; f.className = 'btn opt'; f.dataset.do = 'full'; f.setAttribute('role', 'switch'); f.innerHTML = '<span>Full screen <kbd>F</kbd></span><i></i>'; s.append(f); }
      }
      if (g === 'Driving & Sensitivity') { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn opt keyboard-only'; b.dataset.do = 'keyboard'; b.innerHTML = '<span>Change keys</span><output>Steer, go, brake, pickup</output>'; s.append(b); }
      return s;
    };
    const left = document.createElement('div'), right = document.createElement('div');
    left.className = 'opt-col'; right.className = 'opt-col';
    for (const g of names) (g === 'Graphics' || g === 'Sound' ? left : right).append(make(g));
    const list = $('options'); list.replaceChildren(left, right);
    // Shows there is more below, until you reach the end.
    const more = () => list.classList.toggle('more', list.scrollHeight - list.clientHeight - list.scrollTop > 6);
    this.more = more; list.addEventListener('scroll', more, { passive: true }); new ResizeObserver(more).observe(list);
  }
  /* Choosing keys: pick a row, then press the key you want for it */
  keyboard(say = 'Choose a row, then press the new key. The usual keys go on working too.') {
    this.asking = null; $('keys-say').textContent = say; $('keys-reset').disabled = !changed(); const at = [...$('key-rows').children].indexOf(document.activeElement);
    $('key-rows').replaceChildren(...JOBS.map((j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn opt'; b.innerHTML = `<span>${j.name}</span><kbd></kbd>`; b.lastChild.textContent = keyName(chosen[j.id]); b.onclick = () => this.ask(j, b); return b; })); $('key-rows').children[at]?.focus({ preventScroll: true }); this.hints();
  }
  ask(j, b) { this.keyboard(`Press the new key for "${j.name}". Esc to leave it as it is.`); const row = $('key-rows').children[JOBS.indexOf(j)]; void b; row.classList.add('waiting'); row.lastChild.textContent = '?'; row.focus({ preventScroll: true }); this.asking = j; }
  answer(e) { const k = keyOf(e), j = this.asking; if (k === 'Escape') return this.keyboard(); const no = bind(j.id, k); this.chirp(no ? 'back' : true); if (no) $('keys-say').textContent = no; else this.keyboard(`${keyName(k)} is now "${j.name}".`); }
  // Your keys, wherever the game mentions them
  hints() { for (const el of document.querySelectorAll('kbd[data-job]')) { const k = keyName(chosen[el.dataset.job]); el.textContent = k; el.classList.toggle('wide', k.length > 2); } }
  // How to play: everything the keyboard and a controller can do
  controls() {
    const key = (...ids) => ids.map((id) => `<kbd>${keyName(chosen[id])}</kbd>`).join(''), is = (...ks) => ks.map((k) => `<kbd>${k}</kbd>`).join(''), rows = [
      ['Steer', key('left', 'right'), 'Left stick'], ['Go', key('go'), 'A or right trigger'], ['Brake and reverse', key('brake'), 'B or left trigger'], ...(this.free ? [['Jump', key('use'), 'X or right bumper'], ['Set a spawn point', key('spawn'), 'Select'], ['Back to it, or a ramp', is('R'), 'Y'], ['Zoom the small map', `${is('+')} ${is('\u2212')}, or the wheel`, 'D-pad']] : this.bigair ? [['Jump', key('use'), 'X or right bumper']] : [['Use pickup', key('use'), 'X, Y or right bumper']]), ['Flips, in the air', `hold ${is('W')} or ${is('S')}, or the arrows if you ride with the letters`, 'Right stick'], ['Other tricks', `${is('A', 'D', 'W', 'S')} up to three times, and hold on`, 'Right stick'], ['Pro tricks', `hold ${is('Space')} + ${is('A', 'D', 'W', 'S')} up to three times`, 'Hold left trigger + right stick'], ['Look around', 'move or drag the mouse (click to lock)', ''], ['Camera view', key('view'), 'Left bumper'], ['Pause', is('Esc'), 'Start'], ...(this.free ? [] : [['Restart the race', `hold ${is('R')}`, '']]), ['Sound on or off', is('M'), ''], ['Full screen', is('F'), ''],
    ];
    $('controls-list').innerHTML = `<thead><tr><td></td><th scope="col">Keyboard</th><th scope="col">Controller</th></tr></thead><tbody>${rows.map(([what, k, pad]) => `<tr><th scope="row">${what}</th><td>${k}</td><td>${pad}</td></tr>`).join('')}</tbody>`;
  }
  option(o) {
    if (o.type === 'range') {
      const l = document.createElement('label'); l.className = 'btn opt'; l.innerHTML = `<span>${o.label}</span><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" data-key="${o.key}" style="--steps:${o.max - o.min}"><output></output>`;
      const i = l.querySelector('input'); i.oninput = () => { this.sound.start(); change(o.key, +i.value); }; i.onchange = () => this.chirp(); return l;
    }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn opt'; b.dataset.key = o.key; if (o.touchOnly) b.classList.add('touch-only');
    if (o.type === 'toggle') { b.setAttribute('role', 'switch'); b.innerHTML = `<span>${o.label}</span><i></i>`; b.onclick = () => { change(o.key, !settings[o.key]); this.chirp(); }; } else { b.innerHTML = `<span>${o.label}</span><output></output>`; b.onclick = () => this.nudge(b, 1); }
    return b;
  }
  // Left and right on a setting
  nudge(el, d) {
    if (el?.type === 'range' && !el.dataset.key) { el.value = +el.value + d * el.step; el.dispatchEvent(new Event('input')); this.chirp(); return true; } // Customise HUD
    const o = OPTIONS.find((q) => q.key === el?.dataset?.key); if (!o) return false;
    if (o.type === 'range') change(o.key, settings[o.key] + d * o.step); else if (o.type === 'toggle') change(o.key, d > 0); else { const n = o.choices.length, at = o.choices.findIndex(([id]) => id === settings[o.key]); change(o.key, o.choices[(at + d + n) % n][0]); }
    this.chirp(); return true;
  }
  // Puts every setting back to its default. Pressing again straight away undoes it.
  defaults() {
    const old = this.undo, now = { ...settings, muted: this.sound.muted }; this.bulk = true;
    if (old) { for (const o of OPTIONS) change(o.key, old[o.key]); if (old.muted !== this.sound.muted) this.sound.toggle(); } else reset();
    this.bulk = false; this.undo = old ? null : now; this.switches();
  }
  switches() {
    const back = $('reset-options'); back.textContent = this.undo ? 'Undo reset' : 'Reset to defaults';
    back.disabled = !this.undo && !this.sound.muted && OPTIONS.every((o) => settings[o.key] === o.start);
    $('paused-view').lastElementChild.textContent = viewName();
    for (const o of OPTIONS) {
      const el = document.querySelector(`#options [data-key=${o.key}]`), v = settings[o.key]; if (!el) continue;
      if (o.type === 'range') { const off = (o.key === 'volume' && (this.sound.muted || !v)) || (o.min === 0 && !v); el.value = v; el.style.setProperty('--at', (v - o.min) / (o.max - o.min)); el.setAttribute('aria-valuetext', off ? 'Off' : `${v} out of ${o.max}`); el.nextElementSibling.textContent = off ? 'Off' : `${v}/${o.max}`; }
      else if (o.type === 'toggle') el.setAttribute('aria-checked', v); else el.querySelector('output').textContent = o.choices.find(([id]) => id === v)[1];
    }
    document.querySelector('#options [data-do=full]')?.setAttribute('aria-checked', !!document.fullscreenElement);
    $('go-full').hidden = !document.fullscreenEnabled || !!document.fullscreenElement || !document.body.classList.contains('touch'); // phones: hides the browser's bars
  }
  car() {
    const S = this.style, t = carTheme(S); paint(t); $('car-name').textContent = S.name; $('cars').querySelector('h2').textContent = this.shop ? this.shop.name : 'Choose your bike';
    [...$('car-stats').children].forEach((d, i) => { const v = RATINGS[this.race.pick][STATS[i][0]]; d.querySelectorAll('i').forEach((q, k) => q.classList.toggle('on', k < v)); d.querySelector('.sr').textContent = `${v} out of 5`; });
    const at = LINEUP.indexOf(this.race.pick); [...$('car-row').children].forEach((b, i) => b.classList.toggle('on', i === at)); $('car-row').children[at]?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  choose(d) { if (!d || this.screen !== 'cars') return; this.pickCar(d); this.dress(); this.car(); this.look(); this.chirp(); }
  // Rolls the dice for a car or a track. Never the one already showing, and none comes up twice until all have been up.
  random() {
    const S = this.screen, car = S === 'cars', all = [...(car ? LINEUP : this.playable).keys()], at = car ? LINEUP.indexOf(this.race.pick) : this.track; if ((!car && S !== 'tracks') || all.length < 2) return;
    let bag = (this.bags[S] || []).filter((i) => i !== at); if (!bag.length) bag = all.filter((i) => i !== at);
    const [i] = bag.splice(Math.floor(Math.random() * bag.length), 1); this.bags[S] = bag; if (car) this.choose(i - at); else this.seek(i - at);
    if (!calm) $(S).querySelector('.dice svg').animate([{ transform: 'none' }, { transform: 'translateY(-45%) rotate(230deg) scale(1.12)', offset: 0.45 }, { transform: 'rotate(360deg)' }], { duration: 520, easing: 'cubic-bezier(.4, 0, .3, 1)' });
  }
  // Steps through the tracks, in the order they are shown
  seek(d) { const n = this.playable.length; if (n < 2) return; this.track = (this.track + d + n) % n; this.map_(); this.look(); this.chirp(); }
  pick(m) { const d = this.playable.indexOf(m) - this.track; if (d) this.seek(d); this.focus(); }
  // Jumps to Circuits, Dining or Games, for the shoulder buttons. Goes back to the track you last had there.
  group(id) { const L = this.playable.filter((m) => groupOf(m).id === id), m = this.left[id] || L[0]; if (m) this.pick(m); }
  // Up or down a row of pictures
  climb(d) {
    const all = this.cards, at = all.find((b) => b.classList.contains('on')); if (!at) return this.seek(d);
    const beyond = all.filter((b) => (b.offsetTop - at.offsetTop) * d > 4), row = beyond.length && Math[d > 0 ? 'min' : 'max'](...beyond.map((b) => b.offsetTop)), off = (b) => Math.abs(b.offsetLeft - at.offsetLeft);
    if (beyond.length) { const to = beyond.filter((b) => Math.abs(b.offsetTop - row) < 4).reduce((a, b) => (off(b) < off(a) ? b : a)); this.seek(all.indexOf(to) - all.indexOf(at)); } else this.seek(d > 0 ? all.length - all.indexOf(at) : -1 - all.indexOf(at));
  }
  get cards() { return [...$('track-cards').querySelectorAll('.pick')]; }
  // Every track on one page: its group's name with a picture for each track under it. Small groups share a line. style.css picks the wide or the short
  // way of laying them out, so both are worked out here: how many pictures across, how many rows of them, and how many lines of names.
  // Wide: as many across as makes the pictures biggest on an ordinary screen (big: how wide one comes out, from the sizes in style.css, in rem).
  deal() {
    const all = GROUPS.map((L) => [L, this.playable.filter((m) => groupOf(m) === L)]).filter(([, maps]) => maps.length), most = Math.max(...all.map(([, maps]) => maps.length)), box = $('track-cards').style;
    const count = (cols) => { let rows = 0, heads = 0, used = cols; for (const [, { length: n }] of all) { if (used + Math.min(n, cols) > cols) { heads++; rows += Math.ceil(n / cols); used = 0; } used += Math.min(n, cols); } return [rows, heads]; };
    const big = (cols) => { const [rows, heads] = count(cols); return Math.min((76 - (cols - 1) * 0.8) / cols, ((32.8 - heads * 1.6 - (rows + heads - 1) * 0.8) / rows) * 1.6); }, wide = [3, 4, 5, 6].reduce((a, b) => (big(b) > big(a) ? b : a));
    const ways = [['wide', wide], ['short', Math.max(3, Math.min(6, most))], ['tall', 2]]; for (const [way, cols] of ways) { const [rows, heads] = count(cols); box.setProperty(`--${way}-cols`, cols); box.setProperty(`--${way}-rows`, rows); box.setProperty(`--${way}-heads`, heads); }
    $('track-cards').replaceChildren(...all.map(([L, maps]) => { const g = document.createElement('div'), h = document.createElement('h3'); g.className = 'grade'; for (const [way, cols] of ways) g.style.setProperty(`--${way}-n`, Math.min(cols, maps.length)); g.setAttribute('role', 'group'); g.setAttribute('aria-label', L.name); h.textContent = L.name; g.append(h, ...maps.map((m) => this.card(m))); return g; }));
  }
  card(m) {
    const b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.className = 'pick'; b.tabIndex = -1; b.dataset.map = m.id; s.textContent = m.name; const tag = document.createElement('em');
    if (PICTURES[m.id]) { const im = new Image(); im.src = PICTURES[m.id]; im.alt = ''; im.draggable = false; b.append(im); } else { b.style.background = mapTheme(m).flood; b.innerHTML = this.art(m); }
    b.append(s, tag); b.onclick = () => this.pick(m); b.ondblclick = () => { this.pick(m); this.act('race'); }; return b;
  }
  // How you have done, in the corner of each picture: your best finish
  tags() {
    const S = loadPlaces();
    for (const b of this.cards) {
      const m = this.playable.find((q) => q.id === b.dataset.map), p = finishOf(S, m.id, rules.rivals), el = b.querySelector('em');
      el.textContent = p ? ORD[p - 1] : ''; el.classList.toggle('gold', p === 1);
    }
  }
  // Rivals and laps, on the way into a race
  rule(what) { if (this.screen !== 'tracks' || this.mode !== 'race') return; if (what === 'rivals') nextRivals(); else nextLaps(this.playable[this.track].data.laps); this.map_(); const el = $(`rule-${what}`).querySelector('span'); if (!calm) el.animate([{ transform: 'translateY(.5em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180 }); }
  map_() {
    const m = this.playable[this.track], t = mapTheme(m), R = loadRecords(m.best || m.id, parseFloat(localStorage.getItem(`drift-best-${m.best || m.id}`))), best = R.you.lap, L = groupOf(m); paint(t); this.left[L.id] = m;
    for (const b of this.cards) { const on = b.dataset.map === m.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest' }); }
    $('track-line').textContent = t.line; $('track-title').textContent = m.name; $('track-name').textContent = `${m.name}, ${L.name}`; $('track-art').innerHTML = this.art(m);
    this.tags(); const laps = lapsOn(m.data.laps); $('rule-rivals').lastElementChild.textContent = rivals().name; $('rule-laps').lastElementChild.textContent = laps; $('tracks').classList.toggle('solo', this.mode !== 'race');
    $('tracks').querySelector('.main').textContent = this.mode === 'friend' ? 'Choose' : 'Race';
    $('track-facts').textContent = `${Number.isFinite(best) ? `Your best lap is ${clock(best)}.` : 'No lap time yet, so any will do.'}${R.lap && R.lap.name !== 'You' ? ` Record ${clock(R.lap.t)}, ${R.lap.name}.` : R.lap ? ' That is the record.' : ''}`;
    if (hidden(m.data)) $('track-facts').textContent += ` Short cuts found: ${foundOn(m.data.id).length} of ${m.data.routes.length}.`;
  }
  // The track as a circuit diagram, drawn from the map itself. Short cuts are only hinted at.
  art(m) {
    const known = foundOn(m.data.id), veiled = hidden(m.data); if (m.art && m.artFound === known.length) return m.art; m.artFound = known.length;
    const T = buildTrack(m.data), line = (a, n, step) => { let d = ''; for (let k = 0; k < n; k += step) d += `${k ? 'L' : 'M'}${T.x[a + k].toFixed(1)} ${T.z[a + k].toFixed(1)}`; return d; };
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.n; i += 6) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    const main = `${line(0, T.n, 4)}Z`, sides = T.branches.filter((B) => !veiled || known.includes(B.id)).map((B) => line(B.start, B.len, 3)), S = Math.max(x1 - x0, z1 - z0), w = S * 0.03, p = w * 1.6, a = Math.atan2(T.tz[0], T.tx[0]) * 57.296;
    return (m.art = `<svg viewBox="${x0 - p} ${z0 - p} ${x1 - x0 + 2 * p} ${z1 - z0 + 2 * p}" style="--w:${w}px"><path class="road" pathLength="1" d="${main}" style="stroke-width:${w}"/>${sides.map((d) => `<path class="side-road" d="${d}"/>`).join('')}<g transform="translate(${T.x[0]} ${T.z[0]}) rotate(${a})"><path class="grid" d="M0 ${-w * 1.6}V${w * 1.6}" style="stroke-width:${w * 0.9}"/></g></svg>`);
  }

  /* ---------- Tournament ---------- */
  // How a cup stands, in a word or two, and whether it is still locked
  standing(c) { const S = this.progress, run = S.runs[c.id], best = S.best[c.id]; return [run ? `Race ${run.length + 1} of ${c.races.length}` : best ? ORD[best - 1] : isOpen(S, c.id) ? c.grade : 'Locked', !isOpen(S, c.id)]; }
  reach(d) { if (!d) return; const n = CUPS.length; this.shelf = (this.shelf + d + n) % n; this.cup_(); this.look(); this.chirp(); }
  cup_() {
    const c = CUPS[this.shelf], S = this.progress, open = isOpen(S, c.id), run = S.runs[c.id], best = S.best[c.id], n = run?.length || 0, before = CUPS[this.shelf - 1], fresh = $('cup-fresh'), go = $('cup-go'); paint(cupTheme(c));
    let say = this.shelf === CUPS.length - 1 ? 'Win this one and you have won the lot.' : `Finish in the top three overall to open the ${nextCup(c.id).name}.`;
    if (!open) say = `Finish in the top three of the ${before.name} to open this.`; else if (run) { const T = standings(run), k = T.findIndex((p) => p.id === 0); say = `Race ${n + 1} of ${c.races.length} is next. You are ${ORD[k]} with ${T[k].points} ${T[k].points === 1 ? 'point' : 'points'}.`; } else if (best === 1) say = 'You have won this cup.'; else if (best) say = `Your best finish is ${ORD[best - 1]}.${best > PASS ? ' The top three go through.' : ''}`;
    $('cup-line').textContent = `${c.grade}. ${c.line}`; $('cup-facts').textContent = say; $('cup-name').textContent = `${c.name}${open ? '' : ', locked'}`;
    $('cup-races').innerHTML = c.races.map((R, i) => { const m = this.playable.find((q) => q.id === R.map); return `<li class="${i < n ? 'done' : run && i === n ? 'next' : ''}">${m ? this.route(m, R) : ''}<b>${m?.name || ''}</b><span>${i < n ? ORD[run[i].indexOf(0)] : `${R.laps} laps`}</span></li>`; }).join('');
    this.photos ||= cupPictures(this.renderer, this.env, this.noise);
    [...$('cup-row').children].forEach((b, i) => { const q = CUPS[i], [word, shut] = this.standing(q); b.firstChild.src = this.photos[q.id]; b.lastChild.textContent = word; b.classList.toggle('on', i === this.shelf); b.classList.toggle('shut', shut); b.setAttribute('aria-label', `${q.name}, ${word}`); b.setAttribute('aria-pressed', i === this.shelf); });
    delete fresh.dataset.sure; fresh.textContent = 'Start again'; fresh.hidden = $('cup-board').hidden = !run; go.disabled = !open; go.textContent = !open ? 'Locked' : run ? 'Continue' : 'Start'; $('cups').classList.toggle('locked', !open);
    if (this.screen === 'cups' && document.body.dataset.screen === 'cups') this.focus();
  }
  // One race's way round its map, small, with an arrow for the direction.
  route(m, R) {
    const T = (this.shapes[m.id] ||= buildTrack(m.data, true)), { main } = order(T, R); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, d = '';
    for (let i = 0; i < T.total; i += 5) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    for (let k = 0; k < main.length; k += 6) d += `${k ? 'L' : 'M'}${T.x[main[k]].toFixed(0)} ${T.z[main[k]].toFixed(0)}`;
    const size = Math.max(x1 - x0, (z1 - z0) * 1.35), w = size * 0.042, p = w * 2.6, a = main[0], b = main[8], turn = Math.atan2(T.z[b] - T.z[a], T.x[b] - T.x[a]) * 57.296;
    return `<svg viewBox="${x0 - p} ${z0 - p} ${x1 - x0 + 2 * p} ${z1 - z0 + 2 * p}" aria-hidden="true"><path class="way" d="${d}Z" style="stroke-width:${w}"/><path class="arrow-head" transform="translate(${T.x[a]} ${T.z[a]}) rotate(${turn}) scale(${w * 1.35})" d="M-1.1 -1.75 2.3 0 -1.1 1.75Z"/></svg>`;
  }
  // Into the next race of the cup on show. Every race is on another map, so the page nearly always loads again.
  enter(fresh = false) {
    const c = CUPS[this.shelf], S = this.progress; if (!isOpen(S, c.id)) return; if (fresh) { delete S.runs[c.id]; save(S); drop(c.id); }
    const E = event(c.id, S.runs[c.id]?.length || 0), t = cupTheme(c), m = this.playable.find((q) => q.id === E.map); paint(t);
    if (this.cup && this.cup.cup === c && this.cup.n === E.n) return this.begin();
    localStorage.setItem('drift-flood', JSON.stringify(t)); $('loading-text').textContent = `${c.name}, race ${E.n + 1} of ${c.races.length}.${overall(S.runs[c.id])} ${m?.wait || 'Loading'}`; this.screen = 'loading'; document.body.dataset.screen = 'moving'; this.stage.set({ theme: t, text: '' });
    setTimeout(() => { document.body.dataset.screen = 'loading'; }, calm ? 0 : 420); setTimeout(() => this.pickCup(c.id), calm ? 60 : 720);
  }
  // Shows the loading screen, just before the page loads again
  wait(text) { this.dress(); $('loading-text').textContent = text; this.sweep('full', true); $('sweep').hidden = false; this.on = false; this.turn++; this.screen = 'loading'; document.body.dataset.screen = 'loading'; }
  // Counts the race towards the cup. The cars still out are played out first if there was no time for it.
  seal() {
    if (!this.cup || this.sealed) return; this.sealed = true; playOut(this.race, 1e5); this.live = 0; this.table(); this.held = 0;
    const { cup } = this.cup, order = this.race.order.map((c) => c.id), run = [...(this.progress.runs[cup.id] || []), order];
    this.result = finishRace(this.progress, cup.id, order); save(this.progress); this.prizes.sealed(cup, run, this.result); this.shelf = CUPS.indexOf(this.result.passed && nextCup(this.cup.cup.id) || this.cup.cup);
  }
  // The main button after a tournament race: result, leaderboard, then the next race or the prize giving
  onward() {
    const S = this.screen; if (S === 'results') { this.seal(); return this.show('board'); } const { result, done } = this.prizes.at; if (S === 'board' && result?.over && !done) return this.prizes.celebrate();
    if (result?.over && result.passed) this.show('cups'); else this.enter();
  }

  // Sets the showroom for the current screen. `fresh` means it has just been switched on, `stay` keeps what is on show.
  look(instant = false, fresh = false, stay = false) {
    if (!this.on) return;
    const w = innerWidth, h = innerHeight; if (!(w > 0 && h > 0)) return; const tall = w < h * 0.9, low = h < 480, S = this.screen; this.stage.resize(w, h, Math.min(devicePixelRatio, 2, Math.sqrt(3.2e6 / (w * h))));
    if (instant && !fresh && S !== 'results') { this.stage.view = this.view(S, tall, low); for (const q of this.stage.words) this.stage.write(q); return; }
    if (S === 'cars') this.stage.set({ theme: carTheme(this.style), text: this.style.name, style: this.race.pick, view: this.view(S, tall, low), instant: fresh, art: true });
    if (S === 'tracks') this.stage.set({ theme: mapTheme(this.playable[this.track]), text: '', view: this.view(S, tall, low), instant: fresh });
    if (S === 'cups') { const c = CUPS[this.shelf]; this.stage.set({ theme: cupTheme(c), text: c.name, cup: { id: c.id, locked: !isOpen(this.progress, c.id) }, view: this.view(S, tall, low), instant: fresh }); }
    if (S === 'results') this.stage.set({ ...this.board, view: this.view(S, tall, low), instant: instant || fresh, stay: stay || (instant && !fresh) });
    if (S === 'board' || S === 'reel' || S === 'podium') this.stage.set({ ...this.prizes.scene(S), view: this.view(S, tall, low), instant: fresh });
  }
  view(S, tall, low) {
    if (S === 'board' || S === 'reel' || S === 'podium') return this.prizes.view(S, tall, low);
    if (S === 'results') { // whatever space the heading, table and buttons leave
      const w = innerWidth, h = innerHeight, at = (q) => document.querySelector(`#results ${q}`).getBoundingClientRect(), table = at('table'), top = at('header').bottom / h, end = (tall ? table.top : at('nav').top) / h, wide = Math.max(0.05, tall ? 1 : table.left / w), room = Math.max(0.2, end - top);
      const beside = wide * w > room * h * 1.7, units = Math.max((this.board.cup ? 6.6 : 5.3) / (room * (beside ? 1 : 0.68)), 6.6 / ((w / h) * wide * (beside ? 0.56 : 0.8))), size = 6.6 / (units * (w / h)); // your place goes beside the car in a wide gap, above it otherwise
      return beside ? { x: wide * 0.69, tx: wide * 0.28, y: top + room * (this.board.cup ? 0.62 : 0.52), size, words: wide * 0.42, high: room * 0.8, base: top + room * 0.74 } : { x: wide / 2, y: top + room * (this.board.cup ? 0.74 : 0.69), size, words: wide * 0.8, high: room * 0.44, base: top + room * 0.49 };
    }
    if (S === 'cups') { // the cup stands in the space above the races
      const w = innerWidth, h = innerHeight, at = (q) => document.querySelector(`#cups ${q}`).getBoundingClientRect(), row = at('#cup-row').bottom / h, base = tall ? row + Math.min(0.16, (0.19 * w) / h) : low ? 0.425 : 0.48, top = tall ? base + 0.005 : low ? 0.03 : row + 0.02, end = at('footer').top / h, wide = tall ? 0.72 : low ? 0.36 : 0.5;
      const units = Math.max(5.9 / Math.max(0.05, end - top), 6.4 / ((w / h) * wide)), y = (top + end) / 2 + 1.05 / units, size = 6.6 / (units * (w / h));
      return { y, size, split: false, ...(tall ? { x: 0.5, high: 0.16, base } : low ? { x: 0.765, tx: 0.31, words: 0.44, high: 0.23, base } : { x: 0.5, high: 0.23, base: (top + end) / 2 + 0.075, gap: 0.31, words: 0.95 }) };
    }
    if (S === 'tracks') return { x: 0.5, y: 0.5, size: 0.5 }; // nothing on show but the colour: the pictures are the page's own
    if (low && !tall) return { x: 0.35, y: 0.56, size: 0.38, tx: 0.37, words: 0.58, high: 0.3, base: 0.4 }; // the stats go on the right
    return tall ? { x: 0.5, y: 0.385, size: 0.76, split: false, high: 0.13, base: 0.235 } : { x: 0.39, tx: 0.5, y: 0.515, size: 0.44, base: 0.385 };
  }

  /* ---------- Trophies and records ---------- */
  trophies() {
    const S = loadPlaces(), all = this.playable, won = all.filter((m) => topOf(S, m.id)?.place === 1).length, cups = CUPS.filter((c) => this.progress.best[c.id] === 1).length, ba = loadBigAir();
    if (CUPS_ON) { this.photos ||= cupPictures(this.renderer, this.env, this.noise); $('shelf').innerHTML = CUPS.map((c) => { const [word, shut] = this.standing(c), best = this.progress.best[c.id]; return `<li class="${best && best <= PASS ? '' : 'shut'}"><img src="${this.photos[c.id]}" alt=""><b>${c.name}</b><span>${best ? ORD[best - 1] : shut ? 'Locked' : word.startsWith('Race') ? word : 'Not won yet'}</span></li>`; }).join(''); }
    this.said = `Won: ${CUPS_ON ? `${cups} of ${CUPS.length} cups and ` : ''}${won} of ${all.length} tracks. Big air best: ${ba ? `${ba.best.toFixed(1)}/10` : 'not set'}.`; $('tally').textContent = this.said;
    $('time-rows').innerHTML = GROUPS.map((L) => `<tr class="grade"><th colspan="3" scope="rowgroup">${L.name}</th></tr>${all.filter((m) => groupOf(m) === L).map((m) => {
      const id = m.best || m.id, top = topOf(S, m.id), lap = loadRecords(id, parseFloat(localStorage.getItem(`drift-best-${id}`))).you.lap, gold = (on, text) => (on ? `<em class="gold">${text}</em>` : text);
      return `<tr><th scope="row">${m.name}</th><td>${top ? `${gold(top.place === 1, ORD[top.place - 1])}<small>${top.who.name}</small>` : '-'}</td><td>${Number.isFinite(lap) ? clock(lap) : '-'}</td></tr>`; }).join('')}`).join('');
    const w = $('wipe'); delete w.dataset.sure; w.textContent = 'Clear all progress'; w.disabled = !anything(); $('times').scrollTop = 0;
  }
  // The first press says what will go, the second does it.
  clear() {
    const w = $('wipe'); clearTimeout(this.calmed); if (w.dataset.sure) { w.disabled = true; w.textContent = 'Cleared'; setTimeout(() => this.wipe(), 350); return; }
    w.dataset.sure = 1; w.textContent = 'Press again to clear'; $('tally').textContent = 'This clears every place, lap time and ghost for good. Settings stay as they are.';
    this.calmed = setTimeout(() => { if (this.screen === 'records' && w.dataset.sure) { delete w.dataset.sure; w.textContent = 'Clear all progress'; $('tally').textContent = this.said; } }, 5000);
  }

  /* ---------- Results ---------- */
  finish(race, best, record) {
    if (race.bigair) return this.judged(race);
    $('judges').innerHTML = '';
    const pals = race.duel, p = race.player, at = race.order.indexOf(p); this.headline(race); const { bowled, animals, smashed, wrecked } = p, some = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    this.sealed = false; $('results').classList.remove('told');
    $('head-a').textContent = 'Time'; $('head-b').textContent = this.cup ? 'Points' : 'Best lap'; this.wire('result-main', !this.cup ? 'Race again' : 'Leaderboard', 'do', 'again'); $('result-main').disabled = false; this.third(!this.cup && (!pals || (!!this.friend.room?.host && !pals.alone)));
    this.track = Math.max(0, this.playable.findIndex((m) => m.id === this.map.id)); this.long = this.cup || pals ? 0 : oddLaps(this.map.data.laps); this.before = loadFor(this.course, this.long, this.wasBest); this.counts = !race.autopilot; if (this.counts && !this.cup && !pals) placed(this.map.id, rules.rivals, at + 1); this.settle();
    const did = [wrecked && `wrecked ${some(wrecked, 'rival', 'rivals')}`, bowled && `sent ${some(bowled, 'spectator', 'spectators')} flying`, animals && `launched ${some(animals, 'animal', 'animals')}`, smashed && `smashed ${some(smashed, 'thing', 'things')}`].filter(Boolean);
    $('result-crowd').textContent = did.length ? `You ${did.length > 1 ? `${did.slice(0, -1).join(', ')} and ${did.at(-1)}` : did[0]}.` : 'You left everything exactly as you found it.';
    this.score(race); this.live = 0.01; this.table(); this.curtain();
  }
  headline(race) {
    const pals = race.duel, at = race.order.indexOf(race.player), ahead = pals && at < race.order.indexOf(race.cars[1]); $('result-title').textContent = !pals || at === 0 ? verdict(at) : ahead ? 'You beat your friend' : 'Your friend beat you';
    this.board = { theme: carTheme(this.style), text: ORD[at], style: this.race.pick, party: at === 0 };
  }
  score(race) { if (!race.duel || !this.friend.room) return; const [a, b] = this.friend.room.score; $('result-crowd').textContent = `You ${a}, your friend ${b}.`; $('results').classList.add('told'); }
  // A close finish: your friend was first after all, but the news was still on its way
  recount(race) { this.headline(race); this.score(race); this.table(); if (this.screen === 'results') this.look(); }
  // Slow motion over the line, then the celebration, then the results
  curtain() {
    paint(carTheme(this.style)); this.pace = 0.35;
    clearTimeout(this.end); clearTimeout(this.slow); this.slow = setTimeout(() => { this.pace = 1; }, SLOW); this.end = setTimeout(() => { if (!this.screen) this.show('results'); }, PARTY);
  }
  // Changing track makes no sense in the middle of a cup
  third(on, text = 'Change track', kind = 'go', what = 'tracks') { $('result-other').hidden = !on; this.wire('result-other', text, kind, what); }
  wire(id, text, kind, what) { const b = $(id); b.textContent = text; delete b.dataset.go; delete b.dataset.do; b.dataset[kind] = what; }
  // End of a Big Air run: 3 judges' scorecards out of 10 and jump-by-jump breakdown.
  judged(race) {
    const V = race.verdict, S = race.saved;
    $('result-title').textContent = V.title;
    $('result-crowd').textContent = V.summary;
    $('judges').innerHTML = V.cards.map((j) =>
      `<div class="judge-card" style="--jcol:${j.color}"><div class="jhead"><span class="jrole">${j.role}</span><em class="jname">${j.name}</em></div><b>${j.score.toFixed(1)}<small>/10</small></b><p>${j.note}</p></div>`
    ).join('');
    $('results').classList.add('told');
    $('head-a').textContent = 'Air';
    $('head-b').textContent = 'Tricks';
    this.rows = '';
    $('result-rows').innerHTML = V.jumps.map((j) =>
      `<tr class="${j.perfect && !j.fell ? 'me' : ''}"><td>${j.index + 1}</td><th scope="row">${j.name}<span class="ba-tag${j.huge ? ' huge' : ''}">${j.huge ? 'Huge' : 'Med'}</span></th><td>${j.dist ? `${j.dist} m` : '-'}</td><td>${j.label}</td></tr>`
    ).join('');
    const best = S?.best ?? V.total, beat = !!S?.beat;
    $('result-records').innerHTML = `<tr><td></td><th scope="row">Final score</th><td></td><td>${V.total.toFixed(1)} / 10</td></tr><tr><td></td><th scope="row">${beat ? 'New personal best' : 'Personal best'}</th><td></td><td><span class="${beat ? 'new' : ''}">${best.toFixed(1)} / 10</span></td></tr>`;
    this.wire('result-main', 'Run again', 'do', 'again');
    $('result-main').disabled = false;
    this.third(false);
    this.board = { theme: carTheme(this.style), text: `${V.total.toFixed(1)}/10`, style: this.race.pick, party: V.total >= 7 };
    this.live = 0; this.sealed = true; this.curtain();
  }
  // Compares with the records from before this race. Runs again once every car is home.
  settle() {
    const { race, before } = this, now = beat(before, this.counts ? race.cars.filter((c) => c.finished) : []); if (this.counts) saveFor(this.course, this.long, now);
    const clean = (t) => (Number.isFinite(t) ? clock(t) : '-'), cell = (t, fresh, name) => `<td><span class="${fresh ? 'new' : ''}">${clean(t)}</span>${name ? `<small>${name}</small>` : ''}</td>`;
    const KEYS = ['race', 'lap'], fresh = (k) => !!now[k] && now[k].t !== before[k]?.t, better = (k) => now.you[k] < before.you[k], mine = KEYS.every((k) => now[k]?.name === 'You');
    const course = `<tr><td></td><th scope="row">${KEYS.some(fresh) ? 'New course record' : mine ? 'Your course record' : 'Course record'}</th>${KEYS.map((k) => cell(now[k]?.t, fresh(k), mine ? '' : now[k]?.name)).join('')}</tr>`;
    // Holding both records makes them your bests too, so one row says it all. In a tournament only points count.
    $('result-records').innerHTML = this.cup ? '' : mine ? course : `${course}<tr><td></td><th scope="row">${KEYS.some(better) ? 'New personal best' : 'Your best'}</th>${KEYS.map((k) => cell(now.you[k], better(k))).join('')}</tr>`;
  }
  // The rest of the race is played out behind this screen (see records.js), so times arrive quickly.
  table() {
    const { race } = this, quick = Math.min(...race.cars.map((c) => c.bestLap));
    const rows = race.order.map((c, i) => `<tr class="${c.id ? '' : 'me'} ${c.finished ? '' : 'out'}" data-id="${c.id}"><td>${i + 1}</td><th scope="row">${c.name}</th><td>${c.finished ? clock(c.finished) : 'racing'}</td>${this.cup ? `<td class="sum">${c.finished ? `+${POINTS[i]}` : ''}</td>` : `<td class="lap ${c.bestLap === quick ? 'quick' : ''}">${Number.isFinite(c.bestLap) ? clock(c.bestLap) : ''}</td>`}</tr>`).join('');
    if (rows !== this.rows) $('result-rows').innerHTML = this.rows = rows; this.lobby.results();
  }

  /* ---------- Input ---------- */
  // big: true for a choice, 'back' for going back, nothing for moving about
  chirp(big) {
    if (this.sound.ui) return this.sound.ui(big === 'back' ? 'back' : big ? 'select' : 'move');
    if (big === true) { this.sound.tone(660, 0.18, 0.07); this.sound.tone(990, 0.3, 0.07, 0.06); } else this.sound.tone(784, 0.14, 0.05); }
  key(e) {
    document.body.classList.remove('pad'); if (this.asking && this.screen === 'keyboard') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.answer(e); return; }
    if (e.target.id === 'join-code' && !['ArrowUp', 'ArrowDown', 'Escape'].includes(e.key)) { e.stopPropagation(); return; } // typing a code
    if (!this.screen || this.screen === 'loading' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', p: 'pause' }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!k) return; e.preventDefault(); e.stopPropagation(); this.sound.start(); if (!(e.repeat && (k === 'ok' || k === 'back' || k === 'pause'))) this.press(k);
  }
  press(k) {
    const S = this.screen; if (document.body.dataset.screen === 'moving' && k !== 'back') return;
    if (k === 'pause') { if (S === 'paused') this.resume(); return; }
    if (k === 'back') { this.chirp('back'); this.back(); return; }
    if (k === 'ok') { const f = document.activeElement; if (f?.matches?.('input')) return; const root = S === 'cars' && this.free?.shopBoard?.open ? this.free.shopBoard.drawer : $(S); const b = f?.closest?.('button') && root.contains(f) ? f.closest('button') : root.querySelector('.btn.main:not(:disabled), button:not(:disabled)'); b?.click(); return; }
    if (k === 'random') return this.act('random'); if (k === 'rivals' || k === 'laps') return S === 'tracks' ? this.act(k) : undefined;
    if (S === 'records' && (k === 'up' || k === 'down')) return $('times').scrollBy({ top: (k === 'up' ? -1 : 1) * $('times').clientHeight * 0.4, behavior: calm ? 'auto' : 'smooth' });
    if (k === 'less' || k === 'more') { if (S === 'tracks') { const at = GROUPS.indexOf(groupOf(this.playable[this.track])) + (k === 'less' ? -1 : 1); if (GROUPS[at]) this.group(GROUPS[at].id); } return; }
    if (S === 'tracks' && (k === 'up' || k === 'down')) return this.climb(k === 'up' ? -1 : 1);
    if (S === 'cars' && this.free?.shopBoard?.open && k !== 'back') { const list = [...this.free.shopBoard.drawer.querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetParent), i = list.indexOf(document.activeElement), n = list[(i + (k === 'up' || k === 'left' ? -1 : 1) + list.length) % list.length]; if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); this.chirp(); } return; }
    if ((S === 'cars' || S === 'tracks' || S === 'cups') && (k === 'left' || k === 'right')) return this.act(k === 'left' ? 'prev' : 'next');
    if (S === 'atlas' && (k === 'left' || k === 'right')) return this.free.board.step(k === 'left' ? -1 : 1);
    if ((k === 'left' || k === 'right') && this.nudge(document.activeElement, k === 'left' ? -1 : 1)) return;
    const list = [...$(S).querySelectorAll('button:not([tabindex="-1"]):not(:disabled), input')].filter((b) => b.offsetParent), i = list.indexOf(document.activeElement), n = list[(i + (k === 'up' || k === 'left' ? -1 : 1) + list.length) % list.length];
    if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); this.chirp(); }
  }
  gamepad() {
    const g = [...(navigator.getGamepads?.() || [])].find(Boolean), was = this.pads; if (!g) return;
    const b = (i) => (g.buttons[i]?.value || 0) > 0.5, now = { left: b(14) || g.axes[0] < -0.6, right: b(15) || g.axes[0] > 0.6, up: b(12) || g.axes[1] < -0.6, down: b(13) || g.axes[1] > 0.6, ok: b(0), back: b(1), pause: b(9), random: b(3), less: b(4), more: b(5), rivals: b(2), laps: b(7) }; this.pads = now;
    for (const k in now) if (now[k] && !was[k]) { document.body.classList.add('pad'); if (this.screen) this.press(k); else if (k === 'pause') this.stop(); }
  }
  update(dt) {
    this.gamepad(); if (this.on) this.stage.update(dt);
    if (this.live) { this.live += dt; if (this.live > 0.25) { this.live = this.race.cars.every((c) => c.finished) ? 0 : 0.01; this.table(); if (!this.live) { this.settle(); this.seal(); } } }
    this.prizes.update(dt); if (this.cup && this.sealed && this.screen === 'results' && document.body.dataset.screen === 'results' && (this.held += dt) > READ) this.show('board');
  }
  render() { this.stage.render(); }
  renderTitle() { if (!this.titleScene) { this.titleScene = new TitleScene(this.renderer, this.env); this.titleScene.setStyle(this.race.pick, carTheme(this.style)); } this.titleScene.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio || 1)); this.titleScene.render(); }
}
