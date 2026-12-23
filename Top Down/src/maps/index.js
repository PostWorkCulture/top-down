import island from './island.js';
import breakfast from './breakfast.js';
import pool from './pool.js';
import bath from './bath.js';
import workbench from './workbench.js';
import desk from './desk.js';
import golf from './golf.js';
import sushi from './sushi.js';
import music from './music.js';
import garden from './garden.js';
import pinball from './pinball.js';
import xmas from './xmas.js';
import cake from './cake.js';
import maze from './maze.js';
import lab from './lab.js';
import picnic from './picnic.js';
import chess from './chess.js';
import bed from './bed.js';
import sandpit from './sandpit.js';

// Playable maps have `data`, and `scene`, which loads the code that draws them.
// The rest are placeholders shown on the title screen.
export const MAPS = [
  { id: 'island', name: 'Island circuit', data: island, scene: () => import('../scenes/island.js'), wait: 'Building the island', best: 'island-2' },
  { id: 'breakfast', name: 'Breakfast table', data: breakfast, scene: () => import('../scenes/breakfast.js'), wait: 'Laying the table', best: 'breakfast-2' }, // best: a new name when a layout changes, so old lap times don't count against it
  { id: 'pool', name: 'Pool table', data: pool, scene: () => import('../scenes/pool.js'), wait: 'Racking the balls', best: 'pool-2' },
  { id: 'bath', name: 'Bathtub', data: bath, scene: () => import('../scenes/bath.js'), wait: 'Running the bath' },
  { id: 'workbench', name: 'Workbench', data: workbench, scene: () => import('../scenes/workbench.js'), wait: 'Switching everything on' },
  { id: 'desk', name: 'School desk', data: desk, scene: () => import('../scenes/desk.js'), wait: 'Sharpening the pencils' },
  { id: 'golf', name: 'Crazy golf', data: golf, scene: () => import('../scenes/golf.js'), wait: 'Oiling the windmill' },
  { id: 'sushi', name: 'Sushi bar', data: sushi, scene: () => import('../scenes/sushi.js'), wait: 'Starting the belts' },
  { id: 'music', name: 'Music room', data: music, scene: () => import('../scenes/music.js'), wait: 'Tuning up' },
  { id: 'garden', name: 'Garden at night', data: garden, scene: () => import('../scenes/garden.js'), wait: 'Lighting the lamps' },
  { id: 'pinball', name: 'Pinball', data: pinball, scene: () => import('../scenes/pinball.js'), wait: 'Loading the balls' },
  { id: 'xmas', name: 'Under the Christmas tree', data: xmas, scene: () => import('../scenes/xmas.js'), wait: 'Wrapping the presents' },
  { id: 'cake', name: 'Birthday cake', data: cake, scene: () => import('../scenes/cake.js'), wait: 'Lighting the candles' },
  { id: 'maze', name: 'Marble maze', data: maze, scene: () => import('../scenes/maze.js'), wait: 'Counting the marbles' },
  { id: 'lab', name: 'Science lab', data: lab, scene: () => import('../scenes/lab.js'), wait: 'Putting the goggles on' },
  { id: 'picnic', name: 'Picnic blanket', data: picnic, scene: () => import('../scenes/picnic.js'), wait: 'Spreading the blanket' },
  { id: 'chess', name: 'Chess board', data: chess, scene: () => import('../scenes/chess.js'), wait: 'Setting up the pieces' },
  { id: 'bed', name: 'Bedtime', data: bed, scene: () => import('../scenes/bed.js'), wait: 'Plumping the pillows' },
  { id: 'sandpit', name: 'Sandpit', data: sandpit, scene: () => import('../scenes/sandpit.js'), wait: 'Raking the sand' },
];

// How hard each track is, for the track menu. Easiest first, so a new player starts on the first one. Every map is in exactly one,
// see test/levels.mjs. Set by how often a careless driver comes off, and how much on the track moves.
export const LEVELS = [
  { id: 'easy', name: 'Easy', maps: ['picnic', 'chess', 'bed', 'sandpit', 'garden', 'sushi'] },
  { id: 'medium', name: 'Medium', maps: ['island', 'music', 'xmas', 'golf', 'cake', 'breakfast'] },
  { id: 'hard', name: 'Hard', maps: ['pool', 'desk', 'lab', 'pinball', 'bath', 'workbench', 'maze'] },
];
export const levelOf = (m) => LEVELS.find((L) => L.maps.includes(m.id)) || LEVELS.at(-1);
export const byLevel = (maps) => { const all = LEVELS.flatMap((L) => L.maps), at = (m) => (all.includes(m.id) ? all.indexOf(m.id) : 99); return [...maps].sort((a, b) => at(a) - at(b)); };
