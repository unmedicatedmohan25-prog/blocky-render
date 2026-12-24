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

// toon({color, shade, rim, emissive, map, side, ...}) : 3-step cel shading. shade = tint multiplied into the shadow side.
export function toon(o = {}) {
  const { shade = '#a79be0', rim = 1, ...p } = o;
  const m = new THREE.MeshToonMaterial({ gradientMap: ramp, ...p });
  const uShade = { value: new THREE.Color(shade) }, uRimK = { value: rim };
  m.userData = { uShade, uRimK };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uShade, uRimK, uRim: U.rim, uRimDir: U.rimDir, uRimAmt: U.rimAmt });
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 uShade,uRim,uRimDir; uniform float uRimK,uRimAmt;\nvoid main() {')
      .replace('#include <opaque_fragment>', `
        outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse * uShade + totalEmissiveRadiance;
        { vec3 rd = normalize((viewMatrix * vec4(uRimDir, 0.)).xyz);
          float f = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
          float r = smoothstep(.62, .68, f) * smoothstep(.0, .25, dot(normal, rd));
          outgoingLight += uRim * r * uRimK * uRimAmt; }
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
export function outline(mesh, px = 5, color = '#0b0714') {
  smoothNormals(mesh.geometry); let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, inkMat(px, color)); o.bindMode = mesh.bindMode; o.bind(mesh.skeleton, mesh.bindMatrix); }
  else o = new THREE.Mesh(mesh.geometry, inkMat(px, color));
  o.frustumCulled = mesh.frustumCulled = false; o.userData.ink = true; o.castShadow = false; mesh.add(o); return mesh;
}
export function mesh(geo, mat, ink = 5, parent) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (ink) outline(m, ink); if (parent) parent.add(m); return m; }

// ---------- stage ----------
export function makeStage() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1030');
  const cam = new THREE.PerspectiveCamera(40, 9 / 16, .05, 400);
  const key = new THREE.DirectionalLight('#ffe9dc', 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: .5, far: 40 }); key.shadow.bias = -.0008; key.shadow.normalBias = .02;
  const hemi = new THREE.HemisphereLight('#8a7cff', '#3a1f3a', 1.5);
  const flash = new THREE.PointLight('#66bbff', 0, 14, 1.6); // sword / effect light
  scene.add(key, key.target, hemi, flash);
  const keyDir = V(4, 9, 6), focus = p => { key.target.position.copy(p); key.position.copy(p).add(keyDir); }; focus(V(0, 1, 0)); // keep the shadow box on the action
  return { renderer, scene, cam, key, keyDir, hemi, flash, focus };
}

// ---------- post ----------
// Per-frame look controls: reset automatically before every frame, then set what the shot needs.
export const POST0 = { exposure: 1, bloom: .55, sat: 1.12, contrast: 1.06, tint: [1, 1, 1], vignette: .35, grain: .03, ca: 0, radial: 0, center: [.5, .5], lines: 0, lineColor: [1, 1, 1], lineSeed: 1, flash: 0, flashColor: [1, 1, 1], impact: 0, invert: 0, fade: 0, edge: .8, shake: [0, 0, 0] };
export const post = {}; export const resetPost = () => Object.assign(post, structuredClone(POST0)); resetPost();
const FSQ = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy,0.,1.); }';
export function makePost(renderer) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();
  let rt, mips = [], W = 0, H = 0;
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
      c=mix(c, .75+.25*(1.-exp(-(c-.75)*2.5)), step(.75,c)); // soft shoulder, colours stay flat below it
      c=pow(clamp(c,0.,1.),vec3(1./2.2)); c=(c-.5)*contrast+.5;
      if(lines>.001){ float an=atan(dir.y,dir.x*asp); float n=0.; for(int k=0;k<2;k++){ float cnt=k==0?90.:170.; float id=floor((an/6.28318+.5)*cnt); float fr=fract((an/6.28318+.5)*cnt); float q=h1(id+lineSeed*17.3+float(k)*91.); float st=mix(.24,.62,h1(id*3.1+lineSeed)); n=max(n, step(.55,q)*smoothstep(st,st+.35,r)*(1.-smoothstep(.2,.5,abs(fr-.5)/(.25+r*.6)))); } c=mix(c,lineColor,clamp(n*lines,0.,1.)); }
      if(impact>.001){ float g=dot(c,vec3(.3,.59,.11)); float m=smoothstep(.30,.34,g); m=invert>.5?1.-m:m; c=mix(c,vec3(m),impact); }
      c*=1.-vignette*smoothstep(.45,1.05,length((v-.5)*vec2(1.25,1.))*1.35); c+=(h2(v*res+time*60.)-.5)*grain; c=mix(c,flashColor,flash); c*=1.-fade; gl_FragColor=vec4(c,1.); }`,
    { t: null, b: null, d: null, res: new THREE.Vector2(), center: new THREE.Vector2(), tint: V(), lineColor: V(), flashColor: V(), shake: V(), near: .05, far: 400, time: 0, exposure: 1, bloom: 1, sat: 1, contrast: 1, vignette: 0, grain: 0, ca: 0, radial: 0, lines: 0, lineSeed: 0, flash: 0, impact: 0, invert: 0, fade: 0, edge: 1 });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); };
  const HF = () => ({ type: THREE.HalfFloatType, depthBuffer: false });
  function size(w, h) {
    if (w === W && h === H) return; W = w; H = h; rt?.dispose(); mips.forEach(m => { m.a.dispose(); m.b.dispose(); });
    rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    mips = []; for (let i = 1; i < 7; i++) { const a = Math.max(2, w >> i), b = Math.max(2, h >> i); mips.push({ a: new THREE.WebGLRenderTarget(a, b, HF()), b: new THREE.WebGLRenderTarget(a, b, HF()), w: a, h: b }); }
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); U.res.value.set(w, h);
  }
  function render(scene, cam, time = 0) {
    cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    let src = rt.texture, sw = W, sh = H; mips.forEach((m, i) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / sw, 1 / sh); down.uniforms.first.value = i ? 0 : 1; pass(down, m.a); src = m.a.texture; sw = m.w; sh = m.h; });
    let acc = mips.at(-1).a.texture; for (let i = mips.length - 2; i >= 0; i--) { up.uniforms.t.value = acc; up.uniforms.b.value = mips[i].a.texture; up.uniforms.px.value.set(1 / mips[i + 1].w, 1 / mips[i + 1].h); pass(up, mips[i].b); acc = mips[i].b.texture; }
    const f = fin.uniforms; f.t.value = rt.texture; f.b.value = acc; f.d.value = rt.depthTexture; f.res.value.set(W, H); f.near.value = cam.near; f.far.value = cam.far; f.time.value = time;
    for (const k in POST0) { const x = post[k]; if (Array.isArray(x)) f[k].value.fromArray(x); else f[k].value = +x; }
    pass(fin, null); return renderer.domElement;
  }
  return { size, render };
}
