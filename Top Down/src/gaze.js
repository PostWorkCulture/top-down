// Looking around while you ride: swipe anywhere that is not a button, or move or drag with the mouse, and the camera goes round the rider. Move right to look
// right, up to come down low and look along the ground to the horizon, and down to look from overhead. Let go or stop moving and it stays a moment, then glides back to its usual side, as the tracks are made to be read from there.
// Standing still it stays as you left it. Pure logic: controls.js says where the finger or mouse is, main.js moves the camera.
export const LOOK = { turn: 0.0058, tip: 0.0052, slip: 8, low: 0.13, high: 1.5, near: 0.42, wait: 1.1, slow: 3 }; // turn, tip: radians for each pixel. slip: a finger or mouse that moves less than this many pixels is only resting. low, high: how steeply it can look down, in radians. near: how much closer it comes, all the way down. wait: seconds before it goes back. slow: under this speed you are standing still
export const BASE = Math.atan2(0.72, 0.69); // how steeply it looks down when you leave it alone
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

export class Gaze {
  constructor() { this.usual = BASE; this.clear(); } // usual: how steeply it looks down when left alone, which may be different in another place
  clear() { this.id = null; this.yaw = this.tip = this.toYaw = this.toTip = 0; this.wait = this.back = 0; this.rest = LOOK.slip; }
  // Apply a pixel delta directly, without jumping if it was already gliding back
  turn(dx, dy) { if (this.back) { this.toYaw = this.yaw; this.toTip = this.tip; } this.toYaw -= dx * LOOK.turn; this.toTip = clamp(this.toTip + dy * LOOK.tip, LOOK.low - this.usual, LOOK.high - this.usual); this.wait = LOOK.wait; this.back = 0; }
  // slip: how far this finger has to go before it counts. More for a thumb that was on a pedal
  down(id, x, y, slip = LOOK.slip) { if (this.id !== null) return false; this.id = id; this.x = x; this.y = y; this.slip = slip; return true; }
  move(id, x, y) {
    if (id !== this.id) return; let dx = x - this.x, dy = y - this.y;
    if (this.slip) { const l = Math.hypot(dx, dy); if (l < this.slip) return; dx *= 1 - this.slip / l; dy *= 1 - this.slip / l; this.slip = 0; this.toYaw = this.yaw; this.toTip = this.tip; }
    this.x = x; this.y = y; this.turn(dx, dy);
  }
  // Free mouse look (no button held, or pointer-locked): ignores tiny desk bumps until moved past slip
  free(dx, dy, locked = false) {
    if (this.id !== null) return;
    if (!locked && this.rest > 0) { const l = Math.hypot(dx, dy); if (l < this.rest) { this.rest -= l; return; } const k = 1 - this.rest / l; dx *= k; dy *= k; this.rest = 0; this.toYaw = this.yaw; this.toTip = this.tip; }
    this.turn(dx, dy);
  }
  // Pointer-locked drag while a mouse button is held down
  step(id, dx, dy) { if (id === this.id) { this.slip = 0; this.turn(dx, dy); } }
  up(id) { if (id === this.id) this.id = null; }
  get held() { return this.id !== null && !this.slip; } // a finger or mouse button is holding it now
  get away() { return this.yaw !== 0 || this.tip !== 0; }
  // How far the rider is brought to the middle, 0 to 1: turned round there is no more road ahead at the top of the screen than at the bottom
  get mid() { const a = Math.min(1, Math.abs(this.yaw) / 0.7); return a * a * (3 - 2 * a); }
  // Once a frame. riding: whether there is anything to look at. speed: how fast you go
  update(dt, riding, speed) {
    if (!riding) this.id = null; if (!this.away && this.toYaw === 0 && this.toTip === 0) return;
    if (!this.held && !(riding && speed < LOOK.slow)) {
      if (this.wait > 0 && riding) this.wait -= dt;
      else { if (!this.back) { const n = Math.round(this.yaw / TAU) * TAU; this.yaw -= n; this.toYaw = this.yaw; this.toTip = this.tip; } this.back = Math.min(1, this.back + dt * 1.6); const k = Math.exp(-3.4 * this.back * dt); this.yaw = this.toYaw *= k; this.tip = this.toTip *= k; if (Math.abs(this.yaw) < 0.002 && Math.abs(this.tip) < 0.002) { this.yaw = this.tip = this.toYaw = this.toTip = this.back = 0; this.rest = LOOK.slip; } return; }
    }
    const k = 1 - Math.exp(-20 * dt); this.yaw += (this.toYaw - this.yaw) * k; this.tip += (this.toTip - this.tip) * k;
  }
  // How steeply it looks down. usual: what it would be if left alone. hill: how steep it must be for the ground not to hide you: above the usual only as far as you have turned, so that nothing jumps as it comes back
  steep(usual, hill = 0) { const least = hill > usual ? usual + (hill - usual) * this.mid : hill; return clamp(Math.max(usual + this.tip, least), LOOK.low, Math.max(usual, LOOK.high)); }
  // How far away it stands, as a share of the usual, looking down this steeply: lower down it comes closer, or you would be a dot in front of the horizon
  far(steep) { const a = clamp((this.usual - steep) / (this.usual - LOOK.low), 0, 1); return 1 - LOOK.near * a * a * (3 - 2 * a); }
}
// How steeply the camera must look down to see somebody at x, y, z over the ground between, standing off to that side. top(x, z): the height of the ground there
const STEPS = [3, 6, 9, 13, 18, 25, 34, 46, 62];
export function over(top, x, y, z, yaw) { const a = Math.sin(yaw), b = Math.cos(yaw); let need = 0; for (const s of STEPS) need = Math.max(need, (top(x + a * s, z + b * s) - y + 1.4) / s); return Math.atan(need); }
// The same while somebody looks around, when it is enough to see the rider: close by it may graze the ground, and further off it keeps clear of the grass
export function past(top, x, y, z, yaw) { const a = Math.sin(yaw), b = Math.cos(yaw); let need = 0; for (const s of [...STEPS, 80]) need = Math.max(need, (top(x + a * s, z + b * s) - y - 0.7 + s * 0.07) / s); return Math.atan(need); }
