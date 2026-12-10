// Ep 42 "छींक" props (original story: when you sneeze, your soul jumps into the nearest person's body).
// soul42  : glowing ghost-wisp (round head, tapered tail, two eyes, smile), steady emissive (no flicker; gentle smooth bob).
//           o.color, o.size (default 1), o.on = cast name it hovers above (head top), o.hidden (start hidden).
//           anims: fly {from, to, h (arc), stay(true)} (from/to = cast name or a fixed world point [x,y,z]): chest of `from` -> above the head of `to` over dur, then stays there
//                  pop (appear above o.on / its current host), hide (shrinks away over dur)
//           The orb turns to face the shot's camera (raw.from.pos).
// sneeze42: spray of droplets + white puff from a cast member's face (follow: cast). anims burst (dur ~.7).
// kadhai42: black kadhai of chhole with red chillies, steady rolling red-orange smoke column (o.smoke, default on, o.h height).
// bhains42: blocky black water buffalo (length ~6.4, shoulder ~3.6) with curved horns. o.lie (legs folded, lying on a charpai
//           top: set the prop y to the charpai top), o.glasses, o.akhbar (newspaper text o.paper held in front of the face).
//           anims chew (jaw bob for dur), nod.
// ghaas42 : bundle of green grass (o.s scale) lying on the ground.
// akhbar42: folded newspaper (holdable). o.text masthead.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const glow = (c, i = 1.6, op = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .5, transparent: op < 1, opacity: op });
const DEVA = "'BS Deva', 'BS Black'";

function actorPt(sh, name, k) {   // k: 'chest' | 'top' | 'face'; name may be a fixed world point [x,y,z]
  if (Array.isArray(name)) return new THREE.Vector3(...name);
  const A = name && sh?.actors?.[name]; if (!A) return null;
  const r = A.c.root; r.updateMatrixWorld(true); const s = r.scale.y;
  const p = new THREE.Vector3(); r.getWorldPosition(p);
  if (k === 'chest') p.y += 3.3 * s; else if (k === 'face') { p.y += 4.5 * s; } else p.y += 6.3 * s + .6;
  if (k === 'face') { const f = new THREE.Vector3(0, 0, .9 * s).applyQuaternion(r.getWorldQuaternion(new THREE.Quaternion())); p.add(f); }
  return p;
}
function camPos(sh) { const r = sh?.cam?.raw || sh?.camera?.raw; return r?.from?.pos ? new THREE.Vector3(...r.from.pos) : null; }

Object.assign(PROPS, {
  soul42(o = {}) {
    const g = new THREE.Group(); const k = new THREE.Group(); g.add(k); const col = o.color || '#6fd0ff';
    const body = sph(.62, glow(col, 1.3, .92), 0, 0, 0, k, 22); body.castShadow = false;
    const halo = sph(.85, glow(col, .9, .28), 0, 0, 0, k, 20); halo.castShadow = false;
    const tail = mesh(new THREE.ConeGeometry(.5, 1.3, 16), glow(col, 1.2, .8), false); tail.rotation.x = Math.PI; tail.position.set(0, -.75, -.05); k.add(tail);
    const tip = mesh(new THREE.ConeGeometry(.28, .7, 12), glow(col, 1.2, .7), false); tip.rotation.set(Math.PI, 0, .9); tip.position.set(.25, -1.35, -.05); k.add(tip);
    const eyeM = M('#111111', { roughness: .4 });
    for (const s of [-1, 1]) { const e = rb(.14, .26, .08, .05, eyeM); e.position.set(s * .2, .08, .58); k.add(e); const h = sph(.035, M('#ffffff'), s * .2 + .03, .15, .63, k, 8); h.castShadow = false; }
    const mouth = mesh(new THREE.TorusGeometry(.12, .03, 6, 12, Math.PI), eyeM, false); mouth.rotation.z = Math.PI; mouth.position.set(0, -.14, .6); k.add(mouth);
    const S = o.size ?? 1; k.scale.setScalar(S);
    const tmp = new THREE.Vector3();
    return { obj: g, update(t, an = [], sh) {
      g.position.set(0, 0, 0); g.updateMatrixWorld(true);
      const parentInv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
      let host = o.on || null, vis = !o.hidden, sc = 1, P = null;
      for (const a of an) {
        if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .8));
        if (a.n === 'pop') { vis = true; sc = u < 1 ? Math.min(1, u * 1.6) : 1; if (a.p?.on) host = a.p.on; }
        if (a.n === 'hide') { sc = 1 - io(u); if (u >= 1) vis = false; }
        if (a.n === 'fly') {
          const A = actorPt(sh, a.p?.from, 'chest'), B = actorPt(sh, a.p?.to, 'top');
          if (u < 1 && A && B) { const e = io(u); P = A.clone().lerp(B, e); P.y += (a.p?.h ?? 2.5) * 4 * e * (1 - e); vis = true; sc = Math.min(1, .3 + u * 2); host = null; }
          else if (u >= 1) { P = null; host = a.p?.stay === false ? null : a.p?.to; vis = a.p?.stay !== false; sc = 1; }
        }
      }
      if (!P && host) P = actorPt(sh, host, 'top');
      if (!P) { g.visible = false; return; }
      P.y += Math.sin(t * 2.4) * .12;                          // smooth bob, not a flicker
      tmp.copy(P).applyMatrix4(parentInv); g.position.copy(tmp);
      g.rotation.set(0, 0, 0);
      const c = camPos(sh); if (c) k.rotation.y = Math.atan2(c.x - P.x, c.z - P.z) - (g.parent ? 0 : 0);
      k.rotation.z = Math.sin(t * 1.7) * .08;
      k.scale.setScalar(S * Math.max(.001, sc)); g.visible = vis && sc > .01;
    } };
  },

  sneeze42(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed || 42); const drops = [];
    const dm = new THREE.MeshStandardMaterial({ color: '#bfe8ff', emissive: '#7cc6ff', emissiveIntensity: .35, transparent: true, opacity: .85, roughness: .2 });
    const pm = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .8, roughness: 1 });
    for (let i = 0; i < 34; i++) { const m = sph(.07 + r() * .09, dm, 0, 0, 0, g, 8); m.castShadow = false; drops.push([m, (r() - .5) * 1.4, (r() - .3) * .9, 2.5 + r() * 3.5]); }
    const puffs = []; for (let i = 0; i < 6; i++) { const m = sph(.35 + r() * .25, pm, 0, 0, 0, g, 12); m.castShadow = false; puffs.push([m, (r() - .5) * .8, (r() - .5) * .5, .8 + r() * 1.4]); }
    const fw = new THREE.Vector3(), q = new THREE.Quaternion();
    return { obj: g, update(t, an = [], sh) {
      g.visible = false;
      const a = an.filter(a => a.n === 'burst' && t >= a.t0).pop(); if (!a) return;
      const u = clamp01((t - a.t0) / (a.dur || .7)); if (u >= 1) return;
      const P = actorPt(sh, o.follow, 'face'); if (!P) return;
      const R = sh.actors[o.follow].c.root; R.getWorldQuaternion(q); fw.set(0, 0, 1).applyQuaternion(q);
      const side = new THREE.Vector3(fw.z, 0, -fw.x);
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
      const loc = v => v.applyMatrix4(inv);
      const e = 1 - Math.pow(1 - u, 2);
      for (const [m, sx, sy, sp] of drops) { const p = P.clone().addScaledVector(fw, sp * e).addScaledVector(side, sx * sp * e * .45); p.y += sy * sp * e * .5 - 1.2 * u * u; m.position.copy(loc(p)); m.scale.setScalar(1 - u * .6); }
      for (const [m, sx, sy, sp] of puffs) { const p = P.clone().addScaledVector(fw, .4 + sp * e).addScaledVector(side, sx); p.y += sy; m.position.copy(loc(p)); m.scale.setScalar(.6 + u * 1.4); }
      pm.opacity = .8 * (1 - u); dm.opacity = .85 * (1 - u * u); g.visible = true;
    } };
  },

  kadhai42(o = {}) {
    const g = new THREE.Group(); const iron = M('#26272b', { metalness: .6, roughness: .45 });
    const pan = mesh(new THREE.SphereGeometry(.95, 22, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), iron); pan.material.side = THREE.DoubleSide; pan.position.y = .85; g.add(pan);
    for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.22, .06, 6, 12, Math.PI), iron); h.position.set(s * 1.0, .82, 0); h.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0); g.add(h); }
    const curry = cyl(.86, .86, .08, M('#b5651d', { roughness: .8 }), 0, .62, 0, g, 22); void curry;
    const r = rng(7);
    for (let i = 0; i < 26; i++) { const a = r() * 7, d = r() * .7; sph(.09, M('#d9a441'), Math.cos(a) * d, .68, Math.sin(a) * d, g, 6); }
    for (let i = 0; i < 5; i++) { const a = r() * 7, d = .2 + r() * .5; const c = cyl(.05, .09, .5, M('#e0181e', { roughness: .4 }), Math.cos(a) * d, .7, Math.sin(a) * d, g, 6); c.rotation.set(Math.PI / 2, 0, a); }
    const smoke = [], sm = [];
    if (o.smoke !== false) {
      const C = ['#ff6a3d', '#ff8a4d', '#ffb07a', '#f4f4f4'];
      for (let i = 0; i < 14; i++) { const m = new THREE.MeshStandardMaterial({ color: C[i % 4], transparent: true, opacity: .55, roughness: 1, depthWrite: false }); const s = sph(.5, m, 0, 0, 0, g, 12); s.castShadow = false; smoke.push([s, i / 14, (r() - .5) * .6, r() * 7]); sm.push(m); }
    }
    const H = o.h ?? 4.5;
    return { obj: g, update(t) {
      for (const [s, ph, dx, w] of smoke) {   // continuous, phase-staggered rise: no pops, no flicker
        const u = (t * .32 + ph) % 1; s.position.set(dx + Math.sin(u * 5 + w) * .35 * u, .8 + u * H, Math.cos(u * 4 + w) * .25 * u);
        s.scale.setScalar(.45 + u * 1.5); s.material.opacity = .6 * Math.sin(Math.PI * u);
      }
    } };
  },

  bhains42(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); g.add(B);
    const hide = M('#2c2c31', { roughness: .85 }), dark = M('#1c1c20', { roughness: .8 }), horn = M('#8f8a80', { roughness: .6 }), snout = M('#4a4542', { roughness: .8 });
    const lie = !!o.lie, LY = lie ? 1.25 : 2.35;  // body centre height
    const body = rb(3.6, 2.4, 5.4, .45, hide); body.position.set(0, LY, 0); B.add(body);
    const hump = rb(3.2, .6, 2.0, .25, hide); hump.position.set(0, LY + 1.35, 1.2); B.add(hump);
    if (!lie) for (const [x, z] of [[-1.15, 1.9], [1.15, 1.9], [-1.15, -1.9], [1.15, -1.9]]) { box(.85, 1.4, .85, hide, x, .7, z, B); box(.9, .3, .9, dark, x, .15, z, B); }
    else for (const [x, z] of [[-1.6, 1.6], [1.6, 1.6]]) { const l = box(.8, .7, 1.6, hide, x, .35, z + .6, B); void l; }
    const tail = box(.18, 1.6, .18, hide, 0, LY - .1, -2.75, B); tail.rotation.x = .25; sph(.22, dark, 0, LY - .95, -2.95, B, 8);
    // head (faces +z)
    const H = new THREE.Group(); H.position.set(0, LY + .6, 3.0); B.add(H);
    const head = rb(2.0, 1.8, 1.8, .3, hide); head.position.set(0, 0, .3); H.add(head);
    const jaw = new THREE.Group(); jaw.position.set(0, -.55, .9); H.add(jaw);
    const mz = rb(1.6, .9, .8, .25, snout); mz.position.set(0, 0, .35); jaw.add(mz);
    for (const s of [-1, 1]) { sph(.1, M('#111'), s * .35, .1, .76, jaw, 8); }
    for (const s of [-1, 1]) {
      const ew = rb(.34, .34, .1, .08, M('#ffffff')); ew.position.set(s * .55, .25, 1.2); H.add(ew);
      const ep = rb(.18, .22, .06, .05, M('#111')); ep.position.set(s * .55, .25, 1.26); H.add(ep);
      const ear = rb(.9, .35, .5, .12, hide); ear.position.set(s * 1.25, .35, .2); ear.rotation.z = s * -.35; H.add(ear);
      const hn = mesh(new THREE.TorusGeometry(.75, .17, 8, 16, Math.PI * .95), horn); hn.position.set(s * .95, .85, 0); hn.rotation.set(0, s > 0 ? 0 : Math.PI, .35 * s); H.add(hn);
    }
    if (o.glasses) { const fm = M('#111'); for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.24, .05, 6, 16), fm); r.position.set(s * .55, .25, 1.32); H.add(r); } box(.4, .06, .06, fm, 0, .3, 1.32, H); }
    let paper = null;
    if (o.akhbar) { paper = PROPS.akhbar42({ text: o.paper }).obj; paper.scale.setScalar(1.25); paper.position.set(0, -1.25, 2.3); paper.rotation.set(-.55, 0, 0); H.add(paper); }
    B.scale.setScalar(o.s ?? 1);
    return { obj: g, update(t, an = []) {
      jaw.position.y = -.55; H.rotation.x = 0;
      for (const a of an) { if (t < a.t0) continue; const lt = t - a.t0, d = a.dur || 2;
        if (a.n === 'chew' && lt < d) jaw.position.y = -.55 - .1 * (.5 - .5 * Math.cos(lt * 9));
        if (a.n === 'nod' && lt < d) H.rotation.x = .18 * Math.sin(lt * 7); }
    } };
  },

  ghaas42(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed || 3); const C = ['#4fb544', '#3f9e3a', '#6fcf4f', '#8fd65a'];
    for (let i = 0; i < 40; i++) { const b = box(.07, .9 + r() * .9, .07, M(C[i % 4], { roughness: .9 }), (r() - .5) * 1.4, .4, (r() - .5) * 1.0, g); b.rotation.set((r() - .5) * .9, 0, (r() - .5) * .9); }
    box(1.6, .12, .14, M('#c9a24a'), 0, .3, 0, g);
    g.scale.setScalar(o.s ?? 1); return { obj: g };
  },

  akhbar42(o = {}) {
    const g = new THREE.Group();
    const p = textPlane(1.6, 1.1, (c, w, h) => { c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.fillRect(0, h * .22, w, 3);
      fitText(c, [o.text || 'मोहल्ला समाचार'], w, h * .22, { font: DEVA, color: '#111', maxSize: 60 });
      c.fillStyle = '#9a9a9a'; for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) c.fillRect(12 + j * (w / 2), h * .3 + i * h * .072, w / 2 - 24, h * .03);
      c.fillStyle = '#7a8aa0'; c.fillRect(w * .52, h * .3, w * .44, h * .28); }, { px: 256 });
    g.add(p); const back = p.clone(); back.rotation.y = Math.PI; back.position.z = -.01; g.add(back);
    return { obj: g, hold: { pos: [0, -.2, .9], rot: [-.2, 0, 0] } };
  },
});
