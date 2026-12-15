// Ep 57 "dadaji ki vasiyat" props (also reused by eps 58-60).
// board57    : floating board. o.on = cast name (follows the head; o.dy height, o.dx) or fixed at o.at.
//              o.label (top strip text), o.text (big text, "\n" = new line), o.style:
//                'will'  cream parchment, red border, dark-red text (vasiyat sheet)
//                'white' white board, black text (series banners look)
//                'red'   red frame, dark bg, yellow text (gaali)
//                'green' green frame, white bg, green text (money / success)
//              o.w / o.h board size (4.0 x 2.0), o.scale. anims pop {dur}, vanish {dur}, buzz {dur}, stamp {text, dur}
//              (a red rubber-stamp text slams on over the board, stays).
// doc57      : holdable paper. o.title (top strip), o.text (body), o.color (body text color), o.s scale.
// lifafa57   : holdable sealed envelope with a red wax seal and o.text (default "SIRF EK BAAR").
//              anims open {dur} (flap swings up, golden glow + rays burst out of it), glow.
// blast57    : one-shot shockwave at its position: white light ball, two expanding white rings (ground + upright),
//              ~40 glass shards that fly out and fall. anims blast {dur} (default 1.6). o.s scale, o.shards (count).
// dadaphoto57: garlanded framed photo of dadaji on a small stand (marigold maala). o.s scale.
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
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
function headPos(sh, name) { const A = sh?.actors?.[name]; if (!A || !A.c.head) return null; A.c.head.updateWorldMatrix(true, false); const p = new THREE.Vector3(); A.c.head.getWorldPosition(p); return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
function canvasPlane(W, H, cw, ch, both = true) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .8, roughness: .8 });
  const g = new THREE.Group();
  for (const s of (both ? [1, -1] : [1])) { const p = mesh(new THREE.PlaneGeometry(W, H), m, false); p.position.z = .01 * s; if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  return { g, cv, cx, tx };
}
const STY = {
  will:  { frame: '#b3121f', bg: '#fbf1d6', strip: '#b3121f', label: '#fff8e6', text: '#8a0f18' },
  white: { frame: '#ffffff', bg: '#ffffff', strip: '#111111', label: '#ffffff', text: '#111111' },
  red:   { frame: '#e8202a', bg: '#2a070a', strip: '#ff2e3b', label: '#ffffff', text: '#ffd21f' },
  green: { frame: '#16a34a', bg: '#f2fff5', strip: '#16a34a', label: '#ffffff', text: '#0f7a35' },
  blue:  { frame: '#2b7bf0', bg: '#10131c', strip: '#ffd21f', label: '#111111', text: '#ffffff' },
};

Object.assign(PROPS, {
  board57(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const st = { ...(STY[o.style] || STY.white), ...(o.colors || {}) }, W = o.w ?? 4.0, H = o.h ?? 2.0;
    inner.add(rb(W + .3, H + .3, .36, .22, M(st.frame, { roughness: .4 })));
    const cw = 520, ch = Math.round(520 * H / W);
    const P = canvasPlane(W, H, cw, ch); P.g.children.forEach(c => c.position.z = .185 * Math.sign(c.position.z)); inner.add(P.g);
    let drawn = null, stampTxt = null;
    const draw = stamp => {
      const { cx, tx } = P, w = cw, h = ch, hasL = o.label !== '' && o.label != null;
      cx.fillStyle = st.bg; cx.fillRect(0, 0, w, h);
      const sh = hasL ? h * (o.strip ?? .28) : 0;
      if (hasL) { cx.fillStyle = st.strip; cx.fillRect(0, 0, w, sh); cx.save(); FT(cx, [o.label], w * .94, sh, { color: st.label, maxSize: 60 }); cx.restore(); }
      cx.save(); cx.translate(w * .05, sh); FT(cx, String(o.text ?? '').split('\n'), w * .9, h - sh, { color: st.text, maxSize: o.maxSize || 110 }); cx.restore();
      if (stamp) {
        cx.save(); cx.translate(w / 2, h * .6); cx.rotate(-.22); cx.strokeStyle = '#e8131f'; cx.lineWidth = 10; cx.globalAlpha = .92;
        cx.strokeRect(-w * .4, -h * .2, w * .8, h * .4); FT(cx, [stamp], w * .76, h * .38, { color: '#e8131f', maxSize: 90 });
        // fitText draws centred on its own box: shift it back
        cx.restore();
      }
      tx.needsUpdate = true;
    };
    const S = o.scale ?? .8;
    return { obj: g, update(t, an = [], sh) {
      let sc = 1, shake = 0, stamp = null, stampK = 1;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .45));
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
        if (a.n === 'buzz' && t >= a.t0 && u < 1) shake = .3 * (1 - u);
        if (a.n === 'stamp' && t >= a.t0) { stamp = a.p?.text || 'REGISTERED'; stampK = u; if (u < 1) shake = Math.max(shake, .25 * (1 - u)); }
      }
      const k = (fontOK() ? 'f' : 'n') + (stamp || '');
      if (k !== drawn) { drawn = k; draw(stamp ? null : null); if (stamp) drawStamp(stamp); }
      inner.position.set(shake * Math.sin(t * 47), .08 * Math.sin(t * 3 + (o.phase ?? 1)), 0); inner.rotation.z = shake * .4 * Math.sin(t * 39);
      g.scale.setScalar(S * sc); g.visible = sc > .01;
      if (o.on && sh) { const q = headPos(sh, o.on); if (q) { q.y += o.dy ?? 2.3; if (o.dx) q.x += o.dx; g.position.copy(toLocal(g, q)); } }
      void stampK;
    } };
    function drawStamp(text) {
      const { cx, tx } = P, w = cw, h = ch;
      const c2 = document.createElement('canvas'); c2.width = Math.round(w * .78); c2.height = Math.round(h * .4); const x2 = c2.getContext('2d');
      x2.strokeStyle = '#e8131f'; x2.lineWidth = 10; x2.strokeRect(5, 5, c2.width - 10, c2.height - 10);
      FT(x2, [text], c2.width * .92, c2.height, { color: '#e8131f', maxSize: 90 });
      cx.save(); cx.translate(w / 2, h * .6); cx.rotate(-.2); cx.globalAlpha = .93; cx.drawImage(c2, -c2.width / 2, -c2.height / 2); cx.restore();
      tx.needsUpdate = true;
    }
  },

  doc57(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; box(1.3 * S, 1.7 * S, .04, M('#fbf6e6'), 0, 0, 0, g);
    const P = canvasPlane(1.22 * S, 1.6 * S, 240, 314, false); const c = P.cx; let drawn = null;
    const draw = () => { c.fillStyle = '#fbf6e6'; c.fillRect(0, 0, 240, 314); c.fillStyle = o.strip || '#b3121f'; c.fillRect(0, 0, 240, 64);
      FT(c, [o.title || 'VASIYAT'], 240, 64, { color: '#fff', maxSize: 44 });
      c.save(); c.translate(10, 70); FT(c, String(o.text || '~~~~~~\n~~~~~~\n~~~~~~').split('\n'), 220, 230, { color: o.color || '#333', maxSize: 54 }); c.restore();
      P.tx.needsUpdate = true; };
    P.g.position.z = .025; g.add(P.g);
    return { obj: g, hold: { pos: [0, .3, .5], rot: [0, 0, 0] }, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },

  lifafa57(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
    const paper = M('#f3e2b8', { roughness: .85 });
    box(1.6, 1.05, .06, paper, 0, 0, 0, inner);
    const P = canvasPlane(1.5, .4, 300, 80, false); let drawn = null;
    const draw = () => { const c = P.cx; c.fillStyle = '#f3e2b8'; c.fillRect(0, 0, 300, 80); FT(c, String(o.text || 'SIRF EK BAAR').split('\n'), 300, 80, { color: '#8a0f18', maxSize: 54 }); P.tx.needsUpdate = true; };
    P.g.position.set(0, -.3, .035); inner.add(P.g);
    const flapPivot = new THREE.Group(); flapPivot.position.set(0, .52, .04); inner.add(flapPivot);
    const flapGeo = new THREE.BufferGeometry(); flapGeo.setAttribute('position', new THREE.Float32BufferAttribute([-.8, 0, 0, .8, 0, 0, 0, -.42, 0], 3)); flapGeo.computeVertexNormals();
    const flap = new THREE.Mesh(flapGeo, new THREE.MeshStandardMaterial({ color: '#e6d09c', roughness: .85, side: THREE.DoubleSide })); flapPivot.add(flap);
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .05, 18), M('#b3121f', { roughness: .4 })); seal.rotation.x = Math.PI / 2; seal.position.set(0, -.36, .03); flapPivot.add(seal);
    const glowM = new THREE.MeshBasicMaterial({ color: '#fff2a8', transparent: true, opacity: 0, depthWrite: false });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12), glowM); glow.position.set(0, .55, .1); inner.add(glow);
    const rays = []; for (let i = 0; i < 10; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.6, .06), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#ffe27a', transparent: true, opacity: 0, depthWrite: false })); const pv = new THREE.Group(); pv.position.set(0, .55, .1); pv.rotation.z = (i - 4.5) * .22; r.position.y = .9; pv.add(r); inner.add(pv); rays.push(r); }
    return { obj: g, hold: { pos: [0, .3, .55], rot: [0, 0, 0] }, update(t, an = []) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      let open = 0, gl = 0;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .6));
        if (a.n === 'open' && t >= a.t0) { open = io(u); gl = Math.max(gl, u < 1 ? u : .7 + .3 * Math.sin(t * 9)); }
        if (a.n === 'glow' && t >= a.t0) gl = Math.max(gl, .5 + .5 * Math.sin(t * 6));
      }
      flapPivot.rotation.x = -open * 2.6; seal.visible = open < .15;
      glowM.opacity = .65 * gl; glow.scale.setScalar(.6 + gl * .8);
      rays.forEach((r, i) => { r.material.opacity = .8 * gl; r.scale.y = .4 + gl * (1 + .3 * Math.sin(t * 7 + i)); });
    } };
  },

  blast57(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const ballM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), ballM); g.add(ball);
    const ringM = () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1, .09, 8, 48), ringM()); r1.rotation.x = Math.PI / 2; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 8, 48), ringM()); g.add(r2);
    const glass = new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#6fb8e8', emissiveIntensity: .5, transparent: true, opacity: .85, roughness: .1, metalness: .2 });
    const sh = []; const N = o.shards ?? 40;
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(new THREE.TetrahedronGeometry(.18 + rnd(i) * .2, 0), glass); m.visible = false; g.add(m);
      const a = rnd(i + 3) * Math.PI * 2, up = .3 + rnd(i + 9) * .9, sp = 6 + rnd(i + 5) * 7;
      sh.push({ m, v: new THREE.Vector3(Math.cos(a) * sp, up * 8, Math.sin(a) * sp * .7), y0: 1 + rnd(i + 1) * 4 });
    }
    return { obj: g, update(t, an = []) {
      ballM.opacity = 0; r1.material.opacity = 0; r2.material.opacity = 0; sh.forEach(s => s.m.visible = false);
      for (const a of an) {
        if (a.n !== 'blast' || t < a.t0) continue; const d = a.dur || 1.6, u = (t - a.t0) / d; if (u > 1) continue;
        ballM.opacity = Math.max(0, 1 - u * 2.2); ball.scale.setScalar(S * (1 + u * 9));
        const R = S * (1 + u * 26); r1.scale.setScalar(R); r1.material.opacity = Math.max(0, .95 * (1 - u)); r1.position.y = .3;
        r2.scale.setScalar(S * (1 + u * 18)); r2.material.opacity = Math.max(0, .8 * (1 - u * 1.3));
        const tt = t - a.t0;
        sh.forEach((s, i) => { s.m.visible = true; s.m.position.set(s.v.x * tt * S, Math.max(0, s.y0 * S + s.v.y * tt - 9.8 * tt * tt), s.v.z * tt * S); s.m.rotation.set(tt * 9 + i, tt * 7, i); });
      }
    } };
  },

  dadaphoto57(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const inner = new THREE.Group(); inner.scale.setScalar(S); g.add(inner);
    const wood = M('#6e3d1a', { roughness: .6 });
    box(2.0, 2.5, .16, wood, 0, 0, 0, inner);
    const P = canvasPlane(1.7, 2.2, 220, 284, false); let drawn = null;
    const draw = () => { const c = P.cx; c.fillStyle = '#d8c9a8'; c.fillRect(0, 0, 220, 284);
      c.fillStyle = '#7a5a40'; c.fillRect(40, 210, 140, 74); // shoulders (kurta)
      c.fillStyle = '#f4f1e8'; c.fillRect(48, 214, 124, 70);
      c.fillStyle = '#c99266'; c.fillRect(55, 70, 110, 130); // face
      c.fillStyle = '#e6e6e6'; c.fillRect(55, 60, 110, 18); c.fillRect(48, 70, 10, 40); c.fillRect(162, 70, 10, 40); // white hair
      c.fillStyle = '#222'; c.fillRect(70, 112, 30, 6); c.fillRect(120, 112, 30, 6); c.strokeStyle = '#222'; c.lineWidth = 4; c.strokeRect(66, 104, 38, 24); c.strokeRect(116, 104, 38, 24); c.fillRect(104, 112, 12, 4);
      c.fillStyle = '#eeeeee'; c.fillRect(78, 150, 64, 14); // white mooch
      c.fillStyle = '#5a2a20'; c.fillRect(92, 172, 36, 6);
      c.fillStyle = '#c40018'; c.fillRect(105, 80, 10, 14); // tilak
      P.tx.needsUpdate = true; };
    P.g.position.z = .09; inner.add(P.g);
    const mg = [M('#ff8c00', { roughness: .7 }), M('#ffc21a', { roughness: .7 })];
    for (let i = 0; i <= 22; i++) { const u = i / 22, x = -.95 + u * 1.9, y = .95 - Math.sin(u * Math.PI) * 1.75; sph(.13, mg[i % 2], x, y, .2, inner, 8); }
    const leg = box(.12, 1.6, .12, wood, 0, -1.2, -.5, inner); leg.rotation.x = -.35;
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },
});
export {};
