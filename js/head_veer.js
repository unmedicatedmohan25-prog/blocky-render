// Veer's head (young hero) and the same man at 60 (the twist). One analytic skull surface; everything on the face is built ON that surface.
// Internal units are millimetres in HEAD SPACE (origin = head bone, +Z = face forward, +X = his left); vertices are stored in metres.
// setExpr({ brow: -1 angry .. 1 raised/sad, eye: 0..1.3, mouth: 'closed'|'grit'|'open'|'smile' (or weights {grit:.5,open:.5}), gaze:[x,y] (+x = his left, +y = up), glow:0..1, tears:0..1 })
import { THREE, clamp, lerp, smooth, rng, toon, outline } from './core.js';
const MM = .001, PI = Math.PI, col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mul = (c, k) => c.map((v, i) => v * (k[i] ?? k)), mixc = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const G = (x, s) => Math.exp(-(x * x) / (s * s)), sp = (t, p) => Math.pow(Math.max(0, Math.sin(PI * clamp(t))), p);
// smooth curve through [y, value] knots
function curve(k) {
  const m = k.map((p, i) => { const a = k[Math.max(0, i - 1)], b = k[Math.min(k.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return y => { if (y <= k[0][0]) return k[0][1]; if (y >= k.at(-1)[0]) return k.at(-1)[1]; let i = 0; while (y > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = (y - k[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}

// ---------- the skull ----------
function makeSkull(old) {
  const W = curve(old ? [[-4, 30], [10, 40.5], [18, 48.5], [30, 57.5], [45, 64], [60, 65], [80, 72], [100, 76], [120, 77], [150, 79]] : [[-4, 31], [10, 42.5], [18, 51], [30, 61.5], [45, 69], [60, 72], [80, 74], [100, 76], [120, 77.5], [150, 79]]);
  const F = curve([[10, 87], [17, 87], [25, 83.5], [33, 86], [42, 88], [55, 87], [70, 88], [90, 89], [105, 90], [130, 94], [142, 94], [150, 92]]);
  const Bk = curve([[-4, 56], [10, 32], [18, 16], [30, -6], [42, -28], [55, -56], [75, -79], [100, -90], [130, -96], [150, -95]]);
  const Cz = curve([[-4, 70], [10, 54], [18, 40], [30, 18], [45, -2], [60, -9], [100, -9], [150, -10]]);
  const Ex = curve([[10, 2.1], [45, 2.15], [80, 2.45], [105, 2.6], [125, 2.55], [150, 2.25]]);
  const noseH = curve([[54, 0], [59, 2], [63, 12.5], [67, 18.5], [71, 20], [76, 18.8], [86, 15], [98, 9.8], [112, 4.8], [126, 0]]), noseW = curve([[54, 8.6], [62, 9], [70, 8], [80, 6.2], [100, 5], [126, 5]]);
  const prof = y => {
    if (y > 150) { const q = clamp((y - 150) / 76), k = Math.pow(Math.max(0, 1 - Math.pow(q, 2.3)), 1 / 2.3); return { w: 79 * k + 1e-3, c: -10, f: 102 * k + 1e-3, b: 85 * k + 1e-3, n: lerp(2.25, 2, q) }; }
    const q = y < 10 ? Math.sqrt(Math.max(0, 1 - ((10 - y) / 14) ** 2)) : 1, z = Cz(y), r = Math.sqrt(q); return { w: W(y) * q + 1e-3, c: z, f: (F(y) - z) * r + 1e-3, b: (z - Bk(y)) * r + 1e-3, n: Ex(y) };
  };
  const bump = (x, y, k = 1) => { const a = Math.abs(x);
    let z = noseH(y) * Math.exp(-Math.pow(a / noseW(y), 2)) + k * (2.6 * G(y - 134, 8) * G(a - 28, 24) - 4 * G(a - 36, 21) * G(y - 104, 17) + 2.4 * G(a - 47, 15) * G(y - 75, 11) + 1.6 * G(a, 14) * G(y - 41, 4) + 1.8 * G(a, 12) * G(y - 31, 4));
    if (old) z -= k * (5.5 * G(a - 49, 13) * G(y - 48, 16) + 2.2 * G(a - 34, 15) * G(y - 80, 6) + 3 * G(a - 62, 12) * G(y - 140, 16)); return z; };
  const at = (th, y, kb = 1) => { const p = prof(y), s = Math.sin(th), c = Math.cos(th), d = c >= 0 ? p.f : p.b, n = c >= 0 ? p.n : 2.1, r = Math.pow(Math.pow(Math.abs(s) / p.w, n) + Math.pow(Math.abs(c) / d, n), -1 / n), x = r * s; return [x, y, p.c + r * c + (c > 0 ? kb * bump(x, y) * smooth(0, .35, c) : 0)]; };
  const theta = (x, y) => { const p = prof(y), a = Math.min(Math.abs(x), p.w * .985), z = p.f * Math.pow(1 - Math.pow(a / p.w, p.n), 1 / p.n); return Math.sign(x) * Math.atan2(a, z); };
  const geoN = (th, y, kb) => { const e = .004, h = .6, a = at(th + e, y, kb), b = at(th - e, y, kb), c = at(th, Math.min(225.5, y + h), kb), d = at(th, Math.max(-3.9, y - h), kb); return nrm(cross(add(a, b, -1), add(c, d, -1))); };
  // shading normal: a calm egg on the face (clean anime shadow shapes), true form on the jaw underside and skull
  const nor = (th, y) => { const p = at(th, y), g = geoN(th, y, .4), c = Math.cos(th), k = lerp(.35, .82, smooth(-.1, .5, c)) * smooth(-2, 11, y) * smooth(-40, 5, p[2] + (y - 40) * 2); const e = nrm([p[0] / 6800, (y - 108) / 15600 * lerp(1, .45, smooth(0, .5, c)), (p[2] + 8) / 9200]); const u = smooth(0, -3.5, y); return nrm([lerp(lerp(g[0], e[0], k), 0, u), lerp(lerp(g[1], e[1], k), -1, u), lerp(lerp(g[2], e[2], k), .3, u)]); };
  const inside = (x, y, z) => { if (y <= -4 || y >= 226) return false; const p = prof(y), dz = z - p.c, d = dz >= 0 ? p.f : p.b; return Math.pow(Math.abs(x) / p.w, 2.2) + Math.pow(Math.abs(dz) / d, 2.2) < 1; };
  const O = [0, 118, -8], radius = d => { let a = 10, b = 200; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; inside(O[0] + d[0] * m, O[1] + d[1] * m, O[2] + d[2] * m) ? a = m : b = m; } return a; };
  return { at, theta, nor, geoN, radius, O, inside, front: (x, y) => at(theta(x, y), y), frontN: (x, y) => nor(theta(x, y), y), prof };
}
const jawW = (y, z) => smooth(54, 18, y) * smooth(-35, 15, z);

// ---------- mesh buffer: fronts are wound toward +Z when asked, so nothing depends on point order ----------
class Buf {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  v(p, n, c = [1, 1, 1], u = [0, 0]) { this.p.push(p[0] * MM, p[1] * MM, p[2] * MM); this.n.push(...n); this.c.push(...c); this.u.push(...u); return this.p.length / 3 - 1; }
  t(a, b, c) { const p = this.p, A = (p[b * 3] - p[a * 3]) * (p[c * 3 + 1] - p[a * 3 + 1]) - (p[c * 3] - p[a * 3]) * (p[b * 3 + 1] - p[a * 3 + 1]); A >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  tn(a, b, c) { // wind along the stored normals
    const p = this.p, P = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], N = i => [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]], g = cross(add(P(b), P(a), -1), add(P(c), P(a), -1)), m = add(add(N(a), N(b)), N(c)); g[0] * m[0] + g[1] * m[1] + g[2] * m[2] >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  q(a, b, c, d, f = 't') { this[f](a, b, c); this[f](a, c, d); }
  rows(R, closed = false, f = 't') { for (let j = 0; j + 1 < R.length; j++) for (let i = 0, m = R[j].length; i < (closed ? m : m - 1); i++) this.q(R[j][i], R[j][(i + 1) % m], R[j + 1][(i + 1) % m], R[j + 1][i], f); }
  geo(g = new THREE.BufferGeometry()) { g.dispose(); const A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('uv', this.u, 2); g.setIndex(this.i); return g; }
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------- painted skin detail, worked out per pixel in head space (mm) so it stays sharp in close-ups ----------
const DETAIL = `varying vec3 vH; uniform vec3 uPaint,uDeep,uBlush;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float el(vec2 p,vec2 c,vec2 r,float a){ p-=c; float s=sin(a),k=cos(a); p=vec2(k*p.x+s*p.y,-s*p.x+k*p.y)/r; return (length(p)-1.)*min(r.x,r.y); }
float cel(float d,float w){ w=max(w,fwidth(d)); return 1.-smoothstep(-w,w,d); }
float hatch(vec2 p,float ang,float gap,float thick){ float v=p.x*cos(ang)+p.y*sin(ang)+(ns(p*.25)-.5)*1.2, w=fwidth(v); float q=abs(fract(v/gap)-.5)*gap; return (1.-smoothstep(thick,thick+max(w,.12),q))*clamp(1.6-w*1.4,0.,1.); }
vec3 faceDetail(vec3 c){ vec3 p=vH; float f=smoothstep(8.,34.,p.z)*smoothstep(-3.,3.,p.y); vec2 q=vec2(abs(p.x),p.y); float br=(ns(p.xy*.35)-.5)*2.2; vec3 b=c;
  #ifdef OLD
  c=mix(c,b*vec3(.70,.64,.74),f*.75*cel(el(q,vec2(53.,50.),vec2(11.,27.),-.42)+br,1.1));       // sunken cheeks
  c=mix(c,b*vec3(.60,.50,.62),f*.60*cel(el(q,vec2(36.,82.),vec2(21.,7.5),.05)+br*.5,.9));      // bags under the eyes
  c=mix(c,b*vec3(.72,.66,.78),f*.65*cel(el(q,vec2(15.,117.),vec2(8.,13.),.35)+br*.5,.9));      // deep inner sockets
  c=mix(c,b*vec3(.74,.68,.80),f*.60*cel(el(q,vec2(66.,132.),vec2(9.,17.),.2)+br,1.2));         // hollow temples
  c=mix(c,uDeep,f*.40*hatch(p.xy*vec2(sign(p.x),1.),.75,3.1,.22)*cel(el(q,vec2(51.,52.),vec2(12.,24.),-.42),3.));
  c=mix(c,uDeep,f*.34*hatch(p.xy*vec2(sign(p.x),1.),1.35,2.6,.18)*cel(el(q,vec2(37.,80.),vec2(17.,5.),.05),2.));
  c=mix(c,uDeep,f*.42*hatch(vec2(p.x*.12,p.y+3.*sin(p.x*.06)),1.5708,5.2,.16)*cel(el(q,vec2(0.,152.),vec2(44.,13.),0.),4.)); // fine forehead lines
  float ag=smoothstep(.73,.78,ns(p.xy*.16+7.))*smoothstep(26.,50.,q.x+abs(p.y-120.)*.35); c=mix(c,b*vec3(.76,.68,.70),f*.55*ag);
  c=mix(c,b*1.22,f*.55*cel(el(q,vec2(45.,71.),vec2(11.,3.),-.28)+br*.4,.8));                    // light on the cheekbones
  c=mix(c,b*1.25,f*.55*cel(el(p.xy,vec2(1.2,84.),vec2(1.5,13.),0.),.6));
  c*=1.+(ns(p.xy*1.1)-.5)*.11*f;
  #else
  vec3 sh=mix(c,uPaint,.62);
  c=mix(c,sh,f*.62*cel(el(q,vec2(13.5,117.),vec2(6.5,11.),.42)+br*.4,.7));                      // socket beside the nose bridge
  c=mix(c,sh,f*.42*cel(el(q,vec2(38.,125.5),vec2(23.,3.2),-.05)+br*.3,.7));                     // under the brow
  c=mix(c,sh,f*.60*cel(el(q,vec2(60.5,47.),vec2(9.,27.),-.40)+br,.9));                          // cheek plane: a strong jaw
  c=mix(c,sh,f*.45*cel(el(q,vec2(69.,128.),vec2(7.,19.),.18)+br,1.));                           // temple
  c=mix(c,sh,f*.50*cel(el(p.xy,vec2(0.,22.5),vec2(9.,2.2),0.)+br*.3,.6));                       // crease above the chin
  c=mix(c,sh,f*.34*cel(el(p.xy,vec2(0.,50.),vec2(1.7,4.6),0.),.6));                             // philtrum
  c=mix(c,uDeep,f*.30*hatch(p.xy*vec2(sign(p.x),1.),.70,3.0,.17)*cel(el(q,vec2(60.,48.),vec2(8.,20.),-.40),2.5));
  c=mix(c,uBlush,f*.62*hatch(p.xy,.42,3.6,.30)*cel(el(q,vec2(46.,73.5),vec2(10.5,4.2),.1),1.4)); // drawn blush strokes
  vec3 hi=min(b*vec3(1.10,1.13,1.17),vec3(1.06));
  c=mix(c,hi,f*.9*cel(el(p.xy,vec2(1.6,71.5),vec2(1.9,2.8),.2),.45));                           // nose tip
  c=mix(c,hi,f*.7*cel(el(p.xy,vec2(1.3,92.),vec2(1.1,11.),0.),.45));                            // nose bridge
  c=mix(c,hi,f*.6*cel(el(q,vec2(49.,80.),vec2(8.5,1.3),-.22)+br*.2,.5));                        // cheekbone
  c=mix(c,hi,f*.5*cel(el(p.xy,vec2(1.5,14.),vec2(5.,2.4),0.),.6));                              // chin
  float g=smoothstep(.60,.66,ns(p.xy*.11+vec2(3.,9.))*.7+ns(p.xy*.5)*.3)*cel(el(p.xy,vec2(50.,56.),vec2(17.,17.),0.)+br*3.,5.); c=mix(c,b*vec3(.80,.72,.72),f*.5*g); // battle dust on one cheek
  { float j=f*cel(el(p.xy,vec2(0.,24.),vec2(60.,34.),0.)+br*2.+max(0.,p.y-40.)*max(0.,1.-q.x/40.)*.9,7.); c=mix(c,b*vec3(.86,.82,.84),j*.42); vec2 g2=p.xy*vec2(1.15,.75); float w=fwidth(g2.x); c=mix(c,vec3(.16,.10,.09),j*.42*step(.80,h2(floor(g2)))*(1.-smoothstep(.16,.34,abs(fract(g2.x)-.5)))*clamp(1.5-w*1.5,0.,1.)); }
  c*=1.+(ns(p.xy*1.3)-.5)*.035*f;
  #endif
  return min(c, vec3(1.02)); }`;
const paintSkin = (m, o) => { const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); Object.assign(s.uniforms, { uPaint: { value: new THREE.Color(o.paint) }, uDeep: { value: new THREE.Color(o.deep) }, uBlush: { value: new THREE.Color(o.blush) } });
  s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vH;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position * 1000.;');
  s.fragmentShader = s.fragmentShader.replace('void main() {', (o.old ? '#define OLD\n' : '') + DETAIL + '\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = faceDetail(diffuseColor.rgb);'); }; m.customProgramCacheKey = () => 'skin' + (o.old ? 'old' : 'young'); return m; };

function irisTexture(o) {
  return canvas(1024, 1024, (g, w) => {
    const c = w / 2, R = w * .5; g.save(); g.beginPath(); g.arc(c, c, R, 0, 7); g.clip();
    let l = g.createLinearGradient(0, 0, 0, w); l.addColorStop(0, o.top); l.addColorStop(.42, o.mid); l.addColorStop(.8, o.low); l.addColorStop(1, o.rimlow); g.fillStyle = l; g.fillRect(0, 0, w, w);
    const r = rng(5); g.lineCap = 'round'; for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2 + r() * .06, a0 = R * (.46 + r() * .08), a1 = R * (.68 + r() * .2); g.strokeStyle = i % 2 ? o.rayD : o.rayL; g.globalAlpha = .28 + r() * .25; g.lineWidth = 6 + r() * 9; g.beginPath(); g.moveTo(c + Math.cos(a) * a0, c + Math.sin(a) * a0); g.lineTo(c + Math.cos(a) * a1, c + Math.sin(a) * a1); g.stroke(); }
    for (let i = 0; i < 170; i++) { const a = r() * PI * 2, a0 = R * (.42 + r() * .12), a1 = a0 + R * (.12 + r() * .34), k = (r() - .5) * .07; g.strokeStyle = r() < .5 ? o.rayD : o.rayL; g.globalAlpha = .25 + r() * .4; g.lineWidth = 1.5 + r() * 3.5; g.beginPath(); g.moveTo(c + Math.cos(a) * a0, c + Math.sin(a) * a0); g.quadraticCurveTo(c + Math.cos(a + k) * (a0 + a1) / 2, c + Math.sin(a + k) * (a0 + a1) / 2, c + Math.cos(a) * a1, c + Math.sin(a) * a1); g.stroke(); }
    g.globalAlpha = .55; g.strokeStyle = o.rayL; g.lineWidth = 7; g.setLineDash([26, 15, 9, 19]); g.beginPath(); g.arc(c, c, R * .62, 0, 7); g.stroke(); g.setLineDash([]);
    g.globalAlpha = .95; g.fillStyle = o.cres; g.beginPath(); g.arc(c, c, R * .8, PI * .14, PI * .86); g.arc(c, c - R * .2, R * .8, PI * .78, PI * .22, true); g.fill();
    g.globalAlpha = 1; g.fillStyle = o.pupil; g.beginPath(); g.ellipse(c, c - R * .02, R * .36, R * .42, 0, 0, 7); g.fill(); g.strokeStyle = o.rayL; g.globalAlpha = .55; g.lineWidth = 9; g.beginPath(); g.ellipse(c, c - R * .02, R * .41, R * .47, 0, .15 * PI, .85 * PI); g.stroke();
    g.globalAlpha = 1; g.strokeStyle = o.ring; g.lineWidth = R * .17; g.beginPath(); g.arc(c, c, R * .95, 0, 7); g.stroke(); g.restore();
  });
}

const MOUTH = { closed: { hw: 15.5, u: 0, l: 0, c: -1.2, p: .5, j: 0, teeth: 0 }, smile: { hw: 18, u: 0, l: 0, c: 4, p: .5, j: 0, teeth: 0 }, grit: { hw: 23, u: 4.6, l: 5.6, c: -2.4, p: .26, j: .28, teeth: 1 }, open: { hw: 22.5, u: 8, l: 14, c: -3, p: .3, j: 1, teeth: 0 } };

function buildFace(o) {
  const S = makeSkull(o.old), root = new THREE.Group(), skin = col(o.skin), deep = col(o.deep), paint = col(o.paint), blush = col(o.blush), line = col(o.line);
  // painted skin tone, the same function for the skull and the lids / lips so no seam can show
  const tone = (x, y, z) => { const a = Math.abs(x); let c = mixc(skin, blush, z > 20 ? .42 * clamp(G(a - 45, 17) * G(y - 73, 9) + .7 * G(a, 9) * G(y - 70, 8)) : 0); if (o.old) { c = mixc(c, mul(skin, [.62, .6, .68]), z > 0 ? .55 * smooth(60, 44, y + a * .12) * (1 - G(a, 12) * G(y - 37, 7)) : 0); c = mixc(c, mul(skin, [.68, .5, .6]), z > 20 ? .6 * G(a - 36, 18) * G(y - 82, 7) : 0); } return c; };
  const skinMat = paintSkin(toon({ color: '#ffffff', vertexColors: true, shade: o.shade, rim: .5 }), o), dec = toon({ color: '#ffffff', vertexColors: true, shade: o.shade, rim: 0 });
  // ----- skull -----
  const eyeC = [35.8, 103.5], eyeR = [29.5, 31], mC = [0, 37.5], mR = [35, 20.5];
  const inHole = (x, y, z) => z > 20 && (((Math.abs(x) - eyeC[0]) / eyeR[0]) ** 2 + ((y - eyeC[1]) / eyeR[1]) ** 2 < .8 || ((x - mC[0]) / mR[0]) ** 2 + ((y - mC[1]) / mR[1]) ** 2 < .8);
  const H = new Buf(), on = [], NT = 116, NY = 76, R = [], hole = [];
  for (let j = 0; j <= NY; j++) { const u = j / NY, y = clamp(-4 + 230 * lerp(u, (1 - Math.cos(PI * u)) / 2, .55), -3.99999, 225.99), r = [];
    for (let i = 0; i <= NT; i++) { const q = i / NT * 2 - 1, th = PI * Math.sign(q) * Math.pow(Math.abs(q), 1.5), p = S.at(th, y); r.push(H.v(p, S.nor(th, y), tone(...p))); on.push(...S.geoN(th, y, 1)); hole.push(inHole(...p)); } R.push(r); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NT; i++) { const a = R[j][i], b = R[j][i + 1], c = R[j + 1][i + 1], d = R[j + 1][i]; if (hole[a] && hole[b] && hole[c] && hole[d]) continue; H.i.push(a, b, c, a, c, d); }
  const nSkull = H.p.length / 3, neck = [];
  for (let j = 0; j <= 14; j++) { const y = lerp(-36, 74, j / 14), r = []; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, k = o.neck * lerp(.95, 1, smooth(-34, -10, y)), n = [Math.sin(a), 0, Math.cos(a)]; r.push(H.v([n[0] * k, y, n[2] * k * .96 - 13], n, mixc(skin, paint, .55 * smooth(-10, -2, y)))); on.push(...n); } neck.push(r); } H.rows(neck, true, 'tn');
  for (const s of [1, -1]) { // ears: a shallow cup with a rolled rim, front edge sunk into the skull
    const ax = nrm([s * .42, 0, -.9]), up = nrm([0, 1, -.16]), out = nrm([s * .9, 0, .42]), c0 = add(add(S.at(s * 1.72, 96), ax, 9), out, -1.5), rows = [];
    const L = [[0, 0, .55], [.4, 0, .55], [.62, 1.5, .62], [.74, 6.5, .85], [.86, 8.5, 1], [.97, 7.5, 1], [1, 4.5, 1], [.93, 1, .9], [.6, -6, .8]];
    for (const [r, h, k] of L) { const row = []; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2, cu = Math.cos(a), sv = Math.sin(a), rx = 15.5 * (1 + .18 * sv), ry = sv > 0 ? 28 : 27, back = cu < -.2 ? .55 : 1, p = add(add(add(c0, ax, r * rx * cu), up, r * ry * sv), out, h * back), dir = nrm(add(add(mul(ax, cu), up, sv), out, r < .8 ? .9 : .5)); row.push(H.v(p, dir, mixc(paint, skin, (k - .55) / .45))); on.push(...nrm(add(mul(ax, cu), up, sv))); } rows.push(row); }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < 28; i++) { const a = rows[j][i], b = rows[j][(i + 1) % 28], c = rows[j + 1][(i + 1) % 28], d = rows[j + 1][i]; s > 0 ? H.i.push(a, d, c, a, c, b) : H.i.push(a, c, d, a, b, c); }
  }
  const hg = H.geo(); hg.setAttribute('onormal', new THREE.BufferAttribute(new Float32Array(on), 3)); const rest = hg.attributes.position.array.slice(), head = new THREE.Mesh(hg, skinMat); head.castShadow = true; outline(head, o.ink ?? 4.5, o.inkCol); root.add(head);
  // ----- expression parts (rebuilt by setExpr) -----
  const M = (mat, z = 0) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.renderOrder = z; root.add(m); return m; };
  const irisTex = irisTexture(o.iris), irisMat = toon({ color: '#ffffff', map: irisTex, emissive: '#ffffff', emissiveMap: irisTex, shade: '#cfc4f0', rim: 0 });
  const mSkin = M(skinMat), mDec = M(dec), mIris = M(irisMat), mHi = M(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.15, 1.2), toneMapped: false }), 3);
  const mSh = M(new THREE.MeshBasicMaterial({ color: '#1a0a26', transparent: true, opacity: .4, depthWrite: false }), 2), mTear = M(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, toneMapped: false }), 4);
  let jaw = 0, last = '';
  const P = (x, y, lift = 0, back = 0) => { const p = S.front(x, y), n = S.frontN(x, y), w = jawW(y, p[2]) * jaw; return [[p[0] + n[0] * lift, y + n[1] * lift - 11 * w, p[2] + n[2] * lift - back - 4 * w], n]; };
  const ribbon = (B, pts, wid, c, lift = .35, dome = 0) => { // pts = 2D stroke on the face, wid(t) = [left, right] half widths
    const m = pts.length, rows = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = wid(i / (m - 1)), [q, r] = Array.isArray(w) ? w : [w, w], cc = typeof c === 'function' ? c(i / (m - 1)) : c;
      return [q, (q - r) / 2, -r].map((d, k) => { const [P0, N] = P(p[0] + nx * d, p[1] + ny * d, lift + (k === 1 ? dome : 0)); return B.v(P0, N, k === 1 && dome ? mul(cc, 1.25) : cc); }); }); B.rows(rows); };
  const path = (k, n = 22) => { const X = curve(k.map((p, i) => [i, p[0]])), Y = curve(k.map((p, i) => [i, p[1]])); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n * (k.length - 1); return [X(t), Y(t)]; }); };
  const patch = (B, D, loop, c0, r0, wall) => { const m = loop.length, rows = [], K = 9; // skin between a moving opening and a fixed outer ellipse
    for (let j = 0; j <= K; j++) { const k = Math.pow(j / K, 1.25); rows.push(loop.map(q => { const x = lerp(q[0], c0[0] + r0[0] * Math.cos(q[2]), k), y = lerp(q[1], c0[1] + r0[1] * Math.sin(q[2]), k), [p, n] = P(x, y); return B.v(p, n, tone(x, y, p[2])); })); } B.rows(rows, true);
    if (wall) { const cx = loop.reduce((a, q) => a + q[0], 0) / m; D.rows([0, 1].map(j => loop.map(q => { const [p, n] = P(q[0], q[1], .05, j ? wall.d : 0); return D.v([p[0] + (j ? Math.sign(cx - q[0]) * .5 : 0), p[1] + (j ? (q[3] ? -.7 : .7) : 0), p[2]], n, q[3] ? wall.top : wall.bot); })), true); } };

  function setExpr(e = {}) {
    e = { brow: 0, eye: 1, mouth: 'closed', gaze: [0, 0], glow: 0, tears: 0, ...e }; const key = JSON.stringify(e); if (key === last) return; last = key;
    const wts = typeof e.mouth === 'string' ? { [e.mouth]: 1 } : e.mouth, m = {}; let sum = 0; for (const k in wts) sum += wts[k]; for (const f of Object.keys(MOUTH.closed)) { m[f] = 0; for (const k in wts) m[f] += (MOUTH[k] || MOUTH.closed)[f] * wts[k] / (sum || 1); }
    const sad = clamp(e.brow), ang = clamp(-e.brow), cry = clamp(e.tears * 1.4), smile = (wts.smile || 0) / (sum || 1), ey = clamp(e.eye, 0, 1.3), open = (ey > 1 ? 1 + (ey - 1) * .4 : ey) * (o.old ? .86 : 1); if (cry && !m.teeth && !m.j && !smile) { m.c = lerp(m.c, -5.5, cry); m.hw = lerp(m.hw, 14.5, cry); }
    if (m.j !== jaw) { jaw = m.j; const a = hg.attributes.position.array; for (let i = 0; i < nSkull; i++) { const w = jawW(rest[i * 3 + 1] * 1000, rest[i * 3 + 2] * 1000) * jaw * MM; a[i * 3 + 1] = rest[i * 3 + 1] - 11 * w; a[i * 3 + 2] = rest[i * 3 + 2] - 4 * w; } hg.attributes.position.needsUpdate = true; }
    const B = new Buf(), D = new Buf(), I = new Buf(), Hi = new Buf(), Sh = new Buf(), T = new Buf(), N = 40, fw = [0, .12, .99], shock = smooth(1.02, 1.3, ey);
    for (const s of [1, -1]) {
      // ----- lid curves in (|x|, y): a big, tall eye with a firm, slightly slanted top line -----
      const a = [13, 96 - ang * .8], b = [59.2, (o.old ? 99 : 104.2) - sad * 1.6 + ang * .8], X = t => lerp(a[0], b[0], t), base = t => lerp(a[1], b[1], t);
      const low = t => base(t) - (15 - smile * 4 - ang * 1.2 - cry * 1.2) * sp(Math.pow(t, 1.2), .62), top1 = t => base(t) + (22 - ang * 1.8) * sp(Math.pow(t, .84), .55) - ang * 5 * (1 - t) * sp(t, .5) - (sad * 2.6 + (o.old ? 3 : 0)) * t * sp(t, .5), shut = t => lerp(low(t), base(t), .12 + smile * .45), up = t => shut(t) + (top1(t) - shut(t)) * open;
      const loop = []; for (let i = 0; i <= N; i++) { const t = i / N; loop.push([s * X(t), Math.max(up(t), low(t) + .02), s > 0 ? PI * (1 - t) : PI * t, 1]); } for (let i = N - 1; i > 0; i--) { const t = i / N; loop.push([s * X(t), low(t), s > 0 ? -PI * (1 - t) : -PI * t, 0]); }
      patch(B, D, loop, [s * eyeC[0], eyeC[1]], eyeR, { d: 3.4, top: line, bot: mixc(paint, deep, .4) });
      const eb = (x, y, l = 0) => { const p = S.front(x, y); return [p[0], y, p[2] - 3 + l]; }; // eyeball surface
      { const g = []; for (let j = 0; j <= 16; j++) { const r = []; for (let i = 0; i <= 16; i++) { const x = s * lerp(9.3, 63.7, i / 16), y = lerp(76, 131, j / 16); r.push(D.v(eb(x, y), fw, o.sclera)); } g.push(r); } D.rows(g); }
      const ic = [s * 34.8 + clamp(e.gaze[0], -1, 1) * 8.5, 102.5 + clamp(e.gaze[1], -1, 1) * 5.5 + shock], ir = lerp(1, .74, shock) * (o.old ? .95 : 1), rx = 14 * ir, ry = 17.6 * ir;
      const disc = (Q, c, ax, ay, l, uv, n = 44, K = 7, rot = 0) => { const rows = [], cr = Math.cos(rot), sr = Math.sin(rot); for (let j = 0; j <= K; j++) { const r = []; for (let i = 0; i < n; i++) { const q = i / n * PI * 2, u = Math.cos(q) * j / K, v = Math.sin(q) * j / K; r.push(Q.v(eb(c[0] + u * ax * cr - v * ay * sr, c[1] + v * ay * cr + u * ax * sr, l), fw, undefined, uv ? [.5 + u * .5, .5 + v * .5] : [0, 0])); } rows.push(r); } Q.rows(rows, true); };
      disc(I, ic, rx, ry, .25, true); disc(Hi, [ic[0] - 5.2 * ir, ic[1] + 6 * ir], 3.8 * ir, 5.1 * ir, .75, false, 26, 2, -.25); disc(Hi, [ic[0] + 5.4 * ir, ic[1] - 7.6 * ir], 2.2 * ir, 2.8 * ir, .75, false, 18, 2); disc(Hi, [ic[0] + 6.6 * ir, ic[1] + 1.6 * ir], 1.15 * ir, 1.4 * ir, .75, false, 14, 2); if (cry > .2) disc(Hi, [ic[0] - 1.5, ic[1] - 11.5], 5 * cry, 1.7 * cry, .75, false, 18, 2);
      if (open > .05) { const rows = [0, 1].map(j => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return Sh.v(eb(s * X(t), up(t) + (j ? -(5.6 + ang) * Math.min(1, open) * sp(t, .4) : 2), .55), fw); })); Sh.rows(rows); }
      // ----- lashes, crease, lower line -----
      const g = 1 / N, tail = Array.from({ length: 6 }, (_, i) => { const k = (i + 1) / 6; return [b[0] + 6 * k, up(1) + (o.old ? -1.2 : 2.4) * k - .6 * k * k]; });
      ribbon(D, [...Array.from({ length: N + 1 }, (_, i) => [s * X(i * g), up(i * g)]), ...tail.map(q => [s * q[0], q[1]])], t => { const w = (o.old ? .7 : 1) * (t < .86 ? lerp(.8, 4.8, smooth(0, .7, t)) : 4.8 * Math.pow(1 - (t - .86) / .14, .8)); return s > 0 ? [w, .15] : [.15, w]; }, line, .55, .35);
      if (!o.old) for (const [t0, L, d] of [[.84, 6, .7], [.95, 6, .3]]) { const x = X(t0), y = up(t0) + 2; ribbon(D, [[s * (x - 1.5), y], [s * (x + L * .5), y + d * L * .55], [s * (x + L), y + d * L * 1.2]], t => 1.5 * (1 - t), line, .6); }
      ribbon(D, Array.from({ length: 21 }, (_, i) => { const t = lerp(.12, .95, i / 20); return [s * X(t), Math.max(up(t), shut(t) + (top1(t) - shut(t)) * .6) + lerp(3.4, 6.6, sp(t, 1)) + (o.old ? .4 : 0)]; }), t => .5 * sp(t, .6), deep);
      ribbon(D, Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [s * X(t), low(t) - .3]; }), t => o.old ? lerp(.3, .85, t) : lerp(.65, 1.5, t), o.old ? mixc(deep, line, .75) : line);
      // ----- brow: thick, angular, notched by an old cut (the same notch on both heads) -----
      const dy = (o.old ? -1.2 : 0) + shock * 3, bp = path([[11 - ang * 2, 130.5 - ang * 8 + sad * 8 + dy], [25.5, 134 - ang * 4 + sad * 3.4 + dy], [45.5, 137.5 + ang * .8 - sad * 4 + dy], [63.5, 128.5 + ang * 3 - sad * 8 + dy]], 34).map(q => [s * q[0], q[1]]), bw = t => (o.old ? 1 : 1.28) * lerp(4.7, 3.9, t) * smooth(-.05, .11, t) * Math.pow(1 - smooth(.42, 1, t) * .999, .85);
      const cut = s > 0 ? [18, 20] : null; if (cut) { ribbon(D, bp.slice(0, cut[0] + 1), t => bw(t * cut[0] / 34), o.brow, .5, .9); ribbon(D, bp.slice(cut[1]), t => bw((cut[1] + t * (34 - cut[1])) / 34), o.brow, .5, .9); } else ribbon(D, bp, bw, o.brow, .5, .9);
      { const q = rng(s > 0 ? 41 : 43), hc = o.old ? col('#8f8a9e') : col('#4b4570'); for (let i = 1; i < 15; i++) { const j = 1 + Math.round(i * 2.1); if (cut && j >= cut[0] - 1 && j <= cut[1] + 1) continue; const c = bp[Math.min(33, j)], w = bw(j / 34), l = 3.2 + q() * 2.4; if (w < .8) continue; ribbon(D, [[c[0] - s * l * .4, c[1] - w * .75], [c[0] + s * l * .1, c[1] - w * .05], [c[0] + s * l * .75, c[1] + w * .7]], t => .34 * sp(t, .6), hc, 1.5); } }
      if (!o.old) {
        if (open > .25) for (const [t0, L, d] of [[.30, 3.4, 1.9], [.44, 4, 1.6], [.58, 4.6, 1.3], [.71, 5.2, 1]]) { const x = X(t0), y = up(t0) + 2.2; ribbon(D, [[s * (x - .8), y], [s * (x + L * .35), y + d * L * .42], [s * (x + L * .8), y + d * L * .7]], t => 1.05 * (1 - t), line, .6); }
        for (const [t0, L] of [[.66, 2.6], [.78, 3.2], [.89, 3.4]]) { const x = X(t0), y = low(t0); ribbon(D, [[s * x, y], [s * (x + L * .45), y - L * .5], [s * (x + L), y - L * .8]], t => .62 * (1 - t), mixc(deep, line, .75), .5); }
        ribbon(D, path([[s * 20, low(.15) - 5.4], [s * 32, low(.42) - 5.2], [s * 44, low(.68) - 5]], 14), t => .42 * sp(t, .7), mixc(paint, deep, .45)); // fold under the lower lid
        ribbon(D, path([[s * 14.5, 109 + ang], [s * 10.8, 104], [s * 12, 97.5]], 10), t => .5 * sp(t, .7), mixc(deep, line, .3)); // inner corner
      }
      if (ang > .25) ribbon(D, path([[s * 5, 125], [s * 6, 130], [s * 4.6, 136]], 10), t => .75 * ang * sp(t, .7), deep);
      ribbon(D, path([[s * 2.8, 61.6], [s * 5.4, 62.4], [s * 7.4, 61.8]], 10), t => .8 * sp(t, .6), mixc(deep, line, .5)); // nostril
      ribbon(D, path([[s * 7.6, 70.5], [s * 10.6, 67], [s * 10.4, 62.6], [s * 8, 60.6]], 14), t => .55 * sp(t, .6), deep); // nose wing
      if ((m.teeth + m.j) * ang > .3 || o.old) ribbon(D, path([[s * 13, 65], [s * 21, 54], [s * (24.5 + m.j * 3), 40]], 16), t => (o.old ? .75 : .5) * sp(t, .6), deep);
      if (o.old) {
        ribbon(D, path([[s * 18, 86], [s * 32, 77.5], [s * 48, 80], [s * 57, 87]], 18), t => .8 * sp(t, .6), deep); ribbon(D, path([[s * 23, 78.5], [s * 35, 72.5], [s * 47, 75]], 14), t => .55 * sp(t, .6), deep);
        for (const [y0, y1] of [[106, 112], [101, 101], [96, 91]]) ribbon(D, path([[s * 62, y0], [s * 66.5, (y0 + y1) / 2], [s * 70, y1]], 8), t => .6 * sp(t, .6), deep);
        ribbon(D, path([[s * 51, 68], [s * 47, 56], [s * 40, 46]], 14), t => 1.1 * sp(t, .6), paint); ribbon(D, path([[s * 22, 32], [s * 23, 25], [s * 20, 19]], 10), t => .55 * sp(t, .6), deep);
        ribbon(D, path([[s * 4.2, 121], [s * 5, 128], [s * 3.6, 136]], 10), t => .7 * sp(t, .6), deep);
      }
      // ----- tears: a pool on the lower lid, then beads running down the cheek -----
      if (e.tears > .02) { const k = e.tears, tc = [.6, .76, .95], hi = [1.05, 1.15, 1.25];
        ribbon(T, Array.from({ length: 21 }, (_, i) => { const t = lerp(.1, .92, i / 20); return [s * X(t), low(t) + .7]; }), t => 1.6 * Math.min(1, k * 2) * sp(t, .5), hi, .5, .7);
        for (const [x0, x1, y1, w, d] of [[33, 41, 24, 3.3, 0], [50, 56, 46, 2.3, .25], [21, 24, 58, 1.8, .45]]) { const q = clamp((k - d) / (1 - d)); if (q <= 0) continue; const yt = low((x0 - a[0]) / (b[0] - a[0])), ye = lerp(yt, y1, q); const rb = Math.min(w * .62, (yt - ye) * .45), n = 34, ys = Array.from({ length: n + 1 }, (_, i) => lerp(yt, ye, 1 - Math.pow(1 - i / n, 1.9))); ribbon(T, ys.map(y => { const v = (yt - y) / (yt - y1); return [s * (lerp(x0, x1, v) + Math.sin(v * 5) * .8), y]; }), t => { const d = ys[Math.round(t * n)] - ye; return d < rb ? Math.sqrt(Math.max(0, rb * rb - (d - rb) ** 2)) : lerp(rb, w * .3, smooth(rb, rb * 7, d)); }, t => mixc(tc, hi, t > .6 ? .9 : .15), .45, .9); }
      }
    }
    // ----- mouth -----
    const y0 = 37, mx = t => lerp(-m.hw, m.hw, t), mid = t => { const q = 2 * t - 1; return y0 + m.c * q * q - .35 * m.c + (m.u + m.l < 1 ? (.5 + cry * .35) * Math.cos(q * PI * 2) * (1 - q * q) : 0); }, mu = t => mid(t) + (m.u - .06 * m.u * G(t - .5, .09)) * sp(t, m.p), ml = t => mid(t) - m.l * sp(t, m.p + .08), gap = m.u + m.l > .6;
    { const L = []; for (let i = 0; i <= N; i++) { const t = i / N; L.push([mx(t), mu(t) + .01, PI * (1 - t), 1]); } for (let i = N - 1; i > 0; i--) { const t = i / N; L.push([mx(t), ml(t), -PI * (1 - t), 0]); }
      patch(B, D, L, mC, mR, gap ? { d: 2.6, top: mixc(deep, line, .5), bot: deep } : null);
      if (gap) {
        const cy = (mu(.5) + ml(.5)) / 2, rows = [[1.04, 2.4], [.9, 13], [.6, 20], [0, 22]].map(([k, d]) => L.map(q => { const [p] = P(q[0] * k, lerp(cy, q[1], k), 0, d); return D.v(p, fw, d < 5 ? col('#5a1420') : col('#33070f')); })); D.rows(rows, true);
        const strip = (f0, f1, d, c) => D.rows([f0, f1].map(f => Array.from({ length: N + 1 }, (_, i) => { const t = lerp(.03, .97, i / N), [p] = P(mx(t), f(t), 0, d); return D.v(p, fw, c); }))), th = col(o.old ? '#d8cfc4' : '#fbf6f2');
        if (m.teeth > .5) { const c = t => lerp(mu(t), ml(t), .5); strip(t => mu(t) + 1.5, t => c(t) + .28, 2.2, th); strip(t => c(t) - .28, t => ml(t) - 1.5, 2.6, mul(th, .93)); for (let i = 1; i < 10; i++) { const t = lerp(.06, .94, i / 10), w = .22 / (2 * m.hw); D.rows([t - w, t + w].map(q => [0, 1, 2, 3].map(j => { const [p] = P(mx(q), lerp(mu(t) + .5, ml(t) - .5, j / 3), 0, 2); return D.v(p, fw, col('#a08c94')); }))); } }
        else { strip(t => mu(t) + 1.5, t => Math.min(mu(t) + 1, y0 + m.u * .36 - 2.5 * (1 - sp(t, .5))), 2.4, th); if (m.l > 6) strip(t => ml(t) - 1.5, t => ml(t) + 2.2 * sp(t, .4), 3.4, mul(th, .9)); const ty = ml(.5) + 3.2, tr = []; for (let j = 0; j <= 4; j++) tr.push(Array.from({ length: 28 }, (_, i) => { const q = i / 28 * PI * 2, [p] = P(Math.cos(q) * m.hw * .6 * j / 4, ty + Math.sin(q) * (m.u + m.l) * .24 * j / 4, 0, 8); return D.v(p, fw, col('#c4525c')); })); D.rows(tr, true); }
      }
      const top = Array.from({ length: N + 1 }, (_, i) => [mx(i / N), mu(i / N)]); ribbon(D, top, t => (gap ? 1.05 : .8) * lerp(.45, 1, sp(t, .5)) + (Math.abs(t - .5) > .44 ? .25 : 0), line, .35); if (gap) ribbon(D, Array.from({ length: N + 1 }, (_, i) => [mx(i / N), ml(i / N)]), t => .3 + .3 * sp(t, .6), line, .35);
      { const lip = mixc(skin, o.old ? col('#7a5a6a') : col('#b85f50'), o.old ? .55 : .62), n = 24, at2 = (f, d) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(.1, .9, i / n); return [mx(t), f(t) + d(t)]; });
        ribbon(D, at2(mu, t => 1.7 - .5 * G(t - .5, .07)), t => 1.35 * sp(t, .7), mul(lip, .9), .2); ribbon(D, at2(ml, () => -2.4), t => 2.5 * sp(t, .8), lip, .2); ribbon(D, at2(ml, () => -1.9).slice(9, 15), t => .5 * sp(t, .7), mul(lip, 1.28), .5); }
      { const q = rng(61), up = (mu(.5) - y0) * .55, mc = o.old ? col('#cfccd8') : col('#140f13'), hi = o.old ? col('#8d889c') : col('#4a3d44'), k = m.hw / 15.5;
        for (const s of [1, -1]) { const c = path([[s * 1.4, 48.6 + up], [s * 8, 47.6 + up], [s * 16 * lerp(1, k, .5), 43.6 + up * .7], [s * 24 * lerp(1, k, .6), 41.6 + up * .3 + smile * 3 - m.j * 2]], 24), w = t => (o.old ? 3.1 : 2.35) * lerp(.55, 1, smooth(0, .3, t)) * Math.pow(1 - Math.pow(t, 2.4), .8);
          ribbon(D, c, w, mc, .45, .7); for (let i = 0; i < 15; i++) { const j = 1 + Math.floor(q() * 19), a = c[j], b = c[Math.min(24, j + 4)], d = (q() - .5) * 1.7 * w(j / 24); ribbon(D, [[a[0], a[1] + d], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + d * .8], [b[0], b[1] + d * .6]], t => .22 * sp(t, .6), hi, 1.25); } } }
      const yl = ml(.5) - 6; ribbon(D, path([[-6.5, yl + .8], [0, yl], [6.5, yl + .8]], 12), t => .75 * sp(t, .6), mixc(paint, deep, .3)); if (smile > .5) for (const s of [1, -1]) ribbon(D, path([[s * (m.hw + .8), mid(1) + 1.6], [s * (m.hw + 1.6), mid(1) + .2], [s * (m.hw + 1), mid(1) - 1.2]], 8), t => .5 * sp(t, .6), deep);
    }
    ribbon(D, path([[-3.6, 90], [-5.2, 78], [-7.4, 69], [-8.6, 62.5]], 18), t => { const w = 2.3 * Math.pow(t, 1.3) * smooth(1.02, .9, t); return [w * .55, w]; }, paint, .22);
    ribbon(D, path([[-8, 61.2], [-4, 58.6], [0, 57.6], [4, 58.6], [8, 61.2]], 20), t => { const w = 1.8 * sp(t, .7); return [w, w * .7]; }, paint, .22); // shadow under the nose
    { const c = o.old ? mixc(skin, col('#8a3038'), .5) : col('#c8201c'); ribbon(D, path([[0, 122.5], [0, 132], [0, 146]], 16), t => 2.5 * Math.pow(sp(lerp(.04, 1, t), .55), 1) * lerp(1, .55, t), c, .5, .25); ribbon(D, path([[-1.8, 119.5], [0, 118.6], [1.8, 119.5]], 8), t => 1.2 * sp(t, .5), o.old ? c : col('#e9a928'), .5, .2); }
    o.extra?.({ D, ribbon, path, P, S, skin, deep, paint, line, e });
    B.geo(mSkin.geometry); D.geo(mDec.geometry); I.geo(mIris.geometry); Hi.geo(mHi.geometry); Sh.geo(mSh.geometry); T.geo(mTear.geometry); mTear.visible = T.i.length > 0; mSh.visible = Sh.i.length > 0;
    irisMat.emissive.set(o.glow).multiplyScalar(.22 + e.glow * 1.9);
  }
  return { root, setExpr, S };
}

// ---------- hair ----------
function hairCap(S, thick, c, line, mat, ink) { // hugging shell from the hairline back, closed onto the skin at its edge
  const B = new Buf(), R = []; for (let j = 0; j <= 30; j++) { const r = []; for (let i = 0; i <= 84; i++) { const th = lerp(-PI, PI, i / 84), l = line(Math.abs(th)), y = Math.min(225.9, lerp(l, 226, Math.sin(j / 30 * PI / 2))), p = S.at(th, y), n = S.geoN(th, y, 0); r.push(B.v(add(p, n, j ? Math.min(1, .45 + j * .2) * thick : -1.5), n, c, [.5, 0])); } R.push(r); } B.rows(R, false, 'tn');
  const m = new THREE.Mesh(B.geo(), mat); m.castShadow = true; if (ink) outline(m, ink); return m;
}
const hairLine = curve([[0, 172], [.35, 170], [.65, 160], [.95, 138], [1.15, 112], [1.35, 118], [1.6, 126], [1.95, 118], [2.2, 72], [2.6, 48], [3.15, 42]]);

function lockGeo(S, B, L, idx) { // one closed, tapered, slightly ridged lock
  const dirOf = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], O = S.O, D2 = PI / 180, d0 = dirOf(L.az * D2, L.el * D2), r0 = S.radius(d0), p0 = add(O, d0, r0 - 2), on = (az, el, h) => { const d = dirOf(az * D2, el * D2); return add(O, d, S.radius(d) + h); }, p1 = on(lerp(L.az, L.a1, .45), lerp(L.el, L.e1, .5), L.lift), p2 = on(L.a1, L.e1, L.l2 ?? L.lift), p3 = L.tip;
  const K = 13, M = 8, rows = [], bz = t => { const u = 1 - t; return p0.map((_, i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]); };
  const keep = (p, c) => { const d = add(p, O, -1), l = Math.hypot(...d), u = d.map(v => v / l), r = S.radius(u) + c; return l < r ? add(O, u, r) : p; };
  const ax = nrm(cross(add(p3, p0, -1), add(p0, O, -1))), wave = (p, t) => add(p, ax, Math.sin(t * 7.2 + idx * 1.7) * L.w * .15 * smooth(.15, .6, t)), cs = []; for (let j = 0; j <= K; j++) { const t = j / K, w = L.w * lerp(L.base ?? .7, 1, smooth(0, .3, t)) * Math.pow(1 - Math.pow(t, 1.75), .95), T = Math.max(.25, w * (L.th ?? .42)); cs.push({ t, w, T, p: t < .12 ? bz(t) : keep(wave(bz(t), t), T * .62 + (L.gap ?? 3) * smooth(.1, .3, t)) }); }
  cs.forEach((c, j) => {
    const a = cs[Math.max(0, j - 1)].p, b = cs[Math.min(K, j + 1)].p, tg = nrm(add(b, a, -1)); let rad = nrm(add(c.p, O, -1)); rad = nrm(add(rad, tg, -(rad[0] * tg[0] + rad[1] * tg[1] + rad[2] * tg[2]))); const sd = cross(tg, rad), tw = (L.tw || 0) * c.t, sx = nrm(add(mul(sd, Math.cos(tw)), rad, Math.sin(tw))), up = cross(sx, tg), el = Math.asin(clamp(nrm(add(c.p, O, -1))[1], -1, 1)) / D2, row = [];
    for (let i = 0; i <= M; i++) { const q = i / M * PI * 2, u = Math.cos(q), v = Math.sin(q), h = Math.sign(v) * Math.pow(Math.abs(v), 1.25); let p = add(add(c.p, sx, u * c.w / 2), up, h * c.T / 2 * (v > 0 ? 1.2 : .8)); if (c.t > .15) p = keep(p, L.gap ? 1.2 : 2); const n0 = nrm(add(mul(sx, u * .8), up, v)), sph = nrm(add(c.p, O, -1)), n = nrm(add(mul(n0, .62), sph, .5)); row.push(B.v(p, n, [1, 1, 1], [(idx * .37 + (u + 1) * .11) % 100, L.streak ? c.t : (c.t < .62 && v > -.3 ? clamp((el + 20) / 110, 0, 1) : clamp((el + 20) / 110, 0, .3))])); }
    rows.push(row);
  });
  for (let j = 0; j < K; j++) for (let i = 0; i < M; i++) B.q(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i], 'tn');
}
const HAIR = '#1b161c', BAND = '#5b4b55';
function hairTexture() { // u wraps per lock, v = elevation on the head; the flat band is the anime highlight
  const t = canvas(1024, 1024, (g, w) => { g.fillStyle = HAIR; g.fillRect(0, 0, w, w); const y = el => w * (1 - (el + 20) / 110); g.fillStyle = '#130f14'; g.fillRect(0, y(8), w, w);
    for (const [c, a, b] of [['#34292f', 42, 56], [BAND, 46, 52]]) { g.fillStyle = c; g.beginPath(); const n = 14, r = rng(9); g.moveTo(0, y(b)); for (let i = 0; i <= n * 2; i++) g.lineTo(i / (n * 2) * w, y(i % 2 ? b + 1 + r() * 3 : b - 2)); for (let i = n * 2; i >= 0; i--) g.lineTo(i / (n * 2) * w, y(i % 2 ? a - 2 - r() * 6 : a + 3)); g.fill(); }
    const q = rng(31); g.lineCap = 'round'; for (let i = 0; i < 190; i++) { const x = q() * w, dark = q() < .55, y0 = q() * w * .7, l = w * (.15 + q() * .5); g.strokeStyle = dark ? '#080508' : '#71595f'; g.globalAlpha = dark ? .75 : .42; g.lineWidth = dark ? 1.5 + q() * 3 : 1 + q() * 2; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (q() - .5) * 8, y0 + l); g.stroke(); } g.globalAlpha = 1; });
  t.wrapS = THREE.RepeatWrapping; return t;
}
function veerLocks() { // every lock runs over the scalp from the crown (az,el) to where it leaves the head (a1,e1), then flares to its tip: big overlapping layers
  const r = rng(21), L = [], j = k => (r() - .5) * 2 * k, D = PI / 180;
  const row = (azs, el, e1, out, up, w, gap, lift, th = .4) => azs.forEach((az, i) => { const a1 = az + j(7), dr = j(12), a = (a1 + dr) * D, e = e1 * D, R = 90 + gap, k = 1 + j(.2), v = up + j(9); L.push({ az, el: el + j(4), a1, e1, w: w * (1 + j(.15)), gap, lift, th, tw: j(.3), tip: [Math.sin(a) * (Math.cos(e) * R + out * k), 118 + Math.sin(e) * R + v, -8 + Math.cos(a) * (Math.cos(e) * R + out * k)] }); });
  const T = (az, el, a1, e1, tip, w, gap = 6, lift = 22, o = {}) => L.push({ az, el, a1, e1, tip, w, gap, lift, th: .38, ...o });
  row([122, 146, 168, 191, 214, 238], 14, -24, 12, -26, 40, 2, 10);
  row([98, 122, 147, 172, 196, 221, 246, 262], 42, -2, 30, -30, 50, 4, 18);
  row([84, 110, 136, 162, 188, 214, 240, 276], 62, 22, 40, -14, 54, 8, 24);
  row([70, 98, 127, 156, 186, 216, 246, 290], 78, 46, 40, 6, 54, 12, 30);
  row([62, 105, 150, 195, 240, 285], 84, 64, 34, 46, 48, 14, 36); T(180, 84, 180, 66, [4, 262, -100], 60, 14, 32, { base: 1.05 });
  // top front: swept up and back
  T(8, 72, 10, 76, [16, 283, 12], 64, 12, 28, { base: 1.1 }); T(-30, 68, -40, 66, [-52, 279, 14], 64, 13, 28, { base: 1.1 }); T(44, 66, 54, 62, [70, 270, 12], 62, 13, 28, { base: 1.1 }); T(-60, 62, -72, 54, [-106, 248, 2], 60, 12, 26, { base: 1.1 }); T(72, 62, 82, 52, [110, 238, -2], 60, 12, 26, { base: 1.1 }); T(-8, 60, -12, 62, [-20, 266, 58], 48, 14, 26, { base: 1.1 }); T(26, 60, 28, 60, [38, 257, 68], 44, 14, 26, { base: 1.1 });
  // sides: over the temples and the top of the ears, then sideburns lying flat
  T(72, 62, 78, 14, [116, 104, 20], 46, 6, 20); T(-72, 62, -78, 14, [-118, 100, 18], 46, 6, 20); T(88, 58, 94, 4, [116, 84, -22], 48, 5, 18); T(-88, 58, -94, 4, [-114, 80, -24], 48, 5, 18);
  T(70, 30, 72, -4, [79, 60, 14], 24, 1.6, 7); T(-70, 30, -72, -4, [-79, 64, 14], 24, 1.6, 7);
  // fringe: parted a little to his left, swooping both ways, tips uneven and curved
  for (const [az, tip, w] of [[-46, [-62, 146, 76], 30], [-26, [-40, 152, 97], 30], [-8, [-24, 158, 100], 26], [8, [16, 160, 100], 26], [24, [30, 153, 102], 28], [42, [55, 149, 84], 30]]) T(az, 70, az, 38, tip, w, 3, 12);
  T(44, 72, 54, 26, [89, 104, 38], 40, 5, 20); T(-42, 72, -50, 28, [-91, 107, 36], 42, 5, 20);
  T(32, 74, 38, 34, [73, 128, 70], 38, 7, 22); T(-24, 76, -32, 36, [-78, 124, 60], 42, 7, 24);
  T(20, 76, 20, 40, [50, 139, 96], 34, 9, 24); T(-10, 78, -10, 40, [-51, 131, 90], 40, 9, 26);
  T(-4, 78, -12, 44, [-38, 134, 100], 32, 11, 28); T(-30, 70, -22, 34, [-60, 146, 86], 14, 13, 27); T(14, 72, 22, 42, [27, 146, 106], 16, 13, 28);
  return L;
}
function veerHair(S) {
  const root = new THREE.Group(), tex = hairTexture(), mat = toon({ color: '#ffffff', map: tex, shade: '#a79cf0', rim: .55 }), flat = toon({ color: '#130f14', shade: '#a79cf0', rim: 0 });
  root.add(hairCap(S, 6, [1, 1, 1], hairLine, flat, 0)); const B = new Buf(); veerLocks().forEach((l, i) => lockGeo(S, B, l, i)); const m = new THREE.Mesh(B.geo(), mat); m.castShadow = true; outline(m, 3.6, '#07050f'); root.add(m);
  // the white streak: three locks laid over the fringe; the paint front moves from root to tip
  const st = [{ az: 16, el: 78, a1: 22, e1: 40, tip: [46, 129, 97], w: 27, gap: 15, lift: 30, th: .4, from: 0, to: .5 }, { az: 34, el: 76, a1: 40, e1: 62, tip: [86, 262, 42], w: 34, gap: 19, lift: 38, th: .4, from: .5, to: .85 }, { az: 32, el: 74, a1: 48, e1: 34, tip: [73, 119, 68], w: 22, gap: 14, lift: 28, th: .4, from: .6, to: 1 }].map(l => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 512; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const b = new Buf(); lockGeo(S, b, { ...l, streak: 1 }, 0); const q = new THREE.Mesh(b.geo(), toon({ color: '#ffffff', map: t, shade: '#a9a4e6', rim: .6 })); q.castShadow = true; outline(q, 3.6, '#07050f'); root.add(q); return { l, c, t, g: c.getContext('2d') };
  });
  let was = -1; const setStreak = k => { if (k === was) return; was = k; st.forEach(({ l, t, g }) => { const f = clamp((k - l.from) / (l.to - l.from)) * 1.25, Y = v => 512 * (1 - v); g.fillStyle = HAIR; g.fillRect(0, 0, 128, 512); if (f > 0) { g.fillStyle = '#eef0ff'; g.beginPath(); g.moveTo(0, 512); for (let i = 0; i <= 8; i++) g.lineTo(i * 16, Y(f - (i % 2 ? .16 : 0))); g.lineTo(128, 512); g.fill(); const q = rng(8); for (let i = 0; i < 16; i++) { g.strokeStyle = q() < .7 ? 'rgba(134,138,190,.6)' : 'rgba(255,255,255,.9)'; g.lineWidth = .8 + q() * 1.4; const x = q() * 128; g.beginPath(); g.moveTo(x, 512); g.lineTo(x, Y(f * (.55 + q() * .4))); g.stroke(); } } t.needsUpdate = true; }); };
  setStreak(.5); return { root, setStreak };
}

// ---------- public ----------
export const VEER_SKIN = '#fbe0c2', VEER_SHADE = '#d6b2ba', OLD_SKIN = '#a39aa6';
export function buildVeerHead(o = {}) {
  const f = buildFace({ old: false, skin: VEER_SKIN, paint: '#dba27e', deep: '#97543f', blush: '#df8f6c', shade: VEER_SHADE, line: '#120709', inkCol: '#1a0a12', brow: col('#0f0b10'), sclera: col('#f8f4f6'), neck: 64, glow: '#ff9a3c', ...o,
    iris: { top: '#120604', mid: '#3d1a0b', low: '#8f4c1e', rimlow: '#c9853f', rayD: '#260d05', rayL: '#b8722f', cres: '#c4803c', pupil: '#0a0304', ring: '#120605' },
    extra({ D, ribbon, path, P, skin, paint }) { // hair shadow lying on the forehead, and a small fresh cut on the cheek
      const X = Array.from({ length: 49 }, (_, i) => lerp(-73, 73, i / 48)), z = [154, 149, 156, 147, 153, 152, 163, 153, 156, 146, 154, 145, 154], lo = x => { const t = (x + 73) / 146 * 12, i = Math.min(11, Math.floor(t)); return lerp(z[i], z[i + 1], t - i) - 10 * smooth(52, 73, Math.abs(x)); };
      D.rows([0, 1, 2, 3, 4, 5].map(j => X.map(x => { const [p, n] = P(x, lerp(lo(x), 176, j / 5), .22); return D.v(p, n, paint); })));
      ribbon(D, path([[-59, 71], [-51, 68], [-43, 67]], 12), t => .8 * sp(t, .7), col('#b5382f')); ribbon(D, path([[-57, 66], [-51, 64], [-47, 63.6]], 10), t => .4 * sp(t, .7), col('#c9584a'));
      for (const [x, y, l] of [[54, 52, 7], [58, 55, 5], [-24, 24, 5]]) ribbon(D, [[x, y], [x + l * .55, y + l * .3], [x + l, y + l * .75]], t => .34 * sp(t, .7), col('#c9584a'), .4);
      for (const [x, y, w] of [[66, 118, 1.7], [-67, 104, 1.5], [62, 88, 1.2]]) { ribbon(D, [[x, y + w * 3.2], [x, y + w], [x, y - w * .6], [x, y - w * 1.5]], t => w * (t < .7 ? .2 + t * 1.1 : 1 - (t - .7) * 2.6), [.86, .93, 1], .5, .9); ribbon(D, [[x - w * .35, y + w * .5], [x - w * .35, y - w * .3]], () => w * .18, [1.3, 1.3, 1.3], 1.6); }
    } });
  const gold = toon({ color: '#f0b030', shade: '#c98a6a', rim: .8, emissive: '#5a3200' }); for (const s of [1, -1]) { const q = f.S.at(s * 1.72, 96), m = new THREE.Mesh(new THREE.TorusGeometry(.0062, .0014, 8, 22), gold); m.position.set((q[0] + s * 6) * MM, .0625, (q[2] - 5) * MM); m.rotation.y = s * .9; m.castShadow = true; outline(m, 2.4); f.root.add(m); }
  const h = veerHair(f.S); f.root.add(h.root); f.setExpr({}); return { root: f.root, setExpr: f.setExpr, setStreak: h.setStreak };
}
const strandHair = m => { const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r);
  s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vH;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position * 1000.;');
  s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vH; float hs(float n){ return fract(sin(n*91.7)*43758.5); }\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>
    { float a = atan(vH.x, vH.y - 105.) * 34. + sin(vH.z * .045) * .5, w = fwidth(a); for (int k = 0; k < 2; k++) { float v = a * (k == 0 ? 1. : 2.7) + float(k) * 3.1, i = floor(v), q = abs(fract(v) - .5), h = hs(i + float(k) * 50.); float l = (1. - smoothstep(.05 + h * .09, .12 + h * .09 + w * 1.5, q)) * smoothstep(.15, .45, h) * clamp(1.5 - w * 2., 0., 1.); diffuseColor.rgb *= mix(vec3(1.), k == 0 ? vec3(.80, .78, .90) : vec3(.92, .91, .97), l); } }`); }; m.customProgramCacheKey = () => 'oldhair'; return m; };
export function buildOldHead() {
  const f = buildFace({ old: true, skin: OLD_SKIN, paint: '#6f6478', deep: '#54475c', blush: '#a88492', shade: '#9a90cf', line: '#1c1420', inkCol: '#140e1a', brow: col('#c4c1cf'), sclera: col('#efe3e4'), neck: 52, glow: '#ff9a3c',
    iris: { top: '#241512', mid: '#5f3a24', low: '#b07c46', rimlow: '#d8ac74', rayD: '#3a2014', rayL: '#d9a868', cres: '#e0b478', pupil: '#140a0c', ring: '#1e1012' },
    extra({ D, ribbon, path, P, skin, deep, e }) {
      const lift = clamp(e.brow) * 1.5; for (const [y, w, k] of [[148, 34, .75], [155.5, 40, .85], [163, 33, .65]]) ribbon(D, path([[-w, y - 2], [-w * .5, y + 1 + lift], [0, y - 1 + lift * 2], [w * .5, y + 1 + lift], [w, y - 2]], 26), t => k * sp(t, .5), deep);
      ribbon(D, path([[-59, 71], [-51, 68], [-43, 67]], 12), t => .6 * sp(t, .7), mul(skin, 1.25)); // Veer's cut, long healed
      const r = rng(77), g = col('#6d6878'), w = col('#d9d6de'); for (let i = 0; i < 520; i++) { const x = (r() * 2 - 1) * 60, y = 2 + r() * 58, a = Math.abs(x), lip = Math.abs(y - 37) < 6.5 && a < 21, top = y > 43 && a < 20 && y < 56, side = y < 24 + a * .55 && y > -4 + a * a * .011; if (lip || !(top || side) || a > 57) continue; const q = P(x, y); if (q[0][2] < 5) continue; const dx = (x > 0 ? 1 : -1) * (.3 + r() * .6), len = 1.5 + r() * 1.3; ribbon(D, [[x, y], [x + dx, y - len]], t => .3 * (1 - t * .6), r() < .4 ? w : g, .3); }
    } });
  f.root.add(hairCap(f.S, 3, [1, 1, 1], a => hairLine(a) + 5 * smooth(.7, 0, a), strandHair(toon({ color: '#dcdae8', shade: '#8f8ad0', rim: .6 })), 3)); f.setExpr({ brow: .5, eye: .8 }); return { root: f.root, setExpr: f.setExpr };
}
