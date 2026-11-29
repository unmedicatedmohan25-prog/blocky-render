// Follower-height episode props: pigeon, samosa, plane (flies along +x), cloud, tank (rooftop water tank), liftwall (lift doors + high button)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

Object.assign(PROPS, {
  // grey street pigeon facing +z; o.peck = peck rate, o.flap = wings flapping, o.samosa = holds a samosa in its beak
  pigeon(o = {}) {
    const g = new THREE.Group(); const gr = M(o.color || '#8a929e', { roughness: .8 }), dk = M('#5d6470'), neck = M('#4f9a8a', { roughness: .4, metalness: .2 });
    const body = rb(.9, .8, 1.3, .32, gr); body.position.y = .75; g.add(body);
    const head = new THREE.Group(); head.position.set(0, 1.35, .45); g.add(head);
    const nk = rb(.55, .45, .5, .18, neck); nk.position.set(0, -.25, -.05); head.add(nk);
    head.add(rb(.5, .5, .5, .2, gr)); box(.16, .12, .28, M('#e6c9a0'), 0, -.04, .34, head);
    for (const s of [-1, 1]) { box(.09, .11, .04, M('#ff8a1f'), s * .2, .08, .2, head); box(.05, .06, .05, M('#111'), s * .21, .08, .23, head); }
    if (o.samosa) { const sm = PROPS.samosa({}).obj; sm.scale.setScalar(.45); sm.position.set(0, -.12, .55); head.add(sm); }
    const wings = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * .45, 1.0, 0); g.add(w); const m = rb(.12, .55, 1.1, .05, dk); m.position.set(s * .05, -.15, -.05); w.add(m); wings.push([w, s]); }
    box(.5, .1, .5, dk, 0, .75, -.85, g).rotation.x = .3;
    for (const s of [-1, 1]) box(.07, .38, .07, M('#e0607a'), s * .2, .19, .1, g);
    return { obj: g, update(t) { const k = Math.max(0, Math.sin(t * (o.peck ?? 3))) ** 6; head.rotation.x = .6 * k; for (const [w, s] of wings) w.rotation.z = o.flap ? s * (.4 + .8 * Math.abs(Math.sin(t * 22))) : s * .05; if (o.flap) g.position.y = (o.hover ?? 0) + .15 * Math.sin(t * 22); } };
  },
  samosa(o = {}) {
    const g = new THREE.Group(); const s = mesh(new THREE.ConeGeometry(.55, .8, 3), M(o.color || '#e0a33c', { roughness: .7 })); s.rotation.z = Math.PI / 2; s.rotation.x = Math.PI / 6; s.scale.set(1, 1, .7); g.add(s);
    return { obj: g, hold: { pos: [0, -.1, .5], rot: [0, 0, 0] } };
  },
  // airliner, nose along +x (use yaw), wingspan ~14
  plane(o = {}) {
    const g = new THREE.Group(); const w = M(o.color || '#f4f6fa', { roughness: .4 }), bl = M(o.accent || '#1f5fd1'), gl = M('#1d2b4a', { metalness: .5, roughness: .1 });
    const f = cyl(1.1, 1.0, 16, w, 0, 0, 0, g, 18); f.rotation.z = Math.PI / 2;
    const nose = sph(1.1, w, 8, 0, 0, g, 16); nose.scale.set(1.6, 1, 1);
    box(1.4, .5, 2.0, gl, 9.0, .45, 0, g);
    const wing = box(4, .25, 14, w, -.5, -.4, 0, g); void wing; box(2.2, .2, 6, w, -7.2, .3, 0, g); box(2.4, 3.2, .25, bl, -7.4, 1.8, 0, g);
    box(15.5, .35, 2.25, bl, 0, -.15, 0, g).scale.set(1, 1, .99);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(.4, .35, .05, gl, -5 + i * 1.3, .4, s * 1.08, g);
    for (const s of [-1, 1]) { const e = cyl(.55, .55, 2.2, M('#c9ced6', { metalness: .6 }), .3, -1.0, s * 3.6, g, 14); e.rotation.z = Math.PI / 2; }
    return { obj: g, faceAxis: 'x' };
  },
  cloud(o = {}) {
    const g = new THREE.Group(); const m = M(o.color || '#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: o.glow ?? .35 }); const S = o.s ?? 1;
    const blobs = [[0, 0, 0, 3], [3.2, -.4, .5, 2.4], [-3.0, -.5, -.3, 2.3], [1.4, 1.6, 0, 2.2], [-1.4, 1.3, .6, 2.0], [5.4, -.8, 0, 1.6], [-5.2, -.9, 0, 1.5]];
    for (const [x, y, z, r] of blobs) { const s = sph(r * S, m, x * S, y * S, z * S, g, 14); s.castShadow = false; s.scale.y = .8; }
    return { obj: g, update(t) { g.position.x += 0; } };
  },
  // black Sintex rooftop tank with a tap low on the front
  tank(o = {}) {
    const g = new THREE.Group(); const m = M(o.color || '#1d1f24', { roughness: .55 });
    cyl(1.4, 1.5, 2.8, m, 0, 1.4, 0, g, 22); for (const y of [.6, 1.4, 2.2]) cyl(1.47, 1.52, .12, M('#2c2f36'), 0, y, 0, g, 22);
    const lid = cyl(.6, .6, .25, m, 0, 2.9, 0, g, 16); void lid; cyl(.12, .12, .5, M('#bfc5cc', { metalness: .8 }), 0, .45, 1.6, g, 8).rotation.x = Math.PI / 2;
    return { obj: g };
  },
  // wall with steel lift doors; call button at o.btn height (default 4.4 = out of reach for a 2-ft kid)
  liftwall(o = {}) {
    const g = new THREE.Group(); box(12, 9, .6, M(o.wall || '#e8d6b0', { roughness: .9 }), 0, 4.5, -.3, g);
    const st = M('#c9ced6', { metalness: .75, roughness: .25 }); box(2.0, 6.0, .12, st, -1.02, 3.0, .06, g); box(2.0, 6.0, .12, st, 1.02, 3.0, .06, g);
    box(4.6, .4, .3, M('#7a7f88'), 0, 6.2, .1, g); for (const s of [-1, 1]) box(.3, 6.4, .3, M('#7a7f88'), s * 2.3, 3.2, .1, g);
    const by = o.btn ?? 4.4; box(.6, 1.0, .12, M('#3a3d44', { metalness: .5 }), 3.2, by, .08, g);
    const b = cyl(.17, .17, .08, glow('#ffb020', 1.2), 3.2, by + .18, .16, g, 16); b.rotation.x = Math.PI / 2; const b2 = cyl(.17, .17, .08, glow('#ff4040', .6), 3.2, by - .2, .16, g, 16); b2.rotation.x = Math.PI / 2;
    const d = textPlane(1.6, .6, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); fitText(c, [o.floor || '7'], w, h, { color: '#ff4d4d', maxSize: 90 }); }, { emissiveI: 1.2 }); d.position.set(0, 6.9, .1); g.add(d);
    return { obj: g };
  },
  // two giant feet (soles toward +z) poking out of a wall; o.skin, o.s scale, wiggle toes
  feet(o = {}) {
    const g = new THREE.Group(); const sk = M(o.skin || '#c58c5c', { roughness: .7 }); const toes = [];
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.x = s * 1.5; g.add(f); const sole = rb(2.2, 3.0, 2.4, .5, sk); sole.position.set(0, 1.6, 0); f.add(sole);
      for (let i = 0; i < 5; i++) { const t = rb(.38, .38, .45, .14, sk); t.position.set((i - 2) * .42 * -s, 3.15 - Math.abs(i - 2) * .1, .7); f.add(t); toes.push(t); }
      box(1.5, 1.6, .05, M('#e6b48a'), 0, 1.4, 1.21, f); }
    return { obj: g, update(t) { toes.forEach((x, i) => (x.rotation.x = .3 * Math.sin(t * 6 + i))); } };
  },
  // roof patch that bursts: o.w x o.d slab of chunks (roof colours) sitting on a roof; anim 'burst' throws them up/out with gravity + dust puffs
  roofbreak(o = {}) {
    const g = new THREE.Group(); const cols = o.colors || ['#ffffff', '#f4f1e8', o.wall || '#ff7a1a', '#d9d2c2', '#9a8f7c'];
    const W = o.w ?? 5, Dp = o.d ?? 4, n = o.n ?? 26, ch = [];
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const sz = .5 + r() * .9; const m = box(sz, .3 + r() * .4, sz, M(cols[i % cols.length], { roughness: .9 }), (r() - .5) * W, .2, (r() - .5) * Dp, g);
      const a = Math.atan2(m.position.z, m.position.x) + (r() - .5) * .8; const sp = 4 + r() * 7;
      ch.push({ m, p0: m.position.clone(), v: new THREE.Vector3(Math.cos(a) * sp * .55, 7 + r() * 9, Math.sin(a) * sp * .55 + 2.5), w: new THREE.Vector3(r() * 9, r() * 9, r() * 9) });
    }
    const dm = new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 1, transparent: true, opacity: .85 }); const dust = [];
    for (let i = 0; i < 9; i++) { const d = sph(1, dm, (r() - .5) * W * .7, .4, (r() - .5) * Dp * .7, g, 10); d.castShadow = false; d.visible = false; dust.push(d); }
    return { obj: g, update(t, an = []) {
      const b = an.find(x => x.n === 'burst'); const dt = b ? t - b.t0 : -1;
      for (const c of ch) { if (dt <= 0) { c.m.position.copy(c.p0); c.m.rotation.set(0, 0, 0); c.m.visible = true; continue; }
        c.m.position.set(c.p0.x + c.v.x * dt, c.p0.y + c.v.y * dt - 12 * dt * dt, c.p0.z + c.v.z * dt); c.m.rotation.set(c.w.x * dt, c.w.y * dt, c.w.z * dt); c.m.visible = c.m.position.y > -12; }
      dust.forEach((d, i) => { if (dt <= 0) { d.visible = false; return; } const k = Math.min(1, dt / 1.2); d.visible = k < 1; d.scale.setScalar(.6 + 2.6 * k + i * .08); d.position.y = .4 + 2.5 * k; dm.opacity = .85 * (1 - k); });
    } };
  },
});
