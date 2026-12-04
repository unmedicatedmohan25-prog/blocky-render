// Ep 18 "papa ki photo" sets (from the user's reference: pastel kitchen with a fridge full of magnets).
// rasoi: Indian family kitchen. Room 20 wide (x -10..10), 15 deep (back wall z = -7.5), front open at z = +7.5, height 9.
//   Back wall: fridge (x -6.2, front face z -5.55), counter + gas stove + steel dabbas (x -2..9), window above counter, clock.
//   Centre: dining table (x 3.2, z 1.2, top y 2.75) with a checked cloth, 2 chairs (left/right), pendant lamp above.
//   Spots: fridge (in front of the fridge, facing it), fridgeSide, table, chairL / chairR (seated, facing the table),
//          counter, center, door (left wall)
//   opts: wall (wallpaper colour), cake (birthday cake on the table), photoX (fridge photo x), lampOn
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';
import { makeProp } from './props.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y ?? x); return t; };

const TX = {};
function wallTex(col) {
  return TX['w' + col] ??= rep(canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 0, 12, h); }
    const r = rng(5); for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h; g.fillStyle = ['#e8524a', '#f2b632', '#7cbf4a'][i % 3]; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#4f8f2f'; g.fillRect(x - 1, y - 11, 2, 6); }
  }), 5, 3);
}
const tileTex = () => TX.tile ??= rep(canvasTex(256, 256, (g, w, h) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#bfe0cf' : '#f6f1e2'; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = 'rgba(90,110,100,.35)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
}), 5, 4);
const backsplash = () => TX.bs ??= rep(canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9ec6e0'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } g.fillStyle = '#3f8fc4'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.beginPath(); g.arc(i * 32 + 16, j * 32 + 16, 4, 0, 7); g.fill(); } }), 8, 1.5);
const checkTex = () => TX.chk ??= rep(canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(226,48,58,.75)'; for (let i = 0; i < 8; i += 2) { g.fillRect(i * 16, 0, 16, h); g.fillRect(0, i * 16, w, 16); } }), 3, 2);

function magnets(g, x0, y0, z, w, h, seed) {
  const r = rng(seed); const C = ['#e8352e', '#ffd21f', '#1fa84a', '#2b7bf0', '#8e44d6', '#ff7ab0'];
  for (let i = 0; i < 7; i++) { const m = rb(.38, .38, .14, .06, M(C[i % C.length], { roughness: .5 })); m.position.set(x0 - w / 2 + .4 + i * (w - .8) / 6, y0 + h / 2 - .35 + (r() - .5) * .25, z); m.rotation.z = (r() - .5) * .4; g.add(m); }
  // kid drawings (sun+house, rainbow, fish)
  const draw = (k) => textPlane(1.25, 1.0, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    if (k === 0) { c.fillStyle = '#ffcf1f'; c.beginPath(); c.arc(W * .25, H * .3, H * .14, 0, 7); c.fill(); c.fillStyle = '#e8352e'; c.fillRect(W * .52, H * .45, W * .3, H * .32); c.beginPath(); c.moveTo(W * .48, H * .47); c.lineTo(W * .67, H * .25); c.lineTo(W * .86, H * .47); c.fill(); c.fillStyle = '#3cba54'; c.fillRect(0, H * .8, W, H * .2); }
    if (k === 1) { ['#e8352e', '#f28c1c', '#ffd21f', '#3cba54', '#2b7bf0'].forEach((cc, i) => { c.strokeStyle = cc; c.lineWidth = H * .07; c.beginPath(); c.arc(W / 2, H * .85, W * .4 - i * H * .07, Math.PI, 0); c.stroke(); }); }
    if (k === 2) { c.fillStyle = '#5fb8ff'; c.fillRect(0, 0, W, H); c.fillStyle = '#f28c1c'; c.beginPath(); c.ellipse(W * .45, H * .5, W * .25, H * .2, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(W * .68, H * .5); c.lineTo(W * .85, H * .3); c.lineTo(W * .85, H * .7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(W * .3, H * .45, H * .04, 0, 7); c.fill(); }
  }, { px: 128 });
  [[x0 - w * .28, y0 - h * .25, 0, .08], [x0 + w * .3, y0 - h * .05, 1, -.06], [x0 - w * .25, y0 + h * .18, 2, .05]].forEach(([x, y, k, rz]) => { const p = draw(k); p.position.set(x, y, z - .02); p.rotation.z = rz; g.add(p); });
}

Object.assign(SETS, {
  rasoi(opts = {}) {
    const g = new THREE.Group(); const W = 20, D = 15, H = 9, zb = -D / 2;
    const fl = mesh(new THREE.PlaneGeometry(W, D + 6), M('#ffffff', { map: tileTex(), roughness: .7 }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.z = 3; g.add(fl);
    const wm = M('#ffffff', { map: wallTex(opts.wall || '#f6e7a6'), roughness: .95 });
    const lowM = M(opts.low || '#7ec9b0', { roughness: .9 });
    const wall = (w, x, z, ry) => { const u = mesh(new THREE.PlaneGeometry(w, H - 2.2), wm, false, true); u.position.set(x, 2.2 + (H - 2.2) / 2, z); u.rotation.y = ry; g.add(u); const l = mesh(new THREE.PlaneGeometry(w, 2.2), lowM, false, true); l.position.set(x, 1.1, z); l.rotation.y = ry; g.add(l); const tr = box(w, .16, .12, M('#ffffff'), x, 2.2, z, g); tr.rotation.y = ry; };
    wall(W, 0, zb, 0); wall(D + 6, -W / 2, 3, Math.PI / 2); wall(D + 6, W / 2, 3, -Math.PI / 2);
    const ce = mesh(new THREE.PlaneGeometry(W, D + 6), M('#e9e4da'), false, false); ce.rotation.x = Math.PI / 2; ce.position.set(0, H, 3); g.add(ce);
    // ---- fridge (mint, rounded) with magnets + drawings
    const fx = -6.2, fz = zb + 1.0;
    const fr = new THREE.Group(); fr.position.set(fx, 0, fz); g.add(fr);
    const frM = M('#a9dcc9', { roughness: .35 });
    const body = rb(3.4, 7.0, 2.0, .3, frM); body.position.y = 3.5; fr.add(body);
    box(3.36, .08, .05, M('#7fb5a2'), 0, 4.9, 1.0, fr);
    for (const y of [3.2, 6.0]) box(.16, 1.3, .2, M('#e9eef0', { metalness: .6, roughness: .3 }), 1.3, y, 1.1, fr);
    magnets(fr, 0, 3.5, 1.08, 3.0, 5.6, 3);
    // cereal box / dabbas on top
    box(.9, 1.3, .5, M('#e8352e'), -.8, 7.65, 0, fr); box(.7, .9, .7, M('#f2c14e'), .6, 7.45, 0, fr);
    // ---- counter along the back wall with gas stove, steel dabbas, cooker
    const cx0 = -2.6, cx1 = 9.4, cw = cx1 - cx0, cmx = (cx0 + cx1) / 2;
    box(cw, 2.6, 2.2, M('#4a8fc8', { roughness: .7 }), cmx, 1.3, zb + 1.1, g);
    for (let i = 0; i < 5; i++) { box(cw / 5 - .2, 2.1, .06, M('#5aa0d8'), cx0 + (i + .5) * cw / 5, 1.25, zb + 2.22, g); sph(.09, M('#d8c070', { metalness: .7 }), cx0 + (i + .5) * cw / 5 + .8, 1.9, zb + 2.28, g, 8); }
    box(cw + .2, .18, 2.4, M('#e8e3d8', { roughness: .4 }), cmx, 2.68, zb + 1.15, g);
    const bsp = mesh(new THREE.PlaneGeometry(cw, 1.8), M('#ffffff', { map: backsplash(), roughness: .4 }), false, true); bsp.position.set(cmx, 3.67, zb + .02); g.add(bsp);
    // stove
    box(2.6, .25, 1.4, M('#2b2d31', { metalness: .5, roughness: .4 }), 4.8, 2.9, zb + 1.1, g);
    for (const s of [-.65, .65]) { const b = mesh(new THREE.TorusGeometry(.32, .07, 8, 18), M('#111', { metalness: .6 })); b.rotation.x = Math.PI / 2; b.position.set(4.8 + s, 3.06, zb + 1.1); g.add(b); }
    const pat = cyl(.6, .55, .7, M('#c9ced6', { metalness: .8, roughness: .25 }), 4.15, 3.4, zb + 1.1, g, 18); void pat;
    // steel dabbas + cooker
    for (let i = 0; i < 4; i++) cyl(.32, .32, .7 + (i % 2) * .25, M('#d0d5dc', { metalness: .8, roughness: .25 }), 0 + i * .8, 3.15 + (i % 2) * .12, zb + .8, g, 14);
    { const ck = new THREE.Group(); ck.position.set(7.8, 2.78, zb + 1.0); g.add(ck); cyl(.55, .5, .9, M('#c9ced6', { metalness: .8, roughness: .25 }), 0, .45, 0, ck, 16); cyl(.2, .2, .25, M('#111'), 0, 1.0, 0, ck, 8); box(1.0, .12, .18, M('#111'), .7, .9, 0, ck); }
    // shelf with jars + window + clock
    box(5.0, .16, .9, M('#a0623a'), 1.0, 6.6, zb + .45, g);
    { const C = ['#e8352e', '#f2b632', '#3cba54', '#ff7a1a', '#8e44d6']; for (let i = 0; i < 5; i++) { cyl(.28, .28, .8, M('#eef6ff', { transparent: true, opacity: .7, roughness: .1 }), -.8 + i * .9, 7.1, zb + .45, g, 12); cyl(.24, .24, .5, M(C[i]), -.8 + i * .9, 7.0, zb + .45, g, 12); } }
    { const wx = 6.3, wy = 5.6, ww = 3.6, wh = 2.6; const pane = mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshStandardMaterial({ color: '#bfe6ff', emissive: '#bfe6ff', emissiveIntensity: .6 }), false, false); pane.position.set(wx, wy, zb + .03); g.add(pane);
      const fm = M('#ffffff'); box(ww + .3, .22, .25, fm, wx, wy + wh / 2, zb + .12, g); box(ww + .3, .22, .4, fm, wx, wy - wh / 2, zb + .15, g); box(.2, wh, .25, fm, wx, wy, zb + .12, g); for (const s of [-1, 1]) box(.2, wh, .25, fm, wx + s * ww / 2, wy, zb + .12, g);
      for (const s of [-1, 1]) box(.9, 3.0, .1, M('#ff9f80', { roughness: 1 }), wx + s * (ww / 2 + .35), wy + .1, zb + .25, g); }
    const clk = makeProp('clockface', { r: .7, speed: .02, rim: '#e8352e' }); clk.obj.position.set(2.3, 7.75, zb + .2); g.add(clk.obj);
    // calendar on the side wall (left)
    { const cal = textPlane(1.6, 2.0, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8352e'; c.fillRect(0, 0, w, h * .3); c.fillStyle = '#cccccc'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) c.fillRect(10 + i * (w - 20) / 5, h * .36 + j * h * .15, (w - 20) / 5 - 6, h * .1); }, { px: 128 }); cal.position.set(-W / 2 + .03, 5.6, -1.2); cal.rotation.y = Math.PI / 2; g.add(cal); }
    // door in the left wall
    { box(.2, 6.4, 3.2, M('#4aa3a0', { roughness: .8 }), -W / 2 + .1, 3.2, 3.6, g); sph(.14, M('#d8c070', { metalness: .7 }), -W / 2 + .3, 3.2, 2.4, g, 8); for (const s of [-1, 1]) box(.3, 6.6, .25, M('#ffffff'), -W / 2 + .15, 3.3, 3.6 + s * 1.7, g); box(.3, .25, 3.6, M('#ffffff'), -W / 2 + .15, 6.6, 3.6, g); }
    // round rug under the table, dining table with checked cloth, chairs
    const tx = 3.2, tz = 1.4;
    { const rg = canvasTex(256, 256, (c, w, h) => { const C = ['#3f6fb8', '#f4f1e8']; for (let i = 6; i >= 0; i--) { c.fillStyle = C[i % 2]; c.beginPath(); c.arc(w / 2, h / 2, (i + 1) * w / 14, 0, 7); c.fill(); } }); const rug = mesh(new THREE.CircleGeometry(4.6, 48), M('#ffffff', { map: rg, roughness: 1 }), false, true); rug.rotation.x = -Math.PI / 2; rug.position.set(tx, .02, tz); g.add(rug); }
    const tbl = new THREE.Group(); tbl.position.set(tx, 0, tz); g.add(tbl);
    box(4.0, .2, 2.4, M('#b07a4a'), 0, 2.65, 0, tbl); for (const sx of [-1.75, 1.75]) for (const sz of [-1.0, 1.0]) box(.2, 2.6, .2, M('#7a4a26'), sx, 1.3, sz, tbl);
    box(4.1, .04, 2.5, M('#ffffff', { map: checkTex(), roughness: 1 }), 0, 2.77, 0, tbl);
    box(.9, .045, 2.6, M('#e2303a'), 0, 2.79, 0, tbl);
    // little flower vase + salt/pepper
    cyl(.22, .16, .7, M('#3f8fc4'), .9, 3.15, -.5, tbl, 10); for (let i = 0; i < 3; i++) sph(.16, M(['#ffd21f', '#ff7ab0', '#ffffff'][i]), .8 + i * .12, 3.75 + (i % 2) * .15, -.5, tbl, 8);
    if (opts.cake) { const ck = makeProp('bdaycake', { lit: opts.cakeLit ?? true }); ck.obj.position.set(-.5, 2.79, .1); tbl.add(ck.obj); }
    const chairs = [];
    for (const [sx, ry] of [[-3.1, Math.PI / 2], [3.1, -Math.PI / 2]]) { const ch = makeProp('chair', { color: '#c0703a' }); ch.obj.position.set(tx + sx, 0, tz); ch.obj.rotation.y = ry; g.add(ch.obj); chairs.push(ch.obj); }
    // pendant lamp
    const lampM = new THREE.MeshStandardMaterial({ color: '#7fd6b8', roughness: .4, side: THREE.DoubleSide });
    { const lg = new THREE.Group(); lg.position.set(tx, H, tz); g.add(lg); cyl(.03, .03, 2.4, M('#222'), 0, -1.2, 0, lg, 6); const sh = mesh(new THREE.ConeGeometry(1.0, .8, 20, 1, true), lampM); sh.position.y = -2.7; lg.add(sh); sph(.26, new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffd98a', emissiveIntensity: 2 }), 0, -2.95, 0, lg, 10); }
    const L1 = new THREE.PointLight('#fff1dc', 26, 30, 1.4); L1.position.set(tx, 6.0, tz + 1); g.add(L1);
    const L2 = new THREE.PointLight('#fff8ee', 14, 30, 1.5); L2.position.set(-5, 6.5, 2); g.add(L2);
    const spots = {
      fridge: { pos: [fx + .2, 0, fz + 3.3], yaw: 180 }, fridgeSide: { pos: [fx + 3.6, 0, fz + 3.0], yaw: -120 },
      table: { pos: [tx, 0, tz + 2.6], yaw: 180 }, chairL: { pos: [tx - 3.0, 0, tz], yaw: 90, seat: 1.42 }, chairR: { pos: [tx + 3.0, 0, tz], yaw: -90, seat: 1.42 },
      counter: { pos: [4.8, 0, zb + 3.4], yaw: 180 }, center: { pos: [-1.5, 0, 3.0] }, door: { pos: [-W / 2 + 1.8, 0, 3.6], yaw: 90 },
    };
    return { group: g, interior: true, spots, chairs, walkZone: { x: [-6, 6], z: [0, 5] },
      setMood(m) { const n = m === 'night' || m === 'glownight'; L1.intensity = n ? 34 : 26; },
      nightLight: { pos: [tx, 6, 6], color: '#ffd9a0', intensity: 12 } };
  },
});
