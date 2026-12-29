# Top Down: the maps

![Layouts for all ten maps](map-layouts.png)

**Where things stand (25 December 2026).** There were nineteen tracks and most of them had wandered too far from what made the first one good. Seven are gone: Birthday cake, Under the Christmas tree, Bedtime, Pinball, Science lab, Sandpit and Chess board. The other twelve were then scored against Island circuit. Eight of them turned out to be the same loop with different scenery: up one side, round the top, across open ground, off the edge and back. Eight are off the menu for now: Crazy golf, Workbench, Music room, School desk, Bathtub, Sushi bar, Picnic blanket and Marble maze (`RESTING` in `src/maps/index.js`). They are still here, still tested, and still open with `?map=<id>` in the address. What is wanted now is straightforward circuits with a dash of creativity, not wild ideas. Island circuit and Breakfast table have been improved, and Ultra is new and finished. Three new outdoor circuits are made from Island circuit's own code, each one kind of place: Jungle, Snow pass and Red canyon. Garden at night and Pool table are waiting to be rebuilt. A rebuilt track has a lap of about a minute, 15 bends or more, about four fifths of it real road, one open stretch, and a shape no other track has. The tournament is switched off for now (`ON` in `src/tournament.js`), so the game is Race and Time trial. The seven tracks are still in the git history, in the commit before the one that took them out, and a few machines and sounds only they used are still in the engine.

Black is the main road, orange is a risky side road, red is the start line. These are the first sketches: every map was reshaped while it was being built, so the pictures here are out of date. The starting points for these layouts are in `map-layouts.mjs`, in the same format as the island map.

**Motocross (28 December 2026).** The game is about dirt bikes now, so all twelve tracks on the menu are packed earth, with soft banks down the sides where they are not open (rule 26), far more jumps than before, most of them table tops, rows of rounded bumps between them, and more bends that lean. See *Dirt tracks* below. The eight tracks off the menu are as they were. Where the notes on a single track talk about kerbs, planks or plates, that is the road it had before.

## What makes every map great

**Times in this file:** the whole game runs a quarter slower since 28 December 2026 (`PACE` in `src/sim.js`). Lap times and other seconds written here are from before that, so add a third to each. The shapes, speeds and landings have not changed.

1. **Race through it and over it, not round it.** The road goes over, under, inside and between the things on the map. Jumping over a landmark counts as much as driving through it. Jumps beat tunnels, and tunnels are rare: most maps have none. Use an open arch or something without a top instead. If a landmark is only something you drive past, move the road or drop the landmark.
2. **Leave the road.** Every lap has a stretch with no road at all, where you find your own way, and one good one is enough. It is wide (about 45 to 50 each side) and it is a **choice round one big thing**: one side is shorter but slippery or slow, the other longer and sure, and they come out within about half a second of each other. You can see the choice and the way out as you arrive. Miss the way back on to the road and you are quietly put back at the entrance after about a second. So every entrance must be easy to see early, with the ends of the road or an arch in view. The little map shows these stretches as dots.
3. **One big idea per map.** You get it within one lap, with nothing to read. Everything else on the map supports that idea.
4. **Short laps.** 32 to 49 seconds, about two to two and a half minutes a race. The island's laps are about 80 seconds. You see the best bit more often, and it suits a phone.
5. **Two risky side roads.** Each saves about a real second or more if you nail it and loses time if you don't. (On the clock of the race itself, which `test/routes.mjs` uses, that is about 1.3 seconds.) If one saves too little, make the main road go further round, not the side road shorter. Each looks like one thing that belongs there, not like a spare bit of road: `look: 'rope'`, `'log'`, `'rock'`, `'path'` or `'stream'` in a map file, drawn by `src/side-looks.js`, which keeps it off the main road where they meet. Each one holds at least two rewards, usually two pairs of pickups, placed where only people who take it can reach them. On the dirt tracks they are secret, see "Hidden short cuts" below.
6. **Fair warning.** At full speed the camera shows what's coming 1.4 seconds ahead when you drive up the screen, 1.3 sideways, but only 0.8 when you drive down it. So hazards and hard corners go on the "up" and "sideways" stretches, and "down" stretches stay gentle. Those are the times in the usual, wide camera view. The player can choose Close or Rider instead (`src/view.js`), which show less road ahead and everything nearly half as big again or twice as big, so look at a new map in those two as well. The countdown and the finish are always wide. A swipe turns the camera round the rider for a moment, and up or down as far as the horizon (`src/gaze.js`), so what stands beside a road has to look finished from behind as well, and so does the edge of the map from low down. A new track outdoors needs its sky in `SKIES` (`src/sky.js`).
7. **Hide the car, but not for long.** Roofs, bridges and tall things do hide you, and that's part of the fun. Keep each hidden stretch to about 1.3 seconds, make the shape of the roof show where the road goes, curve gently, and put nothing solid, no pickups and no hazards where you can't see them.
8. **Three surfaces at most**, each a different colour, sound and feel. Keep the colours calm: the road, the cars and the way on must be the first things you see.
9. **A last-lap surprise.** One big event that changes the final lap, set off by the leader.
10. **Know it from a thumbnail.** Each map has its own main colour, light and track shape.
11. **Its own start and finish.** Start lights and a finish party made from things on that map, like the fried-egg lights on Breakfast table.
12. **Everything reacts.** Things to smash and things that scatter.
13. **Race up the screen.** The start straight and most of the fast parts run up, where you can see furthest. Get back down with shorter, twistier or slower parts, or with drops and jumps.
14. **No pop-ups over the race.** Words on the screen are only for the countdown and the finish.
15. **Plain jumps.** Every lap has at least three, all over or off something that belongs on that map. A jump is a ramp and a gap: you leave along the ramp at the speed you came, and gravity does the rest. Nothing throws, flicks or fires a car. To get up on to something high, the road climbs first and the jump is level or down. The landing is in view before you leave the ground: the camera leans towards it before every gap longer than 24. **A big jump pays too:** beyond the gap there is a faint pale patch on the road, the landing strip (`strip` in `src/jump.js`), and coming down in it is a perfect landing. It lies where a car comes down that left at 40 to 45, so flat out off a long straight is just too fast, and it is worth lining up. It is worked out from the road, so leave about 45 of fairly straight road after a jump. For something round to land on instead: `targets: [{ u, x, z, r }]`, like the felt mat on Breakfast table. A soft shadow straight below the car shows where it is while it flies (`src/drop-shadow.js`). Picnic blanket, the gentlest, needs only one. **Time for a trick:** on a motorbike you can do tricks in the air (`src/tricks.js`). You hold up or down to flip and let go in time to land on your wheels, or push left or right up to three times, or up or down two or three times, for the others, and each gives a short boost. Keep the last push held and that trick goes on for as long as you hold it. The quickest takes half a second, once round 0.8 and the big ones, three pushes, 0.9, so give every lap at least three flights of a second or more. Two flips need a flight of 1.6 and three 2.3, so a really big jump is worth having. `test/tricks.mjs` counts them.
16. **You always know where to go.** Nobody should ever stop and wonder. The way across open ground is marked with faint arrows on the first lap only, and once more after you miss the way back (`src/hints.js`). After that the ways out and the one thing in the middle do the job. Nothing on it looks like road but isn't.
17. **Let it tilt.** On flat table tops the whole table can lean now and then, view and all. It is worth more than a tunnel.
18. **Keep the way clear.** The middle of the road stays empty, and open ground has a wide lane with nothing on it. A map gets one signature hazard on the main road, and at most five pairs of things to knock over a lap, at the edges. Animals keep to the edges too. The risky side roads can hold more. `test/clear.mjs` checks this.
19. **Room to overtake.** At least once a lap the road opens out to about one and a half times its width for a second or two. In a map file: `wide: [[from, to, how much wider each side]]`.
20. **Quiet surroundings.** The road is what you look at. Beside it go a few big landmarks and plain ground: no scattered bits, no floating dust, small crowds behind the wall only. The road's edge is one plain piece on the straights, with colour only where it bends and beside the lip of a jump. Patterns fade away from the road (`calm.js`).
21. **Never flat for long.** Big hills and deep dips all the way round, at least 40 up a lap in three climbs or more. Island circuit climbs about 140 and Breakfast table about 107, and that is the mark to aim for: hills of 10 to 18, not 3 to 5. There are BMX jumps too: big, well apart, one to three in a row. They are the colour of the road, with only a faint line at the lip and a faint arrow before it (`src/mounds.js`). Each has a speed that suits it, and anything within about 4 of that is a **perfect landing**, while flat out off a long straight is just too fast for most of them: you come down on the far ramp, get a push and a short boost, and the boost grows with each perfect landing in a row (`sweet` in `src/bmx.js`). In a row of jumps the boost comes off the last one. Go flat out and you land flat beyond the ramp and lose a little speed. In a map file: `heights: [[where, how high]]`, `bmx: [[where, [which ones], how big]]`, `mounds: [[x, z, which way they face, kind, how big]]` for the same jumps on open ground, and `moundLook` for their colours. The kinds are in `src/bmx.js`. Spread the jumps round the whole lap: on a dirt track there is a jump or a row of bumps every three to four seconds. A jump may stand on a gentle bend or on the side of an even slope, as it flies the same there, but not where a hill rounds over: give it a level step in `heights` instead. Keep pickups off the stretch between a lip and its landing, or people sail over them. **A hill has to look like one from above:** the country stays down where the road climbs, so a raised road stands on steep banks that turn to rock (`src/terrain.js`); the tarmac is lighter on slopes that face the sun and on the tops of hills, and darker in hollows (`shade` in `src/road.js`); and the camera is slower up and down than along, so the car comes up towards you (`moveCamera` in `src/main.js`). The light is on every road (`hillLight`), the rocky banks only on Island circuit. A height below 0 is a dip into the ground, for maps with real country round them. `node test/bumps.mjs` says where a hill throws a car. Keep all of it off belts, fords, side road forks and the run-up to a big jump. `test/bumps.mjs` checks it.
22. **A clean track at the start.** No wheel marks, ruts, scrapes or stains on the track until somebody has made them. On a dirt track the earth itself is patchy, but nothing on it looks like a line somebody rode.
23. **A crash only stops you.** However fast you go into a wall or anything solid, you bounce off and ride on: the speed you lose is the price. Nothing blows up. Even a rocket only knocks you over. Come down where there is no ground to ride on and you are quietly put back, with no other punishment. `test/bumps.mjs` checks this.
24. **Cambers.** Several times a lap, on most of the proper bends of a dirt track, the road itself leans to one side: the outside of a bend rises, or on a straight the side nearest the camera, where it shows best. On the flat the low edge stays on the ground; up on a hill the road leans about its middle. Cars are pulled gently to the low side, and a bend that leans your way can be taken faster. In a map file: `camber: [[from, to, how much]]`, above 0 for the right side high and below 0 for the left. So a right-hand bend takes a number below 0 and a left-hand bend one above 0, or cars are tipped out of it. Use 0.42, or 0.32 on the warm-up tracks; less can't be seen from above. Make them 80 to 170 long, clear of jumps, bumps, open ground, side roads, spills and machines. `test/camber.mjs` checks this.
25. **Nothing sinks into anything.** A wall, a fence, a row of tyres and anything solid stop a car's bodywork, not just its middle (`src/shape.js`). If you move a barrier or change how thick it is, change `ISLAND` or `WALLS` there to match. A solid drawn bigger than its shape says how much with `pad`, a round one drawn square says `square: true`, and a part drawn well outside it gets a soft solid of its own that draws nothing. Where a barrier stops it has a short solid end: computer drivers are steered round it, a person meets it and is shouldered aside. Nothing stands on ground a car can reach unless it stops the car, so scenery trees keep 17 clear of open ground and of the open sides of the road. Bring a side road back in at a shallow angle: its cars' bodywork reaches the far wall sooner than their middles did. A wall hit costs a third less speed than when only the middle touched, so the same mistake costs the same. `test/shape.mjs` checks every track. Cars are as long and as wide against each other as they are drawn too (`touch()` in `src/shape.js`, used by `src/crash.js`), so no two are drawn part-way inside each other; anything new that carries cars about leaves that to the end of the step, where the cars are moved apart once more and one held by a wall stays put. Something that falls across half the road (the tree, the cereal box) shoulders a car round its end when less than half the car is on it, so one put back in the middle of the road just short of it is not held there and put back again. Left as they are: cars thrown by a crash still fly over each other, a car that has just been put back blinks and is driven through until it is clear of the others, and one coming down on another from above slides off it. When the rules of the race change (how cars hit walls or each other, say), raise `VERSION` in `src/link.js`, so an old page cannot race a new one.
26. **The road is a guideline.** Wherever there is level ground beside the road there is no barrier: you can ride off, cut a corner or land beside it, and ride back on. Out there you are only slower (about 32 against 46, `VERGE.slow`), which is the whole price, so a cut never pays by much. The track is worked out by itself (`src/verge.js`): it leaves a side open for up to 14 beside the road, where nothing solid, no other road, no water and no drop is in the way, and keeps the barrier everywhere else. A road up to 6.5 above the ground gets a bank to ride down. At the far edge you are eased back, never stopped. Bridges, cliffs, tunnels and most table tops stay **rigid**, and a few such stretches a lap are good: they make a change. On a point of the road in a map file, `rigid: true` (or `'left'`, `'right'`) keeps the barrier; for the whole map, `verge: 0` does, `verge: 9` makes the strip narrower, and `rough: 'dirt'` says what it is made of. Keep trees, rocks and signs 17 clear of the road and more of it opens up. `node test/verge.mjs jungle` says how much of a map is open and rides beside it.

## Hidden short cuts

On every track on the menu the two side roads are short cuts you have to find. **Sneaky to get into, fun and worth it inside, easy to get out of.**

- **The way in** has no sign and looks closed: the bank of the road carries on across it, but there it is only loose earth, and where the short cut starts on the ground, grass, leaves, dry brush or snow lies over the first of it. Ride into it and it bursts. Nothing there is solid and nothing slows you down. It closes again about six seconds later, once nobody is near. So a rival who takes one leaves a hole for a moment, and that is a clue. The other clue is the way out, which stays open.
- In a map file, on the side road: `veil: { kind: 'leaves', long: 34 }`. `kind` is what it is made of and the sound it makes: grass, leaves, autumn, brush, snow, dust, crumbs, chalk or light. `long` is how far along the short cut it lies. With dust there is nothing to see but plain ground for that long, which hides best where the ground is bare. `src/veil.js` says where, `src/veil-view.js` draws it.
- **They are not on the little map or on the menu** until you have ridden past the middle of one. After that they are, on that device, for good. The menu says how many of the two you have found.
- **They pay.** A good rider gains 1 to 4 seconds on every one of them, somebody who has just found it nearly as much, and there is something inside each: pickups, fast ground, a jump, things to knock over. Keep all of that well inside, away from the way in.
- **Easy in, easy out.** The first and last stretch is wider than the middle (`NARROW` and `mouth` in `src/routes.js`), the way out joins at a shallow angle on a plain piece of road, with no jump for 40 after it, and an open edge only ever comes in the middle.

## Dirt tracks

Every track on the menu has a line like this in its map file, and that is all it takes to turn a road into motocross:

`dirt: { c: [dark earth, light earth], blocks: [one colour, the other], boards: colour }`

- **What it draws** (`src/dirt.js`): packed earth with damp and crumbly patches, a soft bank in place of walls and kerbs wherever a side is not open, higher round the outside of a bend, and foam blocks in the track's two colours on top of the bank round the outside of bends and beside every lip. `boards` puts planks along the sides where the track is up in the air. The same code does roads outdoors (`src/road.js`), on tables (`src/table.js`) and Ultra's, which has its own paint: black earth on white, white earth on black, neat banks (`even: true`), no blocks, and a line of light along the top.
- **Open sides:** where you can ride off (rule 26) there is no bank and there are no blocks. The earth runs out over the edge, a little ragged, down to the ground at the height you ride there (`T.beside`).
- **Berms:** a jump straight into a bend with an open outside throws riders wide, and leaning the bend does not help. Keep the bank on the outside of that one bend, with `rigid: 'left'` or `'right'` on the point before it and `rigid: false` after it, as Red canyon's last bend does.
- **Straight before a lip:** a jump right after a bend throws a slow rider off sideways, and they are put back to do it again. End the bend well before the lip, keep the gap near 50 there, and make the landing wider with `wide`, as on the rim of the Volcano. `test/player.mjs` counts how often a slow person is put back.
- **Room after a big drop:** a flat out rider flies about twice as far as one who only just makes it, comes down hard, which costs speed, and runs on into whatever bend comes next. (Until 29 December 2026 it had you off the bike as well; on the race tracks it no longer does, `test/falls.mjs` checks.) So after a jump that goes down a long way, keep the gap short, let the road run straight for 150 or more, and let it fall away as steeply as the rider does (up to 18 degrees). Put a turning on to a short cut after that, not in the landing. The big jump of the Volcano is the example.
- **How far they fly:** the ramp at the edge is worked out from the gap, so that somebody at 33 just gets across. A longer gap is therefore a steeper ramp and a much longer flight for everybody else: with a gap of 31 on the level, flat out is about 80 and with a boost 110. If they land in the next bend, first shorten `gap`, then move the bend. Put no table top or double where they come down (rolls are fine), and leave more than a boosted flight before the next edge.
- **Where the bank stops you:** where it starts to rise, the same on every dirt track (`src/shape.js`), so nothing sinks into it.
- **How it rides:** the map data still says `surf: 'tarmac'` for the main track. On a dirt track that counts as `loam` (`SURF` in `src/sim.js`), and so do the side roads that are drawn as earth (`earthen` in `src/routes.js`: on a table those with no `look` or `'ribbon'`, and `'beam'`), while one made of planks, rock or rope does not: a little less grip than tarmac and the same top speed, so every jump lands where it did, with dust, wheel marks and the sound of dirt. `earth: { dust, mark }` gives those their colour. Pick a mark that shows: darker than the earth, or lighter if the earth is nearly black.
- **Jumps:** `table` is flat on top, `double` has a dip to clear, and `triple` has a small third mound in the dip. Sizes run from 0.75, for slower parts, to 1.3, which wants a flat out approach. On open ground the same jumps are heaps of the same earth. Most jumps are table tops, since you can come down on top of one and carry on; each track keeps two or three big ones that stand out.
- **Low table tops:** `low` is half as high and taken flat out, a hop of a bit over half a second with a small push for a good landing. It is the only jump that may lie on road that leans, but not where the lean begins or ends: the road is still tilting there and throws you. `test/bumps.mjs` rides over every one and says which fly too long or land hard. Move those a little, or make them rolls.
- **Rolls:** `roll` is one broad round bump, 22 long. Put two to five in a row, on straights, bends and road that leans, or after a jump: `[18.27, ['roll', 'roll', 'roll'], 1]`, `['low', 'roll', 'roll']`. The wheels stay down, it costs no speed, and only light and shade show it: no marks. They are what fills the road between two jumps.
- **Whoops:** `whoops` is a row of five small tight bumps. A fast motocross bike skims over the tops of them and a car loses a little speed, so use them sparingly.
- **How much:** something every three to four seconds, with smooth road of 25 or more after every jump. Keep rows off landing patches, fast ground, side road forks, the run-up to a big jump and the tightest corners. More jumps beside a side road make the side road pay more: rolls there cost nothing, so use those.
- **Colours:** each track has its own earth, so you can still tell them apart from a small picture: brown loam on Island circuit, orange in the Jungle, dark brown through the snow, rust in the canyon, dark soil in the garden, black ash on the Volcano, grey dust on the Moon, chocolate brown on the breakfast table, sandy brown on the pool table. It must stand out from the ground beside it.

## The maps, in build order

### 1. Breakfast table (built)
*Sunday morning. Off the table, through the loaf, under the paper.*
- **Big idea:** breakfast is the racetrack, and the table has an edge.
- **Shape (25 December 2026):** up the right-hand side, high along the back of the table over two jumps, a dive over the rim of the fruit bowl and a banked turn round the inside of it, out over the far rim, round the mug, across the plate, and up the left through the paper and the loaf. A lap is about 50 seconds with 18 bends, four fifths of it road.
- **Race through:** the fruit bowl, a plate of sausage and egg, a newspaper tent and a loaf of bread. The table rocks as you go.
- **Big jumps:** off the table on to the bench. The road climbs over a giant toaster and hops back to the table. Then over a stack of pancakes. The camera leans out before the first one, so you see where you will land.
- **Leave the road:** you jump off the table on to the bench and find your way past a school bag, a toy dinosaur and building blocks. The plate has no road either.
- **Look:** low sun through a window, red gingham cloth, steam off a mug, long soft shadows.
- **Surfaces:** the road, spilt milk (slides and splashes), butter on the knives (slippery).
- **Side roads:** *Rim run*, along the table edge with no rail. *Knife bridge*, up one butter knife, over the cereal bowl and down another. Miss and you land in the milk. Each saves about 3.5 seconds.
- **Hazards:** somebody leans on the table and it tips. The toaster on the table fires a slice of toast on to the road. The cat just watches.
- **Smash and scatter:** sugar cubes, biscuits, blueberries and building blocks.
- **Last lap:** the cereal box topples, blocks half the road and spills hoops everywhere.
- **Start and finish:** fried-egg lights on a griddle, then party poppers, fizzing lemonade and a cupcake sparkler.

### 2. Pool table (built)
*A dark room, one lamp, and fifteen balls that never land in the same place twice.*
- **Big idea:** the break. As the lights go green, the cue ball smashes the rack beside the grid. The balls stay where they stop, so every race is different. Hit one and it rolls away. One rolling fast sends you spinning.
- **Race through:** down a corner pocket, along the open ball return, and under the wooden triangle stood on cubes of chalk. Now and then somebody leans on the table and it tips.
- **Big jumps:** off a ramp of chalk over two balls that roll and clack underneath, off the rail on to the cloth, off the table on to the armchair, and up a ramp and a hop back to the table.
- **Shape (26 December 2026):** the table stands upright, so the start straight is a blast up the right-hand side. After the bare cloth the road goes three times across the table through long bends and over hills, off the near end, back up, and left and right to the line. About 48 seconds a lap. The road is charcoal with plain wooden edges, paler where it bends, and nothing is painted down the middle (`plain` in `src/table.js`).
- **Leave the road:** at the top left you jump off the rail on to bare green cloth, with the balls wherever the break left them. Then you jump off the near end of the table on to a leather armchair, find your way round a cushion and a remote, and climb back up by the road straight ahead of you.
- **Look:** glowing green cloth in a dark room, glossy balls, brass and dark wood.
- **Surfaces:** the road, and patches of slippery blue chalk dust.
- **Side roads:** *Baulk line*, a plain fast lane behind the bank from just after the start. It saves about 1.5 seconds. *High rail*, polished boards up on the wooden rim with one side open in the middle. It saves about 1.7 seconds.
- **Hazards:** the balls. The cushions bounce you instead of scraping you.
- **Smash and scatter:** cubes of chalk, stacks of coins, nuts, and dust bunnies.
- **Last lap:** the black ball drops in ahead of the leader and rolls round the track.
- **Start and finish:** three lampshades for lights, then dice cups full of confetti, bottles of pop and a gold cup.
- **Kept fair:** the break is tried out ahead of time, so there is always a clear way across, and no ball stops on the road or where cars land. The next one is worked out quietly while you race, so pressing Race never waits for it.

### 3. Bathtub (built)
*The bath fills up while you race in it.*
- **Big idea:** the water changes every lap. Lap 1 is a splashy shallow bottom, lap 2 is deep in bubbles, and on lap 3 someone pulls the plug.
- **Race through:** the holes in a giant sponge, and behind the shower curtain.
- **Big jumps:** over a soap dish with a clockwork duck going round it, off a diving board into the bath, up a ramp and over on to the rim, then a dive to the bath mat.
- **Leave the road:** the bath floor has no road, just water, foam and ducks, and it changes every lap. Then over the side on to the shaggy bath mat, between the slippers, past a giant loo roll and back up a leaning towel.
- **Look:** bright white enamel, turquoise water, pink foam and rainbow bubbles. It shows off the water effects the game already has.
- **Surfaces:** wet enamel (slippery), water (slower, big splashes), foam (hides what's under it, puffs up when hit).
- **Side roads:** *Bath rack*, a narrow wooden rack across the tub with no rails. *Plughole dash*, past the plughole while the whirlpool pulls at you.
- **Hazards:** a dripping tap that sends out waves, and one rubber duck you can knock into rivals.
- **Last lap:** the water drains in a whirlpool and leaves a fast, dry floor.
- **Watch:** at 49 seconds this is the longest lap. Shorten the rim if it drags.

### 4. Workbench (built)
*Everything in Dad's garage is switched on.*
- **Big idea:** machines with a beat. Saw, hammer and vice all move to one steady rhythm with red and green lamps, so you learn the timing on lap 1 and beat it on lap 2.
- **Race through:** the open drawers of the toolbox, the jaws of the vice and past the saw.
- **Big jumps:** over a running saw, off the bench to the garage floor, and up a long plank with a hop on to the bench at the top.
- **Leave the road:** a heap of sawdust with no road across it. Then off the bench on to the garage floor, under the parked car, round the oil patches, and back up a plank.
- **Look:** warm orange work lamp, cold daylight under the garage door, sparks, sawdust in the air.
- **Surfaces:** wood, sawdust (loose), spilt oil (spins you, as it does now).
- **Side roads:** *Saw line*, right beside the spinning blade. *Vice squeeze*, through the jaws before they close.
- **Hazards:** the hammer. The track also crosses over itself on a plank bridge.
- **Smash and scatter:** paint tins that burst, so your tyres leave coloured tracks; jars of screws.
- **Last lap:** the saw cuts through the plank and half the bridge falls away.

### 5. School desk (built)
*Two desks, one gap, and doodles that come to life.*
- **Big idea:** big air. You leap the gap between two desks twice a lap, off bending rulers that twang.
- **Race through:** an open pencil case. One leg of the desk is short, so it rocks.
- **Big jumps:** the gap between the desks twice, a step across to a long pile of books, and off the end of the pile down to the chair.
- **Leave the road:** a huge sheet of drawing paper with only doodles on it. Then down on to a chair seat, round a lunchbox and a schoolbag, and back up a ruler.
- **Look:** sunny classroom, blue ink, yellow pencils. The crowd are stick-figure doodles drawn on the paper, jumping about as you pass.
- **Surfaces:** wood, paper (grippy, crinkles), wet ink (slippery, leaves blue tracks).
- **Side roads:** *Ruler edge*, a thin line inside the big bend. *Glue bridge*, no rail, with sticky glue if you slip.
- **Hazards:** a stapler that snaps.
- **Last lap:** the bell rings, the globe falls off its stand and rolls across the desk.

### 6. Crazy golf (built)
*A sunny seaside course with a windmill that wants to swat you.*
- **Big idea:** the windmill. Time your run through the turning sails.
- **Race through:** the shark's mouth, the lighthouse and the windmill itself.
- **Big jumps:** two hops between the painted terraces, then off the cliff down on to the beach, and a ramp out of the sand back up to the grass.
- **Leave the road:** the big bunker has no road. Then through a gap in the fence on to the beach, between sandcastles, buckets and deckchairs, and back in under the pier.
- **Look:** candy colours, bunting, blue sky, painted shark and lighthouse. It reuses the island's grass, water and trees, so it should be one of the cheaper maps.
- **Surfaces:** fake grass, sand bunkers, water.
- **Side roads:** *Windmill*, straight through the middle of it. *Water hop*, a jump across the pond.
- **Hazards:** a golf ball being putted across the road.
- **Smash and scatter:** gnomes, flags, holidaymakers with ice creams.
- **Last lap:** a giant golf ball chases the pack to the finish.
- **Laps:** four, because this is the shortest lap at 32 seconds.

### 7. Sushi bar (built)
*The road is moving.*
- **Big idea:** conveyor belts. One lane carries you forward, the other drags you back, with big arrows so it's obvious. Pick your lane.
- **Race through:** the bar itself: over the soy sauce, up on the plates and across the ice. There is nothing overhead.
- **Big jumps:** over a dish of soy sauce, a hop across to a road on stacked plates, down on to the ice, and off the bar on to the chopping board.
- **Leave the road:** the fish counter: a bed of crushed ice, lemon slices and lettuce with no road. Then off the bar on to the chef's chopping board, round the knives and the rice, and back up a menu.
- **Look:** night, red lacquer, paper lanterns, neon reflected in a wet counter, steam.
- **Surfaces:** counter, belt, wasabi (a free burst of speed, but slippery).
- **Side roads:** *Chopsticks*, along a pair of chopsticks with a jump between plates. *Wasabi dash*, flat out through the green stuff.
- **Hazards:** plates riding the belts.
- **Smash and scatter:** sushi rolls bursting into rice, soy sauce bottles, waving lucky cats as the crowd.
- **Last lap:** the chef switches the belts to double speed.

### 8. Music room (built)
*The track is an instrument and six cars are playing it.*
- **Big idea:** you make the music. Piano keys light up and play as you drive over them, always in tune. The giant record spins and carries you round.
- **Race through:** the bell of a tuba, one of the few real tunnels.
- **Big jumps:** through a tambourine, a ramp and a hop on to a stack of speakers, and off the stage.
- **Leave the road:** the drum kit: hop from drum to drum, any order you like, and each one thumps. Then off the stage on to a rug of cables, pedals and sheet music, and back up an amp ramp.
- **Look:** purple stage lights, spotlights following the leader, equaliser bars bouncing round the edge.
- **Surfaces:** stage floor, piano keys, spinning vinyl.
- **Side roads:** *Across the record*, straight over the spinning middle. *Guitar neck*, narrow, no rail, and the strings twang.
- **Hazards:** a swinging metronome arm; cymbals that bounce you.
- **Last lap:** the record speeds up and the whole song goes faster with it.

### 9. Garden at night (built)
*Headlights on.*
- **Big idea:** the dark. Your headlights show the way, and fireflies and little solar lamps mark the edges so you never lose the road.
- **Race through:** a hollow log, one of the few real tunnels, and the open greenhouse.
- **Shape (26 December 2026):** up the left, round the far corner, through the long grass, out through the greenhouse, twice across the lawn through two long bends and over three hills, down into the vegetable patch, round it and back up. About 40 seconds a lap; it was 32, with three real bends.
- **Big jumps:** over a lily pond, down into the vegetable patch, and up a ramp and back through a gap in the hedge.
- **Leave the road:** the long grass. Your tyres flatten it, so by lap 3 you can see everyone's favourite way through. You choose a side of the old tree stump: a short muddy way, or a longer dry one. Then the vegetable patch by headlight, round either side of a giant pumpkin.
- **Look:** blue moonlight, warm lamps, giant daisies, glowing snail trails. It reuses the island's grass and flowers.
- **Surfaces:** path, lawn, mud.
- **Side roads:** *Hosepipe*, beside the hose, cutting off the far corner. *Flowerpot jump*, off a broken pot and over the grass, cutting off the second long bend. Each saves about 2.5 seconds.
- **Hazards:** none on the road. A robot mower with its own light keeps busy in a corner of the lawn.
- **Last lap:** the sprinklers come on and the wet road reflects everything.

### Island circuit (built)
- **Race through:** the ribs of a bridge, a shipwreck, a barn whose doors you smash, and a tunnel through the red rocks, one of the few real tunnels.
- **Big jumps:** over a steaming pool past the red rocks, and three long ones that come back down.
- **Shape:** two long climbs up the screen, one each side of the island. The first runs flat out from the grandstand over the railway and through the big barn to the snow. The second runs from the beach through the red rocks to the geyser. Hairpins, shallow diagonals and three big jumps bring you back down, and one of the jumps goes right over the road below.
- **Leave the road:** a snowfield with pines, snowmen and a slippery frozen pond, and the beach at low tide, with rock stacks, tide pools and sandcastles round the wreck.
- **Side roads:** *Barn jump*, off a ramp and through a barn. *Broken pier*, across the water on a bend, with a gap where the planks are missing. Each saves about 1.8 seconds.
- **Last lap:** a tree comes down across the right-hand side of the second climb. Keep left.

### 14. Marble maze (built)
*Hold on, it's tipping again.*
- **Big idea:** somebody is playing the maze. Every few seconds the whole board leans, the view leans with it, and cars and marbles slide to the low side.
- **Race through:** the maze's own box.
- **Big jumps:** off the edge on to the rug, a hop on to blocks, down on to the open corner, and over a marble run with marbles in it.
- **Leave the road:** off the edge on to the rug by the sofa, across a tray of loose marbles, then an open corner of the board.
- **Side roads:** *Between the holes*, flat out past the drops. *Over the wall*, along the top of the maze wall.
- **Hazards:** a few holes that swallow you and put you back, and the marbles.
- **Last lap:** the tin tips over and more marbles pour across the road.

### Picnic blanket (built)
*The gentlest one.* A wide plain road, soft colours, easy jumps, one short stretch with no road, and two side roads with a kerb along nearly all of them. Over a jam sandwich, round the top of the blanket, down past the hamper and across the grass. Side roads: *Breadstick bridge* and *Tablecloth hem*.

### 15. Ultra (built)
*Black. White. Flat out.*
- **Big idea:** two halves, one white with a black road and one black with a white road. The road changes colour as you cross the line between them.
- **Shape:** a figure of eight. Up the first straight, round a high banked bend, under your own road into the black half, off the edge on to an open plaza, up the second straight, round the highest banked bend, then along a high road and a long leap back over where you came from. About a minute a lap, 131 climbed, seven banked bends and eight jumps besides the big three.
- **Big jumps:** off the edge on to the plaza, a gap in the second straight, and the leap over the crossing, 18 down on to the road.
- **Leave the road:** the plaza, one wide plain floor with a single white block in the middle. Inside the block is shorter and tight, outside is longer and flat out.
- **Side roads:** *The needle*, a thin blade across the inside of the S-bends. *The beam*, a narrow bridge over the plaza with a gap in it: fall off the beam and you are put back on the main road.
- **Kept bare on purpose:** no crowd, nothing to knock over, no flags. What there is: light, two colours, and wide steps in the ground.
- **Last lap:** black and white swap over, spreading out from the crossing.
- **How it is drawn:** `src/scenes/ultra-road.js` draws the road itself instead of the usual one (`roads` in `src/stage-kit.js`). There are no colours in the scenery at all, so the cars and pickups are the only colour on the screen. A line of light runs down each edge of the road. `src/scenes/ultra-steps.js` works the steps out from the road itself, like contours on a map, so they always follow it and stay clear of it (`test/steps.mjs`).

### 16, 17 and 18. Jungle, Snow pass and Red canyon (built)
Three plain circuits from Island circuit's recipe. No machines, nothing to knock over, nothing that moves on the road. Each has one kind of ground, one road colour, one shape and one big moment. About 40 seconds a lap for a good driver, three laps.

| | Jungle | Snow pass | Red canyon |
|---|---|---|---|
| Road | orange earth, orange and white blocks | dark brown earth, blue and white blocks | rust red earth, orange and white blocks |
| Shape | up the valley, a climb round a temple and under a stone gate, down through a river bed, two more leaps home | hairpins all the way up, then one long run down | a fast loop with a corkscrew that passes under itself |
| Big moment | the leap past the waterfall | the ski jump, 22 down | the leap across the canyon |
| Leave the road | the river bed, round a great stone head: gravel, a ford, or a jump over the pools | the lake, round a red hut: slow deep snow, or quick slippery ice | the dry lake, round a needle of rock: hard ground the long way, or soft sand the short way |
| Side roads | *Rope bridge*, *Log bridge* | *Ski run*, *Frozen stream* | *High ledge*, *Goat track* |

**How they are drawn.** `src/scenes/country.js` builds any outdoor circuit: land, water, road, plants, finish line. A circuit's own scene file only says what is different (road colours, plants, landmarks), and `country` in its map file says what the ground is like (rivers, colours, `dry` for no water, `white` for snow everywhere). The choices are listed at the top of `src/terrain.js`, `src/road.js` and `src/nature.js`. Island circuit uses none of them, so it looks as it always did.

**Making a mountain look high.** From above, a road at the top of a hill looks just like one at the bottom. What shows the height is how far the ground falls away beside it. `sides: [[from, to, left, right], ...]` in `country` pushes the ground beside a stretch of road down (below 0) or up, and the banks turn to rock where they are steep. Drop the side nearest the camera by 12 to 23 on the high stretches. Keep trees off that side too (`view` in `src/nature.js`), or they hide the drop. And keep a low road well clear of anything high to the south of it: the camera sits on that side, about 45 degrees up, so ground that rises more steeply than that covers the cars. The Volcano's Goat path had to move for this reason.

**Open ground.** `patches` with `turn` are slanted patches of ice, sand or water. A solid with `round: true` is the thing you choose a way round: the third of the lines computer drivers follow goes round its far side.
 A new outdoor circuit needs a map file, a short scene file, a picture and a line in `src/ui/theme.js`.

### 19 to 22. Big dipper, Treehouse, Volcano and Moon base (built)
Four journeys on Island circuit's plan, and all four are about height: each climbs to the top of something you wanted to climb as a child, and then comes down again fast. One lap is 35 to 50 seconds for a good driver, three laps. One kind of ground, one road, one open stretch with a single thing to choose a way round, two side roads.

| | Big dipper | Treehouse | Volcano | Moon base |
|---|---|---|---|---|
| Road | brown earth between white boards, on a white wooden lattice | brown earth, then the same between boards on tall posts | black ash, bone and orange blocks | grey moon dust, orange and white blocks |
| The climb | the lift hill, 78 up from the sea | round a giant oak to the treehouse, 70 up | one long spiral, 90 up to the crater | round the rim of a great crater, 50 up |
| The way down | the big plunge, still on the road | one leap of 70 from the top to the forest floor | across the lava in the crater, then a second leap down over the road you came up | one leap of 50 off the rim to the crater floor |
| Leave the road | the beach, round the helter-skelter | the glade, round a giant toadstool | the ash, round a great skull, and out through the ribs | the crater floor, round the lander |
| Side roads | *Catwalk*, *Old pier* | *Rope bridge*, *Hollow log* | *Goat path*, *Bone bridge* | *Rover track*, *Pipeline* |
| Last lap | the bulbs along the edges run | nothing: the leap is enough | the crater throws up fire, for show | the rocket goes as you reach it, for show |

**A road high in the air.** Give the points the height of the ground and let `heights` lift the road (`[[place, up], ...]`, smooth from one to the next). The land then stays down where it is, and cars keep their wheels on steep slopes. Side roads are lifted by the same amount as the main road beside them, so their points have the height of the ground too: give them the real height and they climb twice as high. For a leap from the top to the bottom, put one entry at the edge and the next, at 0, just before the landing.

**New things to build with.** `trestle` in `src/trestle.js` puts legs under any road in the air. `planks` and `panels` in a scene's `road` make it wood or metal. `craters` in `country` digs round holes and small dents. `lava` in `src/lava.js` is for any surface, and `lava: true` in the scene puts it wherever the land is below 0. `embers` makes steep rock glow in its cracks. `earth` in the map file gives the dust and wheel marks a colour. `crowd: 0` leaves the grandstand out.

**Frame rate on high roads.** From 70 up the camera sees four times as much ground. `near` in a scene's `nature` keeps grass to within that distance of a road that runs low; it took a third off what the Treehouse has to draw.

Spare ideas are at the end of `MAPS-NEXT.md`.

## Circuits, adventures, dining and games

The track menu shows every track on one page, under what kind of place it is, with a picture of each track. Island circuit comes first. They used to be sorted by how hard they are.

| Group | Tracks |
|---|---|
| Circuits | Island circuit, Ultra, Jungle, Snow pass, Red canyon, Garden at night |
| Adventures | Big dipper, Treehouse, Volcano, Moon base |
| Dining | Breakfast table |
| Games | Pool table |
| Off the menu for now | Crazy golf, Workbench, Music room, School desk, Bathtub, Sushi bar, Picnic blanket, Marble maze |

The groups are `GROUPS` in `src/maps/index.js`, six tracks at most in each. A new map goes in exactly one of them, or in `RESTING` to keep it off the menu, and needs a picture: `src/ui/tracks/<id>.webp`, 600 by 375, under 90 KB, taken in the game with the camera a little further back than in a race. `test/groups.mjs` checks both.

## Explore: the island

Not a track: an open island of about 3.0 by 2.8 km with no road to keep to, no laps and nobody to beat. All of it is in `src/explore/`.

- `land.js`: the shape of the land and what kind of country it is (town, farms, wood, snow, volcano, canyon, quarry, beach), from sums, so nothing is stored
- `jumps.js`: the 47 named jumps, one line each: where, which way, how far, how steep, and `try`, how hard it is: 1 easy, 2 flat out, 3 the exact speed, 4 needs the boost arrows, 5 never made
- `world.js`: puts roads, buildings and jumps on the land, and answers "what is under me here?"
- `ride.js`: the riding (a cousin of `step` in `sim.js`) and `Roam`, which stands in for `Race`
- `words.js`: what is said after a jump, and after a fall: then never praise, but one of the lines in `src/ui/sayings.js`. `board.js`: the display and both maps
- `square.js`, `square-worker.js`, `ground-view.js`: the ground, made in squares while you ride

The spawn point (Q, Select on a controller, the flag on a phone) is `plant`, `toSpot` and `SPOT` in `ride.js`, and its marker is `spot.js`. The round arrow (R, Y) goes back to it, facing the same way and at the same speed as when it was set, or to the last ramp if there is none. On top of it the button picks it up again, and going somewhere by the map picks it up too.

**The camera rides behind you** (`trail.js`), whichever way you go, and looks down less steeply than on the tracks. So everything on the island is seen from every side: nothing may count on being looked at from the south, a sign faces whoever comes up to it, and a direction on the screen has to be turned by `board.yaw` (the small map, the arrow to a pizza) or worked out with `trail.split`. The big map keeps north up.

The small map zooms in five steps, `REACH` in `board.js`: tap its top or bottom half, the mouse wheel over it, + and −, or the D-pad on the ground.

**Riders to find** (`crew.js`). Five small groups, nine riders in all, go round the easy jumps (`CREW` says who, on what, and where). They race each other across country, go over the jumps without stopping, and in open places, `[x, z]` in a tour, they slide round in circles. If you have been with them they wait for you at the run-ups for up to 16 seconds, and slow down if you fall behind. None of them comes within 320 m of where you start (`HOME` in `ride.js`), and each group is somewhere else on its way every time. Within 300 m of somebody they really ride, by the same rules as you; further off they are only moved along, which costs nothing. The ways between the jumps are worked out beforehand: **after moving a jump, a building or a road, run `node tools/tours.mjs`**, which writes `tours.js` again. `node test/crew.mjs` then rides every group round once, with the same dice every time; after changing how they ride, try other dice as well (`SEED=2`, `3` and so on). On their way they go over a bridge, never under it, and whoever falls off one is put back on it.

`race.cars` on the island is always everybody: you, a friend, then the riders. `c.gone` says who is not there just now, and a rider's `id` is its place on the list and its model. What is said on screen about jumps and falls is about you only.

**Garages** (`GARAGES` and `YARD` in `jumps.js`, `workshops` in `world.js`, `garage-view.js`). Six of them, each near a road, with a painted box in front. Roll slowly into the box and you can change your bike (`yard` in `ride.js`, `setPaused(true, shop)` in `main.js`); you leave facing away from the building. While the bikes are on show `ui.shop` is the garage and the page has `data-garage`. They are spanners on both maps, and you can travel to them.

A friend can ride along (`together.js`): by the link or the code from Pause, Friend, or from the Race a friend screen with Explore together. There is no start, and what is shared is the two of you and the riders to follow, whom the one who was there first looks after: each screen has its own traffic, its own jumps made and its own spawn point. Each of you says where you are 25 times a second, and the other bike is drawn where it must have got to by now. Anything new that changes how a rider looks or moves goes in the lists at the top of `together.js`, and in those of `duel.js` for a race. Both need `VERSION` in `link.js` raised.

Customise HUD has two pages, both in `ui/layout.js`: what is always there, and the pop-ups (`pop` in `ITEMS`). Anything new that pops up belongs in `ITEMS` too. It is centred with margins and never with `translate`, which is what moves it (`--hx`, `--hy`), and it needs something to say in `SAY`.

The jump button (Space, X on a controller, the pickup button on a phone) is `JUMP` and `leap` in `ride.js`. What `try` says of a jump holds without it: with it the hard ones get easier, but the gaps of kind 5 must stay out of reach, and the test checks that.

**What the maps show** can be switched off in three parts on the big map: Jumps, Challenges, and Points of interest, which is garages, riders and police (`SETS` and `show` in `board.js`). It counts for both maps and is remembered. Whatever new thing goes on the map belongs in one of the three, with its sign in that row (`#atlas-legend [data-show=…] .key`). What you need right now is never hidden: you, a friend, your spawn point, where a pizza is going, and police who are after you.

**Low water is for riding through.** The river, the ponds and a wide shelf round the coast are about 1 deep (`WADE` and `shelf` in `land.js`). Past `RIDE.deep`, 1.5, it is too deep and you are put back: only the open sea, and the water under bridges and piers on the race tracks.

**The edge of a bridge is a kerb.** On the island the deck is up to half a metre above the ground beside it. Coming on to it from the side you are simply up on it: `step()` in `ride.js` does not count that as a slope, or it would throw you 7 to 50 m into the air.

**The strand.** All the way round the island there is flat sand between the dunes and the sea, about 100 m of it (`STRAND` in `land.js`; less where the coast bends sharply, none at the airport or under the volcano). It was added on the seaward side, so the island grew and nothing inland of the dunes (`DUNES`) moved: to widen it again, change `STRAND`, then check `HALF`, the islets, the river mouth, the pier and The Channel, which all reach out to the sea. On it are about 70 sand jumps in sets, in three rows along the shore (`SAND` and `sandJumps` in `world.js`), and four named jumps marked `strand: 1` in `jumps.js`. Both are put down after everything inland, the named ones last in the list, so that no jump, mound or garage inland ever has to make room for them; `lifted` in `land.js` and `once` in `scatterMounds` are there for the same reason. Sand jumps and the run-ups of the strand's named jumps are of darker, packed sand (`firm` in `world.js`, drawn by `ground-view.js`) and ride as sand. No palms or bushes grow on the strand. `test/strand.mjs` has robots ride every set.
**Small trees fall over.** Ride into one and it goes down at no cost; it stays down until you leave the island. Three in five are small (`SMALL` in `square.js`), in a size you can tell from the big ones, which stop you. All cacti are small and no rock is. On a race track the same is `soft: true` on a solid, as on the pines of Island circuit: they stand up again after a while.

**A challenge that fails costs a quarter of what it would have paid** (`HEX.fine` in `jobs.js`): out of time, given up, or a pizza that went by the map. Nobody goes below nothing. The card says so before you start.

**The police** (`police.js`). Eight cars are parked at the edge of a road (`POSTS`) and five drive about with the traffic (`BEATS`). Ride into one and it comes after you, with two more on their way: a star for each car that is on you and one more for each that is close, six at most. They are quicker than you on tarmac at first, slow off it, and tire after half a minute. Out of reach for four seconds and a car has lost you; lose all three for the cash. Two of them within 15 m of you for three seconds, or one if you have all but stopped, and you are busted: that costs what the chase would have paid, though never more than you have. A bar under the stars fills up meanwhile. It does not count in the air, off the bike, or in the first eight seconds. All the numbers are in `FUZZ`. **After moving a road or a jump, run `node test/police.mjs`**: robots flee on and off the road, and it says how long each took.

**There is room to see.** `KEEP` in `square.js` is how many of the trees that would fit are there (three in four, and half in the snow), and `BUSY` in `traffic.js` how full the roads are (a fifth: about 110 cars on the whole island, 70 on a phone).

**Nothing stands after a landing:** no tree or building for 165 m after a named jump and 55 m after a small one (`RUNOUT` in `square.js`, `ahead` in `world.js`). A building that would be in the way moves to the nearest free place, or is left out. The test checks every jump.

A new jump is one line in `jumps.js`. `node test/explore.mjs` then rides it: it must do what its `try` says, on the fastest and the slowest bike. The same test lets robot riders loose on the island, and nobody may get stuck, end up inside anything or under the ground.

## A map is finished when

- a first-time player finishes the race and can say what the map's big idea was
- all six cars finish, and an average player isn't put back on track unfairly
- there are at least three big jumps, all plain ones (rule 15), a BMX jump about every five seconds, and it never stays flat for long. There is no tunnel, or one short one with a good reason, and two stretches with no road that rivals cross in different ways
- every machine has a sound of its own (`src/synth-jumps.js`)
- it has a quiet background sound of its own (`PLACES` in `src/synth-moto.js`, checked by `test/audio.mjs`), and a song that suits it (`raceSong` in `src/playlist.js`, checked by `test/music.mjs`)
- both side roads pass the risk and reward test, every jump passes `test/jumps.mjs` and the hills and BMX jumps pass `test/bumps.mjs`
- it is in one group and has its picture (`test/groups.mjs`)
- the car is never hidden for more than about 1.3 seconds, and every hazard can be seen in time to react
- it holds the island's frame rate, on a real phone as well as the PC
- the last-lap event happens every race
- while the tournament is off, it needs no place in a cup. If it comes back, every map goes in at least one (`CUPS` in `src/tournament.js`), with two routes in the map file and about 50 units of plain road after the start line. `test/tournament.mjs` still checks the cups, so they can be switched on again
- you play it and want another go

## What has been checked so far

Every test passes on all twenty maps. The jumps were looked at one by one in pictures, but not on a real phone, and nobody has listened to the new jump and machine sounds yet: they were checked by measuring them.

**The jumps (24 December 2026):** twenty jumps used to throw every car up in the air, off a toaster, a mousetrap, a whale and so on. They felt like being flung, not like jumping, so all of them were taken out. Every jump is now a plain ramp and gap, up to 12 high and under three seconds, and your own speed decides how far you go. Where the landing is higher, the road climbs to it first. Rows of small bumps came in at the same time and felt awkward, so they were replaced by the BMX jumps and hills of rule 21.

**Things to know:** rivals roll over about 9 to 12 times a race on the newer maps, against a limit of 14 (20 on the bouncy ones). A car once jumped about in the Garden, in one test race out of more than 500. The likeliest cause, the robot mower brushing past a rock, was removed, and `test/squeeze.mjs` now stops any machine from passing that close to something solid.

**Racing up the screen (rule 13), measured again after the jumps were rebuilt:** share of each map's fast parts that run up, down and across the screen:

| Map | Up | Down | Across |
|---|---|---|---|
| Island circuit | 39% | 21% | 40% |
| Breakfast table | 41% | 27% | 32% |
| Pool table | 37% | 32% | 31% |
| Bathtub | 51% | 35% | 15% |
| Workbench | 40% | 33% | 27% |
| School desk | 46% | 41% | 13% |
| Crazy golf | 48% | 35% | 17% |
| Sushi bar | 45% | 32% | 23% |
| Music room | 41% | 29% | 30% |
| Garden at night | 45% | 29% | 26% |
| Marble maze | 43% | 35% | 22% |
| Picnic blanket | 37% | 26% | 37% |
| Ultra | 37% | 42% | 20% |

The Pool table (37, 32, 31) is the least any map may have.

No race runs backwards any more: a drop off a table has no natural way back up. `test/tournament.mjs` checks that.

**Building a jump:** in the map file, `jump: true` on a point makes the gap to the next one. The hole itself is 30 long and sits in the middle of that stretch, so the points can be further apart (`gap: 40` on the point for a longer one, and a drop of more than 6 uses the whole stretch). If the next point is higher, the road climbs to that height before the ramp, so leave a long run-up: `test/jumps.mjs` complains above 28 degrees. The road straightens itself through a jump, so leave room for a straight before and after. `src/jump.js` works out the ramp and the flight. `test/jumps.mjs` flies every jump at several speeds from three places across the road, and `node test/jumps.mjs <id>` tries one map. The whole race runs faster than the numbers here (`PACE` in `src/sim.js`), jumps and hazards included, so changing that never moves a landing.
- `src/launch.js` has the helpers for things that go with a jump: `stack` builds a pile of things under a high road, `hoop` hangs a ring over a gap, and `lite` gives the older scenes (Breakfast, Island) the same helpers as the newer ones.
- Pickups always come in pairs, one on either side of the road: each entry in a map file is a pair, 5 either side of the middle (`pairOf` in `src/gear.js`). On open ground, one written more than 14 out becomes two side by side out there, for whoever goes that way round. Keep fast ground, machines and solid things off both spots; `test/gear.mjs` checks. Every pickup looks the same and gives a random power. The ones on side roads only ever give a speed boost, a rocket or a shield.
- Pickups stay more than 20 steps from any gap, and fast ground doesn't lead into one.
- **Fast ground** is the speed boost: arrow shaped grooves raked right across the road, in the road's own earth, so nothing is stuck on top and it suits every track by itself. It has no colour of its own (`raked` in `src/gear-view.js` only makes what is under it lighter and darker). Ride on to it anywhere across the road and it pushes for as long as you are on it, then the boost runs on for a second, earth flies out from both wheels and a warm glow runs ahead of you through the grooves. In a map file: `boosts: [{ u: 21.31 }, { route: 0, at: 0.3 }]`, two to four a lap, plus `lat` for one on open ground. It is 20 long and wants straight, smooth, plain road: no jump, landing patch or pickups on it, and no gap or sharp bend for 70 after it. `test/gear.mjs` checks.
- A side road needs one open edge on every map, but not on both sides of a tight bend. That is what made Bathtub's and Workbench's so unfair.

**Showing the way across open ground:** `src/hints.js` lays faint arrows along the cleanest line through every stretch with no road. They work themselves out for a new map. They show in single races and in the Warm-up, Easy and Medium cups, never in the Hard and Expert ones. On pale ground such as snow or sand, put `arrows: 'dark'` in the map file, or `arrows: { darkAbove: y }` or `{ darkBelow: y }` where only some of the ground is pale. `test/hints.mjs` checks them.

**Keeping colours calm:** `src/calm.js` makes everything away from the road a little softer, darker and flatter, so the road and the cars stand out. `calm: 0` to `1` in a map file sets how much (0.5 if left out), and `-1` turns it off. Kerbs use two colours at most.

**Tilting:** `{ kind: 'tilt', push, period, lean, floor }` in `hazards` leans the whole table and the view with it. `push` is how hard cars slide, `period` the seconds between leans. Breakfast table, Pool table, School desk and Marble maze have it.

**For whoever builds more:** where a side road leaves the main road is touchy, and two on the same side need their openings well apart. Moving it by 0.3 of a control point can make rivals miss it completely, and one run isn't enough to tell. Run each side road about 25 times after any change.
