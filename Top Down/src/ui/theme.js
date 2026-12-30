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
  Trixy: livery('#0f2318', '#5ce07e', ENAMEL, '#183626', ['#3fbf5a', ENAMEL, INK], { art: 'roundel', bar: '#5fd070', key: '#1f422f', keyOn: ENAMEL, gloss: 0.56 }),
  Roosta: livery('#1a2330', '#dce5f2', ENAMEL, '#273445', ['#c2c6cd', ENAMEL, '#e04828'], { art: 'roost', bar: '#d8dbe0', key: '#2d3b4e', keyOn: ENAMEL, gloss: 0.52 }),
  Xero: livery('#231014', '#ff564a', ENAMEL, '#381920', ['#e0261c', ENAMEL, GOLD], { art: 'wings', bar: '#ef382c', key: '#472026', keyOn: ENAMEL, gloss: 0.56 }),
  Scrub: livery('#101d3a', '#6eaaff', ENAMEL, '#1a2e59', ['#2b66e8', ENAMEL, GOLD], { art: 'table', bar: '#4682ff', key: '#213768', keyOn: ENAMEL, gloss: 0.54 }),
  Klix: livery('#1f0f24', '#f756b0', ENAMEL, '#34193c', ['#e0218a', ENAMEL, '#8a34a8'], { art: 'zigzag', bar: '#f03a9e', key: '#42204c', keyOn: ENAMEL, gloss: 0.56 }),
  Bermo: livery('#162c38', '#f4ec1a', ENAMEL, '#224252', ['#f4ec1a', ENAMEL, '#e02820'], { art: 'berm', bar: '#f4ec1a', key: '#26495c', keyOn: ENAMEL, gloss: 0.54 }),
  Pinned: livery('#102b32', '#d6e4ea', ENAMEL, '#1a424c', ['#c2c6cd', ENAMEL, INK], { art: 'pines', bar: '#cfd6de', key: '#1f4954', keyOn: ENAMEL, gloss: 0.56 }),
  Helix: livery('#15102a', '#4cedd8', ENAMEL, '#241c46', ['#6b3fd0', '#2ce0c8', ENAMEL], { art: 'whoops', bar: '#8c64f5', key: '#2c2352', keyOn: ENAMEL, gloss: 0.58 }),
  Goldie: livery('#15161a', '#d9b24a', ENAMEL, '#24262c', ['#c79a2e', ENAMEL, '#7d8087'], { art: 'burst', bar: '#d9b24a', key: '#33353d', keyOn: ENAMEL, gloss: 0.6 }),
  Blackout: livery('#9ea6b2', INK, INK, '#868f9c', [INK, ENAMEL, '#555c68'], { art: 'chevrons', bar: '#d5d8dc', gloss: 0.44, alpha: 0.22 }),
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
  pool: livery('#1c6446', ENAMEL, ENAMEL, '#165239', [GOLD, ENAMEL, RED], { line: 'Fifteen balls that never land in the same place twice.' }),
  garden: livery('#322c77', '#eecb60', ENAMEL, '#272261', ['#eecb60', ENAMEL, '#6fb08a'], { line: 'Headlights on.' }),
  ultra: livery('#121317', ENAMEL, ENAMEL, '#24262d', [ENAMEL, '#7d8087', ENAMEL], { line: 'Black. White. Flat out.', key: '#3a3d46', keyOn: ENAMEL }),
  jungle: livery('#1f4d33', '#f0a25a', ENAMEL, '#183e29', ['#e08a3f', ENAMEL, '#7fae4e'], { line: 'Off the top, past the waterfall, into the river bed.' }),
  alpine: livery('#c9d8e8', NAVY, INK, '#b2c5da', [NAVY, ENAMEL, RED], { line: 'Up the hairpins, off the ski jump, across the ice.' }),
  canyon: livery('#b5522a', '#f7dcae', ENAMEL, '#9a4321', ['#f0a24a', ENAMEL, INK], { line: 'One long way round. One big gap.' }),
  dipper: livery('#27405e', '#f3d9a4', ENAMEL, '#1f344d', ['#d8574a', ENAMEL, '#e9b44c'], { line: 'Up the lift hill. Hold on to something.' }),
  treehouse: livery('#a8641f', '#fbe3b0', ENAMEL, '#8f5319', ['#e9b44c', ENAMEL, '#3f5a34'], { line: 'All the way up the old oak. The quick way down.' }),
  explore: livery('#2f5a44', '#f2dfa8', ENAMEL, '#264a38', [GOLD, ENAMEL, RED], { line: '' }), // the island in explore/
  bigair: livery('#b53d20', '#ffe3a8', ENAMEL, '#962f17', [GOLD, ENAMEL, '#26548a'], { line: 'Six ramps, huge hangtime, scored out of ten.' }),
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
