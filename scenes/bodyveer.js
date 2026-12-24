// Test wrapper: the real film scene, plus free cameras. view: { s, lf|u, who: 'veer'|'kaal', az, el, dist, h, fov } ; az = degrees from the front of that fighter
import film from './film.js';
import { V, post } from '../js/core.js';
import { FIGHT, stateAt } from '../js/fight.js';
export default async stage => { const F = await film(stage), { cam } = stage; return { ...F, view(v) {
  const o = F.view(v); if (!v.who) return o; const h = FIGHT.shots[v.s], n = h.to - h.from, s = stateAt(h.from + (v.lf ?? Math.round((v.u || 0) * (n - 1)))), P = s[v.who], a = (P.yaw + (v.az || 0)) * Math.PI / 180, e = (v.el ?? 5) * Math.PI / 180, d = v.dist || 3.4, t = V(P.pos[0], P.pos[1] + (v.h ?? 1), P.pos[2]);
  if (v.sword) { const w = V(...P[v.sword === 'L' ? 'handL' : 'handR']).multiplyScalar(v.who === 'kaal' ? 1.18 : 1), y = P.yaw * Math.PI / 180, b = V(...P.blade).normalize().multiplyScalar(.45); w.add(b); t.set(P.pos[0] + w.x * Math.cos(y) + w.z * Math.sin(y), P.pos[1] + w.y, P.pos[2] - w.x * Math.sin(y) + w.z * Math.cos(y)); }
  cam.fov = v.fov || 35; cam.up.set(0, 1, 0); cam.position.set(t.x + Math.sin(a) * Math.cos(e) * d, t.y + Math.sin(e) * d, t.z + Math.cos(a) * Math.cos(e) * d); cam.lookAt(t); cam.updateMatrixWorld(true); post.focus = d; post.dof = .35; v.label = `${v.who} ${v.az || 0}`; return null; } }; };
