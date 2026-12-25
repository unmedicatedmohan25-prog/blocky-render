// Ep 85 "Papa ki height" props. All followers read the actors' matrices every frame (deterministic, safe for chunked renders).
// ride85  : shoulder ride. o.rider (cast key used ONLY in ride shots: its own legs are hidden and replaced by bent ones), o.on (carrier).
//           Without anims the rider sits on the shoulders for the whole shot. anim ("lift", at, {dur}): stands at its own `at`, then hops up and over.
//           Contact points: rider's legs frame the head, shins hang flat on the chest beside the carrier's forward arms (pose aL/aR [-.8,0,0]).
// board85 : wooden door frame with two height marks (ME red, left jamb / PAPA blue, right jamb). o.me / o.papa = actor sizes, anim ("set", at, {me, papa, dur}).
//           Mark height = the real head top of an actor of that size. Every set leaves a pencil line at the old height.
// inch85  : white chip that pops beside a head. o.follow, o.text, o.up (green arrow up / red arrow down), o.dx. anim ("pop", at, {dur}).
// cuffs85 : trouser hems that roll up. o.on, o.n0 (rolled bands at start), anim ("fold", at, {dur}) adds one band each.
// mela85  : fair backdrop: turning ferris wheel (o.R, o.wx, o.wz), striped stalls, string lights, balloons. o.back = no stalls row.
// burst85 : firework bursts. o.list [[t, x, y, z, color, size], ...] (t = seconds from o.t0 anim "go").
// flood85 : knee-deep street water with moving ripples, ring splashes round o.on's legs. o.y level.
// back85  : back of the old photo, papa's handwriting is drawn stroke by stroke. o.lines [...], anim ("write", at, {i, dur}).
// tiffin85: steel 3-tier tiffin with a clip handle. holdable. trunk85: open tin trunk.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, fitText, tex } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
const back = u => { const a = 1.7; return 1 + (a + 1) * Math.pow(u - 1, 3) + a * Math.pow(u - 1, 2); };
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const world = () => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.updateMatrix = () => {}; g.matrix.identity(); return g; };
const reset = g => { g.matrix.identity(); g.matrixWorldNeedsUpdate = true; };
const act = (sh, n) => sh?.actors?.[n]?.c;
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const lit = (tx, I = .95) => new THREE.MeshStandardMaterial({ color: '#000', map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: I, roughness: 1 });   // unlit board (daylight never washes it out)
function label(w, h, text, col, px = 220) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px); const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const m = mesh(new THREE.PlaneGeometry(w, h), lit(tx), false); let key = '';
  m.userData.draw = () => { const k = fontOK() ? 'f' : 'n'; if (k === key) return; key = k; const W = cv.width, H = cv.height; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = col; c.lineWidth = H * .13; c.strokeRect(0, 0, W, H); fitText(c, [text], W, H, { color: '#111', maxSize: H * .66 }); tx.needsUpdate = true; };
  return m;
}
export const HEADTOP = 5.4;
// ---- single-stroke handwriting: [advance, svg path] on baseline 0, x-height ~40, ascender ~74
const GL = {
  a: [38, 'M26,-32 C10,-44 0,-24 4,-8 C8,6 22,0 27,-14 L28,-36 C26,-14 26,-2 36,-1'], b: [37, 'M6,-74 L5,-4 M5,-14 C10,-40 32,-38 31,-18 C30,4 10,4 5,-8'],
  c: [32, 'M28,-32 C16,-44 2,-30 4,-14 C6,2 20,2 30,-7'], d: [39, 'M28,-30 C12,-44 0,-24 4,-8 C9,5 24,-2 28,-16 M30,-74 C28,-40 27,-10 36,-1'],
  e: [33, 'M5,-20 C20,-18 30,-24 27,-34 C22,-44 4,-38 4,-18 C4,2 20,3 31,-7'], g: [35, 'M27,-32 C12,-44 0,-26 4,-12 C8,2 22,-2 27,-16 M29,-37 C28,-10 30,10 24,22 C16,32 2,26 3,16'],
  h: [35, 'M6,-74 L5,0 M5,-18 C12,-40 28,-42 28,-24 L28,-1'], i: [17, 'M8,-36 L8,-6 C8,0 12,0 16,-3 M8,-52 L9,-50'], j: [20, 'M12,-36 C12,-6 14,16 8,22 C2,27 -4,22 -4,16 M12,-52 L13,-50'],
  k: [33, 'M6,-74 L5,0 M28,-38 L7,-16 L30,0'], l: [18, 'M7,-74 C6,-40 5,-10 8,-4 C10,1 14,0 17,-3'], m: [52, 'M5,-37 L5,0 M5,-20 C11,-40 25,-42 25,-24 L25,0 M25,-20 C31,-40 45,-42 45,-24 L46,-1'],
  n: [34, 'M5,-37 L5,0 M5,-18 C12,-40 27,-42 27,-24 L28,-1'], o: [36, 'M18,-38 C2,-38 0,-2 17,-1 C34,0 34,-38 16,-38'], p: [36, 'M5,-37 L5,26 M5,-18 C10,-42 32,-40 31,-18 C30,3 10,4 5,-8'],
  r: [27, 'M5,-37 L5,0 M5,-18 C9,-36 17,-40 25,-35'], s: [30, 'M25,-34 C16,-42 4,-36 7,-27 C10,-19 27,-20 25,-8 C22,3 8,2 3,-5'], t: [27, 'M13,-62 C12,-30 10,-8 14,-3 C17,1 22,0 25,-4 M3,-38 L24,-39'],
  u: [36, 'M5,-37 C4,-10 6,0 16,-1 C24,-2 27,-14 27,-37 C26,-14 27,-2 34,-1'], M: [57, 'M5,0 L9,-66 L27,-20 L46,-67 L50,0'], B: [44, 'M7,-66 L6,0 M7,-66 C40,-72 38,-36 9,-36 C46,-38 44,4 6,0'],
  A: [47, 'M3,0 L24,-68 L44,0 M11,-24 L37,-25'], P: [40, 'M7,-66 L6,0 M7,-66 C42,-74 42,-28 8,-30'], 1: [27, 'M6,-52 L18,-66 L17,0'], 3: [39, 'M6,-60 C24,-74 38,-50 17,-37 C44,-36 34,8 5,-6'],
  '-': [36, 'M4,-22 L28,-23'], ',': [16, 'M7,-4 L4,10'], '.': [14, 'M6,-3 L7,-1'], ' ': [22, ''],
};
const LEN = {}; const glen = ch => LEN[ch] ??= (() => { if (!GL[ch]?.[1]) return 0; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', GL[ch][1]); return p.getTotalLength(); })();
const P2 = {}; const p2d = ch => P2[ch] ??= new Path2D(GL[ch][1]);
const tw = s => [...s].reduce((a, ch) => a + (GL[ch]?.[0] ?? 22), 0);
// draws the first k (0..1) of a line of handwriting
function hand(c, s, x, y, sc, k, col) {
  const tot = [...s].reduce((a, ch) => a + glen(ch), 0); let left = tot * k; c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = col; c.lineWidth = 6.5; c.lineCap = c.lineJoin = 'round';
  for (const ch of s) { const L = glen(ch); if (left <= 0) break; if (L) { c.setLineDash(left >= L ? [] : [left, 1e4]); if (left >= L || !GL[ch][1].slice(1).includes('M')) c.stroke(p2d(ch)); else { let r = left; for (const seg of GL[ch][1].split(/(?=M)/)) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', seg); const l = e.getTotalLength(); c.setLineDash(r >= l ? [] : [Math.max(.01, r), 1e4]); if (r > 0) c.stroke(new Path2D(seg)); r -= l; } } left -= L; } c.translate(GL[ch]?.[0] ?? 22, 0); }
  c.restore();
}
Object.assign(PROPS, {
  ride85(o = {}) {
    const root = world(), L = new THREE.Group(); root.add(L); let built = null; const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = V3(), sc = V3(), sp = V3();
    // legs in carrier-scale units, origin = the seat (behind the head, `up` above the shoulder shelf so a small rider still looks over the head)
    const build = (spec, zs, up) => { while (L.children.length) L.remove(L.children[0]); const pm = M(spec.pants), sm = M(spec.shoes);
      const bar = rb(1.9, .34, .5, .08, pm); bar.position.set(0, .17, 0); L.add(bar); const front = zs + .72, len = Math.hypot(front, up), tilt = Math.atan2(up, front);
      for (const s of [-1, 1]) { const th = rb(.35, .34, len + .3, .08, pm); th.position.set(s * .8, .17 - up / 2, front / 2); th.rotation.x = tilt; L.add(th);
        const shn = rb(.35, 1.1, .36, .08, pm); shn.position.set(s * .8, -.21 - up, front); L.add(shn); const so = rb(.37, .22, .6, .08, sm); so.position.set(s * .8, -.83 - up, front + .1); L.add(so);
        for (let i = 0; i < (o.cuffs || 0); i++) { const k = rb(.42 + .02 * (i % 2), .15, .43 + .02 * (i % 2), .05, M(i % 2 ? '#6b452b' : '#94694a', { roughness: .95 })); k.position.set(s * .8, -.66 - up + i * .135, front); L.add(k); } }
      L.traverse(m => { if (m.isMesh) m.castShadow = true; }); };
    return { obj: root, update(t, an = [], sh) {
      reset(root); const C = act(sh, o.on), R = act(sh, o.rider); L.visible = false; if (!C || !R) return; const a = an.find(x => x.n === 'lift'), u = a ? c01((t - a.t0) / (a.p?.dur || .8)) : 1;
      const own = u < .3; R.legL.visible = R.legR.visible = own; if (u <= 0) return; const S = C.root.scale.x, s = R.root.scale.x, zs = .74 + .5 * s / S;
      const up = Math.max(0, 1.5 - 2 * s / S), key = zs.toFixed(3) + up.toFixed(3); if (built !== key) { built = key; build(R.spec, zs, up); }
      C.root.updateMatrixWorld(true); C.upper.matrixWorld.decompose(p0, q1, sc); sp.set(0, 2.05 + up, -zs).applyMatrix4(C.upper.matrixWorld);
      const hip = R.hips.position.y * s, feet = R.root.position.clone(); q0.copy(R.root.quaternion); const UP = V3(0, 1, 0);
      let pos = sp, q = q1; if (u < 1) { const h0 = feet.y + hip, top = sp.y + 2.2 * S, kx = io(c01((u - .18) / .5)), y = u < .5 ? lerp(h0, top, io(c01(u / .48))) : lerp(top, sp.y, Math.pow(c01((u - .62) / .38), 1.6)); pos = V3(lerp(feet.x, sp.x, kx), y, lerp(feet.z, sp.z, kx)); q = q0.clone().slerp(q1, io(c01(u / .7))); }
      else { const v = a ? (t - a.t0 - (a.p?.dur || .8)) : 9; if (v < .3) pos = sp.clone().addScaledVector(UP, .06 * S * Math.sin(Math.PI * v / .3)); }
      R.root.quaternion.copy(q); R.root.position.copy(pos).addScaledVector(V3(0, 1, 0).applyQuaternion(q), -hip + .02 * S); R.root.updateMatrixWorld(true);
      L.visible = R.root.visible && !own; L.position.copy(pos); L.quaternion.copy(q); L.scale.setScalar(S); } };
  },
  board85(o = {}) {
    const g = new THREE.Group(); if (o.at) g.position.set(...o.at); const H = o.h || 7.4, wd = M('#9a5f33', { roughness: .8 }), wl = M('#c58a52', { roughness: .8 });
    for (const s of [-1, 1]) { const j = rb(.95, H, .4, .06, wl); j.position.set(s * 1.25, H / 2, 0); g.add(j); for (let y = 1; y < H - .3; y += .25) { const big = Math.abs(y % 1) < .01; box(big ? .34 : .2, .035, .02, M('#5a3418'), s * (1.7 - (big ? .17 : .1)), y, .21, g).castShadow = false; } }
    const lin = rb(3.7, .7, .5, .08, wd); lin.position.set(0, H + .3, 0); g.add(lin); box(1.6, H, .16, M('#1f7a8c', { roughness: .7 }), 0, H / 2, -.1, g); for (const y of [2, 4.6]) box(1.1, 1.9, .06, M('#2a93a8', { roughness: .7 }), 0, y, 0, g); sph(.12, M('#ffd24a', { metalness: .5, roughness: .3 }), .55, 3.2, .06, g, 12);
    const pen = []; for (let i = 0; i < 24; i++) { const p = box(.8, .05, .02, M('#3a2616'), 0, 0, .215, g); p.castShadow = false; p.visible = false; pen.push(p); }
    const mk = (s, txt, col) => { const k = new THREE.Group(); g.add(k); const lb = label(1.5, .62, txt, col); lb.position.set(0, .02, .34); k.add(lb); const ln = new THREE.Mesh(new THREE.BoxGeometry(1.7, .11, .06), basic(col)); ln.position.set(s * 1.4, 0, .27); k.add(ln); k.position.x = s * 1.05; k.userData.lb = lb; return k; };
    const A = mk(-1, 'ME', '#e3182d'), B = mk(1, 'PAPA', '#1f6fe0');
    return { obj: g, update(t, an = []) {
      let me = o.me ?? .5, pa = o.papa ?? 1.1, n = 0, pu = 0; pen.forEach(p => p.visible = false); const put = (s, v) => { const p = pen[n++]; if (p) { p.visible = true; p.position.set(s * 1.25, v * HEADTOP, .215); } };
      for (const v of o.old || []) { put(-1, v[0]); put(1, v[1]); }
      for (const a of an) { if (a.n !== 'set' || t < a.t0) continue; const u = c01((t - a.t0) / (a.p.dur || .6)); put(-1, me); put(1, pa); me = lerp(me, a.p.me ?? me, io(u)); pa = lerp(pa, a.p.papa ?? pa, io(u)); if (u < 1) pu = Math.sin(Math.PI * u); }
      A.position.y = me * HEADTOP; B.position.y = pa * HEADTOP; for (const k of [A, B]) { k.scale.setScalar(1 + .12 * pu); k.userData.lb.userData.draw(); } } };
  },
  inch85(o = {}) {
    const g = new THREE.Group(), i = new THREE.Group(); g.add(i); const col = o.up ? '#19b34a' : '#e3182d', w = o.w || 2.3; const lb = label(w, .82, o.text || '+1 INCH', col); lb.position.x = .3; i.add(lb);
    const ar = new THREE.Mesh(new THREE.ConeGeometry(.42, .62, 3), basic(col)); ar.scale.z = .3; ar.position.set(-w / 2 - .2, .12 * (o.up ? 1 : -1), .02); if (!o.up) ar.rotation.z = Math.PI; i.add(ar); const st = new THREE.Mesh(new THREE.BoxGeometry(.24, .5, .1), basic(col)); st.position.set(-w / 2 - .2, -.4 * (o.up ? 1 : -1), .02); i.add(st);
    const p = V3();
    return { obj: g, update(t, an = [], sh) { lb.userData.draw(); const a = an.find(x => x.n === 'pop'); g.visible = !!a && t >= a.t0 && t < a.t0 + (a.p?.dur || 1.2); if (!g.visible) return; const v = t - a.t0, D = a.p?.dur || 1.2, C = act(sh, o.follow); if (C) { C.root.updateMatrixWorld(true); p.set(0, .7, 0); C.neck.localToWorld(p); g.position.set(p.x + (o.dx ?? 2.4), p.y + (o.dy ?? 0) + (o.up ? 1 : -1) * .5 * io(c01(v / D)), p.z + (o.dz ?? .8)); }
      i.scale.setScalar((o.s ?? 1) * Math.max(.001, back(c01(v / .22)) * (1 - io(c01((v - D + .18) / .18))))); } };
  },
  cuffs85(o = {}) {
    const root = world(), L = []; const m1 = M(o.color || '#94694a', { roughness: .95 }), m2 = M(o.color2 || '#6b452b', { roughness: .95 });
    for (const k of ['legL', 'legR']) { const g = new THREE.Group(); g.matrixAutoUpdate = false; root.add(g); const bs = []; for (let i = 0; i < 6; i++) { const b = rb(1.16 + .05 * (i % 2), .27, 1.16 + .05 * (i % 2), .1, i % 2 ? m2 : m1); b.position.y = -1.5 + i * .24; g.add(b); bs.push(b); } L.push([k, g, bs]); }
    return { obj: root, update(t, an = [], sh) { reset(root); const C = act(sh, o.on); root.visible = !!C && C.root.visible; if (!C) return; C.root.updateMatrixWorld(true); let n = o.n0 ?? 0; for (const a of an) if (a.n === 'fold' && t >= a.t0) n += io(c01((t - a.t0) / (a.p?.dur || .4)));
      for (const [k, g, bs] of L) { g.visible = C[k].visible; g.matrix.copy(C[k].matrixWorld); g.matrixWorldNeedsUpdate = true; bs.forEach((b, i) => { const v = c01(n - i); b.visible = v > .01; b.scale.set(.86 + .14 * v, Math.max(.05, v), .86 + .14 * v); }); } } };
  },
  mela85(o = {}) {
    const g = new THREE.Group(), R = o.R || 8, wh = new THREE.Group(), cy = o.cy || R + 2.2, wx = o.wx ?? 0, wz = o.wz ?? -20; wh.position.set(wx, cy, wz); g.add(wh); const st = M('#f4f4f4', { roughness: .5 }), C = ['#ff3b4e', '#ffd21f', '#22b8ff', '#ff7ac2', '#35c759', '#ff8c1a', '#a06bff', '#19d3c5'], N = 10, cabs = [];
    const bulbs = C.map(c => basic(c));
    for (const z of [-.8, .8]) { const r1 = mesh(new THREE.TorusGeometry(R, .16, 8, 60), M('#ff4f7b', { roughness: .4 })); r1.position.z = z; wh.add(r1); const r2 = mesh(new THREE.TorusGeometry(R * .55, .09, 6, 48), st); r2.position.z = z; wh.add(r2); for (let i = 0; i < N; i++) { const s = box(.14, R, .14, st, 0, 0, 0, wh); const a = i / N * Math.PI * 2; s.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, z); s.rotation.z = a + Math.PI / 2; } }
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), bulbs[i % 8]); b.position.set(Math.cos(a) * R, Math.sin(a) * R, 1.05); wh.add(b); }
    const hub = cyl(.7, .7, 2.4, M('#ffd21f', { roughness: .4 }), 0, 0, 0, wh, 20); hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < N; i++) { const c = new THREE.Group(); g.add(c); const m = M(C[i % 8], { roughness: .5 }); const b = rb(1.7, 1.0, 1.3, .2, m); b.position.y = -1.3; c.add(b); const rf = mesh(new THREE.ConeGeometry(1.15, .6, 8), M('#ffffff')); rf.position.y = .25; c.add(rf); for (const s of [-.7, .7]) box(.08, 1.4, .08, st, s, -.5, 0, c); cabs.push(c); }
    for (const s of [-1, 1]) for (const z of [-1.6, 1.6]) { const l = box(.4, cy * 1.06, .4, M('#4a6cf0', { roughness: .5 }), wx + s * cy * .2, cy / 2, wz + z, g); l.rotation.z = s * .38 * .55 * 2 * .48; }
    // stalls with striped awnings
    if (!o.back) { const r = rng(o.seed || 5); const X = o.stalls || [-15, -9.5, 9.5, 15]; X.forEach((x, i) => { const h = new THREE.Group(); h.position.set(x, 0, o.sz ?? -11); h.rotation.y = x < 0 ? .25 : -.25; g.add(h); const a = C[i % 8]; box(4.6, 1.5, 1.6, M(C[(i + 3) % 8], { roughness: .8 }), 0, .75, 0, h); for (const s of [-2.2, 2.2]) box(.18, 5, .18, M('#7a4a2a'), s, 2.5, .7, h); box(4.6, 4.8, .15, M('#fff0cf'), 0, 2.4, -1, h);
      for (let k = 0; k < 8; k++) { const p = box(.62, .1, 2.6, M(k % 2 ? '#ffffff' : a, { roughness: .8 }), -2.17 + k * .62, 5.1, .5, h); p.rotation.x = .3; } for (let k = 0; k < 6; k++) sph(.22 + .1 * r(), M(C[(k + i) % 8], { roughness: .3 }), -1.8 + k * .72, 1.75, .1, h, 10); }); }
    // string lights
    const zs = o.lz || [-6, 0]; for (const z of zs) for (const s of [-1, 1]) for (let i = 0; i <= 16; i++) { const u = i / 16, x = s * (1 + 15 * u), b = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), bulbs[(i + (s > 0 ? 3 : 0)) % 8]); b.position.set(x, (o.ly || 10.5) - 2.2 * Math.sin(Math.PI * ((u * 2) % 1)), z); g.add(b); }
    // balloons bunch
    const bal = new THREE.Group(); bal.position.set(o.bx ?? -7.4, 0, o.bz ?? -7); g.add(bal); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .35 + .16 * (i % 4); const b = sph(.52, M(C[i % 8], { roughness: .25 }), Math.cos(a) * q * 2, 7.6 + .75 * (i % 3), Math.sin(a) * q * 1.6, bal, 16); b.scale.y = 1.2; } cyl(.05, .05, 7, M('#e8e8e8'), 0, 3.6, 0, bal, 6);
    return { obj: g, update(t) { const a0 = t * .22 + (o.ph || 0); wh.rotation.z = a0; cabs.forEach((c, i) => { const a = a0 + i / N * Math.PI * 2; c.position.set(wx + Math.cos(a) * R, cy + Math.sin(a) * R, wz); c.rotation.z = .07 * Math.sin(t * 1.6 + i); }); bal.rotation.z = .02 * Math.sin(t * 1.3); } };
  },
  burst85(o = {}) {
    const g = new THREE.Group(), B = (o.list || []).map(([t0, x, y, z, c, s = 4], k) => { const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); const m = basic(c), P = [], r = rng(k * 77 + 3); for (let i = 0; i < 80; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(.27, 6, 5), i % 5 ? m : basic('#fff6d0')); const th = r() * 6.283, ph = Math.acos(2 * r() - 1); p.userData.d = V3(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph) * .5).multiplyScalar(s * (.75 + .3 * r())); q.add(p); P.push(p); } const tr = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), basic('#ffe9a0')); g.add(tr); return { t0, q, P, tr, x, y, z }; });
    return { obj: g, update(t, an = []) { const a = an.find(x => x.n === 'go'), T0 = a ? a.t0 : 1e9; for (const b of B) { const v = t - T0 - b.t0; b.tr.visible = v > -.6 && v < 0; if (b.tr.visible) b.tr.position.set(b.x, b.y * (.45 + .55 * io(1 + v / .6)), b.z); b.q.visible = v >= 0 && v < 1.6; if (!b.q.visible) continue; const e = 1 - Math.pow(1 - c01(v / 1.0), 3); for (const p of b.P) { p.position.copy(p.userData.d).multiplyScalar(e); p.position.y -= 1.5 * v * v; p.scale.setScalar(Math.max(.01, 1.15 * (1 - c01((v - .5) / 1.1)))); } } } };
  },
  flood85(o = {}) {
    const g = new THREE.Group(), Y = o.y ?? .8, geo = new THREE.PlaneGeometry(46, 30, 46, 30), w = mesh(geo, new THREE.MeshStandardMaterial({ color: o.color || '#5f8fa3', roughness: .18, metalness: .1, transparent: true, opacity: .86, flatShading: true }), false, true); w.rotation.x = -Math.PI / 2; w.position.y = Y; g.add(w); const P = geo.attributes.position, B = P.array.slice();
    const rings = []; for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 6, 40), new THREE.MeshBasicMaterial({ color: '#e9f8ff', transparent: true })); r.rotation.x = Math.PI / 2; g.add(r); rings.push(r); } const drops = []; for (let i = 0; i < 18; i++) { const d = sph(.1, M('#dff4ff', { roughness: .2 }), 0, 0, 0, g, 6); drops.push(d); }
    const spl = []; for (let i = 0; i < 60; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(.12, .2, 12), new THREE.MeshBasicMaterial({ color: '#e9f8ff', transparent: true, opacity: .7 })); r.rotation.x = -Math.PI / 2; g.add(r); spl.push(r); } const R = rng(8), sp = spl.map(() => [(R() - .5) * 20, (R() - .5) * 16 + 4, R()]);
    return { obj: g, update(t, an, sh) { for (let i = 0; i < P.count; i++) { const x = B[i * 3], y = B[i * 3 + 1]; P.array[i * 3 + 2] = .07 * Math.sin(x * 1.3 + t * 2.4) + .06 * Math.sin(y * 1.7 - t * 2.0 + x * .5); } P.needsUpdate = true; geo.computeVertexNormals(); const C = act(sh, o.on); const x = C ? C.root.position.x : 0, z = C ? C.root.position.z : 0;
      rings.forEach((r, i) => { const u = (t * .9 + i / 5) % 1; r.visible = !!C; r.position.set(x, Y + .06, z); r.scale.set(1.2 + 2.6 * u, 1.0 + 2.0 * u, 1); r.material.opacity = .75 * (1 - u); }); const st = (t * 3.4) % 1, k = Math.floor(t * 3.4) % 2 ? 1 : -1; drops.forEach((d, i) => { d.visible = !!C; const a = i * 2.4, v = .7 + .5 * ((i * .37) % 1); d.position.set(x + k * .5 + Math.cos(a) * v * st * 1.5, Y + 2.6 * v * st - 3.6 * st * st, z + .7 + Math.sin(a) * v * st); });
      spl.forEach((r, i) => { const [a, b, ph] = sp[i], u = (t * 1.8 + ph) % 1; r.position.set(a, Y + .09, b); r.scale.setScalar(.6 + 2.2 * u); r.material.opacity = .6 * (1 - u); }); } };
  },
  back85(o = {}) {
    const g = new THREE.Group(); if (o.at) g.position.set(...o.at); g.scale.setScalar(o.scale ?? 1); const W = 900, H = 1100, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const pg = document.createElement('canvas'); pg.width = W; pg.height = H; { const k = pg.getContext('2d'), r = rng(12); k.fillStyle = '#f3e4c2'; k.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { k.fillStyle = `rgba(150,105,50,${.02 + .05 * r()})`; k.beginPath(); k.arc(r() * W, r() * H, 4 + 26 * r(), 0, 7); k.fill(); } const gr = k.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 760); gr.addColorStop(0, 'rgba(120,70,20,0)'); gr.addColorStop(1, 'rgba(120,70,20,.42)'); k.fillStyle = gr; k.fillRect(0, 0, W, H); k.strokeStyle = 'rgba(120,80,40,.3)'; k.lineWidth = 3; k.beginPath(); k.moveTo(W * .5, 0); k.lineTo(W * .5 + 8, H); k.stroke(); }
    const bk = rb(5.7, 6.9, .1, .04, M('#fffaf0')); bk.position.z = -.08; g.add(bk); g.add(mesh(new THREE.PlaneGeometry(5.4, 6.6), lit(tx, .92), false)); const LN = o.lines || []; let key = null;
    return { obj: g, update(t, an = []) { const K = LN.map((_, i) => { if (LN[i].done) return 1; const a = an.find(x => x.n === 'write' && x.p.i === i); return a && t >= a.t0 ? c01((t - a.t0) / (a.p.dur || .8)) : 0; }); const k = K.map(v => v.toFixed(3)).join(); if (k === key) return; key = k; c.drawImage(pg, 0, 0);
      LN.forEach((l, i) => { if (!K[i]) return; const sc = l.sc || 1.75, w = tw(l.t) * sc, x = l.x ?? 70, y = l.y ?? 170 + i * 170; const ss = w > W - x - 50 ? sc * (W - x - 50) / w : sc; hand(c, l.t, x, y, ss, K[i], l.col || '#1b2a7a'); }); tx.needsUpdate = true; } };
  },
  tiffin85(o = {}) {
    const g = new THREE.Group(), i = new THREE.Group(); g.add(i); i.scale.setScalar(o.s ?? 1); const st = M('#e3e9ee', { metalness: .35, roughness: .28 }), dk = M('#9aa6b0', { metalness: .5, roughness: .3 }); if (o.at) g.position.set(...o.at);
    for (let k = 0; k < 3; k++) { cyl(.62, .62, .5, st, 0, .27 + k * .54, 0, i, 28); cyl(.65, .65, .06, dk, 0, .52 + k * .54, 0, i, 28); } const lid = mesh(new THREE.SphereGeometry(.62, 24, 10, 0, 7, 0, Math.PI / 2), st); lid.scale.y = .3; lid.position.y = 1.63; i.add(lid); for (const s of [-1, 1]) box(.08, 1.75, .22, dk, s * .69, .9, 0, i); const h = mesh(new THREE.TorusGeometry(.69, .06, 8, 24, Math.PI), dk); h.position.y = 1.75; h.scale.y = .62; i.add(h);
    return { obj: g, hold: { pos: [0, -.1 - 2.2 * (o.s ?? 1) + .1, .1], rot: [0, 0, 0] }, update(t, an = []) { if (g.parent && !g.parent.isScene) { /* held: hang straight down */ g.parent.updateWorldMatrix(true, false); const q = new THREE.Quaternion(); g.parent.getWorldQuaternion(q).invert(); const e = new THREE.Euler(0, 0, 0); void e; g.quaternion.copy(q); const v = V3(0, -2.15 * (o.s ?? 1), 0).applyQuaternion(q); g.position.set(v.x, v.y - .05, v.z + .25); } } };
  },
  trunk85(o = {}) {
    const g = new THREE.Group(), m = M('#c2342b', { roughness: .5 }), b = M('#e8c04a', { metalness: .4, roughness: .4 }); box(3.6, 1.5, 2.2, m, 0, .75, 0, g); const l = new THREE.Group(); l.position.set(0, 1.5, -1.1); l.rotation.x = -1.15; g.add(l); box(3.6, .4, 2.2, m, 0, .2, 1.1, l); for (const s of [-1.3, 1.3]) { box(.22, 1.52, 2.24, b, s, .75, 0, g); box(.22, .44, 2.24, b, s, .2, 1.1, l); } box(3.3, .06, 1.9, M('#2b1a12'), 0, 1.49, 0, g); for (let i = 0; i < 4; i++) box(.7, .1, .9 + .1 * i, M(['#fff3d6', '#5fc4e8', '#ffd21f', '#e86a92'][i]), -1.2 + i * .8, 1.55, .1, g).rotation.y = .2 * i; return { obj: g };
  },
});
// maidan85: open fairground (night or day): sandy ground, far house silhouettes with lit windows, the mela built in. opts = mela85 opts.
SETS.maidan85 = function (o = {}) {
  const g = new THREE.Group(); const gr = mesh(new THREE.PlaneGeometry(700, 700), M('#ffffff', { map: tex('dirt', 60), color: o.ground || '#ecca92', roughness: 1 }), false, true); gr.rotation.x = -Math.PI / 2; g.add(gr);
  const r = rng(31), C = ['#e86a92', '#3fb8b0', '#f2c14e', '#4a7fd6', '#f28c38', '#a8c94a', '#c77dd6']; for (let i = 0; i < 17; i++) { const a = -1.25 + 2.5 * i / 16, R = 62 + 8 * r(), h = 9 + 9 * r(), w = 8 + 3 * r(); const b = new THREE.Group(); b.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R + 8); b.rotation.y = -a; g.add(b); box(w, h, 6, M(C[i % 7], { roughness: .9 }), 0, h / 2, 0, b); for (let k = 0; k < 6; k++) if (r() < .7) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), basic('#ffdf8a')); q.position.set(-w / 2 + 1.6 + (k % 3) * 2.4, 3.2 + 4 * (k / 3 | 0), 3.05); b.add(q); } }
  const m = PROPS.mela85(o); g.add(m.obj);
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 2] } }, walkZone: { x: [-14, 14], z: [-9, -4] }, crowd: { center: [0, 0, -2], yaw: 180 }, setMood() { }, update(t) { m.update(t); }, nightLight: { pos: [0, 12, 12], color: '#f4ecff', intensity: 32 } };
};
export {};
