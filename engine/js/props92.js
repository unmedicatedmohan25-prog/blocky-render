// ep 92 "Battery 1%": your phone's battery is YOUR battery; one charger tower for the whole town, in the chowk.
// bat92    : battery over o.on's head (o.lv 0-100, colour by level, % number). anims set {to, dur}, off (fades out), heart (turns into a gold heart battery).
// fone92   : big phone (o.s) with a battery screen that shows the same level (o.lv) or a reel (o.reel). anim set {to, dur}.
// tower92  : the only charger: striped post with a socket, lamp and CHARGER board. o.on false = dead. anims off, on.   wire92: cable from o.a to o.b (points), glows while live (o.live).
// wall92   : brick wall with a man-shaped hole that bursts open. anim burst.      row92: o.n phones on the ground that fill up one after another. anim fill {dur}.
// chadar92 : blanket over somebody lying on the road (o.color, w, d). anim cover {dur}.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const find = (an, n) => an.find(a => a.n === n), prog = (a, t, d = .6) => a ? c01((t - a.t0) / (a.p?.dur || d)) : 0;
const HUE = l => l > 50 ? '#22d34f' : l > 20 ? '#ffc21a' : '#ff2b2b';
const level = (o, t, an) => { let l = o.lv ?? 100; for (const a of an.filter(x => x.n === 'set').sort((p, q) => p.t0 - q.t0)) l += ((a.p.to ?? l) - l) * io(prog(a, t)); return l; };
const FT = (c, px) => { c.font = `900 ${px}px 'BS Black', 'Arial Black', sans-serif`; };
function live(w, h, draw, W = 512) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(W * h / w); const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false }), false, false); let k0 = null;
  return { m, set(key, st) { const k = key + (document.fonts.check("900 50px 'BS Black'") ? 'f' : 'n'); if (k === k0) return; k0 = k; c.clearRect(0, 0, cv.width, cv.height); draw(c, cv.width, cv.height, st); tx.needsUpdate = true; } };
}
function battery(c, x, y, w, h, l, gold) {              // drawn battery with its number
  const b = h * .09; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x + w, y + h * .3, w * .06, h * .4, 8); c.fill(); c.fillStyle = '#10151f'; c.beginPath(); c.roundRect(x, y, w, h, h * .22); c.fill(); c.lineWidth = b; c.strokeStyle = '#ffffff'; c.stroke();
  c.save(); c.beginPath(); c.roundRect(x + b, y + b, w - 2 * b, h - 2 * b, h * .14); c.clip(); c.fillStyle = gold ? '#ffb400' : HUE(l); c.fillRect(x + b, y + b, (w - 2 * b) * Math.max(.05, l / 100), h - 2 * b); c.restore();
  c.textAlign = 'center'; c.textBaseline = 'middle'; FT(c, h * .56); c.lineWidth = h * .12; c.lineJoin = 'round'; c.strokeStyle = '#10151f'; const s = Math.round(l) + '%'; c.strokeText(s, x + w / 2, y + h * .53); c.fillStyle = '#fff'; c.fillText(s, x + w / 2, y + h * .53);
}
Object.assign(PROPS, {
  bat92(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 1, f = live(2.7 * s, 1.35 * s, (c, w, h, [l, gold]) => battery(c, 26, 26, w - 80, h - 52, l, gold)); g.add(f.m); const v = new THREE.Vector3();
    return { obj: g, update(t, an, sh) {
      const C = sh?.actors?.[o.on]?.c; g.visible = !!C; if (!C) return; C.root.updateMatrixWorld(true); g.updateMatrixWorld(); C.neck.getWorldPosition(v); g.worldToLocal(v);
      const l = level(o, t, an), gold = !!find(an, 'heart') && t >= find(an, 'heart').t0; f.set(Math.round(l) + (gold ? 'g' : ''), [l, gold]); const off = find(an, 'off'), u = prog(off, t, .3), ap = find(an, 'in'), a = ap ? prog(ap, t, .3) : 1;
      f.m.position.set(v.x + (o.dx || 0), v.y + 2.75 * (o.up ?? 1) + Math.sin(t * 2.4) * .06, v.z + (o.dz ?? .2)); const pulse = l <= 5 ? 1 + .05 * Math.sin(t * 9) : 1; f.m.scale.setScalar(Math.max(.001, pulse * (1 - u) * a)); f.m.visible = u < 1 && a > 0;
    } };
  },
  fone92(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 1, W = 2.2 * s, H = 4 * s; const b = rb(W, H, .24 * s, .12 * s, M('#14161c', { roughness: .4 })); b.position.y = H / 2; g.add(b);
    const f = live(W * .9, H * .93, (c, w, h, [l, k]) => {
      const gr = c.createLinearGradient(0, 0, 0, h); if (o.reel) { gr.addColorStop(0, '#ff4fa0'); gr.addColorStop(1, '#6a2cff'); } else { gr.addColorStop(0, '#1d2b64'); gr.addColorStop(1, '#0b1230'); } c.fillStyle = gr; c.beginPath(); c.roundRect(0, 0, w, h, 40); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (o.reel) { const y = -((k * h / 26) % h); for (let i = 0; i < 3; i++) { const q = y + i * h + h * .47; c.fillStyle = ['#ffd21f', '#2fe0c8', '#ff8a2b'][(i + Math.floor(k / 26)) % 3]; c.beginPath(); c.arc(w / 2, q - 30, w * .26, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w * .42, q - 100); c.lineTo(w * .42, q + 40); c.lineTo(w * .65, q - 30); c.fill(); } battery(c, w * .56, 30, w * .32, 66, l); c.fillStyle = '#fff'; FT(c, 64); c.fillText('REELS', w * .3, 66); }
      else battery(c, w * .1, h * .14, w * .74, h * .22, l);
    }); f.m.position.set(0, H / 2, .125 * s); g.add(f.m);
    return { obj: g, update(t, an) { const l = level(o, t, an), k = o.reel ? Math.floor(t * 30) : 0; f.set(Math.round(l) + '_' + k, [l, k]); } };
  },
  tower92(o = {}) {
    const g = new THREE.Group(), Y = M('#ffd21f', { roughness: .5 }), K = M('#1b1d24', { roughness: .6 }), G = M('#b9bfca', { roughness: .5 }); const base = cyl(1.5, 1.75, .5, G, 0, .25, 0, g);
    for (let i = 0; i < 7; i++) cyl(.62, .62, .72, i % 2 ? K : Y, 0, .86 + i * .72, 0, g); const bx = rb(2.1, 2.1, 1.5, .18, M('#f4f6fa', { roughness: .45 })); bx.position.set(0, 3.0, .2); g.add(bx);
    for (const x of [-.32, .32]) cyl(.12, .12, .1, K, x, 3.25, .97, g).rotation.x = Math.PI / 2; cyl(.17, .17, .1, K, 0, 2.62, .97, g).rotation.x = Math.PI / 2;
    const lm = new THREE.MeshStandardMaterial({ color: '#22d34f', emissive: '#22d34f', emissiveIntensity: 1.6 }), lamp = mesh(new THREE.SphereGeometry(.42, 20, 14), lm, false, false); lamp.position.set(0, 8.15, 0); g.add(lamp);
    const bd = rb(5.4, 1.7, .4, .14, M('#c4122f', { roughness: .5 })); bd.position.set(0, 6.75, .1); g.add(bd); const f = live(5.1, 1.42, (c, w, h, on) => { c.fillStyle = on ? '#e3183a' : '#5a1220'; c.beginPath(); c.roundRect(0, 0, w, h, 26); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; FT(c, h * .62); c.fillStyle = on ? '#ffffff' : '#9a7f86'; c.fillText('CHARGER', w / 2, h * .54); }, 900); f.m.position.set(0, 6.75, .32); g.add(f.m);
    return { obj: g, update(t, an) { let on = o.on !== false; for (const a of an) if (t >= a.t0) { if (a.n === 'off') on = false; if (a.n === 'on') on = true; } f.set(on ? 1 : 0, on); lm.emissiveIntensity = on ? 1.6 : 0; lm.color.set(on ? '#22d34f' : '#3a4048'); lm.emissive.set(on ? '#22d34f' : '#000000'); } };
  },
  wire92(o = {}) {
    const g = new THREE.Group(), A = new THREE.Vector3(...o.a), B = new THREE.Vector3(...o.b), m = A.clone().add(B).multiplyScalar(.5); m.y = Math.max(.12, Math.min(A.y, B.y) * .35);
    g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, m, B), 40, .075, 8), M(o.color || '#f2f4f8', { roughness: .6 })));
    const pl = rb(.62, .62, .34, .08, M('#ffffff', { roughness: .4 })); pl.position.copy(A); g.add(pl); return { obj: g, update() {} };
  },
  wall92(o = {}) {
    const g = new THREE.Group(), r = rng(7), P = [], cols = ['#c65a34', '#b84e2b', '#d2683f'], W = 5, H = 9; for (let j = 0; j < H; j++) for (let i = -W; i <= W; i++) { const x = i * 1.0 + (j % 2 ? .5 : 0), y = .35 + j * .7, b = rb(.96, .66, .7, .05, M(cols[Math.floor(r() * 3)], { roughness: .9 })); b.position.set(x, y, 0); g.add(b);
      if ((Math.abs(x) < 1.25 && y < 4.1) || (Math.abs(x) < 2.3 && y > 2.1 && y < 4.1) || (Math.abs(x) < .95 && y < 5.4)) P.push({ b, x, y, vx: x * 1.6 + (r() - .5) * 3, vy: 2 + r() * 5, vz: 5 + r() * 6, s: (r() - .5) * 12 }); }
    return { obj: g, update(t, an) { const a = find(an, 'burst'), v = a ? Math.max(0, t - a.t0) : 0; for (const p of P) { const y = p.y + p.vy * v - 11 * v * v, f = Math.max(.33, y), w = Math.min(v, (p.vy + Math.sqrt(p.vy * p.vy + 44 * Math.max(0, p.y - .33))) / 22); p.b.position.set(p.x + p.vx * w, v ? f : p.y, p.vz * w); p.b.rotation.set(p.s * w, p.s * .6 * w, 0); } } };
  },
  row92(o = {}) {
    const g = new THREE.Group(), n = o.n ?? 6, F = []; for (let i = 0; i < n; i++) { const h = new THREE.Group(), b = rb(1.0, 1.8, .16, .07, M('#14161c', { roughness: .4 })); h.add(b); const f = live(.86, 1.62, (c, w, H, l) => { c.fillStyle = '#152050'; c.beginPath(); c.roundRect(0, 0, w, H, 40); c.fill(); c.fillStyle = HUE(l); c.fillRect(30, H - 30 - (H - 60) * Math.max(.04, l / 100), w - 60, (H - 60) * Math.max(.04, l / 100)); c.textAlign = 'center'; c.textBaseline = 'middle'; FT(c, 150); c.lineWidth = 26; c.strokeStyle = '#10151f'; c.lineJoin = 'round'; c.strokeText(Math.round(l) + '%', w / 2, H / 2); c.fillStyle = '#fff'; c.fillText(Math.round(l) + '%', w / 2, H / 2); }, 400); f.m.position.z = .09; h.add(f.m); h.position.set((i - (n - 1) / 2) * 1.35, .84, 0); h.rotation.x = -.22; g.add(h); F.push(f); }
    return { obj: g, update(t, an) { const a = find(an, 'fill'), d = a?.p?.dur || 2.4; F.forEach((f, i) => { const l = o.full ? 100 : a ? 1 + 99 * io(c01((t - a.t0 - i * d / n) / (d / n))) : 1; f.set(Math.round(l), l); }); } };
  },
  chadar92(o = {}) {
    const g = new THREE.Group(), w = o.w ?? 3.1, d = o.d ?? 4.4, m = M(o.color || '#3f8fe0', { roughness: .95 }), q = new THREE.Group(); g.add(q); const a0 = rb(w, .85, d, .32, m); a0.position.y = .95; q.add(a0); const ed = rb(w + .04, .87, .6, .3, M('#fff3d6', { roughness: .95 })); ed.position.set(0, .96, -d / 2 + .3); q.add(ed); for (let i = 0; i < 3; i++) { const s = box(w + .03, .03, .16, M('#ffffff', { roughness: 1 }), 0, 1.38, -d / 2 + 1.2 + i * .9, q); s.castShadow = false; }
    return { obj: g, update(t, an) { const a = find(an, 'cover'); if (!a) return; const u = io(prog(a, t, .6)); g.visible = t >= a.t0; q.scale.z = .12 + .88 * u; q.position.set(0, 1.6 * Math.sin(u * Math.PI), d / 2 * (1 - q.scale.z)); } };
  },
});
