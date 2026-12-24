// Test bench: swords in hand and in close-up, every hit effect over its life, HUD.
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { pose } from '../js/rig.js';
import { stubFighter } from '../js/stub.js';
import { buildSword } from '../js/sword.js';
import * as FX from '../js/fx_hits.js';
import { drawHud } from '../js/hud.js';
export default async ({ scene, cam, focus }) => {
  const floor = mesh(new THREE.BoxGeometry(30, .2, 8), toon({ color: '#5c5474', rim: 0 }), 0, scene); floor.position.y = -.1; const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshBasicMaterial({ color: '#b3202c' })); moon.position.set(2, 7, -24); scene.add(moon);
  const A = stubFighter('veer'), B = stubFighter('kaal'), sw = { veer: buildSword('veer'), kaal: buildSword('kaal') }; A.sword.clear(); B.sword.clear(); scene.add(A.group, B.group); const loose = new THREE.Group(); scene.add(loose);
  const cache = {}; let on = [];
  return { view(v) {
    on.forEach(f => scene.remove(f.group)); on = []; loose.clear(); const t = v.t ?? .4; A.group.visible = !v.solo; B.group.visible = !v.solo && !v.noB; floor.visible = moon.visible = !v.solo;
    A.setPose(pose({ pos: [-1.1, 0, 0], yaw: 90, ...v.a })); B.setPose(pose({ pos: [1.1, 0, 0], yaw: -90, ...v.b }));
    for (const n of ['veer', 'kaal']) { const s = sw[n]; s.setElement(v.el || null, v.amt ?? 1, t); if (v.solo) { if (v.solo === n) loose.add(s.root); } else (n === 'veer' ? A : B).sword.add(s.root); }
    for (const [type, o, k] of v.fx || []) { const key = type + JSON.stringify(o), f = cache[key] ||= FX[type](o); scene.add(f.group); f.update(k, t); on.push(f); }
    cam.fov = v.fov || 36; cam.position.set(...(v.cam || [0, 1.5, 6])); cam.lookAt(...(v.look || [0, 1.05, 0])); focus(V(0, 1, 0)); Object.assign(post, v.post || {});
    if (v.hud) return (g, w, h) => drawHud(g, w, h, { t, ...v.hud });
  } };
};
