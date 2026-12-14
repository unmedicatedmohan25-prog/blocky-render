// Ep 51 "गाली से हाइट" props (whoever swears loses an inch, whoever is sworn at gains one). Height boards reuse umar49 (label HEIGHT).
// bat51 : wooden cricket bat (holdable via hold:{type:'bat51', s}), handle at the origin, blade pointing up (+y). Also placeable.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);

Object.assign(PROPS, {
  bat51(o = {}) {
    const g = new THREE.Group(); const S = o.s ?? 1;
    const grip = mesh(new THREE.CylinderGeometry(.07, .07, .55, 12), M('#1b1b1b', { roughness: .9 })); grip.position.y = .1; g.add(grip);
    const tape = mesh(new THREE.CylinderGeometry(.075, .075, .08, 12), M('#e8202a')); tape.position.y = .3; g.add(tape);
    const blade = rb(.36, 1.25, .14, .05, M('#e9cf93', { roughness: .7 })); blade.position.y = .98; g.add(blade);
    const logo = rb(.3, .16, .02, .01, M('#e8202a')); logo.position.set(0, 1.25, .075); g.add(logo);
    g.scale.setScalar(S);
    if (o.yaw) g.rotation.y = o.yaw * Math.PI / 180;
    if (o.tilt) g.rotation.z = o.tilt * Math.PI / 180;
    return { obj: g, update() {} };
  },
});
