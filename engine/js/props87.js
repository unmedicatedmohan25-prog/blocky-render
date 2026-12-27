// Ep 87 "Aakhri baar" props.
// bell87   : golden bell that pops up above the thing happening for the last time. o.s, o.at. anims: in, ring {dur}, out. o.on = always there.
// phone87  : big phone screen. o.mode call | ended | lock | alarm | talk, o.time, o.name, o.sub. anims: time {v}, mode {v}, note {i,dur} (writes o.note[i]).
// smash87  : ball flying o.from -> o.to, then window glass bursts. anim go {dur}.   mandir87: small temple front.   chap87: pair of chappals (holdable). anim gone.
// shutter87: rolling shop shutter with notice. anim close {dur}.   frame87: papa's framed photo + garland (o.diya).   shoes87: many pairs of shoes at a door, papa's own pair apart.
// fly87    : balloon that slips away upward. anim fly.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, out = u => 1 - Math.pow(1 - u, 3), back = u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const GL = (c, i = 1.4, o = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .6, ...o });
const find = (an, n) => an.find(a => a.n === n);
function live(w, h, draw, W = 720) {   // canvas plane redrawn when its key changes (or when fonts arrive)
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Math.round(W * h / w); const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: '#000', map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .95, roughness: 1 }), false, false); let k0 = null;
  return { m, set(key, st) { const k = key + (document.fonts.check("900 50px 'BS Black'") ? 'f' : 'n'); if (k === k0) return; k0 = k; c.save(); c.clearRect(0, 0, cv.width, cv.height); draw(c, cv.width, cv.height, st); c.restore(); tx.needsUpdate = true; } };
}
const FT = (c, n, w = 900) => { c.font = `${w} ${n}px ${w > 850 ? "'BS Black'" : "'BS Bold'"}, Arial`; };
function face(c, x, y, s) {   // papa as an avatar: same colours as his cast entry
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#2f9e58'; c.beginPath(); c.roundRect(-118, 82, 236, 130, 24); c.fill(); c.fillStyle = '#cf9464'; c.beginPath(); c.roundRect(-78, -92, 156, 180, 34); c.fill();
  c.fillStyle = '#1b120c'; c.beginPath(); c.roundRect(-86, -116, 172, 58, [34, 34, 8, 8]); c.fill(); c.fillRect(-86, -80, 20, 56); c.fillRect(66, -80, 20, 56);
  c.fillStyle = '#151515'; c.beginPath(); c.roundRect(-40, -22, 16, 26, 7); c.roundRect(24, -22, 16, 26, 7); c.fill(); c.beginPath(); c.roundRect(-44, 24, 88, 17, 9); c.fill(); c.strokeStyle = '#151515'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(0, 40, 26, .2 * Math.PI, .8 * Math.PI); c.stroke(); c.restore();
}
Object.assign(PROPS, {
  bell87(o = {}) {
    const g = new THREE.Group(), i = new THREE.Group(), sw = new THREE.Group(); g.add(i); i.add(sw); const gold = new THREE.MeshStandardMaterial({ color: '#ffc42e', emissive: '#ff9d00', emissiveIntensity: .45, metalness: .35, roughness: .3 });
    const pts = [[0, 1.5], [.34, 1.46], [.52, 1.2], [.6, .8], [.72, .4], [1.0, .08], [1.06, 0], [.98, -.06]].map(p => new THREE.Vector2(...p)); const b = mesh(new THREE.LatheGeometry(pts, 40), gold); b.material.side = THREE.DoubleSide; b.position.y = -1.5; sw.add(b);
    const rim = mesh(new THREE.TorusGeometry(1.03, .07, 10, 40), gold); rim.rotation.x = Math.PI / 2; rim.position.y = -1.5; sw.add(rim); const cl = sph(.24, M('#8a5a12', { metalness: .5, roughness: .4 }), 0, -1.66, 0, sw, 16); const lp = mesh(new THREE.TorusGeometry(.2, .06, 8, 20), gold); lp.position.y = .16; sw.add(lp);
    const wv = [0, 1, 2].map(() => { const r = mesh(new THREE.RingGeometry(.94, 1, 56), new THREE.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), false, false); r.position.set(0, -.8, .05); i.add(r); return r; });
    return { obj: g, update(t, an = []) { const a = find(an, 'in'), z = find(an, 'out'), r = an.filter(x => x.n === 'ring' && t >= x.t0).pop(); let k = o.on ? 1 : a && t >= a.t0 ? back(c01((t - a.t0) / .28)) : 0; if (z && t >= z.t0) k *= 1 - io(c01((t - z.t0) / .3)); g.visible = k > .01; i.scale.setScalar(Math.max(.001, k * (o.s ?? 1)));
      const v = r ? t - r.t0 : 99, D = r?.p?.dur || 1.4; sw.rotation.z = v < D + 1 ? .5 * Math.sin(v * 9) * Math.exp(-v * 1.7) : 0; cl.position.x = -sw.rotation.z * .9;
      wv.forEach((w, j) => { const u = (v - j * .2) / .95; w.material.opacity = u > 0 && u < 1 ? .85 * (1 - u) : 0; w.scale.setScalar(1 + 3.0 * out(c01(u))); }); } };
  },
  phone87(o = {}) {
    const g = new THREE.Group(); g.scale.setScalar(o.scale ?? 1); g.add(mesh(new RoundedBoxGeometry(4.9, 8.5, .3, 4, .3), M('#0d0f14', { roughness: .4 })));
    const L = live(4.55, 8.1, (c, W, H, s) => {
      const gr = c.createLinearGradient(0, 0, 0, H); (s.mode === 'alarm' ? ['#1b2036', '#10131f'] : s.mode === 'ended' ? ['#4a2330', '#1a0f18'] : ['#2a4f9a', '#111a3c']).forEach((q, i) => gr.addColorStop(i, q)); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
      if (s.mode === 'lock') { FT(c, 58, 800); c.globalAlpha = .8; c.fillText(o.sub || 'Raat', W / 2, 250); c.globalAlpha = 1; FT(c, 222); c.fillText(s.time, W / 2, 420); if (o.empty) { FT(c, 50, 800); c.globalAlpha = .75; c.fillText('Koi call nahi', W / 2, 650); c.globalAlpha = 1; } return; }
      if (s.mode === 'alarm') {
        FT(c, 60); c.fillText('ALARM', W / 2, 120); c.fillStyle = '#262d4a'; c.beginPath(); c.roundRect(40, 190, W - 80, 330, 44); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'left'; FT(c, 150); c.fillText('9:00', 80, 320); FT(c, 62); c.fillText('PM', 445, 345); c.fillStyle = '#ffd21f'; FT(c, 50, 800); c.fillText('Roz', 82, 445);
        c.fillStyle = '#27c46b'; c.beginPath(); c.roundRect(W - 210, 405, 130, 72, 36); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(W - 116, 441, 29, 0, 7); c.fill();
        const N = (o.note || []); if (N.length && s.box) { c.fillStyle = '#fff6d8'; c.beginPath(); c.roundRect(40, 560, W - 80, 118 * N.length + 60, 34); c.fill(); c.fillStyle = '#23202c'; N.forEach((l, i) => { const n = s.n[i] ?? 0; FT(c, 58); c.fillText(l.slice(0, n), 78, 650 + i * 118); }); } return; }
      c.fillStyle = '#ffffff22'; c.beginPath(); c.arc(W / 2, 430, 205, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(W / 2, 430, 180, 0, 7); c.clip(); c.fillStyle = '#bfe3f7'; c.fillRect(0, 200, W, 500); face(c, W / 2, 430, 1.1); c.restore();
      c.fillStyle = '#fff'; FT(c, 118); c.fillText(o.name || 'PAPA', W / 2, 150); FT(c, 56, 800); c.fillStyle = s.mode === 'ended' ? '#ff8d8d' : '#cfe0ff'; c.fillText(s.mode === 'ended' ? 'Call ended  0:06' : s.mode === 'talk' ? s.time : s.time + ' PM', W / 2, 700);
      const btn = (x, col, rot) => { c.fillStyle = col; c.beginPath(); c.arc(x, 850, 78, 0, 7); c.fill(); c.save(); c.translate(x, 850); c.rotate(rot); c.strokeStyle = '#fff'; c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.arc(0, 26, 44, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); c.restore(); };
      if (s.mode === 'call') { btn(W * .27, '#e8303c', 0); btn(W * .73, '#22b85c', -2.3); } else if (s.mode === 'talk') btn(W / 2, '#e8303c', 0);
    }); L.m.position.z = .16; g.add(L.m);
    return { obj: g, update(t, an = []) { let mode = o.mode || 'call', time = o.time || '9:00'; for (const a of an) if (t >= a.t0) { if (a.n === 'time') time = a.p.v; if (a.n === 'mode') mode = a.p.v; } if (o.count) time = '0:0' + Math.min(9, Math.floor(t * 1) + 1);
      const n = (o.note || []).map((l, i) => { const a = an.find(x => x.n === 'note' && x.p.i === i); return o.full ? l.length : a ? Math.round(l.length * c01((t - a.t0) / (a.p.dur || .8))) : 0; }); const bx = !!o.note && !o.nobox; L.set([mode, time, n, bx].join('|'), { mode, time, n, box: bx }); const a = find(an, 'buzz'); g.rotation.z = a && t >= a.t0 && t < a.t0 + (a.p?.dur || 1) ? .035 * Math.sin(t * 60) : 0; } };
  },
  smash87(o = {}) {
    const g = new THREE.Group(), A = new THREE.Vector3(...(o.from || [0, 4, 4])), B = new THREE.Vector3(...(o.to || [0, 5, -4])), ball = sph(.34, M('#d3222e', { roughness: .6 }), 0, 0, 0, g, 18), R = rng(8), gm = new THREE.MeshStandardMaterial({ color: '#dff4ff', emissive: '#bfe8ff', emissiveIntensity: .5, roughness: .1, side: THREE.DoubleSide });
    const w = o.w || 2.5, h = o.h || 2.3; const win = new THREE.Group(); win.position.copy(B); g.add(win); box(w + .5, h + .5, .12, M('#f7f3e8'), 0, 0, -.1, win); const pane = box(w, h, .06, new THREE.MeshStandardMaterial({ color: '#9fdcff', emissive: '#6fc4f5', emissiveIntensity: .35, roughness: .15 }), 0, 0, 0, win); const hole = box(w, h, .06, M('#1b2230', { roughness: 1 }), 0, 0, -.02, win);
    if (o.balcony) { const w1 = M('#fff3dc', { roughness: .8 }), w2 = M('#ff7a4a', { roughness: .8 }); box(w + 2.6, .3, 2.4, w1, 0, -h / 2 - 2.0, 1.2, win); box(w + 2.6, 2.0, .25, w2, 0, -h / 2 - .9, 2.3, win); box(w + 2.9, .28, .5, w1, 0, -h / 2 + .15, 2.3, win); for (const x of [-1, 1]) box(.25, 2.0, 2.3, w2, x * (w / 2 + 1.2), -h / 2 - .9, 1.2, win); }
    const S = Array.from({ length: 34 }, () => { const s = mesh(new THREE.CircleGeometry(.2 + .28 * R(), 3), gm, true, false); g.add(s); return { s, p: [(R() - .5) * w, (R() - .5) * h], v: [(R() - .5) * 7, 1.5 + R() * 5, 2.5 + R() * 6], r: [R() * 9, R() * 9, R() * 9] }; });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, s = mesh(new THREE.CircleGeometry(.4, 3), gm, false, false); s.position.set(Math.cos(a) * w * .47, Math.sin(a) * h * .47, .03); s.rotation.z = a + Math.PI; win.add(s); s.userData.j = 1; }
    return { obj: g, update(t, an = []) { const a = find(an, 'go'), D = a?.p?.dur || .5, v = a ? t - a.t0 : -1, u = c01(v / D), hit = v >= D; ball.visible = v >= 0 && !hit; ball.position.lerpVectors(A, B, u); ball.position.y += Math.sin(u * Math.PI) * 1.2; pane.visible = !hit; hole.visible = hit; win.children.forEach(c => { if (c.userData.j) c.visible = hit; });
      const q = v - D; for (const { s, p, v: V, r } of S) { s.visible = hit; if (!hit) continue; s.position.set(B.x + p[0] + V[0] * q, Math.max(.05, B.y + p[1] + V[1] * q - 13 * q * q), B.z + .1 + V[2] * q); const k = Math.min(q, 1.1); s.rotation.set(r[0] * k * 2, r[1] * k * 2, r[2]); } } };
  },
  mandir87(o = {}) {
    const g = new THREE.Group(), w = M('#ffe9c4', { roughness: .85 }), sf = M('#ff8a24', { roughness: .8 }), rd = M('#c8281e', { roughness: .8 }), gd = M('#ffc42e', { metalness: .3, roughness: .35 }); for (let i = 0; i < 3; i++) box(12 - i * 1.2, .4, 5 - i * .9, i % 2 ? sf : w, 0, .2 + i * .4, .2 - i * .35, g);
    box(9, 6.4, 3, w, 0, 4.4, -2.2, g); box(3.3, 4.7, .3, M('#5a1a10'), 0, 3.55, -.66, g); box(4.0, .5, .5, rd, 0, 6.1, -.55, g); for (const s of [-1, 1]) { box(.45, 4.9, .5, rd, s * 1.85, 3.6, -.55, g); cyl(.36, .42, 5.6, sf, s * 3.7, 4.0, .1, g, 18); cyl(.55, .4, .35, gd, s * 3.7, 6.9, .1, g, 18); cyl(.5, .58, .35, gd, s * 3.7, 1.35, .1, g, 18); }
    box(9.8, .6, 4.2, sf, 0, 7.4, -1.6, g); const sh = [[3.5, 1.7], [3.0, 1.7], [2.35, 1.6], [1.6, 1.4]]; let y = 7.7; sh.forEach(([r, h], i) => { const m = cyl(r * .84, r, h, i % 2 ? sf : w, 0, y + h / 2, -2.1, g, 8); m.rotation.y = Math.PI / 8; y += h; }); sph(.75, gd, 0, y + .45, -2.1, g, 20); cyl(.05, .05, 2.6, M('#7a4a26'), .9, y + 1.0, -2.1, g, 6);
    const fl = mesh(new THREE.PlaneGeometry(1.7, .95, 10, 1), new THREE.MeshStandardMaterial({ color: '#ff6a00', side: THREE.DoubleSide, roughness: .9 })); fl.position.set(1.8, y + 1.8, -2.1); g.add(fl); const mr = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; for (const i of mr) { const u = i / 12; sph(.17, i % 2 ? M('#ffb000') : M('#ff7a00'), -1.75 + 3.5 * u, 6.0 - .75 * Math.sin(Math.PI * u), -.2, g, 10); }
    const gw = box(2.3, 3.4, .05, GL('#ffb347', .7), 0, 2.9, -.48, g); gw.castShadow = false; const p = fl.geometry.attributes.position, b0 = p.array.slice();
    return { obj: g, update(t) { for (let i = 0; i < p.count; i++) p.array[i * 3 + 2] = .14 * Math.sin(t * 7 - b0[i * 3] * 4) * (b0[i * 3] + .85); p.needsUpdate = true; } };
  },
  chap87(o = {}) {
    const g = new THREE.Group(), i = new THREE.Group(); g.add(i); const s = o.s ?? 1; for (const x of [-.42, .42]) { const b = mesh(new RoundedBoxGeometry(.62, .16, 1.35, 3, .07), M(o.color || '#ff3f6e', { roughness: .8 })); b.position.set(x * s, .09, 0); i.add(b); for (const k of [-1, 1]) { const q = box(.09, .1, .62, M(o.strap || '#ffffff'), x * s + k * .13, .24, .18, i); q.rotation.y = -k * .4; } } i.scale.setScalar(s);
    return { obj: g, hold: { pos: [0, -.1, .5], rot: [-1.2, 0, 0] }, update(t, an = []) { const a = find(an, 'gone'), u = a ? c01((t - a.t0) / .16) : 0; g.visible = u < 1; i.position.y = u * .5; } };
  },
  shutter87(o = {}) {
    const g = new THREE.Group(), W = o.w || 5.0, H = o.h || 4.3, sl = new THREE.Group(); g.add(sl); const tx = canvasTex(64, 512, (c) => { for (let i = 0; i < 20; i++) { const gr = c.createLinearGradient(0, i * 25.6, 0, i * 25.6 + 25.6); gr.addColorStop(0, '#dfe5ec'); gr.addColorStop(.6, '#aeb8c4'); gr.addColorStop(1, '#6d7784'); c.fillStyle = gr; c.fillRect(0, i * 25.6, 64, 25.6); } });
    const p = box(W, 1, .1, new THREE.MeshStandardMaterial({ map: tx, roughness: .55 }), 0, 0, 0, sl); const bar = box(W + .1, .22, .22, M('#5a6470'), 0, 0, .04, g); box(W + .4, .6, .6, M('#7d8894'), 0, H + .2, -.05, g);
    const nt = live(3.9, 1.7, (c, w, h) => { c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c4122e'; c.lineWidth = 16; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = '#c4122e'; c.textAlign = 'center'; c.textBaseline = 'middle'; FT(c, 92); c.fillText('HAMESHA KE', w / 2, h * .33); c.fillText('LIYE BAND', w / 2, h * .68); }); nt.m.rotation.z = -.04; g.add(nt.m);
    const sg = live(5.4, 1.35, (c, w, h) => { c.fillStyle = '#d3122a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd21f'; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; FT(c, 112); c.fillText('RAMU CHAI', w / 2, h * .54); }); sg.m.position.set(0, H + 1.75, 1.3); g.add(sg.m);
    return { obj: g, update(t, an = []) { nt.set('x'); sg.set('s'); const a = find(an, 'close'), u = o.shut ? 1 : a ? io(c01((t - a.t0) / (a.p?.dur || 1))) : 0, h = Math.max(.02, (o.u0 ?? .15) * H * (1 - u) + H * u); p.scale.y = h; p.position.y = H - h / 2; tx.repeat.set(1, h / H); tx.offset.set(0, 1 - h / H); bar.position.y = H - h; nt.m.visible = u > .97 || !!o.shut; nt.m.position.set(0, H * .56, .12); } };
  },
  frame87(o = {}) {
    const g = new THREE.Group(); g.scale.setScalar(o.s ?? 1); const B = mesh(new RoundedBoxGeometry(3.3, 4.0, .2, 3, .08), M('#6b3f1c', { roughness: .6 })); g.add(B); const p = mesh(new THREE.PlaneGeometry(2.86, 3.56), new THREE.MeshStandardMaterial({ map: canvasTex(572, 712, (c) => { const q = c.createLinearGradient(0, 0, 0, 712); q.addColorStop(0, '#cfe8f5'); q.addColorStop(1, '#9cc6dc'); c.fillStyle = q; c.fillRect(0, 0, 572, 712); face(c, 286, 330, 2.0); }), roughness: .7 }), false); p.position.z = .11; g.add(p);
    if (o.garland !== false) for (let L = 0; L < 2; L++) for (let k = 0; k <= 40; k++) { const u = k / 40, a = -1.72 + 3.44 * u; sph(.17, M((k + L) % 2 ? '#ff8c1a' : '#ffc61a', { roughness: .9 }), a * (1 - .05 * L), 1.98 - (3.1 + .32 * L) * Math.pow(Math.sin(Math.PI * u), .5), .26 + .1 * L, g, 8); }
    let f; if (o.diya) { for (const x of [-2.4, 2.4]) { const b = sph(.42, M('#b5523b'), x, -1.9, .7, g, 14); b.scale.y = .45; const fl = sph(.15, GL('#ffb020', 3), x, -1.55, .7, g, 10); fl.scale.y = 1.9; fl.castShadow = false; } } return { obj: g };
  },
  shoes87(o = {}) {
    const g = new THREE.Group(), r = rng(3), C = ['#5b4a42', '#2f3a4c', '#7a5236', '#3c3c44', '#8c6a4a', '#4e5b66', '#6a3f3a']; const pair = (x, z, c, ry) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); for (const s of [-.3, .3]) { const b = mesh(new RoundedBoxGeometry(.46, .22, 1.05, 3, .09), M(c, { roughness: .85 })); b.position.set(s, .11, 0); q.add(b); const h = box(.36, .12, .34, M('#17171b', { roughness: 1 }), s, .2, -.26, q); h.castShadow = false; } return q; };
    for (let i = 0; i < (o.n ?? 24); i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); pair(s * (2.1 + (k % 4) * 1.35 + r() * .3), -.4 + Math.floor(k / 4) * 1.6 + r() * .4, C[i % 7], Math.PI + (r() - .5) * .9); } const P = pair(0, .9, '#8a4b22', 0); P.scale.setScalar(1.2); return { obj: g };
  },
  // ear87: phone held upright at o.on's right ear (rides the head).  bat87: cricket bat leaning, blade down.  ceil87: matte night ceiling that hides the lamp glare.
  ear87(o = {}) { const g = new THREE.Group(), q = new THREE.Group(); g.matrixAutoUpdate = false; g.add(q); const b = mesh(new RoundedBoxGeometry(.2, 1.35, .72, 3, .07), M('#15171d', { roughness: .35 })); q.add(b); const s = mesh(new THREE.PlaneGeometry(.6, 1.16), GL('#5aa2ff', 1.1), false, false); s.rotation.y = Math.PI / 2; s.position.x = .105; q.add(s); const e = box(.205, 1.2, .06, GL('#8cc4ff', .9), 0, 0, .34, q); e.castShadow = false; q.position.set(o.x ?? -1.12, o.y ?? .62, .28); q.rotation.set(-.12, -.25, -.1);
    return { obj: g, update(t, an, sh) { const C = sh?.actors?.[o.on]?.c; g.visible = !!C; if (!C) return; C.root.updateMatrixWorld(true); g.matrix.copy(C.neck.matrixWorld); g.matrixWorldNeedsUpdate = true; } }; },
  bat87(o = {}) { const g = new THREE.Group(), b = PROPS.bat51({ s: o.s ?? 1 }); g.add(b.obj); b.obj.rotation.set(...(o.rot || [0, 0, 2.7])); return { obj: g }; },
  ceil87(o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(15.9, 13.9), new THREE.MeshBasicMaterial({ color: o.color || '#5f78a8' })); m.rotation.x = Math.PI / 2; m.position.y = 7.9; const g = new THREE.Group(); g.add(m); const l = new THREE.PointLight('#ffeeda', o.fill ?? 11, 40, 1.2); l.position.set(1.5, 5.6, 10); g.add(l); return { obj: g }; },
  suit87(o = {}) { const g = new THREE.Group(), b = M(o.color || '#2a62c9', { roughness: .5 }); const m = mesh(new RoundedBoxGeometry(1.7, 2.1, .8, 3, .14), b); m.position.y = 1.3; g.add(m); for (const x of [-.45, 0, .45]) box(.07, 1.9, .84, M('#1f4a9c'), x, 1.3, 0, g); for (const x of [-.55, .55]) { cyl(.16, .16, .16, M('#1b1b1f'), x, .16, 0, g, 14).rotation.z = Math.PI / 2; box(.08, 1.2, .08, M('#aab2bc', { metalness: .4 }), x * .7, 2.8, -.2, g); } box(.95, .14, .16, M('#1b1b1f'), 0, 3.4, -.2, g); return { obj: g }; },
  fly87(o = {}) { const b = PROPS.balloon({ color: o.color || '#e8352e' }), g = new THREE.Group(); g.add(b.obj); return { obj: g, update(t, an = []) { const a = find(an, 'fly'), v = a ? Math.max(0, t - a.t0) : 0; b.obj.position.set(.5 * Math.sin(v * 2.4) + v * .5, 3.4 * v * v * .55 + v * 1.1, 0); b.obj.rotation.z = -.15 * Math.sin(v * 3); } }; },
});
