// Ambient living details on the island: a coastal ferry, an airport jet taking off and banking over the island, and spinning windmill sails.
import * as THREE from 'three';
import { shape as S, join, rbox, rod, ball } from '../shapes.js';
import { THINGS } from './jumps.js';

function makeFerry(kit) {
  const hull = 0xc2352c, deck = 0xf4ecd8, cabin = 0x243448, rail = 0xe8b038;
  const g = join(
    S(rbox(22, 3.2, 8.6, 0.8), { c: hull, r: 0.65 }, 0, 1.2, 0),
    S(rbox(20, 0.8, 7.6, 0.2), { c: deck, r: 0.7 }, 0, 3.1, 0),
    S(rbox(11, 3.6, 6.2, 0.4), { c: deck, r: 0.65 }, -1.5, 5.2, 0),
    S(rbox(11.3, 1.1, 6.4, 0.1), { c: cabin, r: 0.2, m: 0.4 }, -1.5, 5.5, 0),
    S(rod(1.1, 3.8, 1.1, 10), { c: hull, r: 0.6 }, -3.8, 8.6, 0),
    S(rod(1.15, 0.8, 1.15, 10), { c: rail, r: 0.5 }, -3.8, 9.5, 0),
  );
  const m = new THREE.Mesh(g, kit); m.castShadow = m.receiveShadow = true; return m;
}

function makeJet(kit) {
  const white = 0xf4f2eb, stripe = 0x2b6ec2, dark = 0x1e2228;
  const g = join(
    S(rbox(26, 3.0, 3.2, 1.4), { c: white, r: 0.35, m: 0.2 }, 0, 0, 0),
    S(rbox(6, 0.45, 24, 0.15), { c: white, r: 0.38, m: 0.2 }, -1, -0.4, 0),
    S(rbox(4, 0.4, 9.5, 0.12), { c: white, r: 0.38, m: 0.2 }, -11.5, 0.6, 0),
    S(rbox(4.6, 5.2, 0.45, 0.15), { c: stripe, r: 0.35, m: 0.2 }, -11.5, 3.1, 0),
    S(rod(0.75, 3.4, 0.75, 10), { c: dark, r: 0.4, m: 0.6 }, 0, -1.2, 5.4, 0, 0, Math.PI / 2),
    S(rod(0.75, 3.4, 0.75, 10), { c: dark, r: 0.4, m: 0.6 }, 0, -1.2, -5.4, 0, 0, Math.PI / 2),
    S(ball(1.1, 12, 8), { c: dark, r: 0.2, m: 0.5 }, 11.4, 0.6, 0),
  );
  const m = new THREE.Mesh(g, kit); m.castShadow = true; return m;
}

function makeSails(kit) {
  const wood = 0x6b472a, cloth = 0xf3ead4;
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const arm = join(
      S(rbox(0.5, 7.6, 0.4, 0.08), { c: wood, r: 0.8 }, 0, 4.0, 0),
      S(rbox(1.9, 5.8, 0.14, 0.04), { c: cloth, r: 0.88 }, 0.9, 4.5, 0.12),
    );
    arm.rotateZ(a);
    parts.push(arm);
  }
  parts.push(S(rod(0.7, 1.4, 0.5, 12).rotateX(Math.PI / 2), { c: 0x26292e, r: 0.7 }, 0, 0, -0.5));
  const m = new THREE.Mesh(join(parts), kit); m.castShadow = true; return m;
}

export class WorldLife {
  constructor(w, kit) {
    this.w = w; this.t = 0; this.root = new THREE.Group();
    this.ferry = makeFerry(kit); this.root.add(this.ferry);
    this.jet = makeJet(kit); this.root.add(this.jet);
    // Attach spinning sails to windmill blocks found in Lower Mudford
    this.sails = [];
    for (const B of w.blocks) {
      if (B.k !== 'windmill') continue;
      const s = makeSails(kit), turn = -B.h;
      s.position.set(B.x + Math.sin(turn) * 4.6, B.y0 + 0.5 + THINGS.windmill.h - 3, B.z + Math.cos(turn) * 4.6);
      s.rotation.set(0, turn, 0, 'YXZ');
      this.root.add(s); this.sails.push(s);
    }
    this.wakeT = 0;
  }

  update(dt, fx, q) {
    this.t += dt;
    // 1. Coastal ferry cruising a wide south-coast loop outside Sandy Bottom & Pier Pressure
    const fa = this.t * 0.032, fx0 = 150 + Math.cos(fa) * 920, fz0 = 1710 + Math.sin(fa) * 80;
    const fvx = -Math.sin(fa) * 920, fvz = Math.cos(fa) * 80, fh = Math.atan2(fvz, fvx);
    this.ferry.position.set(fx0, -0.35 + Math.sin(this.t * 1.8) * 0.25, fz0);
    this.ferry.rotation.set(Math.sin(this.t * 1.4) * 0.03, -fh, Math.cos(this.t * 1.9) * 0.02);
    this.wakeT -= dt;
    if (fx && this.wakeT <= 0 && Math.hypot(fx0 - q.x, fz0 - q.z) < 480) {
      this.wakeT = 0.14;
      fx.emit('spray', fx0 - Math.cos(fh) * 11, 0.2, fz0 - Math.sin(fh) * 11, -Math.cos(fh) * 2, 0.4, -Math.sin(fh) * 2, 0.9);
    }

    // 2. Airport jet: 72-second loop — rolls down Chipping International runway (z=880, x=640..1080), climbs, banks over island, approaches
    const loop = 72, u = (this.t % loop) / loop;
    let jx, jy, jz, jh, pitch = 0, bank = 0;
    if (u < 0.22) {
      // Takeoff roll & liftoff along runway heading east
      const f = u / 0.22, e = f * f;
      jx = 640 + e * 620; jz = 880;
      jy = 9.8 + Math.max(0, (f - 0.55) / 0.45) ** 1.7 * 52;
      jh = 0; pitch = f > 0.52 ? 0.24 * ((f - 0.52) / 0.48) : 0;
    } else if (u < 0.82) {
      // Smooth scenic loop starting at (1260, 880) heading east, sweeping north across the island, ending at (-220, 880) heading east
      const f = (u - 0.22) / 0.6, a2 = f * Math.PI * 2;
      jx = (1260 - f * 1480) + Math.sin(a2) * 520;
      jz = 880 - (1 - Math.cos(a2)) * 750;
      const dx = -1480 + Math.cos(a2) * 520 * Math.PI * 2, dz = -Math.sin(a2) * 750 * Math.PI * 2;
      jh = Math.atan2(dz, dx);
      jy = 61.8 + Math.sin(f * Math.PI) * 95;
      pitch = Math.cos(f * Math.PI) * 0.14;
      bank = -0.28 * Math.sin(f * Math.PI);
    } else {
      // Final descent back onto western threshold
      const f = (u - 0.82) / 0.18;
      jx = -220 + f * 860; jz = 880;
      jy = 9.8 + 52 * (1 - f) ** 1.3;
      jh = 0; pitch = -0.1 * (1 - f);
    }
    this.jet.position.set(jx, jy, jz);
    this.jet.rotation.order = 'YXZ';
    this.jet.rotation.set(bank, -jh, pitch);

    // 3. Windmill sails
    for (let i = 0; i < this.sails.length; i++) this.sails[i].rotation.z = this.t * (0.9 + (i % 3) * 0.15);
  }
}
