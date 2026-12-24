// Kaalsaans from the neck down: wiry ash-grey anatomy in Veer's outfit, rotted. attachKaalBody(rig) -> { group, update(t, vel), setNumber(n), headMount }
// Limbs = lofted SkinnedMeshes on the rig bones + helper bones (half-angle joints, twist bones, finger joints).
// Loose cloth (skirt, belt ends, scarf tails, wrap strips) = thin slabs marched on the CPU each frame and pushed out of the body: a pure function of pose, t and vel.
import { THREE, V, clamp, lerp, smooth, rng, smoothNormals } from './core.js';
import { surf } from './body_veer.js';
const PI = Math.PI, TAU = PI * 2, Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
const COL = { skin: '#8c9599', skinD: '#5a6066', vein: '#343442', black: '#2d3036', kurta: '#434a5c', kurtaD: '#1b2030', rot: '#14161d', band: '#1a1d29', stitch: '#5c5648', dhoti: '#8a8c8c', dhotiD: '#45474b', scarf: '#754738', scarfD: '#3a211c', belt: '#4a3a36', wrap: '#878680' };

// ---------- small maths ----------
function curve(keys) { // monotone cubic through [x, y] keys, x ascending
  const x = keys.map(k => k[0]), y = keys.map(k => k[1]), n = x.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return t => { if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]; let i = 0; while (t > x[i + 1]) i++; const h = x[i + 1] - x[i], s = (t - x[i]) / h, a = s * s, b = a * s; return (2 * b - 3 * a + 1) * y[i] + (b - 2 * a + s) * h * m[i] + (-2 * b + 3 * a) * y[i + 1] + (b - a) * h * m[i + 1]; };
}
const chain = keys => y => { // [[pos, bone], ...] descending pos -> two blended weights
  if (y >= keys[0][0]) return [[keys[0][1], 1]];
  for (let i = 1; i < keys.length; i++) if (y >= keys[i][0]) { const k = (keys[i - 1][0] - y) / (keys[i - 1][0] - keys[i][0]); return [[keys[i - 1][1], 1 - k], [keys[i][1], k]]; }
  return [[keys.at(-1)[1], 1]];
};
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), wrapA = a => a - TAU * Math.round(a / TAU), pw = (s, e) => Math.sign(s) * Math.abs(s) ** e;
const swingTwist = q => { const l = Math.hypot(q.y, q.w), tw = l < 1e-5 ? Q() : new THREE.Quaternion(0, q.y / l, 0, q.w / l); if (tw.w < 0) tw.set(0, -tw.y, 0, -tw.w); return [q.clone().multiply(tw.clone().invert()), tw]; };
const basis = (y, z) => { y = y.clone().normalize(); const x = V().crossVectors(y, z); if (x.lengthSq() < 1e-8) x.set(1, 0, 0); x.normalize(); return Q().setFromRotationMatrix(M4().makeBasis(x, y, V().crossVectors(x, y))); };

// ---------- texture painting ----------
const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { c }; return t; };
const brush = (g, pts, w, col, a = 1) => { for (const k of [2.6, 2, 1.45, .95]) stroke(g, pts, w * k, col, a * .15); }; // soft stain
function stroke(g, pts, w, col, a = 1) { // tapered thread through points
  const n = 10, last = pts.length - 1, P = k => { const f = clamp(k) * last, i = Math.min(last - 1, Math.floor(f)), s = f - i, p = pts[Math.max(0, i - 1)], q = pts[i], r = pts[i + 1], u = pts[Math.min(last, i + 2)]; return [0, 1].map(c => .5 * (2 * q[c] + (r[c] - p[c]) * s + (2 * p[c] - 5 * q[c] + 4 * r[c] - u[c]) * s * s + (3 * q[c] - p[c] - 3 * r[c] + u[c]) * s * s * s)); };
  const m = n * last, L = [], R = [];
  for (let i = 0; i <= m; i++) { const k = i / m, p = P(k), q = P(k + .01), o = P(k - .01); let dx = q[0] - o[0], dy = q[1] - o[1]; const l = Math.hypot(dx, dy) || 1, h = w / 2 * Math.sin(PI * (k * .92 + .05)) ** .7; dx *= h / l; dy *= h / l; L.push([p[0] - dy, p[1] + dx]); R.unshift([p[0] + dy, p[1] - dx]); }
  g.save(); g.globalAlpha *= a; g.fillStyle = col; path(g, [...L, ...R]); g.fill(); g.restore();
}
function blots(g, w, h, r, n, col, a, s = 1) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = (.02 + r() * .07) * w * s, gr = g.createRadialGradient(0, 0, 0, 0, 0, q); gr.addColorStop(0, col); gr.addColorStop(.6, col); gr.addColorStop(1, col + '00'); const al = a * (.4 + r() * .6), sy = .5 + r(); for (const o of x < q ? [0, w] : x > w - q ? [0, -w] : [0]) { g.save(); g.globalAlpha *= al; g.fillStyle = gr; g.translate(x + o, y); g.scale(1, sy); g.fillRect(-q, -q, 2 * q, 2 * q); g.restore(); } }
}
function vein(g, r, x, y, a, len, w, col, depth = 2, al = .8) { const p = [[x, y]]; for (let i = 0; i < 4; i++) { a += (r() - .5) * .9; x += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; p.push([x, y]); if (depth && r() < .55) vein(g, r, x, y, a + (r() < .5 ? -.8 : .8), len * .55, w * .65, col, depth - 1, al); } brush(g, p, w, col, al); }
function rag(pts, r, j, n = 5) { const o = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (let k = 0; k < n; k++) o.push([lerp(p[0], q[0], k / n) + (r() - .5) * j, lerp(p[1], q[1], k / n) + (r() - .5) * j * 1.6]); }); return o; }
function path(g, P, close = true) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); }
const erase = (g, P) => { g.save(); path(g, P); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fill(); g.restore(); };
function hole(g, r, pts, j = 14, k = 1) { // burnt-edged tear with threads
  const P = rag(pts, r, j), c = [0, 1].map(i => pts.reduce((a, q) => a + q[i] / pts.length, 0)); g.save(); g.lineJoin = 'round'; path(g, P); g.strokeStyle = COL.rot; g.globalAlpha = .2; for (const q of [34, 24, 14, 6]) { g.lineWidth = q * k; g.stroke(); } g.restore(); erase(g, P);
  for (let i = 0; i < P.length; i += 4) { const p = P[i], f = .3 + r() * .25; stroke(g, [p, [lerp(p[0], c[0], .22), lerp(p[1], c[1], .22) + 10], [lerp(p[0], c[0], f), lerp(p[1], c[1], f) + 24]], 3 * k, COL.kurtaD); }
}
function hem(g, w, h, r, y0, y1, step = 24, lw = 20) { const e = [[-20, h + 20]]; for (let x = -20; x < w + 40; x += step) e.push([x, lerp(y0, y1, r())]); e.push([w + 40, h + 20]); g.save(); path(g, e); g.globalAlpha = .22; g.strokeStyle = COL.rot; for (const q of [2, 1.4, .9, .4]) { g.lineWidth = lw * q; g.stroke(); } g.restore(); erase(g, e); }
function border(g, P, w) { g.save(); g.lineJoin = 'round'; path(g, P, false); for (const [c, k] of [[COL.rot, 1.4], [COL.stitch, 1.12], [COL.band, .84]]) { g.strokeStyle = c; g.lineWidth = w * k; g.stroke(); } g.strokeStyle = COL.stitch; g.lineWidth = w * .34; g.setLineDash([w * .3, w * .42]); g.stroke(); g.restore(); }
function fade(g, w, h, y0, y1, rgb, a) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(1, `rgba(${rgb},${a})`); g.fillStyle = gr; g.fillRect(0, Math.min(y0, y1), w, h * 2); }
function cloth(g, w, h, r, base, dark, folds) {
  g.fillStyle = base; g.fillRect(0, 0, w, h); blots(g, w, h, r, 26, dark, .4, 1.5);
  for (let i = 0; i < folds; i++) { const x = r() * w, y = r() * h * .7, l = h * (.2 + r() * .35), d = (r() - .5) * w * .05; brush(g, [[x, y], [x + d, y + l * .5], [x + d * .4, y + l]], 5 + r() * 12, dark, .75); }
}
const RIB = '42,42,46', ROT = '16,17,21';
const texSkinTorso = () => tex(1024, 1024, (g, w, h) => { // y 1.77 (top) .. 1.18
  const r = rng(11), Y = y => (1.77 - y) / .59 * h, X = th => (th / TAU + .5) * w; g.fillStyle = COL.skin; g.fillRect(0, 0, w, h); { const G = g.createLinearGradient(0, 0, 0, Y(1.5)); G.addColorStop(0, '#b9aaa1'); G.addColorStop(.45, '#aa9f99'); G.addColorStop(1, COL.skin); g.fillStyle = G; g.fillRect(0, 0, w, Y(1.5)); } /* the neck carries the colour of his face */ blots(g, w, h, r, 30, COL.skinD, .28, 1.4);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const p = []; for (let a = .28; a < 2; a += .28) p.push([X(s * a), Y(1.286 + k * .027 - .03 * Math.sin(a * .9) - .0135)]); brush(g, p, 17, COL.skinD, .95); }
  brush(g, [[X(0), Y(1.51)], [X(.01), Y(1.43)], [X(-.01), Y(1.34)]], 10, COL.skinD, .8); brush(g, [[X(0), Y(1.33)], [X(.01), Y(1.26)], [X(0), Y(1.19)]], 9, COL.skinD, .8);
  for (const s of [-1, 1]) {
    brush(g, [[X(s * .13), Y(1.541)], [X(s * .5), Y(1.549)], [X(s * 1.1), Y(1.572)]], 17, COL.skinD, .95); for (let i = 0; i < 3; i++) brush(g, [[X(s * .12), Y(1.522 - i * .022)], [X(s * .26), Y(1.517 - i * .023)], [X(s * (.42 + i * .05)), Y(1.518 - i * .02)]], 9, COL.skinD, .7); brush(g, [[X(s * .12), Y(1.468)], [X(s * .5), Y(1.452)], [X(s * .95), Y(1.478)]], 14, COL.skinD, .8);
    brush(g, [[X(s * .2), Y(1.6)], [X(s * .75), Y(1.66)], [X(s * 1.5), Y(1.75)]], 14, '#8a7d77', .5); brush(g, [[X(s * .08), Y(1.61)], [X(s * .16), Y(1.67)], [X(s * .42), Y(1.75)]], 10, '#8a7d77', .45); brush(g, [[X(s * 2.5), Y(1.6)], [X(s * 2.6), Y(1.67)], [X(s * 2.5), Y(1.75)]], 22, COL.skinD, .9);
  }
  for (const [a, y] of [[-.45, 1.56], [.3, 1.55], [.62, 1.54], [.95, 1.42], [-1.1, 1.4], [2.3, 1.5]]) vein(g, r, X(a), Y(y), 1.57 + (r() - .5) * .6, 190, 4, COL.vein, 1, .45); for (const a of [-.8, .75, 2.4]) vein(g, r, X(a), Y(1.62), -1.5, 200, 4, '#857b82', 1, .4);
});
const texArm = () => tex(512, 2048, (g, w, h) => { // arm-local y 0 .. -.768, u .5 = front (biceps), .75 = outer / back of the hand
  const r = rng(23), Y = y => -y / .768 * h; g.fillStyle = COL.skin; g.fillRect(0, 0, w, h); blots(g, w, h, r, 26, COL.skinD, .3, 1.6);
  brush(g, [[w * .37, Y(-.1)], [w * .33, Y(-.2)], [w * .42, Y(-.29)]], 20, COL.skinD, .9); brush(g, [[w * .64, Y(-.11)], [w * .68, Y(-.2)], [w * .58, Y(-.3)]], 20, COL.skinD, .9); brush(g, [[w * .9, Y(-.12)], [w * .93, Y(-.2)], [w * .97, Y(-.3)]], 16, COL.skinD, .7);
  for (let i = 0; i < 10; i++) vein(g, r, w * (.2 + r() * .7), Y(-.12 - r() * .3), 1.5 + (r() - .5), 330, 8, COL.vein);
  fade(g, w, h, Y(-.37), Y(-.53), RIB, 1); for (let i = 0; i < 24; i++) { const x = r() * w; brush(g, [[x, Y(-.5)], [x + (r() - .5) * 60, Y(-.43)], [x + (r() - .5) * 90, Y(-.3 - r() * .08)]], 9 + r() * 15, COL.black); }
  for (const u of [.19, .245, .3, .68, .74, .8]) brush(g, [[w * u, Y(-.42)], [w * (u + .01), Y(-.55)], [w * u, Y(-.66)]], 9, '#5a5350', .75);
  for (const u of [.64, .705, .77, .835]) brush(g, [[w * .74, Y(-.665)], [w * lerp(.74, u, .8), Y(-.71)], [w * u, Y(-.752)]], 10, '#5d5552', .85);
  for (let i = 0; i < 9; i++) vein(g, r, r() * w, Y(-.5 - r() * .2), 1.4 + r() * .4, 200, 6, '#40303a');
});
const texLeg = () => tex(512, 1024, (g, w, h) => {
  const r = rng(31); g.fillStyle = COL.skin; g.fillRect(0, 0, w, h); blots(g, w, h, r, 22, COL.skinD, .35, 1.8); for (const u of [.42, .58]) brush(g, [[w * u, h * .5], [w * u, h * .7], [w * (.5 + (u - .5) * .6), h * .95]], 12, COL.skinD, .9);
  brush(g, [[w * .4, h * .3], [w * .5, h * .36], [w * .6, h * .3]], 14, COL.skinD, .9); for (const u of [.3, .56, .72]) vein(g, r, w * u, h * .6, 1.55, 260, 6, COL.vein, 1); fade(g, w, h, h * .8, h * .97, '92,94,94', 1);
});
const texFoot = () => tex(512, 512, (g, w, h) => {
  const r = rng(37); g.fillStyle = '#5c5e60'; g.fillRect(0, 0, w, h); fade(g, w, h, h * .4, h, RIB, 1); for (const u of [.4, .455, .51, .56, .61]) brush(g, [[w * .5, h * .25], [w * lerp(.5, u, .6), h * .6], [w * u, h * .97]], 9, '#707274', .8); for (let i = 0; i < 3; i++) vein(g, r, w * (.4 + i * .1), h * .4, 1.5, 200, 5, COL.vein, 1);
});
const texFinger = () => tex(128, 256, (g, w, h) => { g.fillStyle = COL.black; g.fillRect(0, 0, w, h); for (const y of [.42, .74]) for (let i = -1; i < 2; i++) brush(g, [[w * .55, h * y + i * 8], [w * .75, h * y + i * 8 + 2], [w * .95, h * y + i * 8]], 4, i ? '#5a5350' : '#141019', .9); brush(g, [[w * .75, h * .06], [w * .75, h * .2], [w * .75, h * .37]], 9, '#5a5350', .7); });
const texKurta = () => tex(1024, 1024, (g, w, h) => { // y 1.635 (top) .. 1.14
  const r = rng(41), Y = y => (1.635 - y) / .495 * h, X = th => (th / TAU + .5) * w, P = a => a.map(p => [X(p[0]), Y(p[1])]); cloth(g, w, h, r, COL.kurta, COL.kurtaD, 26);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) brush(g, P([[s * 1.5, 1.53 - i * .015], [s * (1.1 - i * .05), 1.47 - i * .035], [s * (.5 - i * .06), 1.42 - i * .045]]), 13, COL.kurtaD, .85); for (let i = 0; i < 9; i++) brush(g, P([[s * (.2 + i * .33), 1.17], [s * (.24 + i * .32), 1.23], [s * (.18 + i * .33), 1.29 + r() * .05]]), 14, COL.kurtaD, .9); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) brush(g, P([[s * (3.05 - i * .1), 1.55 - i * .05], [s * (2.6 - i * .08), 1.5 - i * .055], [s * (2.1 - i * .05), 1.49 - i * .06]]), 15, COL.kurtaD, .85);
  fade(g, w, h, Y(1.42), Y(1.15), ROT, .15); blots(g, w, h, r, 26, COL.rot, .7, 1.5); for (let i = 0; i < 16; i++) { const x = r() * w; brush(g, [[x, Y(1.14)], [x + 6, Y(1.2)], [x + (r() - .5) * 40, Y(1.24 + r() * .1)]], 14 + r() * 22, COL.rot, .9); }
  for (let i = 0; i < 3; i++) for (const e of [0, w]) { const x = e + (i - 1) * 4, y = Y(1.245 + i * .03), d = i === 1 ? 24 : 18; g.save(); g.globalAlpha = .9; path(g, [[x, y - d * 1.5], [x + d, y], [x, y + d * 1.5], [x - d, y]]); g.strokeStyle = COL.stitch; g.lineWidth = 7; g.stroke(); g.restore(); }
  const neck = P([[-3.3, 1.607], [-1.5, 1.607], [-.72, 1.6], [-.4, 1.52], [-.1, 1.405], [0, 1.385], [.1, 1.405], [.4, 1.52], [.72, 1.6], [1.5, 1.607], [3.3, 1.607]]); border(g, neck, 30); erase(g, [[-40, -40], ...neck, [w + 40, -40]]);
  hole(g, r, P([[.32, 1.53], [.62, 1.545], [.55, 1.47], [.22, 1.43]]), 16); // torn collar
  hole(g, r, P([[.02, 1.41], [.1, 1.37], [-.16, 1.3], [-.34, 1.255], [-.2, 1.33]]), 12); // gash down the belly
  hole(g, r, P([[.62, 1.415], [1.05, 1.44], [1.6, 1.4], [1.72, 1.35], [1.4, 1.285], [.95, 1.3], [.7, 1.345]]), 20); // left ribs
  hole(g, r, P([[-.75, 1.39], [-1.2, 1.375], [-1.45, 1.345], [-1.0, 1.345]]), 12); hole(g, r, P([[-.8, 1.325], [-1.25, 1.31], [-1.4, 1.285], [-.95, 1.29]]), 12);
  for (let i = 0; i < 3; i++) hole(g, r, P([[2 + i * .3, 1.52 - i * .012], [2.12 + i * .3, 1.52 - i * .012], [2.5 + i * .3, 1.36 - i * .02], [2.42 + i * .3, 1.36 - i * .02]]), 10); // claw rips on the back
});
const texSleeve = () => tex(1024, 512, (g, w, h) => { const r = rng(43); cloth(g, w, h, r, COL.kurta, COL.kurtaD, 12); for (let i = 0; i < 12; i++) { const x = w * (i + r()) / 12; brush(g, [[x, h * .3], [x + 20, h * .55], [x - 8, h * .85]], 16, COL.kurtaD, .8); } border(g, [[-9, h * .84], [w + 9, h * .84]], 30); blots(g, w, h, r, 10, COL.rot, .6); hem(g, w, h, r, h * .8, h * .985, 22); hole(g, r, [[w * .62, h * .5], [w * .74, h * .46], [w * .8, h * .66], [w * .66, h * .72]], 16); });
const texSkirt = () => tex(2048, 1024, (g, w, h) => { const r = rng(47), W = 512; for (let k = 0; k < 4; k++) {
  g.save(); g.translate(k * W, 0); g.beginPath(); g.rect(0, 0, W, h); g.clip(); cloth(g, W, h, r, COL.kurta, COL.kurtaD, 6); for (let i = 0; i < 7; i++) { const x = W * (i + .3 + r() * .4) / 7; brush(g, [[x, -40], [x + 6, h * .4], [x + (r() - .5) * 40, h * .95]], 26, COL.kurtaD, .85); }
  border(g, [[26, -40], [26, h * .84], [W - 26, h * .84], [W - 26, -40]], 34); fade(g, W, h, h * .15, h * .9, ROT, .45); blots(g, W, h, r, 14, COL.rot, .7, 1.6); for (let i = 0; i < 9; i++) { const x = r() * W; brush(g, [[x, h * 1.02], [x + 8, h * .85], [x + (r() - .5) * 40, h * (.45 + r() * .25)]], 20 + r() * 20, COL.rot, .95); }
  const a = [[.3, .55], [.62, .4], [.45, .72], [.7, .6]][k]; hole(g, r, [[W * a[0], h * a[1]], [W * (a[0] + .16), h * (a[1] - .04)], [W * (a[0] + .13), h * (a[1] + .12)], [W * (a[0] + .03), h * (a[1] + .15)]], 16); for (let i = 0; i < 5; i++) { const x = W * (i + .25 + r() * .6) / 5, t = h * (.52 + r() * .34), q = 9 + r() * 20; hole(g, r, [[x, t], [x + q, h + 20], [x - q, h + 20]], 9, .8); } g.restore(); } });
const texDhoti = () => tex(1024, 2048, (g, w, h) => { // leg-local y .088 .. -.85
  const r = rng(53), Y = y => (.088 - y) / .938 * h; cloth(g, w, h, r, COL.dhoti, COL.dhotiD, 10);
  for (let i = 0; i < 9; i++) { const x = w * (i + r() * .8) / 9, y = .02 - r() * .25, d = (r() - .3) * 150; brush(g, [[x, Y(y)], [x + d * .5, Y(y - .16)], [x + d, Y(y - .3 - r() * .12)]], 12 + r() * 26, COL.dhotiD, .75); } for (let i = 0; i < 22; i++) { const x = w * (i + r() * .8) / 22; brush(g, [[x + 10 * (r() - .5), Y(-.6 - r() * .1)], [x, Y(-.72)], [x, Y(-.785)]], 10 + r() * 14, COL.dhotiD, .9); }
  const edge = [[w * .66, Y(-.02)], [w * .72, Y(-.2)], [w * .8, Y(-.38)], [w * .87, Y(-.55)], [w * .9, Y(-.72)]]; g.save(); g.lineJoin = 'round'; path(g, edge, false); g.strokeStyle = '#4d1d1e'; g.lineWidth = 26; g.stroke(); g.strokeStyle = COL.dhotiD; g.lineWidth = 4; g.stroke(); g.restore();
  for (let i = 0; i < 7; i++) brush(g, [[w * (.3 + r() * .1), Y(-.45 - i * .025)], [w * .5, Y(-.47 - i * .027)], [w * (.62 + r() * .1), Y(-.45 - i * .025)]], 9, COL.dhotiD, .7);
  blots(g, w, h, r, 30, '#3b3138', .5, 1.5); blots(g, w, h, r, 5, '#4a1f22', .35); fade(g, w, h, Y(-.55), Y(-.85), '26,25,26', .9); hem(g, w, h, r, Y(-.8), Y(-.848), 26, 16);
  hole(g, r, [[w * .46, Y(-.455)], [w * .6, Y(-.44)], [w * .64, Y(-.5)], [w * .55, Y(-.555)], [w * .47, Y(-.53)]], 24); hole(g, r, [[w * .66, Y(-.3)], [w * .8, Y(-.285)], [w * .77, Y(-.325)]], 16); hole(g, r, [[w * .12, Y(-.6)], [w * .19, Y(-.59)], [w * .18, Y(-.68)], [w * .13, Y(-.69)]], 14);
});
const texBand = (seed, base, dark) => tex(512, 256, (g, w, h) => { const r = rng(seed); cloth(g, w, h, r, base, dark, 0); for (let i = 0; i < 9; i++) { const y = h * (i + .5) / 9; brush(g, [[r() * w * .4, y], [w * .5, y + (r() - .5) * 26], [w * (.6 + r() * .4), y]], 10, dark, .8); } blots(g, w, h, r, 14, COL.rot, .45); }, true);
const texTail = () => tex(256, 1024, (g, w, h) => { const r = rng(61); cloth(g, w, h, r, COL.scarf, COL.scarfD, 0); for (let i = 0; i < 6; i++) { const x = w * (i + .5) / 6; brush(g, [[x, -20], [x + (r() - .5) * 50, h * .5], [x, h]], 13, COL.scarfD, .85); } fade(g, w, h, h * .5, h, ROT, .55); blots(g, w, h, r, 14, COL.rot, .45, 2); hole(g, r, [[w * .55, h * .62], [w * .8, h * .6], [w * .75, h * .7], [w * .6, h * .71]], 14, .6); hole(g, r, [[w * .2, h * .8], [w * .4, h * .78], [w * .38, h * .88]], 12, .6); });
const texWrap = () => tex(512, 512, (g, w, h) => { const r = rng(67); cloth(g, w, h, r, COL.wrap, '#4a4148', 0); for (let i = -2; i < 9; i++) { const y = h * i / 7.5; brush(g, [[-20, y], [w * .5, y + h * .066], [w + 20, y + h * .133]], 12, '#2a222b'); brush(g, [[-20, y + 24], [w * .5, y + h * .066 + 24], [w + 20, y + h * .133 + 24]], 5, '#5a5056', .8); }
  blots(g, w, h, r, 16, '#33232b', .7, 1.4); hole(g, r, [[w * .3, h * .36], [w * .5, h * .4], [w * .47, h * .49], [w * .28, h * .45]], 10, .7); hole(g, r, [[w * .74, h * .7], [w * .95, h * .73], [w * .92, h * .82], [w * .76, h * .79]], 10, .7); hem(g, w, h, r, h * .92, h * .99, 20, 9); g.save(); g.translate(0, h); g.scale(1, -1); hem(g, w, h, r, h * .92, h * .99, 20, 9); g.restore(); });
const texStrip = () => tex(64, 256, (g, w, h) => { cloth(g, w, h, rng(5), COL.wrap, '#4a4148', 0); blots(g, w, h, rng(6), 8, '#33232b', .7, 3); fade(g, w, h, h * .4, h, ROT, .8); });
function drawDigits(g, w, h, s) { const r = rng(71); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; for (let i = 0; i < 45; i++) { const x = (i % 5 + .3 + r() * .4) * w / 5, y = (Math.floor(i / 5) + .2 + r() * .7) * h / 9, d = s && r() < .4 ? s : String(Math.floor(r() * 90) + 1); g.save(); g.font = `900 ${20 + r() * 16}px Ink`; g.globalAlpha = .35 + r() * .65; g.translate(x, y); g.rotate((r() - .5) * .6); g.fillText(d, 0, 0); g.restore(); } }

// ---------- body profiles (bind pose, metres) ----------
const pHW = curve([[.96, .03], [.985, .09], [1.03, .138], [1.10, .150], [1.17, .128], [1.22, .114], [1.28, .117], [1.36, .140], [1.44, .163], [1.50, .176], [1.555, .183], [1.585, .170], [1.605, .118], [1.625, .066], [1.65, .050], [1.70, .0455], [1.77, .049], [1.85, .054]]);
const pDF = curve([[.96, .02], [.985, .05], [1.03, .085], [1.10, .092], [1.17, .076], [1.22, .070], [1.28, .078], [1.36, .106], [1.44, .118], [1.50, .112], [1.555, .090], [1.585, .074], [1.605, .064], [1.625, .056], [1.65, .051], [1.70, .048], [1.77, .047], [1.85, .040]]);
const pDB = curve([[.96, .02], [.985, .07], [1.03, .112], [1.10, .108], [1.17, .084], [1.22, .080], [1.28, .086], [1.36, .102], [1.44, .114], [1.50, .114], [1.555, .098], [1.585, .084], [1.605, .070], [1.625, .058], [1.65, .052], [1.70, .050], [1.77, .054], [1.85, .062]]);
const pCZ = curve([[1.5, 0], [1.60, -.010], [1.65, -.014], [1.72, -.009], [1.77, -.005], [1.85, -.006]]);
function torso(th, y, off = 0) { const e = lerp(.86, 1, smooth(1.56, 1.62, y)), s = pw(Math.sin(th), e), c = pw(Math.cos(th), e); return [(pHW(y) + off) * s, y, pCZ(y) + ((c > 0 ? pDF(y) : pDB(y)) + off) * c]; }
function torsoSkinDisp(th, y) {
  th = wrapA(th); const a = Math.abs(th), rib = Math.cos((y - 1.286 + .03 * Math.sin(Math.min(a, 2) * .9)) / .027 * TAU);
  let d = -.010 * bump(y, 1.235, .045) * smooth(1.35, .8, a) + .0072 * rib * smooth(.2, .45, a) * (1 - smooth(1.8, 2.2, a)) * smooth(1.25, 1.29, y) * (1 - smooth(1.44, 1.48, y)) - .005 * bump(a, 0, .12) * smooth(1.33, 1.38, y) * (1 - smooth(1.55, 1.57, y)); // ribs, sternum
  d += .006 * bump(a, .5, .4) * bump(y, 1.485, .03); // thin pectoral
  d += .0145 * bump(y, 1.562 + .012 * a, .009) * smooth(.06, .16, a) * (1 - smooth(1.0, 1.35, a)) - .011 * bump(y, 1.586, .014) * bump(a, .55, .4); // collarbones
  d += .009 * bump(y, 1.60 + (a - .16) * .1, .02) * smooth(.05, .2, a) * (1 - smooth(1.5, 1.8, a)) * smooth(1.6, 1.63, y) + .009 * bump(a, 0, .2) * bump(y, 1.69, .014) + (.0085 * bump(a, lerp(.22, 1.75, clamp((y - 1.6) / .14)), .17) - .006 * bump(a, .5, .35) - .003 * bump(a, 0, .5) + .0035 * bump(a, 2.6, .25)) * smooth(1.6, 1.635, y); // neck cords, adam's apple
  return d + .004 * bump(PI - a, 0, .12) * (Math.cos(y / .032 * TAU) * .6 + .4) * smooth(1.2, 1.25, y) + .005 * bump(a, 2.35, .3) * bump(y, 1.46, .05); // spine, shoulder blades
}
const torsoChain = chain([[1.76, 'head'], [1.715, 'neck'], [1.665, 'neck'], [1.60, 'chest'], [1.40, 'chest'], [1.29, 'spine'], [1.24, 'spine'], [1.13, 'hips']]);
const torsoW = (x, y) => { const k = smooth(.09, .19, Math.abs(x)) * smooth(1.40, 1.54, y) * .9, w = torsoChain(y).map(([b, q]) => [b, q * (1 - k)]); if (k > .001) w.push(['clav' + (x > 0 ? 'L' : 'R'), k]); return w; };

const aX = curve([[-.768, .013], [-.74, .0165], [-.70, .0175], [-.67, .018], [-.63, .021], [-.56, .0235], [-.47, .0275], [-.41, .0305], [-.345, .0315], [-.29, .0275], [-.2, .0325], [-.12, .036], [-.05, .041], [0, .042]]);
const aZ = curve([[-.768, .039], [-.74, .0415], [-.70, .035], [-.67, .026], [-.63, .025], [-.56, .0255], [-.47, .029], [-.41, .0315], [-.345, .0315], [-.29, .029], [-.2, .0335], [-.12, .037], [-.05, .042], [0, .042]]);
const aC = curve([[-.768, .0265], [-.74, .027], [-.70, .013], [-.67, .002], [-.63, 0], [0, 0]]);
function arm(th, y, off = 0) { // arm-local (left): +X outer / back of the hand, +Z biceps / thumb side
  const G = (c, w) => Math.exp(-((wrapA(th - c) / w) ** 2)), hd = 1 - smooth(-.70, -.66, y), e = lerp(1, .72, hd), z = Math.cos(th); let d = 0;
  d += .008 * G(.1, .75) * bump(y, -.175, .065) + .007 * G(2.7, .6) * bump(y, -.15, .07) - .003 * (G(1.35, .25) + G(-1.3, .25)) * bump(y, -.18, .08) + .009 * G(PI, .4) * bump(y, -.345, .018) - .003 * G(0, .5) * bump(y, -.335, .02); // biceps, triceps, elbow point
  d += .006 * G(.9, .5) * bump(y, -.40, .05) + .005 * G(-1.0, .5) * bump(y, -.42, .06) + .005 * G(2.2, .35) * bump(y, -.648, .012); // forearm bellies, ulna
  d += .0044 * smooth(-.68, -.64, y) * (1 - smooth(-.5, -.43, y)) * (G(-1.42, .13) + G(-1.85, .12) + G(1.25, .13) + G(1.75, .13) + .8 * G(2.3, .13)); // tendons
  d += .009 * G(0, .55) * bump(y, -.708, .024); // web of the thumb
  d += hd * G(PI / 2, .9) * (.0024 * Math.cos((z - .2) * PI * 4) * smooth(-.758, -.72, y) + .004 * bump(y, -.752, .012)); // back of the hand
  const s = pw(Math.sin(th), e), c = pw(z, e); return [aC(y) + (aX(y) + off + d) * s, y, (aZ(y) + off + d) * c];
}
const armChain = chain([[.055, 'clav'], [0, 'sh0'], [-.055, 'up0'], [-.17, 'up1'], [-.29, 'upper'], [-.345, 'el'], [-.40, 'fore'], [-.50, 'fw1'], [-.63, 'fw2'], [-.67, 'wr'], [-.695, 'hd'], [-.725, 'hd'], [-.757, 'gp']]);

const lR = curve([[-1.075, .024], [-1.03, .0275], [-.98, .0265], [-.90, .0265], [-.80, .031], [-.70, .038], [-.60, .046], [-.515, .056], [-.44, .062], [-.3, .071], [-.2, .074]]);
function leg(th, y) {
  const G = (c, w) => Math.exp(-((wrapA(th - c) / w) ** 2)); let d = .009 * G(PI, .7) * bump(y, -.67, .07) - .003 * (G(.5, .2) + G(-.5, .2)) * bump(y, -.75, .1) + .0055 * G(0, .2) * bump(y, -.80, .15) + .008 * G(0, .5) * bump(y, -.515, .022) - .004 * G(0, .4) * bump(y, -.555, .012); // calf, shin ridge, kneecap
  d += .005 * G(PI, .2) * bump(y, -.95, .05) - .006 * (G(PI - .7, .3) + G(PI + .7, .3)) * bump(y, -.96, .05) + .009 * (G(PI / 2, .4) * bump(y, -1.012, .013) + G(-PI / 2, .4) * bump(y, -1.004, .013)); const r = lR(y) + d; return [r * Math.sin(th), y, r * Math.cos(th)]; // achilles, ankle bones
}
const legChain = chain([[.075, 'hips'], [0, 'hp0'], [-.07, 'th0'], [-.25, 'th1'], [-.42, 'thigh'], [-.515, 'kn'], [-.60, 'shin'], [-.80, 'sf1'], [-.95, 'sf2'], [-1.015, 'an'], [-1.04, 'foot']]);
const dR = curve([[-.85, .062], [-.81, .056], [-.787, .044], [-.765, .044], [-.735, .066], [-.68, .078], [-.60, .078], [-.515, .075], [-.45, .080], [-.3, .090], [-.12, .097], [0, .096], [.045, .083], [.075, .058], [.088, .012]]);
function dhoti(th, y) { const g = smooth(-.55, -.72, y) * (1 - smooth(-.735, -.765, y)), q0 = 11 * th + 2 * Math.sin(y * 7) + 1.2 * Math.sin(th * 2 + y * 6), p = Math.sin(q0 + .7 * Math.sin(q0)), d = .0068 * p * (.6 + .4 * Math.sin(th * 3 + 1 + y * 3)) * smooth(.06, -.12, y) * (1 - .3 * g) + .003 * Math.sin(11 * th + 1) * smooth(-.6, -.75, y) + .0035 * Math.sin(y * 95 + 2.4 * Math.sin(th * 2)) * bump(y, -.60, .09), r = dR(y) + d; return [r * Math.sin(th), y, r * Math.cos(th)]; }

// ---------- lofted grids ----------
function grid(nu, nv, P, W, o = {}) { // P(u, v) -> [x,y,z], W(u, v, p) -> [[bone, w]...]; v runs down the canvas; closed around u; winding is fixed automatically
  const pos = [], uv = [], bn = [], idx = [], q = V(), [a0, b0, a1, b1] = o.uv || [0, 0, 1, 1], n1 = nu + 1, sf = o.mir ? 'R' : 'L';
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = P(i === nu ? 0 : u, v), w = W(u, v, p); q.set(...p); if (o.m) q.applyMatrix4(o.m); pos.push(o.mir ? -q.x : q.x, q.y, q.z); uv.push(lerp(a0, a1, o.uflip ? 1 - u : u), 1 - lerp(b0, b1, v)); bn.push(o.sfx ? w.map(([b, k]) => [b === 'hips' ? b : b + sf, k]) : w); }
  const c = []; for (let j = 0; j <= nv; j++) { const s = V(); for (let i = 0; i < nu; i++) { const k = (j * n1 + i) * 3; s.x += pos[k]; s.y += pos[k + 1]; s.z += pos[k + 2]; } c.push(s.divideScalar(nu)); }
  let vol = 0; const A = V(), B = V(), C = V(); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * n1 + i, b = a + 1, d = a + n1, e = d + 1; A.fromArray(pos, a * 3); B.fromArray(pos, b * 3).sub(A); C.fromArray(pos, d * 3).sub(A); vol += B.cross(C).dot(A.sub(o.torus ? V(...o.torus(i / nu)) : c[j])); idx.push(a, b, d, b, e, d); }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  return { pos, uv, bn, idx };
}
const both = f => [f(false), f(true)]; // left, mirrored right
// thin closed cloth sheet, rewritten every frame from its centre points
class Slab {
  constructor(nu, nv, mat, uvOf, ink) {
    this.nu = nu; this.nv = nv; const n = this.n = (nu + 1) * (nv + 1), g = new THREE.BufferGeometry(), uv = [], idx = []; for (let s = 0; s < 2; s++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.push(...uvOf(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c, a + n, c + n, b + n, b + n, c + n, d + n); }
    for (const k of ['position', 'normal', 'onormal']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.p = Array.from({ length: n }, () => V()); this.nn = this.p.map(() => V()); this.g = g; this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  at(i, j) { return this.p[j * (this.nu + 1) + i]; }
  finish(th) {
    const { nu, nv, n, g } = this, P = g.attributes.position.array, N = g.attributes.normal.array, O = g.attributes.onormal.array, du = V(), dv = V(), m = V(), o = V();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i, p = this.p[k]; du.copy(this.at(Math.min(nu, i + 1), j)).sub(this.at(Math.max(0, i - 1), j)).normalize(); dv.copy(this.at(i, Math.min(nv, j + 1))).sub(this.at(i, Math.max(0, j - 1))).normalize(); m.crossVectors(du, dv).normalize(); this.nn[k].copy(m);
      o.set(0, 0, 0); if (i === 0) o.sub(du); if (i === nu) o.add(du); if (j === nv) o.add(dv); if (j === 0) o.sub(dv); const rim = i === 0 || i === nu || j === 0 || j === nv, h = rim ? 0 : th / 2, a = rim ? .25 : 1;
      for (let s = 0; s < 2; s++) { const q = (k + s * n) * 3, z = s ? -1 : 1; P[q] = p.x + m.x * h * z; P[q + 1] = p.y + m.y * h * z; P[q + 2] = p.z + m.z * h * z; N[q] = m.x * z; N[q + 1] = m.y * z; N[q + 2] = m.z * z; O[q] = o.x + m.x * z * a; O[q + 1] = o.y + m.y * z * a; O[q + 2] = o.z + m.z * z * a; }
    }
    for (const k of ['position', 'normal', 'onormal']) g.attributes[k].needsUpdate = true;
  }
}
const _d = V(), _c = V(); // push p out of capsules [{a, b, r, r2}] (r at a, r2 at b)
function push(p, caps, m) { for (const c of caps) { _d.subVectors(c.b, c.a); const t = clamp(_c.subVectors(p, c.a).dot(_d) / (_d.lengthSq() || 1)); _c.copy(c.a).addScaledVector(_d, t); const R = lerp(c.r, c.r2 ?? c.r, t) + m, l = p.distanceTo(_c); if (l < R && l > 1e-5) p.sub(_c).multiplyScalar(R / l).add(_c); } return p; }

// ---------- fingers (canonical left hand, hand-local: palm faces -X, thumb side +Z, sword handle along Z through (0,-.065,0)) ----------
const GY = -.065, FING = [
  { b: [.0245, -.087, .0305], r: .0098, L: [.042, .034, .024], q: .13, o: [22, 48, 76] }, { b: [.0275, -.091, .0102], r: .0102, L: [.046, .038, .025], q: .03, o: [14, 44, 74] },
  { b: [.0265, -.088, -.0104], r: .0098, L: [.043, .035, .024], q: -.07, o: [20, 52, 82] }, { b: [.0225, -.082, -.0300], r: .0086, L: [.034, .027, .021], q: -.18, o: [28, 60, 92] }];
for (const f of FING) { // grip angles: every joint sits on a circle around the handle
  let p = [f.b[0], f.b[1] - GY]; f.g = [];
  for (const L of f.L) { const d = Math.hypot(...p), R = .0335, a = (R * R - d * d - L * L) / (2 * d), h = Math.sqrt(Math.max(0, L * L - a * a)), ux = p[0] / d, uy = p[1] / d, step = [ux * a + uy * h, uy * a - ux * h]; let A = Math.atan2(-step[0], -step[1]) / PI * 180; while (f.g.length && A < f.g.at(-1)) A += 360; f.g.push(A); p = [p[0] + step[0], p[1] + step[1]]; }
}
const TH = { b: [.008, -.026, .024], r: .0112, g: [[-.010, -.037, .044], [-.030, -.056, .0525], [-.0275, -.0815, .0505]], o: [[-.010, -.050, .050], [-.018, -.082, .066], [-.024, -.108, .074]] };
{ const diff = a => a.map((q, i) => V(...q).sub(V(...(i ? a[i - 1] : TH.b)))); TH.gd = diff(TH.g); TH.L = TH.gd.map(d => d.length()); TH.od = diff(TH.o); [...TH.gd, ...TH.od].forEach(d => d.normalize()); }
const TOES = [[-.0265, .046, .0135], [-.0045, .049, .0102], [.0125, .045, .0095], [.0265, .038, .009], [.0385, .029, .008]];


// ---------- materials ----------
const SK = { attrs: '', vert: 'vR = position; vF = vec4(uv, 0., 0.);' }, strip2 = (w, l) => ({ attrs: '', vert: `vR = vec3(uv.x * ${w.toFixed(3)}, uv.y * ${l.toFixed(3)}, .31); vF = vec4(uv, 0., 0.);` });
const ash = (map, o = {}) => surf({ map, shade: '#aaa6b4', rough: .7, sss: .15, rim: .3, ...o }, 'kskin', { ...SK, spec: .7, // dry, cracked, sinews and dead veins under it
  hgt: 'float v = abs(nz(p*vec3(27.,11.,27.)+5.)-.5); return .0013*smoothstep(.055,.0,v) + .0022*fd(p*vec3(34.,9.,34.)) + .0006*fd(p*vec3(60.,170.,60.))*ft(.006) + .00028*fd(p*vec3(260.,330.,260.))*ft(.003) + .0008*nz(p*70.);',
  code: `vec3 p = vR; float v = abs(nz(p*vec3(27.,11.,27.)+5.)-.5), n = nz(p*14.), n1 = nz(p*52.), cr = smoothstep(.0010,.0034,H0);
    c *= mix(vec3(.62,.60,.60), vec3(1.16,1.13,1.10), n*.6+n1*.4); c *= mix(.62, 1.05, cr); c = mix(c, c*vec3(.42,.34,.40), smoothstep(.06,.0,v)*.75); c *= mix(1.,.70+.6*fd(p*vec3(60.,170.,60.)),ft(.006)); c = mix(c, c*vec3(.48,.44,.50), smoothstep(.50,.78,nz(p*9.+30.))*.7); gR = mix(.80,.55,n1) ;` });
const rotten = (o, key, q, { f = [13, 9, 13], amp = .0055, weave = .0030, cut = true, trans = .12, dust = .22, damp = .8 } = {}) => { const m = surf({ shade: '#a8a6b6', rough: .94, rim: .18, ...(cut ? { alphaTest: .5, alphaToCoverage: true } : {}), ...o }, 'krot-' + key, { ...q, spec: .35, trans, // the same clothes, years dead
  hgt: `return ${amp.toFixed(5)}*fd(p*vec3(${f.map(x => x.toFixed(2)).join(',')})) + .0016*nz(p*vec3(75.,60.,75.)) + .0005*nz(p*330.)*ft(.0035) + .00036*wv(vec2(p.x+p.z,p.y),${weave.toFixed(4)});`,
  code: `vec3 p = vR; float n = nz(p*8.+3.), n1 = nz(p*29.), n2 = nz(p*115.), cr = smoothstep(${(amp * .3).toFixed(5)},${(amp * 1.05).toFixed(5)},H0); c *= mix(.72,1.30,n*.6+n1*.4); c *= mix(.50,1.08,cr); c *= mix(1.,.65+.7*n2,ft(.009)); c = mix(c, vec3(.105,.115,.130)*(.5+n2), smoothstep(.50,.88,cr*.35+n1*.55)*${dust.toFixed(2)});
    float w = smoothstep(.52,.70,nz(p*6.5+40.)*.75+n1*.25)*${damp.toFixed(2)}; c *= mix(1.,.50,w); gR = mix(.96,.60,w); gS = mix(.30,.75,w); c = mix(c, vec3(.040,.012,.010), smoothstep(.68,.82,nz(p*11.+70.))*.3);
    ${cut ? 'float mh = nz(p*44.)*.45+nz(p*12.+90.)*.65; diffuseColor.a *= clamp((.90-mh)/max(fwidth(mh),1e-4)+.5,0.,1.);' : ''}` }); return m; };

export function attachKaalBody(rig) {
  const { b, root } = rig, group = new THREE.Group(); group.name = 'kaalBody';
  // ---------- helper bones ----------
  const H = {}, hb = n => { const o = new THREE.Bone(); o.name = n; H[n] = o; };
  for (const s of 'LR') { for (const n of ['sh0', 'up0', 'up1', 'el', 'fw1', 'fw2', 'wr', 'hd', 'gp', 'hp0', 'th0', 'th1', 'kn', 'sf1', 'sf2', 'an']) hb(n + s); for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) hb(`f${f}${j}${s}`); }
  const one = V(1, 1, 1), wq = o => o.getWorldQuaternion(Q()), wp = o => V().setFromMatrixPosition(o.matrixWorld), set = (n, p, q) => H[n].matrixWorld.compose(p, q, one), mul = (...a) => a.reduce((x, y) => x.multiply(y), Q()), sl = (q, r, k) => q.clone().slerp(r, k), pow = (q, k) => Q().slerp(q, k), inv = q => q.clone().invert();
  const AX = V(0, 0, 1), down = V(0, -1, 0);
  function solve(bind) {
    const P = rig.pose || {}, two = P.twoHand || 0, fist = P.fist ?? 1, hq = wq(b.hips), bd = V(0, 0, 1).applyQuaternion(wq(rig.sword)), gpR = wp(rig.sword);
    for (const s of 'LR') {
      const k = s === 'L' ? 1 : -1, rest = mul(wq(b['clav' + s]), Q().setFromAxisAngle(AX, k * 40 * PI / 180)), uq = wq(b['upper' + s]), fq = wq(b['fore' + s]), up = wp(b['upper' + s]), fp = wp(b['fore' + s]); let hp = wp(b['hand' + s]), HQ = wq(b['hand' + s]);
      let [sw, tw] = swingTwist(mul(inv(rest), uq)); set('sh0' + s, up, mul(rest, pow(sw, .5))); set('up0' + s, up, mul(rest, sw)); set('up1' + s, up, mul(rest, sw, pow(tw, .5))); set('el' + s, fp, sl(uq, fq, .5));
      let gq = HQ.clone(), gp = V(0, GY, 0).applyQuaternion(HQ).add(hp), curl = 1;
      if (!bind) {
        if (s === 'R') { gp = gpR.clone(); gq = basis(V(0, 1, 0).applyQuaternion(HQ), bd); } // fingers always line up with the real handle
        else { const h = smooth(.55, 1, two); curl = lerp(-.12 + .48 * fist, 1, h); if (h > 0) { const A = gpR.clone().addScaledVector(bd, hp.clone().sub(gpR).dot(bd)), y = hp.clone().sub(A); HQ = sl(HQ, basis(y, bd), h); hp.lerp(A.addScaledVector(y.normalize(), -GY), h); gq = HQ.clone(); gp = V(0, GY, 0).applyQuaternion(HQ).add(hp); } }
      }
      [sw, tw] = swingTwist(mul(inv(fq), HQ)); set('fw1' + s, fp, mul(fq, pow(tw, .45))); set('fw2' + s, fp, mul(fq, pow(tw, .92))); set('wr' + s, hp, sl(mul(fq, tw), HQ, .5)); set('hd' + s, hp, HQ); set('gp' + s, gp, gq);
      for (let f = 0; f < 5; f++) {
        const F = FING[f] || TH, p = V(F.b[0] * k, F.b[1] - GY, F.b[2]);
        for (let j = 0; j < 3; j++) {
          const d = V(0, -1, 0); if (!bind) { if (f < 4) { const a = lerp(F.o[j], F.g[j], curl) * PI / 180, z = F.q * (1 - curl) * 1.5; d.set(-Math.sin(a) * k * Math.cos(z), -Math.cos(a) * Math.cos(z), Math.sin(z)); } else { d.copy(TH.od[j]).lerp(TH.gd[j], clamp(curl)).normalize(); d.x *= k; } }
          set(`f${f}${j}${s}`, p.clone().applyQuaternion(gq).add(gp), gq.clone().multiply(basis(d.clone().negate(), AX))); p.addScaledVector(d, F.L[j]);
        }
      }
      const tq = wq(b['thigh' + s]), sq = wq(b['shin' + s]), ft = wq(b['foot' + s]), tp = wp(b['thigh' + s]), sp = wp(b['shin' + s]), ap = wp(b['foot' + s]);
      [sw, tw] = swingTwist(mul(inv(hq), tq)); set('hp0' + s, tp, mul(hq, pow(sw, .5))); set('th0' + s, tp, mul(hq, sw)); set('th1' + s, tp, mul(hq, sw, pow(tw, .5))); set('kn' + s, sp, sl(tq, sq, .5));
      [sw, tw] = swingTwist(mul(inv(sq), ft)); set('sf1' + s, sp, mul(sq, pow(tw, .4))); set('sf2' + s, sp, mul(sq, pow(tw, .9))); set('an' + s, ap, sl(mul(sq, tw), ft, .5));
    }
  }
  root.updateMatrixWorld(true); solve(true);
  const all = [...rig.bones, ...Object.values(H)], ix = Object.fromEntries(all.map((o, i) => [o.name, i])), skel = new THREE.Skeleton(all, all.map(o => o.matrixWorld.clone().invert())), idm = M4();
  const skinned = (name, parts, mat, ink = 4) => {
    const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], si = [], sw = [];
    for (const p of [parts].flat(4)) { const o = pos.length / 3; for (const x of p.pos) pos.push(x); for (const x of p.uv) uv.push(x); for (const i of p.idx) idx.push(i + o); for (const w of p.bn) { const l = w.reduce((a, q) => a + q[1], 0); for (let k = 0; k < 4; k++) { if (w[k] && ix[w[k][0]] === undefined) throw new Error('bone ' + w[k][0]); si.push(w[k] ? ix[w[k][0]] : 0); sw.push(w[k] ? w[k][1] / l : 0); } } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, mat); m.name = name; m.bind(skel, idm); m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    if (ink) { smoothNormals(g); g.attributes.normal.array.set(g.attributes.onormal.array); } group.add(m); return m;
  };
  const mArm = b.upperL.matrixWorld.clone(), mLeg = b.thighL.matrixWorld.clone(), mFoot = b.footL.matrixWorld.clone(), mHand = b.handL.matrixWorld.clone(), A = u => (u - .5) * TAU;

  // ---------- skin ----------
  skinned('torso', grid(44, 104, (u, v) => { const y = 1.85 - v * .67, th = A(u), k = v === 0 ? .02 : 1, p = torso(th, y, torsoSkinDisp(th, y)); return [p[0] * k, y, p[2] * k]; }, (u, v, p) => torsoW(p[0], p[1]), { uv: [0, -.08 / .59, 1, .67 / .59] }), ash(texSkinTorso()), 4);
  const armY = v => -v * .768;
  skinned('arms', both(mir => grid(26, 78, (u, v) => { const y = armY(v), k = v === 1 ? .05 : v > .985 ? .8 : 1, p = arm(A(u), y); return [aC(y) + (p[0] - aC(y)) * k, y, p[2] * k]; }, (u, v) => armChain(armY(v)), { m: mArm, mir, sfx: 1 })), ash(texArm()), 4);
  skinned('fingers', both(mir => [0, 1, 2, 3, 4].map(f => {
    const F = FING[f] || TH, L = F.L, T = L[0] + L[1] + L[2], r = curve(f < 4 ? [[-.012, F.r], [0, F.r * 1.12], [L[0] * .5, F.r * .86], [L[0], F.r * 1.02], [L[0] + L[1] * .5, F.r * .78], [L[0] + L[1], F.r * .9], [T - .006, F.r * .72], [T, F.r * .5]] : [[-.012, .015], [.006, .0185], [L[0] * .6, .0155], [L[0], .0118], [L[0] + L[1] * .5, .0098], [L[0] + L[1], .0112], [T - .006, .0085], [T, .005]]);
    const W = chain([[.006, f < 4 ? 'gp' : 'hd'], [-.004, `f${f}0`], [-L[0] + .008, `f${f}0`], [-L[0] - .008, `f${f}1`], [-L[0] - L[1] + .007, `f${f}1`], [-L[0] - L[1] - .007, `f${f}2`]]);
    return grid(10, 20, (u, v) => { const y = -.012 + v * (T + .012), th = A(u), q = r(y) * (v === 1 ? .05 : 1); return [F.b[0] + q * Math.sin(th), F.b[1] - y, F.b[2] + q * Math.cos(th) * .95]; }, (u, v) => W(.012 - v * (T + .012)), { m: mHand, mir, sfx: 1 });
  })), ash(texFinger()), 3);
  const claw = (m, B, dir, up, L, r, bone, mir, bend) => grid(7, 5, (u, v) => { const q = r * (1 - v ** 1.6) + .0002, th = A(u), sd = V().crossVectors(up, dir); return V(...B).addScaledVector(dir, v * L).addScaledVector(up, -bend * v * v + q * Math.cos(th) * 1.05).addScaledVector(sd, q * Math.sin(th) * .8).toArray(); }, () => [[bone, 1]], { m, mir, sfx: 1 });
  skinned('claws', both(mir => [[0, 1, 2, 3, 4].map(f => { const F = FING[f] || TH, T = F.L[0] + F.L[1] + F.L[2]; return claw(mHand, [F.b[0] + .001, F.b[1] - T + .009, F.b[2]], V(0, -1, 0), V(1, 0, 0), [.044, .047, .046, .040, .033][f], F.r * .78, `f${f}2`, mir, .009); }),
    TOES.map(([x, l, r]) => claw(mFoot, [x * (1 + (l - .004) * 1.9), -.068 + r * .35, .148 + l - .004], V(x * 2.2, -.05, 1).normalize(), V(0, 1, 0), .032, r * .72, 'foot', mir, .007))]), surf({ color: '#1c1715', rough: .34, rim: .6 }, 'kclaw', { ...SK, hgt: 'return .0006*nz(p*vec3(420.,60.,420.));', code: 'c *= .6+.9*nz(vR*160.); gR = .28+.3*nz(vR*240.);' }), 3);
  skinned('legs', both(mir => grid(26, 52, (u, v) => leg(A(u), -.24 - v * .82), (u, v) => legChain(-.24 - v * .82), { m: mLeg, mir, sfx: 1 })), ash(texLeg()), 4);
  const fW = curve([[-.06, .004], [-.052, .019], [-.03, .029], [0, .0305], [.04, .031], [.085, .037], [.125, .0435], [.155, .043], [.168, .036]]), fT = curve([[-.06, -.058], [-.052, -.038], [-.03, 0], [0, .012], [.03, -.006], [.07, -.028], [.11, -.043], [.15, -.0535], [.168, -.062]]), fX = curve([[-.06, 0], [.04, .001], [.12, .005], [.17, .006]]);
  const footP = (u, v) => { const z = -.06 + v * .228, th = A(u), s = Math.sin(th), c = Math.cos(th), w = fW(z) * (v === 1 ? .3 : 1), top = fT(z), bot = -.083 + .012 * bump(z, .05, .035) * bump(s, -.6, .8), m = lerp(bot, top, .38), ten = .003 * smooth(.02, .06, z) * Math.cos((s * 2.4 + .3) * TAU) * smooth(.2, .7, c); return [fX(z) + w * pw(s, .8), c > 0 ? m + (top - m + ten) * c ** .9 : m - (m - bot) * (-c) ** .55, z]; };
  skinned('feet', both(mir => [grid(24, 26, footP, () => [['foot', 1]], { m: mFoot, mir, sfx: 1 }), TOES.map(([x, l, r]) => grid(10, 10, (u, v) => { const s = v * (l + .014) - .012, th = A(u), q = r * (1 - .22 * bump(v, .45, .14) + .06 * bump(v, .68, .12)) * (v > .9 ? Math.sqrt(1 - ((v - .9) / .1) ** 2 * .95) : 1); return [x * (1 + s * 1.9) + q * Math.sin(th), Math.max(-.0835, -.069 + .008 * bump(v, .55, .25) + q * Math.cos(th)), .148 + s]; }, () => [['foot', 1]], { m: mFoot, mir, sfx: 1, uv: [.3, .6, .7, 1] }))]), ash(texFoot()), 3.5);

  // ---------- clothes that follow the skin ----------
  skinned('kurta', grid(48, 46, (u, v) => { const y = 1.635 - v * .495, th = A(u), a = Math.abs(th), f = .0035 * Math.sin(th * 7 + y * 34 + Math.sin(y * 21) * 1.4) * smooth(.4, .9, a) + .004 * Math.sin(th * 13 + 2) * smooth(1.32, 1.2, y); return torso(th, y, .0125 + .004 * smooth(1.48, 1.54, y) + f * .8); }, (u, v, p) => torsoW(p[0], p[1])), rotten({ map: texKurta() }, 'kurta', SK, { f: [10, 13, 10], amp: .0100 }), 5);
  const slR = curve([[-.175, .067], [-.12, .060], [-.05, .058], [0, .056], [.032, .048], [.050, .031], [.058, .006]]);
  skinned('sleeves', both(mir => grid(28, 24, (u, v) => { const y = .058 - v * .233, th = A(u), r = slR(y) + (.0035 * Math.sin(th * 6 + y * 40) + .003 * Math.sin(th * 11 + 1)) * smooth(.03, -.08, y); return [r * Math.sin(th), y, r * Math.cos(th) * 1.03]; }, (u, v) => armChain(.058 - v * .233), { m: mArm, mir, sfx: 1 })), rotten({ map: texSleeve() }, 'sleeve', SK, { f: [19, 19, 19] }), 5);
  const wy = v => -.425 - v * .175; skinned('wraps', both(mir => grid(28, 34, (u, v) => { const k = (v * 7.5 - (u - .5) + 8) % 1; return arm(A(u), wy(v), .0045 + .0035 * k); }, (u, v) => armChain(wy(v)), { m: mArm, mir, sfx: 1 })), rotten({ map: texWrap() }, 'wrap', SK, { f: [40, 40, 40], amp: .0024, weave: .0022, trans: 0 }), 3.5);
  const dy = v => .088 - v * .938;
  skinned('dhoti', [both(mir => grid(88, 74, (u, v) => dhoti(A(u), dy(v)), (u, v) => legChain(dy(v)), { m: mLeg, mir, sfx: 1 })), grid(36, 8, (u, v) => { const y = 1.17 - v * .205; return torso(A(u), y, .004 + .003 * Math.sin(A(u) * 14)); }, () => [['hips', 1]], { uv: [0, .1, 1, .3] })], rotten({ map: texDhoti() }, 'dhoti', SK, { f: [15, 5, 15], amp: .0105, dust: .12 }), 5);
  skinned('ties', both(mir => grid(26, 8, (u, v) => { const th = A(u), a = v * TAU, r = .047 + .0065 * Math.cos(a) + .001 * Math.sin(th * 20 + a * 2); return [r * Math.sin(th), -.776 + .0085 * Math.sin(a) + .003 * Math.sin(th), r * Math.cos(th)]; }, () => legChain(-.776), { m: mLeg, mir, sfx: 1, torus: u => { const q = V(.047 * Math.sin(A(u)), -.776, .047 * Math.cos(A(u))).applyMatrix4(mLeg); return [mir ? -q.x : q.x, q.y, q.z]; } })), rotten({ color: '#4a2620' }, 'tie', SK, { f: [60, 120, 60], amp: .002, cut: false, trans: 0 }), 3);
  const tBelt = texBand(59, COL.belt, '#2a1716'), tSc = texBand(62, COL.scarf, COL.scarfD);
  const knot = (cx, cy, cz, rx, ry, rz, W) => grid(12, 10, (u, v) => { const th = A(u), a = v * PI, k = 1 + .12 * Math.sin(th * 3 + a * 2); return [cx + rx * k * Math.sin(a) * Math.sin(th), cy + ry * Math.cos(a), cz + rz * k * Math.sin(a) * Math.cos(th)]; }, W, { uv: [0, 0, .2, 1] });
  const kn = torso(.42, 1.172, .032);
  skinned('belt', [grid(48, 9, (u, v) => { const th = A(u), a = v * TAU; return torso(th, 1.172 - .024 * Math.sin(a) + .004 * Math.sin(th), .021 + .0075 * Math.cos(a) + .0015 * Math.sin(th * 3 + a)); }, (u, v, p) => torsoW(p[0], p[1]), { uv: [0, 0, 2, 1], torus: u => torso(A(u), 1.172, .021) }), knot(kn[0], kn[1], kn[2], .021, .022, .014, () => torsoW(kn[0], 1.172))], rotten({ map: tBelt }, 'belt', SK, { f: [9, 55, 9], amp: .0042, cut: false, trans: 0 }), 4);
  const loop = (Y, R, a, ph) => { const ctr = (u, r, q) => { const th = A(u), fr = Math.cos(th), sag = Math.max(0, fr) ** 2, rr = R + .008 * sag + r * Math.cos(q); return [rr * Math.sin(th), Y - .012 * sag + .006 * Math.sin(th + ph) + r * 1.15 * Math.sin(q), -.012 + rr * fr]; }; return grid(40, 12, (u, v) => { const th = A(u), q = v * TAU; return ctr(u, a * (1 + .16 * Math.sin(q * 3 + th * 4 + ph) + .1 * Math.sin(th * 5 + ph)), q); }, (u, v, p) => { const k = smooth(1.57, 1.68, p[1]); return [['chest', 1 - k], ['neck', k]]; }, { uv: [0, 0, 3, 1], torus: u => ctr(u, 0, 0) }); };
  skinned('scarf', [loop(1.607, .083, .021, 0), loop(1.634, .076, .016, 2), knot(.045, 1.603, -.102, .024, .026, .021, () => [['chest', 1]])], rotten({ map: tSc }, 'scarf', SK, { f: [13, 36, 13], amp: .0075, weave: .0050, cut: false, trans: 0, dust: .55, damp: .5 }), 4);

  // ---------- stolen digits drifting under the skin ----------
  const tDg = tex(256, 512, (g, w, h) => drawDigits(g, w, h, ''), true), mDg = new THREE.MeshBasicMaterial({ map: tDg, color: new THREE.Color('#ff7a5c').multiplyScalar(1.15), transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const digits = [skinned('digitsArm', both(mir => grid(18, 22, (u, v) => arm(A(u), -.2 - v * .49, .0016), (u, v) => armChain(-.2 - v * .49), { m: mArm, mir, sfx: 1, uflip: mir })), mDg, 0), skinned('digitsNeck', grid(28, 10, (u, v) => { const y = 1.735 - v * .09; return torso(A(u), y, torsoSkinDisp(A(u), y) + .0018); }, (u, v, p) => torsoW(p[0], p[1]), { uv: [0, 0, 3, .5] }), Object.assign(mDg.clone(), { opacity: .15 }), 0)];
  digits.forEach(d => { d.castShadow = d.receiveShadow = false; d.renderOrder = 2; }); let num = '';
  const setNumber = n => { digits.forEach(d => { d.visible = n !== null; }); const s = n === null || n === undefined ? '' : n === Infinity ? '∞' : String(n); if (s === num) return; num = s; const c = tDg.userData.c; drawDigits(c.getContext('2d'), c.width, c.height, s); tDg.needsUpdate = true; };

  // ---------- loose cloth ----------
  const NU = 14, NV = 16, mSk = rotten({ map: texSkirt() }, 'skirt', strip2(1.25, .36), { f: [17, 4, 1], amp: .009 }), rj = rng(83), panels = [[.06, 1.47], [1.67, 3.06], [-3.06, -1.67], [-1.47, -.06]].map(([p0, p1], k) => { const s = new Slab(NU, NV, mSk, (u, v) => [(k + .004 + u * .992) / 4, 1 - v], 4.5); s.phi = i => lerp(p0, p1, i / NU); s.len = Array.from({ length: NU + 1 }, (_, i) => .345 + .025 * Math.sin(i * 1.7 + k * 2) + (i % 2 ? .035 : -.03) * (.4 + rj()) - (rj() < .2 ? .07 : 0)); s.sd = p0 >= 0 ? 'L' : 'R'; group.add(s.mesh); return s; });
  const cap = (n, m, r, r2) => ({ a: wp(b[n]), b: wp(b[m]), r, r2 }), L4 = (n, x, y, z) => V(x, y, z).applyMatrix4(b[n].matrixWorld);
  function skirt(vel) {
    const hq = wq(b.hips), hd = down.clone().applyQuaternion(hq), legs = [{ a: L4('hips', -.05, .01, 0), b: L4('hips', .05, .01, 0), r: .112 }]; for (const s of 'LR') legs.push(cap('shin' + s, 'foot' + s, .083, .06), cap('thigh' + s, 'shin' + s, .102, .082));
    const drag = vel.clone().multiplyScalar(-.11); if (drag.length() > .7) drag.setLength(.7);
    const arms = [{ a: wp(rig.sword), b: rig.blade().b, r: .02 }]; for (const s of 'LR') arms.push(cap('fore' + s, 'hand' + s, .05), { a: wp(b['hand' + s]), b: L4('hand' + s, 0, -.09, 0), r: .05 });
    const belly = [{ a: wp(b.spine), b: wp(b.chest), r: .105 }], d0 = V(), df = V(), n = V(), tgt = V(), d = V(), clear = p => { push(p, arms, .008); push(p, belly, .02); push(p, legs, .011); };
    for (const pn of panels) {
      const rot = Q().setFromUnitVectors(hd, wp(b['shin' + pn.sd]).sub(wp(b['thigh' + pn.sd])).normalize()), out = [];
      for (let i = 0; i <= NU; i++) {
        const ph = pn.phi(i), sp = Math.sin(ph), cp = Math.cos(ph), r0 = torso(ph, 1.158, .011); let q = pn.at(i, 0).copy(L4('hips', r0[0], r0[1] - rig.d.hipY, r0[2]));
        d0.set(sp * .27, -1, cp * .22).normalize().applyQuaternion(hq); df.copy(d0).applyQuaternion(rot); n.set(sp, 0, cp).applyQuaternion(hq); out.push(n.clone()); const k = smooth(-.04, .16, df.dot(n) - d0.dot(n)); // k = the leg pushes this column outward: it rides on the leg, otherwise it hangs
        tgt.copy(hd).multiplyScalar(.6).addScaledVector(down, .55).addScaledVector(n, .04).add(drag).normalize().lerp(df.addScaledVector(down, .5).addScaledVector(drag, .25), k).normalize(); const L = pn.len[i] / NV;
        for (let j = 1; j <= NV; j++) { d.copy(d0).lerp(tgt, smooth(0, .5, j / NV)).normalize(); const e = pn.at(i, j).copy(q).addScaledVector(d, L); clear(e); d.subVectors(e, q).setLength(L); e.copy(q).add(d); push(e, legs, .011); q = e; }
      }
      for (let it = 0; it < 5; it++) {
        const o = pn.p.map(p => p.clone()), O = (i, j) => o[j * (NU + 1) + i];
        for (let j = 1; j <= NV; j++) for (let i = 0; i <= NU; i++) { const m = V(); let c = 0; if (i > 0 && i < NU) { m.add(O(i - 1, j)).add(O(i + 1, j)); c += 2; } if (j < NV) { m.add(O(i, j - 1)).add(O(i, j + 1)); c += 2; } if (c) pn.at(i, j).lerp(m.divideScalar(c), .45); clear(pn.at(i, j)); }
      }
      pn.finish(0); for (let j = 1; j <= NV; j++) for (let i = 0; i <= NU; i++) { const k = j * (NU + 1) + i, z = pn.nn[k].dot(out[i]) < 0 ? -1 : 1; pn.p[k].addScaledVector(pn.nn[k], z * .0065 * (j / NV) * (1 + Math.sin(i * 1.9 + pn.phi(0)))); } // soft vertical folds, outward only
      pn.finish(.005);
    }
  }
  const mBe = rotten({ map: tBelt }, 'ends', strip2(.30, .06), { f: [6, 50, 1], amp: .003, cut: false }), ends = [[3.2, 1.7, .86], [4.6, 1.5, .62]].map(([c, w, l], k) => { const s = new Slab(3, 14, mBe, (u, v) => [v * .5, u], 3.5); group.add(s.mesh); return { s, c, w, l, k }; });
  function beltEnds() { // the two belt ends ride on the front-left panel
    const p = panels[0], z = p.nn[3 * (NU + 1) + 4].dot(V(.5, 0, .86).applyQuaternion(wq(b.hips))) < 0 ? -1 : 1;
    const smp = (x, y, off) => { x = clamp(x, 0, NU - .001); y = clamp(y, 0, NV - .001); const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = a => { const g = (i, j) => a[j * (NU + 1) + i]; return g(i, j).clone().multiplyScalar((1 - u) * (1 - v)).addScaledVector(g(i + 1, j), u * (1 - v)).addScaledVector(g(i, j + 1), (1 - u) * v).addScaledVector(g(i + 1, j + 1), u * v); }; return f(p.p).addScaledVector(f(p.nn).normalize(), z * off); };
    for (const e of ends) { for (let j = 0; j <= 14; j++) for (let i = 0; i <= 3; i++) { const v = j / 14; e.s.at(i, j).copy(smp(e.c + (i / 3 - .5) * e.w * (1 + .25 * v) + .5 * Math.sin(v * 3 + e.k * 2), .2 + v * e.l * NV - (j === 14 ? (i % 2) * .8 : 0), .012 + e.k * .007)); } e.s.finish(.005); }
  }
  const strip = (nv, mat, uvOf, o) => { const s = new Slab(o.nu, nv, mat, uvOf, o.ink); group.add(s.mesh); return { s, ...o }; }, mTail = rotten({ map: texTail() }, 'tail', strip2(.12, 1.1), { f: [30, 5, 1], amp: .006, weave: .0050, trans: .5, dust: .55, damp: .5 }), mStr = rotten({ map: texStrip() }, 'strip', strip2(.022, .15), { f: [60, 20, 1], amp: .002, weave: .0022, cut: false });
  const tails = [strip(34, mTail, (u, v) => [u, 1 - v], { nu: 6, len: 1.12, w: .062, side: .42, ph: 0, ink: 4.5 }), strip(24, mTail, (u, v) => [1 - u, 1 - v * .9], { nu: 5, len: .74, w: .042, side: .75, ph: 2.1, ink: 4 })];
  const strips = ['L', 'R'].flatMap(s => [[-.235, .155, .011], [-.1, .12, .009]].map(([y, len, w], k) => strip(12, mStr, (u, v) => [u, 1 - v], { nu: 2, arm: s, y, len, w, ph: k * 2 + (s === 'L' ? 0 : 1), ink: 3 })));
  function ribbon(R, p0, d0, wdir, field, caps, mr, m0) { // march, slide round the body, then relax
    const { s, len, w } = R, nv = s.nv, L = len / nv, pts = [p0.clone()], d = V(), dir = d0.clone().normalize(), mg = k => lerp(m0, mr, smooth(0, .22, k));
    for (let j = 1; j <= nv; j++) { const k = j / nv, m = mg(k), o = pts[j - 1]; field(k, d); dir.lerp(d.normalize(), .42).normalize(); const p = o.clone().addScaledVector(dir, L); for (let i = 0; i < 2; i++) { push(p, caps, m); p.sub(o).setLength(L).add(o); } push(p, caps, m); if (p.y < .03) p.y = .03; dir.subVectors(p, o).normalize(); pts.push(p); }
    for (let it = 0; it < 3; it++) { const o = pts.map(p => p.clone()); for (let j = 1; j < nv; j++) push(pts[j].lerp(o[j - 1].clone().add(o[j + 1]).multiplyScalar(.5), .5), caps, mg(j / nv)); }
    const wd = wdir.clone(); for (let j = 0; j <= nv; j++) {
      d.subVectors(pts[Math.min(nv, j + 1)], pts[Math.max(0, j - 1)]).normalize(); wd.addScaledVector(d, -wd.dot(d)); if (wd.lengthSq() < 1e-4) wd.set(1, 0, 0).addScaledVector(d, -d.x); wd.normalize(); const nn = V().crossVectors(d, wd), k = j / nv;
      for (let i = 0; i <= s.nu; i++) { const u = i / s.nu * 2 - 1, ww = w * lerp(.55, 1, smooth(0, .25, k)) * (1 - .3 * k), jag = j === nv ? ((i * 7 + 3) % 4) * L * .55 : 0; s.at(i, j).copy(pts[j]).addScaledVector(wd, u * ww).addScaledVector(nn, Math.sin(u * 3.1 + R.ph + k * 3) * w * .16).addScaledVector(d, -jag); }
    }
    s.finish(.004);
  }
  function loose(t, vel) {
    const cq = wq(b.chest), back = V(0, 0, -1).applyQuaternion(cq), left = V(1, 0, 0).applyQuaternion(cq), sp = vel.length(), drag = vel.clone().multiplyScalar(-.32); if (drag.length() > 2.4) drag.setLength(2.4); const fw = -drag.dot(back); if (fw > 0) drag.addScaledVector(back, fw * .72); // retreating: the tails trail beside him, not over the sword arm
    const caps = rig.capsules(); caps.push({ n: 'sw', a: wp(rig.sword), b: rig.blade().b, r: .02 }); for (const s of 'LR') caps.push({ n: 'sk', a: L4('hips', s === 'L' ? .06 : -.06, .03, 0), b: L4('thigh' + s, 0, -.3, 0), r: .150 }, { n: 'hand' + s, a: L4('hand' + s, 0, -.09, 0), b: L4('hand' + s, 0, -.17, 0), r: .045 }); const p0 = L4('chest', .055, .26, -.122), ci = b.chest.matrixWorld.clone().invert(), al = [b.foreL, b.handL].map(o => wp(o).applyMatrix4(ci)), aw = Math.max(...al.map(q => smooth(-.02, -.28, q.z) * smooth(.55, .25, q.y))), ax = lerp(-.8, -.15, smooth(.05, .35, Math.min(al[0].x, al[1].x))), sideOf = R => lerp(R.side, ax, aw); // left arm swings back: the tails move to the middle of the back
    for (const R of tails) ribbon(R, p0.clone().addScaledVector(left, R.ph * .008), back.clone().addScaledVector(left, sideOf(R) * .6), left.clone().addScaledVector(down, -.25), (k, d) => { const f = Math.sin(TAU * (k * 1.35 - t * .9 + R.ph)), a = (.22 + .28 * k) * (1 + Math.min(1, sp * .15)); d.copy(down).multiplyScalar(.62 + .25 * k).addScaledVector(back, .95 * (1 - k) ** 2 + .3).addScaledVector(left, sideOf(R) * (1 - .5 * k) + f * a * .7).add(drag); d.y += .4 * f * a; }, caps, R.w + .035, -.075);
    for (const R of strips) {
      const k = R.arm === 'L' ? 1 : -1, q = wq(b['fore' + R.arm]), ax = down.clone().applyQuaternion(q), o = down.clone().addScaledVector(ax, -down.dot(ax)); if (o.lengthSq() < .01) o.set(0, 0, -1).applyQuaternion(q); o.normalize();
      ribbon(R, L4('fore' + R.arm, 0, R.y, 0).addScaledVector(o, .034), o, ax, (v, d) => { d.copy(down).add(drag).addScaledVector(left, .22 * k * Math.sin(TAU * (v * .8 - t * 1.1) + R.ph)); }, caps.filter(c => c.n !== 'upper' + R.arm), .010, -.022);
    }
  }
  const headMount = new THREE.Group(); headMount.name = 'headMount'; b.head.add(headMount);
  const ZERO = V(); function update(t = 0, vel = ZERO) { root.updateMatrixWorld(true); solve(false); skirt(vel); beltEnds(); loose(t, vel); tDg.offset.set(.03 * Math.sin(t * .7), (t * .05) % 1); }
  const setP = rig.setPose; rig.setPose = P => { setP(P); solve(false); }; // skin is right even before update()
  return { group, update, setNumber, headMount, skeleton: skel, panels, tails, strips };
}
