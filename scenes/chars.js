// Character sheet stage for the assembled fighters. view: {who, pose, p, az, el, dist, y, on, expr, el­em}
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { pose, clipReport } from '../js/rig.js';
import { buildVeer, buildKaal } from '../js/fighters.js';
import { POSES } from './bodyveer.js';
export default async ({ scene, cam, focus, keyDir }) => {
  mesh(new THREE.BoxGeometry(20, .2, 20), toon({ color: '#5d5478', rim: 0 }), 0, scene).position.y = -.1; window.REPORT = {};
  const F = { veer: await buildVeer() }; try { F.kaal = await buildKaal(); } catch (e) { if (!/Failed to fetch/.test(e)) throw e; }
  for (const f of Object.values(F)) scene.add(f.group);
  return { view(v) {
    const f = F[v.who || 'veer']; for (const g of Object.values(F)) g.group.visible = g === f;
    f.setPose(pose({ ...(POSES[v.pose || 'neutral']), ...(v.p || {}) })); f.setExpr({ brow: -.6, eye: 1, mouth: 'closed', gaze: [0, 0], glow: 0, tears: 0, ...(v.expr || {}) }); f.setNumber(v.n ?? 9); f.setStreak(v.streak ?? .5); f.setMask(v.mask === undefined ? { eye: 1 } : v.mask);
    f.update(v.t || 0, V(...(v.vel || [0, 0, 0])), v.elem || null, v.elem ? 1 : 0);
    const a = (v.az || 0) * Math.PI / 180, e = (v.el ?? 4) * Math.PI / 180, c = v.on ? f.at(...[].concat(v.on)) : V(0, v.y ?? .95, 0), d = v.dist || 3.3; cam.fov = v.fov || 36;
    cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(c);
    keyDir.set(Math.sin(a - .7) * 6, 8, Math.cos(a - .7) * 6); focus(V(0, 1, 0)); Object.assign(post, v.post || {}); window.REPORT[v.label] = clipReport(f, null, () => 0);
  } };
};
