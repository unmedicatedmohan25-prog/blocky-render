// Ep 73 "Kaala jaadu" props (rule: black magic hits whoever PAID the baba). Cartoon, never scary-real.
// putla73   : stitched cloth voodoo doll (burlap body, X-stitch eyes, button mouth) dressed like a person: o.shirt, o.pants,
//             o.hair colour, o.pony (ponytail), o.odhni colour. Holdable (cast hold:{type:'putla73',...}) or at o.at.
//             o.pin: a big needle that slides INTO the doll at anim 'stab' {dur}. anims: pop {dur} (appears with a puff), shake {dur}.
//             o.s scale.
// babashop73: tantrik baba stall facing +z: purple cloth booth (w 9, h 7), low wooden table (top y 2.0) with a cartoon skull,
//             lemons, 3 steady candles (no flicker), nimbu-mirchi strings, sign "BABA JI / KAALA JAADU 100%". Baba stands
//             behind the table at local [0,0,-1.6]. o.s scale.
// grassmala73: green grass garland with little yellow flowers on the neck of o.on; anim 'pop' {dur} (no anim = always on).
// note73    : green-pink rupee note "₹51" (holdable).
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }

Object.assign(PROPS, {
  putla73(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); g.add(B); const S = o.s ?? 1;
    const cloth = M('#c9a46b', { roughness: 1 }), st = M('#3a2412');
    const sh = M(o.shirt || '#c9a46b', { roughness: .95 }), pa = M(o.pants || o.shirt || '#c9a46b', { roughness: .95 });
    box(.62, .6, .4, cloth, 0, 1.12, 0, B);                       // head
    for (const x of [-.13, .13]) { const a = box(.14, .03, .02, st, x, 1.18, .21, B); a.rotation.z = .8; const b = box(.14, .03, .02, st, x, 1.18, .21, B); b.rotation.z = -.8; }
    box(.2, .03, .02, st, 0, .98, .21, B); for (const x of [-.07, 0, .07]) box(.02, .07, .02, st, x, .98, .215, B);
    box(.56, .52, .34, sh, 0, .56, 0, B);                         // body (shirt)
    for (const s of [-1, 1]) { const ar = box(.16, .44, .2, sh, s * .4, .6, 0, B); ar.rotation.z = s * .5; box(.2, .42, .24, pa, s * .14, .1, 0, B); }
    if (o.hair) { const hm = M(o.hair, { roughness: .8 }); box(.66, .16, .44, hm, 0, 1.46, 0, B); box(.66, .4, .1, hm, 0, 1.24, -.2, B);
      if (o.pony) { sph(.12, hm, 0, 1.32, -.3, B, 8); box(.1, .34, .1, hm, 0, 1.08, -.33, B); } }
    if (o.odhni) { const od = M(o.odhni, { roughness: .9 }); const d = box(.08, .7, .37, od, 0, .58, 0, B); d.rotation.z = .7; }
    for (const [x, y] of [[-.2, .5], [.18, .72], [.05, .3]]) { const s1 = box(.1, .02, .02, st, x, y, .18, B); s1.rotation.z = .3; }   // stitches
    // needle
    const pin = new THREE.Group(); const metal = M('#d8dde4', { metalness: .8, roughness: .25 });
    const shaft = cyl(.025, .025, .9, metal, 0, 0, 0, pin, 6); shaft.rotation.x = Math.PI / 2; sph(.07, M('#e8202a'), 0, 0, .46, pin, 8);
    pin.visible = !!o.pin; B.add(pin);
    const puff = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; sph(.22, M('#efe6ff', { transparent: true, opacity: .85, roughness: 1 }), Math.cos(a) * .5, .7 + Math.sin(a) * .5, 0, puff, 8); } g.add(puff); puff.visible = false;
    B.scale.setScalar(S); puff.scale.setScalar(S);
    return { obj: g, hold: { pos: [0, -.35, .35], rot: [0, 0, 0] }, update(t, an) {
      let sc = 1, shake = 0, pz = 1.0, pv = !!o.pin; puff.visible = false;
      for (const a of an || []) { const u = clamp01((t - a.t0) / (a.dur || .4));
        if (a.n === 'pop') { if (t < a.t0) sc = .001; else { sc = Math.max(.001, back(u)); if (t - a.t0 < .5) { puff.visible = true; const k = (t - a.t0) / .5; puff.scale.setScalar(S * (.6 + k)); puff.children.forEach(c => c.material.opacity = .85 * (1 - k)); } } }
        if (a.n === 'stab') { pv = true; pz = t < a.t0 ? 1.0 : 1.0 - .55 * Math.min(1, u * 1.6); if (t >= a.t0 && t - a.t0 < .6) shake = Math.sin((t - a.t0) * 60) * .12 * (1 - (t - a.t0) / .6); }
        if (a.n === 'shake' && t >= a.t0 && u < 1) shake = Math.sin((t - a.t0) * 40) * .1;
      }
      pin.visible = pv; pin.position.set(.05, .62, pz * .9 * (1 / 1)); pin.rotation.y = -.2;
      B.scale.setScalar(S * sc); B.rotation.z = shake;
    } };
  },

  babashop73(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); B.scale.setScalar(o.s ?? 1); g.add(B);
    const pur = M('#4b1f6f', { roughness: .95 }), pur2 = M('#7a2f9e', { roughness: .95 }), wd = M('#7a4a26', { roughness: .85 });
    box(9, 7, .3, pur, 0, 3.5, -3.2, B); for (const s of [-1, 1]) box(.3, 7, 3.4, pur2, s * 4.5, 3.5, -1.6, B);
    box(9.6, .5, 3.8, M('#ff8a1f'), 0, 7.2, -1.5, B);               // saffron canopy edge
    for (let i = 0; i < 9; i++) { const f = box(.9, .5, .1, i % 2 ? M('#ffd21f') : M('#e8202a'), -4 + i, 6.75, .38, B); f.rotation.z = (i % 2 ? .1 : -.1); }
    box(5.6, .25, 2.0, wd, 0, 2.0, 0, B); for (const x of [-2.5, 2.5]) for (const z of [-.8, .8]) box(.25, 1.9, .25, wd, x, .95, z, B);
    box(5.4, .05, 1.8, M('#c0182c', { roughness: .9 }), 0, 2.15, 0, B);   // red cloth
    // cartoon skull
    const sk = M('#f2efe4', { roughness: .6 }); sph(.42, sk, -1.6, 2.6, .1, B, 14); box(.4, .25, .3, sk, -1.6, 2.28, .22, B);
    for (const x of [-.15, .15]) sph(.11, M('#111'), -1.6 + x, 2.66, .45, B, 8);
    // lemons + candles (steady glow)
    for (const [x, z] of [[1.0, .4], [1.3, .1], [.7, .1]]) sph(.17, M('#e8e21f', { roughness: .5 }), x, 2.3, z, B, 10);
    for (const x of [2.1, 2.4, -.6]) { cyl(.1, .1, .5, M('#f4efe1'), x, 2.4, -.4, B, 8); sph(.08, new THREE.MeshStandardMaterial({ color: '#ffb02e', emissive: '#ff9a1a', emissiveIntensity: 2 }), x, 2.75, -.4, B, 8); }
    // nimbu-mirchi strings hanging at the front corners
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 6.2 - i * .45; if (i % 2) { const c = mesh(new THREE.ConeGeometry(.08, .45, 6), M('#2f9a3a')); c.position.set(s * 4.1, y, .3); c.rotation.z = Math.PI; B.add(c); } else sph(.15, M('#e8e21f'), s * 4.1, y, .3, B, 8); }
    // sign
    const cv = document.createElement('canvas'); cv.width = 800; cv.height = 260; const cx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    let drawn = null; const draw = () => { cx.fillStyle = '#111'; cx.fillRect(0, 0, 800, 260); cx.fillStyle = '#ffd21f'; cx.fillRect(10, 10, 780, 240); cx.fillStyle = '#111'; cx.fillRect(20, 20, 760, 220);
      fitText(cx, [o.line1 || 'BABA JI', o.line2 || 'KAALA JAADU 100%'], 800, 260, { color: '#ffd21f', maxSize: 100 }); tx.needsUpdate = true; };
    const sp = mesh(new THREE.PlaneGeometry(6, 1.95), new THREE.MeshBasicMaterial({ map: tx })); sp.position.set(0, 6.0, -3.0); B.add(sp);
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },

  grassmala73(o = {}) {
    const g = new THREE.Group(); const ring = new THREE.Group(); g.add(ring);
    const gm = [M('#3fae3a'), M('#2f8a2c'), M('#6cc24a')];
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const bl = mesh(new THREE.ConeGeometry(.12, .5, 5), gm[i % 3]); bl.position.set(Math.cos(a) * .95, -Math.abs(Math.sin(a)) * .55 * (Math.sin(a) > 0 ? 1 : .2), Math.sin(a) * .7); bl.rotation.set(Math.random() * .6, 0, a + 1.2); ring.add(bl);
      if (i % 4 === 0) sph(.1, M('#ffd21f'), Math.cos(a) * .95, -Math.abs(Math.sin(a)) * .55 * (Math.sin(a) > 0 ? 1 : .2) + .1, Math.sin(a) * .7 + .05, ring, 6); }
    return { obj: g, update(t, an, sh) {
      const A = sh?.actors?.[o.on]; if (!A || !A.c.head) return; const a = (an || []).find(q => q.n === 'pop');
      const k = a ? (t < a.t0 ? 0 : back(clamp01((t - a.t0) / (a.dur || .35)))) : 1;
      const h = A.c.head; h.updateMatrixWorld(true); const P = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); h.matrixWorld.decompose(P, q, s);
      const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); P.y -= (o.dy ?? 1.05) * s.y; const f = new THREE.Vector3(Math.sin(e.y), 0, Math.cos(e.y)); P.addScaledVector(f, .25 * s.y);
      g.position.copy(toLocal(g, P)); g.rotation.set(0, e.y, 0); g.scale.setScalar(s.y * Math.max(.001, k)); g.visible = k > .01 && A.c.root.visible;
    } };
  },

  note73(o = {}) {
    const g = new THREE.Group();
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 140; const cx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    let drawn = null; const draw = () => { cx.fillStyle = '#7fc98a'; cx.fillRect(0, 0, 300, 140); cx.fillStyle = '#e88fb6'; cx.fillRect(0, 0, 90, 140); cx.strokeStyle = '#2f6b3a'; cx.lineWidth = 8; cx.strokeRect(4, 4, 292, 132);
      fitText(cx, [o.text || '₹51'], 300, 140, { color: '#1d3d22', maxSize: 90 }); tx.needsUpdate = true; };
    const p = mesh(new THREE.PlaneGeometry(1.1, .52), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: .9 })); g.add(p);
    return { obj: g, hold: { pos: [0, -.2, .35], rot: [0, 0, 0] }, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },
});
