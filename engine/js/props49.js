// Ep 49 "गाली से उम्र" props (every gaali you get adds one day to your life).
// umar49     : floating "UMAR BAAKI" life-counter board over ONE head (o.on cast name, o.dy, o.dx, o.scale).
//              o.v start value, o.unit ('DIN' | 'SAAL'), o.label. Red frame while v <= o.low (default 5), green above.
//              anims: pop {dur}, set {v, dur, plus:'+1 DIN'} (counts up, bump + green "+1" floater), buzz {dur}, vanish {dur}.
// gaalibook49: big open book on a wooden stand (lectern). o.title, o.left / o.right line arrays. anims pop, flip.
// aarti49    : brass aarti thali with a lit diya, roli bowl and flowers (holdable, o.s scale).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function headPos(sh, name) { const A = sh?.actors?.[name]; const h = A && A.c.head; if (!h) return null; h.updateMatrixWorld(true); const p = new THREE.Vector3(); h.getWorldPosition(p); return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
function canvasPlane(W, H, cw, ch, both = true, emi = .8) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: emi, roughness: .8, transparent: true });
  const g = new THREE.Group();
  for (const s of (both ? [1, -1] : [1])) { const p = mesh(new THREE.PlaneGeometry(W, H), m, false); p.position.z = .01 * s; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  return { g, cv, cx, tx, m };
}
const fmt = v => Math.round(v).toLocaleString('en-US');
function heart(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-44, 2, -26, -30, 0, -10); c.bezierCurveTo(26, -30, 44, 2, 0, 30); c.fill(); c.restore(); }

Object.assign(PROPS, {
  umar49(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const W = 3.8, H = 2.0, low = o.low ?? 5;
    const frR = M('#e8202a', { roughness: .4 }), frG = M('#18b24a', { roughness: .4 });
    const fr = rb(W + .3, H + .3, .36, .25, frR); inner.add(fr);
    const P = canvasPlane(W, H, 500, 264); P.g.children.forEach(c => c.position.z = .185 * Math.sign(c.position.z)); inner.add(P.g);
    const Q = canvasPlane(2.6, .9, 300, 104, true, 1.0); inner.add(Q.g); Q.g.visible = false;
    let drawn = null, plusDrawn = null;
    const draw = (v) => {
      const { cx, tx } = P, w = 500, h = 264, ok = v > low;
      cx.fillStyle = '#fffdf5'; cx.fillRect(0, 0, w, h);
      cx.fillStyle = ok ? '#18b24a' : '#e8202a'; cx.fillRect(0, 0, w, h * .3);
      cx.save(); FT(cx, [o.label || 'UMAR BAAKI'], w, h * .3, { color: '#fff', maxSize: 54 }); cx.restore();
      heart(cx, 44, h * .64, .62, ok ? '#18b24a' : '#e8202a');
      cx.save(); cx.translate(84, h * .3); FT(cx, [fmt(v) + ' ' + (o.unit || 'DIN')], w - 110, h * .7, { color: ok ? '#0f7a32' : '#c8101c', maxSize: 120 }); cx.restore();
      tx.needsUpdate = true; fr.material = ok ? frG : frR;
    };
    const drawPlus = (s) => { const { cx, tx } = Q; cx.clearRect(0, 0, 300, 104); cx.fillStyle = 'rgba(11,61,23,.85)'; cx.fillRect(20, 8, 260, 88); FT(cx, [s], 300, 104, { color: '#3dff7a', maxSize: 80 }); tx.needsUpdate = true; };
    const S = o.scale ?? .75;
    return { obj: g, update(t, an = [], sh) {
      let v = o.v ?? 3, sc = 1, shake = 0, bump = 1, plus = null, pu = 0;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .45));
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
        if (a.n === 'buzz' && t >= a.t0 && u < 1) shake = .3 * (1 - u);
        if (a.n === 'set' && t >= a.t0) {
          const from = v, to = a.p.v ?? v; v = from + (to - from) * (a.p.ease === 'lin' ? u : io(u));
          if (t - a.t0 < .3) bump = 1 + .2 * Math.sin(Math.PI * (t - a.t0) / .3);
          if (a.p.plus && t - a.t0 < 1.1) { plus = a.p.plus; pu = (t - a.t0) / 1.1; }
        }
      }
      const key = (fontOK() ? 'f' : 'n') + Math.round(v);
      if (key !== drawn) { draw(Math.round(v)); drawn = key; }
      if (plus) { const pk = plus + (fontOK() ? 'f' : 'n'); if (pk !== plusDrawn) { drawPlus(plus); plusDrawn = pk; } Q.g.visible = true; Q.g.position.set(1.5, 1.4 + pu * 1.0, .3); Q.m.opacity = 1 - Math.max(0, pu - .6) / .4; }
      else Q.g.visible = false;
      inner.position.set(shake * Math.sin(t * 47), .08 * Math.sin(t * 3 + 1), 0); inner.rotation.z = shake * .4 * Math.sin(t * 39);
      g.scale.setScalar(S * sc * bump); g.visible = sc > .01;
      if (o.on && sh) { const q = headPos(sh, o.on); if (q) { q.y += o.dy ?? 2.2; if (o.dx) q.x += o.dx; g.position.copy(toLocal(g, q)); } }
    } };
  },

  gaalibook49(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const wood = M('#7a4a22', { roughness: .8 });
    box(.35, 3.0, .35, wood, 0, 1.5, 0, inner); box(1.8, .2, 1.2, wood, 0, .1, 0, inner);
    const top = new THREE.Group(); top.position.set(0, 3.1, 0); top.rotation.x = .55; inner.add(top);
    box(5.0, .14, 3.3, M('#8b1a1a', { roughness: .6 }), 0, -.1, 0, top);
    const page = (side, lines, head) => {
      const P = canvasPlane(2.3, 3.0, 300, 392, false, .55); const pg = P.g; pg.rotation.x = -Math.PI / 2;
      pg.position.set(side * 1.22, .04, 0); top.add(pg);
      let d = null;
      return () => { const k = fontOK() ? 'f' : 'n'; if (k === d) return; d = k; const { cx, tx } = P;
        cx.fillStyle = '#f6efd8'; cx.fillRect(0, 0, 300, 392); cx.fillStyle = '#c9b98e'; cx.fillRect(side < 0 ? 290 : 0, 0, 10, 392);
        if (head) { cx.save(); cx.translate(10, 14); FT(cx, [head], 280, 70, { color: '#b3121f', maxSize: 56 }); cx.restore(); cx.fillStyle = '#b3121f'; cx.fillRect(30, 88, 240, 4); }
        cx.save(); cx.translate(16, head ? 100 : 20); FT(cx, lines, 268, head ? 280 : 350, { color: '#1b1b1b', maxSize: 50 }); cx.restore(); tx.needsUpdate = true; };
    };
    const dl = page(-1, o.left || ['BHAAG 1', 'A se Z', '1001 GAALI'], o.title || 'GAALI KOSH');
    const dr = page(1, o.right || ['KAMINA', 'HARAMI', 'CHUTIYA', 'BHOSDIKE', 'HARAMKHOR'], null);
    const fp = new THREE.Group(); const flipPg = box(2.3, .03, 3.0, M('#f6efd8'), 1.2, .08, 0, fp); top.add(fp); fp.visible = false;
    g.scale.setScalar(o.scale ?? 1);
    return { obj: g, update(t, an = []) {
      dl(); dr(); let sc = 1; fp.visible = false;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .5));
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'flip' && t >= a.t0 && u < 1) { fp.visible = true; fp.rotation.z = Math.PI * io(u); } }
      inner.scale.setScalar(sc); g.visible = sc > .01;
    } };
  },

  aarti49(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const brass = M('#e0b84a', { metalness: .8, roughness: .25 });
    const base = mesh(new THREE.CylinderGeometry(.95, .85, .08, 32), brass); base.position.y = .04; g.add(base);
    const rim = mesh(new THREE.TorusGeometry(.92, .06, 8, 40), brass); rim.rotation.x = Math.PI / 2; rim.position.y = .1; g.add(rim);
    const diya = mesh(new THREE.SphereGeometry(.28, 12, 8), M('#b5523b', { roughness: .8 })); diya.scale.y = .45; diya.position.set(0, .16, 0); g.add(diya);
    const fl = mesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#ffb020', emissiveIntensity: 3 }), false); fl.position.set(0, .42, 0); fl.scale.y = 1.8; g.add(fl);
    const roli = mesh(new THREE.CylinderGeometry(.16, .13, .12, 12), brass); roli.position.set(.55, .14, .2); g.add(roli);
    const kum = mesh(new THREE.CylinderGeometry(.13, .13, .03, 12), M('#d4102a')); kum.position.set(.55, .21, .2); g.add(kum);
    for (let i = 0; i < 6; i++) { const f = mesh(new THREE.SphereGeometry(.11, 8, 6), M(i % 2 ? '#ff9a1f' : '#ffd21f', { roughness: .9 })); f.position.set(-.5 + Math.cos(i) * .18, .16, -.2 + Math.sin(i) * .18); g.add(f); }
    g.scale.setScalar(S);
    return { obj: g, update(t) { fl.scale.y = 1.7 + .12 * Math.sin(t * 9); } };
  },
});
