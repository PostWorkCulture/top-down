import { LASTS } from './store.js'; // first of all: nothing after this has to worry about where things are kept
import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Room } from './room.js';
import { MAPS, inOrder } from './maps/index.js';
import { buildTrack } from './track.js';
import { DRIVERS, FIELD, PACE, Race, setHelp } from './sim.js';
import { makeNoiseTexture, noiseData } from './noise.js';
import { Fleet, STYLES, portraits, prepare } from './car.js';
import { LITE } from './cars/kit.js';
import { LINEUP } from './shape.js';
import { floorAt } from './tricks.js';
import { Ready } from './ready.js';
import { Awake, again, offline } from './phone.js';
import { kept, keep, shelf } from './kept.js';
import { Wake } from './wake.js';
import { Particles, Skids, carEffects, earth } from './fx.js';
import { Hints, hinted, paintTrail } from './hints.js';
import { moundMesh } from './mounds.js';
import { DropShadows } from './drop-shadow.js';
import { startFull, keepFull, toggleFull } from './fullscreen.js';
import { calm } from './calm.js';
import { PlayView } from './play-view.js';
import { ThingsView } from './things-view.js';
import { VeilView } from './veil-view.js';
import { find } from './veil.js';
import { WorldPass } from './world-pass.js';
import { Lens } from './lens.js';
import { FinalPass, Halo } from './final.js';
import { Detail, DOTS, MOST } from './detail.js';
import { ownLight, halo } from './light.js';
import { Soft, RANGE } from './soft.js';
import { flakes } from './flake.js';
import { Dust } from './dust.js';
import { Split, coarse, orderly } from './split.js';
import { Controls } from './controls.js';
import { Sound } from './audio.js';
import { Score } from './score.js';
import { Hud } from './hud.js';
import { Callouts } from './callouts-view.js';
import { Menus } from './ui/menus.js';
import { Layout } from './ui/layout.js';
import { settings, change, onChange } from './settings.js';
import { isBehind, lead, nextView, setViewMode, tug, wanted } from './view.js';
import { BASE, over, past } from './gaze.js';
import { Trail, TRAIL } from './explore/trail.js';
import { Sky } from './sky.js';
import { loadRecords, playOut } from './records.js';
import { rivals, lapsOn, RIVALS } from './rules.js';
import { Friend } from './friend.js';
import { Duel } from './duel.js';
import { setSeed } from './luck.js';
import { clearAll, forget, restretch, unbeaten } from './progress.js';
import { drop as dropFilm } from './reel.js';
import { layout } from './layouts.js';
import { layoutView } from './layouts-view.js';
import { ON as CUPS_ON, load as loadCups, taking, arrived, overall, go as takeCup } from './tournament.js';
import { Breaks } from './breaks.js';
import { Trial, GOES } from './trial.js';
import { GhostView } from './ghost-view.js';
import { EXPLORE, asked } from './explore/index.js';
import { BIGAIR, askedBigAir } from './bigair/index.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search); startFull();
const touch = matchMedia('(pointer: coarse)').matches;
const tier = params.get('q') || (touch ? 'low' : 'high');
const QUALITY = {
  high: { grassStep: 0.92, grassScale: 1.0, blades: 7, trees: 11000, shadow: 2048, particles: 1900, cell: 1.8, noise: 512, crowd: 1 },
  low: { grassStep: 1.7, grassScale: 1.25, blades: 6, trees: 6000, shadow: 1024, particles: 800, cell: 2.8, noise: 256, crowd: 0.6 },
}[tier];
if (!touch) coarse(); // before anything is built: scenery in fewer, bigger pieces (split.js)

// A race against a friend: from an invite in the address bar, or the one this tab was already in. They start looking for each other while the track loads.
const friend = new Friend({ maps: [...MAPS.filter((m) => m.data).map((m) => m.id), EXPLORE.id], cars: STYLES.length });
if (params.has('join')) { friend.join(params.get('join'), params.get('map')); history.replaceState(null, '', location.pathname); }

// The map to race on: from the address bar, else the one picked last time.
// A tournament race says which map it needs, and lays the track out its own way.
const playable = MAPS.filter((m) => m.data); forget(playable); restretch(); const onMenu = inOrder(playable), exploring = friend.room ? friend.room.map === EXPLORE.id : asked(), bigairing = !friend.room && !exploring && askedBigAir(), cup = CUPS_ON && !friend.room && !exploring && !bigairing ? taking(loadCups()) : null, CUP = playable.some((m) => m.id === cup?.map) ? cup : null;
setViewMode(exploring || bigairing);
const MAP = (exploring && EXPLORE) || (bigairing && BIGAIR) || playable.find((m) => m.id === (CUP?.map || friend.room?.map || params.get('map'))) || onMenu.find((m) => m.id === localStorage.getItem('drift-map')) || onMenu[0], COURSE = `${MAP.best || MAP.id}${CUP?.record || ''}`; // COURSE: what records are kept under
const savedBike = () => { const n = parseInt(localStorage.getItem('drift-car'), 10), k = n >= 12 && n < 22 ? n - 12 : n; return LINEUP.includes(k) ? k : LINEUP[0]; };
friend.car = savedBike();
friend.map = MAP.id; friend.connect(); addEventListener('pagehide', () => friend.away());
$('loading-text').textContent = friend.room ? friend.room.go && !exploring ? 'Getting the track ready for you both' : `${friend.room.host ? '' : 'Joining your friend. '}${MAP.wait}` : CUP ? `${CUP.cup.name}, race ${CUP.n + 1} of ${CUP.cup.races.length}.${overall(loadCups().runs[CUP.cup.id])} ${MAP.wait}` : MAP.wait;


const buzz = (ms) => { if (settings.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); };
const next = () => new Promise((r) => setTimeout(r));

// The bar under the words while a track gets ready. It only ever goes forward.
let far = 0; const along = (share) => { if (share > far) $('loading-bar').style.setProperty('--at', (far = share).toFixed(3)); };

async function boot() {
  const pictures = kept(`bikes${LITE ? '-lite' : ''}`), grain = kept(`noise${QUALITY.noise}`), ground = kept(`ground-${MAP.id}-${tier}`); along(0.04);
  await Promise.all(['italic 700 40px "Roboto Condensed"', '40px "Rubik Dirt"', '40px "Rubik Solid"', '500 20px "Roboto Condensed"'].map((f) => document.fonts.load(f))).catch(() => {});
  // base: the track the scenery is built from. T: the way round it in this race, nearly always the same thing.
  const map = MAP.data, base = buildTrack(map), T = CUP ? layout(base, CUP.spec) : base, { look: L0, build } = await MAP.scene();
  if (T.spec?.reverse) base.marks = base.marks.filter((m) => m.kind !== 'arrow'); // these would point the wrong way
  document.body.style.background = `#${L0.background.toString(16).padStart(6, '0')}`;
  along(0.1); await next();
  const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV || params.has('check'); // asking whether each shader was built well makes the page wait for it
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = L0.exposure ?? 1; // one measured exposure for each track: see light.js
  renderer.shadowMap.autoUpdate = false;
  // How much is drawn: which effects are on and how many pixels. detail.js decides; apply() further down does it.
  // Ultra remembers, for each track, how much bigger than the screen it could draw and still be on time. A phone remembers where it ended.
  const sharp = (() => { try { return JSON.parse(localStorage.getItem('drift-sharp')) || {}; } catch { return {}; } })();
  const detail = new Detail({ touch, mode: params.has('level') ? +params.get('level') : settings.graphics, kept: sharp[MAP.id] || 0 }); let dpr = 1, E = detail.effects;

  const scene = new THREE.Scene(); scene.background = new THREE.Color(L0.background);
  const room = new Room(renderer); scene.environment = room.studio(); scene.environmentIntensity = L0.env; renderer.info.autoReset = false; // the plain studio, which all but the cars take their soft light from
  ownLight(); // the rules for glow (light.js) start here: after the room that things reflect, whose lamps are far brighter than anything on a track
  const camera = new THREE.PerspectiveCamera(35, 1, 8, 420);
  const sunDir = new THREE.Vector3(...L0.sunDir).normalize();
  const uniforms = { uTime: { value: 0 }, uSun: { value: sunDir }, uWake: { value: null }, uWakeBox: { value: new THREE.Vector4() } };
  const hemi = new THREE.HemisphereLight(...L0.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(...L0.sun);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); // apply() sets how fine
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2;
  const soft = new Soft(renderer, sun); // shadows sharp where things touch and softer further off (soft.js); apply() turns it on
  const sunX = new THREE.Vector3(0, 1, 0).cross(sunDir).normalize(), sunY = sunDir.clone().cross(sunX); // the two directions the sun's shadow map runs in
  scene.add(sun, sun.target);

  along(0.2); await next();
  let dots = await grain; if (!dots) { dots = noiseData(QUALITY.noise); keep(`noise${QUALITY.noise}`, dots); } const noise = makeNoiseTexture(QUALITY.noise, dots);
  along(0.25); await next();
  shelf.ground = await ground; const land = await build({ T: base, map, noise, uniforms, quality: QUALITY, touch, renderer, along }), free = !!land.free, bigair = !!land.bigair; // free: open island (explore/), bigair: 6-jump judged course (bigair/)
  const sky = new Sky(MAP.id, L0, { noise, uTime: uniforms.uTime, sun: sunDir }); if (sky.mesh) scene.add(sky.mesh);
  scene.add(...land.parts); const ready = new Ready(renderer, camera); ready.scene(scene); // the graphics driver starts on the shaders while the rest is put together
  along(0.4); await next();
  const race = land.race || new Race(T, { autopilot: true, field: CUP ? DRIVERS.length : FIELD, crowd: QUALITY.crowd, laps: CUP?.laps, level: CUP?.level }), { play } = race;
  play.settle(land.height, land.stand); const dressing = land.dress(play); scene.add(...dressing);

  race.count = 0;
  race.pick = savedBike();
  const mix = () => { race.turn = CUP ? CUP.cup.id.charCodeAt(0) & 7 : Math.floor(Math.random() * 4096); }; mix(); race.dress(); // who turns up and which cars they bring: new every race, but the same all through a cup
  const fleet = Object.assign(new Fleet(race.all, scene.environment), { floor: land.under || ((c, x, z) => floorAt(T, c, x, z)) }), below = new DropShadows(T, race.all.length); if (land.below) below.below = land.below; if (land.far) camera.far = land.far; scene.add(fleet.root, below.root); along(0.45); await next();
  const wake = new Wake(renderer, noise, uniforms, race.all); scene.add(wake.spray);
  wake.pool = land.pool || null; earth(map.earth); const fx = new Particles(QUALITY.particles, noise), skids = new Skids(tier === 'low' ? 2500 : 6000);
  const playView = new PlayView(play, uniforms, noise, land.models); scene.add(playView.root);
  const things = new ThingsView(play, uniforms, land, land.models, fx); scene.add(things.root);
  const veils = new VeilView(play, { noise, fx, height: land.height }); scene.add(veils.root);
  scene.add(fx.mesh, skids.mesh, layoutView(T, uniforms).root);
  const hints = hinted(CUP) ? new Hints(T, uniforms.uTime) : null; if (hints) scene.add(hints.mesh); // the way across open ground, in the gentler races
  { const trail = paintTrail(T, noise), mounds = moundMesh(T, land.models.mat, noise); if (trail) scene.add(trail); if (mounds) scene.add(mounds); }
  const sound = new Sound(), score = new Score(sound), hud = new Hud(T, race.cars), trial = new Trial(T, MAP.best || MAP.id), ghost = (hud.ghost = new GhostView(scene, scene.environment));
  const duel = new Duel(race, { send: (m) => friend.send(m), fast: (b) => friend.fast(b) }), live = () => !!race.duel && !duel.alone; // live: sharing a race with a friend who is still there

  along(0.5); await next();

  /* ---------- Post-processing ---------- */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
  const dust = new Dust(renderer, L0, T, MAP.id, { noise, uTime: uniforms.uTime, sun: sunDir }); // dust in window light (dust.js): only where a room has windows
  const world = new WorldPass(scene, camera, { sky, samples: 4, noise, uTime: uniforms.uTime, sun: sunDir, shade: L0.shade, head: L0.head, extra: { ...L0.uniforms, ...calm(T) }, dry: T.dry, dust });
  composer.addPass(world);
  const lens = new Lens(camera, world.rt.depthTexture), bloom = new Halo(new THREE.Vector2(256, 256), 0.24, 0.45, 1.35); halo(bloom); composer.addPass(bloom); // the halo is a picture of its own
  const final = new FinalPass(lens, bloom); composer.addPass(final); // which the last step adds, with the lens, the film look and the colour. Without a lens or a halo, world finishes the picture itself

  // The picture is drawn with as many pixels as detail.js says and stretched or shrunk to fit: fewer than the screen
  // has when frames run slow, more on Ultra.
  let drawn = 0;
  function resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), own = Math.min(MOST, w * h * (touch ? Math.min(devicePixelRatio, DOTS) : devicePixelRatio) ** 2);
    detail.screen(own, w * h); final.uniforms.uSharp.value = detail.pixels < own * 0.98 ? 0.4 : 0; dpr = Math.sqrt(detail.pixels / (w * h)); flakes.scale = dust.scale = Math.sqrt(detail.pixels / own); // paint sparkle and dust keep their size on screen (flake.js, dust.js)
    if (drawn !== (drawn = `${w} ${h} ${dpr}`)) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(renderer.domElement.width, renderer.domElement.height); } // exactly as many dots as the screen's picture has: half a dot more and every step would blur it
    camera.aspect = w / h; camera.updateProjectionMatrix();
    fx.uScale.value = (h * dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  let grass = 0;
  function apply() {
    E = detail.effects; world.ao = E.ao; world.mirror = !!E.mirror; soft.on = !!E.soft; flakes.on = !!E.flake; dust.on = !!E.dust; bloom.enabled = E.bloom; world.samples = E.samples; lens.by = settings.blur / 10; lens.enabled = E.lens && settings.blur > 0; dust.blur = lens.enabled ? lens.by : 0; final.enabled = lens.enabled || bloom.enabled; resize();
    const fine = Math.min(renderer.capabilities.maxTextureSize, QUALITY.shadow * (E.fine ? 2 : 1)); if (sun.shadow.mapSize.x !== fine) { sun.shadow.mapSize.set(fine, fine); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.shadowMap.needsUpdate = true; }
    if (grass !== E.grass) { grass = E.grass; scene.traverse((o) => { if (o.userData.grass) o.count = Math.max(1, Math.ceil(o.userData.grass * grass)); }); }
  }
  const setLevel = (n) => { detail.set(n); apply(); }; // for testing: one tier, held still
  addEventListener('resize', resize); apply();

  /* ---------- Input ---------- */
  let state = 'menu', paused = false, ui = null, told = null, spent = false; // ui: the menus, once they are made. spent: the graphics are gone for good. told: against a friend, who we said was ahead, until their finish is here too
  const controls = new Controls({
    touch: touch || params.has('touch'), wake: () => sound.start(),
    press(k) {
      if (free && k.startsWith('restart')) { if (k === 'restart?' && state === 'race' && !paused) race.again(); return; }
      if (k === 'closer' || k === 'further') { if (free && state === 'race' && !paused) land.board?.zoom(k === 'closer' ? 1 : -1); return; }
      if (k === 'spawn') { if (free && state === 'race' && !paused) race.plant(); return; }
      if (k === 'restart?' && state === 'race' && !paused && !live()) hud.note('Hold R to restart');
      if (k === 'restart' && state === 'race' && !paused && !live()) begin();
      if (k === 'pause' && state === 'race') setPaused(!paused);
      if (k === 'mute') { hud.note(sound.toggle() ? 'Sound off' : 'Sound on'); ui?.switches(); }
      if (k === 'fps') change('fps', !settings.fps);
      if (k === 'view' && state === 'race' && !paused) hud.note(`${nextView()} view`);
    },
  });

  /* ---------- Flow ---------- */
  const bestKey = `drift-best-${COURSE}`;
  let side = -1, best = loadRecords(COURSE, parseFloat(localStorage.getItem(bestKey))).you.lap, startBest = best, record = false, lastCount = 9, shake = 0, doneAt = 0;
  const focus = new THREE.Vector3(), look = new THREE.Vector3(), calls = new Callouts({ race, sound, focus }); lens.focus = dust.focus = focus; lens.car = race.player;
  if (land.finish) land.finish.heard = (what, at) => { if (state !== 'menu' && !ui?.covers) sound.party(what, (at.x - focus.x) / 40); }; // not behind the title, where the computer races on and on, nor behind the results, where a race against a friend does
  function setState(s) { state = s; document.body.dataset.state = s; if (friend.room) friend.say(); } // they need to know whether you are still racing
  if (free) land.garage = (G) => { if (state === 'race' && !paused) setPaused(true, G); };
  // shop: the garage you have stopped at (explore/garage-view.js), where you go straight to the bikes. You leave it facing the road
  function setPaused(p, shop = null) {
    if (!p && ui.shop) race.put(ui.shop.px, ui.shop.pz, Math.PI / 2, 0); ui.shop = shop; if (shop) document.body.dataset.garage = shop.id; else delete document.body.dataset.garage; if (free) { land.shopBoard?.setOpen(false); if (p) land.shopBoard?.render(); } paused = p; controls.gaze.id = null; if (p) controls.release(); document.body.classList.toggle('paused', p); ui.show(shop ? 'cars' : p ? 'paused' : null); if (p) sound.update(race, false, focus, 0, 0); }
  // A time trial takes everybody else off the track, and a race against a friend (G, see friend.js) all but a few.
  function alone(on, G = null) {
    race.alone(on); race.duel = G ? duel : null; if (G) duel.begin(G, friend.room.host); setSeed(G ? G.seed : 0); race.crew(G ? duel.size : on ? 1 : race.all.length); race.trial = on ? trial : null; trial.reset(); if (on && !trial.best) unbeaten(MAP.id); ghost.hide(); document.body.classList.toggle('trial', on); race.reset();
    for (const c of race.all) { if (!free) c.gone = !race.cars.includes(c); if (c.gone) fleet.update(c.id, c, 0); } // not in this race: not drawn. On the island they come and go as they please
  }
  function begin(G = null) {
    sound.start(); paused = false; document.body.classList.remove('paused'); race.autopilot = params.has('auto'); mix(); if (G) race.rules(G.laps, RIVALS.find((r) => r.id === G.level).level); else if (!CUP) race.rules(ui.mode === 'race' ? lapsOn(map.laps) : map.laps, ui.mode === 'race' ? rivals().level : {}); alone(false, G); if (bigair) { race.reset(); land.board?.reset(); } if (G) { ui.mode = 'friend'; green = G.at; race.count = 0.6 + (green - friend.now()) / 1000; } breaks.reset(); skids.clear(); wake.clear(); record = false; lastCount = 9; side = -1; startBest = best; ui.live = 0;
    setState('race'); document.activeElement?.blur?.(); ui.layout.apply();
    told = null; snapCamera(); hud.start(race); calls.reset(); ui.show(null); if (CUP) ui.prizes.roll(touch); detail.rest();
  }
  // The graphics were taken away: phones do this to a game left in the background, or when memory runs short. Everything
  // on the card is gone, so the track is loaded again, which is quick the second time, and a race starts over.
  $('view').addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); const racing = state === 'race', back = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', back); if (!again()) { const say = 'This device keeps running out of graphics memory. Close some other apps or tabs, then load the page again.'; spent = true; if (ui) ui.wait(say); else $('loading-text').textContent = say; return; } if (racing && !live()) sessionStorage.setItem('drift-go', MAP.id); keepFull(); location.reload(); };
    if (!document.hidden && touch && detail.mode === 'auto') { sharp[MAP.id] = `${Math.min(4, detail.tier + 1)} 0.3 1`; try { localStorage.setItem('drift-sharp', JSON.stringify(sharp)); } catch { /* private browsing */ } } // while you were playing: it was too much for this phone, so it starts lighter
    document.addEventListener('visibilitychange', back); setTimeout(back, 300);
  });
  const awake = new Awake(() => state === 'race' && !paused); // the screen does not dim in a race, even if you only steer
  // Back to the title, with the computer driving
  function home() {
    if (free || bigair) { friend.leave(); keepFull(); sessionStorage.removeItem('drift-go'); ui.wait(onMenu.find((m) => m.id === localStorage.getItem('drift-map'))?.wait || onMenu[0].wait); setTimeout(() => { if (params.has('map')) location.search = ''; else location.reload(); }, 260); return; }
    friend.leave(); $('tag').hidden = true; paused = false; ui.live = 0; race.autopilot = true; if (!CUP) race.rules(map.laps, {}); alone(false); race.count = 0; setState('menu'); snapCamera(); ui.show('title');
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'race' && !paused && !live()) setPaused(true); });

  // Against a friend the race keeps to the clock you share, whatever happens on this screen: small differences are
  // evened out over a few frames, and after a long wait it catches up. green: when the lights change, on that clock
  let green = 0, lostAt = 0;
  function shared(raw) { const due = (friend.now() - green) / 1000, is = race.count > 0.6 ? 0.6 - race.count : race.time, off = due - is - raw; return Math.abs(off) > 0.5 ? Math.max(0, Math.min(30, due - is)) : raw * (1 + Math.max(-0.1, Math.min(0.1, off * 4))); }
  const pal = race.pal || null; pal?.connect({ send: (m) => friend.send(m), fast: (b) => friend.fast(b), now: () => friend.now(), guest: () => !!friend.room && !friend.room.host, change: () => friend.changed() }); // a friend on the island (explore/together.js)
  function parted() { if (!live()) return; duel.left(); friend.out(); if (paused) ui.fill('paused'); if (state === 'race') hud.note('Your friend has left. The computer is riding their bike.', 3200); friend.changed(); }
  Object.assign(friend, { car: race.pick, laps: () => map.laps, level: () => rivals().id, busy: () => state === 'race' && !free });
  Object.assign(friend.on, {
    go: begin, race: (m) => (pal || duel).message(m), data: (b) => (pal || duel).data(b), left: () => (pal ? pal.gone({ left: friend.gone }) : parted()), lost: () => { lostAt = performance.now(); pal?.gone({ lost: true }); },
    again: () => { if (state === 'done' && ui.screen === 'results') friend.race(); },
    load: () => { const say = 'Getting the track ready for you both'; friend.away(); keepFull(); if (ui) ui.wait(say); else $('loading-text').textContent = say; setTimeout(() => { if (location.search.includes('map=')) location.search = ''; else location.reload(); }, 260); },
  });

  // Options apply at once, whether changed from the menu or mid-race.
  let viewMove = 0;
  const volumes = () => sound.setVolumes({ volume: settings.volume / 10, engines: settings.engines / 10, effects: settings.effects / 10, callouts: settings.callouts / 10, music: settings.music / 10 });
  onChange((key, value) => {
    if (key === 'volume' || key === 'engines' || key === 'effects' || key === 'callouts' || key === 'music' || key === 'soundtrack') { score.setStyle(settings.soundtrack); volumes(); if (key === 'volume' && value > 0 && sound.muted) sound.toggle(); }
    if (key === 'help') setHelp(value / 10); if (key === 'autogo') document.body.classList.toggle('autogo', value);
    if (key === 'fps') $('fps').hidden = !value;
    if (key === 'graphics' && !params.has('level')) { detail.set(value); apply(); }
    if (key === 'islandTime' && free) land.atmosphere?.setMode(value);
    if (key === 'blur') apply();
    if (key === 'view' || key === 'exploreView') viewMove = 1.6;
  });
  volumes(); score.setStyle(settings.soundtrack); sound.pitch = () => score.pitch; document.body.classList.toggle('autogo', settings.autogo); setHelp(settings.help / 10); $('fps').hidden = !settings.fps;

  // Everything there is to draw is here now. Its shaders are built together, and meanwhile the cars nobody is driving yet are put together for the menu.
  orderly(renderer, scene); ready.scene(scene); ready.passes(world.steps.concat(bloom.steps)); ready.passes([world.lastQuad.material, final.quad.material], true);
  for (const [n, k] of LINEUP.entries()) { prepare(k); along(0.5 + (0.15 * n) / LINEUP.length); await next(); } // what is put away is not built: nobody drives it
  await ready.done((share) => along(0.65 + 0.2 * share));
  { // the cars mirror the track's own room (room.js), made from a picture of the track alone
    const others = scene.children.filter((o) => !o.isLight && !land.parts.includes(o) && !dressing.includes(o) && o.visible); others.forEach((o) => { o.visible = false; }); fleet.mirror(room.make(scene, L0, land.mirror || base, MAP.id)); others.forEach((o) => { o.visible = true; });
  }
  along(0.88); await next();
  let pics = (await pictures)?.map((q) => q && new Blob([q.data], { type: q.type })); // kept as plain bytes: some iPhones lose a picture kept as a file
  if (!pics) { pics = await portraits(renderer, scene.environment, next); Promise.all(pics.map(async (b) => b && { type: b.type, data: await b.arrayBuffer() })).then((q) => renderer.getContext().isContextLost() || keep(`bikes${LITE ? '-lite' : ''}`, q)); /* pictures made without graphics are blank */ } along(0.93); await next();

  ui = new Menus({
    friend, layout: new Layout(hud, calls), renderer, env: scene.environment, noise, race, map: MAP, cup: CUP, course: COURSE, maps: MAPS, styles: STYLES, pics: pics.map((b) => b && URL.createObjectURL(b)), sound, begin, home,
    resume: () => setPaused(false), stop: () => state === 'race' && setPaused(true),
    pickCar(d) { const n = LINEUP.length; race.pick = LINEUP[(((LINEUP.indexOf(race.pick) + d) % n) + n) % n]; race.dress(); localStorage.setItem('drift-car', race.pick); friend.wear(race.pick); },
    // Another map means loading the page again. It goes straight into the race. What draws it is fetched first: with no signal, and a track that is not
    // kept on this device, the game would not open again until there was one. False: it stays where it is.
    async pickMap(id) {
      const got = await playable.find((m) => m.id === id).scene().then(() => true, () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false)); if (!got) return false; // there is a signal after all: a new version has replaced the files, and loading again gets it
      keepFull(); localStorage.setItem('drift-map', id); sessionStorage.setItem('drift-go', id); if (!LASTS || localStorage.getItem('drift-map') !== id) location.search = `?map=${id}`; /* nowhere to keep it */ else if (params.has('map')) location.search = ''; else location.reload(); return true;
    },
    // Off to the island, with whatever you are driving
    async explore() { const got = await EXPLORE.scene().then(() => true, () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false)); if (!got) return false; keepFull(); sessionStorage.setItem('drift-go', 'explore'); if (!LASTS || sessionStorage.getItem('drift-go') !== 'explore') location.search = '?map=explore'; else if (params.has('map')) location.search = ''; else location.reload(); return true; },
    async goBigAir() { const got = await BIGAIR.scene().then(() => true, () => fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false)); if (!got) return false; keepFull(); sessionStorage.setItem('drift-go', 'bigair'); if (!LASTS || sessionStorage.getItem('drift-go') !== 'bigair') location.search = '?map=bigair'; else if (params.has('map')) location.search = ''; else location.reload(); return true; },
    free: free ? land : null,
    bigair: bigair ? land : null,
    wipe() { keepFull(); clearAll(); dropFilm().finally(() => location.reload()); },
    pickCup(id) { keepFull(); takeCup(id); if (params.has('map')) location.search = ''; else location.reload(); },
  });
  $('pause').onclick = () => { if (state === 'race' && !paused) setPaused(true); }; // pausing the celebration would lose the results
  $('full').onclick = () => { if (state === 'race' && !paused) toggleFull(); };

  const subject = () => race.player;
  // Looks further ahead when driving down the screen, where there is least room to see.
  // If the car goes over an edge the camera stays up top and watches it fall.
  // It leans towards the start lights during the countdown, and stays at the line when you finish.
  const breaks = new Breaks(scene);
  let tipped = 1; const line = new THREE.Vector3(base.x[3], base.y[3], base.z[3]).add(land.finish?.look || new THREE.Vector3());
  const grid = land.finish?.start ? new THREE.Vector3(base.x[3], base.y[3], base.z[3]).add(land.finish.start) : line;
  function aim(out, c) { return free || bigair ? aimAt(out, c) : aimAt(out, c).lerp(state === 'done' ? line : grid, state === 'done' ? 1 : state === 'race' && race.count > 0.6 ? 0.45 : 0); }
  function aimAt(out, c) { return out.set(c.x + c.vx * 0.42 - (state === 'menu' && innerWidth > 560 ? 7 : 0), c.fell ? T.y[c.safe] : c.y, c.z + c.vz * (c.vz > 0 ? 0.72 : 0.42) + (state === 'menu' && innerWidth <= 560 ? 14 : 0)); }
  const { gaze } = controls, trackTrail = new Trail(); let pitch = BASE;
  function snapCamera() {
    gaze.clear();
    if (free || bigair) land.snap?.();
    else { const follow = isBehind(state === 'race', race.count); pitch = follow ? TRAIL.lean : BASE; if (follow) trackTrail.snap(); else trackTrail.reset(); }
    aim(focus, subject());
  }
  // Before a big jump the camera moves towards where you come down, and steps back a little, so you see the landing before you leave the ground
  const drops = T.jumps.filter((J) => J.lip < T.n && !J.help && (J.len > 24 || T.y[J.lip] - T.y[J.land] > 10)); let peek = 0, down = null;
  function lookDown(c, dt) {
    let want = 0; if (state === 'race' && c.i < T.n && !c.out && !c.fell) for (const J of drops) { const to = (J.lip - c.i + T.n) % T.n, past = (c.i - J.lip + T.n) % T.n; if (to < 150) { want = Math.min(1, (150 - to) / 60); down = J; } else if (c.air && past < J.len + 30 && down === J) want = 1; }
    peek += (want - peek) * (1 - Math.exp(-(want > peek ? 5 : 2.2) * dt)); if (peek < 0.01 || !down) return;
    const e = T.next(down.land, 8), k = peek * 0.5 * share, tall = Math.min(0.9, 0.5 * camera.aspect); look.x += Math.max(-34 * tall, Math.min(34 * tall, (T.x[e] - c.x) * k)); look.z += Math.max(-26, Math.min(30, (T.z[e] - c.z + Math.max(0, c.y - T.y[e])) * k)); // on a tall narrow screen it can move less to the sides, or it would lose you
  }
  let share = 1, grip = 0, zoom = 1, flying = 0, back = 1, punch = 0; // grip: how firmly the bike is kept in the picture. Not while it falls, and gently again after that and after the countdown. punch: a little closer for a moment after a perfect landing. back: some maps step back during the countdown, to fit in more than the lights
  // How steeply it looks down on a track: what Behind or looking around asked for, never so low that a hill hides you
  const PLAIN = [0.72, 0.69, 1], under = (c) => (x, z) => Math.max(land.height(x, z), land.under ? land.under(c, x, z) : floorAt(T, c, x, z)); let hill = 0, lift = 0, yaw = 0; /* yaw: which side it stands on, 0 is the south */ // lift: how far the camera is raised to stay out of the ground where it stands itself
  function plain(c, dt, follow, from) {
    const baseTilt = follow ? TRAIL.lean : BASE; gaze.usual = baseTilt;
    const need = follow ? over(under(c), c.x, c.y, c.z, from) : 0, to = Math.min(1.36, Math.max(baseTilt, need));
    pitch += (to - pitch) * (1 - Math.exp(-(to > pitch ? 5 : 2.2) * dt));
    if (!gaze.away && !follow && Math.abs(pitch - BASE) < 0.002) { hill = 0; pitch = BASE; return PLAIN; }
    hill += ((gaze.away ? past(under(c), c.x, c.y, c.z, from) : 0) - hill) * (1 - Math.exp(-6 * dt));
    const a = gaze.away ? gaze.steep(pitch, Math.min(hill, pitch)) : pitch, far = Math.hypot(PLAIN[0], PLAIN[1]);
    return [far * Math.sin(a), far * Math.cos(a), gaze.away ? gaze.far(a) : 1];
  }
  function moveCamera(dt) {
    const follow = isBehind(state === 'race', race.count);
    share += (wanted(state === 'race', race.count) - share) * (1 - Math.exp(-3.2 * dt)); const closer = share < 0.999; // how close: see view.js. All that the camera does is to that scale
    const c = subject(), behind = land.turn ? land.turn(c, dt, follow) : follow ? trackTrail.turn(c, dt) : trackTrail.home(dt); aim(look, c);
    if (!free && !bigair && follow) { const [von, vside] = trackTrail.split(c.vx, c.vz), [lx, lz] = trackTrail.join(6 + von * 0.52, vside * 0.35); look.x = c.x + lx; look.z = c.z + lz; }
    if (closer && !follow) { look.x = c.x + (look.x - c.x) * lead(share, null, camera.aspect); look.z = c.z + (look.z - c.z) * lead(share, look.z > c.z); } if (drops.length) lookDown(c, dt); land.lead?.(look, c, focus, dt, share);
    gaze.update(dt, state === 'race' && race.count <= 0.6, Math.hypot(c.vx, c.vz)); yaw = sound.ear = behind + gaze.yaw; const V = land.view?.(c, dt, share, gaze, yaw) || plain(c, dt, follow, yaw), east = Math.sin(yaw), south = Math.cos(yaw), { mid } = gaze, turned = follow || Math.abs(behind) > 0.01; sky.see(gaze.away || turned ? Math.atan2(V[0], V[1]) : 9); // V: up, back and how far, as a place may have its own ideas. east, south: which side it stands on
    if (mid) { look.x += (c.x + (c.vx * share) / 3.6 - look.x) * mid; look.z += (c.z + (c.vz * share) / 3.6 - look.z) * mid; } // it is always 1/3.6 of a second behind
    const ease = 1 - Math.exp((-3.6 / share) * dt), climb = look.y - focus.y; focus.x += (look.x - focus.x) * ease; focus.z += (look.z - focus.z) * ease;
    focus.y += climb * (1 - Math.exp((-(1.1 + Math.max(0, Math.abs(climb) - 5 * share) * 0.4) / share) * dt)); // slower up and down than along: on a hill the car comes up towards you, and sinks away over the top
    // Pull back on narrow screens so there is always road ahead to read.
    const narrow = 46 / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    back += ((state === 'race' && race.count > 0.6 && land.finish?.back || 1) - back) * (1 - Math.exp(-3 * dt));
    flying = c.air && !c.sunk && !free && !bigair && (T.jumpOf[c.i] || c.arc) ? flying + dt : 0; punch = Math.max(0, punch - dt * 1.8); // a jump: step back to show how high you are
  zoom += ((c.size < 1 ? 0.86 : c.size > 1 ? 1.1 : 1) * (1 + 0.17 * Math.min(1, Math.max(0, flying - 0.15) / 0.5)) - zoom) * (1 - Math.exp(-(flying ? 3.4 : 2.4) * dt)); // closer when you are tiny
    const D = Math.min(112, Math.max(72, narrow)) * back * V[2] * Math.max(zoom, 1 + 0.26 * peek) * (1 - 0.06 * punch * punch * (settings.shake / 10)) * share + Math.min(8, Math.abs(c.speed) * 0.16);
    shake = Math.max(0, shake - dt * 2.6);
    if (free || bigair || state !== 'race' || race.count > 0.6 || c.fell || c.sunk || c.out > 0 || mid || turned) grip = 0; else { grip += (1 - grip) * (1 - Math.exp(-2.5 * dt)); const [x, z] = tug(c.x - focus.x, c.y - focus.y, c.z - focus.z, D, camera.aspect, share, dt * grip); focus.x += x; focus.z += z; }
    const jolt = shake * share * (settings.shake / 10), sx = (Math.random() - 0.5) * jolt, sy = (Math.random() - 0.5) * jolt;
    const ex = focus.x + D * V[1] * east, ey = focus.y + D * V[0], ez = focus.z + D * V[1] * south, low = gaze.away || free || bigair || turned ? Math.max(0, (free ? race.w.top(ex, ez) : under(c)(ex, ez)) + 4 - ey) : 0; lift += (low - lift) * (1 - Math.exp((low > lift ? -16 : -3) * dt)); if (!gaze.away && !free && !bigair && !turned && lift < 0.05) lift = 0;
    camera.position.set(ex + sx, ey + lift + sy, ez);
    camera.lookAt(focus.x + sx, focus.y + sy, focus.z);
    if (T.tilt && settings.shake > 0) { const L = T.tilt; tipped += ((focus.y > L.floor - 1 ? 1 : 0) - tipped) * (1 - Math.exp(-4 * dt)); camera.rotateZ((L.x * south - L.z * east) * tipped * 0.085); camera.rotateX((L.z * south + L.x * east) * tipped * 0.032); } // the whole table tilts, see Tilt in hazards.js. Not while you are down below it
    const S = Math.min(104, Math.ceil((D * 0.98) / 8) * 8); // shadow box: grows in steps, capped so big jumps keep crisp shadows without pulling distant chunks into the shadow pass
    if (sun.shadow.camera.right !== S) { Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 10 + RANGE }); sun.shadow.camera.updateProjectionMatrix(); soft.fit(S); }
    const tx = (2 * S) / QUALITY.shadow * 8, at = sun.target.position.set(focus.x - 8 * east, Math.round(focus.y), focus.z - 8 * south), a = at.dot(sunX), b = at.dot(sunY); // eight dots of the shadow map: one dot of the smallest picture soft.js makes
    at.addScaledVector(sunX, Math.round(a / tx) * tx - a).addScaledVector(sunY, Math.round(b / tx) * tx - b);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 130);
  }

  // Sparks, puffs and noises for everything play.js reports.
  function happenings(p) {
    const burst = (kind, e, n, v, up = 0) => { for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; fx.emit(kind, e.x, e.y + 0.6, e.z, Math.cos(a) * v, up, Math.sin(a) * v); } };
    for (const e of play.events.splice(0)) {
      const d = Math.hypot(e.x - focus.x, e.z - focus.z); if (d > (e.type === 'horn' ? 130 : 80) && e.type !== 'lastlap') { sound.event(e, 0, (e.x - focus.x) / 40, state === 'race', true); continue; } // the last lap starts with the leader, but it changes the map for everyone
      const mine = e.car === p.id && state === 'race', k = state === 'race' ? (mine ? 1 : Math.max(0, 0.6 - d / 130)) : 0;
      if (e.type === 'pickup') { burst(e.kind, e, 22, 9, 1); if (mine) { sound.pickup(e.kind); sound.one('whoosh', 0.18, 0, 1.7); buzz(15); } }
      if (e.type === 'pad') { if (mine) { sound.one('pad', 0.5); punch = Math.max(punch, 0.7); buzz(25); } }
      if (e.type === 'veil') { sound.veil(e.kind, k, (e.x - focus.x) / 40); if (mine) { punch = Math.max(punch, 0.3); buzz(20); } }
      if (e.type === 'trail') { fx.emit('smoke', e.x, e.y - 0.4, e.z, 0, 0, 0, 0.5); fx.emit('flame', e.x - Math.cos(e.h || 0), e.y - 0.4, e.z - Math.sin(e.h || 0), 0, 0, 0, 0.9); }
      if (e.type === 'rocket') { burst('smoke', e, 8, 6); sound.one('rocket', 0.8 * k, (e.x - focus.x) / 40); if (mine) buzz(35); }
      if (e.type === 'bang') { playView.wave(e); burst('spark', e, 26, 15, 4); burst('smoke', e, 12, 9); sound.bang(k, (e.x - focus.x) / 40); shake = Math.max(shake, (mine ? 1.5 : 0.8) - d / 60); if (mine) buzz(90); }
      if (e.type === 'shield') { burst('shield', e, 16, 6, 1); sound.one('shield', 0.5 * k, (e.x - focus.x) / 40); }
      if (e.type === 'pop-shield') { burst('shield', e, 30, 13, 2); sound.one('block', 0.6 * k, (e.x - focus.x) / 40); if (mine) buzz(30); }
      const pan = ((e.x - focus.x) * Math.cos(yaw) - (e.z - focus.z) * Math.sin(yaw)) / 40;
      if (e.type === 'oil') { sound.oil(k, pan); burst('oil', e, 18, 8, 2); }
      if (e.type === 'zoom') { burst('flame', e, 26, 12, 2); burst('turbo', e, 20, 10, 2); if (mine) { shake = Math.max(shake, 0.5); buzz(40); } }
      if (e.type === 'spin') if (mine) { shake = Math.max(shake, 0.6); buzz(60); }
      if (e.type === 'shock') { playView.wave(e, 28); playView.wave(e, 20, 0.12); burst('smoke', e, 30, 32); burst('shock', e, 40, 24, 3); sound.shock(k, pan); shake = Math.max(shake, 1.5 - d / 40); if (mine) buzz(80); }
      if (e.type === 'startle') sound.animal(e.kind, k * 0.7 + 0.2 * (state === 'race'), pan);
      if (e.type === 'smash') { things.smash(e); sound.smash(e.kind, k, pan); if (e.kind === 'hay' || e.kind === 'castle') burst('sand', e, 12, 5, 2); else if (e.kind === 'snowman') burst('snow', e, 14, 5, 2); else if (e.kind === 'cubes') burst('chalk', e, 14, 6, 2); else if (e.kind === 'coins') burst('spark', e, 10, 8, 3); else if (map.bits?.[e.kind]) burst(map.bits[e.kind], e, 12, 6, 2); else if (T.dry) burst('crumb', e, e.kind === 'toast' ? 14 : 6, 5, 2); else if (e.kind !== 'cone' && e.kind !== 'tyres') burst('dirt', e, 4, 3, 1); if (mine) { shake = Math.max(shake, e.kind === 'cone' ? 0.1 : 0.35); buzz(20); } }
      if (e.type === 'flip') { burst('smoke', e, 10, 6, 1); burst('spark', e, 14, 8, 3); sound.flip(k, pan); if (mine) { shake = Math.max(shake, 1.3); buzz(120); } else if (e.by === p.id && state === 'race') { shake = Math.max(shake, 0.7); buzz(50); } }
      if (e.type === 'breach') { if (e.kind !== 'wall') breaks.open(e); burst(e.kind === 'wall' ? 'spark' : T.dry ? 'crumb' : 'dirt', e, 18, 9, 3); burst('smoke', e, 8, 6, 1); sound.breach(e.kind, k, pan); if (mine) { shake = 1.5; buzz(140); } }
      if (e.type === 'horn') sound.one('horn', state === 'race' ? 0.4 * (1 - d / 140) : 0, pan);
      if (e.type === 'train' || e.type === 'rock') { burst('spark', e, 16, 9, 3); sound.one('boom', 0.7 * k, pan); if (mine) { shake = 1.5; buzz(120); } }
      if (e.type === 'timber' && state === 'race') { sound.one(map.tree?.name ? 'rustle' : 'creak', 0.6, pan); }
      if (e.type === 'treedown') { burst(T.dry ? 'crumb' : 'dirt', e, 26, 11, 2); land.landed?.(e, things); if (state === 'race') { sound.one('boom', 0.6, pan, 0.8); shake = Math.max(shake, 1.2); } }
      if (e.type === 'pop') sound.one('ding', state === 'race' ? 0.5 * Math.max(0.15, 1 - d / 90) : 0, pan);
      if (e.type === 'toast') { burst('crumb', e, 10, 6, 1); sound.one('thump', 0.45 * (state === 'race' ? 1 - d / 90 : 0), pan, 1.6); }
      if (e.type === 'squash' && mine) { shake = 1.5; buzz(120); }
      if (e.type === 'moo') sound.one('moo', 0.5 * k, pan);
      if (e.type === 'clack') { sound.clack(e.v, state === 'race' ? (mine ? 1 : Math.max(0, 1 - d / 95)) : 0, pan, e.soft); if (e.v > 25) burst('spark', e, 6, 7, 2); if (e.big) { burst('chalk', e, 16, 12, 2); if (state === 'race') shake = Math.max(shake, 0.9 - d / 90); } if (mine) { shake = Math.max(shake, Math.min(1, e.v * 0.03)); buzz(40); } }
      if (e.type === 'potted') { sound.one('clunk', 0.6 * (state === 'race' ? 1 - d / 95 : 0), pan, 0.7); burst('chalk', e, 10, 6, 1); }
      const own = sound.event(e, e.car === undefined ? Math.max(0, 1 - d / 85) : k, pan, state === 'race');
      if (e.type === 'lastlap' && state === 'race' && !own) sound.one('whoosh', 0.5, Math.max(-0.4, Math.min(0.4, pan)), 0.6);
      if (e.type === 'loose' && state === 'race' && !own) sound.one('whoosh', 0.4, pan, 0.6);
      if (e.type === 'boing' && e.kind === 'cushion') sound.one('thump', Math.min(0.5, e.v * 0.025) * k, pan, 0.8 + Math.random() * 0.15);
      else if (e.type === 'boing' && !own) sound.one('boing', Math.min(0.5, e.v * 0.02) * k, pan, 0.85 + Math.random() * 0.4);
      land.happen?.(e, { mine, k, pan, sound, fx, burst, race: state === 'race', shake: (v) => { shake = Math.max(shake, v); }, buzz });
      if (e.type === 'strike') { burst(map.bits?.strike || 'spark', e, 14, 8, 3); if (!own) sound.one(map.bits?.hammer || 'clunk', 0.7 * (state === 'race' ? Math.max(0, 1 - d / 95) : 0), pan, 0.55); if (state === 'race') shake = Math.max(shake, 0.8 - d / 60); }
      if (e.type === 'nudge') { sound.one('thump', Math.min(0.5, e.v * 0.03) * k, pan, 1.2); if (mine) { shake = Math.max(shake, 0.4); buzz(25); } }
      if (e.type === 'bumper') { burst('neon', e, 14, 11, 3); if (!own) { sound.one('boing', 0.4 * k, pan, 1.5 + Math.random() * 0.4); } if (mine) { shake = Math.max(shake, 0.5); buzz(30); } }
      if (e.type === 'drum') { burst('note', { ...e, y: e.y + 0.4 }, 8, 8, 2); if (!own) sound.one('thump', 0.75 * k, pan, e.note || 1); if (mine) buzz(25); }
      if (e.type === 'shove') { burst('spark', e, 14, 9, 3); sound.one('pad', 0.6 * k, pan, 0.7); if (state === 'race' && (mine || e.car === undefined)) { sound.one('boom', 0.5, pan, 1.3); shake = Math.max(shake, 0.9); buzz(70); } }
      if (e.type === 'bowl' && e.kind) { burst(e.kind === 'chicken' ? 'snow' : e.kind === 'ant' ? 'crumb' : e.kind === 'bunny' ? 'fluff' : 'shard', e, e.kind === 'bunny' ? 12 : 6, 4, 1); sound.animal(e.kind, k, pan); if (mine) buzz(20); }
      else if (e.type === 'bowl') { burst(T.dry ? 'shell' : 'shard', e, T.dry ? 7 : 5, 4, 1); sound.bowl(k, pan); if (mine) { shake = Math.max(shake, 0.35); buzz(20); } }
      if (e.type === 'splash') { burst('drop', { ...e, y: 0 }, 14, 5, 2); wake.drop(e.x, e.z, 1.2); sound.splash(k * 0.5, pan); }
    }
  }

  // Exploring: how big a moment it was. 1 to 5 for a jump that came off, 0 for a speed boost, -1 for one that did not
  function moment(n) { if (n > 0) { punch = Math.max(punch, 0.4 + n * 0.12); sound.one('whoosh', 0.1 + n * 0.05, 0, 1.25 - n * 0.09); buzz(12 + n * 9); if (n > 3) shake = Math.max(shake, 0.25 * n - 0.6); } else if (n === 0) { sound.one('pad', 0.5); punch = Math.max(punch, 0.7); buzz(25); } }

  const wrecked = (c) => c.flipT > 0 || c.out > 0 || c.firm > 3.2; // rolling, off the course, or just landed from a roll
  function events(dt, secs) {
    const p = race.player; if (state === 'race' && !free) { calls.events(secs, play.events); if (CUP) ui.prizes.spot(secs, play.events); }
    race.cars.forEach((c) => {
      if (c.gone && c.hid) return; c.hid = c.gone;
      const farBike = free && c.id > 0 && !c.gone && (Math.abs(c.x - focus.x) > 360 || Math.abs(c.z - focus.z) > 360);
      if (farBike) {
        const M = fleet.models[c.id];
        if (!M.hidFar) { M.hidFar = true; M.root.visible = false; if (M.slots) for (const [w, s] of M.slots) { w.setMatrixAt(s, fleet.b.makeScale(0, 0, 0)); w.instanceMatrix.needsUpdate = true; } }
        return;
      }
      if (fleet.models[c.id].hidFar) fleet.models[c.id].hidFar = false;
      fleet.update(c.id, c, dt); if (c.gone) return;
      const near = Math.abs(c.x - focus.x) < 75 && Math.abs(c.z - focus.z) < 75;
      for (const [x, y, z, v] of fleet.thuds.splice(0)) if (near) for (let k = 0; k < Math.min(12, 3 + v * 0.7); k++) { const a = Math.random() * 6.283, s = 2 + Math.random() * 4; fx.emit('dirt', x, y + 0.2, z, c.vx * 0.3 + Math.cos(a) * s, 1.5 + Math.random() * 2.5, c.vz * 0.3 + Math.sin(a) * s, 0.8); } // a rider hits the ground
      if (near) carEffects(c, fx, skids, dt);
      if (near && c.padT > 0.5 && !c.air) for (const s of [-1, 1]) if (Math.random() < dt * 55) { const a = Math.cos(c.h), b = Math.sin(c.h), v = 4 + Math.random() * 7; fx.emit('dirt', c.x - a * 1.4, c.y + 0.3, c.z - b * 1.4, c.vx * 0.35 - b * s * v, 3 + Math.random() * 4, c.vz * 0.35 + a * s * v); } // fast ground: earth thrown up on both sides
      if (near && c.zoom > 0 && c.boost > 0) for (const s of [-0.7, 0.7]) if (Math.random() < dt * 60) fx.emit('flame', c.x - Math.cos(c.h) * 2.9 - Math.sin(c.h) * s, c.y + 0.6, c.z - Math.sin(c.h) * 2.9 + Math.cos(c.h) * s, c.vx * 0.45, 0.5, c.vz * 0.45, 1.5); // a long flame from each exhaust
      if (near && !c.air && (c.flipT > 0 || (c.daze > 0.2 && c.speed > 12)) && Math.random() < dt * 70) fx.emit('spark', c.x, c.y + 0.4, c.z, c.vx * 0.4, 2, c.vz * 0.4); // metal on the road
      if (c === p && state === 'race') {
        if (c.hit > 5) { sound.hit(c.hit); if (c.hit > 9) { const h = Math.min(1, (c.hit - 9) / 22); shake = Math.max(shake, h * h * 1.35 + h * 0.15); buzz(Math.min(60, 10 + h * 50)); } }
        if (c.landed > 5) { shake = Math.max(shake, Math.min(1.25, c.landed * 0.05)); if (!wrecked(c)) sound.land(c.landed); buzz(c.landed > 20 ? 60 : 25); }
        if (c.sweet) { // a perfect landing: dust off the wheels, a rush of air that rises with each one in a row, and the boost
          punch = 1; buzz(18); sound.one('whoosh', 0.14, 0, 1.15 + 0.12 * Math.min(4, c.sweet)); for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; fx.emit(k % 3 ? 'smoke' : 'turbo', c.x, c.y + 0.3, c.z, c.vx * 0.35 + Math.cos(a) * 8, 1.5, c.vz * 0.35 + Math.sin(a) * 8, 0.8); }
        }
        if (c.styled) { // a trick landed: a breath of air and a little dust, and the boost makes its own sound
          punch = Math.max(punch, 0.5 + 0.6 * c.styled); buzz(18); sound.one('whoosh', 0.07 + 0.09 * c.styled, 0, 1); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; fx.emit('smoke', c.x, c.y + 0.3, c.z, c.vx * 0.35 + Math.cos(a) * 6, 1.2, c.vz * 0.35 + Math.sin(a) * 6, 0.7); }
        }
        if (c.fluffed) { shake = Math.max(shake, 0.6); buzz(40); }
        const act = c.trick || (c.loop ? 99 : 0); if (act && act !== c.wasAct) sound.trick(); c.wasAct = act;
        if (c.boost > 0 && !c.wasBoost) sound.boost();
        if (c.entered) { sound.splash(Math.min(1.2, c.entered / 26)); shake = Math.max(shake, 0.4); buzz(25); }
        c.wasBoost = c.boost > 0;
        if (c.newLap && race.trial) { if (!trial.over) { sound.sting(trial.go === GOES ? 'final' : 'lap'); } } // the end of it is below
        else if (c.newLap) {
          const before = best;
          if (c.lastLap > 0 && c.lastLap < best && !race.autopilot) { best = c.lastLap; record = true; localStorage.setItem(bestKey, best); }
          if (c.lap < race.laps) sound.sting(c.lap === race.laps - 1 ? 'final' : c.lastLap < before ? 'best' : 'lap');
        }
      }
      if (near && c.landed > 4 && wrecked(c) && state === 'race') sound.slam(c.landed, c === p ? 1 : Math.max(0, 0.6 - Math.hypot(c.x - focus.x, c.z - focus.z) / 130), (c.x - focus.x) / 40);
      if (c.entered && near && c !== p && state === 'race') sound.splash(0.35, (c.x - focus.x) / 40);
      if (c.fell && !c.wasFell && c === p && state === 'race') { sound.one('whoosh', 0.5, 0, 0.7); buzz(40); }
      c.wasFell = c.fell;
      if (c.dunk) { const D = c.dunk; c.dunk = null; if (near) { for (let k = 0; k < 44; k++) { const a = k * 0.55, w = 2 + Math.random() * 8; fx.emit('milk', D.x, D.y + 0.2, D.z, Math.cos(a) * w, 6 + Math.random() * 7, Math.sin(a) * w, 1.3); } if (state === 'race') sound.splash(c === p ? 1.2 : 0.4); } } // into the milk
      if (c.plunge) { if (near) { wake.drop(c.plunge.x, c.plunge.z, 2.5); if (state === 'race') sound.splash(c === p ? 1.3 : 0.4); } c.plunge = null; }
      if (c.inWater && near && Math.random() < dt * 9) wake.drop(c.x + (Math.random() - 0.5) * 11, c.z + (Math.random() - 0.5) * 11, 0.35);
      c.entered = 0; c.hit = 0; c.by = -1; c.landed = 0; c.sweet = 0; c.styled = 0; c.fluffed = false; c.respawned = 0; c.newLap = false;
    });
    happenings(p);
    if (state === 'race') {
      const n = Math.ceil(race.count - 0.6);
      if (race.count > 0 && n !== lastCount && n <= 3) {
        lastCount = n;
        if (n > 0) { hud.say(String(n)); sound.sting('count'); } else { hud.say('Go', 'go'); sound.sting('go'); }
      }
      if (race.over) { if (paused) setPaused(false); /* a race against a friend goes on behind the pause menu, and the results wait for a clear screen */ controls.release(); setState('done'); // the results wait in ui.finish until the celebration has had its moment
        const won = bigair ? race.verdict.total >= 7 : race.trial ? trial.won : race.order[0] === p; doneAt = race.time; sound.fanfare(won); if (!bigair) calls.finish(); hud.say(bigair ? `${race.verdict.total.toFixed(1)} / 10` : !won ? 'Finish' : race.trial ? 'You beat it' : 'You won', 'go'); ui.wasBest = startBest; if (race.duel && !duel.alone) friend.result((told = race.order.indexOf(p) < race.order.indexOf(race.cars[1]))); ui.finish(race, best, record); if (CUP) ui.prizes.line(race.order.indexOf(p) + 1); }
      const hunted = race.human(p) && play.gear.hunting(p); hud.hunted = hunted; // audio.js plays the rocket coming
    }
  }

  /* ---------- Loop ---------- */
  // Which music suits the moment.
  const mood = () => {
    if (state === 'menu') return ui.screen === 'loading' ? 'none' : 'menu'; if (state === 'done') return ui.screen === 'reel' ? 'last' : ui.screen && ui.screen !== 'loading' ? 'menu' : 'none';
    return paused ? 'paused' : race.count > 0.6 ? 'grid' : !race.trial && race.laps > 1 && race.player.lap >= race.laps - 1 ? 'last' : 'race';
  };
  let last = performance.now(), gradeT = 0, gaps = [], span = 0, crawl = 0, shadowAt = 0, throttle = 0, changed = false;
  const stats = { fps: 0, frame: 0 }; let gpu = '';
  function frame(now) {
    if (detail.every > 1 && detail.known && now - last < ((detail.every - 0.5) * 1000) / detail.known) { requestAnimationFrame(frame); return; } // a fast phone screen, drawn on every second beat
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
    const both = live() && state !== 'menu', hidden = ui.covers && state === 'done' && !both; if (both && !friend.joined && now - lostAt > 8000) parted(); const pals = !!pal?.here && state === 'race'; // nobody can stop the island for the other
    if (paused && !both && !pals && state === 'race' && (Math.abs(share - wanted(true, race.count)) > 0.002 || viewMove > 0)) { viewMove = Math.max(0, viewMove - dt); moveCamera(dt); } // you see the view you choose while you choose it
    awake.update(); if (hidden && !bigair) playOut(race); advance(both ? shared(raw) : (paused && !pals) || hidden || state === 'menu' ? 0 : dt * ui.pace); if (both) duel.tick(raw); if (pal && friend.joined && friend.link.synced && friend.them.map === MAP.id && state === 'race') pal.tick(raw); ui.update(dt);
    if (told !== null && race.cars[1].finished) { const won = race.order.indexOf(race.player) < race.order.indexOf(race.cars[1]); if (won !== told) { friend.result(won, told); ui.recount(race); } told = null; }
    if (changed && !race.player.air) { changed = false; apply(); } // only on the ground: resizing MSAA render targets mid-jump stalls the GPU and hides tricks
    draw(); score.play(mood(), state === 'race' && !paused ? Math.max(0, Math.min(1, ((sound.aloft || 0) - 0.55) / 0.7)) : 0); if (CUP && !paused && !ui.covers && (state === 'race' || state === 'done')) ui.prizes.shoot(renderer.domElement, raw); // for the highlights
    crawl = raw >= 0.2 && raw < 1.5 ? crawl + 1 : 0; // one long wait is no fault of the picture, but one after another is
    if ((raw < 0.2 || crawl > 3) && !document.hidden && !ui.covers && state !== 'menu') { gaps.push(raw * 1000); span += raw; if (crawl ? gaps.length > 3 : span >= 0.5 && gaps.length >= 20) judge(); } else { gaps.length = 0; span = 0; }
    requestAnimationFrame(frame);
  }
  // Tells detail.js how the last half second went, and draws more or less if it says so.
  function judge() {
    const fps = gaps.length / span, moved = !paused && detail.judge(gaps); gaps = []; span = 0;
    stats.fps = fps; if (moved) changed = true;
    const holds = detail.holding; if (holds && holds !== sharp[MAP.id]) { sharp[MAP.id] = holds; try { localStorage.setItem('drift-sharp', JSON.stringify(sharp)); } catch { /* private browsing: it finds out again next time */ } }
    if (!$('fps').hidden) { const c = renderer.domElement; $('fps').textContent = `${Math.round(fps)} fps, detail ${detail.tiers.length - detail.tier} of ${detail.tiers.length}, ${c.width} x ${c.height}, ${gpu}`; }
  }
  // Halfway along a short cut you have found it, and it is drawn on the maps
  let scouted = -1; const scout = (p) => { const B = p.i >= T.n ? T.branches[T.path[p.i]] : null; if (!B) { scouted = -1; return; } if (scouted === B.id || p.i - B.start < B.len * 0.5) return; scouted = B.id; const id = B.was ?? B.id; if (find(T.map.id, id)) hud.reveal(id); };
  const IDLE = { response: 14, steer: 0, throttle: 0, brake: false, use: false, trick: 0, turn: 0, keep: 0 };
  function advance(secs) { // secs: real time. dt: the same in the race, which runs faster (see PACE)
    if (secs > 0.1) { for (; secs > 0.1; secs -= 0.01) race.update(0.01, IDLE); } // catching up with a friend's race after being away
    const dt = secs * PACE; controls.tricks.frame(land.sky || T, race.player, state === 'race' && !paused && race.human(race.player), dt, controls.spot); if (controls.tricks.tick) { controls.tricks.tick = false; buzz(12); } // let go now
    if (dt > 0) {
      const input = paused ? IDLE : controls.read(), hold = !!land.waiting?.(focus, snapCamera);
      // Whole frames are split evenly rather than ticking at a fixed rate, so the
      // cars move the same amount every frame on any screen.
      if (!hold) { const n = Math.max(1, Math.ceil(dt * 120 - 0.01)); for (let k = 0; k < n; k++) { race.update(secs / n, input); if (race.trial && race.human(race.player)) trial.step(race); } }
      throttle = race.human(race.player) ? input.throttle : 1;
      if (state === 'menu' && race.cars.every((c) => c.finished)) { race.reset(); race.count = 0; }
      uniforms.uTime.value += dt;
      if (!T.dry || wake.pool) wake.update(race.cars, focus, dt); events(dt, secs);
      land.update(dt, { focus, fx, fleet, wake, race, play, camera, sound, scene, sun, hemi, sky, uniforms, live: state === 'race' && !paused, snap: snapCamera, moment });
      below.update(race.cars, dt); fx.update(dt); breaks.update(dt); moveCamera(dt); if (race.trial) ghost.update(dt, trial.over ? null : trial, race.player); if (!free && !bigair) calls.update(secs); playView.update(dt, focus); things.update(dt, race, focus); veils.update(dt, race.cars); if (state === 'race' && !free && !bigair && race.human(race.player)) scout(race.player); hints?.update(race.player, state === 'race', dt);
      gradeT += ((race.player.boost > 0 && state === 'race' ? 1 : 0) - gradeT) * Math.min(1, dt * 8); final.uniforms.uBoost.value = gradeT * 0.45 + calls.jolt * 2.4 * (settings.shake / 10);
    }
    if (free) land.board.update(secs);
    const on = state === 'race' && !paused; let crowd = 0, sea = 0;
    if (on) { for (const G of play.groups) crowd = Math.max(crowd, 1 - Math.hypot(G.x - focus.x, G.z - focus.z) / 75); if (land.sea) for (const [a, b] of [[0, 0], [38, 0], [-38, 0], [0, 38], [0, -38]]) if (land.sea(focus.x + a, focus.z + b)) sea += 0.25; }
    sound.update(race, on, focus, secs, throttle, crowd, Math.min(1, sea), things.near);
  }
  function draw(bench = false) {
    const now = performance.now(); if (now - shadowAt >= E.shadowGap - 2) { shadowAt = now; renderer.shadowMap.needsUpdate = true; }
    if (!bench && ui.covers) { ui.render(); return; }
    if (!bench && state === 'menu') { if (ui.screen !== 'loading') ui.renderTitle?.(); return; }
    split.update(); renderer.info.reset(); composer.render(); if (!free && !bigair) hud.update(race, state !== 'menu', camera); else if (free && !bench) { if ($('tag').hidden === pal.here) $('tag').hidden = !pal.here; if (pal.here) hud.tag(pal.c, camera); } stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles; }

  setState('menu'); snapCamera();
  window.__game = { look: L0, composer, T, race, play, camera, focus, stats, renderer, scene, land, advance, draw, begin, controls, world, sun, soft, flakes, dust, bloom, ui, hud, calls, wake, fleet, sound, score, things, setLevel, apply, detail, lens, room, get level() { return detail.tier; }, get state() { return state; }, jump(u) { let i = 0; while (T.u[i] < u) i++; race.cars.forEach((c, k) => { c.i = c.safe = (i + k * 4) % T.n; const q = c.i; c.x = T.x[q]; c.z = T.z[q]; c.y = T.y[q]; c.h = Math.atan2(T.tz[q], T.tx[q]); c.vx = T.tx[q] * 25; c.vz = T.tz[q] * 25; c.air = false; }); snapCamera(); } };
  advance(0.016);
  const split = window.__game.split = new Split(); for (const o of [...scene.children]) split.take(o, (q) => (free && q === land.parts[0]) || q === sky.mesh || q === fleet.root || q === below.root || q === fx.mesh || q === skids.mesh || q === ghost.root || q.isLight); // big things are cut up, so that only what is in view is drawn

  // Send everything to the graphics card now, so nothing hitches when it first comes into view.
  const tiny = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: 4 }), was = [];
  scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null); tiny.dispose();
  for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; }
  // Time a few frames and start at a level this machine can manage.
  const gl = renderer.getContext(), px = new Uint8Array(4), info = gl.getExtension('WEBGL_debug_renderer_info'), full = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  gpu = (full.match(/ANGLE \([^,]*, ([^(,]*(?:\((?:TM|R)\)[^(,]*)*)/)?.[1] || full || 'unknown graphics').trim();
  $('gpu-tip').hidden = touch || !/Radeon\(TM\) (Vega \d+ )?Graphics|Intel|SwiftShader|Basic Render/i.test(full);
  const time = () => { let t = 0; for (let k = 0; k < 4; k++) { if (k === 1) t = performance.now(); renderer.shadowMap.needsUpdate = true; draw(true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / 3; };
  // Laptop graphics need a moment to wake up, and a browser that has only just opened needs longer: keep drawing until two timings in a row agree.
  for (let t = performance.now(), was = 0, ms = time(); performance.now() - t < (detail.resumed ? 0 : touch ? 1200 : 2500) && (performance.now() - t < 350 || Math.abs(ms - was) > 0.08 * ms);) { was = ms; ms = time(); }
  // The screen's own pace: with everything loaded and nothing being drawn, frames arrive on the screen's beat. A quarter of a second of them.
  if (!document.hidden) detail.known = await new Promise((done) => { const g = []; let was = 0; const end = setTimeout(() => done(0), 600), beat = (t) => { if (was) g.push(t - was); was = t; if (g.length < 20) requestAnimationFrame(beat); else { clearTimeout(end); g.sort((a, b) => a - b); const hz = 1000 / g[10]; done(hz > 24 && hz < 500 ? hz : 0); } }; requestAnimationFrame(beat); });
  // Timed this way a frame takes longer than it will in the race (the shadows are redrawn every time, and the card is
  // made to finish before the next). So a frame may take a little more than the screen's beat, within limits.
  stats.bench = detail.bench(() => { apply(); return time(); }, touch ? 17.5 : Math.max(11.5, Math.min(15, 1450 / (detail.known || 120)))); apply(); if (detail.ultra) detail.rest(6); // the first frames after loading are late whatever is drawn
  draw(); sound.prepare({ indoors: !!T.dry, place: map.id, styles: race.cars.map((c) => c.style), extra: [map.id, ...[...(map.hazards || []), ...(map.smash || [])].map((q) => q.kind)] }); score.prepare(map.id);
  if (spent) return; friend.loaded(); if (free || bigair) { sessionStorage.removeItem('drift-go'); begin(); if (free && friend.room && !friend.room.host) setTimeout(() => { if (!pal.met && !friend.gone) land.board.note('Looking for your friend'); }, 1200); } else if (state === 'race') { /* the friend was already waiting */ } else if (friend.room?.go) setTimeout(() => { if (state === 'menu' && ui.screen === 'loading') ui.show('friend'); }, 15000); else if (friend.room) ui.show('friend');
  else if (arrived() && CUP) begin(); else if (sessionStorage.getItem('drift-go') === MAP.id) { sessionStorage.removeItem('drift-go'); begin(); } else ui.show('title');
  if (shelf.made) { const made = shelf.made; shelf.made = null; setTimeout(() => keep(`ground-${MAP.id}-${tier}`, made), 1500); } // for the next visit
  offline(); window.__game.ready = true; requestAnimationFrame((t) => { last = t; frame(t); });
}

boot().catch((e) => { console.error(e); $('loading-text').textContent = /module|fetch/i.test(e.message) ? 'This track could not be fetched. Check your signal, then load the page again.' : `The game could not start: ${e.message}. Try updating your browser or turning on hardware acceleration.`; });
