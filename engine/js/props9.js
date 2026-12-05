// Lal Dhaga episode props (ep 16): thread (red string of fate, follows characters' wrists), scissors, glue, tape,
// tabeez, sewing (sewing machine), crib (hospital baby cot).
//
// thread opts:
//   a, b      : end points. Either a cast name ("arjun") -> that character's wrist (hand bone, updated every frame),
//               or a world point [x,y,z]. b omitted => a short dangling stub of length `len` from a.
//   aArm/bArm : 'R' (default) | 'L'
//   via       : [[x,y,z], ...] extra points the thread passes through (window, corner...)
//   sag       : droop in the middle (default .6 * span/8, capped), r: radius (.07), color ('#e0102c')
//   len, dir  : stub length (.7) and stub direction [dx,dz] in world (default [0,1] = toward camera)
//   gap, k    : start split at fraction k (default .5) with a gap of `gap` (fraction of length); closed by anim 'join'
//   bead      : false hides the little knot bead on the wrist
// anims: grow (reveal from a toward b), cut {frac, stub} (snap: a keeps a stub, far piece drops + retracts to b),
//        join (close the gap), knot (pop a knot at k), taut (sag -> ~0), glow (pulse brighter), wiggle (wave), hide, show
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const oB = u => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), m);
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function endPoint(spec, arm, sh, out) {
  if (Array.isArray(spec)) return out.set(spec[0], spec[1], spec[2]);
  if (spec && typeof spec === 'object' && spec.prop) { const q = sh?.props?.find(x => x.spec.id === spec.prop); if (!q) return out.set(0, 2, 0); q.pr.obj.updateMatrixWorld(true); const off = spec.off || [0, 0, 0]; return q.pr.obj.localToWorld(out.set(off[0], off[1], off[2])); }
  const A = sh?.actors?.[spec]; if (!A) return out.set(0, 2, 0);
  A.c.root.updateMatrixWorld(true);
  const hand = (arm === 'L' ? A.c.armL : A.c.armR).userData.hand;
  hand.getWorldPosition(out);
  // the hand group sits at the wrist end; nudge slightly toward the palm along the arm direction
  return out;
}

// ---- body collision: keep thread points out of every visible character's (posed) body-part boxes.
// Each mesh of a character is tested in its own local space against its geometry bounding box (+ margin),
// so arms/legs in any pose count. The arm a thread is tied to is skipped for that thread.
const _lp = new THREE.Vector3(), _q = new THREE.Vector3();
function actorParts(A) {
  if (A._colParts) return A._colParts;
  const parts = [];
  A.c.root.traverse(m => {
    if (!m.isMesh || !m.geometry) return;
    let arm = null; for (let p = m; p && p !== A.c.root; p = p.parent) { if (p === A.c.armL) arm = 'L'; if (p === A.c.armR) arm = 'R'; }
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    parts.push({ m, arm, bb: m.geometry.boundingBox, inv: new THREE.Matrix4() });
  });
  return (A._colParts = parts);
}
function visibleChain(m, root) { for (let p = m; p; p = p.parent) { if (!p.visible) return false; if (p === root) return true; } return true; }
function inside(parts, p, margin) {
  for (const P of parts) {
    if (P.skip) continue;
    _lp.copy(p).applyMatrix4(P.inv); const b = P.bb, mg = margin / P.s;
    if (_lp.x > b.min.x - mg && _lp.x < b.max.x + mg && _lp.y > b.min.y - mg && _lp.y < b.max.y + mg && _lp.z > b.min.z - mg && _lp.z < b.max.z + mg) return true;
  }
  return false;
}
// pts: array of Vector3 (modified in place). ends: [{name, arm}] tied ends. mode 'chord' pushes sideways off the a->b chord, 'radial' pushes away from the body centre.
function collide(pts, sh, ends, R, mode, pa, pb) {
  if (!sh?.actors || pts.length < 2) return;
  const margin = R + .06;
  const bodies = [];
  for (const [name, A] of Object.entries(sh.actors)) {
    if (!A.c.root.visible || !A.now) continue;
    A.c.root.updateMatrixWorld(true);
    const parts = actorParts(A); const skipArm = ends.filter(e => e.name === name).map(e => e.arm || 'R');
    for (const P of parts) { P.skip = !visibleChain(P.m, A.c.root) || (P.arm && skipArm.includes(P.arm)); if (!P.skip) { P.inv.copy(P.m.matrixWorld).invert(); P.s = P.m.matrixWorld.getMaxScaleOnAxis() || 1; } }
    bodies.push({ A, parts, c: A.now.pos });
  }
  if (!bodies.length) return;
  const dir = new THREE.Vector3();
  const push = () => {
    let moved = false;
    for (const B of bodies) {
      // sideways direction for this body (consistent along the whole thread, so it wraps around instead of zig-zagging)
      let side = null;
      if (mode === 'chord') {
        const d = _q.copy(pb).sub(pa).setY(0); if (d.lengthSq() < 1e-4) d.set(1, 0, 0); d.normalize();
        const nrm = new THREE.Vector3(-d.z, 0, d.x);
        const rel = new THREE.Vector3().copy(pa).sub(B.c).setY(0); const along = rel.dot(d);
        const closest = rel.addScaledVector(d, -along);   // chord's closest offset from body centre
        side = nrm.multiplyScalar(closest.dot(nrm) >= 0 ? 1 : -1);
      }
      for (let i = 1; i < (mode === 'chord' ? pts.length - 1 : pts.length); i++) {
        const p = pts[i];
        if (Math.hypot(p.x - B.c.x, p.z - B.c.z) > 6) continue;
        if (!inside(B.parts, p, margin)) continue;
        if (side) dir.copy(side); else { dir.set(p.x - B.c.x, 0, p.z - B.c.z); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize(); }
        for (let k = 0; k < 45 && inside(B.parts, p, margin); k++) p.addScaledVector(dir, .08);
        moved = true;
      }
    }
    return moved;
  };
  if (!push()) return;
  for (let it = 0; it < 3; it++) {   // smooth the detour, then make sure it is still outside
    for (let i = 1; i < pts.length - 1; i++) pts[i].lerp(_q.copy(pts[i - 1]).add(pts[i + 1]).multiplyScalar(.5), .5);
    push();
  }
  for (const p of pts) if (p.y < R) p.y = R;
}

Object.assign(PROPS, {
  thread(o = {}) {
    const g = new THREE.Group();
    const color = o.color || '#e0102c';
    const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: o.glow ?? .45, roughness: .55 });
    const R = o.r ?? .07, NS = 48;
    const tubes = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = false; m.frustumCulled = false; g.add(m); return m; });
    const beadM = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .5, roughness: .5 });
    const beadA = new THREE.Mesh(new THREE.SphereGeometry(R * 2.3, 12, 10), beadM), beadB = beadA.clone();
    g.add(beadA, beadB);
    const knot = new THREE.Group(); g.add(knot);
    for (const [x, y, z, s] of [[0, 0, 0, 1], [.12, .06, .05, .7], [-.12, .05, -.04, .7], [0, -.1, .08, .6]]) { const k = new THREE.Mesh(new THREE.SphereGeometry(R * 3.2 * s, 12, 10), beadM); k.position.set(x, y, z); knot.add(k); }
    const loops = [-1, 1].map(s => { const l = new THREE.Mesh(new THREE.TorusGeometry(.22, R * .9, 6, 16), mat); l.position.set(s * .2, .12, 0); l.rotation.z = s * .6; knot.add(l); return l; });
    void loops;
    knot.visible = false;
    const pa = new THREE.Vector3(), pb = new THREE.Vector3(), tmp = new THREE.Vector3();
    const via = (o.via || []).map(V3);
    const ph = o.phase ?? Math.random() * 6;
    const setTube = (m, pts) => {
      m.geometry.dispose();
      if (!pts || pts.length < 2) { m.visible = false; m.geometry = new THREE.BufferGeometry(); return; }
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      m.geometry = new THREE.TubeGeometry(curve, Math.max(4, pts.length * 2), R, 6, false); m.visible = true;
    };
    const slice = (S, f0, f1) => {   // sub-polyline between fractions f0..f1 of the sample array
      const n = S.length - 1; if (f1 - f0 < .004) return null; const out = [];
      const at = f => { const x = f * n, i = Math.min(n - 1, Math.floor(x)), u = x - i; return S[i].clone().lerp(S[i + 1], u); };
      out.push(at(f0)); for (let i = Math.ceil(f0 * n + 1e-6); i < f1 * n; i++) out.push(S[i].clone()); out.push(at(f1));
      return out.length >= 2 ? out : null;
    };
    const dangle = (A, len, dir, t, sw = 1) => {   // a soft hanging stub from A
      const d = new THREE.Vector3(dir[0], 0, dir[1]).normalize(); const pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8; const s = .12 * sw * Math.sin(t * 3 + ph + u * 2) * u;
        pts.push(A.clone().add(d.clone().multiplyScalar(len * .45 * Math.sin(u * 1.4))).add(new THREE.Vector3(s, -len * u * u * .9 - .02, s * .5))); }
      return pts;
    };
    const ENDS = [o.a, o.b].map((n, i) => typeof n === 'string' ? { name: n, arm: i ? o.bArm : o.aArm } : null).filter(Boolean);
    const stubPts = (A0, len, dir, t, sw, sh) => { const p = dangle(A0, len, dir, t, sw); if (o.collide !== false) collide(p, sh, ENDS, R, 'radial'); return p; };
    return { obj: g, update(t, an = [], sh) {
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      endPoint(o.a ?? [0, 2, 0], o.aArm, sh, pa);
      let sag = o.sag, wig = o.wiggle ?? .05, grow = 1, gap = o.gap ?? 0, k = o.k ?? .5, knotS = 0, cut = null, hidden = !!o.hidden, glowK = 0;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .6)); const p = a.p || {};
        if (t < a.t0) { if (a.n === 'grow') grow = 0; if (a.n === 'show') hidden = true; continue; }
        if (a.n === 'grow') grow = io(u);
        if (a.n === 'join') gap = (o.gap ?? .2) * (1 - io(u));
        if (a.n === 'knot') { knotS = u < 1 ? Math.max(0, oB(u)) : 1; k = p.k ?? k; }
        if (a.n === 'taut') sag = (sag ?? .6) * (1 - .9 * io(u));
        if (a.n === 'wiggle' && u < 1) wig = (p.amp ?? .5) * Math.sin(u * Math.PI);
        if (a.n === 'glow') glowK = Math.max(glowK, (p.amt ?? 1.4) * Math.sin(Math.min(1, u) * Math.PI) + (u >= 1 && p.stay ? p.amt ?? 1.4 : 0));
        if (a.n === 'cut') cut = { u, f: p.frac ?? .15, stub: p.stub ?? .7, t0: a.t0, dur: a.dur || .9 };
        if (a.n === 'hide') hidden = true;
        if (a.n === 'show') hidden = false;
      }
      mat.emissiveIntensity = (o.glow ?? .45) + glowK; beadM.emissiveIntensity = .5 + glowK;
      g.visible = !hidden; if (hidden) return;
      beadA.position.copy(pa); beadA.visible = o.bead !== false;
      if (o.b == null) {   // stub only
        setTube(tubes[0], stubPts(pa, o.len ?? .7, o.dir || [0, 1], t, 1, sh)); tubes[1].visible = tubes[2].visible = false; beadB.visible = false; knot.visible = false; return;
      }
      endPoint(o.b, o.bArm, sh, pb);
      beadB.position.copy(pb); beadB.visible = o.bead !== false && typeof o.b === 'string';
      const ctrl = [pa.clone(), ...via, pb.clone()];
      let total = 0; for (let i = 1; i < ctrl.length; i++) total += ctrl[i].distanceTo(ctrl[i - 1]);
      if (sag == null) sag = Math.min(1.6, .6 * total / 8);
      const S = [];
      const segs = ctrl.length - 1;
      for (let s = 0; s < segs; s++) {
        const A = ctrl[s], B = ctrl[s + 1], n = Math.max(6, Math.round(NS * A.distanceTo(B) / Math.max(1e-3, total)));
        for (let i = (s ? 1 : 0); i <= n; i++) { const u = i / n; const P = A.clone().lerp(B, u);
          P.y -= sag * 4 * u * (1 - u) * (segs > 1 ? .6 : 1);
          const w = wig * Math.sin(t * 2.4 + ph + (s + u) * 5) * 4 * u * (1 - u); P.x += w * .6; P.z += w * .4; P.y += w * .5;
          S.push(P); }
      }
      if (o.collide !== false) collide(S, sh, ENDS, R, 'chord', pa, pb);
      if (cut) {
        // stub on a; far piece: the loose end falls to the ground and is pulled back toward b
        setTube(tubes[0], stubPts(pa, cut.stub, o.dir || [0, 1], t, 1.6, sh));
        const f0 = cut.f + (1 - cut.f) * io(cut.u) * (o.retract === false ? 0 : 1);
        const far = slice(S, Math.min(.999, f0), 1);
        if (far) { const L = far.length; for (let i = 0; i < L; i++) { const w = 1 - i / (L - 1); far[i].y = far[i].y - (far[i].y - .05) * Math.min(1, cut.u * 2.5) * w * w; } }
        setTube(tubes[1], cut.u >= 1 && o.retract !== false ? null : far); tubes[2].visible = false; knot.visible = false; return;
      }
      const fEnd = grow;
      if (gap > .001) { setTube(tubes[0], slice(S, 0, Math.min(fEnd, k - gap / 2))); setTube(tubes[1], fEnd > k + gap / 2 ? slice(S, k + gap / 2, fEnd) : null); }
      else { setTube(tubes[0], slice(S, 0, fEnd)); tubes[1].visible = false; }
      tubes[2].visible = false;
      if (grow < 1) beadB.visible = false;
      knot.visible = knotS > .01; if (knot.visible) { const n = S.length - 1; knot.position.copy(S[Math.round(k * n)]); knot.scale.setScalar(knotS); }
    } };
  },

  scissors(o = {}) {
    const g = new THREE.Group(); const steel = M('#d9dde3', { metalness: .8, roughness: .25 }), hm = M(o.color || '#e8352e', { roughness: .5 });
    const bl = new THREE.Group(), br = new THREE.Group(); g.add(bl, br);
    for (const [grp, s] of [[bl, 1], [br, -1]]) { const b = box(.12, 1.1, .05, steel, 0, .55, 0, grp); b.rotation.z = s * .0; const r = new THREE.Mesh(new THREE.TorusGeometry(.2, .07, 8, 16), hm); r.position.set(s * .18, -.25, 0); grp.add(r); }
    sph(.07, M('#555', { metalness: .8 }), 0, 0, .04, g, 8);
    return { obj: g, hold: { pos: [0, -.2, .45], rot: [-1.4, 0, 0] }, update(t) { const a = .28 * Math.max(0, Math.sin(t * 9)); bl.rotation.z = a; br.rotation.z = -a; } };
  },
  glue(o = {}) {
    const g = new THREE.Group(); cyl(.26, .26, .8, M('#f4f4f4', { roughness: .4 }), 0, 0, 0, g, 16); cyl(.12, .2, .3, M('#ff7a00'), 0, .55, 0, g, 12); cyl(.03, .08, .2, M('#ff7a00'), 0, .78, 0, g, 8);
    const l = textPlane(.5, .4, (c, w, h) => { c.fillStyle = '#1f6fbf'; c.fillRect(0, 0, w, h); fitText(c, ['गोंद'], w, h, { font: "'BS Deva', 'BS Black'", color: '#fff', maxSize: 120 }); }); l.position.set(0, 0, .265); g.add(l);
    return { obj: g, hold: { pos: [0, -.1, .45], rot: [-1.3, 0, 0] } };
  },
  tape(o = {}) {
    const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(.3, .14, 10, 20), M('#e8d9a0', { roughness: .4, transparent: true, opacity: .92 })); g.add(t);
    box(.35, .02, .25, M('#e8d9a0', { transparent: true, opacity: .8 }), .3, -.32, 0, g);
    return { obj: g, hold: { pos: [0, -.1, .45], rot: [0, 0, 0] } };
  },
  tabeez(o = {}) {
    const g = new THREE.Group(); const gold = M('#d4a017', { metalness: .7, roughness: .3 });
    const c = cyl(.12, .12, .55, gold, 0, -.5, 0, g, 12); c.rotation.z = Math.PI / 2; sph(.13, gold, -.3, -.5, 0, g, 10); sph(.13, gold, .3, -.5, 0, g, 10);
    const s = new THREE.Mesh(new THREE.TorusGeometry(.45, .03, 6, 20, Math.PI), M('#111')); s.rotation.z = Math.PI; s.position.y = -.05; g.add(s);
    return { obj: g, hold: { pos: [0, -.1, .5], rot: [-1.2, 0, 0] }, update(t) { g.rotation.z = .25 * Math.sin(t * 4); } };
  },
  sewing(o = {}) {
    const g = new THREE.Group(); const body = M(o.color || '#1b1b1b', { roughness: .3, metalness: .3 }), gold = M('#d4a017', { metalness: .6 });
    box(2.6, .25, 1.1, M('#7a4a2c'), 0, .12, 0, g);
    box(.6, 1.3, .7, body, .9, .9, 0, g); box(2.2, .45, .6, body, .1, 1.55, 0, g); box(.45, .7, .55, body, -.85, 1.05, 0, g);
    const wheel = cyl(.38, .38, .12, M('#bfc5cc', { metalness: .7 }), 1.3, 1.4, 0, g, 18); wheel.rotation.z = Math.PI / 2;
    box(2.0, .05, .62, gold, .1, 1.78, 0, g);
    const needle = box(.03, .35, .03, M('#e0e0e0', { metalness: .9 }), -.85, .6, 0, g);
    sph(.12, M('#e0102c'), .2, 1.9, 0, g, 10);   // red spool on top
    return { obj: g, update(t) { needle.position.y = .6 + .07 * Math.sin(t * 22); wheel.rotation.x = t * 6; } };
  },
  crib(o = {}) {
    const g = new THREE.Group(); const fr = M(o.color || '#f4f6fa', { roughness: .5 }), rail = M(o.rail || '#9fd0ff', { roughness: .5 });
    box(2.6, .3, 3.6, fr, 0, 1.6, 0, g);                                   // base
    box(2.4, .3, 3.4, M(o.sheet || '#ffffff'), 0, 1.9, 0, g);              // mattress (top y 2.05)
    for (const sx of [-1.2, 1.2]) for (const sz of [-1.7, 1.7]) box(.16, 2.9, .16, fr, sx, 1.45, sz, g);
    for (const sx of [-1.2, 1.2]) { box(.1, .1, 3.4, rail, sx, 2.75, 0, g); for (let i = 0; i < 7; i++) box(.06, .7, .06, rail, sx, 2.4, -1.5 + i * .5, g); }
    box(2.4, .1, .1, rail, 0, 2.75, -1.7, g); box(2.4, .9, .08, rail, 0, 2.35, -1.72, g);
    const pil = rb(1.6, .3, .8, .1, M('#ffffff')); pil.position.set(0, 2.2, -1.2); g.add(pil);
    if (o.blanket !== false) { const bl = rb(2.3, .22, 1.8, .08, M(o.blanket || '#ffb3c8')); bl.position.set(0, 2.15, .65); g.add(bl); }
    g.scale.setScalar(o.scale ?? 1);   // ep 19: big crib (mattress top = 2.05 * scale)
    return { obj: g };
  },
});
