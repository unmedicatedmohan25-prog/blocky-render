// Ep 41 "स्कूल का गेट" set + props. (Source reel craftee "NEVER LEAVE SCHOOL AGAIN" could not be viewed: original design.)
// SET schoolgate : boundary wall along x at z=0 (h 4.2, cream + maroon cap) with a 10-wide gate gap |x|<5 between two
//                  pillars (h 8.6) carrying an arch board "सरकारी विद्यालय". INSIDE = z<0: dusty playground, swing set
//                  (prop 'jhula41' placed by gen), 2-storey yellow school building (storey 7.0, adult 5.3) at z -34,
//                  flag pole. OUTSIDE = z>0: road z 2..13, footpath, mohalla houses at z≈32 facing -z, trees.
//                  Spots: gate [0,0,0], inside [0,0,-6], outside [0,0,6], ground [-8,0,-14], road [0,0,8].
// gate41   : the two iron gate leaves hinged at x=±5 (put at [0,0,0]). o.open (0..1 start), anims open / shut (dur).
// jhula41  : swing set (frame h 8, two seats). o.rider = cast name on seat 1 (sits, swings with it). anims go (start
//            swinging, p.amp deg default 32, p.period s default 2.2), stop.
// tala41   : chain + brass padlock on the closed gate centre (put at [0,0,0]). anims lock (pops in, dur .25).
// chabi41  : brass key ring. anims throw: flies from the prop position by p.by [dx,dy,dz] with an arc p.h (dur).
// tond41   : round belly that rides a cast member's torso (follow: cast name; o.color shirt colour, o.size).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const DEVA = "'BS Deva', 'BS Black'";

const dustTex = canvasTex(128, 128, (g, w, h) => { const r = rng(8); g.fillStyle = '#e0b878'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = r() < .5 ? '#d4a866' : '#ebc88e'; g.fillRect(r() * w, r() * h, 3, 3); } }, { repeat: 1 });
dustTex.repeat.set(30, 16);
const grassTex = canvasTex(128, 128, (g, w, h) => { const r = rng(5); g.fillStyle = '#5fae3f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = r() < .5 ? '#6fbe4a' : '#4f9a35'; g.fillRect(r() * w, r() * h, 3, 3); } }, { repeat: 1 });
grassTex.repeat.set(80, 30);

function tree(g, x, z, s = 1) { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); cyl(.4, .55, 3.4, M('#6b4425'), 0, 1.7, 0, t, 8); for (let i = 0; i < 5; i++) sph(1.6 + (i % 2) * .4, M(i % 2 ? '#3f9e3a' : '#4fb544', { flatShading: true }), (i % 3 - 1) * 1.2, 4.4 + (i >> 1) * .9, ((i * 7) % 3 - 1) * .8, t, 7); return t; }

function house(g, x, z, face, w, floors, col, r) {
  const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = face; g.add(h);
  const H = floors * 7.0, wall = M(col, { roughness: .9 }), trim = M('#f4f1e8', { roughness: .8 });
  box(w, H, 8, wall, 0, H / 2, 0, h); box(w + .4, .5, 8.4, trim, 0, H + .25, 0, h); box(w + .4, 1.0, .4, trim, 0, H + .9, 3.9, h);
  const winM = M('#2f4a66', { roughness: .3, metalness: .2 }), frame = M('#f4f1e8');
  for (let f = 0; f < floors; f++) for (let k = 0; k < Math.max(1, Math.floor(w / 5)); k++) {
    const wx = -w / 2 + 2.5 + k * 5; if (f === 0 && k === 0) continue;
    box(2.2, 2.6, .2, frame, wx, f * 7 + 3.8, 4.02, h); box(1.8, 2.2, .22, winM, wx, f * 7 + 3.8, 4.05, h);
  }
  box(2.8, 6.6, .25, M(r() < .5 ? '#7a3b1e' : '#2a5a8a'), -w / 2 + 2.5, 3.3, 4.05, h);
  if (floors > 1) { box(w * .6, .3, 1.6, trim, w * .1, 7.0, 4.8, h); box(w * .6, 1.0, .15, M('#2b2d31'), w * .1, 7.6, 5.55, h); }
  return h;
}

SETS.schoolgate = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(opts.seed || 41);
  const cream = M('#f6ecd0', { roughness: .9 }), maroon = M('#9a2a2a', { roughness: .8 }), yel = M('#f2c14e', { roughness: .85 });
  // ground: grass everywhere, dusty playground inside, asphalt road outside
  box(420, 1, 300, M('#ffffff', { map: grassTex, roughness: 1 }), 0, -.5, 0, g);
  box(80, .06, 46, M('#ffffff', { map: dustTex, roughness: 1 }), 0, .03, -23, g);
  box(420, .07, 11, M('#4a4d55', { roughness: .95 }), 0, .035, 7.5, g);
  for (let x = -200; x < 200; x += 6) box(2.6, .02, .25, M('#f4f4f4'), x, .08, 7.5, g);
  box(420, .3, 2.2, M('#b9bcc4', { roughness: .9 }), 0, .15, 14.2, g); box(420, .3, 1.6, M('#b9bcc4', { roughness: .9 }), 0, .15, 1.0, g);
  // boundary wall with the gate gap |x|<5
  const WH = 4.2;
  for (const s of [-1, 1]) {
    const x0 = s * 5.6, x1 = s * 40, len = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
    box(len, WH, .8, cream, cx, WH / 2, 0, g); box(len + .2, .4, 1.1, maroon, cx, WH + .2, 0, g); box(len, .7, .85, maroon, cx, .35, 0, g);
    box(.8, WH, 40, cream, x1, WH / 2, -20, g); box(1.1, .4, 40.2, maroon, x1, WH + .2, -20, g);
    for (let x = x0 + s * 6; Math.abs(x) < 39; x += s * 6) box(1.1, WH + .9, 1.1, cream, x, (WH + .9) / 2, 0, g);
  }
  box(80, WH, .8, cream, 0, WH / 2, -40, g);
  // slogan painted on the outer wall (right)
  const slog = textPlane(14, 2.2, (c, w, h) => { c.fillStyle = '#f6ecd0'; c.fillRect(0, 0, w, h); fitText(c, ['पढ़ेगा इंडिया, तभी तो बढ़ेगा इंडिया'], w, h, { color: '#1f5fb0', font: DEVA, maxSize: 90 }); }, { px: 300 });
  slog.position.set(16, 2.4, .42); g.add(slog);
  const slog2 = textPlane(12, 2.2, (c, w, h) => { c.fillStyle = '#f6ecd0'; c.fillRect(0, 0, w, h); fitText(c, ['स्कूल चलें हम'], w, h, { color: '#1f8a3a', font: DEVA, maxSize: 100 }); }, { px: 300 });
  slog2.position.set(-17, 2.4, .42); g.add(slog2);
  // gate pillars + arch board
  for (const s of [-1, 1]) { box(1.5, 8.6, 1.5, cream, s * 5.6, 4.3, 0, g); box(1.9, .5, 1.9, maroon, s * 5.6, 8.85, 0, g); box(1.9, .6, 1.9, maroon, s * 5.6, .3, 0, g); sph(.55, maroon, s * 5.6, 9.5, 0, g, 10); }
  const sign = textPlane(11.6, 2.4, (c, w, h) => {
    c.fillStyle = '#1f5fb0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd21f'; c.lineWidth = h * .07; c.strokeRect(0, 0, w, h);
    fitText(c, ['सरकारी विद्यालय'], w, h * .9, { color: '#ffffff', font: DEVA, maxSize: 120 });
  }, { px: 300 });
  sign.position.set(0, 7.6, .12); g.add(sign);
  const signB = sign.clone(); signB.rotation.y = Math.PI; signB.position.z = -.12; g.add(signB);
  box(11.8, 2.6, .2, M('#123f7a'), 0, 7.6, 0, g);
  // school building at z -34
  const B = new THREE.Group(); B.position.set(0, 0, -34); g.add(B);
  box(48, 14, 9, yel, 0, 7, 0, B); box(48.6, .6, 9.6, maroon, 0, 14.3, 0, B); box(48.2, .5, 9.2, maroon, 0, 7.0, .1, B);
  box(48.4, .9, 3.4, M('#d9d2bd'), 0, 7.2, 6, B);   // first floor balcony slab
  for (let x = -22; x <= 22; x += 4.4) { box(.6, 7, .6, cream, x, 3.5, 7.4, B); box(.25, 1.0, .25, maroon, x, 8.2, 7.6, B); }
  box(48.4, .2, .2, maroon, 0, 8.7, 7.6, B);
  const winM = M('#4f86c6', { roughness: .3, metalness: .2 }), fr = M('#9a2a2a');
  for (let f = 0; f < 2; f++) for (let k = 0; k < 9; k++) { const x = -20 + k * 5; if (f === 0 && k === 4) continue; box(2.8, 2.8, .2, fr, x, 3.8 + f * 7, 4.55, B); box(2.3, 2.3, .25, winM, x, 3.8 + f * 7, 4.58, B); }
  box(3.6, 6.2, .3, M('#6b3a1e'), 0, 3.1, 4.6, B);
  const bs = textPlane(16, 2.0, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#9a2a2a'; c.lineWidth = h * .08; c.strokeRect(0, 0, w, h); fitText(c, ['राजकीय उच्च माध्यमिक विद्यालय'], w, h, { color: '#9a2a2a', font: DEVA, maxSize: 90 }); }, { px: 300 });
  bs.position.set(0, 12.6, 4.62); B.add(bs);
  // flag pole
  const fp = new THREE.Group(); fp.position.set(16, 0, -18); g.add(fp);
  box(2.4, .5, 2.4, cream, 0, .25, 0, fp); cyl(.12, .14, 12, M('#d9d9d9', { metalness: .6, roughness: .3 }), 0, 6, 0, fp, 8);
  const fc = ['#ff9933', '#ffffff', '#138808']; for (let i = 0; i < 3; i++) box(3.2, .7, .05, M(fc[i]), 1.7, 11.4 - i * .7, 0, fp);
  const chakra = mesh(new THREE.TorusGeometry(.22, .04, 6, 16), M('#000080')); chakra.position.set(1.7, 10.7, .05); fp.add(chakra);
  // a slide on the playground (decor)
  const sl = new THREE.Group(); sl.position.set(-22, 0, -22); sl.rotation.y = .4; g.add(sl);
  const red = M('#e8352e'), blu = M('#2b7bf0');
  for (const sx of [-1, 1]) { box(.25, 5, .25, blu, sx * .9, 2.5, -2, sl); box(.25, 5, .25, blu, sx * .9, 2.5, -3.4, sl); }
  box(2, .25, 1.6, blu, 0, 5, -2.7, sl); const ramp = box(1.8, .2, 7.2, red, 0, 2.6, .9, sl); ramp.rotation.x = .72;
  for (let i = 0; i < 6; i++) box(1.8, .15, .15, blu, 0, .8 * i + .5, -3.4 - .05, sl);
  // outside: mohalla houses + trees + far hills
  const HC = ['#ff9a3a', '#ffd04a', '#58c2d8', '#ff6f91', '#9ad15a', '#f2e2c2', '#c792ea', '#f28c6a'];
  for (let i = 0; i < 12; i++) house(g, -66 + i * 12, 32 + r() * 2, Math.PI, 11, 1 + (r() < .6 ? 1 : 0), HC[i % HC.length], r);
  for (let i = 0; i < 16; i++) tree(g, -80 + i * 11 + r() * 4, 44 + r() * 8, 1.1 + r() * .5);
  for (const [x, z] of [[-30, -8], [30, -8], [-32, -30], [33, -28], [-26, -3.5], [26, -3.5]]) tree(g, x, z, 1.2);
  for (let i = 0; i < 14; i++) { const h = 30 + r() * 20; const c = mesh(new THREE.ConeGeometry(34 + r() * 14, h, 7), M(r() < .5 ? '#6f9a7a' : '#7ba886', { flatShading: true, roughness: 1 }), false, false); c.position.set(-200 + i * 32, h / 2 - 2, -150 - r() * 30); g.add(c); }
  return {
    group: g, interior: false,
    spots: { center: { pos: [0, 0, -6] }, gate: { pos: [0, 0, 0] }, inside: { pos: [0, 0, -6] }, outside: { pos: [0, 0, 6] }, ground: { pos: [-8, 0, -14] }, road: { pos: [0, 0, 8] } },
    walkZone: { x: [-20, 20], z: [-20, 10] },
  };
};

Object.assign(PROPS, {
  gate41(o = {}) {
    // sliding iron gate: two leaves meet at x=0 when shut; open = slid behind the wall (just inside it, z -.75)
    const g = new THREE.Group(); const iron = M('#1f6b4a', { metalness: .4, roughness: .45 }), tip = M('#ffd21f', { metalness: .6, roughness: .3 });
    const leaves = [];
    for (const s of [-1, 1]) {
      const L = new THREE.Group(); g.add(L);
      box(4.9, .22, .22, iron, 0, .6, 0, L); box(4.9, .22, .22, iron, 0, 3.0, 0, L); box(4.9, .22, .22, iron, 0, 5.0, 0, L);
      for (let i = 0; i <= 10; i++) { const x = -2.35 + i * .47; box(.12, 5.4, .12, iron, x, 2.9, 0, L); const c = mesh(new THREE.ConeGeometry(.14, .4, 4), tip); c.position.set(x, 5.8, 0); L.add(c); }
      const ring = mesh(new THREE.TorusGeometry(.7, .09, 6, 20), iron); ring.position.set(0, 1.8, 0); L.add(ring);
      for (const wx of [-1.6, 1.6]) { const w = cyl(.25, .25, .2, M('#2b2d31'), wx, .25, 0, L, 10); w.rotation.x = Math.PI / 2; }
      leaves.push([L, s]);
    }
    box(10.4, .12, .5, M('#6d6f73', { metalness: .5 }), 0, .06, 0, g);   // floor rail
    return { obj: g, update(t, an = []) {
      let k = o.open ?? 1;
      for (const a of an) if (t >= a.t0) { const u = io(clamp01((t - a.t0) / (a.dur || 1))); if (a.n === 'open') k = u; if (a.n === 'shut') k = 1 - u; }
      for (const [L, s] of leaves) { L.position.x = s * (2.45 + k * 5.6); L.position.z = -.75 * clamp01(k * 3); }
    } };
  },

  jhula41(o = {}) {
    const g = new THREE.Group(); const fr = M('#e8352e', { metalness: .3, roughness: .5 }), ch = M('#c9cfd8', { metalness: .7, roughness: .3 }), st = M('#ffd21f');
    const H = 8, W = 7;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = box(.3, H * 1.04, .3, fr, sx * W / 2, H / 2, sz * 1.5, g); leg.rotation.x = -sz * .19; }
    cyl(.2, .2, W + .6, fr, 0, H, 0, g, 10).rotation.z = Math.PI / 2;
    const seats = [];
    for (const sx of [-1.6, 1.6]) {
      const p = new THREE.Group(); p.position.set(sx, H, 0); g.add(p);
      for (const cx of [-.55, .55]) box(.07, 6.2, .07, ch, cx, -3.1, 0, p);
      box(1.5, .18, .8, st, 0, -6.2, 0, p); seats.push(p);
    }
    const tmp = new THREE.Vector3();
    return { obj: g, update(t, an = [], sh) {
      let amp = 0, per = 2.2;
      for (const a of an) if (t >= a.t0) { if (a.n === 'go') { amp = (a.p?.amp ?? 32) * clamp01((t - a.t0) / .6 + .4); per = a.p?.period ?? 2.2; } if (a.n === 'stop') amp = 0; }
      const th = amp * Math.PI / 180 * Math.sin(t * 2 * Math.PI / per);
      seats[0].rotation.x = th; seats[1].rotation.x = amp ? -th * .4 : 0;
      const A = o.rider && sh?.actors?.[o.rider];
      if (A) {
        g.updateMatrixWorld(true); const s = A.c.root.scale.y;
        tmp.set(0, -6.1 - 1.35 * s, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), th).add(seats[0].position); g.localToWorld(tmp);
        A.c.root.position.copy(tmp); A.c.root.rotation.x = th;
      }
    } };
  },

  tala41(o = {}) {
    const g = new THREE.Group(); const k = new THREE.Group(); k.position.set(0, 2.9, .15); g.add(k);
    const chain = M('#b8bec8', { metalness: .85, roughness: .25 }), brass = M('#d9a62a', { metalness: .8, roughness: .3 });
    for (let i = 0; i < 9; i++) { const l = mesh(new THREE.TorusGeometry(.16, .05, 6, 12), chain); l.position.set(-1.0 + i * .25, Math.sin(i / 8 * Math.PI) * -.35, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; k.add(l); }
    const body = rb(.9, .8, .4, .08, brass); body.position.set(0, -.85, .05); k.add(body);
    const sh = mesh(new THREE.TorusGeometry(.3, .08, 8, 16, Math.PI), chain); sh.position.set(0, -.45, .05); k.add(sh);
    cyl(.07, .07, .05, M('#2b2d31'), 0, -.9, .27, k, 8).rotation.x = Math.PI / 2;
    return { obj: g, update(t, an = []) {
      let s = o.locked ? 1 : 0; for (const a of an) if (a.n === 'lock' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || .25)); s = u < 1 ? u * (1.25 - .25 * u) : 1; }
      k.scale.setScalar(Math.max(.001, s)); k.visible = s > .01;
    } };
  },

  chabi41(o = {}) {
    const g = new THREE.Group(); const k = new THREE.Group(); g.add(k); const brass = M('#e0b030', { metalness: .85, roughness: .25 });
    const ring = mesh(new THREE.TorusGeometry(.32, .06, 6, 18), M('#c9cfd8', { metalness: .8, roughness: .3 })); k.add(ring);
    const kk = new THREE.Group(); kk.position.set(0, -.55, 0); k.add(kk);
    const bow = mesh(new THREE.TorusGeometry(.18, .07, 6, 14), brass); kk.add(bow); box(.1, .9, .06, brass, 0, -.6, 0, kk); box(.22, .1, .06, brass, .1, -.9, 0, kk); box(.16, .1, .06, brass, .08, -.72, 0, kk);
    k.scale.setScalar(o.size ?? 1.4);
    return { obj: g, update(t, an = []) {
      k.position.set(0, 0, 0); k.rotation.set(0, 0, 0);
      for (const a of an) if (a.n === 'throw' && t >= a.t0) {
        const u = clamp01((t - a.t0) / (a.dur || 1)); const by = a.p?.by || [0, 0, -8]; const hh = a.p?.h ?? 4;
        k.position.set(by[0] * u, by[1] * u + hh * 4 * u * (1 - u), by[2] * u); k.rotation.set(u * 9, u * 4, 0);
      }
    } };
  },

  tond41(o = {}) {
    const g = new THREE.Group(); g.matrixAutoUpdate = false;
    const b = sph(1, M(o.color || '#2a2d36', { roughness: .8 }), 0, 0, 0, g, 18); b.scale.set(.95, .85, .55 * (o.size ?? 1)); b.position.set(0, .75, .5);
    return { obj: g, update(t, an, sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      const host = A.c.upper || A.c.hips; A.c.root.updateMatrixWorld(true); g.matrix.copy(host.matrixWorld); g.matrixWorldNeedsUpdate = true;
      g.visible = A.c.root.visible;
    } };
  },
});
