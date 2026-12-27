import * as THREE from 'three';
export { THREE };
export const PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const outCubic = t => 1 - Math.pow(1 - clamp(t), 3);
export function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };

/* ---- the tile-grid material: every surface reads as small bevelled cubes ---- */
export function gridMat(o = {}) {
  const { patch, patchAmt = 0, jit = .13, tex, dis, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, ...rest });
  const u = { uPatch: { value: new THREE.Color(patch || '#a5492c') }, uPA: { value: patchAmt }, uJ: { value: jit }, uDis: { value: 0 } }; m.userData.u = u; m.customProgramCacheKey = () => dis ? 'grid-d' : 'grid';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uDis; attribute vec3 cp; varying vec3 vCp; varying vec3 vNo; varying vec3 vTX; varying vec3 vTY; varying vec3 vTZ;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vCp=cp; vNo=normal; mat3 nm=normalMatrix;
      #ifdef USE_INSTANCING
        mat3 im3=mat3(instanceMatrix); nm=nm*mat3(normalize(im3[0]+1e-9),normalize(im3[1]+1e-9),normalize(im3[2]+1e-9));
      #endif
      vTX=nm[0]; vTY=nm[1]; vTZ=nm[2];` + (dis ? `
      #ifdef USE_INSTANCING
      { vec3 ip=instanceMatrix[3].xyz; float h1=fract(sin(dot(floor(ip*20.+.5),vec3(12.9898,78.233,37.719)))*43758.5453), h2=fract(h1*91.7), h3=fract(h1*317.3); float k=clamp(uDis*1.7-.7*(h1*.6+.4*clamp(1.-ip.y*.5,0.,1.)),0.,1.); k=k*k; transformed*=1.-k*.96; transformed+=vec3((h2-.5)*3.4+sin(k*5.+h1*6.)*.5,1.1+h3*2.6,(h1-.5)*2.4)*k/.05; }
      #endif` : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCp; varying vec3 vNo; varying vec3 vTX; varying vec3 vTY; varying vec3 vTZ; uniform vec3 uPatch; uniform float uPA; uniform float uJ;
      float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 aN=abs(vNo); vec3 cell=floor(vCp-vNo*.5+.001); vec3 ff=fract(vCp+.0001)-.5; ff*=1.-step(.5,aN);
      vec3 fw=fwidth(vCp); float fk=1.-smoothstep(.12,.55,max(fw.x,max(fw.y,fw.z)));
      if(uPA>0.){ float n=vn(cell*.085)*.65+vn(cell*.23+7.)*.35; float pk=step(1.-uPA,n); vec3 bc=uPatch;
        float row=floor(cell.y/3.); vec3 q=cell; float al=aN.x>.5?q.z:q.x; float mort=step(2.5,mod(cell.y,3.)+.6)+step(6.4,mod(al+mod(row,2.)*3.,7.)+.5); bc=mix(bc,vec3(.42,.3,.26),clamp(mort,0.,1.)*.7);
        diffuseColor.rgb=mix(diffuseColor.rgb,bc,pk); float edge=step(1.-uPA-.012,n)-pk; diffuseColor.rgb*=1.-.45*edge; }
      diffuseColor.rgb*=1.+uJ*(hh(cell)-.5)*2.*mix(.5,1.,fk);
      float ed=max(abs(ff.x),max(abs(ff.y),abs(ff.z))); float ln=smoothstep(.40,.485,ed);
      diffuseColor.rgb*=1.-.42*ln*fk;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 b=sign(ff)*smoothstep(.27,.47,abs(ff))*.55*fk; normal=normalize(normal+b.x*vTX+b.y*vTY+b.z*vTZ); }`);
  };
  return m;
}
const mc = {}, gc = {};
export const mat = (c, o = {}) => mc[c + JSON.stringify(o)] ||= gridMat({ color: c, ...o });
export const glow = (c, i = 1) => mc['g' + c + i] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
export function mesh(g, m, x, y, z, p, sh = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p && p.add(o); return o; }
export function box(p, w, h, d, c, x, y, z, cs = .1, o) {
  const k = [w, h, d, cs].map(v => v.toFixed(3)).join(); let g = gc[k];
  if (!g) { g = gc[k] = new THREE.BoxGeometry(w, h, d); const a = g.attributes.position.array, n = [w, h, d].map(v => Math.max(1, Math.round(v / cs))), c2 = new Float32Array(a.length); for (let i = 0; i < a.length; i++) c2[i] = (a[i] / [w, h, d][i % 3] + .5) * n[i % 3]; g.setAttribute('cp', new THREE.BufferAttribute(c2, 3)); }
  return mesh(g, typeof c === 'string' ? mat(c, o) : c, x, y, z, p);
}
export const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p && p.add(g); return g; };
const unit = new THREE.BoxGeometry(1, 1, 1); { const a = unit.attributes.position.array; unit.setAttribute('cp', new THREE.BufferAttribute(Float32Array.from(a, v => v + .5), 3)); }
const col = {}; const C = c => col[c] ||= new THREE.Color(c);
const voxMat = gridMat({ color: '#ffffff', jit: 0, roughness: .55 });
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), CC = new THREE.Color();
/* sculpt any shape out of cubes: fn(x,y,z,ix,iy,iz) -> colour | null */
export function vox(p, vs, b, fn, x = 0, y = 0, z = 0, o = {}) {
  const [x0, x1, y0, y1, z0, z1] = b.map(v => Math.round(v / vs)), nx = x1 - x0 + 2, ny = y1 - y0 + 2, nz = z1 - z0 + 2, a = new Array(nx * ny * nz), I = (i, j, k) => (i + 1) + nx * ((j + 1) + ny * (k + 1));
  for (let k = 0; k < z1 - z0; k++) for (let j = 0; j < y1 - y0; j++) for (let i = 0; i < x1 - x0; i++) { const c = fn((i + x0 + .5) * vs, (j + y0 + .5) * vs, (k + z0 + .5) * vs, i + x0, j + y0, k + z0); if (c) a[I(i, j, k)] = c; }
  const L = []; for (let k = 0; k < z1 - z0; k++) for (let j = 0; j < y1 - y0; j++) for (let i = 0; i < x1 - x0; i++) { const n = I(i, j, k); if (a[n] && !(a[n - 1] && a[n + 1] && a[n - nx] && a[n + nx] && a[n - nx * ny] && a[n + nx * ny])) L.push([i + x0, j + y0, k + z0, a[n]]); }
  const im = new THREE.InstancedMesh(unit, o.mat || voxMat, L.length); im.castShadow = o.shadow !== false; im.receiveShadow = true;
  L.forEach(([i, j, k, c], n) => { im.setMatrixAt(n, M.makeScale(vs, vs, vs).setPosition((i + .5) * vs, (j + .5) * vs, (k + .5) * vs)); im.setColorAt(n, CC.copy(C(c)).multiplyScalar(.9 + .2 * h3(i, j, k))); });
  im.position.set(x, y, z); im.frustumCulled = false; p && p.add(im); return im;
}
export const rb = (x, y, z, a, b, c, r) => { const X = Math.max(Math.abs(x) - a + r, 0), Y = Math.max(Math.abs(y) - b + r, 0), Z = Math.max(Math.abs(z) - c + r, 0); return X * X + Y * Y + Z * Z < r * r; };

export function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export const sky = st => canvasTex(16, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); st.forEach(([o, c]) => l.addColorStop(o, c)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
let gt; const glowTex = () => gt ||= canvasTex(128, 128, g => { const l = g.createRadialGradient(64, 64, 0, 64, 64, 64); l.addColorStop(0, 'rgba(255,255,255,1)'); l.addColorStop(.25, 'rgba(255,255,255,.42)'); l.addColorStop(.6, 'rgba(255,255,255,.08)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 128, 128); });
export function halo(p, s, color, op, x, y, z) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); m.position.set(x, y, z); p && p.add(m); return m; }
/* floating square motes */
export function motes(p, n, b, color, size, seed = 5, i = 1) {
  const r = rng(seed), g = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glow(color, i), n), a = [...Array(n)].map(() => [r(), r(), r(), .4 + r(), r() * 9]); g.frustumCulled = false; p.add(g);
  return t => { a.forEach((o, k) => { E.set(t * o[3] + o[4], t * o[3], 0); g.setMatrixAt(k, M.compose(V.set(b[0] + b[3] * ((o[0] + t * .015 * o[3]) % 1) + Math.sin(t * o[3] + o[4]) * .15, b[1] + b[4] * ((o[1] + 1 + t * .012 * o[3]) % 1), b[2] + b[5] * o[2]), Q.setFromEuler(E), S.setScalar(size * (.4 + o[3] * .6) * (.6 + .4 * Math.sin(t * 2 * o[3] + o[4]))))); }); g.instanceMatrix.needsUpdate = true; };
}

/* ---- people ---- */
const EX = {
  smile: { m: [[-7, 1], [-7, 0], [-6, 2]] }, happy: { m: [[-6, 0], [-6, 1], [-6, 2], [-7, 0], [-7, 1], [-7, 2], [-8, 0], [-8, 1]], open: 1, brow: 1 },
  sad: { m: [[-7, 0], [-7, 1], [-8, 2]], sadB: 1 }, cry: { m: [[-7, 0], [-7, 1], [-8, 2]], sadB: 1, closed: 1 }, proud: { m: [[-7, 0], [-7, 1]] }, soft: { m: [[-7, 0], [-7, 1], [-6, 2]], sadB: 1 }
};
function headFn(o, ex) {
  const sk = o.skin || '#d09a68', sk2 = o.skin2 || '#c48c5a', hair = '#2a1a1c', hair2 = '#3a2526', X = EX[ex], gz = o.gaze || 0;
  return (x, y, z, ix, iy, iz) => {
    const cy = y - .62, ax = ix >= 0 ? ix : -ix - 1, jy = Math.round(cy / .05 - .5), inH = rb(x, cy, z, .56, .56, .52, .36), shell = rb(x, cy - .03, z + .03, .645, .64, .6, .40);
    const rn = h3(Math.floor(ix / 2), 3, Math.floor(iz / 2));
    if (o.hat === 'beret') { const bx = x - .12, by = cy - .52 + x * .12; if ((bx * bx) / .56 + (by * by) / .045 + (z * z) / .5 < 1) return h3(ix, iy, iz) > .5 ? '#7d2226' : '#8c2a2c'; if (rb(x, cy - .37, z, .6, .07, .56, .05)) return '#2a1512'; if (iz >= 10 && ax === 4 && ix > 0 && jy >= 8 && jy <= 11) return '#ffc648'; }
    if (o.hood) { const hs = rb(x, cy + .02, z + .06, .72, .72, .66, .42), open = z > .12 && Math.abs(x) < .54 && cy < .46 && cy > -.6; if (hs && !inH && !(open)) return h3(ix, iy, iz) > .7 ? o.hood2 || o.hood : o.hood; if (!inH) return null; }
    if (o.hat === 'pagdi') { const ty = cy - .5; if ((x * x) / .56 + (ty * ty) / .13 + (z * z) / .5 < 1 && cy > .24 + (z > 0 ? Math.max(0, .16 - Math.abs(x) * .5) : 0)) { const w = Math.floor((iy + Math.abs(ix) * .7) / 2) % 2; return w ? o.hatC : o.hatC2; } }
    if (o.beard && z > -.2 && cy < -.16 && rb(x, cy + .06, z - .03, .61, .6, .57, .36) && !(ax < 3 && jy >= -7 && jy <= -5) && (cy < -.3 || Math.abs(x) > .4)) return h3(ix, iy, iz) > .6 ? '#33201c' : '#22140f';
    if (inH) {
      if (z > .1 && ax < 11) {
        const side = ix >= 0 ? 1 : -1;
        if (X.closed) { if ((jy === -1 && ax >= 3 && ax <= 6) || (jy === 0 && (ax === 2 || ax === 7))) return '#231313'; }
        else if (ax >= 2 && ax <= 6 && jy >= -3 && jy <= 3) { const lx = (ax - 4) * side - gz; if (Math.abs(lx) <= 1 && jy >= -2 && jy <= 2) return jy === 1 && lx === 0 ? '#ffffff' : jy <= -1 && lx === 0 ? '#5b3320' : '#170d10'; return '#fbf3ea'; }
        const by = X.sadB ? 6 - (ax >= 5 ? 1 : 0) : X.brow ? 6 : 5; if (jy === by && ax >= 2 && ax <= 7) return '#231313';
        if (o.lashes && jy === 4 && ax >= 2 && ax <= 7) return '#231313';
        if (o.bindi && ax === 0 && (jy === 7 || jy === 8)) return '#e0202c';
        for (const [my, mx] of X.m) if (jy === my && ax === mx) return X.open ? (jy === -8 ? '#e0665a' : '#5a1a18') : o.lips || '#6b2d20';
        if (o.stache && ((jy === -5 && ax <= 4) || (jy === -4 && ax >= 0 && ax <= 3) || (jy === -6 && ax >= 4 && ax <= 5))) return '#1c1012';
        if (ax === 0 && (jy === -3 || jy === -2)) return '#9c5830';
        if (jy >= -6 && jy <= -5 && ax >= 6 && ax <= 8) return '#c96f4c';
      }
      return h3(ix, iy, iz) > .75 ? sk2 : sk;
    }
    if (!o.hood && (!o.hat || cy < .32)) {
      const back = z < -.1 - cy * .1, top = cy > .27 + .05 * rn;
      if (shell && (top || (back && cy > -.45) || (Math.abs(x) > .5 && z < .16 && cy > (o.lashes ? -.35 : .0)))) { if (o.hat && cy > .3) return null; if (o.sindoor && ax === 0 && z > 0) return '#c2272d'; return h3(ix, Math.floor(iy / 2), iz) > .6 ? hair2 : hair; }
      if (!o.hat && !o.lashes && cy > .5 && rb(x - .1, cy - .66, z - .1, .34, .13 * (.5 + rn), .34, .1)) return hair;
    }
    if (o.lashes) { const dx = x, dy = cy - .28, dz = z + .72; if (dx * dx + dy * dy + dz * dz < .085) return hair; if (Math.abs(Math.abs(x) - .6) < .05 && Math.abs(cy + .28) < .08 && Math.abs(z) < .06) return '#f3b22e'; }
    if (rb(Math.abs(x) - .58, cy + .05, z, .08, .13, .1, .05)) return sk2;
    return null;
  };
}
const camo = (x, y, z) => { const n = h3(Math.floor(x / 3), Math.floor(y / 3), Math.floor(z / 3)), m = h3(Math.floor(x / 5) + 9, Math.floor(y / 4), Math.floor(z / 5)); return m > .72 ? '#43491f' : n > .72 ? '#8b7a48' : n < .18 ? '#352f18' : '#666a34'; };
export function makeChar(o) {
  const root = new THREE.Group(), body = grp(root), vs = .05, legH = .95, sh = legH + .93, sk = o.skin || '#d09a68', cl = o.camo ? (x, y, z, i, j, k) => camo(i, j, k) : () => o.shirt, pc = o.camo ? cl : () => o.pants;
  const legs = [], arms = [];
  if (o.saree) vox(body, vs, [-.8, .8, 0, 2, -.6, .6], (x, y, z, i, j, k) => {
    const r = y < .95 ? lerp(.72, .42, Math.pow(y / .95, .7)) : 0, fold = .025 * Math.sin(Math.atan2(z, x) * 14);
    if (y < .95) { if (x * x + z * z * 1.5 > (r + fold) ** 2) return null; return j < 2 || j === 5 ? (o.border || '#f0ae2c') : o.saree; }
    if (!rb(x, y - 1.45, z, .43, .52, .26, .15)) return null; const s = x * .9 + (y - 1.45); if (z > -.05 && s > -.42 && s < .28) return Math.abs(s + .42) < .07 || Math.abs(s - .28) < .07 ? (o.border || '#f0ae2c') : o.saree; return y < 1.12 ? sk : o.blouse;
  });
  else {
    vox(body, vs, [-.5, .5, legH - .05, 2.05, -.35, .35], (x, y, z, i, j, k) => {
      if (!rb(x, y - 1.45, z, .46, .54, .28, .16)) return null; const ax = i >= 0 ? i : -i - 1;
      if (o.camo) { if (y < 1.07) return z > .2 && ax < 3 ? '#e2ab3a' : '#33200f'; if (z > .2) { if (ax === 0) return '#3d4220'; if (y > 1.45 && y < 1.7 && ax >= 3 && ax <= 7) return y > 1.6 ? '#4c5024' : '#737738'; if (y > 1.75 && y < 1.82 && i >= 3 && i <= 7) return ['#d0342c', '#f5c542', '#f3efe2', '#3f8f4a', '#d0342c'][i - 3]; if (y > 1.72 && y < 1.85 && i <= -3 && i >= -7) return '#1f150d'; } return camo(i, j, k); }
      if (z > .2) { const sx = ax, sy = Math.round((y - 1.48) / .05); if (o.star && ((sy === 0 && sx <= 3) || (sy === 1 && sx <= 1) || (sy === 2 && sx === 0) || (sy === -1 && sx <= 2) || (sy === -2 && sx >= 1 && sx <= 2))) return o.star; }
      if (y > 1.9) return o.collar || o.shirt; if (o.stripe && (j % 8 < 2)) return o.stripe; return o.shirt;
    });
    for (const s of [-1, 1]) {
      const hip = grp(body, s * .23, legH, 0), knee = grp(hip, 0, -.45, 0);
      vox(hip, vs, [-.25, .25, -.55, .1, -.25, .25], (x, y, z, i, j, k) => rb(x, y + .2, z, .205, .3, .22, .08) ? pc(x, y, z, i, j, k) : null);
      vox(knee, vs, [-.25, .25, -.55, .1, -.25, .35], (x, y, z, i, j, k) => y < -.33 ? (rb(x, y + .42, z - .05, .22, .1, .29, .07) ? o.boots : null) : rb(x, y + .17, z, .18, .24, .2, .07) ? (o.shorts ? sk : y < -.2 && o.camo ? o.boots : pc(x, y, z, i, j, k)) : null);
      legs.push({ hip, knee });
    }
  }
  for (const s of [-1, 1]) {
    const up = grp(body, s * .56, sh, 0), lo = grp(up, 0, -.42, 0), sc = o.saree ? () => o.blouse : cl;
    vox(up, vs, [-.2, .2, -.5, .15, -.2, .2], (x, y, z, i, j, k) => rb(x, y + .18, z, .165, .3, .175, .11) ? (o.long || y > -.3 ? sc(x, y, z, i, j, k) : sk) : null);
    vox(lo, vs, [-.2, .2, -.58, .12, -.2, .2], (x, y, z, i, j, k) => y < -.34 ? (rb(x, y + .43, z, .13, .13, .15, .08) ? sk : null) : rb(x, y + .13, z, .145, .24, .155, .09) ? (o.long ? sc(x, y, z, i, j, k) : o.saree && j === -5 ? (o.border || '#f0ae2c') : sk) : null);
    if (o.camo) box(up, .34, .06, .3, '#7d2226', 0, .13, 0, .05);
    arms.push({ up, lo });
  }
  const head = grp(body, 0, legH + 1.0, 0); head.scale.setScalar(o.head || 1); const heads = {}, tears = [];
  const face = k => { if (!heads[k]) heads[k] = vox(head, .05, [-.8, .8, -.1, 1.55, -1.1, .8], headFn(o, k)); for (const q in heads) heads[q].visible = q === k; };
  face(o.face || 'smile');
  const tear = n => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) mesh(new THREE.BoxGeometry(.07, .1, .05), glow('#8fd4ff', 1.1), s * .24, .5 - i * .13, .56, head, false); };
  // a* = [swing x, spread z, elbow x]
  const pose = p => { [['aL', 0, -1], ['aR', 1, 1]].forEach(([k, i, s]) => { const a = p[k]; if (!a) return; arms[i].up.rotation.set(a[0], 0, s * a[1]); arms[i].lo.rotation.x = a[2] || 0; }); if (p.head) head.rotation.set(...p.head); if (p.body) body.rotation.set(...p.body); if (p.walk !== undefined && legs[0]) { const w = Math.sin(p.walk); legs[0].hip.rotation.x = -w * .55; legs[1].hip.rotation.x = w * .55; legs[0].knee.rotation.x = Math.max(0, w) * .5; legs[1].knee.rotation.x = Math.max(0, -w) * .5; } };
  root.scale.setScalar(o.scale || 1);
  return { root, body, head, arms, legs, face, tear, pose };
}
