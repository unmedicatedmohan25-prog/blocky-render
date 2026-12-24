// Hit effects, all bold painted shapes: slashArc, sparks, shockwave, dashTrail, smoke, ash.
// Each returns { group, update(k, t) }; k = 0..1 over the life, invisible outside it. Vectors may be arrays or THREE.Vector3.
import { THREE, V, toon, mesh, rng, clamp, lerp, smooth } from './core.js';
const v3 = (a, d = [0, 0, 0]) => a?.isVector3 ? a.clone() : V(...(a || d));
const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k), INK = '#0b0714', WHITE = new THREE.Color('#ffffff');
const out = (x, p = 3) => 1 - Math.pow(1 - clamp(x), p), PI2 = Math.PI * 2;
// one colour -> painted palette (linear, slightly HDR at the hot end)
export const palette = c => { const a = new THREE.Color(c), h = {}; a.getHSL(h); const deep = new THREE.Color().setHSL((h.h + (h.h > .08 && h.h < .5 ? -.05 : .05) + 1) % 1, Math.min(1, h.s * 1.1), h.l * .42); return { ink: C(INK), deep, mid: a.clone(), light: a.clone().lerp(WHITE, .3).multiplyScalar(1.02), hot: a.clone().lerp(WHITE, .82).multiplyScalar(1.3) }; };
export const GN = `float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n`;
const AA = 'float aa(float d){return clamp(d/max(fwidth(d),1e-5)+.5,0.,1.);}\n';
// width in metres of one pixel (of 1920) at view depth z, with the same near/far scaling as the core ink line
const WPX = 'float wpx(float z){ return z/projectionMatrix[1][1]*2./1920.*clamp(projectionMatrix[1][1]/max(.05,z)/.7,.3,1.7); }\n';

// ---------- Tubes: batch of tapered tubes, drawn as nested flat shells (ink > colour > core) so it reads as a painted shape from any side ----------
// layers: [{ px, mul, color, lit (two-tone core), front }]  outermost first
export class Tubes {
  constructor(n, rings, sides, layers) {
    this.n = n; this.rings = rings; this.sides = sides; this.group = new THREE.Group(); const c = n * rings * sides, g = this.geo = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array(c * 3); this.d = new Float32Array(c * 3); this.r = new Float32Array(c);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(this.d, 3)); g.setAttribute('aR', new THREE.BufferAttribute(this.r, 1));
    for (let i = 0; i < n; i++) for (let a = 0; a < rings - 1; a++) for (let j = 0; j < sides; j++) { const o = i * rings * sides, q = o + a * sides + j, w = o + a * sides + (j + 1) % sides; idx.push(q, w, q + sides, w, w + sides, q + sides); }
    g.setIndex(idx);
    layers.forEach((l, i) => {
      const m = new THREE.ShaderMaterial({ side: l.front ? THREE.FrontSide : THREE.BackSide, uniforms: { px: { value: l.px || 0 }, mul: { value: l.mul ?? 1 }, c1: { value: C(l.color) }, c2: { value: C(l.lit || l.color) }, bias: { value: l.front ? 0 : (layers.length - i) * 2e-5 } },
        vertexShader: `attribute vec3 aN; attribute float aR; uniform float px,mul,bias; varying vec3 vN;\n${WPX}void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float w=wpx(-mv.z); vN=normalize(mat3(modelMatrix)*aN+1e-6); mv.xyz+=normalize(mat3(modelViewMatrix)*aN+1e-6)*(aR*mul+px*w*smoothstep(0.,2.*w,aR)); gl_Position=projectionMatrix*mv; gl_Position.z+=bias*gl_Position.w; }`,
        fragmentShader: 'uniform vec3 c1,c2; varying vec3 vN; void main(){ gl_FragColor=vec4(dot(normalize(vN),vec3(.35,.8,.48))>.25?c2:c1,1.); }' });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.group.add(o);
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

// ---------- Puffs: instanced cauliflower smoke balls, three flat tones, ink line, eaten away by a growing round bite ----------
const puffGeo = {};
function puffGeometry(det) {
  if (puffGeo[det]) return puffGeo[det]; const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, n = g.attributes.normal, r = rng(5), L = []; const d = V(), c = V();
  for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + .5) / 11, a = i * 2.4 + r(); L.push([V(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)).multiplyScalar(.5 + r() * .1), .4 + r() * .13]); } L.push([V(), .74]);
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let b = 0, bc = null; for (const [o, R] of L) { const h = d.dot(o), q = h * h - o.lengthSq() + R * R; if (q > 0) { const s = h + Math.sqrt(q); if (s > b) { b = s; bc = o; } } } c.copy(d).multiplyScalar(b); p.setXYZ(i, c.x, c.y, c.z); c.sub(bc).normalize(); n.setXYZ(i, c.x, c.y, c.z); }
  return puffGeo[det] = g;
}
export class Puffs {
  constructor(n, cols, px = 4, det = 7) { // cols = [shadow, mid, light]
    const g = puffGeometry(det).clone(); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aD', this.a); this.group = new THREE.Group(); this.m = [];
    for (const ink of [1, 0]) {
      const m = new THREE.ShaderMaterial({ side: ink ? THREE.BackSide : THREE.FrontSide, uniforms: { px: { value: ink ? px : 0 }, isInk: { value: ink }, a: { value: C(cols[0]) }, b: { value: C(cols[1]) }, c: { value: C(cols[2]) }, inkc: { value: C(INK) } },
        vertexShader: `attribute vec2 aD; uniform float px; varying vec3 vN; varying vec2 vQ,vD; varying float vW;\n${WPX}void main(){ mat4 I=viewMatrix*modelMatrix*instanceMatrix; vec4 mv=I*vec4(position,1.), o=I*vec4(0.,0.,0.,1.); float S=length(I[0].xyz); vec3 n=normalize(mat3(I)*normal); mv.xyz+=n*px*wpx(-mv.z); vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal; vQ=(mv.xy/mv.z-o.xy/o.z)*o.z/max(S,1e-4); vD=aD; vW=wpx(-o.z)*4./max(S,1e-4); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform float isInk; uniform vec3 a,b,c,inkc; varying vec3 vN; varying vec2 vQ,vD; varying float vW; void main(){ vec2 o=1.12*vec2(cos(vD.y),sin(vD.y)); vec2 q=vQ-o; float an=atan(q.y,q.x); float e=length(q)-vD.x*2.2-.1+(.05*sin(an*7.+vD.y*9.)+.03*sin(an*13.))*min(1.,vD.x*4.); if(e<0.) discard; float l=dot(normalize(vN),vec3(.35,.8,.48)); vec3 k=l>.5?c:l>-.05?b:a; if(isInk>.5||(e<vW&&vD.x>.0)) k=inkc; gl_FragColor=vec4(k,1.); }` });
      const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; this.group.add(o); this.m.push(o);
    }
  }
  set(i, pos, s, rot = 0, bite = 0, ang = 0) { const m = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(rot, rot * 1.7, rot * .6)), V(1, 1, 1).multiplyScalar(Math.max(s, 1e-4))); this.m.forEach(o => o.setMatrixAt(i, m)); this.a.setXY(i, s < 1e-3 ? 2 : clamp(bite), ang); }
  done() { this.m.forEach(o => { o.instanceMatrix.needsUpdate = true; }); this.a.needsUpdate = true; }
}
const smokeCols = c => { const m = new THREE.Color(c), h = {}; m.getHSL(h); return [new THREE.Color().setHSL((h.h + .03) % 1, Math.min(1, h.s * 1.25 + .04), h.l * .42), m.clone().multiplyScalar(.8), m.clone().lerp(WHITE, .2)]; };

// painted flat sheet with shader cut-outs; writes depth so the post ink line hugs its silhouette
const sheet = (geo, fs, u, vs) => { const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), vertexShader: vs || 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec3 ink,deep,mid,light,hot;\n' + GN + AA + fs })); o.frustumCulled = false; o.renderOrder = 2; return o; };
const gridGeo = (nu, nv, f) => { const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
const live = (group, f) => ({ group, update(k, t = 0) { group.visible = k > 0 && k < 1; if (group.visible) f(k, t); } });

// ---------- crescent smear ----------
// center, normal = plane of the cut; start = radians from "up" projected in that plane, or a direction vector; sweep = radians, + = right-handed about normal (|sweep| > 7 is read as degrees)
export function slashArc({ center, normal, start = 0, sweep = 2.6, radius = 1.2, width, color = '#ff5a3c', seed = 1 } = {}) {
  const c = v3(center), n = v3(normal, [0, 0, 1]).normalize(), P = palette(color); width = Math.min(width ?? radius * .38, radius * .9); if (Math.abs(sweep) > 7) { sweep *= Math.PI / 180; if (typeof start === 'number') start *= Math.PI / 180; }
  const num = typeof start === 'number', e = num ? V(0, 1, 0) : v3(start); e.addScaledVector(n, -e.dot(n)); if (e.lengthSq() < 1e-4) e.set(1, 0, 0).addScaledVector(n, -n.x); e.normalize(); if (num) e.applyAxisAngle(n, start);
  const f = V().crossVectors(n, e), group = new THREE.Group(), at = (a, r, h) => c.clone().addScaledVector(e, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r).addScaledVector(n, h);
  const geo = gridGeo(80, 6, (u, v) => at(u * sweep, radius - width * (1 - v), width * .3 * (1 - v) * (1 - v)).toArray()); // slightly dished, so it never vanishes edge-on
  const S = sheet(geo, `uniform float head,tail,rip,wid,len,seed; void main(){ float s=(v.x-tail)/max(.001,head-tail); if(s<0.||s>1.) discard;
    float W=pow(s,.9)*(1.-pow(max(0.,(s-.86)/.14),2.2)); float in0=1.-W; float x=v.x*len; float st=vn(vec2(x*1.3+seed*7.,v.y*22.+seed)); float st2=vn(vec2(x*3.+seed*3.,v.y*60.));
    float d=(v.y-in0)*wid - .09*wid*st*(1.-s*.6);
    float bris=st*.65+st2*.35; float dry=(1.-smoothstep(0.,.55,s))*.55+rip*1.1; float band=smoothstep(.0,.75,1.-v.y); float g=bris-dry*(.35+.75*band)+.18;
    float o=(1.-v.y)*wid; float a=min(aa(d),min(aa(g),aa(W-.004))); if(a<.35) discard;
    float q=clamp((v.y-in0)/max(W,.02),0.,1.); q+=(st-.5)*.16;
    vec3 c=q>.87?hot:q>.68?light:q>.26?mid:deep; if(st2>.76&&q>.3&&q<.87) c=light; if(g<.035) c=deep; if(o<wid*.022||d<wid*.035) c=ink;
    gl_FragColor=vec4(c,a); }`, { ...P, head: 0, tail: 0, rip: 0, wid: width, len: Math.abs(sweep) * radius, seed });
  group.add(S); const T = new Tubes(7, 6, 4, [{ px: 3, color: INK }, { px: 0, color: P.light, front: 1, lit: P.hot }]); group.add(T.group); const r = rng(seed + 11), L = Array.from({ length: 7 }, () => [r(), r(), r(), r()]);
  return live(group, k => {
    const h = out(k / .42, 2.6), ta = .97 * Math.pow(smooth(.12, 1, k), 1.1), u = S.material.uniforms; u.head.value = Math.max(.02, h); u.tail.value = Math.min(ta, h - .01); u.rip.value = smooth(.35, 1, k);
    L.forEach((l, i) => { const b = u.tail.value + (h - u.tail.value) * (.15 + l[0] * .85), a = Math.max(u.tail.value * .8, b - .1 - l[1] * .22), R = i < 3 ? radius + .03 * radius + l[2] * width * .28 : radius - width * (.55 + l[2] * .6), p = [], w = []; for (let j = 0; j < 6; j++) { const q = j / 5; p.push(at(lerp(a, b, q) * sweep, R, l[3] * .04)); w.push(j % 5 ? Math.sin(Math.PI * Math.pow(q, 1.6)) * radius * .0065 * (1 - smooth(.55, 1, k)) : 0); } T.set(i, p, w); }); T.done();
  });
}

// ---------- camera-facing star flash ----------
function star(seed, points, cols) { // cols: [[growth, scale, Color]...] outermost first
  const group = new THREE.Group(), r = rng(seed), tips = Array.from({ length: points }, (_, i) => [(i + (r() - .5) * .55) / points * PI2, i % 3 === 0 ? .85 + r() * .15 : .3 + r() * .38]);
  const parts = cols.map(([gr, mul, col], li) => { const p = [0, 0, 0], ix = []; tips.forEach(([a, l], i) => { const b = tips[(i + 1) % points], am = (a + b[0] + (i === points - 1 ? PI2 : 0)) / 2; p.push(Math.cos(a) * (l * mul + gr * 3.2), Math.sin(a) * (l * mul + gr * 3.2), 0, Math.cos(am) * (.115 * mul + gr), Math.sin(am) * (.115 * mul + gr), 0); });
    for (let i = 0; i < points * 2; i++) ix.push(0, 1 + i, 1 + (i + 1) % (points * 2)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { s: { value: 1 }, sq: { value: 1 }, rot: { value: 0 }, c: { value: col }, pull: { value: .16 + li * .006 } }, vertexShader: 'uniform float s,sq,rot,pull; void main(){ vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); mv.xyz*=1.-min(.5,pull/length(mv.xyz)); vec2 p=position.xy; p*=mix(1.,smoothstep(0.,.35,length(p)),sq); float cs=cos(rot),sn=sin(rot); mv.xy+=mat2(cs,sn,-sn,cs)*p*s; gl_Position=projectionMatrix*mv; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.); }' });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); return m; });
  return { group, set(s, thin, rot) { group.visible = s > .001; parts.forEach(m => { m.uniforms.s.value = s; m.uniforms.sq.value = thin; m.uniforms.rot.value = rot; }); } };
}

// ---------- blade clash ----------
export function sparks({ pos, dir, n = 26, seed = 1, color = '#ffb02e', size = 1 } = {}) {
  const c = v3(pos), group = new THREE.Group(), P = palette(color), r = rng(seed * 31 + 7), D = dir ? v3(dir).normalize() : null;
  const T = new Tubes(n, 4, 4, [{ px: 3.2, color: INK }, { px: 0, color: P.mid }, { px: 0, mul: .55, color: P.light, lit: P.hot, front: 1 }]); group.add(T.group);
  const L = Array.from({ length: n }, () => { const z = r() * 2 - 1, a = r() * PI2, q = Math.sqrt(1 - z * z), d = V(Math.cos(a) * q, z, Math.sin(a) * q); if (D) d.multiplyScalar(.75).addScaledVector(D, .35 + r()).normalize(); return { d, v: (2.2 + 5.5 * r() * r()) * size, w: (.014 + r() * .021) * size, life: .45 + r() * .5 }; });
  const S = star(seed, 13, [[.016, 1, P.ink], [0, 1, P.mid], [0, .7, P.light], [0, .48, P.hot.clone().multiplyScalar(1.3)]]); S.group.position.copy(c); group.add(S.group);
  const p = (l, k) => c.clone().addScaledVector(l.d, l.v * (1 - Math.exp(-3.4 * k)) / 3.4).add(V(0, -1.5 * k * k * size, 0));
  return live(group, k => {
    L.forEach((l, i) => { const q = k / l.life; if (q >= 1) return T.hide(i); const a = p(l, Math.max(0, k - .17 * (1 - q * .5))), b = p(l, k), m = p(l, Math.max(0, k - .035)), z = l.w * (1 - q * q); T.set(i, [a, a.clone().lerp(m, .6), m, b], [0, z * .55, z, 0]); }); T.done();
    const s = k < .1 ? lerp(.35, 1.1, out(k / .1, 2)) : lerp(1.1, .62, smooth(.1, .5, k)); S.set(k < .55 ? .62 * size * s : 0, smooth(.12, .5, k), seed * 1.7 + k * .5);
  });
}

// ---------- ground shockwave ----------
export function shockwave({ pos, radius = 2.2, color = '#ffd9a0', dark = false, seed = 1, rock = '#6b6480' } = {}) {
  const c = v3(pos), R = radius, group = new THREE.Group(); group.position.copy(c); const r = rng(seed * 17 + 3), red = dark ? palette('#ff1e2e') : null; let P = palette(color);
  if (dark) P = { ink: C('#ff2233', 1.15), deep: C('#07040c'), mid: C('#0d0815'), light: C('#1c1128'), hot: C('#4a0d1e') };
  // rough painted wall of force, leaning outwards
  const wall = sheet(gridGeo(120, 5, (u, h) => [Math.cos(u * PI2), h, Math.sin(u * PI2)]), `uniform float k,seed; float tri(float x,float n,float s){ float i=floor(x*n),f=fract(x*n),p=.2+.6*h1(i+s); float t=f<p?f/p:(1.-f)/(1.-p); return pow(t,1.35)*(.3+.7*h1(i*3.7+s)); }
    void main(){ float T=.1+.9*max(tri(v.x,17.,seed),max(.8*tri(v.x+.013,31.,seed+5.),.45*tri(v.x,67.,seed+9.))); T*=1.-.25*k; float d=T-v.y; float er=vn(vec2(v.x*90.,v.y*3.+seed))-smoothstep(.35,1.,k)*1.15+.12; float a=min(aa(d),aa(er)); if(a<.4) discard;
    float q=v.y/T+(vn(vec2(v.x*150.,v.y*4.))-.5)*.35; vec3 c=q<.16?hot:q<.4?light:q<.78?mid:deep; if(d<.055||er<.05) c=ink; gl_FragColor=vec4(c,a); }`, { ...P, k: 0, seed, r: 1, h: 1, lean: .75 }, `uniform float r,h,lean; varying vec2 v; void main(){ v=uv; float w=r+lean*pow(position.y,1.5)*h; gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*w,.015+position.y*h,position.z*w,1.); }`); group.add(wall);
  // flat brushed ring on the floor
  const ring = sheet(gridGeo(120, 4, (u, h) => [Math.cos(u * PI2), h, Math.sin(u * PI2)]), `uniform float k,seed; void main(){ float n=vn(vec2(v.x*46.,seed)); float n2=vn(vec2(v.x*150.,v.y*2.)); float d=min(v.y-.45*n-.25*smoothstep(.2,1.,k),(1.-v.y)-.16*h1(floor(v.x*64.)+seed)); float er=n2-smoothstep(.3,.95,k)*1.1+.15; float a=min(aa(d),aa(er)); if(a<.4) discard; vec3 c=v.y>.8?light:v.y>.5?mid:deep; if(d<.03||er<.05) c=ink; gl_FragColor=vec4(c,a); }`, { ...P, k: 0, seed, r: 1, w: 1 }, `uniform float r,w; varying vec2 v; void main(){ v=uv; float q=max(.0,r-w*(1.-position.y)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*q,.012,position.z*q,1.); }`); group.add(ring);
  // cracks
  const CR = 11, cr = new Tubes(CR * 2, 7, 4, dark ? [{ px: 5, color: INK }, { px: 1.5, color: C('#ff1a2c', 1.1), front: 1, lit: C('#ff5a4a', 1.7) }] : [{ px: 1, color: INK, front: 1 }]); group.add(cr.group);
  const crack = []; for (let i = 0; i < CR; i++) { const a = (i + (r() - .5) * .7) / CR * PI2, l = R * (.5 + r() * .45), p = []; let b = a; for (let j = 0; j < 7; j++) { p.push(V(Math.cos(b) * l * j / 6, .004, Math.sin(b) * l * j / 6)); b = a + (r() - .5) * .34; } const s = p[3], e = a + (r() < .5 ? -1 : 1) * (.5 + r() * .4), q = []; for (let j = 0; j < 7; j++) q.push(s.clone().add(V(Math.cos(e + (r() - .5) * .8) * l * .4 * j / 6, 0, Math.sin(e + (r() - .5) * .8) * l * .4 * j / 6))); crack.push(p, q); }
  // chips
  const chips = [], mat = toon({ color: dark ? '#2a2233' : rock, shade: dark ? '#5a1c34' : '#7d6fb8', rim: 1 });
  for (let i = 0; i < 16; i++) { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, sx = .6 + r() * .7, sy = .45 + r() * .5, tw = r() * 9; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), q = 1 + .28 * Math.sin(x * 5 + tw) * Math.cos(z * 4 - tw + y * 3); p.setXYZ(j, x * q * sx, y * q * sy, z * q); } g.computeVertexNormals(); const m = mesh(g, mat, 4, group); chips.push({ m, a: (i + r()) / 16 * PI2, d: R * (.3 + r() * .55), h: (.35 + r() * r() * .95) * Math.sqrt(R / 2), s: (.035 + r() * r() * .1) * Math.sqrt(R / 2), sp: 2 + r() * 6, l: .75 + r() * .25 }); }
  const N = 9, dust = new Puffs(N, dark ? [C('#050308'), C('#120b1c'), C('#2a1a35')] : smokeCols(new THREE.Color(color).lerp(new THREE.Color('#8d86a8'), .55)), 3.5); group.add(dust.group); const du = Array.from({ length: N }, (_, i) => [(i + r() * .7) / N * PI2, r(), r(), r()]);
  // dark: thorns of black energy with a red skin
  let th, tl; if (dark) { th = new Tubes(30, 8, 5, [{ px: 9, color: INK }, { px: 5.5, color: red.mid }, { px: 0, color: '#07040c', lit: '#1d1129', front: 1 }]); group.add(th.group); tl = Array.from({ length: 30 }, (_, i) => ({ a: (i + (r() - .5) * .8) / 30 * PI2, d: .35 + r() * .62, h: (.3 + r() * r() * .75) * R * .42, j: Array.from({ length: 8 }, () => [r() - .5, r() - .5]), w: 1 + r() * .9, o: 0 })); tl.forEach(h => { h.o = .02 + h.d * .2; }); }
  return live(group, k => {
    const e = out(k / .8, 2.8), rr = R * (.12 + .88 * e), U1 = wall.material.uniforms, U2 = ring.material.uniforms; U1.k.value = U2.k.value = k; U1.r.value = rr; U1.h.value = R * .34 * out(k / .16, 2) * (1 - .72 * smooth(.15, .95, k)); U2.r.value = rr; U2.w.value = R * (.42 - .22 * k);
    const cg = out(k / .3, 2), cw = 1 - smooth(.7, 1, k); crack.forEach((p, i) => { const o = p[0], q = i % 2 ? clamp((cg - .5) * 2) : cg; cr.set(i, p.map(x => o.clone().lerp(x, q)), p.map((_, j) => (i % 2 ? .007 : .012) * Math.sqrt(R) * (1 - j / 6) * cw * (q > .01 ? 1 : 0))); }); cr.done();
    for (const h of chips) { const q = k / h.l; h.m.visible = q < 1; if (q >= 1) continue; const d = h.d * (.55 + .5 * out(q, 2)); h.m.position.set(Math.cos(h.a) * d, .02 + h.h * (dark ? Math.pow(Math.sin(Math.min(1, q * 1.25) * Math.PI / 2), .6) * (1 - smooth(.8, 1, q)) : 4 * q * (1 - q)), Math.sin(h.a) * d); h.m.scale.setScalar(Math.max(1e-4, h.s * Math.min(1, q * 9) * (1 - smooth(.86, 1, q)))); h.m.rotation.set(h.sp * k, h.sp * k * 1.4, h.a); }
    du.forEach((d, i) => { const s = R * (.09 + d[1] * .07) * out(k / .45, 2) * (dark ? .75 : 1), q = rr * (.93 + d[2] * .1); dust.set(i, V(Math.cos(d[0]) * q, s * .55 + k * k * .12 * R, Math.sin(d[0]) * q), s, d[3] * 6 + k, Math.pow(clamp((k - .32) / .68), 1.3), d[3] * 6.3); }); dust.done();
    if (dark) { tl.forEach((h, i) => { const g = out((k - h.o) / .16, 3) * (1 - smooth(.55, .95, k + h.o * .4)); if (g < .01) return th.hide(i); const p = [], w = []; for (let j = 0; j < 8; j++) { const q = j / 7, d = R * h.d * (.75 + .25 * e) + q * q * h.h * .75 * g, z = j && j < 7 ? .1 * h.h : 0; p.push(V(Math.cos(h.a) * d + h.j[j][0] * z, -.03 + q * h.h * g + h.j[j][1] * z * .5, Math.sin(h.a) * d + h.j[j][1] * z)); w.push(R * .02 * h.w * Math.pow(1 - q, .8) * Math.min(1, g * 2) * (j % 2 ? 1 : .72)); } th.set(i, p, w); }); th.done(); }
  });
}

// ---------- stylised smoke ----------
export function smoke({ pos, scale = 1, color = '#8f88a8', n = 7, seed = 1, dir } = {}) {
  const group = new THREE.Group(), r = rng(seed * 13 + 1), P = new Puffs(n, smokeCols(color)), D = v3(dir, [0, .55, 0]); group.position.copy(v3(pos)); group.scale.setScalar(scale); group.add(P.group);
  const L = Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r(); return { d: V(Math.cos(a), .15 + r() * .7, Math.sin(a) * .8).multiplyScalar(i ? .2 + r() * .22 : .03), s: i ? .11 + r() * .13 : .27, o: r() * .16, a: r() * 6.3, r: r() * 6 }; });
  return live(group, k => { L.forEach((l, i) => { const q = clamp((k - l.o * .6) / (1 - l.o)), g = out(q / .4, 3); P.set(i, l.d.clone().multiplyScalar(.35 + g * .85 + q * .3).addScaledVector(D, q * .8).add(V(0, l.s * .6, 0)), l.s * (.25 + .85 * g) * (q > 0 ? 1 : 0), l.r + q * .8, Math.pow(clamp((q - .3) / .7), 1.3), l.a); }); P.done(); });
}

// ---------- dash ----------
export function dashTrail({ from, to, color = '#ffb46a', seed = 1, height = 1.5, dust = '#9088a6', width = .55 } = {}) {
  const A = v3(from), B = v3(to), group = new THREE.Group(), r = rng(seed * 7 + 5), P = palette(color), F = B.clone().sub(A), len = F.length() || 1; F.normalize(); const S = V(-F.z, 0, F.x); if (S.lengthSq() < 1e-4) S.set(1, 0, 0); S.normalize(); const Up = V().crossVectors(S, F); if (Up.y < 0) Up.negate();
  const NT = 16, T = new Tubes(NT, 5, 4, [{ px: 3, color: INK }, { px: 0, color: P.mid }, { px: 0, mul: .55, color: P.light, lit: P.hot, front: 1 }]); group.add(T.group); const L = Array.from({ length: NT }, (_, i) => ({ h: .08 + (i + r()) / NT * height, s: (r() - .5) * width * 1.6, l: .35 + r() * .5, o: r() * .22, w: .006 + r() * .014, e: r() * .12 }));
  const fl = sheet(gridGeo(40, 4, (u, h) => A.clone().addScaledVector(F, (u * 1.06 - .03) * len).addScaledVector(S, (h - .5) * width * 1.5).addScaledVector(Up, .02).toArray()), `uniform float head,tail,rip,len,seed; void main(){ float s=(v.x-tail)/max(.001,head-tail); if(s<0.||s>1.) discard; float y=abs(v.y-.5)*2.; float st=vn(vec2(v.x*len*.9+seed,v.y*26.)), s2=vn(vec2(v.x*len*3.,v.y*60.)); float d=min(pow(s,.5),(1.-s)*7.)-y; float g=st*.6+s2*.4-.33-rip*.6+.3*s; float a=min(aa(d),aa(g)); if(a<.4) discard; vec3 c=st>.8?hot:st>.55?light:mid; if(g<.045||d<.06) c=ink; gl_FragColor=vec4(c,a); }`, { ...P, head: 0, tail: 0, rip: 0, len, seed }); group.add(fl);
  const n = Math.min(12, Math.max(6, Math.round(len * 2.6))), D = new Puffs(n, smokeCols(dust), 3.5); group.add(D.group); const dl = Array.from({ length: n }, (_, i) => ({ u: (i + r() * .6) / n, s: (.09 + r() * .11) * (i === 0 ? 1.7 : 1), k: r() < .5 ? -1 : 1, a: r() * 6.3, h: r() }));
  return live(group, k => {
    const h = out(k / .38, 2.2), ta = smooth(.12, .8, k), u = fl.material.uniforms; u.head.value = h; u.tail.value = Math.min(ta, h - .02); u.rip.value = smooth(.3, .9, k);
    L.forEach((l, i) => { const b = clamp(h * 1.05 - l.e), a = Math.max(ta * 1.1, b - l.l) - l.o * .2, m = b - a; if (m < .02 || k > .86) return T.hide(i); const p = [], w = []; for (let j = 0; j < 5; j++) { const q = [0, .3, .65, .9, 1][j]; p.push(A.clone().addScaledVector(F, (a + m * q) * len).addScaledVector(Up, l.h).addScaledVector(S, l.s)); w.push(l.w * [0, .5, .9, 1, 0][j] * (1 - smooth(.45, .86, k))); } T.set(i, p, w); }); T.done();
    dl.forEach((d, i) => { const born = .38 * (1 - Math.pow(1 - d.u, 1 / 2.2)), q = clamp((k - born) / (1 - born)), g = out(q / .5, 2.5), s = d.s * (.3 + g) * (q > 0 ? 1 : 0); D.set(i, A.clone().addScaledVector(F, d.u * len - g * .28).addScaledVector(S, d.k * (.06 + g * width * .55)).addScaledVector(Up, s * .5 + g * .1 * d.h + q * .16 * d.h), s, d.a + q, Math.pow(clamp((q - .3) / .7), 1.3), d.a); }); D.done();
  });
}

// ---------- drifting ash and embers ----------
export function ash({ center, pos, size = [12, 7, 8], n = 220, seed = 1, color = '#ff5a26', ashColor = '#5a5468', wind = [.35, -.28, .12], embers = .35, scale = 1 } = {}) {
  const r = rng(seed * 5 + 9), P = [], A = [], O = [], ix = []; for (let i = 0; i < n; i++) { const a = [r(), r(), r()], b = [r(), r() < embers ? 1 : 0, r(), r()]; for (let j = 0; j < 5; j++) { const an = j / 5 * PI2 + r() * .7, l = .55 + r() * .45; P.push(...a); A.push(...b); O.push(Math.cos(an) * l, Math.sin(an) * l * .62); } const o = i * 5; ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 3, o + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 2)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 1 }, sc: { value: scale }, ce: { value: v3(center || pos, [0, 3, 0]) }, si: { value: v3(size) }, w: { value: v3(wind) }, e: { value: C(color) }, a: { value: C(ashColor) } },
    vertexShader: `attribute vec4 aA; attribute vec2 aO; uniform float t,f,sc; uniform vec3 ce,si,w; varying vec4 vA; varying float vT;
      void main(){ vA=aA; vec3 q=fract(position+(w*(.6+.8*aA.x)*t+.22*vec3(sin(t*.9+aA.z*40.),.5*sin(t*1.3+aA.w*30.),cos(t*.7+aA.x*50.)))/si); vec3 p=ce+(q-.5)*si; vec3 ed=min(q,1.-q); float s=smoothstep(0.,.06,min(ed.x,min(ed.y,ed.z)))*f*sc*(aA.y>.5?.008+.016*aA.z*aA.z:.012+.034*aA.z*aA.z*aA.z);
      vec4 mv=viewMatrix*modelMatrix*vec4(p,1.); s*=smoothstep(.5,1.4,-mv.z); float an=t*(1.+3.*aA.w)+aA.x*30.; float b=t*(1.5+2.*aA.z)+aA.w*30.; vec2 o=aO; o.y*=.35+.65*abs(cos(b)); o=mat2(cos(an),sin(an),-sin(an),cos(an))*o; mv.xy+=o*s; vT=.6+.4*sin(t*7.*(.5+aA.x)+aA.z*60.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'uniform vec3 e,a; varying vec4 vA; varying float vT; void main(){ vec3 c=vA.y>.5?mix(e,e+vec3(.7,.5,.2),step(.7,vA.w))*(1.+1.1*vT):a*(.45+.9*vA.w); gl_FragColor=vec4(c,1.); }' });
  const o = new THREE.Mesh(g, m), group = new THREE.Group(); o.frustumCulled = false; group.add(o); return live(group, (k, t) => { m.uniforms.t.value = t; m.uniforms.f.value = Math.min(1, k * 8, (1 - k) * 8); });
}
