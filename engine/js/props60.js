// Ep 60 "snooze" props.
// alarm60   : big smartphone alarm screen ("06:00" + ALARM, red SNOOZE button). anims ring {dur} (shakes, screen flashes),
//             snooze {dur} (button glows, screen shows "SNOOZE +10 SAAL"). o.time (default "06:00"), o.s scale. Holdable.
// spinclock60: wall clock; anim spin {dur, turns} spins both hands fast (time flies). o.r radius (1.4).
// almirah60 : steel Godrej-style cupboard with a padlock. anims shake {dur} (rattles, alarm inside), open {dur} (door swings).
// bucket60  : blue plastic balti full of water. Holdable. anim throw {dur}: bucket tips forward, a water blob flies out.
// flycar60  : hovering future car (no wheels, cyan glow under). Flies along x: o.x0 -> o.x1 over o.period seconds (loops), bobs.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const clamp01 = x => Math.min(1, Math.max(0, x));
function canvasPlane(W, H, cw, ch, ei = .9) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: ei, roughness: .8 });
  const p = mesh(new THREE.PlaneGeometry(W, H), m, false); return { p, cv, cx, tx };
}
const act = (an, n, t) => { for (const a of an) if (a.n === n && t >= a.t0 && t <= a.t0 + (a.dur || 1)) return (t - a.t0) / (a.dur || 1); return -1; };
const after = (an, n, t) => an.some(a => a.n === n && t >= a.t0);

Object.assign(PROPS, {
  alarm60(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.s ?? 1;
    box(1.0, 1.9, .12, M('#16181f', { roughness: .3 }), 0, 0, 0, inner);
    const P = canvasPlane(.88, 1.72, 220, 430); P.p.position.z = .065; inner.add(P.p);
    let drawn = null;
    const draw = (mode, flash) => { const c = P.cx; c.fillStyle = mode === 'snooze' ? '#1f4fbf' : flash ? '#ff3b30' : '#111827'; c.fillRect(0, 0, 220, 430);
      if (mode === 'snooze') { FT(c, ['SNOOZE'], 220, 150, { color: '#ffd21f', maxSize: 54 }); c.save(); c.translate(0, 150); FT(c, ['+10', 'SAAL'], 220, 200, { color: '#ffffff', maxSize: 72 }); c.restore(); }
      else { c.save(); c.translate(0, 40); FT(c, [o.time || '06:00'], 220, 120, { color: '#ffffff', maxSize: 80 }); c.restore(); c.save(); c.translate(0, 150); FT(c, ['ALARM'], 220, 70, { color: '#ffd21f', maxSize: 44 }); c.restore();
        c.fillStyle = '#e8202a'; c.beginPath(); c.roundRect(30, 300, 160, 80, 30); c.fill(); c.save(); c.translate(30, 300); FT(c, ['SNOOZE'], 160, 80, { color: '#ffffff', maxSize: 34 }); c.restore(); }
      P.tx.needsUpdate = true; };
    g.scale.setScalar(S);
    return { obj: g, hold: { pos: [0, -.1, .6], rot: [-1.2, 0, 0] }, update(t, an = []) {
      const r = act(an, 'ring', t), sn = after(an, 'snooze', t);
      const flash = r >= 0 && Math.floor(t * 8) % 2 === 0; const mode = sn ? 'snooze' : 'alarm';
      const k = mode + (flash ? 1 : 0) + (fontOK() ? 'f' : 'n'); if (k !== drawn) { draw(mode, flash); drawn = k; }
      inner.rotation.z = r >= 0 ? .12 * Math.sin(t * 70) : 0; inner.position.x = r >= 0 ? .04 * Math.sin(t * 53) : 0;
    } };
  },

  spinclock60(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 1.4;
    const rim = cyl(R + .16, R + .16, .25, M('#c0392b', { metalness: .2 }), 0, 0, 0, g, 40); rim.rotation.x = Math.PI / 2;
    const P = canvasPlane(R * 2, R * 2, 256, 256, .6); P.p.position.z = .14; g.add(P.p);
    { const c = P.cx; c.fillStyle = '#fbfbf4'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill(); c.fillStyle = '#111';
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-4, -12, 8, 24); c.restore(); } P.tx.needsUpdate = true; }
    const hand = (len, wd, z) => { const p = new THREE.Group(); p.position.z = z; g.add(p); box(wd, len, .05, M('#111'), 0, len / 2 - .1, 0, p); return p; };
    const hr = hand(R * .55, .14, .18), mn = hand(R * .85, .08, .21);
    return { obj: g, update(t, an = []) {
      let m = 0; for (const a of an) if (a.n === 'spin' && t >= a.t0) { const d = a.dur || 1.2, u = clamp01((t - a.t0) / d); m += (a.turns ?? 12) * (u * u * (3 - 2 * u)); }
      mn.rotation.z = -(m + (o.m ?? 0) / 60) * 6.283; hr.rotation.z = -((o.h ?? 6) + m) / 12 * 6.283;
    } };
  },

  almirah60(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const steel = M(o.color || '#5f7f9e', { metalness: .45, roughness: .35 });
    box(3.0, 6.0, 1.6, steel, 0, 3.0, 0, inner);
    const doorL = new THREE.Group(); doorL.position.set(-1.48, 0, .82); inner.add(doorL); box(1.46, 5.6, .08, M(o.color || '#6d8fb0', { metalness: .45, roughness: .3 }), .73, 3.0, 0, doorL);
    box(1.46, 5.6, .08, M(o.color || '#6d8fb0', { metalness: .45, roughness: .3 }), .74, 3.0, .82, inner);
    for (const sx of [-.12, .12]) box(.08, .9, .1, M('#d0d4da', { metalness: .8, roughness: .2 }), sx, 3.2, .9, inner);
    const lock = new THREE.Group(); lock.position.set(0, 2.9, .98); inner.add(lock);
    box(.42, .36, .16, M('#d8b13a', { metalness: .8, roughness: .25 }), 0, 0, 0, lock);
    const sh = mesh(new THREE.TorusGeometry(.14, .04, 8, 16, Math.PI), M('#c9ccd2', { metalness: .8 })); sh.position.y = .18; lock.add(sh);
    return { obj: g, update(t, an = []) {
      const s = act(an, 'shake', t); inner.rotation.z = s >= 0 ? .025 * Math.sin(t * 60) : 0; inner.position.x = s >= 0 ? .05 * Math.sin(t * 47) : 0;
      let op = 0; for (const a of an) if (a.n === 'open' && t >= a.t0) op = clamp01((t - a.t0) / (a.dur || .6));
      doorL.rotation.y = -op * 1.7; lock.visible = op < .05;
    } };
  },

  bucket60(o = {}) {
    const g = new THREE.Group(); const b = new THREE.Group(); g.add(b);
    const blue = M(o.color || '#1e88e5', { roughness: .4 });
    const body = cyl(.62, .45, 1.0, blue, 0, 0, 0, b, 24); body.material.side = THREE.DoubleSide; void body;
    const water = cyl(.57, .57, .04, new THREE.MeshStandardMaterial({ color: '#7fd3ff', emissive: '#2a8fd0', emissiveIntensity: .3, roughness: .1 }), 0, .38, 0, b, 24); void water;
    const handle = mesh(new THREE.TorusGeometry(.62, .035, 6, 20, Math.PI), M('#cfd8dc')); handle.position.y = .5; b.add(handle);
    const blobM = new THREE.MeshStandardMaterial({ color: '#7fd3ff', emissive: '#3aa0e0', emissiveIntensity: .4, transparent: true, opacity: .85, roughness: .05 });
    const blobs = []; for (let i = 0; i < 9; i++) { const s = mesh(new THREE.SphereGeometry(.42 + (i % 3) * .12, 12, 10), blobM, false); s.visible = false; g.add(s); blobs.push(s); }
    return { obj: g, hold: { pos: [0, -.55, .35], rot: [0, 0, 0] }, update(t, an = []) {
      let u = -1; for (const a of an) if (a.n === 'throw' && t >= a.t0) u = (t - a.t0) / (a.dur || .8);
      b.rotation.x = u >= 0 ? Math.min(1, u * 3) * 1.9 : 0;
      blobs.forEach((s, i) => { const k = u - i * .02; s.visible = k > .15 && k < 1.2; if (!s.visible) return; const f = (k - .15) * 1.6;
        s.position.set(Math.sin(i * 2.1) * .5 * f, .5 + f * 1.2 - f * f * 2.2, .6 + f * 3.2 + i * .05); s.scale.setScalar(1 + f * .6); });
    } };
  },

  flycar60(o = {}) {
    const g = new THREE.Group(); const c = new THREE.Group(); g.add(c);
    const paint = M(o.color || '#ff3b7f', { metalness: .5, roughness: .25 });
    box(3.6, .8, 1.7, paint, 0, 0, 0, c); const cab = box(1.9, .7, 1.5, new THREE.MeshStandardMaterial({ color: '#9fe6ff', emissive: '#3ac8ff', emissiveIntensity: .35, metalness: .3, roughness: .1 }), -.2, .72, 0, c); void cab;
    for (const sx of [-1.2, 1.2]) { const p = cyl(.42, .42, .12, new THREE.MeshBasicMaterial({ color: '#5ff5ff' }), sx, -.48, 0, c, 20); void p; }
    box(.3, .3, 1.8, M('#ffd21f'), 1.8, .1, 0, c); box(.2, .4, 1.4, M('#ff8a00'), -1.9, .15, 0, c);
    const x0 = o.x0 ?? -14, x1 = o.x1 ?? 14, per = o.period ?? 4, ph = o.phase ?? 0;
    c.rotation.y = x1 < x0 ? Math.PI : 0;
    return { obj: g, update(t) { const u = ((t + ph) / per) % 1; c.position.x = x0 + (x1 - x0) * u; c.position.y = .25 * Math.sin(t * 3 + ph); c.rotation.z = .05 * Math.sin(t * 2 + ph); } };
  },
});
export {};
