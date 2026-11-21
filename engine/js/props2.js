// Extra props for the truth-and-size episode: animated fire, smoke, squirrel, fire truck, water spray.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText, emissive } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);

// flame sprite texture (soft teardrop, white-yellow core -> orange -> transparent)
const flameTex = canvasTex(128, 256, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h * .72, 4, w / 2, h * .62, w * .62); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(.25, 'rgba(255,220,90,1)'); gr.addColorStop(.6, 'rgba(255,120,20,.85)'); gr.addColorStop(1, 'rgba(220,40,0,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w * 1.05, h * .45, w * .95, h, w / 2, h); g.bezierCurveTo(w * .05, h, -w * .05, h * .45, w / 2, 0); g.fill();
});
const smokeTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(60,60,64,.75)'); gr.addColorStop(.6, 'rgba(50,50,54,.35)'); gr.addColorStop(1, 'rgba(40,40,44,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

Object.assign(PROPS, {
  // o: {w: width of the fire front, h: height, n: flame count, light: intensity, smoke: true}
  fire(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4, Hh = o.h ?? 3.2, n = o.n ?? Math.round(W * 3.5); const r = rng(o.seed || 5);
    const mat = new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, color: '#ffffff', toneMapped: false });
    const fl = [];
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(mat); const x = (r() - .5) * W, z = (r() - .5) * (o.d ?? .8); const hh = Hh * (.5 + r() * .7); s.scale.set(hh * .5, hh, 1); s.position.set(x, hh / 2, z); g.add(s); fl.push({ s, x, z, hh, ph: r() * 6, sp: 6 + r() * 6 }); }
    const sm = []; if (o.smoke !== false) { const smat = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false }); for (let i = 0; i < (o.smokeN ?? Math.round(n / 2)); i++) { const s = new THREE.Sprite(smat.clone()); g.add(s); sm.push({ s, x: (r() - .5) * W, ph: r(), sp: .25 + r() * .2 }); } }
    const L = new THREE.PointLight('#ff7a1a', o.light ?? 14, 18, 1.6); L.position.set(0, Hh * .6, 1.2); g.add(L);
    const base = mesh(new THREE.PlaneGeometry(W * 1.1, (o.d ?? .8) + 1), new THREE.MeshBasicMaterial({ color: '#ffb14d', transparent: true, opacity: .35, depthWrite: false }), false, false); base.rotation.x = -Math.PI / 2; base.position.y = .04; g.add(base);
    let grow = o.start ?? 1;
    return { obj: g, update(t, an = []) {
      for (const a of an) { const k = Math.min(1, Math.max(0, (t - a.t0) / a.dur)); if (a.n === 'ignite' && t >= a.t0) grow = k; if (a.n === 'out' && t >= a.t0) grow = 1 - k; }
      if (!an.some(a => a.n === 'ignite') && !an.some(a => a.n === 'out')) grow = o.start ?? 1;
      const gg = Math.max(.001, grow);
      for (const f of fl) { const fk = .75 + .25 * Math.sin(t * f.sp + f.ph) + .12 * Math.sin(t * f.sp * 2.3 + f.ph * 2); const hh = f.hh * fk * gg; f.s.scale.set(f.hh * .5 * (.9 + .2 * Math.sin(t * 9 + f.ph)) * gg, hh, 1); f.s.position.set(f.x + .08 * Math.sin(t * 7 + f.ph), hh / 2, f.z); }
      for (const s of sm) { const u = ((t * s.sp + s.ph) % 1); s.s.position.set(s.x + u * .8, Hh * (.6 + u * 2.2), -.3); const sc = (1.2 + u * 3) * gg; s.s.scale.set(sc, sc, 1); s.s.material.opacity = .7 * Math.sin(u * Math.PI) * gg; }
      L.intensity = (o.light ?? 14) * gg * (.8 + .2 * Math.sin(t * 23) + .1 * Math.sin(t * 37));
      base.material.opacity = .35 * gg;
    } };
  },
  smoke(o = {}) { const p = PROPS.fire({ ...o, n: 0, light: 0, smokeN: o.smokeN ?? 10 }); return p; },
  squirrel(o = {}) {
    const g = new THREE.Group(); const fur = M(o.color || '#a0622e', { roughness: 1 }), belly = M('#e8c9a0', { roughness: 1 });
    const body = rb(.9, 1.0, 1.4, .35, fur); body.position.set(0, .7, 0); body.rotation.x = -.5; g.add(body); const bel = rb(.6, .7, .3, .15, belly); bel.position.set(0, .7, .55); bel.rotation.x = -.5; g.add(bel);
    const head = new THREE.Group(); head.position.set(0, 1.45, .45); g.add(head); head.add(rb(.75, .7, .75, .3, fur)); const sn = rb(.4, .3, .3, .12, belly); sn.position.set(0, -.12, .38); head.add(sn); sph(.07, M('#1a1010'), 0, -.02, .55, head, 8);
    for (const s of [-1, 1]) { sph(.1, M('#111'), s * .2, .12, .36, head, 10); sph(.035, M('#fff'), s * .2 + .03, .16, .44, head, 6); const e = mesh(new THREE.ConeGeometry(.12, .3, 6), fur); e.position.set(s * .24, .45, 0); head.add(e); box(.16, .4, .16, fur, s * .32, .25, .45, g); }
    const tail = new THREE.Group(); tail.position.set(0, .5, -.6); g.add(tail); for (let i = 0; i < 6; i++) { const sg = sph(.42 - i * .02, fur, 0, .3 + i * .35, -.25 - Math.sin(i * .6) * .45, tail, 10); sg.scale.set(1, 1.1, 1); }
    return { obj: g, update(t) { tail.rotation.x = .12 * Math.sin(t * 5); head.rotation.y = .3 * Math.sin(t * 1.7); head.rotation.x = .1 * Math.max(0, Math.sin(t * 9)) ** 6; } };
  },
  firetruck(o = {}) {
    const c = new THREE.Group(); const red = M('#d4141c', { roughness: .35, metalness: .2 }), chrome = M('#d8dde2', { metalness: .9, roughness: .2 });
    const body = rb(9, 3.0, 3.4, .3, red); body.position.set(-1, 2.0, 0); c.add(body); const cab = rb(3.2, 3.6, 3.4, .35, red); cab.position.set(4.6, 2.3, 0); c.add(cab);
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), M('#9fd0ff', { roughness: .1, metalness: .4 })); ws.position.set(6.22, 3.3, 0); ws.rotation.y = Math.PI / 2; c.add(ws);
    box(9, .25, 3.5, M('#f4f4f4'), -1, 2.2, 0, c); box(8.6, .25, .3, chrome, -1, 3.65, 1.4, c); box(8.6, .25, .3, chrome, -1, 3.65, -1.4, c);
    const lad = new THREE.Group(); lad.position.set(-1, 3.8, 0); c.add(lad); for (const s of [-.6, .6]) box(8, .15, .15, chrome, 0, 0, s, lad); for (let i = 0; i < 12; i++) box(.1, .1, 1.2, chrome, -3.8 + i * .7, 0, 0, lad);
    const wheels = []; for (const x of [-4, -1.6, 4.4]) for (const z of [-1.65, 1.65]) { const w = cyl(.85, .85, .5, M('#1a1a1a'), x, .85, z, c, 18); w.rotation.x = Math.PI / 2; wheels.push(w); }
    const bar = new THREE.Group(); bar.position.set(4.6, 4.25, 0); c.add(bar); const bl = emissive('#ff2020', 2), bb = emissive('#2060ff', 2); box(.5, .3, 1.0, bl, 0, 0, -.6, bar); box(.5, .3, 1.0, bb, 0, 0, .6, bar);
    const sL = new THREE.PointLight('#ff2020', 20, 14, 1.5); sL.position.set(4.6, 5, 0); c.add(sL);
    const plate = textPlane(4, .8, (q, w, h) => { q.fillStyle = '#d4141c'; q.fillRect(0, 0, w, h); fitText(q, [o.text || 'अग्निशमन'], w, h, { color: '#ffffff', maxSize: 90, font: "'BS Deva', 'BS Black'" }); }); plate.position.set(-1, 2.3, 1.72); c.add(plate);
    return { obj: c, update(t) { const on = Math.sin(t * 12) > 0; bl.emissiveIntensity = on ? 3 : .2; bb.emissiveIntensity = on ? .2 : 3; sL.color.set(on ? '#ff2020' : '#2060ff'); wheels.forEach(w => w.rotation.y = 0); } };
  },
  spray(o = {}) { // water jet from a hose nozzle along +z
    const g = new THREE.Group(); const L = o.len ?? 8; const m = new THREE.MeshStandardMaterial({ color: '#cfeaff', emissive: '#9fd4ff', emissiveIntensity: .4, transparent: true, opacity: .6, depthWrite: false });
    const drops = []; const r = rng(3); for (let i = 0; i < 70; i++) { const d = sph(.08 + r() * .08, m, 0, 0, 0, g, 6); d.castShadow = false; drops.push({ d, ph: r(), sp: (r() - .5) * .5 }); }
    return { obj: g, update(t) { for (const k of drops) { const u = (t * 1.6 + k.ph) % 1; k.d.position.set(k.sp * u * 2, 4 * u - 5 * u * u, u * L); } } };
  },
  pencil(o = {}) { const g = new THREE.Group(); cyl(.12, .12, 3, M('#ffcf1f'), 0, 1.5, 0, g, 6); const tip = mesh(new THREE.ConeGeometry(.12, .4, 6), M('#e8c9a0')); tip.position.y = 3.2; g.add(tip); cyl(.13, .13, .3, M('#ff7a9a'), 0, .15, 0, g, 6); return { obj: g }; },
});
