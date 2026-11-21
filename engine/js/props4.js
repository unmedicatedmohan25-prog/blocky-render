// Light-monster Part 2 props: godown (old iron warehouse), fireflies (glowing swarm), firetruck (extending ladder),
// ebutton (emergency button on a post).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex, rng, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerpAnim = (an, t, map, s) => { for (const a of an || []) { const m = map[a.n]; if (!m || t < a.t0) continue; const k = a.dur > 0 ? Math.min(1, (t - a.t0) / a.dur) : 1; s[m[0]] += (m[1] - s[m[0]]) * ease(k); } return s; };

// rusty corrugated metal texture
const corrTex = (base, seed) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x, 0, 5, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 10, 0, 4, h); }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${120 + r() * 60 | 0},${50 + r() * 30 | 0},20,${.15 + r() * .3})`; const s = 4 + r() * 22; g.fillRect(r() * w, r() * h, s, s * (1 + r() * 2)); }
}, { repeat: 1 });

Object.assign(PROPS, {
  // arched hangar (front faces +z). W wide (arch dia), D long. Big sliding doors front + back.
  // opts: open (0..1), back (0..1), inside (hide front wall for interior shots), lamp, lights, sign. anims: open, close, slam, backopen, backclose
  godown(o = {}) {
    const root = new THREE.Group(); const g = new THREE.Group(); root.add(g); const W = o.w || 26, D = o.d || 30, R = W / 2, WH = 2.5, DW = o.dw || 13, DH = o.dh || 10.5;
    const corr = corrTex('#7d8a99', 3); corr.repeat.set(26, 3);
    const shell = new THREE.MeshStandardMaterial({ color: '#e4ebf2', map: corr, roughness: .6, metalness: .12, emissive: '#4a5a70', emissiveIntensity: .45, side: THREE.DoubleSide });
    const endT = corrTex('#7d8a99', 5); endT.repeat.set(.35, .35);
    const endM = new THREE.MeshStandardMaterial({ color: '#d6dee8', map: endT, roughness: .65, metalness: .1, emissive: '#4a5a70', emissiveIntensity: .45, side: THREE.DoubleSide });
    const doorT = corrTex('#8b9bad', 6); doorT.repeat.set(5, 1);
    const doorM = new THREE.MeshStandardMaterial({ color: '#cdd8e4', map: doorT, roughness: .55, metalness: .15, emissive: '#4a5a70', emissiveIntensity: .45 });
    const iron = M('#5d6875', { metalness: .6, roughness: .4 }), dark = M('#2c333c', { metalness: .6, roughness: .45 }), conc = M('#a9adb3', { roughness: .9 });
    box(W + 14, .2, D + 16, conc, 0, .1, 2, g);
    const fl = box(W - .4, .05, D - .4, M('#c8c6c0', { roughness: .7 }), 0, .23, 0, g); fl.receiveShadow = true;
    for (const sx of [-1, 1]) box(.4, WH, D, shell, sx * R, WH / 2, 0, g);
    const arch = mesh(new THREE.CylinderGeometry(R, R, D, 48, 1, true, -Math.PI / 2, Math.PI), shell); arch.rotation.set(-Math.PI / 2, 0, 0); arch.position.y = WH; g.add(arch);
    for (let i = 0; i <= 6; i++) { const rib = mesh(new THREE.TorusGeometry(R + .08, .14, 6, 40, Math.PI), iron); rib.position.set(0, WH, -D / 2 + i * D / 6); g.add(rib); }
    const endShape = () => { const s = new THREE.Shape(); s.moveTo(-R, 0); s.lineTo(R, 0); s.lineTo(R, WH); s.absarc(0, WH, R, 0, Math.PI, false); s.lineTo(-R, 0);
      const h = new THREE.Path(); h.moveTo(-DW / 2, 0); h.lineTo(-DW / 2, DH); h.lineTo(DW / 2, DH); h.lineTo(DW / 2, 0); h.lineTo(-DW / 2, 0); s.holes.push(h); return s; };
    const stripe = canvasTex(128, 32, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.fillStyle = '#16161a'; for (let x = -32; x < w + 32; x += 32) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 16, h); c.lineTo(x + 32, 0); c.lineTo(x + 16, 0); c.fill(); } }); stripe.repeat.set(4, 1);
    const mkEnd = (z, dir) => {
      const e = mesh(new THREE.ExtrudeGeometry(endShape(), { depth: .3, bevelEnabled: false, curveSegments: 32 }), endM); e.position.set(0, 0, z - .15); g.add(e);
      box(DW + 1, .6, .6, dark, 0, DH + .3, z + dir * .2, g); for (const sx of [-1, 1]) box(.6, DH, .6, dark, sx * (DW / 2 + .3), DH / 2, z + dir * .2, g);
      box(DW + 1.4, .4, .5, dark, 0, DH + .7, z + dir * .4, g);
      box(1.4, .6, .8, dark, 0, DH + 2.2, z + dir * .7, g);
      const lens = box(1.1, .4, .05, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff3d6', emissiveIntensity: o.lamp === false ? 0 : 3 }), 0, DH + 2.1, z + dir * 1.12, g); lens.castShadow = false;
      if (o.lamp !== false) { const L = new THREE.SpotLight('#fff3d6', 60, 40, .7, .6, 1.4); L.position.set(0, DH + 2, z + dir * 1.3); const tg = new THREE.Object3D(); tg.position.set(0, 0, z + dir * 10); g.add(tg); L.target = tg; g.add(L); }
      box(DW, .04, .8, new THREE.MeshStandardMaterial({ map: stripe, roughness: .6 }), 0, .24, z + dir * 1.0, g);
      return e;
    };
    const frontWall = mkEnd(D / 2, 1); mkEnd(-D / 2, -1); if (o.inside) frontWall.visible = false;
    const mkDoors = (z, dir) => { const ps = []; for (const sx of [-1, 1]) { const p = new THREE.Group(); p.position.set(sx * DW / 2, 0, z + dir * .5); g.add(p); const cx = -sx * DW / 4;
        box(DW / 2 + .05, DH, .25, doorM, cx, DH / 2, 0, p);
        for (const y of [.4, DH / 2, DH - .4]) box(DW / 2, .25, .35, dark, cx, y, 0, p); box(.3, DH, .35, dark, -sx * (DW / 2 - .2), DH / 2, 0, p);
        for (const yy of [[.4, DH / 2], [DH / 2, DH - .4]]) { const L = Math.hypot(DW / 2 - .4, yy[1] - yy[0]); const xb = box(.25, L, .32, dark, cx, (yy[0] + yy[1]) / 2, 0, p); xb.rotation.z = sx * Math.atan2(DW / 2 - .4, yy[1] - yy[0]); }
        ps.push({ p, sx }); } return ps; };
    const front = mkDoors(D / 2, 1), back = mkDoors(-D / 2, -1);
    if (o.inside) front.forEach(({ p }) => (p.visible = false));
    const stripM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dc', emissiveIntensity: o.lights === false ? 0 : 2 });
    for (const sx of [-4, 4]) box(.3, .15, D - 4, stripM, sx, WH + R - 1.3, 0, g).castShadow = false;
    if (o.lights !== false) for (const z of [-D / 3, 0, D / 3]) { const L = new THREE.PointLight('#fff1d6', 16, 26, 1.5); L.position.set(0, WH + R - 2.5, z); g.add(L); }
    if (o.sign !== false && !o.inside) { const nm = o.sign || 'पुराना गोदाम'; const sg = textPlane(7, 1.3, (c, cw, ch) => { c.fillStyle = '#e8352e'; c.fillRect(0, 0, cw, ch); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(4, 4, cw - 8, ch - 8); fitText(c, [nm], cw, ch, { font: "'BS Black', 'BS Deva'", color: '#ffffff', maxSize: 120 }); }, { emissiveI: .7 }); sg.position.set(0, Math.min(DH + 1.6, WH + R - 1.2), D / 2 + .3); g.add(sg); }
    const yl = M('#ffc61a', { roughness: .45 }); box(2.4, 1, 1.4, yl, -R - 3, .8, D / 2 + 4, g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = cyl(.3, .3, .2, M('#111'), -R - 3 + sx * .8, .3, D / 2 + 4 + sz * .75, g, 12); w.rotation.x = Math.PI / 2; }
    for (const [x, z] of [[R + 2, D / 2 + 3], [R + 3.2, D / 2 + 3.6], [-R - 1.5, -D / 2 - 3]]) cyl(.05, .45, 1, M('#ff6a10'), x, .7, z, g, 10);
    for (const [x, z, c] of [[R + 2.5, D / 2 - 1, '#2a5fd0'], [R + 2.6, D / 2 - 2.4, '#d8361e']]) cyl(.6, .6, 1.6, M(c, { metalness: .3, roughness: .5 }), x, 1, z, g, 16);
    const S0 = { open: o.open ?? 0, back: o.back ?? 0 };
    const MAP = { open: ['open', 1], close: ['open', 0], slam: ['open', 0], backopen: ['back', 1], backclose: ['back', 0] };
    const update = (t, an) => {
      const s = lerpAnim(an, t, MAP, { ...S0 });
      front.forEach(({ p, sx }) => (p.rotation.y = sx * s.open * 1.65));
      back.forEach(({ p, sx }) => (p.rotation.y = -sx * s.back * 1.65));
      const sl = (an || []).find(a => a.n === 'slam' && t >= a.t0 + (a.dur || .3) && t < a.t0 + (a.dur || .3) + .5);
      g.position.x = sl ? .08 * Math.sin(t * 70) : 0;
    };
    update(0, []);
    return { obj: root, update };
  },

  // firefly swarm: n glowing points drifting in a box (w,h,d) around the prop position, optionally gathering onto a target
  // (gather: [x,y,z] local, radius). opts: n, w, h, d, color, light (true), size. anims: gather, scatter, glow, dim
  fireflies(o = {}) {
    const g = new THREE.Group(); const N = o.n || 500, W = o.w || 20, H = o.h || 10, D = o.d || 18; const r = rng(o.seed || 21);
    const seeds = []; for (let i = 0; i < N; i++) seeds.push({ p: [(r() - .5) * W, .5 + r() * H, (r() - .5) * D], ph: r() * 6.28, sp: .4 + r() * .8, gp: [(r() - .5), r(), (r() - .5)], bl: r() * 6.28, cl: r(), hd: r() < .45 });
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // soft round sprite
    const spr = canvasTex(64, 64, (c, w, h) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, { repeat: 0 });
    const pm = new THREE.PointsMaterial({ size: o.size || .5, map: spr, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; g.add(pts);
    const C = new THREE.Color(o.color || '#ffd84a'), C2 = new THREE.Color('#ff9f2a');
    const lights = []; if (o.light !== false) for (let i = 0; i < 3; i++) { const L = new THREE.PointLight(o.color || '#ffc850', 0, Math.max(W, D) * 1.2, 1.4); L.position.set((i - 1) * W / 3, H * .6, 0); g.add(L); lights.push(L); }
    const tgt = o.gather || null, R = o.radius || 3;
    // points on the stone monster's surface (head box + stilt legs + arms), in this prop's local space
    const mon = o.monster || null; const mr = rng(77);
    const monPt = () => { const [mx, my, mz] = mon.at, sc = mon.scale || 1, q = mr(), j = () => (mr() - .5) * .5;
      let p; if (q < .55) { const f = mr() * 6 | 0, u = mr() - .5, v = mr() - .5, W = 6.4, H = 7.4, D = 5.2;
        p = f < 2 ? [u * W, 19.2 + v * H, (f ? 1 : -1) * D / 2] : f < 4 ? [(f === 2 ? 1 : -1) * W / 2, 19.2 + v * H, u * D] : f === 4 ? [u * W, 19.2 + H / 2, v * D] : [u * W * .6, 19.2 + v * H, D / 2 + .1];
        p[2] += .3; }
      else if (q < .9) { const sx = mr() < .5 ? -1 : 1, h = mr(); p = [sx * (2.1 - .8 * h) + j() * .6, .6 + h * 10.9, j() * .6]; }
      else { const sx = mr() < .5 ? -1 : 1, h = mr(); p = [sx * (3.7 + .2 * h), 15.6 - h * 8, .4 + j()]; }
      return [mx + p[0] * sc, my + p[1] * sc, mz + p[2] * sc]; };
    const S0 = { gather: o.gathered ? 1 : 0, glow: o.glow ?? 1 };
    const MAP = { gather: ['gather', 1], scatter: ['gather', 0], glow: ['glow', 1], dim: ['glow', 0] };
    const update = (t, an) => {
      const s = lerpAnim(an, t, MAP, { ...S0 }); let k = 0;
      for (const f of seeds) {
        let x = f.p[0] + Math.sin(t * f.sp + f.ph) * 1.2, y = f.p[1] + Math.sin(t * f.sp * 1.3 + f.ph * 2) * .6, z = f.p[2] + Math.cos(t * f.sp * .8 + f.ph) * 1.2;
        if (mon && s.gather > 0 && f.cl < (o.share ?? .6)) { const P = f.sp_ || (f.sp_ = monPt(f)); const wob = .12 * Math.sin(t * 2.5 * f.sp + f.ph);
          const k = s.gather; x += (P[0] + wob - x) * k; y += (P[1] + wob - y) * k; z += (P[2] - z) * k; }
        pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
        const bl = (.55 + .45 * Math.sin(t * 3 + f.bl)) * s.glow; const cc = f.bl > 3 ? C : C2; col[k] = cc.r * bl; col[k + 1] = cc.g * bl; col[k + 2] = cc.b * bl; k += 3;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      lights.forEach((L, i) => { L.intensity = (o.lightPower ?? 14) * s.glow * (.85 + .15 * Math.sin(t * 2 + i)); if (tgt) L.position.set(((i - 1) * W / 3) * (1 - s.gather) + tgt[0] * s.gather, (H * .6) * (1 - s.gather) + tgt[1] * s.gather, tgt[2] * s.gather); });
    };
    update(0, []);
    return { obj: g, update };
  },

  // fire truck (faces +z) with turntable ladder. opts: ladderYaw (deg, 0 = over the cab toward +z), ladderPitch (deg up), ladderLen (extended)
  // anims: raise (to pitch/len), lower, flash on by default
  firetruck(o = {}) {
    const c = new THREE.Group(); const red = M('#d8231c', { roughness: .35, metalness: .1 }), chrome = M('#d9dde3', { metalness: .9, roughness: .2 }), blk = M('#151515');
    const body = rb(3, 2.2, 9, .25, red); body.position.set(0, 1.9, -.8); c.add(body);
    const cab = rb(3, 2.4, 2.6, .25, red); cab.position.set(0, 2.4, 4.4); c.add(cab);
    const glass = M('#22324a', { roughness: .1, metalness: .5 }); box(2.6, 1.0, .06, glass, 0, 2.9, 5.72, c);
    box(3.04, .3, 11.6, M('#f4f4f4'), 0, 1.3, .5, c); box(3.06, .14, 11.6, M('#ffd21f'), 0, 1.55, .5, c);
    for (let i = 0; i < 4; i++) box(.06, 1.2, 1.6, chrome, 1.52, 2.1, -4 + i * 2.1, c);
    for (const sx of [-1.35, 1.35]) for (const sz of [-3.6, -1.6, 4.2]) { const wh = cyl(.7, .7, .55, blk, sx, .7, sz, c, 18); wh.rotation.z = Math.PI / 2; const hb = cyl(.3, .3, .58, chrome, sx, .7, sz, c, 12); hb.rotation.z = Math.PI / 2; }
    const lr = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 0 }), lb = new THREE.MeshStandardMaterial({ color: '#2a6aff', emissive: '#1050ff', emissiveIntensity: 0 });
    box(1, .3, .5, lr, -.6, 3.75, 4.4, c); box(1, .3, .5, lb, .6, 3.75, 4.4, c);
    const hl = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 2.5 }); for (const s of [-1, 1]) box(.6, .4, .1, hl, s * 1.05, 1.6, 5.75, c).castShadow = false;
    const redL = new THREE.PointLight('#ff2020', 0, 16, 1.6); redL.position.set(-.6, 4.3, 4.4); c.add(redL);
    // ladder: turntable at rear-top
    const turn = new THREE.Group(); turn.position.set(0, 3.1, -3.6); c.add(turn); cyl(1.1, 1.2, .5, chrome, 0, 0, 0, turn, 20);
    turn.rotation.y = THREE.MathUtils.degToRad(o.ladderYaw ?? 0);
    const pitch = new THREE.Group(); pitch.position.y = .4; turn.add(pitch);
    const lad = (len, w, m) => { const gg = new THREE.Group(); for (const sx of [-1, 1]) box(.14, .22, len, m, sx * w / 2, 0, len / 2, gg); for (let z = .5; z < len; z += .8) box(w, .08, .08, m, 0, .02, z, gg); return gg; };
    const base = lad(8, 2.1, chrome); pitch.add(base);
    const ext = lad(8, 1.8, M('#f2f2f2', { metalness: .6, roughness: .3 })); ext.position.y = .2; pitch.add(ext);
    const S0 = { up: o.raised ? 1 : 0 };
    const P = THREE.MathUtils.degToRad(o.ladderPitch ?? 40), EXT = Math.max(0, (o.ladderLen ?? 14) - 8);
    const tip = new THREE.Object3D(); pitch.add(tip);
    const update = (t, an) => {
      const s = lerpAnim(an, t, { raise: ['up', 1], lower: ['up', 0] }, { ...S0 });
      pitch.rotation.x = -P * s.up; ext.position.z = EXT * s.up; tip.position.z = 8 + EXT * s.up;
      const fl = Math.sin(t * 14) > 0; lr.emissiveIntensity = fl ? 3 : .1; lb.emissiveIntensity = fl ? .1 : 3; redL.intensity = fl ? 25 : 0;
    };
    update(0, []);
    return { obj: c, update };
  },

  // emergency button on a yellow post (faces +z). anim: press
  ebutton(o = {}) {
    const g = new THREE.Group(); box(.3, 3, .3, M('#ffd21f'), 0, 1.5, 0, g);
    const bx = rb(1.1, 1.1, .6, .1, M('#2b2d31', { metalness: .4 })); bx.position.set(0, 3.2, .1); g.add(bx);
    const bm = new THREE.MeshStandardMaterial({ color: '#ff2020', emissive: '#ff1010', emissiveIntensity: .8, roughness: .3 });
    const btn = cyl(.38, .4, .3, bm, 0, 3.2, .5, g, 20); btn.rotation.x = Math.PI / 2;
    const L = new THREE.PointLight('#ff2020', 6, 6, 1.6); L.position.set(0, 3.2, 1.2); g.add(L);
    return { obj: g, update(t, an) { const a = (an || []).find(x => x.n === 'press' && t >= x.t0); const u = a ? Math.min(1, (t - a.t0) / .12) : 0; btn.position.z = .5 - .18 * u; bm.emissiveIntensity = a ? 2.5 + Math.sin(t * 30) : .8; L.intensity = a ? 18 : 6; } };
  },
});
