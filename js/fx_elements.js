// Element effects: waterSlash, lightningArc, fireDragon.
// Everything is real geometry rebuilt from pure functions of (k, t): opaque / alpha-tested, flat painted bands, ink hulls.
// Each call returns { group, update(k, t), light } ; add group to the SCENE (it is in world space).
// light = { pos:Vector3, color:'#hex', power } is refreshed by update() so the scene can drive its flash light.
import { THREE, V, clamp, lerp, smooth, rng, U as SU } from './core.js';
const TAU = Math.PI * 2, { sin, cos, abs, max, min, floor, pow, PI, hypot } = Math;
const hex = (h, k = 1) => { const c = new THREE.Color(h).multiplyScalar(k); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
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

// ---------- shared GLSL ----------
const NOISE = `
  float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fb(vec3 p){ return vn(p)*.6+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.12; }
  float ln(float q,float w){ float f=fract(q), d=min(f,1.-f), a=max(fwidth(q),1e-4); return (1.-smoothstep(w*a,(w+.8)*a,d))*step(a,.45); }`;
const VARY = 'varying vec3 vN,vW; varying vec4 vD; uniform float uT,uDis,uSeed;';
function pair(gone, paint, ink, px) { // painted surface + ink hull that share one dissolve test
  const uniforms = { uT: { value: 0 }, uDis: { value: 0 }, uSeed: { value: 0 }, uHot: { value: 0 }, px: { value: px }, res: SU.res, ink: SU.ink };
  const main = new THREE.ShaderMaterial({ uniforms, side: THREE.DoubleSide, vertexShader: `attribute vec4 aD; ${VARY} void main(){ vD=aD; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${VARY} uniform float uHot; ${NOISE} ${gone} void main(){ int kind=int(floor(vD.w+.001)); float heat=vD.w-float(kind); float cut=gone(kind,heat); if(cut<0.) discard; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float L=dot(n,normalize(vec3(.35,.85,.4))); vec3 view=normalize(cameraPosition-vW); vec3 c=vec3(0.); ${paint} gl_FragColor=vec4(c,1.); }` });
  const hull = new THREE.ShaderMaterial({ uniforms, side: THREE.BackSide, vertexShader: `attribute vec4 aD; uniform float px,ink; uniform vec2 res; ${VARY} void main(){ vD=aD; vN=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vec3 n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*mv; float k=clamp(projectionMatrix[1][1]/max(.05,-mv.z)/.7,.3,1.7); gl_Position.xy+=normalize(n.xy+1e-5)*min(1.,length(n.xy)*1.6)*px*ink*k*2./1920.*vec2(res.y/res.x,1.)*gl_Position.w; }`,
    fragmentShader: `${VARY} ${NOISE} ${gone} void main(){ int kind=int(floor(vD.w+.001)); if(gone(kind,vD.w-float(kind))<0.) discard; gl_FragColor=vec4(${ink},1.); }` });
  return { uniforms, main, hull };
}
function addPair(g, m, parent) { for (const mat of [m.main, m.hull]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; parent.add(o); } }

// =====================================================================================================
// WATER
// =====================================================================================================
// kinds: 0 slash ribbon, 1 slash ribbon back, 2 foam / drops, 3 spray claws, 4 breaking wave face, 5 breaking wave back
const waterMat = () => pair(`float gone(int k,float h){ float d=vD.z+uDis; if(d<=0.) return 1.; if(k==2||k==3) return 1.; float w=k<2? vn(vec3(vD.x*2.2-uT*3.,vD.y*13.,uSeed))*.7+vn(vec3(vD.x*7.,vD.y*30.,uSeed+4.))*.3 : vn(vec3(vD.x*5.,vD.y*3.-uT*2.,uSeed))*.6+vn(vec3(vD.x*13.,vD.y*8.-uT*4.,uSeed+4.))*.4; return smoothstep(.2,.8,w)-(d*1.1-.08); }`, `
    vec3 deep=${hex('#0b1f7a')}, mid=${hex('#1450cf', 1.05)}, lit=${hex('#2f9df5', 1.1)}, pale=${hex('#8fdcff', 1.05)}, white=${hex('#eefbff', 1.04)}, inkc=${hex('#061048')};
    if(kind==2){ c = L>.38? white : (L>-.25? ${hex('#8fd2ff')} : ${hex('#3f8be8')}); }
    else if(kind==3){ float e=abs(vD.y); float q=vD.x+e*.18; c = q>.62? white : (q>.34? pale : lit); if(L<-.05) c*=vec3(.55,.75,.95); }
    else { bool wall=kind>3, back=(kind==1||kind==5); float u=vD.x, v=vD.y; float q, foam;
      float wp=fb(vec3(u*1.3-uT*1.2,v*3.,uSeed+1.));
      if(wall){ q=u*6.2+.8*sin(u*1.9+uSeed)+(wp-.5)*2.2+v*1.3*sin(u*1.5+1.)+.35*sin(v*9.+u*3.-uT*5.); }
      else q=v*8.5+(wp-.5)*3.2+u*.55-uT*1.5;
      float id=floor(q), r=h3(vec3(mod(id,97.),3.,7.+uSeed)); int pal=int(mod(id,4.));
      c = pal==0?deep: pal==1?(wall?mid:lit): pal==2?(wall&&r>.45?lit:mid): (r>.45?pale:lit);
      if(back) c = pal==0?deep: pal==1?mid*.8: pal==2?mid: (r>.5?lit*.85:deep);
      float f=fract(q); if(f>.72&&r>.35) c=mix(c,pal==0?mid:pale,.85);            // second brush stroke inside a band
      if(L<-.15) c*=wall?vec3(.42,.52,.78):vec3(.62,.74,.92);
      c=mix(c,inkc,ln(q,1.2));
      float edge=(wall?.70:.66)+.05*sin(u*9.+wp*8.)+.13*(vn(vec3(u*6.,v*5.-uT*2.,uSeed+9.))-.5);
      foam=v-edge; float fr=max(fwidth(foam),1e-4);
      if(foam>0.){ float g=vn(vec3(u*16.,v*22.,uSeed+2.)); c=white; if(L<.1) c=${hex('#b9e6ff')}; if(g<.44) c=pale; if(g<.31) c=lit; if(g<.31&&g>.285) c=mid; if(L<-.3) c*=vec3(.6,.78,1.); }
      if(abs(foam)<fr*1.4) c=inkc;
      float g2=vn(vec3(u*11.+3.,v*16.-uT*2.,uSeed+5.)); if(foam<0.&&foam>-.16&&g2>.70) c=white;                // loose foam cells under the crest
      if(cut<.07&&vD.z+uDis>.09) c=white;
    }`, hex('#040c3c'), 4.5);

// section of a breaking wave: centre line that climbs, throws forward and curls in. returns arrays of (f, h) for the front then the back side.
const NS = 22;
function section(curl, lean = 0) {
  const a0 = 2.25 - lean, turn = 5.5 * curl, L = 1.55, f = [], h = [], dir = []; let x = 0, y = 0;
  for (let i = 0; i <= NS * 2; i++) { const v = i / (NS * 2), a = a0 - turn * pow(v, 1.55); f.push(x); h.push(y); dir.push(a); x += cos(a) * L / (NS * 2); y += sin(a) * L / (NS * 2); }
  const at = (A, v) => { const q = clamp(v) * NS * 2, i = min(NS * 2 - 1, floor(q)); return lerp(A[i], A[i + 1], q - i); };
  return (v, len) => { const w = v * len; return [at(f, w), at(h, w), at(dir, w)]; };
}
const finger = x => { const s = abs(sin(PI * x)); return 1 - pow(s, .55); };

// from, to = start and end of the sword path; the arc has angle `sweep` (radians, or degrees if > 7) about `normal`.
// centre is solved from from/to/sweep unless `center` is given; `radius` overrides the size about that centre.
// wave:true adds a breaking wave that runs `travel` metres along `dir` on the deck (`ground`), `width` across, `height` tall.
export function waterSlash(o = {}) {
  const from = vec(o.from, V(-.9, 1.9, .3)), to = vec(o.to, V(.9, .5, .3)), N = vec(o.normal, V(0, 0, 1)).normalize(); let sweep = o.sweep ?? 3.6; if (abs(sweep) > 7) sweep *= PI / 180;
  const seed = o.seed || 1, group = new THREE.Group(), geo = new Geo(170000), M = waterMat(); M.uniforms.uSeed.value = seed * 3.7 % 50; addPair(geo.g, M, group);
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

  // generic curled sheet. sp(u) must fill P,H,F and return { S, curl, dis, su } ; W = d/du. flip when W x H != F.
  function sheet(nu, sp, kind, fpm, rs) {
    const nv = NS * 2 + 1, rows = [];
    for (let i = 0; i < nu; i++) { const u = i / (nu - 1), r = sp(u); rows.push({ ...r, u, P: P.clone(), H: H.clone(), F: F.clone(), sec: section(r.curl, r.lean || 0) }); }
    const c = nu >> 1, w = rows[c + 1].P.clone().sub(rows[c].P); if (V().crossVectors(w, rows[c].H).dot(rows[c].F) < 0) rows.reverse();
    let li = -1, r, len;
    geo.grid(nu, nv, true, (i, j, q) => {
      if (i !== li) { r = rows[i]; li = i; len = .80 + .2 * finger(r.su * fpm + rs) - .10 * (.5 + .5 * sin(r.su * fpm * .77 + 2 + rs)); }
      const front = j <= NS, v = front ? j / NS : (NS * 2 - j) / NS, [f, h, a] = r.sec(v, len), tb = front ? -.02 * (1 - v) : (kind === 4 ? .34 * pow(1 - v, 2.2) + .10 * (1 - v) : .16 * pow(1 - v, 1.4) * smooth(0, .12, v) + .05 * (1 - v)) ;
      const bf = f - sin(a) * tb, bh = h + cos(a) * tb * (kind === 4 ? .5 : 1); q.x = r.P.x + (r.F.x * bf + r.H.x * bh) * r.S; q.y = r.P.y + (r.F.y * bf + r.H.y * bh) * r.S; q.z = r.P.z + (r.F.z * bf + r.H.z * bh) * r.S;
      q.a = r.su; q.b = v; q.c = r.dis; q.d = kind + (front ? 0 : 1) + .3;
    });
    return rows;
  }
  const tipOf = (r, len, v = 1) => { const [f, h, a] = r.sec(v, len); tp.copy(r.P).addScaledVector(r.F, f * r.S).addScaledVector(r.H, h * r.S); td.copy(r.F).multiplyScalar(cos(a)).addScaledVector(r.H, sin(a)); tn.copy(r.F).multiplyScalar(sin(a)).addScaledVector(r.H, -cos(a)); };
  // foam claws, foam balls along a crest and drops thrown from it
  function crest(rows, n, sc, rs, die) {
    for (let i = 0; i < n; i++) {
      const q = rng(seed * 131 + rs * 977 + i * 7 + 5); q(); const u = (i + .2 + .6 * q()) / n, r = rows[min(rows.length - 1, floor(u * rows.length))], big = .5 + .8 * q(), S = r.S * sc; if (S < .03 || q() < die * 1.1) continue;
      const len = .86 + .1 * q(); tipOf(r, len, .84 + .14 * q()); const life = 1 - die;
      const side = V().crossVectors(td, tn).multiplyScalar((q() - .5) * .9); const d = td.clone().add(side).normalize(), n2 = tn.clone().addScaledVector(d, -tn.dot(d)).normalize(), L = S * .42 * big * life;
      geo.tongue(tp, d, n2, { len: L, w: L * .135, th: .7, curl: 2.4 + q(), rows: 12, cols: 12, kind: 3, heat: .5 });
      if (q() < .55) geo.tongue(tp, d.clone().addScaledVector(n2, -.7).normalize(), n2.clone().addScaledVector(d, .7).normalize(), { len: L * .6, w: L * .10, th: .7, curl: 2.2, rows: 10, cols: 11, kind: 3, heat: .5 });
      if (q() < .7) { tp.addScaledVector(td, -S * .1 * q()).addScaledVector(tn, -S * .05); geo.blob(tp, S * (.022 + .05 * q()) * life, td, 1, { nu: 9, nv: 14 }); }
    }
  }
  function update(k, t = 0) {
    geo.reset(); group.visible = k > 0 && k < 1; light.power = 0; if (!group.visible) return; M.uniforms.uT.value = t;
    const kr = o.wave ? k / .5 : k; light.pos.copy(C);
    if (kr < 1) { // ----- slash ribbon
      const hd = 1 - pow(1 - clamp(kr / .42), 2.2), tl = smooth(.3, 1.05, kr) * .7, sp = hd - tl, sw = .62 + .5 * smooth(.05, .5, kr), end = smooth(.48, .99, kr), curlK = .42 + .5 * smooth(.1, .6, kr);
      const rows = sheet(200, u => { // u 0 = tail, 1 = head
        const p = tl + sp * u, a = p * sweep; frame(a); const cap = min(1, (1 - u) / .10), S = S0 * sw * (.14 + 1.12 * pow(u, 1.15)) * (.03 + .97 * smooth(0, .13, u)) * Math.sqrt(max(.0004, 1 - pow(1 - cap, 2))) * (.93 + .07 * sin(p * 17 - t * 9));
        P.copy(C).addScaledVector(rad, R * (1 + .10 * end) - (flat ? .1 : .55) * S).addScaledVector(N, lift * p); return { S, curl: curlK * (.7 + .3 * u), dis: end * (1.25 - .35 * u), su: p * abs(sweep) * R };
      }, 0, 3.4 / Math.sqrt(R), 0);
      for (let c = 0; c < 3; c++) { const rr = [.70, 1.16, .92][c], off = [-.10, .16, .30][c] * R, lag = [.10, .05, .17][c], h2 = max(0, hd - lag), l2 = min(h2, tl * 1.1 + .04 * c); if (h2 - l2 > .04) sheet(170, u => { // slim companion streams
        const p = l2 + (h2 - l2) * u; frame(p * sweep); const S = S0 * sw * [.24, .19, .15][c] * pow(sin(PI * clamp(.03 + u * .97)), .6) * (.8 + .3 * sin(p * 13 + c * 2 - t * 8)) + .002; P.copy(C).addScaledVector(rad, R * (rr + .05 * sin(p * 9 + c * 2 - t * 5))).addScaledVector(N, lift * p + off * (.4 + .8 * u) + R * .05 * cos(p * 11 + c)); return { S, curl: .75, dis: end * 1.15, su: p * abs(sweep) * R * 1.3 + c * 7 }; }, 0, 5, c); }
      crest(rows, 60, 1, 0, end);
      const hr = rows[0].u > .5 ? rows : rows.slice().reverse(); frame(hd * sweep); // head: claws of water reaching forward
      for (let i = 0; i < 16 && sp > .05; i++) { const q = rng(seed * 71 + i + 3); q(); const r = hr[8 + floor(q() * 34)]; tipOf(r, .95, .1 + .85 * q()); const d = tan.clone().addScaledVector(r.H, (q() - .3) * .8).addScaledVector(r.F, (q() - .4) * .8).normalize(), n = r.F.clone().multiplyScalar(q() < .5 ? 1 : -1).addScaledVector(r.H, q() - .3); n.addScaledVector(d, -n.dot(d)).normalize(); const L = S0 * sw * (.35 + .5 * q()) * (1 - end); if (L > .02) geo.tongue(tp, d, n, { len: L, w: L * .15, th: .55, curl: 1.4 + 1.8 * q(), rows: 15, cols: 12, kind: 3, heat: .5 }); }
      for (let i = 0; i < 90; i++) { // drops: flung along the tangent, fall under gravity
        const q = rng(seed * 311 + i + 9); q(); const p = q(), born = .42 * (1 - pow(1 - p, .45)), age = kr - born; if (age <= 0) continue; const lf = .35 + .5 * q(); if (age > lf) continue; frame(p * sweep); const T = age * (o.life || .8), sp2 = 1.2 + 2.6 * q();
        const v = tan.clone().multiplyScalar(sp2).addScaledVector(rad, .4 + 2 * q()).addScaledVector(F, (q() - .4) * 1.8), pt = C.clone().addScaledVector(rad, R * (.9 + .25 * q())).addScaledVector(v, T); pt.y -= 4.9 * T * T; v.y -= 9.8 * T; const l = v.length(); geo.blob(pt, R * (.010 + .026 * q() * q()) * (1 - pow(age / lf, 3)), v.divideScalar(l || 1), 1 + min(1.8, l * .28));
      }
      frame(hd * sweep); light.pos.copy(C).addScaledVector(rad, R); light.power = 5 * smooth(0, .1, kr) * (1 - end);
    }
    const kw = o.wave ? clamp((k - .14) / .86) : 0;
    if (kw > 0) { // ----- breaking wave running down the deck
      const rise = 1 - pow(1 - clamp(kw / .34), 2), fall = smooth(.68, 1, kw), S = height * .98 * (.10 + .90 * rise) * (1 - .45 * fall), trv = travel * (1 - pow(1 - kw, 1.5)), curl = lerp(.18, 1, smooth(.04, .62, kw)) + .1 * fall, die = smooth(.66, 1.02, kw), base = W0.clone().addScaledVector(wd, trv); base.y = gy - .02;
      const rows = sheet(190, u => { const e = u * 2 - 1, m = 1 - pow(abs(e), 2.6), w = .82 + .18 * sin(u * 7 + seed) * cos(u * 3.1 - t * 2), s = S * max(.02, pow(m, .62)) * w; P.copy(base).addScaledVector(side, e * width / 2 * (.8 + .2 * rise)).addScaledVector(wd, -.75 * e * e * height * .4 + .1 * sin(u * 9 + t * 3)); H.set(0, 1, 0); F.copy(wd); return { S: s, curl: curl * (.86 + .14 * m), dis: die * (.95 + .3 * abs(e)), su: u * width }; }, 4, 1.9, .3);
      crest(rows, 64, .62, 3, die);
      for (let i = 0; i < 44; i++) { const q = rng(seed * 57 + i + 1); q(); const e = q() * 2 - 1, fr = i % 3 > 0; tp.copy(base).addScaledVector(side, e * width * .47).addScaledVector(wd, (fr ? .12 : -.3) * S - .3 * e * e * height + q() * .15); tp.y = gy; const d = wd.clone().multiplyScalar(fr ? .9 : -.5).addScaledVector(side, (q() - .5) * .7 + e * .5); d.y = .5 + q() * .7; d.normalize(); const n = V(0, -1, 0).addScaledVector(d, d.y).normalize(); const L = height * (.10 + .20 * q()) * (.4 + .6 * rise) * (1 - die) * (.75 + .25 * sin(t * 14 + i)); if (L > .02) geo.tongue(tp, d, n, { len: L, w: L * .17, th: .8, curl: 2 + q(), rows: 12, cols: 12, kind: 3, heat: .5 }); for (let j = 0; j < 4; j++) { const z = L * (.10 + .20 * q()) + .001; geo.blob(tp.clone().addScaledVector(side, (q() - .5) * L * 1.5).addScaledVector(wd, (q() - .5) * L * 1.2).add(V(0, z * .5, 0)), z, V(0, 1, 0), 1, { nu: 10, nv: 17 }); } }
      for (let i = 0; i < 150; i++) { const q = rng(seed * 913 + i + 2); q(); const born = .15 + .72 * q(), lf = .16 + .22 * q(), age = kw - born; if (age <= 0 || age > lf) continue; const T = age * (o.life || 1.1), e = q() * 2 - 1, bs = travel * (1 - pow(1 - born, 1.5)), v = wd.clone().multiplyScalar(2 + 3.5 * q()).addScaledVector(side, (q() - .5) * 2.4); v.y = .5 + 2.6 * q(); const pt = W0.clone().addScaledVector(wd, bs + (.1 + .3 * q()) * height).addScaledVector(side, e * width * .45).addScaledVector(v, T); pt.y = gy + height * (.55 + .35 * q()) * (1 - .3 * e * e) * (.3 + .7 * smooth(0, .34, born)) + v.y * T - 4.9 * T * T; if (pt.y < gy) continue; v.y -= 9.8 * T; const l = v.length() || 1; geo.blob(pt, height * (.007 + .020 * q() * q()) * (1 - pow(age / lf, 3)), v.divideScalar(l), 1 + min(1.6, l * .2)); }
      light.pos.copy(base).setY(gy + S * .6); light.power = 6 * rise * (1 - die);
    }
    geo.done();
  }
  update(0, 0); return { group, update, light };
}

// =====================================================================================================
// LIGHTNING
// =====================================================================================================
const boltMat = (k, px, color, side) => new THREE.ShaderMaterial({ side, uniforms: { res: SU.res }, // position = centre line, normal = offset (metres)
  vertexShader: `uniform vec2 res; void main(){ float r=length(normal); vec4 mv=modelViewMatrix*vec4(position+normal*${k.toFixed(2)},1.); vec3 n=normalize(normalMatrix*normal+1e-6); gl_Position=projectionMatrix*mv; float s=clamp(projectionMatrix[1][1]/max(.05,-mv.z)/.7,.3,1.7); gl_Position.xy+=normalize(n.xy+1e-5)*${px.toFixed(2)}*s*smoothstep(0.,.004,r)*2./1920.*vec2(res.y/res.x,1.)*gl_Position.w; }`,
  fragmentShader: `void main(){ gl_FragColor=vec4(${color},1.); }` });

// from -> to bolt. seed, branches (fork count), thickness (m), amp (jag, fraction of length), strands.
// Blade mode: attach = Object3D whose local +Z is the blade (rig.sword), bladeLen = length; or wrap:true to coil round from -> to.
export function lightningArc(o = {}) {
  const from = vec(o.from, V(0, 3, 0)), to = vec(o.to, V(0, 0, 0)), seed = o.seed || 1, branches = o.branches ?? 7, th = o.thickness || .085, amp = o.amp ?? .085, wrap = !!(o.wrap || o.attach), group = new THREE.Group(), MAX = 26000;
  const P = new Float32Array(MAX * 3), N = new Float32Array(MAX * 3), I = new Uint32Array(MAX * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); let n = 0, m = 0;
  for (const mat of [boltMat(.40, 0, hex('#f8f0ff', 1.45), THREE.FrontSide), boltMat(.60, 1.5, hex('#b98cff', 1.15), THREE.BackSide), boltMat(1, 3.5, hex('#6a1ff5', 1.2), THREE.BackSide), boltMat(1.08, 8, hex('#0b0228'), THREE.BackSide)]) { const s = new THREE.Mesh(g, mat); s.frustumCulled = false; group.add(s); }
  const light = { pos: from.clone(), color: '#b18cff', power: 0 }, A = V(), B = V(), T = V();
  function tube(pts, rad) { // 4-sided, sharp corners
    const c = pts.length; if (c < 2 || n + c * 4 > MAX) return; let up = null; const b = n;
    for (let i = 0; i < c; i++) { T.copy(pts[min(c - 1, i + 1)]).sub(pts[max(0, i - 1)]).normalize(); if (!up) up = perp(T); A.copy(up).addScaledVector(T, -up.dot(T)); if (A.lengthSq() < 1e-4) A.copy(perp(T)); A.normalize(); up.copy(A); B.crossVectors(A, T); const p = pts[i], r = max(1e-5, rad[i]); for (let j = 0; j < 4; j++) { const a = j * PI / 2, C = cos(a) * r, S = sin(a) * r * .75; P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z; N[n * 3] = A.x * C + B.x * S; N[n * 3 + 1] = A.y * C + B.y * S; N[n * 3 + 2] = A.z * C + B.z * S; n++; } }
    for (let i = 0; i < c - 1; i++) for (let j = 0; j < 4; j++) { const p = b + i * 4 + j, q = b + i * 4 + (j + 1) % 4; I[m++] = p; I[m++] = p + 4; I[m++] = q + 4; I[m++] = p; I[m++] = q + 4; I[m++] = q; }
  }
  // jagged path a->b with big kinks and small ones. grow 0..1 visible part, die 0..1 breaks it into pieces
  function bolt(a, b, r0, q, { grow = 1, die = 0, jag = amp, forks = 0, depth = 0, endK = .15 } = {}) {
    const L = a.distanceTo(b); if (L < .02 || grow <= 0) return; const D = b.clone().sub(a).divideScalar(L), X = perp(D), Y = V().crossVectors(D, X), big = max(3, Math.round(2.5 + Math.sqrt(L) * 2.1)), pts = [], rad = [], tw = q() * TAU; let sg = 1;
    for (let i = 0; i <= big; i++) {
      const s = i && i < big ? (i + (q() - .5) * .7) / big : i / big, an = tw + (q() - .5) * 1.6, k = i && i < big ? sg * (.45 + .75 * q()) * jag * L * pow(sin(PI * clamp(s, .06, .94)), .5) : 0; sg = -sg; const p = a.clone().addScaledVector(D, s * L).addScaledVector(X, cos(an) * k).addScaledVector(Y, sin(an) * k);
      if (i) { const l = pts.at(-1), seg = p.distanceTo(l), f = .35 + .3 * q(), e = (q() - .5) * .34 * seg; pts.push(l.clone().lerp(p, f).addScaledVector(X, e).addScaledVector(Y, (q() - .5) * .3 * seg)); rad.push(r0 * (.14 + .34 * q())); } // thin waist between two fat joints
      pts.push(p); rad.push(r0 * (.45 + 1.25 * q()));
    }
    const c = pts.length; for (let i = 0; i < c; i++) rad[i] *= lerp(1, endK, pow(i / (c - 1), 1.2)) * (1 - .75 * die); rad[c - 1] = 0; rad[0] *= depth ? 1 : .7;
    const vis = grow * (c - 1), last = min(c - 1, floor(vis)), pp = pts.slice(0, last + 1), rr = rad.slice(0, last + 1); if (last < c - 1) { pp.push(pts[last].clone().lerp(pts[last + 1], vis - last + .001)); rr.push(0); }
    if (die > .05) { let s = 0; for (let i = 1; i < pp.length; i++) if (q() < die * .75 || i === pp.length - 1) { const c1 = pp.slice(s, i + 1).map(x => x.clone()), c2 = rr.slice(s, i + 1); c2[0] = c2[c2.length - 1] = 0; if (c1.length === 2) { c1.splice(1, 0, c1[0].clone().lerp(c1[1], .4)); c2.splice(1, 0, r0 * .5 * (1 - die)); } if (q() > die * .6) tube(c1, c2); s = i; } } else tube(pp, rr);
    for (let f = 0; f < forks; f++) { const i = 1 + floor(q() * (c - 3)), s = i / c, gr = clamp((grow - s) / max(.05, 1 - s) * 1.6); const an = q() * TAU, sp = .45 + .75 * q(), d = pts[i + 1].clone().sub(pts[i]).normalize().addScaledVector(D, .6).addScaledVector(X, cos(an) * sp).addScaledVector(Y, sin(an) * sp).normalize(), l = L * (depth ? .3 + .3 * q() : .16 + .3 * q()) * (1 - s * .4); bolt(pts[i], pts[i].clone().addScaledVector(d, l), rad[i] * .75 + r0 * .08, q, { grow: gr, die, jag: .13, forks: depth < 1 ? floor(q() * 2.6) : 0, depth: depth + 1, endK: .1 }); }
  }
  const spike = (c, d, l, r) => tube([c.clone().addScaledVector(d, -l * .05), c.clone().addScaledVector(d, l * .16), c.clone().addScaledVector(d, l)], [0, r, 0]);
  function burst(c, q, cnt, l, axis) { for (let i = 0; i < cnt; i++) { const d = V(q() - .5, q() - .5, q() - .5).normalize(); if (axis) { d.addScaledVector(axis, -d.dot(axis) + .25 + .4 * q()); d.normalize(); } const e = l * (.35 + .9 * q()); i % 3 ? spike(c, d, e, e * .035) : bolt(c, c.clone().addScaledVector(d, e * 1.5), min(th * .4, e * .06), q, { jag: .16, depth: 1 }); } }
  function update(k, t = 0) {
    n = m = 0; group.visible = k > 0 && k < 1; light.power = 0; if (!group.visible) return; const step = floor(t * 15 + 1e-3), q = rng(seed * 7919 + step * 104729 + 17); q(); q(); const die = smooth(.62, 1, k), a = from, b = to;
    if (o.attach) { o.attach.updateWorldMatrix(true, false); const l = o.bladeLen || .86; a.set(0, 0, .10).applyMatrix4(o.attach.matrixWorld); b.set(0, 0, l).applyMatrix4(o.attach.matrixWorld); }
    const D = b.clone().sub(a), L = D.length() || 1; D.divideScalar(L);
    if (wrap) {
      const amt = smooth(0, .12, k) * (1 - die), X = perp(D), Y = V().crossVectors(D, X), R = o.coil || .085, r0 = (o.thickness || .013), on = (s, r, an) => a.clone().addScaledVector(D, s * L).addScaledVector(X, cos(an) * r).addScaledVector(Y, sin(an) * r);
      for (let c = 0; c < 3; c++) { const ph = q() * TAU, tr = (1.6 + 1.6 * q()) * (c % 2 ? -1 : 1), pts = [], rad = [], nn = 17, s0 = q() * .1; for (let i = 0; i < nn; i++) { const s = i / (nn - 1); pts.push(on(s0 + s * (1.06 - s0), R * (.45 + 1.1 * q()) * (1 - .6 * s), ph + s * tr * TAU + (q() - .5) * .9)); rad.push(i && i < nn - 1 ? r0 * (.35 + 1.1 * q()) * (.3 + .7 * amt) : 0); } if (q() < amt * 1.6) tube(pts, rad); }
      for (let i = 0; i < branches; i++) { const s = q(), an = q() * TAU, l = (.10 + .30 * q()) * (o.reach || 1) * amt; if (q() < .55) { const e = clamp(s + (q() - .3) * .5), c = on((s + e) / 2, l, an); if (l > .02) { const p1 = on(s, .01, an), p2 = on(e, .01, an); bolt(p1, c, r0 * .9, q, { jag: .14, depth: 1, endK: .6 }); bolt(p2, c, r0 * .9, q, { jag: .14, depth: 1, endK: .6 }); } } else if (l > .02) { const p = on(s, .01, an); bolt(p, p.clone().addScaledVector(X, cos(an) * l * 1.3).addScaledVector(Y, sin(an) * l * 1.3).addScaledVector(D, l * (q() + .3)), r0, q, { jag: .16, depth: 1, forks: q() < .5 ? 1 : 0 }); } }
      if (amt > .3) burst(b, q, 5, .16 * amt); light.pos.copy(a).lerp(b, .6); light.power = .8 * amt * (.75 + .5 * q());
    } else {
      const grow = clamp(k / .13), pulse = (1.25 - .35 * smooth(.12, .4, k)) * (.8 + .4 * q()); bolt(a, b, th * pulse, q, { grow, die, forks: branches });
      for (let i = 1; i < (o.strands ?? 2) + 1; i++) { const f = V(q() - .5, q() - .5, q() - .5).multiplyScalar(L * .16); bolt(a.clone().addScaledVector(f, .4), b.clone().addScaledVector(f, 1), th * .22 * pulse, q, { grow, die, jag: amp * 1.25, forks: 1, depth: 1 }); }
      if (k < .5) burst(a, q, 7, L * .09 * (1 - k)); if (grow >= 1 && die < .8) burst(b, q, 12, min(1.0, L * .2) * (1 - die) * (.7 + .5 * q()), D.clone().negate());
      light.pos.copy(b).lerp(a, .25); light.power = 6 * (1 - die) * (.7 + .6 * q());
    }
    g.setDrawRange(0, m); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.index.needsUpdate = true;
  }
  update(0, 0); return { group, update, light };
}

// =====================================================================================================
// FIRE DRAGON (makara trunk + yali brows, tusks and flame scroll mane)
// =====================================================================================================
// kinds: 0 flame tongue, 1 scaled body, 2 sculpted head, 3 ivory, 4 gold / horn, 5 eye, 6 inner mouth
const fireMat = () => pair(`float gone(int k,float h){ float d=vD.z+uDis; if(d<=0.) return 1.; float s=k==0? vn(vec3(vD.x*3.,vD.y*1.5,h*40.+uT*3.))*.6+.4*(1.-vD.x) : fb(vW*5.+vec3(0.,-uT*2.,uSeed)); return smoothstep(.2,.8,s)-(d*1.1-.08); }`, `
    vec3 dk=${hex('#4a0612')}, cr=${hex('#b80f14', 1.05)}, ro=${hex('#fa3a08', 1.02)}, og=${hex('#ff8a14', 1.12)}, ye=${hex('#ffc93a', 1.25)}, wh=${hex('#fff2c0', 1.55)}, inkc=${hex('#260209')};
    float q=0., line=0.;
    if(kind==0){ float e=abs(vD.y), s=vD.x; float nz=vn(vec3(s*4.-uT*5.,vD.y*1.4,heat*60.)); q=heat*.75+.55-s*.80-e*e*.30+(nz-.5)*.30; }
    else if(kind==1){ float al=vD.x, ar=vD.y; float bel=smoothstep(.60,.64,abs(ar)); float nz=fb(vW*2.2+vec3(0.,-uT*1.5,0.));
      if(bel<.5){ vec2 p=vec2(ar*8.,al*6.); float r=floor(p.y); vec2 b1=vec2(0.); float d=9.; for(int i=1;i>=0;i--){ float ro2=r-float(i); float ox=mod(ro2,2.)*.5; vec2 l=vec2(fract(p.x+ox)-.5,p.y-ro2); float dd=length(vec2(l.x/.56,l.y/1.42)); if(dd<1.){ d=dd; b1=l; break; } }
        if(d>1.){ d=.2; } float fw=max(fwidth(p.y),.001); line=smoothstep(.90-fw*.5,.93,d)*step(fw,.6); q=.14+.42*d*d+(nz-.5)*.7+max(L,0.)*.22; if(abs(b1.x)<.05&&b1.y>.35&&b1.y<1.05) q-=.16; }
      else { float f=al*5.; line=ln(f,1.); q=.52+.22*fract(f)+(nz-.5)*.4+L*.12; }
      line=max(line,1.-step(.012,abs(abs(ar)-.62))); }
    else if(kind==2){ float fl=fb(vW*3.+vec3(0.,-uT*1.6,0.)); q=heat*.95+L*.20+(fl-.5)*.34-.10; if(L<-.35) q-=.08; float fres=1.-abs(dot(n,view)); if(vD.y>.01) line=ln(vD.y,.9); if(fres>.75) q-=.10; }
    else if(kind==3){ c=L>-.05?${hex('#fff3d2', 1.05)}:${hex('#d99a63')}; if(vD.x<.16) c=${hex('#a34818')}; }
    else if(kind==4){ float s=L*.5+.5+.12*sin(vD.x*90.); c=s>.78?${hex('#ffe59a', 1.25)}:(s>.42?${hex('#e2932a')}:${hex('#7a330c')}); }
    else if(kind==5){ float a=vD.x; c=a<.30?${hex('#fff6c8', 1.15)}:(a<.50?${hex('#ffd02a', 1.08)}:(a<.60?${hex('#f03a08')}:inkc)); if(length(vec2(vD.y/.17,a/.46))<1.) c=inkc; if(length(vec2(vD.y+.24,a-.26))<.085) c=vec3(1.6); }
    else { q=.60+(vn(vW*7.-vec3(0.,uT*3.,0.))-.5)*.55; }
    if(kind<3||kind==6){ q+=uHot; c = q<.16?dk: q<.34?cr: q<.54?ro: q<.74?og: q<.93?ye: wh; float a=fwidth(q); if(kind==0&&abs(q-.34)<a*.8) c=dk; if(kind==2&&abs(q-.34)<a*.7) c=dk*1.4; c=mix(c,kind==1||kind==2?mix(inkc,cr,step(.8,q)*.6):inkc,line); }
    if(cut<.04&&vD.z+uDis>.09) c=ye;`, hex('#260209'), 4);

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
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, c = V(sin(a) * .235, .07 + cos(a) * .235, -.17); G.blob(c, .030, V(0, 0, 1), 1, { kind: 4, nu: 7, nv: 9 }); if (cos(a) < .8) G.tongue(V(sin(a) * .245, .07 + cos(a) * .245, -.19), v(sin(a) * .75, cos(a) * .75, -.7), V(sin(a) * .7, cos(a) * .7, .75).normalize().addScaledVector(v(sin(a) * .75, cos(a) * .75, -.7), 0), { len: .16, w: .042, curl: 1.3, kind: 4, th: .4, rows: 7 }); } // bead garland + lotus petal collar
  for (let i = 0; i < 5; i++) G.blob(V(0, .335 - i * .008, .22 + i * .045), .021 - i * .002, V(0, 0, 1), 1, { kind: 4, nu: 6, nv: 8 });
  for (const [cy, cz, r, ax] of [[.125, .755, .094, .35], [.265, .885, .075, 1.35]]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; G.blob(V(sin(a) * r, cy + cos(a) * r * cos(ax), cz - cos(a) * r * sin(ax)), .0165, V(0, 0, 1), 1, { kind: 4, nu: 6, nv: 8 }); } // gold rings on the trunk
  for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const u = i / 7; G.blob(V(s * lerp(.262, .105, pow(u, .8)), lerp(.10, .052, u) - .02 * sin(u * PI), lerp(.22, .60, u)), .0135 + .004 * (i % 2), V(0, 0, 1), 1, { kind: 4, nu: 6, nv: 8 }); } // cheek string
  G.blob(V(0, .325, .13), .042, V(0, .7, .7).normalize(), 1.35, { kind: 5, nu: 7, nv: 10 });
  const pack = (n, g) => { const c = n.pos.length / 3, P = new Float32Array(n.pos.length + g.n * 3), N = P.slice(), D = new Float32Array((c + g.n) * 4), I = new Uint32Array(n.idx.length + g.m); P.set(n.pos); P.set(g.P.subarray(0, g.n * 3), c * 3); N.set(n.nor); N.set(g.N.subarray(0, g.n * 3), c * 3); D.set(n.dat); D.set(g.D.subarray(0, g.n * 4), c * 4); I.set(n.idx); for (let i = 0; i < g.m; i++) I[n.idx.length + i] = g.I[i] + c; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('aD', new THREE.BufferAttribute(D, 4)); b.setIndex(new THREE.BufferAttribute(I, 1)); return b; };
  return HEAD = { up: pack(nets(up, [-.42, -.12, -.42], [.42, .56, 1.0], .0125, 2), G), jaw: pack(nets(jaw, [-.28, -.30, -.10], [.28, .06, .84], .0125, 2), J) };
}

// path = [Vector3...] the head flies along; scale 1 = head about 1.2 m long, body about 0.5 m thick. length = body length (m).
// The body pours out of path[0]; the mouth opens from k .5; bursts from k .86.
export function fireDragon(o = {}) {
  const path = (o.path || [V(-6, .5, 0), V(-3, 2.5, 1), V(0, 1.5, -1), V(3, 2, 0)]).map(p => vec(p)), sc = o.scale || 1, seed = o.seed || 1, group = new THREE.Group(), geo = new Geo(o.maxV || 80000), M = fireMat(), MH = fireMat(); addPair(geo.g, M, group);
  const hd = buildHead(), head = new THREE.Group(), upper = new THREE.Group(), jaw = new THREE.Group(); head.matrixAutoUpdate = false; group.add(head); head.add(upper, jaw); addPair(hd.up, MH, upper); addPair(hd.jaw, MH, jaw);
  // arc-length table with rotation-minimising frames pulled gently upright
  const cv = new THREE.CatmullRomCurve3(path, false, 'centripetal'); cv.arcLengthDivisions = 600; const TL = cv.getLength(), NP = 400, tab = []; let Up = null;
  for (let i = 0; i <= NP; i++) { const p = cv.getPointAt(i / NP), T = cv.getTangentAt(i / NP), y = V(0, 1, 0).addScaledVector(T, -T.y); if (!Up) Up = perp(T); Up.addScaledVector(T, -Up.dot(T)).normalize(); Up.addScaledVector(y, .10 * y.length()).normalize(); tab.push({ p, T, U: Up.clone() }); }
  const at = (s, k) => { const q = clamp(s / TL) * NP, i = min(NP - 1, floor(q)); return V().copy(tab[i][k]).lerp(tab[i + 1][k], q - i); };
  const LEN = min(o.length || 6.2 * sc, TL * .95), coil = (o.coil ?? .42) * sc, R0 = .262 * sc, light = { pos: V(), color: '#ff7a1e', power: 0 }, NB = 150;
  function update(k, t = 0) {
    geo.reset(); group.visible = k > 0 && k < 1; light.power = 0; if (!group.visible) return; M.uniforms.uT.value = MH.uniforms.uT.value = t;
    const fly = clamp(k / .86), sH = TL * (fly * .82 + .18 * fly * fly), b = clamp((k - .86) / .14), be = 1 - pow(1 - b, 2), open = o.mouth ?? clamp(.22 + .10 * sin(t * 9) + .85 * smooth(.45, .72, k)), grow = smooth(0, .10, k), len = min(LEN, sH);
    // spine, head first
    const sp = []; for (let i = 0; i < NB; i++) { const d = len * i / (NB - 1), s = sH - d, p = at(s, 'p'), T = at(s, 'T').normalize(), U = at(s, 'U').normalize(), S = V().crossVectors(U, T), a = smooth(.5 * sc, 2.6 * sc, d) * coil * smooth(0, 1.2 * sc, s), ph = d / sc * 1.75 - t * 4.2; p.addScaledVector(U, sin(ph) * a).addScaledVector(S, cos(ph) * a * .8); sp.push({ p, U, d, s }); }
    for (let i = 0; i < NB; i++) { const c = sp[i], T = sp[max(0, i - 1)].p.clone().sub(sp[min(NB - 1, i + 1)].p); if (T.lengthSq() < 1e-8) T.copy(at(c.s, 'T')); c.T = T.normalize(); c.U.addScaledVector(c.T, -c.U.dot(c.T)).normalize(); c.S = V().crossVectors(c.U, c.T); const q = c.d / LEN; c.r = R0 * (.80 + .25 * smooth(0, .22, q)) * pow(max(0, 1 - q), .62) * smooth(-.05, 1.0 * sc, c.s) * (1 + .5 * be) * grow + .002; c.dis = .55 * smooth(.62, 1, q) + 1.2 * be; }
    geo.grid(NB, 25, true, (i, j, q) => { const c = sp[i], a = -PI + TAU * j / 24, C = cos(a) * c.r * 1.06, S = -sin(a) * c.r; q.x = c.p.x + c.U.x * C + c.S.x * S; q.y = c.p.y + c.U.y * C + c.S.y * S; q.z = c.p.z + c.U.z * C + c.S.z * S; q.a = c.d / sc; q.b = a / PI; q.c = c.dis - .12; q.d = 1.3; });
    // flame tongues: dorsal crest, flanks, tail streamers. fixed to the body so they do not swim
    const fan = (d, ang, L, w, back, heat, curl, ph, rows = 9) => { if (d > len * .995) return; const x = d / len * (NB - 1), i = min(NB - 2, floor(x)), c = sp[i], f = x - i, O = c.U.clone().multiplyScalar(cos(ang)).addScaledVector(c.S, sin(ang)), p = c.p.clone().lerp(sp[i + 1].p, f).addScaledVector(O, c.r * .8), em = smooth(0, .8 * sc, c.s) * grow; if (em < .03) return; p.addScaledVector(O, be * (.5 + heat) * sc); if (be) w *= 1 + .5 * be; const D = O.clone().multiplyScalar(1 - back).addScaledVector(c.T, -back).normalize(), n = O.multiplyScalar(back).addScaledVector(c.T, 1 - back).normalize(); geo.tongue(p, D, n, { len: L * em * (1 + .6 * be), w: w * em * (1 - .5 * be), th: .34, curl, sway: .55, ph: ph - t * 11, rows, heat, dis: be * 1.15 - .05 }); };
    for (let i = 0; i < 64; i++) { const q = rng(seed * 17 + i + 400); q(); const d = (.12 + i / 64 * 1.0) * LEN * .97, z = .55 + .45 * sin(PI * clamp(i / 64 + .12)), big = i % 2 ? .72 : 1.1; fan(d, (q() - .5) * .35, (.62 + .3 * q()) * z * big * sc, .115 * z * big * sc, .62, .42, i % 5 === 0 ? 3.4 : .7, i * 1.3, i % 5 === 0 ? 13 : 9); fan(d + .02 * sc, (q() - .5) * .3, .36 * z * sc, .09 * z * sc, .55, .78, .5, i * 1.3 + 1); }
    for (let i = 0; i < 120; i++) { const q = rng(seed * 29 + i + 40); q(); const d = q() * LEN, s = i % 2 ? 1 : -1, tl = smooth(.6, 1, d / LEN); fan(d, s * (.55 + 1.35 * q()), (.26 + .34 * q() + .45 * tl) * sc, (.055 + .04 * q()) * sc, .80, .25 + .5 * q(), q() < .2 ? 3.2 : (q() - .3) * 1.4, q() * 9, 8); }
    for (let i = 0; i < 26; i++) { const q = rng(seed * 43 + i + 80); q(); fan(LEN * (.80 + .19 * q()), q() * TAU, (.6 + .7 * q()) * sc, .075 * sc, .93, .3 + .5 * q(), (q() - .5) * 2, q() * 9, 11); }
    // head
    const h0 = sp[0], T = at(sH, 'T').normalize().lerp(sp[0].T, .3).normalize(), Y = h0.U.clone().addScaledVector(T, -h0.U.dot(T)).normalize(), X = V().crossVectors(Y, T), hs = sc * grow * (1 + .45 * be); head.matrix.makeBasis(X, Y, T); const wob = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.10 * sin(t * 7), .05 * sin(t * 5.3), .07 * sin(t * 4.1))); head.matrix.multiply(wob).scale(V(hs, hs, hs)).setPosition(h0.p); head.matrixWorldNeedsUpdate = true;
    upper.position.set(0, -.02, .02); upper.rotation.x = -.42 * open; jaw.position.set(0, -.02, .02); jaw.rotation.x = .62 * open; MH.uniforms.uDis.value = be * 1.15; M.uniforms.uHot.value = .04 * be; MH.uniforms.uHot.value = .03 * open + .12 * be;
    upper.updateMatrix(); jaw.updateMatrix(); const mU = head.matrix.clone().multiply(upper.matrix), mJ = head.matrix.clone().multiply(jaw.matrix);
    const loc = (p, d, n, op) => { const D = V(...d).normalize(), N = V(...n); N.addScaledVector(D, -N.dot(D)).normalize(); if (be) { op.len *= 1 + .7 * be; op.dis = be * 1.15 - .05; } geo.tongue(V(...p), D, N, { th: .34, ...op }); };
    geo.mat = mU;
    for (let L = 0; L < 3; L++) for (let i = 0, c = [22, 18, 14][L]; i < c; i++) { const q = rng(seed * 91 + L * 100 + i); q(); const a = (i + .5 * (L % 2) + (q() - .5) * .4) / c * TAU, s = sin(a), C = cos(a), low = C < -.5 ? .62 : 1, bk = [.62, .95, 1.5][L] + .3 * q(); // flame-scroll mane in three layers
      loc([s * .20, .08 + C * .20, [-.10, -.17, -.23][L]], [s, C * .95 + .08, -bk], [s * bk, C * bk, 1], { len: ([.46, .74, 1.0][L] + .22 * q()) * low, w: [.085, .105, .10][L], curl: i % 3 === 0 ? 3.6 : (i % 3 === 1 ? 1.1 : -.7), sway: .38, ph: q() * 9 - t * 10, rows: i % 3 === 0 ? 14 : 10, heat: [.72, .45, .2][L] + .12 * q() }); }
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) loc([.235 * s, .20 - i * .06, -.06], [s * (.95 - i * .1), .75 - i * .42, -.55], [0, .5, .8], { len: .42 - i * .05, w: .085, curl: 1.8 - i * .5, sway: .2, ph: i - t * 8, heat: .55, rows: 11 }); // fin ears
      loc([.095 * s, .12, .66], [s * .80, -.42, .10], [s * .2, .55, -1], { len: 1.35, w: .017, th: .9, curl: 1.5, sway: .7, ph: s - t * 6, heat: .8, rows: 26 }); // whiskers
      for (let i = 0; i < 4; i++) loc([.16 * s + .045 * i * s, .305 + i * .028, .33 - i * .07], [s * .25, .85, -.6], [s * .2, .5, .8], { len: .20 + .03 * i, w: .036, curl: .9, sway: .25, ph: i * 2 - t * 12, heat: .7, rows: 8 }); } // burning brows
    for (let i = 0; i < 7; i++) { const e = i - 3; loc([e * .035, .315 - abs(e) * .012, .10], [e * .17, 1, -.22], [0, .2, 1], { len: .46 - abs(e) * .075, w: .062, curl: e % 2 ? .5 : -.6, sway: .25, ph: i - t * 9, heat: .82 - abs(e) * .1, rows: 10 }); } // kirtimukha crest
    geo.mat = mJ; loc([0, -.075, .16], [0, .12, 1], [0, 1, 0], { len: .62, w: .062, th: .5, curl: -.9, sway: .55, ph: -t * 9, heat: .95, rows: 14, prof: s => pow(1 - s, .5) * (.8 + .4 * s) });
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, e = (i + 1) >> 1; loc([.028 * e * s, -.18, .62 - e * .085], [.18 * s, -1, -.55], [0, -.4, 1], { len: .40 - e * .03, w: .05, curl: i % 3 ? .8 : 3, sway: .4, ph: i * 1.7 - t * 9, heat: .5, rows: 11 }); } geo.mat = null; // beard
    // fire bubbling in the throat, then the final burst
    const dir = T.clone(), mouth = V(0, -.03, .45).applyMatrix4(head.matrix); if (open > .5) for (let i = 0; i < 9; i++) { const q = rng(seed * 61 + i); q(); const f = (q() + t * 2.2) % 1, d = dir.clone().addScaledVector(X, (q() - .5) * .8).addScaledVector(Y, (q() - .5) * .7).normalize(); geo.tongue(mouth.clone().addScaledVector(dir, (f * .5 - .25) * hs), d, perp(d), { len: (.35 + .5 * q()) * hs * (open - .4) * sin(PI * f) + .01, w: .085 * hs * (open - .4) * sin(PI * f) + .001, curl: (q() - .5) * 2, sway: .4, ph: q() * 9, heat: .95, dis: be * 1.1 - .05 }); }
    if (b > 0) for (let i = 0; i < 90; i++) { const q = rng(seed * 211 + i + 6); q(); const u = q() * 2 - 1, a = q() * TAU, w = Math.sqrt(1 - u * u), d = V(w * cos(a), u, w * sin(a)).addScaledVector(dir, .45).normalize(), n = perp(d).applyAxisAngle(d, q() * TAU), rr = hs * (.2 + (1.4 + 1.6 * q()) * be), lay = i % 3; geo.tongue(h0.p.clone().addScaledVector(dir, .3 * hs).addScaledVector(d, rr * [1, .75, .45][lay]), d, n, { len: hs * (.5 + 1.1 * q()) * sin(PI * pow(b, .55) * .97), w: hs * .20 * (1 - be * .5), curl: q() < .35 ? 3.6 : (q() - .5) * 2, sway: .4, ph: q() * 9, heat: [.15, .4, .75][lay], rows: 16, cols: 10, prof: s => 1.15 * pow(sin(PI * pow(s * .985 + .01, .6)), .85), dis: smooth(.45, 1, b) * 1.12 - .02 }); }
    // embers: sharp paper-cut flakes shed by the body
    for (let i = 0; i < 90; i++) { const q = rng(seed * 401 + i + 12); q(); const f = (q() + t * (.7 + .5 * q())) % 1, d = q() * len, c = sp[min(NB - 1, floor(d / len * (NB - 1)))], an = q() * TAU, O = c.U.clone().multiplyScalar(cos(an)).addScaledVector(c.S, sin(an)), p = c.p.clone().addScaledVector(O, c.r + (.15 + .75 * f) * sc * (1 + be)).addScaledVector(c.T, -f * 1.1 * sc); p.y += f * .5 * sc; const e = V(q() - .5, q() + .1, q() - .5).normalize(), z = (.02 + .045 * q()) * sc * sin(PI * f) * (1 - b) * smooth(0, .5 * sc, c.s); if (z > .004) geo.tongue(p, e, perp(e), { len: z * 2.6, w: z * .8, th: .4, rows: 5, cols: 5, curl: 1, heat: .5 + .5 * q() }); }
    light.pos.copy(h0.p).addScaledVector(dir, .5 * sc); light.power = 7 * grow * (1 + 1.6 * sin(PI * b)) * (1 - pow(b, 3)); geo.done();
  }
  update(0, 0); return { group, update, light };
}
