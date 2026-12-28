// node shoot.mjs <film> [id,id]  -> out/<film>_<id>.jpg   (reads the engine, never writes to it)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
const HERE = import.meta.dirname, SKILL = process.env.ENGINE_ROOT || path.join(os.homedir(), '.claude/skills/blocky-shorts');
const [film, only, N = 0] = process.argv.slice(2);
const T = { '.js': 'text/javascript', '.html': 'text/html', '.otf': 'font/otf', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.startsWith('/x/') ? path.join(HERE, u.slice(3)) : path.join(SKILL, u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ex-chrome-'));
const p = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', '--disable-background-networking', '--disable-sync', '--ignore-gpu-blocklist', ...(process.platform === 'linux' ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const kill = setTimeout(() => { console.log('TIMEOUT'); p.kill(); process.exit(1); }, 170000);
const url = await new Promise(r => { let b = ''; p.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const ws = new WebSocket(url); await new Promise(r => ws.onopen = r); let id = 0; const P = new Map();
ws.onmessage = m => { const j = JSON.parse(m.data); if (P.has(j.id)) { P.get(j.id)(j); P.delete(j.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { P.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: S } } = await send('Target.attachToTarget', { targetId, flatten: true });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }, S); if (r.result?.exceptionDetails) throw Error(r.result.exceptionDetails.exception?.description || 'err'); return r.result?.result?.value; };
try {
  await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/x/page.html?film=${film}&n=${N}&fr=${process.env.FR || ""}` }, S);
  for (let i = 0; ; i++) { const s = JSON.parse(await ev('JSON.stringify({r:!!window.READY,e:window.ERR||null})').catch(() => '{}') || '{}'); if (s.r) break; if (s.e) throw Error(s.e); if (i > 200) throw Error('not ready'); await new Promise(r => setTimeout(r, 200)); }
  for (const k of await ev('window.IDS')) { if (only && !only.split(',').includes(k)) continue; const t = Date.now(); try { const d = await ev(`SHOT('${k}')`); fs.writeFileSync(path.join(HERE, 'out', `${film}_${k}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(k, Date.now() - t, 'ms'); } catch (e) { console.log(k, 'FAIL', String(e).slice(0, 400)); } }
} catch (e) { console.log(String(e.stack || e)); }
clearTimeout(kill); ws.close(); p.on('exit', () => { setTimeout(() => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(0); }, 400); }); p.kill();
