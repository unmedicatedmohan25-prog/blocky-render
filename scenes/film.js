// The finished film: real fighters, arena, effects and countdown driven by fight.js stateAt(frame).
// view: { f } absolute frame, or { s: shot, u: 0..1 }, or { s, lf: local frame }
import { THREE, V, post, U, clamp, lerp } from '../js/core.js';
import { clipReport } from '../js/rig.js';
import { buildVeer, buildKaal } from '../js/fighters.js';
import { buildArena, applyLight } from '../js/arena.js';
import { FIGHT, stateAt, groundY, lightLine } from '../js/fight.js';
import * as EL from '../js/fx_elements.js';
import * as HT from '../js/fx_hits.js';
import { drawHud } from '../js/hud.js';
const MAKE = { ...HT, waterSlash: EL.waterSlash, lightningArc: EL.lightningArc, fireDragon: EL.fireDragon, lightLine };
const COL = { water: '#3aa0ff', lightning: '#b48cff', fire: '#ff7a2a' }, NOHUD = new Set([1, 2, 18, 26, 30, 31, 32, 33, 34, 35]);
// v3 touch-ups, whole shots only: demon's head set lower on the neck (m) with the camera following (m); fuller moustache where the camera is low
const NECK = { 1: [.025, .018], 10: [.025, 0], 30: [.028, .022], 31: [.042, .034], 35: [.036, 0] }, MO = new Set([7, 13, 18, 22, 23]);
const v3 = a => Array.isArray(a) ? V(...a) : a;
const conv = (o, R) => { const q = { ...o }; for (const k of ['from', 'to', 'center', 'normal', 'pos', 'dir']) if (Array.isArray(q[k])) q[k] = V(...q[k]); if (q.path) q.path = q.path.map(v3); if (q.attach) { const r = R[q.attach === 'kaal' ? 'kaal' : 'veer']; q.attach = r.sword; q.bladeLen = r.bladeLen; } return q; };
// attack names: [shot label, first frame, name]; on screen for about half a second as the attack starts
const ATTACKS = [['9 one line', 1, 'EK REKHA'], ['8 spinning slash', 1, 'JAL CHAKRA'], ['7 low rush', 2, 'UTHTI LEHAR'], ['6 lightning step', 3, 'BIJLI KADAM'], ['4 demon gathers', 11, 'KAAL GARJAN'], ['2 against the moon', 6, 'AGNI MAKARA'], ['0 the last strike', 24, 'AAKHRI SAANS']].map(([l, a, name]) => { const h = FIGHT.shots.find(x => x.label === l); if (!h) throw new Error('no shot ' + l); return { a: h.from + a, name }; });
const END = FIGHT.shots.at(-1), LINES = [[56, 'Jo aakhri saans bachata hai,', 'wo Kaal ban jaata hai.'], [92, 'Jo baant deta hai,', 'wo sab mein zinda rehta hai.']];
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
function text(g, str, x, y, px, track, fill, a, line) { g.save(); g.globalAlpha = a; g.font = `900 ${px}px Ink`; g.letterSpacing = track * px + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (line) { g.lineWidth = px * line; g.strokeStyle = 'rgba(14,5,14,.85)'; g.strokeText(str, x + track * px / 2, y); } g.fillStyle = fill; g.fillText(str, x + track * px / 2, y); g.restore(); }
function titles(g, w, h, fr) {
  for (const q of ATTACKS) { const f = fr - q.a; if (f < 0 || f >= 15) continue; const a = sm(-1, 2, f) * (1 - sm(11, 15, f)); text(g, q.name, w / 2, h * .25, h * .021, lerp(.42, .26, sm(0, 6, f)), '#ffd52e', a, .28); }
  const f = fr - END.from; if (f < 50) return; const v = sm(50, 72, f), G = g.createLinearGradient(0, h * .10, 0, h * .42); G.addColorStop(0, 'rgba(6,8,13,0)'); G.addColorStop(.5, `rgba(6,8,13,${.82 * v})`); G.addColorStop(1, 'rgba(6,8,13,0)'); g.fillStyle = G; g.fillRect(0, h * .10, w, h * .32);
  LINES.forEach(([s, a, b], i) => { const c = i ? '#ffe08a' : '#f6efe2', y = h * (.185 + i * .092); text(g, a, w / 2, y, h * .0245, .03, c, sm(s, s + 14, f), .16); text(g, b, w / 2, y + h * .035, h * .0245, .03, c, sm(s + 9, s + 23, f), .16); });
}
export default async (stage) => {
  const { scene, cam, focus, flash, keyDir } = stage, A = buildArena(); scene.add(A.group); applyLight(stage, U);
  const R = { veer: await buildVeer(), kaal: await buildKaal() }; scene.add(R.veer.group, R.kaal.group);
  // soft fill on the fighters only: lift their shadow side, the bridge keeps its own light
  for (const [f, g] of [[R.veer, 1.4], [R.kaal, 1.7]]) { const done = new Set(); f.group.traverse(o => { for (const m of [].concat(o.material || [])) if (m.userData?.uShade && !done.has(m)) { done.add(m); m.userData.uShade.value.multiplyScalar(g); } }); }
  // one light story: the moon behind them casts the shadows, a soft sky bounce from the camera side shapes the faces
  const { key } = stage; keyDir.set(-3.4, 6.2, -5.2); key.color.set('#ff9d86'); key.intensity = 5.2; stage.hemi.color.set('#8ea3c9'); stage.hemi.groundColor.set('#3a3134'); stage.hemi.intensity = .7; U.rim.value.set('#ff6a4c'); U.rimAmt.value = .8; Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); key.shadow.camera.updateProjectionMatrix();
  const fill = new THREE.DirectionalLight('#ffe6d2', 1.35); scene.add(fill, fill.target);
  // contact shadows: dark soft pools under each foot and under the body, fading as they leave the ground
  const ct = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.96)'); r.addColorStop(.62, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const pool = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0d0620', map: ct, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return m; };
  const pools = { veer: [pool(), pool(), pool()], kaal: [pool(), pool(), pool()] };
  function contact(k, vis) {
    const f = R[k]; ['footL', 'footR', 'hips'].forEach((n, i) => {
      const m = pools[k][i], q = i < 2 ? f.at(n, 0, 0, .06) : f.at(n), y = vis ? A.groundY(q.x, q.z, q.y) : -60, h = q.y - y - (i < 2 ? .06 : 0), a = i < 2 ? .97 * clamp(1 - h / .35) : .72 * clamp(1.25 - h / 2.2);
      m.visible = y > -50 && a > .02; if (!m.visible) return; m.position.set(q.x, y + .006, q.z); m.material.opacity = a; const e = 1 + h * (i < 2 ? 1.5 : .25);
      if (i < 2) { const d = f.at(n, 0, 0, 1).sub(f.at(n)); m.rotation.y = Math.atan2(d.x, d.z); m.scale.set(.34 * e, 1, .56 * e); } else m.scale.set(1.4 * e, 1, 1.2 * e);
    });
  }
  // the neck number sits on whichever side faces the camera, fixed for the whole shot
  const sides = {}, sideOf = i => sides[i] ??= (() => { const h = FIGHT.shots[i], m = stateAt((h.from + h.to) >> 1), y = m.veer.yaw * Math.PI / 180, d = V(...m.cam.pos).sub(V(...m.veer.pos)); return d.x * Math.cos(y) - d.z * Math.sin(y) > 0 ? 'L' : 'R'; })();
  const live = new Map(); window.REPORT = {};
  function show(fr, tag) {
    const s = stateAt(fr), t = fr / FIGHT.fps;
    A.update(t, s.arena);
    for (const [k, vis, ex, vel] of [['veer', s.visV, s.exprV, s.velV], ['kaal', s.visK, s.exprK, s.velK]]) {
      const f = R[k]; f.group.visible = vis; if (k === 'kaal') f.drop = NECK[s.shot]?.[0] || 0; f.setPose(s[k]); if (!vis) continue; f.setExpr(k === 'veer' && MO.has(s.shot) ? { ...ex, mo: 1 } : ex);
      if (k === 'veer') { f.setNumber(s.infinity > .5 ? '\u221e' : s.breath, sideOf(s.shot)); f.setStreak(clamp(.35 + (9 - s.breath) * .075)); f.update(t, V(...vel), s.element, s.elementAmt); }
      else { f.setNumber(9); f.setMask(s.mask.shatter >= 1 ? null : s.mask); f.update(t, V(...vel)); }
    }
    scene.updateMatrixWorld(true); // blade-attached effects read the sword
    for (const l of live.values()) l.group.visible = false;
    let light = null;
    for (const e of s.fx) { let l = live.get(e.id); if (!l) { if (live.size > 40) { const [k0, l0] = live.entries().next().value; scene.remove(l0.group); l0.group.traverse(o => o.geometry?.dispose()); live.delete(k0); } l = MAKE[e.type](conv(e.opts, R)); scene.add(l.group); live.set(e.id, l); } l.group.visible = true; l.update(e.k, t); if (l.light?.power > (light?.power || 0)) light = l.light; }
    const dn = NECK[s.shot]?.[1] || 0, c = dn ? { ...s.cam, pos: [s.cam.pos[0], s.cam.pos[1] - dn, s.cam.pos[2]], look: [s.cam.look[0], s.cam.look[1] - dn, s.cam.look[2]] } : s.cam; cam.fov = c.fov; cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll * Math.PI / 180);
    const d = V(...c.pos).sub(V(...c.look)); if (d.lengthSq() < .01) d.set(0, 0, 1); d.normalize().applyAxisAngle(V(0, 1, 0), .95); fill.target.position.set(...c.look); fill.position.set(...c.look).addScaledVector(d, 8).add(V(0, 3.5, 0));
    contact('veer', s.visV); contact('kaal', s.visK);
    const p = V(...(s.visV ? s.veer.pos : s.kaal.pos)); if (s.visV && s.visK) p.lerp(V(...s.kaal.pos), .5); if (s.visV || s.visK) focus(p.add(V(0, 1, 0)));
    flash.intensity = 0; if (light) { flash.color.set(light.color); flash.position.copy(light.pos); flash.intensity = Math.min(1.1, light.power * .7); } else if (s.element && s.visV) { flash.color.set(COL[s.element]); flash.position.copy(R.veer.sword.localToWorld(V(0, 0, .55))); flash.intensity = s.elementAmt * .25; }
    { const eye = V(...c.pos), a = s.visV ? R.veer.at('head') : null, b = s.visK ? R.kaal.at('head') : null, look = V(...c.look), z = p => p.clone().applyMatrix4(cam.matrixWorldInverse).z * -1; cam.updateMatrixWorld(); const zs = [a, b].filter(Boolean).map(z).filter(q => q > .15).sort((x, y) => x - y); const near = zs.length ? (zs.length > 1 && zs[1] - zs[0] < 1.6 ? (zs[0] + zs[1]) / 2 : a && z(a) > .15 && Math.abs(z(a) - z(look)) < 1.5 * Math.abs((b ? z(b) : 99) - z(look)) + .3 ? z(a) : b ? z(b) : zs[0]) : eye.distanceTo(look); post.focus = Math.max(.2, near); }
    Object.assign(post, s.post);
    post.lines = 0; if (post.impact) { post.impact = 0; if (!s.white) { post.exposure *= post.invert ? 1.45 : 1.2; post.bloom *= 1.5; } } // film version: no speed lines or black-and-white panels, just the light of the hit
    if (tag) window.REPORT[tag] = s.visV || s.visK ? clipReport(s.visV ? R.veer : R.kaal, s.visV && s.visK ? R.kaal : null, groundY(s)) : [];
    return (g, w, h) => { titles(g, w, h, fr);
      if (s.infinity > .01 && s.white) return drawHud(g, w, h, { infinity: true, k: s.infinity, x: .5, y: .45, size: .2, label: '', t });
      if (s.infinity > .5 || NOHUD.has(s.shot)) return; drawHud(g, w, h, { n: s.breath, k: s.breathPop, x: s.shot === 25 ? .84 : .5, y: s.shot === 25 ? .62 : .125, t });
    };
  }
  // how far things travel on screen (px at 1920 high) while the shutter is open: decides the number of blur samples
  function motion(i, sh) {
    const h = FIGHT.shots.find(q => i >= q.from && i < q.to), fs = [-.5, .5].map(k => Math.min(h.to - 1, Math.max(h.from, i + k * sh))), W = []; let fx = 0;
    const P = fs.map((f, j) => { show(f); scene.updateMatrixWorld(true); const s = stateAt(f), o = []; fx = Math.max(fx, s.fx.length); if (!j) { const d = V(...s.cam.look).sub(V(...s.cam.pos)); for (const m of [.8, 1, 2.5]) W.push(V(...s.cam.pos).addScaledVector(d, m)); }
      for (const p of W) o.push([p.clone(), 1]); for (const [k, v] of [['veer', s.visV], ['kaal', s.visK]]) for (const n of ['head', 'hips', 'handL', 'handR', 'footL', 'footR', 'tip']) o.push([v ? n === 'tip' ? R[k].sword.localToWorld(V(0, 0, R[k].bladeLen || .9)) : R[k].at(n) : null, n === 'tip' ? .8 : 1]);
      cam.aspect = 9 / 16; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); return o.map(([p, w]) => { if (!p) return null; const z = -p.clone().applyMatrix4(cam.matrixWorldInverse).z; if (z < .1) return null; p.project(cam); return Math.abs(p.x) > 1.3 || Math.abs(p.y) > 1.3 ? null : [p.x * 540 * w, p.y * 960 * w]; }); });
    let m = fx ? 60 : 0; P[0].forEach((a, j) => { const b = P[1][j]; if (a && b) m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }); return m;
  }
  return { motion, frame: i => show(i), range: i => { const h = FIGHT.shots.find(q => i >= q.from && i < q.to); return [h.from, h.to]; }, view(v) { const sh = v.s === undefined ? null : FIGHT.shots[v.s], n = sh && sh.to - sh.from, fr = sh ? sh.from + (v.lf ?? Math.min(n - 1, Math.round(v.u * (n - 1)))) : v.f; v.label ??= sh ? `${v.s}.${fr - sh.from} ${sh.label}` : 'f' + fr; return show(fr, v.label); } };
};
