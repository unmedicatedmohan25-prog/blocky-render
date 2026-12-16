// Ep 66 "chaand ki safai" props + sets (the whole mohalla climbs a ladder and scrubs the moon every night; goopie.yt DgaKuw0NAOt).
// SETS
//  moon66    : moon surface: pale blue-grey dusty ground (speckle texture), rocks, crater rims, big Earth + ringed planet
//              + small planets in a starry sky (use mood glownight). opts.edge (x) = ground ends at x = edge (cliff into
//              space, for the robot). opts.ladder (default true) = top of the town ladder (ladder66) at [-30,0,-60].
//  kitchen66 : closed kitchen: grey-blue moon-brick walls (back z -6, sides x +-12, extended to z +40), teal cabinets,
//              sink (spot sink [0,0,-3.4]), window with red curtains showing the night sky + moon, ceiling y 11.
//              opts.gold = every brick wall + floor is gold.
// PROPS
//  bigmoon66 : huge grey moon (craters) hanging in the town sky. o.r (40). fog-free.
//  ladder66  : tall dark lattice tower with warm lights (the ladder to the moon). o.h (180), o.w (5).
//  helmet66  : glass bubble helmet on the head of cast o.on (follows the head).
//  brush66 / broom66 / tbrush66 (toothbrush, o.color) / sponge66 / brick66h : holdables.
//  press66   : brick press: dust hopper + piston; anims ("press", at, {dur .8}) piston slams, a brick pops out.
//  bricks66  : stack of grey moon bricks. o.n (12), o.gold.
//  stall66   : "CHAAND EENT EXCHANGE" stall, sign "1 EENT = 1 SIKKA", coin pile.
//  truck66   : yellow sweeper truck with 2 spinning round brushes in front. o.s; anims ("drive", at, {to:[dx,dy,dz], dur}),
//              ("crash", at) jolt + tilt.
//  robot66   : little white cleaning robot (dome eyes, brushes). anims ("drive", at, {to, dur}), ("fall", at, {dur}) drops,
//              o.orbit = circles round its position (r o.r 6) while spinning.
//  tinku66   : green frog (frog62 look) with o.helmet bubble, o.soap foam blobs; anims ("hop", at, {to:[dx,dy,dz], dur, arc}).
//  crater66  : crater rim + dust floor. o.r (5). o.clean = shiny clean floor; anims ("clean", at, {dur}), ("dusty", at, {dur}).
//  dust66    : grey dust puffs. o.loop = keeps puffing; anims ("puff", at). o.n, o.r.
//  goldwipe66: gold brick wall panel o.w x o.h that is wiped on from the left: anims ("wipe", at, {dur}); o.full = shown.
//  paw66     : glowing gold frog footprint. o.s; anims pop.
//  junk66    : o.kind 'socks' (heap of socks) | 'ball' (red-white ball).
//  house66   : moon-brick house (grey-blue brick, lit windows, flat roof). o.gold / anims ("gold", at, {dur}). o.s, o.color roof.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .5 });
const GOLD = () => new THREE.MeshStandardMaterial({ color: '#ffcf3a', emissive: '#ffb300', emissiveIntensity: .45, metalness: .6, roughness: .3 });
const an1 = (an, n, t) => { let r = null; for (const a of an) if (a.n === n && t >= a.t0) r = a; return r; };
const prog = (a, t, d = 1) => a ? io(clamp01((t - a.t0) / (a.dur || d))) : 0;
const P = (a, k, d) => a?.p?.[k] ?? a?.[k] ?? d;
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };

// ------------------------------------------------------------------ textures
const TEX = {};
function canvasTex(key, w, h, draw, rep = [1, 1]) {
  const k = key + rep.join('x'); if (TEX[k]) return TEX[k];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 4;
  return (TEX[k] = t);
}
const dustTex = rep => canvasTex('dust', 512, 512, (c, w, h) => {
  c.fillStyle = '#c9cfdc'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const k = rnd(i + 5); c.fillStyle = k < .4 ? '#b7bdcc' : k < .75 ? '#dde2ec' : k < .93 ? '#aab1c2' : '#eef1f6'; const s = 2 + rnd(i + 9) * 6; c.fillRect(rnd(i) * w, rnd(i + 1) * h, s, s); }
}, rep);
const brickTex = (gold, rep) => canvasTex(gold ? 'bgold' : 'bgrey', 512, 512, (c, w, h) => {
  const base = gold ? ['#f7c531', '#ffd84a', '#e9b21e', '#ffe27a'] : ['#8a94ad', '#97a1b9', '#7f89a3', '#a1aac0'];
  c.fillStyle = gold ? '#c48a12' : '#5f6880'; c.fillRect(0, 0, w, h);
  const bh = 32, bw = 64;
  for (let r = 0; r < h / bh; r++) for (let q = -1; q < w / bw + 1; q++) {
    const x = q * bw + (r % 2 ? bw / 2 : 0), y = r * bh; c.fillStyle = base[Math.floor(rnd(r * 31 + q) * 4)]; c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    if (gold) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 4, y + 4, bw - 14, 4); }
  }
}, rep);
const brickM = (gold, rx = 4, ry = 3) => {
  const t = brickTex(gold, [1, 1]).clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
  return gold ? new THREE.MeshStandardMaterial({ color: '#ffffff', map: t, emissive: '#ffb300', emissiveIntensity: .28, metalness: .35, roughness: .35 })
              : new THREE.MeshStandardMaterial({ color: '#ffffff', map: t, roughness: .9 });
};
const nightTex = () => canvasTex('night', 256, 256, (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1540'); gr.addColorStop(1, '#2a4a98'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) { c.fillStyle = '#ffffff'; c.fillRect(rnd(i) * w, rnd(i + 2) * h * .8, 2, 2); }
  c.fillStyle = '#d9dde8'; c.beginPath(); c.arc(w * .68, h * .3, 46, 0, 7); c.fill();
  c.fillStyle = '#b5bccb'; for (const [x, y, r] of [[.62, .25, 9], [.74, .36, 7], [.66, .4, 5]]) { c.beginPath(); c.arc(w * x, h * y, r, 0, 7); c.fill(); }
});
function planetTex(kind) {
  return canvasTex('pl' + kind, 256, 128, (c, w, h) => {
    if (kind === 'earth') { c.fillStyle = '#2d7fe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#4cc23a'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(rnd(i) * w, 20 + rnd(i + 1) * (h - 40), 10 + rnd(i + 2) * 22, 6 + rnd(i + 3) * 14, 0, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 10; i++) c.fillRect(rnd(i + 7) * w, rnd(i + 8) * h, 30, 4); }
    else { const cols = kind === 'sat' ? ['#e8c48a', '#d9a868', '#f2d9a8'] : ['#d95a3a', '#f07a4a', '#c04830']; for (let y = 0; y < h; y += 8) { c.fillStyle = cols[(y / 8) % 3]; c.fillRect(0, y, w, 8); } }
  });
}
function textPlane(W, H, cw, ch, draw) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const p = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tx, roughness: .9, transparent: true }), false);
  let done = null; const upd = () => { const k = fontOK() ? 'f' : 'n'; if (k !== done) { done = k; cx.clearRect(0, 0, cw, ch); draw(cx, cw, ch); tx.needsUpdate = true; } };
  return { p, upd };
}
const sign = (W, H, lines, bg, fg) => textPlane(W, H, 512, Math.round(512 * H / W), (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); fitText(c, lines, w, h, { color: fg, maxSize: 120, font: "'BS Black'" }); });

function planet(kind, r, ring) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: planetTex(kind), emissive: '#ffffff', emissiveMap: planetTex(kind), emissiveIntensity: .55, roughness: .8, fog: false });
  g.add(mesh(new THREE.SphereGeometry(r, 32, 20), m, false, false));
  if (ring) { const rg = mesh(new THREE.RingGeometry(r * 1.35, r * 2.0, 48), new THREE.MeshBasicMaterial({ color: '#e9d2a0', side: THREE.DoubleSide, fog: false, transparent: true, opacity: .85 }), false, false); rg.rotation.x = 1.25; g.add(rg); }
  return g;
}
function craterRim(g, x, z, r, rm) {
  const t = mesh(new THREE.TorusGeometry(r, r * .16, 6, 28), rm, false, true); t.rotation.x = -Math.PI / 2; t.position.set(x, .05, z); t.scale.z = .5; g.add(t);
  const d = mesh(new THREE.CircleGeometry(r * .95, 28), M('#a9b0c2', { roughness: 1 }), false, true); d.rotation.x = -Math.PI / 2; d.position.set(x, .03, z); g.add(d);
}

// ------------------------------------------------------------------ SETS
SETS.moon66 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(661);
  const gm = new THREE.MeshStandardMaterial({ color: '#ffffff', map: (() => { const t = dustTex([1, 1]).clone(); t.needsUpdate = true; t.repeat.set(30, 30); return t; })(), emissive: '#5a6680', emissiveIntensity: .35, roughness: 1 });
  const edge = opts.edge;
  const W = 900; const gp = mesh(new THREE.PlaneGeometry(W, W), gm, false, true); gp.rotation.x = -Math.PI / 2;
  if (edge != null) { gp.geometry = new THREE.PlaneGeometry(edge + 450, W); gp.position.x = (edge - 450) / 2; } g.add(gp);
  if (edge != null) { const cl = box(4, 60, W, M('#9aa2b6', { roughness: 1 }), edge - 2, -30, 0, g); cl.receiveShadow = true; }
  const rm = M('#d6dbe6', { roughness: 1 }), rock = M('#9aa2b6', { roughness: 1 });
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 16 + r() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (edge != null && x > edge - 6) continue;
    if (i % 3 === 0) craterRim(g, x, z, 2 + r() * 7, rm);
    else { const s = sph(.5 + r() * 1.6, rock, x, 0, z, g, 7); s.scale.y = .5; }
  }
  const earth = planet('earth', 26); earth.position.set(-70, 120, -330); g.add(earth);
  const sat = planet('sat', 16, true); sat.position.set(120, 150, -300); g.add(sat);
  const mars = planet('mars', 7); mars.position.set(40, 95, -260); g.add(mars);
  const p2 = planet('earth', 9); p2.position.set(-150, 70, -220); g.add(p2);
  const pl = [earth, sat, mars, p2];
  if (opts.ladder !== false) { const L = PROPS.ladder66({ h: 30, top: true }); L.obj.position.set(-30, -26, -60); g.add(L.obj); }
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } }, update(t) { pl.forEach((p, i) => p.rotation.y = t * .05 * (i + 1)); } };
};

SETS.kitchen66 = function (opts = {}) {
  const g = new THREE.Group(); const gold = !!opts.gold;
  const wallM = (rx, ry) => brickM(gold, rx, ry);
  const fl = mesh(new THREE.PlaneGeometry(26, 60), gold ? GOLD() : M('#d8d2c4', { roughness: .8 }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 14); g.add(fl);
  if (!gold) for (let i = 0; i < 12; i++) for (let j = 0; j < 30; j++) if ((i + j) % 2) { const t = mesh(new THREE.PlaneGeometry(2, 2), M('#c4bcaa', { roughness: .8 }), false, true); t.rotation.x = -Math.PI / 2; t.position.set(-11 + i * 2, .01, -5 + j * 2); g.add(t); }
  const bw = mesh(new THREE.PlaneGeometry(26, 12), wallM(5, 2.4), false, true); bw.position.set(0, 6, -6); g.add(bw);
  for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(48, 12), wallM(9, 2.4), false, true); sw.rotation.y = -s * Math.PI / 2; sw.position.set(s * 12, 6, 18); g.add(sw); }
  const ce = mesh(new THREE.PlaneGeometry(26, 60), M('#eeeae0'), false, false); ce.rotation.x = Math.PI / 2; ce.position.set(0, 11.5, 14); g.add(ce);
  // counter + cabinets (teal), sink
  const cab = M('#69b9c9', { roughness: .6 }), top = M('#f2f2ee', { roughness: .4 });
  box(22, 3.4, 2.6, cab, 0, 1.7, -4.7, g); box(22.4, .35, 2.9, top, 0, 3.55, -4.6, g);
  for (let i = 0; i < 7; i++) { box(2.8, 2.8, .08, M('#7fc9d8'), -9 + i * 3, 1.7, -3.36, g); box(.5, .12, .1, M('#e0e0e0'), -9 + i * 3, 2.7, -3.3, g); }
  box(5, .3, 2.0, M('#b9c2cc', { metalness: .6, roughness: .3 }), 0, 3.62, -4.6, g);
  box(4.4, .1, 1.6, M('#5e6670', { metalness: .4 }), 0, 3.72, -4.6, g);
  const tap = cyl(.12, .12, 1.4, M('#cfd6dd', { metalness: .8, roughness: .2 }), 0, 4.4, -5.6, g, 8); const sp = cyl(.1, .1, 1.0, tap.material, 0, 5.05, -5.15, g, 8); sp.rotation.x = Math.PI / 2;
  // upper cabinets
  for (const x of [-8, 8]) { box(5, 3, 1.6, cab, x, 8.4, -5.2, g); box(.08, 2.6, .05, M('#4f9aaa'), x, 8.4, -4.38, g); }
  // window over the sink
  box(6.4, 4.4, .3, M('#ffffff'), 0, 7.4, -5.9, g);
  const win = mesh(new THREE.PlaneGeometry(5.8, 3.8), new THREE.MeshBasicMaterial({ map: nightTex() }), false, false); win.position.set(0, 7.4, -5.7); g.add(win);
  box(.2, 3.8, .2, M('#ffffff'), 0, 7.4, -5.65, g); box(5.8, .2, .2, M('#ffffff'), 0, 7.4, -5.65, g);
  for (const s of [-1, 1]) box(1.2, 4.8, .2, M('#d8262e', { roughness: .8 }), s * 3.6, 7.4, -5.55, g);
  // little props: plant, jars
  sph(.6, M('#3ab54a'), -6, 4.3, -5, g, 8); cyl(.4, .3, .6, M('#c0392b'), -6, 3.9, -5, g, 8);
  for (let i = 0; i < 3; i++) cyl(.35, .35, .8, M(['#ffd21f', '#ffffff', '#ff7f27'][i]), 5.6 + i * .9, 4.1, -5.1, g, 10);
  const L = new THREE.PointLight('#fff2dc', 30, 40, 1.4); L.position.set(0, 10, 4); g.add(L);
  return { group: g, interior: true, spots: { center: { pos: [0, 0, 2] }, sink: { pos: [0, 0, -2.6] } } };
};

// ------------------------------------------------------------------ PROPS
Object.assign(PROPS, {
  bigmoon66(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 40;
    const m = new THREE.MeshStandardMaterial({ map: dustTex([1, 1]), color: '#e8ebf2', emissive: '#c9cfdc', emissiveIntensity: .55, roughness: 1, fog: false });
    g.add(mesh(new THREE.SphereGeometry(R, 40, 28), m, false, false));
    const cm = new THREE.MeshStandardMaterial({ color: '#aab1c2', emissive: '#8a92a6', emissiveIntensity: .5, fog: false });
    for (let i = 0; i < 18; i++) { const th = rnd(i) * 2.4 - 1.2, ph = rnd(i + 3) * 1.6 - .8; const c = mesh(new THREE.CircleGeometry(R * (.05 + rnd(i + 5) * .1), 20), cm, false, false);
      const v = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)).multiplyScalar(R * 1.002); c.position.copy(v); c.lookAt(v.clone().multiplyScalar(2)); g.add(c); }
    return { obj: g, update(t) { g.rotation.y = .3 + t * .01; } };
  },

  ladder66(o = {}) {
    const g = new THREE.Group(); const H = o.h ?? 180, W = o.w ?? 5; const st = M('#4a3a4a', { roughness: .7, metalness: .3 }), rung = M('#6a5560', { roughness: .7 });
    const lm = EM('#ffd27a', 1.6); const seg = 6; const n = Math.ceil(H / seg);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = box(.35, H, .35, st, sx * W / 2, H / 2, sz * W / 2, g); }
    for (let i = 0; i < n; i++) {
      const y = i * seg;
      for (const sz of [-1, 1]) { const b = box(W, .22, .22, rung, 0, y, sz * W / 2, g); const d = box(Math.hypot(W, seg), .18, .18, st, 0, y + seg / 2, sz * W / 2, g); d.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(seg, W); }
      for (const sx of [-1, 1]) { box(.22, .22, W, rung, sx * W / 2, y, 0, g); }
      if (i % 2 === 0) for (const [sx, sz] of [[-1, 1], [1, 1]]) { const l = sph(.28, lm, sx * W / 2, y + 1, sz * W / 2 + .2, g, 6); l.castShadow = false; }
    }
    if (o.top) { box(W + 4, .4, W + 4, rung, 0, H, 0, g); }
    return { obj: g };
  },

  helmet66(o = {}) {
    const root = new THREE.Group(); root.matrixAutoUpdate = false;
    const gl = new THREE.MeshPhysicalMaterial({ color: '#dff3ff', transparent: true, opacity: .22, roughness: .05, metalness: 0, depthWrite: false });
    const b = mesh(new THREE.SphereGeometry(o.r ?? 1.12, 28, 20), gl, false, false); b.position.y = .55; b.renderOrder = 5; root.add(b);
    const hl = mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 }), false, false); hl.position.set(.5, 1.1, .75); hl.scale.set(1, 1.6, .3); root.add(hl);
    const ring = mesh(new THREE.TorusGeometry(.78, .14, 8, 24), M(o.color || '#e8ecf2', { metalness: .5, roughness: .3 })); ring.rotation.x = Math.PI / 2; ring.position.y = -.42; root.add(ring);
    const inv = new THREE.Matrix4();
    return { obj: root, update(t, an = [], sh) {
      const h = o.on && sh?.actors?.[o.on]?.c?.head;
      if (h) { h.updateMatrixWorld(true); root.parent?.updateMatrixWorld(true); inv.copy(root.parent ? root.parent.matrixWorld : new THREE.Matrix4()).invert(); root.matrix.multiplyMatrices(inv, h.matrixWorld); root.matrixWorldNeedsUpdate = true; }
      root.visible = !!h;
    } };
  },

  brush66() {
    const g = new THREE.Group(); box(.14, 1.1, .14, M('#8a5a34'), 0, 0, 0, g); box(.8, .3, .45, M('#c0392b'), 0, .65, 0, g); box(.75, .3, .4, M('#f2e2b0'), 0, .9, 0, g);
    return { obj: g, hold: { pos: [0, -.15, .35], rot: [1.2, 0, 0] } };
  },
  broom66() {
    const g = new THREE.Group(); box(.14, 3.0, .14, M('#c49a5a'), 0, .6, 0, g);
    const b = mesh(new THREE.ConeGeometry(.6, 1.4, 10), M('#d9b45a', { roughness: 1 })); b.position.y = 2.6; g.add(b); box(.5, .15, .5, M('#c0392b'), 0, 2.0, 0, g);
    return { obj: g, hold: { pos: [0, -.15, .35], rot: [1.2, 0, 0] } };
  },
  tbrush66(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; box(.12 * S, 1.2 * S, .1 * S, M(o.color || '#2b7bf0', { roughness: .4 }), 0, 0, 0, g);
    box(.16 * S, .35 * S, .2 * S, M('#ffffff'), 0, .55 * S, .1 * S, g);
    return { obj: g, hold: { pos: [0, -.15, .35], rot: [1.2, 0, 0] } };
  },
  sponge66() {
    const g = new THREE.Group(); box(.75, .45, .55, M('#ffd21f', { roughness: 1 }), 0, .2, 0, g); box(.75, .14, .55, M('#3ab54a'), 0, -.1, 0, g);
    return { obj: g, hold: { pos: [0, -.2, .35], rot: [0, 0, 0] } };
  },
  brick66h() {
    const g = new THREE.Group(); box(1.0, .5, .5, brickM(false, .4, .3), 0, 0, 0, g);
    return { obj: g, hold: { pos: [0, -.3, .3], rot: [0, 0, 0] } };
  },

  press66(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const R = new THREE.Group(); R.scale.setScalar(S); g.add(R);
    const fr = M('#e8a51e', { roughness: .5, metalness: .3 }), dk = M('#3a3a44');
    box(3.4, .6, 2.6, dk, 0, .3, 0, R); for (const x of [-1.5, 1.5]) box(.35, 4.6, .35, fr, x, 2.6, 0, R); box(3.6, .6, 1.0, fr, 0, 5.0, 0, R);
    const pis = new THREE.Group(); R.add(pis); box(.3, 2, .3, M('#cfd6dd', { metalness: .8 }), 0, 1, 0, pis); box(2.2, .3, 1.4, M('#cfd6dd', { metalness: .8 }), 0, 0, 0, pis);
    const tray = box(2.6, .3, 1.8, M('#5a5a66'), 0, .75, 0, R);
    const dust = sph(.9, M('#c9cfdc', { roughness: 1 }), 0, .9, 0, R, 10); dust.scale.set(1.3, .45, .9);
    const br = box(1.6, .7, 1.0, brickM(false, .5, .4), 0, 1.25, 0, R);
    const hop = mesh(new THREE.CylinderGeometry(1.2, .5, 1.4, 4), M('#8a94ad')); hop.position.set(-2.6, 3.5, 0); R.add(hop);
    const ss = box(1.4, .5, .1, M('#ffffff'), 0, 5.0, .52, R);
    return { obj: g, update(t, an = []) {
      const a = an1(an, 'press', t); let u = a ? clamp01((t - a.t0) / (a.dur || .8)) : 1; let y = 3.6;
      if (a && u < 1) y = u < .35 ? 3.6 - (u / .35) * 2.2 : 1.4 + ((u - .35) / .65) * 2.2;
      pis.position.y = y; const done = a && t >= a.t0 + (a.dur || .8) * .35; br.visible = !!done; dust.visible = !done;
      br.position.y = done ? 1.25 + (u < 1 ? Math.sin(Math.min(1, (u - .35) / .65) * Math.PI) * .9 : 0) : 1.25;
    } };
  },

  bricks66(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 12; const m = brickM(!!o.gold, .5, .4);
    for (let i = 0; i < n; i++) { const L = Math.floor(i / 4), k = i % 4; const b = box(1.6, .7, 1.0, m, (k % 2 - .5) * 1.7 + (L % 2) * .2, .35 + L * .72, (Math.floor(k / 2) - .5) * 1.05, g); b.rotation.y = (rnd(i) - .5) * .1; }
    return { obj: g };
  },

  stall66(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; g.scale.setScalar(S); const wood = M('#8a5a34', { roughness: .8 });
    box(7, 2.4, 2.2, M('#2b7bf0', { roughness: .8 }), 0, 1.2, 0, g); box(7.3, .25, 2.5, wood, 0, 2.5, 0, g);
    for (const sx of [-3.5, 3.5]) for (const sz of [-1.0, 1.0]) box(.25, 5.2, .25, wood, sx, 2.6, sz, g);
    for (let i = 0; i < 8; i++) { const st = box(7.6 / 8, .18, 3.0, M(i % 2 ? '#ffffff' : '#e8202a', { roughness: .8 }), -3.8 + 7.6 / 16 + i * 7.6 / 8, 5.5, .3, g); st.rotation.x = -.18; }
    const sg = sign(6.2, 1.2, ['CHAAND EENT EXCHANGE'], '#ffe14a', '#1b1b1b'); sg.p.position.set(0, 6.6, .9); g.add(sg.p);
    const sg2 = sign(5.4, .8, ['1 EENT = 1 SIKKA'], '#ffffff', '#c0392b'); sg2.p.position.set(0, 1.45, 1.17); g.add(sg2.p);
    for (let i = 0; i < 26; i++) { const c = cyl(.28, .28, .07, GOLD(), -2.2 + (rnd(i) - .5) * 1.2, 2.66 + Math.floor(i / 7) * .08 + rnd(i + 2) * .1, .3 + (rnd(i + 1) - .5) * .9, g, 14); c.rotation.set(rnd(i + 3) * .5, 0, rnd(i + 4) * .5); }
    const m = brickM(false, .5, .4); for (let i = 0; i < 4; i++) box(1.3, .55, .8, m, 1.6 + (i % 2) * .2, 2.9 + i * .56, .2, g);
    return { obj: g, update() { sg.upd(); sg2.upd(); } };
  },

  truck66(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); B.scale.setScalar(o.s ?? 1); g.add(B);
    const y = M(o.color || '#ffc21f', { roughness: .45, metalness: .2 }), dk = M('#2a2a30'), gl = M('#9fd8ff', { roughness: .1 });
    const bd = rb(3.6, 2.4, 6.0, .3, y); bd.position.set(0, 2.2, -.8); B.add(bd);
    const cab = rb(3.4, 2.2, 2.2, .3, y); cab.position.set(0, 3.0, 3.0); B.add(cab); box(3.0, 1.0, .1, gl, 0, 3.4, 4.12, B);
    box(3.7, .3, 6.2, M('#e8202a'), 0, 3.5, -.8, B); const bc = EM('#ff8a00', 1.5); box(.6, .35, .6, bc, 0, 4.2, 3.0, B);
    const wh = []; for (const sx of [-1.75, 1.75]) for (const z of [-2.6, 1.2, 3.0]) { const w = cyl(.75, .75, .5, dk, sx, .75, z, B, 14); w.rotation.z = Math.PI / 2; wh.push(w); }
    const br = []; for (const sx of [-1.1, 1.1]) { const b = new THREE.Group(); b.position.set(sx, .35, 4.6); B.add(b); const d = cyl(.95, .95, .3, M('#3a6fd8'), 0, 0, 0, b, 16); for (let i = 0; i < 12; i++) { const s = box(.06, .5, .06, M('#d9b45a'), Math.cos(i / 12 * 6.28) * .9, -.25, Math.sin(i / 12 * 6.28) * .9, b); s.rotation.z = .3; } br.push(b); }
    const puff = new THREE.Group(); B.add(puff); const pm = new THREE.MeshStandardMaterial({ color: '#c9cfdc', transparent: true, opacity: .6, roughness: 1 });
    for (let i = 0; i < 8; i++) { const p = sph(.6, pm, 0, 0, 0, puff, 8); p.userData.k = i; }
    return { obj: g, update(t, an = []) {
      const a = an1(an, 'drive', t); const to = P(a, 'to', [0, 0, 0]); const u = prog(a, t, 2);
      B.position.set(to[0] * u, to[1] * u, to[2] * u); const mv = a && u < 1;
      br.forEach((b, i) => b.rotation.y = t * 9 * (i ? 1 : -1)); wh.forEach(w => w.rotation.x = mv ? -t * 6 : 0);
      puff.children.forEach(p => { const k = p.userData.k, ph = (t * 1.2 + k / 8) % 1; p.position.set((rnd(k) - .5) * 3, .4 + ph * 2, 4.8 + ph * 1.5); p.scale.setScalar(.4 + ph * 1.2); }); pm.opacity = .55;
      const c = an1(an, 'crash', t); if (c && t < c.t0 + .9) { const k = (t - c.t0) / .9; B.rotation.z = Math.sin(k * Math.PI) * .35; B.rotation.x = Math.sin(k * 20) * .05 * (1 - k); } else B.rotation.set(0, 0, c ? .0 : 0);
    } };
  },

  robot66(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); B.scale.setScalar(o.s ?? 1); g.add(B);
    const wm = M('#f4f6fa', { roughness: .35 }), dk = M('#2a2a30');
    const body = rb(1.8, 1.0, 1.8, .35, wm); body.position.y = .8; B.add(body);
    const dome = mesh(new THREE.SphereGeometry(.7, 16, 12, 0, 6.3, 0, 1.6), M('#7fd3ff', { roughness: .1 })); dome.position.y = 1.3; B.add(dome);
    for (const s of [-1, 1]) { sph(.12, EM('#ffffff', 1), s * .25, 1.65, .55, B, 8); box(.3, .5, 1.6, dk, s * .95, .35, 0, B); }
    const ant = cyl(.04, .04, .7, dk, 0, 2.2, 0, B, 6); sph(.12, EM('#ff3030', 1.5), 0, 2.6, 0, B, 8);
    const bru = cyl(.5, .5, .1, M('#d9b45a'), .7, .15, .8, B, 10);
    return { obj: g, update(t, an = []) {
      bru.rotation.y = t * 10;
      if (o.orbit) { const R = o.r ?? 6, a = t * (o.speed ?? .8); B.position.set(Math.cos(a) * R, Math.sin(a * .7) * 1.2, Math.sin(a) * R * .5); B.rotation.set(t * 1.3, t * 2, t * .7); return; }
      const d = an1(an, 'drive', t); const to = P(d, 'to', [0, 0, 0]); const u = prog(d, t, 2); let x = to[0] * u, y = to[1] * u, z = to[2] * u;
      const f = an1(an, 'fall', t); if (f) { const k = clamp01((t - f.t0) / (f.dur || 1.2)); y -= 40 * k * k; B.rotation.z = -k * 3; x += k * 3; }
      B.position.set(x, y + (d && u < 1 ? Math.abs(Math.sin(t * 14)) * .05 : 0), z);
    } };
  },

  tinku66(o = {}) {
    const g = new THREE.Group(); const F = PROPS.frog62({ s: o.s ?? 1 }); g.add(F.obj); const S = o.s ?? 1;
    if (o.helmet) { const b = mesh(new THREE.SphereGeometry(1.25 * S, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#dff3ff', transparent: true, opacity: .22, roughness: .05, depthWrite: false }), false, false); b.position.y = 1.0 * S; b.renderOrder = 5; F.obj.add(b); }
    if (o.soap) { const sm = M('#ffffff', { roughness: .3 }); for (let i = 0; i < 9; i++) { const s = sph((.18 + rnd(i) * .2) * S, sm, (rnd(i + 1) - .5) * 1.4 * S, (.5 + rnd(i + 2) * 1.0) * S, (rnd(i + 3) - .5) * 1.2 * S, F.obj, 8); s.castShadow = false; } }
    return { obj: g, update(t, an = []) {
      F.update?.(t, []);
      const a = an1(an, 'hop', t); if (!a) { F.obj.position.set(0, F.obj.position.y, 0); return; }
      const to = P(a, 'to', [0, 0, 0]); const u = clamp01((t - a.t0) / (a.dur || .8));
      F.obj.position.set(to[0] * u, to[1] * u + Math.sin(u * Math.PI) * P(a, 'arc', 2.5), to[2] * u); F.obj.rotation.x = u < 1 ? -Math.sin(u * Math.PI) * .5 : 0;
    } };
  },

  crater66(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 5;
    const rim = mesh(new THREE.TorusGeometry(R, R * .18, 8, 32), M('#d6dbe6', { roughness: 1 })); rim.rotation.x = -Math.PI / 2; rim.scale.z = .55; rim.position.y = .1; g.add(rim);
    const dm = new THREE.MeshStandardMaterial({ map: dustTex([1, 1]), color: '#b3b9c8', roughness: 1 });
    const cm = new THREE.MeshStandardMaterial({ color: '#eef3ff', emissive: '#bcd2ff', emissiveIntensity: .5, metalness: .4, roughness: .15 });
    const clean = mesh(new THREE.CircleGeometry(R * .97, 32), cm, false, true); clean.rotation.x = -Math.PI / 2; clean.position.y = .04; g.add(clean);
    const dust = mesh(new THREE.CircleGeometry(R * .97, 32), dm, false, true); dust.rotation.x = -Math.PI / 2; dust.position.y = .06; g.add(dust);
    dm.transparent = true;
    return { obj: g, update(t, an = []) {
      let k = o.clean ? 0 : 1; for (const a of an) if (t >= a.t0) { const u = io(clamp01((t - a.t0) / (a.dur || 1.5))); if (a.n === 'clean') k = 1 - u; if (a.n === 'dusty') k = u; }
      dm.opacity = k; dust.visible = k > .01;
    } };
  },

  dust66(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 10, R = o.r ?? 1.2; const pm = new THREE.MeshStandardMaterial({ color: o.color || '#d4d9e4', transparent: true, opacity: .7, roughness: 1, depthWrite: false });
    const ps = []; for (let i = 0; i < n; i++) { const p = sph(.5, pm.clone(), 0, 0, 0, g, 8); p.castShadow = false; ps.push(p); }
    return { obj: g, update(t, an = []) {
      ps.forEach((p, i) => {
        let ph = -1;
        if (o.loop) ph = (t * (o.rate ?? 1.4) + i / n) % 1;
        else for (const a of an) if (a.n === 'puff' && t >= a.t0 && t < a.t0 + (a.dur || 1.2)) ph = (t - a.t0) / (a.dur || 1.2);
        p.visible = ph >= 0; if (ph < 0) return;
        const ang = rnd(i) * 6.28; p.position.set(Math.cos(ang) * R * (.3 + ph), .3 + ph * (o.up ?? 1.6) + rnd(i + 2) * .4, Math.sin(ang) * R * (.3 + ph)); p.scale.setScalar((.3 + ph * 1.2) * (o.s ?? 1)); p.material.opacity = .7 * (1 - ph);
      });
    } };
  },

  goldwipe66(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 10, H = o.h ?? 6;
    const piv = new THREE.Group(); piv.position.x = -W / 2; g.add(piv);
    const p = mesh(new THREE.PlaneGeometry(W, H), brickM(true, W / 5.2, H / 5), false, false); p.position.x = W / 2; piv.add(p);
    const sh = sph(.5, EM('#ffffff', 2), 0, 0, .2, piv, 8); sh.castShadow = false;
    return { obj: g, update(t, an = []) {
      let k = o.full ? 1 : 0; const a = an1(an, 'wipe', t); if (a) k = clamp01((t - a.t0) / (a.dur || 2));
      piv.scale.x = Math.max(.0001, k); g.visible = k > .001; sh.visible = k > 0 && k < 1; sh.position.set(W * 1.0, Math.sin(t * 14) * H * .3, .2); sh.scale.set(1 / Math.max(.05, k), 1, 1);
    } };
  },

  paw66(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const m = new THREE.MeshStandardMaterial({ color: '#ffd84a', emissive: '#ffb300', emissiveIntensity: 1.1, metalness: .5, roughness: .25 });
    const pad = mesh(new THREE.CircleGeometry(.45 * S, 20), m, false, false); pad.scale.y = .8; g.add(pad);
    for (const [x, y] of [[-.55, .55], [0, .75], [.55, .55]]) { const tt = mesh(new THREE.CircleGeometry(.2 * S, 14), m, false, false); tt.position.set(x * S, y * S, 0); g.add(tt); }
    const glow = new THREE.PointLight('#ffcc55', 6, 5, 1.8); glow.position.z = .8; g.add(glow);
    return { obj: g, update(t, an = []) { let s = 1; const a = an1(an, 'pop', t); if (an.some(x => x.n === 'pop')) s = !a ? .0001 : Math.max(.0001, back(clamp01((t - a.t0) / (a.dur || .45)))); g.scale.setScalar(s); glow.intensity = 4 + Math.sin(t * 6) * 2; } };
  },

  junk66(o = {}) {
    const g = new THREE.Group(); const r = rng(666);
    if (o.kind === 'ball') { const b = sph(.9, M('#e8202a'), 0, .9, 0, g, 16); const w = mesh(new THREE.TorusGeometry(.9, .12, 6, 24), M('#ffffff')); w.position.y = .9; w.rotation.y = .6; g.add(w); return { obj: g, update(t) { g.rotation.y = t * .5; } }; }
    const cols = ['#e8202a', '#ffd21f', '#2b7bf0', '#3ab54a', '#ff7f27', '#b04fd6', '#ffffff', '#ff6fa8'];
    for (let i = 0; i < 60; i++) { const s = new THREE.Group(); const m = M(cols[i % 8], { roughness: .9 }); box(.4, 1.0, .35, m, 0, .5, 0, s); box(.4, .35, .7, m, 0, .17, .2, s); box(.42, .15, .37, M('#ffffff'), 0, .98, 0, s);
      const a = r() * 6.28, d = r() * 3.2; s.position.set(Math.cos(a) * d, Math.max(0, (3.2 - d) * .7) + r() * .4, Math.sin(a) * d); s.rotation.set(r() * 3, r() * 6, r() * 3); g.add(s); }
    return { obj: g };
  },

  house66(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const B = new THREE.Group(); B.scale.setScalar(S); g.add(B);
    const W = o.w ?? 9, H = o.h ?? 8, D = o.d ?? 7;
    const grey = brickM(false, W / 4, H / 4), gold = brickM(true, W / 4, H / 4);
    const body = box(W, H, D, grey, 0, H / 2, 0, B);
    box(W + .6, .6, D + .6, M(o.color || '#4a5a7a'), 0, H + .3, 0, B);
    const wl = EM('#ffd27a', .9); for (const x of [-W / 4, W / 4]) for (const y of [H * .32, H * .7]) { box(1.6, 1.5, .1, M('#ffffff'), x, y, D / 2 + .02, B); box(1.3, 1.2, .12, wl, x, y, D / 2 + .05, B); }
    box(1.8, 2.8, .12, M('#6b3a1e'), 0, 1.4, D / 2 + .04, B);
    return { obj: g, update(t, an = []) { let k = o.gold ? 1 : 0; const a = an1(an, 'gold', t); if (a) k = prog(a, t, 1.5); body.material = k > .5 ? gold : grey; } };
  },
});
