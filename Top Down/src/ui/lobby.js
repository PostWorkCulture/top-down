// The Race a friend screen: a code to give them, the two cars side by side on the grid, and the few choices there are.
import { tidy, SIZE } from '../link.js';
import { ISLE } from '../friend.js';

const $ = (id) => document.getElementById(id);
const SAY = {
  offline: 'Can\'t get online. Check your connection.', old: 'One of you has an older version of the game. Refresh the page, both of you.',
  blocked: 'You found each other, but one of your networks won\'t allow a direct line. Try mobile data or another Wi-Fi.', unable: 'Racing a friend only works in the online version of the game.',
};

export class Lobby {
  constructor(ui, friend) {
    this.ui = ui; this.friend = friend; friend.on.change = () => this.fill(); const box = $('join-code');
    box.oninput = () => { const v = tidy(box.value); if (box.value !== v) box.value = v; $('join-go').disabled = v.length < SIZE; };
    $('friend-join').onsubmit = (e) => { e.preventDefault(); if (friend.room?.host && box.value === friend.room.code) return this.tell('That is your own code. Send it to your friend.'); if (friend.join(box.value)) { box.value = ''; box.blur(); $('join-go').disabled = true; ui.chirp(true); } };
  }
  // The track you would race on. On the island it is only kept here until you start: until then, that is where you both are
  get track() { const { ui, friend } = this, id = ui.free ? this.want : friend.room?.map; return ui.playable.find((m) => m.id === id) || ui.playable[0]; }
  race() { const { ui, friend } = this; if (friend.room?.host && ui.free) friend.set({ map: this.track.id }); friend.race(); }
  // Riding about on the island already: a word when they cannot be reached
  aside() { const { ui, friend } = this, s = friend.state; if (s === this.heard) return; this.heard = s; if (ui.free && !ui.screen && SAY[s]) ui.free.board.note(SAY[s]); }
  open() { const { ui, friend } = this; ui.mode = 'friend'; if (!friend.room) friend.host(ui.map.id); ui.show('friend'); }
  tell(text) { this.said = text; this.fill(); clearTimeout(this.hush); this.hush = setTimeout(() => { this.said = ''; this.fill(); }, 4000); }
  // Phones have their own way of sending things; anywhere else the link is copied
  async invite() {
    const { url } = this.friend, b = $('friend-main'); if (document.body.classList.contains('touch') && navigator.share) { try { await navigator.share({ title: 'Top Down', text: this.friend.room.map === ISLE ? 'Come and ride with me at Top Down' : 'Race me at Top Down', url }); } catch { /* changed their mind */ } return; }
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; clearTimeout(this.copied); this.copied = setTimeout(() => { this.copied = 0; this.fill(); }, 2200); } catch { this.tell(url); }
  }
  // The main button on the results: straight into another one, or back here if they have gone
  again() { const { friend } = this; if (!friend.joined) { if (!friend.room?.host) friend.host(this.ui.map.id); return this.ui.show('friend'); } friend.race(); if (friend.room.host) return; this.asked = true; this.results(); clearTimeout(this.ask); this.ask = setTimeout(() => { this.asked = false; this.results(); }, 5000); }
  get waiting() { return !!this.friend.room?.go; }
  get busy() { return !!this.friend.them?.busy; } // your friend is still driving the last race
  fill() {
    const { ui, friend } = this, R = friend.room, el = $('friend'); this.results(); if (!R) return; this.aside(); const { joined, state, them } = friend, stuck = SAY[state], host = R.host, isle = !!ui.free && (R.map === ISLE || joined && them.map === ISLE), near = isle && ui.race.pal.here, seat = (id, pic, name, n) => { const f = $(id), im = f.querySelector('img'); im.hidden = !pic; if (pic && im.getAttribute('src') !== pic) im.src = pic; f.classList.toggle('empty', !pic); f.querySelector('b').textContent = name; f.querySelector('span').textContent = n; };
    const played = R.score[0] + R.score[1] > 0; seat('seat-me', ui.pics[ui.race.pick], 'You', played ? R.score[0] : ''); seat('seat-them', joined ? ui.pics[them.car] : '', joined ? 'Your friend' : 'Waiting', played && joined ? R.score[1] : '');
    el.classList.toggle('joined', joined); el.classList.toggle('guest', !host); $('friend-code').querySelector('b').textContent = R.code;
    el.querySelector('h2').textContent = ui.free ? 'Ride with a friend' : 'Race a friend'; $('friend-track').querySelector('output').textContent = R.map || ui.free ? this.track.name : ''; $('friend-track').disabled = $('friend-bots').disabled = !host; $('friend-car').querySelector('output').textContent = ui.style.name; $('friend-bots').setAttribute('aria-checked', R.bots);
    $('friend-say').textContent = this.said || stuck || (isle && joined ? !near ? 'Your friend is on the way to the island.' : host ? 'You\'re both on the island. You can also take them to a race.' : 'You\'re both on the island. Your friend can also start a race.' : isle && host && state !== 'found' && !friend.gone ? 'Send your friend the link, or read them the code. You can go on riding until they turn up.' : joined ? this.busy ? 'Your friend is still racing. You can start again once they finish.' : this.waiting ? 'Getting the track ready for you both.' : host ? 'You\'re both here. Start when you like.' : 'You\'re in. Your friend picks the track and starts the race.' : state === 'found' ? 'Found each other. Connecting.' : friend.gone ? host ? 'Your friend has left. The same code lets them back in.' : 'Your friend has left.' : host ? 'Send your friend the link, or read them the code.' : performance.now() - friend.began < 15000 ? 'Looking for your friend.' : 'Still looking. Your friend needs to have the game open, and only two can race.');
    const b = $('friend-main'), what = joined ? isle ? 'meet' : 'duel' : 'invite', o = $('friend-other'); b.hidden = (!host && what !== 'meet') || state === 'unable'; b.disabled = joined && (isle ? !near : this.waiting || this.busy); o.hidden = !joined || !host; o.disabled = this.waiting || this.busy; o.dataset.do = isle ? 'duel' : 'roam'; o.textContent = isle ? 'Race' : 'Explore together'; b.dataset.do = what; if (!this.copied || joined) b.textContent = joined && isle ? 'Go to your friend' : joined ? this.busy ? 'Friend still racing' : this.waiting ? 'Loading' : 'Race' : document.body.classList.contains('touch') && navigator.share ? 'Send invite' : 'Copy invite link';
    $('friend-code').hidden = !host || joined || state === 'unable'; $('friend-join').hidden = joined || state === 'unable'; $('friend-rows').hidden = !joined || (isle && !host);
    if (this.was !== joined && ui.screen === 'friend') { if (joined) ui.sound.sting?.('best'); if (document.body.dataset.screen === 'friend') ui.focus(); } this.was = joined;
  }
  // The results of a race against a friend: nobody starts another until both are home
  results() {
    const { ui, friend } = this, { race } = ui; if (!race.duel || !(ui.screen === 'results' || ui.live)) return; const b = $('result-main'), out = this.busy || (!race.duel.alone && race.cars[1] && !race.cars[1].finished);
    b.disabled = !!friend.joined && (out || this.waiting || !!this.asked); b.textContent = !friend.joined ? 'Invite a friend' : out ? 'Friend still racing' : this.waiting ? 'Loading' : this.asked ? 'Asked your friend' : 'Race again';
  }
}
