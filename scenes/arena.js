// Arena test: every camera the fight is likely to use, capsule fighters for scale.
import { V, U, post } from '../js/core.js';
import { pose } from '../js/rig.js';
import { stubFighter } from '../js/stub.js';
import { buildArena, applyLight, stonePos } from '../js/arena.js';
export default async ({ scene, cam, focus, key, keyDir, hemi }) => {
  const t0 = performance.now(), ar = buildArena(); scene.add(ar.group); applyLight({ key, keyDir, hemi }, U); window.REPORT = { tris: ar.tris, parts: ar.parts, buildMs: Math.round(performance.now() - t0) };
  const A = stubFighter('veer'), B = stubFighter('kaal'); scene.add(A.group, B.group);
  return { view(v) {
    ar.update(v.t || 0, v.s || {}); const on = v.fighters !== 0; A.group.visible = B.group.visible = on; const pa = v.onStone !== undefined ? stonePos(v.onStone, v.s).toArray() : [-.95, 0, 0], pb = v.onStoneB !== undefined ? stonePos(v.onStoneB, v.s).toArray() : [.95, 0, 0];
    A.setPose(pose({ pos: pa, yaw: 90, handR: [-.42, 1.0, .2], blade: [-.5, -.3, .7], ...v.a })); B.setPose(pose({ pos: pb, yaw: -90, ...v.b }));
    cam.fov = v.fov || 36; cam.position.set(...(v.cam || [0, 1.5, 6])); cam.lookAt(...(v.look || [0, 1.05, 0])); focus(V(...(v.focus || [0, 1, 0]))); Object.assign(post, v.post || {});
  } };
};
