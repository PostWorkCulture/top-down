# Top Down: the rules for light

Every track follows the same few rules, so a lamp on one track is as bright as a lamp on any other, and no track comes out much brighter or darker than the rest. The numbers are in `Top Down/src/light.js`. This page says what they mean and how to keep to them.

## Measure first

```
cd "Top Down"
npm run measure
```

This drives round every track and prints, for each one, how bright the picture is, how much of it glares or is burnt out, and how long a frame takes to draw. Run it before and after any change to light, glow or detail, and compare the two.

- `npm run measure -- sushi garden` does only those tracks.
- `npm run measure -- --shots pictures` also saves pictures: four places round each lap, and the frame with the most glare.
- `npm run measure -- cake --at 19.2 --shots pictures` looks at one place only. The table names the place where a track glares most, so this is how to go and see it.
- `npm run measure -- --expose` also works out the exposure each track needs.
- `npm run measure -- --hidden` runs with no window. Brightness is right, frame times are not.

The top of `Top Down/tools/measure.mjs` lists the rest. It needs Chrome or Edge.

## What a track should reach

| What | Wanted |
|---|---|
| Brightness: the average of the picture round a lap, from 0 (black) to 255 (white) | 110 to 150 in daylight, 85 to 120 in a room lit by lamps, 70 to 100 at night |
| Glare: how much of any one frame is brighter than anything in the glow table below (over 4) | under 0.3% |
| Burnt out: how much of any one frame has gone to white or a flat pale colour, so colour and detail are lost | under 0.3% |

Glare is the one that catches a sign or a lamp that is far too bright. It is read before the camera's exposure, so changing a track's exposure cannot hide it.

A track says which kind it is with `mood` in its look: `'sun'` (the usual, so it can be left out), `'lamp'` or `'night'`.

## How strongly things glow

Pick a name from this table, never a number of your own. 1 is about as bright as white paper in full light.

| Name | Strength | For |
|---|---|---|
| `GLOW.inner` | 0.15 | Not a light at all: wax, foam, jelly, frosted glass, a drink. It only keeps its colour in the shade |
| `GLOW.indicator` | 0.4 | Softly lit from inside: a button, a dial, a glowing liquid, lit plastic |
| `GLOW.sign` | 0.9 | Bright, with no halo: arrows, lettering, a screen, a paper lampshade |
| `GLOW.lamp` | 1.6 | Bright enough for a halo: neon, fairy lights, lanterns, lava, a bulb behind glass |
| `GLOW.flame` | 2.6 | The brightest steady thing in a scene: a candle flame, a bare bulb, a spot lamp |
| `GLOW.flash` | 4 | For a moment only: an explosion, a lamp that has just been hit |

How to write it:

- On a kit shape: `{ c: 0xffb02a, e: GLOW.lamp }`
- On a material: `emissiveIntensity: GLOW.sign`
- On an unlit colour: `lit(0xffb02a, GLOW.flame)`, which keeps the hue and sets the strength

The bigger the thing, the lower the name. A whole wall of `lamp` is too much; a firefly can be `flame`.

The engine also keeps a ceiling. However a glow was set, anything over `flame` is eased down, and nothing gets past `flash`. The same ceiling holds for a glint, the sun mirrored in polished brass or chrome: it still reads as a glint and still has its halo, but it is never brighter than a flash.

## A thing's own light is kept apart from the light that falls on it

The room's lamps, shadows and darkness fall on surfaces. They never brighten a sign, a flame or a lamp's own glass a second time, which is what used to make some signs far too bright under a lamp.

Nothing needs doing for this to work. Every material the game draws marks how much of its brightness is its own light, and `world-pass.js` leaves that part alone.

Two things to know:

- A see-through thing that adds its light to what is behind it (a halo round a flame, a beam, sparkle) must be written with `...ADDS` from `light.js` in place of `blending: THREE.AdditiveBlending`. It looks the same. The plain one spoils the mark, and its whole square then shows as a pale patch wherever the room is shaded.
- The picture of the world carries the mark where see-through cover usually goes. Anything else that reads it as cover, like the car pictures in the menus, must limit it to 1 first.

## One exposure for each track

Exposure is how bright the whole picture is made at the very end, like the setting on a camera. Each track has one number, `exposure` in its look, and it is measured, not guessed: `npm run measure -- --expose` prints the number that brings the track inside the range for its mood. A track already inside is left at 1.

Change a track's lights, then measure again and update its number.

## The halo

The soft halo round bright things is set once, in `HALO` in `light.js`, for every track.

- Only light spreads. A `sign` has no halo, a `lamp` has one, a `flame` has a full one.
- A lit surface has to be far brighter than white paper before it spreads, so white paint in the sun stays crisp and only the sun glinting off metal gets a halo.
- The halo is worked out on a picture 1080 lines tall, whatever size the game is drawn at. So it is the same width on every screen and at every Graphics setting.

## Detail, sharpness and the lens

The rules for how much is drawn are in `Top Down/src/detail.js`, and its test is `Top Down/test/detail.mjs`.

- **Auto** draws at the screen's own size with every effect. With room to spare it draws up to 2.25 times the screen's dots and shrinks the result; that is settled while the track loads, and in a race it only steps down. If frames start to arrive late it gives up a little sharpness first, a few percent at a time, and takes it back as soon as there is room. Effects are only given up after that. "Late" is judged against the screen's own rate, measured when the game loads.
- **Auto never goes blurry for nothing.** On a computer the slow part is often the processor, above all when other programs are busy, and then a smaller picture comes no sooner. So Auto checks: before it gives up more than a little it draws far less for a second and a half, and that must be a good deal quicker twice over, as one quick moment may be luck. If not, it puts the full picture back and leaves it alone for two minutes. On the RTX 5060 laptop this was measured on, twice the dots cost about half a millisecond, and the number of separate pieces drawn is what counts.
- **Ultra** draws up to four times the screen's dots and shrinks the result, which cleans up edges and fine lines. It steps down until frames arrive on time, never below the screen's own size, and remembers the size it settled on for each track. At the biggest sizes shadows are drawn twice as fine.
- **High, Medium and Low** are fixed.

### Phones and tablets

- They have a ladder of their own, `PHONE` in `detail.js`: how many dots are drawn to each point of the screen, and which effects are on. On a small screen sharp edges count for more than soft ones, so the lens blur, the reflections on the ground and the dust go first.
- Within a step the size moves a few percent at a time, as on a computer. A picture drawn smaller than the screen is sharpened a little (`uSharp` in `final.js`).
- On a screen of 110 beats a second or more the game draws on every beat if a good picture fits in one. If not it draws on every second beat: an even 60 looks better than an uneven 80, and keeps the phone cool.
- A phone starts light and climbs in big steps until the first one that is too much, mostly while the title shows. It remembers where it ended on each track and starts there next time.

### The last step

The lens, the halo, the film look and the colour are all done in one go in `Top Down/src/final.js`, straight to the screen. Every separate full-screen step costs a phone about a millisecond, so add to that one rather than adding another. With no lens and no halo `world-pass.js` finishes the picture itself.

The lens blur is in `Top Down/src/lens.js`. The race stays sharp, with the player's car always in focus, and things much nearer or farther soften like a photo of a model. Level ground is sharp to every edge of the screen: only what is far below or well above the road softens. It is on at the two best levels of detail, and Settings has a slider for it, down to off.

The ground beside the road is calmer in colour (`calm.js`) but keeps its detail, because you can ride there. Do not blend it further towards the blurred copy: 0.22 is the most before it reads as out of focus.

Bumps made from a fine pattern need their light worked out for every dot, as `EARTH_BUMP` in `dirt.js` does, by reading the pattern again one dot to the right and one below. Asking the graphics card how a height changes (`dFdx`) gives one answer for each block of four dots, and a fine pattern then looks like a picture made of small squares. For broad, soft bumps the quick way is fine.

Show frame rate in Settings also shows the level of detail and the size being drawn.

## Loading, and drawing only what shows

- `ready.js` has every shader built side by side while the bar under the loading words moves. A new full-screen step should be added to the `steps` of its pass, or it is built late and the picture stops for a moment. `?check` in the address turns on three.js's own check of each shader, which is off online because it makes the page wait.
- `split.js` cuts big still scenery into neighbourhoods, so only those in view are drawn. On a computer the neighbourhoods are bigger than on a phone (`coarse()`), as there each piece costs more than its triangles do. Track code need not know about it. A thing that is rewritten every frame, is see-through, or has `userData.grass` or `frustumCulled = false` is left whole.
- `near.js` does the same for crowds, breakable things and herds, which move.
- `kept.js` keeps what takes long to work out (the ground, the cars' pictures for the menus) in the browser until the next version. `public/sw.js` keeps the game's files, so a second visit is quick and tracks already played work with no signal.

## What the cars mirror

Paint, glass and chrome on the cars mirror the track's own room, made in `Top Down/src/room.js` when a track loads. Everything else on a track still takes its soft light from one plain studio, the same on every track, so none of this changes how bright a track is.

- There are five rooms. An open sky with the sun and a few clouds (island, golf, picnic, sandpit). A room by day with three tall windows on the side the light comes from (the other daylight tracks). A dark room with three lamps overhead (the `lamp` mood). A string of small coloured lights (xmas). The moon and a few lanterns (garden). A look can pick one itself with `room: 'sky'`, `'window'`, `'lamps'`, `'string'` or `'moon'`.
- The room's colours come from the look: `hemi`, `sun`, `background` and `sunDir`. Most of the colour is taken out, so a car stays the colour it was painted.
- Below the horizon the cars mirror the table: a small soft picture of the track, taken from straight above as it loads.
- The room is turned up or down until it gives a car's roof the same light the studio did. Cars are as bright as before, and only what they mirror has changed.
- The ceiling above still holds: a window or lamp mirrored in chrome is never brighter than `flash`.

## What polished and wet ground mirrors

A polished table top or a wet patch mirrors what stands on it: kerbs, walls, bottles, lamps, cars. `Top Down/src/mirror.js` does it, and `world-pass.js` runs the search.

- A surface is a mirror by how smooth it is. Tops made with `surface()` and the smooth, level tops of things made from a track's kit do it by themselves: nothing from roughness 0.5 up, the most at 0.1, and a clear coat adds to it. The dark spills (ink, oil, sauce, syrup, jam) are mirrors too. Cloth, sand, grass and plain wood are not.
- To make something new a mirror, give it a low roughness. For a see-through puddle, wrap its material in `mirror()`. A kit made outside `stage-kit.js` asks for it with `kitMaterial(noise, { mirror: true })`. Never in a menu: its pictures use the same channel for cover.
- The mark sits beside the mark of own light, in the picture's fourth channel: 1 is plain, above 1 is own light, below 0 is a mirror. Where a mirror glows brightly it keeps its own light and does not mirror.
- Only what is in the picture is mirrored, and only on level ground. A reflection fades out near the edge of the picture and from about 23 units away. The camera looks down steeply, so a low thing like a car has a short reflection and a wall or a lamp post a long one.
- A pale surface shows less of it than a dark one. Nothing comes out brighter than the thing it mirrors, so the ceiling above still holds.
- It is on at the two best detail levels: `mirror` in `detail.js`. Set it to false there to drop it.

## Shadows

The sun's shadows are sharp where a thing touches the ground and softer the further the shadow falls from the thing that casts it. `Top Down/src/soft.js` does it.

- `SOFT.spread` in `soft.js` sets how fast a shadow softens with height: 0.07 now. Higher is softer.
- Low things (a car, a kerb) keep a sharp shadow. High things (a bridge, a mug, a lamp post) are sharp at the foot and soft at the far end. The edge stops growing at about 0.9 units wide.
- A thin thing a long way up casts a faint shadow, as it does in real light. If one matters to a track, make it thicker or lower `spread`.
- Nothing in it is random, so a soft edge is smooth and never grainy.
- The shadow's box moves in whole dots and grows in steps (`moveCamera` in `main.js`), so soft edges hold still as the camera moves.
- Brightness does not change: only the edges do. Nothing here needs measuring again.
- It is on at the two best detail levels: `soft` in `detail.js`. Set it to false there to drop it. The menus and the lower levels keep three.js's own even edge.

A point with no direction to face (a normal of length nothing) used to come out as a dot that is not a number, and the calm step spread one into a black square. `world-pass.js` now gives such a point a direction, and the steps that read a whole area skip a dot that is not a number.

## Sparkle in the car paint

Metallic paint is full of tiny flakes of metal under the lacquer. From the race camera they are far smaller than a dot of the picture, so all that shows is the odd one that mirrors a light straight at you: pin-points that come and go as the car turns. `Top Down/src/flake.js` does it, and `car.js` asks for it on painted panels only.

- A car sparkles as much as its `flake` in `cars/models.js` says. A style with no `flake` has none.
- `FLAKE` in `flake.js` holds the look: `size` (how far apart the glints are, in dots of the screen), `spread` (how far a flake can lean), `tight` (higher: fewer glints, gone sooner), `bright` and `white`.
- Every flake is fixed to the car and nothing is random from frame to frame, so the sparkle does not swim. A flake is a round spot with a soft edge, and two sizes fade into each other as a car gets nearer or further.
- A glint needs a light shining straight on the paint: the sun, or a lamp in a menu. There is none in shadow.
- A glint is added on top of the finished paint and is at most `bright` times the light that falls on it. Paint and glint together stop just short of what it takes to throw a halo, so a glint stays a pin-point. It is far too small to change how bright a track measures.
- The glints are spaced by dots of the screen, not of the picture, so they look the same on Ultra and when the game is drawn smaller.
- It is on at the two best detail levels: `flake` in `detail.js`. Set it to false there to drop it. The fine grain you see on a car close up is separate, and stays.

## Dust in window light

Where a room has windows, the sun falls across the table in panes, and the dust floating in those panes catches it: slow, soft specks in the air. `Top Down/src/dust.js` does it.

- A track has dust if its room is `'window'` (see "What the cars mirror") and its `shade` has both sun and shade in it. Now that is Breakfast table, School desk, Bathtub and Marble maze. Nothing is marked by hand.
- A speck shows only where the sun reaches it. Its place is followed down the sun's ray to the table and read from the track's own `shade`, so it goes out as it drifts into the shadow of a window bar, the wall or the leaves. Change a track's `shade` and the dust follows.
- A look can ask for more or less with `dust: 0.5` or `dust: 2`, or none with `dust: false`.
- `DUST` in `dust.js` holds the look: `motes` (how many), `size`, `bright`, `rare` (higher: fewer bright ones), `low` and `top` (how high the dust lies above the ground the camera looks at), `drift` (how fast the air moves) and `box` (the box of air that goes with the camera).
- Every speck has its own place in the air and drifts slowly with it. Nothing is random from frame to frame.
- Dust is a thing you see when all is still. Below `slow` units a second all of it shows; by `fast` only the share in `racing` does.
- A speck swells and fades where the lens is out of focus, and is hidden behind anything in front of it.
- The specks are added on top of the finished picture, after the room's light. The brightest is 1, so even on white paper in full sun it stays short of what it takes to throw a halo. Keep `bright` at 1 or less. They are far too small to change how bright a track measures.
- They are sized in dots of the screen, not of the picture, so they look the same on Ultra and when the game is drawn smaller.
- It is on at the two best detail levels: `dust` in `detail.js`. Set it to false there to drop it.
- The lit air itself is not drawn. From this camera a veil of light only greys the dark road and shows no beams, so it was tried and left out.

## When you add something that glows

1. Pick its name from the table.
2. Run `npm run measure -- yourtrack --shots pictures` and look at the pictures.
3. If the track is now outside its range, fix the lights or run `--expose` and update `exposure`.

## Not covered yet

- Sparks, smoke and other things drawn as particles still take the room's light.
- Glows that change while you play (a lamp that flashes when hit, a toaster heating up) are held under the ceiling, but most are still set by their own numbers.
- Strong colours in full light (red jelly, a red toadstool) reach full strength in one colour. They are not counted as burnt out, because the colour is still there, but the last colour step could treat them more gently.
- Frame times are only right when the window is showing, so run without `--hidden` to compare speed.
