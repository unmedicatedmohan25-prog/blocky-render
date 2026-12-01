// Dad-shadow episode props: bullet (motorbike along +x), rod (fishing rod, hold it), tapri (chai stall), kettle, glass, boat
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

Object.assign(PROPS, {
  // Royal-style bullet: long tank, round headlamp, chrome, seat for 2 (rider hip at x≈-.2, pillion x≈-1.3, seat y≈1.75)
  // city bus, front along +x (yaw 180 to face -x), big glowing headlights
  bus(o = {}) {
    const g = new THREE.Group(); const paint = M(o.color || '#e8352e', { roughness: .4 }), white = M('#f4f4f0', { roughness: .5 }), glass = M('#1d2b4a', { roughness: .1, metalness: .5 }), tyre = M('#141414', { roughness: .9 });
    const L = 9, Hh = 3.3, Wd = 2.7;
    const body = rb(L, Hh, Wd, .3, paint); body.position.y = .55 + Hh / 2; g.add(body);
    box(L - .1, .35, Wd + .02, white, 0, 1.55, 0, g);                      // stripe
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(1.05, 1.0, .04, glass, -3.4 + i * 1.25, 2.9, s * (Wd / 2 + .01), g);
    box(.06, 1.4, Wd - .4, glass, L / 2 + .01, 2.85, 0, g);                // windscreen
    box(.06, .45, Wd - .6, M('#111'), L / 2 + .02, 3.95, 0, g);            // destination board
    for (const s of [-1, 1]) { const hl = mesh(new THREE.CircleGeometry(.26, 18), glow('#fffbe0', o.lights === false ? .2 : 3.2), false, false); hl.position.set(L / 2 + .04, 1.05, s * .9); hl.rotation.y = Math.PI / 2; g.add(hl); }
    if (o.lights !== false) { const pl = new THREE.PointLight('#fff2c8', o.glow ?? 30, 26, 1.6); pl.position.set(L / 2 + 1.5, 1.2, 0); g.add(pl); }
    box(.3, .3, Wd + .1, M('#222'), L / 2 + .05, .55, 0, g);               // bumper
    const wheels = [];
    for (const x of [-2.9, 2.9]) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(x, .62, s * (Wd / 2 - .15)); g.add(w); wheels.push(w); const t = mesh(new THREE.CylinderGeometry(.62, .62, .45, 18), tyre); t.rotation.x = Math.PI / 2; w.add(t); }
    return { obj: g, faceAxis: 'x', update(t) { const sp = o.spin ?? 0; for (const w of wheels) w.rotation.z = -t * sp; } };
  },
  bullet(o = {}) {
    const g = new THREE.Group(); const body = M(o.color || '#151517', { roughness: .25, metalness: .45 });
    const chrome = M('#d8dde3', { roughness: .15, metalness: .9 }), tyre = M('#141414', { roughness: .9 }), gold = M(o.stripe || '#d4a52a', { metalness: .6, roughness: .3 });
    const wheels = [];
    for (const sx of [-1.75, 1.65]) {
      const w = new THREE.Group(); w.position.set(sx, .78, 0); g.add(w); wheels.push(w);
      const t = mesh(new THREE.TorusGeometry(.62, .2, 12, 28), tyre); w.add(t);
      const hub = cyl(.16, .16, .36, chrome, 0, 0, 0, w, 14); hub.rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) { const s = box(.04, 1.1, .04, chrome, 0, 0, 0, w); s.rotation.z = i * Math.PI / 6; }
      const fender = mesh(new THREE.TorusGeometry(.78, .09, 6, 20, Math.PI * .9), body); fender.rotation.z = Math.PI * .05; w.add(fender);
    }
    box(2.6, .22, .3, chrome, -.1, 1.0, 0, g); // frame
    box(.9, .9, .55, M('#2a2a2c', { metalness: .5, roughness: .4 }), .05, 1.05, 0, g); // engine
    for (let i = 0; i < 4; i++) box(.95, .05, .6, chrome, .05, .75 + i * .2, 0, g);
    // tank sits between the rider's knees (kept narrow so the thighs don't clip it)
    const tank = rb(1.15, .55, .56, .24, body); tank.position.set(.55, 1.9, 0); tank.rotation.z = -.1; g.add(tank);
    for (const s of [-1, 1]) { const st = box(.75, .09, .02, gold, .55, 1.93, s * .29, g); st.rotation.z = -.1; }
    // long two-up seat: world x -2.3 .. +0.27 (scale 1.35), top at world y ≈ 2.46
    const seat = rb(1.9, .2, .5, .1, M('#3a2416', { roughness: .8 })); seat.position.set(-.75, 1.72, 0); g.add(seat);
    box(.12, .12, .12, chrome, -1.75, 1.5, 0, g);
    const pipe = cyl(.11, .11, 2.4, chrome, -.7, .62, .42, g, 10); pipe.rotation.z = Math.PI / 2 + .08;
    // footpegs (rider's and pillion's feet rest here)
    for (const [x, s] of [[.25, 1], [.25, -1], [-1.1, 1], [-1.1, -1]]) cyl(.05, .05, .35, chrome, x, .95, s * .4, g, 6).rotation.x = Math.PI / 2;
    // fork from the handlebar (local 1.05, 2.65) down to the front axle (1.65, .78)
    for (const s of [-1, 1]) { const f = cyl(.06, .06, 1.97, chrome, 1.35, 1.72, s * .22, g, 8); f.rotation.z = .31; }
    const bar = cyl(.05, .05, 1.5, chrome, 1.05, 2.65, 0, g, 8); bar.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) cyl(.07, .07, .32, M('#1a1a1a'), 1.05, 2.65, s * .75, g, 8).rotation.x = Math.PI / 2;
    const lampBody = cyl(.32, .27, .3, body, 1.55, 2.2, 0, g, 18); lampBody.rotation.z = Math.PI / 2;
    const lamp = mesh(new THREE.CircleGeometry(.26, 20), glow('#fff4c8', o.lights === false ? .1 : 1.6), false, false); lamp.position.set(1.71, 2.2, 0); lamp.rotation.y = Math.PI / 2; g.add(lamp);
    const tail = box(.08, .14, .3, glow('#ff2a2a', 1.2), -2.32, 1.55, 0, g); void tail;
    g.scale.setScalar(o.scale ?? 1.35); const root = new THREE.Group(); root.add(g);
    return { obj: root, faceAxis: 'x', update(t, an) { let spin = o.spin ?? 0, c = 0, c0 = 0;
      for (const a of an || []) if (a.n === 'crash' && t >= a.t0) { c0 = a.t0; c = Math.min(1, (t - a.t0) / a.dur); }
      for (const w of wheels) w.rotation.z = -(c ? c0 * spin + (t - c0) * spin * (1 - c * .8) : t * spin);
      if (c) { const e = 1 - Math.pow(1 - c, 3); g.rotation.x = -1.42 * e; const cd = o.crashDir ?? 1; g.rotation.y = cd < 0 ? .5 * e : 0; g.position.set(2.6 * cd * e, .55 * Math.sin(Math.PI * Math.min(1, c * 1.4)) * (1 - c) + .32 * e, -.5 * e); }
      else if (spin) g.position.y = Math.abs(Math.sin(t * 9)) * .03; } };
  },
  // fishing rod, held in the hand: grip at origin, rod goes forward/up; line + bobber hang from the tip
  rod(o = {}) {
    const g = new THREE.Group(); const L = o.len ?? 5;
    const rodG = new THREE.Group(); rodG.rotation.x = o.tilt ?? .9; g.add(rodG);
    cyl(.07, .07, .7, M('#2a1a10'), 0, .1, 0, rodG, 8);
    cyl(.025, .05, L, M(o.color || '#c8a25a', { roughness: .5 }), 0, L / 2, 0, rodG, 8);
    const reel = cyl(.14, .14, .14, M('#b8bec6', { metalness: .7 }), .12, .35, 0, rodG, 12); reel.rotation.z = Math.PI / 2;
    const tip = new THREE.Object3D(); tip.position.y = L; rodG.add(tip);
    const lineM = new THREE.MeshBasicMaterial({ color: '#f2f2f2' });
    const line = mesh(new THREE.CylinderGeometry(.012, .012, 1, 4), lineM, false, false); g.add(line);
    const bob = sph(.12, M('#ff3020'), 0, 0, 0, g, 10);
    const drop = o.drop ?? 3.4;
    const tmp = new THREE.Vector3();
    return { obj: g, update(t) {
      g.updateMatrixWorld(true); tip.getWorldPosition(tmp); g.worldToLocal(tmp);
      const sway = Math.sin(t * 1.3) * .05; const end = tmp.clone().add(new THREE.Vector3(sway, -drop + Math.sin(t * 2.2) * .04, 0));
      bob.position.copy(end); const mid = tmp.clone().add(end).multiplyScalar(.5); line.position.copy(mid); line.scale.y = tmp.distanceTo(end);
    } };
  },
  // chai tapri: wooden stall with tin roof, sign, stove + kettle, glasses, a bench in front (bench seat at z +2.4, y .95)
  tapri(o = {}) {
    const g = new THREE.Group(); const wood = M('#7a4a26', { roughness: .9 }), wood2 = M('#5a341a', { roughness: .9 }), tin = M('#8f9aa6', { metalness: .5, roughness: .45 });
    box(4.6, 2.1, 2.2, wood, 0, 1.05, 0, g); // counter
    box(4.8, .14, 2.4, wood2, 0, 2.17, 0, g);
    const RU = o.roofUp || 0;
    for (const sx of [-2.2, 2.2]) for (const sz of [-1.0, 1.0]) box(.14, 4.4 + RU, .14, wood2, sx, 2.2 + RU / 2, sz, g);
    const roof = box(5.6, .1, 3.4, tin, 0, 4.45 + RU, .25, g); roof.rotation.x = .12;
    for (let i = -5; i <= 5; i++) box(.05, .12, 3.4, M('#7a8592', { metalness: .5 }), i * .5, 4.5 + RU, .25, g).rotation.x = .12;
    const sign = textPlane(3.4, .8, (c, w, h) => { c.fillStyle = o.signBg || '#e8352e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd21f'; c.lineWidth = 8; c.strokeRect(5, 5, w - 10, h - 10); fitText(c, [o.text || 'चाय'], w, h, { font: "'BS Black', 'BS Deva'", color: '#ffffff', maxSize: 120 }); }, { emissiveI: .4 });
    sign.position.set(0, o.signY ?? 3.85, 1.12); g.add(sign);
    // stove + kettle
    cyl(.45, .5, .35, M('#2a2a2a'), -1.2, 2.4, .2, g, 14);
    const fire = cyl(.35, .35, .06, glow('#ff7a1a', 1.8), -1.2, 2.6, .2, g, 14); fire.castShadow = false;
    const ket = new THREE.Group(); ket.position.set(-1.2, 2.62, .2); g.add(ket);
    const kb = mesh(new THREE.SphereGeometry(.42, 16, 10, 0, Math.PI * 2, 0, Math.PI * .62), M('#c9cfd6', { metalness: .75, roughness: .25 })); kb.position.y = .38; kb.scale.y = 1.15; ket.add(kb);
    const sp = cyl(.05, .09, .5, M('#c9cfd6', { metalness: .75 }), .45, .45, 0, ket, 8); sp.rotation.z = -1.0;
    // glasses of chai
    for (let i = 0; i < 5; i++) { const gl = cyl(.12, .1, .3, new THREE.MeshStandardMaterial({ color: '#c8742a', transparent: true, opacity: .9, roughness: .2 }), .2 + i * .32, 2.4, .55, g, 10); void gl; }
    // jars of biscuits
    for (let i = 0; i < 3; i++) { const j = cyl(.22, .22, .5, new THREE.MeshStandardMaterial({ color: ['#ffd27a', '#e8a04a', '#f6e2b0'][i], transparent: true, opacity: .85 }), 1.0 + i * .5, 2.5, -.45, g, 12); void j; }
    // steam
    const steamM = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .35, depthWrite: false });
    const puffs = [0, 1, 2].map(i => sph(.16 + i * .05, steamM.clone(), -.75, 3.4, .2, g, 8));
    // bench in front
    if (o.bench !== false) { const b = new THREE.Group(); b.position.set(o.benchX ?? 0, 0, o.benchZ ?? 2.6); g.add(b); box(3.6, .14, .7, wood, 0, .95, 0, b); for (const sx of [-1.5, 1.5]) box(.14, .95, .6, wood2, sx, .47, 0, b); }
    return { obj: g, update(t) { puffs.forEach((p, i) => { const k = ((t * .5 + i / 3) % 1); p.position.set(-.75 + k * .3, 3.1 + k * 1.4, .2); p.material.opacity = .35 * (1 - k); p.scale.setScalar(1 + k); }); } };
  },
  key(o = {}) {
    const g = new THREE.Group(); const br = M('#d8b13a', { metalness: .8, roughness: .25 });
    const ring = mesh(new THREE.TorusGeometry(.14, .035, 8, 16), M('#c9cfd6', { metalness: .9, roughness: .2 })); g.add(ring);
    const k = new THREE.Group(); k.position.y = -.14; g.add(k); const head = mesh(new THREE.CylinderGeometry(.1, .1, .05, 14), br); head.rotation.x = Math.PI / 2; head.position.y = -.08; k.add(head);
    box(.05, .32, .03, br, 0, -.32, 0, k); box(.08, .04, .03, br, .05, -.42, 0, k); box(.07, .04, .03, br, .045, -.34, 0, k);
    g.scale.setScalar(o.scale ?? 1.6);
    return { obj: g, hold: { pos: [0, -.1, .45], rot: [0, 0, 0] }, update(t) { k.rotation.z = Math.sin(t * 3) * .15; } };
  },
  boat(o = {}) {
    const g = new THREE.Group(); const wm = M(o.color || '#2f6fe0', { roughness: .7 }), in_ = M('#8a5a2e', { roughness: .9 });
    box(6, .9, 2.2, wm, 0, .2, 0, g); box(5.4, .2, 1.8, in_, 0, .62, 0, g);
    for (const s of [-1, 1]) { const tip = box(1.2, .9, 1.4, wm, s * 3.4, .35, 0, g); tip.rotation.z = s * .35; }
    box(.25, .2, 2.0, M('#e8352e'), -1, .72, 0, g); box(.25, .2, 2.0, M('#ffd21f'), 1, .72, 0, g);
    return { obj: g, faceAxis: 'x', update(t) { g.rotation.z = Math.sin(t * 1.1 + (o.ph || 0)) * .03; g.position.y = Math.sin(t * 1.4 + (o.ph || 0)) * .05; } };
  },
});
