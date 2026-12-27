// "Mummy Ne Kaha Tha" series kit (built by M1 "76 mnkt tarbooz", 20 Dec 2026). M2-M5 ADD their episode props at the bottom.
// ACTION
//  wag         : mummy finger-wag (right arm raised, forearm swings side to side, little head shake). cast do:{do:'wag',at,dur}
// FX / GRAPHICS
//  mnktstamp   : the series "MUMMY NE KAHA THA" red rubber-stamp graphic. Screen-locked (rides the camera, any `at`).
//                anim slam {dur:.14} (big -> slams to size, shakes), lives o.life s (1.4) then fades. o.y screen pos (-1..1, .38),
//                o.lines (['MUMMY NE','KAHA THA']), o.rot deg (0), o.w fraction of frame width (.84). Pair with sfx 'mnkt_stamp'.
//                anim stay = already stamped from t0 (no slam), lives o.life (.5) then fades: carry the stamp over a cut into the next shot.
//  mnktburst   : particle burst. o.kind 'leaves'|'sparkle'|'seeds'|'dust'|'shreds'|'ice'|'splat' (M2) (o.color for shreds/dust), o.n (26), o.life (1.0),
//                o.spread (1), o.on cast name (bursts from that actor's belly; o.dy/o.dz offset in torso units) else at `at`.
//                anim pop at t0.
// FOLLOW PROPS (o.on = cast name, ride the actor's torso)
//  tarbooztree : stage o.stage 'none'|'sprout'|'tree' at start; anims sprout {dur} (navel leaf pops), grow {dur} (shirt rips, full tree with
//                watermelons pops out of the belly, canopy above the head, trunk off to the right so the face stays clear).
//                o.skin / o.shirt (ripped-shirt belly patch), o.melons (6).
//  aamstump    : papa's opened shirt (o.shirt flaps, o.skin chest) with a 1994 mango-tree stump + tag. anim open {dur} swings the flaps
//                open (closed before; no anim = open). o.tag ('1994').
// HOLDABLES
//  tarboozslice: watermelon wedge (red, rind, black seeds).   jhaari: green watering can, o.pour = water stream on.   aari: hand saw.
// PROPS
//  tarbooz     : whole watermelon (o.r .55; o.cut = cut half showing red).  tarboozthela: wooden cart piled with watermelons + board
//                o.lines (['TAAZA TARBOOZ','BETE KE PET SE','₹40 KILO']); handles at -z, board faces +z, bed top y 2.3.
// SETS (dressed wrappers over existing sets; every base opt still works)
//  mnkt_ghar   : living_room room2 + softLight, dressed: family photo, wall clock, calendar, toran over the window, fridge, matka plant,
//                dining table (opts.table !== false) at [4.5,0,3.5] (top y 2.55) with opts.tarbooz on it. Room x -14..14, z -7..17, ceil 9.
//  mnkt_school : classroom closed (board text opts.board), dressed: alphabet + hindi charts on the side walls, wall clock, gamla plants.
//  mnkt_clinic : clinic with the ceiling hot-spot tamed (ceiling planes matte, high lights x.45). Same spots as clinic.
//  mnkt_gali   : gali (GVN colours, bunting) + extra flag bunting, matka plants by doors, a "GALI NO. 4" sign.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import './props90.js';   // eps 90 + 91
import { ACTIONS } from './poses.js';
import { M, mesh, box, cyl, sph, rng, fitText, canvasTex } from './util.js';

const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const clamp01 = x => Math.min(1, Math.max(0, x));
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
// put group g on actor A's torso frame (upper group): g's children are authored in torso-local units
function onTorso(g, A) {
  const u = A.c.upper; u.updateMatrixWorld(true); const P = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); u.matrixWorld.decompose(P, q, s);
  g.position.copy(toLocal(g, P)); const pq = new THREE.Quaternion(); g.parent?.getWorldQuaternion(pq); g.quaternion.copy(pq.invert().multiply(q)); g.scale.copy(s);
  g.visible = A.c.root.visible;
}
// text board redrawn once the series font is ready
function board(w, h, draw, { px = 256, both = false, basic = false } = {}) {
  const cw = Math.round(px * w / h), ch = px; const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const mat = basic ? new THREE.MeshBasicMaterial({ map: tx, side: both ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tx, roughness: .75, side: both ? THREE.DoubleSide : THREE.FrontSide });
  const m = mesh(new THREE.PlaneGeometry(w, h), mat, false, true); let drawn = '';
  const refresh = () => { const k = fontOK() ? 'f' : 'n'; if (k === drawn) return; c.clearRect(0, 0, cw, ch); draw(c, cw, ch); tx.needsUpdate = true; drawn = k; };
  refresh(); return { m, refresh };
}
const FT = (c, lines, w, h, o = {}) => fitText(c, lines, w, h, { font: "'BS Black'", ...o });
let _melonTex = null;
function melonTex() {
  if (!_melonTex) _melonTex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#3f9a3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f5e22';
    for (let i = 0; i < 10; i++) { c.beginPath(); const x = i * w / 10; c.moveTo(x, 0); for (let y = 0; y <= h; y += 8) c.lineTo(x + Math.sin(y * .15 + i) * 4 + 6, y); for (let y = h; y >= 0; y -= 8) c.lineTo(x + Math.sin(y * .15 + i) * 4 - 6, y); c.fill(); } });
  return _melonTex;
}
function melon(r, parent, x = 0, y = 0, z = 0) { const m = sph(r, new THREE.MeshStandardMaterial({ map: melonTex(), roughness: .55 }), x, y, z, parent, 20); m.scale.set(1.25, 1, 1); return m; }
function halfMelon(r, parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const sh = mesh(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: melonTex(), roughness: .55, side: THREE.DoubleSide })); sh.rotation.x = Math.PI; g.add(sh);
  const top = mesh(new THREE.CircleGeometry(r * .96, 24), M('#ef3b45', { roughness: .6 })); top.rotation.x = -Math.PI / 2; top.position.y = .01; g.add(top);
  const rind = mesh(new THREE.RingGeometry(r * .88, r * .99, 24), M('#f2f0d0')); rind.rotation.x = -Math.PI / 2; rind.position.y = .015; g.add(rind);
  const rr = rng(7); for (let i = 0; i < 9; i++) { const a = rr() * 6.28, d = rr() * r * .6; const s = sph(r * .05, M('#111'), Math.cos(a) * d, .02, Math.sin(a) * d, g, 6); s.scale.set(1, .4, 1.6); }
  g.scale.x = 1.2; return g;
}
const LEAF = () => M(['#2f9a3a', '#3cb043', '#278a33'][Math.random() * 3 | 0], { roughness: .8, side: THREE.DoubleSide });
function leaf(parent, x, y, z, s = 1, ry = 0, rx = -.6) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); parent.add(g); const lm = LEAF();
  for (const [dx, dz, r] of [[0, .35, .32], [-.22, .2, .22], [.22, .2, .22], [0, .62, .2]]) { const l = sph(r * s, lm, dx * s, 0, dz * s, g, 10); l.scale.y = .18; }
  return g;
}

// ------------------------------------------------------------------------------------------------ ACTION: finger-wag
ACTIONS.wag = (lt) => { const w = Math.sin(lt * 15); return { aR: [-2.55, 0, .32 * w], up: [0, .05, 0], neck: [0, .12 * Math.sin(lt * 7.5), 0] }; };

Object.assign(PROPS, {
  // ---------------------------------------------------------------------------------------------- stamp graphic (screen-locked)
  mnktstamp(o = {}) {
    const g = new THREE.Group(); const lines = o.lines || ['MUMMY NE', 'KAHA THA'];
    const W = 1100, H = 560; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    let drawn = ''; const draw = () => { const k = fontOK() ? 'f' : 'n'; if (k === drawn) return; drawn = k; c.clearRect(0, 0, W, H);
      const red = '#e3122b'; c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(28, 28, W - 56, H - 56);
      c.strokeStyle = red; c.lineWidth = 26; c.strokeRect(40, 40, W - 80, H - 80); c.lineWidth = 9; c.strokeRect(78, 78, W - 156, H - 156);
      // 23 Dec (user): straight banner, letters centred by their real ink box, equal space above / between / below the lines
      c.fillStyle = red; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const iW = W - 156 - 90, iH = H - 156; let px = 210; const ms = () => lines.map(s => { c.font = `900 ${px}px 'BS Black'`; const m = c.measureText(s); return { s, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; });
      let q = ms(); while (px > 40 && (q.some(m => m.w > iW) || q.reduce((n, m) => n + m.a + m.d, 0) > iH * .8)) { px -= 4; q = ms(); }
      const pad = (iH - q.reduce((n, m) => n + m.a + m.d, 0)) / (q.length + 1); let yy = 78; for (const m of q) { yy += pad + m.a; c.fillText(m.s, (W - m.w) / 2 + m.l, yy); yy += m.d; }
      // ink wear: punch small holes so it reads as a rubber stamp
      const r = rng(31); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.globalAlpha = .35 + r() * .5; c.beginPath(); c.arc(r() * W, r() * H, 1 + r() * 4.5, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; tx.needsUpdate = true; };
    draw();
    const mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 });
    const P = new THREE.Mesh(new THREE.PlaneGeometry(1, H / W), mat); P.frustumCulled = false; P.renderOrder = 999; P.castShadow = P.receiveShadow = false; g.add(P);
    const st = { sc: 0, rot: 0, dx: 0, op: 0 }; const L = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
    P.onBeforeRender = (r, s, cam) => {
      if (!cam.isPerspectiveCamera) return; const d = 2, vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), vw = vh * cam.aspect;
      const w = vw * (o.w ?? .84) * st.sc; V.set(st.dx * vw, (o.y ?? .38) * vh / 2, -d); Q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad((o.rot ?? 0) + st.rot)); S.set(w, w, 1);
      L.compose(V, Q, S); P.matrixWorld.multiplyMatrices(cam.matrixWorld, L);
    };
    return { obj: g, update(t, an) { draw(); st.sc = 0; st.op = 0; st.rot = 0; st.dx = 0;
      for (const a of an || []) { if (a.n === 'stay' && t >= a.t0) { const e = t - a.t0, life = o.life ?? .5; if (e <= life + .18) { st.sc = 1; st.op = e > life ? Math.max(0, 1 - (e - life) / .18) : 1; } continue; }
        if (a.n !== 'slam' || t < a.t0) continue; const e = t - a.t0, D = a.dur || .14, life = o.life ?? 1.4;
        if (e > life + .18) continue; const u = clamp01(e / D);
        st.sc = e < D ? 2.3 - 1.3 * u * u : 1 + .05 * Math.exp(-(e - D) * 12) * Math.sin((e - D) * 40);
        st.op = e < D ? .3 + .7 * u : e > life ? Math.max(0, 1 - (e - life) / .18) : 1;
        }
      mat.opacity = st.op; P.visible = st.op > .01; } };
  },

  // ---------------------------------------------------------------------------------------------- particle burst
  mnktburst(o = {}) {
    const g = new THREE.Group(); const kind = o.kind || 'leaves', n = o.n ?? 26, r = rng(o.seed ?? 77), sp = o.spread ?? 1; const parts = [];
    for (let i = 0; i < n; i++) {
      let m;
      if (kind === 'leaves') { m = sph(.16, LEAF(), 0, 0, 0, g, 8); m.scale.set(1, .2, 1.6); }
      else if (kind === 'sparkle') { m = mesh(new THREE.OctahedronGeometry(.11), EM(r() < .5 ? '#fff4a8' : '#ffffff', 2.2), false, false); g.add(m); }
      else if (kind === 'seeds') { m = sph(.06, M('#151515', { roughness: .4 }), 0, 0, 0, g, 6); m.scale.set(1, .5, 1.6); }
      else if (kind === 'shreds') { m = box(.26, .2, .03, M(o.color || '#1d2a55', { side: THREE.DoubleSide }), 0, 0, 0, g); }
      else if (kind === 'ice') { m = mesh(new THREE.OctahedronGeometry(.13), EM(r() < .5 ? '#c9f0ff' : '#ffffff', .9), false, false); g.add(m); }
      else if (kind === 'splat') { m = sph(.13, M(r() < .6 ? (o.color || '#f2b53c') : '#fff6dc', { roughness: .5 }), 0, 0, 0, g, 8); }
      else { m = sph(.28, M(o.color || '#e8dcc2', { transparent: true, opacity: .8, roughness: 1 }), 0, 0, 0, g, 8); }
      const a = r() * Math.PI * 2, el = (r() - .25) * 1.6, v = (2.2 + r() * 3.2) * sp;
      parts.push({ m, v: new THREE.Vector3(Math.cos(a) * Math.cos(el) * v, Math.sin(el) * v + 1.5, Math.sin(a) * Math.cos(el) * v * .7 + (o.on ? 1.2 * sp : 0)), sp: new THREE.Vector3(r() * 9, r() * 9, r() * 9) });
    }
    const grav = kind === 'sparkle' ? -1 : kind === 'ice' ? -2 : kind === 'dust' ? .6 : -7; let base = null;
    return { obj: g, update(t, an, sh) {
      const a = (an || []).find(q => q.n === 'pop'); const life = o.life ?? 1.0; const e = a ? t - a.t0 : -1;
      if (o.on) { const A = sh?.actors?.[o.on]; if (A) { const u = A.c.upper; u.updateMatrixWorld(true); const P = new THREE.Vector3(0, .55 + (o.dy ?? 0), .55 + (o.dz ?? 0)).applyMatrix4(u.matrixWorld); g.position.copy(toLocal(g, P)); g.rotation.set(0, 0, 0); const s = new THREE.Vector3(); u.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), s); base = s.y; g.scale.setScalar(s.y); } }
      g.visible = e >= 0 && e <= life; if (!g.visible) return; const k = e / life;
      for (const p of parts) { p.m.position.set(p.v.x * e, p.v.y * e + .5 * grav * e * e, p.v.z * e); p.m.rotation.set(p.sp.x * e, p.sp.y * e, p.sp.z * e);
        const s = kind === 'dust' ? .6 + k * 1.4 : kind === 'sparkle' ? Math.sin(Math.min(1, k) * Math.PI) * 1.4 : 1 - Math.max(0, k - .7) / .3; p.m.scale.setScalar(Math.max(.001, s)); if (kind === 'leaves') p.m.scale.set(s, s * .2, s * 1.6); if (kind === 'seeds') p.m.scale.set(s, s * .5, s * 1.6);
        if (kind === 'dust') p.m.material.opacity = .8 * (1 - k); }
    } };
  },

  // ---------------------------------------------------------------------------------------------- tree out of the belly
  tarbooztree(o = {}) {
    const g = new THREE.Group(); const bark = M('#6e4a2a', { roughness: .9 }), stem = M('#3f8a2c', { roughness: .8 });
    // belly patch (ripped shirt)
    const patch = new THREE.Group(); g.add(patch);
    box(1.05, .95, .03, new THREE.MeshStandardMaterial({ color: o.skin || '#c58c5c', roughness: .5 }), 0, .62, .515, patch);
    const shm = M(o.shirt || '#1d2a55', { side: THREE.DoubleSide }); const rr = rng(5);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const tri = box(.22, .14, .02, shm, Math.cos(a) * .55, .62 + Math.sin(a) * .5, .535, patch); tri.rotation.z = a + rr() * .8; }
    sph(.05, M('#7a4a2a'), 0, .45, .53, patch, 8);                                         // navel
    // sprout (line 2)
    const spr = new THREE.Group(); spr.position.set(0, .45, .52); g.add(spr);
    const st = cyl(.045, .055, .7, stem, 0, .3, .12, spr, 8); st.rotation.x = .45;
    leaf(spr, -.05, .62, .28, 1.0, .6, -.9); leaf(spr, .08, .58, .26, .85, -.9, -1.1);
    // full tree
    const tree = new THREE.Group(); tree.position.set(0, .5, .5); g.add(tree);
    const pts = [[0, 0, 0], [.45, .45, .7], [1.05, 1.5, .95], [1.25, 2.7, .9], [1.1, 3.9, .6], [.5, 4.6, .4]];
    for (let i = 0; i < pts.length - 1; i++) { const A = new THREE.Vector3(...pts[i]), B = new THREE.Vector3(...pts[i + 1]); const L = A.distanceTo(B); const r0 = .32 - i * .045;
      const c = cyl(r0 - .04, r0, L + .1, bark, 0, 0, 0, tree, 10); c.position.copy(A).lerp(B, .5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); }
    for (const [x, y, z, s, ry] of [[.7, 1.0, 1.0, .9, -.5], [1.4, 2.2, 1.1, 1.0, -1.2], [1.0, 3.2, 1.0, .9, .4]]) leaf(tree, x, y, z, s, ry, -.4);
    // canopy: overlapping lobes above the head
    const can = new THREE.Group(); can.position.set(.2, 4.9, .3); tree.add(can); const cm = [M('#2f9a3a', { roughness: .85 }), M('#3cb043', { roughness: .85 }), M('#258232', { roughness: .85 })];
    const cr = rng(11); for (let i = 0; i < 16; i++) { const a = cr() * Math.PI * 2, d = cr() * 1.9; const l = sph(.8 + cr() * .5, cm[i % 3], Math.cos(a) * d * 1.3, (cr() - .3) * .9, Math.sin(a) * d * .8, can, 12); l.scale.y = .75; }
    // watermelons hanging under the canopy, clear of the face (x away from 0)
    const NM = o.melons ?? 6; const mpos = [[-2.0, -1.0, .6], [2.1, -1.1, .7], [-1.3, -1.25, 1.3], [1.6, -1.3, 1.5], [-2.4, -.6, -.4], [2.6, -.7, -.3], [0, -.9, 1.7]];
    for (let i = 0; i < Math.min(NM, mpos.length); i++) { const [x, y, z] = mpos[i]; cyl(.03, .03, .5, stem, x, y + .45, z, can, 6); const m = melon(.48, can, x, y, z); m.rotation.y = i; }
    let stage0 = o.stage || 'none';
    return { obj: g, update(t, an, sh) {
      const A = sh?.actors?.[o.on]; if (!A || !A.c.upper) { g.visible = false; return; } onTorso(g, A);
      let sk = stage0 === 'sprout' ? 1 : 0, tk = stage0 === 'tree' ? 1 : 0;
      for (const a of an || []) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .45));
        if (a.n === 'sprout') sk = Math.max(sk, back(u)); if (a.n === 'grow') { tk = Math.max(tk, back(u)); } }
      const sway = Math.sin(t * 2.2) * .03;
      spr.visible = sk > .01 && tk < .5; spr.scale.setScalar(Math.max(.001, sk)); spr.rotation.z = sway * 2;
      tree.visible = tk > .01; tree.scale.setScalar(Math.max(.001, tk)); tree.rotation.z = sway; patch.visible = tk > .01;
    } };
  },

  // ---------------------------------------------------------------------------------------------- papa's 1994 mango stump
  aamstump(o = {}) {
    const g = new THREE.Group(); const sk = new THREE.MeshStandardMaterial({ color: o.skin || '#c58c5c', roughness: .5 }); const sm = M(o.shirt || '#f4f4f4', { side: THREE.DoubleSide });
    box(1.15, 1.75, .03, sk, 0, .98, .51, g);
    const flaps = []; for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * .6, 1, .53); g.add(h); box(.62, 1.95, .04, sm, -s * .3, 0, 0, h); for (let i = 0; i < 4; i++) sph(.045, M('#d8d0bc'), -s * .52, .7 - i * .45, .03, h, 6); flaps.push([h, s]); }
    const stump = new THREE.Group(); stump.position.set(0, 1.0, .53); g.add(stump);
    const bark = M('#7a5030', { roughness: .95 }); const c = cyl(.36, .42, .5, bark, 0, 0, .25, stump, 14); c.rotation.x = Math.PI / 2;
    const ringT = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#d9b47a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a8794a'; x.lineWidth = 3; for (let r = 8; r < 64; r += 9) { x.beginPath(); x.arc(64, 64, r, 0, 7); x.stroke(); } });
    const top = mesh(new THREE.CircleGeometry(.36, 20), new THREE.MeshStandardMaterial({ map: ringT, roughness: .9 })); top.position.z = .505; stump.add(top);
    leaf(stump, .25, .25, .45, .55, -.6, -1.2);                                                // a tiny stubborn sprout
    const tag = board(.62, .36, (x, w, h) => { x.fillStyle = '#fff6dc'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a5a3a'; x.lineWidth = 8; x.strokeRect(0, 0, w, h); FT(x, [o.tag || '1994'], w * .86, h * .8, { color: '#b3122a', maxSize: 120 }); }, { both: true });
    tag.m.position.set(-.38, -.5, .56); tag.m.rotation.z = .12; stump.add(tag.m); const strg = cyl(.01, .01, .32, M('#444'), -.25, -.22, .55, stump, 4); strg.rotation.z = .6;
    return { obj: g, update(t, an, sh) {
      const A = sh?.actors?.[o.on]; if (!A || !A.c.upper) { g.visible = false; return; } onTorso(g, A); tag.refresh();
      const a = (an || []).find(q => q.n === 'open'); const k = a ? (t < a.t0 ? 0 : back(clamp01((t - a.t0) / (a.dur || .5)))) : 1;
      for (const [h, s] of flaps) h.rotation.y = s * k * 1.9; stump.visible = k > .35; stump.scale.setScalar(Math.max(.001, clamp01((k - .35) / .4)));
    } };
  },

  // ---------------------------------------------------------------------------------------------- holdables
  tarboozslice(o = {}) {
    const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(-.5, 0); sh.absarc(0, 0, .5, Math.PI, 0, true); sh.lineTo(-.5, 0);
    const red = mesh(new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false, curveSegments: 16 }), M('#ef3b45', { roughness: .6 })); red.position.z = -.08; red.rotation.z = Math.PI; g.add(red);
    const rind = mesh(new THREE.TorusGeometry(.5, .06, 6, 18, Math.PI), M('#2f8a32')); rind.rotation.z = Math.PI; g.add(rind);
    for (const [x, y] of [[-.2, -.2], [.1, -.25], [0, -.1], [.25, -.12], [-.05, -.32]]) { const s = sph(.03, M('#111'), x, y, .09, g, 6); s.scale.set(1, 1.6, .5); }
    g.rotation.z = Math.PI; g.scale.setScalar(o.s ?? 1);
    return { obj: g, hold: { pos: [0, -.3, .32], rot: [0, 0, 0] } };
  },
  jhaari(o = {}) {
    const g = new THREE.Group(); const gm = M('#2fa84f', { roughness: .4, metalness: .2 });
    const b = cyl(.32, .36, .62, gm, 0, 0, 0, g, 16); const sp = cyl(.04, .07, .9, gm, 0, .15, .55, g, 8); sp.rotation.x = 1.05;
    const rose = cyl(.12, .06, .1, M('#d8d8d8', { metalness: .6 }), 0, .4, .96, g, 10); rose.rotation.x = 1.05;
    const hd = mesh(new THREE.TorusGeometry(.26, .045, 6, 14, Math.PI), gm); hd.position.set(0, .3, -.12); hd.rotation.y = Math.PI / 2; g.add(hd);
    const water = new THREE.Group(); g.add(water); const wm = new THREE.MeshStandardMaterial({ color: '#7fd0ff', transparent: true, opacity: .75, roughness: .1, emissive: '#3fa8ff', emissiveIntensity: .3 });
    const drops = []; for (let i = 0; i < 18; i++) { const d = sph(.05, wm, 0, 0, 0, water, 6); drops.push(d); }
    water.visible = !!o.pour;
    return { obj: g, hold: { pos: [0, -.45, .5], rot: [.2, 0, 0] }, update(t) {
      if (!o.pour) return; drops.forEach((d, i) => { const ph = ((t * 1.6 + i / drops.length) % 1); const sx = ((i * 37) % 7 - 3) * .03;
        d.position.set(sx, .42 - ph * 1.6 - ph * ph * 1.2, 1.0 + ph * .5); d.scale.setScalar(.8 + (i % 3) * .3); }); } };
  },
  aari(o = {}) {
    const g = new THREE.Group(); const bl = new THREE.Shape(); bl.moveTo(0, 0); bl.lineTo(1.5, -.05); bl.lineTo(1.5, .12); bl.lineTo(0, .32); bl.lineTo(0, 0);
    const blade = mesh(new THREE.ExtrudeGeometry(bl, { depth: .02, bevelEnabled: false }), M('#c9ced6', { metalness: .8, roughness: .25 })); blade.position.set(.1, -.15, -.01); g.add(blade);
    for (let i = 0; i < 14; i++) { const tth = box(.05, .05, .02, M('#9aa0a8', { metalness: .8 }), .2 + i * .095, -.17 + i * -.004, 0, g); tth.rotation.z = .8; }
    box(.36, .42, .1, M('#b3122a'), -.05, .02, 0, g);
    g.rotation.y = -Math.PI / 2; g.scale.setScalar(o.s ?? 1);
    return { obj: g, hold: { pos: [0, -.4, .2], rot: [0, 0, 0] } };
  },

  // ---------------------------------------------------------------------------------------------- watermelons + cart
  tarbooz(o = {}) { const g = new THREE.Group(); const r = o.r ?? .55; if (o.cut) halfMelon(r, g, 0, r * .02, 0); else { const m = melon(r, g, 0, r, 0); m.rotation.y = o.yaw ?? .4; } return { obj: g }; },
  tarboozthela(o = {}) {
    const g = new THREE.Group(); const wd = M('#a8703f', { roughness: .85 }), wd2 = M('#7a4a26', { roughness: .9 });
    box(5.2, .25, 2.8, wd, 0, 2.2, 0, g); for (const s of [-1, 1]) { box(5.2, .45, .12, wd2, 0, 2.5, s * 1.4, g); box(.12, .45, 2.8, wd2, s * 2.6, 2.5, 0, g); }
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(.6, 1.1, s * 1.62); g.add(w); const t = mesh(new THREE.TorusGeometry(1.0, .1, 8, 24), M('#2a2a2a')); w.add(t);
      for (let i = 0; i < 6; i++) { const sp = box(.07, 1.95, .05, wd2, 0, 0, 0, w); sp.rotation.z = i * Math.PI / 6; } }
    for (const s of [-1, 1]) { const h = box(2.6, .14, .14, wd2, -3.6, 2.3, s * 1.1, g); h.rotation.z = .1; }
    box(.16, 2.1, .16, wd2, -2.4, 1.05, 0, g);                                               // rest leg
    // pile: 3 layers
    const r = .5; let k = 0; for (let L = 0; L < 3; L++) { const nx = 4 - L, nz = 2 - (L > 1 ? 1 : 0); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const m = melon(r, g, -1.6 + L * .55 + i * 1.12, 2.8 + L * .78, (nz === 1 ? 0 : -.55 + j * 1.1)); m.rotation.y = k++ * .9; } }
    halfMelon(.55, g, 1.95, 2.36, .7);
    // slices fanned at the front
    for (let i = 0; i < 3; i++) { const sl = PROPS.tarboozslice({ s: .7 }).obj; sl.position.set(1.6 + i * .32, 2.45, -.6); sl.rotation.set(-Math.PI / 2 + .3, 0, .2 * i); g.add(sl); }
    // board on a pole
    cyl(.08, .08, 3.2, wd2, 2.3, 3.8, -1.2, g, 8);
    const bd = board(3.8, 2.3, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b3122a'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
      FT(c, o.lines || ['TAAZA TARBOOZ', 'BETE KE PET SE', '₹40 KILO'], w * .88, h * .84, { color: '#b3122a', maxSize: 110 }); }, { px: 300 });
    bd.m.position.set(2.3, 5.9, -1.1); g.add(bd.m); g.scale.setScalar(o.s ?? 1);
    return { obj: g, update() { bd.refresh(); } };
  },
});

// ------------------------------------------------------------------------------------------------ dressed sets
function frame(parent, w, h, x, y, z, ry, draw) { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; parent.add(f); box(w + .25, h + .25, .1, M('#6b3e1f', { roughness: .7 }), 0, 0, 0, f);
  const p = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(256, Math.round(256 * h / w), draw), roughness: .8 }), false, false); p.position.z = .06; f.add(p); return f; }
function clock(parent, x, y, z, ry) { const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; parent.add(c); const r = cyl(.62, .62, .12, M('#b3122a'), 0, 0, 0, c, 24); r.rotation.x = Math.PI / 2;
  const f = mesh(new THREE.CircleGeometry(.54, 24), M('#fbf6e9')); f.position.z = .07; c.add(f); const h1 = box(.05, .32, .02, M('#111'), 0, .13, .08, c); const h2 = box(.04, .44, .02, M('#111'), .15, -.12, .085, c); h2.rotation.z = 2.4; h1.rotation.z = -.3; return c; }
function toran(parent, x0, x1, y, z, ry = 0) { const t = new THREE.Group(); t.position.set(0, 0, 0); parent.add(t); const n = Math.round((x1 - x0) / .5);
  for (let i = 0; i <= n; i++) { const x = x0 + i * (x1 - x0) / n; const s = sph(.16, M(i % 2 ? '#ff8a1f' : '#ffd21f', { roughness: .8 }), x, y - Math.sin(i / n * Math.PI) * .25, z, t, 8); if (i % 2) { const l = sph(.14, M('#2f9a3a'), x, y - .4 - Math.sin(i / n * Math.PI) * .25, z, t, 6); l.scale.set(.6, 1.4, .3); } } return t; }
function matka(parent, x, z, s = 1) { const p = PROPS.potplant ? PROPS.potplant({}) : null; if (p) { p.obj.position.set(x, 0, z); p.obj.scale.setScalar(s); parent.add(p.obj); } }

SETS.mnkt_ghar = function (opts = {}) {
  const base = SETS.living_room({ softLight: true, room2: true, ...opts }); const g = base.group; const BZ = -6.88;
  frame(g, 2.4, 1.7, 4.2, 5.4, BZ, 0, (c, w, h) => { c.fillStyle = '#9fd0ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#7fc46a'; c.fillRect(0, h * .72, w, h);
    const ppl = [['#f4f4f4', '#c58c5c', .25], ['#f4efe2', '#c58c5c', .5], ['#1d2a55', '#c58c5c', .75]]; for (const [sh, sk, fx] of ppl) { c.fillStyle = sh; c.fillRect(w * fx - 22, h * .45, 44, 70); c.fillStyle = sk; c.fillRect(w * fx - 18, h * .22, 36, 36); c.fillStyle = '#1b120c'; c.fillRect(w * fx - 19, h * .2, 38, 10); }
    c.fillStyle = '#ff7a1a'; c.fillRect(w * .5 - 24, h * .44, 12, 74); });
  frame(g, 1.2, 1.5, 6.6, 5.0, BZ, 0, (c, w, h) => { c.fillStyle = '#f6e6c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c99266'; c.fillRect(w * .3, h * .25, w * .4, h * .3); c.fillStyle = '#eee'; c.fillRect(w * .26, h * .18, w * .48, h * .1); c.fillStyle = '#7a4a26'; c.fillRect(w * .2, h * .6, w * .6, h * .35); });   // dada ji
  clock(g, -7.4, 6.4, BZ, 0);
  const cal = frame(g, 1.5, 2.0, 9.4, 4.6, BZ, 0, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8202a'; c.fillRect(0, 0, w, h * .3); c.fillStyle = '#111';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) c.fillRect(14 + j * 34, h * .38 + i * 30, 22, 14); });
  toran(g, -4.2, .2, 6.25, BZ + .15);
  // fridge back-right corner
  const fr = new THREE.Group(); fr.position.set(11.6, 0, -5.4); g.add(fr); box(2.4, 5.6, 2.0, M('#c8202f', { roughness: .35, metalness: .1 }), 0, 2.8, 0, fr); box(2.42, .06, 2.02, M('#8a1520'), 0, 3.9, 0, fr);
  box(.12, 1.2, .12, M('#ddd', { metalness: .6 }), -.9, 4.6, 1.05, fr); box(.12, 1.6, .12, M('#ddd', { metalness: .6 }), -.9, 2.6, 1.05, fr);
  for (const [x, y, c] of [[.3, 4.6, '#ffd21f'], [.6, 3.3, '#2b6cff'], [.1, 2.4, '#2f9a3a']]) box(.3, .3, .05, M(c), x, y, 1.02, fr);
  matka(g, -12, -5.2, 1.1); matka(g, 12.4, 6, 1.0);
  if (opts.table !== false) { const tb = new THREE.Group(); tb.position.set(opts.tableX ?? 4.5, 0, opts.tableZ ?? 3.5); g.add(tb); box(3.6, .2, 2.2, M('#a8703f', { roughness: .7 }), 0, 2.45, 0, tb); for (const x of [-1.6, 1.6]) for (const z of [-.9, .9]) box(.2, 2.4, .2, M('#7a4a26'), x, 1.2, z, tb);
    box(3.7, .03, 2.3, M('#f4efe2'), 0, 2.56, 0, tb);
    if (opts.tarbooz) { halfMelon(.6, tb, -.6, 2.6, 0); const p = sph(.05, M('#ccc'), 0, 0, 0); const plate = cyl(.6, .5, .08, M('#e9edf1', { metalness: .5, roughness: .3 }), .8, 2.62, 0, tb, 20);
      for (let i = 0; i < 3; i++) { const sl = PROPS.tarboozslice({ s: .55 }).obj; sl.position.set(.6 + i * .22, 2.72, -.1); sl.rotation.set(-Math.PI / 2 + .25, 0, .3 * i); tb.add(sl); } } }
  base.spots = { ...base.spots, table: { pos: [opts.tableX ?? 4.5, 0, (opts.tableZ ?? 3.5) + 1.8], yaw: 180 } };
  return base;
};

SETS.mnkt_school = function (opts = {}) {
  const base = SETS.classroom({ closed: true, ...opts }); const g = base.group;
  frame(g, 3.4, 2.2, -8.88, 4.4, 7.4, Math.PI / 2, (c, w, h) => { c.fillStyle = '#fff7d6'; c.fillRect(0, 0, w, h); const L = 'ABCDEFGHIJKL'; const cs = ['#e8202a', '#2b6cff', '#2f9a3a', '#ff8a1f'];
    c.font = "900 30px 'BS Black', sans-serif"; c.textAlign = 'center'; for (let i = 0; i < 12; i++) { c.fillStyle = cs[i % 4]; c.fillText(L[i], 26 + (i % 6) * 41, 50 + (i / 6 | 0) * 60); } });
  frame(g, 3.0, 2.2, 8.88, 4.4, -6.0, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#e6f6ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f9a3a'; c.beginPath(); c.arc(w / 2, h * .55, 50, 0, 7); c.fill(); c.fillStyle = '#7a4a26'; c.fillRect(w / 2 - 8, h * .55, 16, 60); c.fillStyle = '#111'; c.font = "900 26px 'BS Black', sans-serif"; c.textAlign = 'center'; c.fillText('PED LAGAO', w / 2, 34); });
  clock(g, 0, 7.2, 9.85, Math.PI);
  matka(g, -7.8, 8.6, 1.0); matka(g, 7.8, -8.6, .95);
  return base;
};

SETS.mnkt_gali = function (opts = {}) {
  const base = SETS.gali({ charpai: 0, locks: false, ground: '#4f9a35', lane: '#8a8f99', drain: '#8e9199', bunting: true, ...opts }); const g = base.group;
  const r = rng(404); const cols = ['#ff3b5c', '#ffd21f', '#2bb3ff', '#3fd06b', '#ff8a1f', '#b06bff'];
  for (const z of [-1.5, 6.5]) { cyl(.02, .02, 30, M('#333'), 0, 9.4, z, g, 4).rotation.z = Math.PI / 2; for (let x = -14; x <= 14; x += .9) { const f = mesh(new THREE.ConeGeometry(.28, .55, 3), M(cols[(r() * 6) | 0], { side: THREE.DoubleSide }), false, false); f.position.set(x, 9.1, z); f.rotation.x = Math.PI; g.add(f); } }
  matka(g, -9.5, -2.6, .9); matka(g, 9.8, -2.4, .9);
  if (opts.sign) { const s = board(2.8, .9, (c, w, h) => { c.fillStyle = '#1f6e3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); FT(c, [opts.signText || 'GALI NO. 4'], w * .85, h * .7, { color: '#fff', maxSize: 90 }); });
    s.m.position.set(-11.5, 6.4, -2.9); g.add(s.m); base._signRefresh = s.refresh; }
  return base;
};

SETS.mnkt_clinic = function (opts = {}) {
  const base = SETS.clinic(opts); const sm = base.setMood?.bind(base);
  base.setMood = m => { sm?.(m); base.group.traverse(o => {
    if (o.isLight && o.position.y > 4.5) { o.userData.i0 ??= o.intensity; o.intensity = o.userData.i0 * .45; }
    if (o.isMesh && o.position.y > 6 && (o.material?.emissiveIntensity ?? 0) > .5) { o.userData.e0 ??= o.material.emissiveIntensity; o.material.emissiveIntensity = Math.min(.5, o.userData.e0); }
    if (o.isMesh && o.position.y > 6.4 && o.geometry?.type === 'PlaneGeometry' && !o.userData.matte) { o.material = new THREE.MeshBasicMaterial({ color: '#d8d2c4' }); o.userData.matte = 1; } }); };
  return base;
};

// ================================================================================================ M2 "77 mnkt muh tedha" (20 Dec)
// windgust  : cold wind streaks + snowflakes blowing across, world space. anim blow {dur 1.2} at t0. o.x0/o.x1 (-9..9) travel, o.y (4), o.z (2), o.h band height (3).
// selfieboard: "selfie point" standee: marigold-framed cut-out frame (hole x -1.6..1.6, y 1.4..5.2) on legs, top board o.lines
//              (['ASLI TEDHA MUH','SELFIE ₹20']), ring light on a stand at +x. Faces +z. Stand an actor ~0.6 behind it (z -0.6).
// reelphone : big phone screen (2.2 x 4) with my tedha-muh reel: '#TEDHAMUH' tag, hearts, eye + views counter. anim count {dur} counts
//             0 -> o.to (1000000, shown in Indian commas). Faces +z. o.s scale.
// photo2003 : holdable framed photo: young mummy with her angry face, '2003' label (hold like paper). o.s scale.
function inr(n) { const s = String(Math.round(n)); if (s.length <= 3) return s; const l3 = s.slice(-3); return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + l3; }
function drawTedhaFace(c, cx, cy, S, skin = '#c58c5c') {
  c.fillStyle = '#1b120c'; c.fillRect(cx - S * .55, cy - S * .62, S * 1.1, S * .3);
  c.fillStyle = skin; c.fillRect(cx - S * .5, cy - S * .45, S, S * .95);
  c.fillStyle = '#151515'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * S * .2, cy - S * .1, S * .05, S * .08, 0, 0, 7); c.fill(); }
  c.save(); c.translate(cx + S * .18, cy + S * .22); c.rotate(-.42); c.fillStyle = '#d8405a'; c.beginPath(); c.ellipse(0, -S * .03, S * .11, S * .055, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, S * .04, S * .1, S * .055, 0, 0, 7); c.fill(); c.restore();
}
Object.assign(PROPS, {
  windgust(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 31); const x0 = o.x0 ?? -9, x1 = o.x1 ?? 9, y = o.y ?? 4, z = o.z ?? 2, H = o.h ?? 3; const parts = [];
    const sm = new THREE.MeshBasicMaterial({ color: '#eaf8ff', transparent: true, opacity: .75, depthWrite: false });
    for (let i = 0; i < 16; i++) { const L = 1.4 + r() * 2.2; const m = mesh(new THREE.BoxGeometry(L, .13, .13), sm, false, false); g.add(m); parts.push({ m, L, dy: (r() - .5) * H, dz: (r() - .5) * 2, d: r() * .45, w: r() * 6, snow: false }); }
    for (let i = 0; i < 22; i++) { const m = mesh(new THREE.OctahedronGeometry(.09), EM('#ffffff', .8), false, false); g.add(m); parts.push({ m, dy: (r() - .5) * H, dz: (r() - .5) * 2.4, d: r() * .5, w: r() * 6, snow: true }); }
    return { obj: g, update(t, an) {
      const a = (an || []).find(q => q.n === 'blow'); const dur = a?.dur ?? 1.2; const e = a ? (t - a.t0) / dur : -1; g.visible = e >= 0 && e <= 1.25; if (!g.visible) return;
      for (const p of parts) { const k = Math.min(1.3, Math.max(0, (e - p.d) / .75)); p.m.visible = k > 0 && k < 1.25; const x = x0 + (x1 - x0) * k;
        p.m.position.set(x, y + p.dy + Math.sin(k * 6 + p.w) * .35, z + p.dz); if (p.snow) p.m.rotation.set(t * 5 + p.w, t * 4, 0); else p.m.rotation.z = Math.cos(k * 6 + p.w) * .2; }
    } };
  },
  selfieboard(o = {}) {
    const g = new THREE.Group(); const wd = M('#7a4a26', { roughness: .85 }); const pk = M('#ff3b8d', { roughness: .5 });
    const X = 1.6, Y0 = 1.4, Y1 = 5.2, T = .5;
    box(2 * X + 2 * T, T, .25, pk, 0, Y1 + T / 2, 0, g); box(2 * X + 2 * T, T, .25, pk, 0, Y0 - T / 2, 0, g);
    for (const s of [-1, 1]) { box(T, Y1 - Y0 + 2 * T, .25, pk, s * (X + T / 2), (Y0 + Y1) / 2, 0, g); box(.22, Y0 - T, .22, wd, s * (X + .2), (Y0 - T) / 2, 0, g); }
    const r = rng(9); const n = 34; for (let i = 0; i < n; i++) { const u = i / n; let x, y; const P = 2 * (2 * X + T) + 2 * (Y1 - Y0 + T), d = u * P, W = 2 * X + T, Hh = Y1 - Y0 + T;
      if (d < W) { x = -X - T / 2 + d; y = Y1 + T / 2; } else if (d < W + Hh) { x = X + T / 2; y = Y1 + T / 2 - (d - W); } else if (d < 2 * W + Hh) { x = X + T / 2 - (d - W - Hh); y = Y0 - T / 2; } else { x = -X - T / 2; y = Y0 - T / 2 + (d - 2 * W - Hh); }
      sph(.2, M(r() < .5 ? '#ff8a1f' : '#ffc21f', { roughness: .9 }), x, y, .16, g, 8); }
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) { const l = sph(.18, M('#2f9a3a'), s * (X + .3), Y1 + .55 + i * .2, .1, g, 6); l.scale.set(1.8, .5, .5); }
    const bd = board(4.6, 1.6, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b3122a'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
      FT(c, o.lines || ['ASLI TEDHA MUH', 'SELFIE ₹20'], w * .9, h * .8, { color: '#b3122a', maxSize: 120 }); }, { px: 300 });
    bd.m.position.set(0, Y1 + T + .95, .05); g.add(bd.m); for (const s of [-1, 1]) box(.16, 1.0, .16, wd, s * 1.6, Y1 + T + .2, -.05, g);
    // ring light
    const rl = new THREE.Group(); rl.position.set(o.ringX ?? 3.6, 0, .6); g.add(rl); cyl(.06, .06, 4.2, M('#222'), 0, 2.1, 0, rl, 8);
    for (let i = 0; i < 3; i++) { const lg = box(.05, .05, 1.1, M('#222'), 0, .15, 0, rl); lg.rotation.y = i * 2.1; lg.position.set(Math.sin(i * 2.1) * .5, .12, Math.cos(i * 2.1) * .5); }
    const ring = mesh(new THREE.TorusGeometry(.62, .1, 10, 32), EM('#ffffff', 1.6), false, false); ring.position.set(0, 4.6, 0); rl.add(ring);
    box(.32, .55, .05, M('#111'), 0, 4.6, .04, rl);
    g.scale.setScalar(o.s ?? 1);
    return { obj: g, update() { bd.refresh(); } };
  },
  reelphone(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const to = o.to ?? 1000000;
    const shell = box(2.4, 4.3, .18, M('#151518', { roughness: .3 }), 0, 0, 0, g); void shell;
    const W = 512, Hh = 930; const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const c = cv.getContext('2d');
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const scr = mesh(new THREE.PlaneGeometry(2.2, 4.0), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }), false, false); scr.position.z = .1; g.add(scr);
    let last = '';
    const draw = (v) => { const key = inr(v) + (fontOK() ? 'f' : 'n'); if (key === last) return; last = key;
      const gr = c.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#ff5fa2'); gr.addColorStop(1, '#7a3cff'); c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
      c.fillStyle = '#9fd0ff'; c.fillRect(40, 150, W - 80, 470); drawTedhaFace(c, W / 2, 400, 300);
      c.fillStyle = '#1d2a55'; c.fillRect(W / 2 - 170, 560, 340, 60);
      FT(c, ['#TEDHAMUH'], W * .9, 110, { color: '#fff', maxSize: 74 });
      for (const [hx, hy, hs] of [[440, 680, 34], [400, 590, 22], [455, 520, 16]]) { c.fillStyle = '#ff2d55'; c.beginPath(); c.moveTo(hx, hy + hs); c.bezierCurveTo(hx - hs * 1.8, hy - hs * .2, hx - hs * .8, hy - hs * 1.5, hx, hy - hs * .5); c.bezierCurveTo(hx + hs * .8, hy - hs * 1.5, hx + hs * 1.8, hy - hs * .2, hx, hy + hs); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 700, W, 230);
      c.save(); c.translate(0, 720); FT(c, [inr(v)], W * .92, 120, { color: '#ffffff', maxSize: 120 }); c.restore();
      c.save(); c.translate(0, 840); FT(c, ['VIEWS'], W, 70, { color: '#ffd21f', maxSize: 60 }); c.restore(); tx.needsUpdate = true; };
    draw(o.from ?? 0); g.scale.setScalar(S);
    return { obj: g, update(t, an) { const a = (an || []).find(q => q.n === 'count'); let v = o.from ?? 0; if (a) { const k = Math.min(1, Math.max(0, (t - a.t0) / (a.dur ?? 1.5))); v = (o.from ?? 0) + (to - (o.from ?? 0)) * (k * k * (3 - 2 * k)); }
      draw(v); } };
  },
  photo2003(o = {}) {
    const g = new THREE.Group(); box(1.5, 1.85, .08, M('#6b3e1f', { roughness: .6 }), 0, 0, 0, g);
    const bd = board(1.3, 1.65, (c, w, h) => { c.fillStyle = '#e9d7a8'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,80,30,.18)'; c.fillRect(0, 0, w, h);
      const cx = w / 2, S = w * .5; c.fillStyle = '#f4efe2'; c.fillRect(cx - S * .55, h * .55, S * 1.1, h * .3); c.fillStyle = '#ff7a1a'; c.fillRect(cx - S * .5, h * .55, S * .22, h * .3);
      c.fillStyle = '#1b120c'; c.fillRect(cx - S * .55, h * .12, S * 1.1, S * .3); c.fillStyle = '#c58c5c'; c.fillRect(cx - S * .48, h * .18, S * .96, S * .82);
      const ey = h * .18 + S * .3; c.strokeStyle = '#151515'; c.lineWidth = 7; c.lineCap = 'round';
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * S * .32, ey - S * .12); c.lineTo(cx + s * S * .08, ey - S * .04); c.stroke(); c.fillStyle = '#151515'; c.beginPath(); c.arc(cx + s * S * .2, ey + S * .04, 6, 0, 7); c.fill(); }
      c.beginPath(); c.arc(cx, ey + S * .5, S * .22, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke();
      c.fillStyle = '#fbf6ea'; c.fillRect(0, h * .86, w, h * .14); c.save(); c.translate(0, h * .86); FT(c, ['2003'], w, h * .14, { color: '#b3122a', maxSize: 60 }); c.restore(); }, { px: 300 });
    bd.m.position.z = .05; g.add(bd.m); g.scale.setScalar(o.s ?? 1);
    return { obj: g, hold: { pos: [0, 0, .6], rot: [-1.0, 0, 0] }, update() { bd.refresh(); } };
  },
});

// ================================================================================================ M3 "78 mnkt kauwa" (22 Dec) - appended section
// Coordinates: kauwa / kauwaflock work in WORLD space -> put them at [0,0,0] (yaw 0); every point below is a world [x,y,z]
// or a head slot {on:'cast', slot:'nose'|'top'|'topL'|'topR'|'stack'|'shoulderL'|'shoulderR'|'above'} (follows that actor's head).
// kauwa      : one Indian house crow (black, grey hood, white eye glint), facing +z when perched. o.s scale (.8), o.at2 = perch point
//              (world/slot; default the prop position), o.face deg (perched yaw, or 'target' cast name to look at), o.caw true = beak works.
//              anims: fly {dur, from, to?, arc}  flies from -> to (to default = perch), flapping, faces travel; before t0 hidden if o.hidden.
//                     bite {dur .35} lunge + beak snap.  caw {dur} beak opens/closes.  flyoff {dur, to} leaves (hidden after).
//                     hover {dur} flaps in place.
// kauwaflock : many crows. o.mode 'orbit' (circle o.center / o.on head, o.r, o.h), 'perch' (o.on cast: crows land on head slots
//              o.slots list), 'sky' (fill box o.box [x0,x1,y0,y1,z0,z1], drifting loops), 'lift' (o.n crows carry a doodh balti
//              from o.carryAt up to o.to). o.n, o.s, o.seed, o.from (entry point, world), o.lod 'lo' for big flocks.
//              anims: swarm {dur} fly in from o.from (staggered; hidden before unless o.start), leave {dur, to}, land {dur} (perch),
//                     lift {dur} (lift mode; milk drops spill).
// kauwahelmet: "kauwa-proof" helmet: yellow dome, steel spikes, shiny CD hanging, red/white tape. o.on cast = worn (follows head),
//              else stands at `at` (display, o.s).   helmetstall: table with 4 helmets + board o.lines (['KAUWA-PROOF HELMET','₹500']).
// netastage  : neta ji stage: platform (top y 1.6) with red skirt, podium + mic, marigold garlands, loudspeaker pole, banner o.lines
//              (['SADAK BAN GAYI!']). Faces +z, actor stands at [0,1.6,-0.6] behind the podium (podium at z +0.4).
// doodhbalti : steel milk bucket (o.full milk surface), tag 'SHUDH DOODH'. stool:true adds a wooden stool under it (top y 2.2).
// mnkt_rasoi : kitchen66 re-dressed for day: daylight window, gas stove + whistling pressure cooker (steam), steel utensil rack,
//              toran, calendar, mnkt colours. Spots: stove [-4,0,-1.6] (faces the counter), center [0,0,2].
const CROW_BK = () => M('#17181e', { roughness: .38, metalness: .15 });
function makeCrow(lod) {
  const c = new THREE.Group(); const bk = CROW_BK(), edge = M('#3b4258', { roughness: .4 }), hood = M('#9a9da6', { roughness: .6 }), bm = M('#2a2a2e', { roughness: .4 });
  const body = new THREE.Group(); body.position.y = .72; c.add(body);
  const tor = box(.6, .58, 1.0, bk, 0, 0, 0, body); tor.scale.set(1, 1, 1);
  box(.5, .4, .3, bk, 0, -.08, .42, body);                                                  // chest
  const head = new THREE.Group(); head.position.set(0, .38, .52); body.add(head);
  box(.48, .44, .5, bk, 0, .08, .05, head);                                                 // black cap / face
  if (lod !== 'lo') { box(.56, .4, .36, hood, 0, -.08, -.14, head); box(.54, .34, .34, hood, 0, -.32, -.18, head); box(.52, .26, .3, hood, 0, -.12, .12, head); }  // grey hood + nape (house crow)
  const bU = new THREE.Group(); bU.position.set(0, .04, .3); head.add(bU); const up = box(.16, .12, .4, bm, 0, 0, .2, bU); up.rotation.x = .12;
  const bL = new THREE.Group(); bL.position.set(0, -.04, .3); head.add(bL); box(.13, .07, .34, bm, 0, 0, .17, bL);
  if (lod !== 'lo') for (const s of [-1, 1]) { box(.05, .12, .12, M('#ffffff'), s * .245, .14, .14, head); box(.055, .08, .07, M('#0a0a0a'), s * .25, .13, .17, head); }
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * .3, .16, .08); body.add(w);
    box(1.0, .07, .6, bk, s * .5, 0, -.05, w); box(.9, .05, .2, edge, s * .48, -.02, -.38, w);
    if (lod !== 'lo') for (let i = 0; i < 3; i++) box(.42, .045, .13, edge, s * (1.12 + i * .02), -.01, .05 - i * .16, w);
    const cl = new THREE.Group(); body.add(cl); box(.1, .42, .95, bk, s * .31, .04, -.1, cl); box(.11, .14, .8, edge, s * .31, -.12, -.16, cl); cl.visible = false; w.userData.cl = cl;
    wings.push([w, s]); }
  const tail = new THREE.Group(); tail.position.set(0, .05, -.48); body.add(tail); box(.36, .05, .6, bk, 0, 0, -.28, tail); if (lod !== 'lo') for (const s of [-1, 1]) { const f = box(.16, .045, .5, edge, s * .17, -.01, -.24, tail); f.rotation.y = s * .25; }
  const legs = []; for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * .14, .45, .05); c.add(l); box(.06, .45, .06, bm, 0, -.22, 0, l); box(.18, .04, .24, bm, 0, -.44, .06, l); legs.push(l); }
  return { c, body, head, bU, bL, wings, tail, legs };
}
// pose: fold 1 = perched, 0 = wings out; ph flap phase; beak 0..1; fly 1 = legs tucked, body pitched
function poseCrow(K, { fold = 1, ph = 0, beak = 0, fly = 0, pitch = 0, look = 0, tilt = 0 } = {}) {
  const fl = Math.sin(ph); for (const [w, s] of K.wings) { const shut = fold > .5; w.visible = !shut; if (w.userData.cl) w.userData.cl.visible = shut; w.rotation.set(0, s * fold * 1.42, s * ((1 - fold) * (.15 + .95 * fl) + fold * -.12)); }
  K.bL.rotation.x = .55 * beak; K.bU.rotation.x = -.18 * beak;
  K.body.rotation.x = fly * .18 + pitch; K.body.position.y = .72 + (1 - fold) * .1 * -fl;
  for (const l of K.legs) { l.rotation.x = fly * 1.2; l.visible = fly < .95 || true; }
  K.head.rotation.set(-pitch * .6 + tilt * .2, look, tilt);
  K.tail.rotation.x = -.15 + fly * .2 + .08 * Math.sin(ph * .5);
}
const HS = {
  nose: [0, -1.0, 1.6], top: [0, .2, 0], topL: [-.4, .15, .05], topR: [.4, .15, .05], stack: [0, .72, 0], stack2: [0, 1.38, 0], above: [0, 2.6, .4],
  shoulderL: [-1.05, -1.0, 0], shoulderR: [1.05, -1.0, 0],
};
function headInfo(sh, name) { const A = sh?.actors?.[name]; const h = A?.c?.head; if (!h) return null; h.updateMatrixWorld(true); const q = new THREE.Quaternion(); h.getWorldQuaternion(q); return { h, q, yaw: Math.atan2(...(() => { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(q); return [f.x, f.z]; })()) }; }
// world point for a spec (array or {on,slot,dy}); returns {p, yaw?}
function wpt(sh, spec, fb) {
  if (!spec) return fb ? { p: fb.clone() } : null;
  if (Array.isArray(spec)) return { p: new THREE.Vector3(...spec) };
  const I = headInfo(sh, spec.on); if (!I) return fb ? { p: fb.clone() } : null;
  const L = (spec.slot && HS[spec.slot]) || spec.off || HS.top; const p = new THREE.Vector3(L[0], L[1] + (spec.dy ?? 0), L[2]).applyMatrix4(I.h.matrixWorld);
  return { p, yaw: spec.slot === 'nose' ? I.yaw + Math.PI : I.yaw };
}
const sstep = k => k * k * (3 - 2 * k);
function place(g, child, P) { g.updateMatrixWorld(true); child.position.copy(g.worldToLocal(P.clone())); }
function setYaw(g, child, yawW) { const gq = new THREE.Quaternion(); g.getWorldQuaternion(gq); const gy = new THREE.Euler().setFromQuaternion(gq, 'YXZ').y; child.rotation.y = yawW - gy; }
// one crow's flight from A to B at k in [0,1]: position, facing
function flyPos(A, B, k, arc) { const P = A.clone().lerp(B, sstep(k)); P.y += Math.sin(Math.PI * k) * arc; return P; }

let _milkM = null; const milkM = () => _milkM ??= M('#fbfbf7', { roughness: .3 });
function balti(o = {}) {
  const g = new THREE.Group(); const st = M('#c9d1d9', { metalness: .75, roughness: .25 });
  const b = cyl(.62, .48, 1.05, st, 0, .52, 0, g, 24); void b; const rim = mesh(new THREE.TorusGeometry(.62, .05, 6, 24), st); rim.rotation.x = Math.PI / 2; rim.position.y = 1.05; g.add(rim);
  if (o.full !== false) cyl(.58, .58, .04, milkM(), 0, .98, 0, g, 24);
  const hd = mesh(new THREE.TorusGeometry(.62, .035, 6, 20, Math.PI), M('#888', { metalness: .6 })); hd.position.y = 1.05; hd.rotation.y = Math.PI / 2; g.add(hd);
  const tg = board(.9, .45, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1f6fd1'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); FT(c, ['SHUDH', 'DOODH'], w * .86, h * .8, { color: '#1f6fd1', maxSize: 70 }); }, { px: 128 });
  tg.m.position.set(0, .55, .58); tg.m.rotation.x = -.08; g.add(tg.m);
  return { g, refresh: tg.refresh, handleY: 1.6 };
}

Object.assign(PROPS, {
  kauwa(o = {}) {
    const g = new THREE.Group(); const K = makeCrow(o.lod); g.add(K.c); const S = o.s ?? .8; K.c.scale.setScalar(S); const ph0 = (o.seed ?? 1) * 1.7;
    return { obj: g, update(t, an = [], sh) {
      g.updateMatrixWorld(true); const home = wpt(sh, o.at2, g.getWorldPosition(new THREE.Vector3()));
      let P = home.p.clone(), yaw = home.yaw ?? ((o.face ?? 0) * Math.PI / 180), fold = 1, fly = 0, beak = 0, vis = true, pitch = 0, flapRate = 0;
      if (typeof o.face === 'string') { const I = headInfo(sh, o.face); if (I) { const hp = I.h.getWorldPosition(new THREE.Vector3()); yaw = Math.atan2(hp.x - P.x, hp.z - P.z); } }
      const fa = an.find(a => a.n === 'fly'); if (fa) { const k = (t - fa.t0) / (fa.dur || 1); const A = wpt(sh, fa.p.from, P).p;
        if (k < 0) { P = A; vis = !o.hidden; fold = 0; fly = 1; flapRate = 1; } else if (k < 1) { const B = (wpt(sh, fa.p.to, null) || home).p; P = flyPos(A, B, k, fa.p.arc ?? 1.2); const P2 = flyPos(A, B, Math.min(1, k + .02), fa.p.arc ?? 1.2);
          yaw = Math.atan2(P2.x - P.x, P2.z - P.z); fold = k > .85 ? (k - .85) / .15 : 0; fly = 1 - fold; flapRate = 1; pitch = -.15; } }
      const ha = an.find(a => a.n === 'hover' && t >= a.t0 && t < a.t0 + a.dur); if (ha) { fold = 0; fly = 1; flapRate = 1; P.y += .12 * Math.sin(t * 20); }
      const ba = an.find(a => a.n === 'bite' && t >= a.t0 && t < a.t0 + a.dur); let lunge = 0; if (ba) { const k = (t - ba.t0) / ba.dur; lunge = Math.sin(Math.PI * Math.min(1, k * 1.6)); beak = k < .35 ? 1 : Math.max(0, 1 - (k - .35) * 4); pitch = .35 * lunge; }
      const ca = an.find(a => a.n === 'caw' && t >= a.t0 && t < a.t0 + a.dur); if (ca) beak = Math.max(beak, Math.max(0, Math.sin((t - ca.t0) * 14)));
      if (!ca && !ba && o.caw && fold > .9) beak = Math.max(0, Math.sin(t * 9 + ph0)) ** 8;
      const fo = an.find(a => a.n === 'flyoff'); if (fo && t >= fo.t0) { const k = (t - fo.t0) / (fo.dur || 1); if (k >= 1) vis = false; else { const B = wpt(sh, fo.p.to, P.clone().add(new THREE.Vector3(6, 8, -4))).p; const A = P.clone(); P = flyPos(A, B, k, .5); yaw = Math.atan2(B.x - A.x, B.z - A.z); fold = 0; fly = 1; flapRate = 1; } }
      K.c.visible = vis; if (!vis) return;
      if (lunge) P.add(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(.35 * lunge * S));
      place(g, K.c, P); setYaw(g, K.c, yaw);
      poseCrow(K, { fold, fly, beak, pitch, ph: t * 22 * (flapRate || 0) + ph0, look: fold > .9 ? .35 * Math.sin(t * 1.3 + ph0) * (ba ? 0 : 1) : 0, tilt: fold > .9 ? .15 * Math.sin(t * 2.1 + ph0) : 0 });
    } };
  },

  kauwaflock(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 5); const n = o.n ?? 12; const S = o.s ?? .7; const mode = o.mode || 'orbit'; const birds = [];
    for (let i = 0; i < n; i++) { const K = makeCrow(o.lod); K.c.scale.setScalar(S * (.85 + r() * .3)); g.add(K.c);
      birds.push({ K, a0: r() * 6.283, w: (r() < .5 ? -1 : 1) * (.7 + r() * .6), rr: .7 + r() * .6, hy: (r() - .5), d: r() * .5, ph: r() * 6.283,
        bx: r(), by: r(), bz: r(), sx: .5 + r(), sy: .6 + r() * .8, slot: (o.slots || ['topL', 'top', 'topR', 'stack', 'shoulderR', 'shoulderL'])[i % 6] }); }
    let bal = null; if (mode === 'lift') { bal = balti({}); g.add(bal.g); }
    const drops = []; if (mode === 'lift') for (let i = 0; i < 14; i++) { const d = sph(.09, milkM(), 0, 0, 0, g, 6); d.visible = false; drops.push({ d, t: r() * .6, x: (r() - .5) * .7, z: (r() - .5) * .7 }); }
    const from = new THREE.Vector3(...(o.from || [-14, 12, 6]));
    return { obj: g, update(t, an = [], sh) {
      bal?.refresh(); g.updateMatrixWorld(true);
      const sw = an.find(a => a.n === 'swarm' || a.n === 'land' || a.n === 'lift'); const lv = an.find(a => a.n === 'leave');
      const k0 = sw ? (t - sw.t0) / (sw.dur || 1.2) : (o.start ? 9 : -1);
      let C = new THREE.Vector3(...(o.center || [0, 6, 0])); if (o.on && mode === 'orbit') { const w = wpt(sh, { on: o.on, slot: 'above', dy: o.dy ?? 0 }, C); C = w.p; }
      // lift: balti path
      let BP = null; if (mode === 'lift') { const A = new THREE.Vector3(...(o.carryAt || [0, 2.2, 0])), B = new THREE.Vector3(...(o.to || [4, 14, -6])); const kl = sw ? Math.min(1, Math.max(0, (t - sw.t0) / (sw.dur || 2))) : 0;
        BP = A.clone().lerp(B, kl * kl); BP.x += Math.sin(t * 3) * .15 * kl; place(g, bal.g, BP); bal.g.rotation.z = Math.sin(t * 4) * .12 * kl;
        for (const q of drops) { const tt = ((t * 1.3 + q.t) % .8); q.d.visible = kl > 0 && kl < 1; if (q.d.visible) place(g, q.d, BP.clone().add(new THREE.Vector3(q.x, .9 - tt * tt * 14, q.z))); } }
      birds.forEach((b, i) => { const K = b.K; let P, yaw, fold = 0, fly = 1, beak = 0;
        // target spot for this bird (where it ends up)
        let T;
        if (mode === 'orbit') { const a = b.a0 + t * b.w * 1.4; const R = (o.r ?? 2.2) * b.rr; T = C.clone().add(new THREE.Vector3(Math.cos(a) * R, b.hy * (o.h ?? 1.6) + Math.sin(t * 2 + b.ph) * .3, Math.sin(a) * R)); yaw = a + (b.w > 0 ? Math.PI : 0); yaw = Math.atan2(-Math.sin(a) * b.w, Math.cos(a) * b.w); }
        else if (mode === 'sky') { const X = o.box || [-14, 14, 8, 16, -8, 2]; const x = X[0] + (X[1] - X[0]) * ((((b.bx + t * .03 * b.sx * b.w) % 1) + 1) % 1); const y = X[2] + (X[3] - X[2]) * b.by + Math.sin(t * b.sy + b.ph) * .6; const z = X[4] + (X[5] - X[4]) * b.bz + Math.cos(t * b.sy * .8 + b.ph) * .8;
          T = new THREE.Vector3(x, y, z); yaw = b.w > 0 ? Math.PI / 2 : -Math.PI / 2; yaw += Math.sin(t * b.sy + b.ph) * .5; }
        else if (mode === 'perch') { const w = wpt(sh, { on: o.on, slot: b.slot }, C); T = w.p; yaw = (w.yaw ?? 0) + (b.slot.startsWith('shoulder') ? (b.slot === 'shoulderL' ? .5 : -.5) : (i % 2 ? .4 : -.3)); fold = 1; fly = 0; beak = Math.max(0, Math.sin(t * 8 + b.ph)) ** 10; }
        else { const ang = i / n * 6.283; T = BP.clone().add(new THREE.Vector3(Math.cos(ang) * .9, 1.7 + Math.sin(t * 20 + b.ph) * .08, Math.sin(ang) * .9)); yaw = Math.atan2((o.to?.[0] ?? 4) - (o.carryAt?.[0] ?? 0), (o.to?.[2] ?? -6) - (o.carryAt?.[2] ?? 0)); }
        // entry
        const st = mode === 'perch' ? i * .16 : b.d * .6; const kk = mode === 'lift' ? 1 : (k0 - st) / (1 - (mode === 'perch' ? 0 : .3)) ;
        if (!(k0 >= 0) && !o.start) { K.c.visible = false; return; }
        if (kk < 1 && mode !== 'lift') { if (kk < 0) { K.c.visible = false; return; } const A = from.clone().add(new THREE.Vector3((b.bx - .5) * 4, (b.by - .5) * 3, (b.bz - .5) * 4)); P = flyPos(A, T, Math.min(1, kk * (mode === 'perch' ? 1.4 : 1)), .8); yaw = Math.atan2(T.x - A.x, T.z - A.z); fold = 0; fly = 1; }
        else P = T;
        if (mode === 'perch' && kk * 1.4 < 1 && kk >= 0) { fold = 0; fly = 1; }
        if (lv && t >= lv.t0) { const kl = (t - lv.t0) / (lv.dur || 1) - b.d * .4; if (kl > 1) { K.c.visible = false; return; } if (kl > 0) { const B = new THREE.Vector3(...(lv.p.to || [16, 16, -6])); P = flyPos(P, B, kl, .5); yaw = Math.atan2(B.x - P.x, B.z - P.z); fold = 0; fly = 1; } }
        K.c.visible = true; place(g, K.c, P); setYaw(g, K.c, yaw); poseCrow(K, { fold, fly, beak, ph: t * 21 + b.ph, pitch: fly ? -.1 : 0, look: fold ? .3 * Math.sin(t * 1.7 + b.ph) : 0, tilt: fold ? .2 * Math.sin(t * 2.3 + b.ph) : 0 });
      });
    } };
  },

  kauwahelmet(o = {}) {
    const root = new THREE.Group(); const inner = new THREE.Group(); root.add(inner);
    const yl = M(o.color || '#ffc21f', { roughness: .35 }), stl = M('#d9dee5', { metalness: .8, roughness: .2 });
    const dome = mesh(new THREE.SphereGeometry(.8, 24, 14, 0, 6.283, 0, Math.PI / 2), yl); dome.position.y = .18; dome.scale.set(1, 1.05, 1.08); inner.add(dome);
    const brim = cyl(.95, .95, .1, yl, 0, .2, .08, inner, 24); brim.scale.set(1, 1, 1.12);
    for (const s of [-1, 1]) { const tp = box(.12, .55, .02, M(s < 0 ? '#e8202a' : '#ffffff'), s * .18, .62, .79, inner); tp.rotation.x = -.5; }
    const sp = [[0, 1.0, 0], [.42, .86, .1], [-.42, .86, .1], [0, .88, .45], [0, .86, -.42], [.3, .72, .55], [-.3, .72, .55]];
    for (const [x, y, z] of sp) { const c = mesh(new THREE.ConeGeometry(.08, .5, 8), stl); c.position.set(x, y + .15, z); c.lookAt(x * 3, y * 3 + 1, z * 3); c.rotateX(Math.PI / 2); inner.add(c); }
    const cd = new THREE.Group(); cd.position.set(.8, .1, .2); inner.add(cd); box(.02, .45, .02, M('#eee'), 0, -.2, 0, cd);
    const disc = mesh(new THREE.CylinderGeometry(.24, .24, .02, 24), new THREE.MeshStandardMaterial({ color: '#e6eef8', metalness: 1, roughness: .08, emissive: '#7fb6ff', emissiveIntensity: .25 })); disc.rotation.z = Math.PI / 2; disc.position.y = -.5; cd.add(disc);
    inner.position.y = .32; const S = o.s ?? 1;
    return { obj: root, update(t, an = [], sh) {
      cd.rotation.y = Math.sin(t * 3) * .9;
      if (o.on) { const h = sh?.actors?.[o.on]?.c?.head; root.visible = !!h; if (!h) return; h.updateMatrixWorld(true); root.parent?.updateMatrixWorld(true);
        const m = new THREE.Matrix4().copy(root.parent ? root.parent.matrixWorld : new THREE.Matrix4()).invert().multiply(h.matrixWorld); m.decompose(root.position, root.quaternion, root.scale); }
      else root.scale.setScalar(S);
    } };
  },

  helmetstall(o = {}) {
    const g = new THREE.Group(); const wd = M('#a8703f', { roughness: .7 }), wd2 = M('#7a4a26');
    box(5.2, .2, 2.0, wd, 0, 2.3, 0, g); box(5.3, .03, 2.1, M('#e8202a'), 0, 2.42, 0, g); box(5.2, 1.4, .08, M('#e8202a'), 0, 1.55, .98, g);
    for (const x of [-2.4, 2.4]) for (const z of [-.85, .85]) box(.18, 2.3, .18, wd2, x, 1.15, z, g);
    for (let i = 0; i < 4; i++) { const h = PROPS.kauwahelmet({ s: .8, color: ['#ffc21f', '#2b8cff', '#ff5a1f', '#3fd06b'][i] }); h.obj.position.set(-1.8 + i * 1.2, 2.44, 0); h.obj.rotation.y = .3 - i * .2; g.add(h.obj); g.userData.hs = (g.userData.hs || []).concat(h); }
    for (const x of [-2.4, 2.4]) cyl(.07, .07, 3.6, wd2, x, 4.1, -.85, g, 8);
    const bd = board(5.2, 1.7, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
      FT(c, o.lines || ['KAUWA-PROOF HELMET', '₹500'], w * .9, h * .8, { color: '#b3122a', maxSize: 120 }); }, { px: 300 });
    bd.m.position.set(0, 4.95, -.8); g.add(bd.m);
    return { obj: g, update(t, an, sh) { bd.refresh(); for (const h of g.userData.hs) h.update(t, [], sh); } };
  },

  netastage(o = {}) {
    const g = new THREE.Group(); const wd = M('#a0623a', { roughness: .7 });
    box(9, 1.6, 4.4, wd, 0, .8, -1, g); box(9.1, 1.4, .1, M('#c8102e', { roughness: .8 }), 0, .78, 1.24, g);
    for (let i = 0; i < 18; i++) sph(.18, M(i % 2 ? '#ff8a1f' : '#ffd21f', { roughness: .9 }), -4.3 + i * .5, 1.45 - Math.sin(i / 17 * Math.PI) * .45, 1.3, g, 8);
    box(1.2, .25, .8, wd, 0, .12, 1.8, g);                                                          // step
    const pd = PROPS.podium ? PROPS.podium({}) : null; if (pd) { pd.obj.position.set(0, 1.6, .4); pd.obj.scale.setScalar(.85); g.add(pd.obj); }
    const mic = PROPS.mic ? PROPS.mic({}).obj : null; if (mic) { mic.position.set(0, 4.25, .2); mic.rotation.x = .6; g.add(mic); }
    const bd = board(8.4, 2.4, (c, w, h) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff8a1f'; c.fillRect(0, 0, w, h * .16); c.fillStyle = '#138808'; c.fillRect(0, h * .84, w, h * .16);
      c.save(); c.translate(0, h * .18); FT(c, o.lines || ['SADAK BAN GAYI!'], w * .92, h * .64, { color: '#1d2a55', maxSize: 160 }); c.restore(); }, { px: 300 });
    bd.m.position.set(0, 7.9, -3.0); g.add(bd.m); for (const x of [-4.0, 4.0]) cyl(.1, .1, 9.0, M('#555'), x, 3.9, -3.1, g, 8);
    const pole = new THREE.Group(); pole.position.set(5.6, 0, -1.5); g.add(pole); cyl(.09, .09, 8, M('#666'), 0, 4, 0, pole, 8);
    for (const s of [-1, 1]) { const hn = mesh(new THREE.ConeGeometry(.55, 1.1, 14, 1, true), M('#d9d9d9', { side: THREE.DoubleSide, metalness: .4 })); hn.position.set(s * .5, 7.4, .3); hn.rotation.set(-Math.PI / 2 + .3, 0, s * -.4); pole.add(hn); }
    return { obj: g, update() { bd.refresh(); } };
  },

  doodhbalti(o = {}) { const B = balti(o); const g = new THREE.Group(); g.add(B.g); B.g.visible = !o.noBalti;
    if (o.stool) { const wd = M('#7a4a26'); box(1.6, .15, 1.6, M('#a8703f'), 0, 2.15, 0, g); for (const x of [-.65, .65]) for (const z of [-.65, .65]) box(.14, 2.1, .14, wd, x, 1.05, z, g); B.g.position.y = 2.22; }
    g.scale.setScalar(o.s ?? 1); return { obj: g, update() { B.refresh(); } }; },
});

SETS.mnkt_rasoi = function (opts = {}) {
  const base = SETS.kitchen66(opts); const g = base.group;
  g.traverse(m => { if (m.isMesh && m.geometry?.type === 'PlaneGeometry' && m.material?.map && Math.abs(m.position.z + 5.7) < .05) {
    m.material = new THREE.MeshBasicMaterial({ map: canvasTex(256, 168, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5fb8ff'); gr.addColorStop(1, '#bfe6ff'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff'; for (const [x, y, s] of [[60, 40, 22], [80, 36, 28], [100, 44, 20], [190, 60, 18], [210, 55, 24]]) { c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
      c.fillStyle = '#e8b27a'; c.fillRect(0, h * .7, w * .35, h * .3); c.fillStyle = '#f2d16b'; c.fillRect(w * .62, h * .62, w * .38, h * .38); c.fillStyle = '#3f9a3a'; c.beginPath(); c.arc(w * .48, h * .78, 30, 0, 7); c.fill(); }) }); } });
  g.traverse(m => { if (m.isPointLight) m.intensity *= .8; });
  // gas stove + cooker on the counter (left), utensil rack, toran, calendar
  const sv = new THREE.Group(); sv.position.set(-4, 3.72, -4.6); g.add(sv); box(3.2, .3, 1.6, M('#1d1f24', { roughness: .4, metalness: .3 }), 0, .1, 0, sv);
  for (const x of [-.8, .8]) { const rg = mesh(new THREE.TorusGeometry(.34, .06, 6, 16), M('#444', { metalness: .6 })); rg.rotation.x = Math.PI / 2; rg.position.set(x, .3, 0); sv.add(rg); const fl = mesh(new THREE.ConeGeometry(.3, .2, 12, 1, true), EM('#3d8bff', 1.6), false, false); fl.position.set(x, .38, 0); sv.add(fl); }
  const ck = new THREE.Group(); ck.position.set(-.8, .4, 0); sv.add(ck); cyl(.55, .5, .9, M('#cfd6dd', { metalness: .8, roughness: .2 }), 0, .45, 0, ck, 20); cyl(.5, .5, .12, M('#b9c2cc', { metalness: .8 }), 0, .95, 0, ck, 20);
  box(1.2, .12, .16, M('#111'), .85, .95, 0, ck); cyl(.07, .09, .25, M('#222'), 0, 1.12, 0, ck, 8);
  const kd = PROPS.kadhai67 ? PROPS.kadhai67({}) : null; if (kd) { kd.obj.position.set(.8, .35, 0); kd.obj.scale.setScalar(opts.kadhaiS ?? .6); sv.add(kd.obj); }
  const steam = []; for (let i = 0; i < 6; i++) { const s = sph(.16, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .6, depthWrite: false }), 0, 0, 0, ck, 8); steam.push(s); }
  const rack = new THREE.Group(); rack.position.set(5, 6.4, -5.85); g.add(rack); box(4.4, .12, .12, M('#cfd6dd', { metalness: .8 }), 0, 0, 0, rack);
  for (let i = 0; i < 5; i++) { const u = cyl(.28, .3, .5, M('#d9dee5', { metalness: .85, roughness: .2 }), -1.8 + i * .9, -.5, .1, rack, 14); u.rotation.x = .2; box(.04, .3, .04, M('#999'), -1.8 + i * .9, -.15, .05, rack); }
  toran(g, -3.6, 3.6, 9.6, -5.5);
  const cal = frame(g, 1.4, 1.9, 9.6, 7.0, -5.9, 0, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8202a'; c.fillRect(0, 0, w, h * .3); c.fillStyle = '#111'; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) c.fillRect(14 + j * 34, h * .38 + i * 30, 22, 14); }); void cal;
  matka(g, 10.5, -2.5, 1.1);
  const up0 = base.update?.bind(base);
  base.update = t => { up0?.(t); steam.forEach((s, i) => { const k = ((t * .8 + i / 6) % 1); s.position.set(Math.sin(i * 2 + t) * .15, 1.3 + k * 2.2, 0); s.scale.setScalar(.6 + k * 1.6); s.material.opacity = .55 * (1 - k); }); };
  base.spots = { ...base.spots, stove: { pos: [-4, 0, -1.6], yaw: 180 } };
  return base;
};

// ================================================================================================ M4 "79 mnkt doodh" (22 Dec) - appended section
// mnktdoor   : room doorway for mnkt_ghar's back wall: wooden frame o.w (3.6) x o.h (7.6 = 1.25 adult) with an open door leaf and a
//              half-drawn printed parda. Faces +z. Put at [x, 0, -6.75].
// tankistand : Indian overhead water tank: 4 steel legs o.h (11) + cross braces, platform, black ribbed tank (r 1.9, h 3.4) with lid,
//              ladder and a down pipe. Top of tank = o.h + 3.6.
// doodhglass : big steel-rimmed glass of milk (o.s); o.empty = milk film only. Holdable (hold like a cup).
Object.assign(PROPS, {
  mnktdoor(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 3.6, H = o.h ?? 7.6, wd = M('#6b3e1f', { roughness: .7 });
    box(.35, H, .5, wd, -W / 2, H / 2, 0, g); box(.35, H, .5, wd, W / 2, H / 2, 0, g); box(W + .7, .45, .55, wd, 0, H + .1, 0, g);
    const dk = mesh(new THREE.PlaneGeometry(W, H), M('#2a1f19', { roughness: 1 }), false, false); dk.position.set(0, H / 2, -.22); g.add(dk);
    const leaf = new THREE.Group(); leaf.position.set(-W / 2 + .1, 0, -.1); leaf.rotation.y = 1.25; g.add(leaf); box(W - .2, H - .2, .16, M('#8a5a2e', { roughness: .6 }), (W - .2) / 2, H / 2, 0, leaf);
    for (const y of [H * .3, H * .7]) box(W - .9, .9, .05, M('#74481f'), (W - .2) / 2, y, .1, leaf);
    const pt = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#ff9f1f'; c.fillRect(0, 0, w, h); c.fillStyle = '#b3122a'; for (let y = 10; y < h; y += 36) for (let x = 8 + ((y / 36) % 2) * 14; x < w; x += 28) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } });
    const cu = mesh(new THREE.PlaneGeometry(W * .45, H * .92), new THREE.MeshStandardMaterial({ map: pt, roughness: .9, side: THREE.DoubleSide }), false, false); cu.position.set(W * .26, H * .52, .3); g.add(cu);
    cyl(.05, .05, W + .4, M('#c9c9c9', { metalness: .6 }), 0, H - .15, .3, g, 6).rotation.z = Math.PI / 2;
    g.scale.setScalar(o.s ?? 1); return { obj: g };
  },
  tankistand(o = {}) {
    const g = new THREE.Group(); const H = o.h ?? 11, st = M('#8d949c', { metalness: .6, roughness: .4 }), L = 1.7;
    for (const x of [-L, L]) for (const z of [-L, L]) box(.25, H, .25, st, x, H / 2, z, g);
    for (let y = 2.5; y < H; y += 3) for (const s of [-1, 1]) { box(2 * L, .14, .14, st, 0, y, s * L, g); box(.14, .14, 2 * L, st, s * L, y, 0, g); }
    box(2 * L + .8, .3, 2 * L + .8, M('#9aa0a8', { metalness: .4 }), 0, H, 0, g);
    const tk = M('#1d1f24', { roughness: .5 }); const t = cyl(1.9, 1.9, 3.4, tk, 0, H + 1.85, 0, g, 28); void t;
    for (let i = 0; i < 4; i++) { const rg = mesh(new THREE.TorusGeometry(1.93, .06, 6, 28), tk); rg.rotation.x = Math.PI / 2; rg.position.y = H + .6 + i * .85; g.add(rg); }
    const dome = mesh(new THREE.SphereGeometry(1.9, 24, 10, 0, 6.283, 0, Math.PI / 2), tk); dome.position.y = H + 3.55; dome.scale.y = .25; g.add(dome);
    cyl(.6, .6, .3, tk, 0, H + 3.9, 0, g, 16);
    for (let y = .6; y < H; y += .8) box(.9, .08, .08, st, L + .55, y, L + .3, g);
    for (const x of [L + .1, L + 1.0]) box(.08, H, .08, st, x, H / 2, L + .3, g);
    cyl(.12, .12, H + 1, M('#e8e8e8'), -L - .4, (H + 1) / 2, -L + .3, g, 8);
    g.scale.setScalar(o.s ?? 1); return { obj: g };
  },
  doodhglass(o = {}) {
    const g = new THREE.Group(); const gl = new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: .35, roughness: .05 });
    cyl(.4, .33, 1.1, gl, 0, .55, 0, g, 18); const rim = mesh(new THREE.TorusGeometry(.4, .04, 6, 20), M('#cfd6dd', { metalness: .8, roughness: .2 })); rim.rotation.x = Math.PI / 2; rim.position.y = 1.1; g.add(rim);
    if (!o.empty) cyl(.36, .31, .95, milkM(), 0, .5, 0, g, 18); else cyl(.32, .32, .04, milkM(), 0, .05, 0, g, 18);
    g.scale.setScalar(o.s ?? 1); return { obj: g, hold: { pos: [0, -.3, .5], rot: [0, 0, 0] } };
  },
});
// ================================================================================================ M5 "80 mnkt sabzi" (22 Dec) - appended section
// sabzithela : sabzi cart (faces +z; actor stands behind at z -1.7): wooden bed (top y 2.3) piled with tomato / aloo / pyaaz / bhindi /
//              gobhi / dhaniya / nimbu heaps, hanging brass taraazu, striped umbrella, front board o.lines (['TAAZA SABZI']), o.upi adds a
//              UPI QR standee on the bed. anim pop {dur .8}: every part springs up from nothing (staggered) - "the thela grows around me".
// tokri      : bamboo basket heaped with tomatoes. o.on cast = on that head (anim pop springs it in), else sits at `at`.
// sabziburst : veggies (aloo, pyaaz, tomato) tumble out from `at` and bounce on the floor (o.floor y, 0). o.n (14). anim pop.
// mnktsign   : pop-up sign board o.lines, o.bg, o.fg, o.w/o.h; anim pop. Faces +z.
const VEG = { tomato: ['#e8302a', .26], aloo: ['#b98a4e', .28], pyaaz: ['#b8487a', .26], nimbu: ['#ffd21f', .18] };
function heap(parent, kind, x, z, n, r0, seed) { const r = rng(seed); const [c, s] = VEG[kind]; const m = M(c, { roughness: .55 }); const out = [];
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * r0, layer = 1 - d / r0; const p = sph(s * (.85 + r() * .3), m, x + Math.cos(a) * d, 2.42 + s + layer * .55 * r0 + r() * .1, z + Math.sin(a) * d, parent, 10);
    if (kind === 'aloo') p.scale.set(1.15, .85, 1); out.push(p); } return out; }
const popE = k => k <= 0 ? 0.0001 : k >= 1 ? 1 : back(k);
Object.assign(PROPS, {
  sabzithela(o = {}) {
    const g = new THREE.Group(); const wd = M('#a8703f', { roughness: .75 }), wd2 = M('#6b4423', { roughness: .8 }); const parts = [];
    const P = (obj, d) => { parts.push({ obj, d, s0: obj.scale.clone() }); return obj; };
    const cart = new THREE.Group(); g.add(cart); P(cart, 0);
    box(5.6, .22, 2.6, wd, 0, 2.3, 0, cart); for (const s of [-1, 1]) { box(5.6, .4, .12, wd2, 0, 2.55, s * 1.3, cart); box(.12, .4, 2.6, wd2, s * 2.8, 2.55, 0, cart); }
    for (const s of [-1, 1]) { const w = cyl(1.0, 1.0, .18, wd2, s * 1.6, 1.0, 1.4, cart, 20); w.rotation.x = Math.PI / 2; const w2 = cyl(1.0, 1.0, .18, wd2, s * 1.6, 1.0, -1.4, cart, 20); w2.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) { const sp = box(.07, 1.9, .05, wd, s * 1.6, 1.0, 1.42, cart); sp.rotation.z = i * Math.PI / 4; } }
    for (const s of [-1, 1]) { const h = box(2.2, .14, .14, wd2, -3.8, 2.4, s * 1.0, cart); h.rotation.z = .12; }
    const veg = new THREE.Group(); g.add(veg); P(veg, .18);
    heap(veg, 'tomato', -1.9, -.3, 26, .75, 1); heap(veg, 'aloo', -.6, .45, 22, .7, 2); heap(veg, 'pyaaz', .7, -.4, 22, .7, 3); heap(veg, 'nimbu', 2.2, .6, 14, .45, 4);
    const bh = M('#3f9a3a', { roughness: .6 }); for (let i = 0; i < 14; i++) { const b = box(.12, .12, .8, bh, 1.8 + (i % 4) * .17, 2.55 + (i / 4 | 0) * .13, -.5 + (i % 3) * .1, veg); b.rotation.y = .3 * (i % 3); }
    const gob = new THREE.Group(); gob.position.set(-.6, 2.5, -.75); veg.add(gob); sph(.42, M('#f4f1e3', { roughness: .9 }), 0, .3, 0, gob, 10); for (let i = 0; i < 5; i++) { const l = sph(.3, bh, Math.cos(i * 1.26) * .38, .2, Math.sin(i * 1.26) * .38, gob, 6); l.scale.set(1, .5, 1); }
    for (let i = 0; i < 4; i++) { const dg = new THREE.Group(); dg.position.set(2.5 - i * .3, 2.5, -1.0); veg.add(dg); for (let j = 0; j < 6; j++) { const st = box(.05, .7, .05, M('#2f9a3a'), (j - 3) * .05, .35, 0, dg); st.rotation.z = (j - 3) * .12; sph(.13, M('#4cc04a'), (j - 3) * .09, .75, 0, dg, 6); } }
    const tz = new THREE.Group(); tz.position.set(-2.6, 5.0, 1.1); g.add(tz); P(tz, .35); const br = M('#d9a43a', { metalness: .8, roughness: .3 });
    box(.06, 1.2, .06, br, 0, -.6, 0, tz); box(1.8, .08, .08, br, 0, -1.2, 0, tz); for (const s of [-1, 1]) { const pn = cyl(.38, .26, .1, br, s * .85, -2.1, 0, tz, 16); void pn; for (let i = 0; i < 3; i++) { const st = box(.02, .9, .02, br, s * .85 + Math.cos(i * 2.1) * .3, -1.65, Math.sin(i * 2.1) * .3, tz); st.rotation.z = -Math.cos(i * 2.1) * .3; } }
    const um = new THREE.Group(); um.position.set(.4, 0, -1.4); g.add(um); P(um, .45); cyl(.08, .08, 8.2, M('#555'), 0, 4.1, 0, um, 8);
    const ut = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffd21f' : '#e8202a'; c.fillRect(i * w / 8, 0, w / 8, h); } });
    const can = mesh(new THREE.ConeGeometry(3.6, 1.4, 16, 1, true), new THREE.MeshStandardMaterial({ map: ut, side: THREE.DoubleSide, roughness: .8 }), false, false); can.position.y = 8.6; um.add(can);
    const bd = board(3.4, 1.0, (c, w, h) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f9a3a'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); FT(c, o.lines || ['TAAZA SABZI'], w * .9, h * .78, { color: '#1f6e3a', maxSize: 110 }); }, { px: 220 });
    bd.m.position.set(0, 1.85, 1.36); g.add(bd.m); P(bd.m, .3);
    let qr = null; if (o.upi) { qr = board(1.5, 2.1, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#5f259f'; c.fillRect(0, 0, w, h * .2); c.save(); FT(c, ['PAPA UPI'], w * .9, h * .16, { color: '#fff', maxSize: 60 }); c.restore();
        const r = rng(7); const q = w * .7, x0 = w * .15, y0 = h * .26, n = 17, cs = q / n; c.fillStyle = '#111'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (r() < .5) c.fillRect(x0 + i * cs, y0 + j * cs, cs, cs);
        for (const [a, b2] of [[0, 0], [n - 5, 0], [0, n - 5]]) { c.fillStyle = '#111'; c.fillRect(x0 + a * cs, y0 + b2 * cs, cs * 5, cs * 5); c.fillStyle = '#fff'; c.fillRect(x0 + (a + 1) * cs, y0 + (b2 + 1) * cs, cs * 3, cs * 3); c.fillStyle = '#111'; c.fillRect(x0 + (a + 2) * cs, y0 + (b2 + 2) * cs, cs, cs); }
        c.save(); c.translate(0, h * .86); FT(c, ['SCAN & PAY'], w * .9, h * .12, { color: '#5f259f', maxSize: 50 }); c.restore(); }, { px: 260 });
      qr.m.position.set(2.0, 3.75, .9); qr.m.rotation.y = -.25; g.add(qr.m); P(qr.m, .55); }
    g.scale.setScalar(o.s ?? 1);
    return { obj: g, update(t, an = []) { bd.refresh(); qr?.refresh(); const a = an.find(q => q.n === 'pop'); for (const p of parts) { const k = a ? (t - a.t0 - p.d * (a.dur ?? .8)) / ((a.dur ?? .8) * .55) : 1; const e = popE(k); p.obj.scale.copy(p.s0).multiplyScalar(e); p.obj.visible = e > .001; } } };
  },
  tokri(o = {}) {
    const root = new THREE.Group(); const inner = new THREE.Group(); root.add(inner); const bam = M('#c9a15a', { roughness: .85 });
    const b = cyl(.95, .6, .7, bam, 0, .35, 0, inner, 18); void b; for (let i = 0; i < 4; i++) { const rg = mesh(new THREE.TorusGeometry(.62 + i * .1, .035, 5, 18), M('#a8803f')); rg.rotation.x = Math.PI / 2; rg.position.y = .1 + i * .18; inner.add(rg); }
    const tm = M('#e8302a', { roughness: .5 }); const r = rng(5); for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * .7; sph(.22, tm, Math.cos(a) * d, .75 + (.7 - d) * .45 + r() * .08, Math.sin(a) * d, inner, 10); }
    inner.position.y = .55;
    return { obj: root, update(t, an = [], sh) {
      const a = an.find(q => q.n === 'pop'); const e = a ? popE((t - a.t0) / (a.dur ?? .5)) : 1; inner.scale.setScalar(e); inner.visible = e > .001;
      if (o.on) { const h = sh?.actors?.[o.on]?.c?.head; root.visible = !!h; if (!h) return; h.updateMatrixWorld(true); root.parent?.updateMatrixWorld(true); const m = new THREE.Matrix4().copy(root.parent.matrixWorld).invert().multiply(h.matrixWorld); m.decompose(root.position, root.quaternion, root.scale); }
    } };
  },
  sabziburst(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 3); const n = o.n ?? 14; const ks = ['aloo', 'pyaaz', 'tomato', 'aloo']; const ps = [];
    for (let i = 0; i < n; i++) { const [c, s] = VEG[ks[i % 4]]; const m = sph(s * 1.3, M(c, { roughness: .55 }), 0, 0, 0, g, 10); ps.push({ m, vx: (r() - .5) * 4, vz: (r() - .2) * 3.5, vy: 2 + r() * 3, d: r() * .25, s }); }
    return { obj: g, update(t, an = []) { const a = an.find(q => q.n === 'pop'); g.updateMatrixWorld(true); const y0 = (o.floor ?? 0) - g.getWorldPosition(new THREE.Vector3()).y;
      for (const p of ps) { const tt = a ? t - a.t0 - p.d : -1; p.m.visible = tt > 0; if (tt <= 0) continue; let y = p.vy * tt - 9 * tt * tt, x = p.vx * tt, z = p.vz * tt; const fl = y0 + p.s * 1.3;
        if (y < fl) { const tl = (p.vy + Math.sqrt(p.vy * p.vy + 36 * -fl)) / 18; const t2 = tt - tl; x = p.vx * Math.min(tt, tl + .4) * 1; z = p.vz * Math.min(tt, tl + .4); y = fl + Math.max(0, p.vy * .35 * t2 - 9 * t2 * t2); } p.m.position.set(x, y, z); p.m.rotation.set(tt * 4, tt * 3, 0); } } };
  },
  mnktsign(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4, H = o.h ?? 2.4; const bd = board(W, H, (c, w, h) => { c.fillStyle = o.bg || '#ffd21f'; c.fillRect(0, 0, w, h); c.strokeStyle = o.fg || '#b3122a'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
      FT(c, o.lines || ['?'], w * .88, h * .84, { color: o.fg || '#b3122a', maxSize: 120 }); }, { px: 300 }); g.add(bd.m);
    if (o.legs) for (const s of [-1, 1]) box(.12, o.legs, .12, M('#6b4423'), s * W * .4, -H / 2 - o.legs / 2, -.05, g);
    g.scale.setScalar(o.s ?? 1);
    return { obj: g, update(t, an = []) { bd.refresh(); const a = an.find(q => q.n === 'pop'); const e = a ? popE((t - a.t0) / (a.dur ?? .45)) : 1; g.scale.setScalar((o.s ?? 1) * e); g.visible = e > .001; } };
  },
});