// ep 52 "jhooth ki bijli" props
// jhooth52 : dark storm cloud above o.on's head (follows it) that strikes a lightning bolt down onto the head.
//            anims: ("on", at, {dur}) grows the cloud in; ("zap", at) bolt .32 s + spark burst + smoke rising ~1.8 s;
//            ("off", at, {dur}) shrinks it away. o.s scale, o.dy cloud height above head top (default 2.0). o.startOn.
//            No strobing: the bolt shows once per zap.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, box, sph } from './util.js';
function headPos(sh, name) { const h = sh?.actors?.[name]?.c?.head; if (!h) return null; h.updateMatrixWorld(true); const p = new THREE.Vector3(); h.getWorldPosition(p); return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
const ss = k => k * k * (3 - 2 * k);

Object.assign(PROPS, {
  jhooth52(o = {}) {
    const S = o.s ?? 1, DY = o.dy ?? 2.0;
    const root = new THREE.Group(); const g = new THREE.Group(); root.add(g);
    const cm = M('#3d4252', { roughness: 1 }), cm2 = M('#565c70', { roughness: 1 });
    for (const [x, y, z, r, m] of [[0, 0, 0, .95, cm], [.95, -.15, .1, .72, cm2], [-.95, -.12, -.05, .74, cm2], [.4, .48, -.1, .72, cm], [-.42, .4, .15, .64, cm], [1.6, -.3, 0, .45, cm2], [-1.6, -.28, 0, .45, cm]])
      sph(r * S, m, x * S, y * S, z * S, g, 14);
    const bolt = new THREE.Group(); g.add(bolt);
    const bm = M('#fff36a', { emissive: '#ffe000', emissiveIntensity: 1.8 });
    const yEnd = -DY + .1;
    const pts = [[0, -.6 * S], [-.4, -.6 * S + (yEnd + .6 * S) * .35], [.25, -.6 * S + (yEnd + .6 * S) * .5], [-.05, yEnd]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const len = Math.hypot(x1 - x0, y1 - y0);
      const seg = box(.17, len, .1, bm, (x0 + x1) / 2, (y0 + y1) / 2, .25, bolt); seg.rotation.z = Math.atan2(x1 - x0, -(y1 - y0)) * -1;
    }
    const spark = new THREE.Group(); g.add(spark); spark.position.set(0, yEnd, .35);
    const sm = M('#ffffff', { emissive: '#fff6a0', emissiveIntensity: 1.5 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const b = box(.1, .55, .1, sm, Math.cos(a) * .6, Math.sin(a) * .6, 0, spark); b.rotation.z = a - Math.PI / 2; }
    const smm = M('#5f636c', { roughness: 1 });
    const puffs = []; for (let i = 0; i < 5; i++) puffs.push([sph(.2 + i * .03, smm, 0, 0, 0, g, 10), (i - 2) * .18, i * .2]);
    return { obj: root, update(t, an = [], sh) {
      let k = o.startOn ? 1 : 0, zap = -99;
      for (const a of an) {
        if (t < a.t0) continue; const u = Math.min(1, (t - a.t0) / (a.dur || .4));
        if (a.n === 'on') k = u; else if (a.n === 'off') k = 1 - u; else if (a.n === 'zap') { zap = a.t0; k = 1; }
      }
      const e = ss(k); root.scale.setScalar(Math.max(.0001, e)); root.visible = e > .002;
      g.position.y = Math.sin(t * 1.3) * .06;
      const dz = t - zap;
      bolt.visible = dz >= 0 && dz < .32;
      spark.visible = dz >= 0 && dz < .4; spark.scale.setScalar(.6 + Math.max(0, dz) * 2);
      const sOn = dz >= .1 && dz < 1.9;
      for (const [p, x, ph] of puffs) {
        const u = sOn ? ((dz - .1) / 1.8 + ph) % 1 : 0; p.visible = sOn;
        p.position.set(x + Math.sin(u * 6 + x) * .15, yEnd + .1 + u * 1.2, .1); p.scale.setScalar(.6 + u * .9);
      }
      if (o.on && sh) { const q = headPos(sh, o.on); if (q) { q.y += DY + (o.hy ?? .45); q.x += o.dx ?? 0; root.position.copy(toLocal(root, q)); } }
    } };
  },
});
export {};
