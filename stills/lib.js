import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeCharacter, applyFace } from '/engine/js/characters.js';
import { M, mesh, box, cyl, sph, rng, canvasTex, noiseFill, tex, emissive } from '/engine/js/util.js';
export { THREE, M, mesh, box, cyl, sph, rng, canvasTex, noiseFill, tex, emissive, RoundedBoxGeometry };
const W = 1080, H = 1920;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.NeutralToneMapping;
export const rb = (w, h, d, r, m, x = 0, y = 0, z = 0, p) => { const o = mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); o.position.set(x, y, z); if (p) p.add(o); return o; };
export const glass = (c, o = .35, x = {}) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: .05, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, ...x });
export const water = (c = '#3fb4ff', o = .82) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: o, roughness: .06, clearcoat: 1 });
export const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
// sky + sun + fill light. o: top, bot, sun[x,y,z], si, sc, fog[near,far], exp, hemi
export function light(S, o = {}) {
  const top = o.top || '#2f8fe8', bot = o.bot || '#cdeaff';
  const sky = canvasTex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, top); l.addColorStop(.5, bot); l.addColorStop(1, bot); g.fillStyle = l; g.fillRect(0, 0, w, h); });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false })); S.add(dome);
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide })));
  const fl = new THREE.Mesh(new THREE.CircleGeometry(9, 20), new THREE.MeshBasicMaterial({ color: o.ground || '#8f8566' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -2; es.add(fl);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(es, .02).texture; S.environmentIntensity = o.env ?? .55;
  const s = new THREE.DirectionalLight(o.sc || '#fff1d2', o.si ?? 3.2); const sp = o.sun || [14, 24, 16], at = o.at || [0, 0, 0]; s.position.set(at[0] + sp[0], at[1] + sp[1], at[2] + sp[2]); s.target.position.set(...at); S.add(s, s.target);
  s.castShadow = true; s.shadow.mapSize.set(4096, 4096); const b = o.box ?? 22; Object.assign(s.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: .5, far: 160 }); s.shadow.bias = -.0004; s.shadow.normalBias = .03; s.shadow.radius = 3;
  if (o.fog) S.fog = new THREE.Fog(o.fogc || bot, ...o.fog);
  S.userData.exp = o.exp ?? 1;
}
export function clouds(S, n = 14, seed = 4, y = 60, z = -220) { const r = rng(seed), m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#dfeeff', emissiveIntensity: .45, roughness: 1, fog: false }); for (let i = 0; i < n; i++) { const g = G(S, (r() - .5) * 420, y + r() * 90, z - r() * 120); for (let k = 0; k < 6; k++) { const q = sph(7 + r() * 9, m, (k - 2.5) * 9, r() * 5, r() * 5, g, 14); q.castShadow = false; q.scale.y = .6; } } }
export function inst(geo, mat, list, p, cast = true) { const I = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((e, i) => { o.position.set(...e.p); o.rotation.set(...(e.r || [0, 0, 0])); const s = e.s ?? 1; Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); I.setMatrixAt(i, o.matrix); if (e.c) I.setColorAt(i, c.set(e.c)); }); I.castShadow = cast; I.receiveShadow = true; I.frustumCulled = false; p.add(I); return I; }
export function grass(p, x0, x1, z0, z1, n, h = .7, seed = 3, skip) { const r = rng(seed), L = []; const C = ['#4fa32f', '#63b83a', '#3f8f2a', '#7cc648']; for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (skip && skip(x, z)) continue; const k = .6 + r() * .8; L.push({ p: [x, h * k / 2, z], r: [(r() - .5) * .5, r() * 6, (r() - .5) * .5], s: [1, k, 1], c: C[r() * 4 | 0] }); } inst(new THREE.ConeGeometry(.07, h, 3), new THREE.MeshStandardMaterial({ roughness: .8 }), L, p, false); }
export function tree(p, x, z, s = 1, seed = 1, c = ['#3f9a35', '#57b244', '#2f7f2c']) { const g = G(p, x, 0, z); g.scale.setScalar(s); const r = rng(seed); cyl(.35, .6, 5, M('#6b4a2e', { roughness: .9 }), 0, 2.5, 0, g, 9); const L = []; for (let i = 0; i < 170; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1), q = 2.6 + r() * .7; L.push({ p: [Math.sin(b) * Math.cos(a) * q * 1.15, 6.6 + Math.cos(b) * q * .85, Math.sin(b) * Math.sin(a) * q * 1.1], r: [r() * 6, r() * 6, 0], s: .55 + r() * .5, c: c[r() * 3 | 0] }); } inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .85, flatShading: true }), L, g); sph(2.6, M(c[2]), 0, 6.6, 0, g); return g; }
export function person(p, preset, x, y, z, yaw, o = {}) { const c = makeCharacter({ preset, ...(o.spec || {}) }, preset); c.root.position.set(x, y, z); c.root.rotation.y = yaw; c.root.scale.setScalar(o.s ?? 1); applyFace(c, o.expr || 'smile', { mouthOpen: !!o.talk });
  const a = (g, v) => v && g.rotation.set(v[0], v[1] || 0, v[2] || 0); a(c.armL, o.L || [0, 0, .06]); a(c.armR, o.R || [0, 0, -.06]); a(c.legL, o.lL); a(c.legR, o.lR); a(c.neck, o.neck); a(c.upper, o.up); p.add(c.root); return c; }
export function rain(S, n, bx, seed = 5, c = '#dcefff', op = .5) { const r = rng(seed), L = []; for (let i = 0; i < n; i++) L.push({ p: [bx[0] + r() * (bx[1] - bx[0]), bx[2] + r() * (bx[3] - bx[2]), bx[4] + r() * (bx[5] - bx[4])], r: [0, 0, .1], s: [1, .6 + r(), 1] }); inst(new THREE.CylinderGeometry(.018, .018, 1.5, 4), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }), L, S, false); }
export const glow = (c, i = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });
export function halo(p, c, s, x, y, z, op = .8, over = false) { const t = canvasTex(128, 128, g => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }); const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: !over })); q.scale.setScalar(s); q.position.set(x, y, z); p.add(q); return q; }
export function puff(p, x, y, z, n, sz, c = '#ffffff', op = .5, seed = 2, spread = [1, 1, 1], over = false) { const t = canvasTex(128, 128, g => { const l = g.createRadialGradient(64, 64, 4, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); }); const r = rng(seed); for (let i = 0; i < n; i++) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: c, transparent: true, opacity: op * (.5 + r() * .5), depthWrite: false, depthTest: !over })); q.scale.setScalar(sz * (.6 + r())); q.position.set(x + (r() - .5) * spread[0], y + r() * spread[1], z + (r() - .5) * spread[2]); p.add(q); } }
export const tube = (pts, r, m, p, seg = 80) => { const o = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), seg, r, 10), m); if (p) p.add(o); return o; };
export async function shoot(fn) {
  const S = new THREE.Scene(); const o = fn(S); const C = new THREE.PerspectiveCamera(o.fov || 40, W / H, .05, 2000); C.position.set(...o.cam); C.up.set(Math.sin(o.roll || 0), Math.cos(o.roll || 0), 0); C.lookAt(...o.look);
  R.toneMappingExposure = S.userData.exp ?? 1; R.render(S, C);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(R.domElement, 0, 0);
  if (o.cap) { g.font = "900 66px 'BS Black'"; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(o.cap, W / 2, 1470); g.fillStyle = '#fff'; g.fillText(o.cap, W / 2, 1470); }
  S.traverse(m => { m.geometry?.dispose?.(); }); S.environment?.dispose?.();
  return c.toDataURL('image/jpeg', .92);
}
