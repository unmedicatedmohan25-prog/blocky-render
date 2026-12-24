// Talwars. buildSword('veer' | 'kaal') -> { root, setElement(name|null, amount, t?), update(t) }
// Socket space: origin = middle of the grip, +Z = blade, -Y = cutting edge. Blade surface stays within 3.2 cm of the axis (capsule r 1.2 cm + 2 cm).
import { THREE, V, toon, mesh, rng, clamp, lerp, smooth, U } from './core.js';
import { Tubes, Puffs, GN } from './fx_hits.js';
import { DIM } from './rig.js';
const PI2 = Math.PI * 2, Z0 = .078, C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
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

// polished metal on top of the shared toon shading: hard-edged reflections that slide with the view; blade = painted steel pattern
function polish(o, uni, blade, rot) {
  const m = toon(o), old = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    old(s); Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('void main() {', `${blade ? 'attribute vec3 aB; varying vec3 vB;' : ''} varying vec3 vWP,vOP,vNX;\nvoid main() { vNX=mat3(modelMatrix)*vec3(position.x<0.?-1.:1.,0.,0.); vWP=(modelMatrix*vec4(position,1.)).xyz; vOP=position; ${blade ? 'vB=aB;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${blade ? 'varying vec3 vB;' : ''} varying vec3 vWP,vOP,vNX; uniform vec3 uEl; uniform float uElA,uRefl;\n${GN}void main() {`)
      .replace('#include <color_fragment>', blade ? `float id=floor(vB.z+.5); float wav=.20+.045*sin(vB.x*95.)+.05*vn(vec2(vB.x*70.,1.)); vec3 pc=vec3(1.);
        if(id<.5) pc=vB.y<wav?vec3(1.3,1.3,1.27):vec3(.80,.86,1.); else if(id<1.5) pc=vec3(.62,.70,.92); else if(id<2.5) pc=vec3(.30,.35,.58); else if(id<3.5) pc=vec3(.44,.50,.78); else if(id<4.5) pc=vec3(.66,.74,.95); else if(id<5.5) pc=vec3(.9,.95,1.05); else if(id<6.5) pc=vec3(.5,.56,.75); else pc=vec3(.12,.1,.16);
        ${rot ? 'float ru=vn(vec2(vB.x*38.,vB.y*5.))*.65+vn(vec2(vB.x*120.,vB.y*14.))*.35; pc*=.8; if(id<6.5){ if(ru>.56) pc=mix(pc,vec3(.42,.17,.14),.85); if(ru>.68) pc=vec3(.13,.07,.09); if(id<.5&&vB.y<.09) pc=vec3(1.2,1.15,1.15); }' : ''}
        float zz=vB.x-.12; if(id<6.5&&id>.5&&zz>0.&&zz<.055){ float w=abs(fract((zz-.008)/.0127)-.5)*2.; float yy=abs(vB.y-.56); if(zz<.004||(zz>.046&&zz<.050)||(zz>.053)||(zz>.008&&zz<.046&&yy/.2+(1.-w)<.8)) pc=${rot ? 'vec3(.45,.27,.13)' : 'vec3(1.35,.82,.26)'}; }
        diffuseColor.rgb*=pc;` : '')
      .replace('#include <opaque_fragment>', `{ vec3 wn=${blade ? 'normalize(mix(inverseTransformDirection(normal,viewMatrix),normalize(vNX),.93))' : 'inverseTransformDirection(normal,viewMatrix)'}, Vv=normalize(cameraPosition-vWP), R=reflect(-Vv,wn); float ph=${blade ? '(R.y*2.6+R.x*1.7+R.z*1.1)*.8+vB.x*4.6+vB.y*.2+floor(vB.z+.5)*.012' : 'R.y*1.3+R.x*.8'}; float b=fract(ph); float g=step(.60,b)*step(b,.83)+step(.90,b)*step(b,.94); outgoingLight+=diffuseColor.rgb*g*uRefl; float dk=step(.18,b)*step(b,.33); outgoingLight*=1.-.38*dk*min(1.,uRefl);
        outgoingLight=mix(outgoingLight,uEl*(1.+.5*g),uElA*${blade ? '(vB.z<.5?.8:id>1.5&&id<3.5?.2:.45)' : '.12'}); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'polish' + !!blade + !!rot; return m;
}

// flat coloured hull around the blade with a ragged, crawling edge
function halo(g, color, uT, px, bias, freq) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { px, col: { value: color }, res: U.res, t: uT, bias: { value: bias }, fr: freq }, vertexShader: `attribute vec3 onormal; uniform float px,t,bias; uniform vec2 res,fr;\n${GN}void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*onormal); gl_Position=projectionMatrix*mv; float k=clamp(projectionMatrix[1][1]/max(.05,-mv.z)/.7,.3,1.7); float w=.45+1.1*pow(vn(vec2(position.z*fr.x-t*fr.y,sign(position.y)*3.+bias*9e3)),1.6); gl_Position.xy+=normalize(n.xy+1e-5)*min(1.,length(n.xy)*1.6)*px*w*k*2./1920.*vec2(res.y/res.x,1.)*gl_Position.w; gl_Position.z+=bias*gl_Position.w; }`, fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor=vec4(col,1.); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}
const EL = { water: { tint: C('#7fd8ff', 1.05), a: C('#0d49c9'), b: C('#58c9ff', 1.15), fr: [22, 9], px: [15, 7] }, lightning: { tint: C('#cdb4ff', 1.02), a: C('#5a18f0', .95), b: C('#a06bff', 1.05), fr: [60, 60], px: [13, 6] }, fire: { tint: C('#ffc24a', 1.5), a: C('#e2300a', 1.05), b: C('#ffa126', 1.4), fr: [26, 13], px: [20, 9] } };

export function buildSword(kind = 'veer') {
  const K = kind === 'kaal', L = LEN[K ? 'kaal' : 'veer'], S = DIM[K ? 'kaal' : 'veer'].hipY / .93, root = new THREE.Group(), r = rng(K ? 77 : 3);
  const uni = { uEl: { value: C('#fff') }, uElA: { value: 0 }, uRefl: { value: K ? .45 : .75 } }, uH = { ...uni, uRefl: { value: K ? .35 : .9 } };
  const steel = polish({ color: K ? '#8b8fa8' : '#b9c6e6', shade: K ? '#5a4f8a' : '#7f86d0', rim: .7 }, uni, 1, K), brass = polish({ color: K ? '#5d4a3c' : '#d99a36', shade: K ? '#4a3a70' : '#a0557a', rim: .8 }, uH, 0, 0);
  // blade
  const pieces = [], gaps = []; let blades;
  if (!K) blades = [bladePiece(L, F.map(() => Z0), F.map(() => L), 64)];
  else { // six shards with jagged breaks
    const cuts = [.215, .36, .485, .64, .79], zig = cuts.map(() => { const a = (r() - .5) * .05, s = r() < .5 ? 1 : -1; return F.map((f, i) => (f - .5) * a + (i % 2 ? 1 : -1) * s * (.004 + r() * .006)); }), gw = .017; blades = [];
    for (let i = 0; i <= cuts.length; i++) { const a = i ? zig[i - 1].map(z => cuts[i - 1] + gw + z) : F.map(() => Z0), b = i < cuts.length ? zig[i].map(z => cuts[i] - gw + z * .8) : F.map(() => L); blades.push(bladePiece(L, a, b, i === 5 ? 26 : 12)); } gaps.push(...cuts);
  }
  const uT = { value: 0 }, uP1 = { value: 0 }, uP2 = { value: 0 }, uF = { value: new THREE.Vector2(20, 10) }, hA = C('#fff'), hB = C('#fff'), halos = [];
  blades.forEach((g, i) => { const m = mesh(g, steel, K ? 3.4 : 3.2, root); if (K && i) { m.position.set((r() - .5) * .0035, (r() - .5) * .003, 0); m.rotation.set((r() - .5) * .004, 0, (r() - .5) * .09); } for (const [c, px, bi] of [[hA, uP1, 1.2e-4], [hB, uP2, 6e-5]]) { const h = halo(g, c, uT, px, bi, uF); m.add(h); halos.push(h); } pieces.push(m); });
  // hilt: grip (fits a 5 cm fist, long enough for the second hand), quillons, langets, disc pommel
  const zb = -.115 * S - .056, gz = .062;
  { const n = 150, sd = 16, p = [], uv = [], ix = [], turns = Math.round((gz - zb) / .0155); for (let i = 0; i <= n; i++) for (let j = 0; j <= sd; j++) { const z = lerp(zb, gz, i / n), a = j / sd * PI2, w = Math.abs(Math.sin(Math.PI * (i / n * turns + j / sd))), sw = 1 + .1 * Math.sin((i / n) * Math.PI), q = .0014 * Math.sqrt(w); p.push(Math.cos(a) * (.0132 * sw + q), Math.sin(a) * (.0165 * sw + q), z); uv.push(j / sd, i / n * turns); }
    for (let i = 0; i < n; i++) for (let j = 0; j < sd; j++) { const a = i * (sd + 1) + j, b = a + sd + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), col = K ? ['#3a2430', '#1a1018', '#6b4a35', '#54323c'] : ['#a8321f', '#5c1420', '#f0b64a', '#d2553a']; x.fillStyle = col[0]; x.fillRect(0, 0, 64, 64); // diagonal cord, tiles both ways
    for (const [o, w, k] of [[0, 15, 1], [32, 9, 3], [0, 5, 2]]) { x.strokeStyle = col[k]; x.lineWidth = w * .75; for (let d = -128; d <= 128; d += 64) { x.beginPath(); x.moveTo(-32, d - 32 + o); x.lineTo(96, d + 96 + o); x.stroke(); } }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; mesh(g, toon({ map: tx, shade: '#7a5aa8', rim: .6 }), 3, root); }
  const hilt = [], q = lathe([[-.062, 0], [-.0605, .0055], [-.056, .0088], [-.0505, .0088], [-.046, .0055], [-.038, .0048], [-.018, .0072], [-.010, .0115], [.010, .0115], [.018, .0072], [.038, .0048], [.046, .0055], [.0505, .0088], [.056, .0088], [.0605, .0055], [.062, 0]], 14); q.rotateX(Math.PI / 2).translate(0, 0, gz + .009); hilt.push(q);
  const sh = new THREE.Shape(); sh.moveTo(.0135, 0); sh.lineTo(.0135, .016); sh.quadraticCurveTo(.0125, .034, 0, .054); sh.quadraticCurveTo(-.0125, .034, -.0135, .016); sh.lineTo(-.0135, 0); // langets: shape x -> Y, y -> Z, depth -> X
  for (const x of [.0055, -.0077]) hilt.push(new THREE.ExtrudeGeometry(sh, { depth: .0022, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 1, curveSegments: 6 }).applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0))).translate(x, 0, gz + .008));
  hilt.push(lathe([[gz - .009, 0], [gz - .009, .0175], [gz - .006, .0195], [gz - .002, .0195], [gz + .002, .0165], [gz + .002, 0]], 18), lathe([[zb - .001, 0], [zb - .001, .0165], [zb + .003, .019], [zb + .006, .019], [zb + .009, .0165], [zb + .009, 0]], 18));
  hilt.push(lathe([[-.043, 0], [-.041, .0035], [-.034, .0055], [-.031, .0045], [-.028, .010], [-.022, .0155], [-.0165, .018], [-.0155, .031], [-.0135, .0365], [-.0095, .0385], [-.0065, .0365], [-.0055, .031], [-.002, .018], [.003, .0145], [.003, 0]], 28).rotateX(-.12).translate(0, 0, zb));
  mesh(merge(hilt), brass, 3.2, root);

  // broken blade: red ember core and curling black smoke in every gap
  let core, curl, puffs; const cl = [];
  if (K) { core = new Tubes(gaps.length * 2, 6, 4, [{ px: 2.4, color: C('#c4081c', 1.2) }, { color: C('#ff4a3a', 1.7), lit: C('#ffb09a', 2), front: 1 }]); puffs = new Puffs(gaps.length * 4, [C('#4a0a18'), C('#0f0a16'), C('#241a30')], 2.6, 4); root.add(puffs.group); curl = new Tubes(gaps.length * 5, 22, 7, [{ px: 4.2, color: C('#0b0714') }, { px: 2, color: C('#d3142a', 1.05) }, { color: '#08050d', lit: '#2b1f38', front: 1 }]); root.add(core.group, curl.group); gaps.forEach((z, g) => { for (let i = 0; i < 5; i++) cl.push({ z, g, a: i / 5 * PI2 + r(), s: r() < .5 ? 1 : -1, R: .02 + r() * .014, w: .005 + r() * .003, tr: i > 1, sp: 1.6 + r() * 1.6, l: r() }); }); }
  // elements
  const E = {}, fxG = new THREE.Group(); root.add(fxG); let el = null, amt = 0, T = 0; const axis = z => { const a = profile(z, L); return (a.top + a.bot) / 2; };
  const make = {
    water() { const o = new Tubes(16, 26, 6, [{ px: 4, color: '#071a4a' }, { color: '#0f55d8' }, { mul: .74, color: C('#3fb4ff', 1.05), lit: C('#e8fbff', 1.45), front: 1 }]), q = Array.from({ length: 12 }, () => [r(), r(), r(), r()]);
      o.up = (t, k) => { for (let i = 0; i < 4; i++) { const p = [], w = []; for (let j = 0; j < 26; j++) { const s = j / 25, z = lerp(.1, L + .05, s), an = i * PI2 / 4 + s * 11 - t * 11, R = (.026 + .012 * Math.sin(s * 9 + i * 2 - t * 6)) * (.5 + .5 * k) * (1 - .55 * smooth(.85, 1, s)); p.push(V(Math.cos(an) * R * .8, axis(z) + Math.sin(an) * R * 1.35, z)); w.push(j % 25 ? .0078 * k * Math.sqrt(Math.sin(Math.PI * s)) * (.65 + .5 * Math.sin(s * 17 + i * 3 - t * 8)) : 0); } o.set(i, p, w); }
        q.forEach((d, i) => { const f = (d[0] + t * (1.2 + d[1])) % 1, z = lerp(.2, L, d[2]) - f * .1, an = d[3] * PI2, R = .035 + f * .075, c = V(Math.cos(an) * R * .7, axis(z) + Math.sin(an) * R, z), s = .0085 * k * Math.sin(Math.PI * f) * (.5 + d[1]), p = [], w = []; for (let j = 0; j < 26; j++) { const e = j / 25; p.push(c.clone().add(V(0, 0, (e - .35) * s * 3.4))); w.push(s * Math.sqrt(Math.max(0, 1 - Math.pow(e * 2 - 1, 2))) * (1 - e * .55)); } o.set(4 + i, p, w); }); o.done(); }; return o; },
    lightning() { const o = new Tubes(12, 12, 4, [{ px: 6.5, color: C('#4a12d8') }, { px: 2.8, color: C('#a878ff', 1.1) }, { color: C('#fff', 1.55), front: 1 }]);
      o.up = (t, k) => { const q = rng(Math.floor(t * 15 + 1e-4) * 13 + 5); for (let i = 0; i < 12; i++) { const long = i < 5, z0 = long ? lerp(.09, .4, q()) : lerp(.15, L, q()), ln = long ? .3 + q() * .4 : .07 + q() * .1, dr = q() * PI2, p = [], w = []; for (let j = 0; j < 12; j++) { const s = j / 11, z = Math.min(z0 + ln * s, L + .05), an = dr + (q() - .5) * 1.5, R = long ? .012 + q() * .034 : .01 + s * (.06 + .03 * q()); p.push(V(Math.cos(an) * R * .75, axis(z) + Math.sin(an) * R, z)); w.push(j % 11 ? (long ? .0034 * Math.pow(Math.sin(Math.PI * s), .4) : .0026 * (1 - s)) * k : 0); } o.set(i, p, w); } o.done(); }; return o; },
    fire() { const N = 26, q = Array.from({ length: N }, (_, i) => [(i + r()) / N, r(), r(), r()]), o = new Tubes(N, 9, 6, [{ px: 4.5, color: C('#8c0f12') }, { color: C('#ff4a12', 1.15) }, { mul: .72, color: C('#ff9a1e', 1.35) }, { mul: .42, color: C('#ffe07a', 1.8), front: 1 }]);
      o.up = (t, k) => { q.forEach((d, i) => { const f = (d[1] + t * (2 + d[2] * 1.4)) % 1, big = Math.sin(Math.PI * Math.pow(f, .7)), z = lerp(.1, L - .01, d[0]) + f * .05, up = i % 4 ? 1 : -.45, ln = (.075 + .085 * d[3]) * k * big * (i % 4 ? 1 : .6), sx = (d[2] - .5) * .5, p = [], w = [], y0 = axis(z); for (let j = 0; j < 9; j++) { const s = j / 8; p.push(V(sx * ln * s + Math.sin(s * 5 + t * 14 + i) * .006 * s, y0 + up * ln * s * .95, z - ln * .55 * s * s + ln * .25 * Math.sin(s * 3.4 + i * 1.3 - t * 9) * s)); w.push(j % 8 ? .0165 * k * big * Math.pow(Math.sin(Math.PI * (.16 + s * .84)), .9) : 0); } o.set(i, p, w); }); o.done(); }; return o; },
  };
  const need = n => { if (!E[n]) { E[n] = make[n](); fxG.add(E[n].group); } return E[n]; };

  function update(t = T) {
    T = t; uT.value = t;
    if (K) { gaps.forEach((z, g) => { for (let s = 0; s < 2; s++) { const q = rng(g * 7 + s * 3 + Math.floor(t * 12 + 1e-4) * 31 + 2), p = [], w = []; for (let j = 0; j < 6; j++) { const u = j / 5; p.push(V((q() - .5) * .005, axis(z) + (s ? .006 : -.007) + (q() - .5) * .012, z + (u - .5) * .062)); w.push(j % 5 ? .0032 + q() * .002 : 0); } core.set(g * 2 + s, p, w); } }); core.done();
      gaps.forEach((z, g) => { for (let i = 0; i < 4; i++) { const h = i * .25 + g * .137, f = (h + t * .8) % 1, a = g * 2.1 + i * 1.7; puffs.set(g * 4 + i, V(Math.sin(a) * .006, axis(z) - .012 + f * .085, z + Math.cos(a) * .01 - f * f * .05), (.0105 + .010 * Math.sin(Math.PI * Math.min(1, f * 1.4))) * Math.min(1, f * 7), a, clamp((f - .35) / .65), a * 3); } }); puffs.done();
      cl.forEach((c, i) => { const p = [], w = [], f = (c.l + t * .6) % 1, y0 = axis(c.z); for (let j = 0; j < 22; j++) { const s = j / 21;
        if (c.tr) { const R = .017 + c.R * .5, an = -1.2 + s * 5.6, q = R * (1 - s * .72), g = .5 + .5 * f; p.push(V(Math.sin(c.a) * .012 * s, y0 + g * (s * .055 + R * .9 + Math.sin(an) * q), c.z - f * s * .04 + c.s * g * (Math.cos(an) * q - R * .3))); w.push(j % 21 ? c.w * 1.15 * Math.pow(1 - s, .6) * Math.sqrt(Math.min(1, s * 5)) * Math.sin(Math.PI * f) : 0); } // wisp that rises and rolls up into a curl
        else { const an = c.a + c.s * (s * 5 + t * c.sp), R = c.R * .85; p.push(V(Math.cos(an) * R * .62, y0 + Math.sin(an) * R, c.z + (s - .5) * .045)); w.push(j % 21 ? c.w * Math.pow(Math.sin(Math.PI * s), .8) : 0); } } curl.set(i, p, w); }); curl.done(); }
    if (el && amt > .01) need(el).up(t, amt);
  }
  function setElement(name, amount = 1, t = T) {
    el = EL[name] ? name : null; amt = el ? clamp(amount) : 0; const on = amt > .01, d = EL[el] || EL.water; if (on) need(el); for (const n in E) E[n].group.visible = on && n === el;
    halos.forEach(h => { h.visible = on; }); pieces.forEach(m => { m.children[0].visible = amt < .25; }); hA.copy(d.a); hB.copy(d.b); uF.value.fromArray(d.fr); uP1.value = d.px[0] * amt; uP2.value = d.px[1] * amt; uni.uEl.value.copy(d.tint); uni.uElA.value = amt; update(t);
  }
  root.traverse(o => { o.receiveShadow = false; }); // the shadow map is far too coarse for a 4 cm blade
  setElement(null, 0, 0); return { root, setElement, update };
}
