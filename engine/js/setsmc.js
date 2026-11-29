// Minecraft-style sets and props (original voxel art). 1 block = B = 3 world units. Ground top is y = 0.
//  mc_village  plaza + plank houses, oak trees, flowers, lantern posts.  spots: center left right back front far door1..5
//  mc_room     open-front plank bedroom: bed, crafting table, furnace, chest, bookshelf, window, torches.  spots: center bed table door window
//  mc_hall     prison intake hall: stone bricks, THE MACHINE (iron, red lamp eyes, hand pad, slot), pixel banner (opts.banner).
//              spots: pad (stand at the hand pad), q1..q10 (queue toward camera), g1 g2 (guards), center
//  mc_maze     the huge maze prison seen from above (opts.n cells per side).  spots: center
//  mc_cells    cell corridor along -z, iron-bar cell fronts both sides, guard desk with a pixel clock (opts.clock).
//              spots: guard (seated, faces +z), desk, c1..c8 (corridor, near to far), cellL1..4, cellR1..4
//  mc_gate     outside the prison wall with an open gate, torches. spots: gate, out1..3, in1..3, w1..8 (watchers line, right side)
import * as THREE from 'three';
import { SETS } from './sets.js';
import { PROPS } from './props.js';
import { rng } from './util.js';
import { B, Blocks, btex, blockMat, groundPlane, plant, torch, pixTex, pixPanel, shade } from './voxel.js';

const W = v => v * B;            // block -> world
const NIGHT = m => /night|cave|dusk/.test(m || '');

function oak(bl, x, z, h = 4) {
  for (let y = 0; y < h; y++) bl.add('log', x, y, z);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let y = h - 1; y <= h; y++) { if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue; if (!dx && !dz && y < h) continue; bl.add('leaves', x + dx, y, z + dz); }
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { bl.add('leaves', x + dx, h + 1, z + dz); if (!dx || !dz) bl.add('leaves', x + dx, h + 2, z + dz); }
}
function doorPlane(g, x, z, y = 0, ry = 0, iron = false) {
  const d = new THREE.Group(); d.position.set(x, y, z); d.rotation.y = ry; g.add(d);
  for (const [k, name] of [[0, iron ? 'iron_door' : 'door_low'], [1, iron ? 'iron_door' : 'door_high']]) { const m = new THREE.Mesh(new THREE.BoxGeometry(B, B, .3), new THREE.MeshStandardMaterial({ map: btex(name), roughness: .9 })); m.position.y = B * (k + .5); m.castShadow = true; d.add(m); }
  return d;
}
// plank house, door on the +z face. x0..x1, z0..z1 block bounds (inclusive). returns world door spot
function house(bl, g, x0, z0, w = 5, d = 5, h = 4, o = {}) {
  const x1 = x0 + w - 1, z1 = z0 + d - 1, wall = o.wall || 'planks';
  bl.walls('cobble', x0, 0, z0, x1, 0, z1);
  bl.walls(wall, x0, 1, z0, x1, h - 1, z1);
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) for (let y = 0; y < h; y++) { bl.remove(x, y, z); bl.add('log', x, y, z); }
  const dx = x0 + (w >> 1);
  bl.remove(dx, 0, z1); bl.remove(dx, 1, z1);
  for (const wx of [x0 + 1, x1 - 1]) if (wx !== dx) { bl.remove(wx, 2, z1); bl.add('glass', wx, 2, z1); }
  for (let k = 0; k <= (w >> 1) + 1; k++) { const a = x0 - 1 + k, b = x1 + 1 - k; if (a > b) break; for (let z = z0 - 1; z <= z1 + 1; z++) { bl.add(o.roof || 'dark_planks', a, h + k, z); if (b !== a) bl.add(o.roof || 'dark_planks', b, h + k, z); } if (k > 0) for (let x = a + 1; x < b; x++) for (const z of [z0, z1]) bl.add(wall, x, h + k - 1, z); }
  doorPlane(g, W(dx + .5), W(z1 + 1) - .2);
  return [W(dx + .5), 0, W(z1 + 1) + 1.6];
}
function lightsMood(ts, m, on = 26, day = 0) { for (const t of ts) { if (t.light) t.light.intensity = NIGHT(m) ? on : day; t.mat.emissiveIntensity = NIGHT(m) ? 2.6 : 1.2; } }
function pixPlane(w, h, lines, o = {}) {
  const pw = Math.round(64 * w), ph = Math.round(64 * h);
  const t = pixTex(pw, ph, g => pixPanel(g, pw, ph, lines, o));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? t : null, emissiveIntensity: o.glow || 0 }));
  return m;
}

Object.assign(SETS, {
  mc_village(opts = {}) {
    const g = new THREE.Group(); const bl = new Blocks(); const r = rng(opts.seed || 3); const ts = [];
    groundPlane(g, 'grass', 900);
    groundPlane(g, 'cobble', 0, .02, 0, -3, 36, 30);
    groundPlane(g, 'path', 0, .015, 0, -60, 9, 90);
    const doors = [];
    doors.push(house(bl, g, -11, -13, 5, 5, 4));
    doors.push(house(bl, g, -3, -15, 7, 6, 5, { wall: 'planks' }));
    doors.push(house(bl, g, 6, -13, 5, 5, 4, { wall: 'stone_bricks' }));
    doors.push(house(bl, g, -17, -4, 5, 5, 4));
    doors.push(house(bl, g, 12, -4, 5, 5, 4));
    for (const [x, z] of [[-9, -3], [9, -3], [-9, 4], [9, 4]]) { bl.add('planks', x, 0, z); const t = torch(g, W(x + .5), B, W(z + .5)); ts.push(t); }
    for (let i = 0; i < 34; i++) { const a = r() * Math.PI * 2, d = 12 + r() * 30; const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d) - 6; if (Math.abs(x) < 9 && z > -18 && z < 8) continue; if (Math.abs(x) < 20 && z < -10 && z > -20) continue; oak(bl, x, z, 4 + (r() * 2 | 0)); }
    for (let i = 0; i < 60; i++) { const a = r() * Math.PI * 2, d = 46 + r() * 50; oak(bl, Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d) - 20, 4 + (r() * 3 | 0)); }
    for (let i = 0; i < 160; i++) { const x = (r() - .5) * 120, z = (r() - .5) * 90 - 5; if (Math.abs(x) < 19 && z > -18 && z < 13) continue; plant(g, ['grass', 'grass', 'grass', 'poppy', 'dandelion', 'cornflower'][r() * 6 | 0], x, z, .8 + r() * .4); }
    bl.build(g);
    const spots = { center: { pos: [0, 0, 0] }, left: { pos: [-8, 0, 2] }, right: { pos: [8, 0, 2] }, back: { pos: [0, 0, -10] }, front: { pos: [0, 0, 8] }, far: { pos: [0, 0, -40] } };
    doors.forEach((d, i) => spots['door' + (i + 1)] = { pos: d });
    return { group: g, interior: false, spots, walkZone: { x: [-20, 20], z: [-8, -4] }, nightLight: { pos: [0, 8, 6], color: '#ffb35a', intensity: 40 }, update() { }, setMood(m) { lightsMood(ts, m, 30); } };
  },

  mc_room(opts = {}) {
    const g = new THREE.Group(); const bl = new Blocks(); const ts = [];
    bl.fill('planks', -5, -1, -5, 5, -1, 4);
    for (let x = -5; x <= 5; x++) for (let y = 0; y <= 4; y++) bl.add(x === -5 || x === 5 ? 'log' : 'planks', x, y, -5);
    for (let z = -4; z <= 4; z++) for (let y = 0; y <= 4; y++) { bl.add('planks', -5, y, z); bl.add('planks', 5, y, z); }
    bl.fill('dark_planks', -5, 5, -5, 5, 5, 4);
    for (const x of [-2, -1, 1, 2]) { bl.remove(x, 2, -5); bl.remove(x, 3, -5); bl.add('glass', x, 2, -5); bl.add('glass', x, 3, -5); }
    bl.add('crafting', -4, 0, -4); bl.add('furnace', -3, 0, -4); bl.add('bookshelf', 4, 0, -2); bl.add('bookshelf', 4, 1, -2); bl.add('bookshelf', 4, 0, -1); bl.add('bookshelf', 4, 1, -1);
    bl.build(g);
    const bed = new THREE.Group(); bed.position.set(W(2.5), 0, W(-3.5)); g.add(bed);
    const bm = (n) => new THREE.MeshStandardMaterial({ map: btex(n), roughness: .9 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(B, .55 * B, 2 * B), bm('planks')); base.position.y = .27 * B; bed.add(base);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(B + .02, .2, 1.4 * B), bm('wool:' + (opts.bed || '#c81e1e'))); blanket.position.set(0, .56 * B, .3 * B); bed.add(blanket);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(B * .9, .3, .5 * B), bm('wool:#f2f2f2')); pillow.position.set(0, .58 * B, -.7 * B); bed.add(pillow);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(B * .9, B * .9, B * .9), bm('chest')); chest.position.set(W(-1.5), B * .45, W(-4.5)); g.add(chest);
    for (const [x, z, ry] of [[-14.5, -6, 0], [14.5, -6, 0], [0, -14.5, 0]]) { const t = torch(g, x, 5, z, { range: 26 }); ts.push(t); }
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(W(6), W(3)), new THREE.MeshBasicMaterial({ color: '#9fd0ff' })); sky.position.set(0, W(3), W(-5) - 1); g.add(sky);
    const spots = { center: { pos: [0, 0, 0] }, bed: { pos: [W(2.5), 0, W(-3.2)], bed: .55 * B }, table: { pos: [W(-3.5), 0, W(-2.6)] }, door: { pos: [W(-3), 0, W(3)] }, window: { pos: [0, 0, W(-3.6)] } };
    return { group: g, interior: true, spots, nightLight: { pos: [0, 10, 6], color: '#ffb35a', intensity: 30 }, update() { }, setMood(m) { lightsMood(ts, m, 32, 10); sky.material.color.set(NIGHT(m) ? '#0b1838' : '#9fd0ff'); } };
  },

  mc_hall(opts = {}) {
    const g = new THREE.Group(); const bl = new Blocks(); const ts = [];
    groundPlane(g, 'polished', 0, 0, 0, -6, W(22), W(26));
    for (let x = -10; x <= 10; x++) for (let y = 0; y <= 7; y++) bl.add('stone_bricks', x, y, -9);
    for (let z = -8; z <= 6; z++) for (let y = 0; y <= 7; y++) { bl.add(y === 3 && z % 4 === 0 ? 'bars' : 'stone_bricks', -10, y, z); bl.add(y === 3 && z % 4 === 0 ? 'bars' : 'stone_bricks', 10, y, z); }
    for (let x = -10; x <= 10; x++) for (let z = -9; z <= 6; z++) bl.add((x % 4 === 0 && z % 4 === 0) ? 'lamp_on' : 'stone_bricks', x, 8, z);
    // THE MACHINE
    bl.fill('iron_block', -2, 0, -8, 2, 4, -6);
    for (const p of [[-1, 3, -6], [1, 3, -6]]) { bl.remove(...p); bl.add('redlamp', ...p); }
    for (const x of [-1, 0, 1]) { bl.remove(x, 1, -6); bl.add('obsidian', x, 1, -6); }
    bl.add('quartz', 0, 0, -5);
    for (const x of [-4, 4]) { bl.fill('iron_block', x, 0, -8, x, 1, -8); }
    bl.build(g);
    // hand pad glow + print slot
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ map: pixTex(16, 16, gg => { gg.fillStyle = '#103a40'; gg.fillRect(0, 0, 16, 16); gg.fillStyle = '#5ff0e8'; gg.fillRect(5, 6, 6, 7); for (const x of [4, 6, 8, 10]) gg.fillRect(x, 2, 1, 4); gg.fillRect(12, 7, 1, 3); }), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }));
    pad.material.emissiveMap = pad.material.map; pad.material.emissiveIntensity = 1.4; pad.rotation.x = -Math.PI / 2; pad.position.set(B / 2, B + .02, W(-4.5)); g.add(pad);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(W(2), .35, .3), new THREE.MeshStandardMaterial({ color: '#111' })); slot.position.set(B / 2, W(2) + .4, W(-6) + .1); g.add(slot);
    const banner = pixPlane(W(9), W(1.4), opts.banner || ['RASHTRIYA SUDHAR KENDRA'], { bg: '#7a1414', color: '#ffe680', shadow: '#3a0a0a' });
    banner.position.set(B / 2, W(6.2), W(-8) + .06); g.add(banner);
    for (const x of [-27, 27]) { const t = torch(g, x + (x < 0 ? 1 : -1) * 1.6, 9, W(-2), { range: 30 }); ts.push(t); }
    const machineLight = new THREE.PointLight('#ff3a2a', 18, 20, 1.6); machineLight.position.set(B / 2, W(3.5), W(-5)); g.add(machineLight);
    const spots = { center: { pos: [B / 2, 0, -6] }, pad: { pos: [B / 2, 0, W(-3.3)] }, g1: { pos: [-9, 0, -10] }, g2: { pos: [11, 0, -10] }, machine: { pos: [B / 2, 0, W(-7)] } };
    for (let i = 1; i <= 10; i++) spots['q' + i] = { pos: [B / 2 + (i % 2 ? .3 : -.3), 0, W(-3.3) + i * 2.8] };
    return { group: g, interior: true, noSky: true, spots, nightLight: { pos: [0, 14, 8], color: '#c8d8ff', intensity: 30 }, update(t) { machineLight.intensity = 14 + 6 * Math.sin(t * 3); }, setMood(m) { lightsMood(ts, m, 34, 18); } };
  },

  mc_maze(opts = {}) {
    const g = new THREE.Group(); const bl = new Blocks(); const n = opts.n || 21; const N = n * 2 + 1; const r = rng(opts.seed || 9);
    // recursive-backtracker maze
    const open = new Set(); const key = (x, z) => x + ',' + z; const st = [[1, 1]]; open.add(key(1, 1));
    while (st.length) { const [x, z] = st[st.length - 1]; const nb = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, b]) => [x + a, z + b, x + a / 2, z + b / 2]).filter(([a, b]) => a > 0 && b > 0 && a < N - 1 && b < N - 1 && !open.has(key(a, b))); if (!nb.length) { st.pop(); continue; } const [a, b, cx, cz] = nb[r() * nb.length | 0]; open.add(key(cx, cz)); open.add(key(a, b)); st.push([a, b]); }
    const o = -(N >> 1);
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) if (!open.has(key(x, z))) { bl.add('stone_bricks', x + o, 0, z + o); bl.add(r() < .15 ? 'mossy' : 'stone_bricks', x + o, 1, z + o); }
    groundPlane(g, 'gravel', 0, .01, 0, 0, W(N), W(N));
    groundPlane(g, 'grass', 1200, -.02);
    bl.build(g);
    return { group: g, interior: false, spots: { center: { pos: [0, 0, 0] } }, update() { }, setMood() { } };
  },

  mc_cells(opts = {}) {
    const g = new THREE.Group(); const bl = new Blocks(); const ts = []; const xl = [];
    groundPlane(g, 'stone_bricks', 0, 0, 0, W(-10), W(16), W(30));
    const Z0 = 3, Z1 = -24;
    for (let z = Z1; z <= Z0; z++) {
      for (const s of [-1, 1]) { const fx = s * 3; for (let y = 0; y <= 2; y++) bl.add(z % 4 === 0 || y === 2 ? 'stone_bricks' : 'bars', fx, y, z); for (let y = 0; y <= 2; y++) bl.add('stone_bricks', s * 7, y, z); if (z % 4 === 0) for (let x = 4; x <= 6; x++) for (let y = 0; y <= 2; y++) bl.add('stone_bricks', s * x, y, z); }
      for (let x = -7; x <= 7; x++) bl.add(x === 0 && z % 5 === 0 ? 'lamp_on' : 'stone_bricks', x, 3, z);
    }
    for (let x = -7; x <= 7; x++) for (let y = 0; y <= 3; y++) bl.add('stone_bricks', x, y, Z1 - 1);
    for (let z = Z1; z <= Z0; z += 4) for (const s of [-1, 1]) bl.add('wool:#f07a1a', s * 5, 0, z + 2);
    bl.build(g);
    // guard desk + chair + clock
    const dm = new THREE.MeshStandardMaterial({ map: btex('dark_planks'), roughness: .9 });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(W(2), 2.3, B * .9), dm); desk.position.set(0, 1.15, W(-4.6)); desk.castShadow = desk.receiveShadow = true; g.add(desk);
    const chair = new THREE.Mesh(new THREE.BoxGeometry(B * .8, 1.45, B * .8), dm); chair.position.set(0, .72, W(-6.2)); g.add(chair);
    const clk = new THREE.Group(); clk.position.set(-1.7, 2.3, W(-4.6) + .7); clk.rotation.y = .2; g.add(clk);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.2, .8), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: .6 })); cb.position.y = .6; clk.add(cb);
    const face = pixPlane(2.1, .9, [opts.clock || '3:12'], { bg: '#080808', color: '#ff3a2a', glow: 1.6 }); face.position.set(0, .6, .41); clk.add(face);
    const lamp = torch(g, W(-2.6), W(1.2), W(-6.9), { range: 26 }); ts.push(lamp); const lamp2 = torch(g, W(2.6), W(1.2), W(-6.9), { range: 26 }); ts.push(lamp2);
    for (const x of [-15, 15]) for (const z of [-4.5, -16.5]) { const L = new THREE.PointLight('#fff0dc', 40, 20, 1.3); L.position.set(x, 7.5, z); g.add(L); xl.push(L); }
    for (const z of [-2, -9]) { const C = new THREE.PointLight('#fff4e6', 26, 22, 1.3); C.position.set(1.5, 8, z); g.add(C); xl.push(C); }
    const spots = { guard: { pos: [0, 0, W(-6.2)], seat: 1.45 }, desk: { pos: [0, 0, W(-3.6)] } };
    for (let i = 1; i <= 8; i++) spots['c' + i] = { pos: [0, 0, W(2 - i * 3)] };
    for (let i = 1; i <= 4; i++) { spots['cellL' + i] = { pos: [W(-5), 0, W(2.5 - i * 4 + 4)] }; spots['cellR' + i] = { pos: [W(5), 0, W(2.5 - i * 4 + 4)] }; }
    return { group: g, interior: true, noSky: true, spots, nightLight: { pos: [0, 8, 4], color: '#ffb35a', intensity: 24 }, update(t) { if (lamp.light) lamp.light.intensity *= 1; }, setMood(m) { lightsMood(ts, m, 30, 14); const n = NIGHT(m); xl.forEach((L, i) => L.intensity = n ? (i < 4 ? 9 : 0) : (i < 4 ? 50 : 34)); } };
  },

  mc_gate(opts = {}) {
    const g = new THREE.Group(); const bl = new Blocks(); const ts = [];
    groundPlane(g, 'grass', 900);
    groundPlane(g, 'path', 0, .02, 0, 12, W(5), 40);
    groundPlane(g, 'gravel', 0, .02, 0, -40, W(40), 60);
    for (let x = -30; x <= 30; x++) for (let y = 0; y <= 6; y++) { if (Math.abs(x) <= 2 && y <= 3) continue; bl.add(y === 6 && x % 2 ? 'air' : 'stone_bricks', x, y, -3); }
    bl.m.delete('air');
    for (const s of [-1, 1]) bl.fill('stone_bricks', s * 4, 0, -5, s * 6, 8, -1);
    bl.fill('bars', -2, 4, -3, 2, 4, -3);
    const r = rng(4); for (let i = 0; i < 40; i++) { const x = Math.round((r() - .5) * 120), z = 6 + Math.round(r() * 40); if (Math.abs(x) < 12 && z < 20) continue; oak(bl, x, z, 4 + (r() * 2 | 0)); }
    bl.build(g);
    for (const x of [-4, 4]) { const t = torch(g, W(x) + (x < 0 ? 0 : 3), W(4) + .5, W(-1) + .6, { range: 34 }); ts.push(t); }
    for (const x of [-15, 15]) { const t = torch(g, W(x), W(7), W(-2.5), { range: 30 }); ts.push(t); }
    const spots = { gate: { pos: [0, 0, -9] }, out1: { pos: [0, 0, 2] }, out2: { pos: [0, 0, 8] }, out3: { pos: [0, 0, 14] }, in1: { pos: [0, 0, -16] }, in2: { pos: [-3, 0, -22] }, in3: { pos: [3, 0, -28] } };
    for (let i = 1; i <= 8; i++) spots['w' + i] = { pos: [5 + i * 2.4, 0, 9 + i * .5] };
    return { group: g, interior: false, spots, nightLight: { pos: [0, 10, 10], color: '#ffb35a', intensity: 50 }, update() { }, setMood(m) { lightsMood(ts, m, 40, 0); } };
  },
});

// ---------------------------------------------------------------- props
Object.assign(PROPS, {
  // a paper slip with pixel text, hold it: { "type": "mc_paper", "text": "20 SAAL BAAD|SABKO BHAGAYEGA" }
  mc_paper(o = {}) {
    const g = new THREE.Group(); const lines = String(o.text || 'PARCHI').split('|');
    const p = pixPlane(o.w || 1.6, o.h || 1.0, lines, { bg: '#f4f1e4', color: '#2a2a2a' }); p.material.side = THREE.DoubleSide; p.castShadow = false; g.add(p); g.userData.noShadow = true;
    return { obj: g, hold: { pos: [o.arm === 'L' ? -1.05 : 1.05, -.45, .85], rot: [.85, 0, 0] } };
  },
  // any single block: { "type": "mc_block", "block": "crafting", "s": 1 }
  mc_block(o = {}) { const g = new THREE.Group(); const s = o.s || 1; const m = new THREE.Mesh(new THREE.BoxGeometry(B * s, B * s, B * s), blockMat(o.block || 'stone')); m.position.y = B * s / 2; g.add(m); return { obj: g }; },
  mc_torch(o = {}) { const g = new THREE.Group(); const t = torch(g, 0, 0, 0, { range: o.range || 18 }); t.light.intensity = o.glow ?? 20; return { obj: g, hold: { pos: [0, -.2, .3], rot: [-1.4, 0, 0] } }; },
  // floating item (diamond, gold, apple...) as a pixel sprite plane that spins
  // mop to hold (prison montage)
  mc_mop(o = {}) { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(.18, 3.2, .18), new THREE.MeshStandardMaterial({ map: btex('log_side') })); st.position.y = -1.2; g.add(st); const hd = new THREE.Mesh(new THREE.BoxGeometry(.9, .35, .5), new THREE.MeshStandardMaterial({ map: btex('wool:#d8d8c8') })); hd.position.y = -2.8; g.add(hd); return { obj: g, hold: { pos: [0, 0, .2], rot: [-.4, 0, 0] } }; },
  // wall security camera: iron box with a red lamp eye; o.broken tilts it and kills the lamp
  mc_cam(o = {}) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, .8, 1.6), blockMat('iron_block')); b.position.y = 0; g.add(b); const e = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .1), new THREE.MeshStandardMaterial({ color: '#ff3a2a', emissive: '#ff2010', emissiveIntensity: o.broken ? 0 : 2.5 })); e.position.set(0, 0, .82); g.add(e); const arm = new THREE.Mesh(new THREE.BoxGeometry(.25, .25, 1.2), blockMat('iron_block')); arm.position.set(0, 0, -1.3); g.add(arm); if (o.broken) g.rotation.z = .5; return { obj: g }; },
  // folded clothes stack to hold
  mc_clothes(o = {}) { const g = new THREE.Group(); ['#f07a1a', '#f2f2f2', '#2f6fd8'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, .22, .8), new THREE.MeshStandardMaterial({ map: btex('wool:' + c) })); m.position.y = i * .23; g.add(m); }); return { obj: g, hold: { pos: [.6, -.3, .6], rot: [.9, 0, 0] } }; },
  mc_sign(o = {}) { const g = new THREE.Group(); const post = new THREE.Mesh(new THREE.BoxGeometry(.3, 2.4, .3), new THREE.MeshStandardMaterial({ map: btex('log_side') })); post.position.y = 1.2; g.add(post); const board = pixPlane(2.6, 1.5, String(o.text || 'SIGN').split('|'), { bg: '#a2804d', color: '#2a1a0a' }); board.position.set(0, 2.6, .18); g.add(board); const back = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, .3), new THREE.MeshStandardMaterial({ map: btex('planks') })); back.position.set(0, 2.6, 0); g.add(back); return { obj: g }; },
});
void shade;
