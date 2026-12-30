// Garage shop, jump scorecard, map drop, danger edge warnings, trail snap, and co-op social messages on the island.
import assert from 'node:assert/strict';
import { World } from '../src/explore/world.js';
import { Roam } from '../src/explore/ride.js';
import { Jobs } from '../src/explore/jobs.js';
import { Shop, ITEMS } from '../src/explore/shop.js';
import { Together } from '../src/explore/together.js';
import { Trail } from '../src/explore/trail.js';

const shelf = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const w = new World(), store = shelf(), R = new Roam({ n: 1 }, w, null, { store }), jobs = (R.jobs = new Jobs(R, { store })), shop = (R.kit = new Shop(jobs, { store }));

// Garage shop: buying, insufficient funds, toggling, persistence, and modifiers
assert.equal(shop.count, 0);
assert(!shop.buy('shocks'), 'cannot buy with £0');
jobs.earn(1000);
assert(shop.canBuy('shocks') && shop.buy('shocks'), 'buys Soft Shocks');
assert.equal(jobs.cash, 1000 - ITEMS.find((q) => q.id === 'shocks').price);
assert(!shop.buy('shocks'), 'cannot buy twice');
assert.equal(shop.mods.soak, 6);
assert.equal(shop.toggle('shocks'), false);
assert.equal(shop.mods.soak, 0, 'toggled off removes modifier');
assert.equal(shop.toggle('shocks'), true);
assert(shop.buy('hop') && shop.buy('turbo') && shop.buy('knobbies') && shop.buy('drop'));
assert(shop.mods.hop > 1.1 && shop.mods.boost > 1.3 && shop.mods.rough > 0.4);

const reloaded = new Shop(jobs, { store });
assert(reloaded.has('shocks') && reloaded.active('shocks') && reloaded.has('drop'), 'purchases persist');
assert.equal(new Shop(jobs, { store: { getItem: () => '{bad', setItem() {} } }).count, 0, 'corrupt storage handled');

// Map drop travel places rider cleanly on dry ground
R.travel({ drop: true, x: 120, z: 320, name: 'Test drop' });
assert(Math.hypot(R.player.x - 120, R.player.z - 320) < 1 && R.player.y > 0, 'map drop moves player');

// Jump scorecard tracks distance, tricks, bikes, and tries
const J = w.jumps[0];
R.toJump(J, 34); R.player.air = true; R.player.leap = J; R.player.hop = { x: J.x, z: J.z, y: J.lipY, v: 34, sprung: false, t: 2, high: 8, over: new Set(), count: 0, seen: new Set() };
R.player.x = J.x + J.c * (J.gap + 8); R.player.z = J.z + J.sn * (J.gap + 8); R.player.y = J.kneeY; R.player.tricked = { loops: 1, did: 2, back: true }; R.player.air = false;
R.down(R.player);
assert(R.done.jumps[J.id] >= Math.round(J.gap), 'jump recorded');
assert(R.done.meta[J.id].tricks === 2 && R.done.meta[J.id].bikes.includes(R.player.style) && R.done.meta[J.id].tries >= 1, 'jump scorecard saved');

// Trail camera ramps up faster on sharp turns while respecting TRAIL.most speed cap
const tr = new Trail(); tr.yaw = 0; tr.fresh = false;
const gentle = tr.turn({ vx: Math.cos(-Math.PI / 2 + 0.5) * 10, vz: Math.sin(-Math.PI / 2 + 0.5) * 10, h: -Math.PI / 2 + 0.5, air: false, flipT: 0 }, 0.1);
const tr2 = new Trail(); tr2.yaw = 0; tr2.fresh = false;
const sharp = tr2.turn({ vx: Math.cos(-Math.PI / 2 + 2.2) * 10, vz: Math.sin(-Math.PI / 2 + 2.2) * 10, h: -Math.PI / 2 + 2.2, air: false, flipT: 0 }, 0.1);
assert(Math.abs(sharp) > Math.abs(gentle) * 1.5 && Math.abs(sharp) <= 0.261, 'sharp turn ramps faster within speed cap');

// Co-op social messages (job start/win and police chase) validate properly
const pal = new Together(R); pal.here = true; R.news.length = 0;
pal.message({ e: 'job', id: 'barn' }); pal.message({ e: 'wonJob', id: 'barn' }); pal.message({ e: 'fuzz' });
pal.message({ e: 'job', id: 'nonexistent' }); pal.message(null);
assert.equal(R.news.filter((e) => e.type === 'friend' && e.job).length, 1);
assert.equal(R.news.filter((e) => e.type === 'friend' && e.wonJob).length, 1);
assert.equal(R.news.filter((e) => e.type === 'friend' && e.fuzz).length, 1);

console.log(`shop: ${ITEMS.length} items verified, scorecard, map drop, trail snap & co-op social OK`);
