// Ep 35 "पलक" props. Look ref: craftee "DON'T BLINK! 😨" (DebSF45BwnL): a dark indigo/purple shadow creature with jagged
// spikes on head + shoulders, a small head with a few glowing eyes and a zig-zag grin, and a CHEST COVERED IN ~100 small
// glowing white eyes; a granite statue pedestal with a brass plaque ("ELIAS HART / THE ONE WHO NEVER SLEPT"); people
// holding their eyes open with metal clamps.
//
// eyemonster : the shadow creature (stands at `at`, faces +z; use `yaw`). o.scale (1 = ~7 units tall).
//              anims: pop (scales in, elastic), hide (gone), kneel (drops to its knees over dur), reach (right arm forward),
//              turn (yaw += p.by degrees over dur)
// statue     : granite pedestal + brass plaque (o.text / o.sub) + a grey stone king, arms out, crown, wide open eyes.
//              o.scale (whole), o.h (pedestal height, default 3.2), o.figure (king scale, 1.35). On the chowk chabutra: at [0, 1.1, 0].
// eyeclamp   : metal eyelid clamps on a cast member's face (follow: cast name); rides the head. anims: off
// clampsfloor: a scatter of dropped clamps on the ground around `at` (o.n count, o.r radius)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const elastic = u => u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -10 * u) * Math.sin((u * 10 - .75) * (2 * Math.PI) / 3) + 1;

function eyeCanvas(c, w, h, n, seed) {
  // dark purple skin with many glowing eyes (white sclera, pale-blue glow, dark pupil)
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#2a1d5c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${90 + r() * 60 | 0},${60 + r() * 40 | 0},${170 + r() * 60 | 0},.35)`; c.fillRect(r() * w, r() * h, 6 + r() * 18, 6 + r() * 18); }
  const placed = [];
  for (let k = 0; k < n * 8 && placed.length < n; k++) {
    const rx = .045 * w * (.6 + r() * .7), ry = rx * .55, x = rx + r() * (w - 2 * rx), y = ry * 2 + r() * (h - 4 * ry);
    if (placed.some(p => Math.hypot((p.x - x) / (p.rx + rx), (p.y - y) / (p.ry + ry)) < .9)) continue;
    placed.push({ x, y, rx, ry });
  }
  for (const p of placed) {
    c.save(); c.translate(p.x, p.y);
    c.fillStyle = 'rgba(120,170,255,.35)'; c.beginPath(); c.ellipse(0, 0, p.rx * 1.35, p.ry * 1.6, 0, 0, 7); c.fill();
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.ellipse(0, 0, p.rx, p.ry, 0, 0, 7); c.fill();
    c.fillStyle = '#7fb3ff'; c.beginPath(); c.arc((r() - .5) * p.rx * .5, 0, p.ry * .8, 0, 7); c.fill();
    c.fillStyle = '#0c0a1e'; c.beginPath(); c.arc((r() - .5) * p.rx * .4, 0, p.ry * .42, 0, 7); c.fill();
    c.strokeStyle = '#120c2c'; c.lineWidth = Math.max(2, p.ry * .25); c.beginPath(); c.ellipse(0, 0, p.rx, p.ry, 0, 0, 7); c.stroke();
    c.restore();
  }
}
const glowPlane = (w, h, draw, px = 512) => { const p = textPlane(w, h, draw, { px, emissiveI: .95 }); p.castShadow = false; return p; };
function spike(len, rad, mat, parent, x, y, z, rx, rz) {
  const m = mesh(new THREE.ConeGeometry(rad, len, 4), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); parent.add(m); return m;
}

Object.assign(PROPS, {
  eyemonster(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); inner.scale.setScalar(o.scale ?? 1);
    const skin = M('#3b2a86', { roughness: .45, metalness: .1, emissive: '#2a1a70', emissiveIntensity: .35 });
    const dark = M('#1f1550', { roughness: .5, emissive: '#160d3e', emissiveIntensity: .3 });
    const spk = M('#5a46c8', { roughness: .35, emissive: '#3c2aa8', emissiveIntensity: .5 });
    const body = new THREE.Group(); inner.add(body);
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * .62, 2.6, 0); body.add(hip);
      box(1.0, 1.4, 1.0, skin, 0, -.7, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -1.4; hip.add(knee);
      box(.95, 1.25, .95, dark, 0, -.62, 0, knee); box(1.1, .3, 1.35, dark, 0, -1.1, .15, knee);
      legs.push({ hip, knee });
    }
    const torso = new THREE.Group(); torso.position.y = 2.6; body.add(torso);
    const t = rb(2.6, 2.9, 1.4, .25, skin); t.position.y = 1.45; torso.add(t);
    const chest = glowPlane(2.4, 2.7, (c, w, h) => eyeCanvas(c, w, h, 95, 11), 640); chest.position.set(0, 1.45, .72); torso.add(chest);
    const back = glowPlane(2.4, 2.7, (c, w, h) => eyeCanvas(c, w, h, 40, 5), 384); back.position.set(0, 1.45, -.72); back.rotation.y = Math.PI; torso.add(back);
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) spike(1.0 + i * .25, .2, spk, torso, sx * (1.15 + i * .1), 2.9 + i * .05, -.3 + i * .18, -.5 + i * .25, -sx * (.7 + i * .15));
    const neck = new THREE.Group(); neck.position.y = 2.95; torso.add(neck);
    const head = rb(1.45, 1.35, 1.3, .22, skin); head.position.y = .72; neck.add(head);
    const face = glowPlane(1.36, 1.24, (c, w, h) => {
      c.fillStyle = '#3b2a86'; c.fillRect(0, 0, w, h);
      const E = [[.3, .22, .085], [.5, .13, .07], [.7, .22, .085], [.36, .44, .09], [.64, .44, .09]];
      for (const [x, y, r] of E) { c.fillStyle = 'rgba(140,190,255,.45)'; c.beginPath(); c.arc(x * w, y * h, r * w * 1.45, 0, 7); c.fill();
        c.fillStyle = '#f6f9ff'; c.beginPath(); c.ellipse(x * w, y * h, r * w, r * w * .72, 0, 0, 7); c.fill();
        c.fillStyle = '#0c0a1e'; c.beginPath(); c.arc(x * w, y * h, r * w * .38, 0, 7); c.fill(); }
      c.fillStyle = '#0a0718'; c.beginPath(); c.moveTo(w * .26, h * .68);
      for (let i = 0; i <= 8; i++) c.lineTo(w * (.26 + i * .06), h * (i % 2 ? .78 : .68));
      for (let i = 8; i >= 0; i--) c.lineTo(w * (.26 + i * .06), h * (i % 2 ? .88 : .8)); c.closePath(); c.fill();
      c.fillStyle = '#e8ecff'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(w * (.27 + i * .06), h * .69); c.lineTo(w * (.29 + i * .06), h * .76); c.lineTo(w * (.32 + i * .06), h * .69); c.fill(); }
    }, 256);
    face.position.set(0, .72, .66); neck.add(face);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .32; spike(.9 + (3 - Math.abs(i - 3)) * .22, .14, spk, neck, Math.sin(a) * .55, 1.45 + Math.cos(a) * .1, -.1, -.25, -a * 1.1); }
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 1.55, 2.5, 0); torso.add(sh);
      box(.8, 2.0, .8, skin, 0, -1.0, 0, sh);
      const el = new THREE.Group(); el.position.y = -2.0; sh.add(el);
      box(.72, 1.9, .72, dark, 0, -.95, 0, el); box(.9, .5, .9, dark, 0, -2.0, 0, el);
      for (let i = 0; i < 3; i++) spike(.7, .09, spk, el, (i - 1) * .28, -2.55, .1, Math.PI + .2, 0);
      arms.push({ sh, el, sx });
    }
    const glows = [chest.material, back.material, face.material];
    return { obj: g, update(tt, an = []) {
      let sc = an.some(a => a.n === 'pop') ? 0 : 1, kneel = 0, reach = 0, turn = 0;
      for (const a of an) { const u = clamp01((tt - a.t0) / (a.dur || .6));
        if (a.n === 'pop' && tt >= a.t0) sc = elastic(u);
        if (a.n === 'hide' && tt >= a.t0) sc = 0;
        if (a.n === 'kneel' && tt >= a.t0) kneel = io(u);
        if (a.n === 'reach' && tt >= a.t0) reach = io(u);
        if (a.n === 'turn' && tt >= a.t0) turn += io(u) * (a.p?.by ?? 180); }
      const br = Math.sin(tt * 1.7) * .05;
      for (const L of legs) { L.hip.rotation.x = -kneel * 1.45; L.knee.rotation.x = kneel * 1.75; }
      body.position.y = -kneel * 1.5; torso.rotation.x = kneel * .3 + br * .3;
      neck.rotation.x = kneel * .2 + Math.sin(tt * 1.1) * .06; neck.rotation.z = Math.sin(tt * .8) * .08;
      for (const A of arms) { A.sh.rotation.z = A.sx * .12; A.sh.rotation.x = -.15 - reach * (A.sx > 0 ? 1.3 : .2) - kneel * .3 + br; A.el.rotation.x = -.25 - reach * .3; }
      for (const m of glows) m.emissiveIntensity = .85 + Math.sin(tt * 3.1) * .12;
      inner.rotation.y = turn * Math.PI / 180;
      g.scale.setScalar(Math.max(.001, sc)); g.visible = sc > .01;
    } };
  },

  statue(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); inner.scale.setScalar(o.scale ?? 1);
    const H = o.h ?? 3.2;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d'); cx.fillStyle = '#5d6a86'; cx.fillRect(0, 0, 256, 256);
    let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const v = r(); cx.fillStyle = v < .4 ? '#7e8aa6' : v < .7 ? '#48536c' : '#a8b2c6'; cx.fillRect(r() * 256, r() * 256, 2 + r() * 3, 2 + r() * 3); }
    const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(2, 2);
    const granite = new THREE.MeshStandardMaterial({ map: gt, roughness: .9 });
    const ped = rb(5.4, H, 4.2, .2, granite); ped.position.y = H / 2; inner.add(ped);
    const cap = rb(6.0, .45, 4.8, .12, granite); cap.position.y = H + .22; inner.add(cap);
    const base = rb(6.2, .4, 5.0, .12, granite); base.position.y = .2; inner.add(base);
    box(3.6, 1.55, .1, M('#6e4c14', { metalness: .6, roughness: .35 }), 0, H * .56, 2.12, inner);
    const pl = textPlane(3.4, 1.38, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9b6f22'); gr.addColorStop(.5, '#c99b3e'); gr.addColorStop(1, '#8a5f1c'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#f0cf7a'; c.lineWidth = h * .03; c.strokeRect(h * .05, h * .05, w - h * .1, h * .9);
      c.save(); c.translate(0, h * .06); fitText(c, [o.text || 'राजा जागेश्वर'], w, h * .52, { color: '#fff0c4', maxSize: 120 }); c.restore();
      c.fillStyle = '#f0cf7a'; c.fillRect(w * .2, h * .6, w * .6, h * .015);
      c.save(); c.translate(0, h * .6); fitText(c, [o.sub || 'जो कभी नहीं सोया'], w, h * .36, { color: '#ffe7a8', maxSize: 70 }); c.restore();
    }, { px: 300, emissiveI: .25 });
    pl.position.set(0, H * .56, 2.18); inner.add(pl);
    const st = M(o.stone || '#9aa1ae', { roughness: .85 }), st2 = M('#7d8493', { roughness: .9 });
    const k = new THREE.Group(); k.position.y = H + .45; inner.add(k); k.scale.setScalar(o.figure ?? 1.35);
    for (const sx of [-1, 1]) box(.9, 2.0, .9, st2, sx * .5, 1.0, 0, k);
    const tor = rb(2.1, 2.1, 1.1, .12, st); tor.position.y = 3.05; k.add(tor);
    box(2.2, .3, 1.15, st2, 0, 2.2, 0, k);
    for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * 1.25, 3.85, 0); a.rotation.z = sx * 1.25; k.add(a); box(.75, 2.0, .75, st, 0, -1.0, 0, a); box(.7, .6, .7, st2, 0, -2.2, 0, a); }
    const hd = rb(1.3, 1.25, 1.25, .2, st); hd.position.y = 4.75; k.add(hd);
    const fc = textPlane(1.2, 1.1, (c, w, h) => { c.fillStyle = '#9aa1ae'; c.fillRect(0, 0, w, h);
      for (const x of [.32, .68]) { c.fillStyle = '#f4f4ee'; c.beginPath(); c.arc(x * w, h * .42, w * .14, 0, 7); c.fill(); c.strokeStyle = '#c23b3b'; c.lineWidth = 3;
        for (let i = 0; i < 5; i++) { const a = i * 1.25; c.beginPath(); c.moveTo(x * w + Math.cos(a) * w * .13, h * .42 + Math.sin(a) * w * .13); c.lineTo(x * w + Math.cos(a) * w * .07, h * .42 + Math.sin(a) * w * .07); c.stroke(); }
        c.fillStyle = '#1a1a22'; c.beginPath(); c.arc(x * w, h * .42, w * .05, 0, 7); c.fill(); }
      c.fillStyle = '#5c6270'; c.fillRect(w * .36, h * .74, w * .28, h * .05);
      c.fillStyle = '#6c7280'; c.fillRect(w * .18, h * .2, w * .24, h * .05); c.fillRect(w * .58, h * .2, w * .24, h * .05);
    }, { px: 200 });
    fc.position.set(0, 4.75, .64); k.add(fc);
    const gold = M('#c9a13a', { metalness: .5, roughness: .35 });
    cyl(.62, .66, .35, gold, 0, 5.55, 0, k, 14);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const c = mesh(new THREE.ConeGeometry(.14, .45, 4), gold); c.position.set(Math.cos(a) * .58, 5.9, Math.sin(a) * .58); k.add(c); }
    return { obj: g };
  },

  eyeclamp(o = {}) {
    const g = new THREE.Group(); const rig = new THREE.Group(); rig.name = 'eyeclamp';
    const steel = M('#c9cfd8', { metalness: .85, roughness: .25 }), dk = M('#555b66', { metalness: .7, roughness: .35 });
    for (const sx of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(.12, .025, 6, 18), steel); ring.position.set(sx * .22, .7, .64); rig.add(ring);
      for (const sy of [-1, 1]) box(.12, .035, .08, steel, sx * .22, .7 + sy * .14, .66, rig);
      const arm = box(.04, .04, .45, dk, sx * .45, .7, .45, rig); arm.rotation.y = sx * .5;
    }
    box(.3, .04, .04, steel, 0, .7, .68, rig);
    let host = null;
    return { obj: g, update(t, an, sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      if (host !== A.c.neck) { const old = A.c.neck.getObjectByName('eyeclamp'); if (old && old !== rig) old.parent.remove(old); A.c.neck.add(rig); host = A.c.neck; }
      let off = false; for (const a of an || []) if (a.n === 'off' && t >= a.t0) off = true;
      rig.visible = !off && A.c.root.visible;
    } };
  },

  clampsfloor(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 14, Rr = o.r ?? 5;
    const steel = M('#c9cfd8', { metalness: .85, roughness: .25 });
    let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const c = new THREE.Group(); const a = r() * Math.PI * 2, d = Math.sqrt(r()) * Rr; c.position.set(Math.cos(a) * d, .05, Math.sin(a) * d); c.rotation.y = r() * 6.3; g.add(c);
      for (const sx of [-1, 1]) { const ring = mesh(new THREE.TorusGeometry(.2, .035, 6, 16), steel); ring.rotation.x = Math.PI / 2; ring.position.x = sx * .28; c.add(ring); }
      box(.4, .05, .05, steel, 0, .02, 0, c);
    }
    return { obj: g };
  },
});
