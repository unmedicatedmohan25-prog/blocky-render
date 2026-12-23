// Ep 83 "Papa ganje" props. Head-followers read the actor's head matrix every frame (deterministic, safe for chunked renders).
// strand83   : one hair drops from o.on's head and sways to the ground. anim ("drop", at, {dur}). o.color, o.n (strands per drop), o.side.
// halfhair83 : full hair on a bald cast head; anim ("shed", at, {dur}) drops the +x half in clumps. o.color.
// raju83     : papa's last hair, with eyes. o.hidden = lies flat at the back until ("pop", at). anims pop, tremble {dur}, sleep, fall {dur}. o.scare
// wig83      : grey bun wig on a bald head. anim ("slip", at, {dur}) -> flies forward and lands on the floor.
// lamba83    : waist-long hair + marigold garland (wedding photo). o.garland.
// groom83    : comb (o.kind 'comb') or oil bottle ('oil') working next to the head.
// album83    : album page with a gold-edged photo window; actors stand behind it. o.text
// rajuphoto83: garlanded photo of Raju.
// scooty83   : scooter that follows a seated rider (o.on), or parked with a ribbon (o.ribbon); anim ("tip", at, {dur}).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u * u * (3 - 2 * u);
const back = u => { const a = 1.9; return 1 + (a + 1) * Math.pow(u - 1, 3) + a * Math.pow(u - 1, 2); };
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const part = (o, sh, k = 'head') => { const h = o.on && sh?.actors?.[o.on]?.c?.[k]; if (!h) return null; h.updateWorldMatrix(true, false); return h.matrixWorld; };
const curl = (h, r, m) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(.1 * h, .3 * h, 0), V3(-.1 * h, .62 * h, 0), V3(.06 * h, .9 * h, 0), V3(.24 * h, .97 * h, 0), V3(.27 * h, .82 * h, 0)]), 28, r, 8), m);
// world-space follower: root ignores its own transform
const world = () => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.updateMatrix = () => {}; g.matrix.identity(); return g; };
const reset = g => { g.matrix.identity(); g.matrixWorldNeedsUpdate = true; };
const glue = (g, m) => { g.matrixAutoUpdate = false; g.matrix.copy(m); g.matrixWorldNeedsUpdate = true; };
function haar(g, w, d, z, y0, n = 26, r = .13) { for (let k = 0; k <= n; k++) { const u = k / n; sph(r, M(k % 2 ? '#ff8c1a' : '#ffc61a'), -w + 2 * w * u, y0 - d * Math.pow(Math.sin(Math.PI * u), .6), z, g, 8); } }
Object.assign(PROPS, {
  // umar49 counter, unlit so daylight does not wash it out
  baalboard83(o = {}) { const p = PROPS.umar49({ label: 'BAAL BACHE', unit: 'BAAL', low: 1, ...o }); p.obj.traverse(q => { if (q.isMesh && q.material.emissiveMap) { q.material.color.set('#000000'); q.material.emissiveIntensity = .93; } }); return p; },
  strand83(o = {}) {
    const root = world(), m = M(o.color || '#1b120c', { roughness: .7 }), N = o.n || 1, S = [];
    for (let i = 0; i < N; i++) { const s = new THREE.Group(); const c = curl(1.6, .085, m); c.position.y = -.75; s.add(c); root.add(s); S.push(s); }
    return { obj: root, update(t, an = [], sh) { reset(root); const H = part(o, sh), a = an.find(q => q.n === 'drop'); S.forEach((s, i) => {
      s.visible = false; if (!H || !a) return; const t0 = a.t0 + i * .12, d = a.p?.dur || 1.5; if (t < t0) return; const u = c01((t - t0) / d), sd = (o.side || 1) * (i % 2 ? -1 : 1);
      const p = V3(.35 * sd, .75, .3).applyMatrix4(H), y = Math.max(.12, p.y + .7 * Math.sin(Math.PI * c01(u * 3.2)) * (u < .32 ? 1 : 0) - (p.y - .1) * Math.pow(c01((u - .1) / .9), 1.25));
      s.visible = true; s.position.set(p.x + sd * (1.0 * u + .45 * Math.sin(u * 11)), y, p.z + .9 * io(u)); s.rotation.set(u >= 1 ? 1.4 : 0, 0, sd * (-.3 + 1.0 * Math.sin(u * 11 + .6))); }); } };
  },
  halfhair83(o = {}) {
    const root = world(), m = M(o.color || '#1b120c', { roughness: .7 }), on = new THREE.Group(); root.add(on); const halves = [];
    for (const s of [-1, 1]) { const h = new THREE.Group(); const a = rb(.68, .36, 1.36, .14, m); a.position.set(s * .34, .58, 0); const b = rb(.68, .7, .3, .1, m); b.position.set(s * .34, .22, -.55); h.add(a, b); on.add(h); halves.push(h); }
    const C = []; for (let i = 0; i < 12; i++) { const s = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = curl(.7, .06, m); c.position.set((k - 1) * .12, -.3, 0); c.rotation.z = (k - 1) * .4; s.add(c); } root.add(s); C.push(s); }
    return { obj: root, update(t, an = [], sh) { reset(root); const H = part(o, sh), a = an.find(q => q.n === 'shed'); on.visible = !!H; if (!H) { C.forEach(c => c.visible = false); return; } glue(on, H);
      halves[1].visible = !a || t < a.t0 + .1; C.forEach((c, i) => { const t0 = a ? a.t0 + i * .035 : 1e9; c.visible = t >= t0; if (!c.visible) return; const u = c01((t - t0) / (.75 + .05 * (i % 4)));
        const p = V3(.12 + .5 * ((i * .37) % 1), .6, -.4 + .9 * ((i * .61) % 1)).applyMatrix4(H); c.position.set(p.x + (.3 + 1.1 * ((i * .29) % 1)) * u, Math.max(.12, p.y + 1.5 * u - (p.y + 1.4) * u * u), p.z + (.2 + 1.2 * ((i * .47) % 1)) * u); c.rotation.set(u * 2, i, u * 4 + i); }); } };
  },
  raju83(o = {}) {
    const root = world(), g = new THREE.Group(); root.add(g); const hm = M('#1b120c', { roughness: .6 }), T = o.h || 1.45;
    const arm = new THREE.Group(); arm.position.y = .57; const holder = new THREE.Group(); g.add(holder); holder.add(arm); arm.add(curl(T, .07, hm));
    const eyes = new THREE.Group(); eyes.position.set(-.02, T * .66, .09); arm.add(eyes); const pup = [];
    for (const s of [-1, 1]) { const w = sph(.15, M('#ffffff', { roughness: .3 }), s * .155, 0, 0, eyes, 14); w.scale.z = .6; pup.push(sph(.07, M('#111111', { roughness: .3 }), s * .155, 0, .075, eyes, 10)); }
    return { obj: root, update(t, an = [], sh) { reset(root); const H = part(o, sh); g.visible = !!H; if (!H) return; let k = o.hidden ? 0 : 1, tr = 0, slp = 0, fu = -1;
      for (const a of an) { if (t < a.t0) continue; const u = c01((t - a.t0) / (a.p?.dur || .4)); if (a.n === 'pop') k = Math.max(0, back(u)); if (a.n === 'tremble' && u < 1) tr = 1; if (a.n === 'sleep') slp = io(u); if (a.n === 'fall') fu = u; }
      const bl = (t % 2.3) < .1 ? .12 : 1, sc = tr || o.scare || fu >= 0 ? 1.3 : 1; eyes.scale.set(sc, sc * (slp > .5 ? .12 : bl), sc); pup.forEach((p, i) => p.position.x = (i ? .155 : -.155) + (tr ? .03 * Math.sin(t * 40) : .02 * Math.sin(t * 1.7)));
      arm.rotation.set(-1.75 * (1 - k), 0, .07 * Math.sin(t * 2.4) * (1 - slp) + (tr ? .16 * Math.sin(t * 52) : 0) - 1.15 * slp); arm.visible = k > .02;
      if (fu < 0) { holder.position.set(0, 0, 0); holder.rotation.set(0, 0, 0); glue(g, H); return; }
      const p = V3(0, .57, .1).applyMatrix4(H), y = p.y + 1.0 * Math.sin(Math.PI * c01(fu * 3)) * (fu < .334 ? 1 : 0) - (p.y - .25) * Math.pow(c01((fu - .2) / .8), 1.3); g.matrix.identity(); g.matrixAutoUpdate = false; g.matrixWorldNeedsUpdate = true;
      holder.position.set(p.x + .9 * Math.sin(fu * 7), y - .57, p.z + 1.6 * io(c01(fu * 2.5))); arm.rotation.set(0, 0, .9 * Math.sin(fu * 9)); } };
  },
  wig83(o = {}) {
    const root = world(), g = new THREE.Group(); root.add(g); const inn = new THREE.Group(); g.add(inn); const m = M(o.color || '#b9b9c2', { roughness: .8 });
    const a = rb(1.38, .45, 1.38, .2, m); a.position.y = .6; const b = mesh(new THREE.SphereGeometry(.42, 16, 12), m); b.position.set(0, .98, -.2); const c = rb(1.38, .75, .3, .1, m); c.position.set(0, .24, -.56); inn.add(a, b, c); for (const s of [-1, 1]) { const l = rb(.16, .5, .9, .07, m); l.position.set(s * .67, .4, -.12); inn.add(l); }
    return { obj: root, update(t, an = [], sh) { reset(root); const H = part(o, sh), a = an.find(q => q.n === 'slip'); g.visible = !!H; if (!H) return; const u = a ? c01((t - a.t0) / (a.p?.dur || .8)) : 0;
      if (!u) { inn.position.set(0, 0, 0); inn.rotation.set(0, 0, 0); glue(g, H); return; } const p = V3(0, .5, 0).applyMatrix4(H); g.matrixAutoUpdate = false; g.matrix.identity(); g.matrixWorldNeedsUpdate = true;
      const v = c01(u / .86), q = c01((u - .86) / .14); inn.rotation.set(v * 2.2 * Math.PI - .2 * Math.PI * v, 0, .3 * v); inn.position.set(p.x + 1.7 * v, p.y - .3 + 2.6 * v - (p.y + 2.3) * v * v + .3 * Math.sin(Math.PI * q), p.z + 2.0 * v); } };
  },
  lamba83(o = {}) {
    const root = world(), h = new THREE.Group(), b = new THREE.Group(); root.add(h, b); const m = M(o.color || '#1b120c', { roughness: .55 });
    if (o.hair !== false) { const top = rb(1.5, .52, 1.5, .22, m); top.position.y = .62; h.add(top); const bk = rb(1.9, 3.6, .34, .14, m); bk.position.set(0, -1.1, -.62); h.add(bk); for (const s of [-1, 1]) { const l = rb(.46, 3.3, .4, .16, m); l.position.set(s * .78, -.98, .42); l.rotation.z = s * .05; h.add(l); const w = rb(.42, .5, .44, .18, m); w.position.set(s * .9, -2.55, .42); w.rotation.z = s * .5; h.add(w); } }
    if (o.garland !== false) haar(b, .55, 1.55, .72, 1.95, 24, .14);
    return { obj: root, update(t, an, sh) { reset(root); const H = part(o, sh), U = part(o, sh, 'upper'); root.visible = !!H; if (H) { glue(h, H); glue(b, U); } } };
  },
  groom83(o = {}) {
    const root = world(), g = new THREE.Group(); root.add(g); const inn = new THREE.Group(); g.add(inn); let drops = [];
    if (o.kind === 'oil') { const gm = M('#e8b51c', { roughness: .25 }); cyl(.3, .3, .85, gm, 0, 0, 0, inn, 18); cyl(.12, .28, .25, gm, 0, .54, 0, inn, 14); cyl(.14, .14, .2, M('#1f8a3a'), 0, .74, 0, inn, 14); const lb = box(.45, .4, .02, M('#1f8a3a'), 0, 0, .3, inn); void lb; for (let i = 0; i < 2; i++) drops.push(sph(.1, M('#ffc933', { roughness: .2 }), 0, 0, 0, g, 10)); }
    else { const cm = M('#e0218a', { roughness: .4 }); const r = rb(.2, 1.5, .14, .05, cm); inn.add(r); for (let i = 0; i < 11; i++) box(.34, .05, .07, cm, .24, -.6 + i * .12, 0, inn); }
    return { obj: root, update(t, an, sh) { reset(root); const H = part(o, sh); root.visible = !!H; if (!H) return; glue(g, H);
      if (o.kind === 'oil') { inn.position.set(-1.0, 2.75, .1); inn.rotation.z = -2.0 + .08 * Math.sin(t * 5); drops.forEach((d, i) => { const u = (t * 1.6 + i * .5) % 1; d.position.set(-.2 + .1 * u, 2.4 - 1.0 * u * u, .15); d.scale.set(1, 1.3, 1); }); }
      else { const u = (t * 2.2) % 1; inn.position.set(-.62 - .12 * Math.sin(u * Math.PI * 2), 1.35 - .35 * Math.sin(u * Math.PI * 2), .2); inn.rotation.z = .12; } } };
  },
  album83(o = {}) {
    const g = new THREE.Group(), W = o.w || 7.4, H = o.h || 8.4, y0 = o.y0 ?? 1.0, pg = M('#5b2a22', { roughness: .9 }), gd = M('#e0a92a', { metalness: .35, roughness: .35 }), cy = y0 + H / 2, z = 2;
    box(14, H + 24, .1, pg, -W / 2 - 7, cy, z, g); box(14, H + 24, .1, pg, W / 2 + 7, cy, z, g); box(W, 12, .1, pg, 0, y0 - 6, z, g); box(W, 12, .1, pg, 0, y0 + H + 6, z, g);
    for (const s of [-1, 1]) { box(.32, H + .6, .3, gd, s * (W / 2 + .1), cy, z + .1, g); box(W + .5, .32, .3, gd, 0, cy + s * (H / 2 + .1), z + .1, g); for (const q of [-1, 1]) sph(.36, gd, s * (W / 2 + .1), cy + q * (H / 2 + .1), z + .15, g, 14); }
    const bd = mesh(new THREE.PlaneGeometry(26, 26), M('#c2183a', { roughness: .9 }), false); bd.position.set(0, 8, -2.4); g.add(bd); for (let i = -4; i <= 4; i++) for (let k = 0; k < 12; k++) sph(.17, M(k % 2 ? '#ffc61a' : '#ff8c1a'), i * 1.05, y0 + H - .1 - k * .3 - .3 * (i % 2), -2.1, g, 8);
    const cv = document.createElement('canvas'); cv.width = 800; cv.height = 160; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const lab = mesh(new THREE.PlaneGeometry(5.6, 1.12), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: tx, map: tx, emissiveIntensity: .9 }), false); lab.position.set(0, y0 + H + 1.15, z + .12); g.add(lab); g.traverse(q => { if (q.isMesh) q.castShadow = false; }); let done = '';
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k === done) return; done = k; c.fillStyle = '#fff6df'; c.fillRect(0, 0, 800, 160); fitText(c, [o.text || 'SHAADI'], 800, 160, { color: '#7a1424', maxSize: 110 }); tx.needsUpdate = true; } };
  },
  rajuphoto83(o = {}) {
    const g = new THREE.Group(); box(4.6, 5.8, .3, M('#6b3f1c'), 0, 0, 0, g); box(4.2, 5.4, .1, M('#e0a92a', { metalness: .3, roughness: .4 }), 0, 0, .14, g); box(3.8, 5.0, .06, M('#9fd6f2'), 0, 0, .2, g);
    const h = curl(3.0, .13, M('#1b120c')); h.position.set(0, -1.45, .4); g.add(h); for (const s of [-1, 1]) { const w = sph(.3, M('#ffffff'), s * .31, .55, .5, g, 16); w.scale.z = .5; sph(.13, M('#111'), s * .31, .55, .66, g, 10); }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const lab = mesh(new THREE.PlaneGeometry(2.8, .7), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: tx, map: tx, emissiveIntensity: .9 }), false); lab.position.set(0, -2.05, .62); g.add(lab);
    haar(g, 2.15, 3.9, .75, 2.8, 40, .24); let done = '';
    const sm = []; for (const s of [-1, 1]) { cyl(.05, .05, 1.8, M('#5a3a1e'), s * 3.0, -2.2, .4, g, 6); sph(.09, new THREE.MeshStandardMaterial({ color: '#ff5a1a', emissive: '#ff5a1a', emissiveIntensity: 1.2 }), s * 3.0, -1.28, .4, g, 8); for (let i = 0; i < 6; i++) { const q = mesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .4 }), false, false); g.add(q); sm.push([q, s, i]); } }
    return { obj: g, update(t) { for (const [q, s, i] of sm) { const u = (t * .45 + i / 6) % 1; q.position.set(s * 3.0 + .25 * Math.sin(u * 7 + i), -1.2 + 2.8 * u, .4); q.scale.setScalar(.5 + u); } const k = fontOK() ? 'f' : 'n'; if (k === done) return; done = k; c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 128); fitText(c, ['RAJU'], 512, 128, { color: '#111', maxSize: 104 }); tx.needsUpdate = true; } };
  },
  scooty83(o = {}) {
    const root = new THREE.Group(), t0g = new THREE.Group(); root.add(t0g); const s = PROPS.scooter({ color: o.color, long: o.long }).obj, S = o.s || 1.4; s.scale.setScalar(S); t0g.add(s);
    if (o.ribbon) { const rm = M('#ffd21f', { roughness: .4 }); for (const q of [-1, 1]) { const b = rb(.6, .42, .2, .1, rm); b.position.set(1.32 * S + .25, 1.75 * S, q * .34); b.rotation.set(0, Math.PI / 2, q * .35); t0g.add(b); } sph(.17, rm, 1.32 * S + .3, 1.75 * S, 0, t0g, 10); haar(t0g, 0, 0, 0, -50, 1, .01); }
    return { obj: root, update(t, an = [], sh) { const A = o.on && sh?.actors?.[o.on]; if (A) { const r = A.c.root; root.position.set(r.position.x + (o.dx ?? .77) * (o.flip ? -1 : 1), 0, r.position.z); root.rotation.y = o.flip ? Math.PI : 0; }
      const a = an.find(q => q.n === 'tip'); if (a) { const u = c01((t - a.t0) / (a.p?.dur || .45)), b = u < .75 ? Math.pow(u / .75, 2) : 1 - .08 * Math.sin(Math.PI * (u - .75) / .25); t0g.rotation.x = (t < a.t0 ? 0 : b) * (o.tipTo ?? 1.35); t0g.position.x = (t < a.t0 ? 0 : 1) * .9 * io(u) * (o.push ?? 1); t0g.position.y = .3 * (t < a.t0 ? 0 : b); } } };
  },
});
export {};
