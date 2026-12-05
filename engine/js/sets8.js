// Ep 22 "असली डॉन" sets (look from craftee "My CRUSH is a MAFIA Boss's Daughter": boss office with paintings, black suits).
// adda  : Bhaiya ji's hideout room, 20 wide (x -10..10), back wall z -8, open front (camera side z > 8).
//         maroon walls with gold trim, red carpet runner to a big gold-trim gaddi (throne) on a platform at the back,
//         a tiger painting above the throne, two framed photos, a low table with cash bundles, crates, chandelier.
//         spots: throne [0,0,-5.7] (seat 1.93, faces +z), front [0,0,3] (faces -z), left [-5,0,-1.5], right [5,0,-1.5],
//                door [0,0,6]
//         opts.outside:true -> the adda's front instead: a pink-orange two-storey house with a big iron gate, "ADDA" board,
//                spots: gate [0,0,-3.6] (faces +z), front [0,0,3], left [-5,0,0], right [5,0,0]
// dubai : desert city: sand ground, Burj Khalifa + towers far back, palm trees, "DUBAI" board.
//         spots: center [0,0,2], left [-4,0,2], right [4,0,2]
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
function plane(g, w, h, mat, x, y, z, ry = 0, rx = 0) { const p = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); g.add(p); return p; }
const GOLD = () => M('#e8b830', { metalness: .6, roughness: .3 });
const tigerTex = () => canvasTex(256, 180, (c, w, h) => {
  c.fillStyle = '#3a6a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a8a3a'; for (let i = 0; i < 9; i++) c.fillRect(i * 30, 0, 12, h);
  c.fillStyle = '#f28c1c'; c.beginPath(); c.ellipse(w / 2, h * .55, 70, 58, 0, 0, 7); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 48, h * .2, 18, 0, 7); c.fill(); }
  c.fillStyle = '#111'; c.lineWidth = 7; c.strokeStyle = '#111';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2 + s * 64, h * .45); c.lineTo(w / 2 + s * 40, h * .5); c.stroke(); c.beginPath(); c.moveTo(w / 2 + s * 62, h * .65); c.lineTo(w / 2 + s * 38, h * .66); c.stroke(); }
  c.beginPath(); c.moveTo(w / 2 - 12, h * .25); c.lineTo(w / 2, h * .38); c.lineTo(w / 2 + 12, h * .25); c.stroke();
  c.fillStyle = '#f4f4f4'; c.beginPath(); c.ellipse(w / 2, h * .74, 30, 18, 0, 0, 7); c.fill();
  c.fillStyle = '#ffe23a'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + s * 24, h * .46, 10, 7, 0, 0, 7); c.fill(); }
  c.fillStyle = '#111'; for (const s of [-1, 1]) c.fillRect(w / 2 + s * 24 - 2, h * .46 - 6, 4, 12);
  c.beginPath(); c.ellipse(w / 2, h * .66, 9, 6, 0, 0, 7); c.fill();
});
const photoTex = (seed) => canvasTex(128, 160, (c, w, h) => {
  const r = rng(seed); c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, w, h); c.fillStyle = `hsl(${r() * 40 + 10},40%,55%)`; c.fillRect(10, 10, w - 20, h - 20);
  c.fillStyle = '#c98d5e'; c.beginPath(); c.arc(w / 2, h * .42, 26, 0, 7); c.fill(); c.fillStyle = '#f4f4f4'; c.fillRect(w / 2 - 34, h * .62, 68, 50);
  c.fillStyle = '#111'; c.fillRect(w / 2 - 18, h * .4, 36, 7); c.fillStyle = '#3a2a1a'; c.fillRect(w / 2 - 14, h * .5, 28, 6);
});

SETS.adda = function (opts = {}) {
  const g = new THREE.Group(); const lights = [];
  if (opts.outside) return addaOutside(g, opts);
  const wallM = M('#7a1e2a', { roughness: .85 }), lowM = M('#4a1218', { roughness: .8 });
  const floor = plane(g, 22, 18, M('#5a3a24', { roughness: .9 }), 0, 0, 0, 0, -Math.PI / 2); floor.receiveShadow = true;
  // tiles
  for (let x = -10; x <= 10; x += 2) box(.04, .02, 18, M('#4a2e1c'), x, .011, 0, g);
  plane(g, 20, 9, wallM, 0, 4.5, -8);
  for (const s of [-1, 1]) plane(g, 18, 9, wallM, s * 10, 4.5, 0, -s * Math.PI / 2);
  box(20, 1.6, .1, lowM, 0, .8, -7.94, g); for (const s of [-1, 1]) box(.1, 1.6, 16, lowM, s * 9.94, .8, 0, g);
  box(20, .14, .14, GOLD(), 0, 1.66, -7.9, g); box(20, .14, .14, GOLD(), 0, 7.6, -7.9, g);
  for (const s of [-1, 1]) { box(.14, .14, 16, GOLD(), s * 9.88, 1.66, 0, g); box(.14, .14, 16, GOLD(), s * 9.88, 7.6, 0, g); }
  // ceiling
  plane(g, 22, 18, M('#3a1014'), 0, 9, 0, 0, Math.PI / 2);
  // red carpet runner + platform + throne
  box(3.2, .04, 12, M('#c4142a', { roughness: .9 }), 0, .03, -1, g); for (const s of [-1, 1]) box(.18, .05, 12, GOLD(), s * 1.6, .035, -1, g);
  box(7, .5, 3.4, M('#2a1a12'), 0, .25, -6.1, g); box(7.1, .08, 3.5, GOLD(), 0, .52, -6.1, g);
  const th = new THREE.Group(); th.position.set(0, .5, -6.2); g.add(th);
  const red = M('#b0142a', { roughness: .6 }), gd = GOLD();
  { const k = rb(2.6, .7, 2.0, .15, red); k.position.set(0, .9, .1); th.add(k); }
  const back = rb(2.8, 3.6, .5, .25, red); back.position.set(0, 2.6, -.9); th.add(back);
  const crown = rb(3.2, .5, .6, .2, gd); crown.position.set(0, 4.5, -.9); th.add(crown);
  for (const s of [-1, 1]) { const arm = rb(.5, 1.1, 2.0, .15, gd); arm.position.set(s * 1.5, 1.4, .1); th.add(arm); sph(.3, gd, s * 1.5, 2.05, 1.0, th, 12); sph(.32, gd, s * 1.55, 4.75, -.9, th, 12); }
  { const k = rb(2.2, .25, 1.7, .1, M('#ffd21f')); k.position.set(0, 1.3, .15); th.add(k); }
  // tiger painting above + photos
  box(4.6, 3.1, .12, GOLD(), 0, 6.3, -7.9, g); plane(g, 4.2, 2.7, new THREE.MeshStandardMaterial({ map: tigerTex(), roughness: .8 }), 0, 6.3, -7.83);
  for (const s of [-1, 1]) { box(1.6, 2.0, .1, GOLD(), s * 6.2, 5.2, -7.92, g); plane(g, 1.4, 1.8, new THREE.MeshStandardMaterial({ map: photoTex(s > 0 ? 3 : 7), roughness: .8 }), s * 6.2, 5.2, -7.86); const m = mesh(new THREE.TorusGeometry(.6, .12, 8, 18), M('#ff8a1c'), false, false); m.position.set(s * 6.2, 5.0, -7.75); m.scale.set(1, 1.4, 1); g.add(m); }
  // cash table + crates + side lamps
  const tb = new THREE.Group(); tb.position.set(-6.6, 0, -3.2); g.add(tb); box(3, .2, 1.6, M('#3a2414'), 0, 1.6, 0, tb); for (const x of [-1.3, 1.3]) for (const z of [-.6, .6]) box(.16, 1.6, .16, M('#3a2414'), x, .8, z, tb);
  for (let i = 0; i < 6; i++) { const b = box(.7, .2, .36, M('#5fbf5a'), -.8 + (i % 3) * .8, 1.82 + Math.floor(i / 3) * .2, (i % 2) * .2 - .1, tb); box(.12, .21, .37, M('#f4f4f4'), 0, 0, 0, b); }
  for (const [x, z, s] of [[7.4, -6, 1.6], [8.2, -4.2, 1.2], [7.2, -4.4, 1.0]]) { const c = box(s, s, s, M('#8a6a3a', { roughness: .9 }), x, s / 2, z, g); c.rotation.y = x * .3; }
  for (const s of [-1, 1]) { cyl(.12, .2, 2.6, GOLD(), s * 4.2, 1.3, -6.8, g, 10); const sh = cyl(.5, .7, .7, new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffcc66', emissiveIntensity: 1.4 }), s * 4.2, 2.9, -6.8, g, 14); void sh; }
  // chandelier
  const ch = new THREE.Group(); ch.position.set(0, 7.4, -1); g.add(ch); cyl(.04, .04, 1.6, GOLD(), 0, .8, 0, ch, 6); const ring = mesh(new THREE.TorusGeometry(1.2, .08, 8, 28), GOLD(), false, false); ring.rotation.x = Math.PI / 2; ch.add(ring);
  const bm = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffd27a', emissiveIntensity: 2.2 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sph(.16, bm, Math.cos(a) * 1.2, .2, Math.sin(a) * 1.2, ch, 8); }
  for (const p of [[0, 7, -1], [0, 6, 4]]) { const L = new THREE.PointLight('#ffd9a0', 38, 22, 1.4); L.position.set(...p); g.add(L); lights.push(L); }
  const spots = { throne: { pos: [0, 0, -5.7], yaw: 0, seat: 1.93 }, front: { pos: [0, 0, 3], yaw: 180 }, left: { pos: [-5, 0, -1.5] }, right: { pos: [5, 0, -1.5] }, door: { pos: [0, 0, 6], yaw: 180 } };
  return { group: g, interior: true, spots, setMood(m) { for (const L of lights) L.intensity = m === 'night' ? 20 : 38; }, nightLight: { pos: [0, 5, 4], color: '#ffb070', intensity: 20 } };
};

function addaOutside(g, opts) {
  const ground = plane(g, 120, 120, M('#c7c9cf', { roughness: 1 }), 0, 0, 0, 0, -Math.PI / 2); ground.receiveShadow = true;
  plane(g, 120, 40, M('#7cc451', { roughness: 1 }), 0, .005, 30, 0, -Math.PI / 2);
  const H = new THREE.Group(); H.position.set(0, 0, -6); g.add(H);
  const wm = M('#f08a5a', { roughness: .85 }), trim = M('#ffffff');
  box(24, 13, 4, wm, 0, 6.5, -2, H); box(24.4, .5, 4.4, trim, 0, 6.6, -2, H); box(24.4, .6, 4.4, trim, 0, 13.1, -2, H);
  for (const x of [-8, -4, 4, 8]) { box(2.4, 2.6, .2, M('#2a3a5a'), x, 9.6, .02, H); box(2.8, .25, .3, trim, x, 8.2, .05, H); for (let i = 0; i < 5; i++) box(.08, 2.6, .12, M('#333'), x - 1 + i * .5, 9.6, .14, H); }
  // big iron gate
  const gate = new THREE.Group(); gate.position.set(0, 0, .1); H.add(gate); const iron = M('#1d1d22', { metalness: .6, roughness: .4 });
  for (const s of [-1, 1]) { box(1.2, 7.2, 1.2, M('#d9d2c4'), s * 4.2, 3.6, 0, gate); sph(.7, GOLD(), s * 4.2, 7.6, 0, gate, 12); }
  box(7.2, .25, .2, iron, 0, 5.6, 0, gate); box(7.2, .25, .2, iron, 0, .6, 0, gate);
  for (let i = 0; i < 15; i++) { box(.12, 5.2, .12, iron, -3.5 + i * .5, 3.1, 0, gate); const t = mesh(new THREE.ConeGeometry(.14, .4, 6), GOLD(), false, false); t.position.set(-3.5 + i * .5, 5.9, 0); gate.add(t); }
  // board
  const bd = textPlane(6, 1.4, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2c230'; c.lineWidth = 10; c.strokeRect(6, 6, w - 12, h - 12); fitText(c, ['भैया जी का अड्डा'], w, h, { color: '#f2c230', maxSize: 90 }); });
  bd.position.set(0, 7.3, .2); H.add(bd);
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 14, 0, -2); g.add(p); cyl(.5, .6, 5, M('#8a5a36'), 0, 2.5, 0, p, 8); sph(2.6, M('#3fa94a'), 0, 6, 0, p, 12); }
  const spots = { gate: { pos: [0, 0, -3.6] }, front: { pos: [0, 0, 3], yaw: 180 }, left: { pos: [-5, 0, 0] }, right: { pos: [5, 0, 0] } };
  return { group: g, spots };
}

SETS.dubai = function (opts = {}) {
  const g = new THREE.Group();
  const sand = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#ecc98a'; c.fillRect(0, 0, w, h); const r = rng(4); for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(200,150,80,.25)' : 'rgba(255,240,200,.3)'; c.fillRect(r() * w, r() * h, 3, 3); } });
  sand.wrapS = sand.wrapT = THREE.RepeatWrapping; sand.repeat.set(30, 30);
  const gnd = plane(g, 400, 400, M('#ffffff', { map: sand, roughness: 1 }), 0, 0, 0, 0, -Math.PI / 2); gnd.receiveShadow = true;
  // dunes
  for (const [x, z, r] of [[-30, -40, 14], [26, -46, 18], [-60, -70, 22], [60, -80, 26]]) { const d = sph(r, M('#e2b874', { roughness: 1 }), x, -r * .65, z, g, 18); d.scale.y = .6; }
  // Burj Khalifa: stacked tapering segments
  const glass = M('#9fc4e6', { metalness: .55, roughness: .2 }), steel = M('#d9e2ec', { metalness: .6, roughness: .3 });
  const B = new THREE.Group(); B.position.set(10, 0, -70); g.add(B); let y = 0;
  for (const [r, hgt] of [[5, 14], [4.2, 12], [3.4, 11], [2.6, 10], [1.9, 9], [1.2, 8], [.7, 7]]) { cyl(r * .92, r, hgt, glass, 0, y + hgt / 2, 0, B, 6); for (const a of [0, 2.09, 4.19]) box(r * .5, hgt * .9, r * .5, steel, Math.cos(a) * r * .8, y + hgt * .45, Math.sin(a) * r * .8, B); y += hgt; }
  cyl(.08, .3, 14, steel, 0, y + 7, 0, B, 6);
  const r = rng(12); const tw = [M('#7fa7d6', { metalness: .4, roughness: .3 }), M('#b9c9dc', { metalness: .3, roughness: .4 }), M('#5f86b8', { metalness: .4, roughness: .3 })];
  for (let i = 0; i < 14; i++) { const x = -70 + i * 11 + r() * 4; if (Math.abs(x - 10) < 9) continue; const h = 14 + r() * 26, w = 4 + r() * 4; box(w, h, w, tw[i % 3], x, h / 2, -78 - r() * 12, g); }
  // palms
  const palm = (x, z, s = 1) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s); g.add(p); for (let i = 0; i < 6; i++) { const seg = cyl(.32 - i * .02, .36 - i * .02, 1.1, M('#9a6a3a'), Math.sin(i * .3) * .3 * i * .2, .55 + i * 1.05, 0, p, 8); seg.rotation.z = .05 * i; }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const l = box(3.4, .12, .8, M('#2f9a3a'), Math.cos(a) * 1.6, 6.3, Math.sin(a) * 1.6, p); l.rotation.y = -a; l.rotation.z = -.45; } };
  palm(-7, -6, 1.1); palm(8, -8, 1.2); palm(-14, -18, 1.3); palm(16, -20, 1.0);
  const bd = textPlane(5, 1.6, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c4142a'; c.lineWidth = 14; c.strokeRect(8, 8, w - 16, h - 16); fitText(c, ['DUBAI'], w, h, { color: '#c4142a', maxSize: 130 }); });
  const bg = new THREE.Group(); bg.position.set(-4.5, 0, -5); g.add(bg); for (const s of [-1, 1]) cyl(.12, .12, 4, M('#555'), s * 2, 2, 0, bg, 8); bd.position.set(0, 4.2, .1); bg.add(bd);
  const spots = { center: { pos: [0, 0, 2] }, left: { pos: [-4, 0, 2] }, right: { pos: [4, 0, 2] } };
  return { group: g, spots };
};
