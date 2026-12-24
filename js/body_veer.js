// Veer from the neck down. Anatomy is one signed distance field built from muscles; every layer (skin, kurta, wraps, dhoti)
// is an iso-surface of that field, meshed once, and all layers share ONE skin-weight field, so cloth and body bend together
// and keep their order. Extra helper bones (half bends, swing/twist split) keep the volume at shoulders, elbows, hips, knees.
// attachVeerBody(rig) -> { group, update(t, vel), setNumber(n, side), headMount }. Call while the rig is in the BIND pose.
import { THREE, V, clamp, lerp, smooth, toon } from './core.js';

// ---------- distance field helpers (no allocations: these run millions of times) ----------
const { sqrt, abs, min, max, sin, cos, atan2, PI } = Math;
const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const ell = (x, y, z, a, b, c) => { const X = x / a, Y = y / b, Z = z / c, k0 = sqrt(X * X + Y * Y + Z * Z), p = X / a, q = Y / b, r = Z / c, k1 = sqrt(p * p + q * q + r * r); return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => { const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az, h = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)), dx = px - ux * h, dy = py - uy * h, dz = pz - uz * h; return sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h); };
const curve = pts => x => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, u] = pts[i - 1], [b, v] = pts[i], k = (x - a) / (b - a); return u + (v - u) * k * k * (3 - 2 * k); } return pts.at(-1)[1]; };

// ---------- bind-pose anatomy (metres, |x| mirrored) ----------
const SX = .215, SY = 1.328, S40 = Math.sin(40 * PI / 180), C40 = Math.cos(40 * PI / 180), UP = .29, FO = .265;
const armS = (x, y) => (x - SX) * S40 - (y - SY) * C40, armU = (x, y) => (x - SX) * C40 + (y - SY) * S40; // along the arm, outward across it
function trunk(x, y, z) { // x >= 0
  let d = ell(x, y - 1.225, z + .008, .158, .2, .112);
  d = sm(d, ell(x, y - 1.05, z - .002, .124, .16, .09), .07);
  d = sm(d, ell(x, y - .93, z + .004, .152, .1, .108), .06);
  d = sm(d, ell(x - .128, y - 1.205, z + .042, .062, .125, .066), .03);  // lats: the V taper
  d = sm(d, ell(x - .088, y - 1.315, z + .07, .088, .078, .055), .025);   // shoulder blade mass
  d = sm(d, cap(x, y, z, .036, 1.0, -.072, .04, 1.3, -.085, .03, .036), .022); // spinal erectors
  d = sm(d, cap(x, y, z, .018, 1.462, -.036, .175, 1.364, -.022, .044, .034), .04); // traps
  const a = x - .083, b = y - 1.262, r = a * .97 + b * .24, q = b * .97 - a * .24; d = sm(d, ell(r, q * (q < 0 ? 1.1 : 1), z - .066, .104, .066, .053), .016); // pecs
  if (y < 1.2 && z > 0) for (let i = 0; i < 3; i++) d = sm(d, ell(x - .034, y - (1.156 - i * .055), z - .0815, .0335, .0285, .0225), .009); // abs
  if (z > 0) d = sm(d, cap(x, y, z, .014, 1.386, .072, .17, 1.392, .024, .0125, .0115), .013); // collarbone
  return d;
}
function neckF(x, y, z) {
  let d = cap(x, y, z, 0, 1.36, -.026, 0, 1.55, -.004, .07, .0635);
  d = sm(d, cap(x, y, z, .057, 1.54, -.016, .017, 1.39, .064, .0155, .0135), .012); // sternomastoid
  return sm(d, cap(x, y, z, 0, 1.462, .048, 0, 1.472, .046, .012, .012), .012);
}
function armF(s, u, z) {
  const f = s - UP; let d = cap(s, u, z, 0, 0, 0, UP, 0, 0, .044, .035);
  d = sm(d, ell(s - .043, u - .012, z - .002, .098, .061, .064), .02);         // deltoid
  d = sm(d, ell(s - .172, u + .004, z - .029, .086, .040, .041), .012);        // biceps
  d = sm(d, ell(s - .15, u - .012, z + .028, .1, .038, .043), .012);            // triceps, outer head
  d = sm(d, ell(s - .16, u + .02, z + .024, .1, .03, .036), .012);             // triceps, long head
  d = sm(d, cap(s, u, z, UP, 0, 0, UP + FO, 0, 0, .034, .0245), .02);
  d = sm(d, ell(f - .062, u - .017, z - .012, .092, .033, .037), .014);        // brachioradialis
  d = sm(d, ell(f - .078, u + .015, z - .002, .092, .034, .038), .014);        // flexors
  d = sm(d, ell(f - .07, u - .004, z + .02, .1, .03, .026), .014);
  d = sm(d, ell(f + .004, u, z + .026, .024, .021, .018), .014);               // elbow point
  return sm(d, ell(f - FO, u, z, .05, .021, .029), .02);
}
const upperF = (X, y, z) => { const x = abs(X); return sm(sm(trunk(x, y, z), armF(armS(x, y), armU(x, y), z), .032), neckF(x, y, z), .03); };

// kurta: the same body, 7 mm out, valleys softened, plus wrinkles
function kurtaF(X, y, z) {
  const x = abs(X), s = armS(x, y), u = armU(x, y); let tr = trunk(x, y, z); if (y > 1.0) tr = sm(tr, ell(x, y - 1.15, z - .002, .148, .24, .114), .07 * smooth(1.0, 1.06, y) + .001); // hangs from the chest instead of clinging to every muscle
  let ar = armF(s, u, z); if (s > -.05) ar = sm(ar, cap(s, u, z, .03, -.002, 0, .215, -.006, 0, .056, .062), .03); let d = sm(tr, ar, .055); if (y > 1.33) d = sm(d, neckF(x, y, z), .03); d -= .0078;
  if (y < 1.13 && x < .2) { const k = smooth(1.13, .99, y); d -= k * (.0040 * sin(y * 118 + 2.4 * sin(X * 13 + 1) + z * 14) + .0028 * sin(y * 61 - X * 31 + 2 * sin(z * 17))); } // bunched over the belt
  if (y > 1.0 && y < 1.3 && x < .2) { const k = smooth(1.0, 1.08, y) * smooth(1.3, 1.2, y) * smooth(.2, .14, x), a = y * 38 + X * 26 * (z > 0 ? 1 : -1) + 1.8 * sin(X * 21 + y * 9); d -= k * .0048 * (sin(a) + .5 * sin(a * .47 + X * 31)); } // slack drapes across the belly
  d -= .011 * smooth(.985, 1.012, y) * smooth(1.075, 1.03, y) * smooth(.2, .15, x); // spills over the belt
  if (y > 1.1 && x < .26 && x > .08) { const a = x - .185, b = y - 1.235, r = sqrt(a * a + b * b), t = atan2(b, a), k = smooth(.15, .06, r) * smooth(.012, .04, r); d -= k * .0056 * sin(t * 8 + (z > 0 ? 0 : 1.4) + (X > 0 ? .7 : 0)); } // pull lines from the armpit
  if (s > .04 && s < .24) d -= .0038 * smooth(.05, .12, s) * sin(s * 88 + 2.2 * sin(atan2(z, u) * 2 + X * 3)); // sleeve
  return d;
}
const SLEEVE = .186, RIPS = [[-.115, 1.17, .1, -.165, 1.095, .05, .017], [.12, 1.3, -.12, .05, 1.215, -.125, .0135]];
// signed distance to the kurta's edges: > 0 cloth, < 0 open. Second value = distance to a sewn edge (for the border)
function kurtaCover(X, y, z, armed) {
  const x = abs(X), rho = sqrt(x * x / 1.3 + (z + .012) ** 2); let hem = rho - .082 + .14 * smooth(1.36, 1.24, y); if (z > 0 && y > 1.15) hem = min(hem, y < 1.268 ? sqrt(x * x + (1.268 - y) ** 2) : (x - (y - 1.268) * .4) * .93);
  let c = min(hem, y - .945);
  if (armed > .3) { const a = atan2(z, armU(x, y)); c = min(c, SLEEVE + .016 * sin(a * 2 + X * 9) + .011 * sin(a * 5 + (X > 0 ? 2 : 0)) - armS(x, y)); }
  for (const r of RIPS) { const ux = r[3] - r[0], uy = r[4] - r[1], uz = r[5] - r[2], h = clamp(((X - r[0]) * ux + (y - r[1]) * uy + (z - r[2]) * uz) / (ux * ux + uy * uy + uz * uz)); const e = sqrt((X - r[0] - ux * h) ** 2 + (y - r[1] - uy * h) ** 2 + ((z - r[2] - uz * h) * .45) ** 2); c = min(c, e - r[6] * (.25 + 3 * h * (1 - h))); }
  return [c, hem];
}
// forearm wraps
const WR0 = .058, wrapF = (X, y, z) => { const x = abs(X), s = armS(x, y), u = armU(x, y), f = s - UP, q = (f / .0265 + atan2(z, u) / (2 * PI) * (X > 0 ? 1 : -1) + 40) % 1; return armF(s, u, z) - .0045 - .0032 * smooth(0, .18, q) * (1 - .55 * q); };
// dhoti
const LX = .109, legR = curve([[.13, .059], [.165, .061], [.186, .055], [.207, .0465], [.228, .061], [.262, .080], [.31, .086], [.39, .084], [.47, .0865], [.6, .094], [.76, .098], [.9, .094]]);
const legZ = curve([[.1, -.012], [.25, -.014], [.42, -.004], [.47, .004], [.6, .004], [.9, 0]]);
function dhotiF(X, y, z) {
  const x = abs(X), px = x - LX, pz = z - legZ(y), th = atan2(pz, px), sd = X > 0 ? 0 : 1.7; let R = legR(y) - .075 * smooth(.87, 1.0, y);
  const m = lerp(.55, 1, smooth(.24, .32, y)) * smooth(.97, .80, y) * (.35 + .65 * smooth(.004, .03, abs(y - .207))), ph = th * 11 + sd * 2 + 1.7 * sin(y * 6.5 + sd) + 1.1 * sin(th * 2 + y * 9), am = .62 + .38 * sin(th * 3 + 2 * sd + 1 + y * 4); // real pleats: a steep and a soft side
  R += m * (.0125 * am * (.5 + .5 * sin(ph + .75 * sin(ph))) - .0065);
  let d = (sqrt(px * px + pz * pz) - R) * .72;
  if (y > .7) { let p = ell(x, y - .93, z + .002, .158, .105, .114); p = sm(p, ell(x - .072, y - .895, z + .05, .078, .08, .066), .03); d = sm(d, p, .05); }
  return d;
}
// lower calf + bare foot (origin of the foot part = ankle joint)
function footF(X, Y, z) {
  const x = abs(X) - .105, y = Y - .05; let d = cap(x, y, z, 0, .2, -.014, 0, .02, -.004, .046, .0315);
  d = sm(d, ell(x, y - .2, z + .026, .046, .09, .042), .02); d = sm(d, cap(x, y, z, 0, .09, -.034, 0, -.03, -.044, .012, .013), .02); // calf, Achilles
  d = sm(d, ell(x + .027, y - .004, z - .002, .012, .014, .014), .012); d = sm(d, ell(x - .027, y + .006, z + .006, .012, .014, .014), .012); // ankle bones
  d = sm(d, ell(x, y + .05, z + .03, .032, .034, .036), .02); d = sm(d, cap(x, y, z, 0, -.018, .012, -.008, -.052, .1, .033, .023), .022); // heel, instep
  d = sm(d, cap(x, y, z, .013, -.062, -.012, .026, -.066, .108, .02, .0165), .02); d = sm(d, ell(x + .004, y + .062, z - .112, .043, .02, .034), .018);
  d = sm(d, cap(x, y, z, -.026, -.0635, .13, -.0285, -.068, .176, .0145, .0125), .008); d = sm(d, cap(x, y, z, -.0055, -.064, .13, -.0045, -.0705, .18, .0105, .0095), .005);
  d = sm(d, cap(x, y, z, .0115, -.065, .125, .0135, -.071, .169, .0098, .0088), .005); d = sm(d, cap(x, y, z, .026, -.066, .118, .0295, -.0715, .156, .0092, .0084), .005); d = sm(d, cap(x, y, z, .038, -.0675, .108, .043, -.072, .141, .009, .0082), .005);
  return max(d, -.0795 - y);
}
// hand in bone space: X = away from the palm, -y = towards the knuckles, +z = thumb side; the handle runs along z through (0,-.055)
const FZ = [.0285, .0095, -.0095, -.0272], FR = [.0099, .0103, .0097, .0087], FY = [0, -.002, .001, .007];
const GRIP = [[.036, -.085], [-.010, -.0885], [-.0295, -.064], [-.0195, -.040]], REST = [[.034, -.084], [-.008, -.091], [-.019, -.063], [.004, -.052]];
const handF = (path, tight) => (x, y, z) => {
  let d = cap(x * 1.32, y, z, 0, .05, 0, .016, -.016, 0, .0275, .0275) / 1.2;
  const b = y + .046, a = x - .0335 + z * z * 8.5, qx = abs(a + b * .1) - .0025, qy = abs(b) - .0225, qz = abs(z - .0005) - .0265 + b * .17; const bx = sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, qy, qz), 0) - .0125; d = sm(d, bx, .022); // palm
  for (let i = 0; i < 4; i++) { d = sm(d, ell(x - path[0][0] - .003 + FZ[i] * FZ[i] * 7, y - path[0][1] - FY[i] - .004, z - FZ[i] * .97, .0125, .0125, .0088), .006); d = sm(d, cap(x, y, z, .0365 - FZ[i] * FZ[i] * 7, -.074, FZ[i] * .95, .0215, -.018, FZ[i] * .45, .0095, .006), .006); } // knuckles, tendons
  d = sm(d, ell(x - .016, y + .024, z - .02, .017, .023, .018), .014);
  let f = 1; for (let i = 0; i < 4; i++) { const o = FY[i], r = FR[i], k = i === 3 ? .9 : 1; let e = cap(x, y, z, path[0][0], path[0][1] + o, FZ[i] * .96, path[1][0] * k, path[1][1] + o, FZ[i], r * 1.12, r);
    e = sm(e, cap(x, y, z, path[1][0] * k, path[1][1] + o, FZ[i], path[2][0] * k, path[2][1] + o * .6, FZ[i], r, r * .94), .004); e = sm(e, cap(x, y, z, path[2][0] * k, path[2][1] + o * .6, FZ[i], path[3][0], path[3][1] + o * .3, FZ[i], r * .94, r * .85), .004); f = i ? sm(f, e, .0022) : e; }
  d = sm(d, f, .008); const q = tight ? .008 : 0;
  let t = cap(x, y, z, .016, -.014, .02, -.008, -.0235, .0395, .0155, .0125); t = sm(t, cap(x, y, z, -.008, -.0235, .0395, -.034 + q, -.041, .041, .0125, .0108), .006); t = sm(t, cap(x, y, z, -.034 + q, -.041, .041, -.0445 + q * 1.4, -.066, .0275, .0108, .0092), .005);
  return sm(d, t, .004);
};
// scarf: two loose loops round the neck, lower in front
const NT = 64, REST_Y = [0, 1].map(i => { // shoulder cloth height under each loop, smoothed round the neck
  const T = Array.from({ length: NT }, (_, j) => { const a = (j / NT) * 2 * PI - PI; let top = 0; for (const e of [-.012, .004, .02]) { const R = (i ? .102 + .012 * cos(a) : .09 + .004 * cos(a)) + e, x = abs(sin(a) * R * 1.12), z = cos(a) * R - .012; let y = 1.47; while (y > 1.3 && trunk(x, y, z) > .0075) y -= .002; top = max(top, y); } return min(top, 1.447); });
  return T.map((_, j) => { let q = 0, w = 0; for (let k = -5; k <= 5; k++) { const g = 6 - abs(k); q += g * T[(j + k + NT) % NT]; w += g; } return q / w; }); });
const restY = (i, a) => { const q = (a + PI) / (2 * PI) * NT, j = Math.floor(q), k = q - j, T = REST_Y[i]; return lerp(T[j % NT], T[(j + 1) % NT], k); };
function scarfF(X, y, z) {
  const zz = z + .012, a = atan2(X, zz), r = sqrt((X / 1.12) ** 2 + zz * zz), c = cos(a); let d = 1;
  for (let i = 0; i < 2; i++) {
    const R = i ? .102 + .012 * c : .09 + .004 * c, H = i ? .026 : .021, T = i ? .0245 : .021, rest = restY(i, a), Y = max(i ? 1.394 - .028 * c + .006 * sin(a) : 1.42 - .016 * c - .005 * sin(a + .8), rest + H * .4);
    const p = r - R, q = y - Y + p * .35, th = atan2(q, p), w = .0042 * sin(th * 3 + a * (i ? 2 : -3) + i) + .0024 * sin(th * 5 - a * 5 + 2 * i), e = ell(p, q, 0, T, H, 1) * .9 - w; if (e < d) scarfF.th = th + 10 + i * 20; d = sm(d, e, .004);
  }
  return d;
}

// ---------- surface nets mesher ----------
function nets(f, lo, hi, h, keep) {
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), g = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + 1.5) * h, lo[1] + (j + 1.5) * h, lo[2] + (k + 1.5) * h), far = abs(c) > h * B * 1.9;
    for (let c2 = k; c2 < min(nz, k + B); c2++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) g[id(a, b, c2)] = far ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h);
  }
  const map = new Int32Array(nx * ny * nz).fill(-1), P = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = g[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    map[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h);
  }
  const I = [], quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = g[id(i, j, k)] < 0; if (o !== g[id(i + 1, j, k)] < 0) quad(map[id(i, j - 1, k - 1)], map[id(i, j, k - 1)], map[id(i, j - 1, k)], map[id(i, j, k)], !o);
    if (o !== g[id(i, j + 1, k)] < 0) quad(map[id(i - 1, j, k - 1)], map[id(i - 1, j, k)], map[id(i, j, k - 1)], map[id(i, j, k)], !o);
    if (o !== g[id(i, j, k + 1)] < 0) quad(map[id(i - 1, j - 1, k)], map[id(i, j - 1, k)], map[id(i - 1, j, k)], map[id(i, j, k)], !o);
  }
  const N = [], G = [0, 0, 0], grad = (x, y, z, e) => { G[0] = f(x + e, y, z) - f(x - e, y, z); G[1] = f(x, y + e, z) - f(x, y - e, z); G[2] = f(x, y, z + e) - f(x, y, z - e); const l = sqrt(G[0] ** 2 + G[1] ** 2 + G[2] ** 2) || 1; G[0] /= l; G[1] /= l; G[2] /= l; return l / (2 * e); };
  for (let i = 0; i < P.length; i += 3) { for (let q = 0; q < 2; q++) { const d = f(P[i], P[i + 1], P[i + 2]), l = grad(P[i], P[i + 1], P[i + 2], h * .12), m = clamp(d / max(l, .4), -h * .6, h * .6); P[i] -= G[0] * m; P[i + 1] -= G[1] * m; P[i + 2] -= G[2] * m; } grad(P[i], P[i + 1], P[i + 2], h * .4); N.push(G[0], G[1], G[2]); }
  return prune({ P, N, I }, keep);
}
function prune({ P, N, I }, keep) { // drop triangles whose three corners are all unwanted, then compact
  const ok = []; for (let i = 0; i < P.length; i += 3) ok.push(!keep || keep(P[i], P[i + 1], P[i + 2])); const re = new Int32Array(ok.length).fill(-1), o = { P: [], N: [], I: [] };
  for (let t = 0; t < I.length; t += 3) if (ok[I[t]] || ok[I[t + 1]] || ok[I[t + 2]]) for (let q = 0; q < 3; q++) { const a = I[t + q]; if (re[a] < 0) { re[a] = o.P.length / 3; o.P.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]); o.N.push(N[a * 3], N[a * 3 + 1], N[a * 3 + 2]); } o.I.push(re[a]); }
  return o;
}
const hollow = (f, x, y, z, nx, ny, nz, a = .012, b = .03) => 1 - .5 * (f(x + nx * a, y + ny * a, z + nz * a) / a + f(x + nx * b, y + ny * b, z + nz * b) / b); // 0 = open, > 0.2 = crease

// ---------- skeleton of delta frames ----------
const SIDE = ['clav', 'shA', 'shB', 'shC', 'upper', 'elH', 'fore', 'foT', 'wr', 'hand', 'hipH', 'hipS', 'thigh', 'knH', 'shin', 'foot', 'toe', 'pfH', 'pf', 'pfT', 'pfI', 'pfJ', 'pbH', 'pb', 'pbT'];
const TAIL = 8, NAMES = ['hips', 'spine', 'chest', 'neckH', 'neck', 'headH', 'head', ...SIDE.map(n => n + 'L'), ...SIDE.map(n => n + 'R'), ...Array.from({ length: TAIL }, (_, i) => 'tail' + i)];
const IX = Object.fromEntries(NAMES.map((n, i) => [n, i])), W = new Float32Array(NAMES.length);
const chain = (names, stops, s, side, w) => { if (w <= 0) return; let i = 0; while (i < stops.length && s > stops[i]) i++; if (i === 0) W[IX[names[0] + side]] += w; else if (i === stops.length) W[IX[names[i - 1] + side]] += w; else { const k = smooth(stops[i - 1], stops[i], s); W[IX[names[i - 1] + side]] += w * (1 - k); W[IX[names[i] + side]] += w * k; } };
const armness = (x, y, z) => { const s = armS(x, y), dA = cap(s, armU(x, y), z, -.02, 0, 0, .6, 0, 0, .062, .04); const t = min(ell(x, y - 1.225, z + .008, .158, .2, .112), ell(x - .128, y - 1.205, z + .042, .062, .125, .066), ell(x - .083, y - 1.262, z - .076, .094, .064, .05)); return max(smooth(-.03, .035, t - dA), smooth(.2, .26, s) * smooth(.24, .3, x)); };
const ARMN = ['clav', 'shA', 'shB', 'shC', 'upper', 'upper', 'elH', 'fore', 'fore', 'foT', 'wr', 'wr', 'hand'], ARMT = [-.075, -.022, .03, .085, .2, .235, .29, .345, UP + .07, UP + .155, UP + .235, UP + .25, UP + .29];
const LEGN = ['hipH', 'hipS', 'thigh', 'thigh', 'knH', 'shin', 'shin', 'foot'], LEGT = [-.88, -.8, -.6, -.535, -.47, -.405, -.15, -.055];
function legW(x, y, z, side, w) { // hips -> leg
  const k = smooth(.965, .88, y) * lerp(smooth(-.005, .05, x), 1, smooth(.81, .75, y)); W[IX.hips] += w * (1 - k); if (z > .06 && y < .06) { const t = smooth(.112, .142, z); W[IX['toe' + side]] += w * t; W[IX['foot' + side]] += w * (1 - t); } else chain(LEGN, LEGT, -y, side, w * k);
}
function weigh(X, y, z) {
  W.fill(0); const x = abs(X), side = X >= 0 ? 'L' : 'R'; if (y < .965 && x < .33) return legW(x, y, z, side, 1);
  const A = armness(x, y, z); chain(ARMN, ARMT, armS(x, y), side, A); const B = 1 - A; if (B <= 0) return;
  const c = .8 * smooth(.05, .16, x) * smooth(1.25, 1.37, y); W[IX['clav' + side]] += B * c; const T = B * (1 - c);
  if (y > 1.38 && x < .11) chain(['chest', 'neckH', 'neck', 'headH', 'head'], [1.385, 1.415, 1.45, 1.5, 1.545], y, '', T); else chain(['hips', 'spine', 'spine', 'chest'], [.955, 1.045, 1.09, 1.19], y, '', T);
}
function panelW(x, y, front, side) { W.fill(0); const p = front ? 'pf' : 'pb', k = smooth(.965, .88, y); W[IX.hips] += 1 - k; chain([p + 'H', p, p, p + 'T'], [-.88, -.8, -.78, -.66], -y, side, k); if (front) { const g = smooth(.085, .045, x) * smooth(.865, .77, y), a = IX['pf' + side], b = IX['pfT' + side]; W[IX['pfI' + side]] = g * W[a]; W[IX['pfJ' + side]] = g * W[b]; W[a] *= 1 - g; W[b] *= 1 - g; } }

// ---------- materials: physically based, all detail worked out per pixel in the bind pose (metres), so it never swims ----------
const rgb = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export const SURF = `varying vec3 vR; varying vec4 vF; float gPx = 1e-3, gR = .8, gM = 0., gS = 1.; vec2 gD = vec2(0.);
  float h3(vec3 p){ p=fract(p*.3183099+vec3(.1,.23,.37)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float nz(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float ft(float wl){ return 1.-smoothstep(.22,.55,gPx/wl); } // fades a detail of this wavelength before it can shimmer
  float fd(vec3 q){ vec3 w=vec3(nz(q*.55+11.),nz(q*.55+27.),nz(q*.55+43.))-.5; q+=w*1.9; float a=2.*nz(q)-1., b=2.*nz(q*2.03+7.)-1.; return sqrt(a*a+.012)*.74+sqrt(b*b+.02)*.26; } // cloth: round crests, soft narrow valleys
  float wv(vec2 q, float l){ float k=ft(l); if(k<=0.) return .5; q*=6.28318/l; return .5+.5*sin(q.x)*sin(q.y)*k; }
  float st(float e, float x){ float w=max(fwidth(x),1e-5); return clamp((x-e)/w+.5,0.,1.); }
  float line(float x, float w){ return 1.-st(w, abs(x)); }
  float seg(vec2 p, vec2 a, vec2 b){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.)); }
  float fray(){ return vF.x + (nz(vR*vec3(420.,55.,420.))-.5)*.010*ft(.004) + (nz(vR*70.)-.5)*.010 + (nz(vR*26.)-.5)*.010; }
  vec3 bmp(vec3 N, float face){ vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),a=cross(Y,N),b=cross(N,X); float d=dot(X,a)*face; vec3 g=sign(d)*(gD.x*a+gD.y*b); d=abs(d)+1e-12; float l=length(g)/d; g*=min(1.,1.1/max(l,1e-4)); return normalize(d*N-g); }\n`;
// surf(toon options, cache key, { hgt: height in metres at (p, f), code: edits c, gR, gM, gS (H0 = height), cut, spec, trans: light through thin cloth, vert, attrs, uni, out })
export function surf(o, key, { hgt = 'return 0.;', code = '', cut = false, spec = 1, trans = 0, vert = 'vR = rest; vF = fld;', attrs = 'attribute vec3 rest; attribute vec4 fld;', uni = {}, pars = '', out = '' }) {
  const m = toon(o), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, uni);
    s.vertexShader = attrs + ' varying vec3 vR; varying vec4 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ' + vert);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${SURF}${pars}\nfloat HGT(vec3 p, vec4 f){ ${hgt} }\nvoid main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      gPx = max(length(dFdx(vR)), length(dFdy(vR))); gR = roughness; gM = metalness; gS = ${spec.toFixed(3)}; ${cut ? 'float cv = fray(); if (cv < 0.) discard;' : 'float cv = 1.;'}
      float H0 = HGT(vR, vF); gD = vec2(HGT(vR+dFdx(vR), vF+dFdx(vF)), HGT(vR+dFdy(vR), vF+dFdy(vF)))-H0; { vec3 c = diffuseColor.rgb; ${code} diffuseColor.rgb = clamp(c, 0., .78); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = bmp(normal, faceDirection);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= gS; material.specularF90 *= gS;')
      .replace('#include <opaque_fragment>', `${trans ? `{ vec3 tr = vec3(0.); \n#if NUM_DIR_LIGHTS > 0\n for (int i = 0; i < NUM_DIR_LIGHTS; i++) tr += directionalLights[i].color * max(-dot(normal, directionalLights[i].direction), 0.); \n#endif\n outgoingLight += tr * diffuseColor.rgb * ${(trans * .3183).toFixed(4)}; }` : ''} ${out}
        #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'surf-' + key; m.userData.cut = cut; return m;
}
export const SKIN = { color: '#dfb594', shade: '#d6b2ba', muscle: '#b47a5a' }; // fair, warm, never near white; the head should use the same colour
const ARMC = `float X=abs(p.x), s=(X-${SX})*${S40.toFixed(5)}-(p.y-${SY})*${C40.toFixed(5)}, u=(X-${SX})*${C40.toFixed(5)}+(p.y-${SY})*${S40.toFixed(5)};`;
const DIRT = rgb('#4a3b2d'), INDIGO = rgb('#7d8492');
const CUTS = [['>', .205, .012, .240, .022], ['>', .222, -.004, .246, .003], ['<', .236, -.018, .268, .004], ['<', .188, .02, .204, .034]]; // small cuts on the upper arms: side, along / across the arm
const VEIN = 'abs(nz(vec3(s*17.+3.,u*52.,p.z*52.)*step(.5,p.y)+p*vec3(48.,15.,48.)*step(p.y,.5))-.5)';
const MATS = () => ({
  skin: surf({ color: SKIN.color, shade: SKIN.shade, rough: .56, sss: .8, rim: .55 }, 'skin', { spec: .85,
    hgt: `${ARMC} float limb = smoothstep(.27,.33,X)+smoothstep(.30,.16,p.y), v = ${VEIN};
      return .00045*limb*smoothstep(.09,.0,v)*ft(.006) + .0007*nz(p*48.) + .00013*nz(p*380.)*ft(.0032) + .00005*nz(p*1050.)*ft(.0014);`,
    code: `vec3 p = vR; ${ARMC} float n = nz(p*21.), q = nz(p*8.+4.), m = nz(p*74.), cav = smoothstep(.03,.6,vF.y), low = smoothstep(.15,.015,p.y), limb = smoothstep(.27,.33,X)+smoothstep(.30,.16,p.y);
      c *= mix(vec3(.94,.90,.88), vec3(1.05,1.04,1.03), n*.65+m*.35); c *= mix(vec3(1.), vec3(1.0,.84,.79), clamp(vF.z*.75+smoothstep(.45,.8,q)*.4,0.,1.));
      c *= mix(vec3(1.), vec3(.50,.34,.30), cav*.85); float v = ${VEIN}; c *= mix(vec3(1.), vec3(.86,.94,.96), limb*smoothstep(.09,.0,v)*.45);
      float d = smoothstep(.50,.86, nz(p*11.+7.)*.62+m*.30+cav*.22+low*.42+smoothstep(.45,.6,X)*.10); c = mix(c, c*vec3(.66,.57,.50)+vec3(.010,.007,.005), d*.5);
      ${CUTS.map(([a, s0, u0, s1, u1]) => `if (p.x ${a} 0. && p.z > 0. && X > .3) { float e = seg(vec2(s,u), vec2(${s0},${u0}), vec2(${s1},${u1}))+(nz(p*300.)-.5)*.0012; c = mix(c, c*vec3(.95,.55,.50), smoothstep(.007,.001,e)*.7); c = mix(c, vec3(.13,.012,.010), smoothstep(.0014,.0004,e)*.9); }`).join(' ')}
      float sw = smoothstep(.42,.72, nz(p*vec3(26.,13.,26.)+2.))*(1.-d); gR = mix(.62, .40, sw) + (m-.5)*.10 + d*.18; c = mix(c, vec3(.52,.30,.24), vF.w*.6); gR = mix(gR, .32, vF.w); gS *= 1.-cav*.6;` }),
  kurta: surf({ color: '#434b60', shade: '#b4b2cc', rough: .93, rim: .4, side: THREE.DoubleSide }, 'kurta', { cut: true, spec: .35, trans: .05,
    hgt: `${ARMC} float arm = smoothstep(.02,.07,s)*step(.2,X), low = smoothstep(1.17,1.03,p.y), sg = sign(p.x); vec2 a = vec2(X-.185, p.y-1.255); float r = length(a), t = atan(a.y,-a.x);
      float h = mix(.0115*fd(vec3(p.x*8.+p.y*9.*sg, p.y*7., p.z*11.)), .0095*fd(vec3(p.x*11., p.y*34.+X*16., p.z*11.)), low); h = mix(h, .0090*fd(vec3(t*2.6+sg, r*7., p.z*7.)), smoothstep(.17,.07,r)*smoothstep(.0,.05,r)*.8);
      h = mix(h, .0085*fd(vec3(s*27.+u*9.*sg, u*13., p.z*13.)), arm); vec2 w = mix(vec2(atan(p.x,p.z)*.15, p.y), vec2(atan(p.z,u)*.06, s), arm);
      return h + .0011*nz(p*vec3(60.,95.,60.)) + .00034*wv(w,.0032) + .00035*nz(vec3(w.x*70.,w.y*520.,1.))*ft(.004);`,
    code: `vec3 p = vR; ${ARMC} float cr = smoothstep(.0028,.0098,H0), n = nz(p*7.), n1 = nz(p*24.+3.), n2 = nz(p*90.), cav = smoothstep(.0,.55,vF.y); vec3 fad = ${INDIGO};
      c *= mix(.55, 1.40, n*.55+n1*.45); c = mix(c, fad*.62, smoothstep(.35,.95, cr*.62+n1*.42)*.62); c *= mix(.62, 1.05, cr); c *= mix(1.,.42,cav*.8); // uneven dye, rubbed pale on the crests
      float slub = nz(vec3(p.x*34.,p.y*430.,p.z*34.)); c *= mix(1., .90+.20*slub, ft(.005)); c *= mix(1., .72+.5*wv(vec2(atan(p.x,p.z)*.15,p.y),.0032), .6);
      float wet = smoothstep(.55,.85, nz(p*13.+9.)*.5 + smoothstep(.12,.0,X)*smoothstep(1.02,1.2,p.y)*.35 + smoothstep(.09,.03,length(vec2(X-.185,p.y-1.24)))*.5); c *= mix(1.,.58,wet); gR = mix(.95,.74,wet); gS = mix(.30,.7,wet); // sweat
      float d = smoothstep(.50,.82, nz(p*9.+21.)*.55+n2*.22+smoothstep(1.12,.95,p.y)*.30); c = mix(c, ${DIRT}*.75, d*.55);
      vec3 gold = ${rgb('#7d6238')}; float worn = smoothstep(.30,.62,n1*.6+n2*.5);
      for (int i=0;i<2;i++) { float b, ang, on = 1.; if (i==0) { b = vF.z; ang = p.y; } else { b = s-.112; ang = atan(p.z,u)*.062; on = step(.205, X); }
        vec3 q = mix(c, c*.55, st(0.,b)*(1.-st(.021,b))); float g = max(line(b-.004,.0011), line(b-.0175,.0010)); g = max(g, (1.-st(.0030, abs(b-.0108)+abs(fract(ang/.0125)-.5)*.0095))*st(.004,b)); q = mix(q, gold*(.6+.7*n2), g*(1.-worn*.75)); c = mix(c, q, on); }
      c = mix(c, fad*.75, (1.-smoothstep(.0,.007,cv))*.65);` }),
  panel: surf({ color: '#434b60', shade: '#b4b2cc', rough: .93, rim: .3, side: THREE.DoubleSide }, 'panel', { cut: true, spec: .35, trans: .22,
    hgt: `return -.0035*smoothstep(0.,1.,f.y) + .0080*fd(vec3(p.x*15., p.y*4., p.z*15.)) + .0010*nz(p*vec3(80.,50.,80.)) + .00034*wv(vec2(p.x+p.z,p.y),.0032);`,
    code: `vec3 p = vR; float n = nz(p*8.+5.), n1 = nz(p*26.), n2 = nz(p*95.), low = smoothstep(.80,.60,p.y); vec3 fad = ${INDIGO}; c *= mix(.62,1.30,n*.5+n1*.5); c = mix(c, fad*.6, smoothstep(.4,.95,(1.-vF.y)*.35+n1*.5)*.42); c *= mix(1.,.50,smoothstep(.25,1.1,vF.y)*.8);
      c *= mix(1., .90+.20*nz(vec3(p.x*34.,p.y*430.,p.z*34.)), ft(.005)); float b = vF.z, worn = smoothstep(.28,.60,n1*.6+n2*.5); vec3 gold = ${rgb('#7d6238')}; c = mix(c, c*.55, 1.-st(.026,b)); float g = max(line(b-.0045,.0011), line(b-.0215,.0010)); g = max(g, 1.-st(.0036, abs(b-.0130)+abs(fract(vF.w/.0145)-.5)*.011)); c = mix(c, gold*(.6+.7*n2), g*(1.-worn*.75));
      float d = smoothstep(.44,.80, nz(p*10.+31.)*.45+n2*.22+low*.42); c = mix(c, ${DIRT}*.85, d*.70); c = mix(c, fad*.7, (1.-smoothstep(.0,.007,cv))*.6); gR = .95;` }),
  dhoti: surf({ color: '#c4baa4', shade: '#b9b0c4', rough: .92, rim: .35, side: THREE.DoubleSide }, 'dhoti', { cut: true, spec: .35, trans: .10,
    hgt: `float X=abs(p.x), th=atan(p.z,X-.109), knee = smoothstep(.40,.46,p.y)*smoothstep(.62,.54,p.y); float h = .0095*fd(vec3(p.x*15.,p.y*5.,p.z*15.)); h = mix(h, .0105*fd(vec3(p.x*8.,p.y*32.+X*14.,p.z*8.)), knee*.75);
      h += .0030*smoothstep(-.0015,.0015,f.z+.0075); // the free edge of the cloth lies on top
      return h + .0009*nz(p*vec3(85.,40.,85.)) + .00032*wv(vec2(th*.09,p.y),.0028) + .00030*nz(vec3(th*7.,p.y*560.,X*40.))*ft(.0035);`,
    code: `vec3 p = vR; float X=abs(p.x), th=atan(p.z,X-.109), cr = smoothstep(.0026,.0098,H0), n = nz(p*8.), n1 = nz(p*27.), n2 = nz(p*100.), cav = smoothstep(.0,.62,vF.y), low = smoothstep(.55,.16,p.y);
      c *= mix(vec3(.80,.77,.72), vec3(1.10,1.08,1.05), n*.5+n1*.5); c *= mix(vec3(.60,.55,.51), vec3(1.), cr); c *= mix(vec3(1.), vec3(.36,.29,.26), cav*.9); c *= mix(1., .88+.24*nz(vec3(th*7.,p.y*560.,X*40.)), ft(.0045)*.8);
      float b = vF.z, worn = smoothstep(.35,.7,n1*.6+n2*.45); c = mix(c, ${rgb('#6b2a1c')}*(.7+.6*n2), line(b,.0046)*(1.-worn*.45)); c = mix(c, ${rgb('#80642f')}, line(abs(b)-.0068,.0010)*(1.-worn*.7)); c *= 1.-.45*smoothstep(.012,.0,-(b+.0075))*step(b,-.0075);
      float d = smoothstep(.40,.86, nz(p*9.+13.)*.50+n2*.20+low*.42); c = mix(c, c*vec3(.44,.37,.30)+vec3(.006,.004,.003), d*.85);
      float k = p.y-.207; c = mix(c, ${rgb('#4a2018')}*(.6+.8*n2), line(k,.0115)); c *= 1.-.5*smoothstep(.007,.0,abs(abs(k)-.0125)); gR = .94;` }),
  fan: surf({ color: '#b5ab93', shade: '#b9b0c4', rough: .92, rim: .35, side: THREE.DoubleSide }, 'fan', { cut: true, spec: .3, trans: .10, hgt: 'return -.0085*f.y + .0060*fd(vec3(p.x*34.,p.y*6.,1.)) + .0009*nz(p*vec3(85.,40.,85.)) + .00032*wv(p.xy,.0028);',
    code: `vec3 p = vR; float n = nz(p*8.), n1 = nz(p*27.), n2 = nz(p*100.); c *= mix(vec3(.80,.77,.72), vec3(1.10,1.08,1.05), n*.5+n1*.5); c *= mix(vec3(1.), vec3(.40,.34,.31), smoothstep(.1,.95,vF.y)*.95); c = mix(c, ${rgb('#6b2a1c')}*(.7+.6*n2), line(vF.z,.0062)*.85); c = mix(c, ${rgb('#80642f')}, line(abs(vF.z)-.0085,.0009)*.6); c = mix(c, c*vec3(.44,.37,.30), smoothstep(.45,.85,n*.5+n2*.2+smoothstep(.75,.5,p.y)*.3)*.7); gR = .94;` }),
  wrap: surf({ color: '#9b8c70', shade: '#b0a6bc', rough: .93, rim: .35, side: THREE.DoubleSide }, 'wrap', { cut: true, spec: .35,
    hgt: `${ARMC} float g=s-${UP}, a=atan(p.z,u), q=fract(g/.0265+a/6.2831853*sign(p.x)+40.); return .0016*smoothstep(0.,.07,q)*(1.-.5*q) + .0016*fd(vec3(g*95.+a*.8,a*2.6,sign(p.x)*3.)) + .0004*wv(vec2(a*.042,g),.0021) + .0005*nz(p*230.)*ft(.005);`,
    code: `vec3 p = vR; ${ARMC} float g=s-${UP}, a=atan(p.z,u), q=fract(g/.0265+a/6.2831853*sign(p.x)+40.), n = nz(p*30.), n2 = nz(p*110.); c *= mix(.72,1.12,n*.6+n2*.4); c *= mix(.34,1.,smoothstep(0.,.10,q))*mix(.80,1.,smoothstep(1.,.80,q)); c *= mix(1.,.5,smoothstep(.05,.6,vF.y)*.7); c *= mix(1.,.62+.7*wv(vec2(a*.042,g),.0021),.7);
      c = mix(c, c*vec3(.42,.33,.26), smoothstep(.45,.80,nz(p*17.+3.)*.7+n2*.25+smoothstep(.17,.26,g)*.2)*.85); c = mix(c, vec3(.075,.016,.012), smoothstep(.66,.80,nz(p*24.+50.))*.6); gR = .95;` }),
  belt: surf({ color: '#4b271c', shade: '#b0a0b8', rough: .92, rim: .35, side: THREE.DoubleSide }, 'belt', { spec: .35, trans: .10,
    hgt: `return -.0030*f.y + .0034*fd(vec3(p.x*8.,p.y*62.,p.z*8.)) + .0004*wv(vec2(p.x+p.z,p.y),.0030) + .0006*nz(p*150.)*ft(.007);`,
    code: `vec3 p = vR; float n = nz(p*28.), n2 = nz(p*105.); c *= mix(.55,1.35,n*.6+n2*.4); c *= mix(1.,.45,smoothstep(.1,.8,vF.y)); c *= .72+.4*smoothstep(.0,.003,H0+.0006); c = mix(c, ${rgb('#7d6238')}, line(vF.z,.0013)*.55*step(.45,n2)); c = mix(c, ${DIRT}*.8, smoothstep(.5,.8,nz(p*16.+3.)*.75+n2*.2)*.5); gR = .94;` }),
  scarf: surf({ color: '#875a48', shade: '#b8a6b4', rough: .96, rim: .45, side: THREE.DoubleSide }, 'scarf', { cut: true, spec: .22, trans: .30,
    hgt: `float lo = step(20.,f.w), loop = step(5.,f.w), a = atan(p.x,p.z+.012), th = f.w-10.-20.*lo; vec2 w = mix(vec2(p.x,p.y), vec2(a*.10, th*.022), loop);
      float h = mix(.0040*fd(vec3(p.x*30.,p.y*7.,1.)), .0095*fd(vec3(p.x*11.+lo*7., p.y*30., p.z*11.)), loop); return h - .0075*(1.-loop)*f.y + .00055*wv(w,.0036) + .0009*nz(p*260.)*ft(.0045) + .0008*nz(p*90.);`,
    code: `vec3 p = vR; float lo = step(20.,vF.w), loop = step(5.,vF.w), a = atan(p.x,p.z+.012), th = vF.w-10.-20.*lo; vec2 w = mix(vec2(p.x,p.y), vec2(a*.10, th*.022), loop); float cr = smoothstep(.0020,.0092,H0), n = nz(p*12.), n1 = nz(p*40.), n2 = nz(p*240.);
      c *= mix(.66,1.24,n*.5+n1*.5); c *= mix(vec3(.50,.44,.42), vec3(1.05), cr); c *= mix(vec3(1.), vec3(.34,.27,.26), smoothstep(.02,.45,vF.y)*.9); c *= mix(1., .76+.48*wv(w,.0036), ft(.0036)*.6); c *= mix(1.,.72+.56*n2,ft(.0045)); c = mix(c, ${rgb('#8d7664')}, smoothstep(.52,.85,n1*.5+cr*.3+n*.2)*.35); // dust on the crests
      c = mix(c, ${rgb('#80642f')}, line(vF.z,.0018)*.6); c = mix(c, c*vec3(.40,.34,.30), smoothstep(.55,.8,nz(p*15.+8.))*.55); gR = .97;` }),
});

export function attachVeerBody(rig) {
  const group = new THREE.Group(), M = MATS(); group.name = 'veerBody'; rig.root.updateMatrixWorld(true);
  const wq = o => o.getWorldQuaternion(new THREE.Quaternion()), wp = o => o.getWorldPosition(V()), BQ = {}, BP = {}; for (const n in rig.b) { BQ[n] = wq(rig.b[n]).invert(); BP[n] = wp(rig.b[n]); }
  // pivots of every frame in the bind pose
  const PV = { hips: BP.hips, spine: BP.spine, chest: BP.chest, neckH: BP.neck, neck: BP.neck, headH: BP.head, head: BP.head }, from = { clav: 'clav', shA: 'upper', shB: 'upper', shC: 'upper', upper: 'upper', elH: 'fore', fore: 'fore', foT: 'fore', wr: 'hand', hand: 'hand', hipH: 'thigh', hipS: 'thigh', thigh: 'thigh', knH: 'shin', shin: 'shin', foot: 'foot', toe: 'toe', pfH: 'thigh', pf: 'thigh', pbH: 'thigh', pb: 'thigh' };
  for (const s of 'LR') { for (const n in from) PV[n + s] = BP[from[n] + s]; const k = s === 'L' ? 1 : -1; PV['pfT' + s] = V(k * .1, .76, .125); PV['pfI' + s] = PV['pfJ' + s] = V(k * .062, .8, .132); PV['pbT' + s] = V(k * .1, .76, -.125); PV['toe' + s] = V(k * .105, .05 - .062, .118); }
  const TA = V(.035, 1.408, -.128), TL = .34; for (let i = 0; i < TAIL; i++) PV['tail' + i] = V(TA.x, TA.y - TL * i / TAIL, TA.z);
  const bones = NAMES.map(n => { const b = new THREE.Bone(); b.name = 'v_' + n; b.matrixAutoUpdate = false; b.matrix.makeTranslation(PV[n].x, PV[n].y, PV[n].z); group.add(b); return b; }), skel = new THREE.Skeleton(bones, NAMES.map(n => new THREE.Matrix4().makeTranslation(-PV[n].x, -PV[n].y, -PV[n].z)));
  group.updateMatrixWorld(true);

  function skinned({ P, N, I }, mat, ink, fields, weight = weigh) {
    const n = P.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), F = new Float32Array(n * 4), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; weight(x, y, z, i); const top = []; for (let b = 0; b < W.length; b++) if (W[b] > .002) top.push([W[b], b]); top.sort((a, b) => b[0] - a[0]); top.length = min(4, top.length); let t = 0; for (const a of top) t += a[0];
      top.forEach((a, q) => { si[i * 4 + q] = a[1]; sw[i * 4 + q] = a[0] / t; }); F.set(fields(x, y, z, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], i), i * 4);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rest', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('onormal', g.attributes.normal);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('fld', new THREE.BufferAttribute(F, 4)); g.setIndex(I);
    const m = new THREE.SkinnedMesh(g, mat); m.bind(skel, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    return m;
  }
  const crease = f => (x, y, z, a, b, c) => hollow(f, x, y, z, a, b, c);

  // ---- skin: neck, chest opening, arms ----
  const cover = (x, y, z) => kurtaCover(x, y, z, armness(abs(x), y, z)), blush = (x, y, z) => { const ax = abs(x), s = armS(ax, y) - UP; return smooth(.05, .01, sqrt(s * s + armU(ax, y) ** 2 + (z + .045) ** 2)); }, skC = crease(upperF);
  skinned(nets(upperF, [-.62, .93, -.17], [.62, 1.55, .17], .0098, (x, y, z) => y < 1.546 && cover(x, y, z)[0] < .05 && y > .97 && !(armS(abs(x), y) > UP + WR0 + .02 && abs(x) > .3)), M.skin, 4.5, (x, y, z, a, b, c) => [1, skC(x, y, z, a, b, c), blush(x, y, z), 0]);
  // ---- hands ----
  const hand = (path, k, tight) => { const f0 = handF(path, tight), o = nets(f0, [-.062, -.112, -.05], [.062, .034, .066], .0044, (x, y) => y < .024), b = BP['hand' + (k > 0 ? 'L' : 'R')], F = [];
    for (let i = 0; i < o.P.length; i += 3) { const [x, y, z] = o.P.slice(i, i + 3), [a, d, e] = o.N.slice(i, i + 3); F.push([1, hollow(f0, x, y, z, a, d, e, .004, .009), smooth(.016, .006, sqrt((x - .04) ** 2 + (y + .092) ** 2)) * .8, tight ? 0 : smooth(.0085, .0065, sqrt((x + .052) ** 2 + ((y + .062) * .8) ** 2 + ((z - .029) * 1.1) ** 2))]);
      o.P[i] = b.x + k * (x * C40 - y * S40); o.P[i + 1] = b.y + x * S40 + y * C40; o.N[i] = k * (a * C40 - d * S40); o.N[i + 1] = a * S40 + d * C40; }
    if (k < 0) for (let i = 0; i < o.I.length; i += 3) { const t = o.I[i]; o.I[i] = o.I[i + 1]; o.I[i + 1] = t; }
    return skinned(o, M.skin, 3.4, (x, y, z, a, d, e, i) => F[i]); };
  hand(GRIP, -1); const handGrip = hand(GRIP, 1), handRest = hand(REST, 1, true);
  // ---- forearm wraps ----
  const wC = crease((x, y, z) => armF(armS(abs(x), y), armU(abs(x), y), z) - .006), fOf = (x, y) => armS(abs(x), y) - UP;
  skinned(nets(wrapF, [-.62, .85, -.08], [.62, 1.12, .08], .0096, (x, y) => abs(x) > .3 && fOf(x, y) > WR0 - .012 && fOf(x, y) < FO + .012), M.wrap, 4, (x, y, z, a, b, c) => { const f = fOf(x, y); return [min(f - WR0 + .004 * sin(atan2(z, armU(abs(x), y)) * 3), FO + .002 - f) + .003, wC(x, y, z, a, b, c), 0, 0]; });
  // ---- kurta ----
  const kC = (x, y, z, a, b, c) => hollow(kurtaF, x, y, z, a, b, c, .009, .024); skinned(nets(kurtaF, [-.48, .92, -.18], [.48, 1.47, .18], .0118, (x, y, z) => cover(x, y, z)[0] > -.012), M.kurta, 5, (x, y, z, a, b, c) => {
    const [q, hem] = cover(x, y, z); return [q, kC(x, y, z, a, b, c), hem, 0]; });
  // ---- dhoti, calves, feet ----
  const dC = crease(dhotiF); skinned(nets(dhotiF, [-.24, .13, -.16], [.24, .99, .16], .0104, (x, y) => y > .16 && y < .972), M.dhoti, 5, (x, y, z, a, b, c) => { const th = atan2(z, abs(x) - LX); return [y - .172 - .007 * sin(th * 4 + (x > 0 ? 0 : 2)), dC(x, y, z, a, b, c), y > .26 ? (y - .56 - .13 * sin(th - .35)) * .72 : 1, 0]; });
  const toes = [[-.0285, -.057, .181, .0085], [-.0045, -.063, .184, .006], [.0135, -.064, .172, .0055], [.0295, -.065, .159, .005], [.043, -.066, .144, .0045]];
  skinned(nets(footF, [-.17, -.035, -.09], [.17, .26, .2], .009, (x, y) => y < .215), M.skin, 4, (x, y, z, a, b, c) => { let nail = 0; for (const t of toes) nail = max(nail, smooth(t[3] * 1.3, t[3] * .8, sqrt((abs(x) - .105 - t[0]) ** 2 + (y - .05 - t[1]) ** 2 + (z - t[2]) ** 2))); return [1, hollow(footF, x, y, z, a, b, c, .006, .014) * .72, z > .14 && y < .02 ? .6 : 0, nail]; });
  // ---- scarf loops ----
  skinned(nets(scarfF, [-.16, 1.31, -.16], [.16, 1.5, .16], .0092), M.scarf, 4.5, (x, y, z, a, b, c) => { const o = hollow(scarfF, x, y, z, a, b, c, .007, .016); scarfF(x, y, z); return [1, o, 1, scarfF.th]; }, (x, y, z) => { W.fill(0); const k = smooth(1.42, 1.47, y) * .4, c = .8 * smooth(.05, .16, abs(x)); W[IX.neckH] = k; W[IX.chest] = (1 - k) * (1 - c); W[IX[x > 0 ? 'clavL' : 'clavR']] = (1 - k) * c; });

  // ---- grids: belt, skirt panels, sash tails, scarf tail. closed thin shells; out(p) = rough outward direction ----
  function shell(nu, nv, at, thick, out, loop) {
    const P = [], N = [], I = [], uv = [], row = nu + 1; let flip = 0; for (const s of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = at(u, v), e = 1e-3, n = at(u, min(1, v + e)).sub(at(u, max(0, v - e))).cross(at(loop ? u + e : min(1, u + e), v).sub(at(loop ? u - e : max(0, u - e), v))).normalize(); if (n.dot(out(p)) < 0) { n.negate(); flip++; }
      const rim = j === 0 || j === nv || (!loop && (i === 0 || i === nu)); p.addScaledVector(n, rim ? 0 : s * thick / 2); P.push(p.x, p.y, p.z); N.push(n.x * s, n.y * s, n.z * s); uv.push([u, v]); }
    const f = flip > P.length / 6; for (let s = 0; s < 2; s++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s * row * (nv + 1) + j * row + i, b = a + 1, c = a + row, d = c + 1; (s === 1) !== f ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
    return { P, N, I, uv };
  }
  // hanging sheets: skinned on the CPU, then lifted off both legs along the outside so no thigh or shin can ever come through
  const sheets = [];
  function drape(o, nu, nv, thick, mat, fields, weight) {
    const src = skinned(o, mat, 0, fields, weight), g = src.geometry, n = (nu + 1) * (nv + 1), P = g.attributes.position, S = { nu, nv, n, thick, src, g, c: [], w: [], out: [], sg: [] }; group.remove(src);
    for (let i = 0; i < n; i++) { const c = V().fromBufferAttribute(P, i).add(V().fromBufferAttribute(P, i + n)).multiplyScalar(.5); S.c.push(c); S.out.push(V(c.x, 0, c.z).normalize()); S.w.push([0, 1, 2, 3].map(q => [g.attributes.skinIndex.array[i * 4 + q], g.attributes.skinWeight.array[i * 4 + q]]).filter(q => q[1] > 0)); }
    const at = (i, j) => S.c[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)]; let v = 0; for (let j = 1; j < nv; j++) for (let i = 1; i < nu; i++) v += at(i + 1, j).clone().sub(at(i - 1, j)).cross(at(i, j + 1).clone().sub(at(i, j - 1))).dot(V().fromBufferAttribute(g.attributes.normal, j * (nu + 1) + i)); S.sg = v < 0 ? -1 : 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.deleteAttribute('onormal'); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
    const m = S.mesh = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); sheets.push(S); return m;
  }
  function hang(D, P) {
    let stand = 1; const legs = []; for (const s of 'LR') { const h = P['thigh' + s], k = P['shin' + s], a = P['foot' + s]; const w = smooth(.72, .95, h.clone().sub(k).normalize().dot(V(0, 1, 0).applyQuaternion(D.hips))); stand = min(stand, w); legs.push([h, k, .108, .099, .034 * w], [k, a, .099, .062, 0]); }
    const mats = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrix, skel.boneInverses[i])), q = V(), u = V(), r = V(), nn = V(), up = V(0, 1, 0).applyQuaternion(D.hips);
    const lift = (p, N, ex) => { for (let it = 0; it < 2; it++) for (const [a, b, r1, r2, hip] of legs) { u.subVectors(b, a); const L2 = u.lengthSq(), t = clamp(r.subVectors(p, a).dot(u) / L2), R = lerp(r1, r2, t) + ex - hip * smooth(.30, .0, t); q.copy(a).addScaledVector(u, t); r.subVectors(p, q); const l2 = r.lengthSq(); if (l2 >= R * R) continue; nn.copy(N).addScaledVector(up, .7); nn.addScaledVector(u, -nn.dot(u) / L2); if (nn.lengthSq() < .02) nn.copy(r); nn.normalize(); const d = r.dot(nn); p.addScaledVector(nn, -d + sqrt(max(0, d * d + R * R - l2)) + 1e-4); } };
    for (const S of sheets) {
      const { nu, nv, n } = S, ex = nu > 40 ? -.002 : .008, p0 = [], p = [], N = S.out.map(o => o.clone().applyQuaternion(D.hips)); let d = [];
      for (let i = 0; i < n; i++) { const a = V(); for (const [b, w] of S.w[i]) a.addScaledVector(q.copy(S.c[i]).applyMatrix4(mats[b]), w); p0.push(a); const b = a.clone(); lift(b, N[i], ex); d.push(b.sub(a)); }
      const K = nu > 40 ? 4 : 1; for (let it = 0; it < 6; it++) d = d.map((x, i) => { const c = i % (nu + 1), j = (i - c) / (nu + 1), o = x.clone().multiplyScalar(2); for (const [a, b] of [[c - K, j], [c + K, j], [c, j - 1], [c, j + 1]]) o.add(d[clamp(b, 0, nv) * (nu + 1) + clamp(a, 0, nu)]); return o.divideScalar(6); });
      for (let i = 0; i < n; i++) { const a = p0[i].clone().addScaledVector(d[i], smooth(0, .12, ((i / (nu + 1)) | 0) / nv)); const k = smooth(0, lerp(.05, .16, stand), ((i / (nu + 1)) | 0) / nv); if (k > 0) { q.copy(a); const b = a.clone(); lift(b, N[i], ex); a.lerp(b, k); } p.push(a); }
      const A = S.g.attributes.position.array, B = S.g.attributes.normal.array, at = (i, j) => p[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i, m = V().subVectors(at(i + 1, j), at(i - 1, j)).cross(q.subVectors(at(i, j + 1), at(i, j - 1))).normalize().multiplyScalar(S.sg), h = i === 0 || i === nu || j === 0 || j === nv ? 0 : S.thick / 2;
        for (let s = 0; s < 2; s++) { const e = (k + s * n) * 3, z = s ? -1 : 1; A[e] = p[k].x + m.x * h * z; A[e + 1] = p[k].y + m.y * h * z; A[e + 2] = p[k].z + m.z * h * z; B[e] = m.x * z; B[e + 1] = m.y * z; B[e + 2] = m.z * z; } }
      S.g.attributes.position.needsUpdate = S.g.attributes.normal.needsUpdate = true;
    }
  }
  const radial = p => V(p.x, 0, p.z), ray = (f, x, y, z, dx, dz, off) => { let a = 0, b = .35; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; f(x + dx * m, y, z + dz * m) < off ? a = m : b = m; } return a; };
  const hipF = (x, y, z) => min(kurtaF(x, y, z), y < .99 ? dhotiF(x, y, z) : 1);
  
  const hW = curve([[.6, .234], [.8, .222], [.9, .196], [.94, .170], [.975, .145], [.99, .14]]), hD = curve([[.6, .152], [.8, .144], [.9, .134], [.94, .120], [.975, .106], [.99, .1]]);
  const skirt = (a, y, off = 0) => { const c = abs(cos(a)), s = abs(sin(a)), e = 2.5; let r = ((s / (hW(y) + off)) ** e + (c / (hD(y) + off)) ** e) ** (-1 / e); if (y > .8) r = max(r, ray((X, Y, Z) => min(dhotiF(X, Y, Z), kurtaF(X, Y, Z)), 0, y, 0, sin(a), cos(a), .007) * smooth(.8, .85, y) + off); return V(sin(a) * r, y, cos(a) * r); };
  const beltAt = (u, v) => { const a = u * 2 * PI, y = .992 - .06 * v + .007 * cos(a - 1), b = max(0, sin(PI * v)), dx = sin(a), dz = cos(a), p = skirt(a, y), r = max(ray(hipF, 0, y, 0, dx, dz, 0), v > .35 ? sqrt(p.x * p.x + p.z * p.z) * smooth(.3, .6, v) : 0) + lerp(-.003, .0045, smooth(0, .3, v)) + .0085 * b ** .6 + .0018 * sin(v * PI * 3) ** 2 * b + .0016 * sin(a * 13 + v * 5) * b; return V(dx * r, y, dz * r); };
  const belt = shell(72, 9, beltAt, .004, radial, true); skinned(belt, M.belt, 4.5, (x, y, z, a, b, c, i) => { const [u, v] = belt.uv[i], w = (v - .5) * .058; return [1, abs(sin(u * PI * 13 + v * 2.5)) * (v > .3 && v < .7 ? .4 : .55), abs(w) - .0225, abs(w + .003 * sin(u * 12)) - .0095]; });
  for (const s of 'LR') for (const front of [1, 0]) {
    const k = s === 'L' ? 1 : -1, hem = u => .615 + (front ? .02 : -.005) + .02 * sin(u * 9 + k + front * 2) * sin(u * 23 + k * 2) + (front ? .03 * (1 - u) : 0), fold = (u, v) => .5 + .5 * sin(u * 17 + (front ? 0 : 1.6) + k + .8 * sin(v * 3));
    const A = (u, v) => front ? lerp(.02 + .07 * v, 1.62 - .16 * v, u) : lerp(3.12 - .05 * v, 1.54 + .1 * v, u);
    const o = shell(20, 20, (u, v) => skirt(k * A(u, v), lerp(.975, hem(u), v), .013 * v * fold(u, v) + (front ? .004 * smooth(.6, 1, u) : 0)), .0035, radial);
    drape(o, 20, 20, .0035, M.panel, (x, y, z, a, b, c, i) => { const [u, v] = o.uv[i], dy = y - hem(u), du = u * .27; return [min(dy + .004, 1), 1 - fold(u, v) + (v < .2 ? -.6 + v * 3 : 0), min(dy - .012, front ? du : 1), du < dy - .012 && front ? y : du]; }, (x, y) => panelW(abs(x), y, front, s));
  }
  { const FA = .62, wv2 = (u, v) => sin(u * PI * 13 + .5 * sin(v * 3 + u * 4)), o = shell(84, 18, (u, v) => { const y = lerp(.955, .50 + .022 * abs(u - .5) + .008 * wv2(u, 1), v), a = lerp(-1, 1, u) * FA * lerp(.62, 1, v); return skirt(a, y, -.0135 - .0065 * smooth(0, .3, v) * (.5 + .5 * wv2(u, v)) + .006 * v); }, .003, radial);
    const A = new Float32Array(W.length); drape(o, 84, 18, .003, M.fan, (x, y, z, a, b, c, i) => { const [u, v] = o.uv[i]; return [y - .507, (.5 + .5 * wv2(u, v)) * smooth(0, .3, v), y - .519, u]; }, (x, y) => { const k = smooth(-.05, .05, x); panelW(max(abs(x), .0), y, 1, 'L'); A.set(W); panelW(abs(x), y, 1, 'R'); for (let i = 0; i < W.length; i++) W[i] = A[i] * k + W[i] * (1 - k); }); }
  // knot + two sash tails, riding outside the front-left panel
  const KX = .52, kp = skirt(KX, .962, .016), knotF = (x, y, z) => { const a = x - kp.x, b = y - kp.y, c = z - kp.z; return sm(ell(a, b, c, .024, .02, .015), min(ell(a + .021, b - .004, c, .017, .013, .011), ell(a - .021, b + .003, c, .017, .013, .011)), .006) - .0012 * sin(a * 300 + b * 120); };
  skinned(nets(knotF, [kp.x - .05, kp.y - .035, kp.z - .035], [kp.x + .05, kp.y + .035, kp.z + .035], .0052), M.belt, 4, (x, y, z, a, b, c) => [1, hollow(knotF, x, y, z, a, b, c, .005, .01) * 2.2, 1, 1], () => { W.fill(0); W[IX.hips] = 1; });
  [[-.045, .2, .05], [.05, .155, .042]].forEach(([dx, len, wd], q) => {
    const o = shell(6, 14, (u, v) => skirt(KX + dx * smooth(0, .5, v) * 3.2 + q * .05 + (u - .5) * wd * (.45 + .55 * smooth(0, .35, v)) / .16, .962 - len * v, .02 + .006 * q + .004 * sin(u * 9 + v * 4)), .003, radial);
    skinned(o, M.belt, 3.5, (x, y, z, a, b, c, i) => { const [u, v] = o.uv[i]; return [1, .5 + .35 * sin(u * 12 + v * 3), (abs(v - .9) - .018) * len, 1]; }, (x, y) => panelW(abs(x), y, 1, 'L')); });
  { const o = shell(8, 26, (u, v) => V(TA.x + (u - .5) * lerp(.05, .092, smooth(0, .5, v)), TA.y - TL * v, TA.z + .006 * sin(u * 11) * (1 - v * .4)), .0032, () => V(0, 0, -1)); // scarf tail
    skinned(o, M.scarf, 4, (x, y, z, a, b, c, i) => { const [u, v] = o.uv[i]; return [(1 - v) * TL + .002 + .008 * sin(u * 14), .22 * (.5 + .5 * sin(u * 11 + 1.6 + v * 2)), (abs(v - .86) - .02) * TL, 0]; }, (x, y) => { W.fill(0); const q = clamp((TA.y - y) / TL, 0, .9999) * TAIL - .5, i = Math.floor(q); if (i < 0) W[IX.tail0] = 1; else { const k = smooth(0, 1, q - i); W[IX['tail' + i]] = 1 - k; W[IX['tail' + min(TAIL - 1, i + 1)]] += k; } }); }

  // ---- number on the neck ----
  const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null; let tex = null, shown = null; const digits = {};
  if (cv) { cv.width = 256; cv.height = 256; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; }
  for (const s of 'RL') { const k = s === 'L' ? 1 : -1, P = [], N = [], U2 = [], I = [], nu = 14, nv = 12; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = k * .8 + (u - .5) * 1.22, y = 1.523 - .078 * v, dx = sin(a), dz = cos(a), r = ray(upperF, 0, y, -.012, dx, dz, .0016); P.push(dx * r, y, -.012 + dz * r); N.push(dx, 0, dz); U2.push(u, 1 - v); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1; I.push(a, c, b, b, c, c + 1); }
    const m = skinned({ P, N, I }, new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.45, 1.45, 1.45), transparent: true, depthWrite: false, toneMapped: false }), 0, () => [1, 0, 0, 0]); m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); m.castShadow = m.receiveShadow = false; m.renderOrder = 3; m.visible = false; digits[s] = m; }
  function setNumber(n, side = 'R') { // side: which side of the neck ('R' faces the camera when he faces screen right)
    const on = n !== null && n !== undefined && n !== ''; for (const s of 'LR') digits[s].visible = on && s === side; if (!cv || !on || shown === String(n)) return; shown = String(n); const g = cv.getContext('2d'); g.clearRect(0, 0, 256, 256);
    let px = 215; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${px}px Ink`; const w = g.measureText(shown).width; if (w > 215) { px *= 215 / w; g.font = `900 ${px}px Ink`; }
    g.lineJoin = 'round'; g.shadowColor = 'rgba(0,130,220,.8)'; g.shadowBlur = 22; g.lineWidth = 26; g.strokeStyle = '#0a3f86'; g.strokeText(shown, 128, 138); g.shadowBlur = 0; g.fillStyle = '#7df0ff'; g.fillText(shown, 128, 138); tex.needsUpdate = true;
  }

  // ---------- posing: frames from the rig bones ----------
  const Q = () => new THREE.Quaternion(), one = V(1, 1, 1), I0 = Q(), DN = V(0, -1, 0), T0 = V(); const last = { t: 0, v: V() };
  const split = (rel, axis) => { const d = rel.x * axis.x + rel.y * axis.y + rel.z * axis.z, tw = new THREE.Quaternion(axis.x * d, axis.y * d, axis.z * d, rel.w); if (tw.lengthSq() < 1e-8) tw.identity(); tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); return [rel.clone().multiply(tw.clone().invert()), tw]; };
  function solve(t, vel) {
    rig.root.updateWorldMatrix(true, true); const D = {}, P = {}; for (const n in rig.b) { D[n] = wq(rig.b[n]).multiply(BQ[n]); P[n] = wp(rig.b[n]); }
    const put = (n, p, q, sc = one) => bones[IX[n]].matrix.compose(p, q, sc), half = (a, b, k = .5) => a.clone().slerp(b, k);
    put('hips', P.hips, D.hips); put('spine', P.spine, D.spine); put('chest', P.chest, D.chest); put('neckH', P.neck, half(D.chest, D.neck)); put('neck', P.neck, D.neck); put('headH', P.head, half(D.neck, D.head)); put('head', P.head, D.head);
    const hi = D.hips.clone().invert(), lv = vel.clone().applyQuaternion(hi);
    for (const s of 'LR') {
      const k = s === 'L' ? 1 : -1, ax = V(k * S40, -C40, 0), c = D['clav' + s], up = P['upper' + s]; put('clav' + s, P['clav' + s], c);
      const [sw] = split(c.clone().invert().multiply(D['upper' + s]), ax); put('shA' + s, up, c.clone().multiply(half(I0, sw, .33))); put('shB' + s, up, c.clone().multiply(half(I0, sw, .67))); put('shC' + s, up, c.clone().multiply(sw)); put('upper' + s, up, D['upper' + s]);
      put('elH' + s, P['fore' + s], half(D['upper' + s], D['fore' + s])); put('fore' + s, P['fore' + s], D['fore' + s]); const [, tw] = split(D['fore' + s].clone().invert().multiply(D['hand' + s]), ax); put('foT' + s, P['fore' + s], D['fore' + s].clone().multiply(half(I0, tw))); put('wr' + s, P['hand' + s], half(D['fore' + s].clone().multiply(tw), D['hand' + s], .3)); put('hand' + s, P['hand' + s], D['hand' + s]);
      const th = P['thigh' + s], [hs] = split(hi.clone().multiply(D['thigh' + s]), DN); put('hipH' + s, th, D.hips.clone().multiply(half(I0, hs))); put('hipS' + s, th, D.hips.clone().multiply(hs)); put('thigh' + s, th, D['thigh' + s]); put('knH' + s, P['shin' + s], half(D['thigh' + s], D['shin' + s])); put('shin' + s, P['shin' + s], D['shin' + s]); put('foot' + s, P['foot' + s], D['foot' + s]);
      const ball = V(0, -.062, .118).applyQuaternion(D['foot' + s]).add(P['foot' + s]), fz = V(0, 0, 1).applyQuaternion(D['foot' + s]); put('toe' + s, ball, D['foot' + s].clone().multiply(Q().setFromAxisAngle(V(1, 0, 0), -clamp(-Math.asin(clamp(fz.y, -1, 1)) * smooth(.12, .05, ball.y), 0, .8)))); // toes stay flat when the heel lifts
      // skirt: follows the thigh wherever the thigh pushes it, otherwise hangs. It can only ever leave the leg, never enter it.
      const d = DN.clone().applyQuaternion(hs), sd = DN.clone().applyQuaternion(hi.clone().multiply(D['shin' + s])), open = smooth(.35, .95, d.dot(sd) * .5 + .5), wob = .5 + .5 * sin(t * 5.2 + k * 1.3);
      const f = V(d.x, d.y, max(d.z, -.06)).normalize(), b = d.clone().lerp(V(d.x, d.y, min(d.z, .1)).normalize(), open).normalize(); if (d.y > -.2) b.copy(d);
      for (const [p, dir, sg] of [['pf', f, 1], ['pb', b, -1]]) { const q = Q().setFromUnitVectors(DN, dir), w = D.hips.clone().multiply(q), fl = smooth(.25, .95, dir.z * sg), sc = V(1 - .06 * fl, 1, 1 - .2 * fl); put(p + 'H' + s, th, D.hips.clone().multiply(half(I0, q)), V(1, 1, 1 - .1 * fl)); put(p + s, th, w, sc); // a raised thigh pulls its cloth snug
        const push = (1 - .88 * fl) * (clamp(-lv.z * sg * .13 - lv.y * .1 + abs(lv.x) * .04, 0, .85) + .05 + wob * (.03 + min(.1, vel.length() * .02))), side = clamp(-lv.x * k * .1, 0, .5); const a = PV[p + 'T' + s].clone().sub(PV[p + s]).multiply(sc).applyQuaternion(w).add(th); put(p + 'T' + s, a, w.clone().multiply(Q().setFromEuler(new THREE.Euler(-sg * push, 0, k * side))), sc);
        if (sg > 0) for (const [n, m] of [['pfI', p + s], ['pfJ', p + 'T' + s]]) { const g = bones[IX[m]].matrix, e = PV[n + s].clone().sub(PV[m]).applyMatrix4(g); put(n + s, e, Q().setFromRotationMatrix(new THREE.Matrix4().extractRotation(g)).multiply(Q().setFromAxisAngle(V(0, 1, 0), -k * .95 * smooth(.35, .95, dir.z))), sc); } } // inner edge drops beside a raised thigh
    }
    hang(D, P); tailChain(t, vel, D, P); const two = (rig.pose?.twoHand || 0) > .5; handGrip.visible = two; handRest.visible = !two; group.updateMatrixWorld(true);
  }
  function tailChain(t, vel, D, P) { // ribbon behind the shoulders: gravity + drag, always on the outside of the back, pushed off arms, head and blade
    const cq = D.chest, ci = cq.clone().invert(), p = TA.clone().sub(BP.chest).applyQuaternion(cq).add(P.chest), L = TL / TAIL, caps = rig.capsules().filter(c => !/thigh|shin|foot|neck/.test(c.n)); caps.push(rig.blade()); const right = V(1, 0, 0).applyQuaternion(cq);
    for (let i = 0; i < TAIL; i++) {
      const k = i / TAIL, d = V(0, -1, 0).addScaledVector(vel, -.42).applyQuaternion(ci); d.z -= .75; d.x += .34 * sin(t * 4.1 - i * .75) * (.25 + k); d.y += .62 * sin(t * 6.3 - i * 1.15 + 1) * (.35 + k); d.normalize(); if (i === 0) d.lerp(V(0, -.35, -1).normalize(), .6); if (d.z > -.42) { d.z = 0; d.normalize().multiplyScalar(.9075); d.z = -.42; } d.normalize().applyQuaternion(cq);
      const e = p.clone().addScaledVector(d, L); for (const c of caps) { const u = c.b.clone().sub(c.a), h = clamp(e.clone().sub(c.a).dot(u) / u.lengthSq()), q = c.a.clone().addScaledVector(u, h), r = c.n === 'chest' ? .165 : c.r + (c.n === 'blade' ? .06 : .03), o = e.clone().sub(q), l = o.length(); if (l < r && l > 1e-5 && i > 0) e.addScaledVector(o, (r - l) / l); }
      d.copy(e).sub(p).normalize(); const y = d.clone().negate(), z = V().crossVectors(right, y).normalize(), x = V().crossVectors(y, z); bones[IX['tail' + i]].matrix.compose(p, Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), one); p.addScaledVector(d, L);
    }
  }
  const set = rig.setPose; rig.setPose = p => { set(p); solve(last.t, last.v); };
  const headMount = new THREE.Group(); headMount.name = 'headMount'; rig.b.head.add(headMount); solve(0, T0);
  return { group, update(t = 0, vel = T0) { solve(t, vel); }, setNumber, headMount, skeleton: skel };
}
