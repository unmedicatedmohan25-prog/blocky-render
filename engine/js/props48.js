// Ep 48 "Bittu ka keeda" props (long form, the keeda lives in Bittu's bum and drives his mischief).
// keeda48   : little red worm with horns, big eyes, cheeky grin. o.panel -> console with 3 big buttons
//             SHARARAT (red) / JHOOTH (yellow) / DRAMA (purple); o.room -> pink fleshy cave backdrop behind it (close-up shots).
//             anims: press {btn 0|1|2, dur} (leans + slams the button, button sinks + glows + sparks),
//                    pop {dur} (scales in), jump {dur, h}, fly {from:[x,y,z], h, dur} (arc into `at`), wriggle {dur}, vanish {dur}.
//             o.scale.
// xray48    : wall light-box with a kid skeleton. anims scan {dur} (yellow scan box slides head -> bum),
//             found {dur} (red keeda icon + ring + "KEEDA!" label at the bum, pulsing), o.label.
// chimta48  : giant steel tongs, holdable (cast "hold": "chimta48").
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const FT = (cx, lines, w, h, o = {}) => fitText(cx, lines, w, h, { font: "'BS Black'", ...o });
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
function canvasPlane(W, H, cw, ch) {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .85, roughness: .8 });
  const p = mesh(new THREE.PlaneGeometry(W, H), m, false); return { p, cv, cx, tx };
}

Object.assign(PROPS, {
  keeda48(o = {}) {
    const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
    const red = M('#e8202a', { roughness: .45 }), dark = M('#9e0f18', { roughness: .5 });
    const segs = [];
    for (let i = 0; i < 4; i++) { const s = sph(.42 - i * .04, i % 2 ? dark : red, 0, .38 + i * .02, -i * .5, body, 14); segs.push(s); }
    const head = new THREE.Group(); head.position.set(0, 1.15, .25); body.add(head);
    sph(.62, red, 0, 0, 0, head, 18);
    for (const sx of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(.12, .45, 10), M('#ffd21f', { roughness: .4 })); horn.position.set(sx * .32, .58, -.05); horn.rotation.z = -sx * .35; head.add(horn);
      sph(.22, M('#ffffff', { roughness: .2 }), sx * .24, .14, .5, head, 12); sph(.11, M('#111'), sx * .24, .14, .69, head, 10); sph(.04, M('#ffffff'), sx * .21, .19, .78, head, 6);
      const brow = box(.26, .06, .06, M('#5a0a10'), sx * .25, .38, .55, head); brow.rotation.z = sx * .45;
    }
    const smile = mesh(new THREE.TorusGeometry(.22, .045, 6, 16, Math.PI), M('#3a0008')); smile.position.set(.05, -.16, .58); smile.rotation.z = Math.PI + .15; head.add(smile);
    const arm = new THREE.Group(); arm.position.set(.38, .95, .35); body.add(arm);
    cyl(.07, .07, .55, red, 0, -.27, 0, arm, 8); sph(.11, red, 0, -.56, 0, arm, 8);
    const arm2 = new THREE.Group(); arm2.position.set(-.38, .95, .35); body.add(arm2); cyl(.07, .07, .55, red, 0, -.27, 0, arm2, 8); sph(.11, red, 0, -.56, 0, arm2, 8);
    arm.rotation.z = .4; arm2.rotation.z = -.4;
    const btns = [];
    if (o.panel) {
      const P = new THREE.Group(); P.position.set(0, -.5, 1.35); g.add(P);
      const con = rb(3.4, 1.1, 1.1, .12, M('#3a3f4b', { roughness: .4, metalness: .3 })); con.position.y = .55; P.add(con);
      const top = rb(3.4, .14, 1.2, .06, M('#252932', { roughness: .4 })); top.position.y = 1.12; top.rotation.x = -.25; P.add(top);
      const cols = ['#ff2e3b', '#ffd21f', '#b044ff'], labs = o.labels || ['SHARARAT', 'JHOOTH', 'DRAMA'];
      cols.forEach((c, i) => {
        const x = (i - 1) * 1.1; const bm = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .25, roughness: .3 });
        cyl(.36, .4, .12, M('#111'), x, 1.2, .05, P, 20); const b = cyl(.3, .3, .2, bm, x, 1.3, .05, P, 20); btns.push({ b, bm, y0: 1.3 });
        const L = canvasPlane(1.0, .3, 260, 78); const f = () => { L.cx.clearRect(0, 0, 260, 78); L.cx.fillStyle = '#111'; L.cx.fillRect(0, 0, 260, 78); FT(L.cx, [labs[i]], 260, 78, { color: c, maxSize: 52 }); L.tx.needsUpdate = true; };
        L.p.position.set(x, .62, .56); P.add(L.p); btns[i].draw = f;
      });
    }
    let room = null;
    if (o.room) {
      room = new THREE.Group(); g.add(room);
      const wallM = new THREE.MeshStandardMaterial({ color: '#f07a9a', roughness: .9, side: THREE.BackSide, emissive: '#5a1020', emissiveIntensity: .25 });
      const dome = mesh(new THREE.SphereGeometry(9, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), wallM, false, true); dome.scale.set(1, .75, 1); dome.position.z = -2; room.add(dome);
      const fl = mesh(new THREE.CircleGeometry(9, 32), M('#d9587a', { roughness: .95 }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(0, .01, -2); room.add(fl);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; sph(.35 + (i % 3) * .15, M('#ff9ab4', { roughness: .8 }), Math.cos(a) * 7.5, .3 + (i % 4) * 1.3, -2 + Math.sin(a) * 7.5, room, 10); }
      const bulb = new THREE.PointLight('#ffd0dc', 25, 20, 1.6); bulb.position.set(0, 5, 2); room.add(bulb);
    }
    let drawn = false; const S = o.scale ?? 1;
    return { obj: g, update(t, an = []) {
      if (!drawn && fontOK()) { btns.forEach(b => b.draw && b.draw()); drawn = true; } else if (!drawn) btns.forEach(b => b.draw && b.draw());
      let sc = 1, lean = 0, jumpY = 0, wig = 0, pressI = -1, pressU = 0; body.position.set(0, 0, 0);
      for (const a of an) {
        const d = a.dur || .6, u = clamp01((t - a.t0) / d), p = a.p || {};
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
        if (a.n === 'press' && t >= a.t0 && u < 1) { pressI = p.btn ?? 0; pressU = u; }
        if (a.n === 'jump' && t >= a.t0 && u < 1) jumpY = Math.sin(Math.PI * u) * (p.h ?? 1.2);
        if (a.n === 'wriggle' && t >= a.t0 && u < 1) wig = Math.sin((t - a.t0) * 22) * .25;
        if (a.n === 'fly') { const f = new THREE.Vector3(...(p.from || [0, 3, -6])); if (t < a.t0) { body.position.copy(f); } else if (u < 1) { body.position.copy(f).multiplyScalar(1 - io(u)); body.position.y += Math.sin(Math.PI * u) * (p.h ?? 3); body.rotation.x = u * Math.PI * 4; } else body.rotation.x = 0; }
      }
      // idle: little bob + head tilt; press: lean toward the button and slam
      const bob = .06 * Math.sin(t * 4.2);
      if (pressI >= 0) { const x = (pressI - 1) * 1.1; const k = pressU < .35 ? io(pressU / .35) : pressU < .7 ? 1 : 1 - io((pressU - .7) / .3);
        lean = k; body.position.x += x * .45 * k; arm.rotation.x = -1.6 * k; arm2.rotation.x = -1.6 * k; head.rotation.x = .25 * k;
        btns.forEach((b, i) => { const on = i === pressI && pressU > .3 && pressU < .85; b.b.position.y = b.y0 - (on ? .1 : 0); b.bm.emissiveIntensity = on ? 1.6 : .25; });
      } else { arm.rotation.x = .2 * Math.sin(t * 3); arm2.rotation.x = -.2 * Math.sin(t * 3); head.rotation.x = 0; btns.forEach(b => { b.b.position.y = b.y0; b.bm.emissiveIntensity = .25 + .1 * Math.sin(t * 2); }); }
      body.position.y += bob + jumpY; head.rotation.z = .12 * Math.sin(t * 1.7) + wig; segs.forEach((s, i) => s.position.x = .08 * Math.sin(t * 5 + i) + wig * (i + 1) * .3);
      g.scale.setScalar(S); body.scale.setScalar(Math.max(.001, sc)); body.visible = sc > .01;
    } };
  },

  xray48(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4.2, H = o.h ?? 6.4;
    box(W + .4, H + .4, .3, M('#d9dde3', { roughness: .4, metalness: .3 }), 0, 0, 0, g);
    const P = canvasPlane(W, H, 420, 640); P.p.position.z = .16; g.add(P.p);
    const { cx, tx } = P; let key = null;
    const draw = (scanY, found, pulse) => {
      const w = 420, h = 640; cx.fillStyle = '#0d2a4a'; cx.fillRect(0, 0, w, h);
      cx.strokeStyle = 'rgba(160,210,255,.9)'; cx.fillStyle = 'rgba(160,210,255,.9)'; cx.lineWidth = 9; cx.lineCap = 'round';
      cx.beginPath(); cx.arc(210, 110, 62, 0, Math.PI * 2); cx.stroke();                   // skull
      for (let i = 0; i < 6; i++) cx.fillRect(184 + i * 9, 150, 6, 12);                      // teeth
      cx.beginPath(); cx.moveTo(210, 175); cx.lineTo(210, 420); cx.stroke();                 // spine
      for (let i = 0; i < 5; i++) { cx.beginPath(); cx.ellipse(210, 230 + i * 30, 70 - i * 4, 12, 0, Math.PI * 1.05, Math.PI * 1.95, true); cx.stroke(); }   // ribs
      cx.beginPath(); cx.moveTo(130, 200); cx.lineTo(80, 330); cx.moveTo(290, 200); cx.lineTo(340, 330); cx.stroke();                          // arms
      cx.beginPath(); cx.ellipse(210, 440, 75, 35, 0, 0, Math.PI * 2); cx.stroke();          // pelvis
      cx.beginPath(); cx.moveTo(175, 470); cx.lineTo(165, 620); cx.moveTo(245, 470); cx.lineTo(255, 620); cx.stroke();                         // legs
      if (scanY != null) { cx.fillStyle = 'rgba(255,214,0,.22)'; cx.fillRect(40, scanY - 45, 340, 90); cx.strokeStyle = '#ffd21f'; cx.lineWidth = 6; cx.strokeRect(40, scanY - 45, 340, 90); }
      if (found) {
        cx.save(); cx.translate(210, 455); cx.scale(1 + .08 * pulse, 1 + .08 * pulse);
        cx.strokeStyle = '#ff2e3b'; cx.lineWidth = 10; cx.beginPath(); cx.arc(0, 0, 62, 0, Math.PI * 2); cx.stroke();
        cx.fillStyle = '#ff2e3b'; for (let i = 0; i < 4; i++) { cx.beginPath(); cx.arc(-24 + i * 14, 8 - (i % 2) * 6, 13 - i, 0, Math.PI * 2); cx.fill(); }
        cx.beginPath(); cx.arc(28, -6, 19, 0, Math.PI * 2); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(24, -10, 6, 0, Math.PI * 2); cx.arc(36, -10, 6, 0, Math.PI * 2); cx.fill();
        cx.fillStyle = '#ffd21f'; cx.beginPath(); cx.moveTo(18, -22); cx.lineTo(14, -38); cx.lineTo(24, -24); cx.moveTo(36, -22); cx.lineTo(42, -38); cx.lineTo(32, -24); cx.fill();
        cx.restore();
        cx.save(); cx.translate(0, 520); FT(cx, [o.label || 'KEEDA!'], 420, 90, { color: '#ff2e3b', maxSize: 76 }); cx.restore();
      }
      tx.needsUpdate = true;
    };
    return { obj: g, update(t, an = []) {
      let scanY = null, found = false, pulse = 0;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || 2));
        if (a.n === 'scan' && t >= a.t0 && u <= 1 && !an.some(b => b.n === 'found' && t >= b.t0)) scanY = 150 + io(u) * (455 - 150);
        if (a.n === 'scanhold' && t >= a.t0 && !an.some(b => b.n === 'scan' && t >= b.t0)) scanY = 150;
        if (a.n === 'found' && t >= a.t0) { found = true; pulse = .5 + .5 * Math.sin((t - a.t0) * 7); } }
      const k = `${scanY == null ? 'n' : Math.round(scanY)}|${found ? Math.round(pulse * 6) : 'x'}|${fontOK()}`;
      if (k !== key) { draw(scanY, found, pulse); key = k; }
    } };
  },

  chimta48(o = {}) {
    const g = new THREE.Group(); const st = M('#cfd5db', { metalness: .85, roughness: .25 });
    for (const sx of [-1, 1]) { const a = box(.12, 2.6, .08, st, sx * .14, 1.2, 0, g); a.rotation.z = sx * .06; box(.2, .3, .1, st, sx * .2, 2.45, 0, g); }
    cyl(.16, .16, .2, M('#8a5a34'), 0, -.1, 0, g, 12);
    g.scale.setScalar(o.s ?? 1);
    return { obj: g, hold: { pos: [0, -.2, .45], rot: [Math.PI / 2 - .3, 0, 0] } };
  },
});
