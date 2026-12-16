// Ep 62 "set chhod" props (the In-this-town kid actor quits and walks off set; goopie.yt reel DgkjX3QNhM4).
// daal62      : yellow daal blobs raining over an area (w, d, h, n) + daal puddles.
// filmcam62   : cinema camera on a tripod, lens toward +z, blinking red REC light. o.s scale, o.h tripod height (3.2).
// lightstand62: film light on a stand: a glowing softbox facing +z. o.s, o.color, o.h (4.2), o.tilt.
// flat62      : a set wall. Front (-z side, painted facade with windows) / back (+z, raw plywood, diagonal braces,
//               sandbags, stencil o.label). o.w (8), o.h (7), o.color, o.door (x offset of a plain grey door, or null);
//               anims open {dur} swings the door.
// minisets62  : dark studio floor with a grid of small mohalla sets (houses, bunting, tiny camera + lights).
//               o.cols (4), o.rows (3), o.gap (16).
// phonehand62 : giant hand + phone in the sky; screen faces -z (glowing), back/camera bump +z. o.s. anims lower {dur}.
// pineapple62 : pineapple house with a round door + window. o.s.
// frog62      : blocky green frog (hops). anims cgi: turns into a flickering green wireframe.
// megaphone62 : holdable megaphone.
// raaz62      : glowing black "KAALA RAAZ" mystery box with a purple aura. anims pop.
// hatch62     : trapdoor with green lab glow, "SECRET LAB" sign + bobbing arrow once open. anims open.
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
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
const HOUSE = ['#ff6fa8', '#ffd23f', '#4fc3f7', '#8bd16a', '#ff9f43', '#b388ff', '#ff5a5a', '#5ad1c8'];
function textPlane(W, H, cw, ch, draw) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const p = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, transparent: true }), false);
  let done = null; const upd = () => { const k = fontOK() ? 'f' : 'n'; if (k !== done) { done = k; cx.clearRect(0, 0, cw, ch); draw(cx, cw, ch); tx.needsUpdate = true; } };
  return { p, upd };
}

Object.assign(PROPS, {
  daal62(o = {}) {
    const g = new THREE.Group(); const N = o.n || 260, W = o.w || 22, D = o.d || 14, H = o.h || 16;
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 8, 6), M('#f2b31c', { roughness: .35 }), N); im.frustumCulled = false; g.add(im);
    const sd = []; for (let i = 0; i < N; i++) sd.push([(rnd(i) - .5) * W, rnd(i + 99), (rnd(i + 7) - .5) * D, .7 + rnd(i + 3) * .6, .7 + rnd(i + 5) * .8]);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < 9; i++) { const pd = mesh(new THREE.CircleGeometry(.5 + rnd(i + 40) * .7, 16), M('#e9a614', { roughness: .3 }), false, true); pd.rotation.x = -Math.PI / 2; pd.position.set((rnd(i + 50) - .5) * W * .7, .03 + i * .002, (rnd(i + 60) - .5) * D * .6); g.add(pd); }
    return { obj: g, update(t) {
      sd.forEach(([x, ph, z, sp, sc], i) => { const y = H - ((t * .55 * sp + ph) % 1) * H; p.set(x, y, z); s.set(sc, sc * 1.25, sc); m4.compose(p, q, s); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true;
    } };
  },

  filmcam62(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1, H = (o.h ?? 3.2) * S; const blk = M('#1c1d22', { roughness: .35, metalness: .4 }), mt = M('#6b6f78', { metalness: .7, roughness: .3 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, leg = cyl(.06 * S, .08 * S, H * 1.05, mt, Math.cos(a) * .55 * S, H / 2, Math.sin(a) * .55 * S, g, 6); leg.rotation.set(Math.sin(a) * .18, 0, -Math.cos(a) * .18); }
    cyl(.2 * S, .2 * S, .25 * S, blk, 0, H, 0, g, 10);
    const body = new THREE.Group(); body.position.y = H + .55 * S; g.add(body);
    box(.9 * S, .9 * S, 1.5 * S, blk, 0, 0, 0, body); box(.5 * S, .35 * S, .9 * S, blk, 0, .6 * S, -.1 * S, body);
    const ln = cyl(.32 * S, .36 * S, .9 * S, M('#0d0d10', { roughness: .2 }), 0, 0, 1.15 * S, body, 18); ln.rotation.x = Math.PI / 2;
    const gl = mesh(new THREE.CircleGeometry(.27 * S, 18), M('#3a6cff', { roughness: .05, metalness: .8 }), false); gl.position.z = 1.61 * S; body.add(gl);
    box(1.2 * S, .12 * S, .5 * S, blk, 0, .45 * S, 1.75 * S, body); box(1.2 * S, .12 * S, .5 * S, blk, 0, -.45 * S, 1.75 * S, body);
    for (const s of [-1, 1]) { const r = cyl(.42 * S, .42 * S, .14 * S, blk, 0, .95 * S, s * .42 * S, body, 18); r.rotation.z = Math.PI / 2; }
    const rec = sph(.09 * S, EM('#ff2020', 2.2), .3 * S, .5 * S, .6 * S, body, 8);
    box(.6 * S, .45 * S, .06 * S, EM('#7fd3ff', .9), .62 * S, .1 * S, -.2 * S, body).rotation.y = -1.2;
    return { obj: g, update(t) { rec.visible = Math.floor(t * 1.6) % 2 === 0; } };
  },

  lightstand62(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1, H = (o.h ?? 4.2) * S, mt = M('#2a2c31', { metalness: .6, roughness: .4 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094; const leg = cyl(.05 * S, .05 * S, 1.3 * S, mt, Math.cos(a) * .5 * S, .35 * S, Math.sin(a) * .5 * S, g, 6); leg.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); }
    cyl(.06 * S, .06 * S, H, mt, 0, H / 2, 0, g, 6);
    const head = new THREE.Group(); head.position.y = H + .7 * S; head.rotation.x = -(o.tilt ?? .25); g.add(head);
    box(2.0 * S, 1.5 * S, .5 * S, M('#151518', { roughness: .6 }), 0, 0, -.2 * S, head);
    const f = mesh(new THREE.PlaneGeometry(1.8 * S, 1.3 * S), EM(o.color || '#fff6dc', 2.0), false); f.position.z = .06 * S; head.add(f);
    for (const s of [-1, 1]) { const d = box(.06 * S, 1.5 * S, .7 * S, M('#111'), s * 1.05 * S, 0, .3 * S, head); d.rotation.y = s * .5; }
    return { obj: g };
  },

  flat62(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 10, H = o.h ?? 10, DW = 2.8, DH = 6.6; const wood = M('#c9a06a', { roughness: .9 });
    const dx = o.door;
    const col = M(o.color || HOUSE[(o.seed ?? 1) % 8], { roughness: .85 });
    if (dx == null) box(W, H, .2, col, 0, H / 2, 0, g);
    else { const l = dx - DW / 2 + W / 2, r = W / 2 - (dx + DW / 2); if (l > 0) box(l, H, .2, col, -W / 2 + l / 2, H / 2, 0, g); if (r > 0) box(r, H, .2, col, W / 2 - r / 2, H / 2, 0, g); box(DW, H - DH, .2, col, dx, DH + (H - DH) / 2, 0, g); }
    box(W + .2, .3, .5, M('#ffffff'), 0, H, -.2, g);
    const win = M('#bfe6ff', { roughness: .2 });
    for (let c = -1; c <= 1; c += 2) for (let r = 0; r < Math.max(1, Math.floor((H - 3) / 3.2)); r++) { const wx = c * W * .3; if (dx != null && Math.abs(wx - dx) < DW) continue; box(1.8, 1.4, .1, M('#fff'), wx, 4.0 + r * 3.2, -.14, g); box(1.5, 1.1, .12, win, wx, 4.0 + r * 3.2, -.16, g); }
    for (let x = -W / 2 + .6; x <= W / 2 - .5; x += 2.6) {
      if (dx != null && Math.abs(x - dx) < DW / 2 + .4) continue;
      box(.25, H, .3, wood, x, H / 2, .28, g);
      const br = box(.22, H * 1.05, .22, wood, x, H * .42, H * .2, g); br.rotation.x = -.5;
      box(1.0, .5, .7, M('#6f6a4c', { roughness: 1 }), x, .25, H * .36, g);
    }
    const st = textPlane(3.6, 1.0, 360, 100, (c, w, h) => FT(c, [o.label || 'SET 7 - MOHALLA'], w, h, { color: '#3a2a14', maxSize: 70 }));
    st.p.position.set(dx != null ? (dx > 0 ? -W * .24 : W * .24) : 0, H * .7, .2); g.add(st.p);
    let hinge = null;
    if (dx != null) {
      box(DW, .3, .4, M('#6b6f78'), dx, DH, 0, g);
      hinge = new THREE.Group(); hinge.position.set(dx - DW / 2 + .1, 0, -.12); g.add(hinge);
      box(DW - .2, DH - .1, .12, M('#9aa1ab', { roughness: .5, metalness: .3 }), (DW - .2) / 2, DH / 2, 0, hinge);
      box(.16, .16, .22, M('#333'), DW - .5, DH * .48, -.1, hinge);
    }
    return { obj: g, update(t, an = []) {
      st.upd(); if (!hinge) return; let op = 0; for (const a of an) if (a.n === 'open' && t >= a.t0) op = io(clamp01((t - a.t0) / (a.dur || .8)));
      hinge.rotation.y = op * 1.7 * (o.dir ?? 1);
    } };
  },

  minisets62(o = {}) {
    const g = new THREE.Group(); const C = o.cols ?? 4, R = o.rows ?? 3, GP = o.gap ?? 16;
    const fl = mesh(new THREE.PlaneGeometry(C * GP + 60, R * GP + 60), M('#3a3c46', { roughness: 1 }), false, true); fl.rotation.x = -Math.PI / 2; g.add(fl);
    let k = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++, k++) {
      const s = new THREE.Group(); s.position.set((c - (C - 1) / 2) * GP, 0, (r - (R - 1) / 2) * GP); g.add(s);
      const fw = GP * .62;
      box(fw, .2, fw, M(['#e8c58a', '#d9d2c4', '#f0b98a', '#cfe3a2'][k % 4], { roughness: .9 }), 0, .1, 0, s);
      for (let i = 0; i < 3; i++) {
        const hh = 3 + rnd(k * 7 + i) * 2.2;
        box(fw / 3 - .2, hh, 1.0, M(HOUSE[(k * 3 + i) % 8], { roughness: .8 }), -fw / 3 + i * fw / 3, hh / 2, -fw / 2 + .5, s);
        box(1.0, hh * .9, fw / 3 - .2, M(HOUSE[(k * 3 + i + 3) % 8], { roughness: .8 }), -fw / 2 + .5, hh * .45, -fw / 3 + i * fw / 3, s);
        box(1.0, hh * .85, fw / 3 - .2, M(HOUSE[(k * 3 + i + 5) % 8], { roughness: .8 }), fw / 2 - .5, hh * .42, -fw / 3 + i * fw / 3, s);
        box(fw / 3 - .6, .8, .1, M('#bfe6ff'), -fw / 3 + i * fw / 3, hh * .6, -fw / 2 + 1.02, s);
      }
      for (let i = 0; i < 6; i++) box(.5, .4, .05, M(HOUSE[(i + k) % 8]), -fw / 2 + .8 + i * (fw - 1.6) / 5, 4.4 - Math.abs(i - 2.5) * .15, 0, s);
      const px = (rnd(k) - .5) * 3, pz = (rnd(k + 1) - .5) * 2;
      box(.8, 1.2, .5, M(HOUSE[(k + 4) % 8]), px, 1.1, pz, s); box(.7, .5, .45, M('#1f1f24'), px, .25, pz, s); box(.8, .8, .8, M('#c58c5c'), px, 2.1, pz, s);
      box(.6, .6, .9, M('#1c1d22'), 0, 1.6, fw / 2 + 1.6, s); cyl(.05, .05, 1.3, M('#555'), 0, .65, fw / 2 + 1.6, s, 5);
      for (const sx of [-1, 1]) { cyl(.05, .05, 3, M('#333'), sx * fw * .45, 1.5, fw / 2 + 1.2, s, 5); const p = mesh(new THREE.PlaneGeometry(1.1, .8), EM('#fff6dc', 1.8), false); p.position.set(sx * fw * .45, 3.2, fw / 2 + 1.1); p.rotation.y = Math.PI + sx * .5; s.add(p); }
    }
    return { obj: g };
  },

  phonehand62(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? 1;
    const sk = M(o.skin || '#e0a878', { roughness: .7 }), sl = M(o.sleeve || '#3a3d4a', { roughness: .8 });
    const ph = rb(3.2 * S, 6.2 * S, .36 * S, .35 * S, M('#1a1b20', { roughness: .25, metalness: .5 })); inner.add(ph);
    const scr = mesh(new THREE.PlaneGeometry(2.9 * S, 5.8 * S), EM('#9fd8ff', 1.4), false); scr.position.z = -.19 * S; scr.rotation.y = Math.PI; inner.add(scr);
    const bump = rb(1.3 * S, 1.3 * S, .2 * S, .2 * S, M('#2b2d33', { metalness: .6, roughness: .3 })); bump.position.set(-.8 * S, 2.2 * S, .26 * S); inner.add(bump);
    for (const [x, y] of [[-1.1, 2.5], [-.5, 2.5], [-1.1, 1.9]]) { const l = cyl(.22 * S, .22 * S, .12 * S, M('#0a0a0c', { roughness: .1, metalness: .9 }), x * S, y * S, .4 * S, inner, 14); l.rotation.x = Math.PI / 2; }
    const palm = rb(2.6 * S, 3.4 * S, 1.0 * S, .3 * S, sk); palm.position.set(.3 * S, -1.2 * S, .75 * S); inner.add(palm);
    for (let i = 0; i < 4; i++) { const f = rb(.95 * S, .62 * S, .62 * S, .2 * S, sk); f.position.set(-1.75 * S, (.2 - i * .75) * S, .05 * S); inner.add(f); }
    const th = rb(.66 * S, 1.6 * S, .66 * S, .22 * S, sk); th.position.set(1.75 * S, -.4 * S, .05 * S); th.rotation.z = -.25; inner.add(th);
    const arm = rb(2.2 * S, 9 * S, 2.0 * S, .4 * S, sl); arm.position.set(.4 * S, -6.6 * S, 1.2 * S); arm.rotation.x = -.35; inner.add(arm);
    return { obj: g, update(t, an = []) {
      let dn = 1; for (const a of an) if (a.n === 'lower') dn = t < a.t0 ? 0 : io(clamp01((t - a.t0) / (a.dur || 1.5)));
      inner.position.y = (1 - dn) * 22 * S + Math.sin(t * 1.1) * .12 * S; inner.rotation.z = Math.sin(t * .7) * .03;
    } };
  },

  pineapple62(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = '#f2a81c'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#b86b0c'; c.lineWidth = 7;
    for (let i = -256; i < 512; i += 40) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke(); c.beginPath(); c.moveTo(i + 256, 0); c.lineTo(i, 256); c.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 2);
    const body = mesh(new THREE.SphereGeometry(4 * S, 28, 20), new THREE.MeshStandardMaterial({ map: tx, roughness: .7 })); body.scale.set(1, 1.35, 1); body.position.y = 5.2 * S; g.add(body);
    const lf = M('#2f9e3a', { roughness: .7, flatShading: true });
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = mesh(new THREE.ConeGeometry(.7 * S, 4.5 * S, 4), lf); l.position.set(Math.cos(a) * 1.0 * S, 11.6 * S, Math.sin(a) * 1.0 * S); l.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); g.add(l); }
    const up = mesh(new THREE.ConeGeometry(.8 * S, 5.5 * S, 4), lf); up.position.y = 12.4 * S; g.add(up);
    const dr = mesh(new THREE.CircleGeometry(1.3 * S, 24), M('#6b3d14', { roughness: .8 }), false); dr.scale.y = 1.6; dr.position.set(0, 2.1 * S, 3.2 * S); g.add(dr);
    box(2.8 * S, .3 * S, 1.6 * S, M('#8a5a2e'), 0, .15 * S, 3.9 * S, g);
    const wn = mesh(new THREE.CircleGeometry(.75 * S, 20), M('#bfe6ff', { roughness: .1 }), false); wn.position.set(2.0 * S, 6.4 * S, 3.45 * S); wn.rotation.y = .5; g.add(wn);
    return { obj: g };
  },

  frog62(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const sk = M('#4cc23a', { roughness: .6 }), wire = new THREE.MeshBasicMaterial({ color: '#39ff6a', wireframe: true });
    const parts = [];
    const add = (geo, x, y, z, m = sk) => { const p = mesh(geo, m); p.position.set(x * S, y * S, z * S); g.add(p); parts.push(p); return p; };
    add(new RoundedBoxGeometry(1.6 * S, .9 * S, 1.4 * S, 3, .3 * S), 0, .55, 0);
    add(new RoundedBoxGeometry(1.3 * S, .7 * S, .9 * S, 3, .25 * S), 0, 1.15, .3);
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(.28 * S, 12, 10), s * .38, 1.55, .45, M('#ffffff'));
      add(new THREE.SphereGeometry(.14 * S, 10, 8), s * .38, 1.58, .66, M('#111'));
      add(new RoundedBoxGeometry(.5 * S, .35 * S, 1.0 * S, 2, .12 * S), s * .85, .2, -.1);
    }
    add(new THREE.BoxGeometry(.8 * S, .06 * S, .05 * S), 0, .98, .76, M('#1d5e14'));
    const ghosts = parts.map(p => { const w = new THREE.Mesh(p.geometry, wire); w.position.copy(p.position); w.scale.setScalar(1.02); w.visible = false; g.add(w); return w; });
    return { obj: g, update(t, an = []) {
      let cg = 0; for (const a of an) if (a.n === 'cgi' && t >= a.t0) cg = 1;
      const fl = cg && (Math.floor(t * 9) % 5 !== 0);
      parts.forEach(p => p.visible = !fl); ghosts.forEach(w => w.visible = !!cg);
      g.position.y = (o.y ?? 0) + Math.max(0, Math.sin(t * 3.2)) * .25 * S;
    } };
  },

  megaphone62() {
    const g = new THREE.Group(); const c = mesh(new THREE.CylinderGeometry(.45, .14, 1.1, 16, 1, true), M('#e8202a', { side: THREE.DoubleSide })); c.rotation.x = Math.PI / 2; c.position.z = .6; g.add(c);
    const r = mesh(new THREE.TorusGeometry(.45, .06, 6, 18), M('#ffffff')); r.position.z = 1.15; g.add(r);
    box(.15, .5, .2, M('#222'), 0, -.25, 0, g);
    return { obj: g, hold: { pos: [0, .1, .5], rot: [-1.45, 0, 0] } };
  },

  raaz62(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? 1;
    const bx = rb(1.6 * S, 1.3 * S, 1.3 * S, .12 * S, M('#121216', { roughness: .3, metalness: .4 })); bx.position.y = .65 * S; inner.add(bx);
    box(1.66 * S, .2 * S, 1.36 * S, EM('#9b6bff', 1.6), 0, 1.0 * S, 0, inner);
    const q = textPlane(1.3 * S, .6 * S, 260, 120, (c, w, h) => FT(c, ['KAALA RAAZ'], w, h, { color: '#e2ccff', maxSize: 60 }));
    q.p.position.set(0, .55 * S, .67 * S); inner.add(q.p);
    const aura = mesh(new THREE.SphereGeometry(1.4 * S, 18, 12), new THREE.MeshBasicMaterial({ color: '#9b59ff', transparent: true, opacity: .18, depthWrite: false }), false); aura.position.y = .7 * S; inner.add(aura);
    return { obj: g, update(t, an = []) {
      q.upd(); let sc = 1; for (const a of an) if (a.n === 'pop') sc = t < a.t0 ? 0 : Math.max(.001, back(clamp01((t - a.t0) / (a.dur || .45))));
      inner.scale.setScalar(sc); inner.visible = sc > .01; aura.scale.setScalar(1 + .08 * Math.sin(t * 5)); inner.rotation.y = Math.sin(t * 1.3) * .2;
    } };
  },

  hatch62(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    box(2.6 * S, .1 * S, 2.6 * S, M('#0f2a14'), 0, .02, 0, g);
    const gl = mesh(new THREE.PlaneGeometry(2.3 * S, 2.3 * S), new THREE.MeshBasicMaterial({ color: '#4dff7a' }), false); gl.rotation.x = -Math.PI / 2; gl.position.y = .08; g.add(gl);
    const hinge = new THREE.Group(); hinge.position.set(0, .1, -1.25 * S); g.add(hinge);
    box(2.5 * S, .18 * S, 2.5 * S, M('#7d8590', { metalness: .6, roughness: .35 }), 0, 0, 1.25 * S, hinge);
    const q = textPlane(2.6 * S, 1.2 * S, 320, 150, (c, w, h) => { c.fillStyle = '#0c1a10'; c.fillRect(0, 0, w, h); FT(c, ['SECRET LAB'], w, h, { color: '#39ff6a', maxSize: 70 }); });
    q.p.position.set(0, 3.4 * S, -.6 * S); g.add(q.p);
    const ar = mesh(new THREE.ConeGeometry(.5 * S, .9 * S, 4), new THREE.MeshBasicMaterial({ color: '#39ff6a' })); ar.rotation.x = Math.PI; g.add(ar);
    return { obj: g, update(t, an = []) {
      q.upd(); let op = 0; for (const a of an) if (a.n === 'open' && t >= a.t0) op = io(clamp01((t - a.t0) / (a.dur || .8)));
      hinge.rotation.x = -op * 1.9; q.p.visible = ar.visible = op > .5; ar.position.y = 2.0 * S + Math.sin(t * 6) * .2;
    } };
  },
});
