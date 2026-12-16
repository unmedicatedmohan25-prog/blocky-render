// Ep 65 "seedhi" props + sets (underground 144-floor mohalla, one staircase, nobody ever went outside; goopie.yt reel DgOiLtgt3zV).
// SETS
//  shaft65  : round underground atrium. Floor k top at y = k*9 (k = opts.lo..opts.hi, default -6..6). Balcony ring from
//             r 13 (hole edge, teal railing) to r 27 (cream wall with shop fronts / doors / warm windows). Bunting across
//             the hole, warm hanging lamps, ONE red-carpet helical staircase inside the hole (r 8.6..12.8, one turn per
//             floor, landing at angle 0 = +z side... see STAIR()). No sky: warm dark fog swallows far floors. interior.
//             opts.night: lamps dimmer, fog darker.
//  top65    : the top landing: concrete room (w 26, d 22, h 14), hazard stripe floor edge, pipes, stairs coming up
//             at the front-left. Back wall at z -10 (put vault65 at [0,0,-9.6]). interior.
//  meadow65 : outside: huge green meadow, grass tufts, flowers, blocky trees, hills, a pond. Open sky.
//  beach65  : sand + sea (z < -10) + palms. Open sky.
// PROPS
//  vault65    : round steel vault door (r 3.6, faces +z) in a hazard-striped concrete frame, red warning lamp,
//               thin grass blades + light leak at the bottom gap. anims grow {dur} (grass grows), open {dur} (door swings
//               open on its left hinge, bright white-green light floods out).
//  window65   : framed "window" (o.w 6, o.h 4) that is really a screen: grey dead city, grey ground, one grey cloud that
//               crosses every o.period s (default 6) the SAME way. anims glitch {dur} (scanline flicker).
//  lift65     : steel lift doors with X tape + cobwebs + dead button panel. (sign: board57 in gen)
//  sofa65     : orange blocky sofa carried on o.on's head (follows the head). o.s.
//  butterfly65: green glowing butterfly. Flaps. anims fall {dur, h} spirals down from h above to its position;
//               fly {dur, to:[dx,dy,dz]} flutters to an offset.
//  torch65    : holdable flashlight with a soft beam.
//  poster65   : wall poster of grass + sun + "GHAAS" (drawn once the font is ready). o.w 3, o.h 4.
//  skystairs65: floating stone spiral staircases into the sky. o.n (5) spirals spread over o.spread (60), o.s.
//  doorway65  : free-standing door in a white frame. o.color door colour, o.glow light colour. anims open {dur}.
//  phone65    : holdable phone, screen = a video of a blocky boy (me) talking + progress bar. o.flat: lies on the
//               floor (screen up, s 2.2). anims talk {dur} (mouth moves), pop.
//  grass65    : small tuft patch (o.n blades, o.w spread), anims grow {dur}.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const an1 = (an, n, t) => { let r = null; for (const a of an) if (a.n === n && t >= a.t0) r = a; return r; };
const prog = (a, t, d = 1) => a ? io(clamp01((t - a.t0) / (a.dur || d))) : 0;
function headPos(sh, name) { const A = sh?.actors?.[name]; if (!A || !A.c.head) return null; A.c.head.updateWorldMatrix(true, false); const p = new THREE.Vector3(); A.c.head.getWorldPosition(p); return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
function canvasTex(cw, ch) { const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return { cv, cx, tx }; }
function inst(geo, mat, mats) { const im = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = false; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; return im; }
const MX = (x, y, z, ry = 0, rx = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(sx, sy, sz));
const SHOP = ['#ff6f61', '#ffd23f', '#4fc3f7', '#8bd16a', '#ff9f43', '#b388ff', '#5ad1c8', '#f28c6a'];

// ------------------------------------------------------------------ SETS
export const FL = 9, R0 = 13, R1 = 27;
SETS.shaft65 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(65); const lo = opts.lo ?? -6, hi = opts.hi ?? 6;
  const slab = M('#e8d9bf', { roughness: .85, side: THREE.DoubleSide }), edge = M('#d9c6a2', { roughness: .8, side: THREE.DoubleSide });
  const stripe = M('#c8402e', { roughness: .7 }), wall = M('#efe2c8', { roughness: .9, side: THREE.BackSide }), teal = M('#1f9e8f', { roughness: .45, metalness: .2 });
  const tile = M('#d6c3a0', { roughness: .9 });
  const posts = [], steps = [], carpet = [], lampM = [];
  const lamp = EM(opts.night ? '#ffcf7a' : '#fff0c8', opts.night ? 1.6 : 1.0);
  for (let k = lo; k <= hi; k++) {
    const y = k * FL;
    const top = mesh(new THREE.RingGeometry(R0, R1, 72), slab, false, true); top.rotation.x = -Math.PI / 2; top.position.y = y; g.add(top);
    const und = mesh(new THREE.RingGeometry(R0, R1, 72), slab, false, false); und.rotation.x = Math.PI / 2; und.position.y = y - .9; g.add(und);
    const ed = mesh(new THREE.CylinderGeometry(R0, R0, .9, 72, 1, true), edge, false, false); ed.position.y = y - .45; g.add(ed);
    const st = mesh(new THREE.TorusGeometry(R0 + .02, .12, 4, 72), stripe, false, false); st.rotation.x = Math.PI / 2; st.position.y = y - .5; g.add(st);
    // tile ring near the wall (walkway colour)
    const tr = mesh(new THREE.RingGeometry(R1 - 5, R1, 72), tile, false, true); tr.rotation.x = -Math.PI / 2; tr.position.y = y + .02; g.add(tr);
    // railing
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; posts.push(MX(Math.sin(a) * (R0 + .35), y + .85, Math.cos(a) * (R0 + .35))); }
    const rail = mesh(new THREE.TorusGeometry(R0 + .35, .13, 6, 72), teal, false, false); rail.rotation.x = Math.PI / 2; rail.position.y = y + 1.75; g.add(rail);
    const rail2 = mesh(new THREE.TorusGeometry(R0 + .35, .07, 4, 72), teal, false, false); rail2.rotation.x = Math.PI / 2; rail2.position.y = y + .9; g.add(rail2);
    // wall + shop fronts
    const wl = mesh(new THREE.CylinderGeometry(R1, R1, FL, 72, 1, true), wall, false, true); wl.position.y = y + FL / 2 - .45; g.add(wl);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i + (k & 1) * .5) / n * Math.PI * 2; const u = new THREE.Group(); u.position.set(Math.sin(a) * (R1 - .2), y, Math.cos(a) * (R1 - .2)); u.rotation.y = a + Math.PI; g.add(u);
      const c = SHOP[(i * 3 + k * 5 + 80) % SHOP.length];
      if ((i + k) % 3 === 0) { // door
        box(3.0, 6.4, .3, M('#7a4a26', { roughness: .8 }), 0, 3.2, .1, u); box(3.5, .4, .4, M(c), 0, 6.6, .12, u);
        sph(.14, M('#ffd23f', { metalness: .6, roughness: .3 }), 1.0, 3.1, .3, u, 8);
      } else { // shop: warm window + awning
        box(4.4, 6.8, .25, M(c, { roughness: .8 }), 0, 3.4, .05, u);
        box(3.4, 2.6, .1, EM(opts.night ? '#ffc870' : '#ffe6b0', opts.night ? 1.1 : .55), 0, 3.4, .22, u);
        const aw = box(4.6, .25, 1.3, M(i % 2 ? '#ffffff' : '#e8352e', { roughness: .8 }), 0, 5.6, .7, u); aw.rotation.x = .35;
        box(4.0, .7, .2, M('#2b2d33'), 0, 6.5, .2, u);
      }
    }
    // hanging lamps under the slab above (r = R0 + 2.5)
    for (let i = 0; i < 10; i++) { const a = (i + .25) / 10 * Math.PI * 2; lampM.push(MX(Math.sin(a) * (R0 + 2.6), y + FL - 2.2, Math.cos(a) * (R0 + 2.6))); }
    // bunting across the hole (two strings per floor)
    for (let s = 0; s < 2; s++) {
      const a0 = (k * 47 + s * 180) * Math.PI / 180, a1 = a0 + Math.PI * .45, A = new THREE.Vector3(Math.sin(a0) * R0, y + FL - 1.2, Math.cos(a0) * R0), B = new THREE.Vector3(Math.sin(a1) * R0, A.y, Math.cos(a1) * R0);
      const N = 12; for (let j = 1; j < N; j++) { const u = j / N; const P = A.clone().lerp(B, u); P.y -= Math.sin(u * Math.PI) * .9; const f = mesh(new THREE.ConeGeometry(.3, .65, 3), M(SHOP[(j + s + k) % SHOP.length], { roughness: .8 }), false, false); f.rotation.x = Math.PI; f.position.copy(P); f.position.y -= .45; f.rotation.y = a0 + Math.PI / 2; g.add(f); }
    }
    // stair helix (one turn per floor), red carpet steps, from angle 0 at floor k to angle 2pi at floor k+1
    const NS = 28; for (let j = 0; j < NS; j++) { const u = j / NS; const a = u * Math.PI * 2; const yy = y + u * FL; const rr = 10.7;
      steps.push(MX(Math.sin(a) * rr, yy - .2, Math.cos(a) * rr, a, 0, 1, 1, 1)); carpet.push(MX(Math.sin(a) * rr, yy + .02, Math.cos(a) * rr, a, 0, 1, 1, 1));
      posts.push(MX(Math.sin(a) * 8.75, yy + .85, Math.cos(a) * 8.75)); }
  }
  g.add(inst(new THREE.CylinderGeometry(.07, .07, 1.7, 6), teal, posts));
  g.add(inst(new THREE.BoxGeometry(2.1, .4, 4.4), M('#d8cbb4', { roughness: .85 }), steps.map(m => m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)))));
  g.add(inst(new THREE.BoxGeometry(1.7, .06, 3.6), M('#c0262e', { roughness: .8 }), carpet.map(m => m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)))));
  const lm = inst(new THREE.SphereGeometry(.45, 12, 8), lamp, lampM); lm.receiveShadow = false; g.add(lm);
  // inner stair rail (helix)
  const pts = []; for (let i = 0; i <= (hi - lo + 1) * 48; i++) { const u = i / 48; const a = u * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(a) * 8.75, lo * FL + u * FL + 1.7, Math.cos(a) * 8.75)); }
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length, .1, 5, false), teal, false, false));
  for (const a of [.6, 2.6, 4.6]) { const L = new THREE.PointLight('#ffd9a0', opts.night ? 30 : 45, 40, 1.4); L.position.set(Math.sin(a) * 20, 6.5, Math.cos(a) * 20); g.add(L); }
  const fogC = opts.night ? '#140d12' : '#4a3328';
  return { group: g, interior: true, noSky: true, spots: { center: { pos: [0, 0, 20] } },
    setMood(m) { const sc = g.parent; if (sc?.fog) { sc.fog.color.set(fogC); sc.fog.near = 34; sc.fog.far = opts.night ? 95 : 125; } } };
};

SETS.top65 = function (opts = {}) {
  const g = new THREE.Group(); const W = 26, D = 22, H = 14;
  const con = M('#9a9ea6', { roughness: .95 }), dk = M('#6e727a', { roughness: .95 });
  box(W, .4, D, M('#7d8189', { roughness: .95 }), 0, -.2, 0, g);
  box(W, H, .6, con, 0, H / 2, -D / 2, g); box(.6, H, D, con, -W / 2, H / 2, 0, g); box(.6, H, D, con, W / 2, H / 2, 0, g);
  box(W, .6, D, dk, 0, H, 0, g); box(W, H, .6, con, 0, H / 2, D / 2 + 6, g); // far front wall (behind camera)
  for (const s of [-1, 1]) box(.6, H, 6, con, s * W / 2, H / 2, D / 2 + 3, g);
  box(W, .6, 6, dk, 0, H, D / 2 + 3, g); box(W, .4, 6, M('#7d8189', { roughness: .95 }), 0, -.2, D / 2 + 3, g);
  // hazard stripe band on the floor in front of the door
  const { cv, cx, tx } = canvasTex(512, 64); for (let i = -2; i < 20; i++) { cx.fillStyle = i % 2 ? '#111' : '#ffd21f'; cx.beginPath(); cx.moveTo(i * 32, 64); cx.lineTo(i * 32 + 32, 64); cx.lineTo(i * 32 + 64, 0); cx.lineTo(i * 32 + 32, 0); cx.fill(); }
  const hz = mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }), false, true); hz.rotation.x = -Math.PI / 2; hz.position.set(0, .02, -6.2); g.add(hz);
  // pipes along the walls
  const pipe = M('#5f6f7a', { metalness: .5, roughness: .4 });
  for (const s of [-1, 1]) for (const y of [10.5, 11.6]) { const p = cyl(.3, .3, D, pipe, s * (W / 2 - .7), y, 0, g, 10); p.rotation.x = Math.PI / 2; }
  for (const x of [-9, 9]) { const p = cyl(.3, .3, H, pipe, x, H / 2, -D / 2 + .7, g, 10); }
  // stair rail coming up front-left
  for (let i = 0; i < 6; i++) box(4, .4, 1.4, M('#d8cbb4'), -9, -.2 - i * .9 + .9, 6 + i * 1.4, g);
  // ceiling lamp cages
  for (const x of [-7, 7]) { sph(.5, EM('#fff2c8', 1.2), x, H - 1.2, 0, g, 10).castShadow = false; }
  const L = new THREE.PointLight('#ffe8c0', 40, 34, 1.5); L.position.set(0, H - 2, 2); g.add(L);
  const L2 = new THREE.PointLight('#ffe8c0', 18, 30, 1.5); L2.position.set(0, 6, 10); g.add(L2);
  return { group: g, interior: true, spots: { center: { pos: [0, 0, 2] } } };
};

function grassField(g, r, n, R, hole = 0) {
  const pts = [], fl = [], fc = ['#ff5fa2', '#ffd21f', '#ffffff', '#b388ff', '#ff6f61'];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x, z) < hole) continue; pts.push(MX(x, .35, z, r() * 3, 0, 1, .6 + r() * .8, 1)); }
  g.add(inst(new THREE.BoxGeometry(.18, .9, .18), M('#3fae3a', { roughness: .9 }), pts));
  const fm = fc.map(() => []); for (let i = 0; i < n / 4; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; fm[i % fc.length].push(MX(Math.cos(a) * d, .55, Math.sin(a) * d)); }
  fc.forEach((c, i) => { const im = inst(new THREE.BoxGeometry(.38, .38, .38), EM(c, .25), fm[i]); g.add(im); });
}
function tree(g, x, z, s = 1) { box(.9 * s, 4 * s, .9 * s, M('#7a4a26'), x, 2 * s, z, g); const c = M('#2f9e44', { roughness: .85 }); box(4 * s, 3 * s, 4 * s, c, x, 5 * s, z, g); box(2.6 * s, 2 * s, 2.6 * s, M('#3cb653', { roughness: .85 }), x, 7.2 * s, z, g); }
SETS.meadow65 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(651);
  const gr = mesh(new THREE.CircleGeometry(900, 48), M('#5cc440', { roughness: .95 }), false, true); gr.rotation.x = -Math.PI / 2; g.add(gr);
  grassField(g, r, 2600, 70);
  for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 30 + r() * 60; tree(g, Math.cos(a) * d, Math.sin(a) * d - 10, .9 + r() * .6); }
  const hm = M('#4fb83a', { roughness: .95 }); for (let i = 0; i < 9; i++) { const a = -Math.PI * .1 - r() * Math.PI * .8, d = 160 + r() * 80; const h = sph(40 + r() * 30, hm, Math.cos(a) * d, -18, Math.sin(a) * d, g, 20); h.scale.y = .55; h.castShadow = false; }
  const pond = mesh(new THREE.CircleGeometry(6, 28), M('#3fa9f5', { roughness: .1, metalness: .2 }), false, true); pond.rotation.x = -Math.PI / 2; pond.position.set(14, .04, -18); g.add(pond);
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } } };
};
SETS.beach65 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(652);
  const sand = mesh(new THREE.PlaneGeometry(900, 300), M('#f3d58e', { roughness: .95 }), false, true); sand.rotation.x = -Math.PI / 2; sand.position.z = 140; g.add(sand);
  const sea = mesh(new THREE.PlaneGeometry(2000, 1200), M('#1f8fe0', { roughness: .12, metalness: .15 }), false, true); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.25, -610); g.add(sea);
  const foam = M('#ffffff', { roughness: .6 }); const fz = []; for (let i = 0; i < 60; i++) fz.push(MX((r() - .5) * 200, -.2, -10 - r() * 3, 0, 0, 3 + r() * 4, .1, .5)); g.add(inst(new THREE.BoxGeometry(1, 1, 1), foam, fz));
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 14 + (r() - .5) * 6, z = 6 + r() * 14; const tr = new THREE.Group(); tr.position.set(x, 0, z); g.add(tr);
    for (let j = 0; j < 7; j++) box(.8, 1.3, .8, M('#9a6a3a'), j * .12, .65 + j * 1.25, 0, tr);
    for (let j = 0; j < 6; j++) { const l = box(4.2, .15, 1.0, M('#2fae4a', { roughness: .8 }), 0, 0, 0); l.geometry.translate(2.1, 0, 0); l.position.set(.8, 9.2, 0); l.rotation.set(0, j * Math.PI / 3, -.35); tr.add(l); } }
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } }, update(t) { sea.position.y = -.25 + Math.sin(t * 1.1) * .05; } };
};

// ------------------------------------------------------------------ PROPS
Object.assign(PROPS, {
  vault65(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 3.6;
    // concrete frame with hazard stripes
    const { cv, cx, tx } = canvasTex(512, 512);
    cx.fillStyle = '#8f939b'; cx.fillRect(0, 0, 512, 512);
    const band = 56; cx.save(); cx.beginPath(); cx.rect(0, 0, 512, 512); cx.rect(band, band, 512 - 2 * band, 512 - 2 * band); cx.clip('evenodd');
    for (let i = -20; i < 40; i++) { cx.fillStyle = i % 2 ? '#141414' : '#ffd21f'; cx.beginPath(); cx.moveTo(i * 36, 0); cx.lineTo(i * 36 + 36, 0); cx.lineTo(i * 36 + 36 + 512, 512); cx.lineTo(i * 36 + 512, 512); cx.fill(); }
    cx.restore();
    const S = R * 2.9; const fr = mesh(new THREE.BoxGeometry(S, S, .8), [M('#8f939b'), M('#8f939b'), M('#8f939b'), M('#8f939b'), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }), M('#8f939b')]); fr.position.set(0, S / 2, 0); g.add(fr);
    // dark recess behind door
    const rec = mesh(new THREE.CircleGeometry(R + .15, 40), M('#0b0b0d', { roughness: 1 }), false, false); rec.position.set(0, S / 2, .41); g.add(rec);
    // glow (behind the door, visible when open)
    const glowM = new THREE.MeshBasicMaterial({ color: '#f4ffe8', transparent: true, opacity: 0 }); const glow = mesh(new THREE.CircleGeometry(R + .1, 40), glowM, false, false); glow.position.set(0, S / 2, .43); g.add(glow);
    // door on a hinge at the left edge
    const hinge = new THREE.Group(); hinge.position.set(-R, S / 2, .55); g.add(hinge);
    const door = new THREE.Group(); door.position.set(R, 0, .35); hinge.add(door);
    const steel = M('#b9bec6', { metalness: .65, roughness: .3 }), dsteel = M('#7d838c', { metalness: .6, roughness: .35 });
    const disc = cyl(R, R, .7, steel, 0, 0, 0, door, 48); disc.rotation.x = Math.PI / 2;
    const ring = mesh(new THREE.TorusGeometry(R - .35, .22, 8, 48), dsteel); ring.position.z = .36; door.add(ring);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const b = cyl(.17, .17, .2, dsteel, Math.cos(a) * (R - .9), Math.sin(a) * (R - .9), .4, door, 10); b.rotation.x = Math.PI / 2; }
    const hub = cyl(.5, .5, .5, dsteel, 0, 0, .55, door, 20); hub.rotation.x = Math.PI / 2;
    const wheel = new THREE.Group(); wheel.position.z = .9; door.add(wheel);
    const wr = mesh(new THREE.TorusGeometry(1.4, .13, 8, 32), M('#c8202a', { roughness: .4 })); wheel.add(wr);
    for (let i = 0; i < 3; i++) { const s = box(2.8, .18, .18, M('#c8202a', { roughness: .4 }), 0, 0, 0, wheel); s.rotation.z = i * Math.PI / 3; }
    for (const y of [1.4, -1.4]) box(.6, 1.0, .5, dsteel, -R + .1, y, -.1, door);
    // warning lamp
    const lampM = EM('#ff2a2a', 1.6); const lamp = sph(.4, lampM, 0, S + .5, .4, g, 14); lamp.castShadow = false; box(1.2, .4, .6, M('#333'), 0, S + .1, .3, g);
    // grass + light leak under the door
    const leak = mesh(new THREE.PlaneGeometry(3.6, .22), new THREE.MeshBasicMaterial({ color: '#eaffd8', transparent: true, opacity: .95 }), false, false); leak.position.set(0, S / 2 - R + .05, .95); g.add(leak);
    const blades = new THREE.Group(); blades.position.set(0, S / 2 - R + .02, .95); g.add(blades); const r = rng(659); const gm = M('#4ccf3c', { roughness: .8, emissive: '#2a8a20', emissiveIntensity: .25 });
    for (let i = 0; i < 18; i++) { const b = box(.07, 1, .07, gm, (r() - .5) * 3.2, 0, r() * .4, blades); b.geometry.translate(0, .5, 0); b.rotation.z = (r() - .5) * .7; b.rotation.x = .2 + r() * .3; b.scale.y = .5 + r() * .7; }
    return { obj: g, update(t, an = []) {
      const gr = an1(an, 'grow', t); blades.scale.y = gr ? .35 + .65 * prog(gr, t, 1.5) : (o.grass ?? .7); blades.visible = o.grass !== 0;
      const op = an1(an, 'open', t); const k = op ? prog(op, t, 1.6) : (o.open ? 1 : 0);
      hinge.rotation.y = -k * 1.9; wheel.rotation.z = op ? Math.min(1, (t - op.t0) / .5) * -2.2 : 0;
      glowM.opacity = k; leak.visible = k < .05; lampM.emissiveIntensity = (Math.sin(t * 6) > 0 ? 1.8 : .3);
    } };
  },

  window65(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 6, H = o.h ?? 4, P = o.period ?? 6;
    const wood = M('#8a5a32', { roughness: .8 });
    box(W + .6, .4, .5, wood, 0, H + .2, 0, g); box(W + .6, .4, .5, wood, 0, -.2, 0, g); box(.4, H, .5, wood, -W / 2 - .1, H / 2, 0, g); box(.4, H, .5, wood, W / 2 + .1, H / 2, 0, g);
    box(.18, H, .3, wood, 0, H / 2, .05, g); box(W, .18, .3, wood, 0, H / 2, .05, g); box(W + 1.2, .3, 1.0, wood, 0, -.35, .4, g);
    const { cv, cx, tx } = canvasTex(384, 256);
    const scr = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tx }), false, false); scr.position.set(0, H / 2, -.02); g.add(scr);
    const r = rng(653); const blds = []; for (let i = 0; i < 14; i++) blds.push([i * 28 + r() * 8, 40 + r() * 70, 18 + r() * 14, r() < .5]);
    let last = -1;
    const draw = (t, gl) => {
      const sky = cx.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#8d9096'); sky.addColorStop(1, '#b4b6ba'); cx.fillStyle = sky; cx.fillRect(0, 0, 384, 256);
      for (const [x, h, w, broken] of blds) { cx.fillStyle = '#6b6e74'; cx.fillRect(x, 190 - h, w, h); if (broken) { cx.fillStyle = '#b4b6ba'; cx.beginPath(); cx.moveTo(x, 190 - h); cx.lineTo(x + w * .6, 190 - h + 18); cx.lineTo(x + w, 190 - h); cx.fill(); } cx.fillStyle = '#55585e'; for (let yy = 196 - h; yy < 186; yy += 12) cx.fillRect(x + 4, yy, w - 8, 4); }
      cx.fillStyle = '#7a7c80'; cx.fillRect(0, 190, 384, 66); cx.fillStyle = '#6a6c70'; for (let i = 0; i < 9; i++) cx.fillRect(i * 46 + 6, 210 + (i % 3) * 12, 26, 5);
      const u = ((t % P) + P) % P / P; const cxp = -90 + u * 560; cx.fillStyle = '#5f6268';
      for (const [dx, dy, rr] of [[0, 0, 26], [28, -10, 30], [58, 0, 24], [26, 10, 22]]) { cx.beginPath(); cx.arc(cxp + dx, 60 + dy, rr, 0, Math.PI * 2); cx.fill(); }
      if (gl) { for (let i = 0; i < 6; i++) { cx.fillStyle = `rgba(255,255,255,${.15 + .2 * Math.random()})`; cx.fillRect(0, Math.random() * 256, 384, 3 + Math.random() * 6); } cx.fillStyle = 'rgba(0,255,120,.12)'; cx.fillRect(0, 0, 384, 256); }
      tx.needsUpdate = true;
    };
    return { obj: g, update(t, an = []) {
      const ga = an1(an, 'glitch', t); const gl = ga && t < ga.t0 + (ga.dur || .6);
      const key = Math.round(t * 30) + (gl ? 'g' : ''); if (key !== last) { last = key; draw(t, gl); }
    } };
  },

  lift65(o = {}) {
    const g = new THREE.Group(); const st = M('#b9bec6', { metalness: .6, roughness: .35 }), fr = M('#6f747c', { metalness: .4, roughness: .5 });
    box(6.4, 7.6, .5, fr, 0, 3.8, 0, g); for (const s of [-1, 1]) box(1.45, 6.6, .3, st, s * .76, 3.3, .3, g);
    box(.04, 6.6, .32, M('#333'), 0, 3.3, .32, g);
    const tape = M('#ffd21f', { roughness: .7 }); for (const s of [-1, 1]) { const t = box(7.4, .45, .05, tape, 0, 3.4, .5, g); t.rotation.z = s * .78; }
    box(.6, 1.4, .2, fr, 2.6, 3.4, .32, g); for (const y of [3.7, 3.1]) sph(.15, M('#444'), 2.6, y, .45, g, 8);
    const web = new THREE.LineBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: .8 }); const pts = [];
    for (const [cx0, cy0, sx, sy] of [[-3.0, 7.4, 1, -1], [3.0, 7.4, -1, -1]]) { for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI / 2; pts.push(new THREE.Vector3(cx0, cy0, .6), new THREE.Vector3(cx0 + sx * Math.cos(a) * 1.6, cy0 + sy * Math.sin(a) * 1.6, .6)); } for (const rr of [.6, 1.1, 1.5]) for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI / 2, b = (i + 1) / 4 * Math.PI / 2; pts.push(new THREE.Vector3(cx0 + sx * Math.cos(a) * rr, cy0 + sy * Math.sin(a) * rr, .6), new THREE.Vector3(cx0 + sx * Math.cos(b) * rr, cy0 + sy * Math.sin(b) * rr, .6)); } }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), web));
    return { obj: g };
  },

  sofa65(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? 1; inner.scale.setScalar(S);
    const c = M(o.color || '#ff8a2a', { roughness: .8 }), d = M('#d9661a', { roughness: .8 });
    const b = rb(5.6, 1.0, 2.2, .3, c); b.position.y = .5; inner.add(b);
    const bk = rb(5.6, 1.8, .6, .3, c); bk.position.set(0, 1.3, -.8); inner.add(bk);
    for (const s of [-1, 1]) { const a = rb(.6, 1.4, 2.2, .25, d); a.position.set(s * 2.8, .9, 0); inner.add(a); }
    for (const x of [-1.35, 1.35]) { const cu = rb(2.6, .4, 1.6, .2, M('#ffb15e', { roughness: .8 })); cu.position.set(x, 1.15, .2); inner.add(cu); }
    for (const x of [-2.4, 2.4]) for (const z of [-.8, .8]) cyl(.12, .12, .4, M('#3a2a1a'), x, -.15, z, inner, 6);
    inner.rotation.x = Math.PI; // upside down on the head (seat down)
    return { obj: g, update(t, an = [], sh) {
      const h = o.on && headPos(sh, o.on); if (!h) return; const p = toLocal(g, h); g.position.set(p.x, p.y + (o.dy ?? 3.4) * S, p.z);
      const A = sh.actors[o.on]; g.rotation.y = (A.yaw || 0) * Math.PI / 180 + (o.yaw ?? 90) * Math.PI / 180; inner.rotation.z = Math.sin(t * 2.2) * .05;
    } };
  },

  butterfly65(o = {}) {
    const g = new THREE.Group(); const body = new THREE.Group(); g.add(body); const S = o.s ?? 1; body.scale.setScalar(S);
    const wm = new THREE.MeshStandardMaterial({ color: '#5cff6a', emissive: '#2ee84a', emissiveIntensity: .9, roughness: .4, side: THREE.DoubleSide });
    const dm = new THREE.MeshStandardMaterial({ color: '#1f7a2a', emissive: '#0f4a18', emissiveIntensity: .6, roughness: .4, side: THREE.DoubleSide });
    box(.12, .12, .8, M('#1a1a1a'), 0, 0, 0, body);
    const wing = s => { const p = new THREE.Group(); body.add(p); const a = mesh(new THREE.CircleGeometry(.5, 16), wm, false, false); a.rotation.x = -Math.PI / 2; a.position.set(s * .45, 0, -.15); a.scale.set(1, 1.25, 1); p.add(a);
      const b = mesh(new THREE.CircleGeometry(.32, 14), wm, false, false); b.rotation.x = -Math.PI / 2; b.position.set(s * .35, 0, .35); p.add(b);
      const sp = mesh(new THREE.CircleGeometry(.14, 10), dm, false, false); sp.rotation.x = -Math.PI / 2; sp.position.set(s * .55, .01, -.2); p.add(sp); return p; };
    const L = wing(-1), R = wing(1);
    for (const s of [-1, 1]) { const an = box(.03, .03, .5, M('#1a1a1a'), s * .1, .12, -.6, body); an.rotation.y = s * .3; }
    const halo = mesh(new THREE.SphereGeometry(.9, 12, 8), new THREE.MeshBasicMaterial({ color: '#8cff7a', transparent: true, opacity: .05, depthWrite: false }), false, false); body.add(halo);
    return { obj: g, update(t, an = []) {
      const f = an1(an, 'fall', t), fly = an1(an, 'fly', t); let x = 0, y = 0, z = 0, flapK = 1;
      if (f) { const u = clamp01((t - f.t0) / (f.dur || 2.5)); const hh = f.p?.h ?? 8; const a = u * 7; y = hh * (1 - u); x = Math.sin(a) * 1.4 * (1 - u); z = Math.cos(a) * 1.0 * (1 - u); if (u >= 1) flapK = .35; }
      else if (o.sit) flapK = .35; else y = Math.sin(t * 2) * .3;
      if (fly) { const u = io(clamp01((t - fly.t0) / (fly.dur || 2))); const to = fly.p?.to || [0, 3, 0]; x += to[0] * u + Math.sin(t * 5) * .2 * u; y += to[1] * u; z += to[2] * u; flapK = 1; }
      if (an.length && !f && !fly && an.some(a => a.n === 'fall') ) y = 99;
      const pre = an.find(a => a.n === 'fall'); g.visible = !(pre && t < pre.t0);
      body.position.set(x, y, z); body.rotation.y = t * .6;
      const fl = Math.sin(t * (flapK > .5 ? 22 : 6)) * (flapK > .5 ? .9 : .5); L.rotation.z = -fl; R.rotation.z = fl;
    } };
  },

  torch65(o = {}) {
    const g = new THREE.Group(); const bm = M('#2b2d33', { metalness: .5, roughness: .4 });
    cyl(.16, .16, .9, bm, 0, 0, 0, g, 12); cyl(.26, .16, .3, M('#d6dbe2', { metalness: .7, roughness: .2 }), 0, .55, 0, g, 14);
    const lens = sph(.22, EM('#fff6d0', 2), 0, .7, 0, g, 12); lens.castShadow = false;
    const beam = mesh(new THREE.ConeGeometry(1.6, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: o.beam ?? .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), false, false);
    beam.position.y = 3.7; beam.rotation.x = Math.PI; g.add(beam);
    const L = new THREE.SpotLight('#fff0c8', o.light ?? 30, 26, .5, .6, 1.4); L.position.set(0, .7, 0); L.target.position.set(0, 10, 0); g.add(L, L.target);
    return { obj: g, hold: { pos: [0, -.15, .35], rot: [1.35, 0, 0] } };
  },

  poster65(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 3, H = o.h ?? 4; const { cv, cx, tx } = canvasTex(300, 400);
    const pl = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tx, roughness: .8, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .35 }), false, false); pl.position.z = .02; g.add(pl);
    let drawn = null; const r = rng(655);
    const draw = ok => { cx.fillStyle = '#fffaf0'; cx.fillRect(0, 0, 300, 400); cx.fillStyle = '#7fd0ff'; cx.fillRect(16, 16, 268, 250); cx.fillStyle = '#ffd21f'; cx.beginPath(); cx.arc(220, 70, 30, 0, 7); cx.fill();
      cx.fillStyle = '#4cc23a'; cx.fillRect(16, 190, 268, 76); cx.fillStyle = '#2f9a2a'; for (let i = 0; i < 70; i++) { const x = 16 + r() * 262; cx.fillRect(x, 160 + r() * 60, 4, 40); }
      cx.strokeStyle = '#c8202a'; cx.lineWidth = 8; cx.strokeRect(4, 4, 292, 392);
      if (ok) { cx.save(); cx.translate(20, 280); FT(cx, ['GHAAS', '(asli nahi)'], 260, 108, { color: '#1a1a1a', maxSize: 70 }); cx.restore(); }
      tx.needsUpdate = true; };
    return { obj: g, update() { const ok = fontOK(); const k = ok ? 'f' : 'n'; if (k !== drawn) { drawn = k; draw(ok); } } };
  },

  skystairs65(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 656); const n = o.n ?? 5, sp = o.spread ?? 60, S = o.s ?? 1;
    const stone = M(o.color || '#d9d4c8', { roughness: .85 }), top = M('#6fcf4a', { roughness: .9 }), rail = M('#3a3a40', { metalness: .4, roughness: .5 });
    const ms = [], mt = [];
    for (let k = 0; k < n; k++) {
      const cx0 = (k === 0 ? 0 : (r() - .5) * sp), cz0 = k === 0 ? 0 : -r() * sp * .6, y0 = 6 + r() * 14, R = (3 + r() * 2) * S, turns = 2 + r() * 2, N = Math.round(turns * 26);
      const pts = [];
      for (let j = 0; j < N; j++) { const u = j / N; const a = u * turns * Math.PI * 2 + k; const yy = y0 + u * turns * 7 * S; const x = cx0 + Math.sin(a) * R, z = cz0 + Math.cos(a) * R;
        if (r() < .06) continue; ms.push(MX(x, yy, z, a, 0, S, S, S)); mt.push(MX(x, yy + .2 * S, z, a, 0, S, S, S)); pts.push(new THREE.Vector3(cx0 + Math.sin(a) * (R + 1.1 * S), yy + 1.2 * S, cz0 + Math.cos(a) * (R + 1.1 * S))); }
      if (pts.length > 4) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, .1 * S, 5, false), rail, false, false));
    }
    g.add(inst(new THREE.BoxGeometry(1.0, .35, 2.6), stone, ms)); g.add(inst(new THREE.BoxGeometry(1.0, .08, 2.6), top, mt));
    return { obj: g, update(t) { g.position.y = Math.sin(t * .5) * .3; } };
  },

  doorway65(o = {}) {
    const g = new THREE.Group(); const fm = M(o.frame || '#f4f1ea', { roughness: .7 });
    box(.6, 7.4, .8, fm, -2.1, 3.7, 0, g); box(.6, 7.4, .8, fm, 2.1, 3.7, 0, g); box(4.8, .6, .8, fm, 0, 7.4, 0, g); box(5.4, .3, 1.6, M('#bdb6a6'), 0, .15, 0, g);
    const glowM = new THREE.MeshBasicMaterial({ color: o.glow || '#bfe9ff', transparent: true, opacity: 0 }); const gk = o.noglow ? 0 : .95; const gl = mesh(new THREE.PlaneGeometry(3.6, 7.0), glowM, false, false); gl.position.set(0, 3.6, -.05); g.add(gl);
    const hinge = new THREE.Group(); hinge.position.set(-1.8, 0, .1); g.add(hinge);
    const d = box(3.6, 7.0, .25, M(o.color || '#2b7bf0', { roughness: .7 }), 1.8, 3.6, 0, hinge);
    box(2.6, 2.2, .1, M('#ffffff', { roughness: .7 }), 1.8, 5.0, .15, hinge); box(2.6, 2.2, .1, M('#ffffff', { roughness: .7 }), 1.8, 2.0, .15, hinge);
    sph(.18, M('#ffd23f', { metalness: .6, roughness: .3 }), 3.1, 3.4, .3, hinge, 10);
    return { obj: g, update(t, an = []) { const a = an1(an, 'open', t); const k = a ? prog(a, t, 1.2) : (o.open ? 1 : 0); hinge.rotation.y = -k * 1.7; glowM.opacity = k * gk; } };
  },

  phone65(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? (o.flat ? 2.2 : 1); inner.scale.setScalar(S);
    inner.add(rb(.62, 1.2, .08, .08, M('#16171c', { roughness: .25, metalness: .5 })));
    const { cv, cx, tx } = canvasTex(180, 340); const scr = mesh(new THREE.PlaneGeometry(.56, 1.1), new THREE.MeshBasicMaterial({ map: tx }), false, false); scr.position.z = .045; inner.add(scr);
    const glow = new THREE.PointLight('#9fd0ff', o.flat ? 6 : 3, 6, 1.6); glow.position.z = .6; inner.add(glow);
    if (o.flat) { inner.rotation.x = -Math.PI / 2; inner.position.y = .06 * S; }
    let last = '';
    const draw = (t, talking) => {
      cx.fillStyle = '#10204a'; cx.fillRect(0, 0, 180, 340); cx.fillStyle = '#1d3a7a'; cx.fillRect(0, 230, 180, 110);
      // shirt + star
      cx.fillStyle = '#2b7bf0'; cx.fillRect(30, 238, 120, 102); cx.fillStyle = '#ffd21f'; cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 9 : 22; cx.lineTo(90 + Math.cos(a) * rr, 285 + Math.sin(a) * rr); } cx.fill();
      // head
      cx.fillStyle = '#c58c5c'; cx.fillRect(40, 110, 100, 120); cx.fillStyle = '#5a3a1e'; cx.fillRect(34, 92, 112, 34); for (let i = 0; i < 6; i++) { cx.beginPath(); cx.moveTo(34 + i * 19, 96); cx.lineTo(44 + i * 19, 70 + (i % 2) * 8); cx.lineTo(54 + i * 19, 96); cx.fill(); }
      cx.fillStyle = '#fff'; cx.fillRect(56, 150, 22, 22); cx.fillRect(102, 150, 22, 22); cx.fillStyle = '#111'; cx.fillRect(63, 156, 11, 12); cx.fillRect(109, 156, 11, 12);
      const m = talking ? 4 + Math.abs(Math.sin(t * 17)) * 12 : 3; cx.fillStyle = '#4a1a14'; cx.fillRect(76, 196, 28, m);
      // ui: progress + rec dot
      cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(14, 322, 152, 5); cx.fillStyle = '#ff2a3a'; cx.fillRect(14, 322, 152 * ((t * .07) % 1), 5); cx.beginPath(); cx.arc(18, 18, 6, 0, 7); cx.fill();
      tx.needsUpdate = true;
    };
    return { obj: g, hold: { pos: [0, -.1, .4], rot: [.2, Math.PI, 0] }, update(t, an = []) {
      const ta = an1(an, 'talk', t); const talking = !!(ta && t < ta.t0 + (ta.dur || 99)); const pa = an1(an, 'pop', t);
      const pre = an.find(a => a.n === 'pop'); const sc = pre && t < pre.t0 ? 0 : pa ? Math.max(.001, back(clamp01((t - pa.t0) / (pa.dur || .4)))) : 1; g.scale.setScalar(sc); g.visible = sc > .01;
      const k = Math.round(t * 15) + (talking ? 't' : ''); if (k !== last) { last = k; draw(t, talking); }
    } };
  },

  grass65(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 657); const gm = M('#4ccf3c', { roughness: .8, emissive: '#2a8a20', emissiveIntensity: .2 }); const w = o.w ?? 2;
    for (let i = 0; i < (o.n ?? 14); i++) { const b = box(.06, 1, .06, gm, (r() - .5) * w, 0, (r() - .5) * .5, g); b.geometry.translate(0, .5, 0); b.rotation.z = (r() - .5) * .6; b.scale.y = .4 + r() * .7; }
    return { obj: g, update(t, an = []) { const a = an1(an, 'grow', t); g.scale.y = a ? .2 + .8 * prog(a, t, 1.5) : 1; } };
  },
});
