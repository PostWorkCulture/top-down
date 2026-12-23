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
];
