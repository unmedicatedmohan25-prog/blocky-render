// Broken stone bridge between two cliff temples under a huge red moon.
// buildArena() -> { group, update(t, s), groundY(x, z) }   s = { broken, stones, dark, village, ...optional knobs, see update() }
import { THREE, V, toon, glow, outline, clamp, lerp, smooth, rng } from './core.js';

// ---------- recommended shared-light values (never applied here) ----------
export const LIGHT = { key: 2.5, keyDir: V(-4, 8, 6), keyColor: '#ffdcd2', hemi: 1.7, hemiSky: '#9086ff', hemiGround: '#5a2648', rim: '#ff5038', rimDir: V(-.25, .45, -.85).normalize(), rimAmt: 1.1 };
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
const C = h => new THREE.Color(h), P = V();
class Bag {
  constructor() { this.p = []; this.c = []; this.m = new THREE.Matrix4(); }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.m.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s)); if (this.base) this.m.premultiply(this.base); return this; }
  tri(a, b, c, k) { for (const q of [a, b, c]) { P.set(q[0], q[1], q[2]).applyMatrix4(this.m); this.p.push(P.x, P.y, P.z); this.c.push(k.r, k.g, k.b); } }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  // rings bottom -> top, each an array of [x,y,z]; col = Color or (ring, i) => Color
  loft(rings, col, top = true, bottom = false) {
    const n = rings[0].length, f = typeof col === 'function' ? col : () => col, big = rings.reduce((a, r) => Math.abs(area(r)) > Math.abs(a) ? area(r) : a, 0), pos = big > 0;
    for (let r = 0; r + 1 < rings.length; r++) for (let j = 0; j < n; j++) { const a = rings[r][j], b = rings[r][(j + 1) % n], c = rings[r + 1][j], d = rings[r + 1][(j + 1) % n], k = f(r, j); if (pos) { this.tri(a, c, b, k); this.tri(b, c, d, k); } else { this.tri(a, b, c, k); this.tri(b, d, c, k); } }
    const cap = (R, up, k) => { const o = [0, 1, 2].map(i => R.reduce((s, q) => s + q[i], 0) / n); for (let j = 0; j < n; j++) { const a = R[j], b = R[(j + 1) % n]; pos === up ? this.tri(o, b, a, k) : this.tri(o, a, b, k); } };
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
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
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
function stoneTex() { // R = painted tone, G = cracks, B = fine pits
  const n = 1024, d = new Uint8Array(n * n * 4), f = fbm(11, 4, 5), g = fbm(23, 8, 4), h = fbm(35, 32, 3), G = 7, R = rng(5), pt = Array.from({ length: G * G }, () => [R(), R()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, i = (y * n + x) * 4, a = f(u, v), b = g(u, v), e = h(u, v), X = (u + (b - .5) * .09) * G, Y = (v + (a - .5) * .09) * G, cx = Math.floor(X), cy = Math.floor(Y); let d1 = 9, d2 = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const o = pt[mod(cy + q, G) * G + mod(cx + p, G)], r = Math.hypot(cx + p + o[0] - X, cy + q + o[1] - Y); if (r < d1) { d2 = d1; d1 = r; } else if (r < d2) d2 = r; }
    const step = (q, lo, w) => smooth(lo - w, lo + w, q); let t = .60 + .15 * step(a, .44, .018) + .12 * step(a * .6 + b * .4, .52, .015) + .08 * step(b, .6, .02); t += (e - .5) * .16;
    const cr = (1 - smooth(.012, .035, d2 - d1)) * smooth(.5, .56, f(u + .37, v + .11)); const pit = smooth(.66, .7, e);
    d[i] = clamp(t) * 255; d[i + 1] = cr * 255; d[i + 2] = pit * 255; d[i + 3] = 255;
  } return tex(d, n, n);
}
function moonTex() { // R = tone, craters foreshortened toward the limb
  const n = 1024, t = new Float32Array(n * n), f = fbm(61, 3, 6), g = fbm(77, 10, 4), R = rng(19);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * 2 - 1, Y = y / n * 2 - 1, r = Math.hypot(X, Y), nz = Math.sqrt(Math.max(0, 1 - r * r)), m = f(.5 + X * .42 / (.55 + nz * .45), .4 + Y * .42 / (.55 + nz * .45)); t[y * n + x] = .68 - .17 * smooth(.45, .53, m) - .10 * smooth(.55, .6, m) + (g(X * .5 + .5, Y * .5 + .5) - .5) * .26 + Y * .12; }
  const cr = []; for (let i = 0; i < 170; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * .97; cr.push([Math.cos(a) * q, Math.sin(a) * q, .012 + .1 * R() ** 5 + (i < 5 ? .05 : 0), i < 4 ? 1 : 0]); }
  for (const [cx, cy, r, ray] of cr) { const q = Math.hypot(cx, cy), nz = Math.max(.25, Math.sqrt(1 - q * q)), ux = cx / (q || 1), uy = cy / (q || 1), ext = r * (ray ? 5 : 1.5), x0 = Math.max(0, Math.floor((cx - ext + 1) / 2 * n)), x1 = Math.min(n - 1, Math.ceil((cx + ext + 1) / 2 * n)), y0 = Math.max(0, Math.floor((cy - ext + 1) / 2 * n)), y1 = Math.min(n - 1, Math.ceil((cy + ext + 1) / 2 * n));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let dx = x / n * 2 - 1 - cx, dy = y / n * 2 - 1 - cy; const rad = dx * ux + dy * uy, tan = -dx * uy + dy * ux, e = Math.hypot(rad / nz, tan) / r, i = y * n + x, lit = (-dx * .5 + dy * .85) / r;
      if (e < 1) t[i] += (-.13 - lit * .16) * (1 - smooth(.72, .98, e)); t[i] += .2 * smooth(.78, .95, e) * (1 - smooth(1.02, 1.3, e)) * (.75 + lit * .5);
      if (ray && e > 1.1) { const an = Math.atan2(tan, rad / nz); t[i] += .11 * smooth(.35, .9, Math.sin(an * 11) * .6 + Math.sin(an * 7 + 2) * .5) * (1 - smooth(1.2, 4.8, e)); } } }
  const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = clamp(t[i]) * 255; d[i * 4 + 3] = 255; } return tex(d, n, n, true, THREE.ClampToEdgeWrapping);
}
function cumulusTex() { // cel-lit cumulus bank from a sphere z-buffer. R = light, A = coverage
  const W = 2048, H = 512, z = new Float32Array(W * H).fill(-1e9), N = new Float32Array(W * H * 2), R = rng(33), wob = fbm(15, 24, 4), S = [];
  const put = (x, y, zz, r) => { S.push([x, y, zz, r]); };
  for (let c = 0; c < 26; c++) { const x = (c + R() * .8) / 26 * W, h = 90 + 210 * R() ** 1.4 * (.6 + .4 * Math.sin(c * 1.3)), w = 60 + R() * 60; for (let i = 0; i < 26; i++) { const k = R(), r = lerp(74, 34, k) * (.7 + R() * .6); put(x + (R() - .5) * 2 * w * (1 - k * .75), 40 + k * h, (1 - k) * 60 + R() * 40 + c % 3 * 30, r); } }
  for (let i = 0; i < 130; i++) put(R() * W, R() * 70, 130 + R() * 30, 30 + R() * 34);
  for (const s of S.slice()) for (let i = 0; i < 3; i++) { const a = R() * 6.283, e = R() * 1.3; put(s[0] + Math.cos(a) * Math.cos(e) * s[3] * .85, s[1] + Math.sin(a) * Math.cos(e) * s[3] * .85, s[2] + Math.sin(e) * s[3] * .85, s[3] * (.38 + R() * .28)); }
  for (const [cx, cy, cz, r] of S) for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(H, cy + r); y++) for (let x = Math.floor(cx - r); x < cx + r; x++) { const dx = x - cx, dy = y - cy, q = r * r - dx * dx - dy * dy; if (q <= 0) continue; const i = y * W + mod(x, W), Z = cz + Math.sqrt(q); if (Z > z[i]) { z[i] = Z; N[i * 2] = dx / r; N[i * 2 + 1] = dy / r; } }
  const d = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, w = wob(x / W, y / H * .25) - .5, on = z[i] > -1e8, l = N[i * 2 + 1] * .55 - N[i * 2] * .2 + w * .35 + (y / H - .3) * 1.5; d[i * 4] = clamp(l * .5 + .5) * 255; d[i * 4 + 3] = on ? 255 : 0; } return tex(d, W, H);
}
const NUMS = [3, 7, 9, 12, 18, 21, 26, 34, 41, 47, 55, 58, 63, 72, 80, 88, 94, 105, 116, 132, 150, 208, 311];
function numberTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 120px Ink'; for (let i = 0; i < 23; i++) g.fillText(NUMS[i], (i % 4) * 256 + 128, Math.floor(i / 4) * 170 + 88); g.lineWidth = 24; g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.28318, q = 1 + Math.sin(a) ** 2; g.lineTo(3 * 256 + 128 + 100 * Math.cos(a) / q, 5 * 170 + 85 + 128 * Math.sin(a) * Math.cos(a) / q); } g.closePath(); g.stroke(); const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; return t; }

// ---------- shaders ----------
const uni = { uT: { value: 0 }, uDark: { value: 0 }, uLamp: { value: LAMPS.map(a => new THREE.Vector4(...a)) }, uFl: { value: 1 }, tD: { value: null }, tN: { value: null } };
const FOG = `vec3 hazeCol(vec3 d){ float m=exp(-pow(atan(d.x,-d.z),2.)*2.2); return mix(vec3(.050,.042,.185), vec3(.115,.036,.160), m); }
  vec3 haze(vec3 c, vec3 wp){ vec3 d=wp-cameraPosition; float D=length(d); float f=1.-exp(-max(D-14.,0.)*.0062); f=max(f, smoothstep(-10.,-70.,wp.y)*.3); return mix(c, hazeCol(d/D), f); }`;
// cel stone: vertex colours, painted stone texture, warm lamp pools, haze. scale = texture repeats per metre
function stone(o = {}) {
  const { scale = .42, det = 1, cool = [.70, .86, 1.02], ...p } = o, m = toon({ color: '#ffffff', shade: '#b6a0cf', rim: 0, vertexColors: true, ...p }), base = m.onBeforeCompile, uS = { value: scale }, uA = { value: det }, uC = { value: V(...cool) };
  m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, uni, { uS, uA, uC });
    s.vertexShader = 'varying vec3 vWP, vLP, vLN;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
      vWP=(modelMatrix*w).xyz; vLP=position; vLN=normal; }`);
    s.fragmentShader = `varying vec3 vWP, vLP, vLN; uniform sampler2D tD; uniform vec4 uLamp[${LAMPS.length}]; uniform float uS,uA,uDark,uFl; uniform vec3 uC;\n` + FOG + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 n=abs(vLN); vec2 q=n.y>.6?vLP.xz:(n.x>n.z?vLP.zy:vLP.xy); vec3 t=texture2D(tD,q*uS).rgb; float k=mix(1., t.r*1.3, uA)*(1.-.5*t.g*uA)*(1.-.14*t.b*uA); diffuseColor.rgb*=k*uC; }`)
      .replace('#include <opaque_fragment>', `{ float w=0.; for(int i=0;i<${LAMPS.length};i++){ vec3 L=uLamp[i].xyz-vWP; float D=length(L); if(D<uLamp[i].w){ float a=(1.-D/uLamp[i].w)*(.45+.55*max(0.,dot(normalize(vLN),L/D))); w=max(w,a*uFl); } }
          w=.22*smoothstep(.10,.13,w)+.38*smoothstep(.28,.32,w)+.5*smoothstep(.5,.55,w); outgoingLight+=diffuseColor.rgb*vec3(1.7,.78,.26)*w; { vec3 v=normalize(cameraPosition-vWP), n=normalize(vLN); float f=1.-clamp(dot(n,v),0.,1.), s2=smoothstep(.0,.6,v.z)*smoothstep(.2,.8,n.y); outgoingLight+=vec3(.26,.028,.030)*s2*smoothstep(.07,.13,diffuseColor.b)*(.4*smoothstep(.80,.83,f+diffuseColor.b*.12)+.6*smoothstep(.89,.92,f+diffuseColor.b*.12)); } outgoingLight=haze(outgoingLight,vWP)*(1.-.88*uDark); }
        #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'arena-stone'; return m;
}
const SM = (o) => new THREE.ShaderMaterial(o);
function skyMat() {
  return SM({ side: THREE.BackSide, depthWrite: false, uniforms: { ...uni, tM: { value: moonTex() }, uM: { value: new THREE.Vector3(...MOON) } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*viewMatrix*vec4(position*100.+cameraPosition,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D tM,tN; uniform vec3 uM; uniform float uT,uDark;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      vec3 N(vec2 u){ return textureLod(tN,u,0.).rgb; }
      void main(){ vec3 d=normalize(vD); float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.)), A=az/6.28318;
        vec2 mr=radians(uM.xy); vec3 md=vec3(sin(mr.x)*cos(mr.y),sin(mr.y),-cos(mr.x)*cos(mr.y)), mx=normalize(cross(md,vec3(0.,1.,0.))), my=cross(mx,md);
        float R=radians(uM.z), an=acos(clamp(dot(d,md),-1.,1.)), a=an/R; vec2 p=vec2(dot(d,mx),dot(d,my))/sin(R);
        vec3 w1=N(vec2(A*3.+uT*.0006, el*.55)); float h=el+(w1.r-.5)*.09, near=exp(-az*az*2.4);
        vec3 hor=mix(vec3(.12,.06,.30),vec3(.34,.048,.15),near), mid=mix(vec3(.050,.042,.24),vec3(.075,.030,.20),near), zen=vec3(.016,.017,.105);
        vec3 c=mix(hor,mid,smoothstep(-.03,.24,h)); c=mix(c,zen,smoothstep(.16,.85,h));
        // stars
        if(a>1.1){ vec2 g=vec2(az*cos(el)*46.,el*46.); vec2 id=floor(g); float r=h2(id); if(r>.80){ vec2 o=vec2(h2(id+3.),h2(id+7.))*.7+.15; vec2 q=abs(fract(g)-o); float s=.018+.03*h2(id+11.); float tw=.65+.35*sin(uT*(1.+3.*r)+r*90.); float big=step(.975,r); float st=(1.-smoothstep(s*.6,s,length(q)))+big*(1.-smoothstep(.0,.16,q.x+q.y*14.))+big*(1.-smoothstep(.0,.16,q.y+q.x*14.)); c+=vec3(.85,.8,1.2)*st*tw*smoothstep(.02,.35,el)*1.1; } }
        // halo
        c=mix(c,vec3(.50,.040,.075),clamp(.9*(.55*exp(-max(a-1.,0.)*3.4)+.13*(1.-smoothstep(1.32,1.36,a))+.06*(1.-smoothstep(1.78,1.83,a))),0.,1.));
        if(a<1.02){ float t=textureLod(tM,p*.5+.5,0.).r; t=t*.92+.1*p.y+.02; t-=.22*smoothstep(.72,1.,a);
          float q=t*7.; q=floor(q)+smoothstep(.32,.68,fract(q)); t=mix(t,q/7.,.6);
          vec3 m=mix(vec3(.24,.012,.045),vec3(.66,.05,.065),smoothstep(.1,.42,t)); m=mix(m,vec3(.90,.085,.080),smoothstep(.38,.72,t)); m=mix(m,vec3(1.15,.34,.21),smoothstep(.70,1.,t)); m+=vec3(.35,.07,.05)*smoothstep(.9,1.,a);
          c=mix(c,m,1.-smoothstep(.995,1.005,a)); }
        // high painted clouds: long brush bands with a lit upper edge
        for(int i=0;i<3;i++){ float f=float(i); vec2 u=vec2(A*(3.+f*2.)+uT*(.0011+.0007*f)+f*.37, el*(3.4+f*1.6)+f*.21); vec3 n=N(u); vec3 n2=N(u*vec2(3.,2.)+.3); float v=n.g*.72+n2.r*.28; float env=smoothstep(.015,.07,el)*(1.-smoothstep(.30+.2*f,.75+.1*f,el)); float th=.60+.05*f+(1.-env)*.4+.055*(1.-smoothstep(.75,1.05,a)); float al=smoothstep(th,th+.014,v); vec2 up=u+vec2(-.004,.020+.006*f); float v2=N(up).g*.72+N(up*vec2(3.,2.)+.3).r*.28; float lit=al*(1.-smoothstep(th-.004,th+.012,v2)), core=al;
          float g=exp(-max(a-.6,0.)*.75); vec3 body=mix(vec3(.05,.035,.17),vec3(.20,.03,.12),g), edge=mix(vec3(.17,.10,.36),vec3(.95,.24,.22),g); c=mix(c,body,core*.84); c=mix(c,edge,lit*.66); }
        // far mountains
        for(int i=0;i<3;i++){ float f=float(i); float r=N(vec2(A*(2.+f*3.)+f*.31,.13+f*.27)).b*.115+N(vec2(A*(9.+f*6.)+.2,.6+f*.1)).r*.035; float H=(.045-f*.045+r*(1.-f*.12)-.02)*mix(1.,.42,exp(-az*az*9.))-.012; vec3 far=mix(vec3(.10,.055,.27),vec3(.18,.038,.155),near), nr=mix(vec3(.05,.032,.17),vec3(.085,.024,.125),near); vec3 mc=mix(far,nr,f*.5); float dd=H-el; mc=mix(mc,hor*.95,smoothstep(.0,.11,dd)); mc+=vec3(.28,.07,.08)*near*(1.-smoothstep(.0012,.0022,dd)); c=mix(c,mc,smoothstep(0.,.0008,dd)); }
        c=mix(c,hor*.8,smoothstep(-.05,-.3,el));
        gl_FragColor=vec4(c*(1.-.86*uDark),1.); }` });
}
const cloudMat = (tC, o) => SM({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...uni, tC: { value: tC }, uRep: { value: o.rep }, uOff: { value: o.off }, uSp: { value: o.sp }, uK: { value: o.k } },
  vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D tC; uniform float uRep,uOff,uSp,uK,uT,uDark; ${FOG}
    void main(){ vec4 t=texture2D(tC,vec2(vU.x*uRep+uOff+uT*uSp,vU.y*.985)); if(vU.y<.01) t.a=1.; vec3 d=normalize(vW-cameraPosition); float m=exp(-pow(atan(d.x,-d.z),2.)*2.2);
      vec3 sh=mix(vec3(.075,.05,.24),vec3(.105,.038,.19),m), md=mix(vec3(.095,.07,.30),vec3(.155,.046,.22),m), li=mix(vec3(.17,.13,.44),vec3(.36,.088,.24),m);
      vec3 c=mix(sh,md,smoothstep(.50,.53,t.r)); c=mix(c,li,smoothstep(.76,.79,t.r)); c=mix(c,hazeCol(d)*1.1,uK); float lo=smoothstep(.0,.42,vU.y); c=mix(hazeCol(d)*1.05,c,lo*.85+.1);
      gl_FragColor=vec4(c*(1.-.86*uDark),smoothstep(.4,.6,t.a)*smoothstep(.0,.34,vU.y)*.96); }` });
const mistMat = () => SM({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...uni, uAl: { value: 1 } }, vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
  fragmentShader: `varying vec3 vW; uniform sampler2D tN; uniform float uT,uDark,uAl; ${FOG} void main(){ vec2 u=vW.xz*.0085; vec3 n=textureLod(tN,u+vec2(uT*.0012,0.),0.).rgb; vec3 m=textureLod(tN,u*3.1+vec2(-uT*.002,.4),0.).rgb; float v=n.r*.7+m.g*.3; float open=1.-smoothstep(14.,46.,length((vW.xz-vec2(0.,-46.))*vec2(1.15,.8))); float th=.50+open*.17; float a=.42*smoothstep(th,th+.03,v)+.34*smoothstep(th+.09,th+.12,v); float D=distance(vW,cameraPosition); a*=1.-smoothstep(120.,190.,D); vec3 c=hazeCol(normalize(vW-cameraPosition))*mix(1.25,1.75,smoothstep(th+.09,th+.12,v)); gl_FragColor=vec4(c*(1.-.86*uDark),a*uAl); }` });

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
    if (gold) gold.at(x, y + Y + r * 1.05, z).lathe([[r * .3, 0], [r * .5, r * .2], [r * .56, r * .42], [r * .34, r * .68], [r * .16, r * .78], [r * .3, r * .9], [r * .1, r * 1.1], [.01, r * 1.55]], 12, C('#e0a040')); }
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
  if (!ruined) G.at(1.1, 5.62, 0).lathe([[.12, 0], [.24, .1], [.26, .24], [.1, .4], [.16, .46], [.02, .85]], 10, C('#e0a040'));
  // lamp towers (deepstambh)
  for (const s of [-1, 1]) { const H = ruined && s > 0 ? 3 : 5.4, X = 5, Z = s * 3.7; B.at(X, .25, Z).box(1.5, .5, 1.5, vary(st, R), .06, .02, R); B.at(X, .6, Z).box(1.15, .3, 1.15, vary(pk, R), .05); const pr = []; for (let i = 0; i * .6 < H; i++) { const r = .42 - .045 * i; pr.push([r, i * .6], [r * .94, i * .6 + .42], [r * 1.35, i * .6 + .46], [r * 1.35, i * .6 + .55]); } B.at(X, .75, Z).lathe(pr, 10, q => q % 4 > 1 ? C(dk) : C(st)); if (!(ruined && s > 0)) G.at(X, .75 + H, Z).lathe([[.12, 0], [.2, .12], [.06, .28], [.01, .5]], 8, C('#e0a040'));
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
  B.at(13.4, y0 + ph + 3.1, 0).lathe([[.7, 0], [.95, .14], [.9, .32], [.5, .42]], 20, vary(st, R), .06); G.at(13.4, y0 + ph + 3.5, 0).lathe([[.2, 0], [.36, .16], [.38, .36], [.14, .56], [.22, .66], [.02, 1.1]], 10, C('#e0a040'));
  // sanctum door: nested frames, deep warm light
  B.at(16.5, y0 + 1.6, 0).box(.5, 3.2, 7, C('#5c4a78'), .02); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) B.at(16.22 - i * .07, y0 + 1.3 + .1 * i, s * (.85 + i * .2)).box(.12, 2.6 + .2 * i, .18, vary(i % 2 ? pk : st, R), .02); for (let i = 0; i < 3; i++) B.at(16.22 - i * .07, y0 + 2.72 + i * .2, 0).box(.12, .18, 1.9 + i * .4, vary(i % 2 ? pk : st, R), .02);
  F.at(16.2, y0, 0); F.quad([0, .02, -.76], [0, .02, .76], [0, 2.62, .76], [0, 2.62, -.76], C(ruined ? '#360a14' : '#a8431a')); F.quad([-.02, .02, -.45], [-.02, .02, .45], [-.02, 1.9, .45], [-.02, 1.9, -.45], C(ruined ? '#7a1518' : '#dd7526')); F.quad([-.04, .5, -.2], [-.04, .5, .2], [-.04, 1.3, .13], [-.04, 1.3, -.13], C(ruined ? '#d8321e' : '#ffc070')); for (const q of [-1, 1]) B.at(16.05, y0 + .3, q * .5).lathe([[.12, 0], [.05, .1], [.05, .45], [.16, .55]], 8, C('#4a3560'));
  // towers
  const o = { hex: '#94759a', gold: G }; shikhara(B, 21.8, y0, 0, 3.5, 12.4, R, { ...o, tiers: 12, cut: ruined ? .68 : 1 }); for (const [dx, dz] of [[-2.7, 0], [0, -2.7], [0, 2.7]]) shikhara(B, 21.8 + dx, y0, dz, 1.75, 6.6, R, { ...o, tiers: 8 }); for (const [dx, dz] of [[-2.6, -2.5], [-2.6, 2.5]]) shikhara(B, 21.8 + dx, y0, dz, 1.05, 4, R, { ...o, tiers: 6 });
  shikhara(B, 8.5, 0, -8, 1.3, 4.6, R, { ...o, tiers: 7 }); shikhara(B, 8.5, 0, 8, 1.3, 4.6, R, { ...o, tiers: 7, cut: ruined ? .6 : 1 });
  // old tree
  const tz = dir > 0 ? -7 : 7; B.at(3.6, -.2, tz).lathe([[.5, 0], [.36, .8], [.3, 1.8], [.42, 2.6]], 7, C('#4a3560'), .12); for (let i = 0; i < 5; i++) { const a = i * 1.26; B.at(3.6, 2.1, tz, Math.sin(a) * .9, 0, Math.cos(a) * .9).lathe([[.17, 0], [.1, 1.3], [.04, 2.1]], 5, C('#4a3560')); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.9 * Math.sqrt(i / 16), s = .75 + R() * .5, k = vary(i % 3 ? '#4b3f86' : '#6a4a8e', R, .15); B.at(3.6 + Math.cos(a) * r, 3.9 - r * .35 + R() * .5, tz + Math.sin(a) * r, R(), R(), R()); lump(B, s, k, R); }
  B.base = G.base = F.base = null;
}
function lump(B, r, col, R, fl = .8) { const n = 7, rg = [[.45, -.8], [.92, -.35], [1, .15], [.72, .65], [.25, .93]].map(([q, y]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = r * q * (.86 + R() * .28); return [Math.cos(a) * k, y * r * fl, Math.sin(a) * k]; })); B.loft(rg, col, true, true); }
function cliff(B, dir, R) { // layered strata, undercut below the lip
  const n = 52, cx = dir * 31.2, f = fbm(dir > 0 ? 201 : 301, 6, 4), rings = [], lv = []; let y = -.24; while (y > -62) { const th = .9 + R() * 2.5, led = (R() - .5) * .075, dep = -y / 60, k = 1.0 - .16 * Math.sin(Math.min(1, dep * 2.2) * 2.6) + dep * dep * .5; lv.push([y, k + led + .02], [y - th * .82, k + led]); y -= th; }
  for (const [yy, kk] of lv) rings.push(Array.from({ length: n }, (_, j) => { const a = j / n * 6.28318, c = Math.cos(a), s = Math.sin(a), e = .5, w = f(j / n, -yy / 40), w2 = f(j / n * 3, -yy / 14 + .3), q = kk + (w - .5) * .22 * Math.min(1, -yy / 5) + (w2 - .5) * .10 * Math.min(1, .15 - yy / 4); return [cx + Math.sign(c) * Math.abs(c) ** e * 17.2 * q, yy + (w - .5) * .5 * Math.min(1, -yy / 3), Math.sign(s) * Math.abs(s) ** e * 13.5 * q]; }));
  rings.reverse(); const pal = ['#6d5a92', '#7f6496', '#5a4b86', '#8a6a90', '#64548c'].map(h => C(h)), rc = rings.map(() => pal[Math.floor(R() * 5)].clone().multiplyScalar(.85 + R() * .3)); B.at().loft(rings, r => rc[r], true);
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, c = Math.cos(a), s = Math.sin(a), L = 1.5 + R() * 5, x = cx + Math.sign(c) * Math.abs(c) ** .5 * 17.5, z = Math.sign(s) * Math.abs(s) ** .5 * 13.8; if (Math.abs(z) < 4 && Math.sign(x - cx) !== dir) continue; const col = vary('#41407c', R, .2), w = .05 + R() * .06; B.at(x, -.1, z, 0, -a, 0); for (let q = 0; q < 6; q++) { const y0 = -L * q / 6, y1 = -L * (q + 1) / 6, z0 = Math.sin(q * 1.1 + i) * .12, z1 = Math.sin((q + 1) * 1.1 + i) * .12; B.quad([0, y0, z0 - w], [0, y1, z1 - w * .8], [0, y1, z1 + w * .8], [0, y0, z0 + w], col); if (q) B.tri([.02, y0, z0], [.05, y0 - .24, z0 + (q % 2 ? .3 : -.3)], [.05, y0 - .34, z0], col); } }
}
// ---------- valley ----------
const riv = z => 6 * Math.sin(z * .045) + 4 * Math.sin(z * .019 + 1);
const hN = fbm(401, 4, 4);
function H(x, z) { const d = Math.abs(x - riv(z)), far = smooth(-15, -135, z), n = hN(x / 170 + .5, z / 170 + .5); let h = Math.pow(Math.max(0, d - 7) / 30, 1.25) * lerp(5, 21, far) * (.55 + n * .9) + smooth(-60, -190, z) * 15; h = Math.min(h, 36 + n * 8); const s = 1.7, q = Math.floor(h / s), r = h / s - q; h = (q + smooth(.62, 1, r)) * s; return -47 + 1.6 * smooth(3.2, 5.5, d) + h; }
function valley(B, W, R) {
  const nx = 92, nz = 74, X = i => (i / nx - .5) * 2, px = i => Math.sign(X(i)) * Math.abs(X(i)) ** 1.35 * 125, pz = j => 48 - Math.pow(j / nz, 1.25) * 255, pal = ['#3f4a86', '#4a4e92', '#45407e', '#54528f'].map(h => C(h)); B.at();
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = [px(i), 0, pz(j)], b = [px(i + 1), 0, pz(j)], c = [px(i + 1), 0, pz(j + 1)], d = [px(i), 0, pz(j + 1)]; for (const q of [a, b, c, d]) q[1] = H(q[0], q[2]); const k = pal[Math.floor(Math.abs(a[1] + 47) / 1.7) % 4]; B.quad(a, b, c, d, k); }
  const spots = [], tryAdd = (z0, z1, d0, d1, gap, n) => { for (let t = 0, c = 0; t < 4000 && c < n; t++) { const z = lerp(z0, z1, R()), x = riv(z) + (R() < .5 ? -1 : 1) * lerp(d0, d1, R() ** 1.3); if (spots.some(s => Math.hypot(s[0] - x, s[2] - z) < gap)) continue; spots.push([x, H(x, z), z, R()]); c++; } };
  tryAdd(-22, -92, 6.5, 27, 5.2, 92); tryAdd(-92, -185, 7, 48, 7.5, 96);
  for (const s of spots) { const [x, y, z, q] = s, far = z < -92, k = (far ? 1.35 : 1) * (.85 + q * .4), w = 3 * k, d = 2.6 * k, h = (q > .7 ? 3.4 : 2) * k, rot = (R() - .5) * .9; B.at(x, y - .8, z, 0, rot, 0); const wall = vary(['#8b74a8', '#7a6ba6', '#a07c9e'][Math.floor(q * 3)], R, .1), roof = vary(q > .5 ? '#8c4058' : '#6d3d6c', R, .12), hh = h + .8, a = w / 2, b = d / 2;
    B.loft([[[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], [[-a, hh, -b], [a, hh, -b], [a, hh, b], [-a, hh, b]]], wall); const e = .35 * k, rh = 1.25 * k; B.loft([[[-a - e, hh - .1, -b - e], [a + e, hh - .1, -b - e], [a + e, hh - .1, b + e], [-a - e, hh - .1, b + e]], [[-a - e * .4, hh + rh, -.06], [a + e * .4, hh + rh, -.06], [a + e * .4, hh + rh, .06], [-a - e * .4, hh + rh, .06]]], roof, true, true);
    W.at(x, y - .8, z, 0, rot, 0); const win = (cx, cy, ww, wh, side) => { const c = vary('#ff8f38', R, .25), o = .03; if (side) { const X = side * (a + o); W.quad([X, cy - wh, side * ww + cx], [X, cy - wh, -side * ww + cx], [X, cy + wh, -side * ww + cx], [X, cy + wh, side * ww + cx], c); } else W.quad([cx - ww, cy - wh, b + o], [cx + ww, cy - wh, b + o], [cx + ww, cy + wh, b + o], [cx - ww, cy + wh, b + o], c); };
    win(-w * .26, .8 + h * .3, .26 * k, .42 * k); win(w * .2, .8 + h * .42, .3 * k, .3 * k); if (h > 3 * k) win(-w * .2, .8 + h * .8, .28 * k, .28 * k); win(0, .8 + h * .45, .3 * k, .3 * k, 1); win(0, .8 + h * .45, .3 * k, .3 * k, -1); s.top = y + h + rh + .4; s.k = k; }
  for (let i = 0; i < 230; i++) { const z = lerp(-14, -190, R()), x = riv(z) + (R() < .5 ? -1 : 1) * (5.5 + R() ** 1.2 * 55), r = 1 + R() * 1.5; if (spots.some(s => Math.hypot(s[0] - x, s[2] - z) < 3.4)) continue; B.at(x, H(x, z) + r * .5, z, 0, R() * 6, 0).lathe([[r * .6, -r * .6], [r, .1 * r], [r * .15, r * 1.5]], 6, vary('#373c78', R, .2)); }
  for (let z = -14; z > -120; z -= 5) for (const s of [-1, 1]) { const x = riv(z) + s * 5.4; W.at(x, H(x, z) + .9, z).lathe([[.02, 0], [.17, .16], [.02, .34]], 4, C('#ff9a40')); } // lamps along the river path
  shikhara(B, riv(-58) + 13, H(riv(-58) + 13, -58) - .5, -58, 2.4, 10, R, { tiers: 8 }); return spots;
}
function spire(B, W, x, z, top, r, R) { // rock needle with a small shrine
  const n = 18, f = fbm(500 + Math.floor(Math.abs(x) * 7), 5, 3), rg = []; for (let y = -50; y <= top; y += 3.3) { const u = (y + 50) / (top + 50), q = r * (1.5 - .72 * u + .25 * u ** 6); for (const e of [1, .93]) rg.push(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = q * e * (.72 + .56 * f(i / n, u * 2)); return [x + Math.cos(a) * k, y + (e < 1 ? 2.7 : 0), z + Math.sin(a) * k]; })); } const cs = rg.map(() => vary('#6a558e', R, .15)); B.at().loft(rg, i => cs[i]);
  const Y = rg.at(-1)[0][1] - .1; shikhara(B, x, Y, z, r * .46, r * 2.3, R, { tiers: 7 }); for (const q of [-1, 1]) shikhara(B, x + q * r * .56, Y, z + r * .1, r * .23, r * 1.15, R, { tiers: 5 }); for (let i = 0; i < 5; i++) { const a = i * 1.25; B.at(x + Math.cos(a) * r * .72, Y + .2, z + Math.sin(a) * r * .7); lump(B, r * .26, vary('#3f3a78', R, .15), R); } W.at(x, Y + r * .1, z + r * .52).loft([[[-.09 * r, 0, 0], [.09 * r, 0, 0], [.09 * r, 0, .02], [-.09 * r, 0, .02]], [[-.09 * r, .2 * r, 0], [.09 * r, .2 * r, 0], [.09 * r, .2 * r, .02], [-.09 * r, .2 * r, .02]], [[-.01, .3 * r, 0], [.01, .3 * r, 0], [.01, .3 * r, .02], [-.01, .3 * r, .02]]], C('#ff9038'));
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
  const n = 9, top = i => { const u = i / n; if (stub) return .07 + .13 * hash(x0 * 3 + i); if (full >= 1) return .74; const cut = full + .5 * (hash(x0 * 7 + Math.floor(i * .7) * 1.7) - .5) + (u - .5) * .5 * Math.sign(hash(x0) - .5); return clamp(cut * .74, .08, .74); }, poly = []; for (let i = 0; i <= n; i++) poly.push([x0 + .13 + (w - .26) * i / n, top(i)]); const pc = vary(hx, R, .06), e = .09, bk = pc.clone().multiplyScalar(1.12); B.at(0, 0, z); for (let i = 0; i < n; i++) { const [a, p] = poly[i], [b, q] = poly[i + 1]; B.quad([a, 0, e], [b, 0, e], [b, q, e], [a, p, e], pc); B.quad([b, 0, -e], [a, 0, -e], [a, p, -e], [b, q, -e], pc); B.quad([a, p, e], [b, q, e], [b, q, -e], [a, p, -e], bk); } { const [a, p] = poly[0], [b, q] = poly[n]; B.quad([a, 0, -e], [a, 0, e], [a, p, e], [a, p, -e], pc); B.quad([b, 0, e], [b, 0, -e], [b, q, -e], [b, q, e], pc); }
  if (stub) return; const okAt = x => { const i = clamp(Math.round((x - x0 - .13) / (w - .26) * n), 0, n); return Math.min(top(i), top(Math.max(0, i - 1)), top(Math.min(n, i + 1))); };
  if (full >= 1) { B.at(cx, .77, z).box(w - .24, .13, .3, vary('#a0859c', R), .035, .006, R); B.at(cx, .09, z).box(w - .24, .16, .27, vary('#77659a', R), .03); }
  for (const f of [.2, .5, .8]) { const x = lerp(x0 + .13, x1 - .13, f), y = .42; if (okAt(x) < .66) continue; const c = vary('#a58aa2', R), d = C('#6a588c'); B.at(x, y, z + sd * .09, sd * Math.PI / 2, 0, 0).lathe([[.185, 0], [.185, .03], [.16, .035]], 12, d); B.at(x, y, z + sd * .115, sd * Math.PI / 2, 0, 0).lathe([[.15, 0], [.13, .03], [.06, .032]], 12, c, .13); B.at(x, y, z + sd * .14, sd * Math.PI / 2, 0, 0).lathe([[.05, 0], [.035, .03]], 5, c); }
}

export function buildArena() {
  const group = new THREE.Group(); group.name = 'arena'; uni.tD.value = stoneTex(); uni.tN.value = noiseTex(); const R = rng(7), mat = stone(), matFar = stone({ scale: .11, det: .8 }), matCliff = stone({ scale: .16 }), gold = stone({ scale: .5, det: .25, cool: [1, 1, 1], emissive: '#3a1a06' }); let tris = 0;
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
  const flames = new Bag(); for (const [x, y, z] of LAMPS.filter(l => Math.abs(l[0]) < 12)) { near.at(x, .5, z).box(.34, 1, .38, vary('#8f7898', R), .04); near.at(x, 1.03, z).box(.46, .08, .48, vary('#a0859c', R), .03); G.at(x, 1.07, z).lathe([[.09, 0], [.17, .05], [.18, .09], [.14, .1]], 10, C('#d08a30')); flames.at(x, 1.16, z).lathe([[.035, 0], [.062, .06], [.045, .14], [.006, .28]], 7, C('#ffb45a')); }
  // --- bell posts: T brackets behind the back parapet
  const POST = [-8.4, -3.6, 5.8, 10.6], bells = [];
  for (const x of POST) { near.at(x, -.25, -3.2).box(.7, .5, .6, vary('#80709c', R), .05, .01, R); pillar(near, x, 0, -3.2, 3.9, .15, R, '#94789c'); near.at(x, 4.02, -3.2).box(2.0, .2, .28, vary('#a0859c', R), .04); for (const s of [-1, 1]) { near.at(x + s * .42, 3.72, -3.2, 0, 0, s * .75).box(.7, .13, .16, vary('#8f7898', R), .03); near.at(x + s * 1.03, 4.06, -3.2, Math.PI / 2, 0, 0).lathe([[.08, -.15], [.17, -.13], [.17, .13], [.08, .15]], 10, vary('#a0859c', R)); } G.at(x, 4.12, -3.2).lathe([[.07, 0], [.14, .08], [.05, .2], [.01, .4]], 8, C('#e0a040')); for (const s of [-1, 1]) bells.push({ x: x + s * .74, y: 3.92, z: -3.2, r: .25 + .05 * hash(x + s), L: .34 }); }
  const bellGeo = (r) => { const b = new Bag(), c = C('#d9912e'), d = C('#b8711f'); b.at().lathe([[r, -r * 2.05], [r * 1.12, -r * 1.98], [r * .92, -r * 1.7], [r * .74, -r * 1.1], [r * .66, -r * .5], [r * .5, -r * .16], [r * .18, 0], [r * .12, r * .12]], 16, q => q === 1 ? d : c); b.at(0, -r * 2.05, 0).lathe([[.01, -r * .42], [r * .16, -r * .3], [r * .16, -r * .1], [.01, 0]], 8, d); return b; };
  const link = (b, x, y, z, rx, ry, rz, s, c) => { b.at(x, y, z, rx, ry, rz, s); const n = 6, p = (t, r, q) => [Math.cos(t) * r * .7, Math.sin(t) * r * 1.15, q], i0 = .7, o0 = 1.15, h = .22; for (let i = 0; i < n; i++) { const a = i / n * 6.283, e = (i + 1) / n * 6.283; b.quad(p(a, i0, h), p(a, o0, h), p(e, o0, h), p(e, i0, h), c); b.quad(p(a, i0, -h), p(e, i0, -h), p(e, o0, -h), p(a, o0, -h), c); b.quad(p(a, o0, h), p(a, o0, -h), p(e, o0, -h), p(e, o0, h), c); } };
  const iron = C('#6b5470'), brass = stone({ scale: 1.3, det: .35, cool: [1, 1, 1], emissive: '#2c1204', shade: '#c79ac0' });
  for (const s of [-1, 1]) for (const z of [-1.7, 0, 1.7]) bells.push({ x: s * 15.1, y: 4.5 - .28 * (z / 4.4) ** 2, z, r: z ? .2 : .3, L: z ? .3 : .22 });
  const swing = bells.map((o, i) => { const b = bellGeo(o.r); for (let k = 0; k * .075 < o.L; k++) link(b, 0, o.L - k * .075, 0, 0, k % 2 ? 1.57 : 0, 0, .045, iron); const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); add(b, brass, 3, true, g).position.y = -o.L; group.add(g); return { g, w: 1.5 + .35 * hash(i), ph: i * 1.9, a: .07 + .05 * hash(i + 9) }; });
  // chain swags with small bells
  const swags = [[-2.55, 4.8, 1.0, 9], [-7.4, -4.7, .55, 3], [6.9, 9.5, .5, 3]].map(([xa, xb, sag, n], q) => { const g = new THREE.Group(), b = new Bag(), br = new Bag(), f = x => -sag * (1 - ((x - (xa + xb) / 2) / ((xb - xa) / 2)) ** 2), m = Math.round((xb - xa) / .1); for (let i = 0; i <= m; i++) { const x = lerp(xa, xb, i / m), sl = Math.atan((f(x + .05) - f(x - .05)) / .1); link(b, x, f(x), 0, i % 2 ? 1.57 : 0, 0, 1.57 + sl, .062, iron); } for (let i = 1; i <= n; i++) { const x = lerp(xa, xb, i / (n + 1)), s = bellGeo(.085 + .025 * hash(i)); for (let k = 0; k < s.p.length; k += 3) br.p.push(s.p[k] + x, s.p[k + 1] + f(x) - .09, s.p[k + 2]); br.c.push(...s.c); } add(b, brass, 0, false, g); add(br, brass, 2, false, g); g.position.set(0, 3.96, -3.2); group.add(g); return { g, w: 1.1 + q * .2, ph: q * 2, a: .05 }; });
  // --- temples, cliffs, valley, needles
  temple(-1, arch, G, F, R, false); temple(1, arch, G, F, R, true); cliff(rock, -1, R); cliff(rock, 1, R); const spots = valley(land, W, R); spire(land, W, -9.5, -58, -1.5, 3.2, R); spire(land, W, 12.5, -84, 2.5, 4.2, R); spire(land, W, -25, -100, 5, 5, R); spire(land, W, 34, -70, -3, 4, R);
  add(deck, mat, 0, false); add(near, mat, 3.2, true); add(body, mat, 0, true); add(arch, mat, 0, true); add(rock, matCliff, 0, false); add(land, matFar, 0, false); add(G, gold, 0, false);
  const flameM = glow('#ffffff', 2.6, { vertexColors: true }), lampM = glow('#ffffff', 1.9, { vertexColors: true, side: THREE.DoubleSide }), winM = glow('#ffffff', 1.35, { vertexColors: true, side: THREE.DoubleSide }); add(flames, flameM, 0, false); add(F, lampM, 0, false); add(W, winM, 0, false);
  const river = new Bag(); river.at(); for (let z = 48; z > -200; z -= 5) { const a = riv(z), b = riv(z - 5); river.quad([a - 4.6, -46.3, z], [a + 4.6, -46.3, z], [b + 4.6, -46.3, z - 5], [b - 4.6, -46.3, z - 5], C('#fff')); }
  add(river, SM({ uniforms: uni, vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vW; uniform sampler2D tN; uniform float uT,uDark; ${FOG} void main(){ float n=textureLod(tN,vW.xz*vec2(.03,.15)+vec2(0.,uT*.02),0.).r*.6+textureLod(tN,vW.xz*vec2(.07,.31)-vec2(0.,uT*.03),0.).g*.4; vec3 c=vec3(.07,.05,.24); c=mix(c,vec3(.14,.05,.24),smoothstep(.52,.55,n)); c=mix(c,vec3(.70,.10,.13),smoothstep(.0,.03,n-.60-.16*pow(abs(vW.x-6.*sin(vW.z*.045)-4.*sin(vW.z*.019+1.)-.8)/3.2,2.))); gl_FragColor=vec4(mix(c,haze(c,vW),.7)*(1.-.86*uDark),1.); }` }), 0, false);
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
    return fxMesh(g, SM({ uniforms: { ...uni, uB: { value: 0 } }, vertexShader: 'attribute vec4 ia,ib; uniform float uB; varying vec2 vU; varying float vK,vS; void main(){ float k=clamp((uB-ib.x*.6)/.62,0.,1.); vK=k; vS=ib.w; vU=position.xy; float e=1.-pow(1.-k,2.5); vec3 p=ia.xyz+vec3(ib.y,ib.z,0.)*e; vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*ia.w*(.25+1.1*e); gl_Position=projectionMatrix*v; }',
      fragmentShader: `varying vec2 vU; varying float vK,vS; uniform sampler2D tN; uniform float uDark; void main(){ if(vK<=0.||vK>=1.) discard; vec3 b=vec3(0.,0.,-1.); vec2 n=vec2(0.);
        for(int i=0;i<8;i++){ float f=float(i), an=f*.898+vS*20., q=i==0?0.:.50+.14*sin(f*5.+vS*40.), r=(i==0?.52:.30+.10*sin(f*3.7+vS*17.))*(1.-.75*smoothstep(.35,1.,vK+.15*sin(f*2.3+vS*9.))); vec2 d=vU-vec2(cos(an),sin(an))*q; float z=r*r-dot(d,d); if(z>0.){ z=sqrt(z)+.1*sin(f*4.+vS*11.); if(z>b.z){ b.z=z; n=d/r; } } }
        if(b.z<=-1.) discard; float l=n.y*.62-n.x*.36+.62*sqrt(max(0.,1.-dot(n,n)))+vU.y*.28+(textureLod(tN,vU*.3+vS*5.,0.).r-.5)*.25; vec3 c=mix(vec3(.12,.09,.28),vec3(.21,.155,.40),smoothstep(.12,.16,l)); c=mix(c,vec3(.40,.31,.55),smoothstep(.62,.66,l)); gl_FragColor=vec4(c*(1.-.86*uDark),1.); }` }), 0); })();
  // --- sky, cloud sea, mist
  const sky = fxMesh(new THREE.SphereGeometry(1, 48, 24), skyMat(), 6), tC = cumulusTex();
  [[215, -30, 12, 4, .1, .0006, .34, 7], [155, -40, -3, 5, .45, .0011, .2, 8], [104, -52, -18, 4, .8, .0018, .08, 9]].forEach(([r, y0, y1, rep, off, sp, k, o]) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, 64, 1, true); g.translate(0, (y0 + y1) / 2, -20); fxMesh(g, cloudMat(tC, { rep, off, sp, k }), o); });
  fxMesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mistMat(), 10).position.set(0, -27, -60);
  // --- numbers over the houses
  const nums = (() => { const g = quadGeo(), a = [], b = []; spots.forEach((s, i) => { a.push(s[0], s.top + 1.2, s[2], .62 * s.k); b.push(Math.floor(s[3] * 97) % 23, clamp((-s[2] - 20) / 170) * .7 + .3 * hash(i), hash(i + 40)); }); inst(g, 'ia', a, 4); inst(g, 'ib', b, 3); g.instanceCount = spots.length;
    return fxMesh(g, SM({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uni, tA: { value: numberTex() }, uI: { value: 0 } }, vertexShader: 'attribute vec4 ia; attribute vec3 ib; uniform float uI,uT; varying vec2 vU; varying float vI,vP; void main(){ float k=clamp((uI*1.25-ib.y)/.18,0.,1.); vI=step(.5,k); vP=sin(k*3.14159); float c=vI>.5?23.:ib.x; vU=(vec2(mod(c,4.),floor(c/4.))*vec2(256.,170.)+vec2(position.x*.5+.5,.5-position.y*.5)*vec2(256.,170.))/1024.; vec4 v=viewMatrix*vec4(ia.xyz+vec3(0.,.12*sin(uT*1.3+ib.z*30.),0.),1.); float s=max(ia.w,-v.z*.0062)*(1.+vI*.35+vP*.7); v.xy+=position.xy*vec2(1.5,1.)*s; gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying vec2 vU; varying float vI,vP; uniform sampler2D tA; void main(){ float a=texture2D(tA,vU).r; vec3 c=mix(vec3(.45,1.15,1.5),vec3(1.75,1.15,.42),vI); gl_FragColor=vec4(c*(1.+vP*1.5)*a,a); }' }), 12); })();
  // --- drifting ash, wrapped around the camera
  const ash = (() => { const N = 420, g = quadGeo([-1, -.6, 0, .7, -1, 0, 1, .5, 0, -.4, 1, 0]), q = rng(88); inst(g, 'ia', Array.from({ length: N * 4 }, q), 4); g.instanceCount = N;
    return fxMesh(g, SM({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...uni, uAsh: { value: 1 } }, vertexShader: 'attribute vec4 ia; uniform float uT,uAsh; varying float vE,vA; void main(){ vec3 b=vec3(15.,11.,15.); vec3 f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); vec3 c=cameraPosition+f*6.5; vec3 w=ia.xyz*b+vec3(-.55,-.32,.12)*uT*(.6+ia.w)+vec3(sin(uT*.9+ia.w*40.),sin(uT*.7+ia.x*30.),cos(uT*.8+ia.y*30.))*.18; vec3 p=mod(w-c,b)+c-b*.5; float r=fract(ia.w*17.), sz=mix(.006,.017,r*r*r); float an=uT*(1.+2.*r)+ia.x*20.; vec2 q=vec2(position.x*cos(an)-position.y*sin(an),(position.x*sin(an)+position.y*cos(an))*(.35+.65*abs(sin(uT*1.7+ia.y*20.)))); vec4 v=viewMatrix*vec4(p,1.); v.xy+=q*sz; vE=step(.78,fract(ia.w*71.)); vA=smoothstep(1.4,2.6,-v.z)*step(ia.z,uAsh); gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying float vE,vA; uniform float uDark; void main(){ gl_FragColor=vec4(mix(vec3(.42,.36,.55)*(1.-.6*uDark),vec3(2.4,.75,.25),vE),vA*.9); }' }), 30); })();
  // --- temple flag
  { const g = new THREE.BufferGeometry(), p = [], y = q => (1 - q) * .55; for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8; p.push(a * 2.4, y(a), 0, a * 2.4, -y(a), 0, b * 2.4, -y(b), 0, a * 2.4, y(a), 0, b * 2.4, -y(b), 0, b * 2.4, y(b), 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const m = fxMesh(g, SM({ side: THREE.DoubleSide, uniforms: uni, vertexShader: 'uniform float uT; varying float vS; void main(){ vec3 p=position; float a=p.x*2.4-uT*5.; p.z+=sin(a)*.22*p.x*.5; p.y+=cos(a*.8)*.06*p.x-.05*p.x*p.x; vS=cos(a); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying float vS; uniform float uDark; void main(){ gl_FragColor=vec4(mix(vec3(.55,.09,.05),vec3(1.,.27,.08),smoothstep(-.1,.0,vS))*(1.-.86*uDark),1.); }' }), 0); m.position.set(-35.8, 15.9, 0); m.rotation.y = 1.9; }

  let S = { broken: 0, stones: 0 }; const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = V(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  // s: broken, stones, dark 0..1, village 'numbers'|'infinity'. Optional: villageK 0..1 (numbers flip to infinity as a wave away from the bridge),
  // bellKick 0..1 (bells swing hard), ash 0..1 (amount), moon [azimuth deg, elevation deg, angular radius deg].
  function update(t = 0, s = {}) {
    S = { broken: 0, stones: 0, dark: 0, village: 'numbers', ...s }; const b = clamp(S.broken), T = b * 2.5; uni.uT.value = t; uni.uDark.value = clamp(S.dark); uni.uFl.value = .94 + .04 * Math.sin(t * 11) + .03 * Math.sin(t * 17.3 + 1);
    const dk = 1 - .45 * uni.uDark.value; flameM.color.setScalar(2.6 * dk * (.95 + .05 * Math.sin(t * 23))); lampM.color.setScalar(1.9 * dk); winM.color.setScalar(1.35 * dk); sky.material.uniforms.uM.value.fromArray(S.moon || MOON); nums.material.uniforms.uI.value = S.villageK ?? (S.village === 'infinity' ? 1 : 0); ash.material.uniforms.uAsh.value = S.ash ?? 1; puffs.material.uniforms.uB.value = b; puffs.visible = b > 0 && b < 1;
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
