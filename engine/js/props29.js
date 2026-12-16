// Ep 39 "पुल का राक्षस" props + set. Look ref: craftee "The Riddle Game 🤔❓" (De73Kx-hEAr): a stone-walled canal through
// town with an old grey stone ARCH bridge, black iron railings and lamp posts; a huge MOSSY GREEN blocky troll (light sage
// skin covered in darker moss lumps, moss cap on the head, two round glowing white eyes, brown shorts) that lives under the
// bridge, climbs up over the edge, sits on the bridge, scratches its head and finally puts its head in its hands;
// eyes turn orange rings when it says "wrong"; muddy footprints on the bridge; sticks floating in the river; missing posters.
//
// SET nahar : canal along x between z=-14 and z=-2, water y=-5 (walls stone). Ground top y=0 on both banks.
//             near bank: cobble promenade z -2..9, then grass; mohalla houses at z≈42 (face -z). far bank: houses z≈-30,
//             a hospital (opts.hospital, default true) at x -24. Railings along both edges except the bridge gap |x|<4.8.
//             Spots: bank [0,0,3], bankL [-9,0,3], bankR [9,0,3], bridge [0,.5,-8] (deck middle), farbank [0,0,-18].
//             opts.seed.
// pul       : the stone arch bridge (put at [0,0,-8] in nahar: deck spans z -16..0, x ±4.4, deck top y .6).
//             o.prints: muddy footprints going toward -z. anims: lift (deck hinges up at the far end by p.by deg, dur)
// troll     : 1 = ~16 units tall (adult ≈5.3). Stand it IN the canal at y -9 so it shows from the chest up over the bank.
//             anims (pose, last one wins, blends .5 s): idle, lean, grab, scratch, count, facepalm, lift, point
//             channels: rise (comes up from under the water by p.h, dur), sink (goes back under), sit / stand (legs forward,
//             body drops p.drop, default 5.5), angry / calm (eye colour), walk (leg swing for dur; pair with a prop move)
// sticks29  : brown sticks floating and bobbing (at = water surface centre, o.n, o.r)
// missing29 : "गुमशुदा" poster on a pole (o.name, o.since) with a blocky postman picture (blue cap)
// rulestone : grey stone slab with "नियम" text lines (o.lines)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const DEVA = "'BS Deva', 'BS Black'";

function stoneTexture(seed, base = '#8d929b', rep = [4, 2]) {
  const t = canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed); g.fillStyle = '#5f646d'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) {
      const v = r() * 30 - 15, c = new THREE.Color(base).offsetHSL(0, 0, v / 255);
      g.fillStyle = '#' + c.getHexString(); g.fillRect(i * 52 + (j % 2) * 26 - 24, j * 32 + 2, 48, 28);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(i * 52 + (j % 2) * 26 - 24, j * 32 + 2, 48, 4);
    }
  }, { repeat: 1 });
  t.repeat.set(rep[0], rep[1]); return t;
}
const cobbleTex = canvasTex(256, 256, (g, w, h) => {
  const r = rng(21); g.fillStyle = '#6d6f73'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 11; i++) { const v = 150 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.ellipse(i * 26 + (j % 2) * 13, j * 26 + 12, 11, 10, 0, 0, 7); g.fill(); }
}, { repeat: 1 });
const grassTex = canvasTex(128, 128, (g, w, h) => { const r = rng(5); g.fillStyle = '#5fae3f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = r() < .5 ? '#6fbe4a' : '#4f9a35'; g.fillRect(r() * w, r() * h, 3, 3); } }, { repeat: 1 });
grassTex.repeat.set(80, 30);
const repTex = (t, a, b) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(a, b); return c; };

function tree(g, x, z, s = 1) { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); cyl(.4, .55, 3.4, M('#6b4425'), 0, 1.7, 0, t, 8); for (let i = 0; i < 5; i++) sph(1.6 + (i % 2) * .4, M(i % 2 ? '#3f9e3a' : '#4fb544', { flatShading: true }), (i % 3 - 1) * 1.2, 4.4 + (i >> 1) * .9, ((i * 7) % 3 - 1) * .8, t, 7); return t; }

function house(g, x, z, face, w, floors, col, r) {
  const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = face; g.add(h);
  const H = floors * 7.0, wall = M(col, { roughness: .9 }), trim = M('#f4f1e8', { roughness: .8 });
  box(w, H, 8, wall, 0, H / 2, 0, h); box(w + .4, .5, 8.4, trim, 0, H + .25, 0, h);
  box(w + .4, 1.0, .4, trim, 0, H + .9, 3.9, h);
  const winM = M('#2f4a66', { roughness: .3, metalness: .2 }), frame = M('#f4f1e8');
  for (let f = 0; f < floors; f++) for (let k = 0; k < Math.max(1, Math.floor(w / 5)); k++) {
    const wx = -w / 2 + 2.5 + k * 5; if (f === 0 && k === 0) continue;
    box(2.2, 2.6, .2, frame, wx, f * 7 + 3.8, 4.02, h); box(1.8, 2.2, .22, winM, wx, f * 7 + 3.8, 4.05, h);
  }
  box(2.8, 6.6, .25, M(r() < .5 ? '#7a3b1e' : '#2a5a8a'), -w / 2 + 2.5, 3.3, 4.05, h);   // door 6.6 (adult 5.3 ≈ .8 door)
  if (floors > 1) { box(w * .6, .3, 1.6, trim, w * .1, 7.0, 4.8, h); box(w * .6, 1.0, .15, M('#2b2d31'), w * .1, 7.6, 5.55, h); }
  return h;
}

SETS.nahar = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(opts.seed || 39);
  const lights = [], glowMats = [];
  const wallM = new THREE.MeshStandardMaterial({ map: stoneTexture(3, '#8d929b', [60, 1]), roughness: .95 });
  const gm = M('#ffffff', { map: grassTex, roughness: 1 });
  box(420, 1, 140, gm, 0, -.5, 68, g); box(420, 1, 140, gm, 0, -.5, -84, g);
  const cob = M('#ffffff', { map: repTex(cobbleTex, 60, 2), roughness: .95 });
  box(420, .06, 11, cob, 0, .03, 3.5, g); box(420, .06, 9, cob, 0, .03, -18.5, g);
  box(420, 6, 1, wallM, 0, -3, -1.5, g); box(420, 6, 1, wallM, 0, -3, -14.5, g);
  box(420, .4, 1.4, M('#a9adb5'), 0, .1, -1.6, g); box(420, .4, 1.4, M('#a9adb5'), 0, .1, -14.4, g);
  box(420, 1, 14, M('#2c4a3e'), 0, -12, -8, g);
  const wm = new THREE.MeshStandardMaterial({ color: '#3fa6c4', roughness: .15, metalness: .3, transparent: true, opacity: .94 });
  const water = mesh(new THREE.PlaneGeometry(420, 12.2), wm, false, true); water.rotation.x = -Math.PI / 2; water.position.set(0, -5, -8); g.add(water);
  const iron = M('#1d1f24', { metalness: .5, roughness: .4 });
  for (const zr of [-1.3, -14.7]) for (const side of [-1, 1]) {
    const x0 = side * 4.9, x1 = side * 120, len = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
    box(len, .18, .18, iron, cx, 2.2, zr, g); box(len, .12, .12, iron, cx, 1.2, zr, g);
    for (let x = x0; Math.abs(x) < 120; x += side * 2.2) box(.14, 2.3, .14, iron, x, 1.15, zr, g);
  }
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffd27a', emissiveIntensity: .2 }); glowMats.push(bulbM);
  for (const [x, z] of [[-7, -.2], [7, -.2], [-26, -.2], [26, -.2], [-7, -15.8], [7, -15.8], [-30, -15.8], [30, -15.8]]) {
    const l = new THREE.Group(); l.position.set(x, 0, z); g.add(l); cyl(.14, .2, 6.4, iron, 0, 3.2, 0, l, 8); box(.9, .9, .9, iron, 0, 6.6, 0, l);
    const b = sph(.38, bulbM, 0, 6.5, 0, l, 10); b.castShadow = false; const L = new THREE.PointLight('#ffcf80', 0, 18, 1.6); L.position.set(0, 6.3, 0); l.add(L); lights.push(L);
  }
  const HC = ['#ff9a3a', '#ffd04a', '#58c2d8', '#ff6f91', '#9ad15a', '#f2e2c2', '#c792ea', '#f28c6a'];
  for (let i = 0; i < 12; i++) house(g, -66 + i * 12, 42 + r() * 2, Math.PI, 11, 1 + (r() < .6 ? 1 : 0), HC[i % HC.length], r);
  for (let i = 0; i < 12; i++) { const x = -66 + i * 12; if (opts.hospital !== false && Math.abs(x + 24) < 12) continue; house(g, x, -32 - r() * 2, 0, 11, 1 + (r() < .6 ? 1 : 0), HC[(i + 3) % HC.length], r); }
  for (let i = 0; i < 16; i++) { tree(g, -80 + i * 11 + r() * 4, 54 + r() * 8, 1.1 + r() * .5); tree(g, -80 + i * 11 + r() * 4, -46 - r() * 8, 1.1 + r() * .5); }
  if (opts.hospital !== false) {
    const hp = new THREE.Group(); hp.position.set(-24, 0, -34); g.add(hp);
    box(20, 15, 10, M('#f4f6f8', { roughness: .8 }), 0, 7.5, 0, hp); box(20.4, .6, 10.4, M('#cfd6de'), 0, 15.3, 0, hp);
    const winM = M('#5d8fc2', { roughness: .25, metalness: .3 });
    for (let f = 0; f < 2; f++) for (let k = 0; k < 4; k++) if (!(f === 0 && (k === 1 || k === 2))) box(3, 2.6, .2, winM, -7.5 + k * 5, 4 + f * 6.5, 5.05, hp);
    box(4.6, 6.4, .3, M('#9fc6e8', { roughness: .2 }), 0, 3.2, 5.1, hp);
    const sign = textPlane(11, 2.2, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d61f2c'; c.lineWidth = h * .06; c.strokeRect(0, 0, w, h); fitText(c, ['HOSPITAL'], w, h, { color: '#d61f2c', font: DEVA, maxSize: 90 }); }, { px: 300 });
    sign.position.set(0, 12.6, 5.12); hp.add(sign);
    const red = M('#e8202e', { emissive: '#e8202e', emissiveIntensity: .35 }); glowMats.push(red);
    box(1, 3.2, 1, red, 0, 17.8, 0, hp); box(3.2, 1, 1, red, 0, 17.8, 0, hp);
  }
  for (let i = 0; i < 14; i++) { const h = 30 + r() * 20; const c = mesh(new THREE.ConeGeometry(34 + r() * 14, h, 7), M(r() < .5 ? '#6f9a7a' : '#7ba886', { flatShading: true, roughness: 1 }), false, false); c.position.set(-200 + i * 32, h / 2 - 2, -150 - r() * 30); g.add(c); }
  return {
    group: g, interior: false,
    spots: { center: { pos: [0, 0, 3] }, bank: { pos: [0, 0, 3] }, bankL: { pos: [-9, 0, 3] }, bankR: { pos: [9, 0, 3] }, bridge: { pos: [0, .6, -8] }, farbank: { pos: [0, 0, -18] } },
    walkZone: { x: [-20, 20], z: [0, 9] },
    update(t) { water.position.y = -5 + Math.sin(t * 1.3) * .03; },
    setMood(m) {
      const n = /night/.test(m);
      for (const L of lights) L.intensity = n ? 30 : 0; for (const mt of glowMats) mt.emissiveIntensity = n ? 2.2 : .25;
      wm.color.set(n ? '#1b3a66' : m === 'sunset' || m === 'morning' ? '#6a9ab8' : '#3fa6c4');
    },
  };
};

Object.assign(PROPS, {
  pul(o = {}) {
    const g = new THREE.Group(); const hinge = new THREE.Group(); hinge.position.z = -8; g.add(hinge);
    const body = new THREE.Group(); body.position.z = 8; hinge.add(body);
    const st = new THREE.MeshStandardMaterial({ map: stoneTexture(7, '#9a9ea6', [.12, .18]), roughness: .95 });
    const st2 = new THREE.MeshStandardMaterial({ map: stoneTexture(8, '#9a9ea6', [4, 1]), roughness: .95 });
    const cap = M('#b4b8c0', { roughness: .9 });
    const sh = new THREE.Shape(); sh.moveTo(-8, -5.6); sh.lineTo(-4.6, -5.6); sh.absarc(0, -5.6, 4.6, Math.PI, 0, true); sh.lineTo(8, -5.6); sh.lineTo(8, .5); sh.lineTo(-8, .5); sh.lineTo(-8, -5.6);
    const arch = mesh(new THREE.ExtrudeGeometry(sh, { depth: 8.8, bevelEnabled: false }), st); arch.rotation.y = Math.PI / 2; arch.position.x = -4.4; body.add(arch);
    box(8.8, .12, 16, M('#ffffff', { map: repTex(cobbleTex, 3, 5), roughness: .95 }), 0, .56, 0, body);
    for (const sx of [-1, 1]) { box(.8, 1.3, 16, st2, sx * 4.0, 1.15, 0, body); box(1.0, .25, 16.2, cap, sx * 4.0, 1.9, 0, body); }
    for (const sx of [-1, 1]) for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; const b = box(.5, .9, .7, cap, sx * 4.45, -5.6 + Math.sin(a) * 5.0, Math.cos(a) * 5.0, body); b.rotation.x = -(a - Math.PI / 2); }
    if (o.prints) { const mud = M('#4a3320', { roughness: 1 }); for (let i = 0; i < 9; i++) { const z = 6.5 - i * 1.6, x = (i % 2 ? .45 : -.45); box(.55, .03, .95, mud, x, .64, z, body); box(.45, .03, .3, mud, x, .64, z - .75, body); } }
    return { obj: g, update(tt, an = []) {
      let lift = 0; for (const a of an) if (a.n === 'lift' && tt >= a.t0) lift = io(clamp01((tt - a.t0) / (a.dur || 1))) * (a.p?.by ?? 32);
      hinge.rotation.x = -lift * Math.PI / 180;
    } };
  },

  troll(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); inner.scale.setScalar(o.scale ?? 1);
    const skin = M('#9cb77a', { roughness: .85 }), skin2 = M('#88a669', { roughness: .9 });
    const moss = M('#5f8f3a', { roughness: 1, flatShading: true }), moss2 = M('#4f7d2f', { roughness: 1, flatShading: true });
    const pantsM = M('#5c4632', { roughness: .95 });
    const lump = (parent, r, x, y, z, m = moss) => { const s = mesh(new THREE.IcosahedronGeometry(r, 1), m); s.position.set(x, y, z); s.scale.y = .7; parent.add(s); return s; };
    const body = new THREE.Group(); inner.add(body);
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 1.7, 6.2, 0); body.add(hip);
      box(3.0, 3.4, 3.0, pantsM, 0, -1.4, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -3.0; hip.add(knee);
      box(2.6, 3.2, 2.6, skin2, 0, -1.6, 0, knee); box(2.9, .8, 3.4, skin2, 0, -3.0, .3, knee);
      lump(knee, .7, sx * .9, -1.0, 1.1, moss2);
      legs.push({ hip, knee, sx });
    }
    const torso = new THREE.Group(); torso.position.y = 6.2; body.add(torso);
    const t = rb(7.2, 6.0, 4.2, .5, skin); t.position.y = 3.0; torso.add(t);
    box(7.4, 1.0, 4.4, pantsM, 0, .4, 0, torso);
    for (const [x, y, z, r] of [[-2, 4.2, 2.1, 1.0], [1.6, 2.4, 2.1, .9], [2.4, 4.6, 2.0, .8], [-.6, 1.8, 2.1, .7], [-2.8, 2.2, 1.9, .6], [.4, 5.2, 1.8, .7], [0, 3.5, -2.1, 1.2], [-2.3, 4.6, -2.0, .9], [2.3, 2, -2, .9]]) lump(torso, r, x, y, z, r > .85 ? moss : moss2);
    const neck = new THREE.Group(); neck.position.set(0, 6.0, .6); torso.add(neck);
    const head = rb(3.6, 3.2, 3.3, .45, skin); head.position.y = 1.5; neck.add(head);
    for (const [x, y, z, r] of [[0, 3.2, 0, 1.6], [-1.2, 3.0, .6, 1.0], [1.3, 3.0, .3, 1.0], [.2, 3.0, -1.0, 1.2], [-1.5, 2.6, -.8, .8], [1.6, 2.4, -.8, .8]]) lump(neck, r, x, y, z, moss);
    box(3.0, .45, .5, skin2, 0, 2.2, 1.65, neck);
    const nose = rb(.9, 1.0, .9, .25, skin2); nose.position.set(0, 1.25, 1.85); neck.add(nose);
    box(1.6, .2, .2, M('#2c3a22'), 0, .5, 1.68, neck);
    const eyeMats = [];
    for (const sx of [-1, 1]) {
      const em = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4fbff', emissiveIntensity: 1.6, roughness: .3 });
      const e = mesh(new THREE.CylinderGeometry(.55, .55, .2, 20), em, false, false); e.rotation.x = Math.PI / 2; e.position.set(sx * .85, 1.7, 1.7); neck.add(e); eyeMats.push(em);
      const ring = mesh(new THREE.TorusGeometry(.62, .12, 8, 24), em, false, false); ring.position.set(sx * .85, 1.7, 1.72); neck.add(ring);
    }
    const eyeL = new THREE.PointLight('#e8fff0', 4, 9, 1.5); eyeL.position.set(0, 1.7, 3.0); neck.add(eyeL);
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 4.4, 5.0, 0); torso.add(sh);
      box(2.4, 4.2, 2.4, skin, 0, -1.9, 0, sh); lump(sh, 1.3, 0, .3, 0, moss); lump(sh, .7, sx * .6, -1.6, .9, moss2);
      const el = new THREE.Group(); el.position.y = -4.0; sh.add(el);
      box(2.2, 3.8, 2.2, skin2, 0, -1.9, 0, el); lump(el, .6, 0, -1.2, 1.0, moss2);
      const hand = rb(2.8, 2.0, 2.8, .35, skin); hand.position.y = -4.4; el.add(hand);
      arms.push({ sh, el, sx });
    }
    // pose: [shL.x, shL.z, elL.x, shR.x, shR.z, elR.x, torso.x, neck.x, neck.z]  (L = sx -1, R = sx +1)
    const P = {
      idle: [-.1, -.15, -.2, -.1, .15, -.2, 0, 0, 0],
      lean: [-.5, -.25, -.4, -.5, .25, -.4, .45, .25, 0],
      grab: [-1.3, -.1, -.5, -1.3, .1, -.5, .35, .25, 0],
      point: [-.1, -.15, -.2, -1.5, .05, -.1, .1, .05, 0],
      scratch: [-.1, -.15, -.2, -2.7, .55, -1.9, .05, .1, -.15],
      count: [-1.1, .25, -1.0, -1.0, -.25, -.9, .2, .35, 0],
      facepalm: [-2.0, .5, -2.1, -2.0, -.5, -2.1, .4, .55, 0],
      lift: [-.2, -.2, -.2, -2.9, -.1, -.2, -.05, -.2, 0],
    };
    const poseAt = (tt, an) => {
      let cur = P.idle, prev = P.idle, t0 = -99;
      for (const a of an) if (P[a.n] && tt >= a.t0) { prev = cur; cur = P[a.n]; t0 = a.t0; }
      const u = io(clamp01((tt - t0) / .5)); return cur.map((v, i) => prev[i] + (v - prev[i]) * u);
    };
    const angryC = new THREE.Color('#ff7a1a'), calmC = new THREE.Color('#f4fbff');
    return { obj: g, update(tt, an = []) {
      const p = poseAt(tt, an);
      let up = 1, sit = 0, angry = 0, walk = 0, H = 12;
      for (const a of an) {
        const u = clamp01((tt - a.t0) / (a.dur || .8));
        if (a.n === 'rise') { H = a.p?.h ?? 12; up = tt >= a.t0 ? io(u) : 0; }
        if (a.n === 'sink' && tt >= a.t0) { H = a.p?.h ?? 12; up = 1 - io(u); }
        if (a.n === 'sit' && tt >= a.t0) sit = io(u);
        if (a.n === 'stand' && tt >= a.t0) sit = 1 - io(u);
        if (a.n === 'angry' && tt >= a.t0) angry = 1;
        if (a.n === 'calm' && tt >= a.t0) angry = 0;
        if (a.n === 'walk' && tt >= a.t0 && tt < a.t0 + (a.dur || 1)) walk = 1;
      }
      inner.position.y = -(1 - up) * H;
      const drop = an.find(a => a.n === 'sit')?.p?.drop ?? 5.5;
      const sw = walk ? Math.sin(tt * 5) * .5 : 0;
      for (const L of legs) { L.hip.rotation.x = -sit * 1.5 + sw * L.sx; L.knee.rotation.x = sit * 1.4 + Math.max(0, -sw * L.sx) * .6; }
      body.position.y = -sit * drop + (walk ? Math.abs(Math.sin(tt * 5)) * .3 : 0);
      const br = Math.sin(tt * 1.4) * .03;
      torso.rotation.x = p[6] + br; torso.rotation.z = walk ? Math.sin(tt * 5) * .04 : 0;
      neck.rotation.x = p[7] + Math.sin(tt * .9) * .04; neck.rotation.z = p[8] + Math.sin(tt * .7) * .03;
      const scr = an.some(a => a.n === 'scratch' && tt >= a.t0) ? Math.sin(tt * 9) * .15 : 0;
      const cnt = an.some(a => a.n === 'count' && tt >= a.t0) ? Math.sin(tt * 6) * .12 : 0;
      for (const A of arms) {
        const k = A.sx < 0 ? 0 : 3;
        A.sh.rotation.x = p[k] + br + (A.sx > 0 ? cnt : 0) - (walk ? sw * A.sx * .4 : 0); A.sh.rotation.z = p[k + 1] + (A.sx > 0 ? scr : 0); A.el.rotation.x = p[k + 2];
      }
      const c = angry ? angryC : calmC; for (const m of eyeMats) { m.color.copy(c); m.emissive.copy(c); }
      eyeL.color.copy(c);
    } };
  },

  sticks29(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed || 9); const n = o.n ?? 8, R = o.r ?? 6; const items = [];
    const wood = M('#7a5230', { roughness: 1 });
    for (let i = 0; i < n; i++) { const s = cyl(.16, .18, 2.2 + r() * 1.8, wood, (r() - .5) * 2 * R, 0, (r() - .5) * R * .6, g, 6); s.rotation.z = Math.PI / 2; s.rotation.y = r() * Math.PI; items.push([s, r() * 6]); }
    return { obj: g, update(tt) { for (const [s, ph] of items) s.position.y = Math.sin(tt * 1.5 + ph) * .06; } };
  },

  missing29(o = {}) {
    const g = new THREE.Group();
    cyl(.15, .18, 6.5, M('#2b2d31', { metalness: .4 }), 0, 3.25, 0, g, 8);
    const p = textPlane(2.6, 3.4, (c, w, h) => {
      c.fillStyle = '#f7f3e6'; c.fillRect(0, 0, w, h);
      fitText(c, ['GUMSHUDA'], w, h * .2, { color: '#111', font: DEVA, maxSize: 80 });
      const px = w * .3, py = h * .22, pw = w * .4, ph = h * .36;
      c.fillStyle = '#dfe6ee'; c.fillRect(px, py, pw, ph);
      c.fillStyle = '#c58c5c'; c.fillRect(px + pw * .25, py + ph * .22, pw * .5, ph * .42);
      c.fillStyle = '#1f3f8a'; c.fillRect(px + pw * .2, py + ph * .1, pw * .6, ph * .16); c.fillRect(px + pw * .2, py + ph * .24, pw * .7, ph * .05);
      c.fillStyle = '#111'; c.fillRect(px + pw * .36, py + ph * .38, pw * .07, ph * .07); c.fillRect(px + pw * .58, py + ph * .38, pw * .07, ph * .07);
      c.fillStyle = '#2a5ab8'; c.fillRect(px + pw * .12, py + ph * .66, pw * .76, ph * .34);
      c.save(); c.translate(0, h * .6); fitText(c, [o.name || 'DAKIYA CHACHA'], w, h * .18, { color: '#111', font: DEVA, maxSize: 70 }); c.restore();
      c.save(); c.translate(0, h * .78); fitText(c, [o.since || 'SINCE 2004'], w, h * .2, { color: '#c40018', font: DEVA, maxSize: 80 }); c.restore();
    }, { px: 360 });
    p.position.set(0, 4.3, .2); g.add(p);
    return { obj: g };
  },

  rulestone(o = {}) {
    const g = new THREE.Group();
    const st = new THREE.MeshStandardMaterial({ map: stoneTexture(11, '#9aa0a8', [1, 1]), roughness: .95 });
    const slab = rb(4.4, 5.6, 1.0, .2, st); slab.position.y = 2.8; g.add(slab);
    box(5.2, .6, 1.6, st, 0, .3, 0, g);
    const tp = textPlane(3.9, 5.0, (c, w, h) => {
      c.fillStyle = '#8d939c'; c.fillRect(0, 0, w, h);
      const L = o.lines || ['NIYAM', 'SAHI JAWAAB DO', 'TOH TUM POOCHHO', 'WOH HAARA', 'TOH SAB AAZAAD'];
      L.forEach((s, i) => { c.save(); c.translate(0, i * h / L.length); fitText(c, [s], w, h / L.length, { color: i ? '#24272c' : '#7a0c12', font: DEVA, maxSize: i ? 70 : 96 }); c.restore(); });
    }, { px: 360 });
    tp.position.set(0, 2.85, .52); g.add(tp);
    return { obj: g };
  },
});
