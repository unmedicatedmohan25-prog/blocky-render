// Ep 19 "mera" props (from the user's reference "MINE." video):
// chestheart : pale-pink heart decal on a character's chest (follow: cast name, rides the torso every frame).
//              opts broken (start cracked), size (1), color ('#f2a7b8').
//              anims: break (crack splits the two halves apart a bit), heal (halves close, crack fades), pulse (beat),
//                     fly {to: castName, dur} (heart leaves `follow`'s chest and arcs onto `to`'s chest, then stays there),
//                     hide, show
// hospbed    : hospital bed (white frame, flat pillow, blue blanket over the legs at blanketY 3.2, side rail). Mattress top y 2.3.
//              Lying actor: at [bedX, 0, bedZ + 1.7], base lie, bed 2.3 -> head on the pillow at bedZ - 2.7.
//              Put it at the hospital ward `bed` spot; a lying actor there uses bed 2.35. opts blanket colour.
// ivpole     : IV drip stand with a bag + tube.
// shield     : translucent bubble around a character (Golu "नहीं" = untouchable). follow: cast. anims: ping (flash ring), hide/show
// speedlines : white streaks behind a running character. follow: cast. opts len, n
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), m);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

function heartTex(color, half) {      // half: 0 whole, -1 left half, 1 right half (zig-zag crack edge)
  return canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.save();
    if (half) { c.beginPath(); const zz = [[.5, .2], [.44, .36], [.56, .5], [.45, .64], [.53, .78], [.5, .95]];
      if (half < 0) { c.moveTo(0, 0); zz.forEach(([x, y]) => c.lineTo(x * w, y * h)); c.lineTo(0, h); }
      else { c.moveTo(w, 0); zz.forEach(([x, y]) => c.lineTo(x * w, y * h)); c.lineTo(w, h); }
      c.closePath(); c.clip(); }
    const path = () => { c.beginPath(); c.moveTo(w * .5, h * .9); c.bezierCurveTo(w * .1, h * .62, w * .02, h * .34, w * .22, h * .18); c.bezierCurveTo(w * .36, h * .07, w * .48, h * .16, w * .5, h * .28);
      c.bezierCurveTo(w * .52, h * .16, w * .64, h * .07, w * .78, h * .18); c.bezierCurveTo(w * .98, h * .34, w * .9, h * .62, w * .5, h * .9); c.closePath(); };
    path(); c.fillStyle = color; c.fill(); c.lineWidth = 9; c.strokeStyle = 'rgba(90,40,55,.85)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(w * .3, h * .3, w * .06, h * .09, -.5, 0, 7); c.fill();
    c.restore();
    if (half) { c.strokeStyle = 'rgba(90,40,55,.9)'; c.lineWidth = 7; c.beginPath(); [[.5, .2], [.44, .36], [.56, .5], [.45, .64], [.53, .78], [.5, .9]].forEach(([x, y], i) => i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)); c.stroke(); }
  });
}
function chestPoint(A, out, q) {   // front of the torso (torso centre y 1 in `upper`, front face z .5)
  A.c.upper.updateMatrixWorld(true); out.set(0, 1.05, .56); A.c.upper.localToWorld(out); if (q) A.c.upper.getWorldQuaternion(q); return out;
}

Object.assign(PROPS, {
  chestheart(o = {}) {
    const g = new THREE.Group(); const S = o.size ?? 1, col = o.color || '#f2a7b8';
    const mk = (half) => { const m = new THREE.MeshStandardMaterial({ map: heartTex(col, half), transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.05 * S, 1.05 * S), m); p.renderOrder = 3; g.add(p); return p; };
    const whole = mk(0), L = mk(-1), R = mk(1);
    return { obj: g, update(t, an = [], sh) {
      let crack = o.broken ? 1 : 0, beat = 0, fly = 0, flyTo = null, vis = !o.hidden;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .6));
        if (a.n === 'break') crack = Math.max(crack, io(u));
        if (a.n === 'heal') crack = Math.min(crack, 1 - io(u));
        if (a.n === 'pulse' && u < 1) beat = Math.abs(Math.sin(u * Math.PI * 3));
        if (a.n === 'fly') { fly = io(u); flyTo = a.p.to; }
        if (a.n === 'hide') vis = false; if (a.n === 'show') vis = true; }
      g.visible = vis;
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) chestPoint(A, _v, _q);
      if (flyTo && sh?.actors?.[flyTo]) { const B = sh.actors[flyTo]; chestPoint(B, _w, _q2);
        if (!A) { _v.copy(_w); _q.copy(_q2); }
        const arc = Math.sin(Math.PI * fly) * 1.6; _v.lerp(_w, fly); _v.y += arc; _q.slerp(_q2, fly); }
      if (A || flyTo) { g.position.copy(_v); g.quaternion.copy(_q); }
      const sc = 1 + .18 * beat + .35 * Math.sin(Math.PI * fly); g.scale.setScalar(sc);
      whole.visible = crack < .02; L.visible = R.visible = crack >= .02;
      L.position.x = -.09 * crack * S; R.position.x = .09 * crack * S; L.rotation.z = .12 * crack; R.rotation.z = -.12 * crack;
    } };
  },

  hospbed(o = {}) {
    const g = new THREE.Group(); const fr = M('#f4f6fa', { roughness: .4 }), mt = M('#c9d3dc', { metalness: .6, roughness: .3 });
    box(3.6, .35, 7.0, fr, 0, 1.6, 0, g);
    const mat = rb(3.4, .5, 6.6, .12, M('#dfe8f0', { roughness: .8 })); mat.position.set(0, 2.05, 0); g.add(mat);   // top 2.3
    const pil = rb(2.2, .35, 1.1, .15, M('#ffffff')); pil.position.set(0, 2.42, -2.7); g.add(pil);   // flat: a lying actor's head rests here
    if (o.blanket !== false) { const bl = rb(3.5, .25, 3.4, .1, M(o.blanket || '#7fa8d8', { roughness: .9 })); bl.position.set(0, o.blanketY ?? 3.2, 1.6); g.add(bl); }
    box(.3, 2.6, .3, fr, -1.65, 1.3, -3.4, g); box(.3, 2.6, .3, fr, 1.65, 1.3, -3.4, g); box(3.6, 1.6, .25, fr, 0, 3.0, -3.45, g);
    box(3.6, .9, .2, fr, 0, 2.3, 3.4, g);
    for (const sx of [-1.65, 1.65]) for (const sz of [-3.2, 3.2]) { cyl(.1, .1, 1.4, mt, sx, .75, sz, g, 8); const w = cyl(.22, .22, .16, M('#333'), sx, .22, sz, g, 12); w.rotation.z = Math.PI / 2; }
    if (o.rail !== false) { box(.12, .12, 3.4, mt, 1.82, 2.9, -.6, g); for (const z of [-2.2, -.6, 1.0]) box(.08, .7, .08, mt, 1.82, 2.55, z, g); }
    return { obj: g };
  },

  ivpole(o = {}) {
    const g = new THREE.Group(); const mt = M('#c9d3dc', { metalness: .7, roughness: .3 });
    cyl(.06, .06, 6.4, mt, 0, 3.2, 0, g, 8); for (let i = 0; i < 4; i++) { const l = box(.9, .06, .1, mt, 0, .1, 0, g); l.rotation.y = i * Math.PI / 2; l.position.set(Math.cos(i * Math.PI / 2) * .4, .1, Math.sin(i * Math.PI / 2) * .4); l.rotation.y = -i * Math.PI / 2; }
    box(.9, .06, .06, mt, 0, 6.3, 0, g);
    const bag = rb(.6, .9, .2, .1, new THREE.MeshStandardMaterial({ color: '#e8f6ff', transparent: true, opacity: .75, roughness: .2 })); bag.position.set(.35, 5.7, 0); g.add(bag);
    cyl(.025, .025, 2.4, M('#ffffff', { transparent: true, opacity: .8 }), .35, 4.0, 0, g, 6);
    return { obj: g };
  },

  shield(o = {}) {
    const g = new THREE.Group(); const R = o.r ?? 3.0;
    const m = new THREE.MeshStandardMaterial({ color: o.color || '#8fd8ff', emissive: o.color || '#8fd8ff', emissiveIntensity: .35, transparent: true, opacity: .22, roughness: .1, depthWrite: false, side: THREE.DoubleSide });
    const s = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), m); s.position.y = R * .95; g.add(s);
    const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.0, .07, 8, 48), ringM); ring.position.y = R * .95; g.add(ring);
    return { obj: g, update(t, an = [], sh) {
      let ping = 0, vis = !o.hidden;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .6)); if (a.n === 'ping' && u < 1) ping = Math.sin(Math.PI * u); if (a.n === 'hide') vis = false; if (a.n === 'show') vis = true; }
      g.visible = vis; m.opacity = .2 + .25 * ping; m.emissiveIntensity = .35 + 1.2 * ping; ringM.opacity = ping; ring.scale.setScalar(1 + .25 * ping); ring.rotation.y = t * .8;
      s.scale.setScalar(1 + .03 * Math.sin(t * 3));
      const A = o.follow && sh?.actors?.[o.follow]; if (A) { A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); g.position.set(_v.x, _v.y, _v.z); }
    } };
  },

  speedlines(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 7, len = o.len ?? 4; const lines = [];
    for (let i = 0; i < n; i++) { const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false }); const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, len * (.6 + .4 * ((i * 37) % 10) / 10)), m); l.position.set(((i * 53) % 10) / 10 * 2.4 - 1.2, .8 + ((i * 29) % 10) / 10 * 4.2, 0); g.add(l); lines.push(l); }
    return { obj: g, update(t, an = [], sh) {
      let vis = !o.hidden; for (const a of an) { if (t < a.t0) continue; if (a.n === 'hide') vis = false; if (a.n === 'show') vis = true; }
      g.visible = vis;
      const A = o.follow && sh?.actors?.[o.follow];
      if (A) { A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q); g.position.copy(_v); g.quaternion.copy(_q); }
      lines.forEach((l, i) => { const k = (t * 3 + i * .37) % 1; l.position.z = -1.2 - k * 2.5 - l.geometry.parameters.depth / 2; l.material.opacity = .85 * (1 - k); });
    } };
  },
});
