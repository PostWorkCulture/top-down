// The pictures on the track menu: ui/tracks/<map id>.webp, 600 by 375, taken in the game. A map without one shows its outline instead.
const files = import.meta.glob('./tracks/*.webp', { eager: true, query: '?url', import: 'default' });
export const PICTURES = Object.fromEntries(Object.entries(files).map(([f, url]) => [f.slice(9, -5), url]));
