// Test stage for Veer's body: named poses, orbit camera, grey head for scale.
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { buildRig, pose, clipReport } from '../js/rig.js';
import { attachVeerBody } from '../js/body_veer.js';
export const POSES = {
  neutral: {},
  guard: { handR: [-.06, 1.06, .40], blade: [.12, .75, .62], twoHand: 1, hip: [0, -.1, 0], footL: [.15, 0, .30], footR: [-.16, 0, -.30], footRr: [0, -40, 0], chest: [4, -14, 0], head: [0, 12, 0], elbowL: [.8, -.6, -.3], elbowR: [-.8, -.6, -.3] },
  lunge: { hip: [0, -.34, .12], hipRot: [8, 0, 0], footL: [.14, 0, .62], footR: [-.16, .06, -.62], footRr: [38, -20, 0], kneeR: [-.25, -.2, 1], chest: [14, 22, 0], spine: [6, 8, 0], head: [-14, -20, 0], handR: [-.12, 1.02, .62], blade: [0, .05, 1], handL: [.42, 1.05, -.30], elbowL: [.6, -.4, -.6] },
  overhead: { handR: [-.08, 1.86, .10], blade: [0, .55, -.83], twoHand: 1, hip: [0, -.12, .04], footL: [.16, 0, .34], footR: [-.16, 0, -.34], chest: [-12, 0, 0], head: [6, 0, 0], elbowL: [1, .2, .6], elbowR: [-1, .2, .6] },
  spin: { yaw: 0, tilt: [0, 0, -8], hip: [0, -.14, 0], hipRot: [0, -28, 0], spine: [0, -18, 0], chest: [6, -26, 6], head: [0, 40, 0], footL: [.10, 0, .30], footR: [-.24, .05, -.20], footRr: [25, -60, 0], handR: [-.62, 1.12, .12], blade: [-.8, 0, -.55], handL: [.34, 1.22, .34], elbowL: [.7, -.5, -.4] },
  run: { hip: [0, -.06, .04], hipRot: [14, 0, 0], spine: [8, 0, 0], chest: [8, 12, 0], head: [-18, -8, 0], footL: [.09, .30, .40], footLr: [-8, 0, 0], footR: [-.09, .34, -.55], footRr: [70, 0, 0], kneeL: [.1, .4, 1], kneeR: [-.1, -.3, 1], handR: [-.36, .92, -.34], blade: [-.25, -.25, -1], handL: [.24, 1.18, .36], elbowL: [.6, -.8, -.4] },
  kick: { hip: [0, .02, 0], hipRot: [-14, 0, 0], chest: [6, 18, 0], footL: [.12, 1.05, .78], footLr: [-60, 0, 0], footR: [-.1, 0, -.04], kneeL: [.2, .6, 1], handR: [-.5, 1.0, -.1], blade: [-.7, -.3, -.6], handL: [.3, 1.2, .3], elbowL: [.8, -.5, -.3] },
  flip: { pos: [0, 1.9, 0], tilt: [165, 0, 0], hip: [0, 0, 0], hipRot: [20, 0, 0], spine: [14, 0, 0], chest: [12, 0, 0], footL: [.12, .42, .34], footR: [-.12, .36, .1], handR: [-.42, 1.12, .34], blade: [-.6, .5, .6], handL: [.44, 1.2, .2] },
  crouch: { hip: [0, -.50, -.06], hipRot: [18, 0, 0], spine: [12, 0, 0], chest: [10, 0, 0], head: [-26, 0, 0], footL: [.22, 0, .24], footR: [-.24, .05, -.24], footLr: [0, 20, 0], footRr: [32, -25, 0], kneeL: [.5, .1, 1], kneeR: [-.6, -.1, 1], handR: [-.46, .74, .10], blade: [-.5, .1, -.85], handL: [.34, .62, .42], elbowL: [.8, 0, -.5] },
};
export default async ({ scene, cam, focus, key, keyDir }) => {
  mesh(new THREE.BoxGeometry(20, .2, 20), toon({ color: '#5d5478', rim: 0 }), 0, scene).position.y = -.1;
  const rig = buildRig('veer'), B = attachVeerBody(rig); scene.add(rig.root, B.group); window.REPORT = {};
  const h = mesh(new THREE.SphereGeometry(1, 32, 24), toon({ color: '#8a8a92' }), 4, B.headMount); h.scale.set(.08, .118, .095); h.position.set(0, .117, .003);
  const steel = mesh(new THREE.BoxGeometry(.01, .042, .74), toon({ color: '#dfe6f5' }), 3, rig.sword); steel.position.z = .49; mesh(new THREE.CylinderGeometry(.0155, .0155, .3, 14).translate(0, .04, 0), toon({ color: '#4a2016' }), 3, rig.sword).rotation.x = -Math.PI / 2; mesh(new THREE.CylinderGeometry(.045, .045, .014, 20), toon({ color: '#b98a3c' }), 3, rig.sword).rotation.x = Math.PI / 2; rig.sword.children[2].position.z = .115;
  return { view(v) {
    const p = pose({ ...(POSES[v.pose || 'neutral']), ...(v.p || {}) }); rig.setPose(p); B.setNumber(v.n ?? 9); B.update(v.t || 0, V(...(v.vel || [0, 0, 0])));
    const a = (v.az || 0) * Math.PI / 180, e = (v.el ?? 6) * Math.PI / 180, c = v.on ? rig.at(...[].concat(v.on)) : V(0, v.y ?? .92, 0), d = v.dist || 3.1; cam.fov = v.fov || 38; cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(c);
    if (v.key) keyDir.set(...v.key); else keyDir.set(Math.sin(a - .7) * 6, 8, Math.cos(a - .7) * 6); focus(V(0, 1, 0)); Object.assign(post, { edge: .8 }, v.post || {}); window.REPORT[v.label] = clipReport(rig, null, () => 0);
  } };
};
