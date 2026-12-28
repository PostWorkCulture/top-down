// Explore, as main.js loads it: like an entry of maps/index.js, but it is not a track, so it is on no list of tracks and in no cup.
// The rest of the game wants a road to go round. This one is far out at sea, and nobody ever sees it.
const ring = Array.from({ length: 12 }, (_, k) => [6000 + Math.cos((k / 12) * Math.PI * 2) * 90, 6000 + Math.sin((k / 12) * Math.PI * 2) * 90, 4]);
const data = { id: 'explore', name: 'Explore', laps: 1, points: ring, heights: [], ground: [], calm: -1, verge: 0, hazards: [], smash: [], hills: [], tree: {}, dirt: { c: [[0.115, 0.056, 0.028], [0.2, 0.105, 0.054]], blocks: [0xf0e6d4, 0xe4752c] } };
export const EXPLORE = { id: 'explore', name: 'Explore', data, scene: () => import('./scene.js'), wait: 'Unfolding the map' };
export const asked = () => sessionStorage.getItem('drift-go') === 'explore' || new URLSearchParams(location.search).get('map') === 'explore';
