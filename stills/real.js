// Realistic still renderer: many jittered passes (soft sun, sky light through the windows, lens blur), then a thin outline on named parts.
import * as THREE from 'three';
export const W = 1080, H = 1920;
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
export const ANISO = R.capabilities.getMaxAnisotropy();
const rt = (type, depth, w = W, h = H) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
const one = rt(THREE.HalfFloatType, true), sum = rt(THREE.FloatType, false), mask = rt(THREE.UnsignedByteType, true), blA = rt(THREE.HalfFloatType, false, W / 4, H / 4), blB = rt(THREE.HalfFloatType, false, W / 4, H / 4);
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsS = new THREE.Scene(); quad.frustumCulled = false; fsS.add(quad);
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sm = (fs, u, x = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false, ...x });
const add = sm('uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(12.))*k,1.);}', { t: { value: one.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
const blur = sm('uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-10;i<=10;i++){float g=exp(-float(i*i)/40.);vec3 s=texture2D(t,v+d*float(i)).rgb;c+=max(s-th,0.)*g;w+=g;}gl_FragColor=vec4(c/w,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } });
const fin = sm(`uniform sampler2D t,b,m;uniform float e,ol;uniform vec3 oc;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=(texture2D(t,v).rgb+texture2D(b,v).rgb*.35)*e;c=aces(c*.82);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.22);
vec2 q=v-.5;c*=1.-.35*dot(q,q);
if(ol>0.){float a=texture2D(m,v).r;vec2 px=vec2(1./1080.,1./1920.);float r1=0.,r2=0.;for(int i=0;i<24;i++){float an=float(i)*.2618;vec2 d=vec2(cos(an),sin(an))*px;r1=max(r1,texture2D(m,v+d*4.5).r);r1=max(r1,texture2D(m,v+d*2.5).r);r2+=texture2D(m,v+d*9.).r+texture2D(m,v+d*15.).r;}
float edge=clamp(r1-a,0.,1.);float g=clamp(r2/48.,0.,1.)*(1.-a);c=mix(c,oc,g*.45*ol);c=mix(c,oc,edge*ol);}
gl_FragColor=vec4(c,1.);}`, { t: { value: sum.texture }, b: { value: blB.texture }, m: { value: mask.texture }, e: { value: 1 }, ol: { value: 0 }, oc: { value: new THREE.Vector3(1, .83, .16) } });
const pass = (mat, target) => { quad.material = mat; R.setRenderTarget(target); R.render(fsS, fsCam); };
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const black = new THREE.MeshBasicMaterial({ color: 0, fog: false, side: THREE.DoubleSide }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, side: THREE.DoubleSide });

// def(S) builds the scene and returns {cam, look, fov, cap, hi:[objects], sun:{dir,int,col,at,box}, sky:{int,col,front}, env:{pos,int}, exp, focus, ap, n}
export async function shootReal(def) {
  const S = new THREE.Scene(), o = def(S), cam = new THREE.PerspectiveCamera(o.fov || 50, W / H, o.near || .03, o.far || 9000);
  const at = new THREE.Vector3(...(o.sun.at || [0, 0, 0])), sd = new THREE.Vector3(...o.sun.dir).normalize(), box = o.sun.box || 3;
  const mk = (c, i, sz) => { const l = new THREE.DirectionalLight(c, i); l.castShadow = true; l.shadow.mapSize.set(sz, sz); Object.assign(l.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: .1, far: box * 6 }); l.shadow.bias = o.bias ?? -.0004; l.shadow.normalBias = box * (o.nb ?? .0011); l.target.position.copy(at); S.add(l, l.target); return l; };
  const sun = mk(o.sun.col || '#fff0d6', o.sun.int ?? 4, 2048), sky = mk(o.sky?.col || '#cfe2f5', 0, 1024);
  sun.position.copy(at).addScaledVector(sd, box * 3); sky.position.copy(at).add(new THREE.Vector3(0, box * 3, 0));
  S.updateMatrixWorld(true);
  // light bounced around the room: photograph the scene from inside, use it as the reflection and fill light, twice
  const e = o.env || {}, pm = new THREE.PMREMGenerator(R); S.environmentIntensity = 1; sky.intensity = o.sky?.int ?? 2; sky.position.copy(at).add(new THREE.Vector3(0, box * 1.4, -box * 2.4));
  const amb = new THREE.AmbientLight('#dfe8f2', .5); S.add(amb); let prev; const hide = e.hide || []; hide.forEach(x => x.visible = false);
  for (let k = 0; k < 2; k++) { S.position.set(...(e.pos || [0, 1, 1])).negate(); S.updateMatrixWorld(true); const p = pm.fromScene(S, 0, .03, o.far || 9000); S.position.set(0, 0, 0); S.updateMatrixWorld(true); S.environment = p.texture; prev?.dispose(); prev = p; amb.intensity = 0; }
  hide.forEach(x => x.visible = true); S.environmentIntensity = e.int ?? 1; S.remove(amb);
  const n = window.FAST || o.n || 56, eye = new THREE.Vector3(...o.cam), look = new THREE.Vector3(...o.look), fd = o.focus ?? eye.distanceTo(look), ap = o.ap ?? 0;
  const F = look.clone().sub(eye).normalize(), X = F.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), Y = X.clone().cross(F), fp = eye.clone().addScaledVector(F, fd), t1 = new THREE.Vector3(1, 0, 0).cross(sd).normalize(), t2 = sd.clone().cross(t1);
  add.uniforms.k.value = 1 / n; R.setRenderTarget(sum); R.setClearColor(0, 1); R.clear();
  for (let i = 1; i <= n; i++) {
    const a = hal(i, 2), b = hal(i, 3), c = hal(i, 5), d = hal(i, 7), f = hal(i, 11), g = hal(i, 13);
    cam.setViewOffset(W, H, a - .5, b - .5, W, H); const q = Math.sqrt(c) * ap, w = d * 6.283; cam.position.copy(eye).addScaledVector(X, Math.cos(w) * q).addScaledVector(Y, Math.sin(w) * q); cam.up.set(Math.sin(o.roll || 0), Math.cos(o.roll || 0), 0); cam.lookAt(fp);
    const sr = Math.sqrt(f) * (o.sun.soft ?? .035), sw = g * 6.283; sun.position.copy(at).addScaledVector(sd.clone().addScaledVector(t1, Math.cos(sw) * sr).addScaledVector(t2, Math.sin(sw) * sr), box * 3);
    const up = .06 + .94 * g, ph = (f * 2 - 1) * Math.PI * (o.sky?.front ? .72 : 1), hr = Math.sqrt(1 - up * up); sky.position.copy(at).add(new THREE.Vector3(Math.sin(ph) * hr, up, -Math.cos(ph) * hr).multiplyScalar(box * 3));
    R.setRenderTarget(one); R.setClearColor(0, 1); R.render(S, cam); R.autoClear = false; pass(add, sum); R.autoClear = true;
    if (i % 8 === 0) { R.getContext().finish(); await new Promise(r => setTimeout(r)); }
  }
  blur.uniforms.t.value = sum.texture; blur.uniforms.d.value.set(3 / W, 0); blur.uniforms.th.value = .95 / (o.exp ?? 1); pass(blur, blA); blur.uniforms.t.value = blA.texture; blur.uniforms.d.value.set(0, 3 / H); blur.uniforms.th.value = 0; pass(blur, blB);
  const hi = (o.hi || []).filter(Boolean); fin.uniforms.ol.value = hi.length ? (o.ol ?? .95) : 0;
  if (hi.length) { // white where the named part is visible, black for everything in front of it
    cam.clearViewOffset(); cam.position.copy(eye); cam.lookAt(fp); const set = new Set(); hi.forEach(h => h.traverse(x => set.add(x))); const back = [];
    S.traverse(x => { if (x.isMesh || x.isSprite || x.isLine || x.isPoints) { back.push([x, x.material, x.visible]); if (set.has(x)) x.material = white; else if (x.isSprite || x.isPoints || (x.material.transparent && !x.userData.solid)) x.visible = false; else x.material = black; } });
    const en = S.background; S.background = null; R.shadowMap.autoUpdate = false; R.setRenderTarget(mask); R.setClearColor(0, 1); R.clear(); R.render(S, cam); R.shadowMap.autoUpdate = true; S.background = en; back.forEach(([x, m, vis]) => { x.material = m; x.visible = vis; });
  }
  fin.uniforms.e.value = o.exp ?? 1; pass(fin, null);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(R.domElement, 0, 0);
  if (o.cap) { g.font = "900 66px 'BS Black'"; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = '#111'; g.fillStyle = '#fff'; const y = o.capY || 1475; g.strokeText(o.cap, W / 2, y); g.fillText(o.cap, W / 2, y); }
  prev?.dispose(); pm.dispose(); sun.dispose(); sky.dispose();
  S.traverse(x => { if (x.geometry) x.geometry.dispose(); const m = x.material; if (m) [].concat(m).forEach(y => { y.map?.dispose(); y.bumpMap?.dispose(); y.dispose(); }); });
  return cv.toDataURL('image/jpeg', .93);
}
