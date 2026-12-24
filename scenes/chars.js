// Character sheet stage for the assembled fighters. view: {who, pose, p, az, el, dist, y, on, expr, el­em}
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { pose, clipReport } from '../js/rig.js';
import { buildVeer, buildKaal } from '../js/fighters.js';
import { POSES } from './bodyveer.js';
import { buildArena, applyLight } from '../js/arena.js';
export default async (stage) => {
  const { scene, cam, focus, keyDir } = stage; const floor = mesh(new THREE.BoxGeometry(20, .2, 20), toon({ color: '#5d5478', rim: 0 }), 0, scene); floor.position.y = -.1; window.REPORT = {};
  const F = { veer: await buildVeer() }; try { F.kaal = await buildKaal(); } catch (e) { if (!/Failed to fetch/.test(e)) throw e; }
  for (const f of Object.values(F)) scene.add(f.group);
  let A = null;
  return { view(v) {
    if (v.duo) { // both fighters on the real bridge
      if (!A) { A = buildArena(); scene.add(A.group); applyLight(stage, stage.core.U); } A.update(v.t || 0, { broken: 0, stones: 0, dark: 0, village: 'numbers' }); floor.visible = false;
      const g = v.gap || 1.35; F.veer.group.visible = F.kaal.group.visible = true;
      F.veer.setPose(pose({ ...POSES[v.pose || 'neutral'], pos: [-g, 0, 0], yaw: 90, ...(v.p || {}) })); F.kaal.setPose(pose({ pos: [g, 0, 0], yaw: -90, ...(v.pk || {}) }));
      F.veer.setExpr({ brow: -.8, eye: 1, mouth: 'closed', gaze: [0, 0], ...(v.expr || {}) }); F.veer.setNumber(9); F.veer.setStreak(.5); F.kaal.setMask({ eye: 1.3 }); F.kaal.setNumber(9); F.veer.update(v.t || 0, V(), v.elem || null, 1); F.kaal.update(v.t || 0, V());
      cam.fov = v.fov || 40; cam.position.set(...v.cam); cam.lookAt(...v.look); focus(V(0, 1, 0)); Object.assign(post, v.post || {}); window.REPORT[v.label] = clipReport(F.veer, F.kaal, () => 0); return;
    }
    const f = F[v.who || 'veer']; for (const g of Object.values(F)) g.group.visible = g === f;
    f.setPose(pose({ ...(POSES[v.pose || 'neutral']), ...(v.p || {}) })); f.setExpr({ brow: -.6, eye: 1, mouth: 'closed', gaze: [0, 0], glow: 0, tears: 0, ...(v.expr || {}) }); f.setNumber(v.n ?? 9); f.setStreak(v.streak ?? .5); f.setMask(v.mask === undefined ? { eye: 1 } : v.mask);
    f.update(v.t || 0, V(...(v.vel || [0, 0, 0])), v.elem || null, v.elem ? 1 : 0);
    const a = (v.az || 0) * Math.PI / 180, e = (v.el ?? 4) * Math.PI / 180, c = v.on ? f.at(...[].concat(v.on)) : V(0, v.y ?? .95, 0), d = v.dist || 3.3; cam.fov = v.fov || 36;
    cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(c);
    keyDir.set(Math.sin(a - .7) * 6, 8, Math.cos(a - .7) * 6); focus(V(0, 1, 0)); Object.assign(post, v.post || {}); window.REPORT[v.label] = clipReport(f, null, () => 0);
  } };
};
