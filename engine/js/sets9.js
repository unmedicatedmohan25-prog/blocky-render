// Ep 23 "बादल वाला प्रिंस" sets (look ref: craftee "I Followed the Princess Into a World Above the Sky": purple night sky,
// moons, floating islands with castles, a royal prince with a crown).
// chhat    : mohalla rooftop at night. Roof floor 30 x 30 (x -15..15, z -13..17) with a low parapet, black water tank (back left),
//            clothesline, a stair-room (mumty) with a door at the back right, neighbour rooftops all around (each with a mumty).
//            spots: center [0,0,1.5], left [-4,0,1.5], right [4,0,1.5], stairs [0,0,-3.5] (foot of the sky staircase), door [10,0,-6.8]
//            opts.locks: big padlocks on every mumty door (own + neighbours)
// badal    : the world above the clouds: soft cloud floor, a glowing road of stars running back, floating islands with pink/gold
//            castles, two big moons. spots: center [0,0,2], left [-4,0,2], right [4,0,2], road [0,0,-8]
// wifehall : long palace hall (x -7..7, back wall z -14), purple walls, red carpet, rows of framed girl portraits on both side
//            walls labelled "वाइफ नं. N", and one big portrait on the back wall: Riya = "वाइफ नं. 312".
//            spots: center [0,0,2], back [0,0,-8] (faces -z), left [-3.5,0,-2], right [3.5,0,-2]
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
function plane(g, w, h, mat, x, y, z, ry = 0, rx = 0) { const p = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; }
const GOLD = () => M('#e8b830', { metalness: .6, roughness: .3 });
const glow = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

function padlockMesh(parent, x, y, z, s = 1, ry = 0) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; p.scale.setScalar(s); parent.add(p);
  box(.8, .9, .35, M('#d4a017', { metalness: .7, roughness: .3 }), 0, 0, 0, p);
  const sh = mesh(new THREE.TorusGeometry(.26, .08, 8, 16, Math.PI), M('#bfc5cc', { metalness: .85, roughness: .2 })); sh.position.y = .45; p.add(sh);
  box(.1, .22, .05, M('#3a2a10'), 0, -.05, .19, p); return p;
}
function mumty(parent, x, z, ry, col, lock) {
  const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = ry; parent.add(m);
  box(4, 5, 4, M(col, { roughness: .9 }), 0, 2.5, 0, m); box(4.4, .3, 4.4, M('#d9d2c4'), 0, 5.15, 0, m);
  box(1.8, 3.4, .12, M('#3a5aa8'), 0, 1.7, 2.02, m); box(.12, .12, .1, M('#d9dde2', { metalness: .8 }), .6, 1.7, 2.1, m);
  if (lock) padlockMesh(m, .6, 1.5, 2.35, .9);
  const bl = glow('#fff0b8', 1.6); sph(.2, bl, 0, 3.9, 2.2, m, 8);
  return m;
}

SETS.chhat = function (opts = {}) {
  const g = new THREE.Group();
  const conc = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b9b4aa'; c.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(90,85,80,.18)' : 'rgba(255,255,255,.18)'; c.fillRect(r() * w, r() * h, 3, 3); } c.strokeStyle = 'rgba(80,75,70,.35)'; c.lineWidth = 2; for (let i = 0; i < w; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); } });
  conc.wrapS = conc.wrapT = THREE.RepeatWrapping; conc.repeat.set(4, 3);
  const fl = plane(g, 30, 30, M('#ffffff', { map: conc, roughness: 1 }), 0, 0, 2, 0, -Math.PI / 2); fl.receiveShadow = true; conc.repeat.set(5, 5);
  // parapet
  const pm = M('#e9a35a', { roughness: .85 }), cap = M('#f2efe6');
  for (const s of [-1, 1]) { const z = s < 0 ? -13 : 17; box(30.4, 1.3, .4, pm, 0, .65, z, g); box(30.6, .18, .6, cap, 0, 1.36, z, g); box(.4, 1.3, 30, pm, s * 15, .65, 2, g); box(.6, .18, 30.2, cap, s * 15, 1.36, 2, g); }
  // house walls below the parapet (so the roof edge reads as a building)
  for (const s of [-1, 1]) { box(30.4, 14, .3, pm, 0, -7.0, s < 0 ? -13.05 : 17.05, g); box(.3, 14, 30, pm, s * 15.05, -7.0, 2, g); }
  // water tank
  const tk = new THREE.Group(); tk.position.set(-10.5, 0, -9.0); g.add(tk); for (const x of [-1, 1]) for (const z of [-1, 1]) box(.25, 1.4, .25, M('#7a7a80'), x, .7, z, tk); box(2.6, .2, 2.6, M('#7a7a80'), 0, 1.45, 0, tk);
  cyl(1.25, 1.25, 2.4, M('#18181c', { roughness: .5 }), 0, 2.75, 0, tk, 20); cyl(.5, 1.25, .5, M('#18181c', { roughness: .5 }), 0, 4.2, 0, tk, 20);
  for (const y of [2.0, 2.8, 3.5]) { const r = mesh(new THREE.TorusGeometry(1.27, .05, 6, 28), M('#2a2a30'), false, false); r.rotation.x = Math.PI / 2; r.position.y = y; tk.add(r); }
  // clothesline
  for (const z of [-8, 4]) cyl(.06, .06, 3.6, M('#555'), -13, 1.8, z, g, 6);
  box(.03, .03, 12, M('#ddd'), -13, 3.5, -2, g); const r = rng(8);
  for (let i = 0; i < 6; i++) { const c = ['#e8352e', '#2b7bf0', '#ffd21f', '#1fbf6a', '#ff5fa2', '#f4f4f4'][i]; const cl = box(.05, 1.2 + r() * .6, 1.0 + r() * .5, M(c, { side: THREE.DoubleSide }), -13, 2.8, -7 + i * 1.9, g); cl.rotation.x = (r() - .5) * .08; }
  mumty(g, 10.0, -9.5, 0, '#e9a35a', opts.locks);
  // potted plants
  for (const [x, z] of [[-13.8, 8], [13.8, 9]]) { cyl(.5, .38, .8, M('#b5523b'), x, .4, z, g, 10); sph(.7, M('#2f9a3a'), x, 1.2, z, g, 10); }
  // neighbour rooftops
  const cols = ['#f2d0a4', '#a8d5e2', '#f7a8a8', '#c7e9b0', '#f5e6a8', '#d6c1f0', '#9fc4e6', '#f0b27a'];
  let k = 0;
  for (const [x, z, h] of [[-30, -18, -1.5], [0, -32, 1.0], [30, -18, -0.6], [-32, 12, .4], [32, 12, -1.2], [-16, -48, 2.5], [18, -48, 1.6], [0, 34, -2.0]]) {
    const n = new THREE.Group(); n.position.set(x, h, z); g.add(n); const col = cols[k++ % cols.length];
    box(20, 30, 16, M(col, { roughness: .9 }), 0, -15, 0, n); box(20.4, .2, 16.4, M('#b9b4aa'), 0, .1, 0, n);
    for (const s of [-1, 1]) { box(20.4, 1.2, .35, M(col), 0, .6, s * 8, n); box(.35, 1.2, 16, M(col), s * 10, .6, 0, n); }
    mumty(n, -5 + (k % 3) * 4, -4, 0, col, opts.locks); cyl(1.0, 1.0, 2.0, M('#18181c', { roughness: .5 }), 6, 2.4, 3, n, 16); box(2, .9, 2, M('#7a7a80'), 6, .45, 3, n);
    for (let i = 0; i < 4; i++) { const wm = glow(i % 2 ? '#ffd98a' : '#fff0c0', .9); const wp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), wm); wp.position.set(-6 + i * 4, -3, 8.02); n.add(wp); }
  }
  const spots = { center: { pos: [0, 0, 1.5] }, left: { pos: [-4, 0, 1.5] }, right: { pos: [4, 0, 1.5] }, stairs: { pos: [0, 0, -3.5] }, door: { pos: [10, 0, -6.8], yaw: 180 } };
  return { group: g, spots, nightLight: { pos: [0, 8, 6], color: '#8fa0ff', intensity: 18 } };
};

SETS.badal = function (opts = {}) {
  const g = new THREE.Group();
  const ct = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f4f2ff'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 60; i++) { const gr = c.createRadialGradient(0, 0, 0, 0, 0, 40); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(220,215,255,0)'); c.save(); c.translate(r() * w, r() * h); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.restore(); } });
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(20, 20);
  const fl = plane(g, 400, 400, new THREE.MeshStandardMaterial({ color: '#ffffff', map: ct, roughness: 1, emissive: '#d8d4ff', emissiveIntensity: .25 }), 0, 0, 0, 0, -Math.PI / 2); fl.receiveShadow = true;
  const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e6e2ff', emissiveIntensity: .3, roughness: 1 });
  const r = rng(11);
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 9 + r() * 70; const x = Math.cos(a) * d, z = Math.sin(a) * d - 10; if (Math.abs(x) < 3.5 && z > -40 && z < 8) continue; const s = 1 + r() * 3; const c = sph(s, cm, x, s * .2, z, g, 12); c.scale.y = .55; c.castShadow = false; }
  // star road
  const st = canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#1b1f5a'; c.fillRect(0, 0, w, h); const rr = rng(6); for (let i = 0; i < 90; i++) { const x = rr() * w, y = rr() * h, s = 2 + rr() * 5; c.fillStyle = rr() < .3 ? '#ffe680' : '#ffffff'; c.beginPath(); for (let j = 0; j < 10; j++) { const rad = j % 2 ? s * .45 : s, an = -Math.PI / 2 + j * Math.PI / 5; c.lineTo(x + Math.cos(an) * rad, y + Math.sin(an) * rad); } c.fill(); } c.fillStyle = '#ffd86a'; c.fillRect(0, 0, 6, h); c.fillRect(w - 6, 0, 6, h); });
  st.wrapT = THREE.RepeatWrapping; st.repeat.set(1, 4);
  const road = plane(g, 5, 80, new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: 1.1 }), 0, .03, -32, 0, -Math.PI / 2); road.receiveShadow = false;
  // floating islands with castles
  const island = (x, y, z, s, roof) => {
    const I = new THREE.Group(); I.position.set(x, y, z); I.scale.setScalar(s); g.add(I);
    const rock = mesh(new THREE.ConeGeometry(4, 5, 7), M('#7a6a8a', { roughness: .9, flatShading: true })); rock.rotation.x = Math.PI; rock.position.y = -2.5; I.add(rock);
    cyl(4.1, 4.0, .6, M('#6fcf6a'), 0, .3, 0, I, 7);
    const wall = M('#f4eefc'), rf = M(roof, { roughness: .5 });
    box(3.6, 2.6, 2.6, wall, 0, 1.9, 0, I);
    for (const [tx, tz, th] of [[-1.8, -1.2, 4.2], [1.8, -1.2, 4.2], [-1.8, 1.2, 3.4], [1.8, 1.2, 3.4], [0, 0, 5.6]]) { cyl(.6, .6, th, wall, tx, .6 + th / 2, tz, I, 10); const c = mesh(new THREE.ConeGeometry(.85, 1.6, 10), rf); c.position.set(tx, .6 + th + .8, tz); I.add(c); sph(.12, GOLD(), tx, .6 + th + 1.65, tz, I, 6); }
    for (let i = 0; i < 4; i++) { const wm = glow('#ffd98a', 1.3); const w = new THREE.Mesh(new THREE.PlaneGeometry(.4, .6), wm); w.position.set(-1.1 + i * .73, 2.2, 1.31); I.add(w); }
    return I;
  };
  const isl = [island(-14, 9, -22, 1.3, '#ff5fa2'), island(15, 13, -30, 1.6, '#9b59d0'), island(-26, 18, -50, 2.0, '#ffb020'), island(6, 22, -58, 1.8, '#ff5fa2'), island(30, 7, -14, 1.0, '#e8352e')];
  // moons
  const moon = (x, y, z, rad, col) => { const m = sph(rad, new THREE.MeshBasicMaterial({ color: col }), x, y, z, g, 28); m.castShadow = false; return m; };
  moon(-30, 46, -120, 10, '#fff3d6'); moon(26, 34, -110, 5, '#ffc8e8');
  const spots = { center: { pos: [0, 0, 2] }, left: { pos: [-4, 0, 2] }, right: { pos: [4, 0, 2] }, road: { pos: [0, 0, -8] } };
  return { group: g, spots, update(t) { isl.forEach((I, i) => { I.userData.y0 ??= I.position.y; I.position.y = I.userData.y0 + .6 * Math.sin(t * .8 + i); I.rotation.y = .1 * Math.sin(t * .2 + i); }); }, nightLight: { pos: [0, 10, 8], color: '#c8b8ff', intensity: 22 } };
};

function portrait(n, opts = {}) {
  const r = rng(n * 7 + 3);
  const hair = opts.hair || ['#1b120c', '#5a3a1e', '#c8a04a', '#ff5fb4', '#3b2716', '#8a3a1e'][n % 6];
  const shirt = opts.shirt || ['#ff5fa2', '#2b7bf0', '#1fbf6a', '#9b59d0', '#e8352e', '#ff8a1c', '#1fbfbf'][(n * 3) % 7];
  const skin = opts.skin || ['#c58c5c', '#d9a06a', '#e2b48a', '#b97a4a'][n % 4];
  return canvasTex(160, 220, (c, w, h) => {
    c.fillStyle = opts.bg || `hsl(${(n * 47) % 360},55%,82%)`; c.fillRect(0, 0, w, h);
    c.fillStyle = hair; c.fillRect(30, 26, 100, 110 + (n % 2) * 30);
    c.fillStyle = shirt; c.fillRect(22, 140, 116, 80); if (opts.heart) { c.fillStyle = '#ff3b8b'; c.beginPath(); c.arc(70, 170, 11, 0, 7); c.arc(90, 170, 11, 0, 7); c.fill(); c.beginPath(); c.moveTo(60, 174); c.lineTo(80, 198); c.lineTo(100, 174); c.fill(); }
    c.fillStyle = skin; c.fillRect(40, 40, 80, 90);
    c.fillStyle = hair; c.fillRect(36, 30, 88, 22);
    c.fillStyle = '#1a1a1a'; c.fillRect(58, 74, 9, 13); c.fillRect(93, 74, 9, 13);
    c.fillStyle = '#c0392b'; c.fillRect(70, 104, 20, 5); void r;
  });
}

SETS.wifehall = function (opts = {}) {
  const g = new THREE.Group(); const lights = [];
  const fl = plane(g, 16, 26, M('#f1e6d0', { roughness: .6 }), 0, 0, -2, 0, -Math.PI / 2); fl.receiveShadow = true;
  box(3.4, .04, 22, M('#c4142a', { roughness: .9 }), 0, .03, -3, g); for (const s of [-1, 1]) box(.16, .05, 22, GOLD(), s * 1.7, .035, -3, g);
  const wm = M('#5a2a7a', { roughness: .85 });
  for (const s of [-1, 1]) plane(g, 26, 12, wm, s * 7, 6, -2, -s * Math.PI / 2);
  plane(g, 14, 12, wm, 0, 6, -14);
  plane(g, 16, 26, M('#3a1a4a'), 0, 12, -2, 0, Math.PI / 2);
  for (const s of [-1, 1]) { box(.12, .2, 26, GOLD(), s * 6.92, 1.2, -2, g); box(.12, .2, 26, GOLD(), s * 6.92, 10.4, -2, g); }
  // side wall photos: 3 rows x 6 columns each side
  let n = 1;
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
    const z = 7 - col * 3.4, y = 3.0 + row * 2.6; const num = s < 0 ? n : n; n++;
    const fr = new THREE.Group(); fr.position.set(s * 6.9, y, z); fr.rotation.y = -s * Math.PI / 2; g.add(fr);
    box(1.5, 1.9, .08, GOLD(), 0, .2, 0, fr);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshStandardMaterial({ map: portrait(num), roughness: .8 })); p.position.set(0, .3, .05); fr.add(p);
    const lb = textPlane(1.5, .38, (c, w, h) => { c.fillStyle = '#fbf6e8'; c.fillRect(0, 0, w, h); fitText(c, [`वाइफ नं. ${num}`], w, h, { color: '#3a1a10', maxSize: 60 }); }, { px: 200 }); lb.position.set(0, -.7, .06); fr.add(lb);
  }
  // back wall: Riya, wife no. 312
  const B = new THREE.Group(); B.position.set(0, 5.6, -13.9); g.add(B);
  box(4.2, 5.2, .15, GOLD(), 0, 0, 0, B);
  const rp = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.0), new THREE.MeshStandardMaterial({ map: portrait(312, { hair: '#1b120c', shirt: '#ffd21f', skin: '#c58c5c', heart: true, bg: '#ffd6e8' }), roughness: .8 })); rp.position.set(0, .45, .09); B.add(rp);
  const lb = textPlane(4.0, .9, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c4142a'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); fitText(c, ['वाइफ नं. 312'], w, h, { color: '#c4142a', maxSize: 110 }); }, { px: 320 }); lb.position.set(0, -2.0, .1); B.add(lb);
  for (const s of [-1, 1]) { const L = new THREE.SpotLight('#ffe2b0', 60, 14, .5, .5); L.position.set(s * 3, 10.5, -9); L.target.position.set(0, 5.5, -14); g.add(L, L.target); lights.push(L); }
  // chandeliers
  const bm = glow('#fff2c8', 2.0);
  for (const z of [4, -6]) { const ch = new THREE.Group(); ch.position.set(0, 10.6, z); g.add(ch); const ring = mesh(new THREE.TorusGeometry(1.0, .07, 8, 24), GOLD(), false, false); ring.rotation.x = Math.PI / 2; ch.add(ring); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sph(.14, bm, Math.cos(a), .15, Math.sin(a), ch, 8); } const L = new THREE.PointLight('#ffe0b0', 30, 20, 1.4); L.position.set(0, 9.6, z); g.add(L); lights.push(L); }
  const spots = { center: { pos: [0, 0, 2] }, back: { pos: [0, 0, -8], yaw: 180 }, left: { pos: [-3.5, 0, -2] }, right: { pos: [3.5, 0, -2] } };
  return { group: g, interior: true, spots, nightLight: { pos: [0, 6, 4], color: '#ffd0a0', intensity: 18 } };
};
