// Makes the squares of the island away from the picture, one at a time, the nearest first. In between
// it draws the picture of the whole island for the maps, once, a few rows after each square so that a square never has to wait long
import { World } from './world.js';
import { makeSquare } from './square.js';
import { Chart } from './chart.js';

const w = new World(), todo = [], chart = new Chart(w); let busy = false;
const move = (q) => { const l = [q.net, q.pos, q.nor, q.bio, q.tint, q.seed, ...q.plants, ...q.trunks]; if (q.roads) l.push(q.roads.pos, q.roads.info, q.roads.nor); return l.map((x) => x.buffer); };
const draw = (n) => { if (!chart.done && chart.rows(n)) postMessage({ chart: { w: chart.w, h: chart.h, data: chart.data, tall: chart.tall } }); };
function next() { const q = todo.shift(); if (q) { const s = makeSquare(w, q[0], q[1]); w.nets.clear(); w.last = null; postMessage(s, move(s)); } else if (chart.done) { busy = false; return; } draw(12); setTimeout(next); }
onmessage = (e) => { todo.length = 0; todo.push(...e.data); if (!busy) { busy = true; next(); } };
postMessage('ready');
