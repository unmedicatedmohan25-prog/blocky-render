// Ep 59 "gaali ka copyright" props.
// beep59 : black censor bar with a yellow "BEEP" over o.on's mouth (follows the head matrix). Visible only during
//          anims beep {dur} (pops in, jitters, pops out). o.s scale, o.text (default "BEEP").
// pool59 : rooftop swimming pool: tiled rim, bright blue water with ripples, a ladder. o.w / o.d size (6 x 4).
// counter59: copyright-office counter: desk + glass partition + "COPYRIGHT OFFICE" sign above. o.title.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const clamp01 = x => Math.min(1, Math.max(0, x));
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function canvasPlane(W, H, cw, ch) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .85, roughness: .8 });
  const p = mesh(new THREE.PlaneGeometry(W, H), m, false); return { p, cv, cx, tx };
}
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }

Object.assign(PROPS, {
  beep59(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? 1;
    const P = canvasPlane(1.5, .55, 300, 110); inner.add(P.p); let drawn = null;
    const draw = () => { const c = P.cx; c.fillStyle = '#111'; c.fillRect(0, 0, 300, 110); c.strokeStyle = '#ffd21f'; c.lineWidth = 6; c.strokeRect(3, 3, 294, 104);
      FT(c, [o.text || 'BEEP'], 300, 110, { color: '#ffd21f', maxSize: 78 }); P.tx.needsUpdate = true; };
    return { obj: g, update(t, an = [], sh) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      let sc = 0;
      for (const a of an) if (a.n === 'beep' && t >= a.t0) { const d = a.dur || .6, u = (t - a.t0) / d; if (u <= 1) sc = Math.max(sc, u < .2 ? back(u / .2) : u > .85 ? (1 - u) / .15 : 1); }
      inner.position.set(.04 * Math.sin(t * 60), .03 * Math.sin(t * 47), 0);
      g.scale.setScalar(Math.max(.001, sc * S)); g.visible = sc > .01;
      const h = sh?.actors?.[o.on]?.c?.head; if (!h) return; h.updateWorldMatrix(true, false);
      const p = new THREE.Vector3(0, o.y ?? -.32, o.z ?? .78).applyMatrix4(h.matrixWorld); const q = new THREE.Quaternion(); h.getWorldQuaternion(q);
      g.position.copy(toLocal(g, p)); g.quaternion.copy(q);
    } };
  },

  pool59(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 6, D = o.d ?? 4;
    const tile = M('#f4f6fa', { roughness: .4 });
    box(W + .6, .7, .3, tile, 0, .35, -D / 2 - .15, g); box(W + .6, .7, .3, tile, 0, .35, D / 2 + .15, g);
    box(.3, .7, D, tile, -W / 2 - .15, .35, 0, g); box(.3, .7, D, tile, W / 2 + .15, .35, 0, g);
    const wm = new THREE.MeshStandardMaterial({ color: '#29b6f6', emissive: '#0a6fa8', emissiveIntensity: .35, roughness: .15, metalness: .1, transparent: true, opacity: .92 });
    const water = mesh(new THREE.PlaneGeometry(W, D, 24, 16), wm); water.rotation.x = -Math.PI / 2; water.position.y = .55; g.add(water);
    const pos = water.geometry.attributes.position; const base = pos.array.slice();
    const mt = M('#c9d3dc', { metalness: .8, roughness: .25 });
    for (const sx of [-.35, .35]) { const r = cyl(.05, .05, 1.6, mt, W / 2 - .8 + sx, 1.0, D / 2 + .1, g, 8); void r; }
    return { obj: g, update(t) {
      for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pos.array[i * 3 + 2] = .05 * Math.sin(x * 2.2 + t * 2.4) * Math.cos(y * 1.8 + t * 1.7); }
      pos.needsUpdate = true;
    } };
  },

  counter59(o = {}) {
    const g = new THREE.Group(); const wood = M('#8a5a34', { roughness: .7 });
    box(7.0, 2.6, 1.4, wood, 0, 1.3, 0, g); box(7.4, .2, 1.8, M('#5a3a20'), 0, 2.7, 0, g);
    const glass = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: .25, roughness: .05 });
    const gp = mesh(new THREE.BoxGeometry(7.0, 2.2, .06), glass, false); gp.position.set(0, 4.0, .3); g.add(gp);
    for (const sx of [-3.5, 0, 3.5]) box(.12, 2.3, .12, M('#c9d3dc', { metalness: .7 }), sx, 3.95, .3, g);
    const P = canvasPlane(6.4, 1.2, 640, 120); P.p.position.set(0, 6.9, -.2); g.add(P.p); box(6.7, 1.45, .12, M('#111'), 0, 6.9, -.3, g);
    let drawn = null;
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { drawn = k; const c = P.cx; c.fillStyle = '#1f4fbf'; c.fillRect(0, 0, 640, 120);
      FT(c, [o.title || '© GAALI COPYRIGHT OFFICE'], 640, 120, { color: '#ffffff', maxSize: 70 }); P.tx.needsUpdate = true; } } };
  },
});
export {};
