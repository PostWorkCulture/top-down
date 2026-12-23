// Draws the breakfast table: a sunny kitchen, a gingham cloth and a very late breakfast.
import * as THREE from 'three';
import { rng } from '../noise.js';
import { scatter } from '../nature.js';
import { CLOTH, sampleOf } from '../track.js';
import { kitMaterial, join, put } from '../shapes.js';
import { TableTop, tableCloth, kitchenFloor, tableRoad, spills, dustMotes } from '../table.js';
import { launcher, jumpAt, pad, lite } from '../launch.js';
import { frameAt, signal } from '../stage-kit.js';
import { shape as S, rbox, rod, ring, ball, lathe, range, HALF } from '../shapes.js';
import * as X from './breakfast-things.js';
import * as G from './breakfast-course.js';

const rand = (a, b) => a + Math.random() * (b - a);

export const look = {
  background: 0x3a2417, env: 0.42, sunDir: [-0.66, 0.78, -0.4], hemi: [0xd6e4ff, 0xc08a58, 0.8], sun: [0xffdca4, 3.6],
  // Sunlight through the window: bright panes, soft bars and the shadow of leaves outside.
  shade: `vec2 g = w.xz - uSunDir.xz / uSunDir.y * w.y, q = vec2(g.x * .95 + g.y * .3, g.y * .95 - g.x * .3) / vec2(124., 98.) + vec2(.17, .32), f = abs(fract(q) - .5);
          float bar = max(smoothstep(.455, .49, f.x), smoothstep(.448, .49, f.y)), wall = smoothstep(.42, .5, abs(fract(q.x / 3.) - .5));
          vec2 sway = vec2(sin(uTime * .5), cos(uTime * .37)) * .012; float leaf = smoothstep(.55, .68, texture2D(uNoise, g * .0052 + sway).r * .62 + texture2D(uNoise, g * .019 + sway * 2.).r * .38);
          float cl = clamp(max(max(bar * .8, wall), leaf * .62), 0., 1.); if (w.y > -60.) c *= mix(vec3(1.03,1.,.95), vec3(.56,.61,.78), cl * .8);`,
};

export async function build({ T, map, noise, uniforms, quality, touch }) {
  const kit = kitMaterial(noise), group = new THREE.Group(), r = rng(5), find = (k) => map.ground.find((q) => q.kind === k), bowl = find('fruitbowl'), plate = find('plate'), milk = find('bowl'), deck = map.ground.find((q) => q.box), FLOOR = -118;
  const party = new G.Party(T, { kit, uniforms });
  const roofs = map.roofs.map((R) => ({ ...R, pad: 5 })), round = (D, pad) => ({ x: D.x, z: D.z, r: D.r + pad }), top = new TableTop(T, map, [...map.things, round(bowl, 6), round(plate, 3), round(milk, 3), { ...map.roofs[0], w: 66 }, { ...map.roofs[1], w: 48, d: 56 }, ...party.spots]);
  const add = (geo, o = group, mat = kit) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; o.add(m); return m; };
  group.add(tableCloth(map.table, noise), kitchenFloor(map.table, noise), tableRoad(T, noise, kit), spills(T, noise, uniforms));

  // Set the table
  for (const Q of map.things) add(join(put(X.KINDS[Q.kind](), Q.x, CLOTH, Q.z, Q.turn || 0)));
  // What the road goes through, over and under
  const paper = G.newspaper(T, map.roofs[0]), low = (Q) => Q.y < -2, bits = G.solidStickers(T.solids);
  add(join(G.fruitBowl(T, bowl))); add(join(G.dinnerPlate(T, plate), G.leftovers(plate))); add(join(G.cerealBowl(milk))); const loaf = G.loaf(T, map.roofs[1]); add(join(loaf.bread)); add(join(loaf.board));
  add(join(G.solids(T.solids.filter((Q) => !low(Q))))); add(join(G.solids(T.solids.filter(low))));
  add(join(G.bench(deck.box, deck.y, FLOOR), G.bookPiles(T, FLOOR, map.table))); group.add(paper.group, party.root, G.stickers([...bits, ...party.signs]));
  for (const [x, z, turn] of [[346, -12, 0], [-338, 34, Math.PI]]) { const m = add(join(put(X.chair(), x, -52, z, turn))); m.castShadow = false; }

  const stage = lite({ T, group, kit, seed: 31 }), PAN = { c: 0xe2a552, r: 0.75, g: 'crumb' }, CAKE = { c: 0xb8692a, r: 0.7, g: 'crumb' }, CHROME = { c: 0xd2d8de, m: 0.95, r: 0.14 }, pancake = (rr, y = 0) => [S(lathe([[0, 0], [rr - 0.7, 0], [rr, 0.45], [rr - 0.1, 0.8], [rr - 0.8, 1.05], [0, 1.1]], 44), PAN, 0, y, 0), S(rod(rr - 1.3, 0.08, rr - 1.3, 40), CAKE, 0, y + 1.1, 0)];
  { // A stack of pancakes to jump, with syrup running down
    const J = jumpAt(T, 38), g = frameAt(T, T.next(J.lip, J.len >> 1)); g.position.y = CLOTH; group.add(g); stage.add([S(lathe([[0, 0], [11, 0], [15.5, 1.2], [15.2, 1.6], [11, 0.6], [0, 0.6]], 56), { c: 0xf4f0e8, r: 0.15 }), S(ring(14.6, 0.24, 56, 6).rotateX(HALF), { c: 0x2f6fd0, r: 0.2 }, 0, 1.5, 0), ...range(4, (k) => pancake(11.4 - (k % 2) * 0.7, 0.7 + k * 1.05).map((q) => q.translate(Math.sin(k * 2.2) * 0.6, 0, Math.cos(k * 2.2) * 0.6))).flat(), S(ball(1, 40, 20).scale(6.4, 0.34, 6), { c: 0x7a2c08, r: 0.05 }, 0, 4.95, 0), ...range(9, (k) => { const a = k * 0.7 + 0.3; return S(ball(1, 14, 10).scale(0.9, 1.2 + (k % 3) * 0.7, 0.55).rotateY(HALF - a), { c: 0x7a2c08, r: 0.05 }, Math.cos(a) * 11.2, 3.6 - (k % 3) * 0.6, Math.sin(a) * 11.2); }), S(rbox(3.4, 1.4, 3.4, 0.35, 3), { c: 0xffdf70, r: 0.3 }, 0.6, 5.7, 0.4, 0, 0.5)], { parent: g });
  }
  { // The toaster it takes to get back up to the table
    const J = jumpAt(T, 10), f = frameAt(T, J.lip); group.add(f); stage.add([S(rbox(31, 26, 22, 5, 6), CHROME, 0, -14.6, 9), S(rbox(32.4, 3, 23.4, 1.4, 4), { c: 0x22262b, r: 0.4 }, 0, -27, 9), S(rbox(1.4, 9, 3, 0.6, 3), { c: 0x22262b, r: 0.4 }, 16.2, -12, 9), S(rbox(4, 2, 4.4, 0.8, 3), { c: 0xe23a34, r: 0.3 }, 17.6, -8, 9), ...[-1, 1].map((s) => S(rbox(1.6, 1.2, 15, 0.5, 3), CHROME, s * 11.6, 0.3, 7.4))], { parent: f });
    const hot = new THREE.Mesh(new THREE.PlaneGeometry(21, 12.6).rotateX(-HALF), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 0.75, 0.1), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); hot.position.set(0, 0.1, 7.4); f.add(hot); let h = 0; stage.ticks.push((dt) => { h += dt; const k = 0.75 + 0.25 * Math.sin(h * 3.1); hot.material.color.setRGB(3.4 * k, 0.75 * k * k, 0.1); });
    const piles = []; let y = FLOOR, q = 0; while (y < T.y[J.lip] - 29.4) { const t = Math.min(T.y[J.lip] - 28.4 - y, 7 + (q % 3)); piles.push(S(rbox(34 - (q % 3) * 1.6, t - 0.2, 25 - (q % 2) * 1.5, 0.5, 2), { c: [0x2f5fc0, 0xe23a34, 0xffc21e, 0x3fa85a, 0x8a4fd8][q % 5], r: 0.6 }, Math.sin(q * 2.1) * 1.2, y + t / 2 - T.y[J.lip], 9 + Math.cos(q * 1.7), 0, Math.sin(q * 2.7) * 0.1)); y += t; q++; } stage.add(piles, { parent: f });
    launcher(stage, 10, pad(stage, { w: 19.6, d: 11, rise: 11, at: 7.4, tilt: 0.3, coils: 2, top: (w, d) => [S(rbox(w, 1.3, d, 0.6, 4), { c: 0xa8672a, r: 0.9, g: 'crumb' }, 0, 0.3, 0), S(rbox(w - 1.8, 0.3, d - 1.8, 0.14, 2), { c: 0xf0c98a, r: 0.95, g: 'crumb' }, 0, 0.95, 0)] }),
      (e, { sound, near, pan, burst, race, shake, mine }) => { burst('ball', { ...e, y: e.y + 1 }, 12, 12, 9); if (race) { sound.one('toaster', 0.9 * near, pan, 1); if (mine) shake(0.8); } });
  }
  // A frying pan that flips a pancake on to the road and back again
  const machines = { pancake: (H) => {
    const s = Math.sign(H.lat), base = frameAt(T, H.i), far = 21, d = far - 4.7, p = new THREE.Group(); group.add(base); base.add(p); stage.add([S(lathe([[0, 0], [8.6, 0], [10.4, 2.6], [10.9, 2.6], [9.2, -0.5], [0, -0.5]], 48), { c: 0x23262b, r: 0.35, m: 0.5 }, 0, 0.55, 0), S(rbox(15, 1.2, 2.4, 0.55, 3), { c: 0x7a3c1c, r: 0.5, g: 'wood' }, s * 17.6, 2.8, 0, 0, 0, s * 0.12)], { parent: base }).position.x = s * far; stage.add(pancake(6).map((q) => q.translate(0, -0.55, 0)), { parent: p }); const lamp = signal(stage, H, s * 13.2); let t = 0;
    return (dt) => { t += dt; const k = H.k, w = H.warn && k === 0 ? Math.abs(Math.sin(t * 16)) * 0.6 : 0; p.position.set(s * (far - d * k), 1.3 + Math.sin(k * Math.PI) * 11 + w - k * 0.6, 0); p.rotation.z = s * k * Math.PI * 3; lamp(t); };
  } };

  // Crumbs, stray hoops and sugar, wherever there is room
  const crumbs = [], hoops = [], K = new THREE.Color(), [x0, z0, x1, z1] = map.table;
  for (let i = 0; i < (touch ? 900 : 1700); i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.12 + r() ** 3 * 0.42; if (top.free(x, z, 0.4)) crumbs.push({ x, y: CLOTH + s * 0.4, z, r: r() * 6, rx: r() * 3, s, c: K.clone().set([0xc98a45, 0xe0b070, 0x8a5426, 0xf0d9b0][(r() * 4) | 0]) }); }
  for (let i = 0; i < 900 && hoops.length < 130; i++) { const near = r() < 0.6, a = r() * 6.28, d = 34 + r() * 26, x = near ? milk.x + Math.cos(a) * d : x0 + r() * (x1 - x0), z = near ? milk.z + Math.sin(a) * d : z0 + r() * (z1 - z0); if (top.free(x, z, 1.6)) hoops.push({ x, y: CLOTH + 0.4, z, r: r() * 6, s: 1 }); }
  scatter(group, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.2 }), crumbs, { cell: 120 });
  scatter(group, X.hoop(), kit, hoops, { cell: 120, cast: true });

  // Toaster: slots that heat up before it fires, slices, and a ring where each will land
  const TT = T.map.toaster, glowMat = new THREE.MeshBasicMaterial({ color: 0x000000 }), glow = new THREE.Mesh(X.toasterGlow(), glowMat), body = map.things.find((q) => q.kind === 'toaster'), cup = map.things.find((q) => q.kind === 'mug'), pot = map.things.find((q) => q.kind === 'teapot'); glow.position.set(body.x, CLOTH, body.z); group.add(glow);
  const sliceGeo = X.toast(), slices = [], rings = [], ringGeo = new THREE.RingGeometry(3.9, 4.7, 40).rotateX(-Math.PI / 2);
  for (const S of TT.spots) { const m = add(sliceGeo); m.visible = false; m.rotation.order = 'YXZ'; slices.push(m); const q = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff7a10, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); q.renderOrder = 3; q.visible = false; group.add(q); rings.push(q); }

  // The cat, on the chair by the west side
  const parts = X.catParts(), cat = new THREE.Group(), head = new THREE.Group(), eyes = [], pupils = []; cat.position.set(-275, 1.5, 40); cat.rotation.y = Math.PI / 2; cat.scale.setScalar(0.74); add(parts.body, cat); const tail = add(parts.tail, cat); add(parts.head, head);
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 5.7, 2.6, 11.3); add(parts.eye, e).castShadow = false; const p = add(parts.pupil, e); p.castShadow = false; head.add(e); eyes.push(e); pupils.push(p); }
  const paws = [-1, 1].map((s) => { const p = add(parts.paw, cat); p.position.set(s * 9, 0.6, 25); return p; }); cat.add(head); group.add(cat);

  const focus = new THREE.Vector3(); if (!touch) group.add(dustMotes(uniforms, focus));
  // Cereal that falls out of the box, which stands here until then
  const bi = sampleOf(T, T.map.tree.u), boxAt = { x: T.x[bi] + T.nx[bi] * T.map.tree.side * (T.map.tree.root + 7), z: T.z[bi] + T.nz[bi] * T.map.tree.side * (T.map.tree.root + 7) };
  const tree = T.map.tree, wide = Math.abs(T.tx[bi]) > 0.7 ? [21, 11] : [11, 21], heap = new THREE.InstancedMesh(X.hoop(0xe2a24a, 1.05), kit, 46); heap.castShadow = heap.receiveShadow = true; heap.frustumCulled = false; heap.visible = false; group.add(heap); let boxTop = null, spread = 0;

  const models = {
    mat: kit, ownRoads: true, post: 0xd9b27a, props: X.props, breaks: X.breaks, bits: X.bits, herds: { ant: [X.ant, 0.6] }, crowd: X.eggPeople, crowdColors: X.crowdColors, boulder: X.orange,
    warning(g, w, h) { g.fillStyle = '#ff7a10'; g.beginPath(); g.arc(190, 176, 82, 0, 7); g.fill(); g.lineWidth = 14; g.strokeStyle = '#17171a'; g.stroke(); g.fillStyle = '#17171a'; g.beginPath(); g.ellipse(206, 88, 34, 13, -0.5, 0, 7); g.fill(); g.lineCap = 'round'; for (const [y, l] of [[130, 46], [176, 62], [222, 46]]) { g.beginPath(); g.moveTo(88 - l, y); g.lineTo(82, y); g.stroke(); } },
    // Stands on its bottom edge at the point it tips over
    topple(R, T) {
      const g = new THREE.Group(), m = X.cerealBox(tree.half * 2, tree.len, 14), h = Math.atan2(T.tz[R.i], T.tx[R.i]); m.position.set(0, tree.len / 2 + CLOTH, -7); g.rotation.y = -h; g.add(m);
      boxTop = { x: T.x[R.i] + T.nx[R.i] * (R.root - R.D.side * R.len), y: T.y[R.i], z: T.z[R.i] + T.nz[R.i] * (R.root - R.D.side * R.len), nx: T.nx[R.i], nz: T.nz[R.i], tx: T.tx[R.i], tz: T.tz[R.i] }; return g;
    },
  };
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), O = new THREE.Vector3(1, 1, 1), Eu = new THREE.Euler();
  const pile = Array.from({ length: 46 }, (_, k) => ({ a: rand(-15, 15), l: rand(-1, 3) * (k % 4 ? 0.7 : 1), y: k % 5 === 0 ? 1 : 0.45, r: rand(0, 6), t: rand(-0.3, 0.3) }));
  let t = 0, blink = 3, yaw = 0, pitch = 0;

  return {
    parts: [group], models, finish: party, height: (x, z) => top.height(x, z), dress: (play) => { stage.attach(play, machines); return [new THREE.Group()]; }, flings: stage.flings, happen: stage.happen,
    stand: (x, z) => top.on(x, z, 1.5) && top.road(x, z) > 0.2 && !top.blocked(x, z, 1.2) && !(Math.abs(x - boxAt.x) < wide[0] && Math.abs(z - boxAt.z) < wide[1]),
    // Cereal bursts out of the top of the box
    landed(e, view) { for (let k = 0; k < 70; k++) view.bits.hoop.add({ x: boxTop.x + boxTop.tx * rand(-14, 14), y: boxTop.y + rand(1, 8), z: boxTop.z + boxTop.tz * rand(-14, 14), vx: boxTop.nx * rand(4, 26) + rand(-8, 8), vy: rand(3, 13), vz: boxTop.nz * rand(4, 26) + rand(-4, 4), i: e.i ?? view.hint(e), h: 0.3, sx: 1.5, sy: 1.5, sz: 1.5 }, 0xe2a24a); },
    update(dt, at0) {
      const { focus: at, fx, race, play } = at0; stage.update(dt, at0);
      t += dt; focus.copy(at); party.update(dt, { race, focus: at, fx }); const th = play.things, near = (x, z, d) => Math.abs(x - at.x) < d && Math.abs(z - at.z) < d;
      // Steam off the coffee and the teapot
      for (const [x, y, z, rate] of [[cup.x, 17, cup.z, 5], [pot.x + 27, 25, pot.z, 4]]) if (near(x, z, 110) && Math.random() < dt * rate) fx.emit('steam', x + rand(-3, 3), y, z + rand(-3, 3), 1.2, 0, 0.6);
      // Toast
      const R = th.toaster, hot = R.glow ** 4; glowMat.color.setRGB(0.05 + hot * 4.5, hot * 1.15, hot * 0.16);
      R.slices.forEach((s, k) => {
        const m = slices[k], q = rings[k], fly = s.state === 'fly'; m.visible = s.state === 'lie' || (fly && s.f > 0); q.visible = fly;
        if (fly) { m.position.set(s.x, s.y + 0.8, s.z); m.rotation.set(-1.57 * Math.max(0, s.f) + s.f * 12.566, s.h, 0); const f = Math.max(0, s.f); q.position.set(s.tx, s.ty + 0.09, s.tz); q.scale.setScalar(2.3 - f * 1.3); q.material.opacity = 0.35 + 0.6 * f * (0.6 + 0.4 * Math.sin(t * 24)); if (f > 0.02 && Math.random() < dt * 30) fx.emit('crumb', s.x, s.y, s.z, 0, -4, 0, 0.8); }
        else if (m.visible) { m.position.set(s.x, s.y + 0.85, s.z); m.rotation.set(-1.57, s.h, 0); }
      });
      // The cereal
      const down = th.tree.state === 'down'; if (down !== heap.visible) { heap.visible = down; spread = 0; }
      if (down && spread < 1) { spread = Math.min(1, spread + dt * 2.6); const e = 1 - (1 - spread) ** 3; pile.forEach((p, k) => { const l = p.l * e; heap.setMatrixAt(k, M4.compose(V.set(boxTop.x + boxTop.tx * p.a + boxTop.nx * l, boxTop.y + p.y, boxTop.z + boxTop.tz * p.a + boxTop.nz * l), Q.setFromEuler(Eu.set(p.t, p.r, 0)), O)); }); heap.instanceMatrix.needsUpdate = true; }
      // The cat follows whoever is closest, and blinks
      let who = race.player, best = 1e9; for (const c of race.cars) { const d = Math.hypot(c.x + 262, c.z - 34) - (c === race.player ? 25 : 0); if (d < best) { best = d; who = c; } }
      const dx = who.x - cat.position.x, dz = who.z - cat.position.z, go = Math.min(1, dt * 7), wy = Math.max(-0.85, Math.min(0.85, Math.atan2(-dz, dx))), wp = Math.max(-0.1, Math.min(0.42, 0.42 - Math.hypot(dx, dz) * 0.006));
      yaw += (wy - yaw) * go; pitch += (wp - pitch) * go; head.rotation.set(pitch, yaw, Math.sin(t * 0.7) * 0.05, 'YXZ'); head.position.y = Math.sin(t * 1.3) * 0.25;
      blink -= dt; const shut = blink < 0.14 ? Math.max(0.06, Math.abs(blink - 0.07) / 0.07) : 1; if (blink < 0) blink = rand(1.6, 5);
      eyes.forEach((e, k) => { e.scale.y = shut; pupils[k].position.set((wy - yaw) * 2.4 + Math.max(-0.9, Math.min(0.9, Math.atan2(-dz, dx) * 0.7)), -pitch * 1.6, 2.05); const wide = best < 45 ? 1.45 : 1; pupils[k].scale.x += (wide - pupils[k].scale.x) * go; });
      paws.forEach((p, k) => { p.rotation.x = best < 60 && k ? Math.max(0, Math.sin(t * 9)) * -0.35 : 0; }); tail.rotation.y = Math.sin(t * 1.6) * 0.16;
    },
  };
}
