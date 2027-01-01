// Big Air judges and 0–10 scoring system. Pure logic: scores a completed 6-jump run
// across three judges (Style, Amplitude, Execution) and saves your personal best.
import { TRICKS } from '../tricks.js';
import { COURSE } from './course.js';

const KEY = 'drift-bigair';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(clamp(v, 0, 10) * 10) / 10;

// Big signature tricks (3-tap) get extra style weight
const BIG_IDS = new Set(['superman', 'tailwhip', 'riderflip', 'bikeflip', 'indian', 'hart', 'varial', 'surf']);

export const JUDGES = [
  { id: 'style', name: 'Mia', role: 'Style', color: '#e05a2b' },
  { id: 'amp', name: 'Rex', role: 'Amplitude', color: '#efb23a' },
  { id: 'exec', name: 'Sloane', role: 'Execution', color: '#3f8fd4' },
];

const COUNT = ['', '', 'Double ', 'Triple ', 'Quadruple ', 'Quintuple '];
const countWord = (n) => (n < COUNT.length ? COUNT[n] : `${n}\u00d7 `);

// Human-readable summary listing ALL landed flips, spins (360/720/...), and tricks for a jump
export function describeJump(j) {
  const bits = [];
  const hasDir = j.front !== undefined || j.backs !== undefined;
  const front = hasDir ? j.front || 0 : (!j.back && j.flips) || 0;
  const backs = hasDir ? j.backs || 0 : (j.back && j.flips) || 0;
  if (front > 0) bits.push(`${countWord(front)}Front Flip`);
  if (backs > 0) bits.push(`${countWord(backs)}Backflip`);
  const spinsL = j.spinsL ?? (j.did & (1 << 3) ? 1 : 0);
  const spinsR = j.spinsR ?? (j.did & (1 << 6) ? 1 : 0);
  const spins = [spinsL, spinsR].filter((n) => n > 0).sort((a, b) => b - a);
  for (const n of spins) bits.push(`${n * 360}`);
  const rollsL = j.rollsL ?? (j.did & (1 << 11) ? 1 : 0);
  const rollsR = j.rollsR ?? (j.did & (1 << 14) ? 1 : 0);
  const rolls = [rollsL, rollsR].filter((n) => n > 0).sort((a, b) => b - a);
  for (const n of rolls) bits.push(`${countWord(n)}Barrel roll`);
  if (j.did) {
    for (let k = 1; k < TRICKS.length; k++) {
      if (k === 3 || k === 6 || k === 11 || k === 14) continue;
      if (j.did & (1 << k)) bits.push(TRICKS[k].short || TRICKS[k].name);
    }
  } else if (j.tricks?.length) {
    for (const name of j.tricks) if ((name !== '360' || !spins.length) && (name !== 'Barrel roll' || !rolls.length)) bits.push(name);
  }
  if (!bits.length) return j.fell ? 'Bailed' : j.cleared ? 'Clean air' : 'Short';
  return bits.join(' + ');
}

// Convert bitmask from tricks.js into trick display names
export function trickNames(did = 0) {
  const out = [];
  for (let k = 1; k < TRICKS.length; k++) if (did & (1 << k)) out.push(TRICKS[k].short || TRICKS[k].name);
  return out;
}

// Score a single jump (0..10) for per-jump feedback
export function scoreJump(j, spec) {
  if (!j) return 0;
  const targetAir = spec?.huge ? 2.2 : 1.35;
  const amp = clamp(j.air / targetAir, 0, 1.35);
  let pts = j.cleared ? 3.2 : 1.2;
  pts += amp * 1.4;
  if (j.perfect) pts += 0.9;
  const bigCount = (j.trickIds || []).filter((id) => BIG_IDS.has(id)).length;
  const trickCount = (j.tricks?.length || 0);
  pts += Math.min(2.6, (j.flips || 0) * 1.15);
  pts += Math.min(2.8, trickCount * 0.95 + bigCount * 0.55);
  if ((j.flips || 0) > 0 && trickCount > 0) pts += 0.8; // flip + trick combo bonus
  if ((j.held || 0) > 0.25) pts += Math.min(0.6, j.held * 0.6);
  if (j.fell) pts = Math.min(2.5, pts * 0.3);
  return round1(pts);
}

// Evaluate all 3 judges and the final score out of 10.0 across the 6-jump run
export function judgeRun(results) {
  const jumps = COURSE.jumps, N = jumps.length;
  const list = jumps.map((spec, i) => results[i] || { index: i, name: spec.name, size: spec.size, huge: spec.huge, cleared: false, dist: 0, air: 0, height: 0, perfect: false, fell: false, flips: 0, back: false, tricks: [], trickIds: [], held: 0 });

  let cleared = 0, hugeCleared = 0, perfects = 0, bails = 0;
  let totalFlips = 0, totalTricks = 0, bigTricks = 0, combos = 0, heldTotal = 0;
  let ampRatioSum = 0, heightSum = 0;
  const uniqueMoves = new Set();

  for (let i = 0; i < N; i++) {
    const j = list[i], spec = jumps[i];
    if (j.cleared && !j.fell) { cleared++; if (spec.huge) hugeCleared++; }
    if (j.perfect && !j.fell) perfects++;
    if (j.fell) bails++;
    const airNeed = spec.huge ? 3.25 : 2.15;
    ampRatioSum += clamp((j.air || 0) / airNeed, 0, 1.3) * (j.fell ? 0.4 : 1);
    heightSum += Math.min(spec.huge ? 42 : 18, j.height || 0);
    if (!j.fell) {
      const f = j.flips || 0, t = j.tricks?.length || 0;
      totalFlips += f;
      totalTricks += t;
      heldTotal += j.held || 0;
      if (j.front > 0) uniqueMoves.add(`frontflip-${Math.min(3, j.front)}`);
      if (j.backs > 0) uniqueMoves.add(`backflip-${Math.min(3, j.backs)}`);
      if (f > 0 && !(j.front > 0) && !(j.backs > 0)) uniqueMoves.add(j.back ? `backflip-${Math.min(3, f)}` : `frontflip-${Math.min(3, f)}`);
      for (const id of (j.trickIds || [])) { uniqueMoves.add(id); if (BIG_IDS.has(id)) bigTricks++; }
      if ((f > 0 && t > 0) || t >= 2 || f >= 2) combos++;
    }
  }

  // Judge 1 — Style (Mia): variety, big tricks, flips, combos, held poses
  const styleRaw =
    2.4 * (cleared / N) +
    Math.min(3.4, uniqueMoves.size * 0.62) +
    Math.min(2.2, (totalFlips * 0.35 + totalTricks * 0.32 + bigTricks * 0.42)) +
    Math.min(1.6, combos * 0.45) +
    Math.min(0.8, heldTotal * 0.45) -
    bails * 0.45;

  // Judge 2 — Amplitude (Rex): hangtime, clearing the huge ramps, peak height
  const avgAmp = ampRatioSum / N;
  const ampRaw =
    2.6 * (cleared / N) +
    1.6 * (hugeCleared / 3) +
    Math.min(4.4, avgAmp * 3.55) +
    Math.min(1.5, (heightSum / 148) * 1.5) -
    bails * 0.5;

  // Judge 3 — Execution (Sloane): clean landings, zero bails, combo control
  const cleanShare = (N - bails) / N;
  const execRaw =
    3.6 * (cleared / N) +
    2.4 * cleanShare +
    Math.min(2.4, (perfects / N) * 2.4) +
    Math.min(1.9, (combos * 0.4 + Math.min(totalFlips + totalTricks, 8) * 0.14)) -
    bails * 1.35;

  // Keep a trick-free clean run around ~4.0-4.5 so throwing tricks is clearly what unlocks 7..10
  const trickBonusCap = totalFlips + totalTricks === 0 ? 4.8 : 10;
  const scores = [
    round1(Math.min(trickBonusCap, styleRaw)),
    round1(Math.min(totalFlips + totalTricks === 0 ? 5.6 : 10, ampRaw)),
    round1(Math.min(totalFlips + totalTricks === 0 ? 5.2 : 10, execRaw)),
  ];
  const total = round1((scores[0] + scores[1] + scores[2]) / 3);

  const cards = JUDGES.map((J, i) => ({
    ...J,
    score: scores[i],
    note: judgeNote(J.id, { cleared, hugeCleared, perfects, bails, totalFlips, totalTricks, unique: uniqueMoves.size, combos, score: scores[i] }),
  }));

  const title = headlineFor(total, bails, totalFlips + totalTricks);
  const summary = summaryFor({ total, cleared, N, bails, totalFlips, totalTricks, perfects, unique: uniqueMoves.size });
  return { total, cards, title, summary, jumps: list.map((j, i) => ({ ...j, label: describeJump(j), points: scoreJump(j, jumps[i]) })) };
}

function judgeNote(id, s) {
  if (id === 'style') {
    if (s.totalFlips + s.totalTricks === 0) return 'Needs tricks in the air.';
    if (s.unique >= 5 && s.combos >= 2) return 'Wild variety and huge combos!';
    if (s.unique >= 3) return 'Great mix of moves.';
    return 'Try mixing up more tricks.';
  }
  if (id === 'amp') {
    if (s.hugeCleared === 3 && s.score >= 8) return 'Enormous height off the big ones!';
    if (s.cleared === 6) return 'Cleared every single gap.';
    if (s.hugeCleared < 2) return 'Carry more speed into the mega ramps.';
    return 'Solid hangtime down the line.';
  }
  if (s.bails === 0 && s.perfects >= 4) return 'Butter-smooth landings all run.';
  if (s.bails === 0) return 'Clean run, kept it upright.';
  if (s.bails === 1) return 'One rough spill cost marks.';
  return `${s.bails} bails hurt the score.`;
}

function headlineFor(total, bails, moves) {
  if (total >= 9.5) return 'Legendary run!';
  if (total >= 8.5) return 'Crowd goes wild!';
  if (total >= 7.0) return 'Big air showstopper';
  if (total >= 5.5) return 'Solid send';
  if (moves === 0 && bails === 0) return 'Clean, now throw tricks';
  if (bails >= 3) return 'Rough landing';
  return 'Room to go bigger';
}

function summaryFor({ cleared, N, bails, totalFlips, totalTricks, perfects }) {
  const bits = [`${cleared}/${N} jumps cleared`];
  const moves = totalFlips + totalTricks;
  if (moves) bits.push(`${moves} ${moves === 1 ? 'trick' : 'tricks'} landed`);
  if (perfects) bits.push(`${perfects} perfect ${perfects === 1 ? 'landing' : 'landings'}`);
  if (bails) bits.push(`${bails} ${bails === 1 ? 'bail' : 'bails'}`);
  return `${bits.join(' · ')}.`;
}

export function loadBigAir(store = globalThis.localStorage) {
  try {
    const s = JSON.parse(store?.getItem(KEY));
    if (!s || !Number.isFinite(s.best) || s.best < 0 || s.best > 10) return null;
    return { best: round1(s.best), style: Number.isInteger(s.style) ? s.style : 0, cards: Array.isArray(s.cards) ? s.cards : null, runs: Math.max(1, +s.runs || 1) };
  } catch { return null; }
}

export function saveBigAir(verdict, bikeStyle, store = globalThis.localStorage) {
  const prev = loadBigAir(store), runs = (prev?.runs || 0) + 1;
  const beat = !prev || verdict.total > prev.best;
  const next = beat
    ? { best: verdict.total, style: bikeStyle, cards: verdict.cards.map((c) => c.score), runs }
    : { ...prev, runs };
  try { store?.setItem(KEY, JSON.stringify(next)); } catch { /* private browsing */ }
  return { beat, prev: prev?.best ?? null, best: next.best };
}
