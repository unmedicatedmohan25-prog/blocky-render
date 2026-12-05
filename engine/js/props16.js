// Ep 23 "बादल वाला प्रिंस" props
// skystairs : glowing golden staircase from `at` (its foot) rising steeply toward -z into the sky (o.steps, default 70).
//             anims: descend (steps appear from the top down to the foot over dur; before it nothing shows),
//                    cut (the lowest o.cutSteps steps (default 10) burst away and the rest pulls up into the sky over dur)
//             Without anims it is fully visible.
// phonechat : big floating phone card with a chat: header name (o.from, default "प्रिंस") and one incoming bubble (o.text).
//             opts scale (default 1). anims: pop (elastic grow), buzz (shakes for dur)
// aura      : gold + pink sparkles orbiting a cast member (follow: cast name) = shining clothes / perfume. opts color, n
//             anims: hide
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, canvasTex } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const elastic = u => u >= 1 ? 1 : 1 - Math.pow(2, -9 * u) * Math.cos(u * 11);
const glow = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
const _v = new THREE.Vector3();

Object.assign(PROPS, {
  skystairs(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const N = o.steps ?? 70, rise = .55, run = .62, W = o.width ?? 2.6;
    const stepM = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffd27a', emissiveIntensity: .55, roughness: .4 });
    const edgeM = glow('#ffcf40', 1.8), railM = glow('#fff0b0', 1.3);
    const steps = [];
    for (let i = 0; i < N; i++) {
      const s = new THREE.Group(); s.position.set(0, rise * (i + .5), -run * i); inner.add(s);
      box(W, .16, run + .02, stepM, 0, 0, 0, s); box(W + .04, .06, .08, edgeM, 0, .1, run / 2, s);
      for (const sx of [-1, 1]) { const p = box(.06, 1.4, .06, railM, sx * W / 2, .7, 0, s); p.castShadow = false; box(.08, .08, run + .05, railM, sx * W / 2, 1.42, 0, s); }
      steps.push(s);
    }
    const sparks = []; for (let i = 0; i < 18; i++) { const m = mesh(new THREE.OctahedronGeometry(.14), glow('#fff3a0', 2.2), false, false); m.visible = false; inner.add(m); sparks.push(m); }
    const cutN = o.cutSteps ?? 10;
    return { obj: g, update(t, an = []) {
      const D = an.find(a => a.n === 'descend'), C = an.find(a => a.n === 'cut');
      let shown = N; if (D) shown = t < D.t0 ? 0 : Math.ceil(N * clamp01((t - D.t0) / (D.dur || 2)));
      let lift = 0, cut = -1; if (C && t >= C.t0) { cut = t - C.t0; lift = Math.pow(clamp01((cut - .3) / ((C.dur || 1.6) - .3)), 2) * 60; }
      for (let i = 0; i < N; i++) { const s = steps[i]; s.visible = i >= N - shown && !(cut >= 0 && i < cutN); }
      inner.position.y = lift;
      sparks.forEach((m, k) => { m.visible = cut >= 0 && cut < .8; if (!m.visible) return; const a = k * 2.399, r = cut * 4; m.position.set(Math.cos(a) * r, rise * (cutN * .5) + Math.sin(k) * 1.5 - cut * 3 - lift, -run * cutN * .5 + Math.sin(a) * r); m.rotation.set(cut * 9, k, 0); });
    } };
  },

  phonechat(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const tex = canvasTex(360, 640, (c, w, h) => {
      c.fillStyle = '#0d1418'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#1f2c34'; c.fillRect(0, 0, w, 110);
      c.fillStyle = '#e8b830'; c.beginPath(); c.arc(60, 62, 30, 0, 7); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.moveTo(40, 58); c.lineTo(46, 38); c.lineTo(54, 52); c.lineTo(60, 34); c.lineTo(66, 52); c.lineTo(74, 38); c.lineTo(80, 58); c.fill();
      c.font = "900 38px 'BS Black'"; c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.fillText(o.from || 'प्रिंस', 110, 52);
      c.font = "600 22px 'BS Black'"; c.fillStyle = '#8fd18f'; c.fillText('online', 112, 88);
      c.font = "700 30px 'BS Black'"; c.fillStyle = '#9aa3a8'; c.textAlign = 'center'; c.fillText(o.time || '3:00 AM', w / 2, 190);
      const bw = 300, bh = 150, bx = 22, by = 240; c.fillStyle = '#1f2c34'; c.beginPath(); c.roundRect(bx, by, bw, bh, 24); c.fill();
      c.save(); c.fillStyle = '#ffffff'; c.textAlign = 'center'; let fs = 50; c.font = `900 ${fs}px 'BS Black'`; while (c.measureText(o.text || 'उठी हो प्रिंसेस?').width > bw - 30 && fs > 20) { fs -= 2; c.font = `900 ${fs}px 'BS Black'`; } c.fillText(o.text || 'उठी हो प्रिंसेस?', bx + bw / 2, by + bh / 2); c.restore();
      c.fillStyle = '#9aa3a8'; c.font = "600 20px 'BS Black'"; c.textAlign = 'right'; c.fillText('3:00', bx + bw - 14, by + bh - 18);
    });
    const body = box(1.9, 3.5, .14, M('#111', { roughness: .3 }), 0, 0, 0, inner); void body;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 3.2), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .9 })); scr.position.z = .08; inner.add(scr);
    const S = o.scale ?? 1;
    return { obj: g, update(t, an = []) {
      let sc = 1, sh = 0;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .6)); if (a.n === 'pop') sc *= t < a.t0 ? 0 : elastic(u); if (a.n === 'buzz' && t >= a.t0 && u < 1) sh = .06 * Math.sin(t * 60); }
      inner.rotation.z = sh; inner.position.y = .08 * Math.sin(t * 1.6);
      g.scale.setScalar(Math.max(.001, S * sc)); g.visible = sc > .01;
    } };
  },

  aura(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 22; const parts = [];
    for (let i = 0; i < n; i++) { const m = mesh(new THREE.OctahedronGeometry(.11 + (i % 3) * .04), glow(i % 3 === 0 ? (o.color || '#ff8ad0') : '#ffe27a', 2.0), false, false); g.add(m); parts.push(m); }
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow]; let hide = false; for (const a of an) if (a.n === 'hide' && t >= a.t0) hide = true;
      g.visible = !hide; if (hide) return;
      if (A) { A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); g.position.copy(_v); }
      parts.forEach((m, i) => { const a = i * 2.399 + t * (1.2 + (i % 4) * .2), y = .4 + ((i * .37 + t * .45) % 1) * 5.2; const r = 1.6 + .3 * Math.sin(i + t); m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); m.rotation.set(t * 3 + i, t * 2, 0); m.scale.setScalar(.6 + .4 * Math.sin(t * 5 + i)); });
    } };
  },
});
