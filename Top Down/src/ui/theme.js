// Colours and words for the menus, one entry per car, map and cup. They are racing paints: deep
// colours, lettered in enamel, with three livery stripes along the edge.
//   flood: the colour that fills the screen   type: the giant lettering on it
//   on: small text on the flood               shade: shadows on it
//   s1, s2, s3: the stripes, from the flood outwards
// Cars also have art, the picture behind them (backdrops.js), and bar, the colour of their stat bars.
// Optional: key and keyOn, for the buttons, where the usual ink would not show up, and gloss, how well the floor reflects the car.
export const INK = '#17181d', ENAMEL = '#f6f0e2';
const livery = (flood, type, on, shade, [s1, s2, s3], more = {}) => ({ flood, type, on, shade, s1, s2, s3, ...more });
const RED = '#c9392b', GOLD = '#efb23a', SKY = '#7fb2d9', NAVY = '#1c2f57', GREEN = '#1d5a43';

export const CARS = {
  Trax: livery('#1d4789', GOLD, ENAMEL, '#173a71', [RED, ENAMEL, SKY], { art: 'tread', bar: GOLD }),
  Mustwang: livery('#1b6468', ENAMEL, ENAMEL, '#155156', [ENAMEL, GOLD, RED], { art: 'burst', bar: '#e4604c' }),
  'Le Mental': livery('#e3a02c', NAVY, INK, '#cc8a1b', [NAVY, ENAMEL, '#c8502a'], { art: 'loop', bar: GOLD }),
  Stag: livery('#8fb59b', '#184a38', INK, '#7aa388', ['#184a38', ENAMEL, '#c4842a'], { art: 'pines', bar: '#8fc4a2' }),
  Scorpion: livery('#4a2c69', '#ecc53a', ENAMEL, '#3b2255', ['#ecc53a', ENAMEL, '#d8602b'], { art: 'dunes', bar: '#ecc53a' }),
  Juggernaut: livery('#a5c6bf', '#a93a1c', INK, '#8db1aa', ['#a93a1c', ENAMEL, '#1b5560'], { art: 'chevrons', bar: '#e0793f' }),
  Bonecrusher: livery('#d17632', ENAMEL, INK, '#b8622a', [GREEN, ENAMEL, GOLD], { art: 'mesas', bar: '#e6964f' }),
  Stonx: livery('#b9b645', '#46206f', INK, '#a19e33', ['#46206f', ENAMEL, GREEN], { art: 'chart', bar: '#c9c552' }),
  Neon: livery('#0a0e1c', ENAMEL, ENAMEL, '#123a56', ['#35c3ea', ENAMEL, '#d13f78'], { art: 'night', bar: '#35c3ea', key: '#2b3656', keyOn: ENAMEL, gloss: 0.6 }),
  'The Cops': livery('#1d3a75', ENAMEL, ENAMEL, '#162e5f', [RED, ENAMEL, '#5b93d3'], { art: 'beacon', bar: GOLD }),
  Vicious: livery('#d58f97', '#6b1024', INK, '#c07a83', ['#6b1024', ENAMEL, '#587f36'], { art: 'jaws', bar: '#9cc451' }),
  Apex: livery('#a7bcda', '#212e5e', INK, '#90a7c8', ['#c73f77', ENAMEL, '#212e5e'], { art: 'kerb', bar: '#e077a2' }),
  Triple: livery('#1f5a36', ENAMEL, ENAMEL, '#18492b', ['#3fbf5a', ENAMEL, INK], { art: 'roundel', bar: '#5fd070' }),
  Roost: livery('#26323f', ENAMEL, ENAMEL, '#1e2833', ['#c2c6cd', ENAMEL, '#7d8087'], { art: 'roost', bar: '#d8dbe0', key: '#394655', keyOn: ENAMEL }),
  Holeshot: livery('#ece4d0', '#b3261e', INK, '#d8cfb8', ['#d4241a', INK, GOLD], { art: 'burst', bar: '#d4241a' }),
  Scrub: livery('#c9d6e6', NAVY, INK, '#b2c2d6', ['#1f4fc4', ENAMEL, GOLD], { art: 'table', bar: '#2f6fe8' }),
  Kicker: livery('#eadfe6', '#a8186a', INK, '#d8cbd3', ['#e0218a', INK, ENAMEL], { art: 'zigzag', bar: '#e0218a' }),
  Berm: livery('#23262c', '#f2c318', ENAMEL, '#30343c', ['#f2c318', ENAMEL, '#7d8087'], { art: 'berm', bar: '#f2c318', key: '#3a3d46', keyOn: ENAMEL }),
  Pinned: livery('#16424a', ENAMEL, ENAMEL, '#11353c', ['#c2c6cd', ENAMEL, INK], { art: 'pines', bar: '#c2c6cd' }),
  Hush: livery('#d9d4e8', '#3d2a80', INK, '#c5bfd9', ['#6b3fd0', ENAMEL, '#2bb6a8'], { art: 'whoops', bar: '#7a52e0' }),
  Podium: livery('#15161a', '#d9b24a', ENAMEL, '#24262c', ['#c79a2e', ENAMEL, '#7d8087'], { art: 'burst', bar: '#d9b24a', key: '#33353d', keyOn: ENAMEL, gloss: 0.6 }),
  Blackout: livery('#c9ccd1', INK, INK, '#b4b8be', [INK, ENAMEL, '#7d8087'], { art: 'chevrons', bar: '#d5d8dc' }),
};
const PLAIN = livery('#1d4789', ENAMEL, ENAMEL, '#173a71', [RED, ENAMEL, SKY], { line: '' });
// A car without an entry above gets colours made from its own paint, and no caption.
function fromPaint(color) {
  let c = [color >> 16, (color >> 8) & 255, color & 255]; const light = (q) => (0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2]) / 255, mix = (q, to, k) => q.map((v) => Math.round(v + (to - v) * k)), css = (q) => hex((q[0] << 16) | (q[1] << 8) | q[2]);
  if (light(c) < 0.22) c = mix(c, 255, 0.3); // near-black paint would swallow the buttons
  const pale = light(c) > 0.5; return { flood: css(c), type: pale ? INK : ENAMEL, on: pale ? INK : ENAMEL, shade: css(mix(c, 0, 0.2)), s1: RED, s2: ENAMEL, s3: GOLD, line: '' };
}
export const carTheme = (style) => CARS[style?.name] || (Number.isFinite(style?.color) ? fromPaint(style.color) : PLAIN);

export const MAPS = {
  island: livery('#17686f', ENAMEL, ENAMEL, '#12565c', [GOLD, ENAMEL, RED], { line: 'Snow, sand, sea and a train that won’t wait.' }),
  breakfast: livery('#e2a93c', '#a3301e', INK, '#cb922a', ['#a3301e', ENAMEL, NAVY], { line: 'Through the loaf, under the paper, off the table.' }),
  golf: livery('#d6838f', ENAMEL, INK, '#c06f7c', [GREEN, ENAMEL, GOLD], { line: 'Mind the windmill. It minds you.' }),
  sushi: livery('#8c1d27', '#ebc577', ENAMEL, '#73151e', ['#ebc577', ENAMEL, INK], { line: 'The road is moving. So is dinner.' }),
  music: livery('#5c2769', ENAMEL, ENAMEL, '#4a1d55', [GOLD, ENAMEL, '#d0578b'], { line: 'The track is an instrument, and six bikes are playing it.' }),
  workbench: livery('#d0732f', ENAMEL, INK, '#b86126', [NAVY, ENAMEL, GOLD], { line: 'Everything in Dad’s garage is switched on.' }),
  pool: livery('#1c6446', ENAMEL, ENAMEL, '#165239', [GOLD, ENAMEL, RED], { line: 'Fifteen balls that never land in the same place twice.' }),
  desk: livery('#6f9fc2', ENAMEL, INK, '#5b8bb0', [NAVY, ENAMEL, GOLD], { line: 'Two desks, one gap.' }),
  bath: livery('#d99aa5', ENAMEL, INK, '#c58590', ['#1b6468', ENAMEL, RED], { line: 'The bath fills up while you race in it.' }),
  maze: livery('#2b5788', ENAMEL, ENAMEL, '#224771', [GOLD, ENAMEL, RED], { line: 'Hold on, it is tipping again.' }),
  picnic: livery('#8aa552', ENAMEL, INK, '#768f42', [RED, ENAMEL, NAVY], { line: 'Sunshine, sandwiches, no hurry.' }),
  garden: livery('#322c77', '#eecb60', ENAMEL, '#272261', ['#eecb60', ENAMEL, '#6fb08a'], { line: 'Headlights on.' }),
  ultra: livery('#121317', ENAMEL, ENAMEL, '#24262d', [ENAMEL, '#7d8087', ENAMEL], { line: 'Black. White. Flat out.', key: '#3a3d46', keyOn: ENAMEL }),
  jungle: livery('#1f4d33', '#f0a25a', ENAMEL, '#183e29', ['#e08a3f', ENAMEL, '#7fae4e'], { line: 'Off the top, past the waterfall, into the river bed.' }),
  alpine: livery('#c9d8e8', NAVY, INK, '#b2c5da', [NAVY, ENAMEL, RED], { line: 'Up the hairpins, off the ski jump, across the ice.' }),
  canyon: livery('#b5522a', '#f7dcae', ENAMEL, '#9a4321', ['#f0a24a', ENAMEL, INK], { line: 'One long way round. One big gap.' }),
  dipper: livery('#27405e', '#f3d9a4', ENAMEL, '#1f344d', ['#d8574a', ENAMEL, '#e9b44c'], { line: 'Up the lift hill. Hold on to something.' }),
  treehouse: livery('#a8641f', '#fbe3b0', ENAMEL, '#8f5319', ['#e9b44c', ENAMEL, '#3f5a34'], { line: 'All the way up the old oak. The quick way down.' }),
  explore: livery('#2f5a44', '#f2dfa8', ENAMEL, '#264a38', [GOLD, ENAMEL, RED], { line: '' }), // the island in explore/
  volcano: livery('#2b2324', '#ff9a4a', ENAMEL, '#3a2e2e', ['#f0641e', '#efe3c8', '#8c2a16'], { line: 'Round it, up it, over the top of it.', key: '#4a3a39', keyOn: ENAMEL }),
  moon: livery('#6d7480', ENAMEL, ENAMEL, '#5b626d', ['#f0641e', ENAMEL, INK], { line: 'One small leap for a very small bike.' }),
};
// The tournament's cups (see tournament.js). night: the sky at the prize giving
export const CUPS = {
  paper: livery('#1d5a43', ENAMEL, ENAMEL, '#174a37', [GOLD, ENAMEL, '#c4772f'], { night: '#0f2c23' }),
  sippy: livery('#7ea6c4', ENAMEL, INK, '#6a93b2', [NAVY, ENAMEL, RED], { night: '#14233f' }),
  egg: livery('#e2ab3d', '#a3301e', INK, '#cb942b', ['#a3301e', ENAMEL, '#1b6468'], { night: '#11333a' }),
  tea: livery('#8f2622', '#f0dab2', ENAMEL, '#771d1a', ['#f0dab2', '#3f6ea8', ENAMEL], { night: '#33100f' }),
  gold: livery('#35214f', '#eab63f', ENAMEL, '#291840', ['#eab63f', ENAMEL, '#a11a45'], { night: '#1c1230' }),
};
export const cupTheme = (cup) => CUPS[cup?.id] || PLAIN;
// The same cup at night, for the prize giving: fireworks need a dark sky.
export function nightTheme(cup) { const t = cupTheme(cup); return { flood: t.night || INK, shade: INK, type: t.on === INK ? t.flood : t.type, on: ENAMEL, key: ENAMEL, cup: t.flood, ink: t.on, s1: t.s1, s2: t.s2, s3: t.s3 }; }
export const mapTheme = (map) => MAPS[map?.id] || PLAIN;

export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
export const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
export const clock = (t) => { if (!Number.isFinite(t)) return '-:--.--'; const c = Math.round(t * 100); return `${Math.floor(c / 6000)}:${((c % 6000) / 100).toFixed(2).padStart(5, '0')}`; }; // rounded first, or 59.997 reads 0:60.00

export function paint(theme, el = document.documentElement) {
  for (const k of ['flood', 'type', 'on', 'shade', 's1', 's2', 's3']) el.style.setProperty(`--${k}`, theme[k]);
  el.style.setProperty('--bar', theme.bar || theme.type); for (const [k, v] of [['key', theme.key], ['key-on', theme.key && (theme.keyOn || INK)], ['well', theme.key && 'rgb(246 240 226 / .2)']]) if (v) el.style.setProperty(`--${k}`, v); else el.style.removeProperty(`--${k}`);
}
