// Ep 43 "गाली सच हो जाती है" props (whatever gaali you say comes literally true).
// auto43   : Indian auto-rickshaw (green body, yellow top, black canopy). Front wheel at +z. Seats: driver seat top y ~2.3 at
//            local [0,_,1.0]; rear bench top y ~2.1 at local [0,_,-1.4]. o.night (steady headlight glow), o.color/o.top.
//            anims drive {dur} (wheels spin + body jiggle; the prop itself stays put, use speed43 for motion).
// owl43    : blocky owl. o.size, o.mooch (grey moustache), o.topi (cap colour), o.glasses, o.glow (steady yellow night eyes).
//            o.on = cast name + o.perch 'shoulderR'|'shoulderL'|'head' (rides on that actor, uses the real head bone).
//            anims pop {dur} (appears, elastic), turn {deg, dur} (head yaw), hoot {dur} (beak + body bob), flap {dur}.
// musk43   : a ring of chhachhundars (grey shrews with long pink noses) running round o.r (default 3) — o.n (6), o.speed.
//            anims pop (appear), run (they run while t in [t0, t0+dur]; default whole shot after pop)
// thela43  : sabzi thela (4-wheel wooden cart) piled with tomatoes, cabbages, potatoes, onions, + price board o.text.
// dog43    : the neighbour aunty as a dog: big blocky dog wearing a dupatta (o.odhni), bindi; o.cap (chowkidar cap), o.lathi.
//            anims pop, bark {dur}. Sits (o.sit) or stands.
// pig43    : pink blocky pig in a white neta topi + marigold mala; o.sash text (e.g. "विजेता"). anims pop, cheer {dur} (hops).
// redbutt43: glowing red patches on the backside of each actor in o.on (array) — anims on {dur} (fade in). steady.
// speed43  : horizontal speed streaks (motion lines) for a static vehicle; o.len, o.n. steady scroll, no flicker.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const glow = (c, i = 1.4) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .5 });
function popScale(an, t, startOn = true) {
  const p = an.find(a => a.n === 'pop'); if (!p) return startOn ? 1 : 1;
  if (t < p.t0) return 0; const u = clamp01((t - p.t0) / (p.dur || .45)); return Math.max(.001, back(u));
}
function sign(text, w, h, bg = '#ffffff', fg = '#111111') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const x = cv.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lines = String(text).split('\n'); let fs = Math.min(cv.height / (lines.length * 1.25), 120);
  x.font = `900 ${fs}px 'BS Deva', 'BS Black', sans-serif`;
  for (const l of lines) while (x.measureText(l).width > cv.width * .9 && fs > 10) { fs -= 2; x.font = `900 ${fs}px 'BS Deva', 'BS Black', sans-serif`; }
  lines.forEach((l, i) => x.fillText(l, cv.width / 2, cv.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.2));
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }), false);
}
function bone(sh, name, part) {   // world position of an actor's head/hips + its yaw quaternion
  const A = sh?.actors?.[name]; if (!A) return null; const o = part === 'hips' ? A.c.hips : A.c.head; if (!o) return null;
  o.updateMatrixWorld(true); const p = new THREE.Vector3(); o.getWorldPosition(p);
  const q = new THREE.Quaternion(); A.c.root.getWorldQuaternion(q); return { p, q, s: A.c.root.scale.y };
}
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }

Object.assign(PROPS, {
  auto43(o = {}) {
    const g = new THREE.Group(); const b = new THREE.Group(); g.add(b);
    const green = M(o.color || '#1f9a4a'), yel = M(o.top || '#ffd21f'), blk = M('#1b1b1f'), chrome = M('#c9ccd2', { metalness: .6, roughness: .3 }), seatM = M('#5a2b1a');
    // floor + rear body
    const flr = rb(4.4, .5, 6.4, .15, green); flr.position.set(0, 1.25, -.4); b.add(flr);
    const rear = rb(4.4, 1.6, 2.6, .3, green); rear.position.set(0, 2.1, -2.3); b.add(rear);
    // rear bench + driver seat
    box(3.8, .35, 1.4, seatM, 0, 1.95, -1.6, b); box(3.8, 1.4, .35, seatM, 0, 2.7, -2.35, b);
    box(1.6, .35, 1.1, seatM, 0, 2.15, 1.0, b);
    // front nose (tapered) + windshield frame
    const nose = rb(2.6, 2.4, 1.2, .35, green); nose.position.set(0, 2.4, 3.2); b.add(nose);
    box(2.8, .5, .3, yel, 0, 3.75, 3.2, b);
    const glass = mesh(new THREE.PlaneGeometry(2.6, 2.2), new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: .22, roughness: .1 }), false); glass.position.set(0, 5.0, 3.05); b.add(glass);
    // pillars + canopy roof (black with yellow trim)
    for (const [x, z] of [[-2.1, 3.0], [2.1, 3.0], [-2.1, -3.5], [2.1, -3.5]]) box(.18, 5.6, .18, blk, x, 4.2, z, b);
    const roof = rb(4.7, .45, 7.2, .2, blk); roof.position.set(0, 7.15, -.3); b.add(roof); box(4.75, .18, 7.25, yel, 0, 6.87, -.3, b);
    // handlebar
    const hb = cyl(.07, .07, 2.0, chrome, 0, 3.5, 2.5, b, 8); hb.rotation.z = Math.PI / 2;
    // headlight
    const hl = sph(.32, o.night ? glow('#fff4c0', 2.2) : M('#fff8dc'), 0, 2.9, 3.85, b, 14);
    if (o.night) { const L = new THREE.SpotLight('#fff1c0', 60, 30, .5, .6, 1.2); L.position.set(0, 2.9, 4); L.target.position.set(0, 0, 18); b.add(L, L.target); }
    // plate
    const pl = sign(o.plate || 'UP 32 गाली', 1.8, .45, '#ffd21f'); pl.position.set(0, 1.55, 3.82); b.add(pl);
    // wheels
    const wheels = [];
    for (const [x, z] of [[0, 3.3], [-2.2, -2.6], [2.2, -2.6]]) {
      const w = new THREE.Group(); w.position.set(x, .75, z); g.add(w); const ty = cyl(.75, .75, .5, blk, 0, 0, 0, w, 16); ty.rotation.z = Math.PI / 2;
      const hub = cyl(.3, .3, .55, chrome, 0, 0, 0, w, 10); hub.rotation.z = Math.PI / 2; box(.56, .1, 1.2, chrome, 0, 0, 0, w); wheels.push(w);
    }
    return { obj: g, update(t, an = []) {
      let sp = 0; for (const a of an) if (a.n === 'drive' && t >= a.t0 && t <= a.t0 + (a.dur || 99)) sp = 1;
      for (const w of wheels) w.rotation.x = sp ? t * 9 : 0;
      b.position.y = sp ? .06 * Math.sin(t * 23) + .04 * Math.sin(t * 9.3) : 0; b.rotation.z = sp ? .012 * Math.sin(t * 7.1) : 0;
    } };
  },

  owl43(o = {}) {
    const g = new THREE.Group(); const k = new THREE.Group(); g.add(k); const S = o.size ?? 1;
    const brown = M(o.color || '#8a5a32'), belly = M('#e8cfa0'), dark = M('#5a3820'), white = M('#ffffff'), orange = M('#ff9a1f'), blk = M('#111111');
    const body = rb(1.7, 1.9, 1.5, .55, brown); body.position.y = 1.15; k.add(body);
    const bl = rb(1.15, 1.25, .2, .3, belly); bl.position.set(0, 1.0, .72); k.add(bl);
    for (let i = 0; i < 3; i++) box(.7 - i * .1, .06, .05, dark, 0, .7 + i * .3, .83, k);
    const head = new THREE.Group(); head.position.y = 2.15; k.add(head);
    head.add(rb(1.9, 1.35, 1.55, .5, brown));
    for (const s of [-1, 1]) {   // ear tufts
      const tuft = mesh(new THREE.ConeGeometry(.28, .7, 4), dark); tuft.position.set(s * .62, .85, 0); tuft.rotation.z = -s * .35; head.add(tuft);
      const disc = cyl(.42, .42, .12, white, s * .45, .08, .74, head, 18); disc.rotation.x = Math.PI / 2;
      const iris = cyl(.27, .27, .13, o.glow ? glow('#ffd21f', 1.8) : M('#ffcc1a'), s * .45, .08, .79, head, 16); iris.rotation.x = Math.PI / 2;
      const pup = cyl(.14, .14, .14, blk, s * .45, .08, .84, head, 12); pup.rotation.x = Math.PI / 2;
      sph(.05, white, s * .45 + .06, .16, .91, head, 6);
      const brow = box(.5, .1, .08, dark, s * .45, .52, .76, head); brow.rotation.z = s * .25;
    }
    const beak = mesh(new THREE.ConeGeometry(.17, .45, 4), orange); beak.rotation.x = Math.PI / 2 + .35; beak.position.set(0, -.18, .85); head.add(beak);
    if (o.mooch) { for (const s of [-1, 1]) { const m = rb(.55, .16, .12, .06, M(o.mooch === true ? '#d9d9d9' : o.mooch)); m.position.set(s * .3, -.42, .8); m.rotation.z = s * -.25; head.add(m); } }
    if (o.topi) { const tp = rb(1.5, .45, 1.1, .12, M(o.topi)); tp.position.set(0, .85, 0); head.add(tp); }
    if (o.glasses) { for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.4, .05, 6, 18), blk); r.position.set(s * .45, .08, .9); head.add(r); } box(.25, .05, .05, blk, 0, .12, .92, head); }
    if (o.tie) { const tie = box(.24, .7, .06, M(o.tie), 0, 1.5, .78, k); tie.rotation.z = .04; }
    const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .88, 1.7, 0); k.add(w); const m = rb(.3, 1.4, 1.1, .12, dark); m.position.y = -.6; w.add(m); return w; });
    for (const s of [-1, 1]) for (const d of [-.15, 0, .15]) box(.08, .1, .35, orange, s * .4 + d, .05, .55, k);
    k.scale.setScalar(S);
    return { obj: g, update(t, an = [], sh) {
      let sc = popScale(an, t), yaw = 0, bob = 0, flap = 0, beakO = 0;
      for (const a of an) {
        if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .8));
        if (a.n === 'turn') yaw = (a.p?.deg ?? 180) * io(u);
        if (a.n === 'hoot' && u < 1) { bob = .12 * Math.sin(u * Math.PI * 4); beakO = Math.sin(u * Math.PI * 4); }
        if (a.n === 'flap' && u < 1) flap = Math.sin(u * Math.PI * 8) * .9;
      }
      head.rotation.y = THREE.MathUtils.degToRad(yaw); k.position.y = Math.abs(bob); beak.rotation.x = Math.PI / 2 + .35 + .3 * beakO;
      wings[0].rotation.z = -flap; wings[1].rotation.z = flap;
      k.scale.setScalar(S * sc); g.visible = sc > .01;
      if (o.on) {
        const B = bone(sh, o.on, 'head'); if (!B) return;
        const off = o.perch === 'head' ? new THREE.Vector3(0, .9, 0) : new THREE.Vector3(o.perch === 'shoulderL' ? 1.15 : -1.15, -1.05, -.1);
        const P = B.p.clone().add(off.multiplyScalar(B.s).applyQuaternion(B.q));
        g.position.copy(toLocal(g, P)); g.quaternion.copy(B.q); if (g.parent) { const pq = new THREE.Quaternion(); g.parent.getWorldQuaternion(pq); g.quaternion.premultiply(pq.invert()); }
      }
    } };
  },

  musk43(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 6, R = o.r ?? 3, sp = o.speed ?? 2.2; const grey = M('#7d7f86'), pink = M('#ff9fb0'), blk = M('#111');
    const mice = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Group(); g.add(m);
      const b = rb(.55, .45, 1.0, .2, grey); b.position.y = .3; m.add(b);
      const nose = mesh(new THREE.ConeGeometry(.13, .7, 8), pink); nose.rotation.x = Math.PI / 2; nose.position.set(0, .32, .8); m.add(nose);
      for (const s of [-1, 1]) { sph(.06, blk, s * .14, .45, .45, m, 6); sph(.1, pink, s * .2, .55, .25, m, 6); }
      const tail = box(.07, .07, .9, pink, 0, .25, -.9, m); tail.rotation.x = -.2;
      mice.push([m, i / n * Math.PI * 2, (i % 3) * .35]);
    }
    return { obj: g, update(t, an = []) {
      const sc = popScale(an, t); g.visible = sc > .01; const S = o.size ?? 1;
      const r = an.find(a => a.n === 'run'); const run = !r || (t >= r.t0 && t <= r.t0 + (r.dur || 99));
      for (const [m, a0, ph] of mice) {
        const a = a0 + (run ? t * sp : 0), rr = R * (1 + .12 * Math.sin(t * 3 + ph * 7));
        m.position.set(Math.cos(a) * rr, run ? Math.abs(Math.sin(t * 14 + ph * 9)) * .25 : 0, Math.sin(a) * rr); m.rotation.y = -a; m.scale.setScalar(S * sc);
      }
    } };
  },

  thela43(o = {}) {
    const g = new THREE.Group(); const wood = M('#a8743a'), dark = M('#6b4420'), blk = M('#1b1b1f');
    box(6.0, .35, 3.4, wood, 0, 2.3, 0, g); for (const s of [-1, 1]) box(6.0, .45, .15, dark, 0, 2.65, s * 1.65, g);
    for (const s of [-1, 1]) { const hnd = box(2.2, .14, .14, dark, -4.0, 2.3, s * 1.2, g); }
    for (const [x, z] of [[-2.2, -1.7], [-2.2, 1.7], [2.2, -1.7], [2.2, 1.7]]) { const w = cyl(1.0, 1.0, .25, blk, x, 1.0, z, g, 16); w.rotation.x = Math.PI / 2; box(.15, 1.3, .15, dark, x, 1.7, z * .9, g); }
    const piles = [['#e8282b', .34, -2.0], ['#3fae3a', .5, -.6], ['#b98a4a', .3, .8], ['#8e3a8a', .3, 2.1]];
    for (const [c, r, x] of piles) { const m = M(c); let k = 0; for (let ly = 0; ly < 3; ly++) for (let i = 0; i < 6 - ly * 2; i++) { const zz = (i - (5 - ly * 2) / 2) * r * 1.7; sph(r, m, x + ((k++ % 2) - .5) * r * .8, 2.8 + ly * r * 1.4, zz * .8, g, 10); } }
    box(.12, 2.2, .12, dark, 2.9, 3.6, -1.4, g); const bd = sign(o.text || 'ताज़ी सब्ज़ी', 2.4, .9); bd.position.set(2.9, 4.6, -1.3); g.add(bd);
    return { obj: g };
  },

  dog43(o = {}) {
    const g = new THREE.Group(); const k = new THREE.Group(); g.add(k); const c = M(o.color || '#c8894a'), lt = M('#e8c49a'), blk = M('#111');
    const sit = !!o.sit;
    const body = rb(1.2, 1.1, 2.3, .35, c); body.position.set(0, sit ? 1.5 : 1.35, sit ? -.2 : 0); body.rotation.x = sit ? -.55 : 0; k.add(body);
    const head = new THREE.Group(); head.position.set(0, sit ? 2.75 : 2.15, sit ? .75 : 1.3); k.add(head);
    head.add(rb(1.1, 1.0, 1.0, .3, c)); box(.62, .42, .55, lt, 0, -.18, .62, head); sph(.13, blk, 0, -.02, .92, head, 8);
    for (const s of [-1, 1]) { const e = rb(.26, .65, .35, .1, M('#8a5a2b')); e.position.set(s * .58, .1, -.05); e.rotation.z = s * .3; head.add(e); box(.13, .15, .05, blk, s * .24, .18, .51, head); }
    sph(.07, M('#e8102a'), 0, .38, .51, head, 8);   // bindi
    const mouth = box(.36, .07, .05, blk, 0, -.33, .9, head);
    if (o.odhni !== false) { const od = M(o.odhni || '#ff4fa3'); const sc = rb(1.35, .28, 1.25, .12, od); sc.position.set(0, .55, -.05); head.add(sc); const tail2 = box(.3, 1.2, .1, od, .45, -.3, -.6, head); tail2.rotation.z = .2; }
    if (o.cap) { const cp = cyl(.55, .6, .35, M(o.cap), 0, .66, 0, head, 14); box(.7, .06, .45, blk, 0, .52, .45, head); }
    const legs = []; for (const sx of [-.38, .38]) for (const sz of sit ? [.6, -.7] : [-.8, .8]) { const l = box(.34, sit && sz < 0 ? .5 : 1.0, .34, c, sx, sit && sz < 0 ? .25 : .5, sz, k); legs.push(l); }
    const tail = box(.18, .18, .9, c, 0, sit ? .6 : 1.75, sit ? -1.4 : -1.4, k); tail.rotation.x = .7;
    if (o.lathi) { const la = cyl(.07, .07, 3.4, M('#8a5a2b'), .75, 1.7, .9, k, 8); la.rotation.z = .15; }
    const S = o.size ?? 1.5;
    return { obj: g, update(t, an = []) {
      const sc = popScale(an, t); k.scale.setScalar(S * sc); g.visible = sc > .01; let bark = 0;
      for (const a of an) if (a.n === 'bark' && t >= a.t0 && t < a.t0 + (a.dur || .8)) bark = Math.abs(Math.sin((t - a.t0) * 18));
      head.rotation.x = -.25 * bark; mouth.scale.y = 1 + 5 * bark; tail.rotation.y = .6 * Math.sin(t * 12);
    } };
  },

  pig43(o = {}) {
    const g = new THREE.Group(); const k = new THREE.Group(); g.add(k); const pk = M('#ff9fb5'), dk = M('#e06d8c'), blk = M('#111'), wh = M('#ffffff');
    const body = rb(1.9, 1.6, 2.6, .55, pk); body.position.y = 1.55; k.add(body);
    const head = new THREE.Group(); head.position.set(0, 2.35, 1.45); k.add(head);
    head.add(rb(1.5, 1.35, 1.2, .45, pk)); const sn = rb(.7, .5, .3, .15, dk); sn.position.set(0, -.15, .68); head.add(sn);
    for (const s of [-1, 1]) { sph(.07, blk, s * .15, -.15, .84, head, 6); box(.16, .2, .05, blk, s * .34, .22, .61, head); const e = mesh(new THREE.ConeGeometry(.28, .5, 4), dk); e.position.set(s * .5, .78, 0); e.rotation.z = -s * .4; head.add(e); }
    if (o.topi !== false) { const tp = rb(1.3, .42, .95, .1, wh); tp.position.set(0, .82, -.05); tp.rotation.x = -.1; head.add(tp); }
    for (const sx of [-.55, .55]) for (const sz of [-.85, .85]) box(.45, .9, .45, pk, sx, .45, sz, k);
    const tail = mesh(new THREE.TorusGeometry(.2, .06, 6, 12, Math.PI * 1.6), dk); tail.position.set(0, 1.9, -1.35); k.add(tail);
    if (o.mala !== false) { const mm = [M('#ff8a00'), M('#ffd21f')]; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; sph(.17, mm[i % 2], Math.cos(a) * .95, 2.2 + Math.sin(a) * .22, 1.0 + Math.sin(a) * .5, k, 8); } }
    if (o.sash) { const s = sign(o.sash, 1.7, .42, '#ff3b30', '#ffffff'); s.position.set(1.0, 1.6, 0); s.rotation.y = Math.PI / 2; k.add(s); const s2 = s.clone(); s2.position.x = -1.0; s2.rotation.y = -Math.PI / 2; k.add(s2); }
    const S = o.size ?? 1.5;
    return { obj: g, update(t, an = []) {
      const sc = popScale(an, t); k.scale.setScalar(S * sc); g.visible = sc > .01; let hop = 0;
      for (const a of an) if (a.n === 'cheer' && t >= a.t0 && t < a.t0 + (a.dur || 1.5)) hop = Math.abs(Math.sin((t - a.t0) * 7)) * .7;
      k.position.y = hop * S; tail.rotation.z = t * 6;
    } };
  },

  redbutt43(o = {}) {
    const g = new THREE.Group(); const names = o.on || []; const parts = names.map(() => { const p = new THREE.Group(); g.add(p);
      for (const s of [-1, 1]) { const m = rb(.75, .65, .2, .2, glow('#ff1a1a', 1.5)); m.position.set(s * .42, 0, 0); p.add(m); } return p; });
    return { obj: g, update(t, an = [], sh) {
      const a = an.find(x => x.n === 'on'); const u = a ? clamp01((t - a.t0) / (a.dur || .3)) : 1;
      names.forEach((nm, i) => { const B = bone(sh, nm, 'hips'); const p = parts[i]; if (!B || u <= 0) { p.visible = false; return; } p.visible = true;
        const P = B.p.clone().add(new THREE.Vector3(0, -.05, -.62).multiplyScalar(B.s).applyQuaternion(B.q));
        p.position.copy(toLocal(g, P)); p.quaternion.copy(B.q); p.scale.setScalar(B.s * u * (1 + .08 * Math.sin(t * 6))); });
    } };
  },

  speed43(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 10, L = o.len ?? 14; const ms = [];
    for (let i = 0; i < n; i++) { const m = box(.08, .08, 2 + (i % 3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55 }), 0, 0, 0, g); m.castShadow = false; ms.push([m, (i * .61803) % 1, .6 + (i * 1.7) % 4.5, ((i * .37) % 1 - .5) * 6]); }
    return { obj: g, update(t) { for (const [m, ph, y, x] of ms) { const u = (ph + t * .9) % 1; m.position.set(x, y, L / 2 - u * L); } } };
  },
});
