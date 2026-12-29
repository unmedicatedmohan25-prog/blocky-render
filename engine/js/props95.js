// Eps 95 Hisaab + 96 Ganpat.
// thar95   : the big Thar (thar x o.s 1.55) with a long scratch on the +z side. o.sc start scratch 0..1, anims scratch {dur}, drive. o.shaadi = marigold strings + bow.
// thela95  : sabzi cart (length along x, bed top y 2.3*s) + small scratch on the +z side plank. o.sc, anims scratch {dur}, roll {dur, v}.
// potli95  : old cloth bundle. o.grip = cast name (sits in both hands), o.open shows notes + coins; anim open {dur}.
// key95    : big car key, holdable.   haathi96: baby elephant facing +z (~4.6 tall).
//            anims trunk {to:[x,y,z], c:[x,y,z], dur, coil}, run {dur}, flap {dur}, wink {dur}, spray {to:[x,y,z], dur}, happy. o.trunk = start {to,c}. o.wet
// splash96 : water burst. o.s, o.n; anim go.   ring96: foam rings around something in the water.   vid96: phone video frame that sits in front of the camera (o.title, o.views; anim count).
// set ghat96: the ghat turned round: water in front (z > 10, level -4.9), steps rise away from the camera to a platform (y 0, z < 0).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const find = (an, n) => (an || []).find(a => a.n === n), prog = (a, t, d = .6) => a ? c01((t - a.t0) / (a.p?.dur || d)) : 0;
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function hands(sh, who, g) { const C = sh?.actors?.[who]?.c; if (!C) return null; C.root.updateMatrixWorld(true); C.armL.userData.hand.getWorldPosition(_a); C.armR.userData.hand.getWorldPosition(_b); g.updateMatrixWorld(); g.worldToLocal(_a); g.worldToLocal(_b); return { x: (_a.x + _b.x) / 2, y: (_a.y + _b.y) / 2, z: (_a.z + _b.z) / 2, yaw: Math.atan2(-(_a.z - _b.z), _a.x - _b.x) }; }
// a jagged scratch along +x, drawn from x=0 to x=len
function scratch(len, h, col, seed = 3) {
  const g = new THREE.Group(), r = rng(seed), S = []; const m = new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), m2 = new THREE.MeshBasicMaterial({ color: '#9aa0aa', toneMapped: false });
  const N = 14; let y = 0; for (let k = 0; k < 3; k++) { y = (k - 1) * h * .9; for (let i = 0; i < N; i++) { if (k && (i < 2 || i > N - 3)) continue; const y1 = (k - 1) * h * .9 + (r() - .5) * h * .8, L = len / N, a = Math.atan2(y1 - y, L); const b = mesh(new THREE.BoxGeometry(Math.hypot(L, y1 - y) * 1.12, h * (k === 1 ? .5 : .22), .03), k === 1 ? m : m2, false, false); b.position.set((i + .5) * L, (y + y1) / 2, k === 1 ? .01 : 0); b.rotation.z = a; g.add(b); S.push([b, (i + .5) / N]); y = y1; } }
  g.userData.set = u => { for (const [b, k] of S) b.visible = k <= u && u > 0; }; return g;
}
const TRK = 26;
Object.assign(PROPS, {
  thar95(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 1.55, T = PROPS.thar({ color: o.color || '#2d3140', glow: false }); T.obj.scale.setScalar(s); g.add(T.obj); const inner = T.obj.children[0];
    const sc = scratch(2.9, .16, '#f6f8fb'); sc.position.set(-1.9, 1.62, 1.275); inner.add(sc);
    const pl = textPlane(1.0, .3, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); fitText(c, ['SHARMA 1'], w * .9, h * .8, { color: '#111', maxSize: 70 }); }); const pm = pl.isObject3D ? pl : pl.mesh || pl.m; if (pm) { pm.position.set(2.68, .87, 0); pm.rotation.y = Math.PI / 2; inner.add(pm); }
    if (o.shaadi) { const O = [M('#ff8a00'), M('#ffcf1f'), M('#ff3f6e')]; for (let k = 0; k < 5; k++) for (let i = 0; i <= 10; i++) { const u = i / 10; sph(.1, O[(i + k) % 2], -2.1 + k * .5 + u * .5, 2.6 + .75 - Math.sin(Math.PI * u) * .55, 1.3, inner, 8); } for (let k = 0; k < 3; k++) for (let i = 0; i <= 10; i++) { const u = i / 10; sph(.1, O[(i + k) % 2], .75 + k * .5 + u * .5, 2.35 - Math.sin(Math.PI * u) * .4, 1.27, inner, 8); } for (let i = 0; i < 9; i++) { const f = sph(.17, O[i % 3], -2 + i * .52, 3.55 - (i > 5 ? 1.1 : 0), .3, inner, 10); f.scale.y = .7; } }
    return { obj: g, faceAxis: 'x', update(t, an = []) { T.update(t, an); const a = find(an, 'scratch'); sc.userData.set(a ? prog(a, t, .6) : (o.sc || 0)); } };
  },
  thela95(o = {}) {
    const g = new THREE.Group(), T = PROPS.sabzithela({ s: 1, lines: [' '] }); g.add(T.obj); g.scale.setScalar(o.s ?? .85); const kids = T.obj.children;
    // no hanging scale, no tall umbrella, no old board: keep cart (0) and veg (1)
    kids.slice(2).forEach(k => k.visible = false);
    const bd = canvasTex(1024, 220, (c, w, h) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f8a45'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16); }), bm = new THREE.MeshStandardMaterial({ map: bd, roughness: .8 });
    const b = mesh(new THREE.BoxGeometry(5.7, .95, .1), M('#c98544', { roughness: .8 })); b.position.set(0, 2.25, 1.42); g.add(b); void bm;
    for (const x of [-2.6, 2.6]) for (const z of [-1.2, 1.2]) box(.16, 3.0, .16, M('#6b4423'), x, 3.9, z, g).visible = !!o.roof;
    const sc = scratch(1.5, .13, '#fff7e6', 9); sc.position.set(o.scx ?? -.2, 2.3, 1.48); g.add(sc); const wh = []; T.obj.children[0].children.forEach(m => { if (m.geometry?.type === 'CylinderGeometry') wh.push(m); });
    return { obj: g, update(t, an = []) { T.update(t, []); kids.slice(2).forEach(k => k.visible = false); const a = find(an, 'scratch'); sc.userData.set(a ? prog(a, t, .5) : (o.sc || 0)); const r = find(an, 'roll'); g.rotation.z = r && t > r.t0 && t < r.t0 + (r.p.dur || 1) ? .012 * Math.sin(t * 31) : 0; } };
  },
  potli95(o = {}) {
    const g = new THREE.Group(), q = new THREE.Group(); g.add(q); const s = o.s ?? 1; q.scale.setScalar(s); const cl = M('#b5563c', { roughness: .95 }), cd = M('#8d3f2b', { roughness: .95 }), pt = M('#e8b04a', { roughness: .95 });
    const bag = sph(.78, cl, 0, 0, 0, q, 16); bag.scale.set(1.08, .86, 1); for (let i = 0; i < 7; i++) { const a = i * .9; sph(.09, pt, Math.cos(a) * .74, -.1 + .3 * Math.sin(i * 2.3), Math.sin(a) * .7, q, 6); } const pp = box(.4, .4, .05, pt, .3, .1, .76, q); pp.rotation.set(-.1, .35, .15);
    const knot = new THREE.Group(); knot.position.y = .68; q.add(knot); sph(.24, cd, 0, 0, 0, knot, 10); for (const k of [-1, 1]) { const e = box(.6, .22, .16, cl, k * .38, .16, 0, knot); e.rotation.z = k * .55; }
    const cash = new THREE.Group(); cash.position.y = .42; q.add(cash); const N = ['#7bc47f', '#9fd0f0', '#e59ad0', '#c8b0ea']; const r = rng(4); for (let i = 0; i < 9; i++) { const n = box(.78, .05, .4, M(N[i % 4], { roughness: .9 }), (r() - .5) * .7, .1 + (i % 4) * .1, (r() - .5) * .6, cash); n.rotation.set((r() - .5) * .8, r() * 3, (r() - .5) * .8); box(.24, .055, .41, M('#ffffff'), 0, 0, 0, n); } for (let i = 0; i < 9; i++) { const c = cyl(.13, .13, .05, M('#ffcf3a', { metalness: .5, roughness: .3 }), Math.cos(i * .7) * .6, .1, Math.sin(i * .7) * .55, cash, 12); c.rotation.set(r(), 0, r()); }
    const rim = mesh(new THREE.TorusGeometry(.72, .13, 8, 20), cl); rim.rotation.x = Math.PI / 2; rim.position.y = .38; q.add(rim);
    return { obj: g, update(t, an, sh) { const a = find(an, 'open'), u = a ? io(prog(a, t, .4)) : (o.open ? 1 : 0); cash.visible = rim.visible = u > .02; cash.scale.setScalar(.3 + .7 * u); knot.visible = u < .5; const h = o.grip ? hands(sh, o.grip, g) : null; if (h) { q.position.set(h.x, h.y + .42 * s, h.z + (o.dz ?? .1)); q.rotation.y = h.yaw; } } };
  },
  key95(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 1, k = new THREE.Group(); g.add(k); k.scale.setScalar(s); const bl = M('#22242c', { roughness: .4 }), mt = M('#e3e7ee', { metalness: .75, roughness: .22 });
    const h = rb(.5, .62, .16, .07, bl); h.position.y = .3; k.add(h); for (const y of [.18, .4]) box(.2, .12, .04, M('#ff3040'), 0, y, .09, k); box(.16, .85, .07, mt, 0, -.42, 0, k); for (let i = 0; i < 3; i++) box(.05, .07, .06, mt, .09, -.4 - i * .16, 0, k); if (o.hand) { const f = rb(.62, .62, .62, .1, M('#c58c5c', { roughness: .85 })); f.position.set(0, .5, .12); k.add(f); const a = rb(.62, 1.5, .62, .1, M('#1fa35a', { roughness: .85 })); a.position.set(-.42, 1.35, .42); a.rotation.set(.35, 0, .42); k.add(a); k.rotation.set(-.35, 0, .3); } const r = mesh(new THREE.TorusGeometry(.17, .035, 8, 16), mt); r.position.y = .72; k.add(r);
    return { obj: g, hold: { pos: [0, -.35, .3], rot: [-.6, 0, 0] } };
  },
  haathi96(o = {}) {
    const g = new THREE.Group(), B = new THREE.Group(); g.add(B); const s = o.s ?? 1; g.scale.setScalar(s); const col = o.color || '#8ea9d6';
    const sk = M(col, { roughness: .85 }), sd = M('#7893c4', { roughness: .85 }), pk = M('#ffb3c4', { roughness: .85 }), cr = M('#fff8e4', { roughness: .4 }), red = M('#e8203a', { roughness: .75 }), gd = M('#ffc81f', { roughness: .45 }), mg = M('#d61f8c', { roughness: .8 });
    const body = rb(3.0, 2.7, 3.9, .9, sk); body.position.set(0, 2.75, -.5); B.add(body);
    const cloth = rb(3.12, 1.7, 2.1, .5, mg); cloth.position.set(0, 3.32, -.55); B.add(cloth); for (const k of [-1, 1]) { const e = box(.1, .18, 2.0, gd, k * 1.55, 2.55, -.55, B); void e; for (let i = 0; i < 6; i++) sph(.1, gd, k * 1.57, 2.38, -1.4 + i * .34, B, 8); }
    const L = []; for (const x of [-.88, .88]) for (const z of [-1.7, .75]) { const l = new THREE.Group(); l.position.set(x, 2.0, z); B.add(l); const m = rb(1.12, 2.1, 1.12, .3, sk); m.position.y = -.95; l.add(m); const an = mesh(new THREE.TorusGeometry(.6, .1, 8, 18), gd); an.rotation.x = Math.PI / 2; an.position.y = -1.45; l.add(an); for (const k of [-.3, 0, .3]) { const n = sph(.13, cr, k, -1.85, .54, l, 8); n.scale.z = .4; } L.push(l); }
    const tail = new THREE.Group(); tail.position.set(0, 3.2, -2.4); B.add(tail); const tl = cyl(.09, .14, 1.4, sk, 0, -.7, 0, tail, 8); void tl; sph(.2, M('#33405e'), 0, -1.45, 0, tail, 8);
    const H = new THREE.Group(); H.position.set(0, 3.75, 1.75); B.add(H); const hd = rb(2.5, 2.35, 2.1, .85, sk); H.add(hd); const bump = sph(.95, sk, 0, .85, 0, H, 16); bump.scale.set(1.15, .7, 1);
    const E = []; for (const k of [-1, 1]) { const e = new THREE.Group(); e.position.set(k * 1.12, .1, -.25); H.add(e); const a = rb(1.75, 2.1, .26, .12, sk); a.position.set(k * .85, -.1, 0); e.add(a); const b = rb(1.3, 1.6, .1, .05, pk); b.position.set(k * .85, -.15, .12); e.add(b); E.push([e, k]); }
    const blk = new THREE.MeshBasicMaterial({ color: '#0c0f18' }), wh = new THREE.MeshBasicMaterial({ color: '#ffffff' }), ey = []; for (const k of [-1, 1]) { const e = new THREE.Group(); e.position.set(k * .72, .18, 1.04); H.add(e); const d = mesh(new THREE.SphereGeometry(.21, 16, 12), blk, false, false); d.scale.set(.85, 1.15, .35); e.add(d); const w = mesh(new THREE.SphereGeometry(.07, 8, 8), wh, false, false); w.position.set(.06, .09, .08); e.add(w); const sm = mesh(new THREE.TorusGeometry(.2, .055, 8, 14, Math.PI), blk, false, false); sm.visible = false; e.add(sm); const c = mesh(new THREE.CircleGeometry(.2, 18), new THREE.MeshBasicMaterial({ color: '#ff8fab', transparent: true, opacity: .75 }), false, false); c.position.set(k * .18, -.42, -.0); c.rotation.y = k * .3; e.add(c); ey.push([d, w, sm]); }
    // forehead cloth + tilak
    const fc = mesh(new THREE.CircleGeometry(.72, 3), red, false, true); fc.scale.set(1, 1.2, 1); fc.rotation.z = -Math.PI / 2; fc.position.set(0, .86, 1.0); fc.rotation.x = -.32; H.add(fc); const cap = rb(1.7, .28, 1.2, .12, red); cap.position.set(0, 1.34, .1); H.add(cap); const tr = box(1.5, .14, .1, gd, 0, 1.15, .86, H); void tr; sph(.14, gd, 0, .28, 1.12, H, 10);
    for (const k of [-1, 1]) { const tk = cyl(.05, .17, .85, cr, k * .68, -.78, 1.05, H, 10); tk.rotation.x = 2.05; } const mo = rb(.95, .3, .6, .12, sd); mo.position.set(0, -1.12, .55); H.add(mo);
    const seg = []; for (let i = 0; i < TRK; i++) { const m = mesh(new THREE.SphereGeometry(1, 14, 10), i % 2 ? sk : sd); g.add(m); seg.push(m); }
    const wt = new THREE.MeshStandardMaterial({ color: '#a8ecff', emissive: '#48b8f0', emissiveIntensity: .35, roughness: .15, transparent: true, opacity: .9 }), drops = []; const R = rng(11); for (let i = 0; i < 170; i++) { const d = mesh(new THREE.SphereGeometry(1, 7, 6), wt, false, false); d.visible = false; g.add(d); drops.push([d, R(), R() - .5, R() - .5, R() - .5]); }
    const T0 = o.trunk || {}, P0 = { to: new THREE.Vector3(...(T0.to || [0, .75, 3.75])), c: new THREE.Vector3(...(T0.c || [0, 1.6, 4.0])), coil: T0.coil || 0 }, p = new THREE.Vector3(), q = new THREE.Vector3();
    return { obj: g, update(t, an = []) {
      const ru = find(an, 'run'), rn = ru && t >= ru.t0 && t < ru.t0 + (ru.p.dur || 1), w = ru?.p.rate || 15; L.forEach((l, i) => l.rotation.x = rn ? .75 * Math.sin((t - ru.t0) * w + (i === 0 || i === 3 ? 0 : Math.PI)) : 0); B.position.y = rn ? .22 * Math.abs(Math.sin((t - ru.t0) * w)) : .03 * Math.sin(t * 2.2);
      const fl = find(an, 'flap'), fk = fl && t >= fl.t0 && t < fl.t0 + (fl.p.dur || 1) ? Math.sin((t - fl.t0) * 14) * .5 : .1 * Math.sin(t * 2.5); for (const [e, k] of E) e.rotation.y = k * (.38 + fk * .8 + (rn ? .35 : 0)); tail.rotation.z = .5 * Math.sin(t * 5); tail.rotation.x = rn ? 1.1 : .25;
      const wk = find(an, 'wink'), hp = find(an, 'happy'), W = wk && t >= wk.t0 && t < wk.t0 + (wk.p.dur || .5), HP = o.happy || (hp && t >= hp.t0), bl = !W && !HP && (t * .37 % 1) < .035; ey.forEach(([d, w0, sm], i) => { const c = bl || HP || (W && i === 1); d.visible = w0.visible = !c; sm.visible = c; });
      const to = P0.to.clone(), c = P0.c.clone(); let coil = P0.coil; for (const a of (an || []).filter(x => x.n === 'trunk')) { const u = io(prog(a, t, .5)); to.lerp(_a.set(...a.p.to), u); c.lerp(_b.set(...(a.p.c || a.p.to)), u); coil += ((a.p.coil || 0) - coil) * u; }
      H.rotation.x = -.03 * (to.y - 1) + (rn ? .05 * Math.sin((t - ru.t0) * w) : 0); H.rotation.y = c01(Math.abs(to.x) / 5) * .35 * Math.sign(to.x);
      const root = _a.set(0, 3.3 + B.position.y, 2.65).clone(), c0 = root.clone().add(_b.set(0, -.5, 1.0)); const NC = coil > .01 ? 13 : 0, NB = TRK - NC, sway = .12 * Math.sin(t * 1.9);
      for (let i = 0; i < TRK; i++) { const u = i / (TRK - 1); if (i < NB) { const v = NB > 1 ? i / (NB - 1) : 0, z = 1 - v; p.copy(root).multiplyScalar(z * z * z).addScaledVector(c0, 3 * z * z * v).addScaledVector(c, 3 * z * v * v).addScaledVector(to, v * v * v); p.x += sway * v * v * (coil ? 0 : 1); } else { const a = (i - NB + 1) / NC * Math.PI * 2 * coil; p.set(to.x + 1.02 * Math.sin(a), to.y + .12 * a / 3, to.z - 1.02 + 1.02 * Math.cos(a)); } const r = .56 * (1 - u) + .23 * u; seg[i].position.copy(p); seg[i].scale.set(r, r * .97, r); }
      const sp = find(an, 'spray'); const D = sp?.p.dur || 1; for (const [d, r0, r1, r2, r3] of drops) { d.visible = false; if (!sp || t < sp.t0) continue; const T = .34, k = (t - sp.t0) / T - r0, n = Math.floor(k), f = k - n; if (k < 0 || n * T + r0 * T > D) continue; const e = sp.p.to; d.visible = true; q.set(e[0], e[1], e[2]); d.position.copy(to).lerp(q, f); d.position.y += Math.sin(Math.PI * f) * .5; const sprd = .12 + f * 1.15; d.position.x += r1 * sprd; d.position.y += r2 * sprd; d.position.z += r3 * sprd; d.scale.setScalar(.06 + .07 * f + .07 * Math.abs(r1) * 2); }
    } };
  },
  splash96(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 1, m = new THREE.MeshStandardMaterial({ color: '#c8f4ff', emissive: '#5cc4f5', emissiveIntensity: .35, roughness: .15 }), R = rng(o.seed || 5), D = []; for (let i = 0; i < (o.n || 60); i++) { const d = mesh(new THREE.SphereGeometry(.12 + .2 * R(), 8, 6), m, false, false); g.add(d); const a = R() * 6.283, v = 1.5 + R() * 4; D.push([d, Math.cos(a) * v, 7 + R() * 8, Math.sin(a) * v]); }
    const fm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false }), rg = mesh(new THREE.RingGeometry(.8, 1.15, 40), fm, false, false); rg.rotation.x = -Math.PI / 2; rg.position.y = .06; g.add(rg);
    return { obj: g, update(t, an) { const a = find(an, 'go'), v = a ? t - a.t0 : -1; for (const [d, x, y, z] of D) { const h = (y * v - 13 * v * v) * s; d.visible = v > 0 && h > -.3; d.position.set(x * v * s, h, z * v * s); d.scale.setScalar(Math.min(s, 1.15)); } rg.visible = v > 0 && v < 1.1; rg.scale.setScalar(Math.max(.01, (1 + v * 5) * s)); fm.opacity = .8 * c01(1 - v / 1.1); } };
  },
  ring96(o = {}) {
    const g = new THREE.Group(), L = []; for (let i = 0; i < 3; i++) { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false }), r = mesh(new THREE.RingGeometry(.9, 1.05, 40), m, false, false); r.rotation.x = -Math.PI / 2; r.position.y = .05 + i * .01; g.add(r); L.push([r, m]); }
    return { obj: g, update(t) { L.forEach(([r, m], i) => { const k = (t * (o.rate ?? .9) + i / 3) % 1; r.scale.setScalar((o.s ?? 1) * (1 + 1.7 * k)); m.opacity = .65 * (1 - k); }); } };
  },
  // phone video frame: a plane W x H (9:16) with a see-through middle; put it square in front of the camera
  vid96(o = {}) {
    const g = new THREE.Group(), W = 720, H = 1280, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const m = mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }), false, false); m.renderOrder = 50; g.add(m); g.scale.setScalar(o.s ?? 1); let last = '';
    const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); }, F = n => n.toLocaleString('en-IN');
    return { obj: g, update(t, an) { const a = find(an, 'count'), u = a ? 1 - Math.pow(1 - prog(a, t, 1.5), 2) : 1, v = Math.round((o.views || 1200000) * u), k = v + '|' + (t * 2 | 0) + (document.fonts?.status || ''); if (k === last) return; last = k; c.clearRect(0, 0, W, H);
      c.fillStyle = '#12141c'; c.beginPath(); c.rect(0, 0, W, H); c.roundRect(40, 60, W - 80, H - 120, 46); c.fill('evenodd');
      c.textAlign = 'left'; c.textBaseline = 'middle'; rr(66, 178, 520, 156, 22); c.fillStyle = '#e6e6ea'; c.fill(); c.fillStyle = '#111'; c.font = "44px 'BS Black'"; (o.title || ['HAATHI NE', 'NAATAKBAAZ KO DHOYA']).forEach((l, i, A) => { let z = 46; c.font = `${z}px 'BS Black'`; while (c.measureText(l).width > 480 && z > 18) c.font = `${--z}px 'BS Black'`; c.fillText(l, 86, 178 + 156 * (i + .55) / A.length); });
      rr(66, 350, 330, 62, 31); c.fillStyle = '#ff0033'; c.fill(); c.fillStyle = '#fff'; c.font = "34px 'BS Black'"; c.fillText(F(v) + ' views', 90, 383);
      tx.needsUpdate = true; } };
  },
});
SETS.ghat96 = (opts = {}) => {
  const S = SETS.ghat({ tapri: false, boats: false, ...opts }), g = new THREE.Group(); S.group.rotation.y = Math.PI; g.add(S.group);
  // brighter, cleaner water
  let wm = null; S.group.traverse(m => { if (m.isMesh && m.material?.transparent && m.geometry.parameters?.width === 900) wm = m.material; });
  const B = [PROPS.boat({ color: '#e8352e', ph: 1 }), PROPS.boat({ color: '#ffd21f', ph: 2 })]; B.forEach((b, i) => { b.obj.position.set(i ? 11 : -12, -4.8, 13.5); b.obj.rotation.y = i ? -.5 : .4; g.add(b.obj); });
  // sparkle dashes on the water
  const r = rng(6), W = []; const dm = new THREE.MeshBasicMaterial({ color: '#c9f3ff', transparent: true, opacity: .55, depthWrite: false }); for (let i = 0; i < 46; i++) { const d = mesh(new THREE.PlaneGeometry(1 + r() * 1.8, .09), dm, false, false); d.rotation.x = -Math.PI / 2; d.position.set(-16 + r() * 32, -4.86, 11 + r() * 22); g.add(d); W.push([d, d.position.x, r() * 6]); }
  return { group: g, interior: false, spots: { center: { pos: [0, 0, -3] } }, walkZone: { x: [-20, 20], z: [-10, -1] }, update(t) { S.update?.(t); B.forEach(b => b.update?.(t, [])); for (const [d, x, k] of W) d.position.x = x + .5 * Math.sin(t * .9 + k); }, setMood(m) { S.setMood(m); if (wm && !/night|sun/.test(m || '')) { wm.color.set('#1fa3dc'); wm.metalness = .05; wm.roughness = .3; } } };
};
PROPS.banana96 = (o = {}) => { const g = new THREE.Group(), y = M('#ffd92e', { roughness: .6 }), b = M('#6b4a1a'); for (const r of [-.25, .1, .42]) { const m = mesh(new THREE.TorusGeometry(.55, .13, 8, 12, 1.7), y); m.rotation.set(0, r * 1.4, 3.9); g.add(m); } sph(.13, b, -.0, .06, 0, g, 6); return { obj: g }; };
