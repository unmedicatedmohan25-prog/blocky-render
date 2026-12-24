// Close-up test for both of Veer's heads. view: { h:'veer'|'old', az, el, d, fov, e:{expr}, streak, look:[x,y,z], key:[x,y,z] }
import { THREE, V, toon, post } from '../js/core.js';
import { buildVeerHead, buildOldHead } from '../js/head_veer.js';
export default async ({ scene, cam, focus, keyDir }) => {
  const H = { veer: buildVeerHead(), old: buildOldHead() }; for (const k in H) scene.add(H[k].root); scene.background = new THREE.Color('#4a3f68');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.067, .1, 6, 32), toon({ color: '#fbe4d4', shade: '#d3b2c8', rim: .5 })); body.position.set(0, -.09, -.012); scene.add(body);
  const tri = {}; for (const k in H) { tri[k] = 0; H[k].root.traverse(o => { if (o.isMesh) tri[k] += o.geometry.index.count / 3; }); } window.REPORT = { tris: tri };
  return { view(v) {
    const h = v.h || 'veer'; for (const k in H) H[k].root.visible = k === h; H[h].setExpr(v.e || {}); H.veer.setStreak(v.streak ?? .5); body.visible = h !== 'old'; keyDir.set(...(v.key || [4, 9, 6])); focus(V(0, 0, 0));
    const a = (v.az || 0) * Math.PI / 180, b = (v.el || 0) * Math.PI / 180, d = v.d || .78, l = V(...(v.look || [0, .118, 0])); cam.fov = v.fov || 26; cam.position.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)).multiplyScalar(d).add(l); cam.lookAt(l); post.vignette = 0; post.grain = 0; Object.assign(post, v.post || {});
  } };
};
