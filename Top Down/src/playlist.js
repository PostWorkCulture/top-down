// Which song goes where. songs.js has the notes; this part is small, because the game itself needs it straight away.
export const TITLES = { smoke: 'Smoke ring', nightshade: 'Nightshade', whiteout: 'Whiteout', dustdevil: 'Dust devil', magma: 'Magma', lowgravity: 'Low gravity', saltair: 'Salt air', blackout: 'Blackout', undergrowth: 'Undergrowth' };
const KINDS = { triphop: ['smoke', 'nightshade', 'whiteout'], trap: ['dustdevil', 'magma', 'lowgravity'], edm: ['saltair', 'blackout', 'undergrowth'] };
// The choices in Settings
export const STYLES = [['mix', 'Suits the track'], ['triphop', 'Trip hop'], ['trap', 'Trap'], ['edm', 'EDM']];
const SUITS = { island: 'saltair', ultra: 'blackout', jungle: 'undergrowth', alpine: 'whiteout', canyon: 'dustdevil', garden: 'nightshade', dipper: 'undergrowth', treehouse: 'lowgravity', volcano: 'magma', moon: 'lowgravity', breakfast: 'saltair', pool: 'nightshade', explore: 'saltair', bigair: 'dustdevil' };
const MENU = { mix: 'smoke', triphop: 'smoke', trap: 'lowgravity', edm: 'saltair' };
export const menuSong = (style) => MENU[style] || MENU.mix;
// The song for a track. With one style chosen, a track keeps its own song if that is the style, and the rest take turns
export function raceSong(style, map) { const own = SUITS[map] || 'whiteout', list = KINDS[style]; return !list || list.includes(own) ? own : list[Math.max(0, Object.keys(SUITS).indexOf(map)) % list.length]; }
