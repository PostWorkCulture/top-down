# Top Down: the maps

![Layouts for all ten maps](map-layouts.png)

Black is the main road, orange is a risky side road, red is the start line. All ten are now built. These are the first sketches: every map was reshaped while it was being built, so the pictures here are out of date. The starting points for these layouts are in `map-layouts.mjs`, in the same format as the island map.

## What makes every map great

1. **Race through it and over it, not round it.** The road goes over, under, inside and between the things on the map. Jumping over a landmark, or being thrown by one, counts as much as driving through it. Jumps beat tunnels, and tunnels are rare: most maps have none. Use an open arch or something without a top instead. If a landmark is only something you drive past, move the road or drop the landmark.
2. **Leave the road.** Every lap has at least two stretches with no road at all, where you find your own way. One is inside a landmark. The other takes you right off the main stage: off the table, out of the bath, on to the floor. There are always at least three good ways across, obstacles you can see, and an exit you can spot from the way in. Miss the way back on to the road and your car blows up, then is put back at the entrance after about a second. So every entrance must be easy to see early, with the ends of the road or an arch in view. The little map shows these stretches as dots.
3. **One big idea per map.** You get it within one lap, with nothing to read. Everything else on the map supports that idea.
4. **Short laps.** 32 to 49 seconds, about two to two and a half minutes a race. The island's laps are about 80 seconds. You see the best bit more often, and it suits a phone.
5. **Two risky side roads.** Each saves about 1 to 3.5 seconds if you nail it and loses time if you don't. Each one holds at least two rewards, usually two pickups, placed where only people who take it can reach them. The little map shows side roads only as faint dashes, so you can guess there is something there but not what.
6. **Fair warning.** At full speed the camera shows what's coming 1.4 seconds ahead when you drive up the screen, 1.3 sideways, but only 0.8 when you drive down it. So hazards and hard corners go on the "up" and "sideways" stretches, and "down" stretches stay gentle.
7. **Hide the car, but not for long.** Roofs, bridges and tall things do hide you, and that's part of the fun. Keep each hidden stretch to about 1.3 seconds, make the shape of the roof show where the road goes, curve gently, and put nothing solid, no pickups and no hazards where you can't see them.
8. **Three surfaces at most**, each a different colour, sound and feel. Keep the colours calm: the road, the cars and the way on must be the first things you see.
9. **A last-lap surprise.** One big event that changes the final lap, set off by the leader.
10. **Know it from a thumbnail.** Each map has its own main colour, light and track shape.
11. **Its own start and finish.** Start lights and a finish party made from things on that map, like the fried-egg lights on Breakfast table.
12. **Everything reacts.** Things to smash and things that scatter.
13. **Race up the screen.** The start straight and most of the fast parts run up, where you can see furthest. Get back down with shorter, twistier or slower parts, or with drops and jumps.
14. **No pop-ups over the race.** Words on the screen are only for the countdown and the finish.
15. **Big jumps, up as well as down.** Every lap has at least three, all different. At least one throws you up on to something higher, off a thing that belongs on that map and moves when it fires: a toaster, a whale, a see-saw. Each has its own sound, and the landing is in view before you leave the ground. The four warm-up tracks need only one.
16. **You always know where to go.** Nobody should ever stop and wonder. Open ground has one clear way across, marked with faint arrows, and nothing on it that looks like road but isn't.
17. **Let it tilt.** On flat table tops the whole table can lean now and then, view and all. It is worth more than a tunnel.
18. **Keep the way clear.** The middle of the road stays empty, and open ground has a wide lane with nothing on it. A map gets one signature hazard on the main road, and at most five pairs of things to knock over a lap, at the edges. Animals keep to the edges too. The risky side roads can hold more. `test/clear.mjs` checks this.
19. **Room to overtake.** At least once a lap the road opens out to about one and a half times its width for a second or two. In a map file: `wide: [[from, to, how much wider each side]]`.
20. **Quiet surroundings.** The road is what you look at. Beside it go a few big landmarks and plain ground: no scattered bits, no floating dust, small crowds behind the wall only. The road's edge is one plain piece on the straights, with stripes only where it bends. Patterns fade away from the road (`calm.js`).

## The maps, in build order

### 1. Breakfast table (built)
*Sunday morning. Off the table, through the loaf, under the paper.*
- **Big idea:** breakfast is the racetrack, and the table has an edge.
- **Race through:** the fruit bowl, a plate of sausage and egg, a newspaper tent and a loaf of bread. The table rocks as you go.
- **Big jumps:** off the table on to the bench. A giant toaster on a pile of books pops you back up to the table. Then over a stack of pancakes.
- **Leave the road:** you jump off the table on to the bench and find your way past a school bag, a toy dinosaur and building blocks. The fruit bowl and the plate have no road either.
- **Look:** low sun through a window, red gingham cloth, steam off a mug, long soft shadows.
- **Surfaces:** the road, spilt milk (slides and splashes), butter on the knives (slippery).
- **Side roads:** *Rim run*, along the table edge with no rail. *Knife bridge*, up one butter knife, over the cereal bowl and down another. Miss and you land in the milk.
- **Hazards:** somebody leans on the table and it tips. The toaster on the table fires a slice of toast on to the road. The cat just watches.
- **Smash and scatter:** sugar cubes, biscuits, blueberries and building blocks.
- **Last lap:** the cereal box topples, blocks half the road and spills hoops everywhere.
- **Start and finish:** fried-egg lights on a griddle, then party poppers, fizzing lemonade and a cupcake sparkler.

### 2. Pool table (built)
*A dark room, one lamp, and fifteen balls that never land in the same place twice.*
- **Big idea:** the break. As the lights go green, the cue ball smashes the rack beside the grid. The balls stay where they stop, so every race is different. Hit one and it rolls away. One rolling fast sends you spinning.
- **Race through:** down a corner pocket, along the open ball return, and under the wooden triangle stood on cubes of chalk. Now and then somebody leans on the table and it tips.
- **Big jumps:** off a ramp of chalk over two balls that roll and clack underneath, off the rail on to the cloth, off the table on to the armchair, and the armchair's springs fling you back up.
- **Shape:** the table stands upright, so the start straight and the long run home are one flat-out blast up the right-hand side.
- **Leave the road:** at the top left you jump off the rail on to bare green cloth, with the balls wherever the break left them. Then you jump off the near end of the table on to a leather armchair, find your way round a cushion and a remote, and climb back up.
- **Look:** glowing green cloth in a dark room, glossy balls, brass and dark wood.
- **Surfaces:** the road, and patches of slippery blue chalk dust.
- **Side roads:** *Cue ball alley*, a narrow short cut with the cue ball rolling up and down it. It saves about 1.2 seconds, or bowls you over. *High rail*, up on the wooden rim with one side open. It saves about 2 seconds.
- **Hazards:** the balls. The cushions bounce you instead of scraping you.
- **Smash and scatter:** cubes of chalk, stacks of coins, nuts, and dust bunnies.
- **Last lap:** the black ball drops in ahead of the leader and rolls round the track.
- **Start and finish:** three lampshades for lights, then dice cups full of confetti, bottles of pop and a gold cup.
- **Kept fair:** the break is tried out ahead of time, so there is always a clear way across, and no ball stops on the road or where cars land. The next one is worked out quietly while you race, so pressing Race never waits for it.

### 3. Bathtub (built)
*The bath fills up while you race in it.*
- **Big idea:** the water changes every lap. Lap 1 is a splashy shallow bottom, lap 2 is deep in bubbles, and on lap 3 someone pulls the plug.
- **Race through:** the holes in a giant sponge, and behind the shower curtain.
- **Big jumps:** over a soap dish with a clockwork duck going round it, off a diving board into the bath, off a flat rubber duck that squeaks and throws you up on to the rim, then a dive to the bath mat.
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
- **Big jumps:** over a running saw, off the bench to the garage floor, and a mousetrap that snaps and throws you all the way back up, the highest launch on any map.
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
- **Big jumps:** the gap between the desks twice, a third ruler that flicks you up on to a long pile of books, and off the end of the pile down to the chair.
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
- **Big jumps:** two painted volcanoes throw you up on to a terrace, then off its cliff, down on to the beach, and a whale under the sand spouts you back up.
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
- **Big jumps:** over a dish of soy sauce, a pair of chopsticks that flick you up on to stacked plates, down on to the ice, and off the bar on to the chopping board.
- **Leave the road:** the fish counter: a bed of crushed ice, lemon slices and lettuce with no road. Then off the bar on to the chef's chopping board, round the knives and the rice, and back up a menu.
- **Look:** night, red lacquer, paper lanterns, neon reflected in a wet counter, steam.
- **Surfaces:** counter, belt, wasabi (a free burst of speed, but slippery).
- **Side roads:** *Chopsticks*, along a pair of chopsticks with a jump between plates. *Wasabi dash*, flat out through the green stuff.
- **Hazards:** plates riding the belts.
- **Smash and scatter:** sushi rolls bursting into rice, soy sauce bottles, waving lucky cats as the crowd.
- **Last lap:** the chef switches the belts to double speed.

### 8. Music room (built)
*The track is an instrument and nine cars are playing it.*
- **Big idea:** you make the music. Piano keys light up and play as you drive over them, always in tune. The giant record spins and carries you round.
- **Race through:** the bell of a tuba, one of the few real tunnels.
- **Big jumps:** through a tambourine, off a drum that bounces you up on to a stack of speakers, and off the stage.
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
- **Big jumps:** over a lily pond, down into the vegetable patch, and off a toadstool that throws you back over the hedge.
- **Leave the road:** the long grass. Your tyres flatten it, so by lap 3 you can see everyone's favourite way through. Then the vegetable patch, in and out of cabbages by headlight.
- **Look:** blue moonlight, warm lamps, giant daisies, glowing snail trails. It reuses the island's grass and flowers.
- **Surfaces:** path, lawn, mud.
- **Side roads:** *Hosepipe*, squeezing along beside the hose. *Flowerpot jump*, off a broken pot.
- **Hazards:** a robot mower on a fixed loop with its own light.
- **Last lap:** the sprinklers come on and the wet road reflects everything.

### 10. Pinball (built)
*The grand finale. Everything bounces.*
- **Big idea:** you are the ball. The plunger fires the whole grid off the line, and bumpers fling you about.
- **Race through:** a clown's mouth and under the open scoreboard. Somebody shoves the table now and then and it tilts. Rows of drop targets stand along the road to knock over.
- **Big jumps:** a flipper bats you up to the top deck, you fly down through three wire loops, drop down the drain, and a giant coil fires you back out.
- **Leave the road:** the middle of the table is all bumpers and no lanes. Then you drop down the drain between the flippers into the machine's insides, round springs, lamps and wires, and get fired back up the plunger lane.
- **Look:** black glass, chrome and neon, with lights that chase the leader and a scoreboard that never stops.
- **Surfaces:** just one. The bumpers are enough.
- **Side roads:** *Wire ramp*, up on a rail above the table. *Flipper gap*, where a flipper throws you across.
- **Last lap:** multiball. Three steel balls drop in and every light flashes.
- The first sketch lay the table sideways. It was turned upright for rule 13, so the plunger fires you up the screen.

### Island circuit (built)
- **Race through:** the ribs of a bridge, a shipwreck, a barn whose doors you smash, and a tunnel through the red rocks, one of the few real tunnels.
- **Big jumps:** a geyser past the red rocks goes off under you and blows you up to the clifftop. Three long ones come back down.
- **Shape:** two long climbs up the screen, one each side of the island. The first runs flat out from the grandstand over the railway and through the big barn to the snow. The second runs from the beach through the red rocks to the geyser. Hairpins, shallow diagonals and three big jumps bring you back down, and one of the jumps goes right over the road below.
- **Leave the road:** a snowfield with pines, snowmen and a slippery frozen pond, and the beach at low tide, with rock stacks, tide pools and sandcastles round the wreck.
- **Side roads:** *Barn jump*, off a ramp and through a barn. *Broken pier*, over the gap where the planks are missing.
- **Last lap:** a tree comes down across the right-hand side of the second climb. Keep left.

### 12. Under the Christmas tree (built)
*Christmas Eve, and you can't wait until morning.*
- **Big idea:** wrapped presents stand right across the road, and you smash through the paper. One on lap 1, two on lap 2, three on lap 3. Bouncy balls, a jack-in-the-box, wind-up robots or sweets tumble out, never the same thing twice running, and the paper tells you which.
- **Race through:** a big open present, under the tree's lowest bough, and a cracker that goes bang.
- **Big jumps:** a jack-in-the-box throws you up on to a pile of presents, a ski jump drops you into the snow, and off a brick chimney on to the hearth rug.
- **Leave the road:** a cotton-wool snow village with lit houses, then off the table on to the hearth rug, between the slippers and round the sleeping dog.
- **Side roads:** *Train line*, across the toy railway with the train steaming through. *Ribbon run*, up a loose ribbon with no rail.
- **Hazards:** the toy train, and the dog's tail sweeping the rug.
- **Last lap:** a string of baubles snaps and three of them roll across the road.
- **Start and finish:** three big baubles for lights, then crackers, snowfall and the whole tree lighting up.
- **Changed from the plan:** the whole tree is there after all, because there was room for it where it hides no road. The mirror pond was left out: the snow already gives that stretch its own feel.

### 13. Birthday cake (built)
*Get round it before they finish it.*
- **Big idea:** somebody is eating the track. Two slices of road are lifted out on lap 2 and another on the last lap, and you jump the gaps they leave.
- **Race through:** the cake box.
- **Big jumps:** over a row of candle-lit cupcakes, a marshmallow that bounces you up on to the sponge, and the party popper, the longest jump on any map.
- **Leave the road:** the icing on top, in and out of the candles. Then a party popper fires you off the cake on to the children's table, between cups, a party hat and jellies that bounce you.
- **Side roads:** *Candle row*, along a wafer past candles that flare up. *Jam layer*, straight through the middle of the cake.
- **Hazards:** the candles, and a party blower that shoots out across the road.
- **Last lap:** the candles are blown out, the lights dim, and the last slice goes.

### 14. Marble maze (built)
*Hold on, it's tipping again.*
- **Big idea:** somebody is playing the maze. Every few seconds the whole board leans, the view leans with it, and cars and marbles slide to the low side.
- **Race through:** the maze's own box.
- **Big jumps:** off the edge on to the rug, a see-saw that throws you back up on to blocks, down on to the open corner, and over a marble run with marbles in it.
- **Leave the road:** off the edge on to the rug by the sofa, across a tray of loose marbles, then an open corner of the board.
- **Side roads:** *Between the holes*, flat out past the drops. *Over the wall*, along the top of the maze wall.
- **Hazards:** a few holes that swallow you and put you back, and the marbles.
- **Last lap:** the tin tips over and more marbles pour across the road.

### 15. Science lab (built)
*Do not touch the rays. Touch the rays.*
- **Big idea:** a violet ray makes you tiny for about six seconds and a green one makes you huge. Tiny cars turn quicker and pull away faster, but a huge car squashes them flat for a second. Huge cars also flatten the paper cups and the sponge on the floor. A shield saves you from being squashed.
- **Race through:** an open coil of glowing tube.
- **Big jumps:** over a pool of spilt acid, a lump of jelly that throws you up on to a rack of test tubes, and off the bench to the lab floor.
- **Leave the road:** a giant Petri dish with wobbling jelly blobs, then off the end of the bench on to the lab floor, round the mop puddle, the cups and a wet-floor sign.
- **Side roads:** *Pipette*, through a gate that shrinks everybody. *Test-tube rack*, along the top of the rack with no rail on the right.
- **Hazards:** a centrifuge arm that sweeps the road, two flasks that boil over on a steady beat, frost (slippery) and slime (slow).
- **Last lap:** the volcano goes off and patches of foam spread over the road, always with a way round.
- **Changed from the plan:** the flask was taken out, because it was a tunnel you couldn't see into.

### 16 to 19. The warm-up tracks (built)
*Four gentle ones to play first.* Wide plain roads, soft colours, one or two easy jumps, one short stretch with no road, and two side roads with a kerb along nearly all of them.
- **Picnic blanket.** Over a jam sandwich, round the top of the blanket, down past the hamper and across the grass. Side roads: *Breadstick bridge* and *Tablecloth hem*.
- **Chess board.** Down past the queens, up between the kings, a hop off the chess clock and across the bare squares. Side roads: *Domino run* and *Back rank*.
- **Bedtime.** A pillow throws you up on to the bolster, you drop off the far side and cross the turned-back sheet, while the mattress sinks slowly to one side and then the other. Side roads: *Ribbon* and *Bedside*.
- **Sandpit.** A figure of eight in toy track: under the big jump, round the sandcastle, over your own road and across the raked sand. Side roads: *Spade bridge* and *Lolly stick lane*.

**All nineteen maps are built.** Spare ideas are at the end of `MAPS-NEXT.md`.

## Easy, medium and hard

The track menu shows one group at a time, with a picture of each track.

| Group | Tracks |
|---|---|
| Easy | Picnic blanket, Chess board, Bedtime, Sandpit, Garden at night, Sushi bar |
| Medium | Island circuit, Music room, Under the Christmas tree, Crazy golf, Birthday cake, Breakfast table |
| Hard | Pool table, School desk, Science lab, Pinball, Bathtub, Workbench, Marble maze |

The groups are `LEVELS` in `src/maps/index.js`. A new map goes in exactly one of them and needs a picture: `src/ui/tracks/<id>.webp`, 600 by 375, under 90 KB, taken in the game with the camera a little further back than in a race. `test/levels.mjs` checks both.

## Why this order

Each map adds one new thing that later maps use again, so they get cheaper to build.

| Map | New thing it adds | Used again by |
|---|---|---|
| Breakfast table | Table tops, open edges, stretches with no road, landmarks you drive inside | every map after it |
| Pool table | Heavy rolling balls, bouncy walls | School desk, Crazy golf, Pinball |
| Bathtub | Track that changes each lap | Workbench, Sushi bar, Garden |
| Workbench | Machines on a timer | Crazy golf, Music room, Pinball |
| School desk | Launch ramps, coloured tyre tracks | Pinball |
| Crazy golf | Nothing new, mostly reuse | |
| Sushi bar | Moving ground | Music room |
| Music room | Track that plays notes, moving lights | Pinball |
| Garden at night | Night lighting | Pinball |
| Pinball | Bumpers | |
| Under the Christmas tree | Presents you burst through, a sweeping tail | |
| Birthday cake | Road that is taken away during the race | |
| Marble maze | Ground that leans, holes in the road | |
| Science lab | Cars that change size, things that spread over the road | |

## A map is finished when

- a first-time player finishes the race and can say what the map's big idea was
- all nine cars finish, and an average player isn't put back on track unfairly
- there are at least three big jumps, one of them up on to something higher and thrown by something that moves. There is no tunnel, or one short one with a good reason, and two stretches with no road that rivals cross in different ways
- every launcher and machine has a sound of its own (`src/synth-jumps.js`)
- both side roads pass the risk and reward test, and every jump passes `test/jumps.mjs`
- it is in one difficulty group and has its picture (`test/levels.mjs`)
- the car is never hidden for more than about 1.3 seconds, and every hazard can be seen in time to react
- it holds the island's frame rate, on a real phone as well as the PC
- the last-lap event happens every race
- it is in at least one tournament cup (`CUPS` in `src/tournament.js`). Each cup has four races, so a new map takes another one's place. It needs two routes in the map file and about 50 units of plain road after the start line, because the grid lines up there when the track runs backwards. `test/tournament.mjs` checks all of it
- you play it and want another go

## What has been checked so far

**All nineteen maps** are built. Every test passes on all of them. The jumps were looked at one by one in pictures, but not on a real phone, and nobody has listened to the new jump and machine sounds yet: they were checked by measuring them.

**The jumps (23 December 2026):** every map was scored for jumps, looks, moving things, clutter and variety, and a launcher went in on every one. Later that day all 69 jumps were rebuilt on one simple rule, because some felt odd: ramps did not match the way cars flew, about twenty jumps bent in the air, and launchers threw away your speed. Now the road is dead straight through every jump, you leave along the ramp at the speed you came, and gravity does the rest. A bump just before the ramp, or in the air, doesn't spoil it, and a slow car gets a push so it always clears a jump on the main road. A gap on a side road can still be missed if you drive off the side.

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
| Pinball | 40% | 35% | 25% |
| Under the Christmas tree | 43% | 33% | 24% |
| Birthday cake | 42% | 23% | 35% |
| Marble maze | 43% | 35% | 22% |
| Science lab | 48% | 26% | 26% |
| Picnic blanket | 37% | 26% | 37% |
| Chess board | 48% | 39% | 12% |
| Bedtime | 32% | 28% | 40% |
| Sandpit | 40% | 36% | 24% |

The Pool table (37, 32, 31) is the least any map may have. Bedtime has less, but it is a slow warm-up track.

**The cups:** four races each, about 6 to 10 minutes of racing. Finish in the top three to open the next one.

| Cup | Races |
|---|---|
| Paper (warm-up, slow rivals) | Picnic blanket, Chess board, Bedtime, Sandpit |
| Sippy (easy, main roads only) | Sushi bar, Garden at night, Under the Christmas tree, Music room |
| Egg (medium, down the short cuts) | Breakfast table, Birthday cake, Marble maze, Science lab |
| Tea (hard, backwards) | Pool table, Workbench, Crazy golf, Island circuit |
| Gold (expert, backwards down the short cuts) | Breakfast table, Bathtub, School desk, Pinball |

Some maps race badly under some cups' rules, with the pack coming off about 25 times a race where 2 to 10 is normal: Music room and Garden at night backwards. Fix those before using them in a cup that way. Crazy golf by its short cuts used to be one of them (16 to 25), until the Windmill road got a rail beside the sails on 23 December 2026: it is now about 8 either way, so it can be used.

**Building a jump:** in the map file, `jump: true` on a point makes the gap to the next one. Add `spring: true` if something throws the cars up, and `pace` only if a jump is built for another speed than 44. The whole race runs faster than the numbers here (`PACE` in `src/sim.js`), jumps and hazards included, so changing that never moves a landing. That is all: `src/jump.js` works out the ramp and the flight, high enough to clear the far edge, also when a track runs backwards, and the road straightens itself, so leave room for a straight before and after. `test/jumps.mjs` flies every jump at four speeds from three places across the road. `node test/jumps.mjs <id>` tries one map. `src/launch.js` has the moving parts: `launcher(stage, u, make, heard)` puts something at a jump that moves when it fires, and `heard` is its sound and sparks. `pad`, `flap` and `jet` are ready-made ones, `stack` builds a pile of things under a high road, and `lite` gives the older scenes (Breakfast, Island) the same helpers.
- Without a spring, keep a gap to about 57 long, and nothing higher than the take-off at the far end. With one, 14 up over 65 long takes 1.7 seconds, and 36 up over 90 long takes 2.4.
- Every pickup looks the same and gives a random power. The ones on side roads only ever give a speed boost, a rocket or a shield.
- Pickups stay more than 20 steps from any gap, and boost arrows don't lead into one.
- A side road needs one open edge on every map, but not on both sides of a tight bend. That is what made Bathtub's and Workbench's so unfair.

**Showing the way across open ground:** `src/hints.js` lays faint arrows along the cleanest line through every stretch with no road. They work themselves out for a new map. They show in single races and in the Warm-up, Easy and Medium cups, never in the Hard and Expert ones. On pale ground such as snow or sand, put `arrows: 'dark'` in the map file, or `arrows: { darkAbove: y }` or `{ darkBelow: y }` where only some of the ground is pale. `test/hints.mjs` checks them.

**Keeping colours calm:** `src/calm.js` makes everything away from the road a little softer, darker and flatter, so the road and the cars stand out. `calm: 0` to `1` in a map file sets how much (0.5 if left out). Kerbs use two colours at most.

**Tilting:** `{ kind: 'tilt', push, period, lean, floor }` in `hazards` leans the whole table and the view with it. `push` is how hard cars slide, `period` the seconds between leans. Breakfast table, Pool table, School desk, Pinball, Bedtime and Marble maze have it.

**For whoever builds more:** where a side road leaves the main road is touchy. Moving it by 0.3 of a control point can make rivals miss it completely, and one run isn't enough to tell. Run each side road about 25 times after any change.
