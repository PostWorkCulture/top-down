// The tournament: five cups of four races, getting harder as you go.
// Points add up over the cup, and the top three open the next one. Rules and saving only,
// no drawing. Progress is kept in the browser.
import { plain } from './layouts.js';

export const ON = false; // switched off for now: the game is Race and Time trial. Make this true and it is all back, menu and trophies included. First swap the tracks in RESTING (src/maps/index.js) out of the cups below

// level: how the other drivers race and where you start. See Race.reset in sim.js.
//   pace: their speed   slot: your place on the grid, 0 is the front   lead: who is quickest
//   rivals: values given to each of their cars, see makeCar
// races: the map, the laps and how the track is laid out, see layouts.js. more: extra pace for this race, or less if it is below 0, for a track that is hard to stay on.
// Four races a cup, no map twice in one cup, and every map in at least one. Rivals keep coming off
// Crazy golf by its short cuts, so it is left out of the cups that would need it. Nothing runs backwards: a drop off a table has no natural way back up.
export const CUPS = [
  { id: 'paper', name: 'Paper Cup', grade: 'Warm-up', line: 'Four gentle tracks to find your feet on.', level: { pace: 0.86, slot: 1, lead: 4, rivals: { lag: 0.12, chase: 0, eager: 6 } },
    races: [{ map: 'island', laps: 2, shut: [0, 1] }, { map: 'picnic', laps: 3, shut: [0, 1] }, { map: 'garden', laps: 3, shut: [0, 1] }, { map: 'sushi', laps: 3, shut: [0, 1] }] },
  { id: 'sippy', name: 'Tin Cup', grade: 'Easy', line: 'Main roads only, against friendly rivals.', level: { pace: 0.9, slot: 2, lead: 3, rivals: { lag: 0.1, chase: 0, eager: 4 } },
    races: [{ map: 'breakfast', laps: 3, shut: [0, 1] }, { map: 'music', laps: 3, shut: [0, 1] }, { map: 'golf', laps: 3, shut: [0, 1] }, { map: 'ultra', laps: 3, shut: [0, 1] }] },
  { id: 'egg', name: 'Egg Cup', grade: 'Medium', line: 'The short cuts are the main road now.', level: { pace: 0.94, slot: 4, lead: 5, rivals: { lag: 0.08, chase: 0.04, eager: 2 } },
    races: [{ map: 'breakfast', laps: 2, via: [0, 1] }, { map: 'music', laps: 3, via: [0, 1] }, { map: 'maze', laps: 3, via: [0, 1] }, { map: 'picnic', laps: 3, via: [0, 1] }] },
  { id: 'tea', name: 'Tea Cup', grade: 'Hard', line: 'Tracks you know, laid out a new way.', level: { pace: 1.02, slot: 6, lead: 2, rivals: { lag: 0.07, chase: 0.06, eager: 1 } },
    races: [{ map: 'pool', laps: 3, via: [0] }, { map: 'workbench', laps: 3, shut: [1], more: -0.02 }, { map: 'golf', laps: 4, shut: [0], more: -0.02 }, { map: 'island', laps: 2, via: [0], more: 0.03 }] },
  { id: 'gold', name: 'Gold Cup', grade: 'Expert', line: 'Down the short cuts, from the back of the grid.', level: { pace: 1.07, slot: 8, lead: 1, rivals: { lag: 0.02, chase: 0.09, eager: 0.5 } },
    races: [{ map: 'breakfast', laps: 4, via: [0, 1] }, { map: 'bath', laps: 3, via: [0, 1], more: -0.07 }, { map: 'desk', laps: 3, via: [0, 1], more: -0.05 }, { map: 'workbench', laps: 3, via: [0, 1] }] },
];
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1, 0], PASS = 3; // PASS: finish this high to open the next cup
const DRIVERS = POINTS.length, KEY = 'drift-cups', GO = 'drift-cup-go';

export const cupOf = (id) => CUPS.find((c) => c.id === id);
const after = (id) => CUPS[CUPS.findIndex((c) => c.id === id) + 1] || null;
export { after as nextCup };

// Everything a race needs to know about its place in a cup.
export function event(id, n) {
  const cup = cupOf(id), R = cup?.races[n]; if (!R) return null; const { map, laps, via, shut, more = 0 } = R;
  const code = `${via ? `v${via.join('')}` : ''}${shut ? `s${shut.join('')}` : ''}-${laps}`; // layouts keep their own records
  return { cup, n, map, laps, spec: { via, shut }, level: { ...cup.level, pace: cup.level.pace + more }, record: plain(R) ? '' : `~${code}`, last: n === cup.races.length - 1 };
}

/* ---------- Progress ---------- */
// best: your best finish in each cup, 1 is a win. runs: cups you are part-way through, as
// the drivers' ids in finishing order for each race so far.
const whole = (o) => Array.isArray(o) && o.length === DRIVERS && new Set(o).size === DRIVERS && o.every((id) => Number.isInteger(id) && id >= 0 && id < DRIVERS);
export function load(store = globalThis.localStorage) {
  let s = {}; try { s = JSON.parse(store?.getItem(KEY)) || {}; } catch { /* unreadable: start again */ }
  const best = {}, runs = {};
  for (const c of CUPS) { const b = s.best?.[c.id], r = s.runs?.[c.id]; if (Number.isInteger(b) && b >= 1 && b <= DRIVERS) best[c.id] = b; if (Array.isArray(r) && r.length && r.every(whole)) runs[c.id] = r.slice(0, c.races.length - 1); } // cups were longer once: anyone further in than this has one race left
  return { best, runs };
}
export function save(S, store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify(S)); } catch { /* private browsing: lasts until the page closes */ } }

export const isOpen = (S, id) => { const i = CUPS.findIndex((c) => c.id === id); return i === 0 || S.best[id] > 0 || S.runs[id]?.length > 0 || S.best[CUPS[i - 1].id] <= PASS; };
// The cup to show first: one you are part-way through, else the first you have not passed.
export const current = (S) => CUPS.find((c) => S.runs[c.id]) || CUPS.find((c) => isOpen(S, c.id) && !(S.best[c.id] <= PASS)) || CUPS.at(-1);

// Points so far, best first: { id, points, at, gain, was }. at: finish in each race, 0 is first. gain: from the latest race. was: place before it.
export function standings(run) {
  const rank = (orders) => {
    const P = Array.from({ length: DRIVERS }, (_, id) => ({ id, points: 0, at: orders.map((o) => o.indexOf(id)) })); for (const p of P) p.points = p.at.reduce((s, k) => s + POINTS[k], 0);
    // Level on points: whoever has the better best finish, then the better latest one
    return P.sort((a, b) => { if (a.points !== b.points) return b.points - a.points; const x = [...a.at].sort((p, q) => p - q), y = [...b.at].sort((p, q) => p - q); for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] - y[k]; return (a.at.at(-1) ?? a.id) - (b.at.at(-1) ?? b.id); });
  };
  const now = rank(run), old = run.length > 1 ? rank(run.slice(0, -1)).map((p) => p.id) : null, last = run.at(-1);
  return now.map(({ id, points, at }, k) => ({ id, points, at, gain: last ? POINTS[last.indexOf(id)] : 0, was: old ? old.indexOf(id) : k }));
}

// How far you are from the ones who matter, in a sentence. name: gives a driver's name. full: starts a sentence
export function story(table, name, full = true) {
  const k = table.findIndex((p) => p.id === 0), me = table[k], pts = (n) => `${n} ${n === 1 ? 'point' : 'points'}`, by = me.points - table[k ? 0 : 1].points, who = name(table[k ? 0 : 1].id), cap = (s) => (full ? s[0].toUpperCase() + s.slice(1) : s);
  const off = k >= PASS ? table[PASS - 1].points - me.points : 0; return `${cap(!by ? `level on points with ${who}` : `${pts(Math.abs(by))} ${by > 0 ? 'clear of' : 'behind'} ${who}`)}${k >= PASS ? `, and ${off ? pts(off) : 'level'} ${off ? 'off' : 'with'} the top three` : ''}.`;
}
// Where you are in a cup so far, for the loading and pause screens
export const overall = (run) => { if (!run?.length) return ''; const k = standings(run).findIndex((p) => p.id === 0); return ` You are ${['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'][k]} overall.`; };

// Adds a finished race. Returns the table and, after the last race, how the cup ended.
export function finish(S, id, order) {
  const cup = cupOf(id), run = [...(S.runs[id] || []), order], table = standings(run); if (run.length < cup.races.length) { S.runs[id] = run; return { table, over: false }; }
  delete S.runs[id]; const place = table.findIndex((p) => p.id === 0) + 1, next = after(id), had = next && isOpen(S, next.id); S.best[id] = Math.min(S.best[id] || DRIVERS, place);
  return { table, over: true, place, passed: place <= PASS, opened: next && !had && isOpen(S, next.id) ? next : null };
}

/* ---------- Which race to load ---------- */
// Every race is on another map, so the page is loaded again. This says what to load.
export function go(id, session = globalThis.sessionStorage) { session?.setItem(GO, id); }
export function taking(S, session = globalThis.sessionStorage) { const id = session?.getItem(GO); if (!cupOf(id) || !isOpen(S, id)) return null; return event(id, S.runs[id]?.length || 0); }
export const waiting = (session = globalThis.sessionStorage) => !!session?.getItem(GO);
export function arrived(session = globalThis.sessionStorage) { const was = session?.getItem(GO); session?.removeItem(GO); return !!was; }
