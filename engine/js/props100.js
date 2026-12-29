// Eps 97-100 (29 Dec 2026): Baarah Saal, Chaar Log, Dabi Hui Gaali, MNKT Zyada Mat Hanso.
// lalten100 : glowing lantern. o.on = cast (hangs from that hand, o.arm 'armR'|'armL'), else stands at `at`. o.s
// naam100   : name written on o.on's left forearm (o.text). anims write {dur}, cover {dur} (sleeve slides down over it). o.sleeve colour, o.big
// sheru100  : street dog, sits (o.sit) or stands. o.s. anims sad (ears + head drop), wag.
// score100  : white scorecard on a stick above o.on's right hand. o.text, o.color; anims pop {dur}, set {text,color}, rip {dur}
// jeans100  : torn knees on o.on (o.skin)
// kamra100  : dark room in front of a street: back wall with a big window (hole x +-3.1, y 2.2..8.4), side walls, floor, ceiling, curtains. anim open {dur}. o.open
// city100   : wall of flats, a pair of frightened eyes in every lit window. o.nx, o.ny
// belly100  : swollen belly on o.on. o.v 0..3, o.color, o.words; anims set {v,dur}
// gaali100  : comic swear symbols flying from o.on's mouth. anim go {dur}. o.n, o.big
// aag100    : rocket flame + smoke under o.on. anim go {dur}
// chaukhat100: wall with a doorway hole o.w x o.h (o.wall colour)
// balti100  : steel bucket with tears. o.lv 0..1, o.s; anim set {lv,dur}.  drip100: tear drops from o.on's eyes into y o.y
// hisaab100 : home-made tally sheet on the wall. o.rows [[day, n]...]
// mic100    : holdable microphone
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, back = u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
const rb = (w, h, d, r, m, x = 0, y = 0, z = 0, g) => { const b = mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); b.position.set(x, y, z); g?.add(b); return b; };
const act = (sh, n) => sh?.actors?.[n], find = (an, n) => (an || []).find(a => a.n === n), prog = (a, t, d = .5) => a ? c01((t - a.t0) / (a.p?.dur || a.dur || d)) : 0;
const seq = (an, name, t, v0, key, ease = io) => { let v = v0; for (const a of an || []) if (a.n === name && t >= a.t0) v += ((a.p[key] ?? v) - v) * ease(c01((t - a.t0) / (a.p.dur || a.dur || .6))); return v; };
const ride = (g, node) => { node.updateWorldMatrix(true, false); const m = node.matrixWorld.clone(); if (g.parent) { g.parent.updateWorldMatrix(true, false); m.premultiply(g.parent.matrixWorld.clone().invert()); } m.decompose(g.position, g.quaternion, g.scale); };
const wpos = (g, node, x, y, z) => { node.updateWorldMatrix(true, false); const p = new THREE.Vector3(x, y, z).applyMatrix4(node.matrixWorld); if (g.parent) { g.parent.updateWorldMatrix(true, false); g.parent.worldToLocal(p); } return p; };
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const glow = (c, i) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
// canvas that redraws when its key changes (text needs the font loaded first)
function board(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; let k0 = null; return { tx, up(key) { const k = key + fontOK(); if (k === k0) return; k0 = k; const c = cv.getContext('2d'); c.clearRect(0, 0, w, h); draw(c, w, h, key); tx.needsUpdate = true; } }; }
const F = (c, s, x, y, px, col, max) => { c.font = `900 ${px}px 'BS Black', Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(s).width; if (max && w > max) c.font = `900 ${px * max / w}px 'BS Black', Arial`; c.fillStyle = col; c.fillText(s, x, y); };

Object.assign(PROPS, {
  lalten100(o = {}) {
    const g = new THREE.Group(), q = new THREE.Group(); g.add(q); const K = M('#2a2420', { metalness: .5, roughness: .45 }), S = o.s ?? 1;
    const hd = mesh(new THREE.TorusGeometry(.34, .04, 8, 20, Math.PI), K); hd.position.y = -.42; q.add(hd); cyl(.2, .42, .22, K, 0, -.5, 0, q, 16); cyl(.46, .5, .2, K, 0, -1.62, 0, q, 16);
    const gl = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffa01e', emissiveIntensity: .55, transparent: true, opacity: .75 }); const b = mesh(new THREE.CylinderGeometry(.36, .42, .95, 18), gl, false, false); b.position.y = -1.06; q.add(b);
    const fl = mesh(new THREE.ConeGeometry(.14, .5, 10), new THREE.MeshBasicMaterial({ color: '#fff3c4' }), false, false); fl.position.y = -1.1; q.add(fl); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; cyl(.03, .03, 1.0, K, Math.cos(a) * .47, -1.06, Math.sin(a) * .47, q, 6); }
    const L = new THREE.PointLight('#ffb347', o.power ?? 26, 14, 1.8); L.position.set(0, -1, .7); q.add(L);
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); if (o.on) { g.visible = !!A && A.c.root.visible; if (!A) return; const p = wpos(g, A.c[o.arm || 'armR'], 0, -1.95, .1); g.position.copy(p); g.rotation.set(0, 0, 0); } else q.position.y = 1.72 * S; q.scale.setScalar(S); q.rotation.z = .06 * Math.sin(t * 2.2); fl.scale.set(1, 1 + .12 * Math.sin(t * 17), 1); } };
  },
  naam100(o = {}) {
    const g = new THREE.Group(), B = board(512, 256, (c, w, h, k) => { const n = +k.split('|')[0], s = (o.text || 'SHERU').slice(0, n); c.save(); c.translate(w / 2, h / 2); c.rotate(-.05); F(c, s, 0, 0, 150, '#1430d8', 480); c.restore(); });
    // the arm hangs down -y; text reads across the outer (front) face of the forearm, turned a quarter
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.12, .62), new THREE.MeshBasicMaterial({ map: B.tx, transparent: true })); pl.position.set(0, -1.28, .515); pl.rotation.z = Math.PI / 2 * (o.flip ? -1 : 1); if (o.side) { pl.position.set(o.side * .515, -1.02, 0); pl.rotation.set(0, o.side * Math.PI / 2, Math.PI / 2 * (o.flip ? -1 : 1), 'YXZ'); } g.add(pl);
    const sl = rb(1.1, 1.3, 1.1, .12, M(o.sleeve || '#1a1f4a')); g.add(sl);
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); g.visible = !!A && A.c.root.visible; if (!A) return; ride(g, A.c[o.arm || 'armL']); const w = find(an, 'write'), N = (o.text || 'SHERU').length; B.up((w ? Math.floor(prog(w, t, 1) * N + .01) : N) + '|'); const cv = find(an, 'cover'), u = o.covered ? 1 : io(prog(cv, t, .3)); sl.visible = u > .01; sl.scale.y = Math.max(.01, u); sl.position.y = -.45 - .62 * u; } };
  },
  sheru100(o = {}) {
    const g = new THREE.Group(), k = new THREE.Group(); g.add(k); const c = M(o.color || '#d08a45', { roughness: .85 }), lt = M('#f3dcb4', { roughness: .9 }), dk = M('#7a4a22', { roughness: .9 }), blk = M('#15100c', { roughness: .25 }), wh = M('#ffffff'), sit = o.sit !== false;
    const body = rb(1.15, 1.1, 2.0, .38, c, 0, sit ? 1.3 : 1.35, sit ? -.25 : 0, k); body.rotation.x = sit ? -.72 : 0; rb(.8, .9, .3, .14, lt, 0, sit ? 1.25 : 1.2, sit ? .5 : .95, k).rotation.x = sit ? -.5 : 0;
    const H = new THREE.Group(); H.position.set(0, sit ? 2.4 : 2.1, sit ? .45 : 1.15); k.add(H); rb(1.15, 1.02, 1.0, .32, c, 0, 0, 0, H); rb(.62, .46, .55, .16, lt, 0, -.2, .62, H); sph(.13, blk, 0, -.05, .9, H, 10);
    const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .5, .42, -.05); H.add(e); rb(.32, .62, .2, .09, dk, s * .06, .2, 0, e); return e; });
    const brows = []; for (const s of [-1, 1]) { sph(.13, blk, s * .27, .14, .47, H, 12); sph(.045, wh, s * .27 + .04, .19, .59, H, 8); const b = box(.24, .06, .05, dk, s * .27, .36, .51, H); brows.push(b); } const tn = rb(.2, .3, .06, .03, M('#ff6f8a'), 0, -.46, .82, H);
    cyl(.5, .52, .16, M('#e8202a'), 0, sit ? 1.92 : 1.75, sit ? .3 : .85, k, 16).rotation.x = sit ? .25 : 1.1; sph(.12, M('#ffd21f', { metalness: .6, roughness: .3 }), 0, sit ? 1.72 : 1.5, sit ? .82 : 1.3, k, 10);
    for (const x of [-.36, .36]) { rb(.32, sit ? 1.15 : 1.0, .34, .1, c, x, .55, sit ? .55 : .75, k); rb(sit ? .42 : .32, sit ? .42 : 1.0, sit ? 1.0 : .34, .1, c, x * 1.25, sit ? .22 : .5, sit ? -.35 : -.75, k); }
    const T = new THREE.Group(); T.position.set(0, sit ? .5 : 1.7, sit ? -1.0 : -.95); k.add(T); const tl = rb(.24, .24, 1.0, .1, c, 0, .2, -.45, T); tl.rotation.x = .6;
    return { obj: g, update(t, an) { k.scale.setScalar(o.s ?? .8); const s = io(prog(find(an, 'sad'), t, .5)); H.rotation.x = .28 * s; H.rotation.z = .12 * Math.sin(t * 1.3) * (1 - s) + .16 * s; ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (.15 + 1.5 * s); }); brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * .45 * s; }); tn.visible = s < .3; T.rotation.y = .6 * Math.sin(t * 13) * (1 - s); } };
  },
  score100(o = {}) {
    const g = new THREE.Group(), q = new THREE.Group(); g.add(q); const B = board(512, 384, (c, w, h, k) => { const [s, col] = k.split('|'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 22; c.strokeRect(11, 11, w - 22, h - 22); F(c, s, w / 2, h / 2 + 8, 230, col, 420); });
    const W = 1.9, H = 1.42, halves = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W / 2, H), new THREE.MeshStandardMaterial({ map: B.tx, roughness: .7, side: THREE.DoubleSide })); const uv = m.geometry.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setX(n, uv.getX(n) * .5 + i * .5); const p = new THREE.Group(); p.add(m); m.position.x = (i - .5) * W / 2; m.castShadow = true; q.add(p); return p; }); const st = cyl(.06, .06, 1.1, M('#b98a52'), 0, -1.1, -.05, q, 8);
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); g.visible = !!A && A.c.root.visible; if (!A) return; let s = o.text || '2/10', col = o.color || '#e8202a'; for (const a of an || []) if (a.n === 'set' && t >= a.t0) { s = a.p.text; col = a.p.color || col; } B.up(s + '|' + col); const p = wpos(g, A.c.armR, 0, -1.9, 0); g.position.copy(p); g.position.y += 1.5 * (o.s ?? 1); g.position.z += .25; g.rotation.set(0, o.yaw ?? 0, 0); const pa = find(an, 'pop'), u = pa ? c01((t - pa.t0) / .22) : 1; q.scale.setScalar(Math.max(.001, back(u)) * (o.s ?? 1)); q.visible = u > 0; const r = find(an, 'rip'), k = r ? Math.max(0, t - r.t0) : 0; halves.forEach((h, i) => { const d = i ? 1 : -1; h.position.set(d * k * 1.3, -k * k * 4, 0); h.rotation.z = -d * k * 2.2; h.visible = k < 1.4; }); st.visible = k === 0; } };
  },
  jeans100(o = {}) {
    const g = new THREE.Group(), L = ['legL', 'legR'].map(n => { const k = new THREE.Group(); g.add(k); const s = M(o.skin || '#c58c5c'), w = M('#e8eef7'); for (const [y, h] of [[-.55, .2], [-1.05, .42], [-1.4, .16]]) { rb(.74, h, .06, .02, s, 0, y, .505, k); for (let i = 0; i < 6; i++) { const f = box(.04, .14, .04, w, -.32 + i * .13, y - h / 2, .54, k); f.rotation.z = (i % 3 - 1) * .3; } box(.8, .04, .05, w, 0, y + h / 2, .52, k); } return [n, k]; });
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); g.visible = !!A && A.c.root.visible; if (!A) return; g.position.set(0, 0, 0); for (const [n, k] of L) ride(k, A.c[n]); } };
  },
  kamra100(o = {}) {
    const g = new THREE.Group(), w = M(o.wall || '#4b5d8f', { roughness: .95 }), tr = M('#5a3a22'), X = 7, H = 11, x1 = 3.1, y0 = 2.2, y1 = 8.4;
    box(X - x1, H, .4, w, -(X + x1) / 2, H / 2, 0, g); box(X - x1, H, .4, w, (X + x1) / 2, H / 2, 0, g); box(2 * x1, y0, .4, w, 0, y0 / 2, 0, g); box(2 * x1, H - y1, .4, w, 0, (H + y1) / 2, 0, g); for (const s of [-1, 1]) box(.4, H, 22, w, s * X, H / 2, 11, g); box(2 * X, .3, 22, M('#6b4a32', { roughness: .9 }), 0, -.05, 11, g); box(2 * X, .3, 22, M('#39466e'), 0, H, 11, g);
    for (const s of [-1, 1]) box(.28, y1 - y0 + .5, .7, tr, s * x1, (y0 + y1) / 2, .1, g); for (const y of [y0, y1]) box(2 * x1 + .5, .28, .7, tr, 0, y, .1, g); const rod = cyl(.09, .09, 2 * x1 + 1.8, M('#c9a24a', { metalness: .6, roughness: .35 }), 0, y1 + .5, .75, g, 10); rod.rotation.z = Math.PI / 2;
    const cm = M(o.curtain || '#b3243c', { roughness: .95 }), cd = M('#8f1a2e', { roughness: .95 }); const C = [-1, 1].map(s => { const k = new THREE.Group(); k.position.set(s * (x1 + .55), 0, .75); g.add(k); for (let i = 0; i < 8; i++) { const f = cyl(.27, .3, y1 - y0 + 1.4, i % 2 ? cm : cd, -s * (i + .5) * .46, (y0 + y1) / 2 - .2, 0, k, 10); f.scale.z = .5; } return k; });
    return { obj: g, update(t, an) { const u = o.open ? 1 : io(prog(find(an, 'open'), t, .35)); for (const k of C) k.scale.x = 1 - .8 * u; } };
  },
  city100(o = {}) {
    const g = new THREE.Group(), nx = o.nx || 7, ny = o.ny || 9, r = rng(96), W = 3.4, H = 3.5, E = [], cols = ['#e86a92', '#3fb8b0', '#f2c14e', '#4a7fd6', '#a8c94a', '#c77dd6', '#f28c38'], lit = glow('#ffd98a', .55), blk = new THREE.MeshBasicMaterial({ color: '#141018' }), wh = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (let i = 0; i < nx; i++) { const x = (i - (nx - 1) / 2) * W, h = ny * H + (i % 3) * 1.2; box(W - .06, h, 2, M(cols[i % 7], { roughness: .9 }), x, h / 2, -1 - (i % 2) * .5, g); for (let j = 0; j < ny; j++) { const y = 2 + j * H, z = .02 - (i % 2) * .5; box(2.1, 2.1, .1, M('#f4efe2'), x, y, z, g); box(1.8, 1.8, .1, lit, x, y, z + .05, g).castShadow = false; const sk = M(['#c58c5c', '#d9a072', '#8a5a36'][(i + j) % 3]), hd = new THREE.Group(); hd.position.set(x, y, z + .16); g.add(hd); rb(1.15, .8, .1, .1, sk, 0, -.5, 0, hd); rb(1.2, .22, .12, .05, M(j % 2 ? '#1b120c' : '#e6e6e6'), 0, -.12, 0, hd); const ps = []; for (const s of [-1, 1]) { const e = mesh(new THREE.CircleGeometry(.17, 16), wh, false, false); e.position.set(s * .26, -.42, .07); hd.add(e); const p = mesh(new THREE.CircleGeometry(.085, 12), blk, false, false); p.position.set(s * .26, -.42, .08); hd.add(p); ps.push([p, s * .26]); } E.push([hd, ps, r() * 6, y]); } }
    return { obj: g, update(t) { for (const [h, ps, f, y] of E) { const d = Math.sin(t * 2.6 + f) > 0 ? 1 : -1; for (const [p, x] of ps) p.position.x = x + .07 * d; h.position.y = y + .12 * Math.sin(t * 3 + f) + .025 * Math.sin(t * 47 + f); } } };
  },
  belly100(o = {}) {
    const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const ball = mesh(new THREE.SphereGeometry(1, 44, 32), M(o.color || '#9fd0ff', { roughness: .65 })); ball.castShadow = true; b.add(ball);
    const wd = o.words || ['@#$!', '*%&!', '#@!?'], B = board(512, 256, (c, w, h) => { F(c, wd[0], w / 2, 74, 104, '#e8202a', 460); F(c, wd[1], w / 2, 188, 84, '#7a1fd6', 400); }); const dm = new THREE.Mesh(new THREE.SphereGeometry(1.012, 32, 20, Math.PI / 2 - .62, 1.24, 1.08, .78), new THREE.MeshStandardMaterial({ map: B.tx, transparent: true, roughness: .7 })); if (o.words !== null) b.add(dm);
    for (let i = 0; o.buttons !== false && i < 3; i++) { const a = .62 + i * .22; sph(.05, M('#ffffff'), 0, Math.cos(a), Math.sin(a), b, 8); }
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); g.visible = !!A && A.c.root.visible; if (!A) return; ride(g, A.c.upper); B.up(''); let v = Math.max(0, seq(an, 'set', t, o.v ?? 0, 'v', back)); for (const a of an || []) if (a.n === 'set' && t >= a.t0) v += .1 * Math.exp(-(t - a.t0) * 5) * Math.sin((t - a.t0) * 26); b.visible = v > .03; const j = 1 + (.012 + (o.shake || 0)) * Math.sin(t * (o.shake ? 31 : 5)); b.position.set(0, .72 - .05 * v, .25 + .26 * v); b.scale.set((.9 + .5 * v) * j, (.7 + .42 * v) / j, (.4 + .72 * v) * j); dm.visible = v > .4; } };
  },
  shawl100(o = {}) {   // big shawl over o.on's shoulders and belly (o.v = belly size); anim off {dur}: slides down and falls
    const g = new THREE.Group(), k = new THREE.Group(); g.add(k); const cl = M(o.color || '#8e1c4a', { roughness: .95, side: THREE.DoubleSide }), tr = M('#ffd21f', { roughness: .9 });
    const pts = []; for (let i = 0; i <= 18; i++) { const u = i / 18; pts.push(new THREE.Vector2(.62 + 1.1 * Math.sin(Math.min(1, u * 1.15) * Math.PI / 2) + .12 * u, 1 - u * 2.05)); }
    const w = mesh(new THREE.LatheGeometry(pts, 48), cl); k.add(w); for (const [y, r] of [[-1.02, 1.85], [-.82, 1.83]]) { const q = mesh(new THREE.TorusGeometry(r, .045, 8, 48), tr); q.rotation.x = Math.PI / 2; q.position.y = y; k.add(q); }
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); g.visible = !!A && A.c.root.visible; if (!A) return; ride(g, A.c.upper); const a = find(an, 'off'), u = prog(a, t, .45), v = o.v ?? 2; k.visible = u < 1; const s = 1 + .18 * v; k.scale.set(s * (1 + .25 * u), 1.5 * (1 - .75 * u), (s * .95) * (1 + .25 * u)); k.position.set(0, .75 - 3.0 * u * u, .1 + .16 * v); } };
  },
  gaali100(o = {}) {
    const g = new THREE.Group(), r = rng(o.seed || 97), S = ['@#$!', '#@!', '%&*!', '!!', '$#@*', '?!'], Q = [];
    for (let i = 0; i < (o.n || 16); i++) { const c = ['#e8202a', '#7a1fd6', '#ff7a00', '#111111'][i % 4], B = board(256, 128, (x, w, h) => { x.lineJoin = 'round'; x.font = "900 84px 'BS Black', Arial"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 18; x.strokeStyle = '#fff'; x.strokeText(S[i % 6], w / 2, h / 2); F(x, S[i % 6], w / 2, h / 2, 84, c); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: B.tx, transparent: true, depthWrite: false })); g.add(s); Q.push({ s, B, a: (r() - .5) * 1.9, e: r() * 1.1 - .15, v: 6 + r() * 7, d: r() * .6, k: .8 + r() * .7 }); }
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on), a = find(an, 'go'); g.visible = !!A && !!a && t >= a.t0; if (!g.visible) return; const p = wpos(g, A.c.neck, 0, .4, .8), yw = A.yaw || 0; g.position.set(0, 0, 0); const D = a.p.dur || 1.4; for (const q of Q) { q.B.up(''); const u = (t - a.t0) - q.d * D; q.s.visible = u > 0 && u < 1.5; if (!q.s.visible) continue; const R = q.v * (1 - Math.exp(-u * 2.2)) * .75, w = yw + q.a, z = (o.big || 1) * q.k * Math.min(1, u * 7) * 1.5; q.s.position.set(p.x + Math.sin(w) * R, p.y + q.e * R, p.z + Math.cos(w) * R * .8); q.s.scale.set(2 * z, z, 1); q.s.material.opacity = c01((1.5 - u) * 3); } } };
  },
  aag100(o = {}) {
    const g = new THREE.Group(), r = rng(5), fl = [['#ff5a1f', .85, 3.2], ['#ffb02e', .58, 2.4], ['#fff2b0', .3, 1.6]].map(([c, R, h]) => { const m = mesh(new THREE.ConeGeometry(R, h, 18), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .92 }), false, false); m.rotation.x = Math.PI; g.add(m); m.userData.h = h; return m; }), SM = [];
    for (let i = 0; i < 26; i++) { const m = mesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ color: i % 3 ? '#f1ece6' : '#d9cfc6', transparent: true, opacity: .9, roughness: 1 }), false, false); g.add(m); SM.push({ m, a: r() * 6.28, d: i / 26, v: 1.5 + r() * 2.5 }); }
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on), a = find(an, 'go'); g.visible = !!A && (!a || t >= a.t0); if (!g.visible) return; g.position.set(0, 0, 0); const p = wpos(g, A.c.hips, 0, -1.7, 0), k = t - (a ? a.t0 : -3); for (const m of fl) { const f = 1 + .18 * Math.sin(t * 43 + m.userData.h * 5); m.scale.set(1, f, 1); m.position.set(p.x, p.y - m.userData.h * f / 2, p.z); } for (const s of SM) { const u = ((k * 1.3 + s.d) % 1); s.m.visible = k > s.d * .77; const R = .5 + u * 1.7, y = o.air ? p.y - 2 - u * 9 : Math.max(.5, p.y - 2 - u * 5); s.m.position.set(p.x + Math.cos(s.a) * u * s.v * (o.air ? .4 : 1.5), y, p.z + Math.sin(s.a) * u * s.v * .8 - .3); s.m.scale.setScalar(R * .55); s.m.material.opacity = .9 * (1 - u); } } };
  },
  chaukhat100(o = {}) {
    const g = new THREE.Group(), W = o.w || 3, H = o.h || 6.6, m = M(o.wall || '#ffd98a', { roughness: .95 }), t = M('#7a4320'); for (const s of [-1, 1]) { box(9, 11, .7, m, s * (W / 2 + 4.5), 5.5, 0, g); rb(.4, H, 1.0, .06, t, s * (W / 2 + .1), H / 2, 0, g); } box(W + .1, 11 - H, .7, m, 0, (11 + H) / 2, 0, g); rb(W + .6, .4, 1.0, .06, t, 0, H + .1, 0, g);
    const cr = new THREE.Group(); g.add(cr); for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, b = box(.07, .9, .05, M('#3a2a1a'), s * (W / 2 + .75 + (i * .37 % 1)), 2.2 + (i * .83 % 2.4), .37, cr); b.rotation.z = i * 1.3; }
    return { obj: g, update(tt, an) { const a = find(an, 'crack'); cr.visible = !!a && tt >= a.t0; } };
  },
  balti100(o = {}) {
    const g = new THREE.Group(), k = new THREE.Group(); g.add(k); const st = M('#c3ccd6', { metalness: .55, roughness: .3, side: THREE.DoubleSide }), b = mesh(new THREE.CylinderGeometry(1.0, .74, 1.6, 26, 1, true), st); b.position.y = .8; k.add(b); cyl(.74, .74, .08, st, 0, .04, 0, k, 26); for (const [y, r] of [[1.6, 1.01], [.5, .83]]) { const q = mesh(new THREE.TorusGeometry(r, .05, 8, 28), st); q.rotation.x = Math.PI / 2; q.position.y = y; k.add(q); } const h = mesh(new THREE.TorusGeometry(1.0, .045, 8, 24, Math.PI), st); h.position.y = 1.55; h.rotation.x = o.up ? 0 : -1.25; k.add(h);
    const w = mesh(new THREE.CylinderGeometry(1, 1, .06, 26), new THREE.MeshStandardMaterial({ color: '#4cc3ff', roughness: .08, emissive: '#1479c4', emissiveIntensity: .35 }), false, true); k.add(w); const R = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(.3, .022, 6, 24), new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true })); m.rotation.x = Math.PI / 2; k.add(m); return m; });
    return { obj: g, update(t, an) { k.scale.setScalar(o.s ?? 1); const v = seq(an, 'set', t, o.lv ?? 0, 'lv'); w.visible = v > .01; const y = .1 + 1.4 * v, r = .74 + .26 * y / 1.6 - .03; w.position.y = y; w.scale.set(r, 1, r); R.forEach((m, i) => { const u = (t * 1.1 + i * .5) % 1; m.visible = v > .05 && o.drip !== false; m.position.y = y + .05; m.scale.setScalar(.3 + 1.9 * u); m.material.opacity = .8 * (1 - u); }); } };
  },
  drip100(o = {}) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#8fdcff', emissive: '#3aa8ff', emissiveIntensity: .5, roughness: .1 }), D = []; for (let i = 0; i < 6; i++) { const s = mesh(new THREE.SphereGeometry(.12, 12, 10), m, false, false); s.scale.y = 1.4; g.add(s); D.push(s); }
    return { obj: g, update(t, an, sh) { const A = act(sh, o.on); g.visible = !!A && A.c.root.visible; if (!A) return; g.position.set(0, 0, 0); D.forEach((s, i) => { const u = (t * 1.25 + i / 6) % 1, p = wpos(g, A.c.neck, (i % 2 ? 1 : -1) * .27, .42, .72), y1 = o.y ?? .9; s.position.set(p.x + ((o.x ?? p.x) - p.x) * u, p.y + (y1 - p.y) * u * u, p.z + ((o.z ?? p.z) - p.z) * u); s.visible = !find(an, 'stop') || t < find(an, 'stop').t0; }); } };
  },
  hisaab100(o = {}) {
    const g = new THREE.Group(), R = o.rows || [['SOMVAR', 40], ['MANGALVAR', 60]], cv = o.title || 'HANSI KA HISAAB', B = board(1024, 1024, (c, w, h) => { c.fillStyle = '#fff8e2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8c79a'; c.lineWidth = 3; for (let y = 210; y < h; y += 68) { c.beginPath(); c.moveTo(30, y); c.lineTo(w - 30, y); c.stroke(); } F(c, cv, w / 2, 110, 96, '#c4162a', 920); R.forEach(([d, n], i) => { const y = 300 + i * 220; F(c, d, 300, y, 84, '#1b2a6b', 470); F(c, String(n), 830, y, 150, '#e8202a', 230); c.strokeStyle = '#1b2a6b'; c.lineWidth = 9; for (let k = 0; k < 15; k++) { const x = 90 + k * 30 + (k / 5 | 0) * 28; if (k % 5 === 4) { c.beginPath(); c.moveTo(x - 128, y + 112); c.lineTo(x - 8, y + 62); c.stroke(); } else { c.beginPath(); c.moveTo(x, y + 60); c.lineTo(x + 3, y + 116); c.stroke(); } } }); });
    const W = o.w || 4.2; box(W + .16, W + .16, .08, M('#b98a52'), 0, 0, 0, g); const p = new THREE.Mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({ map: B.tx, roughness: .9 })); p.position.z = .05; g.add(p); for (const s of [-1, 1]) sph(.12, M('#e8202a'), s * (W / 2 - .2), W / 2 - .15, .1, g, 10); return { obj: g, update() { B.up(''); } };
  },
  stool100(o = {}) { const g = new THREE.Group(), s = o.s ?? 1, W = M('#b8743a', { roughness: .7 }); rb(1.9, .22, 1.7, .08, W, 0, 1.12, 0, g); for (const x of [-.72, .72]) for (const z of [-.6, .6]) box(.2, 1.05, .2, M('#8a5228'), x, .52, z, g); g.scale.setScalar(s); return { obj: g }; },
  rumaal100() { const g = new THREE.Group(); const w = M('#ffffff', { roughness: .95, side: THREE.DoubleSide }), b = M('#2b7bf0', { side: THREE.DoubleSide }); box(1.1, 1.1, .04, w, 0, -.35, .1, g); box(1.12, .07, .05, b, 0, -.82, .1, g); box(.07, 1.1, .05, b, -.46, -.35, .1, g); box(.07, 1.1, .05, b, .46, -.35, .1, g); return { obj: g, hold: { pos: [0, .1, .45], rot: [1.45, 0, 0] } }; },
  mic100() { const g = new THREE.Group(); cyl(.12, .16, 1.0, M('#1c1c22', { roughness: .4 }), 0, 0, 0, g, 14); sph(.27, M('#c3ccd6', { metalness: .7, roughness: .35 }), 0, .62, 0, g, 16); return { obj: g, hold: { pos: [0, .05, .2], rot: [1.2, 0, 0] }, update() { } }; },
});
