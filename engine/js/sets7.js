// Ep 19 "mera" sets (from the user's reference "MINE." video): school locker corridor, gym, hospital corridor + ward.
// school : corridor 16 wide (x -8..8), from z +8 (open front) to back wall z -34. Teal lockers on both side walls,
//          peach upper wall, cream tile floor, ceiling light panels, red double doors in the back wall.
//          spots: center [0,0,2], left [-4,0,2], right [4,0,2], lockerL [-6.2,0,-2] (faces +x), lockerR [6.2,0,-2] (faces -x),
//                 far [0,0,-20], doors [0,0,-31]
//          opts: gym:true -> gym hall instead (wood floor, blue low wall / yellow upper wall, red doors, benches)
//                gym spots: center [0,0,2], bench [-5.5,0,-4] (seat 1.25 facing +z), bench2 [5.5,0,-4], floor [0,0,-1], doors [0,0,-9.5]
// hospital : corridor (mint, handrails, ceiling lights, doors), opts.ward:true -> ward room with hospital bed + IV pole + window
//          corridor spots: center [0,0,2], bench [-5.6,0,-1] (seat 1.25, faces +x), bench2 [-5.6,0,1.6], far [0,0,-22]
//          ward spots: bed [0,0,-1.5] (lie, bed 2.35, head toward -z), bedside [3.6,0,0.4], bedsideL [-3.6,0,0.4], door [5,0,5]
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, rng, canvasTex, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y ?? x); return t; };
const TX = {};
const tiles = (a, b, k = 'tl') => TX[k + a + b] ??= canvasTex(128, 128, (g, w, h) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = 'rgba(80,80,80,.18)'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64);
});
const planks = () => TX.pl ??= canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9a35e'; g.fillRect(0, 0, w, h); const r = rng(9);
  for (let y = 0; y < h; y += 32) { g.fillStyle = `rgba(150,90,40,${.12 + r() * .12})`; g.fillRect(0, y, w, 30); g.fillStyle = 'rgba(110,60,20,.35)'; g.fillRect(0, y + 30, w, 2); g.fillRect((r() * w) | 0, y, 2, 30); }
});
function plane(g, w, h, mat, x, y, z, ry = 0, rx = 0) { const p = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; }
function panels(g, xs, zs, y) { const pm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.3 }); for (const x of xs) for (const z of zs) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, .08, 1.2), pm); p.position.set(x, y, z); g.add(p); } }
function lockerRow(g, x, z0, z1, face, col) {
  const lm = M(col, { roughness: .45, metalness: .15 }), dk = M('#2f8f86', { roughness: .5 }), hm = M('#d9dde2', { metalness: .7, roughness: .3 });
  const n = Math.floor((z1 - z0) / 1.25);
  for (let i = 0; i < n; i++) {
    const z = z0 + .62 + i * 1.25; const L = new THREE.Group(); L.position.set(x, 0, z); L.rotation.y = face; g.add(L);
    const b = rb(1.18, 5.4, .9, .05, lm); b.position.y = 2.9; L.add(b);
    for (let k = 0; k < 3; k++) box(.7, .06, .02, dk, 0, 5.0 - k * .18, .46, L);   // vents
    box(.08, .5, .08, hm, .38, 3.0, .47, L);                                        // handle
    box(1.18, .2, .92, dk, 0, .1, 0, L);
  }
}
function door(g, x, z, ry, col, w = 2.6, h = 5.2, label) {
  const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
  box(w * 2 + .5, h + .3, .2, M('#e9e4da'), 0, (h + .3) / 2, -.05, d);
  for (const s of [-1, 1]) { const p = rb(w, h, .18, .04, M(col, { roughness: .4 })); p.position.set(s * w / 2 + s * .02, h / 2, .08); d.add(p);
    box(.9, 1.3, .03, M('#dfe9f2', { roughness: .2 }), s * (w / 2), h * .68, .18, d); box(w * .7, .14, .12, M('#c9ced6', { metalness: .7, roughness: .3 }), s * w / 2, h * .45, .22, d); }
  if (label) { const t = textPlane(3.4, .9, (c, W, H) => { c.fillStyle = '#1f2a44'; c.fillRect(0, 0, W, H); fitText(c, [label], W, H, { color: '#ffffff', maxSize: 90, font: "'BS Black'" }); }, { px: 256 }); t.position.set(0, h + .9, .05); d.add(t); }
  return d;
}

Object.assign(SETS, {
  school(opts = {}) {
    if (opts.gym) return gym(opts);
    const g = new THREE.Group(); const W = 16, H = 8, z0 = -34, z1 = 36;   // long front so pulled-back cameras stay inside
    plane(g, W, z1 - z0, M('#ffffff', { map: rep(tiles('#f3ead2', '#e4dcc2'), 8, 22), roughness: .6 }), 0, 0, (z0 + z1) / 2, 0, -Math.PI / 2);
    const up = M(opts.wall || '#f4dcb8', { roughness: .9 });
    for (const s of [-1, 1]) { plane(g, z1 - z0, H, up, s * W / 2, H / 2, (z0 + z1) / 2, -s * Math.PI / 2); box(.2, .25, z1 - z0, M('#e2c9a0'), s * (W / 2 - .1), 6.0, (z0 + z1) / 2, g); }
    plane(g, W, H, up, 0, H / 2, z0);
    const ce = plane(g, W, z1 - z0, M('#f2efe8'), 0, H, (z0 + z1) / 2, 0, Math.PI / 2);
    panels(g, [0], [-28, -20, -12, -4, 4, 12, 20, 28], H - .05);
    lockerRow(g, -W / 2 + .5, -30, 30, Math.PI / 2, opts.locker || '#4fd3c4');
    lockerRow(g, W / 2 - .5, -30, 30, -Math.PI / 2, opts.locker || '#4fd3c4');
    door(g, 0, z0 + .15, 0, '#e2262e', 2.6, 5.2, opts.doorLabel);
    const L1 = new THREE.PointLight('#fff4e0', 30, 40, 1.3); L1.position.set(0, 7, 2); g.add(L1);
    const L2 = new THREE.PointLight('#fff4e0', 26, 40, 1.3); L2.position.set(0, 7, -16); g.add(L2);
    const spots = { center: { pos: [0, 0, 2] }, left: { pos: [-4, 0, 2], yaw: 20 }, right: { pos: [4, 0, 2], yaw: -20 },
      lockerL: { pos: [-6.2, 0, -2], yaw: 90 }, lockerR: { pos: [6.2, 0, -2], yaw: -90 }, far: { pos: [0, 0, -20], yaw: 180 }, doors: { pos: [0, 0, -31], yaw: 180 } };
    return { group: g, interior: true, spots, walkZone: { x: [-5, 5], z: [-24, 4] }, setMood() { } };
  },

  hospital(opts = {}) {
    const g = new THREE.Group(); const W = 14, H = 8;
    if (opts.ward) {
      const D = 30, zb = -7;
      plane(g, W + 4, D + 6, M('#ffffff', { map: rep(tiles('#eef3f2', '#dfe9e7'), 6, 7), roughness: .6 }), 0, 0, zb + (D + 6) / 2, 0, -Math.PI / 2);
      const wm = M(opts.wall || '#bfe6dc', { roughness: .9 }), lo = M('#e9f5f1', { roughness: .9 });
      const wall = (w, x, z, ry) => { plane(g, w, H - 2, wm, x, 2 + (H - 2) / 2, z, ry); plane(g, w, 2, lo, x, 1, z, ry); };
      wall(W + 4, 0, zb, 0); wall(D + 6, -(W + 4) / 2, zb + (D + 6) / 2, Math.PI / 2); wall(D + 6, (W + 4) / 2, zb + (D + 6) / 2, -Math.PI / 2);
      // opts.softLamps (ep 58 v3, 2026-12-16): matte tinted ceiling (no point-light hot spot), dim down-facing lamp panels
      // (cameras above the ceiling no longer see white slabs floating mid-frame), walls run up to y 24 (no sky over the walls)
      if (opts.softLamps) {
        plane(g, W + 4, D + 6, new THREE.MeshBasicMaterial({ color: opts.ceil || '#d9e6e1' }), 0, H, zb + (D + 6) / 2, 0, Math.PI / 2);
        const tw = 24 - H; plane(g, W + 4, tw, wm, 0, H + tw / 2, zb, 0); plane(g, D + 6, tw, wm, -(W + 4) / 2, H + tw / 2, zb + (D + 6) / 2, Math.PI / 2); plane(g, D + 6, tw, wm, (W + 4) / 2, H + tw / 2, zb + (D + 6) / 2, -Math.PI / 2);
      } else plane(g, W + 4, D + 6, M('#f2efe8'), 0, H, zb + (D + 6) / 2, 0, Math.PI / 2);
      // window behind the bed (sky + buildings)
      const win = textPlane(5, 3.2, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fd0ff'); gr.addColorStop(1, '#d8f0ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#9fb6c9'; [[.05, .55], [.22, .4], [.42, .62], [.6, .35], [.8, .5]].forEach(([x, y]) => c.fillRect(x * w, y * h, w * .15, h)); c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); }, { px: 256 });
      win.position.set(4.2, 4.6, zb + .03); g.add(win);
      if (opts.softLamps) { const pm = new THREE.MeshStandardMaterial({ color: '#eef0ea', emissive: '#fff4e2', emissiveIntensity: .3 }); for (const z of [-3, 3]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), pm); p.rotation.x = Math.PI / 2; p.position.set(0, H - .03, z); g.add(p); } }
      else panels(g, [0], [-3, 3], H - .05);
      const L1 = new THREE.PointLight('#fff8ee', 30, 40, 1.3); L1.position.set(0, 7, 2); g.add(L1);
      const spots = { bed: { pos: [0, 0, -1.5], yaw: 0, bed: 2.35 }, bedside: { pos: [3.6, 0, .4], yaw: -90 }, bedsideL: { pos: [-3.6, 0, .4], yaw: 90 }, center: { pos: [0, 0, 4] }, door: { pos: [5, 0, 5] } };
      return { group: g, interior: true, spots, setMood() { } };
    }
    const z0 = -30, z1 = 36;
    plane(g, W, z1 - z0, M('#ffffff', { map: rep(tiles('#f4f7f6', '#e3ecea'), 7, 20), roughness: .45 }), 0, 0, (z0 + z1) / 2, 0, -Math.PI / 2);
    const wm = M(opts.wall || '#a9dccf', { roughness: .9 }), lo = M('#e6f4f0', { roughness: .9 });
    for (const s of [-1, 1]) { plane(g, z1 - z0, H - 2.4, wm, s * W / 2, 2.4 + (H - 2.4) / 2, (z0 + z1) / 2, -s * Math.PI / 2); plane(g, z1 - z0, 2.4, lo, s * W / 2, 1.2, (z0 + z1) / 2, -s * Math.PI / 2);
      box(.25, .14, z1 - z0, M('#c9a06a'), s * (W / 2 - .2), 2.6, (z0 + z1) / 2, g);           // handrail
      for (const z of [-24, -14, -4, 14, 24]) { const d = door(g, s * (W / 2 - .12), z, -s * Math.PI / 2, '#ffffff', 1.5, 5.0); d.scale.set(1, 1, 1); } }
    plane(g, W, H, wm, 0, H / 2, z0);
    door(g, 0, z0 + .15, 0, '#e2262e', 2.0, 5.0);
    plane(g, W, z1 - z0, M('#f2efe8'), 0, H, (z0 + z1) / 2, 0, Math.PI / 2);
    panels(g, [0], [-26, -18, -10, -2, 6, 14, 22, 30], H - .05);
    // waiting bench on the left wall
    if (opts.bench !== false) { const bm = M('#5a7fa8', { roughness: .5 }), mm = M('#9aa3ad', { metalness: .6, roughness: .35 });
      box(1.4, .2, 5.6, bm, -5.9, 1.2, .3, g); box(.2, 1.3, 5.6, bm, -6.6, 2.0, .3, g); for (const z of [-2.2, 2.8]) box(.12, 1.2, .12, mm, -5.9, .6, z, g); }
    const L1 = new THREE.PointLight('#f4fff8', 30, 40, 1.3); L1.position.set(0, 7, 2); g.add(L1);
    const L2 = new THREE.PointLight('#f4fff8', 24, 40, 1.3); L2.position.set(0, 7, -14); g.add(L2);
    const spots = { center: { pos: [0, 0, 2] }, bench: { pos: [-5.6, 0, -1], yaw: 90, seat: 1.25 }, bench2: { pos: [-5.6, 0, 1.6], yaw: 90, seat: 1.25 }, far: { pos: [0, 0, -22], yaw: 0 }, left: { pos: [-3, 0, 3] }, right: { pos: [3, 0, 3] } };
    return { group: g, interior: true, spots, walkZone: { x: [-4, 4], z: [-22, 4] }, setMood() { } };
  },
});

function gym(opts) {
  const g = new THREE.Group(); const W = 22, D = 40, H = 10, zb = -10;
  plane(g, W, D + 4, M('#ffffff', { map: rep(planks(), 4, 4), roughness: .5 }), 0, 0, zb + (D + 4) / 2, 0, -Math.PI / 2);
  // court lines
  for (const [w, d, x, z] of [[W - 2, .12, 0, -1], [.12, 14, -6, 1], [.12, 14, 6, 1]]) box(w, .02, d, M('#ffffff'), x, .015, z, g);
  const up = M('#f4c51f', { roughness: .9 }), lo = M('#2a5fd0', { roughness: .8 });
  const wall = (w, x, z, ry) => { plane(g, w, H - 3, up, x, 3 + (H - 3) / 2, z, ry); plane(g, w, 3, lo, x, 1.5, z, ry); };
  wall(W, 0, zb, 0); wall(D + 4, -W / 2, zb + (D + 4) / 2, Math.PI / 2); wall(D + 4, W / 2, zb + (D + 4) / 2, -Math.PI / 2);
  plane(g, W, D + 4, M('#e8e4da'), 0, H, zb + (D + 4) / 2, 0, Math.PI / 2);
  door(g, 0, zb + .15, 0, '#e2262e', 2.6, 5.4);
  // pennant banner
  const ban = textPlane(9, 1.6, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); fitText(c, [opts.banner || 'GO TIGERS!'], w, h, { color: '#1f3a8a', maxSize: 120, font: "'BS Black'" }); }, { px: 400 });
  ban.position.set(-9.0, 7.4, zb + .05); ban.rotation.y = 0; ban.scale.setScalar(.7); g.add(ban);
  const bm = M('#c98a3e', { roughness: .6 }), mm = M('#6a6f78', { metalness: .5 });
  for (const sx of [-1, 1]) { box(1.4, .25, 7, bm, sx * 7.6, 1.2, -3, g); for (const z of [-5.8, -.2]) box(.15, 1.1, .15, mm, sx * 7.6, .55, z, g); }
  panels(g, [-5, 5], [-6, 2], H - .05);
  const L1 = new THREE.PointLight('#fff4e0', 34, 50, 1.2); L1.position.set(0, 8.5, 2); g.add(L1);
  const spots = { center: { pos: [0, 0, 2] }, floor: { pos: [0, 0, -1] }, bench: { pos: [-7.6, 0, -4], yaw: 90, seat: 1.25 }, bench2: { pos: [7.6, 0, -4], yaw: -90, seat: 1.25 }, doors: { pos: [0, 0, -8.5], yaw: 180 }, left: { pos: [-5, 0, 3] }, right: { pos: [5, 0, 3] } };
  return { group: g, interior: true, spots, walkZone: { x: [-7, 7], z: [-7, 5] }, setMood() { } };
}
