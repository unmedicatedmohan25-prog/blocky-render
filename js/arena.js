// Broken stone bridge between two cliff temples under a huge red moon.
// buildArena() -> { group, update(t, s), groundY(x, z) }   s = { broken, stones, dark, village, ...optional knobs, see update() }
import { THREE, V, toon, glow, outline, clamp, lerp, smooth, rng } from './core.js';

// ---------- recommended shared-light values (never applied here) ----------
export const LIGHT = { key: 2.5, keyDir: V(-4, 8, 6), keyColor: '#ffdcd2', hemi: 1.1, hemiSky: '#6f86a8', hemiGround: '#2b2422', rim: '#ff5038', rimDir: V(-.25, .45, -.85).normalize(), rimAmt: 1.1 };
export const applyLight = ({ key, keyDir, hemi }, U) => { key.intensity = LIGHT.key; key.color.set(LIGHT.keyColor); keyDir.copy(LIGHT.keyDir); hemi.intensity = LIGHT.hemi; hemi.color.set(LIGHT.hemiSky); hemi.groundColor.set(LIGHT.hemiGround); U.rim.value.set(LIGHT.rim); U.rimDir.value.copy(LIGHT.rimDir); U.rimAmt.value = LIGHT.rimAmt; };
export const MOON = [0, 5.2, 8.6]; // default moon: azimuth, elevation, angular radius in degrees
export const CHASM = { x0: 1, x1: 3.5 }, VOID_Y = -60;
// lamp flames: [x, y, z, reach]. The arena lights its own stone with them; handy for placing a warm PointLight on a fighter.
export const LAMPS = [[-6.6, 1.2, -2.8, 3.6], [-2.4, 1.2, -2.8, 3.6], [4.6, 1.2, -2.8, 3.6], [8.8, 1.2, -2.8, 3.6], [-19, 2.6, 0, 7], [19, 2.6, 0, 7], [-29.2, 3, 0, 9], [29.2, 3, 0, 9], [-11, 1.2, 2.8, 3.6], [11, 1.2, 2.8, 3.6]];

// ---------- floating stair ----------
const STAIR = [[1.5, .5, 0, .56], [2.2, 1.4, .72, .55], [2.9, 2.3, -.72, .57], [3.6, 3.2, .72, .55], [4.3, 4.1, -.72, .56], [5, 5, 0, .64]];
export const STONES = STAIR.length;
// centre of the flat top of stone i. Flat, level and still once risen; usable radius about 0.5 m.
export function stonePos(i, s = {}) { const [x, y, z] = STAIR[clamp(i, 0, STONES - 1)], k = clamp((s.stones ?? 0) * 1.75 - i * .15), e = 1 - (1 - k) ** 3; return V(x, lerp(-9 - i, y, e), z); }

// ---------- geometry bag: flat-shaded triangles with vertex colours, merged ----------
const C = h => { const c = new THREE.Color(h), q = c.getHSL({}); if (q.h > .57 && q.h < .935) { const l = (c.r * .3 + c.g * .5 + c.b * .2) * .52; c.setRGB(l, l * 1.01, l * 1.04); } return c; }, P = V(); // the violet tints of the first look read as grey granite of the same relative lightness
class Bag {
  constructor() { this.p = []; this.c = []; this.e = []; this.ev = 0; this.m = new THREE.Matrix4(); }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.m.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s)); if (this.base) this.m.premultiply(this.base); return this; }
  tri(a, b, c, k, e0 = this.ev, e1 = this.ev) { this.e.push(e0, e1, e1); for (const q of [a, b, c]) { P.set(q[0], q[1], q[2]).applyMatrix4(this.m); this.p.push(P.x, P.y, P.z); this.c.push(k.r, k.g, k.b); } }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  // rings bottom -> top, each an array of [x,y,z]; col = Color or (ring, i) => Color
  loft(rings, col, top = true, bottom = false) {
    const n = rings[0].length, f = typeof col === 'function' ? col : () => col, big = rings.reduce((a, r) => Math.abs(area(r)) > Math.abs(a) ? area(r) : a, 0), pos = big > 0;
    for (let r = 0; r + 1 < rings.length; r++) for (let j = 0; j < n; j++) { const a = rings[r][j], b = rings[r][(j + 1) % n], c = rings[r + 1][j], d = rings[r + 1][(j + 1) % n], k = f(r, j); if (pos) { this.tri(a, c, b, k); this.tri(b, c, d, k); } else { this.tri(a, b, c, k); this.tri(b, d, c, k); } }
    const cap = (R, up, k) => { const o = [0, 1, 2].map(i => R.reduce((s, q) => s + q[i], 0) / n); for (let j = 0; j < n; j++) { const a = R[j], b = R[(j + 1) % n]; pos === up ? this.tri(o, b, a, k, this.ev, this.ev || 1) : this.tri(o, a, b, k, this.ev, this.ev || 1); } };
    if (top) cap(rings.at(-1), true, f(rings.length - 1, 0)); if (bottom) cap(rings[0], false, f(0, 0)); return this;
  }
  lathe(prof, n, col, sc = 0, ph = 0) { return this.loft(prof.map(([r, y]) => Array.from({ length: n }, (_, i) => { const a = (i + ph) / n * 6.28318, q = r * (1 + sc * (i % 2 ? -1 : 1)); return [Math.cos(a) * q, y, Math.sin(a) * q]; })), col, true, true); }
  // chamfered box centred at the current matrix, corners jittered
  box(w, h, d, k, ch = .02, jit = 0, R) {
    const v = {}, hs = [w / 2, h / 2, d / 2]; ch = Math.min(ch, w * .3, h * .3, d * .3);
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const j = [0, 1, 2].map(() => jit ? (R() - .5) * 2 * jit : 0), s = [x, y, z]; for (let a = 0; a < 3; a++) v[[x, y, z, a]] = s.map((q, i) => q * (hs[i] - (i === a ? 0 : ch)) + j[i]); }
    const T = (a, b, c) => { const u = [0, 1, 2].map(i => b[i] - a[i]), w2 = [0, 1, 2].map(i => c[i] - a[i]), n = [u[1] * w2[2] - u[2] * w2[1], u[2] * w2[0] - u[0] * w2[2], u[0] * w2[1] - u[1] * w2[0]]; n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]) > 0 ? this.tri(a, b, c, k) : this.tri(a, c, b, k); };
    const Qd = (a, b, c, e) => { T(a, b, c); T(a, c, e); };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, g = (sa, sb, sc, ax) => { const s = []; s[a] = sa; s[b] = sb; s[c] = sc; return v[[...s, ax]]; };
      for (const s of [-1, 1]) Qd(g(s, -1, -1, a), g(s, 1, -1, a), g(s, 1, 1, a), g(s, -1, 1, a));
      if (ch > 0) for (const s of [-1, 1]) for (const t of [-1, 1]) Qd(g(-1, s, t, b), g(1, s, t, b), g(1, s, t, c), g(-1, s, t, c)); }
    if (ch > 0) for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) T(v[[x, y, z, 0]], v[[x, y, z, 1]], v[[x, y, z, 2]]); return this;
  }
  // faces that meet at less than the crease angle share a smooth normal
  geo(crease = 42) { const g = new THREE.BufferGeometry(), p = this.p, nT = p.length / 9, fn = new Float32Array(nT * 3), un = new Float32Array(nT * 3), N = new Float32Array(p.length), map = new Map(), cs = Math.cos(crease * Math.PI / 180); let mx = 1; for (const v of p) if (Math.abs(v) > mx) mx = Math.abs(v); const sc = Math.min(2000, 65000 / mx), key = i => (Math.round(p[i] * sc) + 65536) * 17179869184 + (Math.round(p[i + 1] * sc) + 65536) * 131072 + Math.round(p[i + 2] * sc) + 65536;
    for (let t = 0; t < nT; t++) { const i = t * 9, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; fn[t * 3] = x; fn[t * 3 + 1] = y; fn[t * 3 + 2] = z; un[t * 3] = x / l; un[t * 3 + 1] = y / l; un[t * 3 + 2] = z / l; for (let k = 0; k < 3; k++) { const q = key(i + k * 3), a = map.get(q); if (a) a.push(t); else map.set(q, [t]); } }
    for (let t = 0; t < nT; t++) { const ux = un[t * 3], uy = un[t * 3 + 1], uz = un[t * 3 + 2]; for (let k = 0; k < 3; k++) { const i = t * 9 + k * 3; let x = 0, y = 0, z = 0; for (const q of map.get(key(i))) if (un[q * 3] * ux + un[q * 3 + 1] * uy + un[q * 3 + 2] * uz > cs) { x += fn[q * 3]; y += fn[q * 3 + 1]; z += fn[q * 3 + 2]; } const l = Math.hypot(x, y, z), ok = l > 1e-12; N[i] = ok ? x / l : ux; N[i + 1] = ok ? y / l : uy; N[i + 2] = ok ? z / l : uz; } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('ed', new THREE.Float32BufferAttribute(this.e, 1)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g; }
  get tris() { return this.p.length / 9; }
}
const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[2] - b[0] * a[2]; } return s; };
const vary = (hex, R, v = .1) => { const c = C(hex), k = 1 + (R() - .5) * 2 * v, w = (R() - .5) * v * .7; c.r *= k * (1 + w); c.g *= k; c.b *= k * (1 - w); return c; };
const hash = x => { const s = Math.sin(x * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

// ---------- baked textures (all tileable, deterministic) ----------
const mod = (a, n) => ((a % n) + n) % n;
function lattice(n, seed) { const R = rng(seed), a = new Float32Array(n * n); for (let i = 0; i < n * n; i++) a[i] = R(); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x0 = mod(X, n), x1 = mod(X + 1, n), y0 = mod(Y, n) * n, y1 = mod(Y + 1, n) * n; return (a[y0 + x0] * (1 - u) + a[y0 + x1] * u) * (1 - v) + (a[y1 + x0] * (1 - u) + a[y1 + x1] * u) * v; }; }
function fbm(seed, base = 4, oct = 5) { const L = Array.from({ length: oct }, (_, i) => lattice(base << i, seed + i * 7)); return (u, v) => { let s = 0, a = .5, w = 0; for (let i = 0; i < oct; i++) { s += a * L[i](u * (base << i), v * (base << i)); w += a; a *= .5; } return s / w; }; }
function tex(data, w, h, mip = true, wrap = THREE.RepeatWrapping) { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = wrap; t.magFilter = THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mip; t.anisotropy = mip ? 4 : 1; t.needsUpdate = true; return t; }
function noiseTex() { const n = 512, d = new Uint8Array(n * n * 4), a = fbm(3, 4, 6), b = fbm(91, 4, 6), c = fbm(47, 8, 5); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, u = x / n, v = y / n; const st = q => clamp((q - .5) * 1.9 + .5) * 255; d[i] = st(a(u, v)); d[i + 1] = st(b(u, v)); d[i + 2] = (1 - Math.abs(c(u, v) * 2 - 1)) * 255; d[i + 3] = 255; } return tex(d, n, n, false); }
function slopes(h, n, k, extra) { // height field -> RG = slope, B = extra tone, A = height; mipmaps flatten the relief by themselves at distance
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[(y & n - 1) * n + (x & n - 1)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = clamp((at(x + 1, y) - at(x - 1, y)) * k * .5 + .5) * 255; d[i + 1] = clamp((at(x, y + 1) - at(x, y - 1)) * k * .5 + .5) * 255; d[i + 2] = clamp(extra ? extra[y * n + x] : h[y * n + x]) * 255; d[i + 3] = clamp(h[y * n + x]) * 255; } return tex(d, n, n);
}
function stoneTex() { // weathered granite: lumps, crystals, pits and a few natural fractures
  const n = 1024, H = new Float32Array(n * n), T = new Float32Array(n * n), f = fbm(11, 4, 6), g = fbm(23, 8, 5), e = fbm(35, 48, 3), c = fbm(52, 5, 6), R = rng(5), sp = new Float32Array(n * n); for (let i = 0; i < n * n; i++) sp[i] = R();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = y * n + x, a = f(u, v), b = g(u, v), q = e(u, v), gate = smooth(.50, .60, f(u + .37, v + .11)), cr = (1 - smooth(.002, .013, Math.abs(c(u, v) - .5))) * gate, pit = smooth(.60, .72, q), cry = sp[(y >> 1) * n + (x >> 1)], big = sp[((y >> 2) * 7 + 3 & n - 1) * n + (x >> 2)];
    const flake = smooth(.5, .53, a * .55 + b * .45); // edge of a flaked layer
    H[i] = clamp(.20 + a * .34 + b * .20 + flake * .07 + (q - .5) * .13 - pit * .07 - cr * .22 + (cry - .5) * .022);
    T[i] = clamp(.5 + (a - .5) * .5 + (b - .5) * .45 + (cry - .5) * .20 + (big > .9 ? .13 : big < .12 ? -.13 : 0) - cr * .30 - pit * .10 + flake * .05);
  } return slopes(H, n, 7, T);
}
function hammerTex() { // hand-hammered dimples
  const n = 256, G = 9, H = new Float32Array(n * n), R = rng(71), pt = Array.from({ length: G * G }, () => [R(), R(), R()]), f = fbm(73, 6, 4), T = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * G, Y = y / n * G, cx = Math.floor(X), cy = Math.floor(Y); let m = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = pt[mod(cy + q, G) * G + mod(cx + p, G)]; m = Math.min(m, Math.hypot(cx + p + o[0] - X, cy + q + o[1] - Y) + o[2] * .12); } H[y * n + x] = m * m * .75; T[y * n + x] = f(x / n, y / n); } return slopes(H, n, 5, T);
}
function moonTex() { // near side albedo map: dark lava seas, bright cratered highlands, ray systems. R = tone
  const n = 1024, t = new Float32Array(n * n), f = fbm(61, 4, 6), g = fbm(77, 9, 6), w = fbm(83, 6, 5), R = rng(19);
  const seas = [[-.30, .52, .30, .27], [.22, .47, .19, .17], [.38, .15, .24, .19], [.72, .30, .10, .13], [-.62, .18, .27, .42], [-.18, -.30, .22, .19], [-.52, -.40, .12, .12], [.62, -.08, .14, .19], [.43, -.22, .10, .10], [-.05, .84, .50, .06], [-.28, .08, .24, .15], [.05, .16, .10, .09]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * 2 - 1, Y = y / n * 2 - 1, r = Math.hypot(X, Y); if (r > 1.02) continue; const k = Math.asin(Math.min(1, r)) / (r || 1) * .64, u = .5 + X * k * .5, v = .5 + Y * k * .5, a = f(u, v), b = g(u * 2 % 1, v * 2 % 1), c = w(u, v), wx = X + (c - .5) * .34, wy = Y + (a - .5) * .34; let m = 0; for (const [sx, sy, rx, ry] of seas) m = Math.max(m, 1 - smooth(.62, 1.16, Math.hypot((wx - sx) / rx, (wy - sy) / ry) + (b - .5) * .5)); t[y * n + x] = lerp(.72 + (a - .5) * .34 + (b - .5) * .42, .30 + (b - .5) * .20 + (a - .5) * .22, m); }
  const cr = [[-.10, -.70, .045, 1], [-.33, .17, .036, .6], [-.61, .14, .022, .5], [-.68, .40, .02, .6], [.05, -.42, .05, 0], [.02, -.52, .055, 0], [-.13, .78, .04, 0]]; for (let i = 0; i < 620; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .985; cr.push([Math.cos(a) * q, Math.sin(a) * q, .0045 + .038 * R() ** 4, i % 60 === 0 ? .3 : 0]); }
  for (const [cx, cy, r, ray] of cr) { const q = Math.hypot(cx, cy), nz = Math.max(.2, Math.sqrt(Math.max(0, 1 - q * q))), ux = cx / (q || 1), uy = cy / (q || 1), ext = r * (ray ? 16 : 1.7), lim = z => Math.min(n - 1, Math.max(0, Math.round((z + 1) / 2 * n))), x0 = lim(cx - ext), x1 = lim(cx + ext), y0 = lim(cy - ext), y1 = lim(cy + ext), amp = .5 + R() * .7;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x / n * 2 - 1 - cx, dy = y / n * 2 - 1 - cy, rad = dx * ux + dy * uy, tan = -dx * uy + dy * ux, e = Math.hypot(rad / nz, tan) / r, i = y * n + x, lit = (-dx * .7 + dy * .7) / r; if (e < 1.7) t[i] += amp * ((-.07 - lit * .09) * (1 - smooth(.6, 1, e)) + .11 * smooth(.7, .97, e) * (1 - smooth(1, 1.65, e)) * (1 + lit * .5));
      if (ray) { const an = Math.atan2(tan, rad / nz), s = Math.sin(an * 5 + cx * 40) * .5 + Math.sin(an * 11 + cy * 30) * .35 + Math.sin(an * 23) * .25; t[i] += ray * .22 * smooth(-.2, .9, s) * (1 - smooth(1, 15, e)) ** 2; } } }
  const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = clamp(t[i]) * 255; d[i * 4 + 3] = 255; } return tex(d, n, n, true, THREE.ClampToEdgeWrapping);
}
function bankTex() { // rolling cloud bank. R = light that reaches it from above and behind, A = coverage
  const W = 2048, Hh = 512, D = new Float32Array(W * Hh), p = fbm(15, 5, 5), q = [fbm(16, 8, 1), fbm(17, 16, 1), fbm(18, 32, 1), fbm(19, 64, 1), fbm(20, 128, 1)], wp = fbm(21, 6, 3);
  for (let x = 0; x < W; x++) { const u = x / W, top = .30 + .62 * smooth(.28, .72, p(u, .3)); for (let y = 0; y < Hh; y++) { const v = y / Hh, w = (wp(u, v * .25) - .5) * .05; let b = 0, a = .5; for (const f of q) { b += a * Math.abs(f(u + w, v * .25 + w) * 2 - 1); a *= .52; } D[y * W + x] = top - v - b * .62 + .12; } }
  const d = new Uint8Array(W * Hh * 4); let acc = new Float32Array(W), nx = new Float32Array(W); for (let y = Hh - 1; y >= 0; y--) { for (let x = 0; x < W; x++) { const i = y * W + x, den = clamp(D[i] * 4); nx[x] = (acc[mod(x - 1, W)] * .25 + acc[x] * .5 + acc[mod(x + 1, W)] * .25) * .985 + den; d[i * 4] = Math.exp(-nx[x] * .045) * 255; d[i * 4 + 3] = smooth(0, .20, D[i]) * 255; } [acc, nx] = [nx, acc]; } return tex(d, W, Hh);
}
const NUMS = [3, 7, 9, 12, 18, 21, 26, 34, 41, 47, 55, 58, 63, 72, 80, 88, 94, 105, 116, 132, 150, 208, 311];
function numberTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 120px Ink'; for (let i = 0; i < 23; i++) g.fillText(NUMS[i], (i % 4) * 256 + 128, Math.floor(i / 4) * 170 + 88); g.lineWidth = 24; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.28318, q = 1 + Math.sin(a) ** 2; g.lineTo(3 * 256 + 128 + 100 * Math.cos(a) / q, 5 * 170 + 85 + 128 * Math.sin(a) * Math.cos(a) / q); } g.closePath(); g.stroke(); const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; return t; }

// ---------- shaders ----------
const uni = { uT: { value: 0 }, uDark: { value: 0 }, uLamp: { value: LAMPS.map(a => new THREE.Vector4(...a)) }, uFl: { value: 1 }, tD: { value: null }, tN: { value: null }, tH: { value: null }, uM: { value: new THREE.Vector3(...MOON) } };
// air: slate blue at night, a little dull red in the direction of the moon; thicker with distance and in the gorge
const FOG = `vec3 moonDir(){ vec2 r=radians(uM.xy); return vec3(sin(r.x)*cos(r.y),sin(r.y),-cos(r.x)*cos(r.y)); }
  float toMoon(vec3 d){ vec2 r=vec2(sin(radians(uM.x)),-cos(radians(uM.x))); return pow(max(0.,dot(d.xz/max(length(d.xz),1e-3),r)),7.); }
  vec3 hazeCol(vec3 d){ return mix(vec3(.036,.053,.072), vec3(.070,.049,.049), toMoon(d)); }
  
  #ifndef HZ
  #define HZ 1.
  #endif
  vec3 haze(vec3 c, vec3 wp){ vec3 d=wp-cameraPosition; float D=length(d); float f=1.-exp(-max(D-9.,0.)*.0095*HZ); float g=smoothstep(-5.,-46.,wp.y); if(g>0.){ float n=textureLod(tN,wp.xz*.017+vec2(uT*.0016,wp.y*.013),0.).r*.65+textureLod(tN,wp.xz*.037+vec2(-uT*.003,wp.y*.05),0.).g*.35; f=max(f,f+(1.-f)*g*(.02+.80*smoothstep(.46,.76,n))); } return mix(c, hazeCol(d/D)*(1.+.9*g), f); }`;
// weathered stone and metal. scale = texture repeats per metre; kind = 'stone' | 'cliff' | 'land' | 'metal'
function stone(o = {}) {
  const { scale = .42, kind = 'stone', bump = 1, ...p } = o, metal = kind === 'metal', m = toon({ color: '#ffffff', rim: 0, vertexColors: true, rough: metal ? .4 : .86, metal: metal ? 1 : 0, ...p }), base = m.onBeforeCompile, uS = { value: scale }, uB = { value: bump };
  m.userData.uShade.value.setRGB(1.0, .98, .78); m.defines = { ...m.defines, ['K_' + kind.toUpperCase()]: 1 };
  m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, uni, { uS, uB });
    s.vertexShader = 'attribute float ed; varying vec3 vWP, vLP, vLN; varying float vE;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
      vWP=(modelMatrix*w).xyz; vLP=position; vLN=normal; vE=ed; }`);
    s.fragmentShader = `varying vec3 vWP, vLP, vLN; varying float vE; uniform sampler2D tD,tN,tH; uniform vec4 uLamp[${LAMPS.length}]; uniform float uS,uB,uDark,uFl,uT; uniform vec3 uM; uniform mat3 normalMatrix;
      #if defined(K_LAND)
      #define HZ mix(.25,2.2,smoothstep(120.,150.,D))
      #endif
      vec3 gN; float gW=0., gP=0., gR=1.;\n` + FOG + `
      // what a wet floor mirrors: sky, moon, broken parapet, bell posts, lamp flames
      vec3 mirror(vec3 wp, vec3 r){ r.y=abs(r.y); vec3 md=moonDir(); float an=acos(clamp(dot(r,md),-1.,1.)), R=radians(uM.z); vec3 c=mix(hazeCol(r)*vec3(.75,.68,.60),vec3(.018,.026,.040),smoothstep(0.,.55,r.y)); c+=vec3(.15,.020,.010)*exp(-max(an-R,0.)*8.);
        c=mix(c,vec3(.90,.115,.050),smoothstep(R*1.12,R*.80,an));
        if(r.z<-.02){ float t=(-2.78-wp.z)/r.z; vec2 h=vec2(wp.x+r.x*t,r.y*t); float top=.34+.4*textureLod(tN,vec2(h.x*.19,.4),0.).r; float o=1.-smoothstep(top,top+.10,h.y); for(int i=0;i<4;i++){ float px=i==0?-8.4:i==1?-3.6:i==2?5.8:10.6; o=max(o,(1.-smoothstep(.13,.24,abs(h.x-px)))*(1.-smoothstep(3.8,4.1,h.y))); } c=mix(c,vec3(.016,.018,.022),o*.92); }
        for(int i=0;i<4;i++){ vec3 L=uLamp[i].xyz-wp; float t=dot(L,r); if(t>0.){ float q=length((L-r*t)*vec3(1.,.45,1.)); c+=vec3(2.6,1.0,.26)*uFl*exp(-q*q*70.)+vec3(.20,.075,.018)*exp(-q*3.4); } } return c; }\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n0=normalize(vLN), n=abs(n0), aU,aV; vec2 q; if(n.y>.62){ q=vLP.xz; aU=vec3(1.,0.,0.); aV=vec3(0.,0.,1.); } else if(n.x>n.z){ q=vLP.zy; aU=vec3(0.,0.,1.); aV=vec3(0.,1.,0.); } else { q=vLP.xy; aU=vec3(1.,0.,0.); aV=vec3(0.,1.,0.); }
        #if defined(K_METAL)
          vec4 a=texture2D(tH,q*uS), b=texture2D(tD,q*uS*.9+.2); vec2 g=(a.rg-.5)*1.1+(b.rg-.5)*.5; float iron=1.-smoothstep(.10,.30,diffuseColor.r-diffuseColor.b);
          float age=smoothstep(.26,.56,a.b*.6+b.b*.4+(1.-a.a)*.05); vec3 brass=mix(diffuseColor.rgb*vec3(1.05,.95,.8),diffuseColor.rgb*vec3(.30,.27,.26),age); float pat=smoothstep(.60,.78,b.a*.5+texture2D(tD,q*uS*.31).b*.55)*(1.-iron); brass=mix(brass*vec3(.80,.86,.95),vec3(.055,.105,.085),pat*.75);
          vec3 fe=mix(vec3(.10,.10,.105),vec3(.085,.045,.026),smoothstep(.42,.62,b.b)); diffuseColor.rgb=mix(brass,fe,iron); gR=mix(.27,.55,age)+.3*pat+.12*iron; gW=pat;
        #else
          #if defined(K_STONE)
          q+=vColor.xy*23.;
          #endif
          vec4 a=texture2D(tD,q*uS), b=texture2D(tD,q.yx*uS*3.3+.37); vec3 big=texture2D(tN,q*uS*.16+.21).rgb; vec2 g=(a.rg-.5)*1.35+(b.gr-.5)*1.0;
          #if defined(K_CLIFF)
          vec4 c4=texture2D(tD,q*uS*.23+.61); g+=(c4.rg-.5)*2.2; float strat=texture2D(tN,vec2(q.x*.012,vLP.y*.16+big.r*.10)).r; diffuseColor.rgb*=(.45+.95*strat)*(.62+.75*c4.b); g*=1.35;
          #endif
          float t=a.b*.6+b.b*.4; diffuseColor.rgb*=.30+1.38*t; diffuseColor.rgb*=mix(vec3(.88,.94,1.0),vec3(1.12,1.0,.84),smoothstep(.3,.7,big.g)); diffuseColor.rgb*=.66+.62*big.r;
          float side=1.-smoothstep(.3,.7,n.y); float run=texture2D(tN,vec2(q.x*.55,q.y*.045+.3)).g; diffuseColor.rgb*=1.-side*.50*smoothstep(.48,.72,run);
          float rim=pow(clamp(vE,0.,1.),9.); float low=1.-a.a;
          #if defined(K_LAND)
          rim=0.;
          #endif
          diffuseColor.rgb*=1.-.62*rim*(.5+.5*low);
          float mossy=smoothstep(.46,.70,big.b*.40+low*.35+rim*.42+n0.y*.10*step(0.,n0.y)-.10*side);
          #if defined(K_CLIFF)
          mossy=max(mossy*.6,smoothstep(.45,.8,n0.y)*smoothstep(.3,.55,big.g));
          #endif
          #if defined(K_LAND)
          mossy=0.; diffuseColor.rgb*=vec3(1.10,1.,.74);
          #endif
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.036,.015)*(.25+1.6*b.b),mossy*.80); g+=(texture2D(tD,q*uS*7.3).rg-.5)*1.3*mossy; gR=.92-.22*a.a;
          #if defined(K_STONE)
          diffuseColor.rgb*=vec3(.80,.97,.96);
          { float fl=smoothstep(.80,.95,n0.y)*smoothstep(-.09,-.05,vWP.y)*(1.-smoothstep(.02,.05,vWP.y))*(1.-smoothstep(2.62,2.72,abs(vWP.z))); float wn=textureLod(tN,vWP.xz*.115+vec2(.13,.52),0.).r*.62+textureLod(tN,vWP.xz*.36+.4,0.).g*.38;
            float lvl=wn+(.5-a.a)*.36+rim*.05; gP=fl*smoothstep(.565,.600,lvl); gW=fl*smoothstep(.34,.58,lvl);
            float damp=max(gW,side*.6*smoothstep(.50,.72,run)); diffuseColor.rgb*=mix(1.,.50,damp)*mix(1.,.55,gP); gR=mix(gR,.34,damp*.85); gR=mix(gR,.24,gP); g*=1.-.45*gW; g*=1.-gP; if(gP>0.) g+=(texture2D(tN,vWP.xz*.9+uT*.012).rg-.5)*.012*gP; }
          #endif
        #endif
          gN=normalize(n0-(aU*g.x+aV*g.y)*uB*1.5); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=gR;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n #if defined(K_METAL)\n metalnessFactor=1.-.8*gW;\n #endif')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifndef USE_INSTANCING
          normal=normalize(normalMatrix*gN);
        #endif`)
      .replace('#include <opaque_fragment>', `{ vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz), v=normalize(cameraPosition-vWP); float w=0.; for(int i=0;i<${LAMPS.length};i++){ vec3 L=uLamp[i].xyz-vWP; float D=length(L), r=uLamp[i].w; if(D<r){ float e=1.-D/r; w+=e*e*(.18+.82*max(0.,dot(wn,L/D)))/(.10+D*D*.55)*(r*r*.075); } }
        #ifndef K_METAL
          { vec3 ds=reflectedLight.directSpecular; outgoingLight+=ds/(1.+ds*4.)*.7-ds; }
        #endif
          outgoingLight+=diffuseColor.rgb*vec3(2.9,1.18,.36)*min(w,3.2)*uFl;
        #if defined(K_METAL)
          outgoingLight+=diffuseColor.rgb*vec3(2.6,1.,.34)*pow(max(0.,1.-abs(wn.y+.35)),6.)*.25*uFl;
        #endif
        #if defined(K_STONE)
          outgoingLight-=reflectedLight.indirectSpecular*(.45*gW+.45*gP); if(gW>.01){ float F=.03+.97*pow(1.-clamp(dot(wn,v),0.,1.),5.); outgoingLight+=mirror(vWP,reflect(-v,wn))*F*mix(gW*.30,1.,gP); }
        #endif
        #if defined(K_LAND)
          outgoingLight+=(diffuseColor.rgb*5.5+.030)*vec3(1.6,.62,.16)*vE*vE;
        #endif
          outgoingLight=haze(outgoingLight,vWP)*(1.-.88*uDark); }
        #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'arena-' + kind; return m;
}
const SM = (o) => new THREE.ShaderMaterial(o);
function skyMat() {
  return SM({ side: THREE.BackSide, depthWrite: false, uniforms: { ...uni, tM: { value: moonTex() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*viewMatrix*vec4(position*100.+cameraPosition,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D tM,tN; uniform vec3 uM; uniform float uT,uDark; ${FOG}
      float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)+vec2(.11,.37)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
      vec3 N(vec2 u){ return textureLod(tN,u,0.).rgb; }
      float dn(vec2 p){ vec2 w=N(p*.45+.1).rg-.5; return N(p+w*.24).r*.54+N(p*2.6+w*.6).g*.29+N(p*7.3-w*.9).r*.17; }
      float dl(vec2 p){ return N(p).r*.68+N(p*2.6+.07).g*.32; }
      vec3 stars(vec2 u, float n, float th, float sz, float amp){ vec2 g=u*n, id=floor(g); float r=h2(id); if(r<th) return vec3(0.); vec2 o=vec2(h2(id+17.3),h2(id+41.7))*.8+.1; float d=length(fract(g)-o)/n; float b=pow(h2(id+73.1),5.)+.10; float tw=.82+.18*sin(uT*(2.+4.*r)+r*90.); return mix(vec3(1.,.80,.62),vec3(.72,.84,1.),h2(id+9.4))*exp(-d*d/(sz*sz))*b*tw*amp; }
      void main(){ vec3 d=normalize(vD); float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.)), A=az/6.28318;
        vec3 md=moonDir(), mx=normalize(cross(md,vec3(0.,1.,0.))), my=cross(mx,md); float R=radians(uM.z), an=acos(clamp(dot(d,md),-1.,1.)), a=an/R, near=toMoon(d); vec2 p=vec2(dot(d,mx),dot(d,my))/sin(R);
        vec3 hz=hazeCol(d); vec3 c=mix(hz*1.05,mix(vec3(.026,.037,.058),vec3(.032,.034,.050),near),smoothstep(-.02,.26,el)); c=mix(c,vec3(.010,.015,.028),smoothstep(.18,1.,el));
        float disc=1.-smoothstep(.994,1.004,a);
        if(disc<1.){ vec2 u=vec2(az*cos(el),el); vec3 s=stars(u,150.,.78,.00080,.26)+stars(u+3.7,52.,.80,.00105,.75); s+=vec3(.010,.012,.017)*smoothstep(.45,.9,N(vec2(az*.35+el*.5,el*.3)).r); c+=s*smoothstep(.03,.40,el)*smoothstep(1.1,3.2,a)*(1.-disc); }
        c+=(vec3(.20,.024,.014)*exp(-max(a-1.,0.)*3.6)+vec3(.050,.010,.008)*exp(-max(a-1.,0.)*.8))*(1.-disc);
        if(a<1.01){ float t=textureLod(tM,p*.5+.5,0.).r; float mu=sqrt(max(0.,1.-a*a)); t=pow(t,1.75)*1.25; float lim=mix(.28,1.,pow(mu,.6)); float um=.62+.50*smoothstep(-.9,1.,dot(p,normalize(vec2(-.55,.83)))); // limb darkening and the edge of the earth shadow
          vec3 m=mix(vec3(.075,.006,.005),vec3(.70,.060,.026),t)*lim*um; m+=vec3(.26,.060,.024)*smoothstep(.50,1.05,um*lim*t); m=mix(m,hz*1.2,.16*smoothstep(.2,-1.,p.y)+.07); c=mix(c,m,disc); }
        // cloud deck: two sheets seen in perspective, lit from behind by the moon through their thin edges
        float up=d.y+.10; if(d.y>.005){ vec2 q=d.xz/up*.30+vec2(uT*.0011,uT*.0004), pm=md.xz/(md.y+.10)*.30+vec2(uT*.0011,uT*.0004), dir=pm-q; float L=length(dir); dir/=max(L,1e-3); dir*=min(L,1.);
          float cov=N(q*.21+.33).g, n=dn(q), th=mix(.60,.42,smoothstep(.30,.70,cov))+.05*disc; float den=smoothstep(th,th+.25,n), e=smoothstep(.015,.10,d.y);
          float l1=smoothstep(th,th+.34,dl(q+dir*.035)), l2=smoothstep(th,th+.34,dl(q+dir*.095)); float T=exp(-(l1*1.5+l2*1.2)*1.25-den*1.9), al=(1.-exp(-den*4.6))*e; al*=mix(1.,.62,disc);
          float ph=.85*exp(-an*7.)+.07*exp(-an*1.7); vec3 cc=mix(vec3(.020,.027,.040),hz*.62,exp(-d.y*7.)); cc*=mix(vec3(1.),vec3(.62,.50,.42),min(1.,ph*1.3)); cc+=vec3(.66,.115,.048)*T*ph+vec3(.060,.076,.102)*T*(.30+.70*smoothstep(.0,.7,d.y)); cc+=disc*c*.25*T; c=mix(c,cc,al);
          vec2 q2=d.xz/(d.y+.16)*vec2(.16,.52)+vec2(uT*.0007,.4); float ci=smoothstep(.50,.95,N(q2+(N(q2*.5).rg-.5)*.25).g*.7+N(q2*3.7).r*.3); c+=(vec3(.030,.038,.052)+vec3(.42,.085,.055)*ph)*ci*e*(1.-al)*(1.-.75*disc); }
        c*=mix(vec3(1.),vec3(1.,.82,.62),exp(-max(a-1.,0.)*1.1)*(1.-disc));
        // mountain ranges: each nearer one darker, with mist lying between them
        if(el<.22){ float mz=exp(-pow(acos(clamp(dot(normalize(d.xz),normalize(md.xz)),-1.,1.)),2.)*9.); for(int i=0;i<4;i++){ float f=float(i); float r=N(vec2(A*(2.+f*2.)+f*.31,.13+f*.27)).b*.105+N(vec2(A*(8.+f*5.)+.2,.6+f*.1)).r*.040+N(vec2(A*(37.+f*17.),.21+f*.2)).b*.011+N(vec2(A*(121.+f*40.),.4)).r*.004; float H=(.040-f*.036+r*(1.-f*.10)-.028)*mix(1.,.50,mz)-.014; float dd=H-el; if(dd>-.004){ float sh=N(vec2(A*(31.+f*12.)+el*3.,el*9.+f*.3)).b*.6+N(vec2(A*90.-el*8.,el*21.)).g*.4; vec3 mc=mix(hz*.86,vec3(.017,.023,.033),.20+f*.20); mc*=.80+.42*sh*(.4+f*.2); float ms=smoothstep(.0,.085-.008*f,dd+.03*(N(vec2(A*7.+uT*.0009*(1.+f),el*2.+f*.4)).r-.5)); mc=mix(mc,hz*(1.02-.05*f),ms*.90); c=mix(c,mc,smoothstep(-.0004,.0006,dd)); } } }
        c=mix(c,hz*.85,smoothstep(-.04,-.25,el));
        gl_FragColor=vec4(c*(1.-.86*uDark),1.); }` });
}
const cloudMat = (tC, o) => SM({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...uni, tC: { value: tC }, uRep: { value: o.rep }, uOff: { value: o.off }, uSp: { value: o.sp }, uK: { value: o.k } },
  vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D tC,tN; uniform vec3 uM; uniform float uRep,uOff,uSp,uK,uT,uDark; ${FOG}
    void main(){ vec2 u=vec2(vU.x*uRep+uOff+uT*uSp,vU.y*.985); vec4 t=texture2D(tC,u); vec3 d=normalize(vW-cameraPosition); float m=toMoon(d); vec3 hz=hazeCol(d);
      vec3 c=mix(hz*.62,hz*1.05,uK)+(vec3(.040,.052,.070)+vec3(.13,.036,.026)*m)*t.r*(1.-.4*uK)*(.35+.65*smoothstep(.1,.8,vU.y)); c=mix(hz*.95,c,smoothstep(.0,.55,vU.y));
      gl_FragColor=vec4(c*(1.-.86*uDark),t.a*smoothstep(.0,.42,vU.y)*.86); }` });
const mistMat = () => SM({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uni, uAl: { value: 1 } }, vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
  fragmentShader: `varying vec3 vW; uniform sampler2D tN; uniform vec3 uM; uniform float uT,uDark,uAl; ${FOG} void main(){ vec2 u=vW.xz*.0085; vec2 w=textureLod(tN,u*.6+vec2(uT*.0009,0.),0.).rg-.5; float v=textureLod(tN,u+w*.25+vec2(uT*.0014,0.),0.).r*.6+textureLod(tN,u*3.1+w*.4+vec2(-uT*.002,.4),0.).g*.28+textureLod(tN,u*9.+w-vec2(uT*.004,0.),0.).r*.12; float open=1.-smoothstep(14.,50.,length((vW.xz-vec2(0.,-46.))*vec2(1.15,.8))); float s=smoothstep(.47+open*.15,.80+open*.10,v); float D=distance(vW,cameraPosition); float a=.72*s*(1.-smoothstep(110.,195.,D)); vec3 hz=hazeCol(normalize(vW-cameraPosition)); vec3 c=hz*mix(.95,1.55,s); gl_FragColor=vec4(c*(1.-.86*uDark),a*uAl); }` });

// ---------- architecture pieces ----------
const ratha = [[1, -.28], [1, .28], [.9, .28], [.9, .56], [.78, .56], [.78, .78], [.56, .78], [.56, .9], [.28, .9], [.28, 1]];
const PLAN = (() => { const o = []; for (let q = 0; q < 4; q++) for (const [x, z] of ratha) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; o.push([x * c - z * s, x * s + z * c]); } return o.filter((p, i) => { const q = o[(i + 1) % o.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .01; }); })();
const PLAN2 = PLAN.filter((p, i) => { const a = Math.abs(p[0]), b = Math.abs(p[1]); return !((a === .9 || b === .9)); });
function shikhara(B, x, y, z, w, h, R, { tiers = 10, cut = 1, hex = '#9a7a9c', gold } = {}) { // curvilinear nagara tower
  B.at(x, y, z); const rings = [], prof = u => w * (1 - .70 * Math.pow(u, 1.75)), dy = h / tiers, top = Math.round(tiers * cut), ring = (r, yy, jag = 0) => (w > 2 ? PLAN : PLAN2).map(([a, b]) => [a * r + (jag ? (R() - .5) * jag : 0), yy + (jag ? (R() - .5) * jag * 1.6 : 0), b * r + (jag ? (R() - .5) * jag : 0)]);
  rings.push(ring(w * 1.12, 0), ring(w * 1.12, dy * .22), ring(w * 1.03, dy * .3)); for (let i = 0; i < top; i++) { const r = prof(i / tiers), r2 = prof((i + .8) / tiers), Y = dy * (i + .3); rings.push(ring(r, Y), ring(r2 * 1.02, Y + dy * .6), ring(r2 * .9, Y + dy * .68), ring(r2 * .9, Y + dy * .98)); }
  const cols = Array.from({ length: 8 }, () => vary(hex, R, .09)), dark = C(hex).multiplyScalar(.55); if (cut < 1) rings.push(ring(prof(cut) * .9, dy * (top + .5), w * .35));
  B.loft(rings, (r, j) => r > 2 && (r - 3) % 4 >= 2 ? dark : cols[(r * 3 + j * 5) % 8]);
  if (cut === 1) { const r = prof(1), Y = dy * (tiers + .28); B.at(x, y + Y, z).lathe([[r * .75, -.1], [r * .75, r * .35]], 12, dark); B.at(x, y + Y + r * .35, z).lathe([[r * .9, 0], [r * 1.32, r * .22], [r * 1.38, r * .42], [r * 1.2, r * .64], [r * .7, r * .74]], w > 2 ? 28 : 14, vary(hex, R), .06);
    if (gold) gold.at(x, y + Y + r * 1.05, z).lathe([[r * .3, 0], [r * .5, r * .2], [r * .56, r * .42], [r * .34, r * .68], [r * .16, r * .78], [r * .3, r * .9], [r * .1, r * 1.1], [.01, r * 1.55]], 12, C('#b98544')); }
}
function pillar(B, x, y, z, h, r, R, hex) { const c = vary(hex, R, .06), d = C(hex).multiplyScalar(.75); B.at(x, y + .12, z).box(r * 3, .24, r * 3, c, .03); B.at(x, y + .24, z).lathe([[r * 1.25, 0], [r * 1.25, h * .16], [r, h * .18], [r * .95, h * .42], [r * 1.18, h * .44], [r * 1.18, h * .5], [r * .92, h * .52], [r * .86, h * .76], [r * 1.3, h * .8], [r * 1.35, h * .84], [r * .9, h * .87], [r * 1.5, h * .92]], 8, (q) => q % 5 === 3 ? d : c, 0, .5); B.at(x, y + h - .02, z).box(r * 4.2, .2, r * 2.4, c, .04); }

function temple(dir, B, G, F, R, ruined) { // local +x = away from the bridge, x = 0 at the cliff edge
  const base = new THREE.Matrix4().makeRotationY(dir > 0 ? 0 : Math.PI).setPosition(dir * 14, 0, 0); B.base = G.base = F.base = base; const st = '#957694', pk = '#a27d92', dk = '#6f5f8c';
  for (let x = 1; x < 9; x += 2) for (let z = -10; z <= 10; z += 2) B.at(x, -.12, z).box(1.95, .24, 1.95, vary(dk, R, .12), 0, .02, R); // court paving
  // torana gate: two posts, two bowed beams with scroll ends
  for (const s of [-1, 1]) { B.at(1.1, .3, s * 3.15).box(.8, .6, .8, vary(st, R), .05, .02, R); pillar(B, 1.1, .6, s * 3.15, 3.7, .21, R, pk); }
  for (const [y, w, h] of [[4.5, 4.4, .34], [5.35, 3.9, .28]]) { const n = 16, rg = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, zz = u * w, yy = y - .28 * u * u + (Math.abs(u) > .86 ? .14 : 0), hh = h * (Math.abs(u) > .86 ? 1.25 : 1); rg.push([[.86, yy, zz], [1.34, yy, zz], [1.34, yy + hh, zz], [.86, yy + hh, zz]]); }
    B.at(); const cs = rg.map(() => vary(pk, R, .07)); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = rg[i][j], b = rg[i][(j + 1) % 4], c = rg[i + 1][j], d = rg[i + 1][(j + 1) % 4]; B.tri(a, b, c, cs[i]); B.tri(b, d, c, cs[i]); } B.quad(rg[0][0], rg[0][3], rg[0][2], rg[0][1], cs[0]); B.quad(rg[n][0], rg[n][1], rg[n][2], rg[n][3], cs[0]);
    for (const s of [-1, 1]) B.at(1.1, y + .05, s * (w - .12), 0, 0, Math.PI / 2).lathe([[.12, -.27], [.27, -.25], [.27, .25], [.12, .27]], 12, vary(pk, R)); }
  for (const z of [-2.1, -.7, .7, 2.1]) B.at(1.1, 5.0, z).box(.26, .55, .22, vary(st, R), .04);
  if (!ruined) G.at(1.1, 5.62, 0).lathe([[.12, 0], [.24, .1], [.26, .24], [.1, .4], [.16, .46], [.02, .85]], 10, C('#b98544'));
  // lamp towers (deepstambh)
  for (const s of [-1, 1]) { const H = ruined && s > 0 ? 3 : 5.4, X = 5, Z = s * 3.7; B.at(X, .25, Z).box(1.5, .5, 1.5, vary(st, R), .06, .02, R); B.at(X, .6, Z).box(1.15, .3, 1.15, vary(pk, R), .05); const pr = []; for (let i = 0; i * .6 < H; i++) { const r = .42 - .045 * i; pr.push([r, i * .6], [r * .94, i * .6 + .42], [r * 1.35, i * .6 + .46], [r * 1.35, i * .6 + .55]); } B.at(X, .75, Z).lathe(pr, 10, q => q % 4 > 1 ? C(dk) : C(st)); if (!(ruined && s > 0)) G.at(X, .75 + H, Z).lathe([[.12, 0], [.2, .12], [.06, .28], [.01, .5]], 8, C('#b98544'));
    for (let i = 0; i * .6 < H; i++) for (let j = 0; j < 7; j++) { if (R() < (ruined ? .5 : .06)) continue; const a = j / 7 * 6.283 + i * .45, r = (.42 - .045 * i) * 1.42; F.at(X + Math.cos(a) * r, .75 + i * .6 + .56, Z + Math.sin(a) * r).lathe([[.028, 0], [.045, .05], [.004, .17]], 4, C('#ffb45a')); } }
  // steps, plinth
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) B.at(7.2 + i * .42, (i + 1) * .11, -2.7 + j * 1.8).box(.5, (i + 1) * .22, 1.78, vary(dk, R, .1), .035, .012, R);
  for (const s of [-1, 1]) { B.at(8.4, .75, s * 3.95).box(2.9, 1.5, .55, vary(st, R), .08, .02, R); B.at(6.95, 1.62, s * 3.95, Math.PI / 2, 0, 0).lathe([[.16, -.3], [.36, -.27], [.36, .27], [.16, .3]], 14, vary(pk, R)); }
  const plinth = [[7.3, 0], [7.3, .22], [6.9, .3], [6.9, .85], [7.15, .95], [7.15, 1.15], [6.95, 1.32]]; B.at(17.5, 0, 0).loft(plinth.map(([r, y]) => [[-r - .9, y, -r], [r + 2.2, y, -r], [r + 2.2, y, r], [-r - .9, y, r]]), q => q % 2 ? C(dk) : C(st));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = s * (3.4 + i * .42); if (z * s < 6.7) B.at(9.42, .58, z).box(.12, .42, .2, C(pk), .03); }
  // mandapa: pillared hall with a stepped roof
  const y0 = 1.32, ph = 3; for (const x of [11, 13.4, 15.8]) for (const z of [-3.2, -1.35, 1.35, 3.2]) pillar(B, x, y0, z, ph, .2, R, x < 12 ? pk : st);
  B.at(13.4, y0 + ph + .22, 0).box(6.3, .34, 7.9, vary(st, R), .06); B.at(13.4, y0 + ph + .5, 0).box(6.9, .2, 8.5, C(dk), .05);
  for (let i = 0; i < 8; i++) { const k = 1 - i * .108; B.at(13.4, y0 + ph + .72 + i * .3, 0).box(6.2 * k, .2, 7.8 * k, vary(pk, R, .07), .05); B.at(13.4, y0 + ph + .87 + i * .3, 0).box(5.8 * k, .14, 7.4 * k, C(dk), 0); if (i % 2 === 0) for (const s of [-1, -.5, 0, .5, 1]) B.at(13.4 - 3.1 * k, y0 + ph + .9 + i * .3, s * 3.5 * k).lathe([[.17, 0], [.2, .1], [.1, .26], [.02, .4]], 6, vary(st, R)); }
  B.at(13.4, y0 + ph + 3.1, 0).lathe([[.7, 0], [.95, .14], [.9, .32], [.5, .42]], 20, vary(st, R), .06); G.at(13.4, y0 + ph + 3.5, 0).lathe([[.2, 0], [.36, .16], [.38, .36], [.14, .56], [.22, .66], [.02, 1.1]], 10, C('#b98544'));
  // sanctum door: nested frames, deep warm light
  B.at(16.5, y0 + 1.6, 0).box(.5, 3.2, 7, C('#5c4a78'), .02); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) B.at(16.22 - i * .07, y0 + 1.3 + .1 * i, s * (.85 + i * .2)).box(.12, 2.6 + .2 * i, .18, vary(i % 2 ? pk : st, R), .02); for (let i = 0; i < 3; i++) B.at(16.22 - i * .07, y0 + 2.72 + i * .2, 0).box(.12, .18, 1.9 + i * .4, vary(i % 2 ? pk : st, R), .02);
  F.at(16.2, y0, 0); F.quad([0, .02, -.76], [0, .02, .76], [0, 2.62, .76], [0, 2.62, -.76], C(ruined ? '#360a14' : '#a8431a')); F.quad([-.02, .02, -.45], [-.02, .02, .45], [-.02, 1.9, .45], [-.02, 1.9, -.45], C(ruined ? '#7a1518' : '#dd7526')); F.quad([-.04, .5, -.2], [-.04, .5, .2], [-.04, 1.3, .13], [-.04, 1.3, -.13], C(ruined ? '#d8321e' : '#ffc070')); for (const q of [-1, 1]) B.at(16.05, y0 + .3, q * .5).lathe([[.12, 0], [.05, .1], [.05, .45], [.16, .55]], 8, C('#4a3560'));
  // towers
  const o = { hex: '#94759a', gold: G }; shikhara(B, 21.8, y0, 0, 3.5, 12.4, R, { ...o, tiers: 12, cut: ruined ? .68 : 1 }); for (const [dx, dz] of [[-2.7, 0], [0, -2.7], [0, 2.7]]) shikhara(B, 21.8 + dx, y0, dz, 1.75, 6.6, R, { ...o, tiers: 8 }); for (const [dx, dz] of [[-2.6, -2.5], [-2.6, 2.5]]) shikhara(B, 21.8 + dx, y0, dz, 1.05, 4, R, { ...o, tiers: 6 });
  shikhara(B, 8.5, 0, -8, 1.3, 4.6, R, { ...o, tiers: 7 }); shikhara(B, 8.5, 0, 8, 1.3, 4.6, R, { ...o, tiers: 7, cut: ruined ? .6 : 1 });
  // old tree
  const tz = dir > 0 ? -7 : 7; B.at(3.6, -.2, tz).lathe([[.5, 0], [.36, .8], [.3, 1.8], [.42, 2.6]], 7, C('#4a3560'), .12); for (let i = 0; i < 5; i++) { const a = i * 1.26; B.at(3.6, 2.1, tz, Math.sin(a) * .9, 0, Math.cos(a) * .9).lathe([[.17, 0], [.1, 1.3], [.04, 2.1]], 5, C('#4a3560')); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.9 * Math.sqrt(i / 16), s = .75 + R() * .5, k = vary(i % 3 ? '#2a3322' : '#38402a', R, .15); B.at(3.6 + Math.cos(a) * r, 3.9 - r * .35 + R() * .5, tz + Math.sin(a) * r, R(), R(), R()); lump(B, s * .62, k, R); leaves(B, s * 1.12, k, 170, a * 7 + i); }
  B.base = G.base = F.base = null;
}
function lump(B, r, col, R, fl = .8) { const n = 7, rg = [[.45, -.8], [.92, -.35], [1, .15], [.72, .65], [.25, .93]].map(([q, y]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = r * q * (.86 + R() * .28); return [Math.cos(a) * k, y * r * fl, Math.sin(a) * k]; })); B.loft(rg, col, true, true); }
function leaves(B, r, col, n, seed) { const q = rng(Math.floor(seed * 100) + 3); for (let i = 0; i < n; i++) { const a = q() * 6.283, c = q() * 2 - 1, s = Math.sqrt(1 - c * c), k = r * (.62 + .5 * q()), x = Math.cos(a) * s * k, y = c * k * .8, z = Math.sin(a) * s * k, l = .10 + .10 * q(), b = q() * 6.283, t = q() * 1.6 - .8, dx = Math.cos(b) * l, dz = Math.sin(b) * l, dy = t * l, w = .34, m = col.clone().multiplyScalar(.6 + q() * .9), e = [x + dx, y + dy, z + dz], f = [x + dx * .5 - dz * w, y + dy * .5 + .02, z + dz * .5 + dx * w], g = [x + dx * .5 + dz * w, y + dy * .5 - .02, z + dz * .5 - dx * w]; B.tri([x, y, z], f, e, m); B.tri([x, y, z], e, g, m); B.tri([x, y, z], e, f, m); B.tri([x, y, z], g, e, m); } }
function cliff(B, dir, R) { // layered strata, undercut below the lip
  const n = 116, cx = dir * 31.2, f = fbm(dir > 0 ? 201 : 301, 6, 4), rings = [], lv = []; let y = -.24; while (y > -62) { const th = .9 + R() * 2.5, led = (R() - .5) * .075, dep = -y / 60, k = 1.0 - .16 * Math.sin(Math.min(1, dep * 2.2) * 2.6) + dep * dep * .5; lv.push([y, k + led + .02], [y - th * .82, k + led]); y -= th; }
  for (const [yy, kk] of lv) rings.push(Array.from({ length: n }, (_, j) => { const a = j / n * 6.28318, c = Math.cos(a), s = Math.sin(a), e = .5, w = f(j / n, -yy / 40), w2 = f(j / n * 3, -yy / 14 + .3), q = kk + (w - .5) * .22 * Math.min(1, -yy / 5) + (w2 - .5) * .10 * Math.min(1, .15 - yy / 4); return [cx + Math.sign(c) * Math.abs(c) ** e * 17.2 * q, yy + (w - .5) * .5 * Math.min(1, -yy / 3), Math.sign(s) * Math.abs(s) ** e * 13.5 * q]; }));
  rings.reverse(); const pal = ['#6d5a92', '#7f6496', '#5a4b86', '#8a6a90', '#64548c'].map(h => C(h)), rc = rings.map(() => pal[Math.floor(R() * 5)].clone().multiplyScalar(.85 + R() * .3)); B.at().loft(rings, r => rc[r], true);
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, c = Math.cos(a), s = Math.sin(a), L = 1.5 + R() * 5, x = cx + Math.sign(c) * Math.abs(c) ** .5 * 17.5, z = Math.sign(s) * Math.abs(s) ** .5 * 13.8; if (Math.abs(z) < 4 && Math.sign(x - cx) !== dir) continue; const col = vary('#28301e', R, .2), w = .05 + R() * .06; B.at(x, -.1, z, 0, -a, 0); for (let q = 0; q < 6; q++) { const y0 = -L * q / 6, y1 = -L * (q + 1) / 6, z0 = Math.sin(q * 1.1 + i) * .12, z1 = Math.sin((q + 1) * 1.1 + i) * .12; B.quad([0, y0, z0 - w], [0, y1, z1 - w * .8], [0, y1, z1 + w * .8], [0, y0, z0 + w], col); if (q) B.tri([.02, y0, z0], [.05, y0 - .24, z0 + (q % 2 ? .3 : -.3)], [.05, y0 - .34, z0], col); } }
}
// ---------- valley ----------
const riv = z => 6 * Math.sin(z * .045) + 4 * Math.sin(z * .019 + 1);
const hN = fbm(401, 4, 4);
function H(x, z) { const d = Math.abs(x - riv(z)), far = smooth(-15, -135, z), n = hN(x / 170 + .5, z / 170 + .5); let h = Math.pow(Math.max(0, d - 7) / 30, 1.25) * lerp(5, 21, far) * (.55 + n * .9) + smooth(-60, -190, z) * 15; h = Math.min(h, 36 + n * 8); const s = 1.7, q = Math.floor(h / s), r = h / s - q; h = (q + smooth(.62, 1, r)) * s; return -47 + 1.6 * smooth(3.2, 5.5, d) + h; }
function valley(B, W, R) {
  const nx = 92, nz = 74, X = i => (i / nx - .5) * 2, px = i => Math.sign(X(i)) * Math.abs(X(i)) ** 1.35 * 125, pz = j => 48 - Math.pow(j / nz, 1.25) * 255, pal = ['#23291f', '#2b2f24', '#262a26', '#312f25'].map(h => C(h)); B.at();
  const spots = [], tryAdd = (z0, z1, d0, d1, gap, n) => { for (let t = 0, c = 0; t < 4000 && c < n; t++) { const z = lerp(z0, z1, R()), x = riv(z) + (R() < .5 ? -1 : 1) * lerp(d0, d1, R() ** 1.3); if (spots.some(s => Math.hypot(s[0] - x, s[2] - z) < gap)) continue; spots.push([x, H(x, z), z, R()]); c++; } };
  tryAdd(-22, -92, 6.5, 27, 5.2, 92); tryAdd(-92, -185, 7, 48, 7.5, 96);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = [px(i), 0, pz(j)], b = [px(i + 1), 0, pz(j)], c = [px(i + 1), 0, pz(j + 1)], d = [px(i), 0, pz(j + 1)]; for (const q of [a, b, c, d]) q[1] = H(q[0], q[2]); const k = pal[Math.floor(Math.abs(a[1] + 47) / 1.7) % 4]; const E = q => clamp(spots.reduce((m, o) => { const e = (q[0] - o[0]) ** 2 + (q[2] - o[2] - 1.5) ** 2; return e < 90 ? m + Math.exp(-e / 11) : m; }, 0), 0, .8) * lerp(1, .45, smooth(-70, -120, q[2])), ea = E(a), eb = E(b), ec = E(c), ed = E(d); B.tri(a, b, c, k); B.tri(a, c, d, k); B.e.splice(-6, 6, ea, eb, ec, ea, ec, ed); }
  for (const s of spots) { B.ev = .32; const [x, y, z, q] = s, far = z < -92, k = (far ? 1.35 : 1) * (.85 + q * .4), w = 3 * k, d = 2.6 * k, h = (q > .7 ? 3.4 : 2) * k, rot = (R() - .5) * .9; B.at(x, y - .8, z, 0, rot, 0); const wall = vary(['#6b6459', '#5d5a55', '#776a58'][Math.floor(q * 3)], R, .1), roof = vary(q > .5 ? '#4a2f27' : '#33302e', R, .12), hh = h + .8, a = w / 2, b = d / 2;
    B.loft([[[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], [[-a, hh, -b], [a, hh, -b], [a, hh, b], [-a, hh, b]]], wall); const e = .35 * k, rh = 1.25 * k; B.loft([[[-a - e, hh - .1, -b - e], [a + e, hh - .1, -b - e], [a + e, hh - .1, b + e], [-a - e, hh - .1, b + e]], [[-a - e * .4, hh + rh, -.06], [a + e * .4, hh + rh, -.06], [a + e * .4, hh + rh, .06], [-a - e * .4, hh + rh, .06]]], roof, true, true); B.ev = 0;
    W.at(x, y - .8, z, 0, rot, 0); const win = (cx, cy, ww, wh, side) => { const c = vary('#ff8a30', R, .45), o = .03; if (side) { const X = side * (a + o); W.quad([X, cy - wh, side * ww + cx], [X, cy - wh, -side * ww + cx], [X, cy + wh, -side * ww + cx], [X, cy + wh, side * ww + cx], c); } else W.quad([cx - ww, cy - wh, b + o], [cx + ww, cy - wh, b + o], [cx + ww, cy + wh, b + o], [cx - ww, cy + wh, b + o], c); };
    win(-w * .26, .8 + h * .3, .17 * k, .34 * k); win(w * .2, .8 + h * .42, .15 * k, .19 * k); if (h > 3 * k) win(-w * .2, .8 + h * .8, .14 * k, .19 * k); win(0, .8 + h * .45, .15 * k, .19 * k, 1); win(0, .8 + h * .45, .15 * k, .19 * k, -1); s.top = y + h + rh + .4; s.k = k; }
  for (let i = 0; i < 230; i++) { const z = lerp(-14, -190, R()), x = riv(z) + (R() < .5 ? -1 : 1) * (5.5 + R() ** 1.2 * 55), r = 1 + R() * 1.5; if (spots.some(s => Math.hypot(s[0] - x, s[2] - z) < 3.4)) continue; B.at(x, H(x, z) + r * .5, z, 0, R() * 6, 0).lathe([[r * .6, -r * .6], [r, .1 * r], [r * .15, r * 1.5]], 6, vary('#1d2419', R, .2)); }
  for (let z = -14; z > -120; z -= 5) for (const s of [-1, 1]) { const x = riv(z) + s * 5.4; W.at(x, H(x, z) + .9, z).lathe([[.02, 0], [.17, .16], [.02, .34]], 4, C('#ff9a40')); } // lamps along the river path
  shikhara(B, riv(-58) + 13, H(riv(-58) + 13, -58) - .5, -58, 2.4, 10, R, { tiers: 8 }); return spots;
}
function spire(B, W, x, z, top, r, R) { // rock needle with a small shrine
  const n = 18, f = fbm(500 + Math.floor(Math.abs(x) * 7), 5, 3), rg = []; for (let y = -50; y <= top; y += 3.3) { const u = (y + 50) / (top + 50), q = r * (1.5 - .72 * u + .25 * u ** 6); for (const e of [1, .93]) rg.push(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = q * e * (.72 + .56 * f(i / n, u * 2)); return [x + Math.cos(a) * k, y + (e < 1 ? 2.7 : 0), z + Math.sin(a) * k]; })); } const cs = rg.map(() => vary('#6a558e', R, .15)); B.at().loft(rg, i => cs[i]);
  const Y = rg.at(-1)[0][1] - .1; shikhara(B, x, Y, z, r * .46, r * 2.3, R, { tiers: 7 }); for (const q of [-1, 1]) shikhara(B, x + q * r * .56, Y, z + r * .1, r * .23, r * 1.15, R, { tiers: 5 }); for (let i = 0; i < 5; i++) { const a = i * 1.25; B.at(x + Math.cos(a) * r * .72, Y + .2, z + Math.sin(a) * r * .7); lump(B, r * .26, vary('#232b1c', R, .15), R); } W.at(x, Y + r * .1, z + r * .52).loft([[[-.09 * r, 0, 0], [.09 * r, 0, 0], [.09 * r, 0, .02], [-.09 * r, 0, .02]], [[-.09 * r, .2 * r, 0], [.09 * r, .2 * r, 0], [.09 * r, .2 * r, .02], [-.09 * r, .2 * r, .02]], [[-.01, .3 * r, 0], [.01, .3 * r, 0], [.01, .3 * r, .02], [-.01, .3 * r, .02]]], C('#ff9038'));
}

// ---------- the bridge ----------
const wob = (x, z) => .045 * Math.sin(z * 1.7 + x * 2.1) + .03 * Math.sin(z * 4.3 + x * 1.3);
const clipPoly = (p, nx, nz, d) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = a[0] * nx + a[1] * nz - d, db = b[0] * nx + b[1] * nz - d; if (da <= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } } return o; };
const under = x => -.95 - 5.2 * (Math.abs(x) / 14) ** 2.2; // arch soffit
function slab(B, p, top, th, col, R, bev = .022, chip = 1) { // p = [[x,z]...] worn flagstone with chipped rim
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length, a = [], b = []; const tx = (R() - .5) * .012, tz = (R() - .5) * .012;
  for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], L = Math.hypot(v[0] - u[0], v[1] - u[1]), n = Math.max(1, Math.round(L / .24)); for (let k = 0; k < n; k++) { const t = k / n, x = lerp(u[0], v[0], t), z = lerp(u[1], v[1], t), d = Math.hypot(cx - x, cz - z) || 1; let g = .014 + R() * .014 * chip; if (k === 0) g += .02 + (R() < .3 * chip ? .07 * R() : 0); if (R() < .1 * chip) g += .03 + R() * .05; const e = bev * (.7 + R() * .8); a.push([x + (cx - x) / d * g, z + (cz - z) / d * g]); b.push([x + (cx - x) / d * (g + e), z + (cz - z) / d * (g + e)]); } }
  const y = (x, z) => top + (x - cx) * tx + (z - cz) * tz; B.loft([a.map(([x, z]) => [x, top - th, z]), a.map(([x, z]) => [x, y(x, z) - bev, z]), b.map(([x, z]) => [x, y(x, z), z])], col);
}
function deckSlabs(x0, x1, w, R, emit) { const n = Math.round((x1 - x0) / w), xs = [x0]; for (let i = 1; i < n; i++) xs.push(lerp(x0, x1, i / n) + (R() - .5) * w * .35); xs.push(x1);
  for (let i = 0; i < n; i++) { const m = 5 + (R() < .5 ? 1 : 0), zs = [-2.6]; for (let j = 1; j < m; j++) zs.push(-2.6 + 5.2 * (j + (R() - .5) * .5) / m); zs.push(2.6);
    for (let j = 0; j < m; j++) { const za = zs[j], zb = zs[j + 1], A = xs[i], Bx = xs[i + 1], p = []; for (let q = 0; q <= 3; q++) { const z = lerp(za, zb, q / 3); p.push([Bx + wob(Bx, z), z]); } for (let q = 3; q >= 0; q--) { const z = lerp(za, zb, q / 3); p.push([A + wob(A, z), z]); } emit(p, i, j); } } }
const SLAB = ['#857ba4', '#726893', '#978ba8', '#665d8c', '#86739a', '#a08fa2', '#7a6f9c'];
function parapet(B, x0, x1, z, full, R, stub) { // one bay: post at x0, carved panel to x1. full 0..1 = how much is left standing
  const w = x1 - x0, sd = Math.sign(-z), hx = '#8f7898', cx = (x0 + x1) / 2, ph = stub ? .12 + R() * .1 : full > .35 ? 1 : .3 + R() * .35;
  B.at(x0, ph / 2, z).box(.27, ph, .32, vary(hx, R), .03, .008, R); if (full > .35 && !stub) { B.at(x0, 1.04, z).box(.36, .1, .4, vary('#a0859c', R), .03); B.at(x0, 1.09, z).lathe([[.13, 0], [.16, .06], [.07, .15], [.02, .2]], 8, vary('#a0859c', R)); for (const y of [.3, .68]) B.at(x0, y, z + sd * .165).box(.17, .22, .04, vary('#77659a', R), .02); }
  const n = 9, top = i => { const u = i / n; if (stub) return .07 + .13 * hash(x0 * 3 + i); if (full >= 1) return .74; const cut = full + .5 * (hash(x0 * 7 + Math.floor(i * .7) * 1.7) - .5) + (u - .5) * .5 * Math.sign(hash(x0) - .5); return clamp(cut * .74, .08, .74); }, poly = []; for (let i = 0; i <= n; i++) poly.push([x0 + .13 + (w - .26) * i / n, top(i)]); const pc = vary(hx, R, .06), e = .09, bk = pc.clone().multiplyScalar(1.12); B.at(0, 0, z);
  const whole = full >= 1, m = whole ? 6 : 44, K = whole ? 1 : 5, wv = (a, f) => { const x = a * f, k = Math.floor(x), t = x - k; return lerp(hash(k + z), hash(k + 1 + z), t * t * (3 - 2 * t)) - .5; }; // height of the fracture at (along, across)
  const yt = (i, k) => { const u = i / m, x = lerp(poly[0][0], poly[n][0], u); if (whole) return .74; const g = u * n, a = Math.min(n - 1, Math.floor(g)), v = k / K - .5; return Math.max(.04, lerp(poly[a][1], poly[a + 1][1], g - a) + .085 * wv(x * 1.3 + v * .35, 11) + .04 * wv(x + v * .7 + 9, 19) + .010 * (hash(x * 91 + k * 7.3) - .5) - (k === 0 || k === K ? .022 + .014 * hash(x * 37 + k) : 0) + v * .10 * Math.sign(hash(x0 + 2) - .5)); }, px = i => lerp(poly[0][0], poly[n][0], i / m), zk = k => lerp(e, -e, k / K);
  for (let i = 0; i < m; i++) { const a = px(i), b = px(i + 1); B.quad([a, 0, e], [b, 0, e], [b, yt(i + 1, 0), e], [a, yt(i, 0), e], pc); B.quad([b, 0, -e], [a, 0, -e], [a, yt(i, K), -e], [b, yt(i + 1, K), -e], pc); for (let k = 0; k < K; k++) B.quad([a, yt(i, k), zk(k)], [b, yt(i + 1, k), zk(k)], [b, yt(i + 1, k + 1), zk(k + 1)], [a, yt(i, k + 1), zk(k + 1)], bk); }
  { const a = px(0), b = px(m); B.quad([a, 0, -e], [a, 0, e], [a, yt(0, 0), e], [a, yt(0, K), -e], pc); B.quad([b, 0, e], [b, 0, -e], [b, yt(m, K), -e], [b, yt(m, 0), e], pc); }
  if (stub) return; const okAt = x => { const i = clamp(Math.round((x - x0 - .13) / (w - .26) * n), 0, n); return Math.min(top(i), top(Math.max(0, i - 1)), top(Math.min(n, i + 1))); };
  if (full >= 1) { B.at(cx, .77, z).box(w - .24, .13, .3, vary('#a0859c', R), .035, .006, R); B.at(cx, .09, z).box(w - .24, .16, .27, vary('#77659a', R), .03); }
  for (const f of [.2, .5, .8]) { const x = lerp(x0 + .13, x1 - .13, f), y = .42; if (okAt(x) < .66) continue; const c = vary('#a58aa2', R), d = C('#6a588c'); B.at(x, y, z + sd * .09, sd * Math.PI / 2, 0, 0).lathe([[.185, 0], [.185, .03], [.16, .035]], 12, d); B.at(x, y, z + sd * .115, sd * Math.PI / 2, 0, 0).lathe([[.15, 0], [.13, .03], [.06, .032]], 12, c, .13); B.at(x, y, z + sd * .14, sd * Math.PI / 2, 0, 0).lathe([[.05, 0], [.035, .03]], 5, c); }
}

export function buildArena() {
  const group = new THREE.Group(); group.name = 'arena'; uni.tD.value = stoneTex(); uni.tN.value = noiseTex(); uni.tH.value = hammerTex(); const R = rng(7), mat = stone(), matFar = stone({ scale: .11, kind: 'land', bump: .7 }), matCliff = stone({ scale: .20, kind: 'cliff', bump: 1.1 }), gold = stone({ scale: 1.2, kind: 'metal' }); let tris = 0;
  const add = (bag, m, ink, cast, parent = group) => { const o = new THREE.Mesh(bag.geo(), m); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; if (ink) outline(o, ink); tris += bag.tris * (ink ? 2 : 1); parent.add(o); return o; };
  const deck = new Bag(), near = new Bag(), body = new Bag(), arch = new Bag(), rock = new Bag(), land = new Bag(), G = new Bag(), F = new Bag(), W = new Bag(), chunks = [];
  // --- deck
  const put = (p) => { const col = vary(SLAB[Math.floor(R() * 7)], R, .13), top = -R() * .011; deck.at(); if (R() < .2) { const a = R() * 3.14, nx = Math.cos(a), nz = Math.sin(a), cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length, d = cx * nx + cz * nz + (R() - .5) * .2; const A = clipPoly(p, nx, nz, d), Bq = clipPoly(p, -nx, -nz, -d); if (A.length > 2) slab(deck, A, top, .13, col, R); if (Bq.length > 2) slab(deck, Bq, top - .008, .13, col, R); } else slab(deck, p, top, .13, col, R); };
  deckSlabs(-14, 1, 1.02, R, put); deckSlabs(3.5, 14, 1.0, R, put);
  // masonry: bed, side blocks, arch; rough faces at the chasm
  for (const [a, b] of [[-14, .62], [3.92, 14]]) { const n = 18, bed = C('#3a2f58'), low = C('#4b3f70'); body.at(); for (let i = 0; i < n; i++) { const xa = lerp(a, b, i / n), xb = lerp(a, b, (i + 1) / n), ya = under(xa) + .06, yb = under(xb) + .06; body.quad([xa, -.05, -2.7], [xa, -.05, 2.7], [xb, -.05, 2.7], [xb, -.05, -2.7], bed); body.quad([xa, ya, -2.7], [xb, yb, -2.7], [xb, yb, 2.7], [xa, ya, 2.7], low); } body.at(a < 0 ? .1 : 4.4, -.4, 0).box(1.2, .7, 5.3, low, 0); }
  const BL = ['#75689a', '#80709c', '#6b5f94', '#8a7698'];
  for (const [a, b] of [[-14, .86], [3.64, 14]]) { const n = Math.round((b - a) / .72); for (let i = 0; i < n; i++) { const xa = lerp(a, b, i / n), xb = lerp(a, b, (i + 1) / n), xm = (xa + xb) / 2, bot = under(xm), rows = Math.max(2, Math.round(-bot / .46)); for (const s of [-1, 1]) for (let r = 0; r < rows; r++) { const y0 = bot * r / rows, y1 = bot * (r + 1) / rows, off = (r % 2) * .12, wide = r === 0 ? .06 : r === rows - 1 ? .05 : 0; body.at(xm + off * (xm < 0 ? -1 : 1) * (i && i < n - 1 ? 1 : 0), (y0 + y1) / 2, s * (2.76 + wide * .5)).box(xb - xa - .02, y0 - y1 - .02, .42 + wide, vary(BL[Math.floor(R() * 4)], R, .1), r < 2 ? .03 : 0, .014, R); } } }
  for (const [e, s] of [[1, 1], [3.5, -1]]) for (let y = 0; y < 3; y++) for (let j = 0; j < 7; j++) { const back = .06 + R() * .34 + y * .06, L = .7, w = 5.3 / 7; body.at(e - s * (back + L / 2), -.28 - y * .27, -2.65 + (j + .5) * w + (y % 2) * .1, 0, (R() - .5) * .1, (R() - .5) * .08).box(L, .26, w - .02, vary(BL[Math.floor(R() * 4)], R, .14), .03, .03, R); }
  // corbels and a carved band under the parapets
  for (let x = -13.5; x < 14; x += .9) { if (x > .4 && x < 4) continue; for (const s of [-1, 1]) { body.at(x, -.22, s * 3.05).box(.3, .16, .3, vary('#9a80a0', R), .03); body.at(x, -.36, s * 3.0).box(.22, .14, .2, vary('#7a689a', R), .03); } }
  // --- parapets. Back row carries the look; the front row is only low stubs near the centre so side cameras see the feet.
  const bay = (B, x0, x1, z, f, st) => parapet(B, x0, x1, z, f, R, st); const bx = []; for (let x = -13.6; x < 13.4; x += 1.4) bx.push(x); const backF = { 3: .5, 6: 1, 8: .42, 9: .75, 13: .5, 14: 1, 16: .6 }, frontF = { 1: .5, 17: .6, 18: 1 };
  bx.forEach((x, i) => { const b = x + 1.4; if (b > 1 && x < 3.5) return; bay(near, x, b, -2.78, backF[i] ?? 1); const c = Math.abs((x + b) / 2) < 7.6; bay(near, x, b, 2.78, frontF[i] ?? (c ? .2 : 1), c); }); parapet(near, 3.62, 4.2, -2.78, .5, R); parapet(near, 3.62, 4.2, 2.78, .2, R, true); parapet(near, .38, .96, -2.78, .55, R); parapet(near, .38, .96, 2.78, .2, R, true);
  for (let i = 0; i < 46; i++) { const s = R() < .6 ? -1 : 1, x = lerp(-13, 13, R()); if (x > .7 && x < 3.8) continue; const q = .05 + R() ** 2 * .17; near.at(x, q * .3, s * (2.5 - R() * .35), R() * .5, R() * 3, R() * .5).box(q * 1.5, q, q * 1.2, vary('#8f7898', R, .15), .02, q * .15, R); } // rubble hugging the parapet
  // lamps on the parapet
  const flames = new Bag(); for (const [x, y, z] of LAMPS.filter(l => Math.abs(l[0]) < 12)) { near.at(x, .5, z).box(.34, 1, .38, vary('#8f7898', R), .04); near.at(x, 1.03, z).box(.46, .08, .48, vary('#a0859c', R), .03); G.at(x, 1.07, z).lathe([[.09, 0], [.17, .05], [.18, .09], [.14, .1]], 10, C('#a8743a')); flames.at(x, 1.16, z).lathe([[.035, 0], [.062, .06], [.045, .14], [.006, .28]], 7, C('#ffb45a')); }
  // --- bell posts: T brackets behind the back parapet
  const POST = [-8.4, -3.6, 5.8, 10.6], bells = [];
  for (const x of POST) { near.at(x, -.25, -3.2).box(.7, .5, .6, vary('#80709c', R), .05, .01, R); pillar(near, x, 0, -3.2, 3.9, .15, R, '#94789c'); near.at(x, 4.02, -3.2).box(2.0, .2, .28, vary('#a0859c', R), .04); for (const s of [-1, 1]) { near.at(x + s * .42, 3.72, -3.2, 0, 0, s * .75).box(.7, .13, .16, vary('#8f7898', R), .03); near.at(x + s * 1.03, 4.06, -3.2, Math.PI / 2, 0, 0).lathe([[.08, -.15], [.17, -.13], [.17, .13], [.08, .15]], 10, vary('#a0859c', R)); } G.at(x, 4.12, -3.2).lathe([[.07, 0], [.14, .08], [.05, .2], [.01, .4]], 8, C('#b98544')); for (const s of [-1, 1]) bells.push({ x: x + s * .74, y: 3.92, z: -3.2, r: .25 + .05 * hash(x + s), L: .34 }); }
  const bellGeo = (r) => { const b = new Bag(), c = C('#c9914a'), d = C('#a8743a'), n = r > .15 ? 30 : 14, pf = r > .15 ? [[.94, -2.0], [1, -2.05], [1.11, -2.0], [1.13, -1.93], [1.04, -1.80], [.95, -1.68], [.97, -1.64], [.97, -1.58], [.90, -1.54], [.80, -1.28], [.735, -1.02], [.76, -.99], [.76, -.93], [.71, -.90], [.68, -.62], [.64, -.40], [.56, -.21], [.40, -.08], [.19, -.02], [.16, .10], [.10, .14]] : [[1, -2.05], [1.12, -1.98], [.94, -1.7], [.76, -1.1], [.67, -.5], [.5, -.16], [.18, 0], [.12, .12]]; b.at().lathe(pf.map(([q, y]) => [q * r, y * r]), n, q => q % 6 === 5 ? d : c); b.at(0, -r * 2.05, 0).lathe([[.01, -r * .42], [r * .16, -r * .3], [r * .16, -r * .1], [.01, 0]], 8, d); return b; };
  const link = (b, x, y, z, rx, ry, rz, s, c) => { b.at(x, y, z, rx, ry, rz, s); const n = 6, p = (t, r, q) => [Math.cos(t) * r * .7, Math.sin(t) * r * 1.15, q], i0 = .7, o0 = 1.15, h = .22; for (let i = 0; i < n; i++) { const a = i / n * 6.283, e = (i + 1) / n * 6.283; b.quad(p(a, i0, h), p(a, o0, h), p(e, o0, h), p(e, i0, h), c); b.quad(p(a, i0, -h), p(e, i0, -h), p(e, o0, -h), p(a, o0, -h), c); b.quad(p(a, o0, h), p(a, o0, -h), p(e, o0, -h), p(e, o0, h), c); } };
  const iron = C('#6b5470'), brass = stone({ scale: 2.1, kind: 'metal' });
  for (const s of [-1, 1]) for (const z of [-1.7, 0, 1.7]) bells.push({ x: s * 15.1, y: 4.5 - .28 * (z / 4.4) ** 2, z, r: z ? .2 : .3, L: z ? .3 : .22 });
  const swing = bells.map((o, i) => { const b = bellGeo(o.r); for (let k = 0; k * .075 < o.L; k++) link(b, 0, o.L - k * .075, 0, 0, k % 2 ? 1.57 : 0, 0, .045, iron); const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); add(b, brass, 3, true, g).position.y = -o.L; group.add(g); return { g, w: 1.5 + .35 * hash(i), ph: i * 1.9, a: .07 + .05 * hash(i + 9) }; });
  // chain swags with small bells
  const swags = [[-2.55, 4.8, 1.0, 9], [-7.4, -4.7, .55, 3], [6.9, 9.5, .5, 3]].map(([xa, xb, sag, n], q) => { const g = new THREE.Group(), b = new Bag(), br = new Bag(), f = x => -sag * (1 - ((x - (xa + xb) / 2) / ((xb - xa) / 2)) ** 2), m = Math.round((xb - xa) / .1); for (let i = 0; i <= m; i++) { const x = lerp(xa, xb, i / m), sl = Math.atan((f(x + .05) - f(x - .05)) / .1); link(b, x, f(x), 0, i % 2 ? 1.57 : 0, 0, 1.57 + sl, .062, iron); } for (let i = 1; i <= n; i++) { const x = lerp(xa, xb, i / (n + 1)), s = bellGeo(.085 + .025 * hash(i)); for (let k = 0; k < s.p.length; k += 3) br.p.push(s.p[k] + x, s.p[k + 1] + f(x) - .09, s.p[k + 2]); br.c.push(...s.c); br.e.push(...s.e); } add(b, brass, 0, false, g); add(br, brass, 2, false, g); g.position.set(0, 3.96, -3.2); group.add(g); return { g, w: 1.1 + q * .2, ph: q * 2, a: .05 }; });
  // --- temples, cliffs, valley, needles
  temple(-1, arch, G, F, R, false); temple(1, arch, G, F, R, true); cliff(rock, -1, R); cliff(rock, 1, R); const spots = valley(land, W, R); spire(land, W, -9.5, -58, -1.5, 3.2, R); spire(land, W, 12.5, -84, 2.5, 4.2, R); spire(land, W, -25, -100, 5, 5, R); spire(land, W, 34, -70, -3, 4, R);
  add(deck, mat, 0, false); add(near, mat, 3.2, true); add(body, mat, 0, true); add(arch, mat, 0, true); add(rock, matCliff, 0, false); add(land, matFar, 0, false); add(G, gold, 0, false);
  const lampM = glow('#ffffff', 1.9, { vertexColors: true, side: THREE.DoubleSide }), winM = glow('#ffffff', 1.35, { vertexColors: true, side: THREE.DoubleSide }); add(F, lampM, 0, false); add(W, winM, 0, false);
  const billboards = (list, m, ord) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 4)); g.instanceCount = list.length; const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = ord; group.add(q); return q; };
  // stands upright and turns to the camera. ia = foot position, size
  const upright = (w, h) => `attribute vec4 ia; varying vec2 vU; varying float vS; void main(){ vU=position.xy; vS=fract(ia.x*.37+ia.z*.71); vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 p=ia.xyz+r*position.x*ia.w*${w}+vec3(0.,(position.y*.5+.5)*ia.w*${h},0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
  const fl = LAMPS.filter(l => Math.abs(l[0]) < 12);
  const flame = billboards(fl.map(([x, y, z]) => [x, 1.13, z, 1]), SM({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, uK: { value: 1 } }, vertexShader: upright('.13', '.40'), fragmentShader: `varying vec2 vU; varying float vS; uniform sampler2D tN; uniform float uT,uK; void main(){ float h=vU.y*.5+.5; vec2 n=textureLod(tN,vec2(vU.x*.06+vS,h*.13-uT*.42+vS*3.),0.).rg-.5; float x=vU.x+n.x*1.5*h+.18*sin(uT*7.+vS*20.+h*3.)*h; float w=.50*sqrt(clamp(h*5.,0.,1.))*pow(max(0.,1.-h*(1.06+n.y*.5)),.75); float q=abs(x)/max(w,.001); float a=(1.-smoothstep(.25,1.05,q))*step(.001,w); float core=(1.-smoothstep(.0,.75,q))*(1.-smoothstep(.15,.75,h)); vec3 c=mix(vec3(1.7,.42,.06),vec3(3.2,1.75,.62),core); c=mix(c,vec3(.20,.28,.75),(1.-smoothstep(.0,.10,h))*.6); gl_FragColor=vec4(c*uK,a); }` }), 13);
  const halo = billboards(fl.map(([x, y, z]) => [x, y + .07, z, .85]), SM({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, uK: { value: 1 } }, vertexShader: 'attribute vec4 ia; varying vec2 vU; void main(){ vU=position.xy; vec4 v=viewMatrix*vec4(ia.xyz,1.); v.xy+=position.xy*ia.w; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 vU; uniform float uK; void main(){ float r=length(vU); float a=pow(max(0.,1.-r),2.6)*.30+.05*pow(max(0.,1.-r),1.2); gl_FragColor=vec4(vec3(1.,.42,.11)*uK*a,1.); }' }), 14);
  billboards(spots.filter((s, i) => hash(i + 3) > .74).map(s => [s[0], s.top - .3, s[2], s.k]), SM({ transparent: true, depthWrite: false, uniforms: uni, vertexShader: upright('2.4', '11.'), fragmentShader: `varying vec2 vU; varying float vS; uniform sampler2D tN; uniform float uT,uDark; void main(){ float h=vU.y*.5+.5; vec2 n=textureLod(tN,vec2(vU.x*.05+vS,h*.16-uT*.018+vS*5.),0.).rg-.5; float x=vU.x-h*h*.45+n.x*1.1*h; float w=.05+.50*h; float a=exp(-x*x/(w*w))*smoothstep(0.,.06,h)*(1.-smoothstep(.45,1.,h))*(.55+n.y*.9); a*=1.-smoothstep(.8,1.,abs(vU.x)); gl_FragColor=vec4(mix(vec3(.15,.10,.075),vec3(.085,.092,.108),smoothstep(0.,.35,h))*(1.-.86*uDark),clamp(a,0.,1.)*.42); }` }), 11);
  const river = new Bag(); river.at(); for (let z = 48; z > -200; z -= 5) { const a = riv(z), b = riv(z - 5); river.quad([a - 4.6, -46.3, z], [a + 4.6, -46.3, z], [b + 4.6, -46.3, z - 5], [b - 4.6, -46.3, z - 5], C('#fff')); }
  add(river, SM({ uniforms: uni, vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vW; uniform sampler2D tN; uniform vec3 uM; uniform float uT,uDark; ${FOG} void main(){ vec3 d=normalize(vW-cameraPosition); vec2 n=textureLod(tN,vW.xz*vec2(.05,.11)+vec2(0.,uT*.02),0.).rg*.6+textureLod(tN,vW.xz*vec2(.17,.31)-vec2(0.,uT*.03),0.).gr*.4-.5; vec3 r=reflect(d,normalize(vec3(n.x*.22,1.,n.y*.22))); float F=.05+.95*pow(1.-max(r.y,0.),4.); float an=acos(clamp(dot(r,moonDir()),-1.,1.)); vec3 c=vec3(.010,.015,.020)+F*(mix(hazeCol(r),vec3(.016,.024,.040),smoothstep(0.,.5,r.y))+vec3(1.2,.18,.08)*exp(-an*an*22.)); gl_FragColor=vec4(haze(c,vW)*(1.-.86*uDark),1.); }` }), 0, false);
  // --- falling chunks between x 1 and 3.5
  const inkMesh = (bag, c) => { const g = bag.geo(); g.translate(-c.x, -c.y, -c.z); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; outline(m, 3); tris += bag.tris * 2; group.add(m); return m; };
  const chunk = (b, x, y, z) => { const c = V(x, y, z), d = Math.abs(x - 2.1) * .16 + hash(x * 5 + z * 3) * .22 + Math.abs(z) * .03; chunks.push({ m: inkMesh(b, c), c, d, ax: V(hash(z * 9 + x) - .5, .25 * (hash(x * 4) - .5), (x < 2.25 ? -1 : 1) * (.5 + hash(x + z) * .8)).normalize(), w: 1.1 + hash(x * 3 + z) * 1.5, vx: (x - 2.25) * -.25, vz: (hash(z * 2 + x * 8) - .5) * .7 }); };
  deckSlabs(1, 3.5, .83, R, p => { const b = new Bag(), cx = p.reduce((s, q) => s + q[0], 0) / 8, cz = p.reduce((s, q) => s + q[1], 0) / 8, sh = p.map(([x, z]) => [lerp(cx, x, .985), lerp(cz, z, .985)]), h = .5 + R() * .4; b.at(); slab(b, p, -R() * .008, .13, vary(SLAB[Math.floor(R() * 6)], R, .09), R); b.loft([sh.map(([x, z]) => [lerp(cx, x, .55 + R() * .3), -.14 - h, lerp(cz, z, .55 + R() * .3)]), sh.map(([x, z]) => [x, -.14 - h * (.45 + R() * .25), z]), sh.map(([x, z]) => [x, -.12, z])], r => C(['#5d5188', '#75689a', '#6b5f94'][r % 3]), true, true); chunk(b, cx, -.3, cz); });
  for (const s of [-1, 1]) for (const [a, b] of [[1.02, 1.85], [1.87, 2.7], [2.72, 3.5]]) { const g = new Bag(), x = (a + b) / 2; g.at(x, -.24, s * 2.8).box(b - a - .02, .46, .44, vary(BL[1], R), .03, .01, R); g.at(x, -.7, s * 2.78).box(b - a - .06, .42, .4, vary(BL[0], R), .03, .02, R); parapet(g, a + .15, b, s * 2.78, s < 0 ? [.8, .45, .7][Math.floor(x - 1)] : .2, R, s > 0); chunk(g, x, .1, s * 2.8); }
  const fill = new Bag(); fill.at(2.25, -.5, 0).box(3.4, .84, 5.42, C('#2e2549'), 0); const filler = add(fill, mat, 0, false);
  // small debris
  const dg = new Bag(); dg.at().box(1, .8, .9, C('#8a7a9e'), .16, .14, rng(3)); const ND = 84, deb = new THREE.InstancedMesh(dg.geo(), mat, ND); deb.frustumCulled = false; deb.castShadow = true; group.add(deb); tris += dg.tris * ND; const dS = Array.from({ length: ND }, () => ({ x: lerp(.9, 3.6, R()), z: lerp(-2.7, 2.7, R()), d: R() * .55, vx: (R() - .5) * 3, vy: 1 + R() * 3.6, vz: (R() - .5) * 2.4, s: .05 + R() ** 2 * .22, a: V(R() - .5, R() - .5, R() - .5).normalize(), w: 3 + R() * 7 }));
  // --- floating stones
  const stairs = STAIR.map(([, , , r], i) => { const b = new Bag(), n = 11, q = rng(70 + i), top = Array.from({ length: n }, (_, j) => { const a = j / n * 6.283 + .2, k = r * (1 + (q() - .3) * .16); return [Math.cos(a) * k * 1.06, Math.sin(a) * k]; }); b.at(); slab(b, top, 0, .13, vary(SLAB[i % 6], q, .06), q, .025, .7); const rg = [[.12, -.78], [.42, -.62], [.62, -.4], [.94, -.27], [.97, -.12]].map(([k, y]) => top.map(([x, z]) => [x * k * (.88 + q() * .24), y + (q() - .5) * (y < -.2 ? .1 : 0), z * k * (.88 + q() * .24)])); b.loft(rg, l => C(['#54487e', '#6b5f94', '#75689a', '#5d5188', '#6b5f94'][l % 5]), true, true); return inkMesh(b, V()); });
  const peb = new THREE.InstancedMesh(dg.geo(), mat, 30); peb.frustumCulled = false; group.add(peb);
  const quadGeo = (p = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }, inst = (g, n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k));
  const fxMesh = (g, m, o) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; group.add(q); return q; };
  // --- dust puffs
  const puffs = (() => { const N = 44, g = quadGeo(), a = [], b = []; for (let i = 0; i < N; i++) { a.push(i % 2 ? lerp(.75, 1.5, R()) : lerp(3, 3.8, R()), -.25 - R() * .7, lerp(-2.9, 2.9, R()), .2 + R() ** 1.6 * .34); b.push(R() * .55, (R() - .5) * 1.2, .2 + R() * 1.5, R()); } inst(g, 'ia', a, 4); inst(g, 'ib', b, 4); g.instanceCount = N;
    return fxMesh(g, SM({ uniforms: { ...uni, uB: { value: 0 } }, vertexShader: 'attribute vec4 ia,ib; uniform float uB; varying vec2 vU; varying float vK,vS; void main(){ float k=clamp((uB-ib.x*.45)/.46,0.,1.); vK=k; vS=ib.w; vU=position.xy; float e=1.-pow(1.-k,2.5); vec3 p=ia.xyz+vec3(ib.y,ib.z,0.)*e; vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*ia.w*(.25+1.1*e); gl_Position=projectionMatrix*v; }',
      fragmentShader: `varying vec2 vU; varying float vK,vS; uniform sampler2D tN; uniform float uDark; void main(){ if(vK<=0.||vK>=1.) discard; float r=length(vU); vec2 u=vU*.10+vS*7.; float n=textureLod(tN,u+(textureLod(tN,u*.8+.3,0.).rg-.5)*.12,0.).r*.65+textureLod(tN,u*3.3+vK*.05,0.).g*.35; float den=smoothstep(.0,.55,(1.-r)*1.15+n*.8-.62); float l=clamp(.45+vU.y*.35-vU.x*.25+(n-.5)*1.3,0.,1.); vec3 c=mix(vec3(.040,.044,.052),vec3(.23,.165,.145),l); gl_FragColor=vec4(c*(1.-.86*uDark),den*(1.-smoothstep(.95,1.,r))*.62*smoothstep(0.,.08,vK)*pow(1.-vK,1.3)); }`, transparent: true, depthWrite: false }), 11); })();
  // --- sky, cloud sea, mist
  const sky = fxMesh(new THREE.SphereGeometry(1, 48, 24), skyMat(), 6), tC = bankTex();
  [[215, -30, 12, 4, .1, .0006, .34, 7], [155, -40, -3, 5, .45, .0011, .2, 8], [104, -52, -18, 4, .8, .0018, .08, 9]].forEach(([r, y0, y1, rep, off, sp, k, o]) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, 64, 1, true); g.translate(0, (y0 + y1) / 2, -20); fxMesh(g, cloudMat(tC, { rep, off, sp, k }), o); });
  fxMesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mistMat(), 10).position.set(0, -27, -60);
  // --- numbers over the houses
  const nums = (() => { const g = quadGeo(), a = [], b = []; spots.forEach((s, i) => { a.push(s[0], s.top + 1.2, s[2], .62 * s.k); b.push(Math.floor(s[3] * 97) % 23, clamp((-s[2] - 20) / 170) * .7 + .3 * hash(i), hash(i + 40)); }); inst(g, 'ia', a, 4); inst(g, 'ib', b, 3); g.instanceCount = spots.length;
    return fxMesh(g, SM({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, tA: { value: numberTex() }, uI: { value: 0 } }, vertexShader: 'attribute vec4 ia; attribute vec3 ib; uniform float uI,uT; varying vec2 vU; varying float vI,vP; void main(){ float k=clamp((uI*1.25-ib.y)/.18,0.,1.); vI=step(.5,k); vP=sin(k*3.14159); float c=vI>.5?23.:ib.x; vU=(vec2(mod(c,4.),floor(c/4.))*vec2(256.,170.)+vec2(position.x*.5+.5,.5-position.y*.5)*vec2(256.,170.))/1024.; vec4 v=viewMatrix*vec4(ia.xyz+vec3(0.,.12*sin(uT*1.3+ib.z*30.),0.),1.); float s=max(ia.w,-v.z*.0062)*(1.+vI*.35+vP*.7); v.xy+=position.xy*vec2(1.5,1.)*s; gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying vec2 vU; varying float vI,vP; uniform sampler2D tA; void main(){ float a=texture2D(tA,vU).r; vec3 c=mix(vec3(.30,.72,.90),vec3(1.30,.74,.24),vI); gl_FragColor=vec4(c*(1.+vP*1.5)*a,a); }' }), 12); })();
  // --- drifting ash, wrapped around the camera
  const ash = (() => { const N = 420, g = quadGeo([-1, -.6, 0, .7, -1, 0, 1, .5, 0, -.4, 1, 0]), q = rng(88); inst(g, 'ia', Array.from({ length: N * 4 }, q), 4); g.instanceCount = N;
    return fxMesh(g, SM({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...uni, uAsh: { value: 1 } }, vertexShader: 'attribute vec4 ia; uniform float uT,uAsh; varying float vE,vA; void main(){ vec3 b=vec3(15.,11.,15.); vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); vec3 c=cameraPosition+f*6.5; vec3 w=ia.xyz*b+vec3(-.55,-.32,.12)*uT*(.6+ia.w)+vec3(sin(uT*.9+ia.w*40.),sin(uT*.7+ia.x*30.),cos(uT*.8+ia.y*30.))*.18; vec3 p=mod(w-c,b)+c-b*.5; float r=fract(ia.w*17.), sz=mix(.006,.017,r*r*r); float an=uT*(1.+2.*r)+ia.x*20.; vec2 q=vec2(position.x*cos(an)-position.y*sin(an),(position.x*sin(an)+position.y*cos(an))*(.35+.65*abs(sin(uT*1.7+ia.y*20.)))); vec4 v=viewMatrix*vec4(p,1.); v.xy+=q*sz; vE=step(.90,fract(ia.w*71.)); vA=smoothstep(1.4,2.6,-v.z)*step(ia.z,uAsh); gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying float vE,vA; uniform float uDark; void main(){ gl_FragColor=vec4(mix(vec3(.13,.135,.15)*(1.-.6*uDark),vec3(2.2,.62,.16),vE),vA*.85); }' }), 30); })();
  // --- temple flag
  { const g = new THREE.BufferGeometry(), p = [], y = q => (1 - q) * .55; for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; p.push(a * 2.4, y(a), 0, a * 2.4, -y(a), 0, b * 2.4, -y(b), 0, a * 2.4, y(a), 0, b * 2.4, -y(b), 0, b * 2.4, y(b), 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const m = fxMesh(g, SM({ side: THREE.DoubleSide, uniforms: uni, vertexShader: 'uniform float uT; varying float vS; void main(){ vec3 p=position; float a=p.x*2.4-uT*5.; p.z+=sin(a)*.22*p.x*.5; p.y+=cos(a*.8)*.06*p.x-.05*p.x*p.x; vS=cos(a); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying float vS; uniform float uDark; void main(){ gl_FragColor=vec4(mix(vec3(.050,.010,.008),vec3(.26,.050,.024),smoothstep(-.9,.9,vS))*(1.-.86*uDark),1.); }' }), 0); m.position.set(-35.8, 15.9, 0); m.rotation.y = 1.9; }

  let S = { broken: 0, stones: 0 }; const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = V(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  // s: broken, stones, dark 0..1, village 'numbers'|'infinity'. Optional: villageK 0..1 (numbers flip to infinity as a wave away from the bridge),
  // bellKick 0..1 (bells swing hard), ash 0..1 (amount), moon [azimuth deg, elevation deg, angular radius deg].
  function update(t = 0, s = {}) {
    S = { broken: 0, stones: 0, dark: 0, village: 'numbers', ...s }; const b = clamp(S.broken), T = b * 2.5; uni.uT.value = t; uni.uDark.value = clamp(S.dark); uni.uFl.value = .94 + .04 * Math.sin(t * 11) + .03 * Math.sin(t * 17.3 + 1);
    uni.uM.value.fromArray(S.moon || MOON); const dk = 1 - .45 * uni.uDark.value; flame.material.uniforms.uK.value = halo.material.uniforms.uK.value = dk * uni.uFl.value; lampM.color.setScalar(1.5 * dk); winM.color.setScalar(1.35 * dk); nums.material.uniforms.uI.value = S.villageK ?? (S.village === 'infinity' ? 1 : 0); ash.material.uniforms.uAsh.value = S.ash ?? 1; puffs.material.uniforms.uB.value = b; puffs.visible = b > 0 && b < 1;
    const kick = 1 + 4.5 * (S.bellKick || 0); for (const q of swing) { q.g.rotation.x = Math.sin(t * q.w * 2 + q.ph) * q.a * kick; q.g.rotation.z = Math.sin(t * q.w * 1.7 + q.ph * 2) * q.a * .8 * kick; } for (const q of swags) q.g.rotation.x = Math.sin(t * q.w * 1.6 + q.ph) * q.a * kick;
    for (const c of chunks) { const k = Math.max(0, T - c.d), pre = b > 0 ? Math.min(1, T / .12) : 0, sag = pre * -.012 * (1 + hash(c.c.x + c.c.z)), ang = c.w * k * Math.min(1, .35 + k), y = sag - 4.9 * k * k; c.m.position.set(c.c.x + c.vx * k, c.c.y + y, c.c.z + c.vz * k); c.m.quaternion.setFromAxisAngle(c.ax, ang + pre * .012); c.m.visible = y > -24 && b < 1; }
    filler.visible = b <= 0; deb.visible = b > 0 && b < 1; if (deb.visible) { dS.forEach((d, i) => { const k = T - d.d; if (k <= 0) return deb.setMatrixAt(i, zero); M4.compose(P.set(d.x + d.vx * k * .5, -.05 + d.vy * k - 4.9 * k * k, d.z + d.vz * k * .5), Q4.setFromAxisAngle(d.a, d.w * k), S4.setScalar(d.s)); deb.setMatrixAt(i, M4); }); deb.instanceMatrix.needsUpdate = true; }
    stairs.forEach((m, i) => { m.visible = S.stones > 0; m.position.copy(stonePos(i, S)); m.rotation.y = Math.sin(t * .6 + i) * .05; }); peb.visible = S.stones > 0; if (peb.visible) { for (let i = 0; i < 30; i++) { const p = stonePos(i % STONES, S), a = i * 2.4 + t * (.25 + .2 * hash(i)), r = .3 + .35 * hash(i + 5); M4.compose(P.set(p.x + Math.cos(a) * r, p.y - .75 - .55 * hash(i + 8) + .05 * Math.sin(t * 1.4 + i), p.z + Math.sin(a) * r), Q4.setFromAxisAngle(V(.5, .7, .5).normalize(), t * .5 + i), S4.setScalar(.035 + .07 * hash(i + 2))); peb.setMatrixAt(i, M4); } peb.instanceMatrix.needsUpdate = true; }
  }
  // deck height, following the last update(). Pass y as well to also land on the floating stones below that height.
  function groundY(x, z, y) {
    let g = Math.abs(z) > 2.6 && Math.abs(x) < 14 ? VOID_Y : 0; if (S.broken > .03 && x > CHASM.x0 - .06 && x < CHASM.x1 + .06) g = VOID_Y; if (Math.abs(x) >= 14 && Math.abs(z) > 11) g = VOID_Y;
    if (y !== undefined && S.stones > .9) for (let i = 0; i < STONES; i++) { const p = stonePos(i, S); if (Math.hypot(p.x - x, p.z - z) < STAIR[i][3] - .06 && p.y <= y + .08 && p.y > g) g = p.y; } return g;
  }
  update(0, {}); return { group, update, groundY, tris: Math.round(tris), parts: Object.fromEntries(Object.entries({ deck, near, body, arch, rock, land, G, F, W }).map(([k, b]) => [k, b.tris])) };
}
