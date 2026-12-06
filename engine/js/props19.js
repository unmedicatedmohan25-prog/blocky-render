// Ep 27 "ताऊजी" + ep 28 "थर्मामीटर" + ep 29 "लंबाई" props
// Look refs (craftee): "My DAD Accidentally Woke Up a GIANT" (round carved stone door in the backyard, giant climbing out,
// house carried on the giant's shoulder), "NEVER Skip School" (sick kid on the sofa under a blanket, a huge thermometer),
// "You Can CHOOSE Your Height" (PICK 1-7 FT board, tiny kid in a backpack, robot vacuum, school mascot costume).
//
// stonedoor  : round carved stone slab lying on the ground (r, default 2.6). anims: open (slides off sideways and tips over dur)
// minihouse  : small blocky house model (w default 3; wall, roof colours) — e.g. carried on a giant's shoulder (use move)
// banana     : holdable banana
// thermometer: big glass thermometer, holdable. o.scale (default 1 = 1.8 long). red mercury
// blanket    : thick quilt slab (w, d, color), place it over a sitting actor's lap
// heightboard: "PICK 1-7 FT" ruler board with ticks, o.text title, o.sub line under (default "कल तक लॉक 🔒"), w
// backpack   : school bag (color), stands on the ground; holdable too
// robovac    : round robot vacuum (blinking light); anim spin (turns while moving)
// bearhead   : mascot bear head that sits on a cast member's head (follow: cast name). anims: off (yanked up and away over dur)
// pc         : desktop tower + monitor on a little table, holdable-ish block (for "carried away")
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function follow(o, sh, g) {
  const A = o.follow && sh?.actors?.[o.follow]; if (!A) return null;
  A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q);
  g.position.copy(_v); g.quaternion.copy(_q); g.scale.setScalar(A.c.root.scale?.x || 1); return A;
}

Object.assign(PROPS, {
  // ancient giant's door (v2 2026-12-07: no spiral, so it no longer reads as a manhole): thick mossy slab, carved
  // sun-face + rune ring, cracks, two heavy iron ring handles. Sits low: pair it with digpit so it is sunk in the earth.
  stonedoor(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const R = o.r ?? 2.6;
    const stone = M('#9a9484', { roughness: .95 }), iron = M('#3a3530', { metalness: .5, roughness: .6 });
    cyl(R, R * 1.04, .7, stone, 0, .35, 0, inner, 10);
    const top = textPlane(R * 2, R * 2, (c, w, h) => {
      const cx = w / 2, cy = h / 2; c.clearRect(0, 0, w, h);
      c.fillStyle = '#9a9484'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; c.lineTo(cx + Math.cos(a) * w * .5, cy + Math.sin(a) * h * .5); } c.fill();
      c.strokeStyle = '#5c564a'; c.lineCap = 'round'; c.lineWidth = w * .018;
      c.beginPath(); c.arc(cx, cy, w * .44, 0, 7); c.stroke(); c.beginPath(); c.arc(cx, cy, w * .31, 0, 7); c.stroke();
      c.fillStyle = '#5c564a'; c.font = `bold ${Math.round(w * .07)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ'];
      runes.forEach((r, i) => { const a = i / 12 * Math.PI * 2; c.save(); c.translate(cx + Math.cos(a) * w * .375, cy + Math.sin(a) * h * .375); c.rotate(a + Math.PI / 2); c.fillText(r, 0, 0); c.restore(); });
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * w * .17, cy + Math.sin(a) * w * .17); c.lineTo(cx + Math.cos(a) * w * .28, cy + Math.sin(a) * w * .28); c.stroke(); }
      c.beginPath(); c.arc(cx, cy, w * .15, 0, 7); c.fillStyle = '#857f70'; c.fill(); c.stroke();
      c.fillStyle = '#5c564a'; const u = w * .02; c.fillRect(cx - 3 * u, cy - u, 6 * u, 5 * u);   // carved giant handprint
      for (let i = 0; i < 4; i++) c.fillRect(cx - 3 * u + i * 1.6 * u, cy - 5.2 * u + (i % 3 ? 0 : .8 * u), 1.2 * u, 4.2 * u);
      c.save(); c.translate(cx + 3 * u, cy + 1.2 * u); c.rotate(-.7); c.fillRect(0, -u * .6, 3.4 * u, 1.3 * u); c.restore();
      c.strokeStyle = '#4a463c'; c.lineWidth = w * .008;
      for (const [x0, y0, pts] of [[.12, .3, [[.2, .36], [.18, .44], [.26, .5]]], [.8, .7, [[.72, .66], [.74, .58]]], [.6, .1, [[.56, .18], [.62, .24]]]]) { c.beginPath(); c.moveTo(x0 * w, y0 * h); for (const [x, y] of pts) c.lineTo(x * w, y * h); c.stroke(); }
      c.fillStyle = 'rgba(70,120,50,.75)'; for (const [x, y, r] of [[.2, .7, .07], [.26, .76, .05], [.78, .25, .06], [.7, .2, .04], [.5, .9, .05]]) { c.beginPath(); c.arc(x * w, y * h, r * w, 0, 7); c.fill(); }
    }, { px: 512, transparent: true });
    top.material.transparent = true; top.rotation.x = -Math.PI / 2; top.position.y = .71; inner.add(top);
    for (const sx of [-1, 1]) {   // iron ring handles
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * .14, R * .035, 8, 18), iron); ring.rotation.x = -Math.PI / 2 + .35; ring.position.set(sx * R * .55, .76, R * .1); inner.add(ring);
      box(R * .1, .12, R * .1, iron, sx * R * .55, .74, R * .25, inner);
    }
    return { obj: g, update(t, an = []) {
      let k = 0; for (const a of an) if (a.n === 'open' && t >= a.t0) k = io(clamp01((t - a.t0) / (a.dur || 1)));
      inner.position.set(k * R * 2.1, k * .4, 0); inner.rotation.z = -k * 1.2;
    } };
  },

  // digpit: a freshly dug earth pit around a stonedoor at the same `at` (r = door radius). Brown dug ring, lumpy soil rim,
  //   a soil heap at o.heap side (default -1 = -x). o.covered: a soil layer hides the door (papa still digging).
  //   anims: peek (a patch of carved grey stone shows through the soil where the spade hit, at o.peekAt [x,z] local),
  //          clear (the soil layer sinks away over dur, leaving the door visible inside the pit)
  digpit(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 2.4;
    const soil = M('#6b4a2e', { roughness: 1 }), soilD = M('#4e3420', { roughness: 1 }), soilL = M('#82603e', { roughness: 1 });
    const bed = new THREE.Mesh(new THREE.CircleGeometry(R * 1.35, 28), soilD); bed.rotation.x = -Math.PI / 2; bed.position.y = .03; g.add(bed);
    for (let i = 0; i < 22; i++) {   // lumpy rim
      const a = i / 22 * Math.PI * 2, s = .55 + .25 * ((i * 7) % 5) / 4;
      const hh = .8 + .4 * ((i * 3) % 4) / 3; const b = rb(s * 1.4, hh, s * 1.1, .2, i % 3 ? soil : soilL); b.position.set(Math.cos(a) * R * 1.24, hh / 2 - .05, Math.sin(a) * R * 1.24); b.rotation.y = -a; g.add(b);
    }
    const hx = (o.heap ?? -1) * R * 1.9;   // soil heap
    for (const [x, y, z, s] of [[0, .45, 0, 1.6], [.6, .3, .7, 1.1], [-.5, .3, -.6, 1.2], [.2, .9, .1, .9]]) { const b = rb(s * 1.4, s * .7, s * 1.2, .25, (x > 0) ? soil : soilL); b.position.set(hx + x, y, z + R * .3); g.add(b); }
    const cover = new THREE.Group(); g.add(cover);
    const cv = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.08, R * 1.12, .5, 24), soil); cv.position.y = .55; cover.add(cv);
    for (let i = 0; i < 5; i++) { const a = i * 2.4, r = R * (.25 + .6 * ((i * 5) % 7) / 7); const b = rb(.45, .2, .4, .08, soilD); b.position.set(Math.cos(a) * r, .82, Math.sin(a) * r); b.rotation.y = a; cover.add(b); }
    const pk = o.peekAt ?? [-R * .45, R * .15];
    const peek = textPlane(2.2, 1.6, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#9a9484'; c.beginPath(); c.ellipse(w / 2, h / 2, w * .48, h * .46, 0, 0, 7); c.fill(); c.strokeStyle = '#5c564a'; c.lineWidth = w * .05; c.beginPath(); c.arc(w * .1, h * .9, w * .55, -1.2, -.2); c.stroke(); c.font = `bold ${Math.round(h * .35)}px sans-serif`; c.fillStyle = '#5c564a'; c.fillText('ᚱ', w * .55, h * .62); }, { px: 160, transparent: true });
    peek.material.transparent = true; peek.rotation.x = -Math.PI / 2; peek.position.set(pk[0], .81, pk[1]); cover.add(peek);
    return { obj: g, update(t, an = []) {
      let pv = 0, cl = o.covered === false ? 1 : 0;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .3)); if (a.n === 'peek') pv = io(u); if (a.n === 'clear') cl = io(u); }
      peek.visible = pv > .01; peek.scale.setScalar(Math.max(.01, pv));
      cover.position.y = -1.2 * cl; cover.visible = cl < .99;
    } };
  },

  minihouse(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 3, wall = M(o.wall || '#6fa8dc', { roughness: .8 }), roof = M(o.roof || '#b0413e', { roughness: .8 });
    box(W, W * .7, W * .8, wall, 0, W * .35, 0, g);
    const r = mesh(new THREE.ConeGeometry(W * .78, W * .5, 4), roof); r.rotation.y = Math.PI / 4; r.scale.z = .85; r.position.y = W * .7 + W * .25; g.add(r);
    box(W * .2, W * .34, .06, M('#7a4a26'), 0, W * .17, W * .41, g);
    for (const x of [-.3, .3]) box(W * .18, W * .16, .06, M('#ffe9a8', { emissive: '#ffd36b', emissiveIntensity: .6 }), x * W, W * .45, W * .41, g);
    box(W * .12, W * .3, W * .12, roof, W * .25, W * 1.0, 0, g);
    return { obj: g };
  },

  banana() { const g = new THREE.Group(); const y = M('#f4d03f', { roughness: .6 });
    for (let i = 0; i < 5; i++) { const a = (i - 2) * .28; const s = box(.18, .34, .18, y, Math.sin(a) * .7, Math.cos(a) * .7 - .7, 0, g); s.rotation.z = -a; }
    box(.08, .12, .08, M('#5a3a1e'), Math.sin(.56) * .7, Math.cos(.56) * .7 - .55, 0, g);
    return { obj: g, hold: { pos: [0, 0, .35], rot: [0, 0, 0] } }; },

  thermometer(o = {}) {
    const g = new THREE.Group(); const S = o.scale ?? 1; const inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
    const glass = M('#f4f8ff', { roughness: .15, emissive: '#ffffff', emissiveIntensity: .25 });
    cyl(.18, .18, 1.8, glass, 0, 0, 0, inner, 14); sph(.28, M('#e1262c', { roughness: .3 }), 0, -.95, 0, inner, 12); sph(.18, glass, 0, .9, 0, inner, 10);
    box(.09, 1.2, .06, M('#e1262c', { roughness: .3 }), 0, -.3, .16, inner);
    for (let i = 0; i < 9; i++) box(.1, .025, .02, M('#e1262c'), .12, -.2 + i * .12, .17, inner);
    inner.rotation.x = Math.PI / 2;
    return { obj: g, hold: { pos: [0, 0, .25 + .9 * S], rot: [0, 0, 0] } };
  },

  blanket(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 2.6, D = o.d ?? 2.2;
    const q = textPlane(W, D, (c, w, h) => { c.fillStyle = o.color || '#ff8fb8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6;
      for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * w / 6, 0); c.lineTo(i * w / 6, h); c.stroke(); c.beginPath(); c.moveTo(0, i * h / 6); c.lineTo(w, i * h / 6); c.stroke(); } }, { px: 128 });
    const slab = rb(W, .35, D, .15, q.material); g.add(slab); return { obj: g };
  },

  heightboard(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4, H = W * 1.5;
    box(W + .3, H + .3, .2, M('#222'), 0, 0, -.1, g);
    const p = textPlane(W, H, (c, w, h) => {
      c.fillStyle = '#ffe14d'; c.fillRect(0, 0, w, h);
      c.save(); fitText(c, [o.text || 'लंबाई चुनो'], w, h * .16, { color: '#111', maxSize: 110 }); c.restore();
      const x0 = w * .18, y0 = h * .2, y1 = h * .86; c.fillStyle = '#ffffff'; c.fillRect(x0, y0, w * .64, y1 - y0);
      for (let f = 1; f <= 7; f++) { const y = y1 - (f - .5) / 7 * (y1 - y0); c.fillStyle = f % 2 ? '#2b7bf0' : '#e1262c'; c.fillRect(x0, y - 4, w * .3, 8);
        c.font = `bold ${Math.round(h * .045)}px sans-serif`; c.fillStyle = '#111'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(f + ' FT', x0 + w * .34, y); }
      c.save(); c.translate(0, h * .88); fitText(c, [o.sub || 'कल तक लॉक 🔒'], w, h * .1, { color: '#e1262c', maxSize: 80 }); c.restore();
    }, { px: 360 });
    p.position.z = .02; g.add(p); return { obj: g };
  },

  backpack(o = {}) {
    const g = new THREE.Group(); const S = o.scale ?? 1; const inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
    const m = M(o.color || '#e8352e', { roughness: .8 }), m2 = M(o.accent || '#ffd21f', { roughness: .8 });
    const b = rb(1.6, 2.0, 1.0, .35, m); b.position.y = 1.0; inner.add(b);
    const pk = rb(1.1, .8, .35, .15, m2); pk.position.set(0, .7, .55); inner.add(pk);
    box(1.3, .12, .9, m2, 0, 1.75, 0, inner);
    for (const x of [-.45, .45]) box(.18, 1.5, .1, M('#222'), x, 1.1, -.55, inner);
    return { obj: g, hold: { pos: [0, -.6, .3], rot: [0, 0, 0] } };
  },

  // robovac v2 (2026-12-07): real robot-vacuum look (bumper, lidar turret, spinning side brushes, blinking LED).
  //   o.follow: cast name -> the vac rides under that actor (pos minus o.dy (default .38), same heading), so a tiny actor
  //   sliding along "rides" it in perfect sync. anims: spin (turns on the spot)
  robovac(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    cyl(1.0, 1.0, .32, M(o.color || '#2b2d33', { roughness: .35 }), 0, .2, 0, inner, 32);
    cyl(1.03, 1.03, .14, M('#c9ced6', { roughness: .4, metalness: .3 }), 0, .14, 0, inner, 32);   // bumper
    const bf = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, .16, 24, 1, true, -1.0, 2.0), M('#1b1d22', { roughness: .6 })); bf.position.y = .14; inner.add(bf);
    cyl(.27, .27, .16, M('#e8ecf2', { roughness: .3 }), 0, .44, -.15, inner, 20);                 // lidar turret
    cyl(.1, .1, .03, M('#111'), 0, .53, -.15, inner, 12);
    cyl(.16, .16, .03, M('#9aa0aa', { metalness: .6, roughness: .3 }), 0, .37, .45, inner, 14); // button
    const led = sph(.06, new THREE.MeshStandardMaterial({ color: '#33ff66', emissive: '#33ff66', emissiveIntensity: 2 }), 0, .39, .62, inner, 8);
    const brushes = [];
    for (const sx of [-1, 1]) { const b = new THREE.Group(); b.position.set(sx * .62, .05, .62); inner.add(b); brushes.push(b);
      for (let k = 0; k < 3; k++) { const arm = new THREE.Group(); arm.rotation.y = k * 2.094; b.add(arm); box(.04, .02, .55, M('#2a2a2a'), 0, 0, .27, arm); } }
    const _p = new THREE.Vector3(), _e = new THREE.Euler();
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) { A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_p); g.position.set(_p.x, _p.y - (o.dy ?? .38), _p.z); _e.setFromQuaternion(A.c.root.getWorldQuaternion(_q), 'YXZ'); g.rotation.set(0, _e.y, 0); g.visible = A.c.root.visible; }
      led.visible = Math.sin(t * 8) > -.2; let spin = 0; for (const a of an) if (a.n === 'spin' && t >= a.t0) spin = (t - a.t0) * 6;
      inner.rotation.y = spin; inner.position.y = .012 * Math.sin(t * 40); brushes.forEach((b, i) => { b.rotation.y = (i ? -1 : 1) * t * 14; });
    } };
  },

  bearhead(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const fur = M(o.color || '#8a5a2e', { roughness: 1 }), lite = M('#e8c597', { roughness: 1 });
    const h = rb(1.9, 1.8, 1.8, .45, fur); inner.add(h);
    for (const x of [-.7, .7]) { sph(.42, fur, x, .95, 0, inner, 10); sph(.22, lite, x, .98, .2, inner, 8); }
    const sn = rb(.9, .6, .5, .2, lite); sn.position.set(0, -.35, .95); inner.add(sn); box(.32, .2, .1, M('#1b120c'), 0, -.2, 1.22, inner);
    for (const x of [-.42, .42]) { sph(.17, M('#ffffff'), x, .2, .88, inner, 10); sph(.09, M('#111'), x, .2, 1.02, inner, 8); }
    const mouth = box(.5, .08, .05, M('#5a2e1e'), 0, -.55, 1.21, inner); void mouth;
    inner.position.y = 4.65;
    return { obj: g, update(t, an = [], sh) {
      follow(o, sh, g); let k = 0; for (const a of an) if (a.n === 'off' && t >= a.t0) k = io(clamp01((t - a.t0) / (a.dur || .5)));
      inner.position.set(k * 2.2, 4.65 + k * 2.6, k * .8); inner.rotation.set(-k * .6, 0, -k * 1.4); g.visible = true;
    } };
  },

  // gianthand: a huge blocky hand + forearm rising out of the ground (at = ground point). o.size (palm width, default 5), o.skin.
  //   anims: rise (comes up over dur; before it, hidden below ground), grab (fingers curl)
  gianthand(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.size ?? 5, sk = M(o.skin || '#c98d5e', { roughness: .7 }), sl = M(o.sleeve || '#2f7d4a', { roughness: .8 });
    box(S * .8, S * 2.2, S * .7, sl, 0, -S * 1.1, 0, inner);
    box(S * .9, S * .2, S * .78, M('#d9b24a'), 0, 0, 0, inner);
    const palm = rb(S, S * 1.05, S * .42, S * .1, sk); palm.position.y = S * .62; inner.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set((i - 1.5) * S * .25, S * 1.14, 0); inner.add(f); const b = rb(S * .21, S * .62, S * .36, S * .07, sk); b.position.y = S * .31; f.add(b); fingers.push(f); }
    const th = new THREE.Group(); th.position.set(S * .5, S * .5, 0); th.rotation.z = -.7; inner.add(th); const tb = rb(S * .24, S * .55, S * .34, S * .07, sk); tb.position.y = S * .27; th.add(tb);
    return { obj: g, update(t, an = []) {
      let up = an.some(a => a.n === 'rise') ? 0 : 1, curl = 0;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || 1)); if (a.n === 'rise') up = io(u); if (a.n === 'grab') curl = io(u); }
      inner.position.y = -S * 3.4 * (1 - up) + Math.sin(t * 2) * S * .03; inner.rotation.z = Math.sin(t * 1.3) * .05;
      fingers.forEach((f, i) => { f.rotation.x = curl * 1.6 + Math.sin(t * 3 + i) * .06; });
    } };
  },

  // almirah: tall library bookshelf (w, h default 3.4 x 6), books on shelves, faces +z
  almirah(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 3.4, H = o.h ?? 6, wood = M(o.color || '#7a4a26', { roughness: .7 });
    box(W, H, 1.4, wood, 0, H / 2, 0, g); const cols = ['#e8352e', '#2b7bf0', '#f4c542', '#1fbf6a', '#9b59d0', '#ff8a3d'];
    for (let r = 0; r < 4; r++) { const y = .5 + r * (H - .8) / 4; box(W - .3, .12, .2, M('#5a3518'), 0, y, .65, g);
      for (let i = 0; i < 7; i++) box((W - .6) / 7 - .05, .9 - (i % 3) * .12, .5, M(cols[(i + r * 2) % 6], { roughness: .8 }), -W / 2 + .45 + i * (W - .6) / 7, y + .5, .55, g); }
    return { obj: g };
  },

  phawda() { const g = new THREE.Group(); cyl(.08, .08, 2.4, M('#8a5a2e'), 0, 0, 0, g, 8); const b = box(.9, .7, .08, M('#9aa0aa', { metalness: .6, roughness: .35 }), 0, -1.45, .15, g); b.rotation.x = .5;
    g.rotation.x = Math.PI / 2; const w = new THREE.Group(); w.add(g); return { obj: w, hold: { pos: [0, 0, .3], rot: [-.6, 0, 0] } }; },

  pc(o = {}) {
    const g = new THREE.Group(); box(1.0, 2.0, 1.8, M('#1b1d22', { roughness: .4 }), -1.3, 1.0, 0, g);
    box(.06, 1.6, .06, new THREE.MeshStandardMaterial({ color: '#ff3bd4', emissive: '#ff3bd4', emissiveIntensity: 1.3 }), -.78, 1.0, .9, g);
    box(2.4, 1.5, .15, M('#111'), .4, 1.9, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshStandardMaterial({ color: '#2a8cff', emissive: '#2a8cff', emissiveIntensity: .8 })); s.position.set(.4, 1.9, .08); g.add(s);
    box(.3, .8, .3, M('#111'), .4, .8, 0, g); box(1.2, .1, .8, M('#111'), .4, .4, 0, g);
    return { obj: g, hold: { pos: [0, -1.4, .9], rot: [0, 0, 0] } };
  },
});
