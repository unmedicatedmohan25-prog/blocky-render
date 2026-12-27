// Ep 93 Dost ka Dhaaga.
// dor93  : friendship thread. o.a / o.b = cast key (right hand; o.aArm/o.bArm 'L') or [x,y,z]; o.r radius, o.sag, o.color, o.wash (clothes hang on it).
//          anims: set {to, dur} radius, sagto {to, dur}, snap (breaks in the middle, both halves drop), glow {dur} (warm pulse when it gets thick again).
// call93 : phone with a call screen. o.name, o.text. anims: forget {dur} (letters of the name disappear one by one -> ? ? ?), end (red "BAAD MEIN").
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph } from './util.js';
const c01 = x => Math.min(1, Math.max(0, x)), io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const find = (an, n) => an.find(a => a.n === n), prog = (a, t, d = .6) => a ? c01((t - a.t0) / (a.p?.dur || d)) : 0;
const track = (v, n, t, an) => { for (const a of an.filter(x => x.n === n).sort((p, q) => p.t0 - q.t0)) v += ((a.p.to ?? v) - v) * io(prog(a, t)); return v; };
function end(spec, arm, sh, out) {
  if (Array.isArray(spec)) return out.set(...spec); const A = sh?.actors?.[spec]; if (!A) return out.set(0, 2, 0);
  A.c.root.updateMatrixWorld(true); return (arm === 'L' ? A.c.armL : A.c.armR).userData.hand.getWorldPosition(out);
}
function shirt(col, s = 1) { const g = new THREE.Group(), m = M(col, { roughness: .95 }); const b = rb(1.25 * s, 1.5 * s, .16, .06, m); b.position.y = -.85 * s; g.add(b); for (const k of [-1, 1]) { const a = rb(.5 * s, .55 * s, .15, .06, m); a.position.set(k * .8 * s, -.42 * s, 0); a.rotation.z = k * .35; g.add(a); const c = box(.14, .34, .3, M('#ffd21f'), k * .42 * s, 0, 0, g); c.castShadow = false; } return g; }
Object.assign(PROPS, {
  dor93(o = {}) {
    const g = new THREE.Group(), col = new THREE.Color(o.color || '#ff2d3f'), mt = new THREE.MeshStandardMaterial({ color: col, roughness: .6, emissive: col, emissiveIntensity: .18 }), N = 28;
    const T = [mesh(new THREE.BufferGeometry(), mt), mesh(new THREE.BufferGeometry(), mt)], K = [mesh(new THREE.SphereGeometry(1, 16, 12), mt), mesh(new THREE.SphereGeometry(1, 16, 12), mt)]; for (const q of [...T, ...K]) { q.frustumCulled = false; g.add(q); }
    const W = o.wash ? ['#ffd21f', '#2f7bff', '#ffffff', '#22b45a'].map((c, i) => { const s = shirt(c, i % 2 ? .82 : 1); g.add(s); return s; }) : []; const A = new THREE.Vector3(), B = new THREE.Vector3();
    const tube = (q, pts, r) => { q.geometry.dispose(); q.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, Math.max(.012, r), 10, false); };
    return { obj: g, update(t, an, sh) {
      end(o.a, o.aArm, sh, A); end(o.b, o.bArm, sh, B); g.updateMatrixWorld(true); g.worldToLocal(A); g.worldToLocal(B); const r = track(o.r ?? .12, 'set', t, an), sag = track(o.sag ?? .6, 'sagto', t, an), sn = find(an, 'snap'), v = sn ? Math.max(0, t - sn.t0) : 0;
      const at = u => new THREE.Vector3().lerpVectors(A, B, u).add(new THREE.Vector3(0, -4 * sag * u * (1 - u) + .03 * Math.sin(t * 2.2 + u * 7), 0));
      const half = (s) => { const P = []; for (let i = 0; i <= 10; i++) { const w = i / 10, u = s ? 1 - w * .5 : w * .5, p = at(u); if (v > 0) { const e = s ? B : A, k = c01(v / .55), L = Math.abs(p.x - e.x) * .9; const hang = new THREE.Vector3(e.x + (s ? -1 : 1) * .12 * Math.sin(w * 3), Math.max(r + .04, e.y - L - .1 * w), e.z + .15 * w); p.lerp(hang, k * k); } P.push(p); } return P; };
      tube(T[0], half(0), r); tube(T[1], half(1), r); K[0].position.copy(A); K[1].position.copy(B); for (const k of K) k.scale.setScalar(Math.max(.05, r * 1.06)); const gl = find(an, 'glow'); mt.emissiveIntensity = .18 + (gl ? .75 * Math.sin(Math.PI * prog(gl, t, 1.2)) : 0);
      W.forEach((s, i) => { s.position.copy(at([.13, .31, .69, .87][i])); s.rotation.x = .06 * Math.sin(t * 1.8 + i); s.position.y -= r * .5; });
    } };
  },
  call93(o = {}) {
    const g = new THREE.Group(), s = o.s ?? 1, W = 2.3 * s, H = 4.2 * s; const b = rb(W, H, .24 * s, .12 * s, M('#14161c', { roughness: .4 })); b.position.y = H / 2; g.add(b);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 960; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const f = mesh(new THREE.PlaneGeometry(W * .9, H * .94), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false }), false, false); f.position.set(0, H / 2, .125 * s); g.add(f); let k0 = '';
    const FT = px => { c.font = `900 ${px}px 'BS Black', 'Arial Black', sans-serif`; }, name = o.name || 'KABIR';
    return { obj: g, update(t, an) {
      const fg = find(an, 'forget'), n = fg ? Math.floor(prog(fg, t, 1.2) * (name.length + .01)) : 0, en = find(an, 'end'), e = en && t >= en.t0 ? 1 : 0, key = [n, e, document.fonts.check("900 50px 'BS Black'")].join(); if (key !== k0) {
        k0 = key; const gr = c.createLinearGradient(0, 0, 0, 960); gr.addColorStop(0, e ? '#4a1030' : '#1c4fd8'); gr.addColorStop(1, '#0b1230'); c.fillStyle = gr; c.clearRect(0, 0, 512, 960); c.beginPath(); c.roundRect(0, 0, 512, 960, 46); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#ffc48a'; c.beginPath(); c.arc(256, 270, 120, 0, 7); c.fill(); c.fillStyle = '#1b1d24'; c.beginPath(); c.arc(256, 250, 122, Math.PI, 0); c.fill(); if (n < name.length) { for (const x of [212, 300]) { c.beginPath(); c.arc(x, 290, 13, 0, 7); c.fill(); } c.lineWidth = 9; c.strokeStyle = '#1b1d24'; c.beginPath(); c.arc(256, 312, 40, .3, Math.PI - .3); c.stroke(); } else { c.fillStyle = '#fff'; FT(150); c.fillText('?', 256, 285); }
        c.fillStyle = '#fff'; FT(104); [...name].forEach((q, i) => c.fillText(i < name.length - n ? q : '?', 256 + (i - (name.length - 1) / 2) * 90, 500)); FT(44); c.fillStyle = '#c9d6ff'; c.fillText(o.text || 'calling…', 256, 600);
        if (e) { c.fillStyle = '#ff2b4a'; c.beginPath(); c.roundRect(46, 720, 420, 130, 60); c.fill(); c.fillStyle = '#fff'; FT(62); c.fillText('BAAD MEIN', 256, 788); } else { for (const [x, q] of [[140, '#ff2b4a'], [372, '#22d34f']]) { c.fillStyle = q; c.beginPath(); c.arc(x, 790, 68, 0, 7); c.fill(); } } tx.needsUpdate = true; }
    } };
  },
});
