// Smoke test: both mannequins, a floor, post effects, clipping report.
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { pose, clipReport } from '../js/rig.js';
import { stubFighter } from '../js/stub.js';
export default async ({ scene, cam, focus }) => {
  mesh(new THREE.BoxGeometry(20, .2, 6), toon({ color: '#6d6380' }), 0, scene).position.y = -.1;
  const A = stubFighter('veer'), B = stubFighter('kaal'); scene.add(A.group, B.group); window.REPORT = {};
  return { view(v) {
    A.setPose(pose({ pos: [-.95, 0, 0], yaw: 90, ...v.a })); B.setPose(pose({ pos: [.95, 0, 0], yaw: -90, ...v.b }));
    cam.fov = 36; cam.position.set(...(v.cam || [0, 1.5, 6])); cam.lookAt(0, 1.05, 0); focus(V(0, 1, 0)); Object.assign(post, v.post || {}); window.REPORT[v.label] = clipReport(A, B, () => 0);
  } };
};
