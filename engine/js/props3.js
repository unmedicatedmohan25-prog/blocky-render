// Light-monster episode prop: "lightmonster" — tall blocky violet monster with a glowing lantern lure,
// glowing eyes, toothy hinged jaw, glowing body cracks and a chest light.
// Options: scale, color, dark, glowColor, spike, glow (0..1 start), open (0..1 start), eyesShut
// Anims (prop "anim": [{do, at, dur}]): glow, dim, flicker, open, shut, roar, walk, stop, reach, unreach,
//   lookdown, lookup, blink, shake
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex, rng } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const cone = (r, h, m, seg = 6) => mesh(new THREE.ConeGeometry(r, h, seg), m);

Object.assign(PROPS, {
  lightmonster(o = {}) {
    const root = new THREE.Group(); const S = o.scale ?? 1; root.scale.setScalar(S);
    const body = new THREE.Group(); root.add(body);
    const vio = M(o.color || '#7a2cff', { roughness: .55 });
    const dk = M(o.dark || '#2a1466', { roughness: .6 });
    const plate = M(o.plate || '#a77bff', { roughness: .6 });
    const pink = M(o.spike || '#ff2e8a', { roughness: .45 });
    const tooth = M('#fffdf4', { roughness: .35 });
    const GC = o.glowColor || '#ffd21f';
    const glowMats = [];
    const gm = (base = 1) => { const m = new THREE.MeshStandardMaterial({ color: '#fff4b0', emissive: GC, emissiveIntensity: base, roughness: .3 }); m.userData.base = base; glowMats.push(m); return m; };

    // ---------- legs (hip pivot y = 8.6)
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 1.55, 8.6, 0); body.add(hip);
      sph(.85, dk, 0, 0, 0, hip, 14);
      cyl(.78, .6, 4.0, vio, 0, -2.1, 0, hip, 12);
      const knee = new THREE.Group(); knee.position.y = -4.2; hip.add(knee);
      sph(.8, vio, 0, 0, 0, knee, 14);
      const ks = cone(.3, 1.0, pink); ks.position.set(0, .2, .75); ks.rotation.x = 1.1; knee.add(ks);
      cyl(.62, .5, 3.6, vio, 0, -1.9, 0, knee, 12);
      const foot = rb(1.7, .8, 2.6, .3, dk); foot.position.set(0, -3.95, .5); knee.add(foot);
      for (let i = -1; i <= 1; i++) { const c = cone(.22, .7, tooth); c.rotation.x = Math.PI / 2; c.position.set(i * .55, -4.05, 2.05); knee.add(c); }
      legs.push({ hip, knee });
    }

    // ---------- pelvis + torso
    const pel = rb(4.4, 1.4, 2.7, .4, dk); pel.position.y = 8.9; body.add(pel);
    const up = new THREE.Group(); up.position.y = 9.4; body.add(up);
    const tor = rb(5.8, 5.4, 3.6, .7, vio); tor.position.y = 2.8; up.add(tor);
    const belly = sph(2.15, plate, 0, 2.6, 1.55, up, 28); belly.scale.set(1, 1.05, .22);
    // glowing cracks on the belly plate (zigzag seams)
    const crackM = gm(1.4);
    const seams = [[[-1.5, 3.9], [-.8, 3.1], [-1.2, 2.3], [-.4, 1.3]], [[1.6, 4.0], [.9, 3.3], [1.3, 2.5], [.7, 1.0]], [[-.2, 4.2], [.3, 3.6]]];
    for (const pts of seams) for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const L = Math.hypot(x1 - x0, y1 - y0);
      const c = mesh(new THREE.BoxGeometry(.13, L, .06), crackM, false, false); c.position.set((x0 + x1) / 2, (y0 + y1) / 2, 2.07); c.rotation.z = Math.atan2(-(x1 - x0), y1 - y0); up.add(c);
    }
    for (const sx of [-1, 1]) for (const [y, z, r] of [[4.0, -.4, .6], [2.2, .6, .45], [1.2, -.9, .35]]) { const sp = mesh(new THREE.CircleGeometry(r, 18), M(o.spot || '#5a1fc4', { roughness: .6 }), false, false); sp.position.set(sx * 2.91, y, z); sp.rotation.y = sx * Math.PI / 2; up.add(sp); }
    // chest light (lamp heart)
    const sock = mesh(new THREE.TorusGeometry(.78, .2, 10, 28), dk); sock.position.set(0, 3.0, 2.05); up.add(sock);
    const heart = mesh(new THREE.CircleGeometry(.68, 28), gm(2.2), false, false); heart.position.set(0, 3.0, 2.1); up.add(heart);
    // back spikes
    for (let i = 0; i < 4; i++) { const c = cone(.42 - i * .04, 1.5 - i * .1, pink); c.position.set(0, 5.0 - i * 1.25, -1.95); c.rotation.x = -1.2; up.add(c); }

    // ---------- arms (shoulder pivot), long and lanky
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 3.35, 4.7, 0); up.add(sh);
      sph(.95, dk, 0, 0, 0, sh, 14);
      for (const [a, h] of [[-.5, 1.2], [.15, 1.5], [.8, 1.0]]) { const sp = cone(.32, h, pink); sp.position.set(sx * .55, .75, a * .9); sp.rotation.z = -sx * .55; sh.add(sp); }
      cyl(.62, .45, 3.6, vio, 0, -1.9, 0, sh, 12);
      const el = new THREE.Group(); el.position.y = -3.8; sh.add(el);
      sph(.55, vio, 0, 0, 0, el, 12);
      cyl(.45, .36, 3.6, vio, 0, -1.9, 0, el, 12);
      const hand = rb(1.5, 1.1, 1.1, .3, dk); hand.position.y = -3.9; el.add(hand);
      for (let i = -1; i <= 1; i++) { const f = cone(.2, 1.3, tooth); f.position.set(i * .45, -5.05, .1); f.rotation.x = Math.PI; f.rotation.z = -i * .15; el.add(f); }
      sh.rotation.z = sx * .12; el.rotation.x = -.15;
      arms.push({ sh, el, sx });
    }

    // ---------- head
    const neck = new THREE.Group(); neck.position.y = 5.5; up.add(neck);
    cyl(1.5, 1.9, 1.4, vio, 0, .3, 0, neck, 16);
    const head = new THREE.Group(); head.position.y = .55; neck.add(head);
    // cranium (upper head)
    const cran = rb(5.6, 3.6, 4.6, .8, vio); cran.position.set(0, 2.9, 0); head.add(cran);
    const face = rb(4.6, 2.5, .3, .2, plate); face.position.set(0, 3.15, 2.22); head.add(face);
    // eyes: glowing yellow with dark slit pupils, angry brows
    const eyeM = gm(1.6); const eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * 1.15, 3.35, 2.39); head.add(e);
      const rim = mesh(new THREE.TorusGeometry(.82, .14, 10, 28), dk); e.add(rim);
      const iris = mesh(new THREE.CircleGeometry(.76, 28), eyeM, false, false); iris.position.z = .01; e.add(iris);
      const pup = mesh(new THREE.CircleGeometry(.3, 20), M('#14061f'), false, false); pup.scale.set(.6, 1.45, 1); pup.position.set(-sx * .08, -.05, .03); e.add(pup);
      const shine = mesh(new THREE.CircleGeometry(.12, 12), M('#ffffff'), false, false); shine.position.set(sx * .3 - .05, .32, .04); e.add(shine);
      const lid = box(1.9, 1.9, .12, vio, 0, .95, .12, e); lid.geometry.translate(0, -.95, 0); lid.visible = false;
      const brow = box(1.7, .38, .3, dk, -sx * .1, 1.05, .18, e); brow.rotation.z = sx * .32;
      eyes.push({ e, lid });
    }
    // upper teeth row under the cranium front edge
    for (let i = 0; i < 7; i++) { const t = cone(.26, .75, tooth, 4); t.position.set(-2.1 + i * .7, 1.0, 2.0); t.rotation.x = Math.PI; head.add(t); }
    // mouth cavity (dark, with throat glow)
    const cav = box(4.8, 1.4, 3.8, M('#2b0620', { roughness: 1 }), 0, .55, -.1, head);
    void cav;
    const throat = mesh(new THREE.CircleGeometry(.9, 24), gm(2.0), false, false); throat.position.set(0, .45, 1.72); head.add(throat);
    // jaw, hinged at the back of the head
    const jaw = new THREE.Group(); jaw.position.set(0, 1.0, -2.0); head.add(jaw);
    const jb = rb(5.2, 1.4, 4.4, .55, vio); jb.position.set(0, -.65, 2.0); jaw.add(jb);
    const chin = rb(4.2, .9, .25, .12, plate); chin.position.set(0, -.7, 4.15); jaw.add(chin);
    for (let i = 0; i < 6; i++) { const t = cone(.24, .7, tooth, 4); t.position.set(-1.75 + i * .7, .2, 3.95); jaw.add(t); }
    const tongue = rb(2.0, .3, 2.2, .14, pink); tongue.position.set(0, .05, 2.4); jaw.add(tongue);
    // head spikes (crown)
    const crown = [[-2.0, .9, -.35], [-1.0, 1.4, -.15], [1.0, 1.4, .15], [2.0, .9, .35]];
    for (const [x, h, rz] of crown) { const c = cone(.42, h + .6, pink); c.position.set(x, 4.7 + h / 2, -.6); c.rotation.set(-.3, 0, rz); head.add(c); }
    // dark spots on the head sides
    const spotM = M(o.spot || '#5a1fc4', { roughness: .6 });
    for (const sx of [-1, 1]) for (const [y, z, r] of [[3.6, -.6, .55], [2.4, .7, .38], [3.0, -1.6, .3]]) { const sp = mesh(new THREE.CircleGeometry(r, 18), spotM, false, false); sp.position.set(sx * 2.81, y, z); sp.rotation.y = sx * Math.PI / 2; head.add(sp); }
    head.scale.setScalar(1.12);
    // horns
    for (const sx of [-1, 1]) { const hr = cone(.45, 1.8, dk, 8); hr.position.set(sx * 3.0, 4.0, .2); hr.rotation.z = -sx * .9; head.add(hr); }
    // lantern lure: 3-segment stalk curving forward + glowing bulb
    const lure = new THREE.Group(); lure.position.set(0, 4.75, .3); head.add(lure);
    const segs = []; let par = lure;
    for (let i = 0; i < 3; i++) { const s = new THREE.Group(); if (i) s.position.y = 1.35; par.add(s); cyl(.14, .18, 1.4, dk, 0, .7, 0, s, 8); s.rotation.x = .55; segs.push(s); par = s; }
    const tip = new THREE.Group(); tip.position.y = 1.45; par.add(tip);
    const cage = mesh(new THREE.TorusGeometry(.35, .07, 8, 18), dk); cage.position.y = -.05; cage.rotation.x = Math.PI / 2; tip.add(cage);
    const bulb = sph(.8, gm(3.0), 0, .55, 0, tip, 22); bulb.castShadow = false;
    const lamp = new THREE.PointLight(GC, 0, 22, 1.6); lamp.position.y = .7; tip.add(lamp);
    const chestLamp = new THREE.PointLight(GC, 0, 10, 2); chestLamp.position.set(0, 3.0, 2.8); up.add(chestLamp);

    // ---------- animation
    const A0 = { glow: o.glow ?? 1, open: o.open ?? 0, walk: 0, reach: 0, look: 0, shut: o.eyesShut ? 1 : 0 };
    const MAP = { glow: ['glow', 1], dim: ['glow', 0], open: ['open', 1], shut: ['open', 0], walk: ['walk', 1], stop: ['walk', 0], reach: ['reach', 1], unreach: ['reach', 0], lookdown: ['look', 1], lookup: ['look', 0], sleep: ['shut', 1], wake: ['shut', 0] };
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const bump = (t, a) => (t >= a.t0 && t <= a.t0 + a.dur ? Math.sin(Math.PI * (t - a.t0) / a.dur) : 0);
    const update = (t, an) => {
      const s = { ...A0 }; let roar = 0, blink = 0, flick = 0, shake = 0;
      for (const a of an || []) {
        if (a.n === 'roar') { roar = Math.max(roar, bump(t, a)); continue; }
        if (a.n === 'blink') { blink = Math.max(blink, bump(t, a)); continue; }
        if (a.n === 'flicker') { if (t >= a.t0 && t <= a.t0 + a.dur) flick = 1; continue; }
        if (a.n === 'shake') { shake = Math.max(shake, bump(t, a)); continue; }
        const m = MAP[a.n]; if (!m || t < a.t0) continue; const k = a.dur > 0 ? Math.min(1, (t - a.t0) / a.dur) : 1;
        s[m[0]] = s[m[0]] + (m[1] - s[m[0]]) * ease(k);
      }
      // glow
      let g = s.glow; if (flick) g *= (Math.sin(t * 47) > .1 ? 1 : .08) * (.6 + .4 * Math.sin(t * 13));
      for (const m of glowMats) m.emissiveIntensity = m.userData.base * (.05 + .95 * g);
      lamp.intensity = 18 * g; chestLamp.intensity = 3 * g;
      // idle breathing + lure bob
      const br = Math.sin(t * 2 * Math.PI / 2.2);
      up.position.y = 9.4 + .08 * br; up.scale.set(1 + .02 * br, 1, 1 + .02 * br); up.rotation.x = .13; neck.rotation.x = .12;
      segs.forEach((sg, i) => { sg.rotation.x = .55 + .08 * Math.sin(t * 1.7 - i * .7); sg.rotation.z = .06 * Math.sin(t * 1.1 - i); });
      // jaw
      const open = Math.max(s.open, roar); jaw.rotation.x = .55 * open;
      head.rotation.x = -.18 * roar + .35 * s.look; head.position.z = .3 * roar;
      // eyes
      const lid = Math.max(blink, s.shut); for (const { lid: l } of eyes) { l.visible = lid > .02; l.scale.y = Math.max(.01, lid); }
      // walk cycle
      const w = s.walk, ph = t * 2 * Math.PI / 1.4;
      legs.forEach(({ hip, knee }, i) => { const p = ph + i * Math.PI; hip.rotation.x = -.28 + w * .45 * Math.sin(p); hip.rotation.z = (i ? 1 : -1) * .07; knee.rotation.x = .5 + w * .5 * Math.max(0, -Math.cos(p)); knee.children[knee.children.length - 4].rotation.x = -.22; });
      body.position.y = -.28 + w * .25 * Math.abs(Math.sin(ph)); body.rotation.z = w * .05 * Math.sin(ph);
      // arms: idle swing, walk swing, reach forward
      arms.forEach(({ sh, el, sx }, i) => {
        const sw = .06 * Math.sin(t * 1.3 + i) + w * .35 * Math.sin(ph + i * Math.PI + Math.PI);
        sh.rotation.x = sw * (1 - s.reach) - 1.45 * s.reach; sh.rotation.z = sx * (.12 + .1 * s.reach * 0); el.rotation.x = -.15 - .35 * s.reach;
      });
      // roar shake
      const sk = shake + roar * .5; body.position.x = sk * .12 * Math.sin(t * 60);
    };
    update(0, []);
    return { obj: root, update };
  },
});

// ======================================================================== stone monster (dark-walker)
// Pale cracked stone block head, black eye holes with drips, round mouth ringed with teeth, long black stilt limbs,
// tall stone shards on its back. Frozen unless animated.
// opts: scale. anims: open, shut, roar, grab (right arm forward, holds), ungrab, reach (both), lookdown, lookup, walk, stop, shake, twitch
const crackTex = (seed, base = '#e8e5de') => canvasTex(512, 512, (g, w, h) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) { const v = 200 + r() * 40 | 0; g.fillStyle = `rgba(${v - 40},${v - 42},${v - 48},.25)`; g.fillRect(r() * w, r() * h, 3, 3); }
  g.strokeStyle = 'rgba(60,58,56,.85)'; g.lineCap = 'round';
  for (let k = 0; k < 16; k++) { let x = r() * w, y = r() * h; g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, y); const n = 5 + r() * 9; let a = r() * 6.28; for (let i = 0; i < n; i++) { a += (r() - .5) * 1.4; x += Math.cos(a) * (14 + r() * 26); y += Math.sin(a) * (14 + r() * 26); g.lineTo(x, y); if (r() < .25) { g.moveTo(x, y); } } g.stroke(); }
  g.strokeStyle = 'rgba(90,86,80,.5)'; g.lineWidth = 1; for (let k = 0; k < 30; k++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (r() - .5) * 50; y += (r() - .5) * 50; g.lineTo(x, y); } g.stroke(); }
});
Object.assign(PROPS, {
  stonemonster(o = {}) {
    const root = new THREE.Group(); root.scale.setScalar(o.scale ?? 1); const body = new THREE.Group(); root.add(body);
    const stone = new THREE.MeshStandardMaterial({ color: '#ffffff', map: crackTex(11), roughness: .85 });
    const stone2 = new THREE.MeshStandardMaterial({ color: '#f2efe8', map: crackTex(29), roughness: .85, flatShading: true });
    const blk = M('#141416', { roughness: .5, metalness: .2 });
    const ink = new THREE.MeshStandardMaterial({ color: '#050505', roughness: .35 });
    // legs: hip pivots at y 11.5, black stilts, stone feet
    const legs = [];
    for (const sx of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 1.3, 11.5, 0); body.add(hip); hip.rotation.z = sx * .1;
      box(.55, 6, .55, blk, 0, -3, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -6; hip.add(knee); box(.75, .75, .75, blk, 0, 0, 0, knee);
      box(.5, 5.2, .5, blk, 0, -2.6, 0, knee);
      const ft = rb(1.6, 1.0, 2.4, .12, stone); ft.position.set(-sx * .1, -5.35, .4); knee.add(ft); knee.rotation.z = -sx * .1;
      legs.push({ hip, knee });
    }
    // torso (mostly hidden behind head)
    const up = new THREE.Group(); up.position.y = 11.2; body.add(up);
    box(3.0, 4.4, 2.0, blk, 0, 2.2, -.6, up); box(3.6, .8, 2.4, blk, 0, 4.2, -.6, up);
    // arms: shoulder pivots, 3 black segments + stone hands with long black fingers
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 3.6, 4.4, .4); up.add(sh); box(.9, .9, .9, blk, 0, 0, 0, sh);
      box(.45, 5.6, .45, blk, 0, -2.8, 0, sh);
      const el = new THREE.Group(); el.position.y = -5.6; sh.add(el); box(.6, .6, .6, blk, 0, 0, 0, el);
      box(.4, 5.0, .4, blk, 0, -2.5, 0, el);
      const hand = new THREE.Group(); hand.position.y = -5.1; el.add(hand);
      const hb = rb(1.2, 1.0, .8, .1, stone); hb.position.y = -.4; hand.add(hb);
      for (let i = -1; i <= 1; i++) { const fg = box(.16, 2.0, .16, blk, i * .38, -1.8, .1, hand); fg.rotation.z = i * .12; }
      sh.rotation.z = sx * .06; el.rotation.z = -sx * .05;
      arms.push({ sh, el, hand, sx });
    }
    // head (pivot at neck)
    const neck = new THREE.Group(); neck.position.set(0, 4.6, .3); up.add(neck);
    const head = new THREE.Group(); neck.add(head);
    const hd = rb(6.2, 7.2, 5.0, .25, stone); hd.position.set(0, 3.4, 0); head.add(hd);
    const FZ = 2.52;
    // eyes + drips
    for (const sx of [-1, 1]) {
      const e = mesh(new THREE.CircleGeometry(.95, 32), ink, false, false); e.scale.set(1, 1.28, 1); e.position.set(sx * 1.45, 5.15, FZ); head.add(e);
      for (const [dx, len] of (sx < 0 ? [[-.45, 1.1], [.1, 2.2], [.5, .7]] : [[-.4, .8], [.05, 1.7], [.45, 1.3]])) {
        const d = mesh(new THREE.PlaneGeometry(.17, len), ink, false, false); d.position.set(sx * 1.45 + dx, 5.15 - 1.0 - len / 2, FZ + .005); head.add(d);
        const db = mesh(new THREE.CircleGeometry(.13, 12), ink, false, false); db.position.set(sx * 1.45 + dx, 5.15 - 1.0 - len, FZ + .006); head.add(db);
      }
    }
    // mouth: black disc ringed with teeth (scales up when open)
    const mouth = new THREE.Group(); mouth.position.set(0, 1.85, FZ + .01); head.add(mouth);
    const md = mesh(new THREE.CircleGeometry(1.95, 48), ink, false, false); mouth.add(md);
    const rim = mesh(new THREE.RingGeometry(1.95, 2.12, 48), M('#8a8680'), false, false); rim.position.z = -.002; mouth.add(rim);
    const toothM = M('#fbfaf5', { roughness: .4 });
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; const tt = mesh(new THREE.ConeGeometry(.2, .55, 4), toothM, false, false); tt.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, .05); tt.rotation.z = a + Math.PI / 2; tt.scale.z = .35; mouth.add(tt); }
    // stone shards behind head + shoulders
    const shards = [[-2.4, 7.0, -1.2, 6.5, .35, .25], [-.9, 7.2, -1.6, 9.0, .1, .12], [.9, 7.2, -1.5, 7.5, -.12, .1], [2.5, 6.8, -1.2, 5.5, -.4, .2], [0, 6.4, -2.2, 5.0, 0, .55]];
    for (const [x, y, z, h, rz, rx] of shards) { const s = mesh(new THREE.ConeGeometry(.75, h, 4), stone2); s.position.set(x, y + h / 2 - .6, z); s.rotation.set(-rx, .4, rz); head.add(s); }
    for (const sx of [-1, 1]) { const s = mesh(new THREE.ConeGeometry(.55, 4.5, 4), stone2); s.position.set(sx * 2.6, 6.4, -1.6); s.rotation.set(-.5, 0, -sx * .7); up.add(s); }
    // animation
    const A0 = { open: o.open ?? 0, grab: o.grab ?? 0, reach: 0, look: o.look ?? 0, walk: 0 };
    const MAP = { open: ['open', 1], shut: ['open', 0], grab: ['grab', 1], ungrab: ['grab', 0], reach: ['reach', 1], unreach: ['reach', 0], lookdown: ['look', 1], lookup: ['look', 0], walk: ['walk', 1], stop: ['walk', 0] };
    const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const bump = (t, a) => (t >= a.t0 && t <= a.t0 + a.dur ? Math.sin(Math.PI * (t - a.t0) / a.dur) : 0);
    const update = (t, an) => {
      const s = { ...A0 }; let roar = 0, shake = 0, tw = 0;
      for (const a of an || []) {
        if (a.n === 'roar') { roar = Math.max(roar, bump(t, a)); continue; }
        if (a.n === 'shake') { shake = Math.max(shake, bump(t, a)); continue; }
        if (a.n === 'twitch') { tw = Math.max(tw, bump(t, a)); continue; }
        const m = MAP[a.n]; if (!m || t < a.t0) continue; const k = a.dur > 0 ? Math.min(1, (t - a.t0) / a.dur) : 1; s[m[0]] += (m[1] - s[m[0]]) * ease(k);
      }
      const op = Math.max(s.open, roar); mouth.scale.setScalar(1 + .32 * op);
      head.rotation.x = .32 * s.look - .12 * roar + .06 * tw * Math.sin(t * 40); head.rotation.z = .08 * tw;
      const w = s.walk, ph = t * 2 * Math.PI / 1.6;
      legs.forEach(({ hip }, i) => { hip.rotation.x = w * .35 * Math.sin(ph + i * Math.PI); });
      body.position.y = w * .2 * Math.abs(Math.sin(ph));
      arms.forEach(({ sh, el, hand, sx }) => {
        const g = sx > 0 ? s.grab : 0, r = Math.max(s.reach, g);
        sh.rotation.x = -1.25 * r + w * .25 * Math.sin(ph + (sx > 0 ? 0 : Math.PI)); el.rotation.x = -.55 * r; hand.rotation.x = .5 * g;
      });
      const sk = shake + roar * .6 + tw * .5; body.position.x = sk * .15 * Math.sin(t * 55); body.rotation.z = sk * .015 * Math.sin(t * 37);
    };
    update(0, []);
    return { obj: root, update };
  },

  // police jeep (faces +z): white/blue body, flashing light bar, 2 headlight spotlights. anims: off, on
  policecar(o = {}) {
    const c = new THREE.Group(); const body = rb(2.6, 1.3, 5.0, .25, M('#f4f6fa', { roughness: .35 })); body.position.y = 1.15; c.add(body);
    box(2.64, .32, 5.04, M('#1f4fd8'), 0, 1.1, 0, c);
    const cab = rb(2.3, 1.1, 2.6, .2, M('#f4f6fa', { roughness: .35 })); cab.position.set(0, 2.25, -.5); c.add(cab);
    const glass = M('#22324a', { roughness: .1, metalness: .5 }); box(2.0, .8, .06, glass, 0, 2.3, .82, c); for (const s of [-1, 1]) box(.06, .75, 2.0, glass, s * 1.16, 2.3, -.5, c);
    const red = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 0 }), blue = new THREE.MeshStandardMaterial({ color: '#2a6aff', emissive: '#1050ff', emissiveIntensity: 0 });
    box(.9, .3, .5, red, -.5, 2.95, -.5, c); box(.9, .3, .5, blue, .5, 2.95, -.5, c);
    const hlM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6d8', emissiveIntensity: 0 });
    for (const s of [-.85, .85]) { const h = box(.55, .35, .1, hlM, s, 1.25, 2.52, c); h.castShadow = false; }
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.6, 1.6]) { const wh = cyl(.55, .55, .45, M('#1a1a1a'), sx, .55, sz, c, 16); wh.rotation.z = Math.PI / 2; }
    const spots = [-.85, .85].map(s => { const L = new THREE.SpotLight('#fff3d0', 0, 70, .38, .5, 1.3); L.position.set(s, 1.3, 2.6); const tg = new THREE.Object3D(); tg.position.set(s * .3, (o.aimY ?? 8), 30); c.add(tg); L.target = tg; c.add(L); return L; });
    const redL = new THREE.PointLight('#ff2020', 0, 14, 1.6), blueL = new THREE.PointLight('#2050ff', 0, 14, 1.6); redL.position.set(-.5, 3.4, -.5); blueL.position.set(.5, 3.4, -.5); c.add(redL, blueL);
    const on0 = o.lights === false ? 0 : 1;
    return { obj: c, update(t, an) {
      let on = on0; for (const a of an || []) { if (a.n === 'off' && t >= a.t0) on = 0; if (a.n === 'on' && t >= a.t0) on = 1; }
      const fl = Math.sin(t * 14) > 0; const flick = (o.flicker && Math.sin(t * 31) > .6) ? .2 : 1;
      red.emissiveIntensity = on && fl ? 3 : .1; blue.emissiveIntensity = on && !fl ? 3 : .1; redL.intensity = on && fl ? 25 : 0; blueL.intensity = on && !fl ? 25 : 0;
      hlM.emissiveIntensity = on * 3 * flick; spots.forEach(L => (L.intensity = on * (o.beam ?? 60) * flick));
    } };
  },

  // heavy rain streaks around a point (put it near the camera). opts: w, h, d, n
  rain(o = {}) {
    const g = new THREE.Group(); const N = o.n || 1400, W = o.w || 40, H = o.h || 26, D = o.d || 40; const r = rng(4);
    const pos = new Float32Array(N * 6); const seeds = []; for (let i = 0; i < N; i++) seeds.push([(r() - .5) * W, r(), (r() - .5) * D, .8 + r() * .5]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const ls = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: o.opacity ?? .55 })); ls.frustumCulled = false; g.add(ls);
    return { obj: g, update(t) { let k = 0; for (const [x, ph, z, sp] of seeds) { const y = H - ((t * 1.9 * sp + ph) % 1) * H; pos[k++] = x - .25; pos[k++] = y; pos[k++] = z; pos[k++] = x; pos[k++] = y - 1.1; pos[k++] = z; } geo.attributes.position.needsUpdate = true; } };
  },
  walkie() { const g = new THREE.Group(); box(.38, .7, .2, M('#1c1c1e', { roughness: .4 }), 0, 0, 0, g); box(.06, .45, .06, M('#111'), .12, .55, 0, g); const led = box(.08, .08, .02, new THREE.MeshStandardMaterial({ color: '#ff3030', emissive: '#ff2020', emissiveIntensity: 2 }), -.1, .26, .11, g); led.castShadow = false; return { obj: g, hold: { pos: [0, -.1, .45], rot: [-.3, 0, 0] } }; },
  torch(o = {}) {
    const g = new THREE.Group(); const b = cyl(.12, .1, .9, M('#2a2d33', { metalness: .6, roughness: .3 }), 0, 0, 0, g, 12); b.rotation.x = Math.PI / 2; const hd = cyl(.2, .14, .25, M('#3a3d44', { metalness: .6 }), 0, 0, .55, g, 14); hd.rotation.x = Math.PI / 2;
    const lens = mesh(new THREE.CircleGeometry(.18, 16), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4c8', emissiveIntensity: o.off ? 0 : 3 }), false, false); lens.position.z = .68; g.add(lens);
    if (!o.off) { const L = new THREE.SpotLight('#fff4d0', 30, 40, .3, .5, 1.3); L.position.z = .7; const tg = new THREE.Object3D(); tg.position.z = 10; g.add(tg); L.target = tg; g.add(L); }
    return { obj: g, hold: { pos: [0, -.2, .3], rot: [0, 0, 0] } };
  },
  // electric spark burst + flash at a point. anim: burst
  sparks(o = {}) {
    const g = new THREE.Group(); const N = 160, r = rng(7); const pos = new Float32Array(N * 3); const v = []; for (let i = 0; i < N; i++) { const a = r() * 6.28, b = r() * 3.14, s = 4 + r() * 9; v.push([Math.cos(a) * Math.sin(b) * s, Math.cos(b) * s + 2, Math.sin(a) * Math.sin(b) * s]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: '#ffd76a', size: .35, transparent: true, depthWrite: false }); const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; g.add(pts);
    const L = new THREE.PointLight('#ffc050', 0, 40, 1.4); g.add(L); pts.visible = false;
    return { obj: g, update(t, an) { const a = (an || []).find(x => x.n === 'burst' && t >= x.t0); if (!a) { pts.visible = false; L.intensity = 0; return; } const u = t - a.t0, D = a.dur || 1.4; if (u > D) { pts.visible = false; L.intensity = 0; return; } pts.visible = true; pm.opacity = 1 - u / D; L.intensity = 300 * Math.max(0, 1 - u / .35); let k = 0; for (const [x, y, z] of v) { pos[k++] = x * u; pos[k++] = y * u - 9 * u * u; pos[k++] = z * u; } geo.attributes.position.needsUpdate = true; } };
  },
});
