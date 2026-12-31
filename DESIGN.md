# Top Down — Game Design Document

Every design choice for **Top Down**: vision, game modes, bikes, controls, camera, tracks, open-world island, lighting, visuals, and audio. For technical architecture, commands, testing, and release rules, see `GEMINI.md`.

---

## 1. Vision & Core Identity

**Top Down** is a 3D arcade motocross dirt-bike racer and open-world stunt sandbox built for desktop and mobile browsers.

- **Dirt bikes only:** All selectable cars have been removed. Every playable vehicle is a modern off-road dirt bike with animated suspension, rider leaning, air tricks, and ragdoll spills. (Traffic cars, vans, lorries, buses, and police cars still exist as AI world vehicles on the Explore island.)
- **Game pace:** Everything that moves—bikes, jumps, hazards, and physics—runs at a shared pace (`PACE = 0.975` in `src/sim.js`, slowed by 25% from `1.3` on 28 December 2026). Laps and countdowns remain in real seconds, and old saved times auto-stretch to stay fair.
- **Immediate readability:** Calm surroundings, distinct earth colours per track, oversized bikes (1.5× scale) with bold rider kits, and zero mid-race text pop-ups so the road and riders are always the first thing the eye sees.
- **Desktop and phone parity:** Plays smoothly with keyboard, gamepad, or touch controls, scaling visuals automatically to hold steady frame rates.

---

## 2. Game Modes

| Mode | Description | Key Rules |
|---|---|---|
| **Explore** | Free-roam ~3.0 × 2.8 km open island (`src/explore/`) | No road rules, no laps, no finish line. 48+ wide named jumps, ~85 beach sand jumps, alpine downhill ski slope & 456 m half-pipe, 6 garages + Garage Shop (9 items), 5 independent roaming rider packs, 21 cash challenges, scaling police chases, day-night cycle, map waypoints/beacons, custom spawn point, and optional co-op with a friend. |
| **Race** | Single race on any of the 12 active tracks | 6 riders on the grid (you + 5 computer rivals). Selectable rival difficulty (**Relaxed**, **Normal**, **Ruthless**) and custom lap counts (`1, 2, 3, 4, 5, 7, 10`, or track default). |
| **Big Air** | Solo 6-jump stunt run judged out of 10 (`src/bigair/`) | 1 rider on a straight alpine jump line mixing **Medium** and **Huge** jumps (Warm-Up Table, Ridge Kicker, Canyon Mega, Step-Down Bowl, Skyline Launch, Colossal Finale) with raked boost strips before the mega ramps. Press **Jump** at the lip and throw flips/tricks in mid-air; 3 judges (**Mia · Style**, **Rex · Amplitude**, **Sloane · Execution**) score your run out of **10.0** at the end, saving your personal best (`drift-bigair`). |
| **Race a Friend** | Peer-to-peer multiplayer (no central server) | Share a 5-letter code or invite link. Host picks track, optional 4 computer rivals, or switches to **Explore Together** on the open island. Loser starts ahead next race. |
| **Tournament** *(off for now)* | 5 cups × 4 races (`ON = false` in `src/tournament.js`) | Paper, Tin, Egg, Tea, and Gold Cups with 9-rider grids, points leaderboard, podium prize-giving, and highlights reel. Kept intact and tested in case it is switched back on. |

---

## 3. The 10 Motorbikes & Riders

Every playable vehicle is a dirt bike defined in `src/cars/mx.js` (exported as `STYLES` from `src/cars/models.js`).

### Bike Balance & Roster

Ratings run from **1 to 5** (3 is average), and every bike's five stats (**Speed**, **Launch**, **Grip**, **Boost**, **Weight**) sum to exactly **15** so no single bike dominates. Every bike also carries off-road rough-surface resistance (`rough`: 60%–80% penalty reduction) and jump landing forgiveness (`soak`: 1.5–3.0).

| # | Name | Engine | Look & Identity | Speed | Launch | Grip | Boost | Weight | Rough | Soak | Owner |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | **Trixy** | 450 4-stroke (twin pipe) | Works bike in metallic green, #1 | 5 | 4 | 3 | 2 | 1 | 0.65 | 3.0 | Minty |
| 1 | **Roosta** | 450 4-stroke | Rally bike in pearl white/slate with twin-lamp fairing tower & handguards, #13 | 3 | 5 | 4 | 2 | 1 | 0.60 | 2.5 | Skipper |
| 2 | **Xero** | 450 4-stroke | Candy red powerhouse, all shove off the line, #7 | 4 | 5 | 2 | 3 | 1 | 0.70 | 3.0 | Turbo Tina |
| 3 | **Scrub** | 250 4-stroke | Metallic blue with white mudguards, balanced all-rounder, #21 | 3 | 4 | 4 | 3 | 1 | 0.75 | 3.0 | Sidewind |
| 4 | **Klix** | 250 2-stroke | Metallic magenta/black, loud pipe, huge boost punch, #5 | 4 | 3 | 2 | 5 | 1 | 0.70 | 2.5 | Bubbles |
| 5 | **Bermo** | 125 2-stroke | Metallic yellow, smallest/lightest frame, sharpest cornering, #4 | 2 | 4 | 5 | 3 | 1 | 0.80 | 3.0 | Citrus |
| 6 | **Pinned** | 350 4-stroke | Metallic silver on black steel frame, steady flat-out pace, #31 | 3 | 3 | 4 | 4 | 1 | 0.60 | 1.5 | Skipper |
| 7 | **Helix** | Electric | Metallic violet/teal, silent whine, instant torque, no exhaust pipe, #9 | 4 | 4 | 4 | 2 | 1 | 0.75 | 3.0 | Grapes |
| 8 | **Goldie** | 450 4-stroke | Metallic gold on black frame, top straight-line speed, #3 | 5 | 3 | 3 | 3 | 1 | 0.65 | 3.0 | Citrus |
| 9 | **Blackout** | 300 2-stroke | All-black stealth bike and rider, #99 | 4 | 2 | 4 | 4 | 1 | 0.70 | 2.5 | Marmalade |

### Drivers & Grid Rules

- **9 Drivers:** `You`, `Turbo Tina`, `Sidewind`, `Bubbles`, `Citrus`, `Marmalade`, `Minty`, `Grapes`, `Skipper`.
- **Distinctness:** Every bike has a unique map dot colour (`DOTS`). Drivers who own two visually similar bikes (**Skipper**: Roosta white / Pinned silver; **Citrus**: Bermo yellow / Goldie gold) bring only one per race so lookalikes never share a grid.
- **Scale & Animation:** Bikes are drawn at 1.5× model scale so they read clearly from the overhead camera. They lean into bends, level themselves automatically upon leaving a jump lip (only deliberate tricks tilt them in mid-air), compress forks and rear swingarm over bumps/landings, accumulate dynamic mud/exhaust heat, and animate riders standing on pegs, sitting forward in turns, extending their inside leg, performing air tricks, and separating into full skeletal ragdolls on falls.
- **Bike Picker & Showroom (`LINEUP` in `src/shape.js`, `src/ui/stage.js`):** The bike picker displays bikes in curated visual order (**Goldie, Xero, Blackout, Klix** first; **Roosta** last) without changing internal physics indices `0..9`. Showroom previews feature bespoke AAA works detail, studio floor reflections, clean visors, subtle idle engine hum with planted tyres, names raised above the helmet, and a centred 5-row stats card.
- **Top Menu (`src/ui/title-scene.js`):** Displays three real 3D bikes racing away in formation over a clean studio gradient instead of a noisy live race preview.

---

## 4. Controls, Handling, Tricks & Crashes

### Controls

- **Keyboard:** Arrows or WASD to steer, go, and brake/reverse; `Space` or `E` to use pickup (tracks) or jump (Explore); `C` to cycle camera view; `Q` to set/clear spawn point (Explore); `R` (hold on tracks, tap in Explore) to restart/respawn; `Esc`/`P` to pause; `M` mute; `F` fullscreen; `I` FPS display. All driving keys are rebindable in Settings (`src/keys.js`).
- **Touch / Mobile:** Left-thumb virtual steering stick, right-thumb Go & Brake pedals, pickup/jump button above pedals, optional **Automatic Go**, and haptic vibration toggle.
- **Gamepad:** Full controller support (stick steering, triggers/buttons for go/brake/use/jump, `Select` spawn point, `Y` reset).

### Handling & Catch-Up

- **Sliding & Drifting:** Turning hard at speed builds drift, widening yaw while conserving ~42% of lost lateral speed as forward momentum.
- **Straight-line run:** Holding steady full throttle builds extra top speed (`TUNE.straight = 9`).
- **Gentle Catch-Up (`CATCH`):** Activates gradually between 90 and 420 units behind (small speed nudges only—fades out before anyone catches up so it never hands out unearned wins).
- **Steering Sensitivity & Help:** Adjustable 1–10 Steering Sensitivity slider (default 5 at a smooth 0.38×, ranging from 0.05× ultra-calm at 1 up to 1.75× razor-sharp at 10, with crisp self-centering on release) and 0–10 Steering Help slider in Settings. All Settings sliders (volume, music, engines, effects, callouts, sensitivity, help, camera shake, lens blur) and Customise HUD sliders (size 1–10, transparency 0–10) use discrete notched 0–10 or 1–10 steps.

### Air Tricks & Flips (`src/tricks.js`)

In the air on mobile, a clean arrow-only **trick stick** (no instruction words) replaces the pedals alongside a pop-up **PRO** button on the left; on desktop/gamepad, dedicated trick controls apply without interrupting driving inputs. Landed trick pop-ups always list every trick and flip in the combo (including spin degrees such as `360!`/`720!` and named multi-flips like `Double Flip + No Hands`).

- **Flips:** Hold **Up** (frontflip) or **Down** (backflip) and release in time to land level. Cleaner landings and multiple rotations pay larger landing speed boosts (double flip needs ~1.6 s air; triple flip needs ~2.3 s).
- **12 Base Tricks:** Push the trick stick 1–3 times in a direction (quick-tapping Up or Down fires a single trick while holding Up or Down flips):
  - **Left:** 1× 360 Left spin (0.7 s; hold for 720/1080), 2× Whip (0.5 s), 3× Triple tailwhip (0.9 s)
  - **Right:** 1× 360 Right spin (0.7 s; hold for 720/1080), 2× No hands (0.55 s), 3× Superman (0.9 s)
  - **Up:** Quick-tap 1× Lazy boy (0.66 s; hold for Front flip), 2× Kiss of death (0.64 s), 3× Rider flip (0.9 s)
  - **Down:** Quick-tap 1× Heel clicker (0.66 s; hold for Backflip), 2× Seat grab (0.62 s), 3× Bike flip (0.9 s)
- **12 Pro Tricks (Hold Spacebar / Mobile PRO button / Controller Left Trigger):** Holding **Spacebar** on keyboard, the pop-up **PRO** button on the left side of mobile screens, or **Left Trigger** on a controller shifts the trick stick into the cyan **PRO** bank for 12 additional stunts across all 4 directions (1–3 pushes):
  - **Left:** 1× Barrel roll Left (0.72 s; hold for Double/Triple), 2× Nac-nac (0.62 s), 3× Indian air (0.88 s)
  - **Right:** 1× Barrel roll Right (0.72 s; hold for Double/Triple), 2× Can-can (0.62 s), 3× Hart attack (0.88 s)
  - **Up:** 1× Cordova (0.66 s), 2× Tsunami (0.74 s), 3× Body varial (0.9 s; hold for extra 360s)
  - **Down:** 1× Rock solid (0.68 s), 2× Cliffhanger (0.74 s), 3× Bike surf (0.86 s)
- **Holding & Linking:** Hold the final push to extend a pose or keep spinning for extra boost (turns red when it is time to let go). Link multiple tricks in one jump—or trigger a trick mid-flip—for a 1.25× combo multiplier (capped at 1.5 s boost). Across a row of jumps, trick boosts bank until the final landing so you do not overshoot the next ramp.
- **Botched Landings:** Landing near completion causes a wobble; landing midway through a trick or flip throws the rider off.

### Crashes & Ragdoll Falls (`src/crash.js`, `src/ragdoll.js`)

- **No explosions:** Hitting walls or solid objects bounces you off and costs speed—never blows you up.
- **Hard landings:** On race tracks, landing flat from huge drops costs speed but no longer knocks the rider off. In Explore, extreme impacts (`> 66 + soak`) still unseat the rider.
- **Knockdowns & Ragdolls:** Heavy side shunts, botched tricks/flips, hitting the far face of a gap (`splat`), or falling into a chasm (`flap`) lay the bike down and launch the rider into one of 10 skeletal ragdoll spills (`bars`, `towed`, `cartwheel`, `dart`, `skip`, `runner`, `rocket`, `ball`, `flap`, `splat`) with no two consecutive repeats, then smoothly return the rider to the saddle.
- **Shield & Recovery:** A Shield absorbs one hit/knockdown. Falling off the course or missing an open-ground exit quietly respawns the bike with brief blinking invulnerability.

---

## 5. Camera, Settings & HUD Design

- **Four Camera Views (`src/view.js`):**
  1. **Wide** *(Explore default)*: Shows ~1.4 s ahead driving up-screen, 1.3 s sideways, 0.8 s downward.
  2. **Close** (`0.68×` distance): Closer action framing.
  3. **Rider** (`0.47×` distance): Intimate, nearly double-size bikes.
  4. **Behind** *(Race default)*: Rides behind the rider, turning with heading and looking lower towards the horizon.
- **Countdown & Finish:** Always pull out to Wide view so start lights and finish celebrations are fully visible.
- **Jump Look-Ahead:** Before gaps longer than 24 units or drops over 10 units, the camera leans toward the landing zone and pulls back slightly so you always see where you will land before leaving the lip.
- **Free Look (`src/gaze.js`):** Drag with mouse, swipe empty screen space, or slide your Go thumb upward off the Go button (keeping throttle down) to orbit around the rider and tilt from straight overhead down to the horizon. Automatically rises to clear hills and fades in the sky/horizon haze (`src/sky.js`) when looking low.
- **Settings Menu (`src/settings.js`, `src/ui/menus.js`):** Organised with **Graphics** at the top across five flush-stacked, distinctly shaded sections with zero layout gaps (**Graphics**, **Sound**, **Driving & Sensitivity**, **Camera**, **Explore**) and two balanced columns on landscape mobile. Default settings match active play preferences: **Graphics Ultra** (auto-steps down if needed; High on touch), **Show frame rate ON**, **Race camera Behind**, **Explore camera Wide**, and **Camera shake 2/10**.
- **HUD Focus & Typography:** Mud-splattered capital display lettering (`Rubik Dirt`) paired with solid bold numerals (`Rubik Solid`) for race position and cash. All HUD elements and pop-ups default to **3/10 transparency** (`DEFAULT_CLEAR = 0.27`, opacity `0.73`), and countdowns, callouts, FPS readout, job prompts, and wanted stars sit away from the top-centre of the screen so upcoming jumps stay completely clear. Players can move, resize, and adjust transparency of every HUD element and pop-up separately in **Customise HUD** (`src/ui/layout.js`).

---

## 6. Track Design Rules (The 26 Rules)

All tracks follow the design contract originally established in `MAPS.md`:

1. **Race through and over landmarks, not around them.** Jumps beat tunnels; use open arches where possible.
2. **Leave the road once per lap.** Wide (~45–50 each side) open-ground stretch offering a clear choice around one central landmark: shorter & slippery vs. longer & sure, finishing within ~0.5 s of each other. First lap (and after a miss) shows faint guide arrows (`src/hints.js`).
3. **One big idea per map**, understood in one lap with zero reading.
4. **Short, replayable laps:** 32–60 seconds (Island circuit is the longest at ~80 s).
5. **Two hidden shortcuts per active track (Veiled Side Roads):**
   - Entrance looks closed—earth bank continues across and loose cover (`grass`, `leaves`, `autumn`, `brush`, `snow`, `dust`, `crumbs`, `chalk`, or `light`) hides the mouth. Riding through bursts it at zero speed penalty; it closes again ~6 s after riders leave.
   - Exit stays open as a visual clue and rejoins at a shallow angle with ≥40 clear road after it.
   - Hidden from minimap and track menu until you ride past the midpoint; once found, remembered permanently on that device.
   - Saves 1–4 seconds and contains rewards (pairs of upgraded pickups, fast ground, jumps, smashables).
6. **Fair warning & racing up the screen:** Fast stretches and hard corners run upward or sideways (at least 37% of fast parts going up—Pool table's 37% is the floor); downward stretches stay gentle.
7. **Short hidden stretches:** Roofs/bridges hide the bike for ≤1.3 s, curve gently, and contain no hazards or solids.
8. **Calm visuals & ≤3 surfaces:** Distinct colour, sound, and grip per surface; off-road surroundings are desaturated and softened (`src/calm.js`).
9. **Last-lap surprise:** One signature event triggered by the leader on the final lap.
10. **Thumbnail identity:** Each track has a signature earth colour, lighting mood, and silhouette recognisable at a glance.
11. **Bespoke start and finish:** Theme-matched start lights (e.g., fried eggs on Breakfast table) and finish celebration.
12. **Reactive world:** Smashable props and scattering crowds/animals (max 5 pairs of roadside knockables per lap; centre of road stays clear).
13. **No mid-race pop-ups:** Only countdown and finish words appear over races.
14. **Plain physics jumps:** At least 3 jumps per lap using natural ramps and gravity (no artificial launchers). Big jumps include pale landing strips rewarding 40–45 speed (flat-out is slightly too fast) and soft vertical drop shadows (`src/drop-shadow.js`). At least 3 flights of ≥1 s per lap for tricks.
15. **Motocross packed-earth road (`dirt`):** Every active menu track uses patchy packed earth (`loam`) with soft banked berms, two-tone foam blocks on outside bends and jump lips, and side planks on elevated stretches.
16. **Verticality, BMX jumps & rhythm:** At least 40 units of climb per lap across ≥3 hills (aiming for 100–140 like Island/Breakfast). Jumps or bump rows every 3–4 seconds (`table`, `double`, `triple`, `low` hops, broad `roll`s, and `whoops`). Steep drops get short gaps and ≥150 straight runout slopes (up to 18°).
17. **Banked bends (`camber`):** 80–170 units long, 0.32–0.42 lean, kept clear of jumps/forks/spills.
18. **Overtaking zones (`wide`):** Road widens to ~1.5× at least once per lap.
19. **Open verges (Rule 26):** Wherever level ground sits beside the road, barriers are removed so riders can run wide up to 14 units off-track at reduced speed (~32 vs 46) and smoothly rejoin. Bridges, cliffs, tunnels, and table drops remain rigid.
20. **Clean start:** Zero pre-drawn tyre marks or ruts until bikes make them.
21. **Bodywork-accurate collision:** Walls, props, and bikes collide against true bodywork dimensions (`src/shape.js`) so nothing clips or sinks.
22. **Pickups & Fast Ground:** Pickups appear in roadside pairs (5 units off-centre) giving random powers (**Turbo**, **Oil**, **Shockwave**, **Rocket**, **Shield**; side roads biased to Turbo/Rocket/Shield). Fast ground uses raked arrow-shaped earth grooves that accelerate you across their length and carry a 1 s boost after.
23. **Tabletop tilting:** Indoor tabletop tracks (Breakfast table, Pool table) periodically tilt the whole table and camera view.

---

## 7. Track Roster

### Active Tracks (12)

| Group | Track | Earth Colour | Big Idea & Signature Moment |
|---|---|---|---|
| **Circuits** | **Island circuit** | Brown loam | Coastal island loop with barn, railway, snowfield, beach wreck, and falling last-lap tree. |
| **Circuits** | **Ultra** | Black-on-white / white-on-black | Minimalist monochrome figure-of-eight with banked turns and a last-lap black/white colour swap; intentionally silent. |
| **Circuits** | **Jungle** | Orange earth | Valley circuit through temple and stone gate, waterfall leap, and river-bed open stretch around a stone head. |
| **Circuits** | **Snow pass** | Dark brown earth | Hairpin mountain climb into a 22-unit ski jump drop and frozen lake choice (deep snow vs. slippery ice). |
| **Circuits** | **Red canyon** | Rust-red earth | Fast corkscrew loop passing under itself, canyon leap, and dry lake around a rock needle. |
| **Circuits** | **Garden at night** | Dark soil | Moonlit night race by headlight, fireflies, solar lamps, grass that flattens over laps, and last-lap sprinklers. |
| **Adventures** | **Big dipper** | Brown earth + white boards | Rollercoaster lift hill (78 up) on wooden trestles, big plunge, and beach open stretch around a helter-skelter. |
| **Adventures** | **Treehouse** | Brown earth + plank posts | Climb 70 up around a giant oak into the treehouse, then a 70-unit leap to the forest floor and giant toadstool. |
| **Adventures** | **Volcano** | Black ash | Spiral 90 up to the crater rim, leap across molten lava, and plunge over the road below past a giant skull. |
| **Adventures** | **Moon base** | Grey moon dust | Climb 50 round a lunar crater rim, leap 50 to the crater floor around the lander, and watch the last-lap rocket launch. |
| **Dining** | **Breakfast table** | Chocolate brown | Tilting Sunday tabletop: through the loaf and newspaper tent, into the fruit bowl, off the table to the bench, last-lap falling cereal box. |
| **Games** | **Pool table** | Sandy brown | Live cue-ball break at race start scatters 15 physics balls differently every race; armchair drop-off and last-lap chasing 8-ball. |

Full track-by-track design notes and history live in `MAPS.md`.

---

## 8. Explore: The Open Island Design

An unscripted ~3.0 × 2.8 km island (`src/explore/`) built procedurally from mathematical terrain functions (`land.js`).

- **Biomes & Landmarks:** Town streets, farms & barns, woods, snow mountains (Big Whites) with a mountain downhill ski slope and 456 m half-pipe, shrunk volcano crater (Mount Grumble) with cleared jump path, desert dunes & Red Canyon (with extra canyon jumps & exits), quarry, international airport with jets/hangars, river, ponds, pier, islets, living wildlife/world details (`world-life.js`), and a ~100 m wide flat coastal beach (**The Strand**).
- **Time of Day & Atmosphere (`atmosphere.js`):** Selectable **Day**, **Sunset** (golden hour), **Night** (with dynamic bike headlight), or **Cycle** (smooth 240-second full day/sunset/night rotation) plus subtle biome weather particles.
- **Jumps:**
  - **48+ Named Jumps** (`jumps.js`) with wide 19.5 m ramps (50% wider than classic tracks; `Pipe Dream` stays 13 m to fit the half-pipe), clearer roadside signboards colour-coded by difficulty: **1 Green** (Easy), **2 Gold** (Flat out), **3 Orange** (Exact speed), **4 Blue** (Needs boost arrows), **5 Red** (Impossible / never made).
  - **~85 Beach Sand Jumps** (doubled height) in rows along the strand (plus 4 named strand jumps) made of darker packed sand, plus 200+ wide inland dirt mounds.
  - **Jump Button (`Space` / `X` / phone button):** Tap for a quick hop, hold up to 0.22 s for extra lift, or time at ramp lips for extra distance—tuned so Tier 5 jumps stay strictly impossible.
  - **Clean Runouts:** Trees and buildings automatically stay 165 m clear after named jump landings and 55 m after small mounds.
- **Destructibles, Low-Speed Bumps & Water:** Shallow water (river, ponds, coastal shelf) is rideable with splashes; water deeper than 1.5 m resets you. Small trees (which vanish cleanly when knocked down) and all cacti knock over at zero speed cost, and low-speed collisions feel soft and forgiving.
- **Riders to Find (`crew.js`):** 5 roaming packs (9 riders total) ride across the island and drop by near you independently (up to 3 at a time). When visiting, each rider does their own thing around you—hitting nearby jumps, spinning donuts, cruising close by, or occasionally following you over 1–2 jumps (at most one follower at a time)—while actively yielding out of your lane, then heading off after a few actions before returning later.
- **Garages & Garage Shop (`garage-view.js`, `shop.js`, `shop-board.js`):** 6 roadside workshops marked with spanner icons on the map. Roll slowly into the painted front box to swap bikes or open the **Garage Shop** (`drift-shop`), spending earned island cash on 9 toggleable items:
  - **Upgrades:** Soft Shocks (£120), Quick Hop (£150), Turbo Tank (£180), Off-Road Knobbies (£200).
  - **Flair:** Party Horn (£60), Gold Smoke (£80), Landing Fireworks (£90), Neon Trail (£110).
  - **Map Convenience:** Map Drop (£250 — tap anywhere on the big map to fast-travel there).
- **Hexagon Challenges & Cash (`jobs.js`):** 21 glowing ground hexagons across four types (£1,605 total first-time payout):
  - **7 Pizza Runs** (timed deliveries to landmarks; fast-travelling >80 m fails the run).
  - **5 Jump Challenges** (land N jumps ≥15 m, mega-jumps, or different named jumps).
  - **5 Trick Challenges** (backflips, Supermans, multi-trick combos, or varied tricks).
  - **4 Sprint Runs** (timed point-to-point bursts across the island).
  - **Economy:** Full £ payout on first win, 25% on repeat completions, and a **25% fine** of potential payout on failure, quit, or fast-travel (cash never drops below £0).
- **Police Chases (`police.js`):** 8 parked patrol cars (`POSTS`) and 5 cruising patrol cars (`BEATS`). Bumping one triggers a scaling pursuit with up to **6 wanted stars** (1 per chasing car + 1 per close car). Police are faster on tarmac (`top: 50`), slower off-road (`0.84×`), and tire after 30 s. Escape all chasers for 4 s to earn **£80**. Get penned in (2 cars within 15 m for 3 s, or 1 car if nearly stopped, after an 8 s grace period) and you are **BUSTED**, losing **£80** (capped at your cash).
- **Navigation, Maps, Waypoints & Spawn Point:**
  - **Minimap:** Rotates with camera heading; 5 zoom levels.
  - **Atlas (Big Map):** North-up view with fast travel (to jumps, or anywhere once **Map Drop** is bought), custom map waypoints with 3D sky **Beacons** (`beacon.js`), and 3 saved visibility filters (**Jumps**, **Challenges**, **Points of interest**). Essential markers (you, friend, spawn flag, active pizza/sprint target, chasing police) are never hidden.
  - **Spawn Point (`Q` / flag):** Drop anywhere dry/safe (remembers position, heading, and speed). Tap `R` / reset arrow to snap right back for repeated jump attempts; tap `Q` on top of it or fast-travel to pick it up.
- **Explore Together (`together.js`):** Seamless drop-in co-op with a friend; host simulates roaming rider packs and co-op social cues while each player has local traffic, challenges, shop upgrades, and spawn points.

---

## 9. Visual, Lighting & Menu Design

Full lighting rules live in `LIGHT.md`. Key design standards:

- **Consistent Brightness:** Measured round every track (`npm run measure`): **110–150** in daylight, **85–120** under lamps, **70–100** at night; **Glare < 0.3%**; **Burnt out < 0.3%**.
- **Six-Step `GLOW` Scale (`src/light.js`):** `inner` (0.15), `indicator` (0.4), `sign` (0.9 — no halo), `lamp` (1.6 — halo starts), `flame` (2.6 — brightest steady), `flash` (4.0 — momentary ceiling). A thing's own glow is never double-lit by room lights.
- **Post-Processing & Material Effects:** Single combined final pass (`final.js`) for ACES filmic tone mapping, 1080p-normalized bloom halo, and tilt-shift miniature lens blur (adjustable slider in Settings). Paired with planar reflections on wet/glossy surfaces (`mirror.js`), contact-hardening soft shadows (`soft.js`), track-matched environment reflection rooms (`room.js`), metallic paint flake sparkle (`flake.js`), and sunbeam window dust motes (`dust.js`).
- **Showroom & Menus (`src/ui/`):** Bold racing-enamel flood colours, three curved livery stripes sweeping between screens, interactive 3D bike turntable with custom graphic backdrops (`roundel`, `roost`, `burst`, `table`, `zigzag`, `berm`, `pines`, `whoops`, `chevrons`), and animated podium celebrations.

---

## 10. Audio & Music Design

- **100% Procedural Sound (`src/synth.js`, `src/synth-moto.js`, `src/synth-maps.js`, `src/synth-jumps.js`):** Zero external audio files. Generated in background Web Workers while menus display.
- **Bike Engines:** 9 distinct 4-stroke and 2-stroke single-cylinder dirt-bike engines plus 1 electric motor (Helix), each synthesized across 3 RPM bands on and off throttle for smooth crossfading, plus gear clicks, lift-off exhaust pops, rev limiter when pinned, and pitch scaling for size effects.
- **Surfaces & Impacts:** Earth (`loam`), grass, sand, and snow use unpitched granular grit (never pitched blips, which sound like water). Repeated race sounds are rolled off in high frequencies to stay comfortable while remaining audible on phone speakers (200–2000 Hz midrange presence).
- **Place Ambience:** Every active track except Ultra (deliberately silent) has a tailored ambient bed and occasional distant calls (`PLACES` in `src/synth-moto.js`).
- **Procedural Soundtrack (`src/songs.js`, `src/playlist.js`):** 9 generated tracks across 3 styles (**Trip hop**: Smoke ring, Nightshade, Whiteout; **Trap**: Dust devil, Magma, Low gravity; **EDM**: Salt air, Blackout, Undergrowth), selectable as **Suits the track** (default) or locked to one genre. Music ducks/muffles slightly during long air time and steps up in intensity on the final lap.
