// Ep 40 seg1 "Bittu" props.
// khidki : a small pastel house front with a REAL open window (hole) and a warm-lit room behind it.
//          Origin = ground at the centre of the facade's front face; the room goes back along -z.
//          Room floor is a raised plinth (o.floor, default 1.5) so a small kid standing inside is at eye level with kneeling giants.
//          Opening: x +-o.ww/2 (2.4), y floor+o.sill (2.0) .. floor+o.sill+o.wh (4.0). Room: x +-5, depth o.depth (6.5), height 8.
//          o.wall facade colour, o.inner room wall colour, o.lit (0..1) warm interior glow (use ~1 at night).
// roti   : a round chapati with brown spots, holdable; o.s scale.
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph } from './util.js';

Object.assign(PROPS, {
  khidki(o = {}) {
    const g = new THREE.Group();
    const F = o.floor ?? 1.5, WW = o.ww ?? 4.8, SILL = o.sill ?? 2.0, WH = o.wh ?? 4.0, D = o.depth ?? 6.5, RW = 10, RH = 8, FW = o.fw ?? 14, FH = F + RH + 1.2, T = .5;
    const lit = o.lit ?? 0;
    const wall = M(o.wall || '#ff9ec0', { roughness: .85 }), trim = M(o.trim || '#ffffff', { roughness: .7 });
    const inner = M(o.inner || '#ffe3a6', { roughness: .9, emissive: '#ffcf80', emissiveIntensity: .25 * lit });
    const floorM = M('#c98a52', { roughness: .9, emissive: '#8a5020', emissiveIntensity: .15 * lit });
    const y0 = F + SILL, y1 = y0 + WH;
    // facade = 4 boxes around the window hole (front face at z = 0)
    box(FW, y0, T, wall, 0, y0 / 2, -T / 2, g);                                          // below the sill
    box(FW, FH - y1, T, wall, 0, y1 + (FH - y1) / 2, -T / 2, g);                        // above the window
    const sideW = (FW - WW) / 2;
    for (const s of [-1, 1]) box(sideW, WH, T, wall, s * (WW / 2 + sideW / 2), y0 + WH / 2, -T / 2, g);
    // window frame, sill, open shutters
    const wood = M('#2f8fd8', { roughness: .6 });
    box(WW + .5, .3, .9, trim, 0, y0 - .05, .05, g);                                     // sill
    box(WW + .5, .3, .7, trim, 0, y1 + .15, -.1, g);                                     // lintel
    for (const s of [-1, 1]) box(.25, WH, .7, trim, s * (WW / 2 + .12), y0 + WH / 2, -.1, g);
    for (const s of [-1, 1]) { const sh = box(WW / 2, WH, .14, wood, 0, 0, 0); sh.position.set(s * (WW / 2 + .25 + WW / 4 * .7), y0 + WH / 2, .45); sh.rotation.y = s * -1.15; g.add(sh); for (let k = 0; k < 4; k++) box(WW / 2 - .3, .08, .05, M('#1f6fb0'), 0, -WH / 2 + .6 + k * .9, .09, sh); }
    // roof parapet + plinth step
    box(FW + .4, .5, T + .5, trim, 0, FH + .25, -T / 2, g);
    box(FW + .4, F, 1.4, M('#d9cbb4', { roughness: .9 }), 0, F / 2, .7, g);
    // room behind the facade
    box(RW, .2, D, floorM, 0, F - .1, -T - D / 2, g);                                     // floor
    box(RW, .2, D, inner, 0, F + RH, -T - D / 2, g);                                     // ceiling
    box(RW, RH, .2, inner, 0, F + RH / 2, -T - D, g);                                    // back wall
    for (const s of [-1, 1]) box(.2, RH, D, inner, s * RW / 2, F + RH / 2, -T - D / 2, g);
    box(RW + 2, F, D + .5, M('#d9cbb4'), 0, F / 2 - .01, -T - D / 2, g);                 // plinth under the room
    // a little calendar + shelf inside so the room reads lived-in
    box(1.6, 2.0, .06, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: .1 * lit }), -3.0, F + 5.2, -T - D + .15, g);
    box(1.6, .5, .07, M('#e8352e'), -3.0, F + 6.0, -T - D + .17, g);
    box(3.0, .15, .8, M('#8a5a32'), 2.8, F + 4.6, -T - D + .5, g);
    for (const [x, c] of [[2.0, '#ffd21f'], [2.7, '#3fcf4a'], [3.4, '#ff5fa2']]) box(.45, .7, .45, M(c), x, F + 5.05, -T - D + .5, g);
    // warm lamp (bulb + point light) inside
    sph(.3, M('#fff3c0', { emissive: '#ffd27a', emissiveIntensity: 1.5 }), 0, F + RH - .6, -T - D / 2, g, 12);
    if (lit > 0) { const L = new THREE.PointLight('#ffcf80', 30 * lit, 18, 1.6); L.position.set(0, F + RH - 1.2, -T - D / 2 + .5); g.add(L); }
    return { obj: g };
  },
  roti(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    cyl(.55 * S, .55 * S, .06 * S, M('#e9c27a', { roughness: 1 }), 0, 0, 0, g, 20);
    for (const [x, z] of [[.2, .1], [-.25, .15], [.05, -.3], [-.1, -.05], [.3, -.2]]) { const s = cyl(.08 * S, .08 * S, .02, M('#9a5a22'), x * S, .035 * S, z * S, g, 8); s.castShadow = false; }
    return { obj: g, hold: { pos: [0, -.1, .35], rot: [-1.3, 0, 0] } };
  },
});
