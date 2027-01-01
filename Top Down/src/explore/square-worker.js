// Makes the squares of the island away from the picture, one at a time, the nearest first. In between
// it draws the picture of the whole island for the maps, once, using a zero-delay channel yield so squares never stall on timer throttling
import { World } from './world.js';
import { makeSquare } from './square.js';
import { Chart } from './chart.js';

const w = new World(), todo = [], ch = new MessageChannel(); let chart = new Chart(w), busy = false;
const move = (q) => { const l = [q.net, q.pos, q.nor, q.bio, q.tint, q.seed, ...q.plants, ...q.trunks]; if (q.roads) l.push(q.roads.pos, q.roads.info, q.roads.nor); return l.map((x) => x.buffer); };
const draw = (n) => { if (chart && !chart.done && chart.rows(n)) postMessage({ chart: { w: chart.w, h: chart.h, data: chart.data, tall: chart.tall } }); };
function next() {
  const q = todo.shift();
  if (q) { const s = makeSquare(w, q[0], q[1]); w.nets.clear(); w.last = null; postMessage(s, move(s)); if (chart && !chart.done) draw(4); }
  else if (chart && !chart.done) draw(32);
  else { busy = false; return; }
  ch.port2.postMessage(0);
}
ch.port1.onmessage = next;
onmessage = (e) => {
  if (e.data?.noChart) { chart = null; return; }
  if (e.data?.needChart) { chart ||= new Chart(w); if (!busy) { busy = true; ch.port2.postMessage(0); } return; }
  todo.length = 0; todo.push(...e.data);
  if (!busy) { busy = true; ch.port2.postMessage(0); }
};
postMessage('ready');
