// Ep 18 "papa ki photo" props (from the user's reference: kiss a photo -> the person steps out until sunset).
//   photo    : polaroid of papa at the river (wet, laughing eyes shut, peanut-sized fish). o.blank starts white.
//              o.follow: cast name -> rides that actor's hand every frame ({arm:'R'|'L', off:[x,y,z] in actor space})
//              anims: white {dur} (picture bleaches to white with a glow flash), kiss {dur} (flies from the hand to the
//              lips and back), show / hide, glow
//   fish     : tiny orange fish (held: wiggles)
//   bdaycake : small cake with one candle; anims blow (flame out + smoke), lit
//   kulfi    : kulfi on a stick (held)
//   kulficart: kulfi thela with umbrella + price board (o.price '₹80')
//   phonecam : big phone (held) showing the camera screen: REC + an EMPTY kitchen (o.mode 'rec' | 'empty')
//   sunball  : glowing sun disc; anim sink {dur, dy}
//   poof     : appear burst: sparkles + light; anim go {dur}
//   hearts   : flying-kiss hearts from `at` toward o.to; anim fly {dur, n}
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText, canvasTex } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const glowM = (c, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
const _v = new THREE.Vector3(), _f = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

// the picture inside the photo: papa at the river, soaked, laughing so hard his eyes are shut, holding a tiny fish
function drawAunty(c, w, h) {   // portrait of a smiling older woman (bun, bindi, saree) on a soft studio background
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#f6d6b8'); bg.addColorStop(1, '#e8b48a'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const X = w * .5;
  c.fillStyle = '#c2185b'; c.beginPath(); c.moveTo(X - w * .42, h); c.lineTo(X - w * .3, h * .66); c.lineTo(X + w * .3, h * .66); c.lineTo(X + w * .42, h); c.fill();
  c.fillStyle = '#ffd21f'; c.beginPath(); c.moveTo(X - w * .3, h * .66); c.lineTo(X - w * .18, h * .66); c.lineTo(X + w * .12, h); c.lineTo(X - w * .02, h); c.fill();
  c.fillStyle = '#e0e0e0'; c.beginPath(); c.arc(X, h * .17, w * .13, 0, 7); c.fill();
  c.fillStyle = '#d0d0d0'; c.fillRect(X - w * .24, h * .2, w * .48, h * .14);
  c.fillStyle = '#c98d5e'; c.fillRect(X - w * .2, h * .27, w * .4, h * .36);
  c.fillStyle = '#d8d8d8'; c.fillRect(X - w * .22, h * .24, w * .44, h * .06);
  c.fillStyle = '#c40018'; c.beginPath(); c.arc(X, h * .34, w * .025, 0, 7); c.fill();
  c.fillStyle = '#1a1a1a'; c.fillRect(X - w * .1, h * .4, w * .04, h * .05); c.fillRect(X + w * .06, h * .4, w * .04, h * .05);
  c.strokeStyle = '#1a1a1a'; c.lineWidth = w * .02; c.beginPath(); c.arc(X, h * .48, w * .08, .3, 2.84); c.stroke();
  c.fillStyle = 'rgba(255,120,120,.35)'; c.beginPath(); c.arc(X - w * .13, h * .5, w * .04, 0, 7); c.arc(X + w * .13, h * .5, w * .04, 0, 7); c.fill();
  c.strokeStyle = '#8a8a8a'; c.lineWidth = w * .012; c.strokeRect(X - w * .15, h * .385, w * .12, h * .08); c.strokeRect(X + w * .03, h * .385, w * .12, h * .08);
}
function drawPapa(c, w, h) {
  const sky = c.createLinearGradient(0, 0, 0, h * .5); sky.addColorStop(0, '#5fb0f0'); sky.addColorStop(1, '#cfeaff'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff'; for (const [x, y, r] of [[.18, .12, .07], [.26, .1, .08], [.34, .13, .06], [.8, .2, .06], [.87, .18, .07]]) { c.beginPath(); c.arc(x * w, y * h, r * w, 0, 7); c.fill(); }
  c.fillStyle = '#6fae4a'; c.beginPath(); c.moveTo(0, h * .42); c.quadraticCurveTo(w * .3, h * .3, w * .6, h * .42); c.quadraticCurveTo(w * .8, h * .34, w, h * .4); c.lineTo(w, h * .52); c.lineTo(0, h * .52); c.fill();
  c.fillStyle = '#2f86c8'; c.fillRect(0, h * .5, w, h * .5); c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 9; i++) c.fillRect((i * .13 + .02) * w, h * (.58 + (i % 3) * .12), w * .09, h * .012);
  const X = w * .5, sk = '#b97a4a';
  // body: wet striped shirt (darker), arms
  c.fillStyle = '#3a6fa8'; c.fillRect(X - w * .2, h * .58, w * .4, h * .42);
  c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 5; i++) c.fillRect(X - w * .2 + i * w * .085, h * .58, w * .03, h * .42);
  c.fillStyle = '#3a6fa8'; c.fillRect(X - w * .33, h * .6, w * .13, h * .3);           // left arm down
  c.save(); c.translate(X + w * .2, h * .62); c.rotate(-2.3); c.fillRect(0, -w * .065, h * .3, w * .13); c.restore(); // right arm up
  c.fillStyle = sk; c.fillRect(X + w * .3, h * .26, w * .1, h * .08);                   // hand up
  // tiny fish in the raised hand
  c.fillStyle = '#ff8a1f'; c.beginPath(); c.ellipse(X + w * .35, h * .225, w * .05, h * .02, -.3, 0, 7); c.fill(); c.beginPath(); c.moveTo(X + w * .4, h * .21); c.lineTo(X + w * .44, h * .19); c.lineTo(X + w * .43, h * .235); c.fill();
  // head
  c.fillStyle = sk; c.beginPath(); c.roundRect(X - w * .17, h * .3, w * .34, h * .29, w * .05); c.fill();
  // bucket hat
  c.fillStyle = '#4a5a32'; c.beginPath(); c.roundRect(X - w * .16, h * .23, w * .32, h * .1, w * .03); c.fill(); c.fillRect(X - w * .23, h * .315, w * .46, h * .035);
  // eyes shut laughing ^ ^, mooch, big laugh
  c.strokeStyle = '#151515'; c.lineWidth = w * .022; c.lineCap = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.arc(X + s * w * .075, h * .425, w * .035, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  c.fillStyle = '#1b120c'; c.beginPath(); c.roundRect(X - w * .1, h * .465, w * .2, h * .03, w * .015); c.fill();
  c.fillStyle = '#5a1010'; c.beginPath(); c.moveTo(X - w * .09, h * .5); c.quadraticCurveTo(X, h * .6, X + w * .09, h * .5); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(X - w * .07, h * .5, w * .14, h * .015);
  // water drips
  c.fillStyle = '#9fd8ff'; for (const [x, y] of [[-.22, .36], [.2, .4], [-.12, .62], [.15, .7], [-.25, .5]]) { c.beginPath(); c.ellipse(X + x * w, y * h, w * .012, h * .018, 0, 0, 7); c.fill(); }
}

Object.assign(PROPS, {
  photo(o = {}) {
    const g = new THREE.Group(); const S = o.scale ?? 1;
    const card = rb(1.3, 1.6, .04, .02, M('#fbfaf5', { roughness: .8 })); g.add(card);
    const pic = textPlane(1.1, 1.15, o.pic === 'aunty' ? drawAunty : drawPapa, { px: 256 }); pic.position.set(0, .13, .025); g.add(pic);
    const whiteM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0, transparent: true, opacity: o.blank ? 1 : 0, roughness: .8 });
    const wht = mesh(new THREE.PlaneGeometry(1.12, 1.17), whiteM, false, false); wht.position.set(0, .13, .03); g.add(wht);
    const halo = mesh(new THREE.PlaneGeometry(2.6, 2.9), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0, depthWrite: false }), false, false); halo.position.z = -.02; g.add(halo);
    const tape = box(.5, .16, .02, M('#f7e7a0', { transparent: true, opacity: .8 }), 0, .82, .03, g); tape.visible = !!o.tape;
    g.scale.setScalar(S);
    return { obj: g, hold: { pos: [0, -.25, .5], rot: [-1.45, 0, 0] }, update(t, an = [], sh) {
      let white = o.blank ? 1 : 0, flash = 0, kiss = 0, vis = !o.hidden;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .6));
        if (a.n === 'white') { white = Math.max(white, io(u)); flash = Math.max(flash, Math.sin(Math.PI * Math.min(1, u * 1.3)) ); }
        if (a.n === 'kiss' && u < 1) kiss = Math.sin(Math.PI * u);
        if (a.n === 'hide') vis = false; if (a.n === 'show') vis = true;
        if (a.n === 'glow') flash = Math.max(flash, .6 * Math.sin(Math.PI * u)); }
      whiteM.opacity = white; whiteM.emissiveIntensity = .2 + flash * 1.6; halo.material.opacity = flash * .85; g.visible = vis;
      g.scale.setScalar(S * (1 + .15 * flash));
      const A = o.follow && sh?.actors?.[o.follow];
      let gk = 1; const base = g.position.clone(), baseRy = g.rotation.y; for (const a of an) if (a.n === 'grab') gk = t < a.t0 ? 0 : io(clamp01((t - a.t0) / (a.dur || .6)));
      if (A && gk > 0) { A.c.root.updateMatrixWorld(true);
        const hand = (o.arm === 'L' ? A.c.armL : A.c.armR).userData.hand; hand.getWorldPosition(_v);
        A.c.root.getWorldQuaternion(_q); const off = o.off || [0, .55, .35]; _f.set(off[0], off[1], off[2]).applyQuaternion(_q); _v.add(_f);
        if (kiss > 0) { A.c.head.getWorldPosition(_f); const fw = new THREE.Vector3(0, -.05, 1.05).applyQuaternion(_q); _f.add(fw); _v.lerp(_f, kiss); }
        g.position.copy(base.lerp(_v, gk)); _e.setFromQuaternion(_q, 'YXZ'); g.rotation.set(0, baseRy + (_e.y + (o.turn ?? 0) * Math.PI / 180 - baseRy) * gk, 0);
        if (o.tilt) g.rotation.x = o.tilt; if (kiss > 0) g.rotation.y += Math.PI * kiss;   // photo faces the lips while kissing
      }
    } };
  },

  oldcam(o = {}) {
    const g = new THREE.Group(); const bm = M('#222428', { roughness: .4 }), sv = M('#c9ced6', { metalness: .8, roughness: .25 });
    const b = rb(1.1, .7, .45, .08, bm); g.add(b);
    box(1.12, .2, .47, sv, 0, .3, 0, g); cyl(.24, .26, .4, bm, 0, 0, .4, g, 16).rotation.x = Math.PI / 2; cyl(.17, .17, .02, M('#4a7fbf', { metalness: .9, roughness: .05 }), 0, 0, .61, g, 16).rotation.x = Math.PI / 2;
    const flM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .2 }); box(.3, .16, .05, flM, .32, .48, .1, g);
    return { obj: g, hold: { pos: [0, -.15, .45], rot: [-1.5, 0, 0] } };
  },

  fish(o = {}) {
    const g = new THREE.Group(); const fm = M(o.color || '#ff8a1f', { roughness: .5 });
    const b = rb(.5, .26, .14, .1, fm); g.add(b); const tail = mesh(new THREE.ConeGeometry(.16, .22, 4), fm); tail.rotation.z = Math.PI / 2; tail.position.x = -.34; g.add(tail);
    for (const s of [-1, 1]) box(.05, .05, .02, M('#111'), .16, .04, s * .075, g);
    g.scale.setScalar(o.scale ?? 1);
    return { obj: g, hold: { pos: [0, -.42, .45], rot: [0, 0, 0] }, update(t) { tail.rotation.y = .5 * Math.sin(t * 14); g.rotation.z = .12 * Math.sin(t * 9); } };
  },

  bdaycake(o = {}) {
    const g = new THREE.Group();
    cyl(.75, .75, .55, M('#f6d27a'), 0, .28, 0, g, 24); cyl(.77, .77, .14, M('#ffffff'), 0, .58, 0, g, 24); cyl(.68, .7, .3, M('#ff8fb0'), 0, .78, 0, g, 24); cyl(.7, .7, .08, M('#ffffff'), 0, .96, 0, g, 24);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; sph(.07, M(['#e8352e', '#3cba54', '#2b7bf0', '#ffd21f'][i % 4]), Math.cos(a) * .55, 1.0, Math.sin(a) * .55, g, 6); }
    cyl(1.0, 1.0, .05, M('#e9eef0', { metalness: .6, roughness: .3 }), 0, .02, 0, g, 28);
    cyl(.05, .05, .5, M('#4a8cff'), 0, 1.25, 0, g, 8);
    const flM = glowM('#ffb020', 3); const fl = sph(.1, flM, 0, 1.6, 0, g, 8); fl.scale.set(1, 1.7, 1);
    const L = new THREE.PointLight('#ffb060', 3, 5, 1.6); L.position.set(0, 1.7, 0); g.add(L);
    const smoke = []; for (let i = 0; i < 5; i++) { const s = sph(.09, new THREE.MeshBasicMaterial({ color: '#dddddd', transparent: true, opacity: 0, depthWrite: false }), 0, 1.6, 0, g, 8); smoke.push(s); }
    g.scale.setScalar(o.scale ?? 1);
    return { obj: g, update(t, an = []) {
      let lit = o.lit !== false, bt = null; for (const a of an) { if (t < a.t0) continue; if (a.n === 'blow') { lit = false; bt = t - a.t0; } if (a.n === 'lit') lit = true; }
      fl.visible = lit; L.intensity = lit ? 3 : 0; if (lit) fl.scale.set(1, 1.6 + .25 * Math.sin(t * 23), 1);
      smoke.forEach((s, i) => { const k = bt == null ? -1 : bt - i * .12; s.material.opacity = k > 0 && k < 1.6 ? .6 * (1 - k / 1.6) : 0; s.position.set(.08 * Math.sin(k * 5 + i), 1.6 + Math.max(0, k) * .9, 0); s.scale.setScalar(1 + Math.max(0, k) * 1.5); });
    } };
  },

  kulfi(o = {}) {
    const g = new THREE.Group(); cyl(.03, .03, .6, M('#d9b77a'), 0, -.3, 0, g, 6);
    const k = mesh(new THREE.CylinderGeometry(.16, .24, .7, 10), M('#f4e1a8', { roughness: .6 })); k.position.y = .3; g.add(k);
    for (let i = 0; i < 5; i++) sph(.05, M('#3cba54'), Math.cos(i) * .17, .2 + i * .1, Math.sin(i) * .17, g, 6);
    sph(.18, M('#f4e1a8'), 0, .65, 0, g, 10);
    return { obj: g, hold: { pos: [0, -.1, .4], rot: [-1.5, 0, 0] } };
  },

  kulficart(o = {}) {
    const g = new THREE.Group();
    box(4.2, .3, 2.4, M('#2b7bf0'), 0, 2.3, 0, g); box(4.0, 1.8, 2.2, M('#ffffff'), 0, 3.3, 0, g); box(4.05, .4, 2.25, M('#e8352e'), 0, 3.1, 0, g);
    const lid = textPlane(3.6, 1.2, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); fitText(c, ['कुल्फ़ी'], w, h, { color: '#e8352e', maxSize: 110 }); }); lid.position.set(0, 3.75, 1.11); g.add(lid);
    for (const s of [-1, 1]) { const wh = mesh(new THREE.TorusGeometry(.8, .15, 8, 20), M('#222')); wh.position.set(s * 1.3, .9, 1.25); g.add(wh); cyl(.08, .08, .3, M('#888'), s * 1.3, .9, 1.1, g, 6).rotation.x = Math.PI / 2; }
    cyl(.07, .07, 4.2, M('#777'), 1.6, 6.3, -.5, g, 6);
    const um = mesh(new THREE.ConeGeometry(2.6, 1.1, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#ffcf1f', side: THREE.DoubleSide, roughness: .8 })); um.position.set(1.6, 8.6, -.5); g.add(um);
    const board = textPlane(2.6, 2.0, (c, w, h) => { c.fillStyle = '#fff6d0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8352e'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
      fitText(c, ['कुल्फ़ी'], w, h * .45, { color: '#111', maxSize: 70 }); c.save(); c.translate(0, h * .4); fitText(c, [o.price || '₹80'], w, h * .6, { color: '#e8352e', maxSize: 150 }); c.restore(); });
    board.position.set(-1.2, 5.6, 1.0); g.add(board); cyl(.06, .06, 1.4, M('#777'), -1.2, 4.4, .9, g, 6);
    return { obj: g };
  },

  phonecam(o = {}) {
    const g = new THREE.Group(); const S = o.scale ?? 1;
    const shell = rb(1.5, 2.8, .14, .14, M('#d8323a', { roughness: .4 })); g.add(shell);
    const scr = textPlane(1.32, 2.6, (c, w, h) => {
      if (o.mode === 'empty') { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b7bf0'; c.fillRect(0, 0, w, h * .12); fitText(c, ['वीडियो'], w, h * .12, { color: '#fff', maxSize: 40 }); c.save(); c.translate(0, h * .35); fitText(c, ['कोई वीडियो', 'नहीं'], w, h * .25, { color: '#222', maxSize: 44 }); c.restore(); return; }
      // camera view of the kitchen with nobody in it
      const wp = c.createLinearGradient(0, 0, 0, h); wp.addColorStop(0, '#f6e7a6'); wp.addColorStop(.62, '#f2dc90'); wp.addColorStop(.62, '#7ec9b0'); wp.addColorStop(.72, '#7ec9b0'); wp.addColorStop(.72, '#d9ecdf'); wp.addColorStop(1, '#c9e2d2'); c.fillStyle = wp; c.fillRect(0, 0, w, h);
      c.fillStyle = '#a9dcc9'; c.beginPath(); c.roundRect(w * .05, h * .22, w * .32, h * .55, 10); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = ['#e8352e', '#ffd21f', '#1fa84a', '#2b7bf0', '#8e44d6'][i]; c.fillRect(w * .08 + i * w * .055, h * .26, w * .04, w * .04); }
      c.fillStyle = '#4a8fc8'; c.fillRect(w * .45, h * .55, w * .55, h * .17); c.fillStyle = '#e8e3d8'; c.fillRect(w * .45, h * .54, w * .55, h * .02);
      c.fillStyle = '#b07a4a'; c.fillRect(w * .3, h * .76, w * .5, h * .04); c.fillRect(w * .34, h * .8, w * .03, h * .14); c.fillRect(w * .73, h * .8, w * .03, h * .14);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, w, h * .07); c.fillStyle = '#ff2030'; c.beginPath(); c.arc(w * .1, h * .035, h * .016, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `bold ${h * .035 | 0}px sans-serif`; c.fillText('REC 00:03', w * .16, h * .048);
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; for (const [x, y, dx, dy] of [[.08, .12, 1, 1], [.92, .12, -1, 1], [.08, .9, 1, -1], [.92, .9, -1, -1]]) { c.beginPath(); c.moveTo(x * w, y * h + dy * 30); c.lineTo(x * w, y * h); c.lineTo(x * w + dx * 30, y * h); c.stroke(); }
    }, { px: 256 });
    scr.position.z = .075; g.add(scr); scr.material.emissive = new THREE.Color('#ffffff'); scr.material.emissiveMap = scr.material.map; scr.material.emissiveIntensity = .55;
    g.scale.setScalar(S);
    return { obj: g, hold: { pos: [0, -.1, .7], rot: [-1.45, 0, 0] } };
  },

  sunball(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 6;
    const s = mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshBasicMaterial({ color: o.color || '#ffd27a', fog: false }), false, false); g.add(s);
    const halo = mesh(new THREE.CircleGeometry(R * 2.2, 40), new THREE.MeshBasicMaterial({ color: '#ffb070', transparent: true, opacity: .35, fog: false, depthWrite: false }), false, false); halo.position.z = -.5; g.add(halo);
    return { obj: g, update(t, an = []) { let dy = 0; for (const a of an) if (a.n === 'sink' && t >= a.t0) dy = -(a.p.dy ?? R * 2.2) * io(clamp01((t - a.t0) / (a.dur || 2))); g.position.y += dy; } };
  },

  poof(o = {}) {
    const g = new THREE.Group(); const n = 26; const parts = [];
    for (let i = 0; i < n; i++) { const m = new THREE.MeshBasicMaterial({ color: i % 3 ? '#fff6c8' : '#ffffff', transparent: true, opacity: 0, depthWrite: false }); const p = mesh(new THREE.OctahedronGeometry(.18), m, false, false); g.add(p); parts.push([p, i * 2.399, .4 + (i % 5) * .5, 2 + (i % 4)]); }
    const ring = mesh(new THREE.RingGeometry(.8, 1.2, 40), new THREE.MeshBasicMaterial({ color: '#fff3c0', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), false, false); ring.rotation.x = -Math.PI / 2; ring.position.y = .1; g.add(ring);
    const L = new THREE.PointLight('#fff2c8', 0, 14, 1.4); L.position.y = 3; g.add(L);
    return { obj: g, update(t, an = []) {
      let u = -1; for (const a of an) if (a.n === 'go' && t >= a.t0) u = (t - a.t0) / (a.dur || 1.2);
      const on = u >= 0 && u <= 1; L.intensity = on ? 30 * Math.sin(Math.PI * u) : 0; ring.material.opacity = on ? .8 * (1 - u) : 0; ring.scale.setScalar(1 + Math.max(0, u) * 4);
      for (const [p, a, y0, sp] of parts) { p.material.opacity = on ? Math.sin(Math.PI * u) : 0; const r = .6 + u * sp; p.position.set(Math.cos(a + u * 2) * r, y0 + u * 4.5, Math.sin(a + u * 2) * r); p.rotation.set(u * 6, u * 4, 0); }
    } };
  },

  hearts(o = {}) {
    const g = new THREE.Group(); const hs = [];
    const tex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#ff3b6b'; c.beginPath(); c.moveTo(64, 108); c.bezierCurveTo(-10, 60, 20, 4, 64, 38); c.bezierCurveTo(108, 4, 138, 60, 64, 108); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); });
    for (let i = 0; i < (o.n || 4); i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.7); g.add(s); hs.push(s); }
    const to = new THREE.Vector3(...(o.to || [0, 2, -6]));
    return { obj: g, update(t, an = []) {
      let u0 = null, dur = 1.4; for (const a of an) if (a.n === 'fly' && t >= a.t0) { u0 = t - a.t0; dur = a.dur || 1.4; }
      hs.forEach((s, i) => { const u = u0 == null ? -1 : (u0 - i * .18) / dur; const on = u >= 0 && u <= 1; s.material.opacity = on ? Math.min(1, u * 5, (1 - u) * 4) : 0;
        const rel = to.clone().sub(g.position); s.position.copy(rel.multiplyScalar(Math.max(0, u))); s.position.y += Math.sin(Math.max(0, u) * Math.PI) * 1.2 + .3 * Math.sin(u * 12 + i); s.position.x += .4 * Math.sin(u * 9 + i * 2); s.scale.setScalar(.6 + .35 * Math.sin(Math.max(0, u) * Math.PI)); });
    } };
  },
});
