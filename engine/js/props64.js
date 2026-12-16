// Ep 64 "shark ke daant" props + sets (the town lives on a giant shark's teeth; goopie.yt reel DgbQ0QXojxL).
// SETS
//  sea64      : open ocean (big blue plane at y -1.2) under the normal sky. opts.color water colour.
//  mouth64    : INSIDE the shark's mouth: pink tongue floor (top y 0) with a grey cobble "main bazaar" strip along z + lamps,
//               an arch of 19 white tooth towers on pink gums (front teeth low z+, side rows x ±27 back to z -40), each with a
//               wooden deck + little house on top (deck top y = tooth h + .5, see TEETH below), a pink ribbed palate dome
//               overhead (top ~y 50), hanging upper teeth, a dark throat hole at the back (z -46, y 7), bunting.
//               Front (z +38) is open: ocean + sky. opts.tower (default true) puts shiptower64 at [0,0,-14].
//               Spots: bazaar [0,0,10], throat [0,0,-38], front [0,0,26]; tooth tops: t0..t18 (deck centre, house behind).
//  stomach64  : dark red stomach cave, green acid pool, junk heaps (boots, cycles, a black piano).
//  cabin64    : wooden ship's cabin (closed): plank walls, round portholes, lantern. Interior light profile.
// PROPS
//  shark64    : giant blocky shark head out of the water, jaws wide open, teeth + tiny houses + a white tower stuck
//               between the jaws. Faces +z. o.s scale (1 = jaw ~22 wide). anims ("gape", at, {dur}) jaws twitch (tries to close).
//  tooth64    : one tooth tower (+gum mound, deck, house). o.h (12), o.black (rotten), o.color (house), o.house (true).
//               anims ("fall", at, {dur 1.4}) tilts over and drops into the water; ("wobble", at, {dur}).
//  shiptower64: the "panchayat bhawan": a white tower (ship standing on its nose) up to the palate: portholes, clock
//               (= steering wheel, 8 pegs), sideways flagpole (= mast) with a green flag, sign "PANCHAYAT BHAWAN".
//               o.h (48). anims ("spin", at, {dur}) clock turns like a wheel; ("peel", at, {dur}) white plaster fades
//               -> brown wooden hull shows.
//  tide64     : water slab over the floor. o.w (50), o.d (70), o.y0 (-1). anims ("rise", at, {to 2.2, dur}), ("fall", at, {dur}).
//  chest64    : treasure chest used as a desk (papers, nameplate "PRADHAN JI"). o.s. anims ("open", at, {dur}) gold shows.
//  floss64    : holdable dental-floss box with a thread hanging down o.len (6).
//  rope64     : o.n ropes hanging from y o.top (8) down to o.bot (-30) (into the throat). o.w spread.
//  hopfrog64  : frog62 that hops from o.at to o.to (local offset [dx,dy,dz]) at anim ("hop", at, {dur .8}). o.s.
//  flies64    : little black flies buzzing round the prop's position. o.n (6), o.r (1.6).
//  junk64     : heap of boots / cycle / piano for close shots. o.kind 'boots'|'cycle'|'piano'.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, textPlane, fitText } from './util.js';

const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const EM = (c, k = 1.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .6 });
const HOUSE = ['#ff6fa8', '#ffd23f', '#4fc3f7', '#8bd16a', '#ff9f43', '#b388ff', '#5ad1c8', '#f28c6a'];
const PINK = '#f07a96', GUM = '#e2577a', TOOTH = '#f6f4ec', WOOD = '#8a5a32';
const an1 = (an, n, t) => { let r = null; for (const a of an) if (a.n === n && t >= a.t0) r = a; return r; };
const prog = (a, t, d = 1) => a ? io(clamp01((t - a.t0) / (a.dur || d))) : 0;

function house(g, color, r, s = 1) {
  const h = new THREE.Group(); g.add(h);
  box(4.6 * s, 3.6 * s, 4.2 * s, M(color, { roughness: .85 }), 0, 1.8 * s, 0, h);
  const roof = mesh(new THREE.CylinderGeometry(3.3 * s, 3.3 * s, 4.8 * s, 3), M('#d23a2a', { roughness: .8 })); roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, .62); roof.position.y = 3.6 * s + 1.0 * s; h.add(roof);
  const win = M('#bfe6ff', { roughness: .2 }), fr = M('#ffffff');
  for (const x of [-1.2, 1.2]) { box(1.1 * s, 1.1 * s, .12, fr, x * s, 2.2 * s, 2.12 * s, h); box(.85 * s, .85 * s, .14, win, x * s, 2.2 * s, 2.14 * s, h); }
  box(1.0 * s, 1.9 * s, .14, M('#6b3a1e'), 0, .95 * s, 2.13 * s, h);
  if (r() < .5) box(.5 * s, 1.4 * s, .5 * s, M('#7a7f88'), 1.4 * s, 4.6 * s, -.8 * s, h);
  return h;
}
function toothTower(g, hgt, o, r) {
  const t = new THREE.Group(); g.add(t);
  const tm = M(o.black ? '#2f2a2a' : TOOTH, { roughness: o.black ? .9 : .35 });
  sph(4.2, M(GUM, { roughness: .7 }), 0, -.6, 0, t, 16).scale.set(1, .55, 1);
  cyl(2.5, 3.2, hgt, tm, 0, hgt / 2, 0, t, 18);
  sph(2.55, tm, 0, hgt - .1, 0, t, 16).scale.set(1, .35, 1);
  if (o.black) for (let i = 0; i < 6; i++) { const a = i * 1.1; sph(.5 + r() * .4, M('#5a4030', { roughness: 1 }), Math.cos(a) * 2.7, 2 + r() * (hgt - 4), Math.sin(a) * 2.7, t, 8); }
  else for (let i = 0; i < 2; i++) box(.18, hgt * .5, .05, M('#e4e0d4'), (i ? .9 : -.9), hgt * .45, 3.0 - .2, t);
  if (o.deck !== false) {
    const wd = M(WOOD, { roughness: .9 });
    box(8, .5, 8, wd, 0, hgt + .25, 0, t);
    for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) { const p = box(.35, 3, .35, wd, x, hgt - 1.2, z, t); p.rotation.set(z > 0 ? .5 : -.5, 0, x > 0 ? -.5 : .5); }
    for (const z of [3.85]) box(8, .9, .15, M('#a8743f'), 0, hgt + .95, z, t);
    if (o.house !== false) { const hs = house(t, o.color || HOUSE[0], r, .95); hs.position.set(0, hgt + .5, -1.6); }
  }
  return t;
}

// ------------------------------------------------------------------ SETS
SETS.sea64 = function (opts = {}) {
  const g = new THREE.Group();
  const wm = M(opts.color || '#2f86d6', { roughness: .12, metalness: .15 });
  const sea = mesh(new THREE.PlaneGeometry(4000, 4000), wm, false, true); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2; g.add(sea);
  const foam = M('#ffffff', { roughness: .6 }); const r = rng(64);
  for (let i = 0; i < 40; i++) { const f = mesh(new THREE.CircleGeometry(.6 + r() * 1.4, 10), foam, false, false); f.rotation.x = -Math.PI / 2; f.position.set((r() - .5) * 300, -1.15, (r() - .5) * 300); f.scale.x = 2.5; g.add(f); }
  return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } }, update(t) { sea.position.y = -1.2 + Math.sin(t * 1.1) * .04; } };
};

const TEETH = [];
(() => {  // tooth layout (shared by mouth64 spots + gen.py docs)
  for (let i = 0; i < 9; i++) { const a = (-80 + i * 20) * Math.PI / 180; TEETH.push({ x: 26 * Math.sin(a), z: 4 + 28 * Math.cos(a), h: 8.5 + Math.abs(i - 4) * .6 }); }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) TEETH.push({ x: s * 27, z: -4 - k * 9, h: 12 + k * .8 });
})();
// index: 0..8 front arch left->right (4 = centre front, z 32), 9..13 left side row (z -4..-40), 14..18 right side row.
SETS.mouth64 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(640);
  const tongue = M(PINK, { roughness: .75 });
  box(56, 3, 84, tongue, 0, -1.5, -4, g);
  const cob = M('#9a9ca4', { roughness: .95 });
  box(8, .1, 80, cob, 0, .05, -4, g);
  for (let z = 34; z > -42; z -= 2.2) for (let x = -3.2; x <= 3.2; x += 2.15) box(1.9, .06, 1.9, M(r() < .5 ? '#8a8c94' : '#a8aab2', { roughness: 1 }), x + (z % 4.4 ? 0 : .5), .12, z, g);
  const iron = M('#2a2c31', { metalness: .4, roughness: .5 }); const bulb = EM('#fff1c8', .6);
  for (let z = 28; z > -36; z -= 11) for (const x of [-5.2, 5.2]) { cyl(.14, .2, 6.2, iron, x, 3.1, z, g, 8); sph(.4, bulb, x, 6.4, z, g, 10).castShadow = false; }
  // teeth
  TEETH.forEach((T, i) => { const t = toothTower(g, T.h, { black: i === 13, house: i !== 13 || true, color: i === 13 ? '#6d6f78' : HOUSE[i % HOUSE.length] }, r); t.position.set(T.x, 0, T.z); t.rotation.y = Math.atan2(-T.x, 4 - T.z); });
  // cheeks + palate
  const pal = M('#ff8aa4', { roughness: .8, side: THREE.BackSide });
  const dome = mesh(new THREE.CylinderGeometry(34, 34, 86, 40, 1, true, -Math.PI / 2, Math.PI), pal, false, true); dome.rotation.x = -Math.PI / 2; dome.position.set(0, 16, -4); g.add(dome);
  const rib = M('#ef6f8e', { roughness: .8 });
  for (let z = 34; z > -44; z -= 7) { const tr = mesh(new THREE.TorusGeometry(33.4, .7, 6, 30, Math.PI), rib, false, false); tr.position.set(0, 16, z); g.add(tr); }
  const cheek = M('#e86b88', { roughness: .8 });
  for (const s of [-1, 1]) box(2, 20, 86, cheek, s * 34, 6, -4, g);
  // upper teeth hanging from the palate edge + front
  const ut = M(TOOTH, { roughness: .35 });
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const c = mesh(new THREE.ConeGeometry(2.2, 8, 12), ut); c.rotation.x = Math.PI; c.position.set(s * 29.5, 28, 32 - k * 10); g.add(c); }
  for (let i = 0; i < 7; i++) { const a = (-60 + i * 20) * Math.PI / 180; const c = mesh(new THREE.ConeGeometry(2.4, 9, 12), ut); c.rotation.x = Math.PI; c.position.set(30 * Math.sin(a), 16 + 30 * Math.cos(a) - 4.5, 37); g.add(c); }
  // front lip ring (upper) so the opening reads as a mouth
  const lip = mesh(new THREE.TorusGeometry(34, 2.2, 8, 30, Math.PI), M('#7f9bbb', { roughness: .6 }), false, false); lip.position.set(0, 16, 39); g.add(lip);
  // back wall + throat
  box(70, 52, 2, M('#c84a6a', { roughness: .8 }), 0, 24, -47, g);
  const th = mesh(new THREE.CircleGeometry(9, 32), M('#2a0610', { roughness: 1 }), false, false); th.position.set(0, 8, -45.9); g.add(th);
  const thr = mesh(new THREE.TorusGeometry(9.4, 1.1, 8, 28), M('#9a2c48', { roughness: .8 })); thr.position.set(0, 8, -45.8); g.add(thr);
  // bunting between front teeth
  const fl = ['#ff3b3b', '#ffd23f', '#3bb0ff', '#5ad15a', '#ff8a3b'];
  for (let i = 0; i < 8; i++) {
    const A = TEETH[i], B = TEETH[i + 1]; const y0 = Math.min(A.h, B.h) + 4.6;
    for (let k = 1; k < 8; k++) { const u = k / 8; const f = mesh(new THREE.ConeGeometry(.45, .9, 3), M(fl[(i + k) % 5]), false, false); f.rotation.x = Math.PI; f.position.set(A.x + (B.x - A.x) * u, y0 - Math.sin(u * Math.PI) * 1.4, A.z + (B.z - A.z) * u); g.add(f); }
  }
  let tower = null; if (opts.tower !== false) { tower = PROPS.shiptower64({}); tower.obj.position.set(0, 0, -14); g.add(tower.obj); }
  const spots = { center: { pos: [0, 0, 10] }, bazaar: { pos: [0, 0, 10] }, throat: { pos: [0, 0, -38] }, front: { pos: [0, 0, 26] } };
  TEETH.forEach((T, i) => { const L = Math.hypot(T.x, 4 - T.z) || 1; spots['t' + i] = { pos: [+(T.x - 2 * T.x / L).toFixed(2), T.h + .5, +(T.z + 2 * (4 - T.z) / L).toFixed(2)] }; });
  return { group: g, interior: false, spots, update(t) { tower?.update?.(t, []); } };
};

SETS.stomach64 = function (opts = {}) {
  const g = new THREE.Group(); const r = rng(641);
  const cave = mesh(new THREE.SphereGeometry(40, 32, 20), M('#8a2440', { roughness: .85, side: THREE.BackSide, emissive: '#3a0814', emissiveIntensity: .6 }), false, true); cave.scale.set(1, .6, 1); cave.position.y = 8; g.add(cave);
  box(80, 1, 80, M('#6e1a30', { roughness: .9 }), 0, -.5, 0, g);
  const acid = mesh(new THREE.CircleGeometry(16, 40), EM('#7cff3a', .55), false, false); acid.rotation.x = -Math.PI / 2; acid.position.set(0, .06, -10); g.add(acid);
  for (let i = 0; i < 14; i++) { const b = sph(.4 + r() * .6, EM('#b6ff6a', .8), (r() - .5) * 24, .2, -10 + (r() - .5) * 20, g, 8); b.castShadow = false; }
  const L = new THREE.PointLight('#8aff5a', 60, 40, 1.5); L.position.set(0, 6, -10); g.add(L);
  const W = new THREE.PointLight('#ffb08a', 40, 50, 1.5); W.position.set(0, 14, 14); g.add(W);
  // junk heaps
  const heaps = [[-14, 0, 2, 'boots'], [13, 0, 1, 'cycle'], [-6, 0, -26, 'boots'], [10, 0, -24, 'piano'], [-17, 0, -14, 'cycle']];
  for (const [x, y, z, k] of heaps) { const j = PROPS.junk64({ kind: k, seed: x * 7 + z }); j.obj.position.set(x, y, z); g.add(j.obj); }
  // dripping throat opening above
  const hole = mesh(new THREE.CircleGeometry(5, 24), EM('#ffd9e2', .8), false, false); hole.rotation.x = Math.PI / 2; hole.position.set(0, 31, 6); g.add(hole);
  return { group: g, interior: false, noSky: true, spots: { center: { pos: [0, 0, 6] } }, update(t) { acid.material.emissiveIntensity = .5 + Math.sin(t * 2) * .08; } };
};

SETS.cabin64 = function (opts = {}) {
  const g = new THREE.Group(); const plank = M('#9a6236', { roughness: .9 }), dark = M('#6e4222', { roughness: .9 });
  box(24, .4, 20, dark, 0, -.2, 0, g); for (let x = -11; x <= 11; x += 2) box(.08, .42, 20, M('#5a361c'), x, -.18, 0, g);
  box(24, 13, .6, plank, 0, 6.5, -10, g); box(.6, 13, 20, plank, -12, 6.5, 0, g); box(.6, 13, 20, plank, 12, 6.5, 0, g);
  box(24, .6, 20, dark, 0, 13, 0, g); for (let x = -10; x <= 10; x += 4) box(.6, .8, 20, M('#4e2f18'), x, 12.4, 0, g);
  for (let y = 1.5; y < 13; y += 1.6) { box(24, .08, .62, M('#7a4a26'), 0, y, -9.95, g); box(.62, .08, 20, M('#7a4a26'), -11.95, y, 0, g); box(.62, .08, 20, M('#7a4a26'), 11.95, y, 0, g); }
  const glass = EM('#8fd3ff', .7), brass = M('#d6a63a', { metalness: .6, roughness: .3 });
  for (const x of [-6, 0, 6]) { const ring = mesh(new THREE.TorusGeometry(1.3, .28, 8, 20), brass); ring.position.set(x, 7.5, -9.6); g.add(ring); const c = mesh(new THREE.CircleGeometry(1.2, 20), glass, false, false); c.position.set(x, 7.5, -9.65); g.add(c); }
  for (const z of [-4, 3]) for (const s of [-1, 1]) { const ring = mesh(new THREE.TorusGeometry(1.3, .28, 8, 20), brass); ring.rotation.y = Math.PI / 2; ring.position.set(s * 11.6, 7.5, z); g.add(ring); const c = mesh(new THREE.CircleGeometry(1.2, 20), glass, false, false); c.rotation.y = -s * Math.PI / 2; c.position.set(s * 11.65, 7.5, z); g.add(c); }
  const lan = sph(.6, EM('#ffcf6a', 1.4), 0, 11, 0, g, 12); lan.castShadow = false; cyl(.05, .05, 1.4, M('#222'), 0, 12, 0, g, 6);
  const L = new THREE.PointLight('#ffc77a', 22, 26, 1.6); L.position.set(0, 10.5, 0); g.add(L);
  return { group: g, interior: true, spots: { center: { pos: [0, 0, 2] } } };
};

// ------------------------------------------------------------------ PROPS
Object.assign(PROPS, {
  shark64(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const r = rng(642); const root = new THREE.Group(); root.scale.setScalar(S); g.add(root);
    const top = M('#7393b8', { roughness: .55 }), belly = M('#eef2f6', { roughness: .6 }), pink = M('#ff7f9c', { roughness: .7 }), dk = M('#d24a70', { roughness: .8 }), tm = M(TOOTH, { roughness: .35 });
    // body (mostly under water), tail + fins
    const body = rb(24, 20, 56, 6, top); body.position.set(0, -2, -36); root.add(body);
    const bb = rb(20, 10, 50, 4, belly); bb.position.set(0, -8, -34); root.add(bb);
    const fin = (w, h, mat) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w * .15, h); s.lineTo(0, 0); return mesh(new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }), mat); };
    const df = fin(14, 12, top); df.rotation.y = -Math.PI / 2; df.position.set(-.8, 7, -44); root.add(df);
    for (const s of [-1, 1]) { const pf = fin(10, 7, top); pf.rotation.set(0, s > 0 ? 0 : Math.PI, -s * .9); pf.position.set(s * 11, -4, -22); root.add(pf); }
    const tail = fin(12, 14, top); tail.rotation.y = -Math.PI / 2; tail.rotation.z = -.4; tail.position.set(-.8, 2, -66); root.add(tail);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(.3, 6, .8, M('#4f6d92'), s * 12.05, 0, -18 - k * 2.2, root);
    // jaws (hinge at z -12)
    const hingeU = new THREE.Group(); hingeU.position.set(0, 4, -12); root.add(hingeU);
    const hingeL = new THREE.Group(); hingeL.position.set(0, 0, -12); root.add(hingeL);
    const uj = rb(23, 8, 26, 3.5, top); uj.position.set(0, 4, 13); hingeU.add(uj);
    const ujIn = rb(20, 1, 23, .5, pink); ujIn.position.set(0, -.1, 13); hingeU.add(ujIn);
    for (const s of [-1, 1]) { const ew = sph(1.8, M('#ffffff'), s * 11.3, 5.5, 6, hingeU, 14); const ep = sph(1.25, M('#111318', { roughness: .2 }), s * 12.2, 5.6, 6.4, hingeU, 12); sph(.38, EM('#ffffff', 1), s * 12.9, 6.2, 6.9, hingeU, 8); }
    const lj = rb(22, 6, 25, 3, belly); lj.position.set(0, -3, 12.5); hingeL.add(lj);
    const ljIn = rb(19, 1, 22, .5, pink); ljIn.position.set(0, .1, 12.5); hingeL.add(ljIn);
    const tongue = rb(12, 1.6, 16, .8, dk); tongue.position.set(0, .6, 9); hingeL.add(tongue);
    // teeth along jaw edges (lower: tall towers w/ tiny houses; upper: hanging cones)
    const edge = (k, n) => { const a = (-70 + k * 140 / (n - 1)) * Math.PI / 180; return [9.2 * Math.sin(a), 13 + 11.5 * Math.cos(a) - 1]; };
    for (let k = 0; k < 11; k++) { const [x, z] = edge(k, 11); const h = 3.2 + r() * 1.5; const t = cyl(.8, 1.05, h, tm, x, h / 2 + .5, z, hingeL, 10); if (k % 2 === 0) { const hs = new THREE.Group(); hs.position.set(x, h + .6, z); hingeL.add(hs); box(1.5, 1.2, 1.4, M(HOUSE[k % HOUSE.length]), 0, .6, 0, hs); const rf = mesh(new THREE.ConeGeometry(1.15, .9, 4), M('#d23a2a')); rf.rotation.y = Math.PI / 4; rf.position.y = 1.6; hs.add(rf); } }
    for (let k = 0; k < 11; k++) { const [x, z] = edge(k, 11); const c = mesh(new THREE.ConeGeometry(.9, 3, 10), tm); c.rotation.x = Math.PI; c.position.set(x, -1.8, z); hingeU.add(c); }
    // the white tower stuck between the jaws
    const tw = new THREE.Group(); root.add(tw); const twm = M('#f2efe6', { roughness: .5 });
    const tb = box(3.2, 22, 2.6, twm, 0, 0, 0, tw); for (let y = -8; y < 9; y += 2.6) for (const x of [-.8, .8]) sph(.32, EM('#9fd6ff', .4), x, y, 1.32, tw, 8);
    sph(.9, M('#ffffff'), 0, 7, 1.4, tw, 10);
    tw.position.set(0, 9, 4); tw.rotation.x = -.42;
    // splash ring at the waterline
    const fm = M('#ffffff', { roughness: .6 }); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const s2 = sph(1.4 + r() * 1.2, fm, Math.cos(a) * 15, -1, -14 + Math.sin(a) * 26, root, 8); s2.scale.y = .4; }
    hingeU.rotation.x = -.62; hingeL.rotation.x = .12;
    return { obj: g, update(t, an = []) {
      const a = an1(an, 'gape', t); let k = 0; if (a) { const u = clamp01((t - a.t0) / (a.dur || 2)); k = Math.sin(u * Math.PI * 6) * .05 * (1 - u); }
      hingeU.rotation.x = -.62 + Math.abs(k); hingeL.rotation.x = .12 - Math.abs(k) * .5;
    } };
  },

  tooth64(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed || 643); const piv = new THREE.Group(); g.add(piv);
    toothTower(piv, o.h ?? 12, { black: !!o.black, color: o.color || HOUSE[1], house: o.house !== false, deck: o.deck }, r);
    return { obj: g, update(t, an = []) {
      const f = an1(an, 'fall', t); const w = an1(an, 'wobble', t);
      let rz = 0, y = 0; if (w) { const u = clamp01((t - w.t0) / (w.dur || 1)); rz = Math.sin(u * 40) * .05 * (1 - u * .3); }
      if (f) { const u = clamp01((t - f.t0) / (f.dur || 1.4)); rz = u * u * 1.35; y = -u * u * 18; }
      piv.rotation.z = rz; piv.position.y = y; piv.position.x = Math.sin(rz) * 3;
    } };
  },

  shiptower64(o = {}) {
    const g = new THREE.Group(); const H = o.h ?? 48;
    const wood = M('#8a5530', { roughness: .85 }), dk = M('#5e3519', { roughness: .9 });
    const hull = new THREE.Group(); g.add(hull);
    // wooden hull (always there; plaster sits just outside it)
    box(9, H, 6.4, wood, 0, H / 2, 0, hull); for (let y = 2; y < H; y += 1.6) box(9.1, .12, 6.5, dk, 0, y, 0, hull);
    const keel = mesh(new THREE.ConeGeometry(4.6, 5, 4), wood); keel.rotation.y = Math.PI / 4; keel.scale.z = .7; keel.rotation.x = Math.PI; keel.position.y = -1.5; hull.add(keel);
    const plM = M('#f4f1e8', { roughness: .55, transparent: true, opacity: 1 });
    const plaster = box(9.5, H - .6, 6.9, plM, 0, H / 2, 0, g);
    // portholes on the front + sides (outside the plaster)
    const brass = M('#d6a63a', { metalness: .5, roughness: .35 }), glass = EM('#8fd3ff', .45);
    for (let y = 6; y < H - 4; y += 3.4) for (const x of [-3, 0, 3]) { if (y > 27 && y < 35 && x === 0) continue; const ring = mesh(new THREE.TorusGeometry(.75, .18, 6, 16), brass); ring.position.set(x, y, 3.52); g.add(ring); const c = mesh(new THREE.CircleGeometry(.7, 16), glass, false, false); c.position.set(x, y, 3.5); g.add(c); }
    // door + sign
    box(2.6, 4.4, .3, M('#6b3a1e'), 0, 2.2, 3.5, g);
    const sign = textPlane(8.4, 1.5, (c, w, h) => { c.fillStyle = '#1f6b3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd23f'; c.lineWidth = h * .08; c.strokeRect(0, 0, w, h); fitText(c, ['PANCHAYAT BHAWAN'], w, h, { color: '#ffffff', maxSize: 120 }); }, { px: 512 });
    sign.position.set(0, 5.6, 3.62); g.add(sign);
    // clock = steering wheel
    const wheel = new THREE.Group(); wheel.position.set(0, 31, 3.75); g.add(wheel);
    const face = mesh(new THREE.CircleGeometry(2.6, 32), M('#fffdf2', { roughness: .5 }), false, false); wheel.add(face);
    const rim = mesh(new THREE.TorusGeometry(2.7, .32, 8, 32), M('#7a4a22', { roughness: .6 })); wheel.add(rim);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const sp = cyl(.16, .2, 1.3, M('#7a4a22'), Math.cos(a) * 3.55, Math.sin(a) * 3.55, 0, wheel, 8); sp.rotation.z = a - Math.PI / 2; sph(.28, M('#7a4a22'), Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0, wheel, 8); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(.16, .5, .05, M('#222'), Math.cos(a) * 2.2, Math.sin(a) * 2.2, .03, wheel).rotation.z = a + Math.PI / 2; }
    const hh = box(.22, 1.4, .06, M('#111'), 0, .6, .08, wheel), mh = box(.16, 2.0, .06, M('#111'), .6, .5, .1, wheel); mh.rotation.z = -.9; hh.rotation.z = .5;
    // sideways flagpole (= mast) with a green flag
    const mast = cyl(.35, .45, 14, M('#6e4222'), 4.6 + 7, 38, 0, g, 10); mast.rotation.z = Math.PI / 2;
    for (const x of [8, 13]) box(.2, 4, .2, M('#6e4222'), x, 38, 0, g);
    const flag = mesh(new THREE.PlaneGeometry(4, 2.6, 8, 1), M('#2f9a46', { side: THREE.DoubleSide, roughness: .8 }), false, false); flag.position.set(17.2, 36.6, 0); g.add(flag);
    const fp = flag.geometry.attributes.position; const fx0 = Float32Array.from(fp.array);
    return { obj: g, update(t, an = []) {
      const s = an1(an, 'spin', t); wheel.rotation.z = s ? -prog(s, t, 1.6) * Math.PI * 2 * (s.p?.turns ?? 1.5) : 0;
      const p = an1(an, 'peel', t); const k = prog(p, t, 1.2); plM.opacity = 1 - k; plaster.visible = k < .99;
      for (let i = 0; i < fp.count; i++) { const x = fx0[i * 3]; fp.setZ(i, Math.sin(x * 1.5 + t * 4) * .25 * (x + 2) / 4); } fp.needsUpdate = true;
    } };
  },

  tide64(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 50, D = o.d ?? 70, y0 = o.y0 ?? -1;
    const wm = new THREE.MeshStandardMaterial({ color: '#2f9ae0', roughness: .12, metalness: .2, transparent: true, opacity: .88 });
    const w = mesh(new THREE.BoxGeometry(W, .6, D), wm, false, true); g.add(w);
    const fm = M('#ffffff', { roughness: .5 }); const r = rng(644); const foam = new THREE.Group(); g.add(foam);
    for (let i = 0; i < 30; i++) { const f = sph(.5 + r() * .7, fm, (r() - .5) * W, .3, D / 2 - r() * 6, foam, 8); f.scale.y = .35; }
    return { obj: g, update(t, an = []) {
      let y = y0; for (const a of an) if (t >= a.t0) { const u = io(clamp01((t - a.t0) / (a.dur || 1.5))); if (a.n === 'rise') y = y0 + ((a.p?.to ?? 2.2) - y0) * u; if (a.n === 'fall') y = (a.p?.from ?? 2.2) + (y0 - (a.p?.from ?? 2.2)) * u; }
      w.position.y = y + Math.sin(t * 2) * .05; foam.position.y = y; foam.position.z = Math.sin(t * 1.3) * .6;
    } };
  },

  chest64(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1; const root = new THREE.Group(); root.scale.setScalar(S); g.add(root);
    const wd = M('#7a4320', { roughness: .8 }), band = M('#d9a636', { metalness: .6, roughness: .3 }), gold = EM('#ffcc33', .35);
    box(6, 2.8, 3.4, wd, 0, 1.4, 0, root); for (const x of [-2.2, 2.2]) box(.35, 2.9, 3.5, band, x, 1.4, 0, root);
    box(6.1, .3, 3.5, band, 0, .15, 0, root);
    const pile = new THREE.Group(); root.add(pile); const r = rng(645);
    for (let i = 0; i < 46; i++) { const c = cyl(.32, .32, .08, gold, (r() - .5) * 5.2, 2.6 + r() * .7, (r() - .5) * 2.6, pile, 12); c.rotation.set(r() * 1.2, 0, r() * 1.2); }
    const lidP = new THREE.Group(); lidP.position.set(0, 2.8, -1.7); root.add(lidP);
    const lid = box(6.1, .5, 3.5, wd, 0, .25, 1.7, lidP); box(.36, .55, 3.55, band, -2.2, .25, 1.7, lidP); box(.36, .55, 3.55, band, 2.2, .25, 1.7, lidP);
    box(.8, .9, .2, band, 0, 2.0, 1.75, root);
    // desk clutter on the lid
    const papers = new THREE.Group(); lidP.add(papers);
    for (let i = 0; i < 3; i++) { const p = box(1.6, .04, 2.1, M('#ffffff'), -1.6 + i * .5, .52 + i * .04, 1.6 + i * .1, papers); p.rotation.y = (i - 1) * .2; }
    const np = textPlane(2.4, .55, (c, w, h) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, w, h); fitText(c, ['PRADHAN JI'], w, h, { color: '#ffd23f', maxSize: 80 }); }, { px: 256 });
    np.position.set(1.4, .85, 2.9); np.rotation.x = -.25; lidP.add(np); box(2.4, .5, .3, M('#3a2a1a'), 1.4, .7, 2.75, lidP);
    const cup = cyl(.25, .22, .5, M('#ffffff'), 2.3, .76, .8, lidP, 10);
    const glow = new THREE.PointLight('#ffcc55', 0, 12, 1.6); glow.position.set(0, 4, 1); root.add(glow);
    return { obj: g, update(t, an = []) {
      const a = an1(an, 'open', t); const k = prog(a, t, 1); lidP.rotation.x = -k * 1.9; papers.visible = k < .05; np.visible = k < .05; cup.visible = k < .05; pile.visible = k > 0; glow.intensity = k * 30; gold.emissiveIntensity = .35 + k * .6;
    } };
  },

  floss64(o = {}) {
    const g = new THREE.Group(); box(.5, .5, .25, M('#f4f7fb'), 0, 0, 0, g); box(.52, .14, .27, M('#2fb6a6'), 0, .25, 0, g);
    const len = o.len ?? 6; const th = cyl(.025, .025, len, M('#ffffff', { roughness: .4 }), 0, -len / 2, .2, g, 4); th.castShadow = false;
    return { obj: g, hold: { pos: [0, -.1, .35], rot: [0, 0, 0] } };
  },

  rope64(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 5, top = o.top ?? 8, bot = o.bot ?? -30, w = o.w ?? 6; const r = rng(646);
    const rm = M('#c9a46a', { roughness: .9 }); const fm = M('#ffffff', { roughness: .4 });
    for (let i = 0; i < n; i++) { const x = -w / 2 + (n > 1 ? i * w / (n - 1) : 0), z = (r() - .5) * 2; const isF = o.floss === i; const c = cyl(isF ? .04 : .12, isF ? .04 : .12, (isF ? (o.flossLen ?? 10) : top - bot), isF ? fm : rm, x, isF ? top - (o.flossLen ?? 10) / 2 : (top + bot) / 2, z, g, 6); c.castShadow = false; }
    return { obj: g };
  },

  hopfrog64(o = {}) {
    const g = new THREE.Group(); const f = PROPS.frog62({ s: o.s ?? 1 }); g.add(f.obj); const to = o.to || [0, 0, 0];
    return { obj: g, update(t, an = []) {
      const a = an1(an, 'hop', t); const u = a ? clamp01((t - a.t0) / (a.dur || .8)) : 0;
      f.obj.position.set(to[0] * u, to[1] * u + Math.sin(u * Math.PI) * (o.arc ?? 3), to[2] * u); f.obj.rotation.x = a && u < 1 ? -Math.sin(u * Math.PI) * .5 : 0;
      f.update?.(t, []);
    } };
  },

  flies64(o = {}) {
    const g = new THREE.Group(); const n = o.n ?? 6, R = o.r ?? 1.6; const fl = []; const bm = M('#111111'), wm = M('#dfefff', { transparent: true, opacity: .6 });
    for (let i = 0; i < n; i++) { const f = new THREE.Group(); sph(.12, bm, 0, 0, 0, f, 6); for (const s of [-1, 1]) { const w = box(.18, .02, .1, wm, s * .12, .05, 0, f); w.castShadow = false; } g.add(f); fl.push(f); }
    return { obj: g, update(t) { fl.forEach((f, i) => { const a = t * (2 + i * .3) + i * 2; f.position.set(Math.cos(a) * R * (.6 + .4 * Math.sin(i)), Math.sin(t * 3 + i) * .4, Math.sin(a * 1.2) * R * .7); f.children[1].rotation.z = Math.sin(t * 60) * .6; f.children[2].rotation.z = -Math.sin(t * 60) * .6; }); } };
  },

  junk64(o = {}) {
    const g = new THREE.Group(); const r = rng(o.seed || 647); const k = o.kind || 'boots';
    if (k === 'boots') {
      for (let i = 0; i < 16; i++) { const b = new THREE.Group(); const c = M(['#6b4226', '#3b2a1e', '#8a5a32', '#222'][i % 4], { roughness: .85 }); box(.9, 1.6, .9, c, 0, .8, 0, b); box(.9, .6, 1.8, c, 0, .3, .45, b); box(.95, .15, 1.9, M('#1a1a1a'), 0, .05, .45, b); b.position.set((r() - .5) * 5, r() * 1.6, (r() - .5) * 5); b.rotation.set(r() * 1.5, r() * 6, r() * 1.5); g.add(b); }
      sph(2.6, M('#5a1f2c', { roughness: 1 }), 0, -.8, 0, g, 12).scale.y = .5;
    } else if (k === 'cycle') {
      for (let i = 0; i < 3; i++) { const c = new THREE.Group(); const fr = M(['#d23a2a', '#2f7ad6', '#2f9a46'][i], { metalness: .3, roughness: .4 }); const tm = M('#1a1a1a');
        for (const x of [-1.6, 1.6]) { const w = mesh(new THREE.TorusGeometry(1.1, .12, 6, 20), tm); w.position.set(x, 1.1, 0); c.add(w); }
        const b1 = box(3.4, .16, .16, fr, 0, 1.9, 0, c); const b2 = box(.16, 1.6, .16, fr, .5, 1.5, 0, c); b2.rotation.z = .4; box(.9, .15, .4, M('#222'), -.6, 2.4, 0, c); box(.16, .16, 1.2, M('#888'), 1.5, 2.6, 0, c);
        c.position.set((r() - .5) * 3, i * .8, (r() - .5) * 3); c.rotation.set(r() * .6, r() * 6, r() * .8); g.add(c); }
    } else {
      const p = new THREE.Group(); g.add(p); const bl = M('#111216', { roughness: .25, metalness: .2 });
      box(5, 1.8, 4.6, bl, 0, 2.8, 0, p); for (const [x, z] of [[-2.1, 1.8], [2.1, 1.8], [0, -2]]) box(.4, 2, .4, bl, x, 1, z, p);
      const lid = box(5, .15, 4.4, bl, 0, 4.4, -.6, p); lid.rotation.x = -.6;
      box(4.8, .3, 1, M('#ffffff'), 0, 3.0, 2.6, p); for (let i = 0; i < 9; i++) box(.22, .32, .6, M('#111'), -2 + i * .5, 3.12, 2.5, p);
      p.rotation.z = .12; p.rotation.y = -.5;
    }
    return { obj: g };
  },
});
