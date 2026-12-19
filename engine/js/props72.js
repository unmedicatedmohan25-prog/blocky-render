// Ep 72 "Ulta mohalla" props (muh se hagte, gaand se khate). Everything stays CARTOON: a glossy brown swirl blob, never realistic.
// umb72    : umbrella that follows a cast member (o.follow) and OPENS at anim 'open' {dur}. Before it opens it is folded small.
//            o.color/o.color2, o.r radius, o.y canopy height. Without follow it stands at o.at.
// poo72    : glossy brown swirl blob with cartoon eyes. o.s scale. anims: pop {dur} (appears), arc {dur, from:[x,y,z]} (flies from
//            'from' to the prop position along a parabola, then squash), fall {dur, h} (drops from h above), vanish.
// poorain72: many small blobs falling over a box area o.x [a,b], o.z [a,b], from o.top to o.land (y); anim 'rain' {dur} = stagger window.
//            Each blob squashes flat on landing (splat). o.n count, o.seed.
// splat72  : flat brown splash disc on the ground/umbrella at o.at; anim 'pop' {dur}.
// commode72: white toilet (seat height ~1.3). o.s scale.
// truck72  : green municipal garbage truck with "NAGAR NIGAM" on the side; faces +x. o.s scale.
// drench72 : tints cast member o.on glossy brown from anim 'drench' {dur} (lerps every material, reverts before t0) +
//            drip blobs on head/shoulders.
// paper72  : open newspaper held by o.on (follows the hands area, in front of chest).
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, fitText } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const back = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const fontOK = () => { try { return document.fonts.check("900 50px 'BS Black'"); } catch { return true; } };
const BROWN = '#7a4a22', BROWN2 = '#93592a';
function blob(s = 1, eyes = true) {
  const g = new THREE.Group(); const m = M(BROWN, { roughness: .28, metalness: .05 }), m2 = M(BROWN2, { roughness: .28 });
  const t1 = mesh(new THREE.TorusGeometry(.42, .2, 10, 22), m); t1.rotation.x = Math.PI / 2; t1.position.y = .2; g.add(t1);
  const t2 = mesh(new THREE.TorusGeometry(.28, .17, 10, 20), m2); t2.rotation.x = Math.PI / 2; t2.position.y = .48; g.add(t2);
  sph(.22, m, 0, .58, 0, g, 14); const tip = mesh(new THREE.ConeGeometry(.14, .34, 12), m2); tip.position.y = .86; tip.rotation.z = .35; g.add(tip);
  sph(.3, m, 0, .18, 0, g, 14);
  if (eyes) for (const x of [-.13, .13]) { sph(.085, M('#ffffff', { roughness: .4 }), x, .5, .3, g, 10); sph(.04, M('#111'), x, .5, .37, g, 8); }
  g.scale.setScalar(s); return g;
}
function headObj(sh, name) { const A = sh?.actors?.[name]; return A && A.c.head ? A.c.head : null; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }

Object.assign(PROPS, {
  umb72(o = {}) {
    const g = new THREE.Group(); const rig = new THREE.Group(); g.add(rig);
    const m = M(o.color || '#e8436f', { roughness: .55, side: THREE.DoubleSide }), m2 = M(o.color2 || '#ffffff', { roughness: .55, side: THREE.DoubleSide });
    const R = o.r || 2.0, Y = o.y ?? 6.6;
    const can = new THREE.Group(); can.position.y = Y; rig.add(can);
    for (let i = 0; i < 8; i++) { const seg = mesh(new THREE.ConeGeometry(R, .9, 2, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? m : m2); can.add(seg); }
    sph(.1, M('#333'), 0, .5, 0, can, 8);
    cyl(.05, .05, Y - 2.2, M('#333'), 0, (Y + 2.2) / 2, 0, rig, 6);
    const hk = mesh(new THREE.TorusGeometry(.16, .05, 6, 12, Math.PI), M('#5a3a1e')); hk.position.set(.16, 2.25, 0); hk.rotation.z = Math.PI; rig.add(hk);
    const wp = new THREE.Vector3(), wq = new THREE.Quaternion(), e = new THREE.Euler();
    return { obj: g, update(t, an, sh) {
      let k = o.open0 ? 1 : 0;
      for (const a of an || []) if (a.n === 'open' && t >= a.t0) k = Math.max(.02, back(clamp01((t - a.t0) / (a.dur || .35))));
      can.scale.set(.12 + .88 * k, .4 + .6 * Math.min(1, k), .12 + .88 * k);
      if (!o.follow) return; const A = sh?.actors?.[o.follow]; if (!A) return;
      A.c.root.updateWorldMatrix(true, false); A.c.root.getWorldPosition(wp); A.c.root.getWorldQuaternion(wq); e.setFromQuaternion(wq, 'YXZ');
      const s = A.c.root.getWorldScale(new THREE.Vector3()).y;
      const off = new THREE.Vector3((o.x ?? .85) * s, 0, (o.z ?? .3) * s).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.y); wp.add(off);
      rig.position.copy(toLocal(g, wp)); rig.scale.setScalar(s); rig.rotation.y = e.y; rig.visible = A.c.root.visible;
    } };
  },

  poo72(o = {}) {
    const g = new THREE.Group(); const b = blob(o.s ?? .9, o.eyes !== false); g.add(b);
    return { obj: g, update(t, an) {
      let sc = 1, pos = new THREE.Vector3(), sq = 1, vis = true;
      for (const a of an || []) {
        const u = clamp01((t - a.t0) / (a.dur || .5));
        if (a.n === 'pop') { if (t < a.t0) vis = false; else sc *= Math.max(.001, back(u)); }
        if (a.n === 'vanish' && t >= a.t0) sc *= 1 - io(u);
        if (a.n === 'arc' || a.n === 'fall') {
          const from = a.n === 'arc' ? new THREE.Vector3(...(a.p.from || [0, 5, 0])).sub(g.position) : new THREE.Vector3(0, a.p.h ?? 6, 0);
          if (t < a.t0) { vis = a.p.show ?? false; pos.copy(from); }
          else if (u < 1) { pos.copy(from).multiplyScalar(1 - u); if (a.n === 'arc') pos.y += (a.p.lift ?? 2.2) * 4 * u * (1 - u); else pos.y = from.y * (1 - u * u); }
          else { const w = clamp01((t - a.t0 - (a.dur || .5)) / .18); sq = 1 - .45 * Math.sin(Math.PI * Math.min(1, w)) ; }
        }
      }
      b.position.copy(pos); b.scale.set((o.s ?? .9) * sc / Math.sqrt(sq), (o.s ?? .9) * sc * sq, (o.s ?? .9) * sc / Math.sqrt(sq));
      g.visible = vis && sc > .01;
    } };
  },

  poorain72(o = {}) {
    const g = new THREE.Group(); let seed = o.seed || 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const N = o.n || 18, X = o.x || [-6, 6], Z = o.z || [-2, 4], top = o.top ?? 14, land = o.land ?? 6.6;
    const items = []; for (let i = 0; i < N; i++) { const b = blob(o.s ?? .42, false); g.add(b); items.push({ b, x: X[0] + r() * (X[1] - X[0]), z: Z[0] + r() * (Z[1] - Z[0]), d: r(), ry: r() * 6 }); }
    return { obj: g, update(t, an) {
      const a = (an || []).find(q => q.n === 'rain'); const s0 = o.s ?? .42;
      for (const it of items) {
        if (!a || t < a.t0 + it.d * (a.dur || 1.5)) { it.b.visible = false; continue; }
        const tt = t - a.t0 - it.d * (a.dur || 1.5), fallT = .45, u = clamp01(tt / fallT);
        it.b.visible = true; it.b.rotation.y = it.ry;
        const y = top + (land - top) * u * u; it.b.position.set(it.x, y, it.z);
        if (u >= 1) { const w = clamp01((tt - fallT) / .2); const sq = 1 - .6 * w; it.b.scale.set(s0 * (1 + .5 * w), s0 * sq, s0 * (1 + .5 * w)); }
        else it.b.scale.setScalar(s0);
      }
    } };
  },

  splat72(o = {}) {
    const g = new THREE.Group(); const m = M(BROWN, { roughness: .3 });
    const d = mesh(new THREE.CylinderGeometry(.7, .7, .06, 20), m); g.add(d);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; sph(.18, m, Math.cos(a) * .85, .03, Math.sin(a) * .85, g, 8).scale.y = .4; }
    const S = o.s ?? 1;
    return { obj: g, update(t, an) {
      let sc = 1; for (const a of an || []) if (a.n === 'pop') sc = t < a.t0 ? 0 : back(clamp01((t - a.t0) / (a.dur || .25)));
      g.scale.setScalar(S * Math.max(.001, sc)); g.visible = sc > .01;
    } };
  },

  commode72(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); B.scale.setScalar(o.s ?? 1); g.add(B);
    const w = M('#f6f7fb', { roughness: .25 }), gr = M('#d9dde5', { roughness: .3 });
    cyl(.55, .4, 1.0, w, 0, .5, 0, B, 20);
    const bowl = mesh(new THREE.CylinderGeometry(.8, .55, .35, 22), w); bowl.position.y = 1.15; bowl.scale.z = 1.2; B.add(bowl);
    const seat = mesh(new THREE.TorusGeometry(.6, .13, 8, 22), M('#ffffff', { roughness: .3 })); seat.rotation.x = Math.PI / 2; seat.position.y = 1.34; seat.scale.y = 1.2; B.add(seat);
    box(1.5, 1.4, .5, w, 0, 1.75, -.85, B); box(1.6, .14, .6, gr, 0, 2.5, -.85, B); box(.3, .08, .1, M('#b8bec8', { metalness: .6 }), .5, 2.2, -.58, B);
    return { obj: g };
  },

  truck72(o = {}) {
    const g = new THREE.Group(); const B = new THREE.Group(); B.scale.setScalar(o.s ?? 1); g.add(B);
    const gn = M('#1f9e4a', { roughness: .45 }), dk = M('#26282e'), wt = M('#f4f4f0'), gl = M('#9fd8ff', { roughness: .1 });
    box(7.0, 3.4, 3.4, gn, -1.2, 2.6, 0, B); box(2.6, 2.6, 3.2, wt, 3.4, 2.2, 0, B); box(.1, 1.1, 2.6, gl, 4.72, 2.9, 0, B);
    box(7.2, .3, 3.6, M('#e8a21f'), -1.2, 4.4, 0, B);
    for (const x of [-3.6, -.6, 3.2]) for (const z of [-1.6, 1.6]) { const wh = cyl(.75, .75, .5, dk, x, .75, z, B, 18); wh.rotation.x = Math.PI / 2; }
    const cv = document.createElement('canvas'); cv.width = 700; cv.height = 300; const cx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    let drawn = null; const draw = () => { cx.fillStyle = '#1f9e4a'; cx.fillRect(0, 0, 700, 300); cx.fillStyle = '#ffffff'; cx.fillRect(20, 20, 660, 260);
      fitText(cx, ['NAGAR NIGAM', 'SAFAI GAADI'], 700, 300, { color: '#11603a', maxSize: 110 }); tx.needsUpdate = true; };
    for (const z of [1.72, -1.72]) { const p = mesh(new THREE.PlaneGeometry(5.6, 2.4), new THREE.MeshBasicMaterial({ map: tx })); p.position.set(-1.2, 2.7, z); if (z < 0) p.rotation.y = Math.PI; B.add(p); }
    return { obj: g, update() { const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; } } };
  },

  drench72(o = {}) {
    const g = new THREE.Group(); const target = new THREE.Color(BROWN); let saved = null;
    const drips = new THREE.Group(); g.add(drips);
    const dm = M(BROWN, { roughness: .25 });
    // v2 (ep72 fix 2026-12-20): small dribbles on top of the head + thin drips down the face (no big cap, no side 'ear' blobs).
    for (const [x, y, z, s] of [[-.22, .74, .18, .12], [.2, .72, .24, .1], [.02, .78, -.12, .13], [.36, .66, -.05, .09]]) { const d = sph(s, dm, x, y, z, drips, 10); d.scale.y = .55; }
    for (const [x, y, len] of [[-.3, .34, .36], [.33, .26, .44], [-.06, .5, .16]]) {
      const z = Math.sqrt(.62 * .62 - x * x) + .005;   // sit ON the round face, not floating beside it
      const d = sph(.05, dm, x, y, z, drips, 8); d.scale.set(1, len / .1, .6); sph(.062, dm, x, y - len / 2, z + .005, drips, 8); }
    return { obj: g, update(t, an, sh) {
      const A = sh?.actors?.[o.on]; if (!A) return;
      const a = (an || []).find(q => q.n === 'drench'); const k = a ? clamp01((t - a.t0) / (a.dur || .4)) : 0;
      if (!saved) { saved = []; A.c.root.traverse(m => { if (m.isMesh && m.material && m.material.color) { if (!m.userData.own72) { m.material = m.material.clone(); m.userData.own72 = 1; } saved.push([m.material, m.material.color.clone(), m.material.roughness]); } }); }
      // v2: after the RGB lerp, pull the hue to brown so blue pants go dark brown (not maroon/purple).
      const hsl = {}, th = {}; target.getHSL(th);
      for (const [mat, c0, r0] of saved) { mat.color.copy(c0).lerp(target, k * (o.amount ?? .82)); mat.color.getHSL(hsl); mat.color.setHSL(hsl.h + (th.h - hsl.h) * k, hsl.s + (Math.max(hsl.s, .45) - hsl.s) * k * .6, hsl.l); if (mat.roughness != null) mat.roughness = r0 + (.25 - r0) * k; }
      const h = headObj(sh, o.on); drips.visible = k > .05;
      if (h) { h.updateMatrixWorld(true); const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); h.matrixWorld.decompose(p, q, s); g.position.copy(toLocal(g, p)); g.quaternion.copy(q); g.scale.setScalar(s.y * k); }
    } };
  },

  paper72(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const cx = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    let drawn = null; const draw = () => { cx.fillStyle = '#f1efe6'; cx.fillRect(0, 0, 400, 300); cx.fillStyle = '#222'; cx.fillRect(16, 14, 368, 48);
      cx.fillStyle = '#f1efe6'; cx.font = "900 38px 'BS Black', sans-serif"; cx.textAlign = 'center'; cx.fillText('MOHALLA TIMES', 200, 52);
      cx.fillStyle = '#888'; for (let i = 0; i < 9; i++) cx.fillRect(20 + (i % 2) * 190, 80 + Math.floor(i / 2) * 42, 170, 14); tx.needsUpdate = true; };
    const p = mesh(new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: .9 })); inner.add(p);
    return { obj: g, update(t, an, sh) {
      const k = fontOK() ? 'f' : 'n'; if (k !== drawn) { draw(); drawn = k; }
      const h = headObj(sh, o.on); if (!h) return; h.updateMatrixWorld(true);
      const P = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); h.matrixWorld.decompose(P, q, s);
      const e = new THREE.Euler().setFromQuaternion(q, 'YXZ'); const fwd = new THREE.Vector3(Math.sin(e.y), 0, Math.cos(e.y));
      P.addScaledVector(fwd, 1.25 * s.y); P.y -= (o.dy ?? 1.0) * s.y; g.position.copy(toLocal(g, P)); g.rotation.set(0, e.y, 0); g.scale.setScalar(s.y);
    } };
  },
});
