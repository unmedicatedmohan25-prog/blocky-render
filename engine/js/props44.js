// Ep 44 "दोस्ती का मीटर" props (in this mohalla the dirtier the gaali, the stronger the friendship).
// dosti44   : floating friendship meter panel (pink frame, yellow label strip "दोस्ती का मीटर", horizontal fill bar + big NN%).
//             o.value start % (default 0). o.on = [castA, castB] -> floats at the midpoint above their heads (o.dy extra height);
//             otherwise sits at its own position (y = o.y ?? 0). Faces along the prop yaw (aim it at the camera).
//             The number counts smoothly to each new value. Colour: <30 red, <80 orange, <100 green, 100 gold + glow.
//             anims pop {dur} (appears elastic; hidden before), set {v, dur} (count to v), crash {v, dur} (drops to v with a
//             red flash + shake), buzz {dur} (red "no" shake, value unchanged), wobble {dur}, vanish {dur}. o.scale.
// gift44    : holdable gift box (o.color wrap, gold ribbon) — "naya phone" box (o.label text on the lid side).
// chappal44 : single holdable chappal (o.color), held up like a weapon.
// firework44: fireworks in the sky: bursts of coloured sparks at o.n spots around the prop (o.r radius, o.h height);
//             anim go {dur} (bursts staggered through dur). Steady colours, no strobe.
// partytable44: birthday table with cloth, cake and candles, balloons tied to the corners (o.cloth colour).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS, makeProp } from './props.js';
import { M, mesh, box, cyl, sph, fitText, rng } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const colFor = v => v >= 100 ? '#ffc61a' : v >= 80 ? '#22c55e' : v >= 30 ? '#ff9a1f' : '#ff2e3b';
function headPos(sh, name) {
  const A = sh?.actors?.[name]; if (!A || !A.c.head) return null; A.c.head.updateMatrixWorld(true);
  const p = new THREE.Vector3(); A.c.head.getWorldPosition(p); return p;
}
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }

Object.assign(PROPS, {
  dosti44(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const W = 4.2, H = 2.2;
    const frameM = new THREE.MeshStandardMaterial({ color: '#ff3d8b', roughness: .35, emissive: '#000000' });
    inner.add(rb(W + .3, H + .3, .4, .2, frameM));
    // screen canvas (redrawn only when the shown integer / colour changes)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 268; const cx = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const scrM = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .85, roughness: .8 });
    for (const s of [1, -1]) { const p = mesh(new THREE.PlaneGeometry(W, H), scrM, false); p.position.z = .205 * s; if (s < 0) p.rotation.y = Math.PI; inner.add(p); }
    let shown = null, flash = 0;
    const draw = (v, red) => {
      const w = cv.width, h = cv.height, col = red ? '#ff2e3b' : colFor(v);
      cx.fillStyle = red ? '#3a0b10' : '#10131c'; cx.fillRect(0, 0, w, h);
      cx.fillStyle = '#ffd21f'; cx.fillRect(0, 0, w, h * .3);
      cx.save(); fitText(cx, ['दोस्ती का मीटर'], w, h * .3, { color: '#111', maxSize: 60 }); cx.restore();
      // bar
      const bx = w * .05, by = h * .44, bw = w * .52, bh = h * .4;
      cx.fillStyle = '#2b3040'; cx.fillRect(bx, by, bw, bh);
      cx.fillStyle = col; cx.fillRect(bx, by, bw * clamp01(v / 100), bh);
      cx.strokeStyle = '#ffffff'; cx.lineWidth = 5; cx.strokeRect(bx, by, bw, bh);
      // number
      cx.save(); cx.translate(w * .58, h * .3); cx.shadowColor = col; cx.shadowBlur = 18;
      fitText(cx, [`${Math.round(v)}%`], w * .42, h * .7, { color: col, maxSize: 150 }); cx.restore();
      tx.needsUpdate = true;
    };
    // sparkle ring for 100
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.9, .09, 8, 48), new THREE.MeshStandardMaterial({ color: '#ffe36e', emissive: '#ffd21f', emissiveIntensity: 1.6 }));
    ring.visible = false; inner.add(ring);
    const S = o.scale ?? 1; const ph = o.phase ?? 1.3;
    return { obj: g, update(t, an = [], sh) {
      // value timeline
      let v = o.value ?? 0, red = false, sc = 1, shake = 0;
      let from = v;
      for (const a of [...an].sort((x, y) => x.t0 - y.t0)) {
        const u = clamp01((t - a.t0) / (a.dur || .6)); const p = a.p || {};
        if ((a.n === 'set' || a.n === 'crash') && t >= a.t0) { from = v; v = from + ((p.v ?? 0) - from) * (a.n === 'crash' ? Math.min(1, u * 3) : io(u)); if (u >= 1) v = p.v ?? 0;
          if (a.n === 'crash' && u < 1) { red = true; shake = .35 * (1 - u); }
          if (a.n === 'set' && t - a.t0 < .3) sc *= 1 + .18 * Math.sin(Math.PI * (t - a.t0) / .3); }
        if (a.n === 'buzz' && t >= a.t0 && u < 1) { red = true; shake = .3 * (1 - u); }
        if (a.n === 'wobble' && t >= a.t0 && u < 1) shake = .25 * (1 - u);
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
      }
      const key = Math.round(v) + (red ? 'r' : '');
      if (key !== shown) { draw(v, red); shown = key; }
      const gold = Math.round(v) >= 100;
      frameM.color.set(red ? '#ff2e3b' : gold ? '#ffc61a' : '#ff3d8b'); frameM.emissive.set(gold ? '#7a5a00' : '#000000');
      ring.visible = gold; if (gold) ring.rotation.z = t * .8;
      inner.position.set(shake * Math.sin(t * 47), .08 * Math.sin(t * 3.1 + ph), 0); inner.rotation.set(0, 0, shake * .4 * Math.sin(t * 39));
      g.scale.setScalar(S * sc); g.visible = sc > .01;
      if (o.on && sh) {
        const ps = o.on.map(n => headPos(sh, n)).filter(Boolean); if (!ps.length) return;
        const P = ps.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / ps.length);
        P.y = Math.max(...ps.map(q => q.y)) + (o.dy ?? 2.4);
        g.position.copy(toLocal(g, P));
      } else if (o.y != null) g.position.y += o.y;
    } };
  },

  gift44(o = {}) {
    const g = new THREE.Group(); const wrap = M(o.color || '#2b7bf0', { roughness: .4 }), rib = M('#ffd21f', { metalness: .3, roughness: .3 });
    box(1.1, .75, .75, wrap, 0, 0, 0, g); box(.16, .77, .77, rib, 0, 0, 0, g); box(1.12, .77, .16, rib, 0, 0, 0, g);
    for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(.17, .05, 6, 14), rib); l.position.set(.15 * s, .45, 0); l.rotation.y = Math.PI / 2; l.rotation.x = .5 * s; g.add(l); }
    return { obj: g, hold: { pos: [0, -.25, .55], rot: [0, 0, 0] } };
  },

  chappal44(o = {}) {
    const g = new THREE.Group(); const sole = M(o.color || '#3a6fd8', { roughness: .6 });
    box(.5, 1.25, .1, sole, 0, .45, 0, g); box(.42, .1, .22, M('#f4f4f4'), 0, .7, .12, g); g.scale.setScalar(o.s ?? 1);
    return { obj: g, hold: { pos: [0, -.1, .35], rot: [0, 0, 0] } };
  },

  firework44(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 5, R = o.r ?? 9, Hh = o.h ?? 16, r = rng(o.seed ?? 44);
    const cols = ['#ff3b6b', '#ffd21f', '#3cdcff', '#7dff5a', '#ff8a1f', '#c77dff'];
    const bursts = [];
    for (let i = 0; i < n; i++) {
      const N = 90, pos = new Float32Array(N * 3), dirs = [];
      for (let k = 0; k < N; k++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1); dirs.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pm = new THREE.PointsMaterial({ color: cols[i % cols.length], size: .55, transparent: true, depthWrite: false, opacity: 0 });
      const pts = new THREE.Points(geo, pm); pts.frustumCulled = false;
      const c = [(r() - .5) * 2 * R, Hh + (r() - .5) * 4, (r() - .5) * 4]; pts.position.set(...c); g.add(pts);
      bursts.push({ pts, pos, dirs, pm, d: i / n });
    }
    return { obj: g, update(t, an = []) {
      const a = an.find(x => x.n === 'go'); g.visible = !!a && t >= a.t0; if (!g.visible) return;
      const T = t - a.t0, D = a.dur || 3;
      for (const b of bursts) {
        const loc = ((T - b.d * D * .5) % 1.6 + 1.6) % 1.6; const live = T - b.d * D * .5 >= 0;
        const u = loc / 1.6, rad = 3.6 * io(Math.min(1, u * 1.6));
        for (let k = 0; k < b.dirs.length; k++) { const d = b.dirs[k]; b.pos[k * 3] = d[0] * rad; b.pos[k * 3 + 1] = d[1] * rad - u * u * 2; b.pos[k * 3 + 2] = d[2] * rad; }
        b.pts.geometry.attributes.position.needsUpdate = true;
        b.pm.opacity = live ? Math.max(0, 1 - Math.max(0, u - .55) / .45) : 0;
      }
    } };
  },

  partytable44(o = {}) {
    const g = new THREE.Group();
    box(4.0, .2, 2.2, M(o.cloth || '#ffffff'), 0, 2.6, 0, g); box(4.05, .9, 2.25, M(o.cloth || '#ffffff'), 0, 2.15, 0, g);
    for (const sx of [-1.8, 1.8]) for (const sz of [-.9, .9]) box(.16, 2.5, .16, M('#5a3a24'), sx, 1.25, sz, g);
    const cake = makeProp('bdaycake', { lit: true }); cake.obj.position.set(0, 2.7, 0); g.add(cake.obj);
    const cols = ['#e8352e', '#2b7bf0', '#ffd21f', '#3cba54'];
    let i = 0; for (const sx of [-1.9, 1.9]) { const b = makeProp('balloon', { color: cols[i++ % 4] }); b.obj.position.set(sx, 2.6, -1.0); b.obj.scale.setScalar(.9); g.add(b.obj);
      const b2 = makeProp('balloon', { color: cols[i++ % 4] }); b2.obj.position.set(sx * .9, 2.6, -1.1); b2.obj.scale.setScalar(.8); b2.obj.rotation.z = .2 * Math.sign(sx); g.add(b2.obj); }
    return { obj: g, update: cake.update ? (t, an) => cake.update(t, []) : undefined };
  },
});
