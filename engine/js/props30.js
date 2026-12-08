// Ep 40 "प्रधान जी का चुनाव" (long form) props. Cocomelon-bright greenery + proposal rose.
// potplant : terracotta matka-pot with a round bush (o.flowers: colour or false). ~1.8 tall at scale 1.
// bushtree : soft round toon tree (trunk + 3-4 puffy crowns), ~7 tall at scale 1 (o.color).
// rose     : a red rose on a green stem, holdable (cast "hold": "rose").
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph } from './util.js';

Object.assign(PROPS, {
  potplant(o = {}) {
    const g = new THREE.Group(); const clay = M(o.pot || '#d9673a', { roughness: .8 });
    cyl(.55, .4, .9, clay, 0, .45, 0, g, 18); cyl(.62, .62, .14, M('#c4552c', { roughness: .8 }), 0, .93, 0, g, 18);
    const leaf = M(o.color || '#3fcf4a', { roughness: 1 });
    for (const [x, y, z, r] of [[0, 1.45, 0, .62], [.38, 1.25, .1, .42], [-.36, 1.28, -.05, .44], [.05, 1.75, .1, .4]]) sph(r, leaf, x, y, z, g, 12);
    if (o.flowers !== false) { const fm = M(o.flowers || '#ff4f8a', { roughness: .6 }); for (const [x, y, z] of [[.3, 1.7, .35], [-.35, 1.6, .3], [.1, 2.0, -.2], [-.1, 1.5, .5]]) sph(.12, fm, x, y, z, g, 8); }
    return { obj: g };
  },
  bushtree(o = {}) {
    const g = new THREE.Group(); cyl(.35, .5, 3.2, M('#8a5a32', { roughness: .9 }), 0, 1.6, 0, g, 10);
    const lm = M(o.color || '#3fcf4a', { roughness: 1 }), lm2 = M(o.color2 || '#5ee05a', { roughness: 1 });
    for (const [x, y, z, r, m] of [[0, 4.6, 0, 2.1, lm], [1.3, 3.9, .4, 1.5, lm2], [-1.3, 4.0, -.2, 1.5, lm2], [.2, 5.9, -.2, 1.4, lm]]) sph(r, m, x, y, z, g, 14);
    return { obj: g };
  },
  rose(o = {}) {
    const g = new THREE.Group(); cyl(.035, .035, 1.1, M('#2f9a3a'), 0, .55, 0, g, 6);
    const lf = sph(.13, M('#3fbf4a'), .1, .5, 0, g, 6); lf.scale.set(1.4, .5, .8);
    const red = M(o.color || '#e8243a', { roughness: .55 });
    sph(.2, red, 0, 1.18, 0, g, 12); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const p = sph(.12, red, Math.cos(a) * .15, 1.12, Math.sin(a) * .15, g, 8); p.scale.y = .8; }
    return { obj: g, hold: { pos: [0, -.2, .35], rot: [-.5, 0, 0] } };
  },
});
