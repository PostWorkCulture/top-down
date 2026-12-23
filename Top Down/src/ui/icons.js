// The pickup signs. The same outlines are used on screen and, cut out in 3D, on the road,
// so what you drive into is exactly what appears next to your car.
const disc = (r) => `M${r} 0A${r} ${r} 0 1 1-${r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
export const PATHS = {
  turbo: 'M2.6-10-6.5 1.7H-1.5L-3 10 6.500-2.2H1.5Z',
  oil: 'M0-10C3.9-5 6.7-1.600 6.7 2.2A6.7 6.7 0 0 1-6.7 2.2C-6.7-1.600-3.9-5 0-10Z',
  shock: `${disc(3.1)}${disc(9.6)}${disc(6.7)}`,
  rocket: 'M0-10.500C3-7.6 4-4.4 4-1V3L7.4 6.6V9.6L3 8H-3L-7.4 9.6V6.6L-4 3V-1C-4-4.4-3-7.6 0-10.500ZM1.7-2.6A1.7 1.7 0 1 0-1.7-2.6A1.7 1.7 0 1 0 1.7-2.6Z',
  shield: 'M0-10 8.200-7V0C8.200 5 4.6 8.300 0 10.400C-4.6 8.300-8.200 5-8.200 0V-7ZM0-6.700V7C3.200 5.300 5.300 3.200 5.300 0V-4.800Z',
};
export const TURN = { rocket: 45 }; // degrees
export const COLOR = { turbo: 0xff9b21, oil: 0xa14bff, shock: 0x12b9ea, rocket: 0xff3d4f, shield: 0x1fbf6b };
export const NAME = { turbo: 'Turbo', oil: 'Oil', shock: 'Blast', rocket: 'Rocket', shield: 'Shield' };
export const ICONS = Object.fromEntries(Object.entries(PATHS).map(([k, d]) => [k, `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"${TURN[k] ? ` transform="rotate(${TURN[k]})"` : ''}/></svg>`]));
