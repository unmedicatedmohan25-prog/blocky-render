// Minecraft-style ("voxel") look for blocky-shorts. Original procedural art only: no Mojang textures, skins or fonts.
//  - pixel block textures + an instanced block builder (1 block = B world units)
//  - voxel characters with the engine's joint layout (root/body/hips/upper/neck/arms/legs) so every pose/action works
//  - pixel-face expressions mapped from faces.js EXPRESSIONS
//  - a built-in 5x7 pixel font, pixel captions (dark box, drop shadow) and inventory-slot item icons
import * as THREE from 'three';
import { faceParts } from './faces.js';
import { rng, hash, clamp, lerp, E } from './util.js';

export const B = 3;                 // world units per block. Characters are 5.33 tall = 1.8 blocks, like the game.
export const LOOK = { voxel: false };
export function setLook(look) { LOOK.voxel = look === 'voxel' || look === 'minecraft'; }

// ---------------------------------------------------------------- colour + pixel helpers
function rgbOf(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function shade(hex, k) { const [r, g, b] = rgbOf(hex); const f = v => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(r)},${f(g)},${f(b)})`; }
const P = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function noise(g, base, amt, seed, w = 16, h = 16, x0 = 0, y0 = 0) { const r = rng(seed); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P(g, x0 + x, y0 + y, shade(base, (r() - .5) * amt)); }
function pixCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g, w, h); return c; }
export function pixTex(w, h, draw, { repeat = null } = {}) {
  const t = new THREE.CanvasTexture(pixCanvas(w, h, draw));
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// ---------------------------------------------------------------- block textures (16x16, original)
function voronoi(g, base, seeds, seed, outline) {
  const r = rng(seed); const pts = []; for (let i = 0; i < seeds; i++) pts.push([r() * 16, r() * 16, (r() - .5) * .34]);
  const cell = (x, y) => { let b = 0, bd = 1e9; pts.forEach((p, i) => { for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) { const d = (x - p[0] - ox) ** 2 + (y - p[1] - oy) ** 2; if (d < bd) { bd = d; b = i; } } }); return b; };
  const C = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) C[y * 16 + x] = cell(x + .5, y + .5);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = C[y * 16 + x]; const edge = C[y * 16 + (x + 1) % 16] !== c || C[((y + 1) % 16) * 16 + x] !== c; P(g, x, y, edge ? outline : shade(base, pts[c][2] + (r() - .5) * .12)); }
}
const BT = {
  grass_top: g => noise(g, '#5fa043', .32, 11),
  dirt: g => { noise(g, '#866043', .3, 12); const r = rng(5); for (let i = 0; i < 14; i++) P(g, r() * 16 | 0, r() * 16 | 0, '#5e4030'); },
  grass_side: g => { BT.dirt(g); const r = rng(13); for (let x = 0; x < 16; x++) { const d = 3 + (r() * 3 | 0); for (let y = 0; y < d; y++) P(g, x, y, shade('#5fa043', (r() - .5) * .3)); } },
  path: g => { noise(g, '#9a7b4a', .28, 14); },
  stone: g => { noise(g, '#7f7f7f', .22, 15); const r = rng(6); for (let i = 0; i < 10; i++) P(g, r() * 16 | 0, r() * 16 | 0, '#6a6a6a', 2, 1); },
  cobble: g => voronoi(g, '#7c7c7c', 9, 16, '#4b4b4b'),
  mossy: g => { voronoi(g, '#7c7c7c', 9, 16, '#4b4b4b'); const r = rng(9); for (let i = 0; i < 40; i++) P(g, r() * 16 | 0, r() * 16 | 0, shade('#5a8a3a', (r() - .5) * .3)); },
  stone_bricks: g => { noise(g, '#7a7a7a', .16, 17); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const row = y >> 3, ly = y & 7; if (ly === 7 || (x === (row ? 0 : 8) && true) || (x === 15 && row)) P(g, x, y, '#555555'); else if (ly === 0) P(g, x, y, '#8e8e8e'); } },
  polished: g => { noise(g, '#9a9a9a', .1, 18); for (let i = 0; i < 16; i++) { P(g, i, 0, '#b0b0b0'); P(g, 0, i, '#b0b0b0'); P(g, i, 15, '#6e6e6e'); P(g, 15, i, '#6e6e6e'); } },
  planks: g => { noise(g, '#a2804d', .14, 19); const r = rng(20); for (let b = 0; b < 4; b++) { const y = b * 4; for (let x = 0; x < 16; x++) P(g, x, y + 3, '#6e5332'); const s = (r() * 16 | 0); P(g, s, y, '#6e5332', 1, 3); for (let i = 0; i < 4; i++) P(g, r() * 16 | 0, y + (r() * 3 | 0), '#8c6c3e', 2, 1); } },
  dark_planks: g => { noise(g, '#5a3d22', .14, 21); for (let b = 0; b < 4; b++) for (let x = 0; x < 16; x++) P(g, x, b * 4 + 3, '#3a2614'); },
  log_side: g => { for (let x = 0; x < 16; x++) { const c = x % 3 === 0 ? '#4f3a22' : x % 3 === 1 ? '#6b5030' : '#5d462a'; for (let y = 0; y < 16; y++) P(g, x, y, shade(c, ((x * 7 + y * 3) % 5 - 2) * .03)); } },
  log_top: g => { noise(g, '#b4925a', .1, 22); for (let i = 0; i < 16; i++) { P(g, i, 0, '#5d462a'); P(g, 0, i, '#5d462a'); P(g, i, 15, '#5d462a'); P(g, 15, i, '#5d462a'); } g.strokeStyle = '#97764a'; g.lineWidth = 1; for (const r of [2.5, 5]) g.strokeRect(8 - r, 8 - r, r * 2, r * 2); },
  leaves: g => { const r = rng(23); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { if (r() < .16) continue; P(g, x, y, shade('#3f7f2c', (r() - .5) * .45)); } },
  glass: g => { g.clearRect(0, 0, 16, 16); P(g, 0, 0, 'rgba(210,235,245,.9)', 16, 1); P(g, 0, 15, 'rgba(210,235,245,.9)', 16, 1); P(g, 0, 0, 'rgba(210,235,245,.9)', 1, 16); P(g, 15, 0, 'rgba(210,235,245,.9)', 1, 16); P(g, 0, 1, 'rgba(190,225,240,.18)', 16, 14); for (let i = 0; i < 4; i++) { P(g, 3 + i, 6 - i, 'rgba(255,255,255,.8)'); P(g, 8 + i, 12 - i, 'rgba(255,255,255,.6)'); } },
  gravel: g => { noise(g, '#857e78', .25, 24); const r = rng(7); for (let i = 0; i < 30; i++) P(g, r() * 16 | 0, r() * 16 | 0, r() < .5 ? '#5f5853' : '#a59e98'); },
  sand: g => noise(g, '#d9cc95', .12, 25),
  obsidian: g => { noise(g, '#15101f', .5, 26); const r = rng(8); for (let i = 0; i < 12; i++) P(g, r() * 16 | 0, r() * 16 | 0, '#3d2a5c', 2, 1); },
  iron_block: g => { noise(g, '#d5d5d5', .08, 27); for (let i = 0; i < 16; i++) { P(g, i, 0, '#f0f0f0'); P(g, i, 15, '#9a9a9a'); P(g, 0, i, '#ececec'); P(g, 15, i, '#a0a0a0'); } P(g, 2, 2, '#bdbdbd', 12, 1); P(g, 2, 13, '#bdbdbd', 12, 1); },
  bars: g => { g.clearRect(0, 0, 16, 16); for (const x of [1, 6, 11]) { P(g, x, 0, '#3f3f3f', 2, 16); P(g, x, 0, '#8a8a8a', 1, 16); } P(g, 0, 1, '#3f3f3f', 16, 1); P(g, 0, 14, '#3f3f3f', 16, 1); },
  quartz: g => { noise(g, '#ebe6dc', .05, 28); for (let i = 0; i < 16; i++) { P(g, i, 15, '#cfc8ba'); P(g, 15, i, '#cfc8ba'); } },
  lamp_off: g => { noise(g, '#5a3320', .2, 29); P(g, 3, 3, '#8a5a30', 10, 10); P(g, 5, 5, '#a8743c', 6, 6); },
  lamp_on: g => { noise(g, '#c88a3a', .15, 30); P(g, 3, 3, '#ffd88a', 10, 10); P(g, 5, 5, '#fff2c8', 6, 6); },
  redlamp: g => { noise(g, '#6a1010', .2, 31); P(g, 3, 3, '#ff3a2a', 10, 10); P(g, 5, 5, '#ffb0a0', 6, 6); },
  bookshelf: g => { BT.planks(g); const r = rng(32); for (const y of [1, 9]) for (let x = 1; x < 15;) { const w = 1 + (r() * 2 | 0); P(g, x, y, ['#8a2a2a', '#2a4a8a', '#2a7a3a', '#c8a040', '#6a3a8a'][r() * 5 | 0], w, 6); x += w; } },
  crafting_top: g => { BT.planks(g); P(g, 2, 2, '#5a3d22', 12, 12); P(g, 3, 3, '#8c6a40', 10, 10); P(g, 3, 7, '#5a3d22', 10, 1); P(g, 7, 3, '#5a3d22', 1, 10); },
  crafting_side: g => { BT.planks(g); P(g, 2, 4, '#3a3a3a', 4, 1); P(g, 3, 5, '#7a5a3a', 2, 6); P(g, 10, 4, '#6a6a6a', 3, 3); P(g, 11, 7, '#7a5a3a', 1, 5); },
  furnace: g => { BT.stone(g); P(g, 4, 8, '#2a2a2a', 8, 5); P(g, 5, 10, '#ff8a2a', 6, 2); P(g, 3, 3, '#5a5a5a', 10, 1); },
  chest: g => { noise(g, '#a06a2a', .12, 33); P(g, 0, 5, '#4a2a10', 16, 1); P(g, 7, 4, '#c8c8c8', 2, 4); for (let i = 0; i < 16; i++) { P(g, i, 0, '#5a3a14'); P(g, i, 15, '#5a3a14'); P(g, 0, i, '#5a3a14'); P(g, 15, i, '#5a3a14'); } },
  door_low: g => { BT.dark_planks(g); P(g, 2, 2, '#3a2614', 12, 12); P(g, 3, 3, '#6a4a2a', 10, 10); P(g, 11, 6, '#9a9a9a', 2, 2); },
  door_high: g => { BT.dark_planks(g); P(g, 3, 3, '#9fc4d8', 4, 4); P(g, 9, 3, '#9fc4d8', 4, 4); P(g, 3, 9, '#9fc4d8', 4, 4); P(g, 9, 9, '#9fc4d8', 4, 4); },
  iron_door: g => { noise(g, '#c8c8c8', .08, 34); P(g, 3, 3, '#9a9a9a', 10, 4); P(g, 3, 9, '#9a9a9a', 10, 4); P(g, 11, 7, '#5a5a5a', 2, 2); },
  water: g => noise(g, '#3a68c8', .15, 35),
  ore_diamond: g => { BT.stone(g); const r = rng(36); for (let i = 0; i < 6; i++) { const x = r() * 13 | 0, y = r() * 13 | 0; P(g, x, y, '#5ff0e8', 2, 2); P(g, x, y, '#c8fffa'); } },
  ore_gold: g => { BT.stone(g); const r = rng(37); for (let i = 0; i < 6; i++) { const x = r() * 13 | 0, y = r() * 13 | 0; P(g, x, y, '#f5d442', 2, 2); P(g, x, y, '#fff2a0'); } },
  hay: g => { noise(g, '#c8a634', .2, 38); for (const y of [3, 11]) P(g, 0, y, '#8a2a14', 16, 2); },
  wool: (g, c) => noise(g, c || '#e8e8e8', .12, 39),
  concrete: (g, c) => noise(g, c || '#9a9a9a', .05, 40),
};
const TEXCACHE = {};
export function btex(name, repeat) {
  const key = name + (repeat ? repeat.join('x') : '');
  if (TEXCACHE[key]) return TEXCACHE[key];
  const [base, arg] = name.split(':'); const f = BT[base] || BT.stone;
  return (TEXCACHE[key] = pixTex(16, 16, g => f(g, arg), { repeat }));
}
// face layout per block type: [px, nx, py, ny, pz, nz]
const FACES = {
  grass: ['grass_side', 'grass_side', 'grass_top', 'dirt', 'grass_side', 'grass_side'],
  log: ['log_side', 'log_side', 'log_top', 'log_top', 'log_side', 'log_side'],
  crafting: ['crafting_side', 'crafting_side', 'crafting_top', 'planks', 'crafting_side', 'crafting_side'],
  furnace: ['stone', 'stone', 'stone', 'stone', 'furnace', 'stone'],
  bookshelf: ['bookshelf', 'bookshelf', 'planks', 'planks', 'bookshelf', 'bookshelf'],
  hay: ['hay', 'hay', 'hay', 'hay', 'hay', 'hay'],
};
const MATCACHE = {};
export function blockMat(type) {
  if (MATCACHE[type]) return MATCACHE[type];
  const base = type.split(':')[0];
  const mk = (n) => {
    const o = { map: btex(n), roughness: .92, metalness: 0 };
    if (n === 'leaves' || n === 'bars') Object.assign(o, { alphaTest: .5, side: THREE.DoubleSide });
    if (n === 'glass') Object.assign(o, { transparent: true, depthWrite: false, roughness: .1 });
    if (n === 'lamp_on' || n === 'redlamp') Object.assign(o, { emissive: '#ffffff', emissiveMap: btex(n), emissiveIntensity: 1.3 });
    if (n === 'water') Object.assign(o, { transparent: true, opacity: .85, roughness: .2 });
    return new THREE.MeshStandardMaterial(o);
  };
  return (MATCACHE[type] = FACES[base] ? FACES[base].map(mk) : mk(type));
}
const BOX = new THREE.BoxGeometry(B, B, B);

// Collects blocks by type and builds one InstancedMesh per type. Coordinates are block indices; block (x,y,z)
// fills [x*B,(x+1)*B] etc., so y=0 sits on the ground plane and y=-1 is the ground layer.
export class Blocks {
  constructor() { this.m = new Map(); }
  add(type, x, y, z) { let a = this.m.get(type); if (!a) this.m.set(type, a = []); a.push(x, y, z); return this; }
  fill(type, x0, y0, z0, x1, y1, z1) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.add(type, x, y, z); return this; }
  walls(type, x0, y0, z0, x1, y1, z1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0 || z === z1) this.add(type, x, y, z); return this; }
  remove(x, y, z) { for (const a of this.m.values()) for (let i = a.length - 3; i >= 0; i -= 3) if (a[i] === x && a[i + 1] === y && a[i + 2] === z) a.splice(i, 3); return this; }
  build(parent, { shadows = true } = {}) {
    const mtx = new THREE.Matrix4(); const out = [];
    for (const [type, a] of this.m) {
      const n = a.length / 3; if (!n) continue;
      const im = new THREE.InstancedMesh(BOX, blockMat(type), n);
      for (let i = 0; i < n; i++) { mtx.makeTranslation((a[i * 3] + .5) * B, (a[i * 3 + 1] + .5) * B, (a[i * 3 + 2] + .5) * B); im.setMatrixAt(i, mtx); }
      im.castShadow = shadows && type !== 'glass'; im.receiveShadow = true; im.userData.blockType = type; parent.add(im); out.push(im);
    }
    return out;
  }
}
export function groundPlane(parent, type, size, y = 0, x = 0, z = 0, w = size, d = size) {
  const t = btex(type.split(':')[0] === 'grass' ? 'grass_top' : type, [w / B, d / B]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: .95 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m;
}

// cross-plane plants (poppy, dandelion, grass tuft, fern)
const PLANT = {
  grass: g => { const r = rng(41); for (let x = 1; x < 15; x += 2) { const h = 6 + (r() * 8 | 0); P(g, x, 16 - h, shade('#5fa043', (r() - .5) * .4), 1, h); } },
  poppy: g => { P(g, 7, 7, '#3f7f2c', 2, 9); P(g, 5, 10, '#3f7f2c', 2, 2); P(g, 5, 3, '#c81e1e', 6, 4); P(g, 6, 2, '#e83a2a', 4, 6); P(g, 7, 4, '#1a1a1a', 2, 2); },
  dandelion: g => { P(g, 7, 8, '#3f7f2c', 2, 8); P(g, 9, 11, '#3f7f2c', 2, 2); P(g, 6, 4, '#f5d020', 4, 4); P(g, 7, 5, '#fff070', 2, 2); },
  cornflower: g => { P(g, 7, 8, '#3f7f2c', 2, 8); P(g, 6, 4, '#3a5ae8', 4, 4); P(g, 7, 3, '#6a8aff', 2, 6); },
};
const PMAT = {};
export function plant(parent, kind, x, z, s = 1) {
  const mat = PMAT[kind] || (PMAT[kind] = new THREE.MeshStandardMaterial({ map: pixTex(16, 16, PLANT[kind] || PLANT.grass), alphaTest: .5, side: THREE.DoubleSide, roughness: 1 }));
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(B * .8, B * .8), mat); m.position.y = B * .4; m.rotation.y = a; m.castShadow = true; g.add(m); }
  return g;
}
// torch: stick + glowing head (+ optional light). Returns { group, light, mat }
export function torch(parent, x, y, z, { light = true, wall = null, color = '#ffb347', range = 22 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const stick = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.3, .3), new THREE.MeshStandardMaterial({ color: '#6b4a2a', roughness: 1 })); stick.position.y = .65; g.add(stick);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb347', emissiveIntensity: 2.4 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(.34, .34, .34), mat); head.position.y = 1.4; g.add(head);
  if (wall) g.rotation[wall[0]] = wall[1];
  let L = null; if (light) { L = new THREE.PointLight(color, 0, range, 1.5); L.position.y = 1.6; g.add(L); }
  return { group: g, light: L, mat };
}

// ---------------------------------------------------------------- 5x7 pixel font (original)
const GL = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 11110 10001 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11100 10010 10001 10001 10001 10010 11100', E: '11111 10000 11110 10000 10000 10000 11111', F: '11111 10000 11110 10000 10000 10000 10000',
  G: '01111 10000 10111 10001 10001 10001 01110', H: '10001 10001 11111 10001 10001 10001 10001', I: '111 010 010 010 010 010 111',
  J: '00001 00001 00001 00001 10001 10001 01110', K: '10001 10010 11100 10010 10001 10001 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10001 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 11110 10000 10000 10000 10000', Q: '01110 10001 10001 10001 10001 10010 01101', R: '11110 10001 11110 10001 10001 10001 10001',
  S: '01111 10000 01110 00001 00001 10001 01110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10001 10101 11011 10001', X: '10001 01010 00100 01010 10001 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10011 10101 11001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 11111', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '01110 10001 00001 00110 00001 10001 01110', 4: '00011 00101 01001 10001 11111 00001 00001', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 10001 00010 00100 00100 00100 00100', 8: '01110 10001 01110 10001 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100',
  '.': '0 0 0 0 0 0 1', ',': '00 00 00 00 00 01 10', '!': '1 1 1 1 1 0 1', '?': '01110 10001 00001 00010 00100 00000 00100', ':': '0 1 0 0 0 1 0',
  "'": '1 1 0 0 0 0 0', '"': '101 101 000 000 000 000 000', '-': '0000 0000 0000 1111 0000 0000 0000', '+': '00000 00100 00100 11111 00100 00100 00000',
  '/': '00001 00010 00010 00100 01000 01000 10000', '(': '001 010 100 100 100 010 001', ')': '100 010 001 001 001 010 100', '%': '10001 00010 00010 00100 01000 01000 10001',
  '#': '01010 11111 01010 01010 11111 01010 00000', '=': '00000 00000 11111 00000 11111 00000 00000', '&': '01100 10010 01100 10101 10010 10010 01101',
  ' ': '000 000 000 000 000 000 000', '…': '00000 00000 00000 00000 00000 00000 10101',
};
const GLYPH = {}; for (const [k, v] of Object.entries(GL)) GLYPH[k] = v.split(' ');
export function pixWidth(text, px) { let w = 0; for (const ch of text) w += ((GLYPH[ch] || GLYPH['?'])[0].length + 1) * px; return Math.max(0, w - px); }
// draws text with its top-left at (x, y); px = size of one font pixel
export function pixText(ctx, text, x, y, px, color, shadow) {
  const run = (ox, oy, col) => { ctx.fillStyle = col; let cx = x + ox; for (const ch of text) { const gl = GLYPH[ch] || GLYPH['?']; for (let r = 0; r < 7; r++) for (let c = 0; c < gl[r].length; c++) if (gl[r][c] === '1') ctx.fillRect(Math.round(cx + c * px), Math.round(y + oy + r * px), Math.ceil(px), Math.ceil(px)); cx += (gl[0].length + 1) * px; } };
  if (shadow) run(px, px, shadow); run(0, 0, color);
}
export const fontReady = true;
const clean = s => s.toUpperCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\.\.\./g, '…');

// caption: white pixel text, darker drop shadow, translucent dark box. *highlight* -> yellow
export function drawPixelCaption(ctx, W, H, segs, age, st = {}) {
  const px = st.px || 7; const y = H * (st.y ?? .7); const cx = W * (st.x ?? .47); const maxW = W * (st.maxW ?? .74);
  const words = []; for (const s of segs) for (const w of clean(s.t).split(/\s+/).filter(Boolean)) words.push({ w, hl: s.hl });
  const sp = 4 * px; const ww = words.map(o => pixWidth(o.w, px));
  const lines = [[]]; let lw = 0; words.forEach((o, i) => { const add = (lines[lines.length - 1].length ? sp : 0) + ww[i]; if (lw + add > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(i); lw += (lines[lines.length - 1].length > 1 ? sp : 0) + ww[i]; });
  const s = age < .08 ? lerp(.9, 1, E.out(clamp(age / .08))) : 1;
  ctx.save(); ctx.translate(cx, y); ctx.scale(s, s);
  const lh = 9 * px + px * 2; const total = lines.length * lh - px * 2;
  lines.forEach((ln, li) => {
    const w = ln.reduce((a, i, k) => a + ww[i] + (k ? sp : 0), 0); const x0 = -w / 2, y0 = -total / 2 + li * lh;
    ctx.fillStyle = st.box || 'rgba(0,0,0,.42)'; ctx.fillRect(Math.round(x0 - px * 2), Math.round(y0 - px * 1.5), Math.round(w + px * 5), Math.round(9 * px + px * 1));
    let x = x0; for (const i of ln) { const o = words[i]; pixText(ctx, o.w, x, y0, px, o.hl ? (st.highlight || '#ffffff') : (st.color || '#ffffff'), o.hl && st.highlight ? '#3f3f15' : '#3f3f3f'); x += ww[i] + sp; }
  });
  ctx.restore();
}
// pixel text on a canvas texture (banners, slips, clocks) — lines centred
export function pixPanel(g, w, h, lines, { color = '#fff', bg = null, shadow = null, px = null } = {}) {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  const n = lines.length; const p = px || Math.max(1, Math.floor(Math.min(w * .9 / Math.max(...lines.map(l => pixWidth(clean(l), 1))), h * .85 / (n * 9))));
  lines.forEach((l, i) => { const t = clean(l); const tw = pixWidth(t, p); pixText(g, t, Math.round((w - tw) / 2), Math.round(h / 2 - n * 9 * p / 2 + i * 9 * p + p), p, color, shadow); });
}

// ---------------------------------------------------------------- item icons (overlay), "mc_<item>" and "mc_lvl:<n>"
const ITEMS = {
  diamond: ['....aaaa....', '...abbbba...', '..abccbbba..', '.abccbbbbba.', 'abbbbbbbbbba', '.abbbbbbbba.', '..abbbbbba..', '...abbbba...', '....abba....', '.....aa.....'], diamondP: { a: '#0e5e5a', b: '#3fe0d0', c: '#d8fffa' },
  gold: ['............', '...aaaaaa...', '..abbbbbba..', '.abccbbbbba.', 'abbbbbbbbbba', 'aaaaaaaaaaaa'], goldP: { a: '#7a5a0a', b: '#f5d442', c: '#fff6b0' },
  apple: ['.....a......', '......ab....', '..cccacccc..', '.cddccccccc.', 'cddcccccccce', 'cdccccccccce', 'cccccccccce.', '.cccccccce..', '..ccccccee..', '...cc..cc...'], appleP: { a: '#5a3a1a', b: '#3fa02a', c: '#d8261e', d: '#ff9a8a', e: '#8a1010' },
  sword: ['..........aa', '.........abb', '........abb.', '.......abb..', '......abb...', '.....abb....', '.c..abb.....', '.cc.bb......', '..ccc.......', '.dccc.......', 'dd..cc......', 'd...........'], swordP: { a: '#2a6a66', b: '#4fe0d6', c: '#3a2a14', d: '#6b4a2a' },
  paper: ['aaaaaaaaaa..', 'abbbbbbbba..', 'abccccccba..', 'abbbbbbbba..', 'abccccbbba..', 'abbbbbbbba..', 'abcccccba...', 'abbbbbbbba..', 'aaaaaaaaaa..'], paperP: { a: '#8a8a7a', b: '#f4f1e4', c: '#5a5a5a' },
  key: ['...aaa......', '..a...a.....', '..a...a.....', '...aaa......', '....a.......', '....a.......', '....aa......', '....a.......', '....aa......'], keyP: { a: '#e8c040' },
  clock: ['...aaaaa....', '..abbbbba...', '.abbbcbbba..', '.abbbcbbba..', '.abbbcccba..', '.abbbbbbba..', '..abbbbba...', '...aaaaa....'], clockP: { a: '#8a6a1a', b: '#f5d442', c: '#3a2a10' },
  heart: ['.aa...aa.', 'abba.abba', 'abbbabbba', 'abbbbbbba', '.abbbbba.', '..abbba..', '...aba...', '....a....'], heartP: { a: '#3a0a0a', b: '#e8261e' },
  skull: ['.aaaaaaaa.', 'abbbbbbbba', 'abccbbccba', 'abccbbccba', 'abbbbbbbba', '.abbccbba.', '..abbbba..', '..ababab..'], skullP: { a: '#2a2a2a', b: '#e8e4d8', c: '#1a1a1a' },
  emerald: ['....aa....', '...abba...', '..abccba..', '..abbbba..', '..abbbba..', '...abba...', '....aa....'], emeraldP: { a: '#0a4a1a', b: '#2ad05a', c: '#b0ffc0' },
  leaf: ['......aa', '....aabb', '..aabbba', '.abbbba.', '.abbba..', 'abba....', 'aa......'], leafP: { a: '#1f4a14', b: '#4fb03a' },
  bed: ['............', 'aa..........', 'abccccccccc.', 'abddddddddd.', 'aeeeeeeeeee.', 'a.........e.'], bedP: { a: '#6b4a2a', b: '#f2f2f2', c: '#d8261e', d: '#a81010', e: '#8a6a3a' },
};
function drawSprite(ctx, rows, pal, x, y, px) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i * px), Math.round(y + j * px), Math.ceil(px), Math.ceil(px)); } } }); }
export function drawMcIcon(ctx, name, x, y, size) {
  const n = name.slice(3);
  if (n.startsWith('lvl:')) { const t = n.slice(4); const px = size / 9; const w = pixWidth(t, px); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pixText(ctx, t, x - w / 2 + dx * px, y - 3.5 * px + dy * px, px, '#1a2a05'); pixText(ctx, t, x - w / 2, y - 3.5 * px, px, '#80ff20'); return; }
  const rows = ITEMS[n] || ITEMS.diamond, pal = ITEMS[n + 'P'] || ITEMS.diamondP;
  const s = size; ctx.save(); ctx.translate(x - s / 2, y - s / 2);
  ctx.fillStyle = '#8b8b8b'; ctx.fillRect(0, 0, s, s); const b = Math.max(2, s / 18);
  ctx.fillStyle = '#373737'; ctx.fillRect(0, 0, s, b); ctx.fillRect(0, 0, b, s); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, s - b, s, b); ctx.fillRect(s - b, 0, b, s);
  const px = s * .72 / Math.max(rows.length, rows[0].length); const w = rows[0].length * px, h = rows.length * px;
  drawSprite(ctx, rows, pal, (s - w) / 2, (s - h) / 2, px);
  ctx.restore();
}

// ---------------------------------------------------------------- voxel characters
export const VPRESETS = {
  boy: { skin: '#e0a878', hair: 'short', hairColor: '#4a2c17', shirt: '#d8261e', shirtStyle: 'tee', accent: '#f2f2f2', pants: '#2f4a8a', shoes: '#3a3a3a' },
  girl: { skin: '#e0a878', hair: 'long', hairColor: '#2a1a0e', shirt: '#e85a9a', shirtStyle: 'tee', pants: '#6a8ad8', shoes: '#f2f2f2', bindi: false },
  mummy: { skin: '#c98d5e', hair: 'bun', hairColor: '#1b120c', shirt: '#2fae5a', shirtStyle: 'kurta', accent: '#c8f0a8', pants: '#2fae5a', shoes: '#6b3a1e', bindi: '#c40018' },
  papa: { skin: '#b97a4a', hair: 'short', hairColor: '#1b120c', shirt: '#5a8ac8', shirtStyle: 'shirt', pants: '#3a3d44', shoes: '#2a2a2a', mooch: '#1b120c' },
  dadi: { skin: '#c99266', hair: 'bun', hairColor: '#d8d8d8', shirt: '#f2efe4', shirtStyle: 'saree', accent: '#d9a62a', pants: '#f2efe4', shoes: '#6b3a1e', glasses: true, bindi: '#c40018' },
  nana: { skin: '#c99266', hair: 'bald', hairColor: '#d8d8d8', shirt: '#f2efe4', shirtStyle: 'kurta', accent: '#d8d8d8', pants: '#f2efe4', shoes: '#6b3a1e', beard: '#e8e8e8', glasses: true },
  sardar: { skin: '#c98d5e', hair: 'short', hairColor: '#1b120c', hat: 'pagdi', hatColor: '#f2a51a', shirt: '#f2f2f2', shirtStyle: 'kurta', pants: '#f2f2f2', shoes: '#6b3a1e', beard: '#1b120c' },
  guard: { skin: '#b97a4a', hair: 'short', hairColor: '#1b120c', hat: 'guardcap', hatColor: '#23314f', shirt: '#2f4470', shirtStyle: 'uniform', accent: '#e8c040', pants: '#23314f', shoes: '#111111', mooch: '#1b120c' },
  prisoner: { skin: '#c98d5e', hair: 'short', hairColor: '#1b120c', shirt: '#f07a1a', shirtStyle: 'jumpsuit', accent: '#1a1a1a', pants: '#f07a1a', shoes: '#3a3a3a' },
  zombie: { mob: 'zombie', skin: '#5f8f4a', hair: 'short', hairColor: '#2f4a24', shirt: '#2fa0a8', shirtStyle: 'tee', pants: '#3a3a8a', shoes: '#3a3a3a' },
  skeleton: { mob: 'skeleton', skin: '#d0d0c8', hair: 'bald', shirt: '#d0d0c8', shirtStyle: 'ribs', pants: '#d0d0c8', shoes: '#b0b0a8', thin: true },
};
const V_SKINS = ['#e0a878', '#c98d5e', '#b97a4a', '#8a5a36', '#d9a072', '#a86b42'];
const V_COL = ['#d8261e', '#2f6fd8', '#2fae5a', '#f2a51a', '#8e44d6', '#16a3a3', '#f2f2f2', '#3a3a3a', '#e85a9a', '#c8a040'];
export function randomSpecVoxel(seed) {
  const r = rng(seed); const pk = a => a[Math.floor(r() * a.length) % a.length];
  const o = { skin: pk(V_SKINS), shirt: pk(V_COL), shirtStyle: pk(['tee', 'tee', 'shirt', 'kurta', 'stripe', 'hoodie']), accent: pk(V_COL), pants: pk(['#2f4a8a', '#3a3d44', '#5a4030', '#2a2a2a', '#4a6a2a']), shoes: pk(['#3a3a3a', '#6b3a1e', '#f2f2f2']), hairColor: pk(['#1b120c', '#3b2716', '#4a2c17', '#6a4a2a']) };
  const k = r(); o.hair = k < .55 ? 'short' : k < .75 ? 'long' : k < .85 ? 'bun' : k < .93 ? 'spiky' : 'bald';
  if (o.hair === 'long' || o.hair === 'bun') { if (r() < .5) o.bindi = '#c40018'; } else if (r() < .3) o.mooch = o.hairColor;
  if (r() < .1) o.glasses = true;
  return o;
}

// head textures at 16 px per face (2 texels per skin pixel). Face front drawn per expression.
function hairFront(g, o) {
  const hc = o.hairColor, st = o.hair; if (st === 'bald' || o.mob === 'skeleton') return;
  const r = rng(hash(hc + st)); const H = (x, y, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(g, x + i, y + j, shade(hc, (r() - .5) * .25)); };
  H(0, 0, 16, 4);
  if (st === 'spiky') for (let x = 0; x < 16; x += 2) H(x, 4, 1, 1 + (x % 4 === 0 ? 1 : 0));
  else { H(0, 4, 3, 2); H(13, 4, 3, 2); H(5, 4, 4, 1); }
  if (st === 'long' || st === 'bun') { H(0, 6, 2, 8); H(14, 6, 2, 8); }
  else H(0, 6, 1, 3), H(15, 6, 1, 3);
}
function headSide(o, back) {
  return pixTex(16, 16, g => {
    if (o.mob === 'skeleton') { noise(g, o.skin, .08, 50); if (!back) { P(g, 4, 9, '#9a9a90', 3, 1); } return; }
    noise(g, o.skin, .08, back ? 51 : 52); if (o.hat === 'pagdi') { } const hc = o.hairColor; if (o.hair === 'bald') { if (o.beard && !back) noise(g, o.beard, .15, 53, 6, 6, back ? 0 : 0, 10); return; }
    const r = rng(54 + (back ? 1 : 0)); const rows = back ? (o.hair === 'long' || o.hair === 'bun' ? 16 : 11) : (o.hair === 'long' || o.hair === 'bun' ? 14 : 7);
    for (let y = 0; y < rows; y++) for (let x = 0; x < 16; x++) { if (!back && y > 5 && x < 5 && o.hair !== 'long' && o.hair !== 'bun') continue; P(g, x, y, shade(hc, (r() - .5) * .25)); }
    if (o.beard && !back) noise(g, o.beard, .15, 55, 8, 6, 0, 10);
    if (!back && o.hair !== 'long' && o.hair !== 'bun') P(g, 3, 8, shade(o.skin, -.25), 2, 2); // ear
  });
}
function headTop(o) { return pixTex(16, 16, g => { if (o.hair === 'bald' || o.mob === 'skeleton') noise(g, o.skin, .08, 56); else noise(g, o.hairColor, .25, 57); }); }
function drawFace(g, o, p) {
  noise(g, o.skin, .07, 60);
  if (o.mob === 'skeleton') { P(g, 2, 6, '#1a1a1a', 4, 4); P(g, 10, 6, '#1a1a1a', 4, 4); P(g, 7, 10, '#5a5a50', 2, 1); P(g, 3, 12, '#3a3a34', 10, 1); for (let x = 4; x < 12; x += 2) P(g, x, 13, '#3a3a34'); return; }
  if (o.beard) { const r = rng(61); for (let y = 10; y < 16; y++) for (let x = 1; x < 15; x++) P(g, x, y, shade(o.beard, (r() - .5) * .2)); }
  hairFront(g, o);
  const dark = o.mob === 'zombie' ? '#1a2a14' : '#2a1a10', white = '#f4f4f4', iris = o.eyes || (o.mob === 'zombie' ? '#1a1a1a' : '#4a3020');
  const brow = o.browColor || (o.hair === 'bald' ? shade(o.skin, -.45) : shade(o.hairColor, -.1));
  const L = [3, 4, 5, 6], R = [9, 10, 11, 12];
  // eyes
  const ey = 8;
  const eye = (xs, inner) => { P(g, xs[0], ey, white, 4, 2); P(g, inner ? xs[2] : xs[0], ey, iris, 2, 2); };
  switch (p.eyes) {
    case 'wide': P(g, 3, 7, white, 4, 4); P(g, 4, 8, iris, 2, 2); P(g, 9, 7, white, 4, 4); P(g, 10, 8, iris, 2, 2); break;
    case 'closed': for (const x0 of [3, 9]) { P(g, x0 + 1, ey, dark, 2, 1); P(g, x0, ey + 1, dark); P(g, x0 + 3, ey + 1, dark); } break;
    case 'shut': P(g, 3, ey + 1, dark, 4, 1); P(g, 9, ey + 1, dark, 4, 1); break;
    case 'half': P(g, 3, ey, shade(o.skin, -.3), 4, 1); P(g, 9, ey, shade(o.skin, -.3), 4, 1); P(g, 3, ey + 1, white, 4, 1); P(g, 5, ey + 1, iris, 2, 1); P(g, 9, ey + 1, white, 4, 1); P(g, 9, ey + 1, iris, 2, 1); break;
    case 'squeeze': P(g, 3, 7, dark, 2, 1); P(g, 5, 8, dark, 2, 1); P(g, 3, 9, dark, 2, 1); P(g, 11, 7, dark, 2, 1); P(g, 9, 8, dark, 2, 1); P(g, 11, 9, dark, 2, 1); break;
    case 'x': case 'spiral': for (const x0 of [3, 10]) { P(g, x0, 7, dark); P(g, x0 + 2, 7, dark); P(g, x0 + 1, 8, dark); P(g, x0, 9, dark); P(g, x0 + 2, 9, dark); } break;
    case 'heart': for (const x0 of [3, 9]) { P(g, x0, 7, '#e8261e'); P(g, x0 + 2, 7, '#e8261e', 2, 1); P(g, x0, 8, '#e8261e', 4, 1); P(g, x0 + 1, 9, '#e8261e', 2, 1); } break;
    case 'side': P(g, 3, ey, white, 4, 2); P(g, 3, ey, iris, 2, 2); P(g, 9, ey, white, 4, 2); P(g, 9, ey, iris, 2, 2); break;
    case 'tiny': P(g, 4, ey, dark, 2, 2); P(g, 10, ey, dark, 2, 2); break;
    case 'wink': eye(L, true); P(g, 9, ey + 1, dark, 4, 1); break;
    case 'cry': eye(L, true); eye(R, false); P(g, 5, 10, '#5ab0ff', 1, 4); P(g, 10, 10, '#5ab0ff', 1, 4); break;
    default: eye(L, true); eye(R, false);
  }
  // brows
  const BR = (pts) => pts.forEach(([x, y]) => P(g, x, y, brow));
  switch (p.brows) {
    case 'up': BR([[3, 5], [4, 5], [5, 5], [6, 5], [9, 5], [10, 5], [11, 5], [12, 5]]); break;
    case 'flat': BR([[3, 6], [4, 6], [5, 6], [6, 6], [9, 6], [10, 6], [11, 6], [12, 6]]); break;
    case 'angry': BR([[3, 5], [4, 5], [5, 6], [6, 6], [9, 6], [10, 6], [11, 5], [12, 5]]); break;
    case 'sad': BR([[3, 6], [4, 6], [5, 5], [6, 5], [9, 5], [10, 5], [11, 6], [12, 6]]); break;
    case 'one': BR([[3, 6], [4, 6], [5, 6], [6, 6], [9, 5], [10, 5], [11, 5], [12, 5]]); break;
    default: if (o.brows !== false) BR([[3, 6], [4, 6], [5, 6], [10, 6], [11, 6], [12, 6]]);
  }
  // nose shade + mooch
  P(g, 7, 10, shade(o.skin, -.18), 2, 1);
  if (o.mooch) P(g, 5, 11, o.mooch, 6, 1);
  const red = '#a8282a', tooth = '#f4f4f4';
  switch (p.mouth) {
    case 'grin': P(g, 5, 12, dark, 6, 2); P(g, 6, 12, tooth, 4, 1); break;
    case 'laugh': P(g, 5, 12, dark, 6, 3); P(g, 6, 12, tooth, 4, 1); P(g, 7, 14, red, 2, 1); break;
    case 'o': P(g, 7, 12, dark, 2, 2); break;
    case 'bigO': P(g, 6, 11, dark, 4, 4); P(g, 7, 13, red, 2, 1); break;
    case 'frown': P(g, 6, 12, dark, 4, 1); P(g, 5, 13, dark); P(g, 10, 13, dark); break;
    case 'wavy': P(g, 5, 13, dark); P(g, 6, 12, dark); P(g, 7, 13, dark); P(g, 8, 12, dark); P(g, 9, 13, dark); P(g, 10, 12, dark); break;
    case 'teeth': P(g, 4, 11, dark, 8, 4); P(g, 5, 12, tooth, 6, 2); P(g, 8, 12, '#bdbdbd', 1, 2); break;
    case 'flat': P(g, 6, 13, dark, 4, 1); break;
    case 'yawn': P(g, 6, 11, dark, 4, 5); P(g, 7, 14, red, 2, 1); break;
    case 'smirk': P(g, 6, 13, dark, 3, 1); P(g, 9, 12, dark); break;
    case 'tongue': P(g, 6, 12, dark, 4, 1); P(g, 7, 13, '#e86a8a', 2, 2); break;
    case 'open': case 'sadOpen': P(g, 6, 12, dark, 4, 2); P(g, 7, 13, red, 2, 1); break;
    default: P(g, 5, 12, dark); P(g, 10, 12, dark); P(g, 6, 13, dark, 4, 1); // smile
  }
  const ex = p.extras || [];
  if (ex.includes('blush')) { P(g, 2, 11, '#f08a8a', 2, 1); P(g, 12, 11, '#f08a8a', 2, 1); }
  if (ex.includes('sweat')) { P(g, 14, 3, '#7ac8ff', 1, 2); P(g, 13, 5, '#7ac8ff', 2, 2); }
  if (ex.includes('tears')) { P(g, 4, 10, '#5ab0ff', 1, 4); P(g, 11, 10, '#5ab0ff', 1, 4); }
  if (ex.includes('vein')) { P(g, 12, 1, '#e8261e', 3, 1); P(g, 13, 0, '#e8261e', 1, 3); }
  if (ex.includes('shades')) { P(g, 2, 7, '#111', 12, 3); P(g, 3, 7, '#3a3a5a', 2, 1); P(g, 9, 7, '#3a3a5a', 2, 1); }
  if (o.glasses || ex.includes('glasses')) { const c = '#1a1a1a'; for (const x0 of [2, 8]) { P(g, x0, 7, c, 6, 1); P(g, x0, 10, c, 6, 1); P(g, x0, 7, c, 1, 4); P(g, x0 + 5, 7, c, 1, 4); } }
  if (o.bindi) P(g, 7, 6, o.bindi, 2, 1);
}

// body textures (2 texels per skin pixel): torso 16x24 front/back, 8x24 sides; limbs 8x24
function shirtFront(o, back) {
  return pixTex(16, 24, g => {
    const c = o.shirt, a = o.accent || '#ffffff', r = rng(hash(c + (back ? 'b' : 'f')));
    noise(g, c, .1, hash(c) % 999); const S = o.shirtStyle || 'tee';
    if (S === 'ribs') { g.clearRect(0, 0, 16, 24); P(g, 7, 0, c, 2, 24); for (let y = 2; y < 16; y += 3) P(g, 3, y, c, 10, 1); return; }
    if (!back) {
      if (S === 'tee' || S === 'stripe' || S === 'hoodie') { P(g, 6, 0, o.skin, 4, 1); P(g, 7, 1, o.skin, 2, 1); }
      if (S === 'stripe') for (let y = 4; y < 22; y += 5) P(g, 0, y, a, 16, 2);
      if (S === 'hoodie') { P(g, 4, 14, shade(c, -.2), 8, 5); P(g, 6, 2, a, 1, 5); P(g, 9, 2, a, 1, 5); }
      if (S === 'shirt') { P(g, 5, 0, '#f2f2f2', 2, 2); P(g, 9, 0, '#f2f2f2', 2, 2); P(g, 7, 0, o.skin, 2, 2); P(g, 7, 2, shade(c, -.25), 1, 20); for (let y = 4; y < 22; y += 5) P(g, 8, y, '#f2f2f2'); P(g, 10, 5, shade(c, -.18), 3, 3); }
      if (S === 'kurta') { P(g, 5, 0, a, 6, 1); P(g, 7, 1, a, 2, 9); for (let y = 2; y < 10; y += 3) P(g, 7, y, '#f4e6b0'); }
      if (S === 'saree') { for (let y = 0; y < 24; y++) P(g, Math.round(2 + y * .45), y, a, 4, 1); }
      if (S === 'uniform') { P(g, 6, 0, '#f2f2f2', 4, 2); P(g, 7, 2, '#1a1a1a', 2, 2); P(g, 2, 6, shade(c, -.25), 4, 3); P(g, 10, 6, shade(c, -.25), 4, 3); P(g, 11, 4, a, 2, 2); P(g, 0, 20, '#1a1a1a', 16, 2); P(g, 7, 20, a, 2, 2); }
      if (S === 'jumpsuit') { P(g, 6, 0, o.skin, 4, 2); P(g, 7, 2, shade(c, -.3), 1, 22); P(g, 10, 5, '#f2f2f2', 4, 3); P(g, 11, 6, '#1a1a1a', 2, 1); }
    } else if (S === 'hoodie') P(g, 3, 0, shade(c, -.15), 10, 4);
    if (S !== 'kurta' && S !== 'saree' && S !== 'jumpsuit' && S !== 'uniform') P(g, 0, 22, shade(o.pants, -.15), 16, 2);
    void r;
  });
}
function limbTex(o, kind) {
  return pixTex(8, 24, g => {
    const S = o.shirtStyle || 'tee', sk = o.skin;
    if (kind === 'arm') {
      const sleeve = o.sleeves || ({ tee: 'short', stripe: 'short', saree: 'short', ribs: 'none' }[S] || 'long');
      if (o.mob === 'skeleton') { g.clearRect(0, 0, 8, 24); P(g, 2, 0, sk, 4, 24); return; }
      noise(g, sk, .07, 70);
      if (sleeve === 'short') noise(g, o.shirt, .1, 71, 8, 8);
      if (sleeve === 'long') { noise(g, o.shirt, .1, 72, 8, 21); P(g, 0, 19, shade(o.shirt, -.2), 8, 2); }
      if (o.armor) noise(g, ARMOR[o.armor] || o.armor, .12, 73, 8, 8);
    } else {
      const longTop = S === 'kurta' || S === 'saree';
      if (o.mob === 'skeleton') { g.clearRect(0, 0, 8, 24); P(g, 2, 0, sk, 4, 24); return; }
      noise(g, o.pants, .1, 74); if (longTop) noise(g, o.shirt, .1, 75, 8, 10);
      P(g, 0, 20, o.shoes, 8, 4); P(g, 0, 20, shade(o.shoes, .15), 8, 1);
      if (!longTop && S !== 'jumpsuit') P(g, 4, 0, shade(o.pants, -.2), 1, 18);
    }
  });
}
const ARMOR = { diamond: '#46dcd0', gold: '#f2cf3a', iron: '#d8d8d8', leather: '#8a5a3a', dark: '#4a4146' };
function armorTex(col, w, h) { return pixTex(w, h, g => { noise(g, col, .14, hash(col) % 99, w, h); for (let x = 0; x < w; x++) { P(g, x, 0, shade(col, -.45)); P(g, x, h - 1, shade(col, -.45)); } for (let y = 0; y < h; y++) { P(g, 0, y, shade(col, -.45)); P(g, w - 1, y, shade(col, -.45)); } P(g, 2, 2, shade(col, .55), 2, 1); }); }
const BM = (map, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: .85, ...extra });

export function makeVoxelCharacter(specIn = {}, name = 'npc') {
  const pre = VPRESETS[specIn.preset] || {};
  const o = { skin: '#e0a878', hair: 'short', hairColor: '#3b2716', shirt: '#2f6fd8', shirtStyle: 'tee', pants: '#2f4a8a', shoes: '#3a3a3a', expr: 'smile', ...pre, ...specIn };
  if (typeof o.hat === 'string' && o.hat === 'none') o.hat = null;
  const c = { name, spec: o, extras: [...(o.extras || [])], voxel: true, held: {} };
  const root = c.root = new THREE.Group(); root.name = name;
  const body = c.body = new THREE.Group(); root.add(body);
  const hips = c.hips = new THREE.Group(); hips.position.y = 2; body.add(hips);
  const upper = c.upper = new THREE.Group(); hips.add(upper);
  const tintMats = c.tintMats = [];
  const mk = (geo, mats, parent, x, y, z) => { const m = new THREE.Mesh(geo, mats); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const tw = o.thin ? .5 : 1;
  // torso 8x12x4 px
  const tf = shirtFront(o, false), tb = shirtFront(o, true), side = pixTex(8, 24, g => { noise(g, o.shirt, .1, 80); if (o.shirtStyle === 'uniform') P(g, 0, 20, '#1a1a1a', 8, 2); else if (!['kurta', 'saree', 'jumpsuit'].includes(o.shirtStyle)) P(g, 0, 22, shade(o.pants, -.15), 8, 2); });
  const top = pixTex(16, 8, g => { noise(g, o.shirt, .1, 81); P(g, 5, 2, o.skin, 6, 4); });
  const torsoMats = [BM(side), BM(side), BM(top), BM(side), BM(tf, o.shirtStyle === 'ribs' ? { alphaTest: .5 } : {}), BM(tb, o.shirtStyle === 'ribs' ? { alphaTest: .5 } : {})];
  mk(new THREE.BoxGeometry(8 / 6, 2, 4 / 6 * tw), torsoMats, upper, 0, 1, 0);
  // neck + head 8x8x8 px
  const neck = c.neck = new THREE.Group(); neck.position.y = 2.0; upper.add(neck);
  const hs = headSide(o, false), hb = headSide(o, true), ht = headTop(o);
  const flip = hs.clone(); flip.needsUpdate = true; flip.wrapS = THREE.RepeatWrapping; flip.repeat.x = -1;
  const faceMat = BM(null); const skinM = BM(pixTex(4, 4, g => noise(g, o.skin, .06, 82, 4, 4)));
  c.headMats = [BM(flip), BM(hs), BM(ht), skinM, faceMat, BM(hb)];
  const head = c.head = mk(new THREE.BoxGeometry(8 / 6, 8 / 6, 8 / 6), c.headMats, neck, 0, 4 / 6, 0);
  tintMats.push(...c.headMats);
  c.skinMat = skinM;
  // hair volume / buns / hats
  if (o.hair === 'bun' && !o.hat) mk(new THREE.BoxGeometry(.6, .5, .5), BM(pixTex(4, 4, g => noise(g, o.hairColor, .25, 83, 4, 4))), neck, 0, 1.45, -.4);
  if (o.hair === 'long' && !o.hat) mk(new THREE.BoxGeometry(1.36, 1.0, .2), BM(pixTex(8, 8, g => noise(g, o.hairColor, .25, 84, 8, 8))), neck, 0, -.05, -.62);
  const hatBox = (w, h, d, col, y, z = 0, extra) => mk(new THREE.BoxGeometry(w, h, d), BM(pixTex(8, 8, g => { noise(g, col, .18, hash(col) % 77, 8, 8); if (extra) extra(g); })), neck, 0, y, z);
  switch (o.hat) {
    case 'pagdi': hatBox(1.5, .62, 1.5, o.hatColor || '#f2a51a', 1.5, 0, g => { for (let y = 1; y < 8; y += 3) P(g, 0, y, shade(o.hatColor || '#f2a51a', -.25), 8, 1); }); hatBox(.6, .4, .3, o.hatColor || '#f2a51a', 1.82, .55); break;
    case 'cap': hatBox(1.42, .35, 1.42, o.hatColor || '#d8261e', 1.45); hatBox(1.0, .1, .5, o.hatColor || '#d8261e', 1.3, .9); break;
    case 'guardcap': hatBox(1.46, .42, 1.46, o.hatColor || '#23314f', 1.5, 0, g => P(g, 3, 4, '#e8c040', 2, 2)); hatBox(1.1, .1, .55, '#111111', 1.3, .92); break;
    case 'topi': hatBox(1.1, .32, 1.3, o.hatColor || '#f2f2f2', 1.48); break;
    case 'crown': hatBox(1.42, .4, 1.42, '#f2cf3a', 1.52, 0, g => { P(g, 2, 3, '#d8261e', 2, 2); P(g, 5, 3, '#2f6fd8', 1, 2); }); break;
  }
  if (o.armor) { const am = BM(armorTex(ARMOR[o.armor] || o.armor, 16, 16)); const helm = mk(new THREE.BoxGeometry(1.46, .5, 1.46), am, neck, 0, 1.18, 0); void helm; for (const s of [-1, 1]) mk(new THREE.BoxGeometry(.12, .9, 1.46), am, neck, s * .73, .9, 0); mk(new THREE.BoxGeometry(1.46, .9, .12), am, neck, 0, .9, -.73); }
  if (o.scarf) { mk(new THREE.BoxGeometry(1.46, .34, .82), BM(pixTex(8, 4, g => { noise(g, o.scarf, .15, 85, 8, 4); P(g, 0, 1, shade(o.scarf, -.25), 8, 1); })), upper, 0, 1.92, 0); mk(new THREE.BoxGeometry(.34, .9, .12), BM(pixTex(4, 8, g => noise(g, o.scarf, .15, 86, 4, 8))), upper, .3, 1.4, .4); }
  if (o.cape) mk(new THREE.BoxGeometry(1.4, 2.6, .08), BM(pixTex(8, 16, g => noise(g, o.cape, .12, 87, 8, 16))), upper, 0, .8, -.4);
  if (o.armor) { const am = BM(armorTex(ARMOR[o.armor] || o.armor, 16, 24)); mk(new THREE.BoxGeometry(1.46, 1.6, .82), am, upper, 0, 1.2, 0); }
  if (o.backpack) mk(new THREE.BoxGeometry(1.0, 1.2, .4), BM(pixTex(8, 8, g => { noise(g, o.backpack, .15, 88, 8, 8); P(g, 1, 4, shade(o.backpack, -.3), 6, 1); })), upper, 0, 1.1, -.55);
  // arms 4x12x4 (pivot at shoulder)
  const armM = BM(limbTex(o, 'arm')); const armTop = BM(pixTex(4, 4, g => noise(g, (o.sleeves || ({ tee: 'short', stripe: 'short', saree: 'short' }[o.shirtStyle] || 'long')) === 'none' ? o.skin : o.shirt, .1, 89, 4, 4)));
  const handM = BM(pixTex(4, 4, g => noise(g, o.skin, .07, 90, 4, 4))); tintMats.push(armM, handM);
  const aw = (o.thin ? 2 : 4) / 6;
  const mkArm = (sx) => {
    const p = new THREE.Group(); p.position.set(sx * (4 / 6 + aw / 2), 1.75, 0); p.rotation.order = 'YXZ'; upper.add(p);
    mk(new THREE.BoxGeometry(aw, 2, aw), [armM, armM, armTop, handM, armM, armM], p, 0, -.75, 0);
    if (o.armor) mk(new THREE.BoxGeometry(aw + .12, .8, aw + .12), BM(armorTex(ARMOR[o.armor] || o.armor, 8, 8)), p, 0, -.05, 0);
    const hand = new THREE.Group(); hand.position.set(0, -1.75, 0); p.add(hand); p.userData.hand = hand; return p;
  };
  c.armL = mkArm(1); c.armR = mkArm(-1);
  // legs
  const legM = BM(limbTex(o, 'leg')); const legTop = BM(pixTex(4, 4, g => noise(g, o.pants, .1, 91, 4, 4))); const sole = BM(pixTex(4, 4, g => noise(g, o.shoes, .1, 92, 4, 4)));
  const lw = (o.thin ? 2 : 4) / 6;
  const mkLeg = (sx) => {
    const p = new THREE.Group(); p.position.set(sx * 2 / 6, 0, 0); hips.add(p);
    mk(new THREE.BoxGeometry(lw, 2, lw), [legM, legM, legTop, sole, legM, legM], p, 0, -1, 0);
    if (o.armor) { mk(new THREE.BoxGeometry(lw + .1, .9, lw + .1), BM(armorTex(ARMOR[o.armor] || o.armor, 8, 8)), p, 0, -.45, 0); mk(new THREE.BoxGeometry(lw + .1, .5, lw + .14), BM(armorTex(ARMOR[o.armor] || o.armor, 8, 4)), p, 0, -1.78, 0); }
    return p;
  };
  c.legL = mkLeg(1); c.legR = mkLeg(-1);
  if (o.shirtStyle === 'kurta') mk(new THREE.BoxGeometry(8 / 6 + .04, .9, 4 / 6 + .04), BM(pixTex(16, 8, g => { noise(g, o.shirt, .1, 93, 16, 8); P(g, 0, 7, shade(o.shirt, -.2), 16, 1); })), hips, 0, -.45, 0);
  if (o.shirtStyle === 'saree') mk(new THREE.BoxGeometry(8 / 6 + .14, 1.9, 4 / 6 + .14), BM(pixTex(16, 24, g => { noise(g, o.pants || o.shirt, .1, 94, 16, 24); P(g, 0, 20, o.accent || '#d9a62a', 16, 2); })), hips, 0, -.95, 0);
  // face
  const cache = {};
  c.setFace = (expr, opts = {}) => {
    const p = faceParts(expr, c.extras, opts); const key = [p.eyes, p.brows, p.mouth, (p.extras || []).join('.')].join('|');
    let t = cache[key]; if (!t) t = cache[key] = pixTex(16, 16, g => drawFace(g, o, p));
    if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; }
  };
  c.setFace(o.expr);
  root.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return c;
}
export function voxelTint(c, color, amt) {
  const col = new THREE.Color('#ffffff'); if (color && amt > 0) col.lerp(new THREE.Color(color), amt);
  for (const m of c.tintMats) m.color.copy(col);
}
