// node render.mjs job.json <part>   (cloud runner only; zero npm deps)
// job = {scene, sheets:[{name,cols,w,h,views:[{...}]}]}  or  {scene, frames:[from,to], fps, w, h, chunks}
import { spawn, execSync } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
if (process.platform === 'win32') { console.error('Cloud only: use cloud.mjs'); process.exit(1); }
const ROOT = process.cwd(); const job = JSON.parse(fs.readFileSync(process.argv[2])); const part = +process.argv[3];
const T = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.otf': 'font/otf' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let chrome; for (const n of ['google-chrome', 'google-chrome-stable', 'chromium']) { try { chrome = execSync('command -v ' + n).toString().trim(); break; } catch { } }
const WS = globalThis.WebSocket; if (!WS) throw new Error('needs Node 22+, have ' + process.version);
async function open() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'an-'));
  const p = spawn(chrome, ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--headless=new', '--no-sandbox', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, no) => { let b = ''; p.stderr.on('data', d => { b += d; const m = b.match(/listening on (ws:\S+)/); m && ok(m[1]); }); setTimeout(() => no(new Error(b)), 30000); });
  const ws = new WS(url); await new Promise(r => { ws.onopen = r; }); let id = 0; const pend = new Map();
  ws.onmessage = m => { const g = JSON.parse(m.data); if (pend.has(g.id)) { pend.get(g.id)(g); pend.delete(g.id); } };
  const send = (method, params, sessionId) => new Promise((ok, no) => { const i = ++id; pend.set(i, g => g.error ? no(new Error(g.error.message)) : ok(g.result)); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?scene=${job.scene}` }, sessionId);
  for (const t = Date.now(); ;) {
    const s = JSON.parse(await ev('JSON.stringify({r:!!window.READY,e:window.ERR||null,l:window.LOG||[]})').catch(() => '{}') || '{}');
    if (s.e) throw new Error('PAGE: ' + s.e + '\n' + s.l.join('\n')); if (s.r) break;
    if (Date.now() - t > 120000) throw new Error('page not ready'); await new Promise(r => setTimeout(r, 200));
  }
  return { ev, close: () => p.kill('SIGKILL') };
}
const save = (f, u) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
fs.mkdirSync('out', { recursive: true });
const say = m => { console.log(m); fs.appendFileSync(`out/log-${part}.txt`, m + '\n'); };
try {
  if (job.frames) {
    const [a, b] = job.frames, n = Math.min(20, job.chunks || 20), mine = []; for (let i = a + part; i < b; i += n) if (!(job.skip && i >= job.skip[0] && i < job.skip[1])) mine.push(i); // interleaved = even load
    if (job.list) { mine.length = 0; job.list.forEach((f, k) => { if (k % n === part) mine.push(f); }); } const t0 = Date.now();
    await Promise.all([0, 1].map(async w => {
      let B = await open();
      for (let k = w; k < mine.length; k += 2) {
        const i = mine[k]; const go = () => B.ev(`API.frame(${i},${JSON.stringify(job)})`); let u;
        try { u = await go(); } catch (e) { say('retry ' + i + ' ' + e.message); B.close(); B = await open(); u = await go(); }
        save(`out/f${String(i).padStart(5, '0')}.jpg`, u); if (job.time) say(`f${i} w${w} at ${((Date.now() - t0) / 1000).toFixed(0)}s blur ${await B.ev(`(window.BLUR||{})[${i}]||0`)}`);
      }
      const l = await B.ev('LOG.join("\\n")'); if (l) say(l); B.close();
    }));
    say(`part ${part}: ${mine.length} frames ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  } else {
    const s = job.sheets[part], B = await open(), t = Date.now();
    save(`out/${s.name}.jpg`, await B.ev(`API.sheet(${JSON.stringify(s)})`));
    say(`${s.name}: ${s.views.length} views ${((Date.now() - t) / 1000).toFixed(1)}s`);
    const l = await B.ev('LOG.join("\\n")'); if (l) say(l);
    const rep = await B.ev('JSON.stringify(window.REPORT||null)'); if (rep && rep !== 'null') fs.writeFileSync(`out/${s.name}.json`, rep);
    B.close();
  }
} catch (e) { say('FAILED ' + (e.stack || e)); process.exitCode = 1; }
srv.close(); process.exit();
