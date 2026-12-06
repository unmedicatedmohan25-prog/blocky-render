// Ep 36 "टेलीपोर्ट" props. Look ref: craftee "Teleportation Curse 🌀" (DfBjhGcsAJ9): the boy pops in next to his crush
// (classroom desk, family dinner table in pajamas with a toothbrush, nose-to-nose in the hallway, middle of a sleepover
// on a pink rug with sleeping bags).
//
// teleswirl : purple/cyan spiral portal flash on the ground at `at` (an actor's spot). anims: go (flash, dur ~.7 s).
//             o.scale (1 = fits one adult, ~6 tall)
// toothbrush: toothbrush sticking out of a cast member's mouth + a bit of white foam (follow: cast name). anims: off
// sleepbag  : one sleeping bag / gadda on the floor at `at` (o.color, o.pillow colour), long axis along z (use yaw)
// dinnerset : thali plates, kheer bowls, roti stack, a jug on a table top (at = table centre at top height).
//             o.w / o.d table size to spread over. A steel spoon over the plate on the +x side that anim `drop` falls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));

Object.assign(PROPS, {
  teleswirl(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const mats = [], rings = [];
    const cols = ['#b24dff', '#5fd2ff', '#e9a8ff', '#7a5cff'];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
      const r = mesh(new THREE.TorusGeometry(1.6 - i * .25, .09, 6, 48, Math.PI * 1.6), m, false, false);
      r.rotation.x = -Math.PI / 2; r.position.y = .4 + i * 1.4; inner.add(r); rings.push(r); mats.push(m);
    }
    const colM = new THREE.MeshBasicMaterial({ color: '#c99bff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const col = mesh(new THREE.CylinderGeometry(1.3, 1.7, 6.2, 24, 1, true), colM, false, false); col.position.y = 3.1; inner.add(col); mats.push(colM);
    const parts = [];
    for (let i = 0; i < 28; i++) {
      const m = new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffffff' : '#9fe8ff', transparent: true, opacity: 0, depthWrite: false });
      const p = mesh(new THREE.OctahedronGeometry(.14), m, false, false); inner.add(p); parts.push([p, m, i * 2.399, .5 + (i % 7) * .8, 1.2 + (i % 3) * .35]);
    }
    const L = new THREE.PointLight('#b47cff', 0, 16, 1.4); L.position.y = 3; inner.add(L);
    g.visible = false;
    return { obj: g, update(t, an = []) {
      let u = -1; for (const a of an) if (a.n === 'go' && t >= a.t0) u = (t - a.t0) / (a.dur || .7);
      if (u < 0 || u > 1) { g.visible = false; L.intensity = 0; return; }
      g.visible = true; const f = u < .25 ? u / .25 : 1 - (u - .25) / .75;
      rings.forEach((r, i) => { r.rotation.z = t * 9 * (i % 2 ? -1 : 1); r.scale.setScalar(.6 + u * .7); });
      mats.forEach((m, i) => m.opacity = f * (i === 4 ? .35 : .95));
      for (const [p, m, a, y, R] of parts) { const aa = a + t * 7; const rr = R * (1 + u * .8); p.position.set(Math.cos(aa) * rr, y + u * 1.5, Math.sin(aa) * rr); m.opacity = f; }
      L.intensity = 25 * f;
    } };
  },

  toothbrush(o = {}) {
    const g = new THREE.Group(); const rig = new THREE.Group(); rig.name = 'toothbrush';
    const handle = M(o.color || '#2fb5ff', { roughness: .4 });
    const br = box(.11, .09, 1.0, handle, .18, .32, 1.05, rig); br.rotation.y = .25;
    box(.12, .14, .22, M('#ffffff', { roughness: .6 }), .06, .38, .62, rig);
    for (const [x, y, s] of [[-.12, .3, .1], [.1, .24, .08], [.22, .36, .07], [-.02, .22, .06]]) {
      const f = mesh(new THREE.SphereGeometry(s, 8, 6), M('#ffffff', { roughness: .9 })); f.position.set(x, y, .66); rig.add(f);
    }
    let host = null;
    return { obj: g, update(t, an, sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      if (host !== A.c.neck) { const old = A.c.neck.getObjectByName('toothbrush'); if (old && old !== rig) old.parent.remove(old); A.c.neck.add(rig); host = A.c.neck; }
      let off = false; for (const a of an || []) if (a.n === 'off' && t >= a.t0) off = true;
      rig.visible = !off && A.c.root.visible;
    } };
  },

  sleepbag(o = {}) {
    const g = new THREE.Group();
    const c = o.color || '#ff7ab8';
    const bag = rb(2.2, .55, 5.0, .25, M(c, { roughness: .8 })); bag.position.y = .28; g.add(bag);
    const flap = rb(2.25, .12, 3.0, .06, M(o.flap || '#ffffff', { roughness: .85 })); flap.position.set(0, .58, .9); g.add(flap);
    box(.06, .05, 4.6, M('#d9d9e0', { metalness: .5 }), 1.08, .5, 0, g);
    const pil = rb(1.7, .35, 1.0, .15, M(o.pillow || '#fff3fa', { roughness: .9 })); pil.position.set(0, .72, -1.9); g.add(pil);
    return { obj: g };
  },

  dinnerset(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 4.6, D = o.d ?? 2.6;
    const steel = M('#d4d8de', { metalness: .85, roughness: .25 });
    const plates = [[-W * .3, D * .28], [W * .3, D * .28], [-W * .3, -D * .28], [W * .3, -D * .28]];
    for (const [x, z] of plates) {
      cyl(.62, .55, .08, steel, x, .05, z, g, 24);
      const rice = mesh(new THREE.SphereGeometry(.28, 10, 6, 0, 6.3, 0, 1.4), M('#fbf7ea', { roughness: .9 })); rice.position.set(x - .15, .08, z); g.add(rice);
      cyl(.14, .12, .1, M('#e0a23a'), x + .25, .12, z + .1, g, 12);
    }
    for (const [x, z] of [[0, D * .15], [0, -D * .2]]) {
      cyl(.42, .3, .32, steel, x, .17, z, g, 18);
      cyl(.38, .38, .03, M('#fff1d6', { roughness: .7 }), x, .32, z, g, 18);
      for (let i = 0; i < 5; i++) box(.06, .04, .06, M('#5a8a3a'), x + Math.cos(i) * .2, .35, z + Math.sin(i) * .2, g);
    }
    for (let i = 0; i < 4; i++) cyl(.45, .45, .04, M(i % 2 ? '#e4b26a' : '#d9a057', { roughness: .9 }), -W * .05, .04 + i * .04, D * .05 + .6, g, 18);
    cyl(.22, .26, .7, steel, W * .44, .35, 0, g, 16);
    const sp = new THREE.Group(); g.add(sp); const [px, pz] = plates[o.spoonPlate ?? 1]; sp.position.set(px, .7, pz + .35);
    box(.08, .04, .7, steel, 0, 0, 0, sp); const bowl = mesh(new THREE.SphereGeometry(.13, 10, 6), steel); bowl.scale.y = .4; bowl.position.z = .38; sp.add(bowl);
    sp.rotation.x = -.6;
    return { obj: g, update(t, an = []) {
      let u = 0; for (const a of an) if (a.n === 'drop' && t >= a.t0) u = clamp01((t - a.t0) / (a.dur || .45));
      sp.position.y = .7 - .62 * u * u; sp.rotation.x = -.6 + u * .6; sp.rotation.z = u * 1.2;
    } };
  },
});
