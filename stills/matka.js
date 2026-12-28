import { THREE, M, mesh, box, cyl, sph, rng, canvasTex, noiseFill, rb, glass, water, G, light, clouds, inst, grass, tree, person, rain, glow, halo, puff, tube } from '/x/lib.js';
const PROF = [[0, 0], [.55, .02], [1.0, .3], [1.32, .85], [1.38, 1.35], [1.2, 1.85], [.82, 2.2], [.6, 2.36], [.6, 2.55], [.8, 2.72]];
const V2 = a => a.map(p => new THREE.Vector2(...p));
const smoothProf = (off = 0, n = 60, y1 = 1) => { const c = new THREE.SplineCurve(V2(PROF)); return c.getPoints(n).filter(p => p.y <= 2.72 * y1).map(p => new THREE.Vector2(Math.max(.001, p.x - off), off ? Math.max(p.y, off) : p.y)); };
const clayT = () => canvasTex(1024, 512, (g, w, h) => { noiseFill('#c8653a', 34, 9, 60)(g, w, h); });
const bandT = () => canvasTex(1024, 512, (g, w, h) => { noiseFill('#c4623a', 26, 9, 60)(g, w, h); g.fillStyle = '#f6ead2'; for (const y of [.36, .42]) g.fillRect(0, h * y, w, 7); for (let i = 0; i < 32; i++) { const x = i * 32; g.beginPath(); g.moveTo(x, h * .41); g.lineTo(x + 16, h * .37); g.lineTo(x + 32, h * .41); g.lineWidth = 4; g.strokeStyle = '#f6ead2'; g.stroke(); } });
function matka(p, x, y, z, o = {}) {
  const g = G(p, x, y, z); g.scale.setScalar(o.s || 1); const cut = o.cut || 0, st = Math.PI * (o.dir ?? 0) + cut / 2, len = Math.PI * 2 - cut;
  const mat = o.mat || new THREE.MeshStandardMaterial({ map: bandT(), roughness: .85, side: THREE.DoubleSide }), inn = new THREE.MeshStandardMaterial({ map: clayT(), roughness: .95, side: THREE.DoubleSide });
  g.add(mesh(new THREE.LatheGeometry(smoothProf(), 72, st, len), mat));
  if (o.coat) { const k = mesh(new THREE.LatheGeometry(smoothProf().map(p => new THREE.Vector2(p.x + .13, p.y - (p.y < .3 ? .1 : 0))), 72, st, len), o.coat); g.add(k); const ks = new THREE.Shape([...smoothProf().map(p => new THREE.Vector2(p.x + .13, p.y - (p.y < .3 ? .1 : 0))), ...smoothProf().reverse()]); for (const e of [st, st + len]) { const f = mesh(new THREE.ShapeGeometry(ks), o.coat); f.rotation.y = e - Math.PI / 2; g.add(f); } }
  if (cut) { const T = .2; g.add(mesh(new THREE.LatheGeometry(smoothProf(T), 72, st, len), inn));
    const a = smoothProf(), b = smoothProf(T).reverse(), sh = new THREE.Shape([...a, ...b]); for (const e of [st, st + len]) { const f = mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: '#e08a58', roughness: .9, side: THREE.DoubleSide })); f.rotation.y = e - Math.PI / 2; g.add(f); }
    const wp = smoothProf(T + .01, 60, .78); wp.push(new THREE.Vector2(.001, wp[wp.length - 1].y)); const wg = new THREE.LatheGeometry(wp, 72, st, len); 
    const top = new THREE.Color(o.wt || '#ff6a3c'), bot = new THREE.Color(o.wb || '#1f8dff');
    const colr = geo => { const P = geo.attributes.position, C = []; const c = new THREE.Color(); for (let i = 0; i < P.count; i++) { c.copy(bot).lerp(top, THREE.MathUtils.smoothstep(P.getY(i), .5, 2.1)); C.push(c.r, c.g, c.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return geo; };
    const wm = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .12, clearcoat: 1, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0 });
    g.add(mesh(colr(wg), wm)); const ws = new THREE.Shape([...wp, new THREE.Vector2(.001, wp[0].y)]); for (const e of [st, st + len]) { const f = mesh(colr(new THREE.ShapeGeometry(ws, 20)), wm, false); f.rotation.y = e - Math.PI / 2; g.add(f); } }
  if (o.beads) { const r = rng(7), L = [], pr = smoothProf(); for (let i = 0; i < o.beads; i++) { const q = pr[8 + r() * 34 | 0], a = r() * 6.28; if (cut) { let d = ((a - st) % 6.283 + 6.283) % 6.283; if (d > len) continue; } L.push({ p: [Math.sin(a) * q.x, q.y, Math.cos(a) * q.x], s: [.03 + r() * .035, .04 + r() * .05, .03 + r() * .035] }); } inst(new THREE.SphereGeometry(1, 10, 8), water('#bfe6ff', .9), L, g, false); }
  return g; }
function stand(p, x, z, h = 1.8) { const w = M('#7a4a26', { roughness: .8 }); const g = G(p, x, 0, z); cyl(1.25, 1.25, .16, w, 0, h, 0, g, 28); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; const l = cyl(.12, .14, h, w, Math.cos(a) * .95, h / 2, Math.sin(a) * .95, g, 8); l.castShadow = true; } const t = mesh(new THREE.TorusGeometry(.72, .16, 10, 28), M('#d8b56a', { roughness: .95 })); t.rotation.x = Math.PI / 2; t.position.y = h + .18; g.add(t); return h + .2; }
function yard(S, o = {}) {
  const gt = canvasTex(512, 512, (g, w, h) => { noiseFill('#d09a68', 16, 6, 0)(g, w, h); g.strokeStyle = 'rgba(110,60,30,.35)'; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.strokeRect(i * 128, j * 128, 128, 128); }, { repeat: 9 });
  const f = mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: gt, roughness: o.wet ? .15 : .9, metalness: o.wet ? .1 : 0 }), false); f.rotation.x = -Math.PI / 2; S.add(f);
  const wall = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, noiseFill('#f6dfae', 10, 4, 0), { repeat: 3 }), roughness: .95 }), blue = M('#1f78c8', { roughness: .6 }), trim = M('#c8492c', { roughness: .8 });
  box(26, 11, 1, wall, 0, 5.5, -9, S); box(26, 1.4, 1.06, trim, 0, .7, -9, S); box(27, .5, 2, trim, 0, 11.1, -8.7, S);
  box(3.7, 7, .3, M('#8c5a2e'), -4.6, 3.5, -8.45, S); for (const s of [-1, 1]) { box(1.55, 6.4, .2, blue, -4.6 + s * .8, 3.2, -8.25, S); for (const y of [1.6, 4.6]) box(1.0, 2.0, .1, M('#2f92e6'), -4.6 + s * .8, y, -8.13, S); sph(.12, M('#e0b040', { metalness: .8, roughness: .3 }), -4.6 + s * .2, 3.2, -8.05, S); }
  box(3, 3.2, .3, M('#8c5a2e'), 4.6, 5.4, -8.45, S); box(2.5, 2.7, .1, M('#35506e', { roughness: .2 }), 4.6, 5.4, -8.28, S); for (let i = -2; i <= 2; i++) cyl(.06, .06, 2.7, M('#2a2a2a'), 4.6 + i * .5, 5.4, -8.1, S, 8);
  for (const s of [-1, 1]) { box(1, 9, 24, wall, s * 13, 4.5, 2, S); box(1.06, 1.4, 24, trim, s * 13, .7, 2, S); }
  // marigold toran
  const L = [], r = rng(3); for (let i = 0; i < 26; i++) { const t = i / 25; L.push({ p: [-6.7 + t * 4.2, 7.5 - Math.sin(t * Math.PI * 3) ** 2 * .5, -8], s: .2, c: i % 2 ? '#ff9a1f' : '#ffd21f' }); } inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .9 }), L, S);
  // tulsi planter
  const t = G(S, 8.6, 0, -5.6); rb(2, 2.2, 2, .1, M('#e2603a'), 0, 1.1, 0, t); box(2.3, .3, 2.3, M('#fff3d8'), 0, 2.25, 0, t); const K = []; for (let i = 0; i < 90; i++) K.push({ p: [(r() - .5) * 1.5, 2.6 + r() * 1.7, (r() - .5) * 1.5], r: [r() * 6, r() * 6, 0], s: .16 + r() * .2, c: ['#3f9a35', '#2f7f2c', '#6cbf4a'][r() * 3 | 0] }); inst(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }), K, t);
  tree(S, -17, -14, 1.9, 5); tree(S, 16, -17, 2.1, 8);
  if (o.cot) { const c = G(S, ...o.cot); const w = M('#7a4a26'); for (const x of [-2.6, 2.6]) for (const z of [-1.2, 1.2]) cyl(.14, .14, 1.7, w, x, .85, z, c, 10); for (const z of [-1.2, 1.2]) { const b = cyl(.11, .11, 5.4, w, 0, 1.4, z, c, 10); b.rotation.z = Math.PI / 2; } const m = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#c94a34'; g.lineWidth = 6; for (let i = -256; i < 512; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.strokeStyle = g.strokeStyle === '#c94a34' ? '#2f8a7a' : '#c94a34'; } }), roughness: .9 }); const q = box(5.2, .1, 2.4, m, 0, 1.45, 0, c); void q; }
}
const heat = (S, L, s = .2) => L.forEach(p => { sph(s * .75, glow('#ff4a1c', 2.2), ...p, S, 14).castShadow = false; halo(S, 'rgba(255,90,30,.9)', s * 6, ...p, .75); });
const drop = (p, x, y, z, s = .2) => { const g = G(p, x, y, z); const m = water('#5cc0ff', .92); sph(s, m, 0, 0, 0, g, 16); const c = mesh(new THREE.ConeGeometry(s * .9, s * 1.7, 16), m); c.position.y = s * 1.05; g.add(c); return g; };
const hot = { top: '#3d9bea', bot: '#c4e6ff', sc: '#fff0cc', si: 3.6, sun: [-10, 20, 14], fog: [60, 240], ground: '#c98f5c', env: .5 };
export const shots = {
  '1': S => { light(S, hot); clouds(S); yard(S, { cot: [7.6, 0, 1.2] }); const h = stand(S, 0, 0); matka(S, 0, h, 0);
    const N = person(S, 'dadi', -3.2, 0, 0, .6, { L: [-2.39, .295, 0], R: [-.35, 0, -.1], expr: 'softsmile', neck: [.25, 0, 0] });
    const lt = G(S, -.75, 5.5, .2); lt.rotation.z = -1.15; const br = M('#e0a63a', { metalness: .85, roughness: .22 }); lt.add(mesh(new THREE.LatheGeometry(V2([[0, 0], [.5, .05], [.72, .5], [.6, .95], [.36, 1.15], [.52, 1.4]]).length ? new THREE.SplineCurve(V2([[0, 0], [.5, .05], [.72, .5], [.6, .95], [.36, 1.15], [.52, 1.4]])).getPoints(40).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)) : [], 36), new THREE.MeshStandardMaterial({ color: '#e0a63a', metalness: .85, roughness: .22, side: THREE.DoubleSide }))); void br; void N;
    tube([[.45, 5.95, .2], [.55, 5.55, .15], [.42, 5.0, .08], [.15, 4.2, 0], [.1, 3.4, 0]], .15, water('#7cccff', .85), S); const r = rng(2); for (let i = 0; i < 16; i++) sph(.04 + r() * .06, water('#9fdcff', .9), .1 + (r() - .5) * 1.4, 4.75 + r() * .5, (r() - .5) * 1.2, S, 10);
    person(S, 'hero', 3.4, 0, .4, -.6, { s: .8, expr: 'surprised', L: [-.5, 0, .2], R: [-.5, 0, -.2] });
    return { cam: [1.0, 5.2, 21], look: [.1, 4.1, 0], fov: 38, cap: 'Bina bijli ka fridge' }; },
  '2': S => { light(S, { top: '#ffcf9a', bot: '#ffe6c4', si: 3.4, sun: [-6, 10, 14], env: .7, box: 14, ground: '#c98f5c' });
    const curves = [[[-6, 4.6], [-3.6, 4.9], [-2, 3.6], [-.4, 4.2], [1.2, 3.1], [2.6, 3.7], [6, 3.2]], [[-6, .8], [-3.4, .2], [-2.2, 1.3], [-.2, .5], [1.0, -.6], [2.7, .3], [6, 0]], [[-6, -3], [-3.6, -3.4], [-2.1, -2.4], [-.3, -3.6], [1.1, -2.9], [2.8, -3.9], [6, -3.6]]].map(c => new THREE.CatmullRomCurve3(c.map(p => new THREE.Vector3(p[0], p[1], 0))));
    const pts = curves.flatMap(c => c.getPoints(160)); const near = (x, y) => Math.min(...pts.map(p => Math.hypot(p.x - x, p.y - y)));
    box(6.2, 26, 1, M('#5a2412', { roughness: 1 }), 0, 0, -1.6, S); const r = rng(11), L = [], C = ['#c8653a', '#d9784a', '#b9552e', '#e39a68', '#a94a28', '#cf6c40']; for (let i = 0; i < 5200; i++) { const x = (r() - .5) * 6.1, y = (r() - .5) * 22, z = -1.2 + r() * 1.5, d = near(x, y); const s = .2 + r() * .3; if (d < s * .85 + .13) continue; L.push({ p: [x, y, z], r: [r() * 6, r() * 6, r() * 6], s: [s, s * (.7 + r() * .4), s], c: C[r() * 6 | 0] }); } inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), L, S);
    for (const c of curves) { const t = mesh(new THREE.TubeGeometry(c, 160, .25, 12), water('#2fa4ff', .95)); t.position.z = -.25; S.add(t); const e = c.getPointAt(.77); for (const u of [.3, .5, .62]) { const q = c.getPointAt(u); sph(.13, water('#d6f1ff', .95), q.x, q.y, .05, S, 12); } void e; drop(S, 3.35, c.getPointAt(.8).y - .15, .3, .36); }
    const wm = water('#1f8dff', .85); box(6, 26, 2, wm, -6.05, 0, -.4, S); for (let i = 0; i < 26; i++) sph(.06 + r() * .14, water('#d6f1ff', .7), -3.3 - r() * 1.3, (r() - .5) * 15, .7, S, 10);
    return { cam: [.9, -.4, 18.5], look: [0, 0, 0], fov: 41, cap: 'Mitti mein chhote chhed' }; },
  '3': S => { light(S, { ...hot, box: 20 }); clouds(S); yard(S); const h = stand(S, -1.4, 0); const m = matka(S, -1.4, h, 0, { beads: 900 }); void m;
    const r = rng(9); for (let i = 0; i < 34; i++) { const t = r(); drop(S, -.1 + t * 3.0 + r() * .3, 2.8 + t * 2.3 + r() * 1.1, .5 + r() * 1.2, .05 + (1 - t) * .055); }
    for (let i = 0; i < 6; i++) { const y = 2.7 + i * .42, z = 1.7 + (i % 3) * .3; tube([[-4.2, y - .4, z], [-2.4, y + .15, z + .35], [-.4, y - .05, z], [1.1, y + .4, z - .3], [3.2, y + .75, z]], .022, new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb14a' : '#ff8a3a', transparent: true, opacity: .75 }), S).castShadow = false; }
    return { cam: [1.9, 3.9, 9.4], look: [.2, 3.7, 0], fov: 45, cap: 'Garam hawa uda le gayi' }; },
  '4': S => { light(S, { ...hot, box: 20, sun: [6, 16, 18] }); clouds(S); yard(S); const h = stand(S, 0, 0); matka(S, 0, h, 0, { cut: Math.PI, dir: 0, beads: 420, wt: '#ff7a45', wb: '#1583ff' });
    const P = [[-1.75, 3.0, .7], [-2.1, 3.9, .8], [-1.6, 4.8, .6], [1.6, 5.3, .7], [2.6, 6.0, .7], [1.5, 6.4, .6], [-2.3, 5.5, .3], [.4, 5.9, .4]]; for (const p of P) { drop(S, ...p, .17); } heat(S, P.map(p => [p[0] + .3 * Math.sign(p[0]), p[1] + .16, p[2] + .12]), .15);
    heat(S, [[-.5, 3.65, .9], [.35, 3.75, .95], [0, 3.35, 1.0], [.6, 3.3, .85]], .12);
    person(S, 'hero', 3.5, 0, -2.6, -.35, { s: .8, expr: 'shock', L: [-2.4, 0, .2], R: [-.3, 0, -.2] });
    return { cam: [.2, 4.6, 13.6], look: [.2, 3.9, 0], fov: 42, cap: 'Garmi bahar, paani thanda' }; },
  '5': S => { light(S, { ...hot, box: 20, sun: [6, 16, 18] }); clouds(S); yard(S); const h = stand(S, -1.75, 0), hh = stand(S, 1.75, 0); matka(S, -1.75, h, 0, { cut: Math.PI, dir: 0, beads: 380, wt: '#4db4ff', wb: '#0f7dff' });
    const P = [[-3.6, 3.4, .5], [-3.9, 4.4, .5], [-3.3, 5.2, .4], [-1.7, 5.4, .5]]; P.forEach(p => drop(S, ...p, .13)); heat(S, P.map(p => [p[0] - .24, p[1] + .14, p[2]]), .11);
    matka(S, 1.75, hh, 0, { cut: Math.PI, dir: 0, wt: '#ff3a1c', wb: '#ff7a2e', coat: new THREE.MeshPhysicalMaterial({ color: '#0f9a80', roughness: .04, clearcoat: 1, side: THREE.DoubleSide }) });
    heat(S, [[1.3, 2.9, 1.05], [2.1, 3.0, 1.0], [1.7, 3.5, 1.1], [2.3, 3.6, .8], [1.2, 3.7, .8]], .13);
    person(S, 'dadi', 0, 0, -3.4, .1, { expr: 'sus', L: [-.2, 0, .3], R: [-2.7, 0, .35] });
    return { cam: [0, 5.0, 17.5], look: [-.1, 4.0, 0], fov: 42, cap: 'Chhed band, thandak band' }; },
  '6': S => { light(S, { top: '#5f86ad', bot: '#b4ccdd', sc: '#dfeeff', si: 1.6, sun: [-6, 20, 12], fog: [22, 90], env: 1.0, ground: '#8a8f95' }); yard(S, { wet: true }); const h = stand(S, 0, 0); matka(S, 0, h, 0, { beads: 800 });
    rain(S, 1500, [-12, 12, 0, 16, -8, 9]); const r = rng(4); for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = 1.8 + r() * 1.8; sph(.05 + r() * .05, water('#bfe6ff', .9), Math.cos(a) * q, 1.8 + r() * 4, Math.sin(a) * q * .5 + 1, S, 10); }
    for (let i = 0; i < 40; i++) { const t = mesh(new THREE.TorusGeometry(.18 + r() * .3, .02, 6, 24), water('#e6f6ff', .7), false); t.rotation.x = Math.PI / 2; t.position.set((r() - .5) * 13, .03, -5 + r() * 12); S.add(t); }
    const c = person(S, 'hero', 3.3, 0, .3, -.45, { s: .85, expr: 'sad2', L: [-.3, 0, .1], R: [-1.6, 0, -.1] }); void c;
    const u = G(S, 2.0, 0, 1.75); cyl(.05, .05, 4.6, M('#333'), 0, 4.6, 0, u, 8); const um = mesh(new THREE.SphereGeometry(2.3, 8, 6, 0, 6.283, 0, 1.15), new THREE.MeshStandardMaterial({ color: '#e8352e', side: THREE.DoubleSide, flatShading: true, roughness: .6 })); um.scale.y = .6; um.position.y = 5.7; u.add(um);
    return { cam: [-.4, 5.2, 18.5], look: [1.0, 4.2, 0], fov: 40, cap: 'Baarish mein kam thanda' }; },
  '7': S => { light(S, { ...hot, box: 26 }); clouds(S); yard(S, { cot: [-7.4, 0, 1.6] }); const h = stand(S, -1.2, -2); matka(S, -1.2, h, -2, { beads: 500 });
    person(S, 'dadi', -2.9, 0, 1.6, 1.25, { L: [-1.45, 0, .05], R: [-.3, 0, -.1], expr: 'happy' }); person(S, 'hero', 2.0, 0, 1.6, -1.25, { s: .82, expr: 'love', L: [-1.2, 0, .1], R: [-1.6, 0, -.05] });
    const gl = G(S, -.45, 4.25, 1.15); cyl(.27, .22, .8, glass('#dff4ff', .5), 0, 0, 0, gl, 20); cyl(.23, .2, .6, water('#54b8ff', .9), 0, -.06, 0, gl, 20);
    const f = G(S, 5.0, 0, -5.4); const fm = M('#d23b3b', { roughness: .25 }); rb(3, 6.6, 2.4, .2, fm, 0, 3.3, 0, f); box(3.02, .08, 2.42, M('#7a1c1c'), 0, 4.7, 0, f); for (const y of [5.4, 3.6]) rb(.14, 1, .2, .05, M('#eeeeee', { metalness: .8, roughness: .2 }), -1.15, y, 1.28, f); tube([[1.4, .8, -.9], [2.6, .3, -.5], [3.6, 1.4, -2], [3.9, 3.2, -2.9]], .06, M('#161616'), f); box(.7, .9, .12, M('#fff'), 3.6, 3.4, -2.95, f);
    return { cam: [1.4, 9.2, 28], look: [.6, 4.6, -1], fov: 40, cap: 'Matka: bas thoda paani' }; },
};
