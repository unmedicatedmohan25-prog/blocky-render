// Ep 17 "Doom / ek second Keshav" props (from the user's reference video):
//   doom      : tall hooded green cloak (pointed hood), silver mask with glowing green eye slits, silver armoured
//               gauntlets, green aura light + ground glow. ~8.4 tall (characters ~5). Faces +z (use yaw).
//               anims: walk {dur} (bob + sway + arm swing, use with prop `move`), reach {arm:'R'|'L'} (arm forward),
//               raise (both arms up), point (R arm forward + up), glow {amt} (eyes/aura pulse), appear (rise out of a
//               green smoke ring), headtilt {dir}
//   chaipour  : kettle tilted over a glass with a stream of chai + droplets (freezes with the shot freeze)
//   milkglass : glass of milk; anim curdle (milk turns lumpy, chunks pop, colour goes sour)
//   signal    : traffic light pole; o.state 'green'|'red'; anim red / green (switch at t0)
//   wifisign  : floating wifi symbol (bars o.bars=4); anim drop {to:1} bars fall away one by one
//   ripple    : time-stop shockwave: expanding glowing ring on the ground + dome; anim go {dur, r}
//   bird      : small blocky bird flying (flap); position via prop `move`; freezes with the shot freeze
//   clockface : wall/tower clock; hands spin (o.speed); anim stop (hands stop)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const win = (t, a) => t >= a.t0 && t <= a.t0 + (a.dur || .6);
const glowM = (c, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });

Object.assign(PROPS, {
  doom(o = {}) {
    const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
    const cloakC = o.cloak || '#1f7a45', darkC = o.dark || '#124a2b';
    const cloak = M(cloakC, { roughness: .55 }), dark = M(darkC, { roughness: .7 });
    const steel = M('#c9ced6', { metalness: .75, roughness: .28 }), steelD = M('#8a9099', { metalness: .7, roughness: .35 });
    // robe: 4-sided pyramid frustum (blocky like the reference), hem flare
    const robe = mesh(new THREE.CylinderGeometry(1.25, 2.35, 5.2, 4, 1), cloak); robe.rotation.y = Math.PI / 4; robe.position.y = 2.6; body.add(robe);
    const hem = mesh(new THREE.CylinderGeometry(2.38, 2.5, .35, 4, 1), dark); hem.rotation.y = Math.PI / 4; hem.position.y = .18; body.add(hem);
    // front robe split (darker inner strip) + belt
    box(.55, 4.6, .1, dark, 0, 2.5, 1.33, body).rotation.x = -.2;
    box(2.15, .28, 2.15, steelD, 0, 3.55, 0, body).rotation.y = 0;
    sph(.22, glowM('#6dff9e', 2.2), 0, 3.55, 1.1, body, 10);
    // shoulders / cape
    const cape = mesh(new THREE.CylinderGeometry(1.0, 1.55, 1.1, 4, 1), cloak); cape.rotation.y = Math.PI / 4; cape.position.y = 5.45; body.add(cape);
    // hood: pointed pyramid with a dark opening
    const hoodG = new THREE.Group(); hoodG.position.y = 6.0; body.add(hoodG);
    const hood = mesh(new THREE.ConeGeometry(1.25, 2.9, 4, 1), cloak); hood.rotation.y = Math.PI / 4; hood.position.y = 1.15; hoodG.add(hood);
    const hole = box(1.15, 1.25, .2, M('#050807', { roughness: 1 }), 0, .7, .64, hoodG);
    // silver mask (Doom face plate) inside the hood opening
    const mask = rb(.95, 1.1, .25, .12, steel); mask.position.set(0, .66, .76); hoodG.add(mask);
    box(.95, .12, .26, steelD, 0, 1.0, .77, hoodG);
    const eyes = []; for (const s of [-1, 1]) { const e = box(.28, .09, .05, glowM('#7dffb0', 2.6), s * .22, .78, .9, hoodG); eyes.push(e); }
    box(.08, .32, .05, M('#3a3f46'), 0, .5, .9, hoodG); for (const s of [-1, 1]) box(.06, .26, .05, M('#3a3f46'), s * .25, .34, .9, hoodG);
    // arms: steel gauntlets coming out of wide green sleeves
    const arms = {};
    for (const [k, s] of [['R', -1], ['L', 1]]) {
      const sh = new THREE.Group(); sh.position.set(s * 1.45, 5.35, .1); body.add(sh);
      const sleeve = mesh(new THREE.CylinderGeometry(.42, .62, 1.6, 4, 1), cloak); sleeve.rotation.y = Math.PI / 4; sleeve.position.y = -.8; sh.add(sleeve);
      const fore = rb(.55, 1.5, .55, .1, steel); fore.position.y = -2.1; sh.add(fore);
      for (let i = 0; i < 3; i++) box(.6, .08, .6, steelD, 0, -1.6 - i * .4, 0, sh);
      const hand = rb(.62, .55, .5, .12, steelD); hand.position.y = -3.0; sh.add(hand);
      sh.rotation.z = s * -.12; arms[k] = sh;
    }
    // aura: green point light + ground glow disc + faint smoke ring for 'appear'
    const L = new THREE.PointLight('#5dff95', o.light ?? 7, 12, 1.8); L.position.set(0, 1.2, 3.2); g.add(L);
    const discM = new THREE.MeshBasicMaterial({ color: '#4dff88', transparent: true, opacity: .32, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 32), discM); disc.rotation.x = -Math.PI / 2; disc.position.y = .04; g.add(disc);
    const ringM = new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, .35, 8, 40), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = .3; g.add(ring);
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, update(t, an = []) {
      body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); hoodG.rotation.set(0, 0, 0);
      const base = { R: [0, 0, .12], L: [0, 0, -.12] };
      for (const k of ['R', 'L']) arms[k].rotation.set(...base[k]);
      // idle: slow breathing + hood sway, eyes flicker gently
      body.position.y = .05 * Math.sin(t * 1.6); hoodG.rotation.z = .03 * Math.sin(t * .9);
      let eyeI = 2.6 + .4 * Math.sin(t * 5.3), aura = 1, vis = 1;
      ringM.opacity = 0;
      for (const a of an) {
        const p = a.p || {}, D = a.dur || .6, u = clamp01((t - a.t0) / D);
        if (a.n === 'walk' && win(t, a)) { const ph = (t - a.t0) * 5.2; body.position.y += .14 * Math.abs(Math.sin(ph)); body.rotation.z = .045 * Math.sin(ph); body.rotation.y = .04 * Math.sin(ph); arms.R.rotation.x = .28 * Math.sin(ph); arms.L.rotation.x = -.28 * Math.sin(ph); }
        if (a.n === 'reach' && t >= a.t0) { const k = p.hold === false && u >= 1 ? 1 - clamp01((t - a.t0 - D) / .4) : io(u); arms[p.arm || 'R'].rotation.x = -1.45 * k; }
        if (a.n === 'point' && t >= a.t0) { const k = io(u); arms.R.rotation.x = -1.9 * k; arms.R.rotation.z = .12 - .25 * k; }
        if (a.n === 'raise' && t >= a.t0) { const k = io(u); arms.R.rotation.z = .12 + 2.3 * k; arms.L.rotation.z = -.12 - 2.3 * k; arms.R.rotation.x = arms.L.rotation.x = -.3 * k; hoodG.rotation.x = -.18 * k; }
        if (a.n === 'glow' && t >= a.t0) { const k = u < 1 ? Math.sin(Math.PI * u) : (p.stay ? 1 : 0); eyeI += (p.amt ?? 3) * k; aura += .6 * k; }
        if (a.n === 'headtilt' && t >= a.t0) { hoodG.rotation.z += (p.dir ?? 1) * .22 * io(u); hoodG.rotation.x += .12 * io(u); }
        if (a.n === 'appear') { if (t < a.t0) vis = 0; else if (u < 1) { vis = io(u); ringM.opacity = .8 * (1 - u); ring.scale.setScalar(1 + u * .6); } }
        if (a.n === 'hide' && t >= a.t0) vis = 0;
      }
      for (const e of eyes) e.material.emissiveIntensity = eyeI;
      L.intensity = (o.light ?? 7) * aura * vis; discM.opacity = .16 * aura * vis;
      body.scale.set(1, Math.max(.001, vis), 1); body.visible = vis > .01;
    } };
  },

  chaipour(o = {}) {
    const g = new THREE.Group();
    const steel = M('#c8ccd2', { metalness: .7, roughness: .3 });
    const kettle = new THREE.Group(); kettle.position.set(-.9, 2.3, 0); kettle.rotation.z = -.75; g.add(kettle);
    cyl(.55, .65, .9, steel, 0, 0, 0, kettle, 14); cyl(.12, .12, .12, M('#222'), 0, .52, 0, kettle, 8);
    const sp = cyl(.08, .14, .8, steel, .7, .15, 0, kettle, 8); sp.rotation.z = -1.0;
    const h = mesh(new THREE.TorusGeometry(.35, .07, 6, 16, Math.PI), M('#2a2a2a')); h.position.set(-.55, .15, 0); h.rotation.z = Math.PI / 2; kettle.add(h);
    // glass (cutting chai glass)
    const gl = new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: .45, roughness: .05 });
    cyl(.32, .25, .75, gl, .45, .38, 0, g, 14);
    cyl(.29, .24, .5, M('#c98a3c', { roughness: .4 }), .45, .3, 0, g, 14);
    // stream: from spout tip down into the glass, slightly curved (tube) + frozen droplets
    const chai = M('#c27a2e', { roughness: .25, metalness: .1, emissive: '#3a1c05', emissiveIntensity: .25 });
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.12, 2.55, 0), new THREE.Vector3(.4, 2.2, 0), new THREE.Vector3(.45, .7, 0));
    const stream = mesh(new THREE.TubeGeometry(curve, 16, .065, 6), chai); g.add(stream);
    const drops = []; for (let i = 0; i < 7; i++) { const d = sph(.06 + .03 * (i % 3), chai, 0, 0, 0, g, 6); drops.push([d, i]); }
    // little splash crown on the glass
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; sph(.05, chai, .45 + Math.cos(a) * .2, .78 + .08 * (i % 2), Math.sin(a) * .2, g, 6); }
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, update(t) { for (const [d, i] of drops) { const u = ((t * 1.4 + i / 7) % 1); d.position.set(.38 + .12 * Math.sin(i * 2.1) + u * .05, 2.2 - u * 1.4, .1 * Math.cos(i * 1.7)); } } };
  },

  milkglass(o = {}) {
    const g = new THREE.Group();
    const gl = new THREE.MeshStandardMaterial({ color: '#e8f4ff', transparent: true, opacity: .4, roughness: .05 });
    cyl(.38, .32, 1.0, gl, 0, .5, 0, g, 16);
    const milkM = new THREE.MeshStandardMaterial({ color: '#fbfbf6', roughness: .5 }); const milk = cyl(.34, .3, .8, milkM, 0, .42, 0, g, 16);
    const chunks = []; for (let i = 0; i < 9; i++) { const c = rb(.16, .14, .16, .05, M('#e9e2a8', { roughness: .8 })); c.position.set(Math.cos(i * 2.4) * .2, .86, Math.sin(i * 2.4) * .2); c.visible = false; g.add(c); chunks.push(c); }
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, hold: { pos: [0, -.3, .35], rot: [0, 0, 0] }, update(t, an = []) {
      milkM.color.set('#fbfbf6'); for (const c of chunks) c.visible = false; g.rotation.z = 0;
      for (const a of an) if (a.n === 'curdle' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || .8));
        milkM.color.set('#fbfbf6').lerp(new THREE.Color('#d8d28a'), u);
        chunks.forEach((c, i) => { const k = clamp01(u * 1.6 - i * .06); c.visible = k > 0; c.position.y = .86 + .5 * Math.sin(Math.PI * Math.min(1, k)) * (i % 3 === 0 ? 1 : .4); c.scale.setScalar(Math.max(.01, k)); });
        if (u < 1) g.rotation.z = .08 * Math.sin((t - a.t0) * 40) * (1 - u); }
    } };
  },

  signal(o = {}) {
    const g = new THREE.Group(); const pole = M('#2b2f36', { metalness: .4, roughness: .5 });
    cyl(.14, .16, 6.0, pole, 0, 3.0, 0, g, 8);
    const head = rb(.9, 2.5, .7, .14, M('#1c1f24')); head.position.set(0, 6.6, 0); g.add(head);
    const cols = { red: '#ff1f2e', yellow: '#ffc21f', green: '#22ff6a' }; const L = {};
    ['red', 'yellow', 'green'].forEach((c, i) => { const m = new THREE.MeshStandardMaterial({ color: '#333', emissive: cols[c], emissiveIntensity: 0 }); const b = mesh(new THREE.CircleGeometry(.28, 18), m); b.position.set(0, 7.4 - i * .8, .36); g.add(b); box(.7, .08, .35, M('#1c1f24'), 0, 7.72 - i * .8, .5, g); L[c] = m; });
    const PL = new THREE.PointLight('#ffffff', 6, 6, 2); PL.position.set(0, 6.6, 1.2); g.add(PL);
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, update(t, an = []) {
      let st = o.state || 'green'; for (const a of an) if ((a.n === 'red' || a.n === 'green' || a.n === 'yellow') && t >= a.t0) st = a.n;
      for (const c in L) { L[c].emissiveIntensity = c === st ? 3.2 : 0; L[c].color.set(c === st ? cols[c] : '#333'); }
      PL.color.set(cols[st]);
    } };
  },

  wifisign(o = {}) {
    const g = new THREE.Group(); const N = o.bars ?? 4; const bars = [];
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.1, side: THREE.DoubleSide });
    const dot = mesh(new THREE.CircleGeometry(.28, 18), mat('#ffffff')); g.add(dot);
    for (let i = 1; i < N; i++) { const r = .35 + i * .55; const m = mesh(new THREE.RingGeometry(r, r + .32, 32, 1, Math.PI / 4, Math.PI / 2), mat('#ffffff')); g.add(m); bars.push(m); }
    const back = mesh(new THREE.CircleGeometry(2.3, 32), new THREE.MeshStandardMaterial({ color: '#1f6fff', emissive: '#1f6fff', emissiveIntensity: .5, transparent: true, opacity: .85 })); back.position.set(0, .9, -.05); g.add(back);
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, update(t, an = []) {
      g.position.y += .1 * Math.sin(t * 2.4); g.rotation.y = .15 * Math.sin(t * 1.1);
      let keep = bars.length; let red = 0;
      for (const a of an) if (a.n === 'drop' && t >= a.t0) { const u = clamp01((t - a.t0) / (a.dur || 1.0)); const to = (a.p.to ?? 1) - 1; keep = Math.round(bars.length - (bars.length - to) * u); red = u; }
      bars.forEach((b, i) => { b.visible = i < keep; });
      back.material.color.set('#1f6fff').lerp(new THREE.Color('#ff2a3a'), red); back.material.emissive.copy(back.material.color);
    } };
  },

  ripple(o = {}) {
    const g = new THREE.Group(); const c = o.color || '#bfe9ff';
    const rM = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64), rM); ring.rotation.x = -Math.PI / 2; ring.position.y = .08; g.add(ring);
    const dM = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dM); g.add(dome);
    return { obj: g, update(t, an = []) {
      rM.opacity = 0; dM.opacity = 0; ring.scale.setScalar(.01); dome.scale.setScalar(.01);
      for (const a of an) if (a.n === 'go' && t >= a.t0) { const D = a.dur || 1.0, u = clamp01((t - a.t0) / D); if (u >= 1) continue; const R = (a.p.r ?? 30) * (1 - Math.pow(1 - u, 2.2)); ring.scale.setScalar(R); dome.scale.set(R, R * .55, R); rM.opacity = .85 * (1 - u); dM.opacity = .22 * (1 - u); }
    } };
  },

  bird(o = {}) {
    const g = new THREE.Group(); const c = M(o.color || '#3a7bd5', { roughness: .6 }), w = M(o.wing || '#2a5aa8'), beak = M('#ffb21f');
    const b = rb(.55, .5, .9, .18, c); b.position.y = 0; g.add(b); const hd = rb(.42, .4, .42, .14, c); hd.position.set(0, .25, .5); g.add(hd);
    box(.14, .1, .25, beak, 0, .22, .8, g); for (const s of [-1, 1]) box(.06, .08, .04, M('#111'), s * .2, .3, .66, g);
    box(.4, .08, .4, w, 0, .05, -.6, g).rotation.x = .3;
    const wings = []; for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(s * .26, .15, 0); g.add(wg); const m = rb(1.1, .08, .55, .03, w); m.position.x = s * .55; wg.add(m); wings.push([wg, s]); }
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, update(t) { for (const [wg, s] of wings) wg.rotation.z = s * .9 * Math.sin(t * 18); g.position.y += .12 * Math.sin(t * 18); } };
  },

  clockface(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 1.6;
    cyl(R + .18, R + .18, .3, M(o.rim || '#2b2f36', { metalness: .4 }), 0, 0, 0, g, 40).rotation.x = Math.PI / 2;
    const face = textPlane(R * 2, R * 2, (cx, w, h) => { cx.fillStyle = '#fbfbf4'; cx.beginPath(); cx.arc(w / 2, h / 2, w / 2, 0, 7); cx.fill(); cx.fillStyle = '#111'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; cx.save(); cx.translate(w / 2 + Math.sin(a) * w * .4, h / 2 - Math.cos(a) * h * .4); cx.rotate(a); cx.fillRect(-w * .012, -h * .04, w * .024, i % 3 ? h * .05 : h * .09); cx.restore(); } }, { px: 256 });
    face.position.z = .17; g.add(face);
    const hand = (len, wd, col, z) => { const p = new THREE.Group(); p.position.z = z; g.add(p); const m = box(wd, len, .04, M(col), 0, len / 2 - .12, 0, p); void m; return p; };
    const hr = hand(R * .5, .14, '#111', .2), mn = hand(R * .78, .09, '#111', .22), sc = hand(R * .85, .04, '#e8202a', .24);
    sph(.1, M('#111'), 0, 0, .26, g, 8);
    const S = o.scale ?? 1; g.scale.setScalar(S);
    return { obj: g, update(t, an = []) {
      let tt = t; for (const a of an) if (a.n === 'stop' && t >= a.t0) tt = a.t0;
      const sp = o.speed ?? 1; sc.rotation.z = -tt * sp * 6.283 / 1.0 * .25; mn.rotation.z = -tt * sp * .2 - 1; hr.rotation.z = -tt * sp * .02 - 2.2;
    } };
  },
});
