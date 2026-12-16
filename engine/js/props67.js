// Ep 67 "gadde" props + sets (town on 10,000 mattresses with a pea somewhere under; goopie.yt reel DggK9dEtf_S).
// SETS
//  sky67  : open sky far above a green landscape. Ground at y = -H67 - 30 (far below), the PEA (green dome, R 45) under
//           the tower base at the origin, hills, trees, a river. Use with tower67 at [0,0,0]: the town sits at y 0.
//  base67 : ground level (y 0): grass, trees, hills; the PEA dome (R 40, top y 18) with the bottom of the mattress
//           stack on it (x/z -35..35, bottom mattress = my house, mattress #1, door + windows on the +z face, door sill
//           y 18 + wooden steps down to the dome). opts.noPea: no pea, stack sits on the ground (house door at y 0).
// PROPS
//  tower67  : the mattress tower: H67 tall stack of patterned mattresses (top at y 0, 72 x 72), quilted top with a
//             colourful mohalla on it (houses, shops, bunting, lamps; slots at [4,0,-16] (school) and [18,0,-14]
//             (halwai) left empty for ghar67). o.town false: no houses. Wooden deck on the +z face at y -24 (x -12..12,
//             z 36..42) with a ladder up to the top. anims lean {dur, ang (deg, + = left), back} pivot at the base,
//             wobble {dur, amp}.
//  ghar67   : one building. o.kind 'school' | 'halwai' | 'house'; o.color; o.label (sign text). anims slide {dur,
//             to:[dx,dy,dz]}, topple {dur, dir:1|-1} (tips over sideways, sinks off the edge).
//  richtop67: little stack of gold/purple velvet mattresses (14 x 14, 7 high) with a gold railing; stand on y 7.
//  gadda67  : one mattress (o.w 8, o.d 5, o.t 1.4, o.color, o.kind stripe|dots|heart|check). anims pull {dur, d}
//             (slides +x by d), push {dur} (back), lift {dur, ang} (tips up on its -z edge).
//  moze67   : a pair of crumpled socks with wavy green stink lines.
//  steer67  : bus driver's dashboard + big steering wheel + windscreen frame (driver sits at [0,0,1.6] facing -z).
//  kadhai67 : giant black kadhai heaped with green peas + steam. o.s.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, fitText } from './util.js';

export const H67 = 420;
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const an1 = (an, n, t) => { let r = null; for (const a of an) if (a.n === n && t >= a.t0) r = a; return r; };
const prog = (a, t, d = 1) => a ? io(clamp01((t - a.t0) / (a.dur || d))) : 0;
function canvasTex(cw, ch) { const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return { cv, cx, tx }; }
function inst(geo, mat, mats, cols) { const im = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((m, i) => { im.setMatrixAt(i, m); if (cols) im.setColorAt(i, cols[i]); }); im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; return im; }
const MX = (x, y, z, ry = 0, rx = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(sx, sy, sz));

// mattress colours (bright, saturated: never dull)
const MCOL = ['#ff6f9f', '#5bc0ff', '#ffd23f', '#8bd16a', '#b388ff', '#ff9f43', '#4fd1c5', '#ff5e5e', '#f7f7f7', '#6f8cff', '#ffb3d1', '#9be15d'];
function heart(cx, x, y, s) { cx.beginPath(); cx.moveTo(x, y + s * .35); cx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .3); cx.bezierCurveTo(x - s * .5, y + s * .6, x, y + s * .8, x, y + s); cx.bezierCurveTo(x, y + s * .8, x + s * .5, y + s * .6, x + s * .5, y + s * .3); cx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .35); cx.fill(); }
// side texture of a mattress: white base + light-grey pattern (tinted per instance) + white piping
function sideTex(kind, rep = 1) {
  const W = 512, Hh = 32; const { cx, tx } = canvasTex(W, Hh);
  cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, Hh); cx.fillStyle = '#b4b4b4';
  if (kind === 'stripe') for (let x = 0; x < W; x += 22) cx.fillRect(x, 0, 9, Hh);
  if (kind === 'dots') for (let x = 6; x < W; x += 16) for (const y of [9, 22]) { cx.beginPath(); cx.arc(x + (y > 15 ? 8 : 0), y, 3.6, 0, 7); cx.fill(); }
  if (kind === 'heart') for (let x = 4; x < W; x += 20) heart(cx, x + 6, 7, 14);
  if (kind === 'check') for (let x = 0; x < W; x += 16) for (let y = 0; y < Hh; y += 16) if (((x + y) / 16) % 2 === 0) cx.fillRect(x, y, 16, 16);
  if (kind === 'zig') { cx.lineWidth = 4; cx.strokeStyle = '#b4b4b4'; cx.beginPath(); for (let x = 0; x <= W; x += 12) cx.lineTo(x, (x / 12) % 2 ? 8 : 24); cx.stroke(); }
  cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, 3); cx.fillRect(0, Hh - 3, W, 3);
  cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(0, Hh - 1, W, 1);
  tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(rep, 1); return tx;
}
const KINDS = ['stripe', 'dots', 'heart', 'check', 'zig'];
// a stack of mattresses: from y0 up n layers, footprint ~S x S, centred on x/z 0. Returns the top y.
function stack(g, seed, y0, n, S = 70, T = 1.55, opts = {}) {
  const r = rng(seed); const per = KINDS.map(() => ({ m: [], c: [] }));
  for (let i = 0; i < n; i++) {
    const k = (r() * KINDS.length) | 0; const s = 1 + (r() - .5) * .05; const ry = (r() - .5) * .025;
    per[k].m.push(MX((r() - .5) * 1.6, y0 + T * i + T / 2, (r() - .5) * 1.6, ry, 0, s * S, 1.45, (1 + (r() - .5) * .05) * S));
    per[k].c.push(new THREE.Color(MCOL[(r() * MCOL.length) | 0]));
  }
  const geo = new RoundedBoxGeometry(1, 1, 1, 1, .12);
  KINDS.forEach((k, i) => { if (!per[i].m.length) return; const mat = new THREE.MeshStandardMaterial({ map: sideTex(k, 6), roughness: .85 }); g.add(inst(geo, mat, per[i].m, per[i].c)); });
  return y0 + T * n;
}
function quiltTop(W = 72, D = 72) {
  const { cx, tx } = canvasTex(1024, 1024); cx.fillStyle = '#fff3e3'; cx.fillRect(0, 0, 1024, 1024);
  cx.strokeStyle = 'rgba(214,170,140,.55)'; cx.lineWidth = 3;
  for (let i = 0; i <= 1024; i += 64) { cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, 1024); cx.stroke(); cx.beginPath(); cx.moveTo(0, i); cx.lineTo(1024, i); cx.stroke(); }
  cx.fillStyle = '#e99a9a'; for (let x = 64; x < 1024; x += 64) for (let y = 64; y < 1024; y += 64) { cx.beginPath(); cx.arc(x, y, 5, 0, 7); cx.fill(); }
  return new THREE.MeshStandardMaterial({ map: tx, roughness: .9 });
}

// ------------------------------------------------------------------ town builders
const HCOL = ['#ff7a59', '#ffd23f', '#5bc0ff', '#8bd16a', '#ff8fc7', '#b388ff', '#4fd1c5', '#ffb347', '#f2f2f2', '#ff5e5e'];
function awningTex(c) { const { cx, tx } = canvasTex(256, 64); for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#ffffff' : c; cx.fillRect(i * 32, 0, 32, 50); } for (let i = 0; i < 8; i++) { cx.fillStyle = i % 2 ? '#ffffff' : c; cx.beginPath(); cx.arc(i * 32 + 16, 50, 16, 0, Math.PI); cx.fill(); } return tx; }
// house group: front faces +z, sits on y 0
function house(c, w, h, d, kind, r) {
  const g = new THREE.Group(); const wall = M(c, { roughness: .8 });
  box(w, h, d, wall, 0, h / 2, 0, g);
  box(w + .4, .5, d + .4, M('#fff8ea', { roughness: .7 }), 0, h + .25, 0, g);                       // parapet top
  box(w + .4, .5, .4, M('#fff8ea'), 0, h + .8, d / 2, g);
  const glass = new THREE.MeshStandardMaterial({ color: '#2a4f8f', emissive: '#ffc86a', emissiveIntensity: 0, roughness: .2, metalness: .3 }); glass.userData.nightGlow = 1.1;
  const fr = M('#ffffff', { roughness: .6 });
  const floors = Math.max(1, Math.floor((h - 1) / 4.2));
  for (let f = 0; f < floors; f++) for (let i = 0; i < Math.max(1, Math.floor(w / 3.4)); i++) {
    const nx = Math.max(1, Math.floor(w / 3.4)); const x = (i - (nx - 1) / 2) * (w / nx); const y = 2.6 + f * 4.2;
    if (f === 0 && kind !== 'house' && Math.abs(x) < w * .3) continue;
    if (f === 0 && kind === 'house' && i === (nx >> 1)) continue;
    box(1.7, 1.9, .2, fr, x, y, d / 2 + .05, g); box(1.4, 1.6, .2, glass, x, y, d / 2 + .1, g);
  }
  if (kind === 'house') { box(1.8, 3.2, .2, M('#7a4a26'), 0, 1.6, d / 2 + .08, g); box(2.4, .3, 1.2, M('#fff8ea'), 0, 3.5, d / 2 + .5, g); }
  else {
    box(w * .62, 3.0, .2, M('#3a2a20'), 0, 1.6, d / 2 + .06, g);                                    // shop opening
    const aw = mesh(new THREE.PlaneGeometry(w * .8, 1.6), new THREE.MeshStandardMaterial({ map: awningTex(pickC(r)), roughness: .7, side: THREE.DoubleSide }), true, false);
    aw.position.set(0, 3.7, d / 2 + .8); aw.rotation.x = -.6; g.add(aw);
  }
  return g;
}
const pickC = r => HCOL[(r() * HCOL.length) | 0];
function bunting(g, a, b, r, n = 12) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const pts = [];
  for (let i = 0; i <= 20; i++) { const u = i / 20; const p = A.clone().lerp(B, u); p.y -= Math.sin(u * Math.PI) * 1.4; pts.push(p); }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .05, 4), M('#555'), false, false));
  for (let i = 1; i < n; i++) { const u = i / n; const p = A.clone().lerp(B, u); p.y -= Math.sin(u * Math.PI) * 1.4;
    const f = mesh(new THREE.ConeGeometry(.45, 1.0, 3, 1), M(HCOL[i % HCOL.length], { roughness: .7, side: THREE.DoubleSide }), false, false);
    f.position.copy(p); f.position.y -= .55; f.rotation.z = Math.PI; f.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); g.add(f); }
}
function lamp(g, x, z) { cyl(.18, .22, 7, M('#3a3d44', { metalness: .4 }), x, 3.5, z, g, 8); const b = sph(.55, EM('#fff1c2', .9), x, 7.2, z, g, 10); b.castShadow = false; }
function townOn(g, seed) {
  const r = rng(seed);
  const spots = [ // x, z, w, d, h, yaw, kind
    [-27, -15, 9, 9, 10, 0, 'house'], [-17.5, -15, 9, 9, 13, 0, 'shop'], [-8, -15, 9, 9, 9, 0, 'house'],
    [28, -15, 8, 9, 11, 0, 'house'],
    [-24, -28, 11, 9, 16, 0, 'house'], [-10, -28, 11, 9, 19, 0, 'house'], [6, -30, 12, 8, 22, 0, 'house'], [22, -28, 11, 9, 15, 0, 'house'],
    [-29, 1, 9, 8, 9, Math.PI / 2, 'shop'], [-29, 11, 9, 8, 12, Math.PI / 2, 'house'],
    [29, 1, 9, 8, 10, -Math.PI / 2, 'shop'], [29, 11, 9, 8, 13, -Math.PI / 2, 'house'],
    [-26, 25, 8, 7, 7, Math.PI * .75, 'house'], [26, 25, 8, 7, 8, -Math.PI * .75, 'shop'],
  ];
  for (const [x, z, w, d, h, ry, k] of spots) { const hh = house(pickC(r), w, h, d, k, r); hh.position.set(x, 0, z); hh.rotation.y = ry; g.add(hh); }
  for (const [x, z] of [[-14, 4], [14, 4], [-14, 16], [14, 16]]) lamp(g, x, z);
  bunting(g, [-22, 10.5, -10.5], [22, 10.5, -10.5], r, 16);
  // potted plants
  for (let i = 0; i < 10; i++) { const x = (r() - .5) * 50, z = -8 + r() * 4; if (Math.abs(x) < 3) continue; cyl(.6, .45, 1, M('#c0642a'), x, .5, z, g, 10); sph(.9, M('#3fae3a', { roughness: .9 }), x, 1.6, z, g, 10); }
}

// ------------------------------------------------------------------ SETS
function farLand(g, r, G, opts = {}) {
  const gr = mesh(new THREE.CircleGeometry(2600, 48), M('#62c84a', { roughness: .95 }), false, true); gr.rotation.x = -Math.PI / 2; gr.position.y = G; g.add(gr);
  const hm = M('#4fb83a', { roughness: .95 }), hm2 = M('#76d35a', { roughness: .95 });
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 260 + r() * 900; const h = sph(60 + r() * 120, i % 2 ? hm : hm2, Math.cos(a) * d, G - 30, Math.sin(a) * d, g, 18); h.scale.y = .45; h.castShadow = false; }
  const riv = mesh(new THREE.PlaneGeometry(40, 3000), M('#3fa9f5', { roughness: .15, metalness: .2 }), false, true); riv.rotation.x = -Math.PI / 2; riv.rotation.z = .5; riv.position.set(220, G + .3, 0); g.add(riv);
  const tr = [], lv = []; for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = 90 + r() * 700; const x = Math.cos(a) * d, z = Math.sin(a) * d; const s = 4 + r() * 5; tr.push(MX(x, G + s, z, 0, 0, s * .4, s * 2, s * .4)); lv.push(MX(x, G + s * 2.6, z, r() * 3, 0, s * 2, s * 1.6, s * 2)); }
  g.add(inst(new THREE.BoxGeometry(1, 1, 1), M('#7a4a26'), tr)); g.add(inst(new THREE.BoxGeometry(1, 1, 1), M('#2f9e44', { roughness: .85 }), lv));
}
const PEA = () => new THREE.MeshStandardMaterial({ color: '#5fd43a', roughness: .35, metalness: .05, emissive: '#1d5a10', emissiveIntensity: .25 });
SETS.sky67 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(671); const G = -H67 - 30;
  farLand(g, r, G);
  if (!opts.noPea) { const p = sph(45, PEA(), 0, G - 15, 0, g, 40); p.castShadow = false; }
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 8] } },
    setMood(m) { const sc = g.parent; if (sc?.fog) { sc.fog.near = 300; sc.fog.far = 2400; } } };
};
SETS.base67 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(672);
  const gr = mesh(new THREE.CircleGeometry(1400, 48), M('#62c84a', { roughness: .95 }), false, true); gr.rotation.x = -Math.PI / 2; g.add(gr);
  // grass tufts + flowers around (not under the dome)
  const pts = [], fl = []; for (let i = 0; i < 2600; i++) { const a = r() * Math.PI * 2, d = 36 + Math.sqrt(r()) * 70; const x = Math.cos(a) * d, z = Math.sin(a) * d; pts.push(MX(x, .35, z, r() * 3, 0, 1, .6 + r() * .8, 1)); if (i % 5 === 0) fl.push(MX(x + .5, .5, z, 0)); }
  g.add(inst(new THREE.BoxGeometry(.18, .9, .18), M('#3fae3a', { roughness: .9 }), pts)); g.add(inst(new THREE.BoxGeometry(.36, .36, .36), EM('#ffd21f', .25), fl));
  const hm = M('#4fb83a', { roughness: .95 }); for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2, d = 200 + r() * 200; const h = sph(40 + r() * 40, hm, Math.cos(a) * d, -14, Math.sin(a) * d, g, 18); h.scale.y = .5; h.castShadow = false; }
  for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = 60 + r() * 90; const x = Math.cos(a) * d, z = Math.sin(a) * d; const s = 1 + r() * .6;
    box(.9 * s, 4 * s, .9 * s, M('#7a4a26'), x, 2 * s, z, g); box(4 * s, 3 * s, 4 * s, M('#2f9e44', { roughness: .85 }), x, 5 * s, z, g); box(2.6 * s, 2 * s, 2.6 * s, M('#3cb653', { roughness: .85 }), x, 7.2 * s, z, g); }
  const y0 = opts.noPea ? 0 : 18;
  if (!opts.noPea) { const p = sph(40, PEA(), 0, -22, 0, g, 64); p.castShadow = false; p.receiveShadow = true; }
  // mattress #1 = my house: thick bottom mattress with a door + windows on +z
  const hm1 = new THREE.MeshStandardMaterial({ map: sideTex('stripe', 6), color: '#7fb6ff', roughness: .85 });
  const m1 = mesh(new RoundedBoxGeometry(70, 7, 70, 2, .6), hm1); m1.position.set(0, y0 + 3.5, 0); g.add(m1);
  box(3.2, 5.2, .3, M('#7a4a26'), -8, y0 + 2.7, 35.1, g); sph(.18, M('#ffd23f', { metalness: .6 }), -7, y0 + 2.6, 35.35, g, 8);
  const glass = new THREE.MeshStandardMaterial({ color: '#2a4f8f', emissive: '#ffc86a', emissiveIntensity: 0, roughness: .2 }); glass.userData.nightGlow = 1.2;
  for (const x of [-1, 5]) { box(3.2, 2.6, .2, M('#ffffff'), x, y0 + 3.6, 35.05, g); box(2.8, 2.2, .2, glass, x, y0 + 3.6, 35.12, g); }
  const lampB = sph(.4, EM('#fff1c2', 1), -10.4, y0 + 5.6, 35.4, g, 10); lampB.castShadow = false;
  if (!opts.noPea) for (let i = 0; i < 7; i++) box(4, .5, 1.6, M('#b07a46', { roughness: .85 }), -8, y0 - .25 - i * 2.4, 36.2 + i * 1.6, g);
  const top = stack(g, 673, y0 + 7, opts.noPea ? 60 : 150);
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 44] }, door: { pos: [-8, y0, 37.5] } },
    setMood(m) { glass.emissiveIntensity = /night/.test(m) ? 1.2 : 0; lampB.material.emissiveIntensity = /night/.test(m) ? 2 : .6; const sc = g.parent; if (sc?.fog) { sc.fog.near = 200; sc.fog.far = 1200; } } };
};

// ------------------------------------------------------------------ PROPS
Object.assign(PROPS, {
  tower67(o = {}) {
    const g = new THREE.Group(); const piv = new THREE.Group(); piv.position.y = -H67; g.add(piv); const inner = new THREE.Group(); inner.position.y = H67; piv.add(inner);
    const n = Math.floor((H67 - 2) / 1.55); stack(inner, 674, -H67, n);
    const top = rb(72, 2, 72, .7, [M('#ffb3d1', { roughness: .85 })]); top.material = new THREE.MeshStandardMaterial({ color: '#ffb3d1', roughness: .85 }); top.position.y = -1; inner.add(top);
    const quilt = mesh(new THREE.PlaneGeometry(71, 71), quiltTop(), false, true); quilt.rotation.x = -Math.PI / 2; quilt.position.y = .02; inner.add(quilt);
    if (o.town !== false) townOn(inner, 675);
    if (o.deck !== false) {
      const wood = M('#b07a46', { roughness: .85 }), dk = M('#8a5a30', { roughness: .85 }); const Y = -24;
      box(26, .6, 6.4, wood, 0, Y - .3, 39, inner);
      for (let i = -6; i <= 6; i++) box(.15, .62, 6.4, dk, i * 2, Y - .28, 39, inner);
      for (const x of [-13, 13]) { box(.4, 2.4, 6.4, dk, x, Y + 1.2, 39, inner); }
      box(26, .3, .3, dk, 0, Y + 2.3, 42.1, inner); box(26, .3, .3, dk, 0, Y + 1.2, 42.1, inner);
      for (let i = -6; i <= 6; i++) box(.3, 2.4, .3, dk, i * 2, Y + 1.2, 42.1, inner);
      for (const x of [-11, 11]) { const s = box(.5, 12, .5, dk, x, Y - 6, 39, inner); s.rotation.x = .55; }
      // ladder from the deck up to the top
      for (const x of [15, 17]) box(.3, 26, .3, dk, x, Y + 12.5, 36.3, inner);
      for (let i = 0; i < 24; i++) box(2.2, .2, .2, dk, 16, Y + .8 + i * 1.05, 36.3, inner);
    }
    return { obj: g, update(t, an = []) {
      let z = 0;
      for (const a of an) {
        if (a.n === 'lean' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || 1)); const ang = (a.p.ang ?? 3) * Math.PI / 180; z = a.p.back ? ang * Math.sin(u * Math.PI) : ang * io(u) + z * (1 - io(u)); }
        if (a.n === 'wobble' && t >= a.t0) { const u = (t - a.t0) / (a.dur || 1); if (u < 1) z += (a.p.amp ?? .6) * Math.PI / 180 * Math.sin(u * Math.PI * 6) * (1 - u); }
      }
      piv.rotation.z = z;
    } };
  },

  ghar67(o = {}) {
    const g = new THREE.Group(); const mv = new THREE.Group(); g.add(mv); const r = rng(o.seed ?? 676);
    const kind = o.kind || 'house'; let W = 9, Hh = 10, D = 9, c = o.color || '#ffd23f';
    if (kind === 'school') { W = 18; Hh = 12; D = 12; c = o.color || '#ffc93c'; }
    const h = house(c, W, Hh, D, kind === 'halwai' ? 'shop' : 'house', r); mv.add(h);
    let sign = null;
    if (o.label) {
      const { cv, cx, tx } = canvasTex(512, 128); const sm = mesh(new THREE.PlaneGeometry(W * .8, W * .2), new THREE.MeshStandardMaterial({ map: tx, roughness: .6, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .25 }), false, false);
      sm.position.set(0, kind === 'school' ? Hh - 1.6 : Hh - 1.4, D / 2 + .2); mv.add(sm);
      sign = { cx, tx, drawn: null };
    }
    if (kind === 'school') { const cl = cyl(1.4, 1.4, .3, M('#ffffff'), 0, Hh + 2.2, D / 2 - .5, mv, 24); cl.rotation.x = Math.PI / 2; box(3.6, 3.4, 1, M(c), 0, Hh + 2, D / 2 - 1.2, mv); box(.12, 1.0, .1, M('#111'), 0, Hh + 2.5, D / 2 - .3, mv); box(.8, .12, .1, M('#111'), .3, Hh + 2.2, D / 2 - .3, mv); }
    const drawSign = ok => { const { cx, tx } = sign; cx.fillStyle = kind === 'school' ? '#1f3a8a' : '#c8202a'; cx.fillRect(0, 0, 512, 128); cx.strokeStyle = '#fff'; cx.lineWidth = 8; cx.strokeRect(6, 6, 500, 116); if (ok) FT(cx, [o.label], 470, 100, { color: '#ffffff', maxSize: 90 }); tx.needsUpdate = true; };
    return { obj: g, update(t, an = []) {
      if (sign) { const ok = fontOK(); if (sign.drawn !== ok) { sign.drawn = ok; cx0(); } }
      function cx0() { drawSign(fontOK()); }
      const sl = an1(an, 'slide', t); if (sl) { const k = prog(sl, t, 1); const to = sl.p.to || [6, 0, 0]; mv.position.set(to[0] * k, to[1] * k, to[2] * k); } else mv.position.set(0, 0, 0);
      const wb = an1(an, 'wobble', t); if (wb) { const u = (t - wb.t0) / (wb.dur || 1.5); mv.rotation.z = u < 1 ? Math.sin(u * Math.PI * 5) * (wb.p.amp ?? .05) * (1 - u * .5) : 0; }
      const tp = an1(an, 'topple', t); if (tp) { const u = clamp01((t - tp.t0) / (tp.dur || 1.2)); const k = u * u; mv.rotation.z = -(tp.p.dir ?? 1) * k * 1.5; mv.position.y += -k * k * 14; mv.position.x += (tp.p.dir ?? 1) * k * 6; } else if (!wb) mv.rotation.z = 0;
    } };
  },

  richtop67(o = {}) {
    const g = new THREE.Group(); const cols = ['#ffd23f', '#8e44d6', '#e8b830', '#b04bd6', '#f2c230', '#7a2fb8', '#ffe066'];
    for (let i = 0; i < 7; i++) { const m = rb(14 - i * .15, .95, 14 - i * .15, .3, new THREE.MeshStandardMaterial({ color: cols[i], roughness: .35, metalness: i % 2 ? .1 : .45 })); m.position.y = .5 + i * 1.0; m.rotation.y = (i % 2 - .5) * .04; g.add(m); }
    const gold = M('#f2c230', { metalness: .8, roughness: .25 });
    for (const s of [-1, 1]) { box(13.4, .25, .25, gold, 0, 8.4, s * 6.7, g); box(.25, .25, 13.4, gold, s * 6.7, 8.4, 0, g); }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { box(.2, 1.4, .2, gold, -6.7 + i * 1.91, 7.7, s * 6.7, g); box(.2, 1.4, .2, gold, s * 6.7, 7.7, -6.7 + i * 1.91, g); }
    for (const [x, z] of [[-6.7, -6.7], [6.7, -6.7], [-6.7, 6.7], [6.7, 6.7]]) sph(.4, gold, x, 8.7, z, g, 10);
    return { obj: g };
  },

  gadda67(o = {}) {
    const g = new THREE.Group(); const mv = new THREE.Group(); g.add(mv); const W = o.w ?? 8, D = o.d ?? 5, T = o.t ?? 1.4;
    const mat = new THREE.MeshStandardMaterial({ map: sideTex(o.kind || 'stripe', 2), color: o.color || '#ff8fc7', roughness: .85 });
    const piv = new THREE.Group(); piv.position.z = -D / 2; mv.add(piv);
    const m = rb(W, T, D, .3, mat); m.position.set(0, T / 2, D / 2); piv.add(m);
    return { obj: g, update(t, an = []) {
      const pu = an1(an, 'pull', t), ps = an1(an, 'push', t); let x = 0;
      if (pu) x = (pu.p.d ?? 4) * prog(pu, t, 1); if (ps && (!pu || ps.t0 > pu.t0)) x = (pu ? (pu.p.d ?? 4) : 0) * (1 - prog(ps, t, 1));
      mv.position.x = x;
      const li = an1(an, 'lift', t); piv.rotation.x = li ? -(li.p.ang ?? 70) * Math.PI / 180 * prog(li, t, 1) : 0;
    } };
  },

  moze67(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const sm = M('#f4f1e8', { roughness: .9 }), band = M('#e8352e', { roughness: .8 }), dirt = M('#a08a6a', { roughness: 1 });
    for (const [x, ry] of [[-.7, .4], [.8, -.5]]) { const s = new THREE.Group(); s.position.set(x * S, 0, 0); s.rotation.y = ry; g.add(s);
      box(.7 * S, .35 * S, 1.8 * S, sm, 0, .18 * S, 0, s); box(.72 * S, .36 * S, .3 * S, band, 0, .18 * S, -.75 * S, s); box(.75 * S, .36 * S, .5 * S, dirt, 0, .18 * S, .75 * S, s); box(.7 * S, .35 * S, .9 * S, sm, .35 * S, .18 * S, .9 * S, s).rotation.y = 1.2; }
    const lines = []; const lm = new THREE.MeshBasicMaterial({ color: '#7fdc3a', transparent: true, opacity: .85 });
    for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j <= 12; j++) pts.push(new THREE.Vector3(Math.sin(j * .9 + i) * .25 * S, j * .22 * S, 0)); const L = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .07 * S, 5), lm, false, false); L.position.set((i - 1) * .7 * S, .4 * S, 0); g.add(L); lines.push(L); }
    return { obj: g, update(t) { lines.forEach((L, i) => { L.position.y = .4 * S + ((t * .8 + i * .33) % 1) * .6 * S; L.rotation.y = t * 1.5 + i; }); lm.opacity = .85; } };
  },

  steer67(o = {}) {
    const g = new THREE.Group(); const dash = M('#2a2d36', { roughness: .6 }), red = M('#e8352e', { roughness: .4 });
    box(7, 2.2, 1.6, dash, 0, 3.0, -1.6, g); box(7.4, .3, 2.0, M('#1a1c22'), 0, 4.1, -1.6, g);
    const wh = new THREE.Group(); wh.position.set(0, 4.3, -.4); wh.rotation.x = -.9; g.add(wh);
    const ring = mesh(new THREE.TorusGeometry(1.2, .14, 8, 28), M('#141414', { roughness: .5 })); wh.add(ring);
    for (let i = 0; i < 3; i++) { const s = box(2.3, .14, .14, M('#141414'), 0, 0, 0, wh); s.rotation.z = i * Math.PI / 3 + .3; }
    const col = cyl(.15, .15, 1.6, M('#141414'), 0, 3.6, -1.0, g, 8); col.rotation.x = .7;
    // windscreen frame + red bus body around
    for (const x of [-3.6, 3.6]) box(.4, 6.5, .4, red, x, 6.3, -2.3, g);
    box(7.6, .5, .4, red, 0, 9.4, -2.3, g); box(7.6, 1.4, .4, red, 0, 1.6, -2.3, g);
    const gl = mesh(new THREE.PlaneGeometry(7, 5.4), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: .18, roughness: .05 }), false, false); gl.position.set(0, 6.4, -2.35); g.add(gl);
    return { obj: g, update(t) { wh.rotation.z = Math.sin(t * .7) * .25; } };
  },

  kadhai67(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const blk = M('#24242a', { roughness: .5, metalness: .4 });
    const bowl = mesh(new THREE.SphereGeometry(5 * S, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#24242a', roughness: .5, metalness: .4, side: THREE.DoubleSide })); bowl.position.y = 5 * S; g.add(bowl);
    for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.9 * S, .2 * S, 8, 16, Math.PI), blk); h.position.set(s * 5.2 * S, 5 * S, 0); h.rotation.set(Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2); g.add(h); }
    const curry = mesh(new THREE.CircleGeometry(4.7 * S, 36), M('#e0a030', { roughness: .6 }), false, true); curry.rotation.x = -Math.PI / 2; curry.position.y = 4.6 * S; g.add(curry);
    const r = rng(677); const pm = []; for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 4.3 * S; pm.push(MX(Math.cos(a) * d, 4.75 * S + r() * .9 * S * (1 - d / (4.6 * S)), Math.sin(a) * d, 0, 0, .55 * S, .55 * S, .55 * S)); }
    g.add(inst(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: '#5fd43a', roughness: .35, emissive: '#1d5a10', emissiveIntensity: .2 }), pm));
    const puffs = []; const pmM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35, depthWrite: false });
    for (let i = 0; i < 6; i++) { const p = sph(1 * S, pmM, (r() - .5) * 4 * S, 6 * S, (r() - .5) * 4 * S, g, 10); p.castShadow = false; puffs.push(p); }
    // brick chulha
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(2 * S, 2.6 * S, 1.2 * S, M('#b5532f', { roughness: .9 }), Math.cos(a) * 4 * S, 1.3 * S, Math.sin(a) * 4 * S, g).rotation.y = -a; }
    const fire = sph(2 * S, EM('#ff7a1a', 1.4), 0, 1.4 * S, 0, g, 12); fire.castShadow = false;
    return { obj: g, update(t) { puffs.forEach((p, i) => { const u = (t * .35 + i / 6) % 1; p.position.y = (6 + u * 6) * S; p.scale.setScalar(.6 + u * 1.6); }); pmM.opacity = .3; fire.scale.y = 1 + Math.sin(t * 9) * .12; } };
  },
});
