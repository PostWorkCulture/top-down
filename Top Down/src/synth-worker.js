// Makes the sounds away from the main thread, so the menu never stutters while it works.
// The work is dealt out between a few of these. Loops and engines come first: the
// mixer needs all of those before it can start, and the rest can turn up later.
import { SOUNDS, ENGINES, REVS, RATE, build, engine, echo, wanted } from './synth.js';

const send = (name, all, rate = RATE) => postMessage({ name, all, rate }, all.flat().map((d) => d.buffer));
// styles: which engines. only: just those, when somebody changes vehicle later on
onmessage = ({ data: { indoors, extra, part = 0, of = 1, styles, only } }) => {
  const engines = styles.filter((i) => ENGINES[i]).map((i) => [`engine${i}`, () => send(`engine${i}`, [false, true].map((hard) => REVS.map((_, k) => engine(ENGINES[i], k, hard))))]), jobs = only ? engines : [['echo', () => send('echo', [echo(indoors)])], ...engines];
  if (!only) for (const loops of [true, false]) for (const name in SOUNDS) if (!!SOUNDS[name].loop === loops && wanted(name, extra)) jobs.push([name, () => send(name, build(name), SOUNDS[name].rate)]);
  jobs.forEach(([, make], k) => { if (k % of === part) make(); });
  postMessage({ done: true });
};
