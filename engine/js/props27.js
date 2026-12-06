// Ep 37 "63 बार" props + sets. Look ref: craftee "63 Rejections 🚫" (DfQ-qYIsboU): school corridor with orange lockers
// (use sets7 school, opts.locker '#ff7a2f'), a cream wall covered in dark-navy tally marks ("63 TIMES"), a warm library
// (wood bookshelves full of books, green carpet, wooden tables, green hanging lamps), gym, a grey rainy day with an
// umbrella, and the red-brick back of the gym with a blue door at the top of concrete steps (she sits there, eyes red).
//
// SETS.library : room x -10..10, back wall z -8, open front. Shelves on the back + side walls, green carpet,
//                long wood table (top 2.15) at z -1.2 with chairs on its far side (seat 1.25, facing +z).
//                spots: seatA [-2.2,0,-3.1] (sit, faces +z), seatB [2.2,0,-3.1], center [0,0,2.5], aisle [-6,0,1] (faces +x),
//                       door [7.5,0,3] (faces -x), behind [0,0,-5.6]. opts.near:false drops the near-side chairs.
// SETS.gymback : outdoor; red-brick wall (z -6) with a blue double door on a landing at the top of 3 concrete steps,
//                metal handrails, grass, trees, bushes. spots: stairs [0,0,-4.4] (sit on step 2, seat .84, faces +z),
//                front [0,0,1.5] (faces -z toward the stairs), left [-4,0,0], right [4,0,0]
// tallywall    : cream board covered in navy tally marks (o.n total, default 63; o.w/o.h size). anim count {from, dur}:
//                marks appear one by one from `from` to n over dur. Faces +z.
// umbrella     : open umbrella over a cast member (follow: cast name). o.color canopy colour. anims: off
// lunchbox     : steel tiffin (2 tiers) for a table top
import * as THREE from 'three';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex } from './util.js';

const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y ?? x); return t; };
function plane(g, w, h, mat, x, y, z, ry = 0, rx = 0) { const p = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; }
const TX = {};
const BOOKC = ['#c0392b', '#2e86de', '#27ae60', '#f1c40f', '#8e44ad', '#e67e22', '#16a085', '#d35400', '#2c3e50', '#e84393', '#f5f0e1', '#7f8c8d'];
const shelfTex = (seed) => TX['sh' + seed] ??= canvasTex(256, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = '#7a4a22'; g.fillRect(0, 0, w, h);
  const rows = 5, rh = h / rows;
  for (let k = 0; k < rows; k++) {
    const y0 = k * rh + 14, y1 = (k + 1) * rh - 10; g.fillStyle = '#4a2a12'; g.fillRect(12, y0, w - 24, y1 - y0);
    let x = 14; while (x < w - 18) {
      const bw = 10 + r() * 12, bh = (y1 - y0) * (.72 + r() * .26); if (x + bw > w - 14) break;
      if (r() < .08) { x += bw * 1.4; continue; }
      g.fillStyle = BOOKC[(r() * BOOKC.length) | 0]; g.fillRect(x, y1 - bh, bw - 1.5, bh);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y1 - bh * .8, bw - 5, 3); g.fillRect(x + 2, y1 - bh * .3, bw - 5, 3);
      x += bw;
    }
    g.fillStyle = '#a8703a'; g.fillRect(0, (k + 1) * rh - 10, w, 12);
  }
  g.fillStyle = '#a8703a'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); g.fillRect(0, 0, w, 14);
});
function shelves(g, len, x, z, ry, H, seed) {
  const n = Math.round(len / 2.6);
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * 2.6; const m = new THREE.MeshStandardMaterial({ map: shelfTex(seed + i % 5), roughness: .85 });
    const b = mesh(new THREE.BoxGeometry(2.6, H, .9), [M('#6b3f1c'), M('#6b3f1c'), M('#8a5a2b'), M('#6b3f1c'), m, M('#6b3f1c')]);
    b.position.set(x + Math.cos(ry) * off, H / 2, z - Math.sin(ry) * off); b.rotation.y = ry; g.add(b);
  }
}
const carpet = () => TX.cp ??= canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2f7d4a'; g.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,70,40' : '70,150,90'},.25)`; g.fillRect(r() * w, r() * h, 2, 2); } });
const bricks = () => TX.br ??= canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, w, h); const r = rng(7); const bh = 32, bw = 64;
  for (let y = 0, k = 0; y < h; y += bh, k++) for (let x = (k % 2) * -bw / 2; x < w; x += bw) { const s = r() * 30 - 15; g.fillStyle = `rgb(${178 + s | 0},${58 + s * .5 | 0},${44 + s * .4 | 0})`; g.fillRect(x + 3, y + 3, bw - 6, bh - 6); }
});
function chair(g, x, z, ry, col = '#b97a3e') {
  const c = new THREE.Group(); const m = M(col, { roughness: .7 }), dk = M('#7c4b22');
  box(1.5, .16, 1.4, m, 0, 1.17, 0, c); box(1.5, 1.7, .14, m, 0, 2.0, -.66, c);
  for (const sx of [-.65, .65]) for (const sz of [-.6, .6]) box(.14, 1.1, .14, dk, sx, .55, sz, c);
  c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); return c;
}
function table(g, x, z, w, d) {
  const t = new THREE.Group(); const m = M('#d49a55', { roughness: .55 }), dk = M('#8a5a2b');
  box(w, .2, d, m, 0, 2.05, 0, t); box(w - .3, .3, d - .3, dk, 0, 1.8, 0, t);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.24, 1.95, .24, dk, sx * (w / 2 - .3), .97, sz * (d / 2 - .3), t);
  t.position.set(x, 0, z); g.add(t); return t;
}
function lamp(g, x, y, z) {
  cyl(.03, .03, 1.6, M('#222'), x, y + .8, z, g, 6);
  const sh = mesh(new THREE.CylinderGeometry(.35, 1.0, .7, 18, 1, true), M('#1f8f3a', { side: THREE.DoubleSide, roughness: .4 })); sh.position.set(x, y, z); g.add(sh);
  const b = sph(.22, new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff1c0', emissiveIntensity: 2 }), x, y - .3, z, g, 10); b.castShadow = false;
}
function tree(g, x, z, s = 1) {
  cyl(.35 * s, .45 * s, 3.2 * s, M('#7a4e2a'), x, 1.6 * s, z, g, 10);
  const lm = M('#3e9a3a', { roughness: .9 }), lm2 = M('#4fb348', { roughness: .9 });
  sph(2.1 * s, lm, x, 4.6 * s, z, g, 14); sph(1.5 * s, lm2, x - 1.1 * s, 4.1 * s, z + .6 * s, g, 12); sph(1.5 * s, lm2, x + 1.2 * s, 4.3 * s, z + .3 * s, g, 12);
}

Object.assign(SETS, {
  library(opts = {}) {
    const g = new THREE.Group(); const W = 20, H = 9.4, zb = -8, zf = 30;
    plane(g, W, zf - zb, M('#ffffff', { map: rep(carpet(), 8, 14), roughness: 1 }), 0, 0, (zb + zf) / 2, 0, -Math.PI / 2);
    const wall = M(opts.wall || '#e9d3ac', { roughness: .9 });
    plane(g, W, H, wall, 0, H / 2, zb); for (const s of [-1, 1]) plane(g, zf - zb, H, wall, s * W / 2, H / 2, (zb + zf) / 2, -s * Math.PI / 2);
    plane(g, W, zf - zb, M('#f1e6d0'), 0, H, (zb + zf) / 2, 0, Math.PI / 2);
    shelves(g, 18.2, 0, zb + .5, 0, 7.6, 11);
    shelves(g, 15.6, -W / 2 + .5, 0, Math.PI / 2, 7.6, 21);
    shelves(g, 15.6, W / 2 - .5, 0, -Math.PI / 2, 7.6, 31);
    table(g, 0, -1.2, 7.4, 2.6);
    chair(g, -2.2, -3.1, 0); chair(g, 2.2, -3.1, 0);
    if (opts.near !== false) { chair(g, -2.2, .7, Math.PI); chair(g, 2.2, .7, Math.PI); }
    for (const x of [-4, 0, 4]) lamp(g, x, H - 2.2, -1.2);
    const L1 = new THREE.PointLight('#ffe6b8', 40, 30, 1.3); L1.position.set(0, 6, 1); g.add(L1);
    const L2 = new THREE.PointLight('#ffe6b8', 18, 24, 1.3); L2.position.set(0, 5.5, -5.5); g.add(L2);
    const spots = { seatA: { pos: [-2.2, 0, -3.1], yaw: 0, seat: 1.25 }, seatB: { pos: [2.2, 0, -3.1], yaw: 0, seat: 1.25 },
      center: { pos: [0, 0, 2.5] }, aisle: { pos: [-6, 0, 1], yaw: 90 }, door: { pos: [7.5, 0, 3], yaw: -90 }, behind: { pos: [0, 0, -5.6] } };
    return { group: g, interior: true, spots, walkZone: { x: [-8, 8], z: [-6, 6] }, setMood() { } };
  },

  gymback(opts = {}) {
    const g = new THREE.Group(); const zw = -6;
    plane(g, 160, 160, M('#5fae45', { roughness: 1 }), 0, 0, 0, 0, -Math.PI / 2);
    plane(g, 8, 40, M('#bdbab2', { roughness: .95 }), 0, .01, 14, 0, -Math.PI / 2);
    const bm = new THREE.MeshStandardMaterial({ map: rep(bricks(), 7, 4), roughness: .9 });
    box(34, 15, 1, bm, 0, 7.5, zw - .5, g);
    box(34.4, .5, 1.3, M('#8f8a80'), 0, 15, zw - .5, g);
    const cm = M('#b9b6ae', { roughness: .9 }), ce = M('#a19e96');
    box(6.4, 1.26, 1.6, cm, 0, .63, zw + .8, g);
    for (let k = 0; k < 3; k++) box(6.4, .42 * (3 - k), 1.0, k % 2 ? cm : ce, 0, .21 * (3 - k), zw + 2.1 + k * 1.0, g);
    box(4.0, 7.0, .3, M('#f4f4f4'), 0, 1.26 + 3.5, zw + .02, g);
    for (const s of [-1, 1]) {
      box(1.7, 6.5, .3, M('#1f4fa3', { roughness: .5 }), s * .9, 1.26 + 3.25, zw + .12, g);
      box(.8, 1.6, .05, M('#bcd8f2', { roughness: .2 }), s * .9, 1.26 + 4.8, zw + .3, g);
      box(.14, .5, .12, M('#d9d9d9', { metalness: .7 }), s * .2, 1.26 + 2.4, zw + .32, g);
    }
    const rm = M('#3a3d44', { metalness: .6, roughness: .4 });
    for (const s of [-1, 1]) {
      for (const z of [zw + .3, zw + 1.6, zw + 3.9]) cyl(.07, .07, 2.4, rm, s * 3.3, (z < zw + 1.7 ? 1.26 : .42) + 1.2, z, g, 8);
      const top = box(.12, .12, 4.2, rm, s * 3.3, 2.8, zw + 2.2, g); top.rotation.x = .2;
    }
    for (const x of [-9, 9]) { box(3, 2, .2, M('#f4f4f4'), x, 10.5, zw + .02, g); box(2.6, 1.6, .1, M('#9cc7e8', { roughness: .2 }), x, 10.5, zw + .12, g); }
    tree(g, -11, -1, 1.2); tree(g, 12, 0, 1.1); tree(g, -18, -3, 1.3); tree(g, 19, -2, 1.2);
    for (const [x, z] of [[-6, -4.6], [6, -4.6], [-7.2, -4.8], [7.4, -4.8]]) sph(1.1, M('#3f8f34'), x, .7, z, g, 12);
    const spots = { stairs: { pos: [0, 0, zw + 1.6], yaw: 0, seat: .84 }, front: { pos: [0, 0, 1.5], yaw: 180 }, left: { pos: [-4, 0, 0] }, right: { pos: [4, 0, 0] } };
    return { group: g, interior: false, spots, walkZone: { x: [-12, 12], z: [-2, 12] }, setMood() { } };
  },
});

function drawTally(g, w, h, n, cols) {
  g.fillStyle = '#f6ecd6'; g.fillRect(0, 0, w, h);
  const groups = Math.ceil(63 / 5), rows = Math.ceil(groups / cols), gw = w / cols, gh = h / rows;
  g.strokeStyle = '#1c2a5e'; g.lineCap = 'round'; g.lineWidth = gw * .07;
  for (let i = 0; i < n; i++) {
    const gi = (i / 5) | 0, k = i % 5, cx = (gi % cols) * gw, cy = ((gi / cols) | 0) * gh, r = rng(i + 3);
    g.beginPath();
    if (k < 4) { const x = cx + gw * (.2 + k * .17) + (r() - .5) * 4; g.moveTo(x, cy + gh * .15); g.lineTo(x + (r() - .5) * 6, cy + gh * .85); }
    else { g.moveTo(cx + gw * .08, cy + gh * .72); g.lineTo(cx + gw * .86, cy + gh * .3); }
    g.stroke();
  }
}

Object.assign(PROPS, {
  tallywall(o = {}) {
    const g = new THREE.Group(); const W = o.w || 10, H = o.h || 5, N = o.n ?? 63, cols = o.cols || 5;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * H / W); const c = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const p = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tx, roughness: .9 }), false, true); p.position.y = H / 2; g.add(p);
    let last = -1; const draw = n => { if (n === last) return; last = n; drawTally(c, cv.width, cv.height, n, cols); tx.needsUpdate = true; };
    draw(N);
    return { obj: g, update(t, an) {
      let n = N; for (const a of an || []) if (a.n === 'count') { const u = Math.min(1, Math.max(0, (t - a.t0) / Math.max(.01, a.dur))); const f = a.p.from ?? 0; n = Math.round(f + (N - f) * u); }
      draw(n);
    } };
  },

  umbrella(o = {}) {
    const g = new THREE.Group(); const rig = new THREE.Group();
    const m = M(o.color || '#e8436f', { roughness: .6, side: THREE.DoubleSide }), m2 = M(o.color2 || '#ffffff', { roughness: .6, side: THREE.DoubleSide });
    const R = o.r || 2.4, Y = o.y ?? 6.4, X = o.x ?? .95, Z = o.z ?? .35;
    for (let i = 0; i < 8; i++) {
      const seg = mesh(new THREE.ConeGeometry(R, 1.1, 2, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? m : m2);
      seg.position.set(0, Y, 0); rig.add(seg);
    }
    cyl(.05, .05, Y - 1.6, M('#333'), 0, (Y + 1.6) / 2 + .3, 0, rig, 6);
    const hk = mesh(new THREE.TorusGeometry(.18, .05, 6, 12, Math.PI), M('#5a3a1e')); hk.position.set(.18, 2.1, 0); hk.rotation.z = Math.PI; rig.add(hk);
    sph(.1, M('#333'), 0, Y + .6, 0, rig, 8);
        g.add(rig); const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), e = new THREE.Euler();
    return { obj: g, update(t, an, sh) {
      if (!o.follow) return; const A = sh?.actors?.[o.follow]; if (!A) return;
      // ride the actor without re-parenting (characters persist across shots; this prop's group is per shot)
      A.c.root.updateWorldMatrix(true, false); A.c.root.getWorldPosition(wp); A.c.root.getWorldQuaternion(wq); e.setFromQuaternion(wq, 'YXZ');
      const s = A.c.root.getWorldScale(new THREE.Vector3()).y; g.updateWorldMatrix(true, false);
      const off = new THREE.Vector3(X * s, 0, Z * s).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.y); wp.add(off);
      rig.position.copy(g.worldToLocal(wp.clone())); rig.scale.setScalar(s); rig.rotation.y = e.y;
      let gone = false; for (const a of an || []) if (a.n === 'off' && t >= a.t0) gone = true;
      rig.visible = !gone && A.c.root.visible;
    } };
  },

  lunchbox(o = {}) {
    const g = new THREE.Group(); const st = M('#d7dbe0', { metalness: .8, roughness: .25 });
    cyl(.45, .45, .4, st, 0, .2, 0, g, 18); cyl(.45, .45, .4, st, 0, .62, 0, g, 18); cyl(.47, .47, .06, M('#9aa0a8', { metalness: .8 }), 0, .84, 0, g, 18);
    const h = mesh(new THREE.TorusGeometry(.3, .04, 6, 14, Math.PI), M('#555', { metalness: .6 })); h.position.y = .86; g.add(h);
    return { obj: g };
  },
});
