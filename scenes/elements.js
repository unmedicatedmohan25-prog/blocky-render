// Test stage for the element effects. view = { fx, o, k, t, cam:[x,y,z], look:[x,y,z], fov, label, a, b, solo }
import { THREE, V, toon, mesh, post } from '../js/core.js';
import { pose } from '../js/rig.js';
import { stubFighter } from '../js/stub.js';
import * as FX from '../js/fx_elements.js';
export default async ({ scene, cam, focus, hemi, key, flash }) => {
  scene.background = new THREE.Color('#0d0a2a'); hemi.intensity = 1.1; key.intensity = 1.6;
  const fl = mesh(new THREE.BoxGeometry(28, .2, 5.2), toon({ color: '#4a4468', rim: 0 }), 0, scene); fl.position.y = -.1;
  const A = stubFighter('veer'), B = stubFighter('kaal'); scene.add(A.group, B.group); const cache = {};
  return { view(v) {
    A.group.visible = B.group.visible = !v.solo; A.setPose(pose({ pos: [-1.2, 0, 0], yaw: 90, ...v.a })); B.setPose(pose({ pos: [1.6, 0, 0], yaw: -90, ...v.b }));
    for (const c in cache) cache[c].group.visible = false; flash.intensity = 0; const id = v.fx + JSON.stringify(v.o || {});
    if (v.fx) { let f = cache[id]; if (!f) { const o = { ...v.o }; if (o.attach) { o.attach = A.sword; o.bladeLen = A.bladeLen; } f = cache[id] = FX[v.fx](o); scene.add(f.group); } f.update(v.k, v.t || 0); flash.position.copy(f.light.pos); flash.color.set(f.light.color); flash.intensity = f.light.power * 3; }
    cam.fov = v.fov || 40; cam.position.set(...v.cam); cam.lookAt(...v.look); focus(V(0, 1, 0)); Object.assign(post, v.post || {});
  } };
};
