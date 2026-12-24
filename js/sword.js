// Talwars. buildSword('veer' | 'kaal') -> { root, setElement(name|null, amount, t?), update(t) }
// Socket space: origin = middle of the grip, +Z = blade, -Y = cutting edge. Blade surface stays within 3.2 cm of the axis (capsule r 1.2 cm + 2 cm).
import { THREE, V, mesh, rng, clamp, lerp, smooth, smoothNormals } from './core.js';
import { surf } from './body_veer.js';
import { DIM } from './rig.js';
const PI2 = Math.PI * 2, Z0 = .078;
const LEN = { veer: .86, kaal: .98 }, F = [0, .33, .43, .56, .69, .8, 1], XF = [0, 1, .96, .3, .96, 1, .4]; // cross-section from edge (0) to spine (1)

function merge(gs) { const p = [], n = []; for (let g of gs) { g = g.index ? g.toNonIndexed() : g; for (const x of g.attributes.position.array) p.push(x); for (const x of g.attributes.normal.array) n.push(x); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return o; }
// pts [z, r] ascending z, axis = Z, hard facets along the profile
const lathe = (pts, seg = 20) => { const o = []; for (let i = 0; i < pts.length - 1; i++) o.push(new THREE.LatheGeometry([pts[i], pts[i + 1]].map(([z, r]) => new THREE.Vector2(Math.max(r, 1e-5), z)), seg)); return merge(o).rotateX(Math.PI / 2); };

const profile = (z, L) => { const u = clamp((z - Z0) / (L - Z0)), q = clamp((u - .83) / .17), h = .0195 + .0022 * smooth(.45, .78, u) - .002 * smooth(0, .3, u), c = -.0095 + .0225 * Math.pow(u, 1.9), top = c + h * (1 - .2 * q * q); return { top, bot: lerp(top, c - h, Math.sqrt(1 - q * q)), t: lerp(.0052, .0032, u) * Math.sqrt(1 - q * q * .97), full: 1 - smooth(.68, .8, u) }; };
function bladePiece(L, zA, zB, seg) { // zA/zB: end positions per section point
  const p = [], b = [], ix = [], P = (i, s, sd) => { const z = lerp(zA[i], zB[i], s), a = profile(z, L), x = i > 1 && i < 5 ? lerp(1 - Math.abs(F[i] - .5) * .1, XF[i], a.full) : XF[i]; return [sd * a.t * x, lerp(a.bot, a.top, F[i]), z]; };
  const strip = (f, id) => { const o = p.length / 3; for (let k = 0; k <= seg; k++) for (const [q, fr] of f(k / seg)) { p.push(...q); b.push(q[2], fr, id); } for (let k = 0; k < seg; k++) { const a = o + k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  for (let i = 0; i < 6; i++) { strip(s => [[P(i, s, 1), F[i]], [P(i + 1, s, 1), F[i + 1]]], i); strip(s => [[P(i + 1, s, -1), F[i + 1]], [P(i, s, -1), F[i]]], i); }
  strip(s => [[P(6, s, 1), 1], [P(6, s, -1), 1]], 6);
  for (const s of [0, 1]) { const o = p.length / 3, loop = []; for (let i = 0; i < 7; i++) loop.push(P(i, s, 1)); for (let i = 6; i > 0; i--) loop.push(P(i, s, -1)); const m = [0, 0, 0]; loop.forEach(q => q.forEach((x, j) => { m[j] += x / loop.length; })); p.push(...m); b.push(m[2], .5, 7); loop.forEach(q => { p.push(...q); b.push(q[2], .5, 7); }); for (let i = 0; i < loop.length; i++) { const a = o + 1 + i, c = o + 1 + (i + 1) % loop.length; s ? ix.push(o, a, c) : ix.push(o, c, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// real metal: polished steel with a hamon, grinding marks and smudges; aged brass; cord grip
const POS = { attrs: '', vert: 'vR = position; vF = vec4(0.);' }, BL = { attrs: 'attribute vec3 aB;', vert: 'vR = position; vF = vec4(aB, 0.);' };
const REFL = k => `{ vec3 wn = inverseTransformDirection(normal, viewMatrix), R = reflect(-inverseTransformDirection(normalize(vViewPosition), viewMatrix), wn); float sh = 1.-smoothstep(.15,.5,gR);
  vec3 e = vec3(1.6,1.0,.85)*smoothstep(.90,.975,dot(R,normalize(vec3(-.45,.45,-.78)))) + vec3(.75,.85,1.05)*smoothstep(.70,.88,dot(R,normalize(vec3(.5,.55,.8)))) + vec3(.34,.25,.24)*smoothstep(.16,.0,abs(R.y-.05)) + vec3(.26,.31,.42)*smoothstep(-.1,.5,R.y);
  outgoingLight += e*diffuseColor.rgb*gM*uRefl*mix(.35,1.,sh); ${k} }`;
const PARS = 'uniform float uElA,uRefl,uKind,uT;';
const CHARGE = `float A = uElA, fr = vF.y, z = vF.x; if (A > .01) { float fz = 1.-clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
    if (uKind < 1.5) { float g = nz(vec3(z*34.+uT*2.2,vR.y*90.,vR.x*90.+uT)); outgoingLight *= 1.-.25*A; outgoingLight += A*(vec3(.16,.34,.44)*pow(fz,2.5) + vec3(.008,.030,.042) + vec3(.55,.75,.85)*smoothstep(.70,.82,g)*.45); }
    else if (uKind < 2.5) { float sd = floor(uT*16.+.001)*3.7; vec3 q = vec3(vR.z*30.+sd, vR.y*46.+sd, vR.x*46.); q += .9*(vec3(nz(q*2.3),nz(q*2.3+9.),0.)-.5); float n = abs(nz(q)-.5), m = nz(vec3(vR.z*9.-uT*7.,sd,3.)); float on = smoothstep(.32,.62,m); outgoingLight += A*on*(vec3(3.2,2.8,4.2)*smoothstep(.026,.004,n) + vec3(.34,.17,.95)*pow(smoothstep(.20,.0,n),2.)*.8) + A*vec3(.05,.03,.13)*(.4+fz); }
    else { float h = A*smoothstep(.080,.20,z)*(smoothstep(.66,.0,fr)*.92+.10)*(.55+.75*nz(vec3(z*17.-uT*1.4,fr*3.,uT*1.8))); outgoingLight += mix(vec3(.75,.045,.006), vec3(3.4,1.25,.30), clamp(h*h*1.25,0.,1.))*h*1.35; } }`;
const steelMat = (o, uni, rot) => surf({ rough: .2, metal: 1, ...o }, 'steel' + !!rot, { ...BL, uni, pars: PARS,
  hgt: `return .00004*nz(vec3(p.z*9.,f.y*300.,f.z*7.))*ft(.0006) + .00012*nz(vec3(p.z*30.,f.y*9.,f.z)) + (uKind>.5&&uKind<1.5 ? uElA*.0011*fd(vec3(p.z*24.+uT*1.5,p.y*62.,p.x*62.)) : 0.)${rot ? ' - .0011*smoothstep(.50,.72,nz(p*150.)*.55+nz(p*42.)*.5)*step(f.z,6.5)' : ''};`,
  code: `float id = floor(vF.z+.5), fr = vF.y, z = vF.x, n = nz(vec3(z*16.,fr*3.,id)), m = nz(vec3(z*90.,fr*14.,id*5.)), g = nz(vec3(z*7.,fr*230.,id*9.));
    float wav = .30+.10*(nz(vec3(z*42.,1.,1.))-.5)+.07*(nz(vec3(z*150.,2.,3.))-.5), ham = (1.-smoothstep(wav-.05,wav+.035,fr))*step(id,1.5); // hamon: frosted, hard edge steel
    c = mix(c, vec3(.74,.755,.77), ham*.75); gR = mix(.15,.36,ham) + n*.10; c *= mix(.86,1.08,g); if (id>1.5&&id<3.5) c *= .72; if (fr<.035) { c = vec3(.78); gR = .12; }
    float sc = smoothstep(.030,.0,abs(nz(vec3(z*26.+fr*9.,fr*44.-z*30.,id))-.5))*ft(.0009); gR += .22*sc; c *= 1.-.12*sc; gR += .22*smoothstep(.55,.8,nz(vec3(z*24.,fr*2.5,id*3.+9.))); // hairline scratches, finger smudges
    c *= mix(.45,1.,smoothstep(.078,.100,z)); // old grease where the blade meets the guard
    ${rot ? 'float ru = nz(vR*42.)*.5+nz(vR*150.)*.35+n*.25; float k = smoothstep(.48,.62,ru); c = mix(c*vec3(.60,.58,.58), mix(vec3(.115,.045,.022),vec3(.030,.020,.018),smoothstep(.6,.78,ru)), k); gM = mix(1.,.0,k); gR = mix(gR+.20,.92,k);' : ''} if (id>6.5) { c = vec3(.10,.09,.09); gM = .4; gR = .7; }
    float zz = z-.12; if(id<6.5&&id>.5&&zz>0.&&zz<.055){ float w=abs(fract((zz-.008)/.0127)-.5)*2., yy=abs(fr-.56); float on = max(max(line(zz-.002,.0014),line(zz-.053,.0012)), (zz>.008&&zz<.046) ? 1.-st(.8,yy/.2+(1.-w)) : 0.); c = mix(c, vec3(.52,.34,.12)*${rot ? '.35' : '(.6+.6*m)'}, on*step(.25,m)); gR = mix(gR,.38,on); } if (uKind>.5&&uKind<1.5) gR = mix(gR,.07,uElA);`,
  out: REFL(CHARGE) });
const brassMat = (o, uni, old) => surf({ rough: .38, metal: 1, ...o }, 'brass' + !!old, { ...POS, uni, pars: PARS,
  hgt: 'return .0009*nz(p*85.) + .00022*nz(p*420.)*ft(.003);', code: `float n = nz(vR*70.), m = mix(.5,nz(vR*260.),ft(.004)), pt = smoothstep(${old ? '.30,.55' : '.48,.72'}, n*.65+m*.35); c *= mix(.80,1.12,m); c = mix(c, vec3(.060,.050,.034), pt*.85); gM = mix(1.,.25,pt); gR = mix(.30,.78,pt)+m*.12;`, out: REFL('') });

// camera-facing sprites. kind: 0 smoke, 1 ember, 2 licking flame, 3 water bead. uDir = world direction the long axis follows
const GN = `float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n`;
function sprites(n, uT) {
  const g = new THREE.InstancedBufferGeometry(), c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), d = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), l = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ct', c); g.setAttribute('dt', d); g.setAttribute('ln', l); g.instanceCount = n; const dir = { value: V(0, 1, 0) };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT, uDir: dir }, vertexShader: 'attribute vec3 ct; attribute vec4 dt; attribute float ln; uniform vec3 uDir; varying vec2 q; varying vec4 vD; void main(){ q=position.xy; vD=dt; vec4 mv=modelViewMatrix*vec4(ct,1.); vec2 u=(viewMatrix*vec4(uDir,0.)).xy; float l=length(u); u=l>1e-3?u/l:vec2(0.,1.); mv.xy+=(vec2(u.y,-u.x)*q.x+u*q.y*mix(1.,ln,l))*dt.x; mv.z+=dt.x*.35; gl_Position=projectionMatrix*mv; }',
    fragmentShader: `varying vec2 q; varying vec4 vD; uniform float uT; ${GN} void main(){ float r=length(q); if(vD.y<=.001) discard;
      if(vD.w>2.5){ if(r>1.) discard; float nz=sqrt(1.-r*r), f=pow(1.-nz,2.); vec3 c=vec3(.015,.035,.045)+vec3(.30,.44,.54)*f+vec3(.55,.24,.18)*smoothstep(.55,.95,dot(q,vec2(-.5,-.6))+.3)*.5+vec3(2.2,2.3,2.4)*smoothstep(.24,.08,length(q-vec2(-.32,.38))); float a=smoothstep(1.,.88,r)*vD.y; gl_FragColor=vec4(c*a,a*(.22+.5*f)); return; }
      if(vD.w>1.5){ float y=q.y*.5+.5; vec2 p=vec2(q.x*(1.05+1.5*y*y),q.y); p.x+=(vn(vec2(q.y*1.6-uT*3.4,vD.z*31.))-.5)*1.1*y; vec2 w=vec2(p.x*1.7+vD.z*23.,q.y*1.15-uT*3.6+vD.z*11.); w+=(vec2(vn(w*1.7),vn(w*1.7+5.))-.5)*.9; float n=vn(w)*.55+vn(w*2.2)*.29+vn(w*4.7)*.16, d=1.-length(vec2(p.x*1.15,p.y))-n*(.30+.75*y)+.10; float e=smoothstep(.0,.62,d); vec3 c=mix(vec3(.85,.07,.008),vec3(2.0,.52,.06),smoothstep(.08,.45,e)); c=mix(c,vec3(2.7,1.45,.42),smoothstep(.45,.95,e)*(1.-.6*y)); e*=vD.y; gl_FragColor=vec4(c*e,e*.32); return; }
      if(vD.w>.5){ float e=pow(max(0.,1.-r),2.2)*(.5+.8*vn(q*2.5+vD.z*9.))*vD.y; gl_FragColor=vec4(vec3(2.4,.30,.08)*e,e*.3); return; }
      vec2 w=q*1.6+vD.z*17.; w+=1.3*vec2(vn(w*1.3),vn(w*1.3+7.)); float n=vn(w)*.6+vn(w*2.3)*.28+vn(w*5.1)*.12; float a=smoothstep(1.,.25,r+(.5-n)*1.1)*smoothstep(.22,.62,n)*vD.y; gl_FragColor=vec4(mix(vec3(.012,.010,.014),vec3(.075,.060,.068),smoothstep(.4,.8,n)*(.5+.5*q.y))*a,a); }` }));
  m.frustumCulled = false; m.renderOrder = 4; return { mesh: m, n, dir: dir.value, set(i, p, s, a, seed, kind = 0, len = 1) { c.setXYZ(i, p.x, p.y, p.z); d.setXYZW(i, s, a, seed, kind); l.setX(i, len); }, done() { c.needsUpdate = d.needsUpdate = l.needsUpdate = true; } };
}
// hair-thin electric filaments: camera-facing ribbons with a hot core and a soft violet skirt
function hairs(n, m) {
  const N = n * m * 2, P = new Float32Array(N * 3), T = new Float32Array(N * 3), S = new Float32Array(N * 3), ix = [], g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = (i * m + j) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('tn', new THREE.BufferAttribute(T, 3)); g.setAttribute('sw', new THREE.BufferAttribute(S, 3)); g.setIndex(ix);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 tn,sw; varying vec3 v; void main(){ v=sw; vec4 mv=modelViewMatrix*vec4(position,1.); vec2 t=(modelViewMatrix*vec4(tn,0.)).xy; t/=max(length(t),1e-5); mv.xy+=vec2(-t.y,t.x)*sw.x*sw.y; gl_Position=projectionMatrix*mv; }', fragmentShader: 'varying vec3 v; void main(){ float x=abs(v.x), c=smoothstep(.16,.05,x), h=pow(max(0.,1.-x),3.); gl_FragColor=vec4((vec3(3.4,3.,4.4)*c+vec3(.36,.18,1.05)*h*.55)*v.z,1.); }' })); o.frustumCulled = false; o.renderOrder = 5;
  return { mesh: o, set(i, pts, w, a) { for (let j = 0; j < m; j++) { const p = pts[j], u = pts[Math.min(m - 1, j + 1)], q = pts[Math.max(0, j - 1)]; for (let s = 0; s < 2; s++) { const k = ((i * m + j) * 2 + s) * 3; P[k] = p.x; P[k + 1] = p.y; P[k + 2] = p.z; T[k] = u.x - q.x; T[k + 1] = u.y - q.y; T[k + 2] = u.z - q.z; S[k] = s ? 1 : -1; S[k + 1] = w * (.35 + .65 * Math.sin(Math.PI * j / (m - 1))); S[k + 2] = a * Math.min(1, (m - 1 - j) / 4); } } }, done() { for (const k in g.attributes) g.attributes[k].needsUpdate = true; } };
}
// thin film of running water over the steel, thicker where it gathers
function film(g, uT, uA) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT, uA }, vertexShader: `attribute vec3 onormal; uniform float uT,uA; varying vec3 vN,vP; varying float vH; ${GN} void main(){ float h=vn(vec2(position.z*30.-uT*3.2,sign(onormal.x)*4.+position.y*30.)); h=h*h*(.6+.8*vn(vec2(position.z*9.-uT*1.3,7.))); vH=h; vec4 mv=modelViewMatrix*vec4(position+onormal*(.0008+.0062*h)*uA,1.); vN=normalMatrix*onormal; vP=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN,vP; varying float vH; uniform float uT,uA; void main(){ vec3 X=dFdx(vP),Y=dFdy(vP); vec3 n=normalize(normalize(vN)+.55*normalize(cross(X,Y))), v=normalize(-vP); float f=pow(1.-clamp(dot(n,v),0.,1.),2.6); vec3 r=(vec4(reflect(-v,n),0.)*viewMatrix).xyz; vec3 e=vec3(.10,.15,.22)+vec3(1.5,.75,.60)*smoothstep(.88,.98,dot(r,normalize(vec3(-.45,.45,-.78))))+vec3(.75,.88,1.05)*smoothstep(.62,.92,dot(r,normalize(vec3(.5,.55,.8)))); float a=(.06+.62*f+.30*smoothstep(.45,.8,vH))*uA; gl_FragColor=vec4(e*(.35+.9*f)+vec3(.010,.035,.045),a); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; return o;
}
const KIND = { water: 1, lightning: 2, fire: 3 };

export function buildSword(kind = 'veer') {
  const K = kind === 'kaal', L = LEN[K ? 'kaal' : 'veer'], S = DIM[K ? 'kaal' : 'veer'].hipY / .93, root = new THREE.Group(), r = rng(K ? 77 : 3);
  const uT = { value: 0 }, uni = { uT, uKind: { value: 0 }, uElA: { value: 0 }, uRefl: { value: K ? .45 : .75 } }, uH = { ...uni, uRefl: { value: K ? .35 : .9 } };
  const steel = steelMat({ color: K ? '#9b9a9c' : '#c3c6ca', shade: '#c8c8d4', rim: .5 }, uni, K), brass = brassMat({ color: K ? '#6b5636' : '#b08542', shade: '#c0b0b0', rim: .5 }, uH, K);
  // blade
  const pieces = [], gaps = []; let blades;
  if (!K) blades = [bladePiece(L, F.map(() => Z0), F.map(() => L), 64)];
  else { // six shards with jagged breaks
    const cuts = [.215, .36, .485, .64, .79], zig = cuts.map(() => { const a = (r() - .5) * .05, s = r() < .5 ? 1 : -1; return F.map((f, i) => (f - .5) * a + (i % 2 ? 1 : -1) * s * (.004 + r() * .006)); }), gw = .017; blades = [];
    for (let i = 0; i <= cuts.length; i++) { const a = i ? zig[i - 1].map(z => cuts[i - 1] + gw + z) : F.map(() => Z0), b = i < cuts.length ? zig[i].map(z => cuts[i] - gw + z * .8) : F.map(() => L); blades.push(bladePiece(L, a, b, i === 5 ? 26 : 12)); } gaps.push(...cuts);
  }
  const halos = [];
  blades.forEach((g, i) => { const m = mesh(smoothNormals(g), steel, 0, root); if (K && i) { m.position.set((r() - .5) * .0035, (r() - .5) * .003, 0); m.rotation.set((r() - .5) * .004, 0, (r() - .5) * .09); } const h = film(g, uT, uni.uElA); m.add(h); halos.push(h); pieces.push(m); });
  // hilt: grip (fits a 5 cm fist, long enough for the second hand), quillons, langets, disc pommel
  const zb = -.115 * S - .056, gz = .062;
  { const n = 150, sd = 16, p = [], uv = [], ix = [], turns = Math.round((gz - zb) / .0155); for (let i = 0; i <= n; i++) for (let j = 0; j <= sd; j++) { const z = lerp(zb, gz, i / n), a = j / sd * PI2, w = Math.abs(Math.sin(Math.PI * (i / n * turns + j / sd))), sw = 1 + .1 * Math.sin((i / n) * Math.PI), q = .0014 * Math.sqrt(w); p.push(Math.cos(a) * (.0132 * sw + q), Math.sin(a) * (.0165 * sw + q), z); uv.push(j / sd, i / n * turns); }
    for (let i = 0; i < n; i++) for (let j = 0; j < sd; j++) { const a = i * (sd + 1) + j, b = a + sd + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    // cord wound round a leather core: twisted strands, dark with sweat where the hand sits
    mesh(g, surf({ color: K ? '#33241f' : '#6a2c1c', shade: '#b0a0b0', rough: .82, rim: .35 }, 'grip', { attrs: '', vert: 'vR = position; vF = vec4(uv, 0., 0.);', spec: .5,
      hgt: 'float w = f.y+f.x, e = fract(w), s = sin((f.x*15.+e*2.2)*6.28318); return .0006*s*ft(.0035)*smoothstep(0.,.2,e)*smoothstep(1.,.8,e) + .0004*nz(p*300.);',
      code: 'float w = vF.y+vF.x, e = fract(w), s = sin((vF.x*15.+e*2.2)*6.28318), n = nz(vR*60.), m = nz(vR*300.); c *= mix(.30,1.,smoothstep(0.,.22,min(e,1.-e)*2.)); c *= mix(1.,.80+.25*s,ft(.0035)); c *= mix(.62,1.3,n*.6+m*.4); float h = smoothstep(.45,.7,n); c = mix(c, c*vec3(.45,.42,.42), h*.7); gR = mix(.88,.52,h);' }), 0, root); }
  const hilt = [], q = lathe([[-.062, 0], [-.0605, .0055], [-.056, .0088], [-.0505, .0088], [-.046, .0055], [-.038, .0048], [-.018, .0072], [-.010, .0115], [.010, .0115], [.018, .0072], [.038, .0048], [.046, .0055], [.0505, .0088], [.056, .0088], [.0605, .0055], [.062, 0]], 14); q.rotateX(Math.PI / 2).translate(0, 0, gz + .009); hilt.push(q);
  const sh = new THREE.Shape(); sh.moveTo(.0135, 0); sh.lineTo(.0135, .016); sh.quadraticCurveTo(.0125, .034, 0, .054); sh.quadraticCurveTo(-.0125, .034, -.0135, .016); sh.lineTo(-.0135, 0); // langets: shape x -> Y, y -> Z, depth -> X
  for (const x of [.0055, -.0077]) hilt.push(new THREE.ExtrudeGeometry(sh, { depth: .0022, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 1, curveSegments: 6 }).applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))).translate(x, 0, gz + .008));
  hilt.push(lathe([[gz - .009, 0], [gz - .009, .0175], [gz - .006, .0195], [gz - .002, .0195], [gz + .002, .0165], [gz + .002, 0]], 18), lathe([[zb - .001, 0], [zb - .001, .0165], [zb + .003, .019], [zb + .006, .019], [zb + .009, .0165], [zb + .009, 0]], 18));
  hilt.push(lathe([[-.043, 0], [-.041, .0035], [-.034, .0055], [-.031, .0045], [-.028, .010], [-.022, .0155], [-.0165, .018], [-.0155, .031], [-.0135, .0365], [-.0095, .0385], [-.0065, .0365], [-.0055, .031], [-.002, .018], [.003, .0145], [.003, 0]], 28).rotateX(-.12).translate(0, 0, zb));
  mesh(merge(hilt), brass, 0, root);

  // broken blade: red ember core and curling black smoke in every gap
  const NS = 8, sm = K ? sprites(gaps.length * NS, uT) : null; if (sm) root.add(sm.mesh);
  // elements: steel first (see CHARGE), then a little matter leaving it
  const SP = K ? null : sprites(72, uT), HR = K ? null : hairs(11, 18); if (SP) root.add(SP.mesh, HR.mesh); let el = null, amt = 0, T = 0;
  const axis = z => { const a = profile(z, L); return (a.top + a.bot) / 2; }, up = V(0, 1, 0), wq = new THREE.Quaternion(), rs = rng(19), S0 = Array.from({ length: 72 }, () => [rs(), rs(), rs(), rs()]), OFF = V();
  const fx = {
    water(t, k) { for (let i = 0; i < SP.n; i++) { const d = S0[i], per = .5 + d[1] * .5, f = ((d[0] * 9 + t) / per) % 1, on = i < 42, z = lerp(.16, L, d[2]), hang = .35, fall = Math.max(0, f - hang) * per, p = V(0, profile(z, L).bot, z).addScaledVector(up, -.004 - 4.2 * fall * fall).add(V((d[3] - .5) * .007, 0, 0)); if (on) SP.set(i, p, (.0022 + .0030 * d[3]) * Math.min(1, f / hang) * k, .95 * smooth(1, .8, f), d[3], 3, 1.15 + 3.2 * fall); else SP.set(i, OFF, 0, 0, 0); } },
    fire(t, k) { for (let i = 0; i < SP.n; i++) { const d = S0[i]; if (i >= 60) { const f = (d[0] + t * (1 + d[1])) % 1, z = lerp(.2, L, d[2]); SP.set(i, V((d[3] - .5) * .05 * f, axis(z), z - .1 * f).addScaledVector(up, f * .20), .0045, k * (1 - f), d[3], 1); continue; }
      const f = (d[0] + t * (1.5 + d[1] * .9)) % 1, z = lerp(.13, L - .015, (i + d[2]) / 60), b = Math.sin(Math.PI * Math.min(1, f * 1.15) ** .6), s = (.017 + .020 * d[3]) * (.7 + .5 * f) * (.6 + .4 * k); SP.set(i, V((d[2] - .5) * .008, lerp(profile(z, L).bot, profile(z, L).top, .35 + .5 * d[1]), z - .035 * f * f).addScaledVector(up, .008 + f * .055), s, .62 * Math.max(0, b) * k, d[3], 2, 2.1); } },
    lightning(t, k) { const q = rng(Math.floor(t * 16 + 1e-3) * 13 + 5); for (let i = 0; i < 11; i++) { const hop = i > 6, z0 = lerp(.10, L - .12, q()), ln = hop ? .05 + q() * .09 : .16 + q() * .26, a0 = q() * PI2, tw = (q() - .5) * 5, p = []; let jx = 0, jy = 0; for (let j = 0; j < 18; j++) { const s = j / 17, z = Math.min(L + .02, z0 + ln * s), a = a0 + tw * s, b = profile(Math.min(z, L - .002), L), H = (b.top - b.bot) / 2; jx = jx * .6 + (q() - .5) * .006; jy = jy * .6 + (q() - .5) * .009; const o = hop ? .050 * Math.sin(Math.PI * s) * (i % 2 ? 1 : .6) : .002 + .006 * Math.sin(Math.PI * s); p.push(V(Math.cos(a) * (.0045 + o * .7) + jx, axis(z) + Math.sin(a) * (H + o) + jy, z)); } HR.set(i, p, hop ? .0042 : .0052, k * (.35 + .65 * q())); } HR.done(); },
  };

  function update(t = T) {
    T = t; uT.value = t; root.updateWorldMatrix(true, false); up.set(0, 1, 0).applyQuaternion(root.getWorldQuaternion(wq).invert());
    if (K) { gaps.forEach((z, g) => { const y = axis(z), fl = .8 + .2 * Math.sin(t * 9 + g * 2.3) * Math.sin(t * 5.3 + g);
      for (let i = 0; i < NS - 1; i++) { const f = (i / (NS - 1) + g * .137 + t * .55) % 1, a = g * 2.1 + i * 2.4; sm.set(g * NS + i, V(Math.sin(a) * .010 + Math.sin(f * 5 + a) * .010 * f, y - .004, z + Math.cos(a) * .012).addScaledVector(up, f * .095), .017 + .034 * f, .92 * Math.min(1, f * 6) * (1 - f) ** 1.1, (g * 7 + i) * .173 % 1); }
      sm.set(g * NS + NS - 1, V(0, y, z), .030, fl, g * .31, 1); }); sm.done(); }
    if (SP) { const on = el && amt > .01; SP.mesh.visible = !!on && el !== 'lightning'; HR.mesh.visible = !!on && el === 'lightning'; if (on) { fx[el](t, amt); SP.done(); } }
  }
  function setElement(name, amount = 1, t = T) {
    el = KIND[name] ? name : null; amt = el ? clamp(amount) : 0; uni.uKind.value = amt > .01 ? KIND[el] : 0; uni.uElA.value = amt; halos.forEach(h => { h.visible = el === 'water' && amt > .01; }); update(t);
  }
  root.traverse(o => { o.receiveShadow = false; }); // the shadow map is far too coarse for a 4 cm blade
  setElement(null, 0, 0); return { root, setElement, update };
}
