// Ep 22 "असली डॉन" props
// thar        : black boxy Thar jeep (length along x, like car). opts color, glow (purple underglow, default true)
//               anims: drive (rolls in from p.from units behind along -x over dur, wheels spin)
// dunali      : holdable desi double-barrel gun (cast "hold": "dunali"), toy-like, held upright across the chest
// brokenphone : holdable phone with a dead black cracked screen. opts smash:true -> lies on the ground (scale ~2.5)
//               anims (ground version): smash (the two halves jump apart at t0 with sparks)
// flychappal  : a chappal thrown along an arc. opts from [x,y,z] (offset from `at` where it starts), h (arc height)
//               anims: throw (flies from `from` to `at` over dur spinning, then drops to the ground)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);

const crackTex = () => canvasTex(128, 224, (c, w, h) => {
  c.fillStyle = '#050608'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(235,240,255,.9)'; c.lineWidth = 3;
  const o = [w * .62, h * .38]; for (const [x, y] of [[0, 20], [w, 60], [w * .2, h], [w, h * .8], [w * .4, 0], [0, h * .6]]) { c.beginPath(); c.moveTo(...o); c.lineTo((o[0] + x) / 2 + 8, (o[1] + y) / 2 - 6); c.lineTo(x, y); c.stroke(); }
  c.beginPath(); c.arc(o[0], o[1], 14, 0, 7); c.stroke();
});

Object.assign(PROPS, {
  thar(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const bm = M(o.color || '#15161a', { roughness: .25, metalness: .45 }), tr = M('#2a2b30', { roughness: .6 }), ch = M('#c9ccd2', { metalness: .8, roughness: .25 });
    const body = rb(4.8, 1.3, 2.5, .18, bm); body.position.y = 1.45; inner.add(body);
    const hood = rb(1.7, .35, 2.4, .12, bm); hood.position.set(1.45, 2.2, 0); inner.add(hood);
    const cab = rb(2.7, 1.35, 2.45, .16, bm); cab.position.set(-.85, 2.75, 0); inner.add(cab);
    const glass = M('#1e2a3a', { metalness: .6, roughness: .1 });
    const ws = box(.08, 1.05, 2.15, glass, .52, 2.85, 0, inner); ws.rotation.z = -.12;
    for (const s of [-1, 1]) { box(2.1, .8, .05, glass, -.9, 2.95, s * 1.235, inner); }
    // grille + round lights
    box(.12, .95, 2.0, tr, 2.42, 1.55, 0, inner); for (let i = 0; i < 7; i++) box(.06, .7, .1, ch, 2.5, 1.55, -.75 + i * .25, inner);
    const hl = new THREE.MeshStandardMaterial({ color: '#fffbe0', emissive: '#fff3b0', emissiveIntensity: 1.6 });
    for (const s of [-1, 1]) { const l = cyl(.26, .26, .1, hl, 2.47, 1.65, s * .92, inner, 16); l.rotation.z = Math.PI / 2; const r = cyl(.31, .31, .08, ch, 2.44, 1.65, s * .92, inner, 16); r.rotation.z = Math.PI / 2; }
    box(.3, .35, 2.7, tr, 2.5, .85, 0, inner); box(.3, .35, 2.7, tr, -2.5, .85, 0, inner);
    // wheels + fender flares
    const wheels = [];
    for (const sx of [-1.6, 1.6]) for (const sz of [-1.2, 1.2]) {
      const w = new THREE.Group(); w.position.set(sx, .68, sz); inner.add(w); wheels.push(w);
      const t = cyl(.68, .68, .5, M('#141414', { roughness: .9 }), 0, 0, 0, w, 20); t.rotation.x = Math.PI / 2;
      const hub = cyl(.32, .32, .52, ch, 0, 0, 0, w, 12); hub.rotation.x = Math.PI / 2; box(.12, .5, .53, tr, 0, 0, 0, w);
      box(1.7, .18, .35, tr, sx, 1.45, sz * 1.1, inner);
    }
    // spare tyre on the back
    const sp = cyl(.6, .6, .35, M('#141414'), -2.55, 1.8, 0, inner, 18); sp.rotation.z = Math.PI / 2; const sh = cyl(.28, .28, .37, ch, -2.55, 1.8, 0, inner, 12); sh.rotation.z = Math.PI / 2;
    // roof bar
    for (const x of [-1.9, .2]) box(.1, .1, 2.3, ch, x, 3.5, 0, inner);
    if (o.glow !== false) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ color: '#b04aff', transparent: true, opacity: .55, depthWrite: false })); gl.rotation.x = -Math.PI / 2; gl.position.y = .04; inner.add(gl); }
    return { obj: g, faceAxis: 'x', update(t, an = []) {
      let x = 0, spin = 0;
      for (const a of an) if (a.n === 'drive') { const u = clamp01((t - a.t0) / (a.dur || 1.5)); const k = 1 - Math.pow(1 - u, 3); const d = a.p?.from ?? 14; x = -d * (1 - k); spin = -d * (1 - k) / .68; }
      inner.position.x = x; for (const w of wheels) w.rotation.z = spin;
    } };
  },

  dunali(o = {}) {
    const g = new THREE.Group(); const blk = M('#202226', { metalness: .6, roughness: .35 }), wood = M('#7a4a22', { roughness: .7 });
    for (const s of [-1, 1]) cyl(.07, .07, 1.6, blk, s * .075, .9, 0, g, 10);
    box(.3, .5, .22, blk, 0, .05, 0, g); const st = box(.24, .9, .3, wood, 0, -.55, -.05, g); st.rotation.x = .18;
    box(.22, .55, .2, wood, 0, .45, .02, g); box(.05, .18, .12, blk, 0, -.08, .16, g);
    return { obj: g, hold: { pos: [0, -.15, .2], rot: [-.25, 0, .55] } };
  },

  brokenphone(o = {}) {
    const g = new THREE.Group(); const tex = crackTex();
    const half = (sgn) => { const h = new THREE.Group(); box(.5, .45, .08, M('#2a2a30', { roughness: .3 }), 0, 0, 0, h); const s = new THREE.Mesh(new THREE.PlaneGeometry(.42, .4), new THREE.MeshStandardMaterial({ map: tex, roughness: .2 })); s.position.z = .045; h.add(s); s.material.map = tex.clone(); s.material.map.needsUpdate = true; s.material.map.repeat.set(1, .5); s.material.map.offset.set(0, sgn > 0 ? .5 : 0); h.position.y = sgn * .225; g.add(h); return h; };
    const top = half(1), bot = half(-1);
    if (!o.smash) return { obj: g, hold: { pos: [0, -.1, .55], rot: [-1.3, 0, 0] } };
    const root = new THREE.Group(); root.add(g); g.rotation.x = -Math.PI / 2; g.position.y = .05;
    const sparks = []; for (let i = 0; i < 10; i++) { const m = sph(.035, new THREE.MeshBasicMaterial({ color: '#ffe680' }), 0, 0, 0, root, 6); m.visible = false; sparks.push([m, i * .628]); }
    return { obj: root, update(t, an = []) {
      let u = -1; for (const a of an) if (a.n === 'smash' && t >= a.t0) u = t - a.t0;
      if (u < 0) { top.position.set(0, .225, 0); bot.position.set(0, -.225, 0); top.rotation.set(0, 0, 0); bot.rotation.set(0, 0, 0); sparks.forEach(([m]) => m.visible = false); return; }
      const k = Math.min(1, u / .35), hop = Math.sin(Math.min(1, u / .5) * Math.PI) * .25;
      top.position.set(.15 * k, .225 + .25 * k, hop); top.rotation.z = .5 * k; bot.position.set(-.12 * k, -.225 - .22 * k, hop * .8); bot.rotation.z = -.4 * k;
      for (const [m, a] of sparks) { m.visible = u < .5; const r = u * 2.2; m.position.set(Math.cos(a) * r, .1 + Math.sin(u * 6) * .2 * (1 - u * 2), Math.sin(a) * r); }
    } };
  },

  flychappal(o = {}) {
    const g = new THREE.Group(); const c = new THREE.Group(); g.add(c);
    box(.42, .08, 1.0, M(o.color || '#3a6fd8'), 0, 0, 0, c); box(.3, .1, .08, M('#f4f4f4'), 0, .08, .15, c); box(.08, .1, .3, M('#f4f4f4'), 0, .08, .05, c);
    const from = new THREE.Vector3(...(o.from || [-6, 3, 0])), H = o.h ?? 2.2, S = o.scale ?? 1.6; c.scale.setScalar(S);
    return { obj: g, update(t, an = []) {
      const a = an.find(x => x.n === 'throw'); if (!a || t < a.t0) { c.visible = false; return; }
      c.visible = true; const d = a.dur || .7, u = clamp01((t - a.t0) / d);
      if (u < 1) { c.position.copy(from).multiplyScalar(1 - u); c.position.y += Math.sin(u * Math.PI) * H; c.rotation.set(u * 14, u * 4, 0); return; }
      const f = clamp01((t - a.t0 - d) / .45); c.position.set(.4 * f, -(from.y >= 0 ? 0 : 0) - io(f) * (o.dropTo ?? 3.0), .3 * f); c.rotation.set(14 + f * 3, 4, f * 1.2);
      if (f >= 1) c.position.y = -(o.dropTo ?? 3.0) + .05;
    } };
  },
});
