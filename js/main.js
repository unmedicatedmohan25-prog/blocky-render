// Page entry: loads scenes/<scene>.js  ->  export default async (ctx) => ({ view(v){...}, frame(i, job){...} })
// view()/frame() place things, set the camera and `post`, and may return an overlay drawer (g2d, w, h) => {}.
import * as core from './core.js';
const stage = core.makeStage(), P = core.makePost(stage.renderer);
await document.fonts.load('900 80px Ink');
const name = new URLSearchParams(location.search).get('scene');
const scene = await (await import(`/scenes/${name}.js`)).default({ ...stage, core });
const cv = document.createElement('canvas'), g = cv.getContext('2d');
function shoot(fn, w, h, t) { P.size(w, h); core.resetPost(); const over = fn(); stage.scene.updateMatrixWorld(true); const el = P.render(stage.scene, stage.cam, t || 0); return { el, over }; }
window.API = {
  sheet({ views, cols = 4, w = 540, h = 960, q = .9 }) {
    const n = Math.min(cols, views.length); cv.width = n * w; cv.height = Math.ceil(views.length / n) * h;
    views.forEach((v, i) => {
      const { el, over } = shoot(() => scene.view(v), w, h, v.t);
      g.save(); g.translate((i % n) * w, Math.floor(i / n) * h); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.drawImage(el, 0, 0); if (typeof over === 'function') over(g, w, h);
      if (v.label) { g.font = `900 ${Math.round(h / 38)}px Ink`; g.lineWidth = h / 200; g.strokeStyle = '#000'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.strokeText(v.label, w * .03, h * .975); g.fillText(v.label, w * .03, h * .975); }
      g.restore();
    });
    return cv.toDataURL('image/jpeg', q);
  },
  frame(i, job) {
    const w = job.w || 1080, h = job.h || 1920; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    // motion blur: n moments across a half-open shutter, never across a cut (scene.range tells the shot limits)
    const n = job.blur === 'auto' ? Math.min(16, Math.max(4, Math.ceil(scene.motion(i, job.shutter ?? .55) / 10))) : job.blur || 1; let r; if (job.time) (window.BLUR ||= {})[i] = n;
    if (n > 1) { P.size(w, h); const [lo, hi] = scene.range?.(i) || [i, i + 1]; let img, over; for (let k = 0; k < n; k++) { core.resetPost(); const f = i + ((k + .5) / n - .5) * (job.shutter ?? .55); scene.frame(Math.min(hi - 1, Math.max(lo, f)), job); stage.scene.updateMatrixWorld(true); img = P.step(stage.scene, stage.cam, k, n); } core.resetPost(); over = scene.frame(i, job); stage.scene.updateMatrixWorld(true); r = { el: P.render(stage.scene, stage.cam, i / (job.fps || 30), img), over }; }
    else r = shoot(() => scene.frame(i, job), w, h, i / (job.fps || 30));
    const { el, over } = r; g.save(); g.drawImage(el, 0, 0); if (typeof over === 'function') over(g, w, h); g.restore(); return cv.toDataURL('image/jpeg', .94);
  },
};
window.READY = true;
