// Kaal's mask and mane on a grey stand-in head with neck, torso and arm capsules.
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { buildRig, pose } from '../js/rig.js';
import { buildMask, buildKaalHair } from '../js/head_kaal.js';
export function standIn() {
  const g = new THREE.SphereGeometry(1, 48, 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const low = Math.max(0, -y); x *= 1 - low * .28; z *= 1 - low * (z > 0 ? .06 : .3); p.setXYZ(i, x * .08, .118 + y * .118, z * (z > 0 ? .1 : .095)); }
  g.computeVertexNormals(); return g;
}
export default async ({ scene, cam, focus }) => {
  const rig = buildRig('kaal'); scene.add(rig.root); const grey = toon({ color: '#8f9099' }), cloth = toon({ color: '#2c2438' }), want = c => /neck|chest|belly|upper|fore|pelvis/.test(c.n);
  mesh(standIn(), grey, 3, rig.b.head); const parts = rig.capsules().filter(want).map(c => mesh(new THREE.CapsuleGeometry(c.r, c.a.distanceTo(c.b), 6, 18), /neck|fore/.test(c.n) ? grey : cloth, 3, scene));
  const mask = buildMask(), hair = buildKaalHair(); rig.b.head.add(mask.root, hair.root);
  return { view(v) {
    rig.setPose(pose({ handL: [.5, .85, .15], handR: [-.5, .85, .15], ...v.pose })); rig.capsules().filter(want).forEach((c, i) => { parts[i].position.copy(c.a).add(c.b).multiplyScalar(.5); parts[i].quaternion.setFromUnitVectors(V(0, 1, 0), c.b.clone().sub(c.a).normalize()); });
    mask.setCrack(v.crack || 0); mask.setShatter(v.shatter || 0); mask.setEye(v.eye ?? 1); mask.update(v.t || 0); hair.update(v.t || 0, V(...(v.vel || [0, 0, 0])));
    const at = V(0, .11, 0).applyMatrix4(rig.b.head.matrixWorld).add(V(...(v.at || [0, 0, 0]))), a = (v.az || 0) * Math.PI / 180, e = (v.el || 0) * Math.PI / 180, d = v.d || 1.3;
    cam.fov = v.fov || 26; cam.position.copy(at).add(V(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d)); cam.lookAt(at); focus(at); Object.assign(post, v.post || {});
  } };
};
