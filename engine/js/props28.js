// Ep 38 "स्कैन डे" props. Look ref: craftee "SCAN DAY🚨" (DfD8GDuSO6Q): town square packed with a blocky crowd, a stage with
// a big LED screen + "SCAN DAY" banners, a black podium scanner with a glowing hand-glass, collectors in silver coats,
// a big shiny silver truck, the narrator's reflection showing a tiny seam behind the ear.
//
// scanner   : black podium (~chest high) with a tilted glass hand panel. anims: green (flash, dur), red (stays red),
//             idle (back to teal). o.scale. Glass glows + small light.
// scanscreen: big LED screen on two legs (o.w, o.h, o.y bottom). Idle shows o.text/o.sub, anims green ("इंसान ✓"),
//             red (o.redText, flashing, stays), idle. Two tall स्कैन डे banners on the sides (o.banners:false hides).
// crowd     : dense blocky crowd (instanced, cheap). o.x0,o.x1,o.z0,o.z1 area, o.n count, o.face [x,z] point they face,
//             o.seed, o.holes [[x,z,r],..] keep-clear circles, o.bob (0 = still).
// silvertruck: big shiny silver box truck, cab at -z, rear double doors face +z. anims: close (doors swing shut, dur).
//             o.closed starts closed.
// earline   : thin dark seam + faint cyan glow on the side of a cast member's head (follow: cast name). anims: glint.
// redwash   : big red point lights over the square (at = centre). anims: on (stays on). o.on starts on, o.power.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, canvasTex, rng } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const DEVA = "'BS Deva', 'BS Black'";

// state from anims: 'idle' | 'green' | 'red'
function scanState(t, an = []) {
  let st = 'idle', since = -1;
  for (const a of an) {
    if (t < a.t0) continue;
    if (a.n === 'red') { st = 'red'; since = a.t0; }
    else if (a.n === 'idle') { st = 'idle'; since = a.t0; }
    else if (a.n === 'green') { if (t < a.t0 + (a.dur || 1.2)) { st = 'green'; since = a.t0; } else if (st === 'green') st = 'idle'; }
  }
  return [st, since];
}

Object.assign(PROPS, {
  scanner(o = {}) {
    const g = new THREE.Group(); const s = 1;
    const blk = M('#141418', { roughness: .35, metalness: .4 }), trim = M('#3a3d46', { metalness: .7, roughness: .3 });
    const body = rb(1.5 * s, 3.0 * s, 1.1 * s, .08 * s, blk); body.position.y = 1.5 * s; g.add(body);
    box(1.7 * s, .18 * s, 1.3 * s, trim, 0, .09 * s, 0, g);
    const top = new THREE.Group(); top.position.set(0, 3.05 * s, 0); top.rotation.x = .38; g.add(top);
    top.add(rb(1.8 * s, .22 * s, 1.5 * s, .06 * s, trim));
    const glassM = new THREE.MeshStandardMaterial({ color: '#0d2a2a', emissive: '#29e3c8', emissiveIntensity: 1.2, roughness: .15, metalness: .2 });
    const glass = mesh(new THREE.BoxGeometry(1.5 * s, .06 * s, 1.2 * s), glassM, false, false); glass.position.y = .13 * s; top.add(glass);
    const handTex = canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.beginPath(); c.roundRect(40, 58, 48, 52, 12); c.stroke();
      for (const [x, y, hh] of [[42, 22, 38], [56, 12, 48], [70, 14, 46], [84, 26, 34]]) { c.beginPath(); c.roundRect(x - 5, y, 10, hh, 5); c.stroke(); } c.beginPath(); c.roundRect(20, 60, 12, 30, 6); c.stroke(); });
    const hand = mesh(new THREE.PlaneGeometry(1.1 * s, 1.0 * s), new THREE.MeshBasicMaterial({ map: handTex, transparent: true, depthWrite: false }), false, false);
    hand.rotation.x = -Math.PI / 2; hand.position.y = .17 * s; top.add(hand);
    const stripM = new THREE.MeshStandardMaterial({ color: '#111', emissive: '#29e3c8', emissiveIntensity: 1.4 });
    box(1.2 * s, .12 * s, .04 * s, stripM, 0, 2.5 * s, .56 * s, g);
    const L = new THREE.PointLight('#29e3c8', 6, 9 * s, 1.6); L.position.set(0, 3.8 * s, .6 * s); g.add(L);
    const C = { idle: '#29e3c8', green: '#2bff5a', red: '#ff1e1e' };
    return { obj: g, update(t, an = []) {
      const [st, since] = scanState(t, an); const c = C[st];
      const k = st === 'idle' ? 1 : (st === 'red' ? (1.4 + .6 * Math.sin((t - since) * 12)) : 2.2);
      glassM.emissive.set(c); glassM.emissiveIntensity = 1.2 * k; stripM.emissive.set(c); stripM.emissiveIntensity = 1.4 * k;
      L.color.set(c); L.intensity = 6 * k * s;
    } };
  },

  scanscreen(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 10, H = o.h ?? 5.6, Y = o.y ?? 3.2;
    const frameM = M('#1a1c22', { metalness: .6, roughness: .35 });
    for (const sx of [-1, 1]) box(.35, Y + .2, .35, frameM, sx * (W / 2 - .8), (Y + .2) / 2, -.25, g);
    const fr = rb(W + .5, H + .5, .5, .12, frameM); fr.position.set(0, Y + H / 2, -.1); g.add(fr);
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * H / W);
    const ctx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const scrM = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .9, roughness: .5 });
    const scr = mesh(new THREE.PlaneGeometry(W, H), scrM, false, false); scr.position.set(0, Y + H / 2, .16); g.add(scr);
    const draw = (st, blink) => {
      const w = cv.width, h = cv.height; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (st === 'idle') {
        const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1a4a'); gr.addColorStop(1, '#06102e'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff'; ctx.font = `900 ${h * .26}px ${DEVA}`; ctx.fillText(o.text || 'स्कैन डे', w / 2, h * .38);
        ctx.fillStyle = '#7fd8ff'; ctx.font = `800 ${h * .12}px ${DEVA}`; ctx.fillText(o.sub || 'हाथ रखो • आगे बढ़ो', w / 2, h * .7);
      } else if (st === 'green') {
        ctx.fillStyle = '#0f8a32'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${h * .36}px ${DEVA}`; ctx.fillText(o.greenText || 'इंसान ✓', w / 2, h * .5);
      } else {
        ctx.fillStyle = blink ? '#d40000' : '#8a0000'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${h * .14}px ${DEVA}`; ctx.fillText(o.redSub || '⚠ पकड़ो ⚠', w / 2, h * .18);
        ctx.font = `900 ${h * .4}px ${DEVA}`; ctx.fillText(o.redText || 'रोबोट', w / 2, h * .56);
      }
      tx.needsUpdate = true;
    };
    if (o.banners !== false) {
      const bTex = canvasTex(256, 640, (c, w, h) => { c.fillStyle = '#12245e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, 30); c.fillRect(0, h - 30, w, 30);
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 96px ${DEVA}`; c.fillText('स्कैन', w / 2, h * .36); c.fillText('डे', w / 2, h * .58); });
      for (const sx of [-1, 1]) {
        cyl(.12, .12, Y + H + 1, frameM, sx * (W / 2 + 2.2), (Y + H + 1) / 2, 0, g, 8);
        const b = mesh(new THREE.PlaneGeometry(2.2, 5.5), new THREE.MeshStandardMaterial({ map: bTex, roughness: .8, side: THREE.DoubleSide }), false, false);
        b.position.set(sx * (W / 2 + 2.2) - sx * 1.15, Y + H - 2.6, .05); g.add(b);
      }
    }
    const L = new THREE.PointLight('#5f8cff', 10, 22, 1.4); L.position.set(0, Y + H / 2, 3); g.add(L);
    let last = '';
    draw('idle', false);
    return { obj: g, update(t, an = []) {
      const [st, since] = scanState(t, an); const blink = st === 'red' && Math.floor((t - since) * 3) % 2 === 0;
      const key = st + blink; if (key !== last) { draw(st, blink); last = key; }
      L.color.set(st === 'red' ? '#ff2020' : st === 'green' ? '#2bff5a' : '#5f8cff'); L.intensity = st === 'red' ? 40 : st === 'green' ? 24 : 10;
    } };
  },

  crowd(o = {}) {
    const g = new THREE.Group(); const R = rng(o.seed ?? 7);
    const x0 = o.x0 ?? -20, x1 = o.x1 ?? 20, z0 = o.z0 ?? 10, z1 = o.z1 ?? 26, N = o.n ?? 220, S = o.scale ?? 1;
    const face = o.face || [0, 0]; const holes = o.holes || [];
    const pts = [];
    for (let tries = 0; pts.length < N && tries < N * 30; tries++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
      if (holes.some(([hx, hz, hr]) => (x - hx) ** 2 + (z - hz) ** 2 < hr * hr)) continue;
      if (pts.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 1.6 * S * S)) continue;
      pts.push([x, z]);
    }
    const parts = [
      [new THREE.BoxGeometry(1.1, 2.0, .62), 1.0, ['#1f2b5a', '#2c2c34', '#3a5fa8', '#5b4a3a', '#1d1d22', '#6b7682']],
      [new THREE.BoxGeometry(1.5, 1.9, .8), 2.95, ['#e8352e', '#2b7bf0', '#f28c1c', '#8e44d6', '#ff5fa2', '#16a3a3', '#f2f2f2', '#222428', '#f4c542', '#3cba54', '#c0392b', '#ff8a3d']],
      [new RoundedBoxGeometry(1.15, 1.15, 1.15, 2, .18), 4.5, ['#f1c9a5', '#e2b48a', '#c98d5e', '#b97a4a', '#8a5a36', '#d9a57a']],
      [new THREE.BoxGeometry(1.22, .42, 1.22), 5.2, ['#1b120c', '#0f0b0a', '#3b2716', '#5a3a1e', '#1b120c', '#6b3a1e']],
      // arms (shirt colour), hands (skin colour), eyes + smile on the head front (+z faces the crowd's focus point)
      [new THREE.BoxGeometry(.5, 1.5, .62), 3.15, null, -1.02, 0, 1], [new THREE.BoxGeometry(.5, 1.5, .62), 3.15, null, 1.02, 0, 1],
      [new THREE.BoxGeometry(.48, .5, .58), 2.15, null, -1.02, 0, 2], [new THREE.BoxGeometry(.48, .5, .58), 2.15, null, 1.02, 0, 2],
      [new THREE.BoxGeometry(.13, .22, .06), 4.62, ['#1a1a1a'], -.24, .585], [new THREE.BoxGeometry(.13, .22, .06), 4.62, ['#1a1a1a'], .24, .585],
      [new THREE.BoxGeometry(.4, .07, .06), 4.22, ['#3a1a14'], 0, .585],
    ];
    const per = pts.map(([x, z]) => ({ x, z, yaw: Math.atan2(face[0] - x, face[1] - z) + (R() - .5) * .5, h: .9 + R() * .18, ph: R() * 6.28, c: parts.map(p => p[2] ? p[2][Math.floor(R() * p[2].length)] : null) })); per.forEach(p => parts.forEach((pt, i) => { if (!pt[2]) p.c[i] = p.c[pt[5]]; }));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
    const insts = parts.map(([geo, y, , ox = 0, oz = 0], pi) => {
      const im = new THREE.InstancedMesh(geo, M('#ffffff', { roughness: .8 }), Math.max(1, per.length)); im.castShadow = false; im.receiveShadow = true;
      per.forEach((p, i) => im.setColorAt(i, col.set(p.c[pi]))); g.add(im); return [im, y, ox, oz];
    });
    const setAll = (t) => {
      for (const [im, y, ox, oz] of insts) {
        per.forEach((p, i) => {
          const bob = Math.abs(Math.sin(t * 2.2 + p.ph)) * .12 * (o.bob ?? 1);
          e.set(0, p.yaw, 0); q.setFromEuler(e); sc.setScalar(S * p.h); const k = S * p.h, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw); pos.set(p.x + (ox * cy + oz * sy) * k, (y * p.h + bob) * S, p.z + (-ox * sy + oz * cy) * k);
          m4.compose(pos, q, sc); im.setMatrixAt(i, m4);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    };
    setAll(0);
    return { obj: g, update(t) { if ((o.bob ?? 1) > 0) setAll(t); } };
  },

  silvertruck(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const silver = M('#dfe4ea', { metalness: .35, roughness: .22 }), dark = M('#202228', { roughness: .6 }), glassM = M('#1b2a3a', { metalness: .6, roughness: .1 });
    // hollow cargo box (open rear at z = 7): floor, roof, two walls, front wall
    const rib = M('#c4cad3', { metalness: .3, roughness: .25 }), inside = M('#3a3f47', { roughness: .8 });
    box(8, .3, 16, silver, 0, 2.15, -1, inner); box(8, .3, 16, silver, 0, 10.35, -1, inner);
    for (const sx of [-1, 1]) { box(.3, 8.5, 16, silver, sx * 3.85, 6.25, -1, inner); box(.05, 8.0, 15.6, inside, sx * 3.68, 6.25, -1, inner);
      for (let i = -3; i <= 3; i++) box(.12, 8.2, .25, rib, sx * 4.02, 6.25, -1 + i * 2.2, inner); }
    box(8, 8.5, .3, silver, 0, 6.25, -8.85, inner); box(7.4, 8.0, .05, inside, 0, 6.25, -8.65, inner);
    box(7.4, .05, 15.6, inside, 0, 2.32, -1, inner);
    const lamp = new THREE.PointLight('#ffe8c0', 6, 14, 1.5); lamp.position.set(0, 9, 0); inner.add(lamp);
    const cab = rb(7.6, 6.2, 5, .5, silver); cab.position.set(0, 5.1, -11.6); inner.add(cab);
    box(6.6, 2.4, .1, glassM, 0, 6.4, -14.1, inner);
    box(8.2, 1.2, 22, dark, 0, 1.6, -3.5, inner);
    const wheelM = M('#151515', { roughness: .8 }), hubM = M('#9aa3ae', { metalness: .8, roughness: .3 });
    for (const z of [-11.5, -1, 4.5]) for (const sx of [-1, 1]) {
      const w = cyl(1.4, 1.4, .9, wheelM, sx * 3.7, 1.4, z, inner, 20); w.rotation.z = Math.PI / 2;
      const hc = cyl(.6, .6, .95, hubM, sx * 3.72, 1.4, z, inner, 12); hc.rotation.z = Math.PI / 2;
    }
    const redM = new THREE.MeshStandardMaterial({ color: '#550000', emissive: '#ff1e1e', emissiveIntensity: 1.5 });
    for (const sx of [-1, 1]) box(1.2, .5, .6, redM, sx * 2.6, 10.8, 6.6, inner);
    const doors = [];
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(sx * 3.95, 6.25, 7.05); inner.add(hinge);
      const d = rb(3.9, 8.1, .25, .08, silver); d.position.set(-sx * 1.95, 0, 0); hinge.add(d);
      box(.18, 6.5, .1, M('#9aa3ae', { metalness: .4, roughness: .2 }), -sx * 3.5, 0, .16, hinge);
      doors.push([hinge, sx]);
    }
    const L = new THREE.PointLight('#ff2a2a', 8, 18, 1.5); L.position.set(0, 11.5, 7); inner.add(L);
    return { obj: g, update(t, an = []) {
      let u = o.closed ? 1 : 0;
      for (const a of an) if (a.n === 'close' && t >= a.t0) u = clamp01((t - a.t0) / (a.dur || 1.2));
      const e = u * u * (3 - 2 * u);
      for (const [h, sx] of doors) h.rotation.y = sx * (1 - e) * 1.9;
      const fl = Math.max(0, Math.sin(t * 9));
      L.intensity = 8 + 6 * fl; redM.emissiveIntensity = 1 + fl * 1.5;
    } };
  },

  earline(o = {}) {
    const g = new THREE.Group(); g.matrixAutoUpdate = false;
    const a = o.ang ?? .75, R = .635;
    const lineM = M('#141414', { roughness: .6 });
    const glowM = new THREE.MeshBasicMaterial({ color: '#5ff3ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const ln = box(.03, .5, .03, lineM, Math.sin(a) * R, .55, Math.cos(a) * R, g); ln.rotation.y = a;
    const gl = mesh(new THREE.BoxGeometry(.05, .56, .05), glowM, false, false); gl.position.copy(ln.position); gl.rotation.y = a; g.add(gl);
    const spark = new THREE.PointLight('#5ff3ff', 0, 1.4, 2); spark.position.set(Math.sin(a) * (R + .25), .55, Math.cos(a) * (R + .25)); g.add(spark);
    return { obj: g, update(t, an, sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      A.c.root.updateMatrixWorld(true); g.matrix.copy(A.c.neck.matrixWorld); g.matrixWorldNeedsUpdate = true;
      let gU = 0; for (const x of an || []) if (x.n === 'glint' && t >= x.t0) gU = Math.max(gU, 1 - Math.abs((t - x.t0) / (x.dur || 1) - .5) * 2);
      glowM.opacity = .9 * gU; spark.intensity = 1.2 * gU;
      g.visible = A.c.root.visible;
    } };
  },

  // snug orange cat-ear hood that turns with the head (follow: cast name)
  hood(o = {}) {
    const g = new THREE.Group(); g.matrixAutoUpdate = false; const h = new THREE.Group(); h.position.y = .6; g.add(h);
    const col = M(o.color || '#ff4b12', { roughness: .85 }), ins = M(o.inner || '#ffb1a0', { roughness: .9 });
    box(1.5, 1.5, .22, col, 0, .02, -.7, h);
    for (const sx of [-1, 1]) box(.2, 1.5, 1.3, col, sx * .74, .02, -.02, h);
    box(1.68, .24, 1.42, col, 0, .76, -.02, h);
    box(1.68, .2, .2, col, 0, .62, .62, h);
    for (const sx of [-1, 1]) {
      const e = mesh(new THREE.ConeGeometry(.42, .7, 4), col); e.rotation.set(0, Math.PI / 4, -sx * .18); e.scale.z = .55; e.position.set(sx * .52, 1.18, -.08); h.add(e);
      const e2 = mesh(new THREE.ConeGeometry(.22, .4, 4), ins); e2.rotation.set(0, Math.PI / 4, -sx * .18); e2.scale.z = .4; e2.position.set(sx * .52, 1.1, .06); h.add(e2);
    }
    return { obj: g, update(t, an, sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      A.c.root.updateMatrixWorld(true); g.matrix.copy(A.c.neck.matrixWorld); g.matrixWorldNeedsUpdate = true;
      g.visible = A.c.root.visible;
    } };
  },

  redwash(o = {}) {
    const g = new THREE.Group(); const Ls = [];
    for (const [x, z] of [[0, 0], [-14, 10], [14, 10], [0, 18], [-14, -8], [14, -8]]) { const L = new THREE.PointLight('#ff1a1a', 0, 40, 1.2); L.position.set(x, 12, z); g.add(L); Ls.push(L); }
    return { obj: g, update(t, an = []) {
      let k = o.on ? 1 : 0;
      for (const a of an) if (a.n === 'on' && t >= a.t0) k = clamp01((t - a.t0) / .25);
      const p = .8 + .2 * Math.sin(t * 8);
      for (const L of Ls) L.intensity = (o.power ?? 70) * k * p;
    } };
  },
});
