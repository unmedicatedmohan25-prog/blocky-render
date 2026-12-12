// Ep 47 "गाली उल्टी सुनाई देती है" props (gaali is heard as a compliment, a compliment is heard as gaali).
// hear47      : floating "SUNAI DIYA" board over ONE head (o.on cast name, o.dy extra height). o.text = what they hear,
//               o.kind 'love' (pink frame, hearts, green-ish text) or 'gaali' (red frame, "#@!" style). o.scale.
//               anims pop {dur}, vanish {dur}, buzz {dur} (shake).
// bandage47   : white head bandage + cheek plaster that follows o.on's head.
// shaadicard47: big standing wedding card (red/gold) with o.title / o.lines; anim pop.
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
function headObj(sh, name) { const A = sh?.actors?.[name]; return A && A.c.head ? A.c.head : null; }
function headPos(sh, name) { const h = headObj(sh, name); if (!h) return null; h.updateMatrixWorld(true); const p = new THREE.Vector3(); h.getWorldPosition(p); return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
function canvasPlane(W, H, cw, ch, both = true) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .8, roughness: .8 });
  const g = new THREE.Group();
  for (const s of (both ? [1, -1] : [1])) { const p = mesh(new THREE.PlaneGeometry(W, H), m, false); p.position.z = .01 * s; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  return { g, cv, cx, tx };
}
function heart(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-44, 2, -26, -30, 0, -10); c.bezierCurveTo(26, -30, 44, 2, 0, 30); c.fill(); c.restore(); }

Object.assign(PROPS, {
  hear47(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const love = o.kind !== 'gaali', W = 4.0, H = 2.0;
    inner.add(rb(W + .3, H + .3, .36, .25, M(love ? '#ff4f9a' : '#e8202a', { roughness: .4 })));
    const P = canvasPlane(W, H, 520, 260); P.g.children.forEach(c => c.position.z = .185 * Math.sign(c.position.z)); inner.add(P.g);
    let drawn = null;
    const draw = () => {
      const { cx, tx } = P, w = 520, h = 260;
      cx.fillStyle = love ? '#fff4f9' : '#2a070a'; cx.fillRect(0, 0, w, h);
      cx.fillStyle = love ? '#ff4f9a' : '#ff2e3b'; cx.fillRect(0, 0, w, h * .28);
      cx.save(); FT(cx, [o.label || 'SUNAI DIYA'], w, h * .28, { color: '#fff', maxSize: 52 }); cx.restore();
      if (love) { heart(cx, 34, h * .62, .55, '#ff4f9a'); heart(cx, w - 34, h * .62, .55, '#ff4f9a'); }
      cx.save(); cx.translate(54, h * .28); FT(cx, String(o.text || 'WAAH!').split('\n'), w - 108, h * .72, { color: love ? '#d4145a' : '#ffd21f', maxSize: 86 }); cx.restore();
      tx.needsUpdate = true;
    };
    const S = o.scale ?? .8;
    return { obj: g, update(t, an = [], sh) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      let sc = 1, shake = 0;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .45));
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
        if (a.n === 'buzz' && t >= a.t0 && u < 1) shake = .3 * (1 - u);
      }
      inner.position.set(shake * Math.sin(t * 47), .08 * Math.sin(t * 3 + 1), 0); inner.rotation.z = shake * .4 * Math.sin(t * 39);
      g.scale.setScalar(S * sc); g.visible = sc > .01;
      if (o.on && sh) { const q = headPos(sh, o.on); if (q) { q.y += o.dy ?? 2.3; if (o.dx) q.x += o.dx; g.position.copy(toLocal(g, q)); } }
    } };
  },

  bandage47(o = {}) {
    const g = new THREE.Group(); const w = M('#f6f6f2', { roughness: .9 }), pl = M('#e8b98a', { roughness: .8 });
    const band = box(1.32, .32, 1.32, w, 0, .25, 0, g); band.rotation.z = .12;
    box(.5, .16, .05, pl, .32, -.2, .64, g).rotation.z = .5; box(.5, .16, .05, pl, .32, -.2, .64, g).rotation.z = -.5;
    box(.12, .22, .12, M('#e8202a'), -.55, .3, .4, g);
    return { obj: g, update(t, an, sh) {
      const h = headObj(sh, o.on); if (!h) return; h.updateMatrixWorld(true);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); h.matrixWorld.decompose(p, q, s);
      g.position.copy(toLocal(g, p)); g.quaternion.copy(q); g.scale.copy(s).multiplyScalar(o.scale ?? 1);
    } };
  },

  shaadicard47(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const W = 5.2, H = 6.6;
    inner.add(rb(W + .3, H + .3, .25, .15, M('#d4a017', { metalness: .5, roughness: .35 })));
    const P = canvasPlane(W, H, 520, 660, false); P.g.position.z = .14; inner.add(P.g);
    let drawn = null;
    const draw = () => {
      const { cx, tx } = P, w = 520, h = 660;
      cx.fillStyle = '#b3121f'; cx.fillRect(0, 0, w, h);
      cx.strokeStyle = '#ffd25a'; cx.lineWidth = 12; cx.strokeRect(18, 18, w - 36, h - 36); cx.lineWidth = 4; cx.strokeRect(36, 36, w - 72, h - 72);
      cx.fillStyle = '#ffd25a'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cx.beginPath(); cx.ellipse(w / 2 + Math.cos(a) * 34, 110 + Math.sin(a) * 34, 18, 8, a, 0, Math.PI * 2); cx.fill(); }
      cx.beginPath(); cx.arc(w / 2, 110, 16, 0, Math.PI * 2); cx.fillStyle = '#fff3c4'; cx.fill();
      cx.save(); cx.translate(40, 170); FT(cx, [o.title || 'SHUBH VIVAH'], w - 80, 90, { color: '#ffd25a', maxSize: 74 }); cx.restore();
      cx.save(); cx.translate(40, 260); FT(cx, [o.names || 'MAIN ♥ PINKY'], w - 80, 70, { color: '#fff', maxSize: 54 }); cx.restore();
      cx.fillStyle = '#ffd25a'; cx.fillRect(90, 350, w - 180, 4);
      cx.save(); cx.translate(46, 380); FT(cx, o.lines || ['ZAROOR AANA,', 'BHOSDIWAALON!'], w - 92, 220, { color: '#ffffff', maxSize: 78 }); cx.restore();
      tx.needsUpdate = true;
    };
    return { obj: g, update(t, an = []) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      let sc = 1; for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .5)); if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); } }
      inner.rotation.y = .06 * Math.sin(t * 1.3); inner.position.y = .05 * Math.sin(t * 2.1);
      g.scale.setScalar((o.scale ?? 1) * sc); g.visible = sc > .01;
    } };
  },
});
