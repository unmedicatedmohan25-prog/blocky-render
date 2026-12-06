// Ep 31 "काला पैरासाइट" props. Look ref: craftee "The Weakest Parasite" (DfPHKiGgXlu): every person has a glossy
// Venom-like symbiote (big oval head, big white teardrop eyes, very wide toothy grin, clawed hands) — green, hot pink,
// purple; narrator's black one is a small head out of his shoulder; a huge blue/green spiky monster with rainbow
// tentacles swallows people; black goo (black + thin white outline) spreads over it, everyone pops out, it shrinks.
//
// symbiote   : standing goo parasite. o.color (#2fbf4a), o.size (1 = ~7.6 tall), o.follow (cast name) + o.off [x,y,z] in the
//              actor's local frame (default [0,0,-1.3] = right behind). o.part 'head' = only a head + neck tendril (shoulder
//              buddy; off like [.9,4.0,-.3], size ~.45). anims: emerge (grows out of the host), lunge (leans + claws forward),
//              retract (back in), gone (shrinks away), grin (head swells + bounces, for the last beat)
// goomonster : the huge rainbow monster (o.size 1 = ~18 tall). Blue spiky torso, green legs, Venom face, 9 rainbow tentacles.
//              anims: walk (stomp bob while active), grab (its +x arm reaches down/forward), fear (face turns scared),
//              black (black goo spreads from the grabbing claw over everything over dur, white outlines), writhe (shakes while
//              active), shrink (scales to nothing over dur)
// kaalachand : black moon with a red-purple glowing rim (o.r, default 9). Place far back in the sky.
// lapata     : wall board of "लापता" posters (o.n 6, o.w 7). o.papa: index of the papa poster (mooch), o.names
// calendar   : big wall calendar, 31 circled red (o.w 4). o.title (month)
// smashcar   : small white hatchback that rips in two (front faces +x). anim rip
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _o = new THREE.Vector3();
const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .12, ...o });
const prog = (an, n, t) => { let k = 0, hit = false; for (const a of an) if (a.n === n) { hit = true; if (t >= a.t0) k = io(clamp01((t - a.t0) / (a.dur || .6))); } return hit ? k : null; };
const active = (an, n, t) => an.some(a => a.n === n && t >= a.t0 && t <= a.t0 + (a.dur || .6));

function followOff(o, sh, g) {
  const A = o.follow && sh?.actors?.[o.follow]; if (!A) return false;
  A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q);
  const s = A.c.root.scale?.x || 1; _o.set(...(o.off || [0, 0, -1.3])).multiplyScalar(s).applyQuaternion(_q);
  g.position.copy(_v).add(_o); g.quaternion.copy(_q); return true;
}

// ---- Venom face painted on an equirect texture for a sphere (front = u .25). mode: grin | scared
function faceTex(base, mode = 'grin', dark = false) {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    c.globalAlpha = dark ? .1 : .16; c.strokeStyle = '#ffffff'; c.lineWidth = 6;           // glossy streaks like the ref
    for (let i = 0; i < 18; i++) { const x = (i * 97) % w; c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 40, h * .3, x - 30, h * .6, x + 20, h); c.stroke(); }
    c.globalAlpha = 1;
    const cx = w * .25, ey = h * .40;
    const eye = (s) => {
      c.save(); c.translate(cx + s * w * .05, ey); c.scale(s, 1);
      c.beginPath();
      if (mode === 'scared') { c.ellipse(w * .01, 0, w * .028, h * .08, 0, 0, 7); }
      else { c.moveTo(-w * .008, h * .065); c.bezierCurveTo(-w * .03, -h * .02, w * .015, -h * .13, w * .07, -h * .11); c.bezierCurveTo(w * .075, -h * .02, w * .035, h * .06, -w * .008, h * .065); }
      c.closePath(); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 6; c.strokeStyle = dark ? '#9aa4b4' : '#111'; c.stroke();
      if (mode === 'scared') { c.beginPath(); c.arc(w * .01, h * .015, w * .008, 0, 7); c.fillStyle = '#111'; c.fill(); }
      c.restore();
    };
    eye(-1); eye(1);
    const my = h * .6, mw = w * .1;
    c.beginPath();
    if (mode === 'scared') c.ellipse(cx, my + h * .02, mw * .42, h * .07, 0, 0, 7);
    else { c.moveTo(cx - mw, my - h * .08); c.quadraticCurveTo(cx, my + h * .02, cx + mw, my - h * .08); c.quadraticCurveTo(cx, my + h * .22, cx - mw, my - h * .08); }
    c.closePath(); c.fillStyle = '#3a0712'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#ffffff';
    const N = mode === 'scared' ? 8 : 15;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = cx - mw + u * 2 * mw, tw = 2 * mw / N * .95, b = 1 - Math.pow(2 * u - 1, 2);
      const yTop = mode === 'scared' ? my - h * .05 : my - h * .08 + b * h * .05;
      const yBot = mode === 'scared' ? my + h * .09 : my - h * .08 + b * h * .15;
      c.beginPath(); c.moveTo(x - tw / 2, yTop - 6); c.lineTo(x + tw / 2, yTop - 6); c.lineTo(x, yTop + h * .055); c.fill();
      c.beginPath(); c.moveTo(x - tw / 2, yBot + 6); c.lineTo(x + tw / 2, yBot + 6); c.lineTo(x, yBot - h * .055); c.fill();
    }
    if (mode !== 'scared') { c.fillStyle = '#e0405a'; c.beginPath(); c.ellipse(cx + mw * .25, my + h * .05, mw * .22, h * .03, .3, 0, 7); c.fill(); }
    c.restore();
  });
}

function vHead(R, col, parent, dark) {
  const mat = gloss('#ffffff', { map: faceTex(col, 'grin', dark) });
  const h = mesh(new THREE.SphereGeometry(R, 40, 28), mat); h.scale.set(1.05, 1.3, 1.0); parent.add(h);
  h.userData.faces = { grin: mat.map, col, dark };
  return h;
}

function claw(mat, s, parent) {
  const g = new THREE.Group(); parent.add(g);
  sph(.32 * s, mat, 0, 0, 0, g, 14).scale.set(1, .8, .7);
  for (let i = 0; i < 4; i++) { const f = mesh(new THREE.ConeGeometry(.09 * s, .75 * s, 8), mat); f.position.set((i - 1.5) * .15 * s, -.45 * s, .12 * s); f.rotation.x = Math.PI + .35; g.add(f); }
  return g;
}

function limb(len, rTop, rBot, mat, parent) {
  const piv = new THREE.Group(); parent.add(piv);
  const m = mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), mat); m.position.y = -len / 2; piv.add(m);
  return piv;
}

Object.assign(PROPS, {
  symbiote(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const S = o.size ?? 1, col = o.color || '#2fbf4a', mat = gloss(col);
    const dark = new THREE.Color(col).getHSL({}).l < .12;
    const body = new THREE.Group(); inner.add(body);
    let head; const arms = [];
    if (o.part === 'head') {
      const n = mesh(new THREE.CylinderGeometry(.35 * S, .7 * S, 2.2 * S, 14), mat); n.position.y = 1.1 * S; n.rotation.z = -.25; body.add(n);
      head = vHead(1.15 * S, col, body, dark); head.position.set(.25 * S, 2.6 * S, .1 * S);
      for (let i = 0; i < 5; i++) { const d = mesh(new THREE.SphereGeometry(.22 * S, 10, 8), mat); d.position.set(Math.cos(i * 1.3) * .7 * S, .2 * S + i * .1 * S, Math.sin(i * 1.3) * .5 * S); body.add(d); }
    } else {
      const torso = mesh(new THREE.SphereGeometry(1, 24, 18), mat); torso.scale.set(1.15 * S, 1.6 * S, .75 * S); torso.position.y = 3.9 * S; body.add(torso);
      const hips = mesh(new THREE.SphereGeometry(1, 20, 14), mat); hips.scale.set(.85 * S, .7 * S, .6 * S); hips.position.y = 2.45 * S; body.add(hips);
      for (const s of [-1, 1]) { const l = limb(2.5 * S, .36 * S, .22 * S, mat, body); l.position.set(s * .45 * S, 2.3 * S, 0); l.rotation.z = s * .06;
        const f = rb(.55 * S, .25 * S, .9 * S, .1 * S, mat); f.position.set(0, -2.5 * S, .2 * S); l.add(f); }
      cyl(.35 * S, .5 * S, .8 * S, mat, 0, 5.5 * S, 0, body, 14);
      head = vHead(1.0 * S, col, body, dark); head.position.set(0, 6.4 * S, .15 * S);
      for (const s of [-1, 1]) {
        sph(.5 * S, mat, s * 1.15 * S, 4.9 * S, 0, body, 14);
        const up = limb(1.7 * S, .3 * S, .24 * S, mat, body); up.position.set(s * 1.25 * S, 4.95 * S, 0); up.rotation.set(-.5, 0, s * .5);
        const lo = limb(1.6 * S, .24 * S, .2 * S, mat, up); lo.position.y = -1.7 * S; lo.rotation.x = -.7;
        const cl = claw(mat, S, lo); cl.position.y = -1.7 * S; arms.push({ up, lo, s });
      }
    }
    return { obj: g, update(t, an = [], sh) {
      followOff(o, sh, g);
      const em = prog(an, 'emerge', t), rt = prog(an, 'retract', t), gn = prog(an, 'gone', t), lu = prog(an, 'lunge', t) || 0, gr = prog(an, 'grin', t) || 0;
      let sc = 1; if (em !== null) sc = em; if (rt) sc *= 1 - rt; if (gn) sc *= 1 - gn;
      inner.scale.setScalar(Math.max(.001, sc)); inner.visible = sc > .01;
      body.rotation.x = lu * .45 + Math.sin(t * 2.2) * .03; body.position.z = lu * .8 * S;
      head.rotation.set(-lu * .3 + Math.sin(t * 1.7) * .06, Math.sin(t * .9) * .15, Math.sin(t * 1.3) * .05);
      const gs = 1 + gr * .15 + Math.sin(t * 9) * .04 * gr; head.scale.set(1.05 * gs, 1.3 * gs, 1.0 * gs);
      for (const a of arms) { a.up.rotation.x = -.5 - lu * 1.0 + Math.sin(t * 1.9 + a.s) * .1; a.lo.rotation.x = -.7 + lu * .4; }
    } };
  },

  goomonster(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const S = o.size ?? 1;
    const blue = () => gloss('#2b63d9'), dblue = () => gloss('#1c3f9a'), green = () => gloss('#3aa04a'), dgreen = () => gloss('#22702e');
    const parts = []; const add = (m) => { parts.push(m); return m; };
    const body = new THREE.Group(); inner.add(body);
    const legs = [];
    for (const s of [-1, 1]) {
      const th = limb(4.2 * S, .95 * S, .7 * S, green(), body); th.position.set(s * 1.3 * S, 7.8 * S, 0); add(th.children[0]);
      const sh = limb(3.6 * S, .7 * S, .55 * S, dgreen(), th); sh.position.y = -4.2 * S; add(sh.children[0]);
      const ft = rb(1.4 * S, .6 * S, 2.0 * S, .2 * S, green()); ft.position.set(0, -3.6 * S + .3 * S, .45 * S); sh.add(ft); add(ft);
      for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.ConeGeometry(.22 * S, 1.0 * S, 6), dgreen()); sp.position.set(s * .7 * S, -1 * S - i * 1.1 * S, 0); sp.rotation.z = -s * 1.2; th.add(sp); add(sp); }
      legs.push(th);
    }
    const chest = mesh(new THREE.SphereGeometry(1, 28, 20), blue()); chest.scale.set(3.1 * S, 2.6 * S, 1.9 * S); chest.position.y = 11.6 * S; body.add(chest); add(chest);
    const abs = mesh(new THREE.SphereGeometry(1, 24, 18), gloss('#3a8f9a')); abs.scale.set(1.9 * S, 1.9 * S, 1.4 * S); abs.position.y = 9.0 * S; body.add(abs); add(abs);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const p = rb(.8 * S, .55 * S, .3 * S, .15 * S, gloss('#4aa8b0')); p.position.set(s * .45 * S, 8.4 * S + i * .7 * S, 1.3 * S); body.add(p); add(p); }
    for (const s of [-1, 1]) { const pec = rb(2.2 * S, 1.6 * S, .6 * S, .4 * S, dblue()); pec.position.set(s * 1.25 * S, 12.0 * S, 1.6 * S); body.add(pec); add(pec); }
    for (let i = 0; i < 10; i++) { const a = (i / 9 - .5) * 2.6; const sp = mesh(new THREE.ConeGeometry(.3 * S, 1.6 * S, 6), dblue()); sp.position.set(Math.sin(a) * 3.0 * S, 13.4 * S + Math.cos(a) * .6 * S, -.6 * S); sp.rotation.z = -a * .6; body.add(sp); add(sp); }
    const arms = [];
    for (const s of [-1, 1]) {
      const up = limb(3.6 * S, .9 * S, .7 * S, blue(), body); up.position.set(s * 3.4 * S, 13.0 * S, 0); up.rotation.z = s * .35; add(up.children[0]);
      add(sph(1.0 * S, dblue(), 0, 0, 0, up, 16));
      const lo = limb(3.4 * S, .75 * S, .6 * S, dblue(), up); lo.position.y = -3.6 * S; lo.rotation.x = -.5; add(lo.children[0]);
      for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.ConeGeometry(.2 * S, .9 * S, 6), blue()); sp.position.set(s * .6 * S, -.8 * S - i * .9 * S, -.2 * S); sp.rotation.z = -s * 1.3; lo.add(sp); add(sp); }
      const cl = claw(blue(), 2.4 * S, lo); cl.position.y = -3.5 * S; cl.traverse(m => m.isMesh && add(m));
      arms.push({ up, lo, s, cl });
    }
    add(cyl(1.1 * S, 1.4 * S, 1.4 * S, dblue(), 0, 14.4 * S, 0, body, 16));
    const head = vHead(2.4 * S, '#2350c0', body, false); head.position.set(0, 16.6 * S, .4 * S);
    for (let i = 0; i < 5; i++) { const hs = mesh(new THREE.ConeGeometry(.22 * S, 1.3 * S, 6), dblue()); hs.position.set((i - 2) * .75 * S, 19.0 * S, -.4 * S); hs.rotation.z = (i - 2) * -.25; body.add(hs); add(hs); }
    const tents = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 8 - .5) * 2.4; const root = new THREE.Group(); root.position.set(Math.sin(a) * 1.6 * S, 12.6 * S, -1.4 * S); root.rotation.set(-.5, 0, -a * .85); body.add(root);
      let par = root; const segs = [];
      for (let i = 0; i < 9; i++) {
        const c = new THREE.Color().setHSL(k / 9, .85, .5 + i * .025), hx = '#' + c.getHexString();
        const seg = new THREE.Group(); seg.position.y = i ? 1.25 * S : 0; par.add(seg);
        const r0 = .6 * S * (1 - i / 11), r1 = .6 * S * (1 - (i + 1) / 11);
        const cm = mesh(new THREE.CylinderGeometry(r1, r0, 1.3 * S, 10), gloss(hx, { emissive: hx, emissiveIntensity: .35 })); cm.position.y = .65 * S; seg.add(cm); add(cm);
        segs.push(seg); par = seg;
      }
      tents.push({ segs, ph: k * .9 });
    }
    // black-goo bookkeeping: order every part (and the head) by distance from the grabbing claw
    inner.updateMatrixWorld(true); const src = new THREE.Vector3(); arms[1].cl.getWorldPosition(src);
    const rec = [...parts, head].map(m => { const p = new THREE.Vector3(); m.getWorldPosition(p);
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 35), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); if (m !== head) m.add(ed);
      return { m, d: p.distanceTo(src), c0: m.material.color.clone(), e0: m.material.emissiveIntensity || 0, ed }; });
    const dMax = Math.max(...rec.map(r => r.d)); const hRec = rec.find(r => r.m === head);
    const F = { grin: head.userData.faces.grin, scared: faceTex('#2350c0', 'scared'), bgrin: faceTex('#0a0a0c', 'grin', true), bscared: faceTex('#0a0a0c', 'scared', true) };
    const BLACK = new THREE.Color('#08080a');
    return { obj: g, update(t, an = []) {
      const walking = active(an, 'walk', t), ph = t * 4.2;
      legs[0].rotation.x = walking ? Math.sin(ph) * .35 : 0; legs[1].rotation.x = walking ? -Math.sin(ph) * .35 : 0;
      body.position.y = walking ? Math.abs(Math.sin(ph)) * .4 * S : Math.sin(t * 1.5) * .12 * S;
      const gb = prog(an, 'grab', t) || 0, fe = prog(an, 'fear', t) || 0, k = prog(an, 'black', t) ?? 0, sk = prog(an, 'shrink', t) || 0;
      for (const A of arms) { const grab = A.s > 0 ? gb : 0;
        A.up.rotation.x = -.25 - grab * .75 + Math.sin(t * 1.4 + A.s) * .08; A.up.rotation.z = A.s * (.35 - grab * .1); A.lo.rotation.x = -.5 - grab * .3; }
      for (const T of tents) T.segs.forEach((s, i) => { s.rotation.x = (i ? -.17 : 0) + Math.sin(t * 2.1 + T.ph + i * .6) * .22; s.rotation.z = Math.cos(t * 1.7 + T.ph + i * .5) * .2; });
      let shake = 0; if (active(an, 'writhe', t)) shake = Math.sin(t * 40) * .25 * S; if (active(an, 'black', t)) shake += Math.sin(t * 33) * .12 * S;
      body.position.x = shake; body.rotation.z = shake * .02;
      head.rotation.y = Math.sin(t * .8) * .15 + (fe ? Math.sin(t * 20) * .05 : 0);
      for (const r of rec) { if (r.m === head) continue;
        const u = clamp01((k * 1.15 - r.d / dMax) / .15);
        r.m.material.color.copy(r.c0).lerp(BLACK, u); r.m.material.emissiveIntensity = r.e0 * (1 - u); r.ed.material.opacity = u * .9; }
      const hu = clamp01((k * 1.15 - hRec.d / dMax) / .15);
      head.material.map = hu > .5 ? (fe > .5 ? F.bscared : F.bgrin) : (fe > .5 ? F.scared : F.grin);
      const s = Math.max(.001, 1 - sk); inner.scale.setScalar(s); inner.visible = s > .01;
    } };
  },

  kaalachand(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 9;
    const glowT = canvasTex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, w * .28, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,60,90,0.95)'); gr.addColorStop(.25, 'rgba(190,40,200,0.55)'); gr.addColorStop(1, 'rgba(120,20,160,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.3, R * 3.3), new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, fog: false })); glow.position.z = -.5; g.add(glow);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ color: '#050307', fog: false })); g.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(R, R * 1.04, 64), new THREE.MeshBasicMaterial({ color: '#ff4d6d', fog: false, transparent: true })); ring.position.z = .05; g.add(ring);
    const W = new THREE.Color('#f4f1d0'), B = new THREE.Color('#050307');
    glow.material.transparent = true;
    return { obj: g, update(t, an = []) {   // anim dark: starts as a normal pale moon, turns black with the red rim
      const k = prog(an, 'dark', t); const u = k === null ? 1 : k;
      disc.material.color.copy(W).lerp(B, u); ring.material.opacity = u; glow.material.opacity = u;
    } };
  },

  lapata(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 7, n = o.n ?? 6, cols = Math.min(3, n), rows = Math.ceil(n / cols), H = W / cols * 1.35 * rows;
    const names = o.names || ['रमेश', 'सुनीता', 'पापा', 'गुड्डू', 'मीना', 'शर्मा जी'];
    const hairs = ['#2a1a0e', '#111', '#3a2414', '#5a3a1e', '#111', '#888'];
    const p = textPlane(W, H, (c, w, h) => {
      c.fillStyle = '#7d6a55'; c.fillRect(0, 0, w, h);
      const pw = w / cols, ph = h / rows;
      for (let i = 0; i < n; i++) {
        const x = (i % cols) * pw + pw * .06, y = Math.floor(i / cols) * ph + ph * .05, ww = pw * .88, hh = ph * .9;
        c.save(); c.translate(x + ww / 2, y + hh / 2); c.rotate(((i * 37) % 7 - 3) * .012); c.translate(-ww / 2, -hh / 2);
        c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, ww, hh);
        c.fillStyle = '#d0151f'; c.fillRect(0, 0, ww, hh * .18);
        c.save(); fitText(c, ['लापता'], ww, hh * .18, { color: '#fff', maxSize: 90 }); c.restore();
        const fx = ww * .25, fy = hh * .24, fw = ww * .5, fh = hh * .46;
        c.fillStyle = '#f0c08a'; c.fillRect(fx, fy, fw, fh); c.fillStyle = hairs[i % hairs.length]; c.fillRect(fx, fy, fw, fh * .22);
        c.fillStyle = '#111'; c.fillRect(fx + fw * .25, fy + fh * .45, fw * .1, fh * .14); c.fillRect(fx + fw * .65, fy + fh * .45, fw * .1, fh * .14);
        if (i === (o.papa ?? 2)) c.fillRect(fx + fw * .28, fy + fh * .68, fw * .44, fh * .08);
        c.fillRect(fx + fw * .38, fy + fh * .82, fw * .24, fh * .04);
        c.save(); c.translate(0, hh * .74); fitText(c, [names[i % names.length]], ww, hh * .14, { color: '#111', maxSize: 60 }); c.restore();
        c.restore();
      }
    }, { px: 420 });
    box(W + .3, H + .3, .15, M('#3a2c20'), 0, 0, -.1, g); p.position.z = .01; g.add(p);
    return { obj: g };
  },

  calendar(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4, H = W * 1.25;
    const p = textPlane(W, H, (c, w, h) => {
      c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0392b'; c.fillRect(0, 0, w, h * .16);
      c.save(); fitText(c, [o.title || 'अक्टूबर'], w, h * .16, { color: '#fff', maxSize: 90 }); c.restore();
      const x0 = w * .04, y0 = h * .2, cw = w * .92 / 7, chh = h * .76 / 5;
      for (let d = 1; d <= 31; d++) { const i = d - 1 + 2, x = x0 + (i % 7) * cw, y = y0 + Math.floor(i / 7) * chh;
        c.strokeStyle = '#ccc'; c.lineWidth = 2; c.strokeRect(x, y, cw, chh);
        c.fillStyle = '#222'; c.font = `bold ${Math.round(chh * .45)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d, x + cw / 2, y + chh / 2);
        if (d === 31) { c.strokeStyle = '#e1101f'; c.lineWidth = 9; c.beginPath(); c.ellipse(x + cw / 2, y + chh / 2, cw * .48, chh * .44, 0, 0, 7); c.stroke(); }
      }
    }, { px: 400 });
    box(W + .2, H + .2, .1, M('#222'), 0, 0, -.06, g); g.add(p);
    return { obj: g };
  },

  smashcar(o = {}) {
    const g = new THREE.Group(); const halves = [];
    const body = M(o.color || '#f2f2f2', { roughness: .35, metalness: .2 }), glass = M('#2a3d55', { roughness: .1 }), tyre = M('#151515');
    const head = M('#fff6c0', { emissive: '#fff2a0', emissiveIntensity: .8 }), tail = M('#d81b25');
    for (const s of [-1, 1]) {
      const h = new THREE.Group(); g.add(h); halves.push(h);
      const x0 = s * 1.15;
      box(2.3, 1.1, 2.2, body, x0, .95, 0, h); box(1.6, .9, 2.0, body, x0 - s * .2, 1.95, 0, h);
      box(1.5, .7, 2.04, glass, x0 - s * .2, 2.0, 0, h);
      for (const z of [-1.05, 1.05]) { const w = cyl(.45, .45, .3, tyre, x0 + s * .4, .45, z, h, 14); w.rotation.x = Math.PI / 2; }
      for (const z of [.7, -.7]) box(.12, .3, .5, s > 0 ? head : tail, s * 2.32, 1.15, z, h);
      box(.06, 1.9, 2.24, M('#555'), s * .03, 1.4, 0, h);
    }
    return { obj: g, update(t, an = []) { const k = prog(an, 'rip', t) || 0; halves.forEach((h, i) => { const s = i ? 1 : -1; h.position.x = s * k * 2.2; h.position.y = k * .6; h.rotation.z = -s * k * .5; }); } };
  },
});
