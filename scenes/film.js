// The finished film: real fighters, arena, effects and countdown driven by fight.js stateAt(frame).
// view: { f } absolute frame, or { s: shot, u: 0..1 }, or { s, lf: local frame }
import { V, post, U, clamp } from '../js/core.js';
import { clipReport } from '../js/rig.js';
import { buildVeer, buildKaal } from '../js/fighters.js';
import { buildArena, applyLight, LIGHT } from '../js/arena.js';
import { FIGHT, stateAt, groundY, lightLine } from '../js/fight.js';
import * as EL from '../js/fx_elements.js';
import * as HT from '../js/fx_hits.js';
import { drawHud } from '../js/hud.js';
const MAKE = { ...HT, waterSlash: EL.waterSlash, lightningArc: EL.lightningArc, fireDragon: EL.fireDragon, lightLine };
const COL = { water: '#3aa0ff', lightning: '#b48cff', fire: '#ff7a2a' }, NOHUD = new Set([1, 2, 18, 30, 31, 32, 33]);
const v3 = a => Array.isArray(a) ? V(...a) : a;
const conv = (o, R) => { const q = { ...o }; for (const k of ['from', 'to', 'center', 'normal', 'pos', 'dir']) if (Array.isArray(q[k])) q[k] = V(...q[k]); if (q.path) q.path = q.path.map(v3); if (q.attach) { const r = R[q.attach === 'kaal' ? 'kaal' : 'veer']; q.attach = r.sword; q.bladeLen = r.bladeLen; } return q; };
export default async (stage) => {
  const { scene, cam, focus, flash, keyDir } = stage, A = buildArena(); scene.add(A.group); applyLight(stage, U);
  const R = { veer: await buildVeer(), kaal: await buildKaal() }; scene.add(R.veer.group, R.kaal.group);
  // soft fill on the fighters only: lift their shadow side, the bridge keeps its own light
  for (const [f, g] of [[R.veer, 1.75], [R.kaal, 1.45]]) { const done = new Set(); f.group.traverse(o => { for (const m of [].concat(o.material || [])) if (m.userData?.uShade && !done.has(m)) { done.add(m); m.userData.uShade.value.multiplyScalar(g); } }); }
  const live = new Map(); window.REPORT = {};
  function show(fr, tag) {
    const s = stateAt(fr), t = fr / FIGHT.fps;
    A.update(t, s.arena);
    for (const [k, vis, ex, vel] of [['veer', s.visV, s.exprV, s.velV], ['kaal', s.visK, s.exprK, s.velK]]) {
      const f = R[k]; f.group.visible = vis; f.setPose(s[k]); if (!vis) continue; f.setExpr(ex);
      if (k === 'veer') { f.setNumber(s.infinity > .5 ? Infinity : s.breath); f.setStreak(clamp(.35 + (9 - s.breath) * .075)); f.update(t, V(...vel), s.element, s.elementAmt); }
      else { f.setNumber(9); f.setMask(s.mask.shatter >= 1 ? null : s.mask); f.update(t, V(...vel)); }
    }
    scene.updateMatrixWorld(true); // blade-attached effects read the sword
    for (const l of live.values()) l.group.visible = false;
    let light = null;
    for (const e of s.fx) { let l = live.get(e.id); if (!l) { if (live.size > 40) { const [k0, l0] = live.entries().next().value; scene.remove(l0.group); l0.group.traverse(o => o.geometry?.dispose()); live.delete(k0); } l = MAKE[e.type](conv(e.opts, R)); scene.add(l.group); live.set(e.id, l); } l.group.visible = true; l.update(e.k, t); if (l.light?.power > (light?.power || 0)) light = l.light; }
    const c = s.cam; cam.fov = c.fov; cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll * Math.PI / 180);
    // key light leans towards the camera side so faces are lit in every shot
    const d = V(c.pos[0] - c.look[0], 0, c.pos[2] - c.look[2]); if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize().applyAxisAngle(V(0, 1, 0), -.65).multiplyScalar(7); keyDir.set(d.x, 6.5, d.z).lerp(LIGHT.keyDir, .25);
    const p = V(...(s.visV ? s.veer.pos : s.kaal.pos)); if (s.visV && s.visK) p.lerp(V(...s.kaal.pos), .5); if (s.visV || s.visK) focus(p.add(V(0, 1, 0)));
    flash.intensity = 0; if (light) { flash.color.set(light.color); flash.position.copy(light.pos); flash.intensity = Math.min(5, 2.5 * light.power); } else if (s.element && s.visV) { flash.color.set(COL[s.element]); flash.position.copy(R.veer.sword.localToWorld(V(0, 0, .55))); flash.intensity = 1.3 * s.elementAmt; }
    Object.assign(post, s.post);
    if (tag) window.REPORT[tag] = s.visV || s.visK ? clipReport(s.visV ? R.veer : R.kaal, s.visV && s.visK ? R.kaal : null, groundY(s)) : [];
    return (g, w, h) => {
      if (s.infinity > .01 && s.white) return drawHud(g, w, h, { infinity: true, k: s.infinity, x: .5, y: .45, size: .2, label: '', t });
      if (s.infinity > .5 || NOHUD.has(s.shot)) return; drawHud(g, w, h, { n: s.breath, k: s.breathPop, x: .19, y: .205, size: .12, t });
    };
  }
  return { frame: i => show(i), view(v) { const sh = v.s === undefined ? null : FIGHT.shots[v.s], n = sh && sh.to - sh.from, fr = sh ? sh.from + (v.lf ?? Math.min(n - 1, Math.round(v.u * (n - 1)))) : v.f; v.label ??= sh ? `${v.s}.${fr - sh.from} ${sh.label}` : 'f' + fr; return show(fr, v.label); } };
};
