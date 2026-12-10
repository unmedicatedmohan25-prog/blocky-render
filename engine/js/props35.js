// Ep 40 chunav seg5 (Bholu: dreams come true) + seg6 finale (diya over lonely heads) props.
// headdiya  : clay diya with a steady flame floating over a head (follow: cast, lift) or at `at`. opts scale, lift, startOn
//             anims: pop (appears, elastic), flare (flame grows to p.k, default 2.3), out (flame dies + smoke, bowl shrinks away)
// diyawall  : many small lit diyas spread over a facade area (w, h, n, d depth jitter, seed); anims pop, outseq (go out one by one over dur)
// ballotbox : steel ballot box with "VOTE" label + slot; anims drop (a ballot slip slides into the slot over dur)
// biryanirain : rice clumps + chicken legs + leaves tumbling down over an area (w, d, h, n, seed)
// sash      : "MISS INDIA" sash across the chest (follow: cast). opts text, color
// censorbar : big red "CENSORED" bar at the hips (follow: cast). opts text, w
// sack      : bori-wala-baba's huge sack riding over a shoulder (follow: cast) or standing at `at`. opts s
// syringe   : giant syringe (o.len, default 9) standing upright at `at`; drip at the needle. anims: vanish
// chudail   : neem tree with an upside-down witch hanging from its branch (long hair, white saree). anims: drop, vanish
// bathroom  : tiled bathroom corner (wall + floor), bucket + mug, floor drain; a grey-green hand rises from the drain. anims: rise, vanish
// belan     : rolling pin (holdable)
// candle    : candle with steady flame + warm point light. opts s, light
// musicnotes: floating music notes rising from `at` (or follow: cast) for lullabies. opts n, color
// All `vanish` anims: scale down + small rise over dur (monsters disappearing at sunset).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText, rng } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const elastic = u => u >= 1 ? 1 : 1 - Math.pow(2, -9 * u) * Math.cos(u * 11);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
const hashPh = o => { const s = JSON.stringify([o.at, o.follow, o.type, o.seed]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h % 6000) / 1000; };
const glowM = (c, i = 2.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });
let HALO = null;
function haloTex() {
  if (HALO) return HALO; const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,120,.85)'); g.addColorStop(.35, 'rgba(255,170,60,.35)'); g.addColorStop(1, 'rgba(255,140,40,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); HALO = new THREE.CanvasTexture(cv); HALO.colorSpace = THREE.SRGBColorSpace; return HALO;
}
const halo = (s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(s); return sp; };
function vanishK(t, an) { let k = 1; for (const a of an) if (a.n === 'vanish' && t >= a.t0) k = Math.min(k, 1 - io(clamp01((t - a.t0) / (a.dur || .6)))); return k; }

// one diya: bowl + flame (+ halo); returns parts
function diyaMesh(S = 1) {
  const g = new THREE.Group();
  const clay = M('#c4572a', { roughness: .75 }), rim = M('#e0743a', { roughness: .6 });
  const bowl = cyl(.55 * S, .3 * S, .34 * S, clay, 0, 0, 0, g, 18);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.53 * S, .07 * S, 6, 24), rim); lip.rotation.x = Math.PI / 2; lip.position.y = .17 * S; g.add(lip);
  const spout = rb(.32 * S, .14 * S, .22 * S, .06 * S, rim); spout.position.set(.58 * S, .15 * S, 0); g.add(spout);
  cyl(.44 * S, .44 * S, .04 * S, M('#ffcf4a', { roughness: .3 }), 0, .15 * S, 0, g, 16);           // ghee
  for (let i = 0; i < 6; i++) { const d = sph(.06 * S, M('#ffffff'), Math.cos(i) * .38 * S, -.02 * S, Math.sin(i) * .38 * S, g, 6); d.scale.y = .5; }
  const flame = new THREE.Group(); flame.position.set(.62 * S, .22 * S, 0); g.add(flame);
  const outer = sph(.2 * S, glowM('#ff9a1f', 2.4), 0, .22 * S, 0, flame, 12); outer.scale.set(1, 1.9, 1);
  const inner = sph(.11 * S, glowM('#fff3b0', 3.0), 0, .17 * S, .02 * S, flame, 10); inner.scale.set(1, 1.7, 1);
  const h = halo(2.4 * S); h.position.y = .3 * S; flame.add(h);
  return { g, flame, h };
}

// picture icons for the rule boards (notice o.icon), drawn into a w x h box
const ICONS = {
  moneytree(c, w, h) {
    for (const [cx, sc] of [[w * .22, .85], [w * .78, .85], [w * .5, 1.05]]) {
      c.fillStyle = '#7a4a26'; c.fillRect(cx - 14 * sc, h * .55, 28 * sc, h * .42);
      c.fillStyle = '#2fb84a'; for (const [dx, dy, r] of [[0, .32, .27], [-.1, .45, .19], [.1, .45, .19]]) { c.beginPath(); c.arc(cx + dx * w * sc, h * dy, r * h * sc, 0, 7); c.fill(); }
      for (const [dx, dy] of [[-.07, .22], [.06, .33], [-.03, .46], [.09, .5], [-.1, .38]]) { c.save(); c.translate(cx + dx * w * sc, h * dy); c.rotate(dx * 3); c.fillStyle = '#cfe8b0'; c.fillRect(-22, -11, 44, 22); c.strokeStyle = '#4f8a35'; c.lineWidth = 3; c.strokeRect(-22, -11, 44, 22); c.fillStyle = '#2d5a1e'; c.font = 'bold 14px Arial'; c.textAlign = 'center'; c.fillText('500', 0, 5); c.restore(); }
    }
  },
  weather(c, w, h) {
    const sx = w * .3, sy = h * .45, R = h * .2;
    c.strokeStyle = '#ffb300'; c.lineWidth = 10; for (let a = 0; a < 6.28; a += .785) { c.beginPath(); c.moveTo(sx + Math.cos(a) * R * 1.3, sy + Math.sin(a) * R * 1.3); c.lineTo(sx + Math.cos(a) * R * 1.65, sy + Math.sin(a) * R * 1.65); c.stroke(); }
    c.fillStyle = '#ffc61a'; c.beginPath(); c.arc(sx, sy, R, 0, 7); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(sx - R * .35, sy - R * .15, 7, 0, 7); c.arc(sx + R * .35, sy - R * .15, 7, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = '#222'; c.beginPath(); c.arc(sx, sy + R * .1, R * .45, .3, 2.8); c.stroke();
    c.fillStyle = '#6b7a8f'; for (const [x, y, r] of [[.62, .42, .13], [.72, .34, .17], [.83, .42, .13]]) { c.beginPath(); c.arc(w * x, h * y, h * r, 0, 7); c.fill(); }
    c.fillRect(w * .62, h * .42, w * .21, h * .13);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .68, h * .42, 6, 0, 7); c.arc(w * .76, h * .42, 6, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(w * .72, h * .53, 16, 3.6, 5.8); c.stroke();
    c.strokeStyle = '#2b7bf0'; c.lineWidth = 6; for (const x of [.63, .7, .77, .84]) { c.beginPath(); c.moveTo(w * x, h * .62); c.lineTo(w * x - 10, h * .82); c.stroke(); }
  },
  truth(c, w, h) {
    c.fillStyle = '#2bb84a'; c.beginPath(); c.roundRect(w * .1, h * .1, w * .36, h * .55, 30); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * .19, h * .38); c.lineTo(w * .26, h * .5); c.lineTo(w * .38, h * .22); c.stroke();
    c.fillStyle = '#e8352e'; c.beginPath(); c.roundRect(w * .54, h * .1, w * .36, h * .55, 30); c.fill();
    c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(w * .63, h * .22); c.lineTo(w * .81, h * .52); c.moveTo(w * .81, h * .22); c.lineTo(w * .63, h * .52); c.stroke();
    c.fillStyle = '#1a1a22'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; c.fillText('SACH', w * .28, h * .88); c.fillText('JHOOTH', w * .72, h * .88);
  },
};

Object.assign(PROPS, {
  headdiya(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const D = diyaMesh(1); D.g.position.x = -.3; inner.add(D.g);
    const smoke = []; for (let i = 0; i < 4; i++) { const s = sph(.16 + i * .05, new THREE.MeshStandardMaterial({ color: '#c9c9cf', transparent: true, opacity: 0, roughness: 1 }), .32, .5 + i * .35, 0, inner, 8); smoke.push(s); }
    const S = o.scale ?? 1, lift = o.lift ?? 2.15, ph = o.phase ?? hashPh(o);
    const hasPop = (o.anim || []).some(a => a.do === 'pop');
    return { obj: g, update(t, an = [], sh) {
      let sc = (o.startOn === false || hasPop) ? 0 : 1, fl = 1, flame = 1, smk = -1, bowl = 1;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .6)), p = a.p || {};
        if (a.n === 'pop' && t >= a.t0) sc = elastic(u);
        if (a.n === 'flare' && t >= a.t0) fl = 1 + ((p.k ?? 2.3) - 1) * io(u);
        if (a.n === 'out' && t >= a.t0) { flame = 1 - io(clamp01(u * 1.6)); smk = clamp01((t - a.t0) / ((a.dur || .6) + 1.2)); bowl = 1 - io(clamp01((t - a.t0 - (a.dur || .6) - .5) / .5)); }
      }
      D.flame.scale.set(fl * flame * (1 + .04 * Math.sin(t * 7 + ph)), fl * flame * (1 + .07 * Math.sin(t * 9.3 + ph)), fl * flame);
      D.flame.rotation.z = .08 * Math.sin(t * 4.1 + ph); D.flame.visible = flame > .02;
      smoke.forEach((s, i) => { const k = smk < 0 ? 0 : clamp01(smk * 1.4 - i * .15); s.material.opacity = smk < 0 ? 0 : .55 * Math.sin(Math.PI * k); s.position.y = .5 + i * .35 + k * 1.2; });
      inner.position.y = .1 * Math.sin(t * 2.2 + ph); inner.rotation.y = t * .35 + ph;
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) { A.c.root.updateMatrixWorld(true); A.c.neck.localToWorld(_v.set(0, lift, 0)); g.position.copy(_v); }
      const s = S * sc * bowl; g.scale.setScalar(Math.max(.001, s)); g.visible = s > .01;
    } };
  },

  diyawall(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 3); const W = o.w ?? 10, H = o.h ?? 8, N = o.n ?? 40, Dd = o.d ?? .4, S = o.s ?? .7;
    const items = [];
    // rows like Diwali: along the roof edge, window sills, door frame + random floating ones
    for (let i = 0; i < N; i++) {
      const row = i % 4; let x, y;
      if (row === 0) { x = -W / 2 + (i / N) * W; y = H; } else if (row === 1) { x = -W / 2 + r() * W; y = H * (.45 + .1 * Math.round(r() * 2)); } else { x = -W / 2 + r() * W; y = .2 + r() * H; }
      const D = diyaMesh(S * (.8 + r() * .35)); D.g.position.set(x, y, (r() - .5) * Dd); D.g.rotation.y = r() * 6; g.add(D.g); items.push({ D, ord: r(), ph: r() * 6 });
    }
    const big = halo(W * .9); big.position.set(0, H * .55, .5); big.material.opacity = .5; g.add(big);
    return { obj: g, update(t, an = []) {
      let pop = 1, out = -1, od = 1;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .6)); if (a.n === 'pop') pop = t < a.t0 ? 0 : u; if (a.n === 'outseq' && t >= a.t0) { out = u; } }
      let lit = 0;
      for (const it of items) {
        let k = pop >= 1 ? 1 : clamp01(pop * 1.5 - it.ord * .5);
        if (out >= 0) k *= 1 - clamp01((out - it.ord * .92) / .08);
        it.D.flame.scale.setScalar(Math.max(.001, k * (1 + .05 * Math.sin(t * 8 + it.ph)))); it.D.flame.visible = k > .02; lit += k;
      }
      big.material.opacity = .5 * lit / items.length; big.visible = lit > .5;
    } };
  },

  ballotbox(o = {}) {
    const g = new THREE.Group(); const steel = M(o.color || '#2b6fd6', { metalness: .3, roughness: .4 });
    box(2.4, 2.0, 1.8, steel, 0, 1.0, 0, g); box(2.6, .14, 2.0, M('#1d4fa8'), 0, 2.05, 0, g);
    box(1.1, .06, .16, M('#0c0c10'), 0, 2.13, 0, g);
    const lbl = textPlane(1.9, .8, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); fitText(c, [o.text || 'VOTE'], w, h, { color: '#e8352e', maxSize: 150 }); }, { px: 256 });
    lbl.position.set(0, 1.05, .91); g.add(lbl);
    const lock = box(.3, .36, .1, M('#d4a017', { metalness: .7, roughness: .3 }), 0, .45, .93, g);
    const slips = [];
    for (let i = 0; i < 6; i++) { const s = new THREE.Group(); const pl = box(.9, .02, .6, M('#fff8e6'), 0, 0, 0, s); box(.18, .03, .18, M('#2b4fb8'), .2, .02, .05, s); s.rotation.x = Math.PI / 2; g.add(s); s.visible = false; slips.push(s); }
    return { obj: g, update(t, an = []) {
      let k = 0;
      for (const a of an) if (a.n === 'drop') { const s = slips[k++ % slips.length]; const u = (t - a.t0) / (a.dur || .5); s.visible = u >= -.0 && u < 1; if (s.visible) s.position.set(0, 3.3 - 1.25 * io(clamp01(u)), 0); }
    } };
  },

  biryanirain(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 9); const N = o.n ?? 120, W = o.w ?? 30, D = o.d ?? 16, H = o.h ?? 18;
    const rice = M('#ffd36b', { roughness: .8 }), rice2 = M('#fff1c4', { roughness: .8 }), meat = M('#a5502a', { roughness: .6 }), bone = M('#f4ead8'), leaf = M('#2fa84a');
    const it = [];
    for (let i = 0; i < N; i++) {
      const p = new THREE.Group(); const kind = r();
      if (kind < .55) { for (let j = 0; j < 5; j++) { const b = sph(.22 + r() * .1, j % 2 ? rice : rice2, (r() - .5) * .4, (r() - .5) * .3, (r() - .5) * .4, p, 6); } }
      else if (kind < .85) { const m = sph(.36, meat, 0, 0, 0, p, 10); m.scale.set(1, 1.35, 1); cyl(.08, .08, .55, bone, 0, -.65, 0, p, 6); sph(.12, bone, 0, -.95, 0, p, 6); }
      else { const l = box(.5, .04, .22, leaf, 0, 0, 0, p); }
      g.add(p); it.push({ p, x: (r() - .5) * W, z: (r() - .5) * D, ph: r(), sp: .55 + r() * .4, rx: r() * 4, rz: r() * 4 });
    }
    return { obj: g, update(t) {
      for (const q of it) { const u = (t * .32 * q.sp + q.ph) % 1; q.p.position.set(q.x + .4 * Math.sin(t + q.ph * 6), H * (1 - u), q.z); q.p.rotation.set(t * q.rx, t * .7, t * q.rz * .5); }
    } };
  },

  sash(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const band = textPlane(3.4, .5, (c, w, h) => { c.fillStyle = o.color || '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8b820'; c.fillRect(0, 0, w, h * .1); c.fillRect(0, h * .9, w, h * .1); fitText(c, [o.text || 'MISS INDIA'], w, h * .8, { color: '#d81b60', maxSize: 90 }); }, { px: 512 });
    band.rotation.z = -.82; inner.add(band); band.position.z = .02;
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      A.c.root.updateMatrixWorld(true); A.c.neck.localToWorld(_v.set(0, -.95, .52)); A.c.neck.getWorldQuaternion(_q); g.position.copy(_v); g.quaternion.copy(_q);
    } };
  },

  censorbar(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 2.4;
    const bar = textPlane(W, W * .42, (c, w, h) => { c.fillStyle = '#ff1a2e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = h * .06; c.strokeRect(0, 0, w, h); fitText(c, [o.text || 'CENSORED'], w, h, { color: '#ffffff', maxSize: 120 }); }, { px: 512, emissiveI: .35 });
    g.add(bar);
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      A.c.root.updateMatrixWorld(true); A.c.root.localToWorld(_v.set(0, o.y ?? 1.9, o.z ?? .95)); A.c.root.getWorldQuaternion(_q); g.position.copy(_v); g.quaternion.copy(_q);
      g.position.y += .03 * Math.sin(t * 5);
    } };
  },

  sack(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const jute = M('#a77b45', { roughness: .95 }), dark = M('#7a5530', { roughness: .95 });
    const body = sph(1.5 * S, jute, 0, 0, 0, g, 14); body.scale.set(1, 1.25, .9);
    const neck = cyl(.35 * S, .6 * S, .7 * S, dark, 0, 1.9 * S, 0, g, 10);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(.38 * S, .08 * S, 6, 14), M('#5a3a1a')); tie.rotation.x = Math.PI / 2; tie.position.y = 2.0 * S; g.add(tie);
    for (let i = 0; i < 5; i++) { const p = box(.5 * S, .5 * S, .05, dark, Math.cos(i * 1.3) * .9 * S, Math.sin(i * 2.1) * .9 * S, 1.33 * S, g); p.rotation.z = i; }
    const wig = new THREE.Group(); g.add(wig);  // something wriggles inside
    return { obj: g, update(t, an = [], sh) {
      body.scale.set(1 + .04 * Math.sin(t * 5), 1.25 + .05 * Math.sin(t * 3.7), .9);
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) { A.c.root.updateMatrixWorld(true); A.c.neck.localToWorld(_v.set(o.side ?? -1.1, .2, -1.0)); A.c.root.getWorldQuaternion(_q); g.position.copy(_v); g.quaternion.copy(_q); g.rotateZ(.35 * Math.sign(-(o.side ?? -1.1))); }
      const k = vanishK(t, an); g.scale.setScalar(Math.max(.001, k)); g.visible = k > .01;
    } };
  },

  syringe(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const L = o.len ?? 9, R = L * .13;
    const glass = new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: .55, roughness: .1, metalness: .1 });
    cyl(R, R, L * .6, glass, 0, L * .32, 0, inner, 20);
    cyl(R * .82, R * .82, L * .38, glowM('#3fe07a', .5), 0, L * .22, 0, inner, 16);      // green medicine
    for (let i = 1; i < 8; i++) box(R * .5, .05, .05, M('#20242c'), R * .8, L * (.05 + i * .07), R * .55, inner);
    cyl(R * 1.6, R * 1.6, L * .03, M('#e8ecf2'), 0, L * .63, 0, inner, 18);
    cyl(R * .25, R * .25, L * .3, M('#cfd5de', { metalness: .5 }), 0, L * .78, 0, inner, 10);
    cyl(R * 1.2, R * 1.2, L * .025, M('#ff3b3b'), 0, L * .94, 0, inner, 18);
    cyl(R * .45, R * .2, L * .05, M('#cfd5de', { metalness: .5 }), 0, L * .005, 0, inner, 12);
    const needle = cyl(.05 * L / 9, .02, L * .28, M('#e8edf5', { metalness: .9, roughness: .15 }), 0, -L * .15, 0, inner, 8);
    inner.rotation.z = Math.PI; inner.position.y = L * .95;           // needle points DOWN... flipped below so needle up
    inner.rotation.z = 0; inner.position.y = L * .3;
    const drip = sph(.12, glowM('#3fe07a', .8), 0, 0, 0, g, 8);
    return { obj: g, update(t, an = []) {
      // needle up: flip whole syringe
      inner.rotation.set(Math.PI, 0, .05 * Math.sin(t * 1.3)); inner.position.y = L * 1.0;
      const u = (t * .7) % 1; drip.position.set(0, L * 1.0 + L * .15 + .2 - u * .0, 0); drip.scale.setScalar(.4 + .8 * u); drip.visible = true;
      const k = vanishK(t, an); g.scale.setScalar(Math.max(.001, k)); g.visible = k > .01;
    } };
  },

  chudail(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 5); const H = o.h ?? 11;
    // neem tree: trunk + one long branch + dense canopy
    const bark = M('#6b4a2e', { roughness: .9 }); cyl(.7, 1.0, H, bark, 0, H / 2, 0, g, 10);
    const br = box(6.5, .7, .7, bark, 3.0, H - 1.0, 0, g); br.rotation.z = .08;
    for (let i = 0; i < 14; i++) sph(2.0 + r() * 1.2, M(i % 3 ? '#2f8f3a' : '#3fae48', { flatShading: true }), (r() - .35) * 9, H + .8 + r() * 2.5, (r() - .5) * 4, g, 7);
    // witch hangs from the branch at x 4.6 (upside down)
    const w = new THREE.Group(); w.position.set(4.6, H - 1.2, 0); g.add(w); const body = new THREE.Group(); w.add(body);
    const saree = M('#f1f1ee', { roughness: .9 }), skin = M('#9fb7a6', { roughness: .8 }), hair = M('#101014', { roughness: .9 });
    for (const sx of [-.3, .3]) box(.42, 1.6, .42, skin, sx, -.6, 0, body);          // legs up (feet at the branch)
    box(1.6, 2.4, 1.0, saree, 0, -2.6, 0, body);                                        // torso (saree)
    for (const sx of [-1, 1]) { const a = box(.38, 2.1, .38, skin, sx * 1.0, -4.3, 0, body); a.rotation.z = sx * .12; }  // arms dangling
    const head = rb(1.2, 1.2, 1.2, .2, skin); head.position.set(0, -4.4, 0); body.add(head);
    for (const sx of [-.27, .27]) { const e = sph(.13, glowM('#ff2020', 2.0), sx, -4.55, .61, body, 8); }
    const mouth = box(.4, .1, .05, M('#3a0a0a'), 0, -4.1, .61, body);                   // upside down: mouth above eyes
    for (let i = 0; i < 16; i++) { const s = box(.16, 2.6 + r() * 1.6, .16, hair, (r() - .5) * 1.1, -6.1 - r() * .8, (r() - .5) * 1.0, body); }
    const hasDrop = (o.anim || []).some(a => a.do === 'drop');
    return { obj: g, update(t, an = []) {
      let d = hasDrop ? 0 : 1; for (const a of an) if (a.n === 'drop' && t >= a.t0) d = elastic(clamp01((t - a.t0) / (a.dur || .8)));
      w.rotation.z = .12 * Math.sin(t * 1.4); w.rotation.y = .25 * Math.sin(t * .7);
      body.position.y = 4.5 * (1 - d); body.scale.setScalar(Math.max(.001, d));
      const k = vanishK(t, an); w.scale.setScalar(Math.max(.001, k)); w.visible = k > .01 && d > .01;
    } };
  },

  bathroom(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 12;
    const tile = textPlane(W, 8, (c, w, h) => { c.fillStyle = '#bfe6f2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 6; for (let x = 0; x <= w; x += w / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += h / 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = '#2b8cc4'; c.fillRect(0, h * .55, w, h * .05); }, { px: 512 });
    tile.position.set(0, 4, -3); g.add(tile);
    const floor = textPlane(W, 7, (c, w, h) => { c.fillStyle = '#eef0f2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c9cdd3'; c.lineWidth = 4; for (let x = 0; x <= w; x += w / 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += h / 7) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }, { px: 512 });
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, .02, .5); g.add(floor);
    // bucket + mug + tap
    cyl(1.0, .8, 1.6, M('#2f6fe0', { roughness: .4 }), -3.6, .8, -1.6, g, 18); cyl(.9, .9, .05, M('#9fd3ff', { roughness: .1 }), -3.6, 1.5, -1.6, g, 18);
    cyl(.35, .3, .6, M('#ff5fa2'), -2.2, .3, -.9, g, 12);
    cyl(.1, .1, .8, M('#c9ced6', { metalness: .8, roughness: .2 }), -3.6, 3.0, -2.9, g, 8);
    // drain
    const dr = cyl(.75, .75, .05, M('#9aa1ab', { metalness: .7, roughness: .3 }), 1.0, .04, .8, g, 20);
    for (let i = -2; i <= 2; i++) box(1.1, .06, .08, M('#3b3f47'), 1.0, .07, .8 + i * .25, g);
    // hand
    const H = new THREE.Group(); H.position.set(1.0, 0, .8); g.add(H); const hand = new THREE.Group(); H.add(hand);
    const sk = M('#7f9c86', { roughness: .8 });
    box(.55, 2.6, .5, sk, 0, 1.3, 0, hand); const palm = rb(.8, .8, .35, .1, sk); palm.position.y = 2.9; hand.add(palm);
    const fingers = []; for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set((i - 1.5) * .2, 3.25, 0); hand.add(f); const b = rb(.16, .75, .22, .05, sk); b.position.y = .35; f.add(b); const n = box(.14, .14, .05, M('#3a2f2a'), 0, .66, .11, f); fingers.push(f); }
    const th = rb(.2, .5, .22, .05, sk); th.position.set(.48, 2.9, 0); th.rotation.z = -.6; hand.add(th);
    const hasRise = (o.anim || []).some(a => a.do === 'rise');
    return { obj: g, update(t, an = []) {
      let up = hasRise ? 0 : 1; for (const a of an) if (a.n === 'rise' && t >= a.t0) up = io(clamp01((t - a.t0) / (a.dur || 1)));
      const k = vanishK(t, an);
      hand.position.y = -4.2 * (1 - up * k); hand.rotation.z = .12 * Math.sin(t * 2.1);
      fingers.forEach((f, i) => { f.rotation.x = .35 + .35 * Math.sin(t * 4 + i * .8); });
      H.visible = up * k > .02;
    } };
  },

  belan() { const g = new THREE.Group(); const w = M('#c89150', { roughness: .6 }); const b = cyl(.16, .16, 1.4, w, 0, 0, 0, g, 12); b.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const h = cyl(.07, .07, .45, M('#a06a30'), s * .9, 0, 0, g, 8); h.rotation.z = Math.PI / 2; }
    return { obj: g, hold: { pos: [0, -.05, .35], rot: [0, Math.PI / 2, 0] } }; },

  candle(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    cyl(.22 * S, .22 * S, 1.0 * S, M('#fff6e0', { roughness: .6 }), 0, .5 * S, 0, g, 14);
    cyl(.4 * S, .45 * S, .1 * S, M('#c9a04a', { metalness: .6 }), 0, .05 * S, 0, g, 14);
    const fl = sph(.12 * S, glowM('#ffb02e', 2.6), 0, 1.18 * S, 0, g, 10); fl.scale.set(1, 1.9, 1);
    const h = halo(2.2 * S); h.position.y = 1.2 * S; g.add(h);
    if (o.light !== false) { const L = new THREE.PointLight('#ffb35a', o.i ?? 30, 22, 1.6); L.position.y = 1.4 * S; g.add(L); }
    return { obj: g, update(t) { fl.scale.set(1, 1.9 + .08 * Math.sin(t * 8), 1); } };
  },

  musicnotes(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 2); const N = o.n ?? 6; const col = o.color || '#ffd84a';
    const it = [];
    for (let i = 0; i < N; i++) {
      const p = textPlane(.9, .9, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = col; c.strokeStyle = col; c.shadowColor = '#ff9a1f'; c.shadowBlur = 8; c.lineWidth = w * .07;
        const two = i % 2; const hx = [w * .3, w * .66]; const hy = [h * .74, h * .66];
        for (let k = 0; k < (two ? 2 : 1); k++) { c.beginPath(); c.ellipse(hx[k], hy[k], w * .14, h * .1, -.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(hx[k] + w * .12, hy[k]); c.lineTo(hx[k] + w * .12, h * .18 + (k ? h * -.02 : 0)); c.stroke(); }
        c.beginPath(); if (two) { c.moveTo(hx[0] + w * .12, h * .18); c.lineTo(hx[1] + w * .12, h * .14); c.lineWidth = w * .12; c.stroke(); } else { c.moveTo(hx[0] + w * .12, h * .18); c.quadraticCurveTo(w * .7, h * .3, w * .62, h * .48); c.stroke(); } }, { px: 128, emissiveI: .6 });
      p.material.transparent = true; p.material.depthWrite = false; g.add(p); it.push({ p, ph: r(), x: (r() - .5) * 1.4 });
    }
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) { A.c.root.updateMatrixWorld(true); const of = o.off || [.6, .9, .6]; A.c.neck.localToWorld(_v.set(...of)); g.position.copy(_v); }
      for (const q of it) { const u = (t * .3 + q.ph) % 1; q.p.position.set(q.x + .3 * Math.sin(t * 2 + q.ph * 6), u * (o.rise ?? 3.2), 0); q.p.scale.setScalar(.5 + .6 * Math.sin(Math.PI * u)); q.p.material.opacity = Math.sin(Math.PI * u); }
    } };
  },

  patang(o = {}) {   // kite (holdable): diamond with a cross spine and a ribbon tail. o.color, o.s
    const g = new THREE.Group(); const S = o.s ?? 1; const inner = new THREE.Group(); g.add(inner);
    const shape = new THREE.Shape(); shape.moveTo(0, .9 * S); shape.lineTo(.7 * S, 0); shape.lineTo(0, -.9 * S); shape.lineTo(-.7 * S, 0); shape.closePath();
    const k = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: o.color || '#ff3b6b', side: THREE.DoubleSide, roughness: .7 })); inner.add(k);
    const half = new THREE.Shape(); half.moveTo(0, .9 * S); half.lineTo(.7 * S, 0); half.lineTo(0, -.9 * S); half.closePath();
    const k2 = new THREE.Mesh(new THREE.ShapeGeometry(half), new THREE.MeshStandardMaterial({ color: o.color2 || '#ffd21f', side: THREE.DoubleSide, roughness: .7 })); k2.position.z = .01; inner.add(k2);
    box(.04, 1.8 * S, .04, M('#7a5530'), 0, 0, .03, inner); const c = box(1.4 * S, .04, .04, M('#7a5530'), 0, .1 * S, .03, inner);
    const tail = []; if (o.tail !== false) for (let i = 0; i < 4; i++) { const b = box(.22 * S, .14 * S, .02, M(i % 2 ? '#2b8cff' : '#ffffff'), 0, -1.05 * S - i * .26 * S, 0, inner); tail.push(b); }
    return { obj: g, hold: { pos: [0, .95 * S + .25, .45], rot: o.holdRot || [0, 0, 0] },   // hand grips the kite's bottom tip (was through the middle)
      update(t) { tail.forEach((b, i) => { b.position.x = .12 * S * Math.sin(t * 5 - i); }); inner.rotation.z = .08 * Math.sin(t * 2); } };
  },

  notice(o = {}) {   // standing notice board / form: o.title (red header), o.lines (array), o.w (4.6), o.h (3.4), on two legs
    const g = new THREE.Group(); const W = o.w ?? 4.6, H = o.h ?? 3.4, lines = o.lines || [];
    for (const s of [-1, 1]) box(.16, H + 1.6, .16, M('#6b4425'), s * (W / 2 - .3), (H + 1.6) / 2 - 1.6, -.1, g);
    box(W + .3, H + .3, .14, M('#7a4a26'), 0, H / 2, -.08, g);
    const p = textPlane(W, H, (c, w, h) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h); c.fillStyle = o.head || '#e8352e'; c.fillRect(0, 0, w, h * .24);
      fitText(c, [o.title || 'NOTICE'], w, h * .24, { color: '#ffffff', maxSize: 120 });
      if (o.icon && ICONS[o.icon]) { c.save(); c.translate(0, h * .26); ICONS[o.icon](c, w, h * .5); c.restore(); const m = Math.max(1, lines.length); c.save(); c.translate(0, h * .77); lines.forEach((l, i) => { c.save(); c.translate(0, i * h * .21 / m); fitText(c, [l], w * .94, h * .21 / m, { color: i === lines.length - 1 && o.hilite ? '#e8352e' : '#1a1a22', maxSize: 110 }); c.restore(); }); c.restore(); return; }
      const n = Math.max(1, lines.length); c.save(); c.translate(0, h * .27);
      lines.forEach((l, i) => { c.save(); c.translate(0, i * h * .7 / n); fitText(c, [l], w * .94, h * .7 / n, { color: i === lines.length - 1 && o.hilite ? '#e8352e' : '#1a1a22', maxSize: 110 }); c.restore(); });
      c.restore(); }, { px: 512 });
    p.position.set(0, H / 2, .01); g.add(p);
    g.position.y = 0; const lift = o.lift ?? 1.6; g.children.forEach(ch => ch.position.y += lift);
    return { obj: g };
  },
});
