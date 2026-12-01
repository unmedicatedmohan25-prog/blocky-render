// Body-count episode props: headmeter (floating digital counter over a head)
// headmeter opts: value (shown first), to (shown after anim 'set'), color (digit glow), frame, label, scale
// anims: set (switch value -> to at t0), arc (adds a hop of height p.h while moving), pop (appear: scale 0->1),
//        vanish (scale 1->0 + rise), blink (flash), wobble (shake), flyup (rise p.h and shrink away)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PROPS } from './props.js';
import { M, mesh, box, cyl, sph, textPlane, fitText } from './util.js';
const rb = (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
const clamp01 = x => Math.min(1, Math.max(0, x));
const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

function screenFixed(val, color, label) {
  // draw label strip on top, digits below
  const W = 2.0, H = 1.25;
  return textPlane(W, H, (c, w, h) => {
    c.fillStyle = '#10131c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h * .28);
    c.save(); fitText(c, [label], w, h * .28, { color: '#111', maxSize: 62 }); c.restore();
    c.save(); c.translate(0, h * .28); c.shadowColor = color; c.shadowBlur = 24;
    fitText(c, [String(val)], w, h * .72, { color, maxSize: 160 }); c.restore();
  }, { px: 256, emissiveI: .95 });
}

Object.assign(PROPS, {
  headmeter(o = {}) {
    const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
    const color = o.color || '#ff2e5b', label = o.label || 'बॉडी काउंट';
    const frame = M(o.frame || '#e8352e', { roughness: .35 });
    inner.add(rb(2.35, 1.6, .42, .16, frame));
    const faces = [];
    for (const v of [o.value ?? '0', o.to ?? null]) {
      if (v === null) { faces.push(null); continue; }
      const f = new THREE.Group();
      const a = screenFixed(v, color, label); a.position.z = .215; f.add(a);
      const b = screenFixed(v, color, label); b.position.z = -.215; b.rotation.y = Math.PI; f.add(b);
      inner.add(f); faces.push(f);
    }
    // antenna + tiny bulb, and a glow ring underneath (it floats)
    cyl(.04, .04, .45, M('#333'), .8, 1.0, 0, inner, 6); sph(.11, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6 }), .8, 1.25, 0, inner, 10);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .06, 6, 30), new THREE.MeshStandardMaterial({ color: '#ffe36e', emissive: '#ffd21f', emissiveIntensity: 1.2, transparent: true, opacity: .8 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = -1.05; inner.add(ring);
    const S = o.scale ?? 1; g.scale.setScalar(S);
    if (faces[1]) faces[1].visible = false;
    const ph = (o.phase ?? Math.random() * 6);
    return { obj: g, update(t, an = []) {
      inner.position.set(0, .08 * Math.sin(t * 3.1 + ph), 0); inner.rotation.set(0, .12 * Math.sin(t * 1.3 + ph), 0);
      ring.scale.setScalar(1 + .08 * Math.sin(t * 6 + ph));
      let sc = 1;
      for (const a of an) {
        const u = clamp01((t - a.t0) / (a.dur || .6)); const p = a.p || {};
        if (a.n === 'set' && faces[1]) { const on = t >= a.t0; faces[0].visible = !on; faces[1].visible = on; if (on && t - a.t0 < .25) sc *= 1 + .35 * Math.sin(Math.PI * (t - a.t0) / .25); }
        if (a.n === 'arc' && t > a.t0 && t < a.t0 + (a.dur || .6)) { g.position.y += (p.h ?? 3) * Math.sin(Math.PI * io(u)); inner.rotation.z = .5 * Math.sin(2 * Math.PI * u); }
        if (a.n === 'pop') { if (t < a.t0) sc = 0; else if (u < 1) sc *= Math.max(0, 1.15 * Math.sin(u * Math.PI * .62) / Math.sin(Math.PI * .62)); }
        if (a.n === 'vanish' && t >= a.t0) { sc *= 1 - io(u); g.position.y += u * 1.5; }
        if (a.n === 'flyup' && t >= a.t0) { g.position.y += (p.h ?? 25) * io(u); inner.rotation.y += u * 8; sc *= 1 - .7 * u; }
        if (a.n === 'blink' && t >= a.t0 && u < 1) { const on = Math.sin((t - a.t0) * 30) > 0; if (faces[0].visible) faces[0].visible = on; else if (faces[1]) faces[1].visible = on; }
        if (a.n === 'wobble' && t >= a.t0 && u < 1) { inner.rotation.z = .3 * Math.sin((t - a.t0) * 28) * (1 - u); }
      }
      g.scale.setScalar(S * sc); g.visible = sc > .01;
    } };
  },
});
