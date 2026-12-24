// Kaalsaans above the neck: the black stone mask (cracks, shatters) and the white mane.
// HEAD SPACE: origin = head bone, +Z forward, metres. Everything here is a pure function of its arguments.
import { THREE, V, toon, mesh, clamp, lerp, smooth, rng } from './core.js';
import { hairMat, NOISE } from './head_veer.js';
const mm = 1e-3;
const extend = (m, key, uniforms, fn) => { const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); Object.assign(s.uniforms, uniforms); fn(s); }; m.customProgramCacheKey = () => 'toon1' + key; return m; };

// ============================================================ MASK GEOMETRY
// Hand-placed stone planes, mm. SIDE = wearer's left (+x, the open eye); FIX_R = changes for the side whose eye was carved shut.
const MID = { C0: [0, 236, 101], C1: [0, 178, 122], C2: [0, 138, 134], C3: [0, 108, 132], C4: [0, 62, 141], C5: [0, 32, 136], C6: [0, -4, 127], C7: [0, -42, 110] };
const SIDE = { T1: [20, 312, 80], T5: [45, 247, 86], T2: [70, 286, 60], T3: [86, 232, 48], T4: [44, 218, 105], F1: [40, 186, 117], F2: [89, 198, 58], B1: [17, 137, 138], B2: [55, 160, 128], B3: [116, 193, 46], N1: [94, 146, 46],
  E1: [16, 104, 121], E2: [40, 123, 115], E3: [78, 141, 86], E4: [63, 106, 104], E5: [38, 95, 111], K1: [28, 78, 121], K2: [68, 84, 111], K3: [119, 94, 34], K4: [90, 56, 46], K5: [48, 48, 105], J1: [79, 20, 54], J2: [43, 2, 94], J3: [40, -14, 84], J4: [17, -30, 102] };
// older damage: the crest snapped off low, the brow sagging, the lid line dropping to the outside
const FIX_R = { T1: [19, 268, 92], T5: [37, 238, 95], T2: [60, 249, 76], T3: [80, 224, 52], T4: [44, 214, 106], B2: [54, 153, 127], B3: [107, 170, 48], F2: [89, 196, 58], E2: [36, 121, 119], E3: [74, 111, 92], N1: [98, 141, 46], E4: [59, 91, 106], E5: [34, 92, 114], K2: [67, 77, 112], K1: [27, 77, 121], G1: [34, 104, 107], G2: [60, 101, 98] };
const HALF = 'C0 T4 T1,T1 T4 T5,T5 T4 T2,T2 T4 T3,C0 F1 T4,C0 C1 F1,T4 F2 T3,T4 F1 F2,F1 B2 F2,F2 B2 B3,C1 B1 F1,C1 C2 B1,F1 B1 B2,C2 C3 B1,C3 E1 B1,B1 E1 E2,B1 E2 B2,B2 E2 E3,B2 E3 B3,B3 E3 N1,N1 E3 K3,E3 E4 K2,E3 K2 K3,C3 K1 E1,E1 K1 E5,E5 K1 K2,E5 K2 E4,C3 C4 K1,C4 K5 K1,C4 C5 K5,K1 K5 K2,K2 K5 K4,K2 K4 K3,C5 C6 J2,C5 J2 K5,K5 J2 J1,K5 J1 K4,C6 C7 J4,C6 J4 J2,J2 J4 J3,J2 J3 J1'.split(',').map(s => s.split(' '));
const SHUT = 'E1 G1 E2,E2 G1 G2,E2 G2 E3,E3 G2 E4,E4 G2 G1,E4 G1 E5,E5 G1 E1'.split(',').map(s => s.split(' '));
const EYE = V(.050, .116, .099); // centre of the open socket
const ekey = (a, b) => a < b ? a + '|' + b : b + '|' + a;

function controlMesh() {
  const P = {}, tris = [];
  for (const k in MID) P[k] = V(...MID[k]).multiplyScalar(mm);
  for (const k in SIDE) P[k + 'l'] = V(...SIDE[k]).multiplyScalar(mm);
  for (const k in { ...SIDE, ...FIX_R }) { const a = FIX_R[k] || SIDE[k]; P[k + 'r'] = V(-a[0], a[1], a[2]).multiplyScalar(mm); }
  const put = (t, s) => { t = t.map(n => MID[n] ? n : n + s); const [a, b, c] = t.map(n => P[n]); if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) < 0) t.reverse(); tris.push(t); };
  for (const t of HALF) { put(t, 'l'); put(t, 'r'); } for (const t of SHUT) put(t, 'r');
  // thickness: push each corner in along its averaged normal
  const N = {}; for (const k in P) N[k] = V();
  for (const t of tris) { const [a, b, c] = t.map(n => P[n]); t.n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const k of t) N[k].add(t.n); }
  const I = {}; for (const k in P) I[k] = P[k].clone().addScaledVector(N[k].normalize(), -(/^G/.test(k) ? .007 : /^E/.test(k) ? .014 : /^(T|J4|C7)/.test(k) ? .012 : .0135));
  return { P, I, tris };
}
// chipped rim: every free edge is cut into short runs with small bites taken out
function chip({ P, I, tris }) {
  const count = new Map(); for (const t of tris) for (let i = 0; i < 3; i++) { const k = ekey(t[i], t[(i + 1) % 3]); count.set(k, (count.get(k) || 0) + 1); }
  const r = rng(77), out = [], rim = [];
  for (const t of tris) {
    const free = [0, 1, 2].filter(i => count.get(ekey(t[i], t[(i + 1) % 3])) === 1);
    if (!free.length) { out.push(t.map(n => ({ o: P[n], i: I[n] }))); continue; }
    const i = free[0], A = t[i], B = t[(i + 1) % 3], C = t[(i + 2) % 3], eye = /^E/.test(A) && /^E/.test(B), n = Math.max(2, Math.round(P[A].distanceTo(P[B]) / (eye ? .011 : .0095)));
    let prev = { o: P[A], i: I[A] };
    for (let j = 1; j <= n; j++) {
      const k = j / n + (j < n ? (r() - .5) * .5 / n : 0), bite = j < n ? (r() < .3 ? .0032 : .0011) * (.4 + r()) * (eye ? .6 : 1) : 0;
      const f = S => { const p = S[A].clone().lerp(S[B], k); return p.addScaledVector(S[C].clone().sub(p).normalize(), bite); };
      const cur = j === n ? { o: P[B], i: I[B] } : { o: f(P), i: f(I) }; out.push([prev, cur, { o: P[C], i: I[C] }]); rim.push([prev.o, cur.o]); prev = cur;
    }
    for (const j of free.slice(1)) rim.push([P[t[j]], P[t[(j + 1) % 3]]]);
  }
  return { tris: out, rim };
}
const lerpV = (a, b, k) => ({ o: a.o.clone().lerp(b.o, k), i: a.i.clone().lerp(b.i, k) });
function clipHalf(poly, nx, ny, c) { // keep nx*x+ny*y <= c
  const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = nx * a.o.x + ny * a.o.y - c, db = nx * b.o.x + ny * b.o.y - c; if (da <= 1e-9) out.push(a); if ((da < -1e-9 && db > 1e-9) || (da > 1e-9 && db < -1e-9)) out.push(da < 0 ? lerpV(a, b, da / (da - db)) : lerpV(b, a, db / (db - da))); }
  return out;
}
// closed solid from polygons {o,i}[]: front, back and the walls along every edge used once
// planes that meet at a shallow angle are shaded as one curved plane, real ridges stay sharp
function soften(g, cos = .87) {
  const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.tone, at = new Map(), key = i => qk({ x: p.getX(i), y: p.getY(i) }), src = n.array.slice(), ar = i => { const a = V().fromBufferAttribute(p, i), b = V().fromBufferAttribute(p, i + 1), c = V().fromBufferAttribute(p, i + 2); return b.sub(a).cross(c.sub(a)).length(); };
  for (let i = 0; i < p.count; i += 3) if (t.getX(i) === 1) { const w = ar(i); if (w > 1e-10) for (let j = i; j < i + 3; j++) { const k = key(j); (at.get(k) || at.set(k, []).get(k)).push([i, w]); } }
  for (let i = 0; i < p.count; i++) if (t.getX(i) === 1) { const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2], s = [0, 0, 0]; for (const [q, w] of at.get(key(i)) || []) { const a = src[q * 3], b = src[q * 3 + 1], c = src[q * 3 + 2]; if (a * x + b * y + c * z > cos) { s[0] += a * w; s[1] += b * w; s[2] += c * w; } } const l = Math.hypot(...s); if (l > 1e-12) n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
}
const UV = { x: -.13, y: -.05, w: .26, h: .39 }, qk = p => Math.round(p.x * 5e4) + ',' + Math.round(p.y * 5e4);
function solid(polys, rim) {
  const pos = [], wall = [], tone = [], edges = new Map(), push = (a, b, c, w, t) => { for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); wall.push(w); tone.push(t); } };
  const onRim = p => rim.some(([a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1e-12)); return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < 2e-5; });
  for (const p of polys) {
    for (let i = 1; i < p.length - 1; i++) { push(p[0].o, p[i].o, p[i + 1].o, 0, 1); push(p[0].i, p[i + 1].i, p[i].i, 0, .55); }
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ka = qk(a.o), kb = qk(b.o); if (ka === kb) continue; if (!edges.delete(kb + '>' + ka)) edges.set(ka + '>' + kb, [a, b]); }
  }
  for (const [a, b] of edges.values()) { const w = onRim(a.o.clone().add(b.o).multiplyScalar(.5)) ? 0 : 1; push(a.o, a.i, b.o, w, .8); push(b.o, a.i, b.i, w, .8); }
  const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', pos, 3); F('wall', wall, 1); F('tone', tone, 1); g.computeVertexNormals(); soften(g);
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push((pos[i] - UV.x) / UV.w, (pos[i + 1] - UV.y) / UV.h); F('uv', uv, 2); return g;
}

// ---------- fracture: Voronoi cells grouped into two halves and shards ----------
const FISSURE = [[.092, .345], [.070, .262], [.058, .200], [.050, .116], [.022, .078], [-.012, .046], [-.030, .012], [-.062, -.06]]; // crest -> eye -> across the nose -> far jaw
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); };
const fissD = (x, y) => Math.min(...FISSURE.slice(1).map((b, i) => segD(x, y, FISSURE[i], b)));
const sideOf = (x, y) => { for (let i = 1; i < FISSURE.length; i++) if (y >= FISSURE[i][1]) { const a = FISSURE[i - 1], b = FISSURE[i]; return x < lerp(a[0], b[0], (a[1] - y) / (a[1] - b[1])) ? 'A' : 'B'; } return 'A'; };
function fracture(tris) {
  const r = rng(431), seeds = [];
  for (let gy = 0; gy < 30; gy++) for (let gx = 0; gx < 20; gx++) seeds.push([UV.x + (gx + .5 + (r() - .5) * .95) * UV.w / 20, UV.y + (gy + .5 + (r() - .5) * .95) * UV.h / 30]);
  const box = tris.map(t => [Math.min(...t.map(p => p.o.x)), Math.max(...t.map(p => p.o.x)), Math.min(...t.map(p => p.o.y)), Math.max(...t.map(p => p.o.y))]);
  const cells = seeds.map(s => {
    const far = q => Math.hypot(q[0] - s[0], q[1] - s[1]), near = seeds.filter(q => q !== s).sort((a, b) => far(a) - far(b)).slice(0, 24), polys = [], R = .024;
    for (let i = 0; i < tris.length; i++) { const b = box[i]; if (s[0] < b[0] - R || s[0] > b[1] + R || s[1] < b[2] - R || s[1] > b[3] + R) continue; let p = [...tris[i]]; for (const q of near) { p = clipHalf(p, q[0] - s[0], q[1] - s[1], (q[0] ** 2 + q[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2); if (p.length < 3) break; } if (p.length > 2) polys.push(p); }
    return { s, polys };
  }).filter(c => c.polys.length);
  // the strip along the fissure swells and pinches: where it is wide it breaks into long shards, where it pinches the halves meet in one crack
  const groups = new Map(), add = (k, c) => { c.g = k; (groups.get(k) || groups.set(k, []).get(k)).push(c); }, chips = []; let n = 0;
  for (let i = 0; i < 13; i++) { const k = (i + .3 + r() * .5) / 13 * (FISSURE.length - 1), j = Math.min(FISSURE.length - 2, Math.floor(k)), a = FISSURE[j], b = FISSURE[j + 1]; chips.push({ x: lerp(a[0], b[0], k - j) + (r() - .5) * .02, y: lerp(a[1], b[1], k - j), a: Math.atan2(b[1] - a[1], b[0] - a[0]) + (r() - .5) * 1.3, q: 'S' + n++ }); }
  for (const c of cells) {
    const [x, y] = c.s, wide = .003 + .017 * Math.max(0, Math.sin(y * 62 + 1.2)) + .003 * (r() - .5);
    if (fissD(x, y) < wide) { const d = h => { const dx = x - h.x, dy = y - h.y; return Math.hypot(dx * Math.cos(h.a) + dy * Math.sin(h.a), (dy * Math.cos(h.a) - dx * Math.sin(h.a)) * 2.4); }; add(chips.reduce((m, h) => d(h) < d(m) ? h : m).q, c); }
    else add(sideOf(x, y), c);
  }
  // islands cut off from a half become shards of their own
  const keys = c => new Set(c.polys.flatMap(p => p.map(v => qk(v.o))));
  for (const g of [...groups.keys()]) { const cs = groups.get(g), ks = cs.map(keys), seen = new Set(), comps = [], touch = (a, b) => { let m = 0; for (const x of ks[a]) if (ks[b].has(x) && ++m > 1) return true; return false; };
    for (let i = 0; i < cs.length; i++) { if (seen.has(i)) continue; const st = [i], comp = []; seen.add(i); while (st.length) { const x = st.pop(); comp.push(cs[x]); for (let j = 0; j < cs.length; j++) if (!seen.has(j) && touch(x, j)) { seen.add(j); st.push(j); } } comps.push(comp); }
    comps.sort((a, b) => b.length - a.length); groups.set(g, comps[0]); for (const c of comps.slice(1)) { const k = 'S' + n++; for (const x of c) x.g = k; groups.set(k, c); } }
  // borders between different groups = the crack drawing
  const lines = new Map(); for (const c of cells) for (const p of c.polys) for (let i = 0; i < p.length; i++) { const a = p[i].o, b = p[(i + 1) % p.length].o, ka = qk(a), kb = qk(b); if (ka === kb) continue; const k = ekey(ka, kb), e = lines.get(k); if (!e) lines.set(k, { a, b, g: c.g, ka, kb }); else if (e.g !== c.g) e.cut = true; }
  return { groups, lines: [...lines.values()].filter(e => e.cut) };
}

let GEO; // shared by every mask
export function maskGeometry() {
  if (GEO) return GEO;
  const cm = controlMesh(), ch = chip(cm), whole = solid(ch.tris, ch.rim), fr = fracture(ch.tris), pieces = [], r = rng(9);
  for (const [k, cs] of fr.groups) {
    const g = solid(cs.flatMap(c => c.polys), ch.rim); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), size = g.boundingBox.getSize(V()).length(), big = k.length === 1, A = k === 'A'; g.translate(-c.x, -c.y, -c.z);
    let dx = c.x - .03, dy = c.y - .10; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (big) { dx = A ? -1 : 1; dy = A ? .22 : -.10; }
    const axis = big ? (A ? V(.35, .8, .55) : V(-.5, .7, -.6)).normalize() : V(r() - .5, r() - .5, (r() - .5) * .6).normalize();
    pieces.push({ k, g, c, size, big, dir: [dx, dy], axis, out: big ? .46 : .25 + r() * .6, fwd: big ? (A ? .62 : .74) : .8 + r() * 1.1, spin: big ? (A ? 1.7 : -2.0) : 4 + r() * 6 });
  }
  return GEO = { cm, ch, whole, pieces, lines: fr.lines };
}
// where a piece is at shatter k: straight out of the face first, sideways and tumbling only once it is clear
export function pieceAt(p, k, m) {
  const e = 1 - (1 - k) ** 2.2, lat = e ** 1.5, s = Math.max(.001, 1 - smooth(.93, 1, k)), turn = p.spin * e ** (p.big ? 1.6 : 1.25);
  return m.compose(V(p.c.x + p.dir[0] * p.out * lat, p.c.y + p.dir[1] * p.out * lat - .42 * k * k, p.c.z + p.fwd * e), new THREE.Quaternion().setFromAxisAngle(p.axis, turn), V(s, s, s));
}

// ============================================================ MASK PAINT
const TW = 1024, TH = 1536, tx = x => (x - UV.x) / UV.w * TW, ty = y => (1 - (y - UV.y) / UV.h) * TH, PX = TW / UV.w;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
function wander(r, x, y, a, len, step = .006) { const p = [[x, y]]; for (let d = 0; d < len; d += step) { a += (r() - .5) * 1.1; const s = step * (.6 + r() * .8); x += Math.cos(a) * s; y += Math.sin(a) * s; p.push([x, y]); } return p; }
const path = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(tx(x), ty(y)) : g.moveTo(tx(x), ty(y))); };
function taper(g, p, w0, w1) { for (let i = 1; i < p.length; i++) { g.lineWidth = lerp(w0, w1, i / p.length); path(g, [p[i - 1], p[i]]); g.stroke(); } }
function paintStone() { // R = height (carving, chips, pits, cracks), G = dust in the recesses / wear on the edges
  const [c, g] = canvas(TW, TH), { cm, ch } = maskGeometry(), r = rng(5150), ex = EYE.x, ey = EYE.y; g.fillStyle = 'rgb(150,90,0)'; g.fillRect(0, 0, TW, TH); g.lineCap = g.lineJoin = 'round';
  const dent = (draw, d, w = 1) => { g.save(); g.filter = 'blur(1.6px)'; g.strokeStyle = `rgba(${Math.round(150 - 150 * d)},30,0,.9)`; draw(w * 1.7, .6); g.filter = 'blur(.5px)'; g.strokeStyle = `rgba(${Math.round(110 - 110 * d)},15,0,.95)`; draw(w, 1); g.restore(); };
  // chisel facets left by the carver
  for (const t of cm.tris) { const [p, q, s] = t.map(k => cm.P[k]), a = Math.atan2(t.n.y, t.n.x) + 1.57 + (r() - .5) * .5; for (let i = 0; i < 16; i++) { let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const x = p.x + (q.x - p.x) * u + (s.x - p.x) * v, y = p.y + (q.y - p.y) * u + (s.y - p.y) * v, l = .003 + r() * .009, k = r() < .5 ? 128 + r() * 14 : 156 + r() * 16; g.strokeStyle = `rgba(${Math.round(k)},90,0,.5)`; g.lineWidth = 3 + r() * 9; path(g, [[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]]); g.stroke(); } }
  // edges knocked off in flakes: worn rims are lower and lighter
  const em = new Map(); for (const t of cm.tris) for (let i = 0; i < 3; i++) { const k = ekey(t[i], t[(i + 1) % 3]); (em.get(k) || em.set(k, []).get(k)).push([t, t[(i + 2) % 3], t[i], t[(i + 1) % 3]]); }
  const flake = (x, y, q, h, w) => { g.fillStyle = `rgba(${h},${w},0,.8)`; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k * .9 + r() * .5, d = q * (.5 + r() * .7); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); };
  for (const e of em.values()) { if (e.length < 2) continue; const [t, , A, B] = e[0], a = cm.P[A], b = cm.P[B], sharp = smooth(.90, .66, t.n.dot(e[1][0].n)), up = cm.P[e[1][1]].clone().sub(a).dot(t.n) < 0; if (sharp < .05) continue; const n = Math.round(a.distanceTo(b) / .0035); for (let i = 0; i < n; i++) { if (r() > .30 + .4 * sharp) continue; const p = a.clone().lerp(b, r()); up ? flake(tx(p.x) + (r() - .5) * 8, ty(p.y) + (r() - .5) * 8, 4 + r() * 11 * sharp, Math.round(118 + r() * 22), 200) : flake(tx(p.x), ty(p.y), 4 + r() * 8, 140, 20); } }
  for (const [a, b] of ch.rim) for (let i = 0; i < 3; i++) if (r() < .7) flake(tx(lerp(a.x, b.x, r())), ty(lerp(a.y, b.y, r())), 5 + r() * 12, Math.round(100 + r() * 35), 210);
  for (let i = 0; i < 1500; i++) { const x = r() * TW, y = r() * TH, q = .8 + r() * r() * 5; g.fillStyle = `rgba(${Math.round(60 + r() * 50)},30,0,.75)`; g.beginPath(); g.ellipse(x, y, q, q * (.6 + r() * .4), r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 30; i++) { const x = r() * TW, y = r() * TH, a = -.9 + (r() - .5) * .9, l = 40 + r() * 190; g.lineWidth = .8 + r() * 1.6; g.strokeStyle = 'rgba(95,150,0,.7)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // engraving: a broken clock dial centred on the living eye, half worn away
  const arc = (rad, a0, a1, w) => { for (let a = a0; a < a1; a += .09) if (r() < .86) dent(z => { g.lineWidth = w * z; g.beginPath(); g.arc(tx(ex), ty(ey), rad * PX, -Math.min(a1, a + .1), -a); g.stroke(); }, .55 + r() * .3); };
  arc(.052, 2.35, 5.6, 3); arc(.082, 1.7, 2.75, 3); arc(.082, 3.85, 4.7, 3); arc(.118, 1.55, 2.3, 2.5); arc(.118, 3.78, 4.3, 2.5);
  for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, long = i % 5 === 0; if (a < 1.75 || a > 4.65 || (a > 2.75 && a < 3.85) || r() < .15) continue; const r0 = .082, r1 = r0 + (long ? .013 : .006); dent(z => { g.lineWidth = (long ? 3.6 : 2) * z; path(g, [[ex + Math.cos(a) * r0, ey + Math.sin(a) * r0], [ex + Math.cos(a) * r1, ey + Math.sin(a) * r1]]); g.stroke(); }, .7); }
  // the shut eye: a deep closing cut, three gouges across it, and a worn channel running down the cheek
  dent(z => taper(g, [[-.014, .1035], [-.034, .1035], [-.060, .1005], [-.080, .110]], 13 * z, 9 * z), 1); dent(z => taper(g, [[-.018, .114], [-.036, .1165], [-.058, .1125], [-.076, .117]], 5 * z, 3 * z), .6); dent(z => taper(g, [[-.020, .097], [-.036, .0945], [-.056, .0915], [-.070, .097]], 4 * z, 2 * z), .6);
  for (const [x, l] of [[-.027, .023], [-.045, .032], [-.063, .025]]) dent(z => taper(g, [[x - .003, .103 - l], [x + .001, .104], [x + .004, .103 + l]], 5 * z, 13 * z), .95);
  dent(z => taper(g, [[-.047, .078], [-.050, .055], [-.046, .030], [-.048, .008]], 5 * z, 1.5 * z), .6);
  for (const [x, y, a, l] of [[-.043, .25, -1.7, .07], [-.075, .17, -.4, .045], [.10, .10, 3.6, .05], [-.03, -.012, 1.2, .05], [.07, .30, -2.0, .06], [0, .22, -1.4, .05], [-.085, .06, .2, .04], [.075, .02, 2.4, .04]]) { const p = wander(r, x, y, a, l), q = p[Math.floor(p.length / 2)], p2 = wander(r, q[0], q[1], a + (r() < .5 ? 1 : -1), l * .4); dent(z => { taper(g, p, 3.4 * z, 1 * z); taper(g, p2, 2.2 * z, .8 * z); }, .95); }
  return tex(c);
}
// R = closeness to the crack centre line, G = 1 - arrival time (opens first at the eye)
function paintCracks() {
  const [c, g] = canvas(TW, TH), { lines } = maskGeometry(), r = rng(88); g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH); g.lineCap = 'round'; g.globalCompositeOperation = 'lighten';
  const nodes = new Map(), nd = (k, p) => nodes.get(k) || nodes.set(k, { p, d: 1e9, to: [] }).get(k);
  for (const e of lines) { const a = nd(e.ka, e.a), b = nd(e.kb, e.b), l = Math.hypot(e.a.x - e.b.x, e.a.y - e.b.y); a.to.push([b, l]); b.to.push([a, l]); }
  for (const n of nodes.values()) if (Math.hypot(n.p.x - EYE.x, (n.p.y - EYE.y) * 1.3) < .042) n.d = 0;
  for (let i = 0, ch = true; i < 400 && ch; i++) { ch = false; for (const n of nodes.values()) for (const [m, l] of n.to) { const w = l * (m.p.y > EYE.y ? 1.35 : 1); if (n.d + w < m.d) { m.d = n.d + w; ch = true; } } }
  let max = 0; for (const n of nodes.values()) if (n.d < 1e8) max = Math.max(max, n.d);
  const seg = []; for (const e of lines) { const a = nodes.get(e.ka), b = nodes.get(e.kb); if (a.d < 1e8) seg.push([e.a.x, e.a.y, e.b.x, e.b.y, a.d / max, b.d / max, 1]); }
  for (const n of nodes.values()) if (n.d < 1e8 && n.to.length > 1 && r() < .16) { const p = wander(r, n.p.x, n.p.y, r() * 6.28, .02 + r() * .045, .005), t0 = n.d / max; for (let i = 1; i < p.length; i++) seg.push([...p[i - 1], ...p[i], Math.min(.97, t0 + .06 + i * .02), Math.min(.97, t0 + .08 + i * .02), .8 * (1 - i / p.length * .75)]); }
  const st = (s, w, col) => { g.strokeStyle = col; g.lineWidth = w; path(g, [[s[0], s[1]], [s[2], s[3]]]); g.stroke(); };
  for (const s of seg) st(s, 46, `rgb(0,${Math.round(255 * (1 - (s[4] + s[5]) / 2 * .96))},0)`);
  for (let w = 26; w >= 1; w -= 1.5) for (const s of seg) st(s, w * s[6], `rgb(${Math.round(255 * (1 - w / 28))},0,0)`);
  return tex(c);
}
const DW = 512, DH = 768;
const IRIS = `uniform float uT,uE; varying vec2 v; float h(float n){return fract(sin(n)*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h(n),h(n+1.),f.x),mix(h(n+57.),h(n+58.),f.x),f.y);}
  void main(){ vec2 p=v*2.-1.; float r=length(p), a=atan(p.y,p.x); float fl=ns(vec2(a*3.,r*4.-uT*2.2));
    float hg=abs(p.x)-(.07+.30*p.y*p.y); float pupil=(1.-smoothstep(.0,.05,hg))*step(abs(p.y),.62); // hourglass pupil
    float disc=1.-smoothstep(.80,.86,r+fl*.10); float ring=smoothstep(.60,.70,r)*disc; float rays=step(.52,ns(vec2(a*9.,r*2.)))*.35;
    vec3 c=mix(vec3(1.9,.03,.02),vec3(2.0,.10,.03),clamp(1.15-r*1.3+rays,0.,1.)); c=mix(c,vec3(1.1,.02,.02),ring); c=mix(c,vec3(1.7,.20,.06),(1.-smoothstep(.0,.10,abs(hg)))*step(abs(p.y),.66)*.35); c=mix(c,vec3(.05,0.,.0),pupil);
    float halo=exp(-max(0.,r-.8)*5.)*(1.-disc); vec3 o=c*disc*uE+vec3(.75,.03,.02)*halo*uE*(1.-smoothstep(.75,1.,r)); gl_FragColor=vec4(o,1.); }`;
const FLAME = 'uniform float uE,uT; varying vec2 v; ' + NOISE + 'void main(){ float x=abs(v.x-.5)*2.; float q=n3(vec3(v.x*2.5,v.y*5.-uT*3.,uT*.7)); float k=(1.-smoothstep(.0,1.,x))*smoothstep(0.,.2,v.y)*pow(1.-v.y,1.6)*smoothstep(.25,.75,q+.25*(1.-v.y))*.8; gl_FragColor=vec4(mix(vec3(1.5,.02,.02),vec3(2.2,.17,.05),(1.-x)*(1.-v.y))*k*min(uE,1.4)*.8,min(1.,k*1.6*uE)); }';

export function buildMask() {
  const { whole, pieces, cm } = maskGeometry(), root = new THREE.Group(); root.name = 'kaalMask';
  const [dc, dg] = canvas(DW, DH), digits = tex(dc); digits.generateMipmaps = false; digits.minFilter = THREE.LinearFilter;
  const u = { uCr: { value: paintCracks() }, uDg: { value: digits }, uCrack: { value: 0 }, uHeat: { value: 0 }, uEye: { value: 1 }, uTm: { value: 0 } };
  const mat = extend(toon({ color: '#ffffff', shade: '#f4ece4', rim: .35, rough: .6, map: paintStone() }), 'kmask', u, s => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float wall,tone; varying float vW,vTn; varying vec3 vH; varying mat3 vNM;\nvoid main() { vW=wall; vTn=tone; vH=position*1000.; vNM=normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uCr,uDg; uniform float uCrack,uHeat,uEye,uTm; varying float vW,vTn; varying vec3 vH; varying mat3 vNM; vec3 gN; float gR;\n' + NOISE + 'float rk(vec3 p,float f){ float a=abs(n3(p*.16)-.5), b=n3(p*.55), c=n3(p*1.7+3.); return (b-.5)*.45+smoothstep(.05,.0,a)*-.35*smoothstep(.45,.7,n3(p*.05+7.))+f*((c-.5)*.35-.25*smoothstep(.62,.8,n3(p*2.6))); }\nvoid main() {')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gR;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vNM * gN; normal = normalize(normal - (q - normal * dot(q, normal))); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 st=diffuseColor.rgb; float fr=step(.9,vTn), fw=length(fwidth(vH)), fd=1.-smoothstep(.5,2.2,fw), fm=1.-smoothstep(2.,7.,fw); vec2 e=vec2(1.6/${TW}.,1.6/${TH}.); float h0=st.r; // painted height, slope per mm
          vec2 g=vec2(texture2D(map,vMapUv+vec2(e.x,0.)).r-h0,texture2D(map,vMapUv+vec2(0.,e.y)).r-h0)/vec2(e.x*${UV.w}*1000.,e.y*${UV.h}*1000.)*2.4*fr; float r0=rk(vH,fd); vec3 gr=vec3(rk(vH+vec3(.5,0.,0.),fd)-r0,rk(vH+vec3(0.,.5,0.),fd)-r0,rk(vH+vec3(0.,0.,.5),fd)-r0)/.5; gN=vec3(clamp(g,-1.6,1.6),0.)*max(fm,.35)+gr*.62*fm;
          float big=n3(vH*.045+3.), md=n3(vH*.22), fi=n3(vH*1.3), wear=smoothstep(.62,.80,st.g)*fr, dust=(1.-smoothstep(.10,.30,st.g))*fr; vec3 k=mix(vec3(.030,.028,.029),vec3(.066,.060,.057),big*.7+md*.45); k*=.72+.55*fi; k=mix(k,vec3(.135,.122,.110),wear*(.35+.5*md)); k=mix(k,vec3(.095,.072,.055),dust*.35*md); k*=mix(1.,.30,smoothstep(.50,.12,h0)*fr);
          float vein=smoothstep(.030,.0,abs(n3(vH*vec3(.05,.035,.05)+9.)-.5)); k=mix(k,vec3(.16,.13,.12),vein*.35*md); k=mix(k*.55,k,smoothstep(.5,.95,vTn)); if(vW>.5) k=vec3(.055,.050,.050)*(.6+.8*fi); diffuseColor.rgb=k; gR=clamp(.44+.30*fi+.18*md-.12*wear+.25*dust,.25,1.); }`)
      .replace('#include <emissivemap_fragment>', `
        { vec4 cr=texture2D(uCr,vMapUv); float front=step(.9,vTn); float age=uCrack*1.12-(1.-cr.g); float open=smoothstep(0.,.05,age)*step(.02,cr.g)*front; float w=mix(.10,.44,clamp(age*1.5,0.,1.));
          float core=smoothstep(1.-w,1.-w+.07,cr.r)*open, heart=smoothstep(1.-w*.45,1.-w*.45+.08,cr.r)*open, burn=smoothstep(1.-w-.42,1.-w,cr.r)*open; float fl=.88+.12*sin(uTm*9.+vMapUv.y*35.);
          diffuseColor.rgb*=(1.-.75*burn*(1.-core))*(1.-core); totalEmissiveRadiance+=vec3(.25,.012,.01)*burn*(1.-core)+mix(vec3(1.9,.07,.03),vec3(3.0,.72,.22),heart)*core*fl+vW*vec3(1.7,.10,.035)*uHeat;
          float d=texture2D(uDg,vMapUv).r*front*(1.-burn); totalEmissiveRadiance+=vec3(.42,.075,.035)*d*.55;
          float e=length((vMapUv*vec2(${UV.w},${UV.h})+vec2(${UV.x},${UV.y}))-vec2(${EYE.x},${EYE.y})); totalEmissiveRadiance+=vec3(1.,.05,.03)*front*uEye*(.10*smoothstep(.046,.020,e)+.022*smoothstep(.085,.03,e)); }`);
  });
  const intact = mesh(whole, mat, 4, root), flying = new THREE.Group(); root.add(flying);
  const pm = pieces.map(p => { const m = mesh(p.g, mat, p.big ? 4 : 2.5, flying); m.matrixAutoUpdate = false; m.userData.p = p; return m; }), holder = pm.find(m => m.userData.p.k === 'B');
  // socket floor + burning eye + flame trail; after the break they ride on the half that held them
  const eye = new THREE.Group(); eye.matrixAutoUpdate = false; root.add(eye);
  const hole = ['E1l', 'E2l', 'E3l', 'E4l', 'E5l'].map(k => cm.I[k]), cen = hole.reduce((s, p) => s.add(p), V()).multiplyScalar(.2), sp = [], rimP = p => p.clone().sub(cen).multiplyScalar(1.16).add(cen);
  for (let i = 0; i < 5; i++) for (const p of [cen, rimP(hole[(i + 1) % 5]), rimP(hole[i])]) sp.push(p.x, p.y, p.z - .0012); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  eye.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: new THREE.Color(.012, .003, .006), side: THREE.DoubleSide })));
  const iu = { uT: { value: 0 }, uE: { value: 1 } }, fxm = fs => new THREE.ShaderMaterial({ uniforms: iu, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: fs, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const iris = new THREE.Mesh(new THREE.PlaneGeometry(.044, .044), fxm(IRIS)); iris.position.set(cen.x - .001, cen.y - .001, cen.z + .0045); iris.rotation.y = .30; iris.renderOrder = 3; eye.add(iris);
  const N = 14, fg = new THREE.BufferGeometry(), fp = new Float32Array(4 * N * 6), fu = [], fi = []; for (let f = 0; f < 4; f++) for (let i = 0; i < N; i++) { fu.push(0, i / (N - 1), 1, i / (N - 1)); if (i < N - 1) { const a = (f * N + i) * 2; fi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setIndex(fi);
  const flame = new THREE.Mesh(fg, fxm(FLAME)); flame.material.blending = THREE.NormalBlending; flame.material.premultipliedAlpha = true; flame.frustumCulled = iris.frustumCulled = false; flame.renderOrder = 4; eye.add(flame);
  let crack = 0, shat = 0, eyeK = 1, T = 0; const M = new THREE.Matrix4();
  function apply() {
    u.uCrack.value = Math.max(crack, shat > 0 ? 1 : 0) * (1 - .75 * smooth(.25, .8, shat)); u.uHeat.value = shat > 0 ? 1.3 * (1 - smooth(.15, .7, shat)) : 0; const ek = eyeK * (1 - smooth(.02, .30, shat)); u.uEye.value = ek; iu.uE.value = (ek > 1 ? 1 + (ek - 1) * .25 : ek) * (.94 + .06 * Math.sin(T * 13)); iris.scale.setScalar(.92 + .10 * Math.min(2, ek));
    intact.visible = shat <= 0; flying.visible = shat > 0 && shat < 1; eye.visible = shat < 1; flame.visible = shat <= 0 && ek > .05; iris.visible = ek > .02;
    if (shat > 0) for (const m of pm) { pieceAt(m.userData.p, shat, m.matrix); m.matrixWorldNeedsUpdate = true; }
    const c = holder.userData.p.c; if (shat > 0) eye.matrix.copy(holder.matrix).multiply(M.makeTranslation(-c.x, -c.y, -c.z)); else eye.matrix.identity(); eye.matrixWorldNeedsUpdate = true;
  }
  function drawDigits(t) { // stolen breaths creep round the dial and are swallowed by the eye
    dg.fillStyle = '#000'; dg.fillRect(0, 0, DW, DH); dg.textAlign = 'center'; dg.textBaseline = 'middle'; const r = rng(2024), sc = DW / TW;
    for (let i = 0; i < 26; i++) { const life = 20 + r() * 4, k = (t / life + i * .7549) % 1, a0 = 1.2 + (i * .5698 % 1) * 3.9, r0 = .13 + r() * .10, n = String(Math.floor(r() * 90) + 1), rad = lerp(r0, .026, k ** 1.25), a = a0 + k * 1.1 + Math.sin(t * .7 + i) * .03, x = EYE.x + Math.cos(a) * rad, y = EYE.y + Math.sin(a) * rad * 1.1, al = smooth(0, .12, k) * (1 - smooth(.90, 1, k)) * (.20 + .42 * k) * (.8 + .2 * Math.sin(t * 2 + i * 2.1)), q = Math.round(255 * al);
      dg.save(); dg.translate(tx(x) * sc, ty(y) * sc); dg.rotate(Math.sin(i * 3.3) * .35); dg.font = `900 ${Math.round(lerp(25, 12, k))}px Ink, sans-serif`; dg.fillStyle = `rgb(${q},${q},${q})`; dg.fillText(n, 0, 0); dg.restore(); }
    digits.needsUpdate = true;
  }
  function drawFlame(t) {
    for (let f = 0; f < 4; f++) { const L = [1, .8, .62, .5][f], s = f * 1.7;
      for (let i = 0; i < N; i++) { const k = i / (N - 1), x = .058 + k * .088 * L + .004 * Math.sin(t * 7 + s + k * 5) * k, y = .121 + (f - 1.2) * .007 + k * (.075 - f * .016) * L + .010 * Math.sin(t * 8.5 + s * 2 - k * 6.5) * k, z = .121 + .017 * Math.sin(Math.min(1, k * 1.6) * 1.57) - .004 * f - .03 * k * k, w = .0075 * (1 - k) ** .7 * (1 - f * .12) * (.4 + 1.6 * k) ** .4 * (.7 + .3 * eyeK); fp.set([x + w * .45, y - w, z, x - w * .45, y + w, z], (f * N + i) * 6); } }
    fg.attributes.position.needsUpdate = true;
  }
  const api = { root, setCrack(k) { crack = clamp(k); apply(); }, setShatter(k) { shat = clamp(k); apply(); }, setEye(k) { eyeK = clamp(k, 0, 2); apply(); }, update(t = 0) { T = t; u.uTm.value = iu.uT.value = t; drawDigits(t); drawFlame(t); apply(); } };
  api.update(0); return api;
}

// ============================================================ HAIR
export const BACK = { z: -.245, y: -.10 }; // below shoulder level nothing comes nearer than this to the neck axis
const SK = { c: [0, .118, 0], r: [.086, .124, .104] }; // skull the strands may not enter
function lockSpecs() {
  const out = [], r = rng(60), j = a => (r() - .5) * a, L = (kind, p, w, h, o = {}) => out.push({ kind, p, w, h, seed: r(), stiff: 1, layer: 0, ...o });
  // back mass: three layers, inner first
  for (let l = 0; l < 3; l++) { const n = [7, 8, 7][l]; for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) * 2 - 1) + (l === 1 ? 0 : j(.08)), ph = a * 1.25, y0 = .07 + .055 * l + j(.01), x0 = Math.sin(ph) * .083, z0 = -Math.cos(ph) * .101, len = [.52, .60, .50][l] - Math.abs(a) * .12 + j(.14);
    L('back', [[x0, y0, z0], [x0 * 1.18, y0 - .015, z0 - .028 - l * .012], [a * .125, -.055 + l * .012, -.238 - l * .036 - (1 - Math.abs(a)) * .02], [a * .172, -.215, -.292 - l * .046], [a * .205 + j(.03), -.215 - len * .45, -.318 - l * .052 + j(.03)], [a * .27 + j(.08), -.10 - len, -.345 - l * .058 - r() * .09]], .058 + r() * .018, .026, { layer: l });
  } }
  // crown: swept back off the forehead, over the top, some tips thrown up wild
  for (let l = 0; l < 2; l++) { const n = 8 - l; for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) * 2 - 1) * (l ? .8 : 1), x = a * .066, top = .247 + l * .014 - Math.abs(a) * .042, up = l ? .012 + r() * .035 : 0;
    L('crown', [[x, .204 - Math.abs(a) * .022, .062 - Math.abs(a) * .030], [x * 1.15, top + .002, .018 - l * .02], [x * 1.32 + j(.01), top - .004 + up * .4, -.062], [x * 1.6 + j(.02), .190 + l * .022 + up, -.150], [x * 2.0 + j(.05), .07 + l * .08 + up * 1.2, -.235 - l * .02], [x * 2.5 + j(.08), -.10 + l * .17 + up * 1.6 + j(.06), -.315 - l * .05]], .046 + r() * .010, .022, { layer: l, stiff: .55 });
  } }
  // hairline: combed straight back off the forehead, hiding the scalp once the mask is gone
  for (let i = 0; i < 11; i++) { const a = i / 5 - 1, b = a * a, x = a * .068; L('line', [[x * .98, .194 - b * .020, .078 - b * .046], [x * 1.08, .228 - b * .032, .056 - b * .046], [x * 1.18, .254 - b * .044, .004 - b * .030], [x * 1.28 + j(.008), .250 - b * .046, -.062 - b * .01], [x * 1.45 + j(.02), .215 - b * .04 + j(.02), -.135]], .030 + r() * .006, .012, { stiff: .3 }); }
  for (const s of [-1, 1]) {
    // sides: over the ears into the mass
    for (let i = 0; i < 3; i++) L('side', [[s * (.070 + i * .003), .190 - i * .036, .022 - i * .014], [s * (.098 + i * .002), .165 - i * .04, -.022 - i * .01], [s * (.112 + i * .006), .095 - i * .042, -.092 - i * .02], [s * (.128 + i * .008), -.02 - i * .03, -.205 - i * .02], [s * (.172 + j(.02)), -.20 - i * .05, -.285 - i * .01], [s * (.225 + j(.06)), -.40 - i * .06 + j(.06), -.335]], .050, .024, { layer: 1 });
    // short wild tufts kicking out at the temples
    for (let i = 1; i < 3; i++) L('tuft', [[s * .070, .212 - i * .026, .018 - i * .02], [s * (.101 + i * .003), .222 - i * .034, -.014 - i * .02], [s * [0, .138, .144][i], [0, .176, .120][i], -.066 - i * .020], [s * [0, .182, .196][i], [0, .174, .082][i] + j(.012), -.140 - i * .022]], .036, .017, { stiff: .35 });
    // framing locks: down beside the stone, behind its rim, ending above the shoulder
    L('frame', [[s * .074, .196, .022], [s * .101, .165, .008], [s * .119, .095, 0], [s * .121, .020, -.004], [s * .108, -.045, -.010], [s * .118, -.088, -.024]], .030, .017, { stiff: .3 });
    L('frame', [[s * .076, .165, .0], [s * .104, .120, -.030], [s * .122, .045, -.050], [s * .124, -.030, -.066], [s * .136, -.082, -.088]], .040, .019, { stiff: .4 });
    L('frame', [[s * .074, .180, .008], [s * .103, .140, -.014], [s * .124, .065, -.026], [s * .131, -.004, -.034], [s * .142, -.060, -.050]], .032, .017, { stiff: .35 });
  }
  return out;
}
const RINGS = 15, SIDES = 8;
export function buildKaalHair() {
  const root = new THREE.Group(); root.name = 'kaalHair';
  const locks = lockSpecs().map(s => { // rest curves
    const c = new THREE.CatmullRomCurve3(s.p.map(p => V(...p)), false, 'centripetal'), pts = c.getSpacedPoints(RINGS - 1), seg = pts.slice(1).map((p, i) => p.clone().sub(pts[i]));
    const o = V(pts[0].x / .086 ** 2, (pts[0].y - .118) / .124 ** 2, pts[0].z / .104 ** 2).normalize(), W0 = seg[0].clone().normalize().cross(o).normalize(); return { ...s, root: pts[0], seg, W0 };
  });
  const VL = RINGS * SIDES + 1, nv = locks.length * VL, P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), Tn = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), sd = new Float32Array(nv), idx = [];
  locks.forEach((l, q) => { const b = q * VL, e = b + VL - 1; for (let i = 0; i < RINGS; i++) for (let s = 0; s < SIDES; s++) { const v = b + i * SIDES + s, n = b + i * SIDES + (s + 1) % SIDES; uv[v * 2] = s / SIDES; uv[v * 2 + 1] = i / (RINGS - 1); if (i < RINGS - 1) idx.push(v, v + SIDES, n, n, v + SIDES, n + SIDES); else idx.push(v, e, n); } for (let s = 1; s < SIDES - 1; s++) idx.push(b, b + s, b + s + 1); uv[e * 2 + 1] = 1; sd.fill(l.seed, b, b + VL); });
  const g = new THREE.BufferGeometry(), A = (n, a, k) => { const x = new THREE.BufferAttribute(a, k); g.setAttribute(n, x); return x; }, aP = A('position', P, 3), aN = A('normal', Nn, 3), aT = A('tang', Tn, 3); g.setAttribute('onormal', aN); A('uv', uv, 2); A('seed', sd, 1); g.setIndex(idx);
  const m = mesh(g, toon({ color: '#57514c', rough: .95, rim: 0 }), 0, root); // dark heart of each lock; the fibres below are what is seen
  // fibres: each lock is a loose bundle that gathers into several uneven points
  const FM = 12, sr = rng(808), FS = locks.map(l => { const n = Math.round({ back: 300, crown: 280, side: 260, line: 230, tuft: 130, frame: 170 }[l.kind]), sub = Array.from({ length: Math.max(4, Math.round(l.w * 1000 / 5)) }, () => { const a = sr() * 6.283, q = Math.sqrt(sr()) * .95; return [Math.cos(a) * q, Math.sin(a) * q * .85, .74 + .26 * sr(), sr() * 6.28]; });
    return Array.from({ length: n }, () => { const a = sr() * 6.283, q = Math.sqrt(sr()), u = Math.cos(a) * q, w = Math.sin(a) * q; let c = 0, bd = 9; sub.forEach((s, j) => { const d = Math.hypot(s[0] - u, (s[1] - w) * .7) + sr() * .25; if (d < bd) { bd = d; c = j; } }); const fly = sr() < .07; return { u, w, su: sub[c][0], sw: sub[c][1], len: Math.min(1, sub[c][2] * (.80 + .22 * sr())), ph: sub[c][3], q: sr() * 6.28, fly, r: sr(), g: sr(), wd: (fly ? .00016 : .00034) * (.7 + .6 * sr()) }; }); });
  const nf = FS.reduce((a, b) => a + b.length, 0), FV = nf * (FM + 1) * 2, fP = new Float32Array(FV * 3), fN = new Float32Array(FV * 3), fT = new Float32Array(FV * 3), fC = new Float32Array(FV * 3), fD = new Float32Array(FV * 4), fI = [];
  { let v = 0; const lo = new THREE.Color('#6f6963'), hi = new THREE.Color('#c6c0b8'); FS.forEach((F, q) => { for (const f of F) for (let j = 0; j <= FM; j++) for (let e = 0; e < 2; e++, v++) { const k = lerp(0, 1, f.g), t = j / FM; fC.set([lerp(lo.r, hi.r, k), lerp(lo.g, hi.g, k), lerp(lo.b, hi.b, k)], v * 3); fD.set([t, f.r, 0, lerp(.45, 1, smooth(-.8, .6, f.w)) * lerp(.5, 1, smooth(0, .25, t)) * lerp(.72, 1, locks[q].layer / 2 + (locks[q].kind === 'back' ? 0 : .5))], v * 4); if (j && !e) fI.push(v - 2, v - 1, v, v, v - 1, v + 1); } }); }
  const fg = new THREE.BufferGeometry(), FA = (n, a, k) => { const x = new THREE.BufferAttribute(a, k); fg.setAttribute(n, x); return x; }, afP = FA('position', fP, 3), afN = FA('normal', fN, 3), afT = FA('tang', fT, 3); FA('color', fC, 3); FA('hd', fD, 4); fg.setIndex(fI);
  const fibres = new THREE.Mesh(fg, hairMat({ spec: .13, second: .14, warm: [1, .9, .8], rim: .2, back: .25 })); fibres.receiveShadow = true; fibres.frustumCulled = false; root.add(fibres);
  // scalp shell: dips under the skin at the hairline
  const cg = new THREE.SphereGeometry(1, 40, 28), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), line = z > 0 ? lerp(.22, .66, smooth(0, .75, z)) : lerp(.22, -.62, smooth(0, .6, -z)), f = lerp(.90, 1.075, smooth(line - .02, line + .10, y)); cp.setXYZ(i, x * .080 * f, .118 + y * .118 * f, z * .098 * f * (z > 0 ? lerp(.70, 1, smooth(line - .06, line + .06, y)) : 1)); } cg.computeVertexNormals();
  mesh(cg, extend(toon({ color: '#8a847d', rim: .1, rough: .8 }), 'kscalp', {}, s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vH;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position * 1000.;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vH;\n' + NOISE + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n{ float u = atan(vH.x, vH.y - 100.) * 80. + sin(vH.z * .05) * 4., k = n3(vec3(u, vH.z * .03, vH.y * .02)); diffuseColor.rgb *= mix(.75, .25 + 1.1 * k, clamp(1.6 - fwidth(u) * 1.2, 0., 1.)); }'); }), 0, root);

  // per-frame bend: every lock is walked root to tip with fixed segment lengths, so it never stretches
  const q1 = new THREE.Quaternion(), q2 = q1.clone(), rel = q1.clone(), inv = q1.clone(), c2 = q1.clone(), tq = q1.clone(), [vc, gc, p, d, dh, T, Tp, W, Nr, h] = Array.from({ length: 10 }, () => V());
  const FR = Array.from({ length: RINGS }, () => ({ p: V(), W: V(), N: V(), T: V(), hw: 0, hh: 0 })), sideV = V(); let fv = 0;
  function weave(q) { // lay this lock's fibres along the rings just computed
    for (const f of FS[q]) { const b = fv; for (let j = 0; j <= FM; j++) { const t = j / FM, x = (t + (1 - t) * f.g * .15) * f.len * (RINGS - 1), i = Math.min(RINGS - 2, Math.floor(x)), k = x - i, A = FR[i], B = FR[i + 1], g = smooth(.2, 1, t) * (f.fly ? .4 : .88), wb = (f.fly ? .006 : .0012) * t, tp = 1 + .9 * t * t, u = (lerp(f.u, f.su, g) * lerp(A.hw, B.hw, k)) * tp * .92 + Math.sin(t * 8 + f.q) * wb + Math.sin(t * 5 + f.ph) * .0035 * t, w = (lerp(f.w, f.sw, g) * lerp(A.hh, B.hh, k)) * .95 + Math.cos(t * 7 + f.q * 2) * wb * .6;
        const wx = lerp(A.W.x, B.W.x, k), wy = lerp(A.W.y, B.W.y, k), wz = lerp(A.W.z, B.W.z, k), nx = lerp(A.N.x, B.N.x, k), ny = lerp(A.N.y, B.N.y, k), nz = lerp(A.N.z, B.N.z, k), px = lerp(A.p.x, B.p.x, k) + wx * u + nx * w, py = lerp(A.p.y, B.p.y, k) + wy * u + ny * w, pz = lerp(A.p.z, B.p.z, k) + wz * u + nz * w, hw = f.wd * (1 - .8 * t * t), nu = f.u * .55, l = 1 / Math.hypot(nx * .9 + wx * nu, ny * .9 + wy * nu, nz * .9 + wz * nu);
        for (let e = -1; e < 2; e += 2, fv++) { fP[fv * 3] = px + wx * hw * e; fP[fv * 3 + 1] = py + wy * hw * e; fP[fv * 3 + 2] = pz + wz * hw * e; fN[fv * 3] = (nx * .9 + wx * nu) * l; fN[fv * 3 + 1] = (ny * .9 + wy * nu) * l; fN[fv * 3 + 2] = (nz * .9 + wz * nu) * l; fT[fv * 3] = lerp(A.T.x, B.T.x, k); fT[fv * 3 + 1] = lerp(A.T.y, B.T.y, k); fT[fv * 3 + 2] = lerp(A.T.z, B.T.z, k); } } } }
  function update(t = 0, vel) {
    fv = 0; let chest = root.parent; while (chest && chest.name !== 'chest') chest = chest.parent;
    root.updateWorldMatrix(true, false); root.getWorldQuaternion(q1); if (chest) chest.getWorldQuaternion(q2); else q2.copy(q1); // the mane hangs from the head but rests in the chest's frame
    rel.copy(q1).invert().multiply(q2); inv.copy(rel).invert(); c2.copy(q2).invert();
    vc.set(0, 0, 0); if (vel) vc.copy(vel).applyQuaternion(c2); const sp = vc.length(); if (sp > 1e-5) vc.multiplyScalar(-2.4 * Math.tanh((sp / 9) ** 1.3) / sp); if (vc.z > 0) vc.z *= .12; vc.y *= vc.y < 0 ? .5 : .55; if (vc.y > 0) vc.z -= vc.y * .5;
    gc.set(0, -1, 0).applyQuaternion(c2).add(h.set(0, 1, 0)).multiplyScalar(.7); if (gc.z > 0) gc.z *= .15; const calm = .05 + .10 * Math.min(1, sp / 8);
    let v = 0, lq = 0;
    for (const l of locks) {
      p.copy(l.root).applyQuaternion(inv); W.copy(l.W0).applyQuaternion(inv); Tp.copy(l.seg[0]).applyQuaternion(inv).normalize(); const free = l.kind !== 'tuft' && l.kind !== 'frame' && l.kind !== 'line', line = l.kind === 'line';
      for (let i = 0; i < RINGS; i++) {
        const k = i / (RINGS - 1), f = smooth(.05, .75, k) * l.stiff, s = l.seg[Math.min(i, RINGS - 2)], a = t * 3.1 - k * 3.4 + l.seed * .5;
        dh.copy(s).applyQuaternion(inv).normalize().lerp(d.copy(s).normalize(), free ? smooth(.1, .5, k) : 0).addScaledVector(vc, f).addScaledVector(gc, f);
        dh.x += Math.sin(a) * calm * f; dh.y += Math.sin(a * 1.7 + 1.1) * calm * f * .6; dh.z += Math.sin(a * 1.3 + 2) * calm * f * .3; T.copy(dh.normalize());
        W.applyQuaternion(tq.setFromUnitVectors(Tp, T)); Tp.copy(T); Nr.crossVectors(W, T).normalize(); // Nr = outer face
        const tip = 1 - (k - .3) / .7, hw = l.w * .5 * (k < .3 ? lerp(line ? 1 : .55, 1, smooth(0, .3, k)) : tip ** .72), hh = l.h * .5 * (k < .3 ? lerp(.7, 1, k / .3) : tip ** .6) + .0004;
        if (i) {
          h.copy(p).applyQuaternion(rel); const R = SK.r, ex = h.x / (R[0] + hh), ey = (h.y - SK.c[1]) / (R[1] + hh), ez = h.z / (R[2] + hh), er = Math.sqrt(ex * ex + ey * ey + ez * ez); if (er < 1 && k > .12) h.set(ex / er * (R[0] + hh), SK.c[1] + ey / er * (R[1] + hh), ez / er * (R[2] + hh));
          const zf = (line ? lerp(.090, .012, smooth(.1, .5, k)) : lerp(.075, .012, smooth(0, .25, k))) - Math.abs(W.z) * hw; if (h.z > zf) h.z = zf; // never forward of the mask's rim
          p.copy(h).applyQuaternion(inv);
          if (p.y < .045) { const e = .098 + Math.hypot(W.x, W.z) * hw + hh, r = Math.hypot(p.x, p.z + .012) || 1e-5, q = lerp(r, Math.max(r, e), smooth(.045, .0, p.y)); p.x *= q / r; p.z = (p.z + .012) * q / r - .012; } // round the neck
          if (free) { const e = Math.abs(W.z) * hw + Math.abs(Nr.z) * hh, ye = p.y - Math.abs(W.y) * hw - Math.abs(Nr.y) * hh, lim = lerp(BACK.z, .02, smooth(BACK.y + .05, .17, ye)) - e - l.layer * .012 * smooth(.3, .6, k); if (p.z > lim) p.z = lim; }
          else { const lo = -.088 + Math.abs(W.y) * hw + hh; if (p.y < lo) p.y = lo; }
        }
        { const R = FR[i]; R.p.copy(p).applyQuaternion(rel); R.W.copy(W).applyQuaternion(rel); R.N.copy(Nr).applyQuaternion(rel); R.T.copy(T).applyQuaternion(rel); R.hw = hw; R.hh = hh; } const ck = (l.kind === 'frame' || l.kind === 'tuft' ? 0 : .5) * smooth(0, .12, k) * smooth(1, .6, k) + .01;
        for (let q = 0; q < SIDES; q++, v++) { // lens section with a ridge down the outer face
          const an = q / SIDES * 6.2832, cx = Math.cos(an), sy = Math.sin(an); h.copy(p).addScaledVector(W, cx * hw * ck).addScaledVector(Nr, sy * hh * ck).applyQuaternion(rel).toArray(P, v * 3);
          d.set(0, 0, 0).addScaledVector(W, cx * hh).addScaledVector(Nr, sy * hw).addScaledVector(T, (hw + hh) * .12 * k).normalize().applyQuaternion(rel).toArray(Nn, v * 3); d.copy(T).applyQuaternion(rel).toArray(Tn, v * 3);
        }
        if (i < RINGS - 1) p.addScaledVector(T, s.length());
      }
      h.copy(p).addScaledVector(T, .003).applyQuaternion(rel).toArray(P, v * 3); d.copy(T).applyQuaternion(rel); d.toArray(Nn, v * 3); d.toArray(Tn, v * 3); v++; weave(lq++);
    }
    afP.needsUpdate = afN.needsUpdate = afT.needsUpdate = true; aP.needsUpdate = aN.needsUpdate = aT.needsUpdate = true;
  }
  update(0); return { root, update, locks: m };
}
