// Plays the music (see music.js) to suit what is going on. It goes through its own slider in
// Settings, and gets out of the way of callouts and big crashes with everything else (dip in audio.js).
//   song: which loop, layers: how loud each part of it is, rate: how fast, muffle: a low-pass filter, in Hz
const MOODS = {
  none: null,
  menu: { song: 'menu', layers: { all: 0.5 }, rate: 1, muffle: 20000 },
  race: { song: 'race', layers: { base: 0.3, top: 0.3, last: 0 }, rate: 1, muffle: 20000 },
  last: { song: 'race', layers: { base: 0.32, top: 0.32, last: 0.32 }, rate: 1.06, muffle: 20000 }, // the last lap: another layer, a little faster and higher
  paused: { song: 'race', layers: { base: 0.16, top: 0.16, last: 0 }, rate: 1, muffle: 700 }, // next door
};

export class Score {
  constructor(sound) { this.sound = sound; this.songs = {}; this.on = null; this.mood = 'none'; document.addEventListener('visibilitychange', () => { const { x } = sound; if (x) document.hidden ? x.suspend() : x.resume(); }); }
  // Call once the game is up and running. The songs turn up when they are ready.
  prepare() {
    if (!globalThis.AudioBuffer || !globalThis.Worker) return;
    const w = new Worker(new URL('./music-worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { if (data.done) return w.terminate(); this.songs[data.name] = Object.fromEntries(Object.entries(data.layers).map(([k, sides]) => { const b = new AudioBuffer({ length: sides[0].length, numberOfChannels: sides.length, sampleRate: data.rate }); sides.forEach((d, i) => b.copyToChannel(d, i)); return [k, b]; })); };
    w.onerror = (e) => console.warn('No music:', e.message); w.postMessage('go');
  }
  // Every frame: what the music should be like now
  play(mood) {
    const { x, tunes } = this.sound, M = MOODS[mood]; if (!x || !tunes || (M && !this.songs[M.song])) return; if (mood === this.mood && (!M || this.on)) return;
    const t = x.currentTime, quick = this.mood === 'none' || mood === 'none' ? 0.12 : 0.35; this.mood = mood;
    if (this.on && this.on.song !== M?.song) { const old = this.on; this.on = null; old.out.gain.setTargetAtTime(0, t, quick); setTimeout(() => { for (const q of Object.values(old.parts)) q.s.stop(); old.out.disconnect(); }, quick * 7000); }
    if (!M) return;
    if (!this.on) {
      const out = x.createGain(), lp = x.createBiquadFilter(), parts = {}; lp.type = 'lowpass'; lp.Q.value = 0.3; lp.frequency.value = M.muffle; out.gain.value = 0; lp.connect(out).connect(tunes); out.gain.setTargetAtTime(1, t, 0.3);
      for (const [k, buffer] of Object.entries(this.songs[M.song])) { const s = x.createBufferSource(), g = x.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = M.layers[k]; s.connect(g).connect(lp); s.start(t + 0.05); parts[k] = { s, g }; }
      this.on = { song: M.song, out, lp, parts };
    }
    this.on.lp.frequency.setTargetAtTime(M.muffle, t, 0.12); for (const [k, q] of Object.entries(this.on.parts)) { q.g.gain.setTargetAtTime(M.layers[k], t, 0.15); q.s.playbackRate.setValueAtTime(M.rate, t); } // all at the same instant, or they drift apart
  }
}
