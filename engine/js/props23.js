// Ep 33 "पीछे मत देखना" props + set. Look ref: craftee "Never Turn Around 🎩" (tall skinny yellow-tan lurker with a small
// black top hat, huge toothy grin, visible ribs, arms hanging to the ground, standing right behind people; quarry at night).
//
// lambu   : the lurker, ~10.8 tall (2x a kid). o.behind = cast name (sticks behind that actor, o.dist default 1.5, faces the
//           same way), else placed with at/yaw like any prop. o.scale. o.jacket: true = holding the boy's black jacket.
//           anims: appear (pops up from small over dur), peek (leans forward over the person, head down), reach (bony
//           fingers come over the person's shoulders), jacket (jacket shows in its hands from t0), fall (tips backward over
//           the edge and drops into the dark), rise (climbs up from below ground over dur; hidden before), grin (head tilt)
// plate   : steel thali with food. o.h = start height (default 2.6). anims: drop (falls to the floor, breaks in 3)
// set khadaan: night quarry: rocky ground ending at an edge (z = -2), a deep dark pit behind it, far cliff wall, boulders,
//           a "खतरा" sign. spots: center [0,0,4], edge [0,0,-1.1] (faces +z, back to the pit), far [0,0,12]
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
const kOf = (an, n, t, d = .6) => { let k = null; for (const a of an) if (a.n === n) { k = t >= a.t0 ? io(clamp01((t - a.t0) / (a.dur || d))) : 0; } return k; };
const t0Of = (an, n) => { for (const a of an) if (a.n === n) return a.t0; return null; };

const SKIN = '#e8b53c', SKIN_D = '#a8741a', SKIN_L = '#fbd872';
function ribsTex() {
  return (c, w, h) => {
    c.fillStyle = SKIN; c.fillRect(0, 0, w, h);
    c.strokeStyle = SKIN_D; c.lineCap = 'round';
    c.lineWidth = w * .045; c.beginPath(); c.moveTo(w / 2, h * .08); c.lineTo(w / 2, h * .62); c.stroke();   // sternum
    for (let i = 0; i < 6; i++) {
      const y = h * (.12 + i * .095), sag = h * .05; c.lineWidth = w * .04;
      for (const s of [-1, 1]) { c.strokeStyle = SKIN_L; c.lineWidth = w * .03; c.beginPath(); c.moveTo(w / 2 + s * w * .06, y - h * .02); c.quadraticCurveTo(w / 2 + s * w * .3, y + sag * 1.6 - h * .02, w / 2 + s * w * .46, y + sag * .3 - h * .02); c.stroke(); c.strokeStyle = SKIN_D; c.lineWidth = w * .045; c.beginPath(); c.moveTo(w / 2 + s * w * .06, y); c.quadraticCurveTo(w / 2 + s * w * .3, y + sag * 1.6, w / 2 + s * w * .46, y + sag * .3); c.stroke(); }
    }
  };
}
function faceTex() {   // equirect texture for a SphereGeometry head: the face is centred at u = .25 (the +z side)
  return (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, SKIN_L); g.addColorStop(.55, SKIN); g.addColorStop(1, SKIN_D);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const cx = w * .25, U = w * .135;            // U = half face width in px
    for (const s of [-1, 1]) {                   // deep hollow eye sockets, slanted
      const ex = cx + s * U * .42, ey = h * .43;
      const eg = c.createRadialGradient(ex, ey, 2, ex, ey, U * .32); eg.addColorStop(0, '#050302'); eg.addColorStop(.65, '#1a0d04'); eg.addColorStop(1, 'rgba(120,70,10,0)');
      c.fillStyle = eg; c.beginPath(); c.ellipse(ex, ey, U * .3, h * .07, s * -.25, 0, 7); c.fill();
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(ex, ey + h * .005, U * .2, h * .045, s * -.25, 0, 7); c.fill();
    }
    c.fillStyle = '#5a3008'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * U * .07, h * .53, U * .035, h * .012, 0, 0, 7); c.fill(); }   // nostrils
    const top = x => h * .585 - Math.pow((x - cx) / (U * .95), 2) * h * .06;
    const bot = x => h * .615 + (1 - Math.pow((x - cx) / (U * .95), 2)) * h * .085;
    const x0 = cx - U * .95, x1 = cx + U * .95;
    c.beginPath(); for (let x = x0; x <= x1; x += 2) c.lineTo(x, top(x)); for (let x = x1; x >= x0; x -= 2) c.lineTo(x, bot(x)); c.closePath();
    c.fillStyle = '#1a0a04'; c.fill();
    c.save(); c.clip(); const n = 14, tw = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const x = x0 + i * tw; c.fillStyle = '#fff4d8'; c.fillRect(x + 1.5, top(x + tw / 2) - 2, tw - 3, h * .045); c.fillRect(x + 1.5, bot(x + tw / 2) - h * .04, tw - 3, h * .045); }
    c.restore();
    c.strokeStyle = SKIN_D; c.lineWidth = 3; c.beginPath(); for (let x = x0; x <= x1; x += 2) c.lineTo(x, top(x) - 3); c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * U * .98, h * .56); c.quadraticCurveTo(cx + s * U * 1.08, h * .62, cx + s * U * .95, h * .68); c.stroke(); }   // cheek creases
  };
}
function jacket(parent) {
  const g = new THREE.Group(); parent.add(g); const blk = M('#16161a', { roughness: .7 }), lin = M('#2a2a30');
  box(1.5, 1.7, .22, blk, 0, 0, 0, g);
  for (const s of [-1, 1]) { const sl = box(.36, 1.5, .26, blk, s * .9, -.12, 0, g); sl.rotation.z = s * .12; box(.6, .5, .05, lin, s * .38, .5, .13, g).rotation.z = s * .5; }
  return g;
}

Object.assign(PROPS, {
  lambu(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const sk = M(SKIN, { roughness: .45 }), skd = M(SKIN_D, { roughness: .6 }), blk = M('#111114', { roughness: .45 });
    for (const s of [-1, 1]) { box(.38, 5.2, .38, sk, s * .32, 2.6, 0, inner); box(.46, .22, .78, skd, s * .32, .11, .16, inner); }
    const upper = new THREE.Group(); upper.position.y = 5.3; inner.add(upper);
    box(1.05, .5, .52, skd, 0, .05, 0, upper);
    const torso = rb(1.0, 2.7, .55, .08, sk); torso.position.y = 1.6; upper.add(torso);
    const ribs = textPlane(.98, 2.6, ribsTex(), { px: 256 }); ribs.position.set(0, 1.62, .281); upper.add(ribs);
    const ribsB = textPlane(.98, 2.6, ribsTex(), { px: 128 }); ribsB.position.set(0, 1.62, -.281); ribsB.rotation.y = Math.PI; upper.add(ribsB);
    box(1.7, .34, .52, sk, 0, 2.9, 0, upper);
    box(.3, .6, .3, sk, 0, 3.3, 0, upper);
    const head = new THREE.Group(); head.position.y = 3.55; upper.add(head);
    const ft = canvasTex(1024, 512, faceTex());
    const hb = mesh(new THREE.SphereGeometry(.78, 40, 28), new THREE.MeshStandardMaterial({ map: ft, roughness: .45 })); hb.scale.set(.86, 1.36, .92); hb.position.y = 1.05; head.add(hb);
    const hat = new THREE.Group(); hat.position.set(.08, 2.08, -.05); hat.rotation.z = -.14; head.add(hat);
    cyl(.5, .5, .06, blk, 0, .03, 0, hat, 28); cyl(.3, .32, .66, blk, 0, .39, 0, hat, 28); cyl(.325, .325, .1, M('#f2f2f2'), 0, .14, 0, hat, 28);
    const arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * .92, 2.9, 0); upper.add(sh);
      box(.26, 3.4, .26, sk, 0, -1.7, 0, sh);
      const el = new THREE.Group(); el.position.y = -3.4; sh.add(el); sph(.17, sk, 0, 0, 0, el, 10);
      box(.24, 3.3, .24, sk, 0, -1.65, 0, el);
      const hand = new THREE.Group(); hand.position.y = -3.3; el.add(hand);
      box(.36, .42, .2, sk, 0, -.2, 0, hand);
      for (let f = -1; f <= 1; f++) { const fg = box(.08, .75, .08, skd, f * .12, -.75, .02, hand); fg.rotation.z = f * .1; }
      arms.push({ sh, el, s, hand });
    }
    const jk = jacket(inner); jk.visible = false; jk.position.set(0, 4.3, 1.45);
    const sc = o.scale ?? 1; g.scale.setScalar(sc);
    return { obj: g, update(t, an = [], shot) {
      const A = o.behind && shot?.actors?.[o.behind];
      if (A) { A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q); g.position.copy(_v); g.quaternion.copy(_q); g.translateZ(-(o.dist ?? 1.5)); }
      g.scale.setScalar(sc);
      upper.rotation.z = .035 * Math.sin(t * 1.1); head.rotation.set(0, .05 * Math.sin(t * .5), .06 * Math.sin(t * .7 + 1));
      for (const a of arms) { a.sh.rotation.set(.04 * Math.sin(t * 1.3 + a.s), 0, a.s * .05); a.el.rotation.x = -.05; a.hand.rotation.x = 0; }
      const kAp = kOf(an, 'appear', t, .4); inner.scale.setScalar(kAp === null ? 1 : Math.max(.001, kAp));
      const kPk = kOf(an, 'peek', t, .8) ?? 0; upper.rotation.x = .12 + .3 * kPk; head.rotation.x = .1 + .3 * kPk;
      const kG = kOf(an, 'grin', t, .5) ?? 0; head.rotation.z += .25 * kG;
      const kR = kOf(an, 'reach', t, .7) ?? 0;
      if (kR > 0) for (const a of arms) { a.sh.rotation.x = -1.25 * kR; a.sh.rotation.z = a.s * (.05 - .12 * kR); a.el.rotation.x = 1.75 * kR; a.hand.rotation.x = .6 * kR; }
      const tj = t0Of(an, 'jacket'); jk.visible = !!o.jacket || (tj !== null && t >= tj);
      const tf = t0Of(an, 'fall');
      if (tf !== null && t >= tf) { const u = (t - tf) / 1.9; inner.rotation.x = -Math.min(1, u * 1.8) * 1.5; inner.position.set(0, -Math.pow(Math.max(0, u - .25), 2) * 70, -Math.min(1, u * 2) * 2.2);
        for (const a of arms) { a.sh.rotation.x = -2.6 * Math.min(1, u * 2); a.sh.rotation.z = a.s * .5 * Math.min(1, u * 2); } }
      else { inner.rotation.x = 0; inner.position.set(0, 0, 0); }
      const tr = t0Of(an, 'rise');
      if (tr !== null) { const k = kOf(an, 'rise', t, 1.4); inner.visible = t >= tr; inner.position.y = -11 * (1 - k); } else inner.visible = true;
    } };
  },

  plate(o = {}) {
    const g = new THREE.Group(); const H = o.h ?? 2.6; const steel = M('#d7dbe0', { metalness: .7, roughness: .25 });
    const parts = [];
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Group(); g.add(p);
      p.add(mesh(new THREE.CylinderGeometry(.62, .55, .07, 16, 1, false, i * Math.PI * 2 / 3, Math.PI * 2 / 3), steel));
      const food = [['#f2c14e', .22], ['#f7f2e2', .26], ['#a0522d', .2]][i];
      const blob = sph(food[1], M(food[0], { roughness: .8 }), Math.sin(i * 2.09 + 1.05) * .3, .08, Math.cos(i * 2.09 + 1.05) * .3, p, 10); blob.scale.y = .45;
      parts.push(p);
    }
    return { obj: g, update(t, an = []) {
      const st = t0Of(an, 'drop'); let y = H, k = 0, rx = 0;
      if (st !== null && t >= st) { const u = t - st, tHit = Math.sqrt(H / 9.8); y = Math.max(.04, H - 9.8 * u * u); if (u < tHit) rx = u * 2.5; else k = Math.min(1, (u - tHit) * 3); }
      parts.forEach((p, i) => { const a = i * 2.09 + 1.05; p.position.set(Math.sin(a) * .7 * k, y, Math.cos(a) * .7 * k); p.rotation.set(rx, k * (i - 1) * .8, 0); });
    } };
  },
});

Object.assign(SETS, {
  khadaan(opts = {}) {
    const g = new THREE.Group(); const r = rng(opts.seed || 33);
    const mk = rep => { const tx = canvasTex(256, 256, (c, w, h) => { const q = rng(7); c.fillStyle = '#7a6f62'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 90 + q() * 60 | 0; c.fillStyle = `rgba(${v},${v - 10},${v - 22},.5)`; c.fillRect(q() * w, q() * h, 2 + q() * 6, 2 + q() * 6); } c.strokeStyle = 'rgba(40,34,28,.45)'; c.lineWidth = 2; for (let i = 0; i < 18; i++) { c.beginPath(); let x = q() * w, y = q() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (q() - .5) * 40; y += q() * 20; c.lineTo(x, y); } c.stroke(); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(...rep); return tx; };
    const groundM = new THREE.MeshStandardMaterial({ color: '#c9b896', map: mk([12, 6]), roughness: 1 });
    const chunkM = new THREE.MeshStandardMaterial({ color: '#b8a888', map: mk([1, 1]), roughness: 1 });
    const wallM = new THREE.MeshStandardMaterial({ color: '#9a8c78', map: mk([8, 4]), roughness: 1 });
    const ground = mesh(new THREE.PlaneGeometry(200, 62), groundM); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 29); g.add(ground);
    for (let x = -40; x < 40; x += 1.6) { const hgt = .3 + r() * .5; box(1.6 + r() * .4, hgt, .8 + r() * .6, chunkM, x, -hgt / 2 + .02, -1.9 + r() * .3, g); }
    const nearWall = mesh(new THREE.PlaneGeometry(200, 60), wallM); nearWall.position.set(0, -30, -2.2); nearWall.rotation.y = Math.PI; g.add(nearWall);
    const pit = mesh(new THREE.PlaneGeometry(200, 60), M('#05060a', { roughness: 1 })); pit.rotation.x = -Math.PI / 2; pit.position.set(0, -58, -30); g.add(pit);
    const dark = mesh(new THREE.BoxGeometry(60, 50, 54), new THREE.MeshBasicMaterial({ color: '#04050a', transparent: true, opacity: .6, depthWrite: false }), false, false); dark.position.set(0, -34, -30); g.add(dark);
    const farWall = mesh(new THREE.PlaneGeometry(200, 64), wallM); farWall.position.set(0, -30, -58); g.add(farWall);
    const farTop = mesh(new THREE.PlaneGeometry(200, 80), M('#6b6050', { roughness: 1 })); farTop.rotation.x = -Math.PI / 2; farTop.position.set(0, 2, -98); g.add(farTop);
    for (let i = 0; i < 18; i++) { const x = -60 + i * 7 + r() * 3, z = -62 - r() * 10; cyl(.2, .3, 3, M('#3a2a1e'), x, 3.5, z, g, 6); sph(2 + r(), M('#1f3a26', { roughness: 1 }), x, 6, z, g, 8); }
    for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(56, 64), wallM); sw.position.set(s * 30, -30, -30); sw.rotation.y = -s * Math.PI / 2; g.add(sw); }
    for (const [x, z, s] of [[-7, 2, 1.4], [8, 5, 1.8], [-12, 9, 2.4], [13, -.5, 1.2], [5, 14, 1.0]]) { const b = mesh(new THREE.DodecahedronGeometry(s, 0), chunkM); b.position.set(x, s * .55, z); b.rotation.set(r(), r(), r()); g.add(b); }
    const signG = new THREE.Group(); signG.position.set(-4.4, 0, -.6); g.add(signG);
    cyl(.09, .09, 3, M('#5a3a1e'), 0, 1.5, 0, signG, 8);
    const sp = textPlane(1.9, 1.1, (c, w, h) => { c.fillStyle = '#f2c14e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); fitText(c, ['खतरा'], w, h * .9, { color: '#c4142a', maxSize: 120 }); }, { px: 256 });
    sp.position.set(0, 2.6, .1); signG.add(sp); signG.rotation.z = .08;
    for (let x = 6; x < 13; x += 1.6) cyl(.07, .07, 1.4, M('#6b4a2a'), x, .7, -1.2, g, 6);
    box(7, .08, .08, M('#6b4a2a'), 9.4, 1.1, -1.2, g).rotation.z = -.06;
    const spots = { center: { pos: [0, 0, 4] }, edge: { pos: [0, 0, -1.1] }, far: { pos: [0, 0, 12], yaw: 180 } };
    return { group: g, spots, nightLight: { pos: [0, 10, 9], color: '#9fb0ff', intensity: 20 } };
  },
});
