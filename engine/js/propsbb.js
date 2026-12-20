// Ghar Ka Bigg Boss series: ALL shared props + sets (built 2026-12-20 for ep 74 "bb reentry"; ep 75+ reuse and only add).
// SETS
//  bbhouse   : living_room (room2 + softLight forced) redressed as the "Bigg Boss house": eye logo (steel thali + 2 rotis) on the back
//              wall at [4,5,-6.85], 'GHAR KA BIGG BOSS' plate under it, CCTV cameras on every wall, an open front door with bright
//              light on the back wall at x 10.5 (doorway spot 'entry' [10.5,0,-5.6]), and the TV screen (x 7.47, y 3, z -.5, facing -x)
//              covered by our own screen: opts.tv 'bb' (default: eye + LIVE) or 'game' (a blocky racing game).
//              Room is x -14..14, z -7..17, ceiling 9. Sofa spot 'sofa' (x -5.2, faces +x). Keep cameras at z <= 6.6.
//  bbconfess : bathroom confession room: aqua tiles, back wall z -3, side walls x +-4.5, ceiling 8.5, red plastic stool (spot 'seat'
//              [0,0,0], yaw 0, seat 1.2), glowing 'CONFESSION ROOM' sign on the back wall (y 6.1), bucket + mug, tap, mirror, towel,
//              CCTV in the top-right corner. Camera from the front: e.g. rawc([0.4,3.9,7.2],[0,3.4,0]).
// PROPS
//  bblogo    : the series eye logo on its own (faces +z). o.s scale (1 = ~4 wide). anim pop (scale bounce at t0).
//  bbalert   : red alert beacon (wall/ceiling): dome + spinning reflector + red point light. anim on {dur}: smooth 2 Hz pulse.
//  bbcam     : CCTV camera (faces +z, bracket at its back).
//  controllerbb : black gamepad. Holdable. anim fall {dur}: drops from o.y0 (2.4) to the floor with a bounce + tumble.
//  suitcasebb: pink trolley suitcase, handle up, 'NANI GHAR' tag. o.s
//  dishstack : stack of steel plates + 2 glasses (holdable, two hands look). o.n plates (6).
//  dishpile  : big heap of dirty steel bartan (thalis, glasses, kadhai, patila) in a blue tub. o.s
//  bbdoor    : (ep 75) closed bathroom door on a wall panel + glowing CONFESSION ROOM sign + ANDAR KOI HAI tag (faces +z). o.w
//  baltibb   : (ep 75) blue balti + mug, holdable (hangs below hand). o.s
// EXPRESSIONS added: blush (red face, wavy mouth, blush cheeks), blushsmile (red face, eyes closed, shy smile)
// ACTIONS added: earhold (both hands on ears, small uthak-baithak bob)
import * as THREE from 'three';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { EXPRESSIONS } from './faces.js';
import { ACTIONS } from './poses.js';
import { M, mesh, box, cyl, sph, rng, fitText, canvasTex } from './util.js';

EXPRESSIONS.blush = { eyes: 'dot', brows: 'sad', mouth: 'wavy', extras: ['blush'], tint: '#ff0f2a' };
EXPRESSIONS.blushsmile = { eyes: 'closed', brows: 'up', mouth: 'smile', extras: ['blush'], tint: '#ff0f2a' };
ACTIONS.earhold = (lt) => ({ aR: [-2.6, .78, 0], aL: [-2.6, -.78, 0], neck: [.18, 0, 0], up: [.06, 0, 0], hipY: 2 - .22 * (.5 - .5 * Math.cos(lt * 5)) });

const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
const STEEL = () => M('#dfe4ea', { metalness: .3, roughness: .32 });
const clamp01 = x => Math.min(1, Math.max(0, x));
function board(w, h, draw, { px = 256, glow = 0 } = {}) {
  const cw = Math.round(px * w / h), ch = px; const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: .7, emissive: glow ? '#ffffff' : '#000000', emissiveMap: glow ? tx : null, emissiveIntensity: glow });
  const m = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); let drawn = '';
  const refresh = () => { const k = fontOK() ? 'f' : 'n'; if (k === drawn) return; c.clearRect(0, 0, cw, ch); draw(c, cw, ch); tx.needsUpdate = true; drawn = k; };
  refresh(); return { m, refresh };
}
const FT = (c, lines, w, h, o = {}) => fitText(c, lines, w, h, { font: "'BS Black'", ...o });

// ---------------------------------------------------------------- the eye logo: two rotis = eyelids, steel thali = iris
function rotiDisc(R, seed) {
  const t = canvasTex(256, 256, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#f3d79a'); gr.addColorStop(1, '#d9a85a');
    c.fillStyle = gr; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); const r = rng(seed);
    for (let i = 0; i < 26; i++) { c.fillStyle = r() < .5 ? 'rgba(120,62,20,.75)' : 'rgba(160,90,35,.6)'; c.beginPath(); c.ellipse(30 + r() * 196, 30 + r() * 196, 4 + r() * 12, 3 + r() * 8, r() * 3, 0, 7); c.fill(); }
  });
  const m = mesh(new THREE.CylinderGeometry(R, R, .1, 40), [M('#d9a85a', { roughness: 1 }), M('#ffffff', { map: t, roughness: 1 }), M('#d9a85a', { roughness: 1 })]);
  m.rotation.x = Math.PI / 2; return m;
}
function eyeLogo(s = 1) {
  const g = new THREE.Group(); const R = 1.25 * s;
  const top = rotiDisc(R, 3); top.position.set(0, .62 * R, 0); g.add(top);
  const bot = rotiDisc(R, 9); bot.position.set(0, -.62 * R, -.02); g.add(bot);
  const plate = mesh(new THREE.CylinderGeometry(.62 * R, .62 * R, .08, 40), STEEL()); plate.rotation.x = Math.PI / 2; plate.position.z = .12; g.add(plate);
  const rim = mesh(new THREE.TorusGeometry(.62 * R, .06 * s, 8, 40), M('#c9cfd6', { metalness: .3, roughness: .3 })); rim.position.z = .17; g.add(rim);
  const pup = mesh(new THREE.CylinderGeometry(.27 * R, .27 * R, .06, 32), M('#1b2a6b', { roughness: .5 })); pup.rotation.x = Math.PI / 2; pup.position.z = .2; g.add(pup);
  const gl = mesh(new THREE.CylinderGeometry(.08 * R, .08 * R, .04, 16), EM('#ffffff', .6)); gl.rotation.x = Math.PI / 2; gl.position.set(.1 * R, .1 * R, .25); g.add(gl);
  return g;
}
function cctv() {
  const g = new THREE.Group(); const wht = M('#f2f2f0', { roughness: .5 });
  box(.5, .5, .12, M('#555'), 0, 0, -.06, g); box(.12, .12, .5, M('#555'), 0, 0, .2, g);
  const body = new THREE.Group(); body.position.set(0, -.15, .55); body.rotation.x = .35; g.add(body);
  box(.55, .5, 1.2, wht, 0, 0, 0, body); box(.65, .1, 1.35, wht, 0, .3, .05, body);
  cyl(.17, .17, .1, M('#111', { roughness: .2 }), 0, 0, .62, body, 16).rotation.x = Math.PI / 2;
  sph(.05, EM('#ff2020', 2), .18, .14, .62, body, 8);
  return g;
}
function bbScreen(w, h, mode = 'bb') {
  return board(w, h, (c, W, H) => {
    if (mode === 'game') {
      const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#5ec8ff'); gr.addColorStop(.55, '#bfe9ff'); gr.addColorStop(.55, '#3fae4a'); gr.addColorStop(1, '#2c8a37'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.fillStyle = '#555b66'; c.beginPath(); c.moveTo(W * .44, H * .55); c.lineTo(W * .56, H * .55); c.lineTo(W * .9, H); c.lineTo(W * .1, H); c.fill();
      c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) c.fillRect(W * .495, H * (.6 + i * .1), W * .01, H * .05);
      c.fillStyle = '#e8352e'; c.fillRect(W * .43, H * .76, W * .14, H * .12); c.fillStyle = '#222'; c.fillRect(W * .44, H * .86, W * .03, H * .04); c.fillRect(W * .53, H * .86, W * .03, H * .04);
      c.fillStyle = '#ffdc1f'; c.font = `900 ${H * .1}px 'BS Black'`; c.fillText('LAP 2/3', W * .04, H * .13); c.textAlign = 'right'; c.fillText('1st', W * .96, H * .13); return;
    }
    c.fillStyle = '#0d0d14'; c.fillRect(0, 0, W, H);
    const cx = W * .5, cy = H * .44, r = H * .26;
    c.fillStyle = '#e2b062'; for (const dy of [-.62, .62]) { c.beginPath(); c.arc(cx, cy + dy * r, r, 0, 7); c.fill(); }
    c.fillStyle = '#dfe4ea'; c.beginPath(); c.arc(cx, cy, r * .62, 0, 7); c.fill(); c.fillStyle = '#1b2a6b'; c.beginPath(); c.arc(cx, cy, r * .27, 0, 7); c.fill();
    c.fillStyle = '#e8202a'; c.beginPath(); c.arc(W * .07, H * .1, H * .035, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = `900 ${H * .07}px 'BS Black'`; c.fillText('LIVE', W * .1, H * .125);
    c.save(); c.translate(W * .1, H * .78); FT(c, ['GHAR KA BIGG BOSS'], W * .8, H * .16, { color: '#ffd21f', maxSize: 90 }); c.restore();
  }, { px: 240, glow: .7 });
}

// ---------------------------------------------------------------- SET: Bigg Boss house (living room redressed)
SETS.bbhouse = function (opts = {}) {
  const s = SETS.living_room({ ...opts, softLight: true, room2: true }); const g = s.group; const ref = [];
  const logo = eyeLogo(1.25); logo.position.set(4, 5.1, -6.8); g.add(logo);
  const plate = board(4.4, .8, (c, w, h) => { c.fillStyle = '#14141c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd21f'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); FT(c, ['GHAR KA BIGG BOSS'], w * .9, h * .8, { color: '#ffd21f', maxSize: 80 }); }, { px: 120, glow: .5 });
  plate.m.position.set(4, 2.35, -6.86); g.add(plate.m); ref.push(plate);
  for (const [x, y, z, yaw] of [[-13.3, 7.9, -6.5, 40], [13.3, 7.9, -6.5, -40], [-13.6, 7.9, 6, 95], [13.6, 7.9, 6, -95], [-6, 8.3, -6.6, 15]]) {
    const c = cctv(); c.position.set(x, y, z); c.rotation.y = yaw * Math.PI / 180; g.add(c);
  }
  // front door on the back wall at x 10.5, open, bright outside
  const D = new THREE.Group(); D.position.set(10.5, 0, -6.94); g.add(D); const wood = M('#7a4a2a', { roughness: .8 });
  box(.35, 6.4, .3, wood, -1.65, 3.2, 0, D); box(.35, 6.4, .3, wood, 1.65, 3.2, 0, D); box(3.65, .35, .3, wood, 0, 6.4, 0, D);
  const out = mesh(new THREE.PlaneGeometry(3.0, 6.2), new THREE.MeshBasicMaterial({ color: '#fff3d6' }), false, false); out.position.set(0, 3.1, -.05); D.add(out);
  const leaf = new THREE.Group(); leaf.position.set(-1.5, 0, .1); leaf.rotation.y = 1.25; D.add(leaf); box(3.0, 6.1, .2, M('#a0522d', { roughness: .7 }), 1.5, 3.05, 0, leaf);
  sph(.14, M('#d4a531', { metalness: .5, roughness: .3 }), 2.6, 3.0, .18, leaf, 10);
  const tv = bbScreen(4.3, 2.4, opts.tv || 'bb'); tv.m.position.set(7.47, 3.0, -.5); tv.m.rotation.y = -Math.PI / 2; g.add(tv.m); ref.push(tv);
  s.spots = { ...s.spots, entry: { pos: [10.5, 0, -5.4], yaw: 0 }, logo: { pos: [4, 0, -5.4], yaw: 0 } };
  const um = s.update; s.update = (t) => { for (const b of ref) b.refresh(); um?.(t); };
  // boards redraw after the font loads even if the engine never calls set.update
  for (const b of ref) b.m.onBeforeRender = () => b.refresh();
  return s;
};

// ---------------------------------------------------------------- SET: confession room (the bathroom)
SETS.bbconfess = function (opts = {}) {
  const g = new THREE.Group();
  const tile = (base, grout, rep) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = grout; c.fillRect(0, 0, w, h); c.fillStyle = base; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) c.fillRect(x * 64 + 3, y * 64 + 3, 58, 58); c.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) c.fillRect(x * 64 + 8, y * 64 + 8, 18, 6); }, { repeat: rep });
  const wallM = (w, h) => { const t = tile(opts.tile || '#9fd8e0', '#e8f2f2', 1); t.repeat.set(w / 1.6, h / 1.6); return M('#ffffff', { map: t, roughness: .45 }); };
  const W = 9, H = 8.5, Z0 = -3, Z1 = 14;
  const back = mesh(new THREE.PlaneGeometry(W, H), wallM(W, H), false, true); back.position.set(0, H / 2, Z0); g.add(back);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(Z1 - Z0, H), wallM(Z1 - Z0, H), false, true); sw.position.set(sx * W / 2, H / 2, (Z0 + Z1) / 2); sw.rotation.y = -sx * Math.PI / 2; g.add(sw); }
  const ft = tile('#f2f2ee', '#c9c9c4', 1); ft.repeat.set(W / 1.2, (Z1 - Z0) / 1.2);
  const fl = mesh(new THREE.PlaneGeometry(W, Z1 - Z0), M('#ffffff', { map: ft, roughness: .6 }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, (Z0 + Z1) / 2); g.add(fl);
  const ce = mesh(new THREE.PlaneGeometry(W, Z1 - Z0), new THREE.MeshBasicMaterial({ color: '#e9efef' })); ce.rotation.x = Math.PI / 2; ce.position.set(0, H, (Z0 + Z1) / 2); g.add(ce);
  // sign
  const sg = board(4.2, .95, (c, w, h) => { c.fillStyle = '#16121c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff3045'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10); FT(c, ['CONFESSION ROOM'], w * .9, h * .75, { color: '#ff4a5c', maxSize: 80 }); }, { px: 130, glow: .9 });
  sg.m.position.set(0, 6.15, Z0 + .03); g.add(sg.m); sg.m.onBeforeRender = () => sg.refresh();
  // stool
  const red = M('#e0302a', { roughness: .5 }); box(1.5, .14, 1.5, red, 0, 1.1, 0, g); for (const [x, z] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) box(.16, 1.05, .16, red, x, .52, z, g);
  // bucket + mug, tap
  cyl(.75, .6, 1.4, M('#2d6fd8', { roughness: .45 }), 2.7, .7, -1.6, g, 24); cyl(.72, .72, .05, M('#3a8ad8'), 2.7, 1.3, -1.6, g, 24);
  const mug = new THREE.Group(); mug.position.set(2.7, 1.45, -1.6); g.add(mug); cyl(.28, .24, .5, M('#ff9a1f', { roughness: .5 }), 0, .1, 0, mug, 16); box(.1, .35, .1, M('#ff9a1f'), .33, .15, 0, mug);
  const tap = new THREE.Group(); tap.position.set(2.7, 2.6, Z0 + .05); g.add(tap); cyl(.08, .08, .5, STEEL(), 0, 0, .25, tap, 10).rotation.x = Math.PI / 2; cyl(.07, .07, .3, STEEL(), 0, -.15, .48, tap, 10); box(.3, .08, .08, STEEL(), 0, .15, .2, tap);
  // mirror + towel
  box(1.6, 2.0, .08, M('#c9a24a', { metalness: .3, roughness: .4 }), -2.5, 4.6, Z0 + .05, g); const mi = mesh(new THREE.PlaneGeometry(1.4, 1.8), M('#cfe6f0', { metalness: .2, roughness: .08 })); mi.position.set(-2.5, 4.6, Z0 + .1); g.add(mi);
  sph(.1, STEEL(), -4.45, 5.2, 2.0, g, 8); box(.08, 2.0, 1.1, M('#ffcc33', { roughness: 1 }), -4.4, 4.2, 2.0, g);
  const cam = cctv(); cam.position.set(4.25, 7.6, -2.75); cam.rotation.y = -.75; g.add(cam);
  const L = new THREE.PointLight('#fff6ea', 34, 30, 1.4); L.position.set(0, 7.6, 3.5); g.add(L);
  return {
    group: g, interior: true, spots: { seat: { pos: [0, 0, 0], yaw: 0, seat: 1.2 }, center: { pos: [0, 0, 2] } }, walkZone: null, crowd: null,
    setMood() {}, nightLight: { pos: [0, 6, 4], color: '#6b8cff', intensity: 10 },
  };
};

Object.assign(PROPS, {
  bblogo(o = {}) {
    const g = new THREE.Group(); const L = eyeLogo(o.s ?? 1); g.add(L);
    return { obj: g, update(t, an = []) { let k = 1; for (const a of an) if (a.n === 'pop' && t >= a.t0) { const u = (t - a.t0) / (a.dur || .5); if (u < 1) k = 1 + .18 * Math.sin(u * Math.PI) * (1 - u * .4); } L.scale.setScalar(k); } };
  },
  bbalert(o = {}) {
    const g = new THREE.Group(); box(.9, .3, .9, M('#333'), 0, -.15, 0, g);
    const domeM = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: .25, transparent: true, opacity: .9, roughness: .3 });
    const dome = sph(.48, domeM, 0, .2, 0, g, 18); dome.scale.y = 1.2;
    const refl = new THREE.Group(); refl.position.y = .2; g.add(refl); box(.5, .4, .06, EM('#ffd0d0', .5), 0, 0, 0, refl);
    const PL = new THREE.PointLight('#ff2020', 0, o.range || 22, 1.5); PL.position.set(0, .2, .6); g.add(PL);
    return { obj: g, update(t, an = []) {
      let p = 0; for (const a of an) if (a.n === 'on' && t >= a.t0 && t <= a.t0 + (a.dur || 2)) { const lt = t - a.t0; p = Math.max(p, (.5 - .5 * Math.cos(lt * Math.PI * 4)) * clamp01(lt / .08)); refl.rotation.y = lt * 9; }
      domeM.emissiveIntensity = .25 + 2.2 * p; PL.intensity = (o.power || 30) * p; } };
  },
  // ep 75: closed bathroom door on its own wall panel (faces +z, stand it ~0.3 in front of a wall). Red glowing CONFESSION ROOM sign
  // above, warm light leaking under the door, small 'ANDAR KOI HAI' tag. o.w panel width (6), o.wall colour.
  bbdoor(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 6, H = 8.2; const wood = M('#7a4a2a', { roughness: .8 });
    box(W, H, .25, M(o.wall || '#f1e6cf', { roughness: .9 }), 0, H / 2, -.15, g);
    box(.3, 6.3, .35, wood, -1.6, 3.15, 0, g); box(.3, 6.3, .35, wood, 1.6, 3.15, 0, g); box(3.5, .3, .35, wood, 0, 6.3, 0, g);
    box(2.9, 6.0, .18, M('#4aa3d8', { roughness: .6 }), 0, 3.12, .02, g);
    for (const [y, h] of [[4.6, 2.2], [1.7, 2.6]]) box(2.3, h, .05, M('#3d8fc2', { roughness: .6 }), 0, y, .13, g);
    sph(.15, M('#d4a531', { metalness: .5, roughness: .3 }), 1.1, 3.0, .2, g, 10);
    const gap = mesh(new THREE.PlaneGeometry(2.9, .12), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), false, false); gap.position.set(0, .06, .13); g.add(gap);
    const sg = board(3.6, .8, (c, w, h) => { c.fillStyle = '#16121c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff3045'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10); FT(c, ['CONFESSION ROOM'], w, h, { color: '#ff3a4c', maxSize: 120 }); }, { glow: 1.2 });
    sg.m.position.set(0, 7.0, .05); g.add(sg.m); sg.m.onBeforeRender = () => sg.refresh();
    const tg = board(1.4, .45, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c40018'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6); FT(c, ['ANDAR KOI HAI'], w, h, { color: '#c40018', maxSize: 90 }); });
    tg.m.position.set(0, 5.4, .17); g.add(tg.m); tg.m.onBeforeRender = () => tg.refresh();
    const L = new THREE.PointLight('#ff3045', 5, 6, 2); L.position.set(0, 7.0, .8); g.add(L);
    return { obj: g };
  },
  // ep 75: blue plastic balti with a steel handle and an orange mug inside. Holdable (hangs below the hand). o.s
  baltibb(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    cyl(.62 * S, .48 * S, 1.1 * S, M('#2d6fd8', { roughness: .45 }), 0, .55 * S, 0, g, 22); cyl(.6 * S, .6 * S, .04 * S, M('#7fb4ee'), 0, 1.0 * S, 0, g, 22);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.6 * S, .035 * S, 6, 20, Math.PI), STEEL()); hd.position.y = 1.1 * S; g.add(hd);
    cyl(.22 * S, .2 * S, .4 * S, M('#ff9a1f', { roughness: .5 }), .15 * S, 1.05 * S, 0, g, 12);
    return { obj: g, hold: { pos: [0, -1.75 * S, 0], rot: [0, 0, 0] } };
  },
  bbcam(o = {}) { const g = new THREE.Group(); g.add(cctv()); return { obj: g }; },
  controllerbb(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const blk = M('#1c1d22', { roughness: .45 });
    box(1.0, .2, .55, blk, 0, 0, 0, inner); for (const sx of [-1, 1]) { const gp = cyl(.2, .16, .55, blk, sx * .45, -.02, .2, inner, 12); gp.rotation.x = Math.PI / 2 - .3; }
    for (const [x, z, c] of [[.32, -.08, '#3cba54'], [.42, 0, '#e8352e'], [.32, .08, '#2b7bf0'], [.22, 0, '#f4c542']]) cyl(.045, .045, .06, EM(c, .3), x, .12, z, inner, 10);
    box(.22, .05, .07, M('#444'), -.32, .12, 0, inner); box(.07, .05, .22, M('#444'), -.32, .12, 0, inner);
    for (const sx of [-1, 1]) cyl(.07, .07, .08, M('#333'), sx * .12, .13, .12, inner, 10);
    const y0 = o.y0 ?? 2.4; inner.position.y = o.fallAnim ? y0 : 0;
    return { obj: g, hold: { pos: [0, -.15, .35], rot: [-1.2, 0, 0] }, update(t, an = []) {
      const a = an.find(q => q.n === 'fall'); if (!a) return; const d = a.dur || .7;
      if (t < a.t0) { inner.position.y = y0; inner.rotation.set(0, 0, 0); return; }
      const u = (t - a.t0) / d; let y, r;
      if (u < .6) { const v = u / .6; y = y0 * (1 - v * v); r = v * 2.2; }
      else if (u < 1) { const v = (u - .6) / .4; y = .45 * 4 * v * (1 - v); r = 2.2 + v * 1.3; }
      else { y = 0; r = 3.5; }
      inner.position.y = y + .1; inner.rotation.set(r * .6, r * .3, r); if (u >= 1) inner.rotation.set(0, .5, 0);
    } };
  },
  suitcasebb(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const pk = M(o.color || '#ff5fa2', { roughness: .45 });
    box(1.7 * S, 2.3 * S, .9 * S, pk, 0, 1.4 * S, 0, g); for (const dx of [-.45, 0, .45]) box(.08 * S, 2.25 * S, .95 * S, M('#e0418a'), dx * S, 1.4 * S, 0, g);
    for (const sx of [-1, 1]) { cyl(.14 * S, .14 * S, .12 * S, M('#222'), sx * .65 * S, .15 * S, .35 * S, g, 12).rotation.z = Math.PI / 2; cyl(.14 * S, .14 * S, .12 * S, M('#222'), sx * .65 * S, .15 * S, -.35 * S, g, 12).rotation.z = Math.PI / 2; }
    for (const sx of [-1, 1]) box(.08 * S, 1.3 * S, .08 * S, M('#9aa0a8', { metalness: .3 }), sx * .45 * S, 3.2 * S, -.3 * S, g); box(1.0 * S, .14 * S, .14 * S, M('#333'), 0, 3.85 * S, -.3 * S, g);
    const tag = board(.8 * S, .45 * S, (c, w, h) => { c.fillStyle = '#fff6c8'; c.fillRect(0, 0, w, h); FT(c, ['NANI GHAR'], w * .9, h * .7, { color: '#c4122e', maxSize: 60 }); }, { px: 90 });
    tag.m.position.set(.3 * S, 1.9 * S, .46 * S); tag.m.rotation.z = -.15; g.add(tag.m);
    return { obj: g, update() { tag.refresh(); } };
  },
  // ep 74 v2: phone charger (white brick + 2 prongs + dangling cable), holdable, cartoon-big. o.s (1.5)
  chargerbb(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); inner.scale.setScalar(o.s ?? 1.5); g.add(inner);
    const W = M('#f6f6f2', { roughness: .4 });
    box(.42, .52, .3, W, 0, 0, 0, inner); box(.3, .06, .2, M('#d8d8d2'), 0, .28, 0, inner);
    for (const x of [-.09, .09]) box(.04, .2, .07, M('#c9ccd2', { metalness: .6, roughness: .3 }), x, .4, 0, inner);
    let y = -.26; for (let i = 0; i < 6; i++) { const seg = cyl(.03, .03, .2, W, Math.sin(i * .9) * .08, y - .1, 0, inner, 8); seg.rotation.z = Math.cos(i * .9) * .35; y -= .19; }
    box(.09, .16, .06, W, 0, y - .08, 0, inner);
    return { obj: g, hold: { pos: [0, -.1, .45], rot: [0, 0, 0] } };
  },
  dishstack(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 6;
    for (let i = 0; i < n; i++) { const p = cyl(.62, .5, .07, STEEL(), (i % 2 ? .03 : -.03), i * .085, 0, g, 24); p.castShadow = false; }
    for (const x of [-.25, .25]) cyl(.17, .14, .45, STEEL(), x, n * .085 + .22, 0, g, 14);
    return { obj: g, hold: { pos: [0, -.25, .55], rot: [0, 0, 0] } };
  },
  dishpile(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const r = rng(74);
    cyl(1.7 * S, 1.4 * S, .9 * S, M('#2d6fd8', { roughness: .5 }), 0, .45 * S, 0, g, 28);
    for (let i = 0; i < 16; i++) { const p = cyl(.6 * S, .48 * S, .07 * S, STEEL(), (r() - .5) * 1.8 * S, (.95 + i * .1) * S, (r() - .5) * 1.4 * S, g, 20); p.rotation.set((r() - .5) * 1.1, 0, (r() - .5) * 1.1); }
    for (let i = 0; i < 6; i++) cyl(.16 * S, .13 * S, .45 * S, STEEL(), (r() - .5) * 1.6 * S, (1.6 + r() * .9) * S, (r() - .5) * 1.2 * S, g, 12).rotation.set((r() - .5) * 1.6, 0, (r() - .5) * 1.6);
    const k = mesh(new THREE.SphereGeometry(.85 * S, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#3a3a40', { roughness: .4, side: THREE.DoubleSide })); k.position.set(.3 * S, 2.6 * S, -.1 * S); k.rotation.z = .5; g.add(k);
    cyl(.55 * S, .55 * S, .8 * S, STEEL(), -.6 * S, 2.4 * S, .2 * S, g, 20).rotation.z = -.4;
    return { obj: g };
  },
});
