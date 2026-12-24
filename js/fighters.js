// Puts the finished parts together: rig + body + head + sword. Same interface as stub.js.
import { THREE } from './core.js';
import { buildRig, pose } from './rig.js';
import { buildSword } from './sword.js';

export async function buildVeer() {
  const { attachVeerBody } = await import('./body_veer.js'), { buildVeerHead } = await import('./head_veer.js');
  const rig = buildRig('veer'), group = new THREE.Group(), body = attachVeerBody(rig), head = buildVeerHead(), sword = buildSword('veer');
  head.root.scale.setScalar(1.1); body.headMount.add(head.root); rig.sword.add(sword.root); group.add(rig.root, body.group); rig.setPose(pose());
  return Object.assign(rig, { group, head, body, swordFx: sword, setExpr: e => head.setExpr(e), setStreak: k => head.setStreak(k), setNumber: (n, s) => body.setNumber(n, s), setMask() { },
    update(t, vel, el = null, amt = 0) { body.update(t, vel); sword.setElement(el, amt, t); sword.update(t); } });
}

export async function buildKaal() {
  const { attachKaalBody } = await import('./body_kaal.js'), { buildOldHead } = await import('./head_veer.js'), { buildMask, buildKaalHair } = await import('./head_kaal.js');
  const rig = buildRig('kaal'), group = new THREE.Group(), body = attachKaalBody(rig), head = buildOldHead(), mask = buildMask(), hair = buildKaalHair(), sword = buildSword('kaal');
  body.headMount.add(head.root, mask.root, hair.root); rig.sword.add(sword.root); group.add(rig.root, body.group); rig.setPose(pose());
  return Object.assign(rig, { group, head, body, mask, hair, swordFx: sword, setExpr: e => head.setExpr(e), setStreak() { }, setNumber: n => body.setNumber(n),
    setMask(m) { mask.root.visible = m !== null; if (m) { mask.setCrack(m.crack || 0); mask.setShatter(m.shatter || 0); mask.setEye(m.eye ?? 1); } },
    update(t, vel, el = null, amt = 0) { body.update(t, vel); hair.update(t, vel); mask.update(t); sword.setElement(el, amt, t); sword.update(t); } });
}
