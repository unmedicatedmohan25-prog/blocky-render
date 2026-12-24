// Test bench for the demon body: pose + orbit camera + optional close-up target.
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { buildRig, pose, mix, clipReport } from '../js/rig.js';
import { attachKaalBody } from '../js/body_kaal.js';
export const POSES = {
  neutral: {},
  still: { hip: [0, -.02, 0], spine: [6, 0, 0], chest: [8, 0, 0], neck: [6, 0, 0], head: [8, 0, 0], handL: [.33, .84, .08], handR: [-.36, .84, .1], blade: [-.25, -.75, .6], footL: [.13, 0, .05], footR: [-.14, 0, -.06] },
  guard: { handR: [-.08, 1.05, .42], blade: [.15, .8, .6], twoHand: 1, hip: [0, -.12, 0], footL: [.16, 0, .35], footR: [-.16, 0, -.35], chest: [6, 0, 0] },
  sweep: { handR: [-.55, 1.2, .3], blade: [-.9, .1, .35], edge: [.35, 0, .9], hip: [0, -.16, .05], hipRot: [0, -15, 0], spine: [6, -14, 0], chest: [4, -20, 0], handL: [.42, 1.15, -.18], footL: [.2, 0, .38], footR: [-.2, 0, -.36] },
  lunge: { handR: [-.16, 1.2, .62], blade: [.05, .02, 1], hip: [0, -.28, .16], hipRot: [8, 0, 0], spine: [8, 12, 0], chest: [6, 10, 0], handL: [.45, 1.0, -.3], footL: [.12, 0, .62], footR: [-.14, .05, -.62], footRr: [35, -15, 0] },
  overhead: { handR: [-.12, 1.75, .1], blade: [0, .7, -.7], twoHand: 1, hip: [0, -.2, .1], footL: [.16, 0, .5], footR: [-.16, 0, -.45], spine: [-8, 0, 0], chest: [-6, 0, 0] },
  tuck: { pos: [0, 2.0, 0], tilt: [-120, 0, 0], hipRot: [-15, 0, 0], spine: [22, 0, 0], chest: [22, 0, 0], neck: [14, 0, 0], footL: [.13, .62, .36], footR: [-.13, .55, .3], footLr: [35, 0, 0], footRr: [35, 0, 0], kneeL: [.2, .5, 1], kneeR: [-.2, .5, 1], handR: [-.52, 1.15, .3], handL: [.5, 1.05, .28], blade: [-.7, .1, .7] },
  open: { fist: 0, handL: [.45, 1.2, .35], handR: [-.45, 1.1, .3], blade: [-.2, .8, .5], chest: [5, 10, 0] },
};
export default async ({ scene, cam, focus }) => {
  mesh(new THREE.BoxGeometry(20, .2, 12), toon({ color: '#6d6380', rim: 0 }), 0, scene).position.y = -.1;
  const rig = buildRig('kaal'), body = attachKaalBody(rig); scene.add(rig.root, body.group); body.setNumber(9);
  const hd = mesh(new THREE.SphereGeometry(1, 24, 18), toon({ color: '#8b8d99' }), 4, body.headMount); hd.scale.set(.08, .118, .098); hd.position.y = .117;
  mesh(new THREE.BoxGeometry(.012, .045, rig.bladeLen - .1), toon({ color: '#dfe6f5' }), 3, rig.sword).position.z = (rig.bladeLen + .1) / 2; mesh(new THREE.CylinderGeometry(.016, .016, .24, 12), toon({ color: '#6b2a1c' }), 3, rig.sword).rotation.x = Math.PI / 2;
  window.REPORT = {}; const BN = { chest: ['chest', 0, .1, 0], neck: ['neck', 0, 0, 0], handR: ['handR', 0, -.05, 0], handL: ['handL', 0, -.05, 0], hips: ['hips', 0, -.05, 0], footL: ['footL', 0, 0, .05], foreR: ['foreR', 0, -.2, 0], kneeL: ['shinL', 0, -.1, 0], body: ['hips', 0, .02, 0], mid: ['chest', 0, 0, 0] };
  return { view(v) {
    const P = pose({ ...POSES[v.p || 'neutral'], ...(v.o || {}) }); rig.setPose(v.to ? mix(P, pose(POSES[v.to]), v.k) : P); body.update(v.t || 0, V(...(v.vel || [0, 0, 0])));
    const c = rig.at(...BN[v.at || 'body']), a = ((v.az || 0) + (v.o?.yaw || 0)) * Math.PI / 180, e = (v.el ?? 4) * Math.PI / 180, d = v.d || 4.1; if (!v.at) c.y = rig.root.position.y + 1.0;
    cam.fov = v.fov || 32; cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, Math.max(.05, c.y + Math.sin(e) * d), c.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(c); focus(V(0, 1, 0)); Object.assign(post, v.post || {}); window.REPORT[v.label] = clipReport(rig, null, () => 0);
  } };
};
