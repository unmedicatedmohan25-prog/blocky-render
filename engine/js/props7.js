// Periods-dard episode props: hotbottle, pad, blackbag, stove, akhada, calendar (anim 'mark'), padrack
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

function padPack(color = '#ff6fae', label = 'PAD') {
  const g = new THREE.Group();
  const b = rb(.9, 1.15, .32, .08, M(color, { roughness: .5 })); g.add(b);
  const p = textPlane(.78, .5, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); fitText(c, [label], w, h, { color, maxSize: 90 }); });
  p.position.set(0, .12, .17); g.add(p);
  const f = sph(.16, M('#ffffff'), 0, -.32, .15, g, 10); f.scale.set(1, .6, .3);
  return g;
}

Object.assign(PROPS, {
  // red rubber hot-water bottle, held against the belly
  hotbottle(o = {}) {
    const g = new THREE.Group(); const rm = M(o.color || '#e8352e', { roughness: .45 });
    const b = rb(.95, 1.25, .32, .22, rm); g.add(b);
    for (let i = 0; i < 4; i++) box(.7, .05, .34, M('#c42a24'), 0, -.35 + i * .2, 0, g);
    cyl(.16, .2, .3, rm, 0, .75, 0, g, 12); cyl(.2, .2, .14, M('#2a2a2a'), 0, .93, 0, g, 12);
    if (o.steam !== false) for (let i = 0; i < 3; i++) { const s = sph(.1, M('#ffffff', { transparent: true, opacity: .55 }), (i - 1) * .15, 1.15 + i * .18, 0, g, 8); s.castShadow = false; }
    return { obj: g, hold: { pos: [0, -.35, .75], rot: [-1.3, 0, 0] } };
  },
  // sanitary pad pack (holdable)
  pad(o = {}) { const g = padPack(o.color, o.label || 'पैड'); g.children.forEach(c => c.position.y += .6); return { obj: g, hold: { pos: [0, -.2, .6], rot: [-1.3, 0, 0] } }; },
  // black polythene bag with newspaper peeking out (holdable)
  blackbag(o = {}) {
    const g = new THREE.Group(); const bm = M('#141414', { roughness: .25, metalness: .1 });
    const b = rb(.9, .95, .55, .3, bm); b.position.y = .5; g.add(b);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.18, .05, 6, 12), bm); h.position.set(s * .22, 1.08, 0); g.add(h); }
    const np = textPlane(.55, .4, (c, w, h) => { c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#777'; for (let i = 0; i < 6; i++) c.fillRect(8, 8 + i * h / 7, w - 16, 5); });
    np.position.set(.05, 1.02, .05); np.rotation.z = .2; g.add(np);
    return { obj: g, hold: { pos: [0, -1.0, .35], rot: [0, 0, 0] } };
  },
  // gas stove on a kitchen slab with a chai patila
  stove(o = {}) {
    const g = new THREE.Group();
    box(4.6, 2.6, 1.8, M('#d9d2c4', { roughness: .8 }), 0, 1.3, 0, g); box(4.8, .14, 2.0, M('#4a4a52', { roughness: .3, metalness: .3 }), 0, 2.66, 0, g);
    box(2.2, .25, 1.2, M('#2a2a2e', { metalness: .6, roughness: .3 }), -.6, 2.86, 0, g);
    for (const sx of [-1.1, -.1]) { const r = cyl(.32, .32, .08, M('#111'), sx, 3.02, 0, g, 14); void r; const f = cyl(.26, .08, .25, glow('#3fa0ff', 1.6), sx, 3.15, 0, g, 12); f.castShadow = false; }
    const pt = cyl(.55, .5, .7, M('#c9ccd2', { metalness: .7, roughness: .25 }), -1.1, 3.55, 0, g, 18); void pt;
    cyl(.5, .5, .04, M('#c98a4a'), -1.1, 3.88, 0, g, 18);   // chai
    for (let i = 0; i < 3; i++) { const s = sph(.16, M('#ffffff', { transparent: true, opacity: .5 }), -1.1 + (i - 1) * .2, 4.2 + i * .25, 0, g, 8); s.castShadow = false; }
    box(.9, .6, .6, M('#ffd21f'), 1.4, 3.0, 0, g);  // tea tin
    return { obj: g };
  },
  // akhada: sunken red-mud pit with a rope rim and a mace
  akhada(o = {}) {
    const g = new THREE.Group(); const R = o.r || 6;
    const pit = mesh(new THREE.CylinderGeometry(R, R, .2, 40), M('#b5652e', { roughness: 1 }), false, true); pit.position.y = .05; g.add(pit);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .18, 8, 48), M('#e9d8a6')); rim.rotation.x = Math.PI / 2; rim.position.y = .2; g.add(rim);
    const gd = new THREE.Group(); gd.position.set(R - 1.2, 0, -R + 2); g.add(gd); cyl(.08, .08, 1.6, M('#6b4425'), 0, .8, 0, gd, 8); sph(.55, M('#3a3a3e', { metalness: .4 }), 0, 1.75, 0, gd, 12);
    return { obj: g };
  },
  // wall calendar: month grid, anim 'mark' draws a red ring on one date over dur
  calendar(o = {}) {
    const g = new THREE.Group(); const W = 3.2, H = 4;
    const p = textPlane(W, H, (c, w, h) => {
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8352e'; c.fillRect(0, 0, w, h * .2);
      fitText(c, [o.month || 'दिसंबर'], w, h * .2, { color: '#ffffff', maxSize: 70 });
      c.font = `900 ${Math.round(w / 11)}px 'BS Black'`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0; i < 31; i++) { const col = i % 7, row = Math.floor(i / 7); c.fillStyle = col === 0 ? '#e8352e' : '#333';
        c.fillText(String(i + 1), w * (col + .5) / 7, h * .29 + row * h * .145); }
    }, { px: 512 });
    p.position.z = .06; g.add(p); box(W + .2, H + .2, .1, M('#7a4a2c'), 0, 0, 0, g);
    const day = (o.day || 12) - 1, col = day % 7, row = Math.floor(day / 7);
    const cx = -W / 2 + W * (col + .5) / 7, cy = H / 2 - H * (.29 + row * .145);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.26, .045, 6, 40, Math.PI * 2), M('#e8352e', { roughness: .4 }));
    ring.position.set(cx, cy, .1); g.add(ring); ring.scale.set(1, .85, 1);
    const pre = !!o.marked;
    return { obj: g, update(t, an = []) {
      const a = an.find(x => x.n === 'mark'); let k = pre ? 1 : 0;
      if (a) k = Math.max(k, Math.min(1, Math.max(0, (t - a.t0) / (a.dur || .5))));
      ring.visible = k > 0.01; if (ring.visible) { ring.geometry.dispose(); ring.geometry = new THREE.TorusGeometry(.26, .045, 6, 40, Math.PI * 2 * k); }
    } };
  },
  // nukkad display: open rack of pad packs (put next to the tapri)
  padrack(o = {}) {
    const g = new THREE.Group(); const wood = M('#8a5a34');
    box(2.6, .14, 1.0, wood, 0, 1.6, 0, g); box(2.6, .14, 1.0, wood, 0, 2.9, 0, g); for (const s of [-1, 1]) box(.12, 3.0, 1.0, wood, s * 1.25, 1.5, 0, g);
    const cols = ['#ff6fae', '#3fb8e8', '#9b5de5', '#ff6fae'];
    for (const [y, row] of [[2.27, 0], [3.57, 1]]) for (let i = 0; i < 4; i++) { const p = padPack(cols[(i + row) % 4], 'पैड'); p.position.set(-.9 + i * .6, y, .1); p.scale.setScalar(.55); g.add(p); }
    const s = textPlane(2.8, .7, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); fitText(c, [o.text || 'पैड यहाँ मिलते हैं'], w, h, { color: '#c40018', maxSize: 80 }); });
    s.position.set(0, 4.0, .1); g.add(s);
    return { obj: g };
  },
});

// row of cigarette packets + a lighter on a small stand (sits on a tapri counter, y = 2.24)
PROPS.cigs = (o = {}) => {
  const g = new THREE.Group(); const cols = ['#e8352e', '#f4f4f4', '#1f6fbf', '#f4f4f4', '#ffd21f'];
  box(2.0, .12, .7, M('#5a341a'), 0, .06, 0, g);
  for (let i = 0; i < 5; i++) { const p = new THREE.Group(); p.position.set(-.8 + i * .4, .42, 0); g.add(p);
    box(.3, .6, .18, M(cols[i], { roughness: .5 }), 0, 0, 0, p); box(.3, .16, .19, M(i % 2 ? '#e8352e' : '#ffffff'), 0, .2, 0, p); }
  const l = new THREE.Group(); l.position.set(1.15, .3, 0); g.add(l); box(.16, .4, .1, M('#1fa84a', { roughness: .3 }), 0, 0, 0, l); box(.16, .08, .1, M('#bfc5cc', { metalness: .7 }), 0, .24, 0, l);
  return { obj: g };
};
