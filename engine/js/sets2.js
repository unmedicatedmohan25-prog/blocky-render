// Detailed close-up sets (truth-and-size episode): textured house front, kid's room, inside an air duct.
// Built for tight framing like the reference shorts: rich surfaces, depth, props close to camera.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';

// ---------------------------------------------------------------- hi-res textures
const TX = {};
const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y ?? x); return t; };
function grain(g, w, h, amt, seed) { const r = rng(seed); const id = g.getImageData(0, 0, w, h); for (let i = 0; i < id.data.length; i += 4) { const n = (r() - .5) * amt; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; } g.putImageData(id, 0, 0); }
export function T2(name, opt = {}) {
  const key = name + JSON.stringify(opt); if (TX[key]) return TX[key];
  let t;
  switch (name) {
    case 'stonewall': t = canvasTex(512, 512, (g, w, h) => { // irregular rounded stones, warm grey/beige
      const r = rng(opt.seed || 3); g.fillStyle = '#6f6558'; g.fillRect(0, 0, w, h);
      let y = 0; while (y < h) { const rh = 34 + r() * 26; let x = -r() * 40; while (x < w) { const rw = 50 + r() * 60; const l = 58 + r() * 22, hue = 30 + r() * 14, sat = 8 + r() * 14;
        g.fillStyle = `hsl(${hue},${sat}%,${l}%)`; g.beginPath(); g.roundRect(x + 3, y + 3, rw - 6, rh - 6, 12); g.fill();
        const gr = g.createLinearGradient(0, y, 0, y + rh); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.beginPath(); g.roundRect(x + 3, y + 3, rw - 6, rh - 6, 12); g.fill();
        if (x + rw > w) { g.fillStyle = `hsl(${hue},${sat}%,${l}%)`; g.beginPath(); g.roundRect(x + 3 - w, y + 3, rw - 6, rh - 6, 12); g.fill(); }
        x += rw; } y += rh; }
      grain(g, w, h, 26, 9); }); rep(t, opt.rx || 1, opt.ry || 1); break;
    case 'plaster': t = canvasTex(512, 512, (g, w, h) => { const r = rng(opt.seed || 5); g.fillStyle = opt.color || '#efd9b4'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${r() < .5 ? '120,90,60' : '255,255,240'},${.03 + r() * .05})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 14 + r() * 60, r() * 3, 0, 7); g.fill(); }
      const st = g.createLinearGradient(0, h * .75, 0, h); st.addColorStop(0, 'rgba(90,70,40,0)'); st.addColorStop(1, 'rgba(90,70,40,.18)'); g.fillStyle = st; g.fillRect(0, 0, w, h);
      grain(g, w, h, 16, 6); }); rep(t, opt.rx || 1, opt.ry || 1); break;
    case 'woodv': t = canvasTex(256, 512, (g, w, h) => { const r = rng(opt.seed || 7); const base = opt.color || '#7a4526'; const n = opt.planks || 4;
      for (let i = 0; i < n; i++) { const x0 = i * w / n; g.fillStyle = base; g.fillRect(x0, 0, w / n, h); g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,220,180'},${.05 + r() * .08})`; g.fillRect(x0, 0, w / n, h);
        for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(40,18,6,${.12 + r() * .22})`; g.lineWidth = 1 + r() * 2; const xx = x0 + r() * w / n; g.beginPath(); g.moveTo(xx, 0); g.bezierCurveTo(xx + r() * 10 - 5, h * .3, xx + r() * 10 - 5, h * .7, xx + r() * 6 - 3, h); g.stroke(); }
        g.fillStyle = 'rgba(20,8,2,.55)'; g.fillRect(x0, 0, 3, h); }
      grain(g, w, h, 14, 8); }); rep(t, opt.rx || 1, opt.ry || 1); break;
    case 'planks2': t = canvasTex(512, 512, (g, w, h) => { const r = rng(31); for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${26 + r() * 6},${42 + r() * 12}%,${38 + r() * 10}%)`; g.fillRect(0, i * 64, w, 64);
        for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(50,22,8,${.1 + r() * .2})`; g.lineWidth = 1 + r() * 1.5; const yy = i * 64 + r() * 64; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + r() * 6 - 3, w * .7, yy + r() * 6 - 3, w, yy); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 64, w, 3); for (let k = 0; k < 2; k++) g.fillRect(r() * w, i * 64, 3, 64); } grain(g, w, h, 12, 4); }); rep(t, opt.rx || 3, opt.ry || 3); break;
    case 'paving': t = canvasTex(512, 512, (g, w, h) => { const r = rng(11); g.fillStyle = '#8b7d6a'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 128) for (let x = ((y / 128) % 2) * 64 - 64; x < w; x += 128) { g.fillStyle = `hsl(${32 + r() * 8},${18 + r() * 10}%,${66 + r() * 10}%)`; g.fillRect(x + 4, y + 4, 120, 120); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 4, y + 104, 120, 20); }
      grain(g, w, h, 22, 12); }); rep(t, opt.rx || 2, opt.ry || 2); break;
    case 'grass2': t = canvasTex(512, 512, (g, w, h) => { const r = rng(13); g.fillStyle = '#4f8f2f'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) { const x = r() * w, y = r() * h, l = 5 + r() * 10; g.strokeStyle = `hsl(${88 + r() * 24},${45 + r() * 20}%,${26 + r() * 22}%)`; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y - l); g.stroke(); } }); rep(t, opt.rx || 6, opt.ry || 6); break;
    case 'wallpaper': t = canvasTex(512, 512, (g, w, h) => { const r = rng(17); g.fillStyle = opt.color || '#f2c6c9'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 0, 22, h); }
      const fl = (cx, cy, s) => { g.fillStyle = opt.flower || '#d9536a'; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; g.beginPath(); g.ellipse(cx + Math.cos(a) * s * .55, cy + Math.sin(a) * s * .55, s * .42, s * .3, a, 0, 7); g.fill(); } g.fillStyle = '#ffd56b'; g.beginPath(); g.arc(cx, cy, s * .25, 0, 7); g.fill(); g.strokeStyle = '#6aa05a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + s * .5); g.quadraticCurveTo(cx + s * .4, cy + s, cx + s * .1, cy + s * 1.4); g.stroke(); };
      for (let y = 32; y < h; y += 96) for (let x = 32 + ((y / 96) % 2) * 48; x < w; x += 96) fl(x, y, 14 + r() * 4);
      grain(g, w, h, 8, 2); }); rep(t, opt.rx || 3, opt.ry || 2); break;
    case 'metal': t = canvasTex(512, 512, (g, w, h) => { const r = rng(19); g.fillStyle = opt.color || '#9aa2aa'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.03 + r() * .05})`; g.lineWidth = 1; const y = r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + r() * 4 - 2); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h / 2, w, 4); for (let x = 16; x < w; x += 48) for (const y of [14, h / 2 + 12]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x - 1, y - 1, 2, 0, 7); g.fill(); }
      const gr = g.createRadialGradient(w * .5, h * .5, 10, w * .5, h * .5, w * .7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); grain(g, w, h, 10, 3); }); rep(t, opt.rx || 1, opt.ry || 1); break;
    case 'jaali': t = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = opt.color || '#f3ead8'; g.lineWidth = 16; for (let i = -h; i < w + h; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } g.strokeRect(0, 0, w, h); }); rep(t, opt.rx || 2, opt.ry || 2); break;
    case 'rangoli': t = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const C = ['#e8352e', '#ffd21f', '#1f8a5a', '#1f6fbf', '#ff7ab0', '#ffffff']; for (let ring = 5; ring >= 0; ring--) { const R = 40 + ring * 38; g.fillStyle = C[ring % C.length]; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; const rr = k % 2 ? R * .82 : R; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.closePath(); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, 22, 0, 7); g.fill(); }); break;
    case 'sky2': t = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3c8cf0'); gr.addColorStop(1, '#cfe9ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(9); g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 10; i++) { const x = r() * w, y = 60 + r() * h * .5; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 22, y + r() * 10, 18 + r() * 14, 0, 7); g.fill(); } } }); break;
  }
  TX[key] = t; return t;
}
const MT = (name, opt = {}, mopt = {}) => M('#ffffff', { map: T2(name, opt), roughness: .9, ...mopt });

// ---------------------------------------------------------------- reusable detailed pieces
function bush(g, x, z, s = 1, color = '#3f8a2a', flowers = null, seed = 1) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.scale.setScalar(s); g.add(b); const r = rng(seed);
  for (let i = 0; i < 9; i++) { const m = sph(.55 + r() * .35, M(i % 3 ? color : '#356f22', { roughness: 1, flatShading: true }), (r() - .5) * 1.8, .45 + r() * .7, (r() - .5) * 1.0, b, 7); void m; }
  if (flowers) for (let i = 0; i < 12; i++) sph(.12, M(flowers[i % flowers.length], { roughness: .6 }), (r() - .5) * 1.9, .7 + r() * .7, .3 + r() * .5, b, 6);
  return b;
}
function pot(g, x, z, s = 1, plant = '#3f9e3a', flowerC = null) {
  const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s); g.add(p);
  cyl(.55, .4, .9, M('#b5552e', { roughness: .8 }), 0, .45, 0, p, 16); cyl(.62, .62, .14, M('#c4643a'), 0, .9, 0, p, 16);
  const r = rng(Math.round(x * 31 + z * 17));
  for (let i = 0; i < 7; i++) { const l = box(.22, 1.2 + r() * .6, .06, M(plant, { roughness: .8 }), 0, 1.4, 0, p); l.rotation.set((r() - .5) * 1.0, r() * 6, (r() - .5) * 1.0); }
  if (flowerC) for (let i = 0; i < 5; i++) sph(.14, M(flowerC), (r() - .5) * .8, 1.8 + r() * .5, (r() - .5) * .8, p, 8);
  return p;
}
function lantern(g, x, y, z) {
  const l = new THREE.Group(); l.position.set(x, y, z); g.add(l); const bm = M('#2a2420', { metalness: .6, roughness: .4 });
  box(.12, .12, .7, bm, 0, .25, -.3, l); box(.6, .1, .6, bm, 0, 0, 0, l); box(.6, .1, .6, bm, 0, -.9, 0, l);
  const glass = new THREE.MeshStandardMaterial({ color: '#ffe7a8', emissive: '#ffb84d', emissiveIntensity: .8, transparent: true, opacity: .85 }); box(.46, .8, .46, glass, 0, -.45, 0, l);
  for (const sx of [-.27, .27]) for (const sz of [-.27, .27]) box(.06, .9, .06, bm, sx, -.45, sz, l);
  const L = new THREE.PointLight('#ffbf6a', 4, 9, 1.8); L.position.set(0, -.5, .4); l.add(L); return { L, glass };
}
function toran(g, x, y, z, w) { const C = ['#ff8f00', '#ffcf1f', '#ff6f00']; for (let i = 0; i <= 14; i++) { const u = i / 14; const sag = Math.sin(u * Math.PI) * .35; sph(.16, M(C[i % 3], { roughness: .9 }), x - w / 2 + u * w, y - sag, z, g, 8); if (i % 2) { const lf = box(.18, .5, .04, M('#2f7a2a'), x - w / 2 + u * w, y - sag - .35, z, g); lf.castShadow = false; } } }
function windowFrame(g, x, y, z, w, h, { shutter = '#2f7a5a', lit = false, sky = true } = {}) {
  const wg = new THREE.Group(); wg.position.set(x, y, z); g.add(wg);
  const frame = M('#5a3420', { roughness: .7 });
  const pane = new THREE.MeshStandardMaterial({ color: sky ? '#ffffff' : '#1d2a35', map: sky ? T2('sky2') : null, emissive: '#ffffff', emissiveMap: sky ? T2('sky2') : null, emissiveIntensity: sky ? .55 : 0, roughness: .2 });
  const p = mesh(new THREE.PlaneGeometry(w, h), pane, false, false); p.position.z = -.12; wg.add(p);
  const ja = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: T2('jaali', { rx: w / 1.2, ry: h / 1.2 }), transparent: true, alphaTest: .4, roughness: .7, side: THREE.DoubleSide }), true, false); ja.position.z = -.02; wg.add(ja);
  box(w + .5, .3, .4, frame, 0, h / 2 + .15, 0, wg); box(w + .7, .25, .7, M('#e8dcc4'), 0, -h / 2 - .12, .15, wg); for (const s of [-1, 1]) box(.25, h, .4, frame, s * (w / 2 + .12), 0, 0, wg);
  const arch = mesh(new THREE.CylinderGeometry(w / 2 + .25, w / 2 + .25, .4, 24, 1, false, -Math.PI / 2, Math.PI), frame); arch.rotation.x = Math.PI / 2; arch.rotation.y = 0; arch.position.y = h / 2 + .15; arch.scale.y = 1; wg.add(arch); arch.rotation.z = 0;
  if (shutter) for (const s of [-1, 1]) { const sh = box(w / 2, h, .12, MT('woodv', { color: shutter, planks: 3 }), s * (w * .75 + .25), 0, .1, wg); sh.rotation.y = s * .25; }
  return { pane, wg };
}
function carvedDoor(g, x, z, { color = '#6b3a1e', w = 3.0, h = 5.0, open = 0 } = {}) {
  const d = new THREE.Group(); d.position.set(x, 0, z); g.add(d);
  const frameM = MT('woodv', { color: '#4a2814', planks: 2 }); const brass = M('#d4a63a', { metalness: .85, roughness: .3 });
  box(w + 1.0, .5, .6, frameM, 0, h + .25, 0, d); for (const s of [-1, 1]) box(.5, h + .5, .6, frameM, s * (w / 2 + .25), (h + .5) / 2, 0, d);
  box(w + 1.6, .25, 1.4, M('#d8ccb4', { roughness: .9 }), 0, .12, .5, d); box(w + 2.2, .25, 2.0, M('#cfc2a8', { roughness: .9 }), 0, -.08, .9, d); // steps
  const leaves = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * w / 2, 0, -.05); d.add(piv); const lf = box(w / 2, h, .2, MT('woodv', { color, planks: 3, seed: s + 3 }), -s * w / 4, h / 2, 0, piv);
    void lf; for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) sph(.08, brass, -s * (w / 4) + (j - .5) * w * .22, 1 + k * 1.1, .12, piv, 8);
    box(w / 2 - .3, .1, .05, M('#3a1e0c'), -s * w / 4, h * .55, .11, piv); const ring = mesh(new THREE.TorusGeometry(.16, .04, 8, 16), brass); ring.position.set(-s * (w / 2 - .35), h * .5, .16); piv.add(ring); leaves.push({ piv, s }); }
  const setOpen = (k) => leaves.forEach(({ piv, s }) => piv.rotation.y = -s * k * 1.4); setOpen(open);
  return { d, setOpen };
}
function vent(g, x, y, z, w = 1.6, h = 1.0, ry = 0) {
  const v = new THREE.Group(); v.position.set(x, y, z); v.rotation.y = ry; g.add(v); const fm = M('#d8d2c4', { roughness: .6 });
  box(w + .3, .15, .25, fm, 0, h / 2, 0, v); box(w + .3, .15, .25, fm, 0, -h / 2, 0, v); for (const s of [-1, 1]) box(.15, h, .25, fm, s * w / 2, 0, 0, v);
  box(w, h, .05, M('#111111', { roughness: 1 }), 0, 0, -.12, v); for (let i = 0; i < 7; i++) { const sl = box(w - .1, .07, .2, fm, 0, -h / 2 + .15 + i * (h - .3) / 6, 0, v); sl.rotation.x = -.5; }
  return v;
}

// ---------------------------------------------------------------- SETS
Object.assign(SETS, {
  // Front of a family house, made for close/medium shots. Facade at z = -3 facing +z.
  ghar(opts = {}) {
    const g = new THREE.Group(); const lights = [];
    const gr = mesh(new THREE.PlaneGeometry(200, 200), MT('grass2', { rx: 40, ry: 40 }), false, true); gr.rotation.x = -Math.PI / 2; gr.position.y = -.02; g.add(gr);
    const path = mesh(new THREE.PlaneGeometry(5, 30), MT('paving', { rx: 1.2, ry: 7 }), false, true); path.rotation.x = -Math.PI / 2; path.position.set(opts.doorX ?? 0, .01, 12); g.add(path);
    const yard = mesh(new THREE.PlaneGeometry(26, 4), MT('paving', { rx: 6, ry: 1 }), false, true); yard.rotation.x = -Math.PI / 2; yard.position.set(0, .015, -1); g.add(yard);
    const W = 26, H = 13, z0 = -3; const dx = opts.doorX ?? 0;
    // facade: stone base + plaster upper, wooden beams (haveli look)
    const base = mesh(new THREE.PlaneGeometry(W, 2.2), MT('stonewall', { rx: 5, ry: .45 }), true, true); base.position.set(0, 1.1, z0 + .02); g.add(base);
    box(W, 2.2, .6, MT('stonewall', { rx: 5, ry: .45 }), 0, 1.1, z0 - .3, g);
    const up = mesh(new THREE.PlaneGeometry(W, H - 2.2), MT('plaster', { color: opts.wall || '#f0d6ad', rx: 3, ry: 1.5 }), true, true); up.position.set(0, 2.2 + (H - 2.2) / 2, z0); g.add(up);
    box(W, H, 1, M('#e6c99a'), 0, H / 2, z0 - .55, g);
    const beam = MT('woodv', { color: '#5a3018', planks: 1, rx: 1, ry: 1 });
    box(W + .4, .45, .5, beam, 0, 2.3, z0 + .2, g); box(W + .4, .45, .5, beam, 0, 7.4, z0 + .2, g); box(W + 1.4, .7, 2.2, M('#e8dcc4', { roughness: .9 }), 0, 7.9, z0 + .9, g); // chajja
    for (const bx of [-12.6, -6.5, 6.5, 12.6]) box(.45, H - 2.2, .45, beam, bx, 2.2 + (H - 2.2) / 2, z0 + .2, g);
    for (const bx of [-9.5, 9.5]) { const br = box(.35, 1.4, .35, beam, bx, 7.1, z0 + .9, g); br.rotation.x = .7; }
    const door = carvedDoor(g, dx, z0 + .15, { color: opts.doorColor || '#7a3f1e', open: opts.doorOpen || 0 });
    toran(g, dx, 5.75, z0 + .55, 3.6);
    const winL = windowFrame(g, dx - 6.5 + (opts.winShift || 0), 4.6, z0 + .2, 2.6, 2.6, { shutter: opts.shutter || '#2f7a5a', sky: false });
    const winR = windowFrame(g, dx + 6.5, 4.6, z0 + .2, 2.6, 2.6, { shutter: opts.shutter || '#2f7a5a', sky: false });
    const winU = windowFrame(g, dx, 10.2, z0 + .2, 2.4, 2.0, { shutter: opts.shutter || '#2f7a5a', sky: false });
    // jharokha balcony upstairs right
    box(4.2, .4, 1.6, M('#e8dcc4'), dx + 6.5, 8.6, z0 + 1, g); for (let i = 0; i < 7; i++) cyl(.08, .08, 1.2, M('#e8dcc4'), dx + 4.7 + i * .6, 9.3, z0 + 1.7, g, 8); box(4.2, .2, .2, M('#e8dcc4'), dx + 6.5, 9.95, z0 + 1.7, g);
    windowFrame(g, dx + 6.5, 10.3, z0 + .2, 2.2, 1.8, { shutter: opts.shutter || '#2f7a5a', sky: false });
    windowFrame(g, dx - 6.5, 10.3, z0 + .2, 2.2, 1.8, { shutter: opts.shutter || '#2f7a5a', sky: false });
    vent(g, dx + 12.2, 1.2, z0 + .15, 1.5, .9);
    lights.push(lantern(g, dx + 2.6, 5.2, z0 + .6)); lights.push(lantern(g, dx - 2.6, 5.2, z0 + .6));
    // rangoli at the door
    const rg = mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshStandardMaterial({ map: T2('rangoli'), transparent: true, roughness: 1 }), false, true); rg.rotation.x = -Math.PI / 2; rg.position.set(dx, .03, z0 + 3.4); g.add(rg);
    // garden: beds, bushes with flowers, pots, tulsi stand
    for (const s of [-1, 1]) { const bed = mesh(new THREE.BoxGeometry(7, .5, 2.2), MT('stonewall', { rx: 1.6, ry: .2, seed: 7 })); bed.position.set(dx + s * 7.5, .25, z0 + 1.4); g.add(bed); const soil = box(6.6, .1, 1.9, M('#5a3a22', { roughness: 1 }), dx + s * 7.5, .52, z0 + 1.4, g); void soil;
      for (let i = 0; i < 4; i++) bush(g, dx + s * (5 + i * 1.7), z0 + 1.5, .85, i % 2 ? '#3f8a2a' : '#4c9a30', ['#ff5f8f', '#ffd21f', '#ffffff', '#ff8f1f'], 10 + i + (s > 0 ? 7 : 0)).position.y = .5; }
    pot(g, dx + 2.4, z0 + 1.6, .9, '#3f9e3a', '#ff8f1f'); pot(g, dx - 2.4, z0 + 1.6, .9, '#3f9e3a', '#ff5f8f');
    const tulsi = new THREE.Group(); tulsi.position.set(dx - 4.2, 0, z0 + 6.5); g.add(tulsi); box(1.4, 1.8, 1.4, MT('plaster', { color: '#e9a07a' }), 0, .9, 0, tulsi); box(1.6, .2, 1.6, M('#d98a62'), 0, 1.85, 0, tulsi); pot(tulsi, 0, 0, .6, '#2f7a2a').position.y = 1.9;
    // background: neighbours, trees, low wall, sky handled by mood
    for (const [x, c] of [[-24, '#d9b78a'], [24, '#c9d6a8']]) { box(18, 11, 8, MT('plaster', { color: c, rx: 2, ry: 1, seed: x }), x, 5.5, -7, g); box(18.4, .6, 8.4, M('#e8dcc4'), x, 11.1, -7, g); }
    for (const [x, z, s] of [[-15, -10, 1.6], [16, -11, 1.8], [-30, 6, 1.4], [30, 4, 1.5]]) { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); cyl(.35, .5, 3.4, M('#6b4425'), 0, 1.7, 0, t, 8); const r = rng(Math.round(x)); for (let i = 0; i < 7; i++) sph(1.4 + r() * .6, M(i % 2 ? '#3f8a2a' : '#2f7422', { flatShading: true, roughness: 1 }), (r() - .5) * 2.6, 4.2 + r() * 1.8, (r() - .5) * 2.2, t, 8); }
    for (const s of [-1, 1]) box(10, 1.4, .8, MT('stonewall', { rx: 2, ry: .3, seed: 4 }), dx + s * 9, .7, 13, g);
    const spots = { door: { pos: [dx, 0, z0 + 2.6], yaw: 0 }, front: { pos: [dx, 0, z0 + 5.5], yaw: 0 }, left: { pos: [dx - 3, 0, z0 + 5], yaw: 15 }, right: { pos: [dx + 3, 0, z0 + 5], yaw: -15 }, path: { pos: [dx, 0, z0 + 9], yaw: 0 }, vent: { pos: [dx + 10.5, 0, z0 + 2.2], yaw: 180 }, ventIn: { pos: [dx + 10.5, .75, z0 + .2], yaw: 180 }, winL: { pos: [dx - 6.5, 0, z0 + 3], yaw: 0 }, winR: { pos: [dx + 6.5, 0, z0 + 3], yaw: 0 }, center: { pos: [dx, 0, z0 + 6] } };
    return {
      group: g, interior: false, spots, walkZone: { x: [-10, 10], z: [4, 8] }, crowd: { center: [dx, 0, z0 + 9], yaw: 180 },
      setDoor: door.setOpen, windows: [winL, winR, winU],
      setMood(m) { for (const { L, glass } of lights) { L.intensity = m === 'night' ? 14 : 3; glass.emissiveIntensity = m === 'night' ? 2.2 : .8; } [winL, winR, winU].forEach(w => { w.pane.emissiveIntensity = m === 'night' ? .9 : 0; w.pane.emissive.set(m === 'night' ? '#ffb24d' : '#000000'); }); },
      nightLight: { pos: [dx, 8, 10], color: '#7a8cff', intensity: 20 },
    };
  },

  // Little sister's room: floral wallpaper, bed against the back wall, window, toys, floor vent.
  kamra(opts = {}) {
    const g = new THREE.Group(); const w = 16, d = 14, h = 8;
    const fl = mesh(new THREE.PlaneGeometry(w, d), MT('planks2', { rx: 3, ry: 3 }), false, true); fl.rotation.x = -Math.PI / 2; g.add(fl);
    const wp = MT('wallpaper', { color: opts.wall || '#f4c7cc', rx: 4, ry: 2 });
    const wall = (W2, x, z, ry) => { const u = mesh(new THREE.PlaneGeometry(W2, h - 1.4), wp, false, true); u.position.set(x, 1.4 + (h - 1.4) / 2, z); u.rotation.y = ry; g.add(u); const l = mesh(new THREE.PlaneGeometry(W2, 1.4), MT('woodv', { color: '#8a5a3a', planks: 8, rx: W2 / 3 }), false, true); l.position.set(x, .7, z); l.rotation.y = ry; g.add(l); box(W2, .18, .14, M('#f4ede0'), 0, 0, 0).position.set(x, 1.45, z); };
    wall(w, 0, -d / 2, 0); wall(d, -w / 2, 0, Math.PI / 2); wall(d, w / 2, 0, -Math.PI / 2);
    for (const [W2, x, z, ry] of [[w, 0, -d / 2 + .07, 0]]) { const tr = box(W2, .18, .14, M('#f4ede0'), x, 1.45, z, g); tr.rotation.y = ry; }
    const ce = mesh(new THREE.PlaneGeometry(w, d), M('#fbf4ec'), false, false); ce.rotation.x = Math.PI / 2; ce.position.y = h; g.add(ce);
    const win = windowFrame(g, 3.5, 4.8, -d / 2 + .25, 3.4, 2.8, { shutter: null, sky: !opts.night }); void win;
    // curtains
    for (const s of [-1, 1]) { const c = mesh(new THREE.BoxGeometry(1.1, 3.8, .15), M(opts.curtain || '#ffffff', { roughness: 1 })); c.position.set(3.5 + s * 2.5, 4.6, -d / 2 + .45); g.add(c); }
    // bed
    const bed = new THREE.Group(); bed.position.set(-3.2, 0, -3.4); g.add(bed); const wm = MT('woodv', { color: '#b07a4a', planks: 4 });
    box(4.0, 1.0, 6.6, wm, 0, .5, 0, bed); box(4.1, 3.2, .4, wm, 0, 1.6, -3.3, bed); box(3.8, .6, 6.2, M('#ffffff', { roughness: 1 }), 0, 1.3, 0, bed);
    const bl = mesh(new RoundedBoxGeometry(4.1, .35, 4.2, 2, .14), M(opts.blanket || '#ff9fc0', { roughness: 1 })); bl.position.set(0, 1.72, 1.0); bed.add(bl);
    const pil = mesh(new RoundedBoxGeometry(2.6, .5, 1.1, 2, .22), M('#ffffff', { roughness: 1 })); pil.position.set(0, 1.85, -2.4); bed.add(pil);
    box(4.2, .3, 6.8, M('#000', { transparent: true, opacity: .0 }), 0, .15, 0, bed);
    // under-bed darkness
    box(3.8, .9, 6.2, M('#120d0a', { roughness: 1 }), 0, .45, 0, bed).scale.set(.98, .9, .98);
    // toys + rug + shelf
    const rug = mesh(new THREE.CircleGeometry(2.6, 40), M('#9fd6ff', { roughness: 1 }), false, true); rug.rotation.x = -Math.PI / 2; rug.position.set(2.2, .02, 1.6); g.add(rug);
    const teddy = new THREE.Group(); teddy.position.set(6.6, 0, -6.0); g.add(teddy); const tb = M('#b07a4a', { roughness: 1 }); sph(.7, tb, 0, .7, 0, teddy, 14); sph(.5, tb, 0, 1.7, 0, teddy, 14); for (const s of [-1, 1]) sph(.2, tb, s * .38, 2.1, 0, teddy, 10);
    const shelf = new THREE.Group(); shelf.position.set(-7.6, 4.2, 2); shelf.rotation.y = Math.PI / 2; g.add(shelf); box(3.5, .15, .9, wm, 0, 0, 0, shelf); const C = ['#e8352e', '#1f6fbf', '#ffd21f', '#1f8a5a']; for (let i = 0; i < 6; i++) box(.3, .9 + (i % 3) * .15, .7, M(C[i % 4]), -1.4 + i * .42, .55, 0, shelf);
    const ventObj = vent(g, opts.ventX ?? 1.6, .7, -d / 2 + .13, 1.6, 1.0);
    const L1 = new THREE.PointLight('#fff1dc', 30, 30, 1.4); L1.position.set(0, 6.8, 1); g.add(L1);
    const spots = { bed: { pos: [-3.2, 0, -3.1], yaw: 0, bed: 1.55 }, bedside: { pos: [-.6, 0, -1.2], yaw: -40 }, underbed: { pos: [-3.2, 0, -1.0], yaw: 0 }, center: { pos: [1.5, 0, 1.5] }, window: { pos: [3.5, 0, -4.6], yaw: 180 }, vent: { pos: [opts.ventX ?? 1.6, 0, -d / 2 + .9], yaw: 0 }, door: { pos: [5, 0, 4.5] } };
    return { group: g, interior: true, spots, ventObj, setMood(m) { L1.intensity = m === 'night' ? 6 : 30; }, nightLight: { pos: [3.5, 4.8, -4], color: '#6b8cff', intensity: 18 } };
  },

  // Inside a metal air duct, running away from camera along -z.
  duct(opts = {}) {
    const g = new THREE.Group(); const s = opts.size || 3.2, L = 40;
    const mt = MT('metal', { rx: 1, ry: 1 }, { metalness: .55, roughness: .45 });
    const mFloor = M('#ffffff', { map: rep(T2('metal').clone(), 1, L / s), metalness: .55, roughness: .45 }); mFloor.map.needsUpdate = true;
    for (let k = 0; k < L / s; k++) { const z = -k * s; box(s, .1, s, mt, 0, 0, z, g); box(s, .1, s, mt, 0, s, z, g); box(.1, s, s, mt, -s / 2, s / 2, z, g); box(.1, s, s, mt, s / 2, s / 2, z, g); for (const sx of [-1, 1]) box(.12, s, .14, M('#6f767e', { metalness: .6, roughness: .4 }), sx * (s / 2 - .06), s / 2, z + s / 2, g); }
    // light at the far end through a grille
    const endZ = -(opts.end || 22); const glow = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshStandardMaterial({ color: opts.glow || '#ffd9a0', emissive: opts.glow || '#ffb060', emissiveIntensity: .45 })); glow.position.set(0, s / 2, endZ); g.add(glow);
    for (let i = 0; i < 6; i++) { const sl = box(s, .12, .1, M('#2a2a2a'), 0, .3 + i * (s - .6) / 5, endZ + .1, g); sl.castShadow = true; }
    const Lend = new THREE.PointLight(opts.glow || '#ffb060', 7, 30, 1.2); Lend.position.set(0, s / 2, endZ + 1); g.add(Lend);
    const Lcam = new THREE.PointLight('#cfd8ff', 6, 12, 1.5); Lcam.position.set(0, s * .8, 2); g.add(Lcam);
    return { group: g, interior: true, noSky: true, spots: { near: { pos: [0, .05, 0], yaw: 180 }, mid: { pos: [0, .05, -8], yaw: 180 }, far: { pos: [0, .05, endZ + 3], yaw: 180 } }, setMood() { } };
  },
});
