// Ep 25 "सात टाँगें" + ep 26 "पिंकू" props
// Look ref ep 25: craftee "7 Legs" (people whose lower half is a giant spider: striped legs, round abdomen, white web arena,
// a spider king with a crown). Ep 26: craftee "GIRLS Only Sleepover" (pink door with a big sign, a "SCHOOL GOSSIP" cork board).
//
// spiderbody : giant spider lower body on a cast member (follow: cast name). Covers the person's legs with a cephalothorax,
//              round abdomen behind, n legs (default 8; 7 = the right back leg is missing, a bandage stub instead).
//              opts n, color (#2a2a32), stripe (#f2a01c), rings (gold ring on every leg), scale
//              legs walk by themselves while the cast member moves. anims: tangle (legs curl and cross over dur),
//              hide (gone from t0), pop (grow in)
// web        : white spider web disc. opts r (default 6), vertical (stands up facing +z, else lies on the ground), color
//              anims: grow (spins out from the centre over dur), hide
// cocoon     : white web wrap around a cast member (follow), lying or standing as the actor is. anims: pop (wraps over dur)
// gossipboard: cork board on a wall (at = centre, faces +z): header text o.title, grid of photo cards o.cards =
//              [{name, label, face color, shirt color}], o.w. anims: pop {i} (card i bounces + glows), score {text}
//              (a big red "2/10" stamp lands on the last card), hide
// doorsign   : pink sign board (at = centre, faces +z): o.text (lines split by \n), o.sub (small line), crossed-boy icon
// pillow     : holdable pillow (cast "hold": "pillow"), opts color
// lipstick   : holdable red lipstick
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const elastic = u => u >= 1 ? 1 : 1 - Math.pow(2, -9 * u) * Math.cos(u * 11);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

function follow(o, sh, g) {
  const A = o.follow && sh?.actors?.[o.follow]; if (!A) return null;
  A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q);
  g.position.copy(_v); g.quaternion.copy(_q); return A;
}

Object.assign(PROPS, {
  spiderbody(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const n = o.n ?? 8, S = o.scale ?? 1;
    const body = M(o.color || '#2a2a32', { roughness: .55 }), stripe = M(o.stripe || '#f2a01c', { roughness: .5 }), gold = M('#f2c230', { metalness: .7, roughness: .25 });
    // cephalothorax hides the person's legs (person feet at y 0, hips at y 2)
    const ceph = rb(2.9, 1.9, 3.0, .45, body); ceph.position.set(0, 1.05, -.2); inner.add(ceph);
    box(2.95, .3, 3.05, stripe, 0, 1.55, -.2, inner);
    const abd = sph(2.0, body, 0, 2.2, -3.4, inner, 20); abd.scale.set(1, .85, 1.15);
    for (const k of [-1, 0, 1]) { const s = mesh(new THREE.TorusGeometry(1.0, .16, 6, 26), stripe); const rr = (1 - .5 * k * k) * 1.95; s.scale.set(rr, rr * .85, 1); s.position.set(0, 2.2, -3.4 + k * 1.2); inner.add(s); }
    // legs: 4 per side, from front (i=0) to back (i=3)
    const legs = [];
    const slots = []; for (const side of [1, -1]) for (let i = 0; i < 4; i++) slots.push({ side, i });
    const missing = n < 8 ? slots.filter(s => s.side === -1 && s.i === 3).concat(n < 7 ? slots.filter(s => s.side === 1 && s.i === 3) : []) : [];
    for (const s of slots) {
      const hip = new THREE.Group(); hip.position.set(s.side * 1.35, 1.25, .9 - s.i * .95); inner.add(hip);
      const yaw = s.side * (Math.PI / 2) + (s.i - 1.5) * -.42 * s.side; hip.rotation.y = yaw - Math.PI / 2 * s.side + (s.side > 0 ? Math.PI / 2 : -Math.PI / 2);
      if (missing.includes(s)) { // bandaged stub
        const st = box(.5, .5, .9, body, 0, 0, .35, hip); void st; box(.56, .3, .4, M('#f4f1e8'), 0, 0, .7, hip); hip.rotation.y = s.side > 0 ? Math.PI / 2 : -Math.PI / 2; hip.rotation.y += (s.i - 1.5) * -.42 * s.side; continue;
      }
      hip.rotation.y = (s.side > 0 ? Math.PI / 2 : -Math.PI / 2) + (s.i - 1.5) * -.42 * s.side;
      const femur = new THREE.Group(); hip.add(femur); femur.rotation.x = -.75;   // up and out (local +z = outward)
      box(.42, .42, 2.4, body, 0, 0, 1.2, femur); box(.46, .46, .35, stripe, 0, 0, 1.6, femur);
      const knee = new THREE.Group(); knee.position.z = 2.4; femur.add(knee); knee.rotation.x = 2.05;   // bend down
      box(.36, .36, 2.9, body, 0, 0, 1.45, knee); box(.4, .4, .3, stripe, 0, 0, 1.0, knee); box(.4, .4, .3, stripe, 0, 0, 2.0, knee);
      if (o.rings) { const r = mesh(new THREE.TorusGeometry(.3, .09, 6, 14), gold); r.position.z = .6; knee.add(r); }
      legs.push({ s, femur, knee, ph: s.i * 1.7 + (s.side > 0 ? 0 : Math.PI) });
    }
    inner.scale.setScalar(S);
    let last = null, walk = 0;
    return { obj: g, update(t, an = [], sh) {
      const A = follow(o, sh, g);
      if (A) { const p = g.position.clone(); if (last) { const d = p.distanceTo(last); walk = Math.min(1, walk * .8 + d * 6); } last = p; }
      let tangle = 0, sc = 1;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .6));
        if (a.n === 'tangle' && t >= a.t0) tangle = io(u);
        if (a.n === 'pop') sc *= t < a.t0 ? 0 : elastic(u);
        if (a.n === 'hide' && t >= a.t0) sc = 0; }
      for (const L of legs) {
        const w = Math.sin(t * 14 + L.ph) * .35 * walk, idle = Math.sin(t * 2.2 + L.ph) * .05;
        L.femur.rotation.x = -.75 + w + idle - tangle * .5 * Math.sin(L.ph * 3);
        L.femur.rotation.y = tangle * (L.s.side > 0 ? -1 : 1) * (.9 + .4 * Math.sin(L.ph));
        L.knee.rotation.x = 2.05 + Math.max(0, -w) * .6 + tangle * .7;
      }
      inner.position.y = .12 * walk * Math.abs(Math.sin(t * 14));
      g.scale.setScalar(Math.max(.001, sc)); g.visible = sc > .01;
    } };
  },

  web(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const R = o.r ?? 6, wm = new THREE.MeshStandardMaterial({ color: o.color || '#ffffff', emissive: '#ffffff', emissiveIntensity: .35, roughness: .6, transparent: true, opacity: .92 });
    const N = 12;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const s = box(.09, R, .05, wm, Math.sin(a) * R / 2, Math.cos(a) * R / 2, 0, inner); s.rotation.z = -a; }
    for (let k = 1; k <= 7; k++) { const r = R * k / 7.4; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
      const x0 = Math.sin(a0) * r, y0 = Math.cos(a0) * r, x1 = Math.sin(a1) * r * .97, y1 = Math.cos(a1) * r * .97;
      const len = Math.hypot(x1 - x0, y1 - y0); const s = box(len, .07, .05, wm, (x0 + x1) / 2, (y0 + y1) / 2 - .06 * r / R, 0, inner); s.rotation.z = Math.atan2(y1 - y0, x1 - x0); } }
    if (!o.vertical) { inner.rotation.x = -Math.PI / 2; inner.position.y = .06; } else inner.position.y = o.y ?? R;
    return { obj: g, update(t, an = []) {
      let sc = 1, spin = 0;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .8));
        if (a.n === 'grow') { sc *= t < a.t0 ? 0 : io(u); spin = (1 - io(u)) * 2.5; }
        if (a.n === 'hide' && t >= a.t0) sc = 0; }
      inner.scale.setScalar(Math.max(.001, sc)); inner.rotation.z = spin; g.visible = sc > .01;
    } };
  },

  cocoon(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const wm = M('#f4f4f4', { roughness: .9 }), lm = M('#cfcfd6', { roughness: .9 });
    const c = sph(1.6, wm, 0, 2.4, 0, inner, 18); c.scale.set(1, 1.35, 1);
    for (let k = 0; k < 5; k++) { const r = mesh(new THREE.TorusGeometry(1.55 + .12 * Math.sin(k), .08, 5, 22), lm); r.position.y = 1.2 + k * .55; r.rotation.x = Math.PI / 2 + .35 * Math.sin(k * 1.7); r.rotation.y = .3 * Math.cos(k); inner.add(r); }
    return { obj: g, update(t, an = [], sh) {
      follow(o, sh, g); let sc = 1;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .6)); if (a.n === 'pop') sc *= t < a.t0 ? 0 : elastic(u); if (a.n === 'hide' && t >= a.t0) sc = 0; }
      inner.scale.set(Math.max(.001, sc), Math.max(.001, sc), Math.max(.001, sc)); inner.rotation.y = t * .3; g.visible = sc > .01;
    } };
  },

  gossipboard(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 9, H = W * .68;
    box(W + .4, H + .4, .25, M('#7a4a26', { roughness: .6 }), 0, 0, -.1, g);
    const cork = textPlane(W, H, (c, w, h) => { c.fillStyle = '#c9915a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(120,70,30,.25)' : 'rgba(250,220,170,.25)'; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, { px: 128 });
    cork.position.z = .04; g.add(cork);
    const head = textPlane(W * .7, H * .17, (c, w, h) => { c.fillStyle = '#ff5fa2'; c.fillRect(0, 0, w, h); fitText(c, [o.title || 'मोहल्ले की गॉसिप'], w, h, { color: '#ffffff', maxSize: 120 }); }, { px: 320 });
    head.position.set(0, H * .38, .08); head.rotation.z = -.03; g.add(head);
    const cards = (o.cards || []).map((cd, i, arr) => {
      const cols = Math.min(3, arr.length), row = Math.floor(i / cols), col = i % cols, rows = Math.ceil(arr.length / cols);
      const cw = W / (cols + .6), chh = cw * 1.25;
      const grp = new THREE.Group(); grp.position.set((col - (cols - 1) / 2) * cw * 1.12, H * .12 - row * chh * 1.0 - (rows > 1 ? 0 : -chh * .2), .1); grp.rotation.z = (i % 2 ? .05 : -.05); g.add(grp);
      const card = textPlane(cw, chh, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
        c.fillStyle = cd.bg || '#bfe3ff'; c.fillRect(w * .08, h * .06, w * .84, h * .6);
        // blocky boy head
        const s = w * .36, x = w / 2 - s / 2, y = h * .12; c.fillStyle = cd.shirt || '#2b7bf0'; c.fillRect(w * .2, y + s * 1.02, w * .6, h * .66 - (y + s * 1.02));
        c.fillStyle = cd.face || '#c98d5e'; c.fillRect(x, y, s, s); c.fillStyle = cd.hair || '#1b120c'; c.fillRect(x, y, s, s * .25);
        c.fillStyle = '#111'; c.fillRect(x + s * .22, y + s * .45, s * .12, s * .16); c.fillRect(x + s * .66, y + s * .45, s * .12, s * .16); c.fillRect(x + s * .35, y + s * .75, s * .3, s * .06);
        fitText(c, [cd.name || ''], w, h * .14, { color: '#111', maxSize: 60 });
        c.save(); c.translate(0, h * .8); fitText(c, [cd.label || ''], w, h * .18, { color: cd.labelColor || '#e1262c', maxSize: 64 }); c.restore();
        c.translate(0, h * .66); c.save(); c.restore();
      }, { px: 256 });
      // name on the photo strip
      grp.add(card);
      const pin = sph(.12, M('#e8352e', { roughness: .3 }), 0, chh / 2 - .1, .05, grp, 8); void pin;
      return grp;
    });
    const stamp = textPlane(2.4, 1.3, (c, w, h) => { c.strokeStyle = '#e1262c'; c.lineWidth = 16; c.strokeRect(10, 10, w - 20, h - 20); fitText(c, [o.scoreText || '2/10'], w, h, { color: '#e1262c', maxSize: 160 }); }, { px: 256 });
    stamp.material.transparent = true; stamp.visible = false; g.add(stamp);
    return { obj: g, update(t, an = []) {
      cards.forEach(cg => { cg.scale.setScalar(1); cg.position.z = .1; });
      stamp.visible = false;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .6)), p = a.p || {};
        if (a.n === 'pop' && cards[p.i ?? 0] && u < 1) { const k = 1 + .25 * Math.sin(Math.PI * u); cards[p.i ?? 0].scale.setScalar(k); cards[p.i ?? 0].position.z = .4; }
        if (a.n === 'score') { const cg = cards[p.i ?? cards.length - 1]; if (cg) { stamp.visible = true; stamp.position.set(cg.position.x, cg.position.y - .3, .5); stamp.rotation.z = -.25; stamp.scale.setScalar(Math.max(.001, 2.4 - 1.4 * elastic(u))); } }
        if (a.n === 'hide') g.visible = false; }
    } };
  },

  doorsign(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4.2, H = W * .8;
    const p = textPlane(W, H, (c, w, h) => {
      c.fillStyle = '#ffd1e6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff3b8b'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
      c.save(); fitText(c, String(o.text || 'गर्ल्स ओनली\nस्लीपओवर!').split('\n'), w, h * .55, { color: '#e1262c', maxSize: 120 }); c.restore();
      // crossed boy icon
      const cx = w / 2, cy = h * .72, r = h * .14; c.fillStyle = '#2b7bf0'; c.fillRect(cx - r * .45, cy - r * .7, r * .9, r * .9); c.fillRect(cx - r * .7, cy + r * .1, r * 1.4, r * .7);
      c.strokeStyle = '#e1262c'; c.lineWidth = r * .22; c.beginPath(); c.arc(cx, cy, r * 1.15, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(cx - r * .8, cy - r * .8); c.lineTo(cx + r * .8, cy + r * .8); c.stroke();
      c.save(); c.translate(0, h * .88); fitText(c, [o.sub || 'लड़कों का आना मना है'], w, h * .11, { color: '#111', maxSize: 60 }); c.restore();
    }, { px: 360 });
    g.add(p); return { obj: g };
  },

  crownprop(o = {}) {   // golden crown lying on the ground (at), tipped over
    const g = new THREE.Group(); const gold = M('#f2c230', { metalness: .7, roughness: .25 }); const inner = new THREE.Group(); g.add(inner);
    cyl(.9, .9, .6, gold, 0, .3, 0, inner, 16);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = mesh(new THREE.ConeGeometry(.22, .6, 4), gold); sp.position.set(Math.cos(a) * .82, .85, Math.sin(a) * .82); inner.add(sp);
      sph(.1, M('#e8152e', { roughness: .2 }), Math.cos(a) * .9, .35, Math.sin(a) * .9, inner, 6); }
    inner.rotation.z = 1.25; inner.position.y = .9; inner.scale.setScalar(o.scale ?? 1);
    return { obj: g };
  },
  pillow(o = {}) { const g = new THREE.Group(); const p = rb(1.4, .5, 1.0, .22, M(o.color || '#ffffff', { roughness: 1 })); g.add(p); return { obj: g, hold: { pos: [0, .2, .4], rot: [0, 0, 0] } }; },
  lipstick() { const g = new THREE.Group(); cyl(.1, .1, .35, M('#d9b24a', { metalness: .7, roughness: .3 }), 0, 0, 0, g, 10); cyl(.07, .08, .22, M('#d4143a', { roughness: .3 }), 0, .28, 0, g, 10); return { obj: g, hold: { pos: [0, 0, .3], rot: [-1.2, 0, 0] } }; },
});
