// Plays the music (see songs.js) to suit what is going on. It goes through its own slider in Settings, and
// gets out of the way of callouts and big crashes with everything else (dip in audio.js).
// A song is a row of scenes, and every change of scene lands on a bar line: quiet under the countdown, the whole band
// on the very moment it says Go, and on the last lap everything at once, a semitone higher.
import { menuSong, raceSong } from './playlist.js';

// part: where in the song we are (left out: stay there)   vol: how loud   muffle: a low-pass filter, in Hz
const MOODS = {
  none: null,
  menu: { menu: true, part: 'race', vol: 0.4, muffle: 20000 },
  grid: { part: 'grid', vol: 0.42, muffle: 20000 },
  race: { part: 'race', vol: 0.42, muffle: 20000 },
  last: { part: 'last', vol: 0.45, muffle: 20000 },
  paused: { vol: 0.24, muffle: 520 }, // next door
};
const UP = 2 ** (1 / 12), AHEAD = 1.2; // the last lap's step up, and how many seconds ahead scenes are lined up

export class Score {
  constructor(sound) {
    this.sound = sound; this.songs = {}; this.asked = new Set(); this.on = null; this.mood = 'none'; this.style = 'mix'; this.map = '';
    document.addEventListener('visibilitychange', () => { const { x } = sound; if (x) (document.hidden ? x.suspend?.() : x.resume?.())?.catch?.(() => {}); });
  }
  // Call once the game is up and running. The songs turn up when they are ready, the menu's first.
  prepare(map) { this.map = map; this.ready = true; this.stock(true); }
  setStyle(style) { this.style = style; if (this.ready) this.stock(true); }
  get names() { return { menu: menuSong(this.style), race: raceSong(this.style, this.map) }; }
  // Has the songs that are wanted now, and lets go of the rest, which are big
  stock(menu) { const { names } = this, need = new Set([...(menu ? [names.menu] : []), names.race]); for (const k in this.songs) if (!need.has(k) && this.on?.name !== k) { delete this.songs[k]; this.asked.delete(k); } for (const k of need) this.ask(k); }
  ask(name) {
    if (this.asked.has(name) || !globalThis.AudioBuffer || !globalThis.Worker) return; this.asked.add(name);
    if (!this.worker) {
      this.worker = new Worker(new URL('./music-worker.js', import.meta.url), { type: 'module' }); this.worker.onerror = (e) => console.warn('No music:', e.message);
      this.worker.onmessage = ({ data: { name, song, rate, failed } }) => { if (failed) return console.warn('No music:', failed); if (!this.asked.has(name)) return; for (const P of Object.values(song.parts)) for (const C of Object.values(P)) { const b = new AudioBuffer({ length: C.sides[0].length, numberOfChannels: C.sides.length, sampleRate: rate }); C.sides.forEach((d, i) => b.copyToChannel(d, i)); C.buffer = b; C.sides = null; } this.songs[name] = song; };
    }
    this.worker.postMessage(name);
  }
  // The start and finish fanfares are written in C. This is how much faster to play them to fit the race's song, which has not begun yet at the first beep
  get pitch() { const O = this.on && !this.on.menu ? this.on : null, S = O?.song || this.songs[this.names.race]; return S ? 2 ** (S.key / 12) * (O?.rate || 1) : 1; }

  // Every frame: what the music should be like now. fly: 0 on the ground, rising to 1 in a long jump
  play(mood, fly = 0) {
    const { x, tunes } = this.sound, M = MOODS[mood]; if (!x || !tunes) return; const t = x.currentTime; let name = !M ? null : M.menu ? this.names.menu : this.names.race; if (name && !this.songs[name] && this.on && this.on.menu === !!M.menu) name = this.on.name; // another soundtrack was picked: the old song plays on until the new one is ready
    if (mood !== this.mood) { if (mood === 'race') this.stock(false); else if (mood === 'menu' || mood === 'none') this.stock(true); }
    const song = name && this.songs[name]; if (this.on && this.on.name !== name) this.stop(mood === 'none' ? 0.35 : 0.2); if (!song) { this.mood = mood; return; }
    if (!this.on) {
      const out = x.createGain(), lp = x.createBiquadFilter(), hp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4; lp.frequency.value = M.muffle; hp.type = 'highpass'; hp.Q.value = 0.5; hp.frequency.value = 10; out.gain.value = 0; lp.connect(hp).connect(out).connect(tunes);
      this.on = { name, menu: !!M.menu, song, out, lp, hp, groups: [], part: null, rate: 1, next: 0, step: 0 }; this.mood = null;
    }
    const O = this.on; if (mood !== this.mood) { this.mood = mood; O.lp.frequency.setTargetAtTime(M.muffle, t, 0.12); O.out.gain.setTargetAtTime(M.vol, t, O.part ? 0.12 : mood === 'menu' ? 0.5 : 0.02); }
    const part = M.part || O.part || 'race'; if (part !== O.part) this.turn(part, t);
    while (O.next < t + AHEAD) this.scene(t);
    O.groups = O.groups.filter((G) => { if (G.till > t) return true; G.out.disconnect(); return false; });
    if (Math.abs(fly - (O.fly || 0)) > 0.02 || (!fly && O.fly)) { O.fly = fly; O.hp.frequency.setTargetAtTime(10 + 330 * fly ** 1.5, t, fly ? 0.12 : 0.03); } // the bass falls away under a long jump, and comes back with the wheels
  }
  // To another part of the song: at once from or to the countdown, on the next bar line otherwise
  turn(part, t) {
    const O = this.on, now = !O.part || O.part === 'grid' || part === 'grid', bar = 240 / O.song.tempo / O.rate, from = O.groups.filter((G) => G.from <= t).at(-1)?.from ?? t, at = now ? t + 0.03 : from + Math.ceil((t + 0.08 - from) / bar) * bar;
    for (const G of O.groups) { if (G.from >= at - 0.01) { for (const s of G.all) try { s.stop(); } catch {} G.till = t; } else { G.out.gain.setTargetAtTime(0, at, now ? 0.03 : 0.012); for (const s of G.all) try { s.stop(at + 0.3); } catch {} G.till = Math.min(G.till, at + 0.4); } }
    O.part = part; O.rate = part === 'last' ? UP : 1; O.next = at; O.step = 0;
  }
  // Lines up the next scene
  scene(t) {
    const O = this.on, { x } = this.sound, { form, parts, tempo } = O.song, L = [].concat(form[O.part]), S = L[O.step % L.length], bar = 240 / tempo / O.rate, at = O.next < t ? t + 0.03 : O.next, out = x.createGain(), all = []; out.connect(O.lp);
    for (const [part, clip] of Object.entries(S.play)) { const C = parts[part][clip]; for (let b = 0; b < S.bars; b += C.bars) { const s = x.createBufferSource(); s.buffer = C.buffer; s.playbackRate.value = O.rate; s.connect(out); s.start(at + b * bar); all.push(s); } }
    O.next = at + S.bars * bar; O.step++; O.groups.push({ from: at, till: O.next + 3, out, all });
  }
  stop(fade) { const O = this.on, t = this.sound.x?.currentTime; this.on = null; if (!O || t === undefined) return; O.out.gain.setTargetAtTime(0, t, fade); O.lp.frequency.setTargetAtTime(300, t, fade); setTimeout(() => { for (const G of O.groups) { for (const s of G.all) try { s.stop(); } catch { /* not started */ } G.out.disconnect(); } O.lp.disconnect(); O.hp.disconnect(); O.out.disconnect(); }, fade * 7000); }
}
