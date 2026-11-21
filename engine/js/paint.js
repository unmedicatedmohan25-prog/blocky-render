// Grey world + paint ownership (Rang Ka Malik). Each mesh that takes part gets its own cloned material with
// three uniforms: uGrey (0..1 desaturate), uPaint (colour), uPaintAmt (0..1). Shading is kept because lighting runs after.
// Meshes (or groups) with userData.noGrey = true are skipped (glowing screens, rainbow well, paint drops, sponge).
import * as THREE from 'three';

const PAIRS = [];
// sets/props change their original materials at runtime (mood bulbs, windows, smoke); mirror that onto the clones
export function syncPainted() { for (const [a, b] of PAIRS) { b.emissiveIntensity = a.emissiveIntensity; b.opacity = a.opacity; b.color.copy(a.color); if (a.emissive) b.emissive.copy(a.emissive); } }
export function patchMesh(m) {
  if (m.userData.pu) return m.userData.pu;
  const src = m.material; if (!src || Array.isArray(src) || !(src.isMeshStandardMaterial)) return null;
  const mat = src.clone();
  const u = { uGrey: { value: 0 }, uPaint: { value: new THREE.Color('#000000') }, uPaintAmt: { value: 0 } };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = 'uniform float uGrey; uniform vec3 uPaint; uniform float uPaintAmt;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  { float L = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)); vec3 g = vec3(.10 + .62 * sqrt(L)) * vec3(.97, .99, 1.03);
    diffuseColor.rgb = mix(diffuseColor.rgb, g, uGrey); diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, uPaintAmt); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float Le = dot(totalEmissiveRadiance, vec3(.2126, .7152, .0722)); totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(Le) * .6, uGrey) * (1.0 - .85 * uPaintAmt); }`);
  };
  mat.customProgramCacheKey = () => 'bsPaint1';
  PAIRS.push([src, mat]); m.material = mat; m.userData.pu = u; return u;
}

// all patchable meshes under obj, honouring noGrey on any ancestor up to obj; skip(m) excludes more
export function collect(obj, skip) {
  const out = [];
  const walk = (o, blocked) => {
    const b = blocked || !!o.userData.noGrey;
    if (o.isMesh && !b && !(skip && skip(o))) { const u = patchMesh(o); if (u) out.push(u); }
    for (const ch of o.children) walk(ch, b);
  };
  walk(obj, false); return out;
}
export function setGrey(list, v) { for (const u of list) u.uGrey.value = v; }
const tmpC = new THREE.Color();
export function setPaint(list, color, amt) { tmpC.set(color); for (const u of list) { u.uPaint.value.copy(tmpC); u.uPaintAmt.value = amt; } }
