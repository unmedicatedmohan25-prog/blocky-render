// ep 53 "gaali ke seeng" props
// seeng53 : red devil horns growing on o.on's head (follows head position, rotation and scale).
//           o.n horns at start (default 0), o.big adds one extra-tall horn in the middle (o.bigAt: anim time it pops, else shown at start),
//           o.topi true -> white gandhi topi on the head; horns stay hidden while the topi is on.
//           anims: ("pop", at, {n, gap}) n more horns pop in one after another (default n 1, gap .07);
//                  ("rise", at, {dur, h}) topi lifts slowly by h (default .35) and trembles;  ("topioff", at) topi flies up and away.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, box } from './util.js';
const HEAD_TOP = .6;
const ss = k => k * k * (3 - 2 * k);
const back = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function hornSpots(N) {   // first two = classic devil horns, then a golden-angle spiral over the head top
  const P = [[-.34, .02, 0, -.45], [.34, .02, 0, .45]];
  for (let i = 0; P.length < N; i++) {
    const a = i * 2.39996, r = .12 + .46 * Math.sqrt((i + .5) / Math.max(8, N - 2));
    const x = Math.cos(a) * Math.min(r, .56), z = Math.sin(a) * Math.min(r, .56) * .95;
    P.push([x, z, -z * .55, x * .55]);   // x, z, tiltX, tiltZ (lean outward)
  }
  return P;
}
Object.assign(PROPS, {
  seeng53(o = {}) {
    const root = new THREE.Group(); root.matrixAutoUpdate = false;
    const hm = M('#e3262b', { roughness: .45 }), tipM = M('#ff6b5e', { roughness: .4 });
    const MAXN = 60, spots = hornSpots(MAXN), horns = [];
    for (let i = 0; i < MAXN; i++) {
      const [x, z, tx, tz] = spots[i]; const big = (i < 2 ? 1.6 : 1.3 - Math.min(.35, i * .008));
      const g = new THREE.Group(); g.position.set(x, HEAD_TOP + .1, z);
      g.rotation.set(tx, 0, -tz); root.add(g);
      const inner = new THREE.Group(); g.add(inner);
      const c = new THREE.Mesh(new THREE.ConeGeometry(.12 * big, .42 * big, 10), hm); c.position.y = .21 * big; inner.add(c);
      const t = new THREE.Mesh(new THREE.ConeGeometry(.05 * big, .12 * big, 8), tipM); t.position.y = .38 * big; inner.add(t);
      inner.scale.setScalar(.0001); horns.push(inner);
    }
    const bigG = new THREE.Group(); bigG.position.set(0, HEAD_TOP - .06, .05); root.add(bigG);
    const bc = new THREE.Mesh(new THREE.ConeGeometry(.2, 1.5, 12), hm); bc.position.y = .75; bigG.add(bc);
    const bt = new THREE.Mesh(new THREE.ConeGeometry(.07, .3, 8), tipM); bt.position.y = 1.45; bigG.add(bt);
    bigG.scale.setScalar(.0001);
    const topi = new THREE.Group(); root.add(topi);
    if (o.topi) {
      const tm = M(o.topiColor || '#ffffff', { roughness: .85 });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(.52, .66, .42, 4, 1), tm); cap.position.y = HEAD_TOP + .12; cap.rotation.y = Math.PI / 4; cap.scale.set(.62, 1, 1.35); topi.add(cap);
      box(.04, .08, 1.12, M('#d8d8d8'), 0, HEAD_TOP + .34, 0, topi);
    }
    const inv = new THREE.Matrix4();
    return { obj: root, update(t, an = [], sh) {
      // horn timeline
      const pops = []; let rise = 0, trem = 0, off = -1;
      for (let i = 0; i < (o.n || 0); i++) pops.push(-99);
      for (const a of an) {
        if (a.n === 'pop') { const n = a.p?.n ?? 1; for (let i = 0; i < n; i++) pops.push(a.t0 + i * (a.p?.gap ?? .07)); }
        else if (a.n === 'rise' && t >= a.t0) { const u = Math.min(1, (t - a.t0) / (a.dur || 1.5)); rise = ss(u) * (a.p?.h ?? .35); trem = u < 1 ? 1 : .5; }
        else if (a.n === 'topioff') off = a.t0;
      }
      const topiOn = o.topi && (off < 0 || t < off + .12);
      for (let i = 0; i < MAXN; i++) {
        const p = pops[i]; let s = .0001;
        if (p !== undefined && t >= p) s = p < -50 ? 1 : Math.max(.0001, back(Math.min(1, (t - p) / .22)));
        if (o.topi && (off < 0 || t < off)) s = .0001;
        horns[i].scale.setScalar(s);
      }
      let bs = .0001;
      if (o.big) { const bt0 = o.bigAt; bs = bt0 === undefined ? 1 : (t >= bt0 ? Math.max(.0001, back(Math.min(1, (t - bt0) / .35))) : .0001); if (o.topi && (off < 0 || t < off)) bs = .0001; }
      bigG.scale.setScalar(bs);
      if (o.topi) {
        if (off >= 0 && t >= off) {
          const d = t - off; topi.visible = d < 1.4;
          topi.position.set(-d * 1.2, rise + d * 4.5 - d * d * 1.2, -d * .6); topi.rotation.set(d * 5, d * 3, d * 4);
        } else {
          topi.visible = true; topi.position.set(trem ? Math.sin(t * 60) * .02 * trem : 0, rise, 0); topi.rotation.set(0, 0, trem ? Math.sin(t * 47) * .05 * trem : 0);
        }
      }
      // follow the head
      const h = o.on && sh?.actors?.[o.on]?.c?.head;
      if (h) { h.updateMatrixWorld(true); root.parent?.updateMatrixWorld(true); inv.copy(root.parent ? root.parent.matrixWorld : new THREE.Matrix4()).invert(); root.matrix.multiplyMatrices(inv, h.matrixWorld); root.matrixWorldNeedsUpdate = true; }
      root.visible = !!h;
    } };
  },
});
export {};
