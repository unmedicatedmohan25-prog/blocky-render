// Veer's head (young hero) and the same man at 60 (the twist): a sculpted skull surface with real lids, lips, nose and ears, skin worked out per pixel,
// wet eyes, and strand-built brows, lashes, moustache and hair.
// Internal units are millimetres in HEAD SPACE (origin = head bone, +Z = face forward, +X = his left); vertices are stored in metres.
// setExpr({ brow: -1 angry .. 1 raised/sad, eye: 0..1.3, mouth: 'closed'|'grit'|'open'|'smile' (or weights {grit:.5,open:.5}), gaze:[x,y] (+x = his left, +y = up), glow:0..1, tears:0..1 })
import { THREE, clamp, lerp, smooth, rng, toon } from './core.js';
const MM = .001, PI = Math.PI, col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mul = (c, k) => c.map((v, i) => v * (k[i] ?? k)), mixc = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const G = (x, s) => Math.exp(-(x * x) / (s * s)), sp = (t, p) => Math.pow(Math.max(0, Math.sin(PI * clamp(t))), p), smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
// smooth curve through [y, value] knots
function curve(k) {
  const m = k.map((p, i) => { const a = k[Math.max(0, i - 1)], b = k[Math.min(k.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return y => { if (y <= k[0][0]) return k[0][1]; if (y >= k.at(-1)[0]) return k.at(-1)[1]; let i = 0; while (y > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = (y - k[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * k[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const WRAP = .032; // the ball's lid surface follows the head round to the temple
const EYE = { x: 35.5, y: 101.5, a: 31, b: 30, c: 13 }; // eyeball ellipsoid behind the lids

// ---------- the skull: one set of planes for both ages, the old one has lost its flesh ----------
function makeSkull(old) {
  const W = curve(old ? [[-4, 28], [10, 39], [18, 47], [30, 57], [45, 64], [60, 67], [80, 73], [100, 75], [120, 76], [150, 79]] : [[-4, 37], [10, 45], [18, 52.5], [30, 61.5], [40, 68], [50, 71], [64, 73], [80, 75], [100, 76], [120, 77], [150, 79]]);
  const F = curve([[10, 86], [17, 86.5], [25, 85], [33, 86], [42, 87.5], [55, 87], [70, 87.5], [90, 88], [105, 89], [118, 92], [130, 95], [142, 95.5], [150, 94]]);
  const Bk = curve([[-4, 56], [10, 32], [18, 16], [30, -6], [42, -28], [55, -56], [75, -79], [100, -90], [130, -96], [150, -95]]);
  const Cz = curve([[-4, 70], [10, 54], [18, 40], [30, 18], [45, -2], [60, -9], [100, -9], [150, -10]]);
  const Ex = curve([[10, 2.3], [45, 2.28], [80, 2.12], [105, 2.16], [125, 2.32], [150, 2.25]]);
  const noseH = curve([[53.5, 0], [57, 1.6], [59.5, 7], [62, 14], [65, 19], [69, 21.8], [73, 21.6], [80, 18.4], [90, 14], [100, 9], [108, 5.4], [114, 4], [122, 2.6], [134, 0]]);
  const noseW = curve([[54, 11], [62, 12.2], [68, 12], [74, 10.4], [82, 8.6], [92, 7.6], [102, 7.8], [112, 10], [124, 14], [134, 16]]);
  const prof = y => {
    if (y > 150) { const q = clamp((y - 150) / 76), k = Math.pow(Math.max(0, 1 - Math.pow(q, 2.3)), 1 / 2.3); return { w: 79 * k + 1e-3, c: -10, f: 104 * k + 1e-3, b: 85 * k + 1e-3, n: lerp(2.25, 2, q) }; }
    const q = y < 10 ? Math.sqrt(Math.max(0, 1 - ((10 - y) / 14) ** 2)) : 1, z = Cz(y), r = Math.sqrt(q); return { w: W(y) * q + 1e-3, c: z, f: (F(y) - z) * r + 1e-3, b: (z - Bk(y)) * r + 1e-3, n: Ex(y) };
  };
  const nY = y => y - 3.5 * smooth(46, 57, y) * smooth(100, 76, y); // shorter midface: the lower nose sits a little higher
  // everything sculpted on the front of the face, in mm of depth
  const form = (X, y0) => { let y = nY(y0);
    const nx = X - .9 * G(y - 74, 18), an = Math.abs(nx), a = Math.abs(X); // the nose sits a hair off centre
    let z = noseH(y) * Math.exp(-Math.pow(an / noseW(y), 2.3));
    z += 5.8 * Math.pow(G(an - 13.8, 6) * G(y - 66.5, 6.4), 1.2) - 1.8 * G(Math.hypot(an - 13, (y - 66) / 1.12) - 7.6, 1.5) * smooth(8, 14, an) * smooth(58, 64, y); // wings and the groove behind them
    z -= 6.5 * G(an - 6.6, 3.5) * G(y - 60.2, 2.3);                                         // nostrils
    y = y0; z += 4.4 * G(y - 127 - a * .03, 8) * G(a - 28, 24) - 1.2 * G(a, 6) * G(y - 117, 8);         // brow ridge
    z -= (old ? 8 : 6.5) * G(a - 35, 23) * G(y - 104, 18) + (old ? 5.4 : 4) * G(a - 14, 7) * G(y - 110, 11) + 5 * G(a - 18, 9) * G(y - 101, 17);   // sockets
    z += (old ? 9 : 10.5) * G(a - 54 + (y - 74) * .35, 17) * G(y - 70, y > 70 ? 14 : 19) - (old ? 6 : 1.5) * G(a - 51 + (y - 46) * .2, 13) * G(y - 46, 13); // cheekbone and hollow, outer rim of the socket
    z += 3.6 * G(a, 24) * G(y - 42, 17) - 4 * G(a, 18) * G(y - 23.5, 4.6) + 5 * G(a, 15) * G(y - 9, 9) - .9 * G(a, 2.4) * G(y - 10, 6); // tooth arch, chin fold, chin
    z -= .85 * G(X, 2.6) * G(y - 52, 5.5); z += .55 * G(a - 4.2, 1.8) * G(y - 51, 5);         // philtrum
    { const c = 15.5 + (67 - y) * .47, d = a - c, k = smooth(30, 40, y) * smooth(71, 64, y); z += k * (old ? 1.5 : .5) * (.95 * G(d - 4.5, 4.5) - .95 * G(d, 2.2)); } // fold from nose to mouth corner
    z -= (old ? 4.5 : 2.8) * G(a - 64, 11) * G(y - 130, 17); z += 1.2 * G(a - 26, 17) * G(y - 150, 13);     // temples, forehead
    z += .8 * G(X - 48, 16) * G(y - 72, 16) - .7 * G(X + 24, 12) * G(y - 30, 12);              // nobody is symmetrical
    const e = (a - 34) / 1.6, yy = y - (a - 34) ** 2 * .012;
    if (old) { z += 2.4 * G(e, 11) * G(yy - 77.5, 4) - 1.7 * G(e, 11) * G(yy - 70.5, 2.6); z += 2.8 * G(a - 45, 10) * G(y - 20, 11) - 1.6 * G(a - 28, 3) * G(y - 22, 10); z += .5 * Math.sin((y - 138 + 1.5 * Math.sin(X * .05)) * .82) * smooth(132, 140, y) * smooth(172, 164, y) * smooth(52, 30, a); }
    else z += .5 * G(e, 11) * G(yy - 79.5, 4);
    return z; };
  const E = { ...EYE, z: 0 }; let ready = false;
  const ell = (x, y, g = 0) => { const dx = Math.abs(x) - E.x, q = 1 - (dx / ((dx < 0 ? 44 : E.a) + g)) ** 2 - ((y - E.y) / (E.b + g)) ** 2; const wrap = Math.max(0, Math.abs(x) - E.x - 6) ** 2 * WRAP; return (q > 0 ? E.z + (E.c + g) * Math.sqrt(q) : E.z - 40 * Math.min(1, -q)) - wrap + .27 * Math.max(0, -dx); };
  const at = (th, y) => { const p = prof(y), s = Math.sin(th), c = Math.cos(th), d = c >= 0 ? p.f : p.b, n = c >= 0 ? p.n : 2.1, r = Math.pow(Math.pow(Math.abs(s) / p.w, n) + Math.pow(Math.abs(c) / d, n), -1 / n), x = r * s; let z = p.c + r * c; if (c > 0) z += form(x, y) * smooth(0, .4, c); if (ready && c > .3 && Math.abs(Math.abs(x) - E.x) < 38 && Math.abs(y - E.y) < 35) z = smax(z, ell(x, y, 2.4), 3); return [x, y, z]; };
  const theta = (x, y) => { const p = prof(y), a = Math.min(Math.abs(x), p.w * .985), z = p.f * Math.pow(1 - Math.pow(a / p.w, p.n), 1 / p.n); return Math.sign(x) * Math.atan2(a, z); };
  const geoN = (th, y) => { const e = .005, h = .5, a = at(th + e, y), b = at(th - e, y), c = at(th, Math.min(225.5, y + h)), d = at(th, Math.max(-3.9, y - h)); return nrm(cross(add(a, b, -1), add(c, d, -1))); };
  const nor = (th, y) => { const g = geoN(th, y), u = smooth(0, -3.5, y); return nrm([lerp(g[0], 0, u), lerp(g[1], -1, u), lerp(g[2], .3, u)]); };
  E.z = at(theta(E.x, E.y), E.y)[2] + (old ? 1.6 : 1.8) - E.c - 2.4; ready = true;
  const inside = (x, y, z) => { if (y <= -4 || y >= 226) return false; const p = prof(y), dz = z - p.c, d = dz >= 0 ? p.f : p.b; return Math.pow(Math.abs(x) / p.w, 2.2) + Math.pow(Math.abs(dz) / d, 2.2) < 1; };
  const O = [0, 118, -8], radius = d => { let a = 10, b = 200; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; inside(O[0] + d[0] * m, O[1] + d[1] * m, O[2] + d[2] * m) ? a = m : b = m; } return a; };
  return { nY, at, theta, nor, geoN, radius, O, inside, ell, E, front: (x, y) => at(theta(x, y), y), frontN: (x, y) => nor(theta(x, y), y), prof };
}
const jawW = (y, z) => smooth(54, 18, y) * smooth(-35, 15, z);

// ---------- mesh buffer. x = [lip, wet, beard, oil] for the skin shader ----------
class Buf {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.x = []; this.i = []; }
  v(p, n, c = [1, 1, 1], u = [0, 0], x = [0, 0, 0, 0]) { this.p.push(p[0] * MM, p[1] * MM, p[2] * MM); this.n.push(...n); this.c.push(...c); this.u.push(...u); this.x.push(...x); return this.p.length / 3 - 1; }
  tn(a, b, c) { // wind along the stored normals
    const p = this.p, P = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], N = i => [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]], g = cross(add(P(b), P(a), -1), add(P(c), P(a), -1)), m = add(add(N(a), N(b)), N(c)); dot(g, m) >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  rows(R, closed = false) { for (let j = 0; j + 1 < R.length; j++) for (let i = 0, m = R[j].length; i < (closed ? m : m - 1); i++) { const a = R[j][i], b = R[j][(i + 1) % m], c = R[j + 1][(i + 1) % m], d = R[j + 1][i]; this.tn(a, b, c); this.tn(a, c, d); } }
  // points grid -> vertices with normals taken from the grid itself; face = rough outward direction
  grid(P, closed, face, cf, uf, xf) { const m = P[0].length, J = P.length; const R = P.map((r, j) => r.map((p, i) => { const l = r[closed ? (i + m - 1) % m : Math.max(0, i - 1)], q = r[closed ? (i + 1) % m : Math.min(m - 1, i + 1)], a = P[Math.max(0, j - 1)][i], b = P[Math.min(J - 1, j + 1)][i]; let n = nrm(cross(add(q, l, -1), add(b, a, -1))); const f = typeof face === 'function' ? face(j, i, p) : face; if (!(Math.hypot(...n) > .5)) n = nrm(f); if (dot(n, f) < 0) n = mul(n, -1); return this.v(p, n, cf?.(j, i, p), uf?.(j, i, p), xf?.(j, i, p)); })); this.rows(R, closed); return R; }
  geo(g = new THREE.BufferGeometry()) { g.dispose(); const A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('uv', this.u, 2); A('aux', this.x, 4); g.setIndex(this.i); return g; }
}
export const NOISE = `float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ln(float d,float w){ return exp(-d*d/(w*w)); }\n`;
// adds object-space varyings (vH in mm, vNM = normal matrix) and code around the standard chunks
export function extendMat(m, key, uniforms, { vert = '', vmain = '', head = '', color = '', rough = '', normal = '', emissive = '', last = '' }) {
  const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vH; varying mat3 vNM;\n' + vert + '\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position * 1000.; vNM = normalMatrix;\n' + vmain);
    const f = (t, c, before) => { if (c) s.fragmentShader = s.fragmentShader.replace(t, before ? c + '\n' + t : t + '\n' + c); };
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vH; varying mat3 vNM;\n' + NOISE + head + '\nvoid main() {'); f('#include <color_fragment>', color); f('#include <roughnessmap_fragment>', rough); f('#include <normal_fragment_maps>', normal); f('#include <emissivemap_fragment>', emissive); f('#include <opaque_fragment>', last, true); };
  m.customProgramCacheKey = () => 'real_' + key; return m;
}

// ---------- skin: pores, wrinkles, stubble, sweat, dirt, pigment. All per pixel in head space (mm) ----------
const BEAD = 'vec3 bc=p*.34, bi=floor(bc); vec3 bq=fract(bc)-.5-(vec3(h31(bi),h31(bi+7.),h31(bi+13.))-.5)*.5; float bon=step(.80,h31(bi+3.)), bd2=.075-dot(bq,bq);';
const SKIN = old => `${old ? '#define OLD' : ''}
varying vec4 vX; uniform float uAng,uSad,uCry; float gF,gW;
float skinH(vec3 p){ float a=abs(p.x), y=p.y, fr=smoothstep(0.,40.,p.z), h=0.;
  if(gF>.01){ h-=gF*(1.-vX.x)*(1.-vX.y)*(.085*smoothstep(.52,.86,n3(p*1.35))+.06*smoothstep(.6,.9,n3(p*2.3+7.)));   // pores
  h+=gF*.10*(n3(p*.62+3.)-.5)*(1.-vX.y); }
  if(vX.x>.01) h-=gF*vX.x*.20*smoothstep(.45,.95,n3(vec3(p.x*1.25,p.y*.16,2.)));                                     // lip creases
  h-=gW*fr*uAng*(.75*ln(a-5.6-(y-120.)*.06,1.3)*smoothstep(109.,115.,y)*smoothstep(137.,127.,y)+.45*ln(y-111.-a*.3,1.1)*smoothstep(9.,4.,a));  // frown
  if(y>134.&&p.z>20.) for(int i=0;i<4;i++){ float f=float(i), yy=y+2.*sin(p.x*.05+f*1.9)+3.5*(n3(vec3(p.x*.07,f*7.,1.))-.5)-(147.+f*6.8); float A=${old ? '.62' : '.03+.30*uSad'}; h-=gW*fr*A*ln(yy,${old ? '1.25' : '1.'})*smoothstep(50.,26.,a)*smoothstep(.22,.5,n3(vec3(p.x*.06,f*3.,9.))); } // forehead
  if(a>50.&&p.z>10.&&abs(y-101.)<26.){ vec2 q=vec2(a-61.,y-101.); float r=length(q), t=atan(q.y,q.x)+(n3(vec3(q*.12,4.))-.5)*.5; h-=gW*fr*${old ? '.55' : '.07'}*pow(.5+.5*cos(t*10.),7.)*smoothstep(2.,6.,r)*smoothstep(24.,12.,r)*smoothstep(1.25,.7,abs(t)); } // crow's feet
  if(a>6.&&y<96.&&y>66.&&p.z>10.){ vec2 q=(vec2(a,y)-vec2(35.,103.5))*vec2(.72,1.); float r=length(q)+(n3(vec3(q*.15,1.))-.5)*1.6, lo=smoothstep(-3.,-9.,q.y); h-=gW*fr*lo*${old ? '(.40*ln(r-20.,.9)+.45*ln(r-23.5,1.1)+.35*ln(r-27.5,1.))' : '(.04*ln(r-21.,1.2))'}; } // under the eyes
  if(y>24.&&y<72.&&a<40.&&p.z>20.){ float d=a-(15.5+(67.-y)*.47)+(n3(vec3(y*.12,5.,1.))-.5)*1.5; h-=gW*fr*${old ? '.28' : '.06'}*ln(d,1.7)*smoothstep(27.,38.,y)*smoothstep(70.,63.,y); }
  #ifdef OLD
  h-=gW*fr*.55*ln(a-27.+(n3(vec3(y*.15,2.,1.))-.5)*2.,1.2)*smoothstep(8.,14.,y)*smoothstep(36.,29.,y);
  h-=gW*fr*.30*pow(.5+.5*cos(p.x*1.25+3.*n3(vec3(p.x*.2,y*.1,1.))),6.)*(smoothstep(40.,46.,y)*smoothstep(56.,49.,y)+smoothstep(31.,28.,y)*smoothstep(20.,25.,y)*.6)*smoothstep(24.,16.,a);  // lines round the lips
  if(p.z>-10.&&y<112.){ float v=n3(vec3((a*.8+y*.35)*.62,(y-a*.4)*.11,p.z*.05)), v2=n3(vec3((a*.35-y*.9)*.5,(a+y*.3)*.10,4.)); h+=gW*.42*(v-.5)*smoothstep(20.,40.,a)*smoothstep(104.,84.,y)+gW*.30*(v2-.5)*smoothstep(20.,40.,a); } if(gF>.01) h+=gF*.16*(n3(p*vec3(1.3,.55,1.3))-.5); // loose, papery cheeks
  #endif
  if(p.z>10.&&p.x<-38.&&abs(y-69.)<8.){ vec2 s=p.xy-vec2(-51.,69.); s.y+=.22*s.x; float k=smoothstep(10.,6.,abs(s.x)); h+=gW*fr*k*${old ? '-.32*ln(s.y,1.)' : '(.42*ln(s.y,1.1)-.35*ln(s.y,.35))'}; }  // the cut on his cheek
  #ifndef OLD
  if(vX.w>.05&&gW>.01){ ${BEAD} h+=gW*bon*vX.w*.55*smoothstep(.0,.075,bd2); } // beads of sweat
  #endif
  return h; }`;
const SKIN_COLOR = old => `
  { float fw=length(fwidth(vH)); gF=1.-smoothstep(.55,2.2,fw); gW=1.-smoothstep(1.5,6.,fw); }
  float sH=skinH(vH); vec3 sG=vec3(skinH(vH+vec3(.4,0.,0.))-sH,skinH(vH+vec3(0.,.4,0.))-sH,skinH(vH+vec3(0.,0.,.4))-sH)/.4; float gRough;
  { vec3 p=vH; float a=abs(p.x), front=step(0.,p.z), nb=n3(p*.09+4.), ns=n3(p*.34), nf=n3(p*1.1); vec3 c=diffuseColor.rgb;
    c*=mix(vec3(1.),vec3(1.07,.93,.90),(nb-.4)*1.2)*(1.+(ns-.5)*.13+(nf-.5)*.08*gF);                      // blotches of blood and melanin
    c*=1.-clamp(-sH,0.,1.)*${old ? '.42' : '.34'}*vec3(.75,1.05,1.15);                                    // dirt settles in the creases
    float bd=vX.z; { float dots=smoothstep(.60,.85,n3(p*vec3(3.1,2.2,3.1)+5.)); c=mix(c,c*${old ? 'vec3(.86,.88,.92)' : 'vec3(.66,.66,.70)'},bd*.17); c=mix(c,${old ? 'vec3(.42,.41,.41)' : 'vec3(.035,.025,.022)'},bd*dots*.16*gF+bd*(1.-gF)*${old ? '.04' : '.06'}); }
    float gr=smoothstep(.50,.74,n3(p*.075+vec3(9.,2.,5.))*.65+n3(p*.31)*.25+nf*.12); c=mix(c,c*vec3(.50,.43,.38),gr*${old ? '.34' : '.12'}*(1.-vX.x)*(1.-vX.y));  // grime
    #ifdef OLD
    { float ag=smoothstep(.70,.80,n3(p*.17+11.)); c=mix(c,c*vec3(.66,.54,.46),ag*.55*smoothstep(20.,44.,a+max(0.,p.y-120.)*.4)); }
    #endif
    vec2 t=p.xy-vec2(.4,137.); float ed=(n3(p*.8)-.5)*.7+(n3(p*2.4)-.5)*.6, w=mix(2.1,.9,smoothstep(-10.,14.,t.y)); float tl=smoothstep(.9,-.7,abs(t.x)-w+ed)*smoothstep(-14.,-11.5,t.y+ed*.4)*smoothstep(16.,11.,t.y+ed)*front; tl*=smoothstep(.2,.55,n3(p*1.6)+${old ? '-.12' : '.30'});
    c=mix(c,${old ? 'vec3(.20,.045,.035)' : 'vec3(.36,.014,.010)'},tl*${old ? '.5' : '.86'});
    { vec2 s=p.xy-vec2(-51.,69.); s.y+=.22*s.x; float k=smoothstep(9.5,6.,abs(s.x))*front; c=mix(c,${old ? 'c*1.35' : 'vec3(.16,.018,.014)'},k*ln(s.y+(ns-.5)*.8,${old ? '1.' : '.8'})*.9); ${old ? '' : 'c=mix(c,c*vec3(1.05,.72,.68),k*ln(s.y,3.6)*.7);'} }
    diffuseColor.rgb=c; float oil=vX.w; gRough=mix(${old ? '.66' : '.60'},${old ? '.50' : '.40'},oil)+(ns-.5)*.16+gr*.16+tl*.25; ${old ? '' : `gRough-=smoothstep(.52,.72,n3(p*.12+20.))*oil*.10; { ${BEAD} gRough=mix(gRough,.12,bon*step(.05,oil)*smoothstep(.0,.03,bd2)*gW); }`}
    gRough=mix(gRough,.60+(nf-.5)*.2,vX.x); gRough=mix(gRough,.16,vX.y); }`;
const skinMat = o => { const u = { uAng: { value: 0 }, uSad: { value: 0 }, uCry: { value: 0 } }, m = toon({ color: '#ffffff', vertexColors: true, rim: .22, rough: .5, sss: o.old ? .4 : .5 }); m.userData.uShade.value.setRGB(...o.bounce); m.userData.U = u;
  return extendMat(m, 'skin' + (o.old ? 1 : 0), u, { vert: 'attribute vec4 aux; varying vec4 vX;', vmain: 'vX = aux;', head: SKIN(o.old), color: SKIN_COLOR(o.old), rough: 'roughnessFactor = clamp(gRough, .1, 1.);',
    normal: '{ vec3 g = vNM * sG; normal = normalize(normal - (g - normal * dot(g, normal)) * .9); }' }); };

// ---------- eye: iris fibres seen through a cornea, limbus, veins, one soft catch light ----------
const eyeMat = o => { const u = { uIr: { value: o.ir }, uGlow: { value: 0 }, uRed: { value: 0 } }, C = h => `vec3(${col(h).map(v => v.toFixed(4)).join()})`, m = toon({ color: '#ffffff', vertexColors: true, rim: 0, rough: .1 }); m.userData.uShade.value.setRGB(...o.bounce); m.userData.U = u;
  return extendMat(m, 'eye' + (o.old ? 1 : 0), u, { vert: 'varying vec2 vE;', vmain: 'vE = uv;', head: 'varying vec2 vE; uniform float uIr,uGlow,uRed; vec3 gIris;', color: `float eR=length(vE)/uIr;
    { vec3 vo=normalize(vViewPosition)*vNM; vec2 q=vE-vo.xy/max(vo.z,.35)*.7*smoothstep(1.05,.5,eR); float r=length(q)/uIr; vec2 d=q/max(length(q),1e-3);
      float f=n3(vec3(d*7.,r*1.6))*.55+n3(vec3(d*19.,r*2.6+5.))*.45, cr=n3(vec3(d*4.,r*7.+9.));
      vec3 ir=mix(${C(o.iris[0])},${C(o.iris[1])},smoothstep(.30,.62,r)); ir=mix(ir,${C(o.iris[2])},smoothstep(.4,.85,f)*.6); ir*=.72+.56*f; ir*=1.-.45*smoothstep(.55,.75,cr)*smoothstep(.45,.6,r); ir+=${C(o.iris[2])}*.35*ln(r-.47-.03*(cr-.5),.05);
      #if NUM_DIR_LIGHTS > 1
      { vec3 l=directionalLights[1].direction*vNM; ir*=.72+.75*smoothstep(-.6,1.,dot(d,-normalize(l.xy+1e-4)))*r; }
      #endif
      ir=mix(ir,${C(o.iris[0])}*.18,smoothstep(.76,.92,r)); ir=mix(ir,vec3(.004),1.-smoothstep(${(o.pupil - .03).toFixed(3)},${(o.pupil + .025).toFixed(3)},r)); gIris=ir;
      vec3 p=vH; float v=smoothstep(.055,.0,abs(n3(vec3(p.xy*.42,3.))-.5))*.6+smoothstep(.04,.0,abs(n3(vec3(p.xy*.9,8.))-.5))*.4; float far=smoothstep(1.05,2.3,eR); vec3 sc=${o.old ? 'vec3(.50,.42,.34)' : 'vec3(.70,.63,.58)'}; sc=mix(sc,vec3(.50,.17,.13),far*(.30+.35*uRed)); sc=mix(sc,vec3(.42,.06,.045),v*far*(.35+.5*uRed)); sc*=mix(vec3(.55,.52,.55),vec3(1.),smoothstep(.98,1.22,eR));
      diffuseColor.rgb=mix(ir,sc,smoothstep(.95,1.05,eR))*vColor; ${o.old ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.33)*vColor,.45*ln(eR-.96,.09));' : ''} }`,
    rough: 'roughnessFactor = mix(.22, .30, smoothstep(.9, 1.15, eR));', normal: '{ float k = smoothstep(1.12, .9, eR); normal = normalize(normal + vNM * vec3(vE / uIr * .42 * k, 0.)); }', emissive: 'totalEmissiveRadiance += gIris * uGlow * 3. * smoothstep(1., .9, eR) * vColor;',
    last: `outgoingLight-=reflectedLight.directSpecular*.7; { vec3 V0=normalize(vViewPosition), R=reflect(-V0,normal), L=normalize(vec3(-.42,.62,.75)); vec3 X=normalize(cross(L,vec3(0.,1.,0.))), Y=cross(X,L); vec2 b=vec2(dot(R,X),dot(R,Y)); float s=smoothstep(.17,.11,abs(b.x+.12*b.y))*smoothstep(.22,.15,abs(b.y))*step(0.,dot(R,L)); outgoingLight += vec3(1.05,.95,.88)*s*.8*vColor.r*smoothstep(1.02,.92,length(vE)/uIr); }` }); };

// ---------- water on the skin: only its reflections and a slight darkening are seen ----------
export const wetMat = () => { const m = toon({ color: '#000000', vertexColors: true, transparent: true, depthWrite: false, rim: 0, rough: .07, opacity: 1, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  return extendMat(m, 'wet', {}, { color: 'diffuseColor = vec4(vec3(0.), .16 * vColor.r);', last: `{ vec3 V0=normalize(vViewPosition), R=reflect(-V0,normal), L=normalize(vec3(-.42,.62,.75)); float e=1.-max(dot(normal,V0),0.); outgoingLight+=vec3(.95,.90,.86)*smoothstep(.90,.98,dot(R,L))*1.1; outgoingLight+=vec3(.34,.25,.20)*pow(max(0.,dot(normal,normalize(vec3(.5,-.7,.35)))),3.)*.5; outgoingLight+=vec3(.20,.17,.17)*e*e*.5; outgoingLight*=vColor.r; }` }); };

// ---------- hair fibres: flat ribbons with a tangent; two shifted highlights along the strand ----------
export class Strands {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.d = []; this.i = []; }
  // pts [[x,y,z] mm], nors outward (one or per point), w = half width mm, c colour, id for the streak
  add(pts, nors, w, c, { rand = .5, id = 0, ao = 1, tip = .1, root = 1 } = {}) { const m = pts.length, b = this.p.length / 3; for (let i = 0; i < m; i++) { const T = nrm(add(pts[Math.min(m - 1, i + 1)], pts[Math.max(0, i - 1)], -1)), N = Array.isArray(nors[0]) ? nors[i] : nors, S = nrm(cross(T, N)), t = i / (m - 1), h = w * lerp(1, tip, Math.pow(t, 2.2)) * lerp(root, 1, Math.min(1, t * 4)), a = Array.isArray(ao) ? ao[i] : ao; for (const s of [-1, 1]) { this.p.push((pts[i][0] + S[0] * h * s) * MM, (pts[i][1] + S[1] * h * s) * MM, (pts[i][2] + S[2] * h * s) * MM); this.n.push(N[0], N[1], N[2]); this.t.push(T[0], T[1], T[2]); this.c.push(c[0], c[1], c[2]); this.d.push(t, rand, id, a); } if (i) { const q = b + i * 2; this.i.push(q - 2, q - 1, q, q, q - 1, q + 1); } } }
  geo(g = new THREE.BufferGeometry()) { g.dispose(); const A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); A('position', this.p, 3); A('normal', this.n, 3); A('tang', this.t, 3); A('color', this.c, 3); A('hd', this.d, 4); g.setIndex(this.i); return g; }
}
export function hairMat({ spec = .3, second = .2, warm = [1, .72, .52], bounce = [1.05, .98, .88], rim = .3, back = .35, cool = 0, uniforms = {}, colorCode = '' } = {}) {
  const m = toon({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, rough: .92, rim }); m.userData.uShade.value.setRGB(...bounce); m.envMapIntensity = .5; const F = x => x.toFixed(3);
  return extendMat(m, 'hair' + [spec, second, back, cool, ...warm].map(F).join('_') + (colorCode ? 's' : ''), uniforms, { vert: 'attribute vec3 tang; attribute vec4 hd; varying vec3 vT; varying vec4 vD;', vmain: 'vT = normalMatrix * tang; vD = hd;', head: 'varying vec3 vT; varying vec4 vD; ' + Object.keys(uniforms).map(k => `uniform ${uniforms[k].glsl} ${k};`).join(''),
    color: `${colorCode} diffuseColor.rgb *= (.62 + .76 * vD.y) * vD.w;`, normal: 'normal = normalize(vNormal);',
    last: `{ vec3 T=normalize(vT), V0=normalize(vViewPosition), Nn=normal; float j=(vD.y-.5)*.30; vec3 T1=normalize(T+Nn*(.06+j)), T2=normalize(T+Nn*(-.20+j)); vec3 tint=diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.02);
      #if NUM_DIR_LIGHTS > 0
      for(int i=0;i<NUM_DIR_LIGHTS;i++){ vec3 lc=directionalLights[i].color; lc=mix(lc,vec3(.86,.93,1.08)*dot(lc,vec3(.3,.5,.2)),${F(cool)}); vec3 L=directionalLights[i].direction, H=normalize(L+V0); float a=dot(T1,H), b=dot(T2,H), nl=dot(Nn,L), vis=smoothstep(-.15,.55,nl); float s1=pow(sqrt(max(0.,1.-a*a)),130.), s2=pow(sqrt(max(0.,1.-b*b)),34.);
        outgoingLight+=lc*vis*vD.w*(s1*${F(spec)}*(.4+1.2*vD.y)*vec3(1.,.97,.94)+s2*${F(second)}*(.25*vec3(${warm.map(F)})+tint*diffuseColor.rgb*1.4)*(.5+vD.y));
        outgoingLight+=lc*diffuseColor.rgb*${F(back)}*pow(max(0.,dot(-L,V0)),3.)*vD.x*smoothstep(-.6,.3,nl); }
      #endif
      ${cool ? `outgoingLight=mix(outgoingLight,vec3(.88,.94,1.06)*.66*dot(outgoingLight,vec3(.34,.46,.20)),${F(cool)});` : ''}
    }` });
}

const MOUTH = { closed: { hw: 19.5, u: 0, l: 0, c: -.4, p: .55, j: 0, teeth: 0 }, smile: { hw: 25, u: 0, l: 0, c: 3.6, p: .55, j: .02, teeth: 0 }, grit: { hw: 24.5, u: 3, l: 4.2, c: -1.1, p: .34, j: .2, teeth: 1 }, open: { hw: 23, u: 6, l: 8.5, c: -2, p: .42, j: 1, teeth: 0 } };

function buildFace(o) {
  const S = makeSkull(o.old), root = new THREE.Group(), skin = col(o.skin), old = o.old, mySkin = skinMat(o);
  const red = mul(skin, [1.02, .66, .60]), AO = [.62, .36, .32], ao = (c, k) => mul(c, AO.map(v => lerp(1, v * .55, clamp(k))));
  const hairY = x => o.hairline(Math.abs(S.theta(x, 150)));
  const beardLine = curve([[0, 55], [14, 55], [22, 47], [34, 46], [48, 55], [58, 74], [66, 98], [76, 112]]);
  const auxOf = (x, y, z) => { const a = Math.abs(x), f = smooth(0, 40, z); let b = smooth(beardLine(a) + 5, beardLine(a) - 6, y) * smooth(-30, 10, z) * (1 - .75 * G(a - 14, 7) * G(y - 28, 9)) * (y < 3 ? .7 : 1); if (y > 52 && a < 20) b *= .4; return [0, 0, b, f * clamp(.9 * G(a, 15) * G(y - 76, 16) + .8 * G(a, 34) * G(y - 148, 18) + .4 * G(a - 46, 12) * G(y - 82, 9) + .35 * G(a, 12) * G(y - 11, 8))]; };
  // painted by blood and shadow: the same function for skull, lids and lips so no seam can show
  const tone = (x, y1, z) => { const y = S.nY(y1), a = Math.abs(x), f = smooth(5, 40, z); let c = skin;
    c = mixc(c, red, f * (old ? .34 : .5) * clamp(.95 * G(a, 13) * G(y - 69, 9) + .75 * G(a - 46, 15) * G(y - 69, 10) + .3 * G(a, 12) * G(y - 10, 9) + .35 * G(a - 35, 22) * G(y - 82, 8)));
    c = mixc(c, mul(skin, [.97, 1.0, .86]), f * .5 * smooth(125, 150, y)); c = old ? mixc(c, mul(skin, [.60, .47, .52]), f * .75 * G(a - 34, 20) * G(y - 78, 9)) : mixc(c, mul(skin, [.78, .64, .66]), f * .25 * G(a - 27, 15) * G(y - 78, 6));
    let k = 1.35 * G(a - 6.8, 3.5) * G(y - 60, 2.3) + .30 * G(a, 15) * G(y - 57, 3.4) + .42 * G(a - 13, 7) * G(y - 110, 11) + .3 * G(a - 34, 22) * G(y - 122, 4) + .22 * G(a, 14) * G(y - 23.5, 3.5) + (old ? .12 : .07) * G(a - 15.5 - (67 - y) * .47, 2) * smooth(34, 42, y) * smooth(70, 64, y); k *= f;
    k += .4 * smooth(6, -4, y); if (z > 0) k += .45 * smooth(-26, 4, y - hairY(x)) * smooth(60, 90, y) * (old ? 1 : .5); k += .4 * smooth(66, 75, a) * smooth(30, -5, z) * smooth(140, 100, y); c = ao(c, k); return old || z < 0 ? c : mixc(c, [.016, .014, .015], .9 * smooth(-1, 9, y1 - hairY(x)) * smooth(120, 150, y1)); };
  // ----- skull -----
  const E = S.E, eyeR = [31.5, 34], mC = [0, 39.5], mR = [37, 22];
  const inHole = (x, y, z) => z > 20 && (((Math.abs(x) - E.x) / eyeR[0]) ** 2 + ((y - E.y) / eyeR[1]) ** 2 < .86 || ((x - mC[0]) / mR[0]) ** 2 + ((y - mC[1]) / mR[1]) ** 2 < .86);
  const H = new Buf(), NT = 360, NY = 170, R = [], hole = [];
  for (let j = 0; j <= NY; j++) { const u = j / NY, y = clamp(-4 + 230 * lerp(u, (1 - Math.cos(PI * u)) / 2, .22), -3.99999, 225.99), r = [];
    for (let i = 0; i <= NT; i++) { const q = i / NT * 2 - 1, th = PI * Math.sign(q) * Math.pow(Math.abs(q), 1.2), p = S.at(th, y); r.push(H.v(p, S.nor(th, y), tone(...p), [0, 0], auxOf(...p))); hole.push(inHole(...p)); } R.push(r); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NT; i++) { const a = R[j][i], b = R[j][i + 1], c = R[j + 1][i + 1], d = R[j + 1][i]; if (hole[a] && hole[b] && hole[c] && hole[d]) continue; H.i.push(a, b, c, a, c, d); }
  const nSkull = H.p.length / 3, body = col(o.bodySkin);
  // neck: the two cords run from behind the ears to the throat, and the floor of the jaw slopes into it
  { const g = [], NA = 96, sk = []; for (let j = 0; j <= 26; j++) { const y = lerp(-36, 74, j / 26), r = [], q = []; for (let i = 0; i < NA; i++) { const a = i / NA * PI * 2 - PI, A = Math.abs(a), k = o.neck * lerp(.66, 1, smooth(14, 44, y)), v = clamp((y + 36) / 100), cord = lerp(.55, 1.85, Math.pow(v, .8)), m = 0 * ((old ? 4.6 : 3.4) * G(A - cord, .17) - (old ? 3 : 1.6) * G(A - cord + .36, .2) + (old ? 3 : 2) * G(A, .16) * G(y + 16, 8)), fl = 8 * smooth(-4, 10, y) * Math.max(0, Math.cos(a)) ** 1.5; r.push([Math.sin(a) * (k + m), y, Math.cos(a) * (k + m) * .96 - 13 + fl]); q.push(clamp(.35 * smooth(-26, 6, y) * Math.max(.4, Math.cos(a)) + .3 * G(A - cord + .36, .2))); } g.push(r); sk.push(q); }
    H.grid(g, true, (j, i, p) => [p[0], 0, p[2] + 13], (j, i, p) => ao(mixc(body, skin, smooth(-16, 4, p[1])), sk[j][i]), null, (j, i, p) => [0, 0, .5 * smooth(-10, 4, p[1]) * smooth(10, 50, p[2]), 0]); }
  // ears: helix, antihelix, bowl, tragus and lobe on one relief, front edge sunk into the skull
  for (const s of [1, -1]) {
    const ax = nrm([s * .46, 0, -.89]), up = nrm([0, 1, -.2]), out = nrm([s * .89, 0, .46]), c0 = add(add(S.at(s * 1.72, 96), ax, 8.5), out, -1), NR = 26, NA = 72, g = [], K = [];
    for (let j = 0; j <= NR + 3; j++) { const row = [], kr = []; for (let i = 0; i < NA; i++) { const a = i / NA * PI * 2, cu = Math.cos(a), sv = Math.sin(a), r = Math.min(1, j / NR), over = Math.max(0, j - NR), rx = 15.5 * (1 + .20 * sv) * (cu < 0 ? .86 : 1), ry = sv > 0 ? 29 : 28, u = r * cu, v = r * sv, back = smooth(-.55, .15, cu), lobe = smooth(-.55, -.8, v);
      let h = 5.6 * G(r - .90, .085) * (1 - lobe) * Math.max(back, smooth(.2, .6, sv)) - 1.2 * G(r - .74, .07) * back * (1 - lobe); h += 5 * G(Math.hypot(u - .08, (v - .02) * .92) - .55, .1) * smooth(-.1, .35, u) * smooth(-.75, -.4, v) + 2.6 * G(v - .5 - .3 * u, .09) * smooth(-.35, 0, u) * smooth(.75, .4, r);
      h -= 7 * G(u + .12, .34) * G(v + .08, .36); h += 5.5 * G(u + .74, .16) * G(v + .06, .15) + 2.6 * G(u - .02, .2) * G(v + .5, .12) + 3 * lobe * G(u - .02, .5); h += 6.5 * r * (cu > 0 ? cu : .35 * cu); h -= 9 * smooth(-.6, -.98, u); if (over) h -= over * over * 1.5;
      row.push(add(add(add(c0, ax, rx * u * (1 - .03 * over)), up, ry * v * (1 - .02 * over)), out, h)); kr.push(clamp(.95 * G(u + .12, .3) * G(v + .08, .33) + .45 * G(r - .74, .06) * back * (1 - lobe) + over * .2)); } g.push(row); K.push(kr); }
    const earC = mixc(skin, red, old ? .3 : .34); H.grid(g, true, out, (j, i) => ao(earC, K[j][i]), null, () => [0, 0, 0, .25]);
  }
  const hg = H.geo(), rest = hg.attributes.position.array.slice(), head = new THREE.Mesh(hg, mySkin); head.frustumCulled = false; root.add(head);
  { const g = new THREE.BufferGeometry(), a = rest.slice(), n = hg.attributes.normal.array; for (let i = 0; i < a.length; i++) a[i] -= n[i] * .0045; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(hg.index); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); q.castShadow = true; q.frustumCulled = false; q.userData.proxy = 1; root.add(q); }
  // ----- expression parts (rebuilt by setExpr) -----
  const M = (mat, z = 0) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.renderOrder = z; root.add(m); return m; };
  const eMat = eyeMat(o), mouthMat = toon({ color: '#ffffff', vertexColors: true, rim: 0, rough: .22, side: THREE.DoubleSide }), mSkin = M(mySkin), mEye = M(eMat), mIn = M(mouthMat), mHair = M(hairMat({ spec: old ? .10 : .05, second: old ? .16 : .04, cool: old ? 0 : .7, rim: old ? .1 : .03, back: 0, bounce: o.bounce })), mWet = M(wetMat(), 4);
  mouthMat.userData.uShade.value.setRGB(...o.bounce);
  let jaw = 0, last = '';
  const P = (x, y, lift = 0) => { const p = S.front(x, y), n = S.frontN(x, y), w = jawW(y, p[2]) * jaw; return [[p[0] + n[0] * lift, y + n[1] * lift - 11 * w, p[2] + n[2] * lift - 4 * w], n]; };
  const path = k => { const X = curve(k.map((p, i) => [i, p[0]])), Y = curve(k.map((p, i) => [i, p[1]])); return t => { const q = clamp(t) * (k.length - 1); return [X(q), Y(q)]; }; };
  // skin between a moving opening and a fixed outer ellipse; info(d, t, k, top) -> { h: lift mm, c: colour, x: aux }
  const patch = (B, loop, c0, r0, K, pw, info) => { const G0 = [], I0 = [], N0 = [];
    for (let j = 0; j <= K; j++) { const k = Math.pow(j / K, pw), row = [], ir = [], nr = []; for (const q of loop) { const x = lerp(q[0], c0[0] + r0[0] * Math.cos(q[2]), k), y = lerp(q[1], c0[1] + r0[1] * Math.sin(q[2]), k), [p, n] = P(x, y), f = info(Math.hypot(x - q[0], y - q[1]), q[4], k, q[3], x, y, p); row.push(add(p, [n[0] * .5, n[1] * .5, Math.max(.4, n[2])], f.h)); ir.push(f); nr.push(n); } G0.push(row); I0.push(ir); N0.push(nr); }
    // normals from the grid, handed over to the analytic surface at the outer edge
    const m = loop.length, R = G0.map((r, j) => r.map((p, i) => { let n = nrm(cross(add(r[(i + 1) % m], r[(i + m - 1) % m], -1), add(G0[Math.min(K, j + 1)][i], G0[Math.max(0, j - 1)][i], -1))); const b = N0[j][i]; if (!(Math.hypot(...n) > .5)) n = b; if (dot(n, b) < 0) n = mul(n, -1); n = nrm(mixc(n, b, smooth(.62, .93, j / K))); const f = I0[j][i]; return B.v(p, n, f.c, [0, 0], f.x); })); B.rows(R, true); return G0; };

  function setExpr(e = {}) {
    e = { brow: 0, eye: 1, mouth: 'closed', gaze: [0, 0], glow: 0, tears: 0, ...e }; const key = JSON.stringify(e, (k, v) => typeof v === 'number' ? Math.round(v * 250) / 250 : v); if (key === last) return; last = key;
    const wts = typeof e.mouth === 'string' ? { [e.mouth]: 1 } : e.mouth, m = {}; let sum = 0; for (const k in wts) sum += wts[k]; for (const f of Object.keys(MOUTH.closed)) { m[f] = 0; for (const k in wts) m[f] += (MOUTH[k] || MOUTH.closed)[f] * wts[k] / (sum || 1); }
    const sad = clamp(e.brow), ang = clamp(-e.brow), cry = clamp(e.tears * 1.4), smile = (wts.smile || 0) / (sum || 1), ey = clamp(e.eye, 0, 1.3), open = (ey > 1 ? 1 + (ey - 1) * .3 * (1 - ang) : old ? ey : Math.pow(ey, .55)) * (old ? .86 : 1), wide = smooth(.12, .5, open); if (cry && !m.teeth && m.j < .4 && !smile) { m.c = lerp(m.c, -3.6, cry); m.hw = lerp(m.hw, 22, cry); }
    if (m.j !== jaw) { jaw = m.j; const a = hg.attributes.position.array; for (let i = 0; i < nSkull; i++) { const w = jawW(rest[i * 3 + 1] * 1000, rest[i * 3 + 2] * 1000) * jaw * MM; a[i * 3 + 1] = rest[i * 3 + 1] - 11 * w; a[i * 3 + 2] = rest[i * 3 + 2] - 4 * w; } hg.attributes.position.needsUpdate = true; }
    const B = new Buf(), D = new Buf(), I = new Buf(), T = new Buf(), Hr = new Strands(), N = 44, shock = smooth(1.02, 1.3, ey) * (1 - .8 * ang), jj = r => (r() - .5) * 2, U0 = mySkin.userData.U;
    U0.uAng.value = ang; U0.uSad.value = sad; U0.uCry.value = cry; eMat.userData.U.uRed.value = Math.max(cry, old ? .35 : .1); eMat.userData.U.uGlow.value = e.glow;
    for (const s of [1, -1]) {
      // ----- lid curves in (|x|, y) -----
      const as = s > 0 ? .35 : -.35, a = [12.6, 95.4 - ang * .8], b = [60.4, (old ? 97.4 : 102.6) - sad * 1.6 + ang * 1.2 + as], X = t => lerp(a[0], b[0], t), base = t => lerp(a[1], b[1], t);
      const low = t => base(t) - (14.6 - smile * 5 - ang * 1.6 - cry * .8) * sp(Math.pow(t, 1.18), .68), top1 = t => base(t) + (24.5 - ang * 5.5 + as) * sp(Math.pow(t, .84), .58) - ang * 9 * (1 - t) * sp(t, .5) - (sad * 2.4 + (old ? 3 : 0)) * t * sp(t, .5), shut = t => lerp(low(t), base(t), .10 + smile * .35), up = t => shut(t) + (top1(t) - shut(t)) * open;
      const loop = []; for (let i = 0; i <= N; i++) { const t = i / N; loop.push([s * X(t), Math.max(up(t), low(t) + .02), s > 0 ? PI * (1 - t) : PI * t, 1, t]); } for (let i = N - 1; i > 0; i--) { const t = i / N; loop.push([s * X(t), low(t), s > 0 ? -PI * (1 - t) : -PI * t, 0, t]); }
      const dc = lerp(10, old ? 3 : 4.2, clamp(open)), G0 = patch(B, loop, [s * E.x, E.y], eyeR, 28, 1.35, (d, t, k, top, x, y, p) => { const f = 1 - smooth(.55, 1, k), w = sp(t, .45); let c = tone(x, y, p[2]), h = 0;
        if (top) { h = f * w * wide * (-1.0 * G(d - dc, 1.15) + (old ? 2.2 : 1.35) * G(d - dc - 3.2, 2.6)); c = ao(c, f * w * .55 * G(d - dc, 1.3) * wide + .5 * G(d, .9)); if (!old) c = mixc(c, [.010, .006, .006], .95 * smooth(lerp(1.2, 3.1 * lerp(.6, 1.15, t), wide), .5, d) * smooth(.02, .22, t)); c = mixc(c, mul(c, [.86, .72, .70]), f * .5 * smooth(dc, 0, d)); } else { h = f * w * wide * ((old ? .75 : .6) * G(d - 2.4, 1.8) - (old ? .5 : .12) * G(d - 5.8, 1.5)); c = ao(c, f * w * wide * (old ? .16 : .05) * G(d - 5.8, 1.8)); c = mixc(c, red, (1 - k) * .3 * wide + .3 * cry * G(d, 5)); }
        c = ao(c, .25 * (G(t, .07) + G(t - 1, .05)) * G(d, 2.4)); return { h, c, x: [0, wide * .55 * G(d, .55) + (top ? 0 : .30 * cry * G(d, 7)), 0, .25] }; });
      // lid margin: a wet pink rim that turns in to the eyeball
      { const edge = G0[0], ball = loop.map(q => { const y = q[1] + (q[3] ? .25 : -.25); return [q[0], y, S.ell(q[0], y, 0) - .15]; }), md = edge.map((p, i) => { const q = add(mul(p, .45), ball[i], .55); q[1] += loop[i][3] ? .5 : -.35; return q; }), dp = ball.map((p, i) => [p[0], p[1] + (loop[i][3] ? 3 : -3), p[2] - 9]); const dq = ball.map(p => [lerp(p[0], s * E.x, .15), lerp(p[1], E.y, .1), p[2] - 34]); B.grid([edge, md, ball, dp, dq], true, (j, i) => [0, loop[i][3] ? -.8 : .8, .7], (j, i) => j > 2 ? [.010, .002, .002] : ao(mixc(mul(skin, j > 1 ? .25 : 1), col(old ? '#8a4a44' : '#b8584c'), (j > 1 ? .12 : .72) * wide), (loop[i][3] ? .75 : .22) + (j > 1 ? .5 : 0) + (j > 2 ? 1 : 0)), null, j => [0, j < 2 ? wide : 0, 0, 0]);
        if (open > .25) { const cx = 13.9, cy = (low(.07) + up(.07)) / 2, cz = S.ell(cx, cy, 0) + .2, h = Math.min(2, (up(.07) - low(.07)) * .55 + .3), g = []; for (let j = 0; j <= 8; j++) { const v = j / 8 * PI; g.push(Array.from({ length: 14 }, (_, i) => { const u = i / 14 * PI * 2; return [s * (cx + Math.cos(v) * 3.4), cy + Math.sin(v) * Math.cos(u) * h, cz - .5 + Math.sin(v) * Math.sin(u) * 1.2]; })); } B.grid(g, true, (j, i, p) => [p[0] - s * cx, p[1] - cy, p[2] - cz], () => ao(mixc(skin, col('#b0605a'), .6), .3), null, () => [0, .5, 0, 0]); } }
      // eyeball
      const ic = [E.x + s * clamp(e.gaze[0], -1, 1) * 8.5 - 5, 102 + clamp(e.gaze[1], -1, 1) * 5.5 + shock * .6 - ang];
      { const g = [], Uv = []; for (let j = 0; j <= 30; j++) { const r = [], ur = []; for (let i = 0; i <= 40; i++) { let x = lerp(5, 66, i / 40), y = lerp(72, 131, j / 30); const q = Math.hypot((x - E.x) / (x < E.x ? 44 : E.a), (y - E.y) / E.b); if (q > .97) { x = E.x + (x - E.x) * .97 / q; y = E.y + (y - E.y) * .97 / q; } const cr = Math.hypot(x - ic[0], y - ic[1]) / (o.ir * 1.05); r.push([s * x, y, S.ell(x, y, 0) + 1.2 * Math.sqrt(Math.max(0, 1 - cr * cr))]); ur.push([s * (x - ic[0]), y - ic[1]]); } g.push(r); Uv.push(ur); }
        I.grid(g, false, [0, 0, 1], (j, i, p) => { const ax = Math.abs(p[0]), t = clamp((ax - a[0]) / (b[0] - a[0])), y = p[1], k = lerp(.16, 1, smooth(-.3, 8.5, up(t) - y)) * lerp(.5, 1, smooth(-.2, 3.6, y - low(t))) * lerp(.45, 1, sp(t, .55)); return mixc([k, k, k], [.62, .22, .18], .8 * G(ax - a[0] - 1.4, 2.8)); }, (j, i) => Uv[j][i]); }
      // moist line resting on the lower lid; it swells into a pool when he cries
      if (open > .25) { const n = 30, w = lerp(.5, 1.4, cry), g = [0, 1, 2, 3, 4].map(j => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(.05, .97, i / n), f = j / 4, y = low(t) - .35 + f * w * 1.5 * sp(t, .4), x = X(t); return [s * x, y, lerp(S.ell(x, low(t), 2.2), S.ell(x, y, 0), f) + .3 + .55 * w * Math.sin(PI * f)]; })); T.grid(g, false, [0, .4, 1], () => [.75, 1, 1]); }
      // ----- lashes: rooted on the lid edge, fanned and curved, clumped in twos and threes -----
      { const r = rng(s > 0 ? 311 : 313), lc = old ? col('#4a4442') : col('#0d0807'), nU = old ? 70 : 170, nL = open < .25 ? 0 : old ? 30 : 60;
        for (let i = 0; i < nU + nL; i++) { const top = i < nU, t = top ? lerp(.05, .985, (i + r() * .8) / nU) : lerp(.16, .95, (i - nU + r()) / nL), cl = Math.round(t * 26) / 26, x = X(t), y = top ? Math.max(up(t), low(t) + .1) : low(t), z = S.ell(x, y, 2.2) + .1, fan = (cl - .42) * 1.5 + jj(r) * .10, L = (top ? lerp(4, 8.5, smooth(0, .75, t)) * lerp(.6, 1, wide) * (t > .96 ? .8 : 1) : 3.2) * (.72 + .45 * r()) * (old ? .7 : 1), dy = top ? lerp(-.5, -.02, clamp(open)) : -.62, pts = []; for (let k = 0; k <= 5; k++) { const q = k / 5; pts.push([s * (x + fan * L * q * (.7 + .3 * q)), y + L * (dy * q + (top ? .55 : -.05) * q * q), z + L * (top ? 1.05 * q - .25 * q * q : .86 * q - .30 * q * q)]); } Hr.add(pts, [0, .5, .86], top ? .27 : .13, lc, { rand: r() * .6, tip: .08 }); } }
      // ----- brow: single hairs following the real growth direction, notched by an old cut (the same notch on both heads) -----
      const dy = (old ? -1 : 0) + shock * 3 + as * 1.4, bp = path(old ? [[11 - ang * 1.8, 126.5 - ang * 6 + sad * 6 + dy], [26, 131 - ang * 3.6 + sad * 3 + dy], [46, 134 + ang * .6 - sad * 3 + dy], [63.5, 125 + ang * 2.6 - sad * 6 + dy]] : [[10.5 - ang * 1.5, 123.5 - ang * 6 + sad * 7 + dy], [27, 128 - ang * 2.8 + sad * 3.5 + dy], [47, 132 + ang * .8 - sad * 2.5 + dy], [66, 129.5 + ang * 3 - sad * 6 + dy]]), bw = t => lerp(old ? 4.5 : 4.9, old ? 3.4 : 3.8, t) * smooth(-.12, .16, t) * Math.pow(1 - smooth(.5, 1, t) * .92, .9);
      { const r = rng(s > 0 ? 41 : 43), n = old ? 480 : 760; for (let i = 0; i < n; i++) { const t = Math.pow(r(), .92), v = jj(r), q = bp(t), q2 = bp(Math.min(1, t + .03)), tg = nrm([q2[0] - q[0] + 1e-4, q2[1] - q[1], 0]); if (s > 0 && Math.abs(t - .60 - v * .03) < .026) continue; const w = bw(t), up0 = lerp(1.45, .12, smooth(0, .42, t)) - v * lerp(.25, .75, t) + jj(r) * .16, ca = Math.cos(up0), sa = Math.sin(up0), d = [tg[0] * ca - tg[1] * sa, tg[0] * sa + tg[1] * ca], L = lerp(6, 9, smooth(0, .4, t)) * lerp(1, .7, smooth(.7, 1, t)) * (.7 + .5 * r()) * (old ? 1.15 : 1), x0 = q[0] - tg[1] * v * w, y0 = q[1] + tg[0] * v * w - .6, pts = [], ns = [];
          for (let k = 0; k <= 4; k++) { const f = k / 4, [p, nn] = P(s * (x0 + d[0] * L * f), y0 + d[1] * L * f - .10 * L * f * f, .15 + (old ? 2 : 1.15) * Math.sin(f * 2.2) * (.6 + .6 * (i % 7) / 7)); pts.push(p); ns.push(nn); } const g = r(); Hr.add(pts, ns, old ? .16 : .17, old ? mixc(col('#8b8580'), col('#cfc9c2'), g) : mixc(col('#070506'), col('#120d0c'), g), { rand: r(), tip: .12 }); } }
      // ----- tears: runnels of clear water that gather in a drop -----
      if (e.tears > .02) { const k = e.tears; for (const [x0, x1, y1, w, d] of [[33, 38, 28, 1.75, 0], [50, 55, 48, 1.25, .3], [20, 24, 58, 1.05, .5]]) { const q = clamp((k - d) / (1 - d)); if (q <= 0) continue; const t0 = (x0 - a[0]) / (b[0] - a[0]), yt = low(t0) - .3, ye = lerp(yt, y1 + as * 6, q), len = yt - ye, n = Math.max(12, Math.round(len / 1.1)), g = [], fade = [];
          for (let i = 0; i <= n; i++) { const f = i / n, y = lerp(yt, ye, f), v = (yt - y) / (yt - y1), x = lerp(x0, x1, v) + 1.3 * Math.sin(v * 6 + x0) * v + .5 * Math.sin(v * 17 + x0), dn = (y - ye) / (w * 2.6), drop = dn < 1 ? Math.sqrt(Math.max(0, 1 - (1 - dn) ** 2)) * 1.25 : lerp(1.25, .62, smooth(1, 2.6, dn)), hw = w * drop * (.82 + .25 * Math.sin(y * .9 + x0) * smooth(2, 6, dn)) + .02, hh = w * .55 * drop; g.push(Array.from({ length: 9 }, (_, c) => { const u = c / 4 - 1; return P(s * (x + u * hw), y, .05 + hh * Math.sqrt(Math.max(0, 1 - u * u)))[0]; })); fade.push(dn < 3 ? 1 : .8); } T.grid(g, false, [0, 0, 1], j => [fade[j], 1, 1]); } }
    }
    // ----- mouth: two full lips that roll in to the opening -----
    const y0 = 41, tilt = .5, mx = t => lerp(-m.hw, m.hw, t), mid = t => { const q = 2 * t - 1; return y0 + tilt * q + m.c * q * q - .35 * m.c + (.5 * G(Math.abs(q) - .32, .2) - .9 * G(q, .16)) * (1 - q * q); }, mu = t => mid(t) + m.u * sp(t, m.p), ml = t => mid(t) - m.l * sp(t, m.p + .08), gap = m.u + m.l > .6;
    { const L = []; for (let i = 0; i <= N; i++) { const t = i / N; L.push([mx(t), mu(t) + .01, PI * (1 - t), 1, t]); } for (let i = N - 1; i > 0; i--) { const t = i / N; L.push([mx(t), ml(t), -PI * (1 - t), 0, t]); }
      const lipC = mixc(mul(skin, .8), col(o.lip), old ? .55 : .5), thin = lerp(1, .82, clamp(m.teeth)), G0 = patch(B, L, mC, mR, 30, 1.25, (d, t, k, top, x, y, p) => { const q = Math.abs(2 * t - 1), w = thin * (top ? (old ? 4.6 : 4.3) * sp(t, .62) * (1 - .16 * G(q, .13) + .10 * G(q - .26, .14)) : (old ? 6 : 5.8) * sp(t, .6)) + .25, u = d / w, f = 1 - smooth(.6, 1, k), th = sp(t, .4); let c = tone(x, y, p[2]);
        const h = f * (th * ((top ? 1.6 : 2.1) * (old ? .85 : 1) * (u < 1 ? Math.sin(PI * Math.pow(u, .72)) : 0) - 2.2 * G(u, .2) + .55 * G(u - 1.12, .16)) - 1.6 * G(q - 1.02, .09) * G(d, 4)); const lip = smooth(1.08, .86, u) * smooth(0, .25, th); c = mixc(c, mul(lipC, top ? .82 : 1), lip * .92); if (e.mo && !old && top) c = mixc(c, col('#120c0a'), .9 * smooth(1.02, 1.14, u) * (1 - smooth(4.4, 6.2, d - w)) * smooth(.5, 2, Math.abs(x))); c = ao(c, .95 * G(d, .7) + (top ? .18 : 0) * lip + .5 * G(q - 1.03, .07) * G(d, 2.6));
        const a = auxOf(x, y, p[2]); return { h, c, x: [lip, .03 * G(u - .35, .3) * lip * (old ? .4 : 1), a[2] * (1 - lip), a[3]] }; });
      if (gap) { // inside: gums, a curved row of separate teeth, tongue, darkness
        const cy = (mu(.5) + ml(.5)) / 2, dk = clamp((m.u + m.l) / 9, .3, 1), rows = [G0[0]]; for (const [k, d] of [[1.0, 2.5], [1.06, 7], [.9, 16], [.55, 26], [0, 30]]) rows.push(L.map((q, i) => { const e0 = G0[0][i]; return [e0[0] * k, lerp(cy - jaw * 4, e0[1], k), e0[2] - d]; })); D.grid(rows, true, (j, i) => [0, L[i][3] ? -.5 : .5, .8], j => mul(col('#6b1f1c'), [.55, .4, .22, .08, .02, .01][j]));
        const zf = P(0, mid(.5))[0][2] - 5.5, arch = x => zf - x * x * .021, tooth = (yr, ye, x0, w, k, up) => { const g = []; for (let j = 0; j <= 6; j++) { const f = j / 6; g.push(Array.from({ length: 8 }, (_, i) => { const u = i / 3.5 - 1, x = x0 + u * w * .495 * lerp(.86, 1, sp(f * .7 + .1, .5)), y = lerp(yr, ye, f) + (f > .8 ? (up ? 1 : -1) * .5 * u * u : 0); return [x, y, arch(x) + 1.1 * Math.sqrt(Math.max(0, 1 - u * u * .92)) - (f > .85 ? .5 : 0) - (up ? 0 : 1.3)]; })); } D.grid(g, false, [0, 0, 1], j => { const f = j / 6; return j === 0 ? mul(col('#8a3a36'), .8) : mul(col(old ? '#a08a68' : '#d8c8ae'), lerp(.5, 1, smooth(0, .4, f)) * lerp(1, .55, smooth(14, 26, Math.abs(x0))) * k); }); };
        const jd = jaw * 8.5; for (const sd of [1, -1]) { let xo = 0; [8.2, 6.4, 7.2, 6.6, 6.4].forEach((w, i) => { const x = sd * (xo + w / 2); xo += w; if (Math.abs(x) < m.hw - .5) { const t = (x / m.hw + 1) / 2, bite = m.teeth > .5 ? mid(t) - .2 : Math.max(mid(.5) + m.u * .1, mu(t) - 5.6); tooth(mu(t) + 4, bite + (i === 1 ? .5 : 0), x, w, .85 * dk, true); } }); xo = 0; for (let i = 0; i < 6; i++) { const w = 5.4, x = sd * (xo + w / 2); xo += w; if (Math.abs(x) < m.hw - .5) { const t = (x / m.hw + 1) / 2, e1 = m.teeth > .5 ? mid(t) - .4 - jd * .15 : ml(t) + 1.6 - jd; tooth(ml(t) - 4 - jd, e1, x, w, .85 * dk, false); } } }
        if (m.teeth < .5 && m.l > 3) { const g = []; for (let j = 0; j <= 8; j++) g.push(Array.from({ length: 20 }, (_, i) => { const q = i / 19 * PI, f = j / 8; return [Math.cos(q) * m.hw * .62 * (1 - .25 * f), ml(.5) - jd - 1.5 + Math.sin(q) * 5 - .8 * G(Math.cos(q), .15), arch(0) - 5 - f * 16]; })); D.grid(g, false, [0, .8, .4], j => mul(col('#8f3a36'), lerp(.5, .06, j / 8))); }
      }
      // moustache: combed out from the philtrum, longest at the corner
      { const r = rng(61), k = m.hw / 19.5, n = old ? 820 : 1350; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, t = Math.pow(r(), .85), v = r(), x = lerp(.7, 21 * lerp(1, k, .7), t), tq = clamp(.5 + x / m.hw / 2), lipTop = mu(tq) + (old ? 4.6 : 4.3) * sp(tq, .62), yy = Math.max(lipTop, y0 + 1.6 - 4.5 * smooth(16, 24, x)) + .4 + v * (old ? lerp(6.8, 5, t) : lerp(5.2, 3.9, t)) * (1 - .55 * smooth(.75, 1, t)), L = lerp(4, 8.5, smooth(0, .6, t)) * (.65 + .55 * r()) * (old ? 1.15 : .74), an = lerp(-1.05, -.40, smooth(0, .3, t)) + .34 * smooth(.55, 1, t) + jj(r) * .2, amp = .5 + .7 * r(), pts = [], ns = []; for (let q = 0; q <= 4; q++) { const f = q / 4, a = an + lerp(-.30, .30, smooth(.4, 1, t)) * f, [p, nn] = P(s * (x + Math.cos(a) * L * f), yy + Math.sin(a) * L * f, .1 + 1.7 * Math.sin(f * 1.9) * amp + 1.6 * f * smooth(3, 0, yy - lipTop) + (e.mo && !old ? 3.4 * (i * .618 % 1) * Math.sin(.25 + f * 2.5) * smooth(0, .12, t) : 0)); pts.push(p); ns.push(nn); } const g = r(); if (e.mo && !old) Hr.add(pts, ns.map((q, k) => nrm(cross(q, nrm(add(pts[Math.min(4, k + 1)], pts[Math.max(0, k - 1)], -1))))), .22, col('#080606'), { rand: .1, tip: .3 }); Hr.add(pts, ns, old ? .18 : .16, old ? mixc(col('#7d7772'), col('#cbc5be'), g) : mixc(col('#070506'), col('#120d0c'), g), { rand: r() * .7, tip: .15 }); } }
      // short growth on the jaw
      { const r = rng(77), n = old ? 2300 : 2200; for (let i = 0; i < n; i++) { const x = jj(r) * 62, y = 1 + r() * 62, a = Math.abs(x), z = S.front(x, y)[2], q1 = r(), q2 = r(), q3 = r(), q4 = r(); if (z < 14) continue; if (q1 > auxOf(x, y, z)[2] || (a < m.hw + 1 && y > ml(.5) - 9.5 && y < mu(.5) + 7)) continue; if (!old && q4 > .45) continue; const L = old ? 2.2 + 2.4 * q2 : .7 + .8 * q2, an = -1.35 + Math.sign(x) * .25 + (q3 - .5) * .8, pts = [], ns = []; for (let q = 0; q <= 2; q++) { const [p, nn] = P(x + Math.cos(an) * L * q / 2, y + Math.sin(an) * L * q / 2, .05 + (old ? .9 : .4) * q / 2); pts.push(p); ns.push(nn); } Hr.add(pts, ns, old ? .12 : .085, old ? mixc(col('#75706c'), col('#c9c4be'), q4) : col('#140c09'), { rand: q4, tip: .3 }); } }
    }
    B.geo(mSkin.geometry); D.geo(mIn.geometry); I.geo(mEye.geometry); T.geo(mWet.geometry); Hr.geo(mHair.geometry); mIn.visible = D.i.length > 0;
  }
  return { root, setExpr, S };
}

// ---------- head hair ----------
const NEUT = 'outgoingLight=vec3(.88,.94,1.06)*dot(outgoingLight,vec3(.34,.46,.20))*.7;';
function hairCap(S, thick, c, line, seed, bounce) { // hugging shell from the hairline back; its front edge breaks up into single hairs
  const B = new Buf(), R = [], NA = 220; for (let j = 0; j <= 40; j++) { const r = []; for (let i = 0; i <= NA; i++) { const th = lerp(-PI, PI, i / NA), l = line(Math.abs(th)), y = Math.min(225.9, lerp(l, 226, Math.sin(j / 40 * PI / 2))), p = S.at(th, y), n = S.geoN(th, y), d = y - l; r.push(B.v(add(p, n, thick * smooth(-2, 20, d) + .35), n, c, [th * 60, d])); } R.push(r); } B.rows(R);
  const m = toon({ color: '#ffffff', vertexColors: true, rough: .9, rim: .02 }); m.userData.uShade.value.setRGB(...bounce);
  m.userData.cap = 1; extendMat(m, 'cap' + seed, {}, { last: seed === 4 ? NEUT : '', vert: 'varying vec2 vC;', vmain: 'vC = uv;', head: 'varying vec2 vC;', color: `{ float u=vC.x+sin(vC.y*.09+vC.x*.05)*3.+vC.y*.12, w=fwidth(u); float k=n3(vec3(u*3.2,vC.y*.05,${seed}.)), b=n3(vec3(u*.35,vC.y*.03,3.)); if(vC.y<k*17.+b*9.+4.) discard; float f=clamp(1.6-w*1.2,0.,1.); diffuseColor.rgb*=mix(.8,.35+1.1*k,f)*(.6+.6*b); }` });
  const q = new THREE.Mesh(B.geo(), m); q.castShadow = true; return q;
}
function hairlineFuzz(St, S, line, n, seed, c0, c1, len, wd) { // fine new growth along the hairline, lying back over the cap
  const r = rng(seed); for (let i = 0; i < n; i++) { const th = (r() * 2 - 1) * 1.5, l = line(Math.abs(th)), y = l - 5 + Math.pow(r(), 1.3) * 26, L = len * (.5 + .8 * r()), sw = (th + .15) * .9 + .35 + (r() - .5) * .9, lf = 4 + 9 * r(), pts = [], ns = []; for (let k = 0; k <= 5; k++) { const f = k / 5, yy = Math.min(224, y + Math.cos(sw) * L * f), t2 = th + Math.sin(sw) * L * f / 85, p = S.at(t2, yy), nn = S.geoN(t2, yy); pts.push(add(p, nn, .2 + lf * smooth(0, 1, f))); ns.push(nn); } St.add(pts, ns, wd * (.6 + .5 * r()), mixc(c0, c1, r()), { rand: r(), tip: .2, ao: .8 }); }
}
const hairLine = curve([[0, 176], [.35, 175], [.65, 166], [.95, 142], [1.15, 114], [1.35, 119], [1.6, 126], [1.95, 118], [2.2, 72], [2.6, 48], [3.15, 42]]);

// one lock = a bundle: many fibres round a bent spine, gathering into several uneven fine points
function lockStrands(S, St, core, L, idx, n, c0, c1, id = 0) {
  const dirOf = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], O = S.O, D2 = PI / 180, d0 = dirOf(L.az * D2, L.el * D2), r0 = S.radius(d0), p0 = add(O, d0, r0 - 1), on = (az, el, h) => { const d = dirOf(az * D2, el * D2); return add(O, d, S.radius(d) + h); }, p1 = on(lerp(L.az, L.a1, .45), lerp(L.el, L.e1, .5), L.lift), p2 = on(L.a1, L.e1, L.l2 ?? L.lift), p3 = L.tip;
  const K = 16, bz = t => { const u = 1 - t; return p0.map((_, i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]); }, keep = (p, c) => { const d = add(p, O, -1), l = Math.hypot(...d), u = d.map(v => v / l), r = S.radius(u) + c; return l < r ? add(O, u, r) : p; };
  const ax = nrm(cross(add(p3, p0, -1), add(p0, O, -1))), cs = [];
  for (let j = 0; j <= K; j++) { const t = j / K, w = L.w * lerp(L.base ?? .75, 1, smooth(0, .3, t)) * (1 - .42 * t * t), T = Math.max(2, w * (L.th ?? .42) * .9), p = t < .1 ? bz(t) : keep(add(bz(t), ax, Math.sin(t * 5.4 + idx * 1.7) * L.w * .13 * smooth(.2, .8, t)), T * .5 + (L.gap ?? 3) * smooth(.1, .3, t)); cs.push({ t, w, T, p }); }
  cs.forEach((c, j) => { const tg = nrm(add(cs[Math.min(K, j + 1)].p, cs[Math.max(0, j - 1)].p, -1)), rd = nrm(add(c.p, O, -1)), rad = nrm(add(rd, tg, -dot(rd, tg))), sd = cross(tg, rad), tw = (L.tw || 0) * c.t; c.sx = nrm(add(mul(sd, Math.cos(tw)), rad, Math.sin(tw))); c.up = cross(c.sx, tg); if (dot(c.up, rad) < 0) c.up = mul(c.up, -1); c.rd = rd; });
  const smp = t => { const q = clamp(t) * K, i = Math.min(K - 1, Math.floor(q)), f = q - i, a = cs[i], b = cs[i + 1]; return { p: mixc(a.p, b.p, f), sx: mixc(a.sx, b.sx, f), up: mixc(a.up, b.up, f), rd: mixc(a.rd, b.rd, f), w: lerp(a.w, b.w, f), T: lerp(a.T, b.T, f) }; };
  const r = rng(700 + idx * 13), sub = Array.from({ length: Math.max(4, Math.round(L.w / 3.4)) }, () => { const a = r() * 6.283, q = Math.sqrt(r()) * .95; return [Math.cos(a) * q, Math.sin(a) * q * .8, (L.min ?? .66) + (1.02 - (L.min ?? .66)) * r(), r() * 6.28]; }), M = 12;
  for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()), u = Math.cos(a) * q, v = Math.sin(a) * q; let k = 0, bd = 9; sub.forEach((s, j) => { const d = Math.hypot(s[0] - u, (s[1] - v) * .7) + r() * .2; if (d < bd) { bd = d; k = j; } }); const s = sub[k], fly = r() < .06, f0 = L.root ? L.root * Math.pow(r(), 1.3) : 0, len = s[2] * (.78 + .24 * r()) * (fly ? 1.04 : 1), ph = r() * 6.28, pts = [], ns = [], aos = [];
    for (let j = 0; j <= M; j++) { const f = j / M, c = smp(lerp(f0, len, f)), g = smooth(.25, 1, f) * (fly ? .35 : .88), wob = (fly ? 5 : 1.0) * f, x = lerp(u, s[0], g) * c.w / 2 + Math.sin(f * 7 + ph) * wob + Math.sin(f * 4.5 + s[3]) * 2.8 * f, y = lerp(v, s[1], g) * c.T / 2 + Math.cos(f * 6 + ph * 2) * wob * .8 + Math.cos(f * 4 + s[3]) * 2 * f, p = add(add(c.p, c.sx, x), c.up, y); pts.push(p); ns.push(nrm(add(add(mul(c.rd, .75), c.sx, lerp(u, s[0], g) * .55 + (u - s[0]) * .5), c.up, .35 + v * .3))); aos.push(lerp(.30, 1, smooth(-.7, .7, v)) * lerp(.45, 1, smooth(0, .3, f))); }
    St.add(pts, ns, (fly ? .15 : .31) * (.7 + .6 * r()), mixc(c0, c1, r() * r()), { rand: r(), id, ao: aos, tip: .15 }); }
  if (core) { const rows = []; for (let j = 0; j <= K; j++) { const c = cs[j], k = .62 * smooth(.85, .4, c.t) * (L.root ? smooth(.12, .4, c.t) : 1) + .02; rows.push(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return add(add(c.p, c.sx, Math.cos(a) * c.w * .5 * k), c.up, Math.sin(a) * c.T * .4 * k - 1); })); } core.grid(rows, true, (j, i, p) => add(p, cs[j].p, -1)); }
}
function veerLocks() { // every lock runs over the scalp from the crown (az,el) to where it leaves the head (a1,e1), then flares to its tip: big overlapping layers
  const r = rng(21), L = [], j = k => (r() - .5) * 2 * k, D = PI / 180;
  const row = (azs, el, e1, out, up, w, gap, lift, th = .4) => azs.forEach((az, i) => { const a1 = az + j(7), dr = j(14), a = (a1 + dr) * D, e = e1 * D, R = 90 + gap, k = .8 + j(.25), v = up + j(10); L.push({ az, el: el + j(4), a1, e1, w: w * (1 + j(.15)), gap, lift, th, tw: j(.3), tip: [Math.sin(a) * (Math.cos(e) * R + out * k), 118 + Math.sin(e) * R + v, -8 + Math.cos(a) * (Math.cos(e) * R + out * k)] }); });
  const T = (az, el, a1, e1, tip, w, gap = 6, lift = 22, o = {}) => L.push({ az, el, a1, e1, tip, w, gap, lift, th: .38, ...o });
  row([122, 146, 168, 191, 214, 238], 14, -24, 16, -30, 46, 3, 11);
  row([98, 122, 147, 172, 196, 221, 246, 262], 42, -4, 38, -34, 60, 8, 23);
  row([84, 110, 136, 162, 188, 214, 240, 276], 62, 20, 44, -16, 64, 13, 32);
  row([70, 98, 127, 156, 186, 216, 246, 290], 78, 44, 44, 10, 64, 19, 40);
  row([62, 105, 150, 195, 240, 285], 84, 62, 38, 40, 58, 22, 46); T(180, 84, 180, 66, [6, 258, -104], 64, 14, 30, { base: 1.05 });
  // top front: swept up and back, uneven heights
  T(8, 72, 10, 76, [33, 308, 20], 66, 21, 48, { base: 1.1 }); T(-30, 68, -40, 66, [-68, 300, 20], 66, 21, 48, { base: 1.1 }); T(44, 66, 54, 62, [97, 290, 14], 66, 21, 48, { base: 1.1 }); T(-60, 62, -72, 54, [-126, 254, -6], 60, 19, 40, { base: 1.1 }); T(72, 62, 82, 52, [130, 246, -8], 60, 19, 40, { base: 1.1 });
  // hairline: a quiff rising off the forehead and falling back to both sides, so no bare edge shows
  for (const [az, el, a1, e1, tip, w] of [[-60, 15, -68, 44, [-99, 188, 14], 30], [-49, 22, -58, 52, [-90, 219, 30], 32], [-38, 27, -48, 58, [-74, 243, 40], 32], [-27, 30, -38, 62, [-57, 258, 46], 32], [-17, 32, -28, 64, [-36, 268, 54], 30], [-7, 33, -16, 66, [-14, 272, 60], 30], [3, 33, 8, 66, [10, 268, 66], 30], [13, 32, 22, 65, [33, 264, 60], 30], [23, 31, 34, 63, [54, 254, 52], 32], [34, 28, 45, 59, [70, 240, 44], 32], [46, 23, 56, 53, [87, 219, 32], 32], [58, 16, 66, 45, [99, 190, 16], 30]]) T(az, el, a1, e1, tip, w, 5, 20, { base: .9, th: .6, root: .34 });
  // sides: over the temples and the top of the ears, then sideburns lying flat
  T(72, 62, 78, 14, [106, 92, 26], 50, 8, 20, { min: .78 }); T(-72, 62, -78, 14, [-107, 88, 24], 50, 8, 20, { min: .78 }); T(88, 58, 94, 4, [110, 84, -22], 52, 8, 20); T(-88, 58, -94, 4, [-109, 80, -24], 52, 8, 20);
  T(70, 30, 72, -4, [80, 74, 16], 20, 1.2, 5); T(-70, 30, -72, -4, [-80, 77, 16], 20, 1.2, 5);
  // fringe: long locks swept out from a parting on his left, over the forehead and past the outer brows
  for (const [az, el, a1, e1, tip, w, lift, l2] of [[6, 66, -10, 30, [-24, 136, 112], 32, 36, 14], [-6, 66, -24, 25, [-50, 123, 104], 42, 38, 15], [-18, 65, -38, 20, [-74, 110, 86], 46, 36, 14], [-32, 63, -52, 14, [-92, 98, 58], 46, 32, 12], [-48, 60, -66, 8, [-101, 88, 34], 42, 28, 10], [-2, 72, -17, 36, [-40, 144, 116], 26, 44, 21], [-24, 72, -44, 26, [-86, 124, 82], 36, 43, 20], [18, 66, 30, 30, [43, 140, 108], 32, 36, 14], [30, 65, 45, 22, [71, 122, 90], 42, 34, 14], [44, 63, 58, 14, [92, 104, 58], 44, 30, 12], [56, 60, 68, 8, [101, 90, 32], 40, 26, 10], [36, 72, 50, 28, [88, 132, 74], 34, 42, 20]]) T(az, el, a1, e1, tip, w, 6, lift, { l2, th: .42, min: .84 });
  return L;
}
function veerHair(S) {
  const root = new THREE.Group(), c0 = col('#050507'), c1 = col('#0d0d12'), bounce = [.95, .97, 1.04]; root.add(hairCap(S, 6, col('#060608'), hairLine, 4, bounce));
  const uSt = { value: new THREE.Vector3(), glsl: 'vec3' }, mat = hairMat({ spec: .07, second: .07, warm: [.8, .88, 1], cool: .85, rim: .02, back: .03, bounce, uniforms: { uSt }, colorCode: 'if (vD.z > .5) { float f = vD.z < 1.5 ? uSt.x : vD.z < 2.5 ? uSt.y : uSt.z; float k = smoothstep(.0, -.10, vD.x - f + (vD.y - .5) * .30) * step(.001, f) * smoothstep(.04, .30, vD.x + (vD.y - .5) * .22) * smoothstep(.04, .14, fract(vD.y * 13.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.05, 1.04, 1.05) * (.75 + .4 * fract(vD.y * 7.)), k); }' });
  const St = new Strands(), core = new Buf(); veerLocks().forEach((l, i) => lockStrands(S, St, core, l, i, Math.round(l.w * 6.6), c0, c1)); hairlineFuzz(St, S, hairLine, 3000, 91, c0, c1, 34, .13);
  // the white streak: three locks laid over the fringe; the white front moves from root to tip
  const st = [{ az: 16, el: 78, a1: 26, e1: 30, l2: 22, min: .84, tip: [54, 128, 106], w: 25, gap: 14, lift: 46, th: .4, from: 0, to: .5 }, { az: 34, el: 76, a1: 40, e1: 62, tip: [100, 288, 40], w: 32, gap: 19, lift: 58, th: .4, from: .5, to: .85 }, { az: 32, el: 74, a1: 50, e1: 22, l2: 22, min: .8, tip: [82, 118, 74], w: 22, gap: 16, lift: 38, th: .4, from: .6, to: 1 }]; st.forEach((l, i) => lockStrands(S, St, null, l, 200 + i, 420, c0, c1, i + 1));
  const cm = new THREE.Mesh(core.geo(), extendMat(toon({ color: '#040405', rough: .95, rim: 0 }), 'hcore', {}, { last: NEUT })), m = new THREE.Mesh(St.geo(), mat); cm.castShadow = true; for (const q of [cm, m]) { q.frustumCulled = false; root.add(q); }
  const setStreak = k => uSt.value.set(...st.map(l => clamp((k - l.from) / (l.to - l.from)) * 1.25)); setStreak(.5); return { root, setStreak };
}

// ---------- public ----------
export const VEER_SKIN = '#e6bb9b', VEER_SHADE = '#d6b2ba', OLD_SKIN = '#978a83';
export function buildVeerHead(o = {}) {
  const f = buildFace({ old: false, skin: VEER_SKIN, bodySkin: '#dfb594', lip: '#a9705c', neck: 62, ir: 16.2, pupil: .34, bounce: [1.08, .96, .84], hairline: hairLine, iris: ['#241007', '#7a4722', '#c08a50'], ...o });
  const gold = toon({ color: '#d8a03c', metal: 1, rough: .28, rim: .3 }); for (const s of [1, -1]) { const q = f.S.at(s * 1.72, 96), m = new THREE.Mesh(new THREE.TorusGeometry(.0068, .0011, 14, 40), gold); m.position.set((q[0] + s * 7.5) * MM, .0630, (q[2] - 5) * MM); m.rotation.y = s * .9; m.castShadow = true; f.root.add(m); }
  const h = veerHair(f.S); f.root.add(h.root); f.setExpr({}); const root = new THREE.Group(); f.root.scale.setScalar(1.07); f.root.position.set(0, -.002, .002); root.add(f.root); return { root, setExpr: f.setExpr, setStreak: h.setStreak };
}
export function buildOldHead() {
  const line = a => hairLine(a) + 7 * smooth(.7, 0, a), bounce = [1.06, .97, .86], f = buildFace({ old: true, skin: OLD_SKIN, bodySkin: '#7c8080', lip: '#7c4d47', neck: 48, ir: 13.6, pupil: .32, bounce, hairline: line, iris: ['#1c1009', '#54371f', '#a88350'] });
  const c0 = col('#77716c'), c1 = col('#c4beb6'); f.root.add(hairCap(f.S, 3, col('#8f8982'), line, 7, bounce)); const St = new Strands(); hairlineFuzz(St, f.S, line, 3600, 93, c0, c1, 40, .16); const m = new THREE.Mesh(St.geo(), hairMat({ spec: .10, second: .16, rim: .15, back: .2, bounce })); m.frustumCulled = false; f.root.add(m);
  f.setExpr({ brow: .5, eye: .8 }); return { root: f.root, setExpr: f.setExpr };
}
