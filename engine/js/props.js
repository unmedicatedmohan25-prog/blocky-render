// Props: hand-held items, animals and scene objects. makeProp(type, opts) -> { obj, update?(t) }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, mesh, box, cyl, sph, textPlane, fitText, emissive, canvasTex, clamp, lerp, E, deg, rng } from './util.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const rb = (w, h, d, r, mat) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);

export const PROPS = {
  // A living house (story character). Timeline via the prop's "anim" list: [{ "do": "breathe|calm|stand|kneel|rise|lean|unlean|open|shut|sleep|wake|sad|happy|glow|dim|droplock|puff|wink", "at": <time ref>, "dur": s }]
  // Options: color, roof, doorColor, open, standing, lock, glow, sleep, sad, old (cracks + faded paint)
  livehouse(o = {}) {
    const root = new THREE.Group(); const W = 9, H = 8, D = 6;
    const wallC = o.color || (o.old ? '#9a8f7c' : '#e86a92');
    const body = new THREE.Group(); root.add(body);
    const wm = M(wallC, { roughness: .95 });
    box(W, H, D, wm, 0, H / 2, 0, body);
    box(W + .3, .55, D + .3, M(o.roof || '#f4f1e8', { roughness: .9 }), 0, H + .27, 0, body);
    if (o.old) { const cm = M('#4a3f33'); for (const [x, y, r] of [[-3.2, 2.2, .6], [3.4, 6.9, -.4], [-1.0, 7.3, .2], [3.6, 1.6, 1.1]]) { const c = box(1.4, .08, .04, cm, x, y, D / 2 + .02, body); c.rotation.z = r; } }
    // chimney + smoke
    const chim = new THREE.Group(); chim.position.set(2.8, H, -.8); body.add(chim);
    box(1.1, 2.2, 1.1, M('#7a4a36'), 0, 1.1, 0, chim); box(1.4, .3, 1.4, M('#5a3a2a'), 0, 2.3, 0, chim);
    const smokeM = new THREE.MeshStandardMaterial({ color: '#d9d9d9', transparent: true, opacity: 0, roughness: 1 });
    const puffs = [0, 1, 2].map(i => { const s = sph(.5 + i * .15, smokeM.clone(), 0, 2.6, 0, chim, 10); s.castShadow = false; return s; });
    // eyes (windows) + lids
    const eyes = []; const glowM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffd84a', emissiveIntensity: 0, roughness: .4 });
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * 2.3, 5.5, D / 2 + .02); body.add(e);
      box(2.3, 2.3, .12, M('#f4f1e8'), 0, 0, -.02, e);                     // frame
      const white = mesh(new THREE.PlaneGeometry(1.9, 1.9), glowM); white.position.z = .05; e.add(white);
      const pupil = mesh(new THREE.PlaneGeometry(.75, .9), M('#141414')); pupil.position.set(-sx * .12, -.15, .07); e.add(pupil);
      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0, .1); e.add(lidPivot);
      const lid = box(2.1, 2.0, .1, wm, 0, 2.0, 0, lidPivot);
      eyes.push({ e, lid, lidPivot, sx, pupil });
    }
    // door = mouth: dark cavity + teeth behind a jaw-hinged door
    const doorW = 2.6, doorH = 4.0;
    for (const sx of [-1, 1]) box(.25, doorH + .2, .2, M('#f4f1e8'), sx * (doorW / 2 + .12), doorH / 2, D / 2 + .1, body); box(doorW + .5, .25, .2, M('#f4f1e8'), 0, doorH + .12, D / 2 + .1, body);
    box(doorW, doorH, .3, M('#3a0d12', { roughness: 1 }), 0, doorH / 2, D / 2 - .2, body);
    box(doorW * .7, .45, .12, M('#c2185b'), 0, .3, D / 2 - .02, body);       // tongue
    for (let i = 0; i < 5; i++) { const x = -doorW / 2 + .3 + i * (doorW - .6) / 4; const tt = mesh(new THREE.ConeGeometry(.2, .55, 4), M('#ffffff')); tt.position.set(x, doorH - .3, D / 2 - .02); tt.rotation.x = Math.PI; tt.scale.z = .3; body.add(tt); const tb = mesh(new THREE.ConeGeometry(.17, .45, 4), M('#ffffff')); tb.position.set(x + .15, .65, D / 2 - .02); tb.scale.z = .3; body.add(tb); }
    const jaw = new THREE.Group(); jaw.position.set(0, doorH, D / 2 + .16); body.add(jaw);
    box(doorW, doorH, .16, M(o.doorColor || '#1f5fa8', { roughness: .6 }), 0, -doorH / 2, 0, jaw);
    box(.06, doorH - .3, .05, M('#000000', { transparent: true, opacity: .35 }), 0, -doorH / 2, .1, jaw);
    let lock = null; if (o.lock) { lock = new THREE.Group(); lock.position.set(0, -doorH + 2.3, .25); jaw.add(lock); box(.6, .72, .26, M('#d4a017', { metalness: .7, roughness: .3 }), 0, 0, 0, lock); const shk = mesh(new THREE.TorusGeometry(.2, .06, 8, 16, Math.PI), M('#bfc5cc', { metalness: .8, roughness: .25 })); shk.position.y = .36; lock.add(shk); }
    const lockFloor = new THREE.Group(); root.add(lockFloor);
    // legs
    const legs = [-2.6, 2.6].map(x => { const g = new THREE.Group(); g.position.set(x, 0, 0); root.add(g); box(1.7, 1, 1.9, M('#6b5a48', { roughness: .9 }), 0, -.5, 0, g); g.scale.y = .001; return g; });
    const A0 = { open: o.open ? 1 : 0, stand: o.standing ? 1 : 0, kneel: 0, lean: 0, lid: o.sleep ? 1 : 0, sad: o.sad ? 1 : 0, glow: o.glow ? 1 : 0, lockfall: 0, breathe: o.breathe ? 1 : 0, smoke: 0 };
    const MAP = { open: ['open', 1], shut: ['open', 0], stand: ['stand', 1], kneel: ['kneel', 1], rise: ['kneel', 0], lean: ['lean', 1], unlean: ['lean', 0], sleep: ['lid', 1], wake: ['lid', 0], sad: ['sad', 1], happy: ['sad', 0], glow: ['glow', 1], dim: ['glow', 0], droplock: ['lockfall', 1], breathe: ['breathe', 1], calm: ['breathe', 0], puff: ['smoke', 1] };
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const state = (t, an) => {
      const s = { ...A0 }; let wink = 0, puffT0 = null;
      for (const a of an || []) {
        if (a.n === 'wink') { if (t >= a.t0 && t <= a.t0 + a.dur) wink = Math.sin(Math.PI * (t - a.t0) / a.dur); continue; }
        if (a.n === 'puff' && t >= a.t0) puffT0 = a.t0;
        const m = MAP[a.n]; if (!m || t < a.t0) continue; const k = a.dur > 0 ? Math.min(1, (t - a.t0) / a.dur) : 1;
        const from = s[m[0]]; s[m[0]] = from + (m[1] - from) * (a.n === 'shut' ? 1 - Math.pow(1 - k, 4) : ease(k));
      }
      s.wink = wink; s.puffT0 = puffT0; return s;
    };
    const update = (t, an) => {
      const s = state(t, an);
      const L = 3.4 * s.stand * (1 - .8 * s.kneel); for (const g of legs) g.scale.y = Math.max(.001, L);
      body.position.y = L; body.rotation.x = .3 * s.lean + .14 * s.kneel;
      const br = s.breathe * Math.sin(t * 2 * Math.PI / 1.3); body.scale.set(1 + .045 * br, 1 - .03 * br, 1 + .045 * br);
      jaw.rotation.x = -1.25 * s.open;
      glowM.emissiveIntensity = 1.6 * s.glow; for (const E of eyes) { const lidK = Math.min(1, Math.max(s.lid, .42 * s.sad, E.sx > 0 ? s.wink : 0)); E.lid.position.y = 2.0 - 1.95 * lidK; E.lidPivot.rotation.z = E.sx * .32 * s.sad; E.pupil.position.y = -.15 - .25 * s.sad; }
      if (lock) { const k = s.lockfall; if (k > 0) { if (lock.parent !== lockFloor) { lockFloor.add(lock); } const y0 = 2.3 + L, kb = Math.min(1, k); const bounce = kb < 1 ? Math.abs(Math.sin(kb * Math.PI * 2.2)) * (1 - kb) * .9 : 0; lock.position.set(.4 * kb, Math.max(.36, y0 * (1 - kb * kb)) + bounce, D / 2 + .5 + .8 * kb); lock.rotation.set(0, 0, 1.5 * kb); } }
      puffs.forEach((p, i) => { if (s.puffT0 == null) { p.material.opacity = 0; return; } const ph = ((t - s.puffT0) * .9 + i / 3) % 1; p.position.set(.3 * Math.sin(ph * 6 + i), 2.6 + ph * 3.2, 0); p.scale.setScalar(.6 + ph * 1.3); p.material.opacity = .75 * (1 - ph); });
    };
    update(0, []);
    return { obj: root, update };
  },
  padlock(o = {}) { const g = new THREE.Group(); box(1.0, 1.2, .45, M(o.color || '#d4a017', { metalness: .7, roughness: .3 }), 0, .6, 0, g); const sh = mesh(new THREE.TorusGeometry(.34, .1, 10, 20, Math.PI), M('#bfc5cc', { metalness: .85, roughness: .2 })); sh.position.y = 1.2; g.add(sh); box(.14, .32, .06, M('#3a2a0a'), 0, .5, .24, g); return { obj: g, hold: { pos: [0, -.2, .5], rot: [0, 0, 0] } }; },
  charpai(o = {}) { const g = new THREE.Group(); const wm = M('#8a5a2e', { roughness: .8 }); box(3.0, .08, 6.0, M('#d9b77a', { roughness: 1 }), 0, 1.3, 0, g); for (const s of [-1.55, 1.55]) box(.22, .26, 6.4, wm, s, 1.3, 0, g); for (const s of [-3.1, 3.1]) box(3.3, .26, .22, wm, 0, 1.3, s, g); for (const sx of [-1.55, 1.55]) for (const sz of [-3.1, 3.1]) cyl(.17, .13, 1.3, wm, sx, .65, sz, g, 8); if (o.color) box(2.9, .14, 3.6, M(o.color, { roughness: 1 }), 0, 1.42, 1.0, g); return { obj: g }; },
  diya() { const g = new THREE.Group(); const b = sph(.32, M('#b5523b', { roughness: .8 }), 0, .1, 0, g, 12); b.scale.y = .45; const fl = sph(.12, emissive('#ffb020', 4), 0, .36, 0, g, 8); fl.scale.y = 1.8; fl.castShadow = false; return { obj: g, update(t) { fl.scale.y = 1.6 + .3 * Math.sin(t * 17); } }; },
  chappal(o = {}) { const g = new THREE.Group(); for (const s of [-.3, .3]) { box(.42, .08, 1.0, M(o.color || '#3a6fd8'), s, .04, 0, g); box(.3, .1, .08, M('#f4f4f4'), s, .12, .15, g); } return { obj: g }; },
  bulb() { const g = new THREE.Group(); const gl = sph(.55, new THREE.MeshStandardMaterial({ color: '#fff3a0', emissive: '#ffd21f', emissiveIntensity: 2.4, roughness: .2 }), 0, .55, 0, g, 24); gl.scale.y = 1.08; gl.castShadow = false; cyl(.26, .32, .3, new THREE.MeshStandardMaterial({ color: '#fff3a0', emissive: '#ffd21f', emissiveIntensity: 1.5 }), 0, .02, 0, g, 16); for (let i = 0; i < 3; i++) cyl(.27, .27, .1, M('#9a9a9a', { metalness: .8, roughness: .3 }), 0, -.18 - i * .12, 0, g, 16); sph(.12, M('#555'), 0, -.52, 0, g, 10); return { obj: g }; },
  phone(o = {}) { const g = new THREE.Group(); box(.5, .9, .08, M('#111', { roughness: .3 }), 0, 0, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(.42, .8), emissive(o.color || '#4a8cff', 1.2)); s.position.z = .045; g.add(s); return { obj: g, hold: { pos: [0, -.1, .55], rot: [-1.3, 0, 0] } }; },
  book(o = {}) { const g = new THREE.Group(); box(.9, 1.2, .25, M(o.color || '#c0392b'), 0, 0, 0, g); box(.8, 1.12, .27, M('#f4f1e8'), .06, 0, 0, g); return { obj: g, hold: { pos: [0, 0, .6], rot: [-1.2, 0, 0] } }; },
  paper(o = {}) { const p = textPlane(.9, 1.2, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = o.color || '#e02525'; fitText(c, [o.text || 'TEST'], w, h * .4, { color: o.color || '#e02525', maxSize: 60 }); c.fillStyle = '#999'; for (let i = 0; i < 6; i++) c.fillRect(16, h * .42 + i * 22, w - 32, 6); }); const g = new THREE.Group(); g.add(p); p.material.side = THREE.DoubleSide; return { obj: g, hold: { pos: [0, 0, .55], rot: [-1.0, 0, 0] } }; },
  cup(o = {}) { const g = new THREE.Group(); cyl(.25, .2, .5, M(o.color || '#ffffff'), 0, 0, 0, g, 16); const h = mesh(new THREE.TorusGeometry(.14, .04, 8, 16), M(o.color || '#ffffff')); h.position.x = .28; g.add(h); return { obj: g, hold: { pos: [0, 0, .35], rot: [0, 0, 0] } }; },
  pizza() { const g = new THREE.Group(); const s = mesh(new THREE.CylinderGeometry(.9, .9, .08, 3, 1, false, 0, Math.PI / 3 * 1.0), M('#f2b53c')); g.add(s); for (let i = 0; i < 3; i++) sph(.09, M('#c0392b'), .25 + i * .15, .06, .15 + (i % 2) * .15, g, 8); return { obj: g, hold: { pos: [0, 0, .5], rot: [-1.4, 0, 0] } }; },
  trophy() { const g = new THREE.Group(); const gold = M('#f2c230', { metalness: .8, roughness: .25 }); cyl(.5, .25, .7, gold, 0, .9, 0, g, 20); cyl(.08, .08, .5, gold, 0, .35, 0, g, 8); box(.7, .2, .7, M('#3a2a1a'), 0, .05, 0, g); for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.2, .05, 8, 16), gold); h.position.set(s * .55, .95, 0); h.rotation.y = Math.PI / 2; g.add(h); } return { obj: g, hold: { pos: [0, 0, .5], rot: [-1.57, 0, 0] } }; },
  money() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) box(1.0, .12, .5, M('#5cb85c'), 0, i * .13, 0, g); box(.2, .53, .52, M('#f4f1e8'), 0, .2, 0, g); return { obj: g, hold: { pos: [0, 0, .45], rot: [-1.4, 0, 0] } }; },
  gavel() { const g = new THREE.Group(); const h = cyl(.06, .06, 1.1, M('#5a3216'), 0, 0, .45, g, 8); h.rotation.x = Math.PI / 2; const hd = cyl(.2, .2, .7, M('#6e3d1a'), 0, 0, 1.0, g, 14); hd.rotation.z = Math.PI / 2; return { obj: g, hold: { pos: [0, .15, 0], rot: [0, 0, 0] } }; },
  mic() { const g = new THREE.Group(); cyl(.07, .05, .7, M('#222'), 0, 0, 0, g, 10); sph(.16, M('#999', { metalness: .8, roughness: .3 }), 0, .4, 0, g, 12); return { obj: g, hold: { pos: [0, 0, .3], rot: [-1.0, 0, 0] } }; },
  balloon(o = {}) { const g = new THREE.Group(); sph(.7, M(o.color || '#e8352e', { roughness: .2 }), 0, 3.2, 0, g, 18).scale.y = 1.2; cyl(.01, .01, 2.6, M('#eee'), 0, 1.4, 0, g, 4); return { obj: g, hold: { pos: [0, 0, 0], rot: [0, 0, 0] }, update(t) { g.rotation.z = .08 * Math.sin(t * 2); } }; },
  cake() { const g = new THREE.Group(); cyl(1.2, 1.2, .9, M('#f7c4d4'), 0, .45, 0, g, 28); cyl(1.22, 1.22, .18, M('#ffffff'), 0, .85, 0, g, 28); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cyl(.05, .05, .4, M('#4a8cff'), Math.cos(a) * .7, 1.1, Math.sin(a) * .7, g, 6); sph(.07, emissive('#ffb020', 3), Math.cos(a) * .7, 1.36, Math.sin(a) * .7, g, 6); } return { obj: g }; },
  alarm() { const g = new THREE.Group(); box(.8, .55, .4, M('#e8352e', { roughness: .3 }), 0, .28, 0, g); const d = textPlane(.6, .3, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); fitText(c, ['7:00'], w, h, { color: '#ff4d4d', maxSize: 90 }); }, { emissiveI: 1.2 }); d.position.set(0, .28, .21); g.add(d); return { obj: g, update(t) { g.rotation.z = .06 * Math.sin(t * 60); } }; },
  laptop() { const g = new THREE.Group(); box(1.6, .08, 1.1, M('#bfc5cc', { metalness: .5 }), 0, 0, 0, g); const lid = new THREE.Group(); lid.position.set(0, .04, -.55); lid.rotation.x = -1.8; g.add(lid); box(1.6, 1.1, .06, M('#bfc5cc', { metalness: .5 }), 0, .55, 0, lid); const s = new THREE.Mesh(new THREE.PlaneGeometry(1.45, .95), emissive('#4a8cff', 1)); s.position.set(0, .55, .04); lid.add(s); return { obj: g }; },
  sign(o = {}) { const g = new THREE.Group(); cyl(.1, .1, 3, M('#6b4425'), 0, 1.5, 0, g, 8); const p = textPlane(3.2, 1.6, (c, w, h) => { c.fillStyle = o.bg || '#fbf6ea'; c.fillRect(0, 0, w, h); c.strokeStyle = o.border || '#e1262c'; c.lineWidth = 18; c.strokeRect(9, 9, w - 18, h - 18); fitText(c, String(o.text || 'SIGN').split('\n'), w, h, { font: "'BS Black', 'BS Deva'", color: o.color || '#e1262c', maxSize: 120 }); }); p.position.y = 3.4; g.add(p); const b = p.clone(); b.rotation.y = Math.PI; b.position.z = -.02; g.add(b); return { obj: g }; },
  box(o = {}) { const g = new THREE.Group(); const b = rb(1.4, 1.2, 1.2, .08, M(o.color || '#c8a06a')); b.position.y = .6; g.add(b); box(1.42, .12, .3, M('#a07a40'), 0, 1.2, 0, g); return { obj: g }; },
  ball(o = {}) { const g = new THREE.Group(); sph(.5, M(o.color || '#f28c1c', { roughness: .5 }), 0, .5, 0, g, 18); return { obj: g }; },
  car(o = {}) { const c = new THREE.Group(); const bm = M(o.color || '#e8352e', { roughness: .3, metalness: .2 }); const body = rb(5, 1.3, 2.4, .3, bm); body.position.y = 1.15; c.add(body); const top = rb(2.8, 1.0, 2.2, .3, M('#9fd0ff', { roughness: .1, metalness: .3 })); top.position.set(-.3, 2.2, 0); c.add(top); const wheels = []; for (const sx of [-1.6, 1.6]) for (const sz of [-1.15, 1.15]) { const w = cyl(.55, .55, .4, M('#1c1c1c'), sx, .55, sz, c, 16); w.rotation.x = Math.PI / 2; wheels.push(w); } for (const sz of [-.8, .8]) sph(.18, emissive('#fff6c8', 1.5), 2.5, 1.3, sz, c, 8); return { obj: c, update(t) { wheels.forEach(w => (w.rotation.y = t * 8)); }, faceAxis: 'x' }; },
  chicken(o = {}) { const g = new THREE.Group(); const wm = M(o.color || '#ffffff'); const body = rb(1.0, .9, 1.3, .3, wm); body.position.y = 1.0; g.add(body); const head = new THREE.Group(); head.position.set(0, 1.65, .5); g.add(head); head.add(rb(.6, .7, .6, .2, wm)); const beak = box(.25, .18, .3, M('#f2a01c'), 0, 0, .4, head); void beak; box(.12, .3, .45, M('#e8352e'), 0, .45, 0, head); box(.15, .25, .1, M('#e8352e'), 0, -.25, .32, head); for (const s of [-1, 1]) { box(.08, .12, .05, M('#111'), s * .22, .1, .3, head); box(.08, .7, .08, M('#f2a01c'), s * .25, .35, 0, g); } const tail = box(.7, .6, .2, wm, 0, 1.3, -.65, g); tail.rotation.x = -.5; return { obj: g, update(t) { const k = Math.max(0, Math.sin(t * 4)) ** 8; head.rotation.x = .9 * k; head.position.z = .5 + .2 * k; } }; },
  rooster(o = {}) { const p = PROPS.chicken({ color: o.color || '#8a3a1e' }); return p; },
  dog(o = {}) { const g = new THREE.Group(); const c = M(o.color || '#c8894a'); const body = rb(1.0, .9, 2.0, .3, c); body.position.y = 1.1; g.add(body); const head = new THREE.Group(); head.position.set(0, 1.8, 1.1); g.add(head); head.add(rb(.9, .8, .8, .25, c)); box(.5, .35, .4, M('#e8c49a'), 0, -.15, .5, head); sph(.1, M('#111'), 0, 0, .72, head, 8); for (const s of [-1, 1]) { const e = rb(.22, .55, .3, .08, M('#8a5a2b')); e.position.set(s * .48, .1, -.05); e.rotation.z = s * .3; head.add(e); box(.1, .12, .05, M('#111'), s * .2, .15, .41, head); } const legs = []; for (const sx of [-.32, .32]) for (const sz of [-.7, .7]) { const l = box(.28, .8, .28, c, sx, .4, sz, g); legs.push(l); } const tail = box(.15, .15, .7, c, 0, 1.45, -1.2, g); tail.rotation.x = .6; return { obj: g, update(t) { tail.rotation.y = .6 * Math.sin(t * 14); head.rotation.z = .05 * Math.sin(t * 3); } }; },
  cat(o = {}) { const g = new THREE.Group(); const c = M(o.color || '#f28c1c'); const body = rb(.8, .7, 1.6, .25, c); body.position.y = .8; g.add(body); const head = new THREE.Group(); head.position.set(0, 1.3, .85); g.add(head); head.add(rb(.75, .65, .6, .2, c)); for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.16, .32, 4), c); e.position.set(s * .25, .42, 0); head.add(e); box(.1, .14, .05, M('#2a8a2a'), s * .16, .05, .31, head); } for (const sx of [-.25, .25]) for (const sz of [-.55, .55]) box(.2, .5, .2, c, sx, .25, sz, g); const tail = box(.12, .12, .9, c, 0, 1.2, -1.0, g); tail.rotation.x = -.8; return { obj: g, update(t) { tail.rotation.z = .4 * Math.sin(t * 3); } }; },
  tv(o = {}) { const g = new THREE.Group(); box(3, 1.9, .2, M('#111'), 0, 0, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.7), emissive(o.color || '#3a6fd8', 1)); s.position.z = .11; g.add(s); return { obj: g }; },
  table(o = {}) { const g = new THREE.Group(); box(3.2, .2, 2, M(o.color || '#a0623a'), 0, 2.6, 0, g); for (const sx of [-1.4, 1.4]) for (const sz of [-.8, .8]) box(.16, 2.6, .16, M('#5a3a24'), sx, 1.3, sz, g); return { obj: g }; },
  chair(o = {}) { const g = new THREE.Group(); const wm = M(o.color || '#a0623a'); box(1.8, .16, 1.5, wm, 0, 1.3, 0, g); box(1.8, 1.6, .14, wm, 0, 2.3, -.75, g); for (const sx of [-.8, .8]) for (const sz of [-.65, .65]) box(.1, 1.3, .1, M('#3a3d44'), sx, .65, sz, g); return { obj: g }; },
  podium() { const l = new THREE.Group(); const wm = M('#a0623a'); box(2.6, 2.8, 1.1, wm, 0, 1.4, 0, l); const tp = box(2.9, .18, 1.5, wm, 0, 2.9, -.1, l); tp.rotation.x = -.18; return { obj: l }; },
  bed(o = {}) { const g = new THREE.Group(); box(3.6, 1.2, 6.6, M('#a0623a'), 0, .6, 0, g); box(3.4, .5, 6.2, M('#ffffff'), 0, 1.45, 0, g); const bl = rb(3.6, .3, 4.0, .12, M(o.color || '#3a5fd8')); bl.position.set(0, 1.78, 1.0); g.add(bl); return { obj: g }; },
  tree(o = {}) { const g = new THREE.Group(); cyl(.3, .4, 2.4, M('#6b4425'), 0, 1.2, 0, g, 8); for (let i = 0; i < 4; i++) sph(1.4, M(o.color || '#3f9e3a', { flatShading: true }), (i % 2 - .5) * 1.2, 3.6 + (i >> 1) * .9, (i % 3 - 1) * .6, g, 8); return { obj: g }; },
  rock() { const g = new THREE.Group(); const s = sph(1, M('#8d9097', { flatShading: true }), 0, .5, 0, g, 6); s.scale.set(1.2, .7, 1); return { obj: g }; },
  sword() { const g = new THREE.Group(); box(.12, 2.0, .04, M('#d9dde2', { metalness: .9, roughness: .2 }), 0, 1.2, 0, g); box(.6, .1, .12, M('#f2c230', { metalness: .7 }), 0, .2, 0, g); cyl(.06, .06, .4, M('#5a3216'), 0, 0, 0, g, 8); return { obj: g, hold: { pos: [0, -.1, .2], rot: [-1.57, 0, 0] } }; },
  // Giant grey robot (Rang Ka Malik), ~19.5 tall, faces +z. Anims ("anim" list, each {do, at, dur, ...params}):
  // wake (head screen + chest core light up blue) | red (screen turns red) | off | walk (legs swing for dur) |
  // raise (brush arm up) | paint (one big stroke: up then down) | lower | look {pitch, yaw} (head) | turn {yaw} (upper body) |
  // ink (brush bristles go black) | dot (black dot pops onto the right big toe) | sponge (left arm forward holding a sponge) | kneel
  robot(o = {}) {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
    const gm = M(o.color || '#a3a9b1', { roughness: .45, metalness: .35 }), dk = M('#4a4f57', { roughness: .5, metalness: .4 }), jm = M('#6d737b', { roughness: .4, metalness: .5 });
    // legs (pivot at hip y=8)
    const legs = [];
    for (const sx of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(sx * 2.2, 8, 0); body.add(p);
      box(2.2, 3.6, 2.2, gm, 0, -1.9, 0, p); sph(1.25, jm, 0, -4.1, 0, p, 14); box(2.0, 3.4, 2.0, gm, 0, -6.0, 0, p);
      const foot = rb(3.0, 1.4, 4.4, .25, gm); foot.position.set(0, -7.3, .7); p.add(foot);
      for (let i = 0; i < 3; i++) { const toe = rb(.86, .8, .7, .15, dk); toe.position.set(-.95 + i * .95, -7.6, 3.1); p.add(toe); }
      legs.push(p);
    }
    // black dot on the right foot's big toe (robot's right = -x)
    const dotM = new THREE.MeshStandardMaterial({ color: '#0b0b0b', roughness: .2 });
    const dot = new THREE.Group(); dot.position.set(-2.2 + .95, -7.6 + 8, 3.47); dot.userData.noGrey = true; dot.scale.setScalar(.001); body.add(dot);
    dot.add(mesh(new THREE.CircleGeometry(.4, 24), dotM, false, false)); const dr = mesh(new THREE.RingGeometry(.4, .5, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .8 }), false, false); dr.position.z = -.005; dot.add(dr);
    // pelvis + upper body (pivot at waist)
    box(6.2, 1.6, 3.2, dk, 0, 8.4, 0, body);
    const up = new THREE.Group(); up.position.y = 9.2; body.add(up);
    const tor = rb(8, 6.8, 4.6, .5, gm); tor.position.y = 3.4; up.add(tor);
    box(5.8, .5, 4.7, dk, 0, .4, 0, up);
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(1.2, .22, .1, dk, sx * 2.6, 4.6 - i * .5, 2.32, up);   // vents
    const coreM = new THREE.MeshStandardMaterial({ color: '#203040', emissive: '#4fd3ff', emissiveIntensity: 0, roughness: .3 });
    const core = mesh(new THREE.CircleGeometry(1.1, 28), coreM, false, false); core.position.set(0, 3.0, 2.32); core.userData.noGrey = true; up.add(core);
    const ring = mesh(new THREE.TorusGeometry(1.2, .14, 8, 28), jm); ring.position.set(0, 3.0, 2.32); up.add(ring);
    // head
    const neck = new THREE.Group(); neck.position.y = 6.8; up.add(neck); cyl(.8, 1, .8, jm, 0, .4, 0, neck, 14);
    const head = new THREE.Group(); head.position.y = .8; neck.add(head);
    const hb = rb(4.4, 3.2, 3.6, .4, gm); hb.position.y = 1.6; head.add(hb);
    const face = (col, mood) => canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#0c0f14'; c.fillRect(0, 0, w, h); if (!col) return; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 18;
      if (mood === 'red') { for (const s of [-1, 1]) { c.save(); c.translate(w / 2 + s * 58, 60); c.rotate(s * .35); c.fillRect(-30, -12, 60, 24); c.restore(); } c.fillRect(w / 2 - 50, 112, 100, 12); }
      else { for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + s * 58, 62, 22, 30, 0, 0, 7); c.fill(); } c.beginPath(); c.lineWidth = 12; c.strokeStyle = col; c.arc(w / 2, 78, 52, .2 * Math.PI, .8 * Math.PI); c.stroke(); } });
    const FT = { off: face(null), blue: face('#5ad8ff'), red: face('#ff2e2e', 'red') };
    const scrM = new THREE.MeshStandardMaterial({ map: FT.off, emissive: '#ffffff', emissiveMap: FT.off, emissiveIntensity: 0, roughness: .3 });
    const scr = mesh(new THREE.PlaneGeometry(3.6, 2.25), scrM, false, false); scr.position.set(0, 1.6, 1.82); scr.userData.noGrey = true; head.add(scr);
    cyl(.08, .08, 1.4, jm, 1.4, 3.7, 0, head, 6); const ant = sph(.25, coreM, 1.4, 4.45, 0, head, 10); ant.userData.noGrey = true;
    for (const sx of [-1, 1]) { const e = cyl(.55, .55, .3, jm, sx * 2.3, 1.6, 0, head, 14); e.rotation.z = Math.PI / 2; }
    // arms (pivot at shoulder)
    const mkArm = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 5.0, 5.9, 0); p.rotation.order = 'XZY'; up.add(p);
      sph(1.45, jm, 0, 0, 0, p, 16); box(2.6, .5, 2.8, dk, 0, 1.25, 0, p);   // shoulder pad (Bunty sits on the left one: world ≈ robot.x + 5, y ≈ 16.6)
      box(1.7, 3.4, 1.7, gm, 0, -2.4, 0, p); sph(.95, jm, 0, -4.3, 0, p, 12); box(1.6, 3.0, 1.6, gm, 0, -6.0, 0, p);
      const hand = new THREE.Group(); hand.position.set(0, -8.0, 0); p.add(hand); box(2.1, 1.6, 2.1, dk, 0, 0, 0, hand);
      return { p, hand };
    };
    const aR = mkArm(-1), aL = mkArm(1);
    // giant brush in the right hand, bristles pointing down/forward
    const brush = new THREE.Group(); brush.position.set(0, -.4, .2); brush.rotation.x = Math.PI * .5; aR.hand.add(brush);
    cyl(.28, .28, 5.0, M('#8a5a2e'), 0, 1.4, 0, brush, 10);
    box(1.6, .8, 1.6, M('#bfc5cc', { metalness: .7 }), 0, 4.0, 0, brush);
    const brM = new THREE.MeshStandardMaterial({ color: o.brush || '#e8e2d0', roughness: .9 });
    const bristles = rb(2.4, 2.0, 1.4, .3, brM); bristles.position.set(0, 5.3, 0); bristles.userData.noGrey = true; brush.add(bristles);
    // sponge in the left hand (hidden until "sponge")
    const sp = new THREE.Group(); sp.position.set(0, -1.4, 0); sp.userData.noGrey = true; aL.hand.add(sp); sp.visible = false;
    sp.add(rb(2.4, 1.2, 1.6, .3, M('#ffd21f', { roughness: .95 })));
    box(2.42, .35, 1.62, M('#2a8a4a'), 0, .55, 0, sp);
    const bc = new THREE.Color(), BLK = new THREE.Color('#121212'), BR0 = new THREE.Color(o.brush || '#e8e2d0');
    return { obj: root, update(t, an = []) {
      let screen = 'off', glow = 0, swing = 0, bob = 0, armR = 0, armL = 0, pitch = 0, yaw = 0, tyaw = 0, ink = 0, dotK = 0, spg = 0, kneel = 0;
      for (const a of an) { if (t < a.t0) continue; const u = clamp((t - a.t0) / Math.max(a.dur, .001)), k = E.inout(u), P = a.p || {};
        switch (a.n) {
          case 'wake': screen = 'blue'; glow = k; break;
          case 'red': screen = 'red'; glow = 1; break;
          case 'off': glow = 1 - k; break;
          case 'walk': if (u < 1) { const ph = (t - a.t0) * (P.rate || 1.1) * Math.PI * 2, fade = Math.min(1, (t - a.t0) / .25, (a.t0 + a.dur - t) / .25); swing = .32 * Math.sin(ph) * fade; bob = .35 * Math.abs(Math.cos(ph)) * fade; } break;
          case 'raise': armR = lerp(armR, -1.5, k); break;
          case 'lower': armR = lerp(armR, 0, k); break;
          case 'paint': { const a0 = armR; armR = u < .4 ? lerp(a0, -2.7, E.out(u / .4)) : lerp(-2.7, -.75, E.in((u - .4) / .6)); break; }
          case 'look': pitch = lerp(pitch, P.pitch ?? .45, k); yaw = lerp(yaw, deg(P.yaw ?? 0), k); break;
          case 'turn': tyaw = lerp(tyaw, deg(P.yaw ?? 0), k); break;
          case 'ink': ink = k; break;
          case 'dot': dotK = E.back(u); break;
          case 'sponge': armL = lerp(armL, -1.45, k); spg = 1; break;
          case 'kneel': kneel = k; break;
        } }
      legs[0].rotation.x = swing; legs[1].rotation.x = -swing; body.position.y = bob - kneel * 2.5;
      aR.p.rotation.x = armR + swing * .5; aL.p.rotation.x = armL - swing * .5; aR.p.rotation.z = -.12; aL.p.rotation.z = .12;
      neck.rotation.set(0, yaw, 0); head.rotation.x = pitch; up.rotation.y = tyaw;
      const ft = FT[screen]; if (scrM.map !== ft) { scrM.map = ft; scrM.emissiveMap = ft; scrM.needsUpdate = true; } scrM.emissiveIntensity = 1.6 * glow;
      coreM.emissive.set(screen === 'red' ? '#ff2e2e' : '#4fd3ff'); coreM.emissiveIntensity = 3.2 * glow;
      bc.copy(BR0).lerp(BLK, ink); brM.color.copy(bc);
      dot.scale.setScalar(Math.max(.001, dotK)); sp.visible = spg > 0;
    } };
  },
  // Rainbow well: stone ring with swirling rainbow water (glows, never greyed)
  well(o = {}) {
    const g = new THREE.Group(); const st = M('#9ea3aa', { roughness: .95 });
    const ring = mesh(new THREE.CylinderGeometry(3.2, 3.4, 1.8, 32, 1, true), M('#9ea3aa', { roughness: .95, side: THREE.DoubleSide })); ring.position.y = .9; g.add(ring);
    const lip = mesh(new THREE.TorusGeometry(3.25, .32, 10, 32), st); lip.rotation.x = Math.PI / 2; lip.position.y = 1.85; g.add(lip);
    const tx = canvasTex(256, 256, (c, w, h) => { const C = ['#e8352e', '#ff9f1c', '#ffd21f', '#2bb24c', '#1f6fbf', '#4b2bbf', '#c2185b']; for (let i = 0; i < 7; i++) { c.fillStyle = C[i]; c.beginPath(); c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, w * .72, i / 7 * Math.PI * 2, (i + 1) / 7 * Math.PI * 2); c.fill(); } const gr = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.35, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const wm = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .75, roughness: .2 });
    const water = mesh(new THREE.CircleGeometry(3.0, 40), wm, false, false); water.rotation.x = -Math.PI / 2; water.position.y = 1.5; water.userData.noGrey = true; g.add(water);
    for (const sx of [-1, 1]) box(.35, 4.2, .35, M('#6b4425'), sx * 3.0, 3.0, 0, g); box(6.6, .35, .35, M('#6b4425'), 0, 5.1, 0, g);
    const pail = cyl(.45, .35, .7, M('#8d9097', { metalness: .6 }), 0, 3.6, 0, g, 12); void pail;
    return { obj: g, update(t) { water.rotation.z = t * .5; wm.emissiveIntensity = .7 + .15 * Math.sin(t * 3); } };
  },
  // a single glowing drop of colour (hold it: "hold": {"type": "drop", "color": "#ff2e8a"})
  drop(o = {}) {
    const g = new THREE.Group(); g.userData.noGrey = true; const c = o.color || '#ff2e8a';
    const d = sph(.42, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: .15 }), 0, .3, 0, g, 16); d.scale.y = 1.25;
    const tip = mesh(new THREE.ConeGeometry(.29, .5, 14), d.material); tip.position.y = .95; g.add(tip);
    return { obj: g, hold: { pos: [0, -.1, .45], rot: [0, 0, 0] }, update(t) { g.scale.setScalar(1 + .06 * Math.sin(t * 6)); } };
  },
  sponge(o = {}) {
    const g = new THREE.Group(); g.userData.noGrey = true; box(.9, .5, .6, M(o.color || '#ffd21f', { roughness: 1 }), 0, 0, 0, g); box(.92, .14, .62, M('#2a8a4a'), 0, .3, 0, g);
    return { obj: g, hold: { pos: [0, 0, .35], rot: [0, 0, 0] } };
  },
  // ---- Teen ka Ghera props. Animated via "anim": [{ "do": ..., "at": ..., "dur": ... }]
  // scooter (side view along x)
  scooter(o = {}) {
    const g = new THREE.Group(); const bm = M(o.color || '#2bb2a0', { roughness: .3, metalness: .2 }), tm = M('#1c1c1c');
    const L = o.long || 1, dx = -(L - 1) * .65;   // o.long > 1 stretches seat + rear body backwards (room for 2 riders)
    for (const sx0 of [-1.1, 1.1]) { const sx = sx0 < 0 ? sx0 + dx * 2 : sx0; const w = cyl(.45, .45, .35, tm, sx, .45, 0, g, 16); w.rotation.x = Math.PI / 2; const hb = cyl(.2, .2, .37, M('#bfc5cc'), sx, .45, 0, g, 10); hb.rotation.x = Math.PI / 2; }
    const back = rb(1.7 * L, .9, .9, .3, bm); back.position.set(-.55 + dx, 1.05, 0); g.add(back);
    box(1.0, .18, .8, M('#2a2a2a'), .2, .62, 0, g);
    const front = rb(.4, 1.5, .8, .12, bm); front.position.set(1.0, 1.25, 0); front.rotation.z = -.25; g.add(front);
    const seat = rb(1.3 * L, .22, .7, .1, M('#3a2a1e')); seat.position.set(-.55 + dx, 1.6, 0); g.add(seat);
    cyl(.06, .06, .9, M('#888'), 1.18, 2.15, 0, g, 8); box(.1, .1, 1.2, M('#222'), 1.25, 2.6, 0, g);
    sph(.16, emissive('#fff6c8', 1.2), 1.33, 2.25, 0, g, 10);
    return { obj: g };
  },
  // three dogs (or rats) tied together, leashes / tails knotted in the middle. o.kind: 'dog'|'rat', o.spin: deg/s
  trio(o = {}) {
    const g = new THREE.Group(); const rat = o.kind === 'rat'; const kids = [];
    const cols = rat ? ['#6d6a72', '#7a7068', '#5d5a64'] : ['#c8894a', '#f2f2f2', '#3a2a1e'];
    const cm = M(rat ? '#d99aa6' : '#e8352e'); const mid = V3(0, rat ? .25 : 1.2, 0);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2; const sub = new THREE.Group(); const R = rat ? .8 : 2.0;
      sub.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); sub.rotation.y = a; g.add(sub);
      if (rat) { const c = M(cols[i]); const b = rb(.55, .42, .9, .18, c); b.position.y = .25; sub.add(b); const h = rb(.36, .32, .4, .12, c); h.position.set(0, .3, .55); sub.add(h); for (const sx of [-1, 1]) { sph(.12, M('#d99aa6'), sx * .17, .52, .5, sub, 8); box(.06, .06, .03, M('#111'), sx * .1, .36, .76, sub); } sph(.05, M('#e86a92'), 0, .3, .77, sub, 6); }
      else { const d = PROPS.dog({ color: cols[i] }); sub.add(d.obj); kids.push(d); }
      // cord from the animal (collar / tail) to the knot
      const tip = rat ? V3(0, .25, -.45) : V3(0, 1.55, .85); tip.applyAxisAngle(V3(0, 1, 0), a).add(sub.position);
      const L = tip.distanceTo(mid); const cord = mesh(new THREE.CylinderGeometry(rat ? .04 : .06, rat ? .04 : .06, L, 6), cm);
      cord.position.copy(tip).add(mid).multiplyScalar(.5); cord.quaternion.setFromUnitVectors(V3(0, 1, 0), mid.clone().sub(tip).normalize()); g.add(cord);
    }
    sph(rat ? .13 : .22, cm, mid.x, mid.y, mid.z, g, 10);
    return { obj: g, update(t) { kids.forEach(k => k.update?.(t)); if (o.spin) g.rotation.y = t * deg(o.spin); } };
  },
  // black hole in the ground with a cracked rim. anim: open | close. o.r radius, o.open start open
  hole(o = {}) {
    const g = new THREE.Group(); const R = o.r || 1.8;
    const tx = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#050307'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const rr = w * (.40 + .05 * Math.sin(i * 7.3) + .03 * Math.sin(i * 3.1)); c.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } c.fill(); c.strokeStyle = '#120c0e'; c.lineWidth = 7; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * .38, h / 2 + Math.sin(a) * w * .38); c.lineTo(w / 2 + Math.cos(a + .15) * w * .46, h / 2 + Math.sin(a + .15) * w * .46); c.lineTo(w / 2 + Math.cos(a - .05) * w * .5, h / 2 + Math.sin(a - .05) * w * .5); c.stroke(); } });
    const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const d = new THREE.Mesh(new THREE.PlaneGeometry(2 * R / .8, 2 * R / .8), m); d.rotation.x = -Math.PI / 2; d.position.y = .05; d.userData.noGrey = true; g.add(d);
    const st = (t, an) => { let v = o.open ? 1 : 0; for (const a of an) { if (t < a.t0) break; const k = E.out(clamp((t - a.t0) / Math.max(.01, a.dur))); const to = a.n === 'open' ? 1 : a.n === 'close' ? 0 : v; v = lerp(v, to, k); } return v; };
    const update = (t, an = []) => { const v = st(t, an); d.scale.setScalar(Math.max(.001, v)); d.visible = v > .01; };
    update(0, []); return { obj: g, update };
  },
  // four tall faceless shadow figures, shoulder to shoulder. anim: rise (from under the ground) | sink | turn (180°) | unturn | lean | unlean
  four(o = {}) {
    const root = new THREE.Group(); const body = new THREE.Group(); root.add(body); const H = o.h || 11;
    const sm = M(o.color || '#17121c', { roughness: .9 }); const figs = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Group(); f.position.x = (i - 1.5) * 1.7; body.add(f); figs.push(f);
      for (const sx of [-.3, .3]) { const l = rb(.42, H * .45, .42, .12, sm); l.position.set(sx, H * .225, 0); f.add(l); }
      const tor = rb(1.3, H * .36, .7, .2, sm); tor.position.y = H * .63; f.add(tor);
      const head = rb(.95, 1.2, .9, .3, sm); head.position.y = H * .81 + .6; f.add(head);
    }
    const bar = rb(1.7 * 3 + 1.6, .36, .4, .12, sm); bar.position.set(0, H * .78, .05); body.add(bar);
    for (const sx of [-1, 1]) { const a = rb(.36, H * .35, .4, .12, sm); a.position.set(sx * (1.7 * 1.5 + .85), H * .62, 0); body.add(a); }
    const aura = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); aura.rotation.x = -Math.PI / 2; aura.position.y = .04; root.add(aura);
    const st = (t, an) => { const s = { rise: 1, turn: o.turned ? 1 : 0, lean: 0 }; if (an.some(a => a.n === 'rise')) s.rise = 0; for (const a of an) { if (t < a.t0) break; const k = E.inout(clamp((t - a.t0) / Math.max(.01, a.dur))); const T = { rise: ['rise', 1], sink: ['rise', 0], turn: ['turn', 1], unturn: ['turn', 0], lean: ['lean', 1], unlean: ['lean', 0] }[a.n]; if (T) s[T[0]] = lerp(s[T[0]], T[1], k); } return s; };
    const update = (t, an = []) => { const s = st(t, an); body.position.y = -H * 1.05 * (1 - s.rise); body.rotation.y = Math.PI * s.turn; body.rotation.x = .28 * s.lean; figs.forEach((f, i) => { f.position.y = .12 * Math.sin(t * 1.3 + i * 1.7); }); aura.scale.setScalar(.3 + .7 * Math.min(1, s.rise * 1.6)); body.visible = s.rise > .02; };
    update(0, []); return { obj: root, update };
  },
  // a dark circle opening in the sky; place it high (e.g. [0, 60, 0]); it faces down. anim: grow | shrink. o.open start open
  skyhole(o = {}) {
    const g = new THREE.Group(); g.userData.noGrey = true; const R = o.r || 40;
    const tx = canvasTex(512, 512, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, w * .05, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(6,2,12,1)'); gr.addColorStop(.7, 'rgba(14,6,26,1)'); gr.addColorStop(.85, 'rgba(80,24,100,.85)'); gr.addColorStop(1, 'rgba(80,24,100,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const d = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); d.rotation.x = Math.PI / 2; g.add(d);
    const st = (t, an) => { let v = o.open ? 1 : 0; for (const a of an) { if (t < a.t0) break; const k = E.inout(clamp((t - a.t0) / Math.max(.01, a.dur))); v = lerp(v, a.n === 'grow' ? 1 : a.n === 'shrink' ? 0 : v, k); } return v; };
    const update = (t, an = []) => { const v = st(t, an); d.scale.setScalar(Math.max(.001, v)); d.visible = v > .01; d.rotation.z = t * .15; };
    update(0, []); return { obj: g, update };
  },
  // bicycle (side view along x)
  cycle(o = {}) {
    const g = new THREE.Group(); const fm = M(o.color || '#2b7bf0', { roughness: .35, metalness: .3 }), tm = M('#1c1c1c');
    for (const sx of [-1.35, 1.35]) { const w = mesh(new THREE.TorusGeometry(.95, .1, 8, 28), tm); w.position.set(sx, .95, 0); g.add(w); const hub = cyl(.08, .08, .3, M('#bfc5cc'), sx, .95, 0, g, 8); hub.rotation.x = Math.PI / 2; }
    const bar = (x1, y1, x2, y2) => { const l = Math.hypot(x2 - x1, y2 - y1); const b = cyl(.08, .08, l, fm, (x1 + x2) / 2, (y1 + y2) / 2, 0, g, 8); b.rotation.z = Math.atan2(x1 - x2, y2 - y1); };
    bar(-1.35, .95, -.1, .95); bar(-.1, .95, -.35, 2.0); bar(-.35, 2.0, 1.0, 2.0); bar(-.1, .95, 1.0, 2.0); bar(1.0, 2.0, 1.35, .95); bar(-1.35, .95, -.35, 2.0); bar(1.0, 2.0, 1.05, 2.5);
    box(.7, .14, .3, M('#222'), -.45, 2.2, 0, g); box(.1, .1, 1.1, M('#222'), 1.05, 2.55, 0, g);
    return { obj: g };
  },
};
// --- jhappi props
PROPS.wheelchair = (o = {}) => {
  const g = new THREE.Group(); const fm = M('#bfc5cc', { metalness: .6, roughness: .3 }), tm = M('#1c1c1c'), cm = M(o.color || '#1f6fbf', { roughness: .7 });
  box(1.9, .2, 1.7, cm, 0, 1.25, 0, g); box(1.9, 1.7, .18, cm, 0, 2.15, -.85, g);
  for (const s of [-1, 1]) { const w = mesh(new THREE.TorusGeometry(1.0, .1, 8, 28), tm); w.position.set(s * 1.12, 1.0, -.25); w.rotation.y = Math.PI / 2; g.add(w); const r = mesh(new THREE.TorusGeometry(.82, .04, 6, 24), fm); r.position.set(s * 1.2, 1.0, -.25); r.rotation.y = Math.PI / 2; g.add(r);
    box(.1, .1, 1.6, fm, s * .98, 1.85, 0, g); box(.1, .6, .1, fm, s * .98, 1.55, .7, g); box(.08, 1.2, .08, fm, s * .9, .65, .75, g); const c = cyl(.22, .22, .12, tm, s * .9, .22, .85, g, 12); c.rotation.z = Math.PI / 2;
    const h = cyl(.06, .06, .5, fm, s * .9, 3.0, -1.05, g, 8); h.rotation.x = Math.PI / 2; }
  box(1.4, .1, .6, fm, 0, .35, 1.15, g);
  return { obj: g };
};
PROPS.kulfi = (o = {}) => { const g = new THREE.Group(); cyl(.03, .03, .5, M('#d9b77a'), 0, -.2, 0, g, 6); const k = cyl(.2, .13, .6, M(o.color || '#ffb347', { roughness: .5 }), 0, .2, 0, g, 12); void k; sph(.2, M(o.color || '#ffb347'), 0, .5, 0, g, 10); sph(.06, M('#3fae49'), .08, .45, .16, g, 6); return { obj: g, hold: { pos: [0, -.1, .35], rot: [0, 0, 0] } }; };
PROPS.pond = (o = {}) => {
  const g = new THREE.Group(); const R = o.r || 5;
  const w = mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshStandardMaterial({ color: '#1f9be0', roughness: .15, metalness: .1 })); w.rotation.x = -Math.PI / 2; w.position.y = .06; w.castShadow = false; g.add(w);
  const rim = mesh(new THREE.RingGeometry(R, R + .7, 40), M('#8fb84a', { roughness: 1 })); rim.rotation.x = -Math.PI / 2; rim.position.y = .05; rim.castShadow = false; g.add(rim);
  const r = rng(3); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const s = sph(.45 + r() * .3, M('#9a9ca3', { flatShading: true }), Math.cos(a) * (R + .3), .15, Math.sin(a) * (R + .3), g, 6); s.scale.y = .5; }
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.CircleGeometry(.55, 12, .4, Math.PI * 1.8), M('#3fae49')); p.rotation.x = -Math.PI / 2; p.position.set((r() - .5) * R * 1.2, .09, (r() - .5) * R * 1.2); g.add(p); }
  const rings = [0, 1, 2].map(i => { const m = mesh(new THREE.RingGeometry(.4, .6, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = .1; m.castShadow = false; g.add(m); return m; });
  const drops = []; for (let i = 0; i < 16; i++) { const d = sph(.18, new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0 }), 0, 0, 0, g, 6); d.castShadow = false; drops.push({ d, a: i / 16 * Math.PI * 2, v: 3 + r() * 3 }); }
  const sx = o.splashAt || [0, 0];
  return { obj: g, update(t, an) { const sp = (an || []).find(a => a.n === 'splash'); const u = sp ? (t - sp.t0) : -1;
    rings.forEach((m, i) => { const k = u - i * .2; if (k > 0 && k < 1.6) { const s = 1 + k * 4; m.scale.set(s, s, s); m.material.opacity = .8 * (1 - k / 1.6); m.position.set(sx[0], .1, sx[1]); } else m.material.opacity = 0; });
    drops.forEach(({ d, a, v }) => { if (u > 0 && u < .9) { d.material.opacity = .9; d.position.set(sx[0] + Math.cos(a) * u * 1.6, .1 + v * u - 6 * u * u, sx[1] + Math.sin(a) * u * 1.6); } else d.material.opacity = 0; }); } };
};
PROPS.mangotree = (o = {}) => {
  const g = new THREE.Group(); const S = o.size || 1;
  cyl(.7 * S, 1.0 * S, 8 * S, M('#6b4425', { roughness: 1 }), 0, 4 * S, 0, g, 10);
  const lm = M('#2f9a35', { flatShading: true }), lm2 = M('#3fb543', { flatShading: true }); const r = rng(9);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; sph((2.6 + r() * .8) * S, i % 2 ? lm : lm2, Math.cos(a) * 2.6 * S, (8.5 + r() * 1.6) * S, Math.sin(a) * 2.2 * S, g, 8); }
  sph(3.2 * S, lm2, 0, 10.6 * S, 0, g, 8);
  for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2; const m = sph(.32 * S, M('#ffb020', { roughness: .4 }), Math.cos(a) * 4.4 * S, (7.4 + r() * 3) * S, Math.sin(a) * 3.8 * S, g, 8); m.scale.y = 1.3; }
  box(4.4 * S, .5 * S, .6 * S, M('#6b4425'), 1.8 * S, 7.6 * S, 1.2 * S, g).rotation.z = .25;
  return { obj: g };
};
PROPS.puff = (o = {}) => {
  const g = new THREE.Group(); const r = rng(21); const cl = [];
  for (let i = 0; i < 18; i++) { const m = new THREE.MeshStandardMaterial({ color: i % 3 ? '#ffffff' : '#e9f3ff', roughness: 1, transparent: true, opacity: 0, emissive: '#ffffff', emissiveIntensity: .35 }); const s = sph(1, m, 0, 0, 0, g, 12); s.castShadow = false; const a = r() * Math.PI * 2, e = (r() - .3) * 1.4; cl.push({ s, m, d: [Math.cos(a) * Math.cos(e), Math.sin(e) + .2, Math.sin(a) * Math.cos(e)], R: .9 + r() * .9, v: 1.6 + r() * 1.8 }); }
  return { obj: g, update(t, an) { const ps = (an || []).filter(a => a.n === 'puff' && t >= a.t0); const a = ps[ps.length - 1]; const u = a ? (t - a.t0) / (a.dur || 1.1) : 2;
    for (const c of cl) { if (u >= 0 && u < 1) { const k = 1 - Math.pow(1 - u, 3); const sc = c.R * (.4 + 1.1 * Math.min(1, u * 4)) * (o.size || 1); c.s.scale.setScalar(sc); c.s.position.set(c.d[0] * c.v * k * (o.size || 1), 2.6 + c.d[1] * c.v * k + u * .8, c.d[2] * c.v * k * (o.size || 1)); c.m.opacity = u < .55 ? 1 : 1 - (u - .55) / .45; c.s.visible = true; } else c.s.visible = false; } } };
};
export const PROP_NAMES = Object.keys(PROPS);
// ---------- Lala ji episode: glowing year-jars
function jarParts(g, o, s = 1) {
  const glow = new THREE.MeshStandardMaterial({ color: '#fff2b0', emissive: o.glowColor || '#ffc21a', emissiveIntensity: o.dim ? .2 : .9, roughness: .3 });
  const core = cyl(.42, .42, 1.1, glow, 0, .6, 0, g, 24); core.castShadow = false;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1.22, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .2, roughness: .05 })); glass.position.y = .61; g.add(glass);
  cyl(.55, .55, .24, M(o.lidColor || '#c8962a', { metalness: .5, roughness: .35 }), 0, 1.33, 0, g, 24);
  return glow;
}
PROPS.jar = (o = {}) => {
  const g = new THREE.Group(); const glow = jarParts(g, o);
  if (o.name != null || o.years != null) {
    const lab = textPlane(.8, .74, (c, w, h) => { c.fillStyle = '#f6efd9'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a2a1a'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10);
      c.save(); c.translate(0, h * .04); fitText(c, [String(o.name ?? '')], w, h * .42, { font: "'BS Black', 'BS Deva'", color: '#1a1410', maxSize: 80 }); c.restore();
      c.save(); c.translate(0, h * .4); fitText(c, [String(o.years ?? '')], w, h * .56, { font: "'BS Black'", color: o.yearColor || '#c0182a', maxSize: 150 }); c.restore(); });
    lab.position.set(0, .6, .52); g.add(lab);
  }
  if (o.sig) { const sg = textPlane(.9, .9, (c, w, h) => { c.fillStyle = '#e9d9a8'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, 7); c.fill(); fitText(c, [String(o.sig)], w, h * .7, { font: "'BS Deva', 'BS Black'", color: '#1d2a8a', maxSize: 90 }); }); sg.rotation.x = -Math.PI / 2; sg.position.y = 1.46; g.add(sg); }
  let L = null; if (o.light !== false) { L = new THREE.PointLight('#ffc040', (o.light || 7) * .3, 6, 1.6); L.position.set(0, .8, .9); g.add(L); }
  const base = glow.emissiveIntensity, baseL = L ? L.intensity : 0;
  return { obj: g, hold: { pos: [0, -.62 * (o.scale || 1), .45], rot: [0, 0, 0] },
    update(t, an) { let k = 1; for (const a of an || []) { if (t < a.t0) continue; const u = Math.min(1, (t - a.t0) / (a.dur || .5));
        if (a.n === 'glow') k = 1 + 1.4 * Math.sin(u * Math.PI); else if (a.n === 'dim') k = 1 - .85 * u; else if (a.n === 'flicker') k = .6 + .4 * Math.abs(Math.sin(t * 23)); else if (a.n === 'on') k = u; }
      glow.emissiveIntensity = base * k; if (L) L.intensity = baseL * k; } };
};
// a shelf unit packed with glowing jars (instanced). len along x, faces +z.
PROPS.jarwall = (o = {}) => {
  const g = new THREE.Group(); const len = o.len || 10, rows = o.rows || 5, gap = 1.25, rh = 1.7, r = rng(o.seed || 7);
  const wood = M(o.wood || '#4a2a18', { roughness: .9 });
  box(len, rows * rh + .4, .2, wood, 0, (rows * rh + .4) / 2, -.75, g);
  for (let i = 0; i <= rows; i++) box(len, .14, 1.5, wood, 0, i * rh + .07, 0, g);
  const n = Math.floor(len / gap) * rows, sc = .8;
  const bright = new THREE.MeshStandardMaterial({ color: '#fff2b0', emissive: '#ffb81a', emissiveIntensity: .75, roughness: .3 });
  const dim = new THREE.MeshStandardMaterial({ color: '#8a7a50', emissive: '#c88a10', emissiveIntensity: .18, roughness: .4 });
  const lidM = M('#b88a2a', { metalness: .5, roughness: .4 });
  const labTex = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#f2ead2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1e14'; c.fillRect(10, 14, w - 20, 9); c.fillStyle = '#b0182a'; c.fillRect(18, 34, w - 36, 16); });
  const labM = new THREE.MeshStandardMaterial({ map: labTex, roughness: .8 });
  const cg = new THREE.CylinderGeometry(.42 * sc, .42 * sc, 1.15 * sc, 12), lg = new THREE.CylinderGeometry(.5 * sc, .5 * sc, .22 * sc, 12), pg = new THREE.PlaneGeometry(.62 * sc, .5 * sc);
  const IB = new THREE.InstancedMesh(cg, bright, n), ID = new THREE.InstancedMesh(cg, dim, n), IL = new THREE.InstancedMesh(lg, lidM, n), IP = new THREE.InstancedMesh(pg, labM, n);
  const m = new THREE.Matrix4(); let nb = 0, nd = 0, k = 0; const cols = Math.floor(len / gap);
  for (let ri = 0; ri < rows; ri++) for (let ci = 0; ci < cols; ci++) {
    const x = -len / 2 + gap / 2 + ci * gap + (r() - .5) * .12, y = ri * rh + .14, z = (r() - .5) * .25;
    m.makeTranslation(x, y + .6 * sc, z); if (r() < (o.dimShare ?? .22)) ID.setMatrixAt(nd++, m); else IB.setMatrixAt(nb++, m);
    m.makeTranslation(x, y + 1.27 * sc, z); IL.setMatrixAt(k, m); m.makeTranslation(x, y + .58 * sc, z + .43 * sc); IP.setMatrixAt(k, m); k++;
  }
  IB.count = nb; ID.count = nd; IL.count = k; IP.count = k;
  for (const I of [IB, ID, IL, IP]) { I.castShadow = false; I.receiveShadow = false; g.add(I); }
  return { obj: g };
};
// small glowing chunk of years (Lala ji chews these)
PROPS.glowbit = (o = {}) => { const g = new THREE.Group(); const s = sph(.2, new THREE.MeshStandardMaterial({ color: '#fff2b0', emissive: '#ffc21a', emissiveIntensity: 2.4 }), 0, 0, 0, g, 12); s.castShadow = false; return { obj: g, hold: { pos: [0, 0, .3], rot: [0, 0, 0] } }; };
// Lala ji's shop front for the gali: open shutter, sign board, counter, jars in the window
PROPS.shopfront = (o = {}) => {
  const g = new THREE.Group(); const W = 10, H = 8;
  const wall = M(o.color || '#2f8f6a', { roughness: .9 });
  box(W, H, 5, wall, 0, H / 2, -2.6, g); box(W + .4, .4, 5.4, M('#f4f1e8'), 0, H + .2, -2.6, g);
  const inside = M('#3a2214', { roughness: 1 }); box(7.4, 5.4, .2, inside, 0, 2.9, -.05, g);
  box(7.6, .9, .3, M('#9a9a9a', { metalness: .6, roughness: .4 }), 0, 6.05, .05, g); // rolled shutter
  for (let i = 0; i < 3; i++) box(7, .12, .9, M('#6b4425'), 0, 1.6 + i * 1.3, .45, g);
  const cols = ['#e8352e', '#ffd21f', '#2bb24c', '#1f6fbf', '#ff7a00', '#ff2e8a'];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { if ((i + j) % 4 === 1) continue; box(.55, .7, .5, M(cols[(i * 3 + j) % 6]), -3.1 + j * .78, 2.05 + i * 1.3, .45, g); }
  for (const [x, y] of [[-3.1 + 4 * .78, 3.35], [-3.1 + 8 * .78, 2.05], [-3.1, 4.65]]) { const j = new THREE.Group(); j.position.set(x, y - .35, .45); j.scale.setScalar(.6); jarParts(j, {}); g.add(j); }
  box(8.4, 2.4, 1.4, M('#7a4a2c'), 0, 1.2, 1.3, g); box(8.6, .18, 1.6, M('#5a3420'), 0, 2.45, 1.3, g); // counter
  const sign = textPlane(8.6, 1.7, (c, w, h) => { c.fillStyle = o.signBg || '#ffd21f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c0182a'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16); fitText(c, String(o.text || 'लाला जी की दुकान').split('\n'), w, h, { font: "'BS Deva', 'BS Black'", color: '#c0182a', maxSize: 150 }); });
  sign.position.set(0, 7.0, .02); g.add(sign);
  const L = new THREE.PointLight('#ffd27a', o.lamp ?? 18, 14, 1.4); L.position.set(0, 5.4, 2.6); g.add(L);
  return { obj: g };
};

export function makeProp(type, o = {}) {
  const f = PROPS[type]; if (!f) return null;
  const p = f(o); p.obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  if (o.scale) p.obj.scale.setScalar(o.scale);
  return p;
}
