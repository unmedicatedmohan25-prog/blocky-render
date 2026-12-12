// Ep 45 "गाली का कोटा" props (everyone gets 10 gaalis a month).
// kota45 : floating quota board over ONE head (o.on = cast name; o.dy extra height) or at its own position.
//          Yellow label strip (o.label, default "गाली कोटा") + big value. o.mode 'count' shows "v/10" (green >5, orange >0),
//          'bank' shows "v" in gold (Sharma ji's savings). o.value start. o.scale.
//          anims pop {dur}, set {v, dur} (counts smoothly), empty {dur} (turns red "कोटा खत्म" + shake; stays red),
//          buzz {dur} (red shake, value kept), danger {dur} (slow red/orange frame pulse ~1.4 Hz + tremble), vanish {dur}.
// stall45: dadi's black-market gaali stall: wooden table with cloth, 3 jars with red "#@!" labels, price board
//          (o.lines, default ["एक गाली ₹50", "बहनचोद वाली ₹100"]) on a pole, black sign "ब्लैक" on the front.
// card45 : holdable report card (o.text, default "मैथ्स 4/100"; red number).
// note45 : holdable stack of ₹500 notes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
// build-time canvas drawing runs before the webfont is ready (thin fallback). Queue it and flush on the first update.
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
function lazy(list) { let done = 0; return () => { if (done === 2) return; const ok = fontOK(); if (done === 1 && !ok) return; for (const f of list) f(); done = ok ? 2 : 1; }; }

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function headPos(sh, name) {
  const A = sh?.actors?.[name]; if (!A || !A.c.head) return null; A.c.head.updateMatrixWorld(true);
  const p = new THREE.Vector3(); A.c.head.getWorldPosition(p); return p;
}
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
function canvasPlane(W, H, cw, ch, both = true) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .8, roughness: .8 });
  const g = new THREE.Group();
  for (const s of (both ? [1, -1] : [1])) { const p = mesh(new THREE.PlaneGeometry(W, H), m, false); p.position.z = .01 * s; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  return { g, cv, cx, tx };
}

Object.assign(PROPS, {
  kota45(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const W = 3.6, H = 1.9, bank = o.mode === 'bank';
    const frameM = new THREE.MeshStandardMaterial({ color: bank ? '#ffb000' : '#2b7bf0', roughness: .35, emissive: '#000000' });
    inner.add(rb(W + .3, H + .3, .4, .2, frameM));
    const P = canvasPlane(W, H, 480, 254); P.g.children.forEach(c => c.position.z = .205 * Math.sign(c.position.z)); inner.add(P.g);
    const { cv, cx, tx } = P; let shown = null;
    const draw = (v, red, empty) => {
      const w = cv.width, h = cv.height;
      cx.fillStyle = red || empty ? '#3a0b10' : '#10131c'; cx.fillRect(0, 0, w, h);
      cx.fillStyle = empty ? '#ff2e3b' : '#ffd21f'; cx.fillRect(0, 0, w, h * .32);
      cx.save(); FT(cx, [o.label || (bank ? 'JAMA GAALIYAN' : 'GAALI KOTA')], w, h * .32, { color: empty ? '#fff' : '#111', maxSize: 58 }); cx.restore();
      const col = empty || red ? '#ff2e3b' : bank ? '#ffc61a' : v > 5 ? '#22c55e' : '#ff9a1f';
      const txt = empty ? 'KOTA KHATAM' : bank ? `${Math.round(v)}` : `${Math.round(v)}/10`;
      cx.save(); cx.translate(0, h * .32); cx.shadowColor = col; cx.shadowBlur = 16;
      FT(cx, [txt], w, h * .68, { color: col, maxSize: empty ? 96 : 140 }); cx.restore();
      tx.needsUpdate = true;
    };
    const S = o.scale ?? 1, ph = o.phase ?? .7;
    return { obj: g, update(t, an = [], sh) {
      let v = o.value ?? (bank ? 0 : 10), red = false, empty = !!o.empty, sc = 1, shake = 0, pulse = 0;
      for (const a of [...an].sort((x, y) => x.t0 - y.t0)) {
        const u = clamp01((t - a.t0) / (a.dur || .6)); const p = a.p || {};
        if (a.n === 'set' && t >= a.t0) { const from = v; v = from + ((p.v ?? 0) - from) * io(u); if (u >= 1) v = p.v ?? 0; if (t - a.t0 < .25) sc *= 1 + .12 * Math.sin(Math.PI * (t - a.t0) / .25); }
        if (a.n === 'empty' && t >= a.t0) { empty = true; v = 0; if (u < 1) shake = .35 * (1 - u); }
        if (a.n === 'buzz' && t >= a.t0 && u < 1) { red = true; shake = .3 * (1 - u); }
        if (a.n === 'danger' && t >= a.t0 && u < 1) { pulse = .5 + .5 * Math.sin((t - a.t0) * 2 * Math.PI * 1.4); shake = .06; }
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
      }
      const key = Math.round(v) + (red ? 'r' : '') + (empty ? 'e' : '') + (fontOK() ? 'f' : '');
      if (key !== shown) { draw(v, red, empty); shown = key; }
      const base = new THREE.Color(empty || red ? '#ff2e3b' : bank ? '#ffb000' : '#2b7bf0');
      if (pulse > 0) base.lerp(new THREE.Color('#ff2e3b'), pulse);
      frameM.color.copy(base); frameM.emissive.set(pulse > 0 ? '#5a0000' : '#000000').multiplyScalar(pulse);
      inner.position.set(shake * Math.sin(t * 47), .07 * Math.sin(t * 3.1 + ph), 0); inner.rotation.set(0, 0, shake * .4 * Math.sin(t * 39));
      g.scale.setScalar(S * sc); g.visible = sc > .01;
      if (o.on && sh) { const q = headPos(sh, o.on); if (q) { q.y += o.dy ?? 2.3; g.position.copy(toLocal(g, q)); } }
    } };
  },

  stall45(o = {}) {
    const g = new THREE.Group(); const wood = M('#8a5a34', { roughness: .8 }), cloth = M(o.cloth || '#7a1fa2', { roughness: .9 });
    box(4.2, .18, 2.0, wood, 0, 2.5, 0, g); box(4.25, 1.0, 2.05, cloth, 0, 2.0, 0, g);
    for (const sx of [-1.9, 1.9]) for (const sz of [-.85, .85]) box(.16, 2.4, .16, wood, sx, 1.2, sz, g);
    const Q = []; const glass = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: .45, roughness: .1 });
    [-1.45, 1.45].forEach((x, i) => {
      cyl(.42, .42, 1.0, glass, x, 3.1, 0, g, 16); cyl(.36, .36, .8, M(['#ff2e3b', '#c77dff'][i], { emissive: '#330000' }), x, 3.0, 0, g, 16);
      cyl(.46, .46, .14, M('#d4a017', { metalness: .5, roughness: .3 }), x, 3.66, 0, g, 16);
      const L = canvasPlane(.7, .38, 160, 86, false); Q.push(() => { L.cx.fillStyle = '#ffffff'; L.cx.fillRect(0, 0, 160, 86); FT(L.cx, ['#@!'], 160, 86, { color: '#111', maxSize: 60 }); L.tx.needsUpdate = true; }); L.g.position.set(x, 3.05, .44); g.add(L.g);
    });
    box(.14, 3.6, .14, wood, 1.9, 4.0, -.85, g);
    const B = canvasPlane(3.2, 1.7, 420, 224); const lines = o.lines || ['1 GAALI = ₹50', 'BEHENCHOD = ₹100'];
    Q.push(() => { B.cx.fillStyle = '#fffbe6'; B.cx.fillRect(0, 0, 420, 224); B.cx.strokeStyle = '#111'; B.cx.lineWidth = 8; B.cx.strokeRect(4, 4, 412, 216);
      FT(B.cx, lines, 420, 224, { color: '#111', maxSize: 74 }); B.tx.needsUpdate = true; });
    box(3.35, 1.85, .1, M('#111'), 1.9, 6.2, -.9, g); B.g.position.set(1.9, 6.2, -.84); g.add(B.g);
    const F = canvasPlane(2.2, .62, 300, 86, false); Q.push(() => { F.cx.fillStyle = '#111'; F.cx.fillRect(0, 0, 300, 86); FT(F.cx, ['BLACK'], 300, 86, { color: '#ffd21f', maxSize: 64 }); F.tx.needsUpdate = true; });
    F.g.position.set(0, 2.0, 1.04); g.add(F.g);
    const flush = lazy(Q); return { obj: g, update() { flush(); } };
  },

  card45(o = {}) {
    const g = new THREE.Group(); box(1.5, 1.05, .05, M('#ffffff'), 0, 0, 0, g);
    const P = canvasPlane(1.4, .95, 300, 204, false); const c = P.cx;
    const flush = lazy([() => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 300, 204); c.fillStyle = '#2b7bf0'; c.fillRect(0, 0, 300, 50);
    FT(c, ['REPORT CARD'], 300, 50, { color: '#fff', maxSize: 38 });
    c.save(); c.translate(0, 56); FT(c, [o.text || 'MATHS 4/100'], 300, 140, { color: o.color || '#e8131f', maxSize: 70 }); c.restore();
    P.tx.needsUpdate = true; }]); P.g.position.z = .03; g.add(P.g);
    return { obj: g, hold: { pos: [0, .25, .5], rot: [0, 0, 0] }, update() { flush(); } };
  },

  note45(o = {}) {
    const g = new THREE.Group(); const m = M('#c9a46a', { roughness: .7 }), band = M('#7a5ab0');
    for (let i = 0; i < 5; i++) { const n = box(1.1, .5, .02, m, (i - 2) * .04, (i - 2) * .02, i * .025, g); n.rotation.z = (i - 2) * .12; }
    const P = canvasPlane(1.0, .44, 220, 96, false); const flush = lazy([() => { P.cx.fillStyle = '#c9a46a'; P.cx.fillRect(0, 0, 220, 96); FT(P.cx, ['₹500'], 220, 96, { color: '#5a2a7a', maxSize: 70 }); P.tx.needsUpdate = true; }]);
    P.g.position.set(.04, .02, .14); P.g.rotation.z = .12; g.add(P.g); box(.14, .52, .14, band, 0, 0, .06, g);
    return { obj: g, hold: { pos: [0, .1, .45], rot: [0, 0, 0] }, update() { flush(); } };
  },
});
