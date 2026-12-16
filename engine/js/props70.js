// Ep 70 "apna ghar" props (2026-12-16).
// card70     : comment UI (generic dark comment section, NO Instagram logo/wordmark). Unlit, ignores fog.
//              o.mode 'feed' (full-screen comment list, 1.2 x 2.2 units; meant to sit ~2 units in front of the camera)
//                with o.window true -> a transparent "photo" hole at the card centre (camera pushes through it into the 3D scene).
//              o.mode 'bubble' (one comment card, 2.0 x .69 units). o.user, o.text, o.avatar (colour), o.likes, o.tag (word drawn blue).
//              o.pitch (radians, tilts the card to face a camera looking down/up), o.s scale.
//              anims pop {dur} (scales in with overshoot; before it the card is hidden), hide {dur} (scales out).
// taj70      : blocky white Taj Mahal (platform, body with arches, onion dome, 4 chhatris, 4 minarets). o.s. Door at front (+z).
// lota70     : brass lota. Holdable.
// ship70     : ship parked on wooden blocks (hull, deck rail, cabin, funnel, mast + flag). Bow at +x. Deck top at y 3.05*s. o.s.
// roofpair70 : (o.rope false = no rope/lights yet) two neighbouring flat-roof houses (7 x 6 x 6.5 each, gap 2) joined at parapet height by a sagging rope with
//              fairy lights. Roof floors at y 6.5 (actors stand there). Left house centre x -4.5, right +4.5. o.c1 / o.c2 colours.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const UI = "'Segoe UI', 'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif";
const act = (an, n, t) => { for (const a of an) if (a.n === n && t >= a.t0 && t <= a.t0 + (a.dur || 1)) return (t - a.t0) / (a.dur || 1); return -1; };
const after = (an, n, t) => an.some(a => a.n === n && t >= a.t0);
const backOut = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

function heart(c, x, y, s, fill) { c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.beginPath(); c.moveTo(12, 21); c.bezierCurveTo(-6, 9, 2, -4, 12, 5); c.bezierCurveTo(22, -4, 30, 9, 12, 21); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } else { c.strokeStyle = '#a8a8a8'; c.lineWidth = 2.4; c.stroke(); } c.restore(); }
function avatar(c, x, y, r, col, letter) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.font = `bold ${Math.round(r * 1.05)}px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(letter, x, y + 1); }
function comment(c, x, y, w, { user, ago = '2m', text, avatar: col = '#e86a92', likes = '', tag, big = 1 }) {
  const r = 26 * big; avatar(c, x + r, y + r, r, col, (user || '?')[0].toUpperCase());
  const tx = x + r * 2 + 18; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = `bold ${Math.round(22 * big)}px ${UI}`; c.fillStyle = '#f5f5f5'; c.fillText(user, tx, y + 22 * big);
  const uw = c.measureText(user).width; c.font = `${Math.round(20 * big)}px ${UI}`; c.fillStyle = '#8e8e8e'; c.fillText(ago, tx + uw + 12, y + 22 * big);
  // text with an optional blue @tag, wrapped
  c.font = `${Math.round(26 * big)}px ${UI}`; const words = String(text).split(' '); let lx = tx, ly = y + 56 * big; const maxX = x + w - 50;
  for (const wd of words) { const ww = c.measureText(wd + ' ').width; if (lx + ww > maxX && lx > tx) { lx = tx; ly += 32 * big; } c.fillStyle = tag && wd.replace(/[^@\w.]/g, '') === tag ? '#4da3ff' : '#f0f0f0'; c.fillText(wd, lx, ly); lx += ww; }
  c.font = `bold ${Math.round(19 * big)}px ${UI}`; c.fillStyle = '#8e8e8e'; c.fillText('Reply', tx, ly + 34 * big);
  heart(c, x + w - 40, y + 8, 24 * big, null); if (likes) { c.font = `${Math.round(17 * big)}px ${UI}`; c.textAlign = 'center'; c.fillText(likes, x + w - 28, y + 54 * big); c.textAlign = 'left'; }
  return ly + 44 * big;
}

Object.assign(PROPS, {
  card70(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); inner.rotation.x = o.pitch || 0;
    const feed = (o.mode || 'feed') === 'feed';
    const W = feed ? 1.2 : 2.0, H = feed ? 2.2 : .69, cw = feed ? 600 : 700, ch = feed ? 1100 : 240;
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .5, toneMapped: false, fog: false, side: THREE.DoubleSide });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); p.renderOrder = 5; inner.add(p);
    const draw = () => {
      c.clearRect(0, 0, cw, ch);
      if (feed) {
        c.fillStyle = '#101010'; c.fillRect(0, 0, cw, ch);
        c.fillStyle = '#3a3a3a'; c.beginPath(); c.roundRect(cw / 2 - 30, 96, 60, 7, 4); c.fill();
        c.fillStyle = '#f5f5f5'; c.font = `bold 30px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Comments', cw / 2, 140);
        c.fillStyle = '#262626'; c.fillRect(0, 176, cw, 2);
        comment(c, 46, 196, 510, { user: 'pinky_rani_99', ago: '5m', text: 'mujhe bhi ghar chahiye!!', avatar: '#c2185b', likes: '87' });
        // Sharma ji's comment with the photo
        comment(c, 46, 318, 510, { user: o.user || 'sharma_ji_official', ago: '2m', text: o.text || 'ye wala chahiye. bas.', avatar: o.avatar || '#f28c38', likes: '' });
        const wx = 100, wy = 400, ww = 400, wh = 300;
        if (o.window) { c.save(); c.beginPath(); c.roundRect(wx, wy, ww, wh, 18); c.clip(); c.clearRect(wx, wy, ww, wh); c.restore(); }
        else { c.fillStyle = '#2b2b2b'; c.beginPath(); c.roundRect(wx, wy, ww, wh, 18); c.fill(); }
        c.strokeStyle = '#d8d8d8'; c.lineWidth = 3; c.beginPath(); c.roundRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3, 19); c.stroke();
        heart(c, 104, 728, 26, '#ff3040'); c.fillStyle = '#c8c8c8'; c.font = `bold 20px ${UI}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('2,431', 140, 748); c.fillStyle = '#8e8e8e'; c.fillText('Reply', 220, 748);
        comment(c, 46, 790, 510, { user: 'golu_007', ago: '1m', text: '@riya dekh isko', avatar: '#3fb8b0', tag: '@riya', likes: '12' });
        c.fillStyle = '#262626'; c.fillRect(0, 912, cw, 2);
        c.fillStyle = '#1e1e1e'; c.beginPath(); c.roundRect(40, 930, cw - 80, 64, 32); c.fill(); c.fillStyle = '#8e8e8e'; c.font = `22px ${UI}`; c.textBaseline = 'middle'; c.fillText('Add a comment...', 120, 962); avatar(c, 78, 962, 22, '#4a7fd6', 'M');
      } else {
        c.fillStyle = 'rgba(18,18,18,.97)'; c.beginPath(); c.roundRect(4, 4, cw - 8, ch - 8, 34); c.fill(); c.strokeStyle = '#333'; c.lineWidth = 3; c.stroke();
        comment(c, 34, 40, cw - 60, { user: o.user || 'user', ago: o.ago || 'now', text: o.text || '', avatar: o.avatar || '#4a7fd6', likes: o.likes || '', tag: o.tag, big: 1.25 });
      }
      tx.needsUpdate = true;
    };
    let drawn = null; g.scale.setScalar(o.s ?? 1);
    return { obj: g, update(t, an = []) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      let s = 1; const hasPop = an.some(a => a.n === 'pop');
      if (hasPop) { const pk = act(an, 'pop', t); s = pk >= 0 ? Math.max(.001, backOut(pk)) : after(an, 'pop', t) ? 1 : .001; }
      const hk = act(an, 'hide', t); if (hk >= 0) s *= Math.max(.001, 1 - hk); else if (after(an, 'hide', t)) s = .001;
      inner.scale.setScalar(s); inner.visible = s > .002;
    } };
  },

  taj70(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; g.scale.setScalar(S);
    const wm = M('#f6f3ec', { roughness: .55 }), sh = M('#d9d3c4', { roughness: .7 }), dk = M('#3a3226', { roughness: .8 }), gold = M('#d4a017', { metalness: .6, roughness: .3 }), red = M('#c9b7a0', { roughness: .9 });
    box(12, .8, 12, red, 0, .4, 0, g);                                    // plinth
    box(8, 5.6, 8, wm, 0, .8 + 2.8, 0, g);                                // main body
    for (const [x, z, ry] of [[0, 4.02, 0], [0, -4.02, Math.PI], [4.02, 0, Math.PI / 2], [-4.02, 0, -Math.PI / 2]]) {
      const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; g.add(f);
      box(3.0, 4.2, .12, sh, 0, .8 + 2.4, 0, f);                         // big iwan frame
      box(2.2, 3.4, .14, dk, 0, .8 + 1.8, .02, f);                       // dark arch opening
      const top = mesh(new THREE.CylinderGeometry(1.1, 1.1, .14, 20, 1, false, 0, Math.PI), dk); top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.set(0, .8 + 3.5, .02); f.add(top);
      for (const sx of [-2.8, 2.8]) { box(1.3, 1.5, .1, sh, sx, .8 + 1.4, 0, f); box(1.3, 1.5, .1, sh, sx, .8 + 3.6, 0, f); box(.9, 1.1, .12, dk, sx, .8 + 1.3, .01, f); box(.9, 1.1, .12, dk, sx, .8 + 3.5, .01, f); }
    }
    box(8.4, .3, 8.4, sh, 0, 6.55, 0, g);                                 // cornice
    cyl(2.3, 2.3, 1.2, wm, 0, 7.3, 0, g, 28);                             // drum
    const dome = sph(2.7, wm, 0, 9.3, 0, g, 28); dome.scale.set(1, 1.18, 1);
    const tip = mesh(new THREE.ConeGeometry(.9, 1.6, 24), wm); tip.position.set(0, 12.1, 0); g.add(tip);
    cyl(.07, .07, 1.6, gold, 0, 13.4, 0, g, 8); sph(.18, gold, 0, 13.4, 0, g, 10); sph(.13, gold, 0, 13.9, 0, g, 10);
    for (const [x, z] of [[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]]) {           // chhatris
      for (const [px, pz] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) cyl(.08, .08, .9, wm, x + px, 7.15, z + pz, g, 6);
      box(1.4, .14, 1.4, wm, x, 7.65, z, g); const d = sph(.75, wm, x, 7.85, z, g, 16); d.scale.y = 1.15; cyl(.04, .04, .5, gold, x, 8.85, z, g, 6);
    }
    for (const [x, z] of [[-5.4, -5.4], [5.4, -5.4], [-5.4, 5.4], [5.4, 5.4]]) {          // minarets
      cyl(.42, .5, 10, wm, x, .8 + 5, z, g, 14);
      for (const y of [3.8, 6.8, 9.6]) cyl(.62, .62, .22, sh, x, .8 + y, z, g, 14);
      for (const [px, pz] of [[-.32, 0], [.32, 0], [0, -.32], [0, .32]]) cyl(.05, .05, .7, wm, x + px, 11.15, z + pz, g, 6);
      cyl(.6, .6, .12, wm, x, 11.55, z, g, 14); const d = sph(.55, wm, x, 11.7, z, g, 14); d.scale.y = 1.2; cyl(.03, .03, .4, gold, x, 12.45, z, g, 6);
    }
    return { obj: g };
  },

  lota70(o = {}) {
    const g = new THREE.Group(); const b = M('#d99a2b', { metalness: .65, roughness: .3 });
    const body = sph(.3, b, 0, 0, 0, g, 16); body.scale.set(1, .85, 1); cyl(.13, .17, .22, b, 0, .3, 0, g, 14); cyl(.2, .14, .06, b, 0, .43, 0, g, 14);
    g.scale.setScalar(o.s ?? 1);
    return { obj: g, hold: { pos: [0, -.25, .45], rot: [0, 0, 0] } };
  },

  ship70(o = {}) {
    const g = new THREE.Group(); g.scale.setScalar(o.s ?? 1);
    const wood = M('#7a4a2a', { roughness: .9 }), red = M('#c0392b', { roughness: .6 }), wh = M('#f4f4f0', { roughness: .6 }), navy = M('#1f3a6b', { roughness: .6 }), deck = M('#b8875a', { roughness: .9 });
    for (const x of [-3.5, 0, 3.5]) box(1.2, .6, 3.4, wood, x, .3, 0, g);                                  // blocks it sits on
    box(10, 1.3, 4, red, -.5, .6 + .65, 0, g); box(10, 1.0, 4, navy, -.5, 1.9 + .5, 0, g);                  // hull
    const bow = mesh(new THREE.CylinderGeometry(2, 2, 2.3, 3, 1), navy); bow.rotation.y = Math.PI / 2; bow.scale.set(.75, 1, 1); bow.position.set(5.0, 1.75, 0); g.add(bow);
    box(10.6, .1, 4.1, wh, 0, 2.95, 0, g);                                                                  // white top stripe
    box(10, .1, 3.8, deck, -.5, 3.0, 0, g);                                                                  // deck
    for (const s of [-1, 1]) { box(10, .08, .08, wh, -.5, 3.85, s * 1.9, g); for (let x = -5.2; x <= 4.4; x += 1.2) box(.08, .85, .08, wh, x, 3.45, s * 1.9, g); }
    box(3.0, 1.9, 2.8, wh, -3.0, 3.05 + .95, 0, g);                                                          // cabin
    for (const x of [-3.9, -3.0, -2.1]) { const w = mesh(new THREE.CircleGeometry(.28, 14), M('#5fc4e8', { roughness: .2 })); w.position.set(x, 4.3, 1.42); g.add(w); }
    cyl(.45, .5, 1.6, red, -3.0, 5.8, 0, g, 16); cyl(.47, .47, .3, M('#111'), -3.0, 6.65, 0, g, 16);       // funnel
    cyl(.07, .07, 4.2, wood, 2.4, 3.05 + 2.1, 0, g, 8);                                                       // mast
    const flag = mesh(new THREE.PlaneGeometry(1.1, .7), M('#ff9933', { side: THREE.DoubleSide })); flag.position.set(2.95, 6.7, 0); g.add(flag);
    const fw = mesh(new THREE.PlaneGeometry(1.1, .24), M('#ffffff', { side: THREE.DoubleSide })); fw.position.set(2.95, 6.7, .01); g.add(fw);
    return { obj: g, update(t) { flag.rotation.y = .25 * Math.sin(t * 5); fw.rotation.y = flag.rotation.y; } };
  },

  roofpair70(o = {}) {
    const g = new THREE.Group(); const H = 6.5, W = 7, D = 6;
    const bulbs = []; const BC = ['#ffd24d', '#ff6b9a', '#7ad0ff', '#9be37a', '#ffb35c'];
    for (const [x, col, door] of [[-4.5, o.c1 || '#3fb8b0', '#1f5fa8'], [4.5, o.c2 || '#e86a92', '#b3132e']]) {
      box(W, H, D, M(col, { roughness: .9 }), x, H / 2, 0, g);
      box(W, .12, D, M('#cfc6b4', { roughness: 1 }), x, H + .06, 0, g);                                    // roof floor
      for (const [w, d, px, pz] of [[W, .3, 0, D / 2 - .15], [W, .3, 0, -D / 2 + .15], [.3, D, W / 2 - .15, 0], [.3, D, -W / 2 + .15, 0]]) box(w, .9, d, M('#ffffff', { roughness: .9 }), x + px, H + .45, pz, g);
      box(2.0, 3.8, .14, M(door, { roughness: .6 }), x - 1.2, 1.9, D / 2 + .07, g);
      const wn = mesh(new THREE.PlaneGeometry(1.5, 1.4), new THREE.MeshStandardMaterial({ color: '#2a3a4a', emissive: '#ffcf70', emissiveIntensity: .8 })); wn.position.set(x + 1.5, 3.4, D / 2 + .02); g.add(wn);
      cyl(.75, .75, 1.3, M('#1c1c1c', { roughness: .5 }), x + (x < 0 ? -2.2 : 2.2), H + .75, -1.6, g, 16); // water tank
      box(.12, 2.0, .12, M('#8a8f99'), x + (x < 0 ? 3.1 : -3.1), H + 1.0, 0, g);                           // rope pole
    }
    if (o.rope === false) return { obj: g };
    // rope with fairy lights: from left pole top (-1.4, H+2) to right pole top (1.4, H+2), sagging
    const N = 22, a = new THREE.Vector3(-1.4, H + 1.95, 0), b = new THREE.Vector3(1.4, H + 1.95, 0), sag = .55;
    const pts = []; for (let i = 0; i <= N; i++) { const u = i / N; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * u, a.y - sag * 4 * u * (1 - u), 0)); }
    const rope = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .035, 6, false), M('#d9c7a0', { roughness: 1 })); g.add(rope);
    // second strand of lights draped from each pole down to the parapets
    for (let i = 1; i < N; i++) { const m = new THREE.MeshStandardMaterial({ color: BC[i % 5], emissive: BC[i % 5], emissiveIntensity: 1.6 }); const s = sph(.09, m, pts[i].x, pts[i].y - .08, 0, g, 8); s.castShadow = false; bulbs.push(m); }
    for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const u = i / 7; const x = sx * (1.4 + u * 3.0), y = H + 1.95 - u * 1.0 - .25 * Math.sin(u * Math.PI); const m = new THREE.MeshStandardMaterial({ color: BC[(i + 2) % 5], emissive: BC[(i + 2) % 5], emissiveIntensity: 1.6 }); const s = sph(.09, m, x, y, D / 2 - .15, g, 8); s.castShadow = false; bulbs.push(m); }
    return { obj: g, update(t) { bulbs.forEach((m, i) => { m.emissiveIntensity = 1.2 + .6 * (Math.sin(t * 3 + i * 1.7) > 0 ? 1 : 0); }); } };
  },

  // namelist70 (ep 70 v3): notice board on two wooden legs listing names. o.w, o.h (board size), o.y0 (board bottom), o.title, o.names [].
  // Face is unlit (MeshBasic, no fog) so the names stay crisp; redrawn once the fonts are ready.
  namelist70(o = {}) {
    const g = new THREE.Group(); const W = o.w || 3.0, H = o.h || 4.8, y0 = o.y0 ?? 2.4;
    for (const sx of [-1, 1]) box(.2, y0 + .3, .2, M('#7a4a2a', { roughness: .9 }), sx * (W / 2 - .35), (y0 + .3) / 2, -.12, g);
    box(W + .24, H + .24, .12, M('#7a4a2a', { roughness: .9 }), 0, y0 + H / 2, -.1, g);
    const cw = 640, ch = Math.round(640 * H / W);
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false })); p.position.set(0, y0 + H / 2, -.03); g.add(p);
    const F = "Arial, 'DejaVu Sans', sans-serif"; const names = o.names || []; const title = o.title || '';
    const draw = () => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#1b1b1b'; c.lineWidth = 10; c.strokeRect(5, 5, cw - 10, ch - 10);
      const rows = names.length + (title ? 1.4 : 0); const lh = (ch - 40) / rows; let fs = Math.floor(lh * .74);
      c.font = `bold ${fs}px ${F}`; while (fs > 10 && Math.max(...names.map(n => c.measureText(n).width)) > cw * .9) { fs -= 1; c.font = `bold ${fs}px ${F}`; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; let y = 20;
      if (title) { let ts = Math.floor(lh * .95); c.font = `900 ${ts}px ${F}`; while (ts > 10 && c.measureText(title).width > cw * .9) { ts -= 1; c.font = `900 ${ts}px ${F}`; }
        c.fillStyle = '#d61f2c'; c.fillText(title, cw / 2, y + lh * .7); y += lh * 1.4; c.fillStyle = '#d61f2c'; c.fillRect(40, y - lh * .12, cw - 80, 4); }
      c.font = `bold ${fs}px ${F}`; c.fillStyle = '#111111'; names.forEach((n, i) => c.fillText(n, cw / 2, y + lh * (i + .5)));
      tx.needsUpdate = true;
    };
    let drawn = null;
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },
});
