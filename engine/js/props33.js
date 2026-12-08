// Ep 40 seg4 "Mausam waale uncle" props: personal weather over each person's head (mood = weather).
// weather : o.kind 'sun' | 'cloud' | 'rain' | 'storm' | 'rainbow' | 'hail'. Put `at` ~2.6 above the head top.
//           o.s scale (1 = fits over one adult), o.h fall height for drops (default 6.5 = down to the ground from a head-top cloud).
//           Drops fall in a column under the cloud; storm adds a lightning bolt that strikes every ~1.6 s (story asks for it).
//           anims: on {dur} grows the weather in (scale 0 -> 1), off {dur} shrinks it away, swap is done with two props.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, rng } from './util.js';

function cloudPuffs(g, mat, S) {
  for (const [x, y, z, r] of [[0, 0, 0, .95], [.9, -.15, .1, .7], [-.9, -.12, -.05, .72], [.35, .45, -.1, .7], [-.4, .38, .15, .62]]) sph(r * S, mat, x * S, y * S, z * S, g, 14);
}

Object.assign(PROPS, {
  weather(o = {}) {
    const root = new THREE.Group(); const g = new THREE.Group(); root.add(g);
    const S = o.s ?? 1, kind = o.kind || 'sun', H = o.h ?? 6.5; const r = rng(o.seed ?? 5);
    const parts = { drops: [], bolt: null, sun: null };
    if (kind === 'sun') {
      const sun = new THREE.Group(); g.add(sun); parts.sun = sun;
      sph(.75 * S, M('#ffd21f', { emissive: '#ffb300', emissiveIntensity: .9, roughness: .4 }), 0, 0, 0, sun, 20);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const ray = box(.16 * S, .55 * S, .1 * S, M('#ffe14d', { emissive: '#ffc400', emissiveIntensity: .8 }), Math.cos(a) * 1.15 * S, Math.sin(a) * 1.15 * S, 0, sun); ray.rotation.z = a - Math.PI / 2; }
      const L = new THREE.PointLight('#fff0b0', 6, 8, 1.6); sun.add(L);
    } else if (kind === 'rainbow') {
      const cols = ['#ff3b3b', '#ff9a1f', '#ffe14d', '#3fcf4a', '#2b8cff', '#8e44d6'];
      cols.forEach((c, i) => { const t = mesh(new THREE.TorusGeometry((1.5 - i * .17) * S, .09 * S, 8, 40, Math.PI), M(c, { emissive: c, emissiveIntensity: .35, roughness: .6 }), false, false); t.position.y = -.6 * S; g.add(t); });
      const cm = M('#ffffff', { roughness: 1 });
      for (const s of [-1, 1]) for (const [x, y, rr] of [[0, 0, .38], [.3, .1, .3], [-.25, .08, .3]]) sph(rr * S, cm, s * 1.42 * S + x * S, -.6 * S + y * S, 0, g, 10);
    } else {
      const dark = kind === 'storm' || kind === 'hail';
      cloudPuffs(g, M(dark ? '#5a6275' : (kind === 'rain' ? '#9aa6b8' : '#ffffff'), { roughness: 1 }), S);
      if (kind !== 'cloud') {
        const dm = kind === 'hail' ? M('#ffffff', { roughness: .4 }) : M('#5fb4ff', { emissive: '#3a8fe0', emissiveIntensity: .25, roughness: .2 });
        const n = kind === 'hail' ? 26 : 34;
        for (let i = 0; i < n; i++) {
          const d = kind === 'hail' ? sph(.09 * S, dm, 0, 0, 0, g, 6) : box(.05 * S, .32 * S, .05 * S, dm, 0, 0, 0, g);
          parts.drops.push([d, (r() - .5) * 2.0 * S, (r() - .5) * 1.0 * S, r()]);
        }
      }
      if (kind === 'storm') {
        const bolt = new THREE.Group(); g.add(bolt); parts.bolt = bolt;
        const bm = M('#fff36a', { emissive: '#ffe000', emissiveIntensity: 1.6 });
        const pts = [[0, -.6], [-.35, -1.5], [.15, -1.6], [-.25, -2.7]];
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const len = Math.hypot(x1 - x0, y1 - y0);
          const seg = box(.14 * S, len * S, .08 * S, bm, (x0 + x1) / 2 * S, (y0 + y1) / 2 * S, .3 * S, bolt); seg.rotation.z = Math.atan2(x1 - x0, -(y1 - y0)) * -1;
        }
      }
    }
    return { obj: root, update(t, an = []) {
      let k = o.startOn === false ? 0 : 1;
      for (const a of an) {
        if (t < a.t0) continue; const u = Math.min(1, (t - a.t0) / (a.dur || .5));
        if (a.n === 'on') k = u; else if (a.n === 'off') k = 1 - u;
      }
      const e = k * k * (3 - 2 * k); root.scale.setScalar(Math.max(.0001, e)); root.visible = e > .002;
      g.position.y = Math.sin(t * 1.4 + (o.seed ?? 0)) * .08;
      if (parts.sun) parts.sun.rotation.z = t * .5;
      const fall = kind === 'hail' ? 1.0 : 1.6;
      for (const [d, x, z, ph] of parts.drops) { const u = ((t * fall + ph) % 1); d.position.set(x, -.5 * S - u * (H - .5), z); }
      if (parts.bolt) { const c = (t % 1.6) / 1.6; parts.bolt.visible = c < .14; }
    } };
  },
});
