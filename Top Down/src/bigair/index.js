// Big Air, as main.js loads it: like Explore, it is a standalone mode loaded like a track
// rather than listed in the circuit race menu or tournament cups.
const ring = Array.from({ length: 12 }, (_, k) => [6000 + Math.cos((k / 12) * Math.PI * 2) * 90, 6000 + Math.sin((k / 12) * Math.PI * 2) * 90, 4]);
const data = {
  id: 'bigair', name: 'Big air', laps: 1, points: ring, heights: [], ground: [], calm: -1, verge: 0,
  hazards: [], smash: [], hills: [], tree: null,
  dirt: { c: [[0.125, 0.06, 0.03], [0.22, 0.115, 0.058]], blocks: [0xf6f0e2, 0xe05a2b] },
  earth: { dust: [0.36, 0.24, 0.14], mark: [0.055, 0.025, 0.012] },
};
export const BIGAIR = { id: 'bigair', name: 'Big air', data, scene: () => import('./scene.js'), wait: 'Shaping the ramps' };
export const askedBigAir = () => sessionStorage.getItem('drift-go') === 'bigair' || new URLSearchParams(location.search).get('map') === 'bigair';
