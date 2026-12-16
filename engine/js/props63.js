// Ep 63 "sone ki sui" props (golden needle in a giant haystack; goopie.yt reel DgLb6WotY0w).
// haystack63 : giant golden hay dome + straw-strewn ground skirt + poking straws. o.r (16), o.h (24), o.skirt (34).
//              anims ("level", at, {to, dur}) height/size scale to `to` (mountain 1 -> hill .45 -> pile .15 -> 0; at 0 a single
//              straw stands in the middle); ("puff", at) straws fly up from the top.
// needle63   : golden needle with a glowing sparkle star. o.s, o.tilt. anims pop, glint.
// bunneedle63: the golden needle stuck through the grey bun of cast o.on (follows the head). anims glint (sparkle flash).
// stall63    : "1 TINKA = 1 SIKKA" market stall: striped awning, bunting, coin pile, hay bale. o.s.
// coin63     : big gold coin (spins). o.s. anims pop.
// boot63     : old brown boot (holdable or standalone).
// spoon63 / goldpick63 / pick63 (plain toothpick) / blower63 / vac63 / fork63 / dyn63 / armhay63 : holdables.
// boom63     : dynamite blast (orange-white fireball + smoke + flying straws) at anim "boom".
// crater63   : brown crater ring dug in the hay ground. o.r (5). anims pop.
// strawfly63 : burst of straws flying out of a point, anim "burst" {n, dur}; o.loop true = keeps spraying (blower/vacuum).
// khoya63    : KHOYA PAYA (lost & found) booth: red sign, counter, small piano, hanging keys, umbrella.
// goldpond63 : round stone-rim pond full of glowing gold, lily pad. o.r (5).
// cow63      : blocky white cow with black patches + pink snout. anims burp (head bob + green-ish puff), chew.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const ss = k => k * k * (3 - 2 * k);
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .5 });
const GOLD = () => new THREE.MeshStandardMaterial({ color: '#ffcf3a', emissive: '#ffb300', emissiveIntensity: .55, metalness: .7, roughness: .25 });
const popS = (t, an, d = .45) => { let s = 1, has = false; for (const a of an) if (a.n === 'pop') { has = true; s = t < a.t0 ? .0001 : Math.max(.0001, back(clamp01((t - a.t0) / (a.dur || d)))); } return has ? s : 1; };

let STRAWTEX = null;
function strawTex() {
  if (STRAWTEX) return STRAWTEX;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = '#d9a527'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = rnd(i) * 512, y = rnd(i + 3) * 512, a = (rnd(i + 7) - .5) * 1.6 + (i % 3 ? 0 : Math.PI / 2), L = 14 + rnd(i + 9) * 38;
    const k = rnd(i + 11); c.strokeStyle = k < .33 ? '#f6d35a' : k < .66 ? '#e8b934' : k < .85 ? '#b9821c' : '#fff0a0';
    c.lineWidth = 1.2 + rnd(i + 13) * 2.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
  }
  STRAWTEX = new THREE.CanvasTexture(cv); STRAWTEX.colorSpace = THREE.SRGBColorSpace; STRAWTEX.wrapS = STRAWTEX.wrapT = THREE.RepeatWrapping; STRAWTEX.anisotropy = 4;
  return STRAWTEX;
}
const hayM = (rep = 4) => { const t = strawTex().clone(); t.needsUpdate = true; t.repeat.set(rep, rep); return new THREE.MeshStandardMaterial({ color: '#ffffff', map: t, roughness: 1 }); };
function textPlane(W, H, cw, ch, draw) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const p = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, transparent: true }), false);
  let done = null; const upd = () => { const k = fontOK() ? 'f' : 'n'; if (k !== done) { done = k; cx.clearRect(0, 0, cw, ch); draw(cx, cw, ch); tx.needsUpdate = true; } };
  return { p, upd };
}
function sign(W, H, lines, bg, fg, cw = 512) {
  const ch = Math.round(cw * H / W);
  return textPlane(W, H, cw, ch, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = w * .02; c.strokeRect(w * .02, w * .02, w - w * .04, h - w * .04); c.fillStyle = fg; FT(c, lines, w, h, { color: fg, maxSize: 200 }); });
}
// straw instanced sticks (thin boxes) used by several props
function strawSticks(n, mat) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, 1.1, .07), mat, n); im.frustumCulled = false; return im; }
const STRAWM = () => M('#f3cf55', { roughness: .8 });
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), e4 = new THREE.Euler();

let CAM = null; const _pq = new THREE.Quaternion();
function faceCam(obj) { if (!CAM || !obj.parent) return; obj.parent.getWorldQuaternion(_pq); obj.quaternion.copy(_pq.invert().multiply(CAM.quaternion)); }
function sparkle(size = 1) {   // 4-point star, additive
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.12 * size, 1.6 * size), m); p.rotation.z = r; g.add(p); }
  for (const r of [Math.PI / 4, -Math.PI / 4]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.07 * size, .8 * size), m); p.rotation.z = r; g.add(p); }
  const halo = new THREE.Mesh(new THREE.CircleGeometry(.45 * size, 24), new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(halo); halo.onBeforeRender = (r, sc, c) => { CAM = c; };
  g.userData.mats = [m, halo.material]; return g;
}

Object.assign(PROPS, {
  haystack63(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 16, H = o.h ?? 24, SK = o.skirt ?? 34;
    const skirt = mesh(new THREE.CircleGeometry(SK, 48), hayM(22), false, true); skirt.rotation.x = -Math.PI / 2; skirt.position.y = .04; g.add(skirt);
    const dome = new THREE.Group(); g.add(dome);
    const geo = new THREE.SphereGeometry(1, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2);
    // lumpy surface
    const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const n = 1 + .035 * Math.sin(x * 9 + z * 5) + .03 * Math.sin(y * 13 + x * 4) + .02 * Math.sin(z * 17); pa.setXYZ(i, x * n, y * n, z * n); }
    geo.computeVertexNormals();
    const d = mesh(geo, hayM(14), true, true); dome.add(d); dome.scale.set(R, H, R);
    // base ring of loose hay
    const ring = mesh(new THREE.TorusGeometry(1.02, .09, 10, 48), hayM(8)); ring.rotation.x = Math.PI / 2; ring.scale.set(1, 1, .5); dome.add(ring);
    // poking straws on the surface
    const N = o.n ?? 320; const im = strawSticks(N, STRAWM()); g.add(im);
    const SP = []; for (let i = 0; i < N; i++) { const th = rnd(i) * Math.PI * 2, ph = Math.acos(1 - rnd(i + 1) * .98); SP.push([th, ph, (rnd(i + 2) - .5) * 1.4, (rnd(i + 3) - .5) * 1.4, .5 + rnd(i + 4) * .7]); }
    // ground straws
    const NG = 260; const ig = strawSticks(NG, STRAWM()); g.add(ig);
    for (let i = 0; i < NG; i++) { const a = rnd(i + 50) * Math.PI * 2, rr = R * (.95 + rnd(i + 51) * 1.0); e4.set(Math.PI / 2, 0, rnd(i + 52) * 6.28); q4.setFromEuler(e4); s4.setScalar(1.2 + rnd(i + 53)); p4.set(Math.cos(a) * rr, .08, Math.sin(a) * rr); m4.compose(p4, q4, s4); ig.setMatrixAt(i, m4); }
    ig.instanceMatrix.needsUpdate = true;
    const one = new THREE.Group(); g.add(one); const os = mesh(new THREE.BoxGeometry(.12, 2.2, .12), STRAWM()); os.position.y = 1.0; os.rotation.z = .12; one.add(os); one.visible = false;
    // puff straws
    const NP = 90; const ip = strawSticks(NP, STRAWM()); g.add(ip);
    let lastK = -1;
    return { obj: g, update(t, an = []) {
      let k = 1, puff = -9;
      for (const a of an) {
        if (a.n === 'level' && t >= a.t0) { const from = a.p?.from ?? k; const u = ss(clamp01((t - a.t0) / (a.dur || 1.2))); k = from + ((a.p?.to ?? .4) - from) * u; }
        if (a.n === 'puff' && t >= a.t0) puff = a.t0;
      }
      const kk = Math.max(.001, k); dome.scale.set(R * (.55 + .45 * kk), H * kk, R * (.55 + .45 * kk)); dome.visible = k > .01; one.visible = k <= .01;
      if (Math.abs(kk - lastK) > 1e-4) {
        lastK = kk; const rx = R * (.55 + .45 * kk), hy = H * kk;
        for (let i = 0; i < N; i++) { const [th, ph, ax, az, L] = SP[i]; const sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th);
          p4.set(sx * rx * 1.01, sy * hy * 1.01, sz * rx * 1.01); e4.set(ax + Math.atan2(sz, sy) * .5, th, az - Math.atan2(sx, sy) * .5); q4.setFromEuler(e4); s4.set(1, L, 1); m4.compose(p4, q4, s4); im.setMatrixAt(i, m4); }
        im.instanceMatrix.needsUpdate = true; im.visible = k > .01;
      }
      for (let i = 0; i < NP; i++) {
        const lt = t - puff - rnd(i + 200) * .3; if (lt < 0 || lt > 2.2) { s4.setScalar(.0001); m4.compose(p4.set(0, -5, 0), q4.identity(), s4); ip.setMatrixAt(i, m4); continue; }
        const a = rnd(i + 210) * 6.28, v = 4 + rnd(i + 211) * 7, top = H * Math.max(.05, k);
        p4.set(Math.cos(a) * v * lt * .6, top + v * lt * 1.3 - 9 * lt * lt, Math.sin(a) * v * lt * .6); e4.set(lt * 7 + i, lt * 5, i); q4.setFromEuler(e4); s4.setScalar(1.3); m4.compose(p4, q4, s4); ip.setMatrixAt(i, m4);
      }
      ip.instanceMatrix.needsUpdate = true;
    } };
  },

  needle63(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? 1; inner.scale.setScalar(S);
    const gm = GOLD();
    const shaft = mesh(new THREE.CylinderGeometry(.06, .06, 2.4, 10), gm); inner.add(shaft);
    const tip = mesh(new THREE.ConeGeometry(.06, .5, 10), gm); tip.position.y = -1.45; tip.rotation.x = Math.PI; inner.add(tip);
    const eye = mesh(new THREE.TorusGeometry(.13, .045, 8, 16), gm); eye.position.y = 1.32; eye.scale.set(.7, 1.3, 1); inner.add(eye);
    inner.rotation.z = o.tilt ?? .6;
    const sp = sparkle(.75 * S); sp.position.set(.3, .5, .3); g.add(sp);
    return { obj: g, update(t, an = [], sh) {
      const s = popS(t, an); g.scale.setScalar(s);
      let gl = 0; for (const a of an) if (a.n === 'glint' && t >= a.t0) gl = Math.max(gl, 1 - clamp01((t - a.t0) / (a.dur || .8)));
      const pulse = .75 + .25 * Math.sin(t * 6); sp.scale.setScalar(pulse + gl * 1.2); sp.rotation.z = t * .8;
      inner.rotation.y = Math.sin(t * 1.3) * .5;
      faceCam(sp);
    } };
  },

  bunneedle63(o = {}) {
    const root = new THREE.Group(); root.matrixAutoUpdate = false; const gm = GOLD();
    const nd = new THREE.Group(); nd.position.set(0, .98, -.22); nd.rotation.set(.25, 0, 1.15); root.add(nd);
    const shaft = mesh(new THREE.CylinderGeometry(.035, .035, 1.25, 8), gm); nd.add(shaft);
    const tip = mesh(new THREE.ConeGeometry(.035, .22, 8), gm); tip.position.y = -.72; tip.rotation.x = Math.PI; nd.add(tip);
    const eye = mesh(new THREE.TorusGeometry(.07, .025, 6, 12), gm); eye.position.y = .68; eye.scale.set(.7, 1.3, 1); nd.add(eye);
    if (o.pick) { shaft.material = M('#d9b27a', { roughness: .8 }); tip.material = shaft.material; eye.visible = false; }
    const sp = sparkle(.55); sp.position.set(.45, 1.0, -.1); root.add(sp); sp.visible = false;
    const inv = new THREE.Matrix4(); const camQ = new THREE.Quaternion(), pq = new THREE.Quaternion();
    return { obj: root, update(t, an = [], sh) {
      let gl = -1; for (const a of an) if (a.n === 'glint' && t >= a.t0 && t < a.t0 + (a.dur || 1.2)) gl = (t - a.t0) / (a.dur || 1.2);
      sp.visible = !o.pick && (gl >= 0 || !!o.glow); const k = gl >= 0 ? Math.sin(Math.PI * gl) : .5 + .2 * Math.sin(t * 5); sp.scale.setScalar(.3 + k * 1.1); sp.rotation.z = t * 2;
      const h = o.on && sh?.actors?.[o.on]?.c?.head;
      if (h) { h.updateMatrixWorld(true); root.parent?.updateMatrixWorld(true); inv.copy(root.parent ? root.parent.matrixWorld : new THREE.Matrix4()).invert(); root.matrix.multiplyMatrices(inv, h.matrixWorld); root.matrixWorldNeedsUpdate = true; }
      root.visible = !!h;
      if (sp.visible) { root.updateMatrixWorld(true); faceCam(sp); }
    } };
  },

  stall63(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; g.scale.setScalar(S); const wood = M('#8a5a34', { roughness: .8 });
    box(7, 2.4, 2.2, M('#c0392b', { roughness: .8 }), 0, 1.2, 0, g); box(7.3, .25, 2.5, wood, 0, 2.5, 0, g);
    box(6.6, 1.0, .08, M('#ffffff'), 0, 1.4, 1.12, g);
    for (const sx of [-3.5, 3.5]) for (const sz of [-1.0, 1.0]) box(.25, 5.2, .25, wood, sx, 2.6, sz, g);
    // striped awning
    for (let i = 0; i < 8; i++) { const st = box(7.6 / 8, .18, 3.0, M(i % 2 ? '#ffffff' : '#e8202a', { roughness: .8 }), -3.8 + 7.6 / 16 + i * 7.6 / 8, 5.5, .3, g); st.rotation.x = -.18; }
    const sg = sign(5.2, 1.2, ['1 TINKA = 1 SIKKA'], '#ffe14a', '#1b1b1b'); sg.p.position.set(0, 6.6, .9); g.add(sg.p);
    const sg2 = sign(5.4, .75, ['BHOOSA BANK'], '#ffffff', '#c0392b'); sg2.p.position.set(0, 1.45, 1.17); g.add(sg2.p);
    // bunting
    const cols = ['#e8202a', '#ffd21f', '#2b7bf0', '#3ab54a', '#ff7f27', '#b04fd6'];
    for (let i = 0; i < 12; i++) { const f = mesh(new THREE.ConeGeometry(.22, .45, 3), M(cols[i % 6])); f.rotation.x = Math.PI; f.rotation.y = Math.PI / 6; f.position.set(-3.3 + i * .6, 4.75 - Math.sin(i / 11 * Math.PI) * .25, 1.05); g.add(f); }
    // coin pile + hay bale
    for (let i = 0; i < 26; i++) { const c = cyl(.28, .28, .07, GOLD(), -2.2 + (rnd(i) - .5) * 1.2, 2.66 + Math.floor(i / 7) * .08 + rnd(i + 2) * .1, .3 + (rnd(i + 1) - .5) * .9, g, 14); c.rotation.set(rnd(i + 3) * .5, 0, rnd(i + 4) * .5); }
    const bale = mesh(new RoundedBoxGeometry(1.8, 1.0, 1.2, 2, .15), hayM(1)); bale.position.set(2.0, 3.15, .2); g.add(bale);
    return { obj: g, update() { sg.upd(); sg2.upd(); } };
  },

  coin63(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const c = cyl(.6 * S, .6 * S, .12 * S, GOLD(), 0, 0, 0, g, 24); c.rotation.x = Math.PI / 2;
    const rim = mesh(new THREE.TorusGeometry(.6 * S, .05 * S, 6, 24), GOLD()); g.add(rim);
    return { obj: g, update(t, an = []) { g.scale.setScalar(popS(t, an)); g.rotation.y = t * 3; } };
  },

  boot63(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const lm = M('#6b3d1e', { roughness: .85 }), sole = M('#2a1a10');
    const b = new THREE.Group(); b.scale.setScalar(S); g.add(b);
    box(.6, 1.1, .6, lm, 0, .75, 0, b); box(.62, .45, 1.15, lm, 0, .25, .28, b); box(.66, .12, 1.2, sole, 0, .04, .28, b); box(.66, .1, .64, M('#4a2a14'), 0, 1.3, 0, b);
    if (o.held) b.rotation.set(Math.PI, 0, 0);
    return { obj: g, hold: { pos: [0, -.1, .4], rot: [0, 0, 0] }, update(t, an = []) { g.scale.setScalar(popS(t, an)); } };
  },

  spoon63() {
    const g = new THREE.Group(); const st = M('#cfd6dd', { metalness: .8, roughness: .25 });
    box(.09, 1.0, .05, st, 0, 0, 0, g); const bowl = mesh(new THREE.SphereGeometry(.2, 14, 10), st); bowl.scale.set(1, 1.4, .35); bowl.position.y = .62; g.add(bowl);
    return { obj: g, hold: { pos: [0, -.15, .35], rot: [1.2, 0, 0] } };
  },
  goldpick63() {
    const g = new THREE.Group(); const m = GOLD(); const s = mesh(new THREE.CylinderGeometry(.035, .035, 1.0, 8), m); g.add(s);
    for (const y of [-.56, .56]) { const tp = mesh(new THREE.ConeGeometry(.035, .14, 8), m); tp.position.y = y; if (y < 0) tp.rotation.x = Math.PI; g.add(tp); }
    const sp = sparkle(.5); sp.position.set(0, .5, .1); g.add(sp);
    return { obj: g, hold: { pos: [0, .2, .35], rot: [0, 0, 0] }, update(t) { sp.scale.setScalar(.7 + .3 * Math.sin(t * 6)); } };
  },
  pick63() {
    const g = new THREE.Group(); const s = mesh(new THREE.CylinderGeometry(.03, .03, .9, 8), M('#d9b27a')); g.add(s);
    return { obj: g, hold: { pos: [0, .2, .35], rot: [0, 0, 0] } };
  },
  fork63() {   // pitchfork (tines down)
    const g = new THREE.Group(); const w = M('#8a5a2e'), mt = M('#9aa0aa', { metalness: .6, roughness: .35 });
    cyl(.07, .07, 3.2, w, 0, -.4, 0, g, 8); box(.8, .1, .1, mt, 0, -2.0, 0, g);
    for (const x of [-.36, -.12, .12, .36]) cyl(.035, .02, .9, mt, x, -2.45, 0, g, 6);
    return { obj: g, hold: { pos: [0, 0, .3], rot: [0, 0, 0] } };
  },
  blower63() {
    const g = new THREE.Group(); const o1 = M('#ff7f27', { roughness: .6 }), dk = M('#2b2b2b');
    const body = rb(.7, .6, 1.1, .15, o1); body.position.set(0, -.25, .1); g.add(body);
    const tube = mesh(new THREE.CylinderGeometry(.16, .2, 2.2, 12), dk); tube.rotation.x = Math.PI / 2; tube.position.set(0, -.35, 1.6); g.add(tube);
    return { obj: g, hold: { pos: [0, 0, .2], rot: [0, 0, 0] } };
  },
  vac63() {
    const g = new THREE.Group(); const b = M('#2b7bf0', { roughness: .5 }), dk = M('#222');
    const can = mesh(new THREE.CylinderGeometry(.45, .45, 1.2, 16), b); can.position.set(0, -1.6, -.4); g.add(can);
    const hose = mesh(new THREE.TorusGeometry(.7, .08, 8, 16, Math.PI), dk); hose.position.set(0, -.9, .1); hose.rotation.y = Math.PI / 2; g.add(hose);
    const wand = mesh(new THREE.CylinderGeometry(.08, .08, 2.0, 10), M('#aab2ba', { metalness: .6 })); wand.rotation.x = 1.2; wand.position.set(0, -.6, 1.1); g.add(wand);
    box(.9, .18, .35, dk, 0, -1.05, 2.0, g);
    return { obj: g, hold: { pos: [0, .1, .2], rot: [0, 0, 0] } };
  },
  dyn63() {
    const g = new THREE.Group(); const r = M('#d0202a', { roughness: .6 });
    for (const x of [-.18, 0, .18]) cyl(.11, .11, .9, r, x, .15, 0, g, 12);
    box(.62, .12, .26, M('#222'), 0, .15, 0, g);
    const fuse = mesh(new THREE.CylinderGeometry(.02, .02, .45, 6), M('#ddd')); fuse.position.set(0, .8, 0); fuse.rotation.z = .4; g.add(fuse);
    const spk = sparkle(.35); spk.position.set(-.1, 1.02, .05); g.add(spk);
    return { obj: g, hold: { pos: [0, .1, .3], rot: [0, 0, 0] }, update(t) { spk.scale.setScalar(.6 + .5 * Math.abs(Math.sin(t * 23))); spk.rotation.z = t * 9; } };
  },
  armhay63() {   // armful of hay held against the chest
    const g = new THREE.Group(); const h = mesh(new THREE.SphereGeometry(1, 16, 12), hayM(1)); h.scale.set(1.1, .7, .7); g.add(h);
    const im = strawSticks(40, STRAWM()); g.add(im);
    for (let i = 0; i < 40; i++) { p4.set((rnd(i) - .5) * 2, (rnd(i + 1) - .5) * 1.2, (rnd(i + 2) - .5) * 1.2); e4.set(rnd(i + 3) * 3, rnd(i + 4) * 3, rnd(i + 5) * 3); q4.setFromEuler(e4); s4.setScalar(1); m4.compose(p4, q4, s4); im.setMatrixAt(i, m4); }
    im.instanceMatrix.needsUpdate = true;
    return { obj: g, hold: { pos: [-.9, .2, .7], rot: [0, 0, 0] } };
  },

  boom63(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const fire = mesh(new THREE.SphereGeometry(1, 20, 14), EM('#ff5a00', 1.0), false); g.add(fire);
    const core = mesh(new THREE.SphereGeometry(.6, 16, 12), EM('#ffd23a', 1.6), false); g.add(core);
    const smoke = []; for (let i = 0; i < 10; i++) { const s = mesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshStandardMaterial({ color: '#8d8a86', transparent: true, opacity: .8, roughness: 1 }), false); g.add(s); smoke.push(s); }
    const NP = 120; const ip = strawSticks(NP, STRAWM()); g.add(ip);
    return { obj: g, update(t, an = []) {
      let b = -99; for (const a of an) if (a.n === 'boom') b = a.t0; const lt = t - b;
      const on = lt >= 0 && lt < 3.0; g.visible = on; if (!on) return;
      const f = clamp01(lt / .25), fade = 1 - clamp01((lt - .25) / .6);
      fire.scale.setScalar(S * (1 + 5 * f) * Math.max(.001, fade)); core.scale.setScalar(S * (1 + 3 * f) * Math.max(.001, fade));
      fire.position.y = core.position.y = S * 2;
      smoke.forEach((s, i) => { const a = i / 10 * 6.28, u = clamp01(lt / 2.5); s.position.set(Math.cos(a) * S * (2 + 5 * u), S * (2 + 6 * u + i % 3), Math.sin(a) * S * (2 + 5 * u)); s.scale.setScalar(S * (1.2 + 2.5 * u) * clamp01(lt / .2)); s.material.opacity = .8 * (1 - u); });
      for (let i = 0; i < NP; i++) { const a = rnd(i) * 6.28, v = 8 + rnd(i + 1) * 12; p4.set(Math.cos(a) * v * lt * .7 * S, S * 2 + v * lt * 1.2 - 9 * lt * lt, Math.sin(a) * v * lt * .7 * S); e4.set(lt * 9 + i, lt * 7, i); q4.setFromEuler(e4); s4.setScalar(1.4 * S); m4.compose(p4, q4, s4); ip.setMatrixAt(i, m4); }
      ip.instanceMatrix.needsUpdate = true;
    } };
  },
  crater63(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 5; const dirt = M('#6b4a2a', { roughness: 1 }), dark = M('#3a2614', { roughness: 1 });
    const pit = mesh(new THREE.CircleGeometry(R, 32), dark, false, true); pit.rotation.x = -Math.PI / 2; pit.position.y = .06; g.add(pit);
    const rim = mesh(new THREE.TorusGeometry(R, R * .18, 10, 36), dirt); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1, .45); rim.position.y = .1; g.add(rim);
    const inner = mesh(new THREE.CircleGeometry(R * .6, 24), M('#2a1a0c', { roughness: 1 }), false, true); inner.rotation.x = -Math.PI / 2; inner.position.y = .08; g.add(inner);
    return { obj: g, update(t, an = []) { g.scale.setScalar(popS(t, an, .2)); } };
  },
  strawfly63(o = {}) {
    const g = new THREE.Group(); const NP = o.n ?? 70; const ip = strawSticks(NP, STRAWM()); g.add(ip); const dir = o.dir ?? [0, 1, 0];
    return { obj: g, update(t, an = []) {
      let b = -99, dur = 1.6; for (const a of an) if (a.n === 'burst') { b = a.t0; dur = a.dur || 1.6; }
      for (let i = 0; i < NP; i++) {
        let lt;
        if (o.loop && b > -50) { const per = .9; lt = ((t - b) + rnd(i + 5) * per) % per; if (t < b || t > b + dur) lt = -1; }
        else lt = t - b - rnd(i + 5) * .25;
        if (lt < 0 || lt > 1.8) { m4.compose(p4.set(0, -50, 0), q4.identity(), s4.setScalar(.0001)); ip.setMatrixAt(i, m4); continue; }
        const a = rnd(i) * 6.28, sp = (rnd(i + 1) - .5) * 2, v = 5 + rnd(i + 2) * 5;
        p4.set(dir[0] * v * lt + Math.cos(a) * sp * lt * 2, dir[1] * v * lt + Math.sin(a) * sp * lt * 2 - 6 * lt * lt * (o.loop ? .3 : 1), dir[2] * v * lt + sp * lt);
        e4.set(lt * 9 + i, lt * 6, i); q4.setFromEuler(e4); s4.setScalar(1.1); m4.compose(p4, q4, s4); ip.setMatrixAt(i, m4);
      }
      ip.instanceMatrix.needsUpdate = true;
    } };
  },

  khoya63(o = {}) {
    const g = new THREE.Group(); const wood = M('#9a6a3e', { roughness: .8 }), red = M('#d0202a', { roughness: .7 });
    box(6, 1.6, 1.8, wood, 0, .8, 0, g); box(6.3, .2, 2.0, M('#6b4524'), 0, 1.7, 0, g);
    for (const sx of [-2.9, 2.9]) box(.25, 6.2, .25, M('#6b4524'), sx, 3.1, -.6, g);
    const sg = sign(5.2, 1.4, ['KHOYA PAYA'], '#d0202a', '#ffffff'); sg.p.position.set(0, 5.6, -.45); g.add(sg.p);
    const sg2 = sign(3.6, .6, ['LOST & FOUND'], '#ffe14a', '#1b1b1b'); sg2.p.position.set(0, 4.55, -.45); g.add(sg2.p);
    // small piano on the counter (left)
    const pn = new THREE.Group(); pn.position.set(-1.8, 1.8, 0); g.add(pn);
    box(1.8, 1.3, .8, M('#1b1b1b', { roughness: .35 }), 0, .65, 0, pn); box(1.7, .1, .35, M('#ffffff'), 0, .75, .55, pn);
    for (let i = 0; i < 6; i++) box(.08, .06, .2, M('#111'), -.6 + i * .24, .82, .6, pn);
    // keys hanging on a hook rail
    box(2.2, .08, .08, M('#666'), 1.4, 3.6, -.5, g);
    for (let i = 0; i < 4; i++) { const k = new THREE.Group(); k.position.set(.6 + i * .5, 3.3, -.45); g.add(k); const r = mesh(new THREE.TorusGeometry(.12, .03, 6, 12), GOLD()); k.add(r); box(.06, .35, .03, M('#c9c9c9', { metalness: .7 }), 0, -.25, 0, k); }
    // umbrella leaning
    const um = new THREE.Group(); um.position.set(2.6, 0, .9); um.rotation.z = -.25; g.add(um);
    cyl(.04, .04, 2.2, M('#333'), 0, 1.1, 0, um, 6); const cn = mesh(new THREE.ConeGeometry(.35, 1.2, 8), M('#2b7bf0')); cn.position.y = 1.6; um.add(cn);
    return { obj: g, update() { sg.upd(); sg2.upd(); } };
  },

  dabbu63(o = {}) {   // frog62 that can leap along arcs: anims ("leap", at, {to:[dx,dy,dz] offset from start, dur, h}), ("hide", at), ("appear", at)
    const g = new THREE.Group(); const mv = new THREE.Group(); g.add(mv); const f = PROPS.frog62({ s: o.s ?? .8 }); mv.add(f.obj); f.obj.rotation.y = o.yaw ?? 0;
    return { obj: g, update(t, an = [], sh) {
      f.update(t, [], sh); let pos = [0, 0, 0], vis = true; const lp = an.filter(a => a.n === 'leap').sort((a, b) => a.t0 - b.t0);
      for (const a of lp) { if (t < a.t0) break; const to = a.p?.to || [0, 0, 3], u = clamp01((t - a.t0) / (a.dur || .7)), from = pos.slice();
        pos = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + Math.sin(Math.PI * u) * (a.p?.h ?? 2.5), from[2] + (to[2] - from[2]) * u]; if (u >= 1) pos = to.slice(); }
      for (const a of an) { if (a.n === 'hide' && t >= a.t0) vis = false; if (a.n === 'appear' && t >= a.t0) vis = true; }
      mv.position.set(pos[0], pos[1], pos[2]); mv.visible = vis;
    } };
  },

  goldpond63(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 5;
    const rim = mesh(new THREE.CylinderGeometry(R + .6, R + .8, .9, 40, 1, true), M('#b9bcc2', { roughness: .8, side: THREE.DoubleSide })); rim.position.y = .45; g.add(rim);
    const top = mesh(new THREE.RingGeometry(R, R + .6, 40), M('#d4d6db', { roughness: .8 })); top.rotation.x = -Math.PI / 2; top.position.y = .91; g.add(top);
    const gold = mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb300', emissiveIntensity: .7, metalness: .6, roughness: .2 }), false); gold.rotation.x = -Math.PI / 2; gold.position.y = .75; g.add(gold);
    const coins = []; for (let i = 0; i < 18; i++) { const a = rnd(i) * 6.28, r = rnd(i + 1) * R * .85; const c = cyl(.3, .3, .06, GOLD(), Math.cos(a) * r, .8, Math.sin(a) * r, g, 14); c.rotation.set(rnd(i + 2) * .6, 0, rnd(i + 3) * .6); coins.push(c); }
    const pad = mesh(new THREE.CylinderGeometry(1.1, 1.1, .08, 20, 1, false, .4, 5.6), M('#3ab54a')); pad.position.set(o.padX ?? 0, .82, o.padZ ?? 0); g.add(pad);
    const sps = []; for (let i = 0; i < 5; i++) { const sp = sparkle(.6); const a = i * 1.3; sp.position.set(Math.cos(a) * R * .6, 1.3, Math.sin(a) * R * .6); g.add(sp); sps.push(sp); }
    return { obj: g, update(t, an = [], sh) { sps.forEach((s, i) => { s.scale.setScalar(.4 + .6 * Math.abs(Math.sin(t * 2 + i * 1.7))); faceCam(s); }); } };
  },

  cow63(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const B = new THREE.Group(); B.scale.setScalar(S); g.add(B);
    const wh = M('#f4f4f2', { roughness: .8 }), bk = M('#1c1c1f', { roughness: .8 }), pk = M('#f2a0b0', { roughness: .7 }), hn = M('#e8e0cc');
    const body = rb(2.2, 1.6, 3.6, .25, wh); body.position.set(0, 2.4, 0); B.add(body);
    for (const [x, y, z, w, h, d] of [[1.11, 2.6, .5, .05, .8, 1.2], [-1.11, 2.3, -.8, .05, .9, 1.0], [0, 3.21, -.3, 1.0, .05, 1.2], [1.11, 2.1, -1.1, .05, .6, .7]]) box(w, h, d, bk, x, y, z, B);
    for (const sx of [-.7, .7]) for (const sz of [-1.3, 1.3]) { box(.45, 1.6, .45, wh, sx, .8, sz, B); box(.47, .3, .47, bk, sx, .15, sz, B); }
    box(.6, .3, .5, pk, 0, 1.55, -.9, B);   // udder
    const head = new THREE.Group(); head.position.set(0, 3.0, 1.9); B.add(head);
    const hd = rb(1.3, 1.2, 1.2, .2, wh); hd.position.z = .35; head.add(hd);
    const sn = rb(1.1, .6, .4, .15, pk); sn.position.set(0, -.3, 1.0); head.add(sn);
    for (const s of [-1, 1]) { box(.12, .14, .05, M('#5a2a2a'), s * .25, -.25, 1.21, head); box(.14, .14, .05, M('#111'), s * .35, .2, .96, head); const h = cyl(.08, .05, .5, hn, s * .5, .75, .2, head, 6); h.rotation.z = -s * .5; box(.5, .2, .25, wh, s * .85, .35, .2, head); }
    const puff = mesh(new THREE.SphereGeometry(.5, 12, 10), new THREE.MeshStandardMaterial({ color: '#c8e6a0', transparent: true, opacity: .7 }), false); head.add(puff); puff.visible = false;
    return { obj: g, update(t, an = []) {
      let bur = -1, chew = false; for (const a of an) { if (a.n === 'burp' && t >= a.t0 && t < a.t0 + 1.4) bur = (t - a.t0) / 1.4; if (a.n === 'chew' && t >= a.t0 && t < a.t0 + (a.dur || 3)) chew = true; }
      head.rotation.x = bur >= 0 ? -Math.sin(Math.PI * Math.min(1, bur * 2.5)) * .35 : (chew ? Math.sin(t * 9) * .05 : 0);
      sn.position.y = -.3 + (chew ? Math.sin(t * 12) * .04 : 0);
      puff.visible = bur >= 0 && bur > .15; if (puff.visible) { const u = (bur - .15) / .85; puff.position.set(0, -.2 + u * .8, 1.4 + u * 1.5); puff.scale.setScalar(.5 + u * 2.2); puff.material.opacity = .7 * (1 - u); }
    } };
  },
});
