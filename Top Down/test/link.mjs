// Two friends finding each other and agreeing on a race, with pretend message services and a pretend direct line,
// so it needs no internet: what the real ones do is up to them, what we do with them is checked here.
import { Link, packet, unpack, newCode, tidy, SIZE, LETTERS, VERSION } from '../src/link.js';
import { Friend, BOTS, ISLE } from '../src/friend.js';

let bad = 0; const check = (ok, what) => { if (!ok) { bad++; console.log(`FAIL ${what}`); } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), until = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await wait(10); } return false; };

/* ---------- Codes and packets ---------- */
check(Array.from({ length: 200 }, newCode).every((c) => c.length === SIZE && [...c].every((l) => LETTERS.includes(l))), 'codes use the letters they should');
check(tidy(' bc-df g!hhhh') === 'BCDFG' && tidy('aeiou<b>') === 'B' && tidy(null) === '', 'a typed code is tidied up');
{
  const long = new Uint8Array(20000).map((_, i) => i), list = [packet(0x30, [1, 2, 3]), packet(0xd0, []), packet(0x30, long), packet(0x20, new Uint8Array(200))], all = new Uint8Array(list.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of list) { all.set(p, at); at += p.length; }
  let left = new Uint8Array(0); const got = []; for (let i = 0; i < all.length; i += 997) { const piece = all.slice(i, i + 997), join = new Uint8Array(left.length + piece.length); join.set(left); join.set(piece, left.length); const [out, rest] = unpack(join); got.push(...out); left = rest; } // arriving in odd pieces
  check(got.map((p) => p[1].length).join() === '3,0,20000,200' && got[2][1].every((v, i) => v === long[i]) && !left.length, 'packets survive being cut up');
}

/* ---------- Stand-ins ---------- */
let notes = [], places = [], walls = false; // everything ever written on the message services; and whether direct lines are refused
const meet = (topic, hear, ready) => { const p = { topic, hear, up: false, gone: false, say(s) { if (!p.up) return; notes.push(s); for (const q of places) if (q.up && q.topic === topic) { setTimeout(() => q.up && hearing(q, s), 5); setTimeout(() => q.up && hearing(q, s), 9); } }, close() { p.up = false; p.gone = true; places = places.filter((q) => q !== p); } }, hearing = (q, s) => q.hear(s); places.push(p); setTimeout(() => { if (!p.gone) { p.up = true; ready(); } }, 10); return [p]; }; // twice each, as with two services
const offers = new Map();
class Rtc {
  constructor() { this.signalingState = 'stable'; this.iceGatheringState = 'complete'; this.connectionState = 'new'; this.chans = []; }
  createDataChannel(label) { const c = { label, readyState: 'connecting', bufferedAmount: 0, send(d) { if (c.readyState !== 'open') throw new Error('shut'); const { twin } = c; setTimeout(() => twin.readyState === 'open' && twin.onmessage?.({ data: d instanceof Float64Array || d instanceof Float32Array ? d.buffer.slice(0) : d }), 4); } }; this.chans.push(c); return c; }
  async createOffer() { this.id = `secret-sdp-${Math.random()}`; offers.set(this.id, this); return { type: 'offer', sdp: this.id }; }
  async createAnswer() { return { type: 'answer', sdp: `answer-to ${this.from.id}` }; }
  async setLocalDescription(d) { this.localDescription = d; if (d.type === 'offer') this.signalingState = 'have-local-offer'; }
  async setRemoteDescription(d) {
    this.remoteDescription = d; if (d.type === 'offer') { this.from = offers.get(d.sdp); this.from.to = this; return; } this.signalingState = 'stable'; const { to } = this;
    if (walls) { for (const pc of [this, to]) setTimeout(() => { pc.connectionState = 'failed'; pc.onconnectionstatechange?.(); }, 15); return; }
    for (const c of this.chans) { const d = to.createDataChannel(c.label); c.twin = d; d.twin = c; c.readyState = d.readyState = 'open'; to.ondatachannel({ channel: d }); setTimeout(() => c.onopen?.(), 3); }
  }
  close() { for (const c of this.chans) { c.readyState = 'closed'; const t = c.twin; if (t?.readyState === 'open') { t.readyState = 'closed'; setTimeout(() => t.onclose?.(), 4); } } this.connectionState = 'closed'; }
}
const line = (code, host, me, on = {}) => { const L = new Link({ code, host, me, on, rtc: Rtc, meet }); L.said = []; const { state } = on; L.on = { ...on, state: (s) => { L.said.push(s); state?.(s); } }; return L; };

const listening = (L) => until(() => places.some((p) => p.up && p.topic === L.topic)); // a busy computer can take its time

/* ---------- Finding each other ---------- */
{
  const got = [], data = [], H = line('BCDFG', true, 'h1', { message: (m) => got.push(m), data: (d) => data.push(d) }); await listening(H); const F = line('BCDFG', false, 'f1');
  check(await until(() => H.open && F.open), 'the two find each other'); check(await until(() => H.synced && F.synced), 'they agree on the time'); check(await until(() => Math.abs(F.now() - H.now()) < 20), 'near enough');
  check(notes.length > 2 && notes.every((n) => !n.includes('sdp') && !n.includes('BCDFG')), 'neither the code nor how to reach them is there for others to read'); check(places.length === 0, 'the message services are hung up once the line is open');
  F.send({ t: 'hello', n: 1 }); F.fast(new Float32Array([1, 2, 3])); check(await until(() => got[0]?.n === 1 && data[0]?.byteLength === 12), 'messages get through');
  const T = line('BCDFG', false, 'f2'); await wait(300); check(!T.open && H.open && F.open, 'a third is left out'); T.end();
  F.end(); check(await until(() => !H.open), 'leaving is noticed'); const F2 = line('BCDFG', false, 'f1'); check(await until(() => H.open && F2.open), 'and the same friend can come back'); H.end(); F2.end();
}
{ const H = line('GGGGG', true, 'h1'); await listening(H); const p = places.at(-1); p.hear(JSON.stringify({ v: VERSION + 1, f: 'x', h: 0, k: 'k', n: 'n1' })); check(H.state === 'old', 'another version is told apart'); for (const s of ['', '{', '[]', 'null', '{"v":1}', JSON.stringify({ v: VERSION, f: 'x', h: 0, k: 'rubbish', n: 'n2' }), JSON.stringify({ v: VERSION, f: 'x', h: 0, k: 5, n: 'n3' })]) p.hear(s); await wait(40); check(!H.open, 'rubbish is ignored'); H.end(); }
{ const H = line('JJJJJ', true, 'h1'); await listening(H); for (const p of places) { p.up = false; p.gone = true; } places = []; await wait(4200); await listening(H); const F = line('JJJJJ', false, 'f1'); check(await until(() => H.open && F.open) && !H.said.includes('offline'), 'being cut off while waiting, as phones do, is made good'); H.end(); F.end(); }
{ walls = true; const H = line('HHHHH', true, 'h1'); await listening(H); const F = line('HHHHH', false, 'f1'); check(await until(() => H.state === 'blocked' && F.state === 'blocked'), 'networks that refuse a direct line are reported'); walls = false; check(await until(() => H.open && F.open), 'and it goes on trying'); H.end(); F.end(); }

{ // a friend who leaves half-way through connecting and types the code again has a new name: the host must not go on waiting for the old one
  const H = line('KKKKK', true, 'h1'); await listening(H); let F = line('KKKKK', false, 'f1'); F.seal = async () => {}; /* gone before the answer is sent */ await until(() => H.pc && F.said.includes('found')); F.end(); F = line('KKKKK', false, 'f2'); check(await until(() => H.open && F.open, 40000), 'a friend who gives up and tries again gets in'); H.end(); F.end(); }

/* ---------- Agreeing on a race ---------- */
{
  const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; }, make = (o) => new Link({ ...o, rtc: Rtc, meet }), maps = ['island', 'pool', 'maze', ISLE];
  const page = (s, map, car) => { const f = new Friend({ maps, cars: 12, store: s, make, can: () => true }), log = (f.log = { go: [], load: [], left: 0, race: [] }); Object.assign(f, { car, map, laps: () => 4, level: () => 'ruthless' }); Object.assign(f.on, { go: (G) => log.go.push(G), load: (m) => log.load.push(m), left: () => log.left++, race: (m) => log.race.push(m) }); f.connect(); return f; };
  const sh = store(), sf = store(); let H = page(sh, 'island', 3), F = page(sf, 'island', 7); H.loaded(); F.loaded(); H.host('island'); check(H.url.endsWith(`?join=${H.room.code}&map=island`), 'the invite link');
  check(!F.join('BC'), 'half a code is refused'); check(F.join(H.room.code.toLowerCase()), 'a code can be typed in small letters'); check(await until(() => H.joined && F.joined && F.room.map === 'island'), 'both are in'); check(H.them.car === 7 && F.them.car === 3, 'and see each other\'s car');
  H.set({ bots: true }); F.set({ bots: false, map: 'maze' }); check(await until(() => F.room.bots) && H.room.map === 'island', 'only the host decides'); F.race(); await wait(30); check(!H.log.go.length, 'the friend cannot start it'); H.race(); check(await until(() => H.log.go.length && F.log.go.length), 'the race starts for both');
  const [a, b] = [H.log.go[0], F.log.go[0]]; check(['at', 'seed', 'bots', 'laps', 'level', 'first'].every((k) => a[k] === b[k]) && a.cars.join() === '3,7' && b.cars.join() === '3,7' && a.bots === BOTS && a.laps === 4 && a.level === 'ruthless', 'and it is the same race'); check(a.at - H.now() > 1500 && await until(() => Math.abs(F.now() - H.now()) < 20), 'with time to get ready');
  H.result(true); F.result(false); check(H.room.score.join() === '1,0' && F.room.score.join() === '0,1' && H.room.first === 1 && F.room.first === 1, 'the score is kept, and the loser starts ahead');
  H.set({ map: 'pool' }); H.race(); check(await until(() => H.log.load[0] === 'pool' && F.log.load[0] === 'pool'), 'another track is loaded by both'); H.away(); F.away(); H.link.end(); F.link.end(); await wait(20);
  H = page(sh, 'pool', 3); F = page(sf, 'pool', 7); await until(() => H.joined && F.joined && H.link.synced); H.loaded(); await wait(150); check(!H.log.go.length, 'it waits for the slower of the two'); F.loaded(); check(await until(() => H.log.go.length && F.log.go.length), 'and then it starts by itself'); check(H.room.score.join() === '1,0', 'with the score as it was');
  F.link.send({ t: 'go', at: 5, seed: 1 }); F.link.send({ t: 'room', map: 'maze', bots: false }); F.link.send({ t: 'me', car: 99, map: 5 }); F.link.send(null); check(await until(() => H.them.car === 0) && H.log.go.length === 1 && H.room.map === 'pool', 'a friend cannot send nonsense'); H.link.send({ t: 'go', at: 'x' }); H.link.send({ t: 'room', map: '<b>' }); await wait(30); check(F.log.go.length === 1 && F.room.map === 'pool', 'nor can a host');
  F.link.drop(); check(await until(() => H.joined && F.joined && !H.parted), 'after a hiccup they are both still in the race'); check(H.log.left === 0, 'and neither has left it'); F.run = 0; F.link.drop(); check(await until(() => H.log.left === 1 && H.joined), 'a friend whose page started afresh is no longer in it'); H.log.left = 0;
  F.leave(); check(await until(() => H.log.left === 1 && !H.joined), 'leaving is noticed at once'); check(!sf.getItem('drift-friend') && F.state === 'off', 'and forgotten'); H.leave();
  // Changing your mind, and a friend who is still busy
  H = page(store(), 'island', 1); F = page(store(), 'island', 2); let racing = true; F.busy = () => racing; H.loaded(); F.loaded(); H.host('island'); F.join(H.room.code); check(await until(() => H.joined && F.joined && H.link.synced && F.link.synced && H.them.ready), 'two more meet');
  check(H.them.busy, 'it shows that the friend is still racing'); H.race(); await wait(60); check(!H.room.go && !F.log.go.length, 'and nobody is pulled out of a race'); racing = false; F.say(); check(await until(() => !H.them.busy), 'until they are done');
  F.ready = false; F.say(); await until(() => !H.them.ready); H.race(); check(H.room.go, 'waiting for the friend'); H.set({ bots: true }); check(H.room.go, 'who joins in makes no difference to that'); H.set({ map: 'pool' }); check(!H.room.go && await until(() => F.room.map === 'pool' && !F.room.go), 'but another track means starting again'); H.set({ map: 'island' }); await until(() => F.room.map === 'island'); F.loaded(); await wait(60); check(!H.log.go.length, 'so nothing starts by itself');
  F.room.go = true; F.room.map = 'maze'; F.log.load.length = 0; F.loaded(); check(F.log.load[0] === 'maze', 'a page that has loaded the wrong track by then goes and gets the right one'); F.room.go = false; F.room.map = 'island';
  H.link.send({ t: 'go', at: -1e12, seed: 9 }); check(await until(() => F.log.go.length === 1) && F.now() - F.log.go[0].at < 13000, 'a race that began long ago cannot be sent');
  H.link.send({ t: 'go', at: H.now() + 100, seed: 11 }); H.run = 11; await until(() => F.run === 11); H.out(); check(H.run === 0, 'out of the race'); H.link.drop(); check(await until(() => F.log.left === 1 && F.joined), 'and the friend hears so when the line is back');
  const was = [...H.room.score]; H.result(true); H.result(false, true); check(H.room.score.join() === [was[0], was[1] + 1].join() && H.room.first === 0, 'a result can be put right'); H.leave(); F.leave();
  // Coming back with the same code: the host has kept count
  const s2 = store(); H = page(store(), 'island', 1); F = page(s2, 'island', 2); H.loaded(); F.loaded(); H.host('island'); const { code } = H.room; F.join(code); await until(() => H.joined && F.joined); H.result(true); F.result(false); H.result(true); F.result(false); H.result(false); F.result(true); F.leave(); await until(() => !H.joined);
  F.join(code); check(await until(() => H.joined && F.joined && F.room.score.join() === '1,2') && H.room.score.join() === '2,1', 'the score is still right for a friend who left and came back'); F.run = 5; H.room.score = [9, 9]; H.push(); await wait(40); check(F.room.score.join() === '1,2', 'but in a race each keeps their own'); H.leave(); F.leave();
  // On the open island there is nothing to start: whoever turns up joins whoever is there
  const sa = store(), sb = store(); H = page(sa, ISLE, 1); H.busy = () => false; H.loaded(); H.host(ISLE); check(H.url.endsWith(`?join=${H.room.code}&map=${ISLE}`), 'an invite to the island'); F = page(sb, 'pool', 2); F.loaded(); F.join(H.room.code); check(await until(() => F.log.load[0] === ISLE), 'a friend who types the code is taken there'); check(!H.room.go && !H.log.go.length, 'without anything being started');
  F.away(); F.link.end(); await until(() => !H.joined); check(H.log.left > 0, 'gone while their page loads'); F = page(sb, ISLE, 2); F.busy = () => false; F.loaded(); check(await until(() => H.joined && F.joined && H.them.map === ISLE && F.them.map === ISLE && H.link.synced && F.link.synced), 'and there they are'); await wait(80); check(!F.room.go && !H.room.go && !F.log.go.length && !H.log.go.length && !F.log.load.length, 'nobody waits for a start or loads it again');
  H.link.send({ t: 'go', at: H.now(), seed: 5 }); await wait(40); check(!F.log.go.length, 'not even when told to'); H.race(); await wait(40); check(!H.room.go, 'there is no race on the island itself'); H.set({ map: 'pool' }); check(!F.log.load.length, 'choosing a track takes nobody away yet'); H.race(); check(await until(() => H.log.load[0] === 'pool' && F.log.load[0] === 'pool'), 'starting the race does, both of them'); H.away(); F.away(); H.link.end(); F.link.end(); await wait(20);
  H = page(sa, 'pool', 1); F = page(sb, 'pool', 2); H.loaded(); F.loaded(); check(await until(() => H.log.go.length && F.log.go.length), 'and it starts by itself'); F.roam(); await wait(40); check(!H.log.load.length, 'only the host can take you both back'); H.run = F.run = 0; H.roam(); check(await until(() => H.log.load[0] === ISLE && F.log.load[0] === ISLE), 'to the island'); H.leave(); F.leave();
}
console.log(bad ? `${bad} failed` : 'finding a friend: all good'); process.exit(bad ? 1 : 0);
