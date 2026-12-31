// The big jumps of the island, each with a name. All a jump needs is where the middle of its gap is, which way it goes, how wide the gap is
// and how steep the ramp is. solve() in world.js works out the rest: where the ramp stands, how high the landing is, how fast you have to be.
//   at: [x, z]     the middle of the gap. deg: which way you fly: 0 east, 90 south, 180 west, -90 north
//   gap            metres from the lip to where you can come down
//   s, len         how steep the ramp is at its lip, and how long it is
//   hk, q          how high the landing hill is and how steep its far side is. hk: 0 lands on the country as it is
//   flat           how long the top of the landing is. sheer: it ends in a drop: come in too fast and you miss it
//   run, out       how much ground is levelled before the ramp and after the landing
//   boost          speed arrows, metres before the lip
//   over           what stands in the gap, see THINGS: [kind, how many] in rows across it, or natural things that are there already
//   try            1 a decent run-up, 2 flat out, 3 the right speed and no other, 4 needs the arrows or a hill behind you, 5 nobody has ever made it
//   glide          the run-up is one smooth sweep, up or down a mountain
//   roof           the landing is a building this high
//   strand         it stands on the flat sand by the sea. These come last in the list: world.js puts them there after everything inland
export const JUMPS = [
  // Little Chipping
  { id: 'rush', name: 'Rush Hour', at: [170, 657], deg: 90, gap: 48, s: 0.46, len: 22, run: 95, out: 70, try: 1, over: 'the motorway' },
  { id: 'sweep', name: 'Supermarket Sweep', at: [-285, 470], deg: 90, gap: 74, s: 0.52, len: 26, run: 120, out: 60, try: 1, over: [['market', 1]] },
  { id: 'step', name: 'Mind the Step', at: [100, 335], deg: 180, gap: 92, s: 0.6, len: 26, run: 120, out: 0, try: 3, roof: 8, flat: 26, over: [['shop', 4]] },
  { id: 'bus', name: 'Replacement Bus Service', at: [285, 450], deg: 90, gap: 58, s: 0.5, len: 24, run: 110, out: 70, try: 1, over: [['bus', 12]] },
  { id: 'church', name: 'Sunday Service', at: [-140, 196], deg: 0, gap: 96, s: 0.82, len: 30, hk: 13, q: 0.66, run: 120, out: 60, try: 1, over: [['church', 1]] },
  { id: 'match', name: 'Extra Time', at: [-150, 552], deg: 0, gap: 143, s: 0.52, len: 32, run: 170, out: 70, try: 4, boost: [60, 115], over: [['pitch', 1]] },
  { id: 'boot', name: 'Car Boot Sale', at: [596, 500], deg: 90, gap: 54, s: 0.45, len: 22, run: 100, out: 60, try: 1, over: [['cars', 9]] },
  { id: 'multi', name: 'Multi Storey', at: [452, 430], deg: 0, gap: 94, s: 0.6, len: 26, run: 100, out: 0, try: 3, roof: 9, flat: 26, over: [['cars', 11]] },
  // Roads
  { id: 'nine', name: 'Junction 9', at: [686, 392], deg: 180, gap: 50, s: 0.46, len: 22, run: 100, out: 70, try: 1, over: 'the motorway' },
  { id: 'contra', name: 'Contraflow', at: [-935, 87], deg: 90, gap: 50, s: 0.46, len: 22, run: 100, out: 60, try: 1, over: 'the motorway' },
  { id: 'lorry', name: 'Long Vehicle', at: [420, 728], deg: 0, gap: 136, s: 0.52, len: 32, run: 150, out: 60, try: 4, boost: [55, 105], over: [['lorry', 14]] },
  { id: 'joke', name: 'Snow Joke', at: [-560, -626], deg: 90, gap: 56, s: 0.42, len: 20, run: 130, out: 60, try: 1, over: 'the motorway' },
  { id: 'fuel', name: 'Unleaded', at: [600, -20], deg: 180, gap: 76, s: 0.54, len: 26, run: 110, out: 70, try: 2, over: [['pumps', 1]] },
  // Chipping International
  { id: 'jumbo', name: 'Jumbo', at: [850, 895], deg: 0, gap: 156, s: 0.56, len: 34, run: 200, out: 110, try: 4, boost: [70, 125], over: [['jet', 3]] },
  { id: 'hangar', name: 'Hangar On', at: [1010, 957], deg: 180, gap: 90, s: 0.62, len: 28, run: 120, out: 70, try: 2, over: [['hangar', 1]] },
  { id: 'bags', name: 'Lost Luggage', at: [640, 957], deg: 0, gap: 38, s: 0.4, len: 18, run: 90, out: 60, try: 1, over: [['bags', 7]] },
  // Lower Mudford
  { id: 'barn', name: 'Barn Storm', at: [235, -215], deg: 0, gap: 60, s: 0.62, len: 24, run: 110, out: 60, try: 1, over: [['barn', 1]] },
  { id: 'hay', name: 'Hay Fever', at: [-215, -15], deg: 0, gap: 40, s: 0.42, len: 18, run: 90, out: 60, try: 1, over: [['bales', 7]] },
  { id: 'reaper', name: 'Grim Reaper', at: [330, -300], deg: 90, gap: 66, s: 0.52, len: 25, run: 110, out: 60, try: 1, over: [['combine', 6]] },
  { id: 'duck', name: 'Duck', at: [-28, -36], deg: 90, gap: 100, s: 0.6, len: 28, run: 120, out: 60, try: 2, over: 'the duck pond' },
  { id: 'wind', name: 'Wind Up', at: [410, 60], deg: -90, gap: 92, s: 0.84, len: 30, hk: 13, q: 0.68, run: 110, out: 60, try: 1, over: [['windmill', 1]] },
  { id: 'cool', name: 'Cold Storage', at: [240, -470], deg: 0, gap: 88, s: 0.58, len: 26, run: 120, out: 0, try: 3, roof: 7, flat: 25, over: [['bales', 14]] },
  // River
  { id: 'closed', name: 'Bridge Closed', at: [-598, -72], deg: 180, gap: 86, s: 0.56, len: 26, hk: 5, run: 120, out: 60, try: 2, over: 'the river' },
  { id: 'water', name: 'Troubled Water', at: [-473, 455], deg: -17, gap: 98, s: 0.56, len: 26, run: 120, out: 60, try: 2, over: 'the river' },
  { id: 'wet', name: 'Wet Weekend', at: [-392, 830], deg: 0, gap: 92, s: 0.54, len: 26, run: 120, out: 60, try: 2, over: 'the river' },
  // Tangle Wood
  { id: 'split', name: 'Splinter Group', at: [-1010, -215], deg: 0, gap: 50, s: 0.48, len: 22, run: 110, out: 60, try: 1, over: [['logs', 7]] },
  { id: 'tree', name: 'Tree Surgeon', at: [-1060, -470], deg: 0, gap: 86, s: 0.76, len: 28, hk: 11, q: 0.62, run: 120, out: 60, try: 1, over: [['copse', 1]] },
  // The Quarry
  { id: 'drop', name: 'Small Quarry', at: [-1010, 400], deg: 180, gap: 78, s: 0.46, len: 22, hk: 4, run: 110, out: 60, try: 1, over: 'the pit' },
  { id: 'dig', name: 'Dig Deep', at: [-860, 262], deg: 0, gap: 64, s: 0.5, len: 24, run: 120, out: 60, try: 1, over: [['digger', 6]] },
  // Red Canyon
  { id: 'gap', name: 'Mind the Gap', at: [895, -152], deg: 20, gap: 122, s: 0.62, len: 30, run: 150, out: 70, try: 2, over: 'the canyon' },
  { id: 'canyon', name: 'Canyon Do It', at: [917, -335], deg: -8, gap: 188, s: 0.7, len: 36, hk: 12, q: 0.58, run: 170, out: 80, try: 4, boost: [60, 115], over: 'the canyon' },
  { id: 'table', name: 'Table Manners', at: [703, 92], deg: 180, gap: 96, s: 0.8, len: 34, hk: 0, flat: 58, run: 82, out: 0, try: 2, over: 'nothing at all' },
  { id: 'prick', name: 'Prickly Subject', at: [1100, -30], deg: 90, gap: 44, s: 0.43, len: 20, run: 100, out: 60, try: 1, over: [['cacti', 1]] },
  { id: 'unlikely', name: 'The Unlikely', at: [1212, 462], deg: 51, gap: 372, s: 0.6, len: 40, run: 190, out: 60, try: 5, boost: [70, 130], over: 'most of the canyon' },
  // The Big Whites
  { id: 'ski', name: 'Ski Sunday', at: [-140, -742], deg: 90, gap: 134, s: 0.22, len: 26, hk: 0, run: 230, out: 60, try: 1, glide: 1, over: 'the ski slope' },
  { id: 'blackrun', name: 'Black Run', at: [-470, -765], deg: 90, gap: 82, s: 0.22, len: 24, hk: 0, run: 115, out: 55, try: 1, piste: 1, over: 'the ski slope' },
  { id: 'pipe', name: 'Pipe Dream', at: [499.2, -1022], deg: 90, gap: 44, s: 0.3, len: 20, hk: 0, run: 78, out: 30, try: 1, piste: 1, intoPipe: 1, over: 'the half pipe' },
  { id: 'cold', name: 'Cold Shoulder', at: [-380, -682], deg: 90, gap: 204, s: 0.36, len: 30, hk: 11, flat: 0, q: 0.34, run: 170, out: 60, try: 2, glide: 1, boost: [55, 105], over: 'the motorway' },
  { id: 'room', name: 'Room Service', at: [330, -826], deg: 90, gap: 74, s: 0.16, len: 22, hk: 0, run: 60, out: 60, try: 1, over: [['chalet', 3]] },
  { id: 'chance', name: 'Not a Chance', at: [140, -1000], deg: 8, gap: 330, s: 0.6, len: 34, hk: 0, run: 60, out: 40, try: 5, over: 'two mountains' },
  // Mount Grumble
  { id: 'hot', name: 'Hot Stuff', at: [1020, -740], deg: -90, gap: 76, s: 0.37, len: 24, hk: 5, glide: 1, run: 134, out: 65, try: 1, over: 'the volcano' },
  // Sandy Bottom
  { id: 'cone', name: 'Ninety-Nine', at: [-90, 1090], deg: 0, gap: 46, s: 0.44, len: 20, run: 100, out: 60, try: 1, over: [['icecream', 8]] },
  { id: 'castle', name: 'Sandcastle', at: [440, 1090], deg: 180, gap: 74, s: 0.62, len: 26, run: 110, out: 60, try: 1, over: [['castle', 1]] },
  { id: 'channel', name: 'The Channel', at: [-712, 1250], deg: 72.6, gap: 523, s: 0.7, len: 40, run: 190, out: 30, try: 5, boost: [70, 130], over: 'the sea' },
  // The strand: on the flat sand between the dunes and the water
  { id: 'huts', strand: 1, name: 'Hut Trick', at: [480, 1245], deg: -175, gap: 44, s: 0.44, len: 20, run: 100, out: 60, try: 1, over: [['hut', 3]] },
  { id: 'boats', strand: 1, name: 'Missed the Boat', at: [-1346, 678], deg: -133, gap: 84, s: 0.56, len: 26, run: 120, out: 60, try: 2, over: [['boat', 14]] },
  { id: 'drift', strand: 1, name: 'Long Shore Drift', at: [-1438, -225], deg: -96, gap: 136, s: 0.52, len: 32, run: 150, out: 60, try: 4, boost: [55, 105], over: [['groyne', 6]] },
  { id: 'fifty', strand: 1, name: 'Factor Fifty', at: [1436, 185], deg: 114, gap: 50, s: 0.45, len: 22, run: 100, out: 60, try: 1, over: [['parasol', 7]] },
];

// Garages, where you can change your bike: [name, x, z], each put on the nearest good place to there, north of a road and with its doors to the south, where you can see them
export const GARAGES = [['Spoke Too Soon', 40, 585], ['Chain Reaction', 90, -120], ['Wheelie Good', -770, 120], ['Cold Start', 160, -590], ['Burnt Clutch', 640, 60], ['Brake Dance', 470, 960]];
export const YARD = { ahead: 11.5, half: 4.5, slow: 22 }; // the painted box in front of one: how far from the middle of the building, half as wide as it is, and how slowly you have to come in

// What stands in the gaps and round the island: how long (along the way you fly), how wide and how high each is, and how many metres one row takes
export const THINGS = {
  bus: { l: 2.6, w: 11, h: 4.3, row: 4.1 }, cars: { l: 4.4, w: 24, h: 1.5, row: 5.6 }, lorry: { l: 2.7, w: 15, h: 4, row: 8.6 }, combine: { l: 5, w: 8.5, h: 4, row: 9 }, digger: { l: 4, w: 9, h: 3.6, row: 8.6 },
  logs: { l: 4.2, w: 14, h: 3, row: 6 }, bales: { l: 2.6, w: 12, h: 2.6, row: 4.2 }, bags: { l: 2, w: 9, h: 1.7, row: 4 }, icecream: { l: 2.5, w: 5.6, h: 3.1, row: 4.6 },
  market: { l: 58, w: 44, h: 6.5 }, shop: { l: 14, w: 22, h: 6, row: 16 }, church: { l: 40, w: 15, h: 11, tower: 25 }, pitch: { l: 100, w: 56, h: 8 }, hangar: { l: 60, w: 46, h: 17 }, jet: { l: 40, w: 44, h: 8, row: 46, tail: 15 },
  barn: { l: 22, w: 34, h: 11 }, windmill: { l: 11, w: 11, h: 17 }, pumps: { l: 26, w: 34, h: 6 }, copse: { l: 60, w: 34, h: 9 }, cacti: { l: 34, w: 24, h: 4 }, chalet: { l: 12, w: 13, h: 7, row: 17 }, castle: { l: 32, w: 30, h: 9 }, garage: { l: 9, w: 16, h: 5.2 },
  hut: { l: 4.2, w: 5.2, h: 4.2, row: 7.4 }, boat: { l: 2.8, w: 8, h: 2.2, row: 5 }, groyne: { l: 1, w: 30, h: 1.7, row: 21 }, parasol: { l: 3.2, w: 11, h: 2.7, row: 5.4 },
};
