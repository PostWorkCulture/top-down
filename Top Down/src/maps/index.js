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
import maze from './maze.js';
import picnic from './picnic.js';
import ultra from './ultra.js';

// Playable maps have `data`, and `scene`, which loads the code that draws them.
// The rest are placeholders shown on the title screen.
export const MAPS = [
  { id: 'island', name: 'Island circuit', data: island, scene: () => import('../scenes/island.js'), wait: 'Building the island', best: 'island-4' },
  { id: 'breakfast', name: 'Breakfast table', data: breakfast, scene: () => import('../scenes/breakfast.js'), wait: 'Laying the table', best: 'breakfast-3' }, // best: a new name when a layout changes, so old lap times don't count against it
  { id: 'pool', name: 'Pool table', data: pool, scene: () => import('../scenes/pool.js'), wait: 'Racking the balls', best: 'pool-3' },
  { id: 'bath', name: 'Bathtub', data: bath, scene: () => import('../scenes/bath.js'), wait: 'Running the bath' },
  { id: 'workbench', name: 'Workbench', data: workbench, scene: () => import('../scenes/workbench.js'), wait: 'Switching everything on' },
  { id: 'desk', name: 'School desk', data: desk, scene: () => import('../scenes/desk.js'), wait: 'Sharpening the pencils' },
  { id: 'golf', name: 'Crazy golf', data: golf, scene: () => import('../scenes/golf.js'), wait: 'Oiling the windmill' },
  { id: 'sushi', name: 'Sushi bar', data: sushi, scene: () => import('../scenes/sushi.js'), wait: 'Starting the belts', best: 'sushi-2' },
  { id: 'music', name: 'Music room', data: music, scene: () => import('../scenes/music.js'), wait: 'Tuning up' },
  { id: 'garden', name: 'Garden at night', data: garden, scene: () => import('../scenes/garden.js'), wait: 'Lighting the lamps', best: 'garden-2' },
  { id: 'maze', name: 'Marble maze', data: maze, scene: () => import('../scenes/maze.js'), wait: 'Counting the marbles', best: 'maze-2' },
  { id: 'picnic', name: 'Picnic blanket', data: picnic, scene: () => import('../scenes/picnic.js'), wait: 'Spreading the blanket', best: 'picnic-2' },
  { id: 'ultra', name: 'Ultra', data: ultra, scene: () => import('../scenes/ultra.js'), wait: 'Drawing the line' },
];

// How hard each track is, for the track menu. Easiest first, and a new player starts on the very first one, Island circuit. Every map
// is in exactly one, or in RESTING, see test/levels.mjs. Set by how often a careless driver comes off, and how much on the track moves.
export const LEVELS = [
  { id: 'easy', name: 'Easy', maps: ['island', 'ultra', 'picnic', 'garden'] },
  { id: 'medium', name: 'Medium', maps: ['breakfast', 'sushi'] },
  { id: 'hard', name: 'Hard', maps: ['pool', 'maze'] },
];
// Off the menu for now, but still here, still tested, and still there with ?map=<id> in the address. To bring one back, move its id up into LEVELS.
export const RESTING = ['golf', 'workbench', 'music', 'desk', 'bath'];
export const listed = (m) => !RESTING.includes(m.id);
export const levelOf = (m) => LEVELS.find((L) => L.maps.includes(m.id)) || LEVELS.at(-1);
export const byLevel = (maps) => { const all = LEVELS.flatMap((L) => L.maps), at = (m) => (all.includes(m.id) ? all.indexOf(m.id) : 99); return [...maps].sort((a, b) => at(a) - at(b)); };
