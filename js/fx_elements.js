// Element effects as filmed simulation: waterSlash, lightningArc, fireDragon. Pure functions of (k, t).
// Water = refracting torn sheet + thousands of droplets + mist. Lightning = hair-thin fractal filaments. Fire = noise-eroded flame ribbons around a burning head.
// Each call returns { group, update(k, t), light } ; add group to the SCENE (it is in world space).
// light = { pos:Vector3, color:'#hex', power } is refreshed by update() so the scene can drive its flash light.
import { THREE, V, clamp, lerp, smooth, rng } from './core.js';
import { Cards, Strips, Puffs, STREAK, NX, NOISE_TEX } from './fx_hits.js';
const TAU = Math.PI * 2, { sin, cos, abs, max, min, floor, pow, PI, hypot, sqrt } = Math;
const rgb = (r, g, b) => new THREE.Color(r, g, b);
const vec = (a, d) => a ? (a.isVector3 ? a.clone() : V(...a)) : d;
const perp = d => { const p = abs(d.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); return p.addScaledVector(d, -p.dot(d)).normalize(); };

// ---------- immediate-mode geometry ----------
class Geo {
  constructor(maxV) {
    this.maxV = maxV; this.P = new Float32Array(maxV * 3); this.N = new Float32Array(maxV * 3); this.D = new Float32Array(maxV * 4); this.I = new Uint32Array(maxV * 6);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3)); g.setAttribute('aD', new THREE.BufferAttribute(this.D, 4)); g.setIndex(new THREE.BufferAttribute(this.I, 1));
    this.o = { x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, d: 0 }; this.reset();
  }
  reset() { this.n = 0; this.m = 0; this.mat = null; this.full = false; }
  // f(i, j, o) fills o. Outward = d/di x d/dj. wrap: last column sits on the first.
  grid(nu, nv, wrap, f) {
    const { P, N, D, I, o } = this, b = this.n; if (b + nu * nv > this.maxV) { if (!this.full) console.error('fx geo full ' + this.maxV); this.full = true; return; }
    const e = this.mat?.elements;
    for (let i = 0, k = b; i < nu; i++) for (let j = 0; j < nv; j++, k++) {
      f(i, j, o); let { x, y, z } = o; if (e) { const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13]; z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; y = Y; }
      P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; D[k * 4] = o.a; D[k * 4 + 1] = o.b; D[k * 4 + 2] = o.c; D[k * 4 + 3] = o.d;
    }
    const at = (i, j) => (b + i * nv + j) * 3;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const p = at(min(nu - 1, i + 1), j), q = at(max(0, i - 1), j), r = wrap ? at(i, (j + 1) % (nv - 1)) : at(i, min(nv - 1, j + 1)), s = wrap ? at(i, (j - 1 + nv - 1) % (nv - 1)) : at(i, max(0, j - 1));
      const ax = P[p] - P[q], ay = P[p + 1] - P[q + 1], az = P[p + 2] - P[q + 2], bx = P[r] - P[s], by = P[r + 1] - P[s + 1], bz = P[r + 2] - P[s + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = hypot(x, y, z) || 1, k = at(i, j); N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
    }
    let m = this.m; for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = b + i * nv + j, c = a + nv; I[m++] = a; I[m++] = c; I[m++] = c + 1; I[m++] = a; I[m++] = c + 1; I[m++] = a + 1; }
    this.m = m; this.n += nu * nv;
  }
  // Curved flat blade (flame tongue, claw, tooth, horn). p root, d direction, n bend direction (unit, perpendicular to d).
  // aD = (along 0..1, signed across, dissolve, kind + heat)
  tongue(p, d, n, { len = 1, w = .1, th = .4, curl = 0, sway = 0, ph = 0, rows = 8, cols = 7, dis = 0, kind = 0, heat = .5, prof, a0 = 0 } = {}) {
    const bx = d.y * n.z - d.z * n.y, by = d.z * n.x - d.x * n.z, bz = d.x * n.y - d.y * n.x; let x = p.x, y = p.y, z = p.z, li = -1, cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, wi = 0; const st = len / (rows - 1);
    this.grid(rows, cols, true, (i, j, o) => {
      if (i !== li) {
        const s = i / (rows - 1), g = a0 + curl * s * s + sway * sin(s * 3.6 + ph) * (.35 + s), c = cos(g), q = sin(g), tx = d.x * c + n.x * q, ty = d.y * c + n.y * q, tz = d.z * c + n.z * q;
        if (i) { x += tx * st; y += ty * st; z += tz * st; } cx = x; cy = y; cz = z; ax = n.x * c - d.x * q; ay = n.y * c - d.y * q; az = n.z * c - d.z * q; li = i;
        wi = w * (prof ? prof(s) : pow(1 - s, .8) * (.5 + 1.35 * s)) + .0006;
      }
      const a = j / (cols - 1) * TAU, C = cos(a) * wi, S = -sin(a) * wi * th; o.x = cx + ax * C + bx * S; o.y = cy + ay * C + by * S; o.z = cz + az * C + bz * S; o.a = i / (rows - 1); o.b = cos(a); o.c = dis; o.d = kind + min(.98, max(0, heat));
    });
  }
  blob(p, r, d, stretch = 1, { kind = 2, dis = 0, nu = 9, nv = 12, heat = .5 } = {}) { // ellipsoid, long along d, tail pointed when stretched
    const A = perp(d), B = V().crossVectors(A, d);
    this.grid(nu, nv, true, (i, j, o) => {
      const s = i / (nu - 1), a = s * PI, b = j / (nv - 1) * TAU, R = r * max(.004, sin(a)) * (1 - .55 * (stretch > 1.15 ? 1 - s : 0)), L = -cos(a) * r * stretch, c = cos(b) * R, q = sin(b) * R;
      o.x = p.x + d.x * L + A.x * c + B.x * q; o.y = p.y + d.y * L + A.y * c + B.y * q; o.z = p.z + d.z * L + A.z * c + B.z * q; o.a = s; o.b = b / TAU; o.c = dis; o.d = kind + heat;
    });
  }
  done() { const g = this.g; g.setDrawRange(0, this.m); for (const n of ['position', 'normal', 'aD']) { const a = g.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } g.index.clearUpdateRanges(); g.index.addUpdateRange(0, this.m); g.index.needsUpdate = true; return g; }
}

// =====================================================================================================
// WATER
// =====================================================================================================
// The sheet is a transmissive physical material, so three.js hands it a picture of the scene behind; the shader below replaces the stock one
// and bends that picture through the water. aD = metres along, 0..1 up the sheet, dissolve, kind (0/1 slash front/back, 4/5 wave front/back).
function waterMat(seed) {
  const m = new THREE.MeshPhysicalMaterial({ transmission: 1, side: THREE.FrontSide }), u = { nz: { value: NOISE_TEX }, uT: { value: 0 }, uSeed: { value: seed * .37 % 7 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    const UV = `vec2 fuv(vec4 D){ return D.w>3.5 ? vec2(D.x*.17,D.y*.30-uT*.42)+uSeed : vec2(D.x*.13-uT*.25,D.y*.42)+uSeed; }`;
    s.vertexShader = `attribute vec4 aD; uniform sampler2D nz; uniform float uT,uSeed; varying vec3 vN,vW; varying vec4 vD; ${UV}
      void main(){ vD=aD; float A=aD.w>3.5?.95:.24; vec4 n=textureLod(nz,fuv(aD)*.8,2.), n2=textureLod(nz,fuv(aD)*2.3+.3,1.); vec3 p=position+((n.rgb-.5)*A+(n2.gbr-.5)*A*.35)*smoothstep(0.,.3,aD.y)+normal*(n2.r-.4)*A*.22;
      vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
    s.fragmentShader = `uniform sampler2D transmissionSamplerMap; uniform vec2 transmissionSamplerSize; uniform float uT,uSeed; varying vec3 vN,vW; varying vec4 vD; ${NX} ${UV}
      vec3 env(vec3 n){ vec3 c=mix(vec3(.13,.12,.17),vec3(.045,.065,.125),smoothstep(-.05,.7,n.y)); c=mix(c,vec3(.032,.030,.034),smoothstep(.02,-.2,n.y)); float m=max(0.,dot(n,normalize(vec3(-.45,.45,-.78)))); return c*1.5*vec3(.8,1.,1.25)+vec3(2.2,1.0,.85)*pow(m,60.)+vec3(.10,.10,.14)*pow(m,3.)+vec3(.55,.80,1.2)*pow(max(0.,dot(n,normalize(vec3(.5,.55,.8)))),6.); }
      float hgt(vec2 f){ vec4 a=textureLod(nz,f,1.); return a.r*.55+textureLod(nz,f*vec2(2.6,2.1)+(a.rg-.5)*.16,1.).r*.34+textureLod(nz,f*vec2(7.,5.5),1.).r*.10; }
      vec3 bend(vec3 P,vec3 N,vec2 f,float k){ vec3 X=dFdx(P),Y=dFdy(P),a=cross(Y,N),b=cross(N,X); float d=dot(X,a),h=hgt(f); vec2 e=vec2(.004,0.),gh=vec2(hgt(f+e)-h,hgt(f+e.yx)-h)/.004*k; vec3 g=sign(d)*(dot(gh,dFdx(f))*a+dot(gh,dFdy(f))*b); return normalize(abs(d)*N-g); }
      void main(){ bool wall=vD.w>3.5; float v=vD.y, dis=vD.z; vec2 f=fuv(vD); vec4 a=texture2D(nz,f); vec4 b=texture2D(nz,f*vec2(2.6,2.1)+(a.rg-.5)*.16); vec4 c=texture2D(nz,f*vec2(7.,5.5)+(b.rg-.5)*.12);
        float body=a.r*.46+b.b*.32+c.g*.22; float th=(wall?.29:.32)+(wall?.38:.32)*pow(v,wall?3.2:1.5)+.42*(1.-smoothstep(0.,wall?.02:.22,v))*(wall?0.:1.)+max(0.,dis)*.62; float q=body-th; float cov=smoothstep(0.,.035,q); if(cov<.03) discard; float T=smoothstep(0.,.30,q);
        vec3 V0=normalize(cameraPosition-vW), N=normalize(vN); float hs=wall?.55:.19; N=bend(vW,N,f,hs); float nv=dot(N,V0); if(nv<.02){ N=normalize(N+V0*(.06-nv)); nv=max(.02,dot(N,V0)); }
        vec2 uv=gl_FragCoord.xy/transmissionSamplerSize; vec3 back=texture2D(transmissionSamplerMap,uv).rgb; vec2 nxy=(viewMatrix*vec4(N,0.)).xy; vec2 of=-nxy*(.018+.055*T)/max(.6,length(cameraPosition-vW)*.45); vec3 thru=vec3(textureLod(transmissionSamplerMap,uv+of*.93,T*1.6).r,textureLod(transmissionSamplerMap,uv+of,T*1.6).g,textureLod(transmissionSamplerMap,uv+of*1.07,T*1.6).b);
        thru*=mix(vec3(1.),wall?vec3(.22,.46,.58):vec3(.36,.70,.90),T); float fr=.025+.62*pow(1.-nv,5.); vec3 R=reflect(-V0,N); float ml=max(0.,dot(R,moonD));
        vec3 col=thru*(1.-fr)+env(R)*fr+vec3(5.,2.9,2.4)*pow(ml,240.)+vec3(2.6,2.7,3.)*pow(max(0.,dot(R,normalize(vec3(.35,.6,.72)))),150.);
        float back2=pow(max(0.,dot(-V0,moonD)*.5+.5),2.); col+=vec3(.008,.060,.105)*T*(wall?.35+.6*back2:.6+1.6*back2)+vec3(.10,.13,.14)*pow(b.b,5.)*T*.5;
        float fz=texture2D(nz,f*(wall?vec2(31.,17.):vec2(19.,14.))+c.rg*.1).a; float fine=wall?c.a*.35+b.a*.25+fz*.5:c.a*.5+fz*.5; float fo=smoothstep(.085,.0,q)*.95+smoothstep(.62,1.02,v+(b.r-.5)*.55)*.95+(wall?smoothstep(.56,.78,b.b*.6+c.b*.4)*.40+smoothstep(.16,.0,v)*.75+smoothstep(.62,.95,v)*.28:smoothstep(.60,.78,b.b)*.28); fo=wall?smoothstep(.24,.90,fo*1.45-fine*1.15)*.50:smoothstep(.22,.85,fo*1.35-fine*.66)*.9;
        vec3 fc=vec3(.50,.54,.58)*(.28+.62*smoothstep(-.4,1.,dot(N,normalize(vec3(.2,.6,.75))))+.5*smoothstep(0.,1.,dot(N,moonD)))*(wall?.25+1.35*fz*(.5+c.a):.75+.5*fine); col=mix(col,fc,fo);
        gl_FragColor=vec4(mix(back,col,cov),1.); }`;
  };
  m.customProgramCacheKey = () => 'fxwater2'; return { m, u };
}

// section of a breaking wave: centre line that climbs, throws forward and curls in.
const NS = 22;
function section(curl, lean = 0) {
  const a0 = 2.25 - lean, turn = 5.5 * curl, L = 1.55, f = [], h = [], dir = []; let x = 0, y = 0;
  for (let i = 0; i <= NS * 2; i++) { const v = i / (NS * 2), a = a0 - turn * pow(v, 1.55); f.push(x); h.push(y); dir.push(a); x += cos(a) * L / (NS * 2); y += sin(a) * L / (NS * 2); }
  const at = (A, v) => { const q = clamp(v) * NS * 2, i = min(NS * 2 - 1, floor(q)); return lerp(A[i], A[i + 1], q - i); };
  return (v, len) => { const w = v * len; return [at(f, w), at(h, w), at(dir, w)]; };
}

// from, to = start and end of the sword path; the arc has angle `sweep` (radians, or degrees if > 7) about `normal`.
// centre is solved from from/to/sweep unless `center` is given; `radius` overrides the size about that centre.
// wave:true adds a breaking wave that runs `travel` metres along `dir` on the deck (`ground`), `width` across, `height` tall.
export function waterSlash(o = {}) {
  const from = vec(o.from, V(-.9, 1.9, .3)), to = vec(o.to, V(.9, .5, .3)), N = vec(o.normal, V(0, 0, 1)).normalize(); let sweep = o.sweep ?? 3.6; if (abs(sweep) > 7) sweep *= PI / 180;
  const seed = o.seed || 1, group = new THREE.Group(), geo = new Geo(60000), M = waterMat(seed), skin = new THREE.Mesh(geo.g, M.m); skin.frustumCulled = false; group.add(skin);
  const drops = new Cards(o.wave ? 6500 : 3000, STREAK, { order: 5, depth: .45, minPx: .62 }), mist = new Puffs(o.wave ? 190 : 60, [rgb(.05, .06, .08), rgb(.17, .20, .23), rgb(.46, .40, .40)], 0, 0, .15); group.add(drops.group, mist.group);
  // arc
  const ch = to.clone().sub(from); ch.addScaledVector(N, -ch.dot(N)); let C, R;
  if (o.center) C = vec(o.center);
  else if (ch.length() < .05) C = from.clone().addScaledVector(perp(N), -(o.radius || 1.2));
  else { const h = ch.length() / 2; C = from.clone().addScaledVector(ch, .5).addScaledVector(V().crossVectors(N, ch).normalize(), h / Math.tan(sweep / 2)); }
  const X = from.clone().sub(C); X.addScaledVector(N, -X.dot(N)); const fit = X.length() || 1; X.normalize(); const Y = V().crossVectors(N, X); R = o.radius || fit; const lift = to.clone().sub(from).dot(N);
  const S0 = (o.size || .80) * R, flat = abs(N.y) > .7, sgn = flat ? Math.sign(N.y) : 1, tilt = o.tilt ?? .28;
  const mid = X.clone().multiplyScalar(cos(sweep / 2)).addScaledVector(Y, sin(sweep / 2)), wd = vec(o.dir, mid.clone().setY(0).length() > .3 ? mid.clone() : V(1, 0, 0)).setY(0).normalize();
  const W0 = C.clone().addScaledVector(wd, o.start ?? R * .5), gy = o.ground ?? 0, width = o.width || 4.2, height = o.height || 2.7, travel = o.travel ?? 5.5, side = V().crossVectors(V(0, 1, 0), wd);
  const light = { pos: C.clone(), color: '#4fb4ff', power: 0 }, rad = V(), tan = V(), H = V(), F = V(), P = V(), tp = V(), td = V(), tn = V();
  const frame = a => { rad.copy(X).multiplyScalar(cos(a)).addScaledVector(Y, sin(a)); tan.copy(X).multiplyScalar(-sin(a)).addScaledVector(Y, cos(a)); if (flat) { H.copy(N).multiplyScalar(sgn * .82).addScaledVector(rad, .57); F.copy(rad).multiplyScalar(.82).addScaledVector(N, -sgn * .57); } else { H.copy(rad).multiplyScalar(cos(tilt)).addScaledVector(N, -sin(tilt)); F.copy(N).multiplyScalar(cos(tilt)).addScaledVector(rad, sin(tilt)); } };
  // light through and off a drop: mostly dim water, some catch the moon, a few glint
  const DC = [rgb(.17, .21, .25), rgb(.26, .31, .36), rgb(.40, .44, .48), rgb(.70, .46, .40), rgb(1.05, 1.05, 1.1)], dcol = q => DC[q < .42 ? 0 : q < .74 ? 1 : q < .90 ? 2 : q < .985 ? 3 : 4], size = (q, m) => m * (.0016 + .0032 * q * q + .009 * pow(q, 14));
  const ax = V(), pt = V(), SH = 1 / 60;

  // generic curled sheet. sp(u) must fill P,H,F and return { S, curl, dis, su } ; W = d/du. flip when W x H != F.
  function sheet(nu, sp, kind) {
    const nv = NS * 2 + 1, rows = [];
    for (let i = 0; i < nu; i++) { const u = i / (nu - 1), r = sp(u); rows.push({ ...r, u, P: P.clone(), H: H.clone(), F: F.clone(), sec: section(r.curl, r.lean || 0) }); }
    const c = nu >> 1, w = rows[c + 1].P.clone().sub(rows[c].P); if (V().crossVectors(w, rows[c].H).dot(rows[c].F) < 0) rows.reverse();
    let li = -1, r;
    geo.grid(nu, nv, true, (i, j, q) => {
      if (i !== li) { r = rows[i]; li = i; }
      const front = j <= NS, v = front ? j / NS : (NS * 2 - j) / NS, [f, h, a] = r.sec(v, .95), tb = front ? -.01 * (1 - v) : (kind === 4 ? .20 * pow(1 - v, 1.6) + .02 * (1 - v) : .05 * pow(1 - v, 1.2) * smooth(0, .12, v) + .012 * (1 - v));
      const bf = f - sin(a) * tb, bh = h + cos(a) * tb * (kind === 4 ? .5 : 1); q.x = r.P.x + (r.F.x * bf + r.H.x * bh) * r.S; q.y = r.P.y + (r.F.y * bf + r.H.y * bh) * r.S; q.z = r.P.z + (r.F.z * bf + r.H.z * bh) * r.S;
      q.a = r.su; q.b = v; q.c = r.dis; q.d = kind + (front ? 0 : .3);
    });
    return rows;
  }
  const tipOf = (r, len, v = 1) => { const [f, h, a] = r.sec(v, len); tp.copy(r.P).addScaledVector(r.F, f * r.S).addScaledVector(r.H, h * r.S); td.copy(r.F).multiplyScalar(cos(a)).addScaledVector(r.H, sin(a)); tn.copy(r.F).multiplyScalar(sin(a)).addScaledVector(r.H, -cos(a)); };
  // spray torn off the lip in ragged gouts: every gout shares a direction and thins out with distance
  function spray(rows, n, reach, m, die, sd, drift, t) {
    const G = 14;
    for (let g = 0; g < n / G; g++) {
      const q = rng(seed * 131 + sd * 977 + g * 7 + 5); q(); q(); const u = q(), r = rows[min(rows.length - 1, floor(u * rows.length))]; if (r.S < .05 || q() < r.dis * .5 - .1) continue; const big = .25 + 1.5 * q() * q(), v0 = .55 + .45 * sqrt(q()); tipOf(r, .95, v0); const o0 = tp.clone(), d = td.clone().addScaledVector(tn, (q() - .7) * 1.1).addScaledVector(drift, .35 * q()), s2 = V().crossVectors(td, tn).multiplyScalar((q() - .5) * 1.0); d.add(s2);
      for (let i = 0; i < G; i++) { const e = q(), l = r.S * reach * big * e * (1.1 - .3 * die); pt.copy(o0).addScaledVector(d, l); const w = .02 + .16 * e; pt.x += (q() - .5) * w * r.S; pt.y += (q() - .5) * w * r.S - l * l * .35; pt.z += (q() - .5) * w * r.S; ax.copy(d).multiplyScalar((1.2 + 2.5 * q()) * SH).addScaledVector(drift, 1.4 * SH); ax.y -= l * .05; const z = q(); if (pt.y > gy) drops.add(pt, size(q(), m) * (1 - .4 * e), ax, dcol(z), (1 - .55 * e) * (1 - die * .8) * .85, 0, z > .9 ? .5 : .85); }
      if (q() < .16 && sd < 9) MI.push([o0.addScaledVector(d, r.S * reach * big * .4), r.S * (.10 + .16 * q()), q(), die * .8 + .1]);
    }
  }
  let MI = [];
  function update(k, t = 0) {
    geo.reset(); group.visible = k > 0 && k < 1; light.power = 0; if (!group.visible) return; M.u.uT.value = t; drops.begin(t); MI = [];
    const kr = o.wave ? k / .5 : k; light.pos.copy(C);
    if (kr < 1) { // ----- slash: a torn sheet of water dragged off the blade
      const hd = 1 - pow(1 - clamp(kr / .42), 2.2), tl = smooth(.3, 1.05, kr) * .7, sp = hd - tl, sw = .62 + .5 * smooth(.05, .5, kr), end = smooth(.48, .99, kr), curlK = .34 + .5 * smooth(.1, .6, kr), dsl = end * .95;
      const rows = sheet(150, u => { // u 0 = tail, 1 = head
        const p = tl + sp * u, a = p * sweep; frame(a); const cap = min(1, (1 - u) / .10), S = S0 * sw * (.16 + 1.10 * pow(u, 1.15)) * (.03 + .97 * smooth(0, .13, u)) * sqrt(max(.0004, 1 - pow(1 - cap, 2))) * (.86 + .10 * sin(p * 17 - t * 9) + .07 * sin(p * 41 + t * 5));
        P.copy(C).addScaledVector(rad, R * (1 + .10 * end + .025 * sin(p * 23 + seed)) - (flat ? .1 : .55) * S).addScaledVector(N, lift * p + .05 * R * sin(p * 13 + seed * 2)); return { S, curl: curlK * (.7 + .3 * u), dis: dsl * (1.2 - .35 * u) + .34 * pow(1 - u, 2.) + .42 * smooth(.72, 1, u), su: p * abs(sweep) * R };
      }, 0);
      for (let c = 0; c < 2; c++) { const rr = [.72, 1.17][c], off = [-.10, .16][c] * R, lag = [.10, .05][c], h2 = max(0, hd - lag), l2 = min(h2, tl * 1.1 + .04 * c); if (h2 - l2 > .04) sheet(90, u => { // thinner torn streams beside it
        const p = l2 + (h2 - l2) * u; frame(p * sweep); const S = S0 * sw * [.30, .24][c] * pow(sin(PI * clamp(.03 + u * .97)), .6) * (.7 + .4 * sin(p * 13 + c * 2 - t * 8)) + .002; P.copy(C).addScaledVector(rad, R * (rr + .06 * sin(p * 9 + c * 2 - t * 5))).addScaledVector(N, lift * p + off * (.4 + .8 * u) + R * .07 * cos(p * 11 + c)); return { S, curl: .7, dis: dsl * 1.1 + .20 + .12 * sin(p * 21 + c), su: p * abs(sweep) * R * 1.3 + c * 7 }; }, 0); }
      frame(hd * sweep); spray(rows, 1300, .55, 1, end, 1, tan, t); const hr = rows.filter(r => r.u > .72); if (hr.length && sp > .05) spray(hr, 500, .8, 1.1, end, 2, tan, t);
      for (let i = 0; i < 900; i++) { // thrown off along the tangent, falling
        const q = rng(seed * 311 + i + 9); q(); q(); const p = floor(q() * 26) / 26 + q() * .05, born = .42 * (1 - pow(1 - min(1, p), .45)), age = kr - born; if (age <= 0) continue; const lf = .25 + .7 * q(); if (age > lf) continue; frame(p * sweep); const T = age * (o.life || .8), s2 = .6 + 3.8 * q() * q();
        ax.copy(tan).multiplyScalar(s2).addScaledVector(rad, .2 + 2.2 * q() * q()).addScaledVector(F, (q() - .4) * 1.5); pt.copy(C).addScaledVector(rad, R * (.85 + .3 * q())).addScaledVector(ax, T); pt.y -= 4.9 * T * T; ax.y -= 9.8 * T; ax.multiplyScalar(SH); const z = q(); if (pt.y > gy) drops.add(pt, size(q(), 1.15), ax, dcol(z), .9 * (1 - pow(age / lf, 3)), 0, z > .9 ? .5 : .85);
      }
      frame(hd * sweep); light.pos.copy(C).addScaledVector(rad, R); light.power = 5 * smooth(0, .1, kr) * (1 - end);
    }
    const kw = o.wave ? clamp((k - .14) / .86) : 0;
    if (kw > 0) { // ----- breaking wave running down the deck
      const rise = 1 - pow(1 - clamp(kw / .34), 2), fall = smooth(.68, 1, kw), S = height * .98 * (.10 + .90 * rise) * (1 - .45 * fall), trv = travel * (1 - pow(1 - kw, 1.5)), curl = lerp(.18, 1, smooth(.04, .62, kw)) + .1 * fall, die = smooth(.66, 1.02, kw), base = W0.clone().addScaledVector(wd, trv); base.y = gy - .02;
      const rows = sheet(170, u => { const e = u * 2 - 1, m = 1 - pow(abs(e), 2.6), w = .80 + .14 * sin(u * 7 + seed) * cos(u * 3.1 - t * 2) + .07 * sin(u * 19 + t * 3 + seed), s = S * max(.02, pow(m, .62)) * w; P.copy(base).addScaledVector(side, e * width / 2 * (.8 + .2 * rise)).addScaledVector(wd, -.75 * e * e * height * .4 + .1 * sin(u * 9 + t * 3) + .05 * sin(u * 27 - t * 4)); H.set(0, 1, 0); F.copy(wd); return { S: s, curl: curl * (.80 + .14 * m + .08 * sin(u * 11 + seed)), dis: die * (.95 + .3 * abs(e)) + .25 * pow(abs(e), 5), su: u * width }; }, 4);
      spray(rows, 2200, .30, 1.5, die, 3, wd, t);
      const bore = (i, sd) => { const q = rng(seed * 57 + i * 3 + sd); q(); q(); const e = q() * 2 - 1; tp.copy(base).addScaledVector(side, e * width * .5).addScaledVector(wd, (q() < .75 ? .30 * q() : -.5 * q()) * S - .3 * e * e * height); tp.y = gy; return q; };
      for (let i = 0; i < 1300; i++) { const q = bore(floor(i / 16), 1); const j = rng(seed * 3 + i * 11 + 2); j(); j(); const T = (j() + t * (1.8 + j())) % 1, up = (.4 + 1.9 * j() * j()) * (.4 + .6 * rise) * sqrt(height); ax.copy(wd).multiplyScalar(1.2 * j() + .3).addScaledVector(side, (j() - .5) * 1.3).addScaledVector(V(0, 1, 0), up); pt.copy(tp).addScaledVector(side, (j() - .5) * .3 * height).addScaledVector(ax, T * .38); pt.y -= 4.9 * T * T * .14; ax.y -= 9.8 * T * .38; ax.multiplyScalar(SH); const z = j(); if (pt.y > gy) drops.add(pt, size(j(), 1.6), ax, dcol(z), (1 - T * T) * (1 - die) * .85, 0, .85); }
      for (let i = 0; i < 90; i++) { const q = bore(i, 500); MI.push([tp.clone().add(V((q() - .5) * .3, height * (.03 + .16 * q() * q()), (q() - .5) * .3)), height * (.07 + .11 * q()) * (.4 + .6 * rise), q(), .05 + die * .9]); }
      for (let i = 0; i < 2200; i++) { const q = rng(seed * 913 + i + 2); q(); q(); const born = .12 + .76 * floor(q() * 40) / 40 + .02 * q(), lf = .10 + .30 * q(), age = kw - born; if (age <= 0 || age > lf) continue; const T = age * (o.life || 1.1), e = q() * 2 - 1, bs = travel * (1 - pow(1 - born, 1.5)); ax.copy(wd).multiplyScalar(1.4 + 4.5 * q() * q()).addScaledVector(side, (q() - .5) * 2.4); ax.y = .3 + 3 * q() * q(); pt.copy(W0).addScaledVector(wd, bs + (.05 + .35 * q()) * height).addScaledVector(side, e * width * .47).addScaledVector(ax, T); pt.y = gy + height * (.45 + .45 * q()) * (1 - .3 * e * e) * (.3 + .7 * smooth(0, .34, born)) + ax.y * T - 4.9 * T * T; if (pt.y < gy) continue; ax.y -= 9.8 * T; ax.multiplyScalar(SH); const z = q(); drops.add(pt, size(q(), 1.5), ax, dcol(z), .85 * (1 - pow(age / lf, 3)), 0, z > .9 ? .5 : .85); }
      light.pos.copy(base).setY(gy + S * .6); light.power = 6 * rise * (1 - die);
    }
    for (let i = 0; i < mist.L.length; i++) { const m = MI[i]; if (m) mist.set(i, m[0], m[1], m[2] * 6 + t * (m[2] - .5) * 3, m[3], m[2] * 40); else mist.set(i, tp, 0); }
    mist.done(t); drops.end(); geo.done(); skin.visible = geo.m > 0;
  }
  update(0, 0); return { group, update, light };
}

// =====================================================================================================
// LIGHTNING
// =====================================================================================================
// from -> to bolt. seed, branches (fork count), thickness (m, visual weight), amp (jag, fraction of length), strands.
// Blade mode: attach = Object3D whose local +Z is the blade (rig.sword), bladeLen = length; or wrap:true to coil round from -> to.
export function lightningArc(o = {}) {
  const from = vec(o.from, V(0, 3, 0)), to = vec(o.to, V(0, 0, 0)), seed = o.seed || 1, branches = o.branches ?? 7, wrap = !!(o.wrap || o.attach), th = (o.thickness || .085) / .085 * (wrap ? 1 : 1), amp = (o.amp ?? .085) / .085, group = new THREE.Group();
  const core = new Strips(14000, 'float a=exp(-x*x*4.)*(1.-x*x)*vS.w; o=vec4(mix(vec3(1.5,.9,3.4),vec3(6.,5.6,7.2),vS.y*exp(-x*x*3.))*a,a*.7);', { order: 10, depth: .08, minPx: .72 });
  const halo = new Strips(3000, 'float a=pow(1.-x*x,2.)*exp(-x*x*5.)*smoothstep(0.,.08,tt)*smoothstep(1.,.9,tt); float n=texture2D(nz,vec2(s*.5+vS.x,x*.1)).r; o=vec4(vec3(.30,.17,.80)*a*vS.w*(.6+.8*n),0.);', { order: 9, depth: .05 });
  const puff = new Cards(10, 'float r=length(q); if(r>1.) discard; float a=pow(1.-r,3.); o=vec4(vC.rgb*a*vC.a,0.);', { order: 9 }); group.add(core.group, halo.group, puff.group);
  const light = { pos: from.clone(), color: '#b18cff', power: 0 }, A = V(), VI = rgb(.55, .35, 1.3), WH = rgb(2.6, 2.3, 3.6);
  // midpoint displacement: the same roughness at every scale, like a real discharge
  function crack(a, b, lv, k, q) { let p = [a.clone(), b.clone()]; for (let l = 0; l < lv; l++) { const n = [p[0]]; for (let i = 1; i < p.length; i++) { const L = p[i].distanceTo(p[i - 1]), m = p[i].clone().lerp(p[i - 1], .5 + (q() - .5) * .3); A.set(q() - .5, q() - .5, q() - .5).multiplyScalar(L * k * (l < 2 ? .8 : 1)); m.add(A); n.push(m, p[i]); } p = n; } return p; }
  const cut = (p, g) => g >= 1 ? p : p.slice(0, max(2, Math.ceil(p.length * g)));
  function bolt(a, b, w, q, { grow = 1, a0 = 1, forks = 0, dep = 0, glow = 1, lv, rough = .42 } = {}) {
    const L = a.distanceTo(b); if (L < .015 || grow <= 0) return; const p = crack(a, b, lv ?? (L > 2 ? 7 : L > .8 ? 6 : L > .25 ? 5 : 4), rough * amp, q), c = cut(p, grow), end = dep ? 1 : .35;
    core.add(c, c.map((_, i) => w * (1 - end * pow(i / p.length, 1.3)) * (.65 + .7 * q())), { heat: dep > 1 ? .25 : dep ? .55 : 1, a: a0 });
    if (glow && c.length > 8) { const st = max(2, floor(c.length / 20)), g = c.filter((_, i) => i % st === 0); if (g.length > 2) { halo.add(g, g.map(() => .055 * glow * (dep ? .6 : 1)), { a: a0 * .8, seed: q() }); if (!dep) halo.add(g, g.map(() => .16 * glow), { a: a0 * .20, seed: q() }); } }
    for (let f = 0; f < forks; f++) { const i = floor((.06 + .84 * q()) * (p.length - 2)), s = i / p.length; if (s > grow) { q(); q(); q(); q(); continue; } const d = p[min(p.length - 1, i + 6)].clone().sub(p[i]).normalize().multiplyScalar(.9).add(b.clone().sub(a).divideScalar(L)); d.add(V(q() - .5, q() - .5, q() - .5).multiplyScalar(1.7)).normalize(); const l = L * (dep ? .25 + .35 * q() : .08 + .34 * q() * q()) * (1 - s * .3); bolt(p[i], p[i].clone().addScaledVector(d, l), w * (.35 + .25 * q()), q, { grow: clamp((grow - s) * 4), a0: a0 * (.45 + .4 * q()), forks: dep < 2 ? floor(q() * (dep ? 2.2 : 3.4)) : 0, dep: dep + 1, glow: glow * .5, rough }); }
  }
  function update(k, t = 0) {
    group.visible = k > 0 && k < 1; light.power = 0; if (!group.visible) return; core.begin(t); halo.begin(t); puff.begin(t); const step = floor(t * 15 + 1e-3), q = rng(seed * 7919 + step * 104729 + 17); q(); q(); const die = smooth(.62, 1, k), a = from, b = to, fl = .7 + .5 * q();
    if (o.attach) { o.attach.updateWorldMatrix(true, false); const l = o.bladeLen || .86; a.set(0, 0, .10).applyMatrix4(o.attach.matrixWorld); b.set(0, 0, l).applyMatrix4(o.attach.matrixWorld); }
    const D = b.clone().sub(a), L = D.length() || 1; D.divideScalar(L);
    if (wrap) {
      const amt = smooth(0, .12, k) * (1 - die), X = perp(D), Y = V().crossVectors(D, X), R = o.coil || .085, on = (s, r, an) => a.clone().addScaledVector(D, s * L).addScaledVector(X, cos(an) * r).addScaledVector(Y, sin(an) * r);
      for (let c = 0; c < 6; c++) { let s = q() * .55, an = q() * TAU; const n = 3 + floor(q() * 3); let p = on(s, R * .25, an); for (let i = 0; i < n && s < 1.02; i++) { s += .08 + .16 * q(); an += (q() - .3) * 2.4; const e = on(min(s, 1.04), R * (.12 + .6 * q() * q()), an); bolt(p, e, .0017, q, { a0: amt * (.5 + .6 * q()), forks: q() < .35 ? 1 : 0, dep: c < 3 ? 0 : 1, glow: .35 }); p = e; } } // creeping along the steel
      for (let i = 0; i < branches + 3; i++) { const s = q(), an = q() * TAU, l = (.05 + .34 * q() * q()) * (o.reach || 1) * amt; if (l < .02) continue; const p = on(s, .01, an), e = p.clone().addScaledVector(X, cos(an) * l).addScaledVector(Y, sin(an) * l).addScaledVector(D, l * (q() * 1.4 - .3)); bolt(p, e, .0013, q, { a0: amt * (.35 + .6 * q()), forks: floor(q() * 2.6), dep: 1, glow: .4 }); if (q() < .3) bolt(e, on(clamp(s + .1 + .25 * q()), .01, an + .5), .0011, q, { a0: amt * .5, dep: 1, glow: .3 }); } // leaps into the air and back
      const g = [0, .25, .5, .75, 1.04].map(s => on(s, 0, 0)); halo.add(g, g.map(() => .10), { a: .55 * amt * fl }); puff.add(b, .16, null, VI, .8 * amt * fl); light.pos.copy(a).lerp(b, .6); light.power = .8 * amt * (.75 + .5 * q());
    } else {
      const grow = clamp(k / .13), a0 = (1 - die) * fl * (q() < .12 ? .45 : 1); bolt(a, b, .0042 * th, q, { grow, a0: min(1, a0 * 1.2), forks: branches + 4, glow: 1.2 });
      for (let i = 1; i < (o.strands ?? 2) + 1; i++) { const f = V(q() - .5, q() - .5, q() - .5).multiplyScalar(L * .16); bolt(a.clone().addScaledVector(f, .4), b.clone().addScaledVector(f, 1), .0014 * th, q, { grow, a0: a0 * .5, forks: 3, dep: 1, glow: .5 }); }
      if (grow >= 1 && die < .8) for (let i = 0; i < 7; i++) { const d = V(q() - .5, q() - .5, q() - .5).normalize().addScaledVector(D, -.35); bolt(b, b.clone().addScaledVector(d, min(.8, L * .13) * (.3 + q())), .0013, q, { a0: a0 * .7, dep: 1, forks: 1, glow: .4 }); }
      if (grow >= 1) { puff.add(b, .30, null, VI, 1.1 * a0); puff.add(b, .06, null, WH, a0); }
      light.pos.copy(b).lerp(a, .25); light.power = 6 * (1 - die) * (.7 + .6 * q());
    }
    core.end(); halo.end(); puff.end();
  }
  update(0, 0); return { group, update, light };
}

// =====================================================================================================
// FIRE DRAGON (makara trunk + yali brows and tusks): a body of flame, the head is burning matter that shows through
// =====================================================================================================
// flame ribbon. seed > 99 = long body stream (no taper toward the tip)
const FLAME = `float tp=step(vS.x,99.), sd=fract(vS.x*.0737)*7.; vec2 p=vec2(x*w,s)*uF; vec4 a0=texture2D(nz,p*vec2(.50,.20)+vec2(sd,sd*1.7-uT*.62)); vec4 b0=texture2D(nz,p*vec2(1.35,.46)+(a0.rg-.5)*.30+vec2(sd*2.3,-uT*1.55)); vec4 c0=texture2D(nz,p*vec2(3.4,1.25)+(b0.rg-.5)*.20+vec2(sd,-uT*3.1));
  float d=(1.-x*x)*1.22-((1.-b0.b)*.62+a0.r*.50+c0.a*.26)*(.84+.60*tt*tp)-vS.z-tt*tt*.30*tp; float a=smoothstep(0.,.30,d)*vS.w; float T=vS.y*(.20+.60*d)*(.10+.80*b0.b+.62*c0.b); o=vec4(bb(T)*a,a*(.70+.25*smoothstep(.45,.15,T)));`;
const FPUFF = `float r=length(q); if(r>1.) discard; float c=cos(vS.w),s=sin(vS.w); vec2 p=mat2(c,s,-s,c)*q; vec4 n=texture2D(nz,p*.13+vS.xx*vec2(1.,1.7)+vec2(0.,-uT*.25)); vec4 m=texture2D(nz,p*.34+(n.rg-.5)*.30+vS.xx*3.1+vec2(0.,-uT*.6)); float d=(1.-r*r)*1.15-(n.r*.5+(1.-m.b)*.6)*(.65+.5*r)-vS.y; float a=smoothstep(0.,.45,d)*vC.a; float T=vS.z*(.16+.48*d)*(.2+1.15*m.b); o=vec4(bb(T)*a,a*.6);`;
// burning head: ember-dark hollows, hot ridges, edges eaten by flame. kinds: 2 sculpted head, 3 ivory, 4 horn, 5 eye, 6 inner mouth
function headMats() {
  const u = { nz: { value: NOISE_TEX }, uT: { value: 0 }, uDis: { value: 0 }, uHot: { value: 0 } }, vs = `attribute vec4 aD; uniform sampler2D nz; uniform float uT; varying vec3 vN,vW,vL,vM; varying vec4 vD; void main(){ vD=aD; vL=position; vM=normal; float k=floor(aD.w+.001); vec4 n=textureLod(nz,position.zy*.55+vec2(uT*.55,position.x*.4),1.); float sf=k<2.5?1.:.25; vec3 p=position+normal*((n.r-.5)*.030+pow(n.b,4.)*.03)*sf+vec3(0.,.35,-1.)*pow(n.g,3.)*.07*sf; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const fs = z => `${NX} uniform float uT,uDis,uHot; varying vec3 vN,vW,vL,vM; varying vec4 vD; void main(){ int kind=int(floor(vD.w+.001)); float heat=vD.w-float(kind); vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 view=normalize(cameraPosition-vW); float nv=abs(dot(n,view)); vec3 W=abs(normalize(vM)); W=pow(W,vec3(3.)); W/=W.x+W.y+W.z;
    vec2 fl=vec2(uT*.8,-uT*.15); vec4 n1=texture2D(nz,vL.zy*.55+fl)*W.x+texture2D(nz,vL.zx*.55+fl+.3)*W.y+texture2D(nz,vL.yx*.55+vec2(-uT*.4,.2))*W.z; vec4 n2=texture2D(nz,vL.zy*1.7+fl*1.8+(n1.rg-.5)*.25)*W.x+texture2D(nz,vL.zx*1.7+fl*1.8+(n1.rg-.5)*.25)*W.y+texture2D(nz,vL.yx*1.7+(n1.rg-.5)*.25-vec2(uT*.9,0.))*W.z; vec4 n3=texture2D(nz,vec2(vL.z*2.2,(abs(vL.x)+vL.y)*6.)+fl*3.+(n2.rg-.5)*.35);
    float a=smoothstep(.04,.50,nv*1.05+(n1.r-.56)*1.5+(n3.b-.5)*.55); float T; float L=dot(n,normalize(vec3(.2,.75,.55)))*.5+.5;
    if(kind==2){ T=-.02+.30*smoothstep(.30,.85,heat)+.20*pow(L,2.5)+(n3.b-.45)*.34+(n2.b-.5)*.24+uHot*.4; if(vD.y>.001) T*=mix(.45,1.,smoothstep(.0,.45,abs(fract(vD.y)-.5)*2.)); T=max(T,.03)+.14*pow(1.-nv,3.); }
    else if(kind==3){ T=.22+.30*vD.x+(n1.r-.5)*.4; a=1.; } else if(kind==4){ T=.05+.20*vD.x+.10*L+(n2.b-.5)*.35+(n1.b-.5)*.2; a=smoothstep(.0,.3,nv+(n1.r-.5)*.8+.15*(1.-vD.x)); }
    else if(kind==5){ T=mix(.66,.10,smoothstep(.04,.52,vD.x))+(n2.b-.5)*.35; T*=1.-.62*smoothstep(1.3,.5,length(vec2(vD.y/.12,vD.x/.40))); a=1.; } else { T=.20+(n2.b-.4)*.9+(n3.b-.5)*.5+uHot; a=1.; }
    float dd=clamp(uDis,0.,1.3); a*=smoothstep(0.,.2,n1.r*.6+n2.g*.4+.25-dd*1.0); ${z ? 'if(a<.35) discard; gl_FragColor=vec4(0.);' : 'if(a<.01) discard; gl_FragColor=vec4(bb(T)*a,a*.93);'} }`;
  const mk = z => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs(z), side: THREE.DoubleSide, transparent: true, colorWrite: !z, depthWrite: !!z, ...(z ? {} : { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }) });
  return { u, pre: mk(1), main: mk(0) };
}
function addHead(g, m, parent) { for (const [mat, ro] of [[m.pre, 5.5], [m.main, 6]]) { const x = new THREE.Mesh(g, mat); x.frustumCulled = false; x.renderOrder = ro; parent.add(x); } }

// ----- sculpting: signed distance field -> surface nets -----
function nets(f, lo, hi, h, kind) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (x, y, z) => x + nx * (y + ny * z), pos = [], idx = [];
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) F[at(x, y, z)] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h).d;
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let c = 0, sx = 0, sy = 0, sz = 0; const v = i => F[at(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; const s0 = v(0) < 0; let mixed = false; for (let i = 1; i < 8; i++) if ((v(i) < 0) !== s0) { mixed = true; break; } if (!mixed) continue;
    for (const [a, b] of E) { const p = v(a), q = v(b); if ((p < 0) === (q < 0)) continue; const t = p / (p - q); sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); c++; }
    id[at(x, y, z)] = pos.length / 3; pos.push(lo[0] + (x + sx / c) * h, lo[1] + (y + sy / c) * h, lo[2] + (z + sz / c) * h);
  }
  const quad = (a, b, c, d, fl) => { const A = id[a], B = id[b], C = id[c], D = id[d]; if (min(A, B, C, D) < 0) return; fl ? idx.push(A, B, C, A, C, D) : idx.push(A, C, B, A, D, C); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const p = F[at(x, y, z)] < 0;
    if (p !== (F[at(x + 1, y, z)] < 0)) quad(at(x, y - 1, z - 1), at(x, y, z - 1), at(x, y, z), at(x, y - 1, z), p);
    if (p !== (F[at(x, y + 1, z)] < 0)) quad(at(x - 1, y, z - 1), at(x - 1, y, z), at(x, y, z), at(x, y, z - 1), p);
    if (p !== (F[at(x, y, z + 1)] < 0)) quad(at(x - 1, y - 1, z), at(x, y - 1, z), at(x, y, z), at(x - 1, y, z), p);
  }
  const n = pos.length / 3, nor = [], dat = [], e = .004; for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = f(x + e, y, z).d - f(x - e, y, z).d, b = f(x, y + e, z).d - f(x, y - e, z).d, c = f(x, y, z + e).d - f(x, y, z - e).d, l = hypot(a, b, c) || 1, r = f(x, y, z); nor.push(a / l, b / l, c / l); dat.push(0, r.q, 0, (r.mouth ? 6 : kind) + clamp(r.h, .01, .97)); }
  return { pos, nor, dat, idx };
}
// prims: [ax,ay,az, bx,by,bz, ra,rb, blend, heat] mirrored in x. cuts: same, carved out.
function sdf(prims, cuts, extra) {
  const R = { d: 0, h: 0, q: 0, mouth: false };
  const cap = (p, x, y, z) => { const bx = p[3] - p[0], by = p[4] - p[1], bz = p[5] - p[2], px = x - p[0], py = y - p[1], pz = z - p[2], l = bx * bx + by * by + bz * bz, h = l ? clamp((px * bx + py * by + pz * bz) / l) : 0; return hypot(px - bx * h, py - by * h, pz - bz * h) - (p[6] + (p[7] - p[6]) * h); };
  return (X, y, z) => {
    const x = abs(X); let d = 9, h = .4; for (const p of prims) { const e = cap(p, x, y, z), k = p[8], w = clamp(.5 + .5 * (d - e) / k); d = d + (e - d) * w - k * w * (1 - w); h += (p[9] - h) * w; }
    R.mouth = false; for (const p of cuts) { const e = -cap(p, x, y, z), k = p[8], w = clamp(.5 + .5 * (e - d) / k); d = d + (e - d) * w + k * w * (1 - w); if (w > .5 && p[9]) R.mouth = true; }
    R.d = d; R.h = h; R.q = 0; if (extra) extra(x, y, z, R); return R;
  };
}
let HEAD = null;
function buildHead() {
  if (HEAD) return HEAD; const spiral = (cx, cy, cz, r0, r1, a0, a1, w0, w1, n, heat, tx = 0) => { const o = []; let l; for (let i = 0; i <= n; i++) { const s = i / n, a = lerp(a0, a1, s), r = lerp(r0, r1, s), p = [cx + tx * s, cy + sin(a) * r, cz + cos(a) * r, lerp(w0, w1, s)]; if (l) o.push([l[0], l[1], l[2], p[0], p[1], p[2], l[3], p[3], .012, heat]); l = p; } return o; };
  const up = sdf([
    [0, .13, -.20, 0, .15, .16, .17, .185, .05, .30], [.11, .05, -.02, .12, .05, .20, .12, .115, .08, .34],            // skull, jaw muscle
    [0, .12, .22, 0, .085, .64, .155, .10, .07, .40], [.06, .05, .30, .055, .04, .66, .085, .065, .05, .42],          // snout
    [0, .10, .62, 0, .15, .80, .098, .082, .05, .46], [0, .15, .80, 0, .27, .885, .082, .068, .04, .52], [0, .27, .885, 0, .395, .85, .068, .056, .03, .6], [0, .395, .85, 0, .445, .755, .056, .046, .02, .68], [0, .445, .755, 0, .405, .675, .046, .038, .015, .76], [0, .405, .675, 0, .345, .69, .038, .03, .012, .84], [0, .345, .69, 0, .345, .735, .03, .022, .01, .92], // curling makara trunk
    [.075, .145, .60, .06, .165, .68, .052, .042, .03, .55],                                                             // nostril
    [.055, .235, .43, .165, .30, .33, .036, .05, .025, .62], [.165, .30, .33, .275, .375, .16, .05, .036, .02, .68], [.275, .375, .16, .345, .49, .09, .036, .016, .015, .8], // yali brow
    [0, .27, .34, 0, .205, .56, .036, .024, .03, .6], [.095, .135, .425, .215, .115, .30, .026, .03, .02, .56],        // nose ridge, lower lid
    [.135, .0, .08, .118, -.012, .42, .036, .036, .025, .6], [.118, -.012, .42, .078, -.004, .70, .036, .034, .02, .62], [.078, -.004, .70, .105, .055, .775, .034, .016, .015, .75], // lip with a curled front
    ...spiral(.215, .055, .04, .115, .02, -2.6, 5.2, .030, .020, 16, .72, .045),                                       // cheek scroll
    ...spiral(.17, .235, -.10, .10, .018, -1.2, 5.4, .026, .016, 14, .66, .05),
  ], [[.168, .205, .345, .168, .205, .345, .072, .072, .012, 0], [.088, .175, .70, .07, .165, .655, .03, .02, .01, 0], [0, -.115, .05, 0, -.105, .80, .125, .10, .02, 1]], (x, y, z, R) => { if (!R.mouth && z > .24 && z < .64 && x < .15 && y > .06) R.q = (z - .2) * 15 + abs(x) * 5; const e = hypot(x - .168, y - .205, z - .335); if (e < .15) R.q = 0; if (e < .088) R.h = .04; if (!R.mouth && R.h > .57) R.q = 0; if (z < .2 && y > .22) R.q = max(0, (y - .1) * 16 + z * 8); });
  const jaw = sdf([
    [.135, -.045, .02, .115, -.115, .30, .062, .058, .04, .34], [.115, -.115, .30, .055, -.105, .62, .058, .050, .03, .42], [0, -.135, .20, 0, -.125, .60, .085, .062, .05, .40],
    [0, -.115, .62, 0, -.135, .70, .058, .046, .03, .5], [0, -.135, .70, 0, -.205, .76, .046, .026, .02, .66], [0, -.205, .76, 0, -.255, .715, .026, .012, .012, .8],
    [.128, -.05, .10, .110, -.062, .40, .024, .026, .015, .64], [.110, -.062, .40, .055, -.058, .655, .026, .026, .015, .66], ...spiral(.165, -.12, .16, .062, .012, 1.2, 7, .02, .013, 12, .7, .03),
  ], [[0, -.030, .10, 0, -.035, .56, .078, .050, .02, 1]], (x, y, z, R) => { if (!R.mouth && y < -.09 && z > .1 && z < .6 && x < .12) R.q = z * 14 + x * 5; });
  const G = new Geo(16000), J = new Geo(6000), tooth = s => pow(1 - s, .7), v = (x, y, z) => V(x, y, z).normalize();
  const T = (g, p, d, b, o) => { for (const s of [1, -1]) { const D = v(d[0] * s, d[1], d[2]), n = V(b[0] * s, b[1], b[2]); n.addScaledVector(D, -n.dot(D)).normalize(); g.tongue(V(p[0] * s, p[1], p[2]), D, n, { prof: tooth, th: .9, kind: 3, rows: 8, cols: 8, ...o }); } };
  T(G, [.082, .0, .665], [.12, -1, .1], [0, 0, -1], { len: .19, w: .032, curl: .9 }); T(G, [.045, .005, .725], [.05, -1, .2], [0, 0, -1], { len: .09, w: .02, curl: .5 });
  for (let i = 0; i < 7; i++) T(G, [.092 + .004 * i, -.012, .60 - i * .062], [.05, -1, 0], [0, 0, -1], { len: .055 + .02 * (i % 2), w: .019, curl: .4, rows: 5 });
  T(J, [.062, -.075, .63], [.18, 1, .12], [0, 0, -1], { len: .15, w: .026, curl: .7 }); for (let i = 0; i < 6; i++) T(J, [.075 + .007 * i, -.055, .56 - i * .065], [.05, 1, 0], [0, 0, -1], { len: .05 + .018 * (i % 2), w: .017, curl: .4, rows: 5 });
  T(J, [.125, -.075, .36], [.75, .15, .45], [-.1, 1, .1], { len: .40, w: .036, curl: 1.7, rows: 14, cols: 10 }); // yali tusks
  const ridge = s => (1 - .93 * s) * (1 + .10 * (.5 + .5 * sin(s * 80))); // ringed horns: back, out, then up
  T(G, [.125, .30, .03], [.42, .62, -.70], [.25, .8, .75], { len: 1.22, w: .078, curl: 1.7, a0: -.15, rows: 60, cols: 12, th: 1, prof: ridge, kind: 4 });
  for (const s of [1, -1]) { // bulging eye; a = angle from the gaze
    const c = V(.163 * s, .205, .338), g = v(.62 * s, .10, .78), A = V(0, 1, 0).addScaledVector(g, -g.y).normalize(), B = V().crossVectors(A, g).negate(); G.grid(12, 17, true, (i, j, o) => { const a = i / 11 * PI, b = j / 16 * TAU, r = .066, S = sin(a) * r + .0002, C = cos(b), Q = sin(b); o.x = c.x + g.x * cos(a) * r + (A.x * C + B.x * Q) * S; o.y = c.y + g.y * cos(a) * r + (A.y * C + B.y * Q) * S; o.z = c.z + g.z * cos(a) * r + (A.z * C + B.z * Q) * S; o.a = a / 1.75; o.b = Q * sin(a); o.c = 0; o.d = 5.5; }); }
  const pack = (n, g) => { const c = n.pos.length / 3, P = new Float32Array(n.pos.length + g.n * 3), N = P.slice(), D = new Float32Array((c + g.n) * 4), I = new Uint32Array(n.idx.length + g.m); P.set(n.pos); P.set(g.P.subarray(0, g.n * 3), c * 3); N.set(n.nor); N.set(g.N.subarray(0, g.n * 3), c * 3); D.set(n.dat); D.set(g.D.subarray(0, g.n * 4), c * 4); I.set(n.idx); for (let i = 0; i < g.m; i++) I[n.idx.length + i] = g.I[i] + c; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('aD', new THREE.BufferAttribute(D, 4)); b.setIndex(new THREE.BufferAttribute(I, 1)); return b; };
  return HEAD = { up: pack(nets(up, [-.42, -.12, -.42], [.42, .56, 1.0], .0125, 2), G), jaw: pack(nets(jaw, [-.28, -.30, -.10], [.28, .06, .84], .0125, 2), J) };
}

// path = [Vector3...] the head flies along; scale 1 = head about 1.2 m long, body about 0.5 m thick. length = body length (m).
// The body pours out of path[0]; the mouth opens from k .5; bursts from k .86.
export function fireDragon(o = {}) {
  const path = (o.path || [V(-6, .5, 0), V(-3, 2.5, 1), V(0, 1.5, -1), V(3, 2, 0)]).map(p => vec(p)), sc = o.scale || 1, seed = o.seed || 1, group = new THREE.Group();
  const fl = new Strips(16000, FLAME, { u: { uF: 1 / sc }, order: 7, depth: .5 }), fp = new Cards(330, FPUFF, { order: 5 }), em = new Cards(900, STREAK, { order: 9, minPx: .8, depth: .4 }), sm = new Puffs(130, [rgb(.006, .005, .006), rgb(.020, .015, .015), rgb(.12, .045, .03)], 0, 0, .34); group.add(fl.group, fp.group, em.group, sm.group);
  const MH = headMats(), hd = buildHead(), head = new THREE.Group(), upper = new THREE.Group(), jaw = new THREE.Group(); head.matrixAutoUpdate = false; group.add(head); head.add(upper, jaw); addHead(hd.up, MH, upper); addHead(hd.jaw, MH, jaw);
  // arc-length table with rotation-minimising frames pulled gently upright
  const cv = new THREE.CatmullRomCurve3(path, false, 'centripetal'); cv.arcLengthDivisions = 600; const TL = cv.getLength(), NP = 400, tab = []; let Up = null;
  for (let i = 0; i <= NP; i++) { const p = cv.getPointAt(i / NP), T = cv.getTangentAt(i / NP), y = V(0, 1, 0).addScaledVector(T, -T.y); if (!Up) Up = perp(T); Up.addScaledVector(T, -Up.dot(T)).normalize(); Up.addScaledVector(y, .10 * y.length()).normalize(); tab.push({ p, T, U: Up.clone() }); }
  const at = (s, k) => { const q = clamp(s / TL) * NP, i = min(NP - 1, floor(q)); return V().copy(tab[i][k]).lerp(tab[i + 1][k], q - i); };
  const LEN = min(o.length || 6.2 * sc, TL * .95), coil = (o.coil ?? .42) * sc, R0 = .262 * sc, light = { pos: V(), color: '#ff7a1e', power: 0 }, NB = 150, WHITE = rgb(1, 1, 1); let mat = null, SC = 1;
  // a tongue of flame: curved centre line from p along d, bending toward n
  function tongue(p, d, n, { len = 1, w = .1, curl = 0, sway = 0, ph = 0, dis = 0, heat = .5, rings = 11 }) {
    const st = len / (rings - 1), pts = [], wd = []; let x = p.x, y = p.y, z = p.z; for (let i = 0; i < rings; i++) { const s = i / (rings - 1), g = curl * s * s + sway * sin(s * 3.6 + ph) * (.35 + s), c = cos(g), q = sin(g); if (i) { x += (d.x * c + n.x * q) * st; y += (d.y * c + n.y * q) * st; z += (d.z * c + n.z * q) * st; } const v = V(x, y, z); if (mat) v.applyMatrix4(mat); pts.push(v); wd.push(w * SC * (.55 + 1.7 * s) * pow(1 - s * .97, .55)); }
    fl.add(pts, wd, { seed: abs(ph * 7.31 + len * 31 + p.x * 13) % 97, heat, dis, a: 1 });
  }
  const seedOf = i => i * 5.77 % 96;
  function update(k, t = 0) {
    group.visible = k > 0 && k < 1; light.power = 0; if (!group.visible) return; MH.u.uT.value = t; fl.begin(t); fp.begin(t); em.begin(t); mat = null; SC = 1;
    const fly = clamp(k / .86), sH = TL * (fly * .82 + .18 * fly * fly), b = clamp((k - .86) / .14), be = 1 - pow(1 - b, 2), open = o.mouth ?? clamp(.22 + .10 * sin(t * 9) + .85 * smooth(.45, .72, k)), grow = smooth(0, .10, k), len = min(LEN, sH);
    // spine, head first
    const sp = []; for (let i = 0; i < NB; i++) { const d = len * i / (NB - 1), s = sH - d, p = at(s, 'p'), T = at(s, 'T').normalize(), U = at(s, 'U').normalize(), S = V().crossVectors(U, T), a = smooth(.5 * sc, 2.6 * sc, d) * coil * smooth(0, 1.2 * sc, s), ph = d / sc * 1.75 - t * 4.2; p.addScaledVector(U, sin(ph) * a).addScaledVector(S, cos(ph) * a * .8); sp.push({ p, U, d, s }); }
    for (let i = 0; i < NB; i++) { const c = sp[i], T = sp[max(0, i - 1)].p.clone().sub(sp[min(NB - 1, i + 1)].p); if (T.lengthSq() < 1e-8) T.copy(at(c.s, 'T')); c.T = T.normalize(); c.U.addScaledVector(c.T, -c.U.dot(c.T)).normalize(); c.S = V().crossVectors(c.U, c.T); const q = c.d / LEN; c.r = R0 * (.80 + .25 * smooth(0, .22, q)) * pow(max(0, 1 - q), .5) * smooth(-.05, 1.0 * sc, c.s) * (1 + .5 * be) * grow + .002; c.dis = .42 * smooth(.45, 1, q) + 1.1 * be + .5 * (1 - smooth(0, .9 * sc, c.s)); }
    // streams of flame twisting round the spine
    for (let j = 0; j < 8; j++) { const pts = [], wd = [], ds = [], q = rng(seed * 7 + j + 3); q(); const f = j ? .50 + .45 * q() : 0, tw = (j % 2 ? 1 : -1) * (.5 + .8 * q()), a0 = j / 7 * TAU; for (let i = 2; i < NB; i += 2) { const c = sp[i], a = a0 + c.d / sc * tw - t * 1.4 * tw, r = c.r * f * (1 + .25 * sin(c.d / sc * 5 + j * 2 - t * 9)); pts.push(c.p.clone().addScaledVector(c.U, cos(a) * r).addScaledVector(c.S, sin(a) * r)); wd.push(c.r * (j ? .62 + .35 * q() * sin(i * .3 + j) : .95) + .001); ds.push(c.dis + (j ? .10 : -.04)); } fl.add(pts, wd, { seed: 100 + j * 9.7, heat: j ? .84 : .95, dis: ds, s0: j * 3.1 }); }
    for (let i = 0; i < 100; i++) { const q = rng(seed * 19 + i + 60); q(); const d = i / 100 * len, c = sp[min(NB - 1, floor(d / len * (NB - 1)))], a = q() * TAU; pt.copy(c.p).addScaledVector(c.U, cos(a) * c.r * .5).addScaledVector(c.S, sin(a) * c.r * .5); fp.add(pt, c.r * (1.1 + .7 * q()), null, WHITE, .75, seedOf(i), c.dis, .85, q() * 6 + t * (q() - .5) * 4); }
    // licking tongues torn from the body, streaming back
    const fan = (d, ang, L, w, back, heat, curl, ph) => { if (d > len * .995) return; const x = d / len * (NB - 1), i = min(NB - 2, floor(x)), c = sp[i], f = x - i, O = c.U.clone().multiplyScalar(cos(ang)).addScaledVector(c.S, sin(ang)), p = c.p.clone().lerp(sp[i + 1].p, f).addScaledVector(O, c.r * .55), em2 = smooth(0, .8 * sc, c.s) * grow; if (em2 < .03) return; p.addScaledVector(O, be * (.5 + heat) * sc); if (be) w *= 1 + .5 * be; const D = O.clone().multiplyScalar(1 - back).addScaledVector(c.T, -back).normalize(), n = O.multiplyScalar(back).addScaledVector(c.T, 1 - back).normalize(); D.y += .25; D.normalize(); tongue(p, D, n, { len: L * em2 * (1 + .6 * be), w: w * em2, curl, sway: .55, ph: ph - t * 11, heat, dis: be * .9 }); };
    for (let i = 0; i < 46; i++) { const q = rng(seed * 17 + i + 400); q(); const d = (.10 + q() * .95) * LEN; fan(d, (q() - .5) * .8, (.35 + .75 * q() * q()) * sc, (.07 + .06 * q()) * sc, .66, .62 + .3 * q(), (q() - .3) * 1.6, i * 1.3); }
    for (let i = 0; i < 80; i++) { const q = rng(seed * 29 + i + 40); q(); const d = q() * LEN, s = i % 2 ? 1 : -1, tl = smooth(.6, 1, d / LEN); fan(d, s * (.4 + 1.8 * q()), (.22 + .6 * q() * q() + .45 * tl) * sc, (.05 + .06 * q()) * sc, .82, .5 + .4 * q(), (q() - .4) * 1.8, q() * 9); }
    // head
    const h0 = sp[0], T = at(sH, 'T').normalize().lerp(sp[0].T, .3).normalize(), Y = h0.U.clone().addScaledVector(T, -h0.U.dot(T)).normalize(), X = V().crossVectors(Y, T), hs = sc * grow * (1 + .45 * be); head.matrix.makeBasis(X, Y, T); const wob = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.10 * sin(t * 7), .05 * sin(t * 5.3), .07 * sin(t * 4.1))); head.matrix.multiply(wob).scale(V(hs, hs, hs)).setPosition(h0.p); head.matrixWorldNeedsUpdate = true;
    upper.position.set(0, -.02, .02); upper.rotation.x = -.42 * open; jaw.position.set(0, -.02, .02); jaw.rotation.x = .62 * open; MH.u.uDis.value = be * 1.25; MH.u.uHot.value = .05 * open + .2 * be;
    upper.updateMatrix(); jaw.updateMatrix(); const mU = head.matrix.clone().multiply(upper.matrix), mJ = head.matrix.clone().multiply(jaw.matrix);
    const loc = (p, d, n, op) => { const D = V(...d).normalize(), N = V(...n); N.addScaledVector(D, -N.dot(D)).normalize(); if (be) { op.len *= 1 + .7 * be; op.dis = be * .9; } tongue(V(...p), D, N, op); };
    mat = mU; SC = hs;
    for (let L = 0; L < 3; L++) for (let i = 0, c = [13, 13, 11][L]; i < c; i++) { const q = rng(seed * 91 + L * 100 + i); q(); const a = (i + .5 * (L % 2) + (q() - .5) * 1.1) / c * TAU, s = sin(a), C = cos(a), low = C < -.5 ? .62 : 1, bk = [.75, 1.2, 1.9][L] + .5 * q(); // mane of fire blown back
      loc([s * .17, .08 + C * .17, [-.06, -.15, -.23][L]], [s, C * .95 + .15, -bk], [s * bk, C * bk, 1], { len: ([.42, .75, 1.05][L] + .45 * q() * q()) * low, w: .085 + .05 * q(), curl: (q() - .45) * 1.8, sway: .42, ph: q() * 9 - t * 10, heat: [.95, .82, .62][L] + .12 * q() }); }
    for (const s of [1, -1]) { for (let i = 0; i < 3; i++) loc([.235 * s, .20 - i * .08, -.06], [s * (.95 - i * .1), .75 - i * .42, -.75], [0, .5, .8], { len: .42 - i * .05, w: .07, curl: .9 - i * .5, sway: .3, ph: i - t * 8, heat: .8 });
      for (let i = 0; i < 3; i++) loc([.16 * s + .05 * i * s, .305 + i * .03, .33 - i * .09], [s * .25, .75, -.8], [s * .2, .5, .8], { len: .24 + .05 * i, w: .034, curl: .5, sway: .35, ph: i * 2 - t * 12, heat: 1.0 }); } // burning brows
    for (let i = 0; i < 5; i++) { const e = i - 2; loc([e * .045, .31 - abs(e) * .012, .10], [e * .17, 1, -.55], [0, .2, 1], { len: .46 - abs(e) * .075, w: .06, curl: e % 2 ? .5 : -.6, sway: .35, ph: i - t * 9, heat: .9 }); }
    mat = mJ; loc([0, -.075, .16], [0, .12, 1], [0, 1, 0], { len: .62, w: .06, curl: -.9, sway: .55, ph: -t * 9, heat: .8 });
    for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, e = (i + 1) >> 1; loc([.03 * e * s, -.18, .62 - e * .10], [.18 * s, -.8, -.75], [0, -.4, 1], { len: .40 - e * .04, w: .045, curl: i % 3 ? .8 : -.6, sway: .45, ph: i * 1.7 - t * 9, heat: .7 }); } mat = null; SC = 1;
    // fire boiling out of the throat, then the final burst
    const dir = T.clone(), mouth = V(0, -.03, .45).applyMatrix4(head.matrix); if (open > .5) for (let i = 0; i < 10; i++) { const q = rng(seed * 61 + i); q(); const f = (q() + t * 2.2) % 1, d = dir.clone().addScaledVector(X, (q() - .5) * .8).addScaledVector(Y, (q() - .5) * .7).normalize(); tongue(mouth.clone().addScaledVector(dir, (f * .5 - .25) * hs), d, perp(d), { len: (.35 + .5 * q()) * hs * (open - .4) * sin(PI * f) + .01, w: .075 * hs * (open - .4) * sin(PI * f) + .001, curl: (q() - .5) * 2, sway: .4, ph: q() * 9, heat: 1.15, dis: be * .9 }); }
    if (b > 0) { for (let i = 0; i < 80; i++) { const q = rng(seed * 211 + i + 6); q(); const u = q() * 2 - 1, a = q() * TAU, w = sqrt(1 - u * u), d = V(w * cos(a), u, w * sin(a)).addScaledVector(dir, .45).normalize(), n = perp(d).applyAxisAngle(d, q() * TAU), rr = hs * (.2 + (1.4 + 1.6 * q()) * be), lay = i % 3; tongue(h0.p.clone().addScaledVector(dir, .3 * hs).addScaledVector(d, rr * [1, .75, .45][lay]), d, n, { len: hs * (.5 + 1.1 * q()) * sin(PI * pow(b, .55) * .97) + .01, w: hs * .22 * (1 - be * .3), curl: (q() - .5) * 2, sway: .4, ph: q() * 9, heat: [.6, .85, 1.05][lay], dis: smooth(.45, 1, b) * .9, rings: 13 }); }
      for (let i = 0; i < 60; i++) { const q = rng(seed * 223 + i + 6); q(); const d = V(q() - .5, q() - .5, q() - .5).normalize().addScaledVector(dir, .4); fp.add(h0.p.clone().addScaledVector(d, hs * (.3 + 2.1 * q()) * be), hs * (.25 + .45 * q()) * (.4 + be), null, WHITE, .8, seedOf(i), smooth(.3, 1, b) * .8, .95 * (1 - b * .5), q() * 6 + b); } }
    // embers streaming off, and dark smoke folding round the flame
    for (let i = 0; i < 620; i++) { const q = rng(seed * 401 + i + 12); q(); q(); const f = (q() + t * (.5 + .7 * q())) % 1, d = q() * len, c = sp[min(NB - 1, floor(d / len * (NB - 1)))], an = q() * TAU, rr = c.r * .7 + (.05 + .9 * f * q()) * sc * (1 + be), cu = sin(t * (3 + 4 * q()) + i) * .06 * sc; pt.copy(c.p).addScaledVector(c.U, cos(an) * rr + cu).addScaledVector(c.S, sin(an) * rr - cu).addScaledVector(c.T, -f * 1.3 * sc); pt.y += f * f * .7 * sc; const v = c.T.clone().multiplyScalar(-(1 + 2 * q()) * .022); v.y += .02; const h = (1 - f) * (.5 + .8 * q()); em.add(pt, (.0016 + .0042 * q() * q() * q()) * (.5 + .5 * sc), v, ecol.setRGB(.5 + 5 * h, .06 + 2.0 * h * h, .01 + .55 * h * h * h), sin(PI * min(1, f * 1.15)) * (1 - b) * smooth(0, .5 * sc, c.s), 0, .5); }
    for (let i = 0; i < 130; i++) { const q = rng(seed * 503 + i); q(); const f = (q() + t * .7) % 1, d = (.05 + .95 * q()) * len, c = sp[min(NB - 1, floor(d / len * (NB - 1)))], a = q() * TAU; pt.copy(c.p).addScaledVector(c.U, cos(a) * (c.r + .22 * f * sc)).addScaledVector(c.S, sin(a) * (c.r + .22 * f * sc)).addScaledVector(c.T, -f * .7 * sc); pt.y += (.1 + .5 * f) * sc; sm.set(i, pt, sc * (.10 + .26 * f) * grow * smooth(0, .8 * sc, c.s), q() * 6 + f, clamp(abs(f - .35) * 1.35 + be * .4), q() * 50); } sm.done(t);
    fl.end(); fp.end(); em.end();
    light.pos.copy(h0.p).addScaledVector(dir, .5 * sc); light.power = 7 * grow * (1 + 1.6 * sin(PI * b)) * (1 - pow(b, 3));
  }
  const pt = V(), ecol = rgb(1, 1, 1);
  update(0, 0); return { group, update, light };
}
