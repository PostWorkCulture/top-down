// Colours and words for the menus, one entry per car and per map.
//   flood: the colour that fills the screen   type: the giant lettering on it
//   on: small text on the flood               shade: tyre marks and shadows on it
// Cars also have art, the picture behind them (backdrops.js), and bar, the colour of their stat bars.
// Optional: key, for the buttons, where the usual ink would not show up, and gloss, how well the floor reflects the car.
export const INK = '#151a3a';
const WHITE = '#ffffff';

export const CARS = {
  Trax: { flood: '#2459dd', type: '#ffc63d', on: WHITE, shade: '#1a43b4', art: 'tread', bar: '#ffc63d' },
  Mustwang: { flood: '#12a79f', type: WHITE, on: INK, shade: '#0b857f', art: 'burst', bar: '#ff5b4a' },
  'Le Mental': { flood: '#ffc52b', type: '#1b3fd0', on: INK, shade: '#e9a50c', art: 'loop', bar: '#ffc52b' },
  Stag: { flood: '#7fdcae', type: '#0c5b48', on: INK, shade: '#57c08d', art: 'pines', bar: '#7fdcae' },
  Scorpion: { flood: '#6438dc', type: '#d9f23a', on: WHITE, shade: '#4d27b4', art: 'dunes', bar: '#d9f23a' },
  Juggernaut: { flood: '#a3e0d8', type: '#d9481a', on: INK, shade: '#7cc7bd', art: 'chevrons', bar: '#ff7a35' },
  Bonecrusher: { flood: '#ff8a34', type: '#fff1d6', on: INK, shade: '#e05f10', art: 'mesas', bar: '#ffa552' },
  Stonx: { flood: '#c9dc33', type: '#5716c4', on: INK, shade: '#a9bd17', art: 'chart', bar: '#c9dc33' },
  Neon: { flood: '#0a0e1c', type: WHITE, on: WHITE, shade: '#123a56', art: 'night', bar: '#2fd2ff', key: WHITE, gloss: 0.6 },
  'The Cops': { flood: '#1b49dc', type: WHITE, on: WHITE, shade: '#1335a6', art: 'beacon', bar: '#ffd04a' },
  Vicious: { flood: '#ff86ab', type: '#7d1023', on: INK, shade: '#ea668f', art: 'jaws', bar: '#a6ea2a' },
  Apex: { flood: '#a9c6ff', type: '#1c2560', on: INK, shade: '#86a9ee', art: 'kerb', bar: '#ff6bab' },
};
const PLAIN = { flood: '#2459dd', type: WHITE, on: WHITE, shade: '#1a43b4', line: '' };
// A car without an entry above gets colours made from its own paint, and no caption.
function fromPaint(color) {
  let c = [color >> 16, (color >> 8) & 255, color & 255]; const light = (q) => (0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2]) / 255, mix = (q, to, k) => q.map((v) => Math.round(v + (to - v) * k)), css = (q) => hex((q[0] << 16) | (q[1] << 8) | q[2]);
  if (light(c) < 0.22) c = mix(c, 255, 0.3); // near-black paint would swallow the buttons
  const pale = light(c) > 0.5; return { flood: css(c), type: pale ? INK : WHITE, on: pale ? INK : WHITE, shade: css(mix(c, 0, 0.2)), line: '' };
}
export const carTheme = (style) => CARS[style?.name] || (Number.isFinite(style?.color) ? fromPaint(style.color) : PLAIN);

export const MAPS = {
  island: { flood: '#0fa3b1', type: WHITE, on: INK, shade: '#0a8490', line: 'Snow, sand, sea and a train that won’t wait.' },
  breakfast: { flood: '#ffbf3f', type: '#d23a2a', on: INK, shade: '#eca11a', line: 'Through the loaf, under the paper, off the table.' },
  golf: { flood: '#ff7fae', type: WHITE, on: INK, shade: '#e85f92', line: 'Mind the windmill. It minds you.' },
  sushi: { flood: '#b3202c', type: '#ffd76a', on: WHITE, shade: '#8a121e', line: 'The road is moving. So is dinner.' },
  music: { flood: '#a81fc0', type: WHITE, on: WHITE, shade: '#841796', line: 'The track is an instrument, and nine cars are playing it.' },
  pinball: { flood: '#d4115f', type: '#ffe25a', on: WHITE, shade: '#a80c4a', line: 'You are the ball.' },
  workbench: { flood: '#ff8a3c', type: WHITE, on: INK, shade: '#e36d1e', line: 'Everything in Dad’s garage is switched on.' },
  pool: { flood: '#12985f', type: WHITE, on: INK, shade: '#0c7a4b', line: 'Fifteen balls that never land in the same place twice.' },
  desk: { flood: '#3aa5f2', type: WHITE, on: INK, shade: '#1f86d3', line: 'Two desks, one gap.' },
  bath: { flood: '#ff8fb4', type: WHITE, on: INK, shade: '#ee6c98', line: 'The bath fills up while you race in it.' },
  xmas: { flood: '#c4182a', type: '#ffe2a0', on: WHITE, shade: '#96101f', line: 'Drive through the presents. All of them.' },
  lab: { flood: '#8fe0c8', type: '#10302c', on: INK, shade: '#5cc2a8', line: 'Do not touch the rays. Touch the rays.' },
  maze: { flood: '#3f8fd6', type: '#ffffff', on: INK, shade: '#2a6cae', line: 'Hold on, it is tipping again.' },
  cake: { flood: '#ff9ec4', type: '#5a2038', on: INK, shade: '#e87aa6', line: 'Get round it before they finish it.' },
  picnic: { flood: '#8fc450', type: WHITE, on: INK, shade: '#74a83a', line: 'Sunshine, sandwiches, no hurry.' },
  chess: { flood: '#d9b380', type: '#1f5a3c', on: INK, shade: '#c29a64', line: 'Your move.' },
  bed: { flood: '#a9c8f5', type: '#27407e', on: INK, shade: '#88aee6', line: 'Soft landings only.' },
  sandpit: { flood: '#f2cf85', type: '#d9561a', on: INK, shade: '#dcb464', line: 'Up, round and over your own road.' },
  garden: { flood: '#4b3bd6', type: '#ffe06a', on: WHITE, shade: '#382ab0', line: 'Headlights on.' },
};
// The tournament's cups (see tournament.js)
export const CUPS = {
  paper: { flood: '#8fd8b4', type: WHITE, on: INK, shade: '#6cbf98' },
  sippy: { flood: '#6cc6f2', type: WHITE, on: INK, shade: '#4aabdc' },
  egg: { flood: '#ffcb45', type: '#e2532a', on: INK, shade: '#eab128' },
  tea: { flood: '#cb322d', type: '#ffe7c4', on: WHITE, shade: '#a32420' },
  gold: { flood: '#5b22b5', type: '#ffcb3d', on: WHITE, shade: '#441788' },
};
export const cupTheme = (cup) => CUPS[cup?.id] || PLAIN;
// The same cup at night, for the prize giving: fireworks need a dark sky.
export function nightTheme(cup) {
  const t = cupTheme(cup), rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), a = rgb(t.shade), b = rgb(INK), mix = (k, d) => `#${a.map((v, i) => Math.round((v * k + b[i] * (1 - k)) * d).toString(16).padStart(2, '0')).join('')}`;
  return { flood: mix(0.07, 0.95), shade: mix(0.04, 0.6), type: t.on === INK ? t.flood : t.type, on: WHITE, key: WHITE, cup: t.flood, ink: t.on };
}
export const mapTheme = (map) => MAPS[map?.id] || PLAIN;

export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
export const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
export const clock = (t) => { if (!Number.isFinite(t)) return '-:--.--'; const c = Math.round(t * 100); return `${Math.floor(c / 6000)}:${((c % 6000) / 100).toFixed(2).padStart(5, '0')}`; }; // rounded first, or 59.997 reads 0:60.00

export function paint(theme, el = document.documentElement) {
  for (const k of ['flood', 'type', 'on', 'shade']) el.style.setProperty(`--${k}`, theme[k]);
  el.style.setProperty('--bar', theme.bar || theme.type); for (const [k, v] of [['key', theme.key], ['key-on', theme.key && INK], ['well', theme.key && 'rgb(255 255 255 / .2)']]) if (v) el.style.setProperty(`--${k}`, v); else el.style.removeProperty(`--${k}`);
}
