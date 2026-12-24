// Shared look: toon material, ink outline, lights, camera and the anime post pipeline.
import * as THREE from 'three';
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

// ---------- shared uniforms ----------
export const U = { rim: { value: new THREE.Color('#ff5a4a') }, rimDir: { value: V(-.5, .5, -.8).normalize() }, rimAmt: { value: 1 }, res: { value: new THREE.Vector2(1080, 1920) }, ink: { value: 1 } };
const ramp = (() => { const d = new Uint8Array([40, 40, 40, 150, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 8, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

// toon({color, shade, rim, rough, metal, sss, emissive, map, side, ...}) : keeps its old name, but is now a physically based surface.
// shade = tint of the bounce light in the shadow side; rough 0..1; metal 0..1; sss 0..1 = light bleeding through skin (soft red edge between light and shadow).
export function toon(o = {}) {
  const { shade = '#a79be0', rim = 1, rough = .78, metal = 0, sss = 0, gradientMap, ...p } = o;
  const m = new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, envMapIntensity: 1, ...p });
  const uShade = { value: new THREE.Color(shade) }, uRimK = { value: rim }, uSss = { value: sss };
  m.userData = { uShade, uRimK, uSss };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uShade, uRimK, uSss, uRim: U.rim, uRimDir: U.rimDir, uRimAmt: U.rimAmt });
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uShade,uRim,uRimDir; uniform float uRimK,uRimAmt,uSss;\nvoid main() {')
      .replace('#include <opaque_fragment>', `
        { vec3 sc = vec3(0.);
          #if NUM_DIR_LIGHTS > 0
          if (uSss > 0.) { for (int i = 0; i < NUM_DIR_LIGHTS; i++) { float nl = dot(normal, directionalLights[i].direction); vec3 w = vec3(.46, .20, .11); vec3 wr = max((vec3(nl) + w) / ((1. + w) * (1. + w)), 0.) - max(nl, 0.); sc += directionalLights[i].color * max(wr, 0.) * diffuseColor.rgb * .3183; } }
          #endif
          outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse * mix(vec3(1.), uShade, .55) + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance + sc * uSss; }
        { vec3 rd = normalize((viewMatrix * vec4(uRimDir, 0.)).xyz);
          float f = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          float r = pow(f, 3.5) * smoothstep(-.15, .5, dot(normal, rd));
          outgoingLight += uRim * r * uRimK * uRimAmt * .8; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon1';
  return m;
}
export const glow = (color, k = 2, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, ...o });

// ---------- ink outline (inverted hull, constant screen width, works on skinned meshes) ----------
export function smoothNormals(g) {
  if (g.attributes.onormal) return g; if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, map = new Map(), key = i => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0]); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const a = map.get(key(i)), l = Math.hypot(...a) || 1; out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l; }
  g.setAttribute('onormal', new THREE.BufferAttribute(out, 3)); return g;
}
function inkMat(px, color) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { px: { value: px }, col: { value: new THREE.Color(color) }, res: U.res, ink: U.ink },
    vertexShader: `attribute vec3 onormal; uniform float px,ink; uniform vec2 res;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){ vec3 objectNormal = onormal;
      #ifdef USE_SKINNING
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
      #endif
        vec3 transformed = position;
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed,1.);
        vec3 n = normalize(normalMatrix * objectNormal); gl_Position = projectionMatrix * mv;
        float k = clamp(projectionMatrix[1][1] / max(.05,-mv.z) / .7, .3, 1.7);
        gl_Position.xy += normalize(n.xy + 1e-5) * min(1., length(n.xy)*1.6) * px * ink * k * 2. / 1920. * vec2(res.y/res.x, 1.) * gl_Position.w; }`,
    fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.); }',
  });
}
// call after the mesh is final (and bound, if skinned). px = width at 1920 px height.
export const INK = false; // realistic look: no drawn outlines
export function outline(mesh, px = 5, color = '#0b0714') {
  smoothNormals(mesh.geometry); let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, inkMat(px, color)); o.bindMode = mesh.bindMode; o.bind(mesh.skeleton, mesh.bindMatrix); }
  else o = new THREE.Mesh(mesh.geometry, inkMat(px, color));
  o.frustumCulled = mesh.frustumCulled = false; o.userData.ink = true; if (!INK) o.layers.disableAll(); o.castShadow = false; mesh.add(o); return mesh;
}
export function mesh(geo, mat, ink = 5, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (ink) outline(m, ink); if (parent) parent.add(m); return m; }

// ---------- stage ----------
export function makeStage() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1030');
  const cam = new THREE.PerspectiveCamera(40, 9 / 16, .05, 400);
  const key = new THREE.DirectionalLight('#ffe9dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 40 }); key.shadow.bias = -.0008; key.shadow.normalBias = .02;
  const hemi = new THREE.HemisphereLight('#8a7cff', '#3a1f3a', 1.5);
  const flash = new THREE.PointLight('#66bbff', 0, 14, 1.6); // sword / effect light
  scene.add(key, key.target, hemi, flash);
  { // image-based light: night sky dome with a red moon glow, warm lamps low down and dark stone below, for real reflections and soft bounce
    const es = new THREE.Scene(), g = new THREE.SphereGeometry(10, 48, 32); es.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=mix(vec3(.13,.12,.17),vec3(.045,.065,.125),smoothstep(-.05,.7,n.y)); c=mix(c,vec3(.032,.030,.034),smoothstep(.02,-.2,n.y)); float m=max(0.,dot(n,normalize(vec3(-.45,.45,-.78)))); c+=vec3(2.6,.62,.42)*pow(m,24.)+vec3(.30,.07,.06)*pow(m,3.); c+=vec3(1.3,.55,.18)*pow(max(0.,1.-abs(n.y+.02)*7.),2.)*smoothstep(.82,1.,sin(atan(n.x,n.z)*7.)); c+=vec3(.55,.60,.85)*pow(max(0.,dot(n,normalize(vec3(.5,.55,.8)))),5.); gl_FragColor=vec4(c,1.); }` })));
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .02).texture; scene.environmentIntensity = .8; }
  const keyDir = V(4, 9, 6), focus = p => { key.target.position.copy(p); key.position.copy(p).add(keyDir); }; focus(V(0, 1, 0)); // keep the shadow box on the action
  return { renderer, scene, cam, key, keyDir, hemi, flash, focus };
}

// ---------- post ----------
// Per-frame look controls: reset automatically before every frame, then set what the shot needs.
export const POST0 = { exposure: 1, bloom: .38, sat: .9, contrast: 1.1, tint: [1, 1, 1], vignette: .42, grain: .035, ca: 0, radial: 0, center: [.5, .5], lines: 0, lineColor: [1, 1, 1], lineSeed: 1, flash: 0, flashColor: [1, 1, 1], impact: 0, invert: 0, fade: 0, edge: 0, ao: 1, aoR: .32, dof: 1, focus: 0, haze: 1, hazeCol: [.055, .062, .095], shake: [0, 0, 0] };
export const post = {}; export const resetPost = () => Object.assign(post, structuredClone(POST0)); resetPost();
const FSQ = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy,0.,1.); }';
export function makePost(renderer) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();
  let rt, rtM, rtL, r1, r2, r3, a1, a2, mips = [], W = 0, H = 0;
  const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: FSQ, fragmentShader: 'varying vec2 v;\n' + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false });
  const down = mk(`uniform sampler2D t; uniform vec2 px; uniform float first; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2==0?-1.:1., i<2?-1.:1.)*px; vec3 s=min(texture2D(t,v+o).rgb, 12.); if(first>.5) s*=smoothstep(.95,1.7,max(s.r,max(s.g,s.b))); c+=s; } gl_FragColor=vec4(c*.25,1.); }`, { t: null, px: new THREE.Vector2(), first: 0 });
  const up = mk(`uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ c+=texture2D(t,v+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)))/16.; } gl_FragColor=vec4(c+texture2D(b,v).rgb,1.); }`, { t: null, b: null, px: new THREE.Vector2() });
  const fin = mk(`uniform sampler2D t,b,d; uniform vec2 res,center; uniform vec3 tint,lineColor,flashColor,shake; uniform float exposure,bloom,sat,contrast,vignette,grain,ca,radial,lines,lineSeed,flash,impact,invert,fade,edge,near,far,time;
    float h1(float n){ return fract(sin(n*127.1)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55); }
    float Z(vec2 u){ float z=texture2D(d,u).r; return near*far/(far-z*(far-near)); }
    vec3 S(vec2 u){ return texture2D(t,u).rgb + texture2D(b,u).rgb*bloom; }
    void main(){ float asp=res.x/res.y; vec2 u=v-.5; u.x*=asp; float cs=cos(shake.z),sn=sin(shake.z); u=mat2(cs,-sn,sn,cs)*u; u.x/=asp; u=u*(1.-2.*max(abs(shake.x),abs(shake.y))-abs(shake.z)*.9)+.5+shake.xy;
      vec3 c; vec2 dir=u-center; float r=length(dir*vec2(asp,1.));
      if(radial>.001){ c=vec3(0.); float j=h2(v*res)*.8; for(int i=0;i<12;i++){ float k=(float(i)+j)/12.; c+=S(u-dir*radial*k*smoothstep(.04,.5,r)); } c/=12.; }
      else if(ca>.0001){ vec2 o=dir*ca; c=vec3(S(u+o).r,S(u).g,S(u-o).b); } else c=S(u);
      if(edge>.001 && radial<.02){ vec2 p=max(1.15/res,vec2(1.15/1080.,1.15/1920.)); float z=Z(u), a=Z(u+vec2(p.x,0.)), e=Z(u-vec2(p.x,0.)), f=Z(u+vec2(0.,p.y)), g=Z(u-vec2(0.,p.y)); float q=max(abs(a+e-2.*z),abs(f+g-2.*z))/z; c*=1.-edge*smoothstep(.02,.05,q)*(1.-smoothstep(14.,40.,z))*step(max(c.r,max(c.g,c.b)),1.6); }
      c*=exposure*tint; float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,sat),0.);
      c*=1.08; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); // filmic curve
      c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=(c-.5)*contrast+.5;
      if(lines>.001){ float an=atan(dir.y,dir.x*asp); float n=0.; for(int k=0;k<2;k++){ float cnt=k==0?90.:170.; float id=floor((an/6.28318+.5)*cnt); float fr=fract((an/6.28318+.5)*cnt); float q=h1(id+lineSeed*17.3+float(k)*91.); float st=mix(.24,.62,h1(id*3.1+lineSeed)); n=max(n, step(.55,q)*smoothstep(st,st+.35,r)*(1.-smoothstep(.2,.5,abs(fr-.5)/(.25+r*.6)))); } c=mix(c,lineColor,clamp(n*lines,0.,1.)); }
      if(impact>.001){ float g=dot(c,vec3(.3,.59,.11)); float m=smoothstep(.30,.34,g); m=invert>.5?1.-m:m; c=mix(c,vec3(m),impact); }
      c*=1.-vignette*smoothstep(.45,1.05,length((v-.5)*vec2(1.25,1.))*1.35); c+=(h2(v*res+time*60.)-.5)*grain; c=mix(c,flashColor,flash); c*=1.-fade; gl_FragColor=vec4(c,1.); }`,
    { t: null, b: null, d: null, res: new THREE.Vector2(), center: new THREE.Vector2(), tint: V(), lineColor: V(), flashColor: V(), shake: V(), near: .05, far: 400, time: 0, exposure: 1, bloom: 1, sat: 1, contrast: 1, vignette: 0, grain: 0, ca: 0, radial: 0, lines: 0, lineSeed: 0, flash: 0, impact: 0, invert: 0, fade: 0, edge: 1 });
  const ZF = 'uniform sampler2D d; uniform float near,far; float Z(vec2 u){ float z=texture2D(d,u).r; return near*far/(far-z*(far-near)); } float hn(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }\n';
  const aoM = mk(ZF + `uniform vec2 tanF,res; uniform float R; vec3 P(vec2 u){ float z=Z(u); return vec3((u*2.-1.)*tanF*z,-z); }
    void main(){ vec3 p=P(v); float z=-p.z; if(z>45.){ gl_FragColor=vec4(1.); return; } vec2 e=1./res; vec3 a=P(v+vec2(e.x,0.))-p,b=p-P(v-vec2(e.x,0.)),c=P(v+vec2(0.,e.y))-p,g=p-P(v-vec2(0.,e.y)); vec3 dx=abs(a.z)<abs(b.z)?a:b, dy=abs(c.z)<abs(g.z)?c:g; vec3 n=normalize(cross(dx,dy));
      float o=0.,j=hn(gl_FragCoord.xy)*6.2832; float rs=clamp(R/z/tanF.y*.5,.004,.16); for(int i=0;i<14;i++){ float k=(float(i)+.5)/14.; float an=j+float(i)*2.39996; vec2 q=v+vec2(cos(an)*res.y/res.x,sin(an))*rs*sqrt(k); vec3 w=P(q)-p; float l=length(w); o+=max(0.,dot(n,w)/max(l,1e-4)-.08)*smoothstep(R*2.2,R*.4,l); }
      gl_FragColor=vec4(vec3(clamp(1.-o/14.*2.1,0.,1.)),1.); }`, { d: null, near: .05, far: 400, tanF: new THREE.Vector2(), res: new THREE.Vector2(), R: .3 });
  const aoB = mk(ZF + `uniform sampler2D t; uniform vec2 px; void main(){ float z=Z(v),s=0.,w=0.; for(int x=-2;x<=1;x++)for(int y=-2;y<=1;y++){ vec2 u=v+(vec2(x,y)+.5)*px; float k=exp(-abs(Z(u)-z)/z*60.)+1e-4; s+=texture2D(t,u).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`, { d: null, t: null, near: .05, far: 400, px: new THREE.Vector2() });
  const lit = mk(ZF + `uniform sampler2D t,ao; uniform vec3 hz; uniform float A,H; void main(){ vec3 c=texture2D(t,v).rgb; float z=Z(v); float o=mix(1.,texture2D(ao,v).r,A), b=max(c.r,max(c.g,c.b)); o=mix(o,1.,smoothstep(.9,1.8,b)); c*=mix(vec3(o),vec3(1.),vec3(.10,.03,.08)*(1.-o)); float f=H*(1.-exp(-max(z-3.5,0.)*.034))*step(z,150.); c=mix(c,hz,f*.62); gl_FragColor=vec4(min(c,vec3(20.)),1.); }`, { d: null, t: null, ao: null, near: .05, far: 400, hz: V(), A: 1, H: 1 });
  // lens blur: circle of confusion from depth, gathered on a golden spiral; sharp subjects never bleed into the blurred background
  const dofM = mk(ZF + `uniform sampler2D t,hf; uniform vec2 res; uniform float fz,K,N,sd; float C(float z){ return clamp(K*(z-fz)/z,-1.,1.); }
    void main(){ float z=Z(v),c0=C(z),mx=.0135; vec3 s=texture2D(t,v).rgb; float w=1.; float j=hn(gl_FragCoord.xy+sd*vec2(5.588,3.217))*6.2832; for(int i=0;i<48;i++){ if(float(i)>=N) break; float k=(float(i)+.5)/N, r=sqrt(k); float an=j+float(i)*2.39996; vec2 u=v+vec2(cos(an)*res.y/res.x,sin(an))*r*mx; float zi=Z(u), ci=abs(C(zi)); if(zi>z) ci=min(ci,abs(c0)); float q=smoothstep(r-.12,r+.04,ci); vec3 x=min(mix(texture2D(t,u).rgb,texture2D(hf,u).rgb,smoothstep(.12,.35,ci)),vec3(6.)); s+=x*q; w+=q; } gl_FragColor=vec4(s/w,1.); }`, { d: null, t: null, hf: null, near: .05, far: 400, res: new THREE.Vector2(), fz: 3, K: 1, N: 48, sd: 0 });
  const halfM = mk('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) c+=min(texture2D(t,v+vec2(x,y)*px*2.).rgb,vec3(6.))*float((2-abs(x))*(2-abs(y)))/16.; gl_FragColor=vec4(c,1.); }', { t: null, px: new THREE.Vector2() });
  const addM = mk('uniform sampler2D t; uniform float w; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb*w,1.); }', { t: null, w: 1 }); addM.blending = THREE.CustomBlending; addM.blendSrc = addM.blendDst = THREE.OneFactor; addM.blendEquation = THREE.AddEquation; addM.transparent = true;
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); };
  const HF = () => ({ type: THREE.HalfFloatType, depthBuffer: false });
  function size(w, h) {
    if (w === W && h === H) return; W = w; H = h; rtM?.dispose(); rtL?.dispose(); mips.forEach(m => { m.a.dispose(); m.b.dispose(); });
    [rtM, rtL] = [4, 0].map(samples => { const q = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); q.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); return q; }); rt = rtM; // rtL: many jittered shutter samples smooth the edges by themselves
    for (const x of [r1, r2, r3, a1, a2]) x?.dispose(); r1 = new THREE.WebGLRenderTarget(w, h, HF()); r2 = new THREE.WebGLRenderTarget(w, h, HF()); r3 = new THREE.WebGLRenderTarget(w, h, HF()); a1 = new THREE.WebGLRenderTarget(w >> 1, h >> 1, HF()); a2 = new THREE.WebGLRenderTarget(w >> 1, h >> 1, HF());
    mips = []; for (let i = 1; i < 7; i++) { const a = Math.max(2, w >> i), b = Math.max(2, h >> i); mips.push({ a: new THREE.WebGLRenderTarget(a, b, HF()), b: new THREE.WebGLRenderTarget(a, b, HF()), w: a, h: b }); }
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); U.res.value.set(w, h);
  }
  // step(scene, cam, k, n): one of n shutter samples (true motion blur); render() finishes the picture from them
  function step(scene, cam, k = 0, n = 1) { rt = n >= 16 ? rtL : rtM;
    cam.aspect = W / H; if (n > 1) { const h2 = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r - .5; }; cam.setViewOffset(W, H, h2(k, 2) * .7, h2(k, 3) * .7, W, H); } else cam.clearViewOffset(); cam.updateProjectionMatrix(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    const ty = Math.tan(cam.fov * Math.PI / 360), dep = m => { m.uniforms.d.value = rt.depthTexture; m.uniforms.near.value = cam.near; m.uniforms.far.value = cam.far; return m.uniforms; };
    let q = dep(aoM); q.tanF.value.set(ty * cam.aspect, ty); q.res.value.set(W >> 1, H >> 1); q.R.value = post.aoR; pass(aoM, a1); q = dep(aoB); q.t.value = a1.texture; q.px.value.set(2 / W, 2 / H); pass(aoB, a2);
    q = dep(lit); q.t.value = rt.texture; q.ao.value = a2.texture; q.A.value = post.ao; q.H.value = post.haze; q.hz.value.fromArray(post.hazeCol); pass(lit, r1); let img = r1.texture;
    if (post.dof > 0 && post.focus > 0) { halfM.uniforms.t.value = img; halfM.uniforms.px.value.set(1 / W, 1 / H); pass(halfM, a1); q = dep(dofM); q.hf.value = a1.texture; q.t.value = img; q.res.value.set(W, H); q.fz.value = post.focus; q.N.value = n > 1 ? Math.max(14, Math.ceil(56 / n)) : 48; q.sd.value = k; q.K.value = post.dof * clamp(.62 / Math.sqrt(post.focus) / ty * .42, .15, 1.1); pass(dofM, r2); img = r2.texture; }
    if (n > 1) { const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(r3); if (!k) { const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(cc, ca); } addM.uniforms.t.value = img; addM.uniforms.w.value = 1 / n; pass(addM, r3); renderer.autoClear = ac; img = r3.texture; }
    return img;
  }
  function render(scene, cam, time = 0, img = step(scene, cam)) {
    cam.clearViewOffset();
    let src = img, sw = W, sh = H; mips.forEach((m, i) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / sw, 1 / sh); down.uniforms.first.value = i ? 0 : 1; pass(down, m.a); src = m.a.texture; sw = m.w; sh = m.h; });
    let acc = mips.at(-1).a.texture; for (let i = mips.length - 2; i >= 0; i--) { up.uniforms.t.value = acc; up.uniforms.b.value = mips[i].a.texture; up.uniforms.px.value.set(1 / mips[i + 1].w, 1 / mips[i + 1].h); pass(up, mips[i].b); acc = mips[i].b.texture; }
    const f = fin.uniforms; f.t.value = img; f.b.value = acc; f.d.value = rt.depthTexture; f.res.value.set(W, H); f.near.value = cam.near; f.far.value = cam.far; f.time.value = time;
    for (const k in POST0) { if (!f[k]) continue; const x = post[k]; if (Array.isArray(x)) f[k].value.fromArray(x); else f[k].value = +x; }
    pass(fin, null); return renderer.domElement;
  }
  return { size, step, render };
}
