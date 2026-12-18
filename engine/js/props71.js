// Ep 71 "PM mummy" props + sets (2026-12-18).
// SETS
//  lalqila71 : blocky Red Fort (Lahori-gate style). Red sandstone wall (top/rampart walkway y 12, front face z -2, back z -10),
//              crenellations, central gate block x -15..15 rising to y 22 (face z -9) with arched gallery + 7 white chhatris,
//              two octagonal towers at x +-17 up to y 28 with chhatri tops, big pointed gate arch below the rampart,
//              national flag on a mast behind the gate, lawn + road in front. Stand people ON the rampart at y 12, z -3.5..-8.
//              Spots: rampart [0,12,-4.5], lawn [0,0,10].
//  desert71  : Rajasthan desert: sand, dunes, big sun, khejri trees, mud hut, a camel. Spot center [0,0,0].
//  bhavan71  : President's hall (interior): cream walls, columns, red carpet, chandelier, big red-gold chair at [0,0,-7] facing +z,
//              desk in front of it at [0,0,-3.6] (top y 2.7). Room x -12..12, z -11..14, ceiling 11.
//  ledwall71 : (prop) the debate71 LED wall 'BADI BAHAS' + LIVE; put it at [0,6.4,-9.7].
//  debate71  : TV debate studio (interior): dark floor, LED wall backdrop at z -9 ("BADI BAHAS" + LIVE), two podiums
//              (left x -4.5 "PM MUMMY" saffron, right x 4.5 "VIPAKSH" blue) at z -1, people stand behind at z -2.4 facing +z.
// PROPS
//  podium71  : lectern with a front plate o.text (default 'PM MUMMY'), glass shield panels (o.glass). Top y 3.0.
//  tower71   : mobile tower (lattice mast, antenna panels, red beacon, glowing wifi arcs). o.h height (18). anim off (lights + arcs off at t0).
//  stall71   : sabzi stall: cart, crates of tomatoes / onions / gobhi / mirchi, awning, price board 'PYAAZ 5'.
//  petrol71  : petrol price board on a pole: 'PETROL' + digits; o.from (105) -> anim drop {to:20} rolls the price down over dur.
//  dabba71   : big steel dabba with 'RBI' painted label, notes inside; anim open (lid lifts off). o.s
//  rotistack71: plate with a stack of rotis; anim grow {to:N} adds rotis over dur (starts at o.n, default 1). Holdable.
//  stamp71   : rubber stamp, holdable.
//  order71   : paper on a desk 'KAANOON: WIFI BAND 10 PM' (flat, readable from above); anim radd -> red 'RADD' stamp pops at t0.
//  tempsign71: '45°C' sign board on a post.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, fitText, canvasTex } from './util.js';

const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
const clamp01 = x => Math.min(1, Math.max(0, x));
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
// a text board whose canvas is redrawn once the series font has loaded (draw(c, w, h))
function board(w, h, draw, { px = 256, glow = 0, both = false } = {}) {
  const cw = Math.round(px * w / h), ch = px; const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: .7, emissive: glow ? '#ffffff' : '#000000', emissiveMap: glow ? tx : null, emissiveIntensity: glow, side: both ? THREE.DoubleSide : THREE.FrontSide });
  const m = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); let drawn = '';
  const refresh = (key = '') => { const k = (fontOK() ? 'f' : 'n') + key; if (k === drawn) return; c.clearRect(0, 0, cw, ch); draw(c, cw, ch); tx.needsUpdate = true; drawn = k; };
  refresh(); return { m, refresh, c, cw, ch };
}
const FT = (c, lines, w, h, o = {}) => fitText(c, lines, w, h, { font: "'BS Black'", ...o });
function chhatri(g, x, y, z, s, red, white) {
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) box(.28 * s, 1.6 * s, .28 * s, red, x + dx * .8 * s, y + .8 * s, z + dz * .8 * s, g);
  box(2.3 * s, .3 * s, 2.3 * s, red, x, y + 1.75 * s, z, g);
  const d = sph(1.05 * s, white, x, y + 1.9 * s, z, g, 16); d.scale.y = 1.15;
  cyl(.06 * s, .06 * s, .9 * s, M('#d4a531', { metalness: .6, roughness: .3 }), x, y + 3.3 * s, z, g, 6);
}
function flagTex() {
  return canvasTex(300, 200, (c, w, h) => {
    c.fillStyle = '#ff9933'; c.fillRect(0, 0, w, h / 3); c.fillStyle = '#ffffff'; c.fillRect(0, h / 3, w, h / 3); c.fillStyle = '#138808'; c.fillRect(0, 2 * h / 3, w, h / 3);
    const cx = w / 2, cy = h / 2, r = h / 6 * .92; c.strokeStyle = '#000080'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.lineWidth = 1.4; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke(); }
    c.fillStyle = '#000080'; c.beginPath(); c.arc(cx, cy, 3, 0, 7); c.fill();
  });
}

// ------------------------------------------------------------------------------------------------ Red Fort
SETS.lalqila71 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(711);
  const red = M('#b8452c', { roughness: .9 }), red2 = M('#9e3a24', { roughness: .9 }), redL = M('#c95a3c', { roughness: .9 });
  const white = M('#f4f1ea', { roughness: .6 }), dark = M('#3a1c14', { roughness: 1 });
  // ground: lawn + road + forecourt
  const gr = mesh(new THREE.PlaneGeometry(600, 400), M('#5cbf43', { roughness: .95 }), false, true); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0, 80); g.add(gr);
  box(600, .1, 8, M('#d9c9a6', { roughness: .95 }), 0, .05, 2, g);                    // stone apron at the wall foot
  box(600, .1, 10, M('#7d828c', { roughness: .95 }), 0, .06, 40, g);                  // road far behind the crowd
  // the long wall
  const H = 12, X = 110;
  box(2 * X, H, 8, red, 0, H / 2, -6, g);
  box(2 * X, .6, 8.4, redL, 0, H * .62, -6.1, g);                                     // string course
  box(2 * X, .3, 8, red2, 0, H + .15, -6, g);
  for (let x = -X + 1; x < X; x += 2.2) { if ((Math.abs(x) < 19.5 && Math.abs(x) > 15.5) || Math.abs(x) < 3.6) continue; box(1.3, 1.5, .8, red, x, H + 1, -2.4, g); }
  box(7.2, .9, .4, white, 0, H + .45, -2.3, g); for (let i = -3; i <= 3; i++) box(.25, .9, .25, white, i * 1.1, H + .45, -2.1, g);   // marble balcony rail   // merlons on the front edge
  for (let x = -X + 1; x < X; x += 2.2) box(1.3, 1.2, .6, red, x, H + .9, -9.7, g);
  // arch slits in the wall face
  for (let x = -X + 6; x < X; x += 9) if (Math.abs(x) > 22) box(1.2, 2.6, .1, dark, x, 7.5, -1.94, g);
  // gate arch (pointed) below the rampart
  const archShape = new THREE.Shape(); archShape.moveTo(-3.2, 0); archShape.lineTo(-3.2, 6); archShape.quadraticCurveTo(-3.0, 8.6, 0, 9.6); archShape.quadraticCurveTo(3.0, 8.6, 3.2, 6); archShape.lineTo(3.2, 0); archShape.lineTo(-3.2, 0);
  const am = mesh(new THREE.ShapeGeometry(archShape), dark, false, false); am.position.set(0, 0, -1.93); g.add(am);
  const frame = new THREE.Shape(); frame.moveTo(-4.4, 0); frame.lineTo(-4.4, 6.3); frame.quadraticCurveTo(-4.1, 9.9, 0, 11.0); frame.quadraticCurveTo(4.1, 9.9, 4.4, 6.3); frame.lineTo(4.4, 0); frame.lineTo(-4.4, 0); frame.holes.push(archShape);
  const fm = mesh(new THREE.ShapeGeometry(frame), redL, false, false); fm.position.set(0, 0, -1.95); g.add(fm);
  // central raised gate block (behind the rampart walkway) with arched gallery + chhatri row
  box(30, 10, 8, red, 0, H + 5, -13, g);
  box(30.6, .5, 8.6, redL, 0, H + 10.2, -13, g);
  for (let i = -5; i <= 5; i++) { box(1.6, 3.6, .1, dark, i * 2.5, H + 4.6, -8.94, g); const t = sph(.8, dark, i * 2.5, H + 6.4, -8.95, g, 10); t.scale.z = .08; }
  box(30, .4, .5, white, 0, H + 2.6, -8.8, g);                                       // marble balcony line
  for (let i = -3; i <= 3; i++) chhatri(g, i * 4.0, H + 10.4, -10.5, .82, red, white);
  // octagonal towers either side of the gate
  for (const s of [-1, 1]) {
    const tx = s * 17.5; const t = cyl(3.6, 4.0, 26, red, tx, 13, -5.2, g, 8); t.rotation.y = Math.PI / 8;
    for (const y of [8, 15.5, 22]) { const b = cyl(4.15, 4.15, .5, redL, tx, y, -5.2, g, 8); b.rotation.y = Math.PI / 8; }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8; box(.9, .9, .9, red, tx + Math.cos(a) * 3.6, 26.6, -5.2 + Math.sin(a) * 3.6, g); }
    chhatri(g, tx, 26, -5.2, 1.4, red, white);
  }
  // flag mast behind the gate block
  cyl(.18, .22, 18, M('#e6e6e6', { metalness: .4, roughness: .4 }), 0, H + 10 + 9, -15, g, 10);
  const fl = mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: .8 }), false, false); fl.position.set(3.1, H + 10 + 15.6, -15); g.add(fl);
  // forecourt trees
  for (let i = 0; i < 18; i++) { const x = (r() < .5 ? -1 : 1) * (26 + r() * 70), z = 6 + r() * 30; box(.8, 3.4, .8, M('#7a4a26'), x, 1.7, z, g); box(3.6, 3, 3.6, M(r() < .5 ? '#2f9e44' : '#3cb653', { roughness: .85 }), x, 4.6, z, g); }
  return { group: g, interior: false, spots: { rampart: { pos: [0, H, -4.5] }, lawn: { pos: [0, 0, 10] }, center: { pos: [0, 0, 10] } } };
};

// ------------------------------------------------------------------------------------------------ desert
SETS.desert71 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(712);
  const sand = M('#efc77f', { roughness: .98 }), sand2 = M('#e4b569', { roughness: .98 });
  const gr = mesh(new THREE.CircleGeometry(900, 48), sand, false, true); gr.rotation.x = -Math.PI / 2; g.add(gr);
  for (let i = 0; i < 16; i++) { const a = -Math.PI * .05 - r() * Math.PI * .9, d = 40 + r() * 140; const h = sph(14 + r() * 22, r() < .5 ? sand : sand2, Math.cos(a) * d, -6, Math.sin(a) * d, g, 20); h.scale.set(1.6, .45, 1); h.castShadow = false; }
  // ripples
  for (let i = 0; i < 40; i++) box(3 + r() * 4, .06, .25, sand2, -30 + r() * 60, .03, -20 + r() * 40, g);
  // sun
  const sun = sph(9, EM('#fff1a8', 1.6), 30, 70, -160, g, 24); sun.castShadow = false;
  // khejri trees
  const tree = (x, z, s) => { box(.7 * s, 4 * s, .7 * s, M('#6e4a2a'), x, 2 * s, z, g); const c = M('#7f9e3a', { roughness: .9 }); box(5 * s, 1.6 * s, 4 * s, c, x, 4.6 * s, z, g); box(3 * s, 1.2 * s, 3 * s, c, x + .8 * s, 5.6 * s, z - .4 * s, g); };
  tree(-14, -14, 1.2); tree(18, -26, 1.4); tree(-30, -40, 1.6);
  // mud hut with thatch
  const hut = M('#c98b55', { roughness: .95 }); const ht = cyl(3.2, 3.4, 4.2, hut, 13, 2.1, -12, g, 14); ht.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3, 14), M('#d8b25a', { roughness: 1 })); roof.position.set(13, 5.7, -12); roof.castShadow = true; g.add(roof);
  box(1.4, 2.4, .2, M('#4a2a18'), 13, 1.2, -8.7, g);
  // camel
  const cm = M('#c8955a', { roughness: .9 }); const cx = -12, cz = -6;
  box(5, 2.2, 2, cm, cx, 5, cz, g); const hump = sph(1.3, cm, cx, 6.3, cz, g, 12); hump.scale.set(1.2, .8, 1);
  for (const dx of [-1.9, 1.9]) for (const dz of [-.6, .6]) box(.5, 4, .5, cm, cx + dx, 2, cz + dz, g);
  box(.8, 3, .8, cm, cx + 2.8, 6.4, cz, g); box(2, .9, .9, cm, cx + 3.5, 8, cz, g);
  box(1.6, .3, 2.2, M('#d9262c'), cx, 6.2, cz, g);                                   // saddle cloth
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } } };
};

// ------------------------------------------------------------------------------------------------ President's hall
SETS.bhavan71 = function (opts = {}) {
  const g = new THREE.Group();
  const cream = M('#f1e6cf', { roughness: .85 }), gold = M('#d6a63a', { metalness: .55, roughness: .35 }), floor = M('#e9e2d4', { roughness: .4 });
  const X0 = -12, X1 = 12, Z0 = -11, Z1 = 16, HH = 11;
  box(X1 - X0, .3, Z1 - Z0, floor, 0, -.15, (Z0 + Z1) / 2, g);
  box(X1 - X0, HH, .5, cream, 0, HH / 2, Z0, g); box(.5, HH, Z1 - Z0, cream, X0, HH / 2, (Z0 + Z1) / 2, g); box(.5, HH, Z1 - Z0, cream, X1, HH / 2, (Z0 + Z1) / 2, g);
  box(X1 - X0, .5, Z1 - Z0, M('#efe4cc', { roughness: .9 }), 0, HH, (Z0 + Z1) / 2, g); box(X1 - X0, HH, .5, cream, 0, HH / 2, Z1, g);
  // red carpet
  box(5, .06, Z1 - Z0 - 2, M('#b3122a', { roughness: .9 }), 0, .03, (Z0 + Z1) / 2 + 1, g);
  for (const s of [-1, 1]) box(.25, .07, Z1 - Z0 - 2, gold, s * 2.5, .04, (Z0 + Z1) / 2 + 1, g);
  // columns
  for (const s of [-1, 1]) for (const z of [-7, -1, 5, 11]) { cyl(.7, .7, HH - .6, cream, s * 8.5, (HH - .6) / 2, z, g, 16); box(1.8, .5, 1.8, gold, s * 8.5, HH - .8, z, g); box(1.8, .4, 1.8, gold, s * 8.5, .2, z, g); }
  // back wall: arch niche with gold frame + maroon curtain
  box(9, 9, .2, M('#7c1a2a', { roughness: .9 }), 0, 4.8, Z0 + .35, g);
  for (const s of [-1, 1]) box(.4, 9.4, .3, gold, s * 4.7, 4.8, Z0 + .45, g); box(9.8, .4, .3, gold, 0, 9.5, Z0 + .45, g);
  // big chair
  const ch = new THREE.Group(); const cr = M('#b3122a', { roughness: .8 });
  box(3.4, 1.0, 2.6, gold, 0, 1.4, 0, ch); box(3.0, .4, 2.3, cr, 0, 2.05, .05, ch);
  box(3.4, 4.6, .5, gold, 0, 4.1, -1.1, ch); box(2.8, 3.8, .2, cr, 0, 4.1, -.82, ch);
  const crest = sph(.7, gold, 0, 6.7, -1.1, ch, 12); crest.scale.z = .4;
  for (const s of [-1, 1]) { box(.4, 1.0, 2.4, gold, s * 1.7, 2.6, 0, ch); for (const dz of [-1, 1]) box(.35, .9, .35, gold, s * 1.4, .45, dz * 1, ch); }
  ch.position.set(0, 0, -7); g.add(ch);
  // desk
  box(6, .25, 2.4, M('#6b3a1e', { roughness: .5 }), 0, 2.6, -3.6, g); box(5.6, 2.5, 2.0, M('#5a2f17', { roughness: .6 }), 0, 1.25, -3.6, g);
  box(5.7, .08, .1, gold, 0, 2.2, -2.55, g);
  // chandelier
  const cl = new THREE.Group(); cyl(.06, .06, 2, gold, 0, 1, 0, cl, 6); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, .12, 8, 24), gold); ring.rotation.x = Math.PI / 2; cl.add(ring);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; sph(.22, EM('#fff4d6', 1.4), Math.cos(a) * 1.6, .25, Math.sin(a) * 1.6, cl, 8).castShadow = false; }
  cl.position.set(0, HH - 2.4, 2); g.add(cl);
  const L = new THREE.PointLight('#fff0d0', 30, 30, 1.5); L.position.set(0, HH - 3, 3); g.add(L);
  return { group: g, interior: true, spots: { chair: { pos: [0, 0, -7] }, desk: { pos: [0, 0, -1.6] }, center: { pos: [0, 0, 2] } } };
};

// ------------------------------------------------------------------------------------------------ TV debate studio
SETS.debate71 = function (opts = {}) {
  const g = new THREE.Group();
  box(40, .3, 30, M('#141a2e', { roughness: .35, metalness: .2 }), 0, -.15, 4, g);
  const ringM = EM('#2b6cff', .9); const ring = new THREE.Mesh(new THREE.RingGeometry(7.6, 8, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(0, .02, -1); g.add(ring);
  box(40, 14, .5, M('#0d1224', { roughness: .8 }), 0, 7, -10, g); for (const s of [-1, 1]) box(.5, 14, 30, M('#0d1224', { roughness: .8 }), s * 20, 7, 4, g);
  box(40, .5, 30, M('#0a0e1c'), 0, 14, 4, g);
  for (const s of [-1, 1]) box(.4, 8.6, .3, M('#9aa6c2', { metalness: .6, roughness: .3 }), s * 11.2, 6.4, -9.6, g);
  const L = new THREE.PointLight('#d8e4ff', 26, 34, 1.5); L.position.set(0, 10, 6); g.add(L);
  return { group: g, interior: true, spots: { left: { pos: [-4.5, 0, -2.4] }, right: { pos: [4.5, 0, -2.4] }, center: { pos: [0, 0, 2] } } };
};

// ------------------------------------------------------------------------------------------------ props
Object.assign(PROPS, {
  ledwall71() {   // LED backdrop for debate71: place at [0,6.4,-9.7]
    const g = new THREE.Group();
  const led = board(13, 7.4, (c, w, h) => {
    const gd = c.createLinearGradient(0, 0, w, 0); gd.addColorStop(0, '#ff7a1a'); gd.addColorStop(.5, '#1a1f4a'); gd.addColorStop(1, '#1f5bff'); c.fillStyle = gd; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, h * .3, w, h * .42);
    FT(c, ['BADI BAHAS'], w, h * .42, { color: '#ffffff', maxSize: 200 }); c.save(); c.translate(0, h * .3); FT(c, ['DESH KA SABSE BADA SAWAAL'], w, h * .5, { color: '#ffd21f', maxSize: 80 }); c.restore();
    c.fillStyle = '#e8102a'; c.fillRect(w * .04, h * .78, w * .14, h * .14); c.save(); c.translate(w * .04, h * .78); FT(c, ['LIVE'], w * .14, h * .14, { color: '#fff', maxSize: 60 }); c.restore();
  }, { px: 400, glow: .9 });
    g.add(led.m);
    return { obj: g, update() { led.refresh(); } };
  },
  podium71(o = {}) {
    const g = new THREE.Group(); const wood = M(o.color || '#7a3f1f', { roughness: .55 }), gold = M('#d6a63a', { metalness: .5, roughness: .35 });
    box(2.4, 2.8, 1.2, wood, 0, 1.4, 0, g); const tp = box(2.7, .16, 1.5, wood, 0, 2.9, -.05, g); tp.rotation.x = -.16;
    box(2.5, .12, 1.3, gold, 0, .06, 0, g);
    const pl = board(2.0, .62, (c, w, h) => { c.fillStyle = o.bg || '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = o.stripe || '#ff9933'; c.fillRect(0, 0, w, h * .14); c.fillStyle = '#138808'; c.fillRect(0, h * .86, w, h * .14); FT(c, [o.text || 'PM MUMMY'], w * .94, h * .72, { color: o.ink || '#111', maxSize: 120 }); }, { px: 160 });
    pl.m.position.set(0, 1.95, .61); g.add(pl.m);
    const mic = cyl(.03, .03, .9, M('#222'), 0, 3.3, -.1, g, 6); mic.rotation.x = .5; sph(.09, M('#111'), 0, 3.7, .1, g, 8);
    if (o.glass) { const gm = new THREE.MeshStandardMaterial({ color: '#bfe3ff', transparent: true, opacity: .18, roughness: .05, metalness: .1 }); for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(1.6, 3.4), gm, false, false); p.position.set(s * 1.6, 3.4, .1); p.rotation.y = s * .5; g.add(p); } }
    return { obj: g, update() { pl.refresh(); } };
  },
  tower71(o = {}) {
    const g = new THREE.Group(); const H = o.h ?? 18; const st = M('#b8bec8', { metalness: .6, roughness: .4 });
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = box(.22, H, .22, st, 0, H / 2, 0, g); l.position.x = x * .9; l.position.z = z * .9; l.scale.x = 1; }
    for (let y = 1.5; y < H; y += 2) { for (const s of [-1, 1]) { box(1.9, .1, .1, st, 0, y, s * .9, g); box(.1, .1, 1.9, st, s * .9, y, 0, g); } }
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; box(.6, 2.2, .25, M('#eef0f4'), Math.cos(a) * 1.2, H - 2, Math.sin(a) * 1.2, g).rotation.y = -a; }
    const bm = EM('#ff2a2a', 2.2); const bc = sph(.32, bm, 0, H + .4, 0, g, 10); bc.castShadow = false;
    const arcs = []; const am = new THREE.MeshStandardMaterial({ color: '#4fc3ff', emissive: '#4fc3ff', emissiveIntensity: 1.6, side: THREE.DoubleSide, transparent: true, opacity: .9 });
    for (let i = 1; i <= 3; i++) { const rr = 1.1 + i * 1.0; const m = mesh(new THREE.RingGeometry(rr, rr + .35, 28, 1, Math.PI / 4, Math.PI / 2), am, false, false); m.position.set(0, H + .9, 0); g.add(m); arcs.push(m); }
    return { obj: g, update(t, an = []) {
      const off = an.some(a => a.n === 'off' && t >= a.t0); const blink = 1;   // steady beacon (no flicker rule)
      bc.material.emissiveIntensity = off ? 0 : 2.2 * blink; bc.material.color.set(off ? '#3a1010' : '#ff2a2a'); arcs.forEach(m => { m.visible = !off; });
      if (o.face) arcs.forEach(m => m.lookAt(new THREE.Vector3(o.face[0], H + .9, o.face[1])));
    } };
  },
  stall71(o = {}) {
    const g = new THREE.Group(); const wood = M('#8a5a2e', { roughness: .8 });
    box(6.4, .3, 3.2, wood, 0, 2.2, 0, g); for (const sx of [-2.9, 2.9]) for (const sz of [-1.3, 1.3]) box(.25, 2.2, .25, wood, sx, 1.1, sz, g);
    for (const s of [-1, 1]) { const w = cyl(.9, .9, .25, M('#3a2a1a'), s * 2.2, .9, 1.7, g, 14); w.rotation.x = Math.PI / 2; }
    const veg = [['#e8282b', .34], ['#c86a9a', .32], ['#f4f1e4', .55], ['#2fa84a', .16]];
    veg.forEach(([col, rad], i) => { const cx = -2.25 + i * 1.5; box(1.35, .6, 2.6, M('#c9a06a'), cx, 2.65, 0, g); const R = rng(70 + i); for (let k = 0; k < 14; k++) { const s = sph(rad, M(col, { roughness: .6 }), cx - .45 + R() * .9, 3.05 + R() * .25, -1 + R() * 2, g, 8); if (col === '#2fa84a') s.scale.set(.6, .6, 2.6); } });
    for (const sx of [-3, 3]) box(.18, 3.6, .18, wood, sx, 4.1, -1.4, g);
    const aw = new THREE.Group(); for (let i = 0; i < 8; i++) box(.8, .12, 3.4, M(i % 2 ? '#ffffff' : '#2b8cff'), -2.8 + i * .8, 0, 0, aw); aw.position.set(0, 5.9, -.2); aw.rotation.x = .18; g.add(aw);
    const pb = board(2.2, 1.0, (c, w, h) => { c.fillStyle = '#1d1d1d'; c.fillRect(0, 0, w, h); FT(c, [o.text || 'PYAAZ ₹5'], w * .92, h * .9, { color: '#ffffff', maxSize: 120 }); }, { px: 160 });
    pb.m.position.set(2.0, 3.6, 1.42); pb.m.rotation.x = -.15; g.add(pb.m);
    return { obj: g, update() { pb.refresh(); } };
  },
  petrol71(o = {}) {
    const g = new THREE.Group(); const from = o.from ?? 105;
    box(.5, 9, .5, M('#d0d4da', { metalness: .5, roughness: .4 }), 0, 4.5, 0, g);
    const bd = board(4.4, 4.0, () => { }, { px: 300, glow: .35 });
    bd.m.position.set(0, 9.2, .3); g.add(bd.m); box(4.7, 4.3, .4, M('#1a3e9a'), 0, 9.2, .05, g);
    let cur = from;
    const paint = (v) => { const c = bd.c, w = bd.cw, h = bd.ch; c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff7a1a'; c.fillRect(0, 0, w, h * .3); c.save(); FT(c, ['PETROL'], w, h * .3, { color: '#ffffff', maxSize: 120 }); c.restore();
      c.fillStyle = '#111'; c.fillRect(w * .06, h * .38, w * .88, h * .52); c.save(); c.translate(w * .06, h * .38); FT(c, ['₹' + Math.round(v)], w * .88, h * .52, { color: v <= 25 ? '#3dff6a' : '#ff3a3a', maxSize: 220 }); c.restore(); bd.m.material.map.needsUpdate = true; };
    let key = ''; const up = (v) => { const k = Math.round(v) + (fontOK() ? 'f' : 'n'); if (k !== key) { paint(v); key = k; } };
    up(from);
    return { obj: g, update(t, an = []) { let v = from; for (const a of an) if (a.n === 'drop' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || 1)); v = from + ((a.p.to ?? 20) - from) * (1 - Math.pow(1 - u, 3)); } up(v); } };
  },
  dabba71(o = {}) {
    const g = new THREE.Group(); const steel = M('#d9dde2', { metalness: .85, roughness: .22 }); const S = o.s ?? 1;
    const body = cyl(1.3, 1.3, 2.0, steel, 0, 1.0, 0, g, 28);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, .07, 8, 28), steel); rim.rotation.x = Math.PI / 2; rim.position.y = 2.0; g.add(rim);
    const lb = board(1.5, .7, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9262c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); FT(c, ['RBI'], w * .9, h * .9, { color: '#d9262c', maxSize: 120 }); }, { px: 120 });
    lb.m.position.set(0, 1.05, 1.31); g.add(lb.m);
    const notes = new THREE.Group(); const nm = M('#7bc86c', { roughness: .8 }), nm2 = M('#b77bd6', { roughness: .8 });
    for (let k = 0; k < 9; k++) { const n = box(.9, .06, .45, k % 3 ? nm : nm2, -.5 + (k % 3) * .5, 2.0 + Math.floor(k / 3) * .12, -.4 + (k % 2) * .5, notes); n.rotation.y = k * .7; n.rotation.z = (k % 2 ? .2 : -.15); }
    g.add(notes);
    const lid = new THREE.Group(); cyl(1.36, 1.36, .22, steel, 0, 0, 0, lid, 28); cyl(.25, .25, .3, steel, 0, .2, 0, lid, 12); lid.position.y = 2.12; g.add(lid);
    g.scale.setScalar(S);
    return { obj: g, update(t, an = []) { lb.refresh(); let u = 0; for (const a of an) if (a.n === 'open' && t >= a.t0) u = clamp01((t - a.t0) / (a.dur || .5)); lid.position.set(-1.9 * u, 2.12 + 1.4 * Math.sin(u * Math.PI) * .8, .4 * u); lid.rotation.z = .9 * u; notes.visible = u > .05 || !an.some(a => a.n === 'open'); notes.position.y = .3 * u; } };
  },
  rotistack71(o = {}) {
    const g = new THREE.Group(); const plate = M('#e2e5ea', { metalness: .8, roughness: .25 });
    cyl(1.0, .9, .1, plate, 0, .05, 0, g, 24);
    const rm = M('#e2b26a', { roughness: .85 }), sp = M('#9a5a26', { roughness: .9 }); const MAX = o.max ?? 24; const rs = [];
    for (let i = 0; i < MAX; i++) { const rr = new THREE.Group(); cyl(.78, .78, .07, rm, 0, 0, 0, rr, 18); for (let k = 0; k < 4; k++) { const d = cyl(.1, .1, .075, sp, Math.cos(k * 1.7 + i) * .45, .002, Math.sin(k * 1.7 + i) * .45, rr, 6); } rr.position.y = .14 + i * .08; rr.rotation.y = i * .9; rr.position.x = Math.sin(i * 2.1) * .06; g.add(rr); rs.push(rr); }
    const n0 = o.n ?? 1;
    return { obj: g, hold: { pos: [0, -.1, .6], rot: [0, 0, 0] }, update(t, an = []) { let n = n0; for (const a of an) if (a.n === 'grow' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || 1)); n = Math.round(n0 + ((a.p.to ?? MAX) - n0) * u); } rs.forEach((r, i) => { r.visible = i < n; }); } };
  },
  stamp71() {
    const g = new THREE.Group(); cyl(.12, .16, .7, M('#6b3a1e', { roughness: .5 }), 0, .45, 0, g, 10); sph(.2, M('#6b3a1e'), 0, .85, 0, g, 10); box(.7, .18, .45, M('#222'), 0, .05, 0, g); box(.64, .05, .4, M('#d9262c'), 0, -.06, 0, g);
    return { obj: g, hold: { pos: [0, -.25, .35], rot: [0, 0, 0] } };
  },
  order71(o = {}) {
    const g = new THREE.Group(); let st = false;
    const pp = board(2.4, 1.7, (c, w, h) => { c.fillStyle = '#fffdf3'; c.fillRect(0, 0, w, h); c.fillStyle = '#c78a1f'; c.fillRect(0, 0, w, h * .06);
      c.save(); c.translate(w * .05, h * .1); FT(c, ['KAANOON NO. 1'], w * .9, h * .2, { color: '#7a5a1a', maxSize: 60 }); c.restore();
      c.save(); c.translate(w * .05, h * .32); FT(c, ['WIFI BAND', 'RAAT 10 BAJE'], w * .9, h * .5, { color: '#111', maxSize: 90 }); c.restore();
      if (st) { c.save(); c.translate(w / 2, h / 2); c.rotate(-.25); c.strokeStyle = '#e0102a'; c.lineWidth = 12; c.strokeRect(-w * .36, -h * .2, w * .72, h * .4); c.translate(-w * .36, -h * .2); FT(c, ['RADD'], w * .72, h * .4, { color: '#e0102a', maxSize: 160 }); c.restore(); } }, { px: 300 });
    pp.m.rotation.x = -Math.PI / 2; pp.m.position.y = .02; g.add(pp.m);
    return { obj: g, update(t, an = []) { const s = an.some(a => a.n === 'radd' && t >= a.t0); if (s !== st) { st = s; } pp.refresh(st ? 's' : ''); } };
  },
  tempsign71(o = {}) {
    const g = new THREE.Group(); box(.25, 4.2, .25, M('#6b4425'), 0, 2.1, 0, g);
    const b = board(2.6, 1.5, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8282b'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); FT(c, [o.text || '45°C'], w * .9, h * .85, { color: '#e8282b', maxSize: 160 }); }, { px: 200 });
    b.m.position.set(0, 4.6, .14); g.add(b.m); box(2.7, 1.6, .2, M('#6b4425'), 0, 4.6, 0, g);
    return { obj: g, update() { b.refresh(); } };
  },
});
