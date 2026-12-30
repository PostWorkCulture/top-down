// Where the camera stands on the island: behind you, whichever way you go. On the tracks it always looks from the same side. Pure logic, no
// drawing: scene.js says how far away it is, main.js moves it.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// lean: how steeply it looks down, in radians. Less than on the tracks, so that there is more to see ahead. ease: how quickly it comes round
// after you, and most: never faster than this, in radians a second, or a tight turn would make you giddy
export const TRAIL = { lean: 0.52, ease: 3.4, most: 2.6 };

export class Trail {
  constructor() { this.yaw = 0; this.fresh = true; } // yaw: which side it stands on. 0 is the south, looking north
  snap() { this.fresh = true; } // you are somewhere else now: straight behind you, without coming round
  reset() { this.yaw = 0; this.fresh = false; } // straight back to the fixed south side
  home(dt) {
    if (!this.yaw) return 0;
    const to = wrap(-this.yaw);
    if (Math.abs(to) < 0.002) return (this.yaw = 0);
    this.yaw = wrap(this.yaw + clamp(to * (1 - Math.exp(-TRAIL.ease * dt)), -TRAIL.most * dt, TRAIL.most * dt));
    return this.yaw;
  }
  // Once a frame. It goes by the way you are moving more than by the way the bike points, so in a slide you see the bike from the side, and in the
  // air it stays put. Going backwards or hardly at all, it goes by the bike. While you are off the bike it waits
  turn(q, dt) {
    const v = Math.hypot(q.vx, q.vz), off = wrap(Math.atan2(q.vz, q.vx) - q.h), dir = q.h + (q.air && v > 3 ? off : Math.abs(off) < 2 ? off * clamp((v - 4) / 10, 0, 1) : 0), to = wrap(Math.atan2(-Math.cos(dir), -Math.sin(dir)) - this.yaw);
    const snap = Math.abs(to) > 1.1 ? 1.55 : 1; // ramps up faster on sharp 180-degree or reverse turns while staying under TRAIL.most
    if (this.fresh) { this.fresh = false; this.yaw = wrap(this.yaw + to); } else if (!(q.flipT > 0)) this.yaw = wrap(this.yaw + clamp(to * (1 - Math.exp(-TRAIL.ease * snap * dt)), -TRAIL.most * dt, TRAIL.most * dt)); return this.yaw;
  }
  // A step across the island as the camera sees it, [away from it, to the right], and back again
  split(x, z) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [-x * s - z * c, x * c - z * s]; }
  join(on, side) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [side * c - on * s, -on * c - side * s]; }
}
