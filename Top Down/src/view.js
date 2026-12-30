// How close the camera is while you race: Wide shows the most road, Close and Rider bring you nearer to the bikes,
// and Behind rides along behind you whichever way you go. Pure logic: main.js moves the camera.
// Races & time trials default to Close (`view`); Explore open world defaults to Behind (`exploreView`).
import { OPTIONS, settings, change } from './settings.js';

export const VIEWS = { wide: 1, close: 0.68, rider: 0.47, behind: 1 }; // the share of the usual distance
const { choices } = OPTIONS.find((o) => o.key === 'view');
let exploreMode = false;
export function setViewMode(free) { exploreMode = !!free; }
export const activeViewKey = () => (exploreMode ? 'exploreView' : 'view');
const current = () => settings[activeViewKey()];

export const viewName = () => choices.find(([id]) => id === current())[1];
export function nextView() { const k = activeViewKey(); change(k, choices[(choices.findIndex(([id]) => id === settings[k]) + 1) % choices.length][0]); return viewName(); }
// Whether the camera rides behind the rider right now. Countdown and finish stay wide from the usual side
export const isBehind = (racing = true, count = 0) => current() === 'behind' && racing && count <= 0.6;
// What the distance should be a share of now. The countdown and the finish are always wide: there are lights to see, and a crowd
export const wanted = (racing, count) => (racing && count <= 0.6 ? VIEWS[current()] : 1);

// How much of the usual lead the camera has over the bike, along the screen and up it, or down it. Closer in there is less road to see, so the bike sits further back in the picture. Not to the sides on a tall narrow screen
export const lead = (share, down, aspect) => share * (1 + (1 - share) * (down ? 0.2 : 0.9) * (down === null ? Math.min(1, Math.max(0, aspect - 0.6)) : 1));

// Looking ahead to a landing, or behind on a fast bend or a big drop, the camera could leave the bike out of the picture. This is how far to move it for that, along and down the screen. x, y, z: the bike, from the place the camera looks at. far: how far away the camera is
const HALF = Math.tan((17.5 * Math.PI) / 180), UP = 0.692, BACK = 0.722; // half the lens, and which way the camera looks (0.72 up to 0.69 back, see moveCamera)
export const safe = (share) => 0.84 - 0.24 * Math.min(1, (1 - share) / 0.32); // how far out the bike may be: 1 is the edge. Closer in it is bigger, and needs more room
export function tug(x, y, z, far, aspect, share, dt) {
  const half = Math.max(8, far - y * BACK - z * UP) * HALF, over = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - safe(share)), k = 1 - Math.exp(-40 * dt);
  return [over(x / (half * aspect)) * half * aspect * k, (-over((y * UP - z * BACK) / half) * half * k) / BACK];
}
