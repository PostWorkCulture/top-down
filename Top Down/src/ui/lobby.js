// The Race a friend screen: a code to give them, the two cars side by side on the grid, and the few choices there are.
import { tidy, SIZE } from '../link.js';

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
  open() { const { ui, friend } = this; ui.mode = 'friend'; if (!friend.room) friend.host(ui.map.id); ui.show('friend'); }
  tell(text) { this.said = text; this.fill(); clearTimeout(this.hush); this.hush = setTimeout(() => { this.said = ''; this.fill(); }, 4000); }
  // Phones have their own way of sending things; anywhere else the link is copied
  async invite() {
    const { url } = this.friend, b = $('friend-main'); if (document.body.classList.contains('touch') && navigator.share) { try { await navigator.share({ title: 'Top Down', text: 'Race me at Top Down', url }); } catch { /* changed their mind */ } return; }
    try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; clearTimeout(this.copied); this.copied = setTimeout(() => { this.copied = 0; this.fill(); }, 2200); } catch { this.tell(url); }
  }
  // The main button on the results: straight into another one, or back here if they have gone
  again() { const { friend } = this; if (!friend.joined) return this.ui.show('friend'); friend.race(); if (friend.room.host) return; this.asked = true; this.results(); clearTimeout(this.ask); this.ask = setTimeout(() => { this.asked = false; this.results(); }, 5000); }
  get waiting() { return !!this.friend.room?.go; }
  get busy() { return !!this.friend.them?.busy; } // your friend is still driving the last race
  fill() {
    const { ui, friend } = this, R = friend.room, el = $('friend'); this.results(); if (!R) return; const { joined, state, them } = friend, stuck = SAY[state], host = R.host, seat = (id, pic, name, n) => { const f = $(id), im = f.querySelector('img'); im.hidden = !pic; if (pic && im.getAttribute('src') !== pic) im.src = pic; f.classList.toggle('empty', !pic); f.querySelector('b').textContent = name; f.querySelector('span').textContent = n; };
    const played = R.score[0] + R.score[1] > 0; seat('seat-me', ui.pics[ui.race.pick], 'You', played ? R.score[0] : ''); seat('seat-them', joined ? ui.pics[them.car] : '', joined ? 'Your friend' : 'Waiting', played && joined ? R.score[1] : '');
    el.classList.toggle('joined', joined); el.classList.toggle('guest', !host); $('friend-code').querySelector('b').textContent = R.code;
    const map = ui.playable.find((m) => m.id === R.map); $('friend-track').querySelector('output').textContent = map?.name || ''; $('friend-track').disabled = $('friend-bots').disabled = !host; $('friend-car').querySelector('output').textContent = ui.style.name; $('friend-bots').setAttribute('aria-checked', R.bots);
    $('friend-say').textContent = this.said || stuck || (joined ? this.busy ? 'Your friend is still racing. You can start again once they finish.' : this.waiting ? 'Getting the track ready for you both.' : host ? 'You\'re both here. Start when you like.' : 'You\'re in. Your friend picks the track and starts the race.' : state === 'found' ? 'Found each other. Connecting.' : friend.gone ? host ? 'Your friend has left. The same code lets them back in.' : 'Your friend has left.' : host ? 'Send your friend the link, or read them the code.' : performance.now() - friend.began < 15000 ? 'Looking for your friend.' : 'Still looking. Your friend needs to have the game open, and only two can race.');
    const b = $('friend-main'), what = joined ? 'duel' : 'invite'; b.hidden = !host || state === 'unable'; b.disabled = joined && (this.waiting || this.busy); b.dataset.do = what; if (!this.copied || joined) b.textContent = joined ? this.busy ? 'Friend still racing' : this.waiting ? 'Loading' : 'Race' : document.body.classList.contains('touch') && navigator.share ? 'Send invite' : 'Copy invite link';
    $('friend-code').hidden = $('friend-join').hidden = joined || state === 'unable'; $('friend-rows').hidden = !joined;
    if (this.was !== joined && ui.screen === 'friend') { if (joined) ui.sound.sting?.('best'); if (document.body.dataset.screen === 'friend') ui.focus(); } this.was = joined;
  }
  // The results of a race against a friend: nobody starts another until both are home
  results() {
    const { ui, friend } = this, { race } = ui; if (!race.duel || !(ui.screen === 'results' || ui.live)) return; const b = $('result-main'), out = this.busy || (!race.duel.alone && race.cars[1] && !race.cars[1].finished);
    b.disabled = !!friend.joined && (out || this.waiting || !!this.asked); b.textContent = !friend.joined ? 'Invite a friend' : out ? 'Friend still racing' : this.waiting ? 'Loading' : this.asked ? 'Asked your friend' : 'Race again';
  }
}
