// Dad-shadow episode sets.
// ghat: river ghat. Top platform y=0 for z>0; steps go down toward -z (rise .7, run 1.4), water surface y=-4.9.
//   Spots: top (0,0,4), tapri (8,0,8) area, step1..6 (standing on step k), sit1..5 (sit on step k: actor placed 2 steps lower, seat 1.35)
//   opts: tapri (true), boats (true), lamps (true), seed
// road: country road along x at z=0 with fields, trees, poles, milestones, far hills.
import * as THREE from 'three';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';
import { makeProp } from './props.js';

const RISE = .7, RUN = 1.4, NST = 7, WATER = -RISE * NST;
export const GHAT = { RISE, RUN, WATER, stepY: k => -RISE * k, stepZ: k => -RUN * k - RUN / 2 };

const stoneTex = canvasTex(256, 256, (g, w, h) => { const r = rng(4); g.fillStyle = '#d9b98c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const v = r() * 24 - 12; g.fillStyle = `rgb(${214 + v},${180 + v},${134 + v})`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 64 + 1, 30, 62); } }, { repeat: 1 });
stoneTex.repeat.set(10, 1);
const fieldTex = canvasTex(256, 256, (g, w, h) => { const r = rng(8); for (let i = 0; i < 8; i++) { g.fillStyle = ['#7fbf3a', '#9ccf45', '#6aae2e', '#c8c24a'][i % 4]; g.fillRect(0, i * 32, w, 32); } for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(0,60,0,.18)'; g.fillRect(r() * w, r() * h, 2, 5); } }, { repeat: 1 });
fieldTex.repeat.set(30, 30);

function tree(g, x, z, s = 1, col = '#3f9e3a') { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); cyl(.35, .5, 3.2, M('#6b4425'), 0, 1.6, 0, t, 8); for (let i = 0; i < 5; i++) sph(1.5 + (i % 2) * .3, M(i % 2 ? col : '#4fb544', { flatShading: true }), (i % 3 - 1) * 1.1, 4 + (i >> 1) * .8, ((i * 7) % 3 - 1) * .8, t, 7); return t; }
function hills(g, z0, seed) { const r = rng(seed); for (let i = 0; i < 18; i++) { const x = -260 + i * 30 + r() * 10, h = 18 + r() * 26; const c = mesh(new THREE.ConeGeometry(28 + r() * 16, h, 7), M(r() < .5 ? '#6f9a7a' : '#7ba886', { flatShading: true, roughness: 1 }), false, false); c.position.set(x, h / 2 - 2, z0 - r() * 30); g.add(c); } }
function temple(g, x, z, s = 1) {
  const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); const st = M('#f2e2c2', { roughness: .9 }), rd = M('#e8742a', { roughness: .8 });
  box(6, 1, 6, st, 0, .5, 0, t); box(4.6, 4, 4.6, st, 0, 3, 0, t); box(1.6, 2.6, .2, M('#3a2214'), 0, 2.3, 2.31, t);
  for (let i = 0; i < 5; i++) { const w = 4.2 - i * .75; box(w, 1.1, w, i % 2 ? rd : st, 0, 5.5 + i * 1.05, 0, t); }
  const top = mesh(new THREE.ConeGeometry(.6, 1.6, 8), M('#ffcf3a', { metalness: .6, roughness: .3 })); top.position.y = 11.6; t.add(top);
  const flag = box(1.2, .7, .04, M('#ff7a00'), .7, 12.6, 0, t); void flag; cyl(.04, .04, 2, M('#555'), 0, 12.2, 0, t, 6);
  return t;
}
function chhatri(g, x, z, col = '#f2e2c2') { const c = new THREE.Group(); c.position.set(x, 0, z); g.add(c); const m = M(col, { roughness: .9 }); for (const sx of [-1.5, 1.5]) for (const sz of [-1.5, 1.5]) box(.4, 3.6, .4, m, sx, 1.8, sz, c); box(4, .4, 4, m, 0, 3.8, 0, c); const d = mesh(new THREE.SphereGeometry(1.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); d.position.y = 4; c.add(d); sph(.25, M('#ffcf3a', { metalness: .5 }), 0, 5.9, 0, c, 8); return c; }

Object.assign(SETS, {
  ghat(opts = {}) {
    const g = new THREE.Group(); const glowMats = []; const lights = [];
    const stone = M('#ffffff', { map: stoneTex, roughness: .9 }), edge = M('#c9a774', { roughness: .9 });
    // top platform
    box(160, 1, 40, M('#d9bf94', { roughness: .95 }), 0, -.5, 20, g);
    // steps
    for (let k = 1; k <= NST + 2; k++) { const b = box(160, RISE, RUN, stone, 0, -RISE * k + RISE / 2 - .0, -RUN * k + RUN / 2, g); b.receiveShadow = true; box(160, .08, .12, edge, 0, -RISE * (k - 1) - .04, -RUN * (k - 1) - .06, g); }
    // water
    const wm = new THREE.MeshStandardMaterial({ color: '#3f8fb8', roughness: .18, metalness: .35, transparent: true, opacity: .96 });
    const water = mesh(new THREE.PlaneGeometry(900, 300), wm, false, true); water.rotation.x = -Math.PI / 2; water.position.set(0, WATER, -150); g.add(water);
    // sparkle strip (sun glitter) — visible in sunset
    const glitM = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false });
    const glit = mesh(new THREE.PlaneGeometry(26, 200), glitM, false, false); glit.rotation.x = -Math.PI / 2; glit.position.set(-30, WATER + .02, -110); g.add(glit);
    // far bank
    box(900, 2, 60, M('#7aa65a', { roughness: 1 }), 0, WATER - .2, -230, g);
    const r = rng(opts.seed || 5); for (let i = 0; i < 40; i++) tree(g, -200 + i * 10 + r() * 6, -206 - r() * 18, 1.6 + r() * .8);
    hills(g, -290, 7);
    // ghat-top: temple, chhatris, bells, lamp posts, houses behind
    temple(g, -14, 14, 1.2); chhatri(g, 14, 6); chhatri(g, -30, 6, '#f6d0a0'); chhatri(g, 30, 6, '#f6d0a0');
    const HC = ['#ff9a3a', '#ffd04a', '#58c2d8', '#ff6f91', '#9ad15a', '#f2e2c2'];
    for (let i = 0; i < 14; i++) { const x = -60 + i * 9 + r() * 2, h = 6 + r() * 6; box(8, h, 7, M(HC[i % HC.length], { roughness: .9 }), x, h / 2, 30 + r() * 3, g); box(8.4, .4, 7.4, M('#f4f1e8'), x, h + .2, 30, g); }
    const bulbM = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffbf5a', emissiveIntensity: .2 }); glowMats.push([bulbM, 2.6]);
    if (opts.lamps !== false) for (const x of [-22, -6, 22, 38, -38]) { const l = new THREE.Group(); l.position.set(x, 0, 1.6); g.add(l); cyl(.12, .16, 5, M('#2b2d31', { metalness: .5 }), 0, 2.5, 0, l, 8); const b = sph(.35, bulbM, 0, 5.2, 0, l, 10); b.castShadow = false; const L = new THREE.PointLight('#ffc070', 0, 16, 1.6); L.position.set(0, 5, 0); l.add(L); lights.push(L); }
    // marigold strings on the chhatri
    for (let i = 0; i < 9; i++) sph(.16, M(i % 2 ? '#ff8a00' : '#ffcf1f'), 12.4 + i * .4, 3.5 - Math.sin(i / 8 * Math.PI) * .6, 7.6, g, 6);
    // boats tied at the steps
    if (opts.boats !== false) for (const [x, ph, c] of [[-24, 0, '#2f6fe0'], [-36, 1, '#e8352e'], [26, 2, '#1fa84a']]) { const b = makeProp('boat', { color: c, ph }); b.obj.position.set(x, WATER + .1, -RUN * NST - 3); b.obj.rotation.y = .15; g.add(b.obj); }
    // tapri at the top
    let tp = null; if (opts.tapri !== false) { tp = makeProp('tapri', {}); tp.obj.position.set(9, 0, 9); tp.obj.rotation.y = Math.PI; g.add(tp.obj); }
    const spots = { top: { pos: [0, 0, 4] }, center: { pos: [0, 0, 3] }, edge: { pos: [0, 0, .6] } };
    // step k top surface: y = -RISE*(k-1), z in [-RUN*k, -RUN*(k-1)]  (step 1 is flush with the platform)
    for (let k = 1; k <= NST + 1; k++) spots['step' + k] = { pos: [0, -RISE * (k - 1), -RUN * k + RUN / 2] };
    // sitting on the front edge of step k, feet two steps lower
    for (let k = 1; k <= NST - 1; k++) spots['sit' + k] = { pos: [0, -RISE * (k + 1), -RUN * k + .35], seat: 1.35 };
    return {
      group: g, interior: false, spots, walkZone: { x: [-20, 20], z: [1, 10] },
      update(t) { tp?.update?.(t); wm.color.offsetHSL(0, 0, 0); },
      setMood(m) {
        if (m === 'ghatsunset') m = 'sunset';
        const n = /night/.test(m || ''); const s = m === 'sunset' || m === 'sunrise' || m === 'goldenrise';
        for (const L of lights) L.intensity = n ? 26 : 0; for (const [mt, on] of glowMats) mt.emissiveIntensity = n ? on : .15;
        wm.color.set(n ? '#0f2048' : s ? (m === 'sunset' ? '#b8603a' : '#9a7a9a') : '#3f8fb8'); glitM.opacity = s ? .55 : 0; glitM.color.set(m === 'sunset' ? '#ffcf7a' : '#fff0c8');
        glit.position.x = m === 'sunset' ? -30 : 20;
      },
    };
  },
  road(opts = {}) {
    const g = new THREE.Group(); const r = rng(opts.seed || 12);
    const fm = M('#ffffff', { map: fieldTex, roughness: 1 }); const f = mesh(new THREE.PlaneGeometry(900, 900), fm, false, true); f.rotation.x = -Math.PI / 2; f.position.y = -.03; g.add(f);
    box(900, .06, 7, M('#4a4d55', { roughness: .9 }), 0, 0, 0, g); for (const s of [-3.7, 3.7]) box(900, .07, .9, M('#c9a774', { roughness: 1 }), 0, 0, s, g);
    for (let i = -60; i < 60; i++) box(2.4, .02, .22, M('#f2f2f2'), i * 6, .05, 0, g);
    for (let i = -40; i < 40; i++) { const x = i * 9 + r() * 4; if (r() < .8) tree(g, x, -9 - r() * 10, .9 + r() * .6); if (r() < .7) tree(g, x + 4, 21 + r() * 14, .9 + r() * .6, "#5aa83a"); }
    for (let i = -20; i < 20; i++) { const p = new THREE.Group(); p.position.set(i * 22, 0, -6); g.add(p); cyl(.15, .2, 8, M('#6b5a48'), 0, 4, 0, p, 6); box(2, .15, .15, M('#3a3a3a'), 0, 7.6, 0, p); }
    for (let i = -8; i < 8; i++) { const m = new THREE.Group(); m.position.set(i * 55 + 12, 0, 4.6); g.add(m); box(.7, 1.1, .3, M('#f4f1e8'), 0, .55, 0, m); const top = mesh(new THREE.CylinderGeometry(.35, .35, .3, 12, 1, false, 0, Math.PI), M('#ffd21f')); top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.y = 1.1; m.add(top); }
    hills(g, -150, 3);
    // opts.scroll: world slides along -x at this speed (units/s) so a parked bike looks like it's riding; far hills move slower
    const near = new THREE.Group(); const kids = [...g.children]; for (const k of kids) near.add(k); g.add(near);
    const far = new THREE.Group(); g.add(far); near.children.filter(c => c.geometry?.type === 'ConeGeometry').forEach(c => far.add(c));
    const sp = opts.scroll || 0;
    return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } }, walkZone: { x: [-40, 40], z: [-3, 3] },
      update(t) { const u = t * sp; near.position.x = -(u % 198); far.position.x = -(u * .08 % 40); } };
  },
});
