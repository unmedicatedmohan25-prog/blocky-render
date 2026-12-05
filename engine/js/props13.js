// Ep 20 "गुलाबी बाल" props
// redflag : small red flag on a pole floating over a character's head (follow: cast name). opts scale, lift, color
//           anims: pop (appear with an elastic bounce at t0), hide (gone from t0). Without a pop it is visible from the start.
// hairdye : recolours a character's hair (follow: cast name, from: original hairColor, to: new colour)
//           anims: dye (blend from -> to over dur, with a bright glow flash). Before the dye the hair keeps `from`.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, cyl, sph } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const elastic = u => u >= 1 ? 1 : 1 - Math.pow(2, -9 * u) * Math.cos(u * 11);
const _v = new THREE.Vector3();
const hashPh = o => { const s = JSON.stringify([o.at, o.spot, o.kind, o.follow, o.type]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h % 6000) / 1000; };


Object.assign(PROPS, {
  redflag(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    cyl(.05, .05, 1.9, M('#5a3a22'), 0, .95, 0, inner, 8);
    sph(.11, M('#f2c230', { metalness: .5, roughness: .3 }), 0, 1.95, 0, inner, 10);
    const geo = new THREE.PlaneGeometry(1.25, .8, 12, 2); geo.translate(.625, 0, 0);
    const base = geo.attributes.position.array.slice();
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: o.color || '#ff1a1a', emissive: '#ff0000', emissiveIntensity: .25, roughness: .7, side: THREE.DoubleSide }));
    cloth.position.set(.04, 1.5, 0); inner.add(cloth);
    const S = o.scale ?? 1, lift = o.lift ?? 1.55, ph = o.phase ?? hashPh(o);
    return { obj: g, update(t, an = [], sh) {
      const P = geo.attributes.position;
      for (let i = 0; i < P.count; i++) { const x = base[i * 3]; P.array[i * 3 + 2] = Math.sin(x * 4.2 - t * 9 + ph) * .14 * x; P.array[i * 3 + 1] = base[i * 3 + 1] - .05 * x * x; }
      P.needsUpdate = true; geo.computeVertexNormals();
      let sc = 1;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .6));
        if (a.n === 'pop') sc *= t < a.t0 ? 0 : elastic(u);
        if (a.n === 'hide' && t >= a.t0) sc = 0;
      }
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) { A.c.root.updateMatrixWorld(true); A.c.neck.localToWorld(_v.set(0, lift, 0)); g.position.copy(_v); }
      inner.rotation.z = .06 * Math.sin(t * 2.3 + ph);
      g.scale.setScalar(Math.max(.001, S * sc)); g.visible = sc > .01;
    } };
  },

  hairdye(o = {}) {
    const g = new THREE.Group(); const from = new THREE.Color(o.from || '#1b120c'), to = new THREE.Color(o.to || '#ff5fb4');
    let mat = null, owner = null;
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      if (owner !== A) {           // swap the shared cached hair material for a private one on this actor
        const shared = M(o.from || '#1b120c', { roughness: .7 }); mat = shared.clone(); owner = A;
        A.c.root.traverse(m => { if (m.isMesh && m.material === shared) m.material = mat; });
      }
      let k = 0, glow = 0;
      for (const a of an) if (a.n === 'dye' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || .6)); k = Math.max(k, u); glow = Math.max(glow, Math.sin(Math.PI * u)); }
      mat.color.copy(from).lerp(to, k);
      mat.emissive.copy(to); mat.emissiveIntensity = .9 * glow + .12 * k;
    } };
  },
});
