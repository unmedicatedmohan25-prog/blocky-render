// Ep 34 "तेज़ दादी" props. Look ref (craftee): "The Older You Get, The Faster You Move" (orange cat-hood kid, grandma tied to an armchair
// with rainbow ropes, 11:58 wall clock, October calendar with a circled "100", white speed-line WHOOSH, A+ notebook, aces on the floor).
//
// cathood   : red-orange hood with two cat ears around a cast member's head, face stays open (follow: cast name; o.color, o.inner)
// ropewrap  : rainbow rope bands around a cast member's torso (follow: cast name; o.y = band centre height, o.w width, o.d depth)
// daycal    : wall calendar page; o.title month, o.day circled day, o.label text in the circle (default 100), o.w width
// wallclock : big wall clock, fixed time o.h/o.m; anim `tick` adds one minute (58 -> 59); o.r radius
// burst     : white WHOOSH burst of speed lines in all directions (anim `pop` at t0, lives o.life s; hidden otherwise). follow: cast name
// dust      : trailing dust puffs behind a moving cast member (follow: cast name; o.color)
// cards     : playing cards lying flat in a row; o.cards = ['A♠','A♥',..]; o.s card scale
// notebook  : lined notebook page with neat handwriting + red A+ ; o.s scale; flat, or standing (o.stand)
// shoepair  : pair of shoes with laced bows (o.color)
// tiffin    : steel tiffin with a laddoo on top (steam); o.s scale
// pantspile : crumpled pants around ankles (anim `show` at t0; hidden before). o.color
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function follow(o, sh, g) {
  const A = o.follow && sh?.actors?.[o.follow]; if (!A) return null;
  A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q);
  g.position.copy(_v); g.quaternion.copy(_q); g.scale.setScalar(A.c.root.scale?.x || 1); return A;
}

Object.assign(PROPS, {
  cathood(o = {}) {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const col = M(o.color || '#ff4b12', { roughness: .85 }), ins = M(o.inner || '#ffb1a0', { roughness: .9 });
    box(2.12, 2.1, .34, col, 0, 0, -.86, inner);
    for (const s of [-1, 1]) box(.3, 2.05, 1.9, col, s * 1.02, 0, -.05, inner);
    box(2.3, .32, 1.95, col, 0, 1.0, -.02, inner);
    for (const s of [-1, 1]) {
      const e = mesh(new THREE.ConeGeometry(.62, 1.0, 4), col); e.rotation.set(0, Math.PI / 4, -s * .18); e.scale.z = .55; e.position.set(s * .8, 1.62, -.1); inner.add(e);
      const e2 = mesh(new THREE.ConeGeometry(.34, .6, 4), ins); e2.rotation.set(0, Math.PI / 4, -s * .18); e2.scale.z = .4; e2.position.set(s * .8, 1.5, .08); inner.add(e2);
    }
    inner.position.y = o.y ?? 4.55;
    return { obj: g, update(t, an = [], sh) { follow(o, sh, g); } };
  },

  ropewrap(o = {}) {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const C = ['#ff3b30', '#ff9500', '#ffd60a', '#34c759', '#0a84ff', '#bf5af2'], W = o.w ?? 2.05, D = o.d ?? 1.25;
    C.forEach((c, i) => box(W, .2, D, M(c, { roughness: .6 }), 0, (i - 2.5) * .22, 0, inner));
    inner.position.set(0, o.y ?? 2.7, o.z ?? 0);
    return { obj: g, update(t, an = [], sh) { follow(o, sh, g); let vis = true; for (const a of an) if (t >= a.t0) { if (a.n === 'hide') vis = false; if (a.n === 'show') vis = true; } g.visible = vis; } };
  },

  daycal(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 3.6, H = W * 1.3; const day = o.day ?? 17;
    const p = textPlane(W, H, (c, w, h) => {
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8302a'; c.fillRect(0, 0, w, h * .14);
      c.save(); fitText(c, [o.title || 'OCTOBER'], w, h * .14, { color: '#fff', maxSize: 90 }); c.restore();
      const x0 = w * .05, y0 = h * .19, cw = w * .9 / 7, ch = h * .78 / 4.3;
      for (let d = 1; d <= 28; d++) { const i = d - 1, x = x0 + (i % 7) * cw, y = y0 + Math.floor(i / 7) * ch;
        c.strokeStyle = '#d6d0c2'; c.lineWidth = 2; c.strokeRect(x, y, cw, ch);
        const fs = Math.round(Math.min(ch * .5, cw * .44));
        c.fillStyle = '#1b1b1b'; c.font = `900 ${fs}px 'BS Black', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (d !== day) c.fillText(String(d), x + cw / 2, y + ch / 2);
        else { c.fillStyle = '#e8302a'; c.fillText(String(o.label ?? d), x + cw / 2, y + ch / 2);
          c.strokeStyle = '#e8302a'; c.lineWidth = 7; c.beginPath(); c.ellipse(x + cw / 2, y + ch / 2, cw * .46, ch * .44, 0, 0, Math.PI * 2); c.stroke(); }
      }
    }, { px: 512 });
    box(W + .16, H + .16, .1, M('#3a2a1c'), 0, 0, -.06, g); g.add(p);
    return { obj: g };
  },

  wallclock(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 1.8;
    cyl(R + .2, R + .2, .3, M('#16181f', { metalness: .3 }), 0, 0, 0, g, 48).rotation.x = Math.PI / 2;
    const face = textPlane(R * 2, R * 2, (cx, w, h) => { cx.fillStyle = '#f4f4fb'; cx.beginPath(); cx.arc(w / 2, h / 2, w / 2, 0, 7); cx.fill(); cx.fillStyle = '#111';
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; cx.save(); cx.translate(w / 2 + Math.sin(a) * w * .41, h / 2 - Math.cos(a) * h * .41); cx.rotate(a); cx.fillRect(-w * .014, -h * .05, w * .028, h * .1); cx.restore(); } }, { px: 384 });
    face.position.z = .16; g.add(face);
    const hand = (len, wd, col, z) => { const p = new THREE.Group(); p.position.z = z; g.add(p); box(wd, len, .05, M(col), 0, len / 2 - .15, 0, p); return p; };
    const hr = hand(R * .55, .16, '#111', .2), mn = hand(R * .85, .1, '#111', .23); sph(.12, M('#e8202a'), 0, 0, .27, g, 8);
    return { obj: g, update(t, an = []) {
      let m = o.m ?? 58; for (const a of an) if (t >= a.t0) { if (a.n === 'tick') m += 1; if (a.n === 'set' && a.m != null) m = a.m; }
      const h = o.h ?? 11; mn.rotation.z = -(m / 60) * 6.283; hr.rotation.z = -((h % 12) + m / 60) / 12 * 6.283;
    } };
  },

  burst(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 28, lines = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.MeshBasicMaterial({ color: i % 5 === 0 ? '#ffe9a0' : '#ffffff', transparent: true, opacity: 1, depthWrite: false });
      const L = .9 + ((i * 37) % 10) / 10 * 1.6; const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, L), m);
      const a = Math.acos(1 - 2 * ((i * 0.618) % 1)), b = i * 2.399; const d = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.cos(a) * .8, Math.sin(a) * Math.sin(b)).normalize();
      l.userData = { d }; l.lookAt(d); g.add(l); lines.push(l);
    }
    const star = []; for (let i = 0; i < 4; i++) { const s = mesh(new THREE.OctahedronGeometry(.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); g.add(s); star.push(s); }
    g.visible = false;
    return { obj: g, update(t, an = [], sh) {
      if (follow(o, sh, g)) g.position.y += o.y ?? 2.6; let k = -1;
      for (const a of an) { const life = a.dur || o.life || .9; if (a.n === 'pop' && t >= a.t0 && t < a.t0 + life) k = (t - a.t0) / life; }
      g.visible = k >= 0; if (k < 0) return; const e = 1 - Math.pow(1 - k, 2);
      lines.forEach(l => { l.position.copy(l.userData.d).multiplyScalar(.5 + e * 3.2 * (o.size ?? 1)); l.material.opacity = 1 - k * k; });
      star.forEach((s, i) => { const r = .4 + e * 1.8; s.position.set(Math.cos(i * 1.57 + k * 3) * r, Math.sin(i * 1.57 + k * 3) * r, .3); s.material.opacity = 1 - k; s.scale.setScalar(1 + e); });
    } };
  },

  dust(o = {}) {
    const g = new THREE.Group(), puffs = [];
    for (let i = 0; i < 9; i++) puffs.push(sph(.4, new THREE.MeshBasicMaterial({ color: o.color || '#d9bd8a', transparent: true, opacity: .5, depthWrite: false }), 0, 0, 0, g, 8));
    return { obj: g, update(t, an = [], sh) {
      follow(o, sh, g); let on = !o.hidden; for (const a of an) if (t >= a.t0) { if (a.n === 'off') on = false; if (a.n === 'on') on = true; } g.visible = on;
      puffs.forEach((s, i) => { const k = (t * 1.8 + i / puffs.length) % 1; s.position.set(Math.sin(i * 2.1) * .5, .3 + k * 1.1, -.6 - k * 3.2); s.scale.setScalar(.7 + k * 1.8); s.material.opacity = .55 * (1 - k); });
    } };
  },

  cards(o = {}) {
    const g = new THREE.Group(), list = o.cards || ['A♠', 'A♥', 'A♦', 'A♣'], S = o.s ?? 1;
    list.forEach((txt, i) => {
      const red = /[♥♦]/.test(txt), p = textPlane(.62 * S, .88 * S, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#999'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
        c.fillStyle = red ? '#d41f2a' : '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${Math.round(h * .34)}px 'BS Black', sans-serif`; c.fillText(txt[0], w * .5, h * .3); c.font = `${Math.round(h * .42)}px sans-serif`; c.fillText(txt.slice(1), w * .5, h * .68); }, { px: 160 });
      p.material.side = THREE.DoubleSide; if (o.stand) { p.position.set((i - (list.length - 1) / 2) * .7 * S, .44 * S, 0); p.rotation.z = (i - (list.length - 1) / 2) * -.14; }
      else { p.rotation.x = -Math.PI / 2; p.rotation.z = (i - 1.5) * .12; p.position.set((i - (list.length - 1) / 2) * .7 * S, .02 + i * .004, 0); }
      g.add(p);
    });
    return { obj: g, hold: { pos: [0, -.2, .5], rot: [0, 0, 0] } };
  },

  notebook(o = {}) {
    const g = new THREE.Group(), S = o.s ?? 1;
    const p = textPlane(1.5 * S, 2.0 * S, (c, w, h) => { c.fillStyle = '#fbf8ee'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b9c9e8'; c.lineWidth = 2; for (let y = h * .14; y < h; y += h * .06) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.strokeStyle = '#e07a7a'; c.beginPath(); c.moveTo(w * .12, 0); c.lineTo(w * .12, h); c.stroke(); c.strokeStyle = '#223a8a'; c.lineWidth = 3; c.lineCap = 'round';
      for (let r = 0; r < 13; r++) { const y = h * .13 + r * h * .06; c.beginPath(); let x = w * .17; c.moveTo(x, y); while (x < w * (.86 - (r % 3) * .07)) { x += w * .02; c.lineTo(x, y - 8 * Math.abs(Math.sin(x * .25 + r))); } c.stroke(); }
      c.fillStyle = '#d41f2a'; c.font = `900 ${Math.round(h * .1)}px 'BS Black', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A+', w * .8, h * .065); c.strokeStyle = '#d41f2a'; c.lineWidth = 5; c.beginPath(); c.ellipse(w * .8, h * .065, w * .14, h * .055, 0, 0, 7); c.stroke(); }, { px: 480 });
    p.material.side = THREE.DoubleSide; if (!o.stand) { p.rotation.x = -Math.PI / 2; p.position.y = .03; } g.add(p);
    return { obj: g };
  },

  shoepair(o = {}) {
    const g = new THREE.Group(), c = M(o.color || '#e8352e', { roughness: .7 });
    for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.x = s * .5; g.add(sh);
      const b = rb(.6, .4, 1.2, .14, c); b.position.set(0, .2, 0); sh.add(b); const top = rb(.55, .3, .6, .1, M('#ffffff')); top.position.set(0, .5, -.1); sh.add(top);
      box(.4, .05, .08, M('#fff'), 0, .66, .12, sh); for (const k of [-1, 1]) { const bow = rb(.22, .1, .12, .04, M('#fff')); bow.position.set(k * .14, .72, .12); bow.rotation.z = k * .5; sh.add(bow); } }
    g.scale.setScalar(o.s ?? 1); return { obj: g };
  },

  tiffin(o = {}) {
    const g = new THREE.Group(), st = M('#cfd5db', { metalness: .85, roughness: .25 });
    for (let i = 0; i < 3; i++) cyl(.62, .62, .36, st, 0, .2 + i * .38, 0, g, 24); cyl(.62, .62, .06, M('#8f99a3', { metalness: .8, roughness: .3 }), 0, 1.36, 0, g, 24);
    sph(.34, M('#f2a21c', { roughness: .8 }), 0, 1.68, 0, g, 14); for (let i = 0; i < 6; i++) sph(.05, M('#d77a10'), Math.cos(i * 1.05) * .28, 1.72 + Math.sin(i * 2) * .1, Math.sin(i * 1.05) * .28, g, 5);
    const steam = []; for (let i = 0; i < 4; i++) steam.push(sph(.1, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .4, depthWrite: false }), 0, 2.1, 0, g, 6));
    g.scale.setScalar(o.s ?? 1);
    return { obj: g, update(t) { steam.forEach((s, i) => { const k = (t * .8 + i / 4) % 1; s.position.set(Math.sin(i * 2 + k * 4) * .12, 2.0 + k * 1.1, 0); s.material.opacity = .4 * (1 - k); s.scale.setScalar(1 + k); }); } };
  },

  pantspile(o = {}) {
    const g = new THREE.Group(), c = M(o.color || '#2b3a6b', { roughness: .95 });
    for (const s of [-1, 1]) { const l = rb(.62, .46, .8, .18, c); l.position.set(s * .42, .24, .04); l.rotation.y = s * .25; g.add(l); }
    box(1.4, .08, .12, M('#6b4a2a'), 0, .5, .1, g);
    return { obj: g, update(t, an = []) { let vis = !an.some(a => a.n === 'show'); for (const a of an) if (a.n === 'show' && t >= a.t0) vis = true; g.visible = vis; } };
  },
});
