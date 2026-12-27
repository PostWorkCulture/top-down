// Where your settings and times are kept must never stop the game. Some browsers refuse it altogether (cookies blocked), and any can run
// out of room. Then things last only until the page closes. main.js brings this in before anything else.
const paper = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(String(k)) ?? null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear() }; };

// Returns whether what is kept will still be there after the page has been loaded again
export function sturdy(w = globalThis) {
  let lasts = true;
  for (const name of ['localStorage', 'sessionStorage']) { let S = null; try { S = w[name]; S.getItem('drift'); } catch { S = null; } if (!S) { lasts = false; Object.defineProperty(w, name, { value: paper(), configurable: true }); } }
  const P = w.Storage?.prototype, put = P?.setItem; if (put && !put.sturdy) { P.setItem = function (k, v) { try { put.call(this, k, v); } catch { /* no room */ } }; P.setItem.sturdy = true; }
  return lasts;
}
export const LASTS = sturdy();
