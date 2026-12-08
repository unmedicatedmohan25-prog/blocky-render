// Ep 40 seg3 "Gupta aunty: paise pedon par" props (money grows on trees).
// notetree  : bushtree-style toon tree with ₹500 notes hanging all over its crowns (gentle sway). o.n notes (40), o.color leaves, o.seed.
// notepile  : a mound of ₹500 note bundles (paper bands), o.s scale (1 = ~2.2 wide, ~1.3 high), o.seed.
// coinpot   : tulsi matka pot with gold coins on the soil and stuck in the leaves.
// aloo      : one potato (holdable), o.s scale.
// alookhet  : dadi's potato garden bed: soil rows with green potato plants and a few potatoes peeking out. o.w (6) x o.d (4).
// bartan    : a big steel tub with a pile of dirty steel plates / glasses + soap foam. o.s scale.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex, rng } from './util.js';

let NOTE_TEX = null;
function noteTex() {
  if (NOTE_TEX) return NOTE_TEX;
  NOTE_TEX = canvasTex(256, 120, (c, w, h) => {
    c.fillStyle = '#b8c49a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9aa87a'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
    c.fillStyle = '#e9ecd8'; c.beginPath(); c.arc(w * .73, h * .5, 34, 0, 7); c.fill();
    c.fillStyle = '#3d4a2a'; c.font = "bold 52px 'BS Black', Arial"; c.textBaseline = 'middle'; c.fillText('500', 18, h * .52);
    c.fillStyle = '#5a6a3a'; c.fillRect(w * .73 - 4, h * .5 - 26, 8, 52);
    c.strokeStyle = '#6e7c50'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
  });
  return NOTE_TEX;
}
function noteMat() { return new THREE.MeshStandardMaterial({ map: noteTex(), roughness: .8, side: THREE.DoubleSide }); }

Object.assign(PROPS, {
  notetree(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 7);
    cyl(.35, .5, 3.2, M('#8a5a32', { roughness: .9 }), 0, 1.6, 0, g, 10);
    const lm = M(o.color || '#3fcf4a', { roughness: 1 }), lm2 = M(o.color2 || '#5ee05a', { roughness: 1 });
    const crowns = [[0, 4.6, 0, 2.1, lm], [1.3, 3.9, .4, 1.5, lm2], [-1.3, 4.0, -.2, 1.5, lm2], [.2, 5.9, -.2, 1.4, lm]];
    for (const [x, y, z, rr, m] of crowns) sph(rr, m, x, y, z, g, 14);
    const nm = noteMat(); const notes = [];
    const N = o.n ?? 40;
    for (let i = 0; i < N; i++) {
      const [cx, cy, cz, cr] = crowns[i % crowns.length];
      const a = r() * Math.PI * 2, e = (r() - .55) * 1.6;            // mostly lower half of the crown
      const px = cx + Math.cos(a) * Math.cos(e) * cr, py = cy + Math.sin(e) * cr - .25, pz = cz + Math.sin(a) * Math.cos(e) * cr;
      const piv = new THREE.Group(); piv.position.set(px, py, pz); piv.rotation.y = -a + Math.PI / 2; g.add(piv);
      const n = mesh(new THREE.PlaneGeometry(1.35, .64), nm, false, false); n.position.y = -.36; piv.add(n);   // hangs from a twig
      cyl(.015, .015, .12, M('#5a3a1a'), 0, 0, 0, piv, 4);
      notes.push([piv, r() * 6]);
    }
    return { obj: g, update(t) { for (const [p, s] of notes) { p.rotation.z = Math.sin(t * 1.7 + s) * .12; p.rotation.x = Math.sin(t * 1.3 + s * 1.7) * .08; } } };
  },
  notepile(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed ?? 3); const S = o.s ?? 1;
    const nm = noteMat(); const band = M('#ffffff', { roughness: .8 }); const side = M('#c9d2ad', { roughness: .9 });
    const W = 2.2 * S, layers = Math.max(2, Math.round(5 * Math.sqrt(S)));
    for (let L = 0; L < layers; L++) {
      const rad = W / 2 * (1 - L / layers) + .3;
      const n = Math.max(1, Math.round(rad * rad * 3.2));
      for (let k = 0; k < n; k++) {
        const a = r() * 7, d = Math.sqrt(r()) * rad;
        const b = new THREE.Group(); b.position.set(Math.cos(a) * d, L * .26 + .13, Math.sin(a) * d); b.rotation.y = r() * Math.PI;
        b.add(mesh(new THREE.BoxGeometry(.95, .24, .45), [side, side, nm, nm, side, side]));
        box(.12, .25, .46, band, 0, 0, 0, b); g.add(b);
      }
    }
    return { obj: g };
  },
  coinpot(o = {}) {
    const g = new THREE.Group(); const clay = M('#d9673a', { roughness: .8 });
    cyl(.55, .4, .9, clay, 0, .45, 0, g, 18); cyl(.62, .62, .14, M('#c4552c', { roughness: .8 }), 0, .93, 0, g, 18);
    cyl(.55, .55, .04, M('#6b4a2a'), 0, .96, 0, g, 18);
    const leaf = M('#2f9a3a', { roughness: 1 });
    for (const [x, y, z, r] of [[0, 1.45, 0, .5], [.3, 1.25, .1, .34], [-.3, 1.28, -.05, .36], [.05, 1.7, .1, .32]]) sph(r, leaf, x, y, z, g, 10);
    const gold = M('#ffd21f', { metalness: .7, roughness: .25, emissive: '#7a5a00', emissiveIntensity: .3 });
    for (const [x, y, z, rx] of [[.25, 1.0, .25, 0], [-.2, 1.0, .3, 0], [.05, 1.0, -.25, 0], [.42, 1.5, .25, 1.2], [-.45, 1.4, .2, 1.1], [.1, 1.95, .3, 1.3], [-.1, 1.65, .42, 1.4]]) {
      const c = cyl(.13, .13, .04, gold, x, y, z, g, 16); c.rotation.x = rx;
    }
    return { obj: g };
  },
  thali(o = {}) {                                                            // an EMPTY steel thali (nothing on it), o.s scale
    const g = new THREE.Group(); const S = o.s ?? 1; const steel = M('#d7dbe0', { metalness: .75, roughness: .22 });
    cyl(.95 * S, .85 * S, .08 * S, steel, 0, .04 * S, 0, g, 32); const rim = mesh(new THREE.TorusGeometry(.92 * S, .06 * S, 8, 40), steel); rim.rotation.x = Math.PI / 2; rim.position.y = .1 * S; g.add(rim);
    return { obj: g };
  },
  aloo(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const p = sph(.32 * S, M('#c8955a', { roughness: 1 }), 0, 0, 0, g, 12); p.scale.set(1.35, .9, 1);
    for (const [x, y, z] of [[.25, .1, .2], [-.2, .15, .22], [.05, -.1, .28], [-.3, -.05, -.1]]) sph(.035 * S, M('#7a5228'), x * S, y * S, z * S, g, 6);
    return { obj: g, hold: { pos: [0, -.1, .4], rot: [0, 0, 0] } };
  },
  alookhet(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 6, D = o.d ?? 4;
    box(W + .6, .3, D + .6, M('#b07a4a', { roughness: 1 }), 0, .15, 0, g);                    // border
    box(W, .32, D, M('#6b4426', { roughness: 1 }), 0, .17, 0, g);                             // soil
    const leaf = M('#3fcf4a', { roughness: 1 }), leaf2 = M('#2fae3a', { roughness: 1 }); const r = rng(o.seed ?? 4);
    const rows = Math.max(2, Math.round(D / 1.3)), cols = Math.max(2, Math.round(W / 1.2));
    for (let i = 0; i < rows; i++) {
      const z = -D / 2 + (i + .5) * D / rows; box(W - .3, .18, .5, M('#5a3820'), 0, .4, z, g);
      for (let j = 0; j < cols; j++) {
        const x = -W / 2 + (j + .5) * W / cols + (r() - .5) * .2;
        for (const [dx, dy, dz, rr] of [[0, .75, 0, .32], [.2, .6, .1, .22], [-.2, .62, -.05, .22]]) sph(rr, (j + i) % 2 ? leaf : leaf2, x + dx, dy, z + dz, g, 8);
        if (r() < .45) { const p = sph(.2, M('#c8955a', { roughness: 1 }), x + .35, .42, z + .25, g, 8); p.scale.set(1.3, .8, 1); }
      }
    }
    return { obj: g };
  },
  bartan(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const s = new THREE.Group(); s.scale.setScalar(S); g.add(s);
    const steel = M('#d7dbe0', { metalness: .75, roughness: .25 });
    cyl(1.3, 1.1, .9, M('#3a7bd5', { roughness: .5 }), 0, .45, 0, s, 24);                        // plastic tub
    cyl(1.2, 1.2, .05, M('#bfe6ff', { roughness: .1, transparent: true, opacity: .8 }), 0, .82, 0, s, 24);
    const r = rng(9);
    for (let i = 0; i < 9; i++) { const p = cyl(.55, .5, .06, steel, (r() - .5) * 1.0, .9 + i * .07, (r() - .5) * .8, s, 20); p.rotation.set((r() - .5) * .5, 0, (r() - .5) * .5); }
    for (const [x, z] of [[.7, -.4], [-.6, .5], [.2, .6]]) cyl(.18, .15, .5, steel, x, 1.2, z, s, 14);
    const foam = M('#ffffff', { roughness: .9 });
    for (let i = 0; i < 14; i++) sph(.12 + r() * .1, foam, (r() - .5) * 1.8, .9 + r() * .5, (r() - .5) * 1.6, s, 8);
    return { obj: g };
  },
});
