// Full screen. F switches it on and off anywhere. Changing track loads the page again, and browsers always leave full screen
// then and only let a page back in on a press, so the first key or tap afterwards goes straight back to it.
// Phones and tablets go full screen by themselves on the first tap. Leaving is respected: the switch in Settings turns that
// off for good, and swiping out turns it off for this visit. A button under Pause then shows during a race, to go back.
const KEY = 'drift-full', OFF = 'drift-full-off', LEFT = 'drift-full-left', on = () => !!document.fullscreenElement;
let back = null; // set while waiting for that first press
let meant = false; // leaving by the switch or for another track, not by swiping out

const mark = () => document.body?.classList.toggle('windowed', !!document.fullscreenEnabled && !on()); // could be full screen, but is not
const enter = () => { back?.(); return document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); };
export const toggleFull = () => { meant = on(); globalThis.localStorage?.setItem(OFF, on() ? '1' : ''); sessionStorage.removeItem(LEFT); if (on()) document.exitFullscreen?.()?.catch?.(() => {}); else enter(); };
// Call just before loading the page again
export const keepFull = () => { meant = true; sessionStorage.setItem(KEY, on() || back ? '1' : ''); };
// An iPhone has no full screen for web pages, but a game added to the Home Screen opens without the browser round it.
export const needsHomeScreen = () => !document.fullscreenEnabled && /iPhone|iPod/.test(navigator.userAgent) && !navigator.standalone;

export function startFull() {
  mark(); if (!document.fullscreenEnabled) return;
  addEventListener('keydown', (e) => { if (e.key?.toLowerCase() !== 'f' || e.target?.matches?.('input[type=text], #key-rows .waiting') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); toggleFull(); }, true);
  addEventListener('fullscreenchange', () => { if (!on() && !meant && !document.hidden) sessionStorage.setItem(LEFT, '1'); meant = false; mark(); });
  let finger = false; const own = (e) => e.target?.closest?.('[data-do=full], #full'); // the buttons for it do their own switching
  const tap = (e) => { if (e.type === 'pointerup') finger = e.pointerType === 'touch'; if (finger && !on() && !globalThis.localStorage?.getItem(OFF) && !sessionStorage.getItem(LEFT) && !own(e)) enter(); };
  addEventListener('pointerup', tap, true); addEventListener('click', tap, true); // some browsers only count the click
  if (!sessionStorage.getItem(KEY)) return;
  sessionStorage.removeItem(KEY);
  const press = (e) => { if (!own(e) && e.key !== 'Escape' && e.key?.toLowerCase() !== 'f') enter(); };
  back = () => { removeEventListener('keydown', press, true); removeEventListener('pointerup', press, true); back = null; };
  addEventListener('keydown', press, true); addEventListener('pointerup', press, true);
}
