// Ep 81 "Gaali pe GST" props.
// gstboard81: floating rupee meter over a head (o.on, o.dy, o.dx, o.scale, o.v, o.label). Indian digit grouping. anims pop, set {v,dur,plus}, buzz.
// receipt81 : GST slip that prints downward (o.lines [[left,right],...], o.big bottom line). o.on+o.dx/o.dy or o.at. o.scale. anim print {dur}.
// bill81    : huge bill: hangs from o.at (hands height o.h) to the ground, then unrolls along +z for o.len. o.total text. anim unroll {dur}.
// file81    : maroon GST file (holdable).
// rec81     : big audio player card (o.title, o.sub). anims pop, play.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const a = 1.70158, b = a + 1; return 1 + b * Math.pow(u - 1, 3) + a * Math.pow(u - 1, 2); };
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const inr = v => '\u20B9' + Math.round(v).toLocaleString('en-IN');
const F = (c, px) => { c.font = `900 ${px}px 'BS Black', Arial`; };
function fit(c, txt, x, y, px, max) { F(c, px); const w = c.measureText(txt).width; if (w > max) F(c, px * max / w); c.fillText(txt, x, y); }
function canv(W, H, cw, ch, emi = .95) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: tx, alphaMap: null, map: tx, emissiveIntensity: emi, roughness: 1, transparent: true, side: THREE.DoubleSide });
  return { p: mesh(new THREE.PlaneGeometry(W, H), m, false), cx, tx, m, cw, ch };
}
function follow(g, o, sh, dy) { const h = o.on && sh?.actors?.[o.on]?.c.head; if (!h) return; h.updateMatrixWorld(true); const p = new THREE.Vector3(); h.getWorldPosition(p); p.x += o.dx || 0; p.y += o.dy ?? dy; p.z += o.dz || 0; if (g.parent) { g.parent.updateMatrixWorld(true); g.parent.worldToLocal(p); } g.position.copy(p); }
Object.assign(PROPS, {
  gstboard81(o = {}) {
    const g = new THREE.Group(), inn = new THREE.Group(); g.add(inn); const S = o.scale ?? .7;
    inn.add(mesh(new RoundedBoxGeometry(5.2, 2.6, .25, 3, .12), M('#1b1b22')));
    const B = canv(5.0, 2.4, 1000, 480); B.p.position.z = .14; inn.add(B.p); const Q = canv(3.4, 1.0, 512, 150, 1); inn.add(Q.p); Q.p.position.z = .4; let key = '', qk = '';
    return { obj: g, update(t, an = [], sh) {
      let v = o.v ?? 0, sc = an.some(a => a.n === 'pop') ? 0 : 1, bump = 1, shk = 0, plus = null, pu = 0;
      for (const a of an) { const d = a.dur || .45, u = c01((t - a.t0) / d); if (t < a.t0) continue;
        if (a.n === 'pop') sc = Math.max(.001, back(u)); if (a.n === 'buzz' && u < 1) shk = .3 * (1 - u);
        if (a.n === 'set') { v += ((a.p.v ?? v) - v) * u; if (t - a.t0 < .3) bump = 1 + .2 * Math.sin(Math.PI * (t - a.t0) / .3); if (a.p.plus && t - a.t0 < 1.4) { plus = a.p.plus; pu = (t - a.t0) / 1.4; } } }
      const k = Math.round(v) + (fontOK() ? 'f' : 'n');
      if (k !== key) { key = k; const c = B.cx; c.fillStyle = '#fff'; c.fillRect(0, 0, 1000, 480); c.fillStyle = '#d4121f'; c.fillRect(0, 0, 1000, 160); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; fit(c, o.label || 'GST BILL', 500, 84, 110, 920); c.fillStyle = '#14141a'; fit(c, inr(v), 500, 325, 210, 920); B.tx.needsUpdate = true; }
      Q.p.visible = !!plus; if (plus) { if (plus + k !== qk) { qk = plus + k; const c = Q.cx; c.clearRect(0, 0, 512, 150); c.textAlign = 'center'; c.textBaseline = 'middle'; F(c, 110); c.lineWidth = 18; c.strokeStyle = '#fff'; c.strokeText(plus, 256, 78); c.fillStyle = '#d4121f'; c.fillText(plus, 256, 78); Q.tx.needsUpdate = true; } Q.p.position.y = 1.7 + pu * .8; }
      inn.position.x = shk * Math.sin(t * 47); g.scale.setScalar(S * sc * bump); g.visible = sc > .01; follow(g, o, sh, 2.4);
    } };
  },
  receipt81(o = {}) {
    const g = new THREE.Group(), S = o.scale ?? 1, L = o.lines || [], H = 1.5 + L.length * .62 + (o.big ? 1.0 : 0), W = 3.2, ch = Math.round(640 * H / W);
    const R = canv(W, H, 640, ch, .95); const hold = new THREE.Group(); hold.add(R.p); R.p.position.y = -H / 2; g.add(hold);
    const slot = mesh(new RoundedBoxGeometry(3.7, .5, .7, 3, .15), M('#c3121e')); slot.position.y = .15; g.add(slot); let key = '';
    if (o.at) g.position.set(...o.at);
    return { obj: g, update(t, an = [], sh) {
      const k = fontOK() ? 'f' : 'n'; if (k !== key) { key = k; const c = R.cx; c.fillStyle = '#fffdf4'; c.fillRect(0, 0, 640, ch); c.textBaseline = 'middle'; c.fillStyle = '#14141a'; c.textAlign = 'center'; fit(c, 'GAALI TAX', 320, 90, 84, 560); c.fillRect(40, 150, 560, 6);
        L.forEach(([a, b], i) => { const y = 220 + i * 124; c.textAlign = 'left'; c.fillStyle = '#14141a'; fit(c, a, 44, y, 70, 330); c.textAlign = 'right'; fit(c, b, 596, y, 70, 230); });
        if (o.big) { c.textAlign = 'center'; c.fillStyle = '#d4121f'; fit(c, o.big, 320, ch - 100, 130, 570); } R.tx.needsUpdate = true; }
      let u = an.some(a => a.n === 'print') ? 0 : 1; for (const a of an) if (a.n === 'print' && t >= a.t0) u = c01((t - a.t0) / (a.dur || .5));
      g.visible = u > 0; hold.scale.y = Math.max(.001, u); R.tx.repeat.set(1, Math.max(.001, u)); R.tx.offset.set(0, 0); g.scale.setScalar(S); follow(g, o, sh, 4);
    } };
  },
  bill81(o = {}) {
    const g = new THREE.Group(), W = o.w ?? 2.6, h = o.h ?? 3.0, len = o.len ?? 14; if (o.at) g.position.set(...o.at);
    const A = canv(W, h, 520, Math.round(520 * h / W), .95), G = canv(W, len, 520, Math.round(520 * len / W), .95);
    A.p.position.set(0, h / 2, 0); g.add(A.p); const piv = new THREE.Group(); piv.position.y = .05; g.add(piv); G.p.rotation.x = -Math.PI / 2; G.p.position.z = len / 2; piv.add(G.p);
    const roll = cyl(.42, .42, W, M('#f3efdf', { roughness: .9 }), 0, .42, 0, g, 20); roll.rotation.z = Math.PI / 2; let key = '';
    const rows = ['ABE CHUTIYE', 'BHOSDIKE x9', 'GAANDU', 'SAALE', 'HARAMI x4', 'BHENCHOD x7', 'KAMINE'];
    const paint = (C, y0, n0) => { const c = C.cx; c.fillStyle = '#fffdf4'; c.fillRect(0, 0, C.cw, C.ch); c.textBaseline = 'middle'; let n = n0; for (let y = y0; y < C.ch - 20; y += 92) { c.fillStyle = '#14141a'; c.textAlign = 'left'; fit(c, rows[n % rows.length], 24, y, 50, 320); c.textAlign = 'right'; fit(c, '\u20B9' + [18, 360, 40, 5, 72, 280, 18][n % 7], 496, y, 50, 130); n++; } C.tx.needsUpdate = true; };
    return { obj: g, update(t, an = []) {
      const k = fontOK() ? 'f' : 'n'; if (k !== key) { key = k; paint(A, 190, 0); const c = A.cx; c.fillStyle = '#d4121f'; c.fillRect(0, 0, 520, 130); c.fillStyle = '#fff'; c.textAlign = 'center'; fit(c, 'GAALI GST BILL', 260, 68, 70, 480); A.tx.needsUpdate = true; paint(G, 50, 3); }
      let u = an.some(a => a.n === 'unroll') ? 0 : 1; for (const a of an) if (a.n === 'unroll' && t >= a.t0) u = io(c01((t - a.t0) / (a.dur || 1)));
      const s = Math.max(.001, u); G.p.scale.y = s; G.p.position.z = len * s / 2; G.tx.repeat.set(1, s); G.tx.offset.set(0, 1 - s); roll.position.z = len * s; roll.rotation.x = 0; const r = .55 - .3 * u; roll.scale.set(r / .42, 1, r / .42); roll.position.y = r;
    } };
  },
  file81(o = {}) { const g = new THREE.Group(); const s = o.s ?? 1; g.add(mesh(new RoundedBoxGeometry(1.5, 1.9, .28, 3, .06), M('#8e1420'))); box(1.36, 1.76, .2, M('#fffdf4'), .06, 0, 0, g).scale.z = 1.1; const C = canv(1.3, .7, 390, 210, .4); C.p.position.set(0, .3, .16); g.add(C.p); let k0 = ''; g.scale.setScalar(s);
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k === k0) return; k0 = k; const c = C.cx; c.fillStyle = '#fff'; c.fillRect(0, 0, 390, 210); c.fillStyle = '#8e1420'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, 'GST', 195, 108, 150, 350); C.tx.needsUpdate = true; } }; },
  rec81(o = {}) {
    const g = new THREE.Group(), S = o.scale ?? 1; if (o.at) g.position.set(...o.at); g.add(mesh(new RoundedBoxGeometry(6.4, 3.2, .3, 3, .2), M('#111118'))); const C = canv(6.1, 2.9, 1000, 475, 1); C.p.position.z = .17; g.add(C.p);
    return { obj: g, update(t, an = []) {
      let sc = an.some(a => a.n === 'pop') ? 0 : 1, pl = 0; for (const a of an) { if (t < a.t0) continue; if (a.n === 'pop') sc = Math.max(.001, back(c01((t - a.t0) / (a.dur || .4)))); if (a.n === 'play') pl = t - a.t0 + .001; }
      const c = C.cx; c.fillStyle = '#17171f'; c.fillRect(0, 0, 1000, 475); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fff'; fit(c, o.title || 'MUMMY KI GAALIYAN', 40, 72, 80, 920); c.fillStyle = '#ffd21f'; fit(c, o.sub || '20 SAAL KI RECORDING', 40, 160, 56, 920);
      c.fillStyle = '#e11d2e'; c.beginPath(); c.arc(110, 330, 78, 0, 7); c.fill(); c.fillStyle = '#fff'; if (pl) { c.fillRect(82, 292, 20, 76); c.fillRect(118, 292, 20, 76); } else { c.beginPath(); c.moveTo(86, 286); c.lineTo(86, 374); c.lineTo(156, 330); c.fill(); }
      for (let i = 0; i < 34; i++) { const b = .25 + .75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .63)), hh = 150 * b * (pl ? .72 + .28 * Math.sin(pl * 7 + i) : .5); c.fillStyle = pl && i / 34 < pl / 3.2 ? '#ff4455' : '#8a8a99'; c.fillRect(225 + i * 22, 330 - hh / 2, 13, hh); } C.tx.needsUpdate = true;
      g.scale.setScalar(S * sc); g.visible = sc > .01;
    } };
  },
});
