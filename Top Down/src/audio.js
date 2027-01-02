// Mixes the sounds from synth.js: engines, tyres, surfaces, crowd, one-shots and callouts.
import * as S from './synth.js';
import { PLACES } from './synth-moto.js';
import { room } from './shape.js';

const RIVALS = 3; // how many other engines you can hear at once
const TOP = [0, 9, 18, 27, 37, 62]; // speed at which each gear starts
const MAX = 26; // one-shots at a time
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Surfaces that borrow another one's sound
const LIKE = { ice: 'snow', deep: 'snow', chalk: 'snow', enamel: 'water', foam: 'water', sawdust: 'sand', paper: 'butter', ink: 'syrup', wasabi: 'syrup', icing: 'butter', slime: 'syrup', frost: 'snow', felt: 'sand', crushed: 'dirt', rug: 'sand', lawn: 'turf', mud: 'dirt', wet: 'water' };
export const GROUND = { loam: 0.24, turf: 0.16, sand: 0.125, dirt: 0.21, snow: 0.27, water: 0.16, syrup: 0.32, butter: 0.24 };

// What happens on each map: 'event:look' -> [sound, volume, pitch, how much the pitch varies, more]
//   all: everyone hears it in full, wherever they are   least: heard at least this well from anywhere   add: on top of the usual sound, not in place of it   dip: turns the engines down for this long
export const EVENTS = {
  'slice:slice': ['munch', 1, 1, 0.08, { least: 0.65 }], 'boing:spring': ['popper', 0.75, 1, 0.06, { dip: 0.35 }], 'drum:whoopee': ['whoopee', 0.6, 1, 0.12], 'strike:blower': ['blower', 0.3, 1, 0.08], 'strike:flare': ['flare', 0.55, 1, 0.16], 'bumper:jelly': ['jelly', 0.7, 1, 0.14], 'lastlap:blow': ['blowout', 0.55, 1, 0, { all: true, dip: 1 }],
  'lean:': ['tip', 0.4, 1, 0.12, { all: true }], 'nudge:marble': ['marble', 0.7, 0.72, 0.1, { add: true }], 'sink:': ['sink', 0.55, 1, 0.08], 'loose:marbles': ['spill', 0.8, 1, 0, { least: 0.5 }], 'bumper:peg': ['peg', 0.6, 1, 0.14], 'bumper:fluff': ['fluff', 0.8, 1, 0.14],
  'size:tiny': ['shrink', 0.4, 1, 0.05], 'size:huge': ['grow', 0.6, 1, 0.05], 'size:normal': ['restore', 0.4, 1, 0.08], 'flatten:': ['splat', 0.75, 1, 0.05, { dip: 0.3 }], 'crush:cup': ['crumple', 0.6, 1, 0.16], 'crush:sponge': ['squeeze', 0.6, 1, 0.1], 'strike:boil': ['boilover', 0.5, 1, 0.14], 'bumper:blob': ['jelly', 0.65, 1.3, 0.2], 'nudge:spinner': ['clank', 0.55, 1, 0.12, { add: true }], 'lastlap:erupt': ['erupt', 0.9, 1, 0, { all: true, dip: 0.9 }],
  'strike:pancake': ['flop', 0.6, 1, 0.12], 'strike:hammer': ['hammer', 0.65, 1, 0.08], 'strike:saw': ['buzzsaw', 0.5, 1, 0.06], 'strike:vice': ['vice', 0.6, 1, 0.05], 'strike:stapler': ['stapler', 0.65, 1, 0.08], 'strike:cleaver': ['chop', 0.6, 1, 0.08], 'lastlap:sprinklers': ['sprinkler', 0.5, 1, 0, { all: true }], 'lastlap:chef': ['gong', 0.6, 1, 0, { all: true, dip: 0.6 }],
};
// Breakables with a sound of their own: [sound, volume, pitch]
export const BREAKS = { baubles: ['glass', 0.75, 1], beakers: ['glass', 0.75, 0.82], dishes: ['glass', 0.5, 1.3], papers: ['sheets', 0.5, 1], cupcakes: ['squish', 0.7, 1], dolly: ['sweetie', 0.6, 0.9], partycups: ['cups', 0.6, 1], dominoes: ['tiles', 0.55, 1.12], dice: ['tiles', 0.6, 0.78], pegpeople: ['skittle', 0.55, 1], cherries: ['squelch', 0.4, 1.7], crisps: ['crack', 0.4, 1.9], draughts: ['tiles', 0.6, 0.95], socks: ['poof', 0.35, 1.6], slippers: ['poof', 0.45, 1.25], pies: ['thump', 0.4, 1.35], shells: ['clack', 0.28, 1.6], flags: ['rustle', 0.4, 1.3] };
// Things you hear as you get near them: how loud
export const NEAR = { roller: 0.3, bubbling: 0.3, whirr: 0.35, hum: 0.25, mower: 0.3, rollers: 0.2, sails: 0.4, crackle: 0.22, siren: 0.075 };

// How loud each callout is, and whether the engines make room for it
export const STING = { count: [0.42, 1], go: [0.56, 1], win: [0.55, 1], finish: [0.52, 1], got: [0.54, 0], ouch: [0.75, 0], lead: [0.46, 0], lost: [0.42, 0], final: [0.48, 0], lap: [0.36, 0], best: [0.42, 0] };
const TUNED = new Set(['count', 'go', 'win', 'finish']); // these are played in the key of the music

export class Sound {
  constructor() {
    this.ctx = null; this.muted = localStorage.getItem('drift-muted') === '1'; this.raw = []; this.b = {}; this.rev = 0; this.gear = 0; this.load = 0; this.shift = 0; this.live = 0; this.woken = 0; this.at = {}; this.vol = { volume: 0.8, engines: 1, effects: 1, callouts: 1, music: 0.6 };
  }
  // Makes the samples ahead of time in the background. indoors: which echo to use. extra: kinds of thing on this map, for sounds only they need.
  // styles: the vehicles in this race. Any other engine is made when somebody turns up in it, see order().
  prepare({ indoors = false, extra = [], styles = [0], place = '' } = {}) {
    if (this.workers) return; styles = [...new Set(styles)]; this.place = PLACES[place] || null; this.asked = new Set(styles); const need = new Set(['echo', ...styles.map((i) => `engine${i}`), ...Object.keys(S.SOUNDS).filter((k) => S.SOUNDS[k].loop && S.wanted(k, extra))]), of = clamp((navigator.hardwareConcurrency || 4) - 2, 1, 3);
    const spawn = (part, retry = true) => {
      const w = new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' });
      w.onerror = (e) => { console.warn('No sound:', e.message); w.terminate(); if (retry) this.workers[part] = spawn(part, false); };
      // Each is made ready as it arrives, not all at once on the first tap. The echo has to know the phone's own rate.
      w.onmessage = ({ data }) => { if (data.done) return w.terminate(); if (this.x || (data.name !== 'echo' && globalThis.AudioBuffer)) this.load1(data); else this.raw?.push(data); need.delete(data.name); if (!need.size && !this.made) { this.made = true; if (this.wanted) this.start(); } };
      w.postMessage({ indoors, extra, part, of, styles }); return w;
    };
    this.workers = Array.from({ length: of }, (_, part) => spawn(part));
  }
  order(style) { // one more engine. Until it is here, that vehicle borrows another's
    if (this.asked.has(style)) return; this.asked.add(style); const w = new Worker(new URL('./synth-worker.js', import.meta.url), { type: 'module' }); w.onerror = (e) => { console.warn('No engine:', e.message); this.asked.delete(style); w.terminate(); }; w.onmessage = ({ data }) => { if (data.done) w.terminate(); else if (this.x) this.load1(data); else this.raw?.push(data); }; w.postMessage({ styles: [style], only: true });
  }
  start() {
    this.wanted = true; this.woken = performance.now();
    const hidden = globalThis.document?.hidden; // a friend can start a race while you are in another tab. score.js turns the sound on when you are back
    if (this.ctx) { if (!hidden) this.ctx.resume?.()?.catch?.(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !this.made) return;
    this.ctx = new AC(); try { this.build(this.ctx, this.ctx.destination); } catch (e) { console.error('No sound:', e); this.ctx.close?.()?.catch?.(() => {}); this.ctx = this.x = null; return; } if (hidden) this.ctx.suspend?.()?.catch?.(() => {}); // the race goes on without it
  }
  load1({ name, all, rate }) { // samples to buffers; engines are [off the throttle, on it] by speed
    const buf = (sides) => { const at = name === 'echo' ? this.x.sampleRate : rate, b = this.x ? this.x.createBuffer(sides.length, sides[0].length, at) : new AudioBuffer({ numberOfChannels: sides.length, length: sides[0].length, sampleRate: at }); sides.forEach((d, i) => b.copyToChannel(d, i)); return b; };
    this.b[name] = name.startsWith('engine') ? all.map((set) => set.map((d) => buf([d]))) : all.map(buf);
  }

  /* ---------- The mixing desk ---------- */
  // engines -> motors \
  // everything else -> noises  > out -> glue -> limiter. Both dip when a callout or a wreck needs room.
  // callouts and menus -> calls /   music -> tunes, see score.js
  build(x, dest) {
    this.x = x; for (const m of this.raw || []) this.load1(m); const { b } = this, gain = (v = 1) => { const g = x.createGain(); g.gain.value = v; return g; };
    this.out = gain(); this.motors = gain(); this.noises = gain(); this.calls = gain(); this.dipM = gain(); this.dipN = gain();
    this.tunes = gain(); this.dipT = gain(); this.tunes.connect(this.dipT).connect(this.out); this.motors.connect(this.dipM).connect(this.out); this.noises.connect(this.dipN).connect(this.out); this.calls.connect(this.out); this.mix(0);
    const shelf = (type, f, g) => { const q = x.createBiquadFilter(); q.type = type; q.frequency.value = f; q.gain.value = g; return q; }, press = (t, r, a, l, k) => { const c = x.createDynamicsCompressor(); c.threshold.value = t; c.ratio.value = r; c.attack.value = a; c.release.value = l; c.knee.value = k; return c; };
    this.out.connect(shelf('lowshelf', 90, 1.5)).connect(press(-16, 2.2, 0.012, 0.2, 9)).connect(gain(0.6)).connect(press(-3, 18, 0.002, 0.09, 1)).connect(dest); // browsers turn a compressor's output up by themselves, so turn it back down between the two
    const verb = x.createConvolver(); verb.buffer = b.echo[0]; this.send = verb; verb.connect(gain(0.42)).connect(this.out);
    const loop = (name, to = this.noises, at) => { const s = x.createBufferSource(), g = gain(0); s.buffer = b[name][0]; s.loop = true; s.connect(g).connect(to); s.start(0, at ?? Math.random() * s.buffer.duration); return { s, g }; };
    const voice = () => { // one engine: recordings at three speeds, on and off the throttle, muffled by distance and placed left or right
      const lp = x.createBiquadFilter(), pan = x.createStereoPanner(), g = gain(0), wet = gain(0.12); lp.type = 'lowpass'; lp.frequency.value = 2000; lp.Q.value = 0.4; lp.connect(g).connect(pan).connect(this.motors); g.connect(wet).connect(verb); return { lp, pan, g, style: -1, id: -1, v: 0, d: 0, set: null, idle: Math.random() * 9 };
    };
    this.me = voice(); this.pin = gain(); this.pinned = gain(0); this.me.g.disconnect(this.me.pan); this.me.g.connect(this.pin).connect(this.me.pan); { const o = x.createOscillator(); o.type = 'square'; o.frequency.value = 19; o.connect(this.pinned).connect(this.pin.gain); o.start(); } // the rev limiter: chops the engine up when it is held flat out with nothing to push
    this.others = Array.from({ length: RIVALS }, voice);
    this.fire = loop('flame', this.motors); this.squeal = loop('squeal'); this.scrub = loop('scrub'); this.tar = loop('tarmac'); this.air = loop('wind'); this.wall = loop('grind'); this.hunt = loop('chase'); this.lugs = loop('knobs'); this.spray = loop('roost'); this.bed = this.place && b[`bed-${this.place.bed}`] ? loop(`bed-${this.place.bed}`) : null;
    this.ground = Object.fromEntries(Object.keys(GROUND).map((k) => [k, loop(k)])); this.hazard = { train: loop('train'), bell: loop('bell', this.noises, 0), rock: loop('rock') };
    this.close = Object.fromEntries(Object.keys(NEAR).filter((k) => b[k]).map((k) => [k, { ...loop(k), v: 0, rate: 1 }]));
    this.sea = loop('surf'); this.fans = loop('crowd'); const send = gain(0.35); this.fans.g.connect(send).connect(verb);
    this.raw = null;
  }
  toggle() { this.muted = !this.muted; localStorage.setItem('drift-muted', this.muted ? '1' : '0'); this.mix(); return this.muted; }
  // Volumes from 0 to 1. 0.8 overall is the level the game was balanced at.
  setVolumes(v) { Object.assign(this.vol, v); this.mix(); }
  mix(glide = 0.03) {
    if (!this.out) return; const { volume, engines, effects, callouts, music } = this.vol, t = this.x.currentTime, set = (p, v) => { if (glide) p.setTargetAtTime(v, t, glide); else p.value = v; };
    set(this.out.gain, this.muted ? 0 : 0.8 * (volume / 0.8) ** 1.5); set(this.motors.gain, engines ** 1.5); set(this.noises.gain, effects ** 1.5); set(this.calls.gain, callouts ** 1.5); set(this.tunes.gain, (music / 0.6) ** 1.5); // 0.6 is the level it was balanced at
  }
  // Turns the engines (and, by half as much, everything else) down for a moment
  dip(depth, secs) {
    if (!this.x) return; const t = this.x.currentTime; if (t < (this.dipEnd || 0) - 0.05 && depth < this.dipBy) secs = Math.max(secs, this.dipEnd - t), depth = this.dipBy; this.dipEnd = t + secs; this.dipBy = depth;
    for (const [g, k] of [[this.dipM.gain, depth], [this.dipN.gain, depth * 0.5], [this.dipT.gain, depth]]) { g.cancelScheduledValues(t); g.setTargetAtTime(1 - k, t, 0.025); g.setTargetAtTime(1, t + secs, 0.22); }
  }

  /* ---------- Engines ---------- */
  tune(V, style) { // swap an engine voice to another car's recordings
    if (V.style === style) return; if (!this.b[`engine${style}`]) { this.order(style); if (V.set) return; style = [...this.asked].find((i) => this.b[`engine${i}`]); if (style === undefined || V.style === style) return; } V.style = style; const { x } = this;
    for (const q of V.set || []) { q.s.stop(); q.g.disconnect(); }
    V.set = this.b[`engine${style}`].flatMap((set, hard) => set.map((buffer, k) => { const s = x.createBufferSource(), g = x.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = 0; s.connect(g).connect(V.lp); s.start(0, Math.random() * buffer.duration); return { s, g, k, hard }; }));
  }
  // Firing rate from speed: climbs through each gear, drops on the change.
  revs(v, boost) {
    let g = 0; while (g < 4 && v >= TOP[g + 1]) g++;
    const r = Math.min(1.15, (v - TOP[g]) / (TOP[g + 1] - TOP[g])); return [g, (g ? 82 : 44) + r * (g ? 74 : 112) + g * 7 + (boost ? 22 : 0), r];
  }
  // Fades between the recordings nearest this speed, so none is stretched far
  run(V, rev, load, bend = 1, glide = 0.03) {
    const t = this.x.currentTime, R = S.REVS, k = rev <= R[0] ? 0 : rev >= R[2] ? 2 : rev < R[1] ? Math.log(rev / R[0]) / Math.log(R[1] / R[0]) : 1 + Math.log(rev / R[1]) / Math.log(R[2] / R[1]);
    for (const q of V.set || []) { const near = Math.max(0, 1 - Math.abs(q.k - k)), w = Math.sin((near * Math.PI) / 2), l = Math.sin(((q.hard ? load : 1 - load) * Math.PI) / 2); q.g.gain.setTargetAtTime(w * l, t, glide); q.s.playbackRate.setTargetAtTime(clamp((rev / R[q.k]) * bend, 0.4, 2.4), t, glide); }
  }

  update(race, active, focus, dt, throttle, crowd = 0, sea = 0, danger = {}) {
    if (!this.x || !this.out) return;
    const { x, b } = this, t = x.currentTime, c = race.player, E = S.ENGINES[c.style], set = (p, v, k = 0.05) => p.setTargetAtTime(v, t, k), on = active ? 1 : 0, v = Math.max(0, c.speed), grid = race.count > 0.6;
    // Your engine. On the grid it revs freely with the pedal.
    let [gear, rate, r] = this.revs(v, c.boost > 0); this.tune(this.me, c.style);
    if (grid) { rate = 46 + throttle * 96 + Math.sin(t * 9) * 3 * throttle; r = throttle; }
    if (gear > this.gear && active) { this.shift = 0.1; this.play(b.gear, 0.13, 0.9 + Math.random() * 0.2); }
    this.gear = gear; this.shift = Math.max(0, this.shift - dt);
    this.rev += ((c.air || c.spin > 0 ? rate * 1.28 : rate) - this.rev) * Math.min(1, dt * (grid ? 7 : 13)); this.load += ((this.shift ? 0.1 : throttle) - this.load) * Math.min(1, dt * 13);
    this.run(this.me, this.rev * (1 + Math.sin(t * 31) * 0.005), this.load * 0.94 + 0.03, (c.size || 1) ** -0.62, 0.02); // squeaky when tiny, deep when huge
    set(this.me.g.gain, on * (0.2 + this.load * 0.08)); set(this.me.lp.frequency, 1300 + this.load * 4600 + r * 2600);
    if (active && this.before > 0.7 && throttle < 0.2 && r > 0.5) { if (Math.random() < E.pops) this.play(b.pops, 0.36, 0.85 + Math.random() * 0.3); }
    this.before = throttle; const flat = !E.volt && active && ((grid && throttle > 0.9) || (this.aloft > 0.5 && throttle > 0.7)); set(this.pinned.gain, flat ? 0.24 : 0, 0.05); set(this.pin.gain, flat ? 0.78 : 1, 0.05);
    const lit = c.boost > 0; set(this.fire.g.gain, on * (lit ? 0.09 : 0), lit ? 0.04 : 0.12); set(this.fire.s.playbackRate, 0.85 + v * 0.008, 0.1);
    if (this.lit && !lit && active) this.play(b.pops, 0.32); this.lit = lit;
    // The nearest rivals, with a touch of doppler
    const near = race.cars.filter((o) => o !== c && !o.gone).map((o) => ({ o, d: Math.hypot(o.x - focus.x, o.z - focus.z) })).sort((a, q) => a.d - q.d).slice(0, RIVALS), free = this.others.filter((V) => !near.some((q) => q.o.id === V.id));
    for (const { o, d } of near) {
      let V = this.others.find((q) => q.id === o.id);
      if (!V) { V = free.pop(); if (!V) continue; V.id = o.id; V.d = d; V.v = 0; V.g.gain.setTargetAtTime(0, t, 0.01); }
      this.tune(V, o.style); const away = dt > 0 ? (d - V.d) / dt : 0; V.d = d; V.v += (clamp(away, -40, 40) - V.v) * Math.min(1, dt * 5); V.idle += dt;
      const rr = grid ? 46 + Math.max(0, Math.sin(V.idle * (1.7 + V.id * 0.21))) ** 3 * 84 : this.revs(Math.max(0, o.speed), o.boost > 0)[1];
      this.run(V, rr, grid ? 0.4 : o.brake ? 0.2 : 0.75, (1 - V.v * 0.0042) * (o.size || 1) ** -0.62, 0.06);
      set(V.lp.frequency, 450 + 5200 / (1 + (d / 13) ** 1.6)); set(V.g.gain, (on * (o.boost > 0 ? 0.24 : 0.17)) / (1 + (d / 15) ** 2), 0.09); set(V.pan.pan, clamp(((o.x - focus.x) * Math.cos(this.ear || 0) - (o.z - focus.z) * Math.sin(this.ear || 0)) / 34, -0.9, 0.9), 0.08);
    }
    for (const V of free) { V.id = -1; set(V.g.gain, 0, 0.06); }
    // Tyres: a scrubbing hiss as the car starts to slide, a howl when it really goes
    const slide = c.air ? 0 : clamp((Math.abs(c.slip) - 3) / 12, 0, 1), spin = c.spin > 0 ? 1 : 0, T = race.T, dirt = (this.dirt = !!T.map.dirt), earth = (c.surf === 'loam' || (dirt && c.surf === 'tarmac')) && !c.inWater, /* the short cuts of a dirt track still say tarmac */ tar = c.surf === 'tarmac' && !earth, go = Math.min(1, v / 26), launch = !grid && tar && !c.air && throttle > 0.8 && v < 9 && race.time < 3 ? 1 : 0, soil = !c.air && !c.inWater && (earth || /^(dirt|mud|sand|lawn|crushed)$/.test(c.surf));
    set(this.squeal.g.gain, on * (tar ? Math.max(slide ** 1.5 * 0.22, spin * 0.14, launch * 0.12) : 0), 0.05); set(this.squeal.s.playbackRate, 0.84 + slide * 0.24 + v * 0.003 + spin * 0.12 * Math.sin(t * 13), 0.07);
    set(this.scrub.g.gain, on * (tar ? Math.min(1, slide * 2.2) * 0.16 * Math.max(go, launch) : soil ? 0 : slide * 0.04), 0.05); /* on soil the spray below says it all, and a hiss on top of it sounds wet */ set(this.scrub.s.playbackRate, 0.8 + v * 0.01, 0.08);
    set(this.tar.g.gain, on * (tar && !c.air ? 0.055 * go : 0), 0.06); set(this.tar.s.playbackRate, 0.6 + v * 0.014, 0.1); this.aloft = c.air ? (this.aloft || 0) + dt : 0; const fly = clamp(this.aloft / 1.6, 0, 1); set(this.air.g.gain, on * (clamp((v - 14) / 40, 0, 1) ** 1.4 * 0.11 + (c.air ? 0.07 + 0.13 * fly : 0)), 0.12); set(this.air.s.playbackRate, 0.8 + v * 0.008 + fly * 0.45, 0.12);
    for (const k in this.ground) {
      const here = !c.air && (k === 'loam' ? earth : k === 'dirt' ? !earth && (LIKE[c.surf] || c.surf) === k : k === 'water' ? c.inWater || c.surf === 'milk' : (LIKE[c.surf] || c.surf) === k && !c.inWater);
      set(this.ground[k].g.gain, on * (here ? go * GROUND[k] * (1 + slide * 0.25) : 0), 0.1); set(this.ground[k].s.playbackRate, 0.72 + v * 0.012, 0.1);
    }
    // The blocks of the tyres humming on hard earth, and what the back wheel throws up: most when it slides, or digs in from slow
    const dig = soil ? Math.min(1, slide * 0.9 + spin * 0.7 + (grid ? 0 : throttle * clamp(1 - v / 17, 0, 1) * 0.75)) : 0; set(this.lugs.g.gain, on * (earth && !c.air ? 0.085 * go ** 1.5 : 0), 0.05); set(this.lugs.s.playbackRate, 0.35 + v * 0.032, 0.05); set(this.spray.g.gain, on * dig * 0.26, dig ? 0.04 : 0.1); set(this.spray.s.playbackRate, 0.85 + v * 0.008, 0.1);
    if (this.bed) set(this.bed.g.gain, on * this.place.vol, 0.8); // the place itself
    // Bodywork along a wall
    const rub = !c.air && !(T.wild?.[c.i] > 0) && T.edge[c.i] !== 'open' && !((T.cut[c.i] | T.drop[c.i]) & (c.lat < 0 ? 1 : 2)) && Math.abs(c.lat) > room(T, c.i, c, c.lat < 0 ? -1 : 1) - 0.12 && v > 5 ? 1 : 0;
    set(this.wall.g.gain, on * rub * (T.edge[c.i] === 'tyres' ? 0.08 : 0.24) * Math.min(1, v / 22), rub ? 0.02 : 0.07); set(this.wall.s.playbackRate, 0.7 + v * 0.014, 0.06);
    // A rocket after you: rushing air that builds as it closes in
    let hot = 0; if (race.human?.(c)) for (const r of race.play?.gear?.rockets || []) if (r.target === c && r.owner !== c.id) hot = Math.max(hot, clamp(1 - Math.hypot(r.x - c.x, r.z - c.z) / 90, 0.25, 1)); set(this.hunt.g.gain, on * hot * 0.4, hot ? 0.09 : 0.16); set(this.hunt.s.playbackRate, 0.85 + hot * 0.4, 0.1);
    for (const k in this.hazard) { const q = danger[k] || 0; set(this.hazard[k].g.gain, on * q * q * { train: 0.6, bell: 0.2, rock: 0.75 }[k], 0.08); }
    for (const k in this.close) { const q = this.close[k]; set(q.g.gain, on * q.v * NEAR[k], 0.1); set(q.s.playbackRate, q.rate, 0.12); }
    this.near = crowd; set(this.fans.g.gain, on * crowd * crowd * 0.34, 0.15); set(this.sea.g.gain, sea * (active ? 0.085 : 0.07), 0.4);
    if (T.map.balls) { if (active && Math.random() < dt * 0.22) this.play(b.clack, 0.05 + Math.random() * 0.05, 0.9 + Math.random() * 0.2, Math.random() * 1.6 - 0.8, 0.7, 0.55); } // another table, somewhere across the room
    const { calls, call, every } = this.place || {}; if (calls && active && t > (this.nextCall ??= t + every * 0.4)) { this.nextCall = t + every * (1 + Math.random() * 1.3); this.play(b[`call-${calls[(Math.random() * calls.length) | 0]}`], call * (0.7 + Math.random() * 0.5), 0.93 + Math.random() * 0.14, Math.random() * 1.6 - 0.8, 0.5, 0.25); } // something calls, far off
  }

  /* ---------- One-shots ---------- */
  // far, 0 to 1: how muffled by distance. to: which group it belongs to.
  play(all, vol = 0.5, rate = 1, pan = 0, verb = 0.15, far = 0, to = this.noises) {
    if (!this.x || !all?.length || !Number.isFinite(vol) || !Number.isFinite(rate) || vol < 0.004 || (this.live >= MAX && vol < 0.4) || this.asleep) return null;
    const { x } = this, s = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner(), e = x.createGain(); let n = all.length > 1 ? (Math.random() * (all.length - 1)) | 0 : 0; if (all.length > 1 && n >= (all.last ?? 0)) n++; all.last = n; // never the same version twice running
    s.buffer = all[n]; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = clamp(pan, -1, 1); e.gain.value = verb * (to === this.noises ? this.vol.effects : this.vol.callouts) ** 1.5; let from = s;
    if (far > 0.05) { const q = x.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 14000 * (1 - far) ** 2 + 700; from = s.connect(q); }
    from.connect(g).connect(p).connect(to); p.connect(e).connect(this.send); s.onended = () => { this.live--; p.disconnect(); e.disconnect(); }; s.start(); this.live++; return s;
  }
  // The browser is holding the sound back until the first tap or key (after changing track, say). Anything played now would wait, and all of it burst
  // out together. A moment is allowed for it to wake up, so that very first tap is heard
  get asleep() { return !!this.ctx && /suspended|interrupted/.test(this.ctx.state) && performance.now() - this.woken > 300; }
  // Stops the same kind of sound stacking up within a moment
  ready(kind, gap) { const t = this.x?.currentTime; if (t === undefined || t - (this.at[kind] ?? -9) < gap) return false; this.at[kind] = t; return true; }
  // A soft, round note, for tracks that play tunes of their own
  tone(freq, len, vol = 0.2, delay = 0) {
    if (!this.x || this.asleep) return; const { x } = this, t = x.currentTime + delay;
    for (const [m, a] of [[1, 0.6], [2, 0.12], [3.01, 0.03]]) {
      const o = x.createOscillator(), g = x.createGain(); o.frequency.value = freq * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + 0.014); g.gain.exponentialRampToValueAtTime(0.0008, t + len / Math.sqrt(m));
      o.connect(g); g.connect(this.calls); g.connect(this.send); o.onended = () => { o.disconnect(); g.disconnect(); }; o.start(t); o.stop(t + len);
    }
  }
  // A crash of any weight. v is the speed of the hit; mine is false for other people's, where k and pan say how near and which side.
  hit(v, k = 1, pan = 0, mine = true) {
    const kind = mine ? 'hit' : 'hit2', last = this.at[kind] ?? -9, hard = this.hard?.[kind] ?? 0, now = this.x?.currentTime ?? 0; if (now - last < 0.3 && v < hard * 1.3) return; // two cars leaning on each other are one hit, not ten
    if (!this.ready(kind, 0.05)) return; (this.hard ??= {})[kind] = v; const rate = 0.92 + Math.random() * 0.18, far = mine ? 0 : clamp(1 - k, 0, 0.8);
    if (v < 5) return; // gentle low-speed brush: stay quiet
    if (v < 10) this.play(this.b.thump, (0.06 + (v - 5) * 0.028) * k, 0.85 + Math.random() * 0.16, pan, 0.02, Math.max(far, 0.35));
    else if (v < 16) this.play(this.b.fender, (0.18 + (v - 10) * 0.032) * k, rate, pan, 0.06, far);
    else if (v < 22) this.play(this.b.crash, (0.36 + (v - 16) * 0.03) * k, rate, pan, 0.1, far);
    else { this.play(this.b.wreck, Math.min(0.95, 0.52 + (v - 22) * 0.018) * k, rate, pan, 0.16, far); if (mine) this.dip(0.3, 0.3); if (this.near > 0.25) this.play(this.b.gasp, 0.5 * this.near, 1, 0, 0.4); }
  }
  // v is how hard you came down: a hop is under 10, a big jump 20 to 45. With a jump every few seconds this is the sound you hear most, so it is all
  // earth and springs, and people beside the track only cheer the big ones
  land(v) {
    const big = clamp((v - 13) / 20, 0, 1), rate = 0.94 + Math.random() * 0.12; if (big < 0.12) { this.play(this.b.touch, Math.min(0.62, 0.16 + v * 0.03), rate); return; }
    this.play(this.b.stomp, 0.46 + 0.4 * big, rate * (1.06 - 0.14 * big), 0, 0.12); this.dip(0.22, 0.2 * big); if (this.near > 0.2 && this.ready('cheered', 7)) this.play(this.b.cheer, 0.3 * big * this.near, 1.05, 0, 0.4);
  }
  trick() { if (this.ready('trick', 0.15)) this.play(this.b.flick, 0.16, 0.9 + Math.random() * 0.2, 0, 0.08); }
  boost() { if (this.ready('boost', 0.6)) this.play(this.b.surge, 0.5, 0.95 + Math.random() * 0.1); }
  // Through the soft gate across a short cut: grass, leaves, snow, brush, dust, crumbs, chalk or light
  veil(kind, k = 1, pan = 0) { if (this.ready('veil', 0.1)) this.play(this.b[`veil-${kind}`], 0.42 * k, 0.92 + Math.random() * 0.16, pan, 0.15); }
  splash(k = 1, pan = 0) { this.play(this.b.splash, 0.6 * k, 0.85 + Math.random() * 0.3, pan, 0.3); }
  pickup(kind) { this.play(this.b[`got-${kind}`], 0.42, 0.95 + Math.random() * 0.1, 0, 0.1, 0, this.calls); }
  oil(k, pan = 0) { this.play(this.b.squelch, 0.6 * k, 1, pan); }
  spin(k, pan = 0) { if (this.ready('spin', 0.12)) this.play(this.dirt ? this.b['veil-dust'] : this.b.screech, (this.dirt ? 0.55 : 0.4) * k, 0.9 + Math.random() * 0.2, pan, 0.25, clamp(1 - k, 0, 0.7)); }
  shock(k, pan = 0) { this.play(this.b.boom, 0.95 * k, 1, pan, 0.45); if (k > 0.5) this.dip(0.5, 0.3); }
  bang(k, pan = 0) { this.play(this.b.explode, 0.95 * k, 0.92 + Math.random() * 0.16, pan, 0.45, clamp(0.8 - k, 0, 0.7)); if (k > 0.5) this.dip(0.55, 0.4); }
  // A bike goes down, and hits the ground. v is how hard it lands. k is 1 for your bike, which other riders' falls never silence.
  flip(k, pan = 0) { const mine = k > 0.9; if (!this.ready(mine ? 'flip' : 'flip2', 0.1)) return; this.play(this.b.tumble, k * 0.62, 0.92 + Math.random() * 0.16, pan, 0.25, clamp(0.8 - k, 0, 0.6)); if (mine) this.dip(0.45, 0.7); }
  slam(v, k, pan = 0) { const mine = k > 0.9; if (!this.ready(mine ? 'slam' : 'slam2', 0.16)) return; this.play(this.b.stomp, Math.min(0.8, (0.45 + v * 0.065) * 0.6) * k, 0.92 + Math.random() * 0.18, pan, 0.3, clamp(0.8 - k, 0, 0.6)); if (mine) this.dip(0.5, 0.3); }
  // A car goes through a fence or a tyre wall, or over a solid one. smash() would add a second, smaller one, so hold it off.
  breach(kind, k, pan = 0) { const mine = k > 0.9; this.ready('smash', 0); if (this.ready(mine ? 'breach' : 'breach2', 0.08)) this.play(this.b[{ fence: 'fence', tyres: 'tyres' }[kind] || 'vault'], (kind === 'tyres' ? 1 : 1.5) * k, 0.92 + Math.random() * 0.16, pan, 0.35, clamp(0.8 - k, 0, 0.6)); if (mine) this.dip(0.5, 0.45); }
  // Someone goes flying: a thump and a yell
  bowl(k, pan = 0) { if (!this.ready('yell', 0.06)) return; this.play(this.b.thump, 0.4 * k, 1.5, pan); this.play(this.b.yell, 0.3 * k, 0.85 + Math.random() * 0.45, pan, 0.35); }
  smash(kind, k, pan = 0) {
    if (kind === 'gift') { if (this.ready('rip', 0.05)) this.play(this.b.rip, 0.95 * k, 0.9 + Math.random() * 0.2, pan, 0.2, clamp(0.8 - k, 0, 0.5)); return; }
    const own = BREAKS[kind]; if (own && this.b[own[0]]) { if (this.ready(own[0], 0.04)) this.play(this.b[own[0]], own[1] * k, own[2] * (0.88 + Math.random() * 0.26), pan, 0.25); return; }
    const { b } = this, crisp = { sugar: 1.7, biscuits: 1.35, toast: 1.15, hoops: 2.3, cubes: 1.1, nuts: 1.9, candy: 1.7, chocs: 1.3 }[kind]; if (!this.ready('smash', 0.05)) return;
    if (kind === 'coins') { for (let n = 0; n < 3; n++) this.play(b.ding, (0.16 - n * 0.03) * k, 1.6 + Math.random() * 0.9, clamp(pan + (n - 1) * 0.3, -1, 1), 0.25); this.play(b.clunk, 0.25 * k, 1.7, pan); } else if (crisp) this.play(b.crack, (kind === 'hoops' ? 0.2 : 0.45) * k, crisp * (0.9 + Math.random() * 0.2), pan, 0.15); else if (kind === 'berries') this.play(b.squelch, 0.4 * k, 1.5 + Math.random() * 0.5, pan); else if (kind === 'tyres') this.play(b.thump, 0.4 * k, 1.3, pan); else if (kind === 'cone') this.play(b.thump, 0.35 * k, 2.1, pan); else if (kind === 'hay') { this.play(b.thump, 0.5 * k, 0.9, pan); this.play(b.crack, 0.14 * k, 1.6, pan); } else this.play(b.crack, (kind === 'fence' ? 0.36 : 0.6) * k, 0.8 + Math.random() * 0.4, pan, 0.2);
  }
  // Something this map does. Returns true if it has a sound of its own, so the usual one is not wanted. k is how near it is, 1 for your car.
  event(e, k, pan = 0, on = true, far = false) {
    const V = EVENTS[`${e.type}:${e.look || e.to || (e.type === 'boing' && e.kind) || ''}`]; if (!V || !this.b[V[0]]) return false; const [name, vol, rate, vary, { all, least = 0, add, dip } = {}] = V, near = all ? 1 : Math.max(k, least); if (far && !all && !least) return false;
    if (on && this.ready(name, 0.05)) { this.play(this.b[name], vol * near, rate * (1 + (Math.random() - 0.5) * 2 * vary), all || far ? clamp(pan, -0.5, 0.5) : pan, 0.25, clamp(0.8 - near, 0, 0.4)); if (dip && near > 0.9) this.dip(0.4, dip); } return !add;
  }
  // How near you are to something that makes a noise all the time, 0 to 1
  around(name, v, rate = 1) { const q = this.close?.[name]; if (q) { q.v = clamp(v, 0, 1); q.rate = rate; } }
  // What comes out of a present, and then each thing as it lands
  unwrap(look, k, pan = 0) { const V = { balls: ['popout', 0.6], jack: ['crank', 0.28], robots: ['clockwork', 0.9], sweets: ['candy', 0.7], bang: ['snap', 0.7] }[look]; if (!V) return; this.play(this.b[V[0]], V[1] * k, 1, pan, 0.25, clamp(0.8 - k, 0, 0.5)); if (look === 'bang' && k > 0.9) this.dip(0.45, 0.3); }
  landed(look, k, pan = 0) { const V = { balls: ['bounce', 0.6], jack: ['sproing', 0.6], robots: ['tin', 0.65], sweets: ['sweetie', 0.3] }[look]; if (V && this.ready('landed', 0.025)) this.play(this.b[V[0]], V[1] * k, look === 'jack' ? 1 : 0.88 + Math.random() * 0.26, pan, 0.25); }
  animal(kind, k, pan = 0) { if (!this.ready('beast', 0.12)) return; const V = { frog: ['boing', 0.13, 1.35], mouse: ['chirp', 0.24, 1.3], quaver: ['ding', 0.1, 2.2], crab: ['clack', 0.2, 1.7], prawn: ['chirp', 0.2, 1.1], snail: ['squelch', 0.2, 1.8], spring: ['boing', 0.13, 2.3], moth: ['chirp', 0.12, 2], duckling: ['chirp', 0.22, 0.95] }[kind]; if (V) this.play(this.b[V[0]], V[1] * k, V[2] * (0.9 + Math.random() * 0.25), pan, 0.2); else if (kind === 'bunny') this.play(this.b.boing, 0.12 * k, 1.9 + Math.random() * 0.5, pan, 0.2); else if (kind === 'ant') this.play(this.b.chirp, 0.22 * k, 1.5 + Math.random() * 0.4, pan, 0.2); else this.play(kind === 'chicken' ? this.b.cluck : this.b.baa, 0.3 * k, 0.9 + Math.random() * 0.3, pan, 0.25); }
  // Two pool balls meeting, or one hitting something soft
  clack(v, k, pan = 0, soft = false) { if (!this.ready('clack', 0.028)) return; const far = clamp(1 - k, 0, 0.75); if (soft) this.play(this.b.thump, Math.min(0.4, v * 0.02) * k, 1.1, pan, 0.2, far); else if (this.b.marble) this.play(this.b.marble, Math.min(0.5, 0.05 + v * 0.014) * k, 0.9 + Math.random() * 0.24, pan, 0.25, far); else this.play(this.b.clack, Math.min(0.95, 0.12 + v * 0.012) * k, 0.92 + Math.random() * 0.14 + Math.min(0.1, v * 0.001), pan, 0.35, far); }
  // The celebration at the finish line
  party(what, pan = 0) { if (this.ready(what, 0.14)) this.play(this.b[what], what === 'cork' ? 0.3 : 0.2 + Math.random() * 0.14, 0.85 + Math.random() * 0.3, pan, 0.5); }
  one(name, vol, pan = 0, rate = 1) { this.play(this.b[name], vol, rate, pan, 0.3); }
  ui(kind = 'move') { this.play(this.b[kind], kind === 'move' ? 0.2 : 0.3, 1, 0, 0.05, 0, this.calls); }

  /* ---------- Callouts ---------- */
  sting(name) { if (!this.b[name] || !STING[name]) return; const [vol, room] = STING[name]; this.play(this.b[name], vol, TUNED.has(name) ? this.pitch?.() || 1 : 1, 0, 0.14, 0, this.calls); if (room) this.dip(0.3, 0.4); }
  fanfare(won) { this.sting(won ? 'win' : 'finish'); this.play(this.b.cheer, won ? 0.6 : 0.35, 1, 0, 0.4); }
}
