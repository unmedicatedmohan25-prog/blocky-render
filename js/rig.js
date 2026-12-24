// IK skeleton shared by both fighters. Units = metres, Y up, a fighter faces +Z, its LEFT side is +X.
// Every limb bone points along its local -Y in the bind pose. Bind pose = legs straight, arms in a 40 degree A-pose.
import { THREE, V, clamp, lerp } from './core.js';
const D = Math.PI / 180, Q = () => new THREE.Quaternion(), M = new THREE.Matrix4();
export const DIM = { // Veer = buff: wide clavicles, thick limbs. r = collision radii (muscle + clothes)
  veer: { hipY: .93, hipW: .105, thigh: .43, shin: .42, ankle: .08, spine: .13, chest: .19, neck: .27, head: .10, clav: .215, upper: .29, fore: .265, r: { pelvis: .165, belly: .15, chest: .21, neck: .075, head: .135, upper: .075, fore: .06, hand: .05, thigh: .105, shin: .075, foot: .05 } },
  kaal: { hipY: 1.10, hipW: .105, thigh: .515, shin: .50, ankle: .085, spine: .15, chest: .21, neck: .29, head: .11, clav: .215, upper: .345, fore: .325, r: { pelvis: .16, belly: .14, chest: .195, neck: .07, head: .14, upper: .062, fore: .052, hand: .052, thigh: .09, shin: .065, foot: .05 } },
};
// Neutral guard. Positions are in fighter-root space for Veer's size; they scale by S for Kaal. foot = ground contact under the ankle, hand = wrist.
export const POSE0 = { pos: [0, 0, 0], yaw: 0, tilt: [0, 0, 0], hip: [0, 0, 0], hipRot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  footL: [.13, 0, .12], footR: [-.13, 0, -.12], footLr: [0, 8, 0], footRr: [0, -25, 0], kneeL: [.15, 0, 1], kneeR: [-.3, 0, 1],
  handL: [.36, .92, .14], handR: [-.36, .92, .14], elbowL: [.5, -.3, -1], elbowR: [-.5, -.3, -1], blade: [-.3, -.5, 1], edge: [0, -1, 0], twoHand: 0, fist: 1 };
export const pose = (o = {}, base = POSE0) => ({ ...structuredClone(base), ...o });
const eul = a => new THREE.Quaternion().setFromEuler(new THREE.Euler(a[0] * D, a[1] * D, a[2] * D, 'YXZ'));
const sph = (a, b, k, c) => { // interpolate around the chest centre so hands swing past the body, never through it
  const p = V(...a).sub(c), q = V(...b).sub(c), lp = p.length(), lq = q.length(); if (lp < .02 || lq < .02) return V(...a).lerp(V(...b), k).toArray();
  p.normalize(); q.normalize(); const r = Q().setFromUnitVectors(p, q); return p.applyQuaternion(Q().slerp(r, k)).multiplyScalar(lerp(lp, lq, k)).add(c).toArray();
};
export function mix(a, b, k) {
  const o = {}, c = V(0, 1.2, 0);
  for (const f in a) { const x = a[f], y = b[f] ?? x; if (f === 'handL' || f === 'handR') o[f] = sph(x, y, k, c); else if (f === 'blade' || f === 'edge') o[f] = sph(x, y, k, V()); else o[f] = Array.isArray(x) ? x.map((n, i) => lerp(n, y[i], k)) : lerp(x, y, k); }
  return o;
}

export function buildRig(kind) {
  const d = DIM[kind], S = d.hipY / .93, root = new THREE.Group(), b = {}; root.name = kind;
  const B = (n, parent, x, y, z) => { const j = new THREE.Bone(); j.name = n; j.position.set(x, y, z); (parent ? b[parent] : root).add(j); b[n] = j; };
  B('hips', null, 0, d.hipY, 0); B('spine', 'hips', 0, d.spine * .6, 0); B('chest', 'spine', 0, d.spine, 0); B('neck', 'chest', 0, d.neck, -.015); B('head', 'neck', 0, d.head, .012);
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    B('clav' + s, 'chest', k * .035, d.chest, .01); B('upper' + s, 'clav' + s, k * (d.clav - .035), 0, -.01); B('fore' + s, 'upper' + s, 0, -d.upper, 0); B('hand' + s, 'fore' + s, 0, -d.fore, 0);
    B('thigh' + s, 'hips', k * d.hipW, -.03, 0); B('shin' + s, 'thigh' + s, 0, -d.thigh, 0); B('foot' + s, 'shin' + s, 0, -d.shin, 0); B('toe' + s, 'foot' + s, 0, -d.ankle * .7, .13 * S);
    b['upper' + s].rotation.z = k * 40 * D;
  }
  // sword socket: origin = middle of the grip, +Z = blade direction, -Y = cutting edge
  const sword = new THREE.Group(); sword.name = 'sword'; root.add(sword);
  root.updateMatrixWorld(true); const bones = Object.values(b), skeleton = new THREE.Skeleton(bones);
  const wq = o => o.getWorldQuaternion(Q()), wp = o => o.getWorldPosition(V());
  const setWorldQ = (o, q) => { o.quaternion.copy(wq(o.parent).invert().multiply(q)); o.updateMatrixWorld(true); };
  const basis = (y, z) => { y = y.clone().normalize(); const x = V().crossVectors(y, z).normalize(); const zz = V().crossVectors(x, y); return Q().setFromRotationMatrix(M.makeBasis(x, y, zz)); };
  function ik(up, target, pole, l1, l2) { // pole = world direction the joint points to
    const a = wp(up), t = target.clone().sub(a); let L = t.length(); L = clamp(L, Math.abs(l1 - l2) + .09, (l1 + l2) * .9985); const dir = t.normalize();
    const p = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(dir, -dir.z); p.normalize();
    const ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); const mid = dir.clone().multiplyScalar(ca * l1).addScaledVector(p, sa * l1), end = dir.clone().multiplyScalar(L);
    return { d1: mid.clone().normalize(), d2: end.sub(mid).normalize(), p };
  }
  function setPose(P) {
    rig.pose = P; root.position.set(...P.pos); root.quaternion.copy(eul([0, P.yaw, 0])).multiply(eul(P.tilt)); // tilt = whole-body flips, about the root
    b.hips.position.set(P.hip[0] * S, d.hipY + P.hip[1] * S, P.hip[2] * S); for (const n of ['spine', 'chest', 'neck', 'head']) b[n].quaternion.copy(eul(P[n])); b.hips.quaternion.copy(eul(P.hipRot));
    b.neck.position.set(0, d.neck, -.004); b.head.position.set(0, d.head, .008); // head sits low and slightly forward of the shoulders, not on a tall straight neck
    for (const s of 'LR') b['clav' + s].rotation.set(0, 0, 0); root.updateMatrixWorld(true);
    const R = wq(root), W = a => V(...a).multiplyScalar(S).applyMatrix4(root.matrixWorld), WD = a => V(...a).applyQuaternion(R).normalize();
    for (const s of 'LR') { // legs
      const f = P['foot' + s], fq = R.clone().multiply(eul(P['foot' + s + 'r'])), an = W([f[0], f[1] + d.ankle / S, f[2]]), r = ik(b['thigh' + s], an, WD(P['knee' + s]), d.thigh, d.shin);
      setWorldQ(b['thigh' + s], basis(r.d1.clone().negate(), r.p)); setWorldQ(b['shin' + s], basis(r.d2.clone().negate(), r.p)); setWorldQ(b['foot' + s], fq);
    }
    const bd = WD(P.blade), ed = WD(P.edge); ed.addScaledVector(bd, -ed.dot(bd)); if (ed.lengthSq() < 1e-4) ed.set(0, 1, 0).addScaledVector(bd, -bd.y); ed.normalize();
    const hR = W(P.handR), hL = W(P.handL); if (P.twoHand > 0) hL.lerp(hR.clone().addScaledVector(bd, -.115 * S), P.twoHand);
    for (const [s, t] of [['R', hR], ['L', hL]]) {
      const k = s === 'L' ? 1 : -1, c = b['clav' + s]; // shoulder follows high / forward hands a little
      const rel = t.clone().sub(wp(b['upper' + s])).applyQuaternion(wq(b.chest).invert()); c.rotation.z = k * clamp(rel.y * .55, -.08, .38); c.rotation.y = -k * clamp((rel.z - .1) * .5, -.2, .35); c.updateMatrixWorld(true);
      const r = ik(b['upper' + s], t, WD(P['elbow' + s]), d.upper, d.fore), z = r.p.clone().negate();
      setWorldQ(b['upper' + s], basis(r.d1.clone().negate(), z)); setWorldQ(b['fore' + s], basis(r.d2.clone().negate(), z));
      let g = (s === 'R' || P.twoHand > .5) ? bd.clone() : z.clone(); const cs = g.dot(r.d2); // wrist limit 45 deg
      if (Math.abs(cs) > .7) { const o = g.clone().addScaledVector(r.d2, -cs); if (o.lengthSq() < 1e-4) o.copy(z); o.normalize(); g = o.multiplyScalar(.714).addScaledVector(r.d2, .7 * Math.sign(cs)); }
      const y = r.d2.clone().negate().addScaledVector(g, r.d2.dot(g)).normalize(); setWorldQ(b['hand' + s], Q().setFromRotationMatrix(M.makeBasis(V().crossVectors(y, g), y, g)));
    }
    const gp = V(0, -.055 * S, 0).applyMatrix4(b.handR.matrixWorld), yy = ed.clone().negate(), wm = Q().setFromRotationMatrix(M.makeBasis(V().crossVectors(yy, bd), yy, bd));
    sword.position.copy(root.worldToLocal(gp)); sword.quaternion.copy(R.clone().invert().multiply(wm)); root.updateMatrixWorld(true);
  }
  const at = (n, x = 0, y = 0, z = 0) => V(x, y, z).applyMatrix4(b[n].matrixWorld);
  function capsules() { // world-space collision capsules
    const r = d.r, o = [], C = (n, a, e, q) => o.push({ n, a, b: e, r: q });
    C('pelvis', at('hips', -.05), at('hips', .05), r.pelvis); C('belly', at('spine'), at('chest'), r.belly); C('chest', at('chest', -.07, .1), at('chest', .07, .1), r.chest); C('neck', at('neck'), at('head'), r.neck); C('head', at('head', 0, .07, .01), at('head', 0, .15, .01), r.head);
    for (const s of 'LR') { C('upper' + s, at('upper' + s), at('fore' + s), r.upper); C('fore' + s, at('fore' + s), at('hand' + s), r.fore); C('hand' + s, at('hand' + s), at('hand' + s, 0, -.08), r.hand); C('thigh' + s, at('thigh' + s), at('shin' + s), r.thigh); C('shin' + s, at('shin' + s), at('foot' + s), r.shin); C('foot' + s, at('foot' + s, 0, -.03, -.03), at('toe' + s, 0, 0, .05), r.foot); }
    return o;
  }
  const LEN = kind === 'veer' ? .86 : .98; // grip centre -> tip
  const blade = () => ({ n: 'blade', a: V(0, 0, .12).applyMatrix4(sword.matrixWorld), b: V(0, 0, LEN).applyMatrix4(sword.matrixWorld), r: .012 });
  const rig = { kind, root, b, bones, skeleton, sword, d, S, setPose, capsules, blade, at, bladeLen: LEN }; return rig; // returned in the BIND pose: bind skinned meshes, then call setPose
}

// ---------- clipping check ----------
export function segDist(a, b, c, d) {
  const u = b.clone().sub(a), v = d.clone().sub(c), w = a.clone().sub(c), A = u.dot(u), B = u.dot(v), C = v.dot(v), DD = u.dot(w), E = v.dot(w), den = A * C - B * B; let s = den > 1e-9 ? clamp((B * E - C * DD) / den) : 0, t = C > 1e-9 ? (B * s + E) / C : 0;
  if (t < 0) { t = 0; s = clamp(-DD / (A || 1)); } else if (t > 1) { t = 1; s = clamp((B - DD) / (A || 1)); } return a.clone().addScaledVector(u, s).distanceTo(c.clone().addScaledVector(v, t));
}
const NEAR = { upper: ['chest', 'neck', 'fore', 'belly'], fore: ['upper', 'hand'], hand: ['fore', 'hand'], thigh: ['pelvis', 'shin', 'belly', 'thigh'], shin: ['thigh', 'foot'], foot: ['shin'], head: ['neck', 'chest'], neck: ['chest', 'head', 'upper'], chest: ['belly', 'neck', 'pelvis', 'upper', 'head'], belly: ['pelvis', 'chest', 'upper', 'thigh'], pelvis: ['belly', 'thigh', 'chest'] };
const base = n => n.replace(/[LR]$/, '');
// returns [[what, depth in metres], ...]; groundY(x,z) optional
export function clipReport(A, B, groundY) {
  const out = [], hit = (l, p, q, tol = .012) => { const g = p.r + q.r - segDist(p.a, p.b, q.a, q.b); if (g > tol) out.push([l + ' ' + p.n + '/' + q.n, +g.toFixed(3)]); };
  const cs = [A, B].filter(Boolean).map(f => ({ f, c: f.capsules(), s: f.blade() }));
  for (const { f, c, s } of cs) {
    const two = f.pose?.twoHand > .5;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const p = base(c[i].n), q = base(c[j].n); if (NEAR[p]?.includes(q) || NEAR[q]?.includes(p) || (two && /fore|hand/.test(p) && /fore|hand/.test(q))) continue; hit(f.kind + ' self', c[i], c[j], .02); }
    for (const k of c) if (base(k.n) !== 'hand' && k.n !== 'foreR') hit(f.kind + ' own', s, k);
    if (groundY) for (const k of [...c, s]) for (const p of [k.a, k.b]) { const g = groundY(p.x, p.z) - (p.y - (k.n.startsWith('foot') ? .03 : k.r)); if (g > .03) out.push([f.kind + ' ground ' + k.n, +g.toFixed(3)]); }
  }
  if (cs.length === 2) { for (const p of cs[0].c) for (const q of cs[1].c) hit('body', p, q); for (const [m, n] of [[0, 1], [1, 0]]) for (const k of cs[n].c) hit(cs[m].f.kind + ' blade in', cs[m].s, k, 0); }
  return out;
}
