// node clipcheck.mjs --solve [shot,shot]   re-bakes js/fight_fix.js (elbow swivel and free-hand clearance, one smooth path per shot); run it after changing any pose.
// node clipcheck.mjs [shot,shot]   Plain-Node audit of the whole duel at half-frame steps (no rendering). Exit code 1 if anything is found.
import { registerHooks } from 'node:module'; import { pathToFileURL } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = import.meta.dirname, url = f => pathToFileURL(path.join(ROOT, f)).href;
registerHooks({ resolve: (s, c, n) => s === 'three' ? { url: url('vendor/three.module.js'), format: 'module', shortCircuit: true } : n(s, c), load: (u, c, n) => u.startsWith('file:') && u.endsWith('.js') ? { format: 'module', source: fs.readFileSync(new URL(u)), shortCircuit: true } : n(u, c) });
if (!fs.existsSync(path.join(ROOT, 'js/fight_fix.js'))) fs.writeFileSync(path.join(ROOT, 'js/fight_fix.js'), 'export const FIX = {};\n');
const solve = process.argv.includes('--solve'), argv = process.argv.slice(2).filter(a => a !== '--solve'), { FIX } = await import(url('js/fight_fix.js'));
const { FIGHT, stateAt, groundY, setFix } = await import(url('js/fight.js')), { buildRig, clipReport, segDist } = await import(url('js/rig.js')), { V, THREE } = await import(url('js/core.js'));
const only = argv[0] ? argv[0].split(',').map(Number) : null, SUB = 2, t0 = Date.now();
const R = { veer: buildRig('veer'), kaal: buildRig('kaal') }, found = new Map(), add = (st, what, v) => { const k = `${String(st.shot).padStart(2)} ${st.label} | ${what}`; let e = found.get(k); if (!e) found.set(k, e = { n: 0, max: 0, f: [] }); e.n++; if (Math.abs(v) >= e.max) { e.max = Math.abs(v); e.at = st.f; } e.f.push(st.f); };
if (solve) { // per frame: score every elbow swivel x free-hand push, then the smoothest cheap path through the shot (Viterbi)
  setFix(false); const TH = [-150, -120, -90, -70, -50, -35, -20, -10, 0, 10, 20, 35, 50, 70, 90, 120, 150], PU = [0, .07, .14, .22, .3];
  for (const sh of FIGHT.shots) { if (only && !only.includes(sh.i)) continue; const out = {};
    for (const [w, kind, vis] of [['V', 'veer', 'visV'], ['K', 'kaal', 'visK']]) {
      const r = R[kind], S = r.S, table = []; if (!stateAt(sh.from)[vis]) continue;
      const rows = { L: [], R: [] };
      for (let f = 0; f <= sh.to - sh.from; f++) { const p = stateAt(Math.min(sh.to - .01, sh.from + f))[w === 'V' ? 'veer' : 'kaal'];
        for (const s of 'LR') { r.setPose(p); const inv = r.root.quaternion.clone().invert(), sho = r.at('upper' + s), ax = r.at('hand' + s).sub(sho).normalize().applyQuaternion(inv), free = s === 'L' ? 1 - p.twoHand : 0, h = V(...p.handL), dir = V(Math.max(h.x, .1) * 1.2, .1, Math.max(.2, h.z + .1)).normalize(), row = [];
          for (const pu of free > .5 ? PU : [0]) for (const th of TH) {
            const e = V(...p['elbow' + s]).normalize().applyAxisAngle(ax, th * Math.PI / 180), off = s === 'L' ? dir.clone().multiplyScalar(pu) : V(), q = { ...p, ['elbow' + s]: e.toArray() }; if (s === 'L') q.handL = h.clone().add(off).toArray();
            r.setPose(q); let c = Math.abs(th) * .0006 + pu * .5; const cs = r.capsules(), arm = cs.filter(k => ['upper' + s, 'fore' + s, 'hand' + s].includes(k.n)), rest = cs.filter(k => !/upper|fore|hand/.test(k.n) || !k.n.endsWith(s)), two = p.twoHand > .5;
            for (const a of arm) { for (const k of rest) { const A = a.n.slice(0, -1), K = k.n.replace(/[LR]$/, ''); if (A === 'upper' && /chest|neck|belly/.test(K)) continue; if (two && /fore|hand/.test(A) && /fore|hand/.test(K)) continue; const g = a.r + k.r - segDist(a.a, a.b, k.a, k.b); const m = K === 'head' ? .055 : A === 'hand' ? .02 : .035; if (g > -m) c += (g + m) * 6; if (g > -.01) c += (g + .012) * 30; } if (s === 'L') { const b = r.blade(), g = a.r + b.r - segDist(a.a, a.b, b.a, b.b); if (!a.n.startsWith('hand') && g > -.01) c += (g + .012) * 30; } }
            const el = r.at('upper' + s).sub(r.at('fore' + s)).angleTo(r.at('hand' + s).sub(r.at('fore' + s))) * 180 / Math.PI; if (el < 40) c += (40 - el) * .2; const wr = V(0, 0, 1).applyQuaternion(r.b['hand' + s].getWorldQuaternion(r.root.quaternion.clone())); void wr;
            row.push({ c, e, off }); }
          rows[s].push(row); } }
      for (const s of 'LR') { const D = rows[s], cost = [D[0].map(x => x.c)], from = [];
        for (let f = 1; f < D.length; f++) { cost.push([]); from.push([]); D[f].forEach((x, i) => { let best = 1e9, bi = 0; D[f - 1].forEach((y, j) => { const t = cost[f - 1][j] + x.e.distanceTo(y.e) ** 2 * .5 + x.off.distanceTo(y.off) ** 2 * 12; if (t < best) { best = t; bi = j; } }); cost[f][i] = best + x.c; from[f - 1][i] = bi; }); }
        let i = cost.at(-1).indexOf(Math.min(...cost.at(-1))); const path = [i]; for (let f = D.length - 1; f > 0; f--) path.unshift(i = from[f - 1][i]);
        const pick = path.map((i, f) => D[f][i]), sm = (f, g) => { const a = pick[Math.max(0, f - 1)], b = pick[f], c = pick[Math.min(pick.length - 1, f + 1)]; return g(a).clone().addScaledVector(g(b), 2).add(g(c)).multiplyScalar(.25); };
        pick.forEach((x, f) => { const e = sm(f, y => y.e), o = sm(f, y => y.off); (table[f] ??= []); if (s === 'L') { table[f].push(...e.toArray()); table[f].off = o.toArray(); } else table[f].push(...e.toArray(), ...table[f].off); }); }
      out[w] = table.map(t => [...t].map(x => +x.toFixed(3))); }
    FIX[sh.label] = out; }
  fs.writeFileSync(path.join(ROOT, 'js/fight_fix.js'), '// Baked by clipcheck.mjs --solve. Per shot and frame: elbow poles L, R and the free-hand offset. Do not edit by hand.\nexport const FIX = {\n' + FIGHT.shots.filter(s => FIX[s.label]).map(s => JSON.stringify(s.label) + ':' + JSON.stringify(FIX[s.label])).join(',\n') + '\n};\n'); setFix(true); console.log('solved in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
// the real arena decides where the ground is (a tiny canvas shim is enough to build it in Node)
const nop = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 2048 * 2048) : nop, apply: () => nop, set: () => true }); globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => nop, style: {} }), createElementNS: () => ({ style: {}, addEventListener() { } }) };
const { buildArena, stonePos } = await import(url('js/arena.js')), ARENA = buildArena(); FIGHT.stones.forEach((q, i) => { const p = stonePos(i, { stones: 1 }); if (Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) > .001) throw new Error('stone table differs from arena.js'); });
let prev = null, frames = 0, skid = 0;
const side = (a, b) => { const n = a.b.clone().sub(a.a).cross(b.b.clone().sub(b.a)); return n.length() < 1e-5 ? 0 : b.a.clone().sub(a.a).dot(n.normalize()); }; // which side of blade A is blade B on
for (let q = 0; q < FIGHT.frames * SUB; q++) {
  const st = stateAt(q / SUB); if (only && !only.includes(st.shot)) continue; if (st.shot !== prev?.st.shot) prev = null; frames++;
  R.veer.setPose(st.veer); R.kaal.setPose(st.kaal); const A = st.visV ? R.veer : null, B = st.visK ? R.kaal : null, cur = { st, foot: {} }, cam = V(...st.cam.pos), cam2 = cam.clone().add(V(0, .001, 0)); ARENA.update(q / SUB / 30, st.arena); const GY = (x, z) => ARENA.groundY(x, z);
  for (const [who, p] of [['camera', cam], ['veer', A && V(...st.veer.pos)], ['kaal', B && V(...st.kaal.pos)]]) if (p && p.z < -2.3 && p.z > -3.8 && p.y < 5 && p.y > -1) add(st, who + ' inside the back parapet / bell posts', p.z); if (st.arena.broken > 0 && st.arena.stones < .01) for (const f of [A, B].filter(Boolean)) for (const s of 'LR') { const w = f.at('toe' + s); if (w.x > .94 && w.x < 3.56) add(st, f.kind + ' stands on the opening chasm', w.x); }
  for (const [w, d] of clipReport(A, B, GY)) add(st, w, d);
  for (const r of [A, B].filter(Boolean)) {
    const p = r.pose, S = r.S, ang = (a, b, c) => r.at(a).sub(r.at(b)).angleTo(r.at(c).sub(r.at(b))) * 180 / Math.PI;
    for (const s of 'LR') {
      const el = ang('upper' + s, 'fore' + s, 'hand' + s), kn = ang('thigh' + s, 'shin' + s, 'foot' + s); if (el < 32) add(st, `${r.kind} elbow${s} over-bent`, el); if (kn < 34) add(st, `${r.kind} knee${s} over-bent`, kn);
      const want = r.root.localToWorld(V(p['foot' + s][0], p['foot' + s][1] + r.d.ankle / S, p['foot' + s][2]).multiplyScalar(S)), at = r.at('foot' + s), miss = want.distanceTo(at); if (miss > .03) add(st, `${r.kind} foot${s} out of reach`, miss);
      const planted = at.y < r.d.ankle + .025, o = prev?.foot[r.kind + s]; cur.foot[r.kind + s] = { at, planted }; if (o?.planted && planted) { const m = Math.hypot(at.x - o.at.x, at.z - o.at.z); if (m > .012) { if (p.sliding) skid++; else add(st, `${r.kind} foot${s} slides`, m); } }
    }
    const m = r.root.localToWorld(V(...p.handR).multiplyScalar(S)).distanceTo(r.at('handR')); if (m > .05) add(st, `${r.kind} handR out of reach`, m);
    for (const c of r.capsules()) { const d = segDist(cam, cam2, c.a, c.b) - c.r; if (d < .28) add(st, `camera ${d < 0 ? 'INSIDE' : 'close to'} ${r.kind} ${c.n}`, d); }
    for (const s of 'LR') { const h = r.capsules(), u = h.find(k => k.n === 'upper' + s), H = h.find(k => k.n === 'head'), g = segDist(u.a, u.b, H.a, H.b) - u.r - H.r; if (g < .03) add(st, `${r.kind} upper${s} brushes the head`, .05 - g); }
    const b = r.blade(), d = segDist(cam, cam2, b.a, b.b); if (d < .22) add(st, `camera close to ${r.kind} blade`, d);
  }
  for (const e of st.fx) { // solid effects keep clear of the bodies
    const near = (q, m, what) => { for (const r of [A, B].filter(Boolean)) for (const c of r.capsules()) { const d = segDist(q, q.clone().add(V(0, .001, 0)), c.a, c.b) - c.r; if (d < m) add(st, `${what} ${d.toFixed(2)} m from ${r.kind} ${c.n}`.replace(/ [-.\d]+ m from/, ' too near'), m - d); } };
    if (e.type === 'fireDragon' && e.k < .86) { const cv = new THREE.CatmullRomCurve3(e.opts.path.map(q => V(...q)), false, 'centripetal'), y = e.k / .86, s = cv.getLength() * (y * .82 + .18 * y * y), L = 6.2 * e.opts.scale; for (let d = 0; d < Math.min(L, s); d += .3) near(cv.getPointAt(Math.min(1, (s - d) / cv.getLength())), 1, 'dragon'); }
    if (e.type === 'waterSlash' && e.opts.wave && e.k > .03) { const o = e.opts, k = e.k, S0 = o.height * (.1 + .9 * (1 - (1 - Math.min(1, k / .34)) ** 2)) * (1 - .45 * Math.max(0, (k - .68) / .32)), x = o.center[0] + o.dir[0] * (o.radius * .5 + o.travel * (1 - (1 - k) ** 1.5)); if (B) for (const c of [...B.capsules(), B.blade()]) for (const p of [c.a, c.b]) { const f = (p.x - x) * o.dir[0]; if (f > -.45 * S0 - c.r && f < .75 * S0 + c.r && p.y - c.r < S0 * .97) add(st, 'wave touches kaal ' + c.n, S0 * .97 - p.y + c.r); } }
  }
  if (st.arena.stones > .9) for (const [i, [x, y, z, rad]] of FIGHT.stones.entries()) { // hanging stones: 0.45 m thick discs
    for (const r of [A, B].filter(Boolean)) for (const c of [...r.capsules(), r.blade()]) for (let t = 0; t <= 1; t += .25) { const p = c.a.clone().lerp(c.b, t), h = Math.hypot(p.x - x, p.z - z), e = c.n.startsWith('foot') ? .03 : c.r, d = Math.min(y - (p.y - e), p.y + e - (y - .45), rad + e - h); if (d > .035) add(st, `${r.kind} ${c.n} in stone ${i}`, d); }
    if (A) for (let t = .03; t < .97; t += .03) { const p = cam.clone().lerp(A.at('chest'), t); if (Math.hypot(p.x - x, p.z - z) < rad && p.y < y && p.y > y - .45) { add(st, `stone ${i} hides veer`, 1); break; } }
  }
  if (cam.y < GY(cam.x, cam.z) + .08) add(st, 'camera under the floor', cam.y);
  if (A && B) { const a = A.blade(), b = B.blade(); cur.d = segDist(a.a, a.b, b.a, b.b); cur.sd = side(a, b); if (!st.clash && cur.d < .024 && !prev?.st.clash) add(st, 'blades touch outside a clash', cur.d); if (st.clash && cur.d > .06) add(st, 'clash without contact', cur.d);
    if (prev && Math.sign(prev.sd) !== Math.sign(cur.sd) && cur.d < .4 && !(st.clash && prev.st.clash)) { let m = 1; for (let i = 0; i <= 12; i++) { const x = stateAt((q - 1 + i / 12) / SUB); R.veer.setPose(x.veer); R.kaal.setPose(x.kaal); const a = R.veer.blade(), b = R.kaal.blade(); m = Math.min(m, segDist(a.a, a.b, b.a, b.b)); } if (m < (st.clash || prev.st.clash ? .014 : .024)) add(st, 'blades pass through each other', m); }
    for (const s of 'LR') for (const c of R.veer.capsules()) { const h = R.kaal.capsules().find(k => k.n === 'hand' + s), g = segDist(h.a, h.b, c.a, c.b) - h.r - c.r; if (g < .07) add(st, `kaal claws ${s} close to veer ${c.n}`, .07 - g); } }
  prev = cur;
}
for (const [k, e] of [...found].sort()) console.log(`${k}  x${e.n} max ${e.max.toFixed(3)} @f${e.at} [${e.f[0]}..${e.f.at(-1)}]`);
console.log(`${FIGHT.shots.length} shots, ${FIGHT.frames} frames (${(FIGHT.frames / FIGHT.fps).toFixed(1)} s), ${frames} half-frame samples, ${skid} deliberate skid/dash foot samples, ${found.size} kinds of problem, ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exitCode = found.size ? 1 : 0;
