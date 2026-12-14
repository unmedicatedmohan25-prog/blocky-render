// ep 54 "gaali ka sikka" props (every gaali flies one coin from the swearer's pocket into the target's pocket).
// coin54     : gold rupee coins that arc from o.from's chest to o.to's chest (both cast names, follow the actors).
//              anims: ("fly", at, {n, gap, dur}) n coins, one every gap s (default n 1, gap .12, dur .6), spinning, with a glint.
//              Coins vanish on landing (into the pocket). o.arc arc height (default 1.4), o.s coin scale.
// coinpile54 : static heap of gold coins (o.s scale, o.n coins). anims ("grow", at, {dur}) pops the heap in.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M } from './util.js';
function chestPos(sh, name) { const h = sh?.actors?.[name]?.c?.head; if (!h) return null; h.updateMatrixWorld(true); const p = new THREE.Vector3(); h.getWorldPosition(p); p.y -= 1.0; return p; }
function toLocal(g, P) { g.parent?.updateMatrixWorld(true); const inv = g.parent ? g.parent.matrixWorld.clone().invert() : new THREE.Matrix4(); return P.clone().applyMatrix4(inv); }
const gold = () => M('#ffc21a', { metalness: .55, roughness: .3, emissive: '#7a5200', emissiveIntensity: .45 });
function coinMesh(S, m) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.22 * S, .22 * S, .06 * S, 18), m); c.rotation.x = Math.PI / 2; g.add(c);
  const r = new THREE.Mesh(new THREE.BoxGeometry(.16 * S, .05 * S, .07 * S), M('#d99a00', { roughness: .4 })); r.position.z = .01; g.add(r);
  return g;
}
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const ss = k => k * k * (3 - 2 * k);

Object.assign(PROPS, {
  coin54(o = {}) {
    const S = o.s ?? 1, ARC = o.arc ?? 1.4, m = gold();
    const root = new THREE.Group(); const pool = [];
    for (let i = 0; i < 40; i++) { const c = coinMesh(S, m); c.visible = false; root.add(c); pool.push(c); }
    const glm = M('#ffffff', { emissive: '#fff6c0', emissiveIntensity: 1.6 });
    const glints = pool.map(c => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(.12 * S, 0), glm); s.visible = false; root.add(s); return s; });
    return { obj: root, update(t, an = [], sh) {
      pool.forEach(c => c.visible = false); glints.forEach(s => s.visible = false);
      const A = o.from && sh ? chestPos(sh, o.from) : null, B = o.to && sh ? chestPos(sh, o.to) : null;
      if (!A || !B) return;
      root.position.set(0, 0, 0);
      const a0 = toLocal(root, A), b0 = toLocal(root, B);
      let k = 0;
      for (const a of an) {
        if (a.n !== 'fly') continue;
        const n = a.p?.n ?? 1, gap = a.p?.gap ?? .12, dur = a.dur || .6;
        for (let i = 0; i < n && k < pool.length; i++) {
          const u = (t - a.t0 - i * gap) / dur; if (u < 0 || u > 1) continue;
          const c = pool[k], gl = glints[k]; k++;
          const e = ss(u), j = ((i * 37) % 7 - 3) * .08;
          c.position.set(a0.x + (b0.x - a0.x) * e + j, a0.y + (b0.y - a0.y) * e + Math.sin(Math.PI * u) * ARC, a0.z + (b0.z - a0.z) * e + j);
          c.rotation.set(t * 9 + i, t * 5, 0); c.scale.setScalar(u > .85 ? Math.max(.01, (1 - u) / .15) : 1); c.visible = true;
          if (u < .25) { gl.visible = true; gl.position.copy(c.position); gl.position.y += .15; gl.scale.setScalar(1 - u / .25); gl.rotation.y = t * 6; }
        }
      }
    } };
  },
  coinpile54(o = {}) {
    const S = o.s ?? 1, m = gold(), root = new THREE.Group(), g = new THREE.Group(); root.add(g);
    const n = o.n ?? 60;
    for (let i = 0; i < n; i++) {
      const a = i * 2.399, r = Math.sqrt(i / n) * .9 * S, h = (1 - r / (.9 * S)) * .7 * S;
      const c = coinMesh(S, m); c.position.set(Math.cos(a) * r, h * rnd(i) * .9 + .05, Math.sin(a) * r);
      c.rotation.set(Math.PI / 2 + (rnd(i + 99) - .5) * .8, rnd(i + 7) * 3, (rnd(i + 3) - .5) * .8); g.add(c);
    }
    return { obj: root, update(t, an = []) {
      let k = an.some(a => a.n === 'grow') ? 0 : 1;
      for (const a of an) if (a.n === 'grow' && t >= a.t0) k = Math.min(1, (t - a.t0) / (a.dur || .5));
      const e = ss(k); g.scale.setScalar(Math.max(.0001, e)); root.visible = e > .002;
    } };
  },
});
export {};
