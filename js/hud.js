// Breath countdown: brush-ink digit on a 2D canvas. drawHud(g, w, h, { n, k, infinity, x, y, size, color, t, label })
// x, y = centre of the digit and size = its height, as fractions of w / h / h (values above 1.5 are read as pixels). k = pop-in 0..1, 1 = settled.
import { clamp, lerp, smooth, rng } from './core.js';
const ST = { // brush strokes per digit: [x, y, pressure] in a unit box (aspect .72)
  0: [[[.62, .06, .7], [.30, .12, 1.1], [.13, .45, 1.2], [.24, .84, 1.15], [.54, .97, 1], [.83, .72, 1.15], [.86, .32, 1], [.60, .05, .8], [.36, .10, .3]]],
  1: [[[.22, .30, .35], [.42, .18, .8], [.56, .04, 1.1], [.57, .35, 1.15], [.55, .7, 1.05], [.52, 1, .7]]],
  2: [[[.14, .32, .7], [.28, .08, 1], [.62, .05, 1.1], [.80, .27, 1.2], [.60, .56, 1], [.32, .80, .85], [.12, .94, .9]], [[.10, .93, .9], [.40, .87, 1.15], [.68, .96, 1.2], [.98, .85, .35]]],
  3: [[[.16, .13, .7], [.46, .03, 1.05], [.76, .16, 1.15], [.66, .38, .95], [.38, .47, .7]], [[.40, .46, .7], [.74, .52, 1.1], [.85, .74, 1.25], [.60, .96, 1.1], [.28, .97, .85], [.08, .82, .3]]],
  4: [[[.58, .02, .9], [.38, .34, 1], [.06, .66, 1.05]], [[.04, .66, .9], [.52, .64, 1.1], [.92, .60, 1], [1.14, .56, .7]], [[.70, .30, .7], [.68, .62, 1.2], [.65, 1.02, .6]]],
  5: [[[.30, .06, 1], [.25, .26, 1], [.20, .47, .85]], [[.20, .46, .8], [.50, .36, 1.05], [.84, .54, 1.25], [.76, .85, 1.15], [.42, .98, .9], [.08, .86, .3]], [[.27, .08, .9], [.55, .10, 1.1], [.94, .03, .35]]],
  6: [[[.76, .03, .5], [.42, .17, 1], [.17, .52, 1.2], [.22, .86, 1.15], [.52, .98, 1.05], [.83, .79, 1.15], [.73, .55, 1], [.45, .51, .8], [.22, .68, .35]]],
  7: [[[.08, .15, .8], [.42, .12, 1.15], [.88, .09, 1.1]], [[.88, .09, 1], [.64, .42, 1.15], [.42, 1.01, .7]]],
  8: [[[.76, .17, .8], [.50, .03, 1], [.24, .18, 1.1], [.38, .41, 1.05], [.68, .56, 1.1], [.82, .78, 1.15], [.52, .98, 1.05], [.18, .80, 1.1], [.32, .56, .95], [.66, .40, .9], [.76, .20, .5]]],
  9: [[[.80, .22, .8], [.54, .03, 1], [.22, .14, 1.15], [.18, .40, 1.1], [.44, .54, 1], [.72, .40, .9], [.81, .20, .7]], [[.81, .18, .9], [.80, .56, 1.2], [.58, 1.01, .5]]],
};
const h1 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = q => q * q * (3 - 2 * q), H = (a, b) => h1(a + b * 57.31); return lerp(lerp(H(i, j), H(i + 1, j), s(f)), lerp(H(i, j + 1), H(i + 1, j + 1), s(f)), s(g)); };
function curve(P, m) { const o = [], n = P.length - 1; for (let a = 0; a <= m; a++) { const x = a / m * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n, i + 2)]]; o.push([0, 1, 2].map(c => .5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t))); } return o; }
// one loaded-brush stroke made of many bristles: solid start, ragged edge, dry broken tail
function brush(g, pts, W, { color, seed = 1, dry = .5, n = 44, lines }) {
  const M = pts.length - 1; g.lineCap = 'round'; g.lineJoin = 'round';
  const nm = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(M, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
  for (let b = 0; b < n; b++) {
    const u = (b + .5) / n * 2 - 1, s0 = h1(b * 3.1 + seed) * .045 * (1 + Math.abs(u)), s1 = 1 - h1(b * 7.7 + seed) * (.05 + .16 * dry); g.strokeStyle = typeof color === 'function' ? color(u, h1(b * 5.3 + seed)) : color; let pen = false; g.beginPath();
    for (let i = 0; i <= M; i++) { const s = i / M, w = pts[i][2] * W * (1 + .1 * (vn(s * 26, seed + Math.sign(u) * 3) - .5)), edge = Math.abs(u) > .8 ? .16 : 0, on = s >= s0 && s <= s1 && vn(b * .9 + seed * 5, s * 7 + b * .13) > (smooth(.45, 1, s) * .62 + edge) * dry; const x = pts[i][0] + nm[i][0] * u * w / 2, y = pts[i][1] + nm[i][1] * u * w / 2; if (on) { pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; } else pen = false; }
    g.lineWidth = (lines || 2.1) * W / n; g.stroke();
  }
}
const mix = (a, b, k) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(',')})`; };
const cache = new Map();
function art(n, inf, H, color) { // digit drawn once, reused for every frame
  const key = [n, inf, Math.round(H), color].join('|'); if (cache.has(key)) return cache.get(key); if (cache.size > 24) cache.clear();
  const ds = inf ? ['i'] : String(Math.max(0, Math.round(n))).split(''), cw = inf ? 1.75 : .72, gap = .10, wid = ds.length * cw + (ds.length - 1) * gap, pad = .55, c = document.createElement('canvas'); c.width = Math.ceil(H * (wid + pad * 2)); c.height = Math.ceil(H * (1 + pad * 2)); const g = c.getContext('2d'), seed = inf ? 41 : 7 + (+n || 0) * 3, r = rng(seed), all = [];
  ds.forEach((d, q) => { const ox = H * (pad + q * (cw + gap)), oy = H * pad; let S = ST[d]; if (inf) { const p = []; for (let i = 0; i <= 26; i++) { const a = -.55 + i / 26 * Math.PI * 2 * 1.045, k = 1 / (1 + Math.sin(a) ** 2); p.push([.5 + .48 * Math.cos(a) * k, .5 + 1.12 * Math.sin(a) * Math.cos(a) * k, .34 + .85 * Math.pow(.5 + .5 * Math.cos(2 * a - .9), .8)]); } S = [p]; } S.forEach((s, i) => all.push([curve(s, inf ? 150 : 24 * s.length).map(p => [ox + p[0] * cw * H, oy + p[1] * H, p[2]]), i])); });
  const W = H * (inf ? .235 : .265), cx = c.width / 2, cy = c.height / 2;
  // dry black swash behind, so the digit reads on any background
  g.globalAlpha = .8; const sw = inf ? 1.3 : wid * .5 + .42; brush(g, curve([[cx - H * sw * .95, cy + H * .34, .55], [cx - H * .3, cy + H * .1, 1.05], [cx + H * .25, cy - H * .06, 1.1], [cx + H * sw, cy - H * .36, .6]], 90), H * (inf ? .6 : .74), { color: '#0a0610', seed: seed + 3, dry: 1.25, n: 80, lines: 1.7 }); g.globalAlpha = 1;
  // ink splatter
  g.fillStyle = '#0a0610'; for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = H * (.42 + r() * .5) * (inf ? 1.15 : 1), z = H * (.004 + .024 * r() ** 4), x = cx + Math.cos(a) * d * (wid * .8 + .1), y = cy + Math.sin(a) * d * .8; g.beginPath(); g.ellipse(x, y, z * (1 + r() * 1.6), z, a, 0, 6.3); g.fill(); }
  all.forEach(([p, i]) => brush(g, p, W * 1.32, { color: '#0a0610', seed: seed + i, dry: .45, n: 40 }));
  const top = document.createElement('canvas'); top.width = c.width; top.height = c.height; const q = top.getContext('2d');
  const col = inf ? (u, z) => z > .88 ? '#fff6cf' : z > .6 ? '#ffd75e' : z > .3 ? '#f5a81f' : '#a8520e' : (u, z) => z > .84 ? mix(color, '#ffffff', .75) : z > .55 ? mix(color, '#ffffff', .28) : z > .2 ? color : mix(color, '#2a0418', .38);
  all.forEach(([p, i]) => { brush(q, p, W, { color: inf ? '#e89a22' : color, seed: seed + 9 + i, dry: .75, n: 34, lines: 1.7 }); brush(q, p, W * .96, { color: col, seed: seed + 21 + i, dry: .8, n: 30, lines: 1.25 }); brush(q, p.map(v => [v[0] - W * .16, v[1] - W * .13, v[2] * .2]), W, { color: inf ? '#fffbe6' : mix(color, '#ffffff', .9), seed: seed + 5 + i, dry: 1.9, n: 6, lines: .36 }); });
  q.fillStyle = inf ? '#ffd75e' : color; for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = H * (.45 + r() * .32), z = H * (.005 + .02 * r() ** 3); q.beginPath(); q.ellipse(cx + Math.cos(a) * d * (wid * .8 + .1), cy + Math.sin(a) * d * .8, z * 1.5, z, a, 0, 6.3); q.fill(); }
  const wh = document.createElement('canvas'); wh.width = c.width; wh.height = c.height; const e = wh.getContext('2d'); e.drawImage(top, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#fff'; e.fillRect(0, 0, c.width, c.height);
  const o = { back: c, top, wh }; cache.set(key, o); return o;
}
// film version: one quiet numeral that breathes, no badge
export function drawHud(g, w, h, o = {}) {
  if (o.infinity) return drawInk(g, w, h, o);
  const { n = 9, k = 1 } = o, x = (o.x ?? .5) * w, y = (o.y ?? .13) * h, H = h * .062, p = 1 - smooth(0, .4, k), a = smooth(0, .05, k); if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(x, y); g.scale(1 + p * .35, 1 + p * .35);
  g.font = `900 ${H}px Ink`; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = H * .35; g.fillStyle = p > 0 ? mix('#f3ece2', '#ff4a34', p) : '#f3ece2'; g.fillText(String(Math.round(n)), 0, 0);
  g.font = `900 ${h * .0115}px Ink`; g.letterSpacing = h * .0034 + 'px'; g.shadowBlur = h * .006; g.globalAlpha = a * .82; g.fillStyle = '#f3ece2'; g.fillText('SAANS', h * .0017, H * .74); g.restore();
}
function drawInk(g, w, h, o = {}) {
  const { n = 9, k = 1, infinity = false, t = 0, label = 'SAANS BAAKI' } = o; if (k <= 0) return; const px = (v, d, s) => { v = v ?? d; return Math.abs(v) > 1.5 ? v : v * s; };
  const color = o.color || (n >= 4 ? '#ff7a2e' : n >= 2 ? '#ff4a2a' : n >= 1 ? '#ff2440' : '#b9c6ea'), H = px(o.size, infinity ? .1 : .15, h), A = art(n, infinity, H, color), x = px(o.x, infinity ? .25 : .175, w), y = px(o.y, infinity ? .19 : .213, h);
  const q = k < .13 ? lerp(1.55, .84, smooth(0, .13, k)) : 1 - .2 * Math.exp(-(k - .13) * 8) * Math.cos((k - .13) * 30), sh = Math.exp(-k * 5.5) * (1 - smooth(.7, 1, k)), sx = Math.sin(k * 97) * sh * H * .11, sy = Math.sin(k * 131 + 1) * sh * H * .08, W = A.back.width, HH = A.back.height, gc = infinity ? '#ffc23a' : color;
  g.save(); g.translate(x + sx, y + sy); g.rotate((infinity ? -.03 : -.05) + Math.sin(k * 83) * sh * .16); g.scale(q, q); g.globalAlpha = smooth(0, .05, k);
  g.drawImage(A.back, -W / 2, -HH / 2); g.shadowColor = gc; g.shadowBlur = H * (infinity ? .16 : .11) * (1 + 1.5 * sh); g.drawImage(A.top, -W / 2, -HH / 2); g.shadowBlur = H * .03; g.drawImage(A.top, -W / 2, -HH / 2); g.shadowBlur = 0; g.shadowColor = 'transparent';
  const fl = 1 - smooth(.06, .3, k); if (fl > 0) { g.globalAlpha = fl; g.drawImage(A.wh, -W / 2, -HH / 2); g.globalAlpha = 1; }
  if (k < .55) { // burst of ink needles thrown out by the impact
    const r = rng(n * 5 + 3), e = 1 - Math.pow(1 - k / .55, 3); for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = H * (.5 + (.25 + r() * .5) * e), l = H * (.05 + r() * .16) * (1 - e), z = H * (.006 + r() * .012) * (1 - e * .7); g.save(); g.rotate(a); g.fillStyle = i % 3 ? '#0a0610' : gc; g.beginPath(); g.moveTo(d - l, 0); g.lineTo(d, -z); g.lineTo(d + l * .5, 0); g.lineTo(d, z); g.fill(); g.restore(); }
  }
  if (infinity) { const r = rng(8); for (let i = 0; i < 7; i++) { const a = r() * 6.283, X = Math.cos(a) * H * .9, Y = Math.sin(a) * H * .5, s = H * (.05 + .1 * r()) * Math.pow(Math.abs(Math.sin(t * (1.5 + r()) + r() * 6 + k * 2)), 2); g.fillStyle = '#fffbe0'; g.shadowColor = '#ffc23a'; g.shadowBlur = H * .1; g.beginPath(); for (let j = 0; j < 8; j++) { const b = j * Math.PI / 4, d = j % 2 ? s * .16 : j % 4 ? s * .6 : s; g[j ? 'lineTo' : 'moveTo'](X + Math.sin(b) * d, Y - Math.cos(b) * d); } g.fill(); } g.shadowBlur = 0; }
  g.restore();
  if (label) { const f = h * .0155; g.save(); g.globalAlpha = smooth(.12, .4, k); g.translate(x + sx * .3, y + H * .72 + f); g.font = `900 ${f}px Ink, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = f * .14 + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = f * .42; g.strokeStyle = '#0a0610'; g.fillStyle = infinity ? '#ffe39a' : '#fff4e6'; g.strokeText(label, 0, 0); g.fillText(label, 0, 0); g.restore(); }
}
