const f = new URLSearchParams(location.search).get('film');
const mod = await import(`/x/${f}.js`);
const shoot = mod.shoot || (await import('/x/lib.js')).shoot;
await document.fonts.load("900 40px 'BS Black'");
window.FAST = +new URLSearchParams(location.search).get('n') || 0;
window.IDS = Object.keys(mod.shots);
window.SHOT = id => shoot(mod.shots[id]);
window.READY = true;
