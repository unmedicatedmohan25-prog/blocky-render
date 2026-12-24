// Hit effects as filmed elements: slashArc, sparks, shockwave, dashTrail, smoke, ash. Soft volumes, hot thin streaks, lit rock; no drawn shapes.
// Each returns { group, update(k, t) }; k = 0..1 over the life, invisible outside it. Vectors may be arrays or THREE.Vector3.
// Also the particle kit shared with fx_elements.js: Cards (instanced soft sprites), Strips (camera-facing ribbons), NX (noise + colour GLSL).
import { THREE, V, toon, mesh, rng, clamp, lerp, smooth } from './core.js';
const v3 = (a, d = [0, 0, 0]) => a?.isVector3 ? a.clone() : V(...(a || d));
const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k), INK = '#0b0714', WHITE = new THREE.Color('#ffffff');
const out = (x, p = 3) => 1 - Math.pow(1 - clamp(x), p), PI2 = Math.PI * 2;
export const palette = c => { const a = new THREE.Color(c), h = {}; a.getHSL(h); const deep = new THREE.Color().setHSL((h.h + (h.h < .5 ? -.05 : .05) + 1) % 1, Math.min(1, h.s * 1.1), h.l * .42); return { ink: C(INK), deep, mid: a.clone(), light: a.clone().lerp(WHITE, .3).multiplyScalar(1.02), hot: a.clone().lerp(WHITE, .82).multiplyScalar(1.3) }; };
export const GN = `float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n`;

// ---------- tileable noise texture: r, g = two independent fbm fields, b = ridged filaments, a = billows. Mipmapped, so detail never shimmers. ----------
export const NOISE_TEX = (() => {
  const S = 256, d = new Uint8Array(S * S * 4), lat = (n, seed) => { const r = rng(seed), a = new Float32Array(n * n * 2); for (let i = 0; i < n * n; i++) { const q = r() * PI2; a[i * 2] = Math.cos(q); a[i * 2 + 1] = Math.sin(q); } return a; };
  const per = (L, n, x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), g = (i, j, a, b) => { const k = ((Y + j) % n * n + (X + i) % n) * 2; return L[k] * a + L[k + 1] * b; }; return lerp(lerp(g(0, 0, fx, fy), g(1, 0, fx - 1, fy), u), lerp(g(0, 1, fx, fy - 1), g(1, 1, fx - 1, fy - 1), u), v) * 1.5; };
  const oct = [4, 8, 16, 32, 64], T = [11, 47, 83, 131].map(s => oct.map((n, i) => lat(n, s + i * 7)));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4; for (let c = 0; c < 4; c++) { let v = 0, a = 1, w = 0; for (let i = 0; i < 5; i++) { const n = oct[i], q = per(T[c][i], n, x / S * n, y / S * n); v += a * (c < 2 ? q : c === 2 ? 1 - 2.2 * Math.abs(q) : 2.2 * Math.abs(q) - .5); w += a; a *= .55; } d[o + c] = 255 * clamp(c < 2 ? .5 + v / w * 1.05 : .5 + v / w * .6); } }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
// moonD = world direction of the moon. bb(T) = fire colour for a temperature 0..1.3. gfade = soft meeting with the deck (y = 0).
export const NX = `uniform sampler2D nz; const vec3 moonD=vec3(-.3874,.7066,-.5926);
vec3 bb(float T){ T=clamp(T,0.,1.35); return vec3(2.5*pow(T,1.35),1.12*pow(T,2.9),.36*pow(T,5.4)); }
float gfade(float y){ return y>-1.?smoothstep(-.01,.16,y):1.; }
vec3 smokeLit(vec3 n,vec3 a,vec3 b,vec3 c){ float l=dot(n,moonD)*.5+.5; return mix(mix(a,b,smoothstep(.05,.6,l)),c,smoothstep(.5,1.,l)); }\n`;
const WPX = 'float wpx(float z){ return z/projectionMatrix[1][1]*2./1920.; }\n'; // metres per pixel (of 1920) at view depth z
const PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const uni = u => ({ nz: { value: NOISE_TEX }, uT: { value: 0 }, ...Object.fromEntries(Object.entries(u || {}).map(([k, x]) => [k, { value: x }])) });
const decl = u => Object.entries(u).map(([k, x]) => `uniform ${x?.isColor ? 'vec3' : 'float'} ${k};`).join(' ');
// fs sets `vec4 o` (premultiplied). depth > 0 adds an invisible pass that writes depth where alpha is above it, so the lens blur knows where the effect is.
function layers(group, geo, vs, head, fs, uniforms, order, depth) {
  const mk = z => { const m = new THREE.ShaderMaterial({ ...(z ? { depthWrite: true, colorWrite: false, transparent: true } : PRE), side: THREE.DoubleSide, uniforms, vertexShader: vs, fragmentShader: `${NX}${head} void main(){ vec4 o=vec4(0.); ${fs} ${z ? `if(max(o.a,max(o.r,o.b)*.3)<${z.toFixed(2)}) discard;` : 'if(o.a+o.r+o.g+o.b<.002) discard;'} gl_FragColor=o; }` }); const x = new THREE.Mesh(geo, m); x.frustumCulled = false; x.renderOrder = z ? 60 : order; group.add(x); };
  mk(0); if (depth) mk(depth);
}

// ---------- Cards: instanced soft sprites, stretched along a world vector ----------
// add(p, size, axis|null, color, alpha, s0..s3) ; axis = motion vector in metres. fs sees q (-1..1, +y = front), vC, vS, vY world height, vA = length / width
export const STREAK = 'float e=1.-q.y*q.y; float a=exp(-q.x*q.x*3.2)*(1.-q.x*q.x)*smoothstep(0.,.5,e)*vC.a; o=vec4(vC.rgb*a,a*vS.y);';
export const PUFF = `float r=length(q); if(r>1.) discard; float c=cos(vS.w),s=sin(vS.w); vec2 p=mat2(c,s,-s,c)*q; vec4 n=texture2D(nz,p*.16+vS.xx*vec2(1.,1.7)+uT*.012); vec4 m=texture2D(nz,p*.36+(n.rg-.5)*.22+vS.xx*3.1); float d=(1.-r*r)*1.1-(n.r*.55+m.a*.55)*(.55+.55*r)-vS.y; float a=smoothstep(0.,.75,d)*vC.a*gfade(vY);
  vec3 N=normalize(vRt*(q.x*.8+(m.r-.5)*2.2)+vUp*(q.y*.8+(m.g-.5)*2.2)+vFw*(.55+d*.5)); o=vec4(smokeLit(N,uA,uB,uC)*vC.rgb*(.72+.5*m.a)*a,a);`;
export class Cards {
  constructor(n, fs, { u = {}, order = 5, depth = 0, minPx = .7, near = [.12, .45] } = {}) {
    this.n = n; const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.b = ['iP', 'iV', 'iC', 'iS'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute(k, a); return a; }); this.group = new THREE.Group(); this.u = uni(u); this.i = 0;
    const vy = 'varying vec2 q; varying vec4 vC,vS; varying float vY,vA; varying vec3 vRt,vUp,vFw;';
    layers(this.group, g, `attribute vec4 iP,iV,iC,iS; ${vy} ${WPX} void main(){ vec4 w=modelMatrix*vec4(iP.xyz,1.); vec4 mv=viewMatrix*w; vec2 m0=mv.xy; float K=length(modelMatrix[0].xyz), S=iP.w*K, mn=wpx(-mv.z)*${minPx.toFixed(2)}; vC=iC; vC.a*=min(1.,S/max(mn,1e-6)); S=S>0.?max(S,mn):0.; vS=iS; q=position.xy; vec3 ax=mat3(viewMatrix)*mat3(modelMatrix)*iV.xyz; float L=length(ax.xy); vec2 d=L>1e-5?ax.xy/L:vec2(0.,1.); float H=S+.5*L; vA=H/max(S,1e-6);
      mv.xy+=(vec2(d.y,-d.x)*q.x*S+d*q.y*H); mv.z+=ax.z*.5*q.y; vRt=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x); vUp=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y); vFw=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z); vY=w.y+vRt.y*(mv.x-m0.x)+vUp.y*(mv.y-m0.y); vC.a*=smoothstep(${near[0].toFixed(2)},${near[1].toFixed(2)},-mv.z); gl_Position=projectionMatrix*mv; }`,
      `${vy} uniform float uT; ${decl(u)}`, fs, this.u, order, depth);
  }
  begin(t = 0) { this.i = 0; this.u.uT.value = t; }
  add(p, size, ax, c, a = 1, s0 = 0, s1 = 0, s2 = 0, s3 = 0) { const i = this.i; if (i >= this.n || !(size > 0) || !(a > 0)) return; this.i++; const o = i * 4, [P, X, K, S] = this.b; const q = P.array; q[o] = p.x; q[o + 1] = p.y; q[o + 2] = p.z; q[o + 3] = size; const v = X.array; if (ax) { v[o] = ax.x; v[o + 1] = ax.y; v[o + 2] = ax.z; } else v[o] = v[o + 1] = v[o + 2] = 0; const k = K.array; k[o] = c.r; k[o + 1] = c.g; k[o + 2] = c.b; k[o + 3] = a; const s = S.array; s[o] = s0; s[o + 1] = s1; s[o + 2] = s2; s[o + 3] = s3; }
  end() { this.geo.instanceCount = this.i; this.group.visible = this.i > 0; for (const a of this.b) a.needsUpdate = true; }
}
// ---------- Strips: ribbons that always face the camera. add(points, half widths, { seed, heat, dis, a, s0 }) ----------
// fs sees x (-1..1 across), s (metres along), tt (0..1 along), w (half width, m), vS = seed, heat, dissolve, alpha
export class Strips {
  constructor(maxV, fs, { u = {}, order = 6, depth = 0, minPx = .8 } = {}) {
    this.max = maxV; const g = this.geo = new THREE.BufferGeometry(), A = (k, n) => { const a = new THREE.BufferAttribute(new Float32Array(maxV * n), n); g.setAttribute(k, a); return a; }; this.P = A('position', 3); this.T = A('aT', 3); this.D = A('aD', 4); this.S = A('aS', 4); this.I = new THREE.BufferAttribute(new Uint32Array(maxV * 3), 1); g.setIndex(this.I);
    this.group = new THREE.Group(); this.u = uni(u); this.n = this.m = 0; const vy = 'varying vec4 vD,vS; varying float vZ,vY;';
    layers(this.group, g, `attribute vec3 aT; attribute vec4 aD,aS; ${vy} ${WPX} void main(){ vec4 w=modelMatrix*vec4(position,1.), mv=viewMatrix*w; vec3 T=mat3(viewMatrix)*mat3(modelMatrix)*aT; vec3 S=cross(T,normalize(mv.xyz)); float l=length(S); S=l>1e-6?S/l:vec3(1.,0.,0.); float mn=wpx(-mv.z)*${minPx.toFixed(2)}, W=aD.w*length(modelMatrix[0].xyz), k=W>0.?max(W,mn):0.; vS=aS; vS.w*=min(1.,W/mn)*smoothstep(.05,.35,-mv.z); vD=aD; vD.w=k; mv.xyz+=S*aD.x*k; vZ=-mv.z; vY=w.y; gl_Position=projectionMatrix*mv; }`,
      `${vy} uniform float uT; ${decl(u)}`, `float x=vD.x,s=vD.y,tt=vD.z,w=vD.w; ${fs}`, this.u, order, depth);
  }
  begin(t = 0) { this.n = this.m = 0; this.u.uT.value = t; }
  add(pts, wd, { seed = 0, heat = .5, dis = 0, a = 1, s0 = 0 } = {}) {
    const c = pts.length, b = this.n; if (c < 2 || b + c * 2 > this.max) return; const P = this.P.array, T = this.T.array, D = this.D.array, S = this.S.array, I = this.I.array; let s = s0;
    for (let i = 0; i < c; i++) { const p = pts[i], q = pts[Math.min(c - 1, i + 1)], r = pts[Math.max(0, i - 1)], x = q.x - r.x, y = q.y - r.y, z = q.z - r.z, l = Math.hypot(x, y, z) || 1; if (i) s += Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
      for (let j = 0; j < 2; j++) { const v = b + i * 2 + j; P[v * 3] = p.x; P[v * 3 + 1] = p.y; P[v * 3 + 2] = p.z; T[v * 3] = x / l; T[v * 3 + 1] = y / l; T[v * 3 + 2] = z / l; D[v * 4] = j ? 1 : -1; D[v * 4 + 1] = s; D[v * 4 + 2] = i / (c - 1); D[v * 4 + 3] = wd[i]; S[v * 4] = seed; S[v * 4 + 1] = heat; S[v * 4 + 2] = Array.isArray(dis) ? dis[i] : dis; S[v * 4 + 3] = a; } }
    let m = this.m; for (let i = 0; i < c - 1; i++) { const v = b + i * 2; I[m++] = v; I[m++] = v + 1; I[m++] = v + 2; I[m++] = v + 1; I[m++] = v + 3; I[m++] = v + 2; } this.m = m; this.n += c * 2;
  }
  end() { this.geo.setDrawRange(0, this.m); this.group.visible = this.m > 0; for (const a of [this.P, this.T, this.D, this.S, this.I]) { a.clearUpdateRanges(); a.addUpdateRange(0, a === this.I ? this.m : this.n * a.itemSize); a.needsUpdate = true; } }
}

// ---------- Tubes (kept for sword.js): the old nested painted shells are now soft light. Dark outline shells are dropped, dark cores become smoke. ----------
export class Tubes {
  constructor(n, rings, sides, layers) {
    this.n = n; this.rings = rings; this.sides = sides; this.group = new THREE.Group(); const c = n * rings * sides, g = this.geo = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array(c * 3); this.d = new Float32Array(c * 3); this.r = new Float32Array(c);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(this.d, 3)); g.setAttribute('aR', new THREE.BufferAttribute(this.r, 1));
    for (let i = 0; i < n; i++) for (let a = 0; a < rings - 1; a++) for (let j = 0; j < sides; j++) { const o = i * rings * sides, q = o + a * sides + j, w = o + a * sides + (j + 1) % sides; idx.push(q, w, q + sides, w, w + sides, q + sides); }
    g.setIndex(idx); const tame = x => { const k = C(x), l = .3 * k.r + .6 * k.g + .1 * k.b; return k.b > k.r ? k.lerp(new THREE.Color(l, l, l), .45) : k; }; const lum = x => { const k = C(x); return .3 * k.r + .6 * k.g + .1 * k.b; };
    layers.forEach((l, i) => {
      const dark = lum(l.lit || l.color) < .03; if (dark && !l.front) return; const last = i === layers.length - 1;
      const m = new THREE.ShaderMaterial({ ...PRE, side: THREE.FrontSide, uniforms: { px: { value: (l.px || 0) * .5 }, mul: { value: l.mul ?? 1 }, c1: { value: tame(l.color) }, c2: { value: tame(l.lit || l.color) }, nz: { value: NOISE_TEX }, al: { value: dark ? .5 : last ? .85 : .4 }, op: { value: dark ? 1 : last ? .6 : .25 } },
        vertexShader: `attribute vec3 aN; attribute float aR; uniform float px,mul; varying float vK; varying vec3 vL;\n${WPX}void main(){ vL=position; vec4 mv=modelViewMatrix*vec4(position,1.); float w=wpx(-mv.z); vec3 n=normalize(mat3(modelViewMatrix)*aN+1e-6); vK=dot(n,normalize(-mv.xyz)); mv.xyz+=n*(aR*mul+px*w*smoothstep(0.,2.*w,aR)); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: 'uniform vec3 c1,c2; uniform float al,op; uniform sampler2D nz; varying float vK; varying vec3 vL; void main(){ float k=clamp(vK,0.,1.); float a=al*k*k*smoothstep(.22,.72,texture2D(nz,vL.zy*1.7+vL.x).r*.5+texture2D(nz,vL.zy*4.3).b*.5+k*.12); gl_FragColor=vec4(mix(c1,c2,k*k)*a,a*op); }' });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4 + i; this.group.add(o);
    });
  }
  set(i, pts, rad) {
    const { rings: R, sides: S, p, d, r } = this, T = V(), N = V(), W = V(), q = V(); let o = i * R * S;
    for (let a = 0; a < R; a++) {
      T.copy(pts[Math.min(R - 1, a + 1)]).sub(pts[Math.max(0, a - 1)]); if (T.lengthSq() < 1e-12) T.set(0, 0, 1); T.normalize();
      if (!a) N.set(Math.abs(T.y) > .9 ? 1 : 0, Math.abs(T.y) > .9 ? 0 : 1, 0); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-8) { N.set(T.y, T.z, T.x); N.addScaledVector(T, -N.dot(T)); } N.normalize(); W.crossVectors(T, N);
      for (let j = 0; j < S; j++, o++) { const an = j / S * PI2; q.copy(N).multiplyScalar(Math.cos(an)).addScaledVector(W, Math.sin(an)); p[o * 3] = pts[a].x; p[o * 3 + 1] = pts[a].y; p[o * 3 + 2] = pts[a].z; d[o * 3] = q.x; d[o * 3 + 1] = q.y; d[o * 3 + 2] = q.z; r[o] = Math.max(0, rad[a]); }
    }
  }
  hide(i) { const c = this.rings * this.sides; this.r.fill(0, i * c, (i + 1) * c); this.p.fill(0, i * c * 3, (i + 1) * c * 3); }
  done() { for (const k of ['position', 'aN', 'aR']) this.geo.attributes[k].needsUpdate = true; }
}

// ---------- Puffs: soft lit smoke volumes. bite 0..1 erodes them away ----------
export class Puffs {
  constructor(n, cols, px = 4, det = 7, alpha = .5) { this.c = new Cards(n, PUFF, { u: { uA: C(cols[0]), uB: C(cols[1]), uC: C(cols[2]) }, order: 3, near: [.8, 2.8] }); this.group = this.c.group; this.L = Array.from({ length: n }, () => ({ p: V(), s: 0, r: 0, b: 0 })); this.al = alpha; }
  set(i, pos, s, rot = 0, bite = 0, ang = 0) { const l = this.L[i]; l.p.copy(pos); l.s = s; l.r = rot; l.b = clamp(bite); l.g = ang; }
  done(t = 0) { this.c.begin(t); this.L.forEach((l, i) => { if (l.s > 1e-4 && l.b < 1) this.c.add(l.p, l.s * 1.7, null, WHITE, this.al * Math.pow(1 - l.b, 1.2), i * .137 + (l.g || 0) * .05, l.b * .55, 0, l.r); }); this.c.end(); }
}
// stone dust: the asked colour pulled strongly to a neutral warm grey
const smokeCols = c => { const m = new THREE.Color(c), l = .3 * m.r + .55 * m.g + .15 * m.b, g = new THREE.Color(l * 1.04, l * .95, l * .95).lerp(m, .22); return [g.clone().multiplyScalar(.22), g.clone().multiplyScalar(.55), g.clone().lerp(new THREE.Color('#ffd2c4'), .25).multiplyScalar(1.05)]; };
const live = (group, f) => ({ group, update(k, t = 0) { group.visible = k > 0 && k < 1; if (group.visible) f(k, t); } });
const gridGeo = (nu, nv, f) => { const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
const sheet = (geo, fs, u, vs) => { const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: uni(u), vertexShader: vs || 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; ${NX}${decl(u)} void main(){ ${fs} }` })); o.frustumCulled = false; o.renderOrder = 2; return o; };

// ---------- sword smear: light dragged along the path of the edge, nearly all air ----------
// center, normal = plane of the cut; start = radians from "up" projected in that plane, or a direction vector; sweep = radians, + = right-handed about normal (|sweep| > 7 is read as degrees)
export function slashArc({ center, normal, start = 0, sweep = 2.6, radius = 1.2, width, color = '#ff5a3c', seed = 1 } = {}) {
  const c = v3(center), n = v3(normal, [0, 0, 1]).normalize(), P = palette(color); width = Math.min(width ?? radius * .38, radius * .9); if (Math.abs(sweep) > 7) { sweep *= Math.PI / 180; if (typeof start === 'number') start *= Math.PI / 180; }
  const num = typeof start === 'number', e = num ? V(0, 1, 0) : v3(start); e.addScaledVector(n, -e.dot(n)); if (e.lengthSq() < 1e-4) e.set(1, 0, 0).addScaledVector(n, -n.x); e.normalize(); if (num) e.applyAxisAngle(n, start);
  const f = V().crossVectors(n, e), group = new THREE.Group(), at = (a, r, h) => c.clone().addScaledVector(e, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r).addScaledVector(n, h);
  const geo = gridGeo(80, 6, (u, v) => at(u * sweep, radius - width * (1 - v), width * .3 * (1 - v) * (1 - v)).toArray());
  const S = sheet(geo, `float s=(v.x-tail)/max(.001,head-tail); if(s<0.||s>1.) discard; float in0=1.-v.y; float x=v.x*len;
    vec4 a1=texture2D(nz,vec2(x*.05+seed*.31,v.y*wid*1.6+seed*.17)), a2=texture2D(nz,vec2(x*.11+seed*.13,v.y*wid*4.5)); float fil=pow(a1.b,2.)*.7+pow(a2.r,3.)*2.2;
    float body=pow(s,2.2)*(1.-smoothstep(.93,1.,s))*exp(-in0*3.4)*fil; float edge=exp(-in0*wid/.009)*pow(s,1.4)*(1.-smoothstep(.97,1.,s))*(.4+a2.g); float k=(1.-rip); vec3 c=(mid*body*.75+hot*edge*.8)*k; gl_FragColor=vec4(c,(body*.30+edge*.5)*k);`, { mid: P.mid, hot: P.hot, head: 0, tail: 0, rip: 0, wid: width, len: Math.abs(sweep) * radius, seed });
  group.add(S);
  return live(group, k => { const h = out(k / .42, 2.6), ta = .97 * Math.pow(smooth(.12, 1, k), 1.1), u = S.material.uniforms; u.head.value = Math.max(.02, h); u.tail.value = Math.min(ta, h - .01); u.rip.value = smooth(.35, 1, k); });
}

// ---------- blade clash: a shower of tiny molten steel grains ----------
export function sparks({ pos, dir, n = 34, seed = 1, color = '#ffb02e', size = 1 } = {}) {
  const c = v3(pos), group = new THREE.Group(), r = rng(seed * 31 + 7), D = dir ? v3(dir).normalize() : null, N = n * 9, tint = new THREE.Color(color).lerp(new THREE.Color('#ffa23c'), .5);
  const T = new Strips(N * 10, 'float a=exp(-x*x*3.)*(1.-x*x)*vS.w*smoothstep(0.,.25,1.-tt)*pow(tt,.8); float q=vS.y-(1.-tt)*.35; o=vec4(bb(q*1.1)*uK*3.2*a,a*.55);', { u: { uK: tint.clone().multiplyScalar(1 / Math.max(tint.r, .01)).lerp(WHITE, .5) }, order: 9, depth: .1, minPx: .75 }); group.add(T.group);
  const F = new Cards(6, 'float r=length(q); if(r>1.) discard; float n=texture2D(nz,q*.11+vS.xx).r; float a=pow(1.-r,3.)*(.5+n)+.9*exp(-r*r*70.); o=vec4(vC.rgb*a*vC.a,a*vC.a*.25);', { order: 8 }); group.add(F.group);
  const M = new Puffs(5, [C('#1a1216'), C('#4a3c3c'), C('#8d7468')], 0, 0, .16); group.add(M.group); const ml = Array.from({ length: 5 }, () => [r() - .5, r(), r() - .5, r()]);
  const lobes = Array.from({ length: 5 }, () => { const z = r() * 2 - 1, a = r() * PI2, q = Math.sqrt(1 - z * z); return V(Math.cos(a) * q, z, Math.sin(a) * q); }); // grains leave in a few ragged jets, not evenly
  const L = Array.from({ length: N }, (_, i) => { const z = r() * 2 - 1, a = r() * PI2, q = Math.sqrt(1 - z * z), d = V(Math.cos(a) * q, z, Math.sin(a) * q); d.multiplyScalar(i % 3 ? .42 : 1).addScaledVector(lobes[i % 5], i % 3 ? .8 : .1); if (D) d.addScaledVector(D, .25 + r() * .5); d.normalize(); const slow = r(); return { d, v: (.5 + 8.5 * slow * slow * r() + 1.6 * r()) * size, w: (.0011 + .0026 * r() * r()) * (.7 + .3 * size), life: .3 + .7 * r(), h: .75 + .4 * r(), g: 1 + r(), j: r() < .12 ? (r() - .5) * 2.2 : 0, o: r() < .5 ? 0 : r() * .12 }; });
  const p = (l, k) => { const e = (1 - Math.exp(-3.4 * k)) / 3.4, o = c.clone().addScaledVector(l.d, l.v * e); o.y -= 1.35 * l.g * k * k * size; if (l.j && k > .15) { o.x += l.j * (k - .15) * .5; o.y += Math.abs(l.j) * (k - .15) * .3; } return o; };
  return live(group, (k, t) => {
    T.begin(t); L.forEach((l, i) => { const kk = k - l.o; if (kk <= 0) return; const q = kk / l.life; if (q >= 1) return; const dt = .038 * (1 - .4 * q), pts = [0, .35, .7, 1].map(u => p(l, Math.max(0, kk - dt * (1 - u)))), w = l.w * (1 - q * q * .6); T.add(pts, [w * .4, w * .8, w, w * .7], { seed: i, heat: l.h * (1.12 - .75 * q), a: (1 - q * q) * (.75 + .25 * Math.sin(i * 7 + t * 60)) }); }); T.end();
    F.begin(t); const s = k < .08 ? out(k / .08, 2) : 1 - smooth(.08, .6, k); if (s > .01) { F.add(c, .34 * size * (.6 + .4 * s), null, C('#ff9a4a', 1.1), s * .8, seed * .37, 0); F.add(c, .10 * size, null, C('#ffe2b8', 4), s, seed * .7, 0); } F.end();
    ml.forEach((m, i) => { const q = out(k / .7, 2); M.set(i, c.clone().add(V(m[0] * .35 * q, .05 + m[1] * .4 * q, m[2] * .35 * q).multiplyScalar(size)), (.07 + .16 * q) * size, m[3] * 6 + k, smooth(.1, 1, k), m[3] * 9); }); M.done(t);
  });
}

// a lit piece of broken stone
const rockGeo = r => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, a = V(r() * 9, r() * 9, r() * 9), sx = .6 + r() * .6, sy = .35 + r() * .5, pl = Array.from({ length: 5 }, () => [V(r() - .5, r() - .5, r() - .5).normalize(), .45 + r() * .3]), q = V(); for (let j = 0; j < p.count; j++) { q.fromBufferAttribute(p, j); for (const [n, d] of pl) { const e = q.dot(n) - d; if (e > 0) q.addScaledVector(n, -e); } const k = 1 + .12 * Math.sin(q.x * 9 + a.x) * Math.cos(q.z * 8 + a.y + q.y * 5); p.setXYZ(j, q.x * k * sx, q.y * k * sy, q.z * k); } g.computeVertexNormals(); return g; };

// ---------- ground shockwave: a low rolling ring of dust, grit and broken stone ----------
export function shockwave({ pos, radius = 2.2, color = '#ffd9a0', dark = false, seed = 1, rock = '#6b6480' } = {}) {
  const c = v3(pos), R = radius, group = new THREE.Group(); group.position.copy(c); const r = rng(seed * 17 + 3), tint = new THREE.Color(color);
  const base = dark ? [C('#040207'), C('#0d070d'), C('#3a1216')] : smokeCols(tint.clone().lerp(new THREE.Color('#8d8078'), .75)), N = 76, dust = new Puffs(N, base, 0, 0, dark ? .5 : .22); group.add(dust.group);
  const du = Array.from({ length: N }, (_, i) => ({ a: (i + r()) / N * PI2, u: r(), h: r(), g: r(), r: r(), s: .5 + r() * r() * 1.3, sp: .72 + .36 * r() }));
  // thin flash of light running over the floor
  const ring = sheet(gridGeo(120, 3, (u, h) => [Math.cos(u * PI2), h, Math.sin(u * PI2)]), `vec4 n=texture2D(nz,vec2(v.x*3.,v.y*.12+k*.3+seed*.1)); float e=smoothstep(0.,.75,v.y)*(1.-smoothstep(.8,1.,v.y)); float a=e*pow(n.b,2.2)*(1.-smoothstep(.05,.6,k)); gl_FragColor=vec4(col*a*.45,a*op*.5);`, { col: dark ? C('#ff2418', .8) : tint.clone().lerp(WHITE, .3), op: dark ? .7 : .2, k: 0, seed, r: 1, w: 1 }, 'uniform float r,w; varying vec2 v; void main(){ v=uv; float q=max(.0,r-w*(1.-position.y)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*q,.012,position.z*q,1.); }'); group.add(ring);
  // hairline cracks lying on the stone
  const cr = new Strips(4000, dark ? 'float g=exp(-x*x*9.), a=(1.-x*x)*vS.w; o=vec4(bb(.30+.28*vS.y*(1.-tt))*g*a*1.3,a*.8);' : 'float a=smoothstep(1.,.3,abs(x))*vS.w*.62; o=vec4(vec3(.012,.009,.014)*a,a);', { order: 1, minPx: .6 }); group.add(cr.group); const crack = [];
  const walk = (o, a, l, w, dep) => { const p = [o.clone()], m = 12; let q = a, x = o.clone(); for (let j = 1; j <= m; j++) { q += (r() - .5) * .95; q += (a - q) * .35; x = x.clone().add(V(Math.cos(q) * l / m, 0, Math.sin(q) * l / m)); p.push(x); if (dep && r() < .22) walk(x, q + (r() < .5 ? -1 : 1) * (.5 + r() * .6), l * (.2 + .3 * r()), w * .6, dep - 1); } crack.push({ p, w: p.map((_, j) => w * (.5 + r()) * (1 - j / (m + .5))), d: o.length() / R }); };
  for (let i = 0; i < 9; i++) walk(V(0, .005, 0), (i + (r() - .5) * .8) / 9 * PI2, R * (.35 + r() * .5), .0075 * Math.sqrt(R), 2);
  // broken stone
  const chips = [], mat = toon({ color: dark ? '#29232a' : new THREE.Color(rock).lerp(new THREE.Color('#77706c'), .7), shade: '#8a7f8c', rim: .15, rough: .93 });
  for (let i = 0; i < 34; i++) { const m = mesh(rockGeo(r), mat, 0, group); chips.push({ m, a: (i + r()) / 34 * PI2, d: R * (.2 + r() * .75), h: (.15 + r() * r() * 1.0) * Math.sqrt(R / 2), s: (.010 + r() ** 4 * .062) * Math.sqrt(R / 2), sp: 3 + r() * 9, l: .6 + r() * .4 }); }
  const G = new Cards(260, STREAK, { order: 5, minPx: .6 }); group.add(G.group); const gr = Array.from({ length: 260 }, () => ({ a: r() * PI2, v: .4 + r() * .8, h: r() * r(), s: .0018 + r() * r() * .005, l: .35 + r() * .6, c: r() })), gc = dark ? C('#120a0c') : base[2].clone().multiplyScalar(.8), ge = C('#ff5a1c', 2);
  let th, tl; if (dark) { th = new Strips(4000, 'vec4 n=texture2D(nz,vec2(x*w*1.6+vS.x,s*.55-uT*.5)), m=texture2D(nz,vec2(x*w*3.+(n.r-.5)*.3,s*1.3-uT*1.1)+vS.x); float d=(1.-x*x)*1.15*(1.-.5*tt)-(n.r*.6+m.a*.5)*(.6+.8*tt)-vS.z; float a=smoothstep(0.,.5,d)*vS.w; float e=smoothstep(0.,.10,d)*smoothstep(.34,.08,d); o=vec4(vec3(.006,.004,.007)*a+bb(.36)*e*.10*vS.w*(1.-tt),a*.92);', { order: 6 }); group.add(th.group); tl = Array.from({ length: 46 }, (_, i) => ({ a: (i + (r() - .5) * .8) / 46 * PI2, d: .3 + r() * .68, h: (.25 + r() * r() * .75) * R * .5, j: r() * 9, w: .7 + r() })); }
  return live(group, (k, t) => {
    const e = out(k / .8, 2.8), rr = R * (.12 + .88 * e), u = ring.material.uniforms; u.k.value = k; u.r.value = rr; u.w.value = R * (.35 - .15 * k);
    const cg = out(k / .25, 2), cw = 1 - smooth(.7, 1, k); cr.begin(t); crack.forEach((q, i) => { const g = clamp((cg - q.d * .7) * 2); if (g < .05) return; const m = Math.max(2, Math.ceil(q.p.length * g)); cr.add(q.p.slice(0, m), q.w.slice(0, m), { seed: i, a: cw, heat: 1 - k }); }); cr.end();
    for (const h of chips) { const q = k / h.l; h.m.visible = q < 1; if (q >= 1) continue; const d = h.d * (.35 + .7 * out(q, 2)); h.m.position.set(Math.cos(h.a) * d, .01 + h.h * (dark ? Math.pow(Math.sin(Math.min(1, q * 1.25) * Math.PI / 2), .6) * (1 - smooth(.8, 1, q)) : 4 * q * (1 - q)), Math.sin(h.a) * d); h.m.scale.setScalar(Math.max(1e-4, h.s * Math.min(1, q * 9) * (1 - smooth(.9, 1, q)))); h.m.rotation.set(h.sp * k, h.sp * k * 1.4, h.a); }
    G.begin(t); for (const h of gr) { const q = k / h.l; if (q >= 1) continue; const d = R * h.v * out(q, 2.2), y = R * .55 * h.h * 4 * q * (1 - q) + .01, vr = R * h.v * (1 - q) * .13, vy = R * .55 * h.h * 4 * (1 - 2 * q) * .05, hot = dark && h.c > .6; G.add(V(Math.cos(h.a) * d, y, Math.sin(h.a) * d), h.s, V(Math.cos(h.a) * vr, vy, Math.sin(h.a) * vr), hot ? ge : gc, .8 * (1 - q * q), 0, hot ? .3 : 1); } G.end();
    du.forEach((d, i) => { const g = out(k / .5, 2), s = R * (.05 + .10 * d.s) * (.35 + .9 * g), q = rr * d.sp * (.6 + .4 * d.g); dust.set(i, V(Math.cos(d.a) * q, s * .35 + (d.h * d.h * .30 * g + k * .07) * R, Math.sin(d.a) * q), s, d.r * 6 + k * (d.g - .5) * 2, Math.pow(smooth(.12, 1, k), .8), d.r * 60); }); dust.done(t);
    if (dark) { th.begin(t); tl.forEach((h, i) => { const g = out((k - h.d * .2) / .2, 3) * (1 - smooth(.55, .95, k)); if (g < .02) return; const p = [], w = []; for (let j = 0; j < 12; j++) { const q = j / 11, d = R * h.d * (.7 + .3 * e) + q * q * h.h * .6 * g, s = Math.sin(q * 5 + h.j - t * 7) * .10 * h.h * q; p.push(V(Math.cos(h.a) * d - Math.sin(h.a) * s, q * h.h * g, Math.sin(h.a) * d + Math.cos(h.a) * s)); w.push(R * .055 * h.w * Math.sin(Math.PI * (.22 + .78 * q))); } th.add(p, w, { seed: h.j, dis: smooth(.4, .95, k) * .6, a: .95 }); }); th.end(); }
  });
}

// ---------- dust and smoke ----------
export function smoke({ pos, scale = 1, color = '#8f88a8', n = 7, seed = 1, dir } = {}) {
  const lum = new THREE.Color(color), dark = lum.r + lum.g + lum.b < .2, M = n * 5, group = new THREE.Group(), r = rng(seed * 13 + 1), P = new Puffs(M, dark ? [C('#050306'), C('#100a10'), C('#33191c')] : smokeCols(color), 0, 0, dark ? .5 : .30), D = v3(dir, [0, .55, 0]); group.position.copy(v3(pos)); group.scale.setScalar(scale); group.add(P.group);
  const L = Array.from({ length: M }, () => { const a = r() * PI2, f = r(); return { d: V(Math.cos(a), .05 + r() * r() * .9, Math.sin(a) * .8).multiplyScalar(.05 + .5 * Math.sqrt(r())), s: .07 + r() * r() * .24, o: r() * .25, a: r() * 60, r: r() * 6, f: .25 + 1.0 * f, w: (r() - .5) * 2 }; });
  return live(group, (k, t) => { L.forEach((l, i) => { const q = clamp((k - l.o * .6) / (1 - l.o)), g = out(q / .4, 3); P.set(i, l.d.clone().multiplyScalar(.35 + g * .85 + q * .3).addScaledVector(D, (q * .5 + g * .35) * l.f).add(V(0, l.s * .4 + q * q * .12, 0)), l.s * (.3 + 1.1 * g) * (q > 0 ? 1 : 0), l.r + q * l.w, Math.pow(smooth(.1, 1, q), .85), l.a); }); P.done(t); });
}

// ---------- dash: disturbed dust, a few grains catching the light and the ghost of motion ----------
export function dashTrail({ from, to, color = '#ffb46a', seed = 1, height = 1.5, dust = '#9088a6', width = .55 } = {}) {
  const A = v3(from), B = v3(to), group = new THREE.Group(), r = rng(seed * 7 + 5), F = B.clone().sub(A), len = F.length() || 1; F.normalize(); const S = V(-F.z, 0, F.x); if (S.lengthSq() < 1e-4) S.set(1, 0, 0); S.normalize(); const Up = V().crossVectors(S, F); if (Up.y < 0) Up.negate(); const col = new THREE.Color(color).lerp(new THREE.Color('#d8d2dc'), .55);
  const NT = 90, T = new Strips(NT * 12, 'float n=texture2D(nz,vec2(s*.3+vS.x,.5)).r; float a=exp(-x*x*3.)*(1.-x*x)*sin(3.1416*tt)*n*vS.w; o=vec4(uK*a,a*.3);', { u: { uK: col.clone().multiplyScalar(1.1) }, order: 5, minPx: .6 }); group.add(T.group); const L = Array.from({ length: NT }, () => ({ h: .05 + r() * height, s: (r() - .5) * width * 1.5, l: .08 + r() * r() * .4, o: r(), w: .0012 + r() * r() * .004, e: r() * .35, a: .12 + r() * r() * .6 }));
  const n = Math.min(60, Math.max(26, Math.round(len * 13))), D = new Puffs(n, smokeCols(dust), 0, 0, .24); group.add(D.group); const dl = Array.from({ length: n }, (_, i) => ({ u: (i + r() * .8) / n, s: .05 + r() * r() * .19, k: (r() - .5) * 2, a: r() * 60, h: r(), r: r() * 6 }));
  return live(group, (k, t) => {
    const h = out(k / .38, 2.2), ta = smooth(.12, .8, k);
    T.begin(t); L.forEach(l => { const b = clamp(h - l.e * h), a = Math.max(ta, b - l.l), m = b - a; if (m < .01) return; const p = [], w = []; for (let j = 0; j < 5; j++) { p.push(A.clone().addScaledVector(F, (a + m * j / 4) * len).addScaledVector(Up, l.h).addScaledVector(S, l.s)); w.push(l.w); } T.add(p, w, { seed: l.o, a: l.a * (1 - smooth(.4, .9, k)) }); }); T.end();
    dl.forEach((d, i) => { const born = .38 * (1 - Math.pow(1 - d.u, 1 / 2.2)), q = clamp((k - born) / (1 - born)), g = out(q / .5, 2.5), s = d.s * (.35 + g) * (q > 0 ? 1 : 0); D.set(i, A.clone().addScaledVector(F, d.u * len - g * .3).addScaledVector(S, d.k * (.05 + g * width * .55)).addScaledVector(Up, s * .4 + (g * .16 + q * .16) * d.h), s, d.r + q * d.k, Math.pow(smooth(.1, 1, q), .85), d.a); }); D.done(t);
  });
}

// ---------- drifting ash and embers ----------
export function ash({ center, pos, size = [12, 7, 8], n = 220, seed = 1, color = '#ff5a26', ashColor = '#5a5468', wind = [.35, -.28, .12], embers = .35, scale = 1 } = {}) {
  const r = rng(seed * 5 + 9), L = Array.from({ length: n }, () => ({ p: [r(), r(), r()], a: [r(), r() < embers ? 1 : 0, r(), r()] })), group = new THREE.Group(), ce = v3(center || pos, [0, 3, 0]), si = v3(size), w = v3(wind), E = new Cards(n, STREAK, { order: 7, minPx: .8 }), A = new Cards(n, 'float r=length(q*vec2(1.,1.+.5*sin(vS.x*9.))); float n=texture2D(nz,q*.12+vS.xx).r; float a=smoothstep(1.,.75,r+n*.5)*vC.a; o=vec4(vC.rgb*a,a);', { order: 7, minPx: .8 }); group.add(E.group, A.group);
  const ec = new THREE.Color(color), ac = new THREE.Color(ashColor).lerp(new THREE.Color('#4a4442'), .6), fr = x => x - Math.floor(x);
  const at = (l, t) => { const a = l.a, s = .6 + .8 * a[0]; return [fr(l.p[0] + (w.x * s * t + .22 * Math.sin(t * .9 + a[2] * 40)) / si.x), fr(l.p[1] + (w.y * s * t + .11 * Math.sin(t * 1.3 + a[3] * 30)) / si.y), fr(l.p[2] + (w.z * s * t + .22 * Math.cos(t * .7 + a[0] * 50)) / si.z)]; };
  return live(group, (k, t) => { const f = Math.min(1, k * 8, (1 - k) * 8); E.begin(t); A.begin(t);
    for (const l of L) { const q = at(l, t), a = l.a, ed = Math.min(...q.map(x => Math.min(x, 1 - x))), s = smooth(0, .06, ed) * f, p = V((q[0] - .5) * si.x, (q[1] - .5) * si.y, (q[2] - .5) * si.z).add(ce), fl = .55 + .45 * Math.sin(t * 7 * (.5 + a[0]) + a[2] * 60);
      if (a[1] > .5) E.add(p, (.0035 + .008 * a[2] ** 3) * scale, V(w.x, w.y, w.z).multiplyScalar(.022 * (.6 + a[0])), ec.clone().multiplyScalar(1.6 + 2.6 * fl * a[3]), s, 0, .5); else { const c = Math.abs(Math.cos(t * (1.5 + 2 * a[2]) + a[3] * 30)); A.add(p, (.005 + .017 * a[2] ** 3) * scale * (.5 + .5 * c), null, ac.clone().multiplyScalar(.35 + .8 * a[3]), s * .85, a[0]); } } E.end(); A.end(); });
}
