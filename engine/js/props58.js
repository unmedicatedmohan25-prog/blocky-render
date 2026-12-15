// Ep 58 "dil mein dabi gaali" props (unsaid gaalis pile up in your heart).
// xray58     : wall light-box X-ray of a ribcage with a big red heart crammed with gaali words. o.label (bottom red text),
//              o.words (list). anims scan {dur} (yellow scan bar sweeps down), found {dur} (heart pulses, label shows),
//              pop {dur}.
// dil58      : 3D cartoon heart on o.on's chest (follows the head matrix, works lying down too). o.s base scale,
//              o.text (front sticker, default "#@!"). anims grow {to, dur} (swells to scale p.to), beat (pulses while on),
//              pop {dur}, burst {dur} (shrinks back to 1 with a white flash ring).
// monitor58  : ICU heart monitor on a wheeled stand (screen faces +z). o.bpm start (72). anims crazy {dur} (red flashing
//              screen, frantic spikes, BPM climbs to 220), normal {dur} (green, calm 72 again; holds after).
// ice58      : big ice block (with a little cold mist) on o.on's chest (lying bahu). o.s.
// bossphoto58: holdable framed photo of an angry bald boss in a tie. o.s.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function canvasPlane(W, H, cw, ch) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .85, roughness: .8, transparent: true });
  const p = mesh(new THREE.PlaneGeometry(W, H), m, false); return { p, cv, cx, tx };
}
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
// chest anchor from the head matrix: local offset below/in front of the head, plus the head's world rotation
function chest(sh, name, off) {
  const h = sh?.actors?.[name]?.c?.head; if (!h) return null; h.updateWorldMatrix(true, false);
  const p = new THREE.Vector3(...off).applyMatrix4(h.matrixWorld); const q = new THREE.Quaternion(); h.getWorldQuaternion(q); return { p, q };
}
function heartPath(c, x, y, s) { c.beginPath(); c.moveTo(x, y + 30 * s); c.bezierCurveTo(x - 46 * s, y + 2 * s, x - 28 * s, y - 32 * s, x, y - 10 * s); c.bezierCurveTo(x + 28 * s, y - 32 * s, x + 46 * s, y + 2 * s, x, y + 30 * s); c.closePath(); }
function heartGeo() {
  const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.75, -.02, -.45, .55, 0, .2); s.bezierCurveTo(.45, .55, .75, -.02, 0, -.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: .32, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -.16); return g;
}

Object.assign(PROPS, {
  xray58(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const W = o.w ?? 4.4, H = o.h ?? 5.4;
    box(W + .4, H + .4, .3, M('#d9dde3', { roughness: .4, metalness: .3 }), 0, 0, 0, inner);
    const P = canvasPlane(W, H, 440, 540); P.p.position.z = .16; inner.add(P.p);
    const words = o.words || ['KAMINA', 'BC', 'SAALA', 'MC', 'KUTTA', 'BOSS!', 'GADHA', 'ULLU', '#@!', 'HARAMI', 'BSDK', 'NIKAMMA', 'CHOR', 'TATTU'];
    let key = null;
    const draw = (scanY, found, pulse) => {
      const { cx, tx } = P, w = 440, h = 540; cx.fillStyle = '#0d2a4a'; cx.fillRect(0, 0, w, h);
      cx.strokeStyle = 'rgba(160,210,255,.85)'; cx.lineWidth = 9; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(220, 20); cx.lineTo(220, 500); cx.stroke();
      for (let i = 0; i < 7; i++) { cx.beginPath(); cx.ellipse(220, 70 + i * 52, 180 - i * 6, 30, 0, Math.PI * 1.04, Math.PI * 1.96, true); cx.stroke(); }
      cx.beginPath(); cx.moveTo(60, 40); cx.lineTo(380, 40); cx.stroke();
      const sc = 3.2 * (1 + .06 * pulse);
      cx.save(); heartPath(cx, 200, 250, sc); cx.fillStyle = '#e8202a'; cx.shadowColor = '#ff2e3b'; cx.shadowBlur = found ? 30 : 10; cx.fill(); cx.restore();
      cx.save(); heartPath(cx, 200, 250, sc); cx.clip();
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      words.forEach((wd, i) => { const r = i % 3, c = Math.floor(i / 3); cx.font = `900 ${26 + (i % 4) * 4}px 'BS Black'`; cx.fillStyle = i % 2 ? '#ffd21f' : '#ffffff';
        cx.save(); cx.translate(110 + r * 90 + (c % 2) * 30, 170 + c * 36); cx.rotate(((i * 37) % 9 - 4) * .06); cx.fillText(wd, 0, 0); cx.restore(); });
      cx.restore();
      if (scanY != null) { cx.fillStyle = 'rgba(255,214,0,.22)'; cx.fillRect(20, scanY - 40, 400, 80); cx.strokeStyle = '#ffd21f'; cx.lineWidth = 6; cx.strokeRect(20, scanY - 40, 400, 80); }
      if (found) { cx.save(); cx.translate(0, 440); cx.fillStyle = 'rgba(232,32,42,.92)'; cx.fillRect(10, 0, 420, 90); FT(cx, [o.label || 'GAALIYAN: FULL'], 440, 90, { color: '#fff', maxSize: 62 }); cx.restore(); }
      tx.needsUpdate = true;
    };
    return { obj: g, update(t, an = []) {
      let scanY = null, found = false, pulse = 0, sc = 1;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || 1.5));
        if (a.n === 'scan' && t >= a.t0 && u < 1) scanY = 40 + io(u) * 460;
        if (a.n === 'found' && t >= a.t0) { found = true; pulse = .5 + .5 * Math.sin((t - a.t0) * 8); }
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(clamp01((t - a.t0) / (a.dur || .45)))); } }
      const k = `${scanY == null ? 'n' : Math.round(scanY / 4)}|${found ? Math.round(pulse * 6) : 'x'}|${fontOK()}`;
      if (k !== key) { draw(scanY, found, pulse); key = k; }
      inner.scale.setScalar(Math.max(.001, sc)); g.visible = sc > .01;
    } };
  },

  dil58(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const hm = M('#e8202a', { roughness: .35, emissive: '#5a0008', emissiveIntensity: .4 });
    const h = mesh(heartGeo(), hm); inner.add(h);
    const P = canvasPlane(.7, .38, 160, 86); P.p.position.set(0, .02, .3); inner.add(P.p); let drawn = null;
    const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 8, 40), ringM); inner.add(ring);
    const S0 = o.s ?? .55;
    return { obj: g, update(t, an = [], sh) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { drawn = k; const c = P.cx; c.clearRect(0, 0, 160, 86); FT(c, [o.text || '#@!'], 160, 86, { color: '#ffd21f', maxSize: 64 }); P.tx.needsUpdate = true; }
      let s = 1, beat = 0, pop = 1; ringM.opacity = 0;
      for (const a of [...an].sort((x, y) => x.t0 - y.t0)) { const u = clamp01((t - a.t0) / (a.dur || .8));
        if (a.n === 'grow' && t >= a.t0) s = s + ((a.p?.to ?? 2) - s) * io(u);
        if (a.n === 'burst' && t >= a.t0) { s = s + (1 - s) * io(u); if (u < 1) { ringM.opacity = 1 - u; ring.scale.setScalar(1 + u * 3); } }
        if (a.n === 'beat' && t >= a.t0 && t < a.t0 + (a.dur || 30)) beat = Math.pow(Math.max(0, Math.sin((t - a.t0) * Math.PI * 2 * (a.p?.hz ?? 1.6))), 6);
        if (a.n === 'pop') { if (t < a.t0) pop = 0; else pop = Math.max(.001, back(clamp01((t - a.t0) / (a.dur || .4)))); } }
      inner.scale.setScalar(S0 * s * (1 + .12 * beat) * pop); g.visible = pop > .01;
      const c = chest(sh, o.on, o.off || [0, -1.25, .62]); if (!c) return;
      g.position.copy(toLocal(g, c.p)); g.quaternion.copy(c.q);
    } };
  },

  monitor58(o = {}) {
    const g = new THREE.Group(); const mt = M('#c9d3dc', { metalness: .6, roughness: .3 });
    cyl(.08, .08, 4.2, mt, 0, 2.1, 0, g, 8); for (let i = 0; i < 4; i++) { const l = box(1.0, .08, .12, mt, 0, .15, 0, g); l.rotation.y = i * Math.PI / 2 + .4; }
    box(2.6, 1.9, .5, M('#2b2f36', { roughness: .5 }), 0, 4.9, 0, g);
    const P = canvasPlane(2.3, 1.6, 300, 210); P.p.position.set(0, 4.9, .26); g.add(P.p); let key = null;
    const draw = (t, crazy, bpm) => {
      const { cx, tx } = P, w = 300, h = 210; cx.fillStyle = crazy ? (Math.sin(t * 20) > 0 ? '#3a0006' : '#120004') : '#04140a'; cx.fillRect(0, 0, w, h);
      cx.strokeStyle = crazy ? '#ff3b3b' : '#3dff7a'; cx.lineWidth = 5; cx.beginPath();
      for (let x = 0; x <= 200; x += 2) { const ph = (x / 200 + t * (crazy ? 2.4 : .9)) % 1; let y = 0;
        const n = crazy ? 5 : 2, q = (ph * n) % 1; if (q > .45 && q < .5) y = -60; else if (q >= .5 && q < .55) y = 40; else if (q > .4 && q <= .45) y = 10;
        if (crazy) y += Math.sin(x * .9 + t * 30) * 6;
        cx[x ? 'lineTo' : 'moveTo'](10 + x, 110 + y); }
      cx.stroke();
      cx.fillStyle = crazy ? '#ff3b3b' : '#3dff7a'; cx.textAlign = 'right'; cx.textBaseline = 'middle'; cx.font = "900 64px 'BS Black'"; cx.fillText(String(Math.round(bpm)), 292, 70);
      cx.font = "900 26px 'BS Black'"; cx.fillText('BPM', 292, 120); if (crazy) { cx.fillText('ALERT!', 292, 180); }
      tx.needsUpdate = true;
    };
    return { obj: g, update(t, an = []) {
      let crazy = false, bpm = o.bpm ?? 72;
      for (const a of [...an].sort((x, y) => x.t0 - y.t0)) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || 1));
        if (a.n === 'crazy') { crazy = true; bpm = 72 + (220 - 72) * u + Math.sin(t * 13) * 6; }
        if (a.n === 'normal') { crazy = false; bpm = 72; } }
      const k = Math.round(t * 15) + (crazy ? 'c' : 'n') + fontOK(); if (k !== key) { draw(t, crazy, bpm); key = k; }
    } };
  },

  ice58(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const ice = rb(1.3 * S, .6 * S, 1.0 * S, .12, new THREE.MeshStandardMaterial({ color: '#cdefff', transparent: true, opacity: .78, roughness: .05, metalness: .1, emissive: '#5fb8e0', emissiveIntensity: .25 }));
    g.add(ice);
    const mistM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .25, depthWrite: false });
    const puffs = []; for (let i = 0; i < 5; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.18 * S, 10, 8), mistM); g.add(p); puffs.push(p); }
    return { obj: g, update(t, an, sh) {
      puffs.forEach((p, i) => { const u = (t * .5 + i / 5) % 1; p.position.set((i - 2) * .25 * S, .3 * S + u * .9 * S, 0); p.scale.setScalar(.6 + u); });
      const c = chest(sh, o.on, o.off || [0, -1.25, .75]); if (!c) return; g.position.copy(toLocal(g, c.p)); g.quaternion.copy(c.q);
    } };
  },

  bossphoto58(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; box(1.5 * S, 1.8 * S, .1, M('#2b2f36'), 0, 0, 0, g);
    const P = canvasPlane(1.3 * S, 1.6 * S, 200, 246); P.p.position.z = .06; g.add(P.p); let drawn = null;
    const draw = () => { const c = P.cx; c.fillStyle = '#9fd0ff'; c.fillRect(0, 0, 200, 246);
      c.fillStyle = '#2a2d36'; c.fillRect(30, 170, 140, 76); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(80, 170); c.lineTo(120, 170); c.lineTo(100, 200); c.fill();
      c.fillStyle = '#c0392b'; c.fillRect(94, 178, 12, 60);
      c.fillStyle = '#e0b083'; c.fillRect(45, 50, 110, 120); c.fillStyle = '#3b2716'; c.fillRect(40, 70, 10, 40); c.fillRect(150, 70, 10, 40);
      c.fillStyle = '#111'; c.save(); c.translate(75, 98); c.rotate(.35); c.fillRect(-16, -4, 32, 8); c.restore(); c.save(); c.translate(125, 98); c.rotate(-.35); c.fillRect(-16, -4, 32, 8); c.restore();
      c.fillRect(68, 110, 12, 10); c.fillRect(120, 110, 12, 10); c.fillStyle = '#3b2716'; c.fillRect(70, 135, 60, 12); c.fillStyle = '#5a1a14'; c.fillRect(82, 154, 36, 6);
      c.save(); c.translate(0, 8); FT(c, ['BOSS'], 200, 40, { color: '#c0392b', maxSize: 34 }); c.restore();
      P.tx.needsUpdate = true; };
    return { obj: g, hold: { pos: [0, .35, .5], rot: [0, 0, 0] }, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },
});
export {};
