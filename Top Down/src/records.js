// Course records for each track, saved in the browser: the fastest lap and fastest
// race by anyone, rivals included, plus your own bests.
const store = globalThis.localStorage, keyOf = (id) => `drift-records-${id}`;
const fair = (e) => e && Number.isFinite(e.t) && e.t > 0 && typeof e.name === 'string';

// yourLap: the best lap saved before there were course records
export function loadRecords(id, yourLap) {
  let saved = {}; try { saved = JSON.parse(store?.getItem(keyOf(id))) || {}; } catch { /* unreadable: start again */ }
  const you = { lap: Math.min(saved.you?.lap || Infinity, yourLap || Infinity), race: saved.you?.race || Infinity }, R = { lap: fair(saved.lap) ? saved.lap : null, race: fair(saved.race) ? saved.race : null, you };
  if (Number.isFinite(you.lap) && !(R.lap?.t <= you.lap)) R.lap = { t: you.lap, name: 'You' };
  return R;
}

// The records after these cars have raced. The ones passed in are left as they were.
export function beat(R, cars) {
  const out = { lap: R.lap, race: R.race, you: { ...R.you } };
  for (const c of cars) {
    if (c.bestLap > 0 && Number.isFinite(c.bestLap)) { if (!(out.lap?.t <= c.bestLap)) out.lap = { t: c.bestLap, name: c.name }; if (c.id === 0) out.you.lap = Math.min(out.you.lap, c.bestLap); }
    if (c.finished) { if (!(out.race?.t <= c.finished)) out.race = { t: c.finished, name: c.name }; if (c.id === 0) out.you.race = Math.min(out.you.race, c.finished); }
  }
  return out;
}
export function saveRecords(id, R) { try { store?.setItem(keyOf(id), JSON.stringify(R)); } catch { /* private browsing: lasts until the page closes */ } }

// Plays out the rest of the race once you have finished, so everyone gets a real
// time. Stops after `ms` of work so the screen stays smooth. True when all are in.
export function playOut(race, ms = 7, longest = 90) {
  const t = performance.now(), out = () => race.cars.filter((c) => !c.finished);
  while (out().length && performance.now() - t < ms) {
    for (let k = 0; k < 12; k++) race.update(1 / 120, {});
    if (race.play) race.play.events.length = 0;
    if (race.time - race.player.finished > longest) for (const c of out()) c.finished = race.time + ((race.laps - c.lap) * race.T.n - race.T.prog(c.i)) / 45; // stuck somewhere: a fair guess
  }
  if (out().length) return false; race.order = [...race.cars].sort((a, b) => a.finished - b.finished); return true;
}
