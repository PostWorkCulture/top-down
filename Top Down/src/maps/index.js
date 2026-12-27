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
import jungle from './jungle.js';
import alpine from './alpine.js';
import canyon from './canyon.js';
import dipper from './dipper.js';
import treehouse from './treehouse.js';
import volcano from './volcano.js';
import moon from './moon.js';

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
  { id: 'jungle', name: 'Jungle', data: jungle, scene: () => import('../scenes/jungle.js'), wait: 'Cutting back the leaves' },
  { id: 'alpine', name: 'Snow pass', data: alpine, scene: () => import('../scenes/alpine.js'), wait: 'Clearing the snow' },
  { id: 'canyon', name: 'Red canyon', data: canyon, scene: () => import('../scenes/canyon.js'), wait: 'Sweeping off the sand' },
  { id: 'dipper', name: 'Big dipper', data: dipper, scene: () => import('../scenes/dipper.js'), wait: 'Oiling the chain' },
  { id: 'treehouse', name: 'Treehouse', data: treehouse, scene: () => import('../scenes/treehouse.js'), wait: 'Nailing down the planks' },
  { id: 'volcano', name: 'Volcano', data: volcano, scene: () => import('../scenes/volcano.js'), wait: 'Warming up the lava' },
  { id: 'moon', name: 'Moon base', data: moon, scene: () => import('../scenes/moon.js'), wait: 'Fuelling the rocket' },
];

// What kind of place each track is, for the track menu, in the order they are shown. A new player starts on the very first one, Island circuit.
// Every map is in exactly one group, or in RESTING, see test/groups.mjs.
export const GROUPS = [
  { id: 'circuits', name: 'Circuits', maps: ['island', 'ultra', 'jungle', 'alpine', 'canyon', 'garden'] },
  { id: 'adventures', name: 'Adventures', maps: ['dipper', 'treehouse', 'volcano', 'moon'] },
  { id: 'dining', name: 'Dining', maps: ['breakfast'] },
  { id: 'games', name: 'Games', maps: ['pool'] },
];
// Off the menu for now, but still here, still tested, and still there with ?map=<id> in the address. To bring one back, move its id up into GROUPS.
export const RESTING = ['golf', 'workbench', 'music', 'desk', 'bath', 'sushi', 'maze', 'picnic'];
export const listed = (m) => !RESTING.includes(m.id);
export const groupOf = (m) => GROUPS.find((G) => G.maps.includes(m.id)) || GROUPS.at(-1);
export const inOrder = (maps) => { const all = GROUPS.flatMap((G) => G.maps), at = (m) => (all.includes(m.id) ? all.indexOf(m.id) : 99); return [...maps].sort((a, b) => at(a) - at(b)); };
