// Light-monster episode set: "chowk" — city town-centre at night. Tiled square, raised round platform in the middle
// (monster stands on spot "center"), 4 floodlight towers aimed at it, ring road, colourful Indian buildings with lit
// windows, shop signs and rooftop water tanks, a tall skyline behind, street lamps, striped barriers.
// opts: floods (true), barriers (true), floodColor, ringColor
import * as THREE from 'three';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, textPlane, fitText } from './util.js';

const tileTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8f949e'; g.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 196 + (r() * 22 | 0); g.fillStyle = `rgb(${v},${v + 2},${v + 8})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
}, { repeat: 1 });
tileTex.repeat.set(18, 18);
const asphTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a3e48'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 900; i++) { const v = 50 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v},${v + 6})`; g.fillRect(r() * w, r() * h, 2, 2); } }, { repeat: 1 });
asphTex.repeat.set(40, 40);
const stripeTex = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#ffd21f'; g.fillRect(0, 0, w, h); g.fillStyle = '#16161a'; for (let x = -32; x < w + 32; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } });
// window grid textures (transparent wall, lit / dark windows)
function winTex(cols, rows, seed, litP = .62, warm = true) {
  return canvasTex(cols * 32, rows * 40, (g, w, h) => {
    const r = rng(seed); g.clearRect(0, 0, w, h);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lit = r() < litP; g.fillStyle = '#f2f2f2'; g.fillRect(i * 32 + 5, j * 40 + 7, 22, 28);
      g.fillStyle = lit ? (warm ? (r() < .7 ? '#ffd56a' : '#fff1c2') : (r() < .5 ? '#bfe4ff' : '#ffe9a8')) : '#1b2240'; g.fillRect(i * 32 + 7, j * 40 + 9, 18, 24);
      if (lit && r() < .35) { g.fillStyle = 'rgba(255,120,60,.55)'; g.fillRect(i * 32 + 7, j * 40 + 9, 9, 24); }
    }
  }, { repeat: 0 });
}
const BCOL = ['#ff7a1a', '#ff3d8b', '#1fb6c9', '#ffc61a', '#3ccf5a', '#2f7bff', '#b14dff', '#ff4f4f', '#14c7a0', '#ff9ad1'];
const SHOPS = [['चाय', '#e8352e'], ['मिठाई', '#ff7a00'], ['मेडिकल', '#1fa84a'], ['किराना', '#2f6fe0'], ['मोबाइल', '#b14dff'], ['ढाबा', '#e8152e'], ['पान', '#13a36b'], ['बेकरी', '#ff3d8b'], ['जूस', '#ff9a1a'], ['होटल', '#2a4fd8']];

Object.assign(SETS, {
  chowk(opts = {}) {
    const g = new THREE.Group(); const lights = []; const glowMats = []; const winMats = [];
    const night = m => /night/.test(m || '');
    // ground: asphalt + tiled square
    const asph = mesh(new THREE.PlaneGeometry(900, 900), M('#ffffff', { map: asphTex, roughness: .9 }), false, true); asph.rotation.x = -Math.PI / 2; asph.position.y = -.02; g.add(asph);
    const sq = mesh(new THREE.PlaneGeometry(56, 56), M('#ffffff', { map: tileTex, roughness: .75 }), false, true); sq.rotation.x = -Math.PI / 2; g.add(sq);
    for (const [x, z, w, d] of [[0, 28.3, 57, .6], [0, -28.3, 57, .6], [28.3, 0, .6, 57], [-28.3, 0, .6, 57]]) box(w, .3, d, M('#c9ccd4'), x, .15, z, g);
    // road markings on ring road
    const dashM = M('#f2f2f2', { roughness: .6 });
    for (let i = -9; i <= 9; i++) for (const [x, z, rot] of [[i * 4.5, 33, 0], [i * 4.5, -33, 0], [33, i * 4.5, 1], [-33, i * 4.5, 1]]) { const d = box(2.2, .03, .3, dashM, x, .01, z, g); if (rot) d.rotation.y = Math.PI / 2; }

    // centre platform (chabutra) with glowing ring
    const st = M('#d8d4cc', { roughness: .8 }), st2 = M('#b9b3a8', { roughness: .85 });
    cyl(8.2, 8.6, .6, st2, 0, .3, 0, g, 64); cyl(6.6, 7.0, .5, st, 0, .85, 0, g, 64);
    const ringM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: opts.ringColor || '#29e3ff', emissiveIntensity: .3, roughness: .3 }); glowMats.push([ringM, 1.5]);
    const ring = mesh(new THREE.TorusGeometry(8.45, .12, 8, 96), ringM, false, false); ring.rotation.x = Math.PI / 2; ring.position.y = .62; g.add(ring);
    const ring2 = mesh(new THREE.TorusGeometry(6.85, .1, 8, 96), ringM, false, false); ring2.rotation.x = Math.PI / 2; ring2.position.y = 1.12; g.add(ring2);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cyl(.22, .26, 1.1, M('#2b2d31', { metalness: .5, roughness: .4 }), Math.cos(a) * 9.6, .55, Math.sin(a) * 9.6, g, 10); sph(.24, ringM, Math.cos(a) * 9.6, 1.15, Math.sin(a) * 9.6, g, 10).castShadow = false; }
    // chain between bollards
    for (let i = 0; i < 16; i++) { const a0 = i / 16 * Math.PI * 2, a1 = (i + 1) / 16 * Math.PI * 2, R = 9.6; const x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R; const L = Math.hypot(x1 - x0, z1 - z0); const c = box(L, .06, .06, M('#ffd21f'), (x0 + x1) / 2, .85, (z0 + z1) / 2, g); c.rotation.y = -Math.atan2(z1 - z0, x1 - x0); }

    // floodlight towers aimed at centre
    if (opts.floods !== false) {
      const steel = M('#23262d', { metalness: .6, roughness: .45 });
      const FC = opts.floodColor || '#f4f8ff';
      [[-17, -13], [17, -13], [-17, 15], [17, 15], [-22, 1], [22, 1]].forEach(([x, z], ti) => { const dead = (opts.off || []).includes(ti + 1) || opts.blackout;
        const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = Math.atan2(-x, -z); g.add(t); const H = 19;
        box(2.6, .4, 2.6, M('#9a9ea8'), 0, .2, 0, t);
        for (const sx of [-.8, .8]) for (const sz of [-.8, .8]) box(.16, H, .16, steel, sx, H / 2, sz, t);
        for (let y = 1; y < H - 1; y += 2.2) for (const side of [0, 1, 2, 3]) { const f = new THREE.Group(); f.rotation.y = side * Math.PI / 2; t.add(f); for (const s of [-1, 1]) { const b = box(.08, 2.9, .08, steel, 0, y + 1.1, .8, f); b.rotation.z = s * .63; } }
        box(2.2, .25, 2.2, steel, 0, H, 0, t);
        const head = new THREE.Group(); head.position.set(0, H + 1.3, .6); head.rotation.x = .45; t.add(head);
        box(4.4, 2.8, .5, steel, 0, 0, -.1, head);
        const lm = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: FC, emissiveIntensity: .2, roughness: .2 }); glowMats.push([lm, 3.2]);
        for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) { const p = mesh(new THREE.PlaneGeometry(1.2, 1.1), lm, false, false); p.position.set(i * 1.38, -.62 + j * 1.25, .17); head.add(p); }
        const sp = new THREE.SpotLight(FC, 0, 90, .42, .55, 1.2); sp.position.set(0, H + 1.3, .8); t.add(sp);
        const tgt = new THREE.Object3D(); tgt.position.set(0, 7, Math.hypot(x, z)); t.add(tgt); sp.target = tgt;
        if (ti < 2) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0005; }
        lights.push({ L: sp, on: dead ? 0 : 38 }); if (dead) glowMats[glowMats.length - 1][1] = 0;
      });
    }
    // barriers
    if (opts.barriers !== false) {
      const sm = new THREE.MeshStandardMaterial({ color: '#ffffff', map: stripeTex, roughness: .6 });
      for (const [x, z, ry] of [[-12, 6, .5], [12, 6, -.5], [-13, -6, -.5], [13, -6, .5], [0, 13, 0]]) {
        const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
        box(4, .45, .12, sm, 0, 1.0, 0, b); box(4, .45, .12, sm, 0, .45, 0, b);
        for (const s of [-1.8, 1.8]) box(.14, 1.3, .5, M('#d8d8d8'), s, .65, 0, b);
      }
    }
    // street lamps around the square
    const lampBulb = new THREE.MeshStandardMaterial({ color: '#fff5d6', emissive: '#ffcf7a', emissiveIntensity: .3 }); glowMats.push([lampBulb, 2.4]);
    for (const [x, z] of [[-26, -26], [0, -26.5], [26, -26], [-26.5, 0], [26.5, 0], [-26, 26], [26, 26], [-12, 26.5], [12, 26.5]]) {
      const l = new THREE.Group(); l.position.set(x, 0, z); g.add(l);
      cyl(.12, .18, 6.5, M('#2b2d31', { metalness: .5 }), 0, 3.25, 0, l, 10); box(1.6, .12, .12, M('#2b2d31'), .7, 6.4, 0, l);
      const b = box(.7, .25, .45, lampBulb, 1.35, 6.25, 0, l); b.castShadow = false;
      const L = new THREE.PointLight('#ffc978', 0, 20, 1.5); L.position.set(1.35, 5.9, 0); l.add(L); lights.push({ L, on: opts.blackout ? 0 : 40 });
    }

    // buildings ring
    const r = rng(opts.seed || 21); let bi = 0;
    const building = (x, z, yaw, w, floors) => {
      const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = yaw; g.add(b);
      const col = BCOL[bi % BCOL.length]; const fh = 3.2, H = floors * fh + 1, d = 9; bi++;
      box(w, H, d, M(col, { roughness: .85 }), 0, H / 2, -d / 2, b);
      box(w + .4, .5, d + .4, M('#f4f1e8'), 0, H + .25, -d / 2, b);
      for (let f = 1; f < floors; f++) box(w + .2, .25, .7, M('#f4f1e8'), 0, f * fh + .9, .3, b); // chajjas
      const wt = winTex(Math.max(2, Math.round(w / 2.6)), floors - 1, 100 + bi); const wm = new THREE.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: .5, emissive: '#ffffff', emissiveMap: wt, emissiveIntensity: .1, roughness: .5 });
      winMats.push(wm); const wp = mesh(new THREE.PlaneGeometry(w - .8, (floors - 1) * fh), wm, false, false); wp.position.set(0, fh + 1 + (floors - 1) * fh / 2, .03); b.add(wp);
      // shop at ground floor
      const [name, sc] = SHOPS[bi % SHOPS.length];
      box(w - 1.2, 2.4, .2, M('#1d2030'), 0, 1.4, .02, b);
      const shopGlow = new THREE.MeshStandardMaterial({ color: '#ffe7a8', emissive: '#ffcf6a', emissiveIntensity: .1 }); glowMats.push([shopGlow, 1.3]);
      const sg = mesh(new THREE.PlaneGeometry(w - 1.6, 2.0), shopGlow, false, false); sg.position.set(0, 1.4, .14); b.add(sg);
      const sign = textPlane(w - 1, 1.1, (c, cw, ch) => { c.fillStyle = sc; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.strokeRect(4, 4, cw - 8, ch - 8); fitText(c, [name], cw, ch, { font: "'BS Black', 'BS Deva'", color: '#ffffff', maxSize: 120 }); }, { emissiveI: .9 });
      sign.position.set(0, 3.2, .35); b.add(sign);
      // rooftop tank + AC boxes
      cyl(.9, .9, 1.6, M('#16181c', { roughness: .6 }), (r() - .5) * (w - 3), H + 1.3, -d / 2, b, 16);
      if (r() < .6) box(1.1, .7, .5, M('#e6e8ec'), w / 2 - 1, fh * 2 + .3, .3, b);
    };
    const side = (fn, n, from, step) => { let p = from; for (let i = 0; i < n; i++) { const w = 6 + r() * 3.5; fn(p + w / 2, w, 3 + (r() * 3.2 | 0)); p += w + step; } };
    side((p, w, f) => building(p, -38, 0, w, f), 9, -42, .15);
    side((p, w, f) => building(p, 40, Math.PI, w, f), 9, -42, .15);
    side((p, w, f) => building(-38, p, Math.PI / 2, w, f), 8, -36, .15);
    side((p, w, f) => building(38, p, -Math.PI / 2, w, f), 8, -36, .15);
    // ep 40: opts.skyline === false -> no city towers; Cocomelon-style layered backdrop instead (low pastel mohalla roofs + round trees)
    if (opts.skyline === false) {
      const PAST = ['#ffb3c7', '#ffd27a', '#9fe0ff', '#b8f08a', '#ffc49a', '#d7b8ff', '#fff19a', '#8ff0d8'];
      for (let i = 0; i < 70; i++) {   // low 2-3 storey houses with tanks, 55-85 out
        const a = i / 70 * Math.PI * 2 + r() * .05, dd = 55 + r() * 30, w = 7 + r() * 4, h = 6 + (r() * 3 | 0) * 3.2;
        const hg = new THREE.Group(); hg.position.set(Math.cos(a) * dd, 0, Math.sin(a) * dd); hg.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); g.add(hg);
        box(w, h, 7, M(PAST[i % PAST.length], { roughness: .9 }), 0, h / 2, -3.5, hg);
        box(w + .4, .45, 7.4, M('#fffaf0'), 0, h + .22, -3.5, hg);
        for (let k = 0; k < 2; k++) box(1.3, 1.5, .1, M('#4a6fd0', { roughness: .4 }), (k - .5) * w * .45, h * .62, .02, hg);
        if (r() < .7) cyl(.8, .8, 1.3, M('#2b2f38'), (r() - .5) * (w - 2), h + 1.1, -3.5, hg, 14);
      }
      const leaf = ['#3fcf4a', '#5ad84f', '#2fb84a', '#7be05a'];
      for (let i = 0; i < 60; i++) {   // round puffy trees 75-115 out
        const a = r() * Math.PI * 2, dd = 78 + r() * 38, x = Math.cos(a) * dd, z = Math.sin(a) * dd, sc = 1.6 + r() * 1.2;
        cyl(.5 * sc, .6 * sc, 3 * sc, M('#8a5a32'), x, 1.5 * sc, z, g, 10);
        const c = sph(2.6 * sc, M(leaf[i % 4], { roughness: 1 }), x, 4.6 * sc, z, g, 14); c.castShadow = false;
      }
    } else
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, dd = 95 + r() * 90, w = 10 + r() * 12, h = 30 + r() * 60;
      const x = Math.cos(a) * dd, z = Math.sin(a) * dd; const tg = new THREE.Group(); tg.position.set(x, 0, z); tg.rotation.y = Math.atan2(-x, -z); g.add(tg);
      box(w, h, w, M(r() < .5 ? '#3a4a78' : '#4a5a8c', { roughness: .9 }), 0, h / 2, -w / 2, tg);
      const wt = winTex(Math.round(w / 1.6), Math.round(h / 2.4), 500 + i, .45, false); const wm = new THREE.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: .5, emissive: '#ffffff', emissiveMap: wt, emissiveIntensity: .1 });
      winMats.push(wm); const p = mesh(new THREE.PlaneGeometry(w - 1, h - 3), wm, false, false); p.position.set(0, h / 2, .05); tg.add(p);
      if (r() < .3) { const bl = sph(.5, new THREE.MeshStandardMaterial({ color: '#ff3030', emissive: '#ff2020', emissiveIntensity: 2 }), 0, h + .5, -w / 2, tg, 8); bl.castShadow = false; }
    }
    return {
      group: g, interior: false,
      spots: {
        center: { pos: [0, 1.1, 0] }, platform: { pos: [0, 1.1, 0] }, front: { pos: [0, 0, 12] }, near: { pos: [0, 0, 16] },
        left: { pos: [-7, 0, 12], yaw: 20 }, right: { pos: [7, 0, 12], yaw: -20 }, far: { pos: [0, 0, -14], yaw: 180 },
        tower1: { pos: [-17, 0, -13] }, tower2: { pos: [17, 0, -13] }, tower3: { pos: [-17, 0, 15] }, tower4: { pos: [17, 0, 15] },
        road: { pos: [0, 0, 33] }, shops: { pos: [0, 0, 30], yaw: 180 },
      },
      walkZone: { x: [-24, 24], z: [-24, 24] }, crowd: { center: [0, 0, 18], yaw: 180 },
      setMood(m) {
        const n = night(m);
        for (const { L, on } of lights) L.intensity = n ? on : 0;
        for (const [mt, on] of glowMats) mt.emissiveIntensity = n ? (opts.blackout ? 0 : on) : .15;
        for (const w of winMats) w.emissiveIntensity = n ? (opts.blackout ? 0 : 1.25) : .1;
      },
    };
  },
});
