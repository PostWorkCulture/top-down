// Clicks and hovers that nobody meant. When one screen gives way to the next, another button can turn up under a mouse or a thumb that has not moved.

// The second half of a double-click (or double tap), coming down on a button that was not there for the first half. was and now: { b: the button, x, y, t: in ms, n: the browser's own count of quick clicks in one place }
export const stray = (was, now) => !!was && now.b !== was.b && (now.n > 1 || now.t - was.t < 400) && Math.hypot(now.x - was.x, now.y - was.y) < 12;

const PRESS = 'button, label, a, input';
export function watchTaps(root) {
  let was = null, x = null, y = null, over = null;
  const seen = (e) => ({ b: e.target.closest?.(PRESS), x: e.clientX, y: e.clientY, t: e.timeStamp, n: e.detail });
  root.addEventListener('mousedown', (e) => { if (stray(was, seen(e))) e.preventDefault(); }, true); // nor is it picked
  root.addEventListener('click', (e) => { if (!e.detail) return; /* a key, not a click */ const now = seen(e); if (stray(was, now)) { e.stopImmediatePropagation(); e.preventDefault(); return; } was = now; }, true);
  // Moving the mouse on to a button picks it, for the keys and a controller to go on from. A button that turns up under a still mouse is not picked
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || (e.clientX === x && e.clientY === y)) return; const first = x === null; x = e.clientX; y = e.clientY; const b = e.target.closest?.('.screen .btn') || null; if (b === over || e.buttons) return; over = b; if (b && !first) (b.querySelector('input') || b).focus({ preventScroll: true });
  });
}
