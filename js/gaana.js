// "Gaane ka raaz" in the tile-voxel look of the Tujhse Naraaz reel. window.API.frame(i, job): job.shots mode renders shot k = i, local time job.at[k]
import { THREE, PI, clamp, lerp, ss, outCubic, rng, gridMat, mat, glow, mesh, box, grp, vox, rb, canvasTex, sky, halo, motes, makeChar } from './lib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
await document.fonts.load('900 80px Ink');
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const cam = new THREE.PerspectiveCamera(42, 9 / 16, .1, 120);
const look = (p, l, fov = 42) => { cam.position.set(...p); cam.fov = fov; cam.lookAt(...l); cam.updateProjectionMatrix(); };
const point = (s, c, i, x, y, z, d = 9) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); s.add(l); return l; };
const sun = (s, c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); Object.assign(l.shadow.camera, { left: -9, right: 9, top: 11, bottom: -7, near: .5, far: 40 }); l.shadow.bias = -.0006; l.shadow.normalBias = .03; s.add(l); return l; };

/* ---------- props ---------- */
function lantern(s, x, y, z, k = 1, i = 9, drop = .9) {
  const g = grp(s, x, y, z); g.scale.setScalar(k); box(g, .04, drop, .04, '#2a1c1c', 0, .42 + drop / 2, 0, .05);
  vox(g, .06, [-.42, .42, -.48, .54, -.42, .42], (a, b, c) => { const r = Math.max(Math.abs(a), Math.abs(c)); if (b > .3) return r < .4 - (b - .3) * 1.5 ? '#5a3418' : null; if (b < -.36) return r < .3 ? '#5a3418' : null; if (r > .24 && r < .3 && Math.min(Math.abs(a), Math.abs(c)) > .2) return '#6e431f'; return null; });
  mesh(new THREE.BoxGeometry(.4, .56, .4), glow('#ffb347', 2.3), 0, -.04, 0, g, false); halo(s, 3.4 * k, '#ff9a3c', .55, x, y, z + .1); halo(s, 1.4 * k, '#ffd9a0', .6, x, y, z + .15); if (i) point(s, '#ffa04a', i, x, y - .1, z + .5, 10);
}
function bulbs(s, a, b, sag, n, cols = ['#ffcf6b', '#ff8a5a', '#ffe9b0']) { for (let i = 0; i <= n; i++) { const u = i / n, p = a.map((v, k) => lerp(v, b[k], u)); p[1] -= sag * 4 * u * (1 - u); mesh(new THREE.BoxGeometry(.11, .14, .11), glow(cols[i % cols.length], 2.1), ...p, s, false); if (i % 2 === 0) halo(s, .75, cols[i % cols.length], .45, ...p); if (i < n) { const v = (i + 1) / n, q = a.map((w, k) => lerp(w, b[k], v)); q[1] -= sag * 4 * v * (1 - v); const m = mesh(new THREE.BoxGeometry(.025, .025, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])), glow('#20141c', 1), (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + .09, (p[2] + q[2]) / 2, s, false); m.lookAt(q[0], q[1] + .09, q[2]); } } }
function garland(s, a, b, sag, n) { const r = rng(4); for (let i = 0; i <= n; i++) { const u = i / n, p = a.map((v, k) => lerp(v, b[k], u)); p[1] -= sag * 4 * u * (1 - u); const m = box(s, .2, .2, .2, ['#ff9a1f', '#ffc21f', '#ff7a12'][i % 3], ...p, .07); m.rotation.set(r() * 3, r() * 3, 0); } }
function win(s, x, y, z, ry, lit = 1, c = '#2f6f78') { const g = grp(s, x, y, z); g.rotation.y = ry; box(g, 1.5, 2.0, .16, '#e9cf9c', 0, 0, .02, .1); mesh(new THREE.PlaneGeometry(1.14, 1.64), glow(lit ? '#ffb04d' : '#1a2348', lit ? 1.25 : 1), 0, 0, .12, g, false); for (const q of [-.28, 0, .28]) box(g, .05, 1.64, .05, '#3a2420', q, 0, .15, .05); box(g, 1.2, .05, .05, '#3a2420', 0, 0, .15, .05); for (const q of [-1, 1]) { const h = box(g, .58, 1.76, .08, c, q * 1.0, 0, .22, .1); h.rotation.y = q * -.35; } box(g, 1.8, .14, .42, '#c98a5a', 0, -1.06, .2, .1); if (lit) halo(g, 3.2, '#ff9a3c', .3, 0, 0, .3); }
function door(s, x, z, ry, c = '#8a2f2a') { const g = grp(s, x, 0, z); g.rotation.y = ry; box(g, 2.1, 3.5, .2, '#e2b87c', 0, 1.75, 0, .1); for (const q of [-1, 1]) { box(g, .8, 3.0, .12, c, q * .42, 1.5, .1, .1); box(g, .1, .1, .1, '#e8b84a', q * .1, 1.5, .2, .05); } box(g, 2.5, .2, 1.0, '#a8644a', 0, 3.6, .4, .1); box(g, 2.3, .16, .8, '#9a7a70', 0, .08, .5, .1); }
function wordVox(s, text, width, y, z, c1, c2, o = {}) {
  const rows = o.rows || 26, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); g.font = `900 ${rows}px Ink`; const w = Math.ceil(g.measureText(text).width) + 4, h = Math.ceil(rows * 1.15); cv.width = w; cv.height = h; g.font = `900 ${rows}px Ink`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 2, h / 2); const d = g.getImageData(0, 0, w, h).data, vs = width / w;
  const im = vox(s, vs, [-w * vs / 2, w * vs / 2, -h * vs / 2, h * vs / 2, 0, vs * 3], (a, b, e, i, j, k) => { const px = i + Math.round(w / 2), py = h - 1 - (j + Math.round(h / 2)); return d[(py * w + px) * 4 + 3] > 120 ? (k === 2 ? c1 : c2) : null; }, o.x || 0, y, z, { mat: gridMat({ color: '#ffffff', jit: .05, emissive: new THREE.Color(c1), emissiveIntensity: o.em ?? .55, roughness: .4 }) }); return im;
}
function umbrella(s, x, y, z, k = 1, stick = 2.3) {
  const g = grp(s, x, y, z); g.scale.setScalar(k);
  vox(g, .06, [-1.75, 1.75, -.35, .95, -1.75, 1.75], (a, b, c) => { const r = Math.hypot(a, c), th = Math.atan2(c, a), sc = .1 * Math.abs(Math.sin(th * 4)); const R0 = 1.7, h = .9 * Math.sqrt(Math.max(0, 1 - (r / R0) ** 2)) - .12 + (r > 1.3 ? sc * (r - 1.3) * 2 : 0); if (r > R0 || b > h || b < h - .13) return null; return Math.abs(Math.sin(th * 4)) < .1 ? '#3d4660' : '#232a40'; });
  box(g, .07, stick + .9, .07, '#8a6a4a', 0, .85 - (stick + .9) / 2, 0, .06); box(g, .09, .28, .09, '#c9a05a', 0, .98, 0, .06); box(g, .1, .42, .12, '#6a3a1e', 0, .75 - stick, .02, .06); box(g, .1, .1, .32, '#6a3a1e', 0, .52 - stick, .12, .06); return g;
}
function rain(s, n, b, op = .5, seed = 3) { const r = rng(seed), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.014, .5, .014), new THREE.MeshBasicMaterial({ color: '#a9c6ff', transparent: true, opacity: op, depthWrite: false }), n), a = [...Array(n)].map(() => [r(), r(), r(), .8 + r() * .5]), M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -.12)), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1); im.frustumCulled = false; s.add(im);
  const sp = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glow('#9db8f0', .9), 90), q = [...Array(90)].map(() => [r(), r(), r()]); sp.frustumCulled = false; s.add(sp);
  return t => { a.forEach((o, i) => { const u = (o[1] + t * 1.5 * o[3]) % 1; im.setMatrixAt(i, M.compose(V.set(b[0] + b[3] * o[0] - u * .9, b[1] + b[4] * (1 - u), b[2] + b[5] * o[2]), Q, S.set(1, 1, 1))); }); im.instanceMatrix.needsUpdate = true;
    q.forEach((o, i) => { const u = (o[2] + t * 2.4) % 1, d = i % 3 - 1; sp.setMatrixAt(i, M.compose(V.set(b[0] + b[3] * o[0] + d * u * .16, .03 + .22 * Math.sin(u * PI), b[2] + b[5] * o[1]), Q, S.setScalar(.045 * (1 - u)))); }); sp.instanceMatrix.needsUpdate = true; };
}
const streak = (s, x, z, c, op = .4, w = .9, l = 5) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: streakTex(), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(x, .03, z + l / 2 - .3); s.add(m); };
let stx; const streakTex = () => stx ||= canvasTex(64, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs(x / w - .5) * 2, v = y / h, rip = .65 + .35 * Math.sin(Math.floor(y / 9) * 2.3), a = Math.pow(1 - u, 1.6) * Math.pow(1 - v, 1.2) * rip; im.data.set([255, 255, 255, a * 255], (y * w + x) * 4); } g.putImageData(im, 0, 0); });
/* narrow old lane, running away from the camera */
function gali(s, o = {}) {
  const wet = o.wet !== false; const gm = gridMat({ color: wet ? '#4a4468' : '#9a6a58', roughness: wet ? .28 : .7, metalness: wet ? .25 : 0, jit: .2 }); box(s, 14, .4, 40, gm, 0, -.2, -12, .42);
  const cs = o.walls || ['#a8506a', '#3f7f8a', '#b9743f', '#6a5aa0', '#a8506a', '#3f7f8a'];
  for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const c = cs[(i + (q > 0 ? 3 : 0)) % cs.length], z = 1.6 - i * 5.2, h = 7.4 + ((i * 3 + (q > 0 ? 1 : 0)) % 3) * 1.3, x = q * (4.35 + (i % 2) * .25);
    box(s, 1.2, h, 5.2, gridMat({ color: c, patch: '#9a4630', patchAmt: .3, jit: .13 }), x, h / 2, z, .13); box(s, 1.6, .24, 5.3, '#d9a066', x, h, z, .12); const f = x - q * .66, ry = -q * PI / 2;
    win(s, f, 5.0, z + .9, ry, (i + (q > 0)) % 2 === 0); if (i % 2 === (q > 0 ? 1 : 0)) door(s, f, z - .4, ry, i ? '#2f6f78' : '#8a2f2a'); else win(s, f, 2.1, z - .7, ry, 1, '#8a4a2a'); }
  const end = -17; box(s, 12, 6.5, 1, gridMat({ color: '#5a4a8a', patch: '#8a4030', patchAmt: .25 }), 0, 3.2, end, .16); win(s, 0, 4.0, end + .55, 0, 1);
}
function nightEnv(s) { s.background = sky([[0, '#070a24'], [.45, '#1b2260'], [.75, '#4a3a86'], [1, '#8a4a7a']]); s.fog = new THREE.FogExp2('#2c2a62', .034); s.add(new THREE.HemisphereLight('#8f9cff', '#6a3f5c', 1.15)); sun(s, '#a9b8ff', 1.25, -4, 9, 7); }
function warmEnv(s) { s.background = sky([[0, '#2a1a5a'], [.4, '#7a3a86'], [.72, '#f0785a'], [1, '#ffc27a']]); s.fog = new THREE.FogExp2('#a8506a', .022); s.add(new THREE.HemisphereLight('#ffd0c0', '#8a4a4c', 1.3)); sun(s, '#ffc890', 2.1, -5, 8, 8); }

/* ---------- people (original designs) ---------- */
const MAN = { shirt: '#39415f', long: 1, pants: '#2a3048', boots: '#1a1418', collar: '#f4efe4', stache: 1 }, LADY = { saree: '#f1ece2', border: '#3f62b8', blouse: '#3f62b8', lashes: 1, bindi: 1, lips: '#a8343c', skin: '#e0b080', skin2: '#d5a273', boots: '#444' };
const K = [{ shirt: '#f2b51f', hood: '#f2b51f', hood2: '#e0a214' }, { shirt: '#e0393a', hood: '#e0393a', hood2: '#c92c30', lashes: 1 }, { shirt: '#2f86e0', hood: '#2f86e0', hood2: '#2473c8' }].map(o => ({ ...o, long: 1, pants: o.shirt, boots: '#1f2238', head: 1.12, skin: '#dba878', skin2: '#cf9b6a' }));
const LAUNG = { shirt: '#8a4524', long: 1, pants: '#f1e4c8', boots: '#4a2414', collar: '#6b3218', stache: 1, beard: 1, hat: 'pagdi', hatC: '#7a3416', hatC2: '#a0501f' }, LAACHI = { saree: '#3f9a45', border: '#f5c542', blouse: '#2f7f3a', lashes: 1, bindi: 1, sindoor: 1, lips: '#b8323c', skin: '#e0b080', skin2: '#d5a273' };
const put = (s, o, x, z, ry = 0, sc = 1, y = 0) => { const c = makeChar({ ...o, scale: sc }); c.root.position.set(x, y, z); c.root.rotation.y = ry; s.add(c.root); return c; };

const SHOTS = [
  s => { // 1 one umbrella, two people
    nightEnv(s); gali(s); lantern(s, -2.55, 5.5, -1.2, 1.1, 14); lantern(s, 2.6, 5.9, -5.5, 1, 9); lantern(s, -2.5, 6, -10.5, .9, 7); bulbs(s, [-3.6, 7.2, -3], [3.6, 7.6, -4], .5, 16);
    streak(s, -2.3, -1, '#ff9a3c', .5); streak(s, 2.3, -5.2, '#ff9a3c', .5, 1.2, 6); streak(s, 0, -9, '#ffb86a', .4, 1.5, 7); const m = put(s, MAN, -.78, 1, .42), l = put(s, LADY, .78, 1, -.42, .95); m.pose({ aR: [-1.35, -.12, -1.0], aL: [.1, .08, -.2], head: [0, .22, 0] }); l.pose({ aL: [-.95, -.1, -1.2], aR: [-.2, .1, -.5], head: [-.08, -.25, 0] }); l.face('happy'); umbrella(s, .02, 3.55, 1.45, 1.05, 2.1); point(s, '#ffc48a', 16, .2, 3.0, 4.6, 8);
    const r = rain(s, 700, [-6, 0, -9, 13, 9, 15]); return t => { r(t); look([lerp(.5, .3, t / 3), 1.7, lerp(9.6, 9.0, t / 3)], [0, 2.55, 0], 44); };
  },
  s => { // 2 three children cross the frame, the couple watches
    nightEnv(s); gali(s); lantern(s, -2.55, 5.5, -1.8, 1.1, 14); lantern(s, 2.6, 5.7, -6, 1, 9); bulbs(s, [-3.6, 7.0, -2.6], [3.6, 7.4, -3.4], .5, 16); streak(s, -2.2, -1.6, '#ff9a3c', .5); streak(s, 2.3, -5.6, '#ff9a3c', .5, 1.2, 6);
    const m = put(s, MAN, -.75, -4.2, .15), l = put(s, LADY, .75, -4.2, -.15, .95); m.pose({ aR: [-1.35, -.12, -1.0], aL: [0, .08, -.2] }); l.pose({ aL: [-.5, 0, -.9], aR: [-1.5, .1, -.1] }); umbrella(s, .02, 3.5, -3.8, 1.05, 2.1);
    const k = K.map((o, i) => put(s, o, [-1.62, .12, 1.62][i], 2.2 + [0, .12, .3][i], [.1, 0, -.12][i], [.86, .74, .56][i])); k[0].face('happy'); k[1].face('smile'); k[2].face('soft'); point(s, '#ffc48a', 17, 0, 2.6, 5.6, 8);
    const r = rain(s, 700, [-6, 0, -9, 13, 9, 14]); return t => { r(t); k.forEach((c, i) => c.pose({ walk: t * 7 + i * 2, aL: [.15, .32, -.1], aR: [.15, .32, -.1], head: [0, [.12, 0, -.12][i], 0] })); look([.25, 1.35, 9.4], [0, 2.05, 0], 42); };
  },
  s => { // 3 the smallest one cries, she bends down with chocolate
    nightEnv(s); gali(s); lantern(s, 2.5, 4.7, -2.2, 1.2, 15); lantern(s, -2.5, 5.6, -7, 1, 8); streak(s, 2.2, -2, '#ff9a3c', .5); const k = put(s, K[2], -.85, 1.5, .55, .78), l = put(s, LADY, .95, .9, -.75, .98); k.face('cry'); k.tear(3); k.pose({ aL: [-.3, .15, -.9], aR: [-1.0, -.1, -.7], head: [-.12, .1, 0] });
    l.face('happy'); l.pose({ body: [.3, 0, 0], aL: [-1.35, -.05, -.35], aR: [-.5, .1, -1.0], head: [.05, -.05, .1] }); const c = grp(s, .02, 1.72, 1.95); c.rotation.set(.3, .3, .25); box(c, .5, .72, .1, '#6b3318', 0, 0, 0, .12); box(c, .54, .36, .13, '#d8323a', 0, -.2, 0, .06); box(c, .56, .06, .14, '#f3c94a', 0, -.02, 0, .06); halo(s, 1.6, '#ffce7a', .5, .02, 1.75, 2.1); point(s, '#ffc48a', 17, .3, 2.6, 5, 8);
    const r = rain(s, 600, [-6, 0, -8, 13, 8, 12], .42); return t => { r(t); look([-.1, 1.75, lerp(7.6, 7.0, t / 3)], [.05, 1.95, 0], 42); };
  },
  s => { // 4 the umbrella is still there; the three walk on as light
    nightEnv(s); gali(s); lantern(s, -2.55, 5.4, -1.2, 1.1, 14); lantern(s, 2.6, 5.9, -5.5, 1, 9); lantern(s, -2.5, 6, -10.5, .9, 7); streak(s, -2.3, -1, '#ff9a3c', .5); streak(s, 0, -4, '#ffcf8a', .55, 2.6, 7);
    const u = umbrella(s, 1.35, 1.05, 2.5, .9, 2.1); u.rotation.set(.25, .4, -1.12); K.forEach((o, i) => { const c = put(s, o, [-1.25, 0, 1.12][i], -2.6 + i * .15, PI, [.86, .74, .56][i]); c.pose({ walk: 1.2 + i * 2, aL: [0, .32, 0], aR: [0, .32, 0] }); const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc163').multiplyScalar(1.15), transparent: true, opacity: .78 }); c.root.traverse(q => { if (q.isMesh) { q.material = gm; q.castShadow = false; } }); halo(s, 3.0, '#ffb04d', .55, [-1.25, 0, 1.12][i], 1.4, -2.9); });
    point(s, '#ffc163', 14, 0, 1.6, -1.6, 9); wordVox(s, 'NISHANIYAN', 4.2, 4.35, -1.4, '#ffd98a', '#c97a2a'); const mo = motes(s, 110, [-3, .2, -5, 6, 6, 7], '#ffd48a', .06, 5, 1.5), r = rain(s, 450, [-6, 0, -9, 13, 9, 14], .34); return t => { r(t); mo(t); look([.1, 1.5, lerp(9.0, 8.5, t / 3)], [0, 2.6, 0], 43); };
  },
  s => { // 5 strangers in one house: wedding lights, a door between them
    warmEnv(s); gali(s, { wet: false, walls: ['#d9707a', '#3f9a96', '#e09a48', '#8a6ac0', '#d9707a', '#3f9a96'] }); lantern(s, -2.55, 5.6, -1.2, 1.1, 9); lantern(s, 2.55, 5.6, -1.2, 1.1, 9); for (let i = 0; i < 3; i++) { bulbs(s, [-3.6, 7.4 + i * .3, -.5 - i * 3], [3.6, 7.4 + i * .3, -.5 - i * 3], .9, 18); garland(s, [-3.6, 6.7 + i * .3, -1.4 - i * 3], [3.6, 6.7 + i * .3, -1.4 - i * 3], .8, 34); }
    const a = put(s, LAUNG, -1.4, 1, .95), b = put(s, LAACHI, 1.35, 1, -.75, .95); a.face('soft'); a.pose({ aR: [-1.5, -.2, -.9], aL: [0, .08, -.3], head: [.05, -.15, 0] }); b.face('happy'); b.pose({ aR: [-.4, .35, -1.6], aL: [-.35, .12, -.9], head: [-.05, .1, .08] });
    for (const [i, c] of ['#ff5a6a', '#ffc21f', '#ff5a6a'].entries()) box(s, .2, .2, .2, c, -.62 + (i - 1) * .16, 2.35 + (i % 2) * .12, 2.0, .07); box(s, .06, .5, .06, '#3f8a3a', -.62, 2.05, 2.0, .06); point(s, '#ffd0a0', 9, 0, 3, 5.2, 9); const mo = motes(s, 80, [-4, .5, -5, 8, 7, 8], '#ffd48a', .06, 5, 1.3); return t => { mo(t); look([lerp(-.3, .2, t / 3), 1.6, 9.2], [0, 2.75, 0], 43); };
  },
  s => { // 6 one glass of chai: clove and cardamom fall in together
    s.background = sky([[0, '#2a1438'], [.55, '#6b2a3c'], [1, '#c96a3a']]); s.fog = new THREE.FogExp2('#5a2434', .03); s.add(new THREE.HemisphereLight('#ffcfb0', '#7a3a34', 1.1)); sun(s, '#ffcf9a', 2.2, -5, 9, 7); box(s, 16, .5, 14, '#8a4a2c', 0, -.25, -1, .3); box(s, 16, 12, .6, gridMat({ color: '#3f7f7a', patch: '#9a4630', patchAmt: .28 }), 0, 6, -5.5, .2); win(s, -2.6, 6.2, -5.1, 0, 1, '#8a4a2a'); lantern(s, 2.3, 7.2, -3.2, 1.2, 14);
    vox(s, .09, [-1.8, 1.8, 0, 2.7, -1.8, 1.8], (x, y, z, i, j) => { const r = Math.hypot(x, z), o = 1.12 + y * .2 + (y > 2.4 ? .08 : 0); if (r > o || (r < o - .2 && y > .2 && y < 2.2)) return null; if (r < o - .2 && y > .2) return y < 2.32 ? (Math.sin(x * 5 + z * 3) > .72 ? '#d9925a' : '#b8683a') : null; return j % 9 < 2 ? '#a34a26' : '#c4622f'; }, 0, 0, 0);
    const a = put(s, LAUNG, -1.72, -1.1, .5, .98, .95), b = put(s, LAACHI, 1.72, -1.1, -.5, .94, .95); a.face('happy'); b.face('happy'); a.pose({ aR: [-1.5, 0, -.4], aL: [-.2, .1, -.4], head: [.12, .1, 0] }); b.pose({ aL: [-1.5, 0, -.4], aR: [-.2, .1, -.4], head: [.12, -.1, 0] }); box(s, 1.8, .95, 1.6, '#7a3f66', -1.8, .47, -1.1, .15); box(s, 1.8, .95, 1.6, '#7a3f66', 1.8, .47, -1.1, .15);
    const lg = grp(s, -.55, 4.55, .7); lg.scale.setScalar(.95); vox(lg, .06, [-.5, .5, -1, .7, -.5, .5], (x, y, z) => { const r = Math.hypot(x, z); if (Math.hypot(x, y - .42, z) < .21) return '#a8602e'; if (y > .02 && y < .42 && r < .2 + y * .7 && (Math.abs(x) < .1 || Math.abs(z) < .1) && r > .1) return '#5a2a14'; if (y <= .12 && y > -.85) return r < .17 - (y < -.5 ? (-.5 - y) * .25 : 0) ? '#6b3218' : null; return null; }); const el = grp(s, .62, 4.3, .8); vox(el, .06, [-.5, .5, -.8, .8, -.5, .5], (x, y, z) => { const r = Math.hypot(x, z), R0 = .36 * Math.sqrt(Math.max(0, 1 - (y / .68) ** 2)) + .02 * Math.cos(Math.atan2(z, x) * 6); return r < R0 && Math.abs(y) < .7 ? (Math.abs(Math.cos(Math.atan2(z, x) * 3)) < .25 ? '#6fa03a' : '#9ccf5a') : null; }); halo(s, 3, '#ffd08a', .35, 0, 4.4, .3);
    const st = [...Array(16)].map((_, i) => halo(s, 1, '#fff0e0', .1, 0, 3, 0)); point(s, '#ffd0a0', 13, 0, 3.6, 5.4, 9); const mo = motes(s, 60, [-4, .8, -4, 8, 7, 7], '#ffd48a', .055, 5, 1.3);
    return t => { mo(t); lg.rotation.set(.4 + t, t * .8, .35); el.rotation.set(.3, t * .7, -.4 - t * .6); lg.position.y = 4.7 - t * .25; el.position.y = 4.4 - t * .25; st.forEach((h, i) => { const u = (i / 16 + t * .2) % 1; h.position.set(Math.sin(i * 2.4 + u * 5) * .5, 2.5 + u * 3.2, -.2 + Math.cos(i * 1.7) * .4); h.scale.setScalar(.7 + u * 1.5); h.material.opacity = .16 * Math.sin(u * PI); }); look([0, 4.4, lerp(10.2, 9.7, t / 3)], [0, 2.95, 0], 42); };
  },
];
const CAPS = ['Par iski ek line…', '*Teen bachche,* baarish mein', 'Nargis ne *chocolate* di', 'Log chale gaye…', 'Chalo, *ajnabi* ban jaate hain', 'Ek hi *chai* mein'];
function caption(g, w, h, txt) { const fs = w * .066; g.font = `900 ${fs}px Ink`; g.textAlign = 'left'; g.lineJoin = 'round'; const parts = txt.split('*').map((s, i) => [s, i % 2]), tot = parts.reduce((a, p) => a + g.measureText(p[0]).width, 0), k = Math.min(1, w * .84 / tot); g.font = `900 ${fs * k}px Ink`; let x = (w - tot * k) / 2; const y = h * .735; for (const [s, hi] of parts) { g.lineWidth = fs * .2; g.strokeStyle = 'rgba(18,8,20,.92)'; g.strokeText(s, x, y); g.fillStyle = hi ? '#ffd23f' : '#fffaf0'; g.fillText(s, x, y); x += g.measureText(s).width; } }
const cache = {}; const cv = document.createElement('canvas'), g = cv.getContext('2d'); let comp, rp, W0;
function frame(i, job) {
  const w = job.w, h = job.h; if (!comp || W0 !== w) { W0 = w; R.setSize(w, h, false); cv.width = w; cv.height = h; const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); comp = new EffectComposer(R, rt); rp = new RenderPass(new THREE.Scene(), cam); comp.addPass(rp); comp.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .42, .55, .92)); comp.addPass(new OutputPass()); }
  if (!cache[i]) { const s = new THREE.Scene(); cache[i] = { s, up: SHOTS[i](s) }; } const { s, up } = cache[i]; up((job.at || [])[i] ?? 1.2); rp.scene = s; s.updateMatrixWorld(true); comp.render(); g.drawImage(R.domElement, 0, 0);
  const v = g.createRadialGradient(w / 2, h * .46, h * .3, w / 2, h * .5, h * .68); v.addColorStop(0, 'rgba(10,4,20,0)'); v.addColorStop(1, 'rgba(10,4,20,.5)'); g.fillStyle = v; g.fillRect(0, 0, w, h); if (CAPS[i]) caption(g, w, h, CAPS[i]); return cv.toDataURL('image/jpeg', .94);
}
window.API = { frame }; window.READY = true;
