# Top Down — Project & Technical Reference (`GEMINI.md`)

All operational, architectural, engineering, testing, and release details for **Top Down**.

**Master Files (Read First on Every Session):**
- `GEMINI.md` *(this file)* — Technical architecture, commands, invariants, testing, and release workflow.
- `DESIGN.md` — Complete game design document (modes, bikes, controls, tricks, camera, tracks, Explore island, visuals, audio).
- `CHANGELOG.md` — Chronological log of every feature, tuning change, and bug fix built.
- `MAPS.md` / `MAPS-NEXT.md` & `LIGHT.md` — Per-track design history and lighting specifications.

---

## 1. Project Overview & Stack

- **Repo root:** repository top-level directory (`Top Down/` inside it is the app package)
- **App directory:** `Top Down/` (all `npm` and `node` commands run from here)
- **Live site:** https://postworkculture.github.io/top-down/
- **Stack:** Vanilla ES Modules JavaScript, **Three.js** (`^0.188.0`), **Vite** (`^8.4.5`), Web Audio API (procedural synthesis in Web Workers), WebRTC + public MQTT brokers (server-less P2P multiplayer), HTML5 Canvas / SVG UI, Node.js built-in test assertions (`node:assert/strict`). Zero other runtime dependencies.
- **Public repository:** Never commit personal details, credentials, or private data.

---

## 2. Commands & Workflows

Run all commands from inside `Top Down/`:

| Command | Purpose |
|---|---|
| `npm install` | Install Vite and Three.js dependencies |
| `npm run dev` | Start local Vite dev server on `http://localhost:5189` (strict port, `--host`) |
| `npm test` | Run the full 56-file Node test suite (also enforced by GitHub Actions CI) |
| `npm run build` | Build production bundle into `Top Down/dist` |
| `npm run release` | Run `npm test` then build directly into `../play` (`--emptyOutDir`) |
| `npm run play` | Preview the built `../play` bundle on `http://localhost:5188` |
| `npm run measure` | Drive every track in Chrome/Edge and report brightness, glare, burnt-out %, frame ms, draw calls, triangles |
| `npm run measure -- jungle canyon --shots pictures` | Measure specific tracks and save screenshots |
| `npm run measure -- volcano --at 19.2 --shots pictures` | Inspect a single track position `u` |
| `npm run measure -- --expose` | Calculate recommended `exposure` values per track |
| `npm run measure -- --hidden` | Headless measurement (brightness accurate; frame times are not) |
| `node tools/tours.mjs` | Regenerate `src/explore/tours.js` routes for roaming Explore riders (mandatory after moving any jump, building, or road) |
| `node test/duel.mjs all` | Simulate P2P multiplayer race on every listed track |
| `node test/jumps.mjs <id>` | Test all jumps on a single track |
| `node test/verge.mjs <id>` | Measure open-verge percentage and ride off-road on one track |
| `SEED=2 node test/crew.mjs` | Test roaming Explore rider packs with alternate RNG seeds |

### URL Query Parameters (Dev & QA)

- `?map=<id>` — Load any track directly (`island`, `breakfast`, `pool`, `garden`, `ultra`, `jungle`, `alpine`, `canyon`, `dipper`, `treehouse`, `volcano`, `moon`), `explore`, or `bigair`.
- `?join=<code>&map=<id>` — Auto-join a P2P friend session.
- `?q=high` or `?q=low` — Override quality tier (defaults to `low` on touch devices, `high` on desktop).
- `?cars=lite` or `?cars=full` — Force low-poly mobile or full-detail bike geometry (`LITE` in `src/cars/kit.js`).
- `?level=<0..n>` — Lock `Detail` graphics tier for benchmarking.
- `?touch` — Force touch controls on desktop.
- `?auto` — Start race with autopilot enabled.
- `?check` — Enable Three.js shader error checking in production builds (off by default to speed up load).

---

## 3. Git & Release Protocol (Auto-Push Enabled)

**Default behavior across all chats:** Whenever you finish making and verifying code or doc changes in this repo, automatically test, release, commit, and push them to GitHub without waiting to be asked.

Because multiple people/sessions work in this repo:

1. **Keep master files current:** Whenever a feature, physics change, or design choice lands, update `GEMINI.md`, `DESIGN.md`, and `CHANGELOG.md` in the same commit.
2. **Test and release to `play/` first:** Run `npm run release` inside `Top Down/` (runs `npm test` and builds to `play/`). Only push if all tests pass.
3. **Stage only files you changed:** `git add <files>`, then `git commit -m "What changed" -- <files>`.
4. **Never** run `git add -A`, never switch branches, never `git reset`, never `git stash`, and never force-push.
5. **Push & monitor CI:** `git push origin main`, then `gh run watch`. GitHub Actions runs the entire test suite; the live GitHub Pages site updates only if all tests pass.

---

## 4. Directory Layout

```text
Top Down/ (repo root)
├── CHANGELOG.md               # Chronological log of every feature, change, and fix
├── DESIGN.md                  # Game design document (all design choices)
├── GEMINI.md                  # Technical, architecture, and workflow guide (this file)
├── README.md                  # Quick-start and release overview
├── MAPS.md / MAPS-NEXT.md     # Detailed track-by-track design notes & history
├── LIGHT.md                   # Lighting, glow, reflections, shadows, and detail spec
├── map-layouts*.mjs / .png    # Original track layout sketches
├── play/                      # Built static web app served on GitHub Pages
├── .claude/                   # Local backups, launch config, visual review captures
└── Top Down/                  # Application package root
    ├── index.html             # Single-page shell & HUD/menu DOM
    ├── package.json           # Scripts & dependencies
    ├── public/                # PWA icons, manifest.webmanifest, sw.js (offline cache)
    ├── src/                   # Game source code
    │   ├── bigair/            # Big Air mode: 6-jump course, physics, 3-judge scoring, stadium scene, HUD
    │   ├── cars/              # Procedural dirt-bike geometry, materials, wheels, kits
    │   ├── explore/           # Open-world island engine, biomes, jumps, traffic, police, jobs, crew
    │   ├── maps/              # Track layout data (12 tracks + index/groups)
    │   ├── scenes/            # Track 3D scene builders & custom landmarks
    │   ├── ui/                # Menus, showroom stage, podium, backdrops, themes, track thumbnails, fonts
    │   └── *.js / *.css       # Core simulation, rendering, audio, physics, networking
    ├── test/                  # 56 automated Node.js verification scripts
    └── tools/                 # measure.mjs (visual/perf benchmark) & tours.mjs (Explore pathfinder)
```

---

## 5. Module Reference

### Core Simulation & Physics (Pure Logic — Headless Testable)

- `src/sim.js` — `Race`, `step()`, `aiInput()`, `assist()`, `PACE`, `TUNE`, `SURF`, `DRIVERS`, `OWNER`, `DOTS`, `FIELD`.
- `src/track.js` — Spline track builder (`buildTrack`), sampling, surfaces, `locate()`.
- `src/shape.js` — Bike footprints (`FOOT`, `BIKES`, `GARAGE`), barrier inner faces (`faces`, `ISLAND`, `WALLS`), bodywork collision (`body`, `reach`, `lean`, `room`, `near`, `sink`, `touch`).
- `src/stats.js` — Bike ratings (`RATINGS`), off-road mitigation (`ROUGH`), jump landing soak (`SOAK`), `handling()`.
- `src/crash.js` — Bike-to-bike collision physics (`collide`, `apart`), `MASS`, knockdowns (`rollOver`, `tumble`, `rolled`), gap smacks/falls (`smack`, `plummet`), barrier breaches, `FALLS`/`SPILLS`.
- `src/jump.js` — Natural ramp takeoff, ballistic flight, landing strips (`strip`), `GRAVITY`.
- `src/bmx.js` — BMX mound profiles (`table`, `double`, `triple`, `low`, `roll`, `whoops`) and perfect-landing rhythm boosts.
- `src/tricks.js` — Air trick state machine (`TRICKS`, `FLIP`, `stunt`, `touchdown`, `poseOf`, `airLeft`, `showOff`).
- `src/verge.js` — Automatic open-verge calculation (`VERGE`) where level off-road ground exists.
- `src/routes.js` — Side-road / shortcut path following (`follow`, `earthen`).
- `src/veil.js` & `src/veil-view.js` — Hidden shortcut entrance covers, bursting, persistence (`find`, `foundOn`), and visuals.
- `src/gear.js`, `src/play.js`, `src/hazards.js`, `src/balls.js`, `src/things.js`, `src/wild.js`, `src/size.js` — Pickups, fast ground, track hazards (tilting tables, moving machines, pool balls, falling trees, animals), and resize rays.
- `src/luck.js` — Seeded deterministic RNG for shared multiplayer hazards.
- `src/rules.js`, `src/trial.js`, `src/tournament.js`, `src/layouts.js`, `src/records.js`, `src/progress.js`, `src/store.js` — Race rules, time-trial ghost recording/playback, cups, records, auto-invalidating/restretching saves, and safe storage fallback.

### Bikes, Riders & Rendering

- `src/cars/mx.js` & `src/cars/models.js` — The 10 motocross dirt bikes (`MX_STYLES` exported as `STYLES`).
- `src/cars/bikes.js` — Shared bike frame/fork/rider geometry, outfit projection, standing/sitting/trick poses (`POSES`, `BIG_TRICKS`, `HOLDS`).
- `src/cars/wheels.js` — Procedural spoked dirt-bike wheels (`dirt`, `dirtFront`) with brake discs and sprocket.
- `src/cars/kit.js` & `src/cars/art.js` — Procedural 3D primitives (`LITE` mobile LOD, `MOVE` shader animations) and 5-sided canvas livery/roughness/relief texture projector.
- `src/car.js` — `Fleet` renderer (instanced wheels, custom physical shader with animated suspension/rider poses/ragdoll bone skinning, hot boost embers) and `portraits()` menu thumbnail generator.
- `src/bones.js` & `src/ragdoll.js` — 10-bone rider skeleton and 10 ragdoll fall simulations (`Doll`, `LOOSE`, `GOES`).
- `src/main.js` — App bootstrap, main loop, camera controller (`moveCamera`, `lookDown`), event/FX dispatch, WebGL context-loss recovery.
- `src/view.js` & `src/gaze.js` — Camera view presets (`wide`, `close`, `rider`, `behind`) and free-look orbit/tilt with terrain clearance.
- `src/light.js`, `src/world-pass.js`, `src/final.js`, `src/lens.js`, `src/room.js`, `src/mirror.js`, `src/soft.js`, `src/flake.js`, `src/dust.js`, `src/calm.js`, `src/sky.js` — Lighting ceiling/glow system, single-pass post-processing, lens blur, environment reflection rooms, planar reflections, contact-hardening soft shadows, metallic paint sparkle, window dust, off-road calming, and horizon sky.
- `src/detail.js`, `src/ready.js`, `src/split.js`, `src/near.js`, `src/kept.js`, `src/phone.js` — Dynamic resolution/effect tiering (`Auto`, `Ultra`, `PHONE` ladder), parallel shader precompilation, spatial mesh splitting/culling, IndexedDB caching, wake lock & offline handling.
- `src/dirt.js`, `src/road.js`, `src/table.js`, `src/terrain.js`, `src/nature.js`, `src/foliage.js`, `src/plants.js`, `src/trestle.js`, `src/lava.js`, `src/mounds.js`, `src/fx.js`, `src/wake.js`, `src/drop-shadow.js`, `src/hints.js` — Procedural track geometry, earth shaders, particles, skid marks, water wakes, and hints.

### Audio & Music

- `src/synth.js`, `src/synth-moto.js`, `src/synth-maps.js`, `src/synth-jumps.js`, `src/synth-worker.js` — Procedural SFX, bike engines (`ENGINES`), and place ambience (`PLACES`) generated in Web Workers.
- `src/audio.js` — Web Audio mixer (`Sound`): 3-band RPM crossfading, rival doppler/panning, surface loops, one-shots, dynamic ducking.
- `src/songs.js`, `src/music.js`, `src/music-kit.js`, `src/music-worker.js`, `src/playlist.js`, `src/score.js` — Procedural music engine and adaptive playback.

### Multiplayer

- `src/link.js` — Server-less WebRTC P2P connection (`Link`) with ECDH/HKDF/AES-GCM encrypted signalling over two public MQTT WebSocket brokers (`VERSION = 47`).
- `src/friend.js` — Room state, 5-letter no-vowel codes, clock sync, rematch/score tracking.
- `src/duel.js` — Race state synchronization (25 Hz unreliable position packets + reliable event messages + host loose-object reconciliation).

### Big Air Mode (`src/bigair/`)

- `index.js` — `BIGAIR` map entry and `?map=bigair` URL check (`askedBigAir`).
- `course.js` — 6-jump straight alpine course (`COURSE`: 3 Medium + 3 Huge jumps), continuous terrain height/slope/surface profile, and raked boost strips before Huge kickers.
- `score.js` — 3-judge scoring (`JUDGES`: Mia · Style, Rex · Amplitude, Sloane · Execution), full trick combo breakdown, and `drift-bigair` personal-best storage.
- `run.js` — Headless `BigAir` simulation class implementing the `Race` interface (bike physics, Jump button, Base + Pro air tricks, bail recovery, autopilot).
- `scene.js`, `terrain.js`, `ramps.js`, `arena.js` — AAA 3D Big Air alpine stadium builder (sculpted terrain, detailed ramps with gold Medium / red Huge lip stripes & trusses, gantries, spectator stands, Judges' Tower, fireworks, and altitude-aware Behind camera).
- `board.js` & `bigair.css` — Live 6-jump progress strip (`#ba-strip`), full-combo landing callouts (`#wow`), and Judges' Scorecard styling on `#results`.

### Explore Island (`src/explore/`)

- `index.js`, `land.js`, `world.js`, `jumps.js`, `models.js` — Procedural island terrain (including alpine downhill ski slope, 456 m half-pipe, shrunk volcano with clear jump path, Red Canyon jumps & exits, wide coastal beach), roads, buildings, AI vehicles, 48+ named wide jumps (19.5 m ramps; Pipe Dream 13 m), knockable vanishing trees, 6 garages, and beach strand.
- `square.js`, `square-worker.js`, `ground-view.js`, `scene.js`, `garage-view.js`, `spot.js` — Chunked streaming terrain/foliage generation and rendering (with bounded streaming queue to prevent unrendered ground or frame stalls).
- `atmosphere.js`, `world-life.js`, `beacon.js` — Time-of-day cycle (Day / Sunset / Night / 240 s Cycle with night headlight & biome weather), living island wildlife/props, and map waypoint beacons.
- `shop.js` & `shop-board.js` — Garage Shop (`drift-shop`) with 9 purchasable/toggleable items (4 riding upgrades, 4 visual/audio flairs, and Map Drop anywhere fast-travel).
- `ride.js` — Free-roam physics (`step`, `Roam`, jump button `JUMP`, spawn point `SPOT`, softer low-speed bumps, self-centering steering).
- `trail.js` — Behind-the-rider camera controller.
- `crew.js` & `tours.js` — 5 roaming packs (9 independent riders) with precomputed cross-country tours; riders independently drop by near the player (up to 3 visitors, max 1 occasional jump follower), yield out of the player's lane, and leave after 2–4 actions before returning later.
- `traffic.js` — Island road traffic (~110 cars desktop, ~70 phone).
- `jobs.js`, `job-view.js`, `job-board.js`, `jobs.css` — 21 hexagon challenges (7 pizza, 5 jumps, 5 tricks, 4 sprint) and £ cash system.
- `police.js`, `police-view.js`, `police-board.js`, `police.css` — Parked/patrolling scaling police, chase AI, wanted stars, and BUSTED logic.
- `board.js`, `chart.js`, `words.js`, `explore.css` — Minimap, north-up atlas with filters/waypoints/Map Drop, and full-combo jump/trick/bail callouts.
- `together.js` — Drop-in P2P Explore co-op and host-managed rider/social sync.

### UI & Controls

- `src/controls.js`, `src/keys.js`, `src/trick-pad.js`, `src/fullscreen.js` — Keyboard, gamepad, smooth touch sticks, arrow-only trick stick + mobile PRO trick modifier button, gaze swipe, fullscreen.
- `src/hud.js`, `src/callouts.js`, `src/callouts-view.js`, `src/ui/layout.js` — In-race HUD, callouts, and drag-to-customise HUD editor.
- `src/ui/menus.js`, `src/ui/title-scene.js`, `src/ui/stage.js`, `src/ui/podium.js`, `src/ui/prizes.js`, `src/ui/lobby.js`, `src/ui/theme.js`, `src/ui/backdrops.js`, `src/ui/cups.js`, `src/ui/icons.js`, `src/ui/pictures.js`, `src/ui/sayings.js`, `src/ui/taps.js` — Menus, 3-bike studio top-menu scene (`title-scene.js`), interactive 3D bike showroom with reflections & idle hum, podium, and themes.

---

## 6. Critical Engineering Invariants & Gotchas

Breaking any of these causes subtle bugs or test failures:

1. **Keep the 10-bike index order identical everywhere:** `STYLES` (`src/cars/mx.js` via `models.js`), `FOOT` (`src/shape.js`), `OWNER` & `DOTS` (`src/sim.js`), `MASS` (`src/crash.js`), `CARS`/`ROUGH`/`SOAK` (`src/stats.js`), and `ENGINES` (`src/synth.js`) all index `0..9` in the exact same order. `test/cars.mjs` and `test/shape.mjs` enforce this. Menu display order uses a separate `LINEUP` array (`src/shape.js`) so Goldie, Xero, Blackout, and Klix appear first and Roosta last without disturbing `GARAGE` physics indices.
2. **Raise `VERSION` in `src/link.js`:** Increment `VERSION` (currently `48`) whenever network packets, vehicle indices, tracks, or race physics change so mismatched builds cannot connect. Any new synced rider state must also be added to `src/duel.js` and `src/explore/together.js`. Use `src/luck.js` instead of `Math.random()` for shared race hazards.
3. **16-attribute GPU vertex limit (`src/car.js`):** Bike body geometry uses up to 16 vertex attributes (including 8 rider pose/bone attributes under `#ifdef RIDER`). Instanced wheels omit `#ifdef RIDER` to stay under 16—exceeding 16 silently drops the entire mesh. Checked by `test/tricks.mjs`.
4. **Regenerate Explore tours after terrain/layout edits:** After moving any Explore jump, building, or road, run `node tools/tours.mjs` (rewrites `src/explore/tours.js`), then verify with `node test/crew.mjs`, `node test/explore.mjs`, and `node test/police.mjs`.
5. **Adding a new track checklist:**
   - Map data in `src/maps/<id>.js` and scene in `src/scenes/<id>.js`.
   - Register in `MAPS` and `GROUPS` (max 6 per group) in `src/maps/index.js`.
   - Add `600×375` WebP thumbnail (`< 90 KB`) at `src/ui/tracks/<id>.webp` and import in `src/ui/pictures.js`.
   - Add menu livery in `src/ui/theme.js`, ambient sound in `PLACES` (`src/synth-moto.js`), song mapping in `src/playlist.js`, and outdoor sky in `SKIES` (`src/sky.js`).
   - Run `npm run measure -- <id> --expose --shots pictures` and update `exposure`.
6. **Shader & post-processing rules:**
   - Use `...ADDS` from `src/light.js` instead of `THREE.AdditiveBlending` (plain additive blending corrupts the own-light alpha channel).
   - Add new full-screen effects inside `src/final.js` rather than adding extra passes (each full-screen pass costs ~1 ms on phones).
   - Register new shaders/passes in `src/ready.js` so they compile during the loading bar.
   - Never use `dFdx`/`dFdy` for fine procedural bump patterns (causes 2×2 pixel block artifacts); sample neighbours directly like `EARTH_BUMP` in `src/dirt.js`.
   - Keep `calm.js` blur blend ≤ `0.22` so off-road ground stays readable.
7. **Storage, caching, and offline resilience:**
   - `src/store.js` must remain the very first import in `src/main.js` (installs in-memory fallback if `localStorage`/`sessionStorage` is blocked or full).
   - `src/progress.js` hashes track road geometry (`laid()`) to auto-clear stale records when a track changes and auto-stretches times/ghosts when `PACE` changes.
   - `src/kept.js` caches portraits (`bikes` / `bikes-lite`) and terrain meshes in IndexedDB keyed by the built bundle filename.
   - `src/main.js`, `src/ghost-view.js`, and `src/ui/menus.js` automatically remap legacy saved bike indices `12..21` down to `0..9`.
   - `public/sw.js` caches `index.html` and hashed `assets/` for offline play.
8. **HUD customization contract:** Any new HUD element or pop-up must be added to `ITEMS` (and `SAY`) in `src/ui/layout.js` and centred with CSS margins—never `translate`, which is reserved for user drag offsets (`--hx`, `--hy`).
9. **Audio synthesis constraints:** Dry surfaces (`loam`, `turf`, `sand`, `roost`, `dirt`, `snow`) must use `grit()`, never `ping`/`clod`/`blub` (checked by `test/audio.mjs`). Repeated sounds must keep >10% energy in 200–2000 Hz (phone speakers) and <30% above 4 kHz (listening fatigue).

---

## 7. Performance & Detail Tiering (`src/detail.js`)

- **Desktop:**
  - **Auto** *(default)*: Native pixel size with all effects; upscales up to 2.25× during load if GPU has headroom. Drops resolution gradually before disabling effects if frames miss screen refresh rate, and runs a 1.5 s CPU-bound probe so it never blurs pointlessly when CPU-limited.
  - **Ultra**: Supersamples up to 4× native pixels with 2× shadow resolution, stepping down to native if needed and remembering per-track results in `drift-sharp`.
  - **High / Medium / Low**: Fixed tiers.
- **Mobile (`PHONE` ladder):** Starts light and steps up while the title screen shows; prioritizes crisp edges by dropping lens blur, planar reflections, and dust first, and applies mild sharpening (`uSharp`) when undersampled. On ≥110 Hz displays, locks cleanly to every second refresh (steady 60 fps) if full refresh cannot be held.
- **Scene Culling:** `split.js` partitions static scenery into frustum-culled chunks (coarser on desktop where draw calls dominate, finer on mobile); `near.js` culls moving crowds, animals, and breakables.

---

## 8. Test Suite Overview (`Top Down/test/`)

All 56 scripts run via `npm test` (headless Node.js, no browser required):

- **Bikes, Physics & Crashes:** `cars.mjs` (bike roster, stats, dirt handling, grid dressing), `shape.mjs` (bodywork bounds & non-clipping across all 12 tracks), `crash.mjs` (collisions, knockdowns, shields, breaches), `falls.mjs` (ragdoll stability & landing forgiveness), `tricks.mjs` (all tricks, flips, holds, combos, ghost/duel sync, 16-attribute shader check), `sizes.mjs`, `powers.mjs`, `squeeze.mjs`, `stuck.mjs`.
- **Tracks, Jumps & AI:** `sim.mjs` (all tracks build & full AI race finishes), `player.mjs` (quick/average/slow player simulation), `jumps.mjs`, `bumps.mjs` (BMX jumps, hills, whoops, rolls, solid impacts), `camber.mjs`, `verge.mjs`, `routes.mjs` (shortcut risk/reward), `veil.mjs`, `clear.mjs`, `hints.mjs`, `steps.mjs`, `groups.mjs`, `play.mjs`, `gear.mjs`, `balls.mjs`, `marbles.mjs`, `gifts.mjs`, `missed.mjs`, `field.mjs`, `moments.mjs`, `callouts.mjs`.
- **Big Air & Explore Island:** `bigair.mjs` (6-jump course geometry, all 10 bikes clearing/landing all jumps, 3-judge scoring & storage, menu/HUD wiring), `explore.mjs` (all 48+ jumps, half-pipe/ski slope, Red Canyon jumps, knockable trees, jump button, spawn point, water, chunk seams, robot roamers), `strand.mjs` (beach width & sand jumps), `crew.mjs` (independent roaming rider packs & garages), `jobs.mjs` (all 21 challenges & cash/fine economy), `police.mjs` (chase AI, stars, busted, off-road escape), `shop.mjs` (all 9 Garage Shop items, upgrades, flair toggles, Map Drop, scorecard & co-op social), `together.mjs` (co-op sync & error resilience).
- **Multiplayer, UI, Audio & Storage:** `duel.mjs`, `link.mjs`, `audio.mjs`, `music.mjs`, `detail.mjs`, `drawn.mjs`, `layout.mjs`, `touch.mjs`, `keys.mjs`, `settings.mjs`, `fullscreen.mjs`, `records.mjs`, `trial.mjs`, `tournament.mjs`, `restart.mjs`, `store.mjs`, `offline.mjs`.
