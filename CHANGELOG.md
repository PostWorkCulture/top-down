# Top Down — Changelog

Chronological log of every major feature, design change, tuning pass, and fix built in **Top Down** (newest first).

---

## 2026-12-31

- **Full bug audit, 13 fixes & live browser playtest (`VERSION = 47`):**
  - **Big Air (`src/bigair/run.js`, `src/bigair/bigair.css`):** Clamped steep open-gap landing walls so short landings no longer catapult riders 80–200 m upward; expanded takeoff detection to the full kicker ramp so early Jump presses still score; cleared `c.fluffed` on landing and moved `touchdown()` ahead of sweet-landing bonuses so botched tricks never trigger perfect-landing boosts; fixed `#wow` hide selector.
  - **Tricks & Customise HUD (`src/trick-pad.js`, `src/ui/layout.js`, `src/style.css`):** Fixed keyboard `keyWay` leak that triggered unintended flips when linking sideways tricks from held double/triple Up/Down tricks; made `#ba-strip` and `#pin-bar` visible and draggable in Customise HUD and stopped Big Air's touch Jump button from being overwritten with a rocket icon.
  - **Graphics, Rendering & Progress (`src/detail.js`, `src/car.js`, `src/ui/menus.js`, `src/ui/title-scene.js`, `src/progress.js`):** Fixed Auto-graphics CPU probe clamping `0.35×` up to `0.72×`; zeroed/preserved wheel matrices in `Fleet.sort()` so culled Explore bikes never leave floating wheels; made `TitleScene` lazy and capped at 3.2M pixels to avoid unused VRAM in Explore/Big Air; included `drift-shop` and `drift-cuts` in Clear all progress.
  - **Explore Island (`src/explore/world.js`, `src/explore/ride.js`, `src/explore/jumps.js`, `src/explore/ground-view.js`):** Cleared scattered mounds overlapping Red Canyon exit trails (`canyon-me`); fixed half-pipe vert coping launch ignoring its `24 m/s` vertical speed cap; smoothed `Cold Shoulder` (`glide: 1`, `hk: 11`, `flat: 0`, `q: 0.34`) so all 10 bikes clear it from fast-travel and standstill; prevented terrain streaming `soon`-square thrashing, stopped `drop()` from deleting the shared index buffer, and re-queued failed worker squares so `fill()` cannot hang.
- **Settings cleanup, race-focus HUD & new defaults:**
  - Reorganised the Settings menu with **Graphics** at the top and five flush-stacked, distinctly shaded sections (**Graphics**, **Sound**, **Driving & Sensitivity**, **Camera**, **Explore**) with zero gaps across desktop, landscape mobile, and portrait mobile (`src/settings.js`, `src/ui/menus.js`, `src/style.css`).
  - Updated default settings to match active play: **Graphics Ultra**, **Show frame rate ON**, **Race camera Behind**, **Explore camera Wide**, and **Camera shake 2/10**.
  - Moved HUD text, callouts, FPS readout, job prompts, and wanted stars out of the top-centre of the screen so upcoming jumps stay clear, and enabled **3/10 HUD transparency** (`0.27`) by default across all HUD elements (`src/ui/layout.js`, `src/style.css`, `src/callouts.css`, `src/explore/*.css`, `src/bigair/bigair.css`).
- **`dccdc85` — Fix Explore terrain streaming queue flood:** Bounded chunk streaming requests in `src/explore/ground-view.js` so fast riding never drops or leaves ground tiles unrendered.
- **`2f81294` — Red Canyon expansion, knockable vanishing trees & softer low-speed bumps:** Added extra Red Canyon jumps and clean exits, made knockable trees vanish cleanly on contact, and softened low-speed bump physics (`VERSION = 46`).
- **`6e04766` — Quick-tap Up/Down base tricks:** Mapped quick-tap Up to **Lazy boy** and quick-tap Down to **Heel clicker** while keeping hold Up/Down for Front/Backflips (`VERSION = 45`).
- **`0d93c47` — Top menu 3D studio scene:** Replaced `title-bg.js` with `src/ui/title-scene.js` rendering 3 real 3D bikes in formation racing away over a clean studio gradient.
- **`446a8b4` — 12 Pro air tricks:** Added 12 Pro tricks (Barrel roll L/R, Nac-nac, Indian air, Can-can, Hart attack, Cordova, Tsunami, Body varial, Rock solid, Cliffhanger, Bike surf) via Spacebar / mobile **PRO** pop-up button / controller Left Trigger (`VERSION = 44`).
- **`66102a8` — Eliminate desktop FPS drops & freezes:** Removed frame stalls during jumps, tricks, and Explore chunk streaming.
- **`c39f8b8` — Friendly independent Explore riders, calmer steering & 50% wider Explore jumps:**
  - Rebuilt Explore rider visits (`crew.js`) so up to 3 independent riders drop by, hit nearby jumps/donuts/cruises, follow over at most 1–2 jumps (max 1 follower at a time), yield out of the player's lane, and leave after 2–4 actions before returning later.
  - Lowered Steering Sensitivity scale (`settings.js`) to `[0.05..1.75]` with 5/10 at `0.38×` and crisp self-centering on release.
  - Widened Explore named ramps (13 m → 19.5 m; Pipe Dream kept at 13 m), roofs/ferries/piers, beach sand jumps, and dirt mounds by 50%, and regenerated `tours.js`.

## 2026-12-30

- **`f1b09f8` — Mountain ski slope, 456 m half-pipe & volcano rework:** Added an alpine downhill ski slope and 456 m half-pipe in Explore, shrunk the volcano, and cleared the volcano jump path.
- **`931da8c` — AAA Big Air arena, arrow-only trick stick & spin-first controls:**
  - Built full AAA alpine stadium for Big Air (`terrain.js`, `ramps.js`, `arena.js`) with sculpted terrain, gold/red lip trusses, gantries, stands, Judges' Tower, and fireworks.
  - Removed instruction text from the mobile trick joystick (arrows only), put 360 Left/Right spins on single tap, and displayed full trick combo lists on all pop-ups.
- **`2af4726` & `02efcb5` — Curated bike picker order (`LINEUP`):** Ordered menu bikes with Goldie, Xero, Blackout, and Klix first and Roosta last without altering `GARAGE[0..9]` physics indices.
- **`55f78f9` — Big Air 6-jump judged mode:** Replaced Time Trial with Big Air (3 Medium + 3 Huge jumps, 3 judges scoring out of 10.0, personal best saved in `drift-bigair`).
- **`545fe73` & `9111abc` — Showroom overhaul:** Added studio floor reflections, clean studio rooms, subtle idle engine hum (`962ccbf`), raised bike names above helmets, and centred 5-row stats cards.
- **`d90d625` — Detailed jump pop-ups:** Added spin degrees (`360!`, `720!`) and named multi-flips on jump callouts.
- **`07d553a`, `4c1de2b`, `4e4940d` — AAA works bikes:** Upgraded all 10 dirt bikes with bespoke hardware, metallic liveries, clean smooth visors, dynamic mud/heat, and distinct Bermo #4 styling.
- **`612d2c3` — Controls & camera polish:** Smoother mobile thumbstick, wider racing pack, Close/Behind camera defaults, and persistent settings across updates.
- **`a8502e5` — Explore jump clarity:** Clearer jump signboards, removed Pier Pressure deck jump, and doubled beach sand jump height.
- **`353985b` — Explore living world, Garage Shop & day-night cycle:** Added Garage Shop (9 purchasable/toggleable items), map waypoints & 3D beacons, 4 Sprint Runs (21 total hexagon challenges), scaling police, living wildlife, Day/Sunset/Night/Cycle atmosphere, and co-op social cues.
- **`81b1535` — Motocross-only cleanup & master docs:** Removed all selectable cars, switched settings sliders to notched 0–10 / 1–10 steps, and established `DESIGN.md` and `GEMINI.md`.

## 2026-12-29

- **`6da9158` & `c4a8cc5` — Explore map filters, Behind camera & BUSTED fines:** Added saved map visibility filters, Behind camera default in Explore, BUSTED state when penned in by police, and cash fines on failure.
- **`e11eb3a` — Typography refresh:** Mud-splattered `Rubik Dirt` display lettering with solid `Rubik Solid` cash and race position numerals.
- **`4357893` — The Strand beaches:** Widened coastal beaches all round the island with rows of packed-sand jumps.
- **`1a0868c`, `1f9f1f9`, `0f3295b`, `75de3c7`, `1234060` — Explore Island core systems:** Added free-look horizon tilt, roaming rider packs, garages, hexagon cash challenges, police chases with wanted stars, and Explore Together P2P co-op.
- **`7c5a9be`, `24aaefb`, `0b5a12b`, `b7b7843`, `7c3ad02` — Bikes & tricks foundation:** Forgiving flat landings on race tracks, holdable air tricks/spins, multi-tap vertical tricks, metallic paint, Goldie & Blackout bikes, and bike renaming.
