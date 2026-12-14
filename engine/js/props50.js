// ep 50 "hichki" props
// hichki50 : yellow comic burst "HICH!" that pops beside o.on's head at each time in o.times (seconds, shot-local), ~.6 s each.
//            Faces +z (our cameras sit on +z). o.dx/o.dy offset from the head, o.scale, o.text (default 'HICH!').
import * as THREE from 'three';
import { PROPS } from './props.js';
import { mesh, fitText } from './util.js';
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function headPos(sh, name) { const h = sh?.actors?.[name]?.c?.head; if (!h) return null; h.updateMatrixWorld(true); const p = new THREE.Vector3(); h.getWorldPosition(p); return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }

Object.assign(PROPS, {
  hichki50(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const cx = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const p = mesh(new THREE.PlaneGeometry(2.4, 1.8), mat, false); inner.add(p);
    let drawn = null;
    const draw = () => {
      cx.clearRect(0, 0, 400, 300);
      const star = (r1, r2, col) => { cx.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? r2 : r1; cx.lineTo(200 + Math.cos(a) * r * 1.3, 150 + Math.sin(a) * r); } cx.closePath(); cx.fillStyle = col; cx.fill(); };
      star(140, 100, '#111'); star(128, 90, '#ffe600');
      cx.save(); cx.translate(70, 95); fitText(cx, [o.text || 'HICH!'], 260, 110, { font: "'BS Black'", color: '#e8202a', maxSize: 90 }); cx.restore();
      tx.needsUpdate = true;
    };
    const S = o.scale ?? 1, T = o.times || [];   // or anims ("hic", at) with text anchors
    return { obj: g, update(t, an, sh) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      let sc = 0;
      for (const t0 of [...T, ...(an || []).filter(a => a.n === 'hic').map(a => a.t0)]) { const u = (t - t0) / .6; if (u >= 0 && u < 1) sc = u < .35 ? Math.max(.001, back(u / .35)) : 1 - Math.max(0, (u - .8) / .2); }
      g.scale.setScalar(S * Math.max(.001, sc)); g.visible = sc > .01; inner.rotation.z = .15 * Math.sin(t * 9);
      if (o.on && sh) { const q = headPos(sh, o.on); if (q) { q.y += o.dy ?? .9; q.x += o.dx ?? 1.3; g.position.copy(toLocal(g, q)); } }
    } };
  },
});
export {};
