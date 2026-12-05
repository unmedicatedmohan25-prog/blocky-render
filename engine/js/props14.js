// Ep 21 "पहली ड्रॉइंग" props (drawings that come alive; look from the craftee "First Drawing" reel: flat crayon cut-outs
// with a white sticker border standing in the 3D world, thick black scribble lines, framed kid drawing on the wall)
// stickman : a child's stick-figure boyfriend in thick black 3D lines. Round head with a white face, 3 hairs, dot eyes, NO mouth.
//            opts: scale, eyes ('front' | 'left' | 'right' = pupils look that way), crayon (yellow crayon in right hand),
//                  heart (show the huge heart from the start), heartSize (default 1.9)
//            anims: pop (elastic appear), walk (legs swing + bob for dur), wave (right arm), lean (lean forward p.amt rad and
//                   back = kiss try), heart (heart pops in, grows to heartSize, pulses), draw (right hand scribbles), hide
// cutout   : flat crayon drawing on a sticker (white border), stands on the ground. kind: thar | palace | report | flower |
//            boyfriend | girl. opts w (width), paper (white page behind it instead of a sticker edge)
//            anims: pop (grow from the ground with a wobble), spin (one full turn), hide
// framedrawing : the kid drawing in a gold frame (hang it on a wall: at = centre). opts kind, w
// crayon   : holdable yellow crayon (cast "hold": "crayon")
import * as THREE from 'three';
import { PROPS } from './props.js';
import { M, mesh, canvasTex } from './util.js';
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
const elastic = u => u >= 1 ? 1 : 1 - Math.pow(2, -9 * u) * Math.cos(u * 11);
const INK = () => new THREE.MeshStandardMaterial({ color: '#141414', roughness: .9 });
function seg(a, b, r, mat, parent) {   // a thick line from a to b with round ends
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 10), mat); c.position.copy(A).addScaledVector(d, .5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(c);
  for (const p of [A, B]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); s.position.copy(p); parent.add(s); }
  return c;
}
function heartPath(g, x, y, s) { g.beginPath(); g.moveTo(x, y + .42 * s); g.bezierCurveTo(x - .62 * s, y - .02 * s, x - .32 * s, y - .5 * s, x, y - .18 * s); g.bezierCurveTo(x + .32 * s, y - .5 * s, x + .62 * s, y - .02 * s, x, y + .42 * s); }
const HEART_TEX = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); heartPath(g, w / 2, h / 2 + 8, 230); g.fillStyle = '#ff2d55'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#141414'; g.lineJoin = 'round'; g.stroke(); });

// ---------- crayon drawings (canvas): a shaky double stroke so it reads as crayon
let _seed = 1; const rnd = () => { _seed = (_seed * 16807) % 2147483647; return _seed / 2147483647; };
function jit(n) { return (rnd() - .5) * n; }
const hashPh = o => { const s = JSON.stringify([o.at, o.spot, o.kind, o.follow, o.type]); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return (h % 6000) / 1000; };

function crayon(g, fn, color, lw) { for (let k = 0; k < 2; k++) { g.save(); g.translate(jit(4), jit(4)); g.globalAlpha = k ? .65 : 1; g.strokeStyle = color; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); fn(g); g.stroke(); g.restore(); } }
function fillC(g, fn, color) { g.save(); g.fillStyle = color; g.globalAlpha = .88; g.beginPath(); fn(g); g.fill(); g.restore(); }
const DRAW = {
  thar(g, w, h) {   // boxy red jeep
    const B = g2 => { g2.rect(w * .1, h * .4, w * .8, h * .3); }, T = g2 => { g2.rect(w * .22, h * .2, w * .5, h * .22); };
    fillC(g, B, '#e8352e'); fillC(g, T, '#e8352e'); fillC(g, g2 => g2.rect(w * .28, h * .25, w * .17, h * .13), '#9fd6ff'); fillC(g, g2 => g2.rect(w * .5, h * .25, w * .17, h * .13), '#9fd6ff');
    crayon(g, B, '#141414', 9); crayon(g, T, '#141414', 9);
    for (const x of [.27, .73]) { fillC(g, g2 => g2.arc(w * x, h * .72, w * .11, 0, 7), '#222'); crayon(g, g2 => g2.arc(w * x, h * .72, w * .11, 0, 7), '#141414', 8); fillC(g, g2 => g2.arc(w * x, h * .72, w * .04, 0, 7), '#bbb'); }
    g.save(); g.fillStyle = '#fff'; g.font = `900 ${h * .1 | 0}px 'BS Black'`; g.textAlign = 'center'; g.fillText('THAR', w * .5, h * .6); g.restore();
  },
  palace(g, w, h) {   // pink palace with domes
    fillC(g, g2 => g2.rect(w * .12, h * .42, w * .76, h * .45), '#ff8fc8'); crayon(g, g2 => g2.rect(w * .12, h * .42, w * .76, h * .45), '#141414', 8);
    for (const [x, r] of [[.25, .1], [.5, .17], [.75, .1]]) { fillC(g, g2 => g2.arc(w * x, h * .42, w * r, Math.PI, 0), '#ffd21f'); crayon(g, g2 => g2.arc(w * x, h * .42, w * r, Math.PI, 0), '#141414', 8); crayon(g, g2 => { g2.moveTo(w * x, h * .42 - w * r); g2.lineTo(w * x, h * .42 - w * r - h * .08); }, '#141414', 6); fillC(g, g2 => g2.rect(w * x, h * .42 - w * r - h * .08, w * .07, h * .04), '#e8352e'); }
    fillC(g, g2 => g2.arc(w * .5, h * .87, w * .09, Math.PI, 0), '#7a4a2a'); crayon(g, g2 => g2.arc(w * .5, h * .87, w * .09, Math.PI, 0), '#141414', 6);
    for (const x of [.24, .7]) fillC(g, g2 => g2.rect(w * x, h * .55, w * .08, h * .1), '#9fd6ff');
  },
  report(g, w, h) {   // report card page full of marks
    fillC(g, g2 => g2.rect(w * .15, h * .08, w * .7, h * .84), '#fffbe8'); crayon(g, g2 => g2.rect(w * .15, h * .08, w * .7, h * .84), '#2b4fb8', 7);
    g.save(); g.fillStyle = '#2b4fb8'; g.textAlign = 'center'; g.font = `900 ${h * .075 | 0}px 'BS Deva', 'BS Black'`; g.fillText('रिपोर्ट कार्ड', w * .5, h * .2); g.restore();
    for (let i = 0; i < 6; i++) { crayon(g, g2 => { g2.moveTo(w * .22, h * (.3 + i * .09)); g2.lineTo(w * .58, h * (.3 + i * .09)); }, '#555', 5); g.save(); g.fillStyle = '#e8352e'; g.font = `900 ${h * .06 | 0}px 'BS Black'`; g.fillText(['A+', '100', 'A+', '99', 'A+', '100'][i], w * .63, h * (.32 + i * .09)); g.restore(); }
  },
  flower(g, w, h) {   // yellow crayon flower
    crayon(g, g2 => { g2.moveTo(w * .5, h * .5); g2.quadraticCurveTo(w * .45, h * .75, w * .5, h * .95); }, '#1f8a5a', 10);
    fillC(g, g2 => g2.ellipse(w * .38, h * .74, w * .1, h * .04, -.5, 0, 7), '#1fbf6a');
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const f = g2 => g2.arc(w * .5 + Math.cos(a) * w * .17, h * .33 + Math.sin(a) * w * .17, w * .12, 0, 7); fillC(g, f, '#ffd21f'); crayon(g, f, '#e0a800', 6); }
    fillC(g, g2 => g2.arc(w * .5, h * .33, w * .1, 0, 7), '#f28c1c'); crayon(g, g2 => g2.arc(w * .5, h * .33, w * .1, 0, 7), '#c25a00', 6);
  },
  boyfriend(g, w, h) {   // the 4-year-old's drawing: stick boy, big heart, eyes to the right (toward "me")
    const cx = w * .38, hy = h * .24, r = w * .13;
    crayon(g, g2 => g2.arc(cx, hy, r, 0, 7), '#141414', 9);
    for (const dx of [-.04, 0, .04]) crayon(g, g2 => { g2.moveTo(cx + w * dx, hy - r); g2.lineTo(cx + w * dx * 1.6, hy - r - h * .07); }, '#141414', 7);
    for (const dx of [-.045, .045]) fillC(g, g2 => g2.arc(cx + w * dx + w * .03, hy - h * .01, w * .022, 0, 7), '#141414');
    crayon(g, g2 => { g2.moveTo(cx, hy + r); g2.lineTo(cx, h * .7); g2.moveTo(cx, h * .7); g2.lineTo(cx - w * .1, h * .92); g2.moveTo(cx, h * .7); g2.lineTo(cx + w * .1, h * .92); g2.moveTo(cx - w * .18, h * .45); g2.lineTo(cx + w * .18, h * .45); }, '#141414', 9);
    g.save(); heartPath(g, cx, h * .55, w * .5); g.fillStyle = 'rgba(255,45,85,.85)'; g.fill(); g.restore();
    const gx = w * .78;   // little "me" in a frock on the right
    crayon(g, g2 => g2.arc(gx, h * .36, w * .07, 0, 7), '#141414', 7); fillC(g, g2 => { g2.moveTo(gx, h * .45); g2.lineTo(gx - w * .1, h * .7); g2.lineTo(gx + w * .1, h * .7); g2.closePath(); }, '#ff5fa2');
    crayon(g, g2 => { g2.moveTo(gx - w * .04, h * .7); g2.lineTo(gx - w * .05, h * .85); g2.moveTo(gx + w * .04, h * .7); g2.lineTo(gx + w * .05, h * .85); }, '#141414', 6);
    fillC(g, g2 => g2.arc(w * .1, h * .1, w * .07, 0, 7), '#ffd21f');
  },
};
function drawingCanvas(kind, sticker, paper) {
  return canvasTex(512, 512, (g, w, h) => {
    _seed = 12345 + kind.length * 97; g.clearRect(0, 0, w, h);
    const c1 = document.createElement('canvas'); c1.width = w; c1.height = h; const g1 = c1.getContext('2d');
    (DRAW[kind] || DRAW.flower)(g1, w, h);
    if (paper) { g.fillStyle = '#fffdf6'; g.fillRect(8, 8, w - 16, h - 16); g.strokeStyle = '#d9d2c0'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.drawImage(c1, 0, 0); return; }
    if (sticker) {   // white silhouette offsets = sticker border
      const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g2 = c2.getContext('2d');
      g2.drawImage(c1, 0, 0); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h);
      for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; g.drawImage(c2, Math.cos(a) * 14, Math.sin(a) * 14); }
    }
    g.drawImage(c1, 0, 0);
  });
}

Object.assign(PROPS, {
  stickman(o = {}) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const ink = INK(), R = .13;
    // torso + neck
    seg([0, 2.3, 0], [0, 4.3, 0], R, ink, body);
    // head: ink ring + white face disc + 3 hairs + eyes (no mouth)
    const head = new THREE.Group(); head.position.set(0, 5.25, 0); body.add(head);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.92, R, 10, 40), ink); head.add(ring);
    const face = new THREE.Mesh(new THREE.CircleGeometry(.9, 40), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 })); face.position.z = -.04; head.add(face);
    for (const [x, a] of [[-.32, .35], [0, 0], [.32, -.35]]) { const top = [x, .9, 0], tip = [x - Math.sin(a) * .65, .9 + Math.cos(a) * .65, 0]; seg(top, tip, .07, ink, head); }
    const look = { front: 0, left: -.3, right: .3 }[o.eyes || 'front'] ?? 0;
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 10), ink); e.scale.z = .5; e.position.set(s * .3 + look, .12, .08); head.add(e); }
    // arms (pivot at shoulders) and legs (pivot at hip)
    const limb = (x, y, len, ang) => { const p = new THREE.Group(); p.position.set(x, y, 0); body.add(p); seg([0, 0, 0], [0, -len, 0], R, ink, p); p.rotation.z = ang; return p; };
    const aL = limb(-.05, 3.9, 1.7, -1.05), aR = limb(.05, 3.9, 1.7, 1.05), lL = limb(0, 2.3, 2.3, -.35), lR = limb(0, 2.3, 2.3, .35);
    if (o.crayon) { const c = new THREE.Group(); c.position.set(0, -1.75, .12); aR.add(c); const cy = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .6, 10), M('#ffd21f', { roughness: .6 })); cy.rotation.x = Math.PI / 2; c.add(cy); const tip = new THREE.Mesh(new THREE.ConeGeometry(.1, .22, 10), M('#f2b600')); tip.rotation.x = Math.PI / 2; tip.position.z = .4; c.add(tip); const band = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .2, 10), M('#1b1b1b')); band.rotation.x = Math.PI / 2; c.add(band); }
    // the heart "as big as the page"
    const heart = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: HEART_TEX, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .7, emissive: '#ff2d55', emissiveIntensity: .15 }));
    heart.position.set(0, 3.2, .2); body.add(heart);
    const S = o.scale ?? 1, HS = o.heartSize ?? 1.9, ph = o.phase ?? hashPh(o);
    return { obj: g, update(t, an = []) {
      let sc = 1, walk = 0, wave = 0, lean = 0, hs = o.heart ? HS : 0, beat = 0, draw = 0, hidden = false;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .6)), on = t >= a.t0 && t < a.t0 + (a.dur || .6), p = a.p || {};
        if (a.n === 'pop') sc *= t < a.t0 ? 0 : elastic(u);
        if (a.n === 'hide' && t >= a.t0) hidden = true;
        if (a.n === 'walk' && on) walk = 1;
        if (a.n === 'wave' && on) wave = Math.min(1, (t - a.t0) / .25, (a.t0 + a.dur - t) / .25);
        if (a.n === 'draw' && on) draw = Math.min(1, (t - a.t0) / .25, (a.t0 + a.dur - t) / .25);
        if (a.n === 'lean' && t >= a.t0) lean = (p.amt ?? .45) * Math.sin(Math.PI * u);
        if (a.n === 'heart' && t >= a.t0) { hs = Math.max(hs, HS * elastic(u)); beat = Math.max(0, Math.sin((t - a.t0) * 3.2)) * (o.beat === false ? 0 : 1); }
      }
      if (hs > 0 && !an.some(a => a.n === 'heart')) beat = Math.max(0, Math.sin(t * 3 + ph)) * .5;
      const sw = Math.sin(t * 6 + ph);
      body.position.y = walk ? Math.abs(sw) * .18 : .04 * Math.sin(t * 1.4 + ph);
      lL.rotation.z = -.35 + walk * .45 * sw; lR.rotation.z = .35 - walk * .45 * sw;
      aL.rotation.z = -1.05 + .035 * Math.sin(t * 1.2 + ph) - walk * .3 * sw;
      aR.rotation.z = 1.05 + .035 * Math.sin(t * 1.2 + ph + 1) + walk * .3 * sw;
      if (wave) aR.rotation.z = 1.05 + wave * (1.7 + .22 * Math.sin(t * 6));
      if (draw) { aR.rotation.z = 1.05 + draw * .9 + .1 * Math.sin(t * 4.5); aR.rotation.x = -draw * (.9 + .08 * Math.cos(t * 4.5)); } else aR.rotation.x = 0;
      body.rotation.x = lean; head.rotation.z = .025 * Math.sin(t * 1.1 + ph);
      heart.visible = hs > .02; heart.scale.setScalar(Math.max(.001, hs * (1 + .04 * beat)));
      heart.position.y = 3.2 + .1 * (hs - 1);
      g.scale.setScalar(Math.max(.001, S * sc)); g.visible = !hidden && sc > .01;
    } };
  },

  cutout(o = {}) {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); const W = o.w ?? 5;
    const m = new THREE.MeshStandardMaterial({ map: drawingCanvas(o.kind, !o.paper, o.paper), transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: .85 });
    const p = mesh(new THREE.PlaneGeometry(W, W), m, true, false); p.position.y = W / 2; inner.add(p);
    const ph = o.phase ?? hashPh(o), S = o.scale ?? 1;
    return { obj: g, update(t, an = []) {
      let sc = 1, spin = 0, hidden = false;
      for (const a of an) { const u = clamp01((t - a.t0) / (a.dur || .6));
        if (a.n === 'pop') sc *= t < a.t0 ? 0 : elastic(u);
        if (a.n === 'spin' && t >= a.t0) spin = io(u) * 6.283;
        if (a.n === 'hide' && t >= a.t0) hidden = true; }
      inner.rotation.set(0, spin, .03 * Math.sin(t * 2.1 + ph));
      g.scale.setScalar(Math.max(.001, S * sc)); g.visible = !hidden && sc > .01;
    } };
  },

  framedrawing(o = {}) {
    const g = new THREE.Group(); const W = o.w ?? 3;
    const fr = M('#d9a62a', { roughness: .45, metalness: .3 });
    for (const [x, y, w, h] of [[0, W / 2 + .12, W + .5, .25], [0, -W / 2 - .12, W + .5, .25], [-W / 2 - .12, 0, .25, W + .5], [W / 2 + .12, 0, .25, W + .5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .18), fr); b.position.set(x, y, 0); g.add(b); }
    const pic = mesh(new THREE.PlaneGeometry(W, W), new THREE.MeshStandardMaterial({ map: drawingCanvas(o.kind || 'boyfriend', false, true), roughness: .9 }), false, false); pic.position.z = .02; g.add(pic);
    return { obj: g };
  },

  crayon(o = {}) {
    const g = new THREE.Group(); const cy = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .6, 10), M(o.color || '#ffd21f', { roughness: .6 })); g.add(cy);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.1, .22, 10), M('#f2b600')); tip.position.y = .41; g.add(tip);
    return { obj: g, hold: { pos: [0, 0, .45], rot: [-1.3, 0, 0] } };
  },
});
