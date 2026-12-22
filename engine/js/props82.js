// Ep 82 "Dadi ki battery" props.
// batt82  : chest battery that rides a torso (o.follow). o.v start %, o.s size. anims set {v,dur}, pulse {dur}, hide, show.
// stream82: glowing charge flowing o.from -> o.to (cast names, chest to chest; or o.toAt / o.fromAt points). anim flow {dur}.
// achar82 : glass pickle jar, cloth lid, label. o.fill 0..1, o.s, o.note (slip stuck under the base). note82: big handwritten slip (o.lines, o.scale).
// photo82 : garlanded framed photo of an old man. thali82: steel thali with roti, dal, sabzi, achar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const chest = (A, p, q, dz = .62) => { A.c.upper.updateMatrixWorld(true); p.set(0, 1.12, dz); A.c.upper.localToWorld(p); if (q) A.c.upper.getWorldQuaternion(q); return p; };
Object.assign(PROPS, {
  batt82(o = {}) {
    const g = new THREE.Group(), inn = new THREE.Group(); g.add(inn); const S = o.s ?? 1;
    inn.add(mesh(new RoundedBoxGeometry(1.62, .9, .2, 3, .1), M('#1c1f26', { roughness: .4 }))); box(.14, .42, .16, M('#cfd4da', { metalness: .5, roughness: .4 }), .87, 0, 0, inn);
    const cv = document.createElement('canvas'); cv.width = 460; cv.height = 240; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .75, roughness: .6 }); const p = mesh(new THREE.PlaneGeometry(1.46, .76), m, false); p.position.z = .106; inn.add(p);
    const P = new THREE.Vector3(), Q = new THREE.Quaternion(); let key = '';
    return { obj: g, update(t, an = [], sh) {
      let v = o.v ?? 100, vis = true, pu = 0; for (const a of an) { if (t < a.t0) continue; const u = c01((t - a.t0) / (a.dur || .6)); if (a.n === 'set') v += ((a.p.v ?? v) - v) * io(u); if (a.n === 'pulse' && u < 1) pu = Math.sin(Math.PI * u); if (a.n === 'hide') vis = false; if (a.n === 'show') vis = true; }
      v = Math.round(v); const k = v + (fontOK() ? 'f' : 'n'); if (k !== key) { key = k; c.fillStyle = v <= 0 ? '#3a3d44' : '#20242c'; c.fillRect(0, 0, 460, 240); const col = v > 50 ? '#22c75a' : v > 20 ? '#ffb81f' : '#ff2f3d'; c.fillStyle = col; const w = v <= 0 ? 0 : Math.max(12, 436 * v / 100); c.fillRect(12, 12, w, 216); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "900 128px 'BS Black', Arial"; c.lineWidth = 16; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(v + '%', 230, 126); c.fillStyle = '#fff'; c.fillText(v + '%', 230, 126); tx.needsUpdate = true; }
      const A = sh?.actors?.[o.follow]; if (A) { chest(A, P, Q); if (o.spin != null) { inn.rotation.order = 'ZXY'; inn.rotation.set((o.lean ?? 0) * Math.PI / 180, 0, o.spin * Math.PI / 180); P.y += o.lift ?? 0; } const sc = (A.c.root?.scale?.x ?? 1); if (g.parent) { g.parent.updateMatrixWorld(true); g.parent.worldToLocal(P); } g.position.copy(P); g.quaternion.copy(Q); g.scale.setScalar(S * sc * (1 + .14 * pu)); } g.visible = vis;
    } };
  },
  stream82(o = {}) {
    const g = new THREE.Group(), N = o.n ?? 16, mt = new THREE.MeshBasicMaterial({ color: o.color || '#7dffb0' }), B = []; for (let i = 0; i < N; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.07 + .03 * (i % 3), 10, 8), mt); g.add(s); B.push(s); }
    const a0 = new THREE.Vector3(), b0 = new THREE.Vector3();
    return { obj: g, update(t, an = [], sh) {
      const f = an.find(a => a.n === 'flow'); g.visible = !!f && t >= f.t0 && t <= f.t0 + (f.dur || 2) + .7; if (!g.visible) return; const get = (n, at, v) => at ? v.set(...at) : sh?.actors?.[n] ? chest(sh.actors[n], v, null, .85) : v; get(o.from, o.fromAt, a0); get(o.to, o.toAt, b0);
      B.forEach((s, i) => { const x = (t - f.t0) / .7 - i / N, k = Math.floor(x), u = x - k; s.visible = x >= 0 && (f.t0 + (k + i / N) * .7) <= f.t0 + (f.dur || 2); s.position.lerpVectors(a0, b0, u); s.position.y += Math.sin(Math.PI * u) * (o.arc ?? .7) + .12 * Math.sin(i * 2.3); s.position.z += .12 * Math.cos(i * 1.9) + (o.dz || 0); });
    } };
  },
  achar82(o = {}) {
    const g = new THREE.Group(), i = new THREE.Group(); g.add(i); i.scale.setScalar(o.s ?? 1); if (o.at) g.position.set(...o.at); if (o.tilt) i.rotation.set(...o.tilt.map(d => d * Math.PI / 180)); const f = o.fill ?? 1;
    if (f > 0) { cyl(.5, .5, 1.15 * f, M('#c4651a', { roughness: .5 }), 0, -.62 + .575 * f, 0, i, 24); for (let k = 0; k < 14; k++) sph(.13, M(k % 3 ? '#6f8f1e' : '#b3261a'), .42 * Math.cos(k * 2.4), -.55 + 1.05 * f * ((k * .37) % 1), .42 * Math.sin(k * 2.4), i, 8); }
    const gl = cyl(.58, .58, 1.4, new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: f > 0 ? .16 : .42, roughness: .1 }), 0, 0, 0, i, 28); gl.castShadow = false; cyl(.6, .6, .1, M('#bcd6e2'), 0, -.7, 0, i, 28); cyl(.5, .62, .34, M('#d4121f'), 0, .82, 0, i, 24); cyl(.64, .64, .08, M('#ffd21f'), 0, .68, 0, i, 24);
    if (o.note) { const n = box(.8, .03, .6, M('#fff6cf'), 0, -.77, 0, i); n.rotation.y = .2; } return { obj: g };
  },
  note82(o = {}) {
    const g = new THREE.Group(); if (o.at) g.position.set(...o.at); g.scale.setScalar(o.scale ?? 1); const cv = document.createElement('canvas'); cv.width = 900; cv.height = 760; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const p = mesh(new THREE.PlaneGeometry(5.4, 4.56), new THREE.MeshStandardMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .35, roughness: 1, side: THREE.DoubleSide }), false); g.add(p); let done = '';
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k === done) return; done = k; c.fillStyle = '#fff3c9'; c.fillRect(0, 0, 900, 760); c.strokeStyle = 'rgba(80,120,200,.35)'; c.lineWidth = 4; for (let y = 150; y < 740; y += 118) { c.beginPath(); c.moveTo(0, y); c.lineTo(900, y); c.stroke(); } c.fillStyle = 'rgba(196,101,26,.35)'; c.beginPath(); c.ellipse(770, 640, 90, 70, .4, 0, 7); c.fill(); c.fillStyle = '#1b2a7a'; c.textBaseline = 'alphabetic'; (o.lines || []).forEach((s, i) => { c.font = "700 92px 'Segoe Print','Comic Sans MS',cursive"; const w = c.measureText(s).width; if (w > 800) c.font = `700 ${92 * 800 / w}px 'Segoe Print','Comic Sans MS',cursive`; c.fillText(s, 50 + i % 2 * 12, 138 + i * 118); }); tx.needsUpdate = true; } };
  },
  photo82(o = {}) {
    const g = new THREE.Group(); if (o.at) g.position.set(...o.at); g.scale.setScalar(o.s ?? 1); box(1.9, 2.3, .14, M('#6b3f1c'), 0, 0, 0, g);
    const tx = canvasTex(320, 400, (c) => { c.fillStyle = '#bcd9ea'; c.fillRect(0, 0, 320, 400); c.fillStyle = '#8a7a5a'; c.fillRect(60, 270, 200, 130); c.fillStyle = '#c99266'; c.fillRect(85, 90, 150, 175); c.fillStyle = '#e4e4e4'; c.fillRect(80, 80, 160, 30); c.fillRect(110, 205, 100, 20); c.fillStyle = '#151515'; c.fillRect(120, 150, 16, 24); c.fillRect(184, 150, 16, 24); c.lineWidth = 7; c.strokeStyle = '#151515'; c.strokeRect(104, 138, 48, 44); c.strokeRect(168, 138, 48, 44); });
    const p = mesh(new THREE.PlaneGeometry(1.62, 2.02), new THREE.MeshStandardMaterial({ map: tx, roughness: .7 }), false); p.position.z = .08; g.add(p);
    for (let k = 0; k <= 26; k++) { const u = k / 26, x = -1.0 + 2.0 * u; sph(.12, M(k % 2 ? '#ff8c1a' : '#ffc61a'), x, 1.1 - 2.05 * Math.pow(Math.sin(Math.PI * u), .38), .2, g, 8); } return { obj: g };
  },
  thali82(o = {}) {
    const R = new THREE.Group(), g = new THREE.Group(); R.add(g); if (o.at) R.position.set(...o.at); if (o.tilt) g.rotation.set(...o.tilt.map(d => d * Math.PI / 180)); g.scale.setScalar(o.s ?? 1); const st = M('#eef2f5', { metalness: .15, roughness: .35 }); cyl(1.15, 1.0, .12, st, 0, .06, 0, g, 32); for (let k = 0; k < 3; k++) cyl(.46, .46, .05, M(k % 2 ? '#e0b277' : '#d8a565'), -.35, .16 + k * .055, .3, g, 20);
    for (const [x, z, c] of [[.5, .4, '#e0a01c'], [.55, -.4, '#3f8f2c'], [-.3, -.6, '#c4651a']]) { cyl(.32, .27, .24, st, x, .22, z, g, 18); cyl(.28, .28, .02, M(c), x, .345, z, g, 18); } return { obj: R };
  },
  // calls82: phone screen filling the shot, missed-call page. o.name, o.count, o.when, o.scale.
  calls82(o = {}) {
    const g = new THREE.Group(); if (o.at) g.position.set(...o.at); g.scale.setScalar(o.scale ?? 1); const cv = document.createElement('canvas'); cv.width = 720; cv.height = 1280; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    g.add(mesh(new RoundedBoxGeometry(4.7, 8.2, .3, 4, .25), M('#0d0f14', { roughness: .4 }))); const p = mesh(new THREE.PlaneGeometry(4.4, 7.82), new THREE.MeshStandardMaterial({ color: '#000', map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .95, roughness: 1 }), false); p.position.z = .16; g.add(p); let done = '';
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k === done) return; done = k; const F = n => { c.font = `900 ${n}px 'BS Black', Arial`; };
      const gr = c.createLinearGradient(0, 0, 0, 1280); gr.addColorStop(0, '#2a3f78'); gr.addColorStop(1, '#141c3a'); c.fillStyle = gr; c.fillRect(0, 0, 720, 1280); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(360, 300, 140, 0, 7); c.fill(); c.fillStyle = '#c58c5c'; c.fillRect(285, 245, 150, 135); c.fillStyle = '#f4f4f4'; c.beginPath(); c.roundRect(272, 205, 176, 62, 28); c.fill(); c.fillRect(272, 230, 22, 120); c.fillRect(426, 230, 22, 120);
      c.strokeStyle = '#151515'; c.lineWidth = 7; c.strokeRect(303, 292, 46, 36); c.strokeRect(371, 292, 46, 36); c.fillStyle = '#151515'; c.fillRect(320, 303, 11, 16); c.fillRect(388, 303, 11, 16); c.fillStyle = '#d4121f'; c.beginPath(); c.arc(360, 280, 8, 0, 7); c.fill(); c.beginPath(); c.arc(360, 338, 24, .15 * Math.PI, .85 * Math.PI); c.stroke();
      c.fillStyle = '#fff'; F(92); c.fillText(o.name || 'Dadi', 360, 510); c.fillStyle = '#ff3b4a'; c.beginPath(); c.roundRect(60, 590, 600, 170, 40); c.fill(); c.fillStyle = '#fff'; F(66); c.fillText(o.count || '1 missed call', 360, 678); tx.needsUpdate = true; } };
  },
});
