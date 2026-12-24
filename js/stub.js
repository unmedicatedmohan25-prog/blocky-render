// Capsule mannequin for blocking the choreography. Shows exactly what the clipping check sees. Same interface as the real fighters.
import { THREE, toon, mesh, V } from './core.js';
import { buildRig, pose } from './rig.js';
export function stubFighter(kind) {
  const rig = buildRig(kind), veer = kind === 'veer', skin = toon({ color: veer ? '#d08a55' : '#8b8d99' }), cloth = toon({ color: veer ? '#2f3f9a' : '#3a2c4a' }), group = new THREE.Group(); group.add(rig.root);
  const parts = rig.capsules().map(c => mesh(new THREE.CapsuleGeometry(c.r, c.a.distanceTo(c.b), 6, 14), /belly|chest|pelvis|thigh/.test(c.n) ? cloth : skin, 4, group));
  mesh(new THREE.BoxGeometry(.015, .045, rig.bladeLen - .1), toon({ color: '#dfe6f5' }), 3, rig.sword).position.z = (rig.bladeLen + .1) / 2;
  mesh(new THREE.CylinderGeometry(.016, .016, .24), toon({ color: '#6b2a1c' }), 3, rig.sword).rotation.x = Math.PI / 2;
  const set = rig.setPose;
  rig.setPose = p => { set(p); rig.capsules().forEach((c, i) => { parts[i].position.copy(c.a).add(c.b).multiplyScalar(.5); parts[i].quaternion.setFromUnitVectors(V(0, 1, 0), c.b.clone().sub(c.a).normalize()); }); };
  rig.setPose(pose()); return Object.assign(rig, { group, update() { }, setExpr() { }, setMask() { }, setNumber() { }, setStreak() { } });
}
