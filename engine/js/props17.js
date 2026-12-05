// Ep 24 "शादी की लाइन" props (look ref: craftee "I'm Second In Line": a free-standing door in the open with a queue in front)
// shaadidoor : free-standing big door in a gold frame, marigold toran + garlands down the sides, kalash on both sides, sign on top.
//              faces +z (yaw to turn). opts kind 'shaadi' (red door, sign "शादी") | 'baby' (sky-blue door, sign "बच्चे", balloons),
//              sign (override text). anims: open (both leaves swing in, warm light pours out, over dur)
// cobweb     : white cobwebs on a cast member (follow: cast name): one between head and shoulder, one under an arm. opts scale
// stroller   : baby pram (hood, basket, 4 wheels, handle). opts color
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, canvasTex, textPlane, fitText } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const glow = (c, i = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
const GOLD = () => M('#e8b830', { metalness: .6, roughness: .3 });
const _v = new THREE.Vector3();

function garland(parent, pts, n, r = .16) {   // marigold beads along a polyline
  const cols = [M('#ff9a1c', { roughness: .8 }), M('#ffd21f', { roughness: .8 })];
  const P = pts.map(p => new THREE.Vector3(...p)); const L = []; let tot = 0;
  for (let i = 1; i < P.length; i++) { const d = P[i].distanceTo(P[i - 1]); L.push(d); tot += d; }
  for (let k = 0; k <= n; k++) { let s = tot * k / n, i = 0; while (i < L.length - 1 && s > L[i]) { s -= L[i]; i++; } const p = P[i].clone().lerp(P[i + 1], Math.min(1, s / L[i])); sph(r, cols[k % 2], p.x, p.y, p.z, parent, 8); }
}

Object.assign(PROPS, {
  shaadidoor(o = {}) {
    const g = new THREE.Group(); const baby = o.kind === 'baby';
    const W = 4.4, H = 7.2, leafC = baby ? '#6ec3ff' : '#c4142a';
    // frame
    for (const s of [-1, 1]) box(.55, H + .5, .7, GOLD(), s * (W / 2 + .27), (H + .5) / 2, 0, g);
    box(W + 1.6, .6, .8, GOLD(), 0, H + .55, 0, g);
    // inner light (visible when open)
    const lightM = glow(baby ? '#e8f6ff' : '#fff1c8', 0); const inside = new THREE.Mesh(new THREE.PlaneGeometry(W, H), lightM); inside.position.set(0, H / 2, -.3); g.add(inside);
    // leaves, hinged at the frame sides
    const leaves = [];
    for (const s of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(s * W / 2, 0, 0); g.add(hinge); leaves.push([hinge, s]);
      const lf = box(W / 2 - .04, H, .22, M(leafC, { roughness: .5 }), -s * (W / 4), H / 2, 0, hinge);
      for (const y of [H * .25, H * .62]) box(W / 2 - .5, H * .26, .06, M(baby ? '#9fd8ff' : '#e8352e', { roughness: .5 }), -s * (W / 4), y, .13, hinge);
      sph(.14, GOLD(), -s * (W / 2 - .35), H * .48, .18, hinge, 10); void lf;
    }
    // toran + side garlands
    const tp = []; for (let i = 0; i <= 8; i++) { const x = -W / 2 - .2 + (W + .4) * i / 8; tp.push([x, H - .05 - .35 * Math.sin(Math.PI * i / 8), .45]); }
    garland(g, tp, 26, .17);
    for (let i = 0; i < 9; i++) { const x = -W / 2 + .1 + (W - .2) * i / 8; garland(g, [[x, H - .1, .45], [x, H - 1.0 - (i % 2) * .4, .45]], 4, .12); const lf = box(.18, .4, .05, M('#2f9a3a'), x, H - 1.3 - (i % 2) * .4, .47, g); lf.rotation.z = .4; }
    for (const s of [-1, 1]) garland(g, [[s * (W / 2 + .3), H + .3, .5], [s * (W / 2 + .3), .4, .5]], 22, .15);
    // sign
    const sg = textPlane(3.6, 1.2, (c, w, h) => { c.fillStyle = baby ? '#ffffff' : '#ffd21f'; c.fillRect(0, 0, w, h); c.strokeStyle = baby ? '#2b7bf0' : '#c4142a'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); fitText(c, [o.sign || (baby ? 'बच्चे' : 'शादी')], w, h, { color: baby ? '#2b7bf0' : '#c4142a', maxSize: 120 }); });
    sg.position.set(0, H + 1.6, .1); g.add(sg); for (const s of [-1, 1]) box(.12, .9, .12, GOLD(), s * 1.4, H + 1.0, 0, g);
    // kalash or balloons
    for (const s of [-1, 1]) {
      if (!baby) { const k = new THREE.Group(); k.position.set(s * (W / 2 + 1.5), 0, .6); g.add(k); cyl(.5, .35, .3, GOLD(), 0, .15, 0, k, 12); sph(.6, M('#c8781e', { metalness: .4, roughness: .4 }), 0, .8, 0, k, 14); cyl(.25, .35, .4, M('#c8781e', { metalness: .4 }), 0, 1.5, 0, k, 12); sph(.32, M('#8a5a2b'), 0, 1.9, 0, k, 10); for (let i = 0; i < 5; i++) { const l = box(.14, .7, .05, M('#2f9a3a'), Math.cos(i * 1.26) * .3, 1.85, Math.sin(i * 1.26) * .3, k); l.rotation.set(Math.sin(i * 1.26) * .6, 0, -Math.cos(i * 1.26) * .6); } }
      else for (let i = 0; i < 3; i++) { const c = ['#ff8ad0', '#6ec3ff', '#ffe27a'][i]; const x = s * (W / 2 + 1.2 + i * .45), y = H - .6 + i * .5; const b = sph(.45, M(c, { roughness: .3 }), x, y, .4, g, 14); b.scale.y = 1.2; box(.02, y, .02, M('#eee'), x, y / 2, .4, g); }
    }
    return { obj: g, update(t, an = []) {
      let k = 0; for (const a of an) if (a.n === 'open' && t >= a.t0) k = io(clamp01((t - a.t0) / (a.dur || 1.0)));
      for (const [h, s] of leaves) h.rotation.y = s * 1.6 * k;
      lightM.emissiveIntensity = 1.6 * k; inside.visible = k > .01;
    } };
  },

  cobweb(o = {}) {
    const g = new THREE.Group(); const S = o.scale ?? 1;
    const tex = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; const cx = 0, cy = 0;
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(Math.cos(a) * w * 1.2, Math.sin(a) * h * 1.2); c.stroke(); }
      for (let r = 30; r < w * 1.2; r += 30) { c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rr = r * (i % 2 ? .92 : 1); i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); } });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
    const webs = [];
    for (const [x, y, z, rz, s] of [[.95, 5.1, 0, Math.PI, 1.6], [-1.0, 3.2, .05, -Math.PI / 2, 1.2], [.2, 6.0, 0, Math.PI * .75, 1.1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); webs.push(m); }
    return { obj: g, update(t, an = [], sh) {
      const A = o.follow && sh?.actors?.[o.follow]; if (!A) return;
      A.c.root.updateMatrixWorld(true); A.c.root.getWorldPosition(_v); g.position.copy(_v); g.quaternion.copy(A.c.root.quaternion); g.scale.setScalar(S * (A.c.root.scale.x || 1));
    } };
  },

  stroller(o = {}) {
    const g = new THREE.Group(); const c = M(o.color || '#ff8ad0', { roughness: .5 }), dk = M('#2a2a30'), ch = M('#d9dde2', { metalness: .7, roughness: .3 });
    const bk = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), c); bk.rotation.x = Math.PI; bk.scale.set(1, .7, 1.2); bk.position.y = 1.9; g.add(bk);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(1.02, 16, 10, 0, Math.PI, 0, Math.PI / 2), c); hood.rotation.set(0, Math.PI / 2, 0); hood.position.set(0, 1.9, -.4); hood.scale.set(1, .9, 1); g.add(hood);
    for (const sx of [-.7, .7]) for (const sz of [-.8, .8]) { const w = cyl(.32, .32, .14, dk, sx, .32, sz, g, 14); w.rotation.z = Math.PI / 2; const l = box(.06, 1.2, .06, ch, sx * .9, .9, sz * .7, g); l.rotation.x = sz > 0 ? -.3 : .3; }
    const hdl = box(.08, 1.4, .08, ch, 0, 2.6, 1.2, g); hdl.rotation.x = -.5; box(1.4, .1, .1, dk, 0, 3.2, 1.55, g);
    return { obj: g };
  },
});
