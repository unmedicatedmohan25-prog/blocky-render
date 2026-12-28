// ep 88 "Papa ke joote": every worry you hide makes your shoes heavier.
// wear88   : heavy old shoes on o.on's feet (o.feet 'LR' | 'L' | 'R', o.s size, o.kg number painted on the toe). anim set {to, kg, dur}: grow or shrink.
// shoe88   : the same shoes standing on the ground (o.n 1|2, o.s, o.kg). anims: tug {dur} (tiny shake), flip {dur} (right shoe topples, opening to camera).
// stone88  : a worry as a carved stone block, flies out of the shoe (o.from -> its place). anim out {dur, h}. o.text = lines, o.w, o.h, o.color.
// sink88   : road cracks + dark hole around someone's feet. anim go {dur}.    gullak88: clay money pot. anim smash.    newshoes88: shoe box with shiny new shoes (holdable).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const find = (an, n) => an.find(a => a.n === n), prog = (a, t, d = .6) => a ? c01((t - a.t0) / (a.p?.dur || d)) : 0;
function live(w, h, draw, W = 512, clear = true) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(W * h / w); const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: clear, toneMapped: false }), false, false); let k0 = null;
  return { m, set(key, st) { const k = key + (document.fonts.check("900 50px 'BS Black'") ? 'f' : 'n'); if (k === k0) return; k0 = k; c.clearRect(0, 0, cv.width, cv.height); draw(c, cv.width, cv.height, st); tx.needsUpdate = true; } };
}
const FT = (c, px) => { c.font = `900 ${px}px 'BS Black', 'Arial Black', sans-serif`; };
function shoe(col = '#8a4b22') {                      // origin: middle of the sole on the ground, toe to +z, size 1 covers a character's foot
  const g = new THREE.Group(), L = M(col, { roughness: .62 }), D = M('#5a2d12', { roughness: .8 }), S = M('#2a1b12', { roughness: .9 }), W = M('#f1dcae', { roughness: .9 });
  const so = rb(1.24, .26, 1.86, .1, S); so.position.set(0, .13, .22); g.add(so); const bo = rb(1.14, .62, 1.72, .24, L); bo.position.set(0, .5, .22); g.add(bo); const he = rb(1.16, .78, .9, .22, L); he.position.set(0, .72, -.16); g.add(he);
  const cu = rb(1.2, .2, .98, .09, D); cu.position.set(0, 1.1, -.16); g.add(cu); const op = box(.9, .05, .7, M('#0d0806', { roughness: 1 }), 0, 1.2, -.16, g); op.castShadow = false;
  const to = rb(1.17, .5, .5, .2, D); to.position.set(0, .46, .86); g.add(to); for (let i = 0; i < 3; i++) { const l = box(.66, .07, .09, W, 0, .86 - i * .035, .36 + i * .15, g); l.rotation.x = .25; }
  const pa = box(.05, .34, .46, M('#c98a4a', { roughness: .95 }), .575, .5, .32, g); pa.rotation.x = .15; for (let i = 0; i < 3; i++) box(.06, .05, .2, W, .58, .62 - i * .12, .1, g).rotation.x = .5;
return g;
}
// one weight tag, tied to the shoes with a string; the more it weighs the redder it gets
function wtag() {
  const g = new THREE.Group(), st = M('#fff6e0', { roughness: .9 }), W = 1.9, H = .92, sh = new THREE.Shape(), a = W / 2, b = H / 2; sh.moveTo(-a + .3, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a + .3, b); sh.lineTo(-a, b - .3); sh.lineTo(-a, -b + .3); sh.closePath();
  const m = M('#ffd21f', { roughness: .55 }), rim = M('#2a1408', { roughness: .8 }); const p = mesh(new THREE.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: false }), m); p.position.z = -.05; g.add(p); const q = mesh(new THREE.ExtrudeGeometry(sh, { depth: .08, bevelEnabled: false }), rim); q.scale.set(1.07, 1.13, 1); q.position.z = -.09; g.add(q); const e = mesh(new THREE.TorusGeometry(.085, .035, 8, 18), rim); e.position.set(-a + .22, 0, .06); g.add(e);
  const f = live(1.5, .8, (c, w, h, k) => { c.fillStyle = k >= 55 ? '#ffffff' : '#1d0d04'; c.textAlign = 'center'; c.textBaseline = 'middle'; FT(c, 190); c.fillText(k + ' KG', w / 2, h * .54, w * .97); }, 520); f.m.position.set(.14, 0, .062); g.add(f.m); const string = mesh(new THREE.CylinderGeometry(.03, .03, 1, 6), st); const C1 = new THREE.Color('#ffd21f'), C2 = new THREE.Color('#ff8a1a'), C3 = new THREE.Color('#e0242c');
  const _u = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  return { g, string, set(k, from) { g.visible = string.visible = k != null; if (k == null) return; const r = Math.round(k); f.set('' + r, r); const u = c01(r / 80); m.color.copy(C1).lerp(u < .5 ? C2 : C3, u < .5 ? u * 2 : 1).lerp(C2, u < .5 ? 0 : 1 - (u - .5) * 2); g.scale.setScalar(.92 + .2 * u);
    const e0 = new THREE.Vector3(-a + .22, 0, .02).multiplyScalar(g.scale.x).applyEuler(g.rotation).add(g.position); _u.copy(from).sub(e0); const L = _u.length(); string.position.copy(e0).addScaledVector(_u, .5); string.scale.set(1, L, 1); string.quaternion.setFromUnitVectors(Y, _u.normalize()); } };
}
Object.assign(PROPS, {
  wear88(o = {}) {
    const g = new THREE.Group(), F = {}; for (const f of (o.feet || 'LR')) { const h = new THREE.Group(), s = shoe(o.color); h.matrixAutoUpdate = false; h.add(s); g.add(h); F[f] = { h, s }; }
    const T = wtag(), _p = new THREE.Vector3(), _q = new THREE.Vector3(); g.add(T.g, T.string);
    return { obj: g, update(t, an, sh) {
      const C = sh?.actors?.[o.on]?.c; g.visible = !!C; if (!C) return; let s = o.s ?? 1.3, k = o.kg; for (const a of an.filter(x => x.n === 'set').sort((p, q) => p.t0 - q.t0)) { const u = io(prog(a, t)); s += ((a.p.to ?? s) - s) * u; if (a.p.kg != null) k = (k ?? 0) + (a.p.kg - (k ?? 0)) * u; }
      C.root.updateMatrixWorld(true); g.updateMatrixWorld(); const inv = g.matrixWorld.clone().invert();
      for (const f in F) { const { h, s: q } = F[f], sx = f === 'L' ? 1 : -1; h.matrix.copy(inv).multiply(C['leg' + f].matrixWorld); h.matrixWorldNeedsUpdate = true; q.position.set(sx * Math.max(0, s * .62 - .5), -2.02, .05); q.scale.setScalar(s); }
      if (k == null) { T.set(null); return; }                       // the tag hangs at the shins, always facing the camera, in front of whichever foot is further forward
      let x = 0, z = -99, y = 9, n = 0; for (const f in F) { F[f].s.getWorldPosition(_p); g.worldToLocal(_p); x += _p.x; n++; z = Math.max(z, _p.z); y = Math.min(y, _p.y); F[f].s.localToWorld(_q.set(0, 1.0, .35)); } g.worldToLocal(_q);
      T.g.position.set(x / n + (o.tx || 0), y + (o.ty ?? 1.95), z + (o.tz ?? 1.0)); T.g.rotation.set(-.06, 0, .05 * Math.sin(t * 3.1)); T.set(k, _q);
    } };
  },
  shoe88(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 2, n = o.n ?? 2, A = []; for (let i = 0; i < n; i++) { const h = new THREE.Group(), q = shoe(o.color); q.scale.setScalar(s); h.add(q); h.position.x = n > 1 ? (i ? 1 : -1) * s * .72 : 0; h.userData.x = h.position.x; g.add(h); A.push({ h, q }); }
    const T = wtag(), _q = new THREE.Vector3(); g.add(T.g, T.string);
    const R0 = o.rope ? { m: null, g: new THREE.Group() } : null; if (R0) g.add(R0.g); const _a = new THREE.Vector3(), _b = new THREE.Vector3(), rm = M('#d9b26a', { roughness: .95 }), seg = []; if (R0) for (let i = 0; i < 10; i++) { const c = mesh(new THREE.CylinderGeometry(.075, .075, 1, 8), rm); R0.g.add(c); seg.push(c); } const kn = R0 ? mesh(new THREE.SphereGeometry(.17, 10, 8), rm) : null; if (kn) R0.g.add(kn);
    return { obj: g, update(t, an, sh) {
      let kg = o.kg, dx = 0, rz = 0; for (const a of an.filter(x => x.n === 'tug')) { const d = a.p?.dur || .8, v = t - a.t0; if (v > 0 && v < d) { const e = Math.sin(v / d * Math.PI); dx += Math.sin(v * 42) * .035 * e; rz += Math.sin(v * 31) * .012 * e; } }
      for (const { h, q } of A) { h.position.x = h.userData.x + dx; h.rotation.z = rz; }
      const f = find(an, 'flip'); if (f) { const u = prog(f, t, .7), e = u < .75 ? Math.pow(u / .75, 2) : 1 - .06 * Math.sin((u - .75) / .25 * Math.PI), { h, q } = A[A.length - 1]; h.rotation.set(0, 1.15 * e, 0); q.rotation.z = Math.PI / 2 * e; q.position.set(.62 * s * e * .9, .62 * s * e, 0); kg = e > .3 ? null : kg; }
      const L = A[A.length - 1]; T.g.position.set(L.h.position.x + (o.tx ?? s * .62 + 1.15), o.ty ?? .62, o.tz ?? .5); T.g.rotation.set(-.08, 0, 0); g.updateMatrixWorld(true); L.q.localToWorld(_q.set(.3, 1.0, .2)); g.worldToLocal(_q); T.set(kg, _q);
      if (R0) { const C = sh?.actors?.[o.rope]?.c; if (C) { C.root.updateMatrixWorld(true); C.armL.userData.hand.getWorldPosition(_a); C.armR.userData.hand.getWorldPosition(_b); g.worldToLocal(_a); g.worldToLocal(_b); _a.add(_b).multiplyScalar(.5); const S = new THREE.Vector3(0, 1.0 * s, -.1 * s); A[0].h.localToWorld(S); g.worldToLocal(S); kn.position.copy(S); const dir = _a.clone().sub(S).normalize(), E = _a.clone().addScaledVector(dir, .55), Y = new THREE.Vector3(0, 1, 0); let p = S.clone(); seg.forEach((c, i) => { const u = (i + 1) / seg.length, n = S.clone().lerp(E, u); n.y -= Math.sin(Math.PI * u) * .06; const d = n.clone().sub(p); c.position.copy(p).addScaledVector(d, .5); c.scale.set(1, d.length() * 1.04, 1); c.quaternion.setFromUnitVectors(Y, d.normalize()); p = n; }); } }
    } };
  },
  stone88(o = {}) {
    const g = new THREE.Group(), w = o.w ?? 3.4, h = o.h ?? 1.7, d = 1.1, m = M(o.color || '#59616f', { roughness: .92 }), inn = new THREE.Group(); g.add(inn); const b = rb(w, h, d, .2, m); b.position.y = h / 2; inn.add(b); const r = rng(o.seed ?? 5);
    for (let i = 0; i < (o.chips ?? 7); i++) { const q = mesh(new THREE.DodecahedronGeometry(.22 + .2 * r(), 0), m); q.position.set((r() - .5) * w * .98, r() < .5 ? h * .98 : .14, (r() - .5) * d * .8); q.rotation.set(r() * 3, r() * 3, 0); inn.add(q); }
    const T = o.text || [''], fr = live(w * .92, h * .84, (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; let px = Math.min(H / T.length * .82, 190); for (;;) { FT(c, px); if (px < 24 || T.every(x => c.measureText(x).width < W * .94)) break; px -= 4; } T.forEach((x, i) => { const y = H / 2 + (i - (T.length - 1) / 2) * px * 1.08; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(x, W / 2 + 5, y + 7); c.fillStyle = o.ink || '#ffffff'; c.fillText(x, W / 2, y); }); }, 900); fr.m.position.set(0, h / 2, d / 2 + .02); inn.add(fr.m);
    const F = new THREE.Vector3(...(o.from || [0, 0, 0]));                 // offset of the shoe's mouth from the stone's resting place
    return { obj: g, update(t, an) { fr.set('t'); const a = find(an, 'out'); if (!a) { g.visible = true; return; } const u = prog(a, t, .6); g.visible = t >= a.t0; const k = u < 1 ? u : 1; inn.position.set(F.x * (1 - k), F.y * (1 - k) + Math.sin(k * Math.PI) * (a.p?.h ?? 2.2), F.z * (1 - k)); const s = .18 + .82 * Math.min(1, k * 1.25); const v = t - a.t0 - (a.p?.dur || .6), q = v > 0 ? Math.exp(-v * 11) * Math.cos(v * 30) * .12 : 0; inn.scale.set(s * (1 + q), s * (1 - q), s); inn.rotation.z = (1 - k) * 1.2; } };
  },
  sink88(o = {}) {
    const g = new THREE.Group(), r = rng(9), k = o.s ?? 1.9, hole = mesh(new THREE.CircleGeometry(k, 26), M('#15161b', { roughness: 1 }), false, false); hole.rotation.x = -Math.PI / 2; hole.position.y = .035; g.add(hole); const Q = [];
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + r() * .2, q = mesh(new THREE.BoxGeometry(.75 + r() * .5, .28, .5 + r() * .35), M(i % 2 ? '#7a7f89' : '#686d77', { roughness: 1 })); q.position.set(Math.cos(a) * k * 1.06, .1, Math.sin(a) * k * 1.06); q.rotation.set(0, -a, .35 + r() * .4); g.add(q); Q.push(q); }
    const cr = M('#22242b', { roughness: 1 }), R = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, l = 1.6 + r() * 1.8, q = new THREE.Group(); q.rotation.y = -a; const b = box(l, .02, .11, cr, k + l / 2, .03, 0, q); b.castShadow = false; const b2 = box(l * .5, .02, .08, cr, k + l * .95, .03, .22, q); b2.rotation.y = -.6; b2.castShadow = false; g.add(q); R.push(q); }
    return { obj: g, update(t, an) { const a = find(an, 'go'), u = a ? io(prog(a, t, 1)) : 1; g.visible = !a || t >= a.t0; hole.scale.setScalar(Math.max(.01, u)); for (const q of Q) q.scale.setScalar(Math.max(.01, c01(u * 1.6 - .4))); for (const q of R) q.scale.set(Math.max(.01, c01(u * 1.3)), 1, 1); } };
  },
  gullak88(o = {}) {
    const g = new THREE.Group(), m = M('#c8602c', { roughness: .9 }), pot = new THREE.Group(); g.add(pot); const b = sph(1.0, m, 0, .9, 0, pot, 26); b.scale.y = .9; cyl(.3, .42, .35, m, 0, 1.85, 0, pot, 18); sph(.24, m, 0, 2.08, 0, pot, 14); const sl = box(.62, .09, .1, M('#2a0f05'), 0, 1.45, .8, pot); sl.rotation.x = -.7; const bd = mesh(new THREE.TorusGeometry(.93, .06, 8, 30), M('#ffe6b0')); bd.rotation.x = Math.PI / 2; bd.position.y = 1.05; pot.add(bd);
    const r = rng(4), S = [], gd = M('#ffc62e', { metalness: .35, roughness: .35 }); for (let i = 0; i < 46; i++) { const coin = i > 15, q = coin ? cyl(.2, .2, .06, gd, 0, 0, 0, g, 16) : mesh(new THREE.TetrahedronGeometry(.28 + r() * .22), m); if (!coin) g.add(q); const a = r() * 6.283, v = 1.2 + r() * 2.6; S.push({ q, v: [Math.cos(a) * v, 2.5 + r() * 3.6, Math.sin(a) * v * .7 + .6], r: [r() * 7, r() * 7, r() * 7], y0: .5 + r() * .8, f: coin ? .04 + r() * .22 : .1 }); }
    return { obj: g, update(t, an) { const a = find(an, 'smash'), v = a ? t - a.t0 : -1, on = v >= 0; pot.visible = !on; for (const s of S) { s.q.visible = on; if (!on) continue; const T = (s.v[1] + Math.sqrt(s.v[1] ** 2 + 4 * 9 * (s.y0 - s.f))) / 18, k = Math.min(v, T); s.q.position.set(s.v[0] * k, Math.max(s.f, s.y0 + s.v[1] * k - 9 * k * k), s.v[2] * k); s.q.rotation.set(v < T ? s.r[0] * k * 2 : 0, s.r[1] * k, v < T ? s.r[2] * k : 0); } } };
  },
  newshoes88(o = {}) {
    const g = new THREE.Group(), q = new THREE.Group(); q.scale.setScalar(o.s ?? 1); g.add(q); const R = M('#e6262e', { roughness: .7 }); box(2.5, .95, 1.7, R, 0, .48, 0, q); box(2.56, .1, 1.76, M('#ffffff'), 0, .95, 0, q); const nl = M('#2b2f3a', { roughness: .2, metalness: .2 }), sw = M('#ffffff', { roughness: .4 });
    for (const x of [-.58, .58]) { const a = rb(.86, .18, 1.6, .07, sw); a.position.set(x, 1.1, .05); q.add(a); const b = rb(.8, .46, 1.5, .18, nl); b.position.set(x, 1.36, .05); q.add(b); const c = rb(.8, .4, .7, .14, nl); c.position.set(x, 1.6, -.3); q.add(c); const d = box(.5, .05, .4, M('#0c0d11'), x, 1.8, -.3, q); d.castShadow = false; }
    return { obj: g };
  },
});
