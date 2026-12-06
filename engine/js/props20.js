// Ep 30 "दस लाख कदम" props + set. Look ref (craftee "In This Town, You Get 1,000,000 Steps"): a dark navy rounded
// step counter on everyone's CHEST with glowing teal digits (red outline + red digits when almost out), a rusty orange
// wheelbarrow a kid rides in, the mailman on a pogo stick, a cream baby pram rolling down a grassy hill into a river,
// the boy's legs turning to grey stone, him running on his hands upside down.
//
// stepbadge : chest counter that follows a cast member (follow: name). o.value (number), o.redAt (<= turns red, default 300),
//             o.scale, o.y (height on the torso). anims: count {from,to} (rolls the number over dur), set {to}, blink (dur)
// stonelegs : follow: name. anim stone (legs + shoes turn into grey stone over dur; before t0 they look normal)
// thela     : rusty orange wheelbarrow (one front wheel at +z, handles at -z). a sitting kid: seat ~1.05. o.color. anim roll
// pogo      : pogo stick under a cast member's feet (follow: name); rides up with the actor's hips (use the jump action)
// pram      : cream baby pram, hood at -z, baby with an orange tuft inside (o.baby false hides it), spoked wheels.
//             anims: roll (wheels spin faster and faster, wobble during dur), tip {amount} (tilts forward)
// SET parkhill : grassy hill park. Flat top (y 0, z > 6) with trees, benches, lamp; a straight slope down to y -6 at z -24;
//             a muddy bank to z -30, then the river (water y -6.9). Spots: top [0,0,9], bench [-5,0,10.6] (seat),
//             hill [0,-3,-9], low [0,-5,-19], bottom [0,-6,-26], edge [0,-6,-29]. opts: ducks (true)
//             slope height at z (6 >= z >= -24): y = -6 * (6 - z) / 30
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { SETS } from './sets.js';
import { M, mesh, box, cyl, sph, rng, canvasTex } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const actorOf = (o, sh) => (o.follow && sh?.actors?.[o.follow]) || null;
const fmtIN = n => { n = Math.max(0, Math.round(n)); const s = String(n); if (s.length <= 3) return s; const last = s.slice(-3); let rest = s.slice(0, -3); const parts = []; while (rest.length > 2) { parts.unshift(rest.slice(-2)); rest = rest.slice(0, -2); } if (rest) parts.unshift(rest); return parts.join(',') + ',' + last; };

Object.assign(PROPS, {
  stepbadge(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const S = o.scale ?? 1; inner.scale.setScalar(S);
    const W = 1.6, H = .58, redAt = o.redAt ?? 300;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 186; const ctx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const outline = new THREE.MeshStandardMaterial({ color: '#2fd6b8', emissive: '#2fd6b8', emissiveIntensity: .9, roughness: .4 });
    inner.add(rb(W + .1, H + .1, .1, .05, outline));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = .056; inner.add(face);
    let last = null;
    const draw = (val, red, dim) => {
      const key = val + '|' + red + '|' + dim; if (key === last) return; last = key;
      const w = cv.width, h = cv.height; ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0c1220'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 34); ctx.fill();
      const col = red ? '#ff3b3b' : '#5ff5d6'; const txt = fmtIN(val);
      let fs = 132; ctx.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; while (ctx.measureText(txt).width > w * .86 && fs > 40) { fs -= 4; ctx.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = col; ctx.shadowBlur = dim ? 0 : 26; ctx.fillStyle = dim ? '#3a1a1a' : col; ctx.fillText(txt, w / 2, h / 2 + 6);
      tex.needsUpdate = true; const oc = red ? '#ff3b3b' : '#2fd6b8'; outline.color.set(oc); outline.emissive.set(oc);
    };
    draw(o.value ?? 1000000, (o.value ?? 1000000) <= redAt, false);
    return { obj: g, update(t, an = [], sh) {
      let val = o.value ?? 1000000, blinkDim = false;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || .6)); const p = a.p || {};
        if (a.n === 'count') val = Math.round((p.from ?? val) + ((p.to ?? 0) - (p.from ?? val)) * u);
        if (a.n === 'set') val = p.to ?? val;
        if (a.n === 'blink' && u < 1) blinkDim = Math.sin((t - a.t0) * 26) < 0; }
      draw(val, val <= redAt, blinkDim);
      const A = actorOf(o, sh); if (!A) return;
      A.c.upper.updateMatrixWorld(true); _v.set(0, o.y ?? 1.12, .53); A.c.upper.localToWorld(_v); A.c.upper.getWorldQuaternion(_q);
      g.position.copy(_v); g.quaternion.copy(_q); A.c.root.getWorldScale(_s); g.scale.setScalar(_s.x); g.visible = A.c.root.visible !== false;
    } };
  },

  stonelegs(o = {}) {
    const g = new THREE.Group(); let saved = null, mats = null;
    const stoneTex = canvasTex(128, 128, (c, w, h) => { const r = rng(11); c.fillStyle = '#9a9890'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const v = 120 + r() * 70 | 0; c.fillStyle = `rgba(${v},${v - 2},${v - 8},.55)`; c.fillRect(r() * w, r() * h, 3 + r() * 6, 3 + r() * 6); } c.strokeStyle = 'rgba(60,58,52,.7)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 40; y += r() * 30; c.lineTo(x, y); } c.stroke(); } });
    const stoneCol = new THREE.Color('#b3b1a8');
    return { obj: g, update(t, an = [], sh) {
      const A = actorOf(o, sh); if (!A) return;
      if (!saved) { saved = []; mats = []; for (const L of [A.c.legL, A.c.legR]) L.traverse(m => { if (m.isMesh) { const om = m.userData.origMat || (m.userData.origMat = m.material); saved.push([m, om]); const sm = om.clone(); sm.map = null; mats.push([sm, om.color.clone()]); } }); }
      let k = 0; for (const a of an) if (a.n === 'stone' && t >= a.t0) k = io(clamp01((t - a.t0) / (a.dur || .5)));
      saved.forEach(([m, orig], i) => {
        if (k <= 0) { m.material = orig; return; }
        const [sm, c0] = mats[i]; m.material = sm; sm.color.copy(c0).lerp(stoneCol, k); sm.roughness = 1; sm.metalness = 0;
        const want = k > .55 ? stoneTex : null; if (sm.map !== want) { sm.map = want; sm.needsUpdate = true; }
      });
    } };
  },

  thela(o = {}) {
    const g = new THREE.Group(); const tubM = M(o.color || '#c8501e', { roughness: .75 }), rust = M('#7a3214', { roughness: 1 }), metal = M('#3b3d42', { metalness: .5, roughness: .45 });
    const tub = new THREE.Group(); tub.position.set(0, 1.15, .2); g.add(tub);
    box(2.6, .14, 2.8, tubM, 0, -.55, 0, tub);
    for (const s of [-1, 1]) { const sd = box(.14, 1.2, 2.9, tubM, s * 1.35, 0, 0, tub); sd.rotation.z = s * -.12; }
    const fr = box(2.7, 1.2, .14, tubM, 0, 0, 1.5, tub); fr.rotation.x = .35; box(2.7, 1.1, .14, tubM, 0, -.05, -1.42, tub);
    for (const [x, z] of [[-.6, 1.6], [.7, 1.6], [-.2, -1.5]]) box(.3, .7, .04, rust, x, -.1, z, tub);
    box(2.9, .12, .12, metal, 0, .6, 1.6, tub); box(2.9, .12, .12, metal, 0, .6, -1.45, tub);
    const wh = new THREE.Group(); wh.position.set(0, .55, 2.3); g.add(wh);
    const tyre = mesh(new THREE.TorusGeometry(.42, .14, 8, 20), M('#1b1b1e', { roughness: .9 })); tyre.rotation.y = Math.PI / 2; wh.add(tyre); cyl(.18, .18, .3, metal, 0, 0, 0, wh, 10).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const h = box(.14, .14, 4.6, metal, s * 1.0, .85, .3, g); h.rotation.x = -.12; box(.2, .2, .55, M('#222', { roughness: .9 }), s * 1.0, 1.15, -2.0, g); box(.14, .9, .14, metal, s * .95, .45, -1.0, g); }
    return { obj: g, update(t, an = []) { let sp = 0; for (const a of an) if (a.n === 'roll' && t >= a.t0) sp += Math.min(t, a.t0 + (a.dur || 1)) - a.t0; wh.rotation.x = sp * 6; } };
  },

  pogo(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner); const red = M(o.color || '#e8352e', { roughness: .4 }), ch = M('#d9dde2', { metalness: .7, roughness: .3 });
    cyl(.1, .1, 3.6, red, 0, 1.6, .6, inner, 10);
    box(1.9, .12, .32, M('#222'), 0, -.1, .6, inner);
    for (let i = 0; i < 7; i++) { const r = mesh(new THREE.TorusGeometry(.17, .04, 6, 14), ch); r.rotation.x = Math.PI / 2; r.position.set(0, -.25 - i * .12, .6); inner.add(r); }
    cyl(.06, .06, 1.1, ch, 0, -.6, .6, inner, 8); sph(.13, M('#222'), 0, -1.15, .6, inner, 8);
    box(1.4, .14, .14, red, 0, 3.4, .6, inner); for (const s of [-1, 1]) box(.3, .2, .2, M('#222'), s * .72, 3.4, .6, inner);
    return { obj: g, update(t, an = [], sh) {
      const A = actorOf(o, sh); if (!A) return; A.c.root.updateMatrixWorld(true);
      A.c.root.getWorldPosition(_v); A.c.root.getWorldQuaternion(_q); g.position.copy(_v); g.quaternion.copy(_q);
      const hy = A.c.hips.position.y + A.c.body.position.y; inner.position.y = Math.max(0, hy - 2) + .12;
      A.c.root.getWorldScale(_s); g.scale.setScalar(_s.x);
    } };
  },

  pram(o = {}) {
    const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
    const cream = M(o.color || '#f1e6c4', { roughness: .6 }), cream2 = M('#e0d0a4', { roughness: .7 }), ch = M('#c9ced6', { metalness: .75, roughness: .28 }), tyreM = M('#2a2a2e', { roughness: .8 });
    const bk = rb(1.9, 1.15, 3.0, .45, cream); bk.position.set(0, 2.55, 0); body.add(bk);
    box(1.95, .12, 3.05, cream2, 0, 3.12, 0, body);
    const hood = mesh(new THREE.SphereGeometry(1.05, 18, 10, 0, Math.PI, 0, Math.PI / 2), cream); hood.rotation.y = -Math.PI / 2; hood.scale.set(1.05, 1.15, .95); hood.position.set(0, 3.1, -.55); body.add(hood);
    for (let i = 0; i < 3; i++) { const r = mesh(new THREE.TorusGeometry(1.0, .045, 6, 20, Math.PI), cream2); r.rotation.y = Math.PI / 2; r.scale.set(1, 1.2, 1); r.position.set(0, 3.1, -.75 - i * .28); body.add(r); }
    const bb = { on: o.baby !== false };
    if (bb.on) { const skin = M(o.skin || '#f1c9a5', { roughness: .5 });
      const head = new THREE.Group(); head.position.set(0, 3.45, .3); body.add(head); bb.head = head;
      const bh = rb(.9, .85, .8, .25, skin); head.add(bh);
      const eyes = M('#1b120c'), wh = M('#ffffff', { emissive: '#ffffff', emissiveIntensity: .3 });
      bb.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .2, .08, .41); head.add(e); box(.13, .16, .04, eyes, 0, 0, 0, e); box(.05, .05, .02, wh, .03, .04, .025, e); bb.eyes.push(e); }
      for (const s of [-1, 1]) box(.14, .08, .02, M('#ff8fa3', { roughness: .8 }), s * .3, -.08, .41, head);
      const mouth = new THREE.Group(); mouth.position.set(0, -.18, .41); head.add(mouth); bb.mouth = mouth;
      const mm = M('#c0392b'); bb.smile = new THREE.Group(); mouth.add(bb.smile); box(.2, .06, .03, mm, 0, -.03, 0, bb.smile); for (const s of [-1, 1]) box(.06, .06, .03, mm, s * .12, .01, 0, bb.smile);
      bb.open = new THREE.Group(); mouth.add(bb.open); box(.2, .16, .03, mm, 0, -.04, 0, bb.open); box(.14, .05, .02, M('#ff9fb0'), 0, -.09, .02, bb.open);
      box(.45, .22, .45, M(o.hair || '#ff7a1a', { roughness: .8 }), .05, .5, -.05, head);
      const bow = M(o.bow || '#ff4f9a', { roughness: .5 }); for (const s of [-1, 1]) box(.2, .18, .1, bow, .05 + s * .16, .66, -.05, head); box(.1, .1, .12, bow, .05, .66, -.05, head);
      bb.arms = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .55, 3.3, .85); body.add(a); box(.24, .55, .24, M('#7fd0a0', { roughness: .9 }), 0, .2, 0, a); box(.22, .2, .22, skin, 0, .52, 0, a); bb.arms.push(a); }
      box(1.6, .3, 1.3, M('#7fd0a0', { roughness: .9 }), 0, 3.18, .95, body); }
    for (const s of [-1, 1]) { const l = box(.08, 2.2, .08, ch, s * .75, 1.25, .6, body); l.rotation.x = .5; const l2 = box(.08, 2.2, .08, ch, s * .75, 1.25, -.6, body); l2.rotation.x = -.5; }
    for (const s of [-1, 1]) { const h = box(.08, .08, 2.0, ch, s * .7, 3.6, -2.0, body); h.rotation.x = -.7; }
    const hb = cyl(.1, .1, 1.6, M('#f4f1e8', { roughness: .4 }), 0, 4.25, -2.75, body, 10); hb.rotation.z = Math.PI / 2;
    const wheels = [];
    for (const z of [-1.15, 1.15]) for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 1.0, .62, z); body.add(w); const t = mesh(new THREE.TorusGeometry(.55, .08, 8, 22), tyreM); t.rotation.y = Math.PI / 2; w.add(t); for (let k = 0; k < 6; k++) { const sp = box(.03, 1.05, .03, ch, 0, 0, 0, w); sp.rotation.x = k * Math.PI / 6; } cyl(.12, .12, .14, ch, 0, 0, 0, w, 8).rotation.z = Math.PI / 2; wheels.push(w); }
    return { obj: g, update(t, an = []) {
      let spin = 0, wob = 0, tip = 0;
      for (const a of an) { if (t < a.t0) continue; const u = clamp01((t - a.t0) / (a.dur || 1));
        if (a.n === 'roll') { const tt = Math.min(t, a.t0 + (a.dur || 1)) - a.t0; spin += tt * tt * 3 + tt * 4; if (u < 1) wob = .06 * Math.sin(t * 17); }
        if (a.n === 'tip') tip = (a.p?.amount ?? .19) * io(u); }
      wheels.forEach(w => { w.rotation.x = spin; }); body.rotation.set(tip, 0, wob);
      if (bb.on) { let mode = 'smile', lk = 0;
        for (const a of an) { if (t < a.t0) continue; if (a.n === 'roll' && t < a.t0 + (a.dur || 1) + .6) mode = 'scared'; if (a.n === 'laugh' && t < a.t0 + (a.dur || 3)) { mode = 'laugh'; lk = t - a.t0; } if (a.n === 'scared' && t < a.t0 + (a.dur || 3)) mode = 'scared'; }
        const bl = (t % 2.7) < .12 && mode !== 'scared'; bb.eyes.forEach(e => { e.scale.y = bl ? .15 : mode === 'scared' ? 1.3 : 1; });
        bb.smile.visible = mode === 'smile'; bb.open.visible = mode !== 'smile'; bb.open.scale.y = mode === 'laugh' ? .8 + .4 * Math.abs(Math.sin(lk * 9)) : 1.2;
        const sp = mode === 'laugh' ? 10 : mode === 'scared' ? 16 : 2.2, amp = mode === 'smile' ? .35 : .6;
        bb.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * (mode === 'scared' ? .5 : .25) + s * amp * .5 * Math.sin(t * sp + i * 1.7); a.rotation.x = -(mode === 'smile' ? .6 : 1.1) + amp * Math.sin(t * sp * .8 + i); });
        bb.head.rotation.z = (mode === 'laugh' ? .12 : .06) * Math.sin(t * (mode === 'laugh' ? 9 : 1.6)); bb.head.rotation.x = mode === 'laugh' ? -.12 + .06 * Math.sin(t * 9) : 0;
        bb.head.position.y = 3.45 + (mode === 'laugh' ? .05 * Math.abs(Math.sin(t * 9)) : mode === 'scared' ? .03 * Math.sin(t * 30) : .02 * Math.sin(t * 2.2)); }
    } };
  },
});

// ---------- set: parkhill
const grassTex = canvasTex(256, 256, (c, w, h) => { const r = rng(21); c.fillStyle = '#5f9e35'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const v = r(); c.fillStyle = v < .4 ? 'rgba(40,90,20,.35)' : v < .8 ? 'rgba(140,190,70,.35)' : 'rgba(160,90,40,.55)'; c.fillRect(r() * w, r() * h, v > .8 ? 4 : 2, v > .8 ? 3 : 5); } });
grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(14, 14);
function ptree(g, x, y, z, s = 1, pine = false) {
  const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(s); g.add(t); cyl(.35, .55, 3.4, M('#6b4425'), 0, 1.7, 0, t, 8);
  if (pine) for (let i = 0; i < 4; i++) { const c = mesh(new THREE.ConeGeometry(2.6 - i * .5, 2.6, 8), M(i % 2 ? '#2f6b34' : '#3a7d3c', { flatShading: true })); c.position.y = 3.2 + i * 1.4; t.add(c); }
  else for (let i = 0; i < 6; i++) sph(1.6 + (i % 2) * .4, M(['#3f8f3a', '#4fa544', '#5bb04a'][i % 3], { flatShading: true }), (i % 3 - 1) * 1.1, 4.2 + (i > 2 ? 1.3 : 0), ((i * 7) % 3 - 1) * .8, t, 8);
  return t;
}
function bench(g, x, z, ry = 0) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); const wd = M('#a0662e', { roughness: .8 }), ir = M('#2b2d31');
  for (let i = 0; i < 3; i++) box(3.2, .14, .35, wd, 0, 1.35, -.4 + i * .4, b); for (let i = 0; i < 2; i++) box(3.2, .35, .1, wd, 0, 1.9 + i * .45, -.65, b); for (const s of [-1, 1]) { box(.12, 1.35, .12, ir, s * 1.4, .67, .3, b); box(.12, 2.4, .12, ir, s * 1.4, 1.2, -.6, b); } }
SETS.parkhill = function (opts = {}) {
  const g = new THREE.Group(); const grass = M('#ffffff', { map: grassTex, roughness: 1 });
  const TOPZ = 6, BOTZ = -24, BOTY = -6, BANKZ = -30;
  const top = mesh(new THREE.PlaneGeometry(220, 80), grass, false, true); top.rotation.x = -Math.PI / 2; top.position.set(0, 0, TOPZ + 40); g.add(top);
  const L = Math.hypot(TOPZ - BOTZ, -BOTY); const sl = mesh(new THREE.PlaneGeometry(220, L), grass, false, true); sl.rotation.x = -Math.PI / 2 - Math.atan2(-BOTY, TOPZ - BOTZ); sl.position.set(0, BOTY / 2, (TOPZ + BOTZ) / 2); g.add(sl);
  const bt = mesh(new THREE.PlaneGeometry(220, BOTZ - BANKZ), grass, false, true); bt.rotation.x = -Math.PI / 2; bt.position.set(0, BOTY, (BOTZ + BANKZ) / 2); g.add(bt);
  box(220, .8, 2.2, M('#8a6a44', { roughness: 1 }), 0, BOTY - .4, BANKZ - .6, g);
  for (let i = 0; i < 22; i++) { const r = rng(40 + i); const s = sph(.5 + r() * .5, M('#8e8a80', { flatShading: true }), -60 + i * 5.6 + r() * 2, BOTY - .1, BANKZ - .4 - r() * .8, g, 6); s.scale.y = .55; }
  const wm = new THREE.MeshStandardMaterial({ color: '#3f8fd0', roughness: .15, metalness: .3 });
  const water = mesh(new THREE.PlaneGeometry(600, 200), wm, false, true); water.rotation.x = -Math.PI / 2; water.position.set(0, BOTY - .9, BANKZ - 100); g.add(water);
  for (let i = 0; i < 26; i++) { const r = rng(80 + i); box(2 + r() * 4, .02, .12, M('#bfe6ff', { emissive: '#bfe6ff', emissiveIntensity: .3 }), -50 + r() * 100, BOTY - .85, BANKZ - 3 - r() * 40, g); }
  box(600, 3, 30, M('#6fa356', { roughness: 1 }), 0, BOTY - .6, BANKZ - 75, g);
  { const r = rng(7); for (let i = 0; i < 40; i++) ptree(g, -120 + i * 6 + r() * 3, BOTY + .9, BANKZ - 64 - r() * 10, 1.6 + r() * .8, r() < .5); }
  const ducks = []; if (opts.ducks !== false) for (const [x, z] of [[-8, -36], [-5, -38], [9, -35]]) { const d = new THREE.Group(); d.position.set(x, BOTY - .75, z); g.add(d); box(.9, .5, 1.3, M('#f4f1e8'), 0, .25, 0, d); box(.55, .55, .55, M('#2e8b57'), 0, .7, .55, d); box(.3, .14, .35, M('#f2a01f'), 0, .62, .95, d); ducks.push(d); }
  { const r = rng(3); for (const [x, z, s, p] of [[-14, 12, 1.4, 0], [14, 14, 1.5, 0], [-24, 22, 1.8, 1], [22, 26, 1.9, 1], [-6, 28, 1.6, 0], [8, 32, 1.7, 1], [-34, 10, 1.6, 0], [34, 12, 1.7, 0]]) ptree(g, x, 0, z, s + r() * .2, !!p); }
  for (const [x, z, s] of [[-16, -6, 1.3], [16, -10, 1.4], [-18, -18, 1.2], [18, -20, 1.3]]) ptree(g, x, BOTY * (TOPZ - z) / (TOPZ - BOTZ), z, s, false);
  bench(g, -5, 11.5, 0); bench(g, 6, 12, 0);
  const lp = new THREE.Group(); lp.position.set(12, 0, 7.5); g.add(lp); cyl(.12, .16, 5.6, M('#2b2d31', { metalness: .5 }), 0, 2.8, 0, lp, 8); box(1.4, .12, .12, M('#2b2d31'), .6, 5.6, 0, lp); sph(.32, M('#fff6d8', { emissive: '#fff0b0', emissiveIntensity: .4 }), 1.2, 5.4, 0, lp, 10);
  const path = mesh(new THREE.PlaneGeometry(3.2, 60), M('#c9b48a', { roughness: 1 }), false, true); path.rotation.x = -Math.PI / 2; path.rotation.z = Math.PI / 2; path.position.set(0, .02, 9); g.add(path);
  const spots = { top: { pos: [0, 0, 9] }, center: { pos: [0, 0, 9] }, bench: { pos: [-5, 0, 10.6], seat: 1.35 }, hill: { pos: [0, -3, -9], yaw: 180 }, low: { pos: [0, -5, -19], yaw: 180 }, bottom: { pos: [0, -6, -26], yaw: 180 }, edge: { pos: [0, -6, -29], yaw: 180 } };
  return { group: g, spots, update(t) { ducks.forEach((d, i) => { d.rotation.y = .3 * Math.sin(t * .4 + i); }); } };
};
