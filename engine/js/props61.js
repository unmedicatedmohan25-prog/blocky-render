// Ep 61 "subah milenge" props (town sleeps 100 years under a fog wall; copy of weir.dvale DgsTlc4q0S-).
// fogwall61 : straight puffy white fog wall along x (o.len 40, o.h 9) + the stone "line" on the town side (z +1.9).
//             level starts at o.lv (0..1). anims rise {to, dur}, hand {dur} (small hand shadow at o.hx,o.hy fades in), fade {dur}.
// fogdome61 : puffy white dome over the whole town (o.r 55). anim close {dur} (dome grows up from the ground ring), start level o.lv.
// ghanta61  : wooden mandir bell tower, platform at y o.h (12); stand an actor at [x, o.h+.2, z+1.1]. anim ring {dur} swings the bell.
// phoolkhet61: patch of blue flowers. o.w/o.d area, o.n count, o.hill (mound height, round mound radius o.w/2),
//             o.ring (radius: flowers in an annulus o.band wide instead), o.seed, o.s flower scale.
// phool61   : holdable blue flower (o.n flowers = bouquet, o.color).
// barni61   : window shelf with o.n glass jars holding coloured flowers; o.empty = index of the empty jar; anim fill (blue flowers appear in it).
// haddi61   : skull + bones lying on the ground.
// seedhi61  : wooden ladder o.len (8) tilted by o.tilt (rad, top leans to -z). anim break {dur}: upper half snaps and falls.
// pathar61  : big grey rock with tally marks (o.marks, default 100) on its +z face.
// jhopdi61  : small mud hut with thatch roof; +z wall shows a chalk drawing of MUMMY PAPA BHAIYA right of the door.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const sm = u => u * u * (3 - 2 * u);
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const act = (an, n, t) => { for (const a of an) if (a.n === n && t >= a.t0 && t <= a.t0 + (a.dur || 1)) return (t - a.t0) / (a.dur || 1); return -1; };
const after = (an, n, t) => an.find(a => a.n === n && t >= a.t0);
function level(an, t, lv0) { let lv = lv0; for (const a of an) if (a.n === 'rise' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || 1)); lv = lv + ((a.p.to ?? 1) - lv) * sm(u); } return lv; }
const fogMat = () => new THREE.MeshStandardMaterial({ color: '#f3f6fb', emissive: '#ffffff', emissiveIntensity: .32, roughness: 1, transparent: true, opacity: .97 });

// one blue flower (blocky): stem + cross of petals + white centre, ~1.1 tall at s=1
function flower(g, x, y, z, s = 1, col = '#2f6bff', rot = 0) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = rot; f.scale.setScalar(s); g.add(f);
  box(.08, .9, .08, M('#2f8a2a'), 0, .45, 0, f);
  const pm = M(col, { roughness: .7 }); box(.5, .14, .2, pm, 0, .95, 0, f); box(.2, .14, .5, pm, 0, .95, 0, f);
  box(.16, .16, .16, M('#ffffff'), 0, 1.0, 0, f); box(.3, .06, .12, M('#3fae35'), .15, .35, 0, f);
  return f;
}

Object.assign(PROPS, {
  fogwall61(o = {}) {
    const g = new THREE.Group(); const L = o.len ?? 40, H = o.h ?? 9, r = rng(o.seed ?? 61); const mat = fogMat();
    const puffs = [];
    for (let x = -L / 2; x <= L / 2; x += 1.5) for (let y = .6; y < H; y += 1.3) {
      const s = 1.5 + r() * 1.1; const p = mesh(new THREE.BoxGeometry(s, s * .9, 1.4 + r() * 1.2), mat, false); p.position.set(x + (r() - .5) * .6, y, (r() - .5) * .8); p.rotation.y = (r() - .5) * .3;
      p.userData = { y0: p.position.y, ph: r() * 6 }; g.add(p); puffs.push(p);
    }
    if (!o.noLine) { const st = M('#e9e4da', { roughness: .9 }); for (let x = -L / 2; x <= L / 2; x += 1.1) { const b = box(.8, .35, .7, st, x, .17, 1.9, g); b.rotation.y = r() * .6; } }
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = 'rgba(70,80,95,1)'; c.beginPath(); c.roundRect(34, 58, 60, 56, 14); c.fill();
    for (const [x, h] of [[36, 40], [50, 52], [64, 54], [78, 46]]) { c.beginPath(); c.roundRect(x, 64 - h, 12, h + 6, 6); c.fill(); }
    c.save(); c.translate(94, 80); c.rotate(.6); c.beginPath(); c.roundRect(-6, -30, 12, 34, 6); c.fill(); c.restore();
    const ht = new THREE.CanvasTexture(cv); ht.colorSpace = THREE.SRGBColorSpace;
    const hm = new THREE.MeshBasicMaterial({ map: ht, transparent: true, opacity: 0, depthWrite: false });
    const hand = mesh(new THREE.PlaneGeometry(1.3, 1.3), hm, false); hand.position.set(o.hx ?? 0, o.hy ?? 3.4, 1.5); g.add(hand);
    return { obj: g, update(t, an = []) {
      const lv = level(an, t, o.lv ?? 0) * H;
      for (const p of puffs) { const y0 = p.userData.y0; p.visible = y0 - .5 < lv; p.position.y = y0 + .08 * Math.sin(t * .8 + p.userData.ph) - (y0 > lv - .7 ? clamp01((y0 - lv + .7) / 1.2) * .6 : 0); }
      const hk = act(an, 'hand', t); hm.opacity = after(an, 'hand', t) ? (hk >= 0 ? sm(hk) : 1) * .8 : 0;
      const f = after(an, 'fade', t); const fk = f ? clamp01((t - f.t0) / (f.dur || 1)) : 0; mat.opacity = .97 * (1 - fk);
      for (const p of puffs) if (fk > .999) p.visible = false;
    } };
  },

  fogdome61(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 55, r = rng(o.seed ?? 7); const mat = fogMat();
    const dome = new THREE.Group(); g.add(dome);
    const shell = mesh(new THREE.SphereGeometry(R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat, false); dome.add(shell);
    for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, el = Math.asin(r()); const s = 4 + r() * 5;
      const p = sph(s, mat, Math.cos(el) * Math.cos(a) * R, Math.sin(el) * R, Math.cos(el) * Math.sin(a) * R, dome, 8); p.scale.y = .8; p.castShadow = false; }
    return { obj: g, update(t, an = []) {
      let k = o.lv ?? 0; const c = after(an, 'close', t); if (c) k = k + (1 - k) * sm(clamp01((t - c.t0) / (c.dur || 1)));
      dome.scale.set(1, Math.max(.02, k), 1); dome.visible = k > .01;
    } };
  },

  ghanta61(o = {}) {
    const g = new THREE.Group(); const H = o.h ?? 12; const wood = M('#8a5a2b', { roughness: .85 }), dark = M('#5e3a1a');
    for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) box(.45, H + 7, .45, wood, x, (H + 7) / 2, z, g);
    for (let y = 3; y < H; y += 4) { box(4.2, .25, .25, dark, 0, y, -1.9, g); box(.25, .25, 4.2, dark, -1.9, y, 0, g); box(.25, .25, 4.2, dark, 1.9, y, 0, g); }
    box(4.8, .4, 4.8, M('#a06a35'), 0, H, 0, g);
    for (const s of [-1, 1]) box(.15, 1.1, 4.6, dark, s * 2.3, H + .75, 0, g); box(4.6, 1.1, .15, dark, 0, H + .75, -2.3, g);
    box(4.6, .3, .3, dark, 0, H + 6.6, -.8, g);
    const roof = mesh(new THREE.ConeGeometry(4.2, 2.8, 4), M('#c0392b', { roughness: .8 })); roof.rotation.y = Math.PI / 4; roof.position.y = H + 8.3; g.add(roof);
    cyl(.06, .06, 2.2, M('#555'), 0, H + 10.6, 0, g, 6); box(1.2, .7, .05, M('#ff8c1a'), .62, H + 11.2, 0, g);
    const piv = new THREE.Group(); piv.position.set(0, H + 6.5, -.8); g.add(piv); const brass = M('#e0ad2c', { metalness: .65, roughness: .3 });
    cyl(.12, .12, .7, brass, 0, -.35, 0, piv, 8);
    const bell = mesh(new THREE.CylinderGeometry(.55, 1.15, 1.6, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#e0ad2c', metalness: .65, roughness: .3, side: THREE.DoubleSide })); bell.position.y = -1.5; piv.add(bell);
    sph(.56, brass, 0, -.75, 0, piv, 12); sph(.25, M('#8a6a1a'), 0, -2.45, 0, piv, 10);
    for (const z of [-.6, .6]) box(.15, H, .15, dark, 2.25, H / 2, z, g); for (let y = .8; y < H; y += 1) box(.12, .12, 1.3, dark, 2.25, y, 0, g);
    return { obj: g, update(t, an = []) { const k = act(an, 'ring', t); piv.rotation.x = k >= 0 ? .55 * Math.sin(t * 8) * Math.min(1, k * 6, (1 - k) * 6) : 0; } };
  },

  phoolkhet61(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 3); const W = o.w ?? 20, D = o.d ?? 20, n = o.n ?? 220, hill = o.hill ?? 0, R = W / 2;
    if (hill) { const m = sph(R, M(o.grass || '#59b236', { roughness: 1, flatShading: true }), 0, 0, 0, g, 24); m.scale.y = hill / R; }
    const cols = o.cols || ['#2f6bff', '#2f6bff', '#4b86ff', '#1f4fd8'];
    for (let i = 0; i < n; i++) {
      let x, z;
      if (o.ring) { const a = r() * Math.PI * 2, rr = o.ring + (r() - .5) * (o.band ?? 3); x = Math.cos(a) * rr; z = Math.sin(a) * rr; }
      else if (hill) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * R * .97; x = Math.cos(a) * rr; z = Math.sin(a) * rr; }
      else { x = (r() - .5) * W; z = (r() - .5) * D; }
      const y = hill ? hill * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (R * R))) - .15 : 0;
      flower(g, x, y, z, (o.s ?? 1) * (.8 + r() * .5), cols[i % cols.length], r() * 3);
    }
    return { obj: g };
  },

  phool61(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 1;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; const f = flower(g, n > 1 ? Math.cos(a) * .18 : 0, 0, n > 1 ? Math.sin(a) * .18 : 0, .75, o.color || '#2f6bff', a); if (n > 1) { f.rotation.z = Math.cos(a) * .25; f.rotation.x = Math.sin(a) * .25; } }
    return { obj: g, hold: { pos: [0, -.15, .1], rot: [0, 0, 0] } };
  },

  barni61(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 5; const glass = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: .38, roughness: .1 });
    box(n * 1.25 + .6, .2, 1.3, M('#8a5a2b'), 0, -.1, 0, g);
    const cols = ['#ff4d6d', '#ffd21f', '#ff8c1a', '#c44dff', '#ff4dd2', '#ffffff', '#ff3b30'];
    let fillG = null;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.25; const j = mesh(new THREE.CylinderGeometry(.45, .45, 1.2, 16), glass, false); j.position.set(x, .6, 0); g.add(j);
      if (i === (o.empty ?? n - 1)) { fillG = new THREE.Group(); g.add(fillG); for (let k = 0; k < 3; k++) flower(fillG, x + (k - 1) * .14, .1, (k % 2) * .1, .85, '#2f6bff', k); fillG.visible = false; }
      else flower(g, x, .1, 0, .85, cols[i % cols.length], i); }
    return { obj: g, update(t, an = []) { if (fillG) fillG.visible = !!after(an, 'fill', t); } };
  },

  haddi61(o = {}) {
    const g = new THREE.Group(); const bone = M('#f1ead8', { roughness: .8 }), hole = M('#2a2420');
    const sk = new THREE.Group(); sk.position.set(0, .55, 0); sk.rotation.set(-.15, .4, .1); g.add(sk);
    box(1.1, .95, 1.1, bone, 0, 0, 0, sk); box(.75, .35, .8, bone, 0, -.55, .1, sk);
    for (const s of [-1, 1]) box(.28, .28, .05, hole, s * .25, .05, .56, sk); box(.14, .2, .05, hole, 0, -.22, .56, sk);
    const bn = (x, z, ry, l = 1.6) => { const b = new THREE.Group(); b.position.set(x, .12, z); b.rotation.y = ry; g.add(b); box(l, .16, .16, bone, 0, 0, 0, b); for (const s of [-1, 1]) for (const d of [-1, 1]) sph(.13, bone, s * l / 2, 0, d * .09, b, 8); };
    bn(1.4, .3, .5); bn(-1.3, .5, -.3); bn(.3, 1.2, 1.4, 1.2); bn(-.6, -.9, .9, 1.4); for (let i = 0; i < 4; i++) box(1.2, .12, .12, bone, .9, .1 + i * .02, -.6 + i * .3, g).rotation.y = .2;
    return { obj: g };
  },

  seedhi61(o = {}) {
    const g = new THREE.Group(); const L = o.len ?? 8; const wood = M('#b07a3c', { roughness: .8 });
    const lean = new THREE.Group(); lean.rotation.x = -(o.tilt ?? .18); g.add(lean);
    const lo = new THREE.Group(); lean.add(lo); const hi = new THREE.Group(); lean.add(hi);
    for (const x of [-.6, .6]) { box(.16, L / 2, .16, wood, x, L / 4, 0, lo); box(.16, L / 2, .16, wood, x, L / 4, 0, hi); }
    for (let y = .6; y < L / 2; y += .9) box(1.2, .12, .12, wood, 0, y, 0, lo); for (let y = .3; y < L / 2; y += .9) box(1.2, .12, .12, wood, 0, y, 0, hi);
    return { obj: g, update(t, an = []) { const b = after(an, 'break', t); if (!b) { hi.position.set(0, L / 2, 0); hi.rotation.set(0, 0, 0); return; }
      const u = clamp01((t - b.t0) / (b.dur || .8)); hi.rotation.set(.9 * u * u, 0, .5 * u); hi.position.set(.6 * u, L / 2 - u * u * (L / 2 - .3), .8 * u); } };
  },

  pathar61(o = {}) {
    const g = new THREE.Group(); const rock = mesh(new THREE.DodecahedronGeometry(3, 0), M('#8f949b', { flatShading: true, roughness: .95 })); rock.scale.set(1.25, .95, .8); rock.position.y = 2.4; g.add(rock);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 360; const c = cv.getContext('2d');
    const n = o.marks ?? 100; c.strokeStyle = '#2b2b2b'; c.lineWidth = 7; c.lineCap = 'round';
    for (let k = 0; k < n; k++) { const grp = Math.floor(k / 5), i = k % 5; const gx = 20 + (grp % 5) * 98, gy = 20 + Math.floor(grp / 5) * 84;
      c.beginPath(); if (i < 4) { c.moveTo(gx + 10 + i * 18, gy); c.lineTo(gx + 10 + i * 18, gy + 66); } else { c.moveTo(gx, gy + 56); c.lineTo(gx + 78, gy + 10); } c.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const p = mesh(new THREE.PlaneGeometry(4.4, 3.1), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 1 }), false); p.position.set(0, 2.4, 2.75); g.add(p);
    return { obj: g };
  },

  jhopdi61(o = {}) {
    const g = new THREE.Group(); const mud = M('#c99a6a', { roughness: 1 });
    box(7, 4.6, 5.5, mud, 0, 2.3, 0, g); box(1.6, 3.2, .1, M('#4a2e1a'), -2, 1.6, 2.76, g);
    const roof = mesh(new THREE.ConeGeometry(5.6, 3.0, 4), M('#d9b25a', { roughness: 1, flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(1.05, 1, .85); roof.position.y = 6.1; g.add(roof);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300; const c = cv.getContext('2d'); let drawn = false;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const draw = () => { c.clearRect(0, 0, 512, 300); c.strokeStyle = '#fbfbf2'; c.fillStyle = '#fbfbf2'; c.lineWidth = 7; c.lineCap = 'round';
      const fig = (x, h, dress, hair) => { const top = 240 - h; c.beginPath(); c.arc(x, top + 20, 20, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x, top + 40); c.lineTo(x, top + h * .62);
        c.moveTo(x - 30, top + 62); c.lineTo(x + 30, top + 62); c.moveTo(x, top + h * .62); c.lineTo(x - 18, 240); c.moveTo(x, top + h * .62); c.lineTo(x + 18, 240); c.stroke();
        if (dress) { c.beginPath(); c.moveTo(x, top + 45); c.lineTo(x - 28, top + h * .72); c.lineTo(x + 28, top + h * .72); c.closePath(); c.stroke(); }
        if (hair) { c.beginPath(); c.moveTo(x - 20, top + 15); c.lineTo(x - 26, top + 55); c.moveTo(x + 20, top + 15); c.lineTo(x + 26, top + 55); c.stroke(); } };
      fig(90, 170, true, true); fig(250, 190, false, false); fig(410, 135, false, false);
      c.font = "900 30px 'BS Black'"; c.textAlign = 'center'; c.fillText('MUMMY', 90, 285); c.fillText('PAPA', 250, 285); c.fillText('BHAIYA', 410, 285); tx.needsUpdate = true; };
    const p = mesh(new THREE.PlaneGeometry(4.0, 2.35), new THREE.MeshBasicMaterial({ map: tx, transparent: true }), false); p.position.set(1.35, 2.4, 2.77); g.add(p);
    return { obj: g, update() { if (!drawn && fontOK()) { draw(); drawn = true; } } };
  },
});
