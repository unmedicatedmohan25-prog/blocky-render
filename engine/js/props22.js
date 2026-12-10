// Ep 32 "पूर्णिमा" props + sets. Look ref (craftee "FULL MOON" DfHvUTEA78A): a huge cratered moon face with angry brows,
// glowing orange eyes, a wide grin of big uneven teeth and deep wrinkles, rising behind the houses; a light beam from it;
// windows boarded with dark planks; a navy bedroom with little yellow stars, wooden door with 4 long claw gouges,
// striped yellow/black blanket, patterned rug; kid in yellow/black striped pyjamas; plaid-shirt parents.
//
// moonface : big moon face sphere, faces +z. o.r (default 14), o.color base (default pale yellow-grey).
//            anims: glow (eyes flare over dur), look (turns to p.deg over dur)
// moonbeam : translucent light cone hanging from its apex at the origin, pointing down. o.len (30), o.r (5), o.tilt deg (lean)
//            anims: on (fades in over dur), off. o.startOff → invisible until 'on'
// boardwin : planks nailed across a window, w/h (2.2/2.4), n planks, o.glow → warm moonlight in the cracks. anims: nail (planks pop in one by one over dur)
// pdoor    : wooden panel door in a white frame, w 2.6 / h 6.4. o.scratch → 4 long gouges high up (above a grown-up's head)
//            o.gap → glowing strip of light under the door; o.feet → two dark feet in the gap; o.shadow → tall dark silhouette
//            on the door and wall up to the ceiling (o.ceil, default 8). anims: knock (door rattles during dur), grow (shadow grows to full height over dur)
// bandage  : holdable white wrap for a wrist (with a small red spot)
// ghanta   : temple bell hanging from a little brass arch. anims: ring (swings during dur)
// SETS.chandkamra : navy starry bedroom (bed with striped blanket at left, boarded window, nightstand lamp, rug). No door: place a pdoor prop
//            at [4.2, 0, -6.85] (back wall). spots bed, bedside, center, door, window. opts.moonCracks → window cracks glow
// SETS.chandgali  : lane with a row of flat-roof houses (fronts at z -3), opts.boards boards every window (glowing cracks), opts.noBoard [house idx] skips some
//            spots center, lane, door1..door7 (x = -27 + 9(i-1) ± 2.2), far
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, canvasTex, textPlane, rng } from './util.js';

const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

// --- the moon's painted face (equirect texture; sphere front (+z) is u = .25 → canvas x = W/4)
function moonTex(base) {
  return canvasTex(2048, 1024, (c, W, H) => {
    const r = rng(32);
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { const x = r() * W, y = H * .08 + r() * H * .84, s = 4 + r() * r() * 46; c.fillStyle = `rgba(70,74,96,${.08 + r() * .18})`; c.beginPath(); c.ellipse(x, y, s, s * .8, 0, 0, 7); c.fill(); c.strokeStyle = `rgba(255,255,240,${.10 + r() * .15})`; c.lineWidth = 2; c.beginPath(); c.arc(x - s * .1, y - s * .1, s * .9, 3.6, 5.4); c.stroke(); }
    for (let i = 0; i < 3000; i++) { c.fillStyle = r() < .5 ? 'rgba(40,44,70,.13)' : 'rgba(255,255,245,.12)'; c.fillRect(r() * W, r() * H, 3, 3); }
    const cx = W / 4, cy = H / 2 + 6, S = 1.12;
    const P = (x, y) => [cx + x * S, cy + y * S];
    c.lineCap = 'round';
    const line = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); };
    for (const s of [-1, 1]) {
      const g = c.createRadialGradient(...P(s * 118, -58), 10, ...P(s * 118, -58), 120 * S); g.addColorStop(0, 'rgba(20,16,30,.95)'); g.addColorStop(.55, 'rgba(30,26,44,.75)'); g.addColorStop(1, 'rgba(30,26,44,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(...P(s * 118, -58), 104 * S, 70 * S, s * -.18, 0, 7); c.fill();
      c.fillStyle = 'rgba(230,226,200,.55)'; c.beginPath(); c.moveTo(...P(s * 22, -112)); c.quadraticCurveTo(...P(s * 120, -190), ...P(s * 232, -132)); c.lineTo(...P(s * 220, -112)); c.quadraticCurveTo(...P(s * 120, -158), ...P(s * 30, -92)); c.closePath(); c.fill();
      line([[s * 26, -96], [s * 120, -160], [s * 226, -122]], 10, 'rgba(25,22,40,.7)');
      line([[s * 236, -70], [s * 268, -40], [s * 272, 10]], 9, 'rgba(30,28,48,.55)');
      line([[s * 228, -18], [s * 262, 30]], 7, 'rgba(30,28,48,.45)');
      line([[s * 52, -4], [s * 120, 48], [s * 210, 70], [s * 250, 120]], 13, 'rgba(25,22,40,.6)');
      line([[s * 60, 2], [s * 126, 54], [s * 208, 76]], 5, 'rgba(255,255,240,.35)');
      line([[s * 90, -12], [s * 150, 8]], 6, 'rgba(30,28,48,.4)');
    }
    for (const y of [-200, -176, -152]) line([[-90, y + 6], [-30, y - 6], [30, y - 6], [90, y + 6]], 7, 'rgba(30,28,48,.45)');
    line([[-14, -96], [0, -110], [14, -96]], 8, 'rgba(25,22,40,.6)');
    c.fillStyle = 'rgba(240,236,210,.45)'; c.beginPath(); c.moveTo(...P(-14, -90)); c.lineTo(...P(14, -90)); c.lineTo(...P(42, 8)); c.lineTo(...P(-42, 8)); c.closePath(); c.fill();
    c.fillStyle = 'rgba(25,22,40,.7)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(...P(s * 26, 10), 15 * S, 9 * S, 0, 0, 7); c.fill(); }
    const mw = 250, mt = 52, mb = 168;
    c.fillStyle = '#1a0f14'; c.beginPath(); c.moveTo(...P(-mw, mt + 6)); c.quadraticCurveTo(...P(0, mt - 30), ...P(mw, mt + 6)); c.quadraticCurveTo(...P(mw * .7, mb + 20), ...P(0, mb + 14)); c.quadraticCurveTo(...P(-mw * .7, mb + 20), ...P(-mw, mt + 6)); c.fill();
    c.fillStyle = '#6a2a24'; c.beginPath(); c.ellipse(...P(0, 112), 150 * S, 26 * S, 0, 0, 7); c.fill();
    const tooth = (x, y, w, h, up) => { const [a, b] = P(x, y); const gr = c.createLinearGradient(a, b, a, b + h * S * (up ? 1 : -1)); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#d9cfa8'); c.fillStyle = gr; c.beginPath(); c.roundRect(a - w * S / 2, up ? b : b - h * S, w * S, h * S, 7); c.fill(); c.strokeStyle = 'rgba(80,60,40,.6)'; c.lineWidth = 3; c.stroke(); };
    const TOP = [[-206, 26, 40], [-170, 34, 52], [-128, 38, 60], [-84, 40, 66], [-40, 42, 70], [4, 42, 72], [48, 42, 68], [92, 40, 62], [134, 38, 58], [174, 32, 50], [208, 26, 40]];
    for (const [x, w, h] of TOP) tooth(x, 30 + Math.abs(x) * .22, w * .9, h * .78, true);
    const BOT = [[-150, 30, 34], [-110, 34, 40], [-66, 36, 44], [-22, 36, 46], [22, 36, 46], [66, 36, 44], [110, 34, 40], [150, 30, 34]];
    for (const [x, w, h] of BOT) tooth(x, 172 - Math.abs(x) * .16, w * .9, h * .8, false);
    line([[-mw, mt + 4], [-120, mt - 14], [0, mt - 20], [120, mt - 14], [mw, mt + 4]], 8, 'rgba(255,255,240,.4)');
    line([[-mw + 10, mt + 14], [-mw - 18, mt - 6]], 9, 'rgba(25,22,40,.6)'); line([[mw - 10, mt + 14], [mw + 18, mt - 6]], 9, 'rgba(25,22,40,.6)');
  });
}

Object.assign(PROPS, {
  moonface(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 14; const inner = new THREE.Group(); g.add(inner);
    const t = moonTex(o.color || '#d8d2ae'); t.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: o.lum ?? .55, roughness: 1, fog: false });
    const ball = mesh(new THREE.SphereGeometry(R, 64, 40), mat, false, false); inner.add(ball);
    const eyes = [];
    for (const s of [-1, 1]) {
      const yaw = s * .30, pit = .16; const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit));
      const e = new THREE.Group(); e.position.copy(dir.clone().multiplyScalar(R * .955)); e.lookAt(dir.clone().multiplyScalar(R * 3)); inner.add(e);
      const im = new THREE.MeshStandardMaterial({ color: '#ff9a1a', emissive: '#ff8a10', emissiveIntensity: 1.6, roughness: .3, fog: false });
      const rim = mesh(new THREE.CircleGeometry(R * .135, 32), new THREE.MeshBasicMaterial({ color: '#7a1a08', fog: false }), false, false); rim.position.z = R * .02; e.add(rim);
      const iris = mesh(new THREE.SphereGeometry(R * .118, 28, 18), im, false, false); iris.scale.z = .45; iris.position.z = R * .03; e.add(iris);
      const hi = mesh(new THREE.CircleGeometry(R * .07, 24), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: .8, fog: false }), false, false); hi.position.z = R * .085; e.add(hi);
      const pu = mesh(new THREE.CircleGeometry(R * .034, 20), new THREE.MeshBasicMaterial({ color: '#120808', fog: false }), false, false); pu.position.z = R * .088; e.add(pu);
      const L = new THREE.PointLight('#ff9a30', 0, R * 2.5, 1.5); L.position.z = R * .4; e.add(L);
      eyes.push({ im, L });
    }
    return { obj: g, update(t, an = []) {
      let glow = 0, look = o.yaw0 ?? 0;
      for (const a of an) { if (a.n === 'glow' && t >= a.t0) glow = Math.max(glow, Math.sin(Math.PI * clamp01((t - a.t0) / (a.dur || 1)))); if (a.n === 'look' && t >= a.t0) look = (a.p?.deg ?? 20) * io(clamp01((t - a.t0) / (a.dur || 1))); }
      const pulse = 1.5 + .25 * Math.sin(t * 3.1) + glow * 2.2;
      for (const e of eyes) { e.im.emissiveIntensity = pulse; e.L.intensity = (o.eyeLight ?? 0) + glow * 40; }
      inner.rotation.y = THREE.MathUtils.degToRad(look); inner.position.y = Math.sin(t * .8) * R * .012;
    } };
  },

  moonbeam(o = {}) {
    const g = new THREE.Group(); const L = o.len ?? 30, R = o.r ?? 5;
    const mat = new THREE.MeshBasicMaterial({ color: o.color || '#fff4c4', transparent: true, opacity: o.opacity ?? .22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const cone = mesh(new THREE.ConeGeometry(R, L, 40, 1, true), mat, false, false); cone.position.y = -L / 2;
    const piv = new THREE.Group(); piv.rotation.z = THREE.MathUtils.degToRad(o.tilt ?? 0); piv.add(cone); g.add(piv);
    const base = o.opacity ?? .22;
    return { obj: g, update(t, an = []) {
      let k = o.startOff ? 0 : 1;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .5)); if (a.n === 'on') k = u; if (a.n === 'off') k = 1 - u; }
      mat.opacity = base * k * (0.9 + .1 * Math.sin(t * 5)); g.visible = k > .001;
    } };
  },

  boardwin(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 2.2, H = o.h ?? 2.4, n = o.n ?? 4; const r = rng(o.seed ?? 7);
    const woods = ['#5a3a22', '#6b4426', '#4e321e', '#71492a'];
    const planks = [];
    if (o.glow) { const gl = box(W * .96, H * .96, .02, new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffcf70', emissiveIntensity: 1.4 }), 0, 0, -.06, g); gl.castShadow = false; }
    else box(W * .96, H * .96, .02, M('#151a2a'), 0, 0, -.06, g);
    for (let i = 0; i < n; i++) {
      const p = new THREE.Group(); g.add(p); const y = -H / 2 + (i + .5) * H / n; const ph = H / n * .78;
      const pl = box(W * 1.18, ph, .16, M(woods[i % woods.length], { roughness: .95 }), 0, 0, 0, p);
      pl.rotation.z = (r() - .5) * .14; p.position.set((r() - .5) * .12, y, 0);
      for (const s of [-1, 1]) sph(.05, M('#bfc5cc', { metalness: .7, roughness: .3 }), s * W * .5, 0, .09, p, 8);
      for (let k = 0; k < 3; k++) box(W * (.2 + r() * .5), .02, .01, M('#3a2414'), (r() - .5) * W * .6, (r() - .5) * ph * .6, .085, p);
      planks.push(p);
    }
    return { obj: g, update(t, an = []) {
      const nail = an.find(a => a.n === 'nail'); if (!nail) { planks.forEach(p => p.visible = true); return; }
      const dur = nail.dur || 1.5; planks.forEach((p, i) => { const ti = nail.t0 + dur * i / planks.length; const k = clamp01((t - ti) / .12); p.visible = t >= ti; p.scale.setScalar(.6 + .4 * k); });
    } };
  },

  pdoor(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 2.6, H = o.h ?? 6.4, CEIL = o.ceil ?? 8;
    const leaf = new THREE.Group(); leaf.position.set(-W / 2, 0, 0); g.add(leaf);
    const wood = M(o.color || '#7a4a26', { roughness: .7 }), dark = M('#5a341a', { roughness: .8 });
    box(W, H, .2, wood, W / 2, H / 2 + .05, 0, leaf);
    for (const [y, h] of [[H * .72, H * .38], [H * .26, H * .36]]) { box(W * .7, h, .06, dark, W / 2, y, .12, leaf); box(W * .6, h * .86, .07, wood, W / 2, y, .14, leaf); }
    sph(.12, M('#d4a017', { metalness: .8, roughness: .25 }), W * .86, H * .47, .2, leaf, 12);
    box(.28, .5, .05, M('#d4a017', { metalness: .8, roughness: .3 }), W * .86, H * .43, .13, leaf);
    const fm = M('#f2ece0', { roughness: .6 }); box(.3, H + .35, .34, fm, -W / 2 - .15, (H + .35) / 2, 0, g); box(.3, H + .35, .34, fm, W / 2 + .15, (H + .35) / 2, 0, g); box(W + .6, .3, .34, fm, 0, H + .2, 0, g);
    if (o.scratch) {
      const sc = textPlane(W * .8, H * .5, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const x0 = w * (.16 + i * .22); const pts = []; for (let k = 0; k <= 12; k++) pts.push([x0 + Math.sin(k * 1.3 + i) * w * .025 + k * w * .004, h * (.03 + k * .075)]);
          for (const [lw, col] of [[w * .07, 'rgba(50,25,10,.85)'], [w * .045, '#e8c890'], [w * .015, '#fff0d0']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } } }, { px: 512 });
      sc.material.transparent = true; sc.position.set(W / 2, H * .7, .26); leaf.add(sc);
    }
    if (o.gap) { const gp = box(W * .96, .09, .05, new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffd27a', emissiveIntensity: 3 }), 0, .045, .14, g); gp.castShadow = false;
      const spill = mesh(new THREE.PlaneGeometry(W * 1.1, 1.4), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .28, depthWrite: false }), false, false); spill.rotation.x = -Math.PI / 2; spill.position.set(0, .02, .8); g.add(spill);
      if (o.feet) for (const s of [-1, 1]) { const f = box(.5, .1, .06, M('#0a0806'), s * .45, .045, .17, g); f.castShadow = false;
        const fs = mesh(new THREE.PlaneGeometry(.45, 1.3), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .45, depthWrite: false }), false, false); fs.rotation.x = -Math.PI / 2; fs.position.set(s * .45, .025, .78); g.add(fs); } }
    // o.hole: a warm lit doorway behind the leaf (door on a solid facade); o.flip: hinge on the right (mirror)
    if (o.hole) { const hp = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffc070', emissiveIntensity: .9, roughness: 1 }), false, false); hp.position.set(0, H / 2 + .05, -.08); g.add(hp); }
    if (o.flip) g.scale.x = -1;
    let shadow = null;
    if (o.shadow) {
      const SH = CEIL - .1, SW = W * 1.7;
      shadow = textPlane(SW, SH, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(8,6,14,.92)';
        const u = h / 100; const cx = w / 2;
        c.beginPath(); c.ellipse(cx, 9 * u, w * .16, 8 * u, 0, 0, 7); c.fill();
        c.beginPath(); c.moveTo(cx - w * .1, 16 * u); c.lineTo(cx + w * .1, 16 * u); c.lineTo(cx + w * .07, 62 * u); c.lineTo(cx - w * .07, 62 * u); c.fill();
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * w * .09, 19 * u); c.lineTo(cx + s * w * .2, 24 * u); c.lineTo(cx + s * w * .26, 74 * u); c.lineTo(cx + s * w * .22, 75 * u); c.lineTo(cx + s * w * .15, 27 * u); c.fill();
          for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(cx + s * w * .24, 74 * u); c.lineTo(cx + s * w * (.24 + k * .025), 84 * u); c.lineWidth = w * .012; c.strokeStyle = 'rgba(8,6,14,.82)'; c.stroke(); }
          c.beginPath(); c.moveTo(cx + s * w * .02, 61 * u); c.lineTo(cx + s * w * .07, 61 * u); c.lineTo(cx + s * w * .09, 100 * u); c.lineTo(cx + s * w * .03, 100 * u); c.fill(); }
      }, { px: 512 });
      shadow.material.transparent = true; shadow.material.depthWrite = false; shadow.position.set(0, SH / 2, .3); g.add(shadow);
    }
    return { obj: g, update(t, an = []) {
      let rx = 0, gk = shadow ? 1 : 0, op = o.open ? 1 : 0;
      for (const a of an) {
        if (a.n === 'knock' && t >= a.t0 && t < a.t0 + (a.dur || 1)) { const u = t - a.t0; const beat = (u * 3.2) % 1; rx = beat < .18 ? Math.sin(beat / .18 * Math.PI) * .018 : 0; }
        if (a.n === 'grow' && shadow) gk = t < a.t0 ? .3 : .3 + .7 * io(clamp01((t - a.t0) / (a.dur || 1.5)));
      }
      for (const a of an) if (a.n === 'open' && t >= a.t0) op = io(clamp01((t - a.t0) / (a.dur || .8)));
      leaf.rotation.y = -rx * 2 - op * 1.75; leaf.position.z = rx * 3;
      if (shadow) { shadow.scale.y = gk; shadow.position.y = (CEIL - .1) * gk / 2; }
    } };
  },

  bandage() {
    const g = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: .95, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) { const r = mesh(new THREE.CylinderGeometry(.3, .3, .16, 16, 1, true), wm); r.position.y = i * .14; r.rotation.z = (i % 2 ? .08 : -.08); g.add(r); }
    const sp = sph(.08, M('#c0262c'), .27, .25, .08, g, 8); sp.scale.set(.4, 1, 1);
    return { obj: g, hold: { pos: [0, .35, 0], rot: [0, 0, 0] } };
  },

  ghanta(o = {}) {
    const g = new THREE.Group(); const brass = M('#d4a017', { metalness: .8, roughness: .3 });
    for (const s of [-1, 1]) cyl(.08, .08, 3.2, brass, s * 1.0, 1.6, 0, g, 8);
    box(2.3, .14, .14, brass, 0, 3.2, 0, g);
    const sw = new THREE.Group(); sw.position.y = 3.13; g.add(sw);
    cyl(.025, .025, .5, M('#444'), 0, -.25, 0, sw, 6);
    const bm = new THREE.MeshStandardMaterial({ color: '#d4a017', metalness: .8, roughness: .3, side: THREE.DoubleSide });
    const bell = mesh(new THREE.CylinderGeometry(.22, .58, .9, 24, 1, true), bm); bell.position.y = -.95; sw.add(bell);
    sph(.24, brass, 0, -.52, 0, sw, 14); sph(.12, M('#6a5020', { metalness: .6 }), 0, -1.38, 0, sw, 10);
    cyl(.03, .03, 1.2, M('#c0262c'), 0, -1.95, 0, sw, 6);
    return { obj: g, update(t, an = []) { let a = 0; for (const x of an) if (x.n === 'ring' && t >= x.t0 && t < x.t0 + (x.dur || 2)) { const u = t - x.t0; a = Math.sin(u * 9) * .45 * Math.min(1, (x.dur || 2) - u); } sw.rotation.z = a; } };
  },
});

// ---------- sets
function starWall(col) {
  const t = canvasTex(512, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); const r = rng(11);
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(i * w / 30, 0, 3, h); }
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 6; c.fillStyle = r() < .8 ? '#ffd34d' : '#fff3b0'; c.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? s * .45 : s, a = -Math.PI / 2 + k * Math.PI / 5; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

SETS.chandkamra = function (opts = {}) {
  const g = new THREE.Group(); const W = 16, D = 14, Hh = opts.ceil ?? 8;
  const planks = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6a3e22'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.12)' : 'rgba(255,220,180,.06)'; c.fillRect(0, i * h / 8, w, h / 8 - 3); } }); planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(3, 3);
  const fl = mesh(new THREE.PlaneGeometry(W, D), M('#ffffff', { map: planks, roughness: .8 }), false, true); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const st = starWall(opts.wall || '#24356f'); st.repeat.set(3, 1.6);
  const wm = M('#ffffff', { map: st, roughness: .9 });
  const wall = (w2, x, z, ry) => { const p = mesh(new THREE.PlaneGeometry(w2, Hh), wm, false, true); p.position.set(x, Hh / 2, z); p.rotation.y = ry; g.add(p); const sk = box(w2, .35, .1, M('#f2ece0'), 0, 0, 0, g); sk.position.set(x + Math.sin(ry) * .05, .18, z + Math.cos(ry) * .05); sk.rotation.y = ry; };
  wall(W, 0, -D / 2, 0); wall(D, -W / 2, 0, Math.PI / 2); wall(D, W / 2, 0, -Math.PI / 2); if (opts.front) wall(W, 0, D / 2, Math.PI);   // opts.front: 4th wall for reverse shots
  const ce = mesh(new THREE.PlaneGeometry(W, D), M('#1c2a58'), false, false); ce.rotation.x = Math.PI / 2; ce.position.y = Hh; g.add(ce);
  const rugT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#8a1e22'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c070'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.fillStyle = '#1f2a5a'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.beginPath(); const x = 40 + i * 44, y = 40 + j * 44; c.moveTo(x, y - 16); c.lineTo(x + 16, y); c.lineTo(x, y + 16); c.lineTo(x - 16, y); c.fill(); } c.fillStyle = '#e8c070'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(40 + i * 44, 40 + j * 44, 5, 0, 7); c.fill(); } });
  const rug = mesh(new THREE.PlaneGeometry(6, 4.4), M('#ffffff', { map: rugT, roughness: 1 }), false, true); rug.rotation.x = -Math.PI / 2; rug.position.set(1.6, .02, 1.6); g.add(rug);
  const bed = new THREE.Group(); bed.position.set(-3.6, 0, -3.3); g.add(bed); const bw = M('#7a4a26', { roughness: .7 });
  box(4.0, 1.0, 6.6, bw, 0, .5, 0, bed); box(4.2, 3.4, .35, bw, 0, 1.7, -3.3, bed); box(4.2, 1.8, .3, bw, 0, .9, 3.3, bed);
  box(3.8, .6, 6.2, M('#f4f4f4', { roughness: 1 }), 0, 1.3, 0, bed);
  const blT = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#f2c21f'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1a1a'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 16); });
  const bl = mesh(new RoundedBoxGeometry(4.1, .35, 4.0, 2, .14), M('#ffffff', { map: blT, roughness: 1 })); bl.position.set(0, 1.72, 1.1); bed.add(bl);
  const pil = mesh(new RoundedBoxGeometry(2.6, .5, 1.1, 2, .22), M('#ffffff', { roughness: 1 })); pil.position.set(0, 1.85, -2.4); bed.add(pil);
  const ns = new THREE.Group(); ns.position.set(-.6, 0, -5.9); g.add(ns); box(1.4, 1.6, 1.2, bw, 0, .8, 0, ns);
  cyl(.12, .2, .9, M('#d4a017', { metalness: .6 }), 0, 2.05, 0, ns, 10); const shade = cyl(.35, .6, .6, new THREE.MeshStandardMaterial({ color: '#ffe8b0', emissive: '#ffcf70', emissiveIntensity: .9 }), 0, 2.75, 0, ns, 16); shade.castShadow = false;
  const lampL = new THREE.PointLight('#ffd9a0', 22, 18, 1.4); lampL.position.set(-.6, 3.2, -5.2); g.add(lampL);
  const wx = opts.windowX ?? 0.6; const win = new THREE.Group(); win.position.set(wx, 4.6, -D / 2 + .08); g.add(win);
  const fr = M('#f2ece0'); box(2.9, .2, .2, fr, 0, 1.45, 0, win); box(2.9, .2, .2, fr, 0, -1.45, 0, win); box(.2, 3.1, .2, fr, -1.35, 0, 0, win); box(.2, 3.1, .2, fr, 1.35, 0, 0, win);
  if (opts.boards !== false) { const bw2 = PROPS.boardwin({ w: 2.6, h: 2.8, n: 4, glow: !!opts.moonCracks, seed: 3 }); bw2.obj.position.z = .1; win.add(bw2.obj); }
  else box(2.6, 2.8, .04, new THREE.MeshStandardMaterial({ color: '#2a3a6a', emissive: '#1a2a5a', emissiveIntensity: .6 }), 0, 0, 0, win);
  const dr = new THREE.Group(); dr.position.set(7.3, 0, .5); dr.rotation.y = -Math.PI / 2; g.add(dr); box(3.2, 2.4, 1.3, bw, 0, 1.2, 0, dr); for (const y of [.7, 1.6]) box(2.8, .7, .05, M('#5a341a'), 0, y, .66, dr);
  const L1 = new THREE.PointLight('#fff1dc', 18, 30, 1.4); L1.position.set(1, 6.8, 2); g.add(L1);
  const spots = { bed: { pos: [-3.6, 0, -3.0], yaw: 0, bed: 1.55 }, bedside: { pos: [-.9, 0, -1.6], yaw: -30 }, center: { pos: [1.6, 0, 1.5] }, door: { pos: [4.2, 0, -5.2], yaw: 0 }, window: { pos: [wx, 0, -5.4], yaw: 180 } };
  return { group: g, interior: true, spots, setMood(m) { const n = m === 'night' || m === 'glownight'; L1.intensity = n ? 9 : 18; lampL.intensity = n ? 26 : 10; }, nightLight: { pos: [2, 6, 4], color: '#8a9cff', intensity: 14 } };
};

SETS.chandgali = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(opts.seed || 32);
  const gr = mesh(new THREE.PlaneGeometry(400, 400), M(opts.ground || '#3f6a3a', { roughness: 1 }), false, true); gr.rotation.x = -Math.PI / 2; gr.position.y = -.02; g.add(gr);
  box(400, .04, 12, M(opts.lane || '#6a7090', { roughness: 1 }), 0, 0, 4, g).castShadow = false;
  box(400, .06, 1.0, M('#8e9199', { roughness: 1 }), 0, .02, -2.4, g).castShadow = false;
  const COLS = opts.colors || ['#9fb0d8', '#d8a8b8', '#a8d0c8', '#e0c890', '#b8a8d8', '#9cc0e0', '#d0b0a0'];
  const DOORS = ['#1f5fa8', '#2a8a4a', '#8a3a1e', '#16a3a3', '#b3132e'];
  const spots = { center: { pos: [0, 0, 4] }, lane: { pos: [0, 0, 2] }, far: { pos: [0, 0, -1.5], yaw: 180 } };
  const bulbs = [], wins = [];
  for (let i = 0; i < 7; i++) {
    const x = -27 + i * 9, Wd = 8.6, H = 7 + r() * 4, D = 6; const h = new THREE.Group(); h.position.set(x, 0, -6); g.add(h);
    const col = COLS[i % COLS.length];
    box(Wd, H, D, M(col, { roughness: .9 }), 0, H / 2, 0, h); box(Wd + .2, .5, D + .2, M('#f2efe6'), 0, H + .25, 0, h);
    box(Wd + .1, .3, .5, M('#f2efe6'), 0, 4.9, D / 2 + .25, h);
    const dx = (i % 2 ? -1 : 1) * 2.2;
    box(2.2, 4.3, .14, M(DOORS[i % DOORS.length], { roughness: .6 }), dx, 2.15, D / 2 + .07, h);
    box(2.6, .3, .2, M('#f2efe6'), dx, 4.4, D / 2 + .1, h); for (const s of [-1.2, 1.2]) box(.2, 4.4, .2, M('#f2efe6'), dx + s, 2.2, D / 2 + .1, h);
    const wx = -dx * .9;
    for (const wy of [2.7, H > 8.6 ? 7.0 : null]) { if (wy == null) continue;
      box(2.3, .2, .25, M('#f2efe6'), wx, wy - 1.15, D / 2 + .12, h);
      const wm = new THREE.MeshStandardMaterial({ color: '#2a3a4a', emissive: '#ffcf70', emissiveIntensity: 0 }); const wp = mesh(new THREE.PlaneGeometry(1.9, 2.0), wm, false, false); wp.position.set(wx, wy, D / 2 + .03); h.add(wp); wins.push(wm);
      if (opts.boards && !(opts.noBoard || []).includes(i)) { const b = PROPS.boardwin({ w: 1.9, h: 2.0, n: 4, glow: true, seed: i * 3 + (wy > 3 ? 1 : 0) }); b.obj.position.set(wx, wy, D / 2 + .1); h.add(b.obj); } }
    const bm = new THREE.MeshStandardMaterial({ color: '#fff5d6', emissive: '#ffc94d', emissiveIntensity: .2 }); sph(.2, bm, dx, 4.75, D / 2 + .55, h, 12).castShadow = false;
    const L = new THREE.PointLight('#ffc070', 0, 14, 1.6); L.position.set(dx, 4.5, D / 2 + 1.2); h.add(L); bulbs.push({ L, bm });
    if (r() < .6) cyl(.8, .8, 1.6, M('#1c1c1c', { roughness: .5 }), (r() - .5) * 3, H + 1.3, 0, h, 16);
    spots['door' + (i + 1)] = { pos: [x + dx, 0, -1.6], yaw: 0, door: [x + dx, 2.3, -2.8], win: [x + wx, 2.7, -2.9] };
  }
  const poleM = M('#7d7f86'), wireM = M('#1a1a1a'); const poles = [];
  for (let x = -31; x <= 31; x += 15.5) { cyl(.16, .2, 9, poleM, x, 4.5, -2.1, g, 8); box(1.8, .12, .12, poleM, x, 8.6, -2.1, g); poles.push(x); }
  for (let k = 0; k < poles.length - 1; k++) for (const dz of [-.6, .6]) { const a = poles[k], b = poles[k + 1]; const w = cyl(.03, .03, b - a, wireM, (a + b) / 2, 8.4, -2.1 + dz * .3, g, 4); w.rotation.z = Math.PI / 2; w.castShadow = false; }
  return { group: g, interior: false, spots,
    setMood(m) { const n = m === 'night' || m === 'glownight'; for (const { L, bm } of bulbs) { L.intensity = n ? 22 : 0; bm.emissiveIntensity = n ? 2.4 : .2; } for (const w of wins) w.emissiveIntensity = n && !opts.boards ? 1.1 : 0; },
    nightLight: { pos: [0, 10, 10], color: '#8a9cff', intensity: 20 } };
};
